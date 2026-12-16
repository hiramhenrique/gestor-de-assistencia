import { removeUserRecord, saveUserCollection, subscribeUserCollection } from '../../lib/userData';

export interface ClientRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  cpf: string;
  address: string;
  notes: string;
}

export function subscribeClients(userId: string, onChange: (items: ClientRecord[]) => void) {
  return subscribeUserCollection<ClientRecord>(userId, 'clientes', onChange);
}

export async function saveClients(userId: string | undefined, items: ClientRecord[]) {
  if (!userId) return;
  return saveUserCollection(userId, 'clientes', items);
}

export async function removeClient(userId: string | undefined, id: string) {
  if (!userId) return;
  return removeUserRecord(userId, 'clientes', id);
}
