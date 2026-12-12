import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ClienteService } from '../cliente.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { Cliente, ClienteDatos } from '../../../shared/modelos/cliente';
import { cedulaEcuatoriana } from '../../../shared/validadores/cedula.validator';
import { correoElectronico } from '../../../shared/validadores/correo.validator';
import { primerError } from '../../../shared/validadores/primer-error';
import { telefonoOpcional } from '../../../shared/validadores/telefono.validator';
import { longitudEntre, obligatorio } from '../../../shared/validadores/texto.validator';

type CampoCliente = 'nombre' | 'cedula' | 'telefono' | 'email';

/** Alta (`/clientes/nuevo`) y edición (`/clientes/:id/editar`) con las reglas del back. */
@Component({
  selector: 'app-cliente-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './cliente-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClienteForm implements OnInit {
  private readonly servicio = inject(ClienteService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly router = inject(Router);

  /** Parámetro `:id` de la ruta (vacío en el alta). */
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
      validators: [longitudEntre(1, 100, 'El nombre debe tener entre 1 y 100 caracteres')],
    }),
    cedula: new FormControl('', {
      nonNullable: true,
      validators: [obligatorio('La cédula es obligatoria'), cedulaEcuatoriana],
    }),
    telefono: new FormControl('', { nonNullable: true, validators: [telefonoOpcional] }),
    email: new FormControl('', { nonNullable: true, validators: [correoElectronico] }),
  });

  ngOnInit(): void {
    if (this.edicion()) {
      this.cargar(Number(this.id()));
    }
  }

  errorDe(campo: CampoCliente): string | null {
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
    const peticion: Observable<Cliente> = this.edicion()
      ? this.servicio.actualizar(Number(this.id()), datos)
      : this.servicio.crear(datos);
    peticion.subscribe({
      next: () => {
        this.notificaciones.exito(this.edicion() ? 'Cliente actualizado correctamente' : 'Cliente creado correctamente');
        void this.router.navigateByUrl('/clientes');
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
      next: (cliente) => {
        this.formulario.setValue({
          nombre: cliente.nombre,
          cedula: cliente.cedula,
          telefono: cliente.telefono ?? '',
          email: cliente.email,
        });
        this.cargando.set(false);
      },
      error: (error: ErrorApi) => {
        this.errorCarga.set(error.message);
        this.cargando.set(false);
      },
    });
  }

  /** Mismo formato que guarda el back: nombre recortado, correo en minúsculas, teléfono o null. */
  private datos(): ClienteDatos {
    const { nombre, cedula, telefono, email } = this.formulario.getRawValue();
    return {
      nombre: nombre.trim(),
      cedula,
      telefono: telefono === '' ? null : telefono,
      email: email.trim().toLowerCase(),
    };
  }
}
