import { PACK_MAP } from '../data/packs';
import { CardMeta, MarketOffer, PackId, SaveState } from '../types/game';
import { RARITY_ORDER, collectedCardMeta, loadCard, packCardSnapshot, validatedCardSnapshot, xpForLevel } from './generator';
import { CAREER_MODEL_VERSION } from '../data/occupationModel';
import { HAPPINESS_MODEL_VERSION } from './happiness';
import { mulberry32, pickOne, randomSeed } from './rng';
import { identityOf, legacyNameForPerson, parseKey } from './universe';
import { NAME_MODEL_VERSION, rememberedPersonName, rememberPersonName, validPersonName } from '../data/names';
import type { PersonName } from '../data/names';

const STORAGE_KEY = 'huaxia_10b_universe_v5';
const OLD_STORAGE_KEYS = [
  'huaxia_10b_universe_v4',
  'huaxia_10b_universe_v3',
  'huaxia_10b_cards_v2',
  'huaxia_1b_cards_v1',
  'huaxia_10b_cards_v2_backup'
];
const MARKET_DURATION_MS = 15 * 60 * 1000;
let resetting = false;

export const INITIAL_INVENTORY: Record<PackId, number> = {
  standard: 999,
  rare: 2,
  famous: 0,
  gold: 0,
  prehistoric: 1
};

export function generateMarketOffers(seed: number): MarketOffer[] {
  const rng = mulberry32(seed);
  const slots: Array<{ packId: PackId; tag: string; min: number; max: number }> = [
    { packId: 'rare', tag: '精选', min: 2, max: 4 },
    { packId: 'famous', tag: '名人', min: 1, max: 2 },
    { packId: 'prehistoric', tag: '远古', min: 2, max: 5 },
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

function readOffers(raw: unknown, fallback: MarketOffer[]): MarketOffer[] {
  return Array.isArray(raw) && raw.length === 4 && raw.every((o) => o && PACK_MAP[(o as MarketOffer).packId])
    ? (raw as MarketOffer[])
    : fallback;
}

export function loadSave(): SaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const fresh = createInitialSave();
    const keys = Array.isArray(parsed.keys)
      ? [...new Set(parsed.keys.filter((k): k is string => typeof k === 'string' && parseKey(k) !== null))]
      : [];
    const everOwnedKeys = Array.isArray(parsed.everOwnedKeys)
      ? [...new Set([...keys, ...parsed.everOwnedKeys.filter((k): k is string => typeof k === 'string' && parseKey(k) !== null)])]
      : [...keys];
    const present = new Set(keys);
    const historical = new Set(everOwnedKeys);
    const cardMeta: Record<string, CardMeta> = {};
    for (const [k, m] of Object.entries(parsed.cardMeta ?? {})) {
      if (historical.has(k) && m && PACK_MAP[m.packId]) {
        const rating = m.rating && RARITY_ORDER.includes(m.rating.rarity)
          && Number.isFinite(m.rating.score) && m.rating.score >= 0
          && Number.isSafeInteger(m.rating.rankNumber) && m.rating.rankNumber >= 1 && m.rating.rankNumber <= 10_000_000_000
          ? m.rating : undefined;
        cardMeta[k] = { packId: m.packId, drawnAt: Number(m.drawnAt) || 0, gifted: m.gifted === true || undefined, rating, snapshot: validatedCardSnapshot(m.snapshot, k) };
      }
    }
    const personNames: Record<string, PersonName> = {};
    for (const key of everOwnedKeys) {
      const id = parseKey(key)!.id;
      if (personNames[String(id)]) continue;
      const saved = parsed.personNames?.[String(id)];
      const frozen = cardMeta[key]?.snapshot;
      const identity = identityOf(id);
      const name: PersonName = validPersonName(saved) ? saved
        : frozen?.name ? { name: frozen.name, kind: frozen.nameKind ?? 'formal', version: frozen.nameVersion ?? 1 }
        : parsed.nameModelVersion === NAME_MODEL_VERSION
          ? rememberedPersonName(id) ?? { name: identity.name, kind: identity.nameKind ?? 'formal', version: identity.nameVersion ?? 1 }
          : legacyNameForPerson(id);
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
        if (!localStorage.getItem(backupKey)) localStorage.setItem(backupKey, raw);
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
      marketOffers: readOffers(parsed.marketOffers, fresh.marketOffers),
      everOwnedKeys,
      fusions: Number.isFinite(parsed.fusions) ? Math.max(0, Math.floor(Number(parsed.fusions))) : 0,
      homeRegion: parsed.homeRegion ?? null
    };
    return refreshMarketIfNeeded(merged);
  } catch {
    return createInitialSave();
  }
}

export function saveGame(state: SaveState): void {
  if (resetting) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state, (key, value) => key === 'snapshot' && value ? packCardSnapshot(value) : value));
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
    { packId: 'rare', count: 2 }
  ];
  return pickOne(options, rng);
}

/** 一次性清理旧版存档，若当前页面已挂载（HMR 场景）则刷新以立即归零状态 */
function resetLegacyStorageOnce(): void {
  if (typeof window === 'undefined') return;
  try {
    const hasCurrent = localStorage.getItem(STORAGE_KEY) !== null;
    const hasOld = OLD_STORAGE_KEYS.some((k) => localStorage.getItem(k) !== null);
    if (hasCurrent || !hasOld) return;
    for (const k of OLD_STORAGE_KEYS) localStorage.removeItem(k);
    saveGame(createInitialSave());
    if (document.getElementById('root')?.childElementCount) {
      resetting = true;
      window.location.reload();
    }
  } catch {
    // 隐私模式等场景忽略
  }
}

resetLegacyStorageOnce();
