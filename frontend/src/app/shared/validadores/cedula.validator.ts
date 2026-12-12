import { AbstractControl, ValidationErrors } from '@angular/forms';

const PROVINCIA_EXTERIOR = 30;
const PROVINCIA_MAXIMA = 24;

/**
 * Cédula ecuatoriana: misma regla y mismos mensajes que `validarCedula` del back
 * (src/modules/cliente/cliente.validaciones.js). El campo vacío lo decide otro validador.
 */
export function cedulaEcuatoriana(control: AbstractControl): ValidationErrors | null {
  const cedula = String(control.value ?? '');
  if (cedula === '') {
    return null;
  }
  if (!/^\d{10}$/.test(cedula)) {
    return { cedula: 'La cédula debe tener 10 dígitos' };
  }
  const provincia = Number(cedula.substring(0, 2));
  if (!((provincia >= 1 && provincia <= PROVINCIA_MAXIMA) || provincia === PROVINCIA_EXTERIOR)) {
    return { cedula: 'La provincia de la cédula no es válida' };
  }
  if (Number(cedula[2]) >= 6) {
    return { cedula: 'El tercer dígito de la cédula no es válido' };
  }
  return digitoVerificador(cedula) === Number(cedula[9]) ? null : { cedula: 'La cédula no es válida' };
}

/** Módulo 10: posiciones pares por 2 (restando 9 si pasa de 9) y las impares tal cual. */
function digitoVerificador(cedula: string): number {
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    const valor = Number(cedula[i]) * (i % 2 === 0 ? 2 : 1);
    suma += valor > 9 ? valor - 9 : valor;
  }
  return (10 - (suma % 10)) % 10;
}
