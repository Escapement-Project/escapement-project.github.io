// The board section of Verge's page. A signal lights every pin that carries it, on the drawing and in
// a list; a part opens its card in the list's place. An address such as #pro-J4 opens that part, so a
// doc can point at a jumper. What is on each board comes from design/boards.toml, through the page.
(() => {
const root = document.querySelector(".board");
const { signals, boards } = JSON.parse(document.getElementById("boards").textContent);
const $ = (selector, within = root) => within.querySelector(selector);
const $$ = (selector, within = root) => [...within.querySelectorAll(selector)];
const el = (tag, props, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const find = $(".board-find"), look = $(".board-look"), card = $(".board-card"), list = $(".board-parts"), where = $(".board-where");
const [signalsHead, listHead] = $$("h3", look);

let board, signal = "", open = null;                  // the board shown, the signal lit, the part whose card is open
const drawing = () => $(`#board-${board.id}`);
const title = (part) => part.group || part.ref;
const carries = (part) => part.pins.filter((pin) => pin.tags.includes(signal));
const together = (part) => part.group ? board.parts.filter((p) => p.group === part.group) : [part];
const code = (text) => text.split("`").map((s, i) => i % 2 ? el("code", { textContent: s }) : s);
const label = (part) => el("span", { className: "board-part", textContent: title(part) });

// Brightness over time, up is bright. board.css has a pattern of each name.
const PATTERNS = {
  on: "M0 3H66", off: "M0 17H66", breathe: "M0 17L16.5 3L33 17L49.5 3L66 17", rise: "M0 17L22 3V17L44 3V17L66 3V17",
  fall: "M0 17V3L22 17V3L44 17V3L66 17", dip: "M0 3L16.5 17L33 3L49.5 17L66 3", flicker: "M0 17H8V3H14V17H20V3H26V17H32V3H38V17H58V3H64V17H66",
};
function play(light, pattern) {
  light.classList.remove("plays", ...Object.keys(PATTERNS));
  if (pattern) light.classList.add("plays", pattern);
}

// Parts stand out and the rest step back; `pin` says which of their pins are lit.
function show(parts, pin = () => false) {
  const refs = parts.map((p) => p.ref);
  drawing().classList.toggle("some", refs.length > 0);
  for (const g of $$(".part", drawing())) g.classList.toggle("on", refs.includes(g.dataset.ref));
  for (const g of $$(".pin", drawing())) { g.classList.toggle("on", pin(g)); if (g.matches(".light")) play(g); }
}
const showSignal = () => show(signal ? board.parts.filter((p) => carries(p).length) : [], (g) => !!signal && g.dataset.tags.split(" ").includes(signal));

function draw() {
  root.dataset.board = board.id;
  $(`input[value="${board.id}"]`).checked = true;
  look.hidden = !!open;
  card.hidden = !open;
  if (open) { fill(open); show(together(open)); return; }
  const words = find.value.trim().toLowerCase();
  const here = signals.filter(([id]) => board.parts.some((p) => p.pins.some((pin) => pin.tags.includes(id))));
  const hits = words ? here.filter(([, name, also]) => name.toLowerCase().includes(words) || also.split(" ").some((w) => w.startsWith(words))) : here;
  // A search that means one signal lights it.
  if (words && !hits.some(([id]) => id === signal)) signal = hits[0]?.[0] ?? "";
  if (!here.some(([id]) => id === signal)) signal = "";
  signalsHead.hidden = !hits.length;
  $(".board-signals").replaceChildren(...hits.map(([id, name]) => {
    const b = el("button", { type: "button", textContent: name, onclick: () => { signal = signal === id ? "" : id; draw(); $(`[data-signal="${id}"]`).focus(); } });
    b.dataset.signal = id;
    b.setAttribute("aria-pressed", id === signal);
    return b;
  }));
  // A pin the data calls easy to clip onto comes first.
  const rank = (p) => carries(p).some((pin) => pin.note.startsWith("Easy")) ? 0 : 1;
  where.replaceChildren(...board.parts.filter((p) => signal && carries(p).length).sort((a, b) => rank(a) - rank(b)).map((p) => {
    const pins = carries(p), note = pins.length === 1 ? pins[0].note : "";
    return el("li", {}, label(p), el("span", {}, `${pins.length > 1 ? "pins" : "pin"} ${pins.map((pin) => pin.n).join(", ")} `,
      el("span", { className: "quiet", textContent: `${note} ${p.name}`.trim() })));
  }));
  const text = (p) => [title(p), p.ref, p.name, p.what, p.words, p.shape === "leds" && `led light ${p.pins.map((pin) => `${pin.n} ${pin.name}`).join(" ")}`].join(" ").toLowerCase();
  const parts = board.parts.filter((p) => together(p)[0] === p && text(p).includes(words));
  listHead.hidden = !parts.length;
  list.replaceChildren(...parts.map((p) => {
    const b = el("button", { type: "button", onclick: () => pick(p) }, label(p), el("span", { textContent: p.name }));
    b.dataset.ref = p.ref;
    return el("li", {}, b);
  }));
  showSignal();
}

function fill(part) {
  const name = /^[A-Z]{2}|^[A-Z]\w*\d/.test(part.name) ? part.name : part.name[0].toLowerCase() + part.name.slice(1);
  card.replaceChildren(el("button", { type: "button", className: "board-back", textContent: "Everything on it", onclick: () => pick(null) }),
    el("h3", { textContent: `${title(part)}: ${name}` }), el("p", {}, ...code(part.what)));
  if (part.shape === "leds") return fillLights(part);
  const named = part.pins.filter((pin) => pin.name);
  if (!named.length) return;
  const id = (pin) => `${part.ref}.${pin.n}`;
  // A connector's pins as they sit on the board. A jumper's or a long row's say nothing the table doesn't.
  const xs = [...new Set(part.pins.map((pin) => pin.x))].sort((a, b) => a - b), ys = [...new Set(part.pins.map((pin) => pin.y))].sort((a, b) => a - b);
  if (xs.length <= 7 && named.length > 2 && !part.jumper) {
    const grid = el("div", { className: "board-pins" });
    grid.style.gridTemplateColumns = `repeat(${xs.length}, minmax(0, 1fr))`;
    if (xs.length < 4) grid.style.maxWidth = `${xs.length * 110}px`;
    for (const y of ys) for (const x of xs) {
      const pin = part.pins.find((p) => p.x === x && p.y === y);
      const cell = pin ? el("div", { className: pin.name ? "" : "spare" }, el("b", { textContent: pin.n }), pin.name || "–") : el("div");
      if (pin) cell.dataset.pin = id(pin);
      grid.append(cell);
    }
    card.append(grid, el("p", { className: "quiet", textContent: part.look || "As you see them in the drawing." }));
  }
  card.append(el("table", {}, el("tbody", {}, ...named.map((pin) => {
    const row = el("tr", {}, el("td", { textContent: pin.n }), el("td", { textContent: pin.name }), el("td", { className: "quiet", textContent: pin.note }));
    row.dataset.pin = id(pin);
    return row;
  }))));
}

// One line a pattern, which plays on the board and in the line: on a phone the board has scrolled away.
function fillLights(part) {
  const lines = el("div", { className: "board-lights" });
  for (const pin of part.pins) {
    if (!pin.states.length) continue;
    lines.append(el("h4", {}, pin.name, el("span", { className: "quiet", textContent: pin.n })));
    for (const [pattern, meaning] of pin.states) {
      const line = el("button", { type: "button" });
      line.innerHTML = `<svg viewBox="0 0 100 20" aria-hidden="true"><g class="light ${pin.colour}"><rect x="3" y="4" width="22" height="12" rx="1.5" class="led"/><rect x="1" y="1.5" width="26" height="17" rx="4" class="glow"/></g><path transform="translate(34)" d="${PATTERNS[pattern]}"/></svg>`;
      line.append(el("span", { textContent: meaning }));
      line.onclick = line.onfocus = line.onpointerenter = () => {
        for (const other of $$("button", lines)) { other.classList.toggle("on", other === line); play($(".light", other), other === line && pattern); }
        for (const light of $$(".light", drawing())) play(light, light.dataset.pin === `${part.ref}.${pin.n}` && pattern);
      };
      lines.append(line);
    }
  }
  if (lines.childElementCount) card.append(el("p", { className: "quiet", textContent: "Pick a line to see the light do it. The graphs show brightness over time." }), lines);
}

// Opening a card or going back moves the focus with it. The list may have been scrolled far past the
// card's top, and the card's list may be shorter, so the page follows only when its place is lost.
function pick(part) {
  const from = open;
  open = part;
  draw();
  const target = open ? $(".board-back") : $(`[data-ref="${together(from)[0].ref}"]`, list) || find;
  target.focus({ preventScroll: true });
  const { top } = target.getBoundingClientRect(), header = document.querySelector("header").getBoundingClientRect().bottom;
  if (top < header || top > innerHeight - 120) (open ? card : target).scrollIntoView({ block: open ? "start" : "center" });
}

// A pin pointed at in the drawing, the grid or the table shows in all three.
const point = (id) => { for (const e of $$("[data-pin]:not(.light)")) e.classList.toggle("on", e.dataset.pin === id); };
card.addEventListener("pointerover", (e) => point(e.target.closest("[data-pin]")?.dataset.pin));
card.addEventListener("pointerleave", () => point());
$(".board-figure").addEventListener("pointerover", (e) => { if (open) point(e.target.closest(".part.on .pin")?.dataset.pin); });
$(".board-figure").addEventListener("click", (e) => {
  const part = board.parts.find((p) => p.ref === e.target.closest(".part")?.dataset.ref);
  if (part) pick(open && together(open).includes(part) ? null : part);
});
list.addEventListener("pointerover", (e) => { const b = e.target.closest("button"); if (b) show(together(board.parts.find((p) => p.ref === b.dataset.ref))); });
list.addEventListener("pointerleave", showSignal);
find.addEventListener("input", () => { signal = ""; draw(); });
root.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.defaultPrevented) return;
  if (open) pick(null);
  else if (find.value || signal) { find.value = signal = ""; draw(); }
  else return;
  e.preventDefault();
});
for (const input of $$("[name=board]")) input.onchange = () => { board = boards.find((b) => b.id === input.value); open = null; draw(); };

function follow() {
  const address = decodeURIComponent(location.hash.slice(1)).toLowerCase();
  for (const b of boards) for (const p of b.parts) {
    if (address !== p.address.toLowerCase()) continue;
    board = b; open = p; draw();
    root.scrollIntoView({ block: "start" });
    return true;
  }
}
addEventListener("hashchange", follow);
board = boards.find((b) => b.id === root.dataset.board);
if (!follow()) draw();
})();
