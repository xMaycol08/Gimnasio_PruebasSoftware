// Confirmación antes de eliminar (sin window.confirm, para que Playwright pueda usarla).
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DialogoConfirmacion } from './dialogo-confirmacion';
import { boton, porTestId, textoDe } from '../../../testing/dom';

describe('DialogoConfirmacion', () => {
  let fixture: ComponentFixture<DialogoConfirmacion>;
  let html: HTMLElement;
  const confirmar = vi.fn();
  const cancelar = vi.fn();

  beforeEach(() => {
    // Arrange común
    confirmar.mockReset();
    cancelar.mockReset();
    fixture = TestBed.createComponent(DialogoConfirmacion);
    fixture.componentRef.setInput('titulo', 'Eliminar cliente');
    fixture.componentRef.setInput('mensaje', '¿Eliminar a Maycol Celi?');
    fixture.componentInstance.confirmar.subscribe(confirmar);
    fixture.componentInstance.cancelar.subscribe(cancelar);
    html = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('debe mostrar título y mensaje como diálogo modal accesible', () => {
    // Arrange
    const dialogo = porTestId(html, 'dialogo-confirmacion');

    // Assert
    expect(dialogo?.getAttribute('role')).toBe('alertdialog');
    expect(dialogo?.getAttribute('aria-modal')).toBe('true');
    expect(textoDe(html, 'dialogo-titulo')).toBe('Eliminar cliente');
    expect(textoDe(html, 'dialogo-mensaje')).toBe('¿Eliminar a Maycol Celi?');
  });

  it('debe poner el foco en Cancelar cuando se abre', () => {
    // Assert
    expect(document.activeElement).toBe(porTestId(html, 'boton-cancelar'));
  });

  it('debe emitir confirmar cuando se pulsa Eliminar', () => {
    // Act
    boton(html, 'Eliminar').click();

    // Assert
    expect(confirmar).toHaveBeenCalledOnce();
    expect(cancelar).not.toHaveBeenCalled();
  });

  it('debe emitir cancelar cuando se pulsa Cancelar', () => {
    // Act
    boton(html, 'Cancelar').click();

    // Assert
    expect(cancelar).toHaveBeenCalledOnce();
  });

  it('debe emitir cancelar cuando se pulsa Escape', () => {
    // Act
    porTestId(html, 'dialogo-confirmacion')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    // Assert
    expect(cancelar).toHaveBeenCalledOnce();
  });

  it('debe deshabilitar los botones y mostrar Eliminando… cuando está ocupado', () => {
    // Act
    fixture.componentRef.setInput('ocupado', true);
    fixture.detectChanges();

    // Assert
    expect(porTestId<HTMLButtonElement>(html, 'boton-confirmar')?.disabled).toBe(true);
    expect(porTestId<HTMLButtonElement>(html, 'boton-cancelar')?.disabled).toBe(true);
    expect(textoDe(html, 'boton-confirmar')).toBe('Eliminando…');
  });
  // Fase 4: anular un pago usa el mismo diálogo con otro texto.
  it('debe usar el texto de acción indicado cuando se personaliza', () => {
    // Act
    fixture.componentRef.setInput('textoConfirmar', 'Anular');
    fixture.componentRef.setInput('textoOcupado', 'Anulando…');
    fixture.detectChanges();
    boton(html, 'Anular').click();

    // Assert
    expect(confirmar).toHaveBeenCalledOnce();
  });

  it('debe mostrar el texto de ocupado personalizado mientras se procesa', () => {
    // Act
    fixture.componentRef.setInput('textoOcupado', 'Anulando…');
    fixture.componentRef.setInput('ocupado', true);
    fixture.detectChanges();

    // Assert
    expect(textoDe(html, 'boton-confirmar')).toBe('Anulando…');
  });
});
