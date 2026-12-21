# ROADMAP

> Build phases for the Mark website. Each phase ships with its `SECURITY.md` §1 rows in the same PR (GOVERNANCE rule 2). Keep this file and [`SECURITY_CICD_FRAMEWORK.md`](SECURITY_CICD_FRAMEWORK.md) in sync; re-read both before any feature.

---

## Phases

| Phase | Scope | Status |
|---|---|---|
| **P0** | Repo, governance/security/AI docs, CI (tests, gitleaks, semgrep, bandit, ruff, SRI verify, guards), pre-commit, harness deny rules, SRI on CDN scripts, site policy checker | **Done (2026-12-21)** — pushed to GitHub (`Aditya08q/3d_assets`) |
| **P1** | Public hosting on a static host (e.g. Cloudflare Pages / Netlify / Vercel): `main` → production, `dev` → staging. Security headers + CSP per `docs/site.md` §5. ZAP baseline green on staging; schedule `dast-zap.yml` weekly. Mobile pass (iOS Safari, Android Chrome). | Next |
| **P2** | Lead delivery: contact + drone-show forms post to a server-side function (host's functions or a form service). Validation, rate limit, bot check, privacy notice + consent, retention policy. | Planned |
| **P3** | Own-backend live AI chat agent (replaces the artifact-only live mode): server-side key, pinned model, per-IP rate limit, daily spend cap, prompt versioned in repo, AI disclosure. | Planned |
| **P4** | Analytics with consent banner; UTM conventions for the studio's campaigns. | Planned |
| **P5** | Self-host fonts and vendor the CDN libraries (removes third-party origins, lets CSP drop to `'self'`). Consider splitting `index.html` into HTML/CSS/JS files with hashed inline-script CSP. | Later |

---

## Decisions

| # | Decision | Date |
|---|---|---|
| 1 | Separate repo/folder from the marketing workspace; same governance model, adapted to a static site. Folder: `~/Desktop/mark-website`. | 2026-12-21 |
| 2 | Keep the site a single static file for now; zero runtime dependencies; Python stdlib for tooling. | 2026-12-21 |
| 3 | CDN libraries stay (pinned + SRI) until P5; Google Fonts allowed as stylesheet-only host. | 2026-12-21 |
| 4 | `CLAUDE.md` / `AGENTS.md` are local-only (gitignored, blocked by hooks and CI), per the framework; the tracked AI rules live in `AI-GUIDELINES.md`. | 2026-12-21 |

## Open questions for the owner

- Final brand name and domain (the site currently says "Mark").
- Hosting provider for P1.
- Where leads should land in P2 (email inbox, CRM, sheet).
