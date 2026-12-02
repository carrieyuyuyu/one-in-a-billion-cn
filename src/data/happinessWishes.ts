import { AgeStage, HappinessState } from '../types/game';
import { pickOne } from '../engine/rng';

/** 处境缺口明确时，愿望回应同一份处境；不读取人物结局。 */
export function circumstanceWish(h: HappinessState, stage: AgeStage, rng: () => number): string {
  const f = h.factors;
  if (stage === 'infant') {
    if (f.needs < 30) return pickOne(['唔哇……肚子空空的，想吃饱了再窝回暖暖的怀里。', '呜……有点饿，想被人抱起来喂一喂。'], rng);
    if (f.comfort < 25) return pickOne(['唔……身上不舒服，想被轻轻抱着、拍一拍。', '呜哇……不舒服，只想有人赶紧来照顾我。'], rng);
    if (f.bonds < 35 || f.safety < 30) return pickOne(['呜……想有人抱抱我，听一听熟悉的声音。', '唔……伸出小手，想抓住一个温暖的手指。'], rng);
    return pickOne(['咯咯……吃饱了，想和面前逗我的人再玩一会儿。', '咿呀……暖暖的，想靠着熟悉的人再睡一小觉。'], rng);
  }
  if (f.needs < 30) return pickOne(['盼今天能吃上一顿饱饭，夜里也有个能安身的地方。', '只愿眼下的生计能有着落，不再为下一顿饭发愁。', '想先把肚子填饱，攒回一点力气，再打算以后的日子。'], rng);
  if (f.comfort < 25) return pickOne(['希望身上的不舒服能轻些，好好歇一歇，再做想做的事。', '只想安稳睡上一觉，醒来时能舒服一点。', '盼有人照应一下，等身体缓过来，再慢慢料理生活。'], rng);
  if (f.safety < 30) return pickOne(['只愿眼下的日子能安定些，夜里不必总提心吊胆。', '想找个能安稳落脚的地方，慢慢把生活重新安排好。', '希望明天少一些惊慌，多一点可以安心做事的时光。'], rng);
  if (f.bonds < 35) return pickOne(['想找个愿意听自己说话的人，聊聊这阵子的心事。', '盼能多一点陪伴，遇到难处时不必全都独自担着。', '想和一个谈得来的人坐坐，哪怕只说些寻常的小事。'], rng);
  if (f.purpose < 25 && stage !== 'child') return pickOne(['想慢慢弄清自己接下来要做什么，先找回一点盼头。', '希望能找到一件真正愿意投入的事，让每天过得有些方向。'], rng);
  if (stage === 'child' || stage === 'teen') return pickOne(['想把喜欢的事情再学好一点，也盼有人愿意陪我一起试试。', '希望明天还能和熟悉的人一起玩，做成一件让自己高兴的小事。'], rng);
  if (h.score >= 80) return pickOne(['眼下已有不少值得珍惜的事，只盼这样的日子能再长一些。', '想把手头喜欢的事情做好，也多留些时间给在意的人。', '希望能记住今天的欢喜，往后的日子也有这样的好时光。'], rng);
  return pickOne(['盼眼下的日子再顺一点，也愿在意的事情能慢慢有进展。', '想把手头的事情理顺，给自己留一点安心与期待。', '希望明天能比今天轻松些，做成一件惦记着的小事。'], rng);
}

/** 原愿望池仍保留；排除与已生成处境明显冲突的自我状态描述。 */
export function wishFitsHappiness(text: string, h: HappinessState): boolean {
  const f = h.factors;
  if (f.needs >= 55 && /吃上.*饱饭|吃饱|饿了|有点饿|肚子空|填饱|食不果腹|断炊|下一顿饭|口粮|米缸|冻着/.test(text)) return false;
  if (f.safety >= 55 && /逃难|避难|流离|乱兵|战火早|战火.*家|熬过.*寒/.test(text)) return false;
  if (f.comfort >= 55 && /身上.*不舒服|身上.*疼|烧得迷糊|没力气哭|身体缓过来/.test(text)) return false;
  if (f.bonds < 35 && /全家.*团聚|一家人.*整整齐齐|陪着.*一起/.test(text)) return false;
  return true;
}
