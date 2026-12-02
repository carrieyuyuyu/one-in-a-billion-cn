import { PersonCard, SaveState, TrophyGrade, TrophyProgress } from '../types/game';

interface TrophyTrackDef {
  id: string;
  name: string;
  desc: string;
  unit: string;
  steps: number[];
  evaluate: (save: SaveState, cards: PersonCard[]) => number;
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
    desc: '图鉴累计收集人数',
    unit: '人',
    steps: [10, 50, 150, 400, 1000],
    evaluate: (_s, cards) => cards.length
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
    evaluate: (_s, cards) => cards.filter((c) => ['SR', 'SSR', 'UR'].includes(c.rarity)).length
  },
  {
    id: 'ssr_count',
    name: '极稀有',
    desc: '收集 SSR 及以上卡片（前百万分之一）',
    unit: '张',
    steps: [1, 5, 15, 35, 80],
    evaluate: (_s, cards) => cards.filter((c) => c.rarity === 'SSR' || c.rarity === 'UR').length
  },
  {
    id: 'ur_count',
    name: '至臻',
    desc: '收集 UR 卡片（前亿分之一）',
    unit: '张',
    steps: [1, 3, 6, 12, 24],
    evaluate: (_s, cards) => cards.filter((c) => c.rarity === 'UR').length
  },
  {
    id: 'prehistoric',
    name: '寻根远古',
    desc: '抽到远古人类或早期先民',
    unit: '人',
    steps: [1, 5, 15, 30, 60],
    evaluate: (_s, cards) => cards.filter((c) => c.eraId === 'prehistoric').length
  },
  {
    id: 'eras',
    name: '穿越五千年',
    desc: '收集不同历史时期的人物',
    unit: '个时期',
    steps: [3, 6, 9, 11, 13],
    evaluate: (_s, cards) => getUniqueEraCount(cards)
  },
  {
    id: 'regions',
    name: '走遍全国',
    desc: '收集来自不同地区的人物',
    unit: '个地区',
    steps: [3, 6, 9, 11, 12],
    evaluate: (_s, cards) => getUniqueRegionCount(cards)
  },
  {
    id: 'hometown',
    name: '老乡会',
    desc: '同一地区累计收集多人',
    unit: '人',
    steps: [5, 15, 40, 100, 200],
    evaluate: (_s, cards) => getMaxRegionCount(cards)
  },
  {
    id: 'famous',
    name: '群星图鉴',
    desc: '集齐不同的真实历史人物',
    unit: '位',
    steps: [1, 5, 15, 30, 46],
    evaluate: (_s, cards) => new Set(cards.filter((c) => c.isFamous && c.famousId).map((c) => c.famousId)).size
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

export function evaluateTrophies(save: SaveState, cards: PersonCard[]): TrophyProgress[] {
  return TROPHY_TRACKS.map((track) => {
    const current = track.evaluate(save, cards);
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
