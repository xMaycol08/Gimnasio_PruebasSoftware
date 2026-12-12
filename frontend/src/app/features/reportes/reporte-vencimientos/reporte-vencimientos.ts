import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ReporteService } from '../reporte.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { MotivoMoroso, ReporteMorosos, ReportePorVencer } from '../../../shared/modelos/reporte';
import { hoy } from '../../../shared/utilidades/fechas';
import { fechaValida } from '../../../shared/validadores/fecha.validator';
import { enteroPositivo, numeroEntre } from '../../../shared/validadores/numero.validator';
import { primerError } from '../../../shared/validadores/primer-error';

const MENSAJE_DIAS = 'Los días deben ser un número entero entre 1 y 365';

const MOTIVOS: Record<MotivoMoroso, { etiqueta: string; clase: string }> = {
  MEMBRESIA_VENCIDA: { etiqueta: 'Membresía vencida', clase: 'etiqueta etiqueta-vencido' },
  PAGO_PENDIENTE: { etiqueta: 'Pago pendiente', clase: 'etiqueta etiqueta-pendiente' },
};

/** Clientes por vencer (E23) y morosos (E24) en una fecha, con las reglas de validación del back. */
@Component({
  selector: 'app-reporte-vencimientos',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './reporte-vencimientos.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReporteVencimientos implements OnInit {
  private readonly servicio = inject(ReporteService);

  readonly motivos = MOTIVOS;
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly porVencer = signal<ReportePorVencer | null>(null);
  readonly morosos = signal<ReporteMorosos | null>(null);

  readonly formulario = new FormGroup({
    dias: new FormControl<number | null>(7, {
      validators: [enteroPositivo(MENSAJE_DIAS), numeroEntre(0, 366, MENSAJE_DIAS)],
    }),
    fecha: new FormControl(hoy(), { nonNullable: true, validators: [fechaValida('Ingresa una fecha válida')] }),
  });

  ngOnInit(): void {
    this.consultar();
  }

  /** El reporte se consulta al abrir la pantalla: los errores se muestran desde el inicio. */
  errorDe(campo: 'dias' | 'fecha'): string | null {
    return primerError(this.formulario.controls[campo]);
  }

  restantes(dias: number): string {
    if (dias === 0) {
      return 'Vence hoy';
    }
    return dias === 1 ? '1 día' : `${dias} días`;
  }

  consultar(): void {
    if (this.formulario.invalid) {
      return;
    }
    const { dias, fecha } = this.formulario.getRawValue();
    this.cargando.set(true);
    this.error.set(null);
    forkJoin({
      porVencer: this.servicio.porVencer(dias as number, fecha),
      morosos: this.servicio.morosos(fecha),
    }).subscribe({
      next: ({ porVencer, morosos }) => {
        this.porVencer.set(porVencer);
        this.morosos.set(morosos);
        this.cargando.set(false);
      },
      error: (error: ErrorApi) => {
        this.error.set(error.message);
        this.porVencer.set(null);
        this.morosos.set(null);
        this.cargando.set(false);
      },
    });
  }
}
