import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AccesoService } from '../acceso.service';
import { ClienteService } from '../../clientes/cliente.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { Acceso, AccesoDentro } from '../../../shared/modelos/acceso';
import { Cliente } from '../../../shared/modelos/cliente';

/** Rechazo del back mostrado con un título según su código (404, 409, 422). */
interface Rechazo {
  titulo: string;
  mensaje: string;
  /** Cliente al que se le puede registrar un pago (solo en el 422 de la entrada). */
  clientePago: number | null;
}

const TITULOS: Record<number, string> = {
  404: 'Cliente no encontrado',
  409: 'Movimiento rechazado',
  422: 'Acceso denegado',
};

/** Recepción del gimnasio: entrada y salida, quién está dentro e historial (E19 a E22). */
@Component({
  selector: 'app-control-acceso',
  imports: [RouterLink, DatePipe],
  templateUrl: './control-acceso.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ControlAcceso implements OnInit {
  private readonly accesos = inject(AccesoService);
  private readonly clientesServicio = inject(ClienteService);
  private readonly notificaciones = inject(NotificacionService);

  readonly clientes = signal<Cliente[]>([]);
  readonly dentro = signal<AccesoDentro[]>([]);
  readonly historial = signal<Acceso[]>([]);
  readonly cargando = signal(true);
  readonly errorCarga = signal<string | null>(null);
  readonly seleccionado = signal<number | null>(null);
  readonly filtroCliente = signal<number | undefined>(undefined);
  readonly procesando = signal(false);
  readonly rechazo = signal<Rechazo | null>(null);

  private readonly nombres = computed(() => new Map(this.clientes().map((c) => [c.id_cliente, c.nombre])));

  readonly contadorDentro = computed(() => {
    const total = this.dentro().length;
    return `${total} ${total === 1 ? 'persona' : 'personas'} dentro`;
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    forkJoin({
      clientes: this.clientesServicio.listar(),
      dentro: this.accesos.dentro(),
      historial: this.accesos.listar(this.filtroCliente()),
    }).subscribe({
      next: ({ clientes, dentro, historial }) => {
        this.clientes.set(clientes);
        this.dentro.set(dentro);
        this.historial.set(historial);
        this.cargando.set(false);
      },
      error: (error: ErrorApi) => {
        this.errorCarga.set(error.message);
        this.cargando.set(false);
      },
    });
  }

  nombreDe(idCliente: number): string {
    return this.nombres().get(idCliente) ?? `Cliente #${idCliente}`;
  }

  /** La opción «Elige un cliente» está deshabilitada: siempre llega un id. */
  elegir(evento: Event): void {
    this.seleccionado.set(Number((evento.target as HTMLSelectElement).value));
  }

  registrarEntrada(): void {
    const idCliente = this.seleccionado() as number;
    this.iniciar();
    this.accesos.registrarEntrada(idCliente).subscribe({
      next: () => this.terminar(`Entrada registrada: ${this.nombreDe(idCliente)}`),
      error: (error: ErrorApi) => this.rechazar(error, idCliente),
    });
  }

  registrarSalida(idCliente: number): void {
    this.iniciar();
    this.accesos.registrarSalida(idCliente).subscribe({
      next: (acceso) =>
        this.terminar(`Salida registrada: ${this.nombreDe(idCliente)} · ${acceso.permanencia_minutos} min`),
      error: (error: ErrorApi) => this.rechazar(error, null),
    });
  }

  filtrar(evento: Event): void {
    this.filtroCliente.set(aId((evento.target as HTMLSelectElement).value));
    this.accesos.listar(this.filtroCliente()).subscribe({
      next: (historial) => this.historial.set(historial),
      error: (error: ErrorApi) => this.rechazar(error, null),
    });
  }

  private iniciar(): void {
    this.procesando.set(true);
    this.rechazo.set(null);
  }

  private terminar(mensaje: string): void {
    this.notificaciones.exito(mensaje);
    this.procesando.set(false);
    forkJoin({ dentro: this.accesos.dentro(), historial: this.accesos.listar(this.filtroCliente()) }).subscribe({
      next: ({ dentro, historial }) => {
        this.dentro.set(dentro);
        this.historial.set(historial);
      },
      error: (error: ErrorApi) => this.rechazar(error, null),
    });
  }

  private rechazar(error: ErrorApi, idClienteEntrada: number | null): void {
    this.procesando.set(false);
    this.rechazo.set({
      titulo: TITULOS[error.estado] ?? 'No se pudo completar la operación',
      mensaje: error.message,
      clientePago: error.estado === 422 ? idClienteEntrada : null,
    });
  }
}

/** Valor del filtro a id numérico; «Todos los clientes» (vacío) es `undefined`. */
function aId(valor: string): number | undefined {
  return valor === '' ? undefined : Number(valor);
}
