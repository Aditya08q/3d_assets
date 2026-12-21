# Contributing

Welcome! This repo is the website for **Mark**. Contributors are onboarded through a **fork + pull request** flow: you don't need, and won't be given, direct write access or any live credentials.

Please skim [`GOVERNANCE.md`](GOVERNANCE.md) (the rules), [`SECURITY.md`](SECURITY.md) (the threat model), and [`AI-GUIDELINES.md`](AI-GUIDELINES.md) before your first PR.

---

## 1. What you'll work on

Everything here needs no secrets:

- Copy, layout, styles and animation in `site/index.html`.
- The interactive tools on the site (chat demo, drone-show planner, billboard map, 3D-print quote).
- The security tooling in `scripts/` and its tests in `tests/` (Python standard library only).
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

# 3. Preview the site locally
python3 -m http.server 8000 --directory site    # open http://localhost:8000

# 4. Run the security baseline (no credentials, no installs needed)
python3 -m unittest discover -s tests -v
python3 scripts/check_site.py
python3 scripts/verify_sri.py         # needs network; re-hashes the CDN scripts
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

**Never** commit `.env` or any real token, `*.key` / `*.pem`, or lead PII. **Never** put an API key or a secret-bearing URL in `site/`: the whole folder is public on deploy.

When you render anything a visitor typed, uploaded or that came from a model, use `textContent`, or wrap it in `esc(...)` if it must be HTML. `scripts/check_site.py` will fail the build otherwise.

Adding a script from a CDN? It must be on an allow-listed host, pinned to an exact version, and carry an SRI hash (`python3 scripts/verify_sri.py --print` shows it). New hosts are a governance change.

If you think you've committed a secret, **stop and tell the owner immediately** so it can be rotated (see [`SECURITY.md`](SECURITY.md) §3).

## 7. PR checklist

- [ ] No secrets, tokens, lead data, or PII in the diff.
- [ ] `python3 -m unittest discover -s tests` passes and `python3 scripts/check_site.py` is clean.
- [ ] `pre-commit run --all-files` is clean.
- [ ] Tested on a phone-sized viewport and with reduced motion.
- [ ] AI-generated copy or code was reviewed by a human.
- [ ] PR targets `dev`, not `main`.
