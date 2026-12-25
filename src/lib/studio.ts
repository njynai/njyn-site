/* NJYN Studio page: the boot reel plays while it is on screen; phones get the portrait cut. */
import { $ } from "./motion";

const v = $("#studio-reel") as HTMLVideoElement | null;
const snd = $("#studio-snd") as HTMLButtonElement | null;
const screen = $("#screen") as HTMLElement | null;
if (v && screen) {
  if (matchMedia("(max-width: 640px)").matches && v.dataset.portrait) { v.src = v.dataset.portrait; screen.classList.add("tall"); }
  new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); });
  }, { threshold: 0.35 }).observe(screen);
  snd?.addEventListener("click", () => {
    v.muted = !v.muted;
    if (!v.muted) { v.currentTime = 0; v.play().catch(() => {}); }
    snd.textContent = v.muted ? "Unmute and replay" : "Mute";
  });
}
