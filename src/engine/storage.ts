import { PACK_MAP } from '../data/packs';
import { kvFlush, kvGet, kvRemove, kvSet } from './kv';
import { CardMeta, MarketOffer, PackId, SaveState } from '../types/game';
import { RARITY_ORDER, collectedCardMeta, loadCard, packCardSnapshot, validatedCardSnapshot, xpForLevel } from './generator';
import { CAREER_MODEL_VERSION } from '../data/occupationModel';
import { HAPPINESS_MODEL_VERSION } from './happiness';
import { mulberry32, pickOne, randomSeed } from './rng';
import { identityOf, isFamousId, legacyNameForPerson, parseKey, v1NameForPerson } from './universe';
import { isBlockedNamesake } from '../data/blockedNames';
import { NAME_MODEL_VERSION, rememberedPersonName, rememberPersonName, validPersonName } from '../data/names';
import type { PersonName } from '../data/names';

/** 已移出名人库的在世人物，若旧存档曾抽到，加载时自动清除并落盘 */
const REMOVED_LIVING_FAMOUS_NAMES = new Set(['屠呦呦', '樊锦诗', '张桂梅']);

const STORAGE_KEY = 'huaxia_10b_universe_v5';
const OLD_STORAGE_KEYS = [
  'huaxia_10b_universe_v4',
  'huaxia_10b_universe_v3',
  'huaxia_10b_cards_v2',
  'huaxia_1b_cards_v1',
  'huaxia_10b_cards_v2_backup'
];
/** 启动时需要载入内存的全部存档 key */
const NAMESAKE_KEY = 'huaxia_10b_namesake';
export const SAVE_STORAGE_KEYS = [STORAGE_KEY, `${STORAGE_KEY}_before_career_v2`, NAMESAKE_KEY, ...OLD_STORAGE_KEYS];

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
    fusions: 0,
    homeRegion: null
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
  try {
    const raw = kvGet(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const fresh = createInitialSave();
    const isRemovedLivingFamous = (k: string): boolean => {
      const parsedKey = parseKey(k);
      if (!parsedKey) return true;
      if (isFamousId(parsedKey.id)) {
        const savedName = parsed.personNames?.[String(parsedKey.id)]?.name;
        if (savedName && REMOVED_LIVING_FAMOUS_NAMES.has(savedName)) return true;
        const snap = validatedCardSnapshot(parsed.cardMeta?.[k]?.snapshot, k);
        if (snap?.name && REMOVED_LIVING_FAMOUS_NAMES.has(snap.name)) return true;
      }
      return false;
    };
    const rawKeys = Array.isArray(parsed.keys) ? parsed.keys : [];
    const rawEverOwnedKeys = Array.isArray(parsed.everOwnedKeys) ? parsed.everOwnedKeys : [];
    const keys = [...new Set(rawKeys.filter((k): k is string => typeof k === 'string' && !isRemovedLivingFamous(k)))];
    const everOwnedKeys = [...new Set([...keys, ...rawEverOwnedKeys.filter((k): k is string => typeof k === 'string' && !isRemovedLivingFamous(k))])];
    const prunedRemoved = keys.length < rawKeys.length || everOwnedKeys.length < rawEverOwnedKeys.length;
    const present = new Set(keys);
    const historical = new Set(everOwnedKeys);
    const cardMeta: Record<string, CardMeta> = {};
    for (const [k, m] of Object.entries(parsed.cardMeta ?? {})) {
      if (historical.has(k) && m && PACK_MAP[m.packId]) {
        const rating = m.rating && RARITY_ORDER.includes(m.rating.rarity)
          && Number.isFinite(m.rating.score) && m.rating.score >= 0
          && Number.isSafeInteger(m.rating.rankNumber) && m.rating.rankNumber >= 1 && m.rating.rankNumber <= 10_000_000_000
          ? m.rating : undefined;
        const namesakeRaw = typeof m.namesake === 'string' ? m.namesake.trim().slice(0, 20) : '';
        const namesake = namesakeRaw && !isBlockedNamesake(namesakeRaw) ? namesakeRaw : undefined;
        cardMeta[k] = { packId: m.packId, drawnAt: Number(m.drawnAt) || 0, gifted: m.gifted === true || undefined, namesake, rating, snapshot: validatedCardSnapshot(m.snapshot, k) };
      }
    }
    const personNames: Record<string, PersonName> = {};
    for (const key of everOwnedKeys) {
      const id = parseKey(key)!.id;
      if (personNames[String(id)]) continue;
      const saved = parsed.personNames?.[String(id)];
      const frozen = cardMeta[key]?.snapshot;
      let name: PersonName;
      if (validPersonName(saved)) {
        name = saved;
      } else if (frozen?.name) {
        name = { name: frozen.name, kind: frozen.nameKind ?? 'formal', version: frozen.nameVersion ?? 1 };
      } else if (parsed.nameModelVersion === NAME_MODEL_VERSION) {
        const cached = rememberedPersonName(id);
        if (cached) {
          name = cached;
        } else {
          const identity = identityOf(id);
          name = { name: identity.name, kind: identity.nameKind ?? 'formal', version: identity.nameVersion ?? NAME_MODEL_VERSION };
        }
      } else if (parsed.nameModelVersion === 1) {
        name = v1NameForPerson(id);
      } else {
        name = legacyNameForPerson(id);
      }
      personNames[String(id)] = rememberPersonName(id, name, true);
    }
    for (const key of everOwnedKeys) {
      const meta = cardMeta[key];
      const id = parseKey(key)!.id;
      const name = personNames[String(id)];
      if (meta?.snapshot) {
        const latestFamousWish = identityOf(id).famous ? loadCard(key)?.wish : undefined;
        meta.snapshot = {
          ...meta.snapshot,
          name: name.name,
          nameKind: name.kind,
          nameVersion: name.version,
          ...(latestFamousWish ? { wish: latestFamousWish } : {})
        };
      }
    }
    if (parsed.careerModelVersion !== CAREER_MODEL_VERSION) {
      try {
        const backupKey = `${STORAGE_KEY}_before_career_v2`;
        if (!kvGet(backupKey)) kvSet(backupKey, raw);
      } catch { /* 备份失败不影响读取原存档。 */ }
    }
    // 按用户选择一次性重算旧卡，后续加职业不再改写已收集卡。
    for (const key of everOwnedKeys) {
      const meta = cardMeta[key] ?? { packId: 'standard' as const, drawnAt: 0 };
      if (parsed.careerModelVersion !== CAREER_MODEL_VERSION || !meta.snapshot) {
        const card = loadCard(key);
        if (card) cardMeta[key] = collectedCardMeta(card, meta);
      }
    }
    const inv = readInventory(parsed.packInventory);
    const selectedPack: PackId =
      parsed.selectedPack && PACK_MAP[parsed.selectedPack] && (parsed.selectedPack === 'standard' || inv[parsed.selectedPack] > 0)
        ? parsed.selectedPack
        : 'standard';
    const level = Number.isSafeInteger(parsed.level) && (parsed.level as number) >= 1 ? (parsed.level as number) : 1;
    const merged: SaveState = {
      ...fresh,
      ...parsed,
      version: 5,
      happinessModelVersion: HAPPINESS_MODEL_VERSION,
      careerModelVersion: CAREER_MODEL_VERSION,
      nameModelVersion: NAME_MODEL_VERSION,
      personNames,
      level,
      xp: Number.isFinite(parsed.xp) ? Math.max(0, Math.min(xpForLevel(level) - 1, Number(parsed.xp))) : 0,
      keys,
      cardMeta,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((k) => present.has(k)) : [],
      packInventory: inv,
      selectedPack,
      unlockedTrophies: { ...(parsed.unlockedTrophies || {}) },
      marketOffers: readOffers(parsed.marketOffers, parsed.marketSeed, fresh.marketOffers),
      everOwnedKeys,
      fusions: Number.isFinite(parsed.fusions) ? Math.max(0, Math.floor(Number(parsed.fusions))) : 0,
      homeRegion: parsed.homeRegion ?? null,
      gachaSfxMuted: parsed.gachaSfxMuted === true,
      reduceFlashAndShake: parsed.reduceFlashAndShake === true
    };
    const result = refreshMarketIfNeeded(merged);
    if (prunedRemoved) saveGame(result);
    return result;
  } catch {
    return createInitialSave();
  }
}

export function saveGame(state: SaveState): void {
  try {
    kvSet(STORAGE_KEY, JSON.stringify(state, (key, value) => key === 'snapshot' && value ? packCardSnapshot(value) : value));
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
