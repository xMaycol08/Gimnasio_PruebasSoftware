const db = require('../../src/config/db');
const repositorio = require('../../src/modules/auth/auth.repositorio');

jest.mock('../../src/config/db', () => ({ query: jest.fn() }));

describe('auth.repositorio', () => {
  afterEach(() => jest.clearAllMocks());

  test('buscarPorEmail devuelve el usuario o null', async () => {
    const usuario = { id_usuario: 1, email: 'admin@gimnasio.local', password_hash: 'h', rol: 'admin' };
    db.query.mockResolvedValueOnce({ rows: [usuario] }).mockResolvedValueOnce({ rows: [] });

    await expect(repositorio.buscarPorEmail('admin@gimnasio.local')).resolves.toEqual(usuario);
    await expect(repositorio.buscarPorEmail('nadie@gimnasio.local')).resolves.toBeNull();
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('FROM usuario'), ['admin@gimnasio.local']);
  });

  test('crear inserta el correo y el hash, sin la contraseña', async () => {
    db.query.mockResolvedValue({ rows: [{ id_usuario: 1, email: 'admin@gimnasio.local', rol: 'admin' }] });

    const creado = await repositorio.crear({ email: 'admin@gimnasio.local', password_hash: 'hash' });

    expect(creado.id_usuario).toBe(1);
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO usuario'), [
      'admin@gimnasio.local',
      'hash',
    ]);
  });

  test('actualizarHash cambia el hash del usuario', async () => {
    db.query.mockResolvedValue({ rows: [] });
    await repositorio.actualizarHash(1, 'nuevo');
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE usuario'), ['nuevo', 1]);
  });
});
