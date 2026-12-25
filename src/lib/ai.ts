/* NJYN AI page: the process line fills as you read down it, lighting each phase as it passes. */
import { gsap, ScrollTrigger, $, $$, motion } from "./motion";

const proc = $("#proc") as HTMLElement | null;
if (proc) {
  const phases = $$(".ph", proc) as HTMLElement[];
  if (!motion()) { proc.style.setProperty("--p", "1"); phases.forEach((p) => p.classList.add("lit")); }
  else {
    proc.style.setProperty("--p", "0");
    ScrollTrigger.create({
      trigger: proc, start: "top 75%", end: "bottom 60%", scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;
        proc.style.setProperty("--p", p.toFixed(4));
        phases.forEach((el, i) => el.classList.toggle("lit", p >= i / phases.length + 0.02 || p > 0.98));
      },
    });
    gsap.from(phases, { opacity: 0, y: 40, duration: 1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: proc, start: "top 85%" } });
  }
}
