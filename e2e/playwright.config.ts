/**
 * Fase 5 (F5): pruebas E2E con Playwright en Chromium y Firefox.
 *
 * Levanta (o reutiliza si ya están arriba) todo el entorno:
 *   1. PostgreSQL de Docker (`docker compose up -d --wait postgres`, solo el servicio de este proyecto).
 *   2. Semilla idempotente del administrador (`scripts/seed-admin.js`).
 *   3. API en http://localhost:3000 con RATE_LIMIT_ENABLED=false (el 429 ya lo prueban Jest y Postman).
 *   4. Front Angular en http://localhost:4200 (`ng serve`).
 *
 * Las credenciales del admin y la cadena de conexión se leen del `.env` de la raíz (nunca se escriben aquí).
 */
import path from 'node:path';
import dotenv from 'dotenv';
import { defineConfig, devices } from '@playwright/test';

const RAIZ = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(RAIZ, '.env'), quiet: true });

const URL_FRONT = 'http://localhost:4200';
const URL_API = 'http://localhost:3000';
const EN_CI = Boolean(process.env.CI);
// Fase 7 (CI de GitHub): el job e2e levanta Postgres (service container), la API y el front en pasos
// propios y pide reutilizarlos con E2E_REUSAR_SERVIDORES=true. Sin esa variable, en CI Playwright
// los levanta él mismo (y en local los reutiliza si ya están arriba).
const REUSAR_SERVIDORES = !EN_CI || process.env.E2E_REUSAR_SERVIDORES === 'true';

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: EN_CI,
  // Un reintento para que exista la traza «on-first-retry»; la meta es 0 pruebas flaky en el reporte.
  retries: 1,
  // 4 workers: con 6 (la mitad de los núcleos) Firefox llegó a cerrarse solo por falta de recursos
  // (ng serve, API, Postgres y dos navegadores a la vez). Se puede cambiar con E2E_WORKERS.
  workers: Number(process.env.E2E_WORKERS ?? (EN_CI ? 2 : 4)),
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { outputFolder: './playwright-report', open: 'never' }]],

  use: {
    baseURL: URL_FRONT,
    locale: 'es-EC',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },

  projects: [
    // Verifica el entorno y barre datos E2E que hayan quedado de una corrida interrumpida.
    { name: 'preparacion', testMatch: /preparacion\.setup\.ts/, teardown: 'limpieza' },
    // Al final: cuenta los datos E2E que quedaron (deben ser 0) y los borra.
    { name: 'limpieza', testMatch: /limpieza\.teardown\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['preparacion'],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      dependencies: ['preparacion'],
    },
  ],

  webServer: [
    {
      name: 'API',
      command: 'docker compose up -d --wait postgres && node scripts/seed-admin.js && node src/server.js',
      cwd: RAIZ,
      url: `${URL_API}/health/db`,
      env: { RATE_LIMIT_ENABLED: 'false' },
      reuseExistingServer: REUSAR_SERVIDORES,
      timeout: 120_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      name: 'Front',
      command: 'npx ng serve --port 4200',
      cwd: path.join(RAIZ, 'frontend'),
      // El .env de la raíz define PORT=3000 para la API; ng serve no debe heredarlo.
      env: { PORT: '4200' },
      url: URL_FRONT,
      reuseExistingServer: REUSAR_SERVIDORES,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
  ],
});
