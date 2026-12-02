/**
 * 撕口透光：撕开时，光束与光尘从封口里涌出，颜色跟随包里最好的那张卡。
 * 画在卡包身后（光束向上越出包体），撕完时向四周炸开。
 */
import React, { useEffect, useRef } from 'react';
import { Rarity } from '../types/game';
import { TIER_COLORS } from './Ceremony';

interface MouthLightProps {
  tear: number;
  tier: Rarity | null;
  /** 撕完那一刻的时间戳，用来炸开光束 */
  burstAt: number;
  packRef: React.RefObject<HTMLElement>;
}

// 3D 卡包在容器里的投影范围：横竖都占 18%..82%，撕口在包高 12.5% 处
const PACK_LO = 0.18;
const PACK_SPAN = 0.64;
const MOUTH_V = 0.125;

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  star: boolean;
}

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const MouthLight: React.FC<MouthLightProps> = ({ tear, tier, burstAt, packRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const state = useRef({ tear, tier, burstAt });
  state.current = { tear, tier, burstAt };

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let motes: Mote[] = [];
    let last = performance.now();
    let burstSeen = 0;
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { tear: progress, tier: t, burstAt: bAt } = state.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      const pack = packRef.current;
      if (!pack || (!progress && !motes.length)) return;
      const box = canvas.getBoundingClientRect();
      const pr = pack.getBoundingClientRect();
      const px = pr.x - box.x + pr.width * PACK_LO;
      const pw = pr.width * PACK_SPAN;
      const y = pr.y - box.y + pr.height * (PACK_LO + PACK_SPAN * MOUTH_V);
      const ph = pr.height * PACK_SPAN;
      const colors = TIER_COLORS[t ?? 'N'];
      const burst = bAt ? Math.min(1, (now - bAt) / 420) : 0;
      const eb = 1 - Math.pow(1 - burst, 3);
      const x0 = px + pw * 0.04;
      const x1 = px + pw * Math.max(0.1, progress * 0.97);
      if (progress > 0) {
        const shine = Math.min(1, progress * 3) * (1 - burst * 0.5);
        const raysN = 11;
        const span = x1 - x0;
        for (let i = 0; i < raysN; i++) {
          const f = (i + 0.5) / raysN;
          const bx = x0 + span * f;
          const color = colors[i % colors.length];
          const angle = -Math.PI / 2 + (f - 0.5) * (0.55 + eb * 1.5) + Math.sin(now * 0.0014 + i * 2.1) * 0.07;
          const length = ph * (0.3 + 0.55 * progress) * (1 + 0.25 * Math.sin(now * 0.003 + i * 1.7)) + eb * window.innerHeight * 0.9;
          const dx = Math.cos(angle);
          const dy = Math.sin(angle);
          const near = (span / raysN) * 0.6;
          const far = near + length * (0.07 + eb * 0.05);
          const g = ctx.createLinearGradient(bx, y, bx + dx * length, y + dy * length);
          g.addColorStop(0, rgba(color, 0.62 * shine));
          g.addColorStop(0.35, rgba(color, 0.3 * shine));
          g.addColorStop(1, rgba(color, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(bx + dy * near, y - dx * near);
          ctx.lineTo(bx + dx * length + dy * far, y + dy * length - dx * far);
          ctx.lineTo(bx + dx * length - dy * far, y + dy * length + dx * far);
          ctx.lineTo(bx - dy * near, y + dx * near);
          ctx.closePath();
          ctx.fill();
        }
        const cxm = (x0 + x1) / 2;
        const glow = ctx.createRadialGradient(cxm, y, 0, cxm, y, span * 0.7 + 20);
        glow.addColorStop(0, `rgba(255,252,240,${0.9 * shine})`);
        glow.addColorStop(0.3, rgba(colors[0], 0.5 * shine));
        glow.addColorStop(1, rgba(colors[0], 0));
        ctx.fillStyle = glow;
        ctx.fillRect(x0 - 60, y - 70, span + 120, 110);
        let spawn = dt * (30 + 90 * progress);
        if (bAt && burstSeen !== bAt) {
          burstSeen = bAt;
          spawn += 110;
        }
        for (let n = Math.floor(spawn) + (Math.random() < spawn % 1 ? 1 : 0); n > 0; n--) {
          const fast = !!bAt;
          const a = -Math.PI / 2 + (Math.random() - 0.5) * (fast ? 2.2 : 1);
          const v = (fast ? 260 : 70) + Math.random() * (fast ? 620 : 170);
          motes.push({
            x: x0 + Math.random() * span,
            y,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            age: 0,
            life: 0.5 + Math.random() * 0.9,
            size: 1.2 + Math.random() * 3.4,
            color: colors[Math.floor(Math.random() * colors.length)],
            star: Math.random() < 0.22
          });
        }
      }
      motes = motes.filter((m) => (m.age += dt) < m.life);
      if (motes.length > 200) motes.splice(0, motes.length - 200);
      for (const m of motes) {
        m.vx *= Math.exp(-1.6 * dt);
        m.vy = m.vy * Math.exp(-1.6 * dt) + 60 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const k = m.age / m.life;
        const r = m.size * (1.2 - 0.5 * k);
        ctx.globalAlpha = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        if (m.star) {
          const s = r * 2.4;
          ctx.moveTo(m.x, m.y - s);
          ctx.quadraticCurveTo(m.x, m.y, m.x + s, m.y);
          ctx.quadraticCurveTo(m.x, m.y, m.x, m.y + s);
          ctx.quadraticCurveTo(m.x, m.y, m.x - s, m.y);
          ctx.quadraticCurveTo(m.x, m.y, m.x, m.y - s);
        } else ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [packRef]);

  return <canvas ref={canvasRef} className="mouth-light" aria-hidden="true" />;
};
