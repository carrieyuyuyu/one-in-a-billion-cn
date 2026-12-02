// 用 vite 自带的 esbuild 打包校准脚本并运行，然后写回 src/engine/calibration.ts
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = join(mkdtempSync(join(tmpdir(), 'calib-')), 'calibrate.mjs');
await build({ entryPoints: ['scripts/calibrate.ts'], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning' });
const n = process.argv[2] ?? '200000';
const result = JSON.parse(execFileSync('node', [out, n], { encoding: 'utf8', maxBuffer: 1 << 26 }));
console.log(`samples=${result.samples} ms/snapshot=${result.msPerSnapshot.toFixed(4)} A=${result.A}`);
if (process.argv[3] !== '--dry') {
  writeFileSync('src/engine/calibration.ts', `// 由 scripts/run-calibrate.mjs 采样 ${result.samples} 张普通卡生成，请勿手改。
// SCORE_A：普通人群卡片几何平均名次 X 的 1% 分位（X ≤ SCORE_A 即进入 R）。
// N_SCORE_X[s-1]：有 s% 的普通抽卡 X 大于该值，用于计算 N 档 0-98 分。
export const SCORE_A = ${Math.round(result.A)};
export const N_SCORE_X: number[] = ${JSON.stringify(result.table)};
`);
  console.log('wrote src/engine/calibration.ts');
}
