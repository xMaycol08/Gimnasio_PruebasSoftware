// CP-MEM-01 (alta con nombre normalizado), CP-MEM-02/03/05/06 (validaciones), CP-MEM-07 (409),
// CP-MEM-11/12 (edición) y CP-MEM-15 (pantalla).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { MembresiaForm } from './membresia-form';
import { MembresiaService } from '../membresia.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { MEMBRESIA_MENSUAL } from '../../../testing/datos';
import { escribir, llenarFormulario, porTestId, textoDe } from '../../../testing/dom';

const VALIDOS = { nombre: ' Mensual ', precio: '30', duracion_dias: '30' };
const MENSAJE_NOMBRE = 'El nombre es obligatorio y debe tener entre 1 y 30 caracteres';
const MENSAJE_PRECIO = 'El precio debe ser mayor a 0 y menor a 1,000,000';
const MENSAJE_DURACION = 'La duración en días debe ser un número entero mayor a 0';

describe('MembresiaForm', () => {
  let fixture: ComponentFixture<MembresiaForm>;
  let html: HTMLElement;
  let router: Router;
  let notificaciones: NotificacionService;
  const servicio = { obtener: vi.fn(), crear: vi.fn(), actualizar: vi.fn() };

  function renderizar(id?: string): void {
    fixture = TestBed.createComponent(MembresiaForm);
    if (id) {
      fixture.componentRef.setInput('id', id);
    }
    html = fixture.nativeElement;
    fixture.detectChanges();
  }

  function cambiar(nombre: string, valor: string): void {
    escribir(porTestId<HTMLInputElement>(html, `campo-${nombre}`)!, valor);
    fixture.detectChanges();
  }

  function botonGuardar(): HTMLButtonElement {
    return porTestId<HTMLButtonElement>(html, 'boton-guardar')!;
  }

  function guardar(valores: Record<string, string> = VALIDOS): void {
    llenarFormulario(html, valores);
    fixture.detectChanges();
    botonGuardar().click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // Arrange común
    servicio.obtener.mockReset().mockReturnValue(of(MEMBRESIA_MENSUAL));
    servicio.crear.mockReset().mockReturnValue(of(MEMBRESIA_MENSUAL));
    servicio.actualizar.mockReset().mockReturnValue(of(MEMBRESIA_MENSUAL));
    TestBed.configureTestingModule({
      imports: [MembresiaForm],
      providers: [provideRouter([]), { provide: MembresiaService, useValue: servicio }],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    notificaciones = TestBed.inject(NotificacionService);
    vi.spyOn(notificaciones, 'exito').mockImplementation(() => undefined);
  });

  describe('alta', () => {
    beforeEach(() => renderizar());

    it('debe mostrar Nueva membresía y Guardar deshabilitado cuando está vacío', () => {
      // Assert
      expect(textoDe(html, 'titulo-formulario')).toBe('Nueva membresía');
      expect(botonGuardar().disabled).toBe(true);
    });

    // CP-MEM-06
    it.each(['   ', 'x'.repeat(31)])('debe rechazar el nombre %j', (nombre) => {
      // Act
      cambiar('nombre', nombre);

      // Assert
      expect(textoDe(html, 'error-nombre')).toBe(MENSAJE_NOMBRE);
    });

    it('debe mostrar cómo se guardará el nombre (recortado y en minúsculas)', () => {
      // Act
      cambiar('nombre', '  Plan ANUAL ');

      // Assert
      expect(textoDe(html, 'nombre-normalizado')).toBe('Se guardará como «plan anual»');
    });

    // CP-MEM-02, CP-MEM-03
    it.each(['0', '-5', '1000000', ''])('debe rechazar el precio %j', (precio) => {
      // Act
      cambiar('precio', precio);

      // Assert
      expect(textoDe(html, 'error-precio')).toBe(MENSAJE_PRECIO);
    });

    // CP-MEM-05
    it.each(['0', '1.5', ''])('debe rechazar la duración %j', (duracion) => {
      // Act
      cambiar('duracion_dias', duracion);

      // Assert
      expect(textoDe(html, 'error-duracion_dias')).toBe(MENSAJE_DURACION);
    });

    // CP-MEM-01
    it('debe crear la membresía con el nombre en minúsculas, avisar y volver a la lista', () => {
      // Act
      guardar();

      // Assert
      expect(servicio.crear).toHaveBeenCalledWith({ nombre: 'mensual', precio: 30, duracion_dias: 30 });
      expect(notificaciones.exito).toHaveBeenCalledWith('Membresía creada correctamente');
      expect(router.navigateByUrl).toHaveBeenCalledWith('/membresias');
    });

    // CP-MEM-03 (límite válido)
    it('debe aceptar el precio 999999.99', () => {
      // Act
      guardar({ ...VALIDOS, precio: '999999.99' });

      // Assert
      expect(servicio.crear).toHaveBeenCalledWith(expect.objectContaining({ precio: 999999.99 }));
    });

    it('debe mostrar Guardando… mientras se envía', () => {
      // Arrange
      servicio.crear.mockReturnValue(new Subject());

      // Act
      guardar();

      // Assert
      expect(botonGuardar().textContent?.trim()).toBe('Guardando…');
      expect(botonGuardar().disabled).toBe(true);
    });

    // CP-MEM-07
    it('debe mostrar el 409 sin perder lo escrito cuando el nombre ya existe', () => {
      // Arrange
      servicio.crear.mockReturnValue(throwError(() => new ErrorApi(409, 'El nombre de la membresía ya existe')));

      // Act
      guardar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toBe('El nombre de la membresía ya existe');
      expect(porTestId<HTMLInputElement>(html, 'campo-nombre')?.value).toBe(VALIDOS.nombre);
      expect(botonGuardar().disabled).toBe(false);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('debe mostrar todos los errores y no llamar al back cuando se envía vacío', () => {
      // Act
      porTestId<HTMLFormElement>(html, 'formulario-membresia')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();

      // Assert
      expect(servicio.crear).not.toHaveBeenCalled();
      expect(textoDe(html, 'error-nombre')).toBe(MENSAJE_NOMBRE);
      expect(textoDe(html, 'error-precio')).toBe(MENSAJE_PRECIO);
      expect(textoDe(html, 'error-duracion_dias')).toBe(MENSAJE_DURACION);
    });

    it('debe enlazar Cancelar con la lista de membresías', () => {
      // Assert
      expect(porTestId(html, 'boton-cancelar')?.getAttribute('href')).toBe('/membresias');
    });
  });

  describe('edición', () => {
    it('debe mostrar el estado de carga mientras llega la membresía', () => {
      // Arrange
      servicio.obtener.mockReturnValue(new Subject());

      // Act
      renderizar('1');

      // Assert
      expect(textoDe(html, 'estado-cargando')).toContain('Cargando membresía');
    });

    it('debe cargar la membresía y llenar el formulario', () => {
      // Act
      renderizar('1');

      // Assert
      expect(servicio.obtener).toHaveBeenCalledWith(1);
      expect(textoDe(html, 'titulo-formulario')).toBe('Editar membresía');
      expect(porTestId<HTMLInputElement>(html, 'campo-nombre')?.value).toBe('mensual');
      expect(porTestId<HTMLInputElement>(html, 'campo-precio')?.value).toBe('30');
    });

    // CP-MEM-11
    it('debe actualizar la membresía, avisar y volver a la lista', () => {
      // Arrange
      renderizar('1');

      // Act
      guardar({ precio: '35.5' });

      // Assert
      expect(servicio.actualizar).toHaveBeenCalledWith(1, { nombre: 'mensual', precio: 35.5, duracion_dias: 30 });
      expect(notificaciones.exito).toHaveBeenCalledWith('Membresía actualizada correctamente');
      expect(router.navigateByUrl).toHaveBeenCalledWith('/membresias');
    });

    // CP-MEM-12
    it('debe mostrar el error y ocultar el formulario cuando la membresía no existe', () => {
      // Arrange
      servicio.obtener.mockReturnValue(throwError(() => new ErrorApi(404, 'No existe la membresía 9999')));

      // Act
      renderizar('9999');

      // Assert
      expect(textoDe(html, 'mensaje-error-carga')).toContain('No existe la membresía 9999');
      expect(porTestId(html, 'formulario-membresia')).toBeNull();
    });
  });
});
