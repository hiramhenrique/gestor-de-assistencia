import { repairDuplicateIds, replacementId } from '../utils/ids.ts';

/** JSON com as chaves em ordem fixa: o Firestore não preserva a ordem dos campos. */
export function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, current) => {
    if (current && typeof current === 'object' && !Array.isArray(current)) {
      return Object.fromEntries(Object.entries(current).sort(([a], [b]) => (a < b ? -1 : 1)));
    }
    return current;
  });
}

/**
 * Junta registros importados aos atuais sem sobrescrever nada: iguais são ignorados e
 * códigos já usados por outro registro recebem um código novo.
 */
export function mergeRecords<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const result = [...current];
  const currentById = new Map(current.map((item) => [item.id, item]));
  const contents = new Set(current.map((item) => stableStringify({ ...item, id: '' })));

  // Do mais antigo para o mais novo, para os códigos novos seguirem a ordem original.
  for (const item of [...repairDuplicateIds(incoming)].reverse()) {
    const existing = currentById.get(item.id);
    if (existing && stableStringify(existing) === stableStringify(item)) continue;
    if (existing && contents.has(stableStringify({ ...item, id: '' }))) continue;
    const id = result.some((other) => other.id === item.id)
      ? replacementId(item.id, [...result, ...incoming])
      : item.id;
    result.unshift({ ...item, id });
  }
  return result;
}
