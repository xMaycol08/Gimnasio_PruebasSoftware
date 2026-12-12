// CP-PAG-08 (listar), CP-PAG-12 (marcar pagado y anular), CP-PAG-13/14 (transición rechazada),
// estado visible PAGADO / PENDIENTE / ANULADO / Vencido y renovación (CP-PAG-03).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { PagosLista } from './pagos-lista';
import { PagoService } from '../pago.service';
import { ClienteService } from '../../clientes/cliente.service';
import { MembresiaService } from '../../membresias/membresia.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import {
  CLIENTE_ANDRES,
  CLIENTE_DANNY,
  CLIENTE_MAYCOL,
  CLIENTE_RUBEN,
  MEMBRESIA_ANUAL,
  MEMBRESIA_MENSUAL,
  PAGO_ANDRES_VENCIDO,
  PAGO_DANNY_ANULADO,
  PAGO_MAYCOL,
  PAGO_RUBEN_PENDIENTE,
} from '../../../testing/datos';
import { escribir, porTestId, textoDe } from '../../../testing/dom';

const PAGOS = [PAGO_MAYCOL, PAGO_RUBEN_PENDIENTE, PAGO_ANDRES_VENCIDO, PAGO_DANNY_ANULADO];

describe('PagosLista', () => {
  let fixture: ComponentFixture<PagosLista>;
  let html: HTMLElement;
  let notificaciones: NotificacionService;
  const pagos = { listar: vi.fn(), cambiarEstado: vi.fn() };
  const clientes = { listar: vi.fn() };
  const membresias = { listar: vi.fn() };

  function renderizar(): void {
    fixture = TestBed.createComponent(PagosLista);
    html = fixture.nativeElement;
    fixture.detectChanges();
  }

  function pulsar(testId: string): void {
    porTestId<HTMLButtonElement>(html, testId)!.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // Arrange común
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 12, 10, 0));
    pagos.listar.mockReset().mockReturnValue(of(PAGOS));
    pagos.cambiarEstado.mockReset();
    clientes.listar.mockReset().mockReturnValue(of([CLIENTE_MAYCOL, CLIENTE_RUBEN, CLIENTE_ANDRES, CLIENTE_DANNY]));
    membresias.listar.mockReset().mockReturnValue(of([MEMBRESIA_MENSUAL, MEMBRESIA_ANUAL]));
    TestBed.configureTestingModule({
      imports: [PagosLista],
      providers: [
        provideRouter([]),
        { provide: PagoService, useValue: pagos },
        { provide: ClienteService, useValue: clientes },
        { provide: MembresiaService, useValue: membresias },
      ],
    });
    notificaciones = TestBed.inject(NotificacionService);
    vi.spyOn(notificaciones, 'exito').mockImplementation(() => undefined);
  });

  afterEach(() => vi.useRealTimers());

  describe('al cargar', () => {
    it('debe mostrar el estado de carga mientras llegan los datos', () => {
      // Arrange
      pagos.listar.mockReturnValue(new Subject());

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-cargando')).toContain('Cargando pagos');
    });

    // CP-PAG-08
    it('debe mostrar cliente, membresía, fechas, monto y estado de cada pago', () => {
      // Act
      renderizar();

      // Assert
      const fila = textoDe(html, 'fila-pago-1');
      expect(html.querySelectorAll('tbody tr')).toHaveLength(4);
      expect(fila).toContain('Maycol Celi');
      expect(fila).toContain('mensual');
      expect(fila).toContain('12/12/2026');
      expect(fila).toContain('11/01/2027');
      expect(fila).toContain('$30.00');
      expect(textoDe(html, 'contador')).toBe('4 pagos');
    });

    it.each([
      [1, 'Pagado', 'etiqueta-pagado'],
      [2, 'Pendiente', 'etiqueta-pendiente'],
      [3, 'Vencido', 'etiqueta-vencido'],
      [4, 'Anulado', 'etiqueta-anulado'],
    ])('debe mostrar el estado del pago %i como %s', (id, etiqueta, clase) => {
      // Act
      renderizar();

      // Assert
      const estado = porTestId(html, `estado-pago-${id}`);
      expect(estado?.textContent?.trim()).toBe(etiqueta);
      expect(estado?.classList).toContain(clase);
    });

    it('debe indicar el cliente o la membresía por su id cuando ya no existen', () => {
      // Arrange
      clientes.listar.mockReturnValue(of([]));
      membresias.listar.mockReturnValue(of([]));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'fila-pago-1')).toContain('Cliente #1');
      expect(textoDe(html, 'fila-pago-1')).toContain('Membresía #1');
    });

    it('debe mostrar el estado vacío cuando no hay pagos', () => {
      // Arrange
      pagos.listar.mockReturnValue(of([]));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-vacio')).toContain('Aún no hay pagos');
    });

    it('debe mostrar el error y reintentar cuando falla la carga', () => {
      // Arrange
      pagos.listar.mockReturnValueOnce(throwError(() => new ErrorApi(0, 'No se pudo conectar con el servidor.')));
      renderizar();
      const mensaje = textoDe(html, 'mensaje-error');

      // Act
      pulsar('boton-reintentar');

      // Assert
      expect(mensaje).toContain('No se pudo conectar con el servidor.');
      expect(porTestId(html, 'tabla-pagos')).not.toBeNull();
    });

    it('debe enlazar a registrar un pago', () => {
      // Act
      renderizar();

      // Assert
      expect(porTestId(html, 'boton-nuevo-pago')?.getAttribute('href')).toBe('/pagos/nuevo');
    });
  });

  describe('acciones según el estado', () => {
    beforeEach(() => renderizar());

    // CP-PAG-12, CP-PAG-13: solo se ofrecen las transiciones que acepta el back
    it.each([
      [1, { pagar: false, anular: true, renovar: true }],
      [2, { pagar: true, anular: true, renovar: false }],
      [3, { pagar: false, anular: true, renovar: true }],
      [4, { pagar: false, anular: false, renovar: false }],
    ])('debe ofrecer en el pago %i solo las acciones permitidas', (id, esperadas) => {
      // Assert
      expect(porTestId(html, `boton-pagar-${id}`) !== null).toBe(esperadas.pagar);
      expect(porTestId(html, `boton-anular-${id}`) !== null).toBe(esperadas.anular);
      expect(porTestId(html, `boton-renovar-${id}`) !== null).toBe(esperadas.renovar);
    });

    // CP-PAG-03: renovar abre el formulario con el cliente y la membresía elegidos
    it('debe enlazar Renovar al formulario con el cliente y la membresía del pago', () => {
      // Assert
      expect(porTestId(html, 'boton-renovar-1')?.getAttribute('href')).toBe('/pagos/nuevo?cliente=1&membresia=1');
    });
  });

  describe('al buscar', () => {
    beforeEach(() => renderizar());

    it('debe filtrar por cliente sin importar tildes ni mayúsculas', () => {
      // Act
      escribir(porTestId<HTMLInputElement>(html, 'campo-buscar')!, 'RUBEN');
      fixture.detectChanges();

      // Assert
      expect(porTestId(html, 'fila-pago-2')).not.toBeNull();
      expect(porTestId(html, 'fila-pago-1')).toBeNull();
      expect(textoDe(html, 'contador')).toBe('1 de 4 pagos');
    });

    it('debe filtrar por el estado visible', () => {
      // Act
      escribir(porTestId<HTMLInputElement>(html, 'campo-buscar')!, 'vencido');
      fixture.detectChanges();

      // Assert
      expect(porTestId(html, 'fila-pago-3')).not.toBeNull();
      expect(html.querySelectorAll('tbody tr')).toHaveLength(1);
    });

    it('debe avisar que no hay resultados cuando nada coincide', () => {
      // Act
      escribir(porTestId<HTMLInputElement>(html, 'campo-buscar')!, 'zzz');
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'estado-sin-resultados')).toContain('zzz');
    });
  });

  describe('al marcar como pagado', () => {
    beforeEach(() => renderizar());

    // CP-PAG-12
    it('debe enviar PAGADO, actualizar la fila y avisar', () => {
      // Arrange
      pagos.cambiarEstado.mockReturnValue(of({ ...PAGO_RUBEN_PENDIENTE, estado: 'PAGADO' }));

      // Act
      pulsar('boton-pagar-2');

      // Assert
      expect(pagos.cambiarEstado).toHaveBeenCalledWith(2, 'PAGADO');
      expect(textoDe(html, 'estado-pago-2')).toBe('Pagado');
      expect(notificaciones.exito).toHaveBeenCalledWith('Pago marcado como pagado');
    });

    // CP-PAG-14
    it('debe mostrar el 404 cuando el pago ya no existe', () => {
      // Arrange
      pagos.cambiarEstado.mockReturnValue(throwError(() => new ErrorApi(404, 'No existe el pago 2')));

      // Act
      pulsar('boton-pagar-2');

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain('No existe el pago 2');
      expect(textoDe(html, 'estado-pago-2')).toBe('Pendiente');
    });
  });

  describe('al anular', () => {
    beforeEach(() => renderizar());

    it('debe pedir confirmación con el cliente y la fecha del pago', () => {
      // Act
      pulsar('boton-anular-1');

      // Assert
      expect(textoDe(html, 'dialogo-titulo')).toBe('Anular pago');
      expect(textoDe(html, 'dialogo-mensaje')).toContain('Maycol Celi');
      expect(textoDe(html, 'dialogo-mensaje')).toContain('12/12/2026');
      expect(textoDe(html, 'boton-confirmar')).toBe('Anular');
      expect(pagos.cambiarEstado).not.toHaveBeenCalled();
    });

    // CP-PAG-12 (PAGADO → ANULADO)
    it('debe anular tras confirmar, actualizar la fila y avisar', () => {
      // Arrange
      pagos.cambiarEstado.mockReturnValue(of({ ...PAGO_MAYCOL, estado: 'ANULADO' }));
      pulsar('boton-anular-1');

      // Act
      pulsar('boton-confirmar');

      // Assert
      expect(pagos.cambiarEstado).toHaveBeenCalledWith(1, 'ANULADO');
      expect(textoDe(html, 'estado-pago-1')).toBe('Anulado');
      expect(porTestId(html, 'boton-anular-1')).toBeNull();
      expect(porTestId(html, 'dialogo-confirmacion')).toBeNull();
      expect(notificaciones.exito).toHaveBeenCalledWith('Pago anulado correctamente');
    });

    it('debe mostrar Anulando… mientras se procesa', () => {
      // Arrange
      pagos.cambiarEstado.mockReturnValue(new Subject());
      pulsar('boton-anular-1');

      // Act
      pulsar('boton-confirmar');

      // Assert
      expect(textoDe(html, 'boton-confirmar')).toBe('Anulando…');
    });

    it('debe no anular cuando se cancela', () => {
      // Arrange
      pulsar('boton-anular-1');

      // Act
      pulsar('boton-cancelar');

      // Assert
      expect(pagos.cambiarEstado).not.toHaveBeenCalled();
      expect(porTestId(html, 'dialogo-confirmacion')).toBeNull();
    });

    // CP-PAG-13
    it('debe mostrar el 422 y conservar el estado cuando el back rechaza la transición', () => {
      // Arrange
      const mensaje = 'No se puede cambiar un pago de ANULADO a ANULADO';
      pagos.cambiarEstado.mockReturnValue(throwError(() => new ErrorApi(422, mensaje)));
      pulsar('boton-anular-1');

      // Act
      pulsar('boton-confirmar');

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain(mensaje);
      expect(textoDe(html, 'estado-pago-1')).toBe('Pagado');
    });

    it('debe ocultar el aviso de error cuando se cierra', () => {
      // Arrange
      pagos.cambiarEstado.mockReturnValue(throwError(() => new ErrorApi(422, 'Rechazado')));
      pulsar('boton-anular-1');
      pulsar('boton-confirmar');

      // Act
      pulsar('boton-cerrar-error');

      // Assert
      expect(porTestId(html, 'mensaje-error')).toBeNull();
    });
  });

  it('debe usar la fecha de hoy para decidir si un pago está vencido', () => {
    // Arrange
    vi.setSystemTime(new Date(2027, 0, 12, 10, 0));

    // Act
    renderizar();

    // Assert
    expect(textoDe(html, 'estado-pago-1')).toBe('Vencido');
  });
});
