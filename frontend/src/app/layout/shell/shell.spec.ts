// Layout: barra lateral, cabecera con el usuario, cierre de sesión y mensajes de éxito.
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { Shell } from './shell';
import { AuthService } from '../../core/auth/auth.service';
import { NotificacionService } from '../../core/notificaciones/notificacion.service';
import { EMAIL_ADMIN } from '../../testing/datos';
import { porTestId, textoDe } from '../../testing/dom';

describe('Shell', () => {
  let fixture: ComponentFixture<Shell>;
  let html: HTMLElement;
  let router: Router;
  let notificaciones: NotificacionService;
  const auth = { usuario: signal<string | null>(EMAIL_ADMIN), cerrarSesion: vi.fn() };

  beforeEach(() => {
    // Arrange común
    auth.cerrarSesion.mockReset();
    TestBed.configureTestingModule({
      imports: [Shell],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    notificaciones = TestBed.inject(NotificacionService);
    fixture = TestBed.createComponent(Shell);
    html = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => notificaciones.cerrar());

  it('debe mostrar el correo del usuario cuando hay sesión', () => {
    // Assert
    expect(textoDe(html, 'usuario-actual')).toBe(EMAIL_ADMIN);
  });

  it.each([
    ['clientes', '/clientes'],
    ['membresias', '/membresias'],
    ['pagos', '/pagos'],
    ['accesos', '/accesos'],
    ['reportes', '/reportes'],
  ])('debe enlazar %s a %s en la barra lateral', (modulo, ruta) => {
    // Arrange
    const enlace = porTestId(html, `nav-${modulo}`);

    // Assert
    expect(enlace?.getAttribute('href')).toBe(ruta);
    expect(enlace?.hasAttribute('aria-disabled')).toBe(false);
  });

  it('debe no mostrar módulos como próximamente cuando todos están disponibles', () => {
    // Assert
    expect(porTestId(html, 'barra-lateral')?.textContent).not.toContain('Próximamente');
  });

  it('debe cerrar la sesión y volver a /login cuando se pulsa Cerrar sesión', () => {
    // Act
    porTestId<HTMLButtonElement>(html, 'boton-cerrar-sesion')!.click();

    // Assert
    expect(auth.cerrarSesion).toHaveBeenCalledOnce();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('debe mostrar el mensaje de éxito cuando se publica una notificación', () => {
    // Act
    notificaciones.exito('Cliente creado correctamente');
    fixture.detectChanges();

    // Assert
    expect(textoDe(html, 'mensaje-exito')).toContain('Cliente creado correctamente');
    // Fase 7 (excepción autorizada, Sonar S6822): <output> ya tiene el rol status implícito.
    expect(porTestId(html, 'mensaje-exito')?.tagName).toBe('OUTPUT');
  });

  it('debe ocultar el mensaje de éxito cuando se cierra', () => {
    // Arrange
    notificaciones.exito('Guardado');
    fixture.detectChanges();

    // Act
    porTestId<HTMLButtonElement>(html, 'boton-cerrar-mensaje')!.click();
    fixture.detectChanges();

    // Assert
    expect(porTestId(html, 'mensaje-exito')).toBeNull();
  });

  it('debe abrir y cerrar el menú en pantallas pequeñas cuando se pulsa el botón de menú', () => {
    // Arrange
    const boton = porTestId<HTMLButtonElement>(html, 'boton-menu')!;

    // Act
    boton.click();
    fixture.detectChanges();

    // Assert
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(porTestId(html, 'barra-lateral')?.classList).toContain('abierta');
  });

  it('debe cerrar el menú cuando se elige una opción', () => {
    // Arrange
    porTestId<HTMLButtonElement>(html, 'boton-menu')!.click();
    fixture.detectChanges();

    // Act
    porTestId<HTMLAnchorElement>(html, 'nav-membresias')!.click();
    fixture.detectChanges();

    // Assert
    expect(porTestId(html, 'boton-menu')?.getAttribute('aria-expanded')).toBe('false');
  });
});
