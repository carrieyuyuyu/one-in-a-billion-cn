/**
 * 同步读写的键值层：启动时载入内存，之后读内存、写内存并同步写入 localStorage。
 * 存储后端由这里决定；其他构建可以用同样的导出替换本模块。
 */

const mem = new Map<string, string>();

/** 启动时调用一次：把需要的 key 载入内存。必须在首次 kvGet 前 await 完成。 */
export async function hydrateKv(keys: string[]): Promise<void> {
  for (const k of keys) {
    try {
      const v = localStorage.getItem(k);
      if (v !== null) mem.set(k, v);
    } catch {
      /* 隐私模式等场景忽略 */
    }
  }
}

/** 存档是否会真正持久化 */
export function kvPersistent(): boolean {
  return true;
}

export function kvGet(key: string): string | null {
  const v = mem.get(key);
  return v === undefined ? null : v;
}

/** localStorage 为同步写入，没有待落盘的数据 */
export function kvFlush(): Promise<void> {
  return Promise.resolve();
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* 写入失败（隐私模式、配额）时忽略 */
  }
}

export function kvSet(key: string, value: string): void {
  if (mem.get(key) === value) return;
  mem.set(key, value);
  write(key, value);
}

export function kvRemove(key: string): void {
  if (!mem.has(key)) return;
  mem.delete(key);
  write(key, null);
}
