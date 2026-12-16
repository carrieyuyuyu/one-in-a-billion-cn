/**
 * 网页版同步读写的键值层：
 * 启动时异步载入内存，之后同步读内存、写内存并持久化到 IndexedDB。
 *
 * - 使用 IndexedDB v2 双表结构：
 *   1. `kv` 表：存放主进度与轻量配置。
 *   2. `cards` 表：按卡片 key 独立存放每张卡的压缩元数据与冻结快照，支持单事务增量 put/delete。
 * - 首次升级时自动将旧 localStorage 存档无损复制到 IndexedDB，并保留 localStorage 原件作为应急备份。
 * - 当 IndexedDB 不可用（隐私模式或极旧浏览器）时自动回退到 localStorage。
 */

const DB_NAME = 'huaxia_10b_kv_v1';
const STORE_NAME = 'kv';
const CARD_STORE_NAME = 'cards';
const DB_VERSION = 2;
const IDB_TIMEOUT_MS = 6000;
const BASE_RETRY_DELAY_MS = 400;
const MAX_RETRY_DELAY_MS = 30_000;

const mem = new Map<string, string>();
const dirty = new Set<string>();
const cardMem = new Map<string, string>();
const dirtyCardKeys = new Set<string>();

let db: IDBDatabase | null = null;
let backend: 'idb' | 'localStorage' | 'memory' = 'localStorage';
let persistent = true;
let scheduled = false;
let flushing = false;
let writeChain: Promise<void> = Promise.resolve();
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let retryDelay = BASE_RETRY_DELAY_MS;

function lsGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function lsSet(key: string, value: string): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function lsRemove(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch {
    /* 隐私模式等场景忽略 */
  }
}

function withTimeout<T>(promise: Promise<T>, ms = IDB_TIMEOUT_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('IndexedDB timed out')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function openDatabase(): Promise<IDBDatabase> {
  return withTimeout(
    new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      let req: IDBOpenDBRequest;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (err) {
        reject(err);
        return;
      }
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
        if (!database.objectStoreNames.contains(CARD_STORE_NAME)) {
          database.createObjectStore(CARD_STORE_NAME);
        }
      };
      req.onsuccess = () => {
        const database = req.result;
        database.onversionchange = () => {
          database.close();
          if (db === database) db = null;
        };
        database.onclose = () => {
          if (db === database) db = null;
        };
        resolve(database);
      };
      req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
      req.onblocked = () => reject(new Error('IndexedDB open blocked'));
    })
  );
}

async function ensureDb(): Promise<IDBDatabase> {
  if (db) return db;
  db = await openDatabase();
  return db;
}

function idbReadAll(
  database: IDBDatabase,
  keys: string[]
): Promise<{ kvMap: Map<string, string>; cardsMap: Map<string, string> }> {
  return withTimeout(
    new Promise((resolve, reject) => {
      const kvMap = new Map<string, string>();
      const cardsMap = new Map<string, string>();
      const hasCardsStore = database.objectStoreNames.contains(CARD_STORE_NAME);
      const stores = hasCardsStore ? [STORE_NAME, CARD_STORE_NAME] : [STORE_NAME];
      const tx = database.transaction(stores, 'readonly');

      const kvStore = tx.objectStore(STORE_NAME);
      if (typeof kvStore.getAllKeys === 'function' && typeof kvStore.getAll === 'function') {
        let allKvKeys: IDBValidKey[] | null = null;
        let allKvVals: unknown[] | null = null;
        const finishKv = () => {
          if (!allKvKeys || !allKvVals) return;
          const len = Math.min(allKvKeys.length, allKvVals.length);
          for (let i = 0; i < len; i++) {
            const k = allKvKeys[i];
            const v = allKvVals[i];
            if (typeof k === 'string' && typeof v === 'string') kvMap.set(k, v);
          }
        };
        const kReq = kvStore.getAllKeys();
        kReq.onsuccess = () => {
          allKvKeys = kReq.result;
          finishKv();
        };
        const vReq = kvStore.getAll();
        vReq.onsuccess = () => {
          allKvVals = vReq.result;
          finishKv();
        };
      } else if (typeof kvStore.openCursor === 'function') {
        const cursorReq = kvStore.openCursor();
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (!cursor) return;
          if (typeof cursor.key === 'string' && typeof cursor.value === 'string') {
            kvMap.set(cursor.key, cursor.value);
          }
          cursor.continue();
        };
      } else {
        for (const key of keys) {
          const req = kvStore.get(key);
          req.onsuccess = () => {
            if (typeof req.result === 'string') kvMap.set(key, req.result);
          };
        }
      }

      if (hasCardsStore) {
        const cardStore = tx.objectStore(CARD_STORE_NAME);
        if (typeof cardStore.getAllKeys === 'function' && typeof cardStore.getAll === 'function') {
          let allKeys: IDBValidKey[] | null = null;
          let allVals: unknown[] | null = null;
          const finishCards = () => {
            if (!allKeys || !allVals) return;
            const len = Math.min(allKeys.length, allVals.length);
            for (let i = 0; i < len; i++) {
              const k = allKeys[i];
              const v = allVals[i];
              if (typeof k === 'string' && typeof v === 'string') cardsMap.set(k, v);
            }
          };
          const keysReq = cardStore.getAllKeys();
          keysReq.onsuccess = () => {
            allKeys = keysReq.result;
            finishCards();
          };
          const valsReq = cardStore.getAll();
          valsReq.onsuccess = () => {
            allVals = valsReq.result;
            finishCards();
          };
        } else {
          const cursorReq = cardStore.openCursor();
          cursorReq.onsuccess = () => {
            const cursor = cursorReq.result;
            if (!cursor) return;
            if (typeof cursor.key === 'string' && typeof cursor.value === 'string') {
              cardsMap.set(cursor.key, cursor.value);
            }
            cursor.continue();
          };
        }
      }

      tx.oncomplete = () => resolve({ kvMap, cardsMap });
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB read failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB read aborted'));
    })
  );
}

function idbCommit(
  database: IDBDatabase,
  kvEntries: Array<[string, string | null]>,
  cardEntries: Array<[string, string | null]>
): Promise<void> {
  return withTimeout(
    new Promise<void>((resolve, reject) => {
      if (kvEntries.length === 0 && cardEntries.length === 0) {
        resolve();
        return;
      }
      const stores: string[] = [];
      if (kvEntries.length > 0) stores.push(STORE_NAME);
      if (cardEntries.length > 0) stores.push(CARD_STORE_NAME);
      const tx = database.transaction(stores, 'readwrite');

      if (kvEntries.length > 0) {
        const kvStore = tx.objectStore(STORE_NAME);
        for (const [key, value] of kvEntries) {
          if (value === null) kvStore.delete(key);
          else kvStore.put(value, key);
        }
      }
      if (cardEntries.length > 0) {
        const cardStore = tx.objectStore(CARD_STORE_NAME);
        for (const [key, value] of cardEntries) {
          if (value === null) cardStore.delete(key);
          else cardStore.put(value, key);
        }
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write aborted'));
    })
  );
}

function scheduleRetry(): void {
  if (retryTimer !== null) return;
  const delay = retryDelay;
  retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY_MS);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void kvFlush();
  }, delay);
}

function scheduleMicroFlush(): void {
  if (scheduled || flushing) return;
  scheduled = true;
  Promise.resolve().then(() => {
    scheduled = false;
    void kvFlush();
  });
}

/** 启动时调用一次：把需要的 key 与卡片分表载入内存。必须在首次 kvGet 前 await 完成。 */
export async function hydrateKv(keys: string[]): Promise<void> {
  const lsMap = new Map<string, string>();
  for (const k of keys) {
    const v = lsGet(k);
    if (v !== null) lsMap.set(k, v);
  }

  try {
    const database = await ensureDb();
    const { kvMap, cardsMap } = await idbReadAll(database, keys);
    const toMigrate: Array<[string, string]> = [];

    for (const [k, v] of kvMap) {
      mem.set(k, v);
    }
    for (const k of keys) {
      if (!kvMap.has(k) && lsMap.has(k)) {
        const v = lsMap.get(k)!;
        mem.set(k, v);
        toMigrate.push([k, v]);
      }
    }

    for (const [k, v] of cardsMap) {
      cardMem.set(k, v);
    }

    if (toMigrate.length > 0) {
      // 仅复制到 IndexedDB，不删除 localStorage 原件，作为回滚或极端降级时的应急备份
      await idbCommit(database, toMigrate, []);
    }

    backend = 'idb';
    persistent = true;
    return;
  } catch {
    db = null;
  }

  // IndexedDB 不可用时回退到 localStorage
  for (const [k, v] of lsMap) {
    mem.set(k, v);
  }
  backend = typeof localStorage !== 'undefined' ? 'localStorage' : 'memory';
  persistent = backend === 'localStorage';
}

/** 存档是否会真正持久化 */
export function kvPersistent(): boolean {
  return persistent;
}

/** 是否已启用独立的 IndexedDB 卡片增量分表 */
export function kvCardStoreReady(): boolean {
  return backend === 'idb';
}

/** 返回已载入内存的全部卡片分表记录（只读视图） */
export function kvGetAllCards(): ReadonlyMap<string, string> {
  return cardMem;
}

/** 增量更新/删除卡片分表，与主进度在同一个 IndexedDB 事务内原子提交 */
export function kvPatchCards(puts: Array<[string, string]>, deletes: string[]): void {
  if (backend !== 'idb') return;
  let changed = false;
  for (const [key, value] of puts) {
    if (cardMem.get(key) === value) continue;
    cardMem.set(key, value);
    dirtyCardKeys.add(key);
    changed = true;
  }
  for (const key of deletes) {
    if (!cardMem.has(key)) continue;
    cardMem.delete(key);
    dirtyCardKeys.add(key);
    changed = true;
  }
  if (changed) scheduleMicroFlush();
}

export function kvGet(key: string): string | null {
  const v = mem.get(key);
  return v === undefined ? null : v;
}

/** 将待写入的 key 与卡片分表增量原子刷入持久化存储（页面隐藏或启动清理前调用） */
export function kvFlush(): Promise<void> {
  if (retryTimer !== null) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  if (backend !== 'idb' || (dirty.size === 0 && dirtyCardKeys.size === 0)) return writeChain;

  writeChain = writeChain.then(async () => {
    flushing = true;
    try {
      while ((dirty.size > 0 || dirtyCardKeys.size > 0) && backend === 'idb') {
        const batchKvKeys = Array.from(dirty);
        dirty.clear();
        const batchCardKeys = Array.from(dirtyCardKeys);
        dirtyCardKeys.clear();

        const kvEntries: Array<[string, string | null]> = batchKvKeys.map((k) => [
          k,
          mem.has(k) ? mem.get(k)! : null
        ]);
        const cardEntries: Array<[string, string | null]> = batchCardKeys.map((k) => [
          k,
          cardMem.has(k) ? cardMem.get(k)! : null
        ]);

        try {
          const database = await ensureDb();
          await idbCommit(database, kvEntries, cardEntries);
          retryDelay = BASE_RETRY_DELAY_MS;
          persistent = true;
        } catch {
          db = null;
          for (const k of batchKvKeys) dirty.add(k);
          for (const k of batchCardKeys) dirtyCardKeys.add(k);
          scheduleRetry();
          break;
        }
      }
    } finally {
      flushing = false;
    }
  });

  return writeChain;
}

export function kvSet(key: string, value: string): void {
  if (mem.get(key) === value) return;
  mem.set(key, value);
  if (backend === 'idb') {
    dirty.add(key);
    scheduleMicroFlush();
    return;
  }
  if (backend === 'localStorage') {
    persistent = lsSet(key, value);
  }
}

export function kvRemove(key: string): void {
  if (!mem.has(key)) return;
  mem.delete(key);
  if (backend === 'idb') {
    dirty.add(key);
    scheduleMicroFlush();
    lsRemove(key);
    return;
  }
  if (backend === 'localStorage') {
    lsRemove(key);
  }
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void kvFlush();
  });
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pagehide', () => {
    void kvFlush();
  });
}
