import { EraDef, EraId } from '../types/game';
import { EXTRA_OCCUPATIONS } from './occupations';

// 普通角色的职业池由男女共用，职业名称使用中性称谓。
export const ERAS: EraDef[] = [
  {
    id: 'prehistoric',
    name: '远古时代',
    shortName: '远古',
    sealText: '远古',
    periodText: '约170万年前 - 前2070年',
    yearMin: -1700000,
    yearMax: -2071,
    weight: 1.8, // 约1.8亿人
    maleRatio: 0.50,
    infantMortality: 0.45,
    sealColor: '#cc583a',
    lifespanRange: [18, 40],
    subDynasties: ['旧石器时代·元谋', '旧石器时代·周口店', '仰韶文化', '河姆渡文化', '良渚文化', '三皇五帝部落'],
    occupations: [
      '打制石器工匠', '洞穴守火人', '采集浆果者', '围猎领队', '黑陶制坯匠',
      '骨针缝衣人', '象牙刻纹手', '部落巫祝', '早期种稻农人', '玉器打磨工',
      '独木舟划手', '彩陶画匠', '观测日影者', '石斧制作手'
    ],
    wishes: [
      '希望山洞里的火堆今晚别灭，全家能熬过这场寒潮。',
      '想磨出一把更顺手的石斧，明天打猎能多带回些肉。',
      '希望今年河水别涨太猛，刚种下的粟米能多收几罐。',
      '想把兽皮缝得更密实些，别让家里小孩半夜冻着。',
      '盼着这场大雨快点停，出去找食物的人都能平安回来。'
    ]
  },
  {
    id: 'xia_shang_zhou',
    name: '夏商西周',
    shortName: '夏商周',
    sealText: '三代',
    periodText: '前2070年 - 前771年',
    yearMin: -2070,
    yearMax: -771,
    weight: 2.4,
    maleRatio: 0.505,
    infantMortality: 0.36,
    sealColor: '#a66d2d',
    lifespanRange: [24, 56],
    subDynasties: ['夏朝', '商朝', '西周'],
    occupations: [
      '青铜铸造工', '甲骨占卜史官', '井田农户', '陶窑火工', '玉器打磨匠',
      '战车御手', '牧羊人', '酿酒作坊工', '采贝商旅', '宗庙乐师'
    ],
    wishes: [
      '希望龟甲上的裂纹给出好兆头，保佑今年风调雨顺。',
      '想亲手铸出一尊纹饰端正的青铜爵。',
      '只盼秋收交完公田租赋，自家锅里还能留几升粟米。',
      '愿出征的兄长早日平安归来，一家人在桑林边重聚。'
    ]
  },
  {
    id: 'chunqiu_zhanguo',
    name: '春秋战国',
    shortName: '战国',
    sealText: '战国',
    periodText: '前770年 - 前221年',
    yearMin: -770,
    yearMax: -221,
    weight: 3.5,
    maleRatio: 0.495, // 连年征战男丁折损较多
    infantMortality: 0.35,
    sealColor: '#8d4332',
    lifespanRange: [26, 62],
    subDynasties: ['春秋', '战国'],
    occupations: [
      '私学弟子', '游说策士', '墨家木匠', '铸剑师', '竹简抄书人',
      '诸侯门客', '齐地盐商', '都江堰修堤工', '采药人', '边关戍卒'
    ],
    wishes: [
      '盼各国不再打仗，关卡少收些税，好把丝绸运去卖钱。',
      '只愿今年别再被征去筑城或打仗，安稳在家陪老娘过冬。',
      '想读完老师案头那几捆竹简，弄明白天下怎么才太平。',
      '想铸出一把又轻又锋利的铜剑，卖个好价钱养家。'
    ]
  },
  {
    id: 'qin_han',
    name: '秦汉时期',
    shortName: '秦汉',
    sealText: '秦汉',
    periodText: '前221年 - 220年',
    yearMin: -221,
    yearMax: 220,
    weight: 7.2,
    maleRatio: 0.51,
    infantMortality: 0.32,
    sealColor: '#b53a2e',
    lifespanRange: [28, 66],
    subDynasties: ['秦朝', '西汉', '东汉'],
    occupations: [
      '乡里亭长', '造纸作坊工', '丝路驼队伙计', '太学生', '铁官冶炼工',
      '织锦工', '郡县文书', '采药郎中', '关中佃农', '楼船水手'
    ],
    wishes: [
      '听说西域的葡萄特别甜，真想跟着商队走一趟看看。',
      '希望这张新造的麻纸平平整整，能多换些铜钱买米。',
      '盼着屯田的麦子今年不闹蝗虫，全家能添两件新麻衣。',
      '想把大夫开的伤寒药方抄全，救活村里发烧的乡亲。'
    ]
  },
  {
    id: 'weijin',
    name: '魏晋南北朝',
    shortName: '魏晋',
    sealText: '魏晋',
    periodText: '220年 - 581年',
    yearMin: 220,
    yearMax: 581,
    weight: 5.2,
    maleRatio: 0.485,
    infantMortality: 0.36,
    sealColor: '#677996',
    lifespanRange: [26, 62],
    subDynasties: ['三国', '西晋', '东晋', '南朝', '北朝'],
    occupations: [
      '竹林隐士', '门阀宾客', '越窑青瓷匠', '石窟雕刻工', '寺院抄经人',
      '江南垦荒农', '军府参谋', '驿站传信骑手', '木屐匠人', '坞堡佃户'
    ],
    wishes: [
      '只愿战火早停，不必携家带口往南逃难，守着几亩薄田终老。',
      '想烧出一窑色如春水、温润透亮的青瓷碗。',
      '盼着石窟这尊造像早日完工，保佑家里人平平安安。',
      '想找一处溪水清澈的山村住下，每天晒太阳喝米酒。'
    ]
  },
  {
    id: 'sui_tang',
    name: '隋唐时期',
    shortName: '隋唐',
    sealText: '隋唐',
    periodText: '581年 - 907年',
    yearMin: 581,
    yearMax: 907,
    weight: 7.8,
    maleRatio: 0.51,
    infantMortality: 0.28,
    sealColor: '#d48a29',
    lifespanRange: [32, 70],
    subDynasties: ['隋朝', '盛唐', '中晚唐'],
    occupations: [
      '长安西市胡饼摊主', '进京赶考举子', '敦煌画工', '运河漕运船工', '三彩陶艺师',
      '乐坊琵琶手', '太医署学徒', '安西边塞士兵', '茶铺煮茶工', '雕版刻书工'
    ],
    wishes: [
      '希望能考中进士，在长安城里买下一处带小院的房子。',
      '愿胡饼摊的芝麻香飘满整条街，攒够钱给女儿置办嫁妆。',
      '盼着边关不再打仗，远去碎叶城的弟弟早点平安回家。',
      '想沿着大运河从扬州一路坐船到洛阳，尝遍两岸早茶。'
    ]
  },
  {
    id: 'wudai',
    name: '五代十国',
    shortName: '五代',
    sealText: '五代',
    periodText: '907年 - 960年',
    yearMin: 907,
    yearMax: 960,
    weight: 1.2, // 时间跨度53年，真实乱世人口与高损耗
    maleRatio: 0.47, // 兵祸连年男性存世比例显著偏低
    infantMortality: 0.40,
    sealColor: '#7c4d6b',
    lifespanRange: [24, 58],
    subDynasties: ['后梁', '后唐', '后晋', '后汉', '后周', '南唐', '吴越'],
    occupations: [
      '江南圩田农人', '吴越海塘筑堤工', '藩镇小兵', '画院学徒', '蜀道挑运工',
      '盐铁作坊工', '抄经书生', '茶行伙计', '南唐织坊工', '渡口船工'
    ],
    wishes: [
      '皇帝换了又换，只盼着别再拉壮丁，让庄稼安稳收进仓。',
      '幸好住在江南吴越，希望海塘修得结实些别淹了田。',
      '只求这几年别再遇上兵荒马乱，一家人能整整齐齐活下去。',
      '想攒几个铜板买块新布，给冬天添一件厚实的棉袄。'
    ]
  },
  {
    id: 'song_yuan',
    name: '宋元时期',
    shortName: '宋元',
    sealText: '宋元',
    periodText: '960年 - 1368年',
    yearMin: 960,
    yearMax: 1368,
    weight: 14.5,
    maleRatio: 0.515,
    infantMortality: 0.27,
    sealColor: '#2d8a88',
    lifespanRange: [34, 72],
    subDynasties: ['北宋', '南宋', '元朝'],
    occupations: [
      '汴京瓦舍说书人', '景德镇窑工', '泉州港海商水手', '书院山长', '点茶师',
      '活字排版工', '行脚货商', '药铺坐堂郎中', '太湖渔民', '宋锦织工'
    ],
    wishes: [
      '想在夜市的酒楼喝一壶热黄酒，听一段新编的话本故事。',
      '愿今年出海去南洋的商船顺风顺水，平安带回一船香料。',
      '盼着这窑青白瓷开窑时少几件裂胎，够全家人一年花销。',
      '想攒钱印一本自己的诗集，哪怕只送给书院里的几个同窗。'
    ]
  },
  {
    id: 'ming',
    name: '明朝',
    shortName: '大明',
    sealText: '大明',
    periodText: '1368年 - 1644年',
    yearMin: 1368,
    yearMax: 1644,
    weight: 13.8,
    maleRatio: 0.525,
    infantMortality: 0.28,
    sealColor: '#c2433a',
    lifespanRange: [36, 74],
    subDynasties: ['明初', '明中期', '晚明'],
    occupations: [
      '青花瓷画师', '徽州行商', '监生', '紫砂壶匠人', '江南织工',
      '远洋水手', '书坊刻书匠', '驿道搬运工', '边镇工匠', '采茶工'
    ],
    wishes: [
      '想在景德镇画出最正宗的一笔苏麻离青，烧出漂亮青花大盘。',
      '盼着这趟茶叶顺利卖成银子，回老家修一栋亮堂的新屋。',
      '愿老天爷下场透雨别再闹旱灾，田里新种的番薯能养活一家人。',
      '想去江南园林里找份闲差，每天喝茶看书晒太阳。'
    ]
  },
  {
    id: 'qing',
    name: '清朝',
    shortName: '清代',
    sealText: '清代',
    periodText: '1644年 - 1911年',
    yearMin: 1644,
    yearMax: 1911,
    weight: 22.0, // 清朝人口突破4亿，占历史出生人口极大比例
    maleRatio: 0.53,
    infantMortality: 0.27,
    sealColor: '#2c5b8c',
    lifespanRange: [38, 75],
    subDynasties: ['康乾时期', '嘉道年间', '晚清'],
    occupations: [
      '票号伙计', '戏园武生', '广州行商通事', '乡塾教书先生', '茶楼跑堂',
      '漕运船工', '闯关东垦荒人', '电报局学徒', '银楼学徒', '药铺伙计'
    ],
    wishes: [
      '盼着闯关东这一路黑土地肥沃，能安安稳稳盖起带热炕的房子。',
      '想看一看报纸上画的火车轮船，弄明白这世界到底变成啥样了。',
      '只求一家老小平平安安，铺子不赔本，冬天有煤烧有白面吃。',
      '想攒够本钱盘下一间小茶馆，不用再看大掌柜脸色。'
    ]
  },
  {
    id: 'republic',
    name: '民国时期',
    shortName: '民国',
    sealText: '民国',
    periodText: '1912年 - 1949年',
    yearMin: 1912,
    yearMax: 1949,
    weight: 6.2,
    maleRatio: 0.515,
    infantMortality: 0.25,
    sealColor: '#6d587d',
    lifespanRange: [40, 80],
    subDynasties: ['民国初年', '黄金十年', '抗战岁月'],
    occupations: [
      '印书馆排版员', '百货店柜员', '小学教员', '人力车拉车工', '报社校对',
      '纺织厂织工', '大学生', '照相馆学徒', '中药房掌柜', '铁路机务员'
    ],
    wishes: [
      '盼着彻底停战太平下来，大街上再也不响起防空警报。',
      '想存够学费考进国立大学，学门真本事去修铁路或建工厂。',
      '只想多拉几趟车攒几块钱，供家里妹妹去新式学堂认字。',
      '希望能去照相馆拍一张全家人整整齐齐的全家福。'
    ]
  },
  {
    id: 'modern_early',
    name: '新中国建设期',
    shortName: '1949-1999',
    sealText: '现代',
    periodText: '1949年 - 1999年',
    yearMin: 1949,
    yearMax: 1999,
    weight: 11.2,
    maleRatio: 0.515,
    infantMortality: 0.045,
    sealColor: '#d6453a',
    lifespanRange: [64, 88],
    subDynasties: ['建国初期', '火红年代', '改革开放'],
    occupations: [
      '国营棉纺厂工人', '乡村赤脚医生', '拖拉机手', '供销社营业员', '石油工人',
      '恢复高考大学生', '个体户摊主', '乡镇企业厂长', '录像厅老板', '邮政投递员'
    ],
    wishes: [
      '想攒钱买一辆“永久牌”自行车和一台缝纫机，让家里高兴高兴。',
      '希望能考上大学走出县城，去看看北京和上海的大楼。',
      '盼着今年承包地收成翻倍，盖起两层红砖新瓦房。',
      '想把南下进来的电子表和牛仔裤全卖出去，在深圳站稳脚跟。'
    ]
  },
  {
    id: 'contemporary',
    name: '当代中国',
    shortName: '当代',
    sealText: '当代',
    periodText: '2000年 - 2026年',
    yearMin: 2000,
    yearMax: 2026,
    weight: 3.2,
    maleRatio: 0.52,
    infantMortality: 0.005,
    sealColor: '#1b599e',
    lifespanRange: [74, 95],
    subDynasties: ['千禧年代', '移动互联时代', '当代'],
    occupations: [
      '软件工程师', '高铁机械师', '非遗手艺人', '外卖骑手', '医院医生',
      '新能源研发员', '社区咖啡店老板', '乡村助农主播', '中小学老师', '航天工程师'
    ],
    wishes: [
      '想做出一个真正帮到普通人的小软件，就算只有几千人在用也好。',
      '希望今年少加点班，抽空带爸妈坐高铁去一趟大理和新疆。',
      '只希望体检报告一切正常，下班回家还能吃上一碗热拌面。',
      '想攒钱买一间带大阳台的小房子，再养一只橘猫。'
    ]
  }
];

// 保留原有行当，并让扩展项进入正常抽卡使用的同一职业池。
for (const era of ERAS) {
  era.occupations.push(...EXTRA_OCCUPATIONS[era.id].map((job) => job.name));
}

export const ERA_MAP: Record<EraId, EraDef> = Object.fromEntries(
  ERAS.map((e) => [e.id, e])
) as Record<EraId, EraDef>;
