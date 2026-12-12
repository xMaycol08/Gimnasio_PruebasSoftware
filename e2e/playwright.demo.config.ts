/**
 * Demostración en vivo para la exposición: el flujo FE-01 completo en Chromium visible y en cámara lenta.
 *   npm run e2e:demo
 * Usa el mismo entorno (webServer) que la configuración principal y graba video del recorrido.
 */
import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

const PAUSA_MS = Number(process.env.E2E_SLOWMO ?? 700);

export default defineConfig({
  ...base,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  reporter: [['list'], ['html', { outputFolder: './playwright-report-demo', open: 'never' }]],
  outputDir: './test-results-demo',
  projects: [
    { name: 'preparacion', testMatch: /preparacion\.setup\.ts/, teardown: 'limpieza' },
    { name: 'limpieza', testMatch: /limpieza\.teardown\.ts/ },
    {
      name: 'demo',
      testMatch: /02-flujo-completo\.spec\.ts/,
      dependencies: ['preparacion'],
      use: {
        ...devices['Desktop Chrome'],
        headless: false,
        viewport: { width: 1366, height: 800 },
        video: 'on',
        launchOptions: { slowMo: PAUSA_MS },
      },
    },
  ],
});
