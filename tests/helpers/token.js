// Helper de pruebas (parcial 2): genera un JWT válido con el mismo código que usa la API.
const request = require('supertest');
const { crearToken } = require('../../src/modules/auth/auth.token');

const USUARIO_PRUEBA = { id_usuario: 1, email: 'admin@gimnasio.test', rol: 'admin' };

const tokenDePrueba = (usuario = USUARIO_PRUEBA) => crearToken(usuario).token;

const cabeceraAuth = (token = tokenDePrueba()) => ({ Authorization: `Bearer ${token}` });

// Igual que request(app), pero cada petición lleva Authorization: Bearer <token>.
const autenticado = (app, token = tokenDePrueba()) => {
  const metodos = ['get', 'post', 'put', 'patch', 'delete'];
  return Object.fromEntries(
    metodos.map((metodo) => [metodo, (url) => request(app)[metodo](url).set(cabeceraAuth(token))])
  );
};

module.exports = { USUARIO_PRUEBA, tokenDePrueba, cabeceraAuth, autenticado };
