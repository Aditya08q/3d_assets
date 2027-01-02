# SECURITY

> Secure by design — not by feature flag. Read [`GOVERNANCE.md`](GOVERNANCE.md) first.

This is the binding security policy for the Mark website. It applies to humans, AI assistants, CI, hosting, and any third-party service the site talks to.

---

## 1. Threat model (in one page)

The site is a Next.js (React + TypeScript) app in `web/`, server-rendered per request so every response gets a fresh CSP nonce. Libraries (three.js, GSAP, Lenis) and fonts come from locked npm packages and are served from our own origin, and the page has several client-side interactive tools. The built page loads nothing from any other origin. The backend is the 3D print shop's catalog, its owner-only admin panel ([`docs/shop.md`](docs/shop.md)), and the orders and enquiries visitors send ([`docs/backend.md`](docs/backend.md)). The drone-show and quote forms send nothing. The realistic attackers and failure modes:

| Threat | Surface | Worst case |
|---|---|---|
| Credential leak via commit | `.env`, `secrets/`, `*.key`, `*.pem`, `credentials.json` | Hosting, DNS or model-provider account compromised |
| Secret shipped to the browser | Anything `web/` sends to the browser (client components, `lib/` modules they import) | A model API key or form webhook is scraped from page source and abused at the owner's cost |
| DOM XSS through the site's own tools | Contact/drone forms, billboard headline, chat input, 3D-model file names, LLM replies → `innerHTML` | Script runs in visitors' browsers under the brand's origin |
| npm supply-chain compromise | `web/package-lock.json` (next, react, three, gsap, lenis, fontsource, typescript, eslint and their transitive deps) | Malicious package code runs at install, build time, or in visitors' browsers |
| Third-party tracking / leakage | Future analytics, embeds, or a re-introduced CDN/font host | Visitor IPs and referrers disclosed without disclosure or consent |
| Lead PII exposure | `mark.orders` in the database, `/admin/orders`, logs, alert emails, analytics exports | DPDP Act / GDPR breach, brand trust loss |
| Prompt injection against the live AI agent | Visitor text sent to the model in the chat demo | Agent goes off-brand, makes commitments (prices, dates) the studio never made, or leaks its system prompt |
| Model-cost abuse | Future chat proxy endpoint | Scripted traffic burns the model budget |
| Toxic / misleading AI output | Chat replies, AI-drafted site copy | Brand damage; misleading claims about prices, DGCA permissions, timelines |
| Hostile uploads | STL/OBJ quote tool, billboard image upload | Browser hang/crash from oversized or malformed files |
| Admin panel takeover | `/admin`, `/api/admin/*`: password guessing, stolen or forged session, cross-site requests | Prices, products and pictures changed under the brand's name |
| Hostile catalog data or uploads | Admin product fields, picture and mesh uploads, `/media/*` | Script or misleading content served from our origin; disk filled |
| Order spam and floods | `/api/orders`, public pages | Database filled, real orders buried, site too slow to use |
| Hostile or stolen customer files | `/api/files`, `/api/admin/files/*` | Database filled, or one visitor using up the space so nobody else can upload; a harmful file opened by the owner; a customer's photo seen by a stranger |
| Order page guessed or leaked | `/order/<token>`, `/track` | A stranger sees what someone ordered |
| Fake or hidden reviews | `/api/reviews`, `/admin/reviews` | Customers misled, consumer-law trouble |
| Shop used to send spam | `/api/orders` with someone else's email | Strangers get unwanted mail, sender reputation lost |
| Forged prices or payments | `/api/orders`, `/api/pay/*`, `/api/coupon` | Goods sent for too little or for a pretend payment |
| Test mode left on | `MARK_TEST_MODE` or `MARK_TEST_SITE` on a live host | Real customers' orders treated as tests |
| Collaborator footgun | `.gitignore` edit, settings override, force-push, loosening a check | Re-exposes credentials or disables a gate |
| Clickjacking / header gaps on the host | Deployed site without security headers | Site framed by a phishing page; MIME sniffing; mixed content |

### Mitigations in place (P0)

- **No secrets anywhere in the site.** `scripts/check_site.py` rule R7 fails the build on model-key patterns or an `x-api-key` header in client code; gitleaks scans tree + full history in CI and staged changes locally (fail-closed). `.env.example` carries names only.
- **No HTML strings at all.** React renders the markup; the behaviour modules build elements with a typed helper (`web/lib/studio/dom.ts`, `h()`/`setKids()`) and write every value, including names typed into forms, billboard headlines, uploaded file names, chat messages and LLM replies, with `textContent`. `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`createContextualFragment` are banned by eslint (`no-restricted-syntax`, `no-unsanitized`), by `check_site.py` R8 for TypeScript, and by `server.test.mjs`. The older `esc()` rules R4–R6 stay in place for any HTML fixture. `check_site.py` R4/R5/R6 enforce this statically, and the load-bearing test `test_user_input_never_reaches_html_unescaped` proves both that the real site passes and that the checker still catches each taint source (form values, file names, drag-drop data, storage, URL data, LLM text).
- **No dynamic code.** R3 forbids `eval`, `new Function`, `document.write`, string-form timers and `javascript:` URLs.
- **Locked, bundled, first-party code.** Libraries come from npm at exact versions recorded in `web/package-lock.json`. CI installs with `npm ci`; `web/.npmrc` sets `ignore-scripts=true`, so no dependency install script ever runs. `npm audit --audit-level=high` and `npm audit signatures` (registry signatures + provenance) run on every PR and weekly; Dependabot proposes grouped patch/minor bumps with a 7-day cooldown. Fonts are self-hosted from `@fontsource`. R1/R2 reject any external script or stylesheet in the source.
- **Per-request nonce CSP + security headers.** `web/server.mjs` keeps finished public pages but stamps a new random nonce on every response (`pageCache.test.mjs`, `server.test.mjs`); pages for signed-in people are never kept. `web/proxy.ts` generates a fresh nonce for every page render and sends `script-src 'self' 'nonce-…' 'strict-dynamic'` (no inline script without the nonce, no eval in production, no third-party), `default-src 'none'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, `font-src 'self'`. Next.js stamps the nonce on its own scripts. An injected `<script>` could not run even if an HTML sink slipped past the lint and tests. `next.config.ts` adds HSTS, `nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy and COOP, and turns off `X-Powered-By`. `web/tests/server.test.mjs` starts the production server in CI and fails if any header is missing, if the nonce repeats across requests, if any script lacks it, or if the page references another origin; `csp.test.mjs` fails if the policy is loosened. `style-src` keeps `'unsafe-inline'` (and deliberately no nonce, which would disable it) for data-driven `style=""` attributes; styles cannot execute code.
- **React renders text, not HTML.** The page markup is typed React components; `dangerouslySetInnerHTML` is banned by eslint and by `check_site.py` R3.
- **Strict TypeScript, no exceptions.** `tsc --noEmit` (strict) runs in CI. `@ts-ignore` and `@ts-nocheck` are banned by eslint everywhere and by `server.test.mjs`.
- **ESLint security rules.** `eslint-plugin-security` + `eslint-plugin-no-unsanitized` (TS/TSX via typescript-eslint) run with `--no-inline-config --max-warnings=0` and no exception for site code. `detect-object-injection` is off everywhere (false positives on array indexing). The Hindi translation patterns are regex literals, so `detect-non-literal-regexp` and `detect-unsafe-regex` stay on.
- **Referrer minimization.** `<meta name="referrer" content="strict-origin-when-cross-origin">`.
- **Bounded uploads.** The 3D-print quote parses STL/OBJ in the browser with a 60 MB cap and a try/catch fallback; the billboard tool accepts only `image/*` via an object URL. The billboard image never leaves the visitor's device; the 3D file leaves only with a brief the visitor sends.
- **Customer files.** 8 MB photos and 20 MB models, typed by contents (no SVG), 15 files per visitor in 10 minutes and 60 MB per visitor a day, 6 arriving at once, a storage cap that stops uploads before they crowd out orders. An order claims a file once by an unguessable id. Only the signed-in owner can download, with `nosniff` and a sandbox CSP. Deleted on a schedule. Many addresses working together can still use up the space; uploads then stop with a message, and orders go on without files.
- **Order pages.** A random 122-bit address, `noindex`, no referrer to other sites, and no name, phone or address on the page. `/track` needs the reference and phone together, with limits per visitor and per reference.
- **Payments.** Razorpay's page takes the details. Webhooks are checked with HMAC-SHA256 in constant time and are only a hint: the server asks Razorpay, and the amount, currency and link must match. Live keys do nothing in test mode, test keys do nothing on a live site, and live payment waits for `RAZORPAY_LIVE=on`. No personal details are sent to Razorpay by us.
- **Customer emails** repeat nothing the customer typed, one of each kind per order, and only from the owner's verified domain. A test order can never send one.
- **Reviews** need a delivered order, once per product, and are rendered as text after the owner approves. Rating data for Google comes only from real approved reviews.
- **Visitor counts are not tracking.** `/api/visit` adds one to a daily total. No cookie, storage, address or id, and names it does not know are not counted. Do Not Track and Global Privacy Control are respected. Anything that follows a person still needs the P4 consent banner.
- **Orders and enquiries.** Same-origin check, 64 KB cap, every field validated on the server, prices worked out from the catalog and never taken from the browser, one save per attempt, a hidden bot field, 10 messages per visitor in 10 minutes and 5,000 a day in total. Personal details are stored only in the database, never logged, never in an address, and left out of alert emails (`orders.server.test.mjs` checks the log and the payment page). Addresses used for limits are stored as a keyed hash; an IPv6 network (/64) counts as one visitor. `/privacy` states what is kept and for how long. The clean-up that keeps this promise runs when the server starts and every hour (`web/instrumentation.ts`), whether or not email is set up. The drone-show and quote forms still send nothing.
- **Database.** Values always go in as parameters. TLS certificates are always checked. Tables are in a private schema with row level security and no policies, so a host's public web API shows none of them.
- **Test mode cannot run against a remote database unless the host sets `MARK_TEST_SITE=on`**, which is only for a public test site with a database of its own (`render.yaml`). Test mode asks search engines not to list the site, is announced on every page, and marks its orders for good; a database constraint refuses a pretend payment on a real order.
- **Admin panel closed by default.** It is off until `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET` are set. scrypt password hash, constant-time comparison, lockout after five wrong passwords (counted in the database), 8-hour signed `__Host-` cookie (`HttpOnly`, `Secure`, `SameSite=Strict`). Every admin endpoint checks origin and session before anything else; `shop.server.test.mjs` proves each one is closed.
- **Catalog data is validated on the way in and rendered as text.** `lib/shop/schema.ts` caps and cleans every field, allows only `https:` links and same-origin files. Uploaded pictures are typed by their contents, never by name; no SVG; served with `nosniff` and a sandbox CSP. Paths are built from fixed folders and content hashes.
- **Shop cart in `sessionStorage`**, gone when the tab closes, because it can hold a name the customer typed. It is sent only when the customer places the order.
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
- **SAST**: site HTML/JS must be free of injection sinks with untrusted input (no `innerHTML`/`outerHTML`/`insertAdjacentHTML` at all in the TypeScript, no `eval`, `Function()` or `document.write`). Enforced by `scripts/check_site.py` in CI and pre-commit, eslint-security (`npm run lint:security`), semgrep (`p/owasp-top-ten`, `p/javascript`, `p/secrets`), and bandit/ruff over the Python tooling.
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
3. If the secret was ever in browser-delivered code from `web/` and deployed, assume it was scraped; check provider usage for abuse.
4. Notify the owner.
5. Add a row to the [change log in GOVERNANCE.md](GOVERNANCE.md#5-change-log).

If an XSS or defacement is reported against the live site: roll back to the last good `main` deploy, fix on a `hotfix/*` branch (GOVERNANCE §6), add a regression case to `tests/test_site_policy.py`, and log it.

---

## 4. Reporting

Send security concerns to the owner directly, out of band — not in a public issue.
