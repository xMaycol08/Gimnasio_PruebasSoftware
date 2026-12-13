// Fase 7: casos del plan que faltaban en el back (CP-CLI-08, 09, 10 y el correo de 121 caracteres
// de CP-CLI-12). Nombres del equipo y datos inventados; las cédulas se calcularon con el algoritmo
// del módulo 10 y no corresponden a personas reales.
const {
  validarCedula,
  validarEmail,
  validarDatosCliente,
} = require('../../src/modules/cliente/cliente.validaciones');
const { ErrorValidacion } = require('../../src/shared/errores');

describe('cédula: provincia y tercer dígito (CP-CLI-08 a 10)', () => {
  test.each([
    ['2510034065', 'provincia 25'],
    ['0010034065', 'provincia 00'],
    ['2910034065', 'provincia 29 (entre 24 y 30)'],
    ['3110034065', 'provincia 31'],
  ])('CP-CLI-08 rechaza %s (%s)', (cedula) => {
    expect(() => validarCedula(cedula)).toThrow('La provincia de la cédula no es válida');
  });

  test.each(['1760034065', '1790034065'])('CP-CLI-09 rechaza el tercer dígito ≥ 6 en %s', (cedula) => {
    expect(() => validarCedula(cedula)).toThrow('El tercer dígito de la cédula no es válido');
  });

  test('CP-CLI-09 el tercer dígito 5 todavía es válido (límite)', () => {
    // 175003406 + dígito verificador
    expect(validarCedula('1750034066')).toBe('1750034066');
  });

  test('CP-CLI-10 acepta la provincia 30 (ecuatorianos en el exterior)', () => {
    expect(validarCedula('3010034068')).toBe('3010034068');
  });

  test.each([
    ['0110034063', 'provincia 01 (límite inferior)'],
    ['2410034066', 'provincia 24 (límite superior)'],
  ])('acepta %s (%s)', (cedula) => {
    expect(validarCedula(cedula)).toBe(cedula);
  });

  test('CP-CLI-10 un cliente con cédula de provincia 30 pasa la validación completa', () => {
    expect(
      validarDatosCliente({
        nombre: 'Danny Tiupul',
        cedula: '3010034068',
        telefono: '0990000004',
        email: 'Danny.Tiupul@Ejemplo.com',
      })
    ).toEqual({
      nombre: 'Danny Tiupul',
      cedula: '3010034068',
      telefono: '0990000004',
      email: 'danny.tiupul@ejemplo.com',
    });
  });
});

describe('correo: longitud máxima (CP-CLI-12)', () => {
  const dominio = '@ejemplo.com'; // 12 caracteres

  test('acepta un correo de 120 caracteres (límite)', () => {
    const correo = `${'m'.repeat(108)}${dominio}`;
    expect(correo).toHaveLength(120);
    expect(validarEmail(correo)).toBe(correo);
  });

  test('rechaza un correo de 121 caracteres', () => {
    const correo = `${'m'.repeat(109)}${dominio}`;
    expect(correo).toHaveLength(121);
    expect(() => validarEmail(correo)).toThrow(ErrorValidacion);
  });
});
