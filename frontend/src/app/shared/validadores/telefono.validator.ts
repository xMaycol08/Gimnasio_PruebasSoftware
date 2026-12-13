import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Teléfono opcional: vacío o entre 7 y 15 dígitos (validarTelefono del back). */
export function telefonoOpcional(control: AbstractControl): ValidationErrors | null {
  const telefono = control.value ?? '';
  if (telefono === '' || /^\d{7,15}$/.test(telefono)) {
    return null;
  }
  return { telefono: 'El teléfono debe contener entre 7 y 15 dígitos' };
}
