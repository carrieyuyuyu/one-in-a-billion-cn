import { EraId } from '../types/game';

export const SURNAMES_BY_WEIGHT: Array<[string, number]> = [
  ['王', 76], ['李', 74], ['张', 69], ['刘', 54], ['陈', 48], ['杨', 34], ['黄', 29], ['赵', 28],
  ['吴', 24], ['周', 23], ['徐', 19], ['孙', 18], ['马', 17], ['朱', 17], ['胡', 16], ['郭', 15],
  ['何', 14], ['林', 14], ['高', 14], ['罗', 13], ['郑', 12], ['梁', 11], ['谢', 10], ['宋', 10],
  ['唐', 10], ['许', 9], ['韩', 9], ['冯', 9], ['邓', 9], ['曹', 8], ['彭', 8], ['曾', 8],
  ['萧', 7], ['田', 7], ['董', 7], ['袁', 7], ['潘', 7], ['于', 7], ['蒋', 6], ['蔡', 6],
  ['余', 6], ['杜', 6], ['叶', 6], ['程', 6], ['苏', 6], ['魏', 6], ['吕', 6], ['丁', 5],
  ['任', 5], ['沈', 5], ['姚', 5], ['卢', 5], ['姜', 5], ['崔', 5], ['钟', 4], ['谭', 4],
  ['陆', 4], ['汪', 4], ['范', 4], ['金', 4], ['石', 4], ['廖', 4], ['贾', 3], ['夏', 3],
  ['韦', 3], ['付', 3], ['方', 3], ['白', 3], ['邹', 3], ['孟', 3], ['熊', 3], ['秦', 3],
  ['邱', 3], ['江', 3], ['尹', 3], ['薛', 3], ['闫', 3], ['段', 3], ['雷', 2], ['侯', 2],
  ['龙', 2], ['史', 2], ['陶', 2], ['黎', 2], ['贺', 2], ['顾', 2], ['毛', 2], ['郝', 2],
  ['龚', 2], ['邵', 2], ['万', 2], ['钱', 2], ['严', 2], ['覃', 2], ['武', 2], ['戴', 2],
  ['莫', 2], ['孔', 2], ['向', 2], ['汤', 2], ['欧阳', 1], ['司马', 1], ['上官', 1], ['诸葛', 1]
];

export const PALEO_EARLY_PREFIXES = [
  '元谋', '蓝田', '周口店', '泥河湾', '龙骨山', '郧县', '沂源', '金牛山'
];

export const PALEO_LATE_PREFIXES = [
  '山顶洞', '水洞沟', '马坝', '丽江', '资阳', '峙峪', '仙人洞'
];

export const NEOLITHIC_PREFIXES = [
  '半坡', '河姆渡', '良渚', '仰韶', '大汶口', '红山', '龙山', '陶寺', '二里头', '三星堆',
  '有巢', '燧人', '神农', '轩辕'
];

export const PREHISTORIC_TOTEM_NAMES_M = [
  '石燧', '赤火', '岩虎', '灰狼', '黑曜', '玄鹰', '青鹿', '磐石',
  '大角', '逐风', '断骨', '长矛', '苍狼', '砥石', '烈阳', '猛犸'
];

export const PREHISTORIC_TOTEM_NAMES_F = [
  '采薇', '陶羽', '星露', '桑叶', '素麻', '青雀', '流溪', '白芷',
  '玉环', '春粟', '月石', '彩贝', '赤泥', '松果', '鹿铃', '微火'
];

export const ANCIENT_GIVEN_M_SINGLE = [
  '平', '安', '武', '信', '德', '昌', '盛', '通', '明', '远', '修', '成', '文', '仲', '伯', '季',
  '勇', '刚', '宽', '恭', '敬', '忠', '义', '仁', '礼', '智', '良', '善', '顺', '吉', '和', '定'
];

export const ANCIENT_GIVEN_F_SINGLE = [
  '兰', '梅', '秀', '贞', '淑', '静', '婉', '英', '娥', '芳', '华', '珍', '珠', '玉', '莲', '月',
  '清', '柔', '惠', '敏', '巧', '青', '素', '春', '秋', '云', '雪', '琴', '棋', '书', '画', '锦'
];

export const CLASSICAL_GIVEN_M_DOUBLE = [
  '子瞻', '景明', '文远', '伯牙', '季布', '元亮', '守仁', '致远', '行之', '明诚', '德厚', '思齐',
  '仲卿', '叔度', '怀玉', '景行', '承恩', '崇文', '正卿', '继业', '世昌', '永年', '天佑', '逢春',
  '长生', '富贵', '有福', '阿牛', '石头', '二狗', '三郎', '四海', '万山', '清泉', '青山', '松龄'
];

export const CLASSICAL_GIVEN_F_DOUBLE = [
  '清照', '淑真', '玉娘', '秀兰', '翠花', '春桃', '秋菊', '海棠', '绣娘', '巧珍', '婉儿', '如月',
  '银杏', '佩兰', '静姝', '素心', '若水', '寒烟', '灵均', '阿莲', '桂香', '金凤', '喜鹊', '招娣',
  '迎春', '探春', '惜春', '凝香', '画眉', '青青', '念奴', '玉环', '红拂', '月娘', '小满', '冬梅'
];

export const MODERN_EARLY_M = [
  '建国', '国庆', '建军', '卫东', '向阳', '红旗', '志强', '国强', '海涛', '伟', '强', '军', '勇', '磊',
  '超', '刚', '明', '辉', '俊杰', '文博', '小龙', '振华', '永康', '胜利', '跃进', '平安', '德华', '朝晖'
];

export const MODERN_EARLY_F = [
  '秀英', '桂英', '玉兰', '淑芬', '翠兰', '红梅', '晓燕', '丽娟', '婷婷', '静', '敏', '芳', '霞', '丹',
  '洁', '艳', '丽华', '春华', '小凤', '雪梅', '海燕', '小红', '亚男', '建华', '爱华', '彩霞', '亚楠', '玲'
];

export const CONTEMPORARY_M = [
  '宇轩', '浩然', '子涵', '梓轩', '泽宇', '沐阳', '奕辰', '锦程', '知行', '予安', '嘉树', '星河',
  '明轩', '景行', '清晏', '怀瑾', '彦祖', '思远', '亦凡', '承泽', '云帆', '修远', '陆离', '闻溪'
];

export const CONTEMPORARY_F = [
  '梓涵', '一诺', '知夏', '清欢', '若汐', '语嫣', '星遥', '舒窈', '安然', '可馨', '念初', '诗琪',
  '书瑶', '晚晴', '云舒', '予安', '鹿鸣', '朝露', '南风', '月白', '青柠', '小满', '见微', '采薇'
];

export function generateChineseName(
  eraId: EraId,
  gender: '男' | '女',
  rng: () => number,
  forcedSurname?: string,
  year = 0
): string {
  if (eraId === 'prehistoric' && !forcedSurname) {
    // 远古猿人/智人按具体年代匹配对应遗址前缀
    if (year < -200000) {
      const prefix = PALEO_EARLY_PREFIXES[Math.floor(rng() * PALEO_EARLY_PREFIXES.length)];
      const pool = gender === '男' ? PREHISTORIC_TOTEM_NAMES_M : PREHISTORIC_TOTEM_NAMES_F;
      return `${prefix}·${pool[Math.floor(rng() * pool.length)]}`;
    }
    if (year < -10000) {
      const prefix = PALEO_LATE_PREFIXES[Math.floor(rng() * PALEO_LATE_PREFIXES.length)];
      const pool = gender === '男' ? PREHISTORIC_TOTEM_NAMES_M : PREHISTORIC_TOTEM_NAMES_F;
      return `${prefix}·${pool[Math.floor(rng() * pool.length)]}`;
    }
    if (rng() < 0.8) {
      const prefix = NEOLITHIC_PREFIXES[Math.floor(rng() * NEOLITHIC_PREFIXES.length)];
      const pool = gender === '男' ? PREHISTORIC_TOTEM_NAMES_M : PREHISTORIC_TOTEM_NAMES_F;
      return `${prefix}·${pool[Math.floor(rng() * pool.length)]}`;
    }
  }

  let surname = forcedSurname?.trim();
  if (!surname) {
    const totalW = SURNAMES_BY_WEIGHT.reduce((acc, [, w]) => acc + w, 0);
    let r = rng() * totalW;
    surname = '李';
    for (const [s, w] of SURNAMES_BY_WEIGHT) {
      r -= w;
      if (r <= 0) {
        surname = s;
        break;
      }
    }
  }

  if (eraId === 'prehistoric') {
    const pool = gender === '男' ? PREHISTORIC_TOTEM_NAMES_M : PREHISTORIC_TOTEM_NAMES_F;
    return surname + pool[Math.floor(rng() * pool.length)];
  }

  if (eraId === 'xia_shang_zhou' || eraId === 'chunqiu_zhanguo' || eraId === 'qin_han' || eraId === 'weijin') {
    // 秦汉魏晋单字名比例更高
    if (rng() < 0.72) {
      const pool = gender === '男' ? ANCIENT_GIVEN_M_SINGLE : ANCIENT_GIVEN_F_SINGLE;
      return surname + pool[Math.floor(rng() * pool.length)];
    }
    const pool = gender === '男' ? CLASSICAL_GIVEN_M_DOUBLE : CLASSICAL_GIVEN_F_DOUBLE;
    return surname + pool[Math.floor(rng() * pool.length)];
  }

  if (eraId === 'sui_tang' || eraId === 'song_yuan' || eraId === 'ming' || eraId === 'qing' || eraId === 'republic') {
    if (rng() < 0.25) {
      const pool = gender === '男' ? ANCIENT_GIVEN_M_SINGLE : ANCIENT_GIVEN_F_SINGLE;
      return surname + pool[Math.floor(rng() * pool.length)];
    }
    const pool = gender === '男' ? CLASSICAL_GIVEN_M_DOUBLE : CLASSICAL_GIVEN_F_DOUBLE;
    return surname + pool[Math.floor(rng() * pool.length)];
  }

  if (eraId === 'modern_early') {
    const pool = gender === '男' ? MODERN_EARLY_M : MODERN_EARLY_F;
    return surname + pool[Math.floor(rng() * pool.length)];
  }

  const pool = gender === '男' ? CONTEMPORARY_M : CONTEMPORARY_F;
  return surname + pool[Math.floor(rng() * pool.length)];
}
