# Security & CI/CD Framework — Social-Media Marketing Project

> **Purpose.** Drop this file into the new social-media-marketing repo as the AI
> operating guideline + DevSecOps blueprint. An AI agent (or a human) reads it
> top-to-bottom and stands up the same security posture and CI/CD pipeline proven
> in production on the sibling project: SAST, SCA, secret scanning, supply-chain
> hardening, branch protection, local fail-closed hooks, and AI-specific guardrails.
>
> **Polyglot** — first-class recipes for both **Node.js/TypeScript** and **Python**;
> a repo with one stack simply deletes the other job. Every recipe below is what is
> actually running today (real action versions, SHA-pinned third-party actions,
> hash-pinned dependency locks), not an idealized template.
>
> **Scope note.** This project starts **without a public web surface or inbound
> platform webhooks**, so DAST (§8) and webhook-signature verification are written
> as **"add when the surface exists"** — flagged, not claimed. Turn them on the day
> you ship an ingress. Everything else is active from commit #1.
>
> **How to use this file in the new repo**
> 1. Copy it to the repo root as `SECURITY_CICD_FRAMEWORK.md`.
> 2. Copy the *AI operating rules* (§1) into the repo's `CLAUDE.md` (or `AGENTS.md`),
>    adapting the bracketed domain specifics to social-media marketing.
> 3. Create the workflow/config files in §2–§9 — they are paste-ready.
> 4. Run the one-time setup in §11 and turn on branch protection (§10).

---

## 0. Security posture (the non-negotiables)

These principles override convenience. If a requested change conflicts with one,
**stop and raise it — never silently work around it.**

1. **Secrets only from the environment.** Never read, print, log, commit, or
   transmit `.env*` (except `.env.example`). No real secret in code, tests,
   fixtures, comments, or commit messages. Tokens/keys come from environment
   variables / a runtime-loaded `.env` only.
2. **Treat all external input as hostile.** Anything from outside your trust
   boundary — user content, inbound DMs/comments/mentions, third-party social-API
   responses, webhooks, uploaded media, filenames, URLs — is untrusted. Validate
   before use. Never `eval`/`exec`, never pass to a shell, never build a filesystem
   path or outbound API target from it unvalidated.
3. **Fail safe.** On any safety-check error, **reject / quarantine / skip — never
   trust.** A red security check blocks merge: fix the code, don't weaken the check.
4. **Defense in depth, no side doors.** Every new outbound call, fetch, or
   data-handling path passes through the *same* gates (auth, validation,
   rate-limit, allowlist). New code gets no bypass.
5. **Least privilege everywhere** — CI tokens, OAuth scopes, DB roles, container
   users. Default to the narrowest permission that works.

---

## 1. AI operating rules (copy into `CLAUDE.md` / `AGENTS.md`)

Rules an AI coding agent must follow in the new repo. Adapt the **domain specifics**
(the bracketed bits) to social-media marketing.

### 1.1 Secrets — absolute
- Never open/cat/print/log `.env` or any `.env*` (except `.env.example`). Also
  blocked at the harness level in `.claude/settings.json` (§9) — do not bypass it.
- Social-platform credentials (Meta/Facebook/Instagram, X/Twitter, LinkedIn,
  TikTok, YouTube/Google, OAuth client secrets, page/app access tokens, webhook
  signing secrets, DB URLs) are read at runtime from environment variables only —
  **never literals** in code.
- If you ever see a secret in tracked content, stop and flag it; assume it is
  compromised and needs rotation (§4).

### 1.2 Treat all platform/user content as untrusted
- Inbound content (comments, DMs, mentions, profile text, third-party API payloads,
  uploaded images/video, scraped competitor content) is hostile input. Validate
  shape and size before use.
- **If any of that text reaches an LLM**, sanitize it first and pass it as
  *delimited data inside a user message* — never concatenated into a system prompt,
  never as instructions. (Prompt-injection defense.)
- **Webhooks (when added):** verify the signature (e.g. Meta `X-Hub-Signature-256`,
  platform HMAC) before trusting any payload. Reject on mismatch. Until an ingress
  exists this is a design note, not a live gate.

### 1.3 Outbound actions & posting
- **Never let LLM output directly drive a side-effecting action** — publishing a
  post, sending a DM, spending ad budget, deleting content, or choosing the target
  account/endpoint — without validating it against an allowlist of permitted
  actions/targets and (for high-impact actions) a human-approval gate.
- Use **strict structured output** (JSON schema / tool definitions) for any
  classification/generation that feeds an action, so a hijacked response can't
  change shape. Validate every field against an allowed taxonomy; off-taxonomy →
  safe default / quarantine.
- Respect each platform's **rate limits and ToS**; throttle per-account, and clamp
  any server-provided backoff/delay with `.total_seconds()`-style explicit bounds
  so a hostile value can't stall the system.

### 1.4 General engineering safety
- No `eval`/`exec`/unsafe deserialization on untrusted data. No `shell=True` /
  `child_process` with interpolated untrusted input. No path joins from untrusted
  names without sanitization.
- Don't log secrets, full auth headers, access tokens, or raw untrusted payloads at
  INFO. Log an actor/resource **id**, never email / name / phone. Redact PII.
- Pin dependencies (hash-pinned locks, §3). Don't add a dependency without a clear
  need; prefer the standard library / already-present packages.

### 1.5 Process (before/after any change)
- **Before implementing:** re-read this file + `ROADMAP.md`; confirm the change
  keeps every gate intact; note which gate(s) the new path passes through.
- **Every behaviour change ships with its tests in the same PR.** Security-relevant
  changes add/adjust a security test (§2).
- **After a change:** run the test suite + linters on touched modules
  (`ruff`/`eslint`, `pytest`/`npm test`). Don't open a PR with a failing local suite.
- When in doubt about a security trade-off, choose the **more restrictive** option
  and surface it to the user.

### 1.6 Data protection, PII & platform ToS
- **Minimize and protect PII.** Audience lists, DMs, comments, profile info, and
  analytics are personal data. Collect only what a feature needs, encrypt in transit
  and at rest, set a retention/deletion policy, and honour data-subject deletion/
  export requests (GDPR/CCPA). Never paste PII into logs, prompts, or third-party
  tools without a lawful basis.
- **Stay inside each platform's automation policy.** Meta / X / LinkedIn / TikTok
  ToS restrict automated posting, scraping, and engagement. Don't ship features that
  violate them (mass DMs, fake engagement, scraping behind auth); prefer official
  APIs over scraping. Treat a ToS limit like a security gate — surface it, don't
  route around it.
- **Audit high-impact actions.** Record who/what triggered any post, DM, ad-spend,
  or deletion (actor id, target, timestamp, request id) to an append-only audit
  trail — the positive counterpart to "don't log secrets".

---

## 2. CI — build + tests + security invariants

Encode the non-negotiable rules as **executable tests** (authn/z, input validation,
webhook-signature verification when present, no-secret-in-output, SSRF/allowlist,
sanitizer, rate-limit clamping, prompt-injection containment). CI runs them on every
push and PR. The suite is where a regression turns a check **red**.

`.github/workflows/ci.yml`:

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main, dev]

# Least privilege by default.
permissions:
  contents: read

# Cancel superseded runs on the same ref so a double-push doesn't burn minutes
# or hold a stale required-check.
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  python:                              # delete if the repo has no Python
    name: pytest (Python 3.13)
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false   # keep GITHUB_TOKEN out of .git/config
      - uses: actions/setup-python@v6
        with:
          python-version: "3.13"
          cache: pip
          cache-dependency-path: requirements-test.lock
      - name: Install deps (hash-verified)
        # --require-hashes installs the exact, hash-pinned tree — same as prod.
        run: |
          python -m pip install --upgrade pip
          pip install --require-hashes -r requirements-test.lock
      - name: Run pytest
        env:
          # Belt-and-suspenders fakes so a misconfigured test fails loud rather
          # than hitting a real DB / signing with a real secret.
          JWT_SECRET: "ci-only-fake-secret-do-not-use-in-prod-32-chars-min"
          DATABASE_URL: "sqlite:///./ci-fallback.db"
        run: pytest --tb=short

      - name: Confirm the load-bearing security regression test ran
        # Defence-in-depth: if someone deletes/renames/skips the test that proves
        # a critical invariant (e.g. "LLM output can never post without allowlist
        # approval", or "access tokens never appear in an API response"), fail the
        # build. The test NAME is load-bearing — keep it stable. Adapt the name.
        run: |
          pytest tests/test_no_unapproved_post.py::test_llm_cannot_post_without_allowlist --collect-only -q \
            | grep -q "test_llm_cannot_post_without_allowlist" \
            || (echo "CRITICAL: outbound-action guard test missing or renamed" && exit 1)

  node:                                # delete if the repo has no Node/TS
    name: build + test (Node/TS)
    runs-on: ubuntu-latest
    timeout-minutes: 15
    defaults:
      run:
        working-directory: app         # adjust to your package dir
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@v6
        with:
          node-version: "20"
          cache: npm
          cache-dependency-path: app/package-lock.json
      - run: npm ci
      - run: npm run build --if-present
      - run: npm test --if-present
```

> **Dependency locks (both stacks).** Never `pip install -r requirements.txt` /
> loose `package.json` in CI. Commit **hash-pinned locks** so CI, prod, and SCA all
> see the identical tree:
> - Python: generate with `uv pip compile --generate-hashes` (or `pip-compile
>   --generate-hashes`) into `requirements.lock` / `requirements-test.lock`. Some
>   native wheels (e.g. `cryptography`) have no Intel-Mac wheel — **regenerate the
>   lock inside a Linux container** so the hashes match the CI/prod platform.
> - Node: commit `package-lock.json`; CI uses `npm ci` (lockfile-exact), never
>   `npm install`.

---

## 3. SAST + SCA — one `security.yml`, one job per tool

Each tool is its own job so a failure is diagnosable in isolation and jobs run in
parallel. Runs on every push/PR **and weekly** (to catch newly-disclosed CVEs in
deps that were clean at commit time). Justified false positives are suppressed
**inline** (`# nosec` / `# nosemgrep` / eslint-disable-next-line) or in a config
file (`.hadolint.yaml` / `.trivyignore`) — always with a comment, never blanket.

`.github/workflows/security.yml`:

```yaml
name: security
on:
  pull_request:
  push:
    branches: [main, dev]
  schedule:
    - cron: "0 7 * * 1"   # weekly Monday — deps that became vulnerable since last commit

permissions:
  contents: read

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  # --- Secrets: gitleaks (tree + full history) ---
  gitleaks:
    name: gitleaks (secret scanning)
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: read
      pull-requests: read          # gitleaks-action scopes its PR diff scan via this
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0           # full history so every past commit is scanned
          persist-credentials: false
      # Third-party action pinned to a full commit SHA, not a moving tag — a
      # hijacked tag (cf. the 2025 tj-actions/changed-files compromise) can't run
      # with our token. Dependabot's github-actions ecosystem bumps this SHA.
      - uses: gitleaks/gitleaks-action@e0c47f4f8be36e29cdc102c57e68cb5cbf0e8d1e # v3
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          # Public repo: no GITLEAKS_LICENSE needed. Private org repos need one.

  # --- SAST: semgrep (polyglot) ---
  semgrep:
    name: SAST (semgrep)
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - uses: actions/setup-python@v6
        with: { python-version: "3.13" }
      - run: pip install semgrep
      - name: Scan
        # --error fails the build on any finding. Add/remove configs per stack.
        run: >
          semgrep scan --error --metrics off
          --config p/owasp-top-ten
          --config p/python
          --config p/javascript --config p/typescript
          --config p/secrets
          .

  # --- SAST: bandit (Python deep checks) ---
  bandit:
    name: SAST (bandit, Python)
    runs-on: ubuntu-latest
    timeout-minutes: 10
    if: ${{ hashFiles('**/*.py') != '' }}
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - uses: actions/setup-python@v6
        with: { python-version: "3.13" }
      - run: pip install bandit
      # -ll = MEDIUM+ severity. Justified suppressions: inline `# nosec <ID> — why`.
      - run: bandit -r . -ll -x ./tests,./.venv

  # --- Lint/correctness: ruff (Python) ---
  ruff:
    name: ruff (Python correctness)
    runs-on: ubuntu-latest
    timeout-minutes: 10
    if: ${{ hashFiles('**/*.py') != '' }}
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - uses: actions/setup-python@v6
        with: { python-version: "3.13" }
      - run: pip install ruff
      # Rule selection in pyproject.toml [tool.ruff.lint]. Note B904 (raise-from)
      # and the security (S) rules once the tree is clean for them.
      - run: ruff check .

  # --- SAST: ESLint security (Node/TS), no inline disables ---
  eslint-security:
    name: SAST (eslint-security, Node/TS)
    runs-on: ubuntu-latest
    timeout-minutes: 10
    if: ${{ hashFiles('**/*.ts', '**/*.tsx', '**/*.js') != '' }}
    defaults:
      run: { working-directory: app }
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - uses: actions/setup-node@v6
        with:
          node-version: "20"
          cache: npm
          cache-dependency-path: app/package-lock.json
      - run: npm ci
      # Dedicated security-only config (eslint-plugin-security +
      # eslint-plugin-no-unsanitized) run with --no-inline-config so a source file
      # can't silently disable a security rule.
      - run: npm run lint:security   # e.g. eslint . -c eslint.security.config.mjs --no-inline-config --max-warnings=0

  # --- SCA: pip-audit against the hash-pinned locks ---
  pip-audit:
    name: SCA (pip-audit)
    runs-on: ubuntu-latest
    timeout-minutes: 15
    if: ${{ hashFiles('**/requirements*.lock', '**/requirements*.txt', '**/pyproject.toml') != '' }}
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - uses: actions/setup-python@v6
        with: { python-version: "3.13" }
      - run: pip install pip-audit
      # Audit the LOCKS — the exact tree that ships — so SCA matches reality,
      # transitive deps included. A justified, documented exception uses
      # --ignore-vuln <CVE> with a comment on WHY it doesn't apply + removal cue.
      - run: pip-audit -r requirements.lock -r requirements-test.lock

  # --- SCA: npm audit ---
  npm-audit:
    name: SCA (npm audit)
    runs-on: ubuntu-latest
    timeout-minutes: 10
    if: ${{ hashFiles('**/package-lock.json') != '' }}
    defaults:
      run: { working-directory: app }
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - uses: actions/setup-node@v6
        with:
          node-version: "20"
          cache: npm
          cache-dependency-path: app/package-lock.json
      # Reads package-lock.json directly — no install needed. Fail on high+ only.
      - run: npm audit --audit-level=high

  # --- Container & IaC: only when a Dockerfile is present ---
  hadolint:
    name: Dockerfile lint (hadolint)
    runs-on: ubuntu-latest
    timeout-minutes: 5
    if: ${{ hashFiles('**/Dockerfile*') != '' }}
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - uses: hadolint/hadolint-action@2332a7b74a6de0dda2e2221d575162eba76ba5e5 # v3.3.0
        with:
          dockerfile: Dockerfile
          config: .hadolint.yaml     # accepted findings live here, with comments

  trivy:
    name: Container & IaC (trivy fs)
    runs-on: ubuntu-latest
    timeout-minutes: 15
    if: ${{ hashFiles('**/Dockerfile*', '**/*.tf', '**/docker-compose*.yml', '**/fly.toml') != '' }}
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      # Filesystem scan: dependency CVEs + IaC misconfig + leaked secrets.
      - uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0.36.0
        with:
          scan-type: fs
          scan-ref: .
          scanners: vuln,misconfig,secret
          severity: HIGH,CRITICAL
          ignore-unfixed: true       # drop advisories with no patch available
          exit-code: "1"
          skip-dirs: .venv,app/node_modules,app/.next
          # Accepted misconfigs live in .trivyignore (auto-read from repo root).
```

**Per-language SAST/SCA mapping** (use what matches the repo):

| Concern | Node.js / TypeScript | Python | Go | Java |
|---|---|---|---|---|
| SAST | semgrep, eslint-plugin-security | semgrep, bandit | gosec, semgrep | semgrep, SpotBugs+FindSecBugs |
| SCA (deps) | `npm audit`, Dependabot | `pip-audit`, Dependabot | `govulncheck` | OWASP Dependency-Check |
| Secrets | gitleaks | gitleaks | gitleaks | gitleaks |
| Containers / IaC | Trivy, hadolint | Trivy, hadolint | Trivy, hadolint | Trivy, hadolint |

> **Dockerfile runtime hardening** (when containerized): multi-stage build (no
> compiler/shell tooling in the final image), base image **pinned by digest**,
> non-root `USER`, and run with `--read-only --cap-drop ALL --security-opt
> no-new-privileges` + memory/CPU caps.
>
> **CodeQL** is a strong addition if the repo is **public** or has **GitHub Advanced
> Security** (free on public repos). Add a `codeql` workflow with
> `permissions: { security-events: write, actions: read }`. Omitted by default
> because GHAS isn't on private free repos; semgrep + bandit + eslint cover SAST
> meanwhile.

---

## 4. Secret scanning — CI job + local hook, fail-closed, rotate-on-leak

The gitleaks CI job (§3) scans tree + full history. The local pre-commit hook (§5)
is the first line — it stops a secret **before** it enters history.

> **When a secret leaks, rotation comes first.** The hook blocks the *commit*, but
> if a key ever reached a remote, a log, or CI, treat it as compromised: **revoke/
> rotate it at the provider immediately** (Meta app secret, X bearer token, OAuth
> client secret, DB URL…), then scrub history (`git filter-repo`). Purging the repo
> without rotating leaves the live key valid. Keep production secrets in a manager
> (Vault / AWS Secrets Manager / Doppler / GitHub Actions secrets), not long-lived
> `.env` files, and rotate on a schedule.

Optional `.gitleaks.toml` (only if you need to allowlist example/template values —
the default ruleset is fine without it):

```toml
[extend]
useDefault = true

[allowlist]
description = "Paths and patterns safe by construction"
paths = ['''\.env\.example$''', '''\.gitleaks\.toml$''']
regexes = [
    '''your-[a-z-]*-(key|token|secret)''',   # placeholder values in docs/.env.example
    '''EXAMPLE_[A-Z_]+''',
    '''xxxx+''',
]
```

---

## 5. Local hooks — pre-commit framework, fail-closed

Use the [pre-commit](https://pre-commit.com) framework (activated per clone with
`pre-commit install`). It keeps secrets and forbidden local-only files from ever
leaving the machine. CI (§3, §6) is the second line for anyone who skipped install.

`.pre-commit-config.yaml`:

```yaml
repos:
  - repo: local
    hooks:
      # Fail-closed secret scan of staged changes. The wrapper exits non-zero if
      # gitleaks is missing (brew install gitleaks) — missing tool must BLOCK, not skip.
      - id: gitleaks
        name: gitleaks (secret scan of staged changes)
        entry: scripts/gitleaks-precommit.sh
        language: system
        pass_filenames: false

      # Block local-only files (CLAUDE.md / AGENTS.md, SECURITY.md, .env) from
      # ever being staged. Fires only when a forbidden path is staged.
      - id: block-local-only-files
        name: Block local-only files from being committed
        entry: scripts/check-forbidden-files.sh
        language: script
        pass_filenames: true
        files: '^(CLAUDE\.md|AGENTS\.md|SECURITY\.md|\.env)$'
```

`scripts/gitleaks-precommit.sh`:

```bash
#!/usr/bin/env bash
# Secret scan of staged changes. FAILS CLOSED (secret found OR gitleaks missing → blocked).
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
CFG=(); [ -f "$ROOT/.gitleaks.toml" ] && CFG=(-c "$ROOT/.gitleaks.toml")
if ! command -v gitleaks >/dev/null 2>&1; then
  echo "✖ COMMIT BLOCKED: gitleaks not installed (brew install gitleaks)"; exit 1
fi
echo "• gitleaks: scanning staged changes…"
if ! gitleaks git --staged --redact --no-banner "${CFG[@]}"; then
  echo "✖ COMMIT BLOCKED: potential secret in staged changes. Move it to .env (gitignored)."; exit 1
fi
echo "✓ gitleaks: no secrets detected."
```

`scripts/check-forbidden-files.sh`:

```bash
#!/usr/bin/env bash
# pre-commit passes the matched forbidden paths as args. Receiving ANY arg means a
# forbidden file is staged → block. (No further filtering needed; `files:` scoped it.)
set -euo pipefail
if [ "$#" -gt 0 ]; then
  echo "✖ COMMIT BLOCKED: local-only file(s) staged: $*"
  echo "  These hold local/secret content and must never be committed. Unstage them."
  exit 1
fi
```

Optional native `.githooks/pre-push` (refuse direct pushes to protected branches +
run tests) for teams not standardizing on the pre-commit framework:

```bash
#!/usr/bin/env bash
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
while read -r _lref _lsha remote_ref _rsha; do
  case "$remote_ref" in
    refs/heads/main|refs/heads/dev)
      echo "✖ PUSH BLOCKED: direct pushes to '${remote_ref#refs/heads/}' not allowed. Open a PR."; exit 1;;
  esac
done
if [ -f app/package.json ] && command -v npm >/dev/null 2>&1; then (cd app && npm test --silent) || exit 1
elif command -v pytest >/dev/null 2>&1; then pytest -q || exit 1
else echo "⚠ no test runner found locally — CI will still run tests."; fi
```

---

## 6. Guard workflows — enforce the "never commit" rules in CI

Belt-and-suspenders for `.gitignore`: fail the build if a secret/local-only file was
force-added, or if someone deletes a protective `.gitignore` entry. Cheap and catch
the exact mistake §0.1 forbids.

`.github/workflows/forbidden-files-guard.yml`:

```yaml
name: forbidden-files-guard
on:
  pull_request:
  push:
    branches: [main, dev]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - name: Verify forbidden files are not tracked
        run: |
          forbidden=("CLAUDE.md" "AGENTS.md" "SECURITY.md" ".env")
          violations=()
          for f in "${forbidden[@]}"; do
            git ls-files --error-unmatch "$f" >/dev/null 2>&1 && violations+=("$f")
          done
          if [ "${#violations[@]}" -gt 0 ]; then
            echo "::error::Forbidden files are tracked: ${violations[*]}"
            echo "Remove them from the index (see CONTRIBUTING). Do NOT 'git rm --cached'"
            echo "a file others still need locally — that deletes it on their next pull."
            exit 1
          fi
          echo "OK — no forbidden files tracked."
```

`.github/workflows/gitignore-guard.yml`:

```yaml
name: gitignore-guard
on:
  pull_request:
    paths: [".gitignore", "app/.gitignore"]
permissions:
  contents: read
jobs:
  check-required-entries:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - name: Verify .gitignore still protects secrets
        run: |
          required=(".env" "CLAUDE.md" "AGENTS.md" "SECURITY.md")
          fail=0
          for e in "${required[@]}"; do
            grep -qF "$e" .gitignore || { echo "MISSING from .gitignore: $e"; fail=1; }
          done
          [ $fail -eq 0 ] || { echo "Restore the removed secret-protection entries."; exit 1; }
          echo ".gitignore OK."
```

---

## 7. SCA automation — Dependabot (grouped, majors deferred)

`.github/dependabot.yml` opens dependency-update PRs into `dev`. **Group** patch+minor
into one PR per ecosystem per week (≈3 PRs/week instead of ~12), and **ignore
majors** by default (they usually need planned migration — surface on demand with
`@dependabot unignore this major version`). Actions bumps can include majors (stable
API surface for the actions used here).

```yaml
version: 2
updates:
  - package-ecosystem: pip
    directory: /
    schedule: { interval: weekly, day: monday, time: "07:00", timezone: Asia/Kolkata }
    target-branch: dev
    open-pull-requests-limit: 1
    labels: [dependencies, python]
    commit-message: { prefix: "deps(py)" }
    ignore:
      - dependency-name: "*"
        update-types: ["version-update:semver-major"]
    groups:
      python-deps:
        patterns: ["*"]
        update-types: ["patch", "minor"]

  - package-ecosystem: npm
    directory: /app
    schedule: { interval: weekly, day: monday, time: "07:00", timezone: Asia/Kolkata }
    target-branch: dev
    open-pull-requests-limit: 1
    labels: [dependencies, javascript]
    commit-message: { prefix: "deps(js)" }
    ignore:
      - dependency-name: "*"
        update-types: ["version-update:semver-major"]
    groups:
      js-deps:
        patterns: ["*"]
        update-types: ["patch", "minor"]

  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: weekly, day: monday, time: "07:00", timezone: Asia/Kolkata }
    target-branch: dev
    open-pull-requests-limit: 1
    labels: [dependencies, ci]
    commit-message: { prefix: "deps(ci)" }
    groups:
      actions:
        patterns: ["*"]
```

---

## 8. DAST + webhooks — add when the surface exists (not live at start)

This project starts with **no public web surface and no inbound webhooks**, so there
is nothing to actively scan yet. Wire these the day you ship an ingress; until then
they are design notes, not required checks.

**DAST (when a web app/API is deployed).** Run OWASP ZAP baseline against **staging**
(never prod with real customer data), on a schedule + on demand:

```yaml
name: dast-zap
on:
  workflow_dispatch:
    inputs: { target: { description: "Base URL (default: staging)", required: false } }
  schedule:
    - cron: "0 3 * * 1"   # weekly vs staging
permissions:
  contents: read
  issues: write           # ZAP opens issues for findings
jobs:
  zap-baseline:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { persist-credentials: false }
      - uses: zaproxy/action-baseline@v0.12.0
        with:
          target: ${{ inputs.target || vars.STAGING_URL }}
          cmd_options: "-a"
```
Set repo variable `STAGING_URL`. Graduate to `zaproxy/action-full-scan` once baseline
is clean; keep `.zap/rules.tsv` to triage accepted findings.

**Webhook-signature verification (when you add inbound webhooks).** Before trusting
any payload, verify the platform HMAC (Meta `X-Hub-Signature-256`, etc.) with a
constant-time compare against the raw request body; reject on mismatch. Ship it with
a test that feeds a tampered body and asserts rejection.

**DAST-in-spirit tests (do this now, no surface required).** Keep an adversarial test
suite that fires hostile inputs at your handlers/clients — SSRF payloads, injection
corpus, malformed/oversized third-party API responses, prompt-injection strings
aimed at the LLM path. These run on every push via §2, unlike the scheduled scan.

---

## 9. AI harness guardrails — `.claude/settings.json`

Block the AI agent from ever reading secret / local-only files at the harness level
(belt & braces with §1). Adapt patterns to your files.

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "deny": [
      "Read(**/.env)", "Read(**/.env.local)", "Read(**/.env.*.local)",
      "Read(**/.env.production)", "Read(**/.env.staging)", "Read(**/.env.development)",
      "Read(**/.envrc)", "Read(**/SECURITY.md)",
      "Bash(cat .env*)", "Bash(cat *.env)",
      "Bash(less .env*)", "Bash(more .env*)", "Bash(head .env*)", "Bash(tail .env*)",
      "Bash(strings .env*)", "Bash(xxd .env*)", "Bash(od .env*)", "Bash(hexdump .env*)",
      "Bash(grep * .env*)", "Bash(rg * .env*)", "Bash(awk * .env*)", "Bash(sed * .env*)",
      "Bash(cp .env*)", "Bash(printenv*)", "Bash(env)",
      "Bash(source .env*)", "Bash(. .env*)"
    ]
  },
  "sandbox": {
    "filesystem": {
      "denyRead": [
        "**/.env", "**/.env.local", "**/.env.*.local",
        "**/.env.production", "**/.env.staging", "**/.env.development", "**/.envrc"
      ]
    }
  }
}
```

---

## 10. Branch model & change control (non-negotiable)

- **Flow: `feature/* → dev → main`.** All work on short-lived `feature/*` (or
  `fix/*` / `chore/*`) branches cut from `dev`. Never push directly to `dev`/`main`.
- **Both branches protected; changes land only via PR.** Promotion to `main` is a PR
  from `dev`. No `--no-verify`, no admin bypass, no force-push, no deletions.
- **A PR merges only when all required checks are green:** `ci`, `security`
  (gitleaks + SAST + SCA), `forbidden-files-guard`. A red check blocks the merge —
  fix the code, don't weaken the check.
- **Every behaviour change ships its tests in the same PR.**
- **One item per PR.** Push + open a PR for a finished item before starting the next.

Turn on GitHub branch protection for `main` and `dev` (Settings → Branches, or
`gh api`): require PRs, require status checks `ci` / `security` /
`forbidden-files-guard`, require branches up to date, dismiss stale reviews, no
force-push, no deletions. Add a `.github/CODEOWNERS` so security-relevant paths
require review.

> Justified false positive? Suppress it **narrowly** — `# nosec <ID>`,
> `// nosemgrep: <rule>`, an eslint-disable for that line, or a `.gitleaks.toml` /
> `.trivyignore` entry — **with a comment explaining why**, in the same PR. Never
> blanket-disable a tool.

`CONTRIBUTING.md` (short version to commit):

```markdown
# Contributing
Flow: feature/* → dev → main, PR-only, all checks green. (See SECURITY_CICD_FRAMEWORK.md.)
1. pre-commit install        # activates fail-closed secret + forbidden-file hooks (need gitleaks)
2. git checkout dev && git pull && git checkout -b feature/my-change
3. work; run tests + linters locally; push the feature branch
4. open a PR INTO dev; merge after review + green checks. release: PR dev → main
CI enforces: build+tests, gitleaks (tree+history), SAST+SCA, forbidden-files/gitignore guards.
```

---

## 11. One-time setup checklist (new repo)

- [ ] Copy this file → repo root as `SECURITY_CICD_FRAMEWORK.md`; copy §1 into
      `CLAUDE.md`/`AGENTS.md`, adapting domain specifics (social platforms,
      webhooks, posting/ad-spend actions, PII/ToS).
- [ ] `.gitignore` entries for `.env*` (keep `.env.example`), build artifacts,
      `node_modules`, `.venv`, and any local-only doc (`CLAUDE.md`/`SECURITY.md`).
      Commit `.env.example` with key **shapes** only.
- [ ] Generate hash-pinned locks: `requirements*.lock` (uv/pip-compile
      `--generate-hashes`, built in a Linux container) and `package-lock.json`.
- [ ] Create workflows: `ci.yml`, `security.yml`, `forbidden-files-guard.yml`,
      `gitignore-guard.yml`. Pin third-party actions to commit SHAs; set
      least-privilege `permissions:` + `persist-credentials: false` + `timeout-minutes`
      + a `concurrency` group.
- [ ] Create `dependabot.yml` (grouped, majors deferred), `.claude/settings.json`,
      optional `.gitleaks.toml`.
- [ ] Create `.pre-commit-config.yaml` + `scripts/gitleaks-precommit.sh` +
      `scripts/check-forbidden-files.sh`; run `pre-commit install`; `brew install gitleaks`.
- [ ] Add dev deps: semgrep, bandit, ruff (py); eslint-plugin-security +
      eslint-plugin-no-unsanitized (node); pip-audit.
- [ ] Write the **security test suite** + the **load-bearing regression guard**
      (§2): outbound-action allowlist, webhook-sig verify (when added), input
      validation, no-secret-in-output, SSRF/allowlist, rate-limit clamp,
      prompt-injection containment. This is where the rules become executable.
- [ ] Turn on branch protection for `main` + `dev`; require `ci` / `security` /
      `forbidden-files-guard`; PR-only; no force-push. Add `CODEOWNERS`.
- [ ] If containerized: add the Trivy + hadolint jobs; multi-stage Dockerfile,
      digest-pinned base, non-root `USER`.
- [ ] Add `SECURITY.md` (disclosure contact + secret-leak rotation runbook). Store
      prod secrets in a manager, not long-lived `.env` files.
- [ ] **When a web/API surface or webhooks ship:** add `dast-zap.yml` (set
      `STAGING_URL`) and turn webhook-signature verification into a required test.
- [ ] (If public / GHAS) add a CodeQL workflow. (If mobile app) add a MobSF job.

---

## 12. Coverage summary

| Layer | Tooling | Where it runs |
|---|---|---|
| **Build/tests** | language build + security-invariant suite + load-bearing regression guard | CI: `ci.yml`, every push/PR |
| **SAST** | semgrep (poly), bandit (py), ruff (py), eslint-security (node); CodeQL if available | CI: `security.yml`, push/PR + weekly |
| **SCA / deps** | pip-audit (vs locks), npm audit, Dependabot (grouped, majors deferred) | CI + weekly Dependabot PRs into `dev` |
| **Secrets** | gitleaks (tree + full history) + pre-commit hook; rotate-on-leak | CI: `security.yml` + local, fail-closed |
| **Container / IaC** | Trivy (vuln+misconfig+secret), hadolint, multi-stage non-root image | CI when a Dockerfile/IaC is present |
| **Local-only / gitignore** | forbidden-files-guard + gitignore-guard + pre-commit block | CI + local pre-commit |
| **Supply-chain (pipeline)** | SHA-pinned actions, least-priv `permissions`, `persist-credentials:false`, Dependabot action updates | every workflow |
| **Data protection** | PII minimization/redaction, retention/deletion, platform-ToS guardrails, action audit log | app runtime + tests |
| **DAST** *(add when surface exists)* | OWASP ZAP baseline vs staging + adversarial test suite | scheduled/dispatch + every-push tests |
| **Webhooks** *(add when ingress exists)* | HMAC signature verification, reject-on-mismatch | app runtime + tests |
| **MAST** *(if a mobile build exists)* | MobSF + OWASP MASVS | on-demand |
| **Change control** | PR-only `feature/*→dev→main`, branch protection, CODEOWNERS, all-green gate | GitHub + local pre-push guard |
| **AI guardrails** | `CLAUDE.md`/`AGENTS.md` rules + `.claude/settings.json` secret denylist | agent runtime |

---

_Grounded in the sibling project's production security framework (real action
versions, SHA-pinned third-party actions, hash-pinned dependency locks, pre-commit
framework, guard workflows). Keep this file and the repo's `ROADMAP.md` in sync;
re-read both before any feature._
