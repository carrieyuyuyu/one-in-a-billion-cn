import { PACK_MAP } from '../data/packs';
import { buildEverStatsFromCards, createEmptyEverStats, isValidEverStats } from '../data/trophies';
import * as kv from './kv';
import { CardMeta, EverStats, MarketOffer, PackId, PersonCard, SaveState } from '../types/game';
import {
  RARITY_ORDER,
  addXpToProgress,
  collectedCardMeta,
  loadCard,
  packCardSnapshot,
  restoreCollectedCard,
  validatedCardSnapshot
} from './generator';
import { CAREER_MODEL_VERSION } from '../data/occupationModel';
import { HAPPINESS_MODEL_VERSION } from './happiness';
import { mulberry32, pickOne, randomSeed } from './rng';
import { isFamousId, isValidPersonId, legacyNameForPerson, parseKey, v1NameForPerson } from './universe';
import { isBlockedNamesake } from '../data/blockedNames';
import { NAME_MODEL_VERSION, rememberPersonName, validPersonName } from '../data/names';
import type { PersonName } from '../data/names';
import { CARD_ROW_BYTES, activeCardIndex, base64ToBytes, bytesToBase64 } from './cardIndex';

/** 已移出名人库的在世人物，若旧存档曾抽到，加载时自动清除并落盘 */
const REMOVED_LIVING_FAMOUS_NAMES = new Set(['屠呦呦', '樊锦诗', '张桂梅']);

const STORAGE_KEY = 'huaxia_10b_universe_v5';
const KEY_CHUNK_PREFIX = `${STORAGE_KEY}:kc:`;
const FUSED_CHUNK_PREFIX = `${STORAGE_KEY}:fc:`;
const CHUNK_SIZE = 2000;

const OLD_STORAGE_KEYS = [
  'huaxia_10b_universe_v4',
  'huaxia_10b_universe_v3',
  'huaxia_10b_cards_v2',
  'huaxia_1b_cards_v1',
  'huaxia_10b_cards_v2_backup'
];
/** 启动时需要载入内存的全部存档 key */
const NAMESAKE_KEY = 'huaxia_10b_namesake';
const THEME_KEY = 'huaxia_10b_theme';
export const SAVE_STORAGE_KEYS = [STORAGE_KEY, `${STORAGE_KEY}_before_career_v2`, NAMESAKE_KEY, THEME_KEY, ...OLD_STORAGE_KEYS];

const { kvFlush, kvGet, kvRemove, kvSet } = kv;
type CardStoreApi = {
  kvCardStoreReady?: () => boolean;
  kvGetAllCards?: () => ReadonlyMap<string, string>;
  kvPatchCards?: (puts: Array<[string, string]>, deletes: string[]) => void;
};
const cardStore = kv as CardStoreApi;

/** 已同步到 IndexedDB `cards` 分表的元数据引用追踪，用于 O(1) 增量 diff */
const syncedStoreKeys = new Set<string>();
const syncedCardMetaRef = new Map<string, CardMeta>();
const syncedCardPresent = new Map<string, boolean>();
/** 已同步到 IndexedDB `kv` 表的分块缓存，用于 O(1) 只写尾巴分块 */
let syncedKeyChunks: string[][] = [];
let syncedFusedChunks: string[][] = [];
let lastSavedMetaObj: Record<string, CardMeta> | null = null;
let trackedMetaObj: Record<string, CardMeta> | null = null;
const dirtyMetaHints = new Set<string>();

/** 供高频抽卡/融卡路径登记发生变更的 cardMeta key，免去百万卡时遍历整张 cardMeta 对象 */
export function trackCardMetaMutation(
  nextMeta: Record<string, CardMeta>,
  prevMeta: Record<string, CardMeta>,
  changedKeys: Iterable<string>
): Record<string, CardMeta> {
  if (prevMeta === lastSavedMetaObj || prevMeta === trackedMetaObj) {
    for (const k of changedKeys) dirtyMetaHints.add(k);
    trackedMetaObj = nextMeta;
  } else {
    trackedMetaObj = null;
    dirtyMetaHints.clear();
  }
  return nextMeta;
}

function fastParseKeySyntax(key: string): { id: number; age: number } | null {
  const sep = key.indexOf(':');
  if (sep <= 0 || sep >= key.length - 1) return null;
  const id = Number(key.slice(0, sep));
  const age = Number(key.slice(sep + 1));
  if (!Number.isSafeInteger(age) || age < 0 || age > 9999) return null;
  if (!isValidPersonId(id)) return null;
  return { id, age };
}

function resetSyncedState(): void {
  syncedStoreKeys.clear();
  syncedCardMetaRef.clear();
  syncedCardPresent.clear();
  syncedKeyChunks = [];
  syncedFusedChunks = [];
  lastSavedMetaObj = null;
  trackedMetaObj = null;
  dirtyMetaHints.clear();
}

/**
 * 判断一张新抽到的卡片是否需要持久化冻结快照与 CardMeta：
 * - SR / SSR / UR 高稀卡、历史名人、异彩闪卡、同名卡、赠送卡、非基础包卡、收藏卡、旧姓名模型卡全部冻结保存。
 * - 占速刷总量 ~94% 的基础包普通 N / R 卡与 loadCard(key) 100% 确定性一致，免存快照以节省 90%+ 内存与磁盘。
 */
export function shouldFreezeCard(card: PersonCard, meta: CardMeta, isFavorite = false): boolean {
  if (card.rarity === 'SR' || card.rarity === 'SSR' || card.rarity === 'UR') return true;
  if (card.isFamous || card.isFoil) return true;
  if (meta.namesake || card.namesake) return true;
  if (meta.gifted || card.gifted) return true;
  if (meta.packId !== 'standard') return true;
  if (isFavorite) return true;
  if ((card.nameVersion ?? NAME_MODEL_VERSION) !== NAME_MODEL_VERSION) return true;
  return false;
}

function serializeCardMetaEntry(m: CardMeta, isPresent: boolean): Record<string, unknown> | null {
  if (isPresent) {
    if (m.snapshot) {
      return {
        packId: m.packId,
        drawnAt: m.drawnAt,
        ...(m.gifted ? { gifted: true } : {}),
        ...(m.namesake ? { namesake: m.namesake } : {}),
        snapshot: packCardSnapshot(m.snapshot)
      };
    }
    return m as unknown as Record<string, unknown>;
  }
  if (m.namesake || m.gifted) {
    return {
      packId: m.packId,
      drawnAt: m.drawnAt,
      ...(m.gifted ? { gifted: true } : {}),
      ...(m.namesake ? { namesake: m.namesake } : {})
    };
  }
  return null;
}

interface KeyChunkPayload {
  /** 时间正序（旧 -> 新）的一批卡片 key */
  k: string[];
  /** 对应的 14*k.length 字节紧凑二进制索引（Base64） */
  b?: string;
}

type PersistedSave = Partial<SaveState> & {
  /** 仅存不在 keys 中的历史已融卡 key，避免与 keys 重复存储 */
  fusedOnlyKeys?: string[];
  /** 主进度是否已把 cardMeta 拆分到 IndexedDB 独立卡片表 */
  cardStoreSplit?: boolean;
  /** 在持卡列表分块总数（启用分块时主进度 keys 置空） */
  keyChunkCount?: number;
  /** 已融卡差集分块总数 */
  fusedChunkCount?: number;
};

export interface NamesakePref {
  name: string | null;
  gender: '男' | '女' | null;
}
/** 同名包上次输入的名字与性别，下次打开直接沿用，玩家想换时再改 */
export function loadNamesakePref(): NamesakePref {
  try {
    const raw = JSON.parse(kvGet(NAMESAKE_KEY) ?? 'null');
    const name = typeof raw?.name === 'string' ? raw.name.trim().slice(0, 20) : '';
    const gender = raw?.gender === '男' || raw?.gender === '女' ? raw.gender : null;
    return { name: name && !isBlockedNamesake(name) ? name : null, gender };
  } catch {
    return { name: null, gender: null };
  }
}
export function saveNamesakePref(pref: NamesakePref): void {
  kvSet(NAMESAKE_KEY, JSON.stringify(pref));
}
const MARKET_DURATION_MS = 15 * 60 * 1000;

export const INITIAL_INVENTORY: Record<PackId, number> = {
  standard: 999,
  rare: 2,
  famous: 0,
  gold: 0,
  prehistoric: 1,
  namesake: 1
};

export function generateMarketOffers(seed: number): MarketOffer[] {
  const rng = mulberry32(seed);
  const slots: Array<{ packId: PackId; tag: string; min: number; max: number }> = [
    { packId: 'rare', tag: '精选', min: 2, max: 4 },
    { packId: 'famous', tag: '名人', min: 1, max: 2 },
    { packId: 'prehistoric', tag: '远古', min: 2, max: 5 },
    { packId: 'namesake', tag: '同名', min: 1, max: 1 },
    { packId: 'gold', tag: '黄金', min: 1, max: 1 }
  ];

  return slots.map((s) => ({
    packId: s.packId,
    count: s.min + Math.floor(rng() * (s.max - s.min + 1)),
    claimed: false,
    tag: s.tag
  }));
}

export function createInitialSave(): SaveState {
  const now = Date.now();
  const marketSeed = randomSeed();
  return {
    version: 5,
    happinessModelVersion: HAPPINESS_MODEL_VERSION,
    careerModelVersion: CAREER_MODEL_VERSION,
    nameModelVersion: NAME_MODEL_VERSION,
    personNames: {},
    xp: 0,
    level: 1,
    draws: 0,
    chestsAvailable: 0,
    keys: [],
    cardMeta: {},
    favorites: [],
    packInventory: { ...INITIAL_INVENTORY },
    selectedPack: 'standard',
    muted: false,
    gachaSfxMuted: false,
    reduceFlashAndShake: false,
    marketSeed,
    marketExpiresAt: now + MARKET_DURATION_MS,
    marketFreeClaimed: false,
    marketOffers: generateMarketOffers(marketSeed),
    unlockedTrophies: {},
    everOwnedKeys: [],
    everStats: createEmptyEverStats(),
    fusions: 0,
    homeRegion: null,
    luckGauge: 0,
    claimedTrophyGrades: {},
    claimedBonds: [],
    claimedFullBios: []
  };
}

function readInventory(raw: unknown): Record<PackId, number> {
  const inv: Record<PackId, number> = { ...INITIAL_INVENTORY };
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(inv) as PackId[]) {
      const v = (raw as Record<string, unknown>)[k];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) inv[k] = Math.floor(v);
    }
  }
  inv.standard = 999;
  return inv;
}

function readOffers(raw: unknown, seed: unknown, fallback: MarketOffer[]): MarketOffer[] {
  if (!Array.isArray(raw) || !raw.every((o) => o && PACK_MAP[(o as MarketOffer).packId])) return fallback;
  const saved = raw as MarketOffer[];
  // 旧存档的货架少了新加的礼包：按原种子重建，并沿用已领取状态，避免重复领取
  const base = typeof seed === 'number' && Number.isFinite(seed) ? generateMarketOffers(seed) : fallback;
  if (saved.length === base.length) return saved;
  return base.map((o) => {
    const old = saved.find((x) => x.packId === o.packId);
    return old ? { ...o, count: Number(old.count) || o.count, claimed: old.claimed === true } : o;
  });
}

export function loadSave(): SaveState {
  resetSyncedState();
  activeCardIndex.reset();
  try {
    const raw = kvGet(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as PersistedSave;
    const fresh = createInitialSave();

    const rawCardStore = cardStore.kvCardStoreReady?.() ? cardStore.kvGetAllCards?.() : undefined;
    const rawMetaByKey = new Map<string, CardMeta>();
    const fromCardStore = new Set<string>();
    for (const [k, m] of Object.entries(parsed.cardMeta ?? {})) {
      if (m && typeof m === 'object') rawMetaByKey.set(k, m as CardMeta);
    }
    if (rawCardStore) {
      for (const [k, rawEntry] of rawCardStore) {
        syncedStoreKeys.add(k);
        try {
          const decoded = JSON.parse(rawEntry) as CardMeta;
          if (decoded && typeof decoded === 'object') {
            rawMetaByKey.set(k, decoded);
            fromCardStore.add(k);
          }
        } catch {
          /* 单条损坏的卡片记录不阻塞整份存档读取，后续由 loadCard 自动补建 */
        }
      }
    }

    // 读取在持卡列表（优先从分块恢复，兼容内联 keys）
    const loadedKeyChunks: Array<{ k: string[]; bytes: Uint8Array | null }> = [];
    let rawKeys: string[] = [];
    const hasKeyChunks = Number.isSafeInteger(parsed.keyChunkCount) && (parsed.keyChunkCount as number) >= 0;
    if (hasKeyChunks) {
      const count = parsed.keyChunkCount as number;
      const chronoAll: string[] = [];
      for (let c = 0; c < count; c++) {
        const chunkRaw = kvGet(`${KEY_CHUNK_PREFIX}${c}`);
        if (!chunkRaw) continue;
        const chunkObj = JSON.parse(chunkRaw) as KeyChunkPayload;
        if (!Array.isArray(chunkObj?.k)) continue;
        const bytes = typeof chunkObj.b === 'string' ? base64ToBytes(chunkObj.b) : null;
        const validBytes = bytes && bytes.length === chunkObj.k.length * CARD_ROW_BYTES ? bytes : null;
        loadedKeyChunks.push({ k: chunkObj.k, bytes: validBytes });
        for (let i = 0; i < chunkObj.k.length; i++) chronoAll.push(chunkObj.k[i]);
      }
      rawKeys = chronoAll.reverse();
    } else if (Array.isArray(parsed.keys)) {
      rawKeys = parsed.keys;
    }

    // 读取已融历史卡差集（优先从分块恢复，兼容内联 fusedOnlyKeys / everOwnedKeys）
    let rawFusedOnly: string[] = [];
    const loadedFusedChunks: string[][] = [];
    const hasFusedChunks = Number.isSafeInteger(parsed.fusedChunkCount) && (parsed.fusedChunkCount as number) >= 0;
    if (hasFusedChunks) {
      const count = parsed.fusedChunkCount as number;
      for (let c = 0; c < count; c++) {
        const chunkRaw = kvGet(`${FUSED_CHUNK_PREFIX}${c}`);
        if (!chunkRaw) continue;
        const arr = JSON.parse(chunkRaw) as string[];
        if (!Array.isArray(arr)) continue;
        loadedFusedChunks.push(arr);
        for (let i = 0; i < arr.length; i++) rawFusedOnly.push(arr[i]);
      }
    } else if (Array.isArray(parsed.fusedOnlyKeys)) {
      rawFusedOnly = parsed.fusedOnlyKeys;
    }
    const rawEverOwnedKeys = Array.isArray(parsed.everOwnedKeys) ? parsed.everOwnedKeys : [];

    const isRemovedLivingFamous = (k: string): boolean => {
      // 分块存档使用 O(1) 语法+ID 范围校验，避免百万张普通卡冷启动逐张重算 identityOf(id)
      const parsedKey = hasKeyChunks ? fastParseKeySyntax(k) : parseKey(k);
      if (!parsedKey) return true;
      if (isFamousId(parsedKey.id)) {
        if (hasKeyChunks && !parseKey(k)) return true;
        const savedName = parsed.personNames?.[String(parsedKey.id)]?.name;
        if (savedName && REMOVED_LIVING_FAMOUS_NAMES.has(savedName)) return true;
        const snap = validatedCardSnapshot(rawMetaByKey.get(k)?.snapshot, k);
        if (snap?.name && REMOVED_LIVING_FAMOUS_NAMES.has(snap.name)) return true;
      }
      return false;
    };

    const keys = [...new Set(rawKeys.filter((k): k is string => typeof k === 'string' && !isRemovedLivingFamous(k)))];
    const combinedHistorical = [...rawFusedOnly, ...rawEverOwnedKeys].filter(
      (k): k is string => typeof k === 'string' && !isRemovedLivingFamous(k)
    );
    const everOwnedKeys = [...new Set([...keys, ...combinedHistorical])];
    const prunedRemoved =
      keys.length < rawKeys.length ||
      combinedHistorical.length < rawFusedOnly.length + rawEverOwnedKeys.length;
    const present = new Set(keys);
    const historical = new Set(everOwnedKeys);
    const favorites = Array.isArray(parsed.favorites) ? parsed.favorites.filter((k) => present.has(k)) : [];
    const favSet = new Set(favorites);

    const cardMeta: Record<string, CardMeta> = {};
    const mutatedMetaKeys = new Set<string>();
    for (const [k, m] of rawMetaByKey) {
      if (historical.has(k) && m && PACK_MAP[m.packId]) {
        const namesakeRaw = typeof m.namesake === 'string' ? m.namesake.trim().slice(0, 20) : '';
        const namesake = namesakeRaw && !isBlockedNamesake(namesakeRaw) ? namesakeRaw : undefined;
        const gifted = m.gifted === true || undefined;
        if (present.has(k)) {
          const snapshot = validatedCardSnapshot(m.snapshot, k);
          const rating = m.rating && RARITY_ORDER.includes(m.rating.rarity)
            && Number.isFinite(m.rating.score) && m.rating.score >= 0
            && Number.isSafeInteger(m.rating.rankNumber) && m.rating.rankNumber >= 1 && m.rating.rankNumber <= 10_000_000_000
            ? m.rating
            : (snapshot ? { rarity: snapshot.rarity, score: snapshot.score, rankNumber: snapshot.rankNumber } : undefined);
          cardMeta[k] = { packId: m.packId, drawnAt: Number(m.drawnAt) || 0, gifted, namesake, rating, snapshot };
        } else if (namesake || gifted) {
          cardMeta[k] = { packId: m.packId, drawnAt: Number(m.drawnAt) || 0, gifted, namesake };
          if (m.snapshot) mutatedMetaKeys.add(k);
        }
      }
    }

    // 仅对有冻结元数据、旧姓名模型或显式保存过人名的卡片恢复人名记忆；当前模型免快照普通卡无需全量遍历
    const personNames: Record<string, PersonName> = {};
    const isLegacyNameSave = parsed.nameModelVersion !== NAME_MODEL_VERSION;
    if (isLegacyNameSave) {
      for (const key of keys) {
        const id = parseKey(key)!.id;
        if (personNames[String(id)]) continue;
        const saved = parsed.personNames?.[String(id)];
        const frozen = cardMeta[key]?.snapshot;
        let name: PersonName;
        if (validPersonName(saved)) {
          name = saved;
        } else if (frozen?.name) {
          name = { name: frozen.name, kind: frozen.nameKind ?? 'formal', version: frozen.nameVersion ?? 1 };
        } else if (parsed.nameModelVersion === 1) {
          name = v1NameForPerson(id);
        } else {
          name = legacyNameForPerson(id);
        }
        personNames[String(id)] = rememberPersonName(id, name, true);
      }
    } else {
      for (const [pidStr, saved] of Object.entries(parsed.personNames ?? {})) {
        const pid = Number(pidStr);
        if (Number.isSafeInteger(pid) && validPersonName(saved)) {
          personNames[pidStr] = rememberPersonName(pid, saved, true);
        }
      }
      for (const [key, meta] of Object.entries(cardMeta)) {
        if (!present.has(key)) continue;
        const parsedKey = fastParseKeySyntax(key);
        if (!parsedKey) continue;
        const id = parsedKey.id;
        if (personNames[String(id)]) continue;
        const frozen = meta.snapshot;
        if (frozen?.name) {
          const name: PersonName = {
            name: frozen.name,
            kind: frozen.nameKind ?? 'formal',
            version: frozen.nameVersion ?? NAME_MODEL_VERSION
          };
          personNames[String(id)] = rememberPersonName(id, name, true);
        }
      }
    }

    for (const [key, meta] of Object.entries(cardMeta)) {
      if (!present.has(key) || !meta?.snapshot) continue;
      const parsedKey = fastParseKeySyntax(key);
      if (!parsedKey) continue;
      const id = parsedKey.id;
      const name = personNames[String(id)];
      const latestFamousWish = isFamousId(id) ? loadCard(key)?.wish : undefined;
      const nameChanged = Boolean(
        name &&
        (meta.snapshot.name !== name.name ||
          (meta.snapshot.nameKind ?? 'formal') !== name.kind ||
          (meta.snapshot.nameVersion ?? 1) !== name.version)
      );
      const wishChanged = Boolean(latestFamousWish && meta.snapshot.wish !== latestFamousWish);
      if (nameChanged || wishChanged) {
        meta.snapshot = {
          ...meta.snapshot,
          ...(name ? { name: name.name, nameKind: name.kind, nameVersion: name.version } : {}),
          ...(latestFamousWish ? { wish: latestFamousWish } : {})
        };
        mutatedMetaKeys.add(key);
      }
    }

    const backupKey = `${STORAGE_KEY}_before_career_v2`;
    const isCareerMigration = parsed.careerModelVersion !== CAREER_MODEL_VERSION;
    if (isCareerMigration) {
      try {
        if (!kvGet(backupKey)) kvSet(backupKey, raw);
      } catch { /* 备份失败不影响读取原存档。 */ }
    } else if (kvGet(backupKey) !== null) {
      kvRemove(backupKey);
    }

    if (isCareerMigration || isLegacyNameSave) {
      // 旧模型版本老存档升级：一次性重算并冻结所有持有卡
      for (const key of keys) {
        const meta = cardMeta[key] ?? { packId: 'standard' as const, drawnAt: 0 };
        const card = loadCard(key);
        if (card) {
          cardMeta[key] = collectedCardMeta(card, meta);
          mutatedMetaKeys.add(key);
        }
      }
    } else {
      // 当前模型版本：仅对已有 cardMeta 但缺 snapshot 的条目，或收藏卡补齐冻结快照
      for (const [key, meta] of Object.entries(cardMeta)) {
        if (!present.has(key) || meta.snapshot) continue;
        const card = loadCard(key);
        if (card && shouldFreezeCard(card, meta, favSet.has(key))) {
          cardMeta[key] = collectedCardMeta(card, meta);
          mutatedMetaKeys.add(key);
        }
      }
      for (const favKey of favorites) {
        if (!cardMeta[favKey]?.snapshot) {
          const card = loadCard(favKey);
          if (card) {
            cardMeta[favKey] = collectedCardMeta(card, cardMeta[favKey] ?? { packId: 'standard', drawnAt: 0 });
            mutatedMetaKeys.add(favKey);
          }
        }
      }
    }

    // 极速装填运行时紧凑索引 activeCardIndex
    if (hasKeyChunks && !isCareerMigration && !isLegacyNameSave) {
      for (const chunk of loadedKeyChunks) {
        const { k: cKeys, bytes } = chunk;
        for (let i = 0; i < cKeys.length; i++) {
          const key = cKeys[i];
          if (!present.has(key)) continue;
          if (bytes && !mutatedMetaKeys.has(key)) {
            activeCardIndex.addRawRow(key, bytes, i * CARD_ROW_BYTES);
          } else {
            const card = restoreCollectedCard(key, cardMeta[key]);
            if (card) activeCardIndex.addCard(card);
          }
        }
      }
      // 若有少量未在 chunk 中的异常补遗 key
      for (let i = keys.length - 1; i >= 0; i--) {
        const key = keys[i];
        if (!activeCardIndex.has(key)) {
          const card = restoreCollectedCard(key, cardMeta[key]);
          if (card) activeCardIndex.addCard(card);
        }
      }
      if (!prunedRemoved && mutatedMetaKeys.size === 0 && loadedKeyChunks.every((c) => c.bytes !== null && c.k.length <= CHUNK_SIZE)) {
        syncedKeyChunks = loadedKeyChunks.map((c) => c.k.slice());
      }
    } else {
      // 按时间正序（旧 -> 新）装入索引
      for (let i = keys.length - 1; i >= 0; i--) {
        const key = keys[i];
        const card = restoreCollectedCard(key, cardMeta[key]);
        if (card) activeCardIndex.addCard(card);
      }
    }

    if (hasFusedChunks && !prunedRemoved) {
      syncedFusedChunks = loadedFusedChunks.map((c) => c.slice());
    }

    // 登记已经原样存在于 IndexedDB `cards` 分表的条目，后续保存时实现 O(1) 增量同步
    if (rawCardStore) {
      let allClean = mutatedMetaKeys.size === 0;
      for (const [k, m] of Object.entries(cardMeta)) {
        if (fromCardStore.has(k) && !mutatedMetaKeys.has(k)) {
          syncedCardMetaRef.set(k, m);
          syncedCardPresent.set(k, present.has(k));
        } else {
          allClean = false;
        }
      }
      if (allClean && syncedStoreKeys.size === Object.keys(cardMeta).length) {
        lastSavedMetaObj = cardMeta;
        trackedMetaObj = cardMeta;
      }
    }

    // 恢复或首次构建增量奖杯统计 EverStats
    let everStats: EverStats;
    if (!prunedRemoved && isValidEverStats(parsed.everStats) && parsed.everStats.totalEver === everOwnedKeys.length) {
      everStats = parsed.everStats;
    } else {
      const rebuiltCards: PersonCard[] = [];
      for (const k of everOwnedKeys) {
        const c = restoreCollectedCard(k, cardMeta[k]);
        if (c) rebuiltCards.push(c);
      }
      everStats = buildEverStatsFromCards(rebuiltCards, cardMeta);
    }

    const inv = readInventory(parsed.packInventory);
    const selectedPack: PackId =
      parsed.selectedPack && PACK_MAP[parsed.selectedPack] && (parsed.selectedPack === 'standard' || inv[parsed.selectedPack] > 0)
        ? parsed.selectedPack
        : 'standard';
    const rawLevel = Number.isSafeInteger(parsed.level) && (parsed.level as number) >= 1 ? (parsed.level as number) : 1;
    const rawChests =
      Number.isSafeInteger(parsed.chestsAvailable) && (parsed.chestsAvailable as number) >= 0
        ? (parsed.chestsAvailable as number)
        : 0;
    const rawXp = Number.isFinite(parsed.xp)
      ? Math.max(0, Math.min(10_000_000, Math.floor(Number(parsed.xp))))
      : 0;
    const rolledProgress = addXpToProgress(0, rawLevel, rawChests, rawXp);
    const claimedTrophyGrades: Record<string, number> = {};
    if (parsed.claimedTrophyGrades && typeof parsed.claimedTrophyGrades === 'object') {
      for (const [tid, g] of Object.entries(parsed.claimedTrophyGrades)) {
        if (typeof g === 'number' && Number.isFinite(g) && g >= 1) {
          claimedTrophyGrades[tid] = Math.min(5, Math.floor(g));
        }
      }
    }
    const claimedBonds = Array.isArray(parsed.claimedBonds)
      ? [...new Set(parsed.claimedBonds.filter((x): x is string => typeof x === 'string'))]
      : [];
    const claimedFullBios = Array.isArray(parsed.claimedFullBios)
      ? [...new Set(parsed.claimedFullBios.filter((x): x is string => typeof x === 'string'))]
      : [];
    const luckGauge = Number.isFinite(parsed.luckGauge)
      ? Math.max(0, Math.min(99, Math.floor(Number(parsed.luckGauge))))
      : 0;

    const merged: SaveState = {
      ...fresh,
      ...parsed,
      version: 5,
      happinessModelVersion: HAPPINESS_MODEL_VERSION,
      careerModelVersion: CAREER_MODEL_VERSION,
      nameModelVersion: NAME_MODEL_VERSION,
      personNames,
      level: rolledProgress.level,
      xp: rolledProgress.xp,
      chestsAvailable: rolledProgress.chests,
      keys,
      cardMeta,
      favorites,
      packInventory: inv,
      selectedPack,
      unlockedTrophies: { ...(parsed.unlockedTrophies || {}) },
      marketOffers: readOffers(parsed.marketOffers, parsed.marketSeed, fresh.marketOffers),
      everOwnedKeys,
      everStats,
      fusions: Number.isFinite(parsed.fusions) ? Math.max(0, Math.floor(Number(parsed.fusions))) : 0,
      homeRegion: parsed.homeRegion ?? null,
      gachaSfxMuted: parsed.gachaSfxMuted === true,
      reduceFlashAndShake: parsed.reduceFlashAndShake === true,
      luckGauge,
      claimedTrophyGrades,
      claimedBonds,
      claimedFullBios
    };
    const result = refreshMarketIfNeeded(merged);
    if (prunedRemoved) saveGame(result);
    return result;
  } catch {
    return createInitialSave();
  }
}

function syncKeyChunks(keys: readonly string[], cardMeta: Record<string, CardMeta>): number {
  const total = keys.length;
  const chunkCount = Math.ceil(total / CHUNK_SIZE);

  for (let c = 0; c < chunkCount; c++) {
    const start = c * CHUNK_SIZE;
    const len = Math.min(CHUNK_SIZE, total - start);
    const prev = syncedKeyChunks[c];
    let unchanged = Boolean(prev && prev.length === len);
    if (unchanged && prev) {
      for (let j = 0; j < len; j++) {
        if (prev[j] !== keys[total - 1 - (start + j)]) {
          unchanged = false;
          break;
        }
      }
    }
    if (unchanged) continue;

    const chunkKeys = new Array<string>(len);
    for (let j = 0; j < len; j++) {
      const k = keys[total - 1 - (start + j)];
      chunkKeys[j] = k;
      if (!activeCardIndex.has(k)) {
        const card = restoreCollectedCard(k, cardMeta[k]);
        if (card) activeCardIndex.addCard(card);
      }
    }
    const rows = activeCardIndex.exportRowsForKeys(chunkKeys);
    const payload: KeyChunkPayload = rows
      ? { k: chunkKeys, b: bytesToBase64(rows) }
      : { k: chunkKeys };
    kvSet(`${KEY_CHUNK_PREFIX}${c}`, JSON.stringify(payload));
    syncedKeyChunks[c] = chunkKeys;
  }

  for (let c = chunkCount; c < syncedKeyChunks.length; c++) {
    kvRemove(`${KEY_CHUNK_PREFIX}${c}`);
  }
  syncedKeyChunks.length = chunkCount;
  return chunkCount;
}

function syncFusedChunks(fusedOnlyKeys: readonly string[]): number {
  const total = fusedOnlyKeys.length;
  const chunkCount = Math.ceil(total / CHUNK_SIZE);

  for (let c = 0; c < chunkCount; c++) {
    const start = c * CHUNK_SIZE;
    const len = Math.min(CHUNK_SIZE, total - start);
    const prev = syncedFusedChunks[c];
    let unchanged = Boolean(prev && prev.length === len);
    if (unchanged && prev) {
      for (let j = 0; j < len; j++) {
        if (prev[j] !== fusedOnlyKeys[start + j]) {
          unchanged = false;
          break;
        }
      }
    }
    if (unchanged) continue;

    const chunk = fusedOnlyKeys.slice(start, start + len);
    kvSet(`${FUSED_CHUNK_PREFIX}${c}`, JSON.stringify(chunk));
    syncedFusedChunks[c] = chunk;
  }

  for (let c = chunkCount; c < syncedFusedChunks.length; c++) {
    kvRemove(`${FUSED_CHUNK_PREFIX}${c}`);
  }
  syncedFusedChunks.length = chunkCount;
  return chunkCount;
}

export function saveGame(state: SaveState): void {
  try {
    // 若 activeCardIndex 已与 state.keys 同步，直接复用其 O(1) 哈希表，省去百万级 new Set(state.keys)
    const indexAligned = activeCardIndex.size === state.keys.length;
    const isPresentKey = indexAligned
      ? (k: string) => activeCardIndex.has(k)
      : (() => {
          const s = new Set(state.keys);
          return (k: string) => s.has(k);
        })();

    // 仅持久化不在 keys 中的历史已融卡差集；零融卡时直接短路 O(1)
    const fusedOnlyKeys: string[] = [];
    const everList = state.everOwnedKeys ?? [];
    if (everList.length > state.keys.length || !indexAligned) {
      for (let i = 0; i < everList.length; i++) {
        const k = everList[i];
        if (!isPresentKey(k)) fusedOnlyKeys.push(k);
      }
    }

    // 当前姓名模型版本的在持卡人名已冻结在 cs4 快照或确定性规则内，仅保留历史模型版本的人名记录
    const compactPersonNames: Record<string, PersonName> = {};
    if (state.personNames) {
      const legacyEntries = Object.entries(state.personNames).filter(
        ([, pname]) => pname && pname.version !== NAME_MODEL_VERSION
      );
      if (legacyEntries.length > 0) {
        const presentPersonIds = new Set<string>();
        for (const k of state.keys) {
          const sep = k.indexOf(':');
          if (sep > 0) presentPersonIds.add(k.slice(0, sep));
        }
        for (const [pid, pname] of legacyEntries) {
          if (presentPersonIds.has(pid)) compactPersonNames[pid] = pname;
        }
      }
    }

    if (cardStore.kvCardStoreReady?.() && cardStore.kvPatchCards) {
      const puts: Array<[string, string]> = [];
      const deletes: string[] = [];

      if (state.cardMeta !== lastSavedMetaObj) {
        if (state.cardMeta === trackedMetaObj && dirtyMetaHints.size > 0) {
          // O(|dirty|) 增量快路径：只检查本次实际改动过的少量 key
          for (const k of dirtyMetaHints) {
            const m = state.cardMeta[k];
            const isPresent = Boolean(m && isPresentKey(k));
            const shouldKeep = Boolean(m && (isPresent || m.namesake || m.gifted));
            if (shouldKeep && m) {
              if (
                syncedCardMetaRef.get(k) !== m ||
                syncedCardPresent.get(k) !== isPresent ||
                !syncedStoreKeys.has(k)
              ) {
                const entry = serializeCardMetaEntry(m, isPresent);
                if (entry) {
                  puts.push([k, JSON.stringify(entry)]);
                  syncedCardMetaRef.set(k, m);
                  syncedCardPresent.set(k, isPresent);
                  syncedStoreKeys.add(k);
                }
              }
            } else if (syncedStoreKeys.has(k)) {
              deletes.push(k);
              syncedStoreKeys.delete(k);
              syncedCardMetaRef.delete(k);
              syncedCardPresent.delete(k);
            }
          }
        } else {
          // 全量对齐回退路径（首次迁移或未经过 trackCardMetaMutation 的外部更新）
          const activeKeys = new Set<string>();
          for (const [k, m] of Object.entries(state.cardMeta)) {
            if (!m) continue;
            const isPresent = isPresentKey(k);
            if (!isPresent && !m.namesake && !m.gifted) continue;
            activeKeys.add(k);
            if (
              syncedCardMetaRef.get(k) !== m ||
              syncedCardPresent.get(k) !== isPresent ||
              !syncedStoreKeys.has(k)
            ) {
              const entry = serializeCardMetaEntry(m, isPresent);
              if (entry) {
                puts.push([k, JSON.stringify(entry)]);
                syncedCardMetaRef.set(k, m);
                syncedCardPresent.set(k, isPresent);
                syncedStoreKeys.add(k);
              }
            }
          }
          for (const k of syncedStoreKeys) {
            if (!activeKeys.has(k)) {
              deletes.push(k);
              syncedStoreKeys.delete(k);
              syncedCardMetaRef.delete(k);
              syncedCardPresent.delete(k);
            }
          }
        }
        lastSavedMetaObj = state.cardMeta;
        trackedMetaObj = state.cardMeta;
        dirtyMetaHints.clear();
      }

      if (puts.length > 0 || deletes.length > 0) {
        cardStore.kvPatchCards(puts, deletes);
      }

      const keyChunkCount = syncKeyChunks(state.keys, state.cardMeta);
      const fusedChunkCount = syncFusedChunks(fusedOnlyKeys);

      const { everOwnedKeys: _dropEver, cardMeta: _dropMeta, keys: _dropKeys, ...restState } = state;
      const payload: PersistedSave = {
        ...restState,
        cardStoreSplit: true,
        keyChunkCount,
        fusedChunkCount,
        keys: [],
        cardMeta: {},
        personNames: compactPersonNames
      };
      kvSet(STORAGE_KEY, JSON.stringify(payload));
      return;
    }

    // 单 JSON 回退模式（小红书小工具版或禁用 IndexedDB 的浏览器）
    const compactCardMeta: Record<string, unknown> = {};
    for (const [k, m] of Object.entries(state.cardMeta)) {
      if (!m) continue;
      const entry = serializeCardMetaEntry(m, isPresentKey(k));
      if (entry) compactCardMeta[k] = entry;
    }

    const { everOwnedKeys: _dropEver, ...restState } = state;
    const payload = {
      ...restState,
      cardMeta: compactCardMeta,
      ...(fusedOnlyKeys.length > 0 ? { fusedOnlyKeys } : {}),
      personNames: compactPersonNames
    };
    kvSet(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 保存 key 与职业快照；写入失败（隐私模式等）时忽略
  }
}

export function refreshMarketIfNeeded(state: SaveState): SaveState {
  const now = Date.now();
  if (now < state.marketExpiresAt) return state;
  const seed = randomSeed();
  return {
    ...state,
    marketSeed: seed,
    marketExpiresAt: now + MARKET_DURATION_MS,
    marketFreeClaimed: false,
    marketOffers: generateMarketOffers(seed)
  };
}

export function rollChestReward(rng: () => number): { packId: PackId; count: number } {
  const options: Array<{ packId: PackId; count: number }> = [
    { packId: 'gold', count: 1 },
    { packId: 'famous', count: 1 },
    { packId: 'prehistoric', count: 2 },
    { packId: 'namesake', count: 1 },
    { packId: 'rare', count: 2 }
  ];
  return pickOne(options, rng);
}

/** 首次挂载前清理旧版存档并立即落盘。须在 hydrateKv 之后 await 完成。 */
export async function resetLegacyStorageOnce(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const hasCurrent = kvGet(STORAGE_KEY) !== null;
    const hasOld = OLD_STORAGE_KEYS.some((k) => kvGet(k) !== null);
    if (hasCurrent || !hasOld) return;
    for (const k of OLD_STORAGE_KEYS) kvRemove(k);
    saveGame(createInitialSave());
    // The container has static startup content in #root before React mounts.
    // Initialization does not require a reload; finish its writes before mounting.
    await kvFlush();
  } catch {
    // 隐私模式等场景忽略
  }
}
