# Website component (`web/`)

> The one major component in this repo. Governance: [`GOVERNANCE.md`](../GOVERNANCE.md). Threat model: [`SECURITY.md`](../SECURITY.md) §1.

## 1. What it is

A one-page site for **Mark**, a studio with four services: AI agents and automation, drone light shows, outdoor billboard advertising, and 3D printing. It is dark and cinematic: drones assemble the logo on load, a WebGL swarm morphs between service icons over a night skyline, and each service opens as its own page behind a curtain wipe.

It is a **Next.js 16 (App Router) + React 19 + TypeScript** app:

```
web/
├── app/
│   ├── layout.tsx          <html>, <body>, self-hosted fonts, metadata
│   ├── page.tsx            composes the 27 section components, then <StudioRuntime/>
│   └── globals.css         all styles
├── components/
│   ├── sections/*.tsx      Loader, Nav, Menu, Hero, About, Story, Bento, Services, AiAgents,
│   │                       DroneShows, Billboards, Printing3D, QuoteBuilder, Process, Contact, Footer, …
│   └── StudioRuntime.tsx   'use client'; starts lib/studio.ts once after hydration
├── lib/
│   ├── csp.ts              CSP builder
│   ├── vendor.ts           three / gsap / ScrollTrigger / lenis → window globals
│   └── studio.ts           legacy behaviour module (see §3)
├── proxy.ts                per-request CSP nonce
├── next.config.ts          security headers
└── tests/                  csp.test.mjs, server.test.mjs
```

```bash
cd web && npm ci
npm run dev          # http://localhost:3000
npm run typecheck
npm run build && npm start      # production server on :3000
npm test                        # after build: CSP + headers + nonce + no third-party origins
```

## 2. Sections

| Id | Component | Content |
|---|---|---|
| `top` | `Hero` | Hero with the WebGL swarm and quadcopter |
| `about` | `About` | Statement, key numbers |
| `story` | `Story` | Scroll story: the swarm re-forms into each service |
| `bento` | `Bento` | Animated bento grid |
| `services` | `Services` | Hover list with floating previews |
| `ai` | `AiAgents` | Chat demo with four personas, features, flow diagram |
| `drones` | `DroneShows` | Tiers, timeline, 3-step show planner |
| `billboards` | `Billboards` | India map of sites with week picker, formats, try-your-ad mock-up |
| `print` | `Printing3D` | STL/OBJ upload, live layer-by-layer preview, instant quote |
| `quote` | `QuoteBuilder` | Quote builder per service |
| `process` | `Process` | Process steps and FAQ |
| `contact` | `Contact` | Contact form |

Also `Loader`, `Nav`, `Menu`, curtains, cursor, `Marquee`, `Footer`, and an English/Hindi toggle, dusk/night switch, optional sound, smooth scroll and reduced-motion support.

## 3. How rendering works today, and the porting plan

React server-renders every section as static markup. After hydration, `StudioRuntime` loads `lib/vendor.ts` and `lib/studio.ts` and runs the site's original behaviour once (guarded against React Strict Mode's double effect). That module, the original site script moved verbatim, fills lists, wires tools and drives the animation by working directly on the DOM React rendered. React does not re-render those sections, so the two don't conflict.

`lib/studio.ts` is the repo's **only** file allowed `@ts-nocheck` and the only file with relaxed `no-unsanitized` lint. ROADMAP P1.5 ports it into typed components and hooks one feature per PR, starting with the forms, then the chat agent, quote builder, billboard map, 3D-print tool, menu/routing/i18n, and last the WebGL swarm and scroll story. Each ported piece deletes its code from `studio.ts`; when the file is empty it and its exceptions go.

When the conversion was made, the server-rendered page was checked element-for-element against the original HTML: 468 elements with identical tags, ids, classes, styles, form attributes, and identical text.

## 4. Data flows

| Input | Where it goes | Leaves the device? |
|---|---|---|
| Contact / drone-planner / quote forms | Rendered back as a confirmation through `esc()` | **No** (P2 adds delivery via a server route) |
| Chat input | Scripted replies; live replies only when hosted as a Claude artifact (`window.claude`) | Only in that host |
| STL/OBJ upload | Parsed in-browser (60 MB cap) | No |
| Billboard image upload | `blob:` object URL | No |
| Language / lighting choice | `localStorage` `mark-lang`, `mark-light` | No |

## 5. Dependencies

| Package | Why |
|---|---|
| `next`, `react`, `react-dom` | Framework |
| `three` 0.128.0 (r128) | Swarm, quadcopter, 3D-print preview. Held at r128 (the code targets that API); Dependabot ignores it |
| `gsap` 3.12.2, `lenis` 1.1.13 | Animation, smooth scroll |
| `@fontsource-variable/syne`, `@fontsource-variable/manrope`, `@fontsource/mukta` | Self-hosted fonts |
| dev: `typescript` 6, `@types/*`, `eslint`, `typescript-eslint`, `eslint-plugin-security`, `eslint-plugin-no-unsanitized`, `globals`, `@eslint/js` | Typecheck and security lint |

Exact versions (`save-exact`), lockfile-exact installs (`npm ci`), install scripts disabled (`ignore-scripts`). Adding a package is a governance change.

## 6. CSP and headers (shipped by the app)

Per request (`proxy.ts` + `lib/csp.ts`):

```
default-src 'none'; script-src 'self' 'nonce-<fresh>' 'strict-dynamic'; style-src 'self' 'unsafe-inline';
font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; base-uri 'none';
form-action 'self'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests
```

Static (`next.config.ts`): `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`; `X-Powered-By` removed.

Because nonces need per-request rendering, the page is dynamic: host it on Vercel or any Node server (`npm start`), not as static files.

## 7. Checks that guard this component

- `npm run typecheck`: strict TypeScript.
- `npm test`: `csp.test.mjs` (policy cannot be loosened) and `server.test.mjs` (starts the production server; checks headers, fresh nonce on every script, no third-party origins, all sections rendered).
- `npm run lint:security`: eslint-security + no-unsanitized for TS/TSX, `--no-inline-config --max-warnings=0`; bans `dangerouslySetInnerHTML` and `@ts-ignore`/`@ts-nocheck` outside `lib/studio.ts`.
- `npm audit --audit-level=high`, `npm audit signatures`.
- `scripts/check_site.py` + `tests/test_site_policy.py`: XSS taint rules over `web/` sources; `test_user_input_never_reaches_html_unescaped` is load-bearing.
- `dast-zap.yml`: ZAP baseline against staging (manual until P1).
