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
    ['盼这趟进山顺顺当当，平平安安带回够吃的食物。', '想把附近山林和水源摸透，往后寻东西少走些弯路。'], { bodyFloor: 26 }),
  agriculture: profile('农桑畜养', [16, 0, 0, 0, 0, 0], 'farmer', 'hoe', 45, 9,
    ['盼老天爷赏脸，地里的庄稼和圈里的牲口都能长得壮实。', '把今年田里的活计打理稳妥，农闲时也能陪家里人歇歇。'], { bodyFloor: 24 }),
  waterwork: profile('水上营生', [20, 2, 0, 0, 0, 0], 'water', 'rod', 7, 4,
    ['盼这一程水上风平浪静，大伙都能平平安安靠岸回家。', '把船和家伙什拾掇利索，明早出工顺顺当当的。'], { bodyFloor: 28 }),
  craft: profile('手工技艺', [6, 14, 0, 0, 4, 0], 'craft', 'hammer', 18, 9,
    ['想把手里的细活再磨精些，交出去的物件结实又耐看。', '盼着这回用料和火候都趁手，做出一件自己打心眼满意的东西。', '只求东家这回爽快收货，千万别临交工了又想改花样！'], { mindFloor: 25 }),
  construction: profile('营建修护', [22, 5, 0, 0, 0, 0], 'industry', 'hammer', 6, 10,
    ['只愿工地上大伙都平平安安，修起来的屋子桥路牢靠耐用。', '每道工序都查仔细了，交出去的活经得住日晒雨淋。'], { bodyFloor: 30 }),
  industry: profile('工业技术', [14, 12, 0, 0, 0, 0], 'industry', 'hammer', 5, 20,
    ['盼着今天机器顺顺当当别出岔子，平平安安把活干完。', '想把手里这门操作和检修的本事练得更瓷实，碰上毛病一眼就能看穿。'], { mindFloor: 26, bodyFloor: 23 }),
  transport: profile('运输行旅', [20, 2, 0, 0, 0, 0], 'traveler', 'none', 6, 12,
    ['盼这一路顺风顺水，人平平安安、货完完整整送到地方。', '把这一趟跑完，顺道买点当地特产早点回家。'], { bodyFloor: 26 }),
  trade: profile('商贸经营', [-2, 14, 0, 0, 3, 4], 'merchant', 'abacus', 9, 12,
    ['盼着今天买卖红火、账目清清爽爽，靠实在货留住回头客。', '把进货和账本理顺了，这门小生意才能做得长长久久。', '希望今天进门的客人爽快些，少来几个砍价砍到脚踝的！'], { mindFloor: 24, economicBias: 0.02 }),
  food: profile('饮食加工', [7, 9, 0, 0, 3, 0], 'merchant', 'basket', 8, 9,
    ['盼今天食材新鲜、火候刚好，做出来的吃食让人吃着舒坦。', '把拿手的老味道再琢磨透些，收工后也给自己留一口热饭。'], { mindFloor: 24 }),
  service: profile('生活服务', [4, 5, 0, 0, 5, 0], 'merchant', 'none', 6, 18,
    ['盼着今天来来往往的客人都和气顺心，忙完也能早点歇口气。', '答应人家的事办周全，靠手脚麻利和实在赢得大伙信得过。']),
  medicine: profile('医药照护', [-4, 25, 0, 0, 0, 1], 'doctor', 'medical_bag', 3, 6,
    ['盼着今天抓的药、照看的人都能见好，碰上难处能帮一把是一把。', '想把医理和药性记得更牢，看诊下手时再稳当几分。'], { mindFloor: 42 }),
  administration: profile('文书公务', [-6, 20, 0, 0, 0, 1], 'official', 'scroll', 2, 4,
    ['把手头的文书和琐事一件件办清楚，别因为疏漏耽误了别人的正事。', '盼着核对的账册记录分毫不差，办事公道也问心无愧。', '盼着今天案头别再临时加急件，顺顺当当准点收工！'], { mindFloor: 38, fameClass: 'local' }),
  scholarship: profile('学问文献', [-8, 25, 0, 0, 0, 0], 'scholar', 'book', 3, 5,
    ['想把案头这堆书卷和资料啃透、核实准，留下的字句经得起推敲。', '盼着手里琢磨的这点学问能有新发现，不白费这些灯下的功夫。', '盼着这回考据能一气呵成，别翻到最后发现引文记岔了页！'], { mindFloor: 40 }),
  teaching: profile('传授教育', [-5, 24, 0, 0, 2, 0], 'scholar', 'book', 2, 6,
    ['盼今天讲的道理真有人听进去，把会的本事踏踏实实传下去。', '再多给孩子们一点耐心，帮他们跨过眼前这道坎。'], { mindFloor: 40, fameClass: 'local' }),
  religion: profile('礼仪宗教', [-3, 12, 0, 0, 0, 0], 'religious', 'scroll', 2, 1,
    ['盼今天的仪程顺顺当当，也愿来往的人心里能落下一份安稳。', '守好日常功课，认真听一听来求助的人心里的难处。'], { mindFloor: 25, fameClass: 'local' }),
  performing: profile('表演传播', [2, 8, 0, 0, 18, 0], 'artist', 'none', 3, 5,
    ['盼今天登场顺顺当当，台下人听得进、看得乐呵。', '把基本功再练得熟透些，上台时就能更从容自在。'], { fameClass: 'public' }),
  art: profile('美术影像', [-3, 18, 0, 0, 7, 0], 'artist', 'brush', 3, 6,
    ['想把眼前这一笔神韵和细节磨到位，做出最贴近心里那副模样的东西。', '盼着手头的作品能顺顺当当收尾，不留遗憾。'], { mindFloor: 30 }),
  technology: profile('研发信息', [-8, 28, 0, 0, 0, 0], 'office', 'book', 1, 12,
    ['盼着卡壳好几天的那个难题早点跑通，做出来的东西真能派上大用场。', '把方案测得稳稳当当的，上线之后少出幺蛾子就能睡个好觉。', '刚才改完最后一行终于跑通了，祈祷周五下班前谁也别动它！'], { mindFloor: 44 }),
  military: profile('军旅守卫', [26, 0, 0, 0, 0, 0], 'military', 'none', 4, 3,
    ['只愿守着的地方平平安安，身边的弟兄们都能完完整整回家。', '把日常操练和值守做好，真碰上急事也能顶得上去。'], { bodyFloor: 36 }),
  study: profile('在读学习', [-4, 16, 0, 0, 0, 0], 'scholar', 'book', 2, 8,
    ['想把这门课真正学明白，慢慢摸清自己以后想走的方向。', '盼着这次考个好成绩，学的本事将来能派上用场。', '求求这次考的全是我背过的，千万别再押错重点啦！'], { mindFloor: 28 }),
  jobseeking: profile('求职休整', [0, 0, 0, 0, 0, 0], 'none', 'none', 2, 4,
    ['先不慌，把作息和日子理顺了，再慢慢找份合心意的营生。', '趁这段空档养足精神、多学两手本事，等好机会来了就出发。'], { economicBias: -0.02 }),
  caregiving: profile('家庭照料', [3, 4, 0, 0, 0, 0], 'none', 'none', 5, 5,
    ['盼着家里老小都平平安安，自己也能偷个闲喘口气。', '把家里大大小小的事安顿妥帖，一家人过得舒心自在。'])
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
    ? { subsistence: '普通人家', artisan: '手艺职工家庭', merchant: '经商家庭', educated: '书香家庭', privileged: '家境殷实' }[family]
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
