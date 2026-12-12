// Levanta la API contra una base PostgreSQL simulada en memoria (pg-mem) con el esquema real.
// Sirve para correr las colecciones de Postman/newman sin Supabase ni Docker.
// Uso: npm run start:memoria   (los datos se pierden al detener el proceso)
// Parcial 2: lee JWT_SECRET, ADMIN_EMAIL y ADMIN_PASSWORD del .env y siembra el admin al arrancar.
require('dotenv').config({ quiet: true });
const db = require('../src/config/db');
const { crearBaseEnMemoria } = require('../tests/integracion/baseEnMemoria');
const { sembrarAdmin } = require('../src/modules/auth/auth.semilla');

db.query = crearBaseEnMemoria().query;

const crearApp = require('../src/app');

const puerto = process.env.PORT || 3000;

(async () => {
  try {
    const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
    if (!email || !password) {
      throw new Error('Faltan ADMIN_EMAIL o ADMIN_PASSWORD en el .env (ver .env.example)');
    }
    await sembrarAdmin({ email, password });
    crearApp().listen(puerto, () => {
      console.warn(`API del gimnasio (pg-mem) escuchando en http://localhost:${puerto}`);
      console.warn(`Administrador sembrado: ${email.trim().toLowerCase()}`);
    });
  } catch (error) {
    console.error(`No se pudo iniciar el servidor en memoria: ${error.message}`);
    process.exitCode = 1;
  }
})();
