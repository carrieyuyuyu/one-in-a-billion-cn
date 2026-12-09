/**
 * 揭晓仪式：音画同步的三段式高级卡演出（总时长约 3 秒，支持点击跳过）
 *  普通卡（N / R）：轻快翻面与柔和光效，与高级卡明显区分
 *  高级卡（SR / SSR / UR）：
 *    1. 蓄力阶段（0 ~ 0.32s）：短暂压暗画面 + 光点向中心收拢 + 蓄力音效
 *    2. 爆发瞬间（~0.32s）：稀有度色柔和全屏光效 + 冲击波 + 粒子爆发 + 轻微震屏 + 爆发冲击音（同帧同步）
 *    3. 角色立体出场（~0.62s ~ 3.0s）：前景/人物/背景三层视差推进 + 轻微旋转 + 轮廓光与地面投影 + 短主题音乐 + 清晰定格
 *    4. 结束或点击跳过：无缝进入正常结算界面，不影响后续抽卡操作
 *  十连抽中非最高稀有度的高级卡使用简化版（~1.25s）。
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import { soundEngine } from '../engine/audio';
import { PersonCard, Rarity } from '../types/game';
import { HighCardShowcase } from './HighCardShowcase';

export interface CeremonyTiming {
  chargeEnd: number;
  entranceAt: number;
  exitAt: number;
  presentAt: number;
  doneAt: number;
}

export function isHighRarity(rarity: Rarity): boolean {
  return rarity === 'SR' || rarity === 'SSR' || rarity === 'UR';
}

export function getCeremonyTiming(rarity: Rarity, simplified = false): CeremonyTiming {
  if (rarity === 'N') {
    return { chargeEnd: 0, entranceAt: 0, exitAt: 360, presentAt: 0, doneAt: 480 };
  }
  if (rarity === 'R') {
    return { chargeEnd: 0, entranceAt: 0, exitAt: 760, presentAt: 0, doneAt: 920 };
  }
  if (simplified) {
    return { chargeEnd: 160, entranceAt: 290, exitAt: 1020, presentAt: 680, doneAt: 1220 };
  }
  if (rarity === 'SR') {
    return { chargeEnd: 300, entranceAt: 580, exitAt: 2420, presentAt: 2320, doneAt: 2700 };
  }
  if (rarity === 'SSR') {
    return { chargeEnd: 320, entranceAt: 620, exitAt: 2720, presentAt: 2620, doneAt: 3000 };
  }
  // UR
  return { chargeEnd: 340, entranceAt: 650, exitAt: 2920, presentAt: 2820, doneAt: 3200 };
}

export const REVEAL_PRESENT: Record<Rarity, number> = {
  N: getCeremonyTiming('N').presentAt,
  R: getCeremonyTiming('R').presentAt,
  SR: getCeremonyTiming('SR').presentAt,
  SSR: getCeremonyTiming('SSR').presentAt,
  UR: getCeremonyTiming('UR').presentAt
};

export const REVEAL_DONE: Record<Rarity, number> = {
  N: getCeremonyTiming('N').doneAt,
  R: getCeremonyTiming('R').doneAt,
  SR: getCeremonyTiming('SR').doneAt,
  SSR: getCeremonyTiming('SSR').doneAt,
  UR: getCeremonyTiming('UR').doneAt
};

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
  /** 抽到的角色卡，用于高级卡立体出场展示 */
  card?: PersonCard;
  /** 十连抽非最高稀有度高级卡采用简化版演出 */
  simplified?: boolean;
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
  /** 若设置，粒子在生命周期内向目标点加速收拢（蓄力能量汇聚） */
  targetX?: number;
  targetY?: number;
  startX?: number;
  startY?: number;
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
  /** true 表示向内收缩聚能环 */
  implode?: boolean;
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
  o: {
    colors: string[];
    angle?: number;
    spread?: number;
    speed?: [number, number];
    life?: [number, number];
    size?: [number, number];
    gravity?: number;
    drag?: number;
    shape?: Shape | Shape[];
    jitter?: number;
    delay?: number;
  }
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

/** 蓄力阶段：光点从四周向中心加速汇聚 */
function emitGather(cx: number, cy: number, n: number, colors: string[], radius: number, lifeSec: number) {
  for (let i = 0; i < n; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = radius * (0.45 + Math.random() * 0.65);
    const sx = cx + Math.cos(angle) * dist;
    const sy = cy + Math.sin(angle) * dist;
    fx.particles.push({
      x: sx,
      y: sy,
      startX: sx,
      startY: sy,
      targetX: cx,
      targetY: cy,
      vx: 0,
      vy: 0,
      age: 0,
      life: lifeSec * (0.72 + Math.random() * 0.28),
      size: range([2, 4.5]),
      color: pick(colors),
      shape: Math.random() > 0.35 ? 'dot' : 'star',
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 5,
      gravity: 0,
      drag: 0,
      delay: Math.random() * lifeSec * 0.2
    });
  }
  fx.wake();
}

export function ring(
  x: number,
  y: number,
  color: string,
  max: number,
  dur: number,
  delay = 0,
  width = 2.5,
  implode = false
) {
  fx.rings.push({ x, y, color, max, dur, age: 0, delay, width, implode });
  fx.wake();
}

function ripples(x: number, y: number, colors: string[], n: number, max: number, dur: number, gap: number) {
  for (let i = 0; i < n; i++) ring(x, y, colors[i % colors.length], max, dur, i * gap, 3.2 - i * 0.35);
}

function band(
  colors: string[],
  o: { dur: number; thick: number; amp: number; alpha: number; delay?: number; y?: number }
) {
  fx.bands.push({
    colors,
    dur: o.dur,
    age: 0,
    delay: o.delay ?? 0,
    thick: o.thick,
    amp: o.amp,
    alpha: o.alpha,
    y: o.y ?? 0.5
  });
  fx.wake();
}

function floatDots(x: number, y: number, colors: string[], n: number, spread: number) {
  emit(x, y, n, {
    colors,
    spread: Math.PI * 2,
    speed: [25, 160],
    life: [0.9, 1.8],
    size: [2, 4.8],
    gravity: -24,
    drag: 1.5,
    shape: ['star', 'dot', 'dot'],
    jitter: spread
  });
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

interface CeremonyProps {
  event: CeremonyEvent | null;
  reduceFlashAndShake?: boolean;
  onSkip?: () => void;
  onComplete?: () => void;
}

export const Ceremony: React.FC<CeremonyProps> = ({
  event,
  reduceFlashAndShake = false,
  onSkip,
  onComplete
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dim, setDim] = useState(0);
  const [rays, setRays] = useState<Rarity | null>(null);
  const [flash, setFlash] = useState<{ id: number; rarity: Rarity } | null>(null);
  const [chargeGlow, setChargeGlow] = useState<Rarity | null>(null);
  const [showShowcase, setShowShowcase] = useState(false);
  const [showcaseExiting, setShowcaseExiting] = useState(false);
  const [skippable, setSkippable] = useState(false);

  const onSkipRef = useRef(onSkip);
  onSkipRef.current = onSkip;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const timelineRafRef = useRef<number>(0);
  const shakeTimerRef = useRef<number | null>(null);

  const systemReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const effectiveReduce = reduceFlashAndShake || systemReducedMotion;
  const effectiveReduceRef = useRef(effectiveReduce);
  effectiveReduceRef.current = effectiveReduce;
  const eventStartRef = useRef(0);

  const clearShake = useCallback(() => {
    if (shakeTimerRef.current) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('cer-shaking', 'cer-shaking-ur');
    }
  }, []);

  const triggerShake = useCallback(
    (rarity: Rarity) => {
      if (effectiveReduceRef.current || typeof document === 'undefined') return;
      clearShake();
      const cls = rarity === 'UR' ? 'cer-shaking-ur' : 'cer-shaking';
      document.documentElement.classList.add(cls);
      shakeTimerRef.current = window.setTimeout(() => {
        document.documentElement.classList.remove('cer-shaking', 'cer-shaking-ur');
        shakeTimerRef.current = null;
      }, 280);
    },
    [clearShake]
  );

  const resetVisualState = useCallback(() => {
    if (timelineRafRef.current) {
      cancelAnimationFrame(timelineRafRef.current);
      timelineRafRef.current = 0;
    }
    clearShake();
    setDim(0);
    setRays(null);
    setFlash(null);
    setChargeGlow(null);
    setShowShowcase(false);
    setShowcaseExiting(false);
    setSkippable(false);
    fx.particles.length = 0;
    fx.rings.length = 0;
    fx.bands.length = 0;
    fx.wake();
  }, [clearShake]);

  // Canvas 粒子、冲击波与光带渲染循环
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

      // 祥云流光带
      fx.bands = fx.bands.filter((b) => (b.age += dt) < b.delay + b.dur);
      for (const b of fx.bands) {
        const t = (b.age - b.delay) / b.dur;
        if (t < 0) continue;
        const env = Math.sin(Math.PI * Math.min(1, t));
        const cy = h * b.y;
        const thick = h * 0.075 * b.thick;
        const g = ctx.createLinearGradient(0, 0, w, 0);
        b.colors.forEach((c, i) => g.addColorStop(i / Math.max(1, b.colors.length - 1), c));
        ctx.globalAlpha = b.alpha * env;
        ctx.fillStyle = g;
        ctx.beginPath();
        const phase = t * Math.PI * 2;
        for (let x = -20; x <= w + 20; x += 14) {
          const y = cy + Math.sin(x / 70 + phase) * b.amp - thick / 2;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let x = w + 20; x >= -20; x -= 14) {
          ctx.lineTo(x, cy + Math.sin(x / 70 + phase + 0.6) * b.amp + thick / 2);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 冲击波 / 聚能收拢环
      fx.rings = fx.rings.filter((r) => (r.age += dt) < r.delay + r.dur);
      for (const r of fx.rings) {
        const t = (r.age - r.delay) / r.dur;
        if (t < 0) continue;
        const e = r.implode ? 1 - Math.pow(t, 2.2) : 1 - Math.pow(1 - t, 3);
        ctx.globalAlpha = r.implode ? Math.sin(Math.PI * Math.min(1, t)) * 0.85 : (1 - t) * 0.88;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width * (r.implode ? 0.6 + t * 0.8 : 1 - t * 0.6);
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(4, 8 + r.max * e), 0, Math.PI * 2);
        ctx.stroke();
      }

      // 粒子（支持普通爆发与向心聚能收拢）
      fx.particles = fx.particles.filter((p) => (p.age += dt) < p.delay + p.life);
      if (fx.particles.length > 650) fx.particles.splice(0, fx.particles.length - 650);
      for (const p of fx.particles) {
        const age = p.age - p.delay;
        if (age < 0) continue;
        const t = Math.min(1, age / p.life);
        if (p.targetX !== undefined && p.targetY !== undefined && p.startX !== undefined && p.startY !== undefined) {
          const ease = t * t * t;
          p.x = p.startX + (p.targetX - p.startX) * ease;
          p.y = p.startY + (p.targetY - p.startY) * ease;
          p.rot += p.vr * dt;
          ctx.globalAlpha = t < 0.15 ? t / 0.15 : 1 - (t - 0.7) / 0.3;
        } else {
          p.vx *= Math.exp(-p.drag * dt);
          p.vy = p.vy * Math.exp(-p.drag * dt) + p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          ctx.globalAlpha = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
        }
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawShape(ctx, p, p.size * (1.15 - 0.35 * t));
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

  // 点击/按键跳过处理（增加 240ms 极短防误触窗口，避免撕包松手余触直接误跳）
  const handleSkip = useCallback(() => {
    if (!skippable) return;
    if (performance.now() - eventStartRef.current < 240) return;
    soundEngine.stopCeremonyAudio();
    resetVisualState();
    onSkipRef.current?.();
  }, [skippable, resetVisualState]);

  useEffect(() => {
    if (!skippable) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [skippable, handleSkip]);

  // 单时钟帧驱动时间线（确保音画严格同步）
  useEffect(() => {
    soundEngine.stopCeremonyAudio();
    resetVisualState();
    if (!event) return;

    const { rarity, isFoil, simplified = false, card } = event;
    const reduced = effectiveReduceRef.current;
    const colors = TIER_COLORS[rarity];
    const W = window.innerWidth;
    const H = window.innerHeight;
    const big = Math.max(W, H);
    const cx = W / 2;
    const cy = H * 0.44;
    const o = event.origin ?? { x: cx, y: cy };
    const timing = getCeremonyTiming(rarity, simplified);
    eventStartRef.current = performance.now();

    // ===== 普通卡（N / R）：轻快开抽反馈，与高级卡明显区分 =====
    if (!isHighRarity(rarity)) {
      emit(o.x, o.y, rarity === 'N' ? 20 : 34, {
        colors,
        spread: Math.PI * 2,
        speed: [110, 420],
        life: [0.45, 0.9],
        size: [1.5, 3],
        gravity: 240,
        shape: ['dot', 'slip']
      });
      ring(o.x, o.y, colors[0], big * 0.34, 0.65);
      if (!reduced) setFlash({ id: event.id, rarity });

      if (rarity === 'N') {
        soundEngine.playReveal('N');
      } else {
        soundEngine.sfx('flip');
      }

      const start = performance.now();
      let stage = 0;
      const tickNormal = (now: number) => {
        const elapsed = now - start;
        if (rarity === 'R' && stage < 1 && elapsed >= 340) {
          stage = 1;
          soundEngine.playReveal('R');
          ripples(cx, cy, colors, 2, big * 0.45, 1.1, 0.22);
          floatDots(cx, cy, colors, reduced ? 10 : 20, 220);
        }
        if (isFoil && stage < 2 && elapsed >= (rarity === 'N' ? 160 : 440)) {
          stage = 2;
          soundEngine.sfx('foil');
          floatDots(cx, cy, FOIL_COLORS, reduced ? 16 : 32, 260);
          soundEngine.playVoice('foil');
        }
        if (elapsed >= timing.doneAt) {
          timelineRafRef.current = 0;
          onCompleteRef.current?.();
          return;
        }
        timelineRafRef.current = requestAnimationFrame(tickNormal);
      };
      timelineRafRef.current = requestAnimationFrame(tickNormal);
      return () => {
        if (timelineRafRef.current) cancelAnimationFrame(timelineRafRef.current);
        timelineRafRef.current = 0;
      };
    }

    // ===== 高级卡（SR / SSR / UR）：三段式音画同步演出 =====
    setSkippable(true);

    // 第 1 段（0ms）：短暂压暗（~0.3s）+ 能量聚拢 + 蓄力音效
    const dimLevel = simplified ? 0.56 : rarity === 'UR' ? 0.88 : rarity === 'SSR' ? 0.82 : 0.72;
    setDim(dimLevel);
    setChargeGlow(rarity);
    soundEngine.playHighCardCharge(rarity, simplified);

    const gatherCount = reduced ? 18 : simplified ? 26 : rarity === 'UR' ? 56 : rarity === 'SSR' ? 46 : 34;
    const gatherSec = timing.chargeEnd / 1000;
    emitGather(cx, cy, gatherCount, colors, Math.min(W, H) * 0.55, gatherSec);
    ring(cx, cy, colors[0], Math.min(W, H) * 0.42, gatherSec, 0, 2.6, true);
    if (!simplified && rarity !== 'SR') {
      ring(cx, cy, colors[1] ?? colors[0], Math.min(W, H) * 0.28, gatherSec * 0.9, 0.04, 2.2, true);
    }

    const start = performance.now();
    let stage = 0;

    const tickHigh = (now: number) => {
      const elapsed = now - start;

      // 第 2 段（t = chargeEnd，约 300~340ms）：爆发瞬间，音画严格同帧同步
      if (stage < 1 && elapsed >= timing.chargeEnd) {
        stage = 1;
        setChargeGlow(null);
        soundEngine.playHighCardBurst(rarity, simplified);
        setFlash({ id: event.id + 10, rarity });
        setRays(rarity);
        triggerShake(rarity);

        const burstCount = reduced
          ? simplified ? 24 : 38
          : simplified ? 48 : rarity === 'UR' ? 110 : rarity === 'SSR' ? 88 : 66;
        emit(cx, cy, burstCount, {
          colors,
          spread: Math.PI * 2,
          speed: [160, simplified ? 460 : 680],
          life: [0.65, 1.35],
          size: [2, 4.8],
          gravity: 120,
          drag: 1.5,
          shape: rarity === 'UR' ? ['star', 'petal', 'dot'] : ['star', 'slip', 'dot']
        });

        const ringCount = simplified ? 2 : rarity === 'UR' ? 5 : rarity === 'SSR' ? 4 : 3;
        ripples(cx, cy, colors, ringCount, big * (simplified ? 0.55 : 0.85), simplified ? 0.95 : 1.55, 0.14);

        if (!simplified && !reduced) {
          band(colors.concat(colors[0]), {
            dur: 1.85,
            thick: rarity === 'UR' ? 1.2 : rarity === 'SSR' ? 1.0 : 0.72,
            amp: rarity === 'UR' ? 24 : 18,
            alpha: rarity === 'SR' ? 0.52 : 0.74,
            y: 0.45
          });
        }
      }

      // 第 3 段（t = entranceAt，约 580~650ms）：角色三层立体出场 + 短主题音乐
      if (stage < 2 && elapsed >= timing.entranceAt) {
        stage = 2;
        soundEngine.playHighCardEntrance(rarity, simplified);
        if (!simplified) {
          if (rarity === 'UR') soundEngine.playVoice('ur');
          else if (rarity === 'SSR') soundEngine.playVoice('ssr');
          else if (isFoil) soundEngine.playVoice('foil');
        }
        if (card) {
          setShowShowcase(true);
        }
        floatDots(cx, cy, colors, reduced ? 16 : simplified ? 24 : 46, Math.min(W, 380));
        if (isFoil && !reduced) {
          floatDots(cx, cy, FOIL_COLORS, 28, Math.min(W, 340));
        }
        if (!simplified && rarity === 'UR' && !reduced) {
          // UR 专属飘落梅瓣
          emit(W / 2, -10, 26, {
            colors: ['#f2a7b4', '#f7c6cf', '#e2492f', '#fff1cc'],
            spread: Math.PI * 2,
            speed: [30, 130],
            life: [1.8, 2.6],
            size: [4, 6.5],
            gravity: 110,
            drag: 1.1,
            jitter: W * 0.85,
            shape: 'petal'
          });
        }
      }

      // 第 4 段（t = exitAt）：平滑淡出，露出底层已翻开的正常结算卡面
      if (stage < 3 && elapsed >= timing.exitAt) {
        stage = 3;
        setShowcaseExiting(true);
        setDim(0);
        setRays(null);
      }

      // 演出结束（t = doneAt）：清理遮罩，移交控制权给结算页
      if (elapsed >= timing.doneAt) {
        timelineRafRef.current = 0;
        setShowShowcase(false);
        setShowcaseExiting(false);
        setSkippable(false);
        setFlash(null);
        onCompleteRef.current?.();
        return;
      }

      timelineRafRef.current = requestAnimationFrame(tickHigh);
    };

    timelineRafRef.current = requestAnimationFrame(tickHigh);

    return () => {
      if (timelineRafRef.current) cancelAnimationFrame(timelineRafRef.current);
      timelineRafRef.current = 0;
      clearShake();
    };
  }, [event, resetVisualState, triggerShake, clearShake]);

  useEffect(() => {
    return () => {
      if (timelineRafRef.current) cancelAnimationFrame(timelineRafRef.current);
      clearShake();
      soundEngine.stopCeremonyAudio();
    };
  }, [clearShake]);

  return (
    <>
      <div
        className={`cer-dim ${event?.simplified ? 'fast' : ''}`}
        style={{ opacity: dim }}
        aria-hidden="true"
      />
      <div className={`cer-rays ${rays ? `go ${rays}` : ''} ${effectiveReduce ? 'reduced' : ''}`} aria-hidden="true" />
      {chargeGlow && (
        <div className={`cer-charge-core ${chargeGlow} ${effectiveReduce ? 'reduced' : ''}`} aria-hidden="true" />
      )}
      {flash && (
        <div
          key={`fl${flash.id}`}
          className={`cer-flash go ${flash.rarity} ${effectiveReduce ? 'reduced' : ''}`}
          aria-hidden="true"
        />
      )}
      <canvas ref={canvasRef} className="fx-canvas" aria-hidden="true" />

      {showShowcase && event?.card && (
        <HighCardShowcase
          key={`show-${event.id}`}
          card={event.card}
          rarity={event.rarity}
          isFoil={event.isFoil}
          simplified={event.simplified}
          reduceMotion={effectiveReduce}
          exiting={showcaseExiting}
        />
      )}

      {skippable && (
        <div
          className="cer-skip-layer"
          role="button"
          tabIndex={0}
          aria-label="点击跳过抽卡演出"
          onClick={handleSkip}
        >
          <span className="cer-skip-pill">
            <FastForward size={12} /> 点击跳过
          </span>
        </div>
      )}
    </>
  );
};
