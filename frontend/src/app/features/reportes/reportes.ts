import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

/** Contenedor de `/reportes`: pestañas de vencimientos y asistencia. */
@Component({
  selector: 'app-reportes',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <section class="pagina" aria-labelledby="titulo-reportes">
      <header class="pagina-cabecera">
        <div>
          <h1 id="titulo-reportes" class="pagina-titulo">Reportes</h1>
          <p class="pagina-subtitulo">Vencimientos, morosos y asistencia calculados por el back con datos reales.</p>
        </div>
      </header>
      <nav class="pestanas" aria-label="Reportes">
        <a
          class="pestana"
          routerLink="/reportes/vencimientos"
          routerLinkActive="activa"
          ariaCurrentWhenActive="page"
          data-testid="pestana-vencimientos"
          >Vencimientos</a
        >
        <a
          class="pestana"
          routerLink="/reportes/asistencia"
          routerLinkActive="activa"
          ariaCurrentWhenActive="page"
          data-testid="pestana-asistencia"
          >Asistencia</a
        >
      </nav>
      <router-outlet />
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reportes {}
