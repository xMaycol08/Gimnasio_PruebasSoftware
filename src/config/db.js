const { Pool, types } = require('pg');

// DATE llega como texto 'YYYY-MM-DD' (sin conversión de zona horaria, que descuadra los vencimientos).
types.setTypeParser(types.builtins.DATE, (valor) => valor);
// TIMESTAMP (sin zona) se guarda y se lee siempre como UTC.
types.setTypeParser(types.builtins.TIMESTAMP, (valor) => new Date(`${valor.replace(' ', 'T')}Z`));
// NUMERIC (precio, monto) llega como número y no como texto.
types.setTypeParser(types.builtins.NUMERIC, Number.parseFloat);

let pool;

const HOSTS_LOCALES = new Set(['localhost', '127.0.0.1', '[::1]']);
const SSL_ACTIVO = { rejectUnauthorized: false };

const esHostLocal = (url) => {
  try {
    return HOSTS_LOCALES.has(new URL(url).hostname);
  } catch {
    return false;
  }
};

// Parcial 2: DB_SSL=true|false decide el SSL. Si no se define, se usa SSL salvo con un host
// local (el Postgres de Docker no tiene SSL; Supabase lo exige).
const opcionesSsl = (url) => {
  const valor = process.env.DB_SSL;
  if (valor === undefined || valor === '') {
    return esHostLocal(url) ? false : SSL_ACTIVO;
  }
  if (valor !== 'true' && valor !== 'false') {
    throw new Error('DB_SSL debe ser "true" o "false"');
  }
  return valor === 'true' ? SSL_ACTIVO : false;
};

// Fase 6 (estrés con JMeter): con el máximo fijo de 10 conexiones las peticiones esperaban turno en
// el pool (GET /health/db ~500 ms con 100 hilos frente a ~30 ms de GET /health). DB_POOL_MAX lo
// vuelve configurable; sin definir se mantiene 10, el valor por defecto de pg. Tope 100, el
// max_connections por defecto de PostgreSQL.
const POOL_MAX_POR_DEFECTO = 10;
const POOL_MAX_TOPE = 100;

const tamanoPool = () => {
  const valor = process.env.DB_POOL_MAX;
  if (valor === undefined || valor === '') {
    return POOL_MAX_POR_DEFECTO;
  }
  const numero = Number(valor);
  if (!/^\d+$/.test(valor) || numero < 1 || numero > POOL_MAX_TOPE) {
    throw new Error(`DB_POOL_MAX debe ser un entero entre 1 y ${POOL_MAX_TOPE}`);
  }
  return numero;
};

// El pool se crea la primera vez que se usa, así los tests no necesitan DATABASE_URL.
const obtenerPool = () => {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('Falta la variable de entorno DATABASE_URL (revisa tu archivo .env)');
    }
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: opcionesSsl(process.env.DATABASE_URL),
      max: tamanoPool(),
    });
  }
  return pool;
};

// Corrección parcial 1: antes node-pg serializaba los Date en hora local ('...T05:00:00-05:00') y la
// columna TIMESTAMP (sin zona) descartaba el offset: se guardaba con 5 h de desfase en Ecuador.
// Ahora los Date se envían como ISO en UTC, coherente con el parser de TIMESTAMP de arriba.
const aParametroBD = (valor) => (valor instanceof Date ? valor.toISOString() : valor);

const query = (texto, parametros = []) =>
  obtenerPool().query(texto, parametros.map(aParametroBD));

const cerrar = async () => {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
};

module.exports = { query, cerrar };
