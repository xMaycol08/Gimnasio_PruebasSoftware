import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClienteService } from '../cliente.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { Cliente } from '../../../shared/modelos/cliente';
import { coincide } from '../../../shared/utilidades/busqueda';
import { DialogoConfirmacion } from '../../../shared/ui/dialogo-confirmacion/dialogo-confirmacion';

@Component({
  selector: 'app-clientes-lista',
  imports: [RouterLink, DialogoConfirmacion],
  templateUrl: './clientes-lista.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientesLista implements OnInit {
  private readonly servicio = inject(ClienteService);
  private readonly notificaciones = inject(NotificacionService);

  readonly clientes = signal<Cliente[]>([]);
  readonly cargando = signal(true);
  readonly errorCarga = signal<string | null>(null);
  readonly errorAccion = signal<string | null>(null);
  readonly busqueda = signal('');
  readonly porEliminar = signal<Cliente | null>(null);
  readonly eliminando = signal(false);

  readonly filtrados = computed(() =>
    this.clientes().filter((c) => coincide([c.nombre, c.cedula, c.email, c.telefono], this.busqueda())),
  );

  readonly contador = computed(() => {
    const total = this.clientes().length;
    const visibles = this.filtrados().length;
    return visibles === total ? `${total} clientes` : `${visibles} de ${total} clientes`;
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.servicio.listar().subscribe({
      next: (clientes) => {
        this.clientes.set(clientes);
        this.cargando.set(false);
      },
      error: (error: ErrorApi) => {
        this.errorCarga.set(error.message);
        this.cargando.set(false);
      },
    });
  }

  buscar(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
  }

  eliminar(cliente: Cliente): void {
    this.eliminando.set(true);
    this.errorAccion.set(null);
    this.servicio.eliminar(cliente.id_cliente).subscribe({
      next: () => {
        this.clientes.update((lista) => lista.filter((c) => c.id_cliente !== cliente.id_cliente));
        this.notificaciones.exito('Cliente eliminado correctamente');
        this.cerrarDialogo();
      },
      error: (error: ErrorApi) => {
        this.errorAccion.set(error.message);
        this.cerrarDialogo();
      },
    });
  }

  cerrarDialogo(): void {
    this.eliminando.set(false);
    this.porEliminar.set(null);
  }
}
