import { FamousPersonDef, HappinessFactors, HappinessState } from '../types/game';
import { HAPPINESS_QUANTILES } from './happinessCalibration';
import { randomFor } from './rng';
import { getCareerProfile } from '../data/occupationModel';

const limit = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));
const smooth = (t: number) => (t = limit(t, 0, 1), t * t * (3 - 2 * t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const FACTORS: Array<keyof HappinessFactors> = ['needs', 'safety', 'bonds', 'purpose', 'comfort'];
export const HAPPINESS_MODEL_VERSION = 1;

export interface HappinessContext {
  personId: number;
  ageMonths: number;
  occupation: string;
  /** 所在地域最近一年的动荡暴露程度；不读取人物最终寿命。 */
  crisis: number;
}

function normal(id: number, salt: number): number {
  const rng = randomFor(id, salt);
  return Math.sqrt(-2 * Math.log(Math.max(1e-12, rng()))) * Math.cos(2 * Math.PI * rng());
}

function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const p = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI)
    * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return limit(z >= 0 ? 1 - p : p, 0.000001, 0.999999);
}

/** 三年锚点间平滑变化，固定底色与阶段起伏合成后仍保留宽广的个体分布。 */
function percentile(id: number, salt: number, age: number, variation = 0.45): number {
  const clock = Math.max(0, age) / 36;
  const epoch = Math.floor(clock);
  const t = smooth(clock - epoch);
  const a = normal(id, salt ^ Math.imul(epoch + 1, 0x45d9f3b));
  const b = normal(id, salt ^ Math.imul(epoch + 2, 0x45d9f3b));
  const phase = mix(a, b, t) / Math.sqrt((1 - t) ** 2 + t ** 2);
  return normalCdf((normal(id, salt) + variation * phase) / Math.sqrt(1 + variation ** 2));
}

function triangular(u: number, lo: number, hi: number, mode: number): number {
  const split = (mode - lo) / (hi - lo);
  return u < split ? lo + Math.sqrt(u * (hi - lo) * (mode - lo))
    : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - mode));
}

export function happinessWeights(ageMonths: number): number[] {
  const years = ageMonths / 12;
  const infant = [0.35, 0.15, 0.35, 0, 0.15];
  const child = [0.30, 0.20, 0.35, 0.05, 0.10];
  const adult = [0.30, 0.20, 0.25, 0.15, 0.10];
  const elder = [0.25, 0.20, 0.30, 0.10, 0.15];
  if (years < 3) return infant.map((v, i) => mix(v, child[i], smooth((years - 1) / 2)));
  if (years < 20) return child.map((v, i) => mix(v, adult[i], smooth((years - 10) / 10)));
  return adult.map((v, i) => mix(v, elder[i], smooth((years - 55) / 15)));
}

export function happinessLabel(score: number): string {
  return score < 20 ? '当下艰难' : score < 40 ? '压力明显' : score < 60 ? '喜忧参半'
    : score < 80 ? '总体满足' : score < 95 ? '很是满足' : '高度满足';
}

export function evaluateHappiness(
  factors: HappinessFactors, weights: number[], temperament: number, recent: number
): number {
  const raw = FACTORS.reduce((sum, key, i) => sum + factors[key] * weights[i], 0) + temperament + recent;
  // 基本需求越缺失，可达上限越低；平滑限制避免所有困难人物挤到同一个分数。
  const ceiling = Math.min(100, 30 + 1.5 * factors.needs, 40 + 2 * factors.comfort, 40 + 2 * factors.safety);
  return limit(ceiling - 3 * Math.log1p(Math.exp((ceiling - raw) / 3)));
}

function describe(f: HappinessFactors): string {
  const parts = [
    f.needs < 30 ? '温饱尚难保障' : f.needs < 55 ? '生计略有压力' : '衣食基本有着',
    f.bonds < 35 ? '陪伴与支持较少' : f.bonds >= 70 ? '关系与陪伴带来安慰' : '身边有些支持',
    f.safety < 30 ? '眼下缺少安定感' : f.purpose >= 70 ? '在意的事情有所进展' : f.comfort < 30 ? '身体不适影响心情' : '生活仍有牵挂与期待'
  ];
  return `${parts.join('，')}。`;
}

export function generateHappiness(context: HappinessContext): HappinessState {
  const { personId: id, ageMonths: age, occupation } = context;
  const crisis = limit(context.crisis, 0, 1);
  const rng = randomFor(id, 0x3a16b923);
  const temperament = triangular(rng(), -10, 10, 0);
  const personalWeights = FACTORS.map(() => 0.8 + 0.4 * rng());
  const weights = happinessWeights(age).map((w, i) => w * personalWeights[i]);
  const sum = weights.reduce((a, b) => a + b, 0);
  weights.forEach((_, i) => { weights[i] /= sum; });

  // 动荡只改变处境分布，不直接给幸福扣分；职业也只小幅影响生活保障。
  const work = smooth((age / 12 - 16) / 8);
  const occupationBias = getCareerProfile(occupation)?.economicBias ?? 0;
  let u = limit(percentile(id, 0x61c88647, age) + work * occupationBias, 0.000001, 0.999999);
  const probabilities = [mix(0.15, 0.30, crisis), mix(0.35, 0.40, crisis), mix(0.40, 0.25, crisis), mix(0.10, 0.05, crisis)];
  // 分段取值连续，避免跨越处境档位时每月幸福突然跳变。
  const bands = [[5, 30, 16], [30, 55, 44], [55, 80, 70], [80, 100, 92]];
  let needs = 0;
  for (let i = 0; i < probabilities.length; i++) {
    if (u <= probabilities[i] || i === probabilities.length - 1) {
      needs = triangular(limit(u / probabilities[i], 0, 1), ...bands[i] as [number, number, number]);
      break;
    }
    u -= probabilities[i];
  }
  const safety = 0.45 * needs + 0.55 * triangular(percentile(id, 0x24315319, age), 5, 100, 65);
  const bondsU = percentile(id, 0x7f4a7c15, age);
  // 连续分布包含孤立者和受到较好支持者，不绑定财富档位。
  const bonds = triangular(bondsU, 5, 100, 68);
  const purpose = triangular(percentile(id, 0x6a09e667, age), 5, 100, 60);
  const comfort = triangular(percentile(id, 0x510e527f, age), 5, 100, 75);
  const recent = triangular(percentile(id, 0x1f83d9ab, age, 1.5), -8, 8, 0);
  const factors = { needs, safety, bonds, purpose, comfort };
  const value = evaluateHappiness(factors, weights, temperament, recent);
  return { score: Math.round(value), value, factors, temperament, recent, label: happinessLabel(value), summary: describe(factors) };
}

/** 名人使用人物资料的阶段设定，避免随机编造具体亲属、财产、疾病或事件。 */
export function famousHappiness(id: number, age: number, def: FamousPersonDef): HappinessState {
  const years = age / 12;
  const stages = def.stageWishes?.filter((w) => w.happiness !== undefined) ?? [];
  // 没有阶段资料时，幼年保持温和底色，成年后充分体现历史人物真实的人生境遇差异。
  const rawJoy = limit(def.attributes.joy);
  const childJoy = 46 + 0.24 * rawJoy;
  const adultJoy = 14 + 0.78 * rawJoy;
  let target = mix(childJoy, adultJoy, smooth((years - 10) / 10));
  let note = '根据人物档案与当时人生阶段作游戏设定，不代表真实心理测量。';
  let previous = { ageYears: 0, happiness: 62, moodNote: note };
  for (const stage of stages) {
    if (years < stage.ageYears) {
      target = mix(previous.happiness, stage.happiness!, smooth((years - previous.ageYears) / (stage.ageYears - previous.ageYears)));
      note = previous.moodNote;
      break;
    }
    target = stage.happiness!;
    note = stage.moodNote ?? note;
    previous = { ageYears: stage.ageYears, happiness: stage.happiness!, moodNote: note };
  }
  const recent = triangular(percentile(id, 0x381ecbd1, age, 1.2), -3, 3, 0);
  const value = limit(target + recent);
  const factors = { needs: target, safety: target, bonds: target, purpose: target, comfort: target };
  return { score: Math.round(value), value, factors, temperament: 0, recent, label: happinessLabel(value), summary: note };
}

/** 按全史同口径切片的经验分布估计名次；极端尾部单独平滑外推，不把指数当百分位。 */
export function happinessRank(value: number): number {
  const q = HAPPINESS_QUANTILES;
  const total = 10_000_000_000;
  if (value <= q[0]) return total;
  if (value >= 100) return 1;
  let lo = 0, hi = q.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1;
    if (q[mid] <= value) lo = mid; else hi = mid;
  }
  const step = 0.999 / (q.length - 1);
  if (value > q[q.length - 1]) {
    const tail = (100 - value) / (100 - q[q.length - 1]);
    return Math.max(1, Math.round(total * 0.001 * tail ** 6));
  }
  const fraction = (value - q[lo]) / Math.max(1e-9, q[hi] - q[lo]);
  return Math.max(1, Math.min(total, Math.round(total * (1 - step * (lo + fraction)))));
}
