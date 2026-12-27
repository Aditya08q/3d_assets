# Contributing

Welcome! This repo is the website for **Mark**. Contributors are onboarded through a **fork + pull request** flow: you don't need, and won't be given, direct write access or any live credentials.

Please skim [`GOVERNANCE.md`](GOVERNANCE.md) (the rules), [`SECURITY.md`](SECURITY.md) (the threat model), and [`AI-GUIDELINES.md`](AI-GUIDELINES.md) before your first PR.

---

## 1. What you'll work on

Everything here needs no secrets:

- Page sections as React components in `web/components/sections/*.tsx`, page composition in `web/app/(site)/page.tsx`, styles in `web/app/(site)/globals.css`. Site behaviour lives in typed modules under `web/lib/studio/` and content in `web/lib/content/`. Never build HTML from strings: render JSX, or create elements with `h()` from `web/lib/studio/dom.ts` and set `textContent`.
- The interactive tools on the site (chat demo, drone-show planner, billboard map, 3D-print quote).
- The security tooling in `scripts/` and `tests/` (Python standard library) and `web/tests/` (Node's built-in test runner).
- Docs under `docs/`.

## 2. What is deliberately NOT in the repo

By design, these never live in git — don't add them, and don't ask for them in a PR:

- **Credentials / tokens.** They live only in a local `.env` (gitignored). `.env.example` shows the variable names.
- **Lead data.** Real names, emails or phone numbers from form submissions. Use `user@example.com`-style placeholders.
- **Client work under NDA** and unpublished pricing. The owner shares what you need directly.

## 3. Paths only the maintainer changes

[`.github/CODEOWNERS`](.github/CODEOWNERS) marks every path as owner-review-required, and calls out the security-sensitive ones: governance/security docs, `.github/`, `.claude/`, `.gitignore`, `.pre-commit-config.yaml`, `scripts/`, `tests/`. Open an issue first for anything there.

## 4. Local setup

```bash
# 1. Fork on GitHub, then clone your fork
git clone https://github.com/<your-username>/<repo>.git
cd <repo>

# 2. Enable the fail-closed secret-scan / forbidden-file / site-policy hooks
brew install gitleaks pre-commit      # or: pip install pre-commit
pre-commit install

# 3. Install and run the site (Node 22.18+)
cd web
npm ci                                # lockfile-exact; .npmrc disables install scripts
npm run dev                           # http://localhost:3000

# 4. Run the security baseline (no credentials needed)
npm run typecheck                     # strict TypeScript
npm run build && npm test             # CSP, headers, per-request nonce, no 3rd-party origins
npm run lint:security                 # eslint-security, --no-inline-config
npm audit --audit-level=high
cd ..
python3 -m unittest discover -s tests -v
python3 scripts/check_site.py
```

## 5. Workflow

```
your fork → feature branch → PR against `dev`
```

1. Branch off `dev`: `git checkout -b feat/<short-slug>`.
2. Make focused changes; keep PRs small.
3. Run the checks above and `pre-commit run --all-files`.
4. Push to your fork and open a PR into `dev` (never `main`).
5. The owner reviews via CODEOWNERS. CI (`ci`, `security`, `forbidden-files-guard`, `gitignore-guard`) must pass.

## 6. Security do's and don'ts

**Never** commit `.env` or any real token, `*.key` / `*.pem`, or lead PII. **Never** put an API key or a secret-bearing URL in `web/` client code: everything sent to the browser is public. Secrets belong only in server-only code (route handlers, server actions) and `.env`.

When you render anything a visitor typed, uploaded or that came from a model, use `textContent`, or wrap it in `esc(...)` if it must be HTML. `scripts/check_site.py` will fail the build otherwise.

Need a library? Add it with `npm install --save-exact <pkg>` and say why in the PR; the lockfile change is owner-reviewed. Never load a script, stylesheet or font from another origin: the site is first-party only and the CSP will block it. Never use `dangerouslySetInnerHTML`, `@ts-ignore` or `@ts-nocheck`, and don't write `eslint-disable` comments: the security lint bans them and runs with `--no-inline-config`.

If you think you've committed a secret, **stop and tell the owner immediately** so it can be rotated (see [`SECURITY.md`](SECURITY.md) §3).

## 7. PR checklist

- [ ] No secrets, tokens, lead data, or PII in the diff.
- [ ] `npm run typecheck`, `npm run build && npm test`, `npm run lint:security`, `python3 -m unittest discover -s tests` and `python3 scripts/check_site.py` all pass.
- [ ] `pre-commit run --all-files` is clean.
- [ ] Tested on a phone-sized viewport and with reduced motion.
- [ ] AI-generated copy or code was reviewed by a human.
- [ ] PR targets `dev`, not `main`.
