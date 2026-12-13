/**
 * Fixtures de las pruebas E2E.
 *
 * - `api`: cliente de la API autenticado (token por worker, se pide una sola vez).
 * - `escenario`: crea los datos de cada prueba y los BORRA al terminar, pase o falle:
 *   pagos y accesos por SQL (la API no los elimina) y clientes y membresías por la API.
 *   Lo creado desde la interfaz se registra por cédula o nombre para borrarlo igual.
 *
 * Cada prueba crea sus propios datos, así que pueden correr en paralelo, en cualquier orden
 * y repetirse sin ensuciar la base.
 */
import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { ApiGimnasio, obtenerToken, type Cliente, type EstadoPago, type Membresia, type Pago } from './api';
import { fechaISO, nuevaMembresia, nuevoCliente, type DatosCliente, type DatosMembresia, type Integrante } from './datos';
import { urlBaseDatos } from './entorno';
import { borrarPagosYAccesos } from './limpieza';

export class Escenario {
  private readonly clientes = new Set<number>();
  private readonly membresias = new Set<number>();
  private readonly cedulasEnPantalla = new Set<string>();
  private readonly nombresEnPantalla = new Set<string>();

  constructor(readonly api: ApiGimnasio) {}

  /** Cliente creado por la API (setup rápido). */
  async cliente(nombre: Integrante = 'Maycol Celi', cambios: Partial<DatosCliente> = {}): Promise<Cliente> {
    const creado = await this.api.crearCliente({ ...nuevoCliente(nombre), ...cambios });
    this.clientes.add(creado.id_cliente);
    return creado;
  }

  /** Membresía creada por la API (por defecto 30 USD por 30 días). */
  async membresia(tipo = 'mensual', precio = 30, duracion = 30): Promise<Membresia> {
    const creada = await this.api.crearMembresia(nuevaMembresia(tipo, precio, duracion));
    this.membresias.add(creada.id_membresia);
    return creada;
  }

  /** Pago por la API; por defecto PAGADO, hoy y con el precio de la membresía. */
  async pago(
    cliente: Cliente,
    membresia: Membresia,
    opciones: { dias?: number; estado?: EstadoPago; monto?: number } = {},
  ): Promise<Pago> {
    return this.api.registrarPago({
      id_cliente: cliente.id_cliente,
      id_membresia: membresia.id_membresia,
      fecha_pago: fechaISO(opciones.dias ?? 0),
      monto: opciones.monto ?? membresia.precio,
      estado: opciones.estado ?? 'PAGADO',
    });
  }

  /** Datos de un cliente que se va a crear desde la interfaz (se borra al final aunque la prueba falle). */
  clienteParaPantalla(nombre: Integrante = 'Maycol Celi'): DatosCliente {
    const datos = nuevoCliente(nombre);
    this.cedulasEnPantalla.add(datos.cedula);
    return datos;
  }

  /** Datos de una membresía que se va a crear desde la interfaz. */
  membresiaParaPantalla(tipo = 'mensual', precio = 30, duracion = 30): DatosMembresia {
    const datos = nuevaMembresia(tipo, precio, duracion);
    this.nombresEnPantalla.add(datos.nombre);
    return datos;
  }

  /** Busca por la API el cliente que se creó desde la interfaz. */
  async clienteCreado(cedula: string): Promise<Cliente> {
    this.cedulasEnPantalla.add(cedula);
    const cliente = await this.api.buscarClientePorCedula(cedula);
    expect(cliente, `el cliente con cédula ${cedula} existe en la API`).toBeDefined();
    this.clientes.add(cliente!.id_cliente);
    return cliente!;
  }

  /** Busca por la API la membresía creada desde la interfaz (el back guarda el nombre en minúsculas). */
  async membresiaCreada(nombre: string): Promise<Membresia> {
    const normalizado = nombre.trim().toLowerCase();
    this.nombresEnPantalla.add(normalizado);
    const membresia = await this.api.buscarMembresiaPorNombre(normalizado);
    expect(membresia, `la membresía «${normalizado}» existe en la API`).toBeDefined();
    this.membresias.add(membresia!.id_membresia);
    return membresia!;
  }

  /** Teardown: SQL para pagos y accesos, API para clientes y membresías. */
  async limpiar(): Promise<void> {
    for (const cedula of this.cedulasEnPantalla) {
      const cliente = await this.api.buscarClientePorCedula(cedula);
      if (cliente) {
        this.clientes.add(cliente.id_cliente);
      }
    }
    for (const nombre of this.nombresEnPantalla) {
      const membresia = await this.api.buscarMembresiaPorNombre(nombre.trim().toLowerCase());
      if (membresia) {
        this.membresias.add(membresia.id_membresia);
      }
    }
    const clientes = [...this.clientes];
    const membresias = [...this.membresias];
    await borrarPagosYAccesos(urlBaseDatos(), clientes, membresias);
    for (const id of clientes) {
      expect([204, 404], `borrar el cliente ${id}`).toContain(await this.api.eliminarCliente(id));
    }
    for (const id of membresias) {
      expect([204, 404], `borrar la membresía ${id}`).toContain(await this.api.eliminarMembresia(id));
    }
  }
}

interface FixturesPrueba {
  api: ApiGimnasio;
  escenario: Escenario;
}

interface FixturesWorker {
  tokenApi: string;
}

export const test = base.extend<FixturesPrueba, FixturesWorker>({
  tokenApi: [
    async ({ playwright }, usar) => {
      const contexto = await playwright.request.newContext();
      const token = await obtenerToken(contexto);
      await contexto.dispose();
      await usar(token);
    },
    { scope: 'worker' },
  ],

  api: async ({ request, tokenApi }, usar) => {
    await usar(new ApiGimnasio(request, tokenApi));
  },

  escenario: async ({ api }, usar) => {
    const escenario = new Escenario(api);
    await usar(escenario);
    await escenario.limpiar();
  },
});

export { expect };

// ----- Ayudas de interfaz -----

/** Elige en un <select> la opción cuyo texto contiene `texto` (los valores de Angular no son estables). */
export async function elegirOpcion(select: Locator, texto: string): Promise<void> {
  const opcion = select.locator('option', { hasText: texto });
  await expect(opcion).toHaveCount(1);
  const valor = await opcion.getAttribute('value');
  await select.selectOption(valor ?? '');
}

/** Navega con la barra lateral (como un usuario) y espera la URL de la sección. */
export async function irA(page: Page, seccion: 'clientes' | 'membresias' | 'pagos' | 'accesos' | 'reportes'): Promise<void> {
  await page.getByTestId(`nav-${seccion}`).click();
  await expect(page).toHaveURL(new RegExp(`/${seccion}(/|$)`));
}

/** Mensaje verde del layout («… correctamente»). */
export function mensajeExito(page: Page): Locator {
  return page.getByTestId('mensaje-exito');
}

/** Aviso rojo de la pantalla actual (error del back o rechazo). */
export function mensajeError(page: Page): Locator {
  return page.getByTestId('mensaje-error');
}
