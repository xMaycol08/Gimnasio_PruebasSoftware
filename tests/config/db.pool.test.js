// Fase 6 (estrés con JMeter): el pool de pg usaba siempre el máximo por defecto de 10 conexiones.
// Con 100-200 hilos, GET /health (sin base) respondía en ~30 ms pero GET /health/db (un SELECT 1)
// tardaba ~500 ms: las peticiones esperaban turno en el pool. DB_POOL_MAX lo vuelve configurable.
const mockPool = jest.fn(() => ({ query: jest.fn().mockResolvedValue({ rows: [] }), end: jest.fn() }));

jest.mock('pg', () => ({
  Pool: function Pool(opciones) {
    return mockPool(opciones);
  },
  types: { builtins: { DATE: 1082, TIMESTAMP: 1114, NUMERIC: 1700 }, setTypeParser: jest.fn() },
}));

describe('config/db: tamaño del pool configurable con DB_POOL_MAX', () => {
  const original = { url: process.env.DATABASE_URL, max: process.env.DB_POOL_MAX };

  const opcionesDelPool = async (max) => {
    jest.resetModules();
    mockPool.mockClear();
    process.env.DATABASE_URL = 'postgresql://u:p@localhost:5433/gimnasio';
    if (max === undefined) {
      delete process.env.DB_POOL_MAX;
    } else {
      process.env.DB_POOL_MAX = max;
    }
    const db = require('../../src/config/db');
    await db.query('SELECT 1');
    return mockPool.mock.calls[0][0];
  };

  afterAll(() => {
    process.env.DATABASE_URL = original.url;
    if (original.max === undefined) {
      delete process.env.DB_POOL_MAX;
    } else {
      process.env.DB_POOL_MAX = original.max;
    }
  });

  test('sin DB_POOL_MAX se mantiene el máximo de 10 conexiones (el de pg)', async () => {
    const opciones = await opcionesDelPool();
    expect(opciones.max).toBe(10);
  });

  test('DB_POOL_MAX vacío se trata como no definido', async () => {
    const opciones = await opcionesDelPool('');
    expect(opciones.max).toBe(10);
  });

  test.each([['1', 1], ['30', 30], ['100', 100]])('DB_POOL_MAX=%s usa %i conexiones', async (valor, esperado) => {
    const opciones = await opcionesDelPool(valor);
    expect(opciones.max).toBe(esperado);
  });

  test.each(['0', '-5', '101', '2.5', 'muchas'])('DB_POOL_MAX=%s lanza un error claro', async (valor) => {
    await expect(opcionesDelPool(valor)).rejects.toThrow('DB_POOL_MAX debe ser un entero entre 1 y 100');
  });
});
