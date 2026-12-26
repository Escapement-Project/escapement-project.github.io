// A bootloader to test against, with the rules of verge-probe's src/sim/rom.rs.

export const PAGE = 512;
const FLASH_END = 0x9d800;
const PACKET = 56;

export class SimRom {
  constructor() {
    this.flash = new Map(); // Programmed pages by address. One that is absent is erased.
    this.replies = [];
    this.log = [];
    this.gone = false;
  }

  #say(id, payload) {
    const bytes = new Uint8Array(59);
    bytes.set([0, payload.length & 0xff, payload.length >> 8, ...payload]);
    this.replies.push({ id, bytes });
  }

  #words(tag, flags, words) {
    const packet = new Uint8Array(4 + 4 * words.length);
    packet.set([tag, flags, 0, words.length]);
    words.forEach((word, i) => new DataView(packet.buffer).setUint32(4 + 4 * i, word, true));
    this.#say(3, packet);
  }

  async receive() {
    return this.gone ? null : (this.replies.shift() ?? null);
  }

  async send(id, bytes) {
    if (this.gone) throw new Error("the device was disconnected");
    if (bytes.length > 59) throw new Error("a report larger than the device declares");
    const payload = bytes.slice(3, 3 + (bytes[1] | (bytes[2] << 8)));
    if (id === 2) return this.#data(payload);
    const view = new DataView(payload.buffer);
    const param = (i) => view.getUint32(4 + 4 * i, true);
    const tag = payload[0];
    this.log.push(tag);
    const pages = (address, length) => {
      const list = [];
      for (let p = address - (address % PAGE); p < address + length; p += PAGE) list.push(p);
      return list;
    };
    if (tag === 0x07) {
      const value = { 1: 0x4b030000, 3: 0, 4: FLASH_END, 11: PACKET }[param(0)];
      this.#words(0xa7, 0, value === undefined ? [10300] : [0, value]);
    } else if (tag === 0x02) {
      pages(param(0), param(1)).forEach((page) => this.flash.delete(page));
      this.#words(0xa0, 0, [0, tag]);
    } else if (tag === 0x04) {
      const [address, length] = [param(0), param(1)];
      const status = this.refuseWrites ? 105 : address % PAGE ? 101 : pages(address, length).some((page) => this.flash.has(page)) ? 10203 : 0;
      this.#words(0xa0, 0, [status, tag]);
      if (!status) this.incoming = { address, data: [], length };
    } else if (tag === 0x03) {
      const [address, length] = [param(0), param(1)];
      if (pages(address, length).some((page) => !this.flash.has(page))) {
        this.gone = true;
        return;
      }
      const data = pages(address, length).flatMap((page) => [...this.flash.get(page)]).slice(address % PAGE, (address % PAGE) + length);
      this.#words(0xa3, 1, [0, length]);
      for (let at = 0; at < length; at += PACKET) this.#say(4, data.slice(at, at + PACKET));
      this.#words(0xa0, 0, [0, tag]);
    } else if (tag === 0x0b) {
      this.wasReset = true;
      this.gone = true;
    } else {
      this.#words(0xa0, 0, [10000, tag]);
    }
  }

  #data(payload) {
    if (payload.length > PACKET) throw new Error("a data packet larger than the bootloader takes");
    const { address, data, length } = this.incoming;
    data.push(...payload);
    if (data.length < length) return;
    for (let at = 0; at < length; at += PAGE) {
      const page = new Uint8Array(PAGE).fill(0xff);
      page.set(data.slice(at, at + PAGE));
      if (this.flipAt === address + at) page[7] ^= 1;
      this.flash.set(address + at, page);
    }
    this.#words(0xa0, 0, [0, 0x04]);
  }
}
