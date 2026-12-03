/**
 * 揭晓仪式：按稀有度递进的东方现代演出
 *  N   直接翻面
 *  R   石青水波
 *  SR  暗场 + 紫藤祥云带 + 浮光
 *  SSR 暗场 + 鎏金光带 + 朱红印章盖下「极稀有」
 *  UR  四拍鼓点蓄力 → 五彩折扇展开「至臻」→ 卡片裹着全息箔出场 → 化光 → 落梅
 * 卡片何时翻开（REVEAL_PRESENT）、按钮何时解锁（REVEAL_DONE）与原站节奏一致。
 */
import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../engine/audio';
import { Rarity } from '../types/game';

export const REVEAL_PRESENT: Record<Rarity, number> = { N: 0, R: 0, SR: 450, SSR: 3300, UR: 4200 };
export const REVEAL_DONE: Record<Rarity, number> = { N: 550, R: 1100, SR: 1850, SSR: 5400, UR: 7200 };

export const TIER_COLORS: Record<Rarity, string[]> = {
  N: ['#e8e1d2', '#f7f2e7', '#c9bfa9'],
  R: ['#2d6fd0', '#7fb2f0', '#bcd8ff'],
  SR: ['#8b4dff', '#c19cff', '#f29bd2'],
  SSR: ['#f5a623', '#ffd36b', '#ff7a1a', '#fff1cc'],
  UR: ['#e2492f', '#f2c230', '#2e9f7f', '#2b6fd6', '#8b4fd0', '#f0a3b5']
};

export interface CeremonyEvent {
  id: number;
  rarity: Rarity;
  /** 卡包炸开的位置（屏幕坐标） */
  origin?: { x: number; y: number };
  /** 是否为异彩闪卡 */
  isFoil?: boolean;
}

const FOIL_COLORS = ['#fff1cc', '#ff85b3', '#ffd36b', '#6be5d9', '#9b7dff'];

type Shape = 'dot' | 'star' | 'petal' | 'slip';
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  shape: Shape;
  rot: number;
  vr: number;
  gravity: number;
  drag: number;
  delay: number;
}
interface Ring {
  x: number;
  y: number;
  color: string;
  max: number;
  dur: number;
  age: number;
  delay: number;
  width: number;
}
interface Band {
  colors: string[];
  dur: number;
  age: number;
  delay: number;
  thick: number;
  amp: number;
  alpha: number;
  y: number;
}

// ==================== 粒子引擎（模块级，任何地方都可以触发） ====================

const fx = { particles: [] as Particle[], rings: [] as Ring[], bands: [] as Band[], wake: () => {} };

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const range = ([a, b]: [number, number]) => a + Math.random() * (b - a);

export function emit(
  x: number,
  y: number,
  n: number,
  o: { colors: string[]; angle?: number; spread?: number; speed?: [number, number]; life?: [number, number]; size?: [number, number]; gravity?: number; drag?: number; shape?: Shape | Shape[]; jitter?: number; delay?: number }
) {
  for (let i = 0; i < n; i++) {
    const a = (o.angle ?? -Math.PI / 2) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
    const v = range(o.speed ?? [60, 260]);
    fx.particles.push({
      x: x + (Math.random() - 0.5) * (o.jitter ?? 0),
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      age: 0,
      life: range(o.life ?? [0.6, 1.2]),
      size: range(o.size ?? [1.5, 3.5]),
      color: pick(o.colors),
      shape: Array.isArray(o.shape) ? pick(o.shape) : o.shape ?? 'dot',
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 6,
      gravity: o.gravity ?? 200,
      drag: o.drag ?? 1.6,
      delay: o.delay ?? 0
    });
  }
  fx.wake();
}

export function ring(x: number, y: number, color: string, max: number, dur: number, delay = 0, width = 2.5) {
  fx.rings.push({ x, y, color, max, dur, age: 0, delay, width });
  fx.wake();
}

function ripples(x: number, y: number, colors: string[], n: number, max: number, dur: number, gap: number) {
  for (let i = 0; i < n; i++) ring(x, y, colors[i % colors.length], max, dur, i * gap, 3 - i * 0.3);
}

function band(colors: string[], o: { dur: number; thick: number; amp: number; alpha: number; delay?: number; y?: number }) {
  fx.bands.push({ colors, dur: o.dur, age: 0, delay: o.delay ?? 0, thick: o.thick, amp: o.amp, alpha: o.alpha, y: o.y ?? 0.5 });
  fx.wake();
}

/** 从底部缓缓升起的光点（像灯笼的余光） */
function bubbles(x: number, y: number, n: number, colors: string[], spreadX: number, rise: [number, number], window = 1.5) {
  for (let i = 0; i < n; i++) {
    emit(x + (Math.random() - 0.5) * spreadX * 2, y, 1, {
      colors,
      angle: -Math.PI / 2,
      spread: 0.4,
      speed: rise,
      life: [2, 3.2],
      size: [3, 9],
      gravity: -10,
      drag: 0.3,
      delay: Math.random() * window
    });
  }
}

/** 四角星与浮光 */
function floatDots(x: number, y: number, colors: string[], n: number, spread: number) {
  emit(x, y, n, { colors, spread: Math.PI * 2, speed: [20, 140], life: [1, 2], size: [2, 5], gravity: -20, drag: 1.4, shape: ['star', 'dot', 'dot'], jitter: spread });
}

function drawShape(ctx: CanvasRenderingContext2D, p: Particle, r: number) {
  ctx.beginPath();
  if (p.shape === 'star') {
    const k = r * 2.4;
    ctx.moveTo(0, -k);
    ctx.quadraticCurveTo(0, 0, k, 0);
    ctx.quadraticCurveTo(0, 0, 0, k);
    ctx.quadraticCurveTo(0, 0, -k, 0);
    ctx.quadraticCurveTo(0, 0, 0, -k);
    ctx.fill();
  } else if (p.shape === 'petal') {
    // 五瓣梅
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * r * 0.6 + r * 0.5, Math.sin(a) * r * 0.6);
      ctx.arc(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.5, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.shape === 'slip') {
    ctx.fillRect(-r, -r * 0.4, r * 2, r * 0.8);
  } else {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ==================== 组件 ====================

export const Ceremony: React.FC<{ event: CeremonyEvent | null }> = ({ event }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dim, setDim] = useState(0);
  const [rays, setRays] = useState<Rarity | null>(null);
  const [beat, setBeat] = useState(0);
  const [flash, setFlash] = useState<{ id: number; rarity: Rarity } | null>(null);
  const [splash, setSplash] = useState<{ id: number; rarity: Rarity } | null>(null);
  const timers = useRef<number[]>([]);

  // 动画循环
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 光带：横贯屏幕的祥云飘带
      fx.bands = fx.bands.filter((b) => (b.age += dt) < b.delay + b.dur);
      for (const b of fx.bands) {
        const t = (b.age - b.delay) / b.dur;
        if (t < 0) continue;
        const env = Math.sin(Math.PI * Math.min(1, t));
        const cy = h * b.y;
        const thick = h * 0.08 * b.thick;
        const g = ctx.createLinearGradient(0, 0, w, 0);
        b.colors.forEach((c, i) => g.addColorStop(i / Math.max(1, b.colors.length - 1), c));
        ctx.globalAlpha = b.alpha * env;
        ctx.fillStyle = g;
        ctx.beginPath();
        const phase = t * Math.PI * 2;
        for (let x = -20; x <= w + 20; x += 12) {
          const y = cy + Math.sin(x / 70 + phase) * b.amp - thick / 2;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let x = w + 20; x >= -20; x -= 12) ctx.lineTo(x, cy + Math.sin(x / 70 + phase + 0.6) * b.amp + thick / 2);
        ctx.closePath();
        ctx.fill();
        // 卷云
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const x = ((k / 4 + t * 0.6) % 1) * w;
          const y = cy + Math.sin(x / 70 + phase) * b.amp;
          ctx.beginPath();
          ctx.arc(x, y, thick * 0.22, Math.PI * 0.9, Math.PI * 2.4);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // 水波
      fx.rings = fx.rings.filter((r) => (r.age += dt) < r.delay + r.dur);
      for (const r of fx.rings) {
        const t = (r.age - r.delay) / r.dur;
        if (t < 0) continue;
        const e = 1 - Math.pow(1 - t, 3);
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width * (1 - t * 0.6);
        ctx.beginPath();
        ctx.arc(r.x, r.y, 8 + r.max * e, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 粒子
      fx.particles = fx.particles.filter((p) => (p.age += dt) < p.delay + p.life);
      if (fx.particles.length > 700) fx.particles.splice(0, fx.particles.length - 700);
      for (const p of fx.particles) {
        const age = p.age - p.delay;
        if (age < 0) continue;
        p.vx *= Math.exp(-p.drag * dt);
        p.vy = p.vy * Math.exp(-p.drag * dt) + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const t = age / p.life;
        ctx.globalAlpha = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawShape(ctx, p, p.size * (1.15 - 0.4 * t));
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (fx.particles.length || fx.rings.length || fx.bands.length) raf = requestAnimationFrame(frame);
    };
    fx.wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    return () => {
      cancelAnimationFrame(raf);
      fx.wake = () => {};
    };
  }, []);

  // 时间线
  useEffect(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    soundEngine.stopCeremonyAudio();
    // 关闭揭晓时同步清理暗场与粒子，不能只取消后续的定时器。
    setDim(0);
    setRays(null);
    setBeat(0);
    setFlash(null);
    setSplash(null);
    fx.particles.length = 0;
    fx.rings.length = 0;
    fx.bands.length = 0;
    fx.wake();
    if (!event) return;
    const { rarity, isFoil } = event;
    const colors = TIER_COLORS[rarity];
    const at = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
    const W = window.innerWidth;
    const H = window.innerHeight;
    const big = Math.max(W, H);
    const cardCenter = () => {
      const el = document.querySelector('.result-stage .card');
      const r = el?.getBoundingClientRect();
      return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2, r } : { x: W / 2, y: H * 0.45, r: null };
    };
    const o = event.origin ?? { x: W / 2, y: H * 0.45 };

    // 卡包炸开的一瞬
    emit(o.x, o.y, rarity === 'N' ? 26 : 50, { colors, spread: Math.PI * 2, speed: [120, 520], life: [0.5, 1.1], size: [1.5, 3.5], gravity: 260, shape: ['dot', 'slip', 'star'] });
    ring(o.x, o.y, colors[0], big * 0.4, 0.8);
    setFlash({ id: event.id, rarity });
    setSplash(null);
    setRays(null);
    setDim(0);

    if (rarity === 'N') {
      soundEngine.playReveal('N');
      if (isFoil) {
        at(180, () => {
          soundEngine.sfx('foil');
          const c = cardCenter();
          floatDots(c.x, c.y, FOIL_COLORS, 36, (c.r?.width ?? 300) * 0.9);
          soundEngine.playVoice('foil');
        });
      }
      return;
    }
    if (rarity === 'R') {
      soundEngine.sfx('flip');
      at(620, () => {
        soundEngine.playReveal('R');
        const c = cardCenter();
        ripples(c.x, c.y, colors, 2, big * 0.55, 1.7, 0.32);
        floatDots(c.x, c.y, colors, 24, (c.r?.width ?? 300) * 0.8);
        if (isFoil) {
          soundEngine.sfx('foil');
          floatDots(c.x, c.y, FOIL_COLORS, 42, (c.r?.width ?? 300) * 1.0);
          soundEngine.playVoice('foil');
        }
      });
      return;
    }
    if (rarity === 'SR') {
      // SR 保持轻盈紫藤浮光，不做重暗场，避免与 SSR/UR 混淆预期
      setDim(0.24);
      soundEngine.sfx('swell');
      band(['#efe4ff', '#b98cff', '#8b4dff', '#efe4ff'], { dur: 1.2, thick: 0.36, amp: 14, alpha: 0.45, y: 0.46 });
      bubbles(W / 2, H + 10, 22, colors, W * 0.45, [120, 240], 0.9);
      at(450, () => soundEngine.sfx('flip'));
      at(1250, () => {
        soundEngine.playReveal('SR');
        const c = cardCenter();
        ripples(c.x, c.y, colors, 3, big * 0.72, 1.8, 0.28);
        floatDots(c.x, c.y, colors, 54, (c.r?.width ?? 300) * 1.1);
        if (isFoil) {
          soundEngine.sfx('foil');
          floatDots(c.x, c.y, FOIL_COLORS, 50, (c.r?.width ?? 300) * 1.15);
          soundEngine.playVoice('foil');
        }
      });
      [1350, 1550, 1760].forEach((d) => at(d, () => soundEngine.sfx('bloop', 2)));
      at(3400, () => setDim(0));
      return;
    }
    if (rarity === 'SSR') {
      // SSR：先蓄力暗场 + 编钟渐起，再停顿盖下朱红印章，拉满仪式感
      setDim(0.76);
      soundEngine.sfx('gong');
      const gold = ['#fff1cc', '#ffd36b', '#f5a623', '#ff7a1a', '#ffd36b', '#fff1cc'];
      band(gold, { dur: 3.4, thick: 1.35, amp: 26, alpha: 0.82, y: 0.45 });
      band(gold.slice().reverse(), { dur: 3.6, thick: 0.6, amp: 18, alpha: 0.45, delay: 0.35, y: 0.55 });
      bubbles(W / 2, H + 10, 65, colors, W * 0.55, [130, 300], 2.5);
      at(480, () => {
        ring(W / 2, H * 0.46, '#ffd36b', big * 0.45, 1.0);
        soundEngine.sfx('beat');
      });
      at(980, () => {
        setRays('SSR');
        setSplash({ id: event.id, rarity });
      });
      at(1180, () => {
        soundEngine.sfx('stamp');
        soundEngine.playVoice('ssr');
        ring(W / 2, H * 0.46, '#e2492f', big * 0.6, 1.1);
      });
      at(3300, () => {
        setSplash(null);
        soundEngine.sfx('flip');
      });
      at(4450, () => {
        soundEngine.playReveal('SSR');
        const c = cardCenter();
        ripples(c.x, c.y, colors, 6, big, 2.5, 0.26);
        floatDots(c.x, c.y, colors, 85, (c.r?.width ?? 300) * 1.4);
      });
      if (isFoil) {
        at(4750, () => {
          soundEngine.sfx('foil');
          const c = cardCenter();
          floatDots(c.x, c.y, FOIL_COLORS, 64, (c.r?.width ?? 300) * 1.3);
          soundEngine.playVoice('foil');
        });
      }
      [4550, 4740, 4940, 5200, 5480, 5800].forEach((d) => at(d, () => soundEngine.sfx('bloop', 3)));
      for (let k = 0; k < 16; k++) at(5900 + k * 150, () => floatDots(Math.random() * W, H * (0.3 + Math.random() * 0.6), colors, 2, 40));
      at(6600, () => setRays(null));
      at(9000, () => setDim(0));
      return;
    }
    // ---------- UR ----------
    setDim(0.9);
    setRays('UR');
    const cx = W / 2;
    const cy = H * 0.45;
    const pulse = (k: number, scale: number) => {
      ring(cx, cy, colors[k % colors.length], big * scale, 0.9);
      setBeat((b) => b + 1);
      soundEngine.sfx('beat');
    };
    [0, 750, 1350, 1800].forEach((d, i) => at(d + 450, () => pulse(i, 0.35 + i * 0.1)));
    for (let i = 0; i < 8; i++)
      at(1000 + Math.pow(i / 8, 0.7) * 1000, () => floatDots(cx + (Math.random() - 0.5) * W * 0.6, cy + (Math.random() - 0.5) * H * 0.4, colors, 3, 30));
    at(2000, () => {
      soundEngine.sfx('drop');
      soundEngine.playVoice('ur');
      setSplash({ id: event.id, rarity });
      setFlash({ id: event.id + 1, rarity });
      band(colors.concat(colors[0]), { dur: 3, thick: 1.5, amp: 28, alpha: 0.85, y: 0.46 });
      band(colors.slice().reverse(), { dur: 3.2, thick: 0.7, amp: 20, alpha: 0.5, delay: 0.3, y: 0.56 });
      bubbles(W / 2, H + 10, 50, colors, W * 0.55, [140, 320], 2);
    });
    for (let i = 0; i < 4; i++) at(2900 + i * 950 + 420, () => pulse(i + 4, 0.3));
    at(3900, () => setSplash(null));
    at(5100, () => {
      soundEngine.sfx('shimmer');
      // 全息箔层层剥落成光
      const el = document.querySelector('.result-stage .card');
      const r = el?.getBoundingClientRect();
      if (!r) return;
      for (let s = 0; s < 40; s++) {
        at(s * 30, () => {
          const y = r.top + r.height * (s / 40);
          for (let i = 0; i < 7; i++)
            emit(r.left + r.width * Math.random(), y, 1, { colors, angle: -Math.PI / 2, spread: 1.4, speed: [40, 160], life: [0.7, 1.4], size: [1.2, 3], gravity: -60, drag: 1.6, shape: ['dot', 'star'] });
        });
      }
    });
    at(6400, () => {
      soundEngine.sfx('land');
      const c = cardCenter();
      ripples(c.x, c.y, colors, 6, big * 1.1, 2.4, 0.24);
      floatDots(c.x, c.y, colors, 80, (c.r?.width ?? 300) * 1.4);
      for (let k = 0; k < 3; k++)
        at(k * 240, () =>
          emit(W / 2, -12, 30, { colors: ['#f2a7b4', '#f7c6cf', '#e2492f', '#fff1cc'], spread: Math.PI * 2, speed: [30, 150], life: [2.6, 3.8], size: [4, 7], gravity: 120, drag: 1.1, jitter: W * 0.9, shape: 'petal' })
        );
    });
    for (let k = 0; k < 18; k++) at(7200 + k * 140, () => floatDots(Math.random() * W, H * (0.3 + Math.random() * 0.6), colors, 2, 40));
    at(10200, () => {
      setDim(0);
      setRays(null);
    });
  }, [event]);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    soundEngine.stopCeremonyAudio();
  }, []);

  return (
    <>
      <div className="cer-dim" style={{ opacity: dim }} aria-hidden="true" />
      <div className={`cer-rays ${rays ? `go ${rays}` : ''}`} aria-hidden="true" />
      <div key={`beat${beat}`} className={`cer-beat ${beat ? 'go' : ''}`} aria-hidden="true" />
      {flash && <div key={`fl${flash.id}`} className={`cer-flash go ${flash.rarity}`} aria-hidden="true" />}
      {splash?.rarity === 'SSR' && (
        <div key={`ss${splash.id}`} className="cer-seal" aria-hidden="true">
          <div className="cer-seal-burst" />
          <div className="cer-seal-stamp">
            <b>極</b>
            <b>稀</b>
            <b>有</b>
          </div>
          <span className="cer-seal-tag">SSR · 前百萬分之一</span>
        </div>
      )}
      {splash?.rarity === 'UR' && (
        <div key={`ur${splash.id}`} className="cer-fan" aria-hidden="true">
          <svg viewBox="-200 -200 400 220" className="cer-fan-svg">
            {TIER_COLORS.UR.map((c, i) => (
              <path
                key={c}
                className="cer-fan-rib"
                style={{ '--i': i, '--turn': `${-75 + i * 25 + 12.5}deg` } as React.CSSProperties}
                d="M0 0 L-31 -176 A178 178 0 0 1 31 -176 Z"
                fill={c}
              />
            ))}
            <circle r="46" fill="#17130f" />
            <circle r="46" fill="none" stroke="#f6d77a" strokeWidth="2" />
          </svg>
          <div className="cer-fan-text">
            <b>UR</b>
            <span>至 臻</span>
            <small>前億分之一</small>
          </div>
        </div>
      )}
      <canvas ref={canvasRef} className="fx-canvas" aria-hidden="true" />
    </>
  );
};
