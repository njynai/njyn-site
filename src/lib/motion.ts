/* Shared motion toolkit: GSAP with its plugins, the liquid glass lens, and line reveals. */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, Flip, SplitText);
export { gsap, ScrollTrigger, Flip, SplitText };

export const $ = (s: string, r: ParentNode = document): any => r.querySelector(s);
export const $$ = (s: string, r: ParentNode = document): any[] => Array.from(r.querySelectorAll(s));
export const reduce = matchMedia("(prefers-reduced-motion: reduce)");
export const hoverable = matchMedia("(hover: hover)");
export const motion = () => !reduce.matches;
export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

/* fonts settle the line breaks; never wait on them for long */
export const fontsReady: Promise<unknown> = Promise.race([
  (document as any).fonts ? (document as any).fonts.ready : Promise.resolve(),
  new Promise((r) => setTimeout(r, 1500)),
]);

/* ---------- liquid glass lens: slides, stretches, follows the pointer ---------- */
export function lens(group: HTMLElement | null, onPick?: (key: string, el: HTMLElement) => void) {
  if (!group) return { set() {}, place() {}, get key() { return ""; } } as any;
  const L = $(".lens", group) as HTMLElement;
  const items = $$("[data-tab]", group) as HTMLElement[];
  let active: HTMLElement | null = items.find((b) => b.classList.contains("on")) || null;
  function place(el: HTMLElement | null, anim: boolean) {
    if (!el) { gsap.to(L, { opacity: 0, duration: 0.3, overwrite: "auto" }); return; }
    const g = group!.getBoundingClientRect(), r = el.getBoundingClientRect();
    const x = r.left - g.left, w = r.width;
    if (!anim || !motion()) { gsap.set(L, { x, width: w, opacity: 1 }); return; }
    const dist = Math.abs(((gsap.getProperty(L, "x") as number) || 0) - x);
    gsap.to(L, { x, width: w, opacity: 1, duration: 0.62, ease: "elastic.out(1,0.82)", overwrite: "auto" });
    if (dist > 4)
      gsap.timeline()
        .to(L, { scaleX: 1 + Math.min(0.16, dist / 900), scaleY: 0.86, duration: 0.16, ease: "power2.out" })
        .to(L, { scaleX: 1, scaleY: 1, duration: 0.55, ease: "elastic.out(1,0.5)" });
  }
  function set(el: HTMLElement | null | undefined, silent?: boolean) {
    if (el === undefined) return;
    items.forEach((b) => {
      b.classList.toggle("on", b === el);
      if (b.getAttribute("role") === "tab") b.setAttribute("aria-selected", b === el ? "true" : "false");
      if (b.tagName === "A") { if (b === el) b.setAttribute("aria-current", b.dataset.current || "true"); else b.removeAttribute("aria-current"); }
    });
    active = el; place(el, true);
    if (!silent && onPick && el) onPick(el.dataset.tab as string, el);
  }
  items.forEach((b) => b.addEventListener("click", (e) => { if (b.tagName === "BUTTON") e.preventDefault(); if (b.dataset.nolens == null) set(b); }));
  group.addEventListener("pointerover", (e) => { const b = (e.target as HTMLElement).closest("[data-tab]") as HTMLElement; if (b && hoverable.matches) place(b, true); });
  group.addEventListener("pointerleave", () => place(active, true));
  group.addEventListener("keydown", (e) => {
    if (!/Arrow(Left|Right)/.test(e.key) || !items.every((b) => b.tagName === "BUTTON")) return;
    const i = items.indexOf(active as HTMLElement) + (e.key === "ArrowRight" ? 1 : -1);
    const n = items[(i + items.length) % items.length]; n.focus(); set(n); e.preventDefault();
  });
  new ResizeObserver(() => place(active, false)).observe(group);
  fontsReady.then(() => place(active, false));
  place(active, false);
  return {
    set: (key: string | null, silent?: boolean) => set(key == null ? null : items.find((b) => b.dataset.tab === key) || null, silent),
    get key() { return active ? (active.dataset.tab as string) : ""; },
  };
}

/* ---------- line reveals that never clip a descender ----------
   SplitText masks each line with overflow hidden; tight display leading would cut the tail of a g, j, p or y.
   The masks get room below, and the split is undone the moment the reveal finishes. */
export function splitLines(el: Element | null) {
  if (!el) return null;
  const host = el as HTMLElement;
  const before = host.style.display;
  try {
    /* flow-root keeps each mask's negative margin inside its parent, so the heading's height never changes */
    if (getComputedStyle(host).display === "block") host.style.display = "flow-root";
    const s: any = SplitText.create(el, { type: "lines", mask: "lines" });
    (s.masks || []).forEach((m: HTMLElement) => {
      m.style.paddingBottom = "0.24em"; m.style.marginBottom = "-0.24em";
      m.style.paddingRight = "0.12em"; m.style.marginRight = "-0.12em";
    });
    return { lines: s.lines as Element[], revert: () => { s.revert(); host.style.display = before; } };
  } catch { host.style.display = before; return null; }
}
export function revealLines(els: (Element | null)[], vars: gsap.TweenVars, at?: gsap.Position, tl?: gsap.core.Timeline) {
  const splits = els.map(splitLines).filter(Boolean) as { lines: Element[]; revert: () => void }[];
  const lines = splits.flatMap((s) => s.lines);
  if (!lines.length) return;
  const done = () => splits.forEach((s) => s.revert());
  const v = { yPercent: 112, ...vars, onComplete: done };
  if (tl) tl.from(lines, v, at); else gsap.from(lines, v);
}
