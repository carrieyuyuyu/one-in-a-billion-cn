import React, { useEffect, useRef } from 'react';
import { mulberry32, pickOne } from '../engine/rng';
import { AgeStage, PersonCard } from '../types/game';
import {
  PortraitStyle,
  applyColorMap,
  drawBorder,
  drawRarityAura,
  drawRarityFrame,
  drawTexture,
  styleForEra
} from './portraitStyle';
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
  | 'jiangnan'
  | 'capital'
  | 'desert'
  | 'mountain'
  | 'snow'
  | 'coast';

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
  | 'book';

interface WoodcutPalette {
  sky: string;
  star: string;
  hillFar: string;
  hillNear: string;
  ground: string;
  arch: string;
  accent: string;
}

const PALETTES: WoodcutPalette[] = [
  // 0 群青夜空 × 明黄星 × 松绿 × 樱粉案台 × 朱门
  { sky: '#1a4c8a', star: '#f6d64a', hillFar: '#276b5b', hillNear: '#1a4d3f', ground: '#f59ab2', arch: '#d93d2b', accent: '#75c4a8' },
  // 1 宋韵秋山 × 姜黄天 × 钴蓝峰 × 暖米地
  { sky: '#f2c94c', star: '#1a4c8a', hillFar: '#2f6cb0', hillNear: '#1c4273', ground: '#f6eed9', arch: '#c94332', accent: '#48a88d' },
  // 2 中式梦核 × 湖青空 × 鹅黄月 × 珊瑚地
  { sky: '#5ec2c7', star: '#fff08a', hillFar: '#3a9b7e', hillNear: '#246b56', ground: '#f28c6b', arch: '#c73a32', accent: '#fae69e' },
  // 3 海上花信 × 樱粉天 × 孔雀绿山 × 暖杏地
  { sky: '#f6b3c3', star: '#fff6cc', hillFar: '#2c827d', hillNear: '#1b5754', ground: '#f6e1c3', arch: '#c82b3e', accent: '#f3d058' },
  // 4 旷野暮色 × 深海蓝 × 赤赭土丘 × 暖沙地
  { sky: '#134785', star: '#ffd97d', hillFar: '#b85334', hillNear: '#7d331d', ground: '#e6c89e', arch: '#e3643b', accent: '#8cc7bd' },
  // 5 敦煌大漠 × 蜜杏天 × 赭石沙丘 × 碧绿洲
  { sky: '#f7c98e', star: '#d94836', hillFar: '#c86c3b', hillNear: '#944320', ground: '#f3dfc1', arch: '#287872', accent: '#4eb39c' },
  // 6 北国瑞雪 × 雾霾冰蓝 × 青灰远山 × 皑雪地
  { sky: '#9ec5e6', star: '#fff8d4', hillFar: '#4c7499', hillNear: '#2b4d6e', ground: '#eef5fb', arch: '#c94136', accent: '#6db8a0' },
  // 7 烟雨白墙 × 浅青天 × 墨绿远山 × 石板青灰地
  { sky: '#bfe3dd', star: '#f6d64a', hillFar: '#337060', hillNear: '#1e4a3f', ground: '#e7e2d5', arch: '#2e3440', accent: '#f08398' },
  // 8 宫阙金碧 × 晴空宝石蓝 × 黛青山 × 汉白玉地
  { sky: '#2468b3', star: '#ffe073', hillFar: '#2c6473', hillNear: '#1d4552', ground: '#f5ebd6', arch: '#cc3528', accent: '#f2b73f' },
  // 9 山岚薄暮 × 暮紫天 × 翡翠奇峰 × 落花淡粉地
  { sky: '#7f6cb5', star: '#ffe680', hillFar: '#2d7d69', hillNear: '#195446', ground: '#f4c6cf', arch: '#d14b36', accent: '#82d1c3' }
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

function detectBiome(card: PersonCard): Biome {
  if (card.eraId === 'prehistoric') return 'prehistoric';
  if (card.year >= 1950) return 'modern';
  const loc = `${card.birthplace} ${card.eraLabel}`;
  if (/江南|江苏|浙江|苏州|杭州|无锡|南京|徽|安徽|上海|绍兴|嘉兴|湖州|扬州|太湖|闽|福建|福州/.test(loc)) {
    return 'jiangnan';
  }
  if (/敦煌|西域|新疆|甘肃|宁夏|陕北|河西|青海|蒙古|草原|漠|朔方|榆林|吐鲁番|凉州/.test(loc)) {
    return 'desert';
  }
  if (/东北|黑龙江|吉林|辽宁|河北|山西|幽燕|塞北|辽|晋|太原|大同|沈阳|哈尔滨|燕/.test(loc)) {
    return 'snow';
  }
  if (/广东|广西|海南|台湾|泉州|厦门|潮州|广州|深圳|山东|青岛|烟台|威海|宁波|温州|岭南|南海/.test(loc)) {
    return 'coast';
  }
  if (/四川|巴蜀|成都|重庆|云南|贵州|西藏|青藏|湖南|湖北|荆楚|长沙|武汉|三峡|巫山|蜀|滇/.test(loc)) {
    return 'mountain';
  }
  if (/长安|洛阳|开封|北京|咸阳|西安|郑州|关中|中原|河南|京师/.test(loc)) {
    return 'capital';
  }
  const fallbacks: Biome[] = ['jiangnan', 'capital', 'mountain', 'coast', 'desert', 'snow'];
  return fallbacks[card.seed % fallbacks.length];
}

function pickPaletteForBiome(biome: Biome, rng: () => number): WoodcutPalette {
  const map: Record<Biome, number[]> = {
    prehistoric: [4, 5, 0],
    modern: [0, 2, 3, 8],
    jiangnan: [7, 2, 3],
    capital: [8, 1, 0],
    desert: [5, 4, 1],
    mountain: [9, 2, 0],
    snow: [6, 0, 7],
    coast: [2, 8, 3]
  };
  const choices = map[biome];
  return PALETTES[choices[Math.floor(rng() * choices.length)]];
}

function pickHeadgearAndProp(card: PersonCard, biome: Biome, rng: () => number): {
  headgear: Headgear;
  prop: PropKind;
  hasGlasses: boolean;
} {
  const isFemale = card.gender === '女';
  const isModern = card.year >= 1950;
  const isPrehistoric = card.eraId === 'prehistoric';
  const occ = card.occupation;
  const stage = card.ageStage || 'adult';

  if (isPrehistoric) {
    return {
      headgear: 'bone_pin',
      prop: rng() < 0.7 ? 'axe' : 'none',
      hasGlasses: false
    };
  }

  if (isModern) {
    const hasGlasses = /师|教授|学者|医|生|作家|设计|工程|科学/.test(occ) || rng() < 0.25;
    if (isFemale) {
      const hg: Headgear =
        stage === 'child' || stage === 'teen'
          ? pickOne(['twin_tails', 'bob_hair'], rng)
          : pickOne(['bob_hair', 'sun_hat', 'twin_tails'], rng);
      const prop: PropKind = /农|渔/.test(occ)
        ? 'hoe'
        : /医/.test(occ)
          ? 'gourd'
          : rng() < 0.55
            ? 'book'
            : 'none';
      return { headgear: hg, prop, hasGlasses };
    }
    const hg: Headgear = biome === 'coast' && rng() < 0.3 ? 'sun_hat' : 'short_hair';
    const prop: PropKind = /渔/.test(occ)
      ? 'rod'
      : /农/.test(occ)
        ? 'hoe'
        : rng() < 0.5
          ? 'book'
          : 'none';
    return { headgear: hg, prop, hasGlasses };
  }

  // 古代各时代按职业、性别、年龄差异化
  if (isFemale) {
    let headgear: Headgear;
    if (stage === 'child') {
      headgear = 'twin_buns';
    } else if (/农|渔|樵|织|村/.test(occ)) {
      headgear = rng() < 0.45 ? 'cloth_scarf' : 'flower_bun';
    } else if (/道|医|尼/.test(occ)) {
      headgear = /尼/.test(occ) ? 'monk' : 'high_bun_pin';
    } else {
      headgear = pickOne(['high_bun_pin', 'flower_bun', 'twin_buns'], rng);
    }

    let prop: PropKind = 'none';
    if (/诗|词|书|画|才女|贵族/.test(occ) || card.isFamous) prop = pickOne(['fan', 'scroll'], rng);
    else if (/医|药/.test(occ)) prop = 'gourd';
    else if (/侠|武|将/.test(occ)) prop = 'sword';
    else if (/商|掌柜/.test(occ)) prop = 'lantern';
    else if (rng() < 0.45) prop = pickOne(['fan', 'lantern', 'hoe'], rng);

    return { headgear, prop, hasGlasses: false };
  }

  // 古代男性
  let headgear: Headgear = 'scholar_cap';
  let prop: PropKind = 'none';

  if (/将|军|兵|武|侠|刺|骑|校尉/.test(occ)) {
    headgear = rng() < 0.55 ? 'helmet' : 'headband';
    prop = 'sword';
  } else if (/皇|帝|王|丞|相|官|御史|尚书|侍郎|刺史|太守/.test(occ)) {
    headgear = 'official_hat';
    prop = rng() < 0.65 ? 'scroll' : 'fan';
  } else if (/僧|禅|和尚/.test(occ)) {
    headgear = 'monk';
    prop = 'lantern';
  } else if (/道|术士/.test(occ)) {
    headgear = 'taoist_crown';
    prop = 'gourd';
  } else if (/医|药/.test(occ)) {
    headgear = pickOne(['scholar_cap', 'taoist_crown'], rng);
    prop = 'gourd';
  } else if (/渔|船|水手/.test(occ)) {
    headgear = 'straw_hat';
    prop = 'rod';
  } else if (/农|佃|樵|牧|猎/.test(occ)) {
    headgear = 'straw_hat';
    prop = 'hoe';
  } else if (/商|贩|掌柜|货郎/.test(occ)) {
    headgear = 'scholar_cap';
    prop = rng() < 0.5 ? 'abacus' : 'lantern';
  } else if (/诗|词|书|画|儒|秀才|举人|史/.test(occ) || card.isFamous) {
    headgear = pickOne(['scholar_cap', 'official_hat'], rng);
    prop = pickOne(['scroll', 'fan'], rng);
  } else {
    headgear = pickOne(['scholar_cap', 'straw_hat', 'headband'], rng);
    prop = pickOne(['none', 'lantern', 'hoe', 'scroll'], rng);
  }

  return { headgear, prop, hasGlasses: false };
}

interface ScenePlan {
  style: PortraitStyle;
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

function buildScenePlan(card: PersonCard): ScenePlan {
  const rng = mulberry32(card.seed ^ 0x9e3779b9);
  const biome = detectBiome(card);
  const style = styleForEra(card.eraId);
  let pal = pickPaletteForBiome(biome, rng);
  if (style.key === 'flat') pal = FLAT_PALETTES[Math.floor(rng() * FLAT_PALETTES.length)];
  const stage: AgeStage = card.ageStage || 'adult';
  const isFemale = card.gender === '女';
  const isModern = card.year >= 1950;
  const isPrehistoric = card.eraId === 'prehistoric';

  const discX = 64 + rng() * 292;
  const discY = 40 + rng() * 34;
  const isCrescent = rng() < 0.22 && pal.sky !== '#f2c94c';

  const stars: ScenePlan['stars'] = [];
  const starCount = biome === 'snow' || biome === 'desert' ? 8 : 6;
  for (let i = 0; i < starCount; i++) {
    const x = 22 + rng() * (W - 44);
    const y = 14 + rng() * 78;
    if (Math.hypot(x - discX, y - discY) > 36) {
      stars.push({ x, y, r: 4.5 + rng() * 4.5, phase: rng() * Math.PI * 2 });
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
  const hair = stage === 'elder' ? '#e5e9f0' : pickOne(['#1d1816', '#2b221e', '#151419'], rng);
  const garm = isPrehistoric
    ? pickOne(
        [
          { main: '#b88356', trim: '#734a28', sash: '#e6c38c' },
          { main: '#9b6a48', trim: '#523420', sash: '#d9a86c' }
        ],
        rng
      )
    : isFemale
      ? pickOne(GARMENTS_FEMALE, rng)
      : pickOne(GARMENTS_MALE, rng);

  const { headgear, prop, hasGlasses } = pickHeadgearAndProp(card, biome, rng);

  let beardStyle: ScenePlan['beardStyle'] = 'none';
  if (!isFemale && stage !== 'infant' && stage !== 'child' && !isModern) {
    if (stage === 'elder') {
      beardStyle = rng() < 0.6 ? 'long' : 'goatee';
    } else if (stage === 'adult' && rng() < 0.55) {
      beardStyle = pickOne(['mustache', 'goatee'], rng);
    }
  }

  // 构图变化：镜像、人物站位、远近；前景小物件替代固定的两个碟子
  const flip = rng() < 0.5;
  const figX = pickOne([-78, -44, 0, 0, 44, 78], rng);
  const figScale = 0.9 + rng() * 0.22;
  const vocation = classifyVocation(card);
  const vocGarments = VOCATION_GARMENTS[vocation];
  const garment = vocGarments && !isPrehistoric ? pickOne(vocGarments, rng) : garm;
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
    flip,
    figX,
    figScale,
    fg,
    vocation,
    sideX,
    biome,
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
  t: number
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
    // 飞檐红墙宫阙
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
    // 宫灯轻晃
    const lampSway = Math.sin(t * 2.4) * 2;
    ctx.fillStyle = '#ff5940';
    ctx.beginPath();
    ctx.ellipse(326 + lampSway, 130, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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
  drawBiomeTerrainAndLandmarks(ctx, biome, pal, t);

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
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -90, 22, Math.PI * 1.04, Math.PI * 1.96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-19, -104, 8, 0, Math.PI * 2);
    ctx.arc(19, -104, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e84a5f';
    ctx.fillRect(-21, -99, 5, 3);
    ctx.fillRect(16, -99, 5, 3);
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
  const isModern = card.year >= 1950;
  const isPrehistoric = card.eraId === 'prehistoric';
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
    tigerCap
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
    } else {
      ctx.fillStyle = isFemale ? '#f05d78' : '#3574b8';
      ctx.beginPath();
      ctx.arc(cx - 14, headY - 16, 6, 0, Math.PI * 2);
      ctx.arc(cx + 14, headY - 16, 6, 0, Math.PI * 2);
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

  // 身高与头身比例
  const scale = stage === 'child' ? 0.78 : stage === 'teen' ? 0.9 : 1;
  ctx.translate(cx, 172 + breath);
  ctx.scale(scale, scale);

  // ================= 2. 后发轮廓 =================
  if ((isFemale && headgear !== 'monk') || isPrehistoric) {
    ctx.fillStyle = hair;
    ctx.beginPath();
    if (isFemale && !isModern && !isPrehistoric) {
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

  // ================= 3. 身体与服饰 =================
  const shoulderW = isFemale ? 28 : 34;
  const waistW = isFemale ? 20 : 30;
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
  if (isFemale && !isModern) {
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
  } else if (!isModern) {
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
    ctx.fillRect(-30, -24, 60, 8);
    ctx.strokeRect(-30, -24, 60, 8);
  } else {
    ctx.fillStyle = garm.sash;
    if (isFemale) {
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

  drawVocationBody(ctx, plan.vocation, garm, isModern, isFemale);
  ctx.lineWidth = 2.4;

  const handOffset = Math.sin(t * 2.2 - 0.5) * 1.2;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-26, -24 + handOffset, 6, 0, Math.PI * 2);
  ctx.arc(26, -24 + handOffset, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 职业专属手持器物
  drawProp(ctx, prop, pal, t);

  // ================= 4. 头部与五官 =================
  ctx.fillStyle = skin;
  ctx.beginPath();
  if (isFemale) {
    ctx.ellipse(0, -82, 21, 23, 0, 0, Math.PI * 2);
  } else {
    ctx.roundRect(-22, -104, 44, 46, [18, 18, 14, 14]);
  }
  ctx.fill();
  ctx.stroke();

  if (isFemale) {
    ctx.fillStyle = 'rgba(242, 95, 130, 0.48)';
    ctx.beginPath();
    ctx.ellipse(-11, -76, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(11, -76, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-8, -86, 5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -86, 5, Math.PI * 1.15, Math.PI * 1.85);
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

    ctx.fillStyle = '#d93d4c';
    ctx.beginPath();
    ctx.ellipse(0, -70, 3.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, -89);
    ctx.lineTo(-4, -87);
    ctx.moveTo(4, -87);
    ctx.lineTo(14, -89);
    ctx.stroke();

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
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.moveTo(-8, -72);
      ctx.quadraticCurveTo(0, -75, 8, -72);
      if (beardStyle === 'goatee' || beardStyle === 'long') {
        ctx.moveTo(-4, -64);
        ctx.lineTo(0, beardStyle === 'long' ? -42 : -54);
        ctx.lineTo(4, -64);
      }
      ctx.stroke();
    }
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
        pal: plan.pal,
        voc: plan.vocation,
        job: card.occupation,
        fx: groundX,
        fs: plan.figScale,
        sx: plan.sideX,
        t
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
        aria-label={`${card.name}的${styleForEra(card.eraId).label}风插画`}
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
