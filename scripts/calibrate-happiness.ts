import { writeFileSync } from 'node:fs';
import { TOTAL, identityOf, snapshot } from '../src/engine/universe';
import { mulberry32 } from '../src/engine/rng';

const count = Number(process.argv[2] ?? 200000);
if (!Number.isSafeInteger(count) || count < 10000) throw new Error('至少采样 10000 个人生切片');
const rng = mulberry32(0x20261202);
const values: number[] = [];
const eras = new Map<string, number[]>();
for (let n = 0; n < count; n++) {
  const person = identityOf(1 + Math.floor(rng() * TOTAL));
  const age = Math.floor(rng() * (person.maxAge + 1));
  // 和线上相同的人口编号与可抽月龄口径；职业只作小修正，按实际快照取值。
  const s = snapshot(person.id, age);
  const value = s.happiness!.value;
  values.push(value);
  const group = eras.get(person.era.id) ?? [];
  group.push(value);
  eras.set(person.era.id, group);
}
values.sort((a, b) => a - b);
const quantiles = Array.from({ length: 1001 }, (_, i) =>
  Number(values[Math.min(count - 1, Math.floor(count * i / 1000 * 0.999))].toFixed(6)));
writeFileSync('src/engine/happinessCalibration.ts', `// scripts/calibrate-happiness.ts：固定种子采样 ${count} 个全史人口加权人生切片。\n// 第 i 个节点对应 i/1000 * 99.9% 分位；极端尾部另作平滑估算。\nexport const HAPPINESS_QUANTILES: number[] = ${JSON.stringify(quantiles)};\n`);
console.log(JSON.stringify({ samples: count, mean: values.reduce((a,b)=>a+b,0)/count,
  p10: values[Math.floor(count*.1)], median: values[Math.floor(count*.5)], p90: values[Math.floor(count*.9)],
  eras: Object.fromEntries([...eras].map(([era,v])=>[era,{samples:v.length,mean:v.reduce((a,b)=>a+b,0)/v.length,over80:v.filter(x=>x>=80).length/v.length}])) }, null, 2));
