/** Minúsculas y sin tildes, para buscar "ruben" y encontrar "Rubén". */
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** true si algún campo contiene la búsqueda (vacía = todo coincide). */
export function coincide(campos: (string | null)[], busqueda: string): boolean {
  const buscado = normalizar(busqueda);
  return campos.some((campo) => campo !== null && normalizar(campo).includes(buscado));
}
