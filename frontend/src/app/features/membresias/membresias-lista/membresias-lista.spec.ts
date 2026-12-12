// CP-MEM-08 (listar), CP-MEM-13 (eliminar), CP-MEM-14 (409 con pagos), CP-MEM-15 (pantalla).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { MembresiasLista } from './membresias-lista';
import { MembresiaService } from '../membresia.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { MEMBRESIA_ANUAL, MEMBRESIA_MENSUAL } from '../../../testing/datos';
import { escribir, porTestId, textoDe } from '../../../testing/dom';

describe('MembresiasLista', () => {
  let fixture: ComponentFixture<MembresiasLista>;
  let html: HTMLElement;
  let notificaciones: NotificacionService;
  const servicio = { listar: vi.fn(), eliminar: vi.fn() };

  function renderizar(): void {
    fixture = TestBed.createComponent(MembresiasLista);
    html = fixture.nativeElement;
    fixture.detectChanges();
  }

  function pedirEliminarMensual(): void {
    porTestId<HTMLButtonElement>(html, 'boton-eliminar-1')!.click();
    fixture.detectChanges();
  }

  function confirmar(): void {
    porTestId<HTMLButtonElement>(html, 'boton-confirmar')!.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // Arrange común
    servicio.listar.mockReset().mockReturnValue(of([MEMBRESIA_MENSUAL, MEMBRESIA_ANUAL]));
    servicio.eliminar.mockReset().mockReturnValue(of(undefined));
    TestBed.configureTestingModule({
      imports: [MembresiasLista],
      providers: [provideRouter([]), { provide: MembresiaService, useValue: servicio }],
    });
    notificaciones = TestBed.inject(NotificacionService);
    vi.spyOn(notificaciones, 'exito').mockImplementation(() => undefined);
  });

  describe('al cargar', () => {
    it('debe mostrar el estado de carga mientras llega la lista', () => {
      // Arrange
      servicio.listar.mockReturnValue(new Subject());

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-cargando')).toContain('Cargando membresías');
    });

    // CP-MEM-08
    it('debe mostrar nombre, precio en dólares y duración en días de cada membresía', () => {
      // Act
      renderizar();

      // Assert
      const fila = textoDe(html, 'fila-membresia-2');
      expect(html.querySelectorAll('tbody tr')).toHaveLength(2);
      expect(fila).toContain('anual');
      expect(fila).toContain('$300.00');
      expect(fila).toContain('365 días');
      expect(textoDe(html, 'contador')).toBe('2 membresías');
    });

    it('debe usar el singular cuando la duración es de 1 día', () => {
      // Arrange
      servicio.listar.mockReturnValue(of([{ ...MEMBRESIA_MENSUAL, duracion_dias: 1 }]));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'fila-membresia-1')).toContain('1 día');
      expect(textoDe(html, 'fila-membresia-1')).not.toContain('1 días');
    });

    it('debe mostrar el estado vacío cuando no hay membresías', () => {
      // Arrange
      servicio.listar.mockReturnValue(of([]));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-vacio')).toContain('Aún no hay membresías');
    });

    it('debe mostrar el error y reintentar cuando falla la carga', () => {
      // Arrange
      servicio.listar.mockReturnValueOnce(throwError(() => new ErrorApi(0, 'No se pudo conectar con el servidor.')));
      renderizar();
      const mensaje = textoDe(html, 'mensaje-error');

      // Act
      porTestId<HTMLButtonElement>(html, 'boton-reintentar')!.click();
      fixture.detectChanges();

      // Assert
      expect(mensaje).toContain('No se pudo conectar con el servidor.');
      expect(porTestId(html, 'tabla-membresias')).not.toBeNull();
    });

    it('debe enlazar a crear y a editar cada membresía', () => {
      // Act
      renderizar();

      // Assert
      expect(porTestId(html, 'boton-nueva-membresia')?.getAttribute('href')).toBe('/membresias/nueva');
      expect(porTestId(html, 'boton-editar-2')?.getAttribute('href')).toBe('/membresias/2/editar');
    });
  });

  describe('al buscar', () => {
    beforeEach(() => renderizar());

    it('debe filtrar por nombre sin importar mayúsculas', () => {
      // Act
      escribir(porTestId<HTMLInputElement>(html, 'campo-buscar')!, 'ANU');
      fixture.detectChanges();

      // Assert
      expect(porTestId(html, 'fila-membresia-1')).toBeNull();
      expect(porTestId(html, 'fila-membresia-2')).not.toBeNull();
      expect(textoDe(html, 'contador')).toBe('1 de 2 membresías');
    });

    it('debe avisar que no hay resultados cuando nada coincide', () => {
      // Act
      escribir(porTestId<HTMLInputElement>(html, 'campo-buscar')!, 'semanal');
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'estado-sin-resultados')).toContain('semanal');
    });
  });

  describe('al eliminar', () => {
    beforeEach(() => renderizar());

    // CP-MEM-13
    it('debe eliminar tras confirmar, quitar la fila y avisar', () => {
      // Arrange
      pedirEliminarMensual();

      // Act
      confirmar();

      // Assert
      expect(servicio.eliminar).toHaveBeenCalledWith(1);
      expect(porTestId(html, 'fila-membresia-1')).toBeNull();
      expect(notificaciones.exito).toHaveBeenCalledWith('Membresía eliminada correctamente');
    });

    it('debe pedir confirmación con el nombre de la membresía', () => {
      // Act
      pedirEliminarMensual();

      // Assert
      expect(textoDe(html, 'dialogo-mensaje')).toContain('mensual');
      expect(servicio.eliminar).not.toHaveBeenCalled();
    });

    it('debe no eliminar cuando se cancela', () => {
      // Arrange
      pedirEliminarMensual();

      // Act
      porTestId<HTMLButtonElement>(html, 'boton-cancelar')!.click();
      fixture.detectChanges();

      // Assert
      expect(servicio.eliminar).not.toHaveBeenCalled();
      expect(porTestId(html, 'dialogo-confirmacion')).toBeNull();
    });

    // CP-MEM-14
    it('debe mostrar el 409 y conservar la fila cuando la membresía tiene pagos', () => {
      // Arrange
      const mensaje = 'No se puede eliminar la membresía porque ya tiene pagos registrados';
      servicio.eliminar.mockReturnValue(throwError(() => new ErrorApi(409, mensaje)));
      pedirEliminarMensual();

      // Act
      confirmar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain(mensaje);
      expect(porTestId(html, 'fila-membresia-1')).not.toBeNull();
    });

    it('debe ocultar el aviso de error cuando se cierra', () => {
      // Arrange
      servicio.eliminar.mockReturnValue(throwError(() => new ErrorApi(409, 'Conflicto')));
      pedirEliminarMensual();
      confirmar();

      // Act
      porTestId<HTMLButtonElement>(html, 'boton-cerrar-error')!.click();
      fixture.detectChanges();

      // Assert
      expect(porTestId(html, 'mensaje-error')).toBeNull();
    });
  });
});
