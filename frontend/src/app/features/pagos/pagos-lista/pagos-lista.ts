import { CurrencyPipe, DatePipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PagoService } from '../pago.service';
import { EstadoVisible, estadoVisible, transicionesDe } from '../estado-pago';
import { ClienteService } from '../../clientes/cliente.service';
import { MembresiaService } from '../../membresias/membresia.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { EstadoPago, Pago } from '../../../shared/modelos/pago';
import { coincide } from '../../../shared/utilidades/busqueda';
import { hoy } from '../../../shared/utilidades/fechas';
import { DialogoConfirmacion } from '../../../shared/ui/dialogo-confirmacion/dialogo-confirmacion';

/** Pago con los nombres resueltos y lo que se puede hacer con él. */
interface FilaPago {
  pago: Pago;
  cliente: string;
  membresia: string;
  estado: EstadoVisible;
  puedePagar: boolean;
  puedeAnular: boolean;
  puedeRenovar: boolean;
}

@Component({
  selector: 'app-pagos-lista',
  imports: [RouterLink, CurrencyPipe, DatePipe, DialogoConfirmacion],
  templateUrl: './pagos-lista.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagosLista implements OnInit {
  private readonly pagos = inject(PagoService);
  private readonly clientes = inject(ClienteService);
  private readonly membresias = inject(MembresiaService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly hoy = hoy();

  private readonly lista = signal<Pago[]>([]);
  private readonly nombresClientes = signal(new Map<number, string>());
  private readonly nombresMembresias = signal(new Map<number, string>());

  readonly cargando = signal(true);
  readonly errorCarga = signal<string | null>(null);
  readonly errorAccion = signal<string | null>(null);
  readonly busqueda = signal('');
  readonly porAnular = signal<FilaPago | null>(null);
  readonly procesando = signal(false);

  readonly filas = computed<FilaPago[]>(() =>
    this.lista().map((pago) => {
      const transiciones = transicionesDe(pago.estado);
      return {
        pago,
        cliente: this.nombresClientes().get(pago.id_cliente) ?? `Cliente #${pago.id_cliente}`,
        membresia: this.nombresMembresias().get(pago.id_membresia) ?? `Membresía #${pago.id_membresia}`,
        estado: estadoVisible(pago, this.hoy),
        puedePagar: transiciones.includes('PAGADO'),
        puedeAnular: transiciones.includes('ANULADO'),
        puedeRenovar: pago.estado === 'PAGADO',
      };
    }),
  );

  readonly filtradas = computed(() =>
    this.filas().filter((f) => coincide([f.cliente, f.membresia, f.estado.etiqueta], this.busqueda())),
  );

  readonly contador = computed(() => {
    const total = this.filas().length;
    const visibles = this.filtradas().length;
    return visibles === total ? `${total} pagos` : `${visibles} de ${total} pagos`;
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    forkJoin({
      pagos: this.pagos.listar(),
      clientes: this.clientes.listar(),
      membresias: this.membresias.listar(),
    }).subscribe({
      next: ({ pagos, clientes, membresias }) => {
        this.nombresClientes.set(new Map(clientes.map((c) => [c.id_cliente, c.nombre])));
        this.nombresMembresias.set(new Map(membresias.map((m) => [m.id_membresia, m.nombre])));
        this.lista.set(pagos);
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

  mensajeAnular(fila: FilaPago): string {
    const fecha = formatDate(fila.pago.fecha_pago, 'dd/MM/yyyy', 'en-US');
    return (
      `¿Anular el pago de «${fila.cliente}» (${fila.membresia}, ${fecha})? ` +
      'Un pago anulado deja de dar acceso y no se puede reactivar.'
    );
  }

  marcarPagado(fila: FilaPago): void {
    this.cambiarEstado(fila.pago, 'PAGADO', 'Pago marcado como pagado');
  }

  anular(fila: FilaPago): void {
    this.cambiarEstado(fila.pago, 'ANULADO', 'Pago anulado correctamente');
  }

  cerrarDialogo(): void {
    this.procesando.set(false);
    this.porAnular.set(null);
  }

  private cambiarEstado(pago: Pago, estado: EstadoPago, exito: string): void {
    this.procesando.set(true);
    this.errorAccion.set(null);
    this.pagos.cambiarEstado(pago.id_pago, estado).subscribe({
      next: (actualizado) => {
        this.lista.update((lista) => lista.map((p) => (p.id_pago === actualizado.id_pago ? actualizado : p)));
        this.notificaciones.exito(exito);
        this.cerrarDialogo();
      },
      error: (error: ErrorApi) => {
        this.errorAccion.set(error.message);
        this.cerrarDialogo();
      },
    });
  }
}
