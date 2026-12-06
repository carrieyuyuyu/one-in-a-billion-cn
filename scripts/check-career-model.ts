import assert from 'node:assert/strict';
import { ERAS } from '../src/data/eras';
import { REGIONS } from '../src/data/regions';
import { OCCUPATION_CATEGORY } from '../src/data/occupationCategories';
import { CAREER_MODEL_VERSION, careerAppearance, careerContext, careerSetting, chooseOccupation, getCareerProfile, occupationAllowed } from '../src/data/occupationModel';
import { buildCard, collectedCardMeta, loadCard, packCardSnapshot, validatedCardSnapshot, restoreCollectedCard } from '../src/engine/generator';
import { createInitialSave, loadSave, saveGame } from '../src/engine/storage';
import { eraIdRange, identityOf, snapshot } from '../src/engine/universe';
import { resolveRisoPlan } from '../src/components/risoRenderer';
import { classifyVocation } from '../src/components/vocation';
import type { PersonCard } from '../src/types/game';

const names = ERAS.flatMap(e => e.occupations);
assert.equal(OCCUPATION_CATEGORY.size, names.length);
for (const name of names) {
  assert(getCareerProfile(name), `未归类：${name}`);
  assert(careerSetting(name, 2026), `未分配工作空间：${name}`);
}
const learned = { family: 'educated' as const, education: 3 as const, apprenticeship: true, hasCapital: true, familyLabel: '读书人家', educationLabel: '经学深造' };
const poor = { ...learned, family: 'subsistence' as const, education: 0 as const, apprenticeship: false, hasCapital: false };
const person = { id: 123, gender: '男' as const, regionId: 'jiangnan' as const, birthYear: 1500 };
assert(!occupationAllowed('进京赶考举子', { ...person, gender: '女' }, 360, 1550, learned));
assert(!occupationAllowed('进京赶考举子', person, 360, 1550, poor));
assert(occupationAllowed('进京赶考举子', person, 360, 1550, { ...learned, family: 'subsistence' }));
assert(!occupationAllowed('海船领航人', { ...person, regionId: 'xibei' }, 360, 1200, learned));
assert(occupationAllowed('海船领航人', { ...person, regionId: 'lingnan' }, 360, 1200, learned));
assert(!occupationAllowed('云锦妆花织工', { ...person, regionId: 'xibei' }, 360, 1500, learned));
assert(occupationAllowed('云锦妆花织工', person, 360, 1500, learned));
assert(occupationAllowed('长安西市胡饼摊主', { ...person, regionId: 'guanzhong' }, 360, 750, learned), '安西不应误匹配长安西市');
assert(!occupationAllowed('社区咖啡店老板', person, 360, 2026, poor));
assert(occupationAllowed('社区咖啡店老板', person, 480, 2026, { ...poor, hasCapital: true }));
assert(!occupationAllowed('医院医生', person, 360, 2026, poor));
assert(occupationAllowed('医院医生', { ...person, gender: '女' }, 360, 2026, learned));
assert(occupationAllowed('织锦工', { ...person, gender: '女' }, 360, 100, poor));
assert(occupationAllowed('水稻育种员', { ...person, regionId: 'dongbei' }, 360, 1980, learned), '现代东北稻作不应被南方作物限制误排除');
assert(occupationAllowed('桑园照料者', { ...person, regionId: 'qilu' }, 360, -1000, learned), '北方蚕桑不应被一概禁止');
assert(!occupationAllowed('活字拣字工', person, 360, 1000, learned));

let admissible = 0;
for (const era of ERAS) {
  const years = [...new Set([era.yearMin, era.yearMax, Math.floor((era.yearMin + era.yearMax) / 2), -5000,-124,400,605,650,850,937,1040,1080,1100,1300,1450,1465,1550,1840,1880,1900,1930,1958,1965,1977,1980,1985,1990,2000,2008,2010,2015,2016,2018,2020].filter(y => y >= era.yearMin && y <= era.yearMax))];
  for (const name of era.occupations) {
    assert(years.some(year => REGIONS.some(region => occupationAllowed(name, { ...person, regionId: region.id }, 288, year, learned))), `无可用历史/地域窗口：${name}`);
    admissible++;
  }
}

const reference = loadCard('4388290000:360')!;
const examples: Array<[string, string, string]> = [
  ['人工智能训练师', 'office', 'book'], ['硕士研究生', 'scholar', 'book'],
  ['医院医生', 'doctor', 'medical_bag'], ['古籍修复师', 'craft', 'book'],
  ['调音师', 'artist', 'headphones'], ['牲口市经纪人', 'merchant', 'abacus'],
  ['待业寻职者', 'none', 'none'], ['居家照料者', 'none', 'none']
];
for (const [occupation, vocation, prop] of examples) {
  const card: PersonCard = { ...reference, occupation, occupationCategory: getCareerProfile(occupation)!.category, currentYear: 2026, eraId: 'contemporary', ageStage: 'adult', isFamous: false };
  assert.equal(classifyVocation(card), vocation);
  const appearance = careerAppearance(occupation, true);
  assert.equal(appearance?.prop ?? 'none', prop, `职业外观道具错配：${occupation}`);
  const plan = resolveRisoPlan(card);
  assert(plan.scene && plan.headgear && plan.garmentStyle, `Riso 画像方案缺失：${occupation}`);
}
for (const [occupation, setting] of [['待业寻职者','home'], ['居家照料者','home'], ['退休医院医生','home'], ['硕士研究生','study'], ['古籍修复师','workshop'], ['苏绣针工','workshop'], ['医院医生','clinic'], ['人工智能训练师','office'], ['调音师','studio'], ['外卖骑手','outdoor'], ['煤矿掘进工','mine']]) {
  const actualSetting = careerSetting(occupation, 2026);
  assert.equal(actualSetting, setting, `室内外场景错配：${occupation}`);
  const plan = resolveRisoPlan({ ...reference, occupation, occupationCategory: getCareerProfile(occupation)!.category, currentYear:2026, eraId:'contemporary', ageStage:'adult', isFamous:false });
  assert(plan.scene && plan.pal, `Riso 场景生成失败：${occupation}`);
}
assert.equal(careerAppearance('古籍修复师', true)!.scene, 'bench');
assert.equal(careerAppearance('苏绣针工', false)!.scene, 'loom');

let slices = 0, roleWishes = 0, eraPoolWishes = 0;
for (let index = 0; index < ERAS.length; index++) {
  const [lo, hi] = eraIdRange(index);
  for (let i = 0; i < 200; i++) {
    const id = lo + Math.floor((hi - lo) * (i + 0.5) / 200);
    const identity = identityOf(id);
    for (const request of [96, 168, 360, 780]) {
      const age = Math.min(request, identity.maxAge);
      const snap = snapshot(id, age);
      const card = buildCard(snap);
      slices++;
      if (age >= 216) {
        const job = snap.occupation.replace(/^退休/, '');
        const ctx = careerContext(identity, age, snap.year);
        if (getCareerProfile(job)!.mindFloor >= 40) assert(card.attributes.mind >= 38, `专业训练没有进入属性：${job}`);
        assert(occupationAllowed(job, identity, age, snap.year, ctx));
        assert.equal(card.occupationCategory, getCareerProfile(job)!.category);
        assert.equal(classifyVocation(card), getCareerProfile(job)!.vocation);
        const f = snap.happiness!.factors;
        if (!snap.occupation.startsWith('退休') && f.needs >= 30 && f.safety >= 30 && f.comfort >= 25 && f.bonds >= 35 && f.purpose >= 25) {
          if (getCareerProfile(job)!.wishes.includes(card.wish)) roleWishes++;
          else eraPoolWishes++;
        }
        const era = ERAS.slice().reverse().find(e => snap.year >= e.yearMin)!;
        assert.equal(chooseOccupation(era.occupations, identity, age, snap.year), chooseOccupation([...era.occupations].reverse(), identity, age, snap.year));
      }
    }
  }
}

// 模拟已有存档：重新算整卡，不能用老综合评级覆盖新属性；进度不变。
const memory = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string,v: string) => memory.set(k,v), removeItem: (k: string) => memory.delete(k) } });
const old = createInitialSave();
old.careerModelVersion = undefined;
old.keys = [reference.id]; old.everOwnedKeys = [...old.keys]; old.favorites = [...old.keys];
old.level = 20; old.xp = 3; old.draws = 789;
old.cardMeta[reference.id] = { packId: 'rare', drawnAt: 100, rating: { rarity: 'UR', score: 999, rankNumber: 1 } };
saveGame(old);
const migrated = loadSave();
assert.equal(migrated.careerModelVersion, CAREER_MODEL_VERSION);
assert(memory.has('huaxia_10b_universe_v5_before_career_v2'), '迁移应保留升级前备份');
assert.deepEqual(migrated.keys, old.keys); assert.deepEqual(migrated.favorites, old.favorites);
assert.equal(migrated.level, old.level); assert.equal(migrated.xp, old.xp); assert.equal(migrated.draws, old.draws);
const restored = restoreCollectedCard(reference.id, migrated.cardMeta[reference.id])!;
assert.equal(restored.occupation, reference.occupation); assert.equal(restored.score, reference.score);
assert.deepEqual(restored.attributes, reference.attributes);
assert.equal(restored.packId, 'rare');
const packed = packCardSnapshot(migrated.cardMeta[reference.id].snapshot!);
assert.deepEqual(validatedCardSnapshot(JSON.parse(JSON.stringify(packed)), reference.id), migrated.cardMeta[reference.id].snapshot);
assert(JSON.stringify(packed).length < JSON.stringify(migrated.cardMeta[reference.id].snapshot).length * 0.7, '职业快照应压缩重复文案');
assert.equal(validatedCardSnapshot(['cs2'], reference.id), undefined);
saveGame(migrated);
assert.deepEqual(loadSave().cardMeta, migrated.cardMeta, '重复加载不应再次迁移或改变卡片');
const frozen = collectedCardMeta(reference, {packId:'standard',drawnAt:123});
frozen.snapshot!.occupation = '未来清单已移除的职业';
assert.equal(restoreCollectedCard(reference.id, frozen)!.occupation, frozen.snapshot!.occupation, '卡片快照应优先于最新职业池');
assert(roleWishes > 400 && eraPoolWishes > 400, `职业心愿(${roleWishes})或时代梗心愿(${eraPoolWishes})覆盖偏低`);
console.log(`PASS: ${admissible} 项职业全部明确归类并有可用历史/地域窗口；${slices} 个人物切片通过历史、地域、入行及联动检查；${roleWishes} 条职业心愿，${eraPoolWishes} 条时代/地域梗心愿；插画道具、存档迁移与职业稳定性通过。`);
