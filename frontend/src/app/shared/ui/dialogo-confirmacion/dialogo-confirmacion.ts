import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

/** Diálogo modal para confirmar acciones destructivas. El foco empieza en Cancelar. */
@Component({
  selector: 'app-dialogo-confirmacion',
  templateUrl: './dialogo-confirmacion.html',
  styleUrl: './dialogo-confirmacion.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogoConfirmacion implements AfterViewInit {
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly ocupado = input(false);
  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  private readonly botonCancelar = viewChild.required<ElementRef<HTMLButtonElement>>('cancelarRef');

  ngAfterViewInit(): void {
    this.botonCancelar().nativeElement.focus();
  }
}
