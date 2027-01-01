// "Ask about my work": TF-IDF ranking over the passages marked data-p in index.html.
// Edit the page text and the search follows. data-k holds extra search words.
const STOP = new Set("a an and are any about as at be been by can did do does for from had has have he her him his how i in is israr hussain it me my of on or she tell that the their them they this to up use used uses using was were what when where which who with work worked you your project projects".split(" "));
const SAME = { healthcare: "medical", health: "medical", hospital: "medical", farmer: "farming", farmers: "farming", agricultural: "farming", agriculture: "farming", retrieval: "rag", deployed: "deploy", deployment: "deploy", studied: "study", education: "study", degree: "study", university: "study", agentic: "agent", agents: "agent", ml: "machine", nlp: "language", job: "job", experience: "job", volunteering: "volunteer", certificate: "certification", vision: "vision", cv: "vision" };

const words = text => (text.toLowerCase().match(/[a-z0-9]+/g) || [])
  .filter(w => !STOP.has(w))
  .map(w => SAME[w] || SAME[w.replace(/s$/, "")] || (w.length > 3 ? w.replace(/s$/, "") : w));

const passages = [...document.querySelectorAll("[data-p]")].map(el => ({
  el, title: el.dataset.p, text: el.textContent.trim(),
  terms: new Set(words(`${el.dataset.p} ${el.textContent} ${el.dataset.k || ""}`)),
  own: new Set(words(el.textContent)),
  section: el.closest("section").id,
  topic: (el.closest("[data-c]")?.dataset.c || "career").split(" ")[0]
}));
const idf = w => Math.log(1 + passages.length / (1 + passages.filter(p => p.terms.has(w)).length));

function search(question) {
  const q = [...new Set(words(question))];
  const ranked = passages
    .map(p => ({ ...p, score: q.reduce((s, w) => s + (p.terms.has(w) ? idf(w) * (p.own.has(w) ? 1.5 : 1) : 0), 0) }))
    .filter(p => p.score > 0).sort((a, b) => b.score - a.score);
  const seen = new Set();
  return { q, hits: ranked.filter(p => !seen.has(p.title + (p.title === "Certification" ? p.text : "")) && seen.add(p.title + (p.title === "Certification" ? p.text : ""))).slice(0, 3) };
}

const input = document.getElementById("q");
const out = document.getElementById("answers");

function show(question) {
  out.replaceChildren();
  if (!question.trim()) { input.focus(); return; }
  const { q, hits } = search(question);
  dispatchEvent(new CustomEvent("found", { detail: hits.map(h => h.el) }));
  if (!hits.length) {
    const p = document.createElement("p");
    p.append("Nothing on this page covers that. Try a skill or tool name, or ");
    const a = Object.assign(document.createElement("a"), { href: "mailto:israrmir606@gmail.com", textContent: "email me your question" });
    p.append(a, ".");
    out.append(p);
    return;
  }
  for (const h of hits) {
    const box = document.createElement("div");
    box.className = "hit";
    const a = Object.assign(document.createElement("a"), { href: "#" + h.section, textContent: h.title });
    a.addEventListener("click", e => { e.preventDefault(); goTo(h.el); });
    const p = document.createElement("p");
    for (const part of h.text.split(/([A-Za-z0-9]+)/)) {
      const hit = words(part).some(w => q.includes(w));
      p.append(hit ? Object.assign(document.createElement("mark"), { textContent: part }) : part);
    }
    box.append(a, p);
    out.append(box);
  }
}

document.getElementById("ask-form").addEventListener("submit", e => { e.preventDefault(); show(input.value); });
document.querySelectorAll(".chips button").forEach(b => b.addEventListener("click", () => { input.value = b.textContent; show(b.textContent); }));

/* ---------- page behaviour ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const press = (buttons, active) => { buttons.forEach(b => b.setAttribute("aria-pressed", b === active)); glide(active.parentElement); };

// One highlight per button group glides to whichever button is active
function glide(group) {
  const pill = group._pill, to = $('[aria-pressed="true"],[aria-current]', group);
  if (!pill) return;
  pill.style.opacity = to ? 1 : 0;
  if (to) Object.assign(pill.style, { width: to.offsetWidth + "px", height: to.offsetHeight + "px", transform: `translate(${to.offsetLeft}px,${to.offsetTop}px)` });
}
$$(".filters,.seg,#nav").forEach(group => {
  group._pill = Object.assign(document.createElement("i"), { className: "pill" });
  group._pill.setAttribute("aria-hidden", "true");
  group.prepend(group._pill); group.classList.add("glides");
  new ResizeObserver(() => glide(group)).observe(group);
  document.fonts?.ready.then(() => glide(group));
});

// Smooth scrolling: motion.js sets this once Lenis has loaded. Until then the browser scrolls.
let lenis = null;
function topOf(el) {
  root.classList.add("flat");
  const y = el.getBoundingClientRect().top + scrollY;
  root.classList.remove("flat");
  return y;
}
function scrollToY(y) {
  y = Math.max(0, Math.min(y, root.scrollHeight - innerHeight));
  if (lenis) lenis.scrollTo(y, { duration: 1.1, easing: t => 1 - Math.pow(1 - t, 4) });
  else scrollTo({ top: y, behavior: calm ? "auto" : "smooth" });
}
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const el = document.querySelector(a.hash);
  if (!el) return;
  e.preventDefault();
  history.pushState(null, "", a.hash);
  if (!el.hasAttribute("tabindex")) el.tabIndex = -1;
  el.focus({ preventScroll: true });
  scrollToY(a.hash === "#top" ? 0 : topOf(el) - Math.max(60, 100 - parseFloat(getComputedStyle(el).paddingTop)));
});

// Scroll to an element (clearing the project filter if it is hidden) and highlight it
function goTo(el) {
  if (el.closest("[hidden]")) filter("all");
  // Inside the stacked showcase, line the whole project up; elsewhere, centre the passage
  const project = root.classList.contains("stacks") && el.closest(".project");
  scrollToY(project ? topOf(project) - 84 : topOf(el) - Math.max(88, (innerHeight - el.offsetHeight) / 2));
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
}

// Mobile menu
const menu = $(".menu"), nav = $("#nav");
const setMenu = open => { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); menu.textContent = open ? "Close" : "Menu"; };
menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); } });

// Scroll: current section, setting sun, experience line
const navLinks = $$("#nav a"), sections = navLinks.map(a => $(a.hash)), line = $(".line"), jobs = $$(".job");
let queued = false, shownSection = null;
function onScroll() {
  queued = false;
  // The header shows the name only once the big one has scrolled away
  $(".top").classList.toggle("past-name", $("h1").getBoundingClientRect().bottom < 70);
  // Over the night sky the header is clear; after it, white
  $(".top").classList.toggle("over", $("#top").getBoundingClientRect().bottom > 40);
  const atEnd = scrollY + innerHeight >= root.scrollHeight - 4;
  const now = atEnd ? sections.length - 1 : sections.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * .4);
  navLinks.forEach((a, i) => i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  if (now !== shownSection) { shownSection = now; glide(nav); }
  const mark = innerHeight * .65, r = line.getBoundingClientRect();
  line.style.setProperty("--p", Math.min(1, Math.max(0, (mark - r.top) / r.height)));
  jobs.forEach(j => j.classList.toggle("on", j.getBoundingClientRect().top < mark));
}
addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener("resize", onScroll);
onScroll();

// Example questions type themselves into the search box until it is used
const examples = ["Has he deployed models to production?", "Does he know Flutter?", "What does he do at StratAgile?", "Any computer vision projects?"];
if (!calm) {
  let n = 0, c = examples[0].length, dir = -1, wait = 40;
  const timer = setInterval(() => {
    if (input.value || document.activeElement === input) { input.placeholder = "Ask about a skill, tool or project"; return clearInterval(timer); }
    if (wait-- > 0) return;
    c += dir;
    if (c <= 0) { dir = 1; n = (n + 1) % examples.length; }
    if (c >= examples[n].length) { dir = -1; wait = 40; }
    input.placeholder = examples[n].slice(0, Math.max(c, 0)) || " ";
  }, 55);
}

// Project filter
const cards = $$(".card"), filters = $$(".filters button");
function filter(kind, animate) {
  const apply = () => {
    let shown = 0;
    cards.forEach(c => { c.hidden = kind !== "all" && !c.dataset.c.split(" ").includes(kind); shown += !c.hidden; });
    $(".cards").classList.toggle("filtered", kind !== "all");
    $("#count").textContent = `${shown} projects shown`;
    dispatchEvent(new Event("filtered"));
  };
  press(filters, filters.find(b => b.dataset.f === kind));
  // Cards slide to their new places where the browser supports view transitions
  if (animate && !calm && document.startViewTransition) document.startViewTransition(apply).ready.catch(() => {}); // a quick second click skips the first animation
  else apply();
}
cards.forEach(c => c.style.viewTransitionName = "card-" + c.id);
filters.forEach(b => b.addEventListener("click", () => filter(b.dataset.f, true)));

// PulseID: what each role sees
const pulse = $("#demo-pulse"), roles = $$("[data-role]", pulse);
const roleText = {
  d: "Doctors work with the full patient record.",
  p: "Patients see their own record, and who has opened it.",
  a: "Admins run the hospital without seeing clinical history.",
  r: "A QR scan shows only life-critical facts. The code changes after every scan."
};
roles.forEach(b => b.addEventListener("click", () => {
  press(roles, b);
  $$(".record li", pulse).forEach(li => {
    const off = !li.dataset.see.includes(b.dataset.role), value = $("span", li);
    value.dataset.real ??= value.textContent;
    li.classList.toggle("off", off); value.textContent = off ? "Hidden" : value.dataset.real;
  });
  $(".say", pulse).textContent = roleText[b.dataset.role];
}));

// AgroDoc: step through the pipeline
const agro = $("#demo-agro"), steps = $$(".steps li", agro), inputs = $$("[data-in]", agro);
let run;
function runAgro() {
  clearInterval(run);
  const typed = inputs[1].getAttribute("aria-pressed") === "true";
  steps.forEach((s, i) => s.className = i === 0 && typed ? "skipped" : "wait");
  if (calm) { steps.forEach((s, i) => { if (!(i === 0 && typed)) s.className = ""; }); return; }
  let i = typed ? 1 : 0;
  const tick = () => {
    if (i > (typed ? 1 : 0)) steps[i - 1].className = "";
    if (i === steps.length) return clearInterval(run);
    steps[i++].className = "now";
  };
  tick(); run = setInterval(tick, 1100);
}
inputs.forEach(b => b.addEventListener("click", () => { press(inputs, b); runAgro(); }));
$(".play", agro).addEventListener("click", runAgro);
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); runAgro(); } }, { threshold: .6 }).observe(agro);

// GB-FoDAS: move a donation along
const food = $("#demo-food");
const stages = [
  ["A donor lists food with photos, a pickup time and an expiry date.", "Accept the delivery"],
  ["A volunteer has accepted. The delivery is scheduled.", "Pick up the food"],
  ["The food is on its way, and everyone can follow its status.", "Deliver it"],
  ["Delivered. The NGO has the food and the donor can see it arrived.", "Start again"]
];
let stage = 0;
$(".play", food).addEventListener("click", e => {
  stage = (stage + 1) % stages.length;
  $(".route", food).style.setProperty("--p", stage / 3);
  $(".say", food).textContent = stages[stage][0];
  e.target.textContent = stages[stage][1];
});

// Training curves draw themselves when they come into view
const drawer = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("drawn"); drawer.unobserve(e.target); } }), { threshold: .4 });
$$(".curve").forEach(c => drawer.observe(c));

// Skills: where each one was used
const tags = $$(".tags button"), used = $("#used");
tags.forEach(b => b.addEventListener("click", () => {
  press(tags, b);
  used.replaceChildren(`${b.textContent}:`);
  b.dataset.u.split(" ").forEach(id => {
    const el = document.getElementById(id);
    const a = Object.assign(document.createElement("a"), { href: "#" + id, textContent: $("h3,h4", el).textContent });
    a.addEventListener("click", e => { e.preventDefault(); goTo($("h3,h4", el)); });
    used.append(a);
  });
}));

// Contact
$("#mail-form").addEventListener("submit", e => {
  e.preventDefault();
  const topic = $("input[name=topic]:checked").value;
  location.href = `mailto:israrmir606@gmail.com?subject=${encodeURIComponent(topic + " for Israr")}&body=${encodeURIComponent($("#msg").value)}`;
});
$("#copy").addEventListener("click", async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText("israrmir606@gmail.com"); b.textContent = "Email address copied"; }
  catch { b.textContent = "Copy it from the line below"; }
  setTimeout(() => b.textContent = "Copy email address", 2500);
});

/* ---------- orbit: every dot is a passage on this page, one ring per topic ---------- */
(() => {
  const box = $("#orbit"), layers = [$(".back", box), $(".front", box)], ctx = layers.map(c => c.getContext("2d"));
  const RINGS = { rag: .56, vision: .76, career: .96 }, TILT = .4, LEAN = -.16;
  const dots = [];
  for (const [topic, radius] of Object.entries(RINGS)) {
    const mine = passages.filter(p => p.topic === topic);
    mine.forEach((p, i) => dots.push({ ...p, radius, angle: i / mine.length * Math.PI * 2, first: mine.findIndex(m => m.title === p.title) === i, glow: 0 }));
  }
  let W, H, colours, spin = 0, speed = 1, push = 0, drag = null, hover = null, found = new Set(), live = false, last = 0;

  function resize() {
    const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = layers[0].clientHeight;
    layers.forEach((c, i) => { c.width = W * d; c.height = H * d; ctx[i].setTransform(d, 0, 0, d, 0, 0); });
    readColours(); draw();
  }
  function readColours() {
    const css = getComputedStyle(box);
    colours = Object.fromEntries(["rag", "vision", "career", "ink", "page"].map(k => [k, css.getPropertyValue("--" + k).trim()]));
  }
  // Point on a tilted ring; depth runs from -1 (behind) to 1 (in front)
  function place(radius, angle) {
    const R = W / 2 * .93, x = Math.cos(angle) * radius * R, y = Math.sin(angle) * radius * R * TILT;
    return { x: W / 2 + x * Math.cos(LEAN) - y * Math.sin(LEAN), y: H / 2 + x * Math.sin(LEAN) + y * Math.cos(LEAN), depth: Math.sin(angle) };
  }
  const direction = { rag: 1, vision: -.75, career: .55 };
  const at = d => place(d.radius, d.angle + spin * direction[d.topic]);

  function draw() {
    ctx.forEach(c => c.clearRect(0, 0, W, H));
    for (const [topic, radius] of Object.entries(RINGS)) [[Math.PI, 0], [0, Math.PI]].forEach(([from, to], i) => {
      const c = ctx[i]; c.beginPath(); c.strokeStyle = colours[topic]; c.globalAlpha = i ? .5 : .25; c.lineWidth = 1.2;
      const span = i ? to - from : Math.PI;
      for (let s = 0; s <= 60; s++) { const p = place(radius, from + span * s / 60); s ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
      c.stroke();
    });
    const small = W < 460;
    for (const d of dots) {
      const p = at(d), c = ctx[p.depth > 0 ? 1 : 0], near = (p.depth + 1) / 2, on = found.has(d.el) || hover === d;
      d.p = p; d.glow += ((on ? 1 : 0) - d.glow) * (calm ? 1 : .15);
      const size = (small ? 2.6 : 3.4) + near * (small ? 2 : 3) + d.glow * 5;
      c.fillStyle = colours[d.topic];
      if (d.glow > .02) { c.globalAlpha = d.glow * .28; c.beginPath(); c.arc(p.x, p.y, size * 2.3, 0, 7); c.fill(); }
      c.globalAlpha = found.size && !on ? .3 : .45 + near * .55;
      c.beginPath(); c.arc(p.x, p.y, size, 0, 7); c.fill();
    }
    // Labels: whatever is hovered or found
    const c = ctx[1]; c.font = `600 ${small ? 13 : 15}px "Red Hat Text", sans-serif`; c.textBaseline = "middle";
    const taken = [];
    for (const d of dots) {
      if (!(found.has(d.el) || hover === d)) continue;
      const label = d.title.split(",")[0], w = c.measureText(label).width + 20;
      const x = Math.min(Math.max(d.p.x - w / 2, 2), W - w - 2); const under = d.p.depth > .2; let y = d.p.y + (under ? 34 : -38); // in front: label below, clear of the face
      while (taken.some(t => Math.abs(t.y - y) < 32 && x < t.x + t.w && t.x < x + w)) y += under ? 32 : -32;
      taken.push({ x, y, w });
      c.globalAlpha = 1; c.fillStyle = colours[d.topic]; c.beginPath(); c.roundRect(x, y - 14, w, 28, 7); c.fill();
      c.fillStyle = colours.page; c.fillText(label, x + 10, y + 1);
    }
    ctx.forEach(c => c.globalAlpha = 1);
  }
  function frame(t) {
    if (!live) return;
    const dt = Math.min(t - last, 50); last = t;
    speed += ((hover || found.size ? .12 : 1) - speed) * .06;
    if (!drag) { spin += dt * .00016 * speed + push; push *= .955; }
    draw(); requestAnimationFrame(frame);
  }
  const start = () => { if (!live && !calm) { live = true; last = performance.now(); requestAnimationFrame(frame); } };
  new IntersectionObserver(e => { if (e[0].isIntersecting) start(); else live = false; }).observe(box);

  const nearest = e => {
    const r = layers[1].getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    return dots.filter(d => d.p).map(d => [Math.hypot(d.p.x - x, d.p.y - y), d]).filter(d => d[0] < 24).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  };
  const front = layers[1];
  front.addEventListener("pointermove", e => {
    if (drag) { push = -(e.clientX - drag.x) * .006; spin += push; drag.moved += Math.abs(e.clientX - drag.x); drag.x = e.clientX; }
    else hover = nearest(e);
    front.style.cursor = drag ? "grabbing" : hover ? "pointer" : "grab";
    if (calm) draw();
  });
  front.addEventListener("pointerdown", e => { push = 0; drag = { x: e.clientX, moved: 0 }; front.setPointerCapture(e.pointerId); });
  front.addEventListener("pointerup", e => { const tap = drag && drag.moved < 5; drag = null; const d = nearest(e); if (tap && d) goTo(d.el); });
  front.addEventListener("pointercancel", () => drag = null);
  front.addEventListener("pointerleave", () => { hover = null; if (calm) draw(); });
  addEventListener("found", e => { found = new Set(e.detail); if (calm) draw(); });
  new ResizeObserver(resize).observe(box);
  resize();
})();
