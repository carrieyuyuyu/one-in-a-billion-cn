import { mulberry32, pickOne } from '../engine/rng';
import { EraId, PersonCard } from '../types/game';
import {
  RisoEraPalette,
  drawRisoPaperGrain,
  drawRisoRarityFinish,
  drawSparkle,
  getHalftonePattern,
  roundRectPath,
  styleForEra
} from './portraitStyle';
import {
  RisoBeard,
  RisoExpr,
  RisoFaceTone,
  RisoHeadgear,
  RisoProp,
  RisoSceneKind,
  getURVisualSpec
} from './urPortraits';

/** 内部采用 2x Retina 逻辑分辨率（840x456），保证手机与高清屏线条锐利 */
export const PORTRAIT_W = 840;
export const PORTRAIT_H = 456;

export type RisoLayout = 'left' | 'center' | 'right';
export type RisoShot = 'closeup' | 'medium' | 'wide';
export type RisoPose =
  | 'hero_stance'
  | 'raise_prop'
  | 'fan_grace'
  | 'reading'
  | 'thinking'
  | 'salute'
  | 'walking';

export type RisoFaceShape = 'round' | 'oval' | 'square' | 'slim';
export type RisoEyeStyle = 'round_sparkle' | 'phoenix' | 'crescent_smile' | 'almond' | 'sharp_hero' | 'calm_half';
export type RisoBangStyle = 'center_part' | 'side_sweep' | 'flat_fringe' | 'slick_back' | 'wavy_wisps' | 'curtain';
export type RisoMouthStyle = 'gentle_smile' | 'open_laugh' | 'cherry' | 'firm' | 'wavy';
export type RisoFaceDetail = 'none' | 'mole' | 'freckles' | 'wrinkles' | 'nose_dot';
export type RisoGarmentStyle =
  | 'dragon_robe'
  | 'armor'
  | 'official_badge'
  | 'beizi'
  | 'tang_ruqun'
  | 'cloud_collar'
  | 'xiake'
  | 'monk_taoist'
  | 'qipao'
  | 'modern_suit'
  | 'modern_casual'
  | 'jumpsuit'
  | 'folk_tunic';

export interface ResolvedRisoPlan {
  eraId: EraId;
  pal: RisoEraPalette;
  scene: RisoSceneKind;
  headgear: RisoHeadgear;
  garmentMain: string;
  garmentTrim: string;
  garmentAccent: string;
  beard: RisoBeard;
  faceTone: RisoFaceTone;
  prop: RisoProp;
  sealChar: string;
  expr: RisoExpr;
  glasses: boolean;
  mark?: 'huadian' | 'crescent' | 'opera';
  isInfant: boolean;
  isChild: boolean;
  isElder: boolean;
  isFemale: boolean;
  tiltDeg: number;
  seed: number;
  /** 构图与姿态差异化参数 */
  layout: RisoLayout;
  shot: RisoShot;
  pose: RisoPose;
  /** 面部与身体朝向：-1 看左 / 0 正面 / 1 看右 */
  facing: -1 | 0 | 1;
  /** 人物锚点（自动根据 layout & shot 计算） */
  charX: number;
  charY: number;
  charScale: number;
  /** 千人千面五官基因 + 12 大服饰款式 */
  faceShape: RisoFaceShape;
  eyeStyle: RisoEyeStyle;
  bangStyle: RisoBangStyle;
  mouthStyle: RisoMouthStyle;
  hairColor: string;
  faceDetail: RisoFaceDetail;
  garmentStyle: RisoGarmentStyle;
}

export function effectiveEraOf(card: PersonCard): EraId {
  // 历史名人已有明确朝代归属，避免因生年跨朝代（如孙中山1866生、朱元璋1328生）倒退回前朝
  if (card.famousId) return card.eraId;
  if (card.eraId === 'prehistoric') return 'prehistoric';
  const y = card.currentYear ?? card.year;
  if (y >= 2000) return 'contemporary';
  if (y >= 1949) return 'modern_early';
  if (y >= 1912) return 'republic';
  if (y >= 1644) return 'qing';
  if (y >= 1368) return 'ming';
  if (y >= 960) return 'song_yuan';
  if (y >= 907) return 'wudai';
  if (y >= 581) return 'sui_tang';
  if (y >= 220) return 'weijin';
  if (y >= -221) return 'qin_han';
  if (y >= -770) return 'chunqiu_zhanguo';
  if (y >= -2070) return 'xia_shang_zhou';
  return card.eraId;
}

const GARMENTS_FEMALE = [
  { main: '#d94838', trim: '#f7efe0', accent: '#f5cf58' }, // 石榴朱红 × 宣白
  { main: '#5aa69a', trim: '#faf2e2', accent: '#e0584c' }, // 青瓷松绿 × 珊瑚
  { main: '#e06852', trim: '#f7f0e2', accent: '#1e497a' }, // 珊瑚橘红 × 藏蓝
  { main: '#8a68a8', trim: '#f7f0e2', accent: '#f5cf58' }, // 丁香紫 × 鹅黄
  { main: '#2d7566', trim: '#f5ead4', accent: '#e04c38' }, // 孔雀深绿 × 朱砂
  { main: '#d98a38', trim: '#faf2e2', accent: '#285c99' }, // 杏花琥珀 × 靛蓝
  { main: '#d9758b', trim: '#fff4ec', accent: '#2d6e62' }, // 海棠藕粉 × 黛绿
  { main: '#4d82b0', trim: '#f7f3e8', accent: '#e87854' }, // 天青雾蓝 × 橘红
  { main: '#e6b84c', trim: '#fff7e6', accent: '#b83d32' }, // 鹅黄秋菊 × 绛红
  { main: '#b83d5e', trim: '#faf0e6', accent: '#f2cf66' }, // 胭脂玫红 × 鎏金
  { main: '#6ea886', trim: '#f8f2e4', accent: '#d96248' }, // 嫩竹青 × 柿红
  { main: '#9e6b8e', trim: '#f7efe8', accent: '#56a39a' }, // 藤萝暮紫 × 碧青
  { main: '#c76846', trim: '#faf2e4', accent: '#2c547a' }, // 陶土暖棕 × 黛青
  { main: '#385c75', trim: '#f5ede0', accent: '#e88b7a' }  // 黛蓝 × 桃粉
];

const GARMENTS_MALE = [
  { main: '#285c99', trim: '#f7f0e2', accent: '#d94632' }, // 景泰靛蓝 × 朱砂
  { main: '#2e665e', trim: '#f5ead4', accent: '#d99a38' }, // 松烟青绿 × 泥金
  { main: '#384e69', trim: '#f2e8d4', accent: '#c94232' }, // 黛青 × 绛红
  { main: '#8f4734', trim: '#f5ead4', accent: '#285c99' }, // 赤陶赭红 × 靛青
  { main: '#294252', trim: '#f5ead4', accent: '#d9a441' }, // 玄青 × 鎏金
  { main: '#546b75', trim: '#f7f0e2', accent: '#c94632' }, // 石青灰蓝 × 朱红
  { main: '#b84232', trim: '#f7efe0', accent: '#e6b84c' }, // 枣红 × 杏金
  { main: '#4b6e4e', trim: '#f5efe0', accent: '#d9783b' }, // 苔藓墨绿 × 暖橘
  { main: '#7a5c46', trim: '#f5ecd8', accent: '#38756e' }, // 驼色麻布 × 松绿
  { main: '#584c73', trim: '#f5ede4', accent: '#e6b24c' }, // 沉香烟紫 × 暖金
  { main: '#c9883b', trim: '#faf2e2', accent: '#264666' }, // 姜黄琥珀 × 藏青
  { main: '#3d7a8c', trim: '#f7f2e6', accent: '#e06048' }, // 湖蓝 × 珊瑚
  { main: '#693c42', trim: '#f5eadc', accent: '#5aa69a' }, // 绛紫檀 × 青瓷
  { main: '#2c3340', trim: '#f2e8d4', accent: '#d95338' }  // 玄墨 × 焰红
];

const GARMENTS_INFANT = [
  { main: '#e88b9c', trim: '#fff4ec', accent: '#f5cf58' }, // 樱花粉
  { main: '#6ca8c4', trim: '#f5f0e4', accent: '#f2b844' }, // 天青蓝
  { main: '#9c89b8', trim: '#f7eef5', accent: '#f5cf58' }, // 藕荷紫
  { main: '#6fb59b', trim: '#f7f2e4', accent: '#e87854' }, // 薄荷青
  { main: '#e6a05e', trim: '#fff5e4', accent: '#c94232' }, // 暖杏橘
  { main: '#d96858', trim: '#faf0e2', accent: '#f5cf58' }, // 石榴桃红
  { main: '#7b94b8', trim: '#f5efe4', accent: '#f2a868' }, // 雾霾蓝
  { main: '#c9b458', trim: '#fff8e8', accent: '#d95848' }  // 嫩鹅黄
];

function computeComposition(
  opts: {
    headgear: RisoHeadgear;
    prop: RisoProp;
    scene: RisoSceneKind;
    isInfant: boolean;
    isChild: boolean;
    isFemale: boolean;
    rarity: PersonCard['rarity'];
  },
  rng: () => number
): {
  layout: RisoLayout;
  shot: RisoShot;
  pose: RisoPose;
  facing: -1 | 0 | 1;
  charX: number;
  charY: number;
  charScale: number;
} {
  if (opts.isInfant) {
    const layout: RisoLayout = rng() < 0.45 ? 'left' : 'right';
    return {
      layout,
      shot: 'medium',
      pose: 'thinking',
      facing: layout === 'left' ? 1 : -1,
      charX: layout === 'left' ? 286 : 566,
      charY: 366,
      charScale: 1
    };
  }

  const isRoyal =
    opts.headgear === 'emperor_crown' ||
    opts.headgear === 'emperor_ming' ||
    opts.headgear === 'emperor_qing' ||
    opts.headgear === 'empress_crown' ||
    opts.headgear === 'mongol_hat';
  const isStage = opts.scene === 'stage' || opts.scene === 'modern_stage';
  const isOutdoorWide =
    opts.scene === 'desert' ||
    opts.scene === 'battle' ||
    opts.scene === 'sea' ||
    opts.scene === 'tea_hill' ||
    opts.scene === 'modern_rice' ||
    opts.scene === 'jiangnan';

  // 1. 构图布局：左 / 中 / 右 充分错开
  let layout: RisoLayout;
  if (isRoyal || isStage) {
    layout = rng() < 0.65 ? 'center' : rng() < 0.5 ? 'right' : 'left';
  } else {
    const r = rng();
    layout = r < 0.36 ? 'left' : r < 0.54 ? 'center' : 'right';
  }

  // 2. 景别层次：近景特写 / 中景半身 / 远景全身
  let shot: RisoShot;
  if (opts.isChild || isStage) {
    shot = rng() < 0.6 ? 'closeup' : 'medium';
  } else if (isOutdoorWide) {
    shot = rng() < 0.52 ? 'wide' : rng() < 0.78 ? 'medium' : 'closeup';
  } else {
    const r = rng();
    shot = r < 0.28 ? 'closeup' : r < 0.7 ? 'medium' : 'wide';
  }

  // 3. 姿态选择（7 种鲜明肢体动态）
  let pose: RisoPose;
  if (
    opts.prop === 'sword' ||
    opts.prop === 'spear' ||
    opts.prop === 'guanyu_blade' ||
    opts.prop === 'axe' ||
    opts.prop === 'nunchaku' ||
    opts.prop === 'rice_stalk' ||
    opts.prop === 'rocket' ||
    opts.prop === 'gourd'
  ) {
    pose = rng() < 0.68 ? 'raise_prop' : 'hero_stance';
  } else if (opts.prop === 'fan' || opts.prop === 'feather_fan' || opts.prop === 'pipa' || opts.prop === 'mic') {
    pose = 'fan_grace';
  } else if (opts.prop === 'book' || opts.prop === 'scroll') {
    pose = rng() < 0.65 ? 'reading' : 'thinking';
  } else if (isRoyal) {
    pose = rng() < 0.7 ? 'hero_stance' : 'salute';
  } else if (opts.isChild) {
    pose = rng() < 0.55 ? 'thinking' : 'reading';
  } else if (shot === 'wide') {
    pose = rng() < 0.55 ? 'walking' : 'salute';
  } else {
    pose = pickOne(['salute', 'thinking', 'hero_stance', 'walking'], rng);
  }

  const facing: -1 | 0 | 1 =
    layout === 'center' ? (rng() < 0.6 ? 0 : rng() < 0.5 ? -1 : 1) : layout === 'left' ? 1 : -1;

  const jitterX = Math.round((rng() - 0.5) * 44);
  const baseX = layout === 'left' ? 276 : layout === 'center' ? 420 : 566;
  const charX = Math.max(210, Math.min(630, baseX + jitterX));

  let charScale = 1.0;
  let charY = 388;
  if (shot === 'closeup') {
    charScale = 1.1 + rng() * 0.06;
    charY = 414;
  } else if (shot === 'wide') {
    charScale = 0.72 + rng() * 0.08;
    charY = 344;
  } else {
    charScale = 0.94 + rng() * 0.08;
    charY = 388;
  }

  return { layout, shot, pose, facing, charX, charY, charScale };
}

export type RisoArchetype =
  | 'child'
  | 'prehistoric_hunter'
  | 'prehistoric_folk'
  | 'delivery'
  | 'monk'
  | 'taoist'
  | 'modern_scientist'
  | 'modern_doctor'
  | 'modern_artist'
  | 'opera'
  | 'tcm_doctor'
  | 'royal'
  | 'general'
  | 'official'
  | 'sailor'
  | 'farmer_tea'
  | 'artisan'
  | 'merchant'
  | 'scholar'
  | 'civilian';

/** 剥离《书名号》内作品名，避免《茶馆》《永乐大典》《本草纲目》等书名误伤职业正则 */
function stripBookTitles(occ: string): string {
  return occ.replace(/《[^》]*》/g, '');
}

/** 第一阶段：结合时代、年龄、性别与清洗后的职业文案，将角色唯一归类为 20 种原型之一 */
export function classifyArchetype(opts: {
  eraId: EraId;
  isChild: boolean;
  isFemale: boolean;
  occ: string;
}): RisoArchetype {
  const { eraId, isChild, isFemale } = opts;
  const raw = opts.occ || '';
  const text = stripBookTitles(raw);
  const modern = eraId === 'contemporary' || eraId === 'modern_early';
  const republic = eraId === 'republic';
  const ancient = !modern && !republic;

  if (isChild) return 'child';
  if (eraId === 'prehistoric') {
    return /猎|石器|兵器|斧|首领|战/.test(text) ? 'prehistoric_hunter' : 'prehistoric_folk';
  }
  if (/外卖|骑手/.test(text)) return 'delivery';

  // 跨朝代硬身份：高僧 / 道士 / 戏曲名伶
  if (!isFemale && /和尚|高僧|禅师|法师|沙弥|僧人|僧侣|出家|比丘/.test(text)) return 'monk';
  if (!isFemale && !modern && /道士|道长|道家|真人|天师|炼丹/.test(text)) return 'taoist';
  if (/京剧|评剧|越剧|昆曲|豫剧|黄梅戏|戏曲|梨园|名伶|青衣|花旦|老生|优伶|戏子|唱戏/.test(text)) return 'opera';

  // 近现代分支（严格隔离古代帝王/将相/帆船等）
  if (modern || republic) {
    if (/中医|老中医|中药|本草|郎中/.test(text)) return 'tcm_doctor';
    if (/西医|医院|协和|妇产|外科|内科|医学|医师|医生|护士|疫苗|衣原体|大夫/.test(text)) return 'modern_doctor';
    if (/科学家|物理|化学|数学|天文|航天|火箭|两弹|核武器|核能|原子|院士|计算机|软件|程序|工程|光学|力学|建筑|地理|地质|气象|生物|研发/.test(text)) {
      return 'modern_scientist';
    }
    if (modern && /歌手|歌唱|乐坛|影星|演员|导演|主持|相声|台柱|明星|艺人|TVB|开心果|乒乓|冠军|体育|武术|功夫|电影|动画|舞蹈/.test(text)) {
      return 'modern_artist';
    }
    if (/农|耕|稻|村|垦|牧|茶农|采茶/.test(text)) return 'farmer_tea';
    if (/作家|诗人|词人|文学|书法|书坛|画派|画家|画坛|漫画|教育|校长|教授|学者|史学|哲学|思想家|翻译|作曲|音乐|国歌|新文化|记者|报人|先生|学生/.test(text)) {
      return 'scholar';
    }
    if (/工匠|木匠|铁匠|陶|绣|织|厨|技师|师傅/.test(text)) return 'artisan';
    if (/商|船王|实业|企业|掌柜|老板|经商/.test(text)) return 'merchant';
    return 'civilian';
  }

  // 古代分支（多字词精准识别，杜绝“商朝/永乐/茶馆”等单字误伤）
  if (ancient) {
    if (/中医|太医|医圣|医药|药王|郎中|大夫|诊脉|神医|悬壶|医家/.test(text)) return 'tcm_doctor';
    if (
      /皇帝|帝王|女皇|太祖|太宗|高祖|世宗|世祖|成祖|烈祖|开国君主|君主|大汗|天子|皇后|太后|贵妃|妃子|公主|太子/.test(text) ||
      (isFemale && /王后/.test(text)) ||
      (!/(?:谏|拒|佐|辅|随|侍|迎立)[^·]{0,4}帝|隐士|都尉/.test(text) && /[文武明宣景元惠昭成孝宪肃德仁神代哲真圣章穆熹光哀愍顺末烈桓和泰治历化庆启丰]帝/.test(text))
    ) return 'royal';
    if (/将军|名将|大将|元帅|武将|统帅|军神|兵圣|兵法|骑兵|士兵|守城|武侠|侠客|剑客|抗倭|都护|镖师|武艺|武师/.test(text)) return 'general';
    if (/宰相|丞相|名相|内阁|大臣|御史|知府|太守|巡抚|总督|尚书|侍郎|刺史|县令|状元|使节|出使|变法|清官|名臣|太师/.test(text)) return 'official';
    if (/航海|宝船|水手|船夫|渔民|渔夫|海商|舟子|水师/.test(text)) return 'sailor';
    if (/农夫|农民|农家|农学|茶农|采茶|耕作|种田|稻|樵夫|牧民|牧羊|养蚕|采莲|采菱/.test(text)) return 'farmer_tea';
    if (/工匠|铁匠|木匠|陶匠|石匠|铸造|织女|绣娘|裁缝|厨师|印刷|造纸|发明|天工|巧手|工艺/.test(text)) return 'artisan';
    if (/商人|行商|徽商|晋商|掌柜|账房|商贾|票号|商帮|货郎|盐商|富商/.test(text)) return 'merchant';
    if (/诗人|诗仙|诗圣|词人|词宗|文学|文豪|思想家|教育家|史学家|书法|画圣|画家|画院|才子|宗师|儒家|墨家|法家|杂剧|小说|散文|私塾|书生|学子|太学|藏书|乐官|乐师|琴师|琵琶|造字/.test(text)) {
      return 'scholar';
    }
  }
  return 'civilian';
}

function computeAppearanceTraits(
  opts: {
    eraId: EraId;
    headgear: RisoHeadgear;
    scene: RisoSceneKind;
    expr: RisoExpr;
    isInfant: boolean;
    isChild: boolean;
    isElder: boolean;
    isFemale: boolean;
    glasses: boolean;
    occ: string;
    garmentOverride?: RisoGarmentStyle;
  },
  rng: () => number
): {
  faceShape: RisoFaceShape;
  eyeStyle: RisoEyeStyle;
  bangStyle: RisoBangStyle;
  mouthStyle: RisoMouthStyle;
  hairColor: string;
  faceDetail: RisoFaceDetail;
  garmentStyle: RisoGarmentStyle;
} {
  const isModern = opts.eraId === 'contemporary' || opts.eraId === 'modern_early';
  const isRepublic = opts.eraId === 'republic';
  const isRoyal =
    opts.headgear === 'emperor_crown' ||
    opts.headgear === 'emperor_ming' ||
    opts.headgear === 'emperor_qing' ||
    opts.headgear === 'empress_crown' ||
    opts.headgear === 'mongol_hat';
  const isGeneral = opts.headgear === 'general_helmet';
  const isOfficial = opts.headgear === 'official_hat' || opts.headgear === 'qing_official';

  // 1. 4 种脸型
  let faceShape: RisoFaceShape;
  if (opts.isInfant || opts.isChild) faceShape = 'round';
  else if (isRoyal || isGeneral) faceShape = rng() < 0.65 ? 'square' : 'oval';
  else if (opts.isFemale) faceShape = pickOne(['oval', 'round', 'slim'], rng);
  else faceShape = pickOne(['oval', 'square', 'slim', 'round'], rng);

  // 2. 6 种眼型
  let eyeStyle: RisoEyeStyle;
  if (opts.expr === 'joyful') eyeStyle = 'crescent_smile';
  else if (opts.expr === 'serene') eyeStyle = rng() < 0.55 ? 'calm_half' : 'crescent_smile';
  else if (opts.expr === 'heroic') eyeStyle = rng() < 0.65 ? 'sharp_hero' : 'phoenix';
  else if (opts.isFemale) eyeStyle = pickOne(['almond', 'phoenix', 'round_sparkle', 'crescent_smile'], rng);
  else eyeStyle = pickOne(['round_sparkle', 'phoenix', 'sharp_hero', 'calm_half'], rng);

  // 3. 6 种刘海与发色微差异
  let bangStyle: RisoBangStyle;
  if (isRoyal || isOfficial) bangStyle = rng() < 0.6 ? 'slick_back' : 'center_part';
  else if (opts.isChild) bangStyle = pickOne(['flat_fringe', 'wavy_wisps'], rng);
  else if (opts.isFemale) bangStyle = pickOne(['center_part', 'side_sweep', 'flat_fringe', 'curtain', 'wavy_wisps'], rng);
  else bangStyle = pickOne(['side_sweep', 'slick_back', 'center_part', 'wavy_wisps'], rng);

  const hairColor = opts.isElder
    ? pickOne(['#cfd4db', '#b8bec7', '#dfe2e6'], rng)
    : pickOne(['#1c212e', '#261e1b', '#2e2420', '#181b24', '#382922'], rng);

  // 4. 5 种嘴型 + 面部微特征
  let mouthStyle: RisoMouthStyle;
  if (opts.expr === 'curious') mouthStyle = 'wavy';
  else if (opts.expr === 'heroic') mouthStyle = 'firm';
  else if (opts.expr === 'joyful') mouthStyle = rng() < 0.55 ? 'open_laugh' : 'gentle_smile';
  else if (opts.isFemale && !opts.isChild) mouthStyle = rng() < 0.6 ? 'cherry' : 'gentle_smile';
  else mouthStyle = pickOne(['gentle_smile', 'firm', 'open_laugh'], rng);

  let faceDetail: RisoFaceDetail = 'none';
  if (opts.isElder) faceDetail = 'wrinkles';
  else if (opts.isChild && rng() < 0.35) faceDetail = 'freckles';
  else if (opts.isFemale && rng() < 0.32) faceDetail = 'mole';
  else if (rng() < 0.45) faceDetail = 'nose_dot';

  // 5. 12 大服饰廓形与纹样（优先采用原型联动指定的 garmentOverride）
  let garmentStyle: RisoGarmentStyle;
  if (opts.garmentOverride) {
    garmentStyle = opts.garmentOverride;
  } else if (opts.eraId === 'prehistoric') {
    garmentStyle = 'folk_tunic';
  } else if (isRoyal) {
    garmentStyle = opts.headgear === 'empress_crown' ? 'tang_ruqun' : 'dragon_robe';
  } else if (isGeneral) {
    garmentStyle = 'armor';
  } else if (isOfficial) {
    garmentStyle = 'official_badge';
  } else if (opts.headgear === 'monk_bald' || opts.headgear === 'taoist_crown') {
    garmentStyle = 'monk_taoist';
  } else if (isModern) {
    if (opts.glasses || /教|师|医|科|院士|建筑|主持|歌|演|总|长|商|律师/.test(opts.occ)) {
      garmentStyle = 'modern_suit';
    } else {
      garmentStyle = rng() < 0.55 ? 'modern_casual' : 'modern_suit';
    }
  } else if (isRepublic) {
    if (opts.isFemale) {
      garmentStyle = /医|医院|妇产|护士|外科|内科/.test(opts.occ) ? 'modern_suit' : 'qipao';
    } else {
      garmentStyle = /军|帅|总统|教授|校长|医|科|律师|学者|院士|工程/.test(opts.occ) || opts.glasses ? 'modern_suit' : 'folk_tunic';
    }
  } else if (opts.headgear === 'tang_high_bun' || opts.headgear === 'opera_crown') {
    garmentStyle = 'tang_ruqun';
  } else if (opts.isFemale) {
    garmentStyle =
      opts.eraId === 'ming' || opts.eraId === 'qing'
        ? pickOne(['cloud_collar', 'beizi'], rng)
        : pickOne(['beizi', 'tang_ruqun', 'cloud_collar'], rng);
  } else if (opts.headgear === 'straw_hat' || /农|匠|渔|樵|工|牧|夫|役|厨/.test(opts.occ)) {
    garmentStyle = 'folk_tunic';
  } else if (/侠|剑|武|游|客/.test(opts.occ)) {
    garmentStyle = 'xiake';
  } else {
    garmentStyle = pickOne(['beizi', 'xiake', 'folk_tunic'], rng);
  }

  return { faceShape, eyeStyle, bangStyle, mouthStyle, hairColor, faceDetail, garmentStyle };
}

export function resolveRisoPlan(card: PersonCard): ResolvedRisoPlan {
  const rng = mulberry32((card.seed ^ 0x9e3779b9) >>> 0);
  const eraId = effectiveEraOf(card);
  const pal = styleForEra(eraId);
  const isFemale = card.gender === '女';
  const isInfant = card.ageStage === 'infant';
  const isChild = card.ageStage === 'child';
  const isElder = card.ageStage === 'elder';
  const occ = card.occupation || '';
  const tiltDeg = (rng() - 0.5) * 9;

  const infantTraits = {
    faceShape: 'round' as RisoFaceShape,
    eyeStyle: 'crescent_smile' as RisoEyeStyle,
    bangStyle: 'flat_fringe' as RisoBangStyle,
    mouthStyle: 'gentle_smile' as RisoMouthStyle,
    hairColor: '#1c212e',
    faceDetail: 'none' as RisoFaceDetail,
    garmentStyle: 'folk_tunic' as RisoGarmentStyle
  };

  // 1. 优先命中 108 位 UR 历史名人专属档案
  const urSpec = getURVisualSpec(card.famousId);
  if (urSpec) {
    // 若抽到的是该名人的幼年阶段，保留其场景、服饰色与标志道具，但自动适配幼童面容与头饰
    if (isInfant) {
      const comp = computeComposition(
        { headgear: 'tiger_cap', prop: 'none', scene: 'home_cradle', isInfant: true, isChild: false, isFemale, rarity: card.rarity },
        rng
      );
      return {
        eraId,
        pal,
        scene: 'home_cradle',
        headgear: 'tiger_cap',
        garmentMain: urSpec.garmentMain,
        garmentTrim: urSpec.garmentTrim,
        garmentAccent: urSpec.garmentAccent,
        beard: 'none',
        faceTone: urSpec.faceTone ?? 'warm',
        prop: 'none',
        sealChar: urSpec.sealChar,
        expr: 'joyful',
        glasses: false,
        mark: urSpec.mark === 'crescent' ? 'crescent' : undefined,
        isInfant: true,
        isChild: false,
        isElder: false,
        isFemale,
        tiltDeg: -3,
        seed: card.seed,
        ...comp,
        ...infantTraits
      };
    }
    const resolvedHg: RisoHeadgear = isChild
      ? eraId === 'contemporary' || eraId === 'modern_early'
        ? isFemale ? 'modern_bob' : 'modern_short'
        : eraId === 'republic'
          ? isFemale ? 'twin_buns' : 'republic_short'
          : eraId === 'prehistoric'
            ? 'bone_pin'
            : isFemale ? 'twin_buns' : 'scholar_cap'
      : urSpec.headgear;
    const resolvedExpr = urSpec.expr ?? 'smile';
    const comp = computeComposition(
      { headgear: resolvedHg, prop: urSpec.prop, scene: urSpec.scene, isInfant: false, isChild, isFemale, rarity: card.rarity },
      rng
    );
    const traits = computeAppearanceTraits(
      {
        eraId,
        headgear: resolvedHg,
        scene: urSpec.scene,
        expr: resolvedExpr,
        isInfant: false,
        isChild,
        isElder,
        isFemale,
        glasses: Boolean(urSpec.glasses),
        occ,
        garmentOverride: urSpec.garmentStyle
      },
      rng
    );
    return {
      eraId,
      pal,
      scene: urSpec.scene,
      headgear: resolvedHg,
      garmentMain: urSpec.garmentMain,
      garmentTrim: urSpec.garmentTrim,
      garmentAccent: urSpec.garmentAccent,
      beard: isChild ? 'none' : (urSpec.beard ?? 'none'),
      faceTone: urSpec.faceTone ?? (isFemale ? 'fair' : 'warm'),
      prop: urSpec.prop,
      sealChar: urSpec.sealChar,
      expr: resolvedExpr,
      glasses: Boolean(urSpec.glasses),
      mark: urSpec.mark,
      isInfant: false,
      isChild,
      isElder,
      isFemale,
      tiltDeg: comp.pose === 'thinking' ? (comp.facing >= 0 ? -7 : 7) : isChild ? -5 : Math.max(-5, Math.min(5, tiltDeg)),
      seed: card.seed,
      ...comp,
      ...traits
    };
  }

  // 2. 非 UR 角色：按朝代、职业、地域、年龄智能组合高颜值文创版方案
  if (isInfant) {
    const comp = computeComposition(
      { headgear: 'tiger_cap', prop: 'none', scene: 'home_cradle', isInfant: true, isChild: false, isFemale, rarity: card.rarity },
      rng
    );
    const infG = pickOne(GARMENTS_INFANT, rng);
    return {
      eraId,
      pal,
      scene: 'home_cradle',
      headgear: 'tiger_cap',
      garmentMain: infG.main,
      garmentTrim: infG.trim,
      garmentAccent: infG.accent,
      beard: 'none',
      faceTone: 'fair',
      prop: 'none',
      sealChar: '福',
      expr: 'joyful',
      glasses: false,
      isInfant: true,
      isChild: false,
      isElder: false,
      isFemale,
      tiltDeg: -3,
      seed: card.seed,
      ...comp,
      ...infantTraits
    };
  }

  const modern = eraId === 'contemporary' || eraId === 'modern_early';
  const republic = eraId === 'republic';
  const cleanOcc = stripBookTitles(occ);

  // 两段式匹配引擎：先唯一归类为角色原型（Archetype），再整套联动生成场景/头饰/服饰/道具/印章
  const archetype = classifyArchetype({ eraId, isChild, isFemale, occ });

  const defaultAncientScene = (): RisoSceneKind => {
    if (eraId === 'xia_shang_zhou') return 'bronze';
    if (card.regionId === 'xibei') return 'desert';
    if (eraId === 'sui_tang' || eraId === 'wudai') return rng() < 0.65 ? 'palace_night' : 'jiangnan';
    if (eraId === 'weijin') return 'bamboo';
    if (card.regionId === 'jiangnan' || eraId === 'song_yuan') return rng() < 0.65 ? 'jiangnan' : 'study';
    return 'study';
  };
  const defaultEraHeadgear = (): RisoHeadgear => {
    if (modern) return isFemale ? 'modern_bob' : 'modern_short';
    if (republic) return isFemale ? 'modern_bob' : 'republic_short';
    if (isFemale) return eraId === 'sui_tang' ? 'tang_high_bun' : 'song_lady_bun';
    if (eraId === 'qing') return 'qing_cap';
    return 'scholar_cap';
  };
  const defaultAncientFemaleGarment = (): RisoGarmentStyle =>
    eraId === 'ming' || eraId === 'qing'
      ? pickOne(['cloud_collar', 'beizi'], rng)
      : pickOne(['beizi', 'tang_ruqun', 'cloud_collar'], rng);

  let scene: RisoSceneKind = defaultAncientScene();
  let headgear: RisoHeadgear = defaultEraHeadgear();
  let garmentOverride: RisoGarmentStyle | undefined;
  let prop: RisoProp = 'none';
  let sealChar = pal.sealChar;
  let expr: RisoExpr = pickOne(['smile', 'serene', 'scholarly'], rng);
  let glasses = false;
  let faceTone: RisoFaceTone = isFemale ? 'fair' : 'warm';
  let mark: 'huadian' | 'crescent' | 'opera' | undefined = isFemale && eraId === 'sui_tang' ? 'huadian' : undefined;

  switch (archetype) {
    case 'child':
      scene = modern ? 'modern_city' : republic ? 'republic_study' : eraId === 'prehistoric' ? 'cave' : rng() < 0.65 ? 'study' : 'jiangnan';
      headgear = isFemale ? 'twin_buns' : modern ? 'modern_short' : republic ? 'republic_short' : 'scholar_cap';
      garmentOverride = modern ? 'modern_casual' : eraId === 'prehistoric' ? 'folk_tunic' : undefined;
      prop = eraId === 'prehistoric' ? 'none' : rng() < 0.65 ? 'book' : 'none';
      sealChar = '学';
      expr = pickOne(['curious', 'joyful', 'smile'], rng);
      break;

    case 'prehistoric_hunter':
    case 'prehistoric_folk':
      scene = 'cave';
      headgear = 'bone_pin';
      garmentOverride = 'folk_tunic';
      prop = archetype === 'prehistoric_hunter' ? 'axe' : 'none';
      faceTone = archetype === 'prehistoric_hunter' ? 'sunburned' : faceTone;
      sealChar = archetype === 'prehistoric_hunter' ? '武' : pal.sealChar;
      break;

    case 'delivery':
      scene = 'modern_city';
      headgear = 'delivery_helmet';
      garmentOverride = 'modern_casual';
      prop = 'none';
      expr = 'joyful';
      break;

    case 'monk':
      scene = eraId === 'weijin' ? 'bamboo' : modern || republic ? 'republic_study' : rng() < 0.5 ? 'bamboo' : 'study';
      headgear = 'monk_bald';
      garmentOverride = 'monk_taoist';
      prop = 'scroll';
      sealChar = '禅';
      expr = 'serene';
      break;

    case 'taoist':
      scene = eraId === 'weijin' ? 'bamboo' : rng() < 0.6 ? 'bamboo' : 'tea_hill';
      headgear = 'taoist_crown';
      garmentOverride = 'monk_taoist';
      prop = rng() < 0.5 ? 'scroll' : 'gourd';
      sealChar = '道';
      expr = 'serene';
      break;

    case 'modern_scientist':
      scene = modern ? 'modern_space' : 'republic_study';
      headgear = defaultEraHeadgear();
      garmentOverride = 'modern_suit';
      prop = /航天|火箭/.test(cleanOcc) ? 'rocket' : /物理|核武器|核能|原子/.test(cleanOcc) ? 'atom' : 'book';
      sealChar = '科';
      glasses = true;
      expr = 'scholarly';
      break;

    case 'modern_doctor':
      scene = modern ? 'modern_city' : 'republic_study';
      headgear = defaultEraHeadgear();
      garmentOverride = 'modern_suit';
      prop = 'stethoscope';
      sealChar = '医';
      glasses = true;
      expr = 'smile';
      break;

    case 'modern_artist':
      scene = /乒乓|冠军|体育/.test(cleanOcc) ? 'modern_city' : 'modern_stage';
      headgear = defaultEraHeadgear();
      garmentOverride = /乒乓|冠军|体育|武术|功夫/.test(cleanOcc) ? 'modern_casual' : 'modern_suit';
      prop = /歌手|歌唱|乐坛|主持|相声|台柱|开心果/.test(cleanOcc) ? 'mic' : 'none';
      expr = 'joyful';
      break;

    case 'opera':
      scene = 'stage';
      headgear = isFemale ? 'opera_crown' : defaultEraHeadgear();
      garmentOverride = isFemale ? 'tang_ruqun' : modern || republic ? 'modern_suit' : 'beizi';
      prop = 'fan';
      mark = isFemale ? 'opera' : undefined;
      sealChar = '戏';
      expr = 'smile';
      break;

    case 'tcm_doctor':
      scene = 'clinic';
      headgear = defaultEraHeadgear();
      garmentOverride = modern ? 'modern_suit' : republic ? (isFemale ? 'qipao' : 'folk_tunic') : isFemale ? defaultAncientFemaleGarment() : 'beizi';
      prop = 'gourd';
      sealChar = '医';
      glasses = modern || republic;
      expr = 'serene';
      break;

    case 'royal':
      scene = eraId === 'xia_shang_zhou' ? 'bronze' : eraId === 'sui_tang' || eraId === 'wudai' ? 'palace_night' : 'palace_day';
      headgear = isFemale
        ? 'empress_crown'
        : eraId === 'ming'
          ? 'emperor_ming'
          : eraId === 'qing'
            ? 'emperor_qing'
            : /汗|蒙古/.test(cleanOcc)
              ? 'mongol_hat'
              : 'emperor_crown';
      garmentOverride = isFemale ? 'tang_ruqun' : 'dragon_robe';
      prop = isFemale ? 'fan' : rng() < 0.5 ? 'imperial_seal' : 'sword';
      expr = isFemale ? 'serene' : 'heroic';
      break;

    case 'general':
      scene = card.regionId === 'xibei' ? 'desert' : 'battle';
      headgear = isFemale ? 'general_helmet' : eraId === 'qing' ? 'qing_official' : 'general_helmet';
      garmentOverride = 'armor';
      prop = rng() < 0.5 ? 'sword' : 'spear';
      faceTone = isFemale ? 'fair' : 'sunburned';
      sealChar = '武';
      expr = 'heroic';
      break;

    case 'official':
      scene = eraId === 'xia_shang_zhou' ? 'bronze' : eraId === 'sui_tang' ? 'palace_night' : rng() < 0.5 ? 'palace_day' : 'study';
      headgear = isFemale ? defaultEraHeadgear() : eraId === 'qing' ? 'qing_official' : 'official_hat';
      garmentOverride = isFemale ? defaultAncientFemaleGarment() : 'official_badge';
      prop = rng() < 0.5 ? 'scroll' : 'book';
      expr = 'scholarly';
      break;

    case 'sailor':
      scene = 'sea';
      headgear = isFemale ? defaultEraHeadgear() : 'straw_hat';
      garmentOverride = 'folk_tunic';
      prop = /航海|宝船/.test(cleanOcc) ? 'compass_ship' : 'none';
      faceTone = 'sunburned';
      break;

    case 'farmer_tea':
      scene = modern ? 'modern_rice' : 'tea_hill';
      headgear = modern && !/农|稻|茶/.test(cleanOcc) ? defaultEraHeadgear() : 'straw_hat';
      garmentOverride = modern ? 'modern_casual' : 'folk_tunic';
      prop = /茶/.test(cleanOcc) ? 'tea_basket' : 'rice_stalk';
      faceTone = 'sunburned';
      sealChar = '农';
      break;

    case 'artisan':
      scene = modern ? 'modern_city' : republic ? 'republic_study' : defaultAncientScene();
      headgear = defaultEraHeadgear();
      garmentOverride = modern ? 'modern_casual' : isFemale && !republic ? defaultAncientFemaleGarment() : 'folk_tunic';
      prop = /绣|织|裁缝/.test(cleanOcc) ? 'none' : 'hammer';
      sealChar = '匠';
      break;

    case 'merchant':
      scene = modern ? 'modern_city' : republic ? 'republic_study' : defaultAncientScene();
      headgear = defaultEraHeadgear();
      garmentOverride = modern ? 'modern_suit' : republic ? (isFemale ? 'qipao' : 'modern_suit') : isFemale ? defaultAncientFemaleGarment() : 'beizi';
      prop = modern || republic ? 'none' : 'abacus';
      break;

    case 'scholar':
      scene = modern ? 'modern_city' : republic ? 'republic_study' : defaultAncientScene();
      headgear = defaultEraHeadgear();
      garmentOverride = modern
        ? 'modern_suit'
        : republic
          ? isFemale
            ? 'qipao'
            : rng() < 0.65
              ? 'modern_suit'
              : 'folk_tunic'
          : isFemale
            ? defaultAncientFemaleGarment()
            : 'beizi';
      prop = /画|书法|书坛|画派|漫画/.test(cleanOcc)
        ? 'brush'
        : !modern && !republic && /乐师|琴师|琵琶/.test(cleanOcc)
          ? 'pipa'
          : rng() < 0.55
            ? 'book'
            : 'scroll';
      glasses = modern || republic;
      sealChar = /诗|词|文|书/.test(cleanOcc) ? '诗' : pal.sealChar;
      expr = pickOne(['scholarly', 'serene', 'smile'], rng);
      break;

    case 'civilian':
    default:
      scene = modern ? 'modern_city' : republic ? 'republic_study' : defaultAncientScene();
      headgear = defaultEraHeadgear();
      garmentOverride = modern
        ? rng() < 0.55
          ? 'modern_casual'
          : 'modern_suit'
        : republic
          ? isFemale
            ? 'qipao'
            : 'folk_tunic'
          : isFemale
            ? defaultAncientFemaleGarment()
            : pickOne(['beizi', 'folk_tunic'], rng);
      prop = !modern && !republic && isFemale ? 'fan' : 'none';
      glasses = (modern || republic) && isElder && rng() < 0.45;
      break;
  }

  const g = pickOne(isFemale ? GARMENTS_FEMALE : GARMENTS_MALE, rng);

  const comp = computeComposition(
    { headgear, prop, scene, isInfant: false, isChild, isFemale, rarity: card.rarity },
    rng
  );
  const traits = computeAppearanceTraits(
    { eraId, headgear, scene, expr, isInfant: false, isChild, isElder, isFemale, glasses, occ, garmentOverride },
    rng
  );

  return {
    eraId,
    pal,
    scene,
    headgear,
    garmentMain: archetype === 'delivery' ? '#f5c638' : g.main,
    garmentTrim: archetype === 'delivery' ? '#1e2433' : g.trim,
    garmentAccent: g.accent,
    beard: !isFemale && isElder ? 'white_long' : !isFemale && !isChild && !modern && rng() < 0.25 ? 'short' : 'none',
    faceTone,
    prop,
    sealChar,
    expr,
    glasses,
    mark,
    isInfant: false,
    isChild,
    isElder,
    isFemale,
    tiltDeg: comp.pose === 'thinking' ? (comp.facing >= 0 ? -7 : 7) : isChild ? -5 : Math.max(-5, Math.min(5, tiltDeg)),
    seed: card.seed,
    ...comp,
    ...traits
  };
}

/* ============================================================================
 * 一、文创版（Riso 孔版印刷）19 种场景绘制
 * ============================================================================ */

function drawSeal(ctx: CanvasRenderingContext2D, x: number, y: number, char: string, bg = '#c94232') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = bg;
  roundRectPath(ctx, 0, 0, 26, 26, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 240, 226, 0.85)';
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, 2.5, 2.5, 21, 21, 2.5);
  ctx.stroke();
  ctx.fillStyle = '#f7f0e2';
  ctx.font = '900 14px "Songti SC", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, 13, 14);
  ctx.restore();
}

function drawRisoHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  dotColor: string,
  rarity: PersonCard['rarity'],
  t: number
) {
  ctx.save();
  // 背景柔和光轮
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // 复古网点叠加
  const pat = getHalftonePattern(ctx, dotColor, 0.22, 8, 1.35);
  if (pat) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = pat;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 错位虚线环（SSR/UR 升级为鎏金/虹彩双环）
  ctx.globalAlpha = rarity === 'SSR' || rarity === 'UR' ? 0.85 : 0.45;
  if (rarity === 'UR') {
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, '#ff85b3');
    g.addColorStop(0.5, '#f7d560');
    g.addColorStop(1, '#6be5d9');
    ctx.strokeStyle = g;
    ctx.lineWidth = 2.6;
  } else if (rarity === 'SSR') {
    ctx.strokeStyle = '#d9a026';
    ctx.lineWidth = 2.4;
  } else {
    ctx.strokeStyle = dotColor;
    ctx.lineWidth = 1.4;
  }
  ctx.setLineDash(rarity === 'SSR' ? [] : [5, 5]);
  ctx.beginPath();
  ctx.arc(cx + 5, cy + 4, r - 2, t * 0.12, t * 0.12 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** 精致天空氛围层：小巧雅致的太阳/明月（置于天空留白处）+ 层叠中式祥云 + 归雁/疏星 */
function drawSkyDecor(
  ctx: CanvasRenderingContext2D,
  opts: {
    sunX: number;
    sunY: number;
    sunR: number;
    sunColor: string;
    cloudColor: string;
    isNight?: boolean;
    seed: number;
    t: number;
  }
) {
  ctx.save();
  const drift = Math.sin(opts.t * 0.4) * 6;

  // 柔和太阳/月亮外晕 + 小巧本体（绝不压屋顶）
  ctx.globalAlpha = opts.isNight ? 0.16 : 0.18;
  ctx.fillStyle = opts.sunColor;
  ctx.beginPath();
  ctx.arc(opts.sunX, opts.sunY, opts.sunR * 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.96;
  ctx.fillStyle = opts.sunColor;
  ctx.beginPath();
  ctx.arc(opts.sunX, opts.sunY, opts.sunR, 0, Math.PI * 2);
  ctx.fill();

  // 夜空疏星 / 孔明灯
  if (opts.isNight) {
    for (const [sx, sy, sr] of [[68, 66, 3.2], [174, 52, 2.5], [348, 72, 3.5], [452, 58, 2.6], [768, 64, 3]]) {
      drawSparkle(ctx, sx, sy, sr, '#fff4cc', 0.72);
    }
  }

  // 层叠中式祥云带（2~3 朵错落漂浮）
  ctx.fillStyle = opts.cloudColor;
  const clouds =
    (opts.seed & 1) === 0
      ? [
          [78 + drift, 108, 76, 13],
          [286 - drift * 0.7, 76, 62, 11],
          [430 + drift * 0.5, 138, 54, 10]
        ]
      : [
          [56 + drift, 86, 68, 12],
          [246 - drift * 0.6, 128, 82, 13],
          [398 + drift * 0.5, 88, 56, 10]
        ];
  for (const [cx, cy, cw, ch] of clouds) {
    ctx.globalAlpha = opts.isNight ? 0.18 : 0.62;
    roundRectPath(ctx, cx, cy, cw, ch, ch / 2);
    ctx.fill();
    roundRectPath(ctx, cx + cw * 0.22, cy - ch * 0.55, cw * 0.54, ch * 0.9, ch * 0.45);
    ctx.fill();
  }

  // 白日远空归雁（3~4 只极简 V 字，拉满东方留白诗意）
  if (!opts.isNight) {
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = '#2c2927';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    const bx = 260 + ((opts.seed >>> 4) % 90);
    const by = 92 + ((opts.seed >>> 8) % 34);
    for (const [dx, dy, s] of [[0, 0, 7], [18, -9, 5.5], [34, -2, 6], [50, -12, 4.5]]) {
      ctx.beginPath();
      ctx.moveTo(bx + dx - s, by + dy - s * 0.4);
      ctx.quadraticCurveTo(bx + dx - s * 0.3, by + dy - s * 0.6, bx + dx, by + dy);
      ctx.quadraticCurveTo(bx + dx + s * 0.3, by + dy - s * 0.6, bx + dx + s, by + dy - s * 0.4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** 5 种精致中式古建变体：0 紫禁城重檐大殿 / 1 三层飞檐宝塔 / 2 雄伟城楼宫门 / 3 江南马头墙民居 / 4 园林八角凉亭 */
function drawChineseBuilding(
  ctx: CanvasRenderingContext2D,
  variant: 0 | 1 | 2 | 3 | 4,
  x: number,
  baseY: number,
  isNight = false
) {
  ctx.save();
  ctx.translate(x, baseY);

  const roofCol = isNight ? '#121e36' : '#d99a26';
  const roofDark = isNight ? '#0c1529' : '#242c3b';
  const wallCol = isNight ? '#1b2945' : '#b8352a';
  const pillarCol = isNight ? '#142038' : '#8f241c';
  const winCol = '#f7d56b';

  // 辅助画弧形飞翘屋檐
  const drawEave = (w: number, y: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-w * 0.56, y);
    ctx.quadraticCurveTo(-w * 0.32, y - h * 0.35, -w * 0.24, y - h);
    ctx.lineTo(w * 0.24, y - h);
    ctx.quadraticCurveTo(w * 0.32, y - h * 0.35, w * 0.56, y);
    ctx.quadraticCurveTo(0, y - h * 0.12, -w * 0.56, y);
    ctx.closePath();
    ctx.fill();
  };

  if (variant === 0) {
    // 0: 紫禁城重檐歇山大殿（汉白玉台基 + 朱廊柱 + 双层飞檐 + 宫松）
    ctx.fillStyle = isNight ? '#24324f' : '#ede4d3';
    roundRectPath(ctx, -116, -20, 232, 20, 3); ctx.fill();
    ctx.fillStyle = isNight ? '#1c2842' : '#dfd4be';
    ctx.fillRect(-102, -32, 204, 12);
    // 殿身与朱红廊柱
    ctx.fillStyle = wallCol;
    ctx.fillRect(-84, -92, 168, 60);
    ctx.fillStyle = pillarCol;
    for (const px of [-74, -42, 42, 74]) ctx.fillRect(px - 3, -92, 6, 60);
    // 宫门与暖光窗
    ctx.fillStyle = winCol;
    roundRectPath(ctx, -16, -74, 32, 42, 3); ctx.fill();
    ctx.fillRect(-62, -74, 14, 22);
    ctx.fillRect(48, -74, 14, 22);
    // 下层飞檐 + 上层阁身 + 上层重檐
    drawEave(212, -88, 30, roofDark);
    ctx.fillStyle = wallCol;
    ctx.fillRect(-56, -124, 112, 24);
    drawEave(168, -118, 34, roofCol);
    // 脊饰
    ctx.fillStyle = '#f5cf58';
    ctx.fillRect(-44, -154, 88, 4);
  } else if (variant === 1) {
    // 1: 三层飞檐宝塔 / 阁楼（层层递减翘角 + 宝顶刹尖）
    ctx.fillStyle = isNight ? '#24324f' : '#e6dcc8';
    ctx.fillRect(-68, -14, 136, 14);
    // 一层
    ctx.fillStyle = wallCol;
    ctx.fillRect(-54, -60, 108, 46);
    ctx.fillStyle = winCol;
    roundRectPath(ctx, -12, -48, 24, 34, 3); ctx.fill();
    drawEave(148, -56, 24, roofDark);
    // 二层
    ctx.fillStyle = wallCol;
    ctx.fillRect(-42, -104, 84, 36);
    ctx.fillStyle = winCol;
    ctx.fillRect(-10, -94, 20, 18);
    drawEave(120, -100, 22, roofCol);
    // 三层
    ctx.fillStyle = wallCol;
    ctx.fillRect(-30, -142, 60, 30);
    ctx.fillStyle = winCol;
    ctx.fillRect(-7, -134, 14, 14);
    drawEave(94, -138, 24, roofDark);
    // 宝顶刹尖
    ctx.strokeStyle = '#f5cf58';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -162); ctx.lineTo(0, -184);
    ctx.stroke();
    ctx.fillStyle = '#f5cf58';
    ctx.beginPath();
    ctx.arc(0, -172, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 2) {
    // 2: 雄伟城楼宫门（城墙垛口 + 拱门洞 + 上层箭楼）
    ctx.fillStyle = isNight ? '#1d2b45' : '#8c4238';
    ctx.fillRect(-114, -70, 228, 70);
    // 垛口
    for (let dx = -110; dx <= 96; dx += 22) {
      ctx.fillRect(dx, -80, 14, 10);
    }
    // 拱形门洞
    ctx.fillStyle = isNight ? '#0d1526' : '#3a1c1a';
    ctx.beginPath();
    ctx.arc(0, -34, 24, Math.PI, 0);
    ctx.lineTo(24, 0);
    ctx.lineTo(-24, 0);
    ctx.closePath();
    ctx.fill();
    // 城上箭楼
    ctx.fillStyle = wallCol;
    ctx.fillRect(-70, -124, 140, 48);
    ctx.fillStyle = winCol;
    for (const wx of [-44, -12, 20]) ctx.fillRect(wx, -110, 16, 16);
    drawEave(184, -118, 32, roofCol);
  } else if (variant === 3) {
    // 3: 江南徽派马头墙民居（阶梯白墙 + 黛瓦 + 拱门）
    ctx.fillStyle = isNight ? '#cbd5de' : '#f7f1e3';
    ctx.fillRect(-88, -76, 86, 76);
    ctx.fillRect(-10, -56, 84, 56);
    // 阶梯状马头墙轮廓
    ctx.fillStyle = isNight ? '#152036' : '#263342';
    ctx.fillRect(-94, -84, 34, 8);
    ctx.fillRect(-62, -96, 36, 12);
    ctx.fillRect(-28, -84, 30, 8);
    ctx.fillRect(-14, -64, 92, 8);
    // 木格窗与小拱门
    ctx.fillStyle = isNight ? winCol : '#6e4c36';
    ctx.fillRect(-66, -54, 24, 22);
    ctx.beginPath();
    ctx.arc(32, -20, 14, Math.PI, 0);
    ctx.lineTo(46, 0); ctx.lineTo(18, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // 4: 园林八角水榭凉亭（轻盈红柱 + 飞翘攒尖亭顶 + 苍松）
    ctx.fillStyle = isNight ? '#24324f' : '#e6dcc8';
    ctx.fillRect(-66, -12, 132, 12);
    ctx.fillStyle = isNight ? '#9e3830' : '#c93b2b';
    for (const px of [-44, -16, 16, 44]) ctx.fillRect(px - 3, -84, 6, 72);
    ctx.fillRect(-48, -32, 96, 6);
    drawEave(138, -80, 34, roofDark);
    ctx.fillStyle = '#f5cf58';
    ctx.beginPath();
    ctx.arc(0, -118, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 殿旁点缀一株中式苍松剪影（增加生机与构图丰富度）
  ctx.fillStyle = isNight ? '#132b2d' : '#2c6654';
  ctx.fillRect(-132, -52, 6, 52);
  ctx.beginPath();
  ctx.ellipse(-129, -58, 28, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(-116, -72, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRisoScene(
  ctx: CanvasRenderingContext2D,
  plan: ResolvedRisoPlan,
  rarity: PersonCard['rarity'],
  t: number
) {
  const W = PORTRAIT_W;
  const H = PORTRAIT_H;
  const { pal, scene } = plan;
  const mixedSeed = Math.imul((plan.seed ^ 0x9e3779b1) >>> 0, 0x85ebca6b) >>> 0;
  const crng = mulberry32((mixedSeed ^ (mixedSeed >>> 13)) >>> 0);
  const moodIdx = Math.floor(crng() * 5);

  // 多套和谐文创氛围底色（打破同朝代/同场景单一色调）
  const outdoorMoods = [
    { top: pal.skyTop, bot: pal.skyBot },                                 // 0: 朝代经典原色
    { top: '#d6eaf0', bot: '#f5ead6' },                                   // 1: 晴昼天青
    { top: '#f7dcd2', bot: '#f5e8cc' },                                   // 2: 晨曦桃粉
    { top: '#f5e1be', bot: '#ebd0b0' },                                   // 3: 秋光暖杏
    { top: '#dce4eb', bot: '#e8dce8' }                                    // 4: 暮色紫霞/烟雨
  ];
  const indoorWallMoods = [
    { top: pal.skyTop, bot: pal.skyBot, desk: '#b86446', deskTop: '#d98464' }, // 0: 经典暖宣
    { top: '#e2eee8', bot: '#cde0d8', desk: '#6e5848', deskTop: '#947864' },   // 1: 天青瓷釉墙
    { top: '#f5e6e2', bot: '#ebd6d2', desk: '#8c5442', deskTop: '#b5745e' },   // 2: 浅藕荷粉墙
    { top: '#f7efd8', bot: '#eadbc0', desk: '#7d5638', deskTop: '#a87852' },   // 3: 鹅黄杏暖墙
    { top: '#e6e8ec', bot: '#d4dce3', desk: '#59585c', deskTop: '#7d7d82' }    // 4: 浅竹月灰墙
  ];
  const cradleWallMoods = [
    { top: '#faf0d7', bot: '#f2dfb8', floor: '#d9b186' }, // 暖鹅黄奶油
    { top: '#fae2e8', bot: '#f2cad5', floor: '#d99eab' }, // 樱花柔粉
    { top: '#d8edf2', bot: '#c2e1ea', floor: '#8cbac7' }, // 云朵天青
    { top: '#dcf0de', bot: '#c5e3c9', floor: '#94bf9a' }, // 嫩芽薄荷
    { top: '#e9e0f5', bot: '#d7c8eb', floor: '#b09cc9' }  // 浅藕荷紫
  ];
  const wallMood = indoorWallMoods[moodIdx];
  const cradleMood = cradleWallMoods[moodIdx];

  // 天空/墙面底色渐变
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  if (scene === 'palace_night') {
    skyGrad.addColorStop(0, '#172847');
    skyGrad.addColorStop(0.68, '#2b3863');
    skyGrad.addColorStop(1, '#473352');
  } else if (scene === 'modern_space') {
    skyGrad.addColorStop(0, '#13223d');
    skyGrad.addColorStop(0.7, '#1f3b66');
    skyGrad.addColorStop(1, '#2b4d78');
  } else if (scene === 'modern_stage') {
    skyGrad.addColorStop(0, '#291c38');
    skyGrad.addColorStop(0.65, '#4f2c52');
    skyGrad.addColorStop(1, '#8c3d59');
  } else if (scene === 'stage') {
    skyGrad.addColorStop(0, '#4a1b1b');
    skyGrad.addColorStop(1, '#852b24');
  } else if (scene === 'battle') {
    skyGrad.addColorStop(0, '#e8b382');
    skyGrad.addColorStop(0.65, '#d47c55');
    skyGrad.addColorStop(1, '#8a4236');
  } else if (scene === 'desert') {
    skyGrad.addColorStop(0, '#f5d5a4');
    skyGrad.addColorStop(0.65, '#ebbc82');
    skyGrad.addColorStop(1, '#d9945b');
  } else if (scene === 'sea') {
    skyGrad.addColorStop(0, '#cfe5e8');
    skyGrad.addColorStop(0.6, '#f2e8cf');
    skyGrad.addColorStop(1, '#79a8b8');
  } else if (scene === 'modern_rice') {
    skyGrad.addColorStop(0, '#bfe0e6');
    skyGrad.addColorStop(0.6, '#f7e5b2');
    skyGrad.addColorStop(1, '#e6b84c');
  } else if (scene === 'home_cradle') {
    skyGrad.addColorStop(0, cradleMood.top);
    skyGrad.addColorStop(1, cradleMood.bot);
  } else if (scene === 'study' || scene === 'republic_study') {
    skyGrad.addColorStop(0, wallMood.top);
    skyGrad.addColorStop(1, wallMood.bot);
  } else if (scene === 'jiangnan' || scene === 'tea_hill' || scene === 'palace_day' || scene === 'modern_city') {
    const om = outdoorMoods[moodIdx];
    skyGrad.addColorStop(0, om.top);
    skyGrad.addColorStop(1, om.bot);
  } else {
    skyGrad.addColorStop(0, pal.skyTop);
    skyGrad.addColorStop(1, pal.skyBot);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // 当人物在左侧时，水平翻转中景元素，形成自然的「左人右景」构图
  ctx.save();
  if (plan.layout === 'left') {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }

  // 分场景绘制中景与前景（全部无黑边文创色块 + 错版套印 + 网点）
  switch (scene) {
    case 'cave': {
      // 岩洞顶剪影与彩陶回纹
      ctx.fillStyle = '#261712';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, 150);
      ctx.quadraticCurveTo(640, 86, 460, 118);
      ctx.quadraticCurveTo(260, 72, 110, 168);
      ctx.lineTo(0, 240);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d95832';
      ctx.beginPath();
      ctx.arc(240, 196, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8f4628';
      ctx.beginPath();
      ctx.moveTo(60, 344);
      ctx.quadraticCurveTo(180, 232, 300, 288);
      ctx.quadraticCurveTo(390, 320, 460, 344);
      ctx.closePath();
      ctx.fill();
      // 岩地与篝火
      ctx.fillStyle = '#472a1d';
      ctx.fillRect(0, 342, W, 114);
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = '#f7a842';
      ctx.beginPath();
      ctx.arc(232, 316, 124, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const sway = Math.sin(t * 4) * 3;
      ctx.fillStyle = '#e65a2e';
      ctx.beginPath();
      ctx.moveTo(202, 350);
      ctx.quadraticCurveTo(208, 296, 232 + sway, 268);
      ctx.quadraticCurveTo(258, 298, 262, 350);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f7c844';
      ctx.beginPath();
      ctx.moveTo(214, 350);
      ctx.quadraticCurveTo(220, 314, 232 + sway * 0.6, 292);
      ctx.quadraticCurveTo(246, 316, 250, 350);
      ctx.closePath();
      ctx.fill();
      // 彩陶罐
      ctx.fillStyle = '#c76838';
      ctx.beginPath();
      ctx.ellipse(98, 330, 28, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(84, 294, 28, 12);
      break;
    }

    case 'bronze': {
      // 青铜回纹框与青铜鼎
      ctx.strokeStyle = 'rgba(41, 102, 88, 0.24)';
      ctx.lineWidth = 2;
      roundRectPath(ctx, 28, 34, 320, 260, 8);
      ctx.stroke();
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = '#e69a38';
      ctx.beginPath();
      ctx.arc(192, 212, 112, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // 青铜鼎
      ctx.strokeStyle = '#22574a';
      ctx.lineWidth = 9;
      roundRectPath(ctx, 114, 148, 22, 34, 9);
      ctx.stroke();
      roundRectPath(ctx, 248, 148, 22, 34, 9);
      ctx.stroke();
      ctx.fillStyle = '#2a6b5b';
      ctx.beginPath();
      ctx.moveTo(108, 178);
      ctx.lineTo(276, 178);
      ctx.lineTo(264, 268);
      ctx.quadraticCurveTo(192, 292, 120, 268);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1e4d42';
      roundRectPath(ctx, 126, 266, 18, 72, 4);
      ctx.fill();
      roundRectPath(ctx, 240, 266, 18, 72, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(217, 164, 60, 0.78)';
      ctx.fillRect(118, 198, 148, 18);
      ctx.fillStyle = '#f7c844';
      ctx.beginPath();
      ctx.ellipse(192, 176, 68, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a574c';
      ctx.fillRect(0, 346, W, 110);
      ctx.fillStyle = '#d9a43c';
      ctx.fillRect(0, 346, W, 10);
      break;
    }

    case 'palace_day': {
      // 淡青远山剪影，丰富天际层次
      ctx.fillStyle = 'rgba(130, 152, 146, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, 350);
      ctx.quadraticCurveTo(140, 236, 300, 286);
      ctx.quadraticCurveTo(460, 238, 660, 294);
      ctx.lineTo(W, 272);
      ctx.lineTo(W, 350);
      ctx.closePath();
      ctx.fill();
      // 小巧雅致红日置于高空留白处 + 祥云 + 归雁
      drawSkyDecor(ctx, {
        sunX: 342,
        sunY: 84,
        sunR: 25,
        sunColor: '#d93d2b',
        cloudColor: '#fffdf6',
        seed: plan.seed,
        t
      });
      // 按种子在重檐大殿 / 飞檐宝塔 / 雄伟城楼之间切换，告别单一三角形小房子
      const bVar = (Math.abs(plan.seed) % 3) as 0 | 1 | 2;
      drawChineseBuilding(ctx, bVar, 186, 348, false);
      // 汉白玉丹陛栏杆
      ctx.fillStyle = '#efe6d5';
      ctx.fillRect(0, 348, W, 108);
      ctx.fillStyle = '#c93b2b';
      ctx.fillRect(0, 348, W, 12);
      break;
    }

    case 'palace_night': {
      // 小巧温润满月置于开阔夜空 + 疏星 + 祥云
      drawSkyDecor(ctx, {
        sunX: 318,
        sunY: 86,
        sunR: 26,
        sunColor: '#faf0ca',
        cloudColor: '#f5cf58',
        isNight: true,
        seed: plan.seed,
        t
      });
      // 夜景精致古建剪影（重檐大殿 / 三层宝塔 / 城楼按种子切换）
      const bVar = (Math.abs(plan.seed) % 3) as 0 | 1 | 2;
      drawChineseBuilding(ctx, bVar, 178, 360, true);
      // 花灯
      const swing = Math.sin(t * 1.6) * 3;
      for (const [lx, ly, lr] of [[358, 122, 20], [766, 88, 16]]) {
        ctx.strokeStyle = '#f5cf58';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx + swing * 0.5, ly - lr);
        ctx.stroke();
        ctx.fillStyle = '#e04c38';
        ctx.beginPath();
        ctx.ellipse(lx + swing, ly, lr, lr * 1.25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(247, 168, 66, 0.72)';
        ctx.beginPath();
        ctx.ellipse(lx + swing, ly, lr * 0.5, lr * 1.25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5cf58';
        ctx.fillRect(lx + swing - 1.5, ly + lr * 1.2, 3, 24);
      }
      // 朱红栏杆
      ctx.fillStyle = '#a83226';
      ctx.fillRect(0, 360, W, 96);
      ctx.fillStyle = '#f5cf58';
      ctx.fillRect(0, 360, W, 11);
      break;
    }

    case 'desert': {
      drawSkyDecor(ctx, {
        sunX: 132,
        sunY: 86,
        sunR: 28,
        sunColor: '#d94632',
        cloudColor: '#fff4dc',
        seed: plan.seed,
        t
      });
      ctx.fillStyle = '#c77542';
      ctx.beginPath();
      ctx.moveTo(-20, 344);
      ctx.quadraticCurveTo(130, 198, 290, 266);
      ctx.quadraticCurveTo(460, 200, 660, 250);
      ctx.lineTo(860, 286);
      ctx.lineTo(860, 370);
      ctx.lineTo(-20, 370);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9e4f28';
      ctx.beginPath();
      ctx.moveTo(-20, 368);
      ctx.quadraticCurveTo(180, 258, 390, 304);
      ctx.quadraticCurveTo(640, 256, 860, 280);
      ctx.lineTo(860, 456);
      ctx.lineTo(-20, 456);
      ctx.closePath();
      ctx.fill();
      // 远方驼队剪影
      ctx.fillStyle = 'rgba(71, 35, 21, 0.72)';
      for (const ox of [112, 160]) {
        ctx.beginPath();
        ctx.arc(ox, 254, 9, Math.PI, 0);
        ctx.arc(ox + 13, 254, 8, Math.PI, 0);
        ctx.rect(ox - 8, 254, 28, 12);
        ctx.fill();
      }
      ctx.fillStyle = '#e8cba0';
      ctx.fillRect(0, 362, W, 94);
      ctx.fillStyle = '#32706b';
      ctx.fillRect(0, 362, W, 8);
      break;
    }

    case 'battle': {
      // 长河落日边关烽火（小巧落日 + 苍云归雁）
      drawSkyDecor(ctx, {
        sunX: 316,
        sunY: 92,
        sunR: 28,
        sunColor: '#d93829',
        cloudColor: '#f7d8b5',
        seed: plan.seed,
        t
      });
      ctx.fillStyle = '#5c2a24';
      ctx.beginPath();
      ctx.moveTo(0, 350);
      ctx.lineTo(130, 210);
      ctx.lineTo(270, 350);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3d1c19';
      ctx.beginPath();
      ctx.moveTo(150, 350);
      ctx.lineTo(310, 224);
      ctx.lineTo(470, 350);
      ctx.closePath();
      ctx.fill();
      // 边关战旗剪影
      ctx.strokeStyle = '#261514';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(86, 350);
      ctx.lineTo(86, 174);
      ctx.stroke();
      ctx.fillStyle = '#c93b2b';
      ctx.beginPath();
      ctx.moveTo(88, 178);
      ctx.lineTo(158, 196);
      ctx.lineTo(88, 224);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#361f1d';
      ctx.fillRect(0, 350, W, 106);
      ctx.fillStyle = '#e6b84c';
      ctx.fillRect(0, 350, W, 8);
      break;
    }

    case 'bamboo': {
      // 魏晋竹林疏影 + 青石古琴案
      ctx.strokeStyle = 'rgba(57, 117, 96, 0.72)';
      ctx.lineWidth = 7;
      for (const [x1, x2] of [[82, 72], [128, 140], [212, 204]]) {
        ctx.beginPath();
        ctx.moveTo(x1, 0);
        ctx.lineTo(x2, H);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(76, 140, 117, 0.84)';
      for (const [lx, ly, rot] of [[106, 92, -0.4], [164, 138, 0.38], [240, 186, -0.32], [64, 224, 0.44]]) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 34, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#d9dfd4';
      ctx.fillRect(0, 352, W, 104);
      ctx.fillStyle = '#397560';
      ctx.fillRect(0, 352, W, 8);
      // 古琴
      ctx.fillStyle = '#5c3622';
      ctx.beginPath();
      ctx.moveTo(82, 336);
      ctx.lineTo(292, 330);
      ctx.lineTo(300, 352);
      ctx.lineTo(82, 352);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f5d56c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(96, 338);
      ctx.lineTo(284, 335);
      ctx.moveTo(96, 344);
      ctx.lineTo(284, 342);
      ctx.stroke();
      break;
    }

    case 'jiangnan': {
      const jVar = Math.abs(plan.seed) % 3;
      drawSkyDecor(ctx, {
        sunX: 336,
        sunY: 82,
        sunR: 22,
        sunColor: jVar === 2 ? '#e88b5a' : '#f2c85b',
        cloudColor: '#fffdf6',
        seed: plan.seed,
        t
      });
      // 远山与湖面色调随天时氛围微调
      const jHillFar = moodIdx === 3 ? 'rgba(168, 134, 108, 0.65)' : moodIdx === 4 ? 'rgba(136, 132, 168, 0.62)' : 'rgba(122, 166, 155, 0.68)';
      const jHillNear = moodIdx === 3 ? '#7d523a' : moodIdx === 4 ? '#4d5775' : '#2c635c';
      const jLake = moodIdx === 2 ? '#c2cdd4' : moodIdx === 3 ? '#b5c2b4' : moodIdx === 4 ? '#a6b4cc' : '#a8c9c4';
      // 远山
      ctx.fillStyle = jHillFar;
      ctx.beginPath();
      ctx.moveTo(-20, 314);
      ctx.quadraticCurveTo(140, 148, 290, 220);
      ctx.quadraticCurveTo(460, 156, 640, 210);
      ctx.lineTo(860, 246);
      ctx.lineTo(860, 340);
      ctx.lineTo(-20, 340);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = jHillNear;
      ctx.beginPath();
      ctx.moveTo(-20, 340);
      ctx.quadraticCurveTo(180, 218, 380, 266);
      ctx.quadraticCurveTo(620, 220, 860, 242);
      ctx.lineTo(860, 356);
      ctx.lineTo(-20, 356);
      ctx.closePath();
      ctx.fill();
      // 3 种江南中景变体：0 徽派马头墙 / 1 园林凉亭 / 2 石拱桥与乌篷小舟
      if (jVar === 2) {
        // 江南石拱桥
        ctx.fillStyle = '#d9d0be';
        ctx.beginPath();
        ctx.moveTo(46, 320);
        ctx.quadraticCurveTo(188, 224, 330, 320);
        ctx.lineTo(276, 320);
        ctx.quadraticCurveTo(188, 264, 100, 320);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#8f8474';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(52, 314);
        ctx.quadraticCurveTo(188, 218, 324, 314);
        ctx.stroke();
      } else {
        drawChineseBuilding(ctx, jVar === 0 ? 3 : 4, 164, 318, false);
      }
      // 湖面
      ctx.fillStyle = jLake;
      ctx.fillRect(0, 318, W, 138);
      if (jVar === 2) {
        // 乌篷小舟
        ctx.fillStyle = '#262d36';
        ctx.beginPath();
        ctx.moveTo(116, 356); ctx.quadraticCurveTo(176, 376, 236, 356); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#6b472e';
        ctx.beginPath();
        ctx.arc(176, 356, 22, Math.PI, 0);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(247, 241, 227, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(60, 356);
      ctx.lineTo(190, 356);
      ctx.moveTo(120, 382);
      ctx.lineTo(270, 382);
      ctx.stroke();
      // 垂柳或烟雨细丝
      if ((plan.seed & 2) === 0) {
        ctx.strokeStyle = 'rgba(57, 115, 91, 0.8)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(36, 0);
        ctx.quadraticCurveTo(48, 110, 26, 226);
        ctx.moveTo(84, 0);
        ctx.quadraticCurveTo(96, 92, 74, 188);
        ctx.stroke();
      } else {
        // 江南烟雨斜丝
        ctx.strokeStyle = 'rgba(255, 253, 246, 0.45)';
        ctx.lineWidth = 1.6;
        for (const [rx, ry] of [[86, 46], [164, 72], [248, 54], [342, 92], [122, 164], [296, 178]]) {
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 14, ry + 42);
          ctx.stroke();
        }
      }
      break;
    }

    case 'sea': {
      // 宝船沧海（小巧红日置于高空 + 海鸥云层）
      drawSkyDecor(ctx, {
        sunX: 332,
        sunY: 86,
        sunR: 26,
        sunColor: '#d94230',
        cloudColor: '#fffdf6',
        seed: plan.seed,
        t
      });
      // 古代福船/宝船风帆剪影
      ctx.fillStyle = '#233b5e';
      ctx.beginPath();
      ctx.moveTo(76, 304);
      ctx.lineTo(276, 304);
      ctx.lineTo(252, 344);
      ctx.lineTo(100, 344);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5e4bd';
      ctx.beginPath();
      ctx.moveTo(148, 298);
      ctx.quadraticCurveTo(118, 228, 148, 166);
      ctx.lineTo(222, 184);
      ctx.quadraticCurveTo(202, 240, 222, 298);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9e703c';
      ctx.lineWidth = 2.5;
      for (const y of [204, 234, 264]) {
        ctx.beginPath();
        ctx.moveTo(136, y);
        ctx.lineTo(214, y);
        ctx.stroke();
      }
      // 浪涛前景
      ctx.fillStyle = '#1e497a';
      ctx.fillRect(0, 336, W, 120);
      ctx.fillStyle = '#326da6';
      ctx.beginPath();
      ctx.moveTo(0, 344);
      for (let x = 0; x <= W; x += 84) {
        ctx.quadraticCurveTo(x + 42, 322, x + 84, 344);
      }
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'tea_hill': {
      drawSkyDecor(ctx, {
        sunX: 326,
        sunY: 82,
        sunR: 24,
        sunColor: '#f4cf58',
        cloudColor: '#fffdf6',
        seed: plan.seed,
        t
      });
      ctx.fillStyle = '#82b39c';
      ctx.beginPath();
      ctx.moveTo(-20, 280);
      ctx.quadraticCurveTo(150, 156, 340, 226);
      ctx.quadraticCurveTo(560, 170, 860, 220);
      ctx.lineTo(860, 360);
      ctx.lineTo(-20, 360);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#47876c';
      ctx.beginPath();
      ctx.moveTo(-20, 326);
      ctx.quadraticCurveTo(200, 222, 440, 278);
      ctx.quadraticCurveTo(660, 232, 860, 250);
      ctx.lineTo(860, 390);
      ctx.lineTo(-20, 390);
      ctx.closePath();
      ctx.fill();
      // 山腰水榭小亭或徽派茶舍
      drawChineseBuilding(ctx, (plan.seed & 1) === 0 ? 4 : 3, 158, 284, false);
      ctx.fillStyle = '#326b54';
      ctx.fillRect(0, 352, W, 104);
      ctx.fillStyle = '#9bc982';
      ctx.fillRect(0, 352, W, 10);
      break;
    }

    case 'clinic': {
      // 中药铺百子药柜
      ctx.fillStyle = '#6b452b';
      roundRectPath(ctx, 40, 44, 318, 296, 8);
      ctx.fill();
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const rx = 54 + col * 76;
          const ry = 60 + row * 56;
          ctx.fillStyle = '#8c5c3a';
          roundRectPath(ctx, rx, ry, 64, 46, 3);
          ctx.fill();
          ctx.fillStyle = '#f5e6c8';
          ctx.fillRect(rx + 23, ry + 8, 18, 10);
          ctx.fillStyle = '#e6b84c';
          ctx.beginPath();
          ctx.arc(rx + 32, ry + 32, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#4f3321';
      ctx.fillRect(0, 346, W, 110);
      ctx.fillStyle = '#7d5234';
      ctx.fillRect(0, 346, W, 10);
      // 捣药钵
      ctx.fillStyle = '#2d6e5e';
      ctx.beginPath();
      ctx.moveTo(96, 320);
      ctx.lineTo(144, 320);
      ctx.lineTo(138, 346);
      ctx.lineTo(102, 346);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d9a452';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(126, 298);
      ctx.lineTo(116, 326);
      ctx.stroke();
      break;
    }

    case 'stage': {
      // 梨园戏台朱红帷幕 + 金色灯笼
      ctx.fillStyle = '#c9322c';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(180, 0);
      ctx.quadraticCurveTo(140, 180, 42, 346);
      ctx.lineTo(0, 346);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5cf58';
      ctx.beginPath();
      ctx.arc(240, 140, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8221e';
      ctx.fillRect(0, 346, W, 110);
      ctx.fillStyle = '#f5cf58';
      ctx.fillRect(0, 346, W, 12);
      break;
    }

    case 'republic_study': {
      // 3 种民国室内变体：0 绿罩台灯洋窗 / 1 拱形彩绘玻璃窗与留声机 / 2 民国木书架与复古挂钟
      const rVar = Math.abs(plan.seed) % 3;
      if (rVar === 1) {
        // 拱形洋楼花窗 + 留声机
        ctx.fillStyle = '#3d6366';
        ctx.beginPath();
        ctx.arc(178, 140, 108, Math.PI, 0);
        ctx.lineTo(286, 290); ctx.lineTo(70, 290); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f2e0ba';
        ctx.beginPath();
        ctx.arc(178, 140, 96, Math.PI, 0);
        ctx.lineTo(274, 280); ctx.lineTo(82, 280); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(207, 78, 61, 0.28)';
        ctx.beginPath();
        ctx.arc(178, 140, 96, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#3d6366';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(178, 44); ctx.lineTo(178, 280);
        ctx.moveTo(82, 140); ctx.lineTo(274, 140);
        ctx.stroke();
        // 复古留声机大喇叭
        ctx.fillStyle = '#6b3e24';
        roundRectPath(ctx, 250, 304, 72, 42, 4); ctx.fill();
        ctx.fillStyle = '#d9a43c';
        ctx.beginPath();
        ctx.moveTo(286, 304); ctx.lineTo(314, 248); ctx.lineTo(342, 276); ctx.lineTo(294, 304);
        ctx.closePath();
        ctx.fill();
      } else if (rVar === 2) {
        // 民国大书架墙 + 圆挂钟
        ctx.fillStyle = '#6b452b';
        roundRectPath(ctx, 36, 48, 210, 298, 6); ctx.fill();
        for (const sy of [108, 174, 240, 306]) {
          ctx.fillStyle = '#472a18';
          ctx.fillRect(46, sy, 190, 8);
          const cols = ['#285c99', '#c94632', '#2d6e5e', '#d9a43c', '#5c4d6b'];
          for (let i = 0; i < 7; i++) {
            ctx.fillStyle = cols[(i + sy) % cols.length];
            ctx.fillRect(54 + i * 24, sy - 42 + (i % 3) * 5, 18, 42 - (i % 3) * 5);
          }
        }
        // 复古挂钟
        ctx.fillStyle = '#5c3622';
        ctx.beginPath();
        ctx.arc(312, 124, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fffdf6';
        ctx.beginPath();
        ctx.arc(312, 124, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1d1917';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(312, 124); ctx.lineTo(312, 102);
        ctx.moveTo(312, 124); ctx.lineTo(330, 128);
        ctx.stroke();
      } else {
        // 复古绿罩台灯 + 洋式方窗
        ctx.fillStyle = '#3d6366';
        roundRectPath(ctx, 48, 42, 290, 248, 12);
        ctx.fill();
        ctx.fillStyle = '#e8dec5';
        roundRectPath(ctx, 58, 52, 270, 228, 8);
        ctx.fill();
        ctx.fillStyle = '#6b948f';
        ctx.fillRect(58, 168, 270, 112);
        ctx.fillStyle = '#3d6366';
        ctx.fillRect(190, 52, 5, 228);
        ctx.fillRect(58, 164, 270, 5);
        ctx.fillStyle = '#2d6e5e';
        ctx.beginPath();
        ctx.moveTo(270, 260); ctx.lineTo(334, 260); ctx.lineTo(320, 232); ctx.lineTo(284, 232);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#d9a43c';
        ctx.fillRect(298, 260, 8, 86);
      }
      ctx.fillStyle = '#7d4536';
      ctx.fillRect(0, 346, W, 110);
      ctx.fillStyle = '#c98854';
      ctx.fillRect(0, 346, W, 10);
      break;
    }

    case 'modern_space': {
      // 科学星辰轨道 + 柔和行星与公式线
      ctx.strokeStyle = 'rgba(245, 207, 88, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(216, 186, 136, 48, -0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(107, 229, 217, 0.28)';
      ctx.beginPath();
      ctx.ellipse(216, 186, 136, 48, 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f5cf58';
      ctx.beginPath();
      ctx.arc(216, 186, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b4a';
      ctx.beginPath();
      ctx.arc(328, 146, 10, 0, Math.PI * 2);
      ctx.fill();
      for (const [sx, sy] of [[72, 84], [148, 66], [344, 88], [88, 264], [362, 274]]) {
        drawSparkle(ctx, sx, sy, 5, '#fff6cc', 0.72);
      }
      ctx.fillStyle = '#1b3154';
      ctx.fillRect(0, 348, W, 108);
      ctx.fillStyle = '#6be5d9';
      ctx.fillRect(0, 348, W, 8);
      break;
    }

    case 'modern_rice': {
      // 金色杂交稻浪 + 小巧暖阳与祥云归雁
      drawSkyDecor(ctx, {
        sunX: 326,
        sunY: 84,
        sunR: 25,
        sunColor: '#f26838',
        cloudColor: '#fffdf6',
        seed: plan.seed,
        t
      });
      ctx.fillStyle = '#639e7a';
      ctx.beginPath();
      ctx.moveTo(0, 290);
      ctx.quadraticCurveTo(180, 198, 380, 250);
      ctx.quadraticCurveTo(600, 200, W, 260);
      ctx.lineTo(W, 350);
      ctx.lineTo(0, 350);
      ctx.closePath();
      ctx.fill();
      // 金色麦浪/稻海
      ctx.fillStyle = '#e6b238';
      ctx.fillRect(0, 300, W, 156);
      ctx.fillStyle = '#c98e1e';
      ctx.fillRect(0, 356, W, 100);
      ctx.strokeStyle = '#fff2b8';
      ctx.lineWidth = 2;
      for (let x = 24; x < 380; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 360);
        ctx.quadraticCurveTo(x + 10, 326, x + 22, 314);
        ctx.stroke();
      }
      break;
    }

    case 'modern_city': {
      // 4 种现代生活环境变体：0 晚霞地标塔天际线 / 1 咖啡馆落地窗与绿植 / 2 江畔斜拉大桥绿道 / 3 烟火夜市暖灯街角
      const mVar = Math.abs(plan.seed) % 4;
      if (mVar === 1) {
        // 1: 现代暖光咖啡馆/书店窗边
        ctx.fillStyle = '#f5ede0';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#cde3e8';
        roundRectPath(ctx, 42, 34, 308, 264, 12);
        ctx.fill();
        ctx.fillStyle = '#f7c878';
        ctx.beginPath();
        ctx.arc(286, 86, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6e8cb5';
        ctx.fillRect(64, 178, 48, 120);
        ctx.fillRect(128, 146, 56, 152);
        ctx.fillRect(202, 192, 66, 106);
        ctx.strokeStyle = '#3a4559';
        ctx.lineWidth = 6;
        roundRectPath(ctx, 42, 34, 308, 264, 12);
        ctx.stroke();
        // 暖色吊灯
        ctx.strokeStyle = '#2c3340';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(212, 0); ctx.lineTo(212, 66);
        ctx.stroke();
        ctx.fillStyle = '#f5b84c';
        ctx.beginPath();
        ctx.arc(212, 80, 22, Math.PI, 0);
        ctx.fill();
        // 绿植龟背竹剪影 + 冰美式
        ctx.fillStyle = '#c97852';
        roundRectPath(ctx, 56, 294, 44, 54, 6); ctx.fill();
        ctx.fillStyle = '#2d7a5e';
        ctx.beginPath();
        ctx.ellipse(62, 268, 22, 14, -0.4, 0, Math.PI * 2);
        ctx.ellipse(94, 262, 24, 14, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d9b896';
        ctx.fillRect(0, 348, W, 108);
        ctx.fillStyle = '#8f623d';
        ctx.fillRect(0, 348, W, 9);
        // 冰美式
        ctx.fillStyle = '#6b422b';
        ctx.beginPath();
        ctx.moveTo(156, 308); ctx.lineTo(186, 308); ctx.lineTo(181, 348); ctx.lineTo(161, 348);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ff6b4a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(174, 290); ctx.lineTo(170, 308);
        ctx.stroke();
      } else if (mVar === 2) {
        // 2: 城市江畔斜拉大桥 + 公园绿道
        drawSkyDecor(ctx, {
          sunX: 318,
          sunY: 84,
          sunR: 24,
          sunColor: '#ff8a5c',
          cloudColor: '#fffdf6',
          seed: plan.seed,
          t
        });
        // 斜拉桥双塔与拉索
        ctx.fillStyle = '#e8eef5';
        ctx.fillRect(108, 122, 12, 186);
        ctx.fillRect(272, 144, 10, 164);
        ctx.strokeStyle = 'rgba(255, 253, 246, 0.72)';
        ctx.lineWidth = 1.6;
        for (const tx of [48, 72, 92, 134, 162, 192]) {
          ctx.beginPath();
          ctx.moveTo(114, 134); ctx.lineTo(tx, 272);
          ctx.stroke();
        }
        ctx.fillStyle = '#324873';
        ctx.fillRect(0, 270, W, 12);
        // 江面与绿道护栏
        ctx.fillStyle = '#5c8cb8';
        ctx.fillRect(0, 282, W, 72);
        ctx.fillStyle = '#478c6c';
        ctx.fillRect(0, 348, W, 108);
        ctx.fillStyle = '#f5efe2';
        ctx.fillRect(0, 348, W, 10);
      } else if (mVar === 3) {
        // 3: 烟火夜市暖灯街角
        ctx.fillStyle = '#1e2b4d';
        ctx.fillRect(0, 0, W, H);
        drawSkyDecor(ctx, {
          sunX: 332,
          sunY: 78,
          sunR: 20,
          sunColor: '#faf0ca',
          cloudColor: '#6be5d9',
          isNight: true,
          seed: plan.seed,
          t
        });
        // 暖色街边小店与霓虹灯牌
        ctx.fillStyle = '#2b3b66';
        ctx.fillRect(36, 178, 136, 170);
        ctx.fillRect(184, 206, 148, 142);
        ctx.fillStyle = '#ff6b4a';
        roundRectPath(ctx, 56, 194, 96, 30, 6); ctx.fill();
        ctx.fillStyle = '#6be5d9';
        roundRectPath(ctx, 204, 222, 108, 28, 6); ctx.fill();
        ctx.fillStyle = '#ffe28a';
        ctx.fillRect(58, 258, 92, 90);
        ctx.fillRect(208, 274, 98, 74);
        // 暖黄路灯
        ctx.strokeStyle = '#141c33';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(356, 348); ctx.lineTo(356, 152); ctx.lineTo(334, 152);
        ctx.stroke();
        ctx.fillStyle = '#ffe89c';
        ctx.beginPath();
        ctx.arc(332, 160, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2e3852';
        ctx.fillRect(0, 348, W, 108);
        ctx.fillStyle = '#f5cf58';
        ctx.fillRect(0, 348, W, 8);
      } else {
        // 0: 晚霞高楼 + 电视塔地标
        drawSkyDecor(ctx, {
          sunX: 332,
          sunY: 88,
          sunR: 26,
          sunColor: '#ff6b4a',
          cloudColor: '#fff5e0',
          seed: plan.seed,
          t
        });
        // 电视塔地标剪影
        ctx.fillStyle = '#2e4680';
        ctx.fillRect(226, 98, 6, 250);
        ctx.beginPath();
        ctx.arc(229, 174, 16, 0, Math.PI * 2);
        ctx.arc(229, 246, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#223666';
        for (const [bx, by, bw, bh] of [[24, 188, 66, 160], [104, 146, 58, 202], [282, 168, 64, 180]]) {
          ctx.fillRect(bx, by, bw, bh);
        }
        ctx.fillStyle = '#ffe28a';
        for (const [wx, wy] of [[38, 206], [62, 206], [38, 232], [118, 168], [136, 196], [298, 188]]) {
          ctx.fillRect(wx, wy, 12, 12);
        }
        ctx.fillStyle = '#f5efe2';
        ctx.fillRect(0, 348, W, 108);
        ctx.fillStyle = '#223666';
        ctx.fillRect(0, 348, W, 10);
      }
      break;
    }

    case 'modern_stage': {
      // 舞台星光聚光灯
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#ff85b3';
      ctx.beginPath();
      ctx.moveTo(160, 0);
      ctx.lineTo(310, 0);
      ctx.lineTo(440, 456);
      ctx.lineTo(20, 456);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#f5cf58';
      ctx.beginPath();
      ctx.arc(216, 172, 72, 0, Math.PI * 2);
      ctx.fill();
      for (const [sx, sy] of [[84, 96], [336, 118], [118, 276], [358, 266]]) {
        drawSparkle(ctx, sx, sy, 8, '#fff5cc', 0.82);
      }
      ctx.fillStyle = '#231730';
      ctx.fillRect(0, 354, W, 102);
      ctx.fillStyle = '#ff85b3';
      ctx.fillRect(0, 354, W, 10);
      break;
    }

    case 'home_cradle': {
      // 3 种温馨婴儿房变体（使用 mulberry32 保证均匀分布）
      const imix = Math.imul((plan.seed ^ 0x3c6ef372) >>> 0, 0x85ebca6b) >>> 0;
      const irng = mulberry32((imix ^ (imix >>> 13)) >>> 0);
      const iVar = Math.floor(irng() * 3);
      if (iVar === 1) {
        // 月洞圆窗 + 轻纱窗帘 + 星星月亮床铃
        ctx.fillStyle = '#cfe4eb';
        ctx.beginPath(); ctx.arc(186, 152, 108, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff3b8';
        ctx.beginPath(); ctx.arc(146, 114, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(130, 174, 166, 0.55)';
        ctx.beginPath(); ctx.arc(186, 250, 96, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#b8845c';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(186, 152, 108, 0, Math.PI * 2); ctx.stroke();
        // 星星月亮床铃
        ctx.strokeStyle = '#c98854';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(270, 0); ctx.lineTo(270, 56);
        ctx.moveTo(226, 56); ctx.lineTo(314, 56);
        ctx.moveTo(236, 56); ctx.lineTo(236, 98);
        ctx.moveTo(270, 56); ctx.lineTo(270, 114);
        ctx.moveTo(304, 56); ctx.lineTo(304, 92);
        ctx.stroke();
        drawSparkle(ctx, 236, 102, 10, '#f4cf58', 0.95);
        drawSparkle(ctx, 304, 96, 9, '#ff9ab8', 0.95);
        ctx.fillStyle = '#f4cf58';
        ctx.beginPath(); ctx.arc(270, 122, 10, 0, Math.PI * 2); ctx.fill();
      } else if (iVar === 2) {
        // 温馨屏风 + 暖黄床头灯 + 小陶碗
        ctx.fillStyle = '#f2e0c4';
        roundRectPath(ctx, 48, 52, 236, 276, 8); ctx.fill();
        ctx.strokeStyle = '#c7966b';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(126, 52); ctx.lineTo(126, 328); ctx.moveTo(206, 52); ctx.lineTo(206, 328); ctx.stroke();
        // 屏风上柔和圆月与桃花点
        ctx.fillStyle = '#f7d586';
        ctx.beginPath(); ctx.arc(166, 134, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e87a7a';
        for (const [px, py] of [[86, 118], [98, 136], [242, 168], [254, 152]]) {
          ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
        }
        // 暖黄小灯笼
        ctx.fillStyle = '#f5c258';
        ctx.beginPath(); ctx.arc(326, 104, 24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#b8845c'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(326, 0); ctx.lineTo(326, 80); ctx.stroke();
      } else {
        // 方格暖窗 + 悬挂红拨浪鼓
        ctx.fillStyle = '#d9ece8';
        roundRectPath(ctx, 64, 42, 246, 224, 14);
        ctx.fill();
        ctx.fillStyle = '#f7d678';
        ctx.beginPath();
        ctx.arc(136, 112, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(139, 184, 168, 0.65)';
        ctx.beginPath();
        ctx.moveTo(64, 266);
        ctx.quadraticCurveTo(140, 202, 220, 232);
        ctx.lineTo(310, 218);
        ctx.lineTo(310, 266);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b8845c';
        ctx.fillRect(184, 42, 5, 224);
        ctx.fillRect(64, 152, 246, 5);
        ctx.strokeStyle = '#b8845c';
        ctx.lineWidth = 7;
        roundRectPath(ctx, 64, 42, 246, 224, 14);
        ctx.stroke();
        ctx.strokeStyle = '#d94e42';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(256, 42);
        ctx.lineTo(256, 112);
        ctx.stroke();
        ctx.fillStyle = '#f4cf58';
        ctx.beginPath();
        ctx.arc(256, 126, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = cradleMood.floor;
      ctx.fillRect(0, 326, W, 130);
      ctx.fillStyle = '#fff6ea';
      ctx.fillRect(0, 326, W, 14);
      break;
    }

    case 'study':
    default: {
      // 4 种中式室内空间（0 方格窗 / 1 月洞圆窗 / 2 六角海棠窗 / 3 落地山水屏风+立轴）× 4 种四季窗景 × 4 种案头雅物
      const winType = Math.abs(plan.seed) % 4;
      const season = Math.abs(plan.seed >>> 3) % 4; // 0 春红梅 / 1 夏翠竹 / 2 秋丹枫 / 3 冬雪松
      const deskSet = Math.abs(plan.seed >>> 6) % 4;

      const sPal =
        season === 1
          ? { sky1: '#cde8e2', sky2: '#89c2b8', sun: '#f4cf58', mt1: '#569c84', mt2: '#296352' }
          : season === 2
            ? { sky1: '#f5d9a8', sky2: '#e69a5c', sun: '#d94230', mt1: '#c96838', mt2: '#8f3a24' }
            : season === 3
              ? { sky1: '#cfe0ee', sky2: '#9ab6cf', sun: '#f7e5b5', mt1: '#edf3f7', mt2: '#5a7894' }
              : { sky1: '#1e497a', sky2: '#f2c45a', sun: '#de4533', mt1: '#f7f0e2', mt2: '#236658' };

      if (winType === 3) {
        // 变体 3：无窗雅室（中式折扇山水屏风 + 宣纸立轴挂画）
        ctx.fillStyle = '#e8d8b7';
        roundRectPath(ctx, 44, 48, 224, 298, 6); ctx.fill();
        ctx.strokeStyle = '#7d5234';
        ctx.lineWidth = 6;
        ctx.stroke();
        // 屏风三折分割线
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(118, 48); ctx.lineTo(118, 346);
        ctx.moveTo(194, 48); ctx.lineTo(194, 346);
        ctx.stroke();
        // 屏风内山水意境
        ctx.fillStyle = sPal.mt1;
        ctx.beginPath();
        ctx.moveTo(50, 290); ctx.quadraticCurveTo(120, 178, 188, 232); ctx.lineTo(262, 206); ctx.lineTo(262, 340); ctx.lineTo(50, 340);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = sPal.mt2;
        ctx.beginPath();
        ctx.moveTo(50, 316); ctx.quadraticCurveTo(156, 238, 262, 276); ctx.lineTo(262, 340); ctx.lineTo(50, 340);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = sPal.sun;
        ctx.beginPath();
        ctx.arc(224, 118, 16, 0, Math.PI * 2);
        ctx.fill();
        // 旁侧立轴挂画
        ctx.fillStyle = '#f7f0e2';
        ctx.fillRect(292, 64, 72, 168);
        ctx.fillStyle = '#7d5234';
        ctx.fillRect(286, 60, 84, 7);
        ctx.fillRect(286, 230, 84, 7);
        ctx.fillStyle = sPal.mt2;
        ctx.beginPath();
        ctx.moveTo(298, 206); ctx.quadraticCurveTo(328, 152, 358, 186); ctx.lineTo(358, 218); ctx.lineTo(298, 218);
        ctx.closePath();
        ctx.fill();
      } else {
        // 窗框路径：0 方格窗 / 1 月洞圆窗 / 2 六角花窗
        const defineWinPath = () => {
          if (winType === 1) {
            ctx.beginPath();
            ctx.arc(202, 164, 118, 0, Math.PI * 2);
          } else if (winType === 2) {
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const a = (i * Math.PI) / 3 - Math.PI / 6;
              const px = 202 + Math.cos(a) * 124;
              const py = 164 + Math.sin(a) * 116;
              i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            }
            ctx.closePath();
          } else {
            roundRectPath(ctx, 44, 36, 316, 258, 14);
          }
        };

        ctx.save();
        defineWinPath();
        ctx.clip();
        ctx.fillStyle = sPal.sky1;
        ctx.fillRect(40, 30, 330, 270);
        if (season === 0) {
          ctx.fillStyle = sPal.sky2;
          ctx.fillRect(40, 30, 148, 270);
        }
        // 小巧窗外太阳
        ctx.fillStyle = sPal.sun;
        ctx.beginPath();
        ctx.arc(266, 98, 19, 0, Math.PI * 2);
        ctx.fill();
        // 窗外四季远山
        ctx.fillStyle = sPal.mt1;
        ctx.beginPath();
        ctx.moveTo(24, 296); ctx.lineTo(134, 152); ctx.lineTo(242, 296);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = sPal.mt2;
        ctx.beginPath();
        ctx.moveTo(148, 296); ctx.lineTo(266, 162); ctx.lineTo(386, 296);
        ctx.closePath();
        ctx.fill();
        // 窗棂格线
        ctx.fillStyle = 'rgba(247, 240, 226, 0.88)';
        ctx.fillRect(200, 36, 4, 258);
        ctx.fillRect(44, 162, 316, 4);
        ctx.restore();

        // 外框木边
        ctx.strokeStyle = '#7d5234';
        ctx.lineWidth = 6;
        defineWinPath();
        ctx.stroke();

        // 破框四季植物（春红梅 / 夏翠竹 / 秋丹枫 / 冬落雪）
        if (season === 0) {
          ctx.strokeStyle = '#472b1e';
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(36, 214); ctx.quadraticCurveTo(186, 152, 372, 136);
          ctx.stroke();
          ctx.fillStyle = '#de4533';
          for (const [mx, my, mr] of [[152, 170, 6], [344, 136, 7], [370, 138, 5]]) {
            ctx.beginPath();
            ctx.arc(mx, my, mr, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (season === 1) {
          ctx.strokeStyle = '#2d755a';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(116, 296); ctx.quadraticCurveTo(126, 180, 108, 62);
          ctx.stroke();
          ctx.fillStyle = '#3b8c6e';
          for (const [lx, ly, rot] of [[92, 130, -0.4], [136, 118, 0.35], [142, 164, 0.45]]) {
            ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
            ctx.beginPath(); ctx.ellipse(0, 0, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        } else if (season === 2) {
          ctx.strokeStyle = '#5c3622';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(364, 94); ctx.quadraticCurveTo(286, 136, 232, 168);
          ctx.stroke();
          ctx.fillStyle = '#d9532f';
          for (const [fx, fy] of [[342, 108], [304, 132], [268, 154], [244, 172], [326, 158]]) {
            ctx.beginPath(); ctx.arc(fx, fy, 8, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          // 冬日细雪点点
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          for (const [sx, sy, sr] of [[104, 96, 3.5], [164, 138, 2.8], [238, 112, 3.2], [286, 194, 3], [132, 224, 2.6]]) {
            ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // 书案（色调与墙面氛围和谐匹配）
      ctx.fillStyle = wallMood.desk;
      ctx.fillRect(0, 346, W, 110);
      ctx.fillStyle = wallMood.deskTop;
      ctx.fillRect(0, 346, W, 11);

      // 4 种案头雅物
      if (deskSet === 1) {
        // 紫砂茶壶 + 青瓷茶杯 + 袅袅茶烟
        ctx.fillStyle = '#8f462c';
        ctx.beginPath(); ctx.ellipse(116, 330, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(104, 308, 24, 6);
        ctx.fillStyle = '#5aa69a';
        roundRectPath(ctx, 164, 326, 22, 20, 4); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 253, 246, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(175, 320); ctx.quadraticCurveTo(168, 304, 178, 290);
        ctx.stroke();
      } else if (deskSet === 2) {
        // 宣纸画卷 + 墨砚镇纸
        ctx.fillStyle = '#f7f0e2';
        roundRectPath(ctx, 62, 326, 132, 18, 4); ctx.fill();
        ctx.fillStyle = '#7d4f2e';
        ctx.fillRect(58, 324, 10, 22);
        ctx.fillStyle = '#2c3038';
        ctx.beginPath(); ctx.ellipse(226, 338, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
      } else if (deskSet === 3) {
        // 博古香炉 + 幽兰盆景
        ctx.fillStyle = '#2d6e5e';
        ctx.beginPath(); ctx.ellipse(106, 332, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8f5532';
        roundRectPath(ctx, 168, 320, 44, 26, 4); ctx.fill();
        ctx.strokeStyle = '#3b8566';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(190, 320); ctx.quadraticCurveTo(166, 286, 152, 282);
        ctx.moveTo(190, 320); ctx.quadraticCurveTo(212, 282, 232, 286);
        ctx.stroke();
      } else {
        // 线装书摞 + 青瓷笔筒
        ctx.fillStyle = '#1e497a';
        roundRectPath(ctx, 64, 326, 114, 22, 3); ctx.fill();
        ctx.fillStyle = '#f7f0e2';
        roundRectPath(ctx, 72, 314, 100, 13, 3); ctx.fill();
        ctx.fillStyle = '#2b7365';
        roundRectPath(ctx, 196, 318, 26, 30, 5); ctx.fill();
      }
      break;
    }
  }

  ctx.restore();

  // 主角光轮动态跟随人物位置与景别，色相柔和多变
  const haloPalette = [
    { halo: pal.halo, dot: pal.accent },
    { halo: '#fae2a8', dot: '#d98a38' },
    { halo: '#f7ced6', dot: '#d96478' },
    { halo: '#c7e5eb', dot: '#4d82b0' },
    { halo: '#cbe6d8', dot: '#3b8566' },
    { halo: '#dfd1eb', dot: '#8a68a8' }
  ];
  const hp = haloPalette[Math.floor(crng() * haloPalette.length)];
  const haloY = plan.shot === 'wide' ? 216 : plan.shot === 'closeup' ? 248 : 236;
  const haloR = plan.shot === 'wide' ? 142 : plan.shot === 'closeup' ? 176 : 160;
  drawRisoHalo(ctx, plan.charX, haloY, haloR, hp.halo, hp.dot, rarity, t);

  // 角落单字朱文篆印（自动放在人物对侧，且避开右下角聊天按钮）
  const sealX = plan.layout === 'left' ? W - 114 : 32;
  drawSeal(ctx, sealX, 392, plan.sealChar);
}

/* ============================================================================
 * 二、文创版近景半身主角绘制（全 5 年龄段 + 24 头饰 + 26 道具）
 * ============================================================================ */

function getSkinColors(tone: RisoFaceTone): { base: string; shade: string } {
  switch (tone) {
    case 'guanyu_red':
      return { base: '#d96452', shade: '#b54638' };
    case 'baozheng_dark':
      return { base: '#5e4b45', shade: '#453530' };
    case 'sunburned':
      return { base: '#ebb98c', shade: '#cf9869' };
    case 'fair':
      return { base: '#fee6d2', shade: '#f0c8a8' };
    default:
      return { base: '#fde3c8', shade: '#efc199' };
  }
}

function drawRisoCharacter(
  ctx: CanvasRenderingContext2D,
  plan: ResolvedRisoPlan,
  t: number
) {
  const breathe = Math.sin(t * 2.2) * 2;
  const blink = (t % 4.6) > 4.46;

  // 千婴千面摇篮特写：使用 mulberry32 保证 4 帽子 × 4 表情 × 3 小床 均匀分散
  if (plan.isInfant) {
    const imix = Math.imul((plan.seed ^ 0x51a7b3c1) >>> 0, 0x85ebca6b) >>> 0;
    const irng = mulberry32((imix ^ (imix >>> 13)) >>> 0);
    const hatKind = Math.floor(irng() * 4);  // 0 虎头帽 / 1 大红福字瓜皮帽 / 2 冲天小揪揪 / 3 粉萌小兔耳帽
    const faceKind = Math.floor(irng() * 4); // 0 弯眼甜笑 / 1 好奇圆眼 / 2 安详熟睡zZ / 3 鼓腮吐小泡
    const bedKind = Math.floor(irng() * 3);  // 0 竹编摇篮 / 1 柔软云朵大抱枕+长命锁 / 2 木制小摇床

    ctx.save();
    ctx.translate(plan.charX, plan.charY + breathe * 0.6);

    // 3 种小床底座
    if (bedKind === 1) {
      // 柔软暖白大抱枕/被窝
      ctx.fillStyle = '#fff5e4';
      ctx.beginPath();
      ctx.ellipse(-52, 8, 66, 36, 0, 0, Math.PI * 2);
      ctx.ellipse(52, 8, 66, 36, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 18, 92, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (bedKind === 2) {
      // 圆润木制小摇床
      ctx.fillStyle = '#8c5a36';
      roundRectPath(ctx, -112, -16, 224, 54, 16);
      ctx.fill();
      ctx.fillStyle = '#f5e6cc';
      roundRectPath(ctx, -98, -8, 196, 32, 10);
      ctx.fill();
    } else {
      // 竹编摇篮
      ctx.fillStyle = '#c98e54';
      ctx.beginPath();
      ctx.moveTo(-118, -24); ctx.quadraticCurveTo(0, 42, 118, -24);
      ctx.lineTo(104, 42); ctx.lineTo(-104, 42); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9e6632';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-114, -24); ctx.quadraticCurveTo(0, 28, 114, -24); ctx.stroke();
    }

    // 襁褓与细节
    ctx.fillStyle = plan.garmentMain;
    ctx.beginPath();
    ctx.moveTo(-66, -12);
    ctx.bezierCurveTo(-76, -84, -48, -118, 0, -118);
    ctx.bezierCurveTo(48, -118, 76, -84, 66, -12);
    ctx.quadraticCurveTo(0, 16, -66, -12);
    ctx.fill();
    if (bedKind === 1) {
      // 胸前小金长命锁
      ctx.strokeStyle = '#f5cf58';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -112, 26, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = '#f5cf58';
      roundRectPath(ctx, -14, -92, 28, 20, 6); ctx.fill();
    } else if (bedKind === 2) {
      // 可爱波点小包被
      ctx.fillStyle = 'rgba(255, 253, 246, 0.55)';
      for (const [dx, dy] of [[-28, -76], [26, -72], [0, -52], [-34, -36], [30, -34]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 6, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.strokeStyle = plan.garmentTrim;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-52, -84); ctx.lineTo(52, -28);
      ctx.moveTo(52, -84); ctx.lineTo(-52, -28);
      ctx.stroke();
    }

    // 宝宝头部 + 4 种帽子/发型
    ctx.save();
    ctx.translate(0, -162);
    ctx.rotate(hatKind % 2 === 0 ? -0.06 : 0.05);

    if (hatKind === 0) {
      // 0: 黄色虎头帽
      for (const ex of [-48, 48]) {
        ctx.fillStyle = '#f2b844';
        ctx.beginPath(); ctx.arc(ex, -42, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d94e42';
        ctx.beginPath(); ctx.arc(ex, -42, 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f2b844';
      ctx.beginPath();
      ctx.moveTo(-60, -6); ctx.bezierCurveTo(-62, -66, 62, -66, 60, -6);
      ctx.bezierCurveTo(60, 44, 34, 60, 0, 60); ctx.bezierCurveTo(-34, 60, -60, 44, -60, -6);
      ctx.fill();
      ctx.strokeStyle = '#241c1a'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, -42); ctx.lineTo(14, -42); ctx.moveTo(-10, -34); ctx.lineTo(10, -34);
      ctx.moveTo(-14, -26); ctx.lineTo(14, -26); ctx.moveTo(0, -42); ctx.lineTo(0, -26);
      ctx.stroke();
    } else if (hatKind === 1) {
      // 1: 大红金边福气小圆帽 + 小绒球
      ctx.fillStyle = '#d94232';
      ctx.beginPath();
      ctx.moveTo(-58, -6); ctx.bezierCurveTo(-60, -64, 60, -64, 58, -6);
      ctx.bezierCurveTo(58, 42, 32, 58, 0, 58); ctx.bezierCurveTo(-32, 58, -58, 42, -58, -6);
      ctx.fill();
      ctx.fillStyle = '#f5cf58';
      ctx.beginPath(); ctx.arc(0, -56, 11, 0, Math.PI * 2); ctx.fill();
      roundRectPath(ctx, -46, -24, 92, 9, 4); ctx.fill();
    } else if (hatKind === 3) {
      // 3: 软萌小兔耳棉布暖兜帽（多套柔和粉彩色）
      const hoodColors = ['#f5b0c0', '#96c4d9', '#f5d88e', '#a3d4be', '#c7b0db'];
      const hoodCol = hoodColors[Math.floor(irng() * hoodColors.length)];
      ctx.fillStyle = hoodCol;
      ctx.beginPath();
      ctx.ellipse(-28, -66, 13, 30, -0.22, 0, Math.PI * 2);
      ctx.ellipse(28, -66, 13, 30, 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-60, -6); ctx.bezierCurveTo(-62, -64, 62, -64, 60, -6);
      ctx.bezierCurveTo(60, 44, 34, 60, 0, 60); ctx.bezierCurveTo(-34, 60, -60, 44, -60, -6);
      ctx.fill();
    } else {
      // 2: 传统光头冲天小揪揪（超萌！）
      ctx.fillStyle = '#fee6d2';
      ctx.beginPath();
      ctx.moveTo(-52, -4); ctx.bezierCurveTo(-52, -56, 52, -56, 52, -4);
      ctx.bezierCurveTo(52, 42, 28, 56, 0, 56); ctx.bezierCurveTo(-28, 56, -52, 42, -52, -4);
      ctx.fill();
      ctx.fillStyle = '#1c212e';
      ctx.beginPath(); ctx.arc(0, -52, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d94232';
      roundRectPath(ctx, -12, -42, 24, 7, 3); ctx.fill();
    }

    // 粉嫩小脸（带帽款绘出内脸）
    if (hatKind !== 2) {
      ctx.fillStyle = '#fee6d2';
      ctx.beginPath();
      ctx.moveTo(-46, 6); ctx.bezierCurveTo(-46, -32, 46, -32, 46, 6);
      ctx.bezierCurveTo(46, 42, 26, 56, 0, 56); ctx.bezierCurveTo(-26, 56, -46, 42, -46, 6);
      ctx.fill();
    }

    // 腮红
    ctx.fillStyle = 'rgba(232, 92, 82, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-26, 24, 13, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(26, 24, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 种宝宝表情
    if (faceKind === 1) {
      // 好奇大圆眼
      ctx.fillStyle = '#241c1a';
      ctx.beginPath(); ctx.arc(-16, 10, 5.5, 0, Math.PI * 2); ctx.arc(16, 10, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-18, 8, 2.2, 0, Math.PI * 2); ctx.arc(14, 8, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c94c42'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-7, 27); ctx.quadraticCurveTo(0, 34, 7, 27); ctx.stroke();
    } else if (faceKind === 2) {
      // 闭眼安详熟睡 + zZ
      ctx.strokeStyle = '#241c1a'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, 11); ctx.quadraticCurveTo(-16, 17, -8, 11);
      ctx.moveTo(8, 11); ctx.quadraticCurveTo(16, 17, 24, 11);
      ctx.stroke();
      ctx.fillStyle = '#d9584c';
      ctx.beginPath(); ctx.arc(0, 29, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(72, 98, 138, 0.65)';
      ctx.font = '800 18px sans-serif';
      ctx.fillText('z', 48, -24);
      ctx.font = '800 13px sans-serif';
      ctx.fillText('z', 64, -40);
    } else if (faceKind === 3) {
      // 鼓腮吐小泡泡
      ctx.fillStyle = '#241c1a';
      ctx.beginPath(); ctx.arc(-16, 10, 4.8, 0, Math.PI * 2); ctx.arc(16, 10, 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9584c';
      ctx.beginPath(); ctx.arc(0, 29, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.strokeStyle = 'rgba(130, 180, 210, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(16, 26, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      // 弯弯笑眼甜笑
      ctx.strokeStyle = '#241c1a'; ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-24, 12); ctx.quadraticCurveTo(-16, 4, -8, 12);
      ctx.moveTo(8, 12); ctx.quadraticCurveTo(16, 4, 24, 12);
      ctx.stroke();
      ctx.fillStyle = '#d9584c';
      ctx.beginPath(); ctx.arc(0, 30, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  const skin = getSkinColors(plan.faceTone);
  const hairCol = plan.hairColor;
  const bodyLean =
    plan.pose === 'walking'
      ? plan.facing * 0.08
      : plan.pose === 'raise_prop'
        ? -plan.facing * 0.05
        : plan.pose === 'hero_stance'
          ? 0
          : plan.facing * 0.025;

  ctx.save();
  ctx.translate(plan.charX, plan.charY + breathe);
  ctx.scale(plan.charScale, plan.charScale);

  // 远景全身模式：露出完整长袍下摆、双鞋与柔和地面投影
  if (plan.shot === 'wide') {
    ctx.fillStyle = 'rgba(29, 25, 23, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 82, 86, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // 双鞋（walking 姿态呈一前一后迈步）
    const step = plan.pose === 'walking' ? 14 : 0;
    ctx.fillStyle = '#241e1c';
    ctx.beginPath();
    ctx.ellipse(-28 - step * 0.5, 78, 19, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(28 + step * 0.5, 78 - step * 0.25, 19, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // 垂坠下摆
    ctx.fillStyle = plan.garmentMain;
    ctx.beginPath();
    ctx.moveTo(-92, 6);
    ctx.lineTo(-104 - step * 0.4, 74);
    ctx.quadraticCurveTo(0, 86, 104 + step * 0.4, 74);
    ctx.lineTo(92, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = plan.garmentTrim;
    ctx.fillRect(-16, 6, 32, 70);
  }

  ctx.rotate(bodyLean);

  // 0. 帝王/武将 hero_stance 专属飘逸斗篷背影
  if (plan.pose === 'hero_stance') {
    ctx.fillStyle = plan.garmentAccent;
    ctx.beginPath();
    ctx.moveTo(-74, -112);
    ctx.quadraticCurveTo(-136, -54, -124, 24);
    ctx.lineTo(124, 24);
    ctx.quadraticCurveTo(136, -54, 74, -112);
    ctx.closePath();
    ctx.fill();
  }

  // 1. Riso 错位套印底影
  ctx.save();
  ctx.translate(6, 5);
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#1e497a';
  ctx.beginPath();
  ctx.moveTo(-94, 14);
  ctx.bezierCurveTo(-98, -82, -60, -124, 0, -124);
  ctx.bezierCurveTo(60, -124, 98, -82, 94, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. 盛唐/仙女披帛或脑后飘带
  if (plan.headgear === 'tang_high_bun' || plan.headgear === 'empress_crown' || plan.headgear === 'opera_crown') {
    ctx.fillStyle = plan.garmentAccent;
    ctx.beginPath();
    ctx.moveTo(-84, -108);
    ctx.quadraticCurveTo(-132, -66, -118, 16);
    ctx.lineTo(-82, 16);
    ctx.quadraticCurveTo(-88, -48, -56, -88);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(84, -108);
    ctx.quadraticCurveTo(132, -66, 118, 16);
    ctx.lineTo(82, 16);
    ctx.quadraticCurveTo(88, -48, 56, -88);
    ctx.closePath();
    ctx.fill();
  } else if (plan.headgear === 'twin_buns') {
    ctx.fillStyle = '#de4533';
    ctx.beginPath();
    ctx.moveTo(-76, -184);
    ctx.quadraticCurveTo(-108, -144, -96, -108);
    ctx.quadraticCurveTo(-86, -124, -76, -152);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(70, -192);
    ctx.quadraticCurveTo(96, -152, 84, -116);
    ctx.quadraticCurveTo(74, -132, 66, -160);
    ctx.closePath();
    ctx.fill();
  }

  // 3. 身躯与服饰（无黑边大色块 + 暗面层次 + 局部网点）
  ctx.fillStyle = plan.garmentMain;
  ctx.beginPath();
  ctx.moveTo(-94, 16);
  ctx.bezierCurveTo(-100, -84, -62, -124, 0, -124);
  ctx.bezierCurveTo(62, -124, 100, -84, 94, 16);
  ctx.closePath();
  ctx.fill();

  // 左侧柔和暗面切面
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#121620';
  ctx.beginPath();
  ctx.moveTo(-94, 16);
  ctx.bezierCurveTo(-100, -84, -62, -124, 0, -124);
  ctx.bezierCurveTo(-28, -110, -46, -58, -44, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 服饰装饰：12 大截然不同的服饰廓形与中式/现代纹样库
  if (plan.headgear === 'delivery_helmet' || plan.garmentStyle === 'jumpsuit') {
    // 外卖夹克 / 功夫黑条连体衣
    ctx.fillStyle = plan.garmentTrim;
    ctx.fillRect(-12, -124, 24, 140);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(-84, -44, 168, 8);
  } else {
    switch (plan.garmentStyle) {
      case 'dragon_robe': {
        // 帝王龙袍：云肩领口 + 胸前鎏金团龙圆章 + 玉带
        ctx.fillStyle = plan.garmentAccent;
        ctx.beginPath();
        ctx.moveTo(-66, -118); ctx.quadraticCurveTo(0, -82, 66, -118);
        ctx.quadraticCurveTo(38, -74, 0, -68); ctx.quadraticCurveTo(-38, -74, -66, -118);
        ctx.closePath();
        ctx.fill();
        // 胸前鎏金团龙圆章
        ctx.fillStyle = '#f5cf58';
        ctx.beginPath();
        ctx.arc(0, -48, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c93b2b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -48, 17, 0.3, Math.PI * 1.85);
        ctx.stroke();
        ctx.fillStyle = '#c93b2b';
        ctx.beginPath();
        ctx.arc(0, -48, 5, 0, Math.PI * 2);
        ctx.fill();
        // 帝王金玉带
        ctx.fillStyle = '#d9a026';
        roundRectPath(ctx, -88, -16, 176, 14, 4);
        ctx.fill();
        ctx.fillStyle = '#fff5d6';
        roundRectPath(ctx, -12, -18, 24, 18, 4);
        ctx.fill();
        break;
      }
      case 'armor': {
        // 武将战甲：厚重双肩甲 + 金色护心圆镜 + 交叉皮带 + 鱼鳞暗纹
        ctx.fillStyle = '#364152';
        ctx.beginPath();
        ctx.ellipse(-74, -92, 32, 20, -0.35, 0, Math.PI * 2);
        ctx.ellipse(74, -92, 32, 20, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f5cf58';
        ctx.lineWidth = 3;
        ctx.stroke();
        // 交叉护胸皮带
        ctx.strokeStyle = '#5c3622';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(-58, -112); ctx.lineTo(58, 10);
        ctx.moveTo(58, -112); ctx.lineTo(-58, 10);
        ctx.stroke();
        // 胸前鎏金护心镜
        ctx.fillStyle = '#f5cf58';
        ctx.beginPath();
        ctx.arc(0, -56, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff5cc';
        ctx.beginPath();
        ctx.arc(-5, -62, 6, 0, Math.PI * 2);
        ctx.fill();
        // 战甲腰带
        ctx.fillStyle = '#c93b2b';
        roundRectPath(ctx, -86, -20, 172, 14, 4);
        ctx.fill();
        break;
      }
      case 'official_badge': {
        // 朝廷官服：胸前方形金丝「补子」+ 垂挂朝珠
        ctx.fillStyle = plan.garmentTrim;
        ctx.beginPath();
        ctx.moveTo(-34, -124); ctx.lineTo(0, -88); ctx.lineTo(34, -124);
        ctx.closePath();
        ctx.fill();
        // 方形补子
        ctx.fillStyle = '#1b263b';
        roundRectPath(ctx, -30, -80, 60, 48, 4);
        ctx.fill();
        ctx.strokeStyle = '#f5cf58';
        ctx.lineWidth = 2.8;
        ctx.stroke();
        // 补子内仙鹤/祥云简化金纹
        ctx.fillStyle = '#f5cf58';
        ctx.beginPath();
        ctx.arc(0, -56, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d93d2b';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, -96, 42, 0.25, Math.PI - 0.25);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
      }
      case 'beizi': {
        // 宋明对襟长褙子：左右对开长褂露出撞色内衫 + 玉佩长流苏
        ctx.fillStyle = plan.garmentTrim;
        ctx.fillRect(-26, -124, 52, 140);
        // 左右对襟直领滚边
        ctx.strokeStyle = plan.garmentAccent;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-26, -124); ctx.lineTo(-26, 16);
        ctx.moveTo(26, -124); ctx.lineTo(26, 16);
        ctx.stroke();
        // 胸前系带与流苏
        ctx.strokeStyle = '#f5cf58';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-26, -78); ctx.lineTo(26, -78);
        ctx.moveTo(0, -78); ctx.lineTo(-6, -34);
        ctx.moveTo(0, -78); ctx.lineTo(8, -38);
        ctx.stroke();
        ctx.fillStyle = '#5ec2b0';
        ctx.beginPath();
        ctx.arc(0, -78, 6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'cloud_collar': {
        // 明清精致斜襟盘扣袄 + 典雅尖瓣领边（彻底告别奇怪的三坨圆球）
        ctx.fillStyle = plan.garmentTrim;
        ctx.beginPath();
        ctx.moveTo(-58, -118);
        ctx.quadraticCurveTo(-26, -104, 0, -84);
        ctx.quadraticCurveTo(26, -104, 58, -118);
        ctx.lineTo(44, -124);
        ctx.quadraticCurveTo(0, -102, -44, -124);
        ctx.closePath();
        ctx.fill();
        // 斜襟滚边线 + 精致三枚金盘扣
        ctx.strokeStyle = plan.garmentAccent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-18, -124);
        ctx.quadraticCurveTo(22, -104, 48, -74);
        ctx.lineTo(48, 14);
        ctx.stroke();
        ctx.fillStyle = '#f5cf58';
        for (const [bx, by] of [[12, -102], [32, -88], [46, -66]]) {
          ctx.beginPath();
          ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'tang_ruqun': {
        // 盛唐齐胸襦裙：外衫柔白/明黄，齐胸主裙 + 鎏金高腰带
        ctx.fillStyle = plan.garmentTrim;
        ctx.beginPath();
        ctx.moveTo(-94, 16);
        ctx.bezierCurveTo(-100, -84, -62, -124, 0, -124);
        ctx.bezierCurveTo(62, -124, 100, -84, 94, 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = plan.garmentMain;
        ctx.beginPath();
        ctx.moveTo(-66, -90); ctx.lineTo(-76, 16); ctx.lineTo(76, 16); ctx.lineTo(66, -90);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5cf58';
        roundRectPath(ctx, -66, -96, 132, 12, 4);
        ctx.fill();
        ctx.strokeStyle = '#f5cf58';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-12, -84); ctx.lineTo(-18, -12);
        ctx.moveTo(12, -84); ctx.lineTo(16, -16);
        ctx.stroke();
        break;
      }
      case 'xiake': {
        // 江湖劲装：大斜襟撞色滚边 + 宽束腰与斜挎带
        ctx.fillStyle = plan.garmentTrim;
        ctx.beginPath();
        ctx.moveTo(-36, -124); ctx.lineTo(48, 16); ctx.lineTo(28, 16); ctx.lineTo(-46, -112);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = plan.garmentAccent;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-38, -122); ctx.lineTo(38, 14);
        ctx.stroke();
        ctx.fillStyle = '#1e222b';
        roundRectPath(ctx, -86, -42, 172, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#f5cf58';
        roundRectPath(ctx, -14, -44, 28, 20, 4);
        ctx.fill();
        break;
      }
      case 'monk_taoist': {
        if (plan.headgear === 'monk_bald') {
          // 僧袍斜披袈裟 + 金环搭扣
          ctx.fillStyle = '#c9462c';
          ctx.beginPath();
          ctx.moveTo(-76, -114); ctx.lineTo(86, -24); ctx.lineTo(94, 16); ctx.lineTo(-94, 16);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#f5cf58';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(-44, -84, 9, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // 道袍：素雅交领 + 胸前太极小纹
          ctx.fillStyle = plan.garmentTrim;
          ctx.beginPath();
          ctx.moveTo(-38, -126); ctx.lineTo(0, -76); ctx.lineTo(38, -126);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = plan.garmentAccent;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(-30, -126); ctx.lineTo(0, -84); ctx.lineTo(30, -126);
          ctx.stroke();
          ctx.fillStyle = '#1e2730';
          ctx.beginPath();
          ctx.arc(0, -48, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f7f0e2';
          ctx.beginPath();
          ctx.arc(0, -48, 12, Math.PI / 2, -Math.PI / 2);
          ctx.fill();
        }
        break;
      }
      case 'qipao': {
        if (plan.isFemale) {
          ctx.fillStyle = plan.garmentMain;
          roundRectPath(ctx, -22, -128, 44, 16, 4);
          ctx.fill();
          ctx.strokeStyle = plan.garmentAccent;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-20, -112); ctx.quadraticCurveTo(14, -104, 34, -84);
          ctx.stroke();
          ctx.fillStyle = '#f5cf58';
          ctx.beginPath();
          ctx.arc(8, -104, 3.5, 0, Math.PI * 2);
          ctx.arc(24, -92, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 中山装四兜立领
          ctx.fillStyle = plan.garmentMain;
          roundRectPath(ctx, -24, -128, 48, 16, 4);
          ctx.fill();
          ctx.strokeStyle = plan.garmentTrim;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(0, -112); ctx.lineTo(0, 14);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          roundRectPath(ctx, -56, -82, 34, 24, 3); ctx.fill();
          roundRectPath(ctx, 22, -82, 34, 24, 3); ctx.fill();
        }
        break;
      }
      case 'modern_suit': {
        if (plan.isFemale) {
          // 现代优雅风衣/小香风外套 + 珍珠项链
          ctx.fillStyle = plan.garmentTrim;
          ctx.beginPath();
          ctx.ellipse(0, -118, 34, 18, 0, 0, Math.PI);
          ctx.fill();
          ctx.fillStyle = '#fffdf6';
          for (const px of [-24, -14, -5, 5, 14, 24]) {
            ctx.beginPath();
            ctx.arc(px, -104 + Math.cos((px / 24) * 1.1) * 7, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = plan.garmentAccent;
          ctx.beginPath();
          ctx.moveTo(-36, -120); ctx.lineTo(-14, -74); ctx.lineTo(-48, -76); ctx.closePath();
          ctx.moveTo(36, -120); ctx.lineTo(14, -74); ctx.lineTo(48, -76); ctx.closePath();
          ctx.fill();
        } else {
          // 现代西装双翻领 + 衬衫领带
          ctx.fillStyle = '#fffdf6';
          ctx.beginPath();
          ctx.moveTo(-30, -124); ctx.lineTo(0, -76); ctx.lineTo(30, -124); ctx.closePath();
          ctx.fill();
          ctx.fillStyle = plan.garmentAccent;
          ctx.beginPath();
          ctx.moveTo(-6, -112); ctx.lineTo(6, -112); ctx.lineTo(9, -42); ctx.lineTo(0, -30); ctx.lineTo(-9, -42); ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.beginPath();
          ctx.moveTo(-32, -124); ctx.lineTo(-10, -70); ctx.lineTo(-44, -78); ctx.closePath();
          ctx.moveTo(32, -124); ctx.lineTo(10, -70); ctx.lineTo(44, -78); ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case 'modern_casual': {
        if ((plan.seed & 1) === 0) {
          // 潮流撞色连帽卫衣 + 抽绳
          ctx.fillStyle = plan.garmentAccent;
          ctx.beginPath();
          ctx.moveTo(-46, -124); ctx.quadraticCurveTo(0, -88, 46, -124);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#fffdf6';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-16, -104); ctx.lineTo(-18, -50);
          ctx.moveTo(16, -104); ctx.lineTo(18, -50);
          ctx.stroke();
        } else {
          // 清爽横条纹针织衫 + 小圆领
          ctx.fillStyle = 'rgba(255, 253, 246, 0.35)';
          for (const sy of [-92, -64, -36, -8]) {
            ctx.fillRect(-84, sy, 168, 9);
          }
          ctx.fillStyle = plan.garmentTrim;
          ctx.beginPath();
          ctx.ellipse(0, -122, 30, 14, 0, 0, Math.PI);
          ctx.fill();
        }
        break;
      }
      case 'folk_tunic':
      default: {
        // 布衣短褐 / 农工围裙 + 斜挎布带
        ctx.fillStyle = plan.garmentTrim;
        ctx.beginPath();
        ctx.moveTo(-36, -126); ctx.lineTo(0, -80); ctx.lineTo(36, -126);
        ctx.closePath();
        ctx.fill();
        // 斜挎行囊带或围裙
        if ((plan.seed & 1) === 0) {
          ctx.strokeStyle = plan.garmentAccent;
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(-54, -118); ctx.lineTo(54, 12);
          ctx.stroke();
        } else {
          ctx.fillStyle = plan.garmentAccent;
          roundRectPath(ctx, -46, -64, 92, 80, 6);
          ctx.fill();
        }
        break;
      }
    }
  }

  // 柔和脖颈（把头部与后层长发清晰分开，彻底杜绝女生长发看起来像“大络腮胡”！）
  ctx.fillStyle = skin.shade;
  roundRectPath(ctx, -17, -142, 34, 30, 10);
  ctx.fill();

  // 4. 头部（带有机微歪头角度 + 24 种精准头饰）
  ctx.save();
  ctx.translate(0, -182);
  ctx.rotate((plan.tiltDeg * Math.PI) / 180);

  // 后层头发（彻底重绘女性长发/波波头：分垂左右耳侧，露干净下巴与脖颈！）
  if (plan.headgear === 'straw_hat') {
    ctx.fillStyle = '#e6be6c';
    ctx.beginPath();
    ctx.moveTo(-114, -22);
    ctx.quadraticCurveTo(0, -96, 114, -22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b88432';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-112, -22);
    ctx.quadraticCurveTo(0, -8, 112, -22);
    ctx.stroke();
  }
  if (plan.headgear === 'modern_bob') {
    // 现代女性蓬松微卷波波头：左右耳侧柔美外扩微翘，下巴下方干干净净！
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.ellipse(-52, 8, 22, 42, 0.14, 0, Math.PI * 2);
    ctx.ellipse(52, 8, 22, 42, -0.14, 0, Math.PI * 2);
    ctx.fill();
    // 珍珠耳环（一眼辨识现代女性）
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(-54, 24, 5.5, 0, Math.PI * 2);
    ctx.arc(54, 24, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (plan.headgear === 'song_lady_bun') {
    // 古代女性优雅垂肩双缕长发：从耳后柔美分垂双肩，露出干净脖颈
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.moveTo(-54, -10);
    ctx.quadraticCurveTo(-74, 34, -62, 74);
    ctx.quadraticCurveTo(-44, 68, -42, 22);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(54, -10);
    ctx.quadraticCurveTo(74, 34, 62, 74);
    ctx.quadraticCurveTo(44, 68, 42, 22);
    ctx.closePath();
    ctx.fill();
    // 古代玉耳坠
    ctx.fillStyle = '#e04c38';
    ctx.beginPath();
    ctx.arc(-54, 24, 4.5, 0, Math.PI * 2);
    ctx.arc(54, 24, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (plan.headgear === 'taoist_crown') {
    // 道士/名士披发（仅垂在双肩外侧，不糊在下巴下面）
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.moveTo(-54, -10);
    ctx.quadraticCurveTo(-68, 38, -56, 82);
    ctx.lineTo(-40, 82);
    ctx.lineTo(-42, 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(54, -10);
    ctx.quadraticCurveTo(68, 38, 56, 82);
    ctx.lineTo(40, 82);
    ctx.lineTo(42, 16);
    ctx.closePath();
    ctx.fill();
  } else if (plan.headgear === 'twin_buns') {
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.ellipse(-70, -18, 32, 29, -0.18, 0, Math.PI * 2);
    ctx.ellipse(68, -22, 31, 28, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#de4533';
    roundRectPath(ctx, -56, -34, 12, 28, 6); ctx.fill();
    roundRectPath(ctx, 44, -36, 12, 28, 6); ctx.fill();
  } else if (plan.headgear === 'tang_high_bun' || plan.headgear === 'empress_crown' || plan.headgear === 'opera_crown') {
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.ellipse(0, -56, 34, 26, 0, 0, Math.PI * 2);
    ctx.ellipse(-50, -12, 22, 34, 0, 0, Math.PI * 2);
    ctx.ellipse(50, -12, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4 种脸型轮廓（圆润福相 / 鹅蛋瓜子 / 刚毅国字 / 清癯修长）
  const fw = plan.faceShape === 'round' ? 60 : plan.faceShape === 'square' ? 56 : plan.faceShape === 'slim' ? 49 : 54;
  const fh = plan.faceShape === 'slim' ? 63 : plan.faceShape === 'round' ? 57 : 60;
  const jawCtrl = plan.faceShape === 'square' ? 48 : plan.faceShape === 'slim' ? 22 : 32;

  ctx.fillStyle = skin.base;
  ctx.beginPath();
  ctx.moveTo(-fw, -4);
  ctx.bezierCurveTo(-fw, -56, fw, -56, fw, -4);
  ctx.bezierCurveTo(fw, 42, jawCtrl, fh, 0, fh);
  ctx.bezierCurveTo(-jawCtrl, fh, -fw, 42, -fw, -4);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.52;
  ctx.fillStyle = skin.shade;
  ctx.beginPath();
  ctx.moveTo(-fw, -4);
  ctx.bezierCurveTo(-fw, 42, -jawCtrl, fh, 0, fh);
  ctx.bezierCurveTo(-jawCtrl * 0.72, fh - 8, -fw * 0.7, 32, -fw * 0.72, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 6 种刘海造型（光头高僧除外）
  if (plan.headgear !== 'monk_bald') {
    ctx.fillStyle = hairCol;
    const hw = fw + 2;
    ctx.beginPath();
    if (plan.bangStyle === 'center_part') {
      // 优雅中分
      ctx.moveTo(-hw, -4);
      ctx.bezierCurveTo(-hw, -64, hw, -64, hw, -4);
      ctx.quadraticCurveTo(hw * 0.45, -24, 0, -40);
      ctx.quadraticCurveTo(-hw * 0.45, -24, -hw, -4);
    } else if (plan.bangStyle === 'side_sweep') {
      // 利落斜分
      ctx.moveTo(-hw, -8);
      ctx.bezierCurveTo(-hw, -64, hw, -64, hw, -2);
      ctx.quadraticCurveTo(hw * 0.1, -18, -hw * 0.35, -36);
      ctx.quadraticCurveTo(-hw * 0.7, -20, -hw, -8);
    } else if (plan.bangStyle === 'flat_fringe') {
      // 减龄齐刘海
      ctx.moveTo(-hw, -16);
      ctx.bezierCurveTo(-hw, -64, hw, -64, hw, -16);
      ctx.lineTo(-hw, -16);
    } else if (plan.bangStyle === 'slick_back') {
      // 大气背头（高发际线）
      ctx.moveTo(-hw, -18);
      ctx.bezierCurveTo(-hw, -66, hw, -66, hw, -18);
      ctx.quadraticCurveTo(0, -42, -hw, -18);
    } else if (plan.bangStyle === 'curtain') {
      // 温柔八字长刘海
      ctx.moveTo(-hw, 8);
      ctx.bezierCurveTo(-hw - 4, -64, hw + 4, -64, hw, 8);
      ctx.quadraticCurveTo(hw * 0.65, -24, 0, -34);
      ctx.quadraticCurveTo(-hw * 0.65, -24, -hw, 8);
    } else {
      // 灵动空气碎刘海 + 俏皮小呆毛
      ctx.moveTo(-hw, -10);
      ctx.bezierCurveTo(-hw - 2, -64, hw + 2, -64, hw, -10);
      ctx.bezierCurveTo(36, -32, 18, -20, 2, -32);
      ctx.bezierCurveTo(-16, -20, -36, -30, -hw, -10);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    // 高僧戒疤
    ctx.fillStyle = 'rgba(130, 86, 62, 0.55)';
    for (const bx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.arc(bx, -28, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 前层头饰发冠
  drawRisoHeadgearFront(ctx, plan.headgear, hairCol);

  // 眉眼、腮红、印记与胡须随朝向微侧（-1 看左 / 0 正面 / 1 看右）
  ctx.save();
  ctx.translate(plan.facing * 7, 0);

  // 腮红与特殊面容印记（花钿 / 包拯月牙 / 京剧旦角妆）
  if (plan.faceTone !== 'baozheng_dark') {
    ctx.fillStyle = plan.mark === 'opera' ? 'rgba(232, 68, 86, 0.48)' : 'rgba(227, 86, 68, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-34, 18, 16, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(34, 18, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plan.mark === 'huadian') {
    ctx.fillStyle = '#d93d2b';
    ctx.beginPath();
    ctx.moveTo(0, -24); ctx.lineTo(-5, -16); ctx.lineTo(0, -11); ctx.lineTo(5, -16);
    ctx.closePath();
    ctx.fill();
  } else if (plan.mark === 'crescent') {
    // 包青天额头金白月牙
    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.arc(0, -20, 8, 0.3, Math.PI * 1.7);
    ctx.arc(3, -20, 6.5, Math.PI * 1.65, 0.35, true);
    ctx.fill();
  }

  // 眉眼与表情
  drawRisoFaceExpression(ctx, plan, blink);

  // 眼镜
  if (plan.glasses) {
    ctx.strokeStyle = '#1e2433';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(-22, 7, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(22, 7, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, 7); ctx.lineTo(7, 7);
    ctx.stroke();
  }

  // 胡须（含鲁迅标志八字胡、关羽长美髯、白须）
  drawRisoBeard(ctx, plan.beard, hairCol);

  ctx.restore(); // end facing offset

  ctx.restore(); // end head

  // 5. 7 种鲜明手臂动态姿态（打破站桩感）
  drawRisoArmsAndPose(ctx, plan, skin.base);

  // 6. 前景标志性道具（自动随姿态与朝向联动，绝不糊在胸口正中）
  ctx.save();
  const dir = plan.facing === 1 ? -1 : 1;
  if (dir === -1 && plan.prop !== 'book' && plan.prop !== 'stethoscope') {
    ctx.scale(-1, 1);
  }
  if (plan.pose === 'raise_prop') {
    ctx.translate(-18, -36);
    ctx.rotate(-0.18);
  } else if (plan.pose === 'fan_grace') {
    ctx.translate(-8, -10);
    ctx.rotate(0.08);
  } else if (plan.pose === 'walking') {
    ctx.translate(-8, -6);
  }
  drawRisoProp(ctx, plan.prop, skin.base);
  ctx.restore();

  ctx.restore(); // end character
}

function drawRisoArmsAndPose(ctx: CanvasRenderingContext2D, plan: ResolvedRisoPlan, skinCol: string) {
  const dir = plan.facing === 1 ? 1 : -1;
  ctx.save();
  switch (plan.pose) {
    case 'thinking': {
      // 托腮思索：单臂弯曲轻托下巴
      ctx.fillStyle = plan.garmentMain;
      ctx.beginPath();
      ctx.moveTo(dir * 56, -92);
      ctx.quadraticCurveTo(dir * 94, -76, dir * 56, -120);
      ctx.quadraticCurveTo(dir * 32, -106, dir * 38, -84);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.ellipse(dir * 38, -120, 12, 10, dir * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'salute': {
      // 儒雅宽袖交叠（清爽自然，不再在胸前画突兀的两坨大圆球）
      ctx.fillStyle = plan.garmentMain;
      ctx.beginPath();
      ctx.moveTo(-64, -70);
      ctx.quadraticCurveTo(0, -48, 64, -70);
      ctx.lineTo(56, -34);
      ctx.quadraticCurveTo(0, -22, -56, -34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = plan.garmentTrim;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-54, -64); ctx.quadraticCurveTo(0, -46, 54, -64);
      ctx.stroke();
      break;
    }
    case 'raise_prop': {
      // 扬臂高举道具（剑/枪/酒壶/稻穗/双节棍）
      const side = plan.facing === 1 ? 1 : -1;
      ctx.fillStyle = plan.garmentMain;
      ctx.beginPath();
      ctx.moveTo(side * 66, -102);
      ctx.quadraticCurveTo(side * 120, -112, side * 98, -152);
      ctx.lineTo(side * 74, -140);
      ctx.quadraticCurveTo(side * 86, -108, side * 54, -82);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.arc(side * 88, -144, 13, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hero_stance': {
      // 帝王/大将叉腰昂首：双臂外展插腰
      ctx.fillStyle = plan.garmentMain;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 68, -100);
        ctx.quadraticCurveTo(s * 120, -70, s * 86, -24);
        ctx.lineTo(s * 68, -40);
        ctx.quadraticCurveTo(s * 92, -64, s * 64, -76);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = skinCol;
        ctx.beginPath();
        ctx.arc(s * 78, -32, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = plan.garmentMain;
      }
      break;
    }
    case 'walking': {
      // 漫步摆袖
      ctx.fillStyle = plan.garmentMain;
      ctx.beginPath();
      ctx.moveTo(dir * 66, -96);
      ctx.quadraticCurveTo(dir * 118, -62, dir * 104, -18);
      ctx.lineTo(dir * 74, -28);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-dir * 66, -96);
      ctx.quadraticCurveTo(-dir * 112, -42, -dir * 94, 2);
      ctx.lineTo(-dir * 68, -16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.arc(dir * 96, -24, 11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'fan_grace': {
      // 轻扬单袖（体侧自然伸展，绝不遮挡胸口）
      const side = plan.facing === 1 ? 1 : -1;
      ctx.fillStyle = plan.garmentMain;
      ctx.beginPath();
      ctx.moveTo(side * 66, -94);
      ctx.quadraticCurveTo(side * 108, -64, side * 80, -34);
      ctx.lineTo(side * 60, -52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.arc(side * 76, -42, 11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'reading':
    default: {
      // 捧书手势交给 book 道具自身绘制，避免出现 4 只手
      if (plan.prop !== 'book') {
        ctx.fillStyle = skinCol;
        ctx.beginPath();
        ctx.ellipse(-44, -40, 11, 9, 0, 0, Math.PI * 2);
        ctx.ellipse(44, -40, 11, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

function drawRisoHeadgearFront(ctx: CanvasRenderingContext2D, hg: RisoHeadgear, hairCol: string) {
  switch (hg) {
    case 'emperor_crown': {
      // 帝王冕冠与十二旒金珠
      ctx.fillStyle = '#1c1b22';
      roundRectPath(ctx, -64, -64, 128, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#d93d2b';
      ctx.fillRect(-38, -48, 76, 20);
      ctx.fillStyle = '#f5cf58';
      ctx.fillRect(-64, -52, 128, 5);
      // 垂旒珠串
      ctx.strokeStyle = '#f5cf58';
      ctx.lineWidth = 2;
      for (const lx of [-48, -32, -16, 0, 16, 32, 48]) {
        ctx.beginPath();
        ctx.moveTo(lx, -48);
        ctx.lineTo(lx, -22);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(lx, -20, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'emperor_ming': {
      // 明代翼善冠
      ctx.fillStyle = '#e0a426';
      ctx.beginPath();
      ctx.arc(0, -34, 42, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#1c1b22';
      roundRectPath(ctx, -46, -38, 92, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#f5cf58';
      roundRectPath(ctx, -18, -74, 10, 32, 5); ctx.fill();
      roundRectPath(ctx, 8, -74, 10, 32, 5); ctx.fill();
      break;
    }
    case 'emperor_qing':
    case 'qing_official': {
      // 清代朝冠/顶戴花翎
      ctx.fillStyle = '#1c2430';
      ctx.beginPath();
      ctx.moveTo(-64, -22);
      ctx.quadraticCurveTo(0, -64, 64, -22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c93b2b';
      ctx.beginPath();
      ctx.moveTo(-42, -32);
      ctx.quadraticCurveTo(0, -58, 42, -32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hg === 'emperor_qing' ? '#f5cf58' : '#d93d2b';
      ctx.beginPath();
      ctx.arc(0, -58, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'empress_crown': {
      // 女皇/太后凤冠
      ctx.fillStyle = '#f5cf58';
      ctx.beginPath();
      ctx.moveTo(-48, -32);
      ctx.lineTo(-34, -76);
      ctx.lineTo(-14, -56);
      ctx.lineTo(0, -86);
      ctx.lineTo(14, -56);
      ctx.lineTo(34, -76);
      ctx.lineTo(48, -32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d93d2b';
      ctx.beginPath();
      ctx.arc(0, -52, 8, 0, Math.PI * 2);
      ctx.arc(-26, -46, 5, 0, Math.PI * 2);
      ctx.arc(26, -46, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'opera_crown': {
      // 京剧花旦凤冠绒球
      ctx.fillStyle = '#f5cf58';
      roundRectPath(ctx, -46, -64, 92, 34, 10);
      ctx.fill();
      for (const [rx, ry, rc] of [[-46, -54, '#ff6b8b'], [46, -54, '#ff6b8b'], [-22, -68, '#4cc2b0'], [22, -68, '#4cc2b0'], [0, -72, '#e04838']]) {
        ctx.fillStyle = rc as string;
        ctx.beginPath();
        ctx.arc(rx as number, ry as number, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'general_helmet': {
      // 武将兜鍪与红缨
      ctx.fillStyle = '#c93b2b';
      ctx.beginPath();
      ctx.moveTo(0, -70);
      ctx.quadraticCurveTo(28, -96, 46, -62);
      ctx.quadraticCurveTo(18, -70, 0, -58);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#364152';
      ctx.beginPath();
      ctx.arc(0, -18, 58, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f5cf58';
      roundRectPath(ctx, -58, -28, 116, 12, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -72, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'mongol_hat': {
      ctx.fillStyle = '#7d3426';
      ctx.beginPath();
      ctx.arc(0, -24, 56, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f5e8cc';
      roundRectPath(ctx, -62, -32, 124, 18, 8);
      ctx.fill();
      ctx.fillStyle = '#f5cf58';
      ctx.beginPath();
      ctx.arc(0, -78, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'official_hat': {
      // 宋明乌纱长翅帽
      ctx.fillStyle = '#1b1f29';
      roundRectPath(ctx, -108, -42, 216, 10, 5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-46, -24);
      ctx.lineTo(46, -24);
      ctx.lineTo(38, -66);
      ctx.lineTo(-38, -66);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d9a43c';
      ctx.fillRect(-46, -30, 92, 6);
      break;
    }
    case 'scholar_cap': {
      // 东坡巾/儒生巾
      ctx.fillStyle = '#1e2730';
      ctx.beginPath();
      ctx.moveTo(-40, -34);
      ctx.lineTo(40, -34);
      ctx.lineTo(46, -74);
      ctx.quadraticCurveTo(0, -86, -46, -74);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d9a038';
      ctx.fillRect(-40, -42, 80, 8);
      break;
    }
    case 'taoist_crown': {
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.ellipse(0, -54, 22, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e6b84c';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-38, -54); ctx.lineTo(38, -54);
      ctx.stroke();
      break;
    }
    case 'qing_cap': {
      ctx.fillStyle = '#1c242b';
      ctx.beginPath();
      ctx.arc(0, -16, 58, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#c94232';
      ctx.beginPath();
      ctx.arc(0, -54, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tang_high_bun': {
      ctx.fillStyle = '#e04c38';
      ctx.beginPath();
      ctx.arc(-26, -54, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5cf58';
      ctx.beginPath();
      ctx.arc(-26, -54, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f5cf58';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(22, -62); ctx.lineTo(54, -74);
      ctx.stroke();
      break;
    }
    case 'song_lady_bun': {
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.ellipse(0, -52, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5ec2b0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-36, -52); ctx.lineTo(42, -48);
      ctx.stroke();
      ctx.fillStyle = '#e04c38';
      ctx.beginPath();
      ctx.arc(-36, -52, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bone_pin': {
      ctx.strokeStyle = '#f7efe0';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-58, -56); ctx.lineTo(58, -48);
      ctx.stroke();
      ctx.fillStyle = '#f7efe0';
      ctx.beginPath();
      ctx.arc(-58, -56, 7, 0, Math.PI * 2);
      ctx.arc(58, -48, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.ellipse(0, -48, 32, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'delivery_helmet': {
      ctx.fillStyle = '#f5c638';
      ctx.beginPath();
      ctx.arc(0, -6, 64, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(30, 54, 99, 0.9)';
      roundRectPath(ctx, -54, -36, 108, 22, 10);
      ctx.fill();
      break;
    }
    default:
      break;
  }
}

function drawRisoFaceExpression(ctx: CanvasRenderingContext2D, plan: ResolvedRisoPlan, blink: boolean) {
  const browCol = plan.isElder ? '#e6e8eb' : '#1c212e';
  const eyeCol = '#1c212e';

  // 眉毛（女性用更柔和纤细的柳叶弯眉）
  ctx.strokeStyle = browCol;
  ctx.lineWidth = plan.isFemale ? 2.4 : plan.expr === 'heroic' ? 4 : 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (plan.expr === 'heroic' && !plan.isFemale) {
    ctx.moveTo(-34, -10); ctx.lineTo(-10, -4);
    ctx.moveTo(10, -4); ctx.lineTo(34, -10);
  } else if (plan.expr === 'curious') {
    ctx.moveTo(-34, -4); ctx.quadraticCurveTo(-23, -12, -12, -7);
    ctx.moveTo(10, -10); ctx.quadraticCurveTo(22, -16, 33, -7);
  } else {
    ctx.moveTo(-32, -8); ctx.quadraticCurveTo(-22, -14, -11, -8);
    ctx.moveTo(11, -8); ctx.quadraticCurveTo(22, -14, 32, -8);
  }
  ctx.stroke();

  // 6 种眼型（水灵圆眼 / 丹凤狭长眼 / 月牙笑眼 / 温润杏仁眼 / 威严剑目 / 淡然半眯眼）
  if (blink || plan.eyeStyle === 'crescent_smile') {
    ctx.strokeStyle = eyeCol;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-29, 7); ctx.quadraticCurveTo(-21, -2, -13, 7);
    ctx.moveTo(13, 7); ctx.quadraticCurveTo(21, -2, 29, 7);
    ctx.stroke();
  } else if (plan.eyeStyle === 'phoenix') {
    // 丹凤眼（眼尾微扬，极有东方韵味）
    ctx.strokeStyle = eyeCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-31, 4); ctx.quadraticCurveTo(-21, 1, -13, 8);
    ctx.moveTo(31, 4); ctx.quadraticCurveTo(21, 1, 13, 8);
    ctx.stroke();
    ctx.fillStyle = eyeCol;
    ctx.beginPath();
    ctx.arc(-21, 6, 4.2, 0, Math.PI * 2);
    ctx.arc(21, 6, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-22.5, 4.5, 1.5, 0, Math.PI * 2);
    ctx.arc(19.5, 4.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (plan.eyeStyle === 'sharp_hero') {
    // 威严剑目（上睑平直有力）
    ctx.fillStyle = eyeCol;
    ctx.beginPath();
    ctx.ellipse(-21, 7, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.ellipse(21, 7, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = eyeCol;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-29, 3); ctx.lineTo(-13, 5);
    ctx.moveTo(29, 3); ctx.lineTo(13, 5);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-22.5, 5.5, 1.9, 0, Math.PI * 2);
    ctx.arc(19.5, 5.5, 1.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (plan.eyeStyle === 'calm_half') {
    // 淡然半眯眼（圣贤/隐士/道家气质）
    ctx.strokeStyle = eyeCol;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-29, 6); ctx.lineTo(-13, 6);
    ctx.moveTo(13, 6); ctx.lineTo(29, 6);
    ctx.stroke();
    ctx.fillStyle = eyeCol;
    ctx.beginPath();
    ctx.arc(-21, 8, 3.8, 0, Math.PI);
    ctx.arc(21, 8, 3.8, 0, Math.PI);
    ctx.fill();
  } else if (plan.eyeStyle === 'almond') {
    // 温润杏仁眼
    ctx.fillStyle = eyeCol;
    ctx.beginPath();
    ctx.ellipse(-21, 7, 6.8, 5.6, -0.1, 0, Math.PI * 2);
    ctx.ellipse(21, 7, 6.8, 5.6, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-23, 5, 2.2, 0, Math.PI * 2);
    ctx.arc(19, 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 水灵圆眼 + 双星高光
    ctx.fillStyle = eyeCol;
    ctx.beginPath();
    ctx.ellipse(-22, 7, 6.2, 7.2, 0, 0, Math.PI * 2);
    ctx.ellipse(22, 7, 6.2, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-24, 4.2, 2.4, 0, Math.PI * 2);
    ctx.arc(20, 4.2, 2.4, 0, Math.PI * 2);
    ctx.arc(-19.5, 9.5, 1.1, 0, Math.PI * 2);
    ctx.arc(24.5, 9.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plan.isFemale && !plan.isChild) {
    ctx.strokeStyle = eyeCol;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-28, 4); ctx.lineTo(-34, 0);
    ctx.moveTo(28, 4); ctx.lineTo(34, 0);
    ctx.stroke();
  }

  // 面部微特征（泪痣 / 小雀斑 / 老年眼角纹 / 精致小鼻影）
  if (plan.faceDetail === 'mole') {
    ctx.fillStyle = '#3b241c';
    ctx.beginPath();
    ctx.arc(26, 17, 1.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (plan.faceDetail === 'freckles') {
    ctx.fillStyle = 'rgba(158, 92, 62, 0.45)';
    for (const [fx, fy] of [[-28, 16], [-22, 18], [-25, 21], [22, 18], [28, 16], [25, 21]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (plan.faceDetail === 'wrinkles') {
    ctx.strokeStyle = 'rgba(110, 78, 58, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-34, 8); ctx.lineTo(-40, 6);
    ctx.moveTo(34, 8); ctx.lineTo(40, 6);
    ctx.stroke();
  } else if (plan.faceDetail === 'nose_dot') {
    ctx.strokeStyle = 'rgba(148, 96, 68, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 12); ctx.quadraticCurveTo(-2, 16, 1, 18);
    ctx.stroke();
  }

  // 5 种嘴型
  if (plan.mouthStyle === 'cherry') {
    ctx.fillStyle = '#d94c48';
    ctx.beginPath();
    ctx.ellipse(0, 26, 6.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (plan.mouthStyle === 'open_laugh') {
    ctx.fillStyle = '#c94c42';
    ctx.beginPath();
    ctx.arc(0, 23, 10, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fffdf6';
    ctx.fillRect(-7, 23, 14, 3);
  } else if (plan.mouthStyle === 'wavy') {
    ctx.strokeStyle = '#b54434';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, 27);
    ctx.quadraticCurveTo(-4, 23, 0, 26);
    ctx.quadraticCurveTo(5, 29, 9, 25);
    ctx.stroke();
  } else if (plan.mouthStyle === 'firm') {
    ctx.strokeStyle = '#8a3e32';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-12, 27); ctx.quadraticCurveTo(0, 24, 12, 27);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#a64638';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 25); ctx.quadraticCurveTo(0, 33, 10, 25);
    ctx.stroke();
  }
}

function drawRisoBeard(ctx: CanvasRenderingContext2D, beard: RisoBeard, hairCol: string) {
  if (beard === 'none') return;
  ctx.save();
  if (beard === 'luxun') {
    // 鲁迅标志性浓密一字胡（位于嘴上方）
    ctx.fillStyle = '#1c1d22';
    roundRectPath(ctx, -20, 14, 40, 9, 4);
    ctx.fill();
  } else if (beard === 'guanyu') {
    // 关羽长美髯（上唇飘逸双撇须 + 嘴下方长美髯，完整露出口唇）
    ctx.strokeStyle = '#181a20';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 18); ctx.quadraticCurveTo(-18, 16, -28, 28);
    ctx.moveTo(2, 18); ctx.quadraticCurveTo(18, 16, 28, 28);
    ctx.stroke();
    ctx.fillStyle = '#181a20';
    ctx.beginPath();
    ctx.moveTo(-26, 36);
    ctx.quadraticCurveTo(0, 40, 26, 36);
    ctx.quadraticCurveTo(22, 96, 0, 118);
    ctx.quadraticCurveTo(-22, 96, -26, 36);
    ctx.closePath();
    ctx.fill();
  } else if (beard === 'white_long' || beard === 'long') {
    const col = beard === 'white_long' ? '#f2f2ee' : hairCol;
    ctx.strokeStyle = col;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 18); ctx.quadraticCurveTo(-16, 16, -26, 26);
    ctx.moveTo(2, 18); ctx.quadraticCurveTo(16, 16, 26, 26);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-22, 36);
    ctx.quadraticCurveTo(0, 40, 22, 36);
    ctx.quadraticCurveTo(16, 76, 0, 90);
    ctx.quadraticCurveTo(-16, 76, -22, 36);
    ctx.closePath();
    ctx.fill();
  } else if (beard === 'short') {
    // 儒雅三缕短须（精致撇须 + 下颌小胡尖，不遮挡嘴巴）
    ctx.strokeStyle = hairCol;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 18); ctx.quadraticCurveTo(-14, 16, -22, 24);
    ctx.moveTo(2, 18); ctx.quadraticCurveTo(14, 16, 22, 24);
    ctx.stroke();
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.moveTo(-12, 38);
    ctx.quadraticCurveTo(0, 42, 12, 38);
    ctx.quadraticCurveTo(8, 56, 0, 62);
    ctx.quadraticCurveTo(-8, 56, -12, 38);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRisoProp(ctx: CanvasRenderingContext2D, prop: RisoProp, skinCol: string) {
  if (prop === 'none') return;
  ctx.save();
  switch (prop) {
    case 'book':
      ctx.translate(-6, -24);
      ctx.rotate(-0.06);
      ctx.fillStyle = '#1e497a';
      roundRectPath(ctx, -54, -24, 108, 56, 6); ctx.fill();
      ctx.fillStyle = '#f7f0e2';
      roundRectPath(ctx, -42, -15, 26, 36, 2); ctx.fill();
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.ellipse(-50, -14, 15, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(50, -18, 15, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'scroll':
      ctx.translate(-64, -56);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#f5e8cc';
      roundRectPath(ctx, -18, -46, 36, 92, 4); ctx.fill();
      ctx.fillStyle = '#8c5430';
      roundRectPath(ctx, -22, -52, 44, 9, 3); ctx.fill();
      roundRectPath(ctx, -22, 43, 44, 9, 3); ctx.fill();
      ctx.strokeStyle = '#c94232';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, -34); ctx.lineTo(-6, 32);
      ctx.moveTo(6, -34); ctx.lineTo(6, 24);
      ctx.stroke();
      break;
    case 'brush':
      ctx.translate(-66, -54);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#6b3e24';
      roundRectPath(ctx, -5, -56, 10, 104, 4); ctx.fill();
      ctx.fillStyle = '#f7f0e2';
      ctx.beginPath();
      ctx.moveTo(-6, -54); ctx.lineTo(6, -54); ctx.lineTo(0, -78);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1c1d22';
      ctx.beginPath();
      ctx.moveTo(-3, -68); ctx.lineTo(3, -68); ctx.lineTo(0, -78);
      ctx.closePath();
      ctx.fill();
      break;
    case 'sword':
      ctx.translate(-74, -54);
      ctx.rotate(-0.25);
      ctx.fillStyle = '#d8dfe6';
      ctx.beginPath();
      ctx.moveTo(-7, 20); ctx.lineTo(-5, -96); ctx.lineTo(0, -114); ctx.lineTo(5, -96); ctx.lineTo(7, 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e6b238';
      roundRectPath(ctx, -24, 14, 48, 10, 4); ctx.fill();
      ctx.fillStyle = '#5c3622';
      roundRectPath(ctx, -5, 24, 10, 28, 3); ctx.fill();
      break;
    case 'guanyu_blade':
      ctx.translate(-86, -66);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#5c3622';
      roundRectPath(ctx, -5, -70, 10, 160, 4); ctx.fill();
      ctx.fillStyle = '#c8d6de';
      ctx.beginPath();
      ctx.moveTo(-4, -68);
      ctx.quadraticCurveTo(36, -98, 22, -138);
      ctx.lineTo(-8, -114);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d93d2b';
      ctx.beginPath();
      ctx.arc(-4, -68, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'spear':
      ctx.translate(-80, -64);
      ctx.rotate(-0.2);
      ctx.fillStyle = '#6b3e24';
      roundRectPath(ctx, -4, -76, 8, 166, 3); ctx.fill();
      ctx.fillStyle = '#d93d2b';
      ctx.beginPath();
      ctx.ellipse(0, -74, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dde4eb';
      ctx.beginPath();
      ctx.moveTo(-7, -86); ctx.lineTo(0, -124); ctx.lineTo(7, -86);
      ctx.closePath();
      ctx.fill();
      break;
    case 'feather_fan':
      ctx.translate(-68, -68);
      ctx.rotate(-0.4);
      ctx.fillStyle = '#fffdf6';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(-38, -58); ctx.quadraticCurveTo(0, -78, 38, -58);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d9a026';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 22); ctx.lineTo(0, -62);
      ctx.stroke();
      break;
    case 'fan':
      // 精致团扇置于体侧，带木柄与红穗，不再像大喇叭糊在胸口
      ctx.translate(-78, -62);
      ctx.rotate(-0.28);
      ctx.fillStyle = '#7d4f2e';
      roundRectPath(ctx, -3, 24, 6, 30, 2); ctx.fill();
      ctx.fillStyle = '#f7eed8';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d9a43c';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#e04c38';
      ctx.beginPath();
      ctx.arc(7, -6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3b8566';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-14, 10); ctx.quadraticCurveTo(0, 0, 14, 8);
      ctx.stroke();
      break;
    case 'pipa':
      ctx.translate(-38, -56);
      ctx.rotate(-0.45);
      ctx.fillStyle = '#d9943b';
      ctx.beginPath();
      ctx.ellipse(0, 12, 34, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5cf7a';
      ctx.beginPath();
      ctx.ellipse(0, 12, 26, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7d421e';
      roundRectPath(ctx, -7, -62, 14, 44, 3); ctx.fill();
      break;
    case 'gourd':
      ctx.translate(-70, -40);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#e09a38';
      ctx.beginPath();
      ctx.arc(0, 14, 24, 0, Math.PI * 2);
      ctx.arc(0, -14, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d94232';
      ctx.fillRect(-15, -4, 30, 6);
      break;
    case 'imperial_seal':
      ctx.translate(-58, -42);
      ctx.fillStyle = '#f5cf58';
      roundRectPath(ctx, -24, -18, 48, 36, 5); ctx.fill();
      ctx.fillStyle = '#c93b2b';
      roundRectPath(ctx, -16, -10, 32, 20, 3); ctx.fill();
      break;
    case 'bagua':
      ctx.translate(-68, -56);
      ctx.fillStyle = '#f7f0e2';
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c212e';
      ctx.beginPath();
      ctx.arc(0, 0, 34, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -17, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7f0e2';
      ctx.beginPath();
      ctx.arc(0, 17, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d9a026';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'five_stone':
      ctx.translate(-68, -62);
      for (const [ox, oy, col] of [[0, -14, '#e04c38'], [-14, 4, '#4cc2b0'], [14, 4, '#f5cf58'], [0, 14, '#8a68a8']]) {
        ctx.fillStyle = col as string;
        ctx.beginPath();
        ctx.arc(ox as number, oy as number, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'rice_stalk':
      ctx.translate(-68, -52);
      ctx.rotate(-0.2);
      ctx.strokeStyle = '#e6b238';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      for (const a of [-0.3, 0, 0.3]) {
        ctx.beginPath();
        ctx.moveTo(0, 44);
        ctx.quadraticCurveTo(a * 40, -10, a * 90, -56);
        ctx.stroke();
      }
      break;
    case 'rocket':
      ctx.translate(-74, -56);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#f7f0e2';
      ctx.beginPath();
      ctx.ellipse(0, -12, 16, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d94232';
      ctx.beginPath();
      ctx.moveTo(-14, -36); ctx.lineTo(0, -64); ctx.lineTo(14, -36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a75b5';
      ctx.beginPath();
      ctx.arc(0, -14, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'atom':
      ctx.translate(-68, -58);
      ctx.strokeStyle = '#6be5d9';
      ctx.lineWidth = 3;
      for (const r of [0, Math.PI / 3, -Math.PI / 3]) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 34, 13, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#f5cf58';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'nunchaku':
      ctx.translate(-66, -42);
      ctx.fillStyle = '#1c1c1e';
      roundRectPath(ctx, -26, -34, 12, 64, 4); ctx.fill();
      roundRectPath(ctx, 14, -24, 12, 64, 4); ctx.fill();
      ctx.strokeStyle = '#d8dfe6';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-20, -34); ctx.quadraticCurveTo(0, -54, 20, -24);
      ctx.stroke();
      break;
    case 'mic':
      ctx.translate(-64, -52);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#2a2e38';
      roundRectPath(ctx, -5, -10, 10, 62, 4); ctx.fill();
      ctx.fillStyle = '#d8dfe6';
      ctx.beginPath();
      ctx.arc(0, -24, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8c96a6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, -24); ctx.lineTo(18, -24);
      ctx.stroke();
      break;
    case 'stethoscope':
      ctx.strokeStyle = '#2c3d52';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -84, 34, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.fillStyle = '#d8dfe6';
      ctx.beginPath();
      ctx.arc(28, -56, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'compass_ship':
      ctx.translate(-68, -52);
      ctx.strokeStyle = '#d9a026';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 38, Math.sin(a) * 38);
        ctx.stroke();
      }
      break;
    case 'herb_basket':
    case 'tea_basket':
      ctx.translate(-70, -34);
      ctx.fillStyle = '#68a85e';
      ctx.beginPath();
      ctx.ellipse(0, -22, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a452';
      ctx.beginPath();
      ctx.moveTo(-36, -22); ctx.lineTo(-28, 30); ctx.lineTo(28, 30); ctx.lineTo(36, -22);
      ctx.closePath();
      ctx.fill();
      break;
    case 'axe':
    case 'hammer':
      ctx.translate(-72, -52);
      ctx.rotate(-0.32);
      ctx.fillStyle = '#6b3e24';
      roundRectPath(ctx, -5, -48, 10, 96, 4); ctx.fill();
      ctx.fillStyle = prop === 'axe' ? '#7d858c' : '#2a6b5b';
      roundRectPath(ctx, -24, -56, 48, 24, 4); ctx.fill();
      break;
    case 'bronze_vessel':
      ctx.translate(-68, -42);
      ctx.fillStyle = '#2a6b5b';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f5cf58';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 12, 0.3, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'abacus':
      ctx.translate(-64, -36);
      ctx.fillStyle = '#6b3e24';
      roundRectPath(ctx, -38, -22, 76, 44, 4); ctx.fill();
      ctx.fillStyle = '#f5e6c8';
      ctx.fillRect(-30, -14, 60, 28);
      ctx.fillStyle = '#c94232';
      for (const ax of [-20, -6, 8, 22]) {
        ctx.beginPath();
        ctx.arc(ax, -4, 4, 0, Math.PI * 2);
        ctx.arc(ax, 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    default:
      break;
  }
  ctx.restore();
}

export interface RisoPortraitSession {
  plan: ResolvedRisoPlan;
  renderFrame: (ctx: CanvasRenderingContext2D, t?: number) => void;
  /** 仅绘制背景场景层（用于高级卡立体出场三层视差） */
  renderBackground: (ctx: CanvasRenderingContext2D, t?: number) => void;
  /** 仅绘制透明底人物主体层（用于高级卡立体出场三层视差、轮廓光与投影） */
  renderCharacter: (ctx: CanvasRenderingContext2D, t?: number) => void;
}

/**
 * 创建带静态背景离屏缓存的画像渲染会话：
 * resolveRisoPlan 与静态 drawRisoScene 仅执行一次，动画循环每帧只重绘动态人物与稀有度流光。
 */
export function createRisoPortraitSession(card: PersonCard, scale = 1): RisoPortraitSession {
  const plan = resolveRisoPlan(card);
  const w = Math.round(PORTRAIT_W * scale);
  const h = Math.round(PORTRAIT_H * scale);
  let bgCanvas: HTMLCanvasElement | null = null;
  if (typeof document !== 'undefined') {
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const offCtx = off.getContext('2d');
    if (offCtx) {
      offCtx.save();
      if (scale !== 1) offCtx.scale(scale, scale);
      drawRisoScene(offCtx, plan, card.rarity, 0);
      offCtx.restore();
      bgCanvas = off;
    }
  }

  return {
    plan,
    renderFrame(ctx: CanvasRenderingContext2D, t = 0) {
      ctx.clearRect(0, 0, w, h);
      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0);
      }
      ctx.save();
      if (scale !== 1) ctx.scale(scale, scale);
      if (!bgCanvas) {
        drawRisoScene(ctx, plan, card.rarity, t);
      }
      drawRisoCharacter(ctx, plan, t);
      drawRisoPaperGrain(ctx, PORTRAIT_W, PORTRAIT_H);
      drawRisoRarityFinish(ctx, PORTRAIT_W, PORTRAIT_H, card.rarity, t);
      ctx.restore();
    },
    renderBackground(ctx: CanvasRenderingContext2D, t = 0) {
      ctx.clearRect(0, 0, w, h);
      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0);
      }
      ctx.save();
      if (scale !== 1) ctx.scale(scale, scale);
      if (!bgCanvas) {
        drawRisoScene(ctx, plan, card.rarity, t);
      }
      drawRisoPaperGrain(ctx, PORTRAIT_W, PORTRAIT_H);
      ctx.restore();
    },
    renderCharacter(ctx: CanvasRenderingContext2D, t = 0) {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      if (scale !== 1) ctx.scale(scale, scale);
      drawRisoCharacter(ctx, plan, t);
      ctx.restore();
    }
  };
}

export function renderRisoPortrait(
  ctx: CanvasRenderingContext2D,
  card: PersonCard,
  t = 0,
  scale = 1
) {
  const plan = resolveRisoPlan(card);
  const w = Math.round(PORTRAIT_W * scale);
  const h = Math.round(PORTRAIT_H * scale);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  if (scale !== 1) ctx.scale(scale, scale);
  drawRisoScene(ctx, plan, card.rarity, t);
  drawRisoCharacter(ctx, plan, t);
  drawRisoPaperGrain(ctx, PORTRAIT_W, PORTRAIT_H);
  drawRisoRarityFinish(ctx, PORTRAIT_W, PORTRAIT_H, card.rarity, t);
  ctx.restore();
}

