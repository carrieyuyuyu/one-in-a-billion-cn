import type { EraId, RegionId } from '../types/game';
import type { FamilyBackground } from './occupationModel';
import { hashString } from '../engine/rng';
import { SURNAMES_BY_WEIGHT as LEGACY_SURNAMES } from './legacyNames';
import {
  COMPOUND_SURNAMES,
  EARLY_BYNAMES,
  EARLY_CLANS,
  EARLY_NOBLE_F_PREFIX,
  EARLY_SHI,
  EARLY_SINGLE_F,
  EARLY_SINGLE_M,
  HAN_DOUBLE_F_CULTURED_TEMPLATES,
  HAN_DOUBLE_F_PLAIN,
  HAN_DOUBLE_M_CULTURED_TEMPLATES,
  HAN_DOUBLE_M_PLAIN,
  HAN_SINGLE_F,
  HAN_SINGLE_M_CULTURED,
  HAN_SINGLE_M_PLAIN,
  MINGQING_CULTURED_F_TEMPLATES,
  MINGQING_CULTURED_M_TEMPLATES,
  MINGQING_GENERATION_F,
  MINGQING_GENERATION_F_TAILS,
  MINGQING_GENERATION_M,
  MINGQING_GENERATION_M_TAILS,
  MINGQING_PLAIN_F,
  MINGQING_PLAIN_F_TEMPLATES,
  MINGQING_PLAIN_M,
  MINGQING_PLAIN_M_TEMPLATES,
  MINGQING_SINGLE_F,
  MINGQING_SINGLE_M_CULTURED,
  MINGQING_SINGLE_M_PLAIN,
  MODERN_F_TEMPLATES,
  MODERN_M_TEMPLATES,
  MODERN_SINGLE_F,
  MODERN_SINGLE_M,
  RECENT_F_TEMPLATES,
  RECENT_M_TEMPLATES,
  RECENT_SINGLE_F,
  RECENT_SINGLE_M,
  REPUBLIC_SINGLE_F,
  REPUBLIC_SINGLE_M,
  SONG_CULTURED_F_TEMPLATES,
  SONG_CULTURED_M_TEMPLATES,
  SONG_PLAIN_F,
  SONG_PLAIN_M_FOLK,
  SONG_PLAIN_M_NUM,
  SONG_SINGLE_F,
  SONG_SINGLE_M_CULTURED,
  SONG_SINGLE_M_PLAIN,
  TANG_CULTURED_F_TEMPLATES,
  TANG_CULTURED_M_TEMPLATES,
  TANG_PLAIN_F,
  TANG_PLAIN_M_FOLK,
  TANG_PLAIN_M_RANK,
  TANG_SINGLE_F,
  TANG_SINGLE_M_CULTURED,
  TANG_SINGLE_M_PLAIN,
  WEIJIN_CULTURED_F_TEMPLATES,
  WEIJIN_CULTURED_M_TEMPLATES,
  WEIJIN_PLAIN_F,
  WEIJIN_PLAIN_M,
  WEIJIN_SINGLE_F,
  WEIJIN_SINGLE_M_CULTURED,
  WEIJIN_SINGLE_M_PLAIN,
  WEIJIN_ZHI_HEADS,
  type NameTemplate
} from './namePools';

export const NAME_MODEL_VERSION = 2;
export type NameVersion = 0 | 1 | 2;
export type NameKind = 'formal' | 'byname' | 'prehistoric';
export interface PersonName { name: string; kind: NameKind; version: NameVersion }
export interface NameContext { regionId: RegionId; family: FamilyBackground; personId?: number }

const rememberedNames = new Map<number, PersonName>();
export const rememberedPersonName = (id: number) => rememberedNames.get(id);

export function validPersonName(value: unknown): value is PersonName {
  if (!value || typeof value !== 'object') return false;
  const p = value as PersonName;
  return typeof p.name === 'string' && /^[\u3400-\u9fff·（）()]{1,40}$/.test(p.name)
    && ['formal', 'byname', 'prehistoric'].includes(p.kind)
    && (p.version === 0 || p.version === 1 || p.version === 2);
}

export function rememberPersonName(id: number, value: PersonName, replace = false): PersonName {
  if (!Number.isSafeInteger(id) || id < 1 || !validPersonName(value)) throw new Error('无效人物姓名');
  if (replace || !rememberedNames.has(id)) rememberedNames.set(id, { ...value });
  return rememberedNames.get(id)!;
}

const words = (s: string) => s.trim().split(/\s+/);
const choose = <T>(items: readonly T[], rng: () => number): T => items[Math.floor(rng() * items.length)];
function weighted<T>(items: Array<[T, number]>, rng: () => number): T {
  let value = rng() * items.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [item, weight] of items) if ((value -= weight) < 0) return item;
  return items[items.length - 1][0];
}
function templateName(templates: NameTemplate[], rng: () => number): string {
  const t = choose(templates, rng);
  return choose(t.heads, rng) + choose(t.tails, rng);
}

const SINGLE_SURNAMES_BY_WEIGHT: Array<[string, number]> = [
  ...LEGACY_SURNAMES.filter(([s]) => s.length === 1),
  ['傅', 3], ['阎', 2], ['毕', 1], ['温', 2], ['易', 2], ['凌', 1], ['柳', 1], ['游', 1],
  ['翁', 1], ['连', 1], ['蓝', 1], ['庄', 1]
];

export const SURNAMES_BY_WEIGHT: Array<[string, number]> = [
  ...SINGLE_SURNAMES_BY_WEIGHT,
  ...COMPOUND_SURNAMES.map((r): [string, number] => [r.surname, r.base])
];

const REGIONAL_SURNAMES: Record<RegionId, string[]> = {
  zhongyuan: words('王 李 张 刘'), jiangnan: words('徐 朱 丁 程 汪 方 沈 顾 陆 钱 金 毛'),
  bashu: words('杨 何 罗 李 邓'), lingnan: words('陈 黄 吴 林 潘 陆 韦 梁 莫'),
  guanzhong: words('李 王 张 杜 韦'), qilu: words('刘 孙 高 孔 孟 田'), yanzhao: words('白 郝 武 王 张 崔 卢'),
  jingchu: words('周 唐 彭 胡 余 邹 熊 万'), dongbei: words('王 李 张 刘 赵'), xibei: words('马 韩 白 李'),
  yungui: words('段 龙 覃'), gangaotai: words('陈 林 黄 张 李 郑 吴 许 蔡 连')
};

const EARLY_COMPOUND_REGIONS: Record<string, RegionId[]> = {
  公孙: ['zhongyuan', 'qilu', 'yanzhao', 'guanzhong'],
  叔孙: ['qilu', 'zhongyuan'],
  孟孙: ['qilu', 'zhongyuan'],
  季孙: ['qilu', 'zhongyuan'],
  司马: ['zhongyuan', 'guanzhong', 'yanzhao'],
  司徒: ['zhongyuan', 'qilu'],
  上官: ['jingchu', 'zhongyuan'],
  南宫: ['zhongyuan', 'qilu', 'yanzhao'],
  西门: ['zhongyuan', 'qilu', 'yanzhao'],
  端木: ['zhongyuan', 'qilu', 'jiangnan']
};

export function surnameChoices(eraId: EraId, year: number, context: NameContext): Array<[string, number]> {
  if (eraId === 'xia_shang_zhou' || eraId === 'chunqiu_zhanguo') {
    const early = eraId === 'xia_shang_zhou' ? EARLY_CLANS : [...EARLY_SHI, ...EARLY_CLANS];
    return early.map(surname => {
      if (surname.length === 2) {
        const inRegion = EARLY_COMPOUND_REGIONS[surname]?.includes(context.regionId) ?? false;
        return [surname, 0.22 * (inRegion ? 2.2 : 0.5)];
      }
      return [surname, REGIONAL_SURNAMES[context.regionId].includes(surname) ? 1.5 : 1];
    });
  }
  const choices: Array<[string, number]> = SINGLE_SURNAMES_BY_WEIGHT.map(([surname, base]) => {
    let weight = base * (REGIONAL_SURNAMES[context.regionId].includes(surname) ? 2.2 : 1);
    if (year >= 220 && year < 581 && ['educated', 'privileged'].includes(context.family) && ['王', '谢', '崔', '卢', '郑'].includes(surname)) weight *= 1.6;
    return [surname, weight];
  });
  const isNoble = ['educated', 'privileged'].includes(context.family);
  for (const rule of COMPOUND_SURNAMES) {
    if (year < rule.fromYear) continue;
    if (rule.toYear !== undefined && year > rule.toYear) continue;
    const inRegion = rule.regions.includes(context.regionId);
    if (!inRegion && rule.regionStrict) continue;
    let weight = rule.base * (inRegion ? 2.6 : 0.22);
    if (year >= rule.peak[0] && year <= rule.peak[1]) {
      weight *= 2.2;
    } else if (year > rule.peak[1]) {
      weight *= year >= 1912 ? 0.25 : 0.45;
    } else {
      weight *= 0.7;
    }
    if (rule.nobleBoost && isNoble) weight *= 1.6;
    if (weight > 0) choices.push([rule.surname, weight]);
  }
  return choices;
}

export type BirthCohort = 'prehistoric' | 'early' | 'han' | 'weijin' | 'tang' | 'wudai' | 'song' | 'ming' | 'qing' | 'republic' | '1950s' | '1960s' | '1970s' | '1980s' | '1990s' | '2000s' | '2010s' | '2020s';

export function birthCohort(eraId: EraId, year: number): BirthCohort {
  if (eraId === 'prehistoric') return 'prehistoric';
  if (eraId === 'xia_shang_zhou' || eraId === 'chunqiu_zhanguo') return 'early';
  if (year < 220) return 'han';
  if (year < 581) return 'weijin';
  if (year < 907) return 'tang';
  if (year < 960) return 'wudai';
  if (year < 1368) return 'song';
  if (year < 1644) return 'ming';
  if (year < 1912) return 'qing';
  if (year < 1949) return 'republic';
  if (year < 1960) return '1950s';
  if (year < 1970) return '1960s';
  if (year < 1980) return '1970s';
  if (year < 1990) return '1980s';
  if (year < 2000) return '1990s';
  if (year < 2010) return '2000s';
  if (year < 2020) return '2010s';
  return '2020s';
}

const SINGLE_CHANCE: Record<BirthCohort, number> = {
  prehistoric: 0, early: .86, han: .88, weijin: .68, tang: .50, wudai: .48, song: .40, ming: .24, qing: .20,
  republic: .28, '1950s': .30, '1960s': .40, '1970s': .52, '1980s': .50, '1990s': .28, '2000s': .14, '2010s': .08, '2020s': .08
};

const COHORT_FAVOURITES: Partial<Record<BirthCohort, { 男: string[]; 女: string[] }>> = {
  republic: { 男: words('振华 志成 文华 家明 国安 德明 永康 学成 绍文 建华 克勤 维新 立诚 宗仁 景行 伯庸'), 女: words('秀英 桂英 玉兰 淑芬 秀珍 惠芳 静宜 丽华 婉贞 佩兰 慧珍 淑英 玉梅 素心 婉清') },
  '1950s': { 男: words('建华 志强 国强 振华 永康 德明 伟 强 军 胜利 向阳 新民 建平 永生'), 女: words('秀英 桂英 玉兰 淑芬 秀珍 建华 爱华 红梅 秀兰 玉梅 芳 英 凤兰 素琴') },
  '1960s': { 男: words('志强 国强 海涛 伟 强 军 勇 建军 永康 建华 振华 向阳 红兵 卫民'), 女: words('秀英 桂英 丽华 红梅 海燕 秀珍 小红 建华 爱华 芳 英 霞 春花 艳梅') },
  '1970s': { 男: words('伟 强 军 勇 刚 辉 峰 涛 志强 海涛 建华 俊杰 晓东 文博'), 女: words('芳 静 敏 艳 丽 霞 丹 丽娟 晓燕 红梅 海燕 丽华 晓梅 艳丽') },
  '1980s': { 男: words('伟 磊 超 涛 杰 刚 峰 鹏 俊杰 立新 晓峰 文斌 志远 浩'), 女: words('静 敏 丽 艳 丹 娟 玲 倩 婷 洁 晓燕 丽娟 雪梅 佳佳') },
  '1990s': { 男: words('俊杰 文博 浩然 宇航 志远 思远 晨阳 晓宇 嘉明 天宇 峰 超 杰 泽宇'), 女: words('婷婷 欣怡 雨婷 静怡 晓彤 雨晴 佳慧 雅婷 诗琪 雪晴 婷 倩 静 思思') },
  '2000s': { 男: words('浩然 宇轩 俊杰 子轩 文博 思远 浩宇 嘉豪 明轩 承泽 宇航 子涵 致远'), 女: words('欣怡 诗涵 雨桐 佳怡 诗琪 语涵 梓涵 欣妍 佳慧 雅琪 若萱 书瑶 思涵') },
  '2010s': { 男: words('浩宇 浩然 宇轩 梓轩 子轩 奕辰 泽宇 嘉睿 子睿 思远 锦程 沐阳 景行'), 女: words('梓涵 欣怡 诗涵 雨桐 语桐 若萱 梓萱 诗琪 欣妍 芷涵 一诺 书瑶 艺涵') },
  '2020s': { 男: words('沐宸 浩宇 沐辰 茗泽 奕辰 宇泽 浩然 奕泽 宇轩 沐阳 嘉睿 景明 予安'), 女: words('若汐 一诺 艺涵 依诺 梓涵 苡沫 雨桐 欣怡 语桐 语汐 芷涵 书宁 见微') }
};

const EVENT_NAMES = [
  { from: 1949, to: 1965, names: words('建国 国庆 开国') },
  { from: 1950, to: 1955, names: words('援朝 保国') },
  { from: 1958, to: 1964, names: words('跃进') },
  { from: 1960, to: 1976, names: words('卫东 红卫') }
];

const REGIONAL_GIVEN: Partial<Record<RegionId, { 男: string[]; 女: string[] }>> = {
  jiangnan: { 男: words('建华 文华 志明'), 女: words('秀兰 玉梅 静怡') },
  lingnan: { 男: words('志明 家华 伟明'), 女: words('秀珍 海燕 婷婷') },
  jingchu: { 男: words('建华 志强 伟'), 女: words('桂英 秀珍 丽华') },
  dongbei: { 男: words('建军 志强 振东'), 女: words('桂兰 秀英 艳梅') },
  yungui: { 男: words('勇 伟 强'), 女: words('敏 丽 艳') }
};

// 保留屏蔽：著名历史人物字号、明显低俗或歧视性乳名、以及无意义词
const EXCLUDED_GIVEN = new Set(words('子瞻 子美 东坡 稼轩 少陵 太白 元亮 仲尼 孟德 奉先 孔明 二狗 狗蛋 招娣 琴棋 棋画 羲之 献之 冲之'));
const VALID_REDUP = new Set(words('婷婷 娟娟 玲玲 静静 燕燕 平平 安安 佳佳 思思'));
const FULL_NAME_BLOCK = new Set(words('杜子腾 史珍香 范统 吴所谓 胡说 包皮 朱重八 王羲之 王献之 祖冲之 李清照 林黛玉 薛宝钗'));

function suitable(given: string, surname: string): boolean {
  return !EXCLUDED_GIVEN.has(given)
    && !FULL_NAME_BLOCK.has(surname + given)
    && !(given.length === 2 && given[0] === given[1] && !VALID_REDUP.has(given))
    && given[0] !== surname[surname.length - 1];
}

const PREHISTORIC_REGIONS: Record<RegionId, string> = {
  zhongyuan: '河洛', jiangnan: '江南泽地', bashu: '蜀地山谷', lingnan: '南岭', guanzhong: '渭水台地', qilu: '海岱',
  yanzhao: '北地河谷', jingchu: '江汉', dongbei: '辽水河谷', xibei: '西北谷地', yungui: '西南山地', gangaotai: '海隅'
};
const PREHISTORIC_EARLY = words('岩石 青石 石溪 山风 河水 流云 晨光 谷风 松影 林鹿 灰羽 岩雀 溪声 白云 赤石 青苔 岩影 河石 风林 晴空');
const PREHISTORIC_LATE = words('石燧 赤火 岩虎 白羽 青鹿 逐风 青雀 流溪 微火 松果 林影 晨露 云影 鹿鸣 追风 星火');
const PREHISTORIC_NEOLITHIC = words('陶羽 素麻 彩贝 春粟 赤泥 青禾 玉石 麦穗 桑叶 粟苗 稻芽 谷香');
const DEFAULT_YEARS: Record<EraId, number> = {
  prehistoric: -5000, xia_shang_zhou: -1000, chunqiu_zhanguo: -400, qin_han: 100, weijin: 400,
  sui_tang: 750, wudai: 930, song_yuan: 1150, ming: 1500, qing: 1750, republic: 1930, modern_early: 1980, contemporary: 2015
};

function isCultured(family: FamilyBackground, rng: () => number): boolean {
  const chance = { subsistence: .10, artisan: .18, merchant: .26, educated: .78, privileged: .82 }[family];
  return rng() < chance;
}

function generateAncientGiven(
  cohort: BirthCohort,
  gender: '男' | '女',
  year: number,
  surname: string,
  context: NameContext,
  rng: () => number
): string {
  const cultured = isCultured(context.family, rng);
  const single = rng() < SINGLE_CHANCE[cohort];

  // 1. 先秦（士大夫/有姓氏者）
  if (cohort === 'early') {
    return choose(gender === '男' ? EARLY_SINGLE_M : EARLY_SINGLE_F, rng);
  }

  // 2. 秦汉
  if (cohort === 'han') {
    if (single) {
      if (gender === '女') return choose(HAN_SINGLE_F, rng);
      return choose(cultured ? HAN_SINGLE_M_CULTURED : HAN_SINGLE_M_PLAIN, rng);
    }
    if (gender === '女') {
      return cultured ? templateName(HAN_DOUBLE_F_CULTURED_TEMPLATES, rng) : choose(HAN_DOUBLE_F_PLAIN, rng);
    }
    return cultured ? templateName(HAN_DOUBLE_M_CULTURED_TEMPLATES, rng) : choose(HAN_DOUBLE_M_PLAIN, rng);
  }

  // 3. 魏晋南北朝
  if (cohort === 'weijin') {
    if (single) {
      if (gender === '女') return choose(WEIJIN_SINGLE_F, rng);
      return choose(cultured ? WEIJIN_SINGLE_M_CULTURED : WEIJIN_SINGLE_M_PLAIN, rng);
    }
    if (gender === '女') {
      return cultured ? templateName(WEIJIN_CULTURED_F_TEMPLATES, rng) : choose(WEIJIN_PLAIN_F, rng);
    }
    // 东晋及以后道教“X之”名风行（士族概率更高）
    if (year >= 317 && rng() < (cultured ? .34 : .12)) {
      return choose(WEIJIN_ZHI_HEADS, rng) + '之';
    }
    return cultured ? templateName(WEIJIN_CULTURED_M_TEMPLATES, rng) : choose(WEIJIN_PLAIN_M, rng);
  }

  // 4. 隋唐五代
  if (cohort === 'tang' || cohort === 'wudai') {
    if (single) {
      if (gender === '女') return choose(TANG_SINGLE_F, rng);
      return choose(cultured ? TANG_SINGLE_M_CULTURED : TANG_SINGLE_M_PLAIN, rng);
    }
    if (gender === '女') {
      return cultured ? templateName(TANG_CULTURED_F_TEMPLATES, rng) : choose(TANG_PLAIN_F, rng);
    }
    if (cultured) return templateName(TANG_CULTURED_M_TEMPLATES, rng);
    return rng() < .35 ? choose(TANG_PLAIN_M_RANK, rng) : choose(TANG_PLAIN_M_FOLK, rng);
  }

  // 5. 宋元
  if (cohort === 'song') {
    if (single) {
      if (gender === '女') return choose(SONG_SINGLE_F, rng);
      return choose(cultured ? SONG_SINGLE_M_CULTURED : SONG_SINGLE_M_PLAIN, rng);
    }
    if (gender === '女') {
      return cultured ? templateName(SONG_CULTURED_F_TEMPLATES, rng) : choose(SONG_PLAIN_F, rng);
    }
    if (cultured) return templateName(SONG_CULTURED_M_TEMPLATES, rng);
    return rng() < .42 ? choose(SONG_PLAIN_M_NUM, rng) : choose(SONG_PLAIN_M_FOLK, rng);
  }

  // 6. 明清
  if (single) {
    if (gender === '女') return choose(MINGQING_SINGLE_F, rng);
    return choose(cultured ? MINGQING_SINGLE_M_CULTURED : MINGQING_SINGLE_M_PLAIN, rng);
  }

  // 宗族字辈：男性为主；女性仅书香/显贵有小概率使用女性闺阁字辈
  if (gender === '男' && rng() < (cultured ? .38 : .22)) {
    const base = hashString(`${surname}:${context.regionId}:${Math.floor((context.personId ?? 1) / 997)}`);
    const generation = MINGQING_GENERATION_M[(base + Math.floor((year + 2000) / 25)) % MINGQING_GENERATION_M.length];
    return generation + choose(MINGQING_GENERATION_M_TAILS, rng);
  }
  if (gender === '女' && cultured && rng() < .18) {
    const base = hashString(`F:${surname}:${context.regionId}:${Math.floor((context.personId ?? 1) / 997)}`);
    const generation = MINGQING_GENERATION_F[(base + Math.floor((year + 2000) / 25)) % MINGQING_GENERATION_F.length];
    return generation + choose(MINGQING_GENERATION_F_TAILS, rng);
  }

  if (gender === '女') {
    if (cultured) return templateName(MINGQING_CULTURED_F_TEMPLATES, rng);
    return rng() < .5 ? choose(MINGQING_PLAIN_F, rng) : templateName(MINGQING_PLAIN_F_TEMPLATES, rng);
  }
  if (cultured) return templateName(MINGQING_CULTURED_M_TEMPLATES, rng);
  return rng() < .5 ? choose(MINGQING_PLAIN_M, rng) : templateName(MINGQING_PLAIN_M_TEMPLATES, rng);
}

export function generateNameRecord(
  eraId: EraId,
  gender: '男' | '女',
  rng: () => number,
  forcedSurname?: string,
  year = DEFAULT_YEARS[eraId],
  context: NameContext = { regionId: 'zhongyuan', family: 'subsistence' }
): PersonName {
  const region = PREHISTORIC_REGIONS[context.regionId];
  if (eraId === 'prehistoric') {
    const pool = year < -200000 ? PREHISTORIC_EARLY
      : year < -10000 ? PREHISTORIC_LATE
      : [...PREHISTORIC_LATE, ...(year >= -5000 ? PREHISTORIC_NEOLITHIC : [])];
    const localPool = pool.filter(n => n !== '稻芽' || ['jiangnan', 'jingchu', 'lingnan', 'bashu', 'yungui'].includes(context.regionId));
    return { name: `${region}·${choose(localPool, rng)}`, kind: 'prehistoric', version: NAME_MODEL_VERSION };
  }

  const cohort = birthCohort(eraId, year);
  const bynameChance = context.regionId === 'jingchu' && year > -500 ? .25 : .7;
  if (cohort === 'early' && !forcedSurname && context.family === 'subsistence' && rng() < bynameChance) {
    return { name: `${region}·${choose(EARLY_BYNAMES, rng)}`, kind: 'byname', version: NAME_MODEL_VERSION };
  }

  const surname = forcedSurname?.trim() || weighted(surnameChoices(eraId, year, context), rng);

  // 先秦女性有姓氏者：按史料惯例有一定概率直接称“排行+姓”（如伯姬、仲姜、孟嬴），不重复冠姓
  if (cohort === 'early' && gender === '女' && !forcedSurname && rng() < .24) {
    const clan = EARLY_CLANS.includes(surname) ? surname : choose(EARLY_CLANS, rng);
    return { name: choose(EARLY_NOBLE_F_PREFIX, rng) + clan, kind: 'formal', version: NAME_MODEL_VERSION };
  }

  // 1912 年以前：分朝代 × 分阶层生成
  if (year < 1912) {
    for (let attempt = 0; attempt < 24; attempt++) {
      const given = generateAncientGiven(cohort, gender, year, surname, context, rng);
      if (suitable(given, surname)) return { name: surname + given, kind: 'formal', version: NAME_MODEL_VERSION };
    }
    return { name: surname + (surname.endsWith('安') ? '平' : '安'), kind: 'formal', version: NAME_MODEL_VERSION };
  }

  // 1912 年及以后：民国 + 现当代
  const modern = year >= 1949;
  const recent = year >= 2000;
  const events = gender === '男' ? EVENT_NAMES.filter(e => year >= e.from && year <= e.to).flatMap(e => e.names) : [];
  const local = modern && !recent ? REGIONAL_GIVEN[context.regionId]?.[gender] : undefined;

  for (let attempt = 0; attempt < 24; attempt++) {
    let given: string;
    if (local?.length && rng() < .08) {
      given = choose(local, rng);
    } else if (events.length && rng() < .12) {
      given = choose(events, rng);
    } else if (rng() < SINGLE_CHANCE[cohort]) {
      const pool = recent
        ? (gender === '男' ? RECENT_SINGLE_M : RECENT_SINGLE_F)
        : modern
          ? (gender === '男' ? MODERN_SINGLE_M : MODERN_SINGLE_F)
          : (gender === '男' ? REPUBLIC_SINGLE_M : REPUBLIC_SINGLE_F);
      given = choose(pool, rng);
    } else if (COHORT_FAVOURITES[cohort] && rng() < .26) {
      given = choose(COHORT_FAVOURITES[cohort]![gender], rng);
    } else if (!modern) {
      // 民国：兼顾明清字辈遗风与民国新风
      const cultured = isCultured(context.family, rng);
      if (gender === '男' && rng() < .22) {
        const base = hashString(`${surname}:${context.regionId}:${Math.floor((context.personId ?? 1) / 997)}`);
        const generation = MINGQING_GENERATION_M[(base + Math.floor((year + 2000) / 25)) % MINGQING_GENERATION_M.length];
        given = generation + choose(MINGQING_GENERATION_M_TAILS, rng);
      } else if (gender === '男') {
        given = cultured ? templateName(MINGQING_CULTURED_M_TEMPLATES, rng) : templateName(MODERN_M_TEMPLATES, rng);
      } else {
        given = cultured ? templateName(MINGQING_CULTURED_F_TEMPLATES, rng) : templateName(MODERN_F_TEMPLATES, rng);
      }
    } else if (!recent && gender === '男' && rng() < .14) {
      const base = hashString(`${surname}:${context.regionId}:${Math.floor((context.personId ?? 1) / 997)}`);
      const generation = MINGQING_GENERATION_M[(base + Math.floor((year + 2000) / 25)) % MINGQING_GENERATION_M.length];
      given = generation + choose(MINGQING_GENERATION_M_TAILS, rng);
    } else if (recent) {
      const cultured = isCultured(context.family, rng);
      if (cultured && rng() < .32) {
        given = templateName(gender === '男' ? MINGQING_CULTURED_M_TEMPLATES : MINGQING_CULTURED_F_TEMPLATES, rng);
      } else {
        given = templateName(gender === '男' ? RECENT_M_TEMPLATES : RECENT_F_TEMPLATES, rng);
      }
    } else {
      const cultured = isCultured(context.family, rng);
      if (cultured && rng() < .35) {
        given = templateName(gender === '男' ? MINGQING_CULTURED_M_TEMPLATES : MINGQING_CULTURED_F_TEMPLATES, rng);
      } else {
        given = templateName(gender === '男' ? MODERN_M_TEMPLATES : MODERN_F_TEMPLATES, rng);
      }
    }
    if (suitable(given, surname)) return { name: surname + given, kind: 'formal', version: NAME_MODEL_VERSION };
  }
  return { name: surname + (surname.endsWith('宁') ? '和' : '宁'), kind: 'formal', version: NAME_MODEL_VERSION };
}

export function generateChineseName(
  eraId: EraId, gender: '男' | '女', rng: () => number, forcedSurname?: string,
  year = DEFAULT_YEARS[eraId], context?: NameContext
): string {
  return generateNameRecord(eraId, gender, rng, forcedSurname, year, context).name;
}
