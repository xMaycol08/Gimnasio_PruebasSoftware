// Traduce cada código de error del back (plan, sección 2) a un mensaje claro en español.
import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { ErrorApi, aErrorApi, mensajeError } from './mensaje-error';

function respuesta(status: number, error: unknown = null, headers?: HttpHeaders): HttpErrorResponse {
  return new HttpErrorResponse({ status, error, headers });
}

describe('mensajeError', () => {
  it.each([400, 404, 409, 422])(
    'debe usar el mensaje del servidor cuando el estado es %s y el back envía { error }',
    (status) => {
      // Arrange
      const error = respuesta(status, { error: 'La cédula ya está registrada' });

      // Act
      const mensaje = mensajeError(error);

      // Assert
      expect(mensaje).toBe('La cédula ya está registrada');
    },
  );

  it.each([
    [400, 'Los datos enviados no son válidos.'],
    [404, 'El recurso solicitado no existe.'],
    [409, 'La operación entra en conflicto con datos ya registrados.'],
    [422, 'La operación no cumple una regla del negocio.'],
  ])('debe usar un mensaje por defecto cuando el estado es %s y no hay cuerpo', (status, esperado) => {
    // Arrange
    const error = respuesta(status, 'texto plano');

    // Act
    const mensaje = mensajeError(error);

    // Assert
    expect(mensaje).toBe(esperado);
  });

  it('debe ignorar un mensaje vacío del servidor cuando el estado es 400', () => {
    // Arrange
    const error = respuesta(400, { error: '   ' });

    // Act
    const mensaje = mensajeError(error);

    // Assert
    expect(mensaje).toBe('Los datos enviados no son válidos.');
  });

  it('debe pedir iniciar sesión de nuevo cuando el estado es 401', () => {
    // Arrange
    const error = respuesta(401, { error: 'Token inválido o expirado' });

    // Act
    const mensaje = mensajeError(error);

    // Assert
    expect(mensaje).toBe('Tu sesión expiró o no es válida. Inicia sesión de nuevo.');
  });

  it('debe indicar los segundos de espera cuando el estado es 429 con Retry-After', () => {
    // Arrange
    const error = respuesta(429, null, new HttpHeaders({ 'Retry-After': '42' }));

    // Act
    const mensaje = mensajeError(error);

    // Assert
    expect(mensaje).toBe('Demasiadas peticiones. Espera 42 segundos e inténtalo de nuevo.');
  });

  it('debe pedir esperar un momento cuando el estado es 429 sin Retry-After', () => {
    // Arrange
    const error = respuesta(429);

    // Act
    const mensaje = mensajeError(error);

    // Assert
    expect(mensaje).toBe('Demasiadas peticiones. Espera un momento e inténtalo de nuevo.');
  });

  it('debe avisar del tamaño cuando el estado es 413', () => {
    // Arrange
    const error = respuesta(413);

    // Act
    const mensaje = mensajeError(error);

    // Assert
    expect(mensaje).toBe('Los datos enviados son demasiado grandes.');
  });

  it.each([500, 503])('debe ocultar el detalle del servidor cuando el estado es %s', (status) => {
    // Arrange
    const error = respuesta(status, { error: 'detalle interno' });

    // Act
    const mensaje = mensajeError(error);

    // Assert
    expect(mensaje).toBe('Ocurrió un error en el servidor. Inténtalo más tarde.');
  });

  it('debe avisar que no hay conexión cuando el estado es 0', () => {
    // Arrange
    const error = respuesta(0);

    // Act
    const mensaje = mensajeError(error);

    // Assert
    expect(mensaje).toBe('No se pudo conectar con el servidor. Verifica que la API esté en ejecución.');
  });

  it('debe mostrar el código cuando el estado no está contemplado', () => {
    // Arrange
    const error = respuesta(418);

    // Act
    const mensaje = mensajeError(error);

    // Assert
    expect(mensaje).toBe('Ocurrió un error inesperado (código 418).');
  });

  it('debe dar un mensaje genérico cuando el error no viene de HTTP', () => {
    // Act
    const mensaje = mensajeError(new Error('fallo'));

    // Assert
    expect(mensaje).toBe('Ocurrió un error inesperado. Inténtalo de nuevo.');
  });
});

describe('aErrorApi', () => {
  it('debe conservar el estado y el mensaje traducido cuando es un error HTTP', () => {
    // Act
    const error = aErrorApi(respuesta(409, { error: 'El nombre de la membresía ya existe' }));

    // Assert
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error.estado).toBe(409);
    expect(error.message).toBe('El nombre de la membresía ya existe');
  });

  it('debe usar el estado 0 cuando el error no es HTTP', () => {
    // Act
    const error = aErrorApi('algo raro');

    // Assert
    expect(error.estado).toBe(0);
    expect(error.message).toBe('Ocurrió un error inesperado. Inténtalo de nuevo.');
  });

  it('debe devolver el mismo objeto cuando ya es un ErrorApi', () => {
    // Arrange
    const original = new ErrorApi(404, 'No existe');

    // Act
    const error = aErrorApi(original);

    // Assert
    expect(error).toBe(original);
  });
});
