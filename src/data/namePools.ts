import type { RegionId } from '../types/game';

export interface NameTemplate {
  heads: string[];
  tails: string[];
}

export interface CompoundSurnameRule {
  surname: string;
  base: number;                  // 基础权重（单姓池总权重约 900-1100）
  fromYear: number;              // 最早出现年份
  toYear?: number;               // 历史上基本改姓/消失的年份（不设则延续至今）
  peak: [number, number];        // 历史鼎盛时期 [start, end]
  regions: RegionId[];           // 历史核心分布地区
  regionStrict?: boolean;        // true 时仅在核心地区出现（如契丹耶律、女真完颜、清代八旗姓）
  nobleBoost?: boolean;          // 是否偏门阀/贵族背景（书香/显贵加权）
}

// 复姓时空分布表：综合历史起源、鼎盛期、核心郡望/聚居地与后世留存度
export const COMPOUND_SURNAMES: CompoundSurnameRule[] = [
  // ---- 先秦两汉起源的华夏官职、封邑与公族复姓 ----
  { surname: '欧阳', base: 1.15, fromYear: -206, peak: [618, 2030], regions: ['jingchu', 'jiangnan', 'lingnan', 'gangaotai'] },
  { surname: '司马', base: 0.55, fromYear: -770, peak: [-206, 581], regions: ['zhongyuan', 'guanzhong', 'yanzhao', 'jiangnan'], nobleBoost: true },
  { surname: '上官', base: 0.48, fromYear: -475, peak: [-206, 907], regions: ['xibei', 'guanzhong', 'jingchu', 'lingnan', 'zhongyuan'], nobleBoost: true },
  { surname: '诸葛', base: 0.45, fromYear: -150, peak: [180, 581], regions: ['qilu', 'jiangnan', 'bashu', 'zhongyuan'], nobleBoost: true },
  { surname: '司徒', base: 0.42, fromYear: -770, peak: [960, 2030], regions: ['lingnan', 'zhongyuan', 'qilu', 'gangaotai'] },
  { surname: '皇甫', base: 0.42, fromYear: -206, peak: [25, 907], regions: ['xibei', 'guanzhong', 'zhongyuan', 'jiangnan'], nobleBoost: true },
  { surname: '公孙', base: 0.38, fromYear: -770, peak: [-770, 420], regions: ['zhongyuan', 'qilu', 'yanzhao', 'guanzhong'] },
  { surname: '夏侯', base: 0.34, fromYear: -475, peak: [-206, 581], regions: ['zhongyuan', 'qilu', 'jiangnan', 'jingchu'], nobleBoost: true },
  { surname: '令狐', base: 0.30, fromYear: -475, peak: [220, 907], regions: ['yanzhao', 'xibei', 'guanzhong', 'yungui'] },
  { surname: '申屠', base: 0.22, fromYear: -206, peak: [-206, 907], regions: ['zhongyuan', 'jiangnan', 'guanzhong'] },
  { surname: '淳于', base: 0.18, fromYear: -475, peak: [-206, 907], regions: ['qilu', 'zhongyuan', 'dongbei'] },
  { surname: '端木', base: 0.16, fromYear: -475, peak: [-475, 907], regions: ['zhongyuan', 'jiangnan', 'qilu'] },
  { surname: '钟离', base: 0.15, fromYear: -475, peak: [-206, 1279], regions: ['jiangnan', 'jingchu'] },
  { surname: '司空', base: 0.14, fromYear: -770, peak: [-206, 907], regions: ['zhongyuan', 'yanzhao', 'guanzhong'] },
  { surname: '东方', base: 0.14, fromYear: -206, peak: [-206, 907], regions: ['qilu', 'zhongyuan'] },
  { surname: '西门', base: 0.12, fromYear: -475, peak: [-475, 1368], regions: ['zhongyuan', 'qilu', 'yanzhao'] },
  { surname: '南宫', base: 0.12, fromYear: -770, peak: [-770, 907], regions: ['zhongyuan', 'yanzhao', 'qilu'] },
  { surname: '鲜于', base: 0.14, fromYear: -206, peak: [220, 907], regions: ['yanzhao', 'bashu', 'guanzhong'] },
  { surname: '闻人', base: 0.11, fromYear: -206, peak: [25, 1368], regions: ['jiangnan', 'qilu'] },
  { surname: '太史', base: 0.10, fromYear: -206, peak: [-206, 420], regions: ['qilu', 'jiangnan'] },

  // ---- 魏晋南北朝至隋唐兴起的北方胡族、鲜卑与西域复姓（严控出现时间） ----
  { surname: '呼延', base: 0.16, fromYear: -200, peak: [220, 1127], regions: ['xibei', 'yanzhao', 'zhongyuan'] },
  { surname: '拓跋', base: 0.36, fromYear: 220, toYear: 1368, peak: [300, 581], regions: ['yanzhao', 'xibei', 'dongbei', 'guanzhong'], regionStrict: true, nobleBoost: true },
  { surname: '慕容', base: 0.36, fromYear: 220, peak: [280, 907], regions: ['dongbei', 'yanzhao', 'xibei', 'zhongyuan', 'lingnan'], nobleBoost: true },
  { surname: '宇文', base: 0.36, fromYear: 250, peak: [450, 907], regions: ['dongbei', 'guanzhong', 'yanzhao', 'zhongyuan', 'xibei'], nobleBoost: true },
  { surname: '独孤', base: 0.30, fromYear: 260, peak: [450, 907], regions: ['yanzhao', 'guanzhong', 'xibei', 'zhongyuan'], nobleBoost: true },
  { surname: '贺兰', base: 0.18, fromYear: 300, peak: [386, 907], regions: ['xibei', 'yanzhao', 'guanzhong'] },
  { surname: '长孙', base: 0.36, fromYear: 386, peak: [450, 907], regions: ['guanzhong', 'zhongyuan', 'yanzhao'], nobleBoost: true },
  { surname: '尉迟', base: 0.26, fromYear: 386, peak: [420, 907], regions: ['yanzhao', 'xibei', 'guanzhong', 'zhongyuan'] },
  { surname: '万俟', base: 0.10, fromYear: 386, peak: [420, 1127], regions: ['xibei', 'guanzhong', 'zhongyuan'] },

  // ---- 辽金元清时期兴起的契丹、女真与满族两字复姓 ----
  { surname: '耶律', base: 0.34, fromYear: 907, toYear: 1368, peak: [916, 1271], regions: ['dongbei', 'yanzhao'], regionStrict: true, nobleBoost: true },
  { surname: '完颜', base: 0.28, fromYear: 1115, toYear: 1949, peak: [1115, 1368], regions: ['dongbei', 'yanzhao', 'zhongyuan', 'xibei'], regionStrict: true, nobleBoost: true },
  { surname: '富察', base: 0.24, fromYear: 1616, toYear: 1912, peak: [1644, 1911], regions: ['dongbei', 'yanzhao'], regionStrict: true, nobleBoost: true },
  { surname: '那拉', base: 0.22, fromYear: 1616, toYear: 1912, peak: [1644, 1911], regions: ['dongbei', 'yanzhao'], regionStrict: true, nobleBoost: true },
  { surname: '佟佳', base: 0.18, fromYear: 1616, toYear: 1912, peak: [1644, 1911], regions: ['dongbei', 'yanzhao'], regionStrict: true, nobleBoost: true }
];

const words = (s: string): string[] => s.trim().split(/\s+/);
const chars = (s: string): string[] => Array.from(s.replace(/\s+/g, ''));
const pair = (h: string, t: string): NameTemplate => ({ heads: chars(h), tails: chars(t) });

// ==================== 先秦（夏商周、春秋战国） ====================

export const EARLY_CLANS = words('姬 姜 姒 嬴 妫 姚 任 曹 姞 芈');
export const EARLY_SHI = words('田 陶 石 卫 郑 宋 鲁 陈 孔 孙 赵 韩 魏 秦 晋 齐 楚 燕 公孙 叔孙 孟孙 季孙 司马 司徒 上官 南宫 西门 端木');

export const EARLY_BYNAMES = words(
  '禾生 谷生 木生 水生 石生 林生 田生 山生 河生 早生 晚生 初生 安生 宁生 庆生 麦生 粟生 桑生 麻生 苇生 ' +
  '禾 谷 安 平 宁 良 成 明 和 信 吉 昌 茂 丰 实 朴 顺 宽 厚 坚 ' +
  '小禾 小石 小谷 小木 小田 小竹 小安 小林 小泉 小山 小河 小桑 小麦 小粟 ' +
  '阿禾 阿石 阿谷 阿木 阿安 阿宁 阿平 阿成 阿良 阿泉 阿桑 阿田 阿山 阿河 ' +
  '伯安 伯宁 伯良 伯成 伯石 伯禾 仲禾 仲安 仲宁 仲良 仲成 仲石 叔安 叔宁 叔良 叔石 季禾 季安 季宁 季良 季成 ' +
  '长生 永安 长安 青禾 家安 田安 谷安 山安 河安 禾安 平安 满仓 丰年'
);

export const EARLY_SINGLE_M = chars(
  '忌敖偃申起婴颇翦离咎纠由赐参回予商雍豹虎驹突忽舒侨鞅无且喜胜广固安平武信德昌盛通明远修成文勇刚宽恭敬忠义仁礼良善顺吉和定丰茂林松柏岩川泉清衡坚谨守学章诚谅勤益启承继庆泰康元立维'
);

export const EARLY_SINGLE_F = chars(
  '骊息娥姝婉盈嘉静贞淑惠柔秀兰芳华英玉珍珠瑶琼梅莲桃李杏桂桑采薇芷蕙芸萱素清月云雪露霜春秋冬晴燕莺雁巧善贤仁诚勤'
);

export const EARLY_NOBLE_F_PREFIX = chars('伯仲叔季孟');

// ==================== 秦汉（前221 - 219） ====================

export const HAN_SINGLE_M_PLAIN = chars(
  '霸猛固胜宽勃顺买石牛铁虎豹壮强安平忠义信良善吉福寿丰茂兴旺成定广延敞武勇刚直厚朴真康宁和通达庆昌盛荣光明建立德仁礼敬恭勤谨守存保全济周均衡林松柏岩川泉山河海田禾谷'
);

export const HAN_SINGLE_M_CULTURED = chars(
  '嘉彧融邕敞度衡玄质恭谦宣昭朗曜熙晏肃穆毅恪慎敏哲俊彦杰策范简廉颂章典经纬儒雅文修述遵训谟猷勋绩烈弘博渊深湛澄清洁贞粹淳笃诚谅钦崇奉承继绍启肇元亨利泰咸恒晋益升鼎震艮巽兑涣节孚'
);

export const HAN_DOUBLE_M_PLAIN = words(
  '长生 万年 千秋 安世 延寿 延年 永年 平安 太平 有福 广生 顺生 保生 成业 兴业 定安 永安 长安 守成 守信 ' +
  '大石 小石 石生 铁生 牛生 虎生 豹生 福生 寿生 满生 喜生 庆生 丰年 乐岁 无忧 无咎 益寿 增寿'
);

export const HAN_DOUBLE_M_CULTURED_TEMPLATES: NameTemplate[] = [
  pair('延安广定平建永长', '年世汉国武安宁寿康成'),
  pair('不无去破', '疑忌疾虏惑咎'),
  pair('子仲叔季长少君', '卿孟孺游明远文德和安'),
  pair('景思怀允克维', '明远诚德礼敬安和')
];

export const HAN_SINGLE_F = chars(
  '娇媭婴君娥姝嬿婉昭仪环满喜巧贞淑静娴惠慧柔敏秀芳兰梅桃杏桂芝芷蕙瑶琼珍珠玉锦绣彩春秋月云霞露霜晴安宁平和清真朴明英华莲荷菊萱芸芙蓉竹松雪星燕莺雁莉萍蕊琴绢'
);

export const HAN_DOUBLE_F_PLAIN = words(
  '阿娇 阿满 阿喜 阿巧 阿贞 阿秀 阿兰 阿梅 阿芳 阿珍 阿珠 阿玉 阿春 阿秋 阿月 阿云 ' +
  '长乐 延寿 无忧 平安 永宁 如意 吉祥 顺意 喜乐 安乐 康乐 满喜 巧珍 秀兰 玉兰 春桃 秋菊 冬梅'
);

export const HAN_DOUBLE_F_CULTURED_TEMPLATES: NameTemplate[] = [
  pair('婉淑静娴柔惠清素', '君姬仪贞宁和雅容华'),
  pair('若佩兰玉瑶琼昭明', '华兰英芳仪贞清婉'),
  pair('长永嘉令', '乐安宁仪德容音')
];

// ==================== 魏晋南北朝（220 - 580） ====================

export const WEIJIN_ZHI_HEADS = chars(
  '徽敬安道玄弘坦逸粹穆谦慎允景仲叔季伯文武仁义礼信明远清和宁静慕彦恭敏达通修承'
);

export const WEIJIN_SINGLE_M_PLAIN = chars(
  '安平顺保生石牛虎豹铁木水山河海林松柏福寿喜满兴旺成定宽厚朴真康宁和通达武勇刚强忠义信良善吉庆昌盛荣光明'
);

export const WEIJIN_SINGLE_M_CULTURED = chars(
  '瞻度畅融峤侃温玄遐约迈湛朗旷恺胤舒愉导敦亮翼冰充琰混晦景诞裕渊潜徽敷绰询遁慧肇弘毅谦谨慎敏哲俊彦雅清和宁静远明达通'
);

export const WEIJIN_PLAIN_M = words(
  '阿保 阿宝 阿满 阿喜 阿福 阿安 阿宁 阿石 阿牛 阿虎 阿龙 阿僧 阿道 阿法 阿佛 ' +
  '石生 法生 佛保 道生 僧保 慧生 灵生 安生 宁生 庆生 寿生 福保 寿保 长生 永安 法兴 道兴 佛生 买奴 安奴 保奴 福奴 喜奴 满奴 铁生 木生 水生'
);

export const WEIJIN_CULTURED_M_TEMPLATES: NameTemplate[] = [
  pair('道玄灵法僧慧崇元景休', '济度运远明真礼业微安宁和清朗'),
  pair('景思怀允维秉修弘', '远明玄道清和朗达诚德礼'),
  pair('仲叔季伯彦子', '瞻度畅融朗旷渊湛清和')
];

export const WEIJIN_SINGLE_F = chars(
  '娇娥姝婉静娴淑惠慧灵妙玄清素玉瑶琼珍珠兰梅莲荷桃杏桂萱蕙芷芸芙蓉云月雪露霜霞晴鸾凤燕莺雁锦绣彩巧贞柔敏秀芳华英安宁平和'
);

export const WEIJIN_PLAIN_F = words(
  '阿鸾 阿娇 阿满 阿喜 阿宝 阿莲 阿兰 阿梅 阿巧 阿贞 阿秀 阿玉 阿珠 阿福 阿安 阿宁 ' +
  '宝珠 玉奴 金奴 喜奴 满奴 素娥 月娥 素娘 玉娘 婉娘 喜娘 福娘 春娘 秋娘 巧儿 喜儿 满儿 平安 永宁 长乐'
);

export const WEIJIN_CULTURED_F_TEMPLATES: NameTemplate[] = [
  pair('灵妙道玄慧清素玉', '芸音清贞宁雅仪华娥姬'),
  pair('婉静淑娴若佩嘉令', '仪宁贞和兰芳华清容音'),
  pair('素月云雪瑶琼', '娥华清婉宁贞')
];

// ==================== 隋唐五代（581 - 959） ====================

export const TANG_SINGLE_M_PLAIN = chars(
  '安平顺福寿喜贵旺兴发成定保生石铁木水山河海林松柏宽厚朴真康宁和通达武勇刚强忠义信良善吉庆昌盛荣光明建德仁礼'
);

export const TANG_SINGLE_M_CULTURED = chars(
  '崇璟弼曜朗休峤缜禹锡衡端晦湛珪徵靖勣敬玄遂良晟浑瑊泌贽度愈宗牧庭筠龄钧鉴铭锐钦锦钟渊涵澄润泽弘博毅恪慎敏哲俊彦杰策范简廉颂章'
);

export const TANG_PLAIN_M_RANK = words(
  '大郎 二郎 三郎 四郎 五郎 六郎 七郎 八郎 九郎 十郎 十一郎 十二郎 小郎'
);

export const TANG_PLAIN_M_FOLK = words(
  '阿福 阿满 阿宝 阿贵 阿顺 阿喜 阿安 阿宁 阿成 阿生 阿石 阿牛 ' +
  '进宝 保生 长寿 满囤 福生 禄生 寿生 喜生 顺生 安生 平生 庆生 招福 来福 永福 长福 平安 永安 大安 小安 铁牛 石头 木生 水生 成业 兴业'
);

export const TANG_CULTURED_M_TEMPLATES: NameTemplate[] = [
  pair('景元弘崇彦敬知希季仲承启', '远真礼业休济晦言微明德安宁通达'),
  pair('思怀允克维秉修守', '诚明敬礼文德正远清和'),
  pair('延光显荣庆昌盛', '龄绪业宗德安宁和')
];

export const TANG_SINGLE_F = chars(
  '琼翠佩素玉兰梅莲荷桃杏桂菊萱蕙芷芙蓉云月雪露霜霞晴鸾凤燕莺雁锦绣彩娇娥姝婉静娴淑惠慧柔敏秀芳华英珍瑶珠环安宁平和清真'
);

export const TANG_PLAIN_F = words(
  '大娘 二娘 三娘 四娘 五娘 六娘 七娘 八娘 九娘 十娘 十一娘 十二娘 ' +
  '玉娘 月娘 云娘 春娘 秋娘 冬娘 花娘 兰娘 梅娘 莲娘 绣娘 巧娘 喜娘 福娘 素娘 金娘 银娘 红娘 青娘 翠娘 ' +
  '阿蛮 阿娇 阿满 阿喜 阿莲 阿兰 阿梅 阿巧 阿宝 阿秀 喜儿 巧儿 满儿 玉儿 宝儿'
);

export const TANG_CULTURED_F_TEMPLATES: NameTemplate[] = [
  pair('琼佩翠素玉兰云月锦绣婉静', '英微环娥华兰梅莲霞露霜仪容贞和'),
  pair('淑惠娴柔若嘉令思', '仪宁贞和清雅芳华容音')
];

// ==================== 宋元（960 - 1367） ====================

export const SONG_PLAIN_M_NUM = words(
  '千一 千二 千三 千五 万一 万二 万三 万五 百一 百二 百五 百六 七一 七二 七三 七五 五一 五二 五四 六一 六二 六三 八一 八二 九一 九二 ' +
  '小二 小三 小四 小五 小六 小七 小八 阿三 阿四 阿五 阿六 四哥 五哥 六哥 七哥 大牛 二牛 三牛'
);

export const SONG_PLAIN_M_FOLK = words(
  '福生 禄生 寿生 贵生 旺生 兴生 财生 满仓 铁柱 石头 木生 水生 土生 金生 火生 喜顺 大顺 永顺 长顺 ' +
  '招福 来福 保福 添福 有福 有禄 有寿 有财 德旺 兴旺 长生 永年 平安 太平 安生 宁生 庆生 保生'
);

export const SONG_SINGLE_M_PLAIN = chars(
  '安平顺福禄寿喜贵财旺兴发成定保生石铁木水山河海林松柏宽厚朴真康宁和通达武勇刚强忠义信良善吉庆昌盛荣光明'
);

export const SONG_SINGLE_M_CULTURED = chars(
  // 宋代流行的五行偏旁（木火土金水）与理学单字
  '枢材楠柏松林森柄格植桢楷模栋梁炽焕熙煜炜照炎炳炫烨焯圭培均垣基堂坚坤城坦塾增镇钧铸铭锐锋钦锡锦钟鉴铨铮浚浩淳渊潜泳濂涵澄清润泽洪济源溥沐洵谦慎恪肃穆毅敏哲俊彦衡端晦湛'
);

export const SONG_CULTURED_M_TEMPLATES: NameTemplate[] = [
  pair('公彦伯仲叔季师希景思克允', '实道古直礼中庸谦敏修正简诚敬明远'),
  pair('承绍继守知维秉修', '先志业德礼义信诚文安宁和'),
  pair('元亨利贞泰咸恒益', '之明远德安和宁清')
];

export const SONG_SINGLE_F = chars(
  '素佩静婉清淑惠慧柔敏秀芳兰梅莲荷桃杏桂菊萱蕙芷芙蓉云月雪露霜霞晴巧珍瑶琼珠玉锦绣彩安宁平和贞娴仪容雅英华'
);

export const SONG_PLAIN_F = words(
  '大姐 二姐 三姐 四姐 五姐 六姐 七姐 大姑 二姑 三姑 四姑 五姑 六姑 ' +
  '巧姑 春姑 秋姑 冬姑 梅姑 兰姑 莲姑 桂姑 喜姑 福姑 满姑 秀姑 翠姑 玉姑 ' +
  '五娘 六娘 七娘 八娘 梅姐 兰姐 菊娘 莲娘 阿莲 阿兰 阿梅 阿菊 阿巧 阿喜 阿满 阿秀 桂香 春桃 秋菊 冬梅'
);

export const SONG_CULTURED_F_TEMPLATES: NameTemplate[] = [
  pair('素佩静婉清淑惠柔若凝蕴采', '心兰姝贞漪仪容和雅华芳梅莲玉琼瑶'),
  pair('思怀嘉令文书', '宁真瑾玉华清雅仪')
];

// ==================== 明清（1368 - 1911） ====================

export const MINGQING_GENERATION_M = chars(
  '世德承宗文绍继家学永维景昌荣庆泰光显启传守正忠孝仁义礼智信振宏培树锡润泽'
);

export const MINGQING_GENERATION_M_TAILS = chars(
  '明德安成平兴荣华康文良志贤诚礼义信和宁泰昌盛丰茂林松柏泉清衡达通'
);

export const MINGQING_GENERATION_F = chars('淑惠婉静娴秀佩素若嘉');
export const MINGQING_GENERATION_F_TAILS = chars('仪宁贞和兰芳梅莲华瑶玉清雅容');

export const MINGQING_SINGLE_M_PLAIN = chars(
  '福禄寿喜贵财顺兴旺发宝根生保柱栓来满安平成定宽厚朴真康宁和通达武勇刚强忠义信良善吉庆昌盛荣光明'
);

export const MINGQING_SINGLE_M_CULTURED = chars(
  '霖森铨铭瀚澄焕燮勋鼎彝衡楷栋枢垣钧渊溥谦慎恪肃穆毅敏哲俊彦鸿鹏鲲骏麟瑞祥祺禧龄寿章典经纬儒雅文修'
);

export const MINGQING_PLAIN_M = words(
  '福顺 贵生 有财 德旺 长顺 福根 来福 永发 大顺 二喜 保柱 满仓 铁柱 栓柱 金宝 银宝 进财 发财 旺财 增福 ' +
  '长福 永福 厚福 多福 福禄 福寿 福贵 富贵 荣华 平安 太平 长青 万年 顺子 福子 贵子 喜子 柱子 石头 木生 ' +
  '大成 二成 三成 大生 二生 三生 满囤 喜旺 兴旺 财旺 家旺 永年 长生 有福 德安 志成 家兴 世荣 逢春 顺发'
);

export const MINGQING_PLAIN_M_TEMPLATES: NameTemplate[] = [
  pair('福禄寿喜贵财顺兴旺发', '生根顺旺发财宝福寿安成全'),
  pair('永长有德家世大二', '顺福禄寿贵财旺发成安康宁生')
];

export const MINGQING_CULTURED_M_TEMPLATES: NameTemplate[] = [
  pair('廷国锡树润启鸿文守景思允承绍克维', '枢栋爵声章泰逵焕谦明远诚德礼正和安宁华轩'),
  pair('培振宏光显昌荣庆', '基声业德华章文远泰康明礼')
];

export const MINGQING_SINGLE_F = chars(
  '兰梅莲荷桃杏桂菊秀芳英华珍珠玉瑶琼琴锦绣彩巧贤善贞淑静婉娴惠慧柔敏清素安宁平和春秋冬月云雪露霜晴霞'
);

export const MINGQING_PLAIN_F = words(
  '翠兰 桂花 春梅 秋菊 巧云 秀姑 银花 金凤 玉凤 彩凤 喜妹 满妹 大姐 二姑 巧儿 杏儿 枣儿 翠娥 素芬 玉珍 ' +
  '秀珍 桂珍 玉兰 秀兰 桂兰 春兰 秋兰 冬梅 腊梅 春桃 秋桃 海棠 牡丹 芍药 莲花 荷花 梅花 桃花 杏花 菊花 ' +
  '兰花 小花 翠花 彩霞 朝霞 晚霞 素琴 玉琴 秀英 桂英 玉英 春英 桂香 淑贞 惠兰 巧珍 永宁 平安'
);

export const MINGQING_PLAIN_F_TEMPLATES: NameTemplate[] = [
  pair('玉秀桂春秋冬翠素巧', '兰英芳梅华珍莲菊桃云姑娥芬琴'),
  pair('金银彩喜满秀', '凤花妹姑珍云英兰')
];

export const MINGQING_CULTURED_F_TEMPLATES: NameTemplate[] = [
  pair('婉静淑惠佩素若嘉凝蕴采咏曼清', '清玉瑶姝兰香秀莲絮卿华仪宁贞和雅芳梅'),
  pair('疏寒秋碧青素', '影梅水莲心兰玉华')
];

// ==================== 民国与现当代（1912 至今） ====================

export const REPUBLIC_SINGLE_M = chars(
  '华民安平明德志文武忠信仁义礼智勇刚强兴昌盛荣远晖辉朗朴真均谦达通定吉福寿丰茂林松柏泉清衡坚谨守学章诚勤益启承继庆泰康元立维瑜瑾哲俊贤骏峰涛杰'
);
export const REPUBLIC_SINGLE_F = chars(
  '英华秀芳兰梅莲荷桃菊桂萱芸蕙芷芙蓉云月雪露霜晴霞燕莉萍蕊珍珠玉瑶琼琴锦绣彩巧贤善贞淑静婉娴仪容雅敏慧惠玲珊琳瑛璇倩娟丽丹洁安宁平和清'
);

export const MODERN_SINGLE_M = chars('伟强军勇刚明辉峰涛杰超磊鹏俊斌华平新志文忠国安宁建东海波鑫亮健飞宇');
export const MODERN_SINGLE_F = chars('秀英芳静敏丽艳霞丹娟玲倩婷洁萍燕梅兰慧颖华宁红芬珍琴凤云雪琳娜');

export const RECENT_SINGLE_M = chars('宇辰泽航睿轩博然朗哲骏宁昊奕晨阳远安宸霖沐瑞谦衡墨言熙川');
export const RECENT_SINGLE_F = chars('欣怡妍悦宁瑶萱涵晴桐薇玥诺音瑾雅安汐沫舒禾初见微澜清');

export const MODERN_M_TEMPLATES: NameTemplate[] = [
  pair('志建国振文', '华强明新平兴军伟'),
  pair('伟俊英豪', '明杰峰涛鹏斌超'),
  pair('晓春晨海', '明辉阳涛峰林波'),
  pair('永长立德', '平新华明强康安'),
  pair('家学世宗', '明文成华伟良')
];

export const MODERN_F_TEMPLATES: NameTemplate[] = [
  pair('晓春秋海红', '燕霞梅华兰萍云'),
  pair('丽秀美雅', '华娟英兰芳萍珍'),
  pair('淑桂玉翠素', '芬兰英梅珍琴霞'),
  pair('小亚文建爱', '红芳燕凤玲华英楠'),
  pair('雪冰玉清', '梅兰芳洁莹莲')
];

export const RECENT_M_TEMPLATES: NameTemplate[] = [
  pair('浩泽宇沐梓', '然轩远航辰阳安霖'),
  pair('子奕亦嘉承', '辰然航宁泽安宇睿'),
  pair('思知景书清', '远行言礼明宁川朗'),
  pair('星云鹤松柏', '辰帆朗川言舟寒深'),
  pair('锦瑞宸熙俊', '程霖轩泽宇航明哲')
];

export const RECENT_F_TEMPLATES: NameTemplate[] = [
  pair('欣心佳雅', '怡妍悦宁琪慧婷瑶'),
  pair('诗语书嘉', '涵桐萱宁瑶妍悦音'),
  pair('若芷梓沐', '萱涵宁晴汐沫桐舒'),
  pair('雨云清晚', '桐晴舒薇宁岚音汐'),
  pair('思知念初', '妍夏宁悦安微禾音')
];
