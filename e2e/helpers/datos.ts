/**
 * Datos de prueba E2E: nombres reales del equipo con datos de contacto INVENTADOS.
 * - Cédulas: válidas según el algoritmo del back (`src/modules/cliente/cliente.validaciones.js`),
 *   generadas al azar y únicas dentro de cada proceso.
 * - Correos: `e2e.<nombre>.<marca>@ejemplo.com` (el prefijo `e2e.` identifica los datos de prueba).
 * - Membresías: nombre que empieza con `e2e ` (máximo 30 caracteres, así lo exige el back).
 * - Teléfonos ficticios `09900xxxxx`.
 */
import { randomInt } from 'node:crypto';

/** Prefijos que identifican los registros creados por las pruebas (la limpieza los usa). */
export const PREFIJO_CORREO = 'e2e.';
export const DOMINIO_CORREO = '@ejemplo.com';
export const PREFIJO_MEMBRESIA = 'e2e ';

export const EQUIPO = ['Maycol Celi', 'Rubén Bustos', 'Andres Espinosa', 'Danny Tiupul'] as const;
export type Integrante = (typeof EQUIPO)[number];

export interface DatosCliente {
  nombre: string;
  cedula: string;
  telefono: string | null;
  email: string;
}

export interface DatosMembresia {
  nombre: string;
  precio: number;
  duracion_dias: number;
}

let contador = 0;

/** Marca corta y única por ejecución: base 36 del tiempo + proceso + contador. */
export function marcaUnica(): string {
  contador += 1;
  const tiempo = Date.now().toString(36).slice(-5);
  const proceso = (process.pid % 1296).toString(36).padStart(2, '0');
  return `${tiempo}${proceso}${contador.toString(36)}`;
}

/** Dígito verificador (módulo 10) de los 9 primeros dígitos, igual que el back. */
export function digitoVerificador(nueveDigitos: string): number {
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let valor = Number(nueveDigitos[i]);
    if (i % 2 === 0) {
      valor *= 2;
      if (valor > 9) {
        valor -= 9;
      }
    }
    suma += valor;
  }
  return (10 - (suma % 10)) % 10;
}

const cedulasEmitidas = new Set<string>();

/** Cédula ecuatoriana válida (provincia 01-24, tercer dígito < 6) y no repetida en este proceso. */
export function generarCedula(): string {
  for (;;) {
    const provincia = String(randomInt(1, 25)).padStart(2, '0');
    const tercero = String(randomInt(0, 6));
    const resto = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const base = `${provincia}${tercero}${resto}`;
    const cedula = `${base}${digitoVerificador(base)}`;
    if (!cedulasEmitidas.has(cedula)) {
      cedulasEmitidas.add(cedula);
      return cedula;
    }
  }
}

/** Misma cédula con el dígito verificador alterado: falla solo por esa regla. */
export function cedulaConVerificadorMalo(cedula: string): string {
  const malo = (Number(cedula[9]) + 1) % 10;
  return `${cedula.slice(0, 9)}${malo}`;
}

function slug(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, '.');
}

/** Cliente con nombre del equipo y contacto inventado. */
export function nuevoCliente(nombre: Integrante = 'Maycol Celi'): DatosCliente {
  return {
    nombre,
    cedula: generarCedula(),
    telefono: `09900${String(randomInt(0, 100_000)).padStart(5, '0')}`,
    email: `${PREFIJO_CORREO}${slug(nombre)}.${marcaUnica()}${DOMINIO_CORREO}`,
  };
}

/** Membresía con nombre marcado (`e2e <tipo> <marca>`), por defecto 30 USD por 30 días. */
export function nuevaMembresia(tipo = 'mensual', precio = 30, duracion_dias = 30): DatosMembresia {
  return { nombre: `${PREFIJO_MEMBRESIA}${tipo} ${marcaUnica()}`.slice(0, 30), precio, duracion_dias };
}

// ----- Fechas (en la zona horaria local, igual que `hoy()` del front y del back) -----

function dosDigitos(n: number): string {
  return String(n).padStart(2, '0');
}

/** Fecha local `YYYY-MM-DD` desplazada `dias` desde hoy. */
export function fechaISO(dias = 0): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
}

/** `YYYY-MM-DD` → `dd/MM/yyyy`, como lo muestra el front. */
export function aPantalla(iso: string): string {
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
}
