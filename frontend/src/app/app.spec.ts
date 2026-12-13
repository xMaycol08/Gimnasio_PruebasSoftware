// Integración de la tabla de rutas real con los guards (CP-AUTH-16 de punta a punta en el front).
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { EMAIL_ADMIN, TOKEN_FALSO } from './testing/datos';
import { porTestId } from './testing/dom';

describe('App', () => {
  const auth = {
    token: vi.fn<() => string | null>(),
    usuario: () => EMAIL_ADMIN,
    cerrarSesion: vi.fn(),
  };

  beforeEach(() => {
    // Arrange común
    auth.token.mockReset().mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
      ],
    });
  });

  it('debe crear el componente raíz con su router-outlet', () => {
    // Act
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    // Assert
    expect((fixture.nativeElement as HTMLElement).querySelector('router-outlet')).not.toBeNull();
  });

  it('debe redirigir a /login cuando se entra a /clientes sin sesión', async () => {
    // Arrange
    const harness = await RouterTestingHarness.create();

    // Act
    await harness.navigateByUrl('/clientes');

    // Assert
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(porTestId(harness.routeNativeElement!, 'formulario-login')).not.toBeNull();
  });

  it('debe mostrar el layout con la lista de clientes cuando hay sesión', async () => {
    // Arrange
    auth.token.mockReturnValue(TOKEN_FALSO);
    const harness = await RouterTestingHarness.create();

    // Act
    await harness.navigateByUrl('/');

    // Assert
    expect(TestBed.inject(Router).url).toBe('/clientes');
    expect(porTestId(harness.routeNativeElement!, 'barra-lateral')).not.toBeNull();
  });

  it.each([
    ['/clientes/nuevo', 'formulario-cliente'],
    ['/membresias', 'boton-nueva-membresia'],
    ['/membresias/nueva', 'formulario-membresia'],
    ['/pagos', 'boton-nuevo-pago'],
    ['/pagos/nuevo', 'titulo-formulario'],
    ['/accesos', 'estado-cargando'],
    ['/reportes/asistencia', 'filtros-asistencia'],
  ])('debe cargar la pantalla de %s cuando hay sesión', async (url, testId) => {
    // Arrange
    auth.token.mockReturnValue(TOKEN_FALSO);
    const harness = await RouterTestingHarness.create();

    // Act
    await harness.navigateByUrl(url);
    harness.detectChanges();

    // Assert
    expect(TestBed.inject(Router).url).toBe(url);
    expect(porTestId(harness.routeNativeElement!, testId)).not.toBeNull();
  });

  it('debe abrir el reporte de vencimientos cuando se entra a /reportes', async () => {
    // Arrange
    auth.token.mockReturnValue(TOKEN_FALSO);
    const harness = await RouterTestingHarness.create();

    // Act
    await harness.navigateByUrl('/reportes');

    // Assert
    expect(TestBed.inject(Router).url).toBe('/reportes/vencimientos');
  });

  it('debe redirigir a /login cuando se entra a /pagos sin sesión', async () => {
    // Arrange
    const harness = await RouterTestingHarness.create();

    // Act
    await harness.navigateByUrl('/pagos');

    // Assert
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('debe volver al inicio cuando la ruta no existe', async () => {
    // Arrange
    auth.token.mockReturnValue(TOKEN_FALSO);
    const harness = await RouterTestingHarness.create();

    // Act
    await harness.navigateByUrl('/no-existe');

    // Assert
    expect(TestBed.inject(Router).url).toBe('/clientes');
  });
});
