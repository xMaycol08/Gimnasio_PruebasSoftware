// Fase 7: el bug de hora de punta a punta (API real + esquema real en pg-mem). Las horas se envían
// como instantes UTC; la regla de negocio las interpreta en APP_TZ (America/Guayaquil por defecto).
const db = require('../../src/config/db');
const crearApp = require('../../src/app');
const { crearBaseEnMemoria } = require('./baseEnMemoria');
const { autenticado } = require('../helpers/token');
const { ECUADOR } = require('../helpers/reloj');

jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

describe('bug de hora: entrada y asistencia en los límites de Ecuador', () => {
  let api;
  let idCliente;

  beforeAll(async () => {
    delete process.env.APP_TZ;
    db.query.mockImplementation(crearBaseEnMemoria().query);
    api = autenticado(crearApp());

    const membresia = await api
      .post('/api/membresias')
      .send({ nombre: 'mensual zona', precio: 30, duracion_dias: 30 });
    // Andres Espinosa, datos inventados
    const cliente = await api.post('/api/clientes').send({
      nombre: 'Andres Espinosa',
      cedula: '0926687856',
      telefono: '0990011223',
      email: 'andres.espinosa@ejemplo.com',
    });
    idCliente = cliente.body.id_cliente;
    // Vence el 11 de diciembre de 2026
    const pago = await api.post('/api/pagos').send({
      id_cliente: idCliente,
      id_membresia: membresia.body.id_membresia,
      fecha_pago: '2026-11-11',
      monto: 30,
    });
    expect(pago.body.fecha_vencimiento).toBe('2026-12-11');
  });

  const entrarYSalir = async (entrada, salida) => {
    const e = await api.post('/api/accesos/entrada').send({ id_cliente: idCliente, fecha_hora: entrada });
    if (e.status === 201) {
      await api.post('/api/accesos/salida').send({ id_cliente: idCliente, fecha_hora: salida });
    }
    return e;
  };

  test('el 10 dic a las 21:00 (hora local) entra', async () => {
    const res = await entrarYSalir('2026-12-11T02:00:00.000Z', '2026-12-11T03:00:00.000Z');
    expect(res.status).toBe(201);
  });

  test.each([
    ['18:59', ECUADOR['11dic_18_59'], '2026-12-12T00:10:00.000Z'],
    ['19:00', ECUADOR['11dic_19_00'], '2026-12-12T00:30:00.000Z'],
    ['23:59', ECUADOR['11dic_23_59'], '2026-12-12T04:59:30.000Z'],
  ])('el día del vencimiento a las %s entra (201, antes 422 desde las 19:00)', async (_h, entrada, salida) => {
    const res = await entrarYSalir(entrada, salida);
    expect(res.status).toBe(201);
  });

  test('el 12 dic a las 00:00 (hora local) ya está vencido (422)', async () => {
    const res = await entrarYSalir(ECUADOR['12dic_00_00'], '2026-12-12T06:00:00.000Z');
    expect(res.status).toBe(422);
  });

  test('la asistencia del 11 dic cuenta las 3 visitas de ese día local y ninguna del 10', async () => {
    const res = await api.get('/api/reportes/asistencia?desde=2026-12-11&hasta=2026-12-11');
    expect(res.status).toBe(200);
    expect(res.body.total_visitas).toBe(3);
  });

  test('la asistencia del 10 dic cuenta la visita de las 21:00', async () => {
    const res = await api.get('/api/reportes/asistencia?desde=2026-12-10&hasta=2026-12-10');
    expect(res.body.total_visitas).toBe(1);
  });
});
