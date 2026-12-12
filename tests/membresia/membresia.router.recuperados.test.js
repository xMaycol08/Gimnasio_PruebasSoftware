// Corrección parcial 1: pruebas recuperadas del commit 355d0b4 (revertido en el PR #15).
// Se agregan como archivo nuevo para no modificar membresia.router.test.js.
const request = require('supertest');
const express = require('express');
const crearRouter = require('../../src/modules/membresia/membresia.router');
const { manejadorErrores } = require('../../src/shared/manejadorErrores');

describe('Membresia Router (pruebas recuperadas de 355d0b4)', () => {
  let app;
  let servicioFalso;

  beforeEach(() => {
    servicioFalso = {
      crear: jest.fn(),
      listar: jest.fn(),
      obtenerPorId: jest.fn(),
      actualizar: jest.fn(),
      eliminar: jest.fn(),
    };
    app = express();
    app.use(express.json());
    app.use('/api/membresias', crearRouter(servicioFalso));
    app.use(manejadorErrores);
  });

  test('GET /api/membresias/:id (200) - encontrada', async () => {
    servicioFalso.obtenerPorId.mockResolvedValue({ id_membresia: 1, nombre: 'Semanal' });
    const res = await request(app).get('/api/membresias/1');
    expect(res.status).toBe(200);
    expect(res.body.nombre).toBe('Semanal');
  });

  test('PUT /api/membresias/:id (200) - actualiza correctamente', async () => {
    servicioFalso.actualizar.mockResolvedValue({ id_membresia: 1, nombre: 'Modificada' });
    const res = await request(app)
      .put('/api/membresias/1')
      .send({ nombre: 'Modificada', precio: 10, duracion_dias: 7 });
    expect(res.status).toBe(200);
  });

  test('PUT /api/membresias/:id (400) - falla si el id no es válido', async () => {
    const res = await request(app)
      .put('/api/membresias/abc')
      .send({ nombre: 'x', precio: 10, duracion_dias: 7 });
    expect(res.status).toBe(400);
  });
});
