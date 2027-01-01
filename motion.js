// Motion layer, built on GSAP (gsap.com, free licence) with ScrollTrigger and SplitText.
// The page is complete without it: if GSAP cannot load, or the visitor prefers
// reduced motion, everything simply shows in its final state.
(() => {
  // Smooth scrolling with Lenis (MIT). GSAP's clock drives it, so scrolling and
  // scroll-linked animation always move on the same frame.
  if (window.Lenis && !calm) {
    const synced = window.gsap && window.ScrollTrigger;
    lenis = new Lenis({ autoRaf: !synced, lerp: .1 });
    if (synced) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText || calm) { root.classList.remove("opening"); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });

  // 1. Opening: name, portrait and rings, then the question box
  document.fonts.ready.then(() => {
    root.classList.remove("opening");
    if (scrollY > innerHeight / 2) return; // arrived part-way down the page: skip it
    const name = SplitText.create("h1", { type: "words,chars", mask: "chars" });
    gsap.timeline({ defaults: { ease: "power4.out" }, onComplete: () => name.revert() })
      .from(name.chars, { yPercent: 110, duration: 1, stagger: .035 })
      .from(".disc", { scale: 0, duration: 1.3, ease: "expo.out" }, .15)
      .from(".disc img", { yPercent: 60, duration: 1.3, ease: "expo.out" }, .3)
      .from(".orbit canvas", { scale: .55, rotate: -14, opacity: 0, duration: 1.6, ease: "expo.out" }, .35)
      .from(".role", { y: 24, opacity: 0, duration: .8 }, .55)
      .from(".intro .btn", { y: 24, opacity: 0, duration: .8, stagger: .08, clearProps: "all" }, .65)
      .from(".legend span", { y: 14, opacity: 0, duration: .6, stagger: .08 }, .9)
      .from("#ask > *:not(#answers)", { y: 26, opacity: 0, duration: .8, stagger: .08, clearProps: "all" }, .7);
  });

  // 2. The About statement fills in word by word as it is read
  const statement = SplitText.create("#about .big", { type: "words", aria: "none" });
  gsap.from(statement.words, {
    opacity: .18, stagger: .1, ease: "none",
    scrollTrigger: { trigger: "#about .big", start: "top 78%", end: "bottom 48%", scrub: .5 }
  });

  // 3. Project showcase: each project slides over the last, which settles back behind it
  const stack = $(".stack");
  let settling = [];
  function buildStack() {
    settling.forEach(t => { t.scrollTrigger.kill(); t.kill(); });
    settling = [];
    root.classList.remove("stacks");
    const shown = $$(".project", stack).filter(p => !p.hidden);
    gsap.set($$(".project", stack), { clearProps: "transform" });
    const tallest = Math.max(0, ...shown.map(p => p.offsetHeight));
    stack.style.setProperty("--tall", tallest + "px");
    // Only where a whole project fits on screen, so nothing is ever covered before it can be read
    if (innerWidth > 940 && shown.length > 1 && tallest + 100 <= innerHeight) {
      root.classList.add("stacks");
      shown.slice(0, -1).forEach((p, i) => settling.push(gsap.to(p, {
        scale: .92, ease: "none",
        scrollTrigger: { trigger: shown[i + 1], start: "top bottom", end: "top 84px", scrub: true }
      })));
    }
    ScrollTrigger.refresh();
  }
  buildStack();
  document.fonts.ready.then(buildStack);
  // Keyboard users: bring a project out from under the stack when focus enters it
  stack.addEventListener("focusin", e => {
    if (root.classList.contains("stacks") && e.target.matches(":focus-visible")) scrollToY(topOf(e.target.closest(".project")) - 84);
  });
  let timer, width = innerWidth, height = innerHeight;
  addEventListener("resize", () => {
    if (innerWidth === width && (innerWidth <= 940 || innerHeight === height)) return; // phone address bar
    width = innerWidth; height = innerHeight;
    clearTimeout(timer); timer = setTimeout(buildStack, 200);
  });

  // 4. Smaller cards and skills arrive in sequence
  const tiles = $$(".cards li, .skills > div").filter(t => t.getBoundingClientRect().top > innerHeight);
  gsap.set(tiles, { y: 50, opacity: 0 });
  ScrollTrigger.batch(tiles, {
    start: "top 92%", once: true,
    onEnter: group => gsap.to(group, { y: 0, opacity: 1, duration: .9, stagger: .09, ease: "power3.out", clearProps: "transform,opacity" })
  });
  addEventListener("filtered", () => { gsap.killTweensOf(tiles); gsap.set(tiles, { clearProps: "transform,opacity" }); buildStack(); });

  // 5. The closing question rises into place line by line
  document.fonts.ready.then(() => {
    const closing = SplitText.create(".contact h2", { type: "lines", mask: "lines", aria: "none" });
    gsap.from(closing.lines, {
      yPercent: 110, duration: 1, stagger: .12, ease: "power4.out", onComplete: () => closing.revert(),
      scrollTrigger: { trigger: ".contact h2", start: "top 88%", once: true }
    });
  });

  // 6. The orbit leans towards the pointer
  if (matchMedia("(hover: hover)").matches) {
    const orbit = $("#orbit");
    gsap.set(orbit, { transformPerspective: 1000 });
    const leanX = gsap.quickTo(orbit, "rotationY", { duration: .9, ease: "power3" }), leanY = gsap.quickTo(orbit, "rotationX", { duration: .9, ease: "power3" });
    $(".hero").addEventListener("pointermove", e => { leanX((e.clientX / innerWidth - .5) * 9); leanY((.5 - e.clientY / innerHeight) * 9); });
    $(".hero").addEventListener("pointerleave", () => { leanX(0); leanY(0); });
  }
})();
