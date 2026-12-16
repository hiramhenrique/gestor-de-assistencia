export interface EmployeeRecord {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
}

import { repairDuplicateIds } from '../../utils/ids';
import { loadUserCollection, saveUserCollection } from '../../lib/userData';

export const initialEmployees: EmployeeRecord[] = [];

export async function loadEmployees(userId?: string): Promise<EmployeeRecord[]> {
  if (!userId) return initialEmployees;
  const items = await loadUserCollection<EmployeeRecord>(userId, 'funcionarios');
  const repaired = repairDuplicateIds('FUN', items);
  if (repaired !== items) await saveUserCollection(userId, 'funcionarios', repaired);
  return repaired;
}

export async function saveEmployees(userId: string | undefined, employees: EmployeeRecord[]) {
  if (!userId) return;
  return saveUserCollection(userId, 'funcionarios', employees);
}
