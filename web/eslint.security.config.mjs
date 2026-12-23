// Security-only lint (SECURITY_CICD_FRAMEWORK §3). Run with --no-inline-config so
// no source file can switch a rule off with an eslint-disable comment.
import globals from 'globals';
import tseslint from 'typescript-eslint';
import security from 'eslint-plugin-security';
import noUnsanitized from 'eslint-plugin-no-unsanitized';

export default [
  { ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'] },
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { security, 'no-unsanitized': noUnsanitized, '@typescript-eslint': tseslint.plugin },
    rules: {
      ...security.configs.recommended.rules,
      // Off everywhere: flags every obj[key] lookup (100+ hits on plain array
      // indexing) and is a known false-positive generator. Prototype pollution
      // needs attacker-controlled keys; the site has none.
      'security/detect-object-injection': 'off',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-unsanitized/method': 'error',
      'no-unsanitized/property': ['error', { escape: { methods: ['esc'] } }],
      // React's raw-HTML escape hatch is banned outright: render text, not HTML.
      'no-restricted-syntax': [
        'error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'dangerouslySetInnerHTML is banned (SECURITY.md §2.4).' },
      ],
      // Type-checking opt-outs are banned except in the legacy module (see below).
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-nocheck': true, 'ts-ignore': true, 'ts-expect-error': 'allow-with-description' }],
    },
  },
  // Node test files read fixed build-output paths: not user input.
  {
    files: ['tests/**/*.mjs'],
    rules: { 'security/detect-non-literal-fs-filename': 'off', 'security/detect-child-process': 'off' },
  },
  // ---- Narrow, reviewed exception: the legacy behaviour module only --------
  // lib/studio.ts is the original site script moved verbatim (~45 HTML templates
  // built from author-written constants). It is the one file allowed to skip
  // type-checking and the no-unsanitized rules; scripts/check_site.py's taint
  // rules are its XSS gate, and the CSP blocks injected scripts regardless.
  // New code never goes here. Removal: ROADMAP P1.5 (port into React components).
  {
    files: ['lib/studio.ts'],
    rules: {
      'no-unsanitized/property': 'off',
      'no-unsanitized/method': 'off',
      'security/detect-non-literal-regexp': 'off',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-nocheck': false, 'ts-ignore': true }],
    },
  },
];
