/** `GET /api/reportes/vencimientos/por-vencer` */
export interface ReportePorVencer {
  fecha: string;
  dias: number;
  total: number;
  clientes: ClientePorVencer[];
}

export interface ClientePorVencer {
  id_cliente: number;
  nombre: string;
  email: string;
  fecha_vencimiento: string;
  dias_restantes: number;
}

export type MotivoMoroso = 'MEMBRESIA_VENCIDA' | 'PAGO_PENDIENTE';

/** `GET /api/reportes/vencimientos/morosos` */
export interface ReporteMorosos {
  fecha: string;
  total: number;
  clientes: ClienteMoroso[];
}

export interface ClienteMoroso {
  id_cliente: number;
  nombre: string;
  email: string;
  motivo: MotivoMoroso;
  ultimo_vencimiento: string | null;
}

/** `GET /api/reportes/asistencia` */
export interface ReporteAsistencia {
  desde: string;
  hasta: string;
  total_visitas: number;
  clientes: AsistenciaCliente[];
}

export interface AsistenciaCliente {
  id_cliente: number;
  nombre: string;
  visitas: number;
  minutos_totales: number;
  accesos_abiertos: number;
}
