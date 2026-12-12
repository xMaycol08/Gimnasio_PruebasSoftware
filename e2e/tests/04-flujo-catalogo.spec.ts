/**
 * FE-03: administración del catálogo (clientes y membresías).
 * CRUD completo, búsqueda sin tildes ni mayúsculas, nombre de membresía normalizado a minúsculas,
 * y borrado bloqueado cuando hay registros relacionados (409).
 * Casos: CP-CLI-01, CP-CLI-05, CP-CLI-16, CP-CLI-19, CP-CLI-20, CP-MEM-01, CP-MEM-08, CP-MEM-11,
 *        CP-MEM-13, CP-MEM-14, CP-MEM-15.
 * Requisitos: RF-CLI-01, RF-CLI-03, RF-CLI-04, RF-CLI-05, RF-MEM-01..04.
 */
import { test, expect, irA, mensajeError, mensajeExito } from '../helpers/fixtures';
import { login } from '../helpers/sesion';

test.describe('FE-03 Catálogo de membresías', () => {
  test('CP-MEM-01/11/13 VÁLIDO: crear (nombre a minúsculas), editar y eliminar una membresía sin pagos', async ({
    page,
    escenario,
  }) => {
    const datos = escenario.membresiaParaPantalla('anual', 300, 365);
    const escrito = `  ${datos.nombre.toUpperCase()}  `;
    await login(page);
    await irA(page, 'membresias');

    await test.step('Crear: la vista previa y la tabla muestran el nombre recortado y en minúsculas', async () => {
      await page.getByTestId('boton-nueva-membresia').click();
      await expect(page.getByTestId('titulo-formulario')).toHaveText('Nueva membresía');
      await page.getByTestId('campo-nombre').fill(escrito);
      await expect(page.getByTestId('nombre-normalizado')).toHaveText(`Se guardará como «${datos.nombre}»`);
      await page.getByTestId('campo-precio').fill('300');
      await page.getByTestId('campo-duracion_dias').fill('365');
      await page.getByTestId('boton-guardar').click();
      await expect(mensajeExito(page)).toContainText('Membresía creada correctamente');
    });

    const membresia = await escenario.membresiaCreada(datos.nombre);
    expect(membresia.nombre).toBe(datos.nombre);
    const fila = page.getByTestId(`fila-membresia-${membresia.id_membresia}`);
    await expect(fila).toContainText(datos.nombre);
    await expect(fila).toContainText('$300.00');
    await expect(fila).toContainText('365 días');

    await test.step('Editar el precio', async () => {
      await page.getByTestId(`boton-editar-${membresia.id_membresia}`).click();
      await expect(page.getByTestId('titulo-formulario')).toHaveText('Editar membresía');
      await expect(page.getByTestId('campo-nombre')).toHaveValue(datos.nombre);
      await page.getByTestId('campo-precio').fill('280');
      await page.getByTestId('boton-guardar').click();
      await expect(mensajeExito(page)).toContainText('Membresía actualizada correctamente');
      await expect(fila).toContainText('$280.00');
    });

    await test.step('Eliminar con el diálogo de confirmación', async () => {
      await page.getByTestId(`boton-eliminar-${membresia.id_membresia}`).click();
      await expect(page.getByTestId('dialogo-mensaje')).toContainText(`¿Eliminar la membresía «${datos.nombre}»?`);
      await page.getByTestId('boton-confirmar').click();
      await expect(mensajeExito(page)).toContainText('Membresía eliminada correctamente');
      await expect(fila).toHaveCount(0);
    });
  });

  test('CP-MEM-08 VÁLIDO: la búsqueda encuentra la membresía escribiendo en MAYÚSCULAS', async ({ page, escenario }) => {
    const membresia = await escenario.membresia('semestral', 150, 180);
    await login(page);
    await irA(page, 'membresias');

    await page.getByTestId('campo-buscar').fill(membresia.nombre.toUpperCase());

    await expect(page.getByTestId(`fila-membresia-${membresia.id_membresia}`)).toBeVisible();
    await expect(page.getByTestId('contador')).toContainText('membresías');
  });

  test('CP-MEM-14 ERRÓNEO: no se puede eliminar una membresía con pagos (409) y sigue en la tabla', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Rubén Bustos');
    const membresia = await escenario.membresia();
    await escenario.pago(cliente, membresia);
    await login(page);
    await irA(page, 'membresias');

    await page.getByTestId(`boton-eliminar-${membresia.id_membresia}`).click();
    await page.getByTestId('boton-confirmar').click();

    await expect(mensajeError(page)).toContainText('No se puede eliminar la membresía porque ya tiene pagos registrados');
    await expect(page.getByTestId(`fila-membresia-${membresia.id_membresia}`)).toBeVisible();
  });
});

test.describe('FE-03 Catálogo de clientes', () => {
  test('CP-CLI-05/16/19 VÁLIDO: crear, editar el teléfono y eliminar un cliente sin pagos', async ({
    page,
    escenario,
  }) => {
    const datos = escenario.clienteParaPantalla('Danny Tiupul');
    await login(page);
    await irA(page, 'clientes');

    await test.step('Crear', async () => {
      await page.getByTestId('boton-nuevo-cliente').click();
      await expect(page.getByTestId('titulo-formulario')).toHaveText('Nuevo cliente');
      await page.getByTestId('campo-nombre').fill(datos.nombre);
      await page.getByTestId('campo-cedula').fill(datos.cedula);
      await page.getByTestId('campo-email').fill(datos.email);
      await page.getByTestId('boton-guardar').click();
      await expect(mensajeExito(page)).toContainText('Cliente creado correctamente');
    });

    const cliente = await escenario.clienteCreado(datos.cedula);
    expect(cliente.telefono).toBeNull();
    await page.getByTestId('campo-buscar').fill(datos.cedula);
    await expect(page.getByTestId(`telefono-cliente-${cliente.id_cliente}`)).toHaveText('—');

    await test.step('Editar: agregar el teléfono', async () => {
      await page.getByTestId(`boton-editar-${cliente.id_cliente}`).click();
      await expect(page.getByTestId('titulo-formulario')).toHaveText('Editar cliente');
      await expect(page.getByTestId('campo-cedula')).toHaveValue(datos.cedula);
      await page.getByTestId('campo-telefono').fill('0990000001');
      await page.getByTestId('boton-guardar').click();
      await expect(mensajeExito(page)).toContainText('Cliente actualizado correctamente');
      await page.getByTestId('campo-buscar').fill(datos.cedula);
      await expect(page.getByTestId(`telefono-cliente-${cliente.id_cliente}`)).toHaveText('0990000001');
    });

    await test.step('Eliminar con el diálogo de confirmación', async () => {
      await page.getByTestId(`boton-eliminar-${cliente.id_cliente}`).click();
      await expect(page.getByTestId('dialogo-mensaje')).toContainText(`(cédula ${datos.cedula})`);
      await page.getByTestId('boton-confirmar').click();
      await expect(mensajeExito(page)).toContainText('Cliente eliminado correctamente');
      await expect(page.getByTestId(`fila-cliente-${cliente.id_cliente}`)).toHaveCount(0);
      expect(await escenario.api.buscarClientePorCedula(datos.cedula)).toBeUndefined();
    });
  });

  test('CP-CLI-01 VÁLIDO: la búsqueda ignora tildes y mayúsculas («RUBEN» encuentra a «Rubén Bustos»)', async ({
    page,
    escenario,
  }) => {
    const ruben = await escenario.cliente('Rubén Bustos');
    const maycol = await escenario.cliente('Maycol Celi');
    await login(page);
    await irA(page, 'clientes');

    await page.getByTestId('campo-buscar').fill('RUBEN BUSTOS');

    await expect(page.getByTestId(`fila-cliente-${ruben.id_cliente}`)).toContainText('Rubén Bustos');
    await expect(page.getByTestId(`fila-cliente-${maycol.id_cliente}`)).toHaveCount(0);
    await expect(page.getByTestId('contador')).toHaveText(/^\d+ de \d+ clientes$/);

    await test.step('ERRÓNEO: un texto que no coincide muestra «Sin resultados»', async () => {
      await page.getByTestId('campo-buscar').fill('zz-nadie-e2e');
      await expect(page.getByTestId('estado-sin-resultados')).toContainText('Ningún cliente coincide con «zz-nadie-e2e»');
    });
  });

  test('CP-CLI-20 ERRÓNEO: no se puede eliminar un cliente con pagos o accesos (409) y sigue en la tabla', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Andres Espinosa');
    const membresia = await escenario.membresia();
    await escenario.pago(cliente, membresia);
    await login(page);
    await irA(page, 'clientes');
    await page.getByTestId('campo-buscar').fill(cliente.cedula);

    await page.getByTestId(`boton-eliminar-${cliente.id_cliente}`).click();
    await page.getByTestId('boton-confirmar').click();

    await expect(mensajeError(page)).toContainText(
      'No se puede eliminar el cliente porque tiene pagos o accesos asociados',
    );
    await expect(page.getByTestId(`fila-cliente-${cliente.id_cliente}`)).toBeVisible();
  });
});
