// Both boards in small, on Verge's page. Pointing at a part says what it is for, and following the link there
// opens that part on Pins and jumpers.
(() => {
const figure = document.querySelector(".board-picture"), link = figure.querySelector("a"), page = link.href;
const { boards } = JSON.parse(document.getElementById("board-parts").textContent);
const tip = figure.querySelector(".board-tip"), hint = BoardParts.tipIn(figure);

function under(e) {
  const drawing = e.target.closest("[data-board]"), ref = e.target.closest("[data-ref]")?.dataset.ref;
  return { drawing, part: boards.find((b) => b.id === drawing?.dataset.board)?.parts.find((p) => p.ref === ref) };
}
const lead = (part) => { link.href = part ? `${page}#${part.address}` : page; };

figure.addEventListener("pointerover", (e) => {
  const { drawing, part } = under(e);
  lead(part);
  if (e.pointerType !== "touch") hint(part, BoardParts.pinAt(part, e), drawing);   // a tap follows the link
});
figure.addEventListener("pointerleave", () => { lead(); hint(); });
// From what was clicked, not from the pointer's last place: a touch has left by now, and Enter has no part.
link.addEventListener("click", (e) => lead(under(e).part));
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.defaultPrevented || tip.hidden) return;
  hint();
  e.preventDefault();
});
})();
