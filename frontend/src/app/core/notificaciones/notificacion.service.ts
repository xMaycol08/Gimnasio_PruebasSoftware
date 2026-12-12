import { Injectable, signal } from '@angular/core';

const DURACION_MS = 5000;

/** Mensajes de éxito que sobreviven a la navegación (se muestran en el layout). */
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  readonly mensaje = signal<string | null>(null);
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  exito(mensaje: string): void {
    clearTimeout(this.temporizador);
    this.mensaje.set(mensaje);
    this.temporizador = setTimeout(() => this.mensaje.set(null), DURACION_MS);
  }

  cerrar(): void {
    clearTimeout(this.temporizador);
    this.mensaje.set(null);
  }
}
