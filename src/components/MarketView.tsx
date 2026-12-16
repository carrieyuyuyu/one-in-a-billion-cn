import React, { useEffect, useState } from 'react';
import { Clock, Gift, Lock } from 'lucide-react';
import { MARKET_UNLOCK_LEVEL, PACK_MAP, marketUnlockLevelFor } from '../data/packs';
import { MarketOffer } from '../types/game';
import { PackThumb } from './PackThumb';

interface MarketViewProps {
  level: number;
  expiresAt: number;
  offers: MarketOffer[];
  onClaimOffer: (index: number) => void;
  onClaimAllOffers: () => void;
}

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MarketView: React.FC<MarketViewProps> = ({
  level,
  expiresAt,
  offers,
  onClaimOffer,
  onClaimAllOffers
}) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const leftMs = Math.max(0, expiresAt - now);
  const marketOpen = level >= MARKET_UNLOCK_LEVEL;
  const claimableOffers = marketOpen
    ? offers.filter((o) => !o.claimed && level >= marketUnlockLevelFor(o.packId))
    : [];
  const claimablePackTotal = claimableOffers.reduce((sum, o) => sum + o.count, 0);
  const firstClaimableIdx = marketOpen
    ? offers.findIndex((o) => !o.claimed && level >= marketUnlockLevelFor(o.packId))
    : -1;

  return (
    <section className="panel-view market-view">
      {marketOpen ? (
        <div className="market-top-bar">
          <div className="market-timer-bar">
            <Clock size={13} />
            <span>下次补货 {formatCountdown(leftMs)}</span>
          </div>
          <button
            type="button"
            className={`market-claim-all-btn ${claimableOffers.length > 0 ? 'ready' : ''}`}
            disabled={claimableOffers.length === 0}
            onClick={onClaimAllOffers}
          >
            {claimableOffers.length > 0 ? (
              <>
                <Gift size={13} aria-hidden="true" />
                <span>一键全领（{claimablePackTotal}包）</span>
              </>
            ) : (
              <span>本轮已领完</span>
            )}
          </button>
        </div>
      ) : (
        <div className="market-lock-banner" role="status">
          <div className="market-lock-title">
            <Lock size={14} />
            <span>{MARKET_UNLOCK_LEVEL} 级开放集市</span>
          </div>
          <p className="market-lock-desc">
            先拆几包基础包攒点经验，升到 {MARKET_UNLOCK_LEVEL} 级就能来集市免费领卡包啦。
          </p>
        </div>
      )}

      <div className="market-pack-grid">
        {offers.map((offer, idx) => {
          const pack = PACK_MAP[offer.packId];
          if (!pack) return null;
          const reqLevel = Math.max(MARKET_UNLOCK_LEVEL, marketUnlockLevelFor(offer.packId));
          const locked = level < reqLevel;
          const isFeatured = idx === firstClaimableIdx;
          return (
            <div
              key={`${offer.packId}_${idx}`}
              className={`market-pack-card ${isFeatured ? 'featured' : ''} ${locked ? 'locked' : ''}`}
            >
              <PackThumb
                pack={pack}
                size="md"
                faded={offer.claimed || locked}
                cornerBadge={locked ? `${reqLevel}级` : `${offer.count}包`}
              />

              <div className="market-pack-name">{pack.name}</div>

              <button
                type="button"
                className={`market-pack-btn ${offer.claimed ? 'claimed' : ''} ${locked ? 'locked' : ''}`}
                disabled={offer.claimed || locked}
                onClick={() => onClaimOffer(idx)}
              >
                {locked ? (
                  <span className="market-pack-lock-label">
                    <Lock size={12} />
                    <span>{reqLevel} 级解锁</span>
                  </span>
                ) : offer.claimed ? (
                  '已领取'
                ) : (
                  '免费领'
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
