import { Injectable } from '@angular/core';
import { RecursoService } from '../../core/http/recurso.service';
import { Membresia, MembresiaDatos } from '../../shared/modelos/membresia';

/** Endpoints E09 a E13 (`/api/membresias`). */
@Injectable({ providedIn: 'root' })
export class MembresiaService extends RecursoService<Membresia, MembresiaDatos> {
  constructor() {
    super('/membresias');
  }
}
