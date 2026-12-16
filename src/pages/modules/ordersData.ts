import { removeUserRecord, saveUserCollection, subscribeUserCollection } from '../../lib/userData';

export type OrderStatus = 'Em análise' | 'Aguardando aprovação' | 'Aguardando peça' | 'Em andamento' | 'Concluída';
export type OrderPriority = 'Baixa' | 'Média' | 'Alta' | 'Urgente';

export interface ServiceOrder {
  id: string;
  publicStatusId?: string;
  client: string;
  phone: string;
  device: string;
  serial: string;
  problem: string;
  status: OrderStatus;
  priority: OrderPriority;
  technician: string;
  entryDate: string;
  deadline: string;
  budget: string;
  warranty: string;
  usedParts: string[];
  observations: string;
  createdAt: string;
  serviceValue: string;
  paymentMethod?: string;
  paymentReceived?: number;
  paymentSpent?: number;
  /** Data ISO em que o pagamento foi registrado. O.S. antigas não têm. */
  paidAt?: string;
  clientId: string;
  technicianId: string;
}

export function subscribeOrders(userId: string, onChange: (items: ServiceOrder[]) => void) {
  return subscribeUserCollection<ServiceOrder>(userId, 'ordens', onChange);
}

export async function saveOrders(userId: string | undefined, items: ServiceOrder[]) {
  if (!userId) return;
  return saveUserCollection(userId, 'ordens', items);
}

export async function removeOrder(userId: string | undefined, id: string) {
  if (!userId) return;
  return removeUserRecord(userId, 'ordens', id);
}
