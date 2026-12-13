import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ReporteService } from '../reporte.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { ReporteAsistencia as Reporte } from '../../../shared/modelos/reporte';
import { hoy, sumarDias } from '../../../shared/utilidades/fechas';
import { fechaValida, rangoFechas } from '../../../shared/validadores/fecha.validator';
import { primerError } from '../../../shared/validadores/primer-error';

// Igual que el back (reporte.asistencia.servicio.js): 30 días por defecto y rango de hasta 366.
const DIAS_POR_DEFECTO = 30;
const RANGO_MAXIMO_DIAS = 366;

/** Visitas y minutos por cliente en un rango de fechas (E25). */
@Component({
  selector: 'app-reporte-asistencia',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './reporte-asistencia.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReporteAsistencia implements OnInit {
  private readonly servicio = inject(ReporteService);

  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly reporte = signal<Reporte | null>(null);

  readonly formulario = new FormGroup(
    {
      desde: new FormControl(sumarDias(hoy(), -(DIAS_POR_DEFECTO - 1)), {
        nonNullable: true,
        validators: [fechaValida('Ingresa una fecha válida')],
      }),
      hasta: new FormControl(hoy(), { nonNullable: true, validators: [fechaValida('Ingresa una fecha válida')] }),
    },
    { validators: [rangoFechas(RANGO_MAXIMO_DIAS)] },
  );

  ngOnInit(): void {
    this.consultar();
  }

  /** El reporte se consulta al abrir la pantalla: los errores se muestran desde el inicio. */
  errorDe(campo: 'desde' | 'hasta'): string | null {
    return primerError(this.formulario.controls[campo]);
  }

  errorRango(): string | null {
    return primerError(this.formulario);
  }

  consultar(): void {
    if (this.formulario.invalid) {
      return;
    }
    const { desde, hasta } = this.formulario.getRawValue();
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.asistencia(desde, hasta).subscribe({
      next: (reporte) => {
        this.reporte.set(reporte);
        this.cargando.set(false);
      },
      error: (error: ErrorApi) => {
        this.error.set(error.message);
        this.reporte.set(null);
        this.cargando.set(false);
      },
    });
  }
}
