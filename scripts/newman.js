// Uso: npm run test:postman  [-- --rondas 2] [--url http://localhost:3002]
// Corre las 7 colecciones de docs/postman con newman contra la API (por defecto http://localhost:3000).
// Las credenciales del admin salen del .env y se escriben en un entorno TEMPORAL (carpeta temporal
// del sistema) que se borra al terminar: nunca quedan en el repositorio, en la consola ni en argv.
require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const COLECCIONES = [
  '00-base',
  'clientes',
  'membresias',
  'pagos',
  'accesos',
  'reportes',
  '05-flujo-completo',
];

const opcion = (nombre, porDefecto) => {
  const indice = process.argv.indexOf(nombre);
  return indice === -1 ? porDefecto : process.argv[indice + 1];
};
const rondas = Number(opcion('--rondas', 1));
const url = opcion('--url', 'http://localhost:3000');

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Faltan ADMIN_EMAIL o ADMIN_PASSWORD en el .env (ver .env.example)');
  process.exit(1);
}

const raiz = path.join(__dirname, '..');
// Rutas relativas a la raíz: evitan problemas con los espacios de la ruta del proyecto en Windows.
const carpeta = path.join('docs', 'postman');
const base = JSON.parse(
  fs.readFileSync(path.join(raiz, carpeta, 'gimnasio.postman_environment.json'), 'utf8')
);
const valores = { baseUrl: url, adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD };
base.values = base.values.map((v) => (v.key in valores ? { ...v, value: valores[v.key] } : v));

const temporal = fs.mkdtempSync(path.join(os.tmpdir(), 'gimnasio-newman-'));
const entorno = path.join(temporal, 'entorno.json');
fs.writeFileSync(entorno, JSON.stringify(base), { mode: 0o600 });

const fallidas = [];
try {
  for (let ronda = 1; ronda <= rondas; ronda++) {
    for (const nombre of COLECCIONES) {
      console.warn(`\n=== Ronda ${ronda}: ${nombre} ===`);
      const resultado = spawnSync(
        'npx',
        [
          '--yes',
          'newman@6',
          'run',
          path.join(carpeta, `${nombre}.postman_collection.json`),
          '-e',
          entorno,
          '--reporters',
          'cli',
          '--reporter-cli-no-assertions',
          '--reporter-cli-no-console',
        ],
        { cwd: raiz, stdio: 'inherit', shell: process.platform === 'win32' }
      );
      if (resultado.status !== 0) {
        fallidas.push(`ronda ${ronda}: ${nombre}`);
      }
    }
  }
} finally {
  fs.rmSync(temporal, { recursive: true, force: true });
}

if (fallidas.length > 0) {
  console.error(`\nColecciones con fallos: ${fallidas.join(', ')}`);
  process.exit(1);
}
console.warn(`\nNewman: ${COLECCIONES.length} colecciones x ${rondas} ronda(s) sin fallos.`);
