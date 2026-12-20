import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Heart,
  Home,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { BinderView } from './components/BinderView';
import { GameGuide } from './components/GameGuide';
import { Ceremony, CeremonyEvent, REVEAL_PRESENT, getCeremonyTiming } from './components/Ceremony';
import { InkCanvas } from './components/InkCanvas';
import { ChestRewardSummary, LevelBar, XpPulseBanner } from './components/LevelBar';
import { LevelUpModal } from './components/LevelUpModal';
import { MarketView } from './components/MarketView';
import { MultiPullView } from './components/MultiPullView';
import { PackStage } from './components/PackStage';
import { PersonCardView } from './components/PersonCardView';
import { PixelPortrait } from './components/PixelPortrait';
import { TrophyView } from './components/TrophyView';
import { MARKET_UNLOCK_LEVEL, PACK_MAP, marketUnlockLevelFor } from './data/packs';
import {
  BOND_XP_RATIO,
  FULL_BIO_XP_RATIO,
  GRADE_LABELS,
  HIDDEN_BONDS,
  TROPHY_GRADE_XP_RATIOS,
  addCardsToEverStats,
  countFamousStagesFromStats,
  countUnclaimedMilestones,
  createEmptyEverStats,
  evaluateTrophiesFromStats
} from './data/trophies';
import { soundEngine } from './engine/audio';
import { getCardHighlight } from './engine/cardFlavor';
import { activeCardIndex } from './engine/cardIndex';
import { ensureFamousLoaded } from './engine/famousLoader';
import { hasAnyFamous, isFamousReady, onFamousReady } from './engine/universe';
import {
  addXpToProgress,
  cardXpForLevel,
  drawCard,
  drawCardOfTier,
  drawNamesakeCard,
  fuseFamousToStage,
  fuseToRarity,
  loadCard,
  restoreCollectedCard,
  collectedCardMetaOf,
  tierIndex,
  xpForLevel
} from './engine/generator';
import { isBlockedNamesake } from './data/blockedNames';
import {
  loadNamesakePref,
  loadSave,
  refreshMarketIfNeeded,
  saveNamesakePref,
  rollChestReward,
  saveGame,
  shouldFreezeCard,
  trackCardMetaMutation
} from './engine/storage';
import {
  ResolvedTheme,
  ThemePreference,
  applyThemeToDocument,
  loadThemePreference,
  resolveTheme,
  saveThemePreference,
  subscribeSystemTheme
} from './engine/theme';
import { CardMeta, PackId, PersonCard, Rarity, RegionId, SaveState, TrophyGrade, XpPulseSummary } from './types/game';

type Tab = 'home' | 'binder' | 'trophy' | 'market';

// 仅开发环境：地址栏加 ?tier=UR 可以强制抽到指定稀有度，用来调试揭晓仪式
const DEV_FORCE_TIER: Rarity | null = import.meta.env.DEV
  ? ((new URLSearchParams(window.location.search).get('tier') as Rarity | null) ?? null)
  : null;

/** 融卡消耗后，释放被消耗卡的完整快照，仅保留同名/赠送等奖杯所需的极小标记 */
function pruneConsumedCardMeta(
  cardMeta: Record<string, CardMeta>,
  consumedIds: Set<string>
): Record<string, CardMeta> {
  let touched = false;
  for (const id of consumedIds) {
    if (cardMeta[id]) {
      touched = true;
      break;
    }
  }
  if (!touched) return cardMeta;

  const next: Record<string, CardMeta> = { ...cardMeta };
  const changed: string[] = [];
  for (const id of consumedIds) {
    const m = next[id];
    if (!m) continue;
    changed.push(id);
    if (m.namesake || m.gifted) {
      next[id] = { packId: m.packId, drawnAt: m.drawnAt, gifted: m.gifted, namesake: m.namesake };
    } else {
      delete next[id];
    }
  }
  return trackCardMetaMutation(next, cardMeta, changed);
}

export function App() {
  const [save, setSave] = useState<SaveState>(() => {
    const loaded = loadSave();
    soundEngine.muted = loaded.muted;
    soundEngine.gachaSfxMuted = Boolean(loaded.gachaSfxMuted);
    return loaded;
  });

  const [tab, setTab] = useState<Tab>('home');
  const [binderInspectCard, setBinderInspectCard] = useState<PersonCard | null>(null);
  const ownedSetRef = useRef<Set<string> | null>(null);
  const everOwnedSetRef = useRef<Set<string> | null>(null);

  const getOwnedSet = (): Set<string> => {
    if (!ownedSetRef.current || ownedSetRef.current.size !== save.keys.length) {
      ownedSetRef.current = new Set(save.keys);
    }
    return ownedSetRef.current;
  };

  const getEverOwnedSet = (baseState: SaveState = save): Set<string> => {
    const everList = baseState.everOwnedKeys ?? baseState.keys;
    if (!everOwnedSetRef.current || everOwnedSetRef.current.size !== everList.length) {
      everOwnedSetRef.current = new Set(everList);
    }
    return everOwnedSetRef.current;
  };

  const famousStageCounts = useMemo(
    () => countFamousStagesFromStats(save.everStats ?? createEmptyEverStats()),
    [save.everStats]
  );

  const [revealedCard, setRevealedCard] = useState<PersonCard | null>(null);
  const [multiRevealed, setMultiRevealed] = useState<{ cards: PersonCard[]; packId: PackId } | null>(null);
  const [famousVersion, setFamousVersion] = useState(() => (isFamousReady() ? 1 : 0));

  useEffect(() => {
    return onFamousReady(() => {
      pendingRef.current = {};
      pendingMultiRef.current = null;
      const cur = saveRef.current;
      const fKeys = activeCardIndex.getSummary().famousKeys;
      for (const fKey of fKeys) {
        const card = restoreCollectedCard(fKey, cur.cardMeta[fKey]);
        if (card) activeCardIndex.addCard(card);
      }
      setFamousVersion((v) => v + 1);
    });
  }, []);
  const [lastChestReward, setLastChestReward] = useState<ChestRewardSummary | null>(null);
  const [fuseResult, setFuseResult] = useState<{ cards: PersonCard[]; title: string; subtitle?: string } | null>(null);
  const [fuseInspectCard, setFuseInspectCard] = useState<PersonCard | null>(null);
  const [lastPulse, setLastPulse] = useState<XpPulseSummary | null>(null);
  const pulseSeqRef = useRef(0);
  const saveRef = useRef<SaveState>(save);
  saveRef.current = save;
  const [pendingLevelUp, setPendingLevelUp] = useState<{ fromLevel: number; toLevel: number } | null>(null);
  const [levelUpModal, setLevelUpModal] = useState<{ fromLevel: number; toLevel: number } | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [ceremony, setCeremony] = useState<CeremonyEvent | null>(null);
  const [revealSeq, setRevealSeq] = useState(0);
  const [ceremonySkipped, setCeremonySkipped] = useState(false);
  const [revealLocked, setRevealLocked] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [themePref, setThemePref] = useState<ThemePreference>(() => loadThemePreference());
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(loadThemePreference()));

  useEffect(() => {
    const next = resolveTheme(themePref);
    setResolvedTheme(next);
    applyThemeToDocument(next);
    saveThemePreference(themePref);
    if (themePref !== 'system') return;
    return subscribeSystemTheme((sysTheme) => {
      setResolvedTheme(sysTheme);
      applyThemeToDocument(sysTheme);
    });
  }, [themePref]);

  const handleToggleTheme = useCallback(() => {
    soundEngine.playClick();
    setThemePref(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme]);

  const handleSelectThemePref = useCallback((next: ThemePreference) => {
    soundEngine.playClick();
    setThemePref(next);
  }, []);
  const [autoOpen, setAutoOpen] = useState<{ count: number; id: number } | null>(null);
  const [pullCount, setPullCount] = useState<1 | 5 | 10>(1);
  // 开始撕包时就预先抽好的卡（单抽每种卡包一张，多连按 packId+count 缓存）；撕到一半松手不会重抽
  const pendingRef = useRef<Partial<Record<PackId, PersonCard>>>({});
  const pendingMultiRef = useRef<{ packId: PackId; count: number; cards: PersonCard[] } | null>(null);
  const lockTimerRef = useRef<number | null>(null);
  const ceremonySeqRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  // 同名之缘包：每包开前输入一个名字（开完即清空，下次输入框会预填上次的名字）
  const [namesakeName, setNamesakeName] = useState<string | null>(() => loadNamesakePref().name);
  const [namesakeGender, setNamesakeGender] = useState<'男' | '女' | null>(() => loadNamesakePref().gender);
  const [nameDialog, setNameDialog] = useState<{ name: string; gender: '男' | '女' | null } | null>(null);

  const startCeremony = useCallback(
    (
      rarity: Rarity,
      options?: {
        card?: PersonCard;
        simplified?: boolean;
        origin?: { x: number; y: number };
        isFoil?: boolean;
      }
    ) => {
      const timing = getCeremonyTiming(rarity, options?.simplified);
      ceremonySeqRef.current += 1;
      const id = ceremonySeqRef.current;
      setRevealSeq(id);
      setCeremonySkipped(false);
      setCeremony({
        id,
        rarity,
        card: options?.card,
        simplified: options?.simplified,
        origin: options?.origin,
        isFoil: options?.isFoil
      });
      setRevealLocked(true);
      if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = window.setTimeout(() => setRevealLocked(false), timing.doneAt);
    },
    []
  );

  const stopCeremony = useCallback(() => {
    if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = null;
    setRevealLocked(false);
    setCeremony(null);
    soundEngine.stopCeremonyAudio();
  }, []);

  const handleSkipCeremony = useCallback(() => {
    if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = null;
    setRevealLocked(false);
    setCeremonySkipped(true);
    setCeremony(null);
    soundEngine.stopCeremonyAudio();
  }, []);

  const handleCompleteCeremony = useCallback(() => {
    if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = null;
    setRevealLocked(false);
    setCeremony(null);
  }, []);

  const drawOne = (packId: PackId, owned: Set<string>): PersonCard => {
    if (packId === 'namesake' && namesakeName) return drawNamesakeCard(namesakeName, namesakeGender, owned);
    return DEV_FORCE_TIER ? drawCardOfTier(DEV_FORCE_TIER, owned) : drawCard(packId, save.level, owned);
  };

  const prepareCard = (packId: PackId): PersonCard => {
    const owned = getOwnedSet();
    const pending = pendingRef.current[packId];
    if (pending && !owned.has(pending.id)) return pending;
    const card = drawOne(packId, owned);
    pendingRef.current[packId] = card;
    return card;
  };

  const prepareMultiCards = (packId: PackId, count: number): PersonCard[] => {
    const existing = pendingMultiRef.current;
    if (existing && existing.packId === packId && existing.count === count) {
      return existing.cards;
    }
    const owned = getOwnedSet();
    const tempAdded: string[] = [];
    const drawn: PersonCard[] = [];
    try {
      for (let i = 0; i < count; i++) {
        const card = drawOne(packId, owned);
        if (!owned.has(card.id)) {
          owned.add(card.id);
          tempAdded.push(card.id);
        }
        drawn.push(card);
      }
    } finally {
      for (let i = 0; i < tempAdded.length; i++) owned.delete(tempAdded[i]);
    }
    pendingMultiRef.current = { packId, count, cards: drawn };
    return drawn;
  };

  useEffect(() => {
    saveGame(save);
  }, [save]);

  // 等级提升后清空基础包与远古包的预抽缓存，确保下一抽立即享受新等级概率
  useEffect(() => {
    delete pendingRef.current.standard;
    delete pendingRef.current.prehistoric;
    if (
      pendingMultiRef.current &&
      (pendingMultiRef.current.packId === 'standard' || pendingMultiRef.current.packId === 'prehistoric')
    ) {
      pendingMultiRef.current = null;
    }
  }, [save.level]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSave((prev) => refreshMarketIfNeeded(prev));
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastText((curr) => (curr === msg ? null : curr));
    }, 3400);
  };

  const checkTrophyUnlocks = (
    nextState: SaveState
  ): { state: SaveState; newlyUnlocked: string[] } => {
    const stats = nextState.everStats ?? createEmptyEverStats();
    const progress = evaluateTrophiesFromStats(nextState, stats);
    const updatedMap: Record<string, TrophyGrade> = { ...nextState.unlockedTrophies };
    const newlyUnlocked: string[] = [];

    for (const p of progress) {
      if (p.grade > 0 && p.grade > (updatedMap[p.id] || 0)) {
        updatedMap[p.id] = p.grade as TrophyGrade;
        newlyUnlocked.push(`${p.name}·${GRADE_LABELS[p.grade].name}`);
      }
    }

    return {
      state: {
        ...nextState,
        unlockedTrophies: updatedMap
      },
      newlyUnlocked
    };
  };

  const notifyPullToast = (pulse: XpPulseSummary, newlyUnlocked: string[], leveledUp: boolean) => {
    if (newlyUnlocked.length > 0 && !leveledUp) {
      soundEngine.playTrophy();
    }
    if (pulse.luckBurstCount > 0 && newlyUnlocked.length > 0) {
      showToast(`紫气东来！阅历暴涨 +${pulse.luckBurstXp} · 解锁奖杯「${newlyUnlocked[0]}」`);
    } else if (pulse.luckBurstCount > 0) {
      showToast(`紫气东来！气运满盈灌顶，阅历暴涨 +${pulse.luckBurstXp}`);
    } else if (newlyUnlocked.length > 0) {
      showToast(`解锁新奖杯：${newlyUnlocked[0]}（可领青史阅历）`);
    }
  };

  const composeFuseSuffix = (pulse: XpPulseSummary, newlyUnlocked: string[]): string => {
    const parts: string[] = [];
    if (pulse.luckBurstCount > 0) parts.push(`紫气东来 +${pulse.luckBurstXp}`);
    if (newlyUnlocked.length > 0) parts.push(`解锁「${newlyUnlocked[0]}」`);
    return parts.length > 0 ? ` · ${parts.join(' · ')}` : '';
  };

  /** 收下多张卡：充能经验与气运脉冲、增量更新紧凑索引与历史统计（O(batchSize) 常数级） */
  const withCardsAndPulse = (
    prev: SaveState,
    items: Array<{ card: PersonCard; meta: CardMeta }>,
    options?: { isFusion?: boolean }
  ): { state: SaveState; pulse: XpPulseSummary } => {
    let xp = prev.xp;
    let level = prev.level;
    let chests = prev.chestsAvailable;
    let gauge = Math.max(0, Math.min(99, Math.floor(prev.luckGauge ?? 0)));
    let nextMeta: Record<string, CardMeta> | null = null;
    const changedMetaKeys: string[] = [];
    let nextPersonNames: NonNullable<SaveState['personNames']> | null = null;
    const addedKeys: string[] = [];
    const newEverKeys: string[] = [];
    const newUniqueForStats: Array<{ card: PersonCard; namesake?: string }> = [];

    const prevStats = prev.everStats ?? createEmptyEverStats();
    const seenFamous = new Set<string>(Object.keys(prevStats.famousStageMask));

    let totalXp = 0;
    let bonusXp = 0;
    let luckGain = 0;
    let luckBurstCount = 0;
    let luckBurstXp = 0;
    const tagCounts = new Map<string, number>();
    const addTag = (label: string) => {
      tagCounts.set(label, (tagCounts.get(label) ?? 0) + 1);
    };

    const owned =
      ownedSetRef.current && ownedSetRef.current.size === prev.keys.length
        ? ownedSetRef.current
        : (ownedSetRef.current = new Set(prev.keys));
    const prevEver = prev.everOwnedKeys ?? prev.keys;
    const everOwned = getEverOwnedSet(prev);

    let hadDuplicateOwned = false;

    for (const { card, meta } of items) {
      const need = xpForLevel(level);
      const baseXp = cardXpForLevel(card.rarity, level);
      const isHometown = Boolean(prev.homeRegion && card.regionId === prev.homeRegion);
      const highlight = getCardHighlight(card);
      const hasTrait = isHometown || highlight !== null;

      let cardBonus = 0;
      if (hasTrait) {
        const b = Math.max(2, Math.round(need * 0.04));
        cardBonus += b;
        addTag(isHometown ? '老乡奇遇' : (highlight?.label ?? '奇遇印章'));
      }
      if (card.isFoil) {
        const b = Math.max(5, Math.round(need * 0.1));
        cardBonus += b;
        addTag('异彩闪卡');
      }
      if (card.isFamous && card.famousId) {
        if (!seenFamous.has(card.famousId)) {
          seenFamous.add(card.famousId);
          const b = Math.max(10, Math.round(need * 0.15));
          cardBonus += b;
          addTag('名士首见');
        }
      }

      const cardGain = baseXp + cardBonus;
      ({ xp, level, chests } = addXpToProgress(xp, level, chests, cardGain));
      totalXp += cardGain;
      bonusXp += cardBonus;

      let gDelta = 2;
      if (hasTrait) gDelta += 8;
      if (card.isFoil || options?.isFusion) gDelta += 15;
      luckGain += gDelta;
      gauge += gDelta;
      while (gauge >= 100) {
        gauge -= 100;
        luckBurstCount += 1;
        const bXp = Math.max(12, Math.round(xpForLevel(level) * 0.5));
        luckBurstXp += bXp;
        totalXp += bXp;
        bonusXp += bXp;
        ({ xp, level, chests } = addXpToProgress(xp, level, chests, bXp));
      }

      if (owned.has(card.id)) hadDuplicateOwned = true;
      else owned.add(card.id);
      addedKeys.push(card.id);
      activeCardIndex.addCard(card);

      if (!everOwned.has(card.id)) {
        everOwned.add(card.id);
        newEverKeys.push(card.id);
        newUniqueForStats.push({ card, namesake: meta.namesake ?? card.namesake });
      }

      if (shouldFreezeCard(card, meta)) {
        nextMeta ??= { ...prev.cardMeta };
        nextMeta[card.id] = collectedCardMetaOf(card, meta);
        changedMetaKeys.push(card.id);
      }
      if (!card.namesake && (card.nameVersion ?? 2) !== 2) {
        if (!nextPersonNames) nextPersonNames = { ...(prev.personNames ?? {}) };
        nextPersonNames[String(card.personId)] ??= {
          name: card.name,
          kind: card.nameKind ?? 'formal',
          version: card.nameVersion ?? 1
        };
      }
    }

    const reversedAdded = addedKeys.slice().reverse();
    let nextKeys: string[];
    if (!hadDuplicateOwned) {
      nextKeys = [...reversedAdded, ...prev.keys];
    } else {
      const addedSet = new Set(addedKeys);
      nextKeys = [...reversedAdded, ...prev.keys.filter((k) => !addedSet.has(k))];
    }

    const nextEver = newEverKeys.length > 0 ? [...newEverKeys, ...prevEver] : prevEver;
    const nextEverStats = addCardsToEverStats(prevStats, newUniqueForStats);

    const tags: string[] = [];
    if (luckBurstCount > 0) {
      tags.push(`灌顶 +${luckBurstXp}`);
    }
    for (const [k, n] of tagCounts) {
      tags.push(n > 1 ? `${k}×${n}` : k);
    }

    pulseSeqRef.current += 1;
    return {
      state: {
        ...prev,
        xp,
        level,
        chestsAvailable: chests,
        luckGauge: gauge,
        keys: nextKeys,
        everOwnedKeys: nextEver,
        everStats: nextEverStats,
        cardMeta: nextMeta ? trackCardMetaMutation(nextMeta, prev.cardMeta, changedMetaKeys) : prev.cardMeta,
        personNames: nextPersonNames ?? prev.personNames
      },
      pulse: {
        id: pulseSeqRef.current,
        totalXp,
        bonusXp,
        tags,
        luckGain,
        luckBurstCount,
        luckBurstXp
      }
    };
  };

  const withCardAndPulse = (
    prev: SaveState,
    card: PersonCard,
    meta: CardMeta,
    options?: { isFusion?: boolean }
  ) => withCardsAndPulse(prev, [{ card, meta }], options);

  const handleOpenPack = (origin?: { x: number; y: number }, overridePack?: PackId) => {
    const packId = overridePack ?? save.selectedPack;
    if (!isFamousReady()) void ensureFamousLoaded();
    if ((packId === 'famous' || packId === 'gold') && !hasAnyFamous()) {
      showToast('正在载入历史名人录，请稍候…');
      void ensureFamousLoaded().then(() => {
        if (hasAnyFamous()) handleOpenPack(origin, packId);
        else showToast('网络波动，请稍后重试开包');
      });
      return;
    }
    if (packId !== 'standard' && (save.packInventory[packId] || 0) <= 0) {
      showToast('卡包已用完，已切换为基础包');
      setSave((prev) => ({ ...prev, selectedPack: 'standard' }));
      return;
    }

    const card = prepareCard(packId);
    delete pendingRef.current[packId];
    startCeremony(card.rarity, { card, origin, isFoil: card.isFoil });

    const nextInv = { ...save.packInventory };
    let nextSelected = save.selectedPack;
    if (packId !== 'standard') {
      nextInv[packId] = Math.max(0, (nextInv[packId] || 0) - 1);
      if (nextInv[packId] <= 0 && nextSelected === packId) nextSelected = 'standard';
    }
    const { state: withDrawn, pulse } = withCardAndPulse(save, card, {
      packId,
      drawnAt: card.drawnAt ?? Date.now()
    });
    const { state: next, newlyUnlocked } = checkTrophyUnlocks({
      ...withDrawn,
      draws: save.draws + 1,
      packInventory: nextInv,
      selectedPack: nextSelected
    });
    const leveledUp = next.level > save.level;
    if (leveledUp) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
    notifyPullToast(pulse, newlyUnlocked, leveledUp);
    setLastPulse(pulse);
    saveRef.current = next;
    setSave(next);
    setMultiRevealed(null);
    setRevealedCard(card);
    setTab('home');
  };

  const handleOpenMultiPack = (count: number, origin?: { x: number; y: number }, overridePack?: PackId) => {
    const packId = overridePack ?? save.selectedPack;
    if (!isFamousReady()) void ensureFamousLoaded();
    if ((packId === 'famous' || packId === 'gold') && !hasAnyFamous()) {
      showToast('正在载入历史名人录，请稍候…');
      void ensureFamousLoaded().then(() => {
        if (hasAnyFamous()) handleOpenMultiPack(count, origin, packId);
        else showToast('网络波动，请稍后重试开包');
      });
      return;
    }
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
    const { state: withDrawn, pulse } = withCardsAndPulse(
      save,
      drawn.map((card, idx) => ({ card, meta: { packId, drawnAt: now + idx } }))
    );
    const { state: next, newlyUnlocked } = checkTrophyUnlocks({
      ...withDrawn,
      draws: save.draws + count,
      packInventory: nextInv,
      selectedPack: nextSelected
    });

    const leveledUp = next.level > save.level;
    if (leveledUp) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
    notifyPullToast(pulse, newlyUnlocked, leveledUp);

    setLastPulse(pulse);
    saveRef.current = next;
    setSave(next);
    setRevealedCard(null);
    setMultiRevealed({ cards: drawn, packId });
    setTab('home');
  };

  /** 低阶卡 5 合 1 升阶熔炼（最高合成 SR），支持批量融合并停留在融卡升阶页 */
  const handleFuseRarity = (fromRarity: 'N' | 'R', count = 1) => {
    const favSet = new Set(save.favorites);
    const availCounts = activeCardIndex.countFusableByRarity(favSet);
    const avail = availCounts[fromRarity];
    const maxCount = Math.floor(avail / 5);
    const actualCount = Math.min(Math.max(1, Math.floor(count)), maxCount);
    if (actualCount < 1 || avail < 5) {
      showToast(`可用非收藏 ${fromRarity} 卡不足 5 张`);
      return;
    }

    const materialKeys = activeCardIndex.pickRarityMaterialKeys(
      fromRarity,
      save.keys,
      favSet,
      actualCount * 5
    );
    if (materialKeys.length < actualCount * 5) {
      showToast(`可用非收藏 ${fromRarity} 卡不足 5 张`);
      return;
    }

    const targetRarity: Rarity = fromRarity === 'N' ? 'R' : 'SR';
    const consumedIds = new Set(materialKeys);
    const owned = getOwnedSet();
    const tempAdded: string[] = [];
    const results: PersonCard[] = [];
    try {
      for (let i = 0; i < actualCount; i++) {
        const card = fuseToRarity(targetRarity, owned);
        if (!owned.has(card.id)) {
          owned.add(card.id);
          tempAdded.push(card.id);
        }
        results.push(card);
      }
    } finally {
      for (let i = 0; i < tempAdded.length; i++) owned.delete(tempAdded[i]);
    }

    for (const id of consumedIds) {
      owned.delete(id);
      activeCardIndex.removeKey(id);
    }

    soundEngine.playFuse();
    startCeremony(targetRarity, {
      card: results.length === 1 ? results[0] : undefined,
      isFoil: results.some((c) => c.isFoil)
    });

    const now = Date.now();
    const trimmedState: SaveState = {
      ...save,
      keys: save.keys.filter((k) => !consumedIds.has(k)),
      cardMeta: pruneConsumedCardMeta(save.cardMeta, consumedIds),
      fusions: (save.fusions ?? 0) + actualCount
    };
    const { state: fusedState, pulse } = withCardsAndPulse(
      trimmedState,
      results.map((card, idx) => ({
        card,
        meta: { packId: card.packId ?? 'rare', drawnAt: now + idx }
      })),
      { isFusion: true }
    );
    const { state: next, newlyUnlocked } = checkTrophyUnlocks(fusedState);
    if (next.level > save.level) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
    setLastPulse(pulse);
    saveRef.current = next;
    setSave(next);
    setFuseInspectCard(null);
    setFuseResult({
      cards: results,
      title:
        actualCount > 1
          ? `批量融合成功 · 获得 ${actualCount} 张 ${targetRarity} 卡`
          : `融卡成功 · ${results[0].name.replace(/（[^）]*）/g, '').trim()}`,
      subtitle:
        actualCount > 1
          ? `消耗 ${actualCount * 5} 张 ${fromRarity} 卡 · 点击卡片查看详情`
          : `消耗 5 张 ${fromRarity} 卡`
    });
    const baseMsg =
      actualCount > 1
        ? `批量融卡成功：${actualCount * 5} 张 ${fromRarity} 融合出 ${actualCount} 张 ${targetRarity} 卡`
        : `融卡成功：5 张 ${fromRarity} 融合出 ${results[0].rarity}「${results[0].name}」`;
    showToast(`${baseMsg}${composeFuseSuffix(pulse, newlyUnlocked)}`);
  };

  /** 历史名人年龄升阶融合（消耗该幼年/青年卡 + 4 张非收藏 N/R 燃料卡），完成后停留在融卡升阶页 */
  const handleFuseFamousStage = (famousId: string, sourceCardId: string, targetStage: 1 | 2) => {
    const favSet = new Set(save.favorites);
    const fuelKeys = activeCardIndex.pickFamousFuelKeys(save.keys, favSet, 4, sourceCardId);
    if (fuelKeys.length < 4) {
      showToast('未收藏的 N/R 卡还不够 4 张');
      return;
    }
    const owned = getOwnedSet();
    const result = fuseFamousToStage(famousId, targetStage, owned);
    if (!result) {
      showToast('融合失败，请稍后重试');
      return;
    }

    const consumedIds = new Set([sourceCardId, ...fuelKeys]);
    for (const id of consumedIds) {
      owned.delete(id);
      activeCardIndex.removeKey(id);
    }

    soundEngine.playFuse();
    startCeremony(result.rarity, { card: result, isFoil: result.isFoil });

    const trimmedState: SaveState = {
      ...save,
      keys: save.keys.filter((k) => !consumedIds.has(k)),
      cardMeta: pruneConsumedCardMeta(save.cardMeta, consumedIds),
      fusions: (save.fusions ?? 0) + 1
    };
    const { state: fusedState, pulse } = withCardAndPulse(
      trimmedState,
      result,
      { packId: 'famous', drawnAt: Date.now() },
      { isFusion: true }
    );
    const { state: next, newlyUnlocked } = checkTrophyUnlocks(fusedState);
    if (next.level > save.level) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
    const nextStages = countFamousStagesFromStats(next.everStats ?? createEmptyEverStats());
    const stageTotal = nextStages[famousId] ?? 1;
    setLastPulse(pulse);
    saveRef.current = next;
    setSave(next);
    setFuseInspectCard(null);
    setFuseResult({
      cards: [result],
      title: `年龄升阶成功 · ${result.name.replace(/（[^）]*）/g, '').trim()}`,
      subtitle:
        stageTotal >= 3
          ? '已集齐三阶段解锁全传，可在「奖杯」页领取直升 1 级阅历'
          : `进阶为 ${result.rarity}（${result.ageText}）`
    });
    const stageMsg =
      stageTotal >= 3
        ? `集齐「${result.name}」三阶全传！可前往「奖杯」领直升 1 级阅历`
        : `年龄升阶成功：「${result.name}」进阶为 ${result.rarity}（${result.ageText}）`;
    showToast(`${stageMsg}${composeFuseSuffix(pulse, newlyUnlocked)}`);
  };

  /** 历史名人年龄批量升阶融合 */
  const handleFuseFamousBatch = () => {
    const favSet = new Set(save.favorites);
    const summary = activeCardIndex.getSummary();
    const candidateMap = new Map<string, { card: PersonCard; targetStage: 1 | 2 }>();
    for (const k of save.keys) {
      if (!summary.famousKeys.has(k) || favSet.has(k)) continue;
      const c = restoreCollectedCard(k, save.cardMeta[k]);
      if (!c || !c.isFamous || !c.famousId || c.famousStage === undefined || c.famousStage >= 2) continue;
      const targetStage = (c.famousStage + 1) as 1 | 2;
      const existing = candidateMap.get(c.famousId);
      if (!existing || c.famousStage > (existing.card.famousStage ?? 0)) {
        candidateMap.set(c.famousId, { card: c, targetStage });
      }
    }
    const candidates = [...candidateMap.values()];
    if (candidates.length === 0) {
      showToast('暂无可批量进阶的历史名人卡，或未收藏的 N/R 卡不够');
      return;
    }
    const candidateIds = new Set(candidates.map((x) => x.card.id));
    const fuelPoolKeys = activeCardIndex.pickFamousFuelKeys(
      save.keys,
      favSet,
      candidates.length * 5,
      undefined,
      candidateIds
    );

    const usedIds = new Set<string>();
    const owned = getOwnedSet();
    const tempAdded: string[] = [];
    const results: PersonCard[] = [];

    try {
      for (const { card, targetStage } of candidates) {
        if (usedIds.has(card.id)) continue;
        const chosenFuels: string[] = [];
        for (const fuelId of fuelPoolKeys) {
          if (fuelId === card.id || usedIds.has(fuelId)) continue;
          chosenFuels.push(fuelId);
          if (chosenFuels.length === 4) break;
        }
        if (chosenFuels.length < 4) break;

        const res = fuseFamousToStage(card.famousId!, targetStage, owned);
        if (!res) continue;

        usedIds.add(card.id);
        for (const f of chosenFuels) usedIds.add(f);
        if (!owned.has(res.id)) {
          owned.add(res.id);
          tempAdded.push(res.id);
        }
        results.push(res);
      }
    } finally {
      for (let i = 0; i < tempAdded.length; i++) owned.delete(tempAdded[i]);
    }

    if (results.length === 0) {
      showToast('暂无可批量进阶的历史名人卡，或未收藏的 N/R 卡不够');
      return;
    }

    for (const id of usedIds) {
      owned.delete(id);
      activeCardIndex.removeKey(id);
    }

    const bestCard = results.reduce<PersonCard>(
      (best, c) => (tierIndex(c.rarity) > tierIndex(best.rarity) ? c : best),
      results[0]
    );
    soundEngine.playFuse();
    startCeremony(bestCard.rarity, {
      card: results.length === 1 ? bestCard : undefined,
      isFoil: results.some((c) => c.isFoil)
    });

    const now = Date.now();
    const trimmedState: SaveState = {
      ...save,
      keys: save.keys.filter((k) => !usedIds.has(k)),
      cardMeta: pruneConsumedCardMeta(save.cardMeta, usedIds),
      fusions: (save.fusions ?? 0) + results.length
    };
    const { state: fusedState, pulse } = withCardsAndPulse(
      trimmedState,
      results.map((card, idx) => ({
        card,
        meta: { packId: 'famous', drawnAt: now + idx }
      })),
      { isFusion: true }
    );
    const { state: next, newlyUnlocked } = checkTrophyUnlocks(fusedState);
    if (next.level > save.level) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
    setLastPulse(pulse);
    saveRef.current = next;
    setSave(next);
    setFuseInspectCard(null);
    setFuseResult({
      cards: results,
      title: `批量升阶成功 · 共进阶 ${results.length} 位历史名人`,
      subtitle: `消耗 ${results.length} 张名人卡与 ${results.length * 4} 张 N/R 卡 · 点卡片看详情`
    });
    showToast(`批量升阶成功：共进阶 ${results.length} 位历史名人${composeFuseSuffix(pulse, newlyUnlocked)}`);
  };

  const handleToggleMute = () => {
    const muted = !save.muted;
    soundEngine.muted = muted;
    setSave((prev) => ({ ...prev, muted }));
  };

  const handleToggleGachaSfxMuted = () => {
    const nextMuted = !save.gachaSfxMuted;
    soundEngine.gachaSfxMuted = nextMuted;
    soundEngine.playClick();
    setSave((prev) => ({ ...prev, gachaSfxMuted: nextMuted }));
  };

  const handleToggleReduceFlashAndShake = () => {
    soundEngine.playClick();
    setSave((prev) => ({ ...prev, reduceFlashAndShake: !prev.reduceFlashAndShake }));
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
      // 玩家新收藏免快照普通卡时，自动补齐冻结快照保护
      if (!exists && !prev.cardMeta[cardId]?.snapshot) {
        const card = loadCard(cardId);
        if (card) {
          const updatedMeta = {
            ...prev.cardMeta,
            [cardId]: collectedCardMetaOf(card, prev.cardMeta[cardId] ?? { packId: 'standard', drawnAt: Date.now() })
          };
          return {
            ...prev,
            favorites,
            cardMeta: trackCardMetaMutation(updatedMeta, prev.cardMeta, [cardId])
          };
        }
      }
      return { ...prev, favorites };
    });
  };

  const commitMilestoneXp = (
    applyClaim: (
      base: SaveState
    ) => { nextClaimState: SaveState; gainedXp: number; label: string } | null
  ) => {
    const base = saveRef.current;
    const res = applyClaim(base);
    if (!res || res.gainedXp <= 0) return;
    const { state: checked, newlyUnlocked } = checkTrophyUnlocks(res.nextClaimState);
    saveRef.current = checked;
    if (checked.level > base.level) {
      soundEngine.playLevelUp();
      setLevelUpModal({ fromLevel: base.level, toLevel: checked.level });
    } else {
      soundEngine.playTrophy();
    }
    setSave(checked);
    const unlockTail = newlyUnlocked.length > 0 ? ` · 解锁「${newlyUnlocked[0]}」` : '';
    showToast(
      checked.level > base.level
        ? `${res.label}：阅历 +${res.gainedXp}，升至 ${checked.level} 级！${unlockTail}`
        : `${res.label}：阅历 +${res.gainedXp}${unlockTail}`
    );
  };

  const handleClaimTrophy = (trophyId: string) => {
    commitMilestoneXp((base) => {
      const stats = base.everStats ?? createEmptyEverStats();
      const target = evaluateTrophiesFromStats(base, stats).find((t) => t.id === trophyId);
      const claimed = base.claimedTrophyGrades?.[trophyId] ?? 0;
      if (!target || target.grade <= claimed) return null;

      let { xp, level, chestsAvailable: chests } = base;
      let gainedXp = 0;
      for (let g = claimed + 1; g <= target.grade; g++) {
        const ratio = TROPHY_GRADE_XP_RATIOS[g as TrophyGrade] ?? 0.3;
        const delta = Math.max(6, Math.round(xpForLevel(level) * ratio));
        gainedXp += delta;
        ({ xp, level, chests } = addXpToProgress(xp, level, chests, delta));
      }
      return {
        nextClaimState: {
          ...base,
          xp,
          level,
          chestsAvailable: chests,
          claimedTrophyGrades: {
            ...(base.claimedTrophyGrades ?? {}),
            [trophyId]: target.grade
          }
        },
        gainedXp,
        label: `领取「${target.name}」成就封赏`
      };
    });
  };

  const handleClaimBond = (bondId: string) => {
    commitMilestoneXp((base) => {
      const stats = base.everStats ?? createEmptyEverStats();
      const bond = HIDDEN_BONDS.find((b) => b.id === bondId);
      const claimedSet = new Set(base.claimedBonds ?? []);
      if (!bond || claimedSet.has(bondId)) return null;
      if (!bond.members.every((m) => (stats.famousStageMask[m] ?? 0) > 0)) return null;

      const delta = Math.max(12, Math.round(xpForLevel(base.level) * BOND_XP_RATIO));
      const { xp, level, chests } = addXpToProgress(
        base.xp,
        base.level,
        base.chestsAvailable,
        delta
      );
      return {
        nextClaimState: {
          ...base,
          xp,
          level,
          chestsAvailable: chests,
          claimedBonds: [...claimedSet, bondId]
        },
        gainedXp: delta,
        label: `点亮「${bond.title}」佳话封赏`
      };
    });
  };

  const handleClaimFullBio = (famousId: string) => {
    commitMilestoneXp((base) => {
      const stats = base.everStats ?? createEmptyEverStats();
      const mask = stats.famousStageMask[famousId] ?? 0;
      const claimedSet = new Set(base.claimedFullBios ?? []);
      if ((mask & 7) !== 7 || claimedSet.has(famousId)) return null;

      const delta = Math.max(12, Math.round(xpForLevel(base.level) * FULL_BIO_XP_RATIO));
      const { xp, level, chests } = addXpToProgress(
        base.xp,
        base.level,
        base.chestsAvailable,
        delta
      );
      return {
        nextClaimState: {
          ...base,
          xp,
          level,
          chestsAvailable: chests,
          claimedFullBios: [...claimedSet, famousId]
        },
        gainedXp: delta,
        label: '集齐名人三阶全传封赏'
      };
    });
  };

  const handleClaimAllMilestones = () => {
    commitMilestoneXp((base) => {
      const stats = base.everStats ?? createEmptyEverStats();
      const nextClaimedTrophies: Record<string, number> = { ...(base.claimedTrophyGrades ?? {}) };
      const claimedBondSet = new Set(base.claimedBonds ?? []);
      const claimedBioSet = new Set(base.claimedFullBios ?? []);
      const touchedTrophies = new Set<string>();

      let { xp, level, chestsAvailable: chests } = base;
      let gainedXp = 0;
      let count = 0;

      for (const b of HIDDEN_BONDS) {
        if (!claimedBondSet.has(b.id) && b.members.every((m) => (stats.famousStageMask[m] ?? 0) > 0)) {
          const delta = Math.max(12, Math.round(xpForLevel(level) * BOND_XP_RATIO));
          gainedXp += delta;
          ({ xp, level, chests } = addXpToProgress(xp, level, chests, delta));
          claimedBondSet.add(b.id);
          count += 1;
        }
      }

      for (const [fid, mask] of Object.entries(stats.famousStageMask)) {
        if (((mask ?? 0) & 7) === 7 && !claimedBioSet.has(fid)) {
          const delta = Math.max(12, Math.round(xpForLevel(level) * FULL_BIO_XP_RATIO));
          gainedXp += delta;
          ({ xp, level, chests } = addXpToProgress(xp, level, chests, delta));
          claimedBioSet.add(fid);
          count += 1;
        }
      }

      // 多轮收敛：连升跨过「步步高升」新等级门槛时，同一次点击内自动一并领完
      for (let pass = 0; pass < 6; pass++) {
        const snapshotForEval: SaveState = {
          ...base,
          xp,
          level,
          chestsAvailable: chests
        };
        const trophies = evaluateTrophiesFromStats(snapshotForEval, stats);
        let claimedInPass = 0;
        for (const t of trophies) {
          const prevG = nextClaimedTrophies[t.id] ?? 0;
          if (t.grade > prevG) {
            for (let g = prevG + 1; g <= t.grade; g++) {
              const ratio = TROPHY_GRADE_XP_RATIOS[g as TrophyGrade] ?? 0.3;
              const delta = Math.max(6, Math.round(xpForLevel(level) * ratio));
              gainedXp += delta;
              ({ xp, level, chests } = addXpToProgress(xp, level, chests, delta));
            }
            nextClaimedTrophies[t.id] = t.grade;
            if (!touchedTrophies.has(t.id)) {
              touchedTrophies.add(t.id);
              count += 1;
            }
            claimedInPass += 1;
          }
        }
        if (claimedInPass === 0) break;
      }

      if (count <= 0 || gainedXp <= 0) return null;
      return {
        nextClaimState: {
          ...base,
          xp,
          level,
          chestsAvailable: chests,
          claimedTrophyGrades: nextClaimedTrophies,
          claimedBonds: [...claimedBondSet],
          claimedFullBios: [...claimedBioSet]
        },
        gainedXp,
        label: `一键领取 ${count} 份青史阅历`
      };
    });
  };

  const handleOpenChest = () => {
    const cur = saveRef.current;
    const total = cur.chestsAvailable;
    if (total <= 0) return;
    soundEngine.playLevelUp();

    const isFirstChest = !cur.firstChestOpened;
    const rewardMap = new Map<PackId, number>();
    for (let i = 0; i < total; i++) {
      const reward = isFirstChest && i === 0
        ? { packId: 'famous' as PackId, count: 1 }
        : rollChestReward(Math.random);
      rewardMap.set(reward.packId, (rewardMap.get(reward.packId) || 0) + reward.count);
    }

    const packOrder: PackId[] = ['gold', 'famous', 'namesake', 'prehistoric', 'rare', 'standard'];
    const rewards = packOrder
      .filter((id) => (rewardMap.get(id) || 0) > 0)
      .map((id) => ({ packId: id, count: rewardMap.get(id)! }));

    const gotFamous = (rewardMap.get('famous') || 0) > 0;
    const isFirstFamousPack = gotFamous && !cur.firstFamousPackNotified;

    const nextInv = { ...cur.packInventory };
    for (const item of rewards) {
      nextInv[item.packId] = (nextInv[item.packId] || 0) + item.count;
    }
    const nextState: SaveState = {
      ...cur,
      chestsAvailable: 0,
      packInventory: nextInv,
      firstChestOpened: true,
      firstFamousPackNotified: cur.firstFamousPackNotified || gotFamous
    };
    saveRef.current = nextState;
    setSave(nextState);
    setLastChestReward({ totalChests: total, rewards, firstFamousPack: isFirstFamousPack });
  };

  const handleClaimOffer = (idx: number) => {
    const cur = saveRef.current;
    const offer = cur.marketOffers[idx];
    if (!offer || offer.claimed) return;
    const reqLevel = Math.max(MARKET_UNLOCK_LEVEL, marketUnlockLevelFor(offer.packId));
    if (cur.level < reqLevel) {
      showToast(`升到 ${reqLevel} 级后即可领取`);
      return;
    }
    soundEngine.playClick();
    const packName = PACK_MAP[offer.packId]?.name ?? '卡包';
    const isFirstFamousFromMarket = offer.packId === 'famous' && !cur.firstFamousPackNotified;
    const nextOffers = cur.marketOffers.map((o, i) => (i === idx ? { ...o, claimed: true } : o));
    const nextState: SaveState = {
      ...cur,
      marketOffers: nextOffers,
      firstFamousPackNotified: cur.firstFamousPackNotified || offer.packId === 'famous',
      packInventory: {
        ...cur.packInventory,
        [offer.packId]: (cur.packInventory[offer.packId] || 0) + offer.count
      }
    };
    saveRef.current = nextState;
    setSave(nextState);
    if (isFirstFamousFromMarket) {
      showToast('首次获得「名人包」！必出历史名人，回主页点左右箭头即可切换');
    } else {
      showToast(`获得：${packName} × ${offer.count}`);
    }
  };

  const handleClaimAllOffers = () => {
    const cur = saveRef.current;
    if (cur.level < MARKET_UNLOCK_LEVEL) return;
    const claimable = cur.marketOffers.filter(
      (o) => !o.claimed && cur.level >= Math.max(MARKET_UNLOCK_LEVEL, marketUnlockLevelFor(o.packId))
    );
    if (claimable.length === 0) return;

    soundEngine.playLevelUp();
    const gotFamous = claimable.some((o) => o.packId === 'famous');
    const isFirstFamousFromMarket = gotFamous && !cur.firstFamousPackNotified;
    const summaryText = claimable
      .map((o) => `${PACK_MAP[o.packId]?.name ?? '卡包'} ×${o.count}`)
      .join('、');

    const nextInv = { ...cur.packInventory };
    const nextOffers = cur.marketOffers.map((o) => {
      const req = Math.max(MARKET_UNLOCK_LEVEL, marketUnlockLevelFor(o.packId));
      if (!o.claimed && cur.level >= req) {
        nextInv[o.packId] = (nextInv[o.packId] || 0) + o.count;
        return { ...o, claimed: true };
      }
      return o;
    });
    const nextState: SaveState = {
      ...cur,
      marketOffers: nextOffers,
      firstFamousPackNotified: cur.firstFamousPackNotified || gotFamous,
      packInventory: nextInv
    };
    saveRef.current = nextState;
    setSave(nextState);

    if (isFirstFamousFromMarket) {
      showToast('已一键领完集市卡包！首次获得「名人包」，回主页可切换拆包');
    } else {
      showToast(`已一键领完：${summaryText}`);
    }
  };

  const currentPackQty =
    save.selectedPack === 'standard' ? 999 : save.packInventory[save.selectedPack] || 0;
  useEffect(() => {
    if (save.selectedPack !== 'standard' && currentPackQty < pullCount) {
      setPullCount(1);
    }
  }, [save.selectedPack, currentPackQty, pullCount]);
  const isResultPage = tab === 'home' && Boolean(revealedCard || multiRevealed);
  const unclaimedMarketCount =
    save.level < MARKET_UNLOCK_LEVEL
      ? 0
      : save.marketOffers.filter(
          (o) => !o.claimed && save.level >= marketUnlockLevelFor(o.packId)
        ).length;
  const unclaimedMilestoneCount = useMemo(() => countUnclaimedMilestones(save).total, [save]);

  const flushPendingLevelUp = () => {
    if (pendingLevelUp) {
      setLevelUpModal(pendingLevelUp);
      setPendingLevelUp(null);
    }
  };

  const handleBackToStage = () => {
    stopCeremony();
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
    stopCeremony();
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

  const openNameDialog = () => {
    setNameDialog({ name: namesakeName ?? '', gender: namesakeGender });
  };

  const confirmNameDialog = () => {
    if (!nameDialog) return;
    const name = nameDialog.name.trim().slice(0, 20);
    if (!name || isBlockedNamesake(name)) return;
    soundEngine.playClick();
    // 换了名字或性别，之前预抽的同名卡作废
    if (name !== namesakeName || nameDialog.gender !== namesakeGender) {
      delete pendingRef.current.namesake;
      if (pendingMultiRef.current?.packId === 'namesake') pendingMultiRef.current = null;
    }
    setNamesakeName(name);
    setNamesakeGender(nameDialog.gender);
    saveNamesakePref({ name, gender: nameDialog.gender });
    setNameDialog(null);
  };

  return (
    <>
      <InkCanvas theme={PACK_MAP[save.selectedPack]?.theme} isDark={resolvedTheme === 'dark'} />
      <Ceremony
        event={ceremony}
        reduceFlashAndShake={Boolean(save.reduceFlashAndShake)}
        onSkip={handleSkipCeremony}
        onComplete={handleCompleteCeremony}
      />

      {toastText && (
        <div className="trophy-toast" role="status">
          <span>{toastText}</span>
        </div>
      )}

      <div className={`app-shell ${isResultPage ? 'result-only' : ''}`}>
        {!isResultPage && (
          <header className="top-quiet-meta" aria-label="顶部工具栏">
            <div className="top-quiet-actions">
              <button
                type="button"
                className="quiet-pill-btn"
                onClick={handleToggleMute}
                aria-label={save.muted ? '开启音效' : '静音'}
              >
                {save.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
              </button>
              <button
                type="button"
                className={`quiet-pill-btn ${resolvedTheme === 'dark' ? 'active' : ''}`}
                onClick={handleToggleTheme}
                aria-label={resolvedTheme === 'dark' ? '切换浅色模式' : '切换黑夜模式'}
                title={resolvedTheme === 'dark' ? '切换浅色模式' : '切换黑夜模式'}
              >
                {resolvedTheme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
              </button>
              <button
                type="button"
                className={`quiet-pill-btn ${save.gachaSfxMuted || save.reduceFlashAndShake ? 'active' : ''}`}
                onClick={() => {
                  soundEngine.playClick();
                  setPrefsOpen(true);
                }}
                aria-label="演出与音效设置"
                title="演出与音效设置"
              >
                <SlidersHorizontal size={13} />
              </button>
              {tab === 'home' && <GameGuide level={save.level} />}
            </div>
            <span className="quiet-draw-count">
              已开启 <strong>{save.draws}</strong> 包
            </span>
          </header>
        )}

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {tab === 'home' && !revealedCard && !multiRevealed && (
            <PackStage
              selectedPack={save.selectedPack}
              inventory={save.packInventory}
              pullCount={pullCount}
              autoOpen={autoOpen}
              levelBar={
                <LevelBar
                  level={save.level}
                  xp={save.xp}
                  luckGauge={save.luckGauge ?? 0}
                  chestsAvailable={save.chestsAvailable}
                  selectedPack={save.selectedPack}
                  lastChestReward={lastChestReward}
                  onOpenChest={handleOpenChest}
                  onClearChestReward={() => setLastChestReward(null)}
                  onUseFamousPack={() => {
                    soundEngine.playClick();
                    setLastChestReward(null);
                    setAutoOpen(null);
                    setPullCount(1);
                    setSave((prev) => ({ ...prev, selectedPack: 'famous' }));
                  }}
                />
              }
              onSelectPack={(id) => {
                soundEngine.playClick();
                setAutoOpen(null);
                setSave((prev) => ({ ...prev, selectedPack: id }));
              }}
              onChangePullCount={setPullCount}
              onNotify={showToast}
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
              namesakeName={namesakeName}
              onRequestName={openNameDialog}
            />
          )}

          {tab === 'home' && revealedCard && (
            <section className="result-stage">
              <PersonCardView
                key={`${revealedCard.id}:${revealSeq}`}
                card={revealedCard}
                animateReveal
                presentAt={REVEAL_PRESENT[revealedCard.rarity]}
                skipReveal={ceremonySkipped}
                foil={revealedCard.rarity === 'UR'}
                homeRegion={save.homeRegion ?? null}
                famousStagesUnlocked={
                  revealedCard.famousId ? famousStageCounts[revealedCard.famousId] : undefined
                }
              />

              <XpPulseBanner pulse={lastPulse} />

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
              pulseSummary={lastPulse}
              revealLocked={revealLocked}
              ceremonySkipped={ceremonySkipped}
              onRevealCard={(card, simplified, isFoil) =>
                startCeremony(card.rarity, { card, simplified, isFoil })
              }
              onStopCeremony={stopCeremony}
              onToggleFavorite={handleToggleFavorite}
              onPullAgain={(count) => handleContinuePack(count, multiRevealed.packId)}
              onBackToStage={handleBackToStage}
            />
          )}

          {tab === 'binder' && (
            <BinderView
              inspectCard={binderInspectCard}
              onInspectCardChange={setBinderInspectCard}
              keys={save.keys}
              cardMeta={save.cardMeta}
              indexVersion={activeCardIndex.version + famousVersion}
              favorites={save.favorites}
              homeRegion={save.homeRegion ?? null}
              famousStageCounts={famousStageCounts}
              onSelectHomeRegion={handleSelectHomeRegion}
              onToggleFavorite={handleToggleFavorite}
              onFuseRarity={handleFuseRarity}
              onFuseFamousStage={handleFuseFamousStage}
              onFuseFamousBatch={handleFuseFamousBatch}
            />
          )}

          {tab === 'trophy' && (
            <TrophyView
              save={save}
              onClaimTrophy={handleClaimTrophy}
              onClaimBond={handleClaimBond}
              onClaimFullBio={handleClaimFullBio}
              onClaimAllMilestones={handleClaimAllMilestones}
            />
          )}

          {tab === 'market' && (
            <MarketView
              level={save.level}
              expiresAt={save.marketExpiresAt}
              offers={save.marketOffers}
              onClaimOffer={handleClaimOffer}
              onClaimAllOffers={handleClaimAllOffers}
            />
          )}
        </main>
      </div>

      {!isResultPage && !binderInspectCard && (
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
              <span className="dock-icon-wrap">
                <Trophy size={18} />
                {unclaimedMilestoneCount > 0 && (
                  <span className="dock-badge">{unclaimedMilestoneCount}</span>
                )}
              </span>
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
        </div>
      )}

      {nameDialog && (
        <div className="modal-backdrop" onClick={() => setNameDialog(null)}>
          <form
            className="modal-panel namesake-dialog"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              confirmNameDialog();
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>同名包</h3>
              <button type="button" onClick={() => setNameDialog(null)} aria-label="关闭">
                <X size={18} />
              </button>
            </div>
            <p className="namesake-lead">写下一个名字，去五千年里找一个同名同姓的人</p>
            <input
              autoFocus
              maxLength={20}
              autoComplete="off"
              placeholder="输入名字（如你的真名或昵称）"
              value={nameDialog.name}
              onChange={(e) => setNameDialog({ ...nameDialog, name: e.target.value })}
            />
            <div className="namesake-gender" role="group" aria-label="性别">
              {([[null, '不限'], ['男', '男'], ['女', '女']] as const).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  className={nameDialog.gender === value ? 'active' : ''}
                  aria-pressed={nameDialog.gender === value}
                  onClick={() => setNameDialog({ ...nameDialog, gender: value })}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={!nameDialog.name.trim()}>
              寻人
            </button>
          </form>
        </div>
      )}

      {levelUpModal && (
        <LevelUpModal
          fromLevel={levelUpModal.fromLevel}
          toLevel={levelUpModal.toLevel}
          onClose={() => setLevelUpModal(null)}
        />
      )}

      {fuseResult && (() => {
        const closeFuseResult = () => {
          stopCeremony();
          soundEngine.playClick();
          setFuseInspectCard(null);
          setFuseResult(null);
          flushPendingLevelUp();
        };
        const favSet = new Set(save.favorites);
        const singleCard = fuseResult.cards.length === 1 ? fuseResult.cards[0] : null;
        const activeDetailCard = fuseInspectCard ?? singleCard;

        return (
          <div className="modal-backdrop fuse-result-backdrop" onClick={closeFuseResult}>
            {activeDetailCard ? (
              <div
                className="fuse-result-detail"
                onClick={(e) => e.stopPropagation()}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div className="fg-row" style={{ display: 'flex', gap: 8, ['--g' as string]: '8px' }}>
                    <button
                      type="button"
                      className="icon-pill"
                      onClick={() => handleToggleFavorite(activeDetailCard.id)}
                      style={favSet.has(activeDetailCard.id) ? { borderColor: '#d6463a', color: '#d6463a' } : undefined}
                    >
                      <Heart size={13} fill={favSet.has(activeDetailCard.id) ? 'currentColor' : 'none'} />
                      {favSet.has(activeDetailCard.id) ? '已收藏' : '收藏'}
                    </button>
                  </div>
                  <button
                    type="button"
                    className="icon-pill"
                    onClick={() => (fuseInspectCard ? setFuseInspectCard(null) : closeFuseResult())}
                    aria-label="关闭"
                  >
                    <X size={15} />
                  </button>
                </div>
                <PersonCardView
                  key={`${activeDetailCard.id}:${revealSeq}`}
                  card={activeDetailCard}
                  animateReveal={!fuseInspectCard}
                  presentAt={fuseInspectCard ? 0 : REVEAL_PRESENT[activeDetailCard.rarity]}
                  skipReveal={ceremonySkipped}
                  foil={activeDetailCard.rarity === 'UR'}
                  homeRegion={save.homeRegion ?? null}
                  famousStagesUnlocked={
                    activeDetailCard.famousId ? famousStageCounts[activeDetailCard.famousId] : undefined
                  }
                />
                {!fuseInspectCard && <XpPulseBanner pulse={lastPulse} />}
                <div className="fg-row" style={{ display: 'flex', gap: 10, marginTop: 12, ['--g' as string]: '10px' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ width: '100%' }}
                    onClick={() => (fuseInspectCard ? setFuseInspectCard(null) : closeFuseResult())}
                  >
                    {fuseInspectCard ? '返回批量结果' : '继续融合'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="modal-panel fuse-result-modal" onClick={(e) => e.stopPropagation()}>
                <div className="fg-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 10, ['--g' as string]: '10px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 18 }}>
                      {fuseResult.title}
                    </h3>
                    {fuseResult.subtitle && (
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--ink-sub)' }}>
                        {fuseResult.subtitle}
                      </p>
                    )}
                  </div>
                  <button type="button" onClick={closeFuseResult} aria-label="关闭">
                    <X size={18} />
                  </button>
                </div>

                <XpPulseBanner pulse={lastPulse} />

                <div className="multi-grid five fuse-result-grid">
                  {fuseResult.cards.map((card, idx) => {
                    const cleanName = card.name.replace(/（[^）]*）/g, '').trim();
                    const isFav = favSet.has(card.id);
                    const isHometown = Boolean(save.homeRegion && card.regionId === save.homeRegion);

                    return (
                      <div
                        key={`${card.id}:${idx}`}
                        role="button"
                        tabIndex={0}
                        className={`multi-card rarity-${card.rarity} ${card.isFoil ? 'is-foil' : ''}`}
                        style={{ animationDelay: `${Math.min(idx, 10) * 35}ms` }}
                        onClick={() => setFuseInspectCard(card)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setFuseInspectCard(card);
                          }
                        }}
                      >
                        <div className="multi-card-thumb">
                          <PixelPortrait card={card} animated={false} compact />
                          {card.isFoil && (
                            <span className="foil-mini-badge bottom-right" title="异彩闪卡">
                              <Sparkles size={10} /> 闪
                            </span>
                          )}
                          {isHometown && <span className="hometown-mini-badge">老乡</span>}
                        </div>
                        <div className="multi-card-info">
                          <div className="multi-card-name">
                            <span>{cleanName}</span>
                            <button
                              type="button"
                              className={`binder-fav-btn ${isFav ? 'active' : ''}`}
                              aria-label={isFav ? '取消收藏' : '收藏'}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleFavorite(card.id);
                              }}
                            >
                              <Heart size={12} fill={isFav ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                          <div className="multi-card-meta">
                            {card.eraLabel} · {card.ageText}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: '100%', marginTop: 14 }}
                  onClick={closeFuseResult}
                >
                  继续融合
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {prefsOpen && (
        <div className="modal-backdrop" onClick={() => setPrefsOpen(false)}>
          <div
            className="modal-panel prefs-panel"
            role="dialog"
            aria-modal="true"
            aria-label="抽卡演出与音效设置"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 18 }}>演出与音效设置</h3>
              <button type="button" onClick={() => setPrefsOpen(false)} aria-label="关闭设置">
                <X size={18} />
              </button>
            </div>

            <div className="prefs-list">
              <div className="prefs-item">
                <div className="prefs-item-text">
                  <strong>外观主题</strong>
                  <span>默认跟随系统深色模式，夜晚抽卡更护眼</span>
                </div>
                <div className="prefs-seg" role="radiogroup" aria-label="外观主题">
                  {([
                    { value: 'system', label: '自动' },
                    { value: 'light', label: '浅色' },
                    { value: 'dark', label: '黑夜' }
                  ] as const).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={themePref === opt.value}
                      className={`prefs-seg-btn ${themePref === opt.value ? 'active' : ''}`}
                      onClick={() => handleSelectThemePref(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="prefs-item">
                <div className="prefs-item-text">
                  <strong>全部音效</strong>
                  <span>总开关，控制游戏内全部声音</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!save.muted}
                  className={`prefs-toggle ${!save.muted ? 'on' : ''}`}
                  onClick={handleToggleMute}
                >
                  {save.muted ? '已关' : '已开'}
                </button>
              </div>

              <div className={`prefs-item ${save.muted ? 'muted-sub' : ''}`}>
                <div className="prefs-item-text">
                  <strong>抽卡演出音效</strong>
                  <span>
                    {save.muted
                      ? '当前受「全部音效」静音影响，开启总开关后生效'
                      : '可单独关闭开包与高级卡登场音效，保留界面音效'}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!save.gachaSfxMuted && !save.muted}
                  disabled={save.muted}
                  className={`prefs-toggle ${!save.gachaSfxMuted && !save.muted ? 'on' : ''}`}
                  onClick={handleToggleGachaSfxMuted}
                >
                  {save.muted ? '静音中' : save.gachaSfxMuted ? '已关' : '已开'}
                </button>
              </div>

              <div className="prefs-item">
                <div className="prefs-item-text">
                  <strong>减弱闪光和震屏</strong>
                  <span>降低高级卡爆发时的全屏亮度，关闭震屏与剧烈动态</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(save.reduceFlashAndShake)}
                  className={`prefs-toggle ${save.reduceFlashAndShake ? 'on' : ''}`}
                  onClick={handleToggleReduceFlashAndShake}
                >
                  {save.reduceFlashAndShake ? '已开' : '已关'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
}

export default App;
