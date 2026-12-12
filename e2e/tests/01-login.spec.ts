/**
 * Autenticación de principio a fin.
 * Flujo: FE-01 paso 1 y 8 (login y cierre de sesión) y FE-04 pasos 1 y 6 (errores de sesión).
 * Casos: CP-AUTH-15 (401 → login), CP-AUTH-16 (guard), CP-AUTH-17 (login y logout), CP-AUTH-18 (credenciales malas).
 * Requisito: RF-AUTH-03.
 */
import { test, expect } from '../helpers/fixtures';
import { CLAVE_SESION, credencialesAdmin } from '../helpers/entorno';
import { cerrarSesion, enviarLogin, leerSesion, login } from '../helpers/sesion';

test.describe('Login y sesión del administrador', () => {
  test('CP-AUTH-17 VÁLIDO: entra con las credenciales del admin y al cerrar sesión no puede volver con «atrás»', async ({
    page,
  }) => {
    await login(page);
    expect(await leerSesion(page), 'la sesión queda en sessionStorage').not.toBeNull();

    await page.getByTestId('nav-pagos').click();
    await expect(page).toHaveURL(/\/pagos$/);

    await cerrarSesion(page);
    expect(await leerSesion(page), 'cerrar sesión borra el token').toBeNull();

    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('boton-ingresar')).toBeVisible();
  });

  test('CP-AUTH-18 ERRÓNEO: contraseña incorrecta muestra «Credenciales inválidas» y no guarda token', async ({
    page,
  }) => {
    const { email } = credencialesAdmin();
    await enviarLogin(page, { email, password: 'clave-incorrecta-e2e' });

    await expect(page.getByTestId('mensaje-error')).toHaveText('Credenciales inválidas');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('campo-password')).toHaveValue('');
    expect(await leerSesion(page)).toBeNull();
    expect(await page.evaluate(() => localStorage.length), 'nada en localStorage').toBe(0);
  });

  test('CP-AUTH-18 ERRÓNEO: usuario inexistente recibe el mismo mensaje (no revela si existe)', async ({ page }) => {
    await enviarLogin(page, { email: 'nadie.e2e@ejemplo.com', password: 'clave-incorrecta-e2e' });

    await expect(page.getByTestId('mensaje-error')).toHaveText('Credenciales inválidas');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('CP-AUTH-11 ERRÓNEO: con correo mal formado y contraseña corta el botón queda deshabilitado', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByTestId('campo-email').fill('admin-sin-arroba');
    await page.getByTestId('campo-password').fill('corta');
    await page.getByTestId('campo-password').blur();

    await expect(page.getByTestId('error-email')).toHaveText('El correo electrónico no es válido');
    await expect(page.getByTestId('error-password')).toHaveText('La contraseña debe tener entre 8 y 72 caracteres');
    await expect(page.getByTestId('boton-ingresar')).toBeDisabled();
  });

  for (const ruta of ['/clientes', '/membresias', '/pagos/nuevo', '/accesos', '/reportes/asistencia']) {
    test(`CP-AUTH-16 ERRÓNEO: ${ruta} sin sesión redirige a /login`, async ({ page }) => {
      await page.goto(ruta);

      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByTestId('formulario-login')).toBeVisible();
    });
  }

  test('CP-AUTH-16 VÁLIDO: con sesión, /login lleva directo al panel', async ({ page }) => {
    await login(page);

    await page.goto('/login');

    await expect(page).toHaveURL(/\/clientes$/);
  });

  test('CP-AUTH-15 ERRÓNEO: un token manipulado hace que la API responda 401 y vuelve al login con aviso', async ({
    page,
  }) => {
    await login(page);
    await page.evaluate((clave) => {
      const sesion = JSON.parse(sessionStorage.getItem(clave) ?? '{}');
      sessionStorage.setItem(clave, JSON.stringify({ ...sesion, token: `${sesion.token}manipulado` }));
    }, CLAVE_SESION);

    await page.reload();

    await expect(page).toHaveURL(/\/login\?motivo=sesion-expirada$/);
    await expect(page.getByTestId('mensaje-sesion')).toHaveText('Tu sesión expiró. Vuelve a iniciar sesión.');
    expect(await leerSesion(page)).toBeNull();
  });

  test('CP-AUTH-15 ERRÓNEO: una sesión vencida se descarta al recargar y pide login de nuevo', async ({ page }) => {
    await login(page);
    await page.evaluate((clave) => {
      const sesion = JSON.parse(sessionStorage.getItem(clave) ?? '{}');
      sessionStorage.setItem(clave, JSON.stringify({ ...sesion, expiraEn: Date.now() - 1000 }));
    }, CLAVE_SESION);

    await page.reload();

    await expect(page).toHaveURL(/\/login$/);
    expect(await leerSesion(page)).toBeNull();
  });
});
