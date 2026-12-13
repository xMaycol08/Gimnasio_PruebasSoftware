import { EstadoPago, Pago } from '../../shared/modelos/pago';

export type ClaveEstado = 'pagado' | 'pendiente' | 'anulado' | 'vencido';

export interface EstadoVisible {
  clave: ClaveEstado;
  etiqueta: string;
}

// Mismas transiciones que src/modules/pago/pago.validaciones.js (TRANSICIONES).
const TRANSICIONES: Record<EstadoPago, readonly EstadoPago[]> = {
  PENDIENTE: ['PAGADO', 'ANULADO'],
  PAGADO: ['ANULADO'],
  ANULADO: [],
};

const ETIQUETAS: Record<ClaveEstado, string> = {
  pagado: 'Pagado',
  pendiente: 'Pendiente',
  anulado: 'Anulado',
  vencido: 'Vencido',
};

/** Estado para mostrar: un PAGADO cuyo vencimiento ya pasó se ve como «Vencido». */
export function estadoVisible(pago: Pago, hoy: string): EstadoVisible {
  const vencido = pago.estado === 'PAGADO' && pago.fecha_vencimiento < hoy;
  const clave: ClaveEstado = vencido ? 'vencido' : (pago.estado.toLowerCase() as ClaveEstado);
  return { clave, etiqueta: ETIQUETAS[clave] };
}

export function transicionesDe(estado: EstadoPago): readonly EstadoPago[] {
  return TRANSICIONES[estado];
}
