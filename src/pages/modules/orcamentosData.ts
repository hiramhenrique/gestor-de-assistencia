import { removeUserRecord, saveUserCollection, subscribeUserCollection } from '../../lib/userData';

export type BudgetCategory = 'displays' | 'bateria' | 'conectores' | 'servicos-rapidos' | 'servicos-complexos';

export interface BudgetItem {
  id: string;
  category: BudgetCategory;
  model: string;
  value: number;
  quality: string;
  observations?: string;
}

export function subscribeOrcamentos(userId: string, onChange: (items: BudgetItem[]) => void) {
  return subscribeUserCollection<BudgetItem>(userId, 'orcamentos', onChange);
}

export async function saveOrcamentos(userId: string | undefined, items: BudgetItem[]) {
  if (!userId) return;
  return saveUserCollection(userId, 'orcamentos', items);
}

export async function removeOrcamento(userId: string | undefined, id: string) {
  if (!userId) return;
  return removeUserRecord(userId, 'orcamentos', id);
}
