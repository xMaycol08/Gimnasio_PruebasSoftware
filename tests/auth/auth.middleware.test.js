// CP-AUTH-05 a 08: el middleware exige un JWT válido en /api/* salvo el login.
const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { autenticar } = require('../../src/modules/auth/auth.middleware');
const { manejadorErrores } = require('../../src/shared/manejadorErrores');
const { tokenDePrueba } = require('../helpers/token');

const crearApp = () => {
  const app = express();
  app.use('/api', autenticar);
  app.get('/api/privado', (req, res) => res.json({ usuario: req.usuario }));
  app.post('/api/auth/login', (_req, res) => res.json({ publico: true }));
  app.use(manejadorErrores);
  return app;
};

describe('auth.middleware: autenticar', () => {
  const app = crearApp();

  test('sin cabecera Authorization responde 401 (CP-AUTH-05)', async () => {
    const res = await request(app).get('/api/privado');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Se requiere autenticación');
  });

  test.each(['Basic YWRtaW46Y2xhdmU=', 'Bearer', 'Bearer ', 'token-suelto'])(
    'con un esquema distinto de Bearer o vacío responde 401: %p',
    async (valor) => {
      const res = await request(app).get('/api/privado').set('Authorization', valor);
      expect(res.status).toBe(401);
    }
  );

  test('con un token manipulado responde 401 (CP-AUTH-06)', async () => {
    const res = await request(app).get('/api/privado').set('Authorization', `Bearer ${tokenDePrueba()}x`);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Token inválido o expirado');
  });

  test('con un token expirado responde 401 (CP-AUTH-07)', async () => {
    const vencido = jwt.sign({ sub: '1', exp: Math.floor(Date.now() / 1000) - 1 }, process.env.JWT_SECRET);
    const res = await request(app).get('/api/privado').set('Authorization', `Bearer ${vencido}`);
    expect(res.status).toBe(401);
  });

  test('con un token válido deja pasar y expone el usuario (CP-AUTH-08)', async () => {
    const res = await request(app).get('/api/privado').set('Authorization', `bearer ${tokenDePrueba()}`);
    expect(res.status).toBe(200);
    expect(res.body.usuario).toMatchObject({ sub: '1', rol: 'admin' });
  });

  test('el login no exige token', async () => {
    const res = await request(app).post('/api/auth/login');
    expect(res.status).toBe(200);
  });
});
