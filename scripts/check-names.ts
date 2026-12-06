import assert from 'node:assert/strict';
import fs from 'node:fs';
import { birthCohort, generateNameRecord, generateNameRecordV1, NAME_MODEL_VERSION, rememberPersonName, rememberedPersonName, surnameChoices, validPersonName } from '../src/data/names';
import { randomFor } from '../src/engine/rng';
import { buildCard, collectedCardMeta, loadCard, packCardSnapshot, restoreCollectedCard, validatedCardSnapshot } from '../src/engine/generator';
import { createInitialSave, loadSave, saveGame } from '../src/engine/storage';
import { kvSet } from '../src/engine/kv';
import { ERAS } from '../src/data/eras';
import { REGIONS } from '../src/data/regions';
import { identityOf, legacyNameForPerson, snapshot, v1NameForPerson } from '../src/engine/universe';
import type { EraId, PersonCard } from '../src/types/game';

const fixtures = JSON.parse(fs.readFileSync('scripts/fixtures/name-legacy.json', 'utf8'));
assert.equal(NAME_MODEL_VERSION, 2);
assert.equal(birthCohort('wudai', 920), 'wudai');
assert.equal(birthCohort('modern_early', 1950), '1950s');
assert.equal(birthCohort('modern_early', 1985), '1980s');
assert.equal(birthCohort('modern_early', 1999), '1990s');
assert.deepEqual(generateNameRecord('wudai', '男', randomFor(1, 456)), generateNameRecord('wudai', '男', randomFor(1, 456), undefined, 930));

for (const invalid of [null, {}, { name: '李明', kind: 'formal', version: 3 }, { name: '<script>', kind: 'formal', version: 2 }]) {
  assert(!validPersonName(invalid));
}
assert(validPersonName({ name: '李明', kind: 'formal', version: 2 }));
assert(validPersonName({ name: '李明', kind: 'formal', version: 1 }));
assert(validPersonName({ name: '李明', kind: 'formal', version: 0 }));

let generated = 0;
const examples: Record<string, { plainM: string[]; culturedM: string[]; plainF: string[]; culturedF: string[] }> = {};

for (const era of ERAS) {
  const names = new Set<string>();
  const year = era.id === 'prehistoric' ? -500000 : Math.floor((era.yearMin + era.yearMax) / 2);
  for (let n = 0; n < 2000; n++) {
    const region = REGIONS[n % REGIONS.length].id;
    const gender = n % 2 ? '女' : '男';
    const family = n % 5 === 0 ? 'educated' : 'subsistence';
    const context = { regionId: region, family: family as 'educated' | 'subsistence', personId: n + 1 };
    const r = generateNameRecord(era.id, gender, randomFor(n + 1, 0x6e47a1c3), undefined, year, context);
    assert(validPersonName(r));
    assert.equal(r.version, 2);
    assert.deepEqual(r, generateNameRecord(era.id, gender, randomFor(n + 1, 0x6e47a1c3), undefined, year, context));
    if (r.kind === 'formal') assert(!/子瞻|子美|东坡|二狗|招娣|狗蛋|羲之|献之|冲之/.test(r.name), `禁词泄漏：${r.name}`);
    if (year < 1900) assert(!/梓涵|若汐|沐宸|梓轩|语汐|建国|国庆|跃进|卫东/.test(r.name), `现代名穿越：${r.name}`);
    if (era.id === 'prehistoric') {
      assert.equal(r.kind, 'prehistoric');
      assert(!/元谋|周口店|三星堆|轩辕/.test(r.name));
      assert(!/陶|粟|稻|桑|玉/.test(r.name));
    }
    names.add(r.name);
    generated++;
  }
  assert(names.size > (era.id === 'prehistoric' ? 200 : 750), `${era.id}仍过于重复：${names.size}`);

  // 收集各朝代 × 阶层 × 性别抽样
  const sample = (gender: '男' | '女', family: 'subsistence' | 'educated') =>
    Array.from({ length: 6 }, (_, i) =>
      generateNameRecord(era.id, gender, randomFor(i + 101, 0x9e3779b9), undefined, year, {
        regionId: REGIONS[i % REGIONS.length].id,
        family,
        personId: i + 101
      }).name
    );
  examples[era.id] = {
    plainM: sample('男', 'subsistence'),
    culturedM: sample('男', 'educated'),
    plainF: sample('女', 'subsistence'),
    culturedF: sample('女', 'educated')
  };
}

// 检验各朝代名字池多样性和单名趋势
const cohorts: Array<[EraId, number]> = [
  ['qin_han', 100], ['weijin', 380], ['sui_tang', 750], ['wudai', 930], ['song_yuan', 1150],
  ['ming', 1500], ['qing', 1750], ['republic', 1930], ['modern_early', 1955], ['modern_early', 1966],
  ['modern_early', 1975], ['modern_early', 1985], ['modern_early', 1995], ['contemporary', 2005],
  ['contemporary', 2015], ['contemporary', 2023]
];
const singleShare: Record<number, number> = {};
const eraGivenSets: Record<string, Set<string>> = {};

for (const [era, year] of cohorts) {
  const unique = new Set<string>();
  let singles = 0;
  for (let i = 0; i < 5000; i++) {
    const family = i % 3 === 0 ? 'educated' : 'subsistence';
    const name = generateNameRecord(era, '男', randomFor(i + 1, 0x1932), '王', year, {
      regionId: 'jiangnan',
      family,
      personId: i + 1
    }).name;
    assert(name.startsWith('王'));
    if (name.length === 2) singles++;
    unique.add(name.slice(1));
    generated++;
  }
  assert(unique.size >= 160, `${year}名字池仍太小：${unique.size}`);
  singleShare[year] = singles / 5000;
  eraGivenSets[`${era}_${year}`] = unique;
}

assert(singleShare[100] > singleShare[2023] + .5, '秦汉单名比例应显著高于当代');
assert(singleShare[100] > singleShare[1750] + .5, '秦汉单名比例应显著高于清代');
assert(singleShare[1985] > singleShare[2015] + .25, '80年代单名比例应显著高于10后');

// 检验跨朝代差异度：相邻/不同古代朝代的双字名不应高度重合
function doubleGivenSet(era: EraId, year: number): Set<string> {
  const s = new Set<string>();
  for (const g of eraGivenSets[`${era}_${year}`]) if (g.length === 2) s.add(g);
  return s;
}
function overlapRatio(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / Math.max(1, Math.min(a.size, b.size));
}
const hanDouble = doubleGivenSet('qin_han', 100);
const weijinDouble = doubleGivenSet('weijin', 380);
const tangDouble = doubleGivenSet('sui_tang', 750);
const songDouble = doubleGivenSet('song_yuan', 1150);
const mingDouble = doubleGivenSet('ming', 1500);

assert(overlapRatio(hanDouble, songDouble) < 0.25, `秦汉与宋元双字名重叠过高：${overlapRatio(hanDouble, songDouble)}`);
assert(overlapRatio(weijinDouble, mingDouble) < 0.25, `魏晋与明代双字名重叠过高：${overlapRatio(weijinDouble, mingDouble)}`);
assert(overlapRatio(tangDouble, mingDouble) < 0.25, `唐代与明代双字名重叠过高：${overlapRatio(tangDouble, mingDouble)}`);

// 检验明清女性不会再出现男性宗族字辈（如 宗/承/绍/继/世/维）
for (let i = 0; i < 3000; i++) {
  const fName = generateNameRecord('ming', '女', randomFor(i + 1, 0x3344), '李', 1500, {
    regionId: 'jiangnan',
    family: i % 2 ? 'educated' : 'subsistence',
    personId: i + 1
  }).name;
  assert(!/^李[宗承绍继世维廷国]/.test(fName), `明清女性不应使用男性宗族字辈：${fName}`);
}

let southLin = 0, northLin = 0, familyDifferences = 0;
for (let i = 0; i < 15000; i++) {
  for (const region of ['lingnan', 'zhongyuan'] as const) {
    const name = generateNameRecord('contemporary', '女', randomFor(i + 1, 0x541), undefined, 2023, { regionId: region, family: 'artisan', personId: i + 1 }).name;
    if (name.startsWith('林')) {
      if (region === 'lingnan') southLin++;
      else northLin++;
    }
    generated++;
  }
  const common = generateNameRecord('ming', '男', randomFor(i + 1, 0x82), '李', 1500, { regionId: 'jiangnan', family: 'subsistence', personId: i + 1 });
  const educated = generateNameRecord('ming', '男', randomFor(i + 1, 0x82), '李', 1500, { regionId: 'jiangnan', family: 'educated', personId: i + 1 });
  if (common.name !== educated.name) familyDifferences++;
}
assert(southLin > northLin * 1.4);
assert(familyDifferences > 5000, `阶层分化不够明显：${familyDifferences}`);
assert(surnameChoices('xia_shang_zhou', -1000, { regionId: 'zhongyuan', family: 'educated' }).every(([name]) => !['欧阳', '诸葛', '司马'].includes(name)));

// 复姓时空、地域与比例校验
const hanSurnames = new Set(surnameChoices('qin_han', 100, { regionId: 'yanzhao', family: 'educated' }).map(([s]) => s));
for (const later of ['拓跋', '慕容', '宇文', '独孤', '长孙', '尉迟', '耶律', '完颜', '富察', '那拉', '佟佳']) {
  assert(!hanSurnames.has(later), `秦汉不应出现后世复姓：${later}`);
}
const northWeiSurnames = new Set(surnameChoices('weijin', 480, { regionId: 'yanzhao', family: 'educated' }).map(([s]) => s));
for (const expected of ['拓跋', '慕容', '宇文', '独孤', '长孙', '尉迟']) {
  assert(northWeiSurnames.has(expected), `北朝燕赵应包含鲜卑/北方复姓：${expected}`);
}
const southWeiSurnames = new Set(surnameChoices('weijin', 480, { regionId: 'lingnan', family: 'subsistence' }).map(([s]) => s));
assert(!southWeiSurnames.has('拓跋'), '岭南不应出现严格北方复姓拓跋');

const liaoJinNorth = new Set(surnameChoices('song_yuan', 1150, { regionId: 'dongbei', family: 'educated' }).map(([s]) => s));
assert(liaoJinNorth.has('耶律') && liaoJinNorth.has('完颜'), '辽金东北应出现耶律、完颜');
assert(!new Set(surnameChoices('song_yuan', 1150, { regionId: 'lingnan', family: 'educated' }).map(([s]) => s)).has('耶律'), '岭南不应出现耶律');

const qingNorth = new Set(surnameChoices('qing', 1750, { regionId: 'dongbei', family: 'privileged' }).map(([s]) => s));
assert(qingNorth.has('富察') && qingNorth.has('那拉') && qingNorth.has('佟佳'), '清代东北应出现八旗复姓');
const modernSurnames = new Set(surnameChoices('contemporary', 2015, { regionId: 'dongbei', family: 'artisan' }).map(([s]) => s));
assert(!modernSurnames.has('富察') && !modernSurnames.has('耶律') && !modernSurnames.has('拓跋'), '当代不应出现已改姓消失的古复姓');

// 统计不同时期/地区的复姓总体占比（合理克制，不泛滥）
function compoundRate(eraId: EraId, year: number, regionId: typeof REGIONS[number]['id'], family: 'subsistence' | 'educated' = 'subsistence'): number {
  const choices = surnameChoices(eraId, year, { regionId, family });
  const total = choices.reduce((s, [, w]) => s + w, 0);
  const comp = choices.filter(([n]) => n.length === 2).reduce((s, [, w]) => s + w, 0);
  return comp / total;
}
const compoundStats = {
  han_zhongyuan: Number((compoundRate('qin_han', 100, 'zhongyuan') * 100).toFixed(2)),
  weijin_yanzhao_noble: Number((compoundRate('weijin', 480, 'yanzhao', 'educated') * 100).toFixed(2)),
  tang_guanzhong_noble: Number((compoundRate('sui_tang', 720, 'guanzhong', 'educated') * 100).toFixed(2)),
  song_dongbei: Number((compoundRate('song_yuan', 1150, 'dongbei') * 100).toFixed(2)),
  qing_dongbei_noble: Number((compoundRate('qing', 1750, 'dongbei', 'educated') * 100).toFixed(2)),
  modern_zhongyuan: Number((compoundRate('contemporary', 2015, 'zhongyuan') * 100).toFixed(2)),
  modern_lingnan: Number((compoundRate('contemporary', 2015, 'lingnan') * 100).toFixed(2))
};
assert(compoundStats.weijin_yanzhao_noble > compoundStats.modern_zhongyuan * 2, '北朝燕赵士族复姓占比应显著高于当代中原');
assert(compoundStats.modern_zhongyuan < 1.5 && compoundStats.modern_lingnan < 2.0, `当代复姓比例过高：${JSON.stringify(compoundStats)}`);
assert(compoundStats.weijin_yanzhao_noble < 8.0, `北朝复姓比例过高：${compoundStats.weijin_yanzhao_noble}`);

// 验证 v1 回退稳定可用
const v1Sample = generateNameRecordV1('ming', '男', randomFor(1, 0x6e47a1c3), '李', 1500, { regionId: 'jiangnan', family: 'subsistence', personId: 1 });
assert.equal(v1Sample.version, 1);

// 原发布版本固定样本：名字变化不能改变出生、寿命、职业和数值。
for (const f of fixtures) {
  assert.equal(legacyNameForPerson(f.personId).name, f.name);
  const card = loadCard(f.key)!;
  if (f.body) {
    for (const [k, v] of Object.entries(f.body)) assert.deepEqual(card[k as keyof PersonCard], v, `${f.key}非姓名字段变化：${k}`);
  }
  assert(validatedCardSnapshot(f.packed, f.key), '旧cs2快照应兼容');
}

const memory = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => memory.set(k, v),
    removeItem: (k: string) => memory.delete(k)
  }
});

// 1) v0 旧存档迁移测试
const old = createInitialSave();
old.nameModelVersion = undefined;
old.personNames = undefined;
old.keys = fixtures.map((f: any) => f.key);
old.everOwnedKeys = [...old.keys];
old.favorites = [old.keys[0]];
old.level = 20;
old.xp = 7;
old.draws = 1234;
const raw: any = { ...old, cardMeta: Object.fromEntries(fixtures.map((f: any) => [f.key, { packId: 'standard', drawnAt: 100, snapshot: f.packed }])) };
kvSet('huaxia_10b_universe_v5', JSON.stringify(raw));
const migrated = loadSave();
assert.equal(migrated.nameModelVersion, NAME_MODEL_VERSION);
assert.deepEqual(migrated.keys, old.keys);
assert.deepEqual(migrated.favorites, old.favorites);
assert.equal(migrated.draws, 1234);
for (const f of fixtures) {
  const card = restoreCollectedCard(f.key, migrated.cardMeta[f.key])!;
  assert.equal(card.name, f.name, '旧卡不应被新名字覆盖');
  assert.equal(migrated.personNames![String(f.personId)].name, f.name);
  const p = identityOf(f.personId);
  assert.equal(buildCard(snapshot(f.personId, Math.min(p.maxAge, 24))).name, f.name, '同一人物不同月龄应同名');
}
saveGame(migrated);
const again = loadSave();
assert.deepEqual(JSON.parse(JSON.stringify(again.cardMeta)), JSON.parse(JSON.stringify(migrated.cardMeta)));
assert.deepEqual(again.personNames, migrated.personNames);

// 2) v1 旧存档（缺少快照时）应能通过 v1NameForPerson 恢复 v1 原名
const v1TestId = 5000001234;
const expectedV1 = v1NameForPerson(v1TestId);
const v1Save: any = createInitialSave();
v1Save.nameModelVersion = 1;
v1Save.personNames = {};
v1Save.keys = [`${v1TestId}:240`];
v1Save.everOwnedKeys = [`${v1TestId}:240`];
v1Save.cardMeta = { [`${v1TestId}:240`]: { packId: 'standard', drawnAt: 200 } };
kvSet('huaxia_10b_universe_v5', JSON.stringify(v1Save));
const migratedV1 = loadSave();
assert.equal(migratedV1.personNames![String(v1TestId)].name, expectedV1.name);
assert.equal(migratedV1.personNames![String(v1TestId)].version, 1);

const chosen = loadCard('9000000000:0')!;
const meta = collectedCardMeta(chosen, { packId: 'standard', drawnAt: 200 });
assert.equal(validatedCardSnapshot(packCardSnapshot(meta.snapshot!), chosen.id)!.name, chosen.name);
assert.equal(rememberedPersonName(chosen.personId)!.name, chosen.name);
rememberPersonName(9999999999, { name: '李永宁', kind: 'formal', version: 2 });
assert.equal(rememberPersonName(9999999999, { name: '张明', kind: 'formal', version: 2 }).name, '李永宁');

console.log(JSON.stringify({
  generated,
  regionalLin: { lingnan: southLin, zhongyuan: northLin },
  familyDifferences,
  compoundStats,
  singleShare,
  overlaps: {
    han_vs_song: Number(overlapRatio(hanDouble, songDouble).toFixed(3)),
    weijin_vs_ming: Number(overlapRatio(weijinDouble, mingDouble).toFixed(3)),
    tang_vs_ming: Number(overlapRatio(tangDouble, mingDouble).toFixed(3))
  },
  examples
}, null, 2));
console.log(`PASS: ${generated} 次姓名生成；${fixtures.length} 张旧版本卡片原名与数值回归；v0/v1 存档迁移、跨朝代差异度、女性字辈隔离与 cs2/cs3 往返通过。`);
