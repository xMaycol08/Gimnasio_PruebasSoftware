import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import { Acceso, AccesoDentro } from '../../shared/modelos/acceso';

/**
 * Endpoints E19 a E22 (`/api/accesos`). La fecha y hora las pone el back (ahora), así la
 * permanencia no depende del reloj del navegador.
 */
@Injectable({ providedIn: 'root' })
export class AccesoService {
  private readonly api = inject(ApiService);

  registrarEntrada(idCliente: number): Observable<Acceso> {
    return this.api.post<Acceso>('/accesos/entrada', { id_cliente: idCliente });
  }

  registrarSalida(idCliente: number): Observable<Acceso> {
    return this.api.post<Acceso>('/accesos/salida', { id_cliente: idCliente });
  }

  dentro(): Observable<AccesoDentro[]> {
    return this.api.get<AccesoDentro[]>('/accesos/dentro');
  }

  listar(idCliente?: number): Observable<Acceso[]> {
    return this.api.get<Acceso[]>('/accesos', idCliente === undefined ? undefined : { id_cliente: idCliente });
  }
}
