// CP-REP-05 (asistencia de los últimos 30 días por defecto), CP-REP-06 (rango inválido) y
// CP-REP-08 (pantalla: filtros, tabla, estado vacío y validación sin llamar a la API).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { ReporteAsistencia } from './reporte-asistencia';
import { ReporteService } from '../reporte.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { HOY, REPORTE_ASISTENCIA } from '../../../testing/datos';
import { escribir, porTestId, textoDe } from '../../../testing/dom';

describe('ReporteAsistencia', () => {
  let fixture: ComponentFixture<ReporteAsistencia>;
  let html: HTMLElement;
  const servicio = { asistencia: vi.fn() };

  function renderizar(): void {
    fixture = TestBed.createComponent(ReporteAsistencia);
    html = fixture.nativeElement;
    fixture.detectChanges();
  }

  function cambiar(nombre: string, valor: string): void {
    escribir(porTestId<HTMLInputElement>(html, `campo-${nombre}`)!, valor);
    fixture.detectChanges();
  }

  function consultar(): void {
    porTestId<HTMLButtonElement>(html, 'boton-consultar')!.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    // Arrange común
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 12, 10, 0));
    servicio.asistencia.mockReset().mockReturnValue(of(REPORTE_ASISTENCIA));
    TestBed.configureTestingModule({
      imports: [ReporteAsistencia],
      providers: [{ provide: ReporteService, useValue: servicio }],
    });
  });

  afterEach(() => vi.useRealTimers());

  describe('al cargar', () => {
    // CP-REP-05: los últimos 30 días, hoy incluido (como el back)
    it('debe consultar los últimos 30 días por defecto', () => {
      // Act
      renderizar();

      // Assert
      expect(porTestId<HTMLInputElement>(html, 'campo-desde')?.value).toBe('2026-11-13');
      expect(porTestId<HTMLInputElement>(html, 'campo-hasta')?.value).toBe(HOY);
      expect(servicio.asistencia).toHaveBeenCalledWith('2026-11-13', HOY);
    });

    it('debe mostrar el estado de carga mientras llega el reporte', () => {
      // Arrange
      servicio.asistencia.mockReturnValue(new Subject());

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-cargando')).toContain('Cargando asistencia');
    });

    it('debe mostrar el total de visitas, el rango y una fila por cliente', () => {
      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'total-visitas')).toBe('5');
      expect(textoDe(html, 'rango-reporte')).toBe('13/11/2026 – 12/12/2026');
      const fila = textoDe(html, 'fila-asistencia-1');
      expect(fila).toContain('Maycol Celi');
      expect(fila).toContain('3');
      expect(fila).toContain('185 min');
      expect(textoDe(html, 'abiertos-1')).toBe('1');
      expect(html.querySelectorAll('tbody tr')).toHaveLength(2);
    });

    it('debe mostrar el estado vacío cuando nadie asistió en el rango', () => {
      // Arrange
      servicio.asistencia.mockReturnValue(of({ ...REPORTE_ASISTENCIA, total_visitas: 0, clientes: [] }));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-vacio')).toContain('No hubo visitas');
    });

    it('debe mostrar el error del servidor cuando falla la consulta', () => {
      // Arrange
      servicio.asistencia.mockReturnValue(throwError(() => new ErrorApi(500, 'Ocurrió un error en el servidor.')));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain('Ocurrió un error en el servidor.');
    });
  });

  describe('al filtrar', () => {
    beforeEach(() => {
      renderizar();
      servicio.asistencia.mockClear();
    });

    it('debe consultar el rango elegido', () => {
      // Arrange
      cambiar('desde', '2026-12-01');
      cambiar('hasta', '2026-12-10');

      // Act
      consultar();

      // Assert
      expect(servicio.asistencia).toHaveBeenCalledWith('2026-12-01', '2026-12-10');
    });

    // CP-REP-06 y CP-REP-08
    it.each([
      ['2026-12-13', HOY, 'La fecha inicial no puede ser posterior a la final'],
      ['2025-12-11', HOY, 'El rango no puede superar 366 días'],
    ])('debe rechazar desde %s hasta %s sin llamar a la API', (desde, hasta, mensaje) => {
      // Arrange
      cambiar('desde', desde);
      cambiar('hasta', hasta);

      // Act
      consultar();

      // Assert
      expect(textoDe(html, 'error-rango')).toBe(mensaje);
      expect(servicio.asistencia).not.toHaveBeenCalled();
    });

    it.each(['desde', 'hasta'])('debe rechazar la fecha %s vacía sin llamar a la API', (campo) => {
      // Arrange
      cambiar(campo, '');

      // Act
      consultar();

      // Assert
      expect(textoDe(html, `error-${campo}`)).toBe('Ingresa una fecha válida');
      expect(servicio.asistencia).not.toHaveBeenCalled();
    });

    it('debe mostrar el 400 del back cuando rechaza el rango', () => {
      // Arrange
      servicio.asistencia.mockReturnValue(throwError(() => new ErrorApi(400, 'El rango no puede superar 366 días')));

      // Act
      consultar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain('El rango no puede superar 366 días');
    });
  });
});
