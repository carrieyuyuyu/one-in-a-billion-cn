/**
 * 108 位 UR 历史名人专属文创版（Riso 孔版印刷）视觉档案。
 * 为每位 UR 定义标志性的场景主题、头饰、服饰配色、面容特征、道具、神态与单字朱文篆印。
 */

export type RisoSceneKind =
  | 'cave'           // 远古洞穴篝火与彩陶
  | 'bronze'         // 商周青铜鼎与回纹
  | 'palace_day'     // 帝王宫阙红日祥云
  | 'palace_night'   // 盛唐长安花灯明月
  | 'desert'         // 敦煌大漠驼队孤烟
  | 'battle'         // 烽火边关长河落日
  | 'bamboo'         // 魏晋竹林清风古琴
  | 'jiangnan'       // 江南烟雨青山绿水
  | 'study'          // 古典书斋破框红梅
  | 'clinic'         // 中药铺百子柜与悬壶
  | 'sea'            // 宝船沧海怒涛红日
  | 'tea_hill'       // 青绿茶山梯田农耕
  | 'stage'          // 梨园戏台朱幕金灯
  | 'republic_study' // 民国书斋暖灯洋窗
  | 'modern_space'   // 星辰航天与科学公式
  | 'modern_rice'    // 金色麦浪杂交稻田
  | 'modern_city'    // 当代晚霞都市天际线
  | 'modern_stage'   // 霓虹星光舞台/功夫光影
  | 'home_cradle';   // 暖窗摇篮（婴儿）

export type RisoHeadgear =
  | 'none'
  | 'bone_pin'
  | 'emperor_crown'    // 秦汉至唐宋帝王冕旒
  | 'emperor_ming'     // 明代翼善冠
  | 'emperor_qing'     // 清代朝冠
  | 'empress_crown'    // 女皇/太后凤冠
  | 'general_helmet'   // 武将红缨兜鍪
  | 'mongol_hat'       // 蒙古大汗皮冠
  | 'scholar_cap'      // 儒生巾 / 东坡巾
  | 'official_hat'     // 宋明乌纱长翅帽
  | 'qing_official'    // 清代顶戴花翎官帽
  | 'qing_cap'         // 清代瓜皮帽
  | 'taoist_crown'     // 道冠束发
  | 'monk_bald'        // 高僧光头戒疤
  | 'tang_high_bun'    // 盛唐高髻牡丹花钿
  | 'song_lady_bun'    // 宋明典雅发髻玉簪
  | 'twin_buns'        // 幼童双丫髻
  | 'straw_hat'        // 竹笠/草帽
  | 'opera_crown'      // 京剧花旦凤冠绒球
  | 'republic_short'   // 民国短发
  | 'modern_short'     // 现代短发
  | 'modern_bob'       // 现代优雅卷发/短发
  | 'delivery_helmet'  // 外卖头盔
  | 'tiger_cap';       // 婴儿虎头帽

export type RisoBeard = 'none' | 'short' | 'long' | 'white_long' | 'luxun' | 'guanyu';
export type RisoFaceTone = 'warm' | 'fair' | 'sunburned' | 'guanyu_red' | 'baozheng_dark';
export type RisoExpr = 'smile' | 'serene' | 'heroic' | 'scholarly' | 'curious' | 'joyful';

export type RisoProp =
  | 'none'
  | 'axe'
  | 'bagua'
  | 'five_stone'
  | 'bronze_vessel'
  | 'scroll'
  | 'book'
  | 'brush'
  | 'sword'
  | 'guanyu_blade'
  | 'spear'
  | 'imperial_seal'
  | 'feather_fan'
  | 'gourd'
  | 'pipa'
  | 'fan'
  | 'herb_basket'
  | 'compass_ship'
  | 'rice_stalk'
  | 'rocket'
  | 'atom'
  | 'nunchaku'
  | 'mic'
  | 'stethoscope'
  | 'tea_basket'
  | 'hammer'
  | 'abacus';

export interface URVisualSpec {
  scene: RisoSceneKind;
  headgear: RisoHeadgear;
  garmentMain: string;
  garmentTrim: string;
  garmentAccent: string;
  beard?: RisoBeard;
  faceTone?: RisoFaceTone;
  prop: RisoProp;
  sealChar: string;
  expr?: RisoExpr;
  glasses?: boolean;
  /** 特殊妆容标记：如花钿、包拯月牙、京剧旦角妆 */
  mark?: 'huadian' | 'crescent' | 'opera';
  /** 特殊服饰廓形覆盖（如功夫条纹连体衣） */
  garmentStyle?: 'jumpsuit';
}

export const UR_VISUAL_SPECS: Record<string, URVisualSpec> = {
  // ---- 远古 ----
  fuxi: { scene: 'cave', headgear: 'bone_pin', garmentMain: '#c9884c', garmentTrim: '#f5d5a4', garmentAccent: '#d94632', beard: 'long', prop: 'bagua', sealChar: '卦', expr: 'serene' },
  nvwa: { scene: 'cave', headgear: 'song_lady_bun', garmentMain: '#32786e', garmentTrim: '#f5cf58', garmentAccent: '#e04c38', prop: 'five_stone', sealChar: '娲', expr: 'serene', mark: 'huadian' },
  huangdi: { scene: 'bronze', headgear: 'emperor_crown', garmentMain: '#d99a26', garmentTrim: '#261e1a', garmentAccent: '#c93b2b', beard: 'long', prop: 'sword', sealChar: '轩', expr: 'heroic' },
  shennong: { scene: 'tea_hill', headgear: 'bone_pin', garmentMain: '#477d5c', garmentTrim: '#e6c478', garmentAccent: '#c94632', beard: 'long', faceTone: 'sunburned', prop: 'herb_basket', sealChar: '农', expr: 'smile' },

  // ---- 夏商西周 ----
  dayu: { scene: 'sea', headgear: 'emperor_crown', garmentMain: '#295e50', garmentTrim: '#e6be6c', garmentAccent: '#c94632', beard: 'short', faceTone: 'sunburned', prop: 'axe', sealChar: '禹', expr: 'heroic' },
  fuhao: { scene: 'bronze', headgear: 'general_helmet', garmentMain: '#b8382c', garmentTrim: '#d9a43c', garmentAccent: '#2a6b5b', prop: 'axe', sealChar: '好', expr: 'heroic', mark: 'huadian' },
  jichang: { scene: 'bronze', headgear: 'emperor_crown', garmentMain: '#2b4c6e', garmentTrim: '#d9a43c', garmentAccent: '#f5ead4', beard: 'white_long', prop: 'bagua', sealChar: '周', expr: 'serene' },
  jidan: { scene: 'bronze', headgear: 'scholar_cap', garmentMain: '#29574a', garmentTrim: '#e6c478', garmentAccent: '#c94632', beard: 'long', prop: 'scroll', sealChar: '礼', expr: 'scholarly' },

  // ---- 春秋战国 ----
  laozi: { scene: 'bamboo', headgear: 'taoist_crown', garmentMain: '#f2ece0', garmentTrim: '#2c5766', garmentAccent: '#d9a43c', beard: 'white_long', prop: 'scroll', sealChar: '道', expr: 'serene' },
  kongzi: { scene: 'study', headgear: 'scholar_cap', garmentMain: '#294869', garmentTrim: '#f2e6cf', garmentAccent: '#c94632', beard: 'white_long', prop: 'scroll', sealChar: '仁', expr: 'serene' },
  sunwu: { scene: 'battle', headgear: 'general_helmet', garmentMain: '#8f3026', garmentTrim: '#e6b84c', garmentAccent: '#262b36', beard: 'short', prop: 'scroll', sealChar: '兵', expr: 'heroic' },
  zhuangzi: { scene: 'bamboo', headgear: 'taoist_crown', garmentMain: '#6e968c', garmentTrim: '#f5efe0', garmentAccent: '#e6b84c', beard: 'short', prop: 'feather_fan', sealChar: '梦', expr: 'smile' },
  quyuan: { scene: 'jiangnan', headgear: 'scholar_cap', garmentMain: '#f5f0e2', garmentTrim: '#2b5d69', garmentAccent: '#c94632', beard: 'short', prop: 'scroll', sealChar: '骚', expr: 'scholarly' },
  mozi: { scene: 'bronze', headgear: 'scholar_cap', garmentMain: '#5c4d42', garmentTrim: '#d9a43c', garmentAccent: '#2b5c54', beard: 'short', prop: 'hammer', sealChar: '墨', expr: 'heroic' },
  luban: { scene: 'study', headgear: 'scholar_cap', garmentMain: '#7d5234', garmentTrim: '#f2e4c8', garmentAccent: '#2b5e85', beard: 'short', prop: 'hammer', sealChar: '匠', expr: 'smile' },
  bianque: { scene: 'clinic', headgear: 'scholar_cap', garmentMain: '#2d6e5e', garmentTrim: '#f2e6cf', garmentAccent: '#c94632', beard: 'long', prop: 'herb_basket', sealChar: '脉', expr: 'serene' },
  shangyang: { scene: 'palace_day', headgear: 'official_hat', garmentMain: '#242226', garmentTrim: '#c93b2b', garmentAccent: '#d9a43c', beard: 'short', prop: 'scroll', sealChar: '法', expr: 'heroic' },
  mengzi: { scene: 'study', headgear: 'scholar_cap', garmentMain: '#325a7a', garmentTrim: '#f5ead4', garmentAccent: '#c94632', beard: 'white_long', prop: 'book', sealChar: '义', expr: 'scholarly' },

  // ---- 秦汉 ----
  qinshihuang: { scene: 'palace_day', headgear: 'emperor_crown', garmentMain: '#1f1e24', garmentTrim: '#d93d2b', garmentAccent: '#f2c144', beard: 'short', prop: 'sword', sealChar: '秦', expr: 'heroic' },
  xiangyu: { scene: 'battle', headgear: 'general_helmet', garmentMain: '#262229', garmentTrim: '#d93d2b', garmentAccent: '#f2c144', beard: 'short', prop: 'spear', sealChar: '霸', expr: 'heroic' },
  zhangqian: { scene: 'desert', headgear: 'official_hat', garmentMain: '#2f6e68', garmentTrim: '#f5d5a4', garmentAccent: '#d94632', beard: 'short', faceTone: 'sunburned', prop: 'scroll', sealChar: '使', expr: 'heroic' },
  simaqian: { scene: 'study', headgear: 'scholar_cap', garmentMain: '#3a4c63', garmentTrim: '#f5ead4', garmentAccent: '#c94632', prop: 'brush', sealChar: '史', expr: 'scholarly' },
  huoqubing: { scene: 'desert', headgear: 'general_helmet', garmentMain: '#c93b2b', garmentTrim: '#f5cf58', garmentAccent: '#1e2b42', prop: 'spear', sealChar: '骠', expr: 'heroic' },
  cailun: { scene: 'study', headgear: 'official_hat', garmentMain: '#476b78', garmentTrim: '#f7f0e2', garmentAccent: '#d9a43c', prop: 'scroll', sealChar: '纸', expr: 'smile' },
  zhangheng: { scene: 'modern_space', headgear: 'official_hat', garmentMain: '#26436b', garmentTrim: '#f5cf58', garmentAccent: '#d94632', beard: 'short', prop: 'bronze_vessel', sealChar: '仪', expr: 'scholarly' },
  zhangzhongjing: { scene: 'clinic', headgear: 'scholar_cap', garmentMain: '#2b6b5b', garmentTrim: '#f5ead4', garmentAccent: '#d99a38', beard: 'long', prop: 'book', sealChar: '医', expr: 'serene' },
  liubang: { scene: 'palace_day', headgear: 'emperor_crown', garmentMain: '#b83227', garmentTrim: '#1f1e24', garmentAccent: '#f2c144', beard: 'short', prop: 'sword', sealChar: '汉', expr: 'heroic' },
  zhangliang: { scene: 'bamboo', headgear: 'scholar_cap', garmentMain: '#f5f0e2', garmentTrim: '#28527a', garmentAccent: '#d9a43c', prop: 'scroll', sealChar: '谋', expr: 'serene' },
  hanxin: { scene: 'battle', headgear: 'general_helmet', garmentMain: '#244775', garmentTrim: '#f2c144', garmentAccent: '#c93b2b', prop: 'sword', sealChar: '将', expr: 'heroic' },
  liuche: { scene: 'palace_day', headgear: 'emperor_crown', garmentMain: '#241f26', garmentTrim: '#d9a026', garmentAccent: '#c93b2b', beard: 'short', prop: 'imperial_seal', sealChar: '武', expr: 'heroic' },
  weiqing: { scene: 'desert', headgear: 'general_helmet', garmentMain: '#2b4d6e', garmentTrim: '#f2c144', garmentAccent: '#c93b2b', beard: 'short', prop: 'sword', sealChar: '卫', expr: 'heroic' },
  liuxiu: { scene: 'palace_day', headgear: 'emperor_crown', garmentMain: '#c43b2d', garmentTrim: '#f2c144', garmentAccent: '#242226', beard: 'short', prop: 'sword', sealChar: '兴', expr: 'smile' },
  huatuo: { scene: 'clinic', headgear: 'scholar_cap', garmentMain: '#387564', garmentTrim: '#f5ead4', garmentAccent: '#c94632', beard: 'white_long', prop: 'gourd', sealChar: '佗', expr: 'smile' },

  // ---- 魏晋南北朝 ----
  caocao: { scene: 'battle', headgear: 'emperor_crown', garmentMain: '#262b38', garmentTrim: '#c93b2b', garmentAccent: '#e6b84c', beard: 'short', prop: 'sword', sealChar: '魏', expr: 'heroic' },
  zhugeliang: { scene: 'bamboo', headgear: 'scholar_cap', garmentMain: '#f7f3e8', garmentTrim: '#2b5e75', garmentAccent: '#d9a026', beard: 'short', prop: 'feather_fan', sealChar: '智', expr: 'serene' },
  wangxizhi: { scene: 'bamboo', headgear: 'taoist_crown', garmentMain: '#f5f2e8', garmentTrim: '#397560', garmentAccent: '#d9a026', beard: 'short', prop: 'brush', sealChar: '书', expr: 'serene' },
  taoyuanming: { scene: 'tea_hill', headgear: 'scholar_cap', garmentMain: '#7d9486', garmentTrim: '#f5efe0', garmentAccent: '#e6b84c', beard: 'short', prop: 'gourd', sealChar: '菊', expr: 'smile' },
  zuchongzhi: { scene: 'modern_space', headgear: 'scholar_cap', garmentMain: '#2c5478', garmentTrim: '#f5cf58', garmentAccent: '#6be5d9', beard: 'short', prop: 'scroll', sealChar: '圆', expr: 'scholarly' },
  huamulan: { scene: 'battle', headgear: 'general_helmet', garmentMain: '#c93b2b', garmentTrim: '#f5cf58', garmentAccent: '#233859', prop: 'sword', sealChar: '兰', expr: 'heroic' },
  liubei: { scene: 'palace_day', headgear: 'emperor_crown', garmentMain: '#b8382c', garmentTrim: '#e6b84c', garmentAccent: '#2b5e50', beard: 'short', prop: 'sword', sealChar: '蜀', expr: 'serene' },
  guanyu: { scene: 'battle', headgear: 'general_helmet', garmentMain: '#246b4c', garmentTrim: '#f2c144', garmentAccent: '#c93b2b', beard: 'guanyu', faceTone: 'guanyu_red', prop: 'guanyu_blade', sealChar: '义', expr: 'heroic' },

  // ---- 隋唐五代 ----
  yangjian: { scene: 'palace_day', headgear: 'emperor_crown', garmentMain: '#d49a26', garmentTrim: '#c93b2b', garmentAccent: '#1f2330', beard: 'short', prop: 'imperial_seal', sealChar: '隋', expr: 'heroic' },
  lishimin: { scene: 'palace_night', headgear: 'emperor_crown', garmentMain: '#e0a426', garmentTrim: '#c93b2b', garmentAccent: '#192e4d', beard: 'short', prop: 'sword', sealChar: '唐', expr: 'heroic' },
  xuanzang: { scene: 'desert', headgear: 'monk_bald', garmentMain: '#c9462c', garmentTrim: '#f5cf58', garmentAccent: '#f5e6c8', prop: 'scroll', sealChar: '经', expr: 'serene' },
  wuzetian: { scene: 'palace_night', headgear: 'empress_crown', garmentMain: '#d9382c', garmentTrim: '#f5cf58', garmentAccent: '#192e4d', prop: 'imperial_seal', sealChar: '曌', expr: 'heroic', mark: 'huadian' },
  sunsimiao: { scene: 'clinic', headgear: 'taoist_crown', garmentMain: '#2d6e5e', garmentTrim: '#f7efe0', garmentAccent: '#e6b84c', beard: 'white_long', prop: 'gourd', sealChar: '药', expr: 'serene' },
  libai: { scene: 'palace_night', headgear: 'scholar_cap', garmentMain: '#f7f2e6', garmentTrim: '#285c99', garmentAccent: '#f5cf58', beard: 'short', prop: 'gourd', sealChar: '仙', expr: 'joyful' },
  dufu: { scene: 'study', headgear: 'scholar_cap', garmentMain: '#4f5d6b', garmentTrim: '#f2e6cf', garmentAccent: '#c94632', beard: 'long', prop: 'brush', sealChar: '圣', expr: 'scholarly' },
  baijuyi: { scene: 'jiangnan', headgear: 'official_hat', garmentMain: '#386e75', garmentTrim: '#f5ead4', garmentAccent: '#d99a38', beard: 'long', prop: 'pipa', sealChar: '乐', expr: 'smile' },
  wudaozi: { scene: 'palace_night', headgear: 'scholar_cap', garmentMain: '#2e597a', garmentTrim: '#f5cf58', garmentAccent: '#e04c38', beard: 'short', prop: 'brush', sealChar: '画', expr: 'smile' },
  wangwei: { scene: 'bamboo', headgear: 'scholar_cap', garmentMain: '#edf2eb', garmentTrim: '#397560', garmentAccent: '#d9a026', beard: 'short', prop: 'pipa', sealChar: '禅', expr: 'serene' },
  yanzhenqing: { scene: 'study', headgear: 'official_hat', garmentMain: '#b83c32', garmentTrim: '#f5cf58', garmentAccent: '#1e2730', beard: 'long', prop: 'brush', sealChar: '颜', expr: 'heroic' },
  lijing_tang: { scene: 'battle', headgear: 'general_helmet', garmentMain: '#26446e', garmentTrim: '#f5cf58', garmentAccent: '#d94232', beard: 'short', prop: 'spear', sealChar: '军', expr: 'heroic' },
  huineng: { scene: 'bamboo', headgear: 'monk_bald', garmentMain: '#7d6247', garmentTrim: '#f2e6cf', garmentAccent: '#d9a43c', prop: 'scroll', sealChar: '慧', expr: 'serene' },
  liyu: { scene: 'palace_night', headgear: 'emperor_crown', garmentMain: '#473a6b', garmentTrim: '#f5cf58', garmentAccent: '#e04c38', prop: 'brush', sealChar: '词', expr: 'scholarly' },

  // ---- 宋元 ----
  zhaokuangyin: { scene: 'palace_day', headgear: 'official_hat', garmentMain: '#e0a426', garmentTrim: '#c93b2b', garmentAccent: '#1e2730', beard: 'short', prop: 'imperial_seal', sealChar: '宋', expr: 'heroic' },
  bisheng: { scene: 'study', headgear: 'scholar_cap', garmentMain: '#546b75', garmentTrim: '#f5ead4', garmentAccent: '#c94632', beard: 'short', prop: 'hammer', sealChar: '印', expr: 'smile' },
  shenkuo: { scene: 'modern_space', headgear: 'official_hat', garmentMain: '#2b5e69', garmentTrim: '#f5cf58', garmentAccent: '#c94632', beard: 'short', prop: 'compass_ship', sealChar: '梦', expr: 'scholarly' },
  sushi: { scene: 'jiangnan', headgear: 'scholar_cap', garmentMain: '#386e78', garmentTrim: '#f5efe0', garmentAccent: '#d99a38', beard: 'short', prop: 'brush', sealChar: '坡', expr: 'joyful' },
  liqingzhao: { scene: 'jiangnan', headgear: 'song_lady_bun', garmentMain: '#5aa69a', garmentTrim: '#faf2e2', garmentAccent: '#e0584c', prop: 'fan', sealChar: '照', expr: 'serene' },
  yuefei: { scene: 'battle', headgear: 'general_helmet', garmentMain: '#244b78', garmentTrim: '#f5cf58', garmentAccent: '#c93b2b', beard: 'short', prop: 'spear', sealChar: '忠', expr: 'heroic' },
  xinqiji: { scene: 'battle', headgear: 'official_hat', garmentMain: '#8f322a', garmentTrim: '#f5cf58', garmentAccent: '#1e2730', beard: 'short', prop: 'sword', sealChar: '稼', expr: 'heroic' },
  fanzhongyan: { scene: 'jiangnan', headgear: 'official_hat', garmentMain: '#2b5d69', garmentTrim: '#f5ead4', garmentAccent: '#d9a038', beard: 'long', prop: 'scroll', sealChar: '忧', expr: 'scholarly' },
  baozheng: { scene: 'palace_day', headgear: 'official_hat', garmentMain: '#262433', garmentTrim: '#d9a026', garmentAccent: '#c93b2b', beard: 'long', faceTone: 'baozheng_dark', prop: 'imperial_seal', sealChar: '正', expr: 'heroic', mark: 'crescent' },
  ouyangxiu: { scene: 'jiangnan', headgear: 'official_hat', garmentMain: '#b84235', garmentTrim: '#f5ead4', garmentAccent: '#d9a038', beard: 'long', prop: 'gourd', sealChar: '醉', expr: 'smile' },
  simaguang: { scene: 'study', headgear: 'official_hat', garmentMain: '#324e6e', garmentTrim: '#f5ead4', garmentAccent: '#d9a038', beard: 'long', prop: 'book', sealChar: '鉴', expr: 'scholarly' },
  wanganshi: { scene: 'study', headgear: 'official_hat', garmentMain: '#2d5c54', garmentTrim: '#f5ead4', garmentAccent: '#c94632', beard: 'short', prop: 'scroll', sealChar: '变', expr: 'heroic' },
  wen_tianxiang: { scene: 'sea', headgear: 'official_hat', garmentMain: '#b8382c', garmentTrim: '#f5ead4', garmentAccent: '#1e2730', beard: 'short', prop: 'scroll', sealChar: '丹', expr: 'heroic' },
  zhuxi: { scene: 'study', headgear: 'scholar_cap', garmentMain: '#36546e', garmentTrim: '#f5ead4', garmentAccent: '#c94632', beard: 'white_long', prop: 'book', sealChar: '理', expr: 'serene' },
  chengjisihan: { scene: 'desert', headgear: 'mongol_hat', garmentMain: '#7d3426', garmentTrim: '#f2c144', garmentAccent: '#232024', beard: 'long', faceTone: 'sunburned', prop: 'sword', sealChar: '汗', expr: 'heroic' },
  hubilie: { scene: 'palace_day', headgear: 'mongol_hat', garmentMain: '#d99a26', garmentTrim: '#2b4d78', garmentAccent: '#c93b2b', beard: 'long', prop: 'imperial_seal', sealChar: '元', expr: 'heroic' },
  guoshoujing: { scene: 'modern_space', headgear: 'scholar_cap', garmentMain: '#2c4c73', garmentTrim: '#f5cf58', garmentAccent: '#6be5d9', beard: 'long', prop: 'compass_ship', sealChar: '历', expr: 'scholarly' },

  // ---- 明 ----
  zhuyuanzhang: { scene: 'palace_day', headgear: 'emperor_ming', garmentMain: '#e0a426', garmentTrim: '#c93b2b', garmentAccent: '#1e2433', beard: 'long', prop: 'imperial_seal', sealChar: '明', expr: 'heroic' },
  zhudi: { scene: 'palace_day', headgear: 'emperor_ming', garmentMain: '#d9981e', garmentTrim: '#1e365c', garmentAccent: '#c93b2b', beard: 'long', prop: 'sword', sealChar: '永', expr: 'heroic' },
  zhenghe: { scene: 'sea', headgear: 'official_hat', garmentMain: '#c93b2b', garmentTrim: '#f5cf58', garmentAccent: '#1e497a', prop: 'compass_ship', sealChar: '航', expr: 'heroic' },
  wangyangming: { scene: 'study', headgear: 'official_hat', garmentMain: '#28527a', garmentTrim: '#f7f0e2', garmentAccent: '#d9a038', beard: 'short', prop: 'book', sealChar: '心', expr: 'serene' },
  lishizhen: { scene: 'tea_hill', headgear: 'scholar_cap', garmentMain: '#2d6e5e', garmentTrim: '#f5ead4', garmentAccent: '#d99a38', beard: 'long', prop: 'herb_basket', sealChar: '草', expr: 'smile' },
  songyingxing: { scene: 'bronze', headgear: 'scholar_cap', garmentMain: '#476b75', garmentTrim: '#f5ead4', garmentAccent: '#d99a38', beard: 'short', prop: 'book', sealChar: '工', expr: 'scholarly' },
  yuqian: { scene: 'battle', headgear: 'official_hat', garmentMain: '#b8382c', garmentTrim: '#f5cf58', garmentAccent: '#1e2b3d', beard: 'short', prop: 'sword', sealChar: '清', expr: 'heroic' },
  zhangjuzheng: { scene: 'palace_day', headgear: 'official_hat', garmentMain: '#b83227', garmentTrim: '#f5cf58', garmentAccent: '#1e365c', beard: 'long', prop: 'scroll', sealChar: '相', expr: 'heroic' },
  qijiguang: { scene: 'sea', headgear: 'general_helmet', garmentMain: '#244775', garmentTrim: '#f5cf58', garmentAccent: '#c93b2b', beard: 'short', prop: 'sword', sealChar: '戚', expr: 'heroic' },
  zhengchenggong: { scene: 'sea', headgear: 'general_helmet', garmentMain: '#c93b2b', garmentTrim: '#f5cf58', garmentAccent: '#1e365c', beard: 'short', prop: 'sword', sealChar: '延', expr: 'heroic' },
  luoguanzhong: { scene: 'study', headgear: 'scholar_cap', garmentMain: '#385473', garmentTrim: '#f5ead4', garmentAccent: '#c94632', beard: 'long', prop: 'book', sealChar: '演', expr: 'scholarly' },
  shinaian: { scene: 'jiangnan', headgear: 'scholar_cap', garmentMain: '#3a665c', garmentTrim: '#f5ead4', garmentAccent: '#c94632', beard: 'short', prop: 'brush', sealChar: '浒', expr: 'smile' },
  wuchengen: { scene: 'study', headgear: 'scholar_cap', garmentMain: '#8f4734', garmentTrim: '#f5cf58', garmentAccent: '#285c99', beard: 'long', prop: 'brush', sealChar: '游', expr: 'joyful' },

  // ---- 清 ----
  xiaozhuang: { scene: 'palace_day', headgear: 'empress_crown', garmentMain: '#d9981e', garmentTrim: '#b83227', garmentAccent: '#1e365c', prop: 'imperial_seal', sealChar: '庄', expr: 'serene' },
  kangxi: { scene: 'palace_day', headgear: 'emperor_qing', garmentMain: '#e0a426', garmentTrim: '#1e365c', garmentAccent: '#c93b2b', beard: 'short', prop: 'imperial_seal', sealChar: '康', expr: 'heroic' },
  hongli: { scene: 'palace_day', headgear: 'emperor_qing', garmentMain: '#e6b238', garmentTrim: '#28527a', garmentAccent: '#c93b2b', beard: 'short', prop: 'fan', sealChar: '乾', expr: 'smile' },
  caoxueqin: { scene: 'study', headgear: 'qing_cap', garmentMain: '#475469', garmentTrim: '#f2e8d4', garmentAccent: '#c94232', prop: 'brush', sealChar: '梦', expr: 'scholarly' },
  linzexu: { scene: 'sea', headgear: 'qing_official', garmentMain: '#1e324d', garmentTrim: '#d9a038', garmentAccent: '#c93b2b', beard: 'long', prop: 'scroll', sealChar: '禁', expr: 'heroic' },
  zengguofan: { scene: 'study', headgear: 'qing_official', garmentMain: '#22334a', garmentTrim: '#d9a038', garmentAccent: '#c93b2b', beard: 'long', prop: 'book', sealChar: '曾', expr: 'scholarly' },
  zuozongtang: { scene: 'desert', headgear: 'qing_official', garmentMain: '#243852', garmentTrim: '#d9a038', garmentAccent: '#c93b2b', beard: 'white_long', prop: 'sword', sealChar: '左', expr: 'heroic' },

  // ---- 民国 ----
  sunzhongshan: { scene: 'republic_study', headgear: 'republic_short', garmentMain: '#2c3d52', garmentTrim: '#f5ead4', garmentAccent: '#c93b2b', beard: 'short', prop: 'scroll', sealChar: '公', expr: 'heroic' },
  caiyuanpei: { scene: 'republic_study', headgear: 'republic_short', garmentMain: '#384654', garmentTrim: '#f5ead4', garmentAccent: '#d9a038', glasses: true, prop: 'book', sealChar: '教', expr: 'serene' },
  luxun: { scene: 'republic_study', headgear: 'republic_short', garmentMain: '#3b3d42', garmentTrim: '#f2e8d4', garmentAccent: '#c93b2b', beard: 'luxun', prop: 'brush', sealChar: '魂', expr: 'heroic' },
  meilanfang: { scene: 'stage', headgear: 'opera_crown', garmentMain: '#e04858', garmentTrim: '#f5cf58', garmentAccent: '#4cc2b0', prop: 'fan', sealChar: '梅', expr: 'smile', mark: 'opera' },
  qibaishi: { scene: 'study', headgear: 'qing_cap', garmentMain: '#3a3c40', garmentTrim: '#f5ead4', garmentAccent: '#c93b2b', beard: 'white_long', glasses: true, prop: 'brush', sealChar: '白', expr: 'smile' },
  hua_luogeng: { scene: 'modern_space', headgear: 'republic_short', garmentMain: '#344c69', garmentTrim: '#f5ead4', garmentAccent: '#d9a038', glasses: true, prop: 'book', sealChar: '数', expr: 'scholarly' },
  laoshe: { scene: 'republic_study', headgear: 'republic_short', garmentMain: '#4f575e', garmentTrim: '#f2e8d4', garmentAccent: '#c94632', glasses: true, prop: 'book', sealChar: '茶', expr: 'smile' },

  // ---- 建国初期 / 现代科学 ----
  qianxuesen: { scene: 'modern_space', headgear: 'modern_short', garmentMain: '#2c4a6e', garmentTrim: '#f5efe0', garmentAccent: '#d94632', prop: 'rocket', sealChar: '星', expr: 'serene' },
  dengjiaxian: { scene: 'modern_space', headgear: 'modern_short', garmentMain: '#384c63', garmentTrim: '#f5efe0', garmentAccent: '#f5cf58', prop: 'atom', sealChar: '核', expr: 'smile' },
  yuanlongping: { scene: 'modern_rice', headgear: 'straw_hat', garmentMain: '#f2efe6', garmentTrim: '#2d6e5e', garmentAccent: '#e6a826', faceTone: 'sunburned', prop: 'rice_stalk', sealChar: '稻', expr: 'joyful' },
  linqiaozhi: { scene: 'republic_study', headgear: 'modern_bob', garmentMain: '#faf8f2', garmentTrim: '#3a7580', garmentAccent: '#e0584c', glasses: true, prop: 'stethoscope', sealChar: '爱', expr: 'smile' },

  // ---- 当代 ----
  jinyong: { scene: 'bamboo', headgear: 'modern_short', garmentMain: '#2b3d54', garmentTrim: '#f5efe0', garmentAccent: '#d9a038', glasses: true, prop: 'book', sealChar: '侠', expr: 'smile' },
  lixiaolong: { scene: 'modern_stage', headgear: 'modern_short', garmentMain: '#f5c626', garmentTrim: '#1c1c1e', garmentAccent: '#d93d2b', garmentStyle: 'jumpsuit', prop: 'nunchaku', sealChar: '武', expr: 'heroic' },
  denglijun: { scene: 'modern_stage', headgear: 'modern_bob', garmentMain: '#e85d75', garmentTrim: '#fff5e0', garmentAccent: '#f5cf58', prop: 'mic', sealChar: '歌', expr: 'joyful' },
  yangzhenning: { scene: 'modern_space', headgear: 'modern_short', garmentMain: '#2b3e5c', garmentTrim: '#f5efe0', garmentAccent: '#5ec2c7', glasses: true, prop: 'atom', sealChar: '场', expr: 'serene' },
  lizhengdao: { scene: 'modern_space', headgear: 'modern_short', garmentMain: '#324869', garmentTrim: '#f5efe0', garmentAccent: '#f5cf58', glasses: true, prop: 'atom', sealChar: '宇', expr: 'smile' }
};

export function getURVisualSpec(famousId?: string): URVisualSpec | null {
  if (!famousId) return null;
  return UR_VISUAL_SPECS[famousId] ?? null;
}
