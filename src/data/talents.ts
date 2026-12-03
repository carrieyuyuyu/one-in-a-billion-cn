import { EraId, TalentDef } from '../types/game';

export const TALENTS: TalentDef[] = [
  {
    id: 'knapping',
    name: '打制石器',
    desc: '一眼能辨出燧石与黑曜石的解理方向，两记砸击便能出锋。',
    domain: '渔猎、开拓、造物',
    maxYear: -1500,
    eraTags: ['prehistoric', 'xia_shang_zhou']
  },
  {
    id: 'fire_keeping',
    name: '留存火种',
    desc: '熟知干苔、松脂与风向脾气，暴雨夜也能护住一星赤火。',
    domain: '守夜、迁徙、炊事',
    maxYear: 1900
  },
  {
    id: 'endurance',
    group: 'body',
    name: '行远耐劳',
    desc: '翻山涉水或连日赶工仍气息匀长，不轻易显露疲态。',
    domain: '跋涉、耕作、军旅'
  },
  {
    id: 'strength',
    group: 'body',
    name: '天生神力',
    desc: '肩背扛得起百斤重担，关键时刻能爆发惊人膂力。',
    domain: '负重、武备、营造'
  },
  {
    id: 'dexterity',
    name: '手巧心灵',
    desc: '指尖极稳极细，无论是穿骨针、雕玉还是修表皆游刃有余。',
    domain: '刺绣、雕刻、精密手作'
  },
  {
    id: 'astronomy',
    name: '观星测历',
    desc: '仰望夜空便能推知四时节气与潮汐朔望，很少算错物候。',
    domain: '历法、农桑、航海'
  },
  {
    id: 'herbal',
    name: '辨草识药',
    desc: '走过山野一眼认出草木性味，知晓哪味救命、哪味慎用。',
    domain: '岐黄、采药、养生'
  },
  {
    id: 'kiln_fire',
    name: '观火辨窑',
    desc: '只听火焰噼啪声与看烟色浓淡，便知炉温到了几成火候。',
    domain: '制陶、瓷窑、冶铸'
  },
  {
    id: 'abacus',
    group: 'mind',
    name: '筹算心计',
    desc: '心里自有一盘明账，粮草银钱、盈亏折算顷刻心中有数。',
    domain: '商贾、账房、度支',
    minYear: -2500
  },
  {
    id: 'eloquence',
    name: '舌灿莲花',
    desc: '三言两语能化解僵局或说动人心，天生适合讲道理与谈生意。',
    domain: '外交、说书、市井交涉',
    minYear: -1200
  },
  {
    id: 'memory',
    group: 'mind',
    name: '过目不忘',
    desc: '读过的经卷、走过的街巷、见过的人脸，多年后仍历历在目。',
    domain: '求学、传承、档案'
  },
  {
    id: 'calligraphy',
    name: '笔走龙蛇',
    desc: '落墨筋骨俱备，写出的字帖总让人忍不住多看几眼。',
    domain: '书法、公文、题匾',
    minYear: -1300
  },
  {
    id: 'poetry',
    name: '出口成章',
    desc: '见月生情、遇风成韵，平仄对仗随口拈来便自成气象。',
    domain: '诗词、词曲、写作',
    minYear: -1000
  },
  {
    id: 'painting',
    name: '丹青妙手',
    desc: '寥寥数笔能画出山川神韵与人物喜怒，留白处亦有声响。',
    domain: '壁画、山水、设计',
    minYear: -5000
  },
  {
    id: 'music',
    name: '音律通神',
    desc: '五音六律丝毫不差，听过一遍曲调就能用骨笛或琴弦复现。',
    domain: '礼乐、戏曲、作曲'
  },
  {
    id: 'cooking',
    name: '五味调和',
    desc: '哪怕只有最寻常的粗粮野菜，也能做出让人惦记一辈子的热汤。',
    domain: '庖厨、茶道、烟火'
  },
  {
    id: 'strategy',
    group: 'mind',
    name: '审势布局',
    desc: '能跳出眼前一寸棋盘，看见三步之后的风向与人心去留。',
    domain: '军谋、统筹、治业',
    minYear: -2000
  },
  {
    id: 'empathy',
    name: '察言观色',
    desc: '一句未说完的叹息里，就能听出对方真正的难处与欢喜。',
    domain: '共情、人情、安抚'
  },
  {
    id: 'spatial',
    group: 'mind',
    name: '榫卯结构感',
    desc: '不必画全图纸，脑中已搭好梁柱斗拱的受力与拼合方式。',
    domain: '建筑、木作、工程',
    minYear: -5000
  },
  {
    id: 'navigation',
    name: '识风认水',
    desc: '看云脚水纹便知暗礁与季风，在大河大海中不易迷失方向。',
    domain: '漕运、远洋、行旅'
  },
  {
    id: 'logic',
    group: 'mind',
    name: '格物致知',
    desc: '对万物运转的道理总想多问一句“为什么”，善于拆解因果。',
    domain: '科考、格物、研发',
    minYear: -800
  },
  {
    id: 'resilience',
    name: '逢凶化吉',
    desc: '每逢时局动荡或绝境窄门，总能阴差阳错觅得一线生机。',
    domain: '乱世求生、转机'
  },
  {
    id: 'leadership',
    name: '一呼百应',
    desc: '站在人群当中自带定海神针般的气度，大家愿意跟着他干。',
    domain: '领队、治世、创业'
  },
  {
    id: 'tea_wine',
    name: '品茗识香',
    desc: '一口就能分辨山泉水脉、茶叶火候或陈酿的年份。',
    domain: '茶事、酿造、雅集',
    minYear: -500
  },
  {
    id: 'languages',
    name: '通译四方',
    desc: '极快听懂南腔北调乃至胡语番音，走遍九州都能交上朋友。',
    domain: '商贸、通译、行脚',
    minYear: -1000
  },
  {
    id: 'mechanics',
    name: '机巧格算',
    desc: '对齿轮、杠杆、电路与逻辑系统有着天然亲近感。',
    domain: '机械、电气、算法',
    minYear: 1850,
    eraTags: ['qing', 'republic', 'modern_early', 'contemporary']
  },
  {
    id: 'code',
    name: '数字织网',
    desc: '能用一行行精确的代码把抽象想法落地成运行不息的系统。',
    domain: '软件、人工智能、数字创造',
    minYear: 1980,
    eraTags: ['modern_early', 'contemporary']
  },
  {
    id: 'storytelling',
    name: '娓娓道来',
    desc: '平平淡淡的家常琐事，经他一讲就变得有声有色、让人听入迷。',
    domain: '说书、教书、内容创作'
  },
  {
    id: 'trait_reflex',
    name: '身手敏捷',
    desc: '察觉风吹草动便能抢先一步闪身出手，反应快得惊人。',
    domain: '躲闪、对抗、急救',
    group: 'body'
  },
  {
    id: 'trait_balance',
    name: '身轻如燕',
    desc: '窄梁陡坡、摇晃船头都站得稳稳当当，从不失足。',
    domain: '攀爬、杂技、行船',
    group: 'body'
  },
  {
    id: 'trait_burst',
    name: '爆发惊人',
    desc: '起跑、跳跃、投掷的一瞬间，能迸出远超常人的力量。',
    domain: '短跑、投掷、搏击',
    group: 'body'
  },
  {
    id: 'trait_cold',
    name: '不畏寒暑',
    desc: '严冬单衣、盛夏烈日都能保持手脚灵便，很少生病。',
    domain: '戍边、远行、野外劳作',
    group: 'body'
  },
  {
    id: 'trait_heal',
    name: '筋骨易愈',
    desc: '磕碰扭伤、风寒劳损都比旁人好得快。',
    domain: '劳作、行伍、运动',
    group: 'body'
  },
  {
    id: 'trait_night',
    name: '夜目如炬',
    desc: '昏暗灯火下也能看清针脚与路面，夜里赶路不迷途。',
    domain: '守夜、捕猎、夜航',
    group: 'body'
  },
  {
    id: 'trait_ear',
    name: '耳聪辨微',
    desc: '隔着墙也能听出脚步轻重，辨得出极细微的声响。',
    domain: '巡守、调律、侦察',
    group: 'body'
  },
  {
    id: 'trait_mimic',
    name: '一学就会',
    desc: '别人示范一遍的动作，看过便能原样做出来。',
    domain: '舞蹈、武艺、手艺',
    group: 'body'
  },
  {
    id: 'trait_number',
    name: '心算如飞',
    desc: '一串数目入耳，转眼便算出结果，对多少轻重格外敏感。',
    domain: '账房、交易、度量',
    group: 'mind'
  },
  {
    id: 'trait_language',
    name: '语言天成',
    desc: '听几遍就能学会一地方言，口音模仿得惟妙惟肖。',
    domain: '交涉、翻译、说唱',
    group: 'mind'
  },
  {
    id: 'trait_pattern',
    name: '明察秋毫',
    desc: '能从纷乱细节中一眼找出规律和细微差别。',
    domain: '断案、织造、查账',
    group: 'mind'
  },
  {
    id: 'trait_idea',
    name: '奇思妙想',
    desc: '总能把不相干的经验连在一起，想出别人想不到的办法。',
    domain: '发明、创作、谋划',
    group: 'mind'
  },
  {
    id: 'trait_focus',
    name: '心无旁骛',
    desc: '一件事做起来可以几个时辰不分神，外界嘈杂也不受扰。',
    domain: '抄写、雕刻、研究',
    group: 'mind'
  },
  {
    id: 'trait_pitch',
    name: '耳辨宫商',
    desc: '听一遍便能哼准曲调，能分出极细的音高差别。',
    domain: '歌唱、调琴、作曲'
  },
  {
    id: 'trait_rhythm',
    name: '踏歌有节',
    desc: '拍子稳得像更漏，劳动号子一起便能领着众人合拍。',
    domain: '歌舞、合奏、号子'
  },
  {
    id: 'trait_color',
    name: '慧眼辨色',
    desc: '相近的颜色、明暗冷暖，一眼就能分得清清楚楚。',
    domain: '染织、绘画、鉴宝'
  },
  {
    id: 'trait_smell',
    name: '嗅觉灵敏',
    desc: '混杂的气味里也能分辨出一丝异样。',
    domain: '烹调、制香、辨药'
  },
  {
    id: 'trait_taste',
    name: '舌尖知味',
    desc: '尝一口便知火候与用料，对细微滋味格外敏感。',
    domain: '品鉴、酿造、掌勺'
  },
  {
    id: 'trait_direction',
    name: '识途老马',
    desc: '走过一遍的路再不会忘，到了生地方也辨得清东南西北。',
    domain: '行商、行军、寻路'
  },
  {
    id: 'trait_humor',
    name: '妙语解颐',
    desc: '三言两语就能把满屋子人逗乐，化解尴尬。',
    domain: '说书、待客、调解'
  },
  {
    id: 'trait_courage',
    name: '胆大包天',
    desc: '越是险境越沉得住气，敢做旁人不敢做的事。',
    domain: '行伍、探险、救急'
  },
  {
    id: 'trait_grit',
    name: '百折不挠',
    desc: '屡次失败也不灰心，认定的事情会一直坚持下去。',
    domain: '求学、创业、苦练'
  },
  {
    id: 'trait_luckeye',
    name: '福至心灵',
    desc: '关键时刻的直觉往往格外准，常在不经意间避开祸事。',
    domain: '经商、行旅、博弈'
  },
  {
    id: 'trait_patience',
    name: '耐性绵长',
    desc: '能日复一日做最枯燥的活计而不厌烦。',
    domain: '农事、修补、教书'
  },
  {
    id: 'teaching',
    group: 'mind',
    name: '传道授业',
    desc: '能把深奥道理讲得深入浅出，善于因材施教、点拨后学。',
    domain: '教书、讲学、育人',
    minYear: -1200
  }
];

export const TALENT_MAP: Record<string, TalentDef> = Object.fromEntries(
  TALENTS.map((t) => [t.id, t])
);

export const TALENT_BY_NAME: Record<string, TalentDef> = Object.fromEntries(
  TALENTS.map((t) => [t.name, t])
);

export function isTalentEligibleForEra(talent: TalentDef, eraId: EraId, year: number): boolean {
  if (talent.eraTags && talent.eraTags.length > 0 && !talent.eraTags.includes(eraId)) {
    return false;
  }
  if (talent.minYear !== undefined && year < talent.minYear) return false;
  if (talent.maxYear !== undefined && year > talent.maxYear) return false;
  return true;
}
