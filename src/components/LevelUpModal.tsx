import React from 'react';
import { getLevelUnlockNotes } from '../data/packs';
import { RARITY_ORDER, getRarityOdds } from '../engine/generator';

interface LevelUpModalProps {
  fromLevel: number;
  toLevel: number;
  onClose: () => void;
}

const CornerFret: React.FC<{ pos: 'tl' | 'tr' | 'bl' | 'br' }> = ({ pos }) => (
  <svg
    className={`levelup-corner levelup-corner-${pos}`}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M1 23V1H23M5 23V5H23M5 11H11V5M11 11V15H15V9H9"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="square"
    />
  </svg>
);

const CloudOrnament: React.FC<{ flip?: boolean }> = ({ flip }) => (
  <svg
    className={`levelup-cloud ${flip ? 'flip' : ''}`}
    viewBox="0 0 56 26"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M52 17.5C46 17.5 42.5 16 39 13.5C37.2 8.2 31.8 5.2 26.5 6.8C23.4 3.5 17.2 4.2 15.2 8.8C10.5 8.5 6.8 11.8 7 16C4.2 16.6 2.5 18.8 3.2 21C4 23.2 7.2 23.8 11 22.8C15.4 24.4 22.2 24.2 26.8 22.2C32 23.6 38.6 22.4 43.2 19.6C46.5 19.6 49.5 19 52 17.5Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M15.5 15.5C15.5 13.3 17.6 12 19.6 12.6C21.2 13.1 21.8 14.8 20.8 16C19.8 17.2 17.8 17 17.4 15.6"
      stroke="currentColor"
      strokeWidth="1.05"
      strokeLinecap="round"
    />
    <path
      d="M27.5 14.8C28 12.5 30.5 11.6 32.4 12.6C33.8 13.4 34 15.2 32.6 16.2"
      stroke="currentColor"
      strokeWidth="1.05"
      strokeLinecap="round"
    />
  </svg>
);

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  fromLevel,
  toLevel,
  onClose
}) => {
  const prevOdds = getRarityOdds(fromLevel, 'standard');
  const nextOdds = getRarityOdds(toLevel, 'standard');
  const unlockNotes = getLevelUnlockNotes(fromLevel, toLevel);
  const gainedChests = Math.max(1, toLevel - fromLevel);
  const hasNewUnlock = unlockNotes.length > 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="levelup-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="升级提示"
      >
        <div className="levelup-frame">
          <CornerFret pos="tl" />
          <CornerFret pos="tr" />
          <CornerFret pos="bl" />
          <CornerFret pos="br" />

          <div className="levelup-header">
            <CloudOrnament />
            <div className="levelup-seal" aria-label="升级">
              <span>升</span>
              <span>级</span>
            </div>
            <CloudOrnament flip />
          </div>

          <div className="levelup-hero">
            <span className="levelup-from">{fromLevel}</span>
            <span className="levelup-arrow" aria-hidden="true">→</span>
            <span className="levelup-to">{toLevel}</span>
            <span className="levelup-unit">级</span>
          </div>

          <div className="levelup-unlock-box">
            <span className={`levelup-unlock-tag ${hasNewUnlock ? 'highlight' : ''}`}>
              {hasNewUnlock ? '新解锁' : '升级奖励'}
            </span>
            <div className="levelup-unlock-list">
              {unlockNotes.map((note) => (
                <div key={note} className="levelup-unlock-item primary">
                  {note}
                </div>
              ))}
              <div className="levelup-unlock-item">
                获得升级宝箱 ×{gainedChests}
              </div>
            </div>
          </div>

          <div className="levelup-rows">
            {RARITY_ORDER.map((r) => {
              const before = prevOdds[r];
              const after = nextOdds[r];
              const improved = after > before;
              return (
                <div key={r} className="levelup-row">
                  <span className={`levelup-pill ${r}`}>{r}</span>
                  <div className="levelup-values">
                    <span className="levelup-old">{before.toFixed(4)}%</span>
                    <span className="levelup-val-arrow" aria-hidden="true">→</span>
                    <span className={`levelup-new ${improved ? 'up' : ''}`}>
                      {after.toFixed(4)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <button type="button" className="levelup-btn" onClick={onClose}>
            收下
          </button>
        </div>
      </div>
    </div>
  );
};
