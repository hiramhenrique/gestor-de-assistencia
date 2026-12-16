function idNumber(id: string): number {
  return Number(id.match(/\d+/)?.[0] ?? 0);
}

/** Próximo código livre. Usa o maior existente, e não a quantidade, para nunca repetir um código em uso. */
export function nextId(prefix: string, items: { id: string }[], width = 3): string {
  const max = items.reduce((current, item) => Math.max(current, idNumber(item.id)), 0);
  return `${prefix}-${String(max + 1).padStart(width, '0')}`;
}

/** Novo código no mesmo formato do repetido: "OS-0004" vira o próximo "OS-…". Outros formatos recebem um UUID. */
export function replacementId(id: string, items: { id: string }[]): string {
  const match = id.match(/^([A-Z]+)-(\d{1,6})$/);
  return match ? nextId(match[1], items, match[2].length) : crypto.randomUUID();
}

/**
 * Separa códigos repetidos, que surgem quando dois aparelhos cadastram ao mesmo tempo ou em dados
 * de versões antigas. O registro mais antigo (fim da lista) mantém o código.
 * Devolve a mesma lista quando não há nada a corrigir.
 */
export function repairDuplicateIds<T extends { id: string }>(items: T[]): T[] {
  if (new Set(items.map((item) => item.id)).size === items.length) return items;

  const seen = new Set<string>();
  const result = [...items];
  for (let index = result.length - 1; index >= 0; index -= 1) {
    if (seen.has(result[index].id)) {
      result[index] = { ...result[index], id: replacementId(result[index].id, result) };
    }
    seen.add(result[index].id);
  }
  return result;
}
