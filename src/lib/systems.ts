/* Built in live operations: one set of glass shapes that morphs between a table, cards and the core. */
import { gsap, Flip, ScrollTrigger, $, $$, motion, lens } from "./motion";

const stage = $("#stage") as HTMLElement | null;
if (stage) {
  const nodes = $$(".sys", stage) as HTMLElement[];
  const coresvg = $("#coresvg") as SVGSVGElement;
  const tip = $("#tipcard") as HTMLElement;
  let view = "table";
  let flows: gsap.core.Tween[] = [];
  let wordsTween: gsap.core.Tween | null = null;

  function layoutCore() {
    nodes.forEach((n) => { n.style.left = ""; n.style.top = ""; if (view === "core") n.tabIndex = 0; else n.removeAttribute("tabindex"); });
    flows.forEach((t) => t.kill()); flows = [];
    coresvg.innerHTML = "";
    if (view !== "core") return;
    const W = stage!.clientWidth, H = innerWidth <= 640 ? 520 : 640, cx = W / 2, cy = H / 2;
    const rx = Math.min(W * 0.37, 430), ry = H * 0.4;
    const pts = [-90, -30, 30, 90, 150, 210].map((a) => [cx + rx * Math.cos((a * Math.PI) / 180), cy + ry * Math.sin((a * Math.PI) / 180)]);
    /* centre each pill on its point with left and top; GSAP owns the transforms */
    nodes.forEach((n, i) => { n.style.left = pts[i][0] - n.offsetWidth / 2 + "px"; n.style.top = pts[i][1] - n.offsetHeight / 2 + "px"; });
    coresvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    coresvg.innerHTML =
      `<polygon class="hx" points="${pts.map((p) => p.join(",")).join(" ")}"/>` +
      pts.map((p) => `<line class="ln" x1="${p[0]}" y1="${p[1]}" x2="${cx}" y2="${cy}"/>`).join("") +
      pts.map((p) => `<circle class="fl" r="2.2" cx="${p[0]}" cy="${p[1]}"/>`).join("");
    if (motion()) {
      $$(".fl", coresvg).forEach((c, i) => {
        flows.push(gsap.fromTo(c, { attr: { cx: pts[i][0], cy: pts[i][1] }, opacity: 0 }, { attr: { cx, cy }, opacity: 1, duration: 1.8, ease: "power1.in", repeat: -1, delay: i * 0.3, repeatDelay: 0.6 }));
      });
      flows.push(gsap.fromTo($$(".ln", coresvg), { strokeDasharray: 600, strokeDashoffset: 600 }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.out", stagger: 0.06 }));
    } else $$(".fl", coresvg).forEach((c) => c.remove());
  }

  function setView(v: string) {
    if (v === view) return;
    hideTip();
    /* a quick second switch: land the shapes, drop the old fade, keep the stage height where it is */
    gsap.getTweensOf(nodes).forEach((t) => t.progress(1));
    if (wordsTween) wordsTween.kill();
    gsap.killTweensOf(stage);
    /* the glass shapes and icons morph; the words step aside and return once the shapes have landed */
    const words = $$(".sys .a, .sys .n, .sys .dd, .sys .l", stage!);
    const shapes = $$(".sys, .sys .g", stage!);
    const h0 = stage!.offsetHeight;
    const state = motion() ? Flip.getState(shapes, { props: "borderRadius" }) : null;
    gsap.set(stage, { clearProps: "height" });
    stage!.classList.remove("v-" + view); view = v; stage!.classList.add("v-" + v);
    layoutCore();
    const h1 = stage!.offsetHeight;
    if (!state) { gsap.set(words, { clearProps: "opacity" }); return; }
    gsap.set(words, { opacity: 0 });
    Flip.from(state, { duration: 0.85, ease: "power3.inOut", nested: true, props: "borderRadius", stagger: (_i: number, el: Element) => 0.03 * +((el.closest(".sys") as HTMLElement).dataset.i || 0) });
    gsap.fromTo(stage, { height: h0 }, { height: h1, duration: 0.85, ease: "power3.inOut", clearProps: "height" });
    wordsTween = gsap.to(words, { opacity: 1, duration: 0.5, ease: "power2.out", delay: 0.66, stagger: 0.008, clearProps: "opacity" });
  }
  lens($("#viewtabs"), (k) => setView(k));

  function showTip(n: HTMLElement) {
    if (view !== "core") return;
    ($("#tipa") as HTMLElement).textContent = ($(".a", n) as HTMLElement).textContent;
    ($("#tipd") as HTMLElement).textContent = ($(".dd", n) as HTMLElement).textContent;
    const sr = stage!.getBoundingClientRect(), r = n.getBoundingClientRect();
    const cx = r.left - sr.left + r.width / 2;
    const below = r.top - sr.top < stage!.clientHeight / 2;
    const half = tip.offsetWidth / 2 + 10;
    tip.style.left = Math.max(half, Math.min(stage!.clientWidth - half, cx)) + "px";
    tip.style.top = (below ? r.bottom - sr.top + 12 : r.top - sr.top - 12 - tip.offsetHeight) + "px";
    tip.classList.add("show");
  }
  function hideTip() { tip.classList.remove("show"); }
  nodes.forEach((n) => {
    n.addEventListener("pointerenter", () => showTip(n));
    n.addEventListener("pointerleave", hideTip);
    n.addEventListener("focus", () => showTip(n));
    n.addEventListener("blur", hideTip);
    n.addEventListener("click", () => { if (view === "core") (tip.classList.contains("show") ? hideTip : showTip)(n); });
  });
  let lastW = 0;
  new ResizeObserver(() => { const w = stage!.clientWidth; if (w !== lastW) { lastW = w; if (view === "core") layoutCore(); } }).observe(stage);

  if (motion()) gsap.from(nodes, { opacity: 0, y: 30, duration: 0.9, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: stage, start: "top 85%" } });
  void ScrollTrigger;
}
