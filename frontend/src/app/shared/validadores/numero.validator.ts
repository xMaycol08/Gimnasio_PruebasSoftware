import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Número (tipo number, no texto) estrictamente entre los dos límites. */
export function numeroEntre(minExclusivo: number, maxExclusivo: number, mensaje: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor: unknown = control.value;
    const valido = typeof valor === 'number' && valor > minExclusivo && valor < maxExclusivo;
    return valido ? null : { numero: mensaje };
  };
}

/** Entero mayor a 0 (tipo number). */
export function enteroPositivo(mensaje: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor: unknown = control.value;
    return Number.isInteger(valor) && (valor as number) > 0 ? null : { entero: mensaje };
  };
}
