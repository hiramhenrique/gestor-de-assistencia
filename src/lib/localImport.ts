import { loadUserCollection, removeUserRecord, saveUserCollectionConfirmed, USER_COLLECTIONS, type UserCollectionName } from './userData';
import { mergeRecords } from './records';
import { repairDuplicateIds } from '../utils/ids';

/** Dados das versões que guardavam tudo no navegador, ou de um arquivo de backup. */
export interface ImportSource {
  id: string;
  label: string;
  email: string;
  collections: Partial<Record<UserCollectionName, { id: string }[]>>;
}

interface LocalUser {
  id: string;
  fullName?: string;
  email?: string;
  password?: string;
}

const USERS_KEY = 'at_users';
const IMPORTED_KEY = 'at_importados';

const COLLECTION_LABELS: Record<UserCollectionName, string> = {
  ordens: 'O.S.',
  clientes: 'clientes',
  estoque: 'produtos',
  vendas: 'vendas',
  orcamentos: 'itens de orçamento',
  funcionarios: 'funcionários',
  despesas: 'despesas',
  formularios: 'formulários',
};

function parseList<T>(raw: string | null | undefined): T[] {
  try {
    const parsed = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed) ? parsed as T[] : [];
  } catch {
    return [];
  }
}

const onlyRecords = (items: unknown[]) => items.filter(
  (item): item is { id: string } => typeof (item as { id?: unknown } | null)?.id === 'string',
);

/** Agrupa por conta as chaves "at_data:{conta}:{coleção}". */
function sourcesFromEntries(entries: Record<string, string>): ImportSource[] {
  const users = parseList<LocalUser>(entries[USERS_KEY]);
  const sources = new Map<string, ImportSource>();

  Object.entries(entries).forEach(([key, value]) => {
    const match = key.match(/^at_data:(.+):([a-z]+)$/);
    const name = USER_COLLECTIONS.find((item) => item === match?.[2]);
    if (!match || !name) return;

    const records = onlyRecords(parseList(value));
    if (records.length === 0) return;

    const user = users.find((item) => item.id === match[1]);
    const source = sources.get(match[1]) ?? {
      id: match[1],
      label: user?.fullName || user?.email || 'Conta sem nome',
      email: user?.email?.trim().toLowerCase() ?? '',
      collections: {},
    };
    source.collections[name] = records;
    sources.set(match[1], source);
  });

  return [...sources.values()];
}

export function describeSource(source: ImportSource): string {
  return (Object.keys(COLLECTION_LABELS) as UserCollectionName[])
    .filter((name) => source.collections[name]?.length)
    .map((name) => `${source.collections[name]?.length} ${COLLECTION_LABELS[name]}`)
    .join(', ') || 'nenhum registro';
}

/** Contas com dados neste navegador que ainda não foram enviadas para a nuvem. */
export function findLocalSources(): ImportSource[] {
  const imported = new Set(parseList<string>(localStorage.getItem(IMPORTED_KEY)));
  const entries: Record<string, string> = {};
  Object.keys(localStorage)
    .filter((key) => key.startsWith('at_'))
    .forEach((key) => { entries[key] = localStorage.getItem(key) ?? ''; });
  return sourcesFromEntries(entries).filter((source) => !imported.has(source.id));
}

/** Confere e-mail e senha de uma conta das versões antigas, para criar a conta na nuvem com os mesmos dados. */
export function findLocalAccount(email: string, password: string) {
  return parseList<LocalUser>(localStorage.getItem(USERS_KEY)).find(
    (user) => user.password === password && user.email?.trim().toLowerCase() === email,
  ) ?? null;
}

/** Os registros continuam no navegador por segurança; só a senha gravada sem proteção é apagada. */
export function markLocalSourceImported(sourceId: string) {
  const imported = parseList<string>(localStorage.getItem(IMPORTED_KEY));
  localStorage.setItem(IMPORTED_KEY, JSON.stringify([...new Set([...imported, sourceId])]));
  const users = parseList<LocalUser>(localStorage.getItem(USERS_KEY));
  localStorage.setItem(USERS_KEY, JSON.stringify(
    users.map((user) => (user.id === sourceId ? { ...user, password: undefined } : user)),
  ));
}

export function parseBackup(raw: string): ImportSource[] {
  let parsed: {
    app?: string;
    version?: number;
    localStorageData?: Record<string, string>;
    collections?: Record<string, unknown>;
  } | null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('O arquivo não é um backup deste sistema.');
  }
  if (parsed?.app !== 'assistencia-tecnica') throw new Error('O arquivo não é um backup deste sistema.');

  let sources: ImportSource[] = [];
  if (parsed.version === 1 && parsed.localStorageData) {
    sources = sourcesFromEntries(parsed.localStorageData);
  } else if (parsed.version === 2 && parsed.collections) {
    const collections: ImportSource['collections'] = {};
    for (const name of USER_COLLECTIONS) {
      const items = parsed.collections[name];
      if (Array.isArray(items)) collections[name] = onlyRecords(items);
    }
    sources = [{ id: 'backup', label: 'Backup da nuvem', email: '', collections }];
  }

  if (!sources.some((source) => Object.values(source.collections).some((items) => items?.length))) {
    throw new Error('Este backup não tem nenhum registro para restaurar.');
  }
  return sources;
}

export async function exportBackup(userId: string) {
  const collections = Object.fromEntries(await Promise.all(
    USER_COLLECTIONS.map(async (name) => [name, await loadUserCollection(userId, name)] as const),
  ));
  return JSON.stringify({ version: 2, app: 'assistencia-tecnica', exportedAt: new Date().toISOString(), collections }, null, 2);
}

/** "juntar" mantém os registros atuais; "substituir" deixa a nuvem igual à origem. */
export async function importSource(userId: string, source: ImportSource, mode: 'juntar' | 'substituir') {
  const work = USER_COLLECTIONS.map(async (name) => {
    const incoming = repairDuplicateIds(source.collections[name] ?? []);
    const current = await loadUserCollection(userId, name);

    if (mode === 'juntar') {
      await saveUserCollectionConfirmed(userId, name, mergeRecords(current, incoming));
      return;
    }

    // Primeiro grava e só depois apaga, para uma falha no meio nunca deixar a loja sem dados.
    await saveUserCollectionConfirmed(userId, name, incoming);
    const keep = new Set(incoming.map((item) => item.id));
    await Promise.all(current.filter((item) => !keep.has(item.id)).map((item) => removeUserRecord(userId, name, item.id)));
  });

  const timeout = new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new Error('A nuvem não confirmou o envio. Verifique a internet e tente de novo.')), 30000);
  });
  await Promise.race([Promise.all(work), timeout]);
}
