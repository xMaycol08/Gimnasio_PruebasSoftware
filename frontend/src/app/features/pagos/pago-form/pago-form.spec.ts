// CP-PAG-01 (registrar), CP-PAG-02 (pendiente), CP-PAG-03 (renovación anticipada), CP-PAG-04 a 07
// (errores 400/404/409/422 visibles) y CP-PAG-15 (el monto toma el precio de la membresía).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { PagoForm } from './pago-form';
import { PagoService } from '../pago.service';
import { ClienteService } from '../../clientes/cliente.service';
import { MembresiaService } from '../../membresias/membresia.service';
import { NotificacionService } from '../../../core/notificaciones/notificacion.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import {
  CLIENTE_MAYCOL,
  CLIENTE_RUBEN,
  HOY,
  MEMBRESIA_ANUAL,
  MEMBRESIA_MENSUAL,
  PAGO_MAYCOL,
} from '../../../testing/datos';
import { escribir, porTestId, seleccionar, textoDe } from '../../../testing/dom';

const SIN_VIGENCIA = { vigente: false, fecha_vencimiento: null };

describe('PagoForm', () => {
  let fixture: ComponentFixture<PagoForm>;
  let html: HTMLElement;
  let router: Router;
  let notificaciones: NotificacionService;
  const pagos = { registrar: vi.fn(), vigencia: vi.fn() };
  const clientes = { listar: vi.fn() };
  const membresias = { listar: vi.fn() };

  function renderizar(entradas: Record<string, string> = {}): void {
    fixture = TestBed.createComponent(PagoForm);
    for (const [nombre, valor] of Object.entries(entradas)) {
      fixture.componentRef.setInput(nombre, valor);
    }
    html = fixture.nativeElement;
    fixture.detectChanges();
  }

  function campo<T extends HTMLElement>(nombre: string): T {
    return porTestId<T>(html, `campo-${nombre}`)!;
  }

  function elegir(nombre: string, texto: string): void {
    seleccionar(campo<HTMLSelectElement>(nombre), texto);
    fixture.detectChanges();
  }

  function cambiar(nombre: string, valor: string): void {
    escribir(campo<HTMLInputElement>(nombre), valor);
    fixture.detectChanges();
  }

  function llenarValido(): void {
    elegir('id_cliente', 'Maycol Celi');
    elegir('id_membresia', 'mensual');
  }

  function botonGuardar(): HTMLButtonElement {
    return porTestId<HTMLButtonElement>(html, 'boton-guardar')!;
  }

  function guardar(): void {
    botonGuardar().click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // Arrange común
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 12, 10, 0));
    pagos.registrar.mockReset().mockReturnValue(of(PAGO_MAYCOL));
    pagos.vigencia.mockReset().mockReturnValue(of(SIN_VIGENCIA));
    clientes.listar.mockReset().mockReturnValue(of([CLIENTE_MAYCOL, CLIENTE_RUBEN]));
    membresias.listar.mockReset().mockReturnValue(of([MEMBRESIA_MENSUAL, MEMBRESIA_ANUAL]));
    TestBed.configureTestingModule({
      imports: [PagoForm],
      providers: [
        provideRouter([]),
        { provide: PagoService, useValue: pagos },
        { provide: ClienteService, useValue: clientes },
        { provide: MembresiaService, useValue: membresias },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    notificaciones = TestBed.inject(NotificacionService);
    vi.spyOn(notificaciones, 'exito').mockImplementation(() => undefined);
  });

  afterEach(() => vi.useRealTimers());

  describe('al cargar el catálogo', () => {
    it('debe mostrar el estado de carga mientras llegan clientes y membresías', () => {
      // Arrange
      clientes.listar.mockReturnValue(new Subject());

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-cargando')).toContain('Cargando clientes y membresías');
    });

    it('debe mostrar el error cuando no se puede cargar el catálogo', () => {
      // Arrange
      membresias.listar.mockReturnValue(throwError(() => new ErrorApi(0, 'No se pudo conectar con el servidor.')));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'mensaje-error-carga')).toContain('No se pudo conectar con el servidor.');
    });

    it.each([
      ['clientes', clientes, 'estado-sin-clientes', '/clientes/nuevo'],
      ['membresías', membresias, 'estado-sin-membresias', '/membresias/nueva'],
    ])('debe pedir crear %s primero cuando no hay ninguno', (_nombre, servicio, testId, enlace) => {
      // Arrange
      servicio.listar.mockReturnValue(of([]));

      // Act
      renderizar();

      // Assert
      expect(porTestId(html, testId)?.querySelector('a')?.getAttribute('href')).toBe(enlace);
      expect(porTestId(html, 'formulario-pago')).toBeNull();
    });
  });

  describe('alta', () => {
    beforeEach(() => renderizar());

    it('debe proponer la fecha de hoy, el estado PAGADO y Guardar deshabilitado', () => {
      // Assert
      expect(textoDe(html, 'titulo-formulario')).toBe('Registrar pago');
      expect(campo<HTMLInputElement>('fecha_pago').value).toBe(HOY);
      expect(campo<HTMLSelectElement>('estado').selectedOptions[0].textContent).toContain('Pagado');
      expect(botonGuardar().disabled).toBe(true);
    });

    it('debe listar los clientes con su cédula y las membresías con precio y duración', () => {
      // Assert
      expect(campo<HTMLSelectElement>('id_cliente').textContent).toContain('Maycol Celi · 0100000009');
      expect(campo<HTMLSelectElement>('id_membresia').textContent).toContain('anual · $300.00 · 365 días');
    });

    // CP-PAG-15
    it('debe autocompletar el monto con el precio cuando se elige la membresía', () => {
      // Act
      elegir('id_membresia', 'anual');

      // Assert
      expect(campo<HTMLInputElement>('monto').value).toBe('300');
      expect(textoDe(html, 'ayuda-monto')).toContain('$300.00');
    });

    // CP-PAG-01: 2026-12-12 + 30 días = 2027-01-11
    it('debe mostrar el monto y el vencimiento estimado en el resumen', () => {
      // Act
      llenarValido();

      // Assert
      expect(textoDe(html, 'resumen-monto')).toBe('$30.00');
      expect(textoDe(html, 'resumen-fecha_pago')).toBe('12/12/2026');
      expect(textoDe(html, 'resumen-vencimiento')).toBe('11/01/2027');
    });

    it('debe consultar la vigencia del cliente en la fecha de pago', () => {
      // Act
      elegir('id_cliente', 'Rubén Bustos');

      // Assert
      expect(pagos.vigencia).toHaveBeenLastCalledWith(2, HOY);
    });

    it('debe volver a consultar la vigencia cuando cambia la fecha de pago', () => {
      // Arrange
      elegir('id_cliente', 'Maycol Celi');

      // Act
      cambiar('fecha_pago', '2026-12-20');

      // Assert
      expect(pagos.vigencia).toHaveBeenLastCalledWith(1, '2026-12-20');
    });

    // CP-PAG-03
    it('debe encadenar el vencimiento y avisar de la renovación cuando la membresía sigue vigente', () => {
      // Arrange
      pagos.vigencia.mockReturnValue(of({ vigente: true, fecha_vencimiento: '2027-01-11' }));

      // Act
      llenarValido();

      // Assert
      expect(textoDe(html, 'aviso-renovacion')).toContain('vigente hasta el 11/01/2027');
      expect(textoDe(html, 'resumen-vencimiento')).toBe('10/02/2027');
    });

    // CP-PAG-02
    it('debe no encadenar y avisar que no da acceso cuando el pago queda pendiente', () => {
      // Arrange
      pagos.vigencia.mockReturnValue(of({ vigente: true, fecha_vencimiento: '2027-01-11' }));
      llenarValido();

      // Act
      elegir('estado', 'Pendiente');

      // Assert
      expect(porTestId(html, 'aviso-renovacion')).toBeNull();
      expect(textoDe(html, 'aviso-pendiente')).toContain('no da acceso');
      expect(textoDe(html, 'resumen-vencimiento')).toBe('11/01/2027');
    });

    it('debe ignorar la vigencia cuando no se puede consultar', () => {
      // Arrange
      pagos.vigencia.mockReturnValue(throwError(() => new ErrorApi(404, 'No existe el cliente 1')));

      // Act
      llenarValido();

      // Assert
      expect(porTestId(html, 'aviso-renovacion')).toBeNull();
      expect(textoDe(html, 'resumen-vencimiento')).toBe('11/01/2027');
    });

    it('debe no consultar la vigencia cuando la fecha no es válida', () => {
      // Arrange
      cambiar('fecha_pago', '');
      pagos.vigencia.mockClear();

      // Act
      elegir('id_cliente', 'Maycol Celi');

      // Assert
      expect(pagos.vigencia).not.toHaveBeenCalled();
      expect(textoDe(html, 'resumen-vencimiento')).toBe('—');
    });

    it('debe mostrar guiones en el resumen cuando aún no hay membresía', () => {
      // Assert
      expect(textoDe(html, 'resumen-monto')).toBe('—');
      expect(textoDe(html, 'resumen-vencimiento')).toBe('—');
    });

    // CP-PAG-04
    it.each([
      ['0', 'El monto debe ser mayor a 0 y menor a 1,000,000'],
      ['1000000', 'El monto debe ser mayor a 0 y menor a 1,000,000'],
      ['10.123', 'El monto admite como máximo 2 decimales'],
    ])('debe rechazar el monto %s', (monto, mensaje) => {
      // Arrange
      llenarValido();

      // Act
      cambiar('monto', monto);

      // Assert
      expect(textoDe(html, 'error-monto')).toBe(mensaje);
      expect(botonGuardar().disabled).toBe(true);
    });

    it('debe rechazar una fecha de pago vacía', () => {
      // Act
      cambiar('fecha_pago', '');

      // Assert
      expect(textoDe(html, 'error-fecha_pago')).toBe('La fecha de pago debe ser una fecha válida');
    });

    it('debe pedir cliente y membresía cuando se intenta enviar sin elegirlos', () => {
      // Act
      porTestId<HTMLFormElement>(html, 'formulario-pago')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();

      // Assert
      expect(textoDe(html, 'error-id_cliente')).toBe('Selecciona un cliente');
      expect(textoDe(html, 'error-id_membresia')).toBe('Selecciona una membresía');
      expect(pagos.registrar).not.toHaveBeenCalled();
    });

    // CP-PAG-01
    it('debe registrar el pago, avisar con el vencimiento devuelto y volver a la lista', () => {
      // Arrange
      llenarValido();

      // Act
      guardar();

      // Assert
      expect(pagos.registrar).toHaveBeenCalledWith({
        id_cliente: 1,
        id_membresia: 1,
        fecha_pago: HOY,
        monto: 30,
        estado: 'PAGADO',
      });
      expect(notificaciones.exito).toHaveBeenCalledWith('Pago registrado. Vence el 11/01/2027');
      expect(router.navigateByUrl).toHaveBeenCalledWith('/pagos');
    });

    it('debe mostrar Guardando… mientras se envía', () => {
      // Arrange
      pagos.registrar.mockReturnValue(new Subject());
      llenarValido();

      // Act
      guardar();

      // Assert
      expect(botonGuardar().textContent?.trim()).toBe('Guardando…');
      expect(botonGuardar().disabled).toBe(true);
    });

    // CP-PAG-04, 05, 07, 06
    it.each([
      [400, 'fecha_pago no es una fecha válida'],
      [404, 'No existe el cliente 1'],
      [409, 'Ya existe un pago de esa membresía para ese cliente en esa fecha'],
      [422, 'El monto debe ser igual al precio de la membresía (30)'],
    ])('debe mostrar el %s del back sin perder lo escrito', (estado, mensaje) => {
      // Arrange
      pagos.registrar.mockReturnValue(throwError(() => new ErrorApi(estado, mensaje)));
      llenarValido();
      cambiar('monto', '25');

      // Act
      guardar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toBe(mensaje);
      expect(campo<HTMLInputElement>('monto').value).toBe('25');
      expect(botonGuardar().disabled).toBe(false);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });
  });

  describe('renovación desde la lista', () => {
    // CP-PAG-03
    it('debe preseleccionar el cliente y la membresía del pago a renovar', () => {
      // Act
      renderizar({ cliente: '1', membresia: '2' });

      // Assert
      expect(textoDe(html, 'titulo-formulario')).toBe('Renovar membresía');
      expect(campo<HTMLSelectElement>('id_cliente').selectedOptions[0].textContent).toContain('Maycol Celi');
      expect(campo<HTMLSelectElement>('id_membresia').selectedOptions[0].textContent).toContain('anual');
      expect(campo<HTMLInputElement>('monto').value).toBe('300');
      expect(pagos.vigencia).toHaveBeenLastCalledWith(1, HOY);
    });

    it('debe dejar los campos sin elegir cuando el cliente o la membresía ya no existen', () => {
      // Act
      renderizar({ cliente: '99', membresia: '99' });

      // Assert
      expect(campo<HTMLSelectElement>('id_cliente').selectedIndex).toBe(0);
      expect(campo<HTMLSelectElement>('id_membresia').selectedIndex).toBe(0);
    });
  });
});
