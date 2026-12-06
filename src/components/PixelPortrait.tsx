import React, { useEffect, useRef } from 'react';
import { PersonCard } from '../types/game';
import { styleForEra } from './portraitStyle';
import { PORTRAIT_H, PORTRAIT_W, createRisoPortraitSession, effectiveEraOf } from './risoRenderer';

interface PixelPortraitProps {
  card: PersonCard;
  animated?: boolean;
  compact?: boolean;
}

export const PixelPortrait: React.FC<PixelPortraitProps> = ({
  card,
  animated = true,
  compact = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardRef = useRef(card);
  cardRef.current = card;

  const scale = compact ? 0.5 : 1;
  const canvasW = Math.round(PORTRAIT_W * scale);
  const canvasH = Math.round(PORTRAIT_H * scale);
  const renderKey = `${card.id}|${card.seed}|${card.rarity}|${card.eraId}|${card.currentYear}|${card.occupation}|${card.ageStage}|${card.famousId ?? ''}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const session = createRisoPortraitSession(cardRef.current, scale);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!animated || prefersReducedMotion) {
      session.renderFrame(ctx, 0);
      return;
    }

    let rafId = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (typeof document === 'undefined' || !document.hidden) {
        session.renderFrame(ctx, (now - t0) / 1000);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [renderKey, animated, scale]);

  return (
    <div className={`pixel-portrait-frame ${compact ? 'compact' : ''}`}>
      <canvas
        ref={canvasRef}
        width={canvasW}
        height={canvasH}
        className="pixel-portrait-canvas"
        aria-label={`${card.name}的${styleForEra(effectiveEraOf(card)).label}风插画`}
      />
      {compact ? (
        <>
          <span className="portrait-compact-no">{card.serial}</span>
          <span className={`portrait-compact-rarity ${card.rarity}`}>
            {card.rarity} {card.score}
          </span>
        </>
      ) : (
        <span className="portrait-serial-pill">{card.serial}</span>
      )}
    </div>
  );
};
