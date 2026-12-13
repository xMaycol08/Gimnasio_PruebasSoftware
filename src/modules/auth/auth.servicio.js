const bcrypt = require('bcryptjs');
const { ErrorNoAutenticado } = require('../../shared/errores');
const { validarCredenciales } = require('./auth.validaciones');
const { crearToken } = require('./auth.token');

// Mismo mensaje para usuario inexistente y contraseña incorrecta: no permite enumerar usuarios.
const MENSAJE_CREDENCIALES = 'Credenciales inválidas';

// Hash de relleno: si el usuario no existe se compara igual, así el tiempo de respuesta no lo delata.
let hashDeRelleno;
const obtenerHashDeRelleno = () => {
  hashDeRelleno ??= bcrypt.hashSync('relleno-para-igualar-tiempos', 10);
  return hashDeRelleno;
};

const crearServicio = ({
  repositorio = require('./auth.repositorio'),
  comparar = bcrypt.compare,
} = {}) => ({
  async login(datos) {
    const { email, password } = validarCredenciales(datos);
    const usuario = await repositorio.buscarPorEmail(email);
    const coincide = await comparar(password, usuario ? usuario.password_hash : obtenerHashDeRelleno());
    if (!usuario || !coincide) {
      throw new ErrorNoAutenticado(MENSAJE_CREDENCIALES);
    }
    return crearToken(usuario);
  },
});

module.exports = crearServicio;
