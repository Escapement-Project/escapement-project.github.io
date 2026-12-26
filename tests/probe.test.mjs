import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { Probe } from "../static/js/install/probe.js";
import { SimUsb, VERGE } from "./sim-usb.mjs";

const BOTH = [0, 1];
const nxp = (name, version, more) => new SimUsb({ productName: `MCU-LINK ${name}(r0FB) CMSIS-DAP V${version}`, version, ...more });

test("it says what each probe runs and which board it is", async () => {
  for (const [device, runs, board] of [
    [new SimUsb({ productName: "Verge CMSIS-DAP", identify: VERGE("v0.3.0", 0) }), "Verge v0.3.0", 0],
    [new SimUsb({ productName: "Verge Pro CMSIS-DAP", identify: VERGE("v0.2.1-15-gbd2fa71", 1) }), "Verge v0.2.1-15-gbd2fa71", 1],
    [new SimUsb({ productName: "Verge CMSIS-DAP", identify: VERGE("v0.0.1", 0, 2) }), "Verge v0.0.1", 0],
    [nxp("", "3.172"), "NXP's firmware V3.172", 0],
    // V3.174 answers the identify command with a payload of its own.
    [nxp("Pro ", "3.174", { identify: [0x82, 0, 1] }), "NXP's firmware V3.174", 1],
  ]) {
    const probe = await Probe.open(device);
    assert.deepEqual([probe.runs, probe.board], [runs, board]);
    probe.check(BOTH);
  }
});

test("a board Verge isn't for is refused, and so is one the release leaves out", async () => {
  for (const device of [nxp("on-board ", "3.172"), nxp("MR ", "3.172"), nxp("LPCXpresso55S36 ", "3.172"),
    new SimUsb({ productName: "Verge CMSIS-DAP", identify: VERGE("v0.3.0", 2) }), new SimUsb({ productName: "Some probe", version: "3.172" })]) {
    const probe = await Probe.open(device);
    assert.throws(() => probe.check(BOTH), (error) => error.final && /something else/.test(error.message), device.productName);
  }
  const pro = await Probe.open(nxp("Pro ", "3.172"));
  assert.throws(() => pro.check([0]), /isn't built for the MCU-Link Pro/);
});

test("NXP's firmware before V3.122 is sent to the jumper", async () => {
  for (const [version, takes] of [["3.121", false], ["3.122", true], ["3.99", false], ["4.0", true], ["2.263", false], ["", false]]) {
    const probe = await Probe.open(nxp("", version));
    if (takes) probe.check(BOTH);
    else assert.throws(() => probe.check(BOTH), (error) => error.help === "jumper", version);
  }
});

test("each firmware gets its own request to restart, and nothing before it", async () => {
  const verge = new SimUsb({ productName: "Verge CMSIS-DAP", identify: VERGE("v0.2.0", 0) });
  await (await Probe.open(verge)).enterBootloader();
  assert.deepEqual(verge.sent, [[0x82], { requestType: "vendor", recipient: "device", request: 3, value: 1, index: 0 }]);
  const stock = nxp("", "3.172");
  await (await Probe.open(stock)).enterBootloader();
  assert.deepEqual(stock.sent, [[0x82], [0, 9], [0x81, 1], [3]]);
  assert.ok(!stock.isOpen);
  await assert.rejects((await Probe.open(nxp("", "3.172", { accepts: [0x81, 1, 0] }))).enterBootloader(), /refused/);
});

test("a probe that can't be opened says why, and isn't left open", async () => {
  await assert.rejects(Probe.open(nxp("", "3.172", { denied: true })), (error) => error.help === "permission");
  const held = nxp("", "3.172", { held: true });
  await assert.rejects(Probe.open(held), /Another program/);
  const hidOnly = nxp("", "2.263", { dap: false });
  await assert.rejects(Probe.open(hidOnly), (error) => error.help === "jumper");
  assert.ok(!held.isOpen && !hidOnly.isOpen);
});

test("a probe that stays silent is an error, not a wait for ever", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const silent = nxp("", "3.172", { silent: true });
  const opening = assert.rejects(Probe.open(silent), /didn't answer/);
  for (let i = 0; i < 10; i++) await Promise.resolve();
  mock.timers.tick(3000);
  await opening;
  mock.timers.reset();
  assert.ok(!silent.isOpen);
});
