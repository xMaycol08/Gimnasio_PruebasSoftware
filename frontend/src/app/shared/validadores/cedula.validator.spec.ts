// CP-CLI-22: el validador del front replica la regla de src/modules/cliente/cliente.validaciones.js
// con los mismos datos de prueba (CP-CLI-06 a CP-CLI-10).
import { FormControl } from '@angular/forms';
import { cedulaEcuatoriana } from './cedula.validator';
import {
  CEDULA_CON_LETRAS,
  CEDULA_DIGITO_DUPLICADO_MAYOR_9,
  CEDULA_CORTA,
  CEDULA_LARGA,
  CEDULA_PROVINCIA_00,
  CEDULA_PROVINCIA_25,
  CEDULA_PROVINCIA_30,
  CEDULA_TERCER_DIGITO_6,
  CEDULA_VALIDA,
  CEDULA_VERIFICADOR_MALO,
} from '../../testing/datos';

describe('cedulaEcuatoriana', () => {
  it('debe aceptar una cédula válida cuando cumple provincia, tercer dígito y verificador', () => {
    // Arrange
    const control = new FormControl(CEDULA_VALIDA);

    // Act
    const resultado = cedulaEcuatoriana(control);

    // Assert
    expect(resultado).toBeNull();
  });

  // CP-CLI-10
  it('debe aceptar la cédula cuando la provincia es 30 (ecuatorianos en el exterior)', () => {
    // Arrange
    const control = new FormControl(CEDULA_PROVINCIA_30);

    // Act
    const resultado = cedulaEcuatoriana(control);

    // Assert
    expect(resultado).toBeNull();
  });

  it('debe aceptar la cédula cuando un dígito duplicado pasa de 9 y se le resta 9', () => {
    // Arrange
    const control = new FormControl(CEDULA_DIGITO_DUPLICADO_MAYOR_9);

    // Act
    const resultado = cedulaEcuatoriana(control);

    // Assert
    expect(resultado).toBeNull();
  });

  it.each(['', null])('debe no marcar error cuando el campo es %j (lo decide el validador de obligatorio)', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = cedulaEcuatoriana(control);

    // Assert
    expect(resultado).toBeNull();
  });

  // CP-CLI-06
  it.each([CEDULA_CORTA, CEDULA_LARGA, CEDULA_CON_LETRAS])(
    'debe marcar error de longitud cuando la cédula es %s',
    (cedula) => {
      // Arrange
      const control = new FormControl(cedula);

      // Act
      const resultado = cedulaEcuatoriana(control);

      // Assert
      expect(resultado).toEqual({ cedula: 'La cédula debe tener 10 dígitos' });
    },
  );

  // CP-CLI-08
  it.each([CEDULA_PROVINCIA_25, CEDULA_PROVINCIA_00])(
    'debe marcar error de provincia cuando la cédula es %s',
    (cedula) => {
      // Arrange
      const control = new FormControl(cedula);

      // Act
      const resultado = cedulaEcuatoriana(control);

      // Assert
      expect(resultado).toEqual({ cedula: 'La provincia de la cédula no es válida' });
    },
  );

  // CP-CLI-09
  it('debe marcar error cuando el tercer dígito es 6 o mayor', () => {
    // Arrange
    const control = new FormControl(CEDULA_TERCER_DIGITO_6);

    // Act
    const resultado = cedulaEcuatoriana(control);

    // Assert
    expect(resultado).toEqual({ cedula: 'El tercer dígito de la cédula no es válido' });
  });

  // CP-CLI-07
  it('debe marcar error cuando el dígito verificador no coincide', () => {
    // Arrange
    const control = new FormControl(CEDULA_VERIFICADOR_MALO);

    // Act
    const resultado = cedulaEcuatoriana(control);

    // Assert
    expect(resultado).toEqual({ cedula: 'La cédula no es válida' });
  });
});
