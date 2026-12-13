// Integración del login (CP-AUTH-01, 02, 05, 08) con el esquema real y la migración 002 en pg-mem.
const request = require('supertest');
const db = require('../../src/config/db');
const crearApp = require('../../src/app');
const { sembrarAdmin } = require('../../src/modules/auth/auth.semilla');
const { crearBaseEnMemoria } = require('./baseEnMemoria');

jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

const ADMIN = { email: 'admin@gimnasio.test', password: 'clave-integracion-1' };

describe('login de principio a fin', () => {
  let app;

  beforeAll(async () => {
    db.query.mockImplementation(crearBaseEnMemoria().query);
    await sembrarAdmin({ ...ADMIN, rondas: 4 });
    app = crearApp();
  });

  test('el admin sembrado inicia sesión y usa el token en la API', async () => {
    const login = await request(app).post('/api/auth/login').send(ADMIN);
    expect(login.status).toBe(200);
    expect(login.body.expiresIn).toBe(3600);

    const clientes = await request(app).get('/api/clientes').set('Authorization', `Bearer ${login.body.token}`);
    expect(clientes.status).toBe(200);
  });

  test('credenciales incorrectas o usuario inexistente: mismo 401', async () => {
    const malaClave = await request(app).post('/api/auth/login').send({ ...ADMIN, password: 'otra-clave-123' });
    const inexistente = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nadie@gimnasio.test', password: ADMIN.password });

    expect(malaClave.status).toBe(401);
    expect(inexistente.status).toBe(401);
    expect(malaClave.body).toEqual(inexistente.body);
  });

  test('sin token la API responde 401 y el health sigue público', async () => {
    expect((await request(app).get('/api/clientes')).status).toBe(401);
    expect((await request(app).get('/api/reportes/asistencia')).status).toBe(401);
    expect((await request(app).get('/health')).status).toBe(200);
  });

  test('la semilla es idempotente sobre la base', async () => {
    await expect(sembrarAdmin({ ...ADMIN, rondas: 4 })).resolves.toBe('sin-cambios');
  });
});
