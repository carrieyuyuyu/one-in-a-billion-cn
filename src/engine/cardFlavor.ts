import { ERA_MAP } from '../data/eras';
import { getCareerProfile } from '../data/occupationModel';
import { AttributeKey, PersonCard, RegionId } from '../types/game';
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
  {
    ordinary: string;
    high: string;
    descOrdinary: (val: number) => string;
    descHigh: (val: number) => string;
    tone: HighlightTone;
  }
> = {
  charm: {
    ordinary: '民间惊鸿',
    high: '绝代风华',
    descOrdinary: (val) => `相貌 ${val} 分，稳居百亿人前 1%。虽是寻常出身，走在街市上也叫人忍不住多看两眼。`,
    descHigh: (val) => `相貌高达 ${val} 分，风姿出众，放在哪一代人里都格外打眼。`,
    tone: 'plum'
  },
  mind: {
    ordinary: '布衣奇才',
    high: '天纵奇智',
    descOrdinary: (val) => `智力 ${val} 分，挤进百亿人前 1%。哪怕身在布衣，这份灵光和悟性也藏不住。`,
    descHigh: (val) => `智力高达 ${val} 分，看事透亮，脑子转得比同代人快上好几拍。`,
    tone: 'cobalt'
  },
  body: {
    ordinary: '天生神力',
    high: '钢筋铁骨',
    descOrdinary: (val) => `体质 ${val} 分，百亿人前 1% 的硬朗底子，干重活、赶远路都不在话下。`,
    descHigh: (val) => `体质高达 ${val} 分，筋骨格外扎实，风吹日晒也难不倒。`,
    tone: 'emerald'
  },
  luck: {
    ordinary: '天选福星',
    high: '鸿运当头',
    descOrdinary: (val) => `运气 ${val} 分，占着百亿人前 1% 的好兆头，遇事总能歪打正着、逢凶化吉。`,
    descHigh: (val) => `运气高达 ${val} 分，一生常有巧合相助，走到哪儿都像带了点顺风。`,
    tone: 'amber'
  },
  fame: {
    ordinary: '名动一方',
    high: '声震寰宇',
    descOrdinary: (val) => `名气 ${val} 分，挤进百亿人前 1%。虽未名垂青史，在十里八乡也是响当当的人物。`,
    descHigh: (val) => `名气高达 ${val} 分，名字传得极远，好几代人都听过这名字的故事。`,
    tone: 'crimson'
  },
  joy: {
    ordinary: '人间欢喜',
    high: '极乐心境',
    descOrdinary: (val) => `此刻幸福指数 ${val} 分，心里敞亮，眼下的日子过得挺顺心。`,
    descHigh: (val) => `此刻幸福指数高达 ${val} 分，难得这样由内而外的松弛和满足。`,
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
      desc: `此刻离人生终点只剩不到一年（${card.remainingText}），眼前念叨的心愿格外让人心软。`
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
      desc: isOrdinary ? meta.descOrdinary(bestScore) : meta.descHigh(bestScore)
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
      desc: `身在${event.crisis ? '不太平的年头' : '清苦的日子里'}，幸福指数仍有 ${card.attributes.joy} 分，这份豁达实在难得。`
    };
  }

  // 4. 跨世见证：一生跨越朝代更迭
  const crossed = crossesDynasty(card.year, endYear);
  if (crossed >= 2) {
    return {
      id: 'three_dynasties',
      label: '三朝见证',
      tone: 'cobalt',
      desc: `生于 ${formatYearText(card.year)}，亲眼看过几回改朝换代，一辈子装下了好几段历史。`
    };
  }
  if (crossed === 1 && card.lifespan >= 40) {
    return {
      id: 'cross_era',
      label: '跨世之人',
      tone: 'cobalt',
      desc: `一生跨过时代的分水岭，见过旧日子收尾，也看过新世道开场。`
    };
  }

  // 5. 长寿人瑞
  if (card.eraId === 'prehistoric' && card.lifespan >= 45) {
    return {
      id: 'ancient_elder',
      label: '远古长寿',
      tone: 'emerald',
      desc: `在艰难的史前岁月里活到 ${card.totalLifeText}，在部落里绝对是见多识广的老前辈。`
    };
  }
  if (card.year < 1912 && card.lifespan >= 75) {
    return {
      id: 'longevity_old',
      label: '古稀人瑞',
      tone: 'emerald',
      desc: `在古代缺医少药的年代活到 ${card.totalLifeText}，熬过了绝大多数同龄人。`
    };
  }
  if (card.year >= 1912 && card.lifespan >= 90) {
    return {
      id: 'longevity_modern',
      label: '期颐之寿',
      tone: 'emerald',
      desc: `一生走过 ${card.totalLifeText}，几乎亲历了整整一个世纪的世事变迁。`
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
      desc: `出身${card.careerContext.familyLabel}，却靠着${card.careerContext.educationLabel}一点点攒出过人的见识。`
    };
  }
  if (card.ageMonths >= 36 && card.ageMonths < 144 && card.attributes.mind >= 82) {
    return {
      id: 'smart_child',
      label: '聪慧灵童',
      tone: 'plum',
      desc: `年纪不大，智力就已经有 ${card.attributes.mind} 分，眼神里透着机灵劲儿。`
    };
  }

  // 7. 人间欢喜
  if (card.attributes.joy >= 85) {
    return {
      id: 'pure_joy',
      label: '人间欢喜',
      tone: 'amber',
      desc: `此刻幸福指数 ${card.attributes.joy} 分，这阵子过得称心又踏实。`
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

function pickStable(pool: readonly string[], seed: number): string {
  return pool[Math.abs(seed) % pool.length];
}

const HOMETOWN_GREETINGS: Partial<Record<RegionId, string>> = {
  jiangnan: '听你口音像江南老乡，得空一起喝盏茶呀！',
  bashu: '老乡！快坐下摆会儿龙门阵嘛。',
  dongbei: '哎呀老乡，咱那旮沓的人见着就亲切！',
  lingnan: '原来是老乡呀，得闲一起饮茶！',
  guanzhong: '听口音咱是老乡，进屋喝碗热茶聊两句！',
  zhongyuan: '听口音咱们还是老乡呢，真中！',
  qilu: '老乡见老乡，难得在人海里碰上！',
  yanzhao: '原来是老乡呀，这缘分可真巧！',
  jingchu: '老乡！外头风大，歇会儿再走嘛。',
  xibei: '老乡！远道而来，先喝口热茶歇歇脚。',
  yungui: '老乡呀，难得听见这么亲切的口音！',
  gangaotai: '原来是老乡呀，听着口音就觉得亲切！'
};

function vocationBubble(card: PersonCard, seed: number): string | null {
  const isPrehistoric = card.eraId === 'prehistoric';
  const isModern = card.currentYear >= 1980;
  const isMidModern = card.currentYear >= 1949 && card.currentYear < 1980;

  if (isPrehistoric) {
    return pickStable(
      [
        '风向变了，待会儿顺风去林子边转转。',
        '刚磨好的石片挺趁手，今天运气应该不差。',
        '天快黑了，得把火塘里的火星看紧些。',
        '山谷里那片野果快熟了，明早叫上大伙去摘。'
      ],
      seed
    );
  }

  const profile = getCareerProfile(card.occupation, card.occupationCategory);
  const vocation = profile?.vocation;

  if (card.occupation.startsWith('退休')) {
    return pickStable(
      [
        '退下来反倒清闲了，早上遛个弯挺舒坦。',
        '忙了大半辈子，如今喝茶看报就挺好。',
        '人老了不图别的，身子硬朗比啥都强。'
      ],
      seed
    );
  }

  if (vocation === 'farmer') {
    return pickStable(
      isModern
        ? ['看这天色，这两天得把地里的活赶紧拾掇完。', '庄稼长势不错，今年应该能卖个好价钱。']
        : ['看这云脚，明儿说不定要落雨，得早点收场。', '地里的苗刚出齐，天公作美就能多打几斗粮。', '趁天还没黑透，把农具归置好再歇。'],
      seed
    );
  }
  if (vocation === 'merchant') {
    return pickStable(
      isModern
        ? ['今天客流还不错，晚上盘完账早点收摊。', '做买卖图个回头客，货实在人家才认你。', '刚才那位顾客砍价砍得我差点倒贴，好在成交了！']
        : ['今儿市集上人挺旺，这批货应该走得动。', '算盘拨了半天，今年账面总算有盈余。', '客官里边请，刚出炉的新鲜货色！', '刚才那位客官砍价砍得我算盘珠子都快飞了。'],
      seed
    );
  }
  if (vocation === 'craft') {
    return pickStable(
      [
        '这活儿急不得，差一毫厘手感就不对。',
        '干了一天手上全是茧子，不过看着成品心里踏实。',
        '火候刚到点儿，这一件保准漂亮。',
        '东家这回可别临交货又改花样了！'
      ],
      seed
    );
  }
  if (vocation === 'doctor') {
    return pickStable(
      isModern
        ? ['刚看完一轮门诊，喝口热水缓一缓。', '天凉了，出门记得多添件衣服别着凉。', '少熬夜多喝热水，真不是敷衍你！']
        : ['这味药得文火慢煎，火大了药性就散了。', '换季容易感风寒，夜里可得盖好被子。', '脉象还算平稳，好好将养几日便无大碍。'],
      seed
    );
  }
  if (vocation === 'scholar') {
    const isStudent = profile?.category === 'study';
    return pickStable(
      isModern
        ? isStudent
          ? ['这篇稿子改到第三遍了，总算顺眼了些。', '泡杯热茶，趁安静再多看几页书。', '舍友嘴上说没复习，结果考得比谁都高！']
          : ['这篇稿子改到第三遍了，总算顺眼了些。', '泡杯热茶，趁安静再多看几页书。', '把手头这批讲义理顺了，明天讲起来更有底气。']
        : ['灯油快见底了，看完这一卷就歇息。', '这句注疏翻了三遍，今儿总算读通了。', '窗外雨声正好，最适合静下心写两笔字。', '同窗昨晚说没看书，今早背得比谁都溜！'],
      seed
    );
  }
  if (vocation === 'official') {
    return pickStable(
      isModern
        ? ['手头这批材料核对完，今儿就能准点下班。', '事儿虽杂，一件件理顺了心里就不慌。', '眼看要下班了，千万别临时拉会啊！']
        : ['案头文书堆成山，批完这几份才好歇口气。', '公门里办事，最要紧的是把账目分毫核准。'],
      seed
    );
  }
  if (vocation === 'military') {
    return pickStable(
      isModern
        ? ['刚出完早操，浑身热乎着呢！', '站好这一班岗，心里就踏实。']
        : ['夜里风硬，巡完这一圈就能去烤烤火。', '铠甲擦亮些，明早点卯可不能出岔子。', '边关今夜静得很，盼着一直这么太平。'],
      seed
    );
  }
  if (vocation === 'water' || vocation === 'traveler') {
    return pickStable(
      isModern
        ? ['跑完这一趟刚好赶上晚饭，路上顺顺当当。', '走南闯北久了，哪儿的早点好吃我门儿清。']
        : ['今儿江面风平浪静，顺水行船省了不少力。', '走南闯北这些年，最想念的还是老家那口热汤。', '趁天亮早点起程，天黑前准能赶到前头驿站。'],
      seed
    );
  }
  if (vocation === 'artist') {
    return pickStable(
      isModern
        ? ['刚才那一瞬间突然有灵感了，赶紧记下来！', '练了一下午基本功，手酸但心里痛快。']
        : ['调了半天色，这一笔总算画出点神韵了。', '今晚台下人多，上场前再把曲调顺一遍。'],
      seed
    );
  }
  if (vocation === 'office') {
    return pickStable(
      isModern
        ? [
            '手头这个难题刚跑通，现在谁也别碰它！',
            '忙归忙，午休眯二十分钟又能满血复活。',
            '下班路上顺手买点水果带回去。',
            '眼看快周五下班了，千万别临时改需求啊！'
          ]
        : ['案头账册和图纸核对完，心里才算有底。', '把这道流程理顺了，干活才踏实。'],
      seed
    );
  }
  if (vocation === 'industry') {
    const isAncientConstruction = !isModern && !isMidModern && (profile?.category === 'construction' || card.currentYear < 1860);
    return pickStable(
      isAncientConstruction
        ? ['榫卯严丝合缝，这梁柱站上几十年都不带晃的。', '砖瓦泥灰趁天晴多垒几行，落雨前得把屋顶盖严实。']
        : isModern
          ? ['工期紧归紧，安全帽和工序一样都不能含糊。', '这批活儿收完尾，晚上好好吃顿热乎饭。', '机器声听久了，哪颗螺丝松了光听音就晓得。']
          : isMidModern
            ? ['车间的活干利索了，心里特别有干劲！', '今天超额完成任务，晚上去食堂加个菜。']
            : ['机器声听久了，哪颗螺丝松了光听音就晓得。', '把这道工序守稳了，干活才踏实。'],
      seed
    );
  }
  if (vocation === 'religious') {
    return pickStable(
      ['心静下来，外头的喧嚣也就淡了。', '刚扫完院里的落叶，坐下喝杯清茶吧。'],
      seed
    );
  }

  return null;
}

function eraEasterEggBubble(card: PersonCard, seed: number): string | null {
  if (card.isFamous || card.ageStage === 'infant') return null;
  const y = card.currentYear;
  if (y >= -220 && y <= -207) return '统一斤两确实省心，赶集总算不用扛三杆秤了！';
  if (y >= -138 && y <= -87) return '听说张骞从西域带回的葡萄和胡桃，城里卖疯了！';
  if (y >= 208 && y <= 234) return '街口说书的又在讲赤壁借东风，听得我茶都凉了。';
  if (y >= 220 && y <= 580) return '前儿学名士穿木屐爬山，差点把脚崴了，还是草鞋实在。';
  if (y >= 713 && y <= 755) {
    return pickStable(
      ['刚才酒肆里那位大醉的诗客，写完诗把酒钱又赊账啦？', '长安房租年年涨，幸亏胡饼还算实在！'],
      seed
    );
  }
  if (y >= 800 && y <= 846) return '连巷口挑夫都在哼白乐天的新诗，我也背会了两句！';
  if (y >= 1060 && y <= 1101) return '听说苏学士新琢磨了个慢火炖肉的法子，改天在家试试！';
  if (y >= 1024 && y <= 1279) return '手里攒了几张交子，可千万别印太多贬值了啊。';
  if (y >= 1592 && y <= 1644) {
    return pickStable(
      ['城南书铺新上了孙悟空那本话本，借书都排到巷口了！', '新种的番薯真顶饱，烤起来甜丝丝的！'],
      seed
    );
  }
  if (y >= 1791 && y <= 1850) return '听说《红楼梦》后四十回续全了，攒几吊钱去租来看看。';
  if (y >= 1912 && y <= 1936) return '报童喊得嗓子都哑了，巷口都在追新出的报纸连载。';
  if (y >= 1977 && y <= 1979) return '听说恢复高考了，夜里煤油灯下好多人在啃课本呢！';
  if (y >= 1980 && y <= 1989) {
    return pickStable(
      ['借来的磁带卷进卡座里了，快拿支铅笔卷回来！', '盼着凑齐“三转一响”，那才叫体面！'],
      seed
    );
  }
  if (y >= 1990 && y <= 1997) {
    return pickStable(
      ['周二下午电视又出大彩条了，出去找大伙玩吧！', '巷口录像厅今晚放新片，吃完晚饭赶紧去占座！'],
      seed
    );
  }
  if (y >= 1998 && y <= 1999) {
    return pickStable(
      ['晚上八点放《还珠格格》，收完摊得赶紧往家赶！', '周二下午电视又出大彩条了，出去找大伙玩吧！'],
      seed
    );
  }
  if (y >= 2005 && y <= 2008) {
    return pickStable(
      ['MP3 内存又满了，删哪首歌好呢……', '刚学会用 QQ 挂太阳，下班先登上去看看！'],
      seed
    );
  }
  if (y >= 2009 && y <= 2012) {
    return pickStable(
      ['定好闹钟半夜起来去好友菜地偷菜，可别睡过头！', 'MP3 内存又满了，删哪首歌好呢……'],
      seed
    );
  }
  if (y >= 2013 && y <= 2019) return '双十一零点手速慢了一秒，购物车又没抢到！';
  if (y >= 2020) {
    return pickStable(
      ['今晚绝对十二点前睡，绝不再刷手机了（大概）。', '外卖凑满减凑了半天，算完发现多花了五块。', '刚说要早睡，结果刷着刷着又快两点了。'],
      seed
    );
  }
  return null;
}

/**
 * 点击像素肖像时轮换冒出的短语气泡（只反映人物当下状态，不剧透未来结局）
 */
export function getPortraitBubbles(card: PersonCard, isHometown: boolean): string[] {
  // 婴幼儿专属拟声（按月龄细化，不混入名言、老乡寒暄等成人台词）
  if (card.ageStage === 'infant') {
    if (card.ageMonths <= 6) {
      return [
        '咿咿呀呀……',
        '咯咯咯……紧紧抓住了你的手指！',
        '睁着圆眼睛好奇地打量着你',
        '打了个小小的奶嗝，眼皮直打架'
      ];
    }
    if (card.ageMonths <= 15) {
      return [
        '啊啊……哒哒！（冲你伸出两只小手）',
        '咯咯咯……摇摇晃晃想站起来给你看！',
        '盯着你手里的东西，眼睛亮晶晶的',
        '拍着小手乐个不停，露出两颗小乳牙'
      ];
    }
    return [
      '抱抱！还要出去看小鸟！',
      '咯咯笑个不停，拉着你的衣角晃呀晃',
      '指着天上激动地喊：看！飞飞！',
      '揉了揉眼睛，好像有点困啦'
    ];
  }

  const lines: string[] = [];
  const seed = Math.abs(card.personId * 31 + card.ageMonths * 17);

  if (card.namesake) {
    lines.push(`咦，你也叫「${card.namesake}」？真巧！`);
  }
  if (isHometown) {
    lines.push(HOMETOWN_GREETINGS[card.regionId] ?? '听口音，咱们还是老乡呢！');
  }

  // 名人优先展示名言短句或阶段感言
  if (card.isFamous) {
    if (card.quote) {
      const shortQuote = card.quote.length > 24 ? `${card.quote.slice(0, 23)}…` : card.quote;
      lines.push(`「${shortQuote}」`);
    }
    if (card.famousStage === 0) {
      lines.push(
        pickStable(
          [
            '这会儿我还小，往后的事哪晓得呢。',
            '外面的世界听说很大，等我长大了一定去看看。',
            '今儿先玩个痛快，大人们操心的事以后再说！'
          ],
          seed
        )
      );
    } else if (card.famousStage === 1) {
      lines.push(
        pickStable(
          [
            '正值好年华，总得出去闯一闯！',
            '心里攒着一股劲儿，想做出点像样的事来。',
            '趁年轻多走几步路，总不会白走。'
          ],
          seed + 3
        )
      );
    } else {
      lines.push(
        pickStable(
          [
            '走过这么多路，回头看倒也问心无愧。',
            '手头的事还没做完，能多留一点是一点。',
            '风雨见多了，如今反倒能静下心喝杯茶了。'
          ],
          seed + 7
        )
      );
    }
  }

  // 儿童 / 少年
  if (card.ageStage === 'child' || card.ageStage === 'teen') {
    if (card.eraId === 'prehistoric') {
      lines.push(
        pickStable(
          ['这块石头打水漂肯定能漂好远！', '今晚火堆上的烤肉好香呀！', '刚才在溪边摸到一只大螃蟹！'],
          seed
        ),
        pickStable(['等我再长高点，也要跟着大人们去打猎。', '山坡那边新结了一串酸甜野果！'], seed + 5)
      );
    } else if (card.currentYear >= 2005) {
      lines.push(
        pickStable(
          ['放学千万别留太多作业啊！', '今天的风吹着真舒服，不想回家写卷子。', '周末一定要和好朋友出去玩个痛快！'],
          seed
        ),
        pickStable(['刚才路过小卖部，好想买根冰棍。', '等放假我要把想看的动画一口气刷完！'], seed + 5)
      );
    } else if (card.currentYear >= 1980) {
      lines.push(
        pickStable(
          ['放学去巷口弹玻璃珠，今天准能赢！', '今晚六点半可千万别停电，我要看动画片！', '兜里攒了五毛钱，待会儿去买包干脆面。'],
          seed
        ),
        pickStable(['今天的风真舒服，骑车兜两圈再回家。', '这本借来的武侠小说，今晚怎么也得看完！'], seed + 5)
      );
    } else if (card.currentYear >= 1949) {
      lines.push(
        pickStable(
          ['听说晚上大队部放露天电影，早点去占座！', '放学在操场跳皮筋丢沙包，玩得满头大汗。', '刚攒够两毛钱，想去小人书摊租本连环画。'],
          seed
        ),
        pickStable(['今天的太阳真暖和，滚着铁环一路跑回家！', '把课本包好新书皮，心里美滋滋的。'], seed + 5)
      );
    } else {
      lines.push(
        pickStable(
          ['先生今天应该不会点我背书吧？', '等会儿去村口槐树下找大伙玩！', '货郎摇着拨浪鼓进巷子了，好想凑去看看。'],
          seed
        ),
        pickStable(['刚在河边抓了只叫声最响的大蝈蝈！', '盼着赶集那天能吃上一串糖葫芦。'], seed + 5)
      );
    }
  } else {
    // 成年 / 老年：结合职业、心境与时代（只看当下，不看结局）
    const occLine = vocationBubble(card, seed);
    if (occLine) lines.push(occLine);

    const eraEgg = eraEasterEggBubble(card, seed);
    if (eraEgg) lines.push(eraEgg);

    const event = detectHistoricalEvent(card.eraId, card.currentYear, card.regionId);
    if (event.crisis) {
      lines.push(
        pickStable(
          ['世道虽不太平，日子总还得接着过。', '外头风声紧，一家人平平安安聚在一块就知足了。', '咬咬牙熬过这阵子，总会好起来的。'],
          seed + 2
        )
      );
    }

    if (card.happiness && card.happiness.factors.comfort < 28) {
      lines.push(
        pickStable(['这阵子身子有点乏，想早点歇一歇。', '干活悠着点儿，身子骨还是得顾着。'], seed + 4)
      );
    } else if (card.attributes.joy >= 75) {
      lines.push(
        pickStable(
          ['今儿心情不错，顺心事还挺多！', '晒着太阳喝口热茶，觉得这日子挺美的。', '难得这么松快，晚上给自己加个好菜！'],
          seed + 4
        )
      );
    } else if (card.attributes.joy <= 35) {
      lines.push(
        pickStable(
          ['唉，先喘口气歇会儿再接着忙吧。', '这阵子操心的事多了点，慢慢捋顺总会好的。', '天黑前能吃口热乎饭，心里就踏实些。'],
          seed + 4
        )
      );
    } else {
      lines.push(
        pickStable(
          ['平平安安过好眼下这一天就挺好。', '不求大富大贵，图个心里踏实。', '忙完手头这点事，晚上早些歇着。'],
          seed + 4
        )
      );
    }

    if (card.eraId !== 'prehistoric') {
      if (card.currentYear >= 2010) {
        lines.push(
          pickStable(
            ['忙完这阵子，一定好好犒劳自己。', '今天天气真不错，趁闲绕远路走走吧。', '手机里存了好几家小馆子，周末得去尝尝。'],
            seed + 9
          )
        );
      } else if (card.currentYear >= 2000) {
        lines.push(
          pickStable(
            ['忙完这阵子，一定好好犒劳自己。', '今天天气真不错，趁闲绕远路走走吧。', '街角新开了几家小馆子，周末得去尝尝。'],
            seed + 9
          )
        );
      } else if (card.currentYear >= 1980) {
        lines.push(
          pickStable(
            ['街上变化真快，一年一个新模样。', '趁着有干劲，日子肯定能越过越红火。', '晚上听听收音机，唠唠家常挺舒坦。'],
            seed + 9
          )
        );
      } else if (card.currentYear >= 1949) {
        lines.push(
          pickStable(
            ['一步一步往前奔，日子会越过越好。', '大伙齐心把活干完，心里亮堂着呢。'],
            seed + 9
          )
        );
      } else {
        lines.push(
          pickStable(
            ['看这天色，明儿怕是要变天咯。', '街坊邻里凑一块儿唠两句，一天就这么过去了。', '晚风挺凉快，搬条凳子到院里坐会儿。'],
            seed + 9
          )
        );
      }
    }
  }

  // 反差属性小彩蛋（仅限非史前成年/老年普通人，避免幼童或远古人出戏）
  const isAdultOrElder = card.ageStage === 'adult' || card.ageStage === 'elder';
  if (!card.isFamous && card.eraId !== 'prehistoric' && isAdultOrElder && (card.rarity === 'N' || card.rarity === 'R')) {
    if (card.attributeRarity.charm !== 'N') {
      lines.push(
        pickStable(
          ['嘿嘿，街坊总夸我生得眉清目秀。', '媒婆这月都来三趟了，门槛快踩平咯。'],
          seed
        )
      );
    } else if (card.attributeRarity.mind !== 'N') {
      lines.push(
        pickStable(
          ['旁的本事不敢说，遇事动脑筋我倒不怵。', '大伙总说我鬼点子多，其实也就多想了两步。'],
          seed
        )
      );
    } else if (card.attributeRarity.luck !== 'N') {
      lines.push('说来也巧，我这人打小运气就不错！');
    } else if (card.attributeRarity.body !== 'N') {
      lines.push('扛两袋粮上坡不带喘的，搬重物对我来说小菜一碟！');
    } else if (card.attributes.luck <= 12) {
      lines.push('出门必忘带伞，赶集必涨价，我也算习惯了。');
    }
  }

  if (card.talents.length > 0 && card.eraId !== 'prehistoric') {
    const tName = card.talents[0].name;
    if (isAdultOrElder) {
      lines.push(
        pickStable(
          [
            `说起「${tName}」，我倒还真有两下子。`,
            `要论「${tName}」，十里八乡还真没几个人比我顺手。`,
            `我这点「${tName}」的本事，可是练出来吃饭的家伙。`
          ],
          seed + 11
        )
      );
    } else {
      lines.push(`大伙都夸我有点「${tName}」的灵气呢！`);
    }
  }

  return Array.from(new Set(lines));
}
