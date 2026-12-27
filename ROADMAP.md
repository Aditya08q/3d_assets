# ROADMAP

> Build phases for the Mark website. Each phase ships with its `SECURITY.md` §1 rows in the same PR (GOVERNANCE rule 2). Keep this file and [`SECURITY_CICD_FRAMEWORK.md`](SECURITY_CICD_FRAMEWORK.md) in sync; re-read both before any feature.

---

## Phases

| Phase | Scope | Status |
|---|---|---|
| **P0** | Repo, governance/security/AI docs, CI (tests, gitleaks, semgrep, bandit, ruff, SRI verify, guards), pre-commit, harness deny rules, SRI on CDN scripts, site policy checker | **Done (2026-12-21)** — pushed to GitHub (`Aditya08q/3d_assets`) |
| **P0.5** | Move to the framework's Node path: Vite + npm in `app/`, libraries and fonts bundled first-party, strict CSP in the build, eslint-security, npm audit + signatures, Dependabot npm | Merged (PR 1), then superseded by P0.6 |
| **P0.6** | Rebuild on Next.js (React) + TypeScript in `web/`: sections as typed components, per-request nonce CSP, security headers, strict typecheck in CI, production-server security tests | **Done (2026-12-21)** — PR into `dev` |
| **P1** | Public hosting on a Node-capable host (Vercel recommended; nonce CSP needs per-request rendering): `main` → production, `dev` → preview/staging. Headers and CSP already ship from the app. ZAP baseline green on staging; schedule `dast-zap.yml` weekly. Mobile pass (iOS Safari, Android Chrome). | Next |
| **P1.5** | Port the legacy behaviour script into typed React/TypeScript: generated markup becomes server-rendered JSX (procedural art seeded so server and client agree), behaviour becomes 18 strict modules under `web/lib/studio/`, content moves to `web/lib/content/`. No HTML strings anywhere; `@ts-nocheck` file and every lint exception removed. Done in one PR, verified against the previous build: identical DOM at boot and after 16 scripted interactions. | **Done (2026-12-22)** — PR into `feat/nextjs-ts` / `dev` |
| **P1.6** | 3D print shop: `/shop`, a rail in the 3D Printing section, and an owner-only `/admin` for the catalog. | In review |
| **P2** | Database, contact enquiries and shop orders with owner alerts, test mode, page cache for traffic ([`docs/backend.md`](docs/backend.md)). | In review |
| **P2.1** | Shop features: customer files, delivery charge, policy pages, order page and emails, WhatsApp, reviews, coupons, gift wrap, gift pages, search data, cookie-less visitor counts, and the Razorpay adapter ([`docs/backend.md`](docs/backend.md) §5). | In review |
| **P2.2** | Switch Razorpay on (needs the owner's account); drone-show form when that service opens. | Planned |
| **P3** | Own-backend live AI chat agent (replaces the artifact-only live mode): server-side key, pinned model, per-IP rate limit, daily spend cap, prompt versioned in repo, AI disclosure. | Planned |
| **P4** | Analytics that follow visitors, with consent banner; UTM conventions for the studio's campaigns. | Planned |
| **P5** | Code-split three.js (largest chunk) and lazy-load per-service tools; upgrade three.js beyond r128 with a visual regression pass. | Later |

---

## Decisions

| # | Decision | Date |
|---|---|---|
| 1 | Separate repo/folder from the marketing workspace; same governance model, adapted to a static site. Folder: `~/Desktop/mark-website`. | 2026-12-21 |
| 2 | ~~Single static file~~ superseded by #5. | 2026-12-21 |
| 3 | ~~CDN libraries with SRI~~ superseded by #5. | 2026-12-21 |
| 4 | `CLAUDE.md` / `AGENTS.md` are local-only (gitignored, blocked by hooks and CI), per the framework; the tracked AI rules live in `AI-GUIDELINES.md`. | 2026-12-21 |
| 5 | ~~Vite + plain JS~~ superseded by #6. | 2026-12-21 |
| 6 | **Next.js (React) + TypeScript** (owner's choice): App Router, sections as components, nonce CSP via proxy (per-request rendering), strict TS with the legacy behaviour quarantined in one file and ported incrementally. Libraries from the lockfile, self-hosted fonts, zero third-party origins. three.js held at r128. | 2026-12-21 |

## Open questions for the owner

- Final brand name and domain (the site currently says "Mark").
- Hosting provider for P1.
- Which email address gets order alerts.
- Business name, address, phone, WhatsApp number and complaints contact for the policy pages.
- Real delivery charge and days, and whether the draft refund rules are right.
