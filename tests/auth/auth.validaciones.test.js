// CP-AUTH-04: validación de los datos de login.
const { validarCredenciales, validarEmail, validarPassword } = require('../../src/modules/auth/auth.validaciones');
const { ErrorValidacion } = require('../../src/shared/errores');

describe('auth.validaciones', () => {
  test('normaliza el correo (trim y minúsculas) y conserva la contraseña', () => {
    // Arrange
    const datos = { email: '  Admin@Gimnasio.Local ', password: 'clave-de-prueba' };
    // Act
    const resultado = validarCredenciales(datos);
    // Assert
    expect(resultado).toEqual({ email: 'admin@gimnasio.local', password: 'clave-de-prueba' });
  });

  test.each([undefined, null, [], 'texto'])('rechaza un cuerpo que no es un objeto: %p', (cuerpo) => {
    expect(() => validarCredenciales(cuerpo)).toThrow(ErrorValidacion);
  });

  test.each([
    ['sin email', { password: 'clave-de-prueba' }],
    ['email no texto', { email: 123, password: 'clave-de-prueba' }],
    ['email sin arroba', { email: 'admin.gimnasio.local', password: 'clave-de-prueba' }],
    ['email sin dominio', { email: 'admin@local', password: 'clave-de-prueba' }],
    ['email de 121 caracteres', { email: `${'a'.repeat(109)}@gimnasio.ec`, password: 'clave-de-prueba' }],
    ['sin password', { email: 'admin@gimnasio.local' }],
    ['password no texto', { email: 'admin@gimnasio.local', password: 12345678 }],
    ['password de 7 caracteres', { email: 'admin@gimnasio.local', password: '1234567' }],
    ['password de 73 caracteres', { email: 'admin@gimnasio.local', password: 'x'.repeat(73) }],
  ])('rechaza %s con 400', (_caso, datos) => {
    expect(() => validarCredenciales(datos)).toThrow(ErrorValidacion);
  });

  test('acepta contraseñas en los límites de 8 y 72 caracteres', () => {
    expect(validarPassword('x'.repeat(8))).toBe('x'.repeat(8));
    expect(validarPassword('x'.repeat(72))).toBe('x'.repeat(72));
  });

  test('acepta un correo de exactamente 120 caracteres', () => {
    const email = `${'a'.repeat(108)}@gimnasio.ec`;
    expect(validarEmail(email)).toBe(email);
  });
});
