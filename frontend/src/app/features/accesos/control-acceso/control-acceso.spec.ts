// CP-ACC-14 (pantalla de control de acceso): entrada (CP-ACC-01), salida con permanencia (CP-ACC-02),
// rechazos visibles 404 (CP-ACC-06), 422 (CP-ACC-07), 409 (CP-ACC-08, 09), quién está dentro
// (CP-ACC-11) e historial con filtro por cliente (CP-ACC-12).
import { formatDate } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ControlAcceso } from './control-acceso';
import { AccesoService } from '../acceso.service';
import { ClienteService } from '../../clientes/cliente.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import {
  ACCESO_ABIERTO_MAYCOL,
  ACCESO_CERRADO_RUBEN,
  CLIENTE_MAYCOL,
  CLIENTE_RUBEN,
  DENTRO_MAYCOL,
} from '../../../testing/datos';
import { porTestId, seleccionar, textoDe } from '../../../testing/dom';

function horaLocal(iso: string): string {
  return formatDate(iso, 'dd/MM/yyyy HH:mm', 'en-US');
}

describe('ControlAcceso', () => {
  let fixture: ComponentFixture<ControlAcceso>;
  let html: HTMLElement;
  let notificaciones: NotificacionService;
  const accesos = { registrarEntrada: vi.fn(), registrarSalida: vi.fn(), dentro: vi.fn(), listar: vi.fn() };
  const clientes = { listar: vi.fn() };

  function renderizar(): void {
    fixture = TestBed.createComponent(ControlAcceso);
    html = fixture.nativeElement;
    fixture.detectChanges();
  }

  function pulsar(testId: string): void {
    porTestId<HTMLButtonElement>(html, testId)!.click();
    fixture.detectChanges();
  }

  function elegirCliente(texto: string): void {
    seleccionar(porTestId<HTMLSelectElement>(html, 'campo-id_cliente')!, texto);
    fixture.detectChanges();
  }

  beforeEach(() => {
    // Arrange común
    clientes.listar.mockReset().mockReturnValue(of([CLIENTE_MAYCOL, CLIENTE_RUBEN]));
    accesos.dentro.mockReset().mockReturnValue(of([DENTRO_MAYCOL]));
    accesos.listar.mockReset().mockReturnValue(of([ACCESO_ABIERTO_MAYCOL, ACCESO_CERRADO_RUBEN]));
    accesos.registrarEntrada.mockReset();
    accesos.registrarSalida.mockReset();
    TestBed.configureTestingModule({
      imports: [ControlAcceso],
      providers: [
        provideRouter([]),
        { provide: AccesoService, useValue: accesos },
        { provide: ClienteService, useValue: clientes },
      ],
    });
    notificaciones = TestBed.inject(NotificacionService);
    vi.spyOn(notificaciones, 'exito').mockImplementation(() => undefined);
  });

  describe('al cargar', () => {
    it('debe mostrar el estado de carga mientras llegan los datos', () => {
      // Arrange
      accesos.dentro.mockReturnValue(new Subject());

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-cargando')).toContain('Cargando accesos');
    });

    it('debe mostrar el error y reintentar cuando falla la carga', () => {
      // Arrange
      clientes.listar.mockReturnValueOnce(throwError(() => new ErrorApi(0, 'No se pudo conectar con el servidor.')));
      renderizar();
      const mensaje = textoDe(html, 'mensaje-error-carga');

      // Act
      pulsar('boton-reintentar');

      // Assert
      expect(mensaje).toContain('No se pudo conectar con el servidor.');
      expect(porTestId(html, 'tabla-accesos')).not.toBeNull();
    });

    it('debe pedir registrar clientes cuando no hay ninguno', () => {
      // Arrange
      clientes.listar.mockReturnValue(of([]));

      // Act
      renderizar();

      // Assert
      expect(porTestId(html, 'estado-sin-clientes')?.querySelector('a')?.getAttribute('href')).toBe('/clientes/nuevo');
    });

    // CP-ACC-11
    it('debe mostrar quién está dentro con su hora de entrada', () => {
      // Act
      renderizar();

      // Assert
      const fila = textoDe(html, 'fila-dentro-1');
      expect(fila).toContain('Maycol Celi');
      expect(fila).toContain('0100000009');
      expect(fila).toContain(horaLocal(ACCESO_ABIERTO_MAYCOL.fecha_hora_entrada));
      expect(textoDe(html, 'contador-dentro')).toBe('1 persona dentro');
    });

    it('debe indicar que nadie está dentro cuando no hay entradas abiertas', () => {
      // Arrange
      accesos.dentro.mockReturnValue(of([]));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-vacio-dentro')).toContain('Nadie está dentro');
      expect(textoDe(html, 'contador-dentro')).toBe('0 personas dentro');
    });

    it('debe usar el id cuando el acceso abierto no trae nombre', () => {
      // Arrange
      accesos.dentro.mockReturnValue(of([{ ...DENTRO_MAYCOL, nombre: null, cedula: null }]));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'fila-dentro-1')).toContain('Cliente #1');
    });

    // CP-ACC-12
    it('debe mostrar el historial con estado abierto o cerrado y la permanencia en minutos', () => {
      // Act
      renderizar();

      // Assert
      const cerrado = textoDe(html, 'fila-acceso-11');
      expect(cerrado).toContain('Rubén Bustos');
      expect(cerrado).toContain(horaLocal(ACCESO_CERRADO_RUBEN.fecha_hora_salida!));
      expect(cerrado).toContain('95 min');
      expect(textoDe(html, 'estado-acceso-11')).toBe('Cerrado');
      expect(textoDe(html, 'estado-acceso-10')).toBe('Abierto');
      expect(porTestId(html, 'estado-acceso-10')?.classList).toContain('etiqueta-abierto');
      expect(textoDe(html, 'fila-acceso-10')).toContain('En curso');
    });

    it('debe mostrar el historial vacío cuando aún no hay accesos', () => {
      // Arrange
      accesos.listar.mockReturnValue(of([]));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-vacio')).toContain('Aún no hay accesos');
    });

    it('debe deshabilitar Entrada y Salida hasta elegir un cliente', () => {
      // Act
      renderizar();

      // Assert
      expect(porTestId<HTMLButtonElement>(html, 'boton-entrada')?.disabled).toBe(true);
      expect(porTestId<HTMLButtonElement>(html, 'boton-salida')?.disabled).toBe(true);
    });
  });

  describe('al registrar la entrada', () => {
    beforeEach(() => {
      renderizar();
      elegirCliente('Rubén Bustos');
    });

    // CP-ACC-01
    it('debe registrar la entrada, avisar y actualizar dentro e historial', () => {
      // Arrange
      accesos.registrarEntrada.mockReturnValue(of({ ...ACCESO_ABIERTO_MAYCOL, id_acceso: 12, id_cliente: 2 }));
      accesos.dentro.mockClear();
      accesos.listar.mockClear();

      // Act
      pulsar('boton-entrada');

      // Assert
      expect(accesos.registrarEntrada).toHaveBeenCalledWith(2);
      expect(notificaciones.exito).toHaveBeenCalledWith('Entrada registrada: Rubén Bustos');
      expect(accesos.dentro).toHaveBeenCalledOnce();
      expect(accesos.listar).toHaveBeenCalledOnce();
    });

    it('debe deshabilitar los botones mientras se registra', () => {
      // Arrange
      accesos.registrarEntrada.mockReturnValue(new Subject());

      // Act
      pulsar('boton-entrada');

      // Assert
      expect(porTestId<HTMLButtonElement>(html, 'boton-entrada')?.disabled).toBe(true);
      expect(porTestId<HTMLButtonElement>(html, 'boton-salida')?.disabled).toBe(true);
    });

    it.each([
      // CP-ACC-08
      [409, 'El cliente ya tiene una entrada abierta', 'Movimiento rechazado'],
      // CP-ACC-07
      [422, 'Membresía vencida o inexistente', 'Acceso denegado'],
      // CP-ACC-06
      [404, 'El cliente con id 2 no existe', 'Cliente no encontrado'],
      [400, 'El id_cliente es obligatorio', 'No se pudo completar la operación'],
    ])('debe mostrar claramente el %s del back', (estado, mensaje, titulo) => {
      // Arrange
      accesos.registrarEntrada.mockReturnValue(throwError(() => new ErrorApi(estado, mensaje)));

      // Act
      pulsar('boton-entrada');

      // Assert
      expect(textoDe(html, 'titulo-rechazo')).toBe(titulo);
      expect(textoDe(html, 'mensaje-error')).toContain(mensaje);
      expect(notificaciones.exito).not.toHaveBeenCalled();
    });

    // CP-ACC-07: el rechazo por pago ofrece registrar o renovar el pago de ese cliente
    it('debe enlazar al registro de pago del cliente cuando la membresía no está vigente', () => {
      // Arrange
      accesos.registrarEntrada.mockReturnValue(throwError(() => new ErrorApi(422, 'Membresía vencida o inexistente')));

      // Act
      pulsar('boton-entrada');

      // Assert
      expect(porTestId(html, 'enlace-registrar-pago')?.getAttribute('href')).toBe('/pagos/nuevo?cliente=2');
    });

    it('debe ocultar el rechazo cuando se cierra', () => {
      // Arrange
      accesos.registrarEntrada.mockReturnValue(throwError(() => new ErrorApi(409, 'Ya dentro')));
      pulsar('boton-entrada');

      // Act
      pulsar('boton-cerrar-error');

      // Assert
      expect(porTestId(html, 'mensaje-error')).toBeNull();
    });

    it('debe avisar cuando la entrada se registró pero no se pudo actualizar la lista', () => {
      // Arrange
      accesos.registrarEntrada.mockReturnValue(of(ACCESO_ABIERTO_MAYCOL));
      accesos.dentro.mockReturnValue(throwError(() => new ErrorApi(500, 'Ocurrió un error en el servidor.')));

      // Act
      pulsar('boton-entrada');

      // Assert
      expect(notificaciones.exito).toHaveBeenCalledWith('Entrada registrada: Rubén Bustos');
      expect(textoDe(html, 'mensaje-error')).toContain('Ocurrió un error en el servidor.');
    });

    it('debe limpiar el rechazo anterior cuando el siguiente movimiento funciona', () => {
      // Arrange
      accesos.registrarEntrada.mockReturnValueOnce(throwError(() => new ErrorApi(409, 'Ya dentro')));
      pulsar('boton-entrada');
      accesos.registrarEntrada.mockReturnValue(of(ACCESO_ABIERTO_MAYCOL));

      // Act
      pulsar('boton-entrada');

      // Assert
      expect(porTestId(html, 'mensaje-error')).toBeNull();
    });
  });

  describe('al registrar la salida', () => {
    beforeEach(() => renderizar());

    // CP-ACC-02
    it('debe registrar la salida del cliente elegido y avisar la permanencia', () => {
      // Arrange
      elegirCliente('Maycol Celi');
      accesos.registrarSalida.mockReturnValue(of({ ...ACCESO_ABIERTO_MAYCOL, fecha_hora_salida: '2026-12-12T14:05:00.000Z', permanencia_minutos: 65 }));

      // Act
      pulsar('boton-salida');

      // Assert
      expect(accesos.registrarSalida).toHaveBeenCalledWith(1);
      expect(notificaciones.exito).toHaveBeenCalledWith('Salida registrada: Maycol Celi · 65 min');
    });

    it('debe registrar la salida desde la lista de quienes están dentro', () => {
      // Arrange
      accesos.registrarSalida.mockReturnValue(of({ ...ACCESO_ABIERTO_MAYCOL, permanencia_minutos: 0 }));

      // Act
      pulsar('boton-salida-1');

      // Assert
      expect(accesos.registrarSalida).toHaveBeenCalledWith(1);
      expect(notificaciones.exito).toHaveBeenCalledWith('Salida registrada: Maycol Celi · 0 min');
    });

    // CP-ACC-09
    it('debe mostrar el 409 cuando el cliente no tiene una entrada abierta', () => {
      // Arrange
      elegirCliente('Rubén Bustos');
      accesos.registrarSalida.mockReturnValue(throwError(() => new ErrorApi(409, 'El cliente no tiene una entrada abierta')));

      // Act
      pulsar('boton-salida');

      // Assert
      expect(textoDe(html, 'titulo-rechazo')).toBe('Movimiento rechazado');
      expect(textoDe(html, 'mensaje-error')).toContain('El cliente no tiene una entrada abierta');
      expect(porTestId(html, 'enlace-registrar-pago')).toBeNull();
    });
  });

  describe('al filtrar el historial', () => {
    beforeEach(() => renderizar());

    // CP-ACC-12
    it('debe pedir al back solo los accesos del cliente elegido', () => {
      // Arrange
      accesos.listar.mockReturnValue(of([ACCESO_CERRADO_RUBEN]));

      // Act
      seleccionar(porTestId<HTMLSelectElement>(html, 'campo-filtro-cliente')!, 'Rubén Bustos');
      fixture.detectChanges();

      // Assert
      expect(accesos.listar).toHaveBeenLastCalledWith(2);
      expect(porTestId(html, 'fila-acceso-10')).toBeNull();
      expect(porTestId(html, 'fila-acceso-11')).not.toBeNull();
    });

    it('debe volver a todos los accesos cuando se elige Todos', () => {
      // Arrange
      seleccionar(porTestId<HTMLSelectElement>(html, 'campo-filtro-cliente')!, 'Rubén Bustos');

      // Act
      seleccionar(porTestId<HTMLSelectElement>(html, 'campo-filtro-cliente')!, 'Todos');
      fixture.detectChanges();

      // Assert
      expect(accesos.listar).toHaveBeenLastCalledWith(undefined);
    });

    it('debe mostrar el error cuando falla el filtro', () => {
      // Arrange
      accesos.listar.mockReturnValue(throwError(() => new ErrorApi(400, 'El id_cliente debe ser un número entero positivo')));

      // Act
      seleccionar(porTestId<HTMLSelectElement>(html, 'campo-filtro-cliente')!, 'Rubén Bustos');
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain('El id_cliente debe ser un número entero positivo');
    });

    it('debe usar el id cuando el cliente del acceso ya no está en la lista', () => {
      // Arrange
      accesos.listar.mockReturnValue(of([{ ...ACCESO_CERRADO_RUBEN, id_cliente: 77 }]));

      // Act
      seleccionar(porTestId<HTMLSelectElement>(html, 'campo-filtro-cliente')!, 'Rubén Bustos');
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'fila-acceso-11')).toContain('Cliente #77');
    });
  });
});
