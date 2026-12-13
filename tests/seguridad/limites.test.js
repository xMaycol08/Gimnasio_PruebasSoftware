// CP-SYS-09 y CP-SYS-10: límite de tamaño del cuerpo y errores de rango de PostgreSQL.
// CP-SEG-ZAP-01 (fase 6): texto con el carácter NUL (22021) responde 400.
const path = require('path');
const request = require('supertest');
const crearApp = require('../../src/app');
const { manejadorErrores } = require('../../src/shared/manejadorErrores');
const { cabeceraAuth } = require('../helpers/token');

jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

const respuestaFalsa = () => {
  const res = { status: jest.fn(() => res), json: jest.fn(() => res) };
  return res;
};

describe('límites de entrada', () => {
  test('un cuerpo de más de 10 kb responde 413 en JSON (CP-SYS-09)', async () => {
    const app = crearApp({ directorioModulos: path.join(__dirname, '../fixtures/modulos') });
    const res = await request(app)
      .post('/api/ejemplo')
      .set(cabeceraAuth())
      .send({ relleno: 'x'.repeat(11 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'El cuerpo de la petición es demasiado grande' });
  });

  test.each([
    ['22003', 'número fuera del rango de INTEGER'],
    ['22P02', 'texto que no se puede convertir al tipo'],
    // Fase 6 (OWASP ZAP): un texto con el carácter NUL (\u0000) hacía fallar a PostgreSQL con 22021
    ['22021', 'secuencia de bytes inválida (carácter NUL)'],
  ])('el error %s de PostgreSQL (%s) responde 400 y no 500 (CP-SYS-10)', (codigo) => {
    const res = respuestaFalsa();
    manejadorErrores(Object.assign(new Error('pg'), { code: codigo }), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('el mensaje del 400 por carácter NUL no expone el error de PostgreSQL (CP-SEG-ZAP-01)', () => {
    const res = respuestaFalsa();
    const err = Object.assign(new Error('invalid byte sequence for encoding "UTF8": 0x00'), { code: '22021' });
    manejadorErrores(err, {}, res, jest.fn());
    expect(res.json).toHaveBeenCalledWith({ error: 'Un texto contiene caracteres no permitidos' });
  });
});
