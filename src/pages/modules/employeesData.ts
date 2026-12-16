import { removeUserRecord, saveUserCollection, subscribeUserCollection } from '../../lib/userData';

export interface EmployeeRecord {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
}

export function subscribeEmployees(userId: string, onChange: (items: EmployeeRecord[]) => void) {
  return subscribeUserCollection<EmployeeRecord>(userId, 'funcionarios', onChange);
}

export async function saveEmployees(userId: string | undefined, items: EmployeeRecord[]) {
  if (!userId) return;
  return saveUserCollection(userId, 'funcionarios', items);
}

export async function removeEmployee(userId: string | undefined, id: string) {
  if (!userId) return;
  return removeUserRecord(userId, 'funcionarios', id);
}
