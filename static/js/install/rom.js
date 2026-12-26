// The LPC55S69's ROM bootloader over HID reports, and the flash sequence on it: the sequence of
// verge-probe's src/isp.rs, in the packets of NXP's McuBoot (UM11126, chapter 8).

const COMMAND_OUT = 1, DATA_OUT = 2, COMMAND_IN = 3, DATA_IN = 4;
const ERASE_REGION = 0x02, READ_MEMORY = 0x03, WRITE_MEMORY = 0x04, GET_PROPERTY = 0x07, RESET = 0x0b;
const GENERIC = 0xa0, READ_RESPONSE = 0xa3, PROPERTY_RESPONSE = 0xa7;
const VERSION = 0x01, FLASH_START = 0x03, FLASH_SIZE = 0x04, MAX_PACKET = 0x0b;
const INTERNAL_FLASH = 0;
const REPLY_MS = 5000;

// Bytes for each bootloader command. A multiple of the 512-byte page, as a write has to start on one.
export const CHUNK = 4096;

export class RomError extends Error {}

/**
 * A client on `pipe`, which sends one report and gives the next one received:
 * `send(id, bytes)` and `receive(ms)`, which resolves to `{ id, bytes }`, or null when none came.
 */
export class Rom {
  constructor(pipe) {
    this.pipe = pipe;
  }

  async #send(id, payload) {
    const report = new Uint8Array(3 + payload.length);
    new DataView(report.buffer).setUint16(1, payload.length, true);
    report.set(payload, 3);
    await this.pipe.send(id, report);
  }

  async #receive(id) {
    const report = await this.pipe.receive(REPLY_MS);
    if (!report) throw new RomError("The bootloader didn't answer.");
    const { bytes } = report;
    const length = bytes.length < 3 ? 0 : bytes[1] | (bytes[2] << 8);
    if (report.id !== id || !length || bytes.length < 3 + length) {
      throw new RomError("The bootloader broke off its answer.");
    }
    return bytes.subarray(3, 3 + length);
  }

  async #command(tag, params, flags = 0) {
    const packet = new Uint8Array(4 + 4 * params.length);
    packet.set([tag, flags, 0, params.length]);
    const view = new DataView(packet.buffer);
    params.forEach((param, i) => view.setUint32(4 + 4 * i, param, true));
    await this.#send(COMMAND_OUT, packet);
  }

  // The words after the status of a reply to `tag`. A refusal comes as a generic reply.
  async #reply(tag, expected) {
    const packet = await this.#receive(COMMAND_IN);
    const view = new DataView(packet.buffer, packet.byteOffset, packet.length);
    const words = Array.from({ length: Math.floor((packet.length - 4) / 4) }, (_, i) => view.getUint32(4 + 4 * i, true));
    if (words[0] !== 0) {
      throw new RomError(`The bootloader refused command 0x${tag.toString(16)} with status ${words[0]}.`);
    }
    if (packet[0] !== expected || (expected === GENERIC && words[1] !== tag)) {
      throw new RomError("The bootloader answered another command.");
    }
    return words.slice(1);
  }

  async property(which) {
    await this.#command(GET_PROPERTY, [which, INTERNAL_FLASH]);
    return (await this.#reply(GET_PROPERTY, PROPERTY_RESPONSE))[0];
  }

  /** Its version, as `K3.0.0`, and the flash it reports. */
  async info() {
    const version = await this.property(VERSION);
    const start = await this.property(FLASH_START);
    const size = await this.property(FLASH_SIZE);
    const byte = (n) => (version >>> (8 * n)) & 0xff;
    return { version: `${String.fromCharCode(byte(3))}${byte(2)}.${byte(1)}.${byte(0)}`, start, end: start + size };
  }

  async erase(address, length) {
    await this.#command(ERASE_REGION, [address, length, INTERNAL_FLASH]);
    await this.#reply(ERASE_REGION, GENERIC);
  }

  async write(address, data) {
    this.packet ??= await this.property(MAX_PACKET);
    await this.#command(WRITE_MEMORY, [address, data.length, INTERNAL_FLASH], 1);
    await this.#reply(WRITE_MEMORY, GENERIC);
    for (let at = 0; at < data.length; at += this.packet) {
      await this.#send(DATA_OUT, data.subarray(at, at + this.packet));
    }
    await this.#reply(WRITE_MEMORY, GENERIC);
  }

  async read(address, length) {
    await this.#command(READ_MEMORY, [address, length, INTERNAL_FLASH]);
    const [coming] = await this.#reply(READ_MEMORY, READ_RESPONSE);
    if (coming !== length) throw new RomError("The bootloader sent back another amount than asked.");
    const data = new Uint8Array(length);
    for (let at = 0; at < length; ) {
      const packet = await this.#receive(DATA_IN);
      if (at + packet.length > length) throw new RomError("The bootloader sent back more than asked.");
      data.set(packet, at);
      at += packet.length;
    }
    await this.#reply(READ_MEMORY, GENERIC);
    return data;
  }

  /** Starts the firmware. The reply can be lost to the reset itself, so a missing one is no error. */
  async reset() {
    await this.#command(RESET, []);
    await this.#reply(RESET, GENERIC).catch(() => {});
  }
}

/**
 * Erases, writes and reads back `runs`, a list of `{ address, data }` in whole pages.
 *
 * It erases exactly the pages it then writes: writing a page twice is refused, and reading an erased
 * one drops this bootloader off USB. `progress(step, done, total)` hears of `erase`, `write` and
 * `verify`.
 */
export async function program(rom, runs, progress) {
  const { start, end } = await rom.info();
  for (const { address, data } of runs) {
    if (address < start || address + data.length > end) {
      throw new RomError("This firmware doesn't fit the flash the bootloader reports. Nothing was written.");
    }
  }
  const pieces = runs.flatMap(({ address, data }) =>
    Array.from({ length: Math.ceil(data.length / CHUNK) }, (_, i) => ({
      address: address + i * CHUNK,
      data: data.subarray(i * CHUNK, (i + 1) * CHUNK),
    })),
  );
  const total = pieces.reduce((sum, piece) => sum + piece.data.length, 0);
  const each = async (step, act) => {
    let done = 0;
    progress(step, done, total);
    for (const { address, data } of pieces) {
      await act(address, data);
      progress(step, (done += data.length), total);
    }
  };
  await each("erase", (address, data) => rom.erase(address, data.length));
  await each("write", (address, data) => rom.write(address, data));
  await each("verify", async (address, data) => {
    const read = await rom.read(address, data.length);
    const at = data.findIndex((byte, i) => byte !== read[i]);
    if (at >= 0) throw new RomError(`The check failed: the byte at 0x${(address + at).toString(16)} isn't what was written.`);
  });
}
