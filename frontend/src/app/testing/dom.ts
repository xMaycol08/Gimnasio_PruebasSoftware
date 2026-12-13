// Helpers de DOM para las pruebas de componentes (solo pruebas, fuera de la cobertura).

/** Busca un elemento por su `data-testid`. */
export function porTestId<T extends HTMLElement = HTMLElement>(raiz: HTMLElement, id: string): T | null {
  return raiz.querySelector<T>(`[data-testid="${id}"]`);
}

/** Texto (recortado) del elemento con ese `data-testid`, o cadena vacía si no existe. */
export function textoDe(raiz: HTMLElement, id: string): string {
  return porTestId(raiz, id)?.textContent?.trim() ?? '';
}

/** Botón cuyo texto visible es exactamente `texto`. Falla si no existe. */
export function boton(raiz: HTMLElement, texto: string): HTMLButtonElement {
  const encontrado = Array.from(raiz.querySelectorAll('button')).find(
    (b) => b.textContent?.trim() === texto,
  );
  if (!encontrado) {
    throw new Error(`No existe un botón con el texto "${texto}"`);
  }
  return encontrado;
}

/** Escribe en un campo como lo haría el usuario (input + blur). */
export function escribir(campo: HTMLInputElement, valor: string): void {
  campo.value = valor;
  campo.dispatchEvent(new Event('input'));
  campo.dispatchEvent(new Event('blur'));
}

/** Llena varios campos identificados por `data-testid="campo-<nombre>"`. */
export function llenarFormulario(raiz: HTMLElement, valores: Record<string, string>): void {
  for (const [nombre, valor] of Object.entries(valores)) {
    const campo = porTestId<HTMLInputElement>(raiz, `campo-${nombre}`);
    if (!campo) {
      throw new Error(`No existe el campo "campo-${nombre}"`);
    }
    escribir(campo, valor);
  }
}

/** Elige en un `<select>` la opción cuyo texto contiene `texto` (como lo haría el usuario). */
export function seleccionar(select: HTMLSelectElement, texto: string): void {
  const indice = Array.from(select.options).findIndex((o) => o.textContent?.includes(texto));
  if (indice < 0) {
    throw new Error(`No existe una opción con el texto "${texto}"`);
  }
  select.selectedIndex = indice;
  select.dispatchEvent(new Event('change'));
}
