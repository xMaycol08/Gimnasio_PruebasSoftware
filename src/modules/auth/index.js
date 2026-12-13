const crearServicio = require('./auth.servicio');
const crearRouter = require('./auth.router');
const { autenticar } = require('./auth.middleware');

module.exports = {
  basePath: '/api/auth',
  router: crearRouter(crearServicio()),
  // Contrato público: lo monta src/app.js delante de todos los módulos.
  autenticar,
};
