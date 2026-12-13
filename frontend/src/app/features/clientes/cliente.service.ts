import { Injectable } from '@angular/core';
import { RecursoService } from '../../core/http/recurso.service';
import { Cliente, ClienteDatos } from '../../shared/modelos/cliente';

/** Endpoints E04 a E08 (`/api/clientes`). */
@Injectable({ providedIn: 'root' })
export class ClienteService extends RecursoService<Cliente, ClienteDatos> {
  constructor() {
    super('/clientes');
  }
}
