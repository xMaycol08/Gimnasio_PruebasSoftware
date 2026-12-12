// Fase 7 (riesgo del plan, sección 8.1): la entrada revisaba la vigencia con la fecha UTC del
// instante (toISOString), así que en Ecuador desde las 19:00 se evaluaba con el día siguiente y
// se rechazaba con 422 a un cliente cuyo pago vence hoy. Ahora usa la fecha de negocio (APP_TZ).
const crearServicio = require('../../src/modules/acceso/acceso.servicio');
const crearServicioPagos = require('../../src/modules/pago/pago.servicio');
const { ErrorReglaNegocio } = require('../../src/shared/errores');
const { fijarReloj, ECUADOR } = require('../helpers/reloj');

// Pago de Danny Tiupul (datos inventados): vence el 11 de diciembre de 2026.
const PAGO_VENCE_11_DIC = {
  id_pago: 7,
  id_cliente: 4,
  id_membresia: 1,
  fecha_pago: '2026-11-11',
  fecha_vencimiento: '2026-12-11',
  monto: 30,
  estado: 'PAGADO',
};

const crearEscenario = () => {
  const repositorio = {
    buscarAbiertoPorCliente: jest.fn().mockResolvedValue(null),
    crearEntrada: jest.fn(async (datos) => ({ id_acceso: 1, ...datos, fecha_hora_salida: null })),
  };
  const pagos = crearServicioPagos({
    repositorio: { listar: jest.fn().mockResolvedValue([PAGO_VENCE_11_DIC]) },
    obtenerClientes: () => ({ clienteExiste: async () => true }),
  });
  const servicio = crearServicio({
    repositorio,
    obtenerClientes: () => ({ clienteExiste: async () => true }),
    obtenerPagos: () => pagos,
  });
  return { servicio, repositorio };
};

describe('entrada y fecha de negocio (America/Guayaquil por defecto)', () => {
  const zonaOriginal = process.env.APP_TZ;

  beforeEach(() => {
    delete process.env.APP_TZ;
  });

  afterEach(() => {
    jest.useRealTimers();
    if (zonaOriginal !== undefined) {
      process.env.APP_TZ = zonaOriginal;
    }
  });

  test.each([
    ['18:59', ECUADOR['11dic_18_59']],
    ['19:00', ECUADOR['11dic_19_00']],
    ['23:59', ECUADOR['11dic_23_59']],
  ])('el día del vencimiento a las %s (hora local) la entrada pasa', async (_hora, instante) => {
    const { servicio, repositorio } = crearEscenario();
    await expect(servicio.registrarEntrada(4, instante)).resolves.toMatchObject({ id_cliente: 4 });
    expect(repositorio.crearEntrada).toHaveBeenCalledTimes(1);
  });

  test('a las 00:00 del día siguiente se rechaza con 422', async () => {
    const { servicio } = crearEscenario();
    await expect(servicio.registrarEntrada(4, ECUADOR['12dic_00_00'])).rejects.toThrow(
      ErrorReglaNegocio
    );
  });

  test.each([
    ['19:00', ECUADOR['11dic_19_00']],
    ['23:59', ECUADOR['11dic_23_59']],
  ])('sin fecha_hora usa el reloj: a las %s la entrada pasa', async (_hora, instante) => {
    fijarReloj(instante);
    const { servicio } = crearEscenario();
    await expect(servicio.registrarEntrada(4)).resolves.toMatchObject({ id_cliente: 4 });
  });

  test('con APP_TZ=UTC la regla sigue la zona configurada (19:00 de Ecuador ya es otro día)', async () => {
    process.env.APP_TZ = 'UTC';
    const { servicio } = crearEscenario();
    await expect(servicio.registrarEntrada(4, ECUADOR['11dic_19_00'])).rejects.toThrow(
      ErrorReglaNegocio
    );
  });
});
