import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Rutas privadas: sin sesión vigente redirige a /login. */
export const authGuard: CanActivateFn = () =>
  inject(AuthService).token() ? true : inject(Router).createUrlTree(['/login']);

/** Pantalla de login: con sesión vigente no tiene sentido mostrarla. */
export const invitadoGuard: CanActivateFn = () =>
  inject(AuthService).token() ? inject(Router).createUrlTree(['/clientes']) : true;
