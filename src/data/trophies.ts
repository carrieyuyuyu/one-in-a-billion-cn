import { PersonCard, SaveState, TrophyGrade, TrophyProgress } from '../types/game';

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
  }
];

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
    name: '开包达人',
    desc: '累计开启卡包数量',
    unit: '包',
    steps: [10, 50, 150, 400, 1000],
    evaluate: (s) => s.draws
  },
  {
    id: 'cards',
    name: '人物收藏',
    desc: '图鉴累计收录人数',
    unit: '人',
    steps: [10, 50, 150, 400, 1000],
    evaluate: (_s, _c, all) => all.length
  },
  {
    id: 'level',
    name: '等级提升',
    desc: '玩家等级成长',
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
    name: '极稀有',
    desc: '收集 SSR 及以上卡片（前百万分之一）',
    unit: '张',
    steps: [1, 5, 15, 35, 80],
    evaluate: (_s, _c, all) => all.filter((c) => c.rarity === 'SSR' || c.rarity === 'UR').length
  },
  {
    id: 'ur_count',
    name: '至臻',
    desc: '收集 UR 卡片（前亿分之一）',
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
    name: '融卡炼金',
    desc: '在图鉴中完成融卡升阶次数',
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
    name: '同名',
    desc: '用同名包找到同名同姓的人',
    unit: '个',
    steps: [1, 5, 15, 24, 50],
    evaluate: (s) => Object.values(s.cardMeta).filter((m) => m.namesake).length
  },
  {
    id: 'eras',
    name: '穿越五千年',
    desc: '收集不同历史时期的人物',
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
    name: '老乡会',
    desc: '同一地区累计收集多人',
    unit: '人',
    steps: [5, 15, 40, 100, 200],
    evaluate: (_s, _c, all) => getMaxRegionCount(all)
  },
  {
    id: 'famous',
    name: '群星图鉴',
    desc: '集齐不同的真实历史人物',
    unit: '位',
    steps: [1, 5, 15, 30, 46],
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

export function evaluateTrophies(
  save: SaveState,
  cards: PersonCard[],
  allEverCards: PersonCard[] = cards
): TrophyProgress[] {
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
