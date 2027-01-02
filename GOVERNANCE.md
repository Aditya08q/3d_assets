# GOVERNANCE

> **Status:** Living document. Update in the **same commit** as any structural change.
> **Owner:** Aditya (`@Aditya08q`, sole approver — see [`.github/CODEOWNERS`](.github/CODEOWNERS)).
> **Project:** the public website for **Mark**, a studio offering AI agents, drone light shows, outdoor billboard advertising and 3D printing.

This is the single source of truth for how this repository is organized, how change happens, and what cannot be compromised. It mirrors the governance model of the owner's marketing workspace, adapted to a static website.

---

## 1. Non-negotiable rules

These are hard constraints. Any PR that violates them must be rejected.

1. **AI security is non-negotiable.** No PII leakage, data loss, data/model poisoning, toxic output, or jailbreak-assist — on the site or in how it is built.
2. **Secure by design.** Security is a property of the system, not a feature toggle. Threat-model before code: a new surface lands with its [`SECURITY.md`](SECURITY.md) §1 row in the same PR.
3. **No SAST / DAST / MAST vulnerabilities.** Static checks must pass before merge; dynamic (ZAP) checks must pass before a deploy goes public; mobile browsers are tested like desktop ones.
4. **One MD per major component.** Kept under [`docs/`](docs/). No doc explosion.
5. **This file is the centralized governance MD.** Update on every major change.
6. **The owner-only charter is not in this repo** and never will be.
7. **CODEOWNERS protects sensitive paths.** See [`.github/CODEOWNERS`](.github/CODEOWNERS).
8. **No AI access to credentials.** `.env*`, `secrets/`, `credentials.json`, `*.key`, `*.pem` are denied at the harness level — see [`.claude/settings.json`](.claude/settings.json) and [`SECURITY.md`](SECURITY.md).
9. **Branch-per-feature; promote `dev` → `main`.** No direct commits to `main`. No direct commits to `dev`. See §6.
10. **No secret ever ships to the browser.** Everything `web/` sends to the browser is public the moment it deploys. Model keys, webhook URLs and form endpoints that need a secret live behind a server-side function, never in HTML/JS.
11. **Leads are personal data.** Names, emails and phone numbers collected by site forms are never committed, logged in plain text, or pasted into an AI prompt.

Full reasoning: [`SECURITY.md`](SECURITY.md) and [`AI-GUIDELINES.md`](AI-GUIDELINES.md). DevSecOps blueprint: [`SECURITY_CICD_FRAMEWORK.md`](SECURITY_CICD_FRAMEWORK.md).

---

## 2. Repo map

```
.
├── GOVERNANCE.md               ← you are here
├── SECURITY.md                 ← threat model + hard rules for the site
├── AI-GUIDELINES.md            ← rules for AI use (building the site + the on-site AI agent)
├── SECURITY_CICD_FRAMEWORK.md  ← reference DevSecOps blueprint this repo implements
├── CONTRIBUTING.md             ← fork → branch → PR into dev, local checks
├── ROADMAP.md                  ← phases P0–P4 and decisions
├── README.md                   ← short overview + owner action items
├── .env.example                ← env var NAMES only (reserved for future server functions)
├── .gitleaks.toml              ← secret-scan config (default rules + placeholders)
├── .pre-commit-config.yaml     ← fail-closed local hooks
├── pyproject.toml              ← ruff config for the Python tooling
├── .claude/
│   └── settings.json           ← harness deny rules (no AI read of secrets)
├── .github/
│   ├── CODEOWNERS
│   ├── pull_request_template.md
│   ├── dependabot.yml          ← GitHub Actions updates, grouped, into dev
│   └── workflows/
│       ├── ci.yml              ← Python policy tests + load-bearing XSS guard; Node build + built-site tests
│       ├── security.yml        ← gitleaks, semgrep, bandit, ruff, eslint-security, npm audit + signatures
│       ├── forbidden-files-guard.yml
│       ├── gitignore-guard.yml
│       └── dast-zap.yml        ← ZAP baseline vs staging (manual until P1)
├── docs/
│   ├── site.md                 ← the website component: structure, features, deploy headers
│   ├── shop.md                 ← the 3D print shop and its admin panel
│   └── backend.md              ← database, orders, alerts, test mode, traffic
├── scripts/
│   ├── check_site.py           ← site SAST policy (no external origins, XSS taint, eval, client-side keys)
│   ├── gitleaks-precommit.sh
│   └── check-forbidden-files.sh
├── tests/
│   └── test_site_policy.py     ← security-invariant tests (stdlib unittest)
└── web/                        ← the website: Next.js (App Router) + React + TypeScript
    ├── app/
    │   ├── (site)/             ← main site: layout.tsx (fonts, <html>), page.tsx (composes sections), globals.css
    │   ├── (shop)/             ← /shop and /admin, with their own layout and CSS
    │   ├── api/                ← admin endpoints and the public product list
    │   └── media/              ← pictures and models uploaded in the admin panel
    ├── components/
    │   ├── sections/           ← one TSX component per page section (Hero, AiAgents, DroneShows, …)
    │   ├── art/                ← procedural SVG (service art, skyline, street, crowd, India map), seeded
    │   └── StudioRuntime.tsx   ← client component that starts the behaviour modules after hydration
    ├── lib/
    │   ├── csp.ts              ← Content-Security-Policy builder (per-request nonce)
    │   ├── content/            ← typed site content (bots, tiers, sites, materials, quote rules, Hindi)
    │   └── studio/             ← typed behaviour modules (3D hero, chat, planners, map, printer, i18n, …)
    ├── proxy.ts                ← per-request CSP nonce
    ├── instrumentation.ts      ← hourly clean-up of old enquiries, files and limits
    ├── next.config.ts          ← security headers
    ├── tests/                  ← CSP unit tests + production-server security tests
    ├── eslint.security.config.mjs
    ├── tsconfig.json           ← strict
    ├── package.json / package-lock.json
    └── .npmrc                  ← ignore-scripts, save-exact, min-release-age
```

---

## 3. Change protocol

Any change of the following kinds is **major** and requires updating this file in the same commit:

- A new page, component, or server-side function is added (e.g., a lead-form handler, the live chat proxy).
- A new third-party origin is loaded by the site (script, style, font, image, iframe, analytics pixel).
- Security posture changes (new deny rule, new gitignore entry, new CODEOWNERS line, new or relaxed CI check, CSP change).
- A new data flow touches personal data (a form starts sending somewhere, analytics added, cookies set).
- A non-negotiable rule is amended (rare — requires owner sign-off in the commit).

The PR description must include a "Governance touched?" line answering **yes** or **no/why-not**.

---

## 4. Doc index — what to read for what

| You want to … | Read this |
|---|---|
| Onboard a collaborator | This file → `SECURITY.md` → `AI-GUIDELINES.md` → `CONTRIBUTING.md` |
| Understand or change the website | [`docs/site.md`](docs/site.md) |
| Run the shop, or change its catalog or admin panel | [`docs/shop.md`](docs/shop.md) |
| Set up the database, orders or alerts, or go live | [`docs/backend.md`](docs/backend.md) |
| See what's being built next | [`ROADMAP.md`](ROADMAP.md) |
| Set up CI / branch protection / hooks | [`SECURITY_CICD_FRAMEWORK.md`](SECURITY_CICD_FRAMEWORK.md) + README owner actions |
| Run the security checks locally | [`CONTRIBUTING.md`](CONTRIBUTING.md) §4 |

---

## 5. Change log

| Date | Change | PR / commit |
|---|---|---|
| 2026-12-21 | **Initial governance + security scaffold.** Repo created on the owner's Desktop as `mark-website` with the single-file site under `site/`. Adopts the owner's marketing-workspace governance, security and AI-guidelines model adapted to a static site, plus `SECURITY_CICD_FRAMEWORK.md`. Security posture: (1) all four CDN scripts (three.js r128, GSAP 3.12.2 + ScrollTrigger, Lenis 1.1.13) pinned with **SRI sha384 + crossorigin + no-referrer**; `meta referrer` set to `strict-origin-when-cross-origin`; (2) `scripts/check_site.py` encodes the site SAST policy (CDN allow-list + SRI, no `eval`/`new Function`/`document.write`, untrusted values reach HTML sinks only through `esc()`, no model keys client-side) with a load-bearing CI test `test_user_input_never_reaches_html_unescaped`; (3) `scripts/verify_sri.py` re-hashes CDN scripts on every PR and weekly; (4) CI: `ci.yml`, `security.yml` (gitleaks history, semgrep, bandit, ruff, SRI verify), `forbidden-files-guard.yml`, `gitignore-guard.yml`, manual `dast-zap.yml`; **every** action (first- and third-party) pinned to a full commit SHA; Dependabot (Actions only) groups updates into `dev` with a 7-day cooldown; (5) `.claude/settings.json` denies AI reads of credential files and AI edits of `.gitignore`/its own settings; (6) fail-closed pre-commit (gitleaks, forbidden files, site policy). Zero runtime dependencies. | this commit |
| 2026-12-21 | **Move the site onto the framework's Node path** (`feat/node-vite-app`). The single HTML file becomes a Vite project in `app/`: markup in `index.html`, CSS and JS split into `src/`, behaviour moved verbatim. Libraries (three 0.128.0 = r128, gsap 3.12.2, lenis 1.1.13) now come from locked npm packages and fonts are self-hosted (`@fontsource`), so the built page loads **nothing** from another origin; Google Fonts and both CDNs are gone (`site/` and `scripts/verify_sri.py` removed; R1/R2 allow-lists emptied). Build injects a strict CSP (`script-src 'self'`, no inline/eval). New gates: `ci.yml` node job (`npm ci` → build → `node --test` built-site invariants), `security.yml` eslint-security (`--no-inline-config`, one documented file-scoped exception for legacy `site.js`) and npm audit + signature verification; Dependabot gains npm (three held at r128); `.npmrc` `ignore-scripts=true`; CODEOWNERS covers app config + lockfile. **Owner follow-up (AI harness-denied on `.gitignore`):** add `dist/` to `.gitignore`. | PR 1 (`da8b0ac`) |
| 2026-12-21 | **Rebuild on Next.js (React) + TypeScript** (`feat/nextjs-ts`, supersedes `feat/node-vite-app`; owner decision). The site is now a Next.js 16 App Router app in `web/`: every page section is a typed React component (`components/sections/*.tsx`, 27 components, generated from the original markup and verified element-for-element: 468 elements, identical attributes and text), composed in `app/page.tsx`; the behaviour runs from a client component after hydration. Strict TypeScript everywhere **except** `lib/studio.ts`, the original behaviour script moved verbatim, which carries the repo's only `@ts-nocheck` and is the P1.5 porting target. Security: per-request **nonce CSP** via `proxy.ts` (`script-src 'self' 'nonce-…' 'strict-dynamic'`, `default-src 'none'`, `frame-ancestors 'none'`, no eval in production); HSTS, nosniff, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy, COOP via `next.config.ts`; `X-Powered-By` off. eslint-security now parses TS/TSX and also bans `dangerouslySetInnerHTML` and `@ts-ignore`/`@ts-nocheck` (one file-scoped exception). CI node job: `npm ci` → typecheck → build → tests that start the production server and assert headers, a fresh nonce on every script, and no third-party origins. `check_site.py` scans `web/` and rejects `dangerouslySetInnerHTML`. Vite `app/` removed. Hosting is now a Node server (or Vercel) because nonces need per-request rendering. **Owner follow-up:** add `.next/` and `next-env.d.ts` to `.gitignore`. | PR into `dev` |
| 2026-12-22 | **Finish the React + TypeScript conversion** (`feat/react-port`, ROADMAP P1.5; owner request). The legacy `lib/studio.ts` (`@ts-nocheck`, verbatim original script) and `lib/vendor.ts` (window globals) are deleted. Generated markup (service lists, bento, tiers, map pins, menus, forms' options, procedural SVG art) is now server-rendered JSX; art uses a seeded generator so server and browser output match. Behaviour lives in 18 strict modules under `web/lib/studio/` importing three/gsap/lenis directly; content in `web/lib/content/`. Security: the repo now writes **no HTML strings**: eslint bans `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`createContextualFragment`/`document.write` and the file-scoped legacy exception is removed; `check_site.py` gains R8 (no HTML sinks in TypeScript) with tests; `server.test.mjs` fails on any `@ts-nocheck`/`@ts-ignore` or HTML sink. Verified against the previous build with a scripted browser run (fixed clock and random seed, reduced and full motion): identical DOM at boot and after each of 16 interactions (chat, drone planner, billboard planner/map/ad preview, 3D-print materials/upload/bad file, quote builder, contact, Hindi toggle, menu, dusk). **Owner follow-up (unchanged):** add `.next/`, `next-env.d.ts`, `*.tsbuildinfo` to `.gitignore`. | PR into `feat/nextjs-ts` |
| 2026-12-27 | **AI agent demo and 3D print order form** (`feat/agent-print-ux`, owner request; entry added late, with the upload and clean-up fixes below). New component `PrintConfigurator.tsx` (six-step print order) and behaviour modules `lib/studio/brief.ts` and `printViewer.ts`; the chat keeps one conversation per agent. New free-text fields and a PIN code stay in the page's memory and are sent nowhere. The same PR brought the React and TypeScript conversion (`feat/react-port`) into `dev`. No new dependency or outside origin. | PR 4 into `dev` |
| 2026-12-27 | **Coming-soon lock and wider nav bar** (`feat/coming-soon-lock`, owner request; entry added late, with the upload and clean-up fixes below). New component `ComingSoon.tsx`: the drone and billboard pages keep their headline and the rest is locked (`inert`). Which services are locked is set in `lib/content/services.ts`. No new data flow, dependency or outside origin. | PR 5 into `dev` |
| 2026-12-27 | **3D print shop and admin panel** (`feat/print-shop-admin`, owner request). New pages `/shop`, `/shop/<id>` and `/admin`, a shop rail in the 3D Printing section, and the repo's first server-side endpoints (`/api/admin/*`, `/api/shop/products`, `/media/<file>`). `app/` is split into two root layouts. The catalog is a validated JSON document behind `lib/shop/server/store.ts`. New data flow: one owner sign-in cookie; no customer data is stored on the server. New dependency: `clipper-lib` 6.4.2 (2D outline maths for the parametric models, no dependencies of its own). One narrow eslint exception (`detect-non-literal-fs-filename`, `store.ts` only), explained in the config. Threat rows added to SECURITY §1. **Owner follow-up:** set the admin password, pick a host with a permanent disk or a database, and add the three variable names in `docs/shop.md` §1 to `.env.example`. | PR into `feat/coming-soon-lock` |
| 2026-12-27 | **Production backend** (`feat/production-backend`, owner request). Postgres replaces the file store (`DATABASE_URL`; schema steps in `web/db/schema.ts`, `npm run db:setup`). New data flow with personal data: contact enquiries and shop orders are saved through `/api/orders` and read in `/admin/orders`; new `/privacy` page, 12-month retention for enquiries. New outbound call from the server only: Resend, for owner alerts without customer details. **Test mode** (built-in database, printed alerts, dummy payment) that cannot run against a remote database. `npm start` now runs `web/server.mjs`, which keeps finished public pages and stamps a fresh CSP nonce on each response. New dependency: `pg` 8.23.1 (Postgres driver); development only: `@electric-sql/pglite` 0.6.3 (stand-in database), `@types/pg`. The eslint file-path exception for `store.ts` is removed. Threat rows added to SECURITY §1. **Owner follow-up:** add the names in `docs/backend.md` §2 to `.env.example`. | PR into `feat/print-shop-admin` |
| 2026-12-27 | **Shop features** (`feat/shop-features`, owner request). Customer photo and 3D-file uploads, delivery charge, policy pages, customer order page, tracking and emails, WhatsApp links, reviews, coupons, gift wrap, gift pages, product data for search engines, visitor counts, and a Razorpay adapter that is off until the owner sets keys. New data flows with personal data: customer files in the database (deleted on a schedule), emails to customers through Resend, reviews with the name the customer types. New outbound call from the server only: Razorpay (no personal details). Visitor counts store no identifiers and set no cookies, so no consent banner; P4 still covers anything that follows people. The browser still loads nothing from another origin; WhatsApp and Razorpay are links the visitor opens. New schema step: run `npm run db:setup`. No new dependencies. Threat rows added to SECURITY §1. **Owner follow-up:** fill in Shop details, confirm the draft policies, open a Razorpay account, and add the variable names in `docs/backend.md` §2 to `.env.example`. | PR into `dev` |
| 2026-12-27 | **Upload space and clean-up fixes** (`feat/shop-features`, owner decision after the governance check). (1) One visitor can store 60 MB of files a day; before, one could use up the space and stop everyone's uploads for two days. For every per-visitor limit, an IPv6 network (/64) now counts as one visitor. (2) New server file `web/instrumentation.ts` runs the clean-up when the server starts and every hour; before, it ran only when owner alert emails were set up, so old enquiries could be kept past the 12 months `/privacy` promises. Tests for both. No new dependency, schema step or setting. | PR 8 into `dev` |
| 2026-12-30 | **22 more ready-made products** (`feat/ready-made-35`, owner request). Content only: `web/lib/shop/seed.json` goes from 62 to 84 products (36 were prepared, the owner removed 14), each with a photo (our own render), a light 3D file, the designer's credit and a licence that allows selling prints (CC BY 4.0, MIT or CC0). MIT texts are in `web/public/shop-assets/LICENSES.txt`. The hanging pot ring is added hidden until it is tested. Prices are samples. No new code, dependency, setting or data flow. | PR into `dev` |
| 2027-01-02 | **Public test site** (`feat/render-test-site`, owner request: Render's free plan). New `render.yaml` and a setting, `MARK_TEST_SITE=on`, that keeps test mode when the database is on another computer. Before, test mode always switched off there, so a public test site would have taken real-looking orders. `MARK_TEST_MODE` still cannot do this. The label on a test site also asks visitors not to enter real details. SECURITY §1 updated. New outside services: Render (host) and Supabase (database), test data only. No new dependency or schema step. **Owner follow-up:** create both accounts and enter the three secrets in Render; run the ZAP scan against the test site. | PR into `dev` |

---

## 6. Git workflow

Every major feature is developed on its own branch off `dev`, merged into `dev`, and only promoted to `main` once validated.

```
main      ← release-ready; what is deployed. Direct pushes forbidden (branch protection enforces).
 ↑  (merge with --no-ff)
dev       ← integration. All features land here first. Direct pushes forbidden.
 ↑  (merge with --no-ff)
feat/*    ← one branch per feature. Off dev, back to dev.
fix/*     ← bug fixes.
chore/*   ← non-feature work (docs, deps, CI, config).
```

### Hard rules

- **No direct commits to `main`.** Ever.
- **No direct commits to `dev`.** Use a feature/fix/chore branch.
- **Use `--no-ff` merges** so the branch history is preserved in the log.
- **Branch protection on `main` and `dev`** must require Code Owner review and the `ci` / `security` / `forbidden-files-guard` checks (GitHub → Settings → Branches). See README "Owner action items".
- **Branches are short-lived** — merge or delete within a week.
- The initial scaffold commit predates the branches and is the only exception.

### What counts as "major" — i.e. requires a branch

- A new page, section, interactive tool, or server-side function.
- A new third-party origin, a new npm dependency, a major-version bump, or a security policy change.
- Anything touching `GOVERNANCE.md`, `SECURITY.md`, `AI-GUIDELINES.md`, `.github/`, `.claude/`, `scripts/`, `tests/`.

### What MAY skip the feature branch (still cannot skip `dev`)

- Single-line typo fixes in copy or non-security docs.
- Price or text updates that change no markup structure or script.

These may go directly to `dev` via a short-lived branch, but **never directly to `main`**.

### Standard flow

```bash
git checkout dev && git pull
git checkout -b feat/<short-slug>
# ... commit work on the branch ...
git push -u origin feat/<short-slug>
# open a PR into dev; merge after review + green checks
# release: PR dev → main
```

### Hotfix exception

A production-impacting bug (e.g., an XSS report against the live site) may branch from `main` as `hotfix/<slug>`, merge to `main` AND back to `dev` in the same session. The change log entry must call out the hotfix.
