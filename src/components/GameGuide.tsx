import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, History, SlidersHorizontal, X } from 'lucide-react';
import { soundEngine } from '../engine/audio';
import { RARITY_META, RARITY_ORDER, cardXpForLevel, getRarityOdds } from '../engine/generator';
import { PackId, Rarity } from '../types/game';

type GuideTab = 'numbers' | 'updates';
const GUIDE_TABS: Array<{ id: GuideTab; label: string }> = [
  { id: 'numbers', label: '数值说明' },
  { id: 'updates', label: '更新说明' }
];

function formatPct(value: number): string {
  if (value <= 0) return '0%';
  if (value >= 10) return `${value.toFixed(1)}%`;
  if (value >= 0.1) return `${value.toFixed(2)}%`;
  return `${value.toFixed(3)}%`;
}

const FIXED_ODDS_PACKS: Array<{ id: PackId; name: string }> = [
  { id: 'rare', name: '稀有包' },
  { id: 'famous', name: '名人包' },
  { id: 'gold', name: '黄金包' },
  { id: 'namesake', name: '同名包' }
];

interface GameGuideProps {
  level?: number;
}

export function GameGuide({ level = 1 }: GameGuideProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<GuideTab>('numbers');
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const scaledRows = useMemo(() => {
    const lv = Math.max(1, Math.floor(level));
    const milestones = Array.from(new Set([1, lv, 50, 100])).sort((a, b) => a - b);
    return milestones.map((m) => ({
      level: m,
      isCurrent: m === lv,
      odds: getRarityOdds(m, 'standard')
    }));
  }, [level]);

  const fixedRows = useMemo(
    () =>
      FIXED_ODDS_PACKS.map((pack) => ({
        ...pack,
        odds: getRarityOdds(1, pack.id)
      })),
    []
  );

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      }
      if (event.key !== 'Tab') return;
      const elements = panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]):not([tabindex="-1"]), [tabindex="0"]');
      if (!elements?.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [open]);

  const selectTab = (next: GuideTab) => {
    soundEngine.playClick();
    setTab(next);
  };

  return (
    <>
      <button
        type="button"
        className="quiet-pill-btn guide-entry"
        aria-label="查看数值说明与更新说明"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          soundEngine.playClick();
          setTab('numbers');
          setOpen(true);
        }}
      >
        <BookOpen size={13} aria-hidden="true" />
        <span>说明</span>
      </button>
      {open && createPortal(
        <div className="modal-backdrop guide-backdrop" onClick={() => setOpen(false)}>
          <div
            className="guide-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="game-guide-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="guide-header">
              <h2 id="game-guide-title">说明手册</h2>
              <button type="button" className="guide-close" ref={closeRef} onClick={() => setOpen(false)} aria-label="关闭说明"><X size={20} /></button>
            </header>
            <div className="guide-tabs" role="tablist" aria-label="说明分类">
              {GUIDE_TABS.map((item, index) => (
                <button
                  key={item.id}
                  id={`guide-tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  aria-controls={`guide-content-${item.id}`}
                  tabIndex={tab === item.id ? 0 : -1}
                  onClick={() => selectTab(item.id)}
                  onKeyDown={(event) => {
                    let nextIndex: number;
                    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') nextIndex = (index + 1) % GUIDE_TABS.length;
                    else if (event.key === 'Home') nextIndex = 0;
                    else if (event.key === 'End') nextIndex = GUIDE_TABS.length - 1;
                    else return;
                    event.preventDefault();
                    selectTab(GUIDE_TABS[nextIndex].id);
                    document.getElementById(`guide-tab-${GUIDE_TABS[nextIndex].id}`)?.focus();
                  }}
                >
                  {item.id === 'numbers' ? <SlidersHorizontal size={15} aria-hidden="true" /> : <History size={15} aria-hidden="true" />}
                  {item.label}
                </button>
              ))}
            </div>
            <div className="guide-content" role="tabpanel" id="guide-content-numbers" aria-labelledby="guide-tab-numbers" hidden={tab !== 'numbers'} tabIndex={tab === 'numbers' ? 0 : -1}>
              <section className="guide-section" aria-labelledby="guide-packs-title">
                <h3 id="guide-packs-title">卡包与等级</h3>
                <h4>不同卡包，能遇到谁？</h4>
                <dl className="guide-pack-list">
                  <div>
                    <dt>基础包</dt>
                    <dd>不限次数，随时都能开。可以遇见不同时代的人，等级越高，越有机会开出高稀有度卡。</dd>
                  </div>
                  <div>
                    <dt>稀有包</dt>
                    <dd>从 R 卡起步，不会开出 N 卡。</dd>
                  </div>
                  <div>
                    <dt>远古包</dt>
                    <dd>遇见从旧石器时代到夏商周的先民，开出高稀有度卡的机会也随等级提高。</dd>
                  </div>
                  <div>
                    <dt>名人包</dt>
                    <dd>只会遇见历史名人，可能是幼年、青年或巅峰时期，有 1% 的机会开出 UR 卡。</dd>
                  </div>
                  <div>
                    <dt>黄金包</dt>
                    <dd>必得 SSR 或 UR 名人卡，其中 UR 的机会为 5%。</dd>
                  </div>
                  <div>
                    <dt>同名包</dt>
                    <dd>输入名字，遇见一个与你同名同姓的人。如果恰好与历史名人同名，还有机会遇见本人。</dd>
                  </div>
                </dl>
                <p>除基础包外，每开一次会消耗一包，可以通过升级礼包和集市补充。稀有包、名人包、黄金包和同名包的抽卡概率不随等级变化。</p>

                <h4>怎样升级？</h4>
                <p>获得卡片就能积累阅历经验，高稀有度卡片的保底经验会随你的当前等级同步提高（下列为当前 {Math.max(1, Math.floor(level))} 级单卡基础经验）：</p>
                <dl className="guide-xp-list" aria-label="每张卡可获得的经验">
                  {RARITY_ORDER.map((rarity) => (
                    <div key={rarity}>
                      <dt>{rarity}</dt>
                      <dd>+{cardXpForLevel(rarity, level)}</dd>
                    </div>
                  ))}
                </dl>
                <ul className="guide-rule-list">
                  <li><strong>奇遇阅历暴击</strong>：抽到老乡卡或趣味印章额外奖励当前等级 4% 升级阅历；异彩闪卡额外奖励 10%；首次遇见新历史名人额外奖励 15%。</li>
                  <li><strong>紫气东来（气运灌顶）</strong>：抽卡、命中奇遇印章、闪卡或融卡均会积攒顶部「气运」，攒满 100 自动灌注当前等级 50% 升级阅历。</li>
                  <li><strong>青史里程碑直升</strong>：在「奖杯」页达成五阶成就突破、点亮隐藏组合或集齐名人三阶全传，均可直接领取高额或直升 1 级阅历。</li>
                </ul>
                <p>阅历攒满就会升级，多出的部分会留到下一级。</p>

                <h4>升级有什么用？</h4>
                <ul className="guide-rule-list">
                  <li>提高基础包和远古包开出高稀有度卡的机会。</li>
                  <li>每升一级，获得一个礼包，打开后随机获得卡包。</li>
                  <li>逐步解锁集市中的卡包，达到对应等级后就能免费领取。</li>
                </ul>
                <dl className="guide-unlock-list" aria-label="集市领取等级">
                  <div><dt>2 级</dt><dd>集市开放，可领取稀有包、同名包</dd></div>
                  <div><dt>3 级</dt><dd>可领取远古包</dd></div>
                  <div><dt>5 级</dt><dd>可领取名人包</dd></div>
                  <div><dt>8 级</dt><dd>可领取黄金包</dd></div>
                </dl>
                <p>集市每 15 分钟补充一次卡包，记得回来领取。已经收集到的卡片，数值和排名不会因为玩家升级而改变。</p>
                <p className="guide-hint">想看当前卡包的具体概率，可以点等级旁的「ⓘ」。</p>
              </section>

              <section className="guide-section" aria-labelledby="guide-odds-title">
                <h3 id="guide-odds-title">概率公示</h3>

                <h4>基础包 / 远古包（随等级提升）</h4>
                <div className="guide-odds-wrap">
                  <table className="guide-odds-table">
                    <thead>
                      <tr>
                        <th>等级</th>
                        {RARITY_ORDER.map((r: Rarity) => (
                          <th key={r} style={{ color: RARITY_META[r].color }}>{r}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {scaledRows.map((row) => (
                        <tr key={row.level} className={row.isCurrent ? 'current' : undefined}>
                          <td>{row.isCurrent ? `${row.level} 级（当前）` : `${row.level} 级`}</td>
                          {RARITY_ORDER.map((r) => (
                            <td key={r}>{formatPct(row.odds[r])}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p>100 级以后，SR / SSR / UR 概率仍会随等级继续平滑逼近 10% / 1% / 0.1%。</p>

                <h4>固定概率卡包</h4>
                <div className="guide-odds-wrap">
                  <table className="guide-odds-table">
                    <thead>
                      <tr>
                        <th>卡包</th>
                        {RARITY_ORDER.map((r: Rarity) => (
                          <th key={r} style={{ color: RARITY_META[r].color }}>{r}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {fixedRows.map((row) => (
                        <tr key={row.id}>
                          <td>{row.name}</td>
                          {RARITY_ORDER.map((r) => (
                            <td key={r}>{formatPct(row.odds[r])}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p>同名包若输入的名字恰好与历史名人同名，有 1.6% 的概率直接遇见该名人本人。</p>

                <h4>异彩闪卡概率</h4>
                <ul className="guide-rule-list">
                  <li>UR 卡必为异彩闪卡（100%）。</li>
                  <li>SSR 卡约 20%，SR 卡约 5.9%，R 卡与 N 卡约 2.1%。</li>
                </ul>
              </section>

              <section className="guide-section" aria-labelledby="guide-famous-title">
                <h3 id="guide-famous-title">名人卡排名</h3>
                <p>名人卡的排名，主要参考两方面：从古至今的社会影响有多广、延续了多久，以及个人在各自领域展现出的能力与成就。</p>
                <p>同一位名人在幼年、青年和巅峰时期，能力与影响力也有差别，因此不同人生阶段的卡片，排名和稀有度可能不同。</p>
                <p>不同年代、不同领域的人物，很难用同一把尺子衡量。有人更看重历史影响，有人更看重才华，也有人对某段人生格外有感情。</p>
                <blockquote className="guide-quote">一千个人心中有一千个哈姆雷特。</blockquote>
                <p>这里的排名也许与你心中的顺序不同。它是一份收藏时的参考，你依然可以有自己的偏爱，把最喜欢的人放在心中的第一位。</p>
              </section>
            </div>
            <div className="guide-content" role="tabpanel" id="guide-content-updates" aria-labelledby="guide-tab-updates" hidden={tab !== 'updates'} tabIndex={tab === 'updates' ? 0 : -1}>
              <section className="guide-section" aria-labelledby="guide-update-pulse-title">
                <h3 id="guide-update-pulse-title">升级节奏大提速、一键全领与重要修复</h3>
                <p>中后期升级不再慢吞吞了，新增了多种经验暴击和省手的一键操作（老存档上线就能去奖杯页补领一大波经验）：</p>
                <ul className="guide-rule-list">
                  <li><strong>重要问题修复与致谢</strong>：修复因为内存问题而抽卡等级卡在 35 级的问题，感谢 <strong>@无地王约翰</strong> 的问题反馈，让我找到了这个问题。</li>
                  <li><strong>抽卡奇遇暴击与「紫气东来」</strong>：抽到老乡卡、趣味印章、异彩闪卡或首次遇见的新历史名人，都会触发额外阅历暴击，并快速充能顶部的「气运」；气运攒满 100 自动触发「紫气东来」，当场直灌半管升级经验。</li>
                  <li><strong>奖杯、隐藏组合与三阶全传均可领升级经验</strong>：达成五阶奖杯突破、点亮「青史佳话」双人组合，或是通过抽卡/融卡集齐名人的幼年·青年·巅峰「三阶全传」，现在都能直接领取高额甚至保底直升 1 级的阅历奖励，支持顶部一键全领。</li>
                  <li><strong>集市一屏领包</strong>：紧凑优化了手机端集市排版，5 种免费卡包一屏全看清，并新增右上角「一键全领」，不用再一个个点了。</li>
                </ul>
              </section>

              <section className="guide-section" aria-labelledby="guide-update-theme-title">
                <h3 id="guide-update-theme-title">新增夜间模式</h3>
                <p>增加了夜间模式，抽卡不会再眼睛疼了。</p>
                <ul className="guide-rule-list">
                  <li><strong>随时一键切换</strong>：顶部栏与偏好设置中支持切换浅色、夜间模式或跟随系统，深夜抽卡更护眼。</li>
                  <li><strong>全界面暗色适配</strong>：水墨背景、卡面、雷达图与图鉴均已适配夜间配色，久看也更舒适。</li>
                </ul>
              </section>

              <section className="guide-section" aria-labelledby="guide-update-card-title">
                <h3 id="guide-update-card-title">人物卡与图鉴趣味升级</h3>
                <p>本次更新围绕人物卡的文案细节、视觉表现与图鉴浏览体验做了全面打磨，让每一张 N 卡与名人卡都更有生命力。</p>
                <ul className="guide-rule-list">
                  <li><strong>人物会主动搭话</strong>：翻开卡片后，人物会主动冒出一句贴合当下心境、年代或身份的对话气泡，点击肖像还能继续切换不同台词。</li>
                  <li><strong>新增此刻时代与身世背景</strong>：卡面新增抽到当年的历史背景注脚，点击普通人的职业可查看家境、学历与习艺背景。</li>
                  <li><strong>自动识别趣味印章</strong>：无论是普通卡还是名人卡，具备单科前 1%、跨朝见证、古稀人瑞、乱世乐天、最后一程等特质时，都会自动盖上一枚专属印章，点击可看详细解读。</li>
                  <li><strong>名人卡与高光属性更醒目</strong>：名人卡左上角新增朱砂朝代印，集齐三阶段全传后解锁金印与满阶边框；雷达图破百属性新增金色菱形高亮。</li>
                  <li><strong>图鉴更像一本卡册</strong>：顶部新增时代跨越与名人收集概览；缩略卡直接展示朝代职业与亮点角标，点开大图支持左右翻页浏览。</li>
                </ul>
              </section>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
