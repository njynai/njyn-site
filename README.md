# njyn.ai · NJYN Inc.

Astro, static, deployed to Cloudflare Pages. Motion by GSAP (npm, bundled).

## Pages
- `/`        NJYN Inc.: hero, the two divisions (NJYN AI first), live systems, contact
- `/ai`      NJYN AI: live Automation finder, where the hours go, what we build, how it works, live systems, the team, the call
- `/studio`  NJYN Studio: boot reel, Title 001, studio principles, contact

## Live demo
`functions/api/automate.js` is a Pages Function holding the Anthropic key server side. The finder on `/ai` and anything typed into the finder on `/` call it.
Cloudflare: Settings > Variables and Secrets > `ANTHROPIC_API_KEY` (Secret).

## How it is put together
- `src/layouts/Layout.astro`  head, boot overlay, nav, silk background, footer
- `src/lib/site.ts`  boot (once per visit), heat colour per section, nav lens, hero intro, scroll reveals
- `src/lib/backdrop.ts`  the lit silk background (one WebGL shader)
- `src/components/Finder.astro` + `src/lib/finder.ts`  the Automation finder
- `src/components/Systems.astro` + `src/lib/systems.ts`  "We do not test on clients": table, cards and core views
- `src/styles/global.css`  every style, one file

## Edit points
- `src/config.ts`  contact email and the Book a call link (swap in Cal.com / Calendly)
- `src/components/Mark.astro`  the NJYN mark (geometry in `src/mark-paths.json`)
- `public/media/`  Studio intro video and poster, `sting.mp3` (the approved sonic logo)

## Develop / build
    npm install
    npm run dev
    npm run build    # output: dist/
