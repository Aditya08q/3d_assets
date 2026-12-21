# Website component (`app/`)

> The one major component in this repo. Governance: [`GOVERNANCE.md`](../GOVERNANCE.md). Threat model: [`SECURITY.md`](../SECURITY.md) §1.

## 1. What it is

A one-page site for **Mark**, a studio with four services: AI agents and automation, drone light shows, outdoor billboard advertising, and 3D printing. It is dark and cinematic: drones assemble the logo on load, a WebGL swarm morphs between service icons over a night skyline, and each service opens as its own page behind a curtain wipe.

It is a Vite project on the Node path of [`SECURITY_CICD_FRAMEWORK.md`](../SECURITY_CICD_FRAMEWORK.md):

```
app/
├── index.html              page markup
├── src/
│   ├── main.js             entry: imports fonts → styles → vendor → site, in that order
│   ├── vendor.js           three / gsap / ScrollTrigger / lenis from npm, exposed as globals
│   ├── fonts.js            self-hosted Syne, Manrope (variable) and Mukta (incl. Devanagari)
│   ├── styles.css          all styles
│   └── site.js             all behaviour (moved verbatim from the former inline script)
├── tests/build.test.js     built-site security invariants
├── vite.config.js          build settings + CSP injection
├── eslint.security.config.mjs
├── package.json / package-lock.json
└── .npmrc                  ignore-scripts=true, save-exact=true
```

```bash
cd app && npm ci
npm run dev                  # http://localhost:5173 (no CSP in dev, so HMR works)
npm run build                # → app/dist (static files, deploy these)
npm run preview              # serve the build, with its CSP, at http://localhost:4173
npm test                     # run after build
```

## 2. Sections

| Id | Content |
|---|---|
| `about` | Hero, marquee, statement, key numbers |
| `story` | Scroll story: the swarm re-forms into each service |
| `bento` | Animated bento grid summarizing the studio |
| `services` | Hover list with floating previews |
| `ai` | AI agents: live/scripted chat demo with four personas, feature list, flow diagram |
| `drones` | Drone shows: tiers, timeline, 3-step show planner form |
| `billboards` | Billboards: India map of sites with week picker, formats, try-your-ad mock-up (headline or image upload) |
| `print` | 3D printing: STL/OBJ upload, live layer-by-layer preview, instant quote |
| `quote` | Quote builder per service, hands off to the contact form |
| `process` | Process steps and FAQ |
| `contact` | Contact form |

Also: full-screen menu with previews, English/Hindi toggle, dusk/night lighting switch, optional ambient sound, smooth scrolling, reduced-motion support.

## 3. Data flows

| Input | Where it goes | Leaves the device? |
|---|---|---|
| Contact / drone-planner / quote forms | Rendered back as a confirmation through `esc()` | **No** (prototype; P2 adds delivery) |
| Chat input | Scripted replies; if the page is hosted as a Claude artifact with sampling granted, sent to the model via `window.claude` | Only in the artifact host |
| STL/OBJ upload | Parsed in-browser (60 MB cap) for preview and quote | No |
| Billboard image upload | Shown via a `blob:` object URL | No |
| Language and lighting choice | `localStorage` keys `mark-lang`, `mark-light` | No |

The `window.claude` call is a no-op on a normal host. The artifact-only hot-reload module script from the single-file version was dropped in the move to Vite.

## 4. Dependencies

| Package | Version | Why |
|---|---|---|
| `three` | 0.128.0 (r128) | Swarm, quadcopter, 3D-print preview. **Held at r128**: the code targets that API; an upgrade needs a visual regression pass (ROADMAP P5). Dependabot ignores it. |
| `gsap` (+ `ScrollTrigger`) | 3.12.2 | Scroll and transition animation |
| `lenis` | 1.1.13 | Smooth scrolling |
| `@fontsource-variable/syne`, `@fontsource-variable/manrope`, `@fontsource/mukta` | exact, see lockfile | Self-hosted fonts |
| dev: `vite`, `eslint`, `@eslint/js`, `globals`, `eslint-plugin-security`, `eslint-plugin-no-unsanitized` | exact, see lockfile | Build and security lint |

Versions are exact (`save-exact`), installs are lockfile-exact (`npm ci`), and install scripts never run (`ignore-scripts`). Adding a package is a governance change: say why in the PR.

## 5. Content-Security-Policy and deployment headers

The build injects this CSP as a `<meta>` tag (`vite.config.js`, asserted by `tests/build.test.js`):

```
default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self';
img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'self';
object-src 'none'; upgrade-insecure-requests
```

Some protections only work as real HTTP headers. Set these on the host at P1 (a `_headers` file on Cloudflare Pages / Netlify, `vercel.json` on Vercel), and repeat the CSP there with `frame-ancestors 'none'` added:

```
Content-Security-Policy: <the policy above>; frame-ancestors 'none'
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
Cross-Origin-Opener-Policy: same-origin
```

Serve `assets/*` (content-hashed file names) with `Cache-Control: public, max-age=31536000, immutable`.

## 6. Checks that guard this component

- `npm test` (`app/tests/build.test.js`): CSP present and strict, no inline scripts, no third-party origins in HTML or CSS, self-hosted fonts present, lockfile only `https://registry.npmjs.org/` with `sha512` integrity.
- `npm run lint:security`: eslint-plugin-security + no-unsanitized, `--no-inline-config --max-warnings=0`. One documented file-scoped exception for legacy `src/site.js` (ROADMAP P1.5 removes it).
- `npm audit --audit-level=high` and `npm audit signatures` in CI.
- `scripts/check_site.py` + `tests/test_site_policy.py`: XSS taint rules R1–R7 over `app/index.html` and `app/src/**/*.js`; `test_user_input_never_reaches_html_unescaped` is load-bearing.
- `dast-zap.yml`: ZAP baseline against staging (manual until P1).
