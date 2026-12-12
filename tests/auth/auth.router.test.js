// CP-AUTH-01 a 04 a nivel HTTP, con el servicio simulado.
const express = require('express');
const request = require('supertest');
const crearRouter = require('../../src/modules/auth/auth.router');
const { manejadorErrores } = require('../../src/shared/manejadorErrores');
const { ErrorNoAutenticado, ErrorValidacion } = require('../../src/shared/errores');

const crearApp = (login) => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', crearRouter({ login }));
  app.use(manejadorErrores);
  return app;
};

describe('POST /api/auth/login', () => {
  test('200 con token y expiresIn', async () => {
    const login = jest.fn().mockResolvedValue({ token: 'abc.def.ghi', expiresIn: 3600 });
    const res = await request(crearApp(login))
      .post('/api/auth/login')
      .send({ email: 'admin@gimnasio.local', password: 'clave-de-prueba-1' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ token: 'abc.def.ghi', expiresIn: 3600 });
    expect(login).toHaveBeenCalledWith({ email: 'admin@gimnasio.local', password: 'clave-de-prueba-1' });
  });

  test('400 con datos inválidos', async () => {
    const login = jest.fn().mockRejectedValue(new ErrorValidacion('El correo electrónico no es válido'));
    const res = await request(crearApp(login)).post('/api/auth/login').send({ email: 'x' });
    expect(res.status).toBe(400);
  });

  test('401 con credenciales incorrectas', async () => {
    const login = jest.fn().mockRejectedValue(new ErrorNoAutenticado('Credenciales inválidas'));
    const res = await request(crearApp(login))
      .post('/api/auth/login')
      .send({ email: 'admin@gimnasio.local', password: 'mala-clave-1' });
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Credenciales inválidas' });
  });

  test('sin cuerpo pasa un objeto vacío al servicio', async () => {
    const login = jest.fn().mockRejectedValue(new ErrorValidacion('El correo electrónico es obligatorio'));
    await request(crearApp(login)).post('/api/auth/login');
    expect(login).toHaveBeenCalledWith({});
  });
});
