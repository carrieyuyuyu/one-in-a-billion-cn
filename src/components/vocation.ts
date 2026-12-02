/**
 * 职业特征：把职业归成十几类，每类给出服色、身上的特征（铠甲、围裙）和人物身后的场景道具。
 */
import { AgeStage, PersonCard } from '../types/game';
import { CareerSetting, careerAppearance, getCareerProfile } from '../data/occupationModel';

export type Vocation =
  | 'royal'
  | 'military'
  | 'official'
  | 'scholar'
  | 'religious'
  | 'doctor'
  | 'farmer'
  | 'water'
  | 'craft'
  | 'merchant'
  | 'artist'
  | 'traveler'
  | 'industry'
  | 'office'
  | 'child'
  | 'none';

const RULES: Array<[Vocation, RegExp]> = [
  ['military', /将|军|兵|戍卒|统帅|御手|武生|霸王|校尉|围猎|猎手/],
  ['royal', /皇|帝|天可汗|共主|王后|女皇/],
  ['religious', /僧|巫|祝|占卜|道家|抄经|藏经|禅|法师|宗庙/],
  ['doctor', /医|药|郎中/],
  ['traveler', /挑夫|脚夫|驿|驼队|骑手|传信|车夫|外卖|投递|旅行|探险|丝绸之路/],
  ['water', /渔|船|水手|舟|漕运|海商|渡口|海塘|堤|水利|治水/],
  ['farmer', /农|耕|佃|垦|圩田|采茶|牧|采集|浆果|觅食|种稻|闯关东|拾柴|放牛/],
  ['office', /软件|程序|录像|校对|主播/],
  ['industry', /工人|厂|石油|机械|铁路|拖拉机|工程师|研发|航天|机务|电报/],
  ['merchant', /商|摊|伙计|掌柜|货郎|柜员|营业员|跑堂|个体户|老板|票号|银楼|通事|茶行|茶铺|煮茶|点茶|酿酒/],
  ['artist', /乐|琵琶|画|戏|说书|书圣|书法/],
  ['craft', /匠|窑|铸|织|刻|陶|瓷|冶|排版|制坯|打磨|雕|石器|石斧|作坊|骨针|裁缝|饰品|手艺|学徒|造纸|守火/],
  ['official', /太守|丞相|令|史官|刺史|亭长|文书|太师|侯|官|吏|参谋|父母官|左徒|宰|尚书|御史|外交|门客|宾客/],
  ['scholar', /诗|书|学|弟子|举子|监生|教|山长|先生|思想|哲学|作者|词|策士|隐士|才女|科学|数学|天文|发明|史|日影/]
];

export function classifyVocation(card: PersonCard): Vocation {
  const stage: AgeStage = card.ageStage || 'adult';
  if (stage === 'infant') return 'none';
  if (stage === 'child') {
    if (card.eraId === 'prehistoric') return 'none';
    return 'child';
  }
  const job = card.occupation || '';
  const career = !card.isFamous && getCareerProfile(job, card.occupationCategory);
  if (career) return career.vocation;
  for (const [v, re] of RULES) if (re.test(job)) return v;
  return 'none';
}

type Garment = { main: string; trim: string; sash: string };

/** 各职业服色（古代按品级/身份配色，近现代按工装） */
export const VOCATION_GARMENTS: Partial<Record<Vocation, Garment[]>> = {
  royal: [
    { main: '#f2c230', trim: '#c8241f', sash: '#2a4f8f' },
    { main: '#c8241f', trim: '#f2c230', sash: '#2a4f8f' }
  ],
  military: [
    { main: '#b8322a', trim: '#e8c25a', sash: '#2b3a55' },
    { main: '#3a5f8a', trim: '#e0b13a', sash: '#b8322a' }
  ],
  official: [
    { main: '#c8352b', trim: '#f2d27a', sash: '#1f3f6e' },
    { main: '#6a3f9c', trim: '#f0d58a', sash: '#2c7a6b' },
    { main: '#2f7a68', trim: '#f2e3b5', sash: '#b8322a' }
  ],
  scholar: [
    { main: '#eef1ea', trim: '#2f6a8a', sash: '#5a8f6a' },
    { main: '#9cc7c0', trim: '#2d5a6b', sash: '#e6b04a' }
  ],
  religious: [
    { main: '#e39b2d', trim: '#9c3b22', sash: '#7a2e1d' },
    { main: '#cfe0da', trim: '#3a5f8a', sash: '#c8452e' }
  ],
  doctor: [{ main: '#f3ecd6', trim: '#4f8a58', sash: '#9c6b3a' }],
  farmer: [
    { main: '#4d7fa8', trim: '#e8dcc0', sash: '#a8743a' },
    { main: '#8a6a48', trim: '#f0e2c0', sash: '#3d7f74' }
  ],
  water: [{ main: '#3d6f8f', trim: '#f2e3b5', sash: '#e0703a' }],
  craft: [
    { main: '#2f4f7a', trim: '#e8c27a', sash: '#9c6b3a' },
    { main: '#6b4f3a', trim: '#f0d58a', sash: '#3d7f74' }
  ],
  merchant: [
    { main: '#a8432e', trim: '#f2c230', sash: '#2f7a68' },
    { main: '#6b4fa0', trim: '#f3d58a', sash: '#e0703a' }
  ],
  artist: [
    { main: '#f0a8b8', trim: '#7a2e4f', sash: '#4f8a8a' },
    { main: '#9fd0e6', trim: '#2f5f8a', sash: '#e06a6a' }
  ],
  traveler: [{ main: '#7a6a4a', trim: '#e8c27a', sash: '#c8452e' }],
  industry: [{ main: '#3a6fa8', trim: '#f2e3b5', sash: '#e0703a' }],
  office: [{ main: '#f4f1ea', trim: '#3a6fa8', sash: '#e0703a' }]
};

export interface BackdropPalette {
  sky: string;
  hillFar: string;
  hillNear: string;
  ground: string;
  arch: string;
  accent: string;
}

export interface BackdropArgs {
  setting?: CareerSetting;
  year?: number;
  ink: string;
  pal: BackdropPalette;
  voc: Vocation;
  job: string;
  /** 人物落脚的 x 与缩放 */
  fx: number;
  fs: number;
  /** 侧边道具的 x */
  sx: number;
  t: number;
  /** 是否使用近现代家具（1912+） */
  isModern?: boolean;
  /** 是否 2~5 岁幼童 */
  isToddler?: boolean;
}

/* ---------------------------------------------------------------- 小工具 */

const W = 420;
const GROUND = 160;

function fillStroke(ctx: CanvasRenderingContext2D, fill: string) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  fillStroke(ctx, fill);
}

function smoke(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, color = 'rgba(255,250,240,0.75)') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 2; i++) {
    const d = Math.sin(t * 1.6 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(x + i * 6, y);
    ctx.bezierCurveTo(x + i * 6 - 8 + d, y - 12, x + i * 6 + 8 - d, y - 22, x + i * 6 + d, y - 34);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------------------------------------------------------------- 各职业场景 */

function parasol(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { fx, fs } = a;
  // 两根红柱
  for (const dx of [-96, 96]) {
    const x = fx + dx * fs;
    rect(ctx, x - 7, 70, 14, GROUND - 70, '#c8241f');
    rect(ctx, x - 10, 64, 20, 8, '#f2c230');
  }
  // 华盖
  const top = 172 - 140 * fs;
  ctx.beginPath();
  ctx.moveTo(fx - 58 * fs, top + 22);
  ctx.quadraticCurveTo(fx, top - 14, fx + 58 * fs, top + 22);
  ctx.closePath();
  fillStroke(ctx, '#c8241f');
  ctx.fillStyle = '#f2c230';
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.arc(fx + i * 10.5 * fs, top + 24, 4.2, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(fx, top + 2, 4, 0, Math.PI * 2);
  fillStroke(ctx, '#f2c230');
}

function screen(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { fx, pal } = a;
  const pw = 46;
  const top = 78;
  for (let i = -1; i <= 1; i++) {
    const x = fx + i * pw - pw / 2;
    rect(ctx, x, top, pw, GROUND - top, '#f3e4c4');
    // 屏心小山水
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 5, top + 6, pw - 10, GROUND - top - 14);
    ctx.clip();
    ctx.fillStyle = pal.hillFar;
    ctx.beginPath();
    ctx.moveTo(x, GROUND);
    ctx.lineTo(x + pw * 0.35, top + 40 + i * 6);
    ctx.lineTo(x + pw * 0.7, top + 56);
    ctx.lineTo(x + pw, top + 34 - i * 5);
    ctx.lineTo(x + pw, GROUND);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#9c3b22';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 2, top + 2, pw - 4, GROUND - top - 4);
    ctx.strokeStyle = a.ink;
    ctx.lineWidth = 2;
  }
}

function flags(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx, t } = a;
  // 城垛
  ctx.beginPath();
  ctx.moveTo(sx - 56, GROUND);
  ctx.lineTo(sx - 56, 118);
  for (let x = -56; x < 56; x += 16) {
    ctx.lineTo(sx + x, 110);
    ctx.lineTo(sx + x + 8, 110);
    ctx.lineTo(sx + x + 8, 118);
    ctx.lineTo(sx + x + 16, 118);
  }
  ctx.lineTo(sx + 56, GROUND);
  ctx.closePath();
  fillStroke(ctx, '#c9a27a');
  ctx.beginPath();
  for (let y = 130; y < GROUND; y += 12) {
    ctx.moveTo(sx - 56, y);
    ctx.lineTo(sx + 56, y);
  }
  ctx.stroke();
  // 中式古战旗（朱红帅旗 + 墨青牙旗，锯齿火焰边与菱形金纹，避免圆点歧义）
  const poles: Array<[number, number, string, string, string]> = [
    [-34, 34, '#b8241c', '#f2c230', '帅'],
    [26, 50, '#1f3f6e', '#e8c25a', '军']
  ];
  for (const [dx, top, cloth, edge, glyph] of poles) {
    const x = sx + dx;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, 112);
    ctx.lineTo(x, top);
    ctx.stroke();
    // 旗杆顶红缨矛头
    ctx.beginPath();
    ctx.moveTo(x, top - 6);
    ctx.lineTo(x + 3.5, top + 1);
    ctx.lineTo(x - 3.5, top + 1);
    ctx.closePath();
    fillStroke(ctx, edge);

    ctx.lineWidth = 1.8;
    const wave = (k: number) => Math.sin(t * 3 + k + dx) * 2.5;
    // 传统燕尾/锯齿边中式战旗
    ctx.beginPath();
    ctx.moveTo(x, top + 2);
    ctx.quadraticCurveTo(x + 17, top + wave(0), x + 36, top + 4 + wave(1));
    ctx.lineTo(x + 31, top + 11 + wave(1.5));
    ctx.lineTo(x + 36, top + 18 + wave(2));
    ctx.lineTo(x + 31, top + 25 + wave(1.5));
    ctx.lineTo(x + 36, top + 32 + wave(1));
    ctx.quadraticCurveTo(x + 17, top + 29 + wave(0), x, top + 34);
    ctx.closePath();
    fillStroke(ctx, cloth);

    // 金色中式菱形框 + 书法字
    const cx = x + 15;
    const cy = top + 18 + wave(0) * 0.45;
    ctx.save();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 8);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = edge;
    ctx.font = '900 10px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, cx, cy + 0.5);
    ctx.restore();
  }
}

function moonWindow(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { fx, fs } = a;
  const cy = 172 - 80 * fs;
  const r = 64 * fs;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 250, 232, 0.55)';
  ctx.beginPath();
  ctx.arc(fx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9c3b22';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = a.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(fx, cy, r + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function bookshelf(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  const x = sx - 34;
  const top = 80;
  rect(ctx, x, top, 68, GROUND - top, '#8a5a3a');
  const colors = ['#c8452e', '#2f6a8a', '#e6b04a', '#5a8f6a', '#f3e4c4', '#6b4fa0'];
  for (let row = 0; row < 3; row++) {
    const y = top + 6 + row * 25;
    let cx = x + 6;
    let k = row * 2;
    while (cx < x + 60) {
      const bw = 6 + ((k * 7) % 5);
      const bh = 15 + ((k * 3) % 5);
      if (k % 4 === 3) {
        // 卷轴横放
        ctx.beginPath();
        ctx.arc(cx + 5, y + 19 - 5, 5, 0, Math.PI * 2);
        fillStroke(ctx, '#f3e4c4');
        cx += 12;
      } else {
        rect(ctx, cx, y + 19 - bh, bw, bh, colors[k % colors.length]);
        cx += bw + 1;
      }
      k++;
    }
    ctx.beginPath();
    ctx.moveTo(x, y + 20);
    ctx.lineTo(x + 68, y + 20);
    ctx.stroke();
  }
}

function incense(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx, t, fx, fs } = a;
  // 背光
  ctx.save();
  ctx.fillStyle = 'rgba(255, 214, 120, 0.45)';
  ctx.strokeStyle = '#e0a83a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(fx, 172 - 96 * fs, 30 * fs, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // 香炉（鼎）
  ctx.beginPath();
  ctx.moveTo(sx - 16, GROUND - 4);
  ctx.lineTo(sx - 20, GROUND + 10);
  ctx.moveTo(sx + 16, GROUND - 4);
  ctx.lineTo(sx + 20, GROUND + 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(sx, GROUND - 14, 24, 16, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#d9b44a');
  rect(ctx, sx - 27, GROUND - 32, 54, 7, '#a8743a');
  for (const dx of [-20, 14]) rect(ctx, sx + dx, GROUND - 42, 6, 10, '#a8743a');
  for (const dx of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.moveTo(sx + dx, GROUND - 32);
    ctx.lineTo(sx + dx, GROUND - 46);
    ctx.stroke();
  }
  smoke(ctx, sx - 4, GROUND - 48, t);
}

function cabinet(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  const x = sx - 36;
  const top = 82;
  rect(ctx, x, top, 72, GROUND - top, '#a8743a');
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const dx = x + 5 + c * 21.5;
      const dy = top + 5 + r * 18;
      rect(ctx, dx, dy, 19, 15, '#e8c27a');
      ctx.beginPath();
      ctx.arc(dx + 9.5, dy + 8, 1.8, 0, Math.PI * 2);
      fillStroke(ctx, '#7a2e1d');
    }
  }
  // 葫芦
  ctx.beginPath();
  ctx.arc(x + 58, top - 8, 6, 0, Math.PI * 2);
  fillStroke(ctx, '#e0a83a');
  ctx.beginPath();
  ctx.arc(x + 58, top - 20, 4.2, 0, Math.PI * 2);
  fillStroke(ctx, '#e0a83a');
}

function field(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  // 田垄
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, GROUND, W, 70);
  ctx.clip();
  for (let i = -6; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#8cc152' : '#6fa63e';
    ctx.beginPath();
    ctx.moveTo(i * 44, 230);
    ctx.lineTo(i * 44 + 44, 230);
    ctx.lineTo(W / 2 + (i - 2.5) * 12 + 12, GROUND);
    ctx.lineTo(W / 2 + (i - 2.5) * 12, GROUND);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  ctx.lineTo(W, GROUND);
  ctx.stroke();
  // 稻束
  for (const dx of [-14, 14]) {
    const x = sx + dx;
    ctx.beginPath();
    ctx.moveTo(x - 12, GROUND + 6);
    ctx.lineTo(x - 4, GROUND - 30);
    ctx.lineTo(x + 4, GROUND - 30);
    ctx.lineTo(x + 12, GROUND + 6);
    ctx.closePath();
    fillStroke(ctx, '#e8b84a');
    rect(ctx, x - 7, GROUND - 14, 14, 4, '#a8743a');
    ctx.strokeStyle = '#b8862a';
    ctx.beginPath();
    for (const k of [-3, 0, 3]) {
      ctx.moveTo(x + k, GROUND - 30);
      ctx.quadraticCurveTo(x + k * 3, GROUND - 42, x + k * 4 + 4, GROUND - 40);
    }
    ctx.stroke();
    ctx.strokeStyle = a.ink;
  }
}

function boat(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx, t } = a;
  // 水面
  ctx.fillStyle = '#4f9ac0';
  ctx.fillRect(0, GROUND - 6, W, 24);
  ctx.beginPath();
  ctx.moveTo(0, GROUND - 6);
  ctx.lineTo(W, GROUND - 6);
  ctx.moveTo(0, GROUND + 18);
  ctx.lineTo(W, GROUND + 18);
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.6;
  for (let x = 8; x < W; x += 34) {
    const y = GROUND + 4 + Math.sin(t * 2 + x) * 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 6, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.restore();
  const bob = Math.sin(t * 1.8) * 1.6;
  const y = GROUND - 2 + bob;
  ctx.beginPath();
  ctx.moveTo(sx - 40, y - 10);
  ctx.lineTo(sx + 40, y - 10);
  ctx.quadraticCurveTo(sx + 32, y + 6, sx + 20, y + 6);
  ctx.lineTo(sx - 26, y + 6);
  ctx.quadraticCurveTo(sx - 36, y + 4, sx - 40, y - 10);
  ctx.closePath();
  fillStroke(ctx, '#a8743a');
  ctx.beginPath();
  ctx.moveTo(sx - 4, y - 10);
  ctx.lineTo(sx - 4, y - 64);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx - 2, y - 62);
  ctx.quadraticCurveTo(sx + 26, y - 44, sx + 30, y - 14);
  ctx.lineTo(sx - 2, y - 14);
  ctx.closePath();
  fillStroke(ctx, '#f3e4c4');
  ctx.beginPath();
  for (let k = 1; k < 4; k++) {
    ctx.moveTo(sx - 2, y - 62 + k * 12);
    ctx.lineTo(sx + 8 + k * 6, y - 62 + k * 12);
  }
  ctx.stroke();
}

function kiln(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx, t } = a;
  ctx.beginPath();
  ctx.moveTo(sx - 40, GROUND);
  ctx.quadraticCurveTo(sx - 40, GROUND - 62, sx, GROUND - 64);
  ctx.quadraticCurveTo(sx + 40, GROUND - 62, sx + 40, GROUND);
  ctx.closePath();
  fillStroke(ctx, '#b9532f');
  rect(ctx, sx + 12, GROUND - 84, 12, 26, '#8a3a22');
  const flicker = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 5.3);
  ctx.beginPath();
  ctx.moveTo(sx - 14, GROUND);
  ctx.lineTo(sx - 14, GROUND - 16);
  ctx.arc(sx, GROUND - 16, 14, Math.PI, 0);
  ctx.lineTo(sx + 14, GROUND);
  ctx.closePath();
  ctx.fillStyle = `rgba(255, ${Math.round(150 + 60 * flicker)}, 60, 1)`;
  ctx.fill();
  ctx.stroke();
  smoke(ctx, sx + 16, GROUND - 88, t, 'rgba(240,235,225,0.8)');
  // 陶罐
  for (const [dx, c] of [[-54, '#e8a85a'], [50, '#5f9a6a']] as const) {
    ctx.beginPath();
    ctx.ellipse(sx + dx, GROUND - 8, 9, 11, 0, 0, Math.PI * 2);
    fillStroke(ctx, c);
    rect(ctx, sx + dx - 5, GROUND - 22, 10, 5, c);
  }
}

function loom(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  for (const dx of [-34, 34]) rect(ctx, sx + dx - 4, 86, 8, GROUND - 86, '#8a5a3a');
  rect(ctx, sx - 40, 84, 80, 8, '#a8743a');
  rect(ctx, sx - 30, 92, 60, 40, '#f3e4c4');
  const threads = ['#c8452e', '#2f6a8a', '#e6b04a', '#5a8f6a'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = threads[i];
    ctx.fillRect(sx - 30, 96 + i * 9, 60, 5);
  }
  ctx.strokeRect(sx - 30, 92, 60, 40);
  ctx.beginPath();
  ctx.ellipse(sx, 140, 30, 5, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#c8452e');
}

function shop(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx, t, job } = a;
  // 店檐
  for (const dx of [-38, 38]) rect(ctx, sx + dx - 3, 84, 6, GROUND - 84, '#8a3a22');
  ctx.beginPath();
  ctx.moveTo(sx - 54, 88);
  ctx.quadraticCurveTo(sx, 74, sx + 54, 88);
  ctx.lineTo(sx + 44, 70);
  ctx.lineTo(sx - 44, 70);
  ctx.closePath();
  fillStroke(ctx, '#2f7a68');
  // 柜台与货物
  rect(ctx, sx - 40, GROUND - 26, 80, 26, '#c9a27a');
  const goods = ['#e0703a', '#e6b04a', '#5f9a6a', '#c8452e', '#6d8fb8'];
  goods.forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(sx - 30 + i * 15, GROUND - 31, 5.5, 0, Math.PI * 2);
    fillStroke(ctx, c);
  });
  // 幌子
  const char = /茶/.test(job) ? '茶' : /酒/.test(job) ? '酒' : /药/.test(job) ? '药' : /盐/.test(job) ? '盐' : /票号|银/.test(job) ? '银' : '市';
  const px = sx + 56;
  ctx.beginPath();
  ctx.moveTo(px, GROUND);
  ctx.lineTo(px, 52);
  ctx.stroke();
  const sway = Math.sin(t * 2.2) * 2;
  ctx.beginPath();
  ctx.moveTo(px, 58);
  ctx.lineTo(px + 22, 58 + sway * 0.3);
  ctx.lineTo(px + 22 + sway, 100);
  ctx.lineTo(px + 11 + sway, 94);
  ctx.lineTo(px + sway * 0.8, 100);
  ctx.closePath();
  fillStroke(ctx, '#c8241f');
  ctx.fillStyle = '#fff2d0';
  ctx.font = '900 15px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, px + 11 + sway * 0.5, 74);
}

function drum(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  ctx.beginPath();
  ctx.moveTo(sx - 22, GROUND);
  ctx.lineTo(sx, GROUND - 40);
  ctx.lineTo(sx + 22, GROUND);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(sx, GROUND - 46, 26, 22, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#c8241f');
  ctx.beginPath();
  ctx.ellipse(sx - 6, GROUND - 46, 16, 20, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#f3e4c4');
  ctx.fillStyle = '#e6b04a';
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(sx - 6 + Math.cos(ang) * 17, GROUND - 46 + Math.sin(ang) * 21, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function scroll(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx, pal } = a;
  rect(ctx, sx - 30, 60, 60, 6, '#8a3a22');
  rect(ctx, sx - 26, 66, 52, 80, '#f3e4c4');
  ctx.save();
  ctx.beginPath();
  ctx.rect(sx - 22, 70, 44, 72);
  ctx.clip();
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(sx - 22, 142);
  ctx.lineTo(sx - 8, 96);
  ctx.lineTo(sx + 2, 116);
  ctx.lineTo(sx + 14, 88);
  ctx.lineTo(sx + 22, 142);
  ctx.fill();
  ctx.fillStyle = '#c8241f';
  ctx.beginPath();
  ctx.arc(sx + 12, 80, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  rect(ctx, sx - 30, 146, 60, 6, '#8a3a22');
}

function signpost(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  rect(ctx, sx - 3, 90, 6, GROUND - 90, '#8a5a3a');
  ctx.beginPath();
  ctx.moveTo(sx - 30, 96);
  ctx.lineTo(sx + 26, 96);
  ctx.lineTo(sx + 34, 104);
  ctx.lineTo(sx + 26, 112);
  ctx.lineTo(sx - 30, 112);
  ctx.closePath();
  fillStroke(ctx, '#e8c27a');
  // 包袱
  ctx.beginPath();
  ctx.ellipse(sx - 30, GROUND - 10, 16, 12, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#2f6a8a');
  ctx.beginPath();
  ctx.moveTo(sx - 36, GROUND - 20);
  ctx.lineTo(sx - 30, GROUND - 26);
  ctx.lineTo(sx - 24, GROUND - 20);
  ctx.stroke();
  // 远路
  ctx.save();
  ctx.strokeStyle = 'rgba(255,250,235,0.7)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx + 20, GROUND + 50);
  ctx.quadraticCurveTo(sx + 40, GROUND + 10, sx + 90, GROUND + 2);
  ctx.stroke();
  ctx.restore();
}

function factory(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx, t, job } = a;
  if (/航天/.test(job)) {
    ctx.beginPath();
    ctx.moveTo(sx, 34);
    ctx.quadraticCurveTo(sx + 16, 60, sx + 14, 132);
    ctx.lineTo(sx - 14, 132);
    ctx.quadraticCurveTo(sx - 16, 60, sx, 34);
    ctx.closePath();
    fillStroke(ctx, '#f4f1ea');
    ctx.beginPath();
    ctx.arc(sx, 78, 6, 0, Math.PI * 2);
    fillStroke(ctx, '#6d8fb8');
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx + 12 * s, 112);
      ctx.lineTo(sx + 26 * s, 140);
      ctx.lineTo(sx + 13 * s, 132);
      ctx.closePath();
      fillStroke(ctx, '#c8452e');
    }
    rect(ctx, sx - 34, 140, 68, GROUND - 140, '#8fa3b8');
    return;
  }
  if (/铁路|高铁|机务/.test(job)) {
    rect(ctx, sx - 60, GROUND - 40, 110, 34, /高铁/.test(job) ? '#f4f1ea' : '#2f5f3a');
    ctx.beginPath();
    ctx.moveTo(sx + 50, GROUND - 40);
    ctx.quadraticCurveTo(sx + 74, GROUND - 30, sx + 72, GROUND - 6);
    ctx.lineTo(sx + 50, GROUND - 6);
    ctx.closePath();
    fillStroke(ctx, /高铁/.test(job) ? '#f4f1ea' : '#2f5f3a');
    ctx.fillStyle = '#c8452e';
    ctx.fillRect(sx - 60, GROUND - 18, 132, 4);
    for (let k = 0; k < 4; k++) rect(ctx, sx - 52 + k * 26, GROUND - 34, 16, 10, '#9fd0e6');
    for (const dx of [-40, -10, 30]) {
      ctx.beginPath();
      ctx.arc(sx + dx, GROUND - 4, 6, 0, Math.PI * 2);
      fillStroke(ctx, '#3a3a3a');
    }
    return;
  }
  // 厂房 + 烟囱 + 齿轮
  ctx.beginPath();
  ctx.moveTo(sx - 50, GROUND);
  ctx.lineTo(sx - 50, 112);
  for (let k = 0; k < 3; k++) {
    ctx.lineTo(sx - 50 + k * 30 + 30, 96);
    ctx.lineTo(sx - 50 + k * 30 + 30, 112);
  }
  ctx.lineTo(sx + 40, GROUND);
  ctx.closePath();
  fillStroke(ctx, '#c9a27a');
  for (let k = 0; k < 3; k++) rect(ctx, sx - 42 + k * 28, 124, 14, 12, '#9fd0e6');
  rect(ctx, sx + 42, 62, 12, GROUND - 62, '#b8322a');
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(sx + 42, 70, 12, 5);
  smoke(ctx, sx + 44, 60, t, 'rgba(250,245,235,0.85)');
}

function desk(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  rect(ctx, sx - 40, GROUND - 30, 80, 6, '#c9a27a');
  for (const dx of [-36, 32]) rect(ctx, sx + dx, GROUND - 24, 4, 24, '#8a5a3a');
  rect(ctx, sx - 22, GROUND - 66, 44, 30, '#2b2d42');
  ctx.fillStyle = '#7ec8ff';
  ctx.fillRect(sx - 18, GROUND - 62, 36, 22);
  ctx.fillStyle = '#f4f1ea';
  for (let k = 0; k < 3; k++) ctx.fillRect(sx - 14, GROUND - 58 + k * 6, 18 - k * 4, 2.4);
  rect(ctx, sx - 3, GROUND - 36, 6, 6, '#2b2d42');
  // 盆栽
  rect(ctx, sx + 26, GROUND - 42, 10, 12, '#e0703a');
  ctx.beginPath();
  ctx.ellipse(sx + 31, GROUND - 50, 9, 8, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#5f9a6a');
}

function firewoodStack(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  // 树桩
  rect(ctx, sx - 28, GROUND - 16, 22, 16, '#8a5a3a');
  ctx.beginPath();
  ctx.ellipse(sx - 17, GROUND - 16, 11, 4, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#d9b482');
  // 捆扎好的干柴垛（横截圆木叠放 + 麻绳）
  const logs: Array<[number, number]> = [
    [6, -6], [16, -6], [26, -6],
    [11, -14], [21, -14],
    [16, -22]
  ];
  for (const [dx, dy] of logs) {
    ctx.beginPath();
    ctx.arc(sx + dx, GROUND + dy, 5.2, 0, Math.PI * 2);
    fillStroke(ctx, '#a86e3c');
    ctx.beginPath();
    ctx.arc(sx + dx, GROUND + dy, 2.2, 0, Math.PI * 2);
    fillStroke(ctx, '#e2c290');
  }
  // 捆柴草绳
  ctx.save();
  ctx.strokeStyle = '#d9b44a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx + 4, GROUND - 18);
  ctx.quadraticCurveTo(sx + 16, GROUND - 26, sx + 28, GROUND - 18);
  ctx.stroke();
  ctx.restore();
}

function oxMeadow(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  // 远处吃草的小水牛剪影
  const y = GROUND - 16;
  ctx.beginPath();
  ctx.ellipse(sx, y, 22, 13, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#5c5552');
  // 牛腿
  ctx.lineWidth = 3;
  for (const dx of [-13, -6, 7, 14]) {
    ctx.beginPath();
    ctx.moveTo(sx + dx, y + 8);
    ctx.lineTo(sx + dx, GROUND);
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  // 牛头与弯角
  ctx.beginPath();
  ctx.ellipse(sx - 23, y - 4, 8, 7, -0.2, 0, Math.PI * 2);
  fillStroke(ctx, '#5c5552');
  ctx.beginPath();
  ctx.moveTo(sx - 25, y - 10);
  ctx.quadraticCurveTo(sx - 32, y - 18, sx - 24, y - 20);
  ctx.moveTo(sx - 20, y - 10);
  ctx.quadraticCurveTo(sx - 16, y - 18, sx - 21, y - 20);
  ctx.stroke();
}

function schoolBoard(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  // 现代校园小黑板
  rect(ctx, sx - 36, GROUND - 66, 72, 44, '#2d5a46');
  ctx.save();
  ctx.strokeStyle = '#a86e3c';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(sx - 36, GROUND - 66, 72, 44);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(sx - 26, GROUND - 54 + i * 10);
    ctx.lineTo(sx + 10 - i * 8, GROUND - 54 + i * 10);
    ctx.stroke();
  }
  ctx.restore();
  // 黑板支架
  for (const dx of [-24, 24]) {
    ctx.beginPath();
    ctx.moveTo(sx + dx, GROUND - 22);
    ctx.lineTo(sx + dx, GROUND);
    ctx.stroke();
  }
}

function studyDesk(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { sx } = a;
  // 古代私塾小书案 + 线装书 + 笔山
  rect(ctx, sx - 34, GROUND - 26, 68, 6, '#8a5a3a');
  for (const dx of [-28, 24]) rect(ctx, sx + dx, GROUND - 20, 4, 20, '#6e4526');
  // 书本叠放
  rect(ctx, sx - 22, GROUND - 34, 22, 8, '#3a6fa8');
  rect(ctx, sx - 20, GROUND - 40, 18, 6, '#f3e4c4');
  // 笔筒
  rect(ctx, sx + 12, GROUND - 40, 10, 14, '#c99a5b');
  ctx.beginPath();
  ctx.moveTo(sx + 15, GROUND - 40);
  ctx.lineTo(sx + 13, GROUND - 50);
  ctx.moveTo(sx + 19, GROUND - 40);
  ctx.lineTo(sx + 21, GROUND - 49);
  ctx.stroke();
}

function kite(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const { fx, fs, t } = a;
  const side = fx > W / 2 ? -1 : 1;
  const kx = fx + side * 96 + Math.sin(t * 1.3) * 6;
  const ky = 46 + Math.sin(t * 1.7) * 5;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(40,30,20,0.6)';
  ctx.beginPath();
  ctx.moveTo(kx, ky + 18);
  ctx.quadraticCurveTo((kx + fx) / 2, ky + 60, fx + side * 24 * fs, 172 - 26 * fs);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(kx, ky - 18);
  ctx.lineTo(kx + 14, ky);
  ctx.lineTo(kx, ky + 18);
  ctx.lineTo(kx - 14, ky);
  ctx.closePath();
  fillStroke(ctx, '#c8241f');
  ctx.beginPath();
  ctx.moveTo(kx, ky - 18);
  ctx.lineTo(kx, ky + 18);
  ctx.moveTo(kx - 14, ky);
  ctx.lineTo(kx + 14, ky);
  ctx.stroke();
  ctx.fillStyle = '#f2c230';
  for (let k = 1; k <= 3; k++) {
    const tx = kx + Math.sin(t * 3 + k) * 4;
    ctx.beginPath();
    ctx.arc(tx, ky + 18 + k * 8, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function workbench(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const x = a.sx;
  rect(ctx, x - 38, GROUND - 29, 76, 7, '#a86e3c');
  for (const dx of [-31, 26]) rect(ctx, x + dx, GROUND - 22, 5, 22, '#6e4526');
  rect(ctx, x - 22, GROUND - 44, 22, 15, '#d9b482');
  rect(ctx, x + 14, GROUND - 51, 4, 22, '#6e4526');
  rect(ctx, x + 7, GROUND - 54, 19, 8, '#8fa3b8');
}

function drawIndoorVocation(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  const x = a.sx;
  switch (a.setting) {
    case 'home': break; // 家具由室内背景绘制，保留家居空间，不混入工作场景。
    case 'study':
      if (a.isModern) schoolBoard(ctx, a);
      else { bookshelf(ctx, a); studyDesk(ctx, a); }
      break;
    case 'office': case 'studio':
      if (a.isModern) desk(ctx, a);
      else studyDesk(ctx, a);
      break;
    case 'workshop':
      if (careerAppearance(a.job, Boolean(a.isModern))?.scene === 'loom') loom(ctx, a);
      else if (careerAppearance(a.job, Boolean(a.isModern))?.scene === 'kiln') kiln(ctx, a);
      else workbench(ctx, a);
      break;
    case 'clinic':
      if (!a.isModern) cabinet(ctx, a);
      else {
        rect(ctx, x - 38, 111, 76, 10, '#f1f4ee');
        for (const dx of [-29, 25]) rect(ctx, x + dx, 121, 4, 39, '#8fa3a5');
        rect(ctx, x - 31, 99, 18, 12, '#d6e3dc');
      }
      break;
    case 'shop': case 'kitchen':
      rect(ctx, x - 39, 123, 78, 37, '#ab835e');
      rect(ctx, x - 43, 117, 86, 8, '#d5bc91');
      if (a.setting === 'kitchen') {
        rect(ctx, x - 17, 102, 34, 15, '#71818a');
        ctx.beginPath(); ctx.ellipse(x, 102, 18, 4, 0, 0, Math.PI * 2); fillStroke(ctx, a.isModern ? '#c1c8bf' : '#ad7550');
      } else {
        for (const dx of [-25, 0, 25]) rect(ctx, x + dx - 7, 102, 14, 15, '#c5aa80');
      }
      break;
    case 'stage': drum(ctx, a); break;
    case 'temple': incense(ctx, a); break;
    case 'factory':
      rect(ctx, x - 37, 101, 74, 59, '#91a29a');
      rect(ctx, x - 29, 109, 23, 20, '#dfe5d8');
      ctx.beginPath(); ctx.arc(x + 20, 129, 15, 0, Math.PI * 2); fillStroke(ctx, '#aebcba');
      for (const dx of [-23, -11, 1]) { ctx.beginPath(); ctx.arc(x + dx, 144, 3, 0, Math.PI * 2); fillStroke(ctx, '#b65d57'); }
      break;
    case 'mine':
      if (!a.isModern) {
        rect(ctx, x - 19, 135, 38, 25, '#b29367');
        for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.arc(x + dx, 134, 8, 0, Math.PI * 2); fillStroke(ctx, '#93968b'); }
        break;
      }
      rect(ctx, x - 27, 131, 54, 25, '#777a75');
      for (const dx of [-17, 17]) { ctx.beginPath(); ctx.arc(x + dx, 159, 6, 0, Math.PI * 2); fillStroke(ctx, '#494f4d'); }
      break;
  }
}

/** 职业场景：画在远景之后、人物之前 */
export function drawVocationBackdrop(ctx: CanvasRenderingContext2D, a: BackdropArgs) {
  ctx.save();
  ctx.strokeStyle = a.ink;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (a.year !== undefined && a.year < -10000) {
    // 早期石器角色不出现后世作坊的桌、织机或窑炉。
    if (a.voc === 'craft' || a.voc === 'industry') {
      for (const [dx, dy] of [[-15, -4], [0, -10], [14, -3]]) {
        ctx.beginPath(); ctx.ellipse(a.sx + dx, GROUND + dy, 11, 7, 0, 0, Math.PI * 2); fillStroke(ctx, '#9b9b8c');
      }
    }
    ctx.restore(); return;
  }
  if (a.setting && a.setting !== 'outdoor') {
    drawIndoorVocation(ctx, a);
    ctx.restore();
    return;
  }
  switch (a.voc) {
    case 'royal':
      parasol(ctx, a);
      break;
    case 'official':
      screen(ctx, a);
      break;
    case 'military':
      flags(ctx, a);
      break;
    case 'scholar':
      if (a.isModern) {
        schoolBoard(ctx, a);
      } else {
        moonWindow(ctx, a);
        bookshelf(ctx, a);
      }
      break;
    case 'religious':
      incense(ctx, a);
      break;
    case 'doctor':
      if (a.isModern) {
        // 现代医院/诊所标识牌
        rect(ctx, a.sx - 26, GROUND - 58, 52, 42, '#f4f1ea');
        ctx.fillStyle = '#d63a2f';
        ctx.fillRect(a.sx - 5, GROUND - 49, 10, 24);
        ctx.fillRect(a.sx - 12, GROUND - 42, 24, 10);
        rect(ctx, a.sx - 4, GROUND - 16, 8, 16, '#8fa3b8');
      } else {
        cabinet(ctx, a);
      }
      break;
    case 'farmer':
      field(ctx, a);
      break;
    case 'water':
      boat(ctx, a);
      break;
    case 'craft':
      if (careerAppearance(a.job, Boolean(a.isModern))?.scene === 'loom') loom(ctx, a);
      else if (careerAppearance(a.job, Boolean(a.isModern))?.scene === 'kiln') kiln(ctx, a);
      else workbench(ctx, a);
      break;
    case 'merchant':
      shop(ctx, a);
      break;
    case 'artist':
      if (careerAppearance(a.job, Boolean(a.isModern))?.scene === 'kiln') kiln(ctx, a);
      else if (getCareerProfile(a.job)?.category === 'art') {
        if (a.isModern) desk(ctx, a);
        else scroll(ctx, a);
      } else if (/画/.test(a.job) || /书/.test(a.job)) scroll(ctx, a);
      else drum(ctx, a);
      break;
    case 'traveler':
      signpost(ctx, a);
      break;
    case 'industry':
      if (a.isModern) factory(ctx, a);
      else workbench(ctx, a);
      break;
    case 'office':
      desk(ctx, a);
      break;
    case 'child':
      if (/拾柴|樵/.test(a.job)) {
        firewoodStack(ctx, a);
      } else if (/放牛|牧/.test(a.job)) {
        oxMeadow(ctx, a);
      } else if (/私塾|书/.test(a.job)) {
        studyDesk(ctx, a);
      } else if (/小学|中学|高中|学/.test(a.job) && a.isModern) {
        schoolBoard(ctx, a);
      } else if (!a.isToddler) {
        kite(ctx, a);
      }
      break;
    case 'none':
      break;
  }
  ctx.restore();
}

/** 职业在身上的特征：将士铠甲、匠人围裙。坐标为人物本地坐标（脚底为原点） */
export function drawVocationBody(
  ctx: CanvasRenderingContext2D,
  voc: Vocation,
  garm: Garment,
  isModern: boolean,
  isFemale: boolean
) {
  if (voc === 'military' && !isModern) {
    const w = isFemale ? 20 : 25;
    ctx.fillStyle = garm.trim;
    ctx.beginPath();
    ctx.roundRect(-w, -54, w * 2, 36, 5);
    ctx.fill();
    ctx.stroke();
    // 甲片
    ctx.lineWidth = 1.3;
    for (let row = 0; row < 4; row++) {
      const y = -48 + row * 8;
      ctx.beginPath();
      for (let x = -w + 5; x < w; x += 8) {
        ctx.moveTo(x - 4, y);
        ctx.arc(x, y, 4, Math.PI, 0, true);
      }
      ctx.stroke();
    }
    // 护肩
    ctx.lineWidth = 2.2;
    ctx.fillStyle = garm.sash;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * (w + 7), -54, 12, 8, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // 护心镜
    ctx.fillStyle = '#f2e3b5';
    ctx.beginPath();
    ctx.arc(0, -40, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (voc === 'craft' || (voc === 'merchant' && isModern)) {
    ctx.fillStyle = '#e8d6b0';
    ctx.beginPath();
    ctx.moveTo(-14, -40);
    ctx.lineTo(14, -40);
    ctx.lineTo(18, -2);
    ctx.lineTo(-18, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(-7, -24, 14, 9);
    ctx.stroke();
  } else if (voc === 'royal') {
    // 龙纹团花
    ctx.fillStyle = garm.trim;
    ctx.beginPath();
    ctx.arc(0, -36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -36, 4.5, 0.3, Math.PI * 1.7);
    ctx.stroke();
  } else if (voc === 'official' && !isModern) {
    // 官服补子
    ctx.fillStyle = garm.trim;
    ctx.beginPath();
    ctx.rect(-11, -44, 22, 18);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -35, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}
