import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApiService } from './api.service';
import { ErrorApi } from './mensaje-error';
import { API } from '../../testing/datos';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    // Arrange común
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('debe hacer GET a la URL de la API y devolver el cuerpo', () => {
    // Arrange
    let recibido: unknown;

    // Act
    api.get<{ ok: boolean }>('/recurso').subscribe((r) => (recibido = r));
    const peticion = http.expectOne(`${API}/recurso`);
    peticion.flush({ ok: true });

    // Assert
    expect(peticion.request.method).toBe('GET');
    expect(recibido).toEqual({ ok: true });
  });

  it('debe hacer POST con el cuerpo cuando se crea un recurso', () => {
    // Act
    api.post('/recurso', { a: 1 }).subscribe();
    const peticion = http.expectOne(`${API}/recurso`);
    peticion.flush({ id: 1 });

    // Assert
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ a: 1 });
  });

  it('debe hacer PUT con el cuerpo cuando se actualiza un recurso', () => {
    // Act
    api.put('/recurso/1', { a: 2 }).subscribe();
    const peticion = http.expectOne(`${API}/recurso/1`);
    peticion.flush({ id: 1 });

    // Assert
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({ a: 2 });
  });

  it('debe enviar los parámetros de consulta cuando se pasan al hacer GET', () => {
    // Act
    api.get('/recurso', { id_cliente: 3, fecha: '2026-12-12' }).subscribe();
    const peticion = http.expectOne(`${API}/recurso?id_cliente=3&fecha=2026-12-12`);
    peticion.flush([]);

    // Assert
    expect(peticion.request.params.get('id_cliente')).toBe('3');
  });

  it('debe hacer PATCH con el cuerpo cuando se cambia parte de un recurso', () => {
    // Act
    api.patch('/recurso/1/estado', { estado: 'ANULADO' }).subscribe();
    const peticion = http.expectOne(`${API}/recurso/1/estado`);
    peticion.flush({ id: 1 });

    // Assert
    expect(peticion.request.method).toBe('PATCH');
    expect(peticion.request.body).toEqual({ estado: 'ANULADO' });
  });

  it('debe hacer DELETE y completar cuando el back responde 204', () => {
    // Arrange
    let completo = false;

    // Act
    api.delete('/recurso/1').subscribe({ complete: () => (completo = true) });
    const peticion = http.expectOne(`${API}/recurso/1`);
    peticion.flush(null, { status: 204, statusText: 'No Content' });

    // Assert
    expect(peticion.request.method).toBe('DELETE');
    expect(completo).toBe(true);
  });

  it('debe propagar un ErrorApi con el mensaje del back cuando responde 409', () => {
    // Arrange
    let recibido: ErrorApi | undefined;

    // Act
    api.post('/recurso', {}).subscribe({ error: (e: ErrorApi) => (recibido = e) });
    http
      .expectOne(`${API}/recurso`)
      .flush({ error: 'La cédula ya está registrada' }, { status: 409, statusText: 'Conflict' });

    // Assert
    expect(recibido).toBeInstanceOf(ErrorApi);
    expect(recibido?.estado).toBe(409);
    expect(recibido?.message).toBe('La cédula ya está registrada');
  });

  it.each([
    ['get', 500],
    ['put', 400],
    ['delete', 404],
    ['patch', 422],
  ] as const)('debe traducir el error cuando %s responde %s', (metodo, status) => {
    // Arrange
    let recibido: ErrorApi | undefined;
    const llamada =
      metodo === 'put' || metodo === 'patch' ? api[metodo]('/x', {}) : api[metodo]('/x');

    // Act
    llamada.subscribe({ error: (e: ErrorApi) => (recibido = e) });
    http.expectOne(`${API}/x`).flush(null, { status, statusText: 'Error' });

    // Assert
    expect(recibido?.estado).toBe(status);
  });
});
