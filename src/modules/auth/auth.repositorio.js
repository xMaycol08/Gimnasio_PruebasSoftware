const db = require('../../config/db');

// El correo se guarda siempre en minúsculas (lo normaliza auth.validaciones).
const buscarPorEmail = async (email) => {
  const { rows } = await db.query(
    'SELECT id_usuario, email, password_hash, rol FROM usuario WHERE email = $1',
    [email]
  );
  return rows[0] || null;
};

const crear = async ({ email, password_hash }) => {
  const { rows } = await db.query(
    'INSERT INTO usuario (email, password_hash) VALUES ($1, $2) RETURNING id_usuario, email, rol',
    [email, password_hash]
  );
  return rows[0];
};

const actualizarHash = async (idUsuario, passwordHash) => {
  await db.query('UPDATE usuario SET password_hash = $1 WHERE id_usuario = $2', [
    passwordHash,
    idUsuario,
  ]);
};

module.exports = { buscarPorEmail, crear, actualizarHash };
