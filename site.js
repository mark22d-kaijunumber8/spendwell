(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const money = (cents) => "$" + (cents / 100).toFixed(2);

  // Shares out an amount by weight, to the cent, with what's over going to the biggest parts of a cent.
  const share = (cents, weights) => {
    const sum = weights.reduce((a, b) => a + b, 0);
    if (!sum) return weights.map(() => 0);
    const exact = weights.map((w) => (cents * w) / sum);
    const out = exact.map(Math.floor);
    let over = cents - out.reduce((a, b) => a + b, 0);
    exact.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, over).forEach(([, i]) => out[i]++);
    return out;
  };

  // The bill: tap who had what.
  const bill = $("[data-bill]");
  if (bill) {
    const people = [["m", "Me"], ["s", "Sam"], ["p", "Priya"]];
    const surcharge = 965;
    const rows = $$("li[data-cents]", bill);
    const left = $("[data-left]", bill);
    const work = () => {
      const had = [0, 0, 0, 0]; // The last is what nobody's down for yet.
      for (const row of rows) {
        const who = people.map(([k]) => (row.dataset.who.includes(k) ? 1 : 0));
        const none = who.some(Boolean) ? 0 : 1;
        share(Number(row.dataset.cents), [...who, none]).forEach((c, i) => (had[i] += c));
      }
      const extra = share(surcharge, had);
      const owes = had.map((c, i) => c + extra[i]);
      people.forEach(([k], i) => ($(`[data-owes="${k}"]`, bill).textContent = money(owes[i])));
      $$(".owes__strip i", bill).forEach((i, n) => (i.style.flexGrow = owes[n]));
      left.textContent = owes[3] ? `${money(owes[3])} still to share out` : "All shared out";
      left.classList.toggle("is-short", owes[3] > 0);
    };
    for (const row of rows) {
      const item = $("span", row).textContent;
      for (const [k, name] of people) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `face ${k}`;
        b.innerHTML = `<i>${name[0]}</i>`;
        b.setAttribute("aria-label", `${name} had the ${item}`);
        b.setAttribute("aria-pressed", row.dataset.who.includes(k));
        b.addEventListener("click", () => {
          const on = !row.dataset.who.includes(k);
          row.dataset.who = on ? row.dataset.who + k : row.dataset.who.replace(k, "");
          b.setAttribute("aria-pressed", on);
          work();
        });
        $(".bill__faces", row).append(b);
      }
    }
    work();
  }

  // Your character, everywhere you are in the list.
  const faces = $$("[data-face]");
  faces.forEach((b) => b.addEventListener("click", () => {
    faces.forEach((x) => x.setAttribute("aria-pressed", x === b));
    $$("[data-you]").forEach((img) => (img.src = `img/mates/${b.dataset.face}.svg`));
  }));

  // The list, with what Sam adds.
  const list = $("[data-list]");
  if (list) {
    const add = $("[data-add]", list), rows = $("[data-rows]", list);
    const wording = add.textContent;
    let row = null;
    add.addEventListener("click", () => {
      if (row) { row.remove(); row = null; }
      else {
        row = document.createElement("li");
        row.className = "is-new";
        row.innerHTML = '<img src="img/mates/glasses.svg" alt="" width="38" height="38"><span>Toilet paper<small>Sam paid</small></span><b>$9.00<small>your share $3.00</small></b>';
        rows.prepend(row);
      }
      $("[data-owed]", list).textContent = $("[data-pays-you]", list).textContent = row ? "$19.00" : "$22.00";
      $("[data-pays-sam]", list).textContent = row ? "$13.00" : "$7.00";
      add.textContent = row ? "Take it out again" : wording;
    });
  }

  // Light on one side, dark on the other.
  $$("[data-wipe]").forEach((w) => $("input", w).addEventListener("input", (e) => w.style.setProperty("--at", e.target.value)));

  // The two things that move as they come into view: the statement sorting itself, and the receipt printing.
  $$("[data-tidy] li").forEach((li, i) => li.style.setProperty("--i", i));
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); seen.unobserve(e.target); }
  }), { rootMargin: "0px 0px -18% 0px" });
  $$("[data-tidy], [data-docket]").forEach((el) => seen.observe(el));

  // The tab for the part you're reading.
  const tabs = $$("[data-tabs] a[href^='#']");
  const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
    const tab = tabs.find((t) => t.hash === "#" + e.target.id);
    e.isIntersecting ? tab.setAttribute("aria-current", "true") : tab.removeAttribute("aria-current");
  }), { rootMargin: "-50% 0px -50% 0px" });
  $$("[data-tab]").forEach((el) => spy.observe(el));
})();
