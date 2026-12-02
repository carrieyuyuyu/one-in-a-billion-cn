import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { MultiPullView } from './components/MultiPullView';
import { PackStage } from './components/PackStage';
import { PersonCardView } from './components/PersonCardView';
import { TrophyView } from './components/TrophyView';
import { MARKET_UNLOCK_LEVEL, PACK_MAP, marketUnlockLevelFor } from './data/packs';
import { GRADE_LABELS, countFamousStages, evaluateTrophies } from './data/trophies';
import { soundEngine } from './engine/audio';
import {
  RARITY_META,
  drawCard,
  drawCardOfTier,
  fuseFamousToStage,
  fuseToRarity,
  loadCard,
  tierIndex,
  xpForLevel
} from './engine/generator';
import {
  loadSave,
  refreshMarketIfNeeded,
  rollChestReward,
  saveGame
} from './engine/storage';
import { CardMeta, PackId, PersonCard, Rarity, RegionId, SaveState, TrophyGrade } from './types/game';

type Tab = 'home' | 'binder' | 'trophy' | 'market';

// 仅开发环境：地址栏加 ?tier=UR 可以强制抽到指定稀有度，用来调试揭晓仪式
const DEV_FORCE_TIER: Rarity | null = import.meta.env.DEV
  ? ((new URLSearchParams(window.location.search).get('tier') as Rarity | null) ?? null)
  : null;

function cardsOfKeys(keys: string[], cardMeta: Record<string, CardMeta>): PersonCard[] {
  const out: PersonCard[] = [];
  for (const key of keys) {
    const card = loadCard(key);
    if (card) out.push({ ...card, ...cardMeta[key] });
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
  const cards = useMemo(() => cardsOfKeys(save.keys, save.cardMeta), [save.keys, save.cardMeta]);
  const allEverKeys = useMemo(
    () => (save.everOwnedKeys && save.everOwnedKeys.length >= save.keys.length ? save.everOwnedKeys : save.keys),
    [save.everOwnedKeys, save.keys]
  );
  const allEverCards = useMemo(() => cardsOfKeys(allEverKeys, save.cardMeta), [allEverKeys, save.cardMeta]);
  const famousStageCounts = useMemo(() => countFamousStages(allEverCards), [allEverCards]);

  const [revealedCard, setRevealedCard] = useState<PersonCard | null>(null);
  const [multiRevealed, setMultiRevealed] = useState<{ cards: PersonCard[]; packId: PackId } | null>(null);
  const [shareTarget, setShareTarget] = useState<PersonCard | null>(null);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [lastChestReward, setLastChestReward] = useState<{ packId: PackId; count: number } | null>(null);
  const [pendingLevelUp, setPendingLevelUp] = useState<{ fromLevel: number; toLevel: number } | null>(null);
  const [levelUpModal, setLevelUpModal] = useState<{ fromLevel: number; toLevel: number } | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [ceremony, setCeremony] = useState<CeremonyEvent | null>(null);
  const [revealLocked, setRevealLocked] = useState(false);
  const [autoOpen, setAutoOpen] = useState<{ count: number; id: number } | null>(null);
  // 开始撕包时就预先抽好的卡（单抽每种卡包一张，多连按 packId+count 缓存）；撕到一半松手不会重抽
  const pendingRef = useRef<Partial<Record<PackId, PersonCard>>>({});
  const pendingMultiRef = useRef<{ packId: PackId; count: number; cards: PersonCard[] } | null>(null);
  const lockTimerRef = useRef<number | null>(null);

  const startCeremony = useCallback((rarity: Rarity, origin?: { x: number; y: number }) => {
    setCeremony({ id: Date.now(), rarity, origin });
    setRevealLocked(true);
    if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = window.setTimeout(() => setRevealLocked(false), REVEAL_DONE[rarity]);
  }, []);

  const prepareCard = (packId: PackId): PersonCard => {
    const owned = new Set(save.keys);
    const pending = pendingRef.current[packId];
    if (pending && !owned.has(pending.id)) return pending;
    const card = DEV_FORCE_TIER ? drawCardOfTier(DEV_FORCE_TIER, owned) : drawCard(packId, save.level, owned);
    pendingRef.current[packId] = card;
    return card;
  };

  const prepareMultiCards = (packId: PackId, count: number): PersonCard[] => {
    const existing = pendingMultiRef.current;
    if (existing && existing.packId === packId && existing.count === count) {
      return existing.cards;
    }
    const owned = new Set(save.keys);
    const drawn: PersonCard[] = [];
    for (let i = 0; i < count; i++) {
      const card = DEV_FORCE_TIER
        ? drawCardOfTier(DEV_FORCE_TIER, owned)
        : drawCard(packId, save.level, owned);
      owned.add(card.id);
      drawn.push(card);
    }
    pendingMultiRef.current = { packId, count, cards: drawn };
    return drawn;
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
    const nextCards = cardsOfKeys(nextState.keys, nextState.cardMeta);
    const nextEver = cardsOfKeys(nextState.everOwnedKeys ?? nextState.keys, nextState.cardMeta);
    const progress = evaluateTrophies(nextState, nextCards, nextEver);
    const updatedMap: Record<string, TrophyGrade> = { ...nextState.unlockedTrophies };
    const newlyUnlocked: string[] = [];

    for (const p of progress) {
      if (p.grade > 0 && p.grade > (updatedMap[p.id] || 0)) {
        updatedMap[p.id] = p.grade as TrophyGrade;
        newlyUnlocked.push(`${p.name}·${GRADE_LABELS[p.grade].name}`);
      }
    }

    if (newlyUnlocked.length > 0) {
      soundEngine.playTrophy();
      showToast(`解锁新奖杯：${newlyUnlocked[0]}`);
    }

    return {
      ...nextState,
      unlockedTrophies: updatedMap
    };
  };

  /** 收下多张卡：充能经验（按等级递增门槛，每级一个宝箱） */
  const withCards = (prev: SaveState, items: Array<{ card: PersonCard; meta: CardMeta }>): SaveState => {
    let xp = prev.xp;
    let level = prev.level;
    let chests = prev.chestsAvailable;
    const nextMeta = { ...prev.cardMeta };
    const addedKeys: string[] = [];

    for (const { card, meta } of items) {
      xp += RARITY_META[card.rarity].xp;
      while (xp >= xpForLevel(level)) {
        xp -= xpForLevel(level);
        level += 1;
        chests += 1;
      }
      addedKeys.push(card.id);
      nextMeta[card.id] = meta;
    }

    const addedSet = new Set(addedKeys);
    const nextKeys = [...addedKeys.reverse(), ...prev.keys.filter((k) => !addedSet.has(k))];
    const prevEver = prev.everOwnedKeys ?? prev.keys;
    const nextEver = [...new Set([...addedKeys, ...prevEver])];

    return {
      ...prev,
      xp,
      level,
      chestsAvailable: chests,
      keys: nextKeys,
      everOwnedKeys: nextEver,
      cardMeta: nextMeta
    };
  };

  const withCard = (prev: SaveState, card: PersonCard, meta: CardMeta): SaveState =>
    withCards(prev, [{ card, meta }]);

  const handleOpenPack = (origin?: { x: number; y: number }, overridePack?: PackId) => {
    const packId = overridePack ?? save.selectedPack;
    if (packId !== 'standard' && (save.packInventory[packId] || 0) <= 0) {
      showToast('卡包已用完，已切换为基础包');
      setSave((prev) => ({ ...prev, selectedPack: 'standard' }));
      return;
    }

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
    setMultiRevealed(null);
    setRevealedCard(card);
    setTab('home');
  };

  const handleOpenMultiPack = (count: number, origin?: { x: number; y: number }, overridePack?: PackId) => {
    const packId = overridePack ?? save.selectedPack;
    if (packId !== 'standard' && (save.packInventory[packId] || 0) < count) {
      showToast(`${PACK_MAP[packId]?.name ?? '卡包'}不足 ${count} 包`);
      return;
    }

    const drawn = prepareMultiCards(packId, count);
    pendingMultiRef.current = null;
    delete pendingRef.current[packId];
    // 批量开包改为叠放逐张揭晓，由 MultiPullView 翻到每张卡时分别触发各自揭晓仪式
    void origin;

    const nextInv = { ...save.packInventory };
    let nextSelected = save.selectedPack;
    if (packId !== 'standard') {
      nextInv[packId] = Math.max(0, (nextInv[packId] || 0) - count);
      if (nextInv[packId] <= 0 && nextSelected === packId) nextSelected = 'standard';
    }

    const now = Date.now();
    const next = applyTrophyCheck({
      ...withCards(
        save,
        drawn.map((card, idx) => ({ card, meta: { packId, drawnAt: now + idx } }))
      ),
      draws: save.draws + count,
      packInventory: nextInv,
      selectedPack: nextSelected
    });

    if (next.level > save.level) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }

    setSave(next);
    setRevealedCard(null);
    setMultiRevealed({ cards: drawn, packId });
    setTab('home');
  };

  /** 低阶卡 5 合 1 升阶熔炼（最高合成 SR） */
  const handleFuseRarity = (fromRarity: 'N' | 'R') => {
    const favSet = new Set(save.favorites);
    const materials = cards.filter((c) => !favSet.has(c.id) && c.rarity === fromRarity).slice(0, 5);
    if (materials.length < 5) {
      showToast(`可用非收藏 ${fromRarity} 卡不足 5 张`);
      return;
    }
    const targetRarity: Rarity = fromRarity === 'N' ? 'R' : 'SR';
    const consumedIds = new Set(materials.map((m) => m.id));
    const owned = new Set(save.keys);
    const result = fuseToRarity(targetRarity, owned);

    soundEngine.playFuse();
    startCeremony(result.rarity);

    const trimmedState: SaveState = {
      ...save,
      keys: save.keys.filter((k) => !consumedIds.has(k)),
      fusions: (save.fusions ?? 0) + 1
    };
    const next = applyTrophyCheck(
      withCard(trimmedState, result, { packId: result.packId ?? 'rare', drawnAt: Date.now() })
    );
    if (next.level > save.level) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
    setSave(next);
    setMultiRevealed(null);
    setRevealedCard(result);
    setTab('home');
    showToast(`融卡成功：5 张 ${fromRarity} 融合出 ${result.rarity}「${result.name}」`);
  };

  /** 历史名人年龄升阶融合（消耗该幼年/青年卡 + 4 张非收藏 N/R 燃料卡） */
  const handleFuseFamousStage = (famousId: string, sourceCardId: string, targetStage: 1 | 2) => {
    const favSet = new Set(save.favorites);
    const fuels = cards
      .filter((c) => c.id !== sourceCardId && !favSet.has(c.id) && (c.rarity === 'N' || c.rarity === 'R'))
      .slice(0, 4);
    if (fuels.length < 4) {
      showToast('非收藏 N/R 燃料卡不足 4 张');
      return;
    }
    const result = fuseFamousToStage(famousId, targetStage, new Set(save.keys));
    if (!result) {
      showToast('融合失败，请稍后重试');
      return;
    }

    const consumedIds = new Set([sourceCardId, ...fuels.map((f) => f.id)]);
    soundEngine.playFuse();
    startCeremony(result.rarity);

    const trimmedState: SaveState = {
      ...save,
      keys: save.keys.filter((k) => !consumedIds.has(k)),
      fusions: (save.fusions ?? 0) + 1
    };
    const next = applyTrophyCheck(
      withCard(trimmedState, result, { packId: 'famous', drawnAt: Date.now() })
    );
    if (next.level > save.level) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
    const nextStages = countFamousStages(cardsOfKeys(next.everOwnedKeys ?? next.keys, next.cardMeta));
    const stageTotal = nextStages[famousId] ?? 1;
    setSave(next);
    setMultiRevealed(null);
    setRevealedCard(result);
    setTab('home');
    showToast(
      stageTotal >= 3
        ? `年龄升阶成功！已集齐「${result.name}」三阶段，解锁完整传记`
        : `年龄升阶成功：「${result.name}」进阶为 ${result.rarity}（${result.ageText}）`
    );
  };

  const handleToggleMute = () => {
    setSave((prev) => {
      const muted = !prev.muted;
      soundEngine.muted = muted;
      return { ...prev, muted };
    });
  };

  const handleSelectHomeRegion = (region: RegionId | null) => {
    soundEngine.playClick();
    setSave((prev) => ({ ...prev, homeRegion: region }));
    if (region) showToast('已设置家乡，抽到同乡人物将亮起「老乡」印章');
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
    setMultiRevealed(null);
    setRevealedCard({ ...card, gifted: true });
    setTab('home');
    showToast(`已收下：${card.name}`);
  };

  const currentPackQty =
    save.selectedPack === 'standard' ? 999 : save.packInventory[save.selectedPack] || 0;
  const isResultPage = tab === 'home' && Boolean(revealedCard || multiRevealed);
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

  const handleBackToStage = () => {
    soundEngine.playClick();
    setAutoOpen(null);
    if (currentPackQty <= 0 && save.selectedPack !== 'standard') {
      setSave((prev) => ({ ...prev, selectedPack: 'standard' }));
    }
    setRevealedCard(null);
    setMultiRevealed(null);
    flushPendingLevelUp();
  };

  /** 连续开包 / 再来多连：自动播 3D 撕包 + 透光炸裂动画后再揭晓，不跳过动画 */
  const handleContinuePack = (count = 1, overridePack?: PackId) => {
    const targetPack: PackId = overridePack ?? save.selectedPack;
    const finalPack: PackId =
      targetPack !== 'standard' && (save.packInventory[targetPack] || 0) < count
        ? 'standard'
        : targetPack;
    if (finalPack !== save.selectedPack) {
      setSave((prev) => ({ ...prev, selectedPack: finalPack }));
    }
    setRevealedCard(null);
    setMultiRevealed(null);
    setTab('home');
    setAutoOpen({ count, id: Date.now() });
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
          {tab === 'home' && !revealedCard && !multiRevealed && (
            <PackStage
              selectedPack={save.selectedPack}
              inventory={save.packInventory}
              autoOpen={autoOpen}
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
                setAutoOpen(null);
                setSave((prev) => ({ ...prev, selectedPack: id }));
              }}
              onOpenPack={(origin) => {
                setAutoOpen(null);
                handleOpenPack(origin);
              }}
              onOpenMultiPack={(count, origin) => {
                setAutoOpen(null);
                handleOpenMultiPack(count, origin);
              }}
              onTearStart={(count = 1) => {
                if (save.selectedPack !== 'standard' && (save.packInventory[save.selectedPack] || 0) < count) return null;
                if (count > 1) {
                  const list = prepareMultiCards(save.selectedPack, count);
                  return list.reduce<Rarity>(
                    (best, c) => (tierIndex(c.rarity) > tierIndex(best) ? c.rarity : best),
                    'N'
                  );
                }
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
                homeRegion={save.homeRegion ?? null}
                famousStagesUnlocked={
                  revealedCard.famousId ? famousStageCounts[revealedCard.famousId] : undefined
                }
              />

              <div className="result-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleBackToStage}
                  disabled={revealLocked}
                >
                  返回卡台
                </button>
                <button
                  type="button"
                  className={`btn-primary ${revealLocked ? 'waiting' : ''}`}
                  onClick={() => handleContinuePack(1)}
                  disabled={revealLocked}
                >
                  再开一包{save.selectedPack !== 'standard' && currentPackQty > 0 ? ` (余${currentPackQty})` : ''}
                </button>
              </div>
            </section>
          )}

          {tab === 'home' && multiRevealed && (
            <MultiPullView
              cards={multiRevealed.cards}
              packId={multiRevealed.packId}
              remainingQty={
                multiRevealed.packId === 'standard'
                  ? 999
                  : save.packInventory[multiRevealed.packId] || 0
              }
              favorites={save.favorites}
              homeRegion={save.homeRegion ?? null}
              famousStageCounts={famousStageCounts}
              revealLocked={revealLocked}
              onRevealCard={(rarity) => startCeremony(rarity)}
              onToggleFavorite={handleToggleFavorite}
              onShareCard={(c) => {
                setShareTarget(c);
                setGiftModalOpen(true);
              }}
              onPullAgain={(count) => handleContinuePack(count, multiRevealed.packId)}
              onBackToStage={handleBackToStage}
            />
          )}

          {tab === 'binder' && (
            <BinderView
              cards={cards}
              favorites={save.favorites}
              homeRegion={save.homeRegion ?? null}
              famousStageCounts={famousStageCounts}
              onSelectHomeRegion={handleSelectHomeRegion}
              onToggleFavorite={handleToggleFavorite}
              onShareCard={(c) => {
                setShareTarget(c);
                setGiftModalOpen(true);
              }}
              onFuseRarity={handleFuseRarity}
              onFuseFamousStage={handleFuseFamousStage}
            />
          )}

          {tab === 'trophy' && (
            <TrophyView save={save} cards={cards} allEverCards={allEverCards} />
          )}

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
                setMultiRevealed(null);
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
