// CP-ACC-01, 02, 04, 06 a 12 desde el front (endpoints E19 a E22).
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AccesoService } from './acceso.service';
import { ErrorApi } from '../../core/http/mensaje-error';
import { ACCESO_ABIERTO_MAYCOL, ACCESO_CERRADO_RUBEN, API, DENTRO_MAYCOL } from '../../testing/datos';

describe('AccesoService', () => {
  let servicio: AccesoService;
  let http: HttpTestingController;

  beforeEach(() => {
    // Arrange común
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(AccesoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // CP-ACC-01
  it('debe registrar la entrada con POST /accesos/entrada y el id del cliente', () => {
    // Arrange
    let acceso: unknown;

    // Act
    servicio.registrarEntrada(1).subscribe((a) => (acceso = a));
    const peticion = http.expectOne({ method: 'POST', url: `${API}/accesos/entrada` });
    peticion.flush(ACCESO_ABIERTO_MAYCOL, { status: 201, statusText: 'Created' });

    // Assert
    expect(peticion.request.body).toEqual({ id_cliente: 1 });
    expect(acceso).toEqual(ACCESO_ABIERTO_MAYCOL);
  });

  // CP-ACC-02
  it('debe registrar la salida con POST /accesos/salida y recibir la permanencia', () => {
    // Arrange
    let acceso: unknown;

    // Act
    servicio.registrarSalida(2).subscribe((a) => (acceso = a));
    const peticion = http.expectOne({ method: 'POST', url: `${API}/accesos/salida` });
    peticion.flush(ACCESO_CERRADO_RUBEN);

    // Assert
    expect(peticion.request.body).toEqual({ id_cliente: 2 });
    expect(acceso).toEqual(ACCESO_CERRADO_RUBEN);
  });

  it.each([
    // CP-ACC-04
    ['entrada', 400, 'El id_cliente debe ser un número entero positivo'],
    // CP-ACC-06
    ['entrada', 404, 'El cliente con id 9999 no existe'],
    // CP-ACC-08
    ['entrada', 409, 'El cliente ya tiene una entrada abierta'],
    // CP-ACC-07
    ['entrada', 422, 'Membresía vencida o inexistente'],
    // CP-ACC-09
    ['salida', 409, 'El cliente no tiene una entrada abierta'],
    // CP-ACC-10
    ['salida', 422, 'La fecha y hora de salida no puede ser anterior a la de entrada'],
  ] as const)('debe propagar en la %s el %s con el mensaje del back', (tipo, status, mensaje) => {
    // Arrange
    let error: ErrorApi | undefined;
    const llamada = tipo === 'entrada' ? servicio.registrarEntrada(1) : servicio.registrarSalida(1);

    // Act
    llamada.subscribe({ error: (e: ErrorApi) => (error = e) });
    http.expectOne(`${API}/accesos/${tipo}`).flush({ error: mensaje }, { status, statusText: 'Error' });

    // Assert
    expect(error?.estado).toBe(status);
    expect(error?.message).toBe(mensaje);
  });

  // CP-ACC-11
  it('debe listar a los clientes dentro con GET /accesos/dentro', () => {
    // Arrange
    let dentro: unknown;

    // Act
    servicio.dentro().subscribe((d) => (dentro = d));
    http.expectOne({ method: 'GET', url: `${API}/accesos/dentro` }).flush([DENTRO_MAYCOL]);

    // Assert
    expect(dentro).toEqual([DENTRO_MAYCOL]);
  });

  // CP-ACC-12
  it('debe listar el historial completo con GET /accesos', () => {
    // Arrange
    let lista: unknown;

    // Act
    servicio.listar().subscribe((l) => (lista = l));
    http.expectOne({ method: 'GET', url: `${API}/accesos` }).flush([ACCESO_ABIERTO_MAYCOL, ACCESO_CERRADO_RUBEN]);

    // Assert
    expect(lista).toEqual([ACCESO_ABIERTO_MAYCOL, ACCESO_CERRADO_RUBEN]);
  });

  it('debe filtrar el historial por cliente con ?id_cliente=', () => {
    // Act
    servicio.listar(2).subscribe();
    const peticion = http.expectOne(`${API}/accesos?id_cliente=2`);
    peticion.flush([ACCESO_CERRADO_RUBEN]);

    // Assert
    expect(peticion.request.method).toBe('GET');
  });
});
