import React, { useEffect, useRef } from 'react';
import { PackTheme } from '../types/game';

interface InkCanvasProps {
  theme?: PackTheme;
  isDark?: boolean;
}

interface StarParticle {
  x: number;
  y: number;
  size: number;
  speed: number;
  color: string;
}

const STAR_COLORS = ['#f4d142', '#5ec2c7', '#f59ab2', '#d93d2b'];

export const InkCanvas: React.FC<InkCanvasProps> = ({ theme = 'ink', isDark = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  const darkRef = useRef(isDark);
  themeRef.current = theme;
  darkRef.current = isDark;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const stars: StarParticle[] = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 3 + (i % 3) * 1.5,
      speed: 0.12 + (i % 4) * 0.05,
      color: STAR_COLORS[i % STAR_COLORS.length]
    }));

    const t0 = performance.now();

    const render = (now: number) => {
      const t = (now - t0) * 0.001;
      ctx.clearRect(0, 0, width, height);

      // 淡雅版画色块远山（克制透明，与正中卡包/卡片形成留白呼吸）
      ctx.save();
      ctx.fillStyle = darkRef.current ? 'rgba(125, 180, 240, 0.065)' : 'rgba(26, 76, 138, 0.055)';
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, height * 0.78);
      ctx.quadraticCurveTo(width * 0.25, height * 0.68, width * 0.52, height * 0.77);
      ctx.quadraticCurveTo(width * 0.78, height * 0.85, width, height * 0.72);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = darkRef.current ? 'rgba(92, 184, 158, 0.055)' : 'rgba(39, 107, 91, 0.055)';
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, height * 0.86);
      ctx.quadraticCurveTo(width * 0.36, height * 0.8, width * 0.68, height * 0.88);
      ctx.quadraticCurveTo(width * 0.9, height * 0.92, width, height * 0.83);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 飘浮极简四角小星
      for (const s of stars) {
        s.y -= s.speed;
        if (s.y < -15) {
          s.y = height + 15;
          s.x = Math.random() * width;
        }
        const r = s.size * (0.85 + Math.sin(t * 2 + s.x) * 0.15);
        ctx.save();
        ctx.globalAlpha = darkRef.current ? 0.22 : 0.28;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - r);
        ctx.quadraticCurveTo(s.x + r * 0.2, s.y - r * 0.2, s.x + r, s.y);
        ctx.quadraticCurveTo(s.x + r * 0.2, s.y + r * 0.2, s.x, s.y + r);
        ctx.quadraticCurveTo(s.x - r * 0.2, s.y + r * 0.2, s.x - r, s.y);
        ctx.quadraticCurveTo(s.x - r * 0.2, s.y - r * 0.2, s.x, s.y - r);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="ink-canvas" aria-hidden="true" />;
};
