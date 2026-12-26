import assert from "node:assert/strict";
import { test } from "node:test";
import { CHUNK, program, Rom, RomError } from "../static/js/install/rom.js";
import { PAGE, SimRom } from "./sim-rom.mjs";

const bytes = (length, seed) => Uint8Array.from({ length }, (_, i) => (i * 31 + seed) & 0xff);
// Two runs with a gap: one of several commands and a part, one a single page.
const RUNS = [
  { address: 0, data: bytes(2 * CHUNK + PAGE, 3) },
  { address: 0x20000, data: bytes(PAGE, 9) },
];

test("the flash holds the image, and nothing else changes", async () => {
  const sim = new SimRom();
  // The page right after each run.
  const after = [2 * CHUNK + PAGE, 0x20000 + PAGE];
  const kept = bytes(PAGE, 77);
  for (const page of after) sim.flash.set(page, kept);
  for (let page = 0; page < CHUNK; page += PAGE) sim.flash.set(page, bytes(PAGE, 1));
  const steps = [];
  await program(new Rom(sim), RUNS, (step, done, total) => steps.push([step, done, total]));
  const pages = RUNS.reduce((sum, run) => sum + run.data.length / PAGE, 0);
  assert.equal(sim.flash.size, pages + after.length);
  for (const page of after) assert.deepEqual(sim.flash.get(page), kept);
  for (const { address, data } of RUNS) {
    for (let at = 0; at < data.length; at += PAGE) {
      assert.deepEqual(sim.flash.get(address + at), data.slice(at, at + PAGE));
    }
  }
  const total = pages * PAGE;
  for (const step of ["erase", "write", "verify"]) {
    assert.deepEqual(steps.filter(([name]) => name === step).at(-1), [step, total, total]);
  }
});

test("a byte that didn't take is found and named", async () => {
  const sim = new SimRom();
  sim.flipAt = CHUNK + PAGE;
  await assert.rejects(program(new Rom(sim), RUNS, () => {}), (error) => error instanceof RomError && error.message.includes("0x1207"));
});

test("a refused write stops there", async () => {
  const sim = new SimRom();
  sim.refuseWrites = true;
  await assert.rejects(program(new Rom(sim), RUNS, () => {}), /refused command 0x4 with status 105/);
  assert.equal(sim.log.filter((tag) => tag === 0x04).length, 1);
});

test("an image past the reported flash is refused before anything is erased", async () => {
  const sim = new SimRom();
  await assert.rejects(program(new Rom(sim), [{ address: 0x9d600, data: bytes(2 * PAGE, 0) }], () => {}), /Nothing was written/);
  assert.ok(!sim.log.includes(0x02));
});

test("a bootloader that stops answering is an error, not a wait for ever", async () => {
  const sim = new SimRom();
  sim.gone = true;
  sim.send = async () => {};
  await assert.rejects(new Rom(sim).info(), /didn't answer/);
});

test("its version reads as NXP writes it, and a reset needs no reply", async () => {
  const sim = new SimRom();
  const rom = new Rom(sim);
  assert.deepEqual(await rom.info(), { version: "K3.0.0", start: 0, end: 0x9d800 });
  await rom.reset();
  assert.ok(sim.wasReset);
});
