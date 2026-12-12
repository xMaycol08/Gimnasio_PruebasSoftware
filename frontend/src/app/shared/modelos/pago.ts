/** Estados del back (`src/modules/pago/pago.validaciones.js`). */
export type EstadoPago = 'PAGADO' | 'PENDIENTE' | 'ANULADO';

/** Pago tal como lo devuelve la API. Las fechas son texto 'YYYY-MM-DD'. */
export interface Pago {
  id_pago: number;
  id_cliente: number;
  id_membresia: number;
  fecha_pago: string;
  fecha_vencimiento: string;
  monto: number;
  estado: EstadoPago;
}

/** Cuerpo de `POST /api/pagos`. El vencimiento lo calcula el back. */
export interface PagoDatos {
  id_cliente: number;
  id_membresia: number;
  fecha_pago: string;
  monto: number;
  estado: EstadoPago;
}

/** Respuesta de `GET /api/pagos/vigencia/:idCliente`. */
export interface Vigencia {
  vigente: boolean;
  fecha_vencimiento: string | null;
}
