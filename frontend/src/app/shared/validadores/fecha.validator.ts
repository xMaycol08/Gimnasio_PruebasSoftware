import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { diasEntre, esFechaValida } from '../utilidades/fechas';

/** Fecha 'YYYY-MM-DD' que existe en el calendario (lo que envía un `<input type="date">`). */
export function fechaValida(mensaje: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    esFechaValida(control.value) ? null : { fecha: mensaje };
}

/**
 * Validador de grupo para `{ desde, hasta }`: desde ≤ hasta y como mucho `maxDias` días contando
 * ambos extremos (validarRango de `reporte.asistencia.servicio.js`). Si alguna fecha no es válida,
 * el error lo da `fechaValida` en su campo.
 */
export function rangoFechas(maxDias: number): ValidatorFn {
  return (grupo: AbstractControl): ValidationErrors | null => {
    const desde: unknown = grupo.get('desde')?.value;
    const hasta: unknown = grupo.get('hasta')?.value;
    if (!esFechaValida(desde) || !esFechaValida(hasta)) {
      return null;
    }
    if (desde > hasta) {
      return { rango: 'La fecha inicial no puede ser posterior a la final' };
    }
    if (diasEntre(desde, hasta) + 1 > maxDias) {
      return { rango: `El rango no puede superar ${maxDias} días` };
    }
    return null;
  };
}
