// CP-REP-01/02 (por vencer y días inválidos), CP-REP-03/04 (morosos con motivo y fecha inválida)
// y CP-REP-08 (pantalla: filtros, tablas, estado vacío y validación sin llamar a la API).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { ReporteVencimientos } from './reporte-vencimientos';
import { ReporteService } from '../reporte.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { HOY, REPORTE_MOROSOS, REPORTE_POR_VENCER } from '../../../testing/datos';
import { escribir, porTestId, textoDe } from '../../../testing/dom';

const MENSAJE_DIAS = 'Los días deben ser un número entero entre 1 y 365';

describe('ReporteVencimientos', () => {
  let fixture: ComponentFixture<ReporteVencimientos>;
  let html: HTMLElement;
  const servicio = { porVencer: vi.fn(), morosos: vi.fn() };

  function renderizar(): void {
    fixture = TestBed.createComponent(ReporteVencimientos);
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
    servicio.porVencer.mockReset().mockReturnValue(of(REPORTE_POR_VENCER));
    servicio.morosos.mockReset().mockReturnValue(of(REPORTE_MOROSOS));
    TestBed.configureTestingModule({
      imports: [ReporteVencimientos],
      providers: [{ provide: ReporteService, useValue: servicio }],
    });
  });

  afterEach(() => vi.useRealTimers());

  describe('al cargar', () => {
    // CP-REP-01
    it('debe consultar con 7 días y la fecha de hoy por defecto', () => {
      // Act
      renderizar();

      // Assert
      expect(porTestId<HTMLInputElement>(html, 'campo-dias')?.value).toBe('7');
      expect(porTestId<HTMLInputElement>(html, 'campo-fecha')?.value).toBe(HOY);
      expect(servicio.porVencer).toHaveBeenCalledWith(7, HOY);
      expect(servicio.morosos).toHaveBeenCalledWith(HOY);
    });

    it('debe mostrar el estado de carga mientras llegan los reportes', () => {
      // Arrange
      servicio.porVencer.mockReturnValue(new Subject());

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-cargando')).toContain('Cargando reportes');
    });

    // CP-REP-01
    it('debe listar a los clientes por vencer con los días restantes', () => {
      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'total-por-vencer')).toBe('2');
      expect(textoDe(html, 'fila-por-vencer-2')).toContain('Rubén Bustos');
      expect(textoDe(html, 'fila-por-vencer-2')).toContain('12/12/2026');
      expect(textoDe(html, 'restantes-2')).toBe('Vence hoy');
      expect(textoDe(html, 'restantes-1')).toBe('1 día');
    });

    it('debe usar el plural cuando faltan varios días', () => {
      // Arrange
      const cliente = { ...REPORTE_POR_VENCER.clientes[1], dias_restantes: 5 };
      servicio.porVencer.mockReturnValue(of({ ...REPORTE_POR_VENCER, total: 1, clientes: [cliente] }));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'restantes-1')).toBe('5 días');
    });

    // CP-REP-03
    it('debe listar a los morosos con su motivo y último vencimiento', () => {
      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'total-morosos')).toBe('2');
      expect(textoDe(html, 'motivo-3')).toBe('Membresía vencida');
      expect(porTestId(html, 'motivo-3')?.classList).toContain('etiqueta-vencido');
      expect(textoDe(html, 'fila-moroso-3')).toContain('12/11/2026');
      expect(textoDe(html, 'motivo-4')).toBe('Pago pendiente');
      expect(porTestId(html, 'motivo-4')?.classList).toContain('etiqueta-pendiente');
      expect(textoDe(html, 'fila-moroso-4')).toContain('—');
    });

    it('debe mostrar los estados vacíos cuando no hay clientes en ningún reporte', () => {
      // Arrange
      servicio.porVencer.mockReturnValue(of({ ...REPORTE_POR_VENCER, total: 0, clientes: [] }));
      servicio.morosos.mockReturnValue(of({ ...REPORTE_MOROSOS, total: 0, clientes: [] }));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'estado-vacio-por-vencer')).toContain('Nadie vence en los próximos 7 días');
      expect(textoDe(html, 'estado-vacio-morosos')).toContain('No hay clientes morosos');
    });

    it('debe mostrar el error del servidor cuando falla la consulta', () => {
      // Arrange
      servicio.morosos.mockReturnValue(throwError(() => new ErrorApi(0, 'No se pudo conectar con el servidor.')));

      // Act
      renderizar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain('No se pudo conectar con el servidor.');
      expect(porTestId(html, 'tabla-por-vencer')).toBeNull();
    });
  });

  describe('al filtrar', () => {
    beforeEach(() => {
      renderizar();
      servicio.porVencer.mockClear();
      servicio.morosos.mockClear();
    });

    it('debe volver a consultar con los días y la fecha elegidos', () => {
      // Arrange
      cambiar('dias', '30');
      cambiar('fecha', '2026-12-20');

      // Act
      consultar();

      // Assert
      expect(servicio.porVencer).toHaveBeenCalledWith(30, '2026-12-20');
      expect(servicio.morosos).toHaveBeenCalledWith('2026-12-20');
    });

    // CP-REP-02 y CP-REP-08: la validación se muestra sin llamar a la API
    it.each(['0', '366', '1.5', ''])('debe rechazar los días %j sin llamar a la API', (dias) => {
      // Arrange
      cambiar('dias', dias);

      // Act
      consultar();

      // Assert
      expect(textoDe(html, 'error-dias')).toBe(MENSAJE_DIAS);
      expect(servicio.porVencer).not.toHaveBeenCalled();
    });

    // CP-REP-04
    it('debe rechazar una fecha vacía sin llamar a la API', () => {
      // Arrange
      cambiar('fecha', '');

      // Act
      consultar();

      // Assert
      expect(textoDe(html, 'error-fecha')).toBe('Ingresa una fecha válida');
      expect(servicio.morosos).not.toHaveBeenCalled();
    });

    it('debe mostrar el 400 del back cuando rechaza los filtros', () => {
      // Arrange
      servicio.porVencer.mockReturnValue(
        throwError(() => new ErrorApi(400, 'dias debe ser un entero entre 1 y 365')),
      );

      // Act
      consultar();

      // Assert
      expect(textoDe(html, 'mensaje-error')).toContain('dias debe ser un entero entre 1 y 365');
    });
  });
});
