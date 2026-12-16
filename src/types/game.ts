import type { NameKind, PersonName } from '../data/names';
import type { CareerContext } from '../data/occupationModel';
import type { OccupationCategory } from '../data/occupationCategories';

/** N 常见 / R 前1% / SR 前万分之一 / SSR 前百万分之一 / UR 前亿分之一 */
export type Rarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR';

export type EraId =
  | 'prehistoric'
  | 'xia_shang_zhou'
  | 'chunqiu_zhanguo'
  | 'qin_han'
  | 'weijin'
  | 'sui_tang'
  | 'wudai'
  | 'song_yuan'
  | 'ming'
  | 'qing'
  | 'republic'
  | 'modern_early'
  | 'contemporary';

export type RegionId =
  | 'zhongyuan'
  | 'jiangnan'
  | 'bashu'
  | 'lingnan'
  | 'guanzhong'
  | 'qilu'
  | 'yanzhao'
  | 'jingchu'
  | 'dongbei'
  | 'xibei'
  | 'yungui'
  | 'gangaotai';

export type PackId =
  | 'standard'
  | 'rare'
  | 'gold'
  | 'famous'
  | 'prehistoric'
  | 'namesake';

export type AttributeKey = 'body' | 'mind' | 'joy' | 'fame' | 'charm' | 'luck';

export interface Attributes {
  body: number;
  mind: number;
  joy: number;
  fame: number;
  charm: number;
  luck: number;
}

export interface PersonTalent {
  id: string;
  name: string;
  rarity: Rarity;
  /** 该天赋在 100 亿人中的排名（1 = 最强） */
  rank: number;
  desc: string;
  domain: string;
}

export type AgeStage = 'infant' | 'child' | 'teen' | 'adult' | 'elder';

export interface HappinessFactors {
  needs: number;
  safety: number;
  bonds: number;
  purpose: number;
  comfort: number;
}

export interface HappinessState {
  /** 满足程度，与人口百分位分开；value 保留小数供排名估算。 */
  score: number;
  value: number;
  factors: HappinessFactors;
  temperament: number;
  recent: number;
  label: string;
  summary: string;
}

/**
 * 一张卡 = 某个固定的人（personId）在一生中某个月龄（ageMonths）的切片。
 * 卡片的所有内容都由 personId + ageMonths 确定性推出，id 形如 "1234567890:318"。
 */
export interface PersonCard {
  id: string;
  personId: number;
  serial: string;           // 展示用编号，如 "NO. 01234567890"
  seed: number;             // 像素肖像的随机种子
  name: string;
  nameKind?: NameKind;
  nameVersion?: PersonName['version'];
  gender: '男' | '女';
  rarity: Rarity;
  score: number;            // 卡片分：<100 为 N，100/120/140/160 起分别为 R/SR/SSR/UR
  rankText: string;         // 稀有度中文名
  rankNumber: number;       // 卡片在 100 亿人中的名次
  eraId: EraId;
  eraLabel: string;
  year: number;             // 出生年
  yearText: string;
  birthMonth: number;       // 出生月份 1-12
  currentYear: number;      // 抽到时所处的年份
  ageMonths: number;
  lifespanMonths: number;
  remainingMonths: number | null;
  ageText: string;
  remainingText: string;
  totalLifeText: string;
  lifespan: number;
  isAlive?: boolean;        // 截至 2026 年是否仍在世
  ageStage: AgeStage;
  eraNote?: string;
  lifeRank: number;         // 一生寿命在 100 亿人中的名次
  lifeRarity: Rarity;
  regionId: RegionId;
  birthplace: string;
  occupation: string;
  occupationCategory?: OccupationCategory;
  careerContext?: CareerContext;
  attributes: Attributes;               // 属性分，可超过 100（前 1% 之后每提高一个数量级 +10）
  happiness?: HappinessState;            // 幸福单独采用 0~100 的当下满足指数
  attributeRanks: Attributes;           // 属性在 100 亿人中的名次
  attributeRarity: Record<AttributeKey, Rarity>;
  talents: PersonTalent[];
  wish: string;
  isFamous: boolean;
  famousId?: string;
  /** 名人人生阶段：0 幼年 / 1 青年 / 2 巅峰 */
  famousStage?: 0 | 1 | 2;
  /** 异彩闪卡 */
  isFoil?: boolean;
  bio?: string;
  quote?: string;
  packId?: PackId;
  drawnAt?: number;
  gifted?: boolean;
  /** 同名之缘：玩家输入的名字，卡面以此名展示；人物本身仍是宇宙里固定的那个人 */
  namesake?: string;
}

export interface EraDef {
  id: EraId;
  name: string;
  shortName: string;
  sealText: string;
  periodText: string;
  yearMin: number;
  yearMax: number;
  weight: number;           // 100 亿全史人口权重（单位：亿人）
  maleRatio: number;        // 该时期出生/存世男性比例
  infantMortality: number;  // 5 岁前夭折率
  sealColor: string;
  lifespanRange: [number, number];
  subDynasties: string[];
  occupations: string[];
  wishes: string[];
}

export interface RegionDef {
  id: RegionId;
  name: string;
  shortName: string;
  ancientPlaces: string[];
  imperialPlaces: string[];
  modernPlaces: string[];
}

export interface TalentDef {
  id: string;
  name: string;
  desc: string;
  domain: string;
  minYear?: number;
  maxYear?: number;
  eraTags?: EraId[];
  weight?: number;
  /** 影响体质/智力下限的天赋类别 */
  group?: 'body' | 'mind';
}

export interface FamousStageWish {
  ageYears: number;
  stageLabel?: string;
  wish: string;
  happiness?: number;
  moodNote?: string;
}

export interface FamousPersonDef {
  id: string;
  name: string;
  gender: '男' | '女';
  eraId: EraId;
  eraLabel: string;
  year: number;
  yearText: string;
  lifespan: number;
  regionId: RegionId;
  birthplace: string;
  occupation: string;
  rarity: 'SSR' | 'UR'; // SSR = 历史名人，UR = 世界知名大名人
  attributes: Attributes;
  talentNames: string[];
  wish: string;
  stageWishes?: FamousStageWish[];
  bio: string;
  quote?: string;
}

export type PackTheme =
  | 'ink'
  | 'celadon'
  | 'imperial_purple'
  | 'gilt'
  | 'ochre'
  | 'crimson'
  | 'amber'
  | 'jade'
  | 'azure'
  | 'plum';

export interface PackDef {
  id: PackId;
  name: string;
  subtitle: string;
  seal: string;
  theme: PackTheme;
  rarityBadge: Rarity;
  minRarity?: Rarity;
  guaranteedFamous?: boolean;
  famousRateBoost?: number;
  eraFilter?: EraId[];
  desc: string;
}

export type TrophyGrade = 1 | 2 | 3 | 4 | 5;

export interface TrophyProgress {
  id: string;
  name: string;
  desc: string;
  steps: number[];
  current: number;
  grade: TrophyGrade | 0;
  nextGoal: number | null;
  unit: string;
}

export interface MarketOffer {
  packId: PackId;
  count: number;
  claimed: boolean;
  tag: string;
}

export type CardSnapshot = Pick<PersonCard, 'id' | 'name' | 'nameKind' | 'nameVersion' | 'occupation' | 'occupationCategory' | 'careerContext' | 'attributes' | 'attributeRanks' | 'attributeRarity' | 'talents' | 'wish' | 'happiness' | 'rarity' | 'score' | 'rankNumber' | 'isFoil'>;

export interface CardMeta {
  packId: PackId;
  drawnAt: number;
  gifted?: boolean;
  /** 同名之缘包抽到的卡：玩家当时输入的名字 */
  namesake?: string;
  /** 与完整职业快照一致的评级；模型迁移时整卡统一重算。 */
  rating?: Pick<PersonCard, 'rarity' | 'score' | 'rankNumber'>;
  /** 职业、数值、心愿整体冻结，避免扩展职业清单时重新生成已收集卡。 */
  snapshot?: CardSnapshot;
}

export interface EverStats {
  version: 1;
  totalEver: number;
  srPlus: number;
  ssrPlus: number;
  ur: number;
  foil: number;
  namesakeCount: number;
  eraCounts: Partial<Record<EraId, number>>;
  regionCounts: Partial<Record<RegionId, number>>;
  /** key: famousId, value: bit0=stage0, bit1=stage1, bit2=stage2, bit3=everOwned */
  famousStageMask: Record<string, number>;
}

export interface SaveState {
  version: number;
  happinessModelVersion?: number;
  careerModelVersion?: number;
  nameModelVersion?: number;
  personNames?: Record<string, PersonName>;
  xp: number;
  level: number;
  draws: number;
  chestsAvailable: number;
  /** 已收录卡片的 key（personId:ageMonths），最新的在前 */
  keys: string[];
  cardMeta: Record<string, CardMeta>;
  favorites: string[];
  packInventory: Record<PackId, number>;
  selectedPack: PackId;
  muted: boolean;
  /** 单独关闭抽卡演出音效（不影响界面点击、升级等音效） */
  gachaSfxMuted?: boolean;
  /** 减弱全屏闪光与震屏效果 */
  reduceFlashAndShake?: boolean;
  marketSeed: number;
  marketExpiresAt: number;
  marketFreeClaimed: boolean;
  marketOffers: MarketOffer[];
  unlockedTrophies: Record<string, TrophyGrade>;
  /** 历史曾拥有过的全部卡片 key（用于融卡消耗后仍保留三阶段传记/图鉴成就） */
  everOwnedKeys?: string[];
  /** 增量维护的历史成就聚合统计，避免每次抽卡全量扫描历史卡片 */
  everStats?: EverStats;
  /** 累计融卡次数 */
  fusions?: number;
  /** 玩家自选家乡地域，用于标记「老乡卡」 */
  homeRegion?: RegionId | null;
  /** 是否已开启过首个升级礼包（首个升级礼包固定必得名人包 ×1） */
  firstChestOpened?: boolean;
  /** 是否已展示过“首次获得名人包”的引导提示 */
  firstFamousPackNotified?: boolean;
  /** 气运蓄力值（0~99，满 100 触发「紫气东来」灌注 50% 当前等级经验） */
  luckGauge?: number;
  /** 各奖杯已领取阅历奖励的最高阶位（1~5） */
  claimedTrophyGrades?: Record<string, number>;
  /** 已领取直升阅历奖励的隐藏组合 id 列表 */
  claimedBonds?: string[];
  /** 已领取直升阅历奖励的三阶全传名人 famousId 列表 */
  claimedFullBios?: string[];
}

export interface XpPulseSummary {
  id: number;
  totalXp: number;
  bonusXp: number;
  tags: string[];
  luckGain: number;
  luckBurstCount: number;
  luckBurstXp: number;
}
