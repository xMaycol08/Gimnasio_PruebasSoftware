/**
 * Valores del entorno E2E. El `.env` de la raíz lo carga `playwright.config.ts`;
 * aquí solo se leen y se valida que existan, sin imprimirlos nunca.
 */
export const URL_API = process.env.E2E_API_URL ?? 'http://localhost:3000';

/** Clave de sessionStorage donde el front guarda la sesión (`core/auth/auth.service.ts`). */
export const CLAVE_SESION = 'gimnasio.sesion';

export interface Credenciales {
  email: string;
  password: string;
}

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(`Falta ${nombre} en el .env de la raíz (ver .env.example). No se imprime ningún valor.`);
  }
  return valor;
}

/** Credenciales del administrador semilla (ADMIN_EMAIL y ADMIN_PASSWORD del .env). */
export function credencialesAdmin(): Credenciales {
  return { email: requerida('ADMIN_EMAIL').trim().toLowerCase(), password: requerida('ADMIN_PASSWORD') };
}

/** Cadena de conexión a PostgreSQL de Docker, solo para borrar lo que la API no permite borrar. */
export function urlBaseDatos(): string {
  return requerida('DATABASE_URL');
}
