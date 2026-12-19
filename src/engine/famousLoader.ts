import { FamousPersonDef } from '../types/game';
import { isFamousReady, registerFamousPeople } from './universe';

let inflight: Promise<void> | null = null;

async function loadWithRetry<T>(loader: () => Promise<T>, label: string, maxRetries = 4): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await loader();
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries) {
        const delay = 500 * (attempt + 1);
        await new Promise((r) => setTimeout(r, delay));
      }
    }
  }
  throw new Error(`famous chunk ${label} failed: ${String(lastErr)}`);
}

/**
 * 后台异步分片加载历史名人库（4 个独立小分片并行拉取 + 单片断流自动重试），
 * 避免 1.5MB+ 名人数据阻塞首屏渲染。按与历史版本完全一致的顺序注册以保持存档编号不变。
 */
export function ensureFamousLoaded(): Promise<void> {
  if (isFamousReady()) return Promise.resolve();
  if (inflight) return inflight;

  const dbg = (msg: string) => {
    const fn = (typeof window !== 'undefined' ? (window as Window & { __huaxiaDebugLog?: (m: string) => void }).__huaxiaDebugLog : undefined);
    if (typeof fn === 'function') fn(msg);
  };

  dbg('famousLoader: start 4 chunks');
  inflight = Promise.all([
    loadWithRetry(() => import('../data/famous').then((m) => m.FAMOUS_CORE), 'core'),
    loadWithRetry(() => import('../data/famousChunk2').then((m) => m.FAMOUS_CHUNK_2), 'chunk2'),
    loadWithRetry(() => import('../data/famousChunk3').then((m) => m.FAMOUS_CHUNK_3), 'chunk3'),
    loadWithRetry(() => import('../data/famousChunk4').then((m) => m.FAMOUS_CHUNK_4), 'chunk4')
  ])
    .then(([c1, c2, c3, c4]) => {
      const merged: FamousPersonDef[] = [...c1, ...c2, ...c3, ...c4];
      registerFamousPeople(merged);
      dbg(`famousLoader: ready (${merged.length})`);
    })
    .catch((err) => {
      inflight = null;
      dbg('famousLoader: failed ' + String(err));
      throw err;
    });

  return inflight;
}
