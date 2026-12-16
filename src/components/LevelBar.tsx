import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flame, Gift, Info, Sparkles, X } from 'lucide-react';
import { PACK_MAP } from '../data/packs';
import { RARITY_META, RARITY_ORDER, cardXpForLevel, getRarityOdds, xpForLevel } from '../engine/generator';
import { PackId, XpPulseSummary } from '../types/game';
import { PackThumb } from './PackThumb';

export const XpPulseBanner: React.FC<{ pulse?: XpPulseSummary | null }> = ({ pulse }) => {
  if (!pulse) return null;
  const hasBurst = pulse.luckBurstCount > 0;
  const hasBonus = pulse.bonusXp > 0;
  if (!hasBurst && !hasBonus) return null;

  return (
    <div
      key={pulse.id}
      className={`xp-pulse-banner ${hasBurst ? 'is-heavenly' : ''}`}
      role="status"
    >
      <span className="xp-pulse-icon" aria-hidden="true">
        {hasBurst ? <Flame size={14} /> : <Sparkles size={13} />}
      </span>
      <div className="xp-pulse-body">
        <span className="xp-pulse-title">
          {hasBurst
            ? pulse.luckBurstCount > 1
              ? `紫气东来 ×${pulse.luckBurstCount} · 气运灌顶`
              : '紫气东来 · 气运满盈灌顶'
            : '奇遇阅历暴击'}
        </span>
        {pulse.tags.length > 0 && (
          <span className="xp-pulse-tags">{pulse.tags.slice(0, 3).join(' · ')}</span>
        )}
      </div>
      <span className="xp-pulse-val">
        阅历 +{pulse.totalXp}
        {pulse.luckGain > 0 && !hasBurst ? <em>气运+{pulse.luckGain}</em> : null}
      </span>
    </div>
  );
};

export interface ChestRewardSummary {
  totalChests: number;
  rewards: Array<{ packId: PackId; count: number }>;
  firstFamousPack?: boolean;
}

interface LevelBarProps {
  level: number;
  xp: number;
  luckGauge?: number;
  chestsAvailable: number;
  selectedPack: PackId;
  lastChestReward: ChestRewardSummary | null;
  onOpenChest: () => void;
  onClearChestReward: () => void;
  onUseFamousPack?: () => void;
}

const SEGMENTS = 10;

export const LevelBar: React.FC<LevelBarProps> = ({
  level,
  xp,
  luckGauge = 0,
  chestsAvailable,
  selectedPack,
  lastChestReward,
  onOpenChest,
  onClearChestReward,
  onUseFamousPack
}) => {
  const [showOdds, setShowOdds] = useState(false);
  const [showLuckInfo, setShowLuckInfo] = useState(false);

  const hasAnyModal = showOdds || showLuckInfo || Boolean(lastChestReward);
  useEffect(() => {
    if (!hasAnyModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (showOdds) setShowOdds(false);
      else if (showLuckInfo) setShowLuckInfo(false);
      else if (lastChestReward) onClearChestReward();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasAnyModal, showOdds, showLuckInfo, lastChestReward, onClearChestReward]);

  const needXp = xpForLevel(level);
  const progress = Math.max(0, Math.min(1, xp / needXp));
  const filledFloat = progress * SEGMENTS;
  const clampedLuck = Math.max(0, Math.min(99, Math.floor(luckGauge)));
  const burstPreviewXp = Math.max(12, Math.round(needXp * 0.5));

  const odds = getRarityOdds(level, selectedPack);
  const pack = PACK_MAP[selectedPack] ?? PACK_MAP.standard;

  return (
    <>
      <div className="level-strip">
        <span className="level-strip-num">{level} 级</span>

        <button
          type="button"
          className="level-info-btn"
          onClick={() => setShowOdds(true)}
          title="查看概率"
          aria-label="查看当前概率"
        >
          <Info size={14} />
        </button>

        <div className="level-segments" aria-label={`升级进度 ${Math.round(progress * 100)}%`} title={`当前阅历 ${xp} / ${needXp}`}>
          {Array.from({ length: SEGMENTS }, (_, idx) => {
            const fillPct = Math.max(0, Math.min(1, filledFloat - idx)) * 100;
            return (
              <span key={idx} className="level-seg">
                {fillPct > 0 && <i style={{ width: `${fillPct}%` }} />}
              </span>
            );
          })}
        </div>

        <button
          type="button"
          className={`luck-gauge-pill ${clampedLuck >= 80 ? 'near-full' : ''}`}
          style={{ ['--luck-pct' as string]: `${clampedLuck}%` }}
          onClick={() => setShowLuckInfo(true)}
          title={`气运 ${clampedLuck}/100 · 满 100 触发紫气东来（+${burstPreviewXp} 阅历）`}
          aria-label={`气运 ${clampedLuck}/100，点击查看说明`}
        >
          <Sparkles size={11} aria-hidden="true" />
          <span>气运 {clampedLuck}</span>
        </button>

        <button
          type="button"
          className={`level-chest-icon ${chestsAvailable > 0 ? 'ready' : ''}`}
          onClick={onOpenChest}
          disabled={chestsAvailable <= 0}
          title={
            chestsAvailable > 1
              ? `一键领取全部 ${chestsAvailable} 个升级礼包`
              : chestsAvailable === 1
                ? '开启升级礼包'
                : '升级解锁礼包'
          }
          aria-label="开启升级礼包"
        >
          <Gift size={16} />
          {chestsAvailable > 0 && <span className="level-chest-badge">{chestsAvailable}</span>}
        </button>
      </div>

      {/* 概率详情弹窗 */}
      {showOdds &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="modal-backdrop" onClick={() => setShowOdds(false)}>
            <div className="modal-panel" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)' }}>
                  {pack.name} · {level} 级概率
                </h3>
                <button type="button" onClick={() => setShowOdds(false)} aria-label="关闭">
                  <X size={18} />
                </button>
              </div>
              <div className="fg-col" style={{ display: 'flex', flexDirection: 'column', gap: 10, ['--g' as string]: '10px' }}>
                {RARITY_ORDER.map((r) => {
                  const meta = RARITY_META[r];
                  const val = odds[r];
                  return (
                    <div key={r}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                        <span style={{ color: meta.color, fontWeight: 800 }}>
                          {meta.label} · {meta.cnTitle}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)' }}>{val.toFixed(4)}%</span>
                      </div>
                      <div className="attr-track">
                        <div
                          className="attr-bar"
                          style={{ width: `${Math.min(100, val)}%`, background: meta.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="odds-rule-box">
                <div><strong>UR 至臻标准</strong>：改变文明进程的千古巨擘（如孔子、秦始皇、李白、蔡伦等）或百亿人前百名传奇。</div>
                <div><strong>真人年龄机制</strong>：历史名人分「幼年 / 青年 / 巅峰」三阶段，幼年最低为 R/SR；可在图鉴中<strong>融卡升阶</strong>，集齐三阶段解锁完整传记。</div>
                <div><strong>基础包说明</strong>：基础包永久无限供应，支持单抽、五连抽与十连抽。</div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 气运与脉冲阅历说明弹窗 */}
      {showLuckInfo &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="modal-backdrop" onClick={() => setShowLuckInfo(false)}>
            <div className="modal-panel" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)' }}>
                  紫气东来 · 阅历脉冲
                </h3>
                <button type="button" onClick={() => setShowLuckInfo(false)} aria-label="关闭">
                  <X size={18} />
                </button>
              </div>
              <div className="luck-modal-meter">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                  <span>当前气运蓄力</span>
                  <strong style={{ fontFamily: 'var(--font-mono)' }}>{clampedLuck} / 100</strong>
                </div>
                <div className="attr-track" style={{ height: 9 }}>
                  <div
                    className="attr-bar"
                    style={{
                      width: `${clampedLuck}%`,
                      background: 'linear-gradient(90deg, #8b5cf6, #d97706, #e11d48)'
                    }}
                  />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-sub)', marginTop: 6 }}>
                  气运攒满 100 自动触发<strong>「紫气东来」</strong>，当场灌注当前等级 <strong>50%</strong> 升级阅历（当前等级约 <strong>+{burstPreviewXp}</strong> 阅历）。
                </div>
              </div>
              <div className="odds-rule-box" style={{ marginTop: 12 }}>
                <div><strong>气运充能</strong>：每获 1 张卡 +2；命中老乡或趣味印章额外 +8；命中异彩闪卡或融卡额外 +15。</div>
                <div><strong>奇遇阅历暴击</strong>：抽到老乡/趣味印章额外奖 <strong>4%</strong> 升级阅历；异彩闪卡额外奖 <strong>10%</strong>；新名人首见额外奖 <strong>15%</strong>。</div>
                <div>
                  <strong>当前等级单卡阅历</strong>：
                  {RARITY_ORDER.map((r) => `${r} +${cardXpForLevel(r, level)}`).join(' / ')}
                  （当前升至 {level + 1} 级需 {needXp} 阅历）。
                </div>
                <div><strong>青史里程碑</strong>：在「奖杯」页达成成就升阶、点亮隐藏组合或集齐名人三阶全传，均可直接领取高额直升阅历。</div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 升级宝箱奖励弹窗 */}
      {lastChestReward &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="modal-backdrop" onClick={onClearChestReward}>
            <div className="modal-panel" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 14px', fontFamily: 'var(--font-serif)', fontSize: 20 }}>
                {lastChestReward.totalChests > 1
                  ? `已开启 ${lastChestReward.totalChests} 个升级礼包`
                  : '升级礼包奖励'}
              </h3>
              <div className="chest-rewards-grid">
                {lastChestReward.rewards.map((item) => (
                  <div key={item.packId} className="chest-reward-item">
                    <PackThumb
                      pack={PACK_MAP[item.packId] ?? PACK_MAP.rare}
                      size={lastChestReward.rewards.length > 1 ? 'sm' : 'md'}
                      cornerBadge={`×${item.count}`}
                    />
                    <div className="chest-reward-name">
                      {PACK_MAP[item.packId]?.name} × {item.count}
                    </div>
                  </div>
                ))}
              </div>
              {lastChestReward.firstFamousPack && (
                <div className="chest-first-famous-tip">
                  <strong>首次获得「名人包」！</strong>
                  <span>必出真实历史名人（保底 SSR / UR），在主页点左右箭头或下方卡包栏即可随时切换。</span>
                </div>
              )}
              {lastChestReward.firstFamousPack && onUseFamousPack ? (
                <div className="chest-modal-actions">
                  <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onUseFamousPack}>
                    立即切去拆名人包
                  </button>
                  <button type="button" className="btn-secondary" style={{ width: '100%' }} onClick={onClearChestReward}>
                    稍后再拆
                  </button>
                </div>
              ) : (
                <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onClearChestReward}>
                  {lastChestReward.totalChests > 1 ? '全部收下' : '收下'}
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
