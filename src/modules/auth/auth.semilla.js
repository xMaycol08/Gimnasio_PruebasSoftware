const bcrypt = require('bcryptjs');
const { validarEmail, validarPassword } = require('./auth.validaciones');

const RONDAS_POR_DEFECTO = 10;

// Crea o actualiza el único administrador. Es idempotente: ejecutarla dos veces deja el mismo estado.
// Devuelve 'creado', 'actualizado' o 'sin-cambios'.
const sembrarAdmin = async ({
  repositorio = require('./auth.repositorio'),
  email,
  password,
  rondas = RONDAS_POR_DEFECTO,
}) => {
  const correo = validarEmail(email);
  const clave = validarPassword(password);

  const existente = await repositorio.buscarPorEmail(correo);
  if (existente && (await bcrypt.compare(clave, existente.password_hash))) {
    return 'sin-cambios';
  }

  const hash = await bcrypt.hash(clave, rondas);
  if (existente) {
    await repositorio.actualizarHash(existente.id_usuario, hash);
    return 'actualizado';
  }
  await repositorio.crear({ email: correo, password_hash: hash });
  return 'creado';
};

module.exports = { sembrarAdmin };
