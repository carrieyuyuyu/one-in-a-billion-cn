import type { RegionId } from '../types/game';
import { hashString, randomFor } from '../engine/rng';
import { OCCUPATION_CATEGORY, OccupationCategory } from './occupationCategories';
import { occupationFits } from './occupations';

export const CAREER_MODEL_VERSION = 2;
export type FamilyBackground = 'subsistence' | 'artisan' | 'merchant' | 'educated' | 'privileged';
export interface CareerContext {
  family: FamilyBackground;
  education: 0 | 1 | 2 | 3;
  apprenticeship: boolean;
  hasCapital: boolean;
  familyLabel: string;
  educationLabel: string;
}
export interface CareerPerson {
  id: number;
  gender: '男' | '女';
  regionId: RegionId;
  birthYear: number;
}
export type CareerProp = 'thread' | 'bowl' | 'headphones' | 'jewel' | 'watch' | 'lantern' | 'firewood' | 'none' | 'gourd' | 'sword' | 'book' | 'scroll' | 'basket' | 'hoe' | 'rod' | 'axe' | 'abacus' | 'flute' | 'hammer' | 'brush' | 'medical_bag';
type CareerVocation = 'military' | 'religious' | 'doctor' | 'traveler' | 'water' | 'farmer' | 'office' | 'industry' | 'merchant' | 'artist' | 'craft' | 'official' | 'scholar' | 'none';
export interface CareerProfile {
  label: string;
  delta: [number, number, number, number, number, number];
  fameClass: 'obscure' | 'local' | 'public';
  vocation: CareerVocation;
  prop: CareerProp;
  mindFloor: number;
  bodyFloor: number;
  economicBias: number;
  weight: number;
  modernWeight: number;
  wishes: string[];
}

function profile(label: string, delta: CareerProfile['delta'], vocation: CareerVocation, prop: CareerProp,
  weight: number, modernWeight: number, wishes: string[], extra: Partial<CareerProfile> = {}): CareerProfile {
  return { label, delta, vocation, prop, weight, modernWeight, wishes, fameClass: 'obscure', mindFloor: 0, bodyFloor: 0, economicBias: 0, ...extra };
}

// 这是游戏中的职业训练与劳动倾向，不把职业等同于天赋、智力或幸福的固定等级。
export const CAREER_PROFILES: Record<OccupationCategory, CareerProfile> = {
  foraging: profile('采集狩猎', [20, -4, 0, 0, 0, 0], 'farmer', 'basket', 12, 1,
    ['盼这趟出门能平安归来，带回够用的食物和材料。', '想摸清附近的地形与时令，往后寻找物资能少走些弯路。'], { bodyFloor: 26 }),
  agriculture: profile('农桑畜养', [16, 0, 0, 0, 0, 0], 'farmer', 'hoe', 45, 9,
    ['盼今年照看的庄稼和牲畜都健健康康，辛苦能有个好收成。', '想把手头的农桑活计做得更稳妥，也留些时间照顾家里。'], { bodyFloor: 24 }),
  waterwork: profile('水上营生', [20, 2, 0, 0, 0, 0], 'water', 'rod', 7, 4,
    ['盼这一程水上作业风平浪静，大家都平安回家。', '想把船和用具照管周全，明天出工能顺顺当当。'], { bodyFloor: 28 }),
  craft: profile('手工技艺', [6, 14, 0, 0, 4, 0], 'craft', 'hammer', 18, 9,
    ['想把手里的细活再做精一些，让交出去的物件结实又耐看。', '盼这次用料与工序都顺当，做出一件自己满意的成品。'], { mindFloor: 25 }),
  construction: profile('营建修护', [22, 5, 0, 0, 0, 0], 'industry', 'hammer', 6, 10,
    ['只愿今天工地上人人平安，修好的设施牢靠耐用。', '想把每道工序都检查仔细，交出去的活儿经得住风雨。'], { bodyFloor: 30 }),
  industry: profile('工业技术', [14, 12, 0, 0, 0, 0], 'industry', 'hammer', 5, 20,
    ['盼设备运转平稳、工序不出差错，平平安安完成今天的工作。', '想把操作和检修的本领练扎实，碰上问题也能稳稳处理。'], { mindFloor: 26, bodyFloor: 23 }),
  transport: profile('运输行旅', [20, 2, 0, 0, 0, 0], 'traveler', 'none', 6, 12,
    ['盼这一程路途顺利，人和货物都能平安到达。', '想把路线和交接安排妥当，忙完这一趟早些回家。'], { bodyFloor: 26 }),
  trade: profile('商贸经营', [-2, 14, 0, 0, 3, 4], 'merchant', 'abacus', 9, 12,
    ['盼今天买卖与账目都顺顺当当，靠踏实经营留住回头客。', '想把货物和账目理清楚，让眼下的生意做得长久些。'], { mindFloor: 24, economicBias: 0.02 }),
  food: profile('饮食加工', [7, 9, 0, 0, 3, 0], 'merchant', 'basket', 8, 9,
    ['盼今天的食材和火候都恰到好处，做出的东西让人吃得安心。', '想把手里的配方和工序再琢磨好些，也给自己留一口热饭。'], { mindFloor: 24 }),
  service: profile('生活服务', [4, 5, 0, 0, 5, 0], 'merchant', 'none', 6, 18,
    ['盼今天接待和照应的事情都顺利，忙完也能好好歇一歇。', '想把答应别人的事做周全，靠耐心和认真赢得信任。']),
  medicine: profile('医药照护', [-4, 25, 0, 0, 0, 1], 'doctor', 'medical_bag', 3, 6,
    ['盼今天照护与用药都稳妥，遇到需要帮助的人能尽上力。', '想把学过的医药与照护知识记牢，做事再仔细一点。'], { mindFloor: 42 }),
  administration: profile('文书公务', [-6, 20, 0, 0, 0, 1], 'official', 'scroll', 2, 4,
    ['想把手头的文书和事务办清楚，不让疏漏耽误别人的事。', '盼今天核对的记录准确无误，办事公允也问心无愧。'], { mindFloor: 38, fameClass: 'local' }),
  scholarship: profile('学问文献', [-8, 25, 0, 0, 0, 0], 'scholar', 'book', 3, 5,
    ['想把眼前的资料读懂、核实清楚，让记录经得住推敲。', '盼手头的整理与研究有些进展，也能发现以前忽略的细节。'], { mindFloor: 40 }),
  teaching: profile('传授教育', [-5, 24, 0, 0, 2, 0], 'scholar', 'book', 2, 6,
    ['盼今天讲的内容有人听懂，把学过的本领踏实传下去。', '想再多些耐心，帮正在学习的人跨过眼前的难处。'], { mindFloor: 40, fameClass: 'local' }),
  religion: profile('礼仪宗教', [-3, 12, 0, 0, 0, 0], 'religious', 'scroll', 2, 1,
    ['盼今天的礼仪与日常事务都妥当，也愿来往的人心里安定些。', '想把所学与日常修习做好，认真对待来求助的人。'], { mindFloor: 25, fameClass: 'local' }),
  performing: profile('表演传播', [2, 8, 0, 0, 18, 0], 'artist', 'none', 3, 5,
    ['盼今天的演出或表达顺利，让认真准备的内容被人听见、看见。', '想把基本功再练熟一点，登场时能从容些。'], { fameClass: 'public' }),
  art: profile('美术影像', [-3, 18, 0, 0, 7, 0], 'artist', 'brush', 3, 6,
    ['想把今天的画面、声音和细节处理好，让作品更贴近自己的想法。', '盼手头的创作与制作进展顺利，认真做完每一个细节。'], { mindFloor: 30 }),
  technology: profile('研发信息', [-8, 28, 0, 0, 0, 0], 'office', 'book', 1, 12,
    ['盼手头的问题能找到可靠的解法，做出的东西真正帮得上忙。', '想把方案和验证做扎实，交出去的成果稳定好用。'], { mindFloor: 44 }),
  military: profile('军旅守卫', [26, 0, 0, 0, 0, 0], 'military', 'none', 4, 3,
    ['只愿守护的地方平安无事，伙伴们都能好好回家。', '想把值守和操练做好，真遇到事情也不慌乱。'], { bodyFloor: 36 }),
  study: profile('在读学习', [-4, 16, 0, 0, 0, 0], 'scholar', 'book', 2, 8,
    ['想把眼前的课程真正学懂，慢慢找到愿意钻研的方向。', '盼学业顺利，也希望学到的本领以后能派上用场。'], { mindFloor: 28 }),
  jobseeking: profile('求职休整', [0, 0, 0, 0, 0, 0], 'none', 'none', 2, 4,
    ['想慢慢找到合适的下一步，先把日子安排好，再找一份适合自己的营生。', '希望这段时间能养好精神、学些本领，遇到合适的机会再出发。'], { economicBias: -0.02 }),
  caregiving: profile('家庭照料', [3, 4, 0, 0, 0, 0], 'none', 'none', 5, 5,
    ['盼照应的人平安，也能给自己留些休息与独处的时间。', '想把家里眼前的事情安顿好，让彼此都过得从容一点。'])
};

const FAMILY_LABELS: Record<FamilyBackground, string> = {
  subsistence: '农户家庭', artisan: '手艺人家庭', merchant: '商户家庭', educated: '读书人家', privileged: '官宦家庭'
};
export function familyBackgroundOf(id: number): FamilyBackground {
  const u = randomFor(id, 0x6f707065)();
  return u < 0.65 ? 'subsistence' : u < 0.82 ? 'artisan' : u < 0.92 ? 'merchant' : u < 0.985 ? 'educated' : 'privileged';
}
export function careerContext(person: CareerPerson, ageMonths: number, year: number): CareerContext {
  const rng = randomFor(person.id, 0x6f707065);
  rng(); // 保持原有教育、习艺与资源随机流的位置。
  const family = familyBackgroundOf(person.id);
  const age = ageMonths / 12;
  const access = { subsistence: 0.05, artisan: 0.16, merchant: 0.35, educated: 0.7, privileged: 0.85 }[family];
  const modernAccess = year >= 2000 ? 0.35 + access * 0.5 : year >= 1977 ? 0.13 + access * 0.5 : year >= 1949 ? 0.09 + access * 0.35 : year >= 1912 ? access * 0.65 : access;
  const genderAccess = year < 1912 && person.gender === '女' ? 0.35 : year < 1949 && person.gender === '女' ? 0.65 : 1;
  const high = rng() < modernAccess * genderAccess;
  const basic = rng() < (year >= 1949 ? 0.95 : 0.15 + access * 0.85) * genderAccess;
  const education: CareerContext['education'] = age < 6 ? 0 : high && age >= 18 ? 3 : high && age >= 12 ? 2 : basic ? (year >= 1949 && age >= 16 ? 2 : 1) : 0;
  const apprenticeship = age >= 16 && (family === 'artisan' || rng() < 0.45);
  const hasCapital = family === 'merchant' || family === 'privileged' || (age >= 35 && rng() < 0.12);
  const familyLabel = person.birthYear < -2070 ? '部落成员' : person.birthYear >= 1949
    ? { subsistence: '普通劳动家庭', artisan: '技术职工家庭', merchant: '经营家庭', educated: '教育家庭', privileged: '资源较充裕的家庭' }[family]
    : FAMILY_LABELS[family];
  const educationLabel = year < 1912
    ? ['未受正式教育', '识字启蒙', '经学学习', '经学深造'][education]
    : ['未受正式教育', '基础教育', '中等教育', '高等教育'][education];
  return { family, education, apprenticeship, hasCapital, familyLabel, educationLabel };
}

const COAST: RegionId[] = ['jiangnan', 'lingnan', 'qilu', 'yanzhao', 'dongbei', 'gangaotai'];
const SOUTH: RegionId[] = ['jiangnan', 'lingnan', 'jingchu', 'bashu', 'yungui'];
const NORTH: RegionId[] = ['zhongyuan', 'guanzhong', 'qilu', 'yanzhao', 'dongbei', 'xibei'];
const REGIONAL_RULES: Array<[RegExp, RegionId[]]> = [
  [/景德镇|吉州窑/, ['jingchu']], [/汴京|汝窑/, ['zhongyuan']], [/磁州窑|杨柳青|京剧|京式/, ['yanzhao']],
  [/吴越|越窑|龙泉|太湖|苏绣|顾绣|云锦|徽州|徽墨|歙砚|宣纸|宣笔|湖笔|紫砂/, ['jiangnan']],
  [/南唐|江南/, ['jiangnan', 'jingchu']], [/长安/, ['guanzhong']], [/齐地/, ['qilu']],
  [/泉州|广州|端砚|建盏/, ['lingnan']], [/敦煌|安西边塞|西域/, ['xibei']],
  [/海港|海船|海商|海盐|海塘|海运|海舟|海货|海关|远洋|航海|珊瑚|港口|码头|灯塔/, COAST],
  [/运河|漕运|漕船|漕粮/, ['jiangnan', 'zhongyuan', 'yanzhao', 'jingchu']],
  [/驼|骆驼|丝路/, NORTH], [/闯关东/, ['dongbei']], [/蜀道/, ['bashu', 'guanzhong']]
];

const ADDITIONAL_DATES: Array<[RegExp, number, number]> = [
  [/太学生/, -124, 9999], [/都江堰/, -256, 9999], [/雕版|印经|印坊/, 650, 9999], [/活字/, 1040, 9999],
  [/进京赶考举子/, 605, 1905], [/监生/, 1300, 1905], [/京剧/, 1840, 9999],
  [/木棉织布/, 400, 9999], [/棉纱|棉布织机|缂丝织造/, 1100, 9999]
];

export function getCareerProfile(name: string, categoryHint?: OccupationCategory): (CareerProfile & { category: OccupationCategory }) | null {
  const category = OCCUPATION_CATEGORY.get(name.replace(/^退休/, '')) ?? categoryHint;
  return category && CAREER_PROFILES[category] ? { ...CAREER_PROFILES[category], category } : null;
}

export function occupationAllowed(name: string, person: CareerPerson, ageMonths: number, year: number, context = careerContext(person, ageMonths, year)): boolean {
  if (!occupationFits(name, year, ageMonths)) return false;
  const p = getCareerProfile(name);
  if (!p) return false;
  if (!REGIONAL_RULES.every(([re, regions]) => !re.test(name) || regions.includes(person.regionId))) return false;
  if (!ADDITIONAL_DATES.every(([re, from, to]) => !re.test(name) || (year >= from && year <= to))) return false;
  if (/茶园|茶树|茶苗|采茶/.test(name) && ![...SOUTH, 'guanzhong', ...(year >= 1960 ? ['qilu'] : [])].includes(person.regionId)) return false;
  if (/柑橘/.test(name) && !SOUTH.includes(person.regionId)) return false;
  if (name === '木棉织布工' && !['lingnan', 'yungui'].includes(person.regionId)) return false;
  if (person.gender === '女' && /僧人|和尚/.test(name)) return false;
  // 普通角色不随机套用史实名人的特殊身份与制度例外。
  if (year < 1912 && person.gender === '女' && (p.category === 'administration' || p.category === 'military' || /太学生|监生|赶考举子|官学助教|书院山长|书院讲读|乡塾教书|义塾教习/.test(name))) return false;
  if (p.category === 'administration' && context.education < 1) return false;
  if (['scholarship', 'technology', 'teaching'].includes(p.category) && context.education < (year < 1912 ? 1 : 2)) return false;
  if (/太学生|监生|赶考举子/.test(name) && context.education < 2) return false;
  if (p.category === 'study' && year >= 1912 && context.education < 2) return false;
  if (/研究生/.test(name) && context.education < 3) return false;
  if (p.category === 'medicine' && !/采药|晾晒|学徒/.test(name) && context.education < 1 && !context.apprenticeship) return false;
  if (year >= 2000 && /教师|老师|小学教员/.test(name) && context.education < 3) return false;
  if (/医生|医者|郎中|针灸/.test(name) && !/赤脚/.test(name)) {
    if (year >= 1949 ? context.education < 3 || ageMonths < 24 * 12 : !context.apprenticeship) return false;
  }
  if (/老板|掌柜|厂长|园林.*设计|典当铺朝奉/.test(name) && !context.hasCapital) return false;
  if (year < 581 && /门阀宾客|军府参谋|书画鉴藏人|清谈侍录人/.test(name) && !['educated', 'privileged'].includes(context.family)) return false;
  return true;
}

/** 按职业大类、入行机会与家庭路径加权；名称数量不代表该类人口占比。 */
export function chooseOccupation(names: string[], person: CareerPerson, ageMonths: number, year: number): string {
  const context = careerContext(person, ageMonths, year);
  const eligible = names.filter((name) => occupationAllowed(name, person, ageMonths, year, context));
  if (!eligible.length) throw new Error(`职业条件无可用营生：${person.id}/${year}`);
  const counts = new Map<OccupationCategory, number>();
  for (const name of eligible) {
    const c = getCareerProfile(name)!.category;
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  let chosen = eligible[0];
  let best = Infinity;
  for (const name of eligible) {
    const p = getCareerProfile(name)!;
    let weight = (year >= 1949 ? p.modernWeight : p.weight) / counts.get(p.category)!;
    if (p.category === 'agriculture' && SOUTH.includes(person.regionId) && /稻|桑|蚕/.test(name)) weight *= 1.7;
    if (p.category === 'agriculture' && year >= 1900 && person.regionId === 'dongbei' && /稻/.test(name)) weight *= 1.7;
    if (context.family === 'subsistence' && ['agriculture', 'construction', 'service', 'transport'].includes(p.category)) weight *= 2;
    if (context.family === 'artisan' && ['craft', 'industry', 'art'].includes(p.category)) weight *= 2.5;
    if (context.family === 'merchant' && ['trade', 'food'].includes(p.category)) weight *= 2;
    if (['educated', 'privileged'].includes(context.family) && ['scholarship', 'administration', 'teaching', 'technology', 'study'].includes(p.category)) weight *= 2;
    // 基于名称的稳定随机权重；数组顺序变化不会使全部人物重新换职业。
    const u = Math.max(1e-12, randomFor(person.id, hashString(name) ^ 0x5279d8ef)());
    const score = -Math.log(u) / weight;
    if (score < best || (score === best && name < chosen)) { best = score; chosen = name; }
  }
  return chosen;
}

export function careerAppearance(name: string, modern: boolean, categoryHint?: OccupationCategory): { vocation: CareerVocation; prop: CareerProp; scene: 'loom' | 'kiln' | 'bench' } | null {
  const p = getCareerProfile(name, categoryHint);
  if (!p) return null;
  let prop = p.prop;
  if (!modern && prop === 'book') prop = 'scroll';
  if (!modern && prop === 'medical_bag') prop = 'gourd';
  if (p.category === 'craft') {
    if (/书|籍|纸|装裱|装潢|字帖|拓片|墨|砚|笔/.test(name)) prop = modern ? 'book' : 'scroll';
    if (/织|锦|纺|缝|裁|绣|布|丝|线|棉|绸|袜|衣|毯/.test(name)) prop = 'thread';
    if (/窑|陶|瓷|釉|制坯/.test(name)) prop = /绘|画|彩|修复|拼修/.test(name) ? 'brush' : 'bowl';
    if (/玉|玛瑙|翡翠|珠串|金银首饰/.test(name)) prop = 'jewel';
    if (/自鸣钟|钟表|腕表/.test(name)) prop = 'watch';
    if (/灯|蜡烛|纸扎/.test(name)) prop = 'lantern';
    if (/骨笛|笛|箫/.test(name)) prop = 'flute';
    if (/炭火|守火|木炭/.test(name)) prop = 'firewood';
    if (/皮具护理/.test(name)) prop = 'brush';
  }
  if (p.category === 'foraging' && /围猎|猎|警戒|陷阱/.test(name)) prop = 'axe';
  if (p.category === 'performing' && /笛|箫/.test(name)) prop = 'flute';
  if (p.category === 'art' && !/画|绘|美术|字体|插画|壁画|年画|木刻/.test(name)) prop = modern ? 'book' : 'scroll';
  if (p.category === 'art' && modern && /调音|录音|拟音|配乐/.test(name)) prop = 'headphones';
  if (p.category === 'military') prop = modern ? 'none' : 'sword';
  const scene = /修复|拼修|锔瓷/.test(name) ? 'bench' : /织|锦|纺|缝|裁|绣/.test(name) ? 'loom' : /窑|陶|瓷|釉|制坯/.test(name) ? 'kiln' : 'bench';
  return { vocation: p.vocation, prop, scene };
}

export type CareerSetting = 'outdoor' | 'home' | 'study' | 'workshop' | 'clinic' | 'office' | 'shop' | 'kitchen' | 'stage' | 'temple' | 'factory' | 'studio' | 'mine';
/** 工作空间是职业档案的一部分，和统计分类、道具共用同一名称映射。 */
export function careerSetting(name: string, year: number, hint?: OccupationCategory): CareerSetting {
  if (year < -2070) return 'outdoor';
  if (name.startsWith('退休')) return 'home';
  const p = getCareerProfile(name, hint);
  if (!p) {
    if (/居家|家中|家塾/.test(name)) return 'home';
    if (/幼婴|婴儿|宝宝/.test(name)) return 'home';
    if (/学生|高中|幼儿园|学童|书院/.test(name)) return 'study';
    if (/学徒/.test(name)) return 'workshop';
    return 'outdoor';
  }
  if (/井下|矿井|掘进|铜矿采掘/.test(name)) return 'mine';
  if (/采药|采买|游泳救生|山地向导|步行导览|巡夜|更夫|街头|应急救援|户外路线|户外|消防/.test(name)) return 'outdoor';
  if (p.category === 'trade' && /摊主|货郎|货商|叫卖|挑贩|贩售|市集|牲口市/.test(name)) return 'outdoor';
  if (p.category === 'transport' && /分拣|仓储/.test(name)) return 'factory';
  if (p.category === 'transport' && /调度|签派|报关/.test(name)) return 'office';
  const settings: Record<OccupationCategory, CareerSetting> = {
    military:'outdoor', foraging:'outdoor', agriculture:'outdoor', waterwork:'outdoor', craft:'workshop', construction:'outdoor',
    industry: year < 1850 ? 'workshop' : 'factory', transport:'outdoor', trade:'shop', food:'kitchen', service:'shop',
    medicine:'clinic', administration:'office', scholarship:'study', teaching:'study', religion:'temple',
    performing:'stage', art:'studio', technology:'office', study:'study', jobseeking:'home', caregiving:'home'
  };
  return settings[p.category];
}
