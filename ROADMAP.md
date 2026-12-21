# ROADMAP

> Build phases for the Mark website. Each phase ships with its `SECURITY.md` §1 rows in the same PR (GOVERNANCE rule 2). Keep this file and [`SECURITY_CICD_FRAMEWORK.md`](SECURITY_CICD_FRAMEWORK.md) in sync; re-read both before any feature.

---

## Phases

| Phase | Scope | Status |
|---|---|---|
| **P0** | Repo, governance/security/AI docs, CI (tests, gitleaks, semgrep, bandit, ruff, SRI verify, guards), pre-commit, harness deny rules, SRI on CDN scripts, site policy checker | **Done (2026-12-21)** — pushed to GitHub (`Aditya08q/3d_assets`) |
| **P0.5** | Move to the framework's Node path: Vite + npm in `app/`, libraries and fonts bundled first-party, strict CSP in the build, eslint-security, npm audit + signatures, Dependabot npm | **Done (2026-12-21)** — PR into `dev` |
| **P1** | Public hosting on a static host (e.g. Cloudflare Pages / Netlify / Vercel): `main` → production, `dev` → staging. Security headers per `docs/site.md` §5 (CSP already in the build). ZAP baseline green on staging; schedule `dast-zap.yml` weekly. Mobile pass (iOS Safari, Android Chrome). | Next |
| **P1.5** | Refactor `app/src/site.js` HTML rendering onto an escaping `html` tagged template (interpolations escaped by default, explicit `raw()` for trusted fragments), then drop the file-scoped `no-unsanitized` exception in `eslint.security.config.mjs`. Optionally convert to TypeScript at the same time. | Planned |
| **P2** | Lead delivery: contact + drone-show forms post to a server-side function (host's functions or a form service). Validation, rate limit, bot check, privacy notice + consent, retention policy. | Planned |
| **P3** | Own-backend live AI chat agent (replaces the artifact-only live mode): server-side key, pinned model, per-IP rate limit, daily spend cap, prompt versioned in repo, AI disclosure. | Planned |
| **P4** | Analytics with consent banner; UTM conventions for the studio's campaigns. | Planned |
| **P5** | Code-split three.js (largest chunk) and lazy-load per-service tools; upgrade three.js beyond r128 with a visual regression pass. | Later |

---

## Decisions

| # | Decision | Date |
|---|---|---|
| 1 | Separate repo/folder from the marketing workspace; same governance model, adapted to a static site. Folder: `~/Desktop/mark-website`. | 2026-12-21 |
| 2 | ~~Single static file~~ superseded by #5. | 2026-12-21 |
| 3 | ~~CDN libraries with SRI~~ superseded by #5. | 2026-12-21 |
| 4 | `CLAUDE.md` / `AGENTS.md` are local-only (gitignored, blocked by hooks and CI), per the framework; the tracked AI rules live in `AI-GUIDELINES.md`. | 2026-12-21 |
| 5 | Node path of the framework: Vite + npm, libraries from the lockfile, self-hosted fonts, zero third-party origins, CSP `script-src 'self'`. Plain JS kept (behaviour moved verbatim); TypeScript deferred to P1.5 so the move is a no-behaviour-change PR. three.js held at r128. | 2026-12-21 |

## Open questions for the owner

- Final brand name and domain (the site currently says "Mark").
- Hosting provider for P1.
- Where leads should land in P2 (email inbox, CRM, sheet).
