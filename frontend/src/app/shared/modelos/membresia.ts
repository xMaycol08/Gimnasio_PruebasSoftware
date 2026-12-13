/** Membresía tal como la devuelve la API (`src/modules/membresia/membresia.repositorio.js`). */
export interface Membresia {
  id_membresia: number;
  nombre: string;
  precio: number;
  duracion_dias: number;
}

/** Cuerpo de `POST /api/membresias` y `PUT /api/membresias/:id`. */
export type MembresiaDatos = Omit<Membresia, 'id_membresia'>;
