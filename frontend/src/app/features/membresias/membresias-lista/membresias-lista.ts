import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MembresiaService } from '../membresia.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { Membresia } from '../../../shared/modelos/membresia';
import { coincide } from '../../../shared/utilidades/busqueda';
import { DialogoConfirmacion } from '../../../shared/ui/dialogo-confirmacion/dialogo-confirmacion';

@Component({
  selector: 'app-membresias-lista',
  imports: [RouterLink, CurrencyPipe, DialogoConfirmacion],
  templateUrl: './membresias-lista.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MembresiasLista implements OnInit {
  private readonly servicio = inject(MembresiaService);
  private readonly notificaciones = inject(NotificacionService);

  readonly membresias = signal<Membresia[]>([]);
  readonly cargando = signal(true);
  readonly errorCarga = signal<string | null>(null);
  readonly errorAccion = signal<string | null>(null);
  readonly busqueda = signal('');
  readonly porEliminar = signal<Membresia | null>(null);
  readonly eliminando = signal(false);

  readonly filtradas = computed(() => this.membresias().filter((m) => coincide([m.nombre], this.busqueda())));

  readonly contador = computed(() => {
    const total = this.membresias().length;
    const visibles = this.filtradas().length;
    return visibles === total ? `${total} membresías` : `${visibles} de ${total} membresías`;
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.servicio.listar().subscribe({
      next: (membresias) => {
        this.membresias.set(membresias);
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

  eliminar(membresia: Membresia): void {
    this.eliminando.set(true);
    this.errorAccion.set(null);
    this.servicio.eliminar(membresia.id_membresia).subscribe({
      next: () => {
        this.membresias.update((lista) => lista.filter((m) => m.id_membresia !== membresia.id_membresia));
        this.notificaciones.exito('Membresía eliminada correctamente');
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
