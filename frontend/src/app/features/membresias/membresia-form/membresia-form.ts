import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { MembresiaService } from '../membresia.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { Membresia, MembresiaDatos } from '../../../shared/modelos/membresia';
import { enteroPositivo, numeroEntre } from '../../../shared/validadores/numero.validator';
import { primerError } from '../../../shared/validadores/primer-error';
import { longitudEntre } from '../../../shared/validadores/texto.validator';

type CampoMembresia = 'nombre' | 'precio' | 'duracion_dias';

/** Alta (`/membresias/nueva`) y edición (`/membresias/:id/editar`) con las reglas del back. */
@Component({
  selector: 'app-membresia-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './membresia-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MembresiaForm implements OnInit {
  private readonly servicio = inject(MembresiaService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly router = inject(Router);

  readonly id = input<string>();
  readonly edicion = computed(() => this.id() !== undefined);

  readonly cargando = signal(false);
  readonly errorCarga = signal<string | null>(null);
  readonly guardando = signal(false);
  readonly enviado = signal(false);
  readonly error = signal<string | null>(null);

  readonly formulario = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [longitudEntre(1, 30, 'El nombre es obligatorio y debe tener entre 1 y 30 caracteres')],
    }),
    precio: new FormControl<number | null>(null, {
      validators: [numeroEntre(0, 1_000_000, 'El precio debe ser mayor a 0 y menor a 1,000,000')],
    }),
    duracion_dias: new FormControl<number | null>(null, {
      validators: [enteroPositivo('La duración en días debe ser un número entero mayor a 0')],
    }),
  });

  /** El back guarda el nombre recortado y en minúsculas (CP-MEM-01). */
  private readonly nombre = toSignal(this.formulario.controls.nombre.valueChanges, { initialValue: '' });
  readonly nombreNormalizado = computed(() => normalizarNombre(this.nombre()));

  ngOnInit(): void {
    if (this.edicion()) {
      this.cargar(Number(this.id()));
    }
  }

  errorDe(campo: CampoMembresia): string | null {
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
    const datos = this.datos();
    const peticion: Observable<Membresia> = this.edicion()
      ? this.servicio.actualizar(Number(this.id()), datos)
      : this.servicio.crear(datos);
    peticion.subscribe({
      next: () => {
        this.notificaciones.exito(
          this.edicion() ? 'Membresía actualizada correctamente' : 'Membresía creada correctamente',
        );
        void this.router.navigateByUrl('/membresias');
      },
      error: (error: ErrorApi) => {
        this.error.set(error.message);
        this.guardando.set(false);
      },
    });
  }

  private cargar(id: number): void {
    this.cargando.set(true);
    this.servicio.obtener(id).subscribe({
      next: ({ nombre, precio, duracion_dias }) => {
        this.formulario.setValue({ nombre, precio, duracion_dias });
        this.cargando.set(false);
      },
      error: (error: ErrorApi) => {
        this.errorCarga.set(error.message);
        this.cargando.set(false);
      },
    });
  }

  private datos(): MembresiaDatos {
    const { nombre, precio, duracion_dias } = this.formulario.getRawValue();
    // Los validadores ya garantizan que precio y duración son números.
    return { nombre: normalizarNombre(nombre), precio: precio as number, duracion_dias: duracion_dias as number };
  }
}

function normalizarNombre(nombre: string): string {
  return nombre.trim().toLowerCase();
}
