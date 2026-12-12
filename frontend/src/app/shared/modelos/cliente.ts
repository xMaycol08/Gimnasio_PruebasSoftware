/** Cliente tal como lo devuelve la API (`src/modules/cliente/cliente.repositorio.js`). */
export interface Cliente {
  id_cliente: number;
  nombre: string;
  cedula: string;
  telefono: string | null;
  email: string;
}

/** Cuerpo de `POST /api/clientes` y `PUT /api/clientes/:id`. */
export type ClienteDatos = Omit<Cliente, 'id_cliente'>;
