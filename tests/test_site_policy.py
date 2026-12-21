"""Security-invariant tests for the Mark website (stdlib unittest, no deps).

The test named `test_user_input_never_reaches_html_unescaped` is LOAD-BEARING:
CI runs it by name and fails if it is missing or renamed (SECURITY_CICD_FRAMEWORK
§2). It proves both that the real site is clean and that the checker still
catches the XSS patterns it exists to stop — a checker that silently stopped
detecting anything would otherwise look "green".
"""
from __future__ import annotations

import importlib.util
import pathlib
import sys
import tempfile
import textwrap
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location("check_site", ROOT / "scripts" / "check_site.py")
check_site = importlib.util.module_from_spec(_spec)
sys.modules["check_site"] = check_site  # dataclasses resolve the module by name
_spec.loader.exec_module(check_site)

ESC = """const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));"""
SRI = 'integrity="sha384-' + "A" * 64 + '" crossorigin="anonymous"'


def run(body: str, head: str = "") -> list:
    html = f"<!DOCTYPE html><html><head>{head}</head><body><script>\n{ESC}\n{textwrap.dedent(body)}\n</script></body></html>"
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / "t.html"
        p.write_text(html, encoding="utf-8")
        return check_site.check_html(p)


def rules(vs) -> set:
    return {v.rule for v in vs}


class SitePolicyTests(unittest.TestCase):
    # ---- the real site -------------------------------------------------
    def test_real_site_is_clean(self):
        pages = check_site.default_paths()
        self.assertTrue(pages, "no site sources found")
        vs = [v for p in pages for v in check_site.check_html(p)]
        self.assertEqual(vs, [], "\n".join(map(str, vs)))

    # ---- LOAD-BEARING: name is referenced by .github/workflows/ci.yml ----
    def test_user_input_never_reaches_html_unescaped(self):
        # 1) the real site passes R4/R5
        sources = check_site.default_paths()
        self.assertTrue(any(p.name == "chat.ts" and p.parent.name == "studio" for p in sources), "lib/studio/chat.ts not scanned")
        for p in sources:
            bad = [v for v in check_site.check_html(p) if v.rule in {"R4", "R5", "R6"}]
            self.assertEqual(bad, [], "\n".join(map(str, bad)))
        # 2) the checker still catches every taint source it claims to
        hostile = [
            "$('out').innerHTML=`<b>${$('name').value}</b>`;",
            "$('out').innerHTML='Hi '+$('name').value;",
            "el.insertAdjacentHTML('beforeend',`<i>${f.name}</i>`);",
            "el.innerHTML=r.text;",
            "el.innerHTML=localStorage.getItem('x');",
            "el.innerHTML=location.hash.slice(1);",
            "el.outerHTML=`<p>${e.dataTransfer.getData('text')}</p>`;",
            "el.innerHTML+=input.files[0].name;",
        ]
        for snippet in hostile:
            with self.subTest(snippet=snippet):
                self.assertIn("R4", rules(run(snippet)), f"checker missed: {snippet}")
        # 3) escaped / condition-only uses are accepted
        safe = [
            "$('out').innerHTML=`<b>${esc($('name').value)}</b>`;",
            "$('d').innerHTML=`Thanks${$('n').value?', '+esc($('n').value):''}`;",
            "$('o').innerHTML=`<b>${esc($('t').value||'Your headline')}</b>`;",
            "m.textContent=r.text;",
        ]
        for snippet in safe:
            with self.subTest(snippet=snippet):
                self.assertNotIn("R4", rules(run(snippet)), f"false positive: {snippet}")

    def test_sink_wrapper_requires_escape(self):
        base = "const add=(cls,html)=>{const m=document.createElement('div');m.innerHTML=html;return m};\n"
        self.assertIn("R5", rules(run(base + "add('u',q);")))
        self.assertNotIn("R5", rules(run(base + "add('u',esc(q));")))
        self.assertNotIn("R5", rules(run(base + "add('b','Thinking…');")))

    def test_dynamic_code_sinks_rejected(self):
        for snippet in ["eval(x);", "new Function('a','return a')(1);", "document.write('<p>');",
                        "setTimeout('alert(1)',10);"]:
            with self.subTest(snippet=snippet):
                self.assertIn("R3", rules(run(snippet)))
        self.assertIn("R3", rules(run("", head='<a href="javascript:alert(1)">x</a>')))
        self.assertIn("R3", rules(run("const x = <div dangerouslySetInnerHTML={{ __html: h }} />;")))

    def test_no_third_party_scripts_or_styles(self):
        # Libraries are bundled from npm; any external origin is rejected, even a
        # well-known CDN with SRI. A new origin is a governance change.
        for tag in [
            f'<script src="https://cdnjs.cloudflare.com/ajax/libs/x/1/x.min.js" {SRI}></script>',
            '<script src="https://cdn.jsdelivr.net/npm/x@1/x.js"></script>',
            f'<script src="https://evil.example.com/x.js" {SRI}></script>',
        ]:
            with self.subTest(tag=tag):
                self.assertIn("R1", rules(run("", head=tag)))
        self.assertNotIn("R1", rules(run("", head='<script type="module" src="/src/main.js"></script>')))
        css = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X">'
        self.assertIn("R2", rules(run("", head=css)))

    def test_escape_helper_must_cover_all_metacharacters(self):
        weak = "<!DOCTYPE html><script>const esc=s=>String(s).replace(/[<>]/g,c=>c);el.innerHTML='x';</script>"
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "t.html"
            p.write_text(weak, encoding="utf-8")
            self.assertIn("R6", rules(check_site.check_html(p)))

    def test_app_typescript_has_no_html_sinks(self):
        for snippet in ["el.innerHTML = '<b>x</b>';", "el.outerHTML = s;", "el.insertAdjacentHTML('beforeend', s);",
                        "r.createContextualFragment(s);", "el.innerHTML += esc(s);"]:
            with self.subTest(snippet=snippet), tempfile.TemporaryDirectory() as d:
                p = pathlib.Path(d) / "t.ts"
                p.write_text(snippet, encoding="utf-8")
                self.assertIn("R8", rules(check_site.check_html(p)))
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "t.ts"
            p.write_text("el.textContent = s; if (a.innerHTML === b) {}", encoding="utf-8")
            self.assertNotIn("R8", rules(check_site.check_html(p)))

    def test_no_model_keys_in_client_code(self):
        self.assertIn("R7", rules(run("const k='sk-ant-api03-" + "x" * 30 + "';")))
        self.assertIn("R7", rules(run("fetch(u,{headers:{'x-api-key':k}});")))


if __name__ == "__main__":
    unittest.main()
