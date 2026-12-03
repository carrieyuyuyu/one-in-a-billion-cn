import React, { useState } from 'react';
import { Sparkles, Trophy } from 'lucide-react';
import { GRADE_LABELS, evaluateHiddenBonds, evaluateTrophies } from '../data/trophies';
import { PersonCard, SaveState } from '../types/game';

interface TrophyViewProps {
  save: SaveState;
  cards: PersonCard[];
  allEverCards: PersonCard[];
}

export const TrophyView: React.FC<TrophyViewProps> = ({ save, cards, allEverCards }) => {
  const trophies = evaluateTrophies(save, cards, allEverCards);
  const bonds = evaluateHiddenBonds(allEverCards);
  const unlockedCount = trophies.filter((t) => t.grade > 0).length;
  const unlockedBonds = bonds.filter((b) => b.unlocked).length;
  const [tab, setTab] = useState<'trophy' | 'bond'>('trophy');

  return (
    <section className="panel-view">
      <div className="panel-head">
        <h2>奖杯</h2>
        <span style={{ fontSize: 12, color: 'var(--ink-sub)' }}>
          {tab === 'trophy'
            ? `已解锁 ${unlockedCount} / ${trophies.length} 个成就`
            : `已点亮 ${unlockedBonds} / ${bonds.length} 组`}
        </span>
      </div>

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
        </button>
      </div>

      {tab === 'trophy' && (
      <div className="trophy-grid">
        {trophies.map((t) => {
          const gradeStyle = GRADE_LABELS[t.grade];
          const goal = t.nextGoal ?? t.steps[t.steps.length - 1];
          const pct = Math.min(100, Math.round((t.current / goal) * 100));

          return (
            <div key={t.id} className="trophy-card">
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
                      title={`${GRADE_LABELS[idx + 1].name}：${step}${t.unit}`}
                      style={{
                        flex: 1,
                        height: 4,
                        borderRadius: 99,
                        background: achieved ? gColor : 'rgba(255,255,255,0.08)'
                      }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* 隐藏历史 CP / 双璧组合 */}
      {tab === 'bond' && (
      <div className="bond-grid">
        {bonds.map((b) => (
          <div key={b.id} className={`bond-card ${b.unlocked ? 'unlocked' : ''}`}>
            <div className="bond-top">
              <strong>{b.unlocked ? b.title : '？？？'}</strong>
              <span className={`bond-badge ${b.unlocked ? 'unlocked' : ''}`}>
                {b.unlocked ? '已点亮' : `${b.ownedCount}/2`}
              </span>
            </div>
            <div className="bond-members">
              {b.unlocked ? `${b.memberNames[0]} × ${b.memberNames[1]}` : `线索：${b.clue}`}
            </div>
            {b.unlocked && <p className="bond-desc">{b.desc}</p>}
          </div>
        ))}
      </div>
      )}
    </section>
  );
};
