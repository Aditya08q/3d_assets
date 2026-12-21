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
