import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { decodeCardCode, encodeCardCode, loadCard } from '../engine/generator';
import { PersonCard } from '../types/game';

interface GiftModalProps {
  shareCard: PersonCard | null;
  ownedKeys: string[];
  onClose: () => void;
  onImportCard: (card: PersonCard) => void;
}

export const GiftModal: React.FC<GiftModalProps> = ({
  shareCard,
  ownedKeys,
  onClose,
  onImportCard
}) => {
  const [importText, setImportText] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // 别人送的卡不能再转送
  const canShare = shareCard && !shareCard.gifted;
  const shareCode = canShare ? encodeCardCode(shareCard) : '';

  const handleCopy = async () => {
    if (!shareCode) return;
    try {
      await navigator.clipboard.writeText(shareCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleImport = () => {
    setError('');
    if (/^\s*HX1?0?B-/i.test(importText)) {
      setError('这是旧版分享码，新版本已不再支持。');
      return;
    }
    const key = decodeCardCode(importText);
    const card = key ? loadCard(key) : null;
    if (!card) {
      setError('无法识别，请检查分享码是否完整。');
      return;
    }
    if (ownedKeys.includes(card.id)) {
      setError('已拥有这张卡');
      return;
    }
    onImportCard(card);
    setImportText('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 19 }}>
            分享与导入卡片
          </h3>
          <button type="button" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>

        {shareCard && !canShare && (
          <div style={{ marginBottom: 18, fontSize: 12, color: 'var(--ink-sub)' }}>
            只能分享自己开包获得的卡片。
          </div>
        )}

        {canShare && (
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 12, color: 'var(--ink-sub)', marginBottom: 6 }}>
              当前分享人物：<strong style={{ color: '#c93b2b' }}>{shareCard.name.replace(/（[^）]*）/g, '').trim()}</strong> · {shareCard.rarity} {shareCard.score}
            </div>
            <textarea readOnly value={shareCode} rows={1} className="code-textarea" style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', textAlign: 'center' }} />
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', marginTop: 8, height: 38, fontSize: 13 }}
              onClick={handleCopy}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? '已复制分享码' : '复制分享码发给好友'}
            </button>
          </div>
        )}

        <div>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
            领取好友分享给你的卡
          </div>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="粘贴分享码，如 BAYLF-VW7AL-W8Z"
            rows={2}
            className="code-textarea"
          />
          {error && <div style={{ color: '#c23b32', fontSize: 12, marginTop: 6 }}>{error}</div>}
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', marginTop: 8 }}
            onClick={handleImport}
          >
            <Download size={14} /> 领取到我的图鉴
          </button>
        </div>
      </div>
    </div>
  );
};
