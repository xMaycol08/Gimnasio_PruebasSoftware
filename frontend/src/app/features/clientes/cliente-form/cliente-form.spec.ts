// CP-CLI-05/06/07/11/12/13 (validaciones y alta), CP-CLI-16/18 (edición), CP-CLI-22/23 (cédula y 409).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ClienteForm } from './cliente-form';
import { ClienteService } from '../cliente.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import {
  CEDULA_CORTA,
  CEDULA_VALIDA,
  CEDULA_VERIFICADOR_MALO,
  CLIENTE_MAYCOL,
  CLIENTE_RUBEN,
  TELEFONO_FICTICIO,
} from '../../../testing/datos';
import { escribir, llenarFormulario, porTestId, textoDe } from '../../../testing/dom';

const VALIDOS = {
  nombre: '  Maycol Celi ',
  cedula: CEDULA_VALIDA,
  telefono: TELEFONO_FICTICIO,
  email: 'Maycol.Celi@Ejemplo.com',
};

describe('ClienteForm', () => {
  let fixture: ComponentFixture<ClienteForm>;
  let html: HTMLElement;
  let router: Router;
  let notificaciones: NotificacionService;
  const servicio = { obtener: vi.fn(), crear: vi.fn(), actualizar: vi.fn() };

  function renderizar(id?: string): void {
    fixture = TestBed.createComponent(ClienteForm);
    if (id) {
      fixture.componentRef.setInput('id', id);
    }
    html = fixture.nativeElement;
    fixture.detectChanges();
  }

  function campo(nombre: string): HTMLInputElement {
    return porTestId<HTMLInputElement>(html, `campo-${nombre}`)!;
  }

  function botonGuardar(): HTMLButtonElement {
    return porTestId<HTMLButtonElement>(html, 'boton-guardar')!;
  }

  function cambiar(nombre: string, valor: string): void {
    escribir(campo(nombre), valor);
    fixture.detectChanges();
  }

  function guardar(valores: Record<string, string> = VALIDOS): void {
    llenarFormulario(html, valores);
    fixture.detectChanges();
    botonGuardar().click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // Arrange común
    servicio.obtener.mockReset().mockReturnValue(of(CLIENTE_MAYCOL));
    servicio.crear.mockReset().mockReturnValue(of(CLIENTE_MAYCOL));
    servicio.actualizar.mockReset().mockReturnValue(of(CLIENTE_MAYCOL));
    TestBed.configureTestingModule({
      imports: [ClienteForm],
      providers: [provideRouter([]), { provide: ClienteService, useValue: servicio }],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    notificaciones = TestBed.inject(NotificacionService);
    vi.spyOn(notificaciones, 'exito').mockImplementation(() => undefined);
  });

  describe('alta', () => {
    beforeEach(() => renderizar());

    it('debe mostrar el título Nuevo cliente y Guardar deshabilitado cuando está vacío', () => {
      // Assert
      expect(textoDe(html, 'titulo-formulario')).toBe('Nuevo cliente');
      expect(botonGuardar().disabled).toBe(true);
      expect(servicio.obtener).not.toHaveBeenCalled();
    });

    // CP-CLI-13
    it.each(['   ', 'x'.repeat(101)])('debe rechazar el nombre %j', (nombre) => {
      // Act
      cambiar('nombre', nombre);

      // Assert
      expect(textoDe(html, 'error-nombre')).toBe('El nombre debe tener entre 1 y 100 caracteres');
    });

    it('debe exigir la cédula cuando se deja vacía', () => {
      // Act
      cambiar('cedula', '');

      // Assert
      expect(textoDe(html, 'error-cedula')).toBe('La cédula es obligatoria');
    });

    // CP-CLI-06, CP-CLI-07, CP-CLI-22
    it.each([
      [CEDULA_CORTA, 'La cédula debe tener 10 dígitos'],
      [CEDULA_VERIFICADOR_MALO, 'La cédula no es válida'],
    ])('debe mostrar el error de cédula cuando se escribe %s', (cedula, mensaje) => {
      // Act
      cambiar('cedula', cedula);

      // Assert
      expect(textoDe(html, 'error-cedula')).toBe(mensaje);
      expect(campo('cedula').getAttribute('aria-invalid')).toBe('true');
    });

    // CP-CLI-11
    it('debe rechazar un teléfono de 6 dígitos', () => {
      // Act
      cambiar('telefono', '123456');

      // Assert
      expect(textoDe(html, 'error-telefono')).toBe('El teléfono debe contener entre 7 y 15 dígitos');
    });

    // CP-CLI-12
    it('debe rechazar un correo sin arroba', () => {
      // Act
      cambiar('email', 'sin-arroba');

      // Assert
      expect(textoDe(html, 'error-email')).toBe('El correo electrónico no es válido');
    });

    it('debe habilitar Guardar cuando todos los datos son válidos', () => {
      // Act
      llenarFormulario(html, VALIDOS);
      fixture.detectChanges();

      // Assert
      expect(botonGuardar().disabled).toBe(false);
    });

    // CP-CLI-05
    it('debe crear el cliente con los datos normalizados, avisar y volver a la lista', () => {
      // Act
      guardar();

      // Assert
      expect(servicio.crear).toHaveBeenCalledWith({
        nombre: 'Maycol Celi',
        cedula: CEDULA_VALIDA,
        telefono: TELEFONO_FICTICIO,
        email: 'maycol.celi@ejemplo.com',
      });
      expect(notificaciones.exito).toHaveBeenCalledWith('Cliente creado correctamente');
      expect(router.navigateByUrl).toHaveBeenCalledWith('/clientes');
    });

    it('debe enviar el teléfono como null cuando se deja vacío', () => {
      // Act
      guardar({ ...VALIDOS, telefono: '' });

      // Assert
      expect(servicio.crear).toHaveBeenCalledWith(expect.objectContaining({ telefono: null }));
    });

    it('debe mostrar Guardando… y bloquear el botón mientras se envía', () => {
      // Arrange
      servicio.crear.mockReturnValue(new Subject());

      // Act
      guardar();

      // Assert
      expect(botonGuardar().disabled).toBe(true);
      expect(botonGuardar().textContent?.trim()).toBe('Guardando…');
    });

    // CP-CLI-23
    it('debe mostrar el 409 del back sin perder lo escrito cuando la cédula ya está registrada', () => {
      // Arrange
      servicio.crear.mockReturnValue(throwError(() => new ErrorApi(409, 'La cédula ya está registrada')));

      // Act
      guardar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toBe('La cédula ya está registrada');
      expect(porTestId(html, 'mensaje-error')?.getAttribute('role')).toBe('alert');
      expect(campo('cedula').value).toBe(CEDULA_VALIDA);
      expect(campo('nombre').value).toBe(VALIDOS.nombre);
      expect(botonGuardar().disabled).toBe(false);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('debe mostrar el 400 del back cuando rechaza los datos', () => {
      // Arrange
      servicio.crear.mockReturnValue(throwError(() => new ErrorApi(400, 'El correo electrónico no es válido')));

      // Act
      guardar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toBe('El correo electrónico no es válido');
    });

    it('debe mostrar todos los errores y no llamar al back cuando se envía vacío', () => {
      // Act
      porTestId<HTMLFormElement>(html, 'formulario-cliente')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();

      // Assert
      expect(servicio.crear).not.toHaveBeenCalled();
      expect(textoDe(html, 'error-cedula')).toBe('La cédula es obligatoria');
      expect(textoDe(html, 'error-email')).toBe('El correo electrónico es obligatorio');
    });

    it('debe enlazar Cancelar con la lista de clientes', () => {
      // Assert
      expect(porTestId(html, 'boton-cancelar')?.getAttribute('href')).toBe('/clientes');
    });
  });

  describe('edición', () => {
    it('debe mostrar el estado de carga mientras llega el cliente', () => {
      // Arrange
      servicio.obtener.mockReturnValue(new Subject());

      // Act
      renderizar('1');

      // Assert
      expect(textoDe(html, 'estado-cargando')).toContain('Cargando cliente');
      expect(porTestId(html, 'formulario-cliente')).toBeNull();
    });

    it('debe cargar el cliente y llenar el formulario cuando se edita', () => {
      // Act
      renderizar('1');

      // Assert
      expect(servicio.obtener).toHaveBeenCalledWith(1);
      expect(textoDe(html, 'titulo-formulario')).toBe('Editar cliente');
      expect(campo('nombre').value).toBe('Maycol Celi');
      expect(campo('cedula').value).toBe(CEDULA_VALIDA);
      expect(campo('email').value).toBe('maycol.celi@ejemplo.com');
    });

    it('debe dejar vacío el teléfono cuando el cliente no tiene', () => {
      // Arrange
      servicio.obtener.mockReturnValue(of(CLIENTE_RUBEN));

      // Act
      renderizar('2');

      // Assert
      expect(campo('telefono').value).toBe('');
    });

    // CP-CLI-16
    it('debe actualizar el cliente, avisar y volver a la lista', () => {
      // Arrange
      renderizar('1');

      // Act
      guardar({ nombre: 'Andres Espinosa' });

      // Assert
      expect(servicio.actualizar).toHaveBeenCalledWith(1, {
        nombre: 'Andres Espinosa',
        cedula: CEDULA_VALIDA,
        telefono: TELEFONO_FICTICIO,
        email: 'maycol.celi@ejemplo.com',
      });
      expect(notificaciones.exito).toHaveBeenCalledWith('Cliente actualizado correctamente');
      expect(router.navigateByUrl).toHaveBeenCalledWith('/clientes');
    });

    // CP-CLI-17
    it('debe mostrar el 409 cuando la cédula pertenece a otro cliente', () => {
      // Arrange
      servicio.actualizar.mockReturnValue(throwError(() => new ErrorApi(409, 'La cédula ya está registrada')));
      renderizar('1');

      // Act
      guardar({ cedula: CLIENTE_RUBEN.cedula });

      // Assert
      expect(textoDe(html, 'mensaje-error')).toBe('La cédula ya está registrada');
    });

    // CP-CLI-18
    it('debe mostrar el error y ocultar el formulario cuando el cliente no existe', () => {
      // Arrange
      servicio.obtener.mockReturnValue(throwError(() => new ErrorApi(404, 'Cliente no encontrado')));

      // Act
      renderizar('9999');

      // Assert
      expect(textoDe(html, 'mensaje-error-carga')).toContain('Cliente no encontrado');
      expect(porTestId(html, 'formulario-cliente')).toBeNull();
    });
  });
});
