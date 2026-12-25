/* Automation finder. Examples answer instantly on the home page; anything typed runs live on /api/automate. */
import { gsap, $, $$, motion, esc } from "./motion";
import { BOOKING_URL } from "../config";

type Plan = {
  title: string; summary: string; steps: string[]; tools: string[];
  hours_low: number; hours_high: number; complexity: string;
  errors_removed?: string; first_win?: string; privacy_note?: string;
};

const EXAMPLES: Record<string, Plan & { q: string }> = {
  intake: {
    q: "Patient intake forms", title: "Intake forms straight into the EMR",
    summary: "New patients fill in one secure online form, and their details land in the EMR without anyone retyping them.",
    steps: ["Patients complete a secure intake form linked from their booking confirmation.", "Answers are checked for missing fields and flagged to the front desk before the visit.", "Approved details are written into the EMR through its import or integration.", "Pre-appointment instructions go out automatically, matched to the procedure booked."],
    tools: ["Secure online forms", "EMR integration", "Power Automate", "Claude"], hours_low: 3, hours_high: 6, complexity: "Medium",
    privacy_note: "Patient information stays in approved systems, with consent captured on the form.",
  },
  report: {
    q: "The weekly sales report", title: "The Monday report builds itself",
    summary: "Sales, ad spend and leads are pulled together overnight, so the report is waiting on Monday morning.",
    steps: ["POS sales export automatically each night.", "Ad spend is pulled from each platform's reporting.", "Leads in the CRM are matched to the source that brought them in.", "Claude writes a short summary and flags anything unusual.", "The finished report lands in the manager's inbox every Monday at 7am."],
    tools: ["POS export", "Google Sheets", "Make", "CRM", "Claude"], hours_low: 3, hours_high: 5, complexity: "Low",
  },
  invoices: {
    q: "Chasing unpaid invoices", title: "Invoice follow-ups on autopilot",
    summary: "Overdue invoices get polite, timed reminders without anyone checking QuickBooks by hand.",
    steps: ["QuickBooks is checked every morning for invoices past their due date.", "Each overdue invoice gets a reminder written for its client and amount.", "Reminders step up at 7, 14 and 30 days, and stop the moment payment lands.", "Anything past 45 days is flagged to the owner with the full history."],
    tools: ["QuickBooks", "Zapier", "Gmail", "Claude"], hours_low: 2, hours_high: 4, complexity: "Low",
  },
};

function normal(p: any): Plan | null {
  if (!p || !Array.isArray(p.steps) || !p.steps.length) return null;
  const lo = Math.max(0, Math.round(Number(p.hours_low) || 0));
  const hi = Math.max(lo, Math.round(Number(p.hours_high) || 0));
  return {
    title: String(p.title || "Your automation"), summary: String(p.summary || ""),
    steps: p.steps.slice(0, 5).map(String), tools: (Array.isArray(p.tools) ? p.tools : []).slice(0, 5).map(String),
    hours_low: lo, hours_high: hi,
    complexity: ["Low", "Medium", "High"].includes(p.complexity) ? p.complexity : "Medium",
    errors_removed: p.errors_removed ? String(p.errors_removed) : "", first_win: p.first_win ? String(p.first_win) : "",
    privacy_note: p.privacy_note ? String(p.privacy_note) : "",
  };
}

const finders = $$(".finder") as HTMLElement[];
finders.forEach((root) => {
  const full = root.dataset.variant === "full";
  const input = $(".task", root) as HTMLInputElement | HTMLTextAreaElement;
  const ind = $(".ind", root) as HTMLInputElement | null;
  const bar = $(".bar", root) as HTMLElement;
  const list = $(".list", root) as HTMLElement;
  const status = $(".status", root) as HTMLElement;
  const think = $(".think", root) as HTMLElement;
  const out = $(".out", root) as HTMLElement;
  const body = $(".fbody", root) as HTMLElement;
  const runb = $(".runb", root) as HTMLButtonElement | null;
  const idle = status.textContent || "";
  let busy = false, wk = 52, cur: Plan | null = null, ctl: AbortController | null = null, thinkTimer = 0;

  const grow = () => { if (input.tagName === "TEXTAREA") { input.style.height = "auto"; input.style.height = Math.min(160, input.scrollHeight) + "px"; } };
  input.addEventListener("input", () => { bar.classList.toggle("has", !!input.value); grow(); });
  ($(".x", root) as HTMLElement).addEventListener("click", () => { reset(); input.focus(); });
  list.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest("button[data-k]") as HTMLElement | null; if (b) pick(b); });
  runb?.addEventListener("click", submit);
  input.addEventListener("keydown", (e: Event) => {
    const k = e as KeyboardEvent;
    if (k.key === "Enter" && !k.shiftKey) { k.preventDefault(); submit(); }
    if (/^[123]$/.test(k.key) && !input.value) { k.preventDefault(); const b = $$("button[data-k]", list)[+k.key - 1]; if (b) pick(b); }
    if (k.key === "Escape") reset();
  });

  /* swap what the console body shows, morphing its height */
  function swap(show: "list" | "think" | "out", fill?: () => void) {
    const h0 = body.offsetHeight;
    list.hidden = show !== "list"; status.hidden = show !== "list"; think.hidden = show !== "think"; out.hidden = show !== "out";
    if (fill) fill();
    if (motion()) gsap.fromTo(body, { height: h0 }, { height: body.offsetHeight, duration: 0.65, ease: "power3.inOut", clearProps: "height", overwrite: true });
  }
  function typeIn(text: string, ms: number) {
    return new Promise<void>((res) => {
      bar.classList.add("has");
      if (!motion()) { input.value = text; grow(); return res(); }
      input.value = "";
      /* typed by the clock, not by timer ticks, so a busy phone still finishes on time */
      const t0 = performance.now();
      const frame = (now: number) => {
        const n = Math.min(text.length, Math.ceil(((now - t0) / ms) * text.length));
        if (input.value.length !== n) { input.value = text.slice(0, n); grow(); }
        if (n >= text.length) res(); else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }
  function pick(b: HTMLElement) {
    if (busy) return;
    const k = b.dataset.k as string;
    busy = true;
    if (full) { if (ind) ind.value = b.dataset.i || ""; typeIn(b.dataset.q || "", 650).then(() => live(b.dataset.q || "", b.dataset.i || "")); }
    else typeIn(EXAMPLES[k].q, 450).then(() => show(EXAMPLES[k], false));
  }
  function submit() {
    if (busy) return;
    const t = input.value.trim();
    if (!full) {
      const hit = Object.keys(EXAMPLES).find((k) => t && EXAMPLES[k].q.toLowerCase().indexOf(t.toLowerCase()) === 0);
      if (hit) { busy = true; typeIn(EXAMPLES[hit].q, 200).then(() => show(EXAMPLES[hit], false)); return; }
    }
    if (t.length < 8) { status.textContent = "Describe the task in a sentence or two, the way you would explain it to a new hire."; input.focus(); return; }
    live(t, ind ? ind.value.trim() : "");
  }

  async function live(task: string, industry: string) {
    busy = true; if (runb) runb.disabled = true;
    const lis = $$("li", think);
    lis.forEach((li) => li.classList.remove("on", "done"));
    swap("think");
    let n = 0;
    const tick = () => { lis.forEach((li, i) => { li.classList.toggle("done", i < n); li.classList.toggle("on", i === n); }); if (n < lis.length - 1) { n++; thinkTimer = window.setTimeout(tick, 1100); } };
    tick();
    ctl = new AbortController();
    const timeout = setTimeout(() => ctl?.abort(), 45000);
    let plan: Plan | null = null, msg = "";
    try {
      const r = await fetch("/api/automate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task, industry }), signal: ctl.signal });
      const d = await r.json().catch(() => ({}));
      if (r.ok) plan = normal(d.plan);
      if (!plan) msg = r.status === 400 && d.error ? String(d.error) + "." : "";
    } catch (e: any) { if (e && e.name === "AbortError" && !busy) return; }
    clearTimeout(timeout); clearTimeout(thinkTimer); ctl = null;
    if (!busy) return;
    if (runb) runb.disabled = false;
    if (plan) { show(plan, true); return; }
    busy = false;
    swap("list", () => {
      status.innerHTML = esc(msg || "The live finder is busy right now.") + ` <a href="${esc(BOOKING_URL)}">Book a call and we will map this one with you.</a>`;
    });
  }

  function show(p: Plan, isLive: boolean) {
    cur = p;
    const fill = () => { out.innerHTML = render(p, isLive); wire(); scrubTo(52); };
    if (motion()) {
      const go = () => {
        swap("out", fill);
        const tl = gsap.timeline({ onComplete: () => { busy = false; } });
        tl.from($$(".lab, h4, .sum", out), { opacity: 0, y: 14, filter: "blur(6px)", stagger: 0.06, duration: 0.7, ease: "expo.out", clearProps: "filter" }, 0.15)
          .from($$(".steps li", out), { opacity: 0, x: -14, stagger: 0.07, duration: 0.55, ease: "power3.out" }, 0.35)
          .from($$(".chips span", out), { opacity: 0, scale: 0.85, stagger: 0.04, duration: 0.45, ease: "back.out(2)" }, 0.6)
          .from($$(".duo > div", out), { opacity: 0, y: 12, stagger: 0.08, duration: 0.6, ease: "expo.out" }, 0.65)
          .from($(".yr", out), { opacity: 0, y: 16, duration: 0.6, ease: "expo.out" }, 0.7)
          .from($$(".wave i", out), { scaleY: 0, transformOrigin: "50% 100%", stagger: 0.008, duration: 0.5, ease: "power3.out" }, 0.8)
          .add(() => scrubTo(1), 0.8)
          .to({ w: 1 }, { w: 52, duration: 1.4, ease: "power2.inOut", onUpdate() { scrubTo(Math.round((this.targets()[0] as any).w)); } }, 0.9)
          .from($(".foot-note", out), { opacity: 0, duration: 0.5 }, 1.2);
      };
      if (!list.hidden) gsap.to(list.children, { opacity: 0, y: -8, stagger: 0.04, duration: 0.28, ease: "power2.in", onComplete: () => { gsap.set(list.children, { clearProps: "all" }); go(); } });
      else go();
    } else { swap("out", fill); busy = false; }
  }

  function render(p: Plan, isLive: boolean) {
    const bars = Array.from({ length: 52 }, (_, i) => `<i style="height:${Math.round(34 + 66 * (0.5 + 0.5 * Math.sin(i * 1.7) * Math.cos(i * 0.37)))}%"></i>`).join("");
    const range = p.hours_low === p.hours_high ? `${p.hours_low}` : `${p.hours_low} to ${p.hours_high}`;
    const duo = full && (p.errors_removed || p.first_win)
      ? `<div class="duo">${p.errors_removed ? `<div><p class="lab">Errors removed</p><p>${esc(p.errors_removed)}</p></div>` : ""}${p.first_win ? `<div><p class="lab">First win, week one</p><p>${esc(p.first_win)}</p></div>` : ""}</div>`
      : "";
    const tail = isLive
      ? `Estimated at ${range} hours back each week. Estimates are illustrations; real numbers come from mapping your workflow. ${full ? `<a href="${esc(BOOKING_URL)}">Map yours on a call &rarr;</a>` : `<a href="/ai#finder">Go deeper on NJYN AI &rarr;</a>`}`
      : `Example plan, estimated at ${range} hours back each week. Type your own task for a live one.`;
    return `<p class="lab">${isLive ? "Live automation plan" : "Automation plan"}</p><h4>${esc(p.title)}</h4><p class="sum">${esc(p.summary)}</p>
      <ol class="steps">${p.steps.map((s, i) => `<li><b>0${i + 1}</b><span>${esc(s)}</span></li>`).join("")}</ol>
      <div class="chips">${p.tools.map((t) => `<span>${esc(t)}</span>`).join("")}<span class="k">Complexity · ${esc(p.complexity)}</span></div>${duo}
      <div class="yr"><div class="top"><div class="num"></div><div class="cap"></div></div>
      <div class="wave" role="slider" tabindex="0" aria-label="Week of the year" aria-valuemin="1" aria-valuemax="52">${bars}<span class="playhead"></span></div>
      <div class="ticks" aria-hidden="true"><span>Jan</span><span>Apr</span><span>Jul</span><span>Oct</span><span>Dec</span></div></div>
      ${p.privacy_note ? `<p class="foot-note">Privacy · ${esc(p.privacy_note)}</p>` : ""}
      <p class="foot-note">${tail}</p>`;
  }
  function scrubTo(w: number) {
    if (!cur) return;
    wk = Math.max(1, Math.min(52, w));
    const wave = $(".wave", out) as HTMLElement | null; if (!wave) return;
    $$("i", wave).forEach((b, i) => b.classList.toggle("on", i < wk));
    ($(".playhead", wave) as HTMLElement).style.left = (wk / 52) * 100 + "%";
    const lo = cur.hours_low * wk, hi = cur.hours_high * wk;
    const num = lo === hi ? lo.toLocaleString() : `${lo.toLocaleString()} to ${hi.toLocaleString()}`;
    ($(".num", out) as HTMLElement).innerHTML = `${num}<small>hours back</small>`;
    ($(".cap", out) as HTMLElement).textContent = wk === 52 ? "Over a full year" : `By week ${wk}`;
    wave.setAttribute("aria-valuenow", String(wk)); wave.setAttribute("aria-valuetext", `Week ${wk}: ${num} hours back`);
  }
  function wire() {
    const wave = $(".wave", out) as HTMLElement;
    const at = (e: PointerEvent) => { const r = wave.getBoundingClientRect(); scrubTo(Math.round(((e.clientX - r.left) / r.width) * 52)); };
    wave.addEventListener("pointerdown", (e) => { wave.setPointerCapture(e.pointerId); at(e); });
    wave.addEventListener("pointermove", (e) => { if (wave.hasPointerCapture(e.pointerId)) at(e); });
    wave.addEventListener("keydown", (e) => {
      const m: Record<string, number> = { ArrowRight: wk + 1, ArrowUp: wk + 1, ArrowLeft: wk - 1, ArrowDown: wk - 1, Home: 1, End: 52 };
      if (e.key in m) { scrubTo(m[e.key]); e.preventDefault(); }
    });
  }
  function reset() {
    if (ctl) { busy = false; ctl.abort(); ctl = null; }
    if (busy) return;
    clearTimeout(thinkTimer);
    if (runb) runb.disabled = false;
    input.value = ""; grow(); bar.classList.remove("has"); cur = null;
    swap("list", () => { out.innerHTML = ""; status.textContent = idle; });
    if (motion()) gsap.from(list.children, { opacity: 0, y: 8, stagger: 0.05, duration: 0.5, delay: 0.15 });
  }
});

/* Ctrl or Cmd + K: jump to the finder from anywhere on the page */
document.addEventListener("keydown", (e) => {
  if (!finders.length || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
  e.preventDefault();
  dispatchEvent(new CustomEvent("njyn:finder"));
  const f = finders[0];
  ($(".task", f) as HTMLElement).focus({ preventScroll: true });
  f.scrollIntoView({ behavior: motion() ? "smooth" : "auto", block: "center" });
});
