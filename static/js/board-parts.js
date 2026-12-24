// What a board drawing says about its parts, for both pages that show one: board.js on Pins and jumpers, and
// board-picture.js on Verge's page.
const BoardParts = (() => {
const el = (tag, props, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const code = (text) => text.split("`").map((s, i) => i % 2 ? el("code", { textContent: s }) : s);
const title = (part) => part.group || part.ref;
// "J4: update jumper (ISP)". A name that starts with an acronym or a part number keeps its capital.
const heading = (part) => `${title(part)}: ${/^[A-Z]{2}|^[A-Z]\w*\d/.test(part.name) ? part.name : part.name[0].toLowerCase() + part.name.slice(1)}`;

// The pin of `part` under the pointer.
const pinAt = (part, e) => { const id = e.target.closest(".pin")?.dataset.pin; return part?.pins.find((pin) => `${part.ref}.${pin.n}` === id); };

// The tip beside a part: what it is for, and the pin or the light under the pointer. `drawing` is the board the
// part is on, inside `figure`, which the tip is placed in. Without a part, the tip hides.
const tipIn = (figure) => {
  const tip = figure.querySelector(".board-tip");
  return (part, pin, drawing) => {
    tip.hidden = !part;
    if (!part) return;
    const light = part.shape === "leds" && pin?.note;
    tip.replaceChildren(el("b", { textContent: light ? [pin.name, pin.n].filter(Boolean).join(", ") : heading(part) }), el("p", {}, ...code(light || part.what)));
    if (!light && pin?.name) tip.append(el("p", {}, el("b", { textContent: `Pin ${pin.n}` }), ` ${pin.name}. ${pin.note}`));
    const at = figure.getBoundingClientRect(), box = drawing.querySelector(`[data-ref="${part.ref}"]`).getBoundingClientRect();
    const left = box.left - at.left + (box.width - tip.offsetWidth) / 2;
    const below = box.bottom + 8 + tip.offsetHeight < innerHeight;
    tip.style.left = `${Math.max(0, Math.min(at.width - tip.offsetWidth, left))}px`;
    tip.style.top = `${(below ? box.bottom + 8 : box.top - 8 - tip.offsetHeight) - at.top}px`;
  };
};
return { el, code, title, heading, pinAt, tipIn };
})();
