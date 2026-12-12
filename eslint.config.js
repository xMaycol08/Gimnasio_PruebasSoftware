const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  {
    ignores: [
      'node_modules/',
      'coverage/',
      '.scannerwork/',
      'reporte-verificacion/',
      // Front-end Angular: dependencias, compilados, caché y cobertura (su lint es aparte).
      'frontend/node_modules/',
      'frontend/dist/',
      'frontend/.angular/',
      'frontend/coverage/',
      // E2E (Playwright): reportes, trazas y resultados generados.
      'e2e/playwright-report*/',
      'e2e/test-results*/',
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
