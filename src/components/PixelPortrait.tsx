import React, { useEffect, useRef } from 'react';
import { mulberry32, pickOne } from '../engine/rng';
import { AgeStage, EraId, PersonCard } from '../types/game';
import {
  PortraitStyle,
  applyColorMap,
  drawBorder,
  drawRarityAura,
  drawRarityFrame,
  drawTexture,
  styleForEra
} from './portraitStyle';
import { CareerSetting, careerAppearance, careerSetting, getCareerProfile } from '../data/occupationModel';
import { drawInteriorBackground } from './portraitInterior';
import { Vocation, VOCATION_GARMENTS, classifyVocation, drawVocationBackdrop, drawVocationBody } from './vocation';

interface PixelPortraitProps {
  card: PersonCard;
  animated?: boolean;
  compact?: boolean;
}

const W = 420;
const H = 228;
/** 线稿颜色，随时代画风切换（每帧绘制前设置） */
let INK = '#1d1917';

const mixHex = (a: string, b: string, f: number) => {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((x >> sh) & 255) + (((y >> sh) & 255) - ((x >> sh) & 255)) * f);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

type Biome =
  | 'prehistoric'
  | 'modern'
  | 'modern_rural'
  | 'jiangnan'
  | 'jingchu'
  | 'capital'
  | 'desert'
  | 'mountain'
  | 'snow'
  | 'coast';

type EraCloth =
  | 'prehistoric'
  | 'han_tang'
  | 'song_ming'
  | 'qing'
  | 'republic'
  | 'modern_early'
  | 'contemporary';

type Headgear =
  | 'scholar_cap'
  | 'official_hat'
  | 'helmet'
  | 'headband'
  | 'straw_hat'
  | 'taoist_crown'
  | 'monk'
  | 'high_bun_pin'
  | 'twin_buns'
  | 'boy_bun'
  | 'boy_cloth_band'
  | 'toddler_tuft'
  | 'tiger_cap'
  | 'qing_cap'
  | 'qing_woman'
  | 'republic_hat'
  | 'worker_cap'
  | 'delivery_helmet'
  | 'braids'
  | 'flower_bun'
  | 'cloth_scarf'
  | 'bob_hair'
  | 'twin_tails'
  | 'short_hair'
  | 'sun_hat'
  | 'bone_pin';

type PropKind =
  | 'none'
  | 'scroll'
  | 'fan'
  | 'sword'
  | 'hoe'
  | 'rod'
  | 'gourd'
  | 'abacus'
  | 'lantern'
  | 'axe'
  | 'book'
  | 'pinwheel'
  | 'tanghulu'
  | 'rattle'
  | 'basket'
  | 'firewood'
  | 'flute'
  | 'cane'
  | 'hammer'
  | 'brush'
  | 'medical_bag'
  | 'thread'
  | 'bowl'
  | 'headphones'
  | 'jewel'
  | 'watch';

interface WoodcutPalette {
  sky: string;
  star: string;
  hillFar: string;
  hillNear: string;
  ground: string;
  arch: string;
  accent: string;
  isNight?: boolean;
}

/** 统一收敛为中国传统画册色系（月白/天青/青绿/赭石/宣纸/朱砂，去除刺眼紫粉梦核风） */
const PALETTES: WoodcutPalette[] = [
  // 0 宣纸清昼 × 天青空 × 远黛绿 × 暖米地 × 朱檐
  { sky: '#cde3e0', star: '#f2c14e', hillFar: '#4c8274', hillNear: '#2e5d52', ground: '#f2e8d2', arch: '#b83b2e', accent: '#6fa89b' },
  // 1 宋韵秋山 × 鹅黄天 × 石青峰 × 宣纸地
  { sky: '#efe0b4', star: '#d65a3c', hillFar: '#437396', hillNear: '#294d69', ground: '#f5edd8', arch: '#b94132', accent: '#569c84' },
  // 2 烟雨江南 × 月白青 × 青绿山 × 石青暖地
  { sky: '#d8eae6', star: '#f0cc6c', hillFar: '#3f8470', hillNear: '#275c4d', ground: '#ece5d4', arch: '#39424e', accent: '#d97a6c' },
  // 3 杏花春晓 × 淡杏暖空 × 翠微山 × 温润米地
  { sky: '#f4dfcb', star: '#e88b5a', hillFar: '#4a8576', hillNear: '#2e5c52', ground: '#f5ead6', arch: '#b83c32', accent: '#e3b24c' },
  // 4 旷野暮色 × 远山黛蓝 × 赤赭土丘 × 暖沙地
  { sky: '#36587a', star: '#f7d881', hillFar: '#a85a3a', hillNear: '#753922', ground: '#e6cfa8', arch: '#c95a38', accent: '#7fb5ab', isNight: true },
  // 5 敦煌大漠 × 蜜杏天 × 赭石沙丘 × 暖沙地
  { sky: '#f3d4a4', star: '#d14c34', hillFar: '#c27442', hillNear: '#8f4c24', ground: '#efe0c2', arch: '#32706b', accent: '#58a38f' },
  // 6 北国瑞雪 × 雾霭冰蓝 × 青灰远山 × 皑雪地
  { sky: '#bfd4e6', star: '#fff4c4', hillFar: '#5a7b99', hillNear: '#3a5670', ground: '#eef3f7', arch: '#b53f35', accent: '#6fa896' },
  // 7 江汉晴川 × 浅碧天 × 远岫青 × 浅沙岸
  { sky: '#c9e2e8', star: '#f5c754', hillFar: '#4c7e8c', hillNear: '#2f5966', ground: '#eee6d3', arch: '#b83d2e', accent: '#d9a441' },
  // 8 宫阙晴光 × 景泰浅蓝 × 黛青山 × 汉白玉地
  { sky: '#8ab4d6', star: '#f7d469', hillFar: '#3c6e78', hillNear: '#264d57', ground: '#f3ead6', arch: '#bd3628', accent: '#e6ae3c' },
  // 9 苍山幽谷 × 青岚淡天 × 苍翠山 × 暖宣地
  { sky: '#c6d6df', star: '#f0cd6e', hillFar: '#3d7362', hillNear: '#244d40', ground: '#ede4d1', arch: '#b34634', accent: '#76b3a5' }
];

/** 当代扁平风专用的清爽配色 */
const FLAT_PALETTES: WoodcutPalette[] = [
  { sky: '#ffd8c2', star: '#fff4b8', hillFar: '#8fc9b9', hillNear: '#5aa596', ground: '#fbeee0', arch: '#ef6f5a', accent: '#7fb3e8' },
  { sky: '#bfe3f7', star: '#ffe58a', hillFar: '#9db8e8', hillNear: '#6d8fd6', ground: '#f4f1ea', arch: '#f08a6c', accent: '#f6c35b' },
  { sky: '#e5dcfb', star: '#fff3c4', hillFar: '#b6a6ee', hillNear: '#8a78d6', ground: '#fdf3ea', arch: '#ff8a8a', accent: '#7ad3c0' },
  { sky: '#fff0b8', star: '#ff9f7a', hillFar: '#8fd0a7', hillNear: '#4fae86', ground: '#fff8ea', arch: '#5a87e6', accent: '#ff8fb0' }
];

const GARMENTS_FEMALE = [
  { main: '#f6eef0', trim: '#e04f63', sash: '#f4c542' },
  { main: '#f7b2c4', trim: '#c93850', sash: '#4eb39c' },
  { main: '#72c7ba', trim: '#1f6e64', sash: '#f5d259' },
  { main: '#fce08b', trim: '#d6563c', sash: '#2767a6' },
  { main: '#c2b4f2', trim: '#5f4bb0', sash: '#f79ab5' },
  { main: '#e65a6e', trim: '#fae19c', sash: '#2c7a7b' }
];

const GARMENTS_MALE = [
  { main: '#245896', trim: '#f0cf7b', sash: '#cc4b37' },
  { main: '#30735b', trim: '#f2d98d', sash: '#d45a3b' },
  { main: '#f4efe2', trim: '#294d78', sash: '#c94738' },
  { main: '#b84937', trim: '#f5d57a', sash: '#233c5e' },
  { main: '#464f61', trim: '#d8b467', sash: '#d1533b' },
  { main: '#7c5338', trim: '#e8c47a', sash: '#2e6f63' }
];

const GARMENTS_BOY_LABOR = [
  { main: '#8a6f52', trim: '#523e2b', sash: '#3e5c76' },
  { main: '#5d7385', trim: '#364654', sash: '#8f5a38' },
  { main: '#7a705c', trim: '#4a4235', sash: '#9c4e35' },
  { main: '#4e6b5c', trim: '#2e4238', sash: '#a8743a' }
];

/** 根据抽到时的年份（currentYear）推算当前实际所处朝代，避免跨朝代人穿着出生时的旧朝服饰 */
function effectiveEraOf(card: PersonCard): { eraId: EraId; year: number } {
  if (card.eraId === 'prehistoric') return { eraId: 'prehistoric', year: card.year };
  const y = card.currentYear ?? card.year;
  if (y >= 2000) return { eraId: 'contemporary', year: y };
  if (y >= 1949) return { eraId: 'modern_early', year: y };
  if (y >= 1912) return { eraId: 'republic', year: y };
  if (y >= 1644) return { eraId: 'qing', year: y };
  if (y >= 1368) return { eraId: 'ming', year: y };
  if (y >= 960) return { eraId: 'song_yuan', year: y };
  if (y >= 907) return { eraId: 'wudai', year: y };
  if (y >= 581) return { eraId: 'sui_tang', year: y };
  if (y >= 220) return { eraId: 'weijin', year: y };
  if (y >= -221) return { eraId: 'qin_han', year: y };
  if (y >= -770) return { eraId: 'chunqiu_zhanguo', year: y };
  if (y >= -2070) return { eraId: 'xia_shang_zhou', year: y };
  return { eraId: card.eraId, year: y };
}

function detectEraCloth(eraId: EraId): EraCloth {
  if (eraId === 'prehistoric') return 'prehistoric';
  if (eraId === 'qing') return 'qing';
  if (eraId === 'republic') return 'republic';
  if (eraId === 'modern_early') return 'modern_early';
  if (eraId === 'contemporary') return 'contemporary';
  if (eraId === 'song_yuan' || eraId === 'ming') return 'song_ming';
  return 'han_tang';
}

function detectBiome(card: PersonCard, effectiveEraId: EraId, effectiveYear: number): Biome {
  if (effectiveEraId === 'prehistoric') return 'prehistoric';
  const occ = card.occupation || '';
  const loc = `${card.birthplace} ${card.eraLabel}`;
  if (effectiveYear >= 1950) {
    if (effectiveYear < 1990 && /农|耕|拖拉机|赤脚医生|垦|牧|村|拾柴|放牛|乡下/.test(occ)) {
      return 'modern_rural';
    }
    if (/黑龙江|吉林|辽宁|哈尔滨|沈阳|长春/.test(loc) || card.regionId === 'dongbei') {
      return 'snow';
    }
    if (/敦煌|新疆|甘肃|宁夏|青海|乌鲁木齐|银川|西宁/.test(loc) || card.regionId === 'xibei') {
      return 'desert';
    }
    return 'modern';
  }
  // 优先按具体地名 + regionId 精准对应，避免把湖北江夏等江汉平原画成锯齿高山
  if (/敦煌|西域|新疆|甘肃|宁夏|陕北|河西|青海|蒙古|草原|漠|朔方|榆林|吐鲁番|凉州/.test(loc) || card.regionId === 'xibei') {
    return 'desert';
  }
  if (/黑龙江|吉林|辽宁|哈尔滨|沈阳|长春|塞北|大同|张家口|幽燕/.test(loc) || card.regionId === 'dongbei') {
    return 'snow';
  }
  if (/湖北|湖南|武汉|江夏|武昌|汉口|荆州|襄阳|宜昌|长沙|岳阳|衡阳|荆楚/.test(loc) || card.regionId === 'jingchu') {
    return 'jingchu';
  }
  if (/江南|江苏|浙江|苏州|杭州|无锡|南京|徽|安徽|上海|绍兴|嘉兴|湖州|扬州|太湖|闽|福建|福州/.test(loc) || card.regionId === 'jiangnan') {
    return 'jiangnan';
  }
  if (/广东|广西|海南|台湾|香港|澳门|泉州|厦门|潮州|广州|深圳|青岛|烟台|威海|宁波|温州|岭南|南海/.test(loc) || card.regionId === 'lingnan' || card.regionId === 'gangaotai') {
    return 'coast';
  }
  if (/四川|巴蜀|成都|重庆|云南|贵州|西藏|青藏|三峡|巫山|蜀|滇/.test(loc) || card.regionId === 'bashu' || card.regionId === 'yungui') {
    return 'mountain';
  }
  if (/长安|洛阳|开封|北京|咸阳|西安|郑州|关中|中原|河南|京师|邯郸|济南|曲阜/.test(loc) || card.regionId === 'zhongyuan' || card.regionId === 'guanzhong' || card.regionId === 'qilu' || card.regionId === 'yanzhao') {
    return 'capital';
  }
  return 'capital';
}

function pickPaletteForBiome(biome: Biome, card: PersonCard, rng: () => number): WoodcutPalette {
  const isChildLike = card.ageStage === 'infant' || card.ageStage === 'child';
  const map: Record<Biome, number[]> = {
    prehistoric: [5, 1, 4],
    modern: [0, 3, 7, 8],
    modern_rural: [1, 3, 0],
    jiangnan: [2, 0, 3],
    jingchu: [7, 2, 0],
    capital: [8, 1, 3],
    desert: [5, 1, 4],
    mountain: [9, 2, 0],
    snow: [6, 0, 9],
    coast: [7, 8, 3]
  };
  let choices = map[biome];
  // 幼童和儿童绝不给黑夜星空盘，保持明朗清透的白天/晨光画册感
  if (isChildLike) {
    const daytime = choices.filter((i) => !PALETTES[i].isNight);
    if (daytime.length > 0) choices = daytime;
  }
  return PALETTES[choices[Math.floor(rng() * choices.length)]];
}

function pickHeadgearAndProp(card: PersonCard, biome: Biome, eraCloth: EraCloth, rng: () => number): {
  headgear: Headgear;
  prop: PropKind;
  hasGlasses: boolean;
} {
  const isFemale = card.gender === '女';
  const occ = card.occupation || '';
  const stage = card.ageStage || 'adult';
  const isToddler = card.ageMonths < 72; // 2~5 岁幼童

  const career = !card.isFamous && stage !== 'child' && stage !== 'infant'
    ? careerAppearance(occ, eraCloth === 'modern_early' || eraCloth === 'contemporary' || eraCloth === 'republic', card.occupationCategory) : null;
  if (career) {
    const modern = eraCloth === 'modern_early' || eraCloth === 'contemporary' || eraCloth === 'republic';
    let headgear: Headgear = modern ? (isFemale ? 'bob_hair' : 'short_hair') : (isFemale ? 'high_bun_pin' : 'scholar_cap');
    if (eraCloth === 'prehistoric') headgear = 'bone_pin';
    else if (['craft', 'industry', 'farmer', 'water', 'traveler'].includes(career.vocation)) headgear = modern ? 'worker_cap' : isFemale ? 'cloth_scarf' : 'headband';
    else if (career.vocation === 'military') headgear = modern ? 'worker_cap' : 'helmet';
    else if (career.vocation === 'official' && !modern) headgear = 'official_hat';
    else if (career.vocation === 'religious' && !modern) headgear = /僧|佛|经/.test(occ) ? 'monk' : 'taoist_crown';
    if (/外卖|骑手/.test(occ)) headgear = 'delivery_helmet';
    return { headgear, prop: career.prop, hasGlasses: modern && ['scholar', 'doctor', 'office'].includes(career.vocation) && rng() < 0.6 };
  }

  if (eraCloth === 'prehistoric') {
    return {
      headgear: isToddler ? (isFemale ? 'twin_buns' : 'toddler_tuft') : 'bone_pin',
      prop: isToddler ? 'none' : rng() < 0.7 ? 'axe' : 'none',
      hasGlasses: false
    };
  }

  // ---- 幼童（2~5岁）与学童（6~12岁）：严格按性别、年代、身份区分 ----
  if (stage === 'child') {
    if (eraCloth === 'modern_early' || eraCloth === 'contemporary') {
      const hg: Headgear = isFemale
        ? pickOne(['twin_tails', 'bob_hair'], rng)
        : 'short_hair';
      const prop: PropKind = isToddler
        ? pickOne(['pinwheel', 'rattle', 'none'], rng)
        : /学|书|童|小学|中学/.test(occ)
          ? 'book'
          : pickOne(['pinwheel', 'book', 'none'], rng);
      return { headgear: hg, prop, hasGlasses: !isToddler && rng() < 0.12 };
    }
    if (eraCloth === 'qing') {
      const hg: Headgear = isFemale
        ? 'twin_buns'
        : isToddler
          ? pickOne(['tiger_cap', 'toddler_tuft'], rng)
          : /拾柴|放牛|农|樵/.test(occ)
            ? 'boy_cloth_band'
            : 'qing_cap';
      const prop: PropKind = isToddler
        ? pickOne(['rattle', 'pinwheel', 'tanghulu'], rng)
        : /拾柴|樵/.test(occ)
          ? 'firewood'
          : /放牛|牧/.test(occ)
            ? 'flute'
            : /私塾|书|学/.test(occ)
              ? 'scroll'
              : /菜|采/.test(occ)
                ? 'basket'
                : pickOne(['tanghulu', 'pinwheel', 'scroll'], rng);
      return { headgear: hg, prop, hasGlasses: false };
    }
    // 古代 & 民国儿童：男童绝不画女娃双丸子，按学童/劳作/幼童区分发型与道具
    const hg: Headgear = isFemale
      ? eraCloth === 'republic'
        ? pickOne(['braids', 'bob_hair'], rng)
        : 'twin_buns'
      : isToddler
        ? pickOne(['tiger_cap', 'toddler_tuft'], rng)
        : eraCloth === 'republic'
          ? 'short_hair'
          : /拾柴|放牛|农|樵/.test(occ)
            ? 'boy_cloth_band'
            : 'boy_bun';
    let prop: PropKind;
    if (isToddler) {
      prop = pickOne(['rattle', 'pinwheel', 'tanghulu', 'none'], rng);
    } else if (/拾柴|樵/.test(occ)) {
      prop = 'firewood';
    } else if (/放牛|牧/.test(occ)) {
      prop = 'flute';
    } else if (/农|菜|采/.test(occ)) {
      prop = 'basket';
    } else if (/书|学|诗|私塾|弟子/.test(occ)) {
      prop = 'scroll';
    } else {
      prop = pickOne(['pinwheel', 'tanghulu', 'none'], rng);
    }
    return { headgear: hg, prop, hasGlasses: false };
  }

  // ---- 近现代（1949+）青少年/成年/老年 ----
  if (eraCloth === 'modern_early' || eraCloth === 'contemporary') {
    if (/外卖|骑手/.test(occ)) {
      return { headgear: 'delivery_helmet', prop: 'none', hasGlasses: rng() < 0.2 };
    }
    const hasGlasses =
      /师|教授|学者|医|生|作家|设计|工程|科学|软件|研发|数学|物理|天文学|中学|高中|大学/.test(occ) ||
      (stage === 'elder' && rng() < 0.45) ||
      rng() < 0.22;
    if (isFemale) {
      const hg: Headgear =
        eraCloth === 'modern_early'
          ? pickOne(['braids', 'bob_hair', 'worker_cap'], rng)
          : stage === 'teen'
            ? pickOne(['twin_tails', 'bob_hair'], rng)
            : pickOne(['bob_hair', 'sun_hat'], rng);
      const prop: PropKind =
        stage === 'elder' && rng() < 0.4
          ? 'cane'
          : /农|渔|垦/.test(occ)
            ? 'hoe'
            : /医|学|师|中学|高中|大学/.test(occ)
              ? 'book'
              : rng() < 0.45
                ? 'book'
                : 'none';
      return { headgear: hg, prop, hasGlasses };
    }
    const hg: Headgear =
      eraCloth === 'modern_early' && /工|农|拖拉机|铁路|石油|厂|兵/.test(occ)
        ? 'worker_cap'
        : biome === 'coast' && rng() < 0.25
          ? 'sun_hat'
          : 'short_hair';
    const prop: PropKind =
      stage === 'elder' && rng() < 0.45
        ? 'cane'
        : /渔/.test(occ)
          ? 'rod'
          : /农/.test(occ)
            ? 'hoe'
            : /学|师|中学|高中|大学|医|软件|工程/.test(occ)
              ? 'book'
              : rng() < 0.35
                ? 'book'
                : 'none';
    return { headgear: hg, prop, hasGlasses };
  }

  // ---- 民国（1912-1949）----
  if (eraCloth === 'republic') {
    const hasGlasses = /教授|作家|学者|教员|大学|学生|记者|校对|医|建筑|科学家/.test(occ) || rng() < 0.35;
    if (isFemale) {
      const hg: Headgear = stage === 'teen' ? 'braids' : pickOne(['bob_hair', 'braids'], rng);
      const prop: PropKind = /学|教|作家|建筑|医/.test(occ) ? 'book' : pickOne(['fan', 'book', 'none'], rng);
      return { headgear: hg, prop, hasGlasses };
    }
    const hg: Headgear = /教|学者|作家|商|老板|银行|建筑/.test(occ)
      ? pickOne(['republic_hat', 'short_hair'], rng)
      : 'short_hair';
    const prop: PropKind =
      stage === 'elder' && rng() < 0.45
        ? 'cane'
        : /教|学|作家|报|校对|大学/.test(occ)
          ? 'book'
          : pickOne(['book', 'fan', 'none'], rng);
    return { headgear: hg, prop, hasGlasses };
  }

  // ---- 清朝（1644-1911）----
  if (eraCloth === 'qing') {
    if (isFemale) {
      const hg: Headgear = /农|渔|村|织/.test(occ) ? 'cloth_scarf' : pickOne(['qing_woman', 'flower_bun'], rng);
      const prop: PropKind = /诗|词|才女/.test(occ) ? 'fan' : rng() < 0.4 ? 'fan' : 'none';
      return { headgear: hg, prop, hasGlasses: false };
    }
    let headgear: Headgear = 'qing_cap';
    let prop: PropKind = 'none';
    if (/将|军|兵|武|提督/.test(occ)) {
      headgear = 'helmet';
      prop = 'sword';
    } else if (/农|渔|樵|垦/.test(occ)) {
      headgear = 'straw_hat';
      prop = /渔/.test(occ) ? 'rod' : 'hoe';
    } else if (/僧/.test(occ)) {
      headgear = 'monk';
      prop = 'none';
    } else if (/商|票号|掌柜|老板|银楼/.test(occ)) {
      headgear = 'qing_cap';
      prop = 'abacus';
    } else {
      headgear = 'qing_cap';
      prop = stage === 'elder' && rng() < 0.35 ? 'cane' : pickOne(['scroll', 'fan', 'none'], rng);
    }
    return { headgear, prop, hasGlasses: false };
  }

  // ---- 古代（夏商周 ~ 明朝）----
  if (isFemale) {
    let headgear: Headgear;
    if (stage === 'teen') {
      headgear = pickOne(['twin_buns', 'flower_bun'], rng);
    } else if (/农|渔|樵|织|村|采茶/.test(occ)) {
      headgear = rng() < 0.45 ? 'cloth_scarf' : 'flower_bun';
    } else if (/道|医|尼/.test(occ)) {
      headgear = /尼/.test(occ) ? 'monk' : 'high_bun_pin';
    } else {
      headgear = pickOne(['high_bun_pin', 'flower_bun'], rng);
    }

    let prop: PropKind = 'none';
    if (/诗|词|书|画|才女|贵族/.test(occ) || card.isFamous) prop = pickOne(['fan', 'scroll'], rng);
    else if (/医|药/.test(occ)) prop = 'gourd';
    else if (/侠|武|将/.test(occ)) prop = 'sword';
    else if (/采茶|织|农/.test(occ)) prop = 'basket';
    else if (stage === 'elder' && rng() < 0.4) prop = 'cane';
    else if (rng() < 0.4) prop = pickOne(['fan', 'lantern'], rng);

    return { headgear, prop, hasGlasses: false };
  }

  // 古代男性
  let headgear: Headgear = 'scholar_cap';
  let prop: PropKind = 'none';

  if (/将|军|兵|武|侠|刺|骑|校尉|统帅|霸王/.test(occ)) {
    headgear = rng() < 0.6 ? 'helmet' : 'headband';
    prop = 'sword';
  } else if (/皇|帝|王|丞|相|官|御史|尚书|侍郎|刺史|太守|宰/.test(occ)) {
    headgear = 'official_hat';
    prop = rng() < 0.65 ? 'scroll' : 'fan';
  } else if (/僧|禅|和尚|法师/.test(occ)) {
    headgear = 'monk';
    prop = 'scroll';
  } else if (/道|术士|隐士/.test(occ)) {
    headgear = 'taoist_crown';
    prop = 'gourd';
  } else if (/医|药|郎中/.test(occ)) {
    headgear = pickOne(['scholar_cap', 'taoist_crown'], rng);
    prop = 'gourd';
  } else if (/渔|船|水手|漕运/.test(occ)) {
    headgear = 'straw_hat';
    prop = 'rod';
  } else if (/农|佃|樵|牧|猎|垦/.test(occ)) {
    headgear = 'straw_hat';
    prop = 'hoe';
  } else if (/商|贩|掌柜|货郎|老板/.test(occ)) {
    headgear = 'scholar_cap';
    prop = 'abacus';
  } else if (/诗|词|书|画|儒|秀才|举人|举子|监生|史|学者|先生/.test(occ) || card.isFamous) {
    headgear = pickOne(['scholar_cap', 'official_hat'], rng);
    prop = pickOne(['scroll', 'fan'], rng);
  } else {
    headgear = pickOne(['scholar_cap', 'headband'], rng);
    prop = stage === 'elder' ? 'cane' : pickOne(['none', 'scroll', 'basket'], rng);
  }

  return { headgear, prop, hasGlasses: false };
}

interface ScenePlan {
  setting: CareerSetting;
  style: PortraitStyle;
  effectiveEraId: EraId;
  effectiveYear: number;
  /** 古代男性劳作/拾柴/放牛/工匠短打（上衣下裤分体，而非长袍） */
  isShortTunic: boolean;
  /** 场景左右镜像 */
  flip: boolean;
  /** 人物水平偏移与缩放 */
  figX: number;
  figScale: number;
  fg: Array<{ x: number; y: number; kind: 'grass' | 'stone' | 'flower'; s: number }>;
  /** 职业类别与侧边道具位置 */
  vocation: Vocation;
  sideX: number;
  biome: Biome;
  eraCloth: EraCloth;
  isToddler: boolean;
  pal: WoodcutPalette;
  discX: number;
  discY: number;
  isCrescent: boolean;
  stars: Array<{ x: number; y: number; r: number; phase: number }>;
  clouds: Array<{ baseX: number; y: number; w: number; speed: number }>;
  motes: Array<{ baseX: number; baseY: number; speed: number; phase: number; size: number }>;
  skin: string;
  hair: string;
  garm: { main: string; trim: string; sash: string };
  headgear: Headgear;
  prop: PropKind;
  hasGlasses: boolean;
  beardStyle: 'none' | 'mustache' | 'goatee' | 'long';
  blinkOffset: number;
  tigerCap: boolean;
}

export function buildScenePlan(card: PersonCard): ScenePlan {
  const rng = mulberry32(card.seed ^ 0x9e3779b9);
  const { eraId: effectiveEraId, year: effectiveYear } = effectiveEraOf(card);
  const biome = detectBiome(card, effectiveEraId, effectiveYear);
  const setting = careerSetting(card.occupation, effectiveYear, card.isFamous ? undefined : card.occupationCategory);
  const eraCloth = detectEraCloth(effectiveEraId);
  const style = styleForEra(effectiveEraId);
  let pal = pickPaletteForBiome(biome, card, rng);
  if (style.key === 'flat') pal = FLAT_PALETTES[Math.floor(rng() * FLAT_PALETTES.length)];
  const stage: AgeStage = card.ageStage || 'adult';
  const isToddler = stage === 'child' && card.ageMonths < 72;
  const isFemale = card.gender === '女';
  const isModern = eraCloth === 'modern_early' || eraCloth === 'contemporary';
  const isPrehistoric = eraCloth === 'prehistoric';
  const occ = card.occupation || '';
  const isBoyLabor =
    !isFemale &&
    !isModern &&
    !isPrehistoric &&
    (stage === 'child' || stage === 'teen') &&
    /拾柴|放牛|农|樵|学徒|牧/.test(occ);
  const isShortTunic =
    !isFemale &&
    !isModern &&
    !isPrehistoric &&
    !isToddler &&
    (isBoyLabor || ['craft', 'industry', 'farmer', 'water', 'traveler'].includes(getCareerProfile(occ)?.vocation ?? '') || /拾柴|放牛/.test(occ));

  const discX = 64 + rng() * 292;
  const discY = 40 + rng() * 34;
  const isCrescent = Boolean(pal.isNight) && rng() < 0.4;

  const stars: ScenePlan['stars'] = [];
  const starCount = pal.isNight ? 8 : 0;
  for (let i = 0; i < starCount; i++) {
    const x = 22 + rng() * (W - 44);
    const y = 14 + rng() * 78;
    if (Math.hypot(x - discX, y - discY) > 36) {
      stars.push({ x, y, r: 4 + rng() * 3.5, phase: rng() * Math.PI * 2 });
    }
  }

  const clouds = [0, 1, 2].map((idx) => ({
    baseX: idx * 150 + rng() * 45,
    y: 28 + idx * 19 + rng() * 12,
    w: 42 + rng() * 26,
    speed: 6 + rng() * 6
  }));

  const motes = Array.from({ length: biome === 'snow' ? 16 : 9 }, () => ({
    baseX: 16 + rng() * (W - 32),
    baseY: 20 + rng() * 170,
    speed: 8 + rng() * 10,
    phase: rng() * Math.PI * 2,
    size: 1.6 + rng() * 2
  }));

  const skin = pickOne(['#fceddc', '#fae0c8', '#f2cca8', '#e5b88f', '#d6a074'], rng);
  const hair = stage === 'elder' ? '#dfe5ec' : pickOne(['#1d1816', '#2b221e', '#151419'], rng);
  const garm = isPrehistoric
    ? pickOne(
        [
          { main: '#b88356', trim: '#734a28', sash: '#e6c38c' },
          { main: '#9b6a48', trim: '#523420', sash: '#d9a86c' }
        ],
        rng
      )
    : isBoyLabor
      ? pickOne(GARMENTS_BOY_LABOR, rng)
      : eraCloth === 'modern_early'
        ? pickOne(
            [
              { main: '#3c5d82', trim: '#294361', sash: '#c8452e' },
              { main: '#5b6c57', trim: '#3f4f3c', sash: '#c8452e' },
              { main: '#f0ece0', trim: '#3c5d82', sash: '#c8452e' }
            ],
            rng
          )
        : /外卖|骑手/.test(occ) && isModern
          ? { main: '#f2c230', trim: '#222834', sash: '#e0703a' }
          : isFemale
            ? pickOne(GARMENTS_FEMALE, rng)
            : pickOne(GARMENTS_MALE, rng);

  const { headgear, prop, hasGlasses } = pickHeadgearAndProp(card, biome, eraCloth, rng);

  let beardStyle: ScenePlan['beardStyle'] = 'none';
  if (!isFemale && stage !== 'infant' && stage !== 'child' && stage !== 'teen' && !isModern) {
    if (stage === 'elder') {
      beardStyle = eraCloth === 'republic' ? 'mustache' : rng() < 0.68 ? 'long' : 'goatee';
    } else if (stage === 'adult' && eraCloth !== 'republic' && rng() < 0.45) {
      beardStyle = pickOne(['mustache', 'goatee'], rng);
    }
  }

  // 构图变化：镜像、人物站位、远近；前景小物件替代固定的两个碟子
  const flip = rng() < 0.5;
  const figX = pickOne([-78, -44, 0, 0, 44, 78], rng);
  const figScale = 0.9 + rng() * 0.22;
  const vocation = classifyVocation(card);
  const vocGarments = VOCATION_GARMENTS[vocation];
  const garment = vocGarments && !isPrehistoric && stage !== 'child' && !isBoyLabor ? pickOne(vocGarments, rng) : garm;
  const groundX = 210 + figX;
  const side = figX < 0 ? 1 : figX > 0 ? -1 : rng() < 0.5 ? -1 : 1;
  const sideX = Math.min(W - 58, Math.max(58, groundX + side * 118 * figScale));
  const fg: ScenePlan['fg'] = [];
  const fgCount = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < fgCount; i++) {
    let x = 20 + rng() * (W - 40);
    if (Math.abs(x - (210 + figX)) < 46) x = (x + 140) % (W - 30);
    fg.push({
      x,
      y: 176 + rng() * 40,
      kind: pickOne(['grass', 'grass', 'stone', 'flower'] as const, rng),
      s: 0.7 + rng() * 0.6
    });
  }

  return {
    style,
    setting,
    effectiveEraId,
    effectiveYear,
    isShortTunic,
    flip,
    figX,
    figScale,
    fg: setting === 'outdoor' ? fg : [],
    vocation,
    sideX,
    biome,
    eraCloth,
    isToddler,
    pal,
    discX,
    discY,
    isCrescent,
    stars,
    clouds,
    motes,
    skin,
    hair,
    garm: garment,
    headgear,
    prop,
    hasGlasses,
    beardStyle,
    blinkOffset: rng() * 3.5,
    tigerCap: stage === 'infant' && rng() < 0.55
  };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  angle = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
  ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
  ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
  ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWoodcutCloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 248, 232, 0.26)';
  ctx.strokeStyle = 'rgba(29, 25, 23, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - 6, w, 12, 6);
  ctx.arc(x - w * 0.16, y - 6, 8, Math.PI, 0);
  ctx.arc(x + w * 0.14, y - 8, 10, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBiomeTerrainAndLandmarks(
  ctx: CanvasRenderingContext2D,
  biome: Biome,
  pal: WoodcutPalette,
  t: number,
  vocation: Vocation
) {
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;

  if (biome === 'desert') {
    // 大漠连绵沙丘
    ctx.fillStyle = pal.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 162);
    ctx.quadraticCurveTo(85, 100, 190, 138);
    ctx.quadraticCurveTo(295, 166, W, 102);
    ctx.lineTo(W, 164);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 远景烽火台 / 毡房
    ctx.fillStyle = pal.arch;
    ctx.beginPath();
    ctx.moveTo(334, 160);
    ctx.lineTo(342, 114);
    ctx.lineTo(378, 114);
    ctx.lineTo(386, 160);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(338, 106, 44, 10);
    ctx.strokeRect(338, 106, 44, 10);

    // 左侧胡杨树
    ctx.strokeStyle = '#5e3c22';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(56, 160);
    ctx.lineTo(56, 124);
    ctx.moveTo(56, 138);
    ctx.lineTo(42, 126);
    ctx.moveTo(56, 134);
    ctx.lineTo(70, 122);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#e8b038';
    ctx.beginPath();
    ctx.arc(42, 120, 11, 0, Math.PI * 2);
    ctx.arc(70, 118, 11, 0, Math.PI * 2);
    ctx.arc(56, 112, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (biome === 'coast') {
    // 远海岛礁
    ctx.fillStyle = pal.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 140);
    ctx.quadraticCurveTo(60, 104, 120, 140);
    ctx.lineTo(W, 140);
    ctx.lineTo(W, 162);
    ctx.lineTo(0, 162);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 碧蓝海浪条
    ctx.fillStyle = '#1f70a8';
    ctx.fillRect(0, 136, W, 26);
    ctx.strokeRect(0, 136, W, 26);

    // 白色波纹
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    for (let wx = 18; wx < W - 20; wx += 48) {
      const shift = Math.sin(t * 2 + wx) * 5;
      ctx.beginPath();
      ctx.moveTo(wx + shift, 148);
      ctx.quadraticCurveTo(wx + 12 + shift, 144, wx + 24 + shift, 148);
      ctx.stroke();
    }

    // 右侧中式福船帆影
    const boatY = 136 + Math.sin(t * 1.8) * 2;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#8c4e32';
    ctx.beginPath();
    ctx.moveTo(318, boatY);
    ctx.lineTo(382, boatY);
    ctx.lineTo(372, boatY + 12);
    ctx.lineTo(328, boatY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff3d4';
    ctx.beginPath();
    ctx.moveTo(350, boatY - 46);
    ctx.lineTo(376, boatY - 8);
    ctx.lineTo(350, boatY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 左侧海滨椰树/榕树
    ctx.fillStyle = '#2d8a68';
    ctx.beginPath();
    ctx.arc(44, 126, 18, 0, Math.PI * 2);
    ctx.arc(62, 132, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // 通用远近青山剪影（江南、京城、山地、雪峰、远古、现代）
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 165);
  if (biome === 'mountain') {
    ctx.lineTo(0, 96);
    ctx.lineTo(42, 62);
    ctx.lineTo(84, 112);
    ctx.lineTo(126, 78);
    ctx.lineTo(174, 140);
    ctx.lineTo(270, 138);
    ctx.lineTo(324, 66);
    ctx.lineTo(374, 108);
    ctx.lineTo(W, 68);
  } else {
    ctx.lineTo(0, 82);
    ctx.quadraticCurveTo(58, 98, 92, 144);
    ctx.quadraticCurveTo(155, 160, 210, 148);
    ctx.quadraticCurveTo(280, 136, 326, 112);
    ctx.quadraticCurveTo(372, 72, W, 64);
  }
  ctx.lineTo(W, 165);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (biome === 'snow') {
    // 山顶皑皑雪冠
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 82);
    ctx.lineTo(34, 89);
    ctx.lineTo(24, 102);
    ctx.lineTo(10, 95);
    ctx.lineTo(0, 104);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(356, 86);
    ctx.quadraticCurveTo(388, 68, W, 64);
    ctx.lineTo(W, 84);
    ctx.lineTo(378, 79);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 165);
  ctx.lineTo(0, 122);
  ctx.quadraticCurveTo(52, 134, 86, 164);
  ctx.lineTo(318, 164);
  ctx.quadraticCurveTo(366, 124, W, 114);
  ctx.lineTo(W, 165);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (biome === 'prehistoric') {
    // 远古岩洞 + 摇曳篝火
    ctx.fillStyle = '#5c4132';
    ctx.beginPath();
    ctx.arc(366, 160, 42, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#261b15';
    ctx.beginPath();
    ctx.arc(366, 160, 24, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    const swayX = Math.sin(t * 7.5) * 4.5;
    const tipY = 128 + Math.cos(t * 9.2) * 3.5;
    ctx.fillStyle = '#f26a2e';
    ctx.beginPath();
    ctx.moveTo(355, 160);
    ctx.quadraticCurveTo(364 + swayX, tipY, 377, 160);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd95e';
    ctx.beginPath();
    ctx.moveTo(361, 160);
    ctx.quadraticCurveTo(366 + swayX * 0.6, tipY + 12, 371, 160);
    ctx.closePath();
    ctx.fill();

    // 左侧巨石图腾
    ctx.fillStyle = '#8b7968';
    ctx.beginPath();
    ctx.roundRect(40, 124, 24, 36, [8, 8, 2, 2]);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (biome === 'modern') {
    ctx.fillStyle = pal.arch;
    ctx.fillRect(324, 100, 58, 62);
    ctx.strokeRect(324, 100, 58, 62);
    let idx = 0;
    for (let wy = 108; wy < 150; wy += 14) {
      for (let wx = 334; wx < 372; wx += 15) {
        const lit = Math.sin(t * 1.9 + idx * 1.73) > -0.35;
        ctx.fillStyle = lit ? '#ffe994' : '#b88f46';
        ctx.fillRect(wx, wy, 8, 8);
        ctx.strokeRect(wx, wy, 8, 8);
        idx += 1;
      }
    }
    // 左侧城市剪影楼宇
    ctx.fillStyle = '#334d6e';
    ctx.fillRect(32, 114, 28, 46);
    ctx.strokeRect(32, 114, 28, 46);
    ctx.fillStyle = '#ffe994';
    ctx.fillRect(40, 124, 6, 6);
    ctx.fillRect(50, 124, 6, 6);
    ctx.fillRect(40, 138, 6, 6);
    return;
  }

  if (biome === 'modern_rural') {
    // 1950-1985 乡村红砖瓦房 + 农田绿树
    ctx.fillStyle = '#c46347';
    ctx.fillRect(322, 124, 68, 36);
    ctx.strokeRect(322, 124, 68, 36);
    ctx.fillStyle = '#4c5664';
    ctx.beginPath();
    ctx.moveTo(314, 124);
    ctx.lineTo(356, 104);
    ctx.lineTo(398, 124);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff1c9';
    ctx.fillRect(334, 134, 12, 12);
    ctx.strokeRect(334, 134, 12, 12);
    ctx.fillRect(362, 134, 12, 12);
    ctx.strokeRect(362, 134, 12, 12);
    // 左侧村口大树
    ctx.fillStyle = '#468259';
    ctx.beginPath();
    ctx.arc(48, 126, 18, 0, Math.PI * 2);
    ctx.arc(66, 132, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (biome === 'jingchu') {
    // 荆楚江汉：大江烟波 + 飞檐江阁（黄鹤楼意象）+ 远帆芦苇
    ctx.fillStyle = '#538fa6';
    ctx.fillRect(0, 142, W, 18);
    ctx.strokeRect(0, 142, W, 18);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.4;
    for (let wx = 20; wx < W - 20; wx += 54) {
      const shift = Math.sin(t * 1.6 + wx) * 4;
      ctx.beginPath();
      ctx.moveTo(wx + shift, 151);
      ctx.quadraticCurveTo(wx + 12 + shift, 148, wx + 24 + shift, 151);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    // 右侧重檐江阁
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(330, 108, 52, 42);
    ctx.strokeRect(330, 108, 52, 42);
    ctx.fillStyle = '#d99e32';
    for (const [ey, ew] of [[108, 36], [126, 40]] as const) {
      ctx.beginPath();
      ctx.moveTo(356 - ew, ey);
      ctx.quadraticCurveTo(356, ey - 14, 356 + ew, ey);
      ctx.lineTo(356 + ew - 10, ey - 10);
      ctx.lineTo(356 - ew + 10, ey - 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // 左侧江岸小帆
    const sailY = 142 + Math.sin(t * 1.5) * 1.5;
    ctx.fillStyle = '#fff5dc';
    ctx.beginPath();
    ctx.moveTo(56, sailY - 26);
    ctx.lineTo(72, sailY - 4);
    ctx.lineTo(56, sailY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (biome === 'jiangnan') {
    // 右侧粉墙黛瓦徽派民居
    ctx.fillStyle = '#fdfaf0';
    ctx.fillRect(322, 116, 66, 44);
    ctx.strokeRect(322, 116, 66, 44);
    ctx.fillStyle = '#2d323b';
    ctx.beginPath();
    ctx.moveTo(314, 118);
    ctx.lineTo(355, 98);
    ctx.lineTo(396, 118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 拱门窗
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(355, 138, 9, Math.PI, 0);
    ctx.lineTo(364, 160);
    ctx.lineTo(346, 160);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 左侧江南拱桥
    ctx.fillStyle = '#d8d0c0';
    ctx.beginPath();
    ctx.moveTo(22, 160);
    ctx.quadraticCurveTo(64, 124, 108, 160);
    ctx.lineTo(84, 160);
    ctx.quadraticCurveTo(64, 144, 46, 160);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (biome === 'capital') {
    const isPalace = vocation === 'royal' || vocation === 'official';
    if (isPalace) {
      // 皇室/官宦：飞檐红墙宫阙
      ctx.fillStyle = pal.arch;
      ctx.fillRect(318, 118, 72, 42);
      ctx.strokeRect(318, 118, 72, 42);
      ctx.fillStyle = '#e8b638';
      ctx.beginPath();
      ctx.moveTo(306, 118);
      ctx.quadraticCurveTo(354, 104, 402, 118);
      ctx.lineTo(386, 102);
      ctx.lineTo(322, 102);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const lampSway = Math.sin(t * 2.4) * 2;
      ctx.fillStyle = '#ff5940';
      ctx.beginPath();
      ctx.ellipse(326 + lampSway, 130, 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // 普通中原/北方百姓：青砖灰瓦北方院落 + 树影
      ctx.fillStyle = '#e6decb';
      ctx.fillRect(322, 122, 66, 38);
      ctx.strokeRect(322, 122, 66, 38);
      ctx.fillStyle = '#5a636e';
      ctx.beginPath();
      ctx.moveTo(312, 124);
      ctx.lineTo(355, 104);
      ctx.lineTo(398, 124);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 格栅木窗
      ctx.fillStyle = '#9c6e44';
      ctx.fillRect(334, 134, 14, 14);
      ctx.strokeRect(334, 134, 14, 14);
      ctx.fillRect(362, 134, 14, 14);
      ctx.strokeRect(362, 134, 14, 14);
    }
    return;
  }

  if (biome === 'mountain') {
    // 右侧青瓦古塔
    ctx.fillStyle = '#e8dec6';
    ctx.fillRect(340, 102, 32, 58);
    ctx.strokeRect(340, 102, 32, 58);
    ctx.fillStyle = pal.arch;
    for (const ty of [102, 122, 142]) {
      ctx.beginPath();
      ctx.moveTo(332, ty);
      ctx.lineTo(356, ty - 10);
      ctx.lineTo(380, ty);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // 左侧翠竹
    ctx.strokeStyle = '#2d7a4f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(48, 160);
    ctx.lineTo(54, 106);
    ctx.moveTo(64, 160);
    ctx.lineTo(68, 116);
    ctx.stroke();
    return;
  }

  // snow: 雪檐木屋 + 青松
  ctx.fillStyle = pal.arch;
  ctx.fillRect(330, 116, 54, 44);
  ctx.strokeRect(330, 116, 54, 44);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(322, 118);
  ctx.lineTo(357, 98);
  ctx.lineTo(392, 118);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawScenery(ctx: CanvasRenderingContext2D, plan: ScenePlan, t: number) {
  if (plan.setting !== 'outdoor') { drawInteriorBackground(ctx, plan, INK); return; }
  const { biome, pal, discX, discY, isCrescent, stars, clouds, motes } = plan;

  const { style } = plan;
  if (style.sky === 'airbrush' || style.sky === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, pal.sky);
    g.addColorStop(1, mixHex(pal.sky, '#ffffff', style.sky === 'airbrush' ? 0.7 : 0.5));
    ctx.fillStyle = g;
  } else ctx.fillStyle = pal.sky;
  ctx.fillRect(0, 0, W, H);
  if (style.sky === 'rays') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 236, 190, 0.38)';
    const rot = t * 0.05;
    for (let i = 0; i < 18; i += 2) {
      const a0 = rot + (i / 18) * Math.PI * 2;
      const a1 = rot + ((i + 1) / 18) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(discX, discY);
      ctx.lineTo(discX + Math.cos(a0) * 520, discY + Math.sin(a0) * 520);
      ctx.lineTo(discX + Math.cos(a1) * 520, discY + Math.sin(a1) * 520);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 日月圆盘 + 脉动光晕
  const discFloatY = discY + Math.sin(t * 1.1) * 2.2;
  const discColor = pal.sky === '#f2c94c' ? '#d94836' : pal.star;
  const haloR = 31 + Math.sin(t * 1.8) * 3;

  ctx.save();
  ctx.globalAlpha = 0.24 + Math.sin(t * 1.8) * 0.06;
  ctx.fillStyle = discColor;
  ctx.beginPath();
  ctx.arc(discX, discFloatY, haloR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = discColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(discX, discFloatY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isCrescent) {
    ctx.fillStyle = pal.sky;
    ctx.beginPath();
    ctx.arc(discX + 9, discFloatY - 4, 19, 0, Math.PI * 2);
    ctx.fill();
  }

  // 飘浮云气
  for (const cl of style.clouds ? clouds : []) {
    const cx = ((cl.baseX + t * cl.speed) % (W + 120)) - 60;
    drawWoodcutCloud(ctx, cx, cl.y, cl.w);
  }

  // 闪烁四角星
  for (const st of style.stars ? stars : []) {
    const pulse = 0.78 + 0.26 * Math.sin(t * 2.2 + st.phase);
    const rot = Math.sin(t * 0.9 + st.phase) * 0.16;
    drawFourPointStar(ctx, st.x, st.y, st.r * pulse, pal.star, rot);
  }

  // 地域景观
  drawBiomeTerrainAndLandmarks(ctx, biome, pal, t, plan.vocation);

  if (style.sky === 'mist') {
    // 宋画留白：山腰云雾
    for (const [y, hgt] of [[104, 26], [138, 22]]) {
      const g = ctx.createLinearGradient(0, y - hgt, 0, y + hgt);
      g.addColorStop(0, 'rgba(250, 244, 228, 0)');
      g.addColorStop(0.5, 'rgba(250, 244, 228, 0.5)');
      g.addColorStop(1, 'rgba(250, 244, 228, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y - hgt, W, hgt * 2);
    }
  }

  // 前景地面/案台
  ctx.fillStyle = pal.ground;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.fillRect(0, 160, W, H - 160);
  ctx.beginPath();
  ctx.moveTo(0, 160);
  ctx.lineTo(W, 160);
  ctx.stroke();

  if (biome === 'jiangnan') {
    // 江南荷塘与碧水纹
    ctx.fillStyle = '#4794a8';
    ctx.beginPath();
    ctx.ellipse(98, 196, 56, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5ab879';
    ctx.beginPath();
    ctx.ellipse(84, 194, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f994b4';
    ctx.beginPath();
    ctx.arc(114, 190, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const item of plan.fg) drawForeground(ctx, item, pal);

  // 雪花或花瓣微尘
  ctx.save();
  for (const m of motes) {
    if (biome === 'snow') {
      const py = (m.baseY + t * m.speed * 1.4) % H;
      const px = m.baseX + Math.sin(t * 1.6 + m.phase) * 10;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(px, py, m.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const progress = ((t * m.speed + m.phase * 25) % 140) / 140;
      const mx = m.baseX + Math.sin(t * 1.4 + m.phase) * 9;
      const my = m.baseY - progress * 48;
      ctx.fillStyle = `rgba(255, 249, 224, ${(0.55 * (1 - progress)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawForeground(
  ctx: CanvasRenderingContext2D,
  item: ScenePlan['fg'][number],
  pal: WoodcutPalette
) {
  const { x, y, s } = item;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  if (item.kind === 'stone') {
    ctx.fillStyle = pal.hillFar;
    ctx.beginPath();
    ctx.ellipse(x, y, 15 * s, 8 * s, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'flower') {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 3, y - 10 * s, x + 1, y - 18 * s);
    ctx.stroke();
    ctx.fillStyle = pal.arch;
    ctx.beginPath();
    ctx.arc(x + 1, y - 20 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = pal.hillNear;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (const dx of [-6, -2, 2, 6]) {
      ctx.moveTo(x + dx * s, y);
      ctx.quadraticCurveTo(x + dx * s * 1.4, y - 8 * s, x + dx * s * 2.2, y - (12 + Math.abs(dx)) * s);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawProp(ctx: CanvasRenderingContext2D, prop: PropKind, pal: WoodcutPalette, t: number) {
  if (['thread', 'bowl', 'headphones', 'jewel', 'watch'].includes(prop)) {
    ctx.save(); ctx.lineWidth = 1.8; ctx.strokeStyle = INK;
    if (prop === 'thread') {
      ctx.fillStyle = '#e8d6b0'; ctx.beginPath(); ctx.ellipse(27, -26, 13, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#b8325a'; ctx.beginPath(); ctx.moveTo(20, -33); ctx.lineTo(33, -20); ctx.moveTo(20, -20); ctx.lineTo(33, -33); ctx.stroke();
      ctx.strokeStyle = '#768a94'; ctx.beginPath(); ctx.moveTo(24, -23); ctx.lineTo(39, -43); ctx.stroke();
    } else if (prop === 'bowl') {
      ctx.fillStyle = '#a96d49'; ctx.beginPath(); ctx.moveTo(11, -30); ctx.quadraticCurveTo(16, -9, 28, -11); ctx.quadraticCurveTo(40, -10, 44, -30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(27, -30, 16, 4, 0, 0, Math.PI * 2); ctx.fillStyle = '#e2bc8b'; ctx.fill(); ctx.stroke();
    } else if (prop === 'headphones') {
      ctx.strokeStyle = '#354351'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(28, -27, 13, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#354351'; ctx.fillRect(12, -29, 8, 15); ctx.fillRect(36, -29, 8, 15);
    } else if (prop === 'jewel') {
      ctx.fillStyle = '#5c9d88'; ctx.beginPath(); ctx.moveTo(27, -39); ctx.lineTo(40, -25); ctx.lineTo(27, -11); ctx.lineTo(14, -25); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#ead8b0'; ctx.beginPath(); ctx.arc(27, -26, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(27, -34); ctx.lineTo(27, -26); ctx.lineTo(34, -22); ctx.stroke();
    }
    ctx.restore(); return;
  }
  if (prop === 'hammer' || prop === 'brush' || prop === 'medical_bag') {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    if (prop === 'medical_bag') {
      ctx.fillStyle = '#f4f1ea';
      ctx.beginPath(); ctx.roundRect(12, -34, 29, 23, 4); ctx.fill(); ctx.stroke();
      ctx.strokeRect(20, -40, 13, 6);
      ctx.fillStyle = '#c8452e'; ctx.fillRect(24, -30, 5, 15); ctx.fillRect(19, -25, 15, 5);
    } else if (prop === 'hammer') {
      ctx.fillStyle = '#a86e3c'; ctx.fillRect(21, -47, 5, 35); ctx.strokeRect(21, -47, 5, 35);
      ctx.fillStyle = '#8fa3b8'; ctx.fillRect(12, -53, 25, 10); ctx.strokeRect(12, -53, 25, 10);
    } else {
      ctx.fillStyle = '#8a5a3a'; ctx.fillRect(22, -53, 4, 41);
      ctx.fillStyle = '#252122'; ctx.beginPath(); ctx.moveTo(20, -53); ctx.lineTo(24, -64); ctx.lineTo(28, -53); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (prop === 'none') return;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;

  if (prop === 'scroll') {
    ctx.fillStyle = '#fdf6df';
    ctx.beginPath();
    ctx.roundRect(24, -40, 20, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(22, -41, 4, 16);
    ctx.fillRect(42, -41, 4, 16);
  } else if (prop === 'fan') {
    const sway = Math.sin(t * 2.5) * 0.1;
    ctx.translate(28, -28);
    ctx.rotate(sway);
    ctx.fillStyle = '#ffe994';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 20, -Math.PI * 0.85, -Math.PI * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'sword') {
    ctx.fillStyle = '#d9e3ee';
    ctx.beginPath();
    ctx.moveTo(30, -14);
    ctx.lineTo(36, -68);
    ctx.lineTo(40, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8b038';
    ctx.fillRect(26, -18, 18, 5);
    ctx.strokeRect(26, -18, 18, 5);
  } else if (prop === 'hoe') {
    ctx.strokeStyle = '#6e4526';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-26, -54);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#6e7b8b';
    ctx.fillRect(-38, -56, 16, 7);
    ctx.strokeRect(-38, -56, 16, 7);
  } else if (prop === 'rod') {
    ctx.strokeStyle = '#6e4526';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(26, -24);
    ctx.quadraticCurveTo(46, -52, 62, -62);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(62, -62);
    ctx.lineTo(62, -18);
    ctx.stroke();
  } else if (prop === 'gourd') {
    ctx.fillStyle = '#e8a838';
    ctx.beginPath();
    ctx.arc(33, -24, 9, 0, Math.PI * 2);
    ctx.arc(33, -37, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'abacus') {
    ctx.fillStyle = '#8b4e2b';
    ctx.fillRect(24, -36, 24, 18);
    ctx.strokeRect(24, -36, 24, 18);
    ctx.fillStyle = '#f5d259';
    ctx.fillRect(28, -32, 16, 3);
    ctx.fillRect(28, -25, 16, 3);
  } else if (prop === 'lantern') {
    const sway = Math.sin(t * 2.6) * 2;
    ctx.strokeStyle = '#4a3222';
    ctx.beginPath();
    ctx.moveTo(26, -24);
    ctx.lineTo(40 + sway, -34);
    ctx.lineTo(40 + sway, -24);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#f2573c';
    ctx.beginPath();
    ctx.ellipse(40 + sway, -16, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'axe') {
    ctx.strokeStyle = '#6e4526';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(26, -12);
    ctx.lineTo(36, -54);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillStyle = '#8d8780';
    ctx.beginPath();
    ctx.moveTo(30, -54);
    ctx.lineTo(48, -48);
    ctx.lineTo(44, -38);
    ctx.lineTo(30, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'book') {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(24, -36, 20, 22);
    ctx.strokeRect(24, -36, 20, 22);
    ctx.fillStyle = '#fff9ee';
    ctx.fillRect(28, -32, 12, 4);
  } else if (prop === 'pinwheel') {
    // 幼童风车
    ctx.strokeStyle = '#6e4526';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(26, -18);
    ctx.lineTo(34, -50);
    ctx.stroke();
    ctx.save();
    ctx.translate(34, -50);
    ctx.rotate(t * 2.4);
    const blades = ['#d94a38', '#f2c14e', '#4c9a84', '#4e7eb8'];
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = blades[i];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10, -4);
      ctx.lineTo(6, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else if (prop === 'tanghulu') {
    // 冰糖葫芦
    ctx.strokeStyle = '#7a502c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(26, -18);
    ctx.lineTo(35, -56);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillStyle = '#d63a2f';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(30 + k * 1.4, -34 - k * 6.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (prop === 'rattle') {
    // 拨浪鼓
    ctx.strokeStyle = '#7a502c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(26, -18);
    ctx.lineTo(34, -40);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(34, -44, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d63a2f';
    ctx.beginPath();
    ctx.arc(24, -42, 2.4, 0, Math.PI * 2);
    ctx.arc(44, -46, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'basket') {
    // 采茶/采菜小竹篮
    ctx.fillStyle = '#c99a5b';
    ctx.beginPath();
    ctx.moveTo(22, -26);
    ctx.lineTo(44, -26);
    ctx.lineTo(40, -10);
    ctx.lineTo(26, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(33, -26, 9, Math.PI, 0);
    ctx.stroke();
  } else if (prop === 'firewood') {
    // 拾柴/樵夫怀抱或肩扛的一捆干柴
    ctx.save();
    ctx.translate(32, -26);
    ctx.rotate(-0.32);
    ctx.fillStyle = '#9c6334';
    for (const dy of [-7, -2, 3, 8]) {
      ctx.beginPath();
      ctx.roundRect(-14, dy - 2.5, 28, 5, 2);
      ctx.fill();
      ctx.stroke();
    }
    // 捆柴草绳
    ctx.fillStyle = '#d9b44a';
    ctx.fillRect(-3, -10, 6, 21);
    ctx.strokeRect(-3, -10, 6, 21);
    ctx.restore();
  } else if (prop === 'flute') {
    // 放牛娃竹笛
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#7ea864';
    ctx.translate(28, -26);
    ctx.rotate(-0.55);
    ctx.beginPath();
    ctx.roundRect(-4, -20, 6, 34, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    for (const fy of [-12, -6, 0, 6]) {
      ctx.beginPath();
      ctx.arc(-1, fy, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (prop === 'cane') {
    // 老人木拐杖
    ctx.strokeStyle = '#6b4226';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(32, -46);
    ctx.arc(37, -46, 5, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHeadgear(
  ctx: CanvasRenderingContext2D,
  headgear: Headgear,
  hair: string,
  garmTrim: string,
  isFamous: boolean
) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;

  if (headgear === 'monk') {
    // 戒点
    ctx.fillStyle = '#6e6560';
    ctx.beginPath();
    ctx.arc(-4, -97, 1.2, 0, Math.PI * 2);
    ctx.arc(0, -97, 1.2, 0, Math.PI * 2);
    ctx.arc(4, -97, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (headgear === 'high_bun_pin' || headgear === 'flower_bun') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 22, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(8, -94, 0, -90);
    ctx.quadraticCurveTo(-8, -94, -22, -90);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -112, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (headgear === 'high_bun_pin') {
      ctx.strokeStyle = '#f5c946';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-17, -112);
      ctx.lineTo(17, -112);
      ctx.stroke();
    }
    ctx.fillStyle = '#e04258';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(10, -108, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'twin_buns') {
    // 古代女童/少女双丫髻
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 22, Math.PI * 1.04, Math.PI * 1.96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-17, -104, 8, 0, Math.PI * 2);
    ctx.arc(17, -104, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e84a5f';
    ctx.fillRect(-19, -99, 5, 3);
    ctx.fillRect(14, -99, 5, 3);
  } else if (headgear === 'boy_bun') {
    // 古代男童/私塾小童：干练齐整前发 + 头顶正中单个束发小髻与青布发带
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 22.5, Math.PI * 1.0, Math.PI * 2.0);
    ctx.lineTo(16, -94);
    ctx.lineTo(6, -90);
    ctx.lineTo(0, -95);
    ctx.lineTo(-8, -90);
    ctx.lineTo(-16, -94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 顶髻
    ctx.beginPath();
    ctx.roundRect(-7, -118, 14, 11, 5);
    ctx.fill();
    ctx.stroke();
    // 素青束发带
    ctx.fillStyle = '#3c6e8a';
    ctx.fillRect(-8, -110, 16, 4);
    ctx.strokeRect(-8, -110, 16, 4);
  } else if (headgear === 'boy_cloth_band') {
    // 古代农家/拾柴/放牛男童：利落短发 + 靛青/深褐粗布束额头巾
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 22.5, Math.PI * 1.0, Math.PI * 2.0);
    ctx.lineTo(17, -94);
    ctx.lineTo(7, -89);
    ctx.lineTo(-2, -94);
    ctx.lineTo(-11, -89);
    ctx.lineTo(-17, -94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 粗布头巾（靛青或深褐，绝非女娃红头绳）
    ctx.fillStyle = '#365872';
    ctx.beginPath();
    ctx.roundRect(-22, -101, 44, 7, 2);
    ctx.fill();
    ctx.stroke();
    // 侧边小布结
    ctx.beginPath();
    ctx.moveTo(21, -98);
    ctx.lineTo(27, -102);
    ctx.lineTo(26, -94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'toddler_tuft') {
    // 2~5 岁男幼童：圆润小脑门 + 头顶一撮俏皮冲天小发（非双丸子）
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -94, 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.quadraticCurveTo(6, -98, 0, -94);
    ctx.quadraticCurveTo(-6, -98, -16, -98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -109);
    ctx.quadraticCurveTo(0, -122, 6, -114);
    ctx.quadraticCurveTo(2, -109, 4, -108);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'delivery_helmet') {
    // 当代外卖骑手安全头盔
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.arc(0, -91, 24.5, Math.PI * 0.96, Math.PI * 2.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 护目镜
    ctx.fillStyle = 'rgba(42, 66, 92, 0.72)';
    ctx.beginPath();
    ctx.roundRect(-18, -96, 36, 9, 4);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'tiger_cap') {
    // 幼童虎头帽
    ctx.fillStyle = '#e88b35';
    ctx.beginPath();
    ctx.arc(0, -90, 24, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-16, -109, 6.5, 0, Math.PI * 2);
    ctx.arc(16, -109, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 额头“王”字小纹
    ctx.strokeStyle = '#241b16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-5, -103);
    ctx.lineTo(5, -103);
    ctx.moveTo(-4, -99);
    ctx.lineTo(4, -99);
    ctx.moveTo(0, -103);
    ctx.lineTo(0, -95);
    ctx.stroke();
  } else if (headgear === 'qing_cap') {
    // 清代瓜皮帽
    ctx.fillStyle = '#222834';
    ctx.beginPath();
    ctx.arc(0, -91, 23, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c8342a';
    ctx.beginPath();
    ctx.arc(0, -114, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'qing_woman') {
    // 清代两把头/旗头
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-26, -116, 52, 13, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0536b';
    ctx.beginPath();
    ctx.arc(-14, -109, 4, 0, Math.PI * 2);
    ctx.arc(14, -109, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (headgear === 'republic_hat') {
    // 民国礼帽
    ctx.fillStyle = '#4a433d';
    ctx.beginPath();
    ctx.ellipse(0, -99, 30, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-18, -117, 36, 18, [8, 8, 2, 2]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#26211e';
    ctx.fillRect(-18, -104, 36, 4);
  } else if (headgear === 'worker_cap') {
    // 1950-1980 工人/解放帽
    ctx.fillStyle = '#3c5d82';
    ctx.beginPath();
    ctx.arc(0, -92, 23, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -93, 25, 5, 0, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'braids') {
    // 民国/建国双麻花辫
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const sx of [-22, 22]) {
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(sx, -80 + k * 9, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#d9453b';
      ctx.fillRect(sx - 3, -55, 6, 3);
      ctx.fillStyle = hair;
    }
  } else if (headgear === 'cloth_scarf') {
    ctx.fillStyle = garmTrim;
    ctx.beginPath();
    ctx.arc(0, -88, 23, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'bob_hair' || headgear === 'twin_tails') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 22, Math.PI * 1.0, Math.PI * 2.0);
    ctx.lineTo(14, -93);
    ctx.lineTo(0, -89);
    ctx.lineTo(-14, -93);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (headgear === 'twin_tails') {
      ctx.beginPath();
      ctx.ellipse(-25, -80, 6, 16, 0.25, 0, Math.PI * 2);
      ctx.ellipse(25, -80, 6, 16, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (headgear === 'sun_hat' || headgear === 'straw_hat') {
    ctx.fillStyle = headgear === 'sun_hat' ? '#f5dca8' : '#d6b065';
    ctx.beginPath();
    ctx.ellipse(0, -98, 36, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    if (headgear === 'straw_hat') {
      ctx.moveTo(-22, -98);
      ctx.lineTo(0, -118);
      ctx.lineTo(22, -98);
    } else {
      ctx.arc(0, -100, 18, Math.PI, 0);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'official_hat') {
    ctx.fillStyle = '#1f232b';
    ctx.beginPath();
    ctx.roundRect(-18, -120, 36, 22, [8, 8, 2, 2]);
    ctx.fill();
    ctx.stroke();
    // 乌纱帽双翅
    ctx.beginPath();
    ctx.ellipse(-30, -110, 14, 4, -0.1, 0, Math.PI * 2);
    ctx.ellipse(30, -110, 14, 4, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'helmet') {
    ctx.fillStyle = '#8b95a5';
    ctx.beginPath();
    ctx.arc(0, -92, 24, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d93829';
    ctx.beginPath();
    ctx.ellipse(0, -120, 5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'taoist_crown') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 23, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isFamous ? '#f5c946' : '#5e8b7e';
    ctx.beginPath();
    ctx.roundRect(-10, -122, 20, 16, 4);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'headband') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 23, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d93d2b';
    ctx.fillRect(-22, -98, 44, 7);
    ctx.strokeRect(-22, -98, 44, 7);
  } else if (headgear === 'bone_pin') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 24, Math.PI, 0);
    ctx.lineTo(18, -94);
    ctx.lineTo(6, -88);
    ctx.lineTo(-6, -94);
    ctx.lineTo(-18, -88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5e0';
    ctx.fillRect(-20, -106, 40, 4);
    ctx.strokeRect(-20, -106, 40, 4);
  } else {
    // short_hair or scholar_cap
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 23, Math.PI * 1.0, Math.PI * 2.0);
    ctx.lineTo(18, -95);
    ctx.lineTo(8, -90);
    ctx.lineTo(0, -96);
    ctx.lineTo(-10, -91);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (headgear === 'scholar_cap') {
      ctx.fillStyle = isFamous ? '#f5c946' : '#263854';
      ctx.beginPath();
      ctx.roundRect(-14, -118, 28, 16, 4);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawFigure(ctx: CanvasRenderingContext2D, card: PersonCard, plan: ScenePlan, t: number) {
  const cx = 210;
  const stage: AgeStage = card.ageStage || 'adult';
  const isFemale = card.gender === '女';
  const isModern = plan.eraCloth === 'modern_early' || plan.eraCloth === 'contemporary';
  const isPrehistoric = plan.eraCloth === 'prehistoric';
  const {
    pal,
    skin,
    hair,
    garm,
    headgear,
    prop,
    hasGlasses,
    beardStyle,
    blinkOffset,
    tigerCap,
    isShortTunic
  } = plan;

  const breath = Math.sin(t * 2.2) * 1.6;
  const blinkCycle = (t + blinkOffset) % 3.6;
  const isBlinking = blinkCycle > 3.44;

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // ================= 1. 婴儿 =================
  if (stage === 'infant') {
    const bodyY = 154 + breath;
    const headY = 118 + breath;

    ctx.fillStyle = garm.main;
    ctx.beginPath();
    ctx.ellipse(cx, bodyY, 24, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = garm.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 16, bodyY - 14);
    ctx.lineTo(cx + 16, bodyY + 10);
    ctx.moveTo(cx + 16, bodyY - 14);
    ctx.lineTo(cx - 16, bodyY + 10);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(cx, headY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (tigerCap) {
      ctx.fillStyle = '#eb8d36';
      ctx.beginPath();
      ctx.arc(cx, headY - 4, 21, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - 15, headY - 19, 6, 0, Math.PI * 2);
      ctx.arc(cx + 15, headY - 19, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isFemale) {
      // 女婴小花软帽
      ctx.fillStyle = '#f08098';
      ctx.beginPath();
      ctx.arc(cx, headY - 4, 20.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd966';
      ctx.beginPath();
      ctx.arc(cx, headY - 22, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // 男婴小布帽
      ctx.fillStyle = '#4c7ba8';
      ctx.beginPath();
      ctx.arc(cx, headY - 4, 20.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f0cf7b';
      ctx.beginPath();
      ctx.arc(cx, headY - 23, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(242, 108, 134, 0.52)';
    ctx.beginPath();
    ctx.ellipse(cx - 10, headY + 4, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 10, headY + 4, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isBlinking) {
      ctx.beginPath();
      ctx.moveTo(cx - 10, headY - 2);
      ctx.quadraticCurveTo(cx - 7, headY, cx - 4, headY - 2);
      ctx.moveTo(cx + 4, headY - 2);
      ctx.quadraticCurveTo(cx + 7, headY, cx + 10, headY - 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx - 7, headY - 2, 2, 0, Math.PI * 2);
      ctx.arc(cx + 7, headY - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(cx, headY + 6, 3, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 身高与头身比例：2~5岁幼童更矮更萌，6~12岁学童次之，13~17岁清秀，成年/老年自然
  const { eraCloth, isToddler } = plan;
  const isChild = stage === 'child';
  const scale = isToddler ? 0.68 : isChild ? 0.8 : stage === 'teen' ? 0.91 : 1;
  ctx.translate(cx, 172 + breath);
  ctx.scale(scale, scale);

  // ================= 2. 后发轮廓 =================
  if ((isFemale && headgear !== 'monk' && headgear !== 'braids') || isPrehistoric) {
    ctx.fillStyle = hair;
    ctx.beginPath();
    if (isFemale && !isModern && !isPrehistoric && eraCloth !== 'republic') {
      ctx.ellipse(-22, -88, 12, 18, -0.2, 0, Math.PI * 2);
      ctx.ellipse(22, -88, 12, 18, 0.2, 0, Math.PI * 2);
    } else if (isFemale) {
      ctx.roundRect(-24, -104, 48, 56, 20);
    } else {
      ctx.roundRect(-27, -106, 54, 52, 16);
    }
    ctx.fill();
    ctx.stroke();
  }

  // ================= 3. 身体与分时代服饰 =================
  const shoulderW = isToddler ? 24 : isChild ? (isFemale ? 25 : 28) : isFemale ? 28 : 34;
  const waistW = isToddler ? 20 : isChild ? (isFemale ? 20 : 24) : isFemale ? 20 : 30;
  if (isShortTunic) {
    // 古代男性劳作/拾柴/放牛/工匠短打（裋褐）：粗布短上衣 + 分叉深色裤腿
    ctx.fillStyle = garm.trim;
    // 左裤腿
    ctx.beginPath();
    ctx.roundRect(-waistW + 1, -22, waistW - 3, 22, [0, 0, 3, 3]);
    ctx.fill();
    ctx.stroke();
    // 右裤腿
    ctx.beginPath();
    ctx.roundRect(2, -22, waistW - 3, 22, [0, 0, 3, 3]);
    ctx.fill();
    ctx.stroke();
    // 短上衣
    ctx.fillStyle = garm.main;
    ctx.beginPath();
    ctx.moveTo(-shoulderW, -56);
    ctx.quadraticCurveTo(0, -64, shoulderW, -56);
    ctx.lineTo(waistW + 4, -18);
    ctx.lineTo(-waistW - 4, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 交领粗布领口
    ctx.fillStyle = garm.trim;
    ctx.beginPath();
    ctx.moveTo(-12, -59);
    ctx.lineTo(5, -36);
    ctx.lineTo(12, -59);
    ctx.lineTo(4, -59);
    ctx.lineTo(0, -47);
    ctx.lineTo(-6, -59);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 粗布腰带
    ctx.fillStyle = garm.sash;
    ctx.fillRect(-waistW - 3, -27, (waistW + 3) * 2, 7);
    ctx.strokeRect(-waistW - 3, -27, (waistW + 3) * 2, 7);
  } else {
    ctx.fillStyle = garm.main;
    ctx.beginPath();
    ctx.moveTo(-shoulderW, -56);
    ctx.quadraticCurveTo(0, -64, shoulderW, -56);
    ctx.lineTo(waistW + 8, 0);
    ctx.lineTo(-waistW - 8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = garm.trim;
    if (isToddler && !isModern) {
      // 古代幼童：吉祥小肚兜/盘扣小褂
      ctx.fillStyle = isFemale ? '#e05268' : '#c84836';
      ctx.beginPath();
      ctx.moveTo(-14, -50);
      ctx.lineTo(14, -50);
      ctx.lineTo(18, -22);
      ctx.lineTo(0, -14);
      ctx.lineTo(-18, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (eraCloth === 'qing') {
      // 清代立领大襟马褂 + 盘扣
      ctx.fillRect(-10, -61, 20, 7);
      ctx.strokeRect(-10, -61, 20, 7);
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(0, -10);
      ctx.stroke();
      ctx.fillStyle = garm.sash;
      for (const py of [-46, -36, -26]) {
        ctx.fillRect(-5, py, 10, 2.5);
      }
    } else if (eraCloth === 'republic') {
      // 民国长衫/学生装/立领旗袍
      ctx.fillStyle = isFemale ? '#4f7ea8' : garm.trim;
      ctx.fillRect(-9, -61, 18, 6);
      ctx.strokeRect(-9, -61, 18, 6);
      ctx.beginPath();
      ctx.moveTo(-9, -55);
      ctx.quadraticCurveTo(10, -48, 12, -32);
      ctx.stroke();
    } else if (eraCloth === 'modern_early') {
      // 1949-1999 工装/中山装四兜（学童配红领巾）
      if (isChild) {
        ctx.fillStyle = '#d93829';
        ctx.beginPath();
        ctx.moveTo(-12, -57);
        ctx.lineTo(12, -57);
        ctx.lineTo(0, -40);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeRect(-22, -44, 13, 12);
        ctx.strokeRect(9, -44, 13, 12);
        ctx.beginPath();
        ctx.moveTo(0, -58);
        ctx.lineTo(0, -4);
        ctx.stroke();
      }
    } else if (eraCloth === 'contemporary') {
      // 当代极简休闲衣
      if (isChild) {
        ctx.fillStyle = '#d93829';
        ctx.beginPath();
        ctx.moveTo(-10, -57);
        ctx.lineTo(10, -57);
        ctx.lineTo(0, -42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (isFemale) {
        ctx.fillStyle = garm.sash;
        ctx.beginPath();
        ctx.arc(0, -50, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-12, -59);
        ctx.lineTo(-4, -44);
        ctx.lineTo(0, -52);
        ctx.lineTo(4, -44);
        ctx.lineTo(12, -59);
        ctx.stroke();
      }
    } else if (isFemale) {
      ctx.fillRect(-20, -40, 40, 12);
      ctx.strokeRect(-20, -40, 40, 12);
      ctx.fillStyle = garm.sash;
      ctx.beginPath();
      ctx.moveTo(-8, -28);
      ctx.lineTo(-14, 0);
      ctx.moveTo(8, -28);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.moveTo(-11, -59);
      ctx.lineTo(0, -44);
      ctx.lineTo(11, -59);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // 古代汉唐/宋明交领右衽
      ctx.beginPath();
      ctx.moveTo(-13, -59);
      ctx.lineTo(6, -34);
      ctx.lineTo(13, -59);
      ctx.lineTo(4, -59);
      ctx.lineTo(0, -45);
      ctx.lineTo(-7, -59);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = garm.sash;
      ctx.fillRect(-28, -24, 56, 8);
      ctx.strokeRect(-28, -24, 56, 8);
    }
  }

  if (isPrehistoric) {
    ctx.fillStyle = '#fff6e0';
    for (let tx = -12; tx <= 12; tx += 6) {
      ctx.beginPath();
      ctx.moveTo(tx - 2, -54);
      ctx.lineTo(tx, -45);
      ctx.lineTo(tx + 2, -54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  if (!isChild) {
    drawVocationBody(ctx, plan.vocation, garm, isModern, isFemale);
  }
  ctx.lineWidth = 2.4;

  const handOffset = Math.sin(t * 2.2 - 0.5) * 1.2;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-26, -24 + handOffset, 6, 0, Math.PI * 2);
  ctx.arc(26, -24 + handOffset, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 职业/年龄专属手持器物
  drawProp(ctx, prop, pal, t);

  // ================= 4. 头部与分年龄、分性别五官 =================
  ctx.fillStyle = skin;
  ctx.beginPath();
  if (isToddler) {
    // 2~5 岁幼童：圆润幼态脸型
    ctx.ellipse(0, -82, 23, 22, 0, 0, Math.PI * 2);
  } else if (isChild) {
    // 6~12 岁学童：男孩略带硬朗圆方下颌，女孩柔和鹅蛋脸
    if (isFemale) {
      ctx.ellipse(0, -82, 21, 22.5, 0, 0, Math.PI * 2);
    } else {
      ctx.roundRect(-21, -103, 42, 44, [18, 18, 15, 15]);
    }
  } else if (isFemale) {
    ctx.ellipse(0, -82, 21, 23, 0, 0, Math.PI * 2);
  } else {
    ctx.roundRect(-22, -104, 44, 46, [18, 18, 14, 14]);
  }
  ctx.fill();
  ctx.stroke();

  if (isToddler || isChild) {
    if (isFemale) {
      // 女童五官：双颊粉红腮红 + 弯弯细眉 + 亮眼小睫毛 + 甜美微笑
      ctx.fillStyle = isToddler ? 'rgba(242, 108, 134, 0.52)' : 'rgba(242, 108, 134, 0.36)';
      ctx.beginPath();
      ctx.ellipse(-11, -76, 5, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(11, -76, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-8, -87, 4.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, -87, 4.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      if (isBlinking) {
        ctx.beginPath();
        ctx.moveTo(-11, -82);
        ctx.quadraticCurveTo(-8, -80, -5, -82);
        ctx.moveTo(5, -82);
        ctx.quadraticCurveTo(8, -80, 11, -82);
        ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        const eyeR = isToddler ? 2.7 : 2.4;
        ctx.beginPath();
        ctx.arc(-8, -82, eyeR, 0, Math.PI * 2);
        ctx.arc(8, -82, eyeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-9, -83, 0.9, 0, Math.PI * 2);
        ctx.arc(7, -83, 0.9, 0, Math.PI * 2);
        ctx.fill();
        // 细小眼睫毛
        ctx.beginPath();
        ctx.moveTo(-12, -83);
        ctx.lineTo(-10, -82);
        ctx.moveTo(12, -83);
        ctx.lineTo(10, -82);
        ctx.stroke();
      }

      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(0, -72, 4, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      // 男童五官：无浓粉腮红（仅幼童留极淡暖苹果肌）+ 英气短直粗眉 + 精神双眼 + 爽朗小笑
      if (isToddler) {
        ctx.fillStyle = 'rgba(232, 132, 112, 0.22)';
        ctx.beginPath();
        ctx.ellipse(-11, -76, 4.2, 2.4, 0, 0, Math.PI * 2);
        ctx.ellipse(11, -76, 4.2, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 英气短直粗眉（区别于女童弯弯柳叶眉）
      ctx.strokeStyle = INK;
      ctx.lineWidth = isToddler ? 2.0 : 2.2;
      ctx.beginPath();
      ctx.moveTo(-13, -89);
      ctx.lineTo(-4, -87.5);
      ctx.moveTo(4, -87.5);
      ctx.lineTo(13, -89);
      ctx.stroke();

      if (isBlinking) {
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-11, -82);
        ctx.quadraticCurveTo(-8, -80, -5, -82);
        ctx.moveTo(5, -82);
        ctx.quadraticCurveTo(8, -80, 11, -82);
        ctx.stroke();
      } else {
        ctx.fillStyle = INK;
        const eyeR = isToddler ? 2.5 : 2.3;
        ctx.beginPath();
        ctx.arc(-8, -82, eyeR, 0, Math.PI * 2);
        ctx.arc(8, -82, eyeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-8.8, -82.8, 0.8, 0, Math.PI * 2);
        ctx.arc(7.2, -82.8, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 小鼻点 + 爽朗微笑
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      if (!isToddler) {
        ctx.moveTo(0, -80);
        ctx.lineTo(-0.8, -76);
      }
      ctx.moveTo(-4.5, -70);
      ctx.quadraticCurveTo(0, -67, 4.5, -70);
      ctx.stroke();
    }
  } else if (isFemale) {
    ctx.fillStyle = 'rgba(242, 95, 130, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-11, -76, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(11, -76, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = stage === 'elder' ? '#b8bec8' : INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-8, -86, 5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -86, 5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.strokeStyle = INK;

    if (isBlinking) {
      ctx.beginPath();
      ctx.moveTo(-11, -82);
      ctx.quadraticCurveTo(-8, -80, -5, -82);
      ctx.moveTo(5, -82);
      ctx.quadraticCurveTo(8, -80, 11, -82);
      ctx.stroke();
    } else {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-8, -82, 2.3, 0, Math.PI * 2);
      ctx.arc(8, -82, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-12, -83);
      ctx.lineTo(-10, -82);
      ctx.moveTo(12, -83);
      ctx.lineTo(10, -82);
      ctx.stroke();
    }

    ctx.fillStyle = stage === 'elder' ? '#b85a5e' : '#d93d4c';
    ctx.beginPath();
    ctx.ellipse(0, -70, 3.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = stage === 'elder' ? '#c2c8d2' : INK;
    ctx.lineWidth = stage === 'teen' ? 2 : 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, -89);
    ctx.lineTo(-4, -87);
    ctx.moveTo(4, -87);
    ctx.lineTo(14, -89);
    ctx.stroke();
    ctx.strokeStyle = INK;

    if (isBlinking) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, -82);
      ctx.quadraticCurveTo(-8, -80, -5, -82);
      ctx.moveTo(5, -82);
      ctx.quadraticCurveTo(8, -80, 11, -82);
      ctx.stroke();
    } else {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-8, -82, 2.2, 0, Math.PI * 2);
      ctx.arc(8, -82, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.lineTo(-1, -76);
    ctx.moveTo(-5, -69);
    ctx.quadraticCurveTo(0, -67, 5, -69);
    ctx.stroke();

    if (beardStyle !== 'none') {
      ctx.strokeStyle = stage === 'elder' ? '#d4dae3' : hair;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8, -72);
      ctx.quadraticCurveTo(0, -75, 8, -72);
      if (beardStyle === 'goatee' || beardStyle === 'long') {
        ctx.moveTo(-4, -64);
        ctx.lineTo(0, beardStyle === 'long' ? -42 : -54);
        ctx.lineTo(4, -64);
      }
      ctx.stroke();
      ctx.strokeStyle = INK;
    }
  }

  // 老年人慈祥眼角纹
  if (stage === 'elder') {
    ctx.strokeStyle = 'rgba(80, 62, 50, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-15, -81);
    ctx.lineTo(-12, -80);
    ctx.moveTo(15, -81);
    ctx.lineTo(12, -80);
    ctx.stroke();
    ctx.strokeStyle = INK;
  }

  // 现代圆框眼镜
  if (hasGlasses) {
    ctx.strokeStyle = '#332c28';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-8, -82, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -82, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2.5, -82);
    ctx.lineTo(2.5, -82);
    ctx.stroke();
  }

  // ================= 5. 头饰发冠 =================
  drawHeadgear(ctx, headgear, hair, garm.trim, card.isFamous);

  ctx.restore();
}

export const PixelPortrait: React.FC<PixelPortraitProps> = ({
  card,
  animated = true,
  compact = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const plan = buildScenePlan(card);
    const { style } = plan;
    const groundX = 210 + plan.figX;

    const renderFrame = (t: number) => {
      INK = style.ink;
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      if (plan.flip) {
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
      }
      drawScenery(ctx, plan, t);
      ctx.restore();
      drawVocationBackdrop(ctx, {
        ink: INK,
        setting: plan.setting,
        year: plan.effectiveYear,
        pal: plan.pal,
        voc: plan.vocation,
        job: card.occupation,
        fx: groundX,
        fs: plan.figScale,
        sx: plan.sideX,
        t,
        isModern: plan.effectiveYear >= 1912,
        isToddler: plan.isToddler
      });
      ctx.save();
      ctx.translate(groundX, 172);
      ctx.scale(plan.figScale, plan.figScale);
      ctx.translate(-210, -172);
      drawFigure(ctx, card, plan, t);
      ctx.restore();
      applyColorMap(ctx, W, H, style, card.rarity);
      drawRarityAura(ctx, card.rarity, groundX, 118, t);
      drawTexture(ctx, W, H, style);
      drawBorder(ctx, W, H, style);
      drawRarityFrame(ctx, W, H, card.rarity, card.seed, t);
      INK = '#1d1917';
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!animated || prefersReducedMotion) {
      renderFrame(0);
      return;
    }

    let rafId = 0;
    const t0 = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - t0) / 1000;
      renderFrame(elapsed);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [card, animated]);

  return (
    <div className={`pixel-portrait-frame ${compact ? 'compact' : ''}`}>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="pixel-portrait-canvas"
        aria-label={`${card.name}的${styleForEra(effectiveEraOf(card).eraId).label}风插画`}
      />
      {compact ? (
        <>
          <span className="portrait-compact-no">
            {card.serial}
          </span>
          <span className={`portrait-compact-rarity ${card.rarity}`}>
            {card.rarity} {card.score}
          </span>
        </>
      ) : (
        <span className="portrait-serial-pill">
          {card.serial}
        </span>
      )}
    </div>
  );
};
