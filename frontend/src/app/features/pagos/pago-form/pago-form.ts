import { CurrencyPipe, DatePipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, catchError, filter, forkJoin, map, merge, of, switchMap } from 'rxjs';
import { PagoService } from '../pago.service';
import { ClienteService } from '../../clientes/cliente.service';
import { MembresiaService } from '../../membresias/membresia.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { Cliente } from '../../../shared/modelos/cliente';
import { Membresia } from '../../../shared/modelos/membresia';
import { EstadoPago, PagoDatos, Vigencia } from '../../../shared/modelos/pago';
import { esFechaValida, hoy, sumarDias } from '../../../shared/utilidades/fechas';
import { fechaValida } from '../../../shared/validadores/fecha.validator';
import { maxDecimales, numeroEntre } from '../../../shared/validadores/numero.validator';
import { primerError } from '../../../shared/validadores/primer-error';
import { obligatorio } from '../../../shared/validadores/texto.validator';

type CampoPago = 'id_cliente' | 'id_membresia' | 'fecha_pago' | 'monto';

/**
 * Registro de pagos (`/pagos/nuevo`) y renovación (`/pagos/nuevo?cliente=&membresia=`).
 * Replica las reglas de `pago.validaciones.js` y anticipa el vencimiento que calculará el back,
 * incluida la renovación anticipada (el periodo nuevo empieza al vencer el vigente).
 */
@Component({
  selector: 'app-pago-form',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './pago-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagoForm implements OnInit {
  private readonly pagos = inject(PagoService);
  private readonly clientesServicio = inject(ClienteService);
  private readonly membresiasServicio = inject(MembresiaService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly router = inject(Router);

  /** Query params de «Renovar» (llegan como input por withComponentInputBinding). */
  readonly cliente = input<string>();
  readonly membresia = input<string>();
  readonly titulo = computed(() => (this.cliente() === undefined ? 'Registrar pago' : 'Renovar membresía'));

  readonly clientes = signal<Cliente[]>([]);
  readonly membresias = signal<Membresia[]>([]);
  readonly cargando = signal(true);
  readonly errorCarga = signal<string | null>(null);
  readonly guardando = signal(false);
  readonly enviado = signal(false);
  readonly error = signal<string | null>(null);
  readonly vigencia = signal<Vigencia | null>(null);

  readonly formulario = new FormGroup({
    id_cliente: new FormControl<number | null>(null, { validators: [obligatorio('Selecciona un cliente')] }),
    id_membresia: new FormControl<number | null>(null, {
      validators: [obligatorio('Selecciona una membresía')],
    }),
    fecha_pago: new FormControl(hoy(), {
      nonNullable: true,
      validators: [fechaValida('La fecha de pago debe ser una fecha válida')],
    }),
    estado: new FormControl<EstadoPago>('PAGADO', { nonNullable: true }),
    monto: new FormControl<number | null>(null, {
      validators: [
        numeroEntre(0, 1_000_000, 'El monto debe ser mayor a 0 y menor a 1,000,000'),
        maxDecimales(2, 'El monto admite como máximo 2 decimales'),
      ],
    }),
  });

  private readonly valores = toSignal(
    this.formulario.valueChanges.pipe(map(() => this.formulario.getRawValue())),
    { initialValue: this.formulario.getRawValue() },
  );

  readonly membresiaElegida = computed(
    () => this.membresias().find((m) => m.id_membresia === this.valores().id_membresia) ?? null,
  );

  /** Vencimiento vigente desde el que se encadena el nuevo periodo (solo si se registra PAGADO). */
  readonly renovacionDesde = computed(() => {
    const vigencia = this.vigencia();
    return this.valores().estado === 'PAGADO' && vigencia?.vigente ? vigencia.fecha_vencimiento : null;
  });

  readonly vencimientoEstimado = computed(() => {
    const membresia = this.membresiaElegida();
    const { fecha_pago } = this.valores();
    if (!membresia || !esFechaValida(fecha_pago)) {
      return null;
    }
    return sumarDias(this.renovacionDesde() ?? fecha_pago, membresia.duracion_dias);
  });

  constructor() {
    const { id_cliente, id_membresia, fecha_pago } = this.formulario.controls;

    // CP-PAG-15: el monto toma el precio de la membresía elegida.
    id_membresia.valueChanges
      .pipe(
        map((id) => this.membresias().find((m) => m.id_membresia === id)),
        filter((elegida): elegida is Membresia => elegida !== undefined),
        takeUntilDestroyed(),
      )
      .subscribe((elegida) => this.formulario.controls.monto.setValue(elegida.precio));

    // CP-PAG-03: vigencia del cliente en la fecha del pago (E16) para anticipar la renovación.
    merge(id_cliente.valueChanges, fecha_pago.valueChanges)
      .pipe(
        switchMap(() => this.consultarVigencia()),
        takeUntilDestroyed(),
      )
      .subscribe((vigencia) => this.vigencia.set(vigencia));
  }

  ngOnInit(): void {
    forkJoin({ clientes: this.clientesServicio.listar(), membresias: this.membresiasServicio.listar() }).subscribe({
      next: ({ clientes, membresias }) => {
        this.clientes.set(clientes);
        this.membresias.set(membresias);
        this.cargando.set(false);
        this.preseleccionar();
      },
      error: (error: ErrorApi) => {
        this.errorCarga.set(error.message);
        this.cargando.set(false);
      },
    });
  }

  errorDe(campo: CampoPago): string | null {
    const control = this.formulario.controls[campo];
    return control.touched || this.enviado() ? primerError(control) : null;
  }

  guardar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid) {
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    this.pagos.registrar(this.datos()).subscribe({
      next: (pago) => {
        const vence = formatDate(pago.fecha_vencimiento, 'dd/MM/yyyy', 'en-US');
        this.notificaciones.exito(`Pago registrado. Vence el ${vence}`);
        void this.router.navigateByUrl('/pagos');
      },
      error: (error: ErrorApi) => {
        this.error.set(error.message);
        this.guardando.set(false);
      },
    });
  }

  private consultarVigencia(): Observable<Vigencia | null> {
    const { id_cliente, fecha_pago } = this.formulario.getRawValue();
    if (id_cliente === null || !esFechaValida(fecha_pago)) {
      return of(null);
    }
    return this.pagos.vigencia(id_cliente, fecha_pago).pipe(catchError(() => of(null)));
  }

  /** Renovar: elige el cliente y la membresía del pago, si todavía existen. */
  private preseleccionar(): void {
    const idCliente = Number(this.cliente());
    const idMembresia = Number(this.membresia());
    if (this.membresias().some((m) => m.id_membresia === idMembresia)) {
      this.formulario.controls.id_membresia.setValue(idMembresia);
    }
    if (this.clientes().some((c) => c.id_cliente === idCliente)) {
      this.formulario.controls.id_cliente.setValue(idCliente);
    }
  }

  private datos(): PagoDatos {
    const { id_cliente, id_membresia, fecha_pago, monto, estado } = this.formulario.getRawValue();
    // Los validadores ya garantizan que no son null.
    return {
      id_cliente: id_cliente as number,
      id_membresia: id_membresia as number,
      fecha_pago,
      monto: monto as number,
      estado,
    };
  }
}
