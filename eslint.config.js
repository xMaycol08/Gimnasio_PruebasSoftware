const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  {
    // Ignores globales (fase 7, CI): el lint del back solo revisa el código del back. frontend/ tiene
    // su propio eslint.config.js con typescript-eslint (instalado solo en frontend/node_modules) y se
    // revisa con `ng lint`; e2e/ es TypeScript de Playwright; pruebas/ son planes y scripts de JMeter
    // y ZAP. Sin esto, ESLint 10 entra en frontend/, carga su config y en el CI falla con
    // "Cannot find module 'typescript-eslint'".
    ignores: [
      'node_modules/',
      'coverage/',
      '.scannerwork/',
      'reporte-verificacion/',
      'frontend/**',
      'e2e/**',
      'pruebas/**',
      'docs/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      curly: ['error', 'all'],
      semi: ['error', 'always'],
      quotes: ['error', 'single', { avoidEscape: true }],
    },
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: { globals: { ...globals.jest } },
  },
];
