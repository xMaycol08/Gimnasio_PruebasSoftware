// CP-CLI-11: teléfono opcional de 7 a 15 dígitos (valores límite 6/7/15/16).
import { FormControl } from '@angular/forms';
import { telefonoOpcional } from './telefono.validator';

const MENSAJE = { telefono: 'El teléfono debe contener entre 7 y 15 dígitos' };

describe('telefonoOpcional', () => {
  it.each(['', null])('debe aceptar el campo vacío cuando el valor es %j (es opcional)', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = telefonoOpcional(control);

    // Assert
    expect(resultado).toBeNull();
  });

  it.each(['1234567', '123456789012345'])('debe aceptar el teléfono en el límite %s', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = telefonoOpcional(control);

    // Assert
    expect(resultado).toBeNull();
  });

  it.each(['123456', '1234567890123456', '09999-9999', '   '])(
    'debe marcar error cuando el teléfono es %j',
    (valor) => {
      // Arrange
      const control = new FormControl(valor);

      // Act
      const resultado = telefonoOpcional(control);

      // Assert
      expect(resultado).toEqual(MENSAJE);
    },
  );
});
