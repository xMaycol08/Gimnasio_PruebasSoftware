// Fase 7 (riesgo del plan, sección 8.1): el reporte comparaba [desde, hasta + 1) contra la hora de
// entrada guardada en UTC, mientras "hoy" es la fecha local. En Ecuador una visita después de las
// 19:00 caía en el día siguiente. Ahora cada visita cuenta en su fecha de negocio (APP_TZ).
const crearServicio = require('../../src/modules/reporte-asistencia/reporte.asistencia.servicio');
const { fijarReloj, ECUADOR } = require('../helpers/reloj');

const visita = (id_cliente, nombre, entrada, salida) => ({
  id_cliente,
  nombre,
  fecha_hora_entrada: new Date(entrada),
  fecha_hora_salida: salida ? new Date(salida) : null,
});

// Datos inventados con los nombres del equipo.
const VISITAS = [
  // 10 dic, 21:00 en Ecuador (en UTC ya es 11 dic): NO es del 11
  visita(1, 'Maycol Celi', '2026-12-11T02:00:00.000Z', '2026-12-11T03:00:00.000Z'),
  // 11 dic, 18:59 en Ecuador
  visita(2, 'Rubén Bustos', ECUADOR['11dic_18_59'], '2026-12-12T00:30:00.000Z'),
  // 11 dic, 19:00 en Ecuador (en UTC ya es 12 dic): SÍ es del 11
  visita(3, 'Andres Espinosa', ECUADOR['11dic_19_00'], '2026-12-12T01:00:00.000Z'),
  // 11 dic, 23:59 en Ecuador, sigue dentro
  visita(4, 'Danny Tiupul', ECUADOR['11dic_23_59'], null),
  // 12 dic, 00:00 en Ecuador: NO es del 11
  visita(1, 'Maycol Celi', ECUADOR['12dic_00_00'], '2026-12-12T06:00:00.000Z'),
];

describe('asistencia y fecha de negocio', () => {
  afterEach(() => {
    jest.useRealTimers();
    delete process.env.APP_TZ;
  });

  test('cuenta cada visita en su día local (18:59, 19:00 y 23:59 son del 11 de diciembre)', async () => {
    const repositorio = { listarAccesos: jest.fn().mockResolvedValue(VISITAS) };
    const servicio = crearServicio({ repositorio, fechaActual: () => '2026-12-11' });

    const resultado = await servicio.asistencia({ desde: '2026-12-11', hasta: '2026-12-11' });

    expect(resultado.total_visitas).toBe(3);
    expect(resultado.clientes.map((c) => c.id_cliente).sort()).toEqual([2, 3, 4]);
  });

  test('por defecto, a las 19:00 de Ecuador el rango termina hoy en Ecuador', async () => {
    fijarReloj(ECUADOR['11dic_19_00']);
    const repositorio = { listarAccesos: jest.fn().mockResolvedValue([]) };
    const servicio = crearServicio({ repositorio });

    const resultado = await servicio.asistencia();

    expect(resultado.hasta).toBe('2026-12-11');
    expect(resultado.desde).toBe('2026-11-12');
  });
});
