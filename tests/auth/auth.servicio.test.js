// CP-AUTH-01 a 04: lógica del login.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crearServicio = require('../../src/modules/auth/auth.servicio');
const { ErrorNoAutenticado, ErrorValidacion } = require('../../src/shared/errores');

const CLAVE = 'clave-de-prueba-1';
const ADMIN = {
  id_usuario: 1,
  email: 'admin@gimnasio.local',
  password_hash: bcrypt.hashSync(CLAVE, 4),
  rol: 'admin',
};

const crearRepositorio = (usuario = ADMIN) => ({
  buscarPorEmail: jest.fn(async (email) => (usuario && usuario.email === email ? usuario : null)),
});

describe('auth.servicio: login', () => {
  test('con credenciales correctas devuelve un JWT de 1 hora (CP-AUTH-01)', async () => {
    // Arrange
    const repositorio = crearRepositorio();
    const servicio = crearServicio({ repositorio });
    // Act
    const resultado = await servicio.login({ email: 'ADMIN@gimnasio.local', password: CLAVE });
    // Assert
    expect(resultado.expiresIn).toBe(3600);
    expect(jwt.decode(resultado.token)).toMatchObject({ sub: '1', rol: 'admin' });
    expect(repositorio.buscarPorEmail).toHaveBeenCalledWith('admin@gimnasio.local');
  });

  test('con contraseña incorrecta responde 401 genérico (CP-AUTH-02)', async () => {
    const servicio = crearServicio({ repositorio: crearRepositorio() });
    const intento = servicio.login({ email: ADMIN.email, password: 'otra-clave-123' });
    await expect(intento).rejects.toThrow(ErrorNoAutenticado);
    await expect(intento).rejects.toThrow('Credenciales inválidas');
  });

  test('con usuario inexistente responde el MISMO 401 y aun así compara un hash (CP-AUTH-03)', async () => {
    // Arrange
    const comparar = jest.fn().mockResolvedValue(false);
    const servicio = crearServicio({ repositorio: crearRepositorio(null), comparar });
    // Act
    const intento = servicio.login({ email: 'nadie@gimnasio.local', password: CLAVE });
    // Assert
    await expect(intento).rejects.toThrow('Credenciales inválidas');
    expect(comparar).toHaveBeenCalledTimes(1);
  });

  test('con datos inválidos responde 400 sin consultar la base (CP-AUTH-04)', async () => {
    const repositorio = crearRepositorio();
    const servicio = crearServicio({ repositorio });
    await expect(servicio.login({ email: 'no-es-correo', password: '' })).rejects.toThrow(ErrorValidacion);
    expect(repositorio.buscarPorEmail).not.toHaveBeenCalled();
  });

  test('por defecto usa bcrypt y el repositorio real', () => {
    expect(() => crearServicio()).not.toThrow();
  });
});
