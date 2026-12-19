// 抽样检查：各档位抽卡耗时、结果档位是否正确、属性/分数范围
import { FAMOUS_PEOPLE } from '../src/data/famousAll';
import { drawCard, getRarityOdds, levelWeights, loadCard } from '../src/engine/generator';
import { drawSnapshotOfTier, famousStageList, registerFamousPeople } from '../src/engine/universe';

registerFamousPeople(FAMOUS_PEOPLE);

const owned = new Set<string>();
for (const tier of [0, 1, 2, 3, 4]) {
  const t0 = performance.now();
  const n = tier >= 3 ? 40 : 200;
  let ok = 0, famous = 0;
  for (let i = 0; i < n; i++) {
    const s = drawSnapshotOfTier(tier, owned);
    if (s.tier === tier) ok++;
    if (s.identity.famous) famous++;
  }
  console.log(`tier ${tier}: ${(performance.now() - t0) / n} ms/draw, correct ${ok}/${n}, famous ${famous}`);
}
for (const tier of [1, 2, 3]) {
  const t0 = performance.now(); let ok = 0;
  for (let i = 0; i < 40; i++) if (drawSnapshotOfTier(tier, owned, { eras: ['prehistoric', 'xia_shang_zhou'] }).tier === tier) ok++;
  console.log(`prehistoric tier ${tier}: ${(performance.now() - t0) / 40} ms/draw ok ${ok}/40`);
}
console.log('lv1', getRarityOdds(1), 'lv50', getRarityOdds(50), 'lv100', getRarityOdds(100), 'lv200', getRarityOdds(200));
console.log('famous', getRarityOdds(1, 'famous'), 'gold', getRarityOdds(1, 'gold'));
console.log('stages', famousStageList().length, levelWeights(1).length);
const counts: Record<string, number> = {};
const t0 = performance.now();
for (let i = 0; i < 2000; i++) { const c = drawCard('standard', 60, owned); counts[c.rarity] = (counts[c.rarity] ?? 0) + 1; }
console.log('2000 standard lv60 draws', counts, (performance.now() - t0) / 2000, 'ms/draw');
for (const p of ['rare', 'famous', 'gold', 'prehistoric'] as const) {
  const c = drawCard(p, 1, owned);
  console.log(p, c.rarity, c.score, c.name, c.yearText, c.eraLabel, c.occupation, c.ageText, '/', c.totalLifeText, JSON.stringify(c.attributes), c.talents.map(t => t.name + t.rarity).join(','), c.wish);
}
for (let i = 0; i < 6; i++) {
  const c = drawCard('standard', 1, owned);
  const back = loadCard(c.id)!;

  console.log(c.rarity, c.score, c.name, c.gender, c.yearText, c.birthMonth + '月', c.birthplace, c.eraLabel, c.occupation, c.ageText, '剩', c.remainingText, '寿', c.totalLifeText, c.lifeRarity, JSON.stringify(c.attributes), c.talents.map(t => t.name + t.rarity).join(','), '|', c.eraNote, back.score === c.score);
}
