/* Every page: silk backdrop, boot (once per visit), nav lens, heat zones, hero intro, scroll reveals. */
import { gsap, ScrollTrigger, $, $$, motion, lens, revealLines, fontsReady } from "./motion";
import { initBackdrop, HEAT } from "./backdrop";

const root = document.documentElement;
const W = window as any;
const pageHeat = root.dataset.heat || "inc";
const BD = initBackdrop($("#bg"), pageHeat);

/* ---------- filming hook for visual checks (?film): step the clock by hand ---------- */
if (/[?&]film/.test(location.search)) {
  let clock = 0;
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.remove(gsap.updateRoot);
  W.__step = (sec: number) => { clock += sec; gsap.updateRoot(clock); BD.film(3 + clock); };
}

/* ---------- in-page links: smooth scroll in script, so the scroll zones measure true ---------- */
document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const id = a.getAttribute("href")!.slice(1), t = id && id !== "top" ? document.getElementById(id) : null;
  if (id && id !== "top" && !t) return;
  e.preventDefault();
  const y = t ? t.getBoundingClientRect().top + scrollY - 96 : 0;
  window.scrollTo({ top: Math.max(0, y), behavior: motion() ? "smooth" : "auto" });
  if (t) history.replaceState(null, "", "#" + id);
});

/* ---------- glass hover light ---------- */
document.addEventListener("pointermove", (e) => {
  const el = (e.target as HTMLElement).closest?.(".hl") as HTMLElement | null;
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", e.clientX - r.left + "px");
  el.style.setProperty("--my", e.clientY - r.top + "px");
}, { passive: true });

/* ---------- heat: one signal colour at a time ----------
   Sections carry data-zone (inc, gold, ember, or engine for the home divisions panel).
   A hovered control can borrow the light for a moment with root.dataset.hover. */
let zoneEl: HTMLElement | null = null;
function zoneHeat(el: HTMLElement | null) {
  if (!el) return pageHeat;
  const z = el.dataset.zone || pageHeat;
  return z === "engine" ? el.dataset.engineHeat || "gold" : z;
}
function applyHeat() {
  const h = root.dataset.hover || zoneHeat(zoneEl);
  root.dataset.heat = h === "inc" ? "" : h;
  BD.heat(HEAT[h] || HEAT.inc);
}
addEventListener("njyn:heat", applyHeat);

/* ---------- nav lens follows the page, and Contact when you reach it ---------- */
const navTabs = $("#navtabs");
const pageTab = navTabs ? ($(".t.on", navTabs)?.dataset.tab ?? null) : null;
const nav = lens(navTabs);
function enter(el: HTMLElement) {
  zoneEl = el; applyHeat();
  nav.set(el.dataset.nav || pageTab, true);
}
const zones = $$("[data-zone]") as HTMLElement[];
zones.forEach((el) => ScrollTrigger.create({ trigger: el, start: "top 55%", end: "bottom 45%", onEnter: () => enter(el), onEnterBack: () => enter(el) }));
/* a refresh can move a zone under a still page without firing its callbacks: read the midline instead */
ScrollTrigger.addEventListener("refresh", () => {
  const mid = innerHeight / 2;
  const el = zones.find((z) => { const r = z.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  if (el && el !== zoneEl) enter(el);
});
{
  let rt = 0;
  const main = $("main");
  if (main) new ResizeObserver(() => { clearTimeout(rt); rt = window.setTimeout(() => ScrollTrigger.refresh(true), 180); }).observe(main);
}
applyHeat();

/* ---------- boot: the approved sequence, once per visit ---------- */
const sting = new Audio("/media/sting.mp3");
sting.preload = "none";
let stingLoaded = false;
function warmSting() { if (!stingLoaded) { stingLoaded = true; sting.preload = "auto"; sting.load(); } }
let running = false;
function boot(withSound: boolean): Promise<void> {
  const b = $("#boot") as HTMLElement | null;
  if (running) return Promise.resolve();
  if (!b || !motion()) { root.classList.remove("booting"); return Promise.resolve(); }
  W.__booted = true; running = true;
  root.classList.add("booting");
  gsap.set(b, { autoAlpha: 1 });
  const q = (s: string) => b.querySelectorAll(s);
  /* a replay starts from a clean overlay: the veil back on, the wordmark back in place */
  gsap.set(q(".veil"), { autoAlpha: 1 });
  gsap.set(q(".word, .desc"), { clearProps: "opacity,visibility,transform" });
  return new Promise((res) => {
    const tl = gsap.timeline({
      defaults: { ease: "expo.out" },
      onComplete: () => { root.classList.remove("booting"); running = false; res(); },
    });
    tl.fromTo(q(".spark"), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.15 }, 0)
      .to(q(".spark"), { autoAlpha: 0, duration: 0.3 }, 0.3)
      .fromTo(q(".horizon"), { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, duration: 0.5, ease: "power3.inOut" }, 0.1)
      .fromTo(q(".m-n"), { scaleY: 0, autoAlpha: 1, transformOrigin: "50% 50%" }, { scaleY: 1, duration: 0.55 }, 0.42)
      .to(q(".horizon"), { autoAlpha: 0, duration: 0.3 }, 0.62)
      .fromTo(q(".m-roof"), { y: -70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.38, ease: "power4.in" }, 0.77)
      .fromTo(q(".m-floor"), { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.38, ease: "power4.in" }, 0.77)
      .fromTo(q(".flash"), { autoAlpha: 0 }, { autoAlpha: 0.85, duration: 0.05, yoyo: true, repeat: 1, ease: "none", immediateRender: false }, 1.15)
      .fromTo(q(".wave"), { scale: 0.6, autoAlpha: 0.9 }, { scale: 2.8, autoAlpha: 0, duration: 0.95, ease: "power2.out", immediateRender: false }, 1.15)
      .fromTo(q(".markbox"), { scale: 1.1 }, { scale: 1, duration: 0.6, ease: "elastic.out(1,0.45)", immediateRender: false }, 1.15)
      .fromTo(q(".glint"), { xPercent: -130, autoAlpha: 1 }, { xPercent: 130, duration: 0.55, ease: "power2.inOut", immediateRender: false }, 1.37)
      .fromTo(q(".word span"), { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: 0.07, duration: 0.5 }, 1.45)
      .fromTo(q(".desc"), { letterSpacing: "0.9em", autoAlpha: 0 }, { letterSpacing: "0.32em", autoAlpha: 1, duration: 0.7 }, 1.8)
      .fromTo(q(".veil"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.75, ease: "power2.inOut", immediateRender: false }, 2.45)
      .to(q(".word, .desc"), { autoAlpha: 0, y: -10, duration: 0.35, ease: "power2.in" }, 2.45);
    /* one logo, not two: the boot mark flies into the hero mark and becomes it */
    const mb = q(".markbox")[0] as HTMLElement;
    const target = $(".hero .core .mk") as SVGElement | null;
    const inView = (r: DOMRect) => r.bottom > 0 && r.top < innerHeight && r.width > 0;
    if (target) gsap.set(target, { opacity: 0 });
    let fly: { x: number; y: number; s: number; o: number } | null = null;
    const measure = () => {
      if (fly) return fly;
      const a = (mb.querySelector("svg:not(.wave)") as SVGElement).getBoundingClientRect();
      const r = target ? target.getBoundingClientRect() : null;
      fly = r && inView(r)
        ? { x: r.left + r.width / 2 - (a.left + a.width / 2), y: r.top + r.height / 2 - (a.top + a.height / 2), s: r.width / a.width, o: matchMedia("(max-width: 860px)").matches ? 0.13 : 1 }
        : { x: 0, y: 0, s: 1, o: 0 };
      return fly;
    };
    tl.to(mb, { x: () => measure().x, y: () => measure().y, scale: () => measure().s, opacity: () => measure().o, duration: 0.95, ease: "power3.inOut" }, 2.45)
      .add(() => { if (target) gsap.set(target, { opacity: 1 }); }, ">")
      .set(mb, { clearProps: "transform,opacity" }, ">");
    /* with sound: slow the cut so the impact lands on the sting's hit at 1.72s */
    if (withSound) tl.timeScale(1.15 / 1.72);
  });
}
const coreBtn = $("#core") as HTMLElement | null;
if (coreBtn) {
  ["pointerenter", "focus", "touchstart"].forEach((ev) => coreBtn.addEventListener(ev, warmSting, { passive: true, once: true }));
  coreBtn.addEventListener("click", () => {
    if (running) return;
    warmSting();
    /* start the sound inside the tap itself (Safari drops audio started after an await); the cut follows the sound */
    let started = false;
    const go = () => { if (!started) { started = true; boot(true); } };
    sting.currentTime = 0;
    sting.addEventListener("playing", go, { once: true });
    setTimeout(go, 700);
    sting.play().catch(go);
  });
}

/* ---------- hero intro ---------- */
function heroIn(fromBoot = false) {
  W.__intro = true;
  root.classList.remove("intro");
  if (!motion()) return;
  const hero = $(".hero");
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  if (hero) {
    revealLines([$("h1 .d", hero), $("h1 .s", hero)], { duration: 1.15, stagger: 0.09 }, 0, tl);
    tl.from($$(".lab", hero), { opacity: 0, y: 10, duration: 0.8 }, 0.05)
      .from($$(".lead", hero), { opacity: 0, y: 18, duration: 1 }, 0.25)
      .from($$(".go > *", hero), { opacity: 0, y: 20, stagger: 0.08, duration: 0.9 }, 0.35);
    const mk = $(".core .mk", hero);
    if (mk && fromBoot) tl.from($$(".core .halo, .core .ring", hero), { opacity: 0, scale: 0.6, duration: 1.4, ease: "power2.out" }, 0.9);
    else if (mk) {
      tl.from($(".m-n", mk), { scaleY: 0, transformOrigin: "50% 50%", duration: 0.8 }, 0.05)
        .from($(".m-roof", mk), { y: -50, opacity: 0, duration: 0.55, ease: "power4.in" }, 0.25)
        .from($(".m-floor", mk), { y: 50, opacity: 0, duration: 0.55, ease: "power4.in" }, 0.25)
        .from($$(".core .halo, .core .ring", hero), { opacity: 0, scale: 0.6, duration: 1.2, ease: "power2.out" }, 0.75);
    }
  }
  tl.from($$(".nav .wrap > *"), { opacity: 0, y: -14, stagger: 0.07, duration: 0.8 }, 0.1);
}

/* ---------- scroll reveals ---------- */
function scrollReveals() {
  if (!motion()) return;
  $$(".sec h2:not([data-norev])").forEach((h: HTMLElement) => {
    /* stacked spans split one by one; inline spans split as one heading, so nothing restacks when the split is undone */
    const spans = $$(":scope > .d, :scope > .s", h) as HTMLElement[];
    const stacked = spans.length > 0 && spans.every((s) => getComputedStyle(s).display === "block");
    revealLines(stacked ? spans : [h], { duration: 1.1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: h, start: "top 85%" } } as any);
  });
  $$("[data-rev]").forEach((el: HTMLElement) =>
    gsap.from(el, { opacity: 0, y: Number(el.dataset.rev) || 24, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } }));
  $$("[data-rev-kids]").forEach((el: HTMLElement) =>
    gsap.from(el.children, { opacity: 0, y: 34, duration: 1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 85%" } }));
}

/* ---------- start ---------- */
if (root.classList.contains("booting")) {
  /* a slow connection should not sit behind the curtain: if we start late, skip it */
  if (performance.now() > 1800 || !motion()) { root.classList.remove("booting"); fontsReady.then(() => heroIn()); }
  else {
    try { sessionStorage.setItem("njyn-boot", "1"); } catch { /* private mode */ }
    boot(false);
    gsap.delayedCall(2.3, () => { fontsReady.then(() => heroIn(true)); });
  }
} else fontsReady.then(() => heroIn());
fontsReady.then(scrollReveals);
