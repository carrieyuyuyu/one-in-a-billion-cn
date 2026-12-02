import React from 'react';
import { Trophy } from 'lucide-react';
import { GRADE_LABELS, evaluateTrophies } from '../data/trophies';
import { PersonCard, SaveState } from '../types/game';

interface TrophyViewProps {
  save: SaveState;
  cards: PersonCard[];
}

export const TrophyView: React.FC<TrophyViewProps> = ({ save, cards }) => {
  const trophies = evaluateTrophies(save, cards);
  const unlockedCount = trophies.filter((t) => t.grade > 0).length;

  return (
    <section className="panel-view">
      <div className="panel-head">
        <h2>奖杯</h2>
        <span style={{ fontSize: 12, color: 'var(--ink-sub)' }}>
          已解锁 {unlockedCount} / {trophies.length} 个成就
        </span>
      </div>

      <div className="trophy-grid">
        {trophies.map((t) => {
          const gradeStyle = GRADE_LABELS[t.grade];
          const goal = t.nextGoal ?? t.steps[t.steps.length - 1];
          const pct = Math.min(100, Math.round((t.current / goal) * 100));

          return (
            <div key={t.id} className="trophy-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
              <div style={{ display: 'flex', gap: 5, marginTop: 2 }}>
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
    </section>
  );
};
