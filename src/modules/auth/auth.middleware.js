const { ErrorNoAutenticado } = require('../../shared/errores');
const { verificarToken } = require('./auth.token');

// Rutas de /api que no exigen token (relativas a /api).
const RUTAS_PUBLICAS = new Set(['/auth/login']);
const FORMATO_BEARER = /^Bearer\s+(\S+)$/i;

// Se monta en app.use('/api', autenticar): exige Authorization: Bearer <JWT>.
const autenticar = (req, _res, next) => {
  if (RUTAS_PUBLICAS.has(req.path)) {
    return next();
  }
  const coincidencia = FORMATO_BEARER.exec(req.get('Authorization') || '');
  if (!coincidencia) {
    return next(new ErrorNoAutenticado('Se requiere autenticación'));
  }
  try {
    req.usuario = verificarToken(coincidencia[1]);
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = { autenticar };
