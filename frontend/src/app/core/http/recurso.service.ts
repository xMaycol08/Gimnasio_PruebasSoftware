import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

/**
 * CRUD REST común a los módulos del back que siguen el mismo patrón
 * (`GET /ruta`, `GET /ruta/:id`, `POST /ruta`, `PUT /ruta/:id`, `DELETE /ruta/:id`).
 * `T` es el recurso devuelto y `D` el cuerpo que se envía al crear o actualizar.
 */
export abstract class RecursoService<T, D> {
  private readonly api = inject(ApiService);

  protected constructor(private readonly ruta: string) {}

  listar(): Observable<T[]> {
    return this.api.get<T[]>(this.ruta);
  }

  obtener(id: number): Observable<T> {
    return this.api.get<T>(`${this.ruta}/${id}`);
  }

  crear(datos: D): Observable<T> {
    return this.api.post<T>(this.ruta, datos);
  }

  actualizar(id: number, datos: D): Observable<T> {
    return this.api.put<T>(`${this.ruta}/${id}`, datos);
  }

  eliminar(id: number): Observable<void> {
    return this.api.delete(`${this.ruta}/${id}`);
  }
}
