/**
 * Sesión del administrador desde la interfaz (como en el laboratorio 4).
 * Las credenciales salen del .env; nunca se escriben en los archivos de prueba.
 */
import { expect, type Page } from '@playwright/test';
import { CLAVE_SESION, credencialesAdmin, type Credenciales } from './entorno';

/** Escribe las credenciales en el formulario de login y pulsa «Ingresar» (sin esperar el resultado). */
export async function enviarLogin(page: Page, credenciales: Credenciales): Promise<void> {
  await page.goto('/login');
  await page.getByTestId('campo-email').fill(credenciales.email);
  await page.getByTestId('campo-password').fill(credenciales.password);
  await page.getByTestId('boton-ingresar').click();
}

/** Login correcto con el administrador semilla: termina en /clientes con su correo en la cabecera. */
export async function login(page: Page): Promise<void> {
  const credenciales = credencialesAdmin();
  await enviarLogin(page, credenciales);
  await expect(page).toHaveURL(/\/clientes$/);
  await expect(page.getByTestId('usuario-actual')).toHaveText(credenciales.email);
}

/** Cierra sesión desde la cabecera y comprueba que vuelve al login. */
export async function cerrarSesion(page: Page): Promise<void> {
  await page.getByTestId('boton-cerrar-sesion').click();
  await expect(page).toHaveURL(/\/login$/);
}

/** Sesión guardada por el front en sessionStorage (o null). */
export function leerSesion(page: Page): Promise<string | null> {
  return page.evaluate((clave) => sessionStorage.getItem(clave), CLAVE_SESION);
}
