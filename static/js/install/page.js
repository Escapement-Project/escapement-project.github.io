// Works the three steps of the install page. What it sends to a probe is in probe.js and rom.js.
import { BOARDS, BOOTLOADER, PROBE, Probe, ProbeError } from "install/probe";
import { program, Rom, RomError } from "install/rom";

const list = document.getElementById("installer"), said = document.getElementById("install-said");
const steps = Object.fromEntries(["connect", "again", "write"].map((name) => [name, document.getElementById(`step-${name}`)]));
const order = Object.values(steps);
let writing = false;

const paragraph = (text, className = "") => Object.assign(document.createElement("p"), { textContent: text, className });
const button = (text, act, className = "main") => {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: text, className });
  b.addEventListener("click", act);
  return b;
};
const link = (text, href) => Object.assign(document.createElement("a"), { textContent: text, href });

// Makes `step` the one under way, showing `content`. A reader who pressed a button keeps the focus.
function show(step, ...content) {
  const pressed = list.contains(document.activeElement) || document.activeElement === document.body;
  const at = order.indexOf(step);
  order.forEach((li, i) => {
    li.classList.toggle("done", i < at);
    li.toggleAttribute("aria-current", i === at);
    if (i === at) li.setAttribute("aria-current", "step");
    if (i > at) li.querySelector(".now").replaceChildren();
    if (i < at) li.querySelectorAll(".now button").forEach((b) => b.remove());
  });
  const now = step.querySelector(".now");
  now.replaceChildren(...content);
  said.textContent = content.filter((node) => node.tagName === "P").map((node) => node.textContent).join(" ");
  if (pressed) {
    now.querySelector("button")?.focus({ preventScroll: true });
    step.scrollIntoView({ block: "nearest" });
  }
}

// What went wrong, on `step`, with the way on.
function wrong(step, error, ...ways) {
  if (!(error instanceof ProbeError || error instanceof RomError)) console.error(error);
  const known = error instanceof ProbeError || error instanceof RomError;
  const text = paragraph(known ? error.message : `Something went wrong: ${error.message}`, "wrong");
  const help = {
    permission: navigator.userAgent.includes("Linux")
      ? link("Give yourself permission", list.dataset.permission) : "Close other programs that use it, unplug it and plug it in again.",
    jumper: link("Update it with the jumper", list.dataset.jumper),
  }[error.help];
  if (help) text.append(" ", help, help.tagName ? "." : "");
  show(step, text, ...ways);
}

// The newest release, as the site serves it: read once, and checked before a probe is touched.
let reading;
const release = () => (reading ??= readRelease().catch((error) => {
  reading = undefined;
  throw error;
}));
async function readRelease() {
  const get = async (name) => {
    const reply = await fetch(list.dataset.image + name, { cache: "no-cache" });
    if (!reply.ok) throw new ProbeError("Verge couldn't be downloaded. Nothing on the probe has changed.");
    return reply;
  };
  const about = await (await get("firmware.json")).json();
  const data = new Uint8Array(await (await get("firmware.bin")).arrayBuffer());
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  if ([...sum].map((byte) => byte.toString(16).padStart(2, "0")).join("") !== about.sha256) {
    throw new ProbeError("The download of Verge is damaged. Nothing on the probe has changed. Load the page again.");
  }
  let at = 0;
  const runs = about.runs.map(({ address, length }) => ({ address, data: data.subarray(at, (at += length)) }));
  return { ...about, runs };
}

const start = (...first) => show(steps.connect, ...first, button("Connect", connect), button("Start at step 2", () => again(), "plain"));

async function connect() {
  let device;
  try {
    device = await navigator.usb.requestDevice({ filters: [PROBE] });
  } catch (error) {
    // The reader closed the list.
    if (error.name === "NotFoundError") return start();
    return wrong(steps.connect, error, button("Try again", connect));
  }
  show(steps.connect, paragraph("Asking the probe what it runs…"));
  let probe;
  try {
    const { tag, boards } = await release();
    probe = await Probe.open(device);
    probe.check(boards);
    const name = BOARDS[probe.board];
    const found = paragraph(`${name[0].toUpperCase()}${name.slice(1)}, running ${probe.runs}.`, "found");
    if (probe.verge && probe.version === tag) {
      await probe.close();
      return show(steps.connect, found, paragraph("That's the latest version, so there's nothing to do."), button("Connect another", connect, ""));
    }
    const about = probe.verge ? [] : [paragraph("Verge replaces NXP's firmware, and the probe gets a new serial number.")];
    show(steps.connect, found, ...about, button(`Install Verge ${tag}`, () => restart(probe)));
  } catch (error) {
    await probe?.close();
    // Trying the same probe again can't help one that is refused for what it is.
    wrong(steps.connect, error, error.final ? button("Connect another", connect, "") : button("Try again", connect));
  }
}

async function restart(probe) {
  try {
    await probe.enterBootloader();
    again();
  } catch (error) {
    await probe.close();
    wrong(steps.connect, error, button("Try again", connect));
  }
}

const again = (...first) => show(steps.again, ...first, button("Pick it again", pick));

// A bootloader as rom.js wants it.
class HidPipe {
  constructor(device) {
    this.device = device;
    this.reports = [];
    device.addEventListener("inputreport", ({ reportId, data }) => {
      this.reports.push({ id: reportId, bytes: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) });
      this.wake?.();
    });
  }
  send(id, bytes) {
    return this.device.sendReport(id, bytes);
  }
  async receive(ms) {
    if (!this.reports.length) {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, ms);
        this.wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
    }
    return this.reports.shift() ?? null;
  }
}

async function pick() {
  let device;
  try {
    [device] = await navigator.hid.requestDevice({ filters: [BOOTLOADER] });
  } catch (error) {
    return wrong(steps.again, error, button("Try again", pick));
  }
  if (!device) return again(paragraph("If the list was empty, wait a few seconds for the probe to restart and try again."));
  const bar = Object.assign(document.createElement("div"), { className: "bar" }), fill = document.createElement("i");
  bar.append(fill);
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-label", "Installing");
  const count = paragraph("Starting…", "count");
  writing = true;
  try {
    const { tag, runs } = await release();
    try {
      await device.open();
    } catch {
      throw new ProbeError("Your computer doesn't let the browser open the probe.", { help: "permission" });
    }
    show(steps.write, count, bar);
    const rom = new Rom(new HidPipe(device));
    const parts = { erase: ["Making room", 0], write: ["Writing", 1], verify: ["Checking", 2] };
    await program(rom, runs, (step, done, total) => {
      const [word, before] = parts[step], all = (before + done / total) / 3, percent = Math.floor(100 * all);
      count.textContent = `${word}, ${percent}%`;
      fill.style.transform = `scaleX(${all})`;
      bar.setAttribute("aria-valuenow", percent);
    });
    await rom.reset();
    show(steps.write, paragraph(`Done. Verge ${tag} is on the probe.`, "found"),
      paragraph("Your debugger finds it as it did before. If you fitted a jumper, unplug the probe and take it off."),
      button("Connect another", connect, ""));
  } catch (error) {
    wrong(steps.again, error, paragraph("The probe is waiting for its firmware. Unplug it, plug it in again and pick it again."), button("Pick it again", pick));
  } finally {
    writing = false;
    await device.close().catch(() => {});
  }
}

addEventListener("beforeunload", (event) => {
  if (writing) event.preventDefault();
});

if (navigator.usb && navigator.hid) {
  start();
} else {
  show(steps.connect, paragraph("This browser doesn't let a page use USB devices. Open the page in Chrome or Edge on a computer.", "wrong"));
}
