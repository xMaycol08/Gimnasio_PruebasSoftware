import { FormControl } from '@angular/forms';
import { primerError } from './primer-error';

describe('primerError', () => {
  it('debe devolver el primer mensaje cuando el control tiene errores con texto', () => {
    // Arrange
    const control = new FormControl('x');
    control.setErrors({ longitud: 'Muy corto', otro: 'Otro mensaje' });

    // Act
    const mensaje = primerError(control);

    // Assert
    expect(mensaje).toBe('Muy corto');
  });

  it('debe ignorar los errores sin texto cuando vienen de validadores de Angular', () => {
    // Arrange
    const control = new FormControl('x');
    control.setErrors({ required: true });

    // Act
    const mensaje = primerError(control);

    // Assert
    expect(mensaje).toBeNull();
  });

  it.each([null, new FormControl('valido')])('debe devolver null cuando no hay errores (%#)', (control) => {
    // Act
    const mensaje = primerError(control);

    // Assert
    expect(mensaje).toBeNull();
  });
});
