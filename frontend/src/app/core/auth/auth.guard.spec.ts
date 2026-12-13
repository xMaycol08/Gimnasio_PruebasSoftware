// CP-AUTH-16: sin sesión redirige a /login; con sesión deja pasar.
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { authGuard, invitadoGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { TOKEN_FALSO } from '../../testing/datos';

describe('guards de autenticación', () => {
  const auth = { token: vi.fn<() => string | null>() };
  const ruta = {} as ActivatedRouteSnapshot;
  const estado = {} as RouterStateSnapshot;

  beforeEach(() => {
    // Arrange común
    auth.token.mockReset();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });

  function url(resultado: unknown): string {
    return TestBed.inject(Router).serializeUrl(resultado as UrlTree);
  }

  describe('authGuard', () => {
    it('debe dejar pasar cuando hay sesión vigente', () => {
      // Arrange
      auth.token.mockReturnValue(TOKEN_FALSO);

      // Act
      const resultado = TestBed.runInInjectionContext(() => authGuard(ruta, estado));

      // Assert
      expect(resultado).toBe(true);
    });

    it('debe redirigir a /login cuando no hay sesión', () => {
      // Arrange
      auth.token.mockReturnValue(null);

      // Act
      const resultado = TestBed.runInInjectionContext(() => authGuard(ruta, estado));

      // Assert
      expect(url(resultado)).toBe('/login');
    });
  });

  describe('invitadoGuard', () => {
    it('debe mostrar el login cuando no hay sesión', () => {
      // Arrange
      auth.token.mockReturnValue(null);

      // Act
      const resultado = TestBed.runInInjectionContext(() => invitadoGuard(ruta, estado));

      // Assert
      expect(resultado).toBe(true);
    });

    it('debe redirigir a /clientes cuando ya hay sesión', () => {
      // Arrange
      auth.token.mockReturnValue(TOKEN_FALSO);

      // Act
      const resultado = TestBed.runInInjectionContext(() => invitadoGuard(ruta, estado));

      // Assert
      expect(url(resultado)).toBe('/clientes');
    });
  });
});
