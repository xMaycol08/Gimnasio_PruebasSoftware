const jwt = require('jsonwebtoken');
const { ErrorNoAutenticado } = require('../../shared/errores');

const ALGORITMO = 'HS256';
const SECRETO_MINIMO = 32;
const EXPIRACION_POR_DEFECTO = '1h';

// Se lee en cada uso para que el valor del entorno (.env o pruebas) siempre sea el vigente.
const obtenerSecreto = () => {
  const secreto = process.env.JWT_SECRET;
  if (!secreto) {
    throw new Error('Falta la variable de entorno JWT_SECRET (revisa tu archivo .env)');
  }
  if (secreto.length < SECRETO_MINIMO) {
    throw new Error(`JWT_SECRET debe tener al menos ${SECRETO_MINIMO} caracteres`);
  }
  return secreto;
};

const validarConfiguracionToken = () => {
  obtenerSecreto();
};

const crearToken = (usuario) => {
  const token = jwt.sign(
    { sub: String(usuario.id_usuario), email: usuario.email, rol: usuario.rol },
    obtenerSecreto(),
    { algorithm: ALGORITMO, expiresIn: process.env.JWT_EXPIRES_IN || EXPIRACION_POR_DEFECTO }
  );
  const { iat, exp } = jwt.decode(token);
  return { token, expiresIn: exp - iat };
};

// El algoritmo queda fijo: rechaza tokens "alg: none" o firmados con otro algoritmo.
const verificarToken = (token) => {
  try {
    return jwt.verify(token, obtenerSecreto(), { algorithms: [ALGORITMO] });
  } catch {
    throw new ErrorNoAutenticado('Token inválido o expirado');
  }
};

module.exports = { crearToken, verificarToken, validarConfiguracionToken };
