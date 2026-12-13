// CP-CLI-12 y CP-AUTH-11: misma regla que validarEmail del back (cliente y auth).
import { FormControl } from '@angular/forms';
import { correoElectronico } from './correo.validator';

describe('correoElectronico', () => {
  it('debe aceptar el correo cuando tiene usuario, arroba y dominio con punto', () => {
    // Arrange
    const control = new FormControl('Maycol.Celi@Ejemplo.com');

    // Act
    const resultado = correoElectronico(control);

    // Assert
    expect(resultado).toBeNull();
  });

  it('debe aceptar el correo cuando tiene espacios alrededor (el back los recorta)', () => {
    // Arrange
    const control = new FormControl('  danny.tiupul@ejemplo.com  ');

    // Act
    const resultado = correoElectronico(control);

    // Assert
    expect(resultado).toBeNull();
  });

  it.each(['', '   ', null])('debe marcar obligatorio cuando el valor es %j', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = correoElectronico(control);

    // Assert
    expect(resultado).toEqual({ obligatorio: 'El correo electrónico es obligatorio' });
  });

  it.each(['sin-arroba', 'a@b', 'andres espinosa@ejemplo.com', 'andres@ejemplo.'])(
    'debe marcar formato inválido cuando el correo es %s',
    (valor) => {
      // Arrange
      const control = new FormControl(valor);

      // Act
      const resultado = correoElectronico(control);

      // Assert
      expect(resultado).toEqual({ correo: 'El correo electrónico no es válido' });
    },
  );

  it('debe marcar formato inválido cuando el correo tiene 121 caracteres', () => {
    // Arrange: 121 = 109 + '@ejemplo.com' (12)
    const control = new FormControl(`${'a'.repeat(109)}@ejemplo.com`);

    // Act
    const resultado = correoElectronico(control);

    // Assert
    expect(resultado).toEqual({ correo: 'El correo electrónico no es válido' });
  });

  it('debe aceptar el correo cuando tiene exactamente 120 caracteres', () => {
    // Arrange
    const control = new FormControl(`${'a'.repeat(108)}@ejemplo.com`);

    // Act
    const resultado = correoElectronico(control);

    // Assert
    expect(resultado).toBeNull();
  });
});
