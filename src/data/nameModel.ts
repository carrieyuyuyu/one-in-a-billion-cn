import type { EraId, RegionId } from '../types/game';
import type { FamilyBackground } from './occupationModel';
import { hashString } from '../engine/rng';
import { SURNAMES_BY_WEIGHT as LEGACY_SURNAMES } from './legacyNames';

export const NAME_MODEL_VERSION = 1;
export type NameKind = 'formal' | 'byname' | 'prehistoric';
export interface PersonName { name: string; kind: NameKind; version: 0 | 1 }
export interface NameContext { regionId: RegionId; family: FamilyBackground; personId?: number }
const rememberedNames = new Map<number, PersonName>();
export const rememberedPersonName = (id: number) => rememberedNames.get(id);
export function validPersonName(value: unknown): value is PersonName {
  if (!value || typeof value !== 'object') return false;
  const p = value as PersonName;
  return typeof p.name === 'string' && /^[\u3400-\u9fff·（）()]{1,40}$/.test(p.name)
    && ['formal', 'byname', 'prehistoric'].includes(p.kind) && (p.version === 0 || p.version === 1);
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
export const SURNAMES_BY_WEIGHT: Array<[string, number]> = [
  ...LEGACY_SURNAMES, ['傅', 3], ['阎', 2], ['毕', 1], ['温', 2], ['易', 2], ['凌', 1], ['柳', 1], ['游', 1],
  ['翁', 1], ['连', 1], ['蓝', 1], ['庄', 1], ['公孙', .15], ['皇甫', .2], ['令狐', .15], ['司徒', .15], ['夏侯', .15], ['长孙', .15], ['申屠', .1]
];
// 偏好强度是游戏参数，不把现代姓氏总人口分布当作某省历代姓氏比例。
const REGIONAL_SURNAMES: Record<RegionId, string[]> = {
  zhongyuan: words('王 李 张 刘 皇甫 司马'), jiangnan: words('徐 朱 丁 程 汪 方 沈 顾 陆 钱 金 毛 诸葛 申屠'),
  bashu: words('杨 何 罗 李 邓'), lingnan: words('陈 黄 吴 林 潘 陆 韦 梁 莫 司徒 上官'),
  guanzhong: words('李 王 张 杜 韦 长孙'), qilu: words('刘 孙 高 孔 孟 田'), yanzhao: words('白 郝 武 王 张 崔 卢'),
  jingchu: words('周 唐 彭 胡 余 邹 熊 万 欧阳 夏侯'), dongbei: words('王 李 张 刘 赵'), xibei: words('马 韩 白 李'),
  yungui: words('段 龙 覃 令狐'), gangaotai: words('陈 林 黄 张 李 郑 吴 许 蔡 连')
};
const EARLY_CLANS = words('姬 姜 姒 嬴 妫 姚 任 曹 姞 芈');
const EARLY_SHI = words('田 陶 石 卫 郑 宋 鲁 陈 孔 孙 赵 韩 魏 公孙');
export function surnameChoices(eraId: EraId, year: number, context: NameContext): Array<[string, number]> {
  if (eraId === 'xia_shang_zhou' || eraId === 'chunqiu_zhanguo') {
    const early = eraId === 'xia_shang_zhou' ? EARLY_CLANS : [...EARLY_SHI, ...EARLY_CLANS];
    return early.map(surname => [surname, REGIONAL_SURNAMES[context.regionId].includes(surname) ? 1.5 : 1]);
  }
  return SURNAMES_BY_WEIGHT.map(([surname, base]) => {
    let weight = base * (REGIONAL_SURNAMES[context.regionId].includes(surname) ? 2.2 : 1);
    if (surname.length === 2) weight *= .35;
    if (year >= 220 && year < 581 && ['educated', 'privileged'].includes(context.family) && ['王', '谢', '崔', '卢', '郑'].includes(surname)) weight *= 1.6;
    return [surname, weight];
  });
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
// 史料总体倾向用于划分风格；具体单名比例为可调游戏参数。
const SINGLE_CHANCE: Record<BirthCohort, number> = { prehistoric:0, early:.86, han:.86, weijin:.76, tang:.52, wudai:.5, song:.44, ming:.28, qing:.24, republic:.3, '1950s':.3, '1960s':.4, '1970s':.52, '1980s':.5, '1990s':.28, '2000s':.14, '2010s':.08, '2020s':.08 };
const SINGLE_M = words('安 平 成 仁 信 义 礼 德 明 敬 恭 宽 良 善 和 正 宁 修 文 武 勇 毅 刚 强 兴 昌 盛 荣 远 昭 晖 辉 朗 朴 真 均 谦 达 通 定 吉 福 寿 丰 茂 林 松 柏 岩 川 泉 清 衡 坚 谨 忠 守 学 章 诚 谅 勤 益 绍 启 承 继 庆 泰 康 祺 元 立 维 瑜 瑾 琮 璋 璞 聪 哲 俊 贤 廉 简 颂 范 策 昶 旭 琨 琦 玮 骏 峰 涛 杰 伟 超 磊 航 宇 辰 泽');
const SINGLE_F = words('安 宁 平 和 清 真 朴 明 敏 慧 惠 贞 淑 静 婉 娴 仪 容 雅 英 华 秀 芳 兰 梅 莲 荷 桃 菊 桂 芹 萱 芸 蕙 芷 芙 蓉 竹 松 云 月 雪 露 霜 星 春 秋 夏 冬 晴 霞 燕 莺 雁 莉 萍 蕊 珍 珠 玉 瑶 琼 琴 锦 绢 绣 彩 巧 贤 善 仁 诚 勤 颖 玲 珊 琳 瑛 玫 璇 倩 娟 丽 丹 洁 娜 婷 薇 欣 怡 妍 晗 瑾');
const MODERN_SINGLE_M = Array.from('伟强军勇刚明辉峰涛杰超磊鹏俊斌华平新志文忠国安');
const MODERN_SINGLE_F = Array.from('秀英芳静敏丽艳霞丹娟玲倩婷洁萍燕梅兰慧颖华宁');
const RECENT_SINGLE_M = Array.from('宇辰泽航睿轩博然朗哲骏宁昊奕晨阳远安');
const RECENT_SINGLE_F = Array.from('欣怡妍悦宁瑶萱涵晴桐薇玥诺音瑾雅安');
const ANCIENT_BLOCK = new Set(words('伟 超 磊 航 宇 辰 泽 娜 婷 晗'));
type Template = { heads: string[]; tails: string[] };
const pair = (h: string, t: string): Template => ({ heads:Array.from(h), tails:Array.from(t) });
const PLAIN_M = [pair('永长','安康宁乐寿生'), pair('明仁德','安和成兴昌'), pair('兴荣庆','安和春年'), pair('承绍继','德业文志'), pair('家世宗','昌兴安荣'), pair('有守','福成信义')];
const PLAIN_F = [pair('玉秀春秋','兰英芳梅华珍莲'), pair('桂兰','英芳珍梅'), pair('淑惠静婉','贞宁娴仪容和'), pair('素清佩若','兰芳云梅莲华'), pair('永长','安宁乐和'), pair('春冬','梅兰雪晴')];
const CULTURED_M = [pair('景思怀','明远贤诚德齐'), pair('允克','诚明敬礼'), pair('维秉','文德正礼'), pair('修弘','文德远正'), pair('知守','礼义诚信'), pair('承绍','章文学贤'), pair('仲叔季','安宁文和')];
const CULTURED_F = [pair('静淑婉','仪宁贞和'), pair('若佩素','兰芳华清'), pair('清惠','和宁真雅'), pair('令嘉','仪德容音'), pair('思怀','宁真瑾玉'), pair('文书','宁华清雅')];
const MODERN_M = [pair('志建国','华强明新平'), pair('文振','华兴明'), pair('伟俊','明杰峰'), pair('晓春','明辉阳'), pair('永海','明强涛峰'), pair('立德','平新华'), pair('家学','明文成')];
const MODERN_F = [pair('晓春秋','燕霞梅华兰'), pair('丽秀','华娟英兰芳'), pair('淑桂玉','芬兰英梅珍'), pair('海红','燕梅霞'), pair('小','红芳燕凤玲'), pair('文建爱','华英'), pair('亚','楠男芳')];
const RECENT_M = [pair('浩泽宇','然轩远航'), pair('子奕亦','辰然航宁'), pair('嘉承','泽安宇睿'), pair('思知','远行言礼'), pair('景书','明远言宁'), pair('沐梓','阳辰轩安'), pair('星云','辰帆朗川')];
const RECENT_F = [pair('欣心','怡妍悦宁'), pair('诗语','涵桐萱宁'), pair('若芷','萱涵宁晴'), pair('嘉书','宁瑶妍悦'), pair('雨云','桐晴舒薇'), pair('梓沐','涵萱宁晴'), pair('思知','妍夏宁悦')];
const COMMON_CLASSIC = { 男:words('平安 永年 长生 有福 德安 志成 家兴 世荣 文安 永宁 承德 清泉 松龄 逢春 成业'), 女:words('玉兰 秀兰 淑贞 惠兰 桂香 春桃 秋菊 海棠 巧珍 永宁 平安 冬梅 佩兰 素心 静宜') };
const COHORT_FAVOURITES: Partial<Record<BirthCohort, {男:string[];女:string[]}>> = {
  republic:{男:words('振华 志成 文华 家明 国安 德明 永康 学成 绍文 建华 克勤 维新 立诚 宗仁'),女:words('秀英 桂英 玉兰 淑芬 秀珍 惠芳 静宜 丽华 婉贞 佩兰 慧珍 淑英 玉梅')},
  '1950s':{男:words('建华 志强 国强 振华 永康 德明 伟 强 军 胜利 向阳 新民'),女:words('秀英 桂英 玉兰 淑芬 秀珍 建华 爱华 红梅 秀兰 玉梅 芳 英')},
  '1960s':{男:words('志强 国强 海涛 伟 强 军 勇 建军 永康 建华 振华 向阳'),女:words('秀英 桂英 丽华 红梅 海燕 秀珍 小红 建华 爱华 芳 英 霞')},
  '1970s':{男:words('伟 强 军 勇 刚 辉 峰 涛 志强 海涛 建华 俊杰'),女:words('芳 静 敏 艳 丽 霞 丹 丽娟 晓燕 红梅 海燕 丽华')},
  '1980s':{男:words('伟 磊 超 涛 杰 刚 峰 鹏 俊杰 立新 晓峰 文斌'),女:words('静 敏 丽 艳 丹 娟 玲 倩 婷 洁 晓燕 丽娟 雪梅')},
  '1990s':{男:words('俊杰 文博 浩然 宇航 志远 思远 晨阳 晓宇 嘉明 天宇 峰 超 杰'),女:words('婷婷 欣怡 雨婷 静怡 晓彤 雨晴 佳慧 雅婷 诗琪 雪晴 婷 倩 静')},
  '2000s':{男:words('浩然 宇轩 俊杰 子轩 文博 思远 浩宇 嘉豪 明轩 承泽 宇航 子涵'),女:words('欣怡 诗涵 雨桐 佳怡 诗琪 语涵 梓涵 欣妍 佳慧 雅琪 若萱 书瑶')},
  '2010s':{男:words('浩宇 浩然 宇轩 梓轩 子轩 奕辰 泽宇 嘉睿 子睿 思远 锦程 沐阳'),女:words('梓涵 欣怡 诗涵 雨桐 语桐 若萱 梓萱 诗琪 欣妍 芷涵 一诺 书瑶')},
  '2020s':{男:words('沐宸 浩宇 沐辰 茗泽 奕辰 宇泽 浩然 奕泽 宇轩 沐阳 嘉睿 景明'),女:words('若汐 一诺 艺涵 依诺 梓涵 苡沫 雨桐 欣怡 语桐 语汐 芷涵 书宁')}
};
const EVENT_NAMES = [
  {from:1949,to:1965,names:words('建国 国庆 开国')}, {from:1950,to:1955,names:words('援朝 保国')},
  {from:1958,to:1964,names:words('跃进')}, {from:1960,to:1976,names:words('卫东 红卫')}
];
const GENERATION = Array.from('世德承宗文绍继家学永维景');
const EXCLUDED_GIVEN = new Set(words('子瞻 子美 东坡 稼轩 少陵 太白 元亮 二狗 狗蛋 招娣 阿牛 石头 三郎 琴棋 棋画'));
const REGIONAL_GIVEN: Partial<Record<RegionId, { 男:string[]; 女:string[] }>> = {
  jiangnan:{男:words('建华 文华'),女:words('秀兰 玉梅')}, lingnan:{男:words('志明 家华'),女:words('秀珍 海燕 婷婷')},
  jingchu:{男:words('建华 志强'),女:words('桂英 秀珍')}, dongbei:{男:words('建军 志强'),女:words('桂兰 秀英')},
  yungui:{男:words('勇'),女:words('敏 丽 艳')}
};
const VALID_REDUP = new Set(words('婷婷 娟娟 玲玲 静静 燕燕 平平 安安'));
const FULL_NAME_BLOCK = new Set(words('杜子腾 史珍香 范统 吴所谓 胡说 包皮'));
function templateName(templates: Template[], rng: () => number): string {
  const t=choose(templates,rng);return choose(t.heads,rng)+choose(t.tails,rng);
}
function suitable(given: string, surname: string): boolean {
  return !EXCLUDED_GIVEN.has(given) && !FULL_NAME_BLOCK.has(surname+given)
    && !(given.length===2 && given[0]===given[1] && !VALID_REDUP.has(given)) && given[0]!==surname[surname.length-1];
}
const PREHISTORIC_REGIONS: Record<RegionId,string> = {
  zhongyuan:'河洛',jiangnan:'江南泽地',bashu:'蜀地山谷',lingnan:'南岭',guanzhong:'渭水台地',qilu:'海岱',
  yanzhao:'北地河谷',jingchu:'江汉',dongbei:'辽水河谷',xibei:'西北谷地',yungui:'西南山地',gangaotai:'海隅'
};
const PREHISTORIC_EARLY = words('岩石 青石 石溪 山风 河水 流云 晨光 谷风 松影 林鹿 灰羽 岩雀 溪声 白云 赤石 青苔 岩影 河石 风林 晴空');
const PREHISTORIC_LATE = words('石燧 赤火 岩虎 白羽 青鹿 逐风 青雀 流溪 微火 松果 林影 晨露 云影 鹿鸣 追风 星火');
const PREHISTORIC_NEOLITHIC = words('陶羽 素麻 彩贝 春粟 赤泥 青禾 玉石 麦穗 桑叶 粟苗 稻芽 谷香');
const EARLY_BYNAMES = words('禾生 谷生 木生 水生 石生 林生 田生 山生 河生 早生 晚生 初生 安生 宁生 庆生 禾 谷 安 平 宁 良 成 明 和 信 吉 昌 茂 小禾 小石 小谷 小木 小田 小竹 小安 小林 小泉 阿禾 阿石 阿谷 阿木 阿安 阿宁 阿平 阿成 阿良 阿泉 仲禾 仲安 仲宁 仲良 仲成 季禾 季安 季宁 季良 季成 伯安 伯宁 伯良 伯成 长生 永安 长安 青禾 家安 田安 谷安 山安 河安 禾安 平安');
const DEFAULT_YEARS: Record<EraId,number> = { prehistoric:-5000,xia_shang_zhou:-1000,chunqiu_zhanguo:-400,qin_han:100,weijin:400,sui_tang:750,wudai:930,song_yuan:1150,ming:1500,qing:1750,republic:1930,modern_early:1980,contemporary:2015 };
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
    return { name: `${region}·${choose(localPool, rng)}`, kind: 'prehistoric', version: 1 };
  }
  const cohort = birthCohort(eraId, year);
  // 先秦代称是游戏表达，并非重建出土文献中的具体人名。
  const bynameChance = context.regionId === 'jingchu' && year > -500 ? .25 : .7;
  if (cohort === 'early' && !forcedSurname && context.family === 'subsistence' && rng() < bynameChance) {
    return { name: `${region}·${choose(EARLY_BYNAMES, rng)}`, kind: 'byname', version: 1 };
  }
  const surname = forcedSurname?.trim() || weighted(surnameChoices(eraId, year, context), rng);
  const modern = year >= 1949;
  const recent = year >= 2000;
  const culturedChance = { subsistence: .16, artisan: .25, merchant: .3, educated: .62, privileged: .65 }[context.family];
  const events = gender === '男' ? EVENT_NAMES.filter(e => year >= e.from && year <= e.to).flatMap(e => e.names) : [];
  const local = modern && !recent ? REGIONAL_GIVEN[context.regionId]?.[gender] : undefined;
  for (let attempt = 0; attempt < 24; attempt++) {
    let given: string;
    if (local?.length && rng() < .08) given = choose(local, rng);
    else if (events.length && rng() < .12) given = choose(events, rng);
    else if (rng() < SINGLE_CHANCE[cohort]) {
      const broad = (gender === '男' ? SINGLE_M : SINGLE_F).filter(c => modern || !ANCIENT_BLOCK.has(c));
      const current = recent ? (gender === '男' ? RECENT_SINGLE_M : RECENT_SINGLE_F)
        : gender === '男' ? MODERN_SINGLE_M : MODERN_SINGLE_F;
      given = choose(modern && rng() < .82 ? current : broad, rng);
    } else if (COHORT_FAVOURITES[cohort] && rng() < .28) {
      given = choose(COHORT_FAVOURITES[cohort]![gender], rng);
    } else if (year >= 1368 && year < 2000 && rng() < .22) {
      const base = hashString(`${surname}:${context.regionId}:${Math.floor((context.personId ?? 1) / 997)}`);
      const generation = GENERATION[(base + Math.floor((year + 2000) / 25)) % GENERATION.length];
      const tails = Array.from(gender === '男' ? '明德安成平兴荣华康文良志' : '宁安华兰英珍芳梅秀和慧');
      given = generation + choose(tails, rng);
    } else if (modern && rng() < culturedChance * .35) {
      given = templateName(gender === '男' ? CULTURED_M : CULTURED_F, rng);
    } else if (recent) given = templateName(gender === '男' ? RECENT_M : RECENT_F, rng);
    else if (modern) given = templateName(gender === '男' ? MODERN_M : MODERN_F, rng);
    else if (cohort === 'weijin' && year >= 317 && rng() < .25) {
      given = choose(Array.from('文安敬宁静慕彦'), rng) + '之';
    } else if (rng() < culturedChance) given = templateName(gender === '男' ? CULTURED_M : CULTURED_F, rng);
    else if (rng() < .3) given = choose(COMMON_CLASSIC[gender], rng);
    else given = templateName(gender === '男' ? PLAIN_M : PLAIN_F, rng);
    if (suitable(given, surname)) return { name: surname + given, kind: 'formal', version: 1 };
  }
  return { name: surname + (surname.endsWith('宁') ? '和' : '宁'), kind: 'formal', version: 1 };
}

export function generateChineseName(
  eraId: EraId, gender: '男' | '女', rng: () => number, forcedSurname?: string,
  year = DEFAULT_YEARS[eraId], context?: NameContext
): string {
  return generateNameRecord(eraId, gender, rng, forcedSurname, year, context).name;
}
