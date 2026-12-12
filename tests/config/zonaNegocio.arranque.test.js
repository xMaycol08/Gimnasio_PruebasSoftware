// Fase 7: una APP_TZ mal escrita debe impedir que la API arranque (como JWT_SECRET), en vez de
// fallar con 500 en la primera entrada o reporte.
const crearApp = require('../../src/app');

describe('APP_TZ al crear la app', () => {
  afterEach(() => {
    delete process.env.APP_TZ;
  });

  test('con una zona inválida la app no arranca', () => {
    process.env.APP_TZ = 'Ecuador/Quito';
    expect(() => crearApp()).toThrow('APP_TZ');
  });

  test('con una zona válida arranca', () => {
    process.env.APP_TZ = 'America/Guayaquil';
    expect(() => crearApp()).not.toThrow();
  });
});
