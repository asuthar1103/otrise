import js from '@eslint/js';
import globals from 'globals';
import html from 'eslint-plugin-html';

export default [
  // support.js is a generated runtime bundle; node_modules and test output are not ours.
  { ignores: ['support.js', 'node_modules/**', 'test-results/**', 'playwright-report/**'] },
  js.configs.recommended,
  {
    // Site code: plain browser scripts (no modules).
    files: ['otrise-data.js', 'index.html'],
    plugins: { html },
    settings: {
      // The game logic lives in <script type="text/x-dc">; lint it like normal JS.
      'html/javascript-mime-types': ['text/javascript', 'text/x-dc'],
    },
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, DCLogic: 'readonly' },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^Component$', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  {
    // Tooling: CI scripts and Playwright tests run in Node as ES modules.
    files: ['scripts/**/*.mjs', 'tests/**/*.{js,mjs}', '*.config.{js,mjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      // Tests also pass callbacks to page.evaluate(), which run in the browser.
      globals: { ...globals.node, ...globals.browser },
    },
  },
];
