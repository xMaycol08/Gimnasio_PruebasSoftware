// Uso: npm run seed:admin
// Crea (o actualiza) el único usuario administrador con ADMIN_EMAIL y ADMIN_PASSWORD del .env.
// Guarda solo el hash bcrypt. Es idempotente: se puede ejecutar varias veces.
require('dotenv').config({ quiet: true });
const db = require('../src/config/db');
const { sembrarAdmin } = require('../src/modules/auth/auth.semilla');

(async () => {
  try {
    const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
    if (!email || !password) {
      throw new Error('Faltan ADMIN_EMAIL o ADMIN_PASSWORD en el .env (ver .env.example)');
    }
    const resultado = await sembrarAdmin({ email, password });
    console.warn(`Administrador ${email.trim().toLowerCase()}: ${resultado}`);
  } catch (error) {
    console.error(`No se pudo sembrar el administrador: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await db.cerrar();
  }
})();
