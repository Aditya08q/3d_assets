# Mark — studio website

The website for **Mark**: AI agents, drone light shows, outdoor billboard advertising and 3D printing. A Next.js (React) + TypeScript app in [`web/`](web/), run under the same governance, security and AI rules as the owner's marketing workspace, on the Node path of [`SECURITY_CICD_FRAMEWORK.md`](SECURITY_CICD_FRAMEWORK.md).

```bash
cd web
npm ci                       # exact versions from package-lock.json, install scripts disabled
npm run dev                  # local dev server at http://localhost:3000
npm run typecheck            # TypeScript, strict
npm run build && npm test    # production build + CSP/headers/nonce tests against `next start`
npm run lint:security        # eslint-security, no inline disables
cd ..
python3 -m unittest discover -s tests -v    # XSS taint policy tests
python3 scripts/check_site.py               # site SAST policy
```

| Read | For |
|---|---|
| [`GOVERNANCE.md`](GOVERNANCE.md) | The rules, repo map, change protocol, change log, git workflow |
| [`SECURITY.md`](SECURITY.md) | Threat model, mitigations, hard rules, incident response |
| [`AI-GUIDELINES.md`](AI-GUIDELINES.md) | How AI may be used to build the site, and rules for the on-site AI agent |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Fork → branch → PR into `dev`, local checks |
| [`ROADMAP.md`](ROADMAP.md) | Phases P0–P5 and decisions |
| [`docs/site.md`](docs/site.md) | Sections, data flows, dependencies, CSP and deploy headers |
| [`SECURITY_CICD_FRAMEWORK.md`](SECURITY_CICD_FRAMEWORK.md) | The DevSecOps blueprint this repo implements |

## Owner action items

1. **Review and make the first commit** (AI-GUIDELINES §2 r7: the AI does not commit for you):
   ```bash
   cd ~/Desktop/mark-website
   brew install pre-commit && pre-commit install
   git add -A && git commit -m "chore: initial governed scaffold for the Mark website"
   git branch dev
   ```
2. **Create a private GitHub repo** and push `main` and `dev`.
3. **Branch protection** on `main` and `dev`: require PRs, Code Owner review, status checks `ci` / `security` / `forbidden-files-guard`, up-to-date branches, no force-push, no deletions.
4. **Enable GitHub secret scanning + push protection** (Settings → Code security).
5. **If the repo is owned by an organization**, add the `GITLEAKS_LICENSE` Actions secret (personal repos don't need it).
6. **At P1**, set the `STAGING_URL` repo variable and run `dast-zap` before going public.
7. **Add `.next/` and `next-env.d.ts` to `.gitignore`** so a local build can never be committed (AI tools are blocked from editing `.gitignore`).
8. Optionally create a local `CLAUDE.md` (gitignored) that points your AI tools at `AI-GUIDELINES.md` and `SECURITY_CICD_FRAMEWORK.md` §1.
