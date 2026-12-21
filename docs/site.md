# Website component (`site/`)

> The one major component in this repo. Governance: [`GOVERNANCE.md`](../GOVERNANCE.md). Threat model: [`SECURITY.md`](../SECURITY.md) §1.

## 1. What it is

`site/index.html` is a single self-contained page (HTML + inline CSS + inline JS, ~230 KB) for **Mark**, a studio with four services: AI agents and automation, drone light shows, outdoor billboard advertising, and 3D printing. It is dark and cinematic: drones assemble the logo on load, a WebGL swarm morphs between service icons over a night skyline, and each service opens as its own page behind a curtain wipe.

Preview locally:

```bash
python3 -m http.server 8000 --directory site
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
| Chat input | Scripted replies; if hosted as a Claude artifact with sampling granted, sent to the model via `window.claude` | Only in the artifact host |
| STL/OBJ upload | Parsed in-browser (60 MB cap) for preview and quote | No |
| Billboard image upload | Shown via a `blob:` object URL | No |
| Language and lighting choice | `localStorage` keys `mark-lang`, `mark-light` | No |

Two snippets in the page are glue for when it is hosted as a Claude artifact (`window.claude` sampling for the live chat, and a `self.claude?.hot` module script that preserves form state across hot reloads; it skips password, card and other sensitive-looking fields). Both are no-ops on a normal host.

## 4. Third-party origins

| Origin | Used for | Control |
|---|---|---|
| `cdnjs.cloudflare.com` | three.js r128, GSAP 3.12.2, ScrollTrigger 3.12.2 | Exact version + SRI sha384 + `crossorigin` |
| `cdn.jsdelivr.net` | Lenis 1.1.13 | Exact version + SRI sha384 + `crossorigin` |
| `fonts.googleapis.com` / `fonts.gstatic.com` | Syne, Manrope, Mukta | Stylesheet-only allow-list (no SRI possible) |

**Bumping a library:** change the version in the URL, run `python3 scripts/verify_sri.py --print`, review the upstream changelog, paste the new `sha384-…`, run the tests, and open a PR. A new origin is a governance change.

## 5. Deployment headers (required at P1)

Set these on the host (e.g. a `_headers` file on Cloudflare Pages/Netlify, `vercel.json` on Vercel):

```
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
Cross-Origin-Opener-Policy: same-origin
Content-Security-Policy: default-src 'none'; script-src 'self' 'sha256-<inline-1>' 'sha256-<inline-2>' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests
```

Use hashes for the inline scripts rather than `'unsafe-inline'`, so an injected `<script>` cannot run even if an `esc()` is ever missed. Compute them on each deploy (and fail the deploy if a hash in the policy is stale):

```bash
python3 - <<'EOF'
import re, hashlib, base64, pathlib
html = pathlib.Path("site/index.html").read_text()
for body in re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S):
    print("'sha256-" + base64.b64encode(hashlib.sha256(body.encode()).digest()).decode() + "'")
EOF
```

`style-src 'unsafe-inline'` is accepted for now because the page sets many inline styles from script; styles cannot run code. P5 removes it.

## 6. Checks that guard this component

- `scripts/check_site.py`: rules R1–R7 (see the file header). Runs in CI and pre-commit.
- `tests/test_site_policy.py`: proves the real site passes and that each rule still fires on hostile fixtures. `test_user_input_never_reaches_html_unescaped` is load-bearing; CI runs it by name.
- `scripts/verify_sri.py`: CDN bytes still match their pinned hashes (every PR + weekly).
- `dast-zap.yml`: ZAP baseline against staging (manual until P1).
