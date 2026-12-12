// CP-CLI-01 (listar), CP-CLI-19 (eliminar con confirmación), CP-CLI-20 (409 al eliminar).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ClientesLista } from './clientes-lista';
import { ClienteService } from '../cliente.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { CEDULA_VALIDA, CLIENTE_MAYCOL, CLIENTE_RUBEN, TELEFONO_FICTICIO } from '../../../testing/datos';
import { escribir, porTestId, textoDe } from '../../../testing/dom';

describe('ClientesLista', () => {
  let fixture: ComponentFixture<ClientesLista>;
  let html: HTMLElement;
  let notificaciones: NotificacionService;
  const servicio = { listar: vi.fn(), eliminar: vi.fn() };

  function renderizar(): void {
    fixture = TestBed.createComponent(ClientesLista);
    html = fixture.nativeElement;
    fixture.detectChanges();
  }

  function buscar(texto: string): void {
    escribir(porTestId<HTMLInputElement>(html, 'campo-buscar')!, texto);
    fixture.detectChanges();
  }

  function pedirEliminarMaycol(): void {
    porTestId<HTMLButtonElement>(html, 'boton-eliminar-1')!.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // Arrange común
    servicio.listar.mockReset().mockReturnValue(of([CLIENTE_MAYCOL, CLIENTE_RUBEN]));
    servicio.eliminar.mockReset().mockReturnValue(of(undefined));
    TestBed.configureTestingModule({
      imports: [ClientesLista],
      providers: [provideRouter([]), { provide: ClienteService, useValue: servicio }],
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
      expect(textoDe(html, 'estado-cargando')).toContain('Cargando clientes');
      expect(porTestId(html, 'tabla-clientes')).toBeNull();
    });

    // CP-CLI-01
    it('debe mostrar una fila por cliente cuando el back devuelve la lista', () => {
      // Act
      renderizar();

      // Assert
      expect(html.querySelectorAll('tbody tr')).toHaveLength(2);
      const fila = textoDe(html, 'fila-cliente-1');
      expect(fila).toContain('Maycol Celi');
      expect(fila).toContain(CEDULA_VALIDA);
      expect(fila).toContain(TELEFONO_FICTICIO);
      expect(fila).toContain('maycol.celi@ejemplo.com');
      expect(textoDe(html, 'contador')).toBe('2 clientes');
    });

    it('debe mostrar un guion cuando el cliente no tiene teléfono', () => {
      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'telefono-cliente-2')).toBe('—');
    });

    it('debe mostrar el estado vacío cuando no hay clientes', () => {
      // Arrange
      servicio.listar.mockReturnValue(of([]));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-vacio')).toContain('Aún no hay clientes registrados');
      expect(porTestId(html, 'tabla-clientes')).toBeNull();
    });

    it('debe mostrar el error y permitir reintentar cuando falla la carga', () => {
      // Arrange
      servicio.listar.mockReturnValueOnce(throwError(() => new ErrorApi(500, 'Ocurrió un error en el servidor.')));
      renderizar();

      // Act
      porTestId<HTMLButtonElement>(html, 'boton-reintentar')!.click();
      fixture.detectChanges();

      // Assert
      expect(servicio.listar).toHaveBeenCalledTimes(2);
      expect(porTestId(html, 'tabla-clientes')).not.toBeNull();
    });

    it('debe mostrar el mensaje del error cuando falla la carga', () => {
      // Arrange
      servicio.listar.mockReturnValue(throwError(() => new ErrorApi(500, 'Ocurrió un error en el servidor.')));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain('Ocurrió un error en el servidor.');
      expect(porTestId(html, 'mensaje-error')?.getAttribute('role')).toBe('alert');
    });

    it('debe enlazar a crear y a editar cada cliente', () => {
      // Act
      renderizar();

      // Assert
      expect(porTestId(html, 'boton-nuevo-cliente')?.getAttribute('href')).toBe('/clientes/nuevo');
      expect(porTestId(html, 'boton-editar-1')?.getAttribute('href')).toBe('/clientes/1/editar');
    });
  });

  describe('al buscar', () => {
    beforeEach(() => renderizar());

    it('debe filtrar por nombre sin importar tildes ni mayúsculas', () => {
      // Act: «RUBEN» encuentra a «Rubén Bustos»
      buscar('RUBEN');

      // Assert
      expect(porTestId(html, 'fila-cliente-2')).not.toBeNull();
      expect(porTestId(html, 'fila-cliente-1')).toBeNull();
      expect(textoDe(html, 'contador')).toBe('1 de 2 clientes');
    });

    it('debe filtrar por cédula', () => {
      // Act
      buscar('0200');

      // Assert
      expect(porTestId(html, 'fila-cliente-1')).toBeNull();
      expect(porTestId(html, 'fila-cliente-2')).not.toBeNull();
    });

    it('debe avisar que no hay resultados cuando nada coincide', () => {
      // Act
      buscar('zzz');

      // Assert
      expect(textoDe(html, 'estado-sin-resultados')).toContain('zzz');
      expect(porTestId(html, 'tabla-clientes')).toBeNull();
    });
  });

  describe('al eliminar', () => {
    beforeEach(() => renderizar());

    it('debe pedir confirmación con el nombre del cliente antes de eliminar', () => {
      // Act
      pedirEliminarMaycol();

      // Assert
      expect(textoDe(html, 'dialogo-mensaje')).toContain('Maycol Celi');
      expect(servicio.eliminar).not.toHaveBeenCalled();
    });

    // CP-CLI-19
    it('debe eliminar, quitar la fila y avisar cuando se confirma', () => {
      // Arrange
      pedirEliminarMaycol();

      // Act
      porTestId<HTMLButtonElement>(html, 'boton-confirmar')!.click();
      fixture.detectChanges();

      // Assert
      expect(servicio.eliminar).toHaveBeenCalledWith(1);
      expect(porTestId(html, 'fila-cliente-1')).toBeNull();
      expect(porTestId(html, 'dialogo-confirmacion')).toBeNull();
      expect(notificaciones.exito).toHaveBeenCalledWith('Cliente eliminado correctamente');
    });

    it('debe no eliminar cuando se cancela', () => {
      // Arrange
      pedirEliminarMaycol();

      // Act
      porTestId<HTMLButtonElement>(html, 'boton-cancelar')!.click();
      fixture.detectChanges();

      // Assert
      expect(servicio.eliminar).not.toHaveBeenCalled();
      expect(porTestId(html, 'dialogo-confirmacion')).toBeNull();
    });

    it('debe mantener el diálogo ocupado mientras se elimina', () => {
      // Arrange
      servicio.eliminar.mockReturnValue(new Subject());
      pedirEliminarMaycol();

      // Act
      porTestId<HTMLButtonElement>(html, 'boton-confirmar')!.click();
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'boton-confirmar')).toBe('Eliminando…');
    });

    // CP-CLI-20
    it('debe mostrar el 409 y conservar la fila cuando el cliente tiene pagos o accesos', () => {
      // Arrange
      const mensaje = 'No se puede eliminar el cliente porque tiene pagos o accesos registrados';
      servicio.eliminar.mockReturnValue(throwError(() => new ErrorApi(409, mensaje)));
      pedirEliminarMaycol();

      // Act
      porTestId<HTMLButtonElement>(html, 'boton-confirmar')!.click();
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain(mensaje);
      expect(porTestId(html, 'fila-cliente-1')).not.toBeNull();
      expect(porTestId(html, 'dialogo-confirmacion')).toBeNull();
    });

    it('debe ocultar el error anterior cuando se cierra el aviso', () => {
      // Arrange
      servicio.eliminar.mockReturnValue(throwError(() => new ErrorApi(409, 'Conflicto')));
      pedirEliminarMaycol();
      porTestId<HTMLButtonElement>(html, 'boton-confirmar')!.click();
      fixture.detectChanges();

      // Act
      porTestId<HTMLButtonElement>(html, 'boton-cerrar-error')!.click();
      fixture.detectChanges();

      // Assert
      expect(porTestId(html, 'mensaje-error')).toBeNull();
    });
  });
});
