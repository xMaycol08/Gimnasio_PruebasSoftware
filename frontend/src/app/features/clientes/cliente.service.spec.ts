// CP-CLI-01, 05, 14, 16, 18, 19, 20 desde el front: método, URL, cuerpo y errores del back.
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ClienteService } from './cliente.service';
import { ErrorApi } from '../../core/http/mensaje-error';
import { API, CLIENTE_MAYCOL, CLIENTE_RUBEN } from '../../testing/datos';

const { nombre, cedula, telefono, email } = CLIENTE_MAYCOL;
const DATOS_MAYCOL = { nombre, cedula, telefono, email };

describe('ClienteService', () => {
  let servicio: ClienteService;
  let http: HttpTestingController;

  beforeEach(() => {
    // Arrange común
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(ClienteService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // CP-CLI-01
  it('debe listar los clientes con GET /clientes', () => {
    // Arrange
    let lista: unknown;

    // Act
    servicio.listar().subscribe((l) => (lista = l));
    const peticion = http.expectOne(`${API}/clientes`);
    peticion.flush([CLIENTE_MAYCOL, CLIENTE_RUBEN]);

    // Assert
    expect(peticion.request.method).toBe('GET');
    expect(lista).toEqual([CLIENTE_MAYCOL, CLIENTE_RUBEN]);
  });

  it('debe consultar un cliente con GET /clientes/:id', () => {
    // Arrange
    let cliente: unknown;

    // Act
    servicio.obtener(1).subscribe((c) => (cliente = c));
    http.expectOne({ method: 'GET', url: `${API}/clientes/1` }).flush(CLIENTE_MAYCOL);

    // Assert
    expect(cliente).toEqual(CLIENTE_MAYCOL);
  });

  // CP-CLI-05
  it('debe crear el cliente con POST /clientes y el cuerpo del formulario', () => {
    // Arrange
    let creado: unknown;

    // Act
    servicio.crear(DATOS_MAYCOL).subscribe((c) => (creado = c));
    const peticion = http.expectOne({ method: 'POST', url: `${API}/clientes` });
    peticion.flush(CLIENTE_MAYCOL, { status: 201, statusText: 'Created' });

    // Assert
    expect(peticion.request.body).toEqual(DATOS_MAYCOL);
    expect(creado).toEqual(CLIENTE_MAYCOL);
  });

  // CP-CLI-14
  it('debe propagar el mensaje del back cuando la cédula ya está registrada (409)', () => {
    // Arrange
    let error: ErrorApi | undefined;

    // Act
    servicio.crear(DATOS_MAYCOL).subscribe({ error: (e: ErrorApi) => (error = e) });
    http
      .expectOne(`${API}/clientes`)
      .flush({ error: 'La cédula ya está registrada' }, { status: 409, statusText: 'Conflict' });

    // Assert
    expect(error?.estado).toBe(409);
    expect(error?.message).toBe('La cédula ya está registrada');
  });

  it('debe propagar el mensaje del back cuando los datos no son válidos (400)', () => {
    // Arrange
    let error: ErrorApi | undefined;

    // Act
    servicio.crear(DATOS_MAYCOL).subscribe({ error: (e: ErrorApi) => (error = e) });
    http
      .expectOne(`${API}/clientes`)
      .flush({ error: 'La cédula no es válida' }, { status: 400, statusText: 'Bad Request' });

    // Assert
    expect(error?.estado).toBe(400);
    expect(error?.message).toBe('La cédula no es válida');
  });

  // CP-CLI-16
  it('debe actualizar el cliente con PUT /clientes/:id', () => {
    // Act
    servicio.actualizar(1, DATOS_MAYCOL).subscribe();
    const peticion = http.expectOne({ method: 'PUT', url: `${API}/clientes/1` });
    peticion.flush(CLIENTE_MAYCOL);

    // Assert
    expect(peticion.request.body).toEqual(DATOS_MAYCOL);
  });

  // CP-CLI-18
  it('debe propagar el 404 cuando el cliente a actualizar no existe', () => {
    // Arrange
    let error: ErrorApi | undefined;

    // Act
    servicio.actualizar(9999, DATOS_MAYCOL).subscribe({ error: (e: ErrorApi) => (error = e) });
    http
      .expectOne(`${API}/clientes/9999`)
      .flush({ error: 'Cliente no encontrado' }, { status: 404, statusText: 'Not Found' });

    // Assert
    expect(error?.estado).toBe(404);
  });

  // CP-CLI-19
  it('debe eliminar el cliente con DELETE /clientes/:id', () => {
    // Arrange
    let completo = false;

    // Act
    servicio.eliminar(1).subscribe({ complete: () => (completo = true) });
    http
      .expectOne({ method: 'DELETE', url: `${API}/clientes/1` })
      .flush(null, { status: 204, statusText: 'No Content' });

    // Assert
    expect(completo).toBe(true);
  });

  // CP-CLI-20
  it('debe propagar el 409 cuando el cliente tiene pagos o accesos', () => {
    // Arrange
    let error: ErrorApi | undefined;
    const mensaje = 'No se puede eliminar el cliente porque tiene pagos o accesos registrados';

    // Act
    servicio.eliminar(1).subscribe({ error: (e: ErrorApi) => (error = e) });
    http.expectOne(`${API}/clientes/1`).flush({ error: mensaje }, { status: 409, statusText: 'Conflict' });

    // Assert
    expect(error?.estado).toBe(409);
    expect(error?.message).toBe(mensaje);
  });
});
