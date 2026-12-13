/**
 * Cliente de la API autenticada para preparar y limpiar datos rápido (setup y teardown).
 * Lo que se prueba se hace por la interfaz; esto solo deja el escenario listo.
 */
import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { URL_API, credencialesAdmin } from './entorno';
import type { DatosCliente, DatosMembresia } from './datos';

export interface Cliente extends DatosCliente {
  id_cliente: number;
}

export interface Membresia extends DatosMembresia {
  id_membresia: number;
}

export type EstadoPago = 'PAGADO' | 'PENDIENTE' | 'ANULADO';

export interface Pago {
  id_pago: number;
  id_cliente: number;
  id_membresia: number;
  fecha_pago: string;
  fecha_vencimiento: string;
  monto: number;
  estado: EstadoPago;
}

export interface Acceso {
  id_acceso: number;
  id_cliente: number;
  fecha_hora_entrada: string;
  fecha_hora_salida: string | null;
  permanencia_minutos?: number;
}

/** Hace login con las credenciales del .env y devuelve el JWT (nunca se imprime). */
export async function obtenerToken(request: APIRequestContext): Promise<string> {
  const respuesta = await request.post(`${URL_API}/api/auth/login`, { data: credencialesAdmin() });
  expect(respuesta.status(), 'login del administrador por la API').toBe(200);
  const { token } = (await respuesta.json()) as { token: string };
  return token;
}

export class ApiGimnasio {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token: string,
  ) {}

  static async conectar(request: APIRequestContext): Promise<ApiGimnasio> {
    return new ApiGimnasio(request, await obtenerToken(request));
  }

  private get cabeceras(): Record<string, string> {
    return { Authorization: `Bearer ${this.token}` };
  }

  private async exigir<T>(respuesta: APIResponse, estado: number, que: string): Promise<T> {
    if (respuesta.status() !== estado) {
      throw new Error(`${que}: se esperaba ${estado} y llegó ${respuesta.status()} ${await respuesta.text()}`);
    }
    return (estado === 204 ? undefined : await respuesta.json()) as T;
  }

  get(ruta: string): Promise<APIResponse> {
    return this.request.get(`${URL_API}/api${ruta}`, { headers: this.cabeceras });
  }

  post(ruta: string, data: unknown): Promise<APIResponse> {
    return this.request.post(`${URL_API}/api${ruta}`, { headers: this.cabeceras, data });
  }

  delete(ruta: string): Promise<APIResponse> {
    return this.request.delete(`${URL_API}/api${ruta}`, { headers: this.cabeceras });
  }

  async crearCliente(datos: DatosCliente): Promise<Cliente> {
    return this.exigir(await this.post('/clientes', datos), 201, 'crear cliente');
  }

  async crearMembresia(datos: DatosMembresia): Promise<Membresia> {
    return this.exigir(await this.post('/membresias', datos), 201, 'crear membresía');
  }

  async registrarPago(datos: {
    id_cliente: number;
    id_membresia: number;
    fecha_pago: string;
    monto: number;
    estado?: EstadoPago;
  }): Promise<Pago> {
    return this.exigir(await this.post('/pagos', datos), 201, 'registrar pago');
  }

  async cambiarEstadoPago(idPago: number, estado: EstadoPago): Promise<Pago> {
    const respuesta = await this.request.patch(`${URL_API}/api/pagos/${idPago}/estado`, {
      headers: this.cabeceras,
      data: { estado },
    });
    return this.exigir(respuesta, 200, 'cambiar estado del pago');
  }

  /** Entrada con una hora opcional (ISO 8601), útil para simular una permanencia larga. */
  async registrarEntrada(idCliente: number, fechaHora?: string): Promise<Acceso> {
    const datos = fechaHora ? { id_cliente: idCliente, fecha_hora: fechaHora } : { id_cliente: idCliente };
    return this.exigir(await this.post('/accesos/entrada', datos), 201, 'registrar entrada');
  }

  async eliminarCliente(id: number): Promise<number> {
    return (await this.delete(`/clientes/${id}`)).status();
  }

  async eliminarMembresia(id: number): Promise<number> {
    return (await this.delete(`/membresias/${id}`)).status();
  }

  async buscarClientePorCedula(cedula: string): Promise<Cliente | undefined> {
    const clientes = await this.exigir<Cliente[]>(await this.get('/clientes'), 200, 'listar clientes');
    return clientes.find((c) => c.cedula === cedula);
  }

  async buscarMembresiaPorNombre(nombre: string): Promise<Membresia | undefined> {
    const membresias = await this.exigir<Membresia[]>(await this.get('/membresias'), 200, 'listar membresías');
    return membresias.find((m) => m.nombre === nombre);
  }

  async pagosDe(idCliente: number): Promise<Pago[]> {
    return this.exigir(await this.get(`/pagos?id_cliente=${idCliente}`), 200, 'listar pagos');
  }

  async accesosDe(idCliente: number): Promise<Acceso[]> {
    return this.exigir(await this.get(`/accesos?id_cliente=${idCliente}`), 200, 'listar accesos');
  }
}
