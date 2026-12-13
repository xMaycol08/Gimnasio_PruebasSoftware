import { AbstractControl } from '@angular/forms';

/** Primer mensaje de error en texto del control (los validadores propios devuelven texto). */
export function primerError(control: AbstractControl | null): string | null {
  const errores = control?.errors;
  if (!errores) {
    return null;
  }
  const mensaje = Object.values(errores).find((valor): valor is string => typeof valor === 'string');
  return mensaje ?? null;
}
