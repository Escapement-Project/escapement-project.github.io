// The hero's mark plays Lock once, as the hero comes into view and its type has loaded: header.js's
// ProjectMark, which holds Lock's first frame until then. The plates' marks (mark.js) wait for it,
// so two marks never play at once: until Lock is still, or at once where the page opens with the
// hero out of view.
const heroMark = document.querySelector(".hero-mark svg"), hero = heroMark && window.ProjectMark?.mount(heroMark);
let heroStill;
window.marksWait = new Promise((resolve) => { heroStill = resolve; });
if (hero) {
  hero.ready();
  let first = true;
  const io = new IntersectionObserver((seen) => {
    const seenNow = seen.some((x) => x.isIntersecting);
    if (first && !seenNow) heroStill();
    first = false;
    if (!seenNow) return;
    io.disconnect();
    document.fonts.ready.then(() => setTimeout(() => hero.arrive().then(heroStill), 250));
  }, { threshold: 0.4 });
  io.observe(heroMark);
} else heroStill();
