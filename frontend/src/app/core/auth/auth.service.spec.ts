// CP-AUTH-12: el login guarda el token en sessionStorage con expiración de 1 h.
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, CLAVE_SESION } from './auth.service';
import { ErrorApi } from '../http/mensaje-error';
import { API, CLAVE_DE_PRUEBA, EMAIL_ADMIN, TOKEN_FALSO } from '../../testing/datos';

const AHORA = new Date('2026-12-12T10:00:00Z').getTime();
const UNA_HORA_MS = 3600 * 1000;

function guardarSesion(valor: unknown): void {
  sessionStorage.setItem(CLAVE_SESION, typeof valor === 'string' ? valor : JSON.stringify(valor));
}

describe('AuthService', () => {
  let http: HttpTestingController;

  function crearServicio(): AuthService {
    return TestBed.inject(AuthService);
  }

  beforeEach(() => {
    // Arrange común
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(AHORA);
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
    vi.useRealTimers();
  });

  describe('al iniciar sesión', () => {
    it('debe enviar el correo normalizado y la contraseña al endpoint de login', () => {
      // Arrange
      const auth = crearServicio();

      // Act
      auth.login('  Admin@Ejemplo.com ', CLAVE_DE_PRUEBA).subscribe();
      const peticion = http.expectOne(`${API}/auth/login`);
      peticion.flush({ token: TOKEN_FALSO, expiresIn: 3600 });

      // Assert
      expect(peticion.request.method).toBe('POST');
      expect(peticion.request.body).toEqual({ email: EMAIL_ADMIN, password: CLAVE_DE_PRUEBA });
    });

    it('debe guardar la sesión y quedar autenticado cuando el back responde 200', () => {
      // Arrange
      const auth = crearServicio();

      // Act
      auth.login(EMAIL_ADMIN, CLAVE_DE_PRUEBA).subscribe();
      http.expectOne(`${API}/auth/login`).flush({ token: TOKEN_FALSO, expiresIn: 3600 });

      // Assert
      expect(auth.autenticado()).toBe(true);
      expect(auth.usuario()).toBe(EMAIL_ADMIN);
      expect(auth.token()).toBe(TOKEN_FALSO);
      expect(JSON.parse(sessionStorage.getItem(CLAVE_SESION) ?? '{}')).toEqual({
        token: TOKEN_FALSO,
        email: EMAIL_ADMIN,
        expiraEn: AHORA + UNA_HORA_MS,
      });
    });

    it('debe usar 1 h de expiración cuando el back no envía expiresIn', () => {
      // Arrange
      const auth = crearServicio();

      // Act
      auth.login(EMAIL_ADMIN, CLAVE_DE_PRUEBA).subscribe();
      http.expectOne(`${API}/auth/login`).flush({ token: TOKEN_FALSO });

      // Assert
      expect(JSON.parse(sessionStorage.getItem(CLAVE_SESION) ?? '{}').expiraEn).toBe(AHORA + UNA_HORA_MS);
    });

    it('debe propagar un ErrorApi 401 y no guardar nada cuando las credenciales son inválidas', () => {
      // Arrange
      const auth = crearServicio();
      let recibido: ErrorApi | undefined;

      // Act
      auth.login(EMAIL_ADMIN, 'otra-clave-1').subscribe({ error: (e: ErrorApi) => (recibido = e) });
      http
        .expectOne(`${API}/auth/login`)
        .flush({ error: 'Credenciales inválidas' }, { status: 401, statusText: 'Unauthorized' });

      // Assert
      expect(recibido?.estado).toBe(401);
      expect(auth.autenticado()).toBe(false);
      expect(sessionStorage.getItem(CLAVE_SESION)).toBeNull();
    });
  });

  describe('al recuperar la sesión guardada', () => {
    it('debe quedar autenticado cuando la sesión guardada sigue vigente', () => {
      // Arrange
      guardarSesion({ token: TOKEN_FALSO, email: EMAIL_ADMIN, expiraEn: AHORA + 1000 });

      // Act
      const auth = crearServicio();

      // Assert
      expect(auth.autenticado()).toBe(true);
      expect(auth.token()).toBe(TOKEN_FALSO);
    });

    it('debe descartar la sesión cuando ya expiró', () => {
      // Arrange
      guardarSesion({ token: TOKEN_FALSO, email: EMAIL_ADMIN, expiraEn: AHORA });

      // Act
      const auth = crearServicio();

      // Assert
      expect(auth.autenticado()).toBe(false);
      expect(sessionStorage.getItem(CLAVE_SESION)).toBeNull();
    });

    it.each(['{no es json', JSON.stringify({ token: 1 }), JSON.stringify(null)])(
      'debe descartar la sesión cuando el contenido guardado no es válido (%s)',
      (contenido) => {
        // Arrange
        guardarSesion(contenido);

        // Act
        const auth = crearServicio();

        // Assert
        expect(auth.autenticado()).toBe(false);
        expect(sessionStorage.getItem(CLAVE_SESION)).toBeNull();
      },
    );
  });

  describe('token()', () => {
    it('debe devolver null cuando no hay sesión', () => {
      // Arrange
      const auth = crearServicio();

      // Act
      const token = auth.token();

      // Assert
      expect(token).toBeNull();
    });

    it('debe cerrar la sesión y devolver null cuando pasó 1 h desde el login', () => {
      // Arrange
      guardarSesion({ token: TOKEN_FALSO, email: EMAIL_ADMIN, expiraEn: AHORA + UNA_HORA_MS });
      const auth = crearServicio();
      vi.setSystemTime(AHORA + UNA_HORA_MS);

      // Act
      const token = auth.token();

      // Assert
      expect(token).toBeNull();
      expect(auth.autenticado()).toBe(false);
      expect(sessionStorage.getItem(CLAVE_SESION)).toBeNull();
    });
  });

  it('debe borrar el token y el estado cuando se cierra la sesión', () => {
    // Arrange
    guardarSesion({ token: TOKEN_FALSO, email: EMAIL_ADMIN, expiraEn: AHORA + 1000 });
    const auth = crearServicio();

    // Act
    auth.cerrarSesion();

    // Assert
    expect(auth.autenticado()).toBe(false);
    expect(auth.usuario()).toBeNull();
    expect(sessionStorage.getItem(CLAVE_SESION)).toBeNull();
  });
});
