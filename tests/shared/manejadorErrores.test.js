// Corrección parcial 1: pruebas del manejador central de errores, incluida la traducción
// de los errores de PostgreSQL 23514 (CHECK) y 22001 (longitud) a HTTP 400.
const request = require('supertest');
const express = require('express');
const { manejadorErrores, noEncontrado } = require('../../src/shared/manejadorErrores');
const { ErrorConflicto } = require('../../src/shared/errores');

const crearApp = (error) => {
  const app = express();
  app.use(express.json());
  app.post('/falla', () => {
    throw error;
  });
  app.use(noEncontrado);
  app.use(manejadorErrores);
  return app;
};

const errorPg = (code) => Object.assign(new Error(`error pg ${code}`), { code });

describe('manejadorErrores', () => {
  let espiaConsola;

  beforeEach(() => {
    espiaConsola = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    espiaConsola.mockRestore();
  });

  test('traduce 23514 (violación de CHECK) a 400', async () => {
    const res = await request(crearApp(errorPg('23514'))).post('/falla');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/restricción/);
    expect(espiaConsola).not.toHaveBeenCalled();
  });

  test('traduce 22001 (valor demasiado largo) a 400', async () => {
    const res = await request(crearApp(errorPg('22001'))).post('/falla');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/longitud/);
  });

  test('otro código de PostgreSQL sigue siendo 500', async () => {
    const res = await request(crearApp(errorPg('08006'))).post('/falla');
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Error interno del servidor');
    expect(espiaConsola).toHaveBeenCalled();
  });

  test('un error sin código es 500', async () => {
    const res = await request(crearApp(new Error('inesperado'))).post('/falla');
    expect(res.status).toBe(500);
  });

  test('respeta el estado de un ErrorApp', async () => {
    const res = await request(crearApp(new ErrorConflicto('repetido'))).post('/falla');
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('repetido');
  });

  test('JSON mal formado es 400', async () => {
    const res = await request(crearApp(new Error('no se usa')))
      .post('/falla')
      .set('Content-Type', 'application/json')
      .send('{"mal":');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/JSON/);
  });

  test('ruta inexistente es 404', async () => {
    const res = await request(crearApp(new Error('no se usa'))).get('/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Ruta no encontrada: GET /no-existe');
  });
});
