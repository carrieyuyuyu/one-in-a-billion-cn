import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Heart, Layers, X } from 'lucide-react';
import { PACK_MAP } from '../data/packs';
import { tierIndex } from '../engine/generator';
import { soundEngine } from '../engine/audio';
import { PackId, PersonCard, RegionId, XpPulseSummary } from '../types/game';
import { getCeremonyTiming } from './Ceremony';
import { XpPulseBanner } from './LevelBar';
import { PersonCardView } from './PersonCardView';
import { PixelPortrait } from './PixelPortrait';

interface MultiPullViewProps {
  cards: PersonCard[];
  packId: PackId;
  remainingQty: number;
  favorites: string[];
  homeRegion?: RegionId | null;
  famousStageCounts?: Record<string, number>;
  pulseSummary?: XpPulseSummary | null;
  revealLocked?: boolean;
  ceremonySkipped?: boolean;
  onRevealCard: (card: PersonCard, simplified: boolean, isFoil?: boolean) => void;
  onStopCeremony?: () => void;
  onToggleFavorite: (id: string) => void;
  onPullAgain: (count: number) => void;
  onBackToStage: () => void;
}

export const MultiPullView: React.FC<MultiPullViewProps> = ({
  cards,
  packId,
  remainingQty,
  favorites,
  homeRegion,
  famousStageCounts,
  pulseSummary,
  revealLocked = false,
  ceremonySkipped = false,
  onRevealCard,
  onStopCeremony,
  onToggleFavorite,
  onPullAgain,
  onBackToStage
}) => {
  // 仅把 SR 及以上的高级卡抽出做逐张叠放揭晓（按稀有度从低到高压轴）；若全是 N/R 则直接进入批量总览
  const highCards = cards
    .filter((c) => tierIndex(c.rarity) >= 2)
    .sort((a, b) => tierIndex(a.rarity) - tierIndex(b.rarity));
  const hasHigh = highCards.length > 0;

  const [mode, setMode] = useState<'stack' | 'summary'>(hasHigh ? 'stack' : 'summary');
  const [index, setIndex] = useState(0);
  const [ceremonySeq, setCeremonySeq] = useState(1);
  const [inspectCard, setInspectCard] = useState<PersonCard | null>(null);
  const lastTriggeredRef = useRef<string>('');

  const batchKey = cards.map((c) => c.id).join('|');
  const favSet = new Set(favorites);
  const pack = PACK_MAP[packId] ?? PACK_MAP.standard;
  const count = cards.length;
  const canRepeat = packId === 'standard' || remainingQty >= count;

  // 新的一批卡进来时：有 SR+ 才逐张揭晓，否则直接展示批量总览
  useEffect(() => {
    setMode(hasHigh ? 'stack' : 'summary');
    setIndex(0);
    setInspectCard(null);
    lastTriggeredRef.current = '';
  }, [batchKey, hasHigh]);

  // 逐张揭晓 SR+ 高级卡：仅最高稀有度压轴卡播放完整版动效，其余高级卡使用简化版
  useEffect(() => {
    if (mode === 'stack') {
      const cur = highCards[index];
      if (!cur) return;
      const key = `${batchKey}#stack#${index}`;
      if (lastTriggeredRef.current === key) return;
      lastTriggeredRef.current = key;
      setCeremonySeq((s) => s + 1);
      const isTopShowcase = index === highCards.length - 1;
      onRevealCard(cur, !isTopShowcase, cur.isFoil);
    } else if (!hasHigh) {
      const key = `${batchKey}#summary`;
      if (lastTriggeredRef.current === key) return;
      lastTriggeredRef.current = key;
      const bestCard = cards.reduce<PersonCard>(
        (b, c) => (tierIndex(c.rarity) > tierIndex(b.rarity) ? c : b),
        cards[0]
      );
      if (bestCard) {
        onRevealCard(bestCard, false, cards.some((c) => c.isFoil));
      }
    }
  }, [mode, index, batchKey, hasHigh, highCards, cards, onRevealCard]);

  if (mode === 'stack' && hasHigh) {
    const cur = highCards[index] ?? highCards[0];
    const highTotal = highCards.length;
    const remaining = Math.max(0, highTotal - 1 - index);
    const backLayers = Math.min(4, remaining);
    const isSimplified = index < highTotal - 1;
    const curTiming = getCeremonyTiming(cur.rarity, isSimplified);

    const handleNext = () => {
      if (revealLocked) return;
      soundEngine.stopCeremonyAudio();
      if (index + 1 < highTotal) {
        soundEngine.playClick();
        setIndex((i) => i + 1);
      } else {
        soundEngine.playClick();
        setMode('summary');
      }
    };

    return (
      <section className="result-stage stack-reveal-stage">
        <div className="stack-progress-bar">
          <span className="stack-progress-pill">
            <Layers size={13} />
            稀有卡 <strong>{index + 1}</strong> / {highTotal} 张
            {remaining > 0 ? ` · 剩余 ${remaining} 张` : ' · 最高稀有压轴'}
          </span>
          <button
            type="button"
            className="stack-skip-btn"
            onClick={() => {
              onStopCeremony?.();
              soundEngine.stopCeremonyAudio();
              soundEngine.playClick();
              setMode('summary');
            }}
          >
            <FastForward size={12} /> 全部总览
          </button>
        </div>

        {/* 叠放卡堆：最高稀有度完整演出，其余高级卡使用简化版动效 */}
        <div
          className={`card-stack-deck ${!revealLocked ? 'clickable' : ''}`}
          onClick={handleNext}
          title={revealLocked ? undefined : remaining > 0 ? '点击翻开下一张稀有卡' : '点击查看全部总览'}
        >
          {Array.from({ length: backLayers }, (_, i) => {
            const depth = backLayers - i;
            return (
              <div
                key={depth}
                className="card-stack-under"
                style={
                  {
                    '--depth': depth
                  } as React.CSSProperties
                }
                aria-hidden="true"
              />
            );
          })}

          <div className="card-stack-top">
            <PersonCardView
              key={`${cur.id}:${ceremonySeq}`}
              card={cur}
              animateReveal
              presentAt={curTiming.presentAt}
              skipReveal={ceremonySkipped}
              foil={cur.rarity === 'UR'}
              homeRegion={homeRegion}
              famousStagesUnlocked={cur.famousId ? famousStageCounts?.[cur.famousId] : undefined}
            />
          </div>
        </div>

        <div className="result-actions">
          <button
            type="button"
            className={`btn-primary ${revealLocked ? 'waiting' : ''}`}
            onClick={handleNext}
            disabled={revealLocked}
          >
            {remaining > 0 ? `翻开下一张稀有卡（余 ${remaining} 张）` : `查看全部 ${count} 张总览`}
          </button>
        </div>
      </section>
    );
  }

  // ==================== 全部总览网格 ====================
  const bestCard = cards.reduce((best, c) => (tierIndex(c.rarity) > tierIndex(best.rarity) ? c : best), cards[0]);
  const highCount = cards.filter((c) => tierIndex(c.rarity) >= 2).length;
  const foilCount = cards.filter((c) => c.isFoil).length;

  return (
    <section className="multi-result-stage">
      <div className="multi-result-head">
        <div>
          <h2 className="multi-result-title">
            {pack.name} · {count} 连开包总览
          </h2>
          <p className="multi-result-sub">
            最高 <strong className={`multi-best-tier tier-${bestCard.rarity}`}>{bestCard.rarity}</strong>
            {highCount > 0 ? ` · 出类拔萃 ${highCount} 张` : ''}
            {foilCount > 0 ? ` · 异彩闪卡 ${foilCount} 张` : ''}
            {' · 点击卡片查看完整档案'}
          </p>
        </div>
      </div>

      <XpPulseBanner pulse={pulseSummary} />

      <div className={`multi-grid ${count <= 5 ? 'five' : 'ten'}`}>
        {cards.map((card, idx) => {
          const cleanName = card.name.replace(/（[^）]*）/g, '').trim();
          const isFav = favSet.has(card.id);
          const isHometown = Boolean(homeRegion && card.regionId === homeRegion);

          return (
            <div
              key={`${card.id}:${idx}`}
              role="button"
              tabIndex={0}
              className={`multi-card rarity-${card.rarity} ${card.isFoil ? 'is-foil' : ''}`}
              style={{ animationDelay: `${idx * 40}ms` }}
              onClick={() => setInspectCard(card)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setInspectCard(card);
                }
              }}
            >
              <div className="multi-card-thumb">
                <PixelPortrait card={card} animated={false} compact />
                {isHometown && <span className="hometown-mini-badge">老乡</span>}
              </div>
              <div className="multi-card-info">
                <div className="multi-card-name">
                  <span>{cleanName}</span>
                  <button
                    type="button"
                    className={`binder-fav-btn ${isFav ? 'active' : ''}`}
                    aria-label={isFav ? '取消收藏' : '收藏'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(card.id);
                    }}
                  >
                    <Heart size={12} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <div className="multi-card-meta">
                  {card.eraLabel} · {card.ageText}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="result-actions multi-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onBackToStage}
          disabled={revealLocked}
        >
          返回卡台
        </button>
        <button
          type="button"
          className={`btn-primary ${revealLocked ? 'waiting' : ''}`}
          disabled={revealLocked || !canRepeat}
          onClick={() => onPullAgain(count)}
        >
          {canRepeat ? `再来 ${count} 连` : `${pack.name}不足`}
        </button>
      </div>

      {inspectCard && (
        <div className="modal-backdrop" onClick={() => setInspectCard(null)}>
          <div
            style={{ width: '100%', maxWidth: 390, position: 'relative' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div className="fg-row" style={{ display: 'flex', gap: 8, ['--g' as string]: '8px' }}>
                <button
                  type="button"
                  className="icon-pill"
                  onClick={() => onToggleFavorite(inspectCard.id)}
                  style={favSet.has(inspectCard.id) ? { borderColor: '#d6463a', color: '#d6463a' } : undefined}
                >
                  <Heart size={13} fill={favSet.has(inspectCard.id) ? 'currentColor' : 'none'} />
                  {favSet.has(inspectCard.id) ? '已收藏' : '收藏'}
                </button>
              </div>
              <button
                type="button"
                className="icon-pill"
                onClick={() => setInspectCard(null)}
                aria-label="关闭详情"
              >
                <X size={15} />
              </button>
            </div>
            <PersonCardView
              card={inspectCard}
              homeRegion={homeRegion}
              famousStagesUnlocked={inspectCard.famousId ? famousStageCounts?.[inspectCard.famousId] : undefined}
            />
          </div>
        </div>
      )}
    </section>
  );
};
