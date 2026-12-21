#!/usr/bin/env bash
# pre-commit passes the matched forbidden paths as args. Receiving ANY arg means a
# forbidden file is staged → block. (`files:` in .pre-commit-config.yaml scopes it.)
set -euo pipefail
if [ "$#" -gt 0 ]; then
  echo "✖ COMMIT BLOCKED: credential / local-only file(s) staged: $*"
  echo "  These must never be committed. Unstage them (git restore --staged <file>)."
  exit 1
fi
