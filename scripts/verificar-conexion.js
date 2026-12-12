// Uso: npm run db:check  (comprueba la conexión del .env, Supabase o Docker, y que las tablas existen)
require('dotenv').config({ quiet: true });
const db = require('../src/config/db');

// Parcial 2: también la tabla usuario (database/migraciones/002-usuario-admin.sql).
const TABLAS = ['cliente', 'membresia', 'pago', 'acceso', 'usuario'];

(async () => {
  try {
    const { rows } = await db.query(
      'SELECT table_name FROM information_schema.tables WHERE table_schema = $1 AND table_name = ANY($2)',
      ['public', TABLAS]
    );
    const existentes = rows.map((fila) => fila.table_name);
    const faltantes = TABLAS.filter((tabla) => !existentes.includes(tabla));
    console.warn('Conexión correcta.');
    console.warn(`Tablas encontradas: ${existentes.join(', ') || 'ninguna'}`);
    if (faltantes.length > 0) {
      console.error(`Faltan tablas: ${faltantes.join(', ')}. Ejecuta database/schema.sql y database/migraciones/002-usuario-admin.sql.`);
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(`No se pudo conectar: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await db.cerrar();
  }
})();
