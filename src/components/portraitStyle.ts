/**
 * 文创版（Riso 孔版印刷）视觉样式层：
 * 按朝代提供限量油墨色盘，结合离屏纸张颗粒、局部复古网点（Halftone）与
 * 稀有度特种印刷工艺（SR 角花 / SSR 鎏金箔 / UR 虹彩流光烫印）。
 * 彻底告别毁画质的硬色盘量化与粗网格噪点。
 */
import { EraId, Rarity } from '../types/game';
import { mulberry32 } from '../engine/rng';

export type StyleKey =
  | 'pottery'
  | 'bronze'
  | 'zhanguo'
  | 'silkpaint'
  | 'weijin'
  | 'tang'
  | 'wudai'
  | 'song'
  | 'ming'
  | 'qing'
  | 'calendar'
  | 'poster'
  | 'flat';

export interface RisoEraPalette {
  key: StyleKey;
  label: string;
  ink: string;
  paper: string;
  skyTop: string;
  skyBot: string;
  hillFar: string;
  hillNear: string;
  ground: string;
  groundTop: string;
  accent: string;
  accent2: string;
  halo: string;
  sealChar: string;
  isNight?: boolean;
}

const ERA_PALETTES: Record<EraId, RisoEraPalette> = {
  prehistoric: {
    key: 'pottery',
    label: '彩陶文创',
    ink: '#261712',
    paper: '#f3e5cc',
    skyTop: '#3d251b',
    skyBot: '#6e3d26',
    hillFar: '#9c4e2c',
    hillNear: '#6e341c',
    ground: '#472a1d',
    groundTop: '#d9783b',
    accent: '#e65a2e',
    accent2: '#f5c249',
    halo: '#f7a842',
    sealChar: '古',
    isNight: true
  },
  xia_shang_zhou: {
    key: 'bronze',
    label: '青铜泥金',
    ink: '#1e2b26',
    paper: '#dce6d5',
    skyTop: '#d9e5d3',
    skyBot: '#bccfb4',
    hillFar: '#4c8273',
    hillNear: '#295e50',
    ground: '#265247',
    groundTop: '#d9a43c',
    accent: '#2a6b5b',
    accent2: '#d9a43c',
    halo: '#f7efe0',
    sealChar: '鼎'
  },
  chunqiu_zhanguo: {
    key: 'zhanguo',
    label: '竹简朱墨',
    ink: '#261e1a',
    paper: '#f2e6cf',
    skyTop: '#f5ead4',
    skyBot: '#e3d0b0',
    hillFar: '#6e877e',
    hillNear: '#395754',
    ground: '#4a3529',
    groundTop: '#c94632',
    accent: '#c94632',
    accent2: '#d9a038',
    halo: '#f7e5b5',
    sealChar: '简'
  },
  qin_han: {
    key: 'silkpaint',
    label: '敦煌汉帛',
    ink: '#291c17',
    paper: '#f5dfc0',
    skyTop: '#f5d5a4',
    skyBot: '#e8b578',
    hillFar: '#c77542',
    hillNear: '#944a24',
    ground: '#e6c89c',
    groundTop: '#2f6e68',
    accent: '#d94632',
    accent2: '#2f6e68',
    halo: '#fff6de',
    sealChar: '汉'
  },
  weijin: {
    key: 'weijin',
    label: '竹林月白',
    ink: '#1e2629',
    paper: '#eff3eb',
    skyTop: '#eef3eb',
    skyBot: '#d3e0d8',
    hillFar: '#7ea698',
    hillNear: '#417565',
    ground: '#d4dcd1',
    groundTop: '#397560',
    accent: '#397560',
    accent2: '#d9a026',
    halo: '#f7e8b2',
    sealChar: '韵'
  },
  sui_tang: {
    key: 'tang',
    label: '盛唐夜灯',
    ink: '#181c26',
    paper: '#f7ecd6',
    skyTop: '#192e4d',
    skyBot: '#38344c',
    hillFar: '#2c4266',
    hillNear: '#172540',
    ground: '#a83226',
    groundTop: '#f5cf58',
    accent: '#e04c38',
    accent2: '#f5cf58',
    halo: '#f5cf58',
    sealChar: '唐',
    isNight: true
  },
  wudai: {
    key: 'wudai',
    label: '南唐烟月',
    ink: '#1f2330',
    paper: '#f0e7d8',
    skyTop: '#2c3d59',
    skyBot: '#5e566e',
    hillFar: '#465e78',
    hillNear: '#27384d',
    ground: '#8f4038',
    groundTop: '#e6b85c',
    accent: '#d95448',
    accent2: '#e6b85c',
    halo: '#f5dfad',
    sealChar: '词',
    isNight: true
  },
  song_yuan: {
    key: 'song',
    label: '宋韵青绿',
    ink: '#1e2730',
    paper: '#f2ecdc',
    skyTop: '#dfeee9',
    skyBot: '#f2ecdc',
    hillFar: '#7ea89d',
    hillNear: '#2e665e',
    ground: '#9ec2bd',
    groundTop: '#2e665e',
    accent: '#2e665e',
    accent2: '#d99a38',
    halo: '#fffdf6',
    sealChar: '宋'
  },
  ming: {
    key: 'ming',
    label: '宣纸朱砂',
    ink: '#1c212e',
    paper: '#f7efe0',
    skyTop: '#f7f0e2',
    skyBot: '#eadbc0',
    hillFar: '#285c99',
    hillNear: '#236658',
    ground: '#c76446',
    groundTop: '#df8262',
    accent: '#de4533',
    accent2: '#1e497a',
    halo: '#f3cf68',
    sealChar: '明'
  },
  qing: {
    key: 'qing',
    label: '松烟暖木',
    ink: '#211c1a',
    paper: '#f2e8d4',
    skyTop: '#f2e8d4',
    skyBot: '#e3d2b3',
    hillFar: '#476b75',
    hillNear: '#294552',
    ground: '#523624',
    groundTop: '#8c5c3a',
    accent: '#2d6e5e',
    accent2: '#c94232',
    halo: '#e8dec5',
    sealChar: '清'
  },
  republic: {
    key: 'calendar',
    label: '民国月份',
    ink: '#2b201d',
    paper: '#f8ede2',
    skyTop: '#f8ede2',
    skyBot: '#edd8c7',
    hillFar: '#6b948f',
    hillNear: '#3d6366',
    ground: '#9e5c4a',
    groundTop: '#d99c52',
    accent: '#cf4e3d',
    accent2: '#3d706e',
    halo: '#fff5e0',
    sealChar: '民'
  },
  modern_early: {
    key: 'poster',
    label: '红日麦浪',
    ink: '#1e1d1c',
    paper: '#f6ebd4',
    skyTop: '#f7e5b8',
    skyBot: '#f2c882',
    hillFar: '#548c68',
    hillNear: '#32664a',
    ground: '#d99a3b',
    groundTop: '#c93b2b',
    accent: '#c93b2b',
    accent2: '#2b5e8f',
    halo: '#fff6d6',
    sealChar: '新'
  },
  contemporary: {
    key: 'flat',
    label: '当代晚霞',
    ink: '#1e2433',
    paper: '#f7f1e3',
    skyTop: '#f7c896',
    skyBot: '#8b9bc7',
    hillFar: '#3d548a',
    hillNear: '#223666',
    ground: '#f5efe2',
    groundTop: '#223666',
    accent: '#ff6b4a',
    accent2: '#2b54a8',
    halo: '#fffdf6',
    sealChar: '今'
  }
};

export function styleForEra(eraId: EraId): RisoEraPalette {
  return ERA_PALETTES[eraId] ?? ERA_PALETTES.ming;
}

/* ---------------------------------------------------------------- 离屏颗粒与复古网点 */

let cachedGrainCanvas: HTMLCanvasElement | null = null;

function getGrainCanvas(): HTMLCanvasElement {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(128, 128);
  const d = img.data;
  const rnd = mulberry32(0x2026a1);
  for (let i = 0; i < d.length; i += 4) {
    const v = (rnd() - 0.5) * 2;
    if (v > 0) {
      d[i] = 255;
      d[i + 1] = 248;
      d[i + 2] = 232;
      d[i + 3] = Math.round(v * 20);
    } else {
      d[i] = 32;
      d[i + 1] = 24;
      d[i + 2] = 20;
      d[i + 3] = Math.round(-v * 20);
    }
  }
  ctx.putImageData(img, 0, 0);
  cachedGrainCanvas = c;
  return c;
}

const halftoneCache = new Map<string, HTMLCanvasElement>();
const halftonePatternCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern | null>>();
const grainPatternCache = new WeakMap<CanvasRenderingContext2D, CanvasPattern | null>();

export function getHalftonePattern(
  ctx: CanvasRenderingContext2D,
  color: string,
  alpha = 0.2,
  step = 8,
  radius = 1.35
): CanvasPattern | null {
  const key = `${color}_${alpha}_${step}_${radius}`;
  let ctxMap = halftonePatternCache.get(ctx);
  if (!ctxMap) {
    ctxMap = new Map();
    halftonePatternCache.set(ctx, ctxMap);
  }
  if (ctxMap.has(key)) return ctxMap.get(key) ?? null;

  let tile = halftoneCache.get(key);
  if (!tile) {
    tile = document.createElement('canvas');
    tile.width = step;
    tile.height = step;
    const tctx = tile.getContext('2d')!;
    tctx.globalAlpha = alpha;
    tctx.fillStyle = color;
    tctx.beginPath();
    tctx.arc(step / 2, step / 2, radius, 0, Math.PI * 2);
    tctx.fill();
    halftoneCache.set(key, tile);
  }
  const pat = ctx.createPattern(tile, 'repeat');
  ctxMap.set(key, pat);
  return pat;
}

/** 全图叠加细腻 Riso 孔版纸张颗粒 */
export function drawRisoPaperGrain(ctx: CanvasRenderingContext2D, w: number, h: number) {
  let pat = grainPatternCache.get(ctx);
  if (pat === undefined) {
    pat = ctx.createPattern(getGrainCanvas(), 'repeat');
    grainPatternCache.set(ctx, pat);
  }
  if (!pat) return;
  ctx.save();
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** 稀有度特种印刷工艺层（N/R 清爽无脏边，SR 角花，SSR 鎏金箔，UR 虹彩流光烫印） */
export function drawRisoRarityFinish(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rarity: Rarity,
  t: number
) {
  ctx.save();

  if (rarity === 'UR') {
    // 虹彩全息斜向流光带
    const shift = Math.sin(t * 0.9) * 32;
    const urGrad = ctx.createLinearGradient(0, 0, w, h);
    urGrad.addColorStop(0, '#ff85b3');
    urGrad.addColorStop(0.35, '#f7d560');
    urGrad.addColorStop(0.7, '#6be5d9');
    urGrad.addColorStop(1, '#ff9ab8');

    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = urGrad;
    ctx.beginPath();
    ctx.moveTo(130 + shift, 0);
    ctx.lineTo(290 + shift, 0);
    ctx.lineTo(110 + shift, h);
    ctx.lineTo(-50 + shift, h);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(520 - shift * 0.6, 0);
    ctx.lineTo(640 - shift * 0.6, 0);
    ctx.lineTo(460 - shift * 0.6, h);
    ctx.lineTo(340 - shift * 0.6, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 虹彩烫印双层画框
    ctx.strokeStyle = urGrad;
    ctx.lineWidth = 4.5;
    roundRectPath(ctx, 7, 7, w - 14, h - 14, 10);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 245, 205, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    roundRectPath(ctx, 14, 14, w - 28, h - 28, 7);
    ctx.stroke();
    ctx.setLineDash([]);

    // 动态星尘闪点
    drawSparkle(ctx, 354, 118, 8 + Math.sin(t * 2.4) * 1.5, '#fff6cc', 0.85);
    drawSparkle(ctx, 774, 148, 7 + Math.cos(t * 2.1) * 1.5, '#ffd8ec', 0.85);
    drawSparkle(ctx, 412, 312, 5.5 + Math.sin(t * 2.8 + 1) * 1.2, '#b8f5ee', 0.78);
  } else if (rarity === 'SSR') {
    // 鎏金箔烫印双线画框
    const goldGrad = ctx.createLinearGradient(0, 0, w, h);
    goldGrad.addColorStop(0, '#f5d56c');
    goldGrad.addColorStop(0.5, '#d9981e');
    goldGrad.addColorStop(1, '#fae394');
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 3.2;
    roundRectPath(ctx, 7, 7, w - 14, h - 14, 10);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(247, 226, 139, 0.68)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([6, 4]);
    roundRectPath(ctx, 14, 14, w - 28, h - 28, 7);
    ctx.stroke();
    ctx.setLineDash([]);

    drawSparkle(ctx, 360, 122, 7.5 + Math.sin(t * 2) * 1.2, '#f5cf58', 0.85);
    drawSparkle(ctx, 772, 150, 6 + Math.cos(t * 1.8) * 1.1, '#f5cf58', 0.75);
  } else if (rarity === 'SR') {
    // 极简四角落金墨装裱线
    ctx.strokeStyle = 'rgba(217, 155, 38, 0.55)';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, 9, 9, w - 18, h - 18, 9);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha = 0.85
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
