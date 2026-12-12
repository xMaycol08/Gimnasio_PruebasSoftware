// Fase 7: casos del plan que pedían la base real (pg-mem con database/schema.sql):
// CP-CLI-20 (FK al borrar un cliente con pagos o accesos), CP-MEM-07 y CP-MEM-14 en integración, y
// OWASP API3 (asignación masiva: el cliente no puede fijar fecha_vencimiento, id_pago ni el estado
// de otro pago al registrar). Nombres del equipo y datos inventados.
const db = require('../../src/config/db');
const crearApp = require('../../src/app');
const { crearBaseConCodigos } = require('./baseEnMemoriaConCodigos');
const { autenticado } = require('../helpers/token');

jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

describe('integridad con el esquema real (pg-mem)', () => {
  let api;
  let membresia;

  const nuevoCliente = (nombre, cedula, email) =>
    api.post('/api/clientes').send({ nombre, cedula, telefono: '0990000001', email });

  beforeAll(async () => {
    db.query.mockImplementation(crearBaseConCodigos().query);
    api = autenticado(crearApp());
    membresia = (
      await api.post('/api/membresias').send({ nombre: 'Mensual F7', precio: 30, duracion_dias: 30 })
    ).body;
  });

  test('CP-MEM-07 IB: el mismo nombre con otras mayúsculas responde 409', async () => {
    const res = await api.post('/api/membresias').send({ nombre: 'MENSUAL f7', precio: 35, duracion_dias: 30 });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('El nombre de la membresía ya existe');
  });

  test('CP-CLI-20 IB: no se elimina un cliente con pagos (409) y sigue existiendo', async () => {
    const cliente = (await nuevoCliente('Maycol Celi', '1710034065', 'maycol.celi@ejemplo.com')).body;
    const pago = await api.post('/api/pagos').send({
      id_cliente: cliente.id_cliente,
      id_membresia: membresia.id_membresia,
      fecha_pago: '2026-12-01',
      monto: 30,
    });
    expect(pago.status).toBe(201);

    const res = await api.delete(`/api/clientes/${cliente.id_cliente}`);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/pagos o accesos/);
    expect((await api.get(`/api/clientes/${cliente.id_cliente}`)).status).toBe(200);
  });

  test('CP-CLI-20 IB: no se elimina un cliente que solo tiene accesos (409)', async () => {
    const cliente = (await nuevoCliente('Rubén Bustos', '0926687856', 'ruben.bustos@ejemplo.com')).body;
    await api.post('/api/pagos').send({
      id_cliente: cliente.id_cliente,
      id_membresia: membresia.id_membresia,
      fecha_pago: '2026-12-01',
      monto: 30,
    });
    const entrada = await api
      .post('/api/accesos/entrada')
      .send({ id_cliente: cliente.id_cliente, fecha_hora: '2026-12-02T15:00:00.000Z' });
    expect(entrada.status).toBe(201);
    // Se quita el pago (la API no borra pagos) para dejar solo la FK de acceso.
    await db.query('DELETE FROM pago WHERE id_cliente = $1', [cliente.id_cliente]);

    const res = await api.delete(`/api/clientes/${cliente.id_cliente}`);
    expect(res.status).toBe(409);
  });

  test('CP-CLI-19 IB: un cliente sin pagos ni accesos sí se elimina (204)', async () => {
    const cliente = (await nuevoCliente('Andres Espinosa', '3010034068', 'andres.espinosa@ejemplo.com')).body;
    expect((await api.delete(`/api/clientes/${cliente.id_cliente}`)).status).toBe(204);
    expect((await api.get(`/api/clientes/${cliente.id_cliente}`)).status).toBe(404);
  });

  test('CP-MEM-14 IB: no se elimina una membresía con pagos (409)', async () => {
    const res = await api.delete(`/api/membresias/${membresia.id_membresia}`);
    expect(res.status).toBe(409);
  });

  test('API3: POST /api/pagos ignora fecha_vencimiento, id_pago y propiedades extra', async () => {
    const cliente = (await nuevoCliente('Danny Tiupul', '0110034063', 'danny.tiupul@ejemplo.com')).body;
    const res = await api.post('/api/pagos').send({
      id_cliente: cliente.id_cliente,
      id_membresia: membresia.id_membresia,
      fecha_pago: '2026-12-01',
      monto: 30,
      fecha_vencimiento: '2099-12-31',
      id_pago: 999,
      es_admin: true,
    });
    expect(res.status).toBe(201);
    expect(res.body.fecha_vencimiento).toBe('2026-12-31');
    expect(res.body.id_pago).not.toBe(999);
    expect(res.body).not.toHaveProperty('es_admin');
  });
});
