// Cuenta y borra los datos que crea JMeter (fase 6) sin tocar el administrador ni otros datos.
//   node pruebas/jmeter/scripts/limpiar-datos.js            → cuenta, borra y vuelve a contar
//   node pruebas/jmeter/scripts/limpiar-datos.js --contar   → solo cuenta
//
// Marca de los datos de JMeter: clientes con correo jm.<cédula>@ejemplo.com y membresías cuyo
// nombre empieza con "jm " (ver gimnasio.jmx). Se borran en orden de dependencias (accesos y
// pagos, luego clientes y membresías) dentro de una transacción.
// Lee DATABASE_URL del .env de la raíz y NUNCA la imprime. Se niega a correr contra un host que
// no sea local (JMeter y ZAP nunca apuntan a Supabase).
const path = require('node:path');
const { Client } = require('pg');

require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '..', '.env'), quiet: true });

const CLIENTES_JM = "email LIKE 'jm.%@ejemplo.com'";
const MEMBRESIAS_JM = "nombre LIKE 'jm %'";
const TABLAS = ['cliente', 'membresia', 'pago', 'acceso', 'usuario'];
const HOSTS_LOCALES = new Set(['localhost', '127.0.0.1', '[::1]']);

const contar = async (cliente) => {
  const totales = {};
  for (const tabla of TABLAS) {
    const { rows } = await cliente.query(`SELECT COUNT(*)::int AS n FROM ${tabla}`);
    totales[tabla] = rows[0].n;
  }
  const jm = await cliente.query(
    `SELECT
       (SELECT COUNT(*)::int FROM cliente WHERE ${CLIENTES_JM}) AS clientes_jm,
       (SELECT COUNT(*)::int FROM membresia WHERE ${MEMBRESIAS_JM}) AS membresias_jm,
       (SELECT COUNT(*)::int FROM pago WHERE id_cliente IN (SELECT id_cliente FROM cliente WHERE ${CLIENTES_JM})
          OR id_membresia IN (SELECT id_membresia FROM membresia WHERE ${MEMBRESIAS_JM})) AS pagos_jm,
       (SELECT COUNT(*)::int FROM acceso WHERE id_cliente IN (SELECT id_cliente FROM cliente WHERE ${CLIENTES_JM})) AS accesos_jm`
  );
  return { totales, jmeter: jm.rows[0] };
};

const borrar = async (cliente) => {
  await cliente.query('BEGIN');
  try {
    await cliente.query(
      `DELETE FROM acceso WHERE id_cliente IN (SELECT id_cliente FROM cliente WHERE ${CLIENTES_JM})`
    );
    await cliente.query(
      `DELETE FROM pago WHERE id_cliente IN (SELECT id_cliente FROM cliente WHERE ${CLIENTES_JM})
          OR id_membresia IN (SELECT id_membresia FROM membresia WHERE ${MEMBRESIAS_JM})`
    );
    await cliente.query(`DELETE FROM cliente WHERE ${CLIENTES_JM}`);
    await cliente.query(`DELETE FROM membresia WHERE ${MEMBRESIAS_JM}`);
    await cliente.query('COMMIT');
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  }
};

const imprimir = (titulo, datos) => {
  process.stdout.write(`${titulo}\n  tablas: ${JSON.stringify(datos.totales)}\n  datos de JMeter: ${JSON.stringify(datos.jmeter)}\n`);
};

const main = async () => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('Falta DATABASE_URL en el .env de la raíz');
  }
  if (!HOSTS_LOCALES.has(new URL(url).hostname)) {
    throw new Error('DATABASE_URL no apunta a un host local: la limpieza de JMeter solo corre contra Docker');
  }
  const cliente = new Client({ connectionString: url });
  await cliente.connect();
  try {
    if (process.argv.includes('--contar')) {
      imprimir('Conteo actual', await contar(cliente));
      return;
    }
    imprimir('Antes de limpiar', await contar(cliente));
    await borrar(cliente);
    imprimir('Después de limpiar', await contar(cliente));
  } finally {
    await cliente.end();
  }
};

main().catch((error) => {
  console.error(`No se pudo limpiar: ${error.message}`);
  process.exitCode = 1;
});
