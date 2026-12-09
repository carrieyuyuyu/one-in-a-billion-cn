import React, { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { RARITY_META } from '../engine/generator';
import { PersonCard, Rarity } from '../types/game';
import { PORTRAIT_H, PORTRAIT_W, createRisoPortraitSession } from './risoRenderer';

interface HighCardShowcaseProps {
  card: PersonCard;
  rarity: Rarity;
  isFoil?: boolean;
  simplified?: boolean;
  reduceMotion?: boolean;
  exiting?: boolean;
}

const RARITY_SUBTITLE: Record<Rarity, string> = {
  N: '芸芸众生',
  R: '百里挑一',
  SR: '万里挑一',
  SSR: '风云人物 · 百万分之一',
  UR: '至臻绝世 · 亿分之一'
};

/**
 * 高级卡角色三层立体出场舞台：
 * - 背景纵深层（慢速推进 + 景深光柱）
 * - 人物立体层（中速推进 + 15~22° 轻微环绕旋转 + 轮廓光 + 地面投影）
 * - 前景光效层（快速视差位移 + 流光与星尘）
 * 定格后清晰展示角色立绘、姓名、朝代身份与稀有度标识。
 */
export const HighCardShowcase: React.FC<HighCardShowcaseProps> = ({
  card,
  rarity,
  isFoil = false,
  simplified = false,
  reduceMotion = false,
  exiting = false
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const charCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const charCanvas = charCanvasRef.current;
    if (!bgCanvas || !charCanvas) return;
    const bgCtx = bgCanvas.getContext('2d');
    const charCtx = charCanvas.getContext('2d');
    if (!bgCtx || !charCtx) return;

    const session = createRisoPortraitSession(card, 1);
    session.renderBackground(bgCtx, 0);
    session.renderCharacter(charCtx, 0);

    if (reduceMotion || simplified) return;

    let rafId = 0;
    const t0 = performance.now();
    let lastDraw = t0;
    const tick = (now: number) => {
      // 人物动态重绘节流至 ~20fps，避免与全屏粒子与轮廓光叠加导致移动端掉帧；镜头 3D 视差仍由 GPU 60fps 驱动
      if (now - lastDraw >= 48) {
        lastDraw = now;
        session.renderCharacter(charCtx, (now - t0) / 1000);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [card, reduceMotion, simplified]);

  const cleanName = card.name.replace(/（[^）]*）/g, '').trim();
  const meta = RARITY_META[rarity];

  return (
    <div
      className={`cer-showcase rarity-${rarity} ${simplified ? 'simplified' : ''} ${reduceMotion ? 'reduced' : ''} ${exiting ? 'exiting' : ''}`}
      aria-live="polite"
    >
      {/* 3D 透视三层视差舞台 */}
      <div className="cer-showcase-stage">
        {/* 第 1 层：背景纵深层（较慢缩放 + 轻微反向位移 + 纵深暗角） */}
        <div className="cer-layer-bg" aria-hidden="true">
          <canvas
            ref={bgCanvasRef}
            width={PORTRAIT_W}
            height={PORTRAIT_H}
            className="cer-layer-canvas"
          />
          <div className="cer-bg-depth-vignette" />
          <div className="cer-bg-spotlight" />
        </div>

        {/* 地面投影：增强人物站立纵深感，避免平面贴图感 */}
        <div className="cer-ground-shadow" aria-hidden="true" />

        {/* 第 2 层：人物主体层（镜头由远及近 + 轻微环绕旋转 + 轮廓光） */}
        <div className="cer-layer-char">
          <canvas
            ref={charCanvasRef}
            width={PORTRAIT_W}
            height={PORTRAIT_H}
            className="cer-layer-canvas cer-char-rim"
            aria-label={cleanName}
          />
        </div>

        {/* 第 3 层：前景光效视差层（最快推进速度 + 斜向流光与星尘） */}
        <div className="cer-layer-fg" aria-hidden="true">
          <div className="cer-fg-sheen" />
          <span className="cer-fg-spark s1" />
          <span className="cer-fg-spark s2" />
          <span className="cer-fg-spark s3" />
          <span className="cer-fg-spark s4" />
        </div>
      </div>

      {/* 定格信息铭牌：稀有度标识 + 人物姓名 + 朝代与职业 */}
      <div className="cer-showcase-caption">
        <div className="cer-showcase-badges">
          <span className={`cer-showcase-tier tier-${rarity}`}>{rarity}</span>
          <span className="cer-showcase-rank">{RARITY_SUBTITLE[rarity]}</span>
          {isFoil && (
            <span className="cer-showcase-foil">
              <Sparkles size={11} /> 异彩闪卡
            </span>
          )}
        </div>
        <h2 className="cer-showcase-name">{cleanName}</h2>
        <p className="cer-showcase-meta">
          {card.eraLabel} · {card.occupation} · {meta.cnTitle}
        </p>
      </div>
    </div>
  );
};
