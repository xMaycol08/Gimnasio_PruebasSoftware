// Entorno común de Jest (parcial 2). Se ejecuta antes de cada archivo de pruebas.
// El secreto JWT es aleatorio en cada ejecución: no hay ningún secreto escrito en el repositorio.
const crypto = require('node:crypto');

process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
process.env.JWT_EXPIRES_IN = '1h';
// Las pruebas no deben chocar con el límite de peticiones; las de 429 lo activan a propósito.
process.env.RATE_LIMIT_ENABLED = 'false';
