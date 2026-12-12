// Fase 7 (SonarQube, regla Web:S6819): los mensajes de estado (cargando, sesión expirada y éxito)
// deben usar el elemento nativo <output>, cuyo rol implícito es "status", en vez de un <div> o <p>
// con role="status": así lo anuncian todos los lectores de pantalla.
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { NotificacionService } from './core/notificaciones/notificacion.service';
import { EMAIL_ADMIN, TOKEN_FALSO } from './testing/datos';
import { porTestId } from './testing/dom';

describe('Accesibilidad de los mensajes de estado', () => {
  const auth = {
    token: vi.fn<() => string | null>(),
    usuario: () => EMAIL_ADMIN,
    cerrarSesion: vi.fn(),
    login: vi.fn(),
  };

  beforeEach(() => {
    // Arrange común: el back nunca responde (HttpTestingController), así la pantalla queda cargando
    auth.token.mockReset().mockReturnValue(TOKEN_FALSO);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
      ],
    });
  });

  it.each([
    '/clientes',
    '/clientes/1/editar',
    '/membresias',
    '/membresias/1/editar',
    '/pagos',
    '/pagos/nuevo',
    '/accesos',
    '/reportes/vencimientos',
    '/reportes/asistencia',
  ])('debe usar <output> para el estado de carga de %s', async (url) => {
    // Arrange
    const harness = await RouterTestingHarness.create();

    // Act
    await harness.navigateByUrl(url);
    harness.detectChanges();

    // Assert
    const estado = porTestId(harness.routeNativeElement!, 'estado-cargando');
    expect(estado?.tagName).toBe('OUTPUT');
  });

  it('debe usar <output> para el aviso de sesión expirada en el login', async () => {
    // Arrange
    auth.token.mockReturnValue(null);
    const harness = await RouterTestingHarness.create();

    // Act
    await harness.navigateByUrl('/login?motivo=sesion-expirada');
    harness.detectChanges();

    // Assert
    expect(porTestId(harness.routeNativeElement!, 'mensaje-sesion')?.tagName).toBe('OUTPUT');
  });

  it('debe usar <output> para el mensaje de éxito del layout', async () => {
    // Arrange
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/clientes');

    // Act
    TestBed.inject(NotificacionService).exito('Cliente de Danny Tiupul guardado');
    harness.detectChanges();

    // Assert
    const raiz = harness.fixture.nativeElement as HTMLElement;
    expect(porTestId(raiz, 'mensaje-exito')?.tagName).toBe('OUTPUT');
  });
});
