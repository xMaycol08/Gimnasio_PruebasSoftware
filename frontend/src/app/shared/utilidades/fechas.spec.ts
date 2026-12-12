// Replica src/shared/fechas.js del back con los mismos datos de prueba (tests/shared/fechas.test.js).
import { diasEntre, esFechaValida, hoy, sumarDias } from './fechas';

describe('fechas', () => {
  afterEach(() => vi.useRealTimers());

  it('debe devolver la fecha local de hoy como YYYY-MM-DD', () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 0, 5, 23, 30));

    // Act
    const fecha = hoy();

    // Assert
    expect(fecha).toBe('2026-01-05');
  });

  it.each(['2026-03-01', '2028-02-29', '2026-12-31'])('debe aceptar la fecha %s', (fecha) => {
    // Act
    const valida = esFechaValida(fecha);

    // Assert
    expect(valida).toBe(true);
  });

  it.each(['2026-02-30', '2027-02-29', '2026-13-01', '2026-3-1', '', null, 20260301])(
    'debe rechazar la fecha %j',
    (fecha) => {
      // Act
      const valida = esFechaValida(fecha);

      // Assert
      expect(valida).toBe(false);
    },
  );

  it.each([
    ['2026-01-31', 30, '2026-03-02'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-03-10', -9, '2026-03-01'],
    ['2026-03-10', 0, '2026-03-10'],
  ])('debe sumar a %s %i días y dar %s', (fecha, dias, esperado) => {
    // Act
    const resultado = sumarDias(fecha, dias);

    // Assert
    expect(resultado).toBe(esperado);
  });

  it.each([
    ['2026-03-01', '2026-03-31', 30],
    ['2026-03-31', '2026-03-01', -30],
    ['2028-02-28', '2028-03-01', 2],
  ])('debe contar los días calendario entre %s y %s', (desde, hasta, esperado) => {
    // Act
    const dias = diasEntre(desde, hasta);

    // Assert
    expect(dias).toBe(esperado);
  });
});
