/* Home: the two divisions share one glass panel; the light follows whichever is in front. */
import { gsap, $, $$, motion, lens } from "./motion";

const root = document.documentElement;
const sec = $("#divisions") as HTMLElement | null;
const reel = $("#reel") as HTMLVideoElement | null;
const heatOf = (name: string) => (name === "studio" ? "ember" : "gold");
let engine = "ai";

/* hero buttons borrow their division's light while hovered */
$$(".hero .eng").forEach((a: HTMLElement) => {
  a.addEventListener("pointerenter", () => { root.dataset.hover = a.dataset.heat; dispatchEvent(new Event("njyn:heat")); });
  a.addEventListener("pointerleave", () => { delete root.dataset.hover; dispatchEvent(new Event("njyn:heat")); });
});

const tabs = lens($("#engtabs"), (k) => switchEngine(k));
function switchEngine(name: string) {
  if (name === engine || !sec) return;
  const from = $(`.pane[data-pane="${engine}"]`) as HTMLElement, to = $(`.pane[data-pane="${name}"]`) as HTMLElement;
  const order = $$("#engtabs [data-tab]").map((t: HTMLElement) => t.dataset.tab);
  const dir = order.indexOf(name) > order.indexOf(engine) ? 1 : -1;
  engine = name;
  sec.dataset.engineHeat = heatOf(name);
  dispatchEvent(new Event("njyn:heat"));
  from.classList.add("off"); from.inert = true;
  to.classList.remove("off"); to.inert = false;
  if (motion()) {
    gsap.fromTo(".curtain", { xPercent: -100 * dir, opacity: 1 }, { xPercent: 100 * dir, opacity: 1, duration: 1.15, ease: "power2.inOut", onComplete: () => { gsap.set(".curtain", { opacity: 0 }); } });
    gsap.from(to.querySelectorAll(".lab, h3, .txt, .sheet, .more, .reel, .cmd"), { y: 26, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.05, delay: 0.22, clearProps: "transform,opacity" });
  }
  if (reel) { if (name === "studio") { reel.preload = "auto"; reel.play().catch(() => {}); } else reel.pause(); }
}
addEventListener("njyn:finder", () => tabs.set("ai"));

const snd = $("#snd") as HTMLButtonElement | null;
if (snd && reel) snd.addEventListener("click", () => {
  reel.muted = !reel.muted;
  if (!reel.muted) { reel.currentTime = 0; reel.play().catch(() => {}); }
  snd.textContent = reel.muted ? "Sound on" : "Mute";
});

if (motion()) gsap.from("#panel", { opacity: 0, y: 60, scale: 0.97, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: "#panel", start: "top 85%" } });
