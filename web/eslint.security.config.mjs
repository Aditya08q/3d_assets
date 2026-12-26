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
      // No HTML strings at all: React renders markup, behaviour code builds
      // elements and sets textContent (lib/studio/dom.ts).
      'no-unsanitized/property': 'error',
      // React's raw-HTML escape hatch is banned outright: render text, not HTML.
      'no-restricted-syntax': [
        'error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'dangerouslySetInnerHTML is banned (SECURITY.md §2.4).' },
        { selector: "AssignmentExpression[left.property.name=/^(innerHTML|outerHTML)$/]", message: 'HTML sinks are banned: build elements with h() and set textContent (lib/studio/dom.ts).' },
        { selector: "CallExpression[callee.property.name=/^(insertAdjacentHTML|createContextualFragment)$/]", message: 'HTML sinks are banned: build elements with h() and set textContent (lib/studio/dom.ts).' },
        { selector: "CallExpression[callee.object.name='document'][callee.property.name=/^write(ln)?$/]", message: 'document.write is banned.' },
      ],
      // Type-checking opt-outs are banned everywhere (no exceptions since the
      // legacy script was ported, ROADMAP P1.5).
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-nocheck': true, 'ts-ignore': true, 'ts-expect-error': 'allow-with-description' }],
    },
  },
  // The shop's file store builds every path from fixed folder names, and the only
  // name that comes from a visitor must match /^[0-9a-f]{32}\.(webp|jpg|png|json)$/
  // (readMedia, covered by tests/shop.server.test.mjs).
  { files: ['lib/shop/server/store.ts'], rules: { 'security/detect-non-literal-fs-filename': 'off' } },
  // Node test files read fixed build-output paths: not user input.
  {
    files: ['tests/**/*.mjs'],
    rules: { 'security/detect-non-literal-fs-filename': 'off', 'security/detect-child-process': 'off' },
  },
];
