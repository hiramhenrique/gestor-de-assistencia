export interface ClientRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  cpf: string;
  address: string;
  notes: string;
}

import { repairDuplicateIds } from '../../utils/ids';
import { loadUserCollection, saveUserCollection } from '../../lib/userData';

export const initialClients: ClientRecord[] = [];

export async function loadClients(userId?: string): Promise<ClientRecord[]> {
  if (!userId) return initialClients;
  const items = await loadUserCollection<ClientRecord>(userId, 'clientes');
  const repaired = repairDuplicateIds('CL', items);
  if (repaired !== items) await saveUserCollection(userId, 'clientes', repaired);
  return repaired;
}

export async function saveClients(userId: string | undefined, clients: ClientRecord[]) {
  if (!userId) return;
  return saveUserCollection(userId, 'clientes', clients);
}
