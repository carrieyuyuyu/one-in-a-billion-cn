import React, { useMemo, useState } from 'react';
import { BookOpenCheck, Gift, Sparkles, Trophy } from 'lucide-react';
import {
  GRADE_LABELS,
  TROPHY_GRADE_XP_RATIOS,
  countUnclaimedMilestones,
  createEmptyEverStats,
  evaluateFullBiosFromStats,
  evaluateHiddenBondsFromStats,
  evaluateTrophiesFromStats
} from '../data/trophies';
import { xpForLevel } from '../engine/generator';
import { SaveState, TrophyGrade } from '../types/game';

interface TrophyViewProps {
  save: SaveState;
  onClaimTrophy: (trophyId: string) => void;
  onClaimBond: (bondId: string) => void;
  onClaimFullBio: (famousId: string) => void;
  onClaimAllMilestones: () => void;
}

const STAGE_NAMES = ['幼年', '青年', '巅峰'] as const;

export const TrophyView: React.FC<TrophyViewProps> = ({
  save,
  onClaimTrophy,
  onClaimBond,
  onClaimFullBio,
  onClaimAllMilestones
}) => {
  const stats = save.everStats ?? createEmptyEverStats();
  const { draws, level, fusions, claimedTrophyGrades, claimedBonds, claimedFullBios } = save;
  const trophies = useMemo(
    () => evaluateTrophiesFromStats(save, stats),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draws, level, fusions, stats]
  );
  const bonds = useMemo(() => evaluateHiddenBondsFromStats(stats), [stats]);
  const fullBios = useMemo(() => evaluateFullBiosFromStats(stats), [stats]);
  const unclaimed = useMemo(
    () => countUnclaimedMilestones(save),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draws, level, fusions, stats, claimedTrophyGrades, claimedBonds, claimedFullBios]
  );

  const claimedTrophies = claimedTrophyGrades ?? {};
  const claimedBondSet = useMemo(() => new Set(claimedBonds ?? []), [claimedBonds]);
  const claimedBioSet = useMemo(() => new Set(claimedFullBios ?? []), [claimedFullBios]);

  const sortedFullBios = useMemo(() => {
    return [...fullBios].sort((a, b) => {
      const aUnclaimed = a.unlocked && !claimedBioSet.has(a.famousId) ? 1 : 0;
      const bUnclaimed = b.unlocked && !claimedBioSet.has(b.famousId) ? 1 : 0;
      if (aUnclaimed !== bUnclaimed) return bUnclaimed - aUnclaimed;
      if (a.stageCount !== b.stageCount) return b.stageCount - a.stageCount;
      if (a.rarity !== b.rarity) return a.rarity === 'UR' ? -1 : 1;
      return a.name.localeCompare(b.name, 'zh-CN');
    });
  }, [fullBios, claimedBioSet]);

  const unlockedCount = trophies.filter((t) => t.grade > 0).length;
  const unlockedBonds = bonds.filter((b) => b.unlocked).length;
  const unlockedBios = fullBios.filter((f) => f.unlocked).length;
  const needXp = xpForLevel(save.level);

  const [tab, setTab] = useState<'trophy' | 'bond' | 'bio'>(() => {
    if (unclaimed.trophies > 0) return 'trophy';
    if (unclaimed.bonds > 0) return 'bond';
    if (unclaimed.fullBios > 0) return 'bio';
    return 'trophy';
  });

  return (
    <section className="panel-view">
      <div className="panel-head">
        <h2>奖杯</h2>
        <span style={{ fontSize: 12, color: 'var(--ink-sub)' }}>
          {tab === 'trophy'
            ? `已解锁 ${unlockedCount} / ${trophies.length} 个成就`
            : tab === 'bond'
              ? `已点亮 ${unlockedBonds} / ${bonds.length} 组`
              : `已集齐 ${unlockedBios} 位全传（共遇见 ${fullBios.length} 位名人）`}
        </span>
      </div>

      {unclaimed.total > 0 && (
        <div className="milestone-claim-banner" role="region" aria-label="待领取青史阅历">
          <div className="milestone-claim-copy">
            <strong>
              <Gift size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
              尚有 {unclaimed.total} 份青史阅历待领取
            </strong>
            <span>成就突破、隐藏组合与名人三阶全传均可直接灌注高额升级阅历</span>
          </div>
          <button
            type="button"
            className="milestone-claim-all-btn"
            onClick={onClaimAllMilestones}
          >
            一键全领
          </button>
        </div>
      )}

      <div className="binder-seg" role="tablist" aria-label="奖杯分类" style={{ marginBottom: 14 }}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'trophy'}
          className={`binder-seg-btn ${tab === 'trophy' ? 'active' : ''}`}
          onClick={() => setTab('trophy')}
        >
          <Trophy size={12} style={{ marginRight: 3, verticalAlign: -1 }} />
          成就
          {unclaimed.trophies > 0 && <span className="seg-mini-badge">{unclaimed.trophies}</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bond'}
          className={`binder-seg-btn ${tab === 'bond' ? 'active' : ''}`}
          onClick={() => setTab('bond')}
        >
          <Sparkles size={12} style={{ marginRight: 3, verticalAlign: -1 }} />
          隐藏组合
          {unclaimed.bonds > 0 && <span className="seg-mini-badge">{unclaimed.bonds}</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bio'}
          className={`binder-seg-btn ${tab === 'bio' ? 'active' : ''}`}
          onClick={() => setTab('bio')}
        >
          <BookOpenCheck size={12} style={{ marginRight: 3, verticalAlign: -1 }} />
          三阶全传
          {unclaimed.fullBios > 0 && <span className="seg-mini-badge">{unclaimed.fullBios}</span>}
        </button>
      </div>

      {tab === 'trophy' && (
        <div className="trophy-grid">
          {trophies.map((t) => {
            const gradeStyle = GRADE_LABELS[t.grade];
            const goal = t.nextGoal ?? t.steps[t.steps.length - 1];
            const pct = Math.min(100, Math.round((t.current / goal) * 100));
            const claimedGrade = claimedTrophies[t.id] ?? 0;
            const canClaim = t.grade > claimedGrade;

            let pendingRatio = 0;
            if (canClaim) {
              for (let g = claimedGrade + 1; g <= t.grade; g++) {
                pendingRatio += TROPHY_GRADE_XP_RATIOS[g as TrophyGrade] ?? 0.3;
              }
            }
            const pendingXpPreview = Math.max(6, Math.round(needXp * pendingRatio));
            const nextGradeRatio = t.grade < 5 ? TROPHY_GRADE_XP_RATIOS[(t.grade + 1) as TrophyGrade] : null;

            return (
              <div key={t.id} className={`trophy-card ${canClaim ? 'claimable' : ''}`}>
                <div className="fg-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, ['--g' as string]: '8px' }}>
                  <div className="fg-row" style={{ display: 'flex', alignItems: 'center', gap: 8, ['--g' as string]: '8px' }}>
                    <Trophy size={16} color={gradeStyle.color} />
                    <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 15 }}>{t.name}</strong>
                  </div>
                  <span
                    className="trophy-grade-badge"
                    style={{ color: gradeStyle.color, background: gradeStyle.bg }}
                  >
                    {gradeStyle.name}
                  </span>
                </div>

                <div style={{ fontSize: 12, color: 'var(--ink-sub)' }}>{t.desc}</div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                    <span style={{ color: 'var(--ink-dim)' }}>
                      {t.nextGoal ? `下一阶目标：${t.nextGoal} ${t.unit}` : '已达五阶圆满'}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--ink)' }}>
                      {t.current} / {goal}
                    </span>
                  </div>
                  <div className="attr-track">
                    <div
                      className="attr-bar"
                      style={{ width: `${pct}%`, background: gradeStyle.color }}
                    />
                  </div>
                </div>

                {/* 五阶小圆点 */}
                <div className="fg-row" style={{ display: 'flex', gap: 5, marginTop: 2, ['--g' as string]: '5px' }}>
                  {t.steps.map((step, idx) => {
                    const achieved = t.current >= step;
                    const gColor = GRADE_LABELS[idx + 1].color;
                    return (
                      <span
                        key={step}
                        title={`${GRADE_LABELS[idx + 1].name}：${step}${t.unit}（奖励 ${Math.round(TROPHY_GRADE_XP_RATIOS[(idx + 1) as TrophyGrade] * 100)}% 升级阅历）`}
                        style={{
                          flex: 1,
                          height: 4,
                          borderRadius: 99,
                          background: achieved ? gColor : 'rgba(127,136,153,0.2)'
                        }}
                      />
                    );
                  })}
                </div>

                <div className="milestone-reward-foot">
                  {canClaim ? (
                    <button
                      type="button"
                      className="milestone-claim-btn"
                      onClick={() => onClaimTrophy(t.id)}
                    >
                      领阅历 +{pendingXpPreview}（{Math.round(pendingRatio * 100)}%）
                    </button>
                  ) : (
                    <span className="milestone-reward-hint">
                      {t.grade >= 5
                        ? '五阶阅历已全部领完'
                        : t.grade > 0
                          ? `本阶已领 · 下一阶奖 ${Math.round((nextGradeRatio ?? 0.5) * 100)}% 升级阅历`
                          : '达成白银阶可领 30% 升级阅历'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 隐藏历史 CP / 双璧组合 */}
      {tab === 'bond' && (
        <div className="bond-grid">
          {bonds.map((b) => {
            const isClaimed = claimedBondSet.has(b.id);
            const canClaim = b.unlocked && !isClaimed;
            return (
              <div key={b.id} className={`bond-card ${b.unlocked ? 'unlocked' : ''} ${canClaim ? 'claimable' : ''}`}>
                <div className="bond-top">
                  <strong>{b.unlocked ? b.title : '？？？'}</strong>
                  <span className={`bond-badge ${b.unlocked ? 'unlocked' : ''}`}>
                    {b.unlocked ? (isClaimed ? '已领奖' : '可领奖') : `${b.ownedCount}/2`}
                  </span>
                </div>
                <div className="bond-members">
                  {b.unlocked ? `${b.memberNames[0]} × ${b.memberNames[1]}` : `线索：${b.clue}`}
                </div>
                {b.unlocked && <p className="bond-desc">{b.desc}</p>}
                <div className="milestone-reward-foot">
                  {canClaim ? (
                    <button
                      type="button"
                      className="milestone-claim-btn"
                      onClick={() => onClaimBond(b.id)}
                    >
                      领阅历 +{needXp}（直升 1 级）
                    </button>
                  ) : (
                    <span className="milestone-reward-hint">
                      {b.unlocked ? '已领取直升 1 级阅历' : '点亮奖励：100% 升级阅历（直升 1 级）'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 历史名人三阶全传里程碑 */}
      {tab === 'bio' && (
        <div>
          <p className="fullbio-lead">
            集齐同一历史名人的<strong>幼年·青年·巅峰</strong>三阶段（可通过抽卡或「图鉴 → 融卡升阶」达成），每位均可领取<strong>直升 1 级</strong>阅历封赏。
          </p>
          {sortedFullBios.length === 0 ? (
            <div className="binder-empty" style={{ padding: '32px 14px' }}>
              尚未遇见历史名人，开启首个升级礼包或名人包即可结识千古名士
            </div>
          ) : (
            <div className="bond-grid">
              {sortedFullBios.map((item) => {
                const isClaimed = claimedBioSet.has(item.famousId);
                const canClaim = item.unlocked && !isClaimed;
                return (
                  <div
                    key={item.famousId}
                    className={`bond-card ${item.unlocked ? 'unlocked' : ''} ${canClaim ? 'claimable' : ''}`}
                  >
                    <div className="bond-top">
                      <strong>
                        {item.name}{' '}
                        <span className={`rarity-chip ${item.rarity}`} style={{ fontSize: 10, padding: '1px 5px', verticalAlign: 1 }}>
                          {item.rarity}
                        </span>
                      </strong>
                      <span className={`bond-badge ${item.unlocked ? 'unlocked' : ''}`}>
                        {item.unlocked ? (isClaimed ? '全传已领' : '可领直升') : `${item.stageCount}/3 阶`}
                      </span>
                    </div>
                    <div className="bond-members">
                      {item.eraLabel} · {item.occupation}
                    </div>
                    <div className="fullbio-stages" aria-label="已收集人生阶段">
                      {STAGE_NAMES.map((label, idx) => {
                        const lit = (item.stageMask & (1 << idx)) !== 0;
                        return (
                          <span key={label} className={`fullbio-stage-pill ${lit ? 'lit' : ''}`}>
                            {label} {lit ? '✓' : '·'}
                          </span>
                        );
                      })}
                    </div>
                    <div className="milestone-reward-foot">
                      {canClaim ? (
                        <button
                          type="button"
                          className="milestone-claim-btn"
                          onClick={() => onClaimFullBio(item.famousId)}
                        >
                          领阅历 +{needXp}（直升 1 级）
                        </button>
                      ) : (
                        <span className="milestone-reward-hint">
                          {item.unlocked
                            ? '已领取全传直升阅历'
                            : `还差 ${3 - item.stageCount} 个阶段，可在图鉴融卡升阶凑齐`}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
