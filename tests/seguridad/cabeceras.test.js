// CP-SYS-06: cabeceras de seguridad en todas las respuestas.
const path = require('path');
const request = require('supertest');
const crearApp = require('../../src/app');

jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

describe('cabeceras de seguridad (helmet)', () => {
  const app = crearApp({ directorioModulos: path.join(__dirname, '../fixtures/modulos') });

  test.each(['/health', '/no-existe', '/api/ejemplo'])('%s no expone X-Powered-By y envía nosniff', async (ruta) => {
    const res = await request(app).get(ruta);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('CSP restrictiva para una API que solo devuelve JSON', async () => {
    const res = await request(app).get('/health');
    const csp = res.headers['content-security-policy'];
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'none'");
    expect(csp).toContain("form-action 'none'");
  });

  test('otras cabeceras: no-referrer, DENY y CORP same-origin', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['cross-origin-resource-policy']).toBe('same-origin');
  });
});
