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
  occupationKeywords?: string[];
}

/** 婴幼儿病弱/夭折（remaining <= 6 且已不在世） */
export const INFANT_FRAGILE_WISHES: WishEntry[] = [
  { text: '咿咿……有点冷，只想一直缩在大人暖烘烘的怀里听火堆噼啪响。', eras: ['prehistoric'] },
  { text: '唔哇……没力气哭了，只记得洞口照进来的那一小块暖太阳。', eras: ['prehistoric'] },
  { text: '咿咿……有点烧得迷糊，只想一直缩在阿娘怀里暖暖的。', minYear: -2070, maxYear: 1949 },
  { text: '唔哇……没力气哭了，只记得屋檐下那一小块暖太阳。', minYear: -2070, maxYear: 1949 },
  { text: '咿呀……身上热热的没精神，想一直被妈妈轻轻拍着背。', minYear: 1950 },
  { text: '唔……攥紧大人的手指不松开，听着轻声哼歌慢慢睡着。', minYear: 1950 }
];

/** 婴幼儿（0~23个月）：按 0~6 / 7~15 / 16~23 个月细分 */
export const INFANT_WISHES: WishEntry[] = [
  // 0~6 个月：纯拟声与感官
  { text: '咿咿呀呀……（好像饿了，想抓前面晃来晃去的手指）', minMonths: 0, maxMonths: 6 },
  { text: '唔哇唔哇……暖烘烘的，吃完奶就想再眯一小会儿。', minMonths: 0, maxMonths: 6 },
  { text: '咕噜咕噜……盯着头顶晃动的影子，怎么抓也抓不到呀。', minMonths: 0, maxMonths: 6 },
  { text: '咿呀……火堆暖暖的，紧紧拽着大人的兽皮角不想撒手。', minMonths: 0, maxMonths: 6, eras: ['prehistoric'] },
  { text: '啊啊……外面鸟叫好好听，想被人抱起来再去看看亮光。', minMonths: 0, maxMonths: 6, minYear: -2070 },

  // 7~15 个月：学坐、学爬、长牙、咿呀学语
  { text: '啊啊……哒哒！（盯上了旁边亮晶晶的东西，好想啃一口）', minMonths: 7, maxMonths: 15 },
  { text: '咿呀咿呀！牙床痒痒的，抓到什么都想往嘴里塞。', minMonths: 7, maxMonths: 15 },
  { text: '唔唔……扶着边上摇摇晃晃站起来了，快夸夸我呀！', minMonths: 7, maxMonths: 15 },
  { text: '哒哒哒……想顺着泥地爬去抓那块圆溜溜的小石子。', minMonths: 7, maxMonths: 15, eras: ['prehistoric'] },
  { text: '啊啊……米糊吃腻啦，眼睛直勾勾盯着大人碗里的热汤。', minMonths: 7, maxMonths: 15, minYear: -2070, maxYear: 1999 },
  { text: '咿呀！想把摇铃摇得响响的，顺便抓一下路过的小猫尾巴。', minMonths: 7, maxMonths: 15, minYear: 1980 },

  // 16~23 个月：刚会蹦词
  { text: '抱抱！不睡不睡，还要出去玩！', minMonths: 16, maxMonths: 23 },
  { text: '吃吃！要甜甜的，还要喝一口热乎乎的汤！', minMonths: 16, maxMonths: 23, minYear: -2070 },
  { text: '走走！拽着大人衣角晃呀晃，想到门外面看狗狗！', minMonths: 16, maxMonths: 23, minYear: -2070 },
  { text: '要！要那个！指着烤得香喷喷的肉块蹦跶个不停。', minMonths: 16, maxMonths: 23, eras: ['prehistoric'] },
  { text: '糖糖！还要看动画片，再看一集就乖乖睡觉！', minMonths: 16, maxMonths: 23, minYear: 1995 }
];

/** 儿童（2~12岁）与少年（13~17岁） */
export const YOUTH_WISHES: WishEntry[] = [
  // ---- 儿童：远古 ----
  { text: '想捡一颗最圆最滑的鹅卵石，打水漂能比部落里的大哥多漂两下。', stages: ['child'], eras: ['prehistoric'] },
  { text: '盼着今晚烤肉能多撕到一块带油星的，别全被哥哥姐姐抢光啦。', stages: ['child'], eras: ['prehistoric'] },
  { text: '偷偷把几颗酸甜野果藏在树洞里，明早醒来自己一个人吃。', stages: ['child'], eras: ['prehistoric'] },

  // ---- 儿童：古代（夏商周 ~ 清） ----
  { text: '盼着赶集那天大人给买串红亮亮的冰糖葫芦，咬一口嘎嘣脆。', stages: ['child'], minYear: 960, maxYear: 1949 },
  { text: '想抓一只全村叫声最响的大蝈蝈，拿高粱秆编个小笼子养着。', stages: ['child'], minYear: -770, maxYear: 1979 },
  { text: '今天先生千万别抽我背书，我还想放学去河边摸两条小泥鳅呢。', stages: ['child'], minYear: -221, maxYear: 1911 },
  { text: '盼着快点过年，能穿上不露脚趾的新布鞋，还能吃上热腾腾的肉饺子。', stages: ['child'], minYear: 581, maxYear: 1979 },
  { text: '想拿泥巴捏个威风凛凛的大将军，和巷口那帮小孩比比谁的更结实。', stages: ['child'], minYear: -2070, maxYear: 1949 },
  { text: '听说镇上来了耍猴戏的，真想从大人腿缝里钻进去看个清楚。', stages: ['child'], minYear: 581, maxYear: 1949 },

  // ---- 儿童：50~70 年代 ----
  { text: '攒了半个月的糖纸，就想和同桌换一张崭新的水浒烟盒画片。', stages: ['child'], minYear: 1950, maxYear: 1979 },
  { text: '听说晚上大队部放露天电影，早早就搬着小板凳去占第一排啦。', stages: ['child'], minYear: 1955, maxYear: 1982 },
  { text: '好想滚着铁环一路跑回村口，顺便买根三分钱的冰棍解解馋。', stages: ['child'], minYear: 1955, maxYear: 1984 },

  // ---- 儿童：80~90 年代 ----
  { text: '这包小浣熊干脆面千万别再重复啦，就差一张宋江就能凑齐水浒卡！', stages: ['child'], minYear: 1995, maxYear: 2003 },
  { text: '希望能求爸妈买台小霸王，就说用来学打字，偷偷插上魂斗罗卡带。', stages: ['child'], minYear: 1989, maxYear: 1999 },
  { text: '想拥有一辆带清脆车铃的小自行车，放学跟发小在巷子里骑得飞快。', stages: ['child'], minYear: 1980, maxYear: 2005 },
  { text: '今晚六点半千万别停电，我还要蹲电视机前看《黑猫警长》和《葫芦娃》呢。', stages: ['child'], minYear: 1984, maxYear: 1996 },

  // ---- 儿童：00~10 年代 ----
  { text: '希望周末少写两页练习册，去楼下找小伙伴多拍几局奥特曼卡片。', stages: ['child'], minYear: 2000, maxYear: 2020 },
  { text: '盼着期末考个双百，让爸妈带我去吃一顿带玩具套餐的炸鸡汉堡。', stages: ['child'], minYear: 2000, maxYear: 2019 },
  { text: '偷偷用大人的手机给 QQ 宠物洗个澡，别被发现今天作业还没写完。', stages: ['child'], minYear: 2005, maxYear: 2015 },

  // ---- 儿童：20 年代 ----
  { text: '希望今天作业半小时就能搞定，剩下的时间能安心玩会儿平板。', stages: ['child'], minYear: 2020, maxYear: 2030 },
  { text: '好想拆出一张闪闪发光的隐藏款卡牌，明天带去学校给同桌炫耀一下。', stages: ['child'], minYear: 2020, maxYear: 2030 },
  { text: '盼着周末别再上那么多兴趣班啦，只想去公园草地上疯跑一下午。', stages: ['child'], minYear: 2018, maxYear: 2030 },

  // ---- 少年：远古 ----
  { text: '想跟在壮年猎手后面学着瞄准，早点靠自己打回第一只猎物。', stages: ['teen'], eras: ['prehistoric'] },
  { text: '希望能敲出一片又薄又利的石刃，让部落里的长辈都点点头。', stages: ['teen'], eras: ['prehistoric'] },

  // ---- 少年：古代 ----
  { text: '想早点把手艺学精出了师，拿到第一份工钱贴补家里，再给娘扯块新布。', stages: ['teen'], minYear: -770, maxYear: 1949 },
  { text: '偷偷把话本夹在经书底下看，千万别让先生踱步过来一眼瞧见。', stages: ['teen'], minYear: 960, maxYear: 1911 },
  { text: '盼着多认几个字、算盘打得利索些，以后去镇上铺子当个账房先生。', stages: ['teen'], minYear: 581, maxYear: 1949 },
  { text: '听说外头州府热闹得很，真想跟着商队出去见见世面，不窝在山沟里。', stages: ['teen'], minYear: -221, maxYear: 1949 },

  // ---- 少年：50~70 年代 ----
  { text: '晚上点着煤油灯多做几道数理化题，听说恢复高考了，我也要去闯一闯！', stages: ['teen'], minYear: 1977, maxYear: 1982 },
  { text: '盼着早点进厂当上正式学徒工，领了第一个月工资请全家下馆子。', stages: ['teen'], minYear: 1953, maxYear: 1979 },
  { text: '偷偷在被窝里打着手电筒看《林海雪原》，明天早自习可别打瞌睡。', stages: ['teen'], minYear: 1958, maxYear: 1979 },

  // ---- 少年：80~90 年代 ----
  { text: '攒够零花钱去音像店买盘新磁带，一边戴耳机听歌一边把歌词抄满笔记本。', stages: ['teen'], minYear: 1983, maxYear: 1999 },
  { text: '借来的金庸武侠小说明天就要还了，今晚熬夜也得把大结局看完！', stages: ['teen'], minYear: 1985, maxYear: 2002 },
  { text: '希望能攒够压岁钱买双帅气的篮球鞋，在学校水泥球场上好好露一手。', stages: ['teen'], minYear: 1988, maxYear: 2010 },

  // ---- 少年：00~10 年代 ----
  { text: '想把周杰伦的新歌全拷进 MP3 里，放学路上单曲循环到家。', stages: ['teen'], minYear: 2001, maxYear: 2012 },
  { text: '希望今年中考高考超常发挥，去外面的大城市念大学、看看新世界。', stages: ['teen'], minYear: 2000, maxYear: 2026 },
  { text: '周末想和好朋友去网吧开两小时黑，顺便给 QQ 空间换首最酷的背景音乐。', stages: ['teen'], minYear: 2004, maxYear: 2014 },

  // ---- 少年：20 年代 ----
  { text: '好想放假睡到自然醒，把积攒的番剧一口气刷完，谁也别叫我写卷子。', stages: ['teen'], minYear: 2018, maxYear: 2030 },
  { text: '希望这次月考排名能往前蹦一截，顺便悄悄和喜欢的人分到同一个考场。', stages: ['teen'], minYear: 2015, maxYear: 2030 }
];

/** 成年人：按时代与精准年代的口语白话 + 历史小梗 */
export const ERA_ADULT_WISHES: WishEntry[] = [
  // 远古
  { text: '今晚山洞里的火堆可千万别灭，明天顺顺当当砸只肥兔子回来加餐！', eras: ['prehistoric'] },
  { text: '磨了三天这把石斧总算顺手了，明早进林子希望能多带点干果和肉。', eras: ['prehistoric'] },
  { text: '老天爷行行好，河水别再涨啦，刚收起来的粟米罐子可经不起泡。', eras: ['prehistoric'] },
  { text: '把这块兽皮缝得密实点，半夜起风时家里娃儿就不用缩成一团啦。', eras: ['prehistoric'] },

  // 夏商西周
  { text: '盼着巫祝烤出来的龟甲裂纹给个好兆头，今年风调雨顺别闹旱。', eras: ['xia_shang_zhou'] },
  { text: '交完公田里的租子，自家陶罐里还能剩几升小米，这个冬天就踏实了。', eras: ['xia_shang_zhou'] },
  { text: '手头这尊青铜爵快出模了，千万别有砂眼，不然大匠师又得皱眉头。', eras: ['xia_shang_zhou'] },
  { text: '就盼出征的大哥平平安安回来，一家人坐在桑树底下喝口热米酒。', eras: ['xia_shang_zhou'] },

  // 春秋战国
  { text: '各诸侯国别整天打来打去了，过个关卡收三道税，这趟丝绸都快白跑了。', eras: ['chunqiu_zhanguo'] },
  { text: '只求今年别被征去修城墙打仗，安安稳稳在家侍弄两亩薄田陪老娘过冬。', eras: ['chunqiu_zhanguo'] },
  { text: '案头那几捆竹简沉得要命，啥时候能啃完去诸侯门下混口饭吃呀。', eras: ['chunqiu_zhanguo'] },
  { text: '听说蜀地修了大堰不淹田了，真盼着咱这儿也能年年安稳打粮食。', eras: ['chunqiu_zhanguo'], minYear: -256 },

  // 秦汉
  { text: '修驰道、戍边关可千万别再抽到我了，安稳在家过小日子比啥都强。', eras: ['qin_han'], maxYear: -206 },
  { text: '听说西域来的葡萄和石榴甜得掉牙，真想跟着商队去长长见识。', eras: ['qin_han'], minYear: -138 },
  { text: '新抄的麻纸平平整整，比扛一车竹简轻快多了，希望能多换几串五铢钱。', eras: ['qin_han'], minYear: -118 },
  { text: '今年麦子长势不错，只要别闹蝗虫，入冬就能给全家添两件新麻衣。', eras: ['qin_han'] },

  // 魏晋南北朝
  { text: '别再打仗往南逃难啦，找个山清水秀的村子种点菜、晒晒太阳多舒坦。', eras: ['weijin'] },
  { text: '学名士穿着木屐上山看风景，结果差点崴着脚，还是踏实喝口米酒实在。', eras: ['weijin'] },
  { text: '这窑越窑青瓷总算烧出春水一样的青色了，拿到市集上准能卖个好价。', eras: ['weijin'] },
  { text: '只盼家里人个个身子硬朗，别沾上时疫，安稳把今年熬过去。', eras: ['weijin'] },

  // 隋唐
  { text: '发了俸钱先去西市买两张热腾腾的芝麻胡饼，顺道听两曲琵琶解解乏。', eras: ['sui_tang'] },
  { text: '长安城里的房租一年比一年贵，真盼着今年春闱中个进士扬眉吐气！', eras: ['sui_tang'], minYear: 618 },
  { text: '沿着大运河从扬州一路摇船北上，沿途吃遍码头热汤面，想想都美。', eras: ['sui_tang'], minYear: 605 },
  { text: '盼着边关平平安安不再起战事，远在安西的弟弟早点调回老家团圆。', eras: ['sui_tang'], minYear: 640 },

  // 五代十国
  { text: '城头的大王换了一茬又一茬，咱老百姓不求别的，别拉壮丁、庄稼能进仓就行。', eras: ['wudai'] },
  { text: '幸亏今年海塘修得结实，海潮没倒灌进稻田，年底总算能吃上白米饭。', eras: ['wudai'] },
  { text: '多攒几个铜板扯块厚棉布，冬天风硬，别让家里老人冻着了。', eras: ['wudai'] },

  // 宋元
  { text: '忙完一天活计，晚上偷溜去瓦舍听段新编话本，再温一壶热黄酒，美得很！', eras: ['song_yuan'] },
  { text: '手里攒了些交子，可千万别印太多贬值了，我还指着它盘个小铺面呢。', eras: ['song_yuan'], minYear: 1024, maxYear: 1279 },
  { text: '听说泉州港出海跑一趟南洋能赚大钱，只求船队顺风顺水、平安靠岸。', eras: ['song_yuan'] },
  { text: '明早早点去茶坊点一碗沫饽绵密的茶，顺便跟邻座打听打听今年粮价。', eras: ['song_yuan'] },

  // 明朝
  { text: '这回乡试可千万别再落榜了，不然回村里街坊邻居问起来怪臊得慌。', eras: ['ming'] },
  { text: '新种的那片番薯居然真顶饱！老天爷再下场透雨，全家今年就不愁饿肚子了。', eras: ['ming'], minYear: 1593 },
  { text: '这趟跑完徽州茶市把银子落袋，回老家盖两间敞亮砖瓦房，风风光光娶媳妇。', eras: ['ming'] },
  { text: '想攒点闲钱买几本刚刻好的《三国》和《水浒》话本，冬夜烤着火慢慢翻。', eras: ['ming'] },

  // 清朝
  { text: '抽空去茶馆花两个铜板听段京戏，再嗑把瓜子，一天的乏劲儿就全散了。', eras: ['qing'], minYear: 1790 },
  { text: '听说报纸上画的火车跑得比快马还快，真想亲眼瞧瞧这世道变成啥样了。', eras: ['qing'], minYear: 1875 },
  { text: '盼着今年银钱周转顺当，铺子不亏本，入冬前把煤球和白面都备齐。', eras: ['qing'] },
  { text: '等攒够了本钱自己盘间小茶摊，再也不用整天看大掌柜的脸色干活啦。', eras: ['qing'] },

  // 民国
  { text: '盼着彻底停战太平下来，晚上睡觉再也不用听着防空警报往防空洞跑。', eras: ['republic'], minYear: 1931 },
  { text: '攒点工钱带全家去照相馆拍张整整齐齐的全家福，装在相框里挂墙上。', eras: ['republic'] },
  { text: '今天多拉几趟活，晚上回家称半斤猪肉包饺子，顺道给妹妹买支新铅笔。', eras: ['republic'] },
  { text: '希望能存够学费去新式学校念书，学门修铁路或者画图纸的真本事。', eras: ['republic'] },

  // 50~60 年代
  { text: '把攒了好久的粮票和布票收好，年底给全家一人扯身新咔叽布衣裳。', minYear: 1953, maxYear: 1974 },
  { text: '盼着今年评上先进生产者，顺便再攒攒钱，买辆叮当响的二八大杠自行车！', minYear: 1955, maxYear: 1978 },
  { text: '晚上吃完饭去大院里听广播匣子，顺便去扫盲夜校多认二十个常用字。', minYear: 1950, maxYear: 1968 },

  // 70 年代
  { text: '凑齐自行车、缝纫机、手表和收音机这“三转一响”，婚事就能风风光光办啦。', minYear: 1970, maxYear: 1982 },
  { text: '听说恢复高考了！白天上完工晚上接着复习，说啥也要去考场拼一把！', minYear: 1977, maxYear: 1981 },
  { text: '今年队里分红能多几块钱就好了，过年想买台红灯牌收音机放屋里听评书。', minYear: 1970, maxYear: 1979 },

  // 80 年代
  { text: '发了工资想去烫个时髦卷发、买条喇叭裤，周末约朋友去舞厅跳两曲。', minYear: 1980, maxYear: 1989 },
  { text: '听说南边深圳到处是机会，真想带点电子表和牛仔裤过去试试水！', minYear: 1982, maxYear: 1992 },
  { text: '今年承包地收成翻倍的话，就把老泥房翻盖成两层红砖新瓦房，气派！', minYear: 1980, maxYear: 1990 },
  { text: '下班钻录像厅看场港片，顺便买盘邓丽君的磁带回家用录音机听。', minYear: 1982, maxYear: 1993 },

  // 90 年代
  { text: '盼着单位今年分房能排上号，再攒点钱给家里装部座机，腰上别个 BB 机。', minYear: 1990, maxYear: 1998 },
  { text: '下班赶紧往家赶，今晚八点电视里放《还珠格格》，一集都不能落下！', minYear: 1998, maxYear: 2000 },
  { text: '想攒钱买台 21 寸大彩电，过年一家人围着看春晚，那才叫热闹。', minYear: 1990, maxYear: 1999 },
  { text: '咬咬牙学学电脑五笔打字，听说以后找体面工作都离不开这玩意儿。', minYear: 1993, maxYear: 2002 },

  // 00 年代
  { text: '定好闹钟半夜爬起来去好友 QQ 空间偷菜，顺便别忘了给自家菜地除草！', minYear: 2008, maxYear: 2012 },
  { text: '攒了几个月工资，真想去北京鸟巢亲眼看一场 2008 年奥运会比赛！', minYear: 2006, maxYear: 2008 },
  { text: '刚办了宽带包月，下班回家上论坛逛逛、听听周杰伦的新专辑，舒坦。', minYear: 2001, maxYear: 2009 },
  { text: '房价怎么涨这么快呀，希望能早点凑够首付，在城里安个属于自己的小窝。', minYear: 2005, maxYear: 2019 },

  // 10 年代
  { text: '双十一零点网速可千万别卡，购物车里蹲了半年的好东西必须抢到！', minYear: 2012, maxYear: 2021 },
  { text: '盼着今年过年家族群发红包时手速快一点，怎么每次都只抢到几分钱呀。', minYear: 2015, maxYear: 2024 },
  { text: '下班点份热乎外卖，瘫在沙发上刷两集剧，再和朋友开黑赢两把再睡。', minYear: 2014, maxYear: 2022 },
  { text: '今年一定要抽空坐高铁出去玩一趟，别让年假又白白过期作废了。', minYear: 2011, maxYear: 2026 },

  // 20 年代
  { text: '早 C 晚 A 续命可以，但今年体检报告求求一定全绿，别再让我熬夜加班啦。', minYear: 2020, maxYear: 2030 },
  { text: '希望今年顺利上岸，周末能当一回特种兵，坐高铁去吃顿正宗地方小吃！', minYear: 2021, maxYear: 2030 },
  { text: '抢演唱会门票每次都秒空，下次开票求求手气爆棚让我抢到一张山顶票吧！', minYear: 2022, maxYear: 2030 },
  { text: '攒钱买间带大阳台的小房子，养一只胖橘猫，下班吹吹风吃碗热拌面。', minYear: 2020, maxYear: 2030 }
];

/** 12 大地域超轻口音 + 本地生活梗（仅在合适年代生效，避免远古穿帮） */
export const REGIONAL_WISHES: WishEntry[] = [
  // 中原
  { text: '明早起个大早喝碗热乎胡辣汤配油馍头，干活才得劲，你说中不中？', regions: ['zhongyuan'], minYear: 1850 },
  { text: '今年麦子收成稳当，一家人吃上热腾腾的烩面，日子就算过舒坦了。', regions: ['zhongyuan'], minYear: 1950 },
  { text: '盼着黄河别发大水，庄稼顺顺当当收进院，全家安稳过个好年。', regions: ['zhongyuan'], minYear: -770, maxYear: 1949 },

  // 江南
  { text: '明早去巷口老店吃碗头汤阳春面，再晃去茶馆听听评弹，灵光得很。', regions: ['jiangnan'], minYear: 1600 },
  { text: '梅雨季快点过去吧，衣裳晾了好几天都潮乎乎的，盼着出个大太阳。', regions: ['jiangnan'], minYear: 581 },
  { text: '手头这批丝绸能卖个好价，晚上就称两斤熟菜配黄酒，惬意得很。', regions: ['jiangnan'], minYear: 581, maxYear: 1949 },

  // 巴蜀
  { text: '忙完这阵儿约几个老友摆摆龙门阵，再烫顿麻辣火锅，巴适得很！', regions: ['bashu'], minYear: 1900 },
  { text: '难得今天出了大太阳，赶紧搬根竹椅去茶馆坝子晒太阳喝花茶，安逸！', regions: ['bashu'], minYear: 1644 },
  { text: '蜀道虽然难走，只要这趟山货顺顺当当运出去，回来就能过个肥年。', regions: ['bashu'], minYear: -221, maxYear: 1949 },

  // 岭南
  { text: '今天唔想加班啦，只想早点收工去饮个早茶，整一笼虾饺一壶普洱。', regions: ['lingnan'], minYear: 1980 },
  { text: '天气又湿又热，下班回家喝一碗老火靓汤去去湿，整个人才精神。', regions: ['lingnan'], minYear: 1600 },
  { text: '盼着今年顺风顺水多揾点钱，一家人平平安安、有啖好食就最开心。', regions: ['lingnan'], minYear: 1840 },

  // 关中
  { text: '干完活去巷口咥一碗宽面条油泼面，多放辣子蒜瓣，那才叫美得很！', regions: ['guanzhong'], minYear: 1644 },
  { text: '天冷了就馋那一碗热腾腾的羊肉泡馍，自己慢慢掰馍，吃完整身暖和。', regions: ['guanzhong'], minYear: 960 },
  { text: '关中这片地今年只要不旱，麦子熟了满院飘香，心里头就踏实得很。', regions: ['guanzhong'], minYear: -221, maxYear: 1949 },

  // 齐鲁
  { text: '下班找老伙计喝两杯冰啤酒、来盘辣炒蛤蜊，吹着海风聊聊天，敞亮！', regions: ['qilu'], minYear: 1980 },
  { text: '卷一张刚烙好的热煎饼配大葱大酱，咬一口喷香，干啥活都有劲儿。', regions: ['qilu'], minYear: 1368 },
  { text: '咱办事就图个实在敞亮，盼着今年生意顺当，一家老小都健健康康。', regions: ['qilu'], minYear: -221, maxYear: 1979 },

  // 燕赵
  { text: '吃罢晚饭去胡同口遛遛弯儿，听老大爷们侃会儿大山，别提多痛快。', regions: ['yanzhao'], minYear: 1644 },
  { text: '大清早来碗热乎早点配俩烧饼，忙活完一天早点回家歇着，舒坦。', regions: ['yanzhao'], minYear: 1850 },
  { text: '今年风沙小点儿，庄稼收成稳稳当当，冬天屋里烧暖和些就知足啦。', regions: ['yanzhao'], minYear: -221, maxYear: 1979 },

  // 荆楚
  { text: '明早起个早床过个早，拌一碗芝麻酱香喷喷的热干面，一天都得劲！', regions: ['jingchu'], minYear: 1940 },
  { text: '夏天闷热得受不了，晚上就想搬张竹床去江边吹吹风、吃块冰西瓜。', regions: ['jingchu'], minYear: 1644 },
  { text: '江水稳稳当当不涨潮，鱼虾满舱、稻子丰收，咱这日子就越过越红火。', regions: ['jingchu'], minYear: -221, maxYear: 1949 },

  // 东北
  { text: '外面这天儿贼冷，晚上高低得整顿铁锅炖，再把热炕烧得暖乎乎的！', regions: ['dongbei'], minYear: 1850 },
  { text: '忙完这一阵儿叫上哥们儿整点小烧烤、唠唠嗑，啥烦心事儿都抛脑后。', regions: ['dongbei'], minYear: 1985 },
  { text: '黑土地肥着呢，盼着今年风调雨顺多打粮食，入冬猫冬吃酸菜炖粉条！', regions: ['dongbei'], minYear: 1700, maxYear: 1985 },

  // 西北
  { text: '大清早扎进面馆来碗一清二白的热牛肉面，加勺油泼辣子，攒劲得很！', regions: ['xibei'], minYear: 1920 },
  { text: '风沙吹了一整天，就盼着晚上回到暖屋里喝碗热砖茶、吃块手抓羊肉。', regions: ['xibei'], minYear: -138 },
  { text: '盼着今年河西走廊商队络绎不绝，铺子生意红火，家人平安顺遂。', regions: ['xibei'], minYear: -138, maxYear: 1911 },

  // 云贵
  { text: '雨季一到山里菌子全冒头了，就盼着吃顿鲜掉眉毛的菌子汤，可别见小人！', regions: ['yungui'], minYear: 1800 },
  { text: '今天太阳暖洋洋的，不想赶时间，就想慢慢喝杯茶、逛逛菜市场。', regions: ['yungui'], minYear: 1644 },
  { text: '山路虽然绕，只要家里人平平安安、吃得香睡得稳，日子就甜得很。', regions: ['yungui'], minYear: 581, maxYear: 1979 },

  // 港澳台
  { text: '好想赶紧收工去夜市买杯珍珠奶茶配盐酥鸡，今天真的忙到快没电啦。', regions: ['gangaotai'], minYear: 1990 },
  { text: '下午偷闲去茶餐厅叫杯冻柠茶配菠萝油，喘口气再接着拼吧。', regions: ['gangaotai'], minYear: 1960 },
  { text: '盼着今年台风别正面吹过来，出海打鱼做生意都平平安安、顺顺利利。', regions: ['gangaotai'], minYear: 1600 }
];

/** 职业轻联动口语池 */
export const OCCUPATION_WISHES: WishEntry[] = [
  { text: '希望今天代码一把跑通，千万别在周五下班前线上出 bug！', occupationKeywords: ['软件', '研发'] },
  { text: '这几单千万别超时，跑完高峰赶紧找阴凉地儿灌两大口冰水。', occupationKeywords: ['外卖'] },
  { text: '盼着今天值班平平安安没急诊大抢救，下班能安稳睡个整觉。', occupationKeywords: ['医生', '郎中', '太医'] },
  { text: '希望班上这帮娃儿今天别太闹腾，少操点心，嗓子快冒烟啦。', occupationKeywords: ['老师', '教员', '私学', '山长', '乡塾'] },
  { text: '边关这风沙刮得睁不开眼，盼着换防那天早点回家喝口热汤。', occupationKeywords: ['戍卒', '士兵', '战车', '小兵'] },
  { text: '这一趟行船只要风平浪静、按时靠岸，下船先去码头吃碗大肉面。', occupationKeywords: ['船工', '水手', '船夫', '划手'] },
  { text: '灯油都快熬干了，这回大考求求文思泉涌，可一定要榜上有名啊！', occupationKeywords: ['举子', '太学生', '监生', '书生'] },
  { text: '这窑货明天开窑千万别炸胎，只要成色漂亮，全家半年嚼用就稳了。', occupationKeywords: ['窑工', '青瓷', '陶艺', '青花', '紫砂'] },
  { text: '今天店里客人络绎不绝、顺顺利利不开空单，打烊数钱数到手软！', occupationKeywords: ['掌柜', '老板', '摊主', '个体户', '营业员', '柜员', '伙计'] },
  { text: '今年老天爷给面子不旱不涝，地里庄稼颗粒归仓，比啥都踏实。', occupationKeywords: ['农夫', '耕夫', '佃农', '佃户', '垦荒'] },
  { text: '今天直播间人气旺旺的，帮村里把这批刚摘的果子全卖出去！', occupationKeywords: ['主播'] },
  { text: '希望今天进店的客人都能喝到顺口的一杯，小店安安稳稳不亏本。', occupationKeywords: ['咖啡', '茶铺', '茶楼'] }
];

/** 老年人（60岁及以上）专属池 */
export const ELDER_WISHES: WishEntry[] = [
  // 古代老年
  { text: '不图大富大贵，就盼着老骨头少疼几天，冬天搬条板凳在门口晒晒太阳。', stages: ['elder'], maxYear: 1949 },
  { text: '儿孙们在外面平平安安别受委屈，逢年过节回来吃顿热乎饭就知足啦。', stages: ['elder'], maxYear: 1949 },
  { text: '趁着眼还没全花，多听两段戏文、跟老街坊下盘棋，过一天乐呵一天。', stages: ['elder'], minYear: 960, maxYear: 1949 },

  // 近现代老年
  { text: '血压血糖稳稳当当的，早上能去公园遛弯打太极，比啥补药都管用。', stages: ['elder'], minYear: 1980 },
  { text: '孩子们工作忙不用老惦记，只要他们顺心，有空打个视频看看孙辈就开心。', stages: ['elder'], minYear: 2012 },
  { text: '退休金按时到账，天气好就约老伙伴出去转转，晚年图的就是个自在。', stages: ['elder'], minYear: 1985 },
  { text: '盼着老伴身子硬朗，咱俩每天一起买买菜、散散步，安安稳稳陪着过日子。', stages: ['elder'], minYear: 1950 }
];
