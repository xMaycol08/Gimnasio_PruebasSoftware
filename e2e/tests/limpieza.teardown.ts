/**
 * Proyecto «limpieza» (teardown de «preparacion», corre al final de todo).
 * Verifica que la limpieza de cada prueba dejó la base sin datos E2E y barre lo que haya quedado.
 */
import { test as teardown, expect } from '@playwright/test';
import { urlBaseDatos } from '../helpers/entorno';
import { barrerDatosE2E, contarDatosE2E, totalConteo } from '../helpers/limpieza';

teardown('la base queda sin datos creados por las pruebas', async () => {
  const quedaron = await barrerDatosE2E(urlBaseDatos());
  const despues = await contarDatosE2E(urlBaseDatos());

  teardown.info().annotations.push({
    type: 'conteo E2E',
    description: `antes del barrido: ${JSON.stringify(quedaron)} · después: ${JSON.stringify(despues)}`,
  });

  expect(quedaron, 'registros E2E que la limpieza por prueba no borró').toEqual({
    clientes: 0,
    membresias: 0,
    pagos: 0,
    accesos: 0,
  });
  expect(totalConteo(despues)).toBe(0);
});
