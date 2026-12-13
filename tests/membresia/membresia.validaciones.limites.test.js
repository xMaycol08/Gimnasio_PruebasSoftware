// Fase 7: casos del plan que faltaban en el back (CP-MEM-03 a 06). Valores límite de precio,
// tipo del precio, duración y longitud del nombre.
const { validarMembresia } = require('../../src/modules/membresia/membresia.validaciones');
const { ErrorValidacion } = require('../../src/shared/errores');

const base = { nombre: 'Plan Maycol', precio: 30, duracion_dias: 30 };

describe('membresía: valores límite', () => {
  test('CP-MEM-03 rechaza el precio 1 000 000 (límite excluido)', () => {
    expect(() => validarMembresia({ ...base, precio: 1000000 })).toThrow(
      'El precio debe ser mayor a 0 y menor a 1,000,000'
    );
  });

  test('CP-MEM-03 acepta el precio 999 999,99 (justo debajo del límite)', () => {
    expect(validarMembresia({ ...base, precio: 999999.99 }).precio).toBe(999999.99);
  });

  test('CP-MEM-03 acepta el precio mínimo 0,01', () => {
    expect(validarMembresia({ ...base, precio: 0.01 }).precio).toBe(0.01);
  });

  test.each([['30'], [null], [undefined], [true]])('CP-MEM-04 rechaza el precio %p (no es número)', (precio) => {
    expect(() => validarMembresia({ ...base, precio })).toThrow(ErrorValidacion);
  });

  test.each([[0], [-1], ['30'], [null]])('CP-MEM-05 rechaza la duración %p', (duracion_dias) => {
    expect(() => validarMembresia({ ...base, duracion_dias })).toThrow(
      'La duración en días debe ser un número entero mayor a 0'
    );
  });

  test('CP-MEM-05 acepta la duración mínima de 1 día', () => {
    expect(validarMembresia({ ...base, duracion_dias: 1 }).duracion_dias).toBe(1);
  });

  test('CP-MEM-06 rechaza el nombre vacío ""', () => {
    expect(() => validarMembresia({ ...base, nombre: '' })).toThrow(ErrorValidacion);
  });

  test('CP-MEM-06 rechaza un nombre de 31 caracteres', () => {
    expect(() => validarMembresia({ ...base, nombre: 'r'.repeat(31) })).toThrow(
      'El nombre es obligatorio y debe tener entre 1 y 30 caracteres'
    );
  });

  test('CP-MEM-06 acepta un nombre de 30 caracteres (límite)', () => {
    expect(validarMembresia({ ...base, nombre: 'R'.repeat(30) }).nombre).toBe('r'.repeat(30));
  });

  test('CP-MEM-06 cuenta la longitud después de quitar espacios', () => {
    expect(validarMembresia({ ...base, nombre: `  ${'a'.repeat(30)}  ` }).nombre).toHaveLength(30);
  });

  test('CP-MEM-06 rechaza un nombre que no es texto', () => {
    expect(() => validarMembresia({ ...base, nombre: 30 })).toThrow(ErrorValidacion);
  });
});
