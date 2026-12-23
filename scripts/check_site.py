#!/usr/bin/env python3
"""Static security policy check for the Mark website (stdlib only, no deps).

Enforces SECURITY.md §2.4 (SAST) rules that generic scanners miss. Scans the
Next.js app's source: web/app, web/components, web/lib (*.ts, *.tsx) and
web/proxy.ts — not node_modules or .next.

  R1  No external <script src>: libraries come from locked npm packages and are
      bundled to our own origin. (A host allow-list + SRI rule remains in the
      code for any future exception approved through GOVERNANCE §3.)
  R2  No external stylesheets (fonts are self-hosted).
  R3  No dynamic-code sinks: eval(), new Function(), document.write(),
      string-form setTimeout/setInterval, javascript: URLs, and React's
      dangerouslySetInnerHTML.
  R4  Untrusted values (form .value, file names, LLM output, URL/storage data)
      never reach an HTML sink (innerHTML / outerHTML / insertAdjacentHTML)
      unless wrapped in esc(...).
  R5  HTML-sink wrapper functions (e.g. the chat `add(cls, html)` helper) are
      only called with esc(...) or a plain string literal as their html arg.
  R6  The escape helper `esc` exists and escapes all five HTML metacharacters.
  R7  No model/API credentials in client code (keys belong behind a backend).
  R8  The app's TypeScript writes no HTML strings at all: no innerHTML /
      outerHTML assignment, insertAdjacentHTML or createContextualFragment.
      React renders markup; behaviour code builds elements and sets
      textContent (web/lib/studio/dom.ts). R4-R6 remain for any HTML fixture.

Usage:  python3 scripts/check_site.py [path ...]    (default: the web/ app sources)
Exit 0 = clean, 1 = violations (printed as file:line: rule: message).
"""
from __future__ import annotations

import pathlib
import re
import sys
from dataclasses import dataclass

ROOT = pathlib.Path(__file__).resolve().parent.parent

# Hosts allowed to serve executable script. Adding one is a security-posture
# change (GOVERNANCE.md §3) — update the change log in the same commit.
# Empty since the move to npm + Vite (2026-12-21): the site loads nothing from
# another origin.
SCRIPT_HOSTS: set[str] = set()
STYLE_HOSTS: set[str] = set()

# Functions in the site whose argument is written into the DOM as HTML.
SINK_WRAPPERS = {"add": 1}  # name -> index of the html argument

# Expressions that carry data from outside the author's control.
TAINT = [
    (re.compile(r"\.value\b(?!\s*(\?|===?|!==?|\|\||&&))"), "form field .value"),
    (re.compile(r"\.files\b"), "uploaded file list"),
    (re.compile(r"\b(f|file)\.name\b"), "uploaded file name"),
    (re.compile(r"\.dataTransfer\b"), "drag-and-drop data"),
    (re.compile(r"\blocalStorage\b|\bsessionStorage\b"), "browser storage"),
    (re.compile(r"\blocation\.(hash|search|href)\b|\bdocument\.(URL|referrer|cookie)\b"), "URL/cookie data"),
    (re.compile(r"\.text\b"), "LLM / network response text"),
    (re.compile(r"\bhist\b"), "chat history"),
]

DANGEROUS = [
    (re.compile(r"(?<![\w.$])eval\s*\("), "eval()"),
    (re.compile(r"\bnew\s+Function\s*\("), "new Function()"),
    (re.compile(r"\bdocument\.write(ln)?\s*\("), "document.write()"),
    (re.compile(r"\bset(Timeout|Interval)\s*\(\s*['\"`]"), "string-form setTimeout/setInterval"),
    (re.compile(r"\bdangerouslySetInnerHTML\b"), "dangerouslySetInnerHTML"),
    (re.compile(r"""href\s*=\s*['"]\s*javascript:""", re.I), "javascript: URL"),
]

HTML_SINK = re.compile(r"\.(innerHTML|outerHTML)\s*\+?=(?!=)|\.(insertAdjacentHTML|createContextualFragment)\s*\(")

SECRETS = [
    (re.compile(r"sk-ant-[A-Za-z0-9_-]{10,}"), "Anthropic API key"),
    (re.compile(r"\bsk-[A-Za-z0-9]{20,}"), "OpenAI-style API key"),
    (re.compile(r"\bgsk_[A-Za-z0-9]{20,}"), "Groq API key"),
    (re.compile(r"\bAIza[0-9A-Za-z_-]{30,}"), "Google API key"),
    (re.compile(r"['\"]x-api-key['\"]", re.I), "x-api-key header in client code"),
]


@dataclass
class Violation:
    path: str
    line: int
    rule: str
    msg: str

    def __str__(self) -> str:
        return f"{self.path}:{self.line}: {self.rule}: {self.msg}"


# --------------------------------------------------------------------------
# Minimal JS expression scanner: finds where an expression ends, respecting
# strings, template literals (with nested ${}), regex literals and brackets.
# --------------------------------------------------------------------------
_REGEX_PREV = set("(,=:[!&|?{};+-*%<>~^")


def _skip_string(s: str, i: int) -> int:
    q = s[i]
    i += 1
    while i < len(s):
        c = s[i]
        if c == "\\":
            i += 2
            continue
        if c == q:
            return i + 1
        if c == "\n":
            return i
        i += 1
    return i


def _skip_regex(s: str, i: int) -> int:
    i += 1
    in_class = False
    while i < len(s):
        c = s[i]
        if c == "\\":
            i += 2
            continue
        if c == "[":
            in_class = True
        elif c == "]":
            in_class = False
        elif c == "/" and not in_class:
            i += 1
            while i < len(s) and s[i].isalpha():
                i += 1
            return i
        elif c == "\n":
            return i
        i += 1
    return i


def _skip_template(s: str, i: int) -> int:
    i += 1
    while i < len(s):
        c = s[i]
        if c == "\\":
            i += 2
            continue
        if c == "`":
            return i + 1
        if c == "$" and i + 1 < len(s) and s[i + 1] == "{":
            i = scan_expr(s, i + 2, stop="}") + 1
            continue
        i += 1
    return i


def _prev_sig(s: str, i: int) -> str:
    j = i - 1
    while j >= 0 and s[j] in " \t\r\n":
        j -= 1
    return s[j] if j >= 0 else ""


def scan_expr(s: str, i: int, stop: str = ";") -> int:
    """Return index of the char that ends the expression starting at i.

    Ends at a depth-0 char in `stop`, or at an unmatched closing bracket.
    """
    depth = 0
    while i < len(s):
        c = s[i]
        if c in "'\"":
            i = _skip_string(s, i)
            continue
        if c == "`":
            i = _skip_template(s, i)
            continue
        if c == "/" and i + 1 < len(s) and s[i + 1] == "/":
            nl = s.find("\n", i)
            i = len(s) if nl < 0 else nl
            continue
        if c == "/" and i + 1 < len(s) and s[i + 1] == "*":
            end = s.find("*/", i + 2)
            i = len(s) if end < 0 else end + 2
            continue
        if c == "/" and (_prev_sig(s, i) in _REGEX_PREV or _prev_sig(s, i) == ""):
            i = _skip_regex(s, i)
            continue
        if c in "([{":
            depth += 1
        elif c in ")]}":
            if depth == 0:
                return i
            depth -= 1
        elif depth == 0 and c in stop:
            return i
        i += 1
    return i


def strip_escaped(expr: str) -> str:
    """Remove every esc(...) call — its output is HTML-safe by construction."""
    out = []
    i = 0
    for m in re.finditer(r"(?<![\w.$])esc\s*\(", expr):
        if m.start() < i:
            continue
        out.append(expr[i : m.start()])
        end = scan_expr(expr, m.end(), stop="")
        out.append("ESCAPED")
        i = end + 1
    out.append(expr[i:])
    return "".join(out)


def _line_of(text: str, idx: int) -> int:
    return text.count("\n", 0, idx) + 1


def _scripts(html: str):
    """Yield (offset, body) for each inline <script> block."""
    for m in re.finditer(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S | re.I):
        yield m.start(1), m.group(1)


def check_html(path: pathlib.Path) -> list[Violation]:
    rel = str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path)
    html = path.read_text(encoding="utf-8")
    if path.suffix in {".js", ".mjs", ".ts", ".tsx"}:
        # A JS module is one script; wrap it so the same rules apply unchanged.
        html = "<script>" + html + "</script>"
    v: list[Violation] = []

    # R1 / R2 — external resources
    for m in re.finditer(r"<script\b[^>]*\bsrc=[\"']([^\"']+)[\"'][^>]*>", html, re.I):
        tag, url = m.group(0), m.group(1)
        ln = _line_of(html, m.start())
        host = re.match(r"https://([^/]+)/", url)
        if not url.startswith("https://") and url.startswith(("http:", "//")):
            v.append(Violation(rel, ln, "R1", f"script over insecure/protocol-relative URL: {url}"))
        elif host and host.group(1) not in SCRIPT_HOSTS:
            v.append(Violation(rel, ln, "R1", f"script host not allow-listed: {host.group(1)}"))
        if host and not re.search(r"\bintegrity=[\"']sha(384|512)-[A-Za-z0-9+/=]{40,}[\"']", tag):
            v.append(Violation(rel, ln, "R1", f"external script without SRI integrity: {url}"))
        if host and "crossorigin=" not in tag:
            v.append(Violation(rel, ln, "R1", f"external script without crossorigin: {url}"))
    for m in re.finditer(r"<link\b[^>]*rel=[\"']stylesheet[\"'][^>]*>", html, re.I):
        href = re.search(r"href=[\"']([^\"']+)", m.group(0))
        if href and href.group(1).startswith(("http", "//")):
            host = re.match(r"https://([^/]+)/", href.group(1))
            if not host or host.group(1) not in STYLE_HOSTS:
                v.append(Violation(rel, _line_of(html, m.start()), "R2",
                                   f"stylesheet host not allow-listed: {href.group(1)}"))

    # R3 — javascript: URLs anywhere in markup
    for rx, name in DANGEROUS[5:]:
        for m in rx.finditer(html):
            v.append(Violation(rel, _line_of(html, m.start()), "R3", name))

    # R7 — credentials anywhere in the file
    for rx, name in SECRETS:
        for m in rx.finditer(html):
            v.append(Violation(rel, _line_of(html, m.start()), "R7", f"possible {name} in client code"))

    # R8 — no HTML sinks at all in the app's TypeScript
    if path.suffix in {".ts", ".tsx"}:
        for m in HTML_SINK.finditer(html):
            v.append(Violation(rel, _line_of(html, m.start()), "R8",
                               f"HTML sink {m.group(0).strip('.( =')}: render with React or build elements and set textContent"))

    esc_ok = False
    for off, js in _scripts(html):
        # R3 — dynamic code
        for rx, name in DANGEROUS[:5]:
            for m in rx.finditer(js):
                v.append(Violation(rel, _line_of(html, off + m.start()), "R3", name))

        # R6 — escape helper
        mdef = re.search(r"\besc\s*=\s*s\s*=>\s*String\(s\)\.replace\(/\[([^\]]*)\]/g", js)
        if mdef and all(ch in mdef.group(1) for ch in "&<>\"'"):
            esc_ok = True

        # R4 — taint into HTML sinks
        sinks = []
        for m in re.finditer(r"\.(innerHTML|outerHTML)\s*(\+?=)(?!=)", js):
            end = scan_expr(js, m.end(), stop=";,")
            sinks.append((m.start(), m.group(1), js[m.end():end]))
        for m in re.finditer(r"\.insertAdjacentHTML\s*\(", js):
            end = scan_expr(js, m.end(), stop="")
            sinks.append((m.start(), "insertAdjacentHTML", js[m.end():end]))
        # R5 — wrapper calls
        for name, argi in SINK_WRAPPERS.items():
            for m in re.finditer(rf"(?<![\w.$]){name}\s*\(", js):
                # skip the definition `const add=(cls,html)=>`
                if re.match(r"\s*\w+\s*,\s*\w+\s*\)\s*=>", js[m.end():]):
                    continue
                end = scan_expr(js, m.end(), stop="")
                args, depth_i = [], m.end()
                while True:
                    e = scan_expr(js, depth_i, stop=",")
                    args.append(js[depth_i:e].strip())
                    if e >= end or js[e] != ",":
                        break
                    depth_i = e + 1
                if len(args) <= argi:
                    continue
                arg = args[argi]
                if not (re.match(r"^(['\"]).*\1$", arg, re.S) or arg.startswith("esc(")):
                    v.append(Violation(rel, _line_of(html, off + m.start()), "R5",
                                       f"{name}() html argument must be esc(...) or a literal, got: {arg[:60]}"))
                sinks.append((m.start(), f"{name}()", arg))
        for pos, kind, expr in sinks:
            residue = strip_escaped(expr)
            for rx, label in TAINT:
                hit = rx.search(residue)
                if hit:
                    v.append(Violation(rel, _line_of(html, off + pos), "R4",
                                       f"{label} reaches {kind} without esc(): ...{residue[max(0, hit.start()-30):hit.end()+10]}..."))
                    break

    if "<script" in html and not esc_ok and re.search(r"innerHTML|insertAdjacentHTML", html):
        v.append(Violation(rel, 1, "R6", "esc() helper missing or does not escape & < > \" '"))
    return v


def default_paths() -> list[pathlib.Path]:
    web = ROOT / "web"
    files = [web / "proxy.ts"]
    for sub in ("app", "components", "lib"):
        files += [p for p in (web / sub).rglob("*") if p.suffix in {".ts", ".tsx"}]
    return sorted(files)


def main(argv: list[str]) -> int:
    paths = [pathlib.Path(p).resolve() for p in argv] or default_paths()
    if not paths:
        print("check_site: no HTML files found", file=sys.stderr)
        return 1
    violations = [x for p in paths for x in check_html(p)]
    for x in violations:
        print(x)
    print(f"check_site: {len(paths)} file(s), {len(violations)} violation(s)")
    return 1 if violations else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
