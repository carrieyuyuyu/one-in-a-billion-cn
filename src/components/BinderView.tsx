import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, ChevronLeft, ChevronRight, Flame, Heart, MapPin, X } from 'lucide-react';
import { REGIONS } from '../data/regions';
import { getCardHighlight, getShortEraOcc } from '../engine/cardFlavor';
import { activeCardIndex } from '../engine/cardIndex';
import { formatMonthsAge, RARITY_ORDER, restoreCollectedCard } from '../engine/generator';
import { AttributeKey, CardMeta, PersonCard, Rarity, RegionId } from '../types/game';
import { PersonCardView } from './PersonCardView';
import { PixelPortrait } from './PixelPortrait';

interface BinderViewProps {
  inspectCard: PersonCard | null;
  onInspectCardChange: (card: PersonCard | null) => void;
  keys: readonly string[];
  cardMeta: Record<string, CardMeta>;
  indexVersion: number;
  favorites: string[];
  homeRegion: RegionId | null;
  famousStageCounts: Record<string, number>;
  onSelectHomeRegion: (region: RegionId | null) => void;
  onToggleFavorite: (id: string) => void;
  onFuseRarity: (fromRarity: 'N' | 'R', count?: number) => void;
  onFuseFamousStage: (famousId: string, sourceCardId: string, targetStage: 1 | 2) => void;
  onFuseFamousBatch: () => void;
}

const PAGE_SIZE = 12;
type BinderTab = 'all' | 'fav' | 'fuse';
type SortKey = 'score' | 'lifespan' | AttributeKey;

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'score', label: '评分' },
  { key: 'lifespan', label: '一生寿命' },
  { key: 'body', label: '体质' },
  { key: 'mind', label: '智力' },
  { key: 'joy', label: '幸福' },
  { key: 'fame', label: '名气' },
  { key: 'charm', label: '相貌' },
  { key: 'luck', label: '运气' }
];

function sortValue(card: PersonCard, key: SortKey): number {
  if (key === 'score') return card.score;
  if (key === 'lifespan') return card.lifespanMonths;
  return card.attributes[key];
}

const STAGE_LABEL = ['幼年', '青年', '巅峰'] as const;

export const BinderView: React.FC<BinderViewProps> = ({
  inspectCard,
  onInspectCardChange: setInspectCard,
  keys,
  cardMeta,
  indexVersion,
  favorites,
  homeRegion,
  famousStageCounts,
  onSelectHomeRegion,
  onToggleFavorite,
  onFuseRarity,
  onFuseFamousStage,
  onFuseFamousBatch
}) => {
  const [subTab, setSubTab] = useState<BinderTab>('all');
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'ALL'>('ALL');
  const [onlyHometown, setOnlyHometown] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('score');
  const [sortAscending, setSortAscending] = useState(false);
  const [page, setPage] = useState(1);

  const favSet = useMemo(() => new Set(favorites), [favorites]);

  const collectionStats = useMemo(() => {
    void indexVersion;
    const summary = activeCardIndex.getSummary();
    const famousSet = new Set<string>();
    for (const fKey of summary.famousKeys) {
      const c = restoreCollectedCard(fKey, cardMeta[fKey]);
      if (c?.isFamous && c.famousId) famousSet.add(c.famousId);
    }
    let fullBioCount = 0;
    for (const fid of famousSet) {
      if ((famousStageCounts[fid] ?? 1) >= 3) fullBioCount += 1;
    }
    return {
      eraCount: summary.eraCount,
      totalEras: summary.totalEras,
      famousCount: famousSet.size,
      fullBioCount
    };
  }, [indexVersion, cardMeta, famousStageCounts]);

  // 基于 14 字节紧凑索引做 O(N) 计数排序，不实例化全量 PersonCard
  const queryResult = useMemo(() => {
    void indexVersion;
    if (subTab === 'fuse') return null;
    return activeCardIndex.queryBinder({
      orderedKeys: keys,
      favorites,
      favSet,
      subTab,
      rarityFilter,
      onlyHometown,
      homeRegion,
      sortKey,
      sortAscending
    });
  }, [indexVersion, keys, favorites, favSet, subTab, rarityFilter, onlyHometown, homeRegion, sortKey, sortAscending]);

  const sortLabel = SORT_OPTIONS.find((option) => option.key === sortKey)!.label;
  const sortedTotal = queryResult?.total ?? 0;

  const inspectIndex = useMemo(
    () => (inspectCard && queryResult ? queryResult.indexOfKey(inspectCard.id) : -1),
    [inspectCard, queryResult]
  );

  const openInspectAt = useCallback(
    (idx: number) => {
      if (!queryResult) return;
      const targetKey = queryResult.getKeyAt(idx);
      if (!targetKey) return;
      const c = restoreCollectedCard(targetKey, cardMeta[targetKey]);
      if (c) setInspectCard(c);
    },
    [queryResult, cardMeta, setInspectCard]
  );

  useEffect(() => {
    if (!inspectCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectCard(null);
      } else if (e.key === 'ArrowLeft' && inspectIndex > 0) {
        e.preventDefault();
        openInspectAt(inspectIndex - 1);
      } else if (e.key === 'ArrowRight' && inspectIndex >= 0 && inspectIndex < sortedTotal - 1) {
        e.preventDefault();
        openInspectAt(inspectIndex + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectCard, inspectIndex, sortedTotal, openInspectAt, setInspectCard]);

  // 可用于熔炼的非收藏卡统计（O(|favorites|)，与总持卡数无关）
  const fusableByRarity = useMemo(() => {
    void indexVersion;
    return activeCardIndex.countFusableByRarity(favSet);
  }, [indexVersion, favSet]);

  const fuelCount = fusableByRarity.N + fusableByRarity.R;

  // 可年龄进阶的历史名人（仅遍历在持名人小集合）
  const famousCandidates = useMemo(() => {
    void indexVersion;
    if (subTab !== 'fuse') return [];
    const summary = activeCardIndex.getSummary();
    const map = new Map<string, { card: PersonCard; targetStage: 1 | 2 }>();
    for (const k of keys) {
      if (!summary.famousKeys.has(k) || favSet.has(k)) continue;
      const c = restoreCollectedCard(k, cardMeta[k]);
      if (!c || !c.isFamous || !c.famousId || c.famousStage === undefined || c.famousStage >= 2) continue;
      const targetStage = (c.famousStage + 1) as 1 | 2;
      const existing = map.get(c.famousId);
      if (!existing || c.famousStage > (existing.card.famousStage ?? 0)) {
        map.set(c.famousId, { card: c, targetStage });
      }
    }
    return [...map.values()];
  }, [indexVersion, subTab, keys, cardMeta, favSet]);

  // 一次批量最多可同时升阶的名人数量（O(|famousCandidates|) 精确计数，无需扫描普通卡）
  const batchableFamousCount = useMemo(() => {
    if (subTab !== 'fuse' || famousCandidates.length === 0) return 0;
    const candNrList: string[] = [];
    for (const { card } of famousCandidates) {
      if (card.rarity === 'N' || card.rarity === 'R') candNrList.push(card.id);
    }
    let pureFuel = Math.max(0, fuelCount - candNrList.length);
    const availCandNr = new Set(candNrList);
    const consumedCand = new Set<string>();

    let batchCount = 0;
    for (const { card } of famousCandidates) {
      if (consumedCand.has(card.id)) continue;
      const selfWasAvail = availCandNr.delete(card.id);
      if (pureFuel + availCandNr.size < 4) {
        if (selfWasAvail) availCandNr.add(card.id);
        break;
      }
      const takePure = Math.min(4, pureFuel);
      pureFuel -= takePure;
      let rem = 4 - takePure;
      if (rem > 0) {
        for (const fid of availCandNr) {
          availCandNr.delete(fid);
          consumedCand.add(fid);
          if (--rem === 0) break;
        }
      }
      consumedCand.add(card.id);
      batchCount += 1;
    }
    return batchCount;
  }, [subTab, fuelCount, famousCandidates]);

  const totalPages = Math.max(1, Math.ceil(sortedTotal / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  // 仅对当前页可见的 12 张卡还原完整 PersonCard
  const pageItems = useMemo(() => {
    if (!queryResult) return [];
    const pageKeys = queryResult.sliceKeys((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    const out: PersonCard[] = [];
    for (const k of pageKeys) {
      const c = restoreCollectedCard(k, cardMeta[k]);
      if (c) out.push(c);
    }
    return out;
  }, [queryResult, currentPage, cardMeta]);

  return (
    <section className="panel-view">
      {/* 顶部三栏切换：全部 / 已收藏 / 融卡升阶 */}
      <div className="binder-filters-wrap">
        <div className="binder-seg" role="tablist" aria-label="图鉴分类">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'all'}
            className={`binder-seg-btn ${subTab === 'all' ? 'active' : ''}`}
            onClick={() => {
              setSubTab('all');
              setPage(1);
            }}
          >
            全部
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'fav'}
            className={`binder-seg-btn ${subTab === 'fav' ? 'active' : ''}`}
            onClick={() => {
              setSubTab('fav');
              setPage(1);
            }}
          >
            已收藏
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'fuse'}
            className={`binder-seg-btn ${subTab === 'fuse' ? 'active' : ''}`}
            onClick={() => setSubTab('fuse')}
          >
            <Flame size={12} style={{ marginRight: 3, verticalAlign: -1 }} />
            融卡升阶
          </button>
        </div>

        {subTab !== 'fuse' && keys.length > 0 && (
          <div className="binder-overview-strip">
            <span>
              已跨越 <strong>{collectionStats.eraCount}/{collectionStats.totalEras}</strong> 时代
            </span>
            <span className="binder-overview-sep">·</span>
            <span>
              历史名人 <strong>{collectionStats.famousCount}</strong> 位
            </span>
            {collectionStats.fullBioCount > 0 && (
              <>
                <span className="binder-overview-sep">·</span>
                <span>
                  满阶全传 <strong>{collectionStats.fullBioCount}</strong> 位
                </span>
              </>
            )}
          </div>
        )}

        {/* 家乡选择器（点亮老乡卡） + 快捷筛选 */}
        <div className="hometown-bar">
          <label className="hometown-select-wrap">
            <MapPin size={12} />
            <span>我的家乡</span>
            <select
              value={homeRegion ?? ''}
              onChange={(e) => {
                const v = (e.target.value || null) as RegionId | null;
                onSelectHomeRegion(v);
                if (!v) setOnlyHometown(false);
                setPage(1);
              }}
            >
              <option value="">未设置</option>
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.shortName}
                </option>
              ))}
            </select>
          </label>
          {homeRegion && subTab !== 'fuse' && (
            <button
              type="button"
              className={`hometown-filter-btn ${onlyHometown ? 'active' : ''}`}
              onClick={() => {
                setOnlyHometown((v) => !v);
                setPage(1);
              }}
            >
              只看老乡
            </button>
          )}
        </div>

        {subTab !== 'fuse' && (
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
        )}

        {subTab !== 'fuse' && (
          <div className="binder-sort-bar">
            <label className="binder-sort-select">
              <span>排序</span>
              <select
                aria-label="排序依据"
                value={sortKey}
                onChange={(e) => {
                  setSortKey(e.target.value as SortKey);
                  setPage(1);
                }}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.key} value={option.key}>{option.label}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="binder-sort-direction"
              aria-label={`排序方向：${sortAscending ? '从低到高' : '从高到低'}`}
              onClick={() => {
                setSortAscending((value) => !value);
                setPage(1);
              }}
            >
              {sortAscending ? <ArrowUpNarrowWide size={15} /> : <ArrowDownWideNarrow size={15} />}
              {sortAscending ? '从低到高' : '从高到低'}
            </button>
          </div>
        )}
      </div>

      {subTab === 'fuse' ? (
        <div className="fuse-panel">
          <div className="fuse-section">
            <div className="fuse-head">
              <h3>五卡合阶（最高合出 SR）</h3>
              <span>已收藏的卡会自动留着；SSR / UR 可通过抽卡或下方名人升阶获得</span>
            </div>
            <div className="fuse-grid">
              {(
                [
                  { from: 'N', to: 'R', desc: '5 张 N 卡 → 随机 1 张 R 卡' },
                  { from: 'R', to: 'SR', desc: '5 张 R 卡 → 随机 1 张 SR 卡' }
                ] as const
              ).map((item) => {
                const have = fusableByRarity[item.from];
                const ready = have >= 5;
                const maxCraftable = Math.floor(have / 5);
                return (
                  <div key={item.from} className="fuse-card">
                    <div className="fuse-card-top">
                      <span className={`rarity-chip ${item.from}`}>{item.from}</span>
                      <span className="fuse-arrow">×5 →</span>
                      <span className={`rarity-chip ${item.to}`}>{item.to}</span>
                    </div>
                    <p className="fuse-card-desc">{item.desc}</p>
                    <div className="fuse-card-foot">
                      <span className="fuse-stock">可用 {have} / 5</span>
                      <div className="fuse-card-actions">
                        <button
                          type="button"
                          className={`fuse-action-btn ${ready ? 'ready' : ''}`}
                          disabled={!ready}
                          onClick={() => onFuseRarity(item.from, 1)}
                        >
                          立即融合
                        </button>
                        {maxCraftable > 2 && (
                          <button
                            type="button"
                            className="fuse-action-btn batch"
                            onClick={() => onFuseRarity(item.from, maxCraftable)}
                          >
                            批量融合 ×{maxCraftable}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="fuse-section">
            <div className="fuse-head">
              <div>
                <h3>历史名人 · 人生进阶</h3>
                <span>用这张幼年/青年卡 + 4 张未收藏的 N/R 卡，陪他走到下一阶段；集齐三阶解锁完整传记，并可在「奖杯」领取直升 1 级阅历</span>
              </div>
              {batchableFamousCount > 2 && (
                <button
                  type="button"
                  className="fuse-action-btn batch"
                  onClick={onFuseFamousBatch}
                >
                  批量升阶 ×{batchableFamousCount}
                </button>
              )}
            </div>
            {famousCandidates.length === 0 ? (
              <div className="binder-empty" style={{ padding: '24px 12px' }}>
                还没有可进阶的幼年或青年名人卡，抽到后可以来这里陪他长大
              </div>
            ) : (
              <div className="fuse-famous-list">
                {famousCandidates.map(({ card, targetStage }) => {
                  const cleanName = card.name.replace(/（[^）]*）/g, '').trim();
                  const curStageLabel = STAGE_LABEL[card.famousStage ?? 0];
                  const nextStageLabel = STAGE_LABEL[targetStage];
                  const otherFuel = Math.max(0, fuelCount - (card.rarity === 'N' || card.rarity === 'R' ? 1 : 0));
                  const canFuse = otherFuel >= 4;
                  const unlockedStages = card.famousId ? famousStageCounts[card.famousId] ?? 1 : 1;

                  return (
                    <div key={card.id} className="fuse-famous-row">
                      <div className="fuse-famous-info">
                        <strong>
                          {cleanName}{' '}
                          <span className={`rarity-chip ${card.rarity}`}>{card.rarity}</span>
                        </strong>
                        <p>
                          {curStageLabel}（{card.ageText}）→ 进阶 <strong>{nextStageLabel}</strong> · 传记进度 {unlockedStages}/3
                        </p>
                      </div>
                      <button
                        type="button"
                        className={`fuse-action-btn ${canFuse ? 'ready' : ''}`}
                        disabled={!canFuse}
                        onClick={() => onFuseFamousStage(card.famousId!, card.id, targetStage)}
                      >
                        {canFuse ? '立即进阶' : `还差 ${4 - otherFuel} 张（${otherFuel}/4）`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : pageItems.length === 0 ? (
        <div className="binder-empty">
          {keys.length === 0 ? '图鉴还是空的，回主页拆开第一包吧' : '这批筛选条件里暂时没人'}
        </div>
      ) : (
        <div className="binder-visual-grid">
          {pageItems.map((card) => {
            const isFav = favSet.has(card.id);
            const cleanName = card.name.replace(/（[^）]*）/g, '').trim();
            const ageShort = card.ageText || `${card.lifespan}岁`;
            const isHometown = Boolean(homeRegion && card.regionId === homeRegion);
            const stageUnlocked = card.famousId ? famousStageCounts[card.famousId] ?? 1 : 0;
            const highlight = getCardHighlight(card);
            const shortEraOcc = getShortEraOcc(card);

            return (
              <div
                key={card.id}
                role="button"
                tabIndex={0}
                className={`binder-card rarity-${card.rarity} ${card.isFoil ? 'is-foil' : ''}`}
                onClick={() => setInspectCard(card)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectCard(card);
                  }
                }}
              >
                <div className="binder-thumb-wrap">
                  <PixelPortrait card={card} animated={false} compact />
                  {isHometown && <span className="hometown-mini-badge">老乡</span>}
                  {card.isFamous ? (
                    <span className={`stage-mini-badge ${stageUnlocked >= 3 ? 'done' : ''}`}>
                      传记 {stageUnlocked}/3
                    </span>
                  ) : highlight ? (
                    <span className={`highlight-mini-badge tone-${highlight.tone}`}>
                      {highlight.label}
                    </span>
                  ) : null}
                  {card.isFoil && !isHometown && (
                    <span className="foil-mini-badge">异彩</span>
                  )}
                </div>

                <div className="binder-card-footer">
                  <div className="binder-card-meta">
                    <div className="binder-card-name">{cleanName}</div>
                    <div className="binder-card-sub" title={`${shortEraOcc} · ${ageShort}`}>
                      {shortEraOcc} · {ageShort}
                    </div>
                    <div className="binder-card-sort-value">
                      <span>{sortLabel}</span>
                      <strong>
                        {sortKey === 'lifespan'
                          ? formatMonthsAge(card.lifespanMonths)
                          : `${sortValue(card, sortKey)} 分`}
                      </strong>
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

      {subTab !== 'fuse' && totalPages > 1 && (
        <div className="fg-row" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 6, ['--g' as string]: '12px' }}>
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
            <div className="binder-inspect-bar">
              <div className="fg-row" style={{ display: 'flex', gap: 6, ['--g' as string]: '6px' }}>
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
              {inspectIndex >= 0 && sortedTotal > 1 && (
                <div className="binder-inspect-nav">
                  <button
                    type="button"
                    className="icon-pill binder-nav-arrow"
                    disabled={inspectIndex <= 0}
                    onClick={() => openInspectAt(inspectIndex - 1)}
                    aria-label="上一张卡片"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="binder-inspect-counter">
                    {inspectIndex + 1} / {sortedTotal}
                  </span>
                  <button
                    type="button"
                    className="icon-pill binder-nav-arrow"
                    disabled={inspectIndex >= sortedTotal - 1}
                    onClick={() => openInspectAt(inspectIndex + 1)}
                    aria-label="下一张卡片"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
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
              famousStagesUnlocked={inspectCard.famousId ? famousStageCounts[inspectCard.famousId] : undefined}
            />
          </div>
        </div>
      )}
    </section>
  );
};
