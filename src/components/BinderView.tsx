import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Share2, X } from 'lucide-react';
import { RARITY_ORDER } from '../engine/generator';
import { PersonCard, Rarity } from '../types/game';
import { PersonCardView } from './PersonCardView';
import { PixelPortrait } from './PixelPortrait';

interface BinderViewProps {
  cards: PersonCard[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onShareCard: (card: PersonCard) => void;
}

const PAGE_SIZE = 12;

export const BinderView: React.FC<BinderViewProps> = ({
  cards,
  favorites,
  onToggleFavorite,
  onShareCard
}) => {
  const [onlyFav, setOnlyFav] = useState(false);
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [inspectCard, setInspectCard] = useState<PersonCard | null>(null);

  const favSet = useMemo(() => new Set(favorites), [favorites]);

  const filtered = useMemo(() => {
    return cards.filter((c) => {
      if (onlyFav && !favSet.has(c.id)) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      return true;
    });
  }, [cards, onlyFav, favSet, rarityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section className="panel-view">
      {/* 极简两行筛选：全部/已收藏 + 稀有度胶囊 */}
      <div className="binder-filters-wrap">
        <div className="binder-seg" role="tablist" aria-label="图鉴分类">
          <button
            type="button"
            role="tab"
            aria-selected={!onlyFav}
            className={`binder-seg-btn ${!onlyFav ? 'active' : ''}`}
            onClick={() => {
              setOnlyFav(false);
              setPage(1);
            }}
          >
            全部
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={onlyFav}
            className={`binder-seg-btn ${onlyFav ? 'active' : ''}`}
            onClick={() => {
              setOnlyFav(true);
              setPage(1);
            }}
          >
            已收藏
          </button>
        </div>

        <div className="binder-rarity-bar">
          {RARITY_ORDER.map((r) => {
            const active = rarityFilter === r;
            return (
              <button
                key={r}
                type="button"
                className={`rarity-filter-pill ${r} ${active ? 'active' : ''}`}
                onClick={() => {
                  setRarityFilter((prev) => (prev === r ? 'ALL' : r));
                  setPage(1);
                }}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>

      {pageItems.length === 0 ? (
        <div className="binder-empty">
          {cards.length === 0 ? '暂无图鉴卡片' : '暂无匹配卡片'}
        </div>
      ) : (
        <div className="binder-visual-grid">
          {pageItems.map((card) => {
            const isFav = favSet.has(card.id);
            const cleanName = card.name.replace(/（[^）]*）/g, '').trim();
            const cleanPlace = card.birthplace.replace(/（[^）]*）/g, '').trim();
            const ageShort = card.ageText || `${card.lifespan}岁`;

            return (
              <div
                key={card.id}
                role="button"
                tabIndex={0}
                className={`binder-card rarity-${card.rarity}`}
                onClick={() => setInspectCard(card)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectCard(card);
                  }
                }}
              >
                <PixelPortrait card={card} animated={false} compact />

                <div className="binder-card-footer">
                  <div className="binder-card-meta">
                    <div className="binder-card-name">{cleanName}</div>
                    <div className="binder-card-sub">
                      {cleanPlace} · {ageShort}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`binder-fav-btn ${isFav ? 'active' : ''}`}
                    aria-label={isFav ? '取消收藏' : '收藏'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(card.id);
                    }}
                  >
                    <Heart size={13} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 6 }}>
          <button
            type="button"
            className="icon-pill"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={14} /> 上一页
          </button>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink-sub)' }}>
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            className="icon-pill"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            下一页 <ChevronRight size={14} />
          </button>
        </div>
      )}

      {inspectCard && (
        <div className="modal-backdrop" onClick={() => setInspectCard(null)}>
          <div
            style={{ width: '100%', maxWidth: 390, position: 'relative' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="icon-pill"
                  onClick={() => onToggleFavorite(inspectCard.id)}
                  style={favSet.has(inspectCard.id) ? { borderColor: '#d6463a', color: '#d6463a' } : undefined}
                >
                  <Heart size={13} fill={favSet.has(inspectCard.id) ? 'currentColor' : 'none'} />
                  {favSet.has(inspectCard.id) ? '已收藏' : '收藏'}
                </button>
                <button
                  type="button"
                  className="icon-pill"
                  onClick={() => onShareCard(inspectCard)}
                >
                  <Share2 size={13} /> 分享码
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
            <PersonCardView card={inspectCard} />
          </div>
        </div>
      )}
    </section>
  );
};
