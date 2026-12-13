const moduloAuth = require('../../src/modules/auth');

describe('módulo auth', () => {
  test('exporta basePath, router y el middleware', () => {
    expect(moduloAuth.basePath).toBe('/api/auth');
    expect(typeof moduloAuth.router).toBe('function');
    expect(typeof moduloAuth.autenticar).toBe('function');
  });
});
