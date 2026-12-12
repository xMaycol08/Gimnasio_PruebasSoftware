import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

const RUTA_LOGIN = `${environment.apiUrl}/auth/login`;

/**
 * Agrega `Authorization: Bearer` solo a las peticiones hacia la API. Si la API responde 401
 * (token vencido o manipulado) cierra la sesión y lleva al login. El 401 del propio login
 * (credenciales inválidas) lo maneja la pantalla de login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const haciaApi = req.url.startsWith(environment.apiUrl);
  const token = haciaApi ? auth.token() : null;
  const peticion = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(peticion).pipe(
    catchError((error: unknown) => {
      const sesionInvalida =
        haciaApi && req.url !== RUTA_LOGIN && error instanceof HttpErrorResponse && error.status === 401;
      if (sesionInvalida) {
        auth.cerrarSesion();
        void router.navigate(['/login'], { queryParams: { motivo: 'sesion-expirada' } });
      }
      return throwError(() => error);
    }),
  );
};
