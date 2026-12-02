// Verge's headline as two bars from a zero baseline, NXP's firmware's then Verge's, in the figure at
// the head of Verge's page. Their tops are the project mark's step. Played once when the figure first
// comes into view: a pen draws the mark's band, under NXP's run, up the riser, under Verge's run; after
// a hold the band's lower edge moves down to the baseline and the axis comes in, so the sequence ends
// as a plain bar chart. Everything drawn is part of the finished bars. The headline comes from
// data/landing.json (mculink-bench's extract.py writes it) through the page; colours and type from
// tokens.css.
(() => {
const DATA = JSON.parse(document.getElementById("data").textContent);
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const f1 = (v) => v.toFixed(1);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const NS = "http://www.w3.org/2000/svg";
const h = DATA.headline;
const num = (s) => parseFloat(String(s).replace(/,/g, ""));

const VIEW = { w: 400, h: 350 };
const BASE = 306, TALL = 214;                      // baseline, and the taller bar's height
const BAR = 150, GAP = 4, LEFT = 54, RIGHT = LEFT + 2 * BAR + GAP;
const bars = [
  { id: "nxp", value: num(h.stock), x: LEFT, colour: "--series-nxp", name: "NXP's firmware", figure: h.stock,
    label: `NXP's firmware V3.174: ${h.stock} KiB/s at ${h.stockAt} MHz, the fastest clock it reads right at`,
    tip: `<b>NXP's firmware V3.174</b><br>${h.stock} KiB/s at ${h.stockAt} MHz, the fastest<br>clock it reads right at` },
  { id: "verge", value: num(h.ours), x: LEFT + BAR + GAP, colour: "--series-verge", name: "Verge", figure: h.ours,
    label: `Verge, ${h.oursName}: ${h.ours} KiB/s at ${h.oursAt} MHz`,
    tip: `<b>Verge, ${h.oursName}</b><br>${h.ours} KiB/s at ${h.oursAt} MHz` },
];
const top = Math.max(...bars.map((b) => b.value));
const yOf = (v) => BASE - TALL * v / top;
for (const b of bars) { b.top = yOf(b.value); b.height = BASE - b.top; }
const [nxp, verge] = bars;
// Gridlines at round values up to the taller bar.
const STEP = 1000, TICKS = [...Array(Math.floor(top / STEP) + 1).keys()].map((i) => i * STEP);

// The mark's step is a band 6 of its 64 units thick under its top edge, the riser's band on the high
// side. Scaled as the dial it replaced scaled the mark (158 units to the mark's 23).
const BAND = 6 * 158 / 23;
for (const b of bars) b.band = Math.min(BAND, b.height);
const LOWLINE = nxp.top + nxp.band;                 // the bottom of the band under NXP's run

// The pen's path: NXP's run, the riser, Verge's run. Each part gets time in proportion to its length,
// so the riser takes its share, and the pen eases into and out of each corner, as a plotter turns.
const RISER = LEFT + BAR + GAP / 2;
const RUN_LOW = RISER - nxp.x, RISE = nxp.top - verge.top, RUN_HIGH = verge.x + BAR - RISER;
const LENGTH = RUN_LOW + RISE + RUN_HIGH;
const PEN = { ms: 780 };
const easeInOutSine = (p) => 0.5 - Math.cos(Math.PI * p) / 2;
const easeInOutCubic = (p) => p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
const penAt = (t) => {
  const budget = LENGTH * clamp01(t / PEN.ms);
  let before = 0;
  for (const part of [RUN_LOW, RISE, RUN_HIGH]) {
    if (budget <= before + part) return before + part * easeInOutSine((budget - before) / part);
    before += part;
  }
  return LENGTH;
};
const lowX = (s) => nxp.x + Math.min(s, RUN_LOW);
const riseP = (s) => clamp01((s - RUN_LOW) / RISE);
const highX = (s) => s <= RUN_LOW + RISE ? -Infinity : RISER + (s - RUN_LOW - RISE);
// After a hold, one eased motion: the band's lower edge, the step's own shape, moves straight down,
// so each bar fills to the same depth under its top until it meets the baseline. The axis comes in
// over the same time.
const EXTEND = { from: PEN.ms + 220, ms: 620 };
const END = EXTEND.from + EXTEND.ms;
const extendP = (t) => easeInOutCubic(clamp01((t - EXTEND.from) / EXTEND.ms));
let pos = -1;

// Drawn at rest: whole bars, values and axis, and no reference to anything by id, which reader view
// cannot resolve. Each colour comes from the face's variables in a style; the presentation attributes
// under it keep the chart legible where styles are stripped.
function draw() {
  const host = document.getElementById("barface");
  const shown = host.clientWidth || VIEW.w, fs = (base) => Math.max(base, 11 * VIEW.w / Math.min(shown, 480));
  const figures = `font-family='${css("--font-figures")}' font-weight="${css("--figures-weight")}" font-stretch="${css("--figures-stretch")}"`;
  const text = `font-family='${css("--font-text")}'`;
  const s = [`<svg viewBox="0 0 ${VIEW.w} ${VIEW.h}" role="group" aria-label="Write rate over SWD through probe-rs, in KiB/s">`];
  s.push(`<g class="axis" aria-hidden="true">`
    + TICKS.filter((v) => v > 0).map((v) => `<line x1="${LEFT - 6}" x2="${RIGHT}" y1="${f1(yOf(v))}" y2="${f1(yOf(v))}" stroke="currentColor" stroke-opacity="0.25" stroke-width="1" style="stroke: var(--hair); stroke-opacity: 1"/>`).join("")
    + TICKS.map((v) => `<text x="${LEFT - 10}" y="${f1(yOf(v) + fs(11) * 0.35)}" text-anchor="end" ${text} font-size="${fs(11)}" fill="currentColor" style="fill: var(--ink-2)">${v.toLocaleString("en")}</text>`).join("")
    + `<text x="${LEFT - 10}" y="${f1(yOf(TICKS.at(-1)) - fs(11) * 1.4)}" text-anchor="end" ${text} font-size="${fs(11)}" font-weight="600" fill="currentColor" style="fill: var(--ink-2)">KiB/s</text>`
    + bars.map((b) => `<text x="${f1(b.x + BAR / 2)}" y="${f1(BASE + 8 + fs(12))}" text-anchor="middle" ${text} font-weight="600" font-size="${fs(12)}" fill="currentColor" style="fill: var(--ink)">${b.name}</text>`).join("")
    + `</g>`);
  s.push(`<g class="fills" aria-hidden="true">` + bars.map((b) => `<g class="reveal" data-bar="${b.id}"><rect class="fill" data-bar="${b.id}" x="${f1(b.x)}" y="${f1(b.top)}" width="${BAR}" height="${f1(b.height)}" fill="currentColor" style="fill: var(${b.colour})"/></g>`).join("") + `</g>`);
  s.push(`<line x1="${LEFT - 6}" x2="${RIGHT}" y1="${BASE + 0.5}" y2="${BASE + 0.5}" stroke="currentColor" stroke-width="1" style="stroke: var(--ink-2)"/>`);
  // Each bar's value over it; during the sequence, shown a character at a time as the pen passes.
  s.push(`<g class="values" aria-hidden="true">` + bars.map((b) => `<g class="value" data-bar="${b.id}"><text x="${f1(b.x + BAR / 2)}" y="${f1(b.top - 10)}" text-anchor="middle" fill="currentColor" style="fill: var(--ink); paint-order: stroke; stroke: var(--page); stroke-width: 5px; stroke-linejoin: round">`
    + `<tspan ${figures} font-size="${fs(22)}">${b.figure}</tspan><tspan ${text} font-size="${fs(12)}" font-weight="500" style="fill: var(--ink-2)" dx="4">KiB/s</tspan></text></g>`).join("") + `</g>`);
  // Each bar with its value and name as one focusable target that says what it is; its tip carries the
  // version or build and the clock.
  for (const b of bars) {
    const y0 = b.top - 10 - fs(22), y1 = BASE + 12 + fs(12);
    s.push(`<g class="bar" data-bar="${b.id}" tabindex="0" role="img" aria-label="${b.label}" data-tip="${b.tip}">`
      + `<rect class="hit" fill="transparent" x="${f1(b.x)}" y="${f1(y0)}" width="${BAR}" height="${f1(y1 - y0)}"/>`
      + `<rect class="focus" fill="none" stroke="none" style="stroke: var(--ink)" stroke-width="2" rx="4" x="${f1(b.x - 3)}" y="${f1(y0 - 3)}" width="${BAR + 6}" height="${f1(y1 - y0 + 6)}"/></g>`);
  }
  s.push(`</svg><div class="tip" id="bartip" hidden></div>`);
  host.innerHTML = s.join("");
  // Each value's right character edges, for the reveal.
  for (const t of host.querySelectorAll(".value text")) {
    t.dataset.edges = [...Array(t.getNumberOfChars()).keys()].map((c) => { const e = t.getExtentOfChar(c); return f1(e.x + e.width + 3); }).join(" ");
  }
  frame();
}

// The sequence's clips: how far down each fill reaches ("grow"), how much of it the pen has passed
// ("reveal"), and how much of each value it has passed. They exist only while the sequence plays.
function sequenceClips(svg, on) {
  const clips = [...svg.querySelectorAll("clipPath")];
  if (!on) {
    for (const c of clips) c.remove();
    for (const g of svg.querySelectorAll("[clip-path]")) g.removeAttribute("clip-path");
    return;
  }
  if (clips.length) return;
  const clip = (id, rects, el) => {
    const c = svg.insertBefore(document.createElementNS(NS, "clipPath"), svg.firstChild);
    c.id = id;
    for (const [cls, x, y, width, height] of rects) {
      const r = c.appendChild(document.createElementNS(NS, "rect"));
      r.setAttribute("class", cls);
      for (const [k, v] of Object.entries({ x, y, width, height })) r.setAttribute(k, f1(v));
    }
    el.setAttribute("clip-path", `url(#${id})`);
  };
  // Verge's fill also holds the riser's band, one band wide down its inside edge.
  const strip = (cls) => [cls, verge.x, verge.top, BAND, LOWLINE - verge.top];
  for (const b of bars) {
    clip(`bar-grow-${b.id}`, [["grow", b.x, b.top, BAR, 0], ...(b === verge ? [strip("strip")] : [])], svg.querySelector(`.fill[data-bar="${b.id}"]`));
    clip(`bar-reveal-${b.id}`, [["run", b.x, 0, 0, VIEW.h], ...(b === verge ? [strip("climb")] : [])], svg.querySelector(`.reveal[data-bar="${b.id}"]`));
    const t = svg.querySelector(`.value[data-bar="${b.id}"] text`), box = t.getBBox();
    clip(`bar-shown-${b.id}`, [["shown", 0, box.y - 4, 0, box.height + 8]], svg.querySelector(`.value[data-bar="${b.id}"]`));
  }
}

function frame() {
  const svg = document.querySelector("#barface svg");
  if (!svg) return;
  const t = pos, playing = t >= 0 && t < END;
  // Before the sequence the figure is hidden by style, which reader view drops, so it shows the chart.
  for (const g of svg.querySelectorAll(".fills, .values, .axis")) g.style.visibility = t < 0 ? "hidden" : "";
  sequenceClips(svg, playing);
  svg.querySelector(".axis").style.opacity = t < 0 ? "" : extendP(t);
  if (!playing) return;
  const s = penAt(t), done = t >= PEN.ms;
  const set = (sel, k, v) => svg.querySelector(sel).setAttribute(k, f1(v));
  // What the pen has passed of each fill: NXP's band left to right, the riser's band climbing with the
  // pen, Verge's band left to right; everything once the pen is done.
  set(`#bar-reveal-nxp .run`, "width", done ? BAR : Math.max(0, Math.min(BAR, lowX(s) - nxp.x)));
  set(`#bar-reveal-verge .run`, "width", done ? BAR : Math.max(0, Math.min(BAR, highX(s) - verge.x)));
  const climbTop = LOWLINE - riseP(s) * (LOWLINE - verge.top);
  set(`#bar-reveal-verge .climb`, "y", climbTop);
  set(`#bar-reveal-verge .climb`, "height", s <= RUN_LOW ? 0 : LOWLINE - climbTop);
  // How far down each fill reaches: the same depth under each run, and the riser's band as deep under
  // NXP's run, so the fill's lower edge keeps the step's shape.
  const depth = BAND + (TALL - BAND) * extendP(t);
  for (const b of bars) set(`#bar-grow-${b.id} .grow`, "height", Math.min(depth, b.height));
  set(`#bar-grow-verge .strip`, "height", Math.min(nxp.top + depth, BASE) - verge.top);
  // Values, a whole character at a time as the pen passes along their bar's run.
  for (const [b, x] of [[nxp, lowX(s)], [verge, highX(s)]]) {
    const edges = svg.querySelector(`.value[data-bar="${b.id}"] text`).dataset.edges.split(" ").map(Number).filter((e) => done || e <= x + 3);
    set(`#bar-shown-${b.id} .shown`, "width", edges.length ? Math.max(...edges) : 0);
  }
}

// A bar's tip sits inside the bar under its top, centred on it and kept within the figure.
function barTip(g) {
  const host = document.getElementById("barface"), tip = document.getElementById("bartip");
  if (!g) { tip.hidden = true; return; }
  tip.innerHTML = g.dataset.tip; tip.hidden = false;
  const box = g.querySelector(".hit").getBoundingClientRect(), at = host.getBoundingClientRect();
  const b = bars.find((x) => x.id === g.dataset.bar);
  const scale = host.querySelector("svg").getBoundingClientRect().width / VIEW.w;
  const left = box.left - at.left + box.width / 2 - tip.offsetWidth / 2;
  tip.style.left = `${f1(Math.max(0, Math.min(host.clientWidth - tip.offsetWidth, left)))}px`;
  tip.style.top = `${f1(b.top * scale + 10)}px`;
}
const host = document.getElementById("barface");
document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#barface .bar")) barTip(null); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !e.defaultPrevented) barTip(null); });
// By delegation: the chart is redrawn on a change of face or width.
host.addEventListener("pointerover", (e) => { const g = e.target.closest(".bar"); if (g) barTip(g); });
host.addEventListener("pointerout", (e) => { const g = e.target.closest(".bar"); if (g && e.pointerType === "mouse" && !g.contains(e.relatedTarget)) barTip(null); });
host.addEventListener("focusin", (e) => { const g = e.target.closest(".bar"); if (g) barTip(g); });
host.addEventListener("focusout", () => barTip(null));

function advance(p) { if (p > pos) { pos = Math.min(p, END); frame(); } }
const finish = () => advance(END);
function start(delay = 0) {
  if (pos >= 0) return;
  if (reduced.matches) return finish();
  const t0 = performance.now() + delay;
  const tick = (now) => { if (now >= t0) advance(now - t0); if (pos < END) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

window.addEventListener("resize", draw);
document.addEventListener("facechange", draw);
if (reduced.matches) finish();
reduced.addEventListener("change", () => { if (reduced.matches) finish(); });
window.addEventListener("beforeprint", finish);
draw();
// The sequence starts when the chart is first mostly in view, once the type it draws in has loaded.
document.fonts.ready.then(() => {
  draw();
  const io = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) { io.disconnect(); start(250); } }, { threshold: 0.5 });
  io.observe(host);
});
})();
