// CP-AUTH-10: el administrador se siembra con hash bcrypt y la semilla es idempotente.
const bcrypt = require('bcryptjs');
const { sembrarAdmin } = require('../../src/modules/auth/auth.semilla');
const { ErrorValidacion } = require('../../src/shared/errores');

const crearRepositorio = (existente = null) => {
  const datos = { usuario: existente };
  return {
    datos,
    buscarPorEmail: jest.fn(async () => datos.usuario),
    crear: jest.fn(async ({ email, password_hash }) => {
      datos.usuario = { id_usuario: 1, email, password_hash, rol: 'admin' };
      return datos.usuario;
    }),
    actualizarHash: jest.fn(async (_id, hash) => {
      datos.usuario = { ...datos.usuario, password_hash: hash };
    }),
  };
};

const CREDENCIALES = { email: 'Admin@Gimnasio.local', password: 'clave-de-prueba-1', rondas: 4 };

describe('auth.semilla: sembrarAdmin', () => {
  test('crea el admin guardando solo el hash bcrypt', async () => {
    // Arrange
    const repositorio = crearRepositorio();
    // Act
    const resultado = await sembrarAdmin({ repositorio, ...CREDENCIALES });
    // Assert
    expect(resultado).toBe('creado');
    const { email, password_hash } = repositorio.crear.mock.calls[0][0];
    expect(email).toBe('admin@gimnasio.local');
    expect(password_hash).not.toBe(CREDENCIALES.password);
    expect(password_hash).toMatch(/^\$2[aby]\$/);
    expect(bcrypt.compareSync(CREDENCIALES.password, password_hash)).toBe(true);
  });

  test('es idempotente: la segunda vez no cambia nada', async () => {
    const repositorio = crearRepositorio();
    await sembrarAdmin({ repositorio, ...CREDENCIALES });

    const resultado = await sembrarAdmin({ repositorio, ...CREDENCIALES });

    expect(resultado).toBe('sin-cambios');
    expect(repositorio.crear).toHaveBeenCalledTimes(1);
    expect(repositorio.actualizarHash).not.toHaveBeenCalled();
  });

  test('si la contraseña cambió, actualiza el hash', async () => {
    const repositorio = crearRepositorio();
    await sembrarAdmin({ repositorio, ...CREDENCIALES });

    const resultado = await sembrarAdmin({ repositorio, ...CREDENCIALES, password: 'clave-nueva-2026' });

    expect(resultado).toBe('actualizado');
    expect(bcrypt.compareSync('clave-nueva-2026', repositorio.datos.usuario.password_hash)).toBe(true);
  });

  test.each([
    ['correo inválido', { email: 'admin', password: 'clave-de-prueba-1' }],
    ['contraseña corta', { email: 'admin@gimnasio.local', password: 'corta' }],
    ['sin datos', {}],
  ])('rechaza %s', async (_caso, datos) => {
    const repositorio = crearRepositorio();
    await expect(sembrarAdmin({ repositorio, ...datos })).rejects.toThrow(ErrorValidacion);
    expect(repositorio.crear).not.toHaveBeenCalled();
  });

  test('por defecto usa el repositorio real y 10 rondas', async () => {
    jest.resetModules();
    jest.doMock('../../src/config/db', () => ({ query: jest.fn().mockResolvedValue({ rows: [] }) }));
    const { sembrarAdmin: sembrar } = require('../../src/modules/auth/auth.semilla');
    const db = require('../../src/config/db');

    await expect(sembrar({ email: 'admin@gimnasio.local', password: 'clave-de-prueba-1' })).resolves.toBe('creado');
    const hash = db.query.mock.calls[1][1][1];
    expect(bcrypt.getRounds(hash)).toBe(10);
    jest.dontMock('../../src/config/db');
  });
});
