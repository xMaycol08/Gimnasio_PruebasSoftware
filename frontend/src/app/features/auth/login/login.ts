import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorApi } from '../../../core/http/mensaje-error';
import { correoElectronico } from '../../../shared/validadores/correo.validator';
import { primerError } from '../../../shared/validadores/primer-error';
import { longitudEntre, obligatorio } from '../../../shared/validadores/texto.validator';

// El 401 del login siempre muestra el mismo texto: no revela si el usuario existe (CP-AUTH-03).
const MENSAJES_LOGIN: Record<number, string> = {
  401: 'Credenciales inválidas',
  429: 'Demasiados intentos fallidos. Espera un momento antes de volver a intentarlo.',
};

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Query param `?motivo=` (lo pone el interceptor ante un 401). */
  readonly motivo = input<string>();

  readonly enviando = signal(false);
  readonly enviado = signal(false);
  readonly error = signal<string | null>(null);

  readonly formulario = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [correoElectronico] }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [
        obligatorio('La contraseña es obligatoria'),
        longitudEntre(8, 72, 'La contraseña debe tener entre 8 y 72 caracteres', { recortar: false }),
      ],
    }),
  });

  errorDe(campo: 'email' | 'password'): string | null {
    const control = this.formulario.controls[campo];
    return control.touched || this.enviado() ? primerError(control) : null;
  }

  ingresar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid) {
      return;
    }
    const { email, password } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.auth.login(email, password).subscribe({
      next: () => void this.router.navigateByUrl('/clientes'),
      error: (error: ErrorApi) => {
        this.enviando.set(false);
        this.error.set(MENSAJES_LOGIN[error.estado] ?? error.message);
        this.formulario.controls.password.reset();
      },
    });
  }
}
