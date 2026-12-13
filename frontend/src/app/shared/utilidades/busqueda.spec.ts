import { coincide } from './busqueda';

describe('coincide', () => {
  it('debe encontrar el texto sin importar mayúsculas ni tildes', () => {
    // Act
    const resultado = coincide(['Rubén Bustos', 'ruben.bustos@ejemplo.com'], '  RUBEN ');

    // Assert
    expect(resultado).toBe(true);
  });

  it('debe coincidir con cualquier campo cuando la búsqueda está vacía', () => {
    // Act
    const resultado = coincide(['Danny Tiupul'], '   ');

    // Assert
    expect(resultado).toBe(true);
  });

  it('debe ignorar los campos nulos y devolver false cuando nada coincide', () => {
    // Act
    const resultado = coincide(['Andres Espinosa', null], 'maycol');

    // Assert
    expect(resultado).toBe(false);
  });
});
