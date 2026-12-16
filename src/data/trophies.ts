import { CardMeta, EraId, EverStats, FamousPersonDef, PersonCard, RegionId, SaveState, TrophyGrade, TrophyProgress } from '../types/game';
import { famousDefOf } from '../engine/universe';

interface TrophyTrackDef {
  id: string;
  name: string;
  desc: string;
  unit: string;
  steps: number[];
  evaluate: (save: SaveState, cards: PersonCard[], allEverCards: PersonCard[]) => number;
}

export interface HiddenBondDef {
  id: string;
  title: string;
  members: [string, string];
  memberNames: [string, string];
  clue: string;
  desc: string;
}

export interface HiddenBondStatus extends HiddenBondDef {
  unlocked: boolean;
  ownedCount: number;
}

export const HIDDEN_BONDS: HiddenBondDef[] = [
  {
    id: 'libai_dufu',
    title: '诗仙与诗圣',
    members: ['libai', 'dufu'],
    memberNames: ['李白', '杜甫'],
    clue: '盛唐诗坛的双子星，洛阳初遇成千古佳话',
    desc: '醉眠秋共被，携手日同行。一浪漫一沉郁，撑起盛唐半壁江山。'
  },
  {
    id: 'kongzi_laozi',
    title: '儒道双圣',
    members: ['kongzi', 'laozi'],
    memberNames: ['孔子', '老子'],
    clue: '春秋礼乐与无为之道的源头问答',
    desc: '孔子问礼于老聃，一入世一超然，奠定中华两千年精神底色。'
  },
  {
    id: 'liubei_zhugeliang',
    title: '鱼水君臣',
    members: ['liubei', 'zhugeliang'],
    memberNames: ['刘备', '诸葛亮'],
    clue: '隆中三顾，鞠躬尽瘁',
    desc: '孤之有孔明，犹鱼之有水也。乱世里最动人的一场双向奔赴。'
  },
  {
    id: 'weiqing_huoqubing',
    title: '大汉双璧',
    members: ['weiqing', 'huoqubing'],
    memberNames: ['卫青', '霍去病'],
    clue: '漠北封狼居胥的甥舅名将',
    desc: '一稳健一奇绝，驰骋大漠千里，打通丝路风云。'
  },
  {
    id: 'lishimin_weizheng',
    title: '明君良臣',
    members: ['lishimin', 'weizheng'],
    memberNames: ['李世民', '魏征'],
    clue: '以人为镜，可以明得失',
    desc: '贞观之治的殿堂之上，敢谏与纳谏共同成就千古佳话。'
  },
  {
    id: 'sushi_liqingzhao',
    title: '宋词双绝',
    members: ['sushi', 'liqingzhao'],
    memberNames: ['苏轼', '李清照'],
    clue: '豪放与婉约的两座巅峰',
    desc: '一曲大江东去，一阕声声慢，道尽两宋风雅与山河悲欢。'
  },
  {
    id: 'yuefei_xinqiji',
    title: '南宋双忠',
    members: ['yuefei', 'xinqiji'],
    memberNames: ['岳飞', '辛弃疾'],
    clue: '怒发冲冠与醉里挑灯看剑',
    desc: '三十功名尘与土，金戈铁马气吞万里如虎。'
  },
  {
    id: 'zhangzhongjing_sunsimiao',
    title: '医圣与药王',
    members: ['zhangzhongjing', 'sunsimiao'],
    memberNames: ['张仲景', '孙思邈'],
    clue: '伤寒杂病与千金药方',
    desc: '大医精诚，跨越数百年共同守护苍生安康。'
  },
  {
    id: 'liang_lin',
    title: '建筑伉俪',
    members: ['liang_sicheng', 'linhuiyin'],
    memberNames: ['梁思成', '林徽因'],
    clue: '踏遍山河测绘古建的民国佳偶',
    desc: '风雨佛光寺前，以尺墨留住千年斗拱飞檐。'
  },
  {
    id: 'qian_deng',
    title: '两弹星辰',
    members: ['qianxuesen', 'dengjiaxian'],
    memberNames: ['钱学森', '邓稼先'],
    clue: '隐姓埋名托举大国重器的科学家',
    desc: '干惊天动地事，做隐姓埋名人，以赤子之心铸就民族脊梁。'
  },
  {
    id: 'qian_yang',
    title: '围城与我们仨',
    members: ['qianzhongshu', 'yangjiang'],
    memberNames: ['钱锺书', '杨绛'],
    clue: '最贤的妻与最才的女，围城内外相守一生',
    desc: '在清华园一见钟情，书斋共读半世纪，成就文坛最动人的神仙眷侣。'
  },
  {
    id: 'xiangru_wenjun',
    title: '凤求凰',
    members: ['sima_xiangru', 'zhuowenjun'],
    memberNames: ['司马相如', '卓文君'],
    clue: '一曲琴音私奔当垆，留下白头吟千古绝唱',
    desc: '愿得一心人，白头不相离。大汉蜀中最轰轰烈烈的一场浪漫。'
  },
  {
    id: 'qinqiong_yuchigong',
    title: '大唐门神',
    members: ['qinqiong', 'yuchigong'],
    memberNames: ['秦琼', '尉迟敬德'],
    clue: '凌烟阁双雄，守了千家万户一千多年大门',
    desc: '一持金锏一持铁鞭，沙场护主成名将，年画里守岁成门神。'
  },
  {
    id: 'huangzhan_gujiahui',
    title: '辉黄绝配',
    members: ['huangzhan', 'gujiahui'],
    memberNames: ['黄霑', '顾嘉辉'],
    clue: '一个作词豪气干云，一个谱曲荡气回肠的香江传奇',
    desc: '《上海滩》《铁血丹心》《狮子山下》，半个世纪的港乐江湖由他俩写就。'
  },
  {
    id: 'tewei_yandingxian',
    title: '水墨神话',
    members: ['tewei', 'yandingxian'],
    memberNames: ['特伟', '严定宪'],
    clue: '上美影黄金时代，让水墨小蝌蚪和美猴王跃上银幕',
    desc: '从《小蝌蚪找妈妈》到《大闹天宫》，他们撑起了几代中国人最惊艳的童年梦。'
  },
  {
    id: 'rong_brothers',
    title: '实业双璧',
    members: ['rongzongjing', 'rongdesheng'],
    memberNames: ['荣宗敬', '荣德生'],
    clue: '无锡走出的面粉与棉纱大王亲兄弟',
    desc: '一主外开拓、一主内稳健，共同托起近代中国民族实业的半壁江山。'
  }
];

export function createEmptyEverStats(): EverStats {
  return {
    version: 1,
    totalEver: 0,
    srPlus: 0,
    ssrPlus: 0,
    ur: 0,
    foil: 0,
    namesakeCount: 0,
    eraCounts: {},
    regionCounts: {},
    famousStageMask: {}
  };
}

export function isValidEverStats(raw: unknown): raw is EverStats {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as EverStats;
  return (
    s.version === 1 &&
    Number.isSafeInteger(s.totalEver) && s.totalEver >= 0 &&
    Number.isSafeInteger(s.srPlus) && s.srPlus >= 0 &&
    Number.isSafeInteger(s.ssrPlus) && s.ssrPlus >= 0 &&
    Number.isSafeInteger(s.ur) && s.ur >= 0 &&
    Number.isSafeInteger(s.foil) && s.foil >= 0 &&
    Number.isSafeInteger(s.namesakeCount) && s.namesakeCount >= 0 &&
    Boolean(s.eraCounts && typeof s.eraCounts === 'object') &&
    Boolean(s.regionCounts && typeof s.regionCounts === 'object') &&
    Boolean(s.famousStageMask && typeof s.famousStageMask === 'object')
  );
}

/** 将一批新获得的（去重后首次拥有的）卡片增量累加进 EverStats */
export function addCardsToEverStats(
  prev: EverStats,
  newUniqueCards: ReadonlyArray<{ card: PersonCard; namesake?: string }>
): EverStats {
  if (newUniqueCards.length === 0) return prev;
  let { totalEver, srPlus, ssrPlus, ur, foil, namesakeCount } = prev;
  const eraCounts: Partial<Record<EraId, number>> = { ...prev.eraCounts };
  const regionCounts: Partial<Record<RegionId, number>> = { ...prev.regionCounts };
  const famousStageMask: Record<string, number> = { ...prev.famousStageMask };

  for (const { card, namesake } of newUniqueCards) {
    totalEver += 1;
    if (card.rarity === 'SR' || card.rarity === 'SSR' || card.rarity === 'UR') srPlus += 1;
    if (card.rarity === 'SSR' || card.rarity === 'UR') ssrPlus += 1;
    if (card.rarity === 'UR') ur += 1;
    if (card.isFoil) foil += 1;
    if (namesake || card.namesake) namesakeCount += 1;
    eraCounts[card.eraId] = (eraCounts[card.eraId] ?? 0) + 1;
    regionCounts[card.regionId] = (regionCounts[card.regionId] ?? 0) + 1;
    if (card.isFamous && card.famousId) {
      const stageBit =
        card.famousStage === 0 ? 1 : card.famousStage === 1 ? 2 : card.famousStage === 2 ? 4 : 0;
      famousStageMask[card.famousId] = (famousStageMask[card.famousId] ?? 0) | 8 | stageBit;
    }
  }

  return {
    version: 1,
    totalEver,
    srPlus,
    ssrPlus,
    ur,
    foil,
    namesakeCount,
    eraCounts,
    regionCounts,
    famousStageMask
  };
}

/** 老存档首次升级时一次性从历史卡片构建 EverStats */
export function buildEverStatsFromCards(
  allEverCards: Iterable<PersonCard>,
  cardMeta?: Record<string, CardMeta>
): EverStats {
  const base = createEmptyEverStats();
  const items: Array<{ card: PersonCard; namesake?: string }> = [];
  for (const card of allEverCards) {
    items.push({ card, namesake: cardMeta?.[card.id]?.namesake ?? card.namesake });
  }
  const built = addCardsToEverStats(base, items);
  if (cardMeta) {
    let metaNamesakes = 0;
    for (const m of Object.values(cardMeta)) {
      if (m?.namesake) metaNamesakes += 1;
    }
    if (metaNamesakes > built.namesakeCount) {
      built.namesakeCount = metaNamesakes;
    }
  }
  return built;
}

export function countFamousStagesFromStats(stats: EverStats): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, mask] of Object.entries(stats.famousStageMask)) {
    const stages = (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
    if (stages > 0) out[id] = stages;
  }
  return out;
}

export function evaluateHiddenBondsFromStats(stats: EverStats): HiddenBondStatus[] {
  return HIDDEN_BONDS.map((b) => {
    const ownedCount = b.members.filter((m) => (stats.famousStageMask[m] ?? 0) > 0).length;
    return {
      ...b,
      ownedCount,
      unlocked: ownedCount === b.members.length
    };
  });
}

export function evaluateHiddenBonds(allEverCards: PersonCard[]): HiddenBondStatus[] {
  const ownedFamous = new Set(
    allEverCards.filter((c) => c.isFamous && c.famousId).map((c) => c.famousId as string)
  );
  return HIDDEN_BONDS.map((b) => {
    const ownedCount = b.members.filter((m) => ownedFamous.has(m)).length;
    return {
      ...b,
      ownedCount,
      unlocked: ownedCount === b.members.length
    };
  });
}

/** 计算每位历史名人已收集的阶段数（1~3） */
export function countFamousStages(allEverCards: PersonCard[]): Record<string, number> {
  const map = new Map<string, Set<number>>();
  for (const c of allEverCards) {
    if (!c.isFamous || !c.famousId || c.famousStage === undefined) continue;
    let s = map.get(c.famousId);
    if (!s) {
      s = new Set();
      map.set(c.famousId, s);
    }
    s.add(c.famousStage);
  }
  const out: Record<string, number> = {};
  for (const [id, set] of map.entries()) out[id] = set.size;
  return out;
}

function getUniqueRegionCount(cards: PersonCard[]): number {
  return new Set(cards.map((c) => c.regionId)).size;
}

function getMaxRegionCount(cards: PersonCard[]): number {
  const counts: Record<string, number> = {};
  for (const c of cards) {
    counts[c.regionId] = (counts[c.regionId] || 0) + 1;
  }
  return Object.values(counts).reduce((m, v) => Math.max(m, v), 0);
}

function getUniqueEraCount(cards: PersonCard[]): number {
  return new Set(cards.map((c) => c.eraId)).size;
}

export const TROPHY_TRACKS: TrophyTrackDef[] = [
  {
    id: 'open',
    name: '开包不断',
    desc: '累计拆开的卡包总数',
    unit: '包',
    steps: [10, 50, 150, 400, 1000],
    evaluate: (s) => s.draws
  },
  {
    id: 'cards',
    name: '众生入册',
    desc: '图鉴累计收录过的人数',
    unit: '人',
    steps: [10, 50, 150, 400, 1000],
    evaluate: (_s, _c, all) => all.length
  },
  {
    id: 'level',
    name: '步步高升',
    desc: '提升你的收藏家等级',
    unit: '级',
    steps: [3, 10, 25, 50, 100],
    evaluate: (s) => s.level
  },
  {
    id: 'sr_count',
    name: '出类拔萃',
    desc: '收集 SR 及以上卡片',
    unit: '张',
    steps: [3, 15, 50, 120, 300],
    evaluate: (_s, _c, all) => all.filter((c) => ['SR', 'SSR', 'UR'].includes(c.rarity)).length
  },
  {
    id: 'ssr_count',
    name: '百万挑一',
    desc: '收集 SSR 及以上卡片（百亿前百万分之一）',
    unit: '张',
    steps: [1, 5, 15, 35, 80],
    evaluate: (_s, _c, all) => all.filter((c) => c.rarity === 'SSR' || c.rarity === 'UR').length
  },
  {
    id: 'ur_count',
    name: '亿里挑一',
    desc: '收集 UR 至臻卡片（百亿前亿分之一）',
    unit: '张',
    steps: [1, 3, 6, 12, 24],
    evaluate: (_s, _c, all) => all.filter((c) => c.rarity === 'UR').length
  },
  {
    id: 'foil_count',
    name: '异彩闪卡',
    desc: '收集带流光特效的异彩闪卡',
    unit: '张',
    steps: [1, 5, 15, 40, 100],
    evaluate: (_s, _c, all) => all.filter((c) => c.isFoil).length
  },
  {
    id: 'fusion_count',
    name: '合阶成器',
    desc: '在图鉴中完成融卡升阶的次数',
    unit: '次',
    steps: [1, 5, 15, 35, 80],
    evaluate: (s) => s.fusions ?? 0
  },
  {
    id: 'full_bio',
    name: '三阶全传',
    desc: '集齐同一历史名人的幼年·青年·巅峰三阶段',
    unit: '位',
    steps: [1, 3, 8, 18, 35],
    evaluate: (_s, _c, all) => Object.values(countFamousStages(all)).filter((n) => n >= 3).length
  },
  {
    id: 'hidden_cp',
    name: '青史佳话',
    desc: '点亮隐藏历史 CP / 双璧组合',
    unit: '组',
    steps: [1, 2, 4, 7, 10],
    evaluate: (_s, _c, all) => evaluateHiddenBonds(all).filter((b) => b.unlocked).length
  },
  {
    id: 'prehistoric',
    name: '寻根远古',
    desc: '抽到远古人类或早期先民',
    unit: '人',
    steps: [1, 5, 15, 30, 60],
    evaluate: (_s, _c, all) => all.filter((c) => c.eraId === 'prehistoric').length
  },
  {
    id: 'namesake',
    name: '同名之缘',
    desc: '用同名包遇见和你同名同姓的人',
    unit: '个',
    steps: [1, 5, 15, 24, 50],
    evaluate: (s) => Object.values(s.cardMeta).filter((m) => m.namesake).length
  },
  {
    id: 'eras',
    name: '纵览千年',
    desc: '遇见不同历史时期的人物',
    unit: '个时期',
    steps: [3, 6, 9, 11, 13],
    evaluate: (_s, _c, all) => getUniqueEraCount(all)
  },
  {
    id: 'regions',
    name: '走遍全国',
    desc: '收集来自不同地区的人物',
    unit: '个地区',
    steps: [3, 6, 9, 11, 12],
    evaluate: (_s, _c, all) => getUniqueRegionCount(all)
  },
  {
    id: 'hometown',
    name: '同乡满座',
    desc: '在同一地区累计遇见多人',
    unit: '人',
    steps: [5, 15, 40, 100, 200],
    evaluate: (_s, _c, all) => getMaxRegionCount(all)
  },
  {
    id: 'famous',
    name: '群星璀璨',
    desc: '遇见不同的真实历史名人',
    unit: '位',
    steps: [1, 10, 30, 80, 200],
    evaluate: (_s, _c, all) => new Set(all.filter((c) => c.isFamous && c.famousId).map((c) => c.famousId)).size
  }
];

export const GRADE_LABELS: Record<number, { name: string; color: string; bg: string }> = {
  0: { name: '未解锁', color: '#7f8899', bg: 'rgba(30,35,46,0.06)' },
  1: { name: '白银', color: '#5c6676', bg: 'rgba(92,102,118,0.12)' },
  2: { name: '天青', color: '#1b7c85', bg: 'rgba(85,191,198,0.18)' },
  3: { name: '紫晶', color: '#6b49c9', bg: 'rgba(139,92,246,0.14)' },
  4: { name: '鎏金', color: '#b57410', bg: 'rgba(229,178,68,0.22)' },
  5: { name: '七彩', color: '#c43b7a', bg: 'linear-gradient(135deg, rgba(255,107,157,0.2), rgba(244,192,89,0.22), rgba(88,180,209,0.2))' }
};

/** 奖杯各阶突破对应的当前等级升级门槛经验比例（30% / 50% / 80% / 120% / 200%） */
export const TROPHY_GRADE_XP_RATIOS: Record<TrophyGrade, number> = {
  1: 0.3,
  2: 0.5,
  3: 0.8,
  4: 1.2,
  5: 2.0
};

/** 隐藏组合与名人三阶全传达成奖励：100% 当前等级升级经验（保底直升 1 级） */
export const BOND_XP_RATIO = 1.0;
export const FULL_BIO_XP_RATIO = 1.0;

export interface FullBioStatus {
  famousId: string;
  name: string;
  eraLabel: string;
  occupation: string;
  rarity: 'SSR' | 'UR';
  bio?: string;
  stageMask: number;
  stageCount: number;
  unlocked: boolean;
}

export function evaluateFullBiosFromStats(stats: EverStats): FullBioStatus[] {
  const list: FullBioStatus[] = [];
  for (const [famousId, rawMask] of Object.entries(stats.famousStageMask)) {
    const stageMask = rawMask & 7;
    const stageCount = (stageMask & 1) + ((stageMask >> 1) & 1) + ((stageMask >> 2) & 1);
    if (stageCount <= 0 && (rawMask & 8) === 0) continue;
    const def: FamousPersonDef | undefined = famousDefOf(famousId);
    if (!def) continue;
    list.push({
      famousId,
      name: def.name.replace(/（[^）]*）/g, '').trim(),
      eraLabel: def.eraLabel,
      occupation: def.occupation,
      rarity: def.rarity,
      bio: def.bio,
      stageMask,
      stageCount: Math.max(1, stageCount),
      unlocked: stageMask === 7
    });
  }
  return list;
}

export function countUnclaimedMilestones(save: SaveState): {
  trophies: number;
  bonds: number;
  fullBios: number;
  total: number;
} {
  const stats = save.everStats ?? createEmptyEverStats();
  const trophiesList = evaluateTrophiesFromStats(save, stats);
  const claimedTrophies = save.claimedTrophyGrades ?? {};
  let trophies = 0;
  for (const t of trophiesList) {
    if (t.grade > (claimedTrophies[t.id] ?? 0)) trophies += 1;
  }

  const claimedBondSet = new Set(save.claimedBonds ?? []);
  let bonds = 0;
  for (const b of HIDDEN_BONDS) {
    if (!claimedBondSet.has(b.id) && b.members.every((m) => (stats.famousStageMask[m] ?? 0) > 0)) {
      bonds += 1;
    }
  }

  const claimedBioSet = new Set(save.claimedFullBios ?? []);
  let fullBios = 0;
  for (const [fid, mask] of Object.entries(stats.famousStageMask)) {
    if (((mask ?? 0) & 7) === 7 && !claimedBioSet.has(fid)) {
      fullBios += 1;
    }
  }

  return { trophies, bonds, fullBios, total: trophies + bonds + fullBios };
}

function evalStatTrack(trackId: string, save: SaveState, stats: EverStats): number {
  switch (trackId) {
    case 'open': return save.draws;
    case 'cards': return stats.totalEver;
    case 'level': return save.level;
    case 'sr_count': return stats.srPlus;
    case 'ssr_count': return stats.ssrPlus;
    case 'ur_count': return stats.ur;
    case 'foil_count': return stats.foil;
    case 'fusion_count': return save.fusions ?? 0;
    case 'full_bio': {
      let n = 0;
      for (const mask of Object.values(stats.famousStageMask)) {
        if ((mask & 7) === 7) n += 1;
      }
      return n;
    }
    case 'hidden_cp': {
      let n = 0;
      for (const b of HIDDEN_BONDS) {
        if (b.members.every((m) => (stats.famousStageMask[m] ?? 0) > 0)) n += 1;
      }
      return n;
    }
    case 'prehistoric': return stats.eraCounts.prehistoric ?? 0;
    case 'namesake': return stats.namesakeCount;
    case 'eras': {
      let n = 0;
      for (const v of Object.values(stats.eraCounts)) if ((v ?? 0) > 0) n += 1;
      return n;
    }
    case 'regions': {
      let n = 0;
      for (const v of Object.values(stats.regionCounts)) if ((v ?? 0) > 0) n += 1;
      return n;
    }
    case 'hometown': {
      let max = 0;
      for (const v of Object.values(stats.regionCounts)) if ((v ?? 0) > max) max = v ?? 0;
      return max;
    }
    case 'famous': return Object.keys(stats.famousStageMask).length;
    default: return 0;
  }
}

export function evaluateTrophiesFromStats(save: SaveState, stats: EverStats): TrophyProgress[] {
  return TROPHY_TRACKS.map((track) => {
    const current = evalStatTrack(track.id, save, stats);
    let grade: TrophyGrade | 0 = 0;
    let nextGoal: number | null = track.steps[0];

    for (let i = 0; i < track.steps.length; i++) {
      if (current >= track.steps[i]) {
        grade = (i + 1) as TrophyGrade;
        nextGoal = track.steps[i + 1] ?? null;
      } else {
        nextGoal = track.steps[i];
        break;
      }
    }

    return {
      id: track.id,
      name: track.name,
      desc: track.desc,
      steps: track.steps,
      current,
      grade,
      nextGoal,
      unit: track.unit
    };
  });
}

export function evaluateTrophies(
  save: SaveState,
  cards: PersonCard[] = [],
  allEverCards: PersonCard[] = cards
): TrophyProgress[] {
  if (save.everStats && isValidEverStats(save.everStats)) {
    return evaluateTrophiesFromStats(save, save.everStats);
  }
  return TROPHY_TRACKS.map((track) => {
    const current = track.evaluate(save, cards, allEverCards);
    let grade: TrophyGrade | 0 = 0;
    let nextGoal: number | null = track.steps[0];

    for (let i = 0; i < track.steps.length; i++) {
      if (current >= track.steps[i]) {
        grade = (i + 1) as TrophyGrade;
        nextGoal = track.steps[i + 1] ?? null;
      } else {
        nextGoal = track.steps[i];
        break;
      }
    }

    return {
      id: track.id,
      name: track.name,
      desc: track.desc,
      steps: track.steps,
      current,
      grade,
      nextGoal,
      unit: track.unit
    };
  });
}
