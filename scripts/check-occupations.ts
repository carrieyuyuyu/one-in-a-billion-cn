// node scripts/run-ts.mjs scripts/check-occupations.ts
import assert from 'node:assert/strict';
import { ERAS } from '../src/data/eras';
import { EXTRA_OCCUPATIONS, canRetireOccupation, occupationFits } from '../src/data/occupations';
import { drawSnapshotOfTier, eraIdRange, identityOf, snapshot } from '../src/engine/universe';

const names = ERAS.flatMap((era) => era.occupations);
assert(names.length >= 1000, `职业池不足 1000 项：${names.length}`);
assert.equal(new Set(names).size, names.length, '存在重复职业名称');
assert(!names.some((name) => /女工|采茶女|男工|奶妈|男士|女士/.test(name)), '存在性别限定称谓');

for (const era of ERAS) {
  // 检查每项职业确有可用窗口，避免新增名称被年代条件永久挡住。
  const years = era.id === 'prehistoric'
    ? [era.yearMin, era.yearMax, -400000, -200000, -15000, -10000, -8000, -5000]
    : Array.from({ length: era.yearMax - era.yearMin + 1 }, (_, i) => era.yearMin + i);
  for (const name of era.occupations) {
    assert(years.some((year) => occupationFits(name, year, 24 * 12)), `${era.name}的${name}没有可用窗口`);
  }
  for (const year of [era.yearMin, Math.floor((era.yearMin + era.yearMax) / 2), era.yearMax]) {
    for (const age of [18, 24, 40, 60, 80]) {
      assert(era.occupations.some((name) => occupationFits(name, year, age * 12)), `${era.name}职业池为空`);
    }
  }
  for (const job of EXTRA_OCCUPATIONS[era.id]) {
    const year = job.minYear ?? era.yearMax;
    const age = (job.minAge ?? 24) * 12;
    if (job.minYear !== undefined) assert(!occupationFits(job.name, job.minYear - 1, age));
    if (job.maxYear !== undefined) assert(!occupationFits(job.name, job.maxYear + 1, age));
    if (job.minAge !== undefined) assert(!occupationFits(job.name, year, job.minAge * 12 - 1));
    if (job.maxAge !== undefined) assert(!occupationFits(job.name, year, (job.maxAge + 1) * 12));
    if (job.status) assert(!canRetireOccupation(job.name), `不应生成“退休${job.name}”`);
  }
}

assert(!occupationFits('高铁随车机械师', 2007, 30 * 12));
assert(occupationFits('高铁随车机械师', 2008, 30 * 12));
assert(!occupationFits('人工智能训练师', 2017, 30 * 12));
assert(occupationFits('人工智能训练师', 2018, 30 * 12));
assert(!occupationFits('大学生', 2000, 60 * 12));
assert(occupationFits('大学本科生', 2026, 20 * 12));
assert(!occupationFits('博士研究生', 2026, 20 * 12));
assert(occupationFits('待业寻职者', 2026, 30 * 12));
assert(!occupationFits('待业寻职者', 2026, 16 * 12));
assert(!occupationFits('黑陶制坯匠', -500000, 30 * 12));
assert(occupationFits('咖啡馆侍应生', 1930, 24 * 12), '现代咖啡店规则不应屏蔽民国咖啡馆');

let slices = 0;
let earlyPrehistoric = 0;
const earlyJobs = new Set<string>();
const observed = new Set<string>();
for (let eraIndex = 0; eraIndex < ERAS.length; eraIndex++) {
  const era = ERAS[eraIndex];
  const [lo, hi] = eraIdRange(eraIndex);
  const adults = new Set<string>();
  for (let i = 0; i < 500; i++) {
    const id = lo + Math.floor((hi - lo) * (i + 0.5) / 500);
    const identity = identityOf(id);
    for (const requestedAge of [36, 96, 168, 360, 780]) {
      const age = Math.min(requestedAge, identity.maxAge);
      const snap = snapshot(id, age);
      slices++;
      assert.equal(snap.occupation, snapshot(id, age).occupation, '同一人物月龄的职业不确定');
      assert.notEqual(snap.occupation, '暂无固定营生', '正常抽取不应进入空池兜底');
      if (age >= 216) {
        const name = snap.occupation.replace(/^退休/, '');
        const workEra = ERAS.slice().reverse().find((item) => snap.year >= item.yearMin)!;
        assert(workEra.occupations.includes(name), `${name}未接入实际职业池`);
        assert(occupationFits(name, snap.year, age), `${name}不符合角色年代/年龄`);
        if (snap.occupation.startsWith('退休')) assert(canRetireOccupation(name));
        adults.add(name);
        observed.add(name);
        if (snap.year < -200000) {
          earlyPrehistoric++;
          earlyJobs.add(name);
        }
      }
      if (snap.year >= 1912 && age >= 24 && age < 72) assert(!/小学|高中|中学生/.test(snap.occupation));
      if (snap.year >= 1912 && age >= 72 && age < 156) assert(!/幼儿园/.test(snap.occupation));
      if (snap.year >= 1912 && age >= 156 && age < 192) assert(!/高中|职校/.test(snap.occupation));
    }
  }
  assert(adults.size >= 20, `${era.name}实际职业仍过于集中：${adults.size}`);
  console.log(`${era.name}: ${era.occupations.length} 项，实际抽样观察到 ${adults.size} 种`);
}
assert(earlyPrehistoric > 0);
assert(earlyJobs.size > 4, '远古早期仍被限制在四种固定职业');

// 职业画像会影响属性，确认扩充后仍能按要求抽到各稀有度。
for (let tier = 0; tier < 5; tier++) {
  for (let i = 0; i < 12; i++) assert.equal(drawSnapshotOfTier(tier, new Set()).tier, tier);
}
console.log(`PASS: ${names.length} 个唯一名称；${slices} 个人物切片；观察到 ${observed.size} 种职业，远古早期 ${earlyJobs.size} 种；各稀有度抽取通过。`);
