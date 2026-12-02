/**
 * 时代画风层：场景画完之后，按时代做整体色彩映射 + 纸/石/绢纹理 + 画框纹样，
 * 再按稀有度叠加档次（N 褪色单色、R 略褪、SR 细框、SSR 金框金光、UR 彩虹框）。
 */
import { EraId, Rarity } from '../types/game';
import { mulberry32 } from '../engine/rng';

export type StyleKey =
  | 'pottery'
  | 'bronze'
  | 'silkpaint'
  | 'mural'
  | 'song'
  | 'nianhua'
  | 'calendar'
  | 'poster'
  | 'flat';

type ColorMap =
  | { kind: 'ramp'; stops: string[]; contrast?: number }
  | { kind: 'quantize'; colors: string[] }
  | { kind: 'tint'; toward: string; amount: number; sat: number; contrast?: number }
  | { kind: 'none'; sat?: number };

export interface PortraitStyle {
  key: StyleKey;
  label: string;
  /** 场景线稿颜色 */
  ink: string;
  /** 褪色时的纸色 */
  paper: string;
  map: ColorMap;
  texture: 'speckle' | 'patina' | 'flake' | 'silk' | 'woodblock' | 'halftone' | 'none';
  border: 'spiral' | 'thunder' | 'cloud' | 'pearls' | 'mount' | 'double' | 'deco' | 'band' | 'none';
  sky: 'flat' | 'mist' | 'airbrush' | 'rays' | 'gradient';
  stars: boolean;
  clouds: boolean;
}

const STYLES: Record<StyleKey, PortraitStyle> = {
  pottery: {
    key: 'pottery',
    label: '彩陶',
    ink: '#1d1917',
    paper: '#ead2a8',
    map: {
      kind: 'quantize',
      colors: ['#2a1a12', '#9c3b22', '#d06a35', '#e8a85a', '#f2dfb8', '#3d7f74', '#7b9a4a', '#c95a3c', '#5f86a8']
    },
    texture: 'speckle',
    border: 'spiral',
    sky: 'flat',
    stars: false,
    clouds: false
  },
  bronze: {
    key: 'bronze',
    label: '青铜',
    ink: '#1d1917',
    paper: '#b9c7a6',
    map: {
      kind: 'quantize',
      colors: ['#1f3a33', '#2f7a68', '#5fb3a0', '#a6dccb', '#d9b44a', '#c8452e', '#f1e3bf', '#2f5f8a', '#a8743a', '#e58a5a']
    },
    texture: 'patina',
    border: 'thunder',
    sky: 'flat',
    stars: false,
    clouds: false
  },
  silkpaint: {
    key: 'silkpaint',
    label: '帛画',
    ink: '#2a1a14',
    paper: '#f3e4c4',
    map: {
      kind: 'quantize',
      colors: ['#2a1a14', '#b8322a', '#e0703a', '#e8c27a', '#f3e4c4', '#3c7a8a', '#5f9a6a', '#8a5a3a', '#6d8fb8', '#f0a08a']
    },
    texture: 'silk',
    border: 'cloud',
    sky: 'flat',
    stars: false,
    clouds: true
  },
  mural: {
    key: 'mural',
    label: '壁画',
    ink: '#2a1f1a',
    paper: '#e9d6b0',
    map: {
      kind: 'quantize',
      colors: ['#2a1f1a', '#7a2e1d', '#b9532f', '#d9a441', '#3f7d6e', '#2c4f7c', '#e9d6b0', '#c9a27a', '#8fb3a0']
    },
    texture: 'flake',
    border: 'pearls',
    sky: 'flat',
    stars: false,
    clouds: true
  },
  song: {
    key: 'song',
    label: '宋画',
    ink: '#3a2f26',
    paper: '#efe4c8',
    map: { kind: 'tint', toward: '#f0dcb0', amount: 0.1, sat: 1.15, contrast: 1.02 },
    texture: 'silk',
    border: 'mount',
    sky: 'mist',
    stars: false,
    clouds: false
  },
  nianhua: {
    key: 'nianhua',
    label: '画册',
    ink: '#26201c',
    paper: '#f5ecd9',
    map: { kind: 'tint', toward: '#f4e6c8', amount: 0.14, sat: 0.94, contrast: 0.98 },
    texture: 'woodblock',
    border: 'double',
    sky: 'gradient',
    stars: false,
    clouds: true
  },
  calendar: {
    key: 'calendar',
    label: '月份牌',
    ink: '#5b3a31',
    paper: '#f6e6d6',
    map: { kind: 'tint', toward: '#fbe9dc', amount: 0.18, sat: 0.82, contrast: 0.88 },
    texture: 'none',
    border: 'deco',
    sky: 'airbrush',
    stars: false,
    clouds: true
  },
  poster: {
    key: 'poster',
    label: '宣传画',
    ink: '#221d1b',
    paper: '#f3e4c2',
    map: {
      kind: 'quantize',
      colors: ['#221d1b', '#b8231d', '#e0412b', '#f2b632', '#f6e7c4', '#2e5d8c', '#4d8a58', '#e98f6b', '#8fb6c9']
    },
    texture: 'halftone',
    border: 'band',
    sky: 'rays',
    stars: false,
    clouds: false
  },
  flat: {
    key: 'flat',
    label: '扁平',
    ink: '#2b2d42',
    paper: '#f4f1ea',
    map: { kind: 'none' },
    texture: 'none',
    border: 'none',
    sky: 'gradient',
    stars: true,
    clouds: true
  }
};

const ERA_STYLE: Record<EraId, StyleKey> = {
  prehistoric: 'pottery',
  xia_shang_zhou: 'bronze',
  chunqiu_zhanguo: 'bronze',
  qin_han: 'silkpaint',
  weijin: 'mural',
  sui_tang: 'mural',
  wudai: 'mural',
  song_yuan: 'song',
  ming: 'nianhua',
  qing: 'nianhua',
  republic: 'calendar',
  modern_early: 'poster',
  contemporary: 'flat'
};

export function styleForEra(eraId: EraId): PortraitStyle {
  return STYLES[ERA_STYLE[eraId] ?? 'nianhua'];
}

/* ---------------------------------------------------------------- 色彩映射 */

const hexRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** 低稀有度只略降饱和度，始终保持彩色 */
const RARITY_SAT: Record<Rarity, number> = { N: 0.72, R: 0.88, SR: 1, SSR: 1, UR: 1 };

interface MapCache {
  lut?: Uint8ClampedArray;
  palette?: Array<[number, number, number]>;
  nearest?: Int16Array;
}
const mapCache = new Map<StyleKey, MapCache>();

function cacheFor(style: PortraitStyle): MapCache {
  let c = mapCache.get(style.key);
  if (c) return c;
  c = {};
  if (style.map.kind === 'ramp') {
    const stops = style.map.stops.map(hexRgb);
    const contrast = style.map.contrast ?? 1;
    const lut = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) {
      const l = Math.min(1, Math.max(0, (i / 255 - 0.5) * contrast + 0.5));
      const pos = l * (stops.length - 1);
      const k = Math.min(stops.length - 2, Math.floor(pos));
      const f = pos - k;
      for (let ch = 0; ch < 3; ch++) lut[i * 3 + ch] = stops[k][ch] + (stops[k + 1][ch] - stops[k][ch]) * f;
    }
    c.lut = lut;
  } else if (style.map.kind === 'quantize') {
    c.palette = style.map.colors.map(hexRgb);
    c.nearest = new Int16Array(32768).fill(-1);
  }
  mapCache.set(style.key, c);
  return c;
}

/** 对整张画布做时代色彩映射 + 稀有度褪色 */
export function applyColorMap(ctx: CanvasRenderingContext2D, w: number, h: number, style: PortraitStyle, rarity: Rarity) {
  const raritySat = RARITY_SAT[rarity] ?? 1;
  const map = style.map;
  if (map.kind === 'none' && !map.sat && raritySat === 1) return;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const cache = cacheFor(style);
  const paper = hexRgb(style.paper);
  const tint = map.kind === 'tint' ? hexRgb(map.toward) : null;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (map.kind === 'ramp') {
      const k = Math.round(lum) * 3;
      r = cache.lut![k];
      g = cache.lut![k + 1];
      b = cache.lut![k + 2];
    } else if (map.kind === 'quantize') {
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let idx = cache.nearest![key];
      if (idx < 0) {
        let best = Infinity;
        idx = 0;
        const pal = cache.palette!;
        for (let p = 0; p < pal.length; p++) {
          const dr = r - pal[p][0];
          const dg = g - pal[p][1];
          const db = b - pal[p][2];
          const dist = dr * dr * 2 + dg * dg * 4 + db * db * 3;
          if (dist < best) {
            best = dist;
            idx = p;
          }
        }
        cache.nearest![key] = idx;
      }
      [r, g, b] = cache.palette![idx];
    } else {
      const sat = map.sat ?? 1;
      if (sat !== 1) {
        r = lum + (r - lum) * sat;
        g = lum + (g - lum) * sat;
        b = lum + (b - lum) * sat;
      }
      if (map.kind === 'tint') {
        const ct = map.contrast ?? 1;
        r = (r - 128) * ct + 128;
        g = (g - 128) * ct + 128;
        b = (b - 128) * ct + 128;
        r += (tint![0] - r) * map.amount;
        g += (tint![1] - g) * map.amount;
        b += (tint![2] - b) * map.amount;
      }
    }
    if (raritySat < 1) {
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const k = (1 - raritySat) * 0.25;
      r = l + (r - l) * raritySat + (paper[0] - r) * k;
      g = l + (g - l) * raritySat + (paper[1] - g) * k;
      b = l + (b - l) * raritySat + (paper[2] - b) * k;
    }
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }
  ctx.putImageData(img, 0, 0);
}

/* ---------------------------------------------------------------- 纹理 */

const textureCache = new Map<string, HTMLCanvasElement>();

function makeTexture(kind: PortraitStyle['texture'], w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rnd = mulberry32(0x51a7 + kind.length * 977);
  const dots = (n: number, color: () => string, rMin: number, rMax: number) => {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = color();
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, rMin + rnd() * (rMax - rMin), 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const blotch = (n: number, rgb: string, aMax: number, rMin: number, rMax: number) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = rMin + rnd() * (rMax - rMin);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${(aMax * (0.5 + rnd() * 0.5)).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  };
  const cracks = (n: number, color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (let i = 0; i < n; i++) {
      let x = rnd() * w;
      let y = rnd() * h;
      let a = rnd() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 6 + rnd() * 8; s++) {
        a += (rnd() - 0.5) * 1.1;
        x += Math.cos(a) * (6 + rnd() * 10);
        y += Math.sin(a) * (6 + rnd() * 10);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };
  const vignette = (rgb: string, a: number) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.62);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };

  switch (kind) {
    case 'speckle':
      blotch(10, '255,236,200', 0.14, 30, 80);
      dots(900, () => (rnd() < 0.55 ? 'rgba(40,20,10,0.28)' : 'rgba(255,238,205,0.32)'), 0.5, 1.6);
      vignette('120,50,20', 0.22);
      break;
    case 'patina':
      blotch(46, '111,191,165', 0.32, 6, 28);
      blotch(18, '200,150,60', 0.18, 4, 16);
      dots(700, () => (rnd() < 0.5 ? 'rgba(10,20,16,0.3)' : 'rgba(170,220,190,0.25)'), 0.4, 1.4);
      vignette('20,60,50', 0.22);
      break;
    case 'flake':
      for (let i = 0; i < 26; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        ctx.fillStyle = `rgba(233,214,176,${(0.25 + rnd() * 0.3).toFixed(2)})`;
        ctx.beginPath();
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2;
          const r = 3 + rnd() * 9;
          k ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + r, y);
        }
        ctx.fill();
      }
      cracks(6, 'rgba(60,35,25,0.35)', 0.8);
      dots(500, () => 'rgba(90,50,30,0.18)', 0.4, 1.2);
      vignette('120,70,40', 0.25);
      break;
    case 'silk':
      for (let y = 0; y < h; y += 2) {
        ctx.fillStyle = y % 4 ? 'rgba(255,248,230,0.06)' : 'rgba(80,60,30,0.05)';
        ctx.fillRect(0, y, w, 1);
      }
      for (let x = 0; x < w; x += 3) {
        ctx.fillStyle = 'rgba(80,60,30,0.035)';
        ctx.fillRect(x, 0, 1, h);
      }
      blotch(8, '150,110,60', 0.12, 8, 30);
      vignette('170,110,50', 0.14);
      break;
    case 'woodblock':
      for (let i = 0; i < 760; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 235, 0.14)' : 'rgba(29, 25, 23, 0.08)';
        ctx.fillRect((i * 73) % w, (i * 137) % h, 1.5, 1.5);
      }
      break;
    case 'halftone':
      ctx.fillStyle = 'rgba(30,20,15,0.07)';
      for (let y = 0; y < h; y += 4) {
        for (let x = (y / 4) % 2 ? 2 : 0; x < w; x += 4) {
          ctx.beginPath();
          ctx.arc(x, y, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      dots(300, () => 'rgba(245,230,200,0.25)', 0.5, 1.2);
      vignette('80,30,10', 0.22);
      break;
    case 'none':
      break;
  }
  return c;
}

export function drawTexture(ctx: CanvasRenderingContext2D, w: number, h: number, style: PortraitStyle) {
  if (style.texture === 'none') return;
  const key = `${style.texture}:${w}x${h}`;
  let tex = textureCache.get(key);
  if (!tex) {
    tex = makeTexture(style.texture, w, h);
    textureCache.set(key, tex);
  }
  ctx.drawImage(tex, 0, 0);
}

/* ---------------------------------------------------------------- 画框纹样 */

export function drawBorder(ctx: CanvasRenderingContext2D, w: number, h: number, style: PortraitStyle) {
  ctx.save();
  const bands = (bh: number, fill: string, motif: (y0: number, bh: number) => void) => {
    for (const y0 of [0, h - bh]) {
      ctx.fillStyle = fill;
      ctx.fillRect(0, y0, w, bh);
      motif(y0, bh);
    }
  };
  switch (style.border) {
    case 'spiral':
      // 彩陶旋涡纹带
      bands(14, '#7a2a17', (y0, bh) => {
        ctx.strokeStyle = '#24150e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const y = y0 + bh / 2 + Math.sin(x / 9) * (bh / 2 - 3);
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = '#f0dcb4';
        for (let x = 9 * Math.PI; x < w; x += 18 * Math.PI) {
          ctx.beginPath();
          ctx.arc(x - 9 * Math.PI * 0.5, y0 + bh / 2, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    case 'thunder':
      // 青铜雷纹带
      bands(14, '#14201c', (y0, bh) => {
        ctx.strokeStyle = '#8fb69a';
        ctx.lineWidth = 1.3;
        for (let x = 4; x < w; x += 22) {
          const s = bh - 6;
          const cy = y0 + 3;
          ctx.beginPath();
          ctx.moveTo(x, cy + s);
          ctx.lineTo(x, cy);
          ctx.lineTo(x + s, cy);
          ctx.lineTo(x + s, cy + s * 0.75);
          ctx.lineTo(x + s * 0.3, cy + s * 0.75);
          ctx.lineTo(x + s * 0.3, cy + s * 0.3);
          ctx.lineTo(x + s * 0.65, cy + s * 0.3);
          ctx.stroke();
        }
      });
      break;
    case 'cloud':
      // 汉代云气纹带
      bands(13, '#b8322a', (y0, bh) => {
        ctx.strokeStyle = '#f3e4c4';
        ctx.lineWidth = 1.6;
        for (let x = 10; x < w; x += 30) {
          const cy = y0 + bh / 2;
          ctx.beginPath();
          ctx.arc(x, cy, 3.6, Math.PI * 0.2, Math.PI * 1.9);
          ctx.moveTo(x + 3.6, cy);
          ctx.quadraticCurveTo(x + 12, cy - 6, x + 18, cy);
          ctx.quadraticCurveTo(x + 22, cy + 4, x + 25, cy - 1);
          ctx.stroke();
        }
      });
      break;
    case 'pearls':
      // 唐代联珠纹带
      bands(12, '#7a2e1d', (y0, bh) => {
        ctx.fillStyle = '#e9d6b0';
        for (let x = 7; x < w; x += 13) {
          ctx.beginPath();
          ctx.arc(x, y0 + bh / 2, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    case 'mount': {
      // 宋画装裱：绫边 + 细线
      ctx.strokeStyle = '#b9a37a';
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, w, h);
      ctx.strokeStyle = '#6b4a2a';
      ctx.lineWidth = 1;
      ctx.strokeRect(5.5, 5.5, w - 11, h - 11);
      break;
    }
    case 'double':
      ctx.strokeStyle = '#c8241f';
      ctx.lineWidth = 8;
      ctx.strokeRect(0, 0, w, h);
      ctx.strokeStyle = '#f2c230';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(6.5, 6.5, w - 13, h - 13);
      break;
    case 'deco': {
      ctx.strokeStyle = '#c99a4b';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(6.5, 6.5, w - 13, h - 13);
      ctx.lineWidth = 2.4;
      const L = 22;
      for (const [x, y, sx, sy] of [
        [11, 11, 1, 1],
        [w - 11, 11, -1, 1],
        [11, h - 11, 1, -1],
        [w - 11, h - 11, -1, -1]
      ]) {
        ctx.beginPath();
        ctx.moveTo(x, y + L * sy);
        ctx.lineTo(x, y);
        ctx.lineTo(x + L * sx, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 6 * sx, y + 6 * sy, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#c99a4b';
        ctx.fill();
      }
      break;
    }
    case 'band':
      ctx.fillStyle = '#b8231d';
      ctx.fillRect(0, h - 14, w, 14);
      ctx.fillStyle = '#f2b632';
      ctx.fillRect(0, h - 16, w, 2);
      break;
    case 'none':
      break;
  }
  ctx.restore();
}

/* ---------------------------------------------------------------- 稀有度档次 */

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

/** 人物身后的光（画在人物之前、色彩映射之后不会被吃掉，因此在映射后用 screen 叠加） */
export function drawRarityAura(
  ctx: CanvasRenderingContext2D,
  rarity: Rarity,
  fx: number,
  fy: number,
  t: number
) {
  if (rarity !== 'SSR' && rarity !== 'UR') return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const pulse = 1 + Math.sin(t * 1.6) * 0.06;
  const r = 92 * pulse;
  const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, r);
  if (rarity === 'SSR') {
    g.addColorStop(0, 'rgba(255,214,120,0.55)');
    g.addColorStop(0.5, 'rgba(230,170,60,0.22)');
    g.addColorStop(1, 'rgba(230,170,60,0)');
  } else {
    g.addColorStop(0, 'rgba(255,230,250,0.6)');
    g.addColorStop(0.35, 'rgba(255,150,200,0.3)');
    g.addColorStop(0.7, 'rgba(120,220,230,0.16)');
    g.addColorStop(1, 'rgba(120,220,230,0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(fx - r, fy - r, r * 2, r * 2);
  ctx.restore();
}

export function drawRarityFrame(ctx: CanvasRenderingContext2D, w: number, h: number, rarity: Rarity, seed: number, t: number) {
  if (rarity === 'N' || rarity === 'R') return;
  ctx.save();
  if (rarity === 'SR') {
    ctx.strokeStyle = 'rgba(255,250,240,0.8)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(4.5, 4.5, w - 9, h - 9);
    ctx.restore();
    return;
  }
  let stroke: CanvasGradient;
  if (rarity === 'SSR') {
    stroke = ctx.createLinearGradient(0, 0, w, h);
    stroke.addColorStop(0, '#fff1b8');
    stroke.addColorStop(0.3, '#d9a432');
    stroke.addColorStop(0.55, '#fff6d0');
    stroke.addColorStop(0.8, '#b9821f');
    stroke.addColorStop(1, '#ffe08a');
  } else {
    const shift = (t * 0.15) % 1;
    stroke = ctx.createLinearGradient(-w * shift, 0, w * (2 - shift), h);
    ['#ff7eb3', '#ffd36e', '#8ef0c8', '#7ec8ff', '#c79bff', '#ff7eb3', '#ffd36e'].forEach((c, i, arr) =>
      stroke.addColorStop(i / (arr.length - 1), c)
    );
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, w - 5, h - 5);
  // 四角云头
  ctx.lineWidth = 2.2;
  for (const [x, y, sx, sy] of [
    [10, 10, 1, 1],
    [w - 10, 10, -1, 1],
    [10, h - 10, 1, -1],
    [w - 10, h - 10, -1, -1]
  ]) {
    ctx.beginPath();
    ctx.arc(x + 7 * sx, y + 7 * sy, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 闪光
  const rnd = mulberry32(seed ^ 0x5eed);
  const color = rarity === 'SSR' ? '#fff4c2' : '#ffffff';
  for (let i = 0; i < (rarity === 'UR' ? 9 : 6); i++) {
    const x = 20 + rnd() * (w - 40);
    const y = 16 + rnd() * (h * 0.55);
    const tw = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.9);
    sparkle(ctx, x, y, (4 + rnd() * 4) * tw, color);
  }
  ctx.restore();
}
