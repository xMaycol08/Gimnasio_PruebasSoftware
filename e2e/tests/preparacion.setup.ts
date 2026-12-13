/**
 * Proyecto «preparacion» (corre antes de chromium y firefox).
 * Comprueba que el entorno está listo y barre datos E2E de corridas interrumpidas.
 */
import { test as setup, expect } from '@playwright/test';
import { obtenerToken } from '../helpers/api';
import { URL_API, urlBaseDatos } from '../helpers/entorno';
import { barrerDatosE2E, totalConteo } from '../helpers/limpieza';

setup('el entorno E2E está listo (API, base de datos, admin y front)', async ({ request, page }) => {
  const salud = await request.get(`${URL_API}/health/db`);
  expect(salud.status(), 'GET /health/db: PostgreSQL de Docker conectado').toBe(200);

  // Si el login falla, falta `npm run seed:admin` o el .env no coincide con la base.
  await obtenerToken(request);

  const restos = await barrerDatosE2E(urlBaseDatos());
  if (totalConteo(restos) > 0) {
    setup.info().annotations.push({
      type: 'limpieza previa',
      description: `Se borraron datos E2E de una corrida anterior: ${JSON.stringify(restos)}`,
    });
  }

  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
});
