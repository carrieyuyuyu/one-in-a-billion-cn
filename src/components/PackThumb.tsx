import React, { useEffect, useRef } from 'react';
import { PackDef } from '../types/game';
import { mountMiniPack } from './packGL';

interface PackThumbProps {
  pack: PackDef;
  size?: 'sm' | 'md';
  faded?: boolean;
  cornerBadge?: string;
}

let phaseSeed = 0;

/** 小卡包：与大卡包同一套 3D 渲染，轻轻摇摆 */
export const PackThumb: React.FC<PackThumbProps> = ({ pack, size = 'md', faded = false, cornerBadge }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phase = useRef((phaseSeed += 1.37));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return mountMiniPack(canvas, pack, phase.current);
  }, [pack]);

  return (
    <div className={`pack-thumb pack-thumb-${size} ${faded ? 'faded' : ''}`}>
      <canvas ref={canvasRef} className="pack-thumb-canvas" aria-label={pack.name} role="img" />
      {cornerBadge && <span className="pack-thumb-badge">{cornerBadge}</span>}
    </div>
  );
};
