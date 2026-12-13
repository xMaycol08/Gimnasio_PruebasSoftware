// CP-AUTH-14 (agrega el Bearer solo hacia la API) y CP-AUTH-15 (401 cierra sesión y redirige).
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { API, TOKEN_FALSO } from '../../testing/datos';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controlador: HttpTestingController;
  let router: Router;
  const auth = { token: vi.fn<() => string | null>(), cerrarSesion: vi.fn() };

  beforeEach(() => {
    // Arrange común
    auth.token.mockReset().mockReturnValue(TOKEN_FALSO);
    auth.cerrarSesion.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpClient);
    controlador = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => controlador.verify());

  describe('al enviar', () => {
    it('debe agregar Authorization Bearer cuando la petición va a la API y hay sesión', () => {
      // Act
      http.get(`${API}/clientes`).subscribe();
      const peticion = controlador.expectOne(`${API}/clientes`);

      // Assert
      expect(peticion.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN_FALSO}`);
      peticion.flush([]);
    });

    it('debe no agregar la cabecera cuando no hay sesión', () => {
      // Arrange
      auth.token.mockReturnValue(null);

      // Act
      http.get(`${API}/clientes`).subscribe();
      const peticion = controlador.expectOne(`${API}/clientes`);

      // Assert
      expect(peticion.request.headers.has('Authorization')).toBe(false);
      peticion.flush([]);
    });

    it('debe no agregar la cabecera cuando la petición va fuera de la API', () => {
      // Act
      http.get('https://otro.example/datos').subscribe();
      const peticion = controlador.expectOne('https://otro.example/datos');

      // Assert
      expect(peticion.request.headers.has('Authorization')).toBe(false);
      peticion.flush({});
    });
  });

  describe('al recibir un error', () => {
    it('debe cerrar la sesión y redirigir a /login cuando la API responde 401', () => {
      // Arrange
      let estado = 0;

      // Act
      http.get(`${API}/clientes`).subscribe({ error: (e) => (estado = e.status) });
      controlador
        .expectOne(`${API}/clientes`)
        .flush({ error: 'Token inválido o expirado' }, { status: 401, statusText: 'Unauthorized' });

      // Assert
      expect(auth.cerrarSesion).toHaveBeenCalledOnce();
      expect(router.navigate).toHaveBeenCalledWith(['/login'], {
        queryParams: { motivo: 'sesion-expirada' },
      });
      expect(estado).toBe(401);
    });

    it('debe dejar pasar el 401 sin cerrar sesión cuando viene del propio login', () => {
      // Arrange
      let estado = 0;

      // Act
      http.post(`${API}/auth/login`, {}).subscribe({ error: (e) => (estado = e.status) });
      controlador
        .expectOne(`${API}/auth/login`)
        .flush({ error: 'Credenciales inválidas' }, { status: 401, statusText: 'Unauthorized' });

      // Assert
      expect(auth.cerrarSesion).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(estado).toBe(401);
    });

    it.each([
      [`${API}/clientes`, 500],
      ['https://otro.example/datos', 401],
    ])('debe no cerrar sesión cuando %s responde %s', (url, status) => {
      // Act
      http.get(url).subscribe({ error: () => undefined });
      controlador.expectOne(url).flush(null, { status, statusText: 'Error' });

      // Assert
      expect(auth.cerrarSesion).not.toHaveBeenCalled();
    });
  });
});
