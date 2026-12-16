import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { build } from 'esbuild';

const kvCode = (await build({
  entryPoints: ['src/engine/kv.ts'],
  bundle: true,
  write: false,
  format: 'cjs'
})).outputFiles[0].text;

const harnessCode = (await build({
  stdin: {
    contents: `
      export * from './src/engine/kv';
      export * from './src/engine/storage';
      export * from './src/engine/generator';
      export * from './src/engine/cardIndex';
      export * from './src/data/trophies';
    `,
    resolveDir: process.cwd(),
    loader: 'ts'
  },
  bundle: true,
  write: false,
  format: 'cjs'
})).outputFiles[0].text;

function createMockIndexedDB(stores = { kv: new Map(), cards: new Map() }, opts = {}) {
  let failWrites = opts.failWrites ?? 0;
  const stats = { cardPuts: 0, cardDeletes: 0, kvPuts: 0, kvDeletes: 0, writeTxCount: 0 };
  const api = {
    stats,
    open(name, version) {
      const req = {};
      queueMicrotask(() => {
        if (opts.openError) {
          req.error = opts.openError;
          req.onerror?.();
          return;
        }
        if (opts.hangOpen) return;
        const created = new Set(Object.keys(stores));
        const db = {
          name,
          version,
          objectStoreNames: { contains: (s) => created.has(s) },
          createObjectStore(s) {
            created.add(s);
            if (!stores[s]) stores[s] = new Map();
          },
          close() {},
          transaction(storeNames, mode) {
            const names = Array.isArray(storeNames) ? storeNames : [storeNames];
            const tx = { error: null };
            const ops = [];
            const makeStore = (storeName) => {
              const map = stores[storeName] ?? (stores[storeName] = new Map());
              const s = {
                get(key) {
                  const r = {};
                  ops.push(() => {
                    r.result = map.has(key) ? map.get(key) : undefined;
                    r.onsuccess?.();
                  });
                  return r;
                },
                put(val, key) {
                  ops.push(() => {
                    map.set(key, val);
                    if (storeName === 'cards') stats.cardPuts++;
                    if (storeName === 'kv') stats.kvPuts++;
                  });
                  return {};
                },
                delete(key) {
                  ops.push(() => {
                    map.delete(key);
                    if (storeName === 'cards') stats.cardDeletes++;
                    if (storeName === 'kv') stats.kvDeletes++;
                  });
                  return {};
                }
              };
              if (!opts.noGetAll) {
                s.getAllKeys = () => {
                  const r = {};
                  ops.push(() => {
                    r.result = [...map.keys()];
                    r.onsuccess?.();
                  });
                  return r;
                };
                s.getAll = () => {
                  const r = {};
                  ops.push(() => {
                    r.result = [...map.values()];
                    r.onsuccess?.();
                  });
                  return r;
                };
              } else {
                s.openCursor = () => {
                  const r = {};
                  ops.push(() => {
                    const entries = [...map.entries()];
                    let idx = 0;
                    const step = () => {
                      if (idx >= entries.length) {
                        r.result = null;
                        r.onsuccess?.();
                        return;
                      }
                      const [key, value] = entries[idx++];
                      r.result = { key, value, continue: step };
                      r.onsuccess?.();
                    };
                    step();
                  });
                  return r;
                };
              }
              return s;
            };
            tx.objectStore = (s) => {
              if (!names.includes(s)) throw new Error(`Store ${s} not in transaction`);
              return makeStore(s);
            };
            queueMicrotask(() => {
              if (mode === 'readwrite' && failWrites > 0) {
                failWrites--;
                tx.error = new Error('Simulated IDB write failure');
                tx.onerror?.();
                return;
              }
              if (mode === 'readwrite') stats.writeTxCount++;
              for (const fn of ops) fn();
              tx.oncomplete?.();
            });
            return tx;
          }
        };
        req.result = db;
        req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    }
  };
  return api;
}

function createMockLocalStorage(backing = new Map(), quotaChars = 2_621_440) {
  return {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem(k, v) {
      const total = [...backing.entries()]
        .filter(([key]) => key !== k)
        .reduce((sum, [, val]) => sum + val.length, 0) + v.length;
      if (total > quotaChars) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      backing.set(k, v);
    },
    removeItem: (k) => { backing.delete(k); }
  };
}

function loadKv({ idb, lsBacking = new Map(), lsQuota = 2_621_440, timers = {} } = {}) {
  const localStorage = createMockLocalStorage(lsBacking, lsQuota);
  const context = vm.createContext({
    module: { exports: {} },
    exports: {},
    indexedDB: idb,
    localStorage,
    setTimeout: (fn, ms) => setTimeout(fn, ms === 6000 ? 25 : ms),
    clearTimeout,
    ...timers
  });
  vm.runInContext(kvCode, context);
  return { kv: context.module.exports, lsBacking };
}

function loadHarness({ idb, lsBacking = new Map(), lsQuota = 2_621_440 } = {}) {
  const ctx = vm.createContext({
    module: { exports: {} },
    exports: {},
    indexedDB: idb,
    localStorage: createMockLocalStorage(lsBacking, lsQuota),
    setTimeout: (fn, ms) => setTimeout(fn, ms === 6000 ? 25 : ms),
    clearTimeout,
    window: {},
    console
  });
  vm.runInContext(harnessCode, ctx);
  return ctx.module.exports;
}

test('web kv migrates large localStorage save into IndexedDB while preserving localStorage backup', async () => {
  const stores = { kv: new Map(), cards: new Map() };
  const largeSave = '中'.repeat(2_500_000);
  const lsBacking = new Map([
    ['huaxia_10b_universe_v5', largeSave],
    ['huaxia_10b_theme', 'dark']
  ]);
  const { kv } = loadKv({ idb: createMockIndexedDB(stores), lsBacking });

  await kv.hydrateKv(['huaxia_10b_universe_v5', 'huaxia_10b_theme']);
  assert.equal(kv.kvPersistent(), true);
  assert.equal(kv.kvCardStoreReady(), true);
  assert.equal(kv.kvGet('huaxia_10b_universe_v5'), largeSave);
  assert.equal(kv.kvGet('huaxia_10b_theme'), 'dark');
  assert.equal(stores.kv.get('huaxia_10b_universe_v5'), largeSave);
  assert.equal(lsBacking.get('huaxia_10b_universe_v5'), largeSave, 'Original localStorage save is kept intact as fallback backup');

  // Write a save far larger than 5 MiB into IndexedDB
  const hugeSave = '华'.repeat(4_000_000);
  kv.kvSet('huaxia_10b_universe_v5', hugeSave);
  await kv.kvFlush();
  assert.equal(stores.kv.get('huaxia_10b_universe_v5'), hugeSave);

  // Reopen fresh session (including cursor fallback path)
  const reopened = loadKv({ idb: createMockIndexedDB(stores, { noGetAll: true }), lsBacking });
  await reopened.kv.hydrateKv(['huaxia_10b_universe_v5', 'huaxia_10b_theme']);
  assert.equal(reopened.kv.kvGet('huaxia_10b_universe_v5'), hugeSave);
  assert.equal(reopened.kv.kvGet('huaxia_10b_theme'), 'dark');
});

test('web kv falls back to localStorage when IndexedDB is unavailable or fails to open', async () => {
  for (const idb of [undefined, createMockIndexedDB({ kv: new Map() }, { openError: new Error('blocked') }), createMockIndexedDB({ kv: new Map() }, { hangOpen: true })]) {
    const lsBacking = new Map([['save', 'from-ls']]);
    const { kv } = loadKv({ idb, lsBacking });
    await kv.hydrateKv(['save']);
    assert.equal(kv.kvPersistent(), true);
    assert.equal(kv.kvCardStoreReady(), false);
    assert.equal(kv.kvGet('save'), 'from-ls');
    kv.kvSet('save', 'updated-ls');
    assert.equal(lsBacking.get('save'), 'updated-ls');
  }
});

test('web kv retries transient IndexedDB write failures and commits latest kv + card state atomically', async () => {
  const stores = { kv: new Map(), cards: new Map() };
  let scheduledRetry = null;
  const timers = {
    setTimeout(fn, ms) {
      if (ms === 6000) return setTimeout(fn, 25);
      scheduledRetry = fn;
      return 1;
    },
    clearTimeout() {}
  };
  const { kv } = loadKv({ idb: createMockIndexedDB(stores, { failWrites: 1 }), timers });
  await kv.hydrateKv(['save']);
  kv.kvPatchCards([['c1', '{"v":1}']], []);
  kv.kvSet('save', 'v1');
  await kv.kvFlush();
  assert.equal(stores.kv.has('save'), false);
  assert.equal(stores.cards.has('c1'), false);
  assert.ok(scheduledRetry, 'Retry timer was scheduled');

  kv.kvPatchCards([['c1', '{"v":2}']], []);
  kv.kvSet('save', 'v2');
  scheduledRetry();
  await kv.kvFlush();
  assert.equal(stores.kv.get('save'), 'v2');
  assert.equal(stores.cards.get('c1'), '{"v":2}');
});

test('storage splits cardMeta into IndexedDB cards store with O(1) incremental put/delete and fusedOnlyKeys', async () => {
  const stores = { kv: new Map(), cards: new Map() };
  const lsBacking = new Map();
  const idb1 = createMockIndexedDB(stores);
  const h1 = loadHarness({ idb: idb1, lsBacking });

  const owned = new Set();
  const kept1 = h1.drawCard('standard', 35, owned);
  owned.add(kept1.id);
  const kept2 = h1.drawCard('standard', 35, owned);
  owned.add(kept2.id);
  const fused = h1.drawCard('standard', 35, owned);
  owned.add(fused.id);
  const fusedNamesake = h1.drawNamesakeCard('林小舟', null, owned);
  owned.add(fusedNamesake.id);

  // Seed legacy inline save + obsolete backup in localStorage
  const legacySave = {
    ...h1.createInitialSave(),
    level: 36,
    xp: 120,
    draws: 4000,
    keys: [kept1.id, kept2.id],
    everOwnedKeys: [kept1.id, kept2.id, fused.id, fusedNamesake.id],
    cardMeta: {
      [kept1.id]: h1.collectedCardMetaOf(kept1, { packId: 'standard', drawnAt: 1000 }),
      [kept2.id]: h1.collectedCardMetaOf(kept2, { packId: 'standard', drawnAt: 1001 }),
      [fused.id]: h1.collectedCardMetaOf(fused, { packId: 'standard', drawnAt: 1002 }),
      [fusedNamesake.id]: h1.collectedCardMetaOf(fusedNamesake, { packId: 'namesake', drawnAt: 1003 })
    },
    personNames: {
      [String(kept1.personId)]: { name: kept1.name, kind: kept1.nameKind ?? 'formal', version: kept1.nameVersion ?? 2 },
      [String(fused.personId)]: { name: fused.name, kind: fused.nameKind ?? 'formal', version: fused.nameVersion ?? 2 }
    }
  };
  lsBacking.set('huaxia_10b_universe_v5', JSON.stringify(legacySave));
  lsBacking.set('huaxia_10b_universe_v5_before_career_v2', '{"old":true}');

  // 1. First load & save: migrates inline cards -> IndexedDB cards store
  await h1.hydrateKv(h1.SAVE_STORAGE_KEYS);
  const loaded = h1.loadSave();
  h1.saveGame(loaded);
  await h1.kvFlush();

  assert.equal(stores.kv.has('huaxia_10b_universe_v5_before_career_v2'), false, 'Obsolete v2 backup removed');
  assert.equal(lsBacking.has('huaxia_10b_universe_v5'), true, 'Original localStorage backup untouched');
  const mainDoc = JSON.parse(stores.kv.get('huaxia_10b_universe_v5'));
  assert.equal(mainDoc.cardStoreSplit, true);
  assert.deepEqual(mainDoc.cardMeta, {}, 'Main doc omits inline cardMeta');
  assert.deepEqual(mainDoc.keys, [], 'Main doc moves keys into append-only chunks');
  assert.equal(mainDoc.keyChunkCount, 1);
  assert.equal(mainDoc.fusedChunkCount, 1);
  assert.equal(mainDoc.everOwnedKeys, undefined, 'Main doc omits duplicated everOwnedKeys');
  const kc0 = JSON.parse(stores.kv.get('huaxia_10b_universe_v5:kc:0'));
  assert.deepEqual(kc0.k, [kept2.id, kept1.id], 'Key chunk stored in chronological order');
  assert.equal(typeof kc0.b, 'string', 'Key chunk persists 14-byte binary index rows');
  const fc0 = JSON.parse(stores.kv.get('huaxia_10b_universe_v5:fc:0'));
  assert.deepEqual(new Set(fc0), new Set([fused.id, fusedNamesake.id]), 'Fused chunk stores only fused diff keys');
  assert.equal(stores.cards.size, 3, 'Only 2 kept legacy cards + 1 fused namesake tag stored in cards table');
  assert.equal(JSON.parse(stores.cards.get(kept1.id)).snapshot[0], 'cs4');
  assert.equal(JSON.parse(stores.cards.get(fusedNamesake.id)).snapshot, undefined);
  assert.equal(JSON.parse(stores.cards.get(fusedNamesake.id)).namesake, '林小舟');

  // 2. Fresh session reload: verify incremental O(1) writes on subsequent actions
  const idb2 = createMockIndexedDB(stores);
  const h2 = loadHarness({ idb: idb2, lsBacking });
  await h2.hydrateKv(h2.SAVE_STORAGE_KEYS);
  const reloaded = h2.loadSave();

  assert.equal(reloaded.level, 36);
  assert.deepEqual(new Set(reloaded.everOwnedKeys), new Set([kept1.id, kept2.id, fused.id, fusedNamesake.id]));
  const restoredKept = h2.restoreCollectedCard(kept1.id, reloaded.cardMeta[kept1.id]);
  assert.equal(restoredKept.name, kept1.name);
  assert.equal(restoredKept.occupation, kept1.occupation);
  assert.equal(restoredKept.wish, kept1.wish);
  assert.deepEqual(JSON.parse(JSON.stringify(restoredKept.attributes)), JSON.parse(JSON.stringify(kept1.attributes)));

  // 2a. Toggle mute -> 0 card puts/deletes!
  idb2.stats.cardPuts = 0;
  idb2.stats.cardDeletes = 0;
  const mutedState = { ...reloaded, muted: true };
  h2.saveGame(mutedState);
  await h2.kvFlush();
  assert.equal(idb2.stats.cardPuts, 0, 'Settings change writes 0 cards');
  assert.equal(idb2.stats.cardDeletes, 0);

  // 2b. Draw 1 new card -> ONLY 1 card put!
  const newCard = h2.drawCard('standard', 36, new Set(mutedState.keys));
  const afterDraw = {
    ...mutedState,
    keys: [newCard.id, ...mutedState.keys],
    everOwnedKeys: [newCard.id, ...mutedState.everOwnedKeys],
    cardMeta: {
      ...mutedState.cardMeta,
      [newCard.id]: h2.collectedCardMetaOf(newCard, { packId: 'standard', drawnAt: 2000 })
    }
  };
  h2.saveGame(afterDraw);
  await h2.kvFlush();
  assert.equal(idb2.stats.cardPuts, 1, 'Drawing 1 card puts exactly 1 record into cards store');
  assert.equal(idb2.stats.cardDeletes, 0);

  // 2c. Fuse kept2 away -> ONLY 1 card delete!
  idb2.stats.cardPuts = 0;
  idb2.stats.cardDeletes = 0;
  const nextMeta = { ...afterDraw.cardMeta };
  delete nextMeta[kept2.id];
  h2.activeCardIndex.removeKey(kept2.id);
  const afterFuse = {
    ...afterDraw,
    keys: afterDraw.keys.filter((k) => k !== kept2.id),
    cardMeta: nextMeta
  };
  h2.saveGame(afterFuse);
  await h2.kvFlush();
  assert.equal(idb2.stats.cardPuts, 0);
  assert.equal(idb2.stats.cardDeletes, 1, 'Fusing 1 plain card deletes exactly 1 record from cards store');
  assert.equal(stores.cards.has(kept2.id), false);
});

test('multi-chunk append-only keys, CardIndex O(N) counting sort, and EverStats match full evaluation', async () => {
  const stores = { kv: new Map(), cards: new Map() };
  const writtenKvKeys = [];
  const idb = createMockIndexedDB(stores);
  const origOpen = idb.open.bind(idb);
  idb.open = (name, ver) => {
    const req = origOpen(name, ver);
    return req;
  };
  const h = loadHarness({ idb });
  await h.hydrateKv(h.SAVE_STORAGE_KEYS);

  const state = h.createInitialSave();
  const owned = new Set();
  const allCards = [];
  // Draw 2,200 real cards across multiple packs (2 chunks: 2000 + 200)
  for (let i = 0; i < 2200; i++) {
    const pack = i % 50 === 0 ? 'famous' : i % 25 === 0 ? 'rare' : 'standard';
    const card = i % 80 === 0
      ? h.drawNamesakeCard('陈阿福', null, owned)
      : h.drawCard(pack, 35, owned);
    owned.add(card.id);
    allCards.push(card);
    h.activeCardIndex.addCard(card);
    state.keys.unshift(card.id);
    state.everOwnedKeys.unshift(card.id);
    const meta = { packId: card.packId, drawnAt: 1000 + i, namesake: card.namesake };
    if (h.shouldFreezeCard(card, meta, false)) {
      state.cardMeta[card.id] = h.collectedCardMetaOf(card, meta);
    }
    state.everStats = h.addCardsToEverStats(state.everStats, [{ card, namesake: card.namesake }]);
  }
  state.draws = 2200;
  state.level = 36;

  // Verify ordinary standard N/R cards did NOT bloat cardMeta
  assert.ok(
    Object.keys(state.cardMeta).length < 400,
    `Expected <400 frozen meta entries out of 2200 draws, got ${Object.keys(state.cardMeta).length}`
  );

  // Verify incremental EverStats matches full card scan 100% across all 16 trophies
  const fromStats = h.evaluateTrophiesFromStats(state, state.everStats);
  const withoutStats = h.evaluateTrophies({ ...state, everStats: undefined }, allCards, allCards);
  assert.deepEqual(
    JSON.parse(JSON.stringify(fromStats)),
    JSON.parse(JSON.stringify(withoutStats)),
    'Incremental EverStats matches full 16-trophy evaluation identically'
  );

  // Persist initial 2 chunks
  h.saveGame(state);
  await h.kvFlush();
  assert.equal(stores.kv.has('huaxia_10b_universe_v5:kc:0'), true);
  assert.equal(stores.kv.has('huaxia_10b_universe_v5:kc:1'), true);

  // Snapshot kc:0 value, draw 1 more card, verify ONLY kc:1 + main doc change (kvPuts === 2)
  const kc0Before = stores.kv.get('huaxia_10b_universe_v5:kc:0');
  idb.stats.kvPuts = 0;
  idb.stats.cardPuts = 0;

  let plainCard;
  do {
    plainCard = h.drawCard('standard', 1, owned);
  } while (h.shouldFreezeCard(plainCard, { packId: 'standard', drawnAt: 9999 }, false));
  owned.add(plainCard.id);
  h.activeCardIndex.addCard(plainCard);
  const nextState = {
    ...state,
    draws: state.draws + 1,
    keys: [plainCard.id, ...state.keys],
    everOwnedKeys: [plainCard.id, ...state.everOwnedKeys],
    everStats: h.addCardsToEverStats(state.everStats, [{ card: plainCard }])
  };
  h.saveGame(nextState);
  await h.kvFlush();

  assert.equal(idb.stats.cardPuts, 0, 'Plain standard N/R card writes 0 entries to cards table');
  assert.equal(idb.stats.kvPuts, 2, 'Writes ONLY tail chunk kc:1 and tiny main doc (kc:0 untouched)');
  assert.equal(stores.kv.get('huaxia_10b_universe_v5:kc:0'), kc0Before);

  // Verify CardIndex counting sort matches standard JS sort across score & lifespan
  for (const [sortKey, asc] of [['score', false], ['score', true], ['lifespan', false], ['mind', false]]) {
    const q = h.activeCardIndex.queryBinder({
      orderedKeys: nextState.keys,
      favorites: [],
      favSet: new Set(),
      subTab: 'all',
      rarityFilter: 'ALL',
      onlyHometown: false,
      homeRegion: null,
      sortKey,
      sortAscending: asc
    });
    assert.equal(q.total, 2201);
    const top12 = q.sliceKeys(0, 12).map((k) => h.restoreCollectedCard(k, nextState.cardMeta[k]));
    for (let i = 1; i < top12.length; i++) {
      const va = sortKey === 'score' ? top12[i - 1].score : sortKey === 'lifespan' ? top12[i - 1].lifespanMonths : top12[i - 1].attributes[sortKey];
      const vb = sortKey === 'score' ? top12[i].score : sortKey === 'lifespan' ? top12[i].lifespanMonths : top12[i].attributes[sortKey];
      assert.ok(asc ? va <= vb : va >= vb, `Sort order violated for ${sortKey} asc=${asc}: ${va} vs ${vb}`);
    }
  }
  void writtenKvKeys;
});

test('v1 frozen personNames and cs3 legacy snapshots survive split migration and reload without mutation', async () => {
  const stores = { kv: new Map(), cards: new Map() };
  const lsBacking = new Map();

  const h1 = loadHarness({ idb: createMockIndexedDB(stores), lsBacking });
  const card = h1.drawCard('standard', 10, new Set());
  const oldSnap = {
    ...h1.snapshotCard(card),
    name: '旧版测试名',
    nameKind: 'formal',
    nameVersion: 1
  };
  const cs3 = [
    'cs3', oldSnap.id, oldSnap.occupation, oldSnap.occupationCategory,
    oldSnap.careerContext ? [oldSnap.careerContext.family, oldSnap.careerContext.education, oldSnap.careerContext.apprenticeship, oldSnap.careerContext.hasCapital, oldSnap.careerContext.familyLabel, oldSnap.careerContext.educationLabel] : null,
    ['body', 'mind', 'joy', 'fame', 'charm', 'luck'].map((k) => [oldSnap.attributes[k], oldSnap.attributeRanks[k], ['N', 'R', 'SR', 'SSR', 'UR'].indexOf(oldSnap.attributeRarity[k])]),
    oldSnap.talents.map((t) => [t.id, ['N', 'R', 'SR', 'SSR', 'UR'].indexOf(t.rarity), t.rank]),
    oldSnap.wish,
    oldSnap.happiness ? [oldSnap.happiness.score, oldSnap.happiness.value, [oldSnap.happiness.factors.needs, oldSnap.happiness.factors.safety, oldSnap.happiness.factors.bonds, oldSnap.happiness.factors.purpose, oldSnap.happiness.factors.comfort], oldSnap.happiness.temperament, oldSnap.happiness.recent, oldSnap.happiness.label, oldSnap.happiness.summary] : null,
    ['N', 'R', 'SR', 'SSR', 'UR'].indexOf(oldSnap.rarity), oldSnap.score, oldSnap.rankNumber, oldSnap.isFoil,
    oldSnap.name, oldSnap.nameKind, oldSnap.nameVersion
  ];
  const oldSave = {
    ...h1.createInitialSave(),
    keys: [card.id],
    everOwnedKeys: [card.id],
    cardMeta: { [card.id]: { packId: 'standard', drawnAt: 1234, snapshot: cs3 } },
    personNames: { [String(card.personId)]: { name: '旧版测试名', kind: 'formal', version: 1 } }
  };
  lsBacking.set('huaxia_10b_universe_v5', JSON.stringify(oldSave));

  await h1.hydrateKv(h1.SAVE_STORAGE_KEYS);
  const loaded = h1.loadSave();
  h1.saveGame(loaded);
  await h1.kvFlush();

  // Reload in a completely fresh context
  const h2 = loadHarness({ idb: createMockIndexedDB(stores), lsBacking });
  await h2.hydrateKv(h2.SAVE_STORAGE_KEYS);
  const reloaded = h2.loadSave();
  const restored = h2.restoreCollectedCard(card.id, reloaded.cardMeta[card.id]);
  assert.equal(restored.name, '旧版测试名');
  assert.equal(restored.nameVersion, 1);
});

test('localStorage fallback mode (no IndexedDB) preserves full save round-trip with cs4 and fusedOnlyKeys', async () => {
  const lsBacking = new Map();
  const h1 = loadHarness({ idb: undefined, lsBacking });
  await h1.hydrateKv(h1.SAVE_STORAGE_KEYS);
  const card = h1.drawCard('standard', 5, new Set());
  const state = {
    ...h1.createInitialSave(),
    level: 5,
    keys: [card.id],
    everOwnedKeys: [card.id],
    cardMeta: { [card.id]: h1.collectedCardMetaOf(card, { packId: 'standard', drawnAt: 999 }) }
  };
  h1.saveGame(state);

  const h2 = loadHarness({ idb: undefined, lsBacking });
  await h2.hydrateKv(h2.SAVE_STORAGE_KEYS);
  const reloaded = h2.loadSave();
  assert.equal(reloaded.level, 5);
  assert.equal(h2.restoreCollectedCard(card.id, reloaded.cardMeta[card.id]).name, card.name);
});
