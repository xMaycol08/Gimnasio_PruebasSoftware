import { AbstractControl, ValidationErrors } from '@angular/forms';

const MAXIMO = 120;
// Misma expresión que validarEmail del back (cliente y auth).
const FORMATO = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export function correoElectronico(control: AbstractControl): ValidationErrors | null {
  const correo = String(control.value ?? '').trim().toLowerCase();
  if (correo === '') {
    return { obligatorio: 'El correo electrónico es obligatorio' };
  }
  if (correo.length > MAXIMO || !FORMATO.test(correo)) {
    return { correo: 'El correo electrónico no es válido' };
  }
  return null;
}
