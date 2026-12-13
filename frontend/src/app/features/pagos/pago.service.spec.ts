// CP-PAG-01, 04 a 08, 10 a 14 desde el front (endpoints E14 a E18).
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PagoService } from './pago.service';
import { ErrorApi } from '../../core/http/mensaje-error';
import { PagoDatos } from '../../shared/modelos/pago';
import { API, PAGO_MAYCOL, PAGO_RUBEN_PENDIENTE } from '../../testing/datos';

const DATOS_PAGO: PagoDatos = {
  id_cliente: 1,
  id_membresia: 1,
  fecha_pago: '2026-12-12',
  monto: 30,
  estado: 'PAGADO',
};

describe('PagoService', () => {
  let servicio: PagoService;
  let http: HttpTestingController;

  beforeEach(() => {
    // Arrange común
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(PagoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('listar', () => {
    // CP-PAG-08
    it('debe listar todos los pagos con GET /pagos', () => {
      // Arrange
      let lista: unknown;

      // Act
      servicio.listar().subscribe((l) => (lista = l));
      http.expectOne({ method: 'GET', url: `${API}/pagos` }).flush([PAGO_MAYCOL, PAGO_RUBEN_PENDIENTE]);

      // Assert
      expect(lista).toEqual([PAGO_MAYCOL, PAGO_RUBEN_PENDIENTE]);
    });

    it('debe filtrar por cliente con ?id_cliente=', () => {
      // Act
      servicio.listar(1).subscribe();
      const peticion = http.expectOne(`${API}/pagos?id_cliente=1`);
      peticion.flush([PAGO_MAYCOL]);

      // Assert
      expect(peticion.request.params.get('id_cliente')).toBe('1');
    });
  });

  describe('registrar', () => {
    // CP-PAG-01
    it('debe registrar el pago con POST /pagos y devolver el vencimiento calculado', () => {
      // Arrange
      let pago: unknown;

      // Act
      servicio.registrar(DATOS_PAGO).subscribe((p) => (pago = p));
      const peticion = http.expectOne({ method: 'POST', url: `${API}/pagos` });
      peticion.flush(PAGO_MAYCOL, { status: 201, statusText: 'Created' });

      // Assert
      expect(peticion.request.body).toEqual(DATOS_PAGO);
      expect(pago).toEqual(PAGO_MAYCOL);
    });

    it.each([
      // CP-PAG-04
      [400, 'fecha_pago no es una fecha válida'],
      // CP-PAG-05
      [404, 'No existe el cliente 9999'],
      // CP-PAG-07
      [409, 'Ya existe un pago de esa membresía para ese cliente en esa fecha'],
      // CP-PAG-06
      [422, 'El monto debe ser igual al precio de la membresía (30)'],
    ])('debe propagar el %s con el mensaje del back', (status, mensaje) => {
      // Arrange
      let error: ErrorApi | undefined;

      // Act
      servicio.registrar(DATOS_PAGO).subscribe({ error: (e: ErrorApi) => (error = e) });
      http.expectOne(`${API}/pagos`).flush({ error: mensaje }, { status, statusText: 'Error' });

      // Assert
      expect(error?.estado).toBe(status);
      expect(error?.message).toBe(mensaje);
    });
  });

  describe('cambiarEstado', () => {
    // CP-PAG-12
    it('debe cambiar el estado con PATCH /pagos/:id/estado', () => {
      // Act
      servicio.cambiarEstado(2, 'PAGADO').subscribe();
      const peticion = http.expectOne({ method: 'PATCH', url: `${API}/pagos/2/estado` });
      peticion.flush({ ...PAGO_RUBEN_PENDIENTE, estado: 'PAGADO' });

      // Assert
      expect(peticion.request.body).toEqual({ estado: 'PAGADO' });
    });

    // CP-PAG-13
    it('debe propagar el 422 cuando la transición no está permitida', () => {
      // Arrange
      let error: ErrorApi | undefined;
      const mensaje = 'No se puede cambiar un pago de ANULADO a PAGADO';

      // Act
      servicio.cambiarEstado(4, 'PAGADO').subscribe({ error: (e: ErrorApi) => (error = e) });
      http
        .expectOne(`${API}/pagos/4/estado`)
        .flush({ error: mensaje }, { status: 422, statusText: 'Unprocessable Entity' });

      // Assert
      expect(error?.estado).toBe(422);
      expect(error?.message).toBe(mensaje);
    });

    // CP-PAG-14
    it('debe propagar el 404 cuando el pago no existe', () => {
      // Arrange
      let error: ErrorApi | undefined;

      // Act
      servicio.cambiarEstado(9999, 'ANULADO').subscribe({ error: (e: ErrorApi) => (error = e) });
      http
        .expectOne(`${API}/pagos/9999/estado`)
        .flush({ error: 'No existe el pago 9999' }, { status: 404, statusText: 'Not Found' });

      // Assert
      expect(error?.message).toBe('No existe el pago 9999');
    });
  });

  describe('vigencia', () => {
    // CP-PAG-10
    it('debe consultar la vigencia en una fecha con GET /pagos/vigencia/:id?fecha=', () => {
      // Arrange
      let vigencia: unknown;

      // Act
      servicio.vigencia(1, '2026-12-20').subscribe((v) => (vigencia = v));
      http
        .expectOne({ method: 'GET', url: `${API}/pagos/vigencia/1?fecha=2026-12-20` })
        .flush({ vigente: true, fecha_vencimiento: '2027-01-11' });

      // Assert
      expect(vigencia).toEqual({ vigente: true, fecha_vencimiento: '2027-01-11' });
    });

    // CP-PAG-11
    it('debe propagar el 404 cuando el cliente no existe', () => {
      // Arrange
      let error: ErrorApi | undefined;

      // Act
      servicio.vigencia(9999, '2026-12-12').subscribe({ error: (e: ErrorApi) => (error = e) });
      http
        .expectOne(`${API}/pagos/vigencia/9999?fecha=2026-12-12`)
        .flush({ error: 'No existe el cliente 9999' }, { status: 404, statusText: 'Not Found' });

      // Assert
      expect(error?.estado).toBe(404);
    });
  });
});
