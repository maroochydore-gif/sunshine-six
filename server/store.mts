// Storage layer. In Google Apps Script the data lives in a hidden "_db" tab of the Sunshine Six sheet
// (see gas-store.mts). Tests use the in-memory store below.

export interface KV {
  get(key: string): Promise<any | null>;
  set(key: string, val: any, opts?: { onlyIfNew?: boolean }): Promise<boolean>;
  del(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
  /** Files (photos, mission images) as base64. */
  getBin(key: string): Promise<{ b64: string; type: string } | null>;
  setBin(key: string, b64: string, type: string): Promise<void>;
}

export function memoryKV(): KV {
  const m = new Map<string, string>();
  const b = new Map<string, { b64: string; type: string }>();
  return {
    async get(k) {
      const v = m.get(k);
      return v === undefined ? null : JSON.parse(v);
    },
    async set(k, v, o) {
      if (o?.onlyIfNew && m.has(k)) return false;
      m.set(k, JSON.stringify(v));
      return true;
    },
    async del(k) {
      m.delete(k);
    },
    async list(p) {
      return [...m.keys()].filter((k) => k.startsWith(p)).sort();
    },
    async getBin(k) {
      return b.get(k) ?? null;
    },
    async setBin(k, d, t) {
      b.set(k, { b64: d, type: t });
    },
  };
}

let kv: KV | null = null;
export function setDB(store: KV) {
  kv = store;
}
export function db(): KV {
  if ((globalThis as any).__SS_KV) return (globalThis as any).__SS_KV;
  if (!kv) kv = memoryKV();
  return kv;
}

export async function getMany(keys: string[]): Promise<any[]> {
  const out: any[] = [];
  for (const k of keys) out.push(await db().get(k));
  return out;
}

export async function getPrefix<T = any>(prefix: string): Promise<T[]> {
  const keys = await db().list(prefix);
  return (await getMany(keys)).filter((x) => x !== null);
}
