// Guarda y restaura el contenido de negocio de la base local alrededor de un escaneo de ZAP (fase 6).
//   node pruebas/zap/scripts/restaurar-base.js --guardar     → foto de membresia, cliente, pago y acceso
//   node pruebas/zap/scripts/restaurar-base.js --restaurar   → deja esas tablas exactamente como en la foto
//   node pruebas/zap/scripts/restaurar-base.js --contar      → solo cuenta filas
//
// El escaneo activo envía cientos de variantes (inyecciones, ids aleatorios, nombres raros) a los
// POST/PUT/DELETE: no se puede limpiar por una marca, así que se restaura desde la foto: se borran
// las filas nuevas y se reponen (por clave primaria) las que se cambiaron o borraron.
// La tabla usuario (admin) no se toca: no hay endpoint que la modifique. La foto va a
// pruebas/zap/sesion/ (fuera de git). Lee DATABASE_URL del .env y nunca la imprime; solo corre
// contra un host local.
const fs = require('node:fs');
const path = require('node:path');
const { Client, types } = require('pg');

require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '..', '.env'), quiet: true });

// Leer fechas y números como texto para reponerlos idénticos.
for (const tipo of [types.builtins.DATE, types.builtins.TIMESTAMP, types.builtins.TIMESTAMPTZ, types.builtins.NUMERIC]) {
  types.setTypeParser(tipo, (valor) => valor);
}

const FOTO = path.join(__dirname, '..', 'sesion', 'linea-base.json');
const HOSTS_LOCALES = new Set(['localhost', '127.0.0.1', '[::1]']);
// Orden de inserción (padres primero); se borra en el orden inverso.
const TABLAS = [
  { nombre: 'membresia', pk: 'id_membresia' },
  { nombre: 'cliente', pk: 'id_cliente' },
  { nombre: 'pago', pk: 'id_pago' },
  { nombre: 'acceso', pk: 'id_acceso' },
];

const conectar = async () => {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('Falta DATABASE_URL en el .env de la raíz');
  }
  if (!HOSTS_LOCALES.has(new URL(url).hostname)) {
    throw new Error('DATABASE_URL no apunta a un host local: ZAP solo se usa contra Docker');
  }
  const cliente = new Client({ connectionString: url });
  await cliente.connect();
  return cliente;
};

const contar = async (db) => {
  const totales = {};
  for (const { nombre } of [...TABLAS, { nombre: 'usuario' }]) {
    const { rows } = await db.query(`SELECT COUNT(*)::int AS n FROM ${nombre}`);
    totales[nombre] = rows[0].n;
  }
  return totales;
};

const guardar = async (db) => {
  const foto = {};
  for (const { nombre, pk } of TABLAS) {
    foto[nombre] = (await db.query(`SELECT * FROM ${nombre} ORDER BY ${pk}`)).rows;
  }
  fs.mkdirSync(path.dirname(FOTO), { recursive: true });
  fs.writeFileSync(FOTO, JSON.stringify(foto, null, 2), 'utf8');
  return foto;
};

const reponer = async (db, nombre, pk, filas) => {
  for (const fila of filas) {
    const columnas = Object.keys(fila);
    const marcadores = columnas.map((_, i) => `$${i + 1}`);
    const cambios = columnas.filter((c) => c !== pk).map((c) => `${c} = EXCLUDED.${c}`);
    await db.query(
      `INSERT INTO ${nombre} (${columnas.join(', ')}) VALUES (${marcadores.join(', ')})
       ON CONFLICT (${pk}) DO UPDATE SET ${cambios.join(', ')}`,
      columnas.map((c) => fila[c])
    );
  }
};

const restaurar = async (db) => {
  if (!fs.existsSync(FOTO)) {
    throw new Error('No hay foto: ejecuta primero --guardar');
  }
  const foto = JSON.parse(fs.readFileSync(FOTO, 'utf8'));
  await db.query('BEGIN');
  try {
    for (const { nombre, pk } of [...TABLAS].reverse()) {
      const ids = foto[nombre].map((fila) => fila[pk]);
      await db.query(`DELETE FROM ${nombre} WHERE NOT (${pk} = ANY($1::int[]))`, [ids]);
    }
    for (const { nombre, pk } of TABLAS) {
      await reponer(db, nombre, pk, foto[nombre]);
    }
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
  // Verificación: cada tabla debe ser idéntica a la foto.
  for (const { nombre, pk } of TABLAS) {
    const actual = (await db.query(`SELECT * FROM ${nombre} ORDER BY ${pk}`)).rows;
    if (JSON.stringify(actual) !== JSON.stringify(foto[nombre])) {
      throw new Error(`La tabla ${nombre} no quedó igual a la foto`);
    }
  }
};

const main = async () => {
  const db = await conectar();
  try {
    if (process.argv.includes('--guardar')) {
      await guardar(db);
      process.stdout.write(`Foto guardada. Filas: ${JSON.stringify(await contar(db))}\n`);
    } else if (process.argv.includes('--restaurar')) {
      process.stdout.write(`Antes de restaurar: ${JSON.stringify(await contar(db))}\n`);
      await restaurar(db);
      process.stdout.write(`Restaurada e idéntica a la foto: ${JSON.stringify(await contar(db))}\n`);
    } else {
      process.stdout.write(`Filas: ${JSON.stringify(await contar(db))}\n`);
    }
  } finally {
    await db.end();
  }
};

main().catch((error) => {
  console.error(`restaurar-base: ${error.message}`);
  process.exitCode = 1;
});
