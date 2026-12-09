import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, MessageCircle } from 'lucide-react';
import {
  getCardHighlight,
  getEraMomentLine,
  getFamousSealText,
  getPortraitBubbles
} from '../engine/cardFlavor';
import { RARITY_META, formatRank } from '../engine/generator';
import { exceededPercent } from '../engine/universe';
import { PersonCard, RegionId } from '../types/game';
import { PixelPortrait } from './PixelPortrait';
import { RadarChart } from './RadarChart';

interface PersonCardViewProps {
  card: PersonCard;
  animateReveal?: boolean;
  /** 揭晓仪式中卡片翻开的时刻（毫秒）；之前背面朝上 */
  presentAt?: number;
  /** 玩家点击跳过仪式时立即切入完整正面展示 */
  skipReveal?: boolean;
  /** UR：翻开时裹着全息箔，随后化光剥落 */
  foil?: boolean;
  /** 玩家自选家乡，用于高亮「老乡」印章 */
  homeRegion?: RegionId | null;
  /** 该历史名人已解锁的年龄阶段数（1~3） */
  famousStagesUnlocked?: number;
}

const FAMOUS_STAGE_LABELS = ['幼年', '青年', '巅峰'] as const;

type Phase = 'hold' | 'flip' | 'shown';

export const PersonCardView: React.FC<PersonCardViewProps> = ({
  card,
  animateReveal = false,
  presentAt = 0,
  skipReveal = false,
  foil = false,
  homeRegion = null,
  famousStagesUnlocked
}) => {
  const ceremonial = animateReveal && card.rarity !== 'N' && !skipReveal;
  const [phase, setPhase] = useState<Phase>(ceremonial ? (presentAt > 0 ? 'hold' : 'flip') : 'shown');
  const [foilState, setFoilState] = useState<'' | 'foil' | 'foil dissolve'>('');
  useEffect(() => {
    if (skipReveal) {
      setPhase('shown');
      setFoilState('');
      return;
    }
    if (!ceremonial) return;
    const timers: number[] = [];
    const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    at(presentAt, () => {
      setPhase('flip');
      if (foil) setFoilState('foil');
    });
    at(presentAt + 680, () => setPhase('shown'));
    if (foil) {
      at(presentAt + 1100, () => setFoilState('foil dissolve'));
      at(presentAt + 2400, () => setFoilState(''));
    }
    return () => timers.forEach(clearTimeout);
  }, [ceremonial, presentAt, foil, skipReveal]);
  const [selectedTalentId, setSelectedTalentId] = useState<string | null>(null);
  const [showBio, setShowBio] = useState(false);
  const [infoTip, setInfoTip] = useState<'score' | 'life' | 'career' | 'highlight' | null>(null);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [bubbleIdx, setBubbleIdx] = useState(0);
  const [bubbleSeq, setBubbleSeq] = useState(0);
  const bubbleTimerRef = useRef<number | null>(null);
  const autoBubbleTimerRef = useRef<number | null>(null);
  const [tilting, setTilting] = useState(false);
  const [resting, setResting] = useState(false);
  const [tiltVars, setTiltVars] = useState<{ rx: string; ry: string; mx: string }>({
    rx: '0deg',
    ry: '0deg',
    mx: '130%'
  });
  const restTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedTalentId(null);
    setShowBio(false);
    setInfoTip(null);
    setBubbleText(null);
    setBubbleIdx(0);
    if (bubbleTimerRef.current) {
      window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
    if (autoBubbleTimerRef.current) {
      window.clearTimeout(autoBubbleTimerRef.current);
      autoBubbleTimerRef.current = null;
    }
  }, [card.id]);

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      if (autoBubbleTimerRef.current) window.clearTimeout(autoBubbleTimerRef.current);
      if (restTimerRef.current) window.clearTimeout(restTimerRef.current);
    };
  }, []);

  const activeTalent = card.talents.find((t) => t.id === selectedTalentId);

  const ageText = card.ageText || `${card.lifespan} 岁`;
  const totalLifeText = card.totalLifeText || (card.isAlive ? '未详' : `${card.lifespan} 岁`);
  const remainingText = card.remainingText || (card.isAlive ? '未知' : '0 个月');
  const cleanName = card.name.replace(/（[^）]*）/g, '').trim();
  const cleanBirthplace = card.birthplace.replace(/（[^）]*）/g, '').trim();

  const hasProgress = card.remainingMonths !== null && card.lifespanMonths > 0;
  const progressPct = hasProgress
    ? Math.max(2, Math.min(99, Math.round((card.ageMonths / card.lifespanMonths) * 100)))
    : 0;
  const isUrgentLife = !card.isAlive && card.remainingMonths !== null && card.remainingMonths <= 12;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const rx = (0.5 - py) * 15;
    const ry = (px - 0.5) * 19;
    if (restTimerRef.current) window.clearTimeout(restTimerRef.current);
    setResting(false);
    setTilting(true);
    setTiltVars({
      rx: `${rx.toFixed(2)}deg`,
      ry: `${ry.toFixed(2)}deg`,
      mx: `${Math.round(px * 120 - 10)}%`
    });
  };

  const handlePointerLeave = () => {
    setTilting(false);
    setResting(true);
    setTiltVars({ rx: '0deg', ry: '0deg', mx: '130%' });
    restTimerRef.current = window.setTimeout(() => setResting(false), 480);
  };

  const isHometown = Boolean(homeRegion && card.regionId === homeRegion);
  const stageCount = card.isFamous ? Math.max(1, Math.min(3, famousStagesUnlocked ?? 1)) : 0;
  const fullBioUnlocked = stageCount >= 3;
  const famousStageTag = card.isFamous && card.famousStage !== undefined ? FAMOUS_STAGE_LABELS[card.famousStage] : null;
  const highlight = useMemo(() => getCardHighlight(card), [card]);
  const eraMoment = useMemo(() => getEraMomentLine(card), [card]);
  const famousSeal = useMemo(() => getFamousSealText(card), [card]);
  const bubbles = useMemo(() => getPortraitBubbles(card, isHometown), [card, isHometown]);

  // 卡片展示完成后自动主动冒出第一句微气泡，自然引导用户发现点击互动
  useEffect(() => {
    if (phase !== 'shown' || bubbles.length === 0) return;
    if (autoBubbleTimerRef.current) window.clearTimeout(autoBubbleTimerRef.current);
    autoBubbleTimerRef.current = window.setTimeout(() => {
      setBubbleText(bubbles[0]);
      setBubbleIdx(1);
      setBubbleSeq((s) => s + 1);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = window.setTimeout(() => {
        setBubbleText(null);
        bubbleTimerRef.current = null;
      }, 3400);
    }, 520);
    return () => {
      if (autoBubbleTimerRef.current) {
        window.clearTimeout(autoBubbleTimerRef.current);
        autoBubbleTimerRef.current = null;
      }
    };
  }, [card.id, phase, bubbles]);

  const handlePortraitClick = () => {
    if (phase !== 'shown' || bubbles.length === 0) return;
    if (autoBubbleTimerRef.current) {
      window.clearTimeout(autoBubbleTimerRef.current);
      autoBubbleTimerRef.current = null;
    }
    const nextText = bubbles[bubbleIdx % bubbles.length];
    setBubbleIdx((n) => n + 1);
    setBubbleSeq((s) => s + 1);
    setBubbleText(nextText);
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => {
      setBubbleText(null);
      bubbleTimerRef.current = null;
    }, 3200);
  };

  return (
    <div className={`card-stage ${card.rarity} phase-${phase} ${card.isFoil ? 'is-foil' : ''}`}>
      {(card.rarity === 'SR' || card.rarity === 'SSR' || card.rarity === 'UR') && (
        <div className="rays" aria-hidden="true" />
      )}
      <div className="aura" aria-hidden="true" />
      {/* 发光层留在二维背景中，避免模糊层参与卡体的 3D 深度合成。 */}
      {(card.rarity === 'SSR' || card.rarity === 'UR') && (
        <div className="card-gold-rim" aria-hidden="true" />
      )}

      <div
        className={`card rarity-frame ${card.rarity} ${card.isFoil ? 'foil-card' : ''} ${animateReveal && !ceremonial ? 'reveal' : ''} ${phase !== 'shown' ? phase : ''} ${foilState} ${tilting ? 'tilting' : ''} ${resting ? 'rest' : ''}`}
        style={
          {
            '--rx': tiltVars.rx,
            '--ry': tiltVars.ry,
            '--mx': tiltVars.mx
          } as React.CSSProperties
        }
        onPointerMove={phase === 'shown' ? handlePointerMove : undefined}
        onPointerLeave={handlePointerLeave}
      >
        <div className="card-body">
          {/* 用二维侧边表现厚度，整张卡一起翻转，避免多个近距离 3D 面穿插。 */}
          <span className="edge" aria-hidden="true" />

          {phase !== 'shown' && (
            <div className="card-back-face" aria-hidden="true">
              <div className="cbf-moon">
                <b>百億</b>
                <span>分之一</span>
                <i>華</i>
              </div>
              <small>ONE IN TEN BILLION</small>
            </div>
          )}
          {foilState && <div className="card-foil-skin" aria-hidden="true" />}
          <article className={`card-inner compact-card ${fullBioUnlocked ? 'famous-complete' : ''}`}>
            <div className="card-holo-foil" aria-hidden="true" />
            <div className="card-inner-frame" aria-hidden="true" />

            {/* 1. 顶部满宽像素微缩场景头像（点击可触发短语微气泡） */}
            <div
              className="portrait-interactive"
              role="button"
              tabIndex={0}
              aria-label={`点击与${cleanName}互动`}
              onClick={handlePortraitClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handlePortraitClick();
                }
              }}
            >
              <PixelPortrait card={card} />
              {famousSeal && (
                <span
                  className={`famous-seal-stamp ${fullBioUnlocked ? 'complete' : ''}`}
                  title={fullBioUnlocked ? '已集齐三阶段完整传记' : '历史名人印记'}
                >
                  {famousSeal}
                </span>
              )}
              {bubbleText ? (
                <div key={bubbleSeq} className="portrait-speech-bubble" role="status" aria-live="polite">
                  {bubbleText}
                </div>
              ) : phase === 'shown' && bubbles.length > 0 ? (
                <span className="portrait-talk-dot" aria-hidden="true">
                  <MessageCircle size={12} />
                </span>
              ) : null}
            </div>

            {/* 2. 主信息区：单屏高密度排版 */}
            <div className="record-content">
              <div className="name-row">
                <span className={`rarity-chip ${card.rarity}`}>{card.rarity}</span>
                <h2 className="card-person-name" title={card.namesake ? undefined : card.nameKind === 'prehistoric' ? '史前游戏化代称，不代表考古发现的真实姓名' : card.nameKind === 'byname' ? '按时代与地域生成的游戏化称呼' : undefined}>{cleanName}</h2>
                <button
                  type="button"
                  className="card-score"
                  title="查看卡片排名"
                  onClick={() => setInfoTip((v) => (v === 'score' ? null : 'score'))}
                >
                  {card.score}
                </button>
              </div>

              {(famousStageTag || isHometown || card.bio || card.namesake || highlight) && (
                <div className="card-badge-row">
                  {card.namesake && (
                    <span className="namesake-chip" title="历史上和你同名同姓的人">
                      同名
                    </span>
                  )}
                  {famousStageTag && (
                    <span className={`stage-chip stage-${card.famousStage}`} title="历史名人人生阶段">
                      {famousStageTag}
                    </span>
                  )}
                  {isHometown && (
                    <span className="hometown-chip" title="与你来自同一家乡">
                      老乡
                    </span>
                  )}
                  {highlight && (
                    <button
                      type="button"
                      className={`highlight-chip tone-${highlight.tone} ${infoTip === 'highlight' ? 'active' : ''}`}
                      onClick={() => setInfoTip((v) => (v === 'highlight' ? null : 'highlight'))}
                      title={highlight.desc}
                    >
                      {highlight.label}
                    </button>
                  )}
                  {card.bio && (
                    <button
                      type="button"
                      className={`bio-toggle-btn ${showBio ? 'active' : ''} ${fullBioUnlocked ? 'unlocked' : ''}`}
                      onClick={() => setShowBio((v) => !v)}
                      title={fullBioUnlocked ? '查看完整传记' : `已收集 ${stageCount}/3 阶段`}
                    >
                      <BookOpen size={11} /> {fullBioUnlocked ? '全传' : `传记 ${stageCount}/3`}
                    </button>
                  )}
                </div>
              )}

              <p className="origin-line">
                {card.yearText}
                {card.year > -10000 ? ` ${card.birthMonth} 月` : ''}出生 · {cleanBirthplace}
                <br />
                {card.eraLabel} · {card.gender} ·{' '}
                {card.careerContext ? (
                  <button
                    type="button"
                    className={`occupation-trigger ${infoTip === 'career' ? 'active' : ''}`}
                    onClick={() => setInfoTip((v) => (v === 'career' ? null : 'career'))}
                    title="点击查看身世背景"
                  >
                    {card.occupation}
                  </button>
                ) : (
                  <strong>{card.occupation}</strong>
                )}
              </p>

              <p className={`era-moment-line ${eraMoment.crisis ? 'crisis' : ''}`}>
                <span className="era-moment-dot" aria-hidden="true" />
                <span>
                  此刻 {eraMoment.yearPart} · {eraMoment.notePart}
                </span>
              </p>

              {infoTip && (
                <div className="talent-popover" onClick={() => setInfoTip(null)}>
                  {infoTip === 'score' && (
                    <>
                      <strong>卡片排名 · {card.rarity} {RARITY_META[card.rarity].cnTitle}</strong>：{card.score} 分，第{' '}
                      {formatRank(card.rankNumber)} 名 / 百亿人
                      {card.rarity !== 'N' ? `（${RARITY_META[card.rarity].rankDesc}）` : ''}
                    </>
                  )}
                  {infoTip === 'life' && (
                    <>
                      <strong>寿命排名</strong>：活到 {card.totalLifeText}，第{' '}
                      {formatRank(card.lifeRank)} 名 / 百亿人，比 {exceededPercent(card.lifeRank)}% 的人长寿
                    </>
                  )}
                  {infoTip === 'career' && card.careerContext && (
                    <>
                      <strong>身世背景</strong>：{card.careerContext.familyLabel} · {card.careerContext.educationLabel}
                      {card.careerContext.apprenticeship ? ' · 有习艺经历' : ''}
                      {card.careerContext.hasCapital ? ' · 家有余资' : ''}
                    </>
                  )}
                  {infoTip === 'highlight' && highlight && (
                    <>
                      <strong>{highlight.label}</strong>：{highlight.desc}
                    </>
                  )}
                </div>
              )}

              {/* 名人可折叠小传浮层：集齐三阶段解锁完整传记与隐藏名言 */}
              {showBio && card.bio && (
                <div className="bio-popover" onClick={() => setShowBio(false)}>
                  <div className="bio-stage-bar">
                    <span>人生阶段收集：{stageCount} / 3</span>
                    <strong>{fullBioUnlocked ? '完整传记已解锁' : '集齐幼年·青年·巅峰解锁全传'}</strong>
                  </div>
                  <p>
                    {fullBioUnlocked || card.bio.length <= 58
                      ? card.bio
                      : `${card.bio.slice(0, 56)}……（收集更多年龄阶段或在图鉴融卡升阶解锁全文）`}
                  </p>
                  {card.quote && (
                    fullBioUnlocked ? (
                      <p className="bio-popover-quote">「{card.quote}」</p>
                    ) : (
                      <p className="bio-popover-locked">隐藏名言：集齐 3 个年龄阶段后开启</p>
                    )
                  )}
                </div>
              )}

              {/* 3. 原站灵魂三栏寿命区 */}
              <dl className="life-triple">
                <div>
                  <dt>抽到时</dt>
                  <dd>{ageText}</dd>
                </div>
                <div>
                  <dt>还能活</dt>
                  <dd className={isUrgentLife ? 'urgent' : ''}>
                    {remainingText}
                  </dd>
                </div>
                <div
                  role="button"
                  tabIndex={0}
                  className="life-rank-trigger"
                  onClick={() => setInfoTip((v) => (v === 'life' ? null : 'life'))}
                >
                  <dt>一生寿命</dt>
                  <dd>{totalLifeText}</dd>
                </div>
              </dl>

              {hasProgress && (
                <div
                  className={`life-line ${isUrgentLife ? 'urgent' : ''}`}
                  role="progressbar"
                  aria-label="已度过寿命"
                  aria-valuenow={progressPct}
                >
                  <i style={{ width: `${progressPct}%` }} />
                </div>
              )}

              {/* 4. 此时的愿望 */}
              <p className="wish-compact">
                <b>此时的愿望</b>「{card.wish}」
              </p>

              {/* 5. 紧凑六边形能力雷达图 */}
              <RadarChart
                attributes={card.attributes}
                ranks={card.attributeRanks}
                tiers={card.attributeRarity}
                rarity={card.rarity}
                happiness={card.happiness}
              />

              {/* 6. 底部单行天赋标签 */}
              <div className="compact-talents">
                <span className="compact-talents-label">天赋</span>
                {card.talents.length > 0 ? (
                  <div className="compact-talents-list">
                    {card.talents.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`talent-chip tier-${t.rarity} ${selectedTalentId === t.id ? 'active' : ''}`}
                        onClick={() =>
                          setSelectedTalentId((prev) => (prev === t.id ? null : t.id))
                        }
                      >
                        {t.name}
                        <em className={`talent-tier ${t.rarity}`}>{t.rarity}</em>
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="no-talent">无</span>
                )}
              </div>

              {activeTalent && (
                <div className="talent-popover" onClick={() => setSelectedTalentId(null)}>
                  <strong>
                    {activeTalent.name} · {activeTalent.rarity}
                  </strong>
                  ：第 {formatRank(activeTalent.rank)} 名 / 100 亿人。{activeTalent.desc}
                  <span className="talent-domain">可体现于：{activeTalent.domain}</span>
                </div>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
};
