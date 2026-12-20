/**
 * 华夏 100 亿人宇宙
 *
 * 1..TOTAL 每个编号都是一个固定存在的人：出生年月、地区、性别、名字、寿命、
 * 六项属性与全部天赋在 100 亿人中的名次，都由编号确定性地推出。
 * 一张卡 = 这个人一生中的某个月龄切片（key = "编号:月龄"）。
 *
 * 稀有度自下而上：先有每项属性/天赋/寿命的真实名次，再取它们的对数几何平均 X，
 * X 越小越稀有。N <100 分，R ≥100（前 1%），SR ≥120，SSR ≥140，UR ≥160。
 */
import { ERAS } from '../data/eras';
import { canRetireOccupation } from '../data/occupations';
import { careerContext, chooseOccupation, familyBackgroundOf, getCareerProfile } from '../data/occupationModel';
import { generateNameRecord, generateNameRecordV1, rememberedPersonName } from '../data/names';
import type { PersonName } from '../data/names';
import { generateChineseName as generateLegacyName } from '../data/legacyNames';
import { REGIONS, REGION_MAP } from '../data/regions';
import { TALENTS, TALENT_BY_NAME, isTalentEligibleForEra } from '../data/talents';
import {
  AgeStage,
  AttributeKey,
  EraDef,
  EraId,
  FamousPersonDef,
  HappinessState,
  Rarity,
  RegionId
} from '../types/game';
import { N_SCORE_X, SCORE_A } from './calibration';
import { LEGACY_N_SCORE_X, LEGACY_SCORE_A } from './legacyCalibration';
import { famousHappiness, generateHappiness, happinessRank } from './happiness';
import { hashString, pickOne, randomFor } from './rng';
export { randomFor } from './rng';

// ==================== 基本常量 ====================

export const TOTAL = 10_000_000_000;

/**
 * 精确模运算（不依赖 BigInt，兼容 Chrome 61 / Android 8.1 WebView）。
 * a < m < 2^36、0 ≤ b < 2^53 时按 16 位分块做 Horner，中间值 < 2^53，结果与 BigInt 完全一致。
 */
function mulMod(a: number, b: number, m: number): number {
  const digits: number[] = [];
  while (b > 0) {
    digits.push(b % 65536);
    b = Math.floor(b / 65536);
  }
  let r = 0;
  for (let i = digits.length - 1; i >= 0; i--) r = (r * 65536 + a * digits[i]) % m;
  return r;
}
const modTotal = (x: number) => ((x % TOTAL) + TOTAL) % TOTAL;
export const PRESENT_YEAR = 2026;
export const PRESENT_MONTH = PRESENT_YEAR * 12 + 11; // 2026 年 12 月

export const TIER_KEYS: Rarity[] = ['N', 'R', 'SR', 'SSR', 'UR'];
/** 名次 ≤ 阈值即达到该档：R 前 1%，SR 前万分之一，SSR 前百万分之一，UR 前亿分之一 */
export const TIER_THRESHOLDS = [TOTAL, 100_000_000, 1_000_000, 10_000, 100];
const R_CUT = TIER_THRESHOLDS[1];

export const ATTR_KEYS: AttributeKey[] = ['body', 'mind', 'joy', 'fame', 'charm', 'luck'];
export const ATTR_NAMES: Record<AttributeKey, string> = {
  body: '体质',
  mind: '智力',
  joy: '幸福',
  fame: '名气',
  charm: '相貌',
  luck: '运气'
};

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));


function weighted<T>(items: Array<[number, T]>, rng: () => number): T {
  let v = rng() * items.reduce((s, [w]) => s + w, 0);
  for (const [w, item] of items) {
    if ((v -= w) < 0) return item;
  }
  return items[items.length - 1][1];
}

// ==================== 名次 / 分数 / 档位 ====================

export const tierForRank = (rank: number): number => {
  for (let t = 4; t >= 0; t--) if (rank <= TIER_THRESHOLDS[t]) return t;
  return 0;
};
export const percentileOfRank = (rank: number) => ((TOTAL - rank) * 100) / TOTAL;
export const rankForPercentile = (pct: number) =>
  clamp(Math.round(TOTAL * (1 - pct / 100)), 1, TOTAL);

/** 前 1% 以外：分数 = 百分位（0-98）；前 1% 以内每提高一个数量级 +10 分，最高约 179 */
export function scoreForRank(rank: number): number {
  if (rank >= R_CUT) return Math.floor((TOTAL - rank) / R_CUT);
  return Math.floor(99 + 10 * Math.log10(R_CUT / rank) + 1e-10);
}
export function rankForScore(score: number): number {
  if (score < 99) return rankForPercentile(score + 0.25);
  return Math.max(1, Math.floor(R_CUT * 10 ** ((99 - score) / 10)));
}

const SCORE_Q = 0.632747328071192;
export const TIER_X = [Infinity, SCORE_A, SCORE_A * SCORE_Q ** 2, SCORE_A * SCORE_Q ** 4, SCORE_A * SCORE_Q ** 6];
const LEGACY_TIER_X = [Infinity, LEGACY_SCORE_A, LEGACY_SCORE_A * SCORE_Q ** 2, LEGACY_SCORE_A * SCORE_Q ** 4, LEGACY_SCORE_A * SCORE_Q ** 6];

export function scoreForX(x: number, legacy = false): number {
  const a = legacy ? LEGACY_SCORE_A : SCORE_A;
  const table = legacy ? LEGACY_N_SCORE_X : N_SCORE_X;
  if (x <= a) return Math.floor(100 + (10 * Math.log(x / a)) / Math.log(SCORE_Q) + 1e-9);
  let score = 0;
  while (score < 98 && score < table.length && x < table[score]) score++;
  return score;
}
/** 卡片在 100 亿人中的名次（由连续的 X 算出，而非取整后的分数） */
export function rankForX(x: number, legacy = false): number {
  const a = legacy ? LEGACY_SCORE_A : SCORE_A;
  if (x <= a) {
    const s = 100 + (10 * Math.log(x / a)) / Math.log(SCORE_Q);
    return Math.max(1, Math.floor(R_CUT * 10 ** ((100 - s) / 10)));
  }
  const table = legacy ? LEGACY_N_SCORE_X : N_SCORE_X;
  let above: number; // 有多大比例的人 X 比它更大（更差）
  if (!table.length) above = 0.5;
  else if (x >= table[0]) above = 0.01 * clamp(Math.log(TOTAL / x) / Math.log(TOTAL / table[0]), 0, 1);
  else {
    let k = 0;
    while (k < table.length - 1 && x < table[k + 1]) k++;
    const hi = table[k];
    const lo = table[k + 1] ?? a;
    const frac = clamp(Math.log(hi / x) / Math.log(hi / lo), 0, 1);
    above = (k + 1 + frac) / 100;
  }
  return clamp(Math.round(TOTAL * (1 - above)), R_CUT + 1, TOTAL);
}
export const tierForX = (x: number): number => {
  for (let t = 4; t >= 0; t--) if (x <= TIER_X[t]) return t;
  return 0;
};

// ==================== 名次置换：每个名次恰好对应一个人 ====================

interface RankSource {
  multiplier: number;
  offset: number;
  inverse: number;
}

function inverseMod(value: number): number {
  let [r0, r1] = [TOTAL, value % TOTAL];
  let [t0, t1] = [0, 1];
  while (r1) {
    const q = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - q * r1];
    [t0, t1] = [t1, t0 - q * t1];
  }
  return modTotal(t0);
}

function makeSource(seed: number, salt: number): RankSource {
  const rng = randomFor(seed, salt);
  let m = 2 * Math.floor(rng() * (TOTAL / 2)) + 1;
  if (m % 5 === 0) m += 2; // 与 10^10 互素
  const multiplier = m;
  return { multiplier, offset: Math.floor(rng() * TOTAL), inverse: inverseMod(multiplier) };
}

const rankOf = (s: RankSource, index: number) =>
  ((mulMod(s.multiplier, index, TOTAL) + s.offset) % TOTAL) + 1;
/** 反查：在该项排第 rank 名的是哪个编号 */
const idForRank = (s: RankSource, rank: number) =>
  mulMod(modTotal(rank - 1 - s.offset), s.inverse, TOTAL) + 1;

const ATTR_SOURCES = ATTR_KEYS.map((_, i) => makeSource(18769 + i * 821, 0x6b55193d));
const TALENT_SOURCES = TALENTS.map((t) => makeSource(hashString(t.id) % 1_000_000_007, 0xbb67ae85));
/** 不受时代限制的天赋（天生特质），天才块可以抬升它们 */
const INNATE_TALENTS = TALENTS.flatMap((t, i) =>
  t.minYear === undefined && t.maxYear === undefined && !t.eraTags ? [i] : []
);
const LEARNED_TALENT = TALENTS.map((t) => !INNATE_TALENTS.includes(TALENTS.indexOf(t)));

// ==================== 出生：编号 → 时代 / 年月 ====================

const ERA_BOUNDS: number[] = (() => {
  const total = ERAS.reduce((s, e) => s + e.weight, 0);
  let acc = 0;
  return ERAS.map((e) => {
    acc += e.weight;
    return Math.round((TOTAL * acc) / total);
  });
})();
ERA_BOUNDS[ERA_BOUNDS.length - 1] = TOTAL;

export function eraIndexOfId(id: number): number {
  for (let i = 0; i < ERA_BOUNDS.length; i++) if (id <= ERA_BOUNDS[i]) return i;
  return ERA_BOUNDS.length - 1;
}
export function eraIdRange(eraIndex: number): [number, number] {
  return [eraIndex === 0 ? 1 : ERA_BOUNDS[eraIndex - 1] + 1, ERA_BOUNDS[eraIndex]];
}

function birthYearFloat(era: EraDef, t: number): number {
  if (era.id === 'prehistoric') {
    if (t < 0.15) return -1_700_000 + (t / 0.15) * 1_500_000; // 旧石器早中期
    if (t < 0.4) return -200_000 + ((t - 0.15) / 0.25) * 190_000; // 旧石器晚期
    return -10_000 + ((t - 0.4) / 0.6) * (10_000 - 2071); // 新石器
  }
  const end = era.id === 'contemporary' ? (PRESENT_MONTH + 1) / 12 : era.yearMax;
  return era.yearMin + t * (end - era.yearMin);
}

// 各时代出生地区比例（与 REGIONS 顺序无关，按 id 映射）
const REGION_WEIGHT_ROWS: Record<EraId, Partial<Record<RegionId, number>>> = {
  prehistoric: { zhongyuan: 11, jiangnan: 10, bashu: 8, lingnan: 9, guanzhong: 10, qilu: 9, yanzhao: 9, jingchu: 9, dongbei: 6, xibei: 7, yungui: 10, gangaotai: 2 },
  xia_shang_zhou: { zhongyuan: 26, jiangnan: 6, bashu: 6, lingnan: 3, guanzhong: 16, qilu: 14, yanzhao: 10, jingchu: 8, dongbei: 2, xibei: 5, yungui: 2, gangaotai: 0.5 },
  chunqiu_zhanguo: { zhongyuan: 22, jiangnan: 9, bashu: 7, lingnan: 3, guanzhong: 13, qilu: 15, yanzhao: 11, jingchu: 11, dongbei: 2, xibei: 4, yungui: 2, gangaotai: 0.5 },
  qin_han: { zhongyuan: 22, jiangnan: 9, bashu: 9, lingnan: 4, guanzhong: 13, qilu: 15, yanzhao: 11, jingchu: 9, dongbei: 2, xibei: 4, yungui: 2, gangaotai: 0.5 },
  weijin: { zhongyuan: 16, jiangnan: 14, bashu: 10, lingnan: 6, guanzhong: 11, qilu: 12, yanzhao: 11, jingchu: 10, dongbei: 2, xibei: 4, yungui: 3, gangaotai: 0.5 },
  sui_tang: { zhongyuan: 18, jiangnan: 16, bashu: 11, lingnan: 6, guanzhong: 12, qilu: 11, yanzhao: 10, jingchu: 9, dongbei: 2, xibei: 3, yungui: 2, gangaotai: 0.5 },
  wudai: { zhongyuan: 14, jiangnan: 20, bashu: 12, lingnan: 8, guanzhong: 8, qilu: 10, yanzhao: 10, jingchu: 11, dongbei: 2, xibei: 2, yungui: 3, gangaotai: 0.5 },
  song_yuan: { zhongyuan: 12, jiangnan: 26, bashu: 12, lingnan: 10, guanzhong: 5, qilu: 10, yanzhao: 8, jingchu: 11, dongbei: 2, xibei: 1.5, yungui: 2, gangaotai: 0.5 },
  ming: { zhongyuan: 12, jiangnan: 22, bashu: 8, lingnan: 10, guanzhong: 5, qilu: 11, yanzhao: 10, jingchu: 13, dongbei: 2, xibei: 2, yungui: 4, gangaotai: 1 },
  qing: { zhongyuan: 10, jiangnan: 18, bashu: 12, lingnan: 12, guanzhong: 4, qilu: 10, yanzhao: 9, jingchu: 13, dongbei: 5, xibei: 2, yungui: 5, gangaotai: 1.5 },
  republic: { zhongyuan: 11, jiangnan: 16, bashu: 13, lingnan: 12, guanzhong: 4, qilu: 11, yanzhao: 10, jingchu: 11, dongbei: 7, xibei: 2, yungui: 5, gangaotai: 2 },
  modern_early: { zhongyuan: 10, jiangnan: 15, bashu: 12, lingnan: 13, guanzhong: 4, qilu: 11, yanzhao: 10, jingchu: 11, dongbei: 7, xibei: 2.5, yungui: 5, gangaotai: 2 },
  contemporary: { zhongyuan: 10, jiangnan: 16, bashu: 10, lingnan: 16, guanzhong: 4, qilu: 10, yanzhao: 9, jingchu: 10, dongbei: 5, xibei: 2.5, yungui: 5, gangaotai: 2.5 }
};
const REGION_WEIGHTS: Record<EraId, Array<[number, RegionId]>> = Object.fromEntries(
  ERAS.map((e) => [e.id, REGIONS.map((r) => [REGION_WEIGHT_ROWS[e.id][r.id] ?? 1, r.id] as [number, RegionId])])
) as Record<EraId, Array<[number, RegionId]>>;

// ==================== 寿命模型（Gompertz） ====================

const GOMPERTZ_B = 0.1;
const GOMPERTZ_MODE_SHIFT = 5.5;
function gompertzAge(mean: number, u: number): number {
  const c = Math.exp(-GOMPERTZ_B * (mean + GOMPERTZ_MODE_SHIFT));
  return Math.log(Math.exp(15 * GOMPERTZ_B) - Math.log(u) / c) / GOMPERTZ_B;
}
function gompertzSurvival(years: number, mean: number): number {
  if (years <= 15) return 1;
  const c = Math.exp(-GOMPERTZ_B * (mean + GOMPERTZ_MODE_SHIFT));
  return Math.exp(-c * (Math.exp(GOMPERTZ_B * years) - Math.exp(15 * GOMPERTZ_B)));
}

interface EraLife {
  underFive: number;
  young: number;
  adultMean: number;
}
function eraLife(era: EraDef): EraLife {
  const [lo, hi] = era.lifespanRange;
  const young =
    era.id === 'prehistoric' ? 0.15
    : era.id === 'wudai' ? 0.14
    : era.id === 'republic' ? 0.07
    : era.id === 'modern_early' ? 0.03
    : era.id === 'contemporary' ? 0.008
    : 0.09;
  return { underFive: era.infantMortality, young, adultMean: lo + (hi - lo) * 0.45 };
}
const ERA_LIFE = ERAS.map(eraLife);

/** 寿命超过 months 个月的人在全部 100 亿人中的占比 */
export function lifespanSurvival(months: number): number {
  if (months < 1) return 1;
  if (months >= 122 * 12) return 0;
  const underFive = 1 - Math.sqrt(Math.min(1, months / 59));
  const youth = clamp((months - 59) / 120, 0, 1);
  const young = months < 60 ? 1 : 1 - (Math.sqrt(0.64 + 0.8 * youth) - 0.8) / 0.4;
  const years = (months + 0.5) / 12;
  let last = 0;
  let survival = 0;
  ERAS.forEach((_, i) => {
    const { underFive: uf, young: yg, adultMean } = ERA_LIFE[i];
    const adult =
      months < 180 ? 1 : 0.5 * gompertzSurvival(years, adultMean + 1.8) + 0.5 * gompertzSurvival(years, adultMean - 1.8);
    survival += ((ERA_BOUNDS[i] - last) / TOTAL) * (uf * underFive + yg * young + (1 - uf - yg) * adult);
    last = ERA_BOUNDS[i];
  });
  return clamp(survival, 0, 1);
}
const lifeRankCache = new Map<number, number>();
export function lifeRank(months: number): number {
  let r = lifeRankCache.get(months);
  if (r === undefined) {
    r = Math.max(1, Math.round(1 + lifespanSurvival(months) * TOTAL));
    lifeRankCache.set(months, r);
  }
  return r;
}
/** 寿命徽章：活到 94 / 115 / 120 / 122 岁分别为 R / SR / SSR / UR */
export function lifespanTier(months: number): number {
  return [94, 115, 120, 122].filter((y) => months >= y * 12).length;
}

// ==================== 历史大事件 ====================

export function detectHistoricalEvent(eraId: EraId, year: number, regionId: RegionId): { crisis: boolean; note: string } {
  if (eraId === 'prehistoric') {
    if (year < -200000) return { crisis: true, note: '冰期交替，先民靠火种与石器艰难求生' };
    if (year < -15000) return { crisis: true, note: '末次冰期前后，逐水草渔猎采集维生' };
    return { crisis: false, note: '新石器聚落渐兴，稻粟与陶器初成' };
  }
  if (eraId === 'wudai') return { crisis: true, note: '五代十国城头变幻，乱世赋役沉重' };
  if (year >= 184 && year <= 220) return { crisis: true, note: '汉末群雄并起，战乱与大疫交织' };
  if (year >= 304 && year <= 320 && ['zhongyuan', 'guanzhong', 'yanzhao'].includes(regionId))
    return { crisis: true, note: '永嘉之乱爆发，中原百姓纷纷南渡' };
  if (year >= 627 && year <= 649) return { crisis: false, note: '贞观年间休养生息，长安气象渐盛' };
  if (year >= 713 && year <= 754) return { crisis: false, note: '开元盛世，万里商路与诗酒正酣' };
  if (year >= 755 && year <= 763) return { crisis: true, note: '安史之乱起，北方州县动荡不安' };
  if (year >= 1125 && year <= 1141 && ['zhongyuan', 'yanzhao', 'jiangnan'].includes(regionId))
    return { crisis: true, note: '靖康变起，宋金交兵山河动荡' };
  if (year >= 1270 && year <= 1279) return { crisis: true, note: '宋元易代之际，南北烽火未歇' };
  if (year >= 1627 && year <= 1644 && ['guanzhong', 'zhongyuan', 'yanzhao'].includes(regionId))
    return { crisis: true, note: '明末北方连年大旱，饥馑与瘟疫并发' };
  if (year >= 1680 && year <= 1770) return { crisis: false, note: '康乾年间世局渐稳，市井与人丁俱旺' };
  if (year >= 1851 && year <= 1864 && ['jiangnan', 'lingnan', 'jingchu'].includes(regionId))
    return { crisis: true, note: '太平天国战火延烧长江南北' };
  if (year >= 1937 && year <= 1945) {
    if (year >= 1942 && year <= 1943 && regionId === 'zhongyuan')
      return { crisis: true, note: '中原大饥荒与战火叠加的苦寒年景' };
    return { crisis: true, note: '全面抗战岁月，烽火连天物资紧缺' };
  }
  if (year >= 1959 && year <= 1961) return { crisis: true, note: '三年困难时期，处处精打细算过日子' };
  if (year >= 1966 && year <= 1978) {
    if (year >= 1977) return { crisis: false, note: '恢复高考春雷初响，年轻人重新翻开课本' };
    return { crisis: false, note: '赤脚医生走乡串户，公社与工厂热火朝天' };
  }
  if (year >= 1979 && year <= 1999) {
    if (year <= 1989) return { crisis: false, note: '改革开放春风初起，集市与厂矿焕发新机' };
    return { crisis: false, note: '九十年代下海潮涌，霓虹灯与录像厅亮满街头' };
  }
  if (year >= 2000) {
    if (year <= 2009) return { crisis: false, note: '新世纪头十年，网吧、手机与高楼飞速铺开' };
    if (year <= 2019) return { crisis: false, note: '高铁纵横、扫码普及，城市节奏越走越快' };
    return { crisis: false, note: '万物互联的当下，屏幕内外烟火依然' };
  }
  if (year >= -140 && year <= -87) return { crisis: false, note: '汉武年间丝路初通，关中商旅云集' };
  if (year >= 1000 && year <= 1124) return { crisis: false, note: '北宋市井繁华，茶坊瓦舍灯火彻夜' };
  if (year >= 1142 && year <= 1269) {
    if (['jiangnan', 'lingnan', 'jingchu', 'bashu', 'yungui', 'gangaotai'].includes(regionId))
      return { crisis: false, note: '南宋偏安江南，临安市巷烟雨熙攘' };
    return { crisis: false, note: '南北对峙格局渐稳，市集与商旅往来不绝' };
  }
  if (year >= 1403 && year <= 1435) return { crisis: false, note: '永乐宣德年间，宝船远航、市镇渐兴' };
  if (year >= 1573 && year <= 1620) {
    if (regionId === 'jiangnan') return { crisis: false, note: '晚明江南商贸活跃，刻书与戏曲风行' };
    return { crisis: false, note: '晚明市镇商贸渐兴，戏曲话本流传四方' };
  }
  if (year >= 1771 && year <= 1795) return { crisis: false, note: '乾隆中后期人丁兴旺，南北商旅与茶楼繁盛' };
  if (year >= 1796 && year <= 1840) return { crisis: false, note: '嘉道年间烟火稠密，茶馆戏园热闹非凡' };
  if (year >= 1865 && year <= 1911) return { crisis: false, note: '晚清洋务初兴，电报、轮船与老茶馆并存' };
  if (year >= 1912 && year <= 1936) return { crisis: false, note: '民国初年新旧交汇，洋车、报童与老街并行' };
  if (year >= 1949 && year <= 1958) return { crisis: false, note: '新中国百废待兴，城乡处处热气腾腾' };
  const calmByEra: Partial<Record<EraId, string>> = {
    xia_shang_zhou: '青铜礼器初成，桑田与城邑渐起',
    chunqiu_zhanguo: '列国并立，铁犁与百家之声传遍四方',
    qin_han: '车同轨书同文，郡县乡里烟火渐安',
    weijin: '门阀清谈与山林坞堡并存的年代',
    sui_tang: '运河帆影连南北，胡汉风物交融',
    song_yuan: '瓦舍说书与海外商船往来不绝',
    ming: '市镇集市兴旺，宗族与作坊遍布城乡',
    qing: '人丁兴旺，票号茶楼遍布南北街巷',
    republic: '新旧交替的年代，街巷里满是变数与盼头'
  };
  return { crisis: false, note: calmByEra[eraId] || '中国历史长河中的寻常一年' };
}

// ==================== 身份 ====================

export interface Identity {
  id: number;
  famous?: FamousPersonDef;
  eraIndex: number;
  era: EraDef;
  birthMonth: number; // 绝对月份 = 年 * 12 + 月
  birthYear: number;
  month: number; // 0-11
  life: number; // 一生总月数
  maxAge: number; // 可被抽到的最大月龄（不超过 2026 年）
  regionId: RegionId;
  gender: '男' | '女';
  name: string;
  nameKind?: PersonName['kind'];
  nameVersion?: PersonName['version'];
  adultMean: number;
}

// ---- 名人：编号在 TOTAL 之外，每人有固定编号（支持网页版异步分片注册） ----
const LIVING_FAMOUS = new Set(['tuyouyou', 'fan_jinshi', 'zhang_guimei']); // 只收录一生已完整的人
export const FAMOUS_POOL: FamousPersonDef[] = [];
const FAMOUS_BY_ID = new Map<number, FamousPersonDef>();
const FAMOUS_ID_OF = new Map<string, number>();
const FAMOUS_NAME_SET = new Set<string>();
let famousReady = false;
const famousReadyListeners = new Set<() => void>();

export const isFamousReady = () => famousReady;
export const hasAnyFamous = () => FAMOUS_POOL.length > 0;

export function onFamousReady(listener: () => void): () => void {
  if (famousReady) {
    listener();
    return () => {};
  }
  famousReadyListeners.add(listener);
  return () => {
    famousReadyListeners.delete(listener);
  };
}

/** 支持分片增量注册名人库：到达一片立刻可用；markComplete=true 时标记全部就绪 */
export function registerFamousPeople(people: readonly FamousPersonDef[], markComplete = true): void {
  let added = false;
  for (const def of people) {
    if (LIVING_FAMOUS.has(def.id) || FAMOUS_ID_OF.has(def.id)) continue;
    FAMOUS_POOL.push(def);
    let id = TOTAL + 1 + (hashString(def.id) % 900_000);
    while (FAMOUS_BY_ID.has(id)) id++;
    FAMOUS_BY_ID.set(id, def);
    FAMOUS_ID_OF.set(def.id, id);
    FAMOUS_NAME_SET.add(def.name.replace(/（[^）]*）/g, '').trim());
    if (identityCache.has(id)) identityCache.delete(id);
    added = true;
  }
  if (added) {
    stageList = null;
  }
  if (markComplete && !famousReady) {
    famousReady = true;
    for (const key of [...identityCache.keys()]) {
      if (key > TOTAL) identityCache.delete(key);
    }
  }
  if (added || markComplete) {
    for (const fn of [...famousReadyListeners]) {
      try { fn(); } catch { /* 忽略单个订阅者异常 */ }
    }
    if (famousReady) famousReadyListeners.clear();
  }
}

export const isFamousId = (id: number) =>
  FAMOUS_BY_ID.has(id) || (!famousReady && Number.isSafeInteger(id) && id > TOTAL && id <= TOTAL + 950_000);
export const famousIdOf = (defId: string) => FAMOUS_ID_OF.get(defId);
export const famousDefOf = (defId: string): FamousPersonDef | undefined => {
  const numId = FAMOUS_ID_OF.get(defId);
  return numId !== undefined ? FAMOUS_BY_ID.get(numId) : undefined;
};
export const isValidPersonId = (id: number) =>
  Number.isSafeInteger(id) && (
    (id >= 1 && id <= TOTAL) ||
    FAMOUS_BY_ID.has(id) ||
    (!famousReady && id > TOTAL && id <= TOTAL + 950_000)
  );

function eraIndexOfYear(year: number): number {
  for (let i = ERAS.length - 1; i >= 0; i--) if (year >= ERAS[i].yearMin) return i;
  return 0;
}

const identityCache = new Map<number, Identity>();
function cachePut<K, V>(map: Map<K, V>, key: K, value: V, limit = 6000) {
  if (map.size >= limit) map.delete(map.keys().next().value as K);
  map.set(key, value);
}

export function identityOf(id: number): Identity {
  const cached = identityCache.get(id);
  if (cached) {
    const known = rememberedPersonName(id);
    if (known) Object.assign(cached, { name: known.name, nameKind: known.kind, nameVersion: known.version });
    return cached;
  }
  const identity = FAMOUS_BY_ID.has(id)
    ? famousIdentity(id, FAMOUS_BY_ID.get(id)!)
    : id > TOTAL
      ? famousIdentity(id, {
          id: `pending_${id}`,
          name: '历史名人',
          gender: '男',
          eraId: 'sui_tang',
          eraLabel: '史册载入中',
          year: 700,
          yearText: '载入中',
          lifespan: 60,
          regionId: 'zhongyuan',
          birthplace: '华夏九州',
          occupation: '历史名人录载入中',
          rarity: 'SSR',
          attributes: { body: 80, mind: 80, joy: 60, fame: 90, charm: 80, luck: 60 },
          talentNames: ['审势布局', '过目不忘', '一呼百应'],
          wish: '正在翻开史册…',
          bio: '历史名人录后台载入中，片刻即现。'
        })
      : ordinaryIdentity(id);
  cachePut(identityCache, id, identity);
  return identity;
}

function ordinaryIdentity(id: number): Identity {
  const eraIndex = eraIndexOfId(id);
  const era = ERAS[eraIndex];
  const [lo, hi] = eraIdRange(eraIndex);
  const t = (id - lo + 0.5) / (hi - lo + 1);
  const birthMonth = Math.floor(birthYearFloat(era, t) * 12);
  const birthYear = Math.floor(birthMonth / 12);
  const month = birthMonth - birthYear * 12;

  const rng = randomFor(id, 0x243f6a88);
  const regionId = weighted(REGION_WEIGHTS[era.id], rng);
  const gender: '男' | '女' = rng() < era.maleRatio ? '男' : '女';
  const nameContext = { regionId, family: familyBackgroundOf(id), personId: id };
  let naming = rememberedPersonName(id) ?? generateNameRecord(era.id, gender, randomFor(id, 0x6e47a1c3), undefined, birthYear, nameContext);
  for (let retry = 1; retry <= 4 && !rememberedPersonName(id) && FAMOUS_NAME_SET.has(naming.name); retry++) {
    naming = generateNameRecord(era.id, gender, randomFor(id, 0x6e47a1c3 ^ (retry * 0x9e3779b1)), undefined, birthYear, nameContext);
  }
  const name = naming.name;

  const base = ERA_LIFE[eraIndex];
  const { crisis } = detectHistoricalEvent(era.id, birthYear, regionId);
  const underFive = crisis ? Math.min(0.55, base.underFive + 0.1) : base.underFive;
  const young = base.young + (crisis ? 0.05 : 0);
  const adultMean = base.adultMean - (crisis ? 4 : 0);
  const roll = rng();
  let life: number;
  if (roll < underFive) life = 1 + Math.floor(59 * rng() ** 2);
  else if (roll < underFive + young) life = 60 + Math.floor(120 * rng() * (0.8 + 0.2 * rng()));
  else
    life = clamp(
      Math.round(12 * gompertzAge(adultMean + (gender === '女' ? 1.8 : -1.8), Math.max(1e-12, rng()))),
      180,
      122 * 12
    );
  const maxAge = Math.max(0, Math.min(life - 1, PRESENT_MONTH - birthMonth));
  return { id, eraIndex, era, birthMonth, birthYear, month, life, maxAge, regionId, gender, name, nameKind: naming.kind, nameVersion: naming.version, adultMean };
}

function famousIdentity(id: number, def: FamousPersonDef): Identity {
  const rng = randomFor(id, 0x1f83d9ab);
  const month = Math.floor(rng() * 12);
  const birthYear = def.year;
  const life = Math.max(12, def.lifespan * 12 + Math.floor(rng() * 12));
  const eraIndex = Math.max(0, ERAS.findIndex((e) => e.id === def.eraId));
  return {
    id,
    famous: def,
    eraIndex: eraIndex >= 0 ? eraIndex : eraIndexOfYear(def.year),
    era: ERAS[eraIndex],
    birthMonth: birthYear * 12 + month,
    birthYear,
    month,
    life,
    maxAge: life - 1,
    regionId: def.regionId,
    gender: def.gender,
    name: def.name,
    adultMean: ERA_LIFE[eraIndex].adultMean
  };
}

/** 升级旧存档时，按发布前的固定规则找回原姓名，保留旧版本的撞名回避顺序。 */
export function legacyNameForPerson(id: number): PersonName {
  const identity = identityOf(id);
  if (identity.famous) return { name: identity.famous.name, kind: 'formal', version: 0 };
  const { era, gender, birthYear } = identity;
  let name = generateLegacyName(era.id, gender, randomFor(id, 0x6e47a1c3), undefined, birthYear);
  for (let retry = 1; retry <= 4 && FAMOUS_NAME_SET.has(name); retry++) {
    name = generateLegacyName(era.id, gender, randomFor(id, 0x6e47a1c3 ^ (retry * 0x9e3779b1)), undefined, birthYear);
  }
  return { name, kind: era.id === 'prehistoric' ? 'prehistoric' : 'formal', version: 0 };
}

export function v1NameForPerson(id: number): PersonName {
  const identity = identityOf(id);
  if (identity.famous) return { name: identity.famous.name, kind: 'formal', version: 1 };
  const { era, gender, birthYear, regionId } = identity;
  const nameContext = { regionId, family: familyBackgroundOf(id), personId: id };
  let naming = generateNameRecordV1(era.id, gender, randomFor(id, 0x6e47a1c3), undefined, birthYear, nameContext);
  for (let retry = 1; retry <= 4 && FAMOUS_NAME_SET.has(naming.name); retry++) {
    naming = generateNameRecordV1(era.id, gender, randomFor(id, 0x6e47a1c3 ^ (retry * 0x9e3779b1)), undefined, birthYear, nameContext);
  }
  return naming;
}

// ==================== 天才块：固定一批人天生 SR / SSR / UR ====================

const GIFT_MULT = 2654435761;
const GIFT_OFFSET = 7919;
const GIFT_INVERSE = inverseMod(GIFT_MULT);
/** [档位, 起始槽位, 人数]：200 个 UR、3 万 SSR、200 万 SR、2000 万 R */
const GIFT_BLOCKS: Array<[number, number, number]> = [
  [4, 0, 200],
  [3, 200, 30_000],
  [2, 30_200, 2_000_000],
  [1, 2_030_200, 20_000_000]
];
const giftSlotOf = (id: number) => (mulMod(GIFT_MULT, id - 1, TOTAL) + GIFT_OFFSET) % TOTAL;
const idForGiftSlot = (slot: number) =>
  mulMod(modTotal(slot - GIFT_OFFSET), GIFT_INVERSE, TOTAL) + 1;

export function giftTierOf(id: number): number {
  if (id > TOTAL) return 0;
  const k = giftSlotOf(id);
  for (const [tier, first, count] of GIFT_BLOCKS) if (k >= first && k < first + count) return tier;
  return 0;
}
function randomGiftId(tier: number, u: number): number {
  const block = GIFT_BLOCKS.find(([t]) => t === tier)!;
  return idForGiftSlot(block[1] + Math.floor(u * block[2]));
}

// ==================== 原始名次 ====================

interface RawRanks {
  attrs: number[];
  talents: number[];
}

function naturalRanks(id: number): RawRanks {
  const index = id - 1;
  return {
    attrs: ATTR_SOURCES.map((s) => rankOf(s, index)),
    talents: TALENT_SOURCES.map((s) => rankOf(s, index))
  };
}

/** 偏科奇才：按目标档位选 1~3 项主属性或天赋拉到顶尖，其余维度保留普通人分布 */
function giftBuild(tier: number, attempt: number, id: number, natural: RawRanks): RawRanks {
  const out: RawRanks = { attrs: natural.attrs.slice(), talents: natural.talents.slice() };
  const style = randomFor(id, 0x91f6)();
  const r = randomFor(id, 0x91f70000 + attempt);
  const attrSlots = [0, 1, 2, 4, 5];
  const n =
    tier === 1 ? 1
    : tier === 2 ? (style < 0.45 ? 1 : 2)
    : tier === 3 ? 2
    : style < 0.25 ? 3 : 2;
  const baseExp = Math.log10(TIER_THRESHOLDS[tier]) + 1.2 - attempt * 0.55;
  const talentPick = INNATE_TALENTS.slice().sort(() => r() - 0.5).slice(0, 6);
  const pool: Array<['a' | 't', number]> = [
    ...attrSlots.map((a) => ['a', a] as ['a', number]),
    ...talentPick.map((t) => ['t', t] as ['t', number])
  ].sort(() => r() - 0.5);
  for (let k = 0; k < n; k++) {
    const [kind, i] = pool[k];
    const rank = Math.max(1, Math.floor(10 ** Math.max(0, baseExp - r() * 1.4)));
    if (kind === 'a') out.attrs[i] = rank;
    else out.talents[i] = rank;
  }
  return out;
}

const rawCache = new Map<number, RawRanks>();
function rawRanksOf(identity: Identity): RawRanks {
  const hit = rawCache.get(identity.id);
  if (hit) return hit;
  const natural = naturalRanks(identity.id);
  let result = natural;
  const tier = giftTierOf(identity.id);
  if (tier) {
    let found: RawRanks | null = null;
    let fallback: RawRanks | null = null;
    let last = natural;
    const minA = identity.maxAge >= 15 * 12 ? 15 * 12 : 0;
    const span = Math.max(0, identity.maxAge - minA);
    for (let attempt = 0; attempt < 18 && !found; attempt++) {
      const build = giftBuild(tier, attempt, identity.id, natural);
      last = build;
      for (const f of [0.2, 0.45, 0.7, 0.92]) {
        // 天赋底色的选取独立于当下幸福处境，职业训练仍参与属性结构。
        const t = core(identity, minA + Math.floor(span * f), build, true).tier;
        if (t === tier) {
          found = build;
          break;
        }
        if (t > tier && !fallback) fallback = build;
      }
    }
    result = found ?? fallback ?? last;
  }
  cachePut(rawCache, identity.id, result);
  return result;
}

// ==================== 职业 ====================

export function ageStageOf(months: number): AgeStage {
  if (months < 24) return 'infant';
  if (months < 13 * 12) return 'child';
  if (months < 18 * 12) return 'teen';
  if (months < 60 * 12) return 'adult';
  return 'elder';
}

function occupationOf(identity: Identity, age: number, year: number): string {
  const { era } = identity;
  const stage = ageStageOf(age);
  const rng = randomFor(identity.id, 0xc3194a51 + stage.length);
  if (stage === 'infant') return era.id === 'prehistoric' ? '部落幼婴' : year >= 2000 ? '新生宝宝' : '襁褓婴儿';
  const context = careerContext(identity, age, year);
  if (stage === 'child') {
    if (era.id === 'prehistoric') return '部落小孩';
    if (age < 3 * 12) return '居家成长的孩子';
    if (year >= 1912) {
      if (age < 6 * 12) return pickOne(['幼儿园小朋友', '居家成长的孩子'], rng);
      return context.education >= 1 ? pickOne(['小学生', '乡间学童'], rng) : '帮家里做事的孩子';
    }
    if (age >= 6 * 12 && context.education >= 1) return '家塾学童';
    return age < 6 * 12 ? '家中幼童' : pickOne(['村口放牛娃', '帮家里拾柴火的孩子'], rng);
  }
  if (stage === 'teen') {
    if (era.id === 'prehistoric') return '部落少年';
    if (year >= 1912 && context.education >= 1) {
      return age < 16 * 12 ? '中学生' : context.education >= 2 ? pickOne(['高中生', '职校学徒'], rng) : '青年学徒';
    }
    if (year < 1912 && context.education >= 1) return identity.gender === '女' ? '家中读书的少年' : '书院少年';
    return context.apprenticeship ? '铺子学徒' : '帮家里干农活的少年';
  }
  // 按当前年份和实际年龄筛选；远古也使用完整职业池，不再覆盖成四种固定身份。
  const workEra = ERAS[eraIndexOfYear(year)];
  let job = chooseOccupation(workEra.occupations, identity, age, year);
  if (stage === 'elder' && year >= 1980 && canRetireOccupation(job) && !job.includes('退休')) job = `退休${job}`;
  return job;
}

// ==================== 快照核心：某人在某月龄的属性 / 天赋 / 分数 ====================

export interface AttrValue {
  rank: number;
  score: number;
  tier: number;
}
export interface TagValue {
  i: number;
  rank: number;
  tier: number;
}
export interface Core {
  year: number;
  occupation: string;
  attrs: AttrValue[];
  tags: TagValue[];
  x: number;
  score: number;
  tier: number;
  happiness?: HappinessState;
}

const toAttr = (rank: number): AttrValue => ({ rank, score: scoreForRank(rank), tier: tierForRank(rank) });

function traitFloor(tags: TagValue[], group: 'body' | 'mind', seedRank: number): number {
  let pct = 0;
  for (const tag of tags) {
    if (TALENTS[tag.i].group !== group) continue;
    const floor = [0, 69, 84, 94, 97.5][tag.tier];
    pct = Math.max(pct, floor + Math.min(98.8, Math.max(0, 99.6 - floor)) * percentileOfRank(seedRank) * 0.003);
  }
  return pct;
}

type FameClass = 'obscure' | 'local' | 'public';
interface RoleProfile {
  // [body, mind, joy, fame, charm, luck] 偏移量
  delta: [number, number, number, number, number, number];
  fameClass: FameClass;
}

function occupationProfile(occupation: string, _eraId: EraId, stage: AgeStage): RoleProfile {
  if (stage !== 'adult' && stage !== 'elder') {
    return { delta: [0, 0, 0, 0, 0, 0], fameClass: 'obscure' };
  }
  const career = getCareerProfile(occupation);
  if (career) return { delta: career.delta, fameClass: career.fameClass };
  if (/乐师|乐坊|琵琶|说书|戏园|主播/.test(occupation)) {
    const bodyDelta = occupation.includes('武生') ? 16 : -6;
    return { delta: [bodyDelta, 4, 4, 0, 18, 2], fameClass: 'public' };
  }
  if (/猎|石器|守火|战车|御手|戍卒|兵|将|帅|修堤|筑堤|铁|冶|铸|挑夫|脚夫|车夫|船工|水手|船夫|外卖|骑手|石油|拖拉机|机械师|垦荒|石斧|划手|投递/.test(occupation)) {
    const fameClass: FameClass = /将|帅|领队/.test(occupation) ? 'local' : 'obscure';
    return { delta: [26, -10, -4, 0, -4, -2], fameClass };
  }
  if (/史官|巫祝|日影|私学|策士|门客|抄书|太学|文书|郎中|医|隐士|宾客|参谋|僧|举子|书生|山长|监生|教书|先生|教员|老师|大学|校对|排版|刻书|软件|研发|航天|电报|通事|画/.test(occupation)) {
    const fameClass: FameClass = /山长|策士|参谋|史官|巫祝|郎中|医|画师|先生|教书|老师/.test(occupation) ? 'local' : 'obscure';
    return { delta: [-14, 28, 2, 0, 0, 2], fameClass };
  }
  if (/商|票号|老板|掌柜|厂长|亭长|摊主|货郎|营业员|柜员|跑堂/.test(occupation)) {
    const fameClass: FameClass = /亭长|厂长|行商|掌柜|老板/.test(occupation) ? 'local' : 'obscure';
    return { delta: [-6, 10, 4, 0, 4, 8], fameClass };
  }
  if (/玉器|青瓷|瓷|紫砂|绣|骨针|象牙|刻纹|点茶|陶艺|织锦|宋锦|手艺|银楼|照相|木匠/.test(occupation)) {
    return { delta: [4, 12, 4, 0, 4, 0], fameClass: 'obscure' };
  }
  return { delta: [12, -6, -2, 0, -4, -2], fameClass: 'obscure' };
}

function fameExposure(year: number, age: number, fameClass: FameClass, rawPct: number): number {
  if (age < 24) return clamp(rawPct * 0.03, 0, 3);
  if (age < 156) return clamp(1 + rawPct * 0.08, 1, 9);
  if (age < 216) return clamp(2 + rawPct * 0.13, 2, 16);

  const eraBonus = year >= 2000 ? 5 : year >= 1950 ? 2 : year < -2070 ? -3 : 0;
  const careerBonus = Math.min(8, (age - 216) / 60);
  const ratio = rawPct / 100;
  if (fameClass === 'obscure') {
    return clamp(2 + 16 * ratio ** 1.35 + eraBonus * 0.5 + careerBonus * 0.4, 1, 24);
  }
  if (fameClass === 'local') {
    return clamp(12 + 34 * ratio ** 1.15 + eraBonus + careerBonus * 0.7, 8, 56);
  }
  return clamp(26 + 46 * ratio + eraBonus * 1.2 + careerBonus, 20, 82);
}

const FAMOUS_FAME_SLOTS = 1000; // 名人占据名气榜最前面的位置

function ordinaryAttrs(identity: Identity, age: number, year: number, occupation: string, raw: RawRanks, tags: TagValue[], happiness?: HappinessState): AttrValue[] {
  const r = raw.attrs;
  const p = r.map(percentileOfRank);
  const stage = ageStageOf(age);
  const profile = occupationProfile(occupation, identity.era.id, stage);
  const { crisis } = detectHistoricalEvent(identity.era.id, year, identity.regionId);
  const lifeYears = identity.life / 12;
  const ageYears = age / 12;
  const relLife = lifeYears - identity.adultMean;

  // 去水桶化基础曲线：集中在 10~58，均值约 32
  const base = (axis: number) => 10 + 48 * (p[axis] / 100) ** 1.15;

  // 个体偏科扰动：从 5 项非名气维度中确定性选出 1 项长板 (+14~22) 和 1 项短板 (-10~-16)
  const quirk = [0, 0, 0, 0, 0, 0];
  const qRng = randomFor(identity.id, 0x7a31);
  const qAxes = [0, 1, 2, 4, 5];
  const hiIdx = Math.floor(qRng() * qAxes.length);
  let loIdx = Math.floor(qRng() * (qAxes.length - 1));
  if (loIdx >= hiIdx) loIdx++;
  quirk[qAxes[hiIdx]] = 14 + qRng() * 8;
  quirk[qAxes[loIdx]] = -(10 + qRng() * 6);

  const longevityFloor =
    lifeYears >= 120 ? 88 : lifeYears >= 110 ? 76 : lifeYears >= 100 ? 60 : lifeYears >= 90 ? 44 : lifeYears >= 80 ? 26 : 0;

  let bodyPct = Math.max(
    longevityFloor,
    base(0) + quirk[0] + profile.delta[0] + clamp(relLife * 0.45, -14, 16) + (identity.era.id === 'prehistoric' ? 12 : 0),
    traitFloor(tags, 'body', r[0])
  );
  let mindPct = Math.max(
    base(1) + quirk[1] + profile.delta[1] + (identity.era.id === 'prehistoric' ? -10 : 0),
    traitFloor(tags, 'mind', r[1])
  );
  const career = getCareerProfile(occupation);
  if (stage === 'adult' || stage === 'elder') {
    mindPct = Math.max(mindPct, career?.mindFloor ?? 0);
    bodyPct = Math.max(bodyPct, career?.bodyFloor ?? 0);
  }
  let luckPct = base(5) + quirk[5] + profile.delta[5] + clamp(relLife * 0.35, -14, 14) + (crisis ? -10 : 0);
  let looksPct = base(4) + quirk[4] + profile.delta[4] - clamp((ageYears - 62) * 0.25, 0, 10);
  let joyPct =
    base(2) +
    quirk[2] +
    profile.delta[2] +
    (crisis ? -18 : year >= 1985 ? 8 : 0) +
    (identity.era.id === 'prehistoric' ? -12 : 0) +
    (bodyPct - 45) * 0.08 +
    (luckPct - 45) * 0.08;

  // 早夭强衰减（按总寿命压低命运底色）
  if (lifeYears < 3) {
    bodyPct = clamp(bodyPct * 0.26, 2, 18);
    luckPct = clamp(luckPct * 0.22, 1, 14);
    joyPct = clamp(joyPct * 0.35, 3, 20);
    looksPct = clamp(looksPct * 0.72, 8, 48);
  } else if (lifeYears < 15) {
    const f = 0.3 + 0.55 * ((lifeYears - 3) / 12);
    bodyPct = clamp(bodyPct * f, 4, 42);
    luckPct = clamp(luckPct * (0.25 + 0.45 * ((lifeYears - 3) / 12)), 2, 28);
    joyPct = clamp(joyPct * (0.45 + 0.4 * ((lifeYears - 3) / 12)), 5, 40);
  } else if (lifeYears < 28) {
    const penalty = (28 - lifeYears) / 13;
    luckPct = clamp(luckPct - penalty * 24, 4, 85);
    bodyPct = clamp(bodyPct - penalty * 14, 6, 88);
    joyPct = clamp(joyPct - penalty * 12, 5, 82);
  }

  // 当前年龄段发育/衰老曲线
  if (ageYears < 2) {
    bodyPct = Math.min(bodyPct * 0.45, 22);
    mindPct = Math.min(mindPct * 0.2, 14);
    looksPct = Math.min(looksPct, 52);
    joyPct = Math.min(joyPct * 0.65, 36);
  } else if (ageYears < 6) {
    bodyPct *= 0.58;
    mindPct *= 0.36;
    looksPct = Math.min(looksPct, 65);
  } else if (ageYears < 13) {
    bodyPct *= 0.74;
    mindPct *= 0.62;
  } else if (ageYears < 18) {
    bodyPct *= 0.88;
    mindPct *= 0.84;
  }
  if (ageYears > 60) {
    bodyPct = Math.max(4, bodyPct - (ageYears - 60) * 0.95);
  }

  bodyPct = clamp(bodyPct, 1, 98.5);
  mindPct = clamp(mindPct, 1, 98.5);
  joyPct = clamp(joyPct, 1, 98.5);
  looksPct = clamp(looksPct, 1, 98.5);
  luckPct = clamp(luckPct, 1, 98.5);

  // 未满 15 岁或未活过 15 岁，不触发 100+ 破框属性
  const canPeak = lifeYears >= 15 && ageYears >= 15;
  const keep = (axis: number, pct: number) => (canPeak && r[axis] <= R_CUT ? r[axis] : rankForPercentile(pct));

  const exposure = clamp(fameExposure(year, age, profile.fameClass, p[3]), 0.5, 98.5);
  let fameRank = rankForPercentile(exposure);
  if (canPeak && r[3] <= R_CUT && profile.fameClass !== 'obscure') {
    const penalty = profile.fameClass === 'public' ? 1 : 8;
    const candidate = r[3] * penalty + FAMOUS_FAME_SLOTS + 5000;
    if (candidate <= R_CUT) fameRank = candidate;
  }

  // 被夹到上下限的人会挤在同一个名次上：按人散开到旁边的名次段
  const spread = (rank: number, axis: number) => {
    const u = randomFor(identity.id, 0x5b10 + axis)();
    if (rank >= TOTAL) return TOTAL - Math.floor(u * (R_CUT - 1));
    if (rank <= R_CUT) return rank;
    return clamp(Math.round(rank * (1 + (u - 0.5) * 0.04)), R_CUT + 1, TOTAL);
  };
  const ranks = [
    keep(0, bodyPct),
    keep(1, mindPct),
    keep(2, joyPct),
    fameRank,
    keep(4, looksPct),
    keep(5, luckPct)
  ].map(spread);
  const attrs = ranks.map(toAttr);
  if (happiness) {
    const rank = happinessRank(happiness.value);
    attrs[2] = { score: happiness.score, rank, tier: tierForRank(rank) };
  }
  return attrs;
}

/** 一年的历史暴露逐步传导，不在跨年或灾乱标签切换时突然扣固定分。 */
export function happinessForPerson(identity: Identity, age: number, occupation: string): HappinessState {
  if (identity.famous) return famousHappiness(identity.id, age, identity.famous);
  let crisis = 0;
  for (let offset = 0; offset < 12; offset++) {
    const year = identity.birthYear + Math.floor((identity.month + Math.max(0, age - offset)) / 12);
    if (detectHistoricalEvent(identity.era.id, year, identity.regionId).crisis) crisis += 1 / 12;
  }
  return generateHappiness({ personId: identity.id, ageMonths: age, occupation, crisis });
}

function cardX(attrs: AttrValue[], tags: TagValue[], life: number | null): number {
  let sum = 0;
  let count = 0;
  for (const a of attrs) {
    sum += Math.log(a.rank);
    count++;
  }
  if (life !== null) {
    sum += Math.log(lifeRank(life));
    count++;
  }
  for (const t of tags) {
    if (t.tier >= 1) {
      sum += Math.log(t.rank);
      count++;
    }
  }
  return Math.exp(sum / count);
}

function core(identity: Identity, age: number, raw?: RawRanks, legacy = false): Core {
  if (identity.famous) return famousCore(identity, age, legacy);
  const ranks = raw ?? rawRanksOf(identity);
  const year = identity.birthYear + Math.floor((identity.month + age) / 12);
  const occupation = occupationOf(identity, age, year);
  const tags: TagValue[] = [];
  ranks.talents.forEach((rank, i) => {
    if (rank > R_CUT) return;
    if (!isTalentEligibleForEra(TALENTS[i], identity.era.id, year)) return;
    if (LEARNED_TALENT[i] && age < 72) return; // 技艺类天赋 6 岁后才显露
    tags.push({ i, rank, tier: tierForRank(rank) });
  });
  tags.sort((a, b) => a.rank - b.rank);
  const happiness = legacy ? undefined : happinessForPerson(identity, age, occupation);
  const attrs = ordinaryAttrs(identity, age, year, occupation, ranks, tags, happiness);
  const x = cardX(attrs, tags, identity.life);
  const thresholds = legacy ? LEGACY_TIER_X : TIER_X;
  let tier = 0;
  for (let t = 4; t >= 0; t--) if (x <= thresholds[t]) { tier = t; break; }
  return { year, occupation, attrs, tags, x, score: scoreForX(x, legacy), tier, happiness };
}

// ==================== 名人：稀有度随人生阶段变化 ====================

function famousStages(identity: Identity): number[] {
  const life = identity.life;
  const lifeYears = life / 12;
  if (lifeYears <= 20) {
    // 早逝英才（如夏完淳、霍去病）按寿命比例切分，确保能进入自身标定的巅峰稀有度
    const child = Math.max(12, Math.round(life * 0.35));
    const rise = Math.max(child + 12, Math.round(life * 0.65));
    return [0, Math.min(child, life - 2), Math.min(rise, life - 1), life];
  }
  const child = Math.min(14 * 12, Math.max(12, Math.round(life * 0.35)));
  const rise = Math.max(child + 12, Math.min(30 * 12, 12 * Math.max(16, Math.round(lifeYears * 0.45))));
  return [0, Math.min(child, life - 2), Math.min(rise, life - 1), life];
}
export function famousStageIndex(identity: Identity, age: number): 0 | 1 | 2 {
  const [, child, rise] = famousStages(identity);
  if (age < child) return 0;
  if (age < rise) return 1;
  return 2;
}
function famousTarget(def: FamousPersonDef) {
  return def.rarity === 'UR' ? 4 : 3;
}
function famousStageTier(identity: Identity, age: number): number {
  const target = famousTarget(identity.famous!);
  const st = famousStageIndex(identity, age);
  // 历史名人幼年最低为 R（UR 巨擘幼年为 SR），青年为 SR/SSR，巅峰为 SSR/UR
  if (st === 0) return Math.max(1, target - 2);
  if (st === 1) return target - 1;
  return target;
}

function smoothStep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/** 连续分直接换算名次，避免先取整再查表导致大量名人并列同一名次 */
function rankForContinuousScore(score: number): number {
  if (score < 99) return rankForPercentile(clamp(score + 0.25, 0.01, 98.99));
  return Math.max(1, Math.floor(R_CUT * 10 ** ((99 - score) / 10)));
}

/** 名人非名气属性连续映射：消除 93->94 断崖，并让 97~100 达到 SSR/UR 级别 */
function mapFamousAttrScore(raw: number, isUr: boolean, jitter: number): number {
  const s = clamp(raw, 1, 100);
  let mapped: number;
  if (s <= 80) {
    mapped = s;
  } else if (s <= 90) {
    mapped = 80 + (s - 80) * 1.8;
  } else {
    mapped = 98 + (s - 90) ** 1.25 * 3.85 + (isUr && s >= 98 ? 3 : 0);
  }
  return clamp(mapped + jitter, 1, 178.5);
}

const BODY_TALENTS = new Set([
  '天生神力', '身手敏捷', '身轻如燕', '爆发惊人', '不畏寒暑', '筋骨易愈', '行远耐劳', '夜目如炬', '打制石器', '留存火种'
]);
const CHARM_TALENTS = new Set([
  '一呼百应', '舌灿莲花', '娓娓道来', '妙语解颐', '踏歌有节', '语言天成'
]);
const CRAFT_TALENTS = new Set([
  '丹青妙手', '笔走龙蛇', '音律通神', '耳辨宫商', '慧眼辨色', '品茗识香', '五味调和', '舌尖知味', '嗅觉灵敏', '手巧心灵', '榫卯结构感', '观火辨窑'
]);
const LUCK_TALENTS = new Set(['逢凶化吉', '福至心灵', '胆大包天', '百折不挠']);

/** 各领域公认的“圣 / 祖 / 殿堂宗师”锚点加权，避免跨界或现代数值溢价压倒历史标杆 */
const TALENT_MASTER_BONUS: Record<string, Record<string, number>> = {
  丹青妙手: {
    wudaozi: 24, gukaizhi: 20, zhangzeduan: 18, wangximeng: 17, qibaishi: 15,
    huanggongwang: 14, fankuan: 14, zhangdaqian: 13, tangyin: 12, shitao: 12
  },
  天生神力: {
    xiangyu: 22, licunxiao: 20, guanyu: 14, chiyou: 14, lvbu: 12, dianwei: 10
  },
  音律通神: {
    shikuang: 28, boya: 26, kui_music: 24, jikang: 21, jiangkui: 20,
    nieer: 19, xianxinghai: 18, abing: 17, liutianhua: 16, caiwenji: 15,
    heluting: 14, meilanfang: 10
  },
  五味调和: {
    yiyin: 24, paoding: 18, yiya: 15, songwusao: 13, husihui: 11
  },
  辨草识药: {
    shennong: 24, zhangzhongjing: 20, lishizhen: 19, sunsimiao: 18, huatuo: 16, bianque: 15
  },
  观火辨窑: {
    ouyezi: 22, tangying: 18, ganjiang: 16, shidabin: 15, bisheng: 13
  },
  出口成章: {
    libai: 18, dufu: 17, sushi: 16, caoxueqin: 15, quyuan: 14, luxun: 13, liqingzhao: 12
  },
  审势布局: {
    sunwu: 18, zhugeliang: 18, hanxin: 15, caocao: 14, lishimin: 14, zhangliang: 13
  },
  一呼百应: {
    huangdi: 18, qinshihuang: 16, sunzhongshan: 13, liubang: 11
  },
  笔走龙蛇: {
    wangxizhi: 22, yanzhenqing: 17, zhangxu: 15, huaisu: 14, liugongquan: 14, ouyangxun: 13, zhaomengfu: 12
  },
  传道授业: {
    kongzi: 24, mengzi: 17, zhuxi: 15, caiyuanpei: 14, taoxingzhi: 13, xunzi: 13
  },
  妙语解颐: {
    houbaolin: 20, laoshe: 18, zhaolirong: 17, masanli: 16, liubaorui: 15, lin_yutang: 14, wumengda: 12
  },
  娓娓道来: {
    shantianfang: 20, shinaian: 16, shencongwen: 15, shitiesheng: 14, hushi: 13, sanmao: 12, wangzengqi: 12
  },
  榫卯结构感: {
    luban: 22, mozi: 16, liang_sicheng: 14, maoyisheng: 13, beiyuming: 13, linhuiyin: 12, lijie: 12, yuhao: 12, leifada: 12
  }
};

function talentFitScore(def: FamousPersonDef, talentName: string, slotIdx: number): number {
  const a = def.attributes;
  let attrScore: number;
  if (BODY_TALENTS.has(talentName)) {
    // 体能武艺类纯看体魄，不掺智识干扰
    attrScore = a.body;
  } else if (CHARM_TALENTS.has(talentName)) {
    attrScore = a.charm * 0.55 + a.mind * 0.45;
  } else if (CRAFT_TALENTS.has(talentName)) {
    // 书画、音乐、烹饪、制瓷等专业技艺剥离颜值 charm 绑架，专注造诣与声望
    attrScore = a.mind * 0.7 + a.fame * 0.3;
  } else if (LUCK_TALENTS.has(talentName)) {
    attrScore = a.luck * 0.55 + a.body * 0.25 + a.mind * 0.2;
  } else {
    attrScore = a.mind * 0.8 + a.fame * 0.2;
  }
  // 主业壁垒：第 1 核心天赋稳压跨界第 2/3 副业，防止副业大咖挤掉行业鼻祖
  const slotBonus = slotIdx === 0 ? 48 : slotIdx === 1 ? 16 : 0;
  const fameBonus = (a.fame - 88) * 1.15 + (def.rarity === 'UR' ? 4.5 : 0);
  const masterBonus = slotIdx === 0 ? (TALENT_MASTER_BONUS[talentName]?.[def.id] ?? 0) : 0;
  const tieBreak = (hashString(`${def.id}:${talentName}`) % 1000) * 1e-5;
  return slotBonus + attrScore * 0.65 + fameBonus + masterBonus + tieBreak;
}

let famousTalentRankCache: Map<string, number> | null = null;

function ensureFamousTalentRanks(): Map<string, number> {
  if (famousTalentRankCache) return famousTalentRankCache;
  const byTalent = new Map<string, { def: FamousPersonDef; slot: number; power: number }[]>();
  for (const def of FAMOUS_POOL) {
    def.talentNames.forEach((tName, slot) => {
      let arr = byTalent.get(tName);
      if (!arr) {
        arr = [];
        byTalent.set(tName, arr);
      }
      arr.push({ def, slot, power: talentFitScore(def, tName, slot) });
    });
  }

  const map = new Map<string, number>();
  for (const [tName, entries] of byTalent.entries()) {
    entries.sort((a, b) => b.power - a.power);
    // 该天赋是否存在以它为第 1 核心主业的名人
    const hasPrimaryOwner = entries.some((e) => e.slot === 0);
    let lastRank = 0;

    entries.forEach((entry, pos) => {
      const { def, slot } = entry;
      let rank: number;
      if (!hasPrimaryOwner) {
        // 极少数纯辅助感官天赋（全池无人放在第 1 顺位）：从前几十名起平滑排布，为百亿普通人留出榜首空间
        const base = 18 + pos * 24 + (slot === 2 ? 35 : 0);
        rank = Math.max(lastRank + 1, base);
      } else if (pos < 10) {
        // 有主业名人的天赋：前 10 席严格连续占满 #1 ~ #10，不跳号、不留空
        rank = pos + 1;
      } else if (pos < 30) {
        // #11 ~ #90 区间：平滑展开（步长 2 ~ 4）
        const step = slot === 0 ? 2 : slot === 1 ? 3 : 4;
        rank = lastRank + step;
      } else if (pos < 80) {
        // #90 ~ #550 区间：步长 5 ~ 9
        const step = slot === 0 ? 5 : slot === 1 ? 7 : 9;
        rank = lastRank + step;
      } else {
        // 超热门天赋后段（#550 ~ #1800）：步长 10 ~ 14，稳居两千名以内
        const step = slot === 0 ? 9 : slot === 1 ? 11 : 14;
        rank = lastRank + step;
      }
      if (rank <= lastRank) rank = lastRank + 1;
      lastRank = rank;
      map.set(`${def.id}:${tName}:${slot}`, rank);
    });
  }
  famousTalentRankCache = map;
  return map;
}

function famousPeakTalentRank(defId: string, talentName: string, slot: number): number {
  return ensureFamousTalentRanks().get(`${defId}:${talentName}:${slot}`) ?? 120;
}

function famousCore(identity: Identity, age: number, legacy = false): Core {
  const def = identity.famous!;
  const tier = famousStageTier(identity, age);
  const target = famousTarget(def);
  const st = famousStageIndex(identity, age);
  const isUr = target === 4;
  const [, childBound, riseBound] = famousStages(identity);
  const ageYears = age / 12;
  const year = identity.birthYear + Math.floor((identity.month + age) / 12);
  const attrs = ATTR_KEYS.map((key, axisIdx) => {
    const s = def.attributes[key];
    const u = randomFor(identity.id, 0x42a1 + axisIdx * 131)();
    const jitter = (u - 0.5) * 4.2;
    let continuousScore: number;
    if (key === 'fame') {
      if (st === 0) {
        continuousScore = clamp(4 + ageYears * 1.4 + u * 6, 3, 32);
      } else if (st === 1) {
        const progress = smoothStep((age - childBound) / Math.max(12, riseBound - childBound));
        const lo = isUr ? 110 : 100;
        const hi = isUr ? 132 : 118;
        continuousScore = lo + (hi - lo) * progress + Math.max(0, s - 92) * 0.8 + (u - 0.5) * 5;
      } else {
        const base = isUr
          ? 159 + Math.max(0, s - 94) * 2.8
          : 139 + Math.max(0, s - 91) * 2.4;
        continuousScore = clamp(base + (u - 0.5) * 3.6, isUr ? 159 : 139, 178.9);
      }
    } else {
      continuousScore = mapFamousAttrScore(s, isUr, jitter);
      if (key === 'body') {
        if (ageYears < 18) {
          const factor = 0.34 + 0.66 * smoothStep(ageYears / 18);
          continuousScore = Math.min(continuousScore, 88) * factor + Math.max(0, continuousScore - 88) * factor * 0.4;
        } else if (ageYears > 60) {
          const decay = Math.min(0.28, (ageYears - 60) * 0.0075);
          continuousScore = Math.max(20, continuousScore * (1 - decay));
        }
      } else if (key === 'mind') {
        if (ageYears < 16) {
          const factor = 0.42 + 0.58 * smoothStep(ageYears / 16);
          continuousScore = Math.min(continuousScore, 96) * factor + Math.max(0, continuousScore - 96) * factor * 0.35;
        }
      }
    }
    return toAttr(rankForContinuousScore(continuousScore));
  });
  const happiness = legacy ? undefined : famousHappiness(identity.id, age, def);
  if (happiness) {
    const rank = happinessRank(happiness.value);
    attrs[2] = { score: happiness.score, rank, tier: tierForRank(rank) };
  }
  // 天赋排名：直接使用全池真实唯一巅峰排位（青年/幼年按成长进度平滑缩放），按名次从强到弱排序展示，不篡改真实名次
  const tags: TagValue[] = def.talentNames
    .flatMap((name, k) => {
      const i = TALENTS.findIndex((t) => t.id === TALENT_BY_NAME[name]?.id);
      if (i < 0) return [];
      const u = randomFor(identity.id, 0x71c3 + k * 97)();
      const peakRank = famousPeakTalentRank(def.id, name, k);
      let rank: number;
      if (st === 2) {
        rank = peakRank;
      } else if (st === 1) {
        const progress = smoothStep((age - childBound) / Math.max(12, riseBound - childBound));
        const mult = (6.8 - 3.2 * progress) * (0.9 + u * 0.2);
        rank = Math.max(peakRank + 6, Math.round(peakRank * mult));
      } else {
        const childProgress = smoothStep(age / Math.max(12, childBound));
        const mult = (85 - 45 * childProgress) * (0.88 + u * 0.24);
        rank = Math.max(peakRank + 30, Math.round(peakRank * mult));
      }
      rank = Math.min(rank, TOTAL - 1);
      return [{ i, rank, tier: tierForRank(rank) }];
    })
    .sort((a, b) => a.rank - b.rank);
  const u = randomFor(identity.id, 0x3c6ef372 + tier)();
  const thresholds = legacy ? LEGACY_TIER_X : TIER_X;
  const x = tier >= 1 ? thresholds[tier] * (0.35 + 0.5 * u) : (legacy ? LEGACY_SCORE_A : SCORE_A) * (1.3 + u);
  return { year, occupation: def.occupation, attrs, tags, x, score: scoreForX(x, legacy), tier, happiness };
}

export interface FamousStage {
  identity: Identity;
  start: number;
  span: number;
  tier: number;
}
let stageList: FamousStage[] | null = null;
export function famousStageList(): FamousStage[] {
  if (stageList) return stageList;
  stageList = [];
  for (const def of FAMOUS_POOL) {
    const identity = identityOf(FAMOUS_ID_OF.get(def.id)!);
    const b = famousStages(identity);
    for (let k = 1; k < b.length; k++) {
      if (b[k] <= b[k - 1]) continue;
      stageList.push({ identity, start: b[k - 1], span: b[k] - b[k - 1], tier: famousStageTier(identity, b[k - 1]) });
    }
  }
  return stageList;
}

// ==================== 公开：快照 ====================

export interface Snapshot extends Core {
  identity: Identity;
  age: number;
}

export function snapshot(id: number, age: number): Snapshot {
  const identity = identityOf(id);
  const a = clamp(Math.floor(age), 0, identity.maxAge);
  return { ...core(identity, a), identity, age: a };
}

/** 只在升级存档时恢复已获得的旧评级，不参与新卡抽取。 */
export function legacySnapshot(id: number, age: number): Snapshot {
  const identity = identityOf(id);
  const a = clamp(Math.floor(age), 0, identity.maxAge);
  return { ...core(identity, a, undefined, true), identity, age: a };
}

export const personKey = (id: number, age: number) => `${id}:${age}`;
export function parseKey(key: string): { id: number; age: number } | null {
  const m = /^(\d{1,12}):(\d{1,4})$/.exec(key);
  if (!m) return null;
  const id = Number(m[1]);
  const age = Number(m[2]);
  if (!isValidPersonId(id)) return null;
  if (age > identityOf(id).maxAge) return null;
  return { id, age };
}

export function regionName(regionId: RegionId) {
  return REGION_MAP[regionId]?.shortName ?? regionId;
}

// ==================== 公开：按档位抽人 ====================

function secureRandom(): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const a = new Uint32Array(2);
    crypto.getRandomValues(a);
    return ((a[0] & 0x1fffff) * 4294967296 + a[1]) / 2 ** 53;
  }
  return Math.random();
}
const randInt = (lo: number, hi: number) => lo + Math.floor(secureRandom() * (hi - lo + 1));

export interface DrawFilter {
  eras?: EraId[];
}

function eraAllowed(eraIndex: number, filter?: DrawFilter) {
  return !filter?.eras || filter.eras.includes(ERAS[eraIndex].id);
}

function randomOrdinaryId(filter?: DrawFilter): number {
  if (!filter?.eras) return randInt(1, TOTAL);
  const ranges = ERAS.flatMap((e, i) => (filter.eras!.includes(e.id) ? [eraIdRange(i)] : []));
  const total = ranges.reduce((s, [lo, hi]) => s + hi - lo + 1, 0);
  let k = Math.floor(secureRandom() * total);
  for (const [lo, hi] of ranges) {
    if (k <= hi - lo) return lo + k;
    k -= hi - lo + 1;
  }
  return ranges[0][0];
}

/** 从名人的人生阶段中按时长加权抽一个指定档位的切片 */
export function drawFamousOfTiers(tiers: number[], owned: Set<string>, filter?: DrawFilter): Snapshot | null {
  const pool = famousStageList().filter(
    (s) => tiers.includes(s.tier) && eraAllowed(s.identity.eraIndex, filter)
  );
  if (!pool.length) return null;
  // 先选人，再在此人符合档位的阶段里选月龄
  const people = new Map<number, FamousStage[]>();
  for (const s of pool) {
    const list = people.get(s.identity.id) ?? [];
    list.push(s);
    people.set(s.identity.id, list);
  }
  const ids = [...people.keys()];
  for (let n = 0; n < 60; n++) {
    const stages = people.get(ids[Math.floor(secureRandom() * ids.length)])!;
    const months = stages.reduce((s, st) => s + st.span, 0);
    let offset = Math.floor(secureRandom() * months);
    const stage = stages.find((st) => (offset < st.span ? true : ((offset -= st.span), false)))!;
    const snap = snapshot(stage.identity.id, stage.start + offset);
    if (!owned.has(personKey(snap.identity.id, snap.age))) return snap;
  }
  return null;
}

function drawGifted(tier: number, owned: Set<string>, filter?: DrawFilter): Snapshot | null {
  const id = randomGiftId(tier, secureRandom());
  if (!eraAllowed(eraIndexOfId(id), filter)) return null;
  const identity = identityOf(id);
  if (identity.life < 15 * 12 || identity.maxAge < 15 * 12) return null;
  const minA = 15 * 12;
  const span = identity.maxAge - minA;
  const ages = [
    ...Array.from({ length: 8 }, () => randInt(minA, identity.maxAge)),
    ...[0.2, 0.45, 0.7, 0.92].map((f) => minA + Math.floor(span * f))
  ];
  for (const age of ages) {
    const snap = snapshot(id, age);
    if (snap.tier === tier && !owned.has(personKey(id, snap.age))) return snap;
  }
  return null;
}

/** R：一半来自天才块，一半通过反查“某一项恰好排进前 1%”的人 */
function drawRareByInversion(owned: Set<string>, filter?: DrawFilter): Snapshot | null {
  const useTalent = secureRandom() < 0.64;
  const source = useTalent
    ? TALENT_SOURCES[INNATE_TALENTS[Math.floor(secureRandom() * INNATE_TALENTS.length)]]
    : ATTR_SOURCES[[0, 1, 2, 4, 5][Math.floor(secureRandom() * 5)]];
  const rank = randInt(TIER_THRESHOLDS[2] + 1, TIER_THRESHOLDS[1]);
  const id = idForRank(source, rank);
  if (!eraAllowed(eraIndexOfId(id), filter)) return null;
  const identity = identityOf(id);
  if (identity.life < 15 * 12 || identity.maxAge < 15 * 12) return null;
  const snap = snapshot(id, randInt(15 * 12, identity.maxAge));
  return snap.tier === 1 && !owned.has(personKey(id, snap.age)) ? snap : null;
}

/** 精准抽取某位历史名人的指定人生阶段切片（供融卡升阶使用） */
export function drawFamousStage(famousId: string, stageIdx: 0 | 1 | 2, owned: Set<string>): Snapshot | null {
  const id = FAMOUS_ID_OF.get(famousId);
  if (!id) return null;
  const identity = identityOf(id);
  const b = famousStages(identity);
  const start = b[stageIdx];
  const end = Math.max(start + 1, b[stageIdx + 1]);
  const span = Math.max(1, end - start);
  for (let n = 0; n < 30; n++) {
    const age = start + Math.floor(secureRandom() * span);
    const snap = snapshot(id, age);
    if (!owned.has(personKey(id, snap.age))) return snap;
  }
  return snapshot(id, start + Math.floor(span / 2));
}

// 大幅提升 R/SR 中历史名人的出现比例；SSR 与 UR 固定 100% 为真实历史名人
const FAMOUS_SHARE = [0, 0.06, 0.28, 1, 1];

/** 从指定档位的真实历史名人切片中兜底抽取（仅在随机抽样未命中未拥有切片或全切片均已收集时触发，绝不回退为虚构人物） */
function drawAnyFamousOfTier(tier: number, owned: Set<string>, filter?: DrawFilter): Snapshot | null {
  let pool = famousStageList().filter(
    (s) => s.tier === tier && eraAllowed(s.identity.eraIndex, filter)
  );
  if (!pool.length && filter) {
    pool = famousStageList().filter((s) => s.tier === tier);
  }
  if (!pool.length) return null;

  const people = new Map<number, FamousStage[]>();
  for (const s of pool) {
    const list = people.get(s.identity.id) ?? [];
    list.push(s);
    people.set(s.identity.id, list);
  }
  const ids = [...people.keys()];
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(secureRandom() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }

  for (const id of ids) {
    const stages = people.get(id)!;
    const totalMonths = stages.reduce((s, st) => s + st.span, 0);
    // 先随机探查，若人数极少或接近全收集则做线性扫描确保找出未拥有切片
    const probes = totalMonths <= 240 ? totalMonths : Math.min(36, totalMonths);
    const startOffset = Math.floor(secureRandom() * totalMonths);
    for (let p = 0; p < probes; p++) {
      let offset = (startOffset + p) % totalMonths;
      const stage = stages.find((st) => (offset < st.span ? true : ((offset -= st.span), false)))!;
      const age = stage.start + offset;
      if (!owned.has(personKey(id, age))) {
        return snapshot(id, age);
      }
    }
  }

  // 若该档位全部名人的全部月龄切片都已被收集，仍返回真实历史名人切片
  const fallbackStage = pool[Math.floor(secureRandom() * pool.length)];
  const fallbackAge = fallbackStage.start + Math.floor(secureRandom() * fallbackStage.span);
  return snapshot(fallbackStage.identity.id, fallbackAge);
}

export function drawSnapshotOfTier(tier: number, owned: Set<string>, filter?: DrawFilter): Snapshot {
  for (let t = tier; t >= 0; t--) {
    if (t >= 3) {
      const famous = drawFamousOfTiers([t], owned, filter) ?? drawAnyFamousOfTier(t, owned, filter);
      if (famous) return famous;
      continue;
    }
    if (t >= 1 && secureRandom() < FAMOUS_SHARE[t]) {
      const famous = drawFamousOfTiers([t], owned, filter);
      if (famous) return famous;
    }
    const tries = t === 0 ? 400 : t === 1 ? 600 : 300;
    for (let n = 0; n < tries; n++) {
      let snap: Snapshot | null;
      if (t === 0) {
        const id = randomOrdinaryId(filter);
        const s = snapshot(id, randInt(0, identityOf(id).maxAge));
        snap = s.tier === 0 && !owned.has(personKey(id, s.age)) ? s : null;
      } else if (t === 1) {
        snap = secureRandom() < 0.5 ? drawGifted(1, owned, filter) : drawRareByInversion(owned, filter);
      } else {
        snap = drawGifted(t, owned, filter);
      }
      if (snap) return snap;
    }
    if (t >= 1) {
      const famous = drawFamousOfTiers([t], owned, filter);
      if (famous) return famous;
    }
  }
  // 理论上到不了这里
  const id = randomOrdinaryId(filter);
  return snapshot(id, randInt(0, identityOf(id).maxAge));
}

// ==================== 名次细节（供界面展示） ====================

export const exceededPercent = (rank: number) => percentileOfRank(rank).toFixed(rank <= R_CUT ? 6 : 2);
export const TALENT_LIST = TALENTS;

// ==================== 同名之缘 ====================

/** 同名卡多半是玩家拿自己的名字在抽，所以只挑一生活过 50 岁的人，不让「自己」早早夭折 */
export const NAMESAKE_MIN_LIFE = 50 * 12;

const normName = (s: string) => s.normalize('NFKC').replace(/（[^）]*）/g, '').replace(/[\s·•・.\-]/g, '').toLowerCase();
let famousByName: Map<string, number> | null = null;
/** 与输入名字完全相同的历史名人编号（没有则为 undefined） */
export function famousIdByName(name: string): number | undefined {
  if (!famousByName) {
    famousByName = new Map();
    for (const [id, def] of FAMOUS_BY_ID) {
      const key = normName(def.name);
      if (key && !famousByName.has(key)) famousByName.set(key, id);
    }
  }
  return famousByName.get(normName(name));
}

/** 名人本人：随机一个还没拥有的人生切片 */
export function drawFamousNamesake(id: number, owned: Set<string>): Snapshot | null {
  const identity = identityOf(id);
  for (let n = 0; n < 12; n++) {
    const snap = snapshot(id, randInt(0, identity.maxAge));
    if (!owned.has(personKey(id, snap.age))) return snap;
  }
  return null;
}

/** 卡上最拔尖的单项（六维属性或天赋）的档位 */
function standoutTier(snap: Snapshot): number {
  let best = 0;
  for (const a of snap.attrs) best = Math.max(best, a.tier);
  for (const t of snap.tags) best = Math.max(best, t.tier);
  return best;
}

/**
 * 同名之人不早逝：一律活过 NAMESAKE_MIN_LIFE（50 岁）。史前没有姓名，不出同名之人。
 * 各朝代长寿比例差别很大，直接在全体里筛会偏向近现代，所以先选朝代、再在朝代内筛。
 * 选朝代用人口权重的平方根：人口多的朝代仍然多一些，但古代各朝出场比普通卡包更多。
 */
const NAMESAKE_ERAS = ERAS.map((_, i) => i).filter((i) => ERAS[i].id !== 'prehistoric');
const NAMESAKE_ERA_WEIGHT = ERAS.map((e) => Math.sqrt(e.weight));
/** 有这个比例的同名卡强制带一项拔尖单项；其余的随缘（自然也常有） */
const NAMESAKE_STANDOUT_CHANCE = 0.6;

/** 按压平后的人口权重选一个朝代 */
function pickNamesakeEra(): number {
  const total = NAMESAKE_ERAS.reduce((s, i) => s + NAMESAKE_ERA_WEIGHT[i], 0);
  let u = secureRandom() * total;
  for (const i of NAMESAKE_ERAS) if ((u -= NAMESAKE_ERA_WEIGHT[i]) < 0) return i;
  return NAMESAKE_ERAS[NAMESAKE_ERAS.length - 1];
}

/** 在指定朝代里找一个 t 档、长寿、有拔尖单项的人；找不到返回 null */
function namesakeInEra(era: number, t: number, owned: Set<string>, gender: '男' | '女' | null, standout: boolean): Snapshot | null {
  const [lo, hi] = eraIdRange(era);
  const limit = t === 0 ? 12000 : 6000;
  for (let n = 0, checked = 0; n < 2_000_000 && checked < limit; n++) {
    const id = t === 0 ? randInt(lo, hi) : randomGiftId(t, secureRandom());
    if (t > 0 && eraIndexOfId(id) !== era) continue;
    checked++;
    const identity = identityOf(id);
    if (identity.life < NAMESAKE_MIN_LIFE || (gender && identity.gender !== gender)) continue;
    const minA = t === 0 ? 0 : Math.min(15 * 12, identity.maxAge);
    const ages = t === 0 ? [randInt(0, identity.maxAge)] : Array.from({ length: 4 }, () => randInt(minA, identity.maxAge));
    for (const age of ages) {
      const snap = snapshot(id, age);
      if (snap.tier === t && (!standout || standoutTier(snap) > t) && !owned.has(personKey(id, snap.age))) return snap;
    }
  }
  return null;
}

/**
 * 同名之缘：从普通人里找一个指定档位、活过 50 岁、可选指定性别的人，卡面随后换成玩家输入的名字。
 * SSR / UR 只留给真实历史名人，所以普通同名人最高到 SR。
 * 同名之人多半有一项特别拔尖（NAMESAKE_STANDOUT_CHANCE）：至少一项属性或天赋比整张卡高一档（N 卡有 R 级单项，R 卡有 SR 级，SR 卡有 SSR 级以上）。
 * 先选朝代；该朝代凑不出这一档就换个朝代再试，仍不行才逐档下调。
 */
export function drawNamesakeSnapshot(tier: number, owned: Set<string>, gender: '男' | '女' | null): Snapshot {
  const standout = secureRandom() < NAMESAKE_STANDOUT_CHANCE;
  for (let t = Math.min(2, tier); t >= 0; t--) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const snap = namesakeInEra(pickNamesakeEra(), t, owned, gender, standout);
      if (snap) return snap;
    }
  }
  // 理论上到不了这里：放宽档位，只保留长寿与性别条件
  for (let n = 0; n < 20000; n++) {
    const id = randInt(1, TOTAL);
    const identity = identityOf(id);
    if (identity.life < NAMESAKE_MIN_LIFE || (gender && identity.gender !== gender)) continue;
    const snap = snapshot(id, randInt(0, identity.maxAge));
    if (snap.tier <= 2 && !owned.has(personKey(id, snap.age))) return snap;
  }
  const id = randInt(1, TOTAL);
  return snapshot(id, randInt(0, identityOf(id).maxAge));
}
