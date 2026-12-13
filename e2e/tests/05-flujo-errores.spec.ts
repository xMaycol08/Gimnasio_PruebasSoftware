/**
 * FE-04: flujo con errores (casos negativos de principio a fin), con su versión VÁLIDA donde aplica.
 * Los errores de sesión (credenciales malas, ruta protegida, token inválido o vencido) están en 01-login.spec.ts.
 * Aquí: datos inválidos del cliente y la membresía, duplicados (409), reglas de negocio de pagos y accesos
 * (409 y 422), ids inexistentes o fuera de rango (404 y 400) y validaciones de los reportes.
 * Casos: CP-CLI-06, 07, 12, 13, 14, 15, 23 · CP-MEM-02, 06, 07, 10 · CP-PAG-04, 05, 06, 07 ·
 *        CP-ACC-06, 07, 08, 09, 14 · CP-CLI-04 · CP-SYS-10 · CP-REP-02, 06, 08.
 * Requisitos: RF-CLI-01, RF-CLI-02, RF-MEM-01, RF-PAG-01, RF-PAG-02, RF-ACC-01, RF-ACC-02, RF-REP-01, RF-REP-03.
 */
import { test, expect, elegirOpcion, irA, mensajeError, mensajeExito } from '../helpers/fixtures';
import { cedulaConVerificadorMalo, fechaISO } from '../helpers/datos';
import { login } from '../helpers/sesion';

test.describe('FE-04 Datos inválidos del cliente', () => {
  test('CP-CLI-06/07/12/13 ERRÓNEO → VÁLIDO: errores bajo cada campo y «Guardar» deshabilitado hasta corregir', async ({
    page,
    escenario,
  }) => {
    const datos = escenario.clienteParaPantalla('Maycol Celi');
    await login(page);
    await irA(page, 'clientes');
    await page.getByTestId('boton-nuevo-cliente').click();
    const guardar = page.getByTestId('boton-guardar');

    await test.step('ERRÓNEO: nombre vacío, cédula con verificador malo, teléfono corto y correo sin @', async () => {
      await page.getByTestId('campo-nombre').fill('   ');
      await page.getByTestId('campo-cedula').fill(cedulaConVerificadorMalo(datos.cedula));
      await page.getByTestId('campo-telefono').fill('099123');
      await page.getByTestId('campo-email').fill('maycol.celi-ejemplo.com');
      await page.getByTestId('campo-email').blur();

      await expect(page.getByTestId('error-nombre')).toHaveText('El nombre debe tener entre 1 y 100 caracteres');
      await expect(page.getByTestId('error-cedula')).toHaveText('La cédula no es válida');
      await expect(page.getByTestId('error-telefono')).toHaveText('El teléfono debe contener entre 7 y 15 dígitos');
      await expect(page.getByTestId('error-email')).toHaveText('El correo electrónico no es válido');
      await expect(guardar).toBeDisabled();
    });

    await test.step('ERRÓNEO: cédula de 9 dígitos', async () => {
      await page.getByTestId('campo-cedula').fill(datos.cedula.slice(0, 9));
      await expect(page.getByTestId('error-cedula')).toHaveText('La cédula debe tener 10 dígitos');
    });

    await test.step('VÁLIDO: al corregir los campos desaparecen los errores y se guarda', async () => {
      await page.getByTestId('campo-nombre').fill(datos.nombre);
      await page.getByTestId('campo-cedula').fill(datos.cedula);
      await page.getByTestId('campo-telefono').fill(datos.telefono ?? '');
      await page.getByTestId('campo-email').fill(datos.email);
      for (const campo of ['nombre', 'cedula', 'telefono', 'email']) {
        await expect(page.getByTestId(`error-${campo}`)).toBeEmpty();
      }
      await expect(guardar).toBeEnabled();
      await guardar.click();
      await expect(mensajeExito(page)).toContainText('Cliente creado correctamente');
    });
  });

  test('CP-CLI-14/23 ERRÓNEO: la cédula repetida muestra el 409 del back sin perder lo escrito', async ({
    page,
    escenario,
  }) => {
    const existente = await escenario.cliente('Rubén Bustos');
    const nuevo = escenario.clienteParaPantalla('Andres Espinosa');
    await login(page);
    await irA(page, 'clientes');
    await page.getByTestId('boton-nuevo-cliente').click();

    await page.getByTestId('campo-nombre').fill(nuevo.nombre);
    await page.getByTestId('campo-cedula').fill(existente.cedula);
    await page.getByTestId('campo-email').fill(nuevo.email);
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeError(page)).toHaveText('La cédula ya está registrada');
    await expect(page).toHaveURL(/\/clientes\/nuevo$/);
    await expect(page.getByTestId('campo-nombre')).toHaveValue(nuevo.nombre);
    await expect(page.getByTestId('campo-email')).toHaveValue(nuevo.email);

    await test.step('VÁLIDO: con una cédula nueva sí se guarda', async () => {
      await page.getByTestId('campo-cedula').fill(nuevo.cedula);
      await page.getByTestId('boton-guardar').click();
      await expect(mensajeExito(page)).toContainText('Cliente creado correctamente');
    });
  });

  test('CP-CLI-15 ERRÓNEO: el correo de otro cliente escrito en MAYÚSCULAS también es duplicado (409)', async ({
    page,
    escenario,
  }) => {
    const existente = await escenario.cliente('Danny Tiupul');
    const nuevo = escenario.clienteParaPantalla('Danny Tiupul');
    await login(page);
    await irA(page, 'clientes');
    await page.getByTestId('boton-nuevo-cliente').click();

    await page.getByTestId('campo-nombre').fill(nuevo.nombre);
    await page.getByTestId('campo-cedula').fill(nuevo.cedula);
    await page.getByTestId('campo-email').fill(existente.email.toUpperCase());
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeError(page)).toHaveText('El correo electrónico ya está registrado');
    expect(await escenario.api.buscarClientePorCedula(nuevo.cedula)).toBeUndefined();
  });
});

test.describe('FE-04 Datos inválidos de la membresía', () => {
  test('CP-MEM-02/06 ERRÓNEO → VÁLIDO: precio 0 o negativo y nombre vacío bloquean «Guardar»', async ({
    page,
    escenario,
  }) => {
    const datos = escenario.membresiaParaPantalla('trimestral', 80, 90);
    await login(page);
    await irA(page, 'membresias');
    await page.getByTestId('boton-nueva-membresia').click();
    const guardar = page.getByTestId('boton-guardar');

    for (const precio of ['0', '-5']) {
      await test.step(`ERRÓNEO: precio ${precio}`, async () => {
        await page.getByTestId('campo-nombre').fill(datos.nombre);
        await page.getByTestId('campo-precio').fill(precio);
        await page.getByTestId('campo-duracion_dias').fill('90');
        await page.getByTestId('campo-precio').blur();
        await expect(page.getByTestId('error-precio')).toHaveText('El precio debe ser mayor a 0 y menor a 1,000,000');
        await expect(guardar).toBeDisabled();
      });
    }

    await test.step('ERRÓNEO: nombre vacío y duración 0', async () => {
      await page.getByTestId('campo-precio').fill('80');
      await page.getByTestId('campo-nombre').fill('   ');
      await page.getByTestId('campo-duracion_dias').fill('0');
      await page.getByTestId('campo-duracion_dias').blur();
      await expect(page.getByTestId('error-nombre')).toHaveText(
        'El nombre es obligatorio y debe tener entre 1 y 30 caracteres',
      );
      await expect(page.getByTestId('error-duracion_dias')).toHaveText(
        'La duración en días debe ser un número entero mayor a 0',
      );
      await expect(guardar).toBeDisabled();
    });

    await test.step('VÁLIDO: con datos correctos se guarda', async () => {
      await page.getByTestId('campo-nombre').fill(datos.nombre);
      await page.getByTestId('campo-duracion_dias').fill('90');
      await expect(guardar).toBeEnabled();
      await guardar.click();
      await expect(mensajeExito(page)).toContainText('Membresía creada correctamente');
    });
  });

  test('CP-MEM-07 ERRÓNEO: el mismo nombre con otras mayúsculas es duplicado (409)', async ({ page, escenario }) => {
    const existente = await escenario.membresia('quincenal', 18, 15);
    await login(page);
    await irA(page, 'membresias');
    await page.getByTestId('boton-nueva-membresia').click();

    await page.getByTestId('campo-nombre').fill(existente.nombre.toUpperCase());
    await page.getByTestId('campo-precio').fill('18');
    await page.getByTestId('campo-duracion_dias').fill('15');
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeError(page)).toHaveText('El nombre de la membresía ya existe');
    await expect(page).toHaveURL(/\/membresias\/nueva$/);
  });
});

test.describe('FE-04 Reglas de negocio de pagos', () => {
  test('CP-PAG-06 ERRÓNEO → VÁLIDO: un monto distinto del precio se rechaza (422); con el precio se registra', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Rubén Bustos');
    const membresia = await escenario.membresia();
    await login(page);
    await irA(page, 'pagos');
    await page.getByTestId('boton-nuevo-pago').click();
    await elegirOpcion(page.getByTestId('campo-id_cliente'), cliente.cedula);
    await elegirOpcion(page.getByTestId('campo-id_membresia'), membresia.nombre);

    await page.getByTestId('campo-monto').fill('25');
    await page.getByTestId('boton-guardar').click();
    await expect(mensajeError(page)).toHaveText('El monto debe ser igual al precio de la membresía (30)');
    expect(await escenario.api.pagosDe(cliente.id_cliente)).toHaveLength(0);

    await page.getByTestId('campo-monto').fill('30');
    await page.getByTestId('boton-guardar').click();
    await expect(mensajeExito(page)).toContainText('Pago registrado');
  });

  test('CP-PAG-04 ERRÓNEO: monto 0, con 3 decimales o fecha vacía bloquean «Guardar»', async ({ page, escenario }) => {
    const cliente = await escenario.cliente('Maycol Celi');
    const membresia = await escenario.membresia();
    await login(page);
    await page.goto('/pagos/nuevo');
    await elegirOpcion(page.getByTestId('campo-id_cliente'), cliente.cedula);
    await elegirOpcion(page.getByTestId('campo-id_membresia'), membresia.nombre);
    const guardar = page.getByTestId('boton-guardar');

    await page.getByTestId('campo-monto').fill('0');
    await page.getByTestId('campo-monto').blur();
    await expect(page.getByTestId('error-monto')).toHaveText('El monto debe ser mayor a 0 y menor a 1,000,000');
    await expect(guardar).toBeDisabled();

    await page.getByTestId('campo-monto').fill('10.123');
    await expect(page.getByTestId('error-monto')).toHaveText('El monto admite como máximo 2 decimales');
    await expect(guardar).toBeDisabled();

    await page.getByTestId('campo-monto').fill('30');
    await page.getByTestId('campo-fecha_pago').fill('');
    await page.getByTestId('campo-fecha_pago').blur();
    await expect(page.getByTestId('error-fecha_pago')).toHaveText('La fecha de pago debe ser una fecha válida');
    await expect(guardar).toBeDisabled();
  });

  test('CP-PAG-05 ERRÓNEO: si el cliente se elimina mientras se llena el formulario, el pago da 404', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Andres Espinosa');
    const membresia = await escenario.membresia();
    await login(page);
    await page.goto('/pagos/nuevo');
    await elegirOpcion(page.getByTestId('campo-id_cliente'), cliente.cedula);
    await elegirOpcion(page.getByTestId('campo-id_membresia'), membresia.nombre);

    expect(await escenario.api.eliminarCliente(cliente.id_cliente)).toBe(204);
    await page.getByTestId('boton-guardar').click();

    await expect(mensajeError(page)).toHaveText(`No existe el cliente ${cliente.id_cliente}`);
  });
});

test.describe('FE-04 Reglas de negocio de accesos', () => {
  test('CP-ACC-08/09 ERRÓNEO → VÁLIDO: doble entrada (409) y salida sin entrada abierta (409)', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Maycol Celi');
    await escenario.pago(cliente, await escenario.membresia());
    await login(page);
    await irA(page, 'accesos');
    await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));

    await test.step('ERRÓNEO: salida sin haber entrado', async () => {
      await page.getByTestId('boton-salida').click();
      await expect(page.getByTestId('titulo-rechazo')).toHaveText('Movimiento rechazado');
      await expect(mensajeError(page)).toContainText('El cliente no tiene una entrada abierta');
    });

    await test.step('VÁLIDO: primera entrada', async () => {
      await page.getByTestId('boton-entrada').click();
      await expect(mensajeExito(page)).toContainText(`Entrada registrada: ${cliente.nombre}`);
      await expect(mensajeError(page)).toHaveCount(0);
    });

    await test.step('ERRÓNEO: segunda entrada seguida', async () => {
      await page.getByTestId('boton-entrada').click();
      await expect(page.getByTestId('titulo-rechazo')).toHaveText('Movimiento rechazado');
      await expect(mensajeError(page)).toContainText('El cliente ya tiene una entrada abierta');
      await expect(page.getByTestId('enlace-registrar-pago')).toHaveCount(0);
      expect(await escenario.api.accesosDe(cliente.id_cliente)).toHaveLength(1);
    });
  });

  test('CP-ACC-07 ERRÓNEO: sin pagos, la entrada se rechaza (422) y el enlace lleva a registrar su pago', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Rubén Bustos');
    // EX-4: el formulario de pagos exige al menos una membresía; en el CI la base empieza vacía.
    await escenario.membresia();
    await login(page);
    await irA(page, 'accesos');
    await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));

    await page.getByTestId('boton-entrada').click();

    await expect(page.getByTestId('titulo-rechazo')).toHaveText('Acceso denegado');
    await expect(mensajeError(page)).toContainText('Membresía vencida o inexistente');
    await page.getByTestId('enlace-registrar-pago').click();
    await expect(page).toHaveURL(new RegExp(`/pagos/nuevo\\?cliente=${cliente.id_cliente}$`));
    await expect(page.getByTestId('campo-id_cliente').locator('option:checked')).toContainText(cliente.cedula);
  });

  test('CP-ACC-07 ERRÓNEO: con el pago vencido (hace 60 días, membresía de 30) la entrada se rechaza (422)', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Andres Espinosa');
    const membresia = await escenario.membresia();
    const pago = await escenario.pago(cliente, membresia, { dias: -60 });
    await login(page);

    await irA(page, 'pagos');
    await expect(page.getByTestId(`estado-pago-${pago.id_pago}`)).toHaveText('Vencido');
    await irA(page, 'accesos');
    await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));
    await page.getByTestId('boton-entrada').click();

    await expect(page.getByTestId('titulo-rechazo')).toHaveText('Acceso denegado');
    await expect(mensajeError(page)).toContainText('Membresía vencida o inexistente');
  });

  test('CP-ACC-06 ERRÓNEO: un cliente eliminado desde otra sesión da «Cliente no encontrado» (404)', async ({
    page,
    escenario,
  }) => {
    const cliente = await escenario.cliente('Danny Tiupul');
    await login(page);
    await irA(page, 'accesos');
    await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));

    expect(await escenario.api.eliminarCliente(cliente.id_cliente)).toBe(204);
    await page.getByTestId('boton-entrada').click();

    await expect(page.getByTestId('titulo-rechazo')).toHaveText('Cliente no encontrado');
    await expect(mensajeError(page)).toContainText(`El cliente con id ${cliente.id_cliente} no existe`);
  });
});

test.describe('FE-04 Ids inexistentes o fuera de rango', () => {
  test('CP-CLI-04 ERRÓNEO: editar un cliente que no existe muestra el 404 del back', async ({ page }) => {
    await login(page);

    await page.goto('/clientes/999999999/editar');

    await expect(page.getByTestId('mensaje-error-carga')).toHaveText('El cliente no existe');
    await expect(page.getByTestId('formulario-cliente')).toHaveCount(0);
  });

  test('CP-MEM-10 ERRÓNEO: editar una membresía que no existe muestra el 404 del back', async ({ page }) => {
    await login(page);

    await page.goto('/membresias/999999999/editar');

    await expect(page.getByTestId('mensaje-error-carga')).toHaveText('No existe la membresía 999999999');
  });

  test('CP-SYS-10 ERRÓNEO: un id mayor que INTEGER responde 400 (no 500) y se muestra el motivo', async ({ page }) => {
    await login(page);

    await page.goto('/clientes/99999999999/editar');

    await expect(page.getByTestId('mensaje-error-carga')).toHaveText('Un valor numérico está fuera del rango permitido');
  });

  test('CP-PAG-05 VÁLIDO: «Renovar» con ids que no existen abre el formulario vacío, sin preseleccionar', async ({
    page,
    escenario,
  }) => {
    await escenario.cliente('Maycol Celi');
    await escenario.membresia();
    await login(page);

    await page.goto('/pagos/nuevo?cliente=999999999&membresia=999999999');

    await expect(page.getByTestId('titulo-formulario')).toHaveText('Renovar membresía');
    await expect(page.getByTestId('campo-id_cliente').locator('option:checked')).toHaveText('Elige un cliente');
    await expect(page.getByTestId('campo-id_membresia').locator('option:checked')).toHaveText('Elige una membresía');
    await expect(page.getByTestId('boton-guardar')).toBeDisabled();
  });
});

test.describe('FE-04 Validaciones de los reportes (sin llamar a la API)', () => {
  test('CP-REP-02/08 ERRÓNEO: días fuera de 1 a 365 o decimales muestran el error y no consultan', async ({ page }) => {
    await login(page);
    await page.goto('/reportes/vencimientos');
    await expect(page.getByTestId('total-por-vencer')).toBeVisible();
    let consultas = 0;
    page.on('request', (peticion) => {
      if (peticion.url().includes('/api/reportes/')) {
        consultas += 1;
      }
    });

    for (const dias of ['0', '366', '1.5']) {
      await page.getByTestId('campo-dias').fill(dias);
      await page.getByTestId('boton-consultar').click();
      await expect(page.getByTestId('error-dias')).toHaveText('Los días deben ser un número entero entre 1 y 365');
    }
    expect(consultas, 'no se llamó a la API con datos inválidos').toBe(0);
  });

  test('CP-REP-06/08 ERRÓNEO: «desde» posterior a «hasta» y rango de más de 366 días', async ({ page }) => {
    await login(page);
    await page.goto('/reportes/asistencia');
    await expect(page.getByTestId('total-visitas')).toBeVisible();

    await page.getByTestId('campo-desde').fill(fechaISO(1));
    await page.getByTestId('campo-hasta').fill(fechaISO(0));
    await page.getByTestId('boton-consultar').click();
    await expect(page.getByTestId('error-rango')).toHaveText('La fecha inicial no puede ser posterior a la final');

    await page.getByTestId('campo-desde').fill(fechaISO(-400));
    await page.getByTestId('boton-consultar').click();
    await expect(page.getByTestId('error-rango')).toHaveText('El rango no puede superar 366 días');
  });
});

