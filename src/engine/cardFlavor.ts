import { ERA_MAP } from '../data/eras';
import { AttributeKey, PersonCard } from '../types/game';
import { formatYearText } from './generator';
import { detectHistoricalEvent } from './universe';

export type HighlightTone = 'crimson' | 'cobalt' | 'emerald' | 'amber' | 'plum';

export interface CardHighlight {
  id: string;
  label: string;
  tone: HighlightTone;
  desc: string;
}

const DYNASTY_CUTS = [-221, 220, 581, 618, 907, 960, 1271, 1368, 1644, 1912, 1949];

function crossesDynasty(birthYear: number, endYear: number): number {
  if (birthYear < -10000) return 0;
  let count = 0;
  for (const cut of DYNASTY_CUTS) {
    if (birthYear < cut && endYear >= cut) count += 1;
  }
  return count;
}

const SINGLE_STAT_LABELS: Record<
  AttributeKey,
  { ordinary: string; high: string; desc: (val: number) => string; tone: HighlightTone }
> = {
  charm: {
    ordinary: '民间惊鸿',
    high: '绝代风华',
    desc: (val) => `相貌高达 ${val} 分，挤进全史前 1%，在同代人中格外耀眼。`,
    tone: 'plum'
  },
  mind: {
    ordinary: '布衣奇才',
    high: '天纵奇智',
    desc: (val) => `智力高达 ${val} 分，挤进全史前 1%，见识与悟性远超常人。`,
    tone: 'cobalt'
  },
  body: {
    ordinary: '天生神力',
    high: '钢筋铁骨',
    desc: (val) => `体质高达 ${val} 分，挤进全史前 1%，体格康健异于常人。`,
    tone: 'emerald'
  },
  luck: {
    ordinary: '天选福星',
    high: '鸿运当头',
    desc: (val) => `运气高达 ${val} 分，挤进全史前 1%，一生总能逢凶化吉。`,
    tone: 'amber'
  },
  fame: {
    ordinary: '名动一方',
    high: '声震寰宇',
    desc: (val) => `名气高达 ${val} 分，挤进全史前 1%，名字传遍四方。`,
    tone: 'crimson'
  },
  joy: {
    ordinary: '人间欢喜',
    high: '极乐心境',
    desc: (val) => `当下幸福指数 ${val} 分，内心充盈安乐。`,
    tone: 'amber'
  }
};

/**
 * 基于现有属性、寿命、时代背景推导出 1 枚最抓人的趣味印章（零存档改动）。
 */
export function getCardHighlight(card: PersonCard): CardHighlight | null {
  const isOrdinary = !card.isFamous && (card.rarity === 'N' || card.rarity === 'R');
  const endYear = card.isAlive ? 2026 : card.year + card.lifespan;
  const event = detectHistoricalEvent(card.eraId, card.currentYear, card.regionId);

  // 1. 临终一刻（已不在世、非婴幼儿、余生不足一年）
  if (!card.isAlive && card.remainingMonths !== null && card.remainingMonths <= 12 && card.ageMonths >= 24) {
    return {
      id: 'final_chapter',
      label: '最后一程',
      tone: 'crimson',
      desc: `此刻距离人生终点已不足一年（${card.remainingText}），眼前的心愿格外珍贵。`
    };
  }

  // 2. 单科奇才：N/R 卡出现前 1% 单科属性时反差感极强；SR/SSR/UR 仅在破百时突出展示
  const candidateKeys: AttributeKey[] = card.isFamous
    ? ['mind', 'charm', 'body', 'luck']
    : ['charm', 'mind', 'luck', 'body', 'fame'];
  let bestKey: AttributeKey | null = null;
  let bestScore = -1;
  for (const key of candidateKeys) {
    const val = card.attributes[key];
    const isTop1Pct = card.attributeRarity[key] !== 'N';
    if (isOrdinary ? isTop1Pct : val >= 115) {
      if (val > bestScore) {
        bestScore = val;
        bestKey = key;
      }
    }
  }
  if (bestKey) {
    const meta = SINGLE_STAT_LABELS[bestKey];
    return {
      id: `peak_${bestKey}`,
      label: isOrdinary ? meta.ordinary : meta.high,
      tone: meta.tone,
      desc: meta.desc(bestScore)
    };
  }

  // 3. 乱世乐天：处于危机年份或温饱/安危偏低，却依然高幸福
  const hardLife =
    event.crisis ||
    Boolean(card.happiness && (card.happiness.factors.needs < 38 || card.happiness.factors.safety < 38));
  if (hardLife && card.attributes.joy >= 72) {
    return {
      id: 'optimist',
      label: '乱世乐天',
      tone: 'amber',
      desc: `身处${event.crisis ? '动荡岁月中' : '清苦境遇里'}，幸福指数仍高达 ${card.attributes.joy} 分，难得的豁达心性。`
    };
  }

  // 4. 跨世见证：一生跨越朝代更迭
  const crossed = crossesDynasty(card.year, endYear);
  if (crossed >= 2) {
    return {
      id: 'three_dynasties',
      label: '三朝见证',
      tone: 'cobalt',
      desc: `生于 ${formatYearText(card.year)}，历经多次改朝换代，亲眼见证世事沧桑。`
    };
  }
  if (crossed === 1 && card.lifespan >= 40) {
    return {
      id: 'cross_era',
      label: '跨世之人',
      tone: 'cobalt',
      desc: `一生横跨两个时代节点，亲历旧制落幕与新世开启。`
    };
  }

  // 5. 长寿人瑞
  if (card.eraId === 'prehistoric' && card.lifespan >= 45) {
    return {
      id: 'ancient_elder',
      label: '远古长寿',
      tone: 'emerald',
      desc: `在极其严酷的史前环境中活到 ${card.totalLifeText}，堪称部落活化石。`
    };
  }
  if (card.year < 1912 && card.lifespan >= 75) {
    return {
      id: 'longevity_old',
      label: '古稀人瑞',
      tone: 'emerald',
      desc: `在古代医疗条件下活到 ${card.totalLifeText}，超越了绝大多数同代人。`
    };
  }
  if (card.year >= 1912 && card.lifespan >= 90) {
    return {
      id: 'longevity_modern',
      label: '期颐之寿',
      tone: 'emerald',
      desc: `一生寿享 ${card.totalLifeText}，跨越近一个世纪的漫长光阴。`
    };
  }

  // 6. 寒门笃学 / 聪慧灵童
  if (
    !card.isFamous &&
    card.careerContext?.family === 'subsistence' &&
    card.careerContext.education >= 1 &&
    card.attributes.mind >= 74
  ) {
    return {
      id: 'poor_scholar',
      label: '寒门笃学',
      tone: 'cobalt',
      desc: `虽出身${card.careerContext.familyLabel}，仍凭${card.careerContext.educationLabel}积累起过人见识。`
    };
  }
  if (card.ageMonths >= 36 && card.ageMonths < 144 && card.attributes.mind >= 82) {
    return {
      id: 'smart_child',
      label: '聪慧灵童',
      tone: 'plum',
      desc: `小小年纪智力便达 ${card.attributes.mind} 分，灵气逼人。`
    };
  }

  // 7. 人间欢喜
  if (card.attributes.joy >= 85) {
    return {
      id: 'pure_joy',
      label: '人间欢喜',
      tone: 'amber',
      desc: `当下幸福指数 ${card.attributes.joy} 分，这一刻过得称心如意。`
    };
  }

  return null;
}

/**
 * 此刻年份 + 历史背景注脚（同时服务普通卡与名人卡）
 */
export function getEraMomentLine(card: PersonCard): { yearPart: string; notePart: string; crisis: boolean } {
  const yearPart = formatYearText(card.currentYear);
  const event = detectHistoricalEvent(card.eraId, card.currentYear, card.regionId);
  const notePart =
    !card.isFamous && card.eraNote && card.eraNote !== '历史名人档案' && card.eraNote !== '世界知名大名人'
      ? card.eraNote
      : event.note;
  return { yearPart, notePart, crisis: event.crisis };
}

/**
 * 名人专属朱砂印章文字（2 字）
 */
export function getFamousSealText(card: PersonCard): string | null {
  if (!card.isFamous) return null;
  const era = ERA_MAP[card.eraId];
  if (era?.sealText) return era.sealText;
  return card.rarity === 'UR' ? '至臻' : '名士';
}

/**
 * 缩略卡展示用的简短朝代 + 职业标签
 */
export function getShortEraOcc(card: PersonCard): string {
  const eraShort = card.eraLabel.split('·')[0].trim();
  const rawOcc = card.occupation
    .replace(/^(幼婴|幼年|青年时期|晚年)\s*·\s*/, '')
    .replace(/^未来将成「([^」]+)」$/, '$1')
    .split('·')[0]
    .trim();
  const occShort = rawOcc.length > 6 ? `${rawOcc.slice(0, 6)}` : rawOcc;
  return `${eraShort} · ${occShort}`;
}

/**
 * 点击像素肖像时轮换冒出的短语气泡
 */
export function getPortraitBubbles(card: PersonCard, isHometown: boolean): string[] {
  const lines: string[] = [];

  if (card.namesake) {
    lines.push(`咦，你也叫「${card.namesake}」？`);
  }
  if (isHometown) {
    lines.push('听口音，咱们还是老乡呢！');
  }

  // 名人优先展示名言短句或阶段感言
  if (card.isFamous) {
    if (card.quote) {
      const shortQuote = card.quote.length > 22 ? `${card.quote.slice(0, 21)}…` : card.quote;
      lines.push(`「${shortQuote}」`);
    }
    if (card.famousStage === 0) {
      lines.push('这会儿我还小，往后的事哪晓得呢。');
    } else if (card.famousStage === 1) {
      lines.push('正值好年华，总得出去闯一闯！');
    } else {
      lines.push('回首半生风雨，倒也问心无愧。');
    }
  }

  // 婴幼儿专属拟声
  if (card.ageStage === 'infant') {
    return [
      ...lines,
      '咿咿呀呀~',
      '咯咯咯……抓住了你的手指！',
      '睁着圆眼睛好奇地打量着你',
      '打了个小小的哈欠，有点困啦'
    ];
  }

  // 儿童/少年
  if (card.ageStage === 'child' || card.ageStage === 'teen') {
    if (card.eraId === 'prehistoric') {
      lines.push('这块石头打水漂肯定很远！', '今晚火堆上的烤肉好香呀~');
    } else if (card.currentYear >= 1980) {
      lines.push('放学千万别留太多作业啊！', '今天的风吹着真舒服~');
    } else {
      lines.push('先生今天应该不会点我背书吧？', '等会儿去村口转转！');
    }
  } else {
    // 成年 / 老年：结合心境与时代
    const event = detectHistoricalEvent(card.eraId, card.currentYear, card.regionId);
    if (event.crisis) {
      lines.push('世道虽乱，日子总还得过下去。');
    }
    if (card.attributes.joy >= 75) {
      lines.push('今天心情不错，顺心事挺多！');
    } else if (card.attributes.joy <= 35) {
      lines.push('唉，喘口气歇会儿再忙吧。');
    } else {
      lines.push('平平安安过好眼下这一天就挺好。');
    }

    if (card.eraId === 'prehistoric') {
      lines.push('天快黑了，得把火塘看紧些。');
    } else if (card.currentYear >= 2000) {
      lines.push('忙完这阵子，一定好好犒劳自己。');
    } else if (card.currentYear >= 1949) {
      lines.push('一步一步往前奔，日子会越过越好。');
    } else {
      lines.push('看这天色，明儿怕是要变天咯。');
    }
  }

  if (card.talents.length > 0) {
    lines.push(`说起「${card.talents[0].name}」，我倒还真有两下子。`);
  }

  return Array.from(new Set(lines));
}
