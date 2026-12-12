import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Longitud entre `min` y `max` caracteres. Por defecto recorta espacios, igual que el back
 * con nombres; con `recortar: false` cuenta todo (contraseñas).
 */
export function longitudEntre(
  min: number,
  max: number,
  mensaje: string,
  { recortar = true }: { recortar?: boolean } = {},
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const texto = String(control.value ?? '');
    const longitud = (recortar ? texto.trim() : texto).length;
    return longitud >= min && longitud <= max ? null : { longitud: mensaje };
  };
}

/** Campo obligatorio sin recortar espacios (para contraseñas, que el back tampoco recorta). */
export function obligatorio(mensaje: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    control.value === null || control.value === '' ? { obligatorio: mensaje } : null;
}
