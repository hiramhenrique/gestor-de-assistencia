import { collection, deleteDoc, doc, onSnapshot, writeBatch } from 'firebase/firestore';
import { repairDuplicateIds } from '../utils/ids';
import { db } from './firebase';
import { stableStringify } from './records';

export const USER_COLLECTIONS = [
  'clientes', 'funcionarios', 'ordens', 'formularios', 'orcamentos', 'estoque', 'vendas', 'despesas',
] as const;

export type UserCollectionName = (typeof USER_COLLECTIONS)[number];

type UserRecord = { id: string };

/**
 * Cada registro é um documento em lojas/{conta}/{coleção}. A chave do documento é aleatória e separada
 * do código visível (OS-0004), para que dois aparelhos cadastrando juntos nunca sobrescrevam um ao outro.
 */
interface SavedRecord {
  key: string;
  position: number;
  content: string;
}

interface CollectionStore {
  items: UserRecord[];
  saved: Map<string, SavedRecord>;
  isReady: boolean;
  ready: Promise<void>;
  listeners: Set<(items: UserRecord[]) => void>;
  stop: () => void;
}

const POSITION_FIELD = '_posicao';
const BATCH_LIMIT = 400;

const stores = new Map<string, CollectionStore>();
const errorListeners = new Set<(error: unknown) => void>();

function reportError(error: unknown) {
  console.error('Erro ao sincronizar com a nuvem:', error);
  errorListeners.forEach((listener) => listener(error));
}

/** Avisa quando a nuvem recusa uma leitura ou gravação. Ficar sem internet não é erro. */
export function subscribeSyncErrors(listener: (error: unknown) => void) {
  errorListeners.add(listener);
  return () => { errorListeners.delete(listener); };
}

function getCollectionRef(userId: string, name: UserCollectionName) {
  return collection(db, 'lojas', userId, name);
}

function getStore(userId: string, name: UserCollectionName): CollectionStore {
  const storeKey = `${userId}:${name}`;
  const existing = stores.get(storeKey);
  if (existing) return existing;

  let markReady: () => void = () => undefined;
  let markFailed: (error: unknown) => void = () => undefined;
  const ready = new Promise<void>((resolve, reject) => {
    markReady = resolve;
    markFailed = reject;
  });
  ready.catch(() => undefined);

  const store: CollectionStore = {
    items: [], saved: new Map(), isReady: false, ready, listeners: new Set(), stop: () => undefined,
  };
  stores.set(storeKey, store);

  store.stop = onSnapshot(getCollectionRef(userId, name), (snapshot) => {
    const records = snapshot.docs
      .map((entry) => {
        const { [POSITION_FIELD]: position, ...item } = entry.data();
        return { key: entry.id, position: Number(position) || 0, item: item as UserRecord };
      })
      .sort((a, b) => b.position - a.position || (a.key < b.key ? 1 : -1));

    const original = records.map((record) => record.item);
    const items = repairDuplicateIds(original);

    store.items = items;
    store.saved = new Map(records.map((record, index) => [items[index].id, {
      key: record.key,
      position: record.position,
      content: stableStringify(record.item),
    }]));
    store.isReady = true;
    markReady();

    if (items !== original) void writeRecords(userId, name, items).catch(reportError);
    store.listeners.forEach((listener) => listener(items));
  }, (error) => {
    stores.delete(storeKey);
    markFailed(error);
    reportError(error);
  });

  return store;
}

/** Grava só o que mudou. A promessa termina quando a nuvem confirma (sem internet, ela fica pendente). */
async function writeRecords(userId: string, name: UserCollectionName, items: UserRecord[]) {
  const store = getStore(userId, name);
  if (!store.isReady) await store.ready;

  const collectionRef = getCollectionRef(userId, name);
  const newItems = items.filter((item) => !store.saved.has(item.id));
  const highest = Math.max(Date.now(), ...[...store.saved.values()].map((record) => record.position + 1));
  const changes: { key: string; data: Record<string, unknown> }[] = [];

  items.forEach((item) => {
    const content = stableStringify(item);
    const saved = store.saved.get(item.id);
    if (saved?.content === content) return;

    const key = saved?.key ?? doc(collectionRef).id;
    const position = saved?.position ?? highest + newItems.length - newItems.indexOf(item);
    store.saved.set(item.id, { key, position, content });
    changes.push({ key, data: { ...item, [POSITION_FIELD]: position } });
  });

  const commits: Promise<void>[] = [];
  for (let start = 0; start < changes.length; start += BATCH_LIMIT) {
    const batch = writeBatch(db);
    changes.slice(start, start + BATCH_LIMIT).forEach(({ key, data }) => batch.set(doc(collectionRef, key), data));
    commits.push(batch.commit());
  }
  await Promise.all(commits);
}

/** Espera a primeira leitura de todas as coleções. Falha se a nuvem recusar o acesso. */
export async function openUserData(userId: string) {
  await Promise.all(USER_COLLECTIONS.map((name) => getStore(userId, name).ready));
}

export function closeUserData() {
  stores.forEach((store) => store.stop());
  stores.clear();
}

export async function loadUserCollection<T extends UserRecord>(userId: string, name: UserCollectionName): Promise<T[]> {
  const store = getStore(userId, name);
  await store.ready;
  return store.items as T[];
}

/**
 * Salva registros novos ou alterados. Nunca apaga os que faltam na lista: eles podem ter sido
 * criados agora em outro aparelho. Para apagar, use removeUserRecord.
 */
export async function saveUserCollection<T extends UserRecord>(userId: string, name: UserCollectionName, items: T[]) {
  // Sem esperar a confirmação: a tela não pode travar quando a internet cai.
  void writeRecords(userId, name, items).catch(reportError);
}

export async function saveUserCollectionConfirmed<T extends UserRecord>(userId: string, name: UserCollectionName, items: T[]) {
  await writeRecords(userId, name, items);
}

export async function removeUserRecord(userId: string, name: UserCollectionName, id: string) {
  const store = getStore(userId, name);
  const saved = store.saved.get(id);
  if (!saved) return;
  store.saved.delete(id);
  void deleteDoc(doc(getCollectionRef(userId, name), saved.key)).catch(reportError);
}

export function subscribeUserCollection<T extends UserRecord>(
  userId: string,
  name: UserCollectionName,
  onChange: (items: T[]) => void,
) {
  const store = getStore(userId, name);
  const listener = onChange as (items: UserRecord[]) => void;
  store.listeners.add(listener);
  if (store.isReady) listener(store.items);

  return () => { store.listeners.delete(listener); };
}
