const { ErrorApp, ErrorNoAutenticado } = require('../../src/shared/errores');

describe('ErrorNoAutenticado', () => {
  test('es un ErrorApp con estado 401', () => {
    const error = new ErrorNoAutenticado('Credenciales inválidas');
    expect(error).toBeInstanceOf(ErrorApp);
    expect(error.estado).toBe(401);
    expect(error.name).toBe('ErrorNoAutenticado');
  });
});
