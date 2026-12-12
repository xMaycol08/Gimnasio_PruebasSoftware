// Levanta la API contra una base PostgreSQL simulada en memoria (pg-mem) con el esquema real.
// Sirve para correr las colecciones de Postman/newman sin Supabase ni DATABASE_URL.
// Uso: npm run start:memoria   (los datos se pierden al detener el proceso)
const db = require('../src/config/db');
const { crearBaseEnMemoria } = require('../tests/integracion/baseEnMemoria');

db.query = crearBaseEnMemoria().query;

const crearApp = require('../src/app');

const puerto = process.env.PORT || 3000;

crearApp().listen(puerto, () => {
  console.warn(`API del gimnasio (pg-mem) escuchando en http://localhost:${puerto}`);
});
