import { TestBed } from '@angular/core/testing';
import { NotificacionService } from './notificacion.service';

describe('NotificacionService', () => {
  let servicio: NotificacionService;

  beforeEach(() => {
    // Arrange común
    vi.useFakeTimers();
    servicio = TestBed.inject(NotificacionService);
  });

  afterEach(() => vi.useRealTimers());

  it('debe publicar el mensaje de éxito cuando se notifica', () => {
    // Act
    servicio.exito('Cliente creado correctamente');

    // Assert
    expect(servicio.mensaje()).toBe('Cliente creado correctamente');
  });

  it('debe ocultar el mensaje cuando pasan 5 segundos', () => {
    // Arrange
    servicio.exito('Guardado');

    // Act
    vi.advanceTimersByTime(5000);

    // Assert
    expect(servicio.mensaje()).toBeNull();
  });

  it('debe reiniciar el tiempo cuando llega otro mensaje', () => {
    // Arrange
    servicio.exito('Primero');
    vi.advanceTimersByTime(4000);

    // Act
    servicio.exito('Segundo');
    vi.advanceTimersByTime(4000);

    // Assert
    expect(servicio.mensaje()).toBe('Segundo');
  });

  it('debe ocultar el mensaje de inmediato cuando se cierra', () => {
    // Arrange
    servicio.exito('Guardado');

    // Act
    servicio.cerrar();

    // Assert
    expect(servicio.mensaje()).toBeNull();
  });
});
