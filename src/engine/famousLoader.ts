import { FamousPersonDef } from '../types/game';
import { FAMOUS_POOL, isFamousReady, registerFamousPeople } from './universe';

let inflight: Promise<void> | null = null;
const loadedChunks = new Set<string>();

interface ChunkSpec {
  id: string;
  load: () => Promise<FamousPersonDef[]>;
}

const CHUNKS: ChunkSpec[] = [
  { id: 'core', load: () => import('../data/famous').then((m) => m.FAMOUS_CORE) },
  { id: 'chunk4', load: () => import('../data/famousChunk4').then((m) => m.FAMOUS_CHUNK_4) },
  { id: 'chunk3', load: () => import('../data/famousChunk3').then((m) => m.FAMOUS_CHUNK_3) },
  { id: 'chunk2', load: () => import('../data/famousChunk2').then((m) => m.FAMOUS_CHUNK_2) }
];

async function loadChunkWithRetry(spec: ChunkSpec, maxRetries = 4): Promise<boolean> {
  if (loadedChunks.has(spec.id)) return true;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const list = await spec.load();
      loadedChunks.add(spec.id);
      // 到达一片立刻增量注册，无需干等全部 4 片
      registerFamousPeople(list, false);
      return true;
    } catch {
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
  }
  return false;
}

/**
 * 后台异步分片加载历史名人库：
 * 1. 4 片并行拉取，任意一片到达立刻注册进名人池；
 * 2. 单片断流自动退避重试最多 4 次，且下次调用只重拉之前未成功的分片；
 * 3. 基础包/稀有包/远古包/同名包永不被阻塞。
 */
export function ensureFamousLoaded(): Promise<void> {
  if (isFamousReady()) return Promise.resolve();
  if (inflight) return inflight;

  const dbg = (msg: string) => {
    const fn = typeof window !== 'undefined'
      ? (window as Window & { __huaxiaDebugLog?: (m: string) => void }).__huaxiaDebugLog
      : undefined;
    if (typeof fn === 'function') fn(msg);
  };

  dbg('famousLoader: start 4 chunks');
  inflight = Promise.all(CHUNKS.map((spec) => loadChunkWithRetry(spec)))
    .then((results) => {
      const allOk = results.every(Boolean);
      if (allOk) {
        registerFamousPeople([], true);
        dbg(`famousLoader: ready (${FAMOUS_POOL.length})`);
      } else {
        dbg(`famousLoader: partial (${FAMOUS_POOL.length}), failed=${CHUNKS.filter((_, i) => !results[i]).map((c) => c.id).join(',')}`);
      }
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}
