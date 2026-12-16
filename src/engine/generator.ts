/**
 * 游戏层：稀有度、等级概率、按卡包抽卡、把宇宙快照组装成卡片。
 * 人物本身由 ./universe 决定，这里不再“先定稀有度再凑属性”。
 */
import { isBlockedNamesake } from '../data/blockedNames';
import { REGION_MAP } from '../data/regions';
import { TALENTS } from '../data/talents';
import {
  ELDER_WISHES,
  ERA_ADULT_WISHES,
  INFANT_WISHES,
  OCCUPATION_WISHES,
  REGIONAL_WISHES,
  WishEntry,
  YOUTH_WISHES
} from '../data/wishes';
import {
  EXTRA_ADULT_WISHES,
  EXTRA_ELDER_WISHES,
  EXTRA_YOUTH_WISHES
} from '../data/wishExtras';

const ALL_YOUTH_WISHES: WishEntry[] = [...YOUTH_WISHES, ...EXTRA_YOUTH_WISHES];
const ALL_ADULT_WISHES: WishEntry[] = [...ERA_ADULT_WISHES, ...EXTRA_ADULT_WISHES];
const ALL_ELDER_WISHES: WishEntry[] = [...ELDER_WISHES, ...EXTRA_ELDER_WISHES];
import {
  AgeStage,
  AttributeKey,
  Attributes,
  CardMeta,
  CardSnapshot,
  EraDef,
  EraId,
  PackId,
  PersonCard,
  PersonTalent,
  Rarity,
  RegionDef,
  RegionId
} from '../types/game';
import { pickOne } from './rng';
import {
  ATTR_KEYS,
  DrawFilter,
  PRESENT_MONTH,
  Snapshot,
  TIER_KEYS,

  ageStageOf,
  detectHistoricalEvent,
  drawFamousNamesake,
  drawFamousOfTiers,
  drawFamousStage,
  drawNamesakeSnapshot,
  famousIdByName,
  drawSnapshotOfTier,
  famousStageIndex,
  famousStageList,
  lifeRank,
  lifespanTier,
  parseKey,
  personKey,
  randomFor,
  rankForX,
  snapshot,
  identityOf
} from './universe';
import { NAME_MODEL_VERSION, rememberedPersonName, rememberPersonName, validPersonName } from '../data/names';
import { careerContext, getCareerProfile } from '../data/occupationModel';
import { circumstanceWish, wishFitsHappiness } from '../data/happinessWishes';

export { TOTAL as TOTAL_POPULATION } from './universe';

export const RARITY_ORDER: Rarity[] = TIER_KEYS;
export const tierIndex = (r: Rarity) => RARITY_ORDER.indexOf(r);

export const RARITY_META: Record<
  Rarity,
  { label: string; cnTitle: string; rankDesc: string; xp: number; color: string; glow: string }
> = {
  N: { label: 'N', cnTitle: '常见', rankDesc: '芸芸众生', xp: 1, color: '#7f8899', glow: 'rgba(160, 170, 186, 0.3)' },
  R: { label: 'R', cnTitle: '稀有', rankDesc: '前百分之一', xp: 3, color: '#1b7c85', glow: 'rgba(85, 191, 198, 0.36)' },
  SR: { label: 'SR', cnTitle: '超稀有', rankDesc: '前万分之一', xp: 8, color: '#7e4cc9', glow: 'rgba(242, 139, 166, 0.45)' },
  SSR: { label: 'SSR', cnTitle: '极稀有', rankDesc: '前百万分之一', xp: 20, color: '#c97a10', glow: 'rgba(245, 185, 59, 0.55)' },
  UR: { label: 'UR', cnTitle: '至臻', rankDesc: '前亿分之一', xp: 60, color: '#d63e76', glow: 'rgba(255, 127, 178, 0.65)' }
};

/**
 * 升级所需经验：
 * - 1~25 级保持原曲线不变（25 级为 324 XP）；
 * - 26 级起由二次方平滑过渡为温和幂函数（1.35 次方），削平中后期指数膨胀。
 */
export function xpForLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  if (lv <= 25) {
    const extra = Math.max(0, lv - 5);
    return Math.round(12 + 3 * (lv - 1) + 2 * extra + 0.5 * extra ** 2);
  }
  const over = lv - 25;
  return Math.round(324 + 20 * over + 1.2 * over ** 1.35);
}

/** 高稀有卡按当前等级升级门槛享受动态百分比保底，避免中后期出金卡涨不动进度条 */
export const RARITY_MIN_XP_RATIO: Record<Rarity, number> = {
  N: 0,
  R: 0,
  SR: 0.04,
  SSR: 0.15,
  UR: 0.4
};

export function cardXpForLevel(rarity: Rarity, level: number): number {
  const base = RARITY_META[rarity].xp;
  const ratio = RARITY_MIN_XP_RATIO[rarity];
  if (ratio <= 0) return base;
  return Math.max(base, Math.round(xpForLevel(level) * ratio));
}

/** 统一经验注入与跨级结算（自动累加升级礼包） */
export function addXpToProgress(
  xp: number,
  level: number,
  chests: number,
  deltaXp: number
): { xp: number; level: number; chests: number } {
  let nextXp = xp + Math.max(0, Math.round(deltaXp));
  let nextLevel = level;
  let nextChests = chests;
  while (nextXp >= xpForLevel(nextLevel)) {
    nextXp -= xpForLevel(nextLevel);
    nextLevel += 1;
    nextChests += 1;
  }
  return { xp: nextXp, level: nextLevel, chests: nextChests };
}

// ==================== 等级概率 ====================

const LEVEL_START = [36000, 10000, 480, 36, 2];
const LEVEL_FULL = [1000, 500, 100, 12, 1.2];
const LEVEL_REFERENCE = 100;

function originalLevelWeights(lv: number): number[] {
  const k = 0.045;
  const t = (1 - Math.exp(-k * (lv - 1))) / (1 - Math.exp(-k * (LEVEL_REFERENCE - 1)));
  return LEVEL_START.map((a, i) => a ** (1 - t) * LEVEL_FULL[i] ** t);
}
const shares = (w: number[]) => {
  const total = w.reduce((s, x) => s + x, 0);
  return w.map((x) => x / total);
};
const REF_SHARES = shares(LEVEL_FULL);
const NEXT_SHARES = shares(originalLevelWeights(LEVEL_REFERENCE + 1));
// 100 级以后 SR / SSR / UR 分别逐渐逼近 10% / 1% / 0.1%
const HIGH_CURVES = [0.1, 0.01, 0.001].map((target, i) => {
  const tier = i + 2;
  const start = REF_SHARES[tier];
  const gap = target - start;
  return { start, gap, rate: Math.log1p(-(NEXT_SHARES[tier] - start) / gap) };
});

/** 某等级下基础卡包的 N/R/SR/SSR/UR 权重 */
export function levelWeights(level: number): number[] {
  const lv = Math.max(1, Math.floor(level));
  const w = originalLevelWeights(lv);
  const extra = lv - LEVEL_REFERENCE;
  if (extra <= 0) return w;
  const rare = shares(w)[1];
  const high = HIGH_CURVES.map(({ start, gap, rate }) => start - gap * Math.expm1(rate * extra));
  return [1 - rare - high.reduce((s, p) => s + p, 0), rare, ...high];
}

/**
 * 同名之缘包：参照原站 NAME_PACK_WEIGHTS（N 占三分之二，其余保持基础包比例）。
 * 本作 SSR / UR 只给真实历史名人，普通同名人最多到 SR，所以 SSR+UR 的份额并入 SR。
 */
const NAMESAKE_WEIGHTS = [1222, 500, 111, 0, 0];
/** 输入的名字恰好是某位历史名人时，有这么大概率直接遇到本人（原站 1%，再加上并入的 SSR/UR 份额） */
const NAMESAKE_FAMOUS_CHANCE = 0.016;

type PackRule =
  | { kind: 'tiers'; weights: (level: number) => number[]; filter?: DrawFilter }
  | { kind: 'famous'; tiers: number[]; urChance: number };

const PACK_RULES: Record<PackId, PackRule> = {
  standard: { kind: 'tiers', weights: levelWeights },
  rare: { kind: 'tiers', weights: () => [0, 500, 100, 10, 1] },
  prehistoric: { kind: 'tiers', weights: levelWeights, filter: { eras: ['prehistoric', 'xia_shang_zhou'] } },
  famous: { kind: 'famous', tiers: [1, 2, 3], urChance: 0.01 },
  gold: { kind: 'famous', tiers: [3], urChance: 0.05 },
  namesake: { kind: 'tiers', weights: () => NAMESAKE_WEIGHTS }
};

/** 各稀有度概率（百分比） */
export function getRarityOdds(level: number, packId: PackId = 'standard'): Record<Rarity, number> {
  const rule = PACK_RULES[packId] ?? PACK_RULES.standard;
  let p: number[];
  if (rule.kind === 'tiers') {
    p = shares(rule.weights(level));
  } else {
    const mass = [0, 0, 0, 0, 0];
    for (const s of famousStageList()) if (rule.tiers.includes(s.tier)) mass[s.tier] += s.span;
    const m = shares(mass.map((x) => x || 0).map((x, i) => (rule.tiers.includes(i) ? x : 0)));
    p = m.map((x) => x * (1 - rule.urChance));
    p[4] += rule.urChance;
  }
  return Object.fromEntries(RARITY_ORDER.map((r, i) => [r, Number((p[i] * 100).toFixed(4))])) as Record<Rarity, number>;
}

function rollTier(weights: number[]): number {
  let v = Math.random() * weights.reduce((s, w) => s + w, 0);
  for (let t = 0; t < weights.length; t++) if ((v -= weights[t]) < 0) return t;
  return 0;
}

// ==================== 抽卡 ====================

/** 抽一张卡。owned：已收录的 key，完全相同的人+月龄不会再出现（同一人不同年龄可以） */
export function drawCard(packId: PackId, level: number, owned: Set<string>): PersonCard {
  const rule = PACK_RULES[packId] ?? PACK_RULES.standard;
  let snap: Snapshot | null = null;
  if (rule.kind === 'famous') {
    snap = Math.random() < rule.urChance ? drawFamousOfTiers([4], owned) : null;
    snap ??= drawFamousOfTiers(rule.tiers, owned);
  }
  snap ??= drawSnapshotOfTier(rollTier(rule.kind === 'tiers' ? rule.weights(level) : [1, 1, 1, 1, 0]), owned, rule.kind === 'tiers' ? rule.filter : undefined);
  return { ...buildCard(snap), packId, drawnAt: Date.now() };
}

/**
 * 同名之缘：随机找到一个历史上和你同名同姓的人。
 * 人物本身来自宇宙（只挑活过 50 岁的普通人），卡面换成玩家输入的名字。
 */
export function drawNamesakeCard(name: string, gender: '男' | '女' | null, owned: Set<string>): PersonCard {
  const famousId = famousIdByName(name);
  if (famousId && (!gender || identityOf(famousId).gender === gender) && Math.random() < NAMESAKE_FAMOUS_CHANCE) {
    const snap = drawFamousNamesake(famousId, owned);
    // 名人本人同名：保留原卡面，只记下同名，计入同名成就
    if (snap) return { ...buildCard(snap), packId: 'namesake', drawnAt: Date.now(), namesake: name };
  }
  const snap = drawNamesakeSnapshot(rollTier(NAMESAKE_WEIGHTS), owned, gender);
  return withNamesake({ ...buildCard(snap), packId: 'namesake', drawnAt: Date.now() }, name);
}

/** 卡面上的同名覆盖：人物原名留在快照里，展示时换成玩家当时输入的名字 */
export const withNamesake = (card: PersonCard, namesake?: string): PersonCard =>
  namesake && !isBlockedNamesake(namesake) ? { ...card, name: namesake, nameKind: undefined, namesake } : card;

/** 存进图鉴时，快照与人名记忆保存人物原名，同名只记在 meta.namesake 上 */
export function collectedCardMetaOf(card: PersonCard, meta: CardMeta): CardMeta {
  if (!card.namesake) return collectedCardMeta(card, meta);
  const base = loadCard(card.id) ?? card;
  return { ...collectedCardMeta({ ...card, name: base.name, nameKind: base.nameKind, nameVersion: base.nameVersion }, meta), namesake: card.namesake };
}

/** 开发调试用：直接抽指定稀有度的一张卡 */
export function drawCardOfTier(rarity: Rarity, owned: Set<string>): PersonCard {
  return { ...buildCard(drawSnapshotOfTier(RARITY_ORDER.indexOf(rarity), owned)), packId: 'standard', drawnAt: Date.now() };
}

/** 融卡升阶：将同历史名人的低阶卡融合为更高年龄阶段 */
export function fuseFamousToStage(famousId: string, targetStage: 1 | 2, owned: Set<string>): PersonCard | null {
  const snap = drawFamousStage(famousId, targetStage, owned);
  if (!snap) return null;
  return { ...buildCard(snap), packId: 'famous', drawnAt: Date.now() };
}

/** 融卡熔炼：消耗多张低稀有度卡，合成高一档稀有度卡 */
export function fuseToRarity(targetRarity: Rarity, owned: Set<string>): PersonCard {
  const tier = RARITY_ORDER.indexOf(targetRarity);
  const snap = drawSnapshotOfTier(Math.max(1, tier), owned);
  return { ...buildCard(snap), packId: targetRarity === 'SSR' ? 'gold' : 'rare', drawnAt: Date.now() };
}

const cardCache = new Map<string, PersonCard>();
const CARD_CACHE_MAX = 60_000;
const TALENT_BY_ID = new Map(TALENTS.map((d) => [d.id, d]));
const validatedSnapshotCache = new WeakSet<CardSnapshot>();
const packedSnapshotCache = new WeakMap<CardSnapshot, unknown[]>();
/** cs4 格式默认姓名模型版本（写死为 2，避免未来升级 NAME_MODEL_VERSION 时改变旧快照语义） */
const CS4_DEFAULT_NAME_VERSION = 2;

const round1 = (n: number): number => Math.round(n * 10) / 10;

/** 由 key 还原卡片（确定性，同一 key 永远是同一张卡） */
export function loadCard(key: string): PersonCard | null {
  const hit = cardCache.get(key);
  if (hit) {
    const known = rememberedPersonName(hit.personId);
    return known ? { ...hit, name: known.name, nameKind: known.kind, nameVersion: known.version } : hit;
  }
  const parsed = parseKey(key);
  if (!parsed) return null;
  const card = buildCard(snapshot(parsed.id, parsed.age));
  if (cardCache.size >= CARD_CACHE_MAX) cardCache.delete(cardCache.keys().next().value as string);
  cardCache.set(key, card);
  return card;
}

const restoredCardCache = new WeakMap<CardMeta, PersonCard>();

export function restoreCollectedCard(key: string, meta?: CardMeta): PersonCard | null {
  if (!meta) return loadCard(key);
  const cached = restoredCardCache.get(meta);
  if (cached && cached.id === key) return cached;
  const card = loadCard(key);
  if (!card) return null;
  const frozen = validatedCardSnapshot(meta.snapshot, key);
  const restored = {
    ...card,
    ...frozen,
    wish: card.isFamous ? card.wish : (frozen?.wish ?? card.wish),
    packId: meta.packId ?? card.packId,
    drawnAt: meta.drawnAt ?? card.drawnAt,
    gifted: meta.gifted ?? card.gifted
  };
  const finalCard = withNamesake({ ...restored, rankText: RARITY_META[restored.rarity].cnTitle }, meta.namesake);
  restoredCardCache.set(meta, finalCard);
  return finalCard;
}

export function snapshotCard(card: PersonCard): CardSnapshot {
  const { id, name, nameKind, nameVersion, occupation, occupationCategory, careerContext, attributes, attributeRanks, attributeRarity, talents, wish, happiness, rarity, score, rankNumber, isFoil } = card;
  return { id, name, nameKind, nameVersion, occupation, occupationCategory, careerContext, attributes, attributeRanks, attributeRarity, talents, wish, happiness, rarity, score, rankNumber, isFoil };
}

export function collectedCardMeta(card: PersonCard, meta: CardMeta): CardMeta {
  rememberPersonName(card.personId, { name: card.name, kind: card.nameKind ?? 'formal', version: card.nameVersion ?? NAME_MODEL_VERSION });
  return { ...meta, snapshot: snapshotCard(card), rating: { rarity: card.rarity, score: card.score, rankNumber: card.rankNumber } };
}

/** 本地存档压缩（cs4）：去掉与外层重复的 id、压缩浮点精度与布尔值、省略默认姓名元数据。 */
export function packCardSnapshot(s: CardSnapshot): unknown[] {
  const cached = packedSnapshotCache.get(s);
  if (cached) return cached;
  const ctx = s.careerContext;
  const h = s.happiness;
  const packed: unknown[] = [
    'cs4',
    s.occupation,
    s.occupationCategory ?? 0,
    ctx ? [ctx.family, ctx.education, ctx.apprenticeship ? 1 : 0, ctx.hasCapital ? 1 : 0, ctx.familyLabel, ctx.educationLabel] : 0,
    ATTR_KEYS.map(k => [s.attributes[k], s.attributeRanks[k], RARITY_ORDER.indexOf(s.attributeRarity[k])]),
    s.talents.map(t => [t.id, RARITY_ORDER.indexOf(t.rarity), t.rank]),
    s.wish,
    h ? [h.score, round1(h.value), [round1(h.factors.needs), round1(h.factors.safety), round1(h.factors.bonds), round1(h.factors.purpose), round1(h.factors.comfort)], round1(h.temperament), round1(h.recent), h.label, h.summary] : 0,
    RARITY_ORDER.indexOf(s.rarity),
    s.score,
    s.rankNumber,
    s.isFoil ? 1 : 0,
    s.name ?? ''
  ];
  const kind = s.nameKind ?? 'formal';
  const ver = s.nameVersion ?? CS4_DEFAULT_NAME_VERSION;
  if (kind !== 'formal' || ver !== CS4_DEFAULT_NAME_VERSION) {
    packed.push(kind === 'formal' ? 0 : kind);
    if (ver !== CS4_DEFAULT_NAME_VERSION) packed.push(ver);
  }
  packedSnapshotCache.set(s, packed);
  return packed;
}

function unpackCardSnapshot(raw: unknown, key: string): unknown {
  if (!Array.isArray(raw)) return raw;
  const tag = raw[0];
  try {
    if (tag === 'cs4' && raw.length >= 13 && raw.length <= 15) {
      const [, occupation, occupationCategory, ctx, a, t, wish, h, rarity, score, rankNumber, isFoil, name, rawKind, rawVer] = raw;
      const attributes = {} as Attributes;
      const attributeRanks = {} as Attributes;
      const attributeRarity = {} as Record<AttributeKey, Rarity>;
      ATTR_KEYS.forEach((k, i) => { attributes[k] = a[i][0]; attributeRanks[k] = a[i][1]; attributeRarity[k] = RARITY_ORDER[a[i][2]]; });
      const talents: PersonTalent[] = t.map(([tid, r, rank]: [string, number, number]) => {
        const def = TALENT_BY_ID.get(tid);
        if (!def) throw new Error('未知天赋');
        return { id: tid, rarity: RARITY_ORDER[r], rank, name: def.name, desc: def.desc, domain: def.domain };
      });
      const nameKind = rawKind === undefined || rawKind === 0 ? 'formal' : rawKind;
      const nameVersion = rawVer === undefined ? CS4_DEFAULT_NAME_VERSION : rawVer;
      return {
        id: key,
        ...(name ? { name, nameKind, nameVersion } : {}),
        occupation,
        occupationCategory: occupationCategory || undefined,
        careerContext: ctx ? { family: ctx[0], education: ctx[1], apprenticeship: Boolean(ctx[2]), hasCapital: Boolean(ctx[3]), familyLabel: ctx[4], educationLabel: ctx[5] } : undefined,
        attributes,
        attributeRanks,
        attributeRarity,
        talents,
        wish,
        happiness: h ? { score: h[0], value: h[1], factors: { needs: h[2][0], safety: h[2][1], bonds: h[2][2], purpose: h[2][3], comfort: h[2][4] }, temperament: h[3], recent: h[4], label: h[5], summary: h[6] } : undefined,
        rarity: RARITY_ORDER[rarity],
        score,
        rankNumber,
        isFoil: Boolean(isFoil)
      };
    }
    if (!((tag === 'cs2' && raw.length === 13) || (tag === 'cs3' && raw.length === 16))) return undefined;
    const [, id, occupation, occupationCategory, ctx, a, t, wish, h, rarity, score, rankNumber, isFoil, name, nameKind, nameVersion] = raw;
    const attributes = {} as Attributes;
    const attributeRanks = {} as Attributes;
    const attributeRarity = {} as Record<AttributeKey, Rarity>;
    ATTR_KEYS.forEach((k, i) => { attributes[k] = a[i][0]; attributeRanks[k] = a[i][1]; attributeRarity[k] = RARITY_ORDER[a[i][2]]; });
    const talents: PersonTalent[] = t.map(([tid, r, rank]: [string, number, number]) => {
      const def = TALENT_BY_ID.get(tid);
      if (!def) throw new Error('未知天赋');
      return { id: tid, rarity: RARITY_ORDER[r], rank, name: def.name, desc: def.desc, domain: def.domain };
    });
    return { id, ...(name ? { name, nameKind, nameVersion } : {}), occupation, occupationCategory: occupationCategory ?? undefined,
      careerContext: ctx ? { family: ctx[0], education: ctx[1], apprenticeship: ctx[2], hasCapital: ctx[3], familyLabel: ctx[4], educationLabel: ctx[5] } : undefined,
      attributes, attributeRanks, attributeRarity, talents, wish,
      happiness: h ? { score: h[0], value: h[1], factors: { needs: h[2][0], safety: h[2][1], bonds: h[2][2], purpose: h[2][3], comfort: h[2][4] }, temperament: h[3], recent: h[4], label: h[5], summary: h[6] } : undefined,
      rarity: RARITY_ORDER[rarity], score, rankNumber, isFoil };
  } catch { return undefined; }
}

export function validatedCardSnapshot(value: unknown, key: string): CardSnapshot | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value) && validatedSnapshotCache.has(value as CardSnapshot)) {
    const cached = value as CardSnapshot;
    return cached.id === key ? cached : undefined;
  }
  value = unpackCardSnapshot(value, key);
  if (!value || typeof value !== 'object') return undefined;
  const s = value as CardSnapshot;
  if (s.name !== undefined && !validPersonName({ name: s.name, kind: s.nameKind ?? 'formal', version: s.nameVersion ?? 1 })) return undefined;
  if (s.id !== key || typeof s.occupation !== 'string' || typeof s.wish !== 'string' || !RARITY_ORDER.includes(s.rarity)) return undefined;
  if (!Number.isFinite(s.score) || !Number.isSafeInteger(s.rankNumber) || s.rankNumber < 1 || s.rankNumber > 10_000_000_000) return undefined;
  if (!ATTR_KEYS.every((axis) => Number.isFinite(s.attributes?.[axis]) && Number.isSafeInteger(s.attributeRanks?.[axis]) && s.attributeRanks[axis] >= 1 && s.attributeRanks[axis] <= 10_000_000_000 && RARITY_ORDER.includes(s.attributeRarity?.[axis]))) return undefined;
  if (!Array.isArray(s.talents) || !s.talents.every((t) => TALENT_BY_ID.has(t.id) && RARITY_ORDER.includes(t.rarity) && Number.isSafeInteger(t.rank) && t.rank > 0)) return undefined;
  validatedSnapshotCache.add(s);
  return s;
}

// ==================== 文案格式 ====================

export function formatYearText(year: number): string {
  if (year <= -10000) return `约 ${Math.round(Math.abs(year) / 10000)} 万年前`;
  if (year < 0) return `公元前 ${Math.abs(year)} 年`; // 与数据约定一致：-2070 即公元前 2070 年
  return `公元 ${year} 年`;
}

export function formatMonthsAge(months: number): string {
  if (months <= 0) return '刚出生';
  if (months < 12) return `${months} 个月`;
  if (months < 24) {
    const rem = months % 12;
    return rem >= 2 ? `1 岁 ${rem} 个月` : '1 岁';
  }
  return `${Math.floor(months / 12)} 岁`;
}

export function formatRemainingDuration(months: number | null): string {
  if (months === null) return '未知';
  if (months <= 0) return '不到 1 个月';
  if (months < 12) return `${months} 个月`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (years < 3 && rem >= 2) return `${years} 年 ${rem} 个月`;
  return `${years} 年`;
}

export const formatRank = (rank: number) => rank.toLocaleString('zh-CN');

// ==================== 组装卡片 ====================

const NORTH: RegionId[] = ['zhongyuan', 'guanzhong', 'yanzhao', 'qilu', 'dongbei', 'xibei'];
/** 按出生年份（和南北）给出更具体的朝代 */
const SUB_ERAS: Partial<Record<EraId, Array<[number, string]>>> = {
  xia_shang_zhou: [[-2070, '夏朝'], [-1600, '商朝'], [-1046, '西周']],
  chunqiu_zhanguo: [[-770, '春秋'], [-475, '战国']],
  qin_han: [[-221, '秦朝'], [-206, '西汉'], [25, '东汉']],
  weijin: [[220, '三国'], [266, '西晋'], [317, '东晋']],
  sui_tang: [[581, '隋朝'], [618, '盛唐'], [756, '中晚唐']],
  wudai: [[907, '后梁'], [923, '后唐'], [936, '后晋'], [947, '后汉'], [951, '后周']],
  song_yuan: [[960, '北宋'], [1127, '南宋'], [1271, '元朝']],
  ming: [[1368, '明初'], [1450, '明中期'], [1573, '晚明']],
  qing: [[1644, '清初'], [1662, '康乾时期'], [1796, '嘉道年间'], [1851, '晚清']],
  republic: [[1912, '民国初年'], [1927, '黄金十年'], [1937, '抗战岁月'], [1945, '解放战争时期']],
  modern_early: [[1949, '建国初期'], [1958, '火红年代'], [1978, '改革开放']],
  contemporary: [[2000, '千禧年代'], [2010, '移动互联时代'], [2020, '当代']]
};

function eraLabelFor(era: EraDef, birthYear: number, regionId: RegionId, id: number): string {
  if (era.id === 'prehistoric') {
    if (birthYear < -200000) return '旧石器早中期·直立人';
    if (birthYear < -10000) return '旧石器晚期·智人';
    // 新石器文化按地区与年代对应
    const early = birthYear < -3500;
    const byRegion: Record<RegionId, string> = {
      zhongyuan: early ? '仰韶文化' : '龙山文化',
      guanzhong: early ? '仰韶文化·半坡' : '龙山文化',
      jiangnan: early ? '河姆渡文化' : '良渚文化',
      qilu: early ? '北辛文化' : '大汶口文化',
      yanzhao: early ? '磁山文化' : '龙山文化',
      dongbei: '红山文化',
      jingchu: early ? '大溪文化' : '屈家岭文化',
      bashu: early ? '巴蜀新石器先民' : '宝墩文化',
      lingnan: early ? '岭南贝丘先民' : '石峡文化',
      xibei: early ? '大地湾文化' : '马家窑文化',
      yungui: '滇池新石器先民',
      gangaotai: '大坌坑文化'
    };
    return birthYear >= -2600 && randomFor(id, 0x2a)() < 0.3 ? '五帝部落' : byRegion[regionId];
  }
  const north = NORTH.includes(regionId);
  if (era.id === 'weijin' && birthYear >= 317) {
    if (birthYear >= 420) return north ? '北朝' : '南朝';
    return north ? '十六国' : '东晋';
  }
  if (era.id === 'wudai' && !north) {
    const southern: Partial<Record<RegionId, string>> = { jiangnan: birthYear >= 937 ? '南唐' : '吴越', bashu: '前后蜀', lingnan: '南汉', jingchu: '马楚', yungui: '大理国' };
    if (southern[regionId]) return southern[regionId]!;
  }
  if (era.id === 'song_yuan' && north && birthYear >= 1127 && birthYear < 1271)
    return birthYear < 1234 ? '金国治下' : '蒙古治下';
  let label = era.subDynasties[0];
  for (const [start, name] of SUB_ERAS[era.id] ?? []) if (birthYear >= start) label = name;
  return label;
}

function placeFor(region: RegionDef, era: EraDef, year: number, rng: () => number): string {
  if (era.id === 'prehistoric') return pickOne(region.ancientPlaces, rng);
  if (year < 1912) return pickOne(region.imperialPlaces, rng);
  return pickOne(region.modernPlaces, rng);
}

function matchesWish(entry: WishEntry, snap: Snapshot, stage: AgeStage, birthplace: string): boolean {
  const { identity, age, year, occupation } = snap;
  if (entry.stages && !entry.stages.includes(stage)) return false;
  if (entry.minMonths !== undefined && age < entry.minMonths) return false;
  if (entry.maxMonths !== undefined && age > entry.maxMonths) return false;
  if (entry.minYear !== undefined && year < entry.minYear) return false;
  if (entry.maxYear !== undefined && year > entry.maxYear) return false;
  if (entry.eras && !entry.eras.includes(identity.era.id)) return false;
  if (entry.regions && !entry.regions.includes(identity.regionId)) return false;
  if (entry.birthplaceInclude && !entry.birthplaceInclude.some((kw) => birthplace.includes(kw))) return false;
  if (entry.birthplaceExclude && entry.birthplaceExclude.some((kw) => birthplace.includes(kw))) return false;
  if (entry.occupationKeywords && !entry.occupationKeywords.some((kw) => occupation.includes(kw))) return false;
  if (snap.happiness && !wishFitsHappiness(entry.text, snap.happiness)) return false;
  return true;
}

function pickWish(pool: WishEntry[], snap: Snapshot, stage: AgeStage, birthplace: string, rng: () => number): string | null {
  const matched = pool.filter((e) => matchesWish(e, snap, stage, birthplace));
  return matched.length > 0 ? pickOne(matched, rng).text : null;
}

function ordinaryWish(snap: Snapshot, birthplace: string): string {
  const { happiness, identity, age } = snap;
  const stage = ageStageOf(age);
  const rng = randomFor(identity.id, 0x1b7c8529 ^ Math.floor(age / 12));
  if (happiness) {
    const f = happiness.factors;
    if (f.needs < 30 || f.safety < 30 || f.comfort < 25 || f.bonds < 35 || f.purpose < 25) {
      return circumstanceWish(happiness, stage, rng, snap.year, identity.era.id);
    }
  }
  const career = getCareerProfile(snap.occupation);
  if (career && (stage === 'adult' || stage === 'elder')) {
    if (snap.occupation.startsWith('退休')) {
      const wish = pickOne(
        ['忙了大半辈子，如今只想顾好身子骨，多留些功夫陪家人、弄点自己喜欢的。', '退下来倒清闲了，盼着往后吃得香睡得稳，日子过得自在些。'],
        rng
      );
      return happiness && !wishFitsHappiness(wish, happiness) ? circumstanceWish(happiness, stage, rng, snap.year, identity.era.id) : wish;
    }
    // 60% 走时代/地域/职业梗愿望池，40% 走职业大类心愿，兼顾历史梗味与行当贴合度
    const preferEraPool = rng() < 0.6;
    if (preferEraPool) {
      const poolWish = ordinaryWishFromPool(snap, birthplace);
      if (!happiness || wishFitsHappiness(poolWish, happiness)) return poolWish;
    }
    const wish = pickOne(career.wishes, rng);
    return happiness && !wishFitsHappiness(wish, happiness) ? circumstanceWish(happiness, stage, rng, snap.year, identity.era.id) : wish;
  }
  const wish = ordinaryWishFromPool(snap, birthplace);
  return happiness && !wishFitsHappiness(wish, happiness) ? circumstanceWish(happiness, stage, rng, snap.year, identity.era.id) : wish;
}

function ordinaryWishFromPool(snap: Snapshot, birthplace: string): string {
  const { identity, age } = snap;
  const { era } = identity;
  const stage = ageStageOf(age);
  const rng = randomFor(identity.id, 0x51d729a3 ^ Math.imul(age + 1, 0x9e3779b9));
  if (stage === 'infant') {
    return pickWish(INFANT_WISHES, snap, stage, birthplace, rng) ?? INFANT_WISHES[0].text;
  }

  if (stage === 'child' || stage === 'teen') {
    return pickWish(ALL_YOUTH_WISHES, snap, stage, birthplace, rng) ?? pickOne(era.wishes, rng);
  }

  const roll = rng();

  if (stage === 'elder') {
    if (roll < 0.72) {
      const elderText = pickWish(ALL_ELDER_WISHES, snap, stage, birthplace, rng);
      if (elderText) return elderText;
    }
    const regionalText = pickWish(REGIONAL_WISHES, snap, stage, birthplace, rng);
    if (regionalText) return regionalText;
    return pickWish(ALL_ADULT_WISHES, snap, stage, birthplace, rng) ?? pickOne(era.wishes, rng);
  }

  // adult: 约 25% 地域轻口音梗 + 约 20% 职业口语 + 55% 按时代/精准年代口语与历史梗大池
  if (roll < 0.25) {
    const regionalText = pickWish(REGIONAL_WISHES, snap, stage, birthplace, rng);
    if (regionalText) return regionalText;
  } else if (roll < 0.45) {
    const occText = pickWish(OCCUPATION_WISHES, snap, stage, birthplace, rng);
    if (occText) return occText;
  }

  return pickWish(ALL_ADULT_WISHES, snap, stage, birthplace, rng) ?? pickOne(era.wishes, rng);
}

const FAMOUS_INFANT_WISHES = [
  '咿咿呀呀抓着大人的衣角不撒手，只盼今晚能舒舒服服睡个安稳觉。',
  '刚学会扶着门槛站稳，眼前这方小小院子里的每片叶子都觉得新奇。',
  '听见外头鸟叫就咯咯笑出声，只想早点再长大一点点，能自己到处跑。'
];

const FAMOUS_PRESCHOOL_WISHES_ANCIENT = [
  '真想快点过年，能穿上新布鞋，还能吃上热乎乎的甜点心。',
  '院门口那棵树上的果子再晒两天应该就能甜了吧，真想摘一个尝尝。',
  '谁把我的小木马藏哪儿了？等会儿还得在院子里多玩一会儿呢。'
];

const FAMOUS_PRESCHOOL_WISHES_MODERN = [
  '真希望今天天气暖和点，大人能带我出去公园滑滑梯、看小鸭子。',
  '好想快点长高一点，就能自己够到桌子上那盒彩色的糖果啦。',
  '今天不想午睡，只想蹲在地上搭一座高高的积木城堡。'
];

const FAMOUS_CHILD_WISHES_PREHISTORIC = [
  '想捡一块最圆最顺手的石头，打水漂能比谁都漂得远。',
  '盼着今晚火堆上的烤肉多给我留一块带油星的。',
  '明天还想去浅水边摸几只小螃蟹，偷偷烤来吃。',
  '好想快点长高，就能跟着大人一起去更远的山坡转转。'
];

const FAMOUS_CHILD_WISHES_ANCIENT = [
  '盼着先生今天别点我背书，早点放学好去河边抓鱼。',
  '真想快点过年，能穿上新布鞋，还能吃上热乎饺子。',
  '院门口那棵树上的果子再晒两天应该就能甜了吧。',
  '谁把我的小木剑藏哪儿了？等会儿还得和巷口小孩比划呢。',
  '今天不想练字了，想在院子里多踢会儿毽子。'
];

const FAMOUS_CHILD_WISHES_MODERN = [
  '但愿今天作业少一点，放学能和同学在操场多疯一会儿。',
  '攒了这么久零花钱，总算快够买自己想要的那样小玩意了。',
  '真希望快点放假，不用每天天没亮就背着书包出门。',
  '什么时候能长高一点，大人就再也没法管着我了。',
  '好想赶紧长大，去看看书里画的那些远方到底长什么样。'
];

const FAMOUS_YOUTH_WISHES_PREHISTORIC = [
  '趁着腿脚利索多跟长辈学几手打制和辨路的本事，好帮部落多找些吃的。',
  '山那边究竟还有多远？等开春雪化了，我真想跟着队伍出去闯一闯。'
];

const FAMOUS_YOUTH_WISHES_ANCIENT = [
  '趁着年轻精力足，多读几卷书、多走几处地方，总想早日闯出一番自己的名堂。',
  '眼下正是长本事的好年纪，先把手里这点学问和手艺磨扎实了再说。',
  '外头的天地那么大，我可不想一辈子窝在原地，总得出去见见世面！'
];

const FAMOUS_YOUTH_WISHES_MODERN = [
  '眼下正是长本事的好时候，把想学的专业和本领扎扎实实啃下来再说。',
  '趁着年轻有股冲劲，多看几本好书、多跑几个地方，早晚能干出点像样的事来！',
  '心里有那么多新念头想试试，哪怕开头笨拙一点，也得先迈出第一步。'
];

function famousTexts(snap: Snapshot): { occupation: string; wish: string } {
  const def = snap.identity.famous!;
  const ageYears = snap.age / 12;
  const lifeYears = snap.identity.life / 12;
  const stageIdx = famousStageIndex(snap.identity, snap.age);
  const rng = randomFor(snap.identity.id, 0x51a7 ^ Math.floor(ageYears));
  const wishes = def.stageWishes ?? [];

  // 1. 婴幼儿期（< 3 岁）：不复用童年或成年 stageWish，避免 1 岁宝宝说背书/练字
  if (ageYears < 3) {
    return {
      occupation:
        def.eraId === 'prehistoric'
          ? `幼婴 · ${def.name.split('（')[0]}`
          : `幼婴 · 未来将成「${def.occupation.split('·')[0]}」`,
      wish: pickOne(FAMOUS_INFANT_WISHES, rng)
    };
  }

  // 2. 童年期（3~13 岁）：只匹配同为童年（< 14 岁）且年龄差 <= 4 岁的 stageWish
  if (ageYears < 14) {
    const childCandidates = wishes
      .filter((w) => w.ageYears < 14 && Math.abs(w.ageYears - ageYears) <= 4)
      .sort((a, b) => Math.abs(a.ageYears - ageYears) - Math.abs(b.ageYears - ageYears));
    const matchedChild = childCandidates[0];
    if (matchedChild) {
      return {
        occupation: matchedChild.stageLabel
          ? `${matchedChild.stageLabel} · ${def.occupation}`
          : def.eraId === 'prehistoric'
            ? `幼年 · ${def.name.split('（')[0]}`
            : `幼年 · 未来将成「${def.occupation.split('·')[0]}」`,
        wish: matchedChild.wish
      };
    }
    const childPool =
      def.eraId === 'prehistoric'
        ? FAMOUS_CHILD_WISHES_PREHISTORIC
        : ageYears < 6
          ? (def.year >= 1912 ? FAMOUS_PRESCHOOL_WISHES_MODERN : FAMOUS_PRESCHOOL_WISHES_ANCIENT)
          : (def.year >= 1912 ? FAMOUS_CHILD_WISHES_MODERN : FAMOUS_CHILD_WISHES_ANCIENT);
    return {
      occupation:
        def.eraId === 'prehistoric'
          ? `幼年 · ${def.name.split('（')[0]}`
          : `幼年 · 未来将成「${def.occupation.split('·')[0]}」`,
      wish: pickOne(childPool, rng)
    };
  }

  // 3. 青年 / 壮年 / 晚年期（>= 14 岁）：严禁复用童年（<14）stageWish，只在合理时间窗口内就近匹配
  const adultCandidates = wishes
    .filter((w) => {
      if (w.ageYears < 14) return false;
      // 不提前剧透超过 4 年以后的事，也不延用超过 10 年以前的旧事
      if (w.ageYears > ageYears + 4) return false;
      if (ageYears - w.ageYears > 10) return false;
      // 防止青年期（<25）与中晚年（>=40）互相错配
      if (ageYears >= 40 && w.ageYears < 25) return false;
      if (ageYears < 25 && w.ageYears >= 35) return false;
      return true;
    })
    .sort((a, b) => Math.abs(a.ageYears - ageYears) - Math.abs(b.ageYears - ageYears));

  const stageWish = adultCandidates[0];
  const rawLabel = stageWish?.stageLabel;
  const isChildLabel = Boolean(
    rawLabel && /幼年|幼童|神童|奇童|商童|书童|骑射童|孩童|稚童|垂髫|孩子|童$/.test(rawLabel)
  );
  const isYouthLabel = Boolean(
    rawLabel && /(青年|少年)/.test(rawLabel) && !rawLabel.includes('新青年')
  );
  const label =
    rawLabel &&
    !(isChildLabel && ageYears >= 15) &&
    !(isYouthLabel && ageYears >= 38)
      ? rawLabel
      : undefined;

  let occupation = def.occupation;
  if (label) occupation = `${label} · ${def.occupation}`;
  else if (ageYears < 26) occupation = `青年时期 · ${def.occupation}`;
  else if (ageYears >= lifeYears * 0.82) occupation = `晚年 · ${def.occupation}`;

  if (stageWish) {
    return { occupation, wish: stageWish.wish };
  }

  // 无时间窗口内的 stageWish：青年阶段用时代青年心愿，避免直接套用中晚年巅峰 wish
  if (stageIdx === 1) {
    const youthPool =
      def.eraId === 'prehistoric'
        ? FAMOUS_YOUTH_WISHES_PREHISTORIC
        : def.year >= 1912
          ? FAMOUS_YOUTH_WISHES_MODERN
          : FAMOUS_YOUTH_WISHES_ANCIENT;
    return { occupation, wish: pickOne(youthPool, rng) };
  }

  return { occupation, wish: def.wish };
}

export function buildCard(snap: Snapshot): PersonCard {
  const { identity, age } = snap;
  const { id, era, famous } = identity;
  const region = REGION_MAP[identity.regionId];
  const tier = snap.tier;
  const life = identity.life;
  const isAlive = !famous && identity.birthMonth + life > PRESENT_MONTH;
  const remaining = Math.max(0, life - age);

  const attributes = {} as Attributes;
  const attributeRanks = {} as Attributes;
  const attributeRarity = {} as Record<AttributeKey, Rarity>;
  ATTR_KEYS.forEach((k, i) => {
    attributes[k] = snap.attrs[i].score;
    attributeRanks[k] = snap.attrs[i].rank;
    attributeRarity[k] = TIER_KEYS[snap.attrs[i].tier];
  });

  const talents: PersonTalent[] = snap.tags.map((t) => {
    const def = TALENTS[t.i];
    return { id: def.id, name: def.name, rarity: TIER_KEYS[t.tier], rank: t.rank, desc: def.desc, domain: def.domain };
  });

  const birthplace = famous ? famous.birthplace : placeFor(region, era, identity.birthYear, randomFor(id, 0x9a1c));
  const texts = famous ? famousTexts(snap) : { occupation: snap.occupation, wish: ordinaryWish(snap, birthplace) };
  const seed = ((id % 4294967296) ^ Math.imul(age + 1, 2654435761)) >>> 0;
  const rarity = TIER_KEYS[tier];
  const isFoil =
    rarity === 'UR' ||
    (rarity === 'SSR' && seed % 5 === 0) ||
    (rarity === 'SR' && seed % 17 === 0) ||
    seed % 47 === 0;
  const famousStage = famous ? famousStageIndex(identity, age) : undefined;

  return {
    id: personKey(id, age),
    personId: id,
    serial: `NO. ${String(id).padStart(11, '0')}`,
    seed,
    name: identity.name,
    nameKind: identity.nameKind ?? 'formal',
    nameVersion: identity.nameVersion ?? NAME_MODEL_VERSION,
    gender: identity.gender,
    rarity,
    score: snap.score,
    rankText: RARITY_META[rarity].cnTitle,
    rankNumber: rankForX(snap.x),
    eraId: famous ? famous.eraId : era.id,
    eraLabel: famous ? famous.eraLabel : eraLabelFor(era, identity.birthYear, identity.regionId, id),
    year: identity.birthYear,
    yearText: famous ? famous.yearText : formatYearText(identity.birthYear),
    birthMonth: identity.month + 1,
    currentYear: snap.year,
    ageMonths: age,
    lifespanMonths: life,
    remainingMonths: remaining,
    ageText: formatMonthsAge(age),
    remainingText: formatRemainingDuration(remaining),
    totalLifeText: formatMonthsAge(life),
    lifespan: Math.floor(life / 12),
    isAlive,
    ageStage: ageStageOf(age),
    eraNote: famous
      ? famous.rarity === 'UR' ? '世界知名大名人' : '历史名人档案'
      : detectHistoricalEvent(era.id, snap.year, identity.regionId).note,
    lifeRank: lifeRank(life),
    lifeRarity: TIER_KEYS[lifespanTier(life)],
    regionId: identity.regionId,
    birthplace,
    occupation: texts.occupation,
    occupationCategory: famous ? undefined : getCareerProfile(texts.occupation)?.category,
    careerContext: famous ? undefined : careerContext(identity, age, snap.year),
    attributes,
    happiness: snap.happiness,
    attributeRanks,
    attributeRarity,
    talents,
    wish: texts.wish,
    isFamous: Boolean(famous),
    famousId: famous?.id,
    famousStage,
    isFoil,
    bio: famous?.bio,
    quote: famous?.quote
  };
}
