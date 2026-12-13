// CP-AUTH-11 (validaciones), CP-AUTH-12 (éxito y navegación), CP-AUTH-13 (error del servidor).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { Login } from './login';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { CLAVE_DE_PRUEBA, EMAIL_ADMIN } from '../../../testing/datos';
import { escribir, llenarFormulario, porTestId, textoDe } from '../../../testing/dom';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let html: HTMLElement;
  let router: Router;
  const auth = { login: vi.fn() };

  function botonIngresar(): HTMLButtonElement {
    return porTestId<HTMLButtonElement>(html, 'boton-ingresar')!;
  }

  function enviarConCredencialesValidas(): void {
    llenarFormulario(html, { email: EMAIL_ADMIN, password: CLAVE_DE_PRUEBA });
    fixture.detectChanges();
    botonIngresar().click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // Arrange común
    auth.login.mockReset().mockReturnValue(of(undefined));
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(Login);
    html = fixture.nativeElement;
    fixture.detectChanges();
  });

  describe('validaciones (CP-AUTH-11)', () => {
    it('debe deshabilitar Ingresar cuando el formulario está vacío', () => {
      // Assert
      expect(botonIngresar().disabled).toBe(true);
      expect(textoDe(html, 'error-email')).toBe('');
    });

    it('debe mostrar que el correo es obligatorio cuando se deja vacío', () => {
      // Act
      escribir(porTestId<HTMLInputElement>(html, 'campo-email')!, '');
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'error-email')).toBe('El correo electrónico es obligatorio');
    });

    it('debe mostrar que el correo no es válido cuando no tiene dominio', () => {
      // Act
      escribir(porTestId<HTMLInputElement>(html, 'campo-email')!, 'admin@');
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'error-email')).toBe('El correo electrónico no es válido');
      expect(porTestId(html, 'campo-email')?.getAttribute('aria-invalid')).toBe('true');
    });

    it('debe mostrar que la contraseña es obligatoria cuando se deja vacía', () => {
      // Act
      escribir(porTestId<HTMLInputElement>(html, 'campo-password')!, '');
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'error-password')).toBe('La contraseña es obligatoria');
    });

    it('debe exigir de 8 a 72 caracteres cuando la contraseña es corta', () => {
      // Act
      escribir(porTestId<HTMLInputElement>(html, 'campo-password')!, 'corta');
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'error-password')).toBe('La contraseña debe tener entre 8 y 72 caracteres');
      expect(botonIngresar().disabled).toBe(true);
    });

    it('debe habilitar Ingresar cuando el correo y la contraseña son válidos', () => {
      // Act
      llenarFormulario(html, { email: EMAIL_ADMIN, password: CLAVE_DE_PRUEBA });
      fixture.detectChanges();

      // Assert
      expect(botonIngresar().disabled).toBe(false);
    });
  });

  describe('al enviar', () => {
    // CP-AUTH-12
    it('debe iniciar sesión y navegar a /clientes cuando el back responde 200', () => {
      // Act
      enviarConCredencialesValidas();

      // Assert
      expect(auth.login).toHaveBeenCalledWith(EMAIL_ADMIN, CLAVE_DE_PRUEBA);
      expect(router.navigateByUrl).toHaveBeenCalledWith('/clientes');
    });

    it('debe mostrar Ingresando… y bloquear el botón cuando la petición está en curso', () => {
      // Arrange
      auth.login.mockReturnValue(new Subject<void>());

      // Act
      enviarConCredencialesValidas();

      // Assert
      expect(botonIngresar().disabled).toBe(true);
      expect(botonIngresar().textContent?.trim()).toBe('Ingresando…');
    });

    // CP-AUTH-13
    it('debe mostrar Credenciales inválidas, conservar el correo y vaciar la contraseña cuando el back responde 401', () => {
      // Arrange
      auth.login.mockReturnValue(throwError(() => new ErrorApi(401, 'Tu sesión expiró')));

      // Act
      enviarConCredencialesValidas();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toBe('Credenciales inválidas');
      expect(porTestId(html, 'mensaje-error')?.getAttribute('role')).toBe('alert');
      expect(porTestId<HTMLInputElement>(html, 'campo-email')?.value).toBe(EMAIL_ADMIN);
      expect(porTestId<HTMLInputElement>(html, 'campo-password')?.value).toBe('');
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('debe pedir esperar cuando el back responde 429 por demasiados intentos', () => {
      // Arrange
      auth.login.mockReturnValue(throwError(() => new ErrorApi(429, 'Demasiadas peticiones')));

      // Act
      enviarConCredencialesValidas();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toBe(
        'Demasiados intentos fallidos. Espera un momento antes de volver a intentarlo.',
      );
    });

    it('debe mostrar el mensaje traducido cuando el error es de otro tipo', () => {
      // Arrange
      const mensaje = 'No se pudo conectar con el servidor. Verifica que la API esté en ejecución.';
      auth.login.mockReturnValue(throwError(() => new ErrorApi(0, mensaje)));

      // Act
      enviarConCredencialesValidas();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toBe(mensaje);
      expect(botonIngresar().textContent?.trim()).toBe('Ingresar');
    });

    it('debe no llamar al back cuando el formulario es inválido', () => {
      // Act
      porTestId<HTMLFormElement>(html, 'formulario-login')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();

      // Assert
      expect(auth.login).not.toHaveBeenCalled();
      expect(textoDe(html, 'error-email')).toBe('El correo electrónico es obligatorio');
    });
  });

  it('debe avisar que la sesión expiró cuando llega con motivo=sesion-expirada', () => {
    // Act
    fixture.componentRef.setInput('motivo', 'sesion-expirada');
    fixture.detectChanges();

    // Assert
    expect(textoDe(html, 'mensaje-sesion')).toBe('Tu sesión expiró. Vuelve a iniciar sesión.');
  });

  it('debe no mostrar aviso de sesión cuando llega sin motivo', () => {
    // Assert
    expect(porTestId(html, 'mensaje-sesion')).toBeNull();
  });
});
