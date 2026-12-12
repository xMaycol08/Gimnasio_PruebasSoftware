// CP-MEM-02 a CP-MEM-05: precio > 0 y < 1 000 000 (number), duración entera > 0.
import { FormControl } from '@angular/forms';
import { enteroPositivo, maxDecimales, numeroEntre } from './numero.validator';

const MENSAJE_PRECIO = 'El precio debe ser mayor a 0 y menor a 1,000,000';
const MENSAJE_DURACION = 'La duración en días debe ser un número entero mayor a 0';

describe('numeroEntre', () => {
  const precio = numeroEntre(0, 1_000_000, MENSAJE_PRECIO);

  it.each([0.01, 30, 999999.99])('debe aceptar el precio %s', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = precio(control);

    // Assert
    expect(resultado).toBeNull();
  });

  // CP-MEM-02, CP-MEM-03, CP-MEM-04
  it.each([0, -5, 1_000_000, null, '30', Number.NaN])('debe marcar error cuando el precio es %j', (valor) => {
    // Arrange
    const control = new FormControl<unknown>(valor);

    // Act
    const resultado = precio(control);

    // Assert
    expect(resultado).toEqual({ numero: MENSAJE_PRECIO });
  });
});

describe('enteroPositivo', () => {
  const duracion = enteroPositivo(MENSAJE_DURACION);

  it.each([1, 30, 365])('debe aceptar la duración %s', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = duracion(control);

    // Assert
    expect(resultado).toBeNull();
  });

  // CP-MEM-05
  it.each([0, -1, 1.5, null, '30'])('debe marcar error cuando la duración es %j', (valor) => {
    // Arrange
    const control = new FormControl<unknown>(valor);

    // Act
    const resultado = duracion(control);

    // Assert
    expect(resultado).toEqual({ entero: MENSAJE_DURACION });
  });
});

// CP-PAG-04: el monto admite como máximo 2 decimales (validarMonto del back).
describe('maxDecimales', () => {
  const MENSAJE = 'El monto admite como máximo 2 decimales';

  it.each([30, 30.5, 999999.99, null])('debe aceptar %j', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = maxDecimales(2, MENSAJE)(control);

    // Assert
    expect(resultado).toBeNull();
  });

  it.each([10.123, 0.001])('debe rechazar %j', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = maxDecimales(2, MENSAJE)(control);

    // Assert
    expect(resultado).toEqual({ decimales: MENSAJE });
  });
});
