import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { ApiService } from '../http/api.service';

export const CLAVE_SESION = 'gimnasio.sesion';
/** El back firma el JWT por 1 h (JWT_EXPIRES_IN); se usa si la respuesta no trae expiresIn. */
const DURACION_POR_DEFECTO_S = 3600;

interface Sesion {
  token: string;
  email: string;
  /** Instante (ms desde epoch) en que el token deja de servir. */
  expiraEn: number;
}

interface RespuestaLogin {
  token: string;
  expiresIn?: number;
}

/**
 * Sesión del administrador. El token vive en sessionStorage (se borra al cerrar la pestaña;
 * no hay cookies, así que no hace falta CSRF) y caduca a la hora.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly sesion = signal<Sesion | null>(leerSesion());

  readonly autenticado = computed(() => this.sesion() !== null);
  readonly usuario = computed(() => this.sesion()?.email ?? null);

  login(email: string, password: string): Observable<void> {
    const correo = email.trim().toLowerCase();
    return this.api.post<RespuestaLogin>('/auth/login', { email: correo, password }).pipe(
      tap(({ token, expiresIn }) => {
        const duracion = expiresIn ?? DURACION_POR_DEFECTO_S;
        this.guardar({ token, email: correo, expiraEn: Date.now() + duracion * 1000 });
      }),
      map(() => undefined),
    );
  }

  cerrarSesion(): void {
    sessionStorage.removeItem(CLAVE_SESION);
    this.sesion.set(null);
  }

  /** Token vigente o null; si ya expiró, cierra la sesión. */
  token(): string | null {
    const sesion = this.sesion();
    if (sesion && Date.now() >= sesion.expiraEn) {
      this.cerrarSesion();
      return null;
    }
    return sesion?.token ?? null;
  }

  private guardar(sesion: Sesion): void {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    this.sesion.set(sesion);
  }
}

function leerSesion(): Sesion | null {
  const sesion = leerJson(sessionStorage.getItem(CLAVE_SESION));
  if (esSesion(sesion) && Date.now() < sesion.expiraEn) {
    return sesion;
  }
  sessionStorage.removeItem(CLAVE_SESION);
  return null;
}

/** JSON guardado, o null si falta o está corrupto. */
function leerJson(texto: string | null): unknown {
  try {
    return JSON.parse(texto ?? 'null');
  } catch {
    return null;
  }
}

function esSesion(valor: unknown): valor is Sesion {
  const s = valor as Partial<Sesion> | null;
  return (
    typeof s === 'object' &&
    s !== null &&
    typeof s.token === 'string' &&
    typeof s.email === 'string' &&
    typeof s.expiraEn === 'number'
  );
}
