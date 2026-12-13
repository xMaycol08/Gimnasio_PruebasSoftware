/**
 * FE-01: alta completa y uso del gimnasio (camino feliz), todo desde la interfaz.
 * login → membresía → cliente → pago → entrada → salida → reportes de vencimientos y asistencia → cerrar sesión.
 * Casos: CP-AUTH-17, CP-MEM-01, CP-CLI-01, CP-CLI-05, CP-PAG-01, CP-PAG-15, CP-ACC-01, CP-ACC-02, CP-ACC-11,
 *        CP-ACC-12, CP-REP-07, CP-REP-08.
 * Requisitos: RF-MEM-01, RF-CLI-01, RF-PAG-01, RF-ACC-01..04, RF-REP-01, RF-REP-03.
 */
import { test, expect, elegirOpcion, irA, mensajeExito } from '../helpers/fixtures';
import { aPantalla, fechaISO } from '../helpers/datos';
import { cerrarSesion, login } from '../helpers/sesion';

test('FE-01 VÁLIDO: del alta del cliente al reporte de asistencia, de principio a fin', async ({ page, escenario }) => {
  const membresia = escenario.membresiaParaPantalla('mensual', 30, 30);
  const datos = escenario.clienteParaPantalla('Maycol Celi');
  const hoy = fechaISO(0);
  const vence = fechaISO(30);

  await test.step('1. Login como administrador (CP-AUTH-17)', async () => {
    await login(page);
  });

  const creada = await test.step('2. Crear la membresía (CP-MEM-01)', async () => {
    await irA(page, 'membresias');
    await page.getByTestId('boton-nueva-membresia').click();
    await page.getByTestId('campo-nombre').fill(membresia.nombre.toUpperCase());
    await expect(page.getByTestId('nombre-normalizado')).toHaveText(`Se guardará como «${membresia.nombre}»`);
    await page.getByTestId('campo-precio').fill('30');
    await page.getByTestId('campo-duracion_dias').fill('30');
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeExito(page)).toContainText('Membresía creada correctamente');
    await expect(page).toHaveURL(/\/membresias$/);
    const m = await escenario.membresiaCreada(membresia.nombre);
    await expect(page.getByTestId(`fila-membresia-${m.id_membresia}`)).toContainText(membresia.nombre);
    return m;
  });

  const cliente = await test.step('3. Crear el cliente (CP-CLI-05, CP-CLI-01)', async () => {
    await irA(page, 'clientes');
    await page.getByTestId('boton-nuevo-cliente').click();
    await page.getByTestId('campo-nombre').fill(datos.nombre);
    await page.getByTestId('campo-cedula').fill(datos.cedula);
    await page.getByTestId('campo-telefono').fill(datos.telefono ?? '');
    // El correo se escribe con mayúsculas: el sistema lo guarda en minúsculas.
    await page.getByTestId('campo-email').fill(datos.email.toUpperCase());
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeExito(page)).toContainText('Cliente creado correctamente');
    const c = await escenario.clienteCreado(datos.cedula);
    expect(c.email).toBe(datos.email);
    await page.getByTestId('campo-buscar').fill(datos.cedula);
    const fila = page.getByTestId(`fila-cliente-${c.id_cliente}`);
    await expect(fila).toContainText(datos.nombre);
    await expect(fila).toContainText(datos.email);
    return c;
  });

  await test.step('4. Registrar el pago de hoy: monto automático y vencimiento a 30 días (CP-PAG-01, CP-PAG-15)', async () => {
    await irA(page, 'pagos');
    await page.getByTestId('boton-nuevo-pago').click();
    await elegirOpcion(page.getByTestId('campo-id_cliente'), `${datos.nombre} · ${datos.cedula}`);
    await elegirOpcion(page.getByTestId('campo-id_membresia'), membresia.nombre);

    await expect(page.getByTestId('campo-monto')).toHaveValue('30');
    await expect(page.getByTestId('campo-fecha_pago')).toHaveValue(hoy);
    await expect(page.getByTestId('resumen-vencimiento')).toHaveText(aPantalla(vence));
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeExito(page)).toHaveText(new RegExp(`Pago registrado\\. Vence el ${aPantalla(vence)}`));
    const [pago] = await escenario.api.pagosDe(cliente.id_cliente);
    expect(pago.id_membresia).toBe(creada.id_membresia);
    expect(pago.fecha_vencimiento).toBe(vence);
    await expect(page.getByTestId(`estado-pago-${pago.id_pago}`)).toHaveText('Pagado');
    await expect(page.getByTestId(`fila-pago-${pago.id_pago}`)).toContainText(membresia.nombre);
  });

  await test.step('5. Registrar la entrada: aparece en «Dentro ahora» (CP-ACC-01, CP-ACC-11)', async () => {
    await irA(page, 'accesos');
    await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));
    await page.getByTestId('boton-entrada').click();

    await expect(mensajeExito(page)).toContainText(`Entrada registrada: ${datos.nombre}`);
    await expect(page.getByTestId(`fila-dentro-${cliente.id_cliente}`)).toContainText(datos.cedula);
  });

  await test.step('6. Registrar la salida: permanencia en minutos y sale de «Dentro ahora» (CP-ACC-02, CP-ACC-12)', async () => {
    await page.getByTestId(`boton-salida-${cliente.id_cliente}`).click();

    await expect(mensajeExito(page)).toHaveText(new RegExp(`Salida registrada: ${datos.nombre} · \\d+ min`));
    await expect(page.getByTestId(`fila-dentro-${cliente.id_cliente}`)).toHaveCount(0);
    const [acceso] = await escenario.api.accesosDe(cliente.id_cliente);
    await page.getByTestId('campo-filtro-cliente').selectOption(String(cliente.id_cliente));
    await expect(page.getByTestId(`estado-acceso-${acceso.id_acceso}`)).toHaveText('Cerrado');
    await expect(page.getByTestId(`fila-acceso-${acceso.id_acceso}`)).toContainText(/\d+ min/);
  });

  await test.step('7a. Reporte de vencimientos a 30 días: el cliente vence en 30 días (CP-REP-07)', async () => {
    await irA(page, 'reportes');
    await expect(page).toHaveURL(/\/reportes\/vencimientos$/);
    await page.getByTestId('campo-dias').fill('30');
    await page.getByTestId('boton-consultar').click();

    await expect(page.getByTestId(`fila-por-vencer-${cliente.id_cliente}`)).toContainText(aPantalla(vence));
    await expect(page.getByTestId(`restantes-${cliente.id_cliente}`)).toHaveText('30 días');
    await expect(page.getByTestId(`fila-moroso-${cliente.id_cliente}`)).toHaveCount(0);
  });

  await test.step('7b. Reporte de asistencia: 1 visita cerrada (CP-REP-07, CP-REP-08)', async () => {
    await page.getByTestId('pestana-asistencia').click();
    await expect(page).toHaveURL(/\/reportes\/asistencia$/);
    // Fase 7 (excepción autorizada): con la fecha de negocio (APP_TZ) la visita cuenta hoy a cualquier
    // hora; ya no hace falta consultar hasta mañana.
    await page.getByTestId('campo-desde').fill(hoy);
    await page.getByTestId('campo-hasta').fill(hoy);
    await page.getByTestId('boton-consultar').click();

    const fila = page.getByTestId(`fila-asistencia-${cliente.id_cliente}`);
    await expect(fila).toContainText(datos.nombre);
    await expect(fila.locator('td').nth(1)).toHaveText('1');
    await expect(page.getByTestId(`abiertos-${cliente.id_cliente}`)).toHaveText('0');
  });

  await test.step('8. Cerrar sesión: vuelve a /login', async () => {
    await cerrarSesion(page);
  });
});
