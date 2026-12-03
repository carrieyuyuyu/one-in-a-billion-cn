import { PackDef, PackId } from '../types/game';

export const PACKS: PackDef[] = [
  {
    id: 'standard',
    name: '基础',
    subtitle: '100 亿中国人全历史',
    seal: '基础',
    theme: 'ink',
    rarityBadge: 'R',
    desc: '按真实人口比例从 100 亿中国人里抽一个人。等级越高，高稀有度概率越高。'
  },
  {
    id: 'rare',
    name: '稀有',
    subtitle: '不出 N 卡 · R 起步',
    seal: '稀有',
    theme: 'celadon',
    rarityBadge: 'SR',
    minRarity: 'SR',
    desc: '不会开出 N 卡：R 约 82%、SR 约 16%、SSR 约 1.6%、UR 约 0.16%。'
  },
  {
    id: 'famous',
    name: '名人',
    subtitle: '只出历史名人 · 1% UR',
    seal: '名人',
    theme: 'imperial_purple',
    rarityBadge: 'SSR',
    guaranteedFamous: true,
    minRarity: 'SSR',
    desc: '只出历史名人，可能是他们的幼年、青年或巅峰时刻；稀有度随人生阶段变化，1% 概率直接遇到 UR。'
  },
  {
    id: 'gold',
    name: '黄金',
    subtitle: '必出 SSR 名人 · 5% UR',
    seal: '黄金',
    theme: 'gilt',
    rarityBadge: 'UR',
    guaranteedFamous: true,
    minRarity: 'SSR',
    desc: '必出 SSR 以上的历史名人，5% 概率为 UR。'
  },
  {
    id: 'prehistoric',
    name: '远古',
    subtitle: '元谋人 · 北京猿人 · 部落时代',
    seal: '远古',
    theme: 'ochre',
    rarityBadge: 'SR',
    eraFilter: ['prehistoric', 'xia_shang_zhou'],
    famousRateBoost: 0.22,
    desc: '只抽西周以前出生的先民，从旧石器时代到夏商周。'
  },
  {
    id: 'namesake',
    name: '同名',
    subtitle: '随机找到一个历史上和你同名同姓的人',
    seal: '同名',
    theme: 'plum',
    rarityBadge: 'SR',
    desc: '输入一个名字，从五千年里找一个和你同名同姓的人；若与历史名人同名，还有机会遇到本人。'
  }
];

export const PACK_MAP: Record<PackId, PackDef> = Object.fromEntries(
  PACKS.map((p) => [p.id, p])
) as Record<PackId, PackDef>;

/** 集市开放的最低等级 */
export const MARKET_UNLOCK_LEVEL = 2;

/** 集市各卡包槽位的解锁等级 */
export const MARKET_PACK_UNLOCK_LEVEL: Record<PackId, number> = {
  standard: 1,
  rare: 2,
  prehistoric: 3,
  famous: 5,
  gold: 8,
  namesake: 2
};

export function marketUnlockLevelFor(packId: PackId): number {
  return MARKET_PACK_UNLOCK_LEVEL[packId] ?? MARKET_UNLOCK_LEVEL;
}

/** 获取本次升级区间内新解锁的权益说明 */
export function getLevelUnlockNotes(fromLevel: number, toLevel: number): string[] {
  const notes: string[] = [];
  if (fromLevel < MARKET_UNLOCK_LEVEL && toLevel >= MARKET_UNLOCK_LEVEL) {
    notes.push('集市已开放，可免费领取「稀有包」');
  }
  const extraPacks: Array<{ packId: PackId; label: string }> = [
    { packId: 'namesake', label: '同名包' },
    { packId: 'prehistoric', label: '远古包' },
    { packId: 'famous', label: '名人包' },
    { packId: 'gold', label: '黄金包' }
  ];
  for (const item of extraPacks) {
    const req = MARKET_PACK_UNLOCK_LEVEL[item.packId];
    if (fromLevel < req && toLevel >= req) {
      notes.push(`集市解锁「${item.label}」`);
    }
  }
  return notes;
}
