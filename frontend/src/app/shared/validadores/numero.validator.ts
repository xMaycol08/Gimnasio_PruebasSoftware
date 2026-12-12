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

/** Como mucho `decimales` cifras decimales; un valor vacío lo controla otro validador. */
export function maxDecimales(decimales: number, mensaje: string): ValidatorFn {
  const factor = 10 ** decimales;
  return (control: AbstractControl): ValidationErrors | null => {
    const valor: unknown = control.value;
    if (typeof valor !== 'number') {
      return null;
    }
    return Math.round(valor * factor) / factor === valor ? null : { decimales: mensaje };
  };
}
