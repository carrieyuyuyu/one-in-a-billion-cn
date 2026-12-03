/**
 * 卡包封面：东方元素 × 现代海报设计
 * 平涂色块、孔版印刷（risograph）颗粒与套色错位、竖排宋体大标题 + 西文小字、朱红印章。
 * 绘制坐标系固定为 416 × 600（与 3D 卡包 UV 对齐：顶部撕条 0-75，底部封边 548-600）。
 */
import { PackDef, PackId } from '../types/game';

export const PACK_W = 416;
export const PACK_H = 600;
const RES = 2; // 纹理实际分辨率倍数

const INK = '#1c1714';
const PAPER = '#f4ecdc';
const VERMILION = '#d9381e';

interface PackStyle {
  strip: string; // 撕条颜色
  stripInk: string;
  /** 这个包可能开出的稀有度（N R SR SSR UR） */
  tiers: number[];
  seal: string; // 背面印章
}

export const PACK_STYLES: Record<PackId, PackStyle> = {
  standard: { strip: '#2d56a5', stripInk: '#f4ecdc', tiers: [0, 1, 2, 3, 4], seal: '基礎' },
  rare: { strip: '#f2cf3a', stripInk: '#1c1714', tiers: [1, 2, 3, 4], seal: '稀有' },
  famous: { strip: '#d7261e', stripInk: '#fbe3dc', tiers: [1, 2, 3, 4], seal: '名人' },
  gold: { strip: '#c99a3c', stripInk: '#17130f', tiers: [3, 4], seal: '鎏金' },
  prehistoric: { strip: '#8b3a22', stripInk: '#f4e3c1', tiers: [0, 1, 2, 3, 4], seal: '遠古' },
  namesake: { strip: '#b9475b', stripInk: '#f6e3cf', tiers: [0, 1, 2], seal: '同名' }
};

export const PACK_ART_FONTS = [`900 64px "Noto Serif SC"`, `700 16px "Noto Sans SC"`, `700 12px "JetBrains Mono"`];
export const PACK_ART_GLYPHS = '基础稀有名人黄金远古同名之缘包張张百億分之一華礎遠緣';

const SERIF = '"Noto Serif SC", "Songti SC", "STSong", serif';
const SANS = '"Noto Sans SC", "PingFang SC", sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';

// ==================== 绘制工具 ====================

type Ctx = CanvasRenderingContext2D;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 孔版印刷颗粒：整体噪点 + 稀疏墨点 + 少量留白点 */
function riso(ctx: Ctx, seed: number, amount = 22) {
  const { width: w, height: h } = ctx.canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const r = rng(seed);
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amount;
    const k = r();
    const speck = k < 0.012 ? -46 : k > 0.993 ? 34 : 0;
    d[i] = Math.max(0, Math.min(255, d[i] + n + speck));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n + speck));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.9 + speck));
  }
  ctx.putImageData(img, 0, 0);
}

/** 套色错位：先用另一种颜色偏移印一遍，再印本色 */
function misprint(ctx: Ctx, color: string, offset: [number, number], draw: () => void, alpha = 0.55) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(offset[0], offset[1]);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  draw();
  ctx.restore();
}

function star4(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r);
  ctx.fill();
}

function verticalText(ctx: Ctx, text: string, x: number, y: number, size: number, gap = 1.04) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  [...text].forEach((ch, i) => ctx.fillText(ch, x, y + i * size * gap));
}

/** 朱红印章：白文（字为留白） */
function seal(ctx: Ctx, x: number, y: number, size: number, text: string, rot = -0.06, color = VERMILION) {
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  const r = rng(text.length * 97 + size);
  ctx.beginPath();
  // 微微不规则的印边
  const s = size / 2;
  ctx.moveTo(-s + r() * 1.5, -s + r() * 1.5);
  ctx.lineTo(s - r() * 1.5, -s + r() * 1.5);
  ctx.lineTo(s - r() * 1.5, s - r() * 1.5);
  ctx.lineTo(-s + r() * 1.5, s - r() * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fbefe4';
  const chars = [...text];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (chars.length <= 2) {
    ctx.font = `900 ${size * 0.42}px ${SERIF}`;
    chars.forEach((c, i) => ctx.fillText(c, 0, (i - (chars.length - 1) / 2) * size * 0.42));
  } else {
    // 四字印：右起竖读
    ctx.font = `900 ${size * 0.36}px ${SERIF}`;
    const pos = [[0.22, -0.21], [0.22, 0.21], [-0.22, -0.21], [-0.22, 0.21]];
    chars.slice(0, 4).forEach((c, i) => ctx.fillText(c, pos[i][0] * size, pos[i][1] * size));
  }
  ctx.restore();
}

/** 青绿山水：山体平涂 + 皴擦细线 */
function mountain(ctx: Ctx, base: number, peaks: Array<[number, number]>, x0: number, x1: number, fill: string, line: string, seed: number) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, base);
  for (const [px, py] of peaks) ctx.lineTo(px, py);
  ctx.lineTo(x1, base);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.clip();
  const r = rng(seed);
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.1;
  for (let k = 0; k < 26; k++) {
    const sx = x0 + r() * (x1 - x0);
    const sy = base - r() * (base - Math.min(...peaks.map((p) => p[1])));
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy + 10);
    ctx.quadraticCurveTo(sx, sy - 12 - r() * 8, sx + 20, sy + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function pine(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#6b3a24';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 60);
  ctx.quadraticCurveTo(-8, 30, 6, 4);
  ctx.quadraticCurveTo(14, -12, 4, -26);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, 12);
  ctx.quadraticCurveTo(-20, 4, -34, 10);
  ctx.moveTo(6, -4);
  ctx.quadraticCurveTo(26, -10, 38, -2);
  ctx.stroke();
  ctx.fillStyle = '#1f5e57';
  for (const [cx, cy, w] of [[-34, 6, 26], [36, -6, 28], [4, -30, 30], [-14, -14, 22], [20, 14, 20]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, w * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2e8a74';
  for (const [cx, cy, w] of [[-30, 2, 16], [38, -10, 16], [6, -34, 18]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, w * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function pavilion(ctx: Ctx, x: number, y: number, s: number, roof = '#5b3a29', body = '#c9442e') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-20, -4, -14, -14);
  ctx.lineTo(14, -14);
  ctx.quadraticCurveTo(20, -4, 34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = body;
  ctx.fillRect(-20, 0, 40, 4);
  ctx.fillStyle = INK;
  for (const px of [-18, -6, 6, 18]) ctx.fillRect(px - 1, 4, 2, 14);
  ctx.fillRect(-26, 18, 52, 3);
  ctx.restore();
}

function figure(ctx: Ctx, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - 13, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 3, y - 10);
  ctx.lineTo(x + 3, y - 10);
  ctx.lineTo(x + 4, y);
  ctx.lineTo(x - 4, y);
  ctx.closePath();
  ctx.fill();
}

/** 线描燕子 */
function swallow(ctx: Ctx, x: number, y: number, s: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.lineWidth = 2.2 / s;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // 身体
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.quadraticCurveTo(-10, -9, 18, -4);
  ctx.quadraticCurveTo(28, -2, 30, 2);
  ctx.quadraticCurveTo(14, 6, -6, 6);
  ctx.quadraticCurveTo(-20, 6, -30, 0);
  ctx.stroke();
  // 剪刀尾
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.quadraticCurveTo(-46, -6, -62, -18);
  ctx.moveTo(-28, 2);
  ctx.quadraticCurveTo(-48, 8, -64, 4);
  ctx.stroke();
  // 上翼
  ctx.beginPath();
  ctx.moveTo(-2, -5);
  ctx.quadraticCurveTo(-8, -30, 10, -52);
  ctx.quadraticCurveTo(4, -30, 12, -6);
  ctx.stroke();
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(-1 + k * 2, -12 - k * 9);
    ctx.lineTo(8 + k * 1.5, -10 - k * 9);
    ctx.stroke();
  }
  // 下翼
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.quadraticCurveTo(22, 20, 44, 26);
  ctx.quadraticCurveTo(24, 12, 14, 4);
  ctx.stroke();
  // 眼
  ctx.beginPath();
  ctx.arc(20, -3, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 祥云纹（单朵卷云） */
function cloud(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 2.4 / s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 10, Math.PI * 0.9, Math.PI * 2.4);
  ctx.moveTo(10, 4);
  ctx.arc(18, 2, 8, Math.PI, Math.PI * 2.2);
  ctx.moveTo(-10, 2);
  ctx.quadraticCurveTo(-26, 6, -40, 2);
  ctx.moveTo(26, 4);
  ctx.quadraticCurveTo(40, 8, 52, 4);
  ctx.stroke();
  ctx.restore();
}

/** 回纹连续带 */
function fretBand(ctx: Ctx, x0: number, y: number, x1: number, size: number) {
  ctx.save();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = x0; x < x1 - size; x += size * 1.25) {
    const s = size;
    ctx.moveTo(x, y + s);
    ctx.lineTo(x, y);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x + s, y + s * 0.75);
    ctx.lineTo(x + s * 0.3, y + s * 0.75);
    ctx.lineTo(x + s * 0.3, y + s * 0.3);
    ctx.lineTo(x + s * 0.65, y + s * 0.3);
  }
  ctx.stroke();
  ctx.restore();
}

// ==================== 统一外框：撕条、张数、包名牌、稀有度 ====================

const TIER_CHIP: Array<[string, string, string]> = [
  ['N', '#dfe3ea', '#1c1714'],
  ['R', '#5ec2c7', '#1c1714'],
  ['SR', '#b98cff', '#1c1714'],
  ['SSR', '#f4d142', '#1c1714'],
  ['UR', 'UR', '#ffffff']
];

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function chrome(ctx: Ctx, pack: PackDef, st: PackStyle, back: boolean) {
  ctx.fillStyle = st.strip;
  ctx.fillRect(0, 0, PACK_W, 76);
  ctx.fillRect(0, 548, PACK_W, 52);
  if (back) return;
  // 张数
  roundRect(ctx, PACK_W - 82, 30, 56, 28, 14);
  ctx.fillStyle = 'rgba(255,252,244,0.92)';
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `700 15px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1 张', PACK_W - 54, 45);

  // 包名牌：所有卡包同一位置、同一样式
  const name = pack.name + '包';
  ctx.font = `900 34px ${SERIF}`;
  const w = Math.max(170, ctx.measureText(name).width + 56);
  roundRect(ctx, PACK_W / 2 - w / 2, 386, w, 62, 16);
  ctx.fillStyle = 'rgba(22,17,14,0.84)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,210,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, PACK_W / 2 - w / 2 + 5, 391, w - 10, 52, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff8e8';
  ctx.fillText(name, PACK_W / 2, 419);

  // 稀有度条
  const cw = 40;
  const gap = 7;
  const total = TIER_CHIP.length * cw + (TIER_CHIP.length - 1) * gap;
  let x = PACK_W / 2 - total / 2;
  ctx.font = `700 12px ${MONO}`;
  TIER_CHIP.forEach(([label, bg, fg], i) => {
    const on = st.tiers.includes(i);
    ctx.globalAlpha = on ? 1 : 0.28;
    roundRect(ctx, x, 466, cw, 22, 6);
    if (bg === 'UR') {
      const g = ctx.createLinearGradient(x, 0, x + cw, 0);
      ['#ff85b3', '#f7d560', '#6be5d9', '#8b9cff'].forEach((c, k) => g.addColorStop(k / 3, c));
      ctx.fillStyle = g;
    } else ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = bg === 'UR' ? INK : fg;
    ctx.fillText(label, x + cw / 2, 478);
    x += cw + gap;
  });
  ctx.globalAlpha = 1;
}

// ==================== 各卡包画面（只有图，没有文案） ====================

/** 基础 —— 宋韵简构：留白 + 色块切割 + 青绿山水 */
function paintStandard(ctx: Ctx) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 76, PACK_W, 472);
  ctx.fillStyle = '#e9b23f';
  ctx.fillRect(0, 76, 236, 150);
  ctx.fillStyle = '#b98e65';
  ctx.fillRect(150, 226, 130, 90);
  ctx.fillStyle = '#c8623c';
  ctx.fillRect(150, 316, 130, 232);
  ctx.fillStyle = '#dda79a';
  ctx.fillRect(280, 316, 136, 232);
  ctx.strokeStyle = 'rgba(28,23,20,0.14)';
  ctx.lineWidth = 1;
  for (const x of [150, 280]) {
    ctx.beginPath();
    ctx.moveTo(x, 76);
    ctx.lineTo(x, 548);
    ctx.stroke();
  }
  for (const y of [226, 316]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(PACK_W, y);
    ctx.stroke();
  }
  mountain(ctx, 380, [[0, 200], [26, 160], [48, 178], [70, 128], [98, 158], [118, 140], [150, 220]], 0, 150, '#f1ebdf', 'rgba(110,100,90,0.45)', 11);
  ctx.save();
  ctx.beginPath();
  ctx.rect(150, 226, 130, 322);
  ctx.clip();
  mountain(ctx, 548, [[150, 420], [176, 320], [204, 262], [222, 286], [244, 246], [266, 286], [280, 320]], 150, 280, '#2d56a5', 'rgba(220,232,255,0.55)', 23);
  ctx.restore();
  mountain(ctx, 548, [[280, 420], [318, 336], [350, 360], [386, 316], [416, 356]], 280, 416, '#1f5e57', 'rgba(200,240,220,0.4)', 37);
  pine(ctx, 150, 312, 0.95);
  pavilion(ctx, 196, 220, 0.85);
  pavilion(ctx, 342, 310, 0.62);
  figure(ctx, 60, 376, '#2d6f8f');
  figure(ctx, 330, 220, INK);
  ctx.fillStyle = VERMILION;
  ctx.beginPath();
  ctx.arc(340, 150, 30, 0, Math.PI * 2);
  ctx.fill();
}

/** 稀有 —— 孔版夜色：黄框、群青夜空、四角星、圆月玉兔 */
function paintRare(ctx: Ctx) {
  ctx.fillStyle = '#f2cf3a';
  ctx.fillRect(0, 76, PACK_W, 472);
  const x0 = 22;
  const y0 = 92;
  const x1 = PACK_W - 22;
  const y1 = 532;
  ctx.fillStyle = '#2a4c9b';
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.clip();
  misprint(ctx, '#ef8aa3', [3, 2], () => {
    ctx.beginPath();
    ctx.arc(208, 210, 74, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#f8eccf';
  ctx.beginPath();
  ctx.arc(208, 210, 74, 0, Math.PI * 2);
  ctx.fill();
  // 玉兔
  ctx.fillStyle = 'rgba(42,76,155,0.24)';
  ctx.beginPath();
  ctx.ellipse(204, 236, 26, 18, 0, 0, Math.PI * 2);
  ctx.ellipse(226, 218, 12, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(226, 192, 4.5, 17, 0.2, 0, Math.PI * 2);
  ctx.ellipse(236, 194, 4.5, 15, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2cf3a';
  for (const [sx, sy, sz] of [[64, 128, 11], [124, 112, 8], [84, 210, 13], [330, 120, 12], [356, 210, 8], [300, 290, 7], [60, 300, 8]]) star4(ctx, sx, sy, sz);
  const r = rng(5);
  ctx.fillStyle = '#245a3c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x0, y1);
  ctx.lineTo(x0, 280);
  ctx.quadraticCurveTo(70, 300, 84, 350);
  ctx.quadraticCurveTo(100, 400, 140, 420);
  ctx.lineTo(150, y1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1, 300);
  ctx.quadraticCurveTo(350, 320, 338, 372);
  ctx.quadraticCurveTo(320, 420, 280, 430);
  ctx.lineTo(270, y1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#163d27';
  for (let k = 0; k < 36; k++) {
    const left = k % 2 === 0;
    ctx.beginPath();
    ctx.ellipse(left ? x0 + r() * 90 : x1 - r() * 90, 320 + r() * 170, 4 + r() * 4, 2, r(), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#efa3b6';
  ctx.fillRect(x0, 452, x1 - x0, y1 - 452);
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(x0, 452);
  ctx.lineTo(x1, 452);
  ctx.stroke();
  ctx.strokeStyle = '#f8eccf';
  cloud(ctx, 116, 330, 1);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
}

/** 名人 —— 深赭红 × 朱红线描燕子 × 粉色满月 */
function paintFamous(ctx: Ctx) {
  const g = ctx.createLinearGradient(0, 76, 0, 548);
  g.addColorStop(0, '#2d0b09');
  g.addColorStop(0.55, '#4a130f');
  g.addColorStop(1, '#6a1d16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 76, PACK_W, 472);
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#ff9b7a';
  ctx.beginPath();
  ctx.moveTo(250, 76);
  ctx.lineTo(416, 76);
  ctx.lineTo(416, 380);
  ctx.lineTo(120, 548);
  ctx.lineTo(40, 548);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const red = '#e0322a';
  // 满月 + 朱红双环
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.arc(208, 224, 104, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4a3a0';
  ctx.beginPath();
  ctx.arc(208, 224, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = red;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(208, 224, 86, 0, Math.PI * 2);
  ctx.stroke();
  // 月中剪影：一枝海棠
  ctx.strokeStyle = '#c4201b';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(150, 290);
  ctx.quadraticCurveTo(200, 250, 268, 176);
  ctx.moveTo(214, 236);
  ctx.quadraticCurveTo(236, 238, 256, 228);
  ctx.stroke();
  ctx.fillStyle = '#c4201b';
  for (const [px, py, sz] of [[268, 176, 9], [256, 228, 8], [190, 262, 7], [236, 206, 6]]) {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(px + Math.cos(a) * sz * 0.55, py + Math.sin(a) * sz * 0.55, sz * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = red;
  ctx.fillStyle = red;
  swallow(ctx, 330, 136, 0.95, -0.5);
  swallow(ctx, 84, 318, 0.8, 0.35);
  ctx.fillStyle = red;
  for (const [sx, sy, sz] of [[70, 130, 6], [352, 300, 7], [110, 200, 4]]) star4(ctx, sx, sy, sz);
}

/** 黄金 —— 墨黑底 × 金箔扇面 × 梅枝 */
function paintGold(ctx: Ctx) {
  ctx.fillStyle = '#17130f';
  ctx.fillRect(0, 76, PACK_W, 472);
  const cx = 208;
  const cy = 360;
  const R = 186;
  const r0 = 66;
  const a0 = Math.PI * 1.1;
  const a1 = Math.PI * 1.9;
  const gold = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy);
  gold.addColorStop(0, '#8a5a1a');
  gold.addColorStop(0.28, '#f6d77a');
  gold.addColorStop(0.5, '#b07a26');
  gold.addColorStop(0.72, '#fff1b8');
  gold.addColorStop(1, '#9c6a22');
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.arc(cx, cy, R, a0, a1);
  ctx.arc(cx, cy, r0, a1, a0, true);
  ctx.closePath();
  ctx.fill();
  const r = rng(9);
  ctx.save();
  ctx.clip();
  for (let k = 0; k < 240; k++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(255,248,210,0.35)' : 'rgba(110,70,20,0.25)';
    ctx.fillRect(cx - R + r() * R * 2, cy - R + r() * R, 3 + r() * 9, 3 + r() * 9);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(70,40,10,0.55)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k <= 14; k++) {
    const a = a0 + ((a1 - a0) * k) / 14;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f6d77a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R + 6, a0, a1);
  ctx.stroke();
  ctx.fillStyle = VERMILION;
  ctx.beginPath();
  ctx.arc(cx + 58, cy - 132, 28, 0, Math.PI * 2);
  ctx.fill();
  // 梅枝
  ctx.strokeStyle = '#120d0a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(40, 200);
  ctx.quadraticCurveTo(110, 220, 150, 268);
  ctx.quadraticCurveTo(176, 300, 232, 296);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(120, 236);
  ctx.quadraticCurveTo(132, 206, 168, 196);
  ctx.moveTo(196, 292);
  ctx.quadraticCurveTo(214, 270, 250, 262);
  ctx.stroke();
  for (const [px, py, sz] of [[168, 196, 9], [136, 214, 7], [250, 262, 9], [214, 286, 7], [98, 222, 8], [232, 296, 6]]) {
    ctx.fillStyle = '#f2a7b4';
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(px + Math.cos(a) * sz * 0.55, py + Math.sin(a) * sz * 0.55, sz * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f6d77a';
    ctx.beginPath();
    ctx.arc(px, py, sz * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f6d77a';
  for (const [sx, sy, sz] of [[60, 120, 7], [360, 120, 9], [340, 170, 5], [70, 330, 5]]) star4(ctx, sx, sy, sz);
}

/** 远古 —— 陶土赭红 × 落日 × 岩画 */
function paintPrehistoric(ctx: Ctx) {
  const g = ctx.createLinearGradient(0, 76, 0, 548);
  g.addColorStop(0, '#c8623c');
  g.addColorStop(1, '#e2a050');
  ctx.fillStyle = g;
  ctx.fillRect(0, 76, PACK_W, 472);
  misprint(ctx, '#7a1f14', [-3, 3], () => {
    ctx.beginPath();
    ctx.arc(208, 200, 92, 0, Math.PI * 2);
    ctx.fill();
  }, 0.35);
  ctx.fillStyle = '#f4e3c1';
  ctx.beginPath();
  ctx.arc(208, 200, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b3a22';
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.lineTo(70, 270);
  ctx.lineTo(150, 284);
  ctx.lineTo(240, 254);
  ctx.lineTo(330, 272);
  ctx.lineTo(416, 246);
  ctx.lineTo(416, 548);
  ctx.lineTo(0, 548);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a2414';
  ctx.beginPath();
  ctx.moveTo(0, 336);
  ctx.quadraticCurveTo(120, 310, 220, 330);
  ctx.quadraticCurveTo(320, 348, 416, 320);
  ctx.lineTo(416, 548);
  ctx.lineTo(0, 548);
  ctx.closePath();
  ctx.fill();
  // 岩画：猎人与鹿
  ctx.strokeStyle = '#f4e3c1';
  ctx.fillStyle = '#f4e3c1';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const hunter = (x: number, y: number) => {
    ctx.beginPath();
    ctx.arc(x, y - 22, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x, y - 6);
    ctx.lineTo(x - 6, y + 4);
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x + 6, y + 4);
    ctx.moveTo(x - 8, y - 14);
    ctx.lineTo(x + 10, y - 16);
    ctx.moveTo(x + 10, y - 26);
    ctx.lineTo(x + 10, y + 2);
    ctx.stroke();
  };
  hunter(110, 362);
  hunter(142, 360);
  ctx.beginPath();
  ctx.ellipse(250, 352, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(236, 356);
  ctx.lineTo(234, 370);
  ctx.moveTo(264, 356);
  ctx.lineTo(266, 370);
  ctx.moveTo(266, 348);
  ctx.lineTo(274, 334);
  ctx.lineTo(268, 324);
  ctx.moveTo(274, 334);
  ctx.lineTo(284, 326);
  ctx.stroke();
  // 彩陶旋纹（只留一行，压在名牌下方之外）
  ctx.strokeStyle = 'rgba(244,227,193,0.35)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    const x = 18 + k * 74;
    ctx.beginPath();
    for (let t = 0; t < 4.4 * Math.PI; t += 0.12) {
      const rr = 2 + t * 1.6;
      const px = x + 22 + Math.cos(t) * rr;
      const py = 516 + Math.sin(t) * rr * 0.8;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

/** 同名 —— 胭脂色块 × 一轮明月 × 隔水相望的两人，一根红线相连（千里共此名） */
function paintNamesake(ctx: Ctx) {
  const ROUGE = '#b9475b';
  const ROUGE_DEEP = '#7c2336';
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 76, PACK_W, 472);
  // 上半胭脂色块
  ctx.fillStyle = ROUGE;
  ctx.fillRect(0, 76, PACK_W, 250);
  ctx.strokeStyle = 'rgba(28,23,20,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 326);
  ctx.lineTo(PACK_W, 326);
  ctx.stroke();
  // 明月（套色错位）
  misprint(ctx, ROUGE_DEEP, [-4, 3], () => {
    ctx.beginPath();
    ctx.arc(236, 188, 76, 0, Math.PI * 2);
    ctx.fill();
  }, 0.45);
  ctx.fillStyle = '#f6e3cf';
  ctx.beginPath();
  ctx.arc(236, 188, 76, 0, Math.PI * 2);
  ctx.fill();
  // 月中一枝桂花
  ctx.strokeStyle = 'rgba(185,71,91,0.55)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(184, 238);
  ctx.quadraticCurveTo(222, 214, 270, 150);
  ctx.moveTo(232, 202);
  ctx.quadraticCurveTo(252, 204, 268, 196);
  ctx.stroke();
  ctx.fillStyle = 'rgba(214,150,60,0.75)';
  for (const [px, py] of [[270, 150], [262, 166], [268, 196], [248, 190], [212, 222], [228, 210]]) {
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // 双燕同飞
  ctx.strokeStyle = PAPER;
  ctx.fillStyle = PAPER;
  swallow(ctx, 352, 120, 0.5, -0.35);
  swallow(ctx, 376, 150, 0.42, -0.25);
  // 江水
  ctx.fillStyle = '#9fc6c4';
  ctx.fillRect(0, 326, PACK_W, 222);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.6;
  for (let k = 0; k < 9; k++) {
    const y = 344 + k * 22;
    const x = 150 + ((k * 37) % 70);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 18, y - 6, x + 36, y);
    ctx.quadraticCurveTo(x + 54, y + 6, x + 72, y);
    ctx.stroke();
  }
  // 两岸山崖：左青绿、右黛蓝
  mountain(ctx, 548, [[0, 300], [30, 262], [62, 284], [104, 248], [150, 300], [176, 380], [188, 548]], 0, 188, '#1f5e57', 'rgba(200,240,220,0.4)', 41);
  mountain(ctx, 548, [[230, 548], [242, 380], [272, 296], [312, 246], [350, 276], [386, 236], [416, 270]], 230, 416, '#2d56a5', 'rgba(220,232,255,0.5)', 53);
  pine(ctx, 62, 296, 0.6);
  pavilion(ctx, 372, 232, 0.5);
  // 隔水相望的两人，红线相连
  figure(ctx, 132, 268, INK);
  figure(ctx, 290, 268, INK);
  ctx.strokeStyle = VERMILION;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(134, 262);
  ctx.bezierCurveTo(176, 318, 246, 318, 288, 262);
  ctx.stroke();
}

// ==================== 背面 ====================

function paintBack(ctx: Ctx, st: PackStyle) {
  ctx.fillStyle = st.strip;
  ctx.fillRect(0, 76, PACK_W, 472);
  ctx.strokeStyle = st.stripInk;
  ctx.globalAlpha = 0.16;
  for (let y = 96; y < 540; y += 24) fretBand(ctx, 10 + ((y / 24) % 2) * 6, y, PACK_W - 4, 12);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(208, 300, 112, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(208, 300, 104, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `900 34px ${SERIF}`;
  verticalText(ctx, '百億', 236, 232, 36);
  ctx.font = `700 18px ${SERIF}`;
  verticalText(ctx, '分之一', 184, 246, 20);
  seal(ctx, 186, 322, 34, st.seal, 0.05);
}

const PAINTERS: Record<PackId, (ctx: Ctx) => void> = {
  standard: paintStandard,
  rare: paintRare,
  famous: paintFamous,
  gold: paintGold,
  prehistoric: paintPrehistoric,
  namesake: paintNamesake
};

export function paintPackArt(pack: PackDef, isBack: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = PACK_W * RES;
  canvas.height = PACK_H * RES;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.scale(RES, RES);
  const st = PACK_STYLES[pack.id] ?? PACK_STYLES.standard;
  if (isBack) paintBack(ctx, st);
  else (PAINTERS[pack.id] ?? paintStandard)(ctx);
  chrome(ctx, pack, st, isBack);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  riso(ctx, pack.id.length * 131 + (isBack ? 7 : 0));
  return canvas;
}

/** 等需要的中文字形加载好再画（Google Fonts 的中文字体按需分片加载） */
let fontsPromise: Promise<void> | null = null;
export function loadPackArtFonts(): Promise<void> {
  if (fontsPromise) return fontsPromise;
  if (typeof document === 'undefined' || !document.fonts) return (fontsPromise = Promise.resolve());
  fontsPromise = Promise.race([
    Promise.all(PACK_ART_FONTS.map((f) => document.fonts.load(f, PACK_ART_GLYPHS + 'NRSU0123456789'))).then(() => undefined),
    new Promise<void>((r) => setTimeout(r, 2500))
  ]).catch(() => undefined);
  return fontsPromise;
}
