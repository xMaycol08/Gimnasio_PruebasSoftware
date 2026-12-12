import { HttpErrorResponse } from '@angular/common/http';

/** Error de la API ya traducido: estado HTTP (0 si no hubo respuesta) y mensaje para el usuario. */
export class ErrorApi extends Error {
  constructor(
    readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = 'ErrorApi';
  }
}

const GENERICO = 'Ocurrió un error inesperado. Inténtalo de nuevo.';

// Códigos cuyo mensaje del back es seguro y útil para el usuario (src/shared/errores.js).
const POR_DEFECTO: Record<number, string> = {
  400: 'Los datos enviados no son válidos.',
  404: 'El recurso solicitado no existe.',
  409: 'La operación entra en conflicto con datos ya registrados.',
  422: 'La operación no cumple una regla del negocio.',
};

const FIJOS: Record<number, string> = {
  0: 'No se pudo conectar con el servidor. Verifica que la API esté en ejecución.',
  401: 'Tu sesión expiró o no es válida. Inicia sesión de nuevo.',
  413: 'Los datos enviados son demasiado grandes.',
};

/** Traduce cualquier error de una llamada HTTP a un mensaje claro en español. */
export function mensajeError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return GENERICO;
  }
  const { status } = error;
  if (status in POR_DEFECTO) {
    return mensajeDelServidor(error) ?? POR_DEFECTO[status];
  }
  if (status in FIJOS) {
    return FIJOS[status];
  }
  if (status === 429) {
    const segundos = error.headers?.get('Retry-After');
    const espera = segundos ? `${segundos} segundos` : 'un momento';
    return `Demasiadas peticiones. Espera ${espera} e inténtalo de nuevo.`;
  }
  // 5xx: nunca se muestra el detalle del servidor.
  if (status >= 500) {
    return 'Ocurrió un error en el servidor. Inténtalo más tarde.';
  }
  return `Ocurrió un error inesperado (código ${status}).`;
}

/** Convierte cualquier error en un ErrorApi (deja intactos los que ya lo son). */
export function aErrorApi(error: unknown): ErrorApi {
  if (error instanceof ErrorApi) {
    return error;
  }
  const estado = error instanceof HttpErrorResponse ? error.status : 0;
  return new ErrorApi(estado, mensajeError(error));
}

/** El back responde `{ error: 'mensaje' }` (src/shared/manejadorErrores.js). */
function mensajeDelServidor(error: HttpErrorResponse): string | null {
  const cuerpo: unknown = error.error;
  if (typeof cuerpo === 'object' && cuerpo !== null && 'error' in cuerpo) {
    const mensaje = (cuerpo as { error: unknown }).error;
    if (typeof mensaje === 'string' && mensaje.trim() !== '') {
      return mensaje;
    }
  }
  return null;
}
