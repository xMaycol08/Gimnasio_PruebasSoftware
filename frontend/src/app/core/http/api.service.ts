import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { aErrorApi } from './mensaje-error';

/**
 * Cliente HTTP tipado de la API. Antepone `environment.apiUrl` y convierte cualquier error
 * en un `ErrorApi` con el mensaje en español, para que las pantallas lo muestren tal cual.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  get<T>(ruta: string): Observable<T> {
    return this.http.get<T>(this.url(ruta)).pipe(catchError(traducir));
  }

  post<T>(ruta: string, cuerpo: unknown): Observable<T> {
    return this.http.post<T>(this.url(ruta), cuerpo).pipe(catchError(traducir));
  }

  put<T>(ruta: string, cuerpo: unknown): Observable<T> {
    return this.http.put<T>(this.url(ruta), cuerpo).pipe(catchError(traducir));
  }

  delete(ruta: string): Observable<void> {
    return this.http.delete<void>(this.url(ruta)).pipe(catchError(traducir));
  }

  private url(ruta: string): string {
    return `${this.base}${ruta}`;
  }
}

function traducir(error: unknown): Observable<never> {
  return throwError(() => aErrorApi(error));
}
