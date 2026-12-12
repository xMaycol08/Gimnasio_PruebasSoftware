// Corrección parcial 1: pruebas recuperadas del commit 355d0b4 (revertido en el PR #15).
// Se agregan como archivo nuevo para no modificar membresia.servicio.test.js.
const crearServicio = require('../../src/modules/membresia/membresia.servicio');
const { ErrorNoEncontrado, ErrorConflicto } = require('../../src/shared/errores');

describe('Membresia Servicio (pruebas recuperadas de 355d0b4)', () => {
  let repositorioFalso;
  let servicio;

  beforeEach(() => {
    repositorioFalso = {
      crear: jest.fn(),
      listar: jest.fn(),
      buscarPorId: jest.fn(),
      actualizar: jest.fn(),
      eliminar: jest.fn(),
    };
    servicio = crearServicio({ repositorio: repositorioFalso });
  });

  test('crear - devuelve el registro si es exitoso', async () => {
    repositorioFalso.crear.mockResolvedValue({ id_membresia: 1, nombre: 'anual' });
    const res = await servicio.crear({ nombre: 'anual', precio: 10, duracion_dias: 7 });
    expect(res.id_membresia).toBe(1);
  });

  test('listar - devuelve todos los registros', async () => {
    repositorioFalso.listar.mockResolvedValue([{ id_membresia: 1 }]);
    const res = await servicio.listar();
    expect(res.length).toBe(1);
  });

  test('actualizar - lanza ErrorNoEncontrado si no existe', async () => {
    repositorioFalso.buscarPorId.mockResolvedValue(null);
    await expect(servicio.actualizar(99, { nombre: 'a', precio: 10, duracion_dias: 7 }))
      .rejects.toThrow(ErrorNoEncontrado);
  });

  test('actualizar - lanza ErrorConflicto si el nombre ya existe', async () => {
    repositorioFalso.buscarPorId.mockResolvedValue({ id_membresia: 1 });
    const errorPg = new Error('duplicado');
    errorPg.code = '23505';
    repositorioFalso.actualizar.mockRejectedValue(errorPg);
    await expect(servicio.actualizar(1, { nombre: 'a', precio: 10, duracion_dias: 7 }))
      .rejects.toThrow(ErrorConflicto);
  });

  test('actualizar - devuelve el registro actualizado si es exitoso', async () => {
    repositorioFalso.buscarPorId.mockResolvedValue({ id_membresia: 1 });
    repositorioFalso.actualizar.mockResolvedValue({ id_membresia: 1, nombre: 'nuevo' });
    const res = await servicio.actualizar(1, { nombre: 'nuevo', precio: 10, duracion_dias: 7 });
    expect(res.nombre).toBe('nuevo');
  });

  test('eliminar - lanza ErrorNoEncontrado si no existe', async () => {
    repositorioFalso.buscarPorId.mockResolvedValue(null);
    await expect(servicio.eliminar(99)).rejects.toThrow(ErrorNoEncontrado);
  });

  test('eliminar - no devuelve nada si es exitoso', async () => {
    repositorioFalso.buscarPorId.mockResolvedValue({ id_membresia: 1 });
    repositorioFalso.eliminar.mockResolvedValue();
    await expect(servicio.eliminar(1)).resolves.toBeUndefined();
  });
});
