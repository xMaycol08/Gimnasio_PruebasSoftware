// CP-SYS-07 y CP-SYS-08: CORS restringido al origen del front.
const path = require('path');
const request = require('supertest');
const crearApp = require('../../src/app');

jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

const MODULOS = path.join(__dirname, '../fixtures/modulos');

describe('CORS', () => {
  const original = process.env.CORS_ORIGIN;
  afterEach(() => {
    if (original === undefined) {
      delete process.env.CORS_ORIGIN;
    } else {
      process.env.CORS_ORIGIN = original;
    }
  });

  test('preflight desde el front (localhost:4200) se permite (CP-SYS-08)', async () => {
    // Arrange
    delete process.env.CORS_ORIGIN;
    const app = crearApp({ directorioModulos: MODULOS });
    // Act
    const res = await request(app)
      .options('/api/ejemplo')
      .set('Origin', 'http://localhost:4200')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');
    // Assert
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:4200');
    expect(res.headers['access-control-allow-headers']).toBe('Content-Type,Authorization');
    expect(res.headers['access-control-allow-methods']).toBe('GET,POST,PUT,PATCH,DELETE');
  });

  test('un origen no permitido no recibe Access-Control-Allow-Origin (CP-SYS-07)', async () => {
    delete process.env.CORS_ORIGIN;
    const app = crearApp({ directorioModulos: MODULOS });
    const res = await request(app).get('/health').set('Origin', 'http://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('CORS_ORIGIN cambia el origen permitido', async () => {
    process.env.CORS_ORIGIN = 'https://front.gimnasio.example';
    const app = crearApp({ directorioModulos: MODULOS });

    const permitido = await request(app).get('/health').set('Origin', 'https://front.gimnasio.example');
    const anterior = await request(app).get('/health').set('Origin', 'http://localhost:4200');

    expect(permitido.headers['access-control-allow-origin']).toBe('https://front.gimnasio.example');
    expect(anterior.headers['access-control-allow-origin']).toBeUndefined();
  });
});
