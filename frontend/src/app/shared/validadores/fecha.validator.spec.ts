// Fechas YYYY-MM-DD reales, como valida el back (fecha_pago, filtros de reportes).
import { FormControl, FormGroup } from '@angular/forms';
import { fechaValida, rangoFechas } from './fecha.validator';

const MENSAJE = 'Ingresa una fecha válida';

describe('fechaValida', () => {
  it('debe aceptar una fecha real en formato YYYY-MM-DD', () => {
    // Arrange
    const control = new FormControl('2026-12-12');

    // Act
    const resultado = fechaValida(MENSAJE)(control);

    // Assert
    expect(resultado).toBeNull();
  });

  // CP-PAG-04: fecha_pago "2026-02-30"
  it.each(['2026-02-30', '', null, '12/12/2026'])('debe rechazar %j con el mensaje indicado', (valor) => {
    // Arrange
    const control = new FormControl(valor);

    // Act
    const resultado = fechaValida(MENSAJE)(control);

    // Assert
    expect(resultado).toEqual({ fecha: MENSAJE });
  });
});

// CP-REP-06: mismas reglas que validarRango de reporte.asistencia.servicio.js.
describe('rangoFechas', () => {
  function grupo(desde: string, hasta: string): FormGroup {
    return new FormGroup({ desde: new FormControl(desde), hasta: new FormControl(hasta) });
  }

  it.each([
    ['2026-12-12', '2026-12-12'],
    ['2026-11-13', '2026-12-12'],
    ['2026-01-01', '2027-01-01'],
  ])('debe aceptar desde %s hasta %s', (desde, hasta) => {
    // Act
    const resultado = rangoFechas(366)(grupo(desde, hasta));

    // Assert
    expect(resultado).toBeNull();
  });

  it('debe rechazar cuando desde es posterior a hasta', () => {
    // Act
    const resultado = rangoFechas(366)(grupo('2026-12-13', '2026-12-12'));

    // Assert
    expect(resultado).toEqual({ rango: 'La fecha inicial no puede ser posterior a la final' });
  });

  it('debe rechazar un rango de más de 366 días contando ambos extremos', () => {
    // Act
    const resultado = rangoFechas(366)(grupo('2026-01-01', '2027-01-02'));

    // Assert
    expect(resultado).toEqual({ rango: 'El rango no puede superar 366 días' });
  });

  it('debe dejar el error a cada campo cuando alguna fecha no es válida', () => {
    // Act
    const resultado = rangoFechas(366)(grupo('', '2026-12-12'));

    // Assert
    expect(resultado).toBeNull();
  });
});
