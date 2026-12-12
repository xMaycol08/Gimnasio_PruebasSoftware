// CP-REP-01 a 06 desde el front (endpoints E23 a E25).
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ReporteService } from './reporte.service';
import { ErrorApi } from '../../core/http/mensaje-error';
import { API } from '../../testing/datos';

const RUTA = `${API}/reportes`;

describe('ReporteService', () => {
  let servicio: ReporteService;
  let http: HttpTestingController;

  beforeEach(() => {
    // Arrange común
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(ReporteService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // CP-REP-01
  it('debe pedir los clientes por vencer con días y fecha', () => {
    // Arrange
    const reporte = { fecha: '2026-12-12', dias: 7, total: 0, clientes: [] };
    let recibido: unknown;

    // Act
    servicio.porVencer(7, '2026-12-12').subscribe((r) => (recibido = r));
    const peticion = http.expectOne(`${RUTA}/vencimientos/por-vencer?dias=7&fecha=2026-12-12`);
    peticion.flush(reporte);

    // Assert
    expect(peticion.request.method).toBe('GET');
    expect(recibido).toEqual(reporte);
  });

  // CP-REP-03
  it('debe pedir los morosos en una fecha', () => {
    // Act
    servicio.morosos('2026-12-12').subscribe();
    const peticion = http.expectOne(`${RUTA}/vencimientos/morosos?fecha=2026-12-12`);
    peticion.flush({ fecha: '2026-12-12', total: 0, clientes: [] });

    // Assert
    expect(peticion.request.method).toBe('GET');
  });

  // CP-REP-05
  it('debe pedir la asistencia en un rango', () => {
    // Act
    servicio.asistencia('2026-11-13', '2026-12-12').subscribe();
    const peticion = http.expectOne(`${RUTA}/asistencia?desde=2026-11-13&hasta=2026-12-12`);
    peticion.flush({ desde: '2026-11-13', hasta: '2026-12-12', total_visitas: 0, clientes: [] });

    // Assert
    expect(peticion.request.method).toBe('GET');
  });

  // CP-REP-02, CP-REP-04, CP-REP-06
  it.each<[string, () => Observable<unknown>, string, string]>([
    ['por vencer', () => servicio.porVencer(366, '2026-12-12'), `${RUTA}/vencimientos/por-vencer?dias=366&fecha=2026-12-12`, 'dias debe ser un entero entre 1 y 365'],
    ['morosos', () => servicio.morosos('2026-02-30'), `${RUTA}/vencimientos/morosos?fecha=2026-02-30`, 'fecha debe tener el formato YYYY-MM-DD y ser una fecha válida'],
    ['asistencia', () => servicio.asistencia('2026-12-12', '2026-12-01'), `${RUTA}/asistencia?desde=2026-12-12&hasta=2026-12-01`, 'desde no puede ser posterior a hasta'],
  ])('debe propagar el 400 del reporte de %s', (_nombre, llamada, url, mensaje) => {
    // Arrange
    let error: ErrorApi | undefined;

    // Act
    llamada().subscribe({ error: (e: ErrorApi) => (error = e) });
    http.expectOne(url).flush({ error: mensaje }, { status: 400, statusText: 'Bad Request' });

    // Assert
    expect(error?.estado).toBe(400);
    expect(error?.message).toBe(mensaje);
  });
});
