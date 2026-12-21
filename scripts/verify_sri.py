#!/usr/bin/env python3
"""Re-download every external <script src> in site/*.html and confirm its bytes
still match the pinned SRI hash. Run in CI (security.yml) on PRs and weekly.

A mismatch means either the CDN changed the file (possible supply-chain
tampering) or someone edited the URL without re-pinning. Browsers would refuse
the script either way, so the site would silently break: fail loudly instead.

Usage:
  python3 scripts/verify_sri.py            # verify
  python3 scripts/verify_sri.py --print    # print current hashes (to re-pin by hand after review)
"""
from __future__ import annotations

import base64
import hashlib
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAX_BYTES = 5 * 1024 * 1024  # no CDN script we use is anywhere near this
TAG = re.compile(r"<script\b[^>]*\bsrc=\"(https://[^\"]+)\"[^>]*>", re.I)
INTEGRITY = re.compile(r"\bintegrity=\"(sha(384|512))-([A-Za-z0-9+/=]+)\"")


def fetch(url: str) -> bytes:
    if not url.startswith("https://"):
        raise ValueError(f"refusing non-https URL: {url}")
    req = urllib.request.Request(url, headers={"User-Agent": "sri-verify"})  # noqa: S310 — https enforced above
    with urllib.request.urlopen(req, timeout=30) as r:  # noqa: S310 — https enforced above  # nosec B310
        data = r.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError(f"response over {MAX_BYTES} bytes: {url}")
    return data


def main(argv: list[str]) -> int:
    show = "--print" in argv
    failures = 0
    for page in sorted((ROOT / "site").rglob("*.html")):
        for m in TAG.finditer(page.read_text(encoding="utf-8")):
            url, tag = m.group(1), m.group(0)
            data = fetch(url)
            got384 = base64.b64encode(hashlib.sha384(data).digest()).decode()
            if show:
                print(f"{url}\n  sha384-{got384}")
                continue
            im = INTEGRITY.search(tag)
            if not im:
                print(f"✖ {url}: no integrity attribute")
                failures += 1
                continue
            algo, want = im.group(1), im.group(3)
            got = got384 if algo == "sha384" else base64.b64encode(hashlib.sha512(data).digest()).decode()
            if got != want:
                print(f"✖ {url}: SRI mismatch ({algo})")
                failures += 1
            else:
                print(f"✓ {url}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
