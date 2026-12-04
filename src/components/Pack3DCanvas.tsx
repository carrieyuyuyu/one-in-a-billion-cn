import React, { useEffect, useRef, useState } from 'react';
import { PackDef, Rarity } from '../types/game';
import { RARITY_GLOW_RGB, createPackRenderer } from './packGL';
import { createPack2DRenderer } from './pack2D';

interface Pack3DCanvasProps {
  pack: PackDef;
  tear: number; // 0 ~ 1 撕裂进度
  fly: number; // 0 ~ 1 撕开后顶部纸条飞出进度
  rotX: number; // 俯仰角（弧度）
  rotY: number; // 偏航角（弧度）
  alpha?: number;
  /** 正在撕开的这包里最好那张卡的稀有度：撕口透出对应颜色的光 */
  glowTier?: Rarity | null;
  /** 手指按住或已撕开：卡包转正、停止摇摆 */
  engaged?: boolean;
}

export const Pack3DCanvas: React.FC<Pack3DCanvasProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [use2D, setUse2D] = useState(false);
  const stateRef = useRef(props);
  stateRef.current = props;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = use2D ? createPack2DRenderer(canvas) : createPackRenderer(canvas);
    if (!renderer) {
      if (!use2D) setUse2D(true);
      return;
    }
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setUse2D(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    let raf = 0;
    const t0 = performance.now();
    let last = t0;
    let face = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const { pack, tear, fly, rotX, rotY, alpha = 1, glowTier = null, engaged = false } = stateRef.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      face += ((engaged || tear > 0 ? 1 : 0) - face) * (1 - Math.exp(-dt * 11));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const t = (now - t0) / 1000;
      // 无人触碰时缓缓摇摆展示光影；按住时转正
      const loose = 1 - face;
      const base = glowTier ? RARITY_GLOW_RGB[glowTier] : [0, 0, 0];
      const shine = Math.min(1, tear * 3);
      renderer.draw(
        {
          pack,
          pitch: rotX + (Math.sin(t * 0.6 + 1) * 0.08 - 0.04) * loose,
          yaw: rotY * face + Math.sin(t * 0.85) * 0.38 * loose,
          roll: -0.05 * loose,
          tear,
          fly,
          alpha,
          glow: [base[0] * shine, base[1] * shine, base[2] * shine]
        },
        w,
        h
      );
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      renderer.dispose();
    };
  }, [use2D]);

  // Context types cannot be changed on one canvas; replace it for the fallback.
  return <canvas key={use2D ? '2d' : 'webgl'} ref={canvasRef} className="pack3d-canvas" data-renderer={use2D ? '2d' : 'webgl'} aria-hidden="true" />;
};
