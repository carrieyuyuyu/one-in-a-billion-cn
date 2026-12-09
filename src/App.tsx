import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Heart,
  Home,
  SlidersHorizontal,
  Sparkles,
  Store,
  Trophy,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { BinderView } from './components/BinderView';
import { GameGuide } from './components/GameGuide';
import { Ceremony, CeremonyEvent, REVEAL_PRESENT, getCeremonyTiming } from './components/Ceremony';
import { InkCanvas } from './components/InkCanvas';
import { ChestRewardSummary, LevelBar } from './components/LevelBar';
import { LevelUpModal } from './components/LevelUpModal';
import { MarketView } from './components/MarketView';
import { MultiPullView } from './components/MultiPullView';
import { PackStage } from './components/PackStage';
import { PersonCardView } from './components/PersonCardView';
import { PixelPortrait } from './components/PixelPortrait';
import { TrophyView } from './components/TrophyView';
import { MARKET_UNLOCK_LEVEL, PACK_MAP, marketUnlockLevelFor } from './data/packs';
import { GRADE_LABELS, countFamousStages, evaluateTrophies } from './data/trophies';
import { soundEngine } from './engine/audio';
import {
  RARITY_META,
  drawCard,
  drawCardOfTier,
  drawNamesakeCard,
  fuseFamousToStage,
  fuseToRarity,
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
    const card = restoreCollectedCard(key, cardMeta[key]);
    if (card) out.push(card);
  }
  return out;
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
  const [lastChestReward, setLastChestReward] = useState<ChestRewardSummary | null>(null);
  const [fuseResult, setFuseResult] = useState<{ cards: PersonCard[]; title: string; subtitle?: string } | null>(null);
  const [fuseInspectCard, setFuseInspectCard] = useState<PersonCard | null>(null);
  const [pendingLevelUp, setPendingLevelUp] = useState<{ fromLevel: number; toLevel: number } | null>(null);
  const [levelUpModal, setLevelUpModal] = useState<{ fromLevel: number; toLevel: number } | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [ceremony, setCeremony] = useState<CeremonyEvent | null>(null);
  const [revealSeq, setRevealSeq] = useState(0);
  const [ceremonySkipped, setCeremonySkipped] = useState(false);
  const [revealLocked, setRevealLocked] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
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
    const owned = new Set(save.keys);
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
    const owned = new Set(save.keys);
    const drawn: PersonCard[] = [];
    for (let i = 0; i < count; i++) {
      const card = drawOne(packId, owned);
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
    const personNames = { ...prev.personNames };
    const addedKeys: string[] = [];

    for (const { card, meta } of items) {
      xp += RARITY_META[card.rarity].xp;
      while (xp >= xpForLevel(level)) {
        xp -= xpForLevel(level);
        level += 1;
        chests += 1;
      }
      addedKeys.push(card.id);
      nextMeta[card.id] = collectedCardMetaOf(card, meta);
      // 同名卡只改卡面，人物原名由快照保存，不写进人名记忆
      if (!card.namesake) {
        personNames[String(card.personId)] ??= { name: card.name, kind: card.nameKind ?? 'formal', version: card.nameVersion ?? 2 };
      }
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
      cardMeta: nextMeta,
      personNames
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
    startCeremony(card.rarity, { card, origin, isFoil: card.isFoil });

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

  /** 低阶卡 5 合 1 升阶熔炼（最高合成 SR），支持批量融合并停留在融卡升阶页 */
  const handleFuseRarity = (fromRarity: 'N' | 'R', count = 1) => {
    const favSet = new Set(save.favorites);
    const pool = cards.filter((c) => !favSet.has(c.id) && c.rarity === fromRarity);
    const maxCount = Math.floor(pool.length / 5);
    const actualCount = Math.min(Math.max(1, Math.floor(count)), maxCount);
    if (actualCount < 1 || pool.length < 5) {
      showToast(`可用非收藏 ${fromRarity} 卡不足 5 张`);
      return;
    }

    const materials = pool.slice(0, actualCount * 5);
    const targetRarity: Rarity = fromRarity === 'N' ? 'R' : 'SR';
    const consumedIds = new Set(materials.map((m) => m.id));
    const owned = new Set(save.keys);
    const results: PersonCard[] = [];
    for (let i = 0; i < actualCount; i++) {
      const card = fuseToRarity(targetRarity, owned);
      owned.add(card.id);
      results.push(card);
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
      fusions: (save.fusions ?? 0) + actualCount
    };
    const next = applyTrophyCheck(
      withCards(
        trimmedState,
        results.map((card, idx) => ({
          card,
          meta: { packId: card.packId ?? 'rare', drawnAt: now + idx }
        }))
      )
    );
    if (next.level > save.level) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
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
    showToast(
      actualCount > 1
        ? `批量融卡成功：${actualCount * 5} 张 ${fromRarity} 融合出 ${actualCount} 张 ${targetRarity} 卡`
        : `融卡成功：5 张 ${fromRarity} 融合出 ${results[0].rarity}「${results[0].name}」`
    );
  };

  /** 历史名人年龄升阶融合（消耗该幼年/青年卡 + 4 张非收藏 N/R 燃料卡），完成后停留在融卡升阶页 */
  const handleFuseFamousStage = (famousId: string, sourceCardId: string, targetStage: 1 | 2) => {
    const favSet = new Set(save.favorites);
    const fuels = cards
      .filter((c) => c.id !== sourceCardId && !favSet.has(c.id) && (c.rarity === 'N' || c.rarity === 'R'))
      .sort((a, b) => Number(Boolean(a.isFamous)) - Number(Boolean(b.isFamous)))
      .slice(0, 4);
    if (fuels.length < 4) {
      showToast('未收藏的 N/R 卡还不够 4 张');
      return;
    }
    const result = fuseFamousToStage(famousId, targetStage, new Set(save.keys));
    if (!result) {
      showToast('融合失败，请稍后重试');
      return;
    }

    const consumedIds = new Set([sourceCardId, ...fuels.map((f) => f.id)]);
    soundEngine.playFuse();
    startCeremony(result.rarity, { card: result, isFoil: result.isFoil });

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
    setFuseInspectCard(null);
    setFuseResult({
      cards: [result],
      title: `年龄升阶成功 · ${result.name.replace(/（[^）]*）/g, '').trim()}`,
      subtitle:
        stageTotal >= 3
          ? '已集齐三阶段，解锁完整传记'
          : `进阶为 ${result.rarity}（${result.ageText}）`
    });
    showToast(
      stageTotal >= 3
        ? `年龄升阶成功！已集齐「${result.name}」三阶段，解锁完整传记`
        : `年龄升阶成功：「${result.name}」进阶为 ${result.rarity}（${result.ageText}）`
    );
  };

  /** 历史名人年龄批量升阶融合 */
  const handleFuseFamousBatch = () => {
    const favSet = new Set(save.favorites);
    const candidateMap = new Map<string, { card: PersonCard; targetStage: 1 | 2 }>();
    for (const c of cards) {
      if (!c.isFamous || !c.famousId || c.famousStage === undefined || c.famousStage >= 2) continue;
      if (favSet.has(c.id)) continue;
      const targetStage = (c.famousStage + 1) as 1 | 2;
      const existing = candidateMap.get(c.famousId);
      if (!existing || c.famousStage > (existing.card.famousStage ?? 0)) {
        candidateMap.set(c.famousId, { card: c, targetStage });
      }
    }
    const candidates = [...candidateMap.values()];
    const candidateIds = new Set(candidates.map((x) => x.card.id));

    const fuelPool = cards
      .filter((c) => !favSet.has(c.id) && (c.rarity === 'N' || c.rarity === 'R'))
      .sort((a, b) => {
        const aCand = candidateIds.has(a.id) ? 1 : 0;
        const bCand = candidateIds.has(b.id) ? 1 : 0;
        if (aCand !== bCand) return aCand - bCand;
        return Number(Boolean(a.isFamous)) - Number(Boolean(b.isFamous));
      });

    const usedIds = new Set<string>();
    const owned = new Set(save.keys);
    const results: PersonCard[] = [];

    for (const { card, targetStage } of candidates) {
      if (usedIds.has(card.id)) continue;
      const chosenFuels: PersonCard[] = [];
      for (const fuel of fuelPool) {
        if (fuel.id === card.id || usedIds.has(fuel.id)) continue;
        chosenFuels.push(fuel);
        if (chosenFuels.length === 4) break;
      }
      if (chosenFuels.length < 4) break;

      const res = fuseFamousToStage(card.famousId!, targetStage, owned);
      if (!res) continue;

      usedIds.add(card.id);
      for (const f of chosenFuels) usedIds.add(f.id);
      owned.add(res.id);
      results.push(res);
    }

    if (results.length === 0) {
      showToast('暂无可批量进阶的历史名人卡，或未收藏的 N/R 卡不够');
      return;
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
      fusions: (save.fusions ?? 0) + results.length
    };
    const next = applyTrophyCheck(
      withCards(
        trimmedState,
        results.map((card, idx) => ({
          card,
          meta: { packId: 'famous', drawnAt: now + idx }
        }))
      )
    );
    if (next.level > save.level) {
      soundEngine.playLevelUp();
      setPendingLevelUp({ fromLevel: save.level, toLevel: next.level });
    }
    setSave(next);
    setFuseInspectCard(null);
    setFuseResult({
      cards: results,
      title: `批量升阶成功 · 共进阶 ${results.length} 位历史名人`,
      subtitle: `消耗 ${results.length} 张名人卡与 ${results.length * 4} 张 N/R 卡 · 点卡片看详情`
    });
    showToast(`批量升阶成功：共进阶 ${results.length} 位历史名人`);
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
      return { ...prev, favorites };
    });
  };

  const handleOpenChest = () => {
    const total = save.chestsAvailable;
    if (total <= 0) return;
    soundEngine.playLevelUp();

    const rewardMap = new Map<PackId, number>();
    for (let i = 0; i < total; i++) {
      const reward = rollChestReward(Math.random);
      rewardMap.set(reward.packId, (rewardMap.get(reward.packId) || 0) + reward.count);
    }

    const packOrder: PackId[] = ['gold', 'famous', 'namesake', 'prehistoric', 'rare', 'standard'];
    const rewards = packOrder
      .filter((id) => (rewardMap.get(id) || 0) > 0)
      .map((id) => ({ packId: id, count: rewardMap.get(id)! }));

    setSave((prev) => {
      const nextInv = { ...prev.packInventory };
      for (const item of rewards) {
        nextInv[item.packId] = (nextInv[item.packId] || 0) + item.count;
      }
      return {
        ...prev,
        chestsAvailable: 0,
        packInventory: nextInv
      };
    });
    setLastChestReward({ totalChests: total, rewards });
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
      <InkCanvas theme={PACK_MAP[save.selectedPack]?.theme} />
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
              cards={cards}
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
