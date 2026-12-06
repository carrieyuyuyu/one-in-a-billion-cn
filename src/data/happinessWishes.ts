import { AgeStage, EraId, HappinessState } from '../types/game';
import { pickOne } from '../engine/rng';

/** 处境缺口明确时，愿望回应同一份处境；按时代区分口语语感，且不读取人物结局。 */
export function circumstanceWish(
  h: HappinessState,
  stage: AgeStage,
  rng: () => number,
  year?: number,
  eraId?: EraId
): string {
  const f = h.factors;
  const isPrehistoric = eraId === 'prehistoric' || (year !== undefined && year < -2070);
  const isAncient = !isPrehistoric && year !== undefined && year < 1949;

  if (stage === 'infant') {
    if (f.needs < 30) {
      return pickOne(
        ['唔哇……肚子空空的，想吃饱了再窝回暖暖的怀里。', '呜……有点饿，想被人抱起来喂一喂。'],
        rng
      );
    }
    if (f.comfort < 25) {
      return pickOne(
        ['唔……身上不舒服，想被轻轻抱着、拍一拍。', '呜哇……不舒服，只想有人赶紧来哄哄我。'],
        rng
      );
    }
    if (f.bonds < 35 || f.safety < 30) {
      return pickOne(
        ['呜……想有人抱抱我，听一听熟悉的声音。', '唔……伸出小手，想抓住一根暖暖的手指。'],
        rng
      );
    }
    return pickOne(
      ['咯咯……吃饱了，想和面前逗我的人再玩一会儿。', '咿呀……暖暖的，想靠着熟悉的人再眯一小觉。'],
      rng
    );
  }

  if (f.needs < 30) {
    if (isPrehistoric) {
      return pickOne(
        [
          '只盼今天能多寻点果子和肉食，让大伙都能填饱肚子。',
          '希望天黑前能找到背风的暖和地方，别饿着也别冻着。'
        ],
        rng
      );
    }
    if (isAncient) {
      return pickOne(
        [
          '只盼今天能吃上一顿热乎饱饭，夜里有个遮风挡雨的地方。',
          '眼下不求别的，只愿米缸别见底，下一顿饭能有着落。',
          '先把肚子填饱、攒回点力气，往后的日子再一步步熬吧。'
        ],
        rng
      );
    }
    return pickOne(
      [
        '盼今天能吃上一顿踏实饭，晚上也能安安稳稳歇一觉。',
        '只希望手头宽裕点，不用再为眼下的吃穿发愁。',
        '先把日子撑过去，攒下点底气再慢慢打算以后。'
      ],
      rng
    );
  }

  if (f.comfort < 25) {
    if (isPrehistoric) {
      return pickOne(
        [
          '身子实在沉得厉害，只想靠着火堆好好睡一觉。',
          '希望这点病痛快些过去，明天有力气再跟着大伙出门。'
        ],
        rng
      );
    }
    if (isAncient) {
      return pickOne(
        [
          '盼着身上这点不舒服早点散去，能踏踏实实睡个好觉。',
          '这阵子身子骨实在吃不消，只想好好歇两天缓过气来。',
          '希望喝完这碗热汤发发汗，明早醒来能轻快些。'
        ],
        rng
      );
    }
    return pickOne(
      [
        '希望身上这点不舒服快点过去，能好好睡上一觉。',
        '这阵子太累了，只想啥也不想地歇两天缓一缓。',
        '盼着身体早点利索起来，精神头足了再慢慢忙。'
      ],
      rng
    );
  }

  if (f.safety < 30) {
    if (isPrehistoric) {
      return pickOne(
        [
          '希望夜里火堆别灭，外头的野兽别靠近营地。',
          '只想找一处风小水近的谷地安顿下来，不用老往外逃。'
        ],
        rng
      );
    }
    if (isAncient) {
      return pickOne(
        [
          '只愿外头少些风波，夜里关上门能睡个踏实觉。',
          '想找个安稳落脚的地方，一家人平平安安把日子过下去。',
          '盼着世道早点太平些，出门在外不用总提心吊胆。'
        ],
        rng
      );
    }
    return pickOne(
      [
        '只希望眼下的日子安稳些，不用天天悬着一颗心。',
        '想早点把生活安顿踏实，少些意外，多些顺心。',
        '盼着这阵子风波赶紧过去，能安安心心过自己的小日子。'
      ],
      rng
    );
  }

  if (f.bonds < 35) {
    if (isPrehistoric) {
      return pickOne(
        [
          '天黑了真冷清，想凑到火堆旁听大伙说说话。',
          '盼着出门找吃的同伴早点回来，一起分口烤肉。'
        ],
        rng
      );
    }
    if (isAncient) {
      return pickOne(
        [
          '天凉屋静，真想找个说得上话的人，坐下来喝口热茶唠两句。',
          '一个人扛久了也累，盼着身边能有个知冷知热的伴儿。',
          '真想念老家那帮熟人，哪怕只是凑在一块儿闲扯几句也好。'
        ],
        rng
      );
    }
    return pickOne(
      [
        '想找个合得来的人吃顿饭、聊聊天，把心里话倒一倒。',
        '盼着身边多点陪伴，碰上烦心事时不用全都自己咽着。',
        '周末想约个老朋友出来走走，哪怕只是随便说说近况。'
      ],
      rng
    );
  }

  if (f.purpose < 25 && stage !== 'child') {
    if (isPrehistoric) {
      return pickOne(
        [
          '想在营地里多学一手打石制陶的本事，往后也能帮大伙分担些活计。',
          '盼着明天跟着有经验的族人进山走一趟，找着自己拿手的活儿干。'
        ],
        rng
      );
    }
    if (isAncient) {
      return pickOne(
        [
          '眼下还没想明白往后该走哪条路，只盼早日寻着个安身立命的营生。',
          '不想这么稀里糊涂混日子，想找件真正上心的活计好好干一场。'
        ],
        rng
      );
    }
    return pickOne(
      [
        '这阵子有点迷茫，想慢慢弄明白自己到底想做什么。',
        '希望能碰上一件真心愿意扑进去的事，让每天过得有点盼头。'
      ],
      rng
    );
  }

  if (stage === 'child' || stage === 'teen') {
    return pickOne(
      [
        '想把喜欢的事再练熟一点，也盼着有人陪我一块儿玩。',
        '希望明天还能和小伙伴凑在一块，做成一件让自己乐呵的小事。'
      ],
      rng
    );
  }

  if (h.score >= 80) {
    return pickOne(
      [
        '眼下这日子挺顺心的，只盼着这样的好光景能再多留些时候。',
        '想把手头喜欢的事做好，也多抽点空陪陪在意的人。',
        '记住今天的这份舒坦，往后的日子也这样踏踏实实过。'
      ],
      rng
    );
  }

  return pickOne(
    [
      '盼着眼下的日子再顺一点，心里惦记的事能慢慢有个着落。',
      '想把手头的杂事一件件理顺，腾出点空来喘口气。',
      '希望明天比今天轻松些，顺顺当当做完一件小事。'
    ],
    rng
  );
}

/** 原愿望池仍保留；排除与已生成处境明显冲突的自我状态描述。 */
export function wishFitsHappiness(text: string, h: HappinessState): boolean {
  const f = h.factors;
  if (f.needs >= 55 && /吃上.*饱饭|吃饱|饿了|有点饿|肚子空|填饱|食不果腹|断炊|下一顿饭|口粮|米缸|冻着/.test(text)) return false;
  if (f.safety >= 55 && /逃难|避难|流离|乱兵|战火早|战火.*家|熬过.*寒/.test(text)) return false;
  if (f.comfort >= 55 && /身上.*不舒服|身上.*疼|烧得迷糊|没力气哭|身体缓过来|病痛/.test(text)) return false;
  if (f.bonds < 35 && /全家.*团聚|一家人.*整整齐齐|陪着.*一起/.test(text)) return false;
  return true;
}
