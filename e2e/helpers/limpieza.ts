/**
 * Limpieza de los datos E2E.
 *
 * La API no tiene DELETE para pagos ni accesos, así que esos dos se borran con SQL directo
 * (PostgreSQL de Docker, `DATABASE_URL` del .env). Clientes y membresías se borran por la API
 * en el teardown de cada prueba (ver `fixtures.ts`); `barrerDatosE2E` es la red de seguridad final
 * y solo toca filas marcadas con los prefijos de `datos.ts`.
 *
 * No importa otros helpers con dependencias de Playwright: también lo usa `scripts/limpiar-datos.ts`.
 */
import pg from 'pg';

const CORREO_E2E = 'e2e.%@ejemplo.com';
const MEMBRESIA_E2E = 'e2e %';

async function conBaseDatos<T>(url: string, trabajo: (cliente: pg.Client) => Promise<T>): Promise<T> {
  const cliente = new pg.Client({ connectionString: url });
  await cliente.connect();
  try {
    return await trabajo(cliente);
  } finally {
    await cliente.end();
  }
}

/** Borra los pagos y accesos de los clientes y membresías indicados (lo que la API no puede borrar). */
export async function borrarPagosYAccesos(url: string, idsClientes: number[], idsMembresias: number[]): Promise<void> {
  if (idsClientes.length === 0 && idsMembresias.length === 0) {
    return;
  }
  await conBaseDatos(url, async (db) => {
    await db.query('BEGIN');
    try {
      await db.query('DELETE FROM acceso WHERE id_cliente = ANY($1::int[])', [idsClientes]);
      await db.query('DELETE FROM pago WHERE id_cliente = ANY($1::int[]) OR id_membresia = ANY($2::int[])', [
        idsClientes,
        idsMembresias,
      ]);
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  });
}

export interface ConteoE2E {
  clientes: number;
  membresias: number;
  pagos: number;
  accesos: number;
}

const SQL_CLIENTES = 'SELECT id_cliente FROM cliente WHERE email LIKE $1';
const SQL_MEMBRESIAS = 'SELECT id_membresia FROM membresia WHERE nombre LIKE $1';

/** Cuenta los registros marcados como E2E que siguen en la base. */
export async function contarDatosE2E(url: string): Promise<ConteoE2E> {
  return conBaseDatos(url, async (db) => {
    const uno = async (sql: string, params: unknown[]) => Number((await db.query(sql, params)).rows[0].total);
    return {
      clientes: await uno('SELECT count(*) AS total FROM cliente WHERE email LIKE $1', [CORREO_E2E]),
      membresias: await uno('SELECT count(*) AS total FROM membresia WHERE nombre LIKE $1', [MEMBRESIA_E2E]),
      pagos: await uno(
        `SELECT count(*) AS total FROM pago
          WHERE id_cliente IN (${SQL_CLIENTES}) OR id_membresia IN (${SQL_MEMBRESIAS.replace('$1', '$2')})`,
        [CORREO_E2E, MEMBRESIA_E2E],
      ),
      accesos: await uno(`SELECT count(*) AS total FROM acceso WHERE id_cliente IN (${SQL_CLIENTES})`, [CORREO_E2E]),
    };
  });
}

export function totalConteo(conteo: ConteoE2E): number {
  return conteo.clientes + conteo.membresias + conteo.pagos + conteo.accesos;
}

/** Borra todo lo marcado como E2E (en orden por las FK) y devuelve cuánto había. */
export async function barrerDatosE2E(url: string): Promise<ConteoE2E> {
  const antes = await contarDatosE2E(url);
  await conBaseDatos(url, async (db) => {
    await db.query('BEGIN');
    try {
      await db.query(`DELETE FROM acceso WHERE id_cliente IN (${SQL_CLIENTES})`, [CORREO_E2E]);
      await db.query(
        `DELETE FROM pago WHERE id_cliente IN (${SQL_CLIENTES})
            OR id_membresia IN (${SQL_MEMBRESIAS.replace('$1', '$2')})`,
        [CORREO_E2E, MEMBRESIA_E2E],
      );
      await db.query('DELETE FROM cliente WHERE email LIKE $1', [CORREO_E2E]);
      await db.query('DELETE FROM membresia WHERE nombre LIKE $1', [MEMBRESIA_E2E]);
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  });
  return antes;
}
