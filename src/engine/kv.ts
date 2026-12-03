/**
 * 同步读写的键值层：启动时异步载入内存，之后读内存、写内存并异步落盘。
 *
 * - 网页版（默认构建）：localStorage。
 * - 小红书小工具版（vite --mode xhs）：只用容器 Storage（window.xhs.miniTool.setStorage 等，客户端 9.46+）。
 *   按小工具规范不回退到 localStorage / IndexedDB；接口缺失或失败时仅保存在内存，本次会话内可玩。
 *   单个 key 上限 1MB，超过时自动分片存放。
 */

interface StorageResult {
  errMsg?: string;
  data?: string | null;
}

interface MiniToolStorage {
  getLaunchOptions?: () => Promise<{ miniToolEnv?: { buildVersion?: number } }>;
  setStorage?: (opts: { key: string; data: string }) => Promise<StorageResult>;
  getStorage?: (opts: { key: string }) => Promise<StorageResult>;
  removeStorage?: (opts: { key: string }) => Promise<StorageResult>;
}

const IS_XHS = import.meta.env.MODE === 'xhs';
/** 单片最多字符数：中文 UTF-8 每字 3 字节，加 JSON 转义余量后仍远低于 1MB */
const CHUNK_CHARS = 200_000;
const WRITE_DELAY_MS = 400;

const mem = new Map<string, string>();
const dirty = new Set<string>();
let writeTimer: ReturnType<typeof setTimeout> | null = null;
let writing: Promise<void> = Promise.resolve();
let persistent = !IS_XHS;

/** A stalled native bridge must not keep the static startup screen forever. */
function withTimeout<T>(operation: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Storage timed out')), 4000);
    operation.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); }
    );
  });
}

function miniTool(): MiniToolStorage | null {
  const xhs = (window as unknown as { xhs?: { miniTool?: MiniToolStorage } }).xhs;
  const tool = xhs && xhs.miniTool;
  return tool && typeof tool.setStorage === 'function' && typeof tool.getStorage === 'function' ? tool : null;
}

/** 读取容器 Storage 中的一个原始 key；不存在（含 iOS 返回空串）时返回 null */
async function xhsRead(tool: MiniToolStorage, key: string): Promise<string | null> {
  const res = await withTimeout(tool.getStorage!({ key }));
  if (!res || res.errMsg !== 'getStorage:ok') throw new Error('Storage read failed');
  const raw = res && typeof res.data === 'string' ? res.data : null;
  if (!raw) return null;
  const value: unknown = JSON.parse(raw);
  if (typeof value !== 'string') throw new Error('Invalid saved data');
  return value;
}

async function xhsLoad(tool: MiniToolStorage, key: string): Promise<string | null> {
  const head = await xhsRead(tool, key);
  if (head === null) return null;
  // 分片头为 "\u0000chunks:n"，正文存于 key#0..key#n-1
  const m = /^\u0000chunks:(\d+)$/.exec(head);
  if (!m) return head;
  const parts: string[] = [];
  for (let i = 0; i < Number(m[1]); i++) {
    const part = await xhsRead(tool, `${key}#${i}`);
    if (part === null) return null;
    parts.push(part);
  }
  return parts.join('');
}

async function xhsSave(tool: MiniToolStorage, key: string, value: string | null): Promise<void> {
  const ok = (r: StorageResult | undefined) => {
    if (!r || (r.errMsg && !/:ok$/.test(r.errMsg))) throw new Error(r && r.errMsg ? r.errMsg : 'setStorage failed');
  };
  if (value === null) {
    if (tool.removeStorage) await tool.removeStorage({ key });
    return;
  }
  // data 只接受 JSON 字符串，因此统一 JSON.stringify 后写入
  if (value.length <= CHUNK_CHARS) {
    ok(await tool.setStorage!({ key, data: JSON.stringify(value) }));
    return;
  }
  const n = Math.ceil(value.length / CHUNK_CHARS);
  for (let i = 0; i < n; i++) {
    ok(await tool.setStorage!({ key: `${key}#${i}`, data: JSON.stringify(value.slice(i * CHUNK_CHARS, (i + 1) * CHUNK_CHARS)) }));
  }
  // 正文全部写完后再切换分片头，避免中途失败导致存档损坏
  ok(await tool.setStorage!({ key, data: JSON.stringify(`\u0000chunks:${n}`) }));
}

/** 启动时调用一次：把需要的 key 载入内存。必须在首次 kvGet 前 await 完成。 */
export async function hydrateKv(keys: string[]): Promise<void> {
  if (!IS_XHS) {
    for (const k of keys) {
      try {
        const v = localStorage.getItem(k);
        if (v !== null) mem.set(k, v);
      } catch {
        /* 隐私模式等场景忽略 */
      }
    }
    return;
  }
  const tool = miniTool();
  if (!tool) return; // 版本不足或非容器环境：仅内存
  try {
    const xhs = (window as unknown as { xhs?: { launchOptions?: { miniToolEnv?: { buildVersion?: number } } } }).xhs;
    let version = Number(xhs?.launchOptions?.miniToolEnv?.buildVersion) || 0;
    if (!version && tool.getLaunchOptions) {
      const options = await withTimeout(tool.getLaunchOptions());
      version = Number(options.miniToolEnv?.buildVersion) || 0;
    }
    if (Math.floor(version / 1000) < 9460) return;
    // Commit a complete read together; failure must not look like a partial save.
    const loaded = await Promise.all(keys.map(async (key) => [key, await xhsLoad(tool, key)] as const));
    for (const [key, value] of loaded) if (value !== null) mem.set(key, value);
    persistent = true;
  } catch {
    persistent = false;
  }
}

/** 存档是否会真正持久化（小工具版本不足时为 false） */
export function kvPersistent(): boolean {
  return persistent;
}

export function kvGet(key: string): string | null {
  const v = mem.get(key);
  return v === undefined ? null : v;
}

function flushLater() {
  if (writeTimer !== null) return;
  writeTimer = setTimeout(() => {
    writeTimer = null;
    void kvFlush();
  }, WRITE_DELAY_MS);
}

/** 立即把待写入的 key 落盘（页面隐藏时调用） */
export function kvFlush(): Promise<void> {
  if (writeTimer !== null) {
    clearTimeout(writeTimer);
    writeTimer = null;
  }
  if (!dirty.size) return writing;
  const keys = Array.from(dirty);
  dirty.clear();
  writing = writing.then(async () => {
    const tool = miniTool();
    if (!tool || !persistent) return;
    for (const k of keys) {
      try {
        await xhsSave(tool, k, kvGet(k));
      } catch {
        dirty.add(k); // 下次再试
      }
    }
  });
  return writing;
}

function webWrite(key: string, value: string | null) {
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
  if (!IS_XHS) return webWrite(key, value);
  dirty.add(key);
  flushLater();
}

export function kvRemove(key: string): void {
  if (!mem.has(key)) return;
  mem.delete(key);
  if (!IS_XHS) return webWrite(key, null);
  dirty.add(key);
  flushLater();
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void kvFlush();
  });
  window.addEventListener('pagehide', () => {
    void kvFlush();
  });
}
