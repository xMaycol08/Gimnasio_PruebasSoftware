// CP-REP-08: contenedor de la pantalla de reportes con sus dos pestañas.
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Reportes } from './reportes';
import { porTestId } from '../../testing/dom';

describe('Reportes', () => {
  let fixture: ComponentFixture<Reportes>;
  let html: HTMLElement;

  beforeEach(() => {
    // Arrange común
    TestBed.configureTestingModule({ imports: [Reportes], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(Reportes);
    html = fixture.nativeElement;
    fixture.detectChanges();
  });

  it.each([
    ['pestana-vencimientos', '/reportes/vencimientos'],
    ['pestana-asistencia', '/reportes/asistencia'],
  ])('debe enlazar la pestaña %s a %s', (testId, ruta) => {
    // Assert
    expect(porTestId(html, testId)?.getAttribute('href')).toBe(ruta);
  });

  it('debe tener un router-outlet para el reporte elegido', () => {
    // Assert
    expect(html.querySelector('router-outlet')).not.toBeNull();
  });
});
