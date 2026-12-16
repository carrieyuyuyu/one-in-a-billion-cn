import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PACKS, PACK_MAP } from '../data/packs';
import { soundEngine } from '../engine/audio';
import { PackId, Rarity } from '../types/game';
import { MouthLight } from './MouthLight';
import { Pack3DCanvas } from './Pack3DCanvas';
import { PackThumb } from './PackThumb';

interface PackStageProps {
  selectedPack: PackId;
  inventory: Record<PackId, number>;
  pullCount: 1 | 5 | 10;
  levelBar?: React.ReactNode;
  /** 连续开包/再来多连时，自动立即播放 3D 撕包动画并开包，无需用户再次点击 */
  autoOpen?: { count: number; id: number } | null;
  onSelectPack: (id: PackId) => void;
  onChangePullCount: (count: 1 | 5 | 10) => void;
  onNotify?: (msg: string) => void;
  /** 撕开完成；origin 为卡包中心（屏幕坐标），供揭晓仪式从这里炸开 */
  onOpenPack: (origin: { x: number; y: number }) => void;
  /** 批量开包撕开完成 */
  onOpenMultiPack: (count: number, origin?: { x: number; y: number }) => void;
  /** 开始撕的一刻预先抽好单包或多包的卡（松手回弹也不会重抽），返回其中最高稀有度以驱动撕口透光 */
  onTearStart: (count?: number) => Rarity | null;
  /** 同名之缘包：本包要找的名字（还没输入时为 null） */
  namesakeName?: string | null;
  /** 同名之缘包还没输入名字时，点包/撕包改为弹出输入框 */
  onRequestName?: () => void;
}

export const PackStage: React.FC<PackStageProps> = ({
  selectedPack,
  inventory,
  pullCount,
  levelBar,
  autoOpen = null,
  onSelectPack,
  onChangePullCount,
  onNotify,
  onOpenPack,
  onOpenMultiPack,
  onTearStart,
  namesakeName = null,
  onRequestName
}) => {
  const pack = PACK_MAP[selectedPack] ?? PACK_MAP.standard;
  const qty = selectedPack === 'standard' ? 999 : inventory[selectedPack] || 0;
  const needsName = selectedPack === 'namesake' && !namesakeName;

  const [tear, setTear] = useState(0);
  const [fly, setFly] = useState(0);
  const [alpha, setAlpha] = useState(1);
  const [rot, setRot] = useState({ x: 0.04, y: -0.06 });
  const [gripped, setGripped] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [glowTier, setGlowTier] = useState<Rarity | null>(null);
  const [burstAt, setBurstAt] = useState(0);
  const packRef = useRef<HTMLDivElement | null>(null);
  const tearRef = useRef(0);
  const openingRef = useRef(false);
  const updateTear = (value: number) => {
    tearRef.current = value;
    setTear(value);
  };

  const startTear = (count = 1): Rarity | null => {
    const tier = onTearStart(count);
    setGlowTier(tier);
    return tier;
  };

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    width: number;
    moved: boolean;
    startTear: number;
    tearStarted: boolean;
    lastTear: number;
  } | null>(null);
  const animRef = useRef<number>(0);
  const lastAutoIdRef = useRef<number>(0);

  useEffect(() => {
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  const runFinishAnimation = (from: number, count = 1) => {
    if (openingRef.current) return;
    if (selectedPack !== 'standard' && qty < count) {
      onNotify?.(`卡包还不够，当前只剩 ${qty} 包`);
      return;
    }
    if (needsName) {
      onRequestName?.();
      return;
    }

    // A rebound and a finish must never write to the same progress together.
    cancelAnimationFrame(animRef.current);
    dragRef.current = null;
    openingRef.current = true;
    setIsOpening(true);
    setHasInteracted(true);
    const tier = startTear(count);
    if (count > 1) soundEngine.playMultiOpen(count, tier ?? undefined);
    else soundEngine.playTear(tier ?? undefined);

    const t0 = performance.now();
    const tearDuration = Math.max(160, (1 - from) * (count > 1 ? 660 : 760));
    const flyDuration = 430;
    let burst = 0;

    const step = (now: number) => {
      const dt = now - t0;
      if (dt < tearDuration) {
        const p = dt / tearDuration;
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        updateTear(from + (1 - from) * eased);
        animRef.current = requestAnimationFrame(step);
        return;
      }

      updateTear(1);
      if (!burst) {
        burst = now;
        setBurstAt(now);
      }
      const flyDt = now - burst;
      if (flyDt < flyDuration) {
        const p = Math.pow(flyDt / flyDuration, 1.4);
        setFly(p);
        setAlpha(Math.max(0, 1 - p * 0.9));
        animRef.current = requestAnimationFrame(step);
        return;
      }

      const r = packRef.current?.getBoundingClientRect();
      const origin = r
        ? { x: r.x + r.width / 2, y: r.y + r.height * 0.45 }
        : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      if (count > 1) onOpenMultiPack(count, origin);
      else onOpenPack(origin);
      updateTear(0);
      setFly(0);
      setAlpha(1);
      setBurstAt(0);
      setGlowTier(null);
      setIsOpening(false);
      openingRef.current = false;
      setGripped(false);
    };

    animRef.current = requestAnimationFrame(step);
  };

  const runFinishRef = useRef(runFinishAnimation);
  runFinishRef.current = runFinishAnimation;

  useEffect(() => {
    if (!autoOpen || autoOpen.id === lastAutoIdRef.current) return;
    const raf = requestAnimationFrame(() => {
      if (autoOpen.id === lastAutoIdRef.current) return;
      lastAutoIdRef.current = autoOpen.id;
      runFinishRef.current(0, autoOpen.count);
    });
    return () => cancelAnimationFrame(raf);
  }, [autoOpen]);

  /** 撕到一半松手：封口弹回去 */
  const springBack = () => {
    const from = tearRef.current;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 260);
      updateTear(from * Math.pow(1 - p, 3));
      if (p < 1) animRef.current = requestAnimationFrame(step);
    };
    cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(step);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (openingRef.current || dragRef.current || !e.isPrimary || e.button !== 0) return;
    if (selectedPack !== 'standard' && qty < pullCount) {
      soundEngine.playClick();
      onNotify?.(`卡包还不够，当前只剩 ${qty} 包`);
      return;
    }
    if (needsName) {
      soundEngine.playClick();
      onRequestName?.();
      return;
    }
    cancelAnimationFrame(animRef.current);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    setGripped(true);
    setHasInteracted(true);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      width: Math.max(rect.width, 140),
      moved: false,
      startTear: tearRef.current,
      tearStarted: false,
      lastTear: tearRef.current
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

    if (!dragRef.current) {
      if (!isOpening) {
        setRot({ x: -ny * 0.14, y: nx * 0.18 });
      }
      return;
    }
    if (dragRef.current.pointerId !== e.pointerId) return;

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && Math.hypot(dx, dy) > 8) {
      dragRef.current.moved = true;
    }

    const progress = Math.max(0, Math.min(1, dragRef.current.startTear + dx / (dragRef.current.width * 0.78)));
    if (dragRef.current.moved && progress > 0 && !dragRef.current.tearStarted) {
      dragRef.current.tearStarted = true;
      const tier = startTear(pullCount);
      soundEngine.playTear(tier ?? undefined);
    }
    dragRef.current.lastTear = progress;
    updateTear(progress);
    setRot({
      x: Math.max(-0.22, Math.min(0.22, -dy * 0.002)),
      y: Math.max(-0.26, Math.min(0.26, -0.06 + progress * 0.18))
    });

    if (progress >= 0.72) {
      dragRef.current = null;
      runFinishAnimation(progress, pullCount);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;

    if (!d.moved || d.lastTear >= 0.55) {
      runFinishAnimation(d.lastTear, pullCount);
      return;
    }

    setGripped(false);
    springBack();
    setRot({ x: 0.04, y: -0.06 });
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setGripped(false);
    springBack();
    setRot({ x: 0.04, y: -0.06 });
  };

  const handlePointerLeave = () => {
    if (!dragRef.current && !isOpening) {
      setRot({ x: 0.04, y: -0.06 });
    }
  };

  // 玩家当前可用（含当前选中包）的全部卡包列表
  const availablePacks = PACKS.filter(
    (p) => p.id === 'standard' || p.id === selectedPack || (inventory[p.id] || 0) > 0
  );
  const canSwitchPack = availablePacks.length > 1;
  const stepPack = (delta: -1 | 1) => {
    if (!canSwitchPack || gripped || isOpening) return;
    const idx = availablePacks.findIndex((p) => p.id === selectedPack);
    const base = idx >= 0 ? idx : 0;
    const next = availablePacks[(base + delta + availablePacks.length) % availablePacks.length];
    if (next && next.id !== selectedPack) {
      onSelectPack(next.id);
    }
  };


  return (
    <section id="homeView" className={hasInteracted ? 'has-interacted' : ''}>
      <div className="intro">
        <h1>
          <span className="number">百亿</span>分之一
        </h1>
        <p className="intro-sub">从五千年中国史里，随机遇见一个人</p>
        {levelBar}
      </div>

      <div
        className={`stage ${isOpening ? 'opening' : ''}`}
        data-glow={tear > 0 && glowTier ? glowTier : undefined}
        style={{ '--tear-p': tear } as React.CSSProperties}
      >
        <div className="halo" aria-hidden="true" />
        <div className="orbit" aria-hidden="true"><i /></div>
        <div className="orbit second" aria-hidden="true"><i /></div>
        <MouthLight tear={tear} tier={glowTier} burstAt={burstAt} packRef={packRef} />

        <div className="pack-shadow" aria-hidden="true" />

        {canSwitchPack && (
          <>
            <button
              type="button"
              className={`stage-nav-btn prev ${gripped || isOpening ? 'hidden' : ''}`}
              disabled={gripped || isOpening}
              aria-label="切换到上一个卡包"
              title="切换上一个卡包"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                stepPack(-1);
              }}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className={`stage-nav-btn next ${gripped || isOpening ? 'hidden' : ''}`}
              disabled={gripped || isOpening}
              aria-label="切换到下一个卡包"
              title="切换下一个卡包"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                stepPack(1);
              }}
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        <div
          ref={packRef}
          className={`pack-wrap ${gripped ? 'gripped' : ''} ${isOpening ? 'torn' : ''}`}
          data-tier={glowTier ? ['N', 'R', 'SR', 'SSR', 'UR'].indexOf(glowTier) : undefined}
          style={
            {
              '--tear': `${Math.round(tear * 100)}%`,
              '--shine': glowTier && tear > 0.02 ? 1 : 0
            } as React.CSSProperties
          }
        >
          <Pack3DCanvas
            pack={pack}
            tear={tear}
            fly={fly}
            rotX={rot.x}
            rotY={rot.y}
            alpha={alpha}
            glowTier={glowTier}
            engaged={gripped || isOpening}
          />

          <div
            className={`pouch ${gripped ? 'dragging' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={`向右滑动撕开或点击开启 ${pack.name}${pullCount > 1 ? `（${pullCount}连）` : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onLostPointerCapture={handlePointerCancel}
            onPointerLeave={handlePointerLeave}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                runFinishAnimation(0, pullCount);
              }
            }}
          >
            <span className="mouth" aria-hidden="true" />
            <i className="hint" aria-hidden="true" />
          </div>
        </div>

        <div className="stage-pull-dock">
          {selectedPack !== 'standard' && (
            <span className="stage-stock-pill">余 {qty} 包</span>
          )}
          {selectedPack === 'namesake' && (
            <button
              type="button"
              className="namesake-name-pill"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (isOpening) return;
                soundEngine.playClick();
                onRequestName?.();
              }}
            >
              {namesakeName ? <>找「{namesakeName}」 · 换个名字</> : '先写个名字再拆包'}
            </button>
          )}
          <div className="stage-mult-switcher" role="group" aria-label="单次开启包数">
            {([1, 5, 10] as const).map((n) => {
              const enough = selectedPack === 'standard' || qty >= n;
              const active = pullCount === n;
              return (
                <button
                  key={n}
                  type="button"
                  className={`stage-mult-btn ${active ? 'active' : ''} ${!enough ? 'unavailable' : ''}`}
                  aria-pressed={active}
                  aria-disabled={!enough}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isOpening) return;
                    soundEngine.playClick();
                    if (!enough) {
                      onNotify?.(`卡包还不够，当前只剩 ${qty} 包`);
                      return;
                    }
                    onChangePullCount(n);
                  }}
                >
                  ×{n}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {canSwitchPack && (
        <div className="pack-switcher-row" role="tablist" aria-label="切换卡包">
          {availablePacks.map((item) => {
            const count = item.id === 'standard' ? '∞' : inventory[item.id] || 0;
            const isCurrent = item.id === selectedPack;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                className={`pack-switcher-item ${isCurrent ? 'active' : ''}`}
                disabled={gripped || isOpening}
                onClick={() => {
                  if (!isCurrent) onSelectPack(item.id);
                }}
                title={`${item.name}（${count}）`}
              >
                <PackThumb pack={item} size="sm" cornerBadge={`×${count}`} />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
