// Estado que ve el usuario y transiciones permitidas (validarTransicion de pago.validaciones.js).
import { estadoVisible, transicionesDe } from './estado-pago';
import { HOY, PAGO_ANDRES_VENCIDO, PAGO_DANNY_ANULADO, PAGO_MAYCOL, PAGO_RUBEN_PENDIENTE } from '../../testing/datos';

describe('estadoVisible', () => {
  it.each([
    ['PAGADO vigente', PAGO_MAYCOL, 'pagado', 'Pagado'],
    ['PENDIENTE', PAGO_RUBEN_PENDIENTE, 'pendiente', 'Pendiente'],
    ['ANULADO', PAGO_DANNY_ANULADO, 'anulado', 'Anulado'],
    ['PAGADO con el vencimiento pasado', PAGO_ANDRES_VENCIDO, 'vencido', 'Vencido'],
  ])('debe mostrar %s como %s', (_caso, pago, clave, etiqueta) => {
    // Act
    const estado = estadoVisible(pago, HOY);

    // Assert
    expect(estado).toEqual({ clave, etiqueta });
  });

  // CP-PAG-10: el día del vencimiento todavía es vigente
  it('debe mostrar Pagado cuando hoy es el día del vencimiento', () => {
    // Act
    const estado = estadoVisible(PAGO_MAYCOL, PAGO_MAYCOL.fecha_vencimiento);

    // Assert
    expect(estado.clave).toBe('pagado');
  });
});

describe('transicionesDe', () => {
  // CP-PAG-12, CP-PAG-13
  it.each([
    ['PENDIENTE', ['PAGADO', 'ANULADO']],
    ['PAGADO', ['ANULADO']],
    ['ANULADO', []],
  ] as const)('debe permitir desde %s pasar a %j', (estado, esperadas) => {
    // Act
    const transiciones = transicionesDe(estado);

    // Assert
    expect(transiciones).toEqual(esperadas);
  });
});
