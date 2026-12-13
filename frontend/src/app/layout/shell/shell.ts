import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { NotificacionService } from '../../core/notificaciones/notificacion.service';

interface Seccion {
  id: string;
  etiqueta: string;
  ruta: string;
}

/** Marco de las pantallas privadas: barra lateral, cabecera y avisos de éxito. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly notificaciones = inject(NotificacionService);

  readonly usuario = this.auth.usuario;
  readonly menuAbierto = signal(false);

  readonly secciones: Seccion[] = [
    { id: 'clientes', etiqueta: 'Clientes', ruta: '/clientes' },
    { id: 'membresias', etiqueta: 'Membresías', ruta: '/membresias' },
    { id: 'pagos', etiqueta: 'Pagos', ruta: '/pagos' },
    { id: 'accesos', etiqueta: 'Accesos', ruta: '/accesos' },
    { id: 'reportes', etiqueta: 'Reportes', ruta: '/reportes' },
  ];

  alternarMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  cerrarSesion(): void {
    this.auth.cerrarSesion();
    void this.router.navigateByUrl('/login');
  }
}
