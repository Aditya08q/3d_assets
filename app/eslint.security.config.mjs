// Security-only lint (SECURITY_CICD_FRAMEWORK §3). Run with --no-inline-config so
// no source file can switch a rule off with an eslint-disable comment.
import globals from 'globals';
import security from 'eslint-plugin-security';
import noUnsanitized from 'eslint-plugin-no-unsanitized';

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { security, 'no-unsanitized': noUnsanitized },
    rules: {
      ...security.configs.recommended.rules,
      // Off everywhere: flags every obj[key] lookup (100+ hits on plain array
      // indexing here) and is a known false-positive generator. Prototype
      // pollution needs attacker-controlled keys; the site has none.
      'security/detect-object-injection': 'off',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-unsanitized/method': 'error',
      'no-unsanitized/property': ['error', { escape: { methods: ['esc'] } }],
    },
  },
  // Node test files read fixed build-output paths under app/: not user input.
  {
    files: ['tests/**/*.js'],
    rules: { 'security/detect-non-literal-fs-filename': 'off' },
  },
  // ---- Narrow, reviewed exception: the legacy site.js only ----------------
  // site.js renders ~45 HTML templates from author-written constants (service
  // lists, prices, map data, translations). no-unsanitized cannot tell those
  // from user input, so it is relaxed for THIS FILE ONLY. The XSS gate for it is
  // scripts/check_site.py (taint-aware: form values, file names, storage, URL,
  // LLM text must pass through esc()) plus the load-bearing CI test. Every other
  // file, including any new module, gets the full rule set. Removal: ROADMAP P1.5.
  {
    files: ['src/site.js'],
    rules: {
      'no-unsanitized/property': 'off',
      'no-unsanitized/method': 'off',
      'security/detect-non-literal-regexp': 'off', // regexes built from the static EN→HI table
    },
  },
];
