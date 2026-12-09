// Spendwell. Plain JS, no dependencies, nothing sent anywhere.
// Everything here only adds motion: without it, the page is already complete.
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
  const fmt = (c) => money.format(c / 100);

  // Runs a number from one value to another, landing hard rather than drifting.
  const count = (el, from, to, ms, show) => {
    if (still) { el.textContent = show(to); return; }
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      el.textContent = show(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 4))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // Privacy figures: each number becomes a short column of digits that rolls down to it.
  $$("[data-roll] dt").forEach((dt, i) => {
    const t = Number(dt.textContent.trim());
    if (!Number.isInteger(t)) return;
    const digits = Array.from({ length: 10 }, (_, k) => (t + 9 - k) % 10);
    dt.innerHTML = `<span class="sr">${t}</span><span class="roll" aria-hidden="true"><span style="--i:${i}">${digits.map((d) => `<i>${d}</i>`).join("")}</span></span>`;
  });

  // Lists come in one item after another.
  $$("[data-stagger]").forEach((list) => [...list.children].forEach((c, i) => c.style.setProperty("--i", i)));

  // Tax time: the year's total starts where it was before the new receipt.
  const tax = $("[data-taxflow]");
  const taxTotal = tax && $("[data-total-from]", tax);
  const taxMarked = tax && $("[data-marked-from]", tax);
  if (tax && !still) {
    taxTotal.textContent = fmt(Number(taxTotal.dataset.totalFrom));
    taxMarked.textContent = taxMarked.dataset.markedFrom;
  }
  const onTaxIn = () => {
    if (still) return;
    setTimeout(() => {
      count(taxTotal, Number(taxTotal.dataset.totalFrom), Number(taxTotal.dataset.totalTo), 1000, fmt);
      taxMarked.textContent = taxMarked.dataset.markedTo;
      taxTotal.classList.add("is-bump");
      setTimeout(() => taxTotal.classList.remove("is-bump"), 1600);
    }, 3000);
  };

  // Things arrive as they come into view.
  // A section heading starts masked away to nothing for its wipe, and Chrome counts a fully
  // masked element as 0% on screen, so watching the heading itself never brought it in.
  // The block it sits in is watched in its place.
  const heads = new Map($$("h2.fade").map((h) => [h.parentElement, h]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      (heads.get(e.target) || e.target).classList.add("is-in");
      io.unobserve(e.target);
      if (e.target === tax) onTaxIn();
    }
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.15 });
  $$(".fade:not(h2), [data-rise], [data-stagger], [data-words], [data-roll], [data-importer], [data-taxflow], .fan").forEach((el) => io.observe(el));
  heads.forEach((h, block) => io.observe(block));

  // The header: a hairline once the page moves, and a line that fills as you read down.
  const head = $("[data-head]");
  let queued = false;
  const onScroll = () => {
    queued = false;
    head.classList.toggle("is-scrolled", scrollY > 4);
    const span = document.documentElement.scrollHeight - innerHeight;
    head.style.setProperty("--read", span > 0 ? (scrollY / span).toFixed(4) : 0);
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Split: the app, playing. Four scenes on a loop while it's on screen; the steps beside it jump to one.
  const film = $("[data-film]");
  if (film) {
    const steps = $$(".film__step", film);
    const owes = $$(".owes b", film);
    const durations = [2200, 3400, 4300, 5600];
    let scene = 3, timer = 0, playing = false;

    const show = (n) => {
      scene = n;
      film.dataset.scene = n;
      film.style.setProperty("--dur", `${durations[n]}ms`);
      steps.forEach((s, i) => { s.classList.toggle("is-on", i === n); s.setAttribute("aria-current", i === n ? "step" : "false"); });
      if (playing) {
        // Taking the class off and putting it back restarts the scene's own animations.
        film.classList.remove("is-playing"); void film.offsetWidth; film.classList.add("is-playing");
        if (n === 3) owes.forEach((b) => { b.textContent = fmt(0); setTimeout(() => count(b, 0, Number(b.dataset.to), 900, fmt), 450); });
        clearTimeout(timer);
        timer = setTimeout(() => show((n + 1) % durations.length), durations[n]);
      }
    };
    const play = () => { if (playing || still) return; playing = true; show(scene === 3 ? 0 : scene); };
    const pause = () => { playing = false; clearTimeout(timer); film.classList.remove("is-playing"); };

    steps.forEach((s, i) => s.addEventListener("click", () => show(i)));
    let seen = false;
    new IntersectionObserver((entries) => {
      for (const e of entries) seen = e.isIntersecting;
      seen && !document.hidden ? play() : pause();
    }, { threshold: 0.4 }).observe(film);
    addEventListener("visibilitychange", () => (document.hidden ? pause() : seen && play()));
    show(3);
  }
})();
