/**
 * 校准卡片分：采样普通人（不含天才块与名人）的随机月龄切片，求卡片几何平均名次 X 的分布。
 * 运行：node scripts/run-calibrate.mjs  → 改写 src/engine/calibration.ts
 */
import { giftTierOf, identityOf, snapshot, TOTAL } from '../src/engine/universe';
import { mulberry32 } from '../src/engine/rng';

const N = Number(process.argv[2] ?? 200000);
const xs: number[] = [];
const t0 = Date.now();
const rng = mulberry32(0x20261203);
for (let n = 0; n < N; n++) {
  const id = 1 + Math.floor(rng() * TOTAL);
  if (giftTierOf(id)) continue;
  const age = Math.floor(rng() * (identityOf(id).maxAge + 1));
  xs.push(snapshot(id, age).x);
}
const ms = Date.now() - t0;
xs.sort((a, b) => a - b);
const q = (p: number) => xs[Math.min(xs.length - 1, Math.floor(p * xs.length))];
const A = q(0.01);
// N_SCORE_X[s-1]：有 s% 的抽卡 X 大于它
const table = Array.from({ length: 99 }, (_, k) => Math.round(q(1 - (k + 1) / 100)));
console.log(JSON.stringify({ samples: xs.length, msPerSnapshot: ms / N, A, table }));
