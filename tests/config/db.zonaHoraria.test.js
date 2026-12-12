// Corrección parcial 1: los TIMESTAMP (sin zona) deben guardarse en UTC sin importar la zona
// horaria del proceso. Antes node-pg serializaba los Date en hora local y la columna perdía el
// offset (desfase de 5 h con TZ=America/Guayaquil).
// La zona se fija al lanzar Jest (cambiar process.env.TZ dentro de un test no la cambia), por eso
// esta prueba se verifica con: TZ=America/Guayaquil npx jest  y  TZ=UTC npx jest
const mockQuery = jest.fn();

jest.mock('pg', () => ({
  Pool: jest.fn(() => ({ query: mockQuery, end: jest.fn() })),
  types: {
    builtins: { DATE: 1082, TIMESTAMP: 1114, NUMERIC: 1700 },
    setTypeParser: (tipo, parser) => {
      if (tipo === 1114) {
        global.parserTimestamp = parser;
      }
    },
  },
}));

// Serialización real de node-pg (no está simulada).
const { prepareValue } = require('pg/lib/utils');

// Lo que hace PostgreSQL al guardar en una columna TIMESTAMP: se queda con fecha y hora, sin offset.
const comoColumnaTimestamp = (texto) => texto.replace('T', ' ').slice(0, 19);

const INSTANTE = '2026-03-01T10:00:00.000Z';
const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;

describe(`config/db y zona horaria (zona del proceso: ${zona})`, () => {
  const urlOriginal = process.env.DATABASE_URL;
  let db;

  beforeAll(() => {
    process.env.DATABASE_URL = 'postgresql://usuario:***@localhost:5432/prueba';
  });

  afterAll(() => {
    process.env.DATABASE_URL = urlOriginal;
  });

  beforeEach(() => {
    jest.resetModules();
    mockQuery.mockReset().mockResolvedValue({ rows: [] });
    db = require('../../src/config/db');
  });

  test('envía los Date como texto ISO en UTC', async () => {
    await db.query('INSERT INTO acceso (fecha_hora_entrada) VALUES ($1)', [new Date(INSTANTE)]);
    expect(mockQuery.mock.calls[0][1]).toEqual([INSTANTE]);
  });

  test('ida y vuelta por una columna TIMESTAMP conserva el instante', async () => {
    await db.query('INSERT INTO acceso (fecha_hora_entrada) VALUES ($1)', [new Date(INSTANTE)]);
    const guardado = comoColumnaTimestamp(prepareValue(mockQuery.mock.calls[0][1][0]));

    expect(guardado).toBe('2026-03-01 10:00:00');
    expect(global.parserTimestamp(guardado).toISOString()).toBe(INSTANTE);
  });

  test('no altera los parámetros que no son Date', async () => {
    await db.query('SELECT $1, $2, $3', [1, '2026-03-01', null]);
    expect(mockQuery.mock.calls[0][1]).toEqual([1, '2026-03-01', null]);
  });

  test('sin la corrección el desfase sería el offset de la zona (5 h en Guayaquil, 0 en UTC)', () => {
    const fecha = new Date(INSTANTE);
    const guardadoSinCorreccion = comoColumnaTimestamp(prepareValue(fecha));
    const desfaseMs = global.parserTimestamp(guardadoSinCorreccion).getTime() - fecha.getTime();

    // desfase + offset = 0 (se suma para evitar comparar 0 con -0 cuando la zona es UTC)
    expect(desfaseMs + fecha.getTimezoneOffset() * 60 * 1000).toBe(0);
  });
});
