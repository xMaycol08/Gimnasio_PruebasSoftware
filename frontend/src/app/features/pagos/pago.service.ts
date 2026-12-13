import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import { EstadoPago, Pago, PagoDatos, Vigencia } from '../../shared/modelos/pago';

/**
 * Endpoints E14 a E18 (`/api/pagos`). El back no tiene PUT ni DELETE de pagos: una vez
 * registrado, un pago solo cambia de estado (`PENDIENTE → PAGADO | ANULADO`, `PAGADO → ANULADO`).
 */
@Injectable({ providedIn: 'root' })
export class PagoService {
  private readonly api = inject(ApiService);

  listar(idCliente?: number): Observable<Pago[]> {
    return this.api.get<Pago[]>('/pagos', idCliente === undefined ? undefined : { id_cliente: idCliente });
  }

  registrar(datos: PagoDatos): Observable<Pago> {
    return this.api.post<Pago>('/pagos', datos);
  }

  cambiarEstado(id: number, estado: EstadoPago): Observable<Pago> {
    return this.api.patch<Pago>(`/pagos/${id}/estado`, { estado });
  }

  vigencia(idCliente: number, fecha: string): Observable<Vigencia> {
    return this.api.get<Vigencia>(`/pagos/vigencia/${idCliente}`, { fecha });
  }
}
