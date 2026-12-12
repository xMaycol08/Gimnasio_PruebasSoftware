/**
 * Acceso tal como lo devuelve la API (`src/modules/acceso`). Las fechas y horas llegan en ISO 8601
 * (UTC). `permanencia_minutos` solo viene en los accesos cerrados.
 */
export interface Acceso {
  id_acceso: number;
  id_cliente: number;
  fecha_hora_entrada: string;
  fecha_hora_salida: string | null;
  permanencia_minutos?: number;
}

/** Fila de `GET /api/accesos/dentro`: acceso abierto con el nombre y la cédula del cliente. */
export interface AccesoDentro extends Acceso {
  nombre: string | null;
  cedula: string | null;
}
