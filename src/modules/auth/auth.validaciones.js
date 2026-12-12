const { ErrorValidacion } = require('../../shared/errores');

const EMAIL_MAXIMO = 120;
// bcrypt solo usa los primeros 72 bytes de la contraseña.
const PASSWORD_MINIMO = 8;
const PASSWORD_MAXIMO = 72;
const FORMATO_EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

const validarEmail = (email) => {
  if (typeof email !== 'string') {
    throw new ErrorValidacion('El correo electrónico es obligatorio');
  }
  const limpio = email.trim().toLowerCase();
  if (limpio.length > EMAIL_MAXIMO || !FORMATO_EMAIL.test(limpio)) {
    throw new ErrorValidacion('El correo electrónico no es válido');
  }
  return limpio;
};

const validarPassword = (password) => {
  if (typeof password !== 'string') {
    throw new ErrorValidacion('La contraseña es obligatoria');
  }
  if (password.length < PASSWORD_MINIMO || password.length > PASSWORD_MAXIMO) {
    throw new ErrorValidacion(
      `La contraseña debe tener entre ${PASSWORD_MINIMO} y ${PASSWORD_MAXIMO} caracteres`
    );
  }
  return password;
};

const validarCredenciales = (datos) => {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    throw new ErrorValidacion('El correo electrónico y la contraseña son obligatorios');
  }
  return { email: validarEmail(datos.email), password: validarPassword(datos.password) };
};

module.exports = { validarEmail, validarPassword, validarCredenciales };
