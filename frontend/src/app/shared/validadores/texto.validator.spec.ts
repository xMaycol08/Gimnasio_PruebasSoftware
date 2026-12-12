// CP-CLI-13 (nombre 1-100), CP-MEM-06 (nombre 1-30) y CP-AUTH-11 (contraseña 8-72).
import { FormControl } from '@angular/forms';
import { longitudEntre, obligatorio } from './texto.validator';

const MENSAJE = 'El nombre debe tener entre 1 y 100 caracteres';

describe('longitudEntre', () => {
  describe('recortando espacios (por defecto)', () => {
    const validador = longitudEntre(1, 100, MENSAJE);

    it.each(['A', 'x'.repeat(100), '  Danny  '])('debe aceptar el texto %j', (valor) => {
      // Arrange
      const control = new FormControl(valor);

      // Act
      const resultado = validador(control);

      // Assert
      expect(resultado).toBeNull();
    });

    it.each(['', '   ', null, 'x'.repeat(101)])('debe marcar error cuando el valor es %j', (valor) => {
      // Arrange
      const control = new FormControl(valor);

      // Act
      const resultado = validador(control);

      // Assert
      expect(resultado).toEqual({ longitud: MENSAJE });
    });
  });

  describe('sin recortar (contraseñas)', () => {
    const validador = longitudEntre(8, 72, 'La contraseña debe tener entre 8 y 72 caracteres', {
      recortar: false,
    });

    it('debe contar los espacios cuando no se recorta', () => {
      // Arrange
      const control = new FormControl('   abcde');

      // Act
      const resultado = validador(control);

      // Assert
      expect(resultado).toBeNull();
    });

    it('debe marcar error cuando la contraseña tiene 73 caracteres', () => {
      // Arrange
      const control = new FormControl('x'.repeat(73));

      // Act
      const resultado = validador(control);

      // Assert
      expect(resultado).toEqual({ longitud: 'La contraseña debe tener entre 8 y 72 caracteres' });
    });
  });
});

describe('obligatorio', () => {
  const validador = obligatorio('La contraseña es obligatoria');

  it.each(['', null])('debe marcar error cuando el valor es %j', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = validador(control);

    // Assert
    expect(resultado).toEqual({ obligatorio: 'La contraseña es obligatoria' });
  });

  it('debe aceptar cualquier texto no vacío, incluso solo espacios (el back no recorta contraseñas)', () => {
    // Arrange
    const control = new FormControl('  ');

    // Act
    const resultado = validador(control);

    // Assert
    expect(resultado).toBeNull();
  });
});
