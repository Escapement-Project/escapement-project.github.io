// A running probe over WebUSB: what it is, and its way into the bootloader. What it takes for which
// board and firmware is verge-probe's rule (src/detect.rs, src/dap.rs).

export const PROBE = { vendorId: 0x1fc9, productId: 0x0143 };
/** The bootloader of a standalone MCU-Link or a Pro. An MCU-Link mini's is 0x0022, and is left out. */
export const BOOTLOADER = { vendorId: 0x1fc9, productId: 0x0021 };

const DAP_INFO = 0x00, FIRMWARE_VERSION = 0x09, DAP_DISCONNECT = 0x03, IDENTIFY = 0x82;
const NXP_BOOTLOADER = [0x81, 0x01], NXP_ACCEPTED = [0x81, 0x00, 0x01];
const REPLY_MS = 3000;
export const BOARDS = ["standalone MCU-Link", "MCU-Link Pro"];

/**
 * Something the reader can act on. `help` names the part of the docs that says how, and `final` says
 * that this probe won't be taken however often it's tried.
 */
export class ProbeError extends Error {
  constructor(message, { help, final = false } = {}) {
    super(message);
    Object.assign(this, { help, final });
  }
}

// The CMSIS-DAP interface comes first of the probe's vendor interfaces. Chromium on Linux gives no
// interface names to look for.
function dapInterface(device) {
  return device.configuration?.interfaces.find(({ alternate }) =>
    alternate.interfaceClass === 0xff && alternate.endpoints.some((e) => e.type === "bulk" && e.direction === "in"));
}

export class Probe {
  /** Opens `device` and asks what it runs. */
  static async open(device) {
    const probe = new Probe();
    probe.device = device;
    try {
      await device.open();
      if (!device.configuration) await device.selectConfiguration(1);
    } catch {
      throw new ProbeError("Your computer doesn't let the browser open the probe.", { help: "permission" });
    }
    const dap = dapInterface(device);
    if (!dap) {
      await device.close();
      throw new ProbeError("This probe's firmware can't be updated from a browser.", { help: "jumper", final: true });
    }
    const end = (direction) => dap.alternate.endpoints.find((e) => e.type === "bulk" && e.direction === direction).endpointNumber;
    [probe.out, probe.in] = [end("out"), end("in")];
    try {
      await device.claimInterface(dap.interfaceNumber);
    } catch {
      await device.close();
      throw new ProbeError("Another program is using the probe. Close your debugger and try again.");
    }
    try {
      await probe.#ask();
    } catch (error) {
      await probe.close();
      throw error;
    }
    return probe;
  }

  async #exchange(request) {
    await this.device.transferOut(this.out, new Uint8Array(request));
    let timer;
    const late = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new ProbeError("The probe didn't answer. Unplug it, plug it in and try again.")), REPLY_MS);
    });
    try {
      const { data } = await Promise.race([this.device.transferIn(this.in, 512), late]);
      return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    } finally {
      clearTimeout(timer);
    }
  }

  // Fills in `verge` (whether it runs ours), `version` and `board`: a number of BOARDS, or null.
  async #ask() {
    const text = (bytes) => new TextDecoder().decode(bytes).replace(/\0.*$/s, "");
    const reply = await this.#exchange([IDENTIFY]);
    this.verge = reply[0] === IDENTIFY && text(reply.slice(1, 6)) === "CJTAG";
    if (this.verge) {
      const [format, length] = [reply[6], reply[8]];
      this.version = text(reply.slice(9, 9 + length));
      // Formats before 3 don't say the board: those builds were for the standalone MCU-Link only.
      const board = format < 3 ? 0 : reply[9 + length];
      this.board = board in BOARDS ? board : null;
      return;
    }
    const info = await this.#exchange([DAP_INFO, FIRMWARE_VERSION]);
    const product = this.device.productName ?? "";
    const named = /^MCU-LINK (.*?)\(r/.exec(product)?.[1].trim();
    this.version = text(info.slice(2, 2 + info[1])) || (/ V([\d.]+)/.exec(product)?.[1] ?? "");
    this.board = { "": 0, Pro: 1 }[named] ?? null;
  }

  /** What it runs, in words. */
  get runs() {
    return this.verge ? `Verge ${this.version}` : `NXP's firmware V${this.version}`;
  }

  /** Throws where this probe can't take an image for `boards` from a browser. */
  check(boards) {
    if (!boards.includes(this.board)) {
      throw new ProbeError(this.board === null
        ? "Verge runs on the MCU-Link and MCU-Link Pro that NXP sells on their own. This one says it's something else."
        : `This release isn't built for the ${BOARDS[this.board]}.`, { final: true });
    }
    if (this.verge) return;
    const [major, minor] = this.version.split(".").map(Number);
    if (!(major > 3 || (major === 3 && minor >= 122))) {
      throw new ProbeError(`This probe runs ${this.runs}. NXP's firmware takes an update without a jumper from V3.122 on.`, { help: "jumper", final: true });
    }
  }

  /** Restarts it into its bootloader, which the browser then sees as another device. */
  async enterBootloader() {
    if (this.verge) {
      await this.device.controlTransferOut({ requestType: "vendor", recipient: "device", request: 3, value: 1, index: 0 });
    } else {
      const reply = await this.#exchange(NXP_BOOTLOADER);
      if (NXP_ACCEPTED.some((byte, i) => reply[i] !== byte)) {
        throw new ProbeError("NXP's firmware refused to restart for an update.", { help: "jumper" });
      }
      // It restarts once the host disconnects.
      await this.#exchange([DAP_DISCONNECT]).catch(() => {});
    }
    await this.close();
  }

  async close() {
    await this.device.close().catch(() => {});
  }
}
