import { AgeStage, EraId, RegionId } from '../types/game';

export interface WishEntry {
  text: string;
  stages?: AgeStage[];
  minMonths?: number;
  maxMonths?: number;
  minYear?: number;
  maxYear?: number;
  eras?: EraId[];
  regions?: RegionId[];
  birthplaceInclude?: string[];
  birthplaceExclude?: string[];
  occupationKeywords?: string[];
}

/** 婴幼儿病弱/夭折（remaining <= 6 且已不在世） */
export const INFANT_FRAGILE_WISHES: WishEntry[] = [
  { text: '咿咿……有点冷，只想一直缩在大人暖烘烘的怀里听火堆噼啪响。', eras: ['prehistoric'] },
  { text: '唔哇……没力气哭了，只记得洞口照进来的那一小块暖太阳。', eras: ['prehistoric'] },
  { text: '咿咿……有点烧得迷糊，只想一直缩在阿娘怀里暖暖的。', minYear: -2070, maxYear: 1949 },
  { text: '唔哇……没力气哭了，只记得屋檐下那一小块暖太阳。', minYear: -2070, maxYear: 1949 },
  { text: '唔……外面风呼呼吹，紧紧抓着阿娘衣襟就不怕黑啦。', minYear: -2070, maxYear: 1949 },
  { text: '咿呀……听着摇篮轻轻晃，迷迷糊糊想再多睡一小会儿。', minYear: -2070, maxYear: 1949 },
  { text: '咿呀……身上热热的没精神，想一直被妈妈轻轻拍着背。', minYear: 1950 },
  { text: '唔……攥紧大人的手指不松开，听着轻声哼歌慢慢睡着。', minYear: 1950 },
  { text: '哇……喝完温温的水就想趴在爸爸肩头闭上眼睛。', minYear: 1950 }
];

/** 婴幼儿（0~23个月）：按 0~6 / 7~15 / 16~23 个月细分 */
export const INFANT_WISHES: WishEntry[] = [
  // 0~6 个月：纯拟声与感官
  { text: '咿咿呀呀……（好像饿了，想抓前面晃来晃去的手指）', minMonths: 0, maxMonths: 6 },
  { text: '唔哇唔哇……暖烘烘的，吃完奶就想再眯一小会儿。', minMonths: 0, maxMonths: 6 },
  { text: '咕噜咕噜……盯着头顶晃动的影子，怎么抓也抓不到呀。', minMonths: 0, maxMonths: 6 },
  { text: '啊呜……小脚丫蹬来蹬去，把裹着的小被角蹬开好凉快！', minMonths: 0, maxMonths: 6 },
  { text: '咯咯咯……有人对着我做鬼脸，虽然听不懂但觉得好好玩。', minMonths: 0, maxMonths: 6 },
  { text: '咿呀……打了个大大的奶嗝，睁着圆眼睛好奇打量这个新世界。', minMonths: 0, maxMonths: 6 },
  { text: '唔……闻到熟悉暖暖的味道，一被抱起来立刻就不哭啦。', minMonths: 0, maxMonths: 6 },
  { text: '咿呀……火堆暖暖的，紧紧拽着大人的兽皮角不想撒手。', minMonths: 0, maxMonths: 6, eras: ['prehistoric'] },
  { text: '啊啊……外面鸟叫好好听，想被人抱起来再去看看亮光。', minMonths: 0, maxMonths: 6, minYear: -2070 },
  { text: '咕叽咕叽……盯着窗棂透进来的阳光斑点，挥着小拳头抓呀抓。', minMonths: 0, maxMonths: 6, minYear: -2070, maxYear: 1949 },
  { text: '咿呀……床头挂着的小布老虎晃呀晃，看得眼皮直打架。', minMonths: 0, maxMonths: 6, minYear: 581, maxYear: 1999 },

  // 7~15 个月：学坐、学爬、长牙、咿呀学语
  { text: '啊啊……哒哒！（盯上了旁边亮晶晶的东西，好想啃一口）', minMonths: 7, maxMonths: 15 },
  { text: '咿呀咿呀！牙床痒痒的，抓到什么都想往嘴里塞。', minMonths: 7, maxMonths: 15 },
  { text: '唔唔……扶着边上摇摇晃晃站起来了，快夸夸我呀！', minMonths: 7, maxMonths: 15 },
  { text: '啪啪啪！把手里的小木块敲得咚咚响，自己先乐得直拍手。', minMonths: 7, maxMonths: 15 },
  { text: '哇呀！刚爬到门槛边就被一把拎了回去，我还要往外爬嘛！', minMonths: 7, maxMonths: 15, minYear: -2070 },
  { text: '咯咯……最喜欢大人把我举高高，风吹在脸蛋上痒丝丝的。', minMonths: 7, maxMonths: 15 },
  { text: '哒哒哒……想顺着泥地爬去抓那块圆溜溜的小石子。', minMonths: 7, maxMonths: 15, eras: ['prehistoric'] },
  { text: '啊啊……米糊吃腻啦，眼睛直勾勾盯着大人碗里的热汤。', minMonths: 7, maxMonths: 15, minYear: -2070, maxYear: 1999 },
  { text: '咚咚咚……把拨浪鼓摇得飞快，吓得院里的小鸡扑棱棱乱跑。', minMonths: 7, maxMonths: 15, minYear: 581, maxYear: 1985 },
  { text: '咿呀！想把摇铃摇得响响的，顺便抓一下路过的小猫尾巴。', minMonths: 7, maxMonths: 15, minYear: 1980 },
  { text: '叭叭……刚学会喊两个音，冲着谁都咧着两颗小乳牙笑。', minMonths: 7, maxMonths: 15 },

  // 16~23 个月：刚会蹦词
  { text: '抱抱！不睡不睡，还要出去玩！', minMonths: 16, maxMonths: 23 },
  { text: '吃吃！要甜甜的，还要喝一口热乎乎的汤！', minMonths: 16, maxMonths: 23, minYear: -2070 },
  { text: '走走！拽着大人衣角晃呀晃，想到门外面看狗狗！', minMonths: 16, maxMonths: 23, minYear: -2070 },
  { text: '不要！不要洗脸！扭着身子满屋子撒欢跑来跑去。', minMonths: 16, maxMonths: 23 },
  { text: '看！飞飞！指着天上掠过的小雀儿激动得原地蹦哒。', minMonths: 16, maxMonths: 23 },
  { text: '再来！玩藏猫猫咯咯笑个不停，大人一捂脸就开心得不行。', minMonths: 16, maxMonths: 23 },
  { text: '要！要那个！指着烤得香喷喷的肉块蹦跶个不停。', minMonths: 16, maxMonths: 23, eras: ['prehistoric'] },
  { text: '踩水水！下雨后非要往院子小水洼里踩，溅得满裤脚泥点。', minMonths: 16, maxMonths: 23, minYear: -2070 },
  { text: '糖糖！还要看动画片，再看一集就乖乖睡觉！', minMonths: 16, maxMonths: 23, minYear: 1995 }
];

/** 儿童（2~12岁）与少年（13~17岁） */
export const YOUTH_WISHES: WishEntry[] = [
  // ---- 儿童：远古 ----
  { text: '想捡一颗最圆最滑的鹅卵石，打水漂能比部落里的大哥多漂两下。', stages: ['child'], eras: ['prehistoric'] },
  { text: '盼着今晚烤肉能多撕到一块带油星的，别全被哥哥姐姐抢光啦。', stages: ['child'], eras: ['prehistoric'] },
  { text: '偷偷把几颗酸甜野果藏在树洞里，明早醒来自己一个人吃。', stages: ['child'], eras: ['prehistoric'] },
  { text: '想用细树枝在沙地上画一头大猛犸象，比划给部落里的小朋友看。', stages: ['child'], eras: ['prehistoric'] },
  { text: '希望今天别下暴雨，好跟着阿姐去浅溪边摸几只小螃蟹烤着吃。', stages: ['child'], eras: ['prehistoric'] },

  // ---- 儿童：古代（夏商周 ~ 清/民国） ----
  { text: '盼着赶集那天大人给买串红亮亮的冰糖葫芦，咬一口嘎嘣脆。', stages: ['child'], minYear: 960, maxYear: 1949 },
  { text: '想抓一只全村叫声最响的大蝈蝈，拿高粱秆编个小笼子养着。', stages: ['child'], minYear: -770, maxYear: 1979 },
  { text: '今天先生千万别抽我背书，我还想放学去河边摸两条小泥鳅呢。', stages: ['child'], minYear: -221, maxYear: 1911 },
  { text: '盼着快点过年，能穿上不露脚趾的新布鞋，还能吃上热腾腾的肉饺子。', stages: ['child'], minYear: 581, maxYear: 1979 },
  { text: '想拿泥巴捏个威风凛凛的大将军，和巷口那帮小孩比比谁的更结实。', stages: ['child'], minYear: -2070, maxYear: 1949 },
  { text: '听说镇上来了耍猴戏的，真想从大人腿缝里钻进去看个清楚。', stages: ['child'], minYear: 581, maxYear: 1949 },
  { text: '盼着清明风大点儿，好把糊了一下午的沙燕风筝放得比谁都高！', stages: ['child'], minYear: 581, maxYear: 1979 },
  { text: '偷偷在灶膛灰里埋了块红薯，等会儿趁娘不注意扒出来烫手也得吃。', stages: ['child'], minYear: 1600, maxYear: 1985 },
  { text: '货郎摇着拨浪鼓进村啦，真想拿攒的几枚碎铜钱换个彩绘泥哨子。', stages: ['child'], minYear: 960, maxYear: 1949 },
  { text: '想爬上村口那棵大桑树摘紫黑甜桑葚，吃得满嘴乌紫也不怕挨骂。', stages: ['child'], minYear: -770, maxYear: 1979 },
  { text: '晚上搬个小马扎坐在谷场上，听老爷爷讲狐仙和梁山好汉的故事。', stages: ['child'], minYear: 1368, maxYear: 1979 },
  { text: '希望手里的竹蜻蜓能飞过自家院墙，别再挂在歪脖子枣树枝上啦。', stages: ['child'], minYear: 581, maxYear: 1985 },
  { text: '下大雪啦！明天一早叫上邻家娃去堆个大雪人，拿俩黑炭当眼珠子。', stages: ['child'], minYear: -770, maxYear: 1999, regions: ['zhongyuan', 'guanzhong', 'qilu', 'yanzhao', 'dongbei', 'xibei'] },
  { text: '端午节想在手腕系上五彩长命缕，再去河岸上看大人们划龙舟敲大鼓！', stages: ['child'], minYear: 220, maxYear: 1979, regions: ['jiangnan', 'jingchu', 'lingnan', 'bashu'] },
  { text: '偷偷把家里鸡毛攒成毽子，放学在祠堂前一口气踢满三十个不落地！', stages: ['child'], minYear: 960, maxYear: 1979 },
  { text: '集市上吹糖人的老伯手真巧，真想要一只举在手里舍不得咬的糖孙悟空。', stages: ['child'], minYear: 1580, maxYear: 1979 },
  { text: '盼着庙会那天大人扛我坐在肩头，看高跷队踩着锣鼓点从街口走过来。', stages: ['child'], minYear: 960, maxYear: 1949 },
  { text: '希望今天拾柴早点凑满一背篓，剩下的下午可以去溪水里打水仗！', stages: ['child'], minYear: -770, maxYear: 1949 },

  // ---- 儿童：50~70 年代 ----
  { text: '攒了半个月的糖纸，就想和同桌换一张崭新的水浒烟盒画片。', stages: ['child'], minYear: 1950, maxYear: 1979 },
  { text: '听说晚上大队部放露天电影，早早就搬着小板凳去占第一排啦。', stages: ['child'], minYear: 1955, maxYear: 1982 },
  { text: '好想滚着铁环一路跑回村口，顺便买根三分钱的冰棍解解馋。', stages: ['child'], minYear: 1955, maxYear: 1984 },
  { text: '盼着这学期评上三好学生，领一只带橡皮头的红蓝铅笔和新笔记本。', stages: ['child'], minYear: 1953, maxYear: 1985 },
  { text: '放学在操场跳皮筋、丢沙包，玩到天黑透了听见妈妈喊吃饭才往家跑。', stages: ['child'], minYear: 1955, maxYear: 1995 },
  { text: '攒够两毛钱去小人书摊租一摞连环画，蹲在墙根一口气看个过瘾。', stages: ['child'], minYear: 1955, maxYear: 1986 },

  // ---- 儿童：80~90 年代 ----
  { text: '这包小浣熊干脆面千万别再重复啦，就差一张宋江就能凑齐水浒卡！', stages: ['child'], minYear: 1995, maxYear: 2003 },
  { text: '希望能求爸妈买台小霸王，就说用来学打字，偷偷插上魂斗罗卡带。', stages: ['child'], minYear: 1989, maxYear: 1999 },
  { text: '想拥有一辆带清脆车铃的小自行车，放学跟发小在巷子里骑得飞快。', stages: ['child'], minYear: 1980, maxYear: 2005 },
  { text: '今晚六点半千万别停电，我还要蹲电视机前看《黑猫警长》和《葫芦娃》呢。', stages: ['child'], minYear: 1984, maxYear: 1996 },
  { text: '夏天最盼着听见卖冰棒的吆喝，五分钱一根小豆冰棍能舔好半天。', stages: ['child'], minYear: 1980, maxYear: 1995 },
  { text: '攒了一书包玻璃弹珠，明天课间一定要把高年级那颗大夜光珠赢回来！', stages: ['child'], minYear: 1980, maxYear: 2002 },

  // ---- 儿童：00~10 年代 ----
  { text: '希望周末少写两页练习册，去楼下找小伙伴多拍几局奥特曼卡片。', stages: ['child'], minYear: 2000, maxYear: 2020 },
  { text: '盼着期末考个双百，让爸妈带我去吃一顿带玩具套餐的炸鸡汉堡。', stages: ['child'], minYear: 2000, maxYear: 2019 },
  { text: '偷偷用大人的手机给 QQ 宠物洗个澡，别被发现今天作业还没写完。', stages: ['child'], minYear: 2005, maxYear: 2015 },
  { text: '好想拥有一辆四驱车，放学去文具店门口的塑料跑道上跑赢全班同学！', stages: ['child'], minYear: 2000, maxYear: 2010 },
  { text: '暑假不想去补习班，只想吹着空调抱半个冰西瓜看《喜羊羊》和《虹猫蓝兔》。', stages: ['child'], minYear: 2006, maxYear: 2016 },

  // ---- 儿童：20 年代 ----
  { text: '希望今天作业半小时就能搞定，剩下的时间能安心玩会儿平板。', stages: ['child'], minYear: 2020, maxYear: 2030 },
  { text: '好想拆出一张闪闪发光的隐藏款卡牌，明天带去学校给同桌炫耀一下。', stages: ['child'], minYear: 2020, maxYear: 2030 },
  { text: '盼着周末别再上那么多兴趣班啦，只想去公园草地上疯跑一下午。', stages: ['child'], minYear: 2018, maxYear: 2030 },
  { text: '希望今年寒假能去趟滑雪场或者游乐园，顺便买一个超酷的积木礼盒。', stages: ['child'], minYear: 2020, maxYear: 2030 },

  // ---- 少年：远古 ----
  { text: '想跟在壮年猎手后面学着瞄准，早点靠自己打回第一只猎物。', stages: ['teen'], eras: ['prehistoric'] },
  { text: '希望能敲出一片又薄又利的石刃，让部落里的长辈都点点头。', stages: ['teen'], eras: ['prehistoric'] },
  { text: '学会辨认漫山遍野能吃的根茎和草药，冬天部落里就没人会饿肚子。', stages: ['teen'], eras: ['prehistoric'] },

  // ---- 少年：古代 ----
  { text: '想早点把手艺学精出了师，拿到第一份工钱贴补家里，再给娘扯块新布。', stages: ['teen'], minYear: -770, maxYear: 1949 },
  { text: '偷偷把话本夹在经书底下看，千万别让先生踱步过来一眼瞧见。', stages: ['teen'], minYear: 960, maxYear: 1911 },
  { text: '盼着多认几个字、算盘打得利索些，以后去镇上铺子当个账房先生。', stages: ['teen'], minYear: 581, maxYear: 1949 },
  { text: '听说外头州府热闹得很，真想跟着商队出去见见世面，不窝在山沟里。', stages: ['teen'], minYear: -221, maxYear: 1949 },
  { text: '练了一早上大字手腕都酸了，希望明年县试能顺利中个秀才光耀门楣。', stages: ['teen'], minYear: 1368, maxYear: 1905 },
  { text: '跟着师傅学木匠活三年了，盼着今年能独立打出一张严丝合缝的八仙桌。', stages: ['teen'], minYear: 960, maxYear: 1949 },
  { text: '偷偷在灯下把绣了一半的荷包收好，明天庙会想悄悄送给心仪的人。', stages: ['teen'], minYear: 581, maxYear: 1911 },
  { text: '听走江湖的镖师讲塞外大漠，心里痒痒的，真想仗剑出去闯荡一番。', stages: ['teen'], minYear: 960, maxYear: 1911 },
  { text: '今年农忙帮家里把三亩稻子全收进谷仓，爹终于夸我像个大人啦。', stages: ['teen'], minYear: -221, maxYear: 1949 },

  // ---- 少年：50~70 年代 ----
  { text: '晚上点着煤油灯多做几道数理化题，听说恢复高考了，我也要去闯一闯！', stages: ['teen'], minYear: 1977, maxYear: 1982 },
  { text: '盼着早点进厂当上正式学徒工，领了第一个月工资请全家下馆子。', stages: ['teen'], minYear: 1953, maxYear: 1979 },
  { text: '偷偷在被窝里打着手电筒看《林海雪原》，明天早自习可别打瞌睡。', stages: ['teen'], minYear: 1958, maxYear: 1979 },
  { text: '好想拥有一支英雄牌钢笔别在胸前口袋里，写出来的字肯定倍儿精神！', stages: ['teen'], minYear: 1958, maxYear: 1988 },

  // ---- 少年：80~90 年代 ----
  { text: '攒够零花钱去音像店买盘新磁带，一边戴耳机听歌一边把歌词抄满笔记本。', stages: ['teen'], minYear: 1983, maxYear: 1999 },
  { text: '借来的金庸武侠小说明天就要还了，今晚熬夜也得把大结局看完！', stages: ['teen'], minYear: 1985, maxYear: 2002 },
  { text: '希望能攒够压岁钱买双帅气的篮球鞋，在学校水泥球场上好好露一手。', stages: ['teen'], minYear: 1988, maxYear: 2010 },
  { text: '课间和同桌在演草纸上画满《灌篮高手》，盼着周末去街机厅打两局拳皇。', stages: ['teen'], minYear: 1994, maxYear: 2003 },

  // ---- 少年：00~10 年代 ----
  { text: '想把周杰伦的新歌全拷进 MP3 里，放学路上单曲循环到家。', stages: ['teen'], minYear: 2001, maxYear: 2012 },
  { text: '希望今年中考高考超常发挥，去外面的大城市念大学、看看新世界。', stages: ['teen'], minYear: 2000, maxYear: 2026 },
  { text: '周末想和好朋友去网吧开两小时黑，顺便给 QQ 空间换首最酷的背景音乐。', stages: ['teen'], minYear: 2004, maxYear: 2014 },
  { text: '偷偷在晚自习传纸条千万别被班主任抓包，毕业照一定要站到好朋友旁边。', stages: ['teen'], minYear: 2000, maxYear: 2020 },

  // ---- 少年：20 年代 ----
  { text: '好想放假睡到自然醒，把积攒的番剧一口气刷完，谁也别叫我写卷子。', stages: ['teen'], minYear: 2018, maxYear: 2030 },
  { text: '希望这次月考排名能往前蹦一截，顺便悄悄和喜欢的人分到同一个考场。', stages: ['teen'], minYear: 2015, maxYear: 2030 },
  { text: '盼着高考完能和死党来一场毕业旅行，去海边看日出、拍一整本胶片照。', stages: ['teen'], minYear: 2020, maxYear: 2030 }
];

/** 成年人：按时代与精准年代的口语白话 + 历史小梗 */
export const ERA_ADULT_WISHES: WishEntry[] = [
  // 远古
  { text: '今晚山洞里的火堆可千万别灭，明天顺顺当当砸只肥兔子回来加餐！', eras: ['prehistoric'] },
  { text: '磨了三天这把石斧总算顺手了，明早进林子希望能多带点干果和肉。', eras: ['prehistoric'] },
  { text: '老天爷行行好，河水别再涨啦，刚收起来的粟米罐子可经不起泡。', eras: ['prehistoric'] },
  { text: '把这块兽皮缝得密实点，半夜起风时家里娃儿就不用缩成一团啦。', eras: ['prehistoric'] },
  { text: '今天烧出来的彩陶罐花纹真漂亮，留着装满山泉水能用好些年。', eras: ['prehistoric'], minYear: -8000 },
  { text: '希望寒冬早点过去，冰雪融化后河谷里就能重新长出嫩绿野菜。', eras: ['prehistoric'] },

  // 夏商西周
  { text: '盼着巫祝烤出来的龟甲裂纹给个好兆头，今年风调雨顺别闹旱。', eras: ['xia_shang_zhou'] },
  { text: '交完公田里的租子，自家陶罐里还能剩几升小米，这个冬天就踏实了。', eras: ['xia_shang_zhou'] },
  { text: '手头这尊青铜爵快出模了，千万别有砂眼，不然大匠师又得皱眉头。', eras: ['xia_shang_zhou'] },
  { text: '就盼出征的大哥平平安安回来，一家人坐在桑树底下喝口热米酒。', eras: ['xia_shang_zhou'] },
  { text: '今年蚕桑长势喜人，织出的细帛交完贡赋，还能换几串海贝贴补家用。', eras: ['xia_shang_zhou'] },
  { text: '新修的夯土屋墙厚实暖和，盼着一家老小顺顺当当熬过凛冬。', eras: ['xia_shang_zhou'] },

  // 春秋战国
  { text: '各诸侯国别整天打来打去了，过个关卡收三道税，这趟丝绸都快白跑了。', eras: ['chunqiu_zhanguo'] },
  { text: '只求今年别被征去修城墙打仗，安安稳稳在家侍弄两亩薄田陪老娘过冬。', eras: ['chunqiu_zhanguo'] },
  { text: '案头那几捆竹简沉得要命，啥时候能啃完去诸侯门下混口饭吃呀。', eras: ['chunqiu_zhanguo'] },
  { text: '听说蜀地修了大堰不淹田了，真盼着咱这儿也能年年安稳打粮食。', eras: ['chunqiu_zhanguo'], minYear: -256 },
  { text: '换上新铸的铁犁耕地省力多啦，今年秋收准能比往年多打两石粟米。', eras: ['chunqiu_zhanguo'], minYear: -475 },
  { text: '听说城里来了一位能言善辩的游士，收工后真想去市集凑个热闹听听。', eras: ['chunqiu_zhanguo'] },

  // 秦汉
  { text: '修驰道、戍边关可千万别再抽到我了，安稳在家过小日子比啥都强。', eras: ['qin_han'], maxYear: -206 },
  { text: '听说西域来的葡萄和石榴甜得掉牙，真想跟着商队去长长见识。', eras: ['qin_han'], minYear: -138 },
  { text: '新抄的麻纸平平整整，比扛一车竹简轻快多了，希望能多换几串五铢钱。', eras: ['qin_han'], minYear: -118 },
  { text: '今年麦子长势不错，只要别闹蝗虫，入冬就能给全家添两件新麻衣。', eras: ['qin_han'] },
  { text: '统一了钱币和斤两确实省心，跑一趟郡县做买卖再也不用带三杆秤了。', eras: ['qin_han'], minYear: -220 },
  { text: '夜里读着竹简眼皮打架，真盼着灯油别灭、明天能背过夫子留的策论。', eras: ['qin_han', 'weijin'] },
  { text: '去乡里市集打一壶新酿的浊酒，切两块酱肉，喊上邻家老哥叙叙旧。', eras: ['qin_han'] },
  { text: '只盼今年赋税轻减些，攒下几千五铢钱替儿子把亲事热热闹闹办了。', eras: ['qin_han'], minYear: -118 },

  // 魏晋南北朝
  { text: '别再打仗往南逃难啦，找个山清水秀的村子种点菜、晒晒太阳多舒坦。', eras: ['weijin'] },
  { text: '学名士穿着木屐上山看风景，结果差点崴着脚，还是踏实喝口米酒实在。', eras: ['weijin'] },
  { text: '这窑越窑青瓷总算烧出春水一样的青色了，拿到市集上准能卖个好价。', eras: ['weijin'] },
  { text: '只盼家里人个个身子硬朗，别沾上时疫，安稳把今年熬过去。', eras: ['weijin'] },
  { text: '坞堡里的庄稼今年收成不错，只要山外兵马不来骚扰，日子就还算安稳。', eras: ['weijin'] },
  { text: '抄完这一卷佛经就能领到工钱，晚上给家里娃儿买两块热腾腾的炊饼。', eras: ['weijin'], minYear: 300 },
  { text: '春天在溪水边曲水流觞凑个热闹，虽写不出好诗，喝两杯米酒也畅快。', eras: ['weijin'] },

  // 隋唐
  { text: '发了俸钱先去西市买两张热腾腾的芝麻胡饼，顺道听两曲琵琶解解乏。', eras: ['sui_tang'] },
  { text: '长安城里的房租一年比一年贵，真盼着今年春闱中个进士扬眉吐气！', eras: ['sui_tang'], minYear: 618 },
  { text: '沿着大运河从扬州一路摇船北上，沿途吃遍码头热汤面，想想都美。', eras: ['sui_tang'], minYear: 605 },
  { text: '盼着边关平平安安不再起战事，远在安西的弟弟早点调回老家团圆。', eras: ['sui_tang'], minYear: 640 },
  { text: '长安东市的胡姬酒肆听说又来了新曲子，发了月俸一定拉上同窗去听听。', eras: ['sui_tang'], minYear: 618 },
  { text: '今年蚕茧长得又白又大，缫完丝去镇上换几匹细绢，给家里娃儿裁新衫。', eras: ['sui_tang', 'song_yuan', 'ming'] },
  { text: '曲江池边牡丹开得正盛，歇沐日带上点心茶壶，全家去赏花踏青！', eras: ['sui_tang'], minYear: 650 },
  { text: '宵禁鼓声还没敲响，赶紧去坊门口买两斤樱桃酪带回家哄娘子开心。', eras: ['sui_tang'], minYear: 618 },
  { text: '雕版印出来的诗集卖得真快，连街头挑夫都能随口背两句白乐天的诗。', eras: ['sui_tang'], minYear: 800 },

  // 五代十国
  { text: '城头的大王换了一茬又一茬，咱老百姓不求别的，别拉壮丁、庄稼能进仓就行。', eras: ['wudai'] },
  { text: '幸亏今年海塘修得结实，海潮没倒灌进稻田，年底总算能吃上白米饭。', eras: ['wudai'] },
  { text: '多攒几个铜板扯块厚棉布，冬天风硬，别让家里老人冻着了。', eras: ['wudai'] },
  { text: '盼着早日天下太平，商路通畅些，手里这批茶叶运出去就能卖上好价钱。', eras: ['wudai'] },

  // 宋元（高频时期，大幅扩充）
  { text: '忙完一天活计，晚上偷溜去瓦舍听段新编话本，再温一壶热黄酒，美得很！', eras: ['song_yuan'] },
  { text: '手里攒了些交子，可千万别印太多贬值了，我还指着它盘个小铺面呢。', eras: ['song_yuan'], minYear: 1024, maxYear: 1279 },
  { text: '听说泉州港出海跑一趟南洋能赚大钱，只求船队顺风顺水、平安靠岸。', eras: ['song_yuan'] },
  { text: '明早早点去茶坊点一碗沫饽绵密的茶，顺便跟邻座打听打听今年粮价。', eras: ['song_yuan'] },
  { text: '汴河夜市灯火通明，收了摊先去吃碗热腾腾的羊杂汤配旋炙猪皮肉！', eras: ['song_yuan'], maxYear: 1126 },
  { text: '临安御街的糖炒栗子香飘半条街，买一纸包揣怀里暖手又解馋。', eras: ['song_yuan'], minYear: 1130, maxYear: 1276 },
  { text: '这批景德镇青白瓷烧得温润如玉，装船运去码头准能卖出个好价钱。', eras: ['song_yuan'] },
  { text: '新买了一册活字印的农书和药方，农闲时翻两页，全村人都来借着抄。', eras: ['song_yuan'], minYear: 1050 },
  { text: '今晚戏台唱关汉卿的新杂剧，早早占个前排长凳，顺便买把炒豆子嗑。', eras: ['song_yuan'], minYear: 1271 },
  { text: '茶坊里刚挂出新书目，收了工去占个前排木凳，听一段热热闹闹的说书。', eras: ['song_yuan', 'ming', 'qing'] },
  { text: '元宵节州桥夜市挂满花灯，牵着家里老小去看百戏杂耍，人挤人也乐呵。', eras: ['song_yuan'] },
  { text: '今年早稻熟得快，占城稻真是顶用，交完税粮家里谷仓还是满满当当！', eras: ['song_yuan'], minYear: 1012 },

  // 明朝（高频时期，大幅扩充）
  { text: '这回乡试可千万别再落榜了，不然回村里街坊邻居问起来怪臊得慌。', eras: ['ming'] },
  { text: '新种的那片番薯居然真顶饱！老天爷再下场透雨，全家今年就不愁饿肚子了。', eras: ['ming'], minYear: 1593 },
  { text: '这趟跑完徽州茶市把银子落袋，回老家盖两间敞亮砖瓦房，风风光光娶媳妇。', eras: ['ming'] },
  { text: '想攒点闲钱买几本刚刻好的《三国》和《水浒》话本，冬夜烤着火慢慢翻。', eras: ['ming'] },
  { text: '书铺里新上了《西游记》，花几个铜板租回家，全家围着油灯听我念孙悟空！', eras: ['ming'], minYear: 1592 },
  { text: '松江织出来的紫花棉布又厚实又耐穿，今年卖完这批布，娃的束脩就有着落了。', eras: ['ming'] },
  { text: '趁着天晴把院里晒干的玉米棒子收进仓，今年这新粮种产量真是喜人。', eras: ['ming'], minYear: 1560 },
  { text: '运河码头人来人往，摆个热面摊子起早贪黑，一个月也能攒下二两碎银。', eras: ['ming'] },
  { text: '听说城南戏园子新排了《牡丹亭》，攒够闲钱真想去听一折游园惊梦。', eras: ['ming'], minYear: 1598 },
  { text: '一条鞭法改成直接交银子省了不少折腾，只盼今年碎银成色别被官称压秤。', eras: ['ming'], minYear: 1581 },
  { text: '入冬前把地窖里的白菜萝卜码齐整，炉火旺旺的，一家人守岁就不怕冷。', eras: ['ming', 'qing'], maxYear: 1911 },
  { text: '趁着端午市集把家里编的竹席草帽全卖掉，顺便称两斤猪肉回家包粽子。', eras: ['ming'] },

  // 清朝（第一大高频时期 22%，大幅扩充到 14+ 条）
  { text: '抽空去茶馆花两个铜板听段京戏，再嗑把瓜子，一天的乏劲儿就全散了。', eras: ['qing'], minYear: 1790 },
  { text: '听说报纸上画的火车跑得比快马还快，真想亲眼瞧瞧这世道变成啥样了。', eras: ['qing'], minYear: 1875 },
  { text: '盼着今年银钱周转顺当，铺子不亏本，入冬前把煤球和白面都备齐。', eras: ['qing'] },
  { text: '等攒够了本钱自己盘间小茶摊，再也不用整天看大掌柜的脸色干活啦。', eras: ['qing'] },
  { text: '刚从书摊借到一本《聊斋志异》，晚上点着油灯看狐仙故事，既害怕又上瘾。', eras: ['qing'], minYear: 1766 },
  { text: '听说《红楼梦》后四十回终于续全了，攒几吊钱买部木刻本珍藏在箱底。', eras: ['qing'], minYear: 1791 },
  { text: '今年山坡上种的玉米和红薯大丰收，全家大小再也不用啃榆树皮度春荒啦。', eras: ['qing'] },
  { text: '闯关东这一路风餐露宿，只要在黑土地上扎下根，明年就能接爹娘过来享福！', eras: ['qing'], minYear: 1860 },
  { text: '在票号当学徒熬了三年，盼着年底分红多发几两纹银，寄回老家修修祖屋。', eras: ['qing'], minYear: 1823 },
  { text: '过年提前把窗花剪好、灶糖买齐，再贴上一副红彤彤的新春联才算有年味。', eras: ['qing'] },
  { text: '城里开了电报局，听说千里之外的消息一眨眼就能传到，真是稀奇得很。', eras: ['qing'], minYear: 1881 },
  { text: '天刚蒙蒙亮就挑着担子进城卖鲜菜，赶在午时前卖完，还能吃碗热浇头面。', eras: ['qing'] },
  { text: '今年河道安稳没发大水，田里稻谷颗粒饱满，年底给闺女扯块红花洋布做新袄。', eras: ['qing'], minYear: 1850 },
  { text: '盼着今年顺顺当当别生大病，手头存下点体己钱，逢年过节桌上多添两道硬菜。', minYear: -221, maxYear: 1949 },

  // 民国
  { text: '盼着彻底停战太平下来，晚上睡觉再也不用听着防空警报往防空洞跑。', eras: ['republic'], minYear: 1931 },
  { text: '攒点工钱带全家去照相馆拍张整整齐齐的全家福，装在相框里挂墙上。', eras: ['republic'] },
  { text: '今天多拉几趟活，晚上回家称半斤猪肉包饺子，顺道给妹妹买支新铅笔。', eras: ['republic'] },
  { text: '希望能存够学费去新式学校念书，学门修铁路或者画图纸的真本事。', eras: ['republic'] },
  { text: '下班路过报摊花几个铜板买份晚报，泡壶茉莉花茶看看外头天下大势。', eras: ['republic'] },
  { text: '城里电影院刚上映无声新片，周末攒够票钱带家人去见识见识洋玩意儿。', eras: ['republic'], minYear: 1920 },
  { text: '物价一天一个样，只盼手里这点薪水能稳稳换回一袋白面，一家人吃顿饱饭。', eras: ['republic'], minYear: 1938 },

  // 50~60 年代
  { text: '把攒了好久的粮票和布票收好，年底给全家一人扯身新咔叽布衣裳。', minYear: 1953, maxYear: 1974 },
  { text: '盼着今年评上先进生产者，顺便再攒攒钱，买辆叮当响的二八大杠自行车！', minYear: 1955, maxYear: 1978 },
  { text: '晚上吃完饭去大院里听广播匣子，顺便去扫盲夜校多认二十个常用字。', minYear: 1950, maxYear: 1968 },
  { text: '领了一张缝纫机票高兴得一宿没睡，以后一家老小的衣裳再也不用纯手工缝啦。', minYear: 1958, maxYear: 1978 },
  { text: '今天车间超额完成指标，食堂晚上加菜有红烧肉，端着搪瓷缸早早就去排队！', minYear: 1953, maxYear: 1978 },

  // 70 年代
  { text: '凑齐自行车、缝纫机、手表和收音机这“三转一响”，婚事就能风风光光办啦。', minYear: 1970, maxYear: 1982 },
  { text: '听说恢复高考了！白天上完工晚上接着复习，说啥也要去考场拼一把！', minYear: 1977, maxYear: 1981 },
  { text: '今年队里分红能多几块钱就好了，过年想买台红灯牌收音机放屋里听评书。', minYear: 1970, maxYear: 1979 },
  { text: '攒够工业券买了一块上海牌机械表，戴在手腕上走路都恨不得把袖子挽高点。', minYear: 1970, maxYear: 1983 },

  // 80 年代
  { text: '发了工资想去烫个时髦卷发、买条喇叭裤，周末约朋友去舞厅跳两曲。', minYear: 1980, maxYear: 1989 },
  { text: '听说南边深圳到处是机会，真想带点电子表和牛仔裤过去试试水！', minYear: 1982, maxYear: 1992 },
  { text: '今年承包地收成翻倍的话，就把老泥房翻盖成两层红砖新瓦房，气派！', minYear: 1980, maxYear: 1990 },
  { text: '下班钻录像厅看场港片，顺便买盘邓丽君的磁带回家用录音机听。', minYear: 1982, maxYear: 1993 },
  { text: '盼着今年家里能添台 14 寸黑白电视机，晚上全院邻居搬着小板凳来凑热闹。', minYear: 1980, maxYear: 1988 },
  { text: '辞掉铁饭碗摆起个体服装摊，虽然起早贪黑，但数着自己挣的钞票心里真踏实。', minYear: 1983, maxYear: 1992 },

  // 90 年代
  { text: '盼着单位今年分房能排上号，再攒点钱给家里装部座机，腰上别个 BB 机。', minYear: 1990, maxYear: 1998 },
  { text: '下班赶紧往家赶，今晚八点电视里放《还珠格格》，一集都不能落下！', minYear: 1998, maxYear: 2000 },
  { text: '想攒钱买台 21 寸大彩电，过年一家人围着看春晚，那才叫热闹。', minYear: 1990, maxYear: 1999 },
  { text: '咬咬牙学学电脑五笔打字，听说以后找体面工作都离不开这玩意儿。', minYear: 1993, maxYear: 2002 },
  { text: '周末去新华书店淘两本畅销书，顺便给家里新买的 VCD 挑几张正版光盘。', minYear: 1995, maxYear: 2001 },

  // 00 年代
  { text: '定好闹钟半夜爬起来去好友 QQ 空间偷菜，顺便别忘了给自家菜地除草！', minYear: 2008, maxYear: 2012 },
  { text: '攒了几个月工资，真想去北京鸟巢亲眼看一场 2008 年奥运会比赛！', minYear: 2006, maxYear: 2008 },
  { text: '刚办了宽带包月，下班回家上论坛逛逛、听听周杰伦的新专辑，舒坦。', minYear: 2001, maxYear: 2009 },
  { text: '房价怎么涨这么快呀，希望能早点凑够首付，在城里安个属于自己的小窝。', minYear: 2005, maxYear: 2019 },
  { text: '盼着发了年终奖把用了好几年的翻盖手机换掉，顺便给家里添台空调。', minYear: 2003, maxYear: 2010 },

  // 10 年代
  { text: '双十一零点网速可千万别卡，购物车里蹲了半年的好东西必须抢到！', minYear: 2012, maxYear: 2021 },
  { text: '盼着今年过年家族群发红包时手速快一点，怎么每次都只抢到几分钱呀。', minYear: 2015, maxYear: 2024 },
  { text: '下班点份热乎外卖，瘫在沙发上刷两集剧，再和朋友开黑赢两把再睡。', minYear: 2014, maxYear: 2022 },
  { text: '今年一定要抽空坐高铁出去玩一趟，别让年假又白白过期作废了。', minYear: 2011, maxYear: 2026 },
  { text: '早起去早市挑两把带着露水的新鲜青菜，中午炖一锅热气腾腾的排骨汤。', minYear: 1985, maxYear: 2030 },
  { text: '今年一定挤出几天假带爸妈出去转转，别老说等有空，一等又是一年。', minYear: 2005, maxYear: 2030 },

  // 20 年代
  { text: '早 C 晚 A 续命可以，但今年体检报告求求一定全绿，别再让我熬夜加班啦。', minYear: 2020, maxYear: 2030 },
  { text: '希望今年顺利上岸，周末能当一回特种兵，坐高铁去吃顿正宗地方小吃！', minYear: 2021, maxYear: 2030 },
  { text: '抢演唱会门票每次都秒空，下次开票求求手气爆棚让我抢到一张山顶票吧！', minYear: 2022, maxYear: 2030 },
  { text: '攒钱买间带大阳台的小房子，养一只胖橘猫，下班吹吹风吃碗热拌面。', minYear: 2020, maxYear: 2030 },
  { text: '周末不想看手机消息了，只想去郊外露营晒太阳、煮一壶手冲咖啡放空。', minYear: 2020, maxYear: 2030 },
  { text: '盼着今年副业有点小起色，顺便把收藏夹里吃灰的健身计划真正捡起来。', minYear: 2020, maxYear: 2030 },
  { text: '不求暴富，只求存款稳稳上涨、睡眠香甜，每天都能吃到合胃口的三顿饭。', minYear: 2020, maxYear: 2030 }
];

/** 12 大地域超轻口音 + 本地生活梗（仅在合适年代和地名生效，避免错配） */
export const REGIONAL_WISHES: WishEntry[] = [
  // 中原
  { text: '明早起个大早喝碗热乎胡辣汤配油馍头，干活才得劲，你说中不中？', regions: ['zhongyuan'], minYear: 1850 },
  { text: '今年麦子收成稳当，一家人吃上热腾腾的烩面，日子就算过舒坦了。', regions: ['zhongyuan'], minYear: 1950 },
  { text: '盼着黄河别发大水，庄稼顺顺当当收进院，全家安稳过个好年。', regions: ['zhongyuan'], minYear: -770, maxYear: 1949 },
  { text: '傍晚搬条长凳坐村口听段豫剧梆子，唱得真得劲，一天的累全跑光了。', regions: ['zhongyuan'], minYear: 1750 },
  { text: '今年秋收完麦茬地翻得透透的，盼着明年开春下场瑞雪兆丰年。', regions: ['zhongyuan'], minYear: -221, maxYear: 1979 },

  // 江南
  { text: '明早去巷口老店吃碗头汤阳春面，再晃去茶馆听听评弹，灵光得很。', regions: ['jiangnan'], minYear: 1600 },
  { text: '梅雨季快点过去吧，衣裳晾了好几天都潮乎乎的，盼着出个大太阳。', regions: ['jiangnan'], minYear: 581 },
  { text: '手头这批丝绸能卖个好价，晚上就称两斤熟菜配黄酒，惬意得很。', regions: ['jiangnan'], minYear: 581, maxYear: 1949 },
  { text: '清明前抢着采完这批明前嫩茶，炒出满屋兰花香，准能卖个好价钱。', regions: ['jiangnan'], minYear: 960 },
  { text: '秋天蟹肥菊黄，攒点闲钱买两只肥美大闸蟹，温壶花雕慢慢剥着吃。', regions: ['jiangnan'], minYear: 960 },
  { text: '摇着乌篷船穿过青石拱桥，听两岸邻里用吴侬软语拉家常，日子慢悠悠的。', regions: ['jiangnan'], minYear: 960, maxYear: 1979 },

  // 巴蜀
  { text: '忙完这阵儿约几个老友摆摆龙门阵，再烫顿麻辣火锅，巴适得很！', regions: ['bashu'], minYear: 1900 },
  { text: '难得今天出了大太阳，赶紧搬根竹椅去茶馆坝子晒太阳喝花茶，安逸！', regions: ['bashu'], minYear: 1644 },
  { text: '蜀道虽然难走，只要这趟山货顺顺当当运出去，回来就能过个肥年。', regions: ['bashu'], minYear: -221, maxYear: 1949 },
  { text: '晚上回家炒盘回锅肉配碗泡菜，再听段川剧变脸，这小日子没得说！', regions: ['bashu'], minYear: 1750 },
  { text: '盼着岷江水稳稳流进千亩良田，天府之国年年丰收，家家米缸满当当。', regions: ['bashu'], minYear: -221, maxYear: 1949 },

  // 岭南（严格区分广府粤语、海南、广西）
  {
    text: '今天唔想加班啦，只想早点收工去饮个早茶，整一笼虾饺一壶普洱。',
    regions: ['lingnan'],
    minYear: 1980,
    birthplaceExclude: ['海南', '琼州', '海口', '三亚', '崖州', '广西', '桂林', '南宁', '柳州']
  },
  {
    text: '天气又湿又热，下班回家喝一碗老火靓汤去去湿，整个人才精神。',
    regions: ['lingnan'],
    minYear: 1600,
    birthplaceExclude: ['海南', '琼州', '海口', '三亚', '崖州']
  },
  {
    text: '盼着今年顺风顺水多揾点钱，一家人平平安安、有啖好食就最开心。',
    regions: ['lingnan'],
    minYear: 1840,
    birthplaceExclude: ['海南', '琼州', '海口', '三亚', '崖州', '广西', '桂林', '南宁', '柳州']
  },
  {
    text: '傍晚去骑楼下斩半只白切鸡配姜葱蓉，夏夜吹着江风喝杯凉茶真舒服。',
    regions: ['lingnan'],
    minYear: 1900,
    birthplaceExclude: ['海南', '琼州', '海口', '三亚', '崖州', '广西', '桂林', '南宁', '柳州']
  },
  {
    text: '傍晚吹着海风去巷口喝碗冰凉的清补凉，再来颗刚砍开的甜椰子，舒坦极了。',
    regions: ['lingnan'],
    minYear: 1950,
    birthplaceInclude: ['海南', '琼州', '海口', '三亚', '崖州']
  },
  {
    text: '盼着今年台风绕道走，椰林槟榔好收成，渔船出海满载而归。',
    regions: ['lingnan'],
    minYear: 581,
    birthplaceInclude: ['海南', '琼州', '海口', '三亚', '崖州']
  },
  {
    text: '大清早嗦一碗酸笋配卤水的热米粉，嗦完精神抖擞再去忙活一天！',
    regions: ['lingnan'],
    minYear: 1920,
    birthplaceInclude: ['广西', '桂林', '南宁', '柳州']
  },
  {
    text: '漓江烟雨蒙蒙的，摇着竹筏把这批竹编山货运到渡口，顺路歇歇脚。',
    regions: ['lingnan'],
    minYear: 581,
    maxYear: 1949,
    birthplaceInclude: ['广西', '桂林', '南宁', '柳州']
  },

  // 关中
  { text: '干完活去巷口咥一碗宽面条油泼面，多放辣子蒜瓣，那才叫美得很！', regions: ['guanzhong'], minYear: 1644 },
  { text: '天冷了就馋那一碗热腾腾的羊肉泡馍，自己慢慢掰馍，吃完整身暖和。', regions: ['guanzhong'], minYear: 960 },
  { text: '关中这片地今年只要不旱，麦子熟了满院飘香，心里头就踏实得很。', regions: ['guanzhong'], minYear: -221, maxYear: 1949 },
  { text: '傍晚城墙根下吼两嗓子秦腔，痛快淋漓，啥烦心事儿都吹散了。', regions: ['guanzhong'], minYear: 1644 },

  // 齐鲁
  { text: '下班找老伙计喝两杯冰啤酒、来盘辣炒蛤蜊，吹着海风聊聊天，敞亮！', regions: ['qilu'], minYear: 1980 },
  { text: '卷一张刚烙好的热煎饼配大葱大酱，咬一口喷香，干啥活都有劲儿。', regions: ['qilu'], minYear: 1368 },
  { text: '咱办事就图个实在敞亮，盼着今年生意顺当，一家老小都健健康康。', regions: ['qilu'], minYear: -221, maxYear: 1979 },
  { text: '趁着退潮去海滩赶海挖蛤蜊，提着满满一小桶海鲜回家炖豆腐汤。', regions: ['qilu'], minYear: 581, birthplaceInclude: ['青岛', '烟台', '威海', '登州', '莱州', '日照'] },

  // 燕赵
  { text: '吃罢晚饭去胡同口遛遛弯儿，听老大爷们侃会儿大山，别提多痛快。', regions: ['yanzhao'], minYear: 1644 },
  { text: '大清早来碗热乎早点配俩烧饼，忙活完一天早点回家歇着，舒坦。', regions: ['yanzhao'], minYear: 1850 },
  { text: '今年风沙小点儿，庄稼收成稳稳当当，冬天屋里烧暖和些就知足啦。', regions: ['yanzhao'], minYear: -221, maxYear: 1979 },
  { text: '冬天零下好几度，约上三五知己围着铜锅涮羊肉，热气腾腾才叫过瘾！', regions: ['yanzhao'], minYear: 1700 },

  // 荆楚
  { text: '明早起个早床过个早，拌一碗芝麻酱香喷喷的热干面，一天都得劲！', regions: ['jingchu'], minYear: 1940 },
  { text: '夏天闷热得受不了，晚上就想搬张竹床去江边吹吹风、吃块冰西瓜。', regions: ['jingchu'], minYear: 1644 },
  { text: '江水稳稳当当不涨潮，鱼虾满舱、稻子丰收，咱这日子就越过越红火。', regions: ['jingchu'], minYear: -221, maxYear: 1949 },
  { text: '秋风一起就馋那锅煨得粉糯鲜香的莲藕排骨汤，喝完浑身都舒坦。', regions: ['jingchu'], minYear: 960 },

  // 东北
  { text: '外面这天儿贼冷，晚上高低得整顿铁锅炖，再把热炕烧得暖乎乎的！', regions: ['dongbei'], minYear: 1850 },
  { text: '忙完这一阵儿叫上哥们儿整点小烧烤、唠唠嗑，啥烦心事儿都抛脑后。', regions: ['dongbei'], minYear: 1985 },
  { text: '黑土地肥着呢，盼着今年风调雨顺多打粮食，入冬猫冬吃酸菜炖粉条！', regions: ['dongbei'], minYear: 1700, maxYear: 1985 },
  { text: '趁着天还没上冻赶紧把秋菜腌进大缸，冬天屋里吃着冻梨听雪落。', regions: ['dongbei'], minYear: 1800 },

  // 西北
  { text: '大清早扎进面馆来碗一清二白的热牛肉面，加勺油泼辣子，攒劲得很！', regions: ['xibei'], minYear: 1920 },
  { text: '风沙吹了一整天，就盼着晚上回到暖屋里喝碗热砖茶、吃块手抓羊肉。', regions: ['xibei'], minYear: -138 },
  { text: '盼着今年河西走廊商队络绎不绝，铺子生意红火，家人平安顺遂。', regions: ['xibei'], minYear: -138, maxYear: 1911 },
  { text: '瓜果熟透了甜得像蜜，趁着赶巴扎多换些布匹茶叶带回家过冬。', regions: ['xibei'], minYear: 581 },

  // 云贵
  { text: '雨季一到山里菌子全冒头了，就盼着吃顿鲜掉眉毛的菌子汤，可别见小人！', regions: ['yungui'], minYear: 1800 },
  { text: '今天太阳暖洋洋的，不想赶时间，就想慢慢喝杯茶、逛逛菜市场。', regions: ['yungui'], minYear: 1644 },
  { text: '山路虽然绕，只要家里人平平安安、吃得香睡得稳，日子就甜得很。', regions: ['yungui'], minYear: 581, maxYear: 1979 },
  { text: '赶着马帮翻过几道山梁，只要这批普洱茶平安送到城里，今年就发啦。', regions: ['yungui'], minYear: 1368, maxYear: 1949 },

  // 港澳台
  { text: '好想赶紧收工去夜市买杯珍珠奶茶配盐酥鸡，今天真的忙到快没电啦。', regions: ['gangaotai'], minYear: 1990 },
  { text: '下午偷闲去茶餐厅叫杯冻柠茶配菠萝油，喘口气再接着拼吧。', regions: ['gangaotai'], minYear: 1960 },
  { text: '盼着今年台风别正面吹过来，出海打鱼做生意都平平安安、顺顺利利。', regions: ['gangaotai'], minYear: 1600 }
];

/** 职业轻联动口语池 */
export const OCCUPATION_WISHES: WishEntry[] = [
  { text: '希望今天代码一把跑通，千万别在周五下班前线上出 bug！', occupationKeywords: ['软件', '研发'] },
  { text: '求求产品经理这周别再临时改需求了，我想准点下班去吃顿好的。', occupationKeywords: ['软件', '研发'] },
  { text: '这几单千万别超时，跑完高峰赶紧找阴凉地儿灌两大口冰水。', occupationKeywords: ['外卖'] },
  { text: '盼着今天顺顺当当全是好评，天黑前跑完单数早点回家陪家人吃晚饭。', occupationKeywords: ['外卖'] },
  { text: '盼着今天值班平平安安没急诊大抢救，下班能安稳睡个整觉。', occupationKeywords: ['医生', '郎中', '太医'] },
  { text: '抓完这副草药叮嘱病人按时煎服，只要乡亲们病愈康健，累点也值了。', occupationKeywords: ['郎中', '太医', '药'] },
  { text: '希望班上这帮娃儿今天别太闹腾，少操点心，嗓子快冒烟啦。', occupationKeywords: ['老师', '教员', '私学', '山长', '乡塾'] },
  { text: '看着这批学生个个识字明理、有出息，当一辈子教书先生心里头最欣慰。', occupationKeywords: ['老师', '教员', '私学', '山长', '乡塾'] },
  { text: '边关这风沙刮得睁不开眼，盼着换防那天早点回家喝口热汤。', occupationKeywords: ['戍卒', '士兵', '战车', '小兵', '军'] },
  { text: '擦亮手里长枪甲胄，只愿边塞无战事，弟兄们都能平平安安解甲归田。', occupationKeywords: ['戍卒', '士兵', '战车', '小兵', '军'] },
  { text: '这一趟行船只要风平浪静、按时靠岸，下船先去码头吃碗大肉面。', occupationKeywords: ['船工', '水手', '船夫', '划手', '漕运'] },
  { text: '看准潮汐风向扯满风帆，这趟货按时送到港口，船东答应多赏二两银子！', occupationKeywords: ['船工', '水手', '船夫', '漕运'] },
  { text: '灯油都快熬干了，这回大考求求文思泉涌，可一定要榜上有名啊！', occupationKeywords: ['举子', '太学生', '监生', '书生'] },
  { text: '和同窗在茶楼切磋完文章，盼着今年秋闱顺顺利利拿个好名次。', occupationKeywords: ['举子', '太学生', '监生', '书生'] },
  { text: '这窑货明天开窑千万别炸胎，只要成色漂亮，全家半年嚼用就稳了。', occupationKeywords: ['窑工', '青瓷', '陶艺', '青花', '紫砂', '陶'] },
  { text: '调好这碗釉料画完最后一笔花纹，盼着烧出一件能传给后人的精品。', occupationKeywords: ['窑工', '青瓷', '陶艺', '青花', '紫砂'] },
  { text: '今天店里客人络绎不绝、顺顺利利不开空单，打烊数钱数到手软！', occupationKeywords: ['掌柜', '老板', '摊主', '个体户', '营业员', '柜员', '伙计'] },
  { text: '算盘珠子打得噼啪响，核完这个月账本居然还多赚了三成，真痛快！', occupationKeywords: ['掌柜', '票号', '银楼', '伙计', '商'] },
  { text: '今年老天爷给面子不旱不涝，地里庄稼颗粒归仓，比啥都踏实。', occupationKeywords: ['农夫', '耕夫', '佃农', '佃户', '垦荒', '农'] },
  { text: '天亮前把水车踩满灌溉完稻田，盼着今年谷穗沉甸甸压弯腰。', occupationKeywords: ['农夫', '耕夫', '佃农', '佃户', '垦荒'] },
  { text: '今天直播间人气旺旺的，帮村里把这批刚摘的果子全卖出去！', occupationKeywords: ['主播'] },
  { text: '希望今天进店的客人都能喝到顺口的一杯，小店安安稳稳不亏本。', occupationKeywords: ['咖啡', '茶铺', '茶楼', '茶'] },
  { text: '梭子在织机上来回飞了一整天，织完这匹细锦就能换米添衣啦。', occupationKeywords: ['织', '绣', '纺'] },
  { text: '台上三分钟台下十年功，今晚这出拿手好戏唱完，满堂彩声准能掀翻屋顶！', occupationKeywords: ['戏', '乐', '琵琶', '说书'] },
  { text: '机器擦得锃亮、图纸核对无误，盼着这批新设备一次试车成功！', occupationKeywords: ['工人', '工程师', '机械', '铁路', '航天', '拖拉机'] }
];

/** 老年人（60岁及以上）专属池 */
export const ELDER_WISHES: WishEntry[] = [
  // 古代老年
  { text: '不图大富大贵，就盼着老骨头少疼几天，冬天搬条板凳在门口晒晒太阳。', stages: ['elder'], maxYear: 1949 },
  { text: '儿孙们在外面平平安安别受委屈，逢年过节回来吃顿热乎饭就知足啦。', stages: ['elder'], maxYear: 1949 },
  { text: '趁着眼还没全花，多听两段戏文、跟老街坊下盘棋，过一天乐呵一天。', stages: ['elder'], minYear: 960, maxYear: 1949 },
  { text: '泡一壶浓酽的老茶，坐在门廊下看小孙子满院追蝴蝶，比啥神仙日子都美。', stages: ['elder'], minYear: 581, maxYear: 1949 },
  { text: '活了大半辈子啥风浪没见过，如今只求风调雨顺、老伴儿身子骨一直硬朗。', stages: ['elder'], maxYear: 1949 },
  { text: '把祖上传下来的手艺和家训全教给后辈，心里头这块石头就算彻底落地了。', stages: ['elder'], maxYear: 1949 },
  { text: '秋高气爽，拄着木拐杖去村口老槐树下转转，和老伙计们忆忆当年。', stages: ['elder'], maxYear: 1949 },
  { text: '冬天脚炉炭火旺旺的，喝碗熬得绵软的热小米粥，安安稳稳睡个好觉。', stages: ['elder'], minYear: -221, maxYear: 1949 },

  // 近现代老年
  { text: '血压血糖稳稳当当的，早上能去公园遛弯打太极，比啥补药都管用。', stages: ['elder'], minYear: 1980 },
  { text: '孩子们工作忙不用老惦记，只要他们顺心，有空打个视频看看孙辈就开心。', stages: ['elder'], minYear: 2012 },
  { text: '退休金按时到账，天气好就约老伙伴出去转转，晚年图的就是个自在。', stages: ['elder'], minYear: 1985 },
  { text: '盼着老伴身子硬朗，咱俩每天一起买买菜、散散步，安安稳稳陪着过日子。', stages: ['elder'], minYear: 1950 },
  { text: '阳台上那几盆君子兰终于抽箭开花啦，拍张照片发到家族群给大家瞧瞧！', stages: ['elder'], minYear: 2014 },
  { text: '早上逛完早市买两根现炸油条，下午去社区活动室和老友杀两盘象棋。', stages: ['elder'], minYear: 1980 },
  { text: '报名了老年大学书法班和合唱团，活到老学到老，日子越过越有精神头！', stages: ['elder'], minYear: 2005 },
  { text: '小孙子放假回来吃饭，提前炖了一大锅红烧肉，看他吃得香比啥都开心。', stages: ['elder'], minYear: 1960 }
];
