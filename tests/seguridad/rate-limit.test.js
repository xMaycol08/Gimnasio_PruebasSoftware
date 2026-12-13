// CP-AUTH-09: límite de peticiones en el login y general. Aquí se activa a propósito.
const path = require('path');
const request = require('supertest');
const db = require('../../src/config/db');
const crearApp = require('../../src/app');
const { cabeceraAuth } = require('../helpers/token');

jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

const VARIABLES = ['RATE_LIMIT_ENABLED', 'RATE_LIMIT_MAX', 'RATE_LIMIT_LOGIN_MAX'];
const LOGIN_MALO = { email: 'nadie@gimnasio.local', password: 'clave-incorrecta-1' };

describe('rate limit', () => {
  const original = Object.fromEntries(VARIABLES.map((v) => [v, process.env[v]]));

  beforeEach(() => db.query.mockResolvedValue({ rows: [] }));
  // process.env convierte undefined en el texto "undefined": las variables ausentes se borran.
  afterEach(() => {
    for (const [variable, valor] of Object.entries(original)) {
      if (valor === undefined) {
        delete process.env[variable];
      } else {
        process.env[variable] = valor;
      }
    }
  });

  test('el login se bloquea con 429 al superar el límite de intentos fallidos', async () => {
    // Arrange
    Object.assign(process.env, { RATE_LIMIT_ENABLED: 'true', RATE_LIMIT_LOGIN_MAX: '2' });
    const app = crearApp();
    // Act
    const respuestas = [];
    for (let i = 0; i < 3; i++) {
      respuestas.push(await request(app).post('/api/auth/login').send(LOGIN_MALO));
    }
    // Assert
    expect(respuestas.map((r) => r.status)).toEqual([401, 401, 429]);
    expect(respuestas[2].body).toEqual({ error: 'Demasiadas peticiones, intenta de nuevo más tarde' });
    expect(respuestas[2].headers['retry-after']).toBeDefined();
  });

  test('el límite general responde 429 en /api', async () => {
    Object.assign(process.env, { RATE_LIMIT_ENABLED: 'true', RATE_LIMIT_MAX: '2' });
    const app = crearApp({ directorioModulos: path.join(__dirname, '../fixtures/modulos') });

    const estados = [];
    for (let i = 0; i < 3; i++) {
      estados.push((await request(app).get('/api/ejemplo').set(cabeceraAuth())).status);
    }

    expect(estados).toEqual([200, 200, 429]);
  });

  test('con RATE_LIMIT_ENABLED=false nunca responde 429 (perfil JMeter)', async () => {
    Object.assign(process.env, { RATE_LIMIT_ENABLED: 'false', RATE_LIMIT_LOGIN_MAX: '1' });
    const app = crearApp();

    const estados = [];
    for (let i = 0; i < 4; i++) {
      estados.push((await request(app).post('/api/auth/login').send(LOGIN_MALO)).status);
    }

    expect(estados).toEqual([401, 401, 401, 401]);
  });
});
