import React, { useState } from 'react';
import { Gift, Info, X } from 'lucide-react';
import { PACK_MAP } from '../data/packs';
import { RARITY_META, RARITY_ORDER, getRarityOdds, xpForLevel } from '../engine/generator';
import { PackId } from '../types/game';
import { PackThumb } from './PackThumb';

export interface ChestRewardSummary {
  totalChests: number;
  rewards: Array<{ packId: PackId; count: number }>;
}

interface LevelBarProps {
  level: number;
  xp: number;
  chestsAvailable: number;
  selectedPack: PackId;
  lastChestReward: ChestRewardSummary | null;
  onOpenChest: () => void;
  onClearChestReward: () => void;
}

const SEGMENTS = 10;

export const LevelBar: React.FC<LevelBarProps> = ({
  level,
  xp,
  chestsAvailable,
  selectedPack,
  lastChestReward,
  onOpenChest,
  onClearChestReward
}) => {
  const [showOdds, setShowOdds] = useState(false);

  const needXp = xpForLevel(level);
  const progress = Math.max(0, Math.min(1, xp / needXp));
  const filledFloat = progress * SEGMENTS;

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

        <div className="level-segments" aria-label={`升级进度 ${Math.round(progress * 100)}%`}>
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
          aria-label="开启升级宝箱"
        >
          <Gift size={16} />
          {chestsAvailable > 0 && <span className="level-chest-badge">{chestsAvailable}</span>}
        </button>
      </div>

      {/* 概率详情弹窗 */}
      {showOdds && (
        <div className="modal-backdrop" onClick={() => setShowOdds(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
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
        </div>
      )}

      {/* 升级宝箱奖励弹窗 */}
      {lastChestReward && (
        <div className="modal-backdrop" onClick={onClearChestReward}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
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
            <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onClearChestReward}>
              {lastChestReward.totalChests > 1 ? '全部收下' : '收下'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
