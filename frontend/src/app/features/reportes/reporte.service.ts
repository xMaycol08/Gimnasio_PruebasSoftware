import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import { ReporteAsistencia, ReporteMorosos, ReportePorVencer } from '../../shared/modelos/reporte';

/** Endpoints E23 a E25 (`/api/reportes/vencimientos/*` y `/api/reportes/asistencia`). */
@Injectable({ providedIn: 'root' })
export class ReporteService {
  private readonly api = inject(ApiService);

  porVencer(dias: number, fecha: string): Observable<ReportePorVencer> {
    return this.api.get<ReportePorVencer>('/reportes/vencimientos/por-vencer', { dias, fecha });
  }

  morosos(fecha: string): Observable<ReporteMorosos> {
    return this.api.get<ReporteMorosos>('/reportes/vencimientos/morosos', { fecha });
  }

  asistencia(desde: string, hasta: string): Observable<ReporteAsistencia> {
    return this.api.get<ReporteAsistencia>('/reportes/asistencia', { desde, hasta });
  }
}
