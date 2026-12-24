// The boards on the docs page Pins and jumpers. A signal lights every pin that carries it, on the drawing and in
// a list; a part opens its card in the list's place. An address such as #pro-J4 opens that part, so a
// doc can point at a jumper. What is on each board comes from design/boards.toml, through the page.
(() => {
const root = document.querySelector(".board");
const { signals, boards } = JSON.parse(document.getElementById("boards").textContent);
const $ = (selector, within = root) => within.querySelector(selector);
const $$ = (selector, within = root) => [...within.querySelectorAll(selector)];
const el = (tag, props, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const find = $(".board-find"), look = $(".board-look"), card = $(".board-card"), list = $(".board-parts"), where = $(".board-where");
const figure = $(".board-figure"), tip = $(".board-tip");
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
// A jumper in the place its setting `at` gives it.
const fit = (part, at) => { for (const p of together(part)) for (const cap of $$(`[data-ref="${p.ref}"] .jumper`, drawing())) cap.classList.toggle("on", cap.matches(`.at-${at}`)); };
const showSignal = () => show(signal ? board.parts.filter((p) => carries(p).length) : [], (g) => !!signal && g.dataset.tags.split(" ").includes(signal));

// "J4: update jumper (ISP)". A name that starts with an acronym or a part number keeps its capital.
const heading = (part) => `${title(part)}: ${/^[A-Z]{2}|^[A-Z]\w*\d/.test(part.name) ? part.name : part.name[0].toLowerCase() + part.name.slice(1)}`;

// The tip beside a part: what it is for, and the pin or the light under the pointer.
function hint(part, pin) {
  tip.hidden = !part;
  if (!part) return;
  const light = part.shape === "leds" && pin?.note;
  tip.replaceChildren(el("b", { textContent: light ? [pin.name, pin.n].filter(Boolean).join(", ") : heading(part) }), el("p", {}, ...code(light || part.what)));
  if (!light && pin?.name) tip.append(el("p", {}, el("b", { textContent: `Pin ${pin.n}` }), ` ${pin.name}. ${pin.note}`));
  const at = figure.getBoundingClientRect(), box = $(`[data-ref="${part.ref}"]`, drawing()).getBoundingClientRect();
  const left = box.left - at.left + (box.width - tip.offsetWidth) / 2;
  const below = box.bottom + 8 + tip.offsetHeight < innerHeight;
  tip.style.left = `${Math.max(0, Math.min(at.width - tip.offsetWidth, left))}px`;
  tip.style.top = `${(below ? box.bottom + 8 : box.top - 8 - tip.offsetHeight) - at.top}px`;
}

function draw() {
  hint();
  root.dataset.board = board.id;
  $(`input[value="${board.id}"]`).checked = true;
  look.hidden = !!open;
  card.hidden = !open;
  for (const part of board.parts) if (part.settings) fit(part, 0);
  if (open) { fill(open); show(together(open)); return; }
  const words = find.value.trim().toLowerCase();
  const here = signals.filter(([id]) => board.parts.some((p) => p.pins.some((pin) => pin.tags.includes(id))));
  const hits = words ? here.filter(([, , name, also]) => name.toLowerCase().includes(words) || also.split(" ").some((w) => w.startsWith(words))) : here;
  // A search that means one signal lights it.
  if (words && !hits.some(([id]) => id === signal)) signal = hits[0]?.[0] ?? "";
  if (!here.some(([id]) => id === signal)) signal = "";
  signalsHead.hidden = !hits.length;
  const chip = ([id, , name]) => {
    const b = el("button", { type: "button", textContent: name, onclick: () => { signal = signal === id ? "" : id; draw(); $(`[data-signal="${id}"]`).focus(); } });
    b.dataset.signal = id;
    b.setAttribute("aria-pressed", id === signal);
    return b;
  };
  // Where the lit signal is stands under its own group, near the press that lit it.
  const groups = [...new Set(hits.map(([, group]) => group))], lit = hits.find(([id]) => id === signal)?.[1] ?? groups.at(-1);
  $(".board-signals").replaceChildren(...groups.flatMap((group) => {
    const row = el("div", {}, el("span", { textContent: group }), el("div", {}, ...hits.filter((s) => s[1] === group).map(chip)));
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", group);
    return group === lit ? [row, where] : [row];
  }));
  // A pin the data calls easy to clip onto comes first.
  const rank = (p) => carries(p).some((pin) => pin.note.startsWith("Easy")) ? 0 : 1;
  where.replaceChildren(...board.parts.filter((p) => signal && carries(p).length).sort((a, b) => rank(a) - rank(b)).map((p) => {
    const pins = carries(p), note = pins.length === 1 ? pins[0].note : "";
    // Pins that do different jobs, as SPI's do, are told apart, and lit on the connector.
    if (new Set(pins.map((pin) => pin.name)).size > 1) return el("li", {}, label(p), el("div", {}, el("span", { className: "quiet", textContent: p.name }),
      ...pins.map((pin) => el("div", {}, `pin ${pin.n} ${pin.name} `, el("span", { className: "quiet", textContent: pin.note })))),
      el("div", {}, face(p, { lit: pins }), p.look ? el("p", { className: "quiet", textContent: p.look }) : ""));
    return el("li", {}, label(p), el("span", {}, `${pins.length > 1 ? "pins" : "pin"} ${pins.map((pin) => pin.n).join(", ")} `,
      el("span", { className: "quiet", textContent: note ? `${p.name}. ${note}` : p.name })));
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
  card.replaceChildren(el("button", { type: "button", className: "board-back", textContent: "Back", onclick: () => pick(null) }),
    el("h3", { textContent: heading(part) }), el("p", {}, ...code(part.what)));
  if (part.shape === "leds") return fillLights(part);
  if (part.shape === "usb") {
    // A micro-B socket's mouth: wide above, its lower corners cut, a tongue with five contacts.
    const contacts = [0, 1, 2, 3, 4].map((i) => `<rect x="${30.5 + 8 * i}" y="17" width="4" height="5"/>`).join("");
    card.insertAdjacentHTML("beforeend", `<svg class="board-mouth" viewBox="0 0 97 40" aria-hidden="true"><path d="M3 3H94V20L82 37H15L3 20Z"/><path d="M8 8H89V18.5L79.5 32H17.5L8 18.5Z"/><rect x="26" y="12" width="45" height="10" rx="1"/>${contacts}</svg>`);
    card.append(el("p", { className: "quiet", textContent: "Looking into the socket." }));
  }
  if (part.settings) return fillSettings(part);
  const named = part.pins.filter((pin) => pin.name);
  if (!named.length) return;
  const key = part.key ? " The gap in the frame is the key: the tab on the cable's plug goes there." : "";
  card.append(face(part), el("p", { className: "quiet", textContent: (part.look || "As you see them in the drawing.") + key }));
  card.append(el("table", {}, el("tbody", {}, ...named.map((pin) => {
    const row = el("tr", {}, el("td", { textContent: pin.n }), el("td", { textContent: pin.name }), el("td", { className: "quiet", textContent: pin.note }));
    row.dataset.pin = `${part.ref}.${pin.n}`;
    return row;
  }))));
}

// A connector's pins as they sit on the board, with a jumper over the ones it joins, or some lit and the
// rest only numbered. A column with nothing connected is narrower, which leaves the others room for
// their names.
function face(part, { joined = [], lit } = {}) {
  const line = (axis) => [...new Set(part.pins.map((pin) => pin[axis]))].sort((a, b) => a - b);
  const xs = line("x"), ys = line("y"), column = (pin) => xs.indexOf(pin.x) + 1, row = (pin) => ys.indexOf(pin.y) + 1;
  const grid = el("div", { className: `board-pins ${xs.length > 10 ? "long" : ""}` });   // a long row's names stand on their side
  grid.style.gridTemplateColumns = xs.map((x) => `minmax(0, ${part.settings || part.pins.some((pin) => pin.x === x && pin.name) ? 1 : .42}fr)`).join(" ");
  if (joined.length) {
    const cap = el("div", { className: "cap" }), on = part.pins.filter((pin) => joined.includes(pin.n));
    cap.style.gridArea = [Math.min(...on.map(row)), Math.min(...on.map(column)), Math.max(...on.map(row)) + 1, Math.max(...on.map(column)) + 1].join(" / ");
    grid.append(cap);
  }
  for (const pin of part.pins) {
    const kind = joined.includes(pin.n) ? "joined" : lit?.includes(pin) ? "on" : lit || !(pin.name || part.settings) ? "spare" : "";
    const name = lit && kind === "spare" ? "" : pin.name || (part.settings ? "" : "–");
    const cell = el("div", { className: kind }, el("b", { textContent: pin.n }), el("span", { textContent: name.replace(" / ", "\n") }));
    cell.style.gridArea = `${row(pin)} / ${column(pin)}`;
    cell.dataset.pin = `${part.ref}.${pin.n}`;
    grid.append(cell);
  }
  const frame = el("div", { className: `board-face ${part.key ? "shroud" : part.shape === "holes" ? "holes" : "header"}` }, grid);
  if (xs.length < 4) frame.style.maxWidth = `${xs.length * (part.settings ? 72 : 110) + 24}px`;
  if (part.key) {
    frame.dataset.key = part.key;
    frame.style.setProperty("--key", `${190 / (part.key === "right" ? ys : xs).length}%`);   // 1.9 pins wide
  }
  return frame;
}

// Each way a jumper can sit, side by side. The one picked shows on the board too, and one pointed at
// shows until the pointer leaves: a card can open with the pointer already on it.
function fillSettings(part) {
  let picked = 0;
  const show = (i) => { ways.forEach((way, k) => way.classList.toggle("on", k === i)); fit(part, i); };
  const headers = together(part).sort((a, b) => a.pins[0].x - b.pins[0].x);
  const ways = part.settings.map(([joined, does], i) => {
    const way = el("button", { type: "button", className: i ? "" : "on" },
      el("div", {}, ...headers.map((p) => el("div", {}, headers.length > 1 ? el("b", { textContent: p.ref }) : "", face(p, { joined })))),
      el("span", { textContent: does }), i ? "" : el("span", { className: "quiet", textContent: "As sold" }));
    way.setAttribute("aria-label", `${joined.length ? `Jumper on pins ${joined.join(" and ")}` : "No jumper"}: ${does}${i ? "" : ", as sold"}`);
    way.onpointerenter = () => show(i);
    way.onpointerleave = () => show(picked);
    way.onclick = way.onfocus = () => show(picked = i);
    return way;
  });
  card.append(el("div", { className: "board-settings" }, ...ways));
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
  if (!open) settle();                                 // the row it goes back to doesn't light its part again
  const { top } = target.getBoundingClientRect(), header = document.querySelector("header").getBoundingClientRect().bottom;
  if (top < header || top > innerHeight - 120) (open ? card : target).scrollIntoView({ block: open ? "start" : "center" });
}

// A pin pointed at in the drawing, the grid or the table shows in all three. Not a jumper's: lit, it
// would look like one with a jumper on.
const point = (id) => { if (!open?.settings) for (const e of $$("[data-pin]:not(.light)")) e.classList.toggle("on", e.dataset.pin === id); };
card.addEventListener("pointerover", (e) => point(e.target.closest("[data-pin]")?.dataset.pin));
card.addEventListener("pointerleave", () => point());
const partOf = (e) => board.parts.find((p) => p.ref === e.target.closest("[data-ref]")?.dataset.ref);
figure.addEventListener("pointerover", (e) => {
  if (open) point(e.target.closest(".part.on .pin")?.dataset.pin);
  if (e.pointerType === "touch") return;                // a tap opens the card
  const part = partOf(e), id = e.target.closest(".pin")?.dataset.pin;
  // The open part's card says it already.
  hint(open && part && together(open).includes(part) ? null : part, part?.pins.find((pin) => `${part.ref}.${pin.n}` === id));
});
figure.addEventListener("pointerleave", () => hint());
figure.addEventListener("click", (e) => {
  const part = partOf(e);
  if (part) pick(open && together(open).includes(part) ? null : part);
  else if (open) pick(null);
});
// A row in the list shows its part and tip on the drawing, under the pointer or the keyboard's focus.
const preview = (e) => { const part = partOf(e); if (part) { show(together(part)); hint(part); } };
const settle = () => { if (!open) showSignal(); hint(); };
list.addEventListener("pointerover", (e) => { if (e.pointerType !== "touch") preview(e); });
list.addEventListener("pointerleave", settle);
list.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) preview(e); });
list.addEventListener("focusout", settle);
find.addEventListener("input", () => { signal = ""; draw(); });
// Escape goes back wherever the focus is, but only with the board in sight: going back can scroll to it.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.defaultPrevented) return;
  const { top, bottom } = root.getBoundingClientRect();
  if (bottom < 0 || top > innerHeight || (tip.hidden && !open && !signal && !find.value)) return;
  if (open) pick(null);
  else if (signal || find.value) { find.value = signal = ""; draw(); }
  else hint();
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
