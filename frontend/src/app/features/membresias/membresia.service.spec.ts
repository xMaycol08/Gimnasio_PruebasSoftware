// CP-MEM-01, 07, 08, 11, 12, 13, 14 desde el front.
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MembresiaService } from './membresia.service';
import { ErrorApi } from '../../core/http/mensaje-error';
import { API, MEMBRESIA_ANUAL, MEMBRESIA_MENSUAL } from '../../testing/datos';

const DATOS_MENSUAL = { nombre: 'mensual', precio: 30, duracion_dias: 30 };

describe('MembresiaService', () => {
  let servicio: MembresiaService;
  let http: HttpTestingController;

  beforeEach(() => {
    // Arrange común
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(MembresiaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // CP-MEM-08
  it('debe listar las membresías con GET /membresias', () => {
    // Arrange
    let lista: unknown;

    // Act
    servicio.listar().subscribe((l) => (lista = l));
    http.expectOne({ method: 'GET', url: `${API}/membresias` }).flush([MEMBRESIA_MENSUAL, MEMBRESIA_ANUAL]);

    // Assert
    expect(lista).toEqual([MEMBRESIA_MENSUAL, MEMBRESIA_ANUAL]);
  });

  it('debe consultar una membresía con GET /membresias/:id', () => {
    // Arrange
    let membresia: unknown;

    // Act
    servicio.obtener(1).subscribe((m) => (membresia = m));
    http.expectOne({ method: 'GET', url: `${API}/membresias/1` }).flush(MEMBRESIA_MENSUAL);

    // Assert
    expect(membresia).toEqual(MEMBRESIA_MENSUAL);
  });

  // CP-MEM-01
  it('debe crear la membresía con POST /membresias', () => {
    // Act
    servicio.crear(DATOS_MENSUAL).subscribe();
    const peticion = http.expectOne({ method: 'POST', url: `${API}/membresias` });
    peticion.flush(MEMBRESIA_MENSUAL, { status: 201, statusText: 'Created' });

    // Assert
    expect(peticion.request.body).toEqual(DATOS_MENSUAL);
  });

  // CP-MEM-07
  it('debe propagar el 409 cuando el nombre de la membresía ya existe', () => {
    // Arrange
    let error: ErrorApi | undefined;

    // Act
    servicio.crear(DATOS_MENSUAL).subscribe({ error: (e: ErrorApi) => (error = e) });
    http
      .expectOne(`${API}/membresias`)
      .flush({ error: 'El nombre de la membresía ya existe' }, { status: 409, statusText: 'Conflict' });

    // Assert
    expect(error?.estado).toBe(409);
    expect(error?.message).toBe('El nombre de la membresía ya existe');
  });

  // CP-MEM-11
  it('debe actualizar la membresía con PUT /membresias/:id', () => {
    // Act
    servicio.actualizar(1, DATOS_MENSUAL).subscribe();
    const peticion = http.expectOne({ method: 'PUT', url: `${API}/membresias/1` });
    peticion.flush(MEMBRESIA_MENSUAL);

    // Assert
    expect(peticion.request.body).toEqual(DATOS_MENSUAL);
  });

  // CP-MEM-12
  it('debe propagar el 404 cuando la membresía a actualizar no existe', () => {
    // Arrange
    let error: ErrorApi | undefined;

    // Act
    servicio.actualizar(9999, DATOS_MENSUAL).subscribe({ error: (e: ErrorApi) => (error = e) });
    http
      .expectOne(`${API}/membresias/9999`)
      .flush({ error: 'No existe la membresía 9999' }, { status: 404, statusText: 'Not Found' });

    // Assert
    expect(error?.message).toBe('No existe la membresía 9999');
  });

  // CP-MEM-13
  it('debe eliminar la membresía con DELETE /membresias/:id', () => {
    // Arrange
    let completo = false;

    // Act
    servicio.eliminar(1).subscribe({ complete: () => (completo = true) });
    http
      .expectOne({ method: 'DELETE', url: `${API}/membresias/1` })
      .flush(null, { status: 204, statusText: 'No Content' });

    // Assert
    expect(completo).toBe(true);
  });

  // CP-MEM-14
  it('debe propagar el 409 cuando la membresía tiene pagos', () => {
    // Arrange
    let error: ErrorApi | undefined;
    const mensaje = 'No se puede eliminar la membresía porque ya tiene pagos registrados';

    // Act
    servicio.eliminar(1).subscribe({ error: (e: ErrorApi) => (error = e) });
    http.expectOne(`${API}/membresias/1`).flush({ error: mensaje }, { status: 409, statusText: 'Conflict' });

    // Assert
    expect(error?.message).toBe(mensaje);
  });
});
