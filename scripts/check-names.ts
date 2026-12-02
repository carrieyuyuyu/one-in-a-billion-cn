import assert from 'node:assert/strict';
import fs from 'node:fs';
import { birthCohort, generateNameRecord, NAME_MODEL_VERSION, rememberPersonName, rememberedPersonName, surnameChoices, validPersonName } from '../src/data/names';
import { randomFor } from '../src/engine/rng';
import { buildCard, collectedCardMeta, decodeCardCode, decodeSharedCard, encodeCardCode, loadCard, packCardSnapshot, restoreCollectedCard, validatedCardSnapshot } from '../src/engine/generator';
import { createInitialSave, loadSave, saveGame } from '../src/engine/storage';
import { ERAS } from '../src/data/eras';
import { REGIONS } from '../src/data/regions';
import { identityOf, legacyNameForPerson, snapshot } from '../src/engine/universe';
import type { EraId, PersonCard } from '../src/types/game';

const fixtures = JSON.parse(fs.readFileSync('scripts/fixtures/name-legacy.json','utf8'));
assert.equal(birthCohort('wudai', 920), 'wudai');
assert.equal(birthCohort('modern_early', 1950), '1950s');
assert.equal(birthCohort('modern_early', 1985), '1980s');
assert.equal(birthCohort('modern_early', 1999), '1990s');
assert.deepEqual(generateNameRecord('wudai', '男', randomFor(1, 456)), generateNameRecord('wudai', '男', randomFor(1, 456), undefined, 930));
for (const invalid of [null, {}, {name:'李明',kind:'formal',version:2}, {name:'<script>',kind:'formal',version:1}]) assert(!validPersonName(invalid));
let generated = 0;
const examples: Record<string,string[]> = {};
for (const era of ERAS) {
  const names = new Set<string>();
  const year = era.id === 'prehistoric' ? -500000 : Math.floor((era.yearMin + era.yearMax) / 2);
  for (let n = 0; n < 2000; n++) {
    const region = REGIONS[n % REGIONS.length].id;
    const gender = n % 2 ? '女' : '男';
    const context = { regionId:region, family:'subsistence' as const, personId:n+1 };
    const r = generateNameRecord(era.id, gender, randomFor(n+1,0x6e47a1c3), undefined, year, context);
    assert(validPersonName(r));
    assert.deepEqual(r, generateNameRecord(era.id, gender, randomFor(n+1,0x6e47a1c3), undefined, year, context));
    if (r.kind === 'formal') assert(!/子瞻|子美|东坡|二狗|招娣|狗蛋/.test(r.name));
    if (year < 1900) assert(!/梓涵|若汐|沐宸|梓轩|语汐|建国|国庆|跃进|卫东/.test(r.name));
    if (era.id === 'prehistoric') {
      assert.equal(r.kind, 'prehistoric');
      assert(!/元谋|周口店|三星堆|轩辕/.test(r.name));
      assert(!/陶|粟|稻|桑|玉/.test(r.name));
    }
    names.add(r.name); generated++;
  }
  assert(names.size > (era.id === 'prehistoric' ? 200 : 700), `${era.id}仍过于重复：${names.size}`);
  examples[era.id] = [...names].slice(0,6);
}
const cohorts: Array<[EraId,number]> = [['qin_han',100],['weijin',250],['wudai',930],['ming',1500],['republic',1930],['modern_early',1955],['modern_early',1966],['modern_early',1975],['modern_early',1985],['modern_early',1995],['contemporary',2005],['contemporary',2015],['contemporary',2023]];
const singleShare: Record<number,number> = {};
for (const [era,year] of cohorts) {
  const unique = new Set<string>(); let singles = 0;
  for(let i=0;i<5000;i++) {
    const name = generateNameRecord(era,'男',randomFor(i+1,0x1932),'王',year,{regionId:'jiangnan',family:'artisan',personId:i+1}).name;
    assert(name.startsWith('王'));
    if (name.length === 2) singles++;
    unique.add(name.slice(1)); generated++;
  }
  assert(unique.size >= 150, `${year}名字池仍太小：${unique.size}`);
  singleShare[year] = singles/5000;
}
assert(singleShare[100] > singleShare[2023] + .5);
assert(singleShare[1985] > singleShare[2015] + .25);
let southLin = 0, northLin = 0, familyDifferences = 0;
for(let i=0;i<15000;i++) {
  for(const region of ['lingnan','zhongyuan'] as const) {
    const name=generateNameRecord('contemporary','女',randomFor(i+1,0x541),undefined,2023,{regionId:region,family:'artisan',personId:i+1}).name;
    if(name.startsWith('林')) {if(region==='lingnan')southLin++;else northLin++;}
    generated++;
  }
  const common = generateNameRecord('ming','男',randomFor(i+1,0x82),'李',1500,{regionId:'jiangnan',family:'subsistence',personId:i+1});
  const educated = generateNameRecord('ming','男',randomFor(i+1,0x82),'李',1500,{regionId:'jiangnan',family:'educated',personId:i+1});
  if(common.name!==educated.name) familyDifferences++;
}
assert(southLin > northLin * 1.4);
assert(familyDifferences > 1500);
assert(surnameChoices('xia_shang_zhou',-1000,{regionId:'zhongyuan',family:'educated'}).every(([name]) => !['欧阳','诸葛','司马'].includes(name)));

// 原发布版本固定样本：名字变化不能改变出生、寿命、职业和数值。
for(const f of fixtures) {
  assert.equal(legacyNameForPerson(f.personId).name, f.name);
  const card = loadCard(f.key)!;
  if(f.body) {
    for(const [k,v] of Object.entries(f.body)) assert.deepEqual(card[k as keyof PersonCard],v,`${f.key}非姓名字段变化：${k}`);
  }
  assert.equal(decodeCardCode(f.code),f.key);
  assert.equal(decodeSharedCard(f.code)!.name,f.name);
  const code = encodeCardCode(card);
  assert(code.startsWith('N1-'));
  assert.equal(decodeCardCode(code),f.key);
  assert.equal(decodeSharedCard(code)!.name,card.name);
  assert(validatedCardSnapshot(f.packed, f.key), '旧cs2快照应兼容');
}

const memory = new Map<string,string>();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>memory.set(k,v),removeItem:(k:string)=>memory.delete(k)}});
const old = createInitialSave();
old.nameModelVersion = undefined; old.personNames = undefined;
old.keys = fixtures.map((f:any)=>f.key); old.everOwnedKeys = [...old.keys]; old.favorites = [old.keys[0]];
old.level = 20; old.xp = 7; old.draws = 1234;
const raw:any={...old,cardMeta:Object.fromEntries(fixtures.map((f:any)=>[f.key,{packId:'standard',drawnAt:100,snapshot:f.packed}]))};
memory.set('huaxia_10b_universe_v5',JSON.stringify(raw));
const migrated = loadSave();
assert.equal(migrated.nameModelVersion, NAME_MODEL_VERSION);
assert.deepEqual(migrated.keys,old.keys); assert.deepEqual(migrated.favorites,old.favorites);
assert.equal(migrated.draws,1234); assert.equal(migrated.level,20); assert.equal(migrated.xp,7);
for(const f of fixtures) {
  const card = restoreCollectedCard(f.key,migrated.cardMeta[f.key])!;
  assert.equal(card.name,f.name,'旧卡不应被新名字覆盖');
  assert.equal(migrated.personNames![String(f.personId)].name,f.name);
  const p=identityOf(f.personId);
  assert.equal(buildCard(snapshot(f.personId,Math.min(p.maxAge,24))).name,f.name,'同一人物不同月龄应同名');
  assert.equal(decodeSharedCard(encodeCardCode(card))!.name, f.name);
}
saveGame(migrated);
const again=loadSave();
assert.deepEqual(JSON.parse(JSON.stringify(again.cardMeta)),JSON.parse(JSON.stringify(migrated.cardMeta)));
assert.deepEqual(again.personNames,migrated.personNames);
const chosen = loadCard('9000000000:0')!;
const meta=collectedCardMeta(chosen,{packId:'standard',drawnAt:200});
assert.equal(validatedCardSnapshot(packCardSnapshot(meta.snapshot!),chosen.id)!.name,chosen.name);
assert.equal(rememberedPersonName(chosen.personId)!.name,chosen.name);
rememberPersonName(9999999999,{name:'李永宁',kind:'formal',version:1});
assert.equal(rememberPersonName(9999999999,{name:'张明',kind:'formal',version:1}).name,'李永宁');
console.log(JSON.stringify({generated,regionalLin:{lingnan:southLin,zhongyuan:northLin},familyDifferences,singleShare,examples},null,2));
console.log(`PASS: ${generated} 次姓名生成；${fixtures.length} 张旧版本卡片原名与数值回归；旧新分享码、人物跨年龄同名和cs2/cs3存档往返通过。`);
