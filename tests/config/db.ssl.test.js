// Fase 2 del parcial 2: el SSL de la conexión se decide con DB_SSL (Supabase sí, Docker local no).
const mockPool = jest.fn(() => ({ query: jest.fn().mockResolvedValue({ rows: [] }), end: jest.fn() }));

jest.mock('pg', () => ({
  Pool: function Pool(opciones) {
    return mockPool(opciones);
  },
  types: { builtins: { DATE: 1082, TIMESTAMP: 1114, NUMERIC: 1700 }, setTypeParser: jest.fn() },
}));

describe('config/db: SSL configurable con DB_SSL', () => {
  const original = { url: process.env.DATABASE_URL, ssl: process.env.DB_SSL };

  const opcionesDelPool = async ({ url, ssl }) => {
    jest.resetModules();
    mockPool.mockClear();
    process.env.DATABASE_URL = url;
    if (ssl === undefined) {
      delete process.env.DB_SSL;
    } else {
      process.env.DB_SSL = ssl;
    }
    const db = require('../../src/config/db');
    await db.query('SELECT 1');
    return mockPool.mock.calls[0][0];
  };

  afterAll(() => {
    process.env.DATABASE_URL = original.url;
    if (original.ssl === undefined) {
      delete process.env.DB_SSL;
    } else {
      process.env.DB_SSL = original.ssl;
    }
  });

  test('DB_SSL=false desactiva SSL (Postgres de Docker)', async () => {
    const opciones = await opcionesDelPool({ url: 'postgresql://u:p@localhost:5433/gimnasio', ssl: 'false' });
    expect(opciones.ssl).toBe(false);
  });

  test('DB_SSL=true activa SSL aunque el host sea local', async () => {
    const opciones = await opcionesDelPool({ url: 'postgresql://u:p@localhost:5433/gimnasio', ssl: 'true' });
    expect(opciones.ssl).toEqual({ rejectUnauthorized: false });
  });

  test('sin DB_SSL, un host remoto (Supabase) usa SSL', async () => {
    const opciones = await opcionesDelPool({ url: 'postgresql://u:p@aws-1.pooler.supabase.com:5432/postgres' });
    expect(opciones.ssl).toEqual({ rejectUnauthorized: false });
  });

  test.each(['localhost', '127.0.0.1'])('sin DB_SSL, el host local %s no usa SSL', async (host) => {
    const opciones = await opcionesDelPool({ url: `postgresql://u:p@${host}:5433/gimnasio` });
    expect(opciones.ssl).toBe(false);
  });

  test('DB_SSL vacío se trata como no definido', async () => {
    const opciones = await opcionesDelPool({ url: 'postgresql://u:p@localhost:5433/gimnasio', ssl: '' });
    expect(opciones.ssl).toBe(false);
  });

  test('un valor de DB_SSL no reconocido lanza un error claro', async () => {
    await expect(opcionesDelPool({ url: 'postgresql://u:p@localhost/x', ssl: 'tal-vez' })).rejects.toThrow(
      'DB_SSL debe ser "true" o "false"'
    );
  });

  test('una DATABASE_URL que no se puede leer usa SSL por seguridad', async () => {
    const opciones = await opcionesDelPool({ url: 'no-es-una-url' });
    expect(opciones.ssl).toEqual({ rejectUnauthorized: false });
  });
});
