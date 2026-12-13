/**
 * Cuenta y borra los datos que dejaron las pruebas E2E (correos `e2e.*@ejemplo.com` y membresías `e2e *`).
 *   npm run e2e:limpiar             → cuenta, borra y vuelve a contar
 *   npm run e2e:limpiar -- --contar → solo cuenta (no borra)
 * Lee DATABASE_URL del .env de la raíz (no la imprime). Requiere Node 22.6+ (TypeScript nativo).
 */
import path from 'node:path';
import dotenv from 'dotenv';
import { barrerDatosE2E, contarDatosE2E } from '../helpers/limpieza.ts';

dotenv.config({ path: path.resolve(process.cwd(), '.env'), quiet: true });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Falta DATABASE_URL en el .env de la raíz.');
  process.exit(1);
}

if (process.argv.includes('--contar')) {
  console.log('Datos E2E en la base:', await contarDatosE2E(url));
} else {
  console.log('Datos E2E antes de limpiar:', await barrerDatosE2E(url));
  console.log('Datos E2E después de limpiar:', await contarDatosE2E(url));
}
