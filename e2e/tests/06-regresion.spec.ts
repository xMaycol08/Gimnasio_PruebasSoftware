/**
 * Regresión: los 8 defectos intencionales corregidos en el parcial 1 (docs/correccion-parcial-1.md),
 * comprobados desde la interfaz. Si alguno se reintroduce en el back o en el front, su prueba falla.
 *
 * | #  | Módulo     | Defecto corregido                              | Caso       |
 * |----|------------|------------------------------------------------|------------|
 * | D1 | Pagos      | El día del vencimiento no era vigente          | CP-PAG-10  |
 * | D2 | Pagos      | Pagos PENDIENTE/ANULADO daban vigencia         | CP-ACC-07  |
 * | D3 | Clientes   | Cédula de 9 u 11 dígitos aceptada              | CP-CLI-06  |
 * | D4 | Clientes   | Email duplicado con otra capitalización        | CP-CLI-15  |
 * | D5 | Membresías | Precio 0 aceptado                              | CP-MEM-02  |
 * | D6 | Membresías | Nombre sin normalizar (minúsculas)             | CP-MEM-01  |
 * | D7 | Accesos    | Doble entrada abierta                          | CP-ACC-08  |
 * | D8 | Accesos    | Permanencia calculada en horas, no en minutos  | CP-ACC-02  |
 *
 * D3 y D5 los frena primero el validador del front (copia de la regla del back); la regla del back
 * la cubre Jest (`tests/cliente/cliente.validaciones.test.js`, `tests/membresia/membresia.validaciones.test.js`).
 */
import { test, expect, elegirOpcion, irA, mensajeError, mensajeExito } from '../helpers/fixtures';
import { aPantalla, fechaISO } from '../helpers/datos';
import { login } from '../helpers/sesion';

test.describe('Regresión del parcial 1', () => {
  test('D1 (CP-PAG-10): el día del vencimiento la membresía sigue vigente', async ({ page, escenario }) => {
    const cliente = await escenario.cliente('Maycol Celi');
    const membresia = await escenario.membresia();
    // Pagado hace 30 días con una membresía de 30: vence HOY.
    await escenario.pago(cliente, membresia, { dias: -30 });
    await login(page);

    await test.step('Registrar pago: la vigencia de hoy (E16) cuenta como renovación anticipada', async () => {
      await page.goto('/pagos/nuevo');
      await elegirOpcion(page.getByTestId('campo-id_cliente'), cliente.cedula);
      await elegirOpcion(page.getByTestId('campo-id_membresia'), membresia.nombre);
      await expect(page.getByTestId('aviso-renovacion')).toContainText(
        `la membresía sigue vigente hasta el ${aPantalla(fechaISO(0))}`,
      );
      await expect(page.getByTestId('resumen-vencimiento')).toHaveText(aPantalla(fechaISO(30)));
    });

    await test.step('Reporte: «Vence hoy» en por vencer y no aparece como moroso', async () => {
      await page.goto('/reportes/vencimientos');
      await expect(page.getByTestId(`restantes-${cliente.id_cliente}`)).toHaveText('Vence hoy');
      await expect(page.getByTestId(`fila-moroso-${cliente.id_cliente}`)).toHaveCount(0);
    });
  });

  test('D2 (CP-ACC-07): ni un pago PENDIENTE ni uno ANULADO dan acceso; uno PAGADO sí', async ({ page, escenario }) => {
    const membresia = await escenario.membresia();
    const pendiente = await escenario.cliente('Rubén Bustos');
    const anulado = await escenario.cliente('Danny Tiupul');
    const pagado = await escenario.cliente('Andres Espinosa');
    await escenario.pago(pendiente, membresia, { estado: 'PENDIENTE' });
    const pagoAnulado = await escenario.pago(anulado, membresia);
    await escenario.api.cambiarEstadoPago(pagoAnulado.id_pago, 'ANULADO');
    await escenario.pago(pagado, membresia);
    await login(page);
    await irA(page, 'accesos');
    const selector = page.getByTestId('campo-id_cliente');

    for (const cliente of [pendiente, anulado]) {
      await selector.selectOption(String(cliente.id_cliente));
      await page.getByTestId('boton-entrada').click();
      await expect(page.getByTestId('titulo-rechazo')).toHaveText('Acceso denegado');
      await expect(mensajeError(page)).toContainText('Membresía vencida o inexistente');
      await page.getByTestId('boton-cerrar-error').click();
    }

    await selector.selectOption(String(pagado.id_cliente));
    await page.getByTestId('boton-entrada').click();
    await expect(mensajeExito(page)).toContainText(`Entrada registrada: ${pagado.nombre}`);
  });

  test('D3 (CP-CLI-06): una cédula de 9 dígitos no se acepta y una de 10 válida sí', async ({ page, escenario }) => {
    const datos = escenario.clienteParaPantalla('Rubén Bustos');
    await login(page);
    await page.goto('/clientes/nuevo');
    await page.getByTestId('campo-nombre').fill(datos.nombre);
    await page.getByTestId('campo-email').fill(datos.email);

    await page.getByTestId('campo-cedula').fill(datos.cedula.slice(0, 9));
    await page.getByTestId('campo-cedula').blur();
    await expect(page.getByTestId('error-cedula')).toHaveText('La cédula debe tener 10 dígitos');
    await expect(page.getByTestId('boton-guardar')).toBeDisabled();

    // El campo tiene maxlength=10: al seguir escribiendo (11 dígitos) solo quedan 10.
    await page.getByTestId('campo-cedula').press('End');
    await page.getByTestId('campo-cedula').pressSequentially(`${datos.cedula.slice(9)}9`);
    await expect(page.getByTestId('campo-cedula')).toHaveValue(datos.cedula);
    await expect(page.getByTestId('error-cedula')).toBeEmpty();
    await page.getByTestId('boton-guardar').click();
    await expect(mensajeExito(page)).toContainText('Cliente creado correctamente');
  });

  test('D4 (CP-CLI-15): el mismo correo con otras mayúsculas es duplicado al editar otro cliente', async ({
    page,
    escenario,
  }) => {
    const primero = await escenario.cliente('Maycol Celi');
    const segundo = await escenario.cliente('Andres Espinosa');
    await login(page);

    await page.goto(`/clientes/${segundo.id_cliente}/editar`);
    await expect(page.getByTestId('campo-cedula')).toHaveValue(segundo.cedula);
    await page.getByTestId('campo-email').fill(primero.email.toUpperCase());
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeError(page)).toHaveText('El correo electrónico ya está registrado');
  });

  test('D5 (CP-MEM-02): una membresía con precio 0 no se puede guardar', async ({ page }) => {
    await login(page);
    await page.goto('/membresias/nueva');

    await page.getByTestId('campo-nombre').fill('e2e gratis');
    await page.getByTestId('campo-precio').fill('0');
    await page.getByTestId('campo-duracion_dias').fill('30');
    await page.getByTestId('campo-precio').blur();

    await expect(page.getByTestId('error-precio')).toHaveText('El precio debe ser mayor a 0 y menor a 1,000,000');
    await expect(page.getByTestId('boton-guardar')).toBeDisabled();
  });

  test('D6 (CP-MEM-01): el nombre de la membresía se guarda recortado y en minúsculas', async ({ page, escenario }) => {
    const datos = escenario.membresiaParaPantalla('semanal', 10, 7);
    await login(page);
    await page.goto('/membresias/nueva');

    await page.getByTestId('campo-nombre').fill(`   ${datos.nombre.toUpperCase()} `);
    await page.getByTestId('campo-precio').fill('10');
    await page.getByTestId('campo-duracion_dias').fill('7');
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeExito(page)).toContainText('Membresía creada correctamente');
    const membresia = await escenario.membresiaCreada(datos.nombre);
    expect(membresia.nombre).toBe(datos.nombre);
    await page.getByTestId('campo-buscar').fill(datos.nombre);
    await expect(page.getByTestId(`fila-membresia-${membresia.id_membresia}`).locator('td').first()).toHaveText(
      datos.nombre,
    );
  });

  test('D7 (CP-ACC-08): no se permiten dos entradas abiertas del mismo cliente', async ({ page, escenario }) => {
    const cliente = await escenario.cliente('Danny Tiupul');
    await escenario.pago(cliente, await escenario.membresia());
    await escenario.api.registrarEntrada(cliente.id_cliente);
    await login(page);
    await irA(page, 'accesos');
    await expect(page.getByTestId(`fila-dentro-${cliente.id_cliente}`)).toBeVisible();

    await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));
    await page.getByTestId('boton-entrada').click();

    await expect(mensajeError(page)).toContainText('El cliente ya tiene una entrada abierta');
    const abiertos = (await escenario.api.accesosDe(cliente.id_cliente)).filter((a) => !a.fecha_hora_salida);
    expect(abiertos).toHaveLength(1);
  });

  test('D8 (CP-ACC-02): la permanencia se muestra en minutos (90 min, no 1 o 1.5 horas)', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Rubén Bustos');
    await escenario.pago(cliente, await escenario.membresia());
    // Entrada hace 90 minutos (la API acepta fecha_hora en ISO 8601).
    const acceso = await escenario.api.registrarEntrada(
      cliente.id_cliente,
      new Date(Date.now() - 90 * 60_000).toISOString(),
    );
    await login(page);
    await irA(page, 'accesos');

    await page.getByTestId(`boton-salida-${cliente.id_cliente}`).click();

    await expect(mensajeExito(page)).toHaveText(new RegExp(`Salida registrada: ${cliente.nombre} · 9[01] min`));
    await page.getByTestId('campo-filtro-cliente').selectOption(String(cliente.id_cliente));
    await expect(page.getByTestId(`fila-acceso-${acceso.id_acceso}`)).toContainText(/9[01] min/);
  });
});
