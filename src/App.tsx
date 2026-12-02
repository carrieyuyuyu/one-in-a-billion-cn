import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Gift,
  Home,
  Store,
  Trophy,
  Volume2,
  VolumeX
} from 'lucide-react';
import { BinderView } from './components/BinderView';
import { Ceremony, CeremonyEvent, REVEAL_DONE, REVEAL_PRESENT } from './components/Ceremony';
import { GiftModal } from './components/GiftModal';
import { InkCanvas } from './components/InkCanvas';
import { LevelBar } from './components/LevelBar';
import { LevelUpModal } from './components/LevelUpModal';
import { MarketView } from './components/MarketView';
import { PackStage } from './components/PackStage';
import { PersonCardView } from './components/PersonCardView';
import { TrophyView } from './components/TrophyView';
import { MARKET_UNLOCK_LEVEL, PACK_MAP, marketUnlockLevelFor } from './data/packs';
import { GRADE_LABELS, evaluateTrophies } from './data/trophies';
import { soundEngine } from './engine/audio';
import { RARITY_META, drawCard, drawCardOfTier, loadCard, xpForLevel } from './engine/generator';
import {
  loadSave,
  refreshMarketIfNeeded,
  rollChestReward,
  saveGame
} from './engine/storage';
import { CardMeta, PackId, PersonCard, Rarity, SaveState, TrophyGrade } from './types/game';

type Tab = 'home' | 'binder' | 'trophy' | 'market';

// 仅开发环境：地址栏加 ?tier=UR 可以强制抽到指定稀有度，用来调试揭晓仪式
const DEV_FORCE_TIER: Rarity | null = import.meta.env.DEV
  ? ((new URLSearchParams(window.location.search).get('tier') as Rarity | null) ?? null)
  : null;

function cardsOf(state: SaveState): PersonCard[] {
  const out: PersonCard[] = [];
  for (const key of state.keys) {
    const card = loadCard(key);
    if (card) out.push({ ...card, ...state.cardMeta[key] });
  }
  return out;
}

export function App() {
  const [save, setSave] = useState<SaveState>(() => {
    const loaded = loadSave();
    soundEngine.muted = loaded.muted;
    return loaded;
  });

  const [tab, setTab] = useState<Tab>('home');
  // 存档只保存 key，卡片内容由宇宙确定性还原（带缓存）
  const cards = useMemo(() => cardsOf(save), [save.keys, save.cardMeta]);
  const [revealedCard, setRevealedCard] = useState<PersonCard | null>(null);
  const [shareTarget, setShareTarget] = useState<PersonCard | null>(null);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [lastChestReward, setLastChestReward] = useState<{ packId: PackId; count: number } | null>(null);
  const [pendingLevelUp, setPendingLevelUp] = useState<{ fromLevel: number; toLevel: number } | null>(null);
  const [levelUpModal, setLevelUpModal] = useState<{ fromLevel: number; toLevel: number } | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [ceremony, setCeremony] = useState<CeremonyEvent | null>(null);
  const [revealLocked, setRevealLocked] = useState(false);
  // 开始撕包时就预先抽好的卡（每种卡包一张）；撕到一半松手不会重抽
  const pendingRef = useRef<Partial<Record<PackId, PersonCard>>>({});

  const startCeremony = (rarity: Rarity, origin?: { x: number; y: number }) => {
    setCeremony({ id: Date.now(), rarity, origin });
    setRevealLocked(true);
    window.setTimeout(() => setRevealLocked(false), REVEAL_DONE[rarity]);
  };

  const prepareCard = (packId: PackId): PersonCard => {
    const owned = new Set(save.keys);
    const pending = pendingRef.current[packId];
    if (pending && !owned.has(pending.id)) return pending;
    const card = DEV_FORCE_TIER ? drawCardOfTier(DEV_FORCE_TIER, owned) : drawCard(packId, save.level, owned);
    pendingRef.current[packId] = card;
    return card;
  };

  useEffect(() => {
    saveGame(save);
  }, [save]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSave((prev) => refreshMarketIfNeeded(prev));
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText((curr) => (curr === msg ? null : curr));
    }, 3400);
  };

  const applyTrophyCheck = (nextState: SaveState): SaveState => {
    const progress = evaluateTrophies(nextState, cardsOf(nextState));
    const updatedMap: Record<string, TrophyGrade> = { ...nextState.unlockedTrophies };
    const newlyUnlocked: string[] = [];

    for (const p of progress) {
      if (p.grade > 0 && p.grade > (updatedMap[p.id] || 0)) {
        updatedMap[p.id] = p.grade as TrophyGrade;
        newlyUnlocked.push(`${p.name}·${GRADE_LABELS[p.grade].name}`);
      }
    }

    if (newlyUnlocked.length > 0) {
      showToast(`解锁新奖杯：${newlyUnlocked[0]}`);
    }

    return {
      ...nextState,
      unlockedTrophies: updatedMap
    };
  };

  /** 收下一张卡：充能经验（按等级递增门槛，每级一个宝箱） */
  const withCard = (prev: SaveState, card: PersonCard, meta: CardMeta): SaveState => {
    let xp = prev.xp + RARITY_META[card.rarity].xp;
    let level = prev.level;
    let chests = prev.chestsAvailable;
    while (xp >= xpForLevel(level)) {
      xp -= xpForLevel(level);
      level += 1;
      chests += 1;
    }
    return {
      ...prev,
      xp,
      level,
      chestsAvailable: chests,
      keys: [card.id, ...prev.keys.filter((k) => k !== card.id)],
      cardMeta: { ...prev.cardMeta, [card.id]: meta }
    };
  };

  const handleOpenPack = (origin?: { x: number; y: number }) => {
    const packId = save.selectedPack;
    if (packId !== 'standard' && (save.packInventory[packId] || 0) <= 0) {
      showToast('卡包已用完');
      return;
    }

    // 完全相同的“人+月龄”不会重复出现；同一个人的不同年龄可以再抽到
    const card = prepareCard(packId);
    delete pendingRef.current[packId];
    startCeremony(card.rarity, origin);

    const nextInv = { ...save.packInventory };
    let nextSelected = save.selectedPack;
    if (packId !== 'standard') {
      nextInv[packId] = Math.max(0, (nextInv[packId] || 0) - 1);
      if (nextInv[packId] <= 0 && nextSelected === packId) nextSelected = 'standard';
    }
    const next = applyTrophyCheck({
      ...withCard(save, card, { packId, drawnAt: card.drawnAt ?? Date.now() }),
      draws: save.draws + 1,
      packInventory: nextInv,
      selectedPack: nextSelected
    });
    if (next.level > save.level) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
    setSave(next);
    setRevealedCard(card);
    setTab('home');
  };

  const handleToggleMute = () => {
    setSave((prev) => {
      const muted = !prev.muted;
      soundEngine.muted = muted;
      return { ...prev, muted };
    });
  };

  const handleToggleFavorite = (cardId: string) => {
    soundEngine.playClick();
    setSave((prev) => {
      const exists = prev.favorites.includes(cardId);
      const favorites = exists
        ? prev.favorites.filter((id) => id !== cardId)
        : [cardId, ...prev.favorites];
      return { ...prev, favorites };
    });
  };

  const handleOpenChest = () => {
    if (save.chestsAvailable <= 0) return;
    soundEngine.playLevelUp();
    const reward = rollChestReward(Math.random);
    setSave((prev) => ({
      ...prev,
      chestsAvailable: Math.max(0, prev.chestsAvailable - 1),
      packInventory: {
        ...prev.packInventory,
        [reward.packId]: (prev.packInventory[reward.packId] || 0) + reward.count
      }
    }));
    setLastChestReward(reward);
  };

  const handleClaimOffer = (idx: number) => {
    const offer = save.marketOffers[idx];
    if (!offer || offer.claimed) return;
    const reqLevel = Math.max(MARKET_UNLOCK_LEVEL, marketUnlockLevelFor(offer.packId));
    if (save.level < reqLevel) {
      showToast(`升到 ${reqLevel} 级后即可领取`);
      return;
    }
    soundEngine.playClick();
    const packName = PACK_MAP[offer.packId]?.name ?? '卡包';
    setSave((prev) => {
      const nextOffers = prev.marketOffers.map((o, i) => (i === idx ? { ...o, claimed: true } : o));
      return {
        ...prev,
        marketOffers: nextOffers,
        packInventory: {
          ...prev.packInventory,
          [offer.packId]: (prev.packInventory[offer.packId] || 0) + offer.count
        }
      };
    });
    showToast(`获得：${packName} × ${offer.count}`);
  };

  const handleImportCard = (card: PersonCard) => {
    if (save.keys.includes(card.id)) {
      showToast('已拥有这张卡');
      return;
    }
    startCeremony(card.rarity);
    const next = applyTrophyCheck(withCard(save, card, { packId: 'standard', drawnAt: Date.now(), gifted: true }));
    if (next.level > save.level) setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    setSave(next);
    setRevealedCard({ ...card, gifted: true });
    setTab('home');
    showToast(`已收下：${card.name}`);
  };

  const currentPackQty =
    save.selectedPack === 'standard' ? 999 : save.packInventory[save.selectedPack] || 0;
  const isResultPage = tab === 'home' && Boolean(revealedCard);
  const unclaimedMarketCount =
    save.level < MARKET_UNLOCK_LEVEL
      ? 0
      : save.marketOffers.filter(
          (o) => !o.claimed && save.level >= marketUnlockLevelFor(o.packId)
        ).length;

  const flushPendingLevelUp = () => {
    if (pendingLevelUp) {
      setLevelUpModal(pendingLevelUp);
      setPendingLevelUp(null);
    }
  };

  const handleReplayPack = () => {
    soundEngine.playClick();
    if (currentPackQty <= 0 && save.selectedPack !== 'standard') {
      setSave((prev) => ({ ...prev, selectedPack: 'standard' }));
    }
    setRevealedCard(null);
    flushPendingLevelUp();
  };

  return (
    <>
      <InkCanvas theme={PACK_MAP[save.selectedPack]?.theme} />
      <Ceremony event={ceremony} />

      {toastText && (
        <div className="trophy-toast" role="status">
          <span>{toastText}</span>
        </div>
      )}

      <div className={`app-shell ${isResultPage ? 'result-only' : ''}`}>
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {tab === 'home' && !revealedCard && (
            <PackStage
              selectedPack={save.selectedPack}
              inventory={save.packInventory}
              levelBar={
                <LevelBar
                  level={save.level}
                  xp={save.xp}
                  chestsAvailable={save.chestsAvailable}
                  selectedPack={save.selectedPack}
                  lastChestReward={lastChestReward}
                  onOpenChest={handleOpenChest}
                  onClearChestReward={() => setLastChestReward(null)}
                />
              }
              onSelectPack={(id) => {
                soundEngine.playClick();
                setSave((prev) => ({ ...prev, selectedPack: id }));
              }}
              onOpenPack={(origin) => handleOpenPack(origin)}
              onTearStart={() => {
                if (save.selectedPack !== 'standard' && (save.packInventory[save.selectedPack] || 0) <= 0) return null;
                return prepareCard(save.selectedPack).rarity;
              }}
            />
          )}

          {tab === 'home' && revealedCard && (
            <section className="result-stage">
              <PersonCardView
                key={`${revealedCard.id}:${ceremony?.id ?? 0}`}
                card={revealedCard}
                animateReveal
                presentAt={REVEAL_PRESENT[revealedCard.rarity]}
                foil={revealedCard.rarity === 'UR'}
              />

              <div className="result-actions">
                <button
                  type="button"
                  className={`btn-primary ${revealLocked ? 'waiting' : ''}`}
                  onClick={handleReplayPack}
                  disabled={revealLocked}
                >
                  继续开下一包
                </button>
              </div>
            </section>
          )}

          {tab === 'binder' && (
            <BinderView
              cards={cards}
              favorites={save.favorites}
              onToggleFavorite={handleToggleFavorite}
              onShareCard={(c) => {
                setShareTarget(c);
                setGiftModalOpen(true);
              }}
            />
          )}

          {tab === 'trophy' && <TrophyView save={save} cards={cards} />}

          {tab === 'market' && (
            <MarketView
              level={save.level}
              expiresAt={save.marketExpiresAt}
              offers={save.marketOffers}
              onClaimOffer={handleClaimOffer}
            />
          )}
        </main>
      </div>

      {!isResultPage && (
        <div className="bottom-bar-shell">
          <nav className="bottom-dock" aria-label="主导航">
            <button
              type="button"
              className={`dock-item ${tab === 'home' ? 'active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setRevealedCard(null);
                setTab('home');
                flushPendingLevelUp();
              }}
            >
              <Home size={18} />
              <span>主页</span>
            </button>
            <button
              type="button"
              className={`dock-item ${tab === 'binder' ? 'active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setTab('binder');
              }}
            >
              <BookOpen size={18} />
              <span>图鉴 {save.keys.length}</span>
            </button>
            <button
              type="button"
              className={`dock-item ${tab === 'trophy' ? 'active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setTab('trophy');
              }}
            >
              <Trophy size={18} />
              <span>奖杯</span>
            </button>
            <button
              type="button"
              className={`dock-item ${tab === 'market' ? 'active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setTab('market');
              }}
            >
              <span className="dock-icon-wrap">
                <Store size={18} />
                {unclaimedMarketCount > 0 && (
                  <span className="dock-badge">{unclaimedMarketCount}</span>
                )}
              </span>
              <span>集市</span>
            </button>
          </nav>

          <div className="bottom-quiet-meta">
            <div className="bottom-quiet-actions">
              <button
                type="button"
                className="quiet-pill-btn"
                onClick={() => {
                  setShareTarget(revealedCard);
                  setGiftModalOpen(true);
                }}
                aria-label="分享码"
              >
                <Gift size={13} />
                <span>分享码</span>
              </button>
              <button
                type="button"
                className="quiet-pill-btn"
                onClick={handleToggleMute}
                aria-label={save.muted ? '开启音效' : '静音'}
              >
                {save.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
              </button>
            </div>
            <span className="quiet-draw-count">
              已开启 <strong>{save.draws}</strong> 包
            </span>
          </div>
        </div>
      )}

      {levelUpModal && (
        <LevelUpModal
          fromLevel={levelUpModal.fromLevel}
          toLevel={levelUpModal.toLevel}
          onClose={() => setLevelUpModal(null)}
        />
      )}

      {giftModalOpen && (
        <GiftModal
          shareCard={shareTarget}
          onClose={() => setGiftModalOpen(false)}
          ownedKeys={save.keys}
          onImportCard={handleImportCard}
        />
      )}
    </>
  );
}

export default App;
