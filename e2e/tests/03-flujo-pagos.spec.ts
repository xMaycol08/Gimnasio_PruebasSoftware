/**
 * FE-02: renovación y anulación de pagos.
 * Pago pendiente sin acceso → marcar pagado → entrada y salida; renovación anticipada encadenada;
 * anulación con diálogo; un pago anulado no se reactiva.
 * Casos: CP-PAG-02, CP-PAG-03, CP-PAG-07, CP-PAG-12, CP-PAG-13, CP-ACC-01, CP-ACC-02, CP-ACC-07.
 * Requisitos: RF-PAG-01, RF-PAG-02, RF-PAG-03, RF-ACC-01.
 *
 * Setup por la API (cliente, membresía y pagos previos); lo que se prueba, por la interfaz.
 */
import { test, expect, elegirOpcion, irA, mensajeError, mensajeExito } from '../helpers/fixtures';
import { aPantalla, fechaISO } from '../helpers/datos';
import { login } from '../helpers/sesion';

test.describe('FE-02 Pagos: renovación y anulación', () => {
  test('CP-PAG-02 / CP-PAG-12: un pago PENDIENTE no da acceso; al marcarlo pagado el cliente entra y sale', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Rubén Bustos');
    const membresia = await escenario.membresia();
    await login(page);

    await test.step('Registrar el pago como Pendiente', async () => {
      await irA(page, 'pagos');
      await page.getByTestId('boton-nuevo-pago').click();
      await elegirOpcion(page.getByTestId('campo-id_cliente'), cliente.cedula);
      await elegirOpcion(page.getByTestId('campo-id_membresia'), membresia.nombre);
      await page.getByTestId('campo-estado').selectOption('PENDIENTE');
      await expect(page.getByTestId('aviso-pendiente')).toContainText('Un pago pendiente no da acceso al gimnasio');
      await page.getByTestId('boton-guardar').click();
      await expect(mensajeExito(page)).toContainText('Pago registrado');
    });

    const [pago] = await escenario.api.pagosDe(cliente.id_cliente);
    await expect(page.getByTestId(`estado-pago-${pago.id_pago}`)).toHaveText('Pendiente');

    await test.step('ERRÓNEO: la entrada se rechaza con 422 y ofrece registrar el pago', async () => {
      await irA(page, 'accesos');
      await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));
      await page.getByTestId('boton-entrada').click();
      await expect(page.getByTestId('titulo-rechazo')).toHaveText('Acceso denegado');
      await expect(mensajeError(page)).toContainText('Membresía vencida o inexistente');
      await expect(page.getByTestId('enlace-registrar-pago')).toBeVisible();
    });

    await test.step('Marcar pagado desde la lista', async () => {
      await irA(page, 'pagos');
      await page.getByTestId(`boton-pagar-${pago.id_pago}`).click();
      await expect(mensajeExito(page)).toContainText('Pago marcado como pagado');
      await expect(page.getByTestId(`estado-pago-${pago.id_pago}`)).toHaveText('Pagado');
      await expect(page.getByTestId(`boton-pagar-${pago.id_pago}`)).toHaveCount(0);
    });

    await test.step('VÁLIDO: ahora la entrada y la salida se registran', async () => {
      await irA(page, 'accesos');
      await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));
      await page.getByTestId('boton-entrada').click();
      await expect(mensajeExito(page)).toContainText(`Entrada registrada: ${cliente.nombre}`);
      await page.getByTestId('boton-salida').click();
      await expect(mensajeExito(page)).toHaveText(new RegExp(`Salida registrada: ${cliente.nombre} · \\d+ min`));
      await expect(page.getByTestId(`fila-dentro-${cliente.id_cliente}`)).toHaveCount(0);
    });
  });

  test('CP-PAG-03 VÁLIDO: «Renovar» con la membresía vigente encadena el vencimiento (hoy + 60)', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Andres Espinosa');
    const membresia = await escenario.membresia();
    const actual = await escenario.pago(cliente, membresia);
    await login(page);

    await irA(page, 'pagos');
    await page.getByTestId(`boton-renovar-${actual.id_pago}`).click();

    await expect(page.getByTestId('titulo-formulario')).toHaveText('Renovar membresía');
    await expect(page.getByTestId('campo-id_cliente').locator('option:checked')).toContainText(cliente.cedula);
    await expect(page.getByTestId('campo-id_membresia').locator('option:checked')).toContainText(membresia.nombre);
    // Mañana: con la misma fecha sería un pago duplicado (siguiente prueba).
    await page.getByTestId('campo-fecha_pago').fill(fechaISO(1));
    await expect(page.getByTestId('aviso-renovacion')).toContainText(
      `la membresía sigue vigente hasta el ${aPantalla(fechaISO(30))}`,
    );
    await expect(page.getByTestId('resumen-vencimiento')).toHaveText(aPantalla(fechaISO(60)));
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeExito(page)).toHaveText(new RegExp(`Pago registrado\\. Vence el ${aPantalla(fechaISO(60))}`));
    const pagos = await escenario.api.pagosDe(cliente.id_cliente);
    expect(pagos.map((p) => p.fecha_vencimiento).sort()).toEqual([fechaISO(30), fechaISO(60)]);
  });

  test('CP-PAG-07 ERRÓNEO: renovar con la misma fecha es un pago duplicado (409) y conserva lo escrito', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Andres Espinosa');
    const membresia = await escenario.membresia();
    const actual = await escenario.pago(cliente, membresia);
    await login(page);

    await irA(page, 'pagos');
    await page.getByTestId(`boton-renovar-${actual.id_pago}`).click();
    await expect(page.getByTestId('campo-fecha_pago')).toHaveValue(fechaISO(0));
    await expect(page.getByTestId('campo-monto')).toHaveValue('30');
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeError(page)).toHaveText('Ya existe un pago de esa membresía para ese cliente en esa fecha');
    await expect(page).toHaveURL(/\/pagos\/nuevo/);
    await expect(page.getByTestId('campo-monto')).toHaveValue('30');
    expect(await escenario.api.pagosDe(cliente.id_cliente)).toHaveLength(1);
  });

  test('CP-PAG-12 VÁLIDO: anular con el diálogo deja el pago «Anulado», sin acciones y sin acceso', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Danny Tiupul');
    const membresia = await escenario.membresia();
    const pago = await escenario.pago(cliente, membresia);
    await login(page);

    await irA(page, 'pagos');
    await page.getByTestId(`boton-anular-${pago.id_pago}`).click();
    const dialogo = page.getByRole('alertdialog');
    await expect(dialogo.getByTestId('dialogo-titulo')).toHaveText('Anular pago');
    await expect(dialogo.getByTestId('dialogo-mensaje')).toContainText(`¿Anular el pago de «${cliente.nombre}»`);

    await test.step('Cancelar no cambia nada', async () => {
      await dialogo.getByTestId('boton-cancelar').click();
      await expect(dialogo).toHaveCount(0);
      await expect(page.getByTestId(`estado-pago-${pago.id_pago}`)).toHaveText('Pagado');
    });

    await test.step('Confirmar anula el pago', async () => {
      await page.getByTestId(`boton-anular-${pago.id_pago}`).click();
      await page.getByRole('alertdialog').getByTestId('boton-confirmar').click();
      await expect(mensajeExito(page)).toContainText('Pago anulado correctamente');
      await expect(page.getByTestId(`estado-pago-${pago.id_pago}`)).toHaveText('Anulado');
      const fila = page.getByTestId(`fila-pago-${pago.id_pago}`);
      await expect(fila.getByRole('button')).toHaveCount(0);
      await expect(fila.getByRole('link')).toHaveCount(0);
    });

    await test.step('ERRÓNEO: con el pago anulado la entrada se rechaza (422)', async () => {
      await irA(page, 'accesos');
      await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));
      await page.getByTestId('boton-entrada').click();
      await expect(page.getByTestId('titulo-rechazo')).toHaveText('Acceso denegado');
      await expect(mensajeError(page)).toContainText('Membresía vencida o inexistente');
    });
  });

  test('CP-PAG-13 ERRÓNEO: un pago anulado mientras la lista estaba abierta no se puede marcar pagado (422)', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Maycol Celi');
    const membresia = await escenario.membresia();
    const pago = await escenario.pago(cliente, membresia, { estado: 'PENDIENTE' });
    await login(page);

    await irA(page, 'pagos');
    await expect(page.getByTestId(`boton-pagar-${pago.id_pago}`)).toBeVisible();
    // Otro usuario (la API) lo anula; la pantalla todavía ofrece «Marcar pagado».
    await escenario.api.cambiarEstadoPago(pago.id_pago, 'ANULADO');
    await page.getByTestId(`boton-pagar-${pago.id_pago}`).click();

    await expect(mensajeError(page)).toContainText('No se puede cambiar un pago de ANULADO a PAGADO');
    const [enBase] = await escenario.api.pagosDe(cliente.id_cliente);
    expect(enBase.estado).toBe('ANULADO');
  });
});
