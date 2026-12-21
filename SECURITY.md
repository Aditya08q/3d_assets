# SECURITY

> Secure by design — not by feature flag. Read [`GOVERNANCE.md`](GOVERNANCE.md) first.

This is the binding security policy for the Mark website. It applies to humans, AI assistants, CI, hosting, and any third-party service the site talks to.

---

## 1. Threat model (in one page)

The site is a Vite-built static site in `app/`: one page, its CSS and JS bundled to our own origin, libraries (three.js, GSAP, Lenis) and fonts from locked npm packages, and several client-side interactive tools. The built page loads nothing from any other origin. There is **no backend today**: the contact, drone-show and quote forms show a confirmation and send nothing. The realistic attackers and failure modes:

| Threat | Surface | Worst case |
|---|---|---|
| Credential leak via commit | `.env`, `secrets/`, `*.key`, `*.pem`, `credentials.json` | Hosting, DNS or model-provider account compromised |
| Secret shipped to the browser | Anything in `app/` that is bundled into `dist/` (public on deploy) | A model API key or form webhook is scraped from page source and abused at the owner's cost |
| DOM XSS through the site's own tools | Contact/drone forms, billboard headline, chat input, 3D-model file names, LLM replies → `innerHTML` | Script runs in visitors' browsers under the brand's origin |
| npm supply-chain compromise | `app/package-lock.json` (three, gsap, lenis, fontsource, vite, eslint and their transitive deps) | Malicious package code runs at install, build time, or in visitors' browsers |
| Third-party tracking / leakage | Future analytics, embeds, or a re-introduced CDN/font host | Visitor IPs and referrers disclosed without disclosure or consent |
| Lead PII exposure | Form submissions once a backend exists, analytics exports | DPDP Act / GDPR breach, brand trust loss |
| Prompt injection against the live AI agent | Visitor text sent to the model in the chat demo | Agent goes off-brand, makes commitments (prices, dates) the studio never made, or leaks its system prompt |
| Model-cost abuse | Future chat proxy endpoint | Scripted traffic burns the model budget |
| Toxic / misleading AI output | Chat replies, AI-drafted site copy | Brand damage; misleading claims about prices, DGCA permissions, timelines |
| Hostile uploads | STL/OBJ quote tool, billboard image upload | Browser hang/crash from oversized or malformed files |
| Collaborator footgun | `.gitignore` edit, settings override, force-push, loosening a check | Re-exposes credentials or disables a gate |
| Clickjacking / header gaps on the host | Deployed site without security headers | Site framed by a phishing page; MIME sniffing; mixed content |

### Mitigations in place (P0)

- **No secrets anywhere in the site.** `scripts/check_site.py` rule R7 fails the build on model-key patterns or an `x-api-key` header in client code; gitleaks scans tree + full history in CI and staged changes locally (fail-closed). `.env.example` carries names only.
- **Escape-by-default for every HTML sink.** Every place untrusted data is rendered (`dname`, `cname`, `csvc`, billboard headline, 3D model name, chat messages, quick-reply chips) goes through the `esc()` helper, which escapes `& < > " '`. LLM replies are written with `textContent`, never HTML. `check_site.py` R4/R5/R6 enforce this statically, and the load-bearing test `test_user_input_never_reaches_html_unescaped` proves both that the real site passes and that the checker still catches each taint source (form values, file names, drag-drop data, storage, URL data, LLM text).
- **No dynamic code.** R3 forbids `eval`, `new Function`, `document.write`, string-form timers and `javascript:` URLs.
- **Locked, bundled, first-party code.** Libraries come from npm at exact versions recorded in `app/package-lock.json` (every entry `https://registry.npmjs.org/` + `sha512` integrity, asserted by `app/tests/build.test.js`). CI installs with `npm ci`; `app/.npmrc` sets `ignore-scripts=true`, so no dependency install script ever runs. `npm audit --audit-level=high` and `npm audit signatures` (registry signatures + provenance) run on every PR and weekly; Dependabot proposes grouped patch/minor bumps with a 7-day cooldown. Fonts are self-hosted from `@fontsource`. R1/R2 reject any external script or stylesheet in the source.
- **Strict Content-Security-Policy in the build.** `vite.config.js` injects `script-src 'self'` (no inline, no eval, no third-party), `default-src 'none'`, `object-src 'none'`, `base-uri 'none'`, `font-src 'self'`, `img-src 'self' data: blob:`. An injected `<script>` cannot run even if an `esc()` were missed. `app/tests/build.test.js` fails CI if the CSP is missing or loosened, if the built HTML contains an inline script, or if it references another origin. `style-src` keeps `'unsafe-inline'` for data-driven `style=""` attributes (styles cannot execute code). Header-only directives (`frame-ancestors`, HSTS) must come from the host (`docs/site.md` §5).
- **ESLint security rules.** `eslint-plugin-security` + `eslint-plugin-no-unsanitized` run with `--no-inline-config --max-warnings=0`. One reviewed exception: the legacy `src/site.js` renders ~45 templates from author-written constants, so the two `no-unsanitized` rules and `detect-non-literal-regexp` are off for that file only; `check_site.py`'s taint rules remain its XSS gate. `detect-object-injection` is off (false positives on array indexing). Removal plan: ROADMAP P1.5.
- **Referrer minimization.** `<meta name="referrer" content="strict-origin-when-cross-origin">`.
- **Bounded uploads, local only.** The 3D-print quote parses STL/OBJ in the browser with a 60 MB cap and a try/catch fallback; the billboard tool accepts only `image/*` via an object URL. Neither file leaves the visitor's device.
- **Forms send nothing.** All three forms say so on screen. Turning one on is a governance change (§3 of GOVERNANCE) that must land with its threat rows below.
- **Local storage holds preferences only** (`mark-lang`, `mark-light`), never personal data.
- **Live chat runs only inside a host that grants it.** The chat demo calls a model only through `window.claude` when the page is hosted as a Claude artifact; standalone, it falls back to scripted answers. No key or endpoint exists in the page.

### Required before each future surface ships

| Phase | Surface | Must land in the same PR |
|---|---|---|
| P1 | Public hosting | Security headers (CSP, HSTS, `X-Content-Type-Options`, `frame-ancestors 'none'`, `Referrer-Policy`, `Permissions-Policy`) per [`docs/site.md`](docs/site.md) §5; ZAP baseline green against staging |
| P2 | Lead-form delivery | Server-side handler; schema + length validation; rate limit + bot check; secrets server-side only; no PII in logs; privacy notice + consent text; retention policy |
| P3 | Live AI chat (own backend) | Model key server-side only; system prompt in repo, versioned and model-pinned; visitor text passed as delimited data; output length cap; per-IP rate limit and daily spend cap; no PII stored; "AI-generated" disclosure in the UI |
| P4 | Analytics / pixels | Consent banner before any tracking; origin added to CSP and the R1/R2 allow-lists via governance |

If a change does not have a clear story for at least the rows it touches, it does not ship.

---

## 2. Hard rules

### 2.1 Credentials
- Real secrets **never** enter the repo or the site. Use `.env` locally; reference variable names only in committed code.
- `.gitignore` must continue to exclude `.env`, `.env.*` (except `.env.example`), `*.key`, `*.pem`, `secrets/`, `credentials.json`. `gitignore-guard` CI enforces it.
- A commit that adds any of those paths is blocked by pre-commit and by `forbidden-files-guard` CI, and must be rejected in review.

### 2.2 AI access to secrets — denied at the harness
Claude Code (and any other AI assistant run here) is blocked from reading credential files via [`.claude/settings.json`](.claude/settings.json):

- `Read` is denied for `.env`, `.env.*`, `secrets/**`, `credentials.json`, `*.key`, `*.pem`.
- `Bash` commands that would `cat`, `head`, `tail`, `less`, `grep`, `awk`, `sed`, `xxd`, `source` or copy those files, and `printenv`/`env`, are denied.
- AI cannot edit `.gitignore` or its own `.claude/settings.json`, and cannot `git push` or commit with `--no-verify`.

This is enforced by the harness — the AI cannot opt out. A path that bypasses it is a security bug: fix the deny list and update this section.

### 2.3 PII handling
- Email addresses, phone numbers, names, and any other PII never appear in committed files. Use placeholders (`user@example.com`) in copy, tests and screenshots.
- Real lead data lives only in the CRM/inbox it is delivered to. Exports for analysis go to the gitignored `scratch/` folder.
- Visitor input is never logged, stored in `localStorage`, or sent to a third party except the one destination a form names on screen.

### 2.4 SAST / DAST / MAST policy
- **SAST**: site HTML/JS must be free of injection sinks with untrusted input (`innerHTML`/`outerHTML`/`insertAdjacentHTML` without `esc()`, `eval`, `Function()`, `document.write`). Enforced by `scripts/check_site.py` in CI and pre-commit, eslint-security (`npm run lint:security`), semgrep (`p/owasp-top-ten`, `p/javascript`, `p/secrets`), and bandit/ruff over the Python tooling.
- **SCA / supply chain**: `npm ci` from the committed lockfile with install scripts disabled; `npm audit` + `npm audit signatures` on every PR and weekly; Dependabot (npm + Actions, grouped, majors deferred, 7-day cooldown); every GitHub Action pinned to a full commit SHA (semgrep fails the build on a mutable tag). A new dependency needs a stated reason in its PR.
- **Secrets**: gitleaks (tree + full history) in CI; fail-closed gitleaks pre-commit locally.
- **DAST**: OWASP ZAP baseline (`dast-zap.yml`) against staging before the site goes public, and after any change to forms or scripts. Test for XSS, open redirect and clickjacking.
- **MAST**: the site's main audience is mobile. Run the same DAST checks with a mobile user agent, and test the forms and uploads on iOS Safari and Android Chrome before release.
- A red check blocks merge — fix the code, don't weaken the check. Justified false positives are suppressed narrowly (`# nosec <ID>`, `// nosemgrep`, `.gitleaks.toml`) with a comment, never blanket-disabled.

### 2.5 AI output safety
See [`AI-GUIDELINES.md`](AI-GUIDELINES.md). Summary:
- No PII in prompts.
- No instructions that ask AI to evade safety filters.
- AI-written site copy and code are reviewed by a human before they deploy.
- The on-site agent never quotes binding prices or dates; the studio's team confirms them.

---

## 3. Incident response (lightweight)

If a secret is suspected leaked:
1. **Rotate immediately** at the provider — do not wait to confirm.
2. Audit `git log -p` for the file across all history; if present, rewrite history (`git filter-repo`) and force-push to the private repo.
3. If the secret was ever in `app/` and deployed, assume it was scraped; check provider usage for abuse.
4. Notify the owner.
5. Add a row to the [change log in GOVERNANCE.md](GOVERNANCE.md#5-change-log).

If an XSS or defacement is reported against the live site: roll back to the last good `main` deploy, fix on a `hotfix/*` branch (GOVERNANCE §6), add a regression case to `tests/test_site_policy.py`, and log it.

---

## 4. Reporting

Send security concerns to the owner directly, out of band — not in a public issue.
