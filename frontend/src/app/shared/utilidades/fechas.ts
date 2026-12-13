// Mismas reglas que src/shared/fechas.js del back. Las fechas son texto 'YYYY-MM-DD'.
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MS_POR_DIA = 86_400_000;

function aUtc(fecha: string): Date {
  return new Date(`${fecha}T00:00:00Z`);
}

/** Fecha de hoy (hora local del navegador) como 'YYYY-MM-DD'. */
export function hoy(): string {
  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}

/** true si es texto 'YYYY-MM-DD' y la fecha existe (rechaza 2026-02-30). */
export function esFechaValida(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !FORMATO_FECHA.test(valor)) {
    return false;
  }
  const fecha = aUtc(valor);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

export function sumarDias(fecha: string, dias: number): string {
  const resultado = aUtc(fecha);
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
}

/** Días entre dos fechas (positivo si `hasta` es posterior a `desde`). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aUtc(hasta).getTime() - aUtc(desde).getTime()) / MS_POR_DIA);
}
