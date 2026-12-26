// A running probe as WebUSB shows it.

export const VERGE = (build, board, format = 10) => {
  const text = [...new TextEncoder().encode(build)];
  return [0x82, ...new TextEncoder().encode("CJTAG"), format, 0xfe, text.length, ...text, ...(format < 3 ? [] : [board]), ...new Array(12).fill(0)];
};

export class SimUsb {
  constructor({ productName, identify = [0x82], version = "", accepts = [0x81, 0, 1], held = false, denied = false, dap = true, silent = false }) {
    Object.assign(this, { productName, identify, version, accepts, held, denied, silent });
    this.sent = [];
    this.isOpen = false;
    const bulk = [{ type: "bulk", direction: "out", endpointNumber: 1 }, { type: "bulk", direction: "in", endpointNumber: 2 }];
    this.configuration = { interfaces: [
      ...(dap ? [{ interfaceNumber: 0, alternate: { interfaceClass: 0xff, endpoints: bulk } }] : []),
      { interfaceNumber: 1, alternate: { interfaceClass: 2, endpoints: [] } },
    ] };
  }
  async open() {
    if (this.denied) throw new Error("Access denied.");
    this.isOpen = true;
  }
  async close() {
    this.isOpen = false;
  }
  async claimInterface() {
    if (this.held) throw new Error("Unable to claim interface.");
  }
  async transferOut(_, bytes) {
    const request = [...bytes];
    this.sent.push(request);
    const text = [...new TextEncoder().encode(this.version)];
    this.reply = request[0] === 0x82 ? this.identify
      : request[0] === 0 ? [0, text.length + 1, ...text, 0]
      : request[0] === 0x81 ? this.accepts : [request[0], 0];
  }
  async transferIn() {
    if (this.silent) return new Promise(() => {});
    return { data: new DataView(Uint8Array.from(this.reply).buffer) };
  }
  async controlTransferOut(setup) {
    this.sent.push(setup);
  }
}
