'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const config = require(path.join(ROOT, 'src/config.js'));
const chapters = require(path.join(ROOT, 'src/data/chapters.js'));
const species = require(path.join(ROOT, 'src/data/species.js'));
const dialogues = require(path.join(ROOT, 'src/data/dialogues.js'));
const storage = require(path.join(ROOT, 'src/core/storage.js'));
const backup = require(path.join(ROOT, 'src/core/backup.js'));
const storm = require(path.join(ROOT, 'src/core/storm.js'));
const milestones = require(path.join(ROOT, 'src/core/milestones.js'));
const minigame = require(path.join(ROOT, 'src/core/minigame.js'));
const simulation = require(path.join(ROOT, 'src/core/simulation.js'));
const interactMod = require(path.join(ROOT, 'src/core/interact.js'));
const domUtils = require(path.join(ROOT, 'src/ui/dom-utils.js'));
const spritesArt = require(path.join(ROOT, 'assets/sprites-data.js'));
const cgsArt = require(path.join(ROOT, 'assets/cgs-data.js'));

function createMemoryStore(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    clear() { map.clear(); },
    dump() { return Object.fromEntries(map.entries()); }
  };
}

// 1. JS syntax, split art bundles & static build output validation
test('1. JS syntax valid across src/, split assets/, scripts/, sw.js, and built dist/index.html', () => {
  const filesToCheck = [
    'src/config.js',
    'src/data/chapters.js',
    'src/data/field-notes.js',
    'src/data/species.js',
    'src/data/dialogues.js',
    'src/core/storage.js',
    'src/core/backup.js',
    'src/core/storm.js',
    'src/core/milestones.js',
    'src/core/minigame.js',
    'src/core/simulation.js',
    'src/core/interact.js',
    'src/ui/dom-utils.js',
    'src/ui/modals.js',
    'src/ui/backup-ui.js',
    'src/ui/minigame-ui.js',
    'src/ui/app.js',
    'assets/sprites-data.js',
    'assets/cgs-data.js',
    'scripts/build.js',
    'dist/sw.js',
    'sw.js'
  ];

  for (const rel of filesToCheck) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.doesNotThrow(() => new vm.Script(code, { filename: rel }), `Syntax error in ${rel}`);
  }

  const distHtml = fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(distHtml, rootHtml, 'Root index.html must stay synced with dist/index.html');

  const scriptMatches = [...distHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scriptMatches.length >= 1, 'Built index.html must contain inline app script');
  scriptMatches.forEach((m, idx) => {
    assert.doesNotThrow(
      () => new vm.Script(m[1], { filename: `dist/index.html#script-${idx}` }),
      `Inline script #${idx} syntax error`
    );
  });

  // Verify split art bundle integrity (Layer 1 sprites + Layer 2 lazy CGs)
  assert.equal(Object.keys(spritesArt.SPRITES).length, 52);
  assert.ok(spritesArt.AUTHOR_AVATAR.startsWith('data:image/jpeg;base64,'));
  assert.equal(Object.keys(cgsArt.CGS).length, 8);
  assert.equal(Object.keys(cgsArt.COEX_CGS).length, 6);
  assert.equal(Object.keys(cgsArt.REAL_CGS).length, 7);
});

// 2. Five localStorage keys integrity & legacy save compatibility
test('2. All 5 localStorage keys are intact and missing state.mode defaults to fairy', () => {
  assert.deepEqual(storage.STORAGE_KEYS, [
    'island_pet_v1',
    'island_pet_completed_v1',
    'island_pet_coex_v1',
    'island_pet_real_log_v1',
    'island_pet_real_pity_v1'
  ]);

  const store = createMemoryStore({
    island_pet_v1: JSON.stringify({ id: 'rabbit', role: 'small', elapsedHours: 12, targetHours: 96, size: 1.05, food: 75 })
  });
  const loaded = storage.loadPetState(store);
  assert.equal(loaded.id, 'rabbit');
  assert.equal(loaded.mode, 'fairy', 'Legacy save missing mode must default to fairy');
  assert.equal(loaded.chapterId, 'island', 'Legacy save missing chapterId must default to island');
});

// 3. ensureMilestones() strictly honors state.endOutcome (BE never overwritten by HE)
test('3. ensureMilestones() never overwrites BE/silent ending with HE', () => {
  const cases = [
    { id: 'elephant', role: 'large', endOutcome: { type: 'be', key: 'be_large' }, expectedTitle: species.REAL_META.be_large.title },
    { id: 'rabbit', role: 'small', endOutcome: { type: 'be', key: 'be_small' }, expectedTitle: species.REAL_META.be_small.title },
    { id: 'fox', role: 'pred', endOutcome: { type: 'be', key: 'be_pred' }, expectedTitle: species.REAL_META.be_pred.title },
    { id: 'deer', role: 'large', endOutcome: { type: 'silent', key: 'silent_island' }, expectedTitle: species.REAL_META.silent_island.title }
  ];

  for (const c of cases) {
    const stA = {
      id: c.id,
      role: c.role,
      mode: 'real',
      evolved: true,
      elapsedHours: 72,
      targetHours: 72,
      size: 0.72,
      endOutcome: c.endOutcome,
      hiddenIsland: {},
      milestones: []
    };
    const msA = milestones.ensureMilestonesFor(stA, { SPRITES: spritesArt.SPRITES });
    const evA = msA.find((m) => m.kind === 'evolved');
    assert.ok(evA, `Missing evolved milestone for ${c.endOutcome.key}`);
    assert.equal(evA.title, c.expectedTitle);
    assert.equal(evA.weather, 'dusk');
    assert.equal(evA.mood, 'sleep');

    const stB = {
      id: c.id,
      role: c.role,
      mode: 'real',
      evolved: true,
      elapsedHours: 72,
      targetHours: 72,
      size: 0.72,
      endOutcome: c.endOutcome,
      hiddenIsland: {},
      milestones: [{ h: 72, day: 4, kind: 'evolved', title: '演化結局：錯誤覆蓋', note: 'wrong', size: 0.72, spriteKey: c.id, weather: 'final', mood: 'final' }]
    };
    const msB = milestones.ensureMilestonesFor(stB, { SPRITES: spritesArt.SPRITES });
    const evB = msB.find((m) => m.kind === 'evolved');
    assert.equal(evB.title, c.expectedTitle);
    assert.equal(evB.weather, 'dusk');
  }
});

// 4. Predator small & large prey milestones recorded independently
test('4. Predator small and large prey milestones are independent (prey_small_first & prey_large_first)', () => {
  const st = {
    id: 'eagle',
    role: 'pred',
    mode: 'real',
    evolved: false,
    elapsedHours: 30,
    targetHours: 72,
    size: 1.0,
    hiddenIsland: {
      smallPreyId: 'rabbit', smallPreyName: '島兔', smallPreySeen: true,
      largePreyId: 'deer', largePreyName: '紅鹿', largePreySeen: true
    },
    milestones: []
  };
  const ms = milestones.ensureMilestonesFor(st, { SPRITES: spritesArt.SPRITES, ensurePredPrey: simulation.ensurePredPrey });
  const smallM = ms.find((m) => m.kind === 'prey_small_first');
  const largeM = ms.find((m) => m.kind === 'prey_large_first');
  assert.ok(smallM, 'prey_small_first must exist');
  assert.ok(largeM, 'prey_large_first must exist');
  assert.match(smallM.title, /島兔/);
  assert.match(largeM.title, /紅鹿/);
  assert.equal(smallM.spriteKey, 'eagle_hunt');
  assert.equal(largeM.spriteKey, 'eagle_hunt');
});

// 5. Storm hysteresis (<=32 enter / >=40 exit) + P1 6-hour post-storm relief buffer
test('5. Storm hysteresis (<=32 enter, >=40 exit) and P1 6h post-storm relief buffer', () => {
  const st = simulation.createPetState({
    sp: species.specOf('fox'),
    mode: 'real',
    rng: () => 0.5
  });
  st.trait = 'brave';
  st.elapsedHours = 30;
  st.targetHours = 72;

  st.food = 33;
  assert.equal(storm.syncStormStateFor(st), false);

  st.food = 32;
  assert.equal(storm.syncStormStateFor(st), true);
  assert.equal(st.stormActive, true);

  st.food = 39;
  assert.equal(storm.syncStormStateFor(st), true);

  st.food = 40;
  assert.equal(storm.syncStormStateFor(st), false);
  assert.equal(st.stormActive, false);
  assert.equal(st.stormReliefHours, 6);
  assert.equal(storm.isStormReliefActive(st), true);

  const withRelief = JSON.parse(JSON.stringify(st));
  withRelief.food = 38;
  withRelief.crisis = null;
  withRelief.pityActive = false;

  const withoutRelief = JSON.parse(JSON.stringify(withRelief));
  withoutRelief.stormReliefHours = 0;

  const noEncRng = () => 0.99;
  simulation.stepSimulationHours(withRelief, 4, { rng: noEncRng, SPRITES: spritesArt.SPRITES });
  simulation.stepSimulationHours(withoutRelief, 4, { rng: noEncRng, SPRITES: spritesArt.SPRITES });

  assert.ok(withRelief.food > withoutRelief.food, `Expected slower drain during relief (${withRelief.food}) vs normal (${withoutRelief.food})`);
  assert.equal(withRelief.crisis, null, 'Must NOT trigger new famine/drought inside 6h post-storm relief buffer');
  assert.equal(withRelief.stormReliefHours, 2);
  assert.ok(withoutRelief.crisis !== null);

  simulation.stepSimulationHours(withRelief, 2, { rng: noEncRng, SPRITES: spritesArt.SPRITES });
  assert.equal(withRelief.stormReliefHours, 0);
  assert.equal(withRelief.crisis, null);

  withRelief.food = 36;
  simulation.stepSimulationHours(withRelief, 2, { rng: noEncRng, SPRITES: spritesArt.SPRITES });
  assert.ok(withRelief.crisis !== null);
});

// 6. All 4 traits dual-faction minigame perks & encounter type routing
test('6. All 4 traits (brave/gentle/shy/curious) apply bonuses across both hunter & prey minigames', () => {
  const allModes = ['hunt', 'hunt_power', 'dodge', 'power'];
  const fixedRng = () => 0.5;

  for (const tid of ['brave', 'gentle', 'shy', 'curious']) {
    const tr = dialogues.TRAITS[tid];
    assert.ok(tr, `Trait ${tid} must exist`);
    for (const m of allModes) {
      const p = minigame.getTraitMgPerks(tr, m, fixedRng);
      assert.ok(p.badgeText.length > 0, `Trait ${tid} must provide badge text for ${m}`);
    }
  }

  assert.equal(minigame.getTraitMgPerks(dialogues.TRAITS.brave, 'hunt_power', fixedRng).zoneWidth, 36);
  assert.equal(minigame.getTraitMgPerks(dialogues.TRAITS.brave, 'power', fixedRng).zoneWidth, 36);
  assert.equal(minigame.getTraitMgPerks(dialogues.TRAITS.brave, 'hunt', fixedRng).failPenalty, 3);
  assert.equal(minigame.getTraitMgPerks(dialogues.TRAITS.brave, 'dodge', fixedRng).failPenalty, 3);

  for (const m of allModes) {
    const p = minigame.getTraitMgPerks(dialogues.TRAITS.gentle, m, fixedRng);
    assert.equal(p.speed, 74);
    assert.equal(p.failPenalty, 2);
  }

  for (const m of ['hunt', 'dodge']) {
    const p = minigame.getTraitMgPerks(dialogues.TRAITS.shy, m, fixedRng);
    assert.equal(p.bushCount, 5);
    assert.equal(p.durationMs, 8000);
  }

  assert.equal(minigame.computeMinigameDelta('hunt', true, false, dialogues.TRAITS.curious, fixedRng), 19);
  assert.equal(minigame.computeMinigameDelta('hunt_power', true, true, dialogues.TRAITS.curious, fixedRng), 25);
  assert.equal(minigame.computeMinigameDelta('dodge', true, false, dialogues.TRAITS.curious, fixedRng), 18);
  assert.equal(minigame.computeMinigameDelta('power', true, false, dialogues.TRAITS.curious, fixedRng), 18);

  assert.equal(minigame.getMinigameTypeForEncounter({ mode: 'real', id: 'fox', evolved: false, encounter: { type: 'other', id: 'rabbit' } }), 'hunt');
  assert.equal(minigame.getMinigameTypeForEncounter({ mode: 'real', id: 'wolf', evolved: false, encounter: { type: 'other', id: 'elephant' } }), 'hunt_power');
  assert.equal(minigame.getMinigameTypeForEncounter({ mode: 'real', id: 'elephant', size: 0.92, evolved: false, encounter: { type: 'pred', id: 'wolf' } }), 'power');
  assert.equal(minigame.getMinigameTypeForEncounter({ mode: 'real', id: 'elephant', size: 0.85, evolved: false, encounter: { type: 'pred', id: 'wolf' } }), 'dodge');
  assert.equal(minigame.getMinigameTypeForEncounter({ mode: 'fairy', id: 'elephant', size: 0.92, evolved: false, encounter: { type: 'pred', id: 'wolf' } }), null);
});

// 7. Fairy mode isolation
test('7. Fairy mode isolation: no storm, no crisis, no BE, no predator protagonist, 3-6 day cycle', () => {
  const safeFromPred = simulation.createPetState({
    sp: species.specOf('fox'),
    mode: 'fairy',
    rng: () => 0.5
  });
  assert.notEqual(safeFromPred.role, 'pred');
  assert.equal(safeFromPred.mode, 'fairy');
  assert.ok(safeFromPred.targetHours >= 72 && safeFromPred.targetHours <= 144);

  const fairyPet = simulation.createPetState({
    sp: species.specOf('elephant'),
    mode: 'fairy',
    rng: () => 0.99
  });
  fairyPet.food = 15;
  assert.equal(storm.syncStormStateFor(fairyPet), false);
  const midRes = simulation.stepSimulationHours(fairyPet, 40, { rng: () => 0.99, SPRITES: spritesArt.SPRITES });
  assert.equal(fairyPet.crisis, null);
  assert.equal(fairyPet.stormActive, false);
  assert.equal(midRes.ending, null);

  fairyPet.food = 15;
  const endRes = simulation.stepSimulationHours(fairyPet, 200, { rng: () => 0.01, SPRITES: spritesArt.SPRITES });
  assert.equal(endRes.ending.kind, 'solo_he');
  assert.equal(fairyPet.endOutcome.type, 'he');
});

// 8. P0 Export / Import backup code & .json file lossless roundtrip
test('8. P0 Backup code and .json file export/import roundtrip all 5 keys losslessly', () => {
  const sourceData = {
    island_pet_v1: JSON.stringify({
      id: 'eagle',
      role: 'pred',
      mode: 'real',
      chapterId: 'island',
      elapsedHours: 36,
      targetHours: 72,
      food: 54,
      size: 1.0,
      stormReliefHours: 4,
      logs: [{ h: 12, type: 'event', text: '測試繁體中文日記 🦅' }],
      milestones: [{ h: 0, day: 1, kind: 'born', title: '踏上孤島', note: '出發', size: 1.0, spriteKey: 'eagle', weather: 'sun', mood: 'calm' }]
    }),
    island_pet_completed_v1: JSON.stringify(['elephant', 'rabbit', 'tortoise']),
    island_pet_coex_v1: JSON.stringify(['mouse_rabbit', 'lizard_tortoise']),
    island_pet_real_log_v1: JSON.stringify({ unlocked: ['fox', 'be_large', 'silent_island'], speciesHe: ['fox', 'elephant'] }),
    island_pet_real_pity_v1: JSON.stringify({ lastWasBe: true })
  };
  const srcStore = createMemoryStore(sourceData);
  const exported = backup.exportBackupCode(srcStore);
  assert.ok(exported.code.startsWith('ISLAND1:'));
  assert.equal(exported.summary.totalCg, 8);

  const dstStore = createMemoryStore();
  const res = backup.importBackupCode(`\n  ${exported.code.slice(0, 40)}\n${exported.code.slice(40)}  \n`, dstStore);
  assert.equal(res.ok, true);
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_v1')), JSON.parse(sourceData.island_pet_v1));
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_completed_v1')), ['elephant', 'rabbit', 'tortoise']);
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_coex_v1')), ['mouse_rabbit', 'lizard_tortoise']);
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_real_log_v1')), { unlocked: ['fox', 'be_large', 'silent_island'], speciesHe: ['fox', 'elephant'] });
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_real_pity_v1')), { lastWasBe: true });

  // .json file export/import roundtrip
  const jsonExport = backup.exportBackupJson(srcStore);
  assert.match(jsonExport.filename, /^island-diary-backup-\d{8}\.json$/);
  const jsonDst = createMemoryStore();
  const jsonRes = backup.importBackupCode(jsonExport.json, jsonDst);
  assert.equal(jsonRes.ok, true);
  assert.deepEqual(JSON.parse(jsonDst.getItem('island_pet_completed_v1')), ['elephant', 'rabbit', 'tortoise']);

  // Corrupted / truncated code leaves store untouched
  const beforeDump = dstStore.dump();
  assert.equal(backup.importBackupCode(exported.code.slice(0, -3), dstStore).ok, false);
  assert.deepEqual(dstStore.dump(), beforeDump);
  assert.equal(backup.importBackupCode('NOT_A_VALID_CODE', dstStore).ok, false);
  assert.deepEqual(dstStore.dump(), beforeDump);

  // Legacy pet without mode normalizes to 'fairy'
  const legacyStore = createMemoryStore({
    island_pet_v1: JSON.stringify({ id: 'deer', role: 'large', elapsedHours: 10, targetHours: 96 })
  });
  const restoredLegacy = createMemoryStore();
  const legacyRes = backup.importBackupCode(backup.exportBackupCode(legacyStore).code, restoredLegacy);
  assert.equal(legacyRes.ok, true);
  assert.equal(JSON.parse(restoredLegacy.getItem('island_pet_v1')).mode, 'fairy');
});

// 9. Silent design, Free/Pro tier switch, Chapter 2 reservation, package.json sync & SW v53+
test('9. Silent constraint, APP_TIER free default, Chapter 2 Highway Island, pkg sync & SW v53+', () => {
  const builtHtml = fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8');
  assert.equal(/new\s+Audio\s*\(|AudioContext|webkitAudioContext|<audio\b/i.test(builtHtml), false, 'App must remain strictly silent');

  assert.equal(config.APP_TIER, 'free');
  assert.equal(config.getTierFeatures('free').cloudSync, false);
  assert.equal(config.getTierFeatures('free').localBackupCode, true);
  assert.equal(config.getTierFeatures('pro').cloudSync, true);

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const expectedVer = `${config.APP_VERSION.slice(1)}.0.0`;
  assert.equal(pkg.version, expectedVer, 'package.json version must stay synced with config.APP_VERSION');

  const ch1 = chapters.getChapter('island');
  const ch2 = chapters.getChapter('highway_island');
  assert.equal(ch1.enabled, true);
  assert.equal(ch2.enabled, false);
  assert.equal(ch2.comingSoon, true);
  assert.deepEqual(ch2.speciesRoster.map((s) => s.id), ['leopard_cat', 'cliff_swallow', 'mountain_lion_p22']);
  assert.notEqual(ch2.storageKeys.pet, ch1.storageKeys.pet);

  const distSw = fs.readFileSync(path.join(ROOT, 'dist/sw.js'), 'utf8');
  const rootSw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.equal(distSw, rootSw);
  const verMatch = distSw.match(/const\s+CACHE_NAME\s*=\s*'island-pet-pwa-v(\d+)'/);
  assert.ok(verMatch && Number(verMatch[1]) >= 53, `CACHE_NAME version must be >= 53, got ${verMatch && verMatch[0]}`);
  assert.match(distSw, /ART_CACHE_NAME/);
  assert.match(distSw, /\.\/assets\/sprites-data\.js/);
  assert.match(distSw, /\.\/assets\/cgs-data\.js/);
  assert.match(distSw, /cache:\s*'no-cache'/);
});

// 10. Runtime bundle wiring check: all DOM IDs across src/ui/*.js, exports, z-index & foreground sync
test('10. Built bundle resolves all UI DOM IDs, exports, z-index layering, and visibilitychange sync', () => {
  const html = fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8');
  const uiFiles = ['src/ui/dom-utils.js', 'src/ui/modals.js', 'src/ui/backup-ui.js', 'src/ui/minigame-ui.js', 'src/ui/app.js'];
  const combinedUi = uiFiles.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');

  const ids = [...new Set([...combinedUi.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]))];
  const missingIds = ids.filter((id) => !html.includes(`id="${id}"`));
  assert.deepEqual(missingIds, [], `Missing DOM IDs in built index.html: ${missingIds.join(', ')}`);

  const sprCode = fs.readFileSync(path.join(ROOT, 'assets/sprites-data.js'), 'utf8');
  const cgCode = fs.readFileSync(path.join(ROOT, 'assets/cgs-data.js'), 'utf8');
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);

  const sandbox = { console };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(sprCode, sandbox);
  vm.runInNewContext(cgCode, sandbox);
  vm.runInNewContext(scriptMatch[1], sandbox);

  const destructMatches = [...combinedUi.matchAll(/const\s*\{([^}]*)\}\s*=\s*D;/g)];
  assert.ok(destructMatches.length >= 4);
  destructMatches.forEach((dm) => {
    const names = dm[1].split(',').map((s) => s.trim()).filter(Boolean);
    const missing = names.filter((n) => sandbox.IslandDiary[n] === undefined);
    assert.deepEqual(missing, [], `Undefined IslandDiary exports: ${missing.join(', ')}`);
  });

  assert.ok(html.includes('eagle-air'));
  assert.match(combinedUi, /visibilitychange/, 'Must sync real-time immediately on foreground return');
  assert.match(combinedUi, /updateViaCache:\s*'none'/);
  assert.match(combinedUi, /btn\.classList\.add\('picked'\)/);

  const css = fs.readFileSync(path.join(ROOT, 'src/styles/main.css'), 'utf8');
  assert.match(css, /\.cameo-wrap\.playable\s*\{[^}]*z-index:\s*2;/);
  assert.match(css, /\.pet-wrap\s*\{[^}]*z-index:\s*3;/);
  assert.match(css, /\.bush-front\s*\{[^}]*z-index:\s*4;/);
  assert.match(css, /\.mg-bush-btn\.free-pos\.picked\s*\{[^}]*z-index:\s*20\s*!important;/);
});

// 11. addDiaryTo dedupe & accurate overlap math on long offline/fast-forward jumps
test('11. addDiaryTo prevents duplicate spam & long offline jumps cap predator scare loss to remaining hours', () => {
  const st = simulation.createPetState({
    sp: species.specOf('rabbit'),
    mode: 'real',
    rng: () => 0.99
  });
  st.trait = 'brave';
  st.food = 60;
  st.logs = [];

  assert.equal(simulation.addDiaryTo(st, '重複台詞測試', 'normal'), true);
  assert.equal(simulation.addDiaryTo(st, '重複台詞測試', 'normal'), false);
  assert.equal(st.logs.length, 1);

  st.hiddenIsland.predId = 'fox';
  st.hiddenIsland.predName = '島狐';
  st.hiddenIsland.predExtinct = false;
  st.encounter = { type: 'pred', id: 'fox', name: '島狐', hoursLeft: 2 };
  st.scareLeftHours = 2;
  st.scarePred = '島狐';

  simulation.stepSimulationHours(st, 12, { rng: () => 0.99, SPRITES: spritesArt.SPRITES });
  assert.ok(st.food >= 52, `Expected capped 2h predator loss (food >= 52), got ${st.food}`);
  assert.equal(st.encounter, null);
  assert.equal(st.scareLeftHours, 0);
});

// 12. Security hardening: escapeHtml XSS defense, prototype pollution rejection & oversize cap
test('12. Security: escapeHtml prevents XSS & backup rejects prototype pollution and oversize payloads', () => {
  const xss = '<img src=x onerror="alert(1)"> & "quote" \'single\'';
  const escaped = domUtils.escapeHtml(xss);
  assert.equal(escaped.includes('<img'), false);
  assert.equal(escaped.includes('&lt;img'), true);
  assert.equal(escaped.includes('&quot;quote&quot;'), true);
  assert.equal(escaped.includes('&#39;single&#39;'), true);

  // Prototype pollution attempt via JSON backup file
  const pollutedJson = '{"app":"island-diary","schema":1,"keys":{"island_pet_v1":{"id":"rabbit","__proto__":{"polluted":true}}}}';
  const dst = createMemoryStore();
  const resProto = backup.importBackupCode(pollutedJson, dst);
  assert.equal(resProto.ok, false, 'Must reject prototype pollution payload');
  assert.equal(({}).polluted, undefined, 'Object.prototype must never be polluted');

  // Prototype pollution attempt even inside a valid-checksum ISLAND1: code
  const b64 = backup.encodeUtf8Base64(pollutedJson);
  const forgedCode = `ISLAND1:${backup.computeChecksum(b64)}.${b64}`;
  assert.equal(backup.importBackupCode(forgedCode, dst).ok, false);

  // Oversize payload rejection (> 512 KB)
  const huge = 'ISLAND1:00000000.' + 'A'.repeat(backup.MAX_BACKUP_CHARS + 100);
  assert.equal(backup.parseBackupCode(huge).ok, false);
});

// 13. Full behavioral unit tests for src/core/interact.js (all 4 buttons + edge cases)
test('13. Behavioral interact.js tests: 10x rapid click anti-spam, predator block, BE lockout & Option B', () => {
  const fixedRng = () => 0.5;
  const opts = { rng: fixedRng, SPRITES: spritesArt.SPRITES };

  // A. Rapid clicking 'sun' and 'rest' 10x in same 3h slot writes at most 1 diary entry each
  const st = simulation.createPetState({ sp: species.specOf('rabbit'), mode: 'real', rng: fixedRng });
  st.logs = [];
  for (let i = 0; i < 10; i++) interactMod.applyInteraction(st, 'sun', opts);
  assert.equal(st.logs.length, 1, '10 rapid clicks on sun must write only 1 diary entry per 3h slot');

  for (let i = 0; i < 10; i++) interactMod.applyInteraction(st, 'rest', opts);
  assert.equal(st.logs.length, 2, '10 rapid clicks on rest must write only 1 diary entry per 3h slot');

  // B. Rapid clicking 'rest' & 'sun' while encountering predator NEVER spams diary
  st.elapsedHours = 6; // new 3h slot
  st.hiddenIsland.predId = 'fox';
  st.hiddenIsland.predName = '島狐';
  st.hiddenIsland.predExtinct = false;
  st.encounter = { type: 'pred', id: 'fox', name: '島狐', hoursLeft: 3 };
  st.scareLeftHours = 3;
  st.scarePred = '島狐';
  const beforePredLogs = st.logs.length;
  for (let i = 0; i < 10; i++) interactMod.applyInteraction(st, 'rest', opts);
  assert.equal(st.logs.length, beforePredLogs, 'Blocked rest during predator encounter must write 0 diary entries');
  for (let i = 0; i < 10; i++) interactMod.applyInteraction(st, 'sun', opts);
  assert.equal(st.logs.length, beforePredLogs + 1, 'Sun during predator encounter writes at most 1 diary entry per 3h slot');

  // C. Predator Option B: <70% blocked during hunt, >=70% mercy nap conserve 4h, storm hunt clears encounter on exit & grants 6h relief
  const pred = simulation.createPetState({ sp: species.specOf('eagle'), mode: 'real', rng: fixedRng });
  pred.logs = [];
  pred.food = 60;
  pred.encounter = { type: 'other', id: 'rabbit', name: '島兔', hoursLeft: 5 };
  const rBlock = interactMod.applyInteraction(pred, 'rest', opts);
  assert.equal(rBlock.wroteDiary, false);
  assert.equal(pred.conserveHours || 0, 0);

  pred.food = 75;
  const rMercy = interactMod.applyInteraction(pred, 'rest', opts);
  assert.equal(rMercy.wroteDiary, true);
  assert.equal(pred.conserveHours, 4);

  // Storm rescue hunt from 31% -> 41% escapes storm, clears encounter (no double-dip), activates 6h relief!
  pred.elapsedHours = 9;
  pred.food = 31;
  storm.syncStormStateFor(pred);
  assert.equal(pred.stormActive, true);
  const rStorm = interactMod.applyInteraction(pred, 'rest', opts);
  assert.equal(rStorm.wroteDiary, true);
  assert.equal(pred.food, 41);
  assert.equal(pred.stormActive, false);
  assert.equal(pred.stormReliefHours, 6);
  assert.equal(pred.encounter, null, 'Caught storm prey must be cleared on storm exit to prevent double-hunting');

  // D. BE / silent ending completely locks out all 4 buttons (no diary spam, no mood revival)
  const beSt = simulation.createPetState({ sp: species.specOf('elephant'), mode: 'real', rng: fixedRng });
  beSt.evolved = true;
  beSt.endOutcome = { type: 'be', key: 'be_large' };
  beSt.mood = 'sleep';
  beSt.logs = [{ h: 72, type: 'event', text: '留白結局' }];
  for (const k of ['sun', 'feed', 'rest', 'listen']) {
    const r = interactMod.applyInteraction(beSt, k, opts);
    assert.equal(r.wroteDiary, false, `BE state must block ${k} from writing diary`);
  }
  assert.equal(beSt.logs.length, 1);
  assert.equal(beSt.mood, 'sleep');
});

// 14. All 11 species have _sleep sprites and resolveSpriteKeyFor respects priority across all roles
test('14. All 11 species have _sleep sprites and resolveSpriteKeyFor resolves sleep poses cleanly', () => {
  const allSpecies = species.allSpeciesList();
  assert.equal(allSpecies.length, 11);
  for (const sp of allSpecies) {
    const key = `${sp.id}_sleep`;
    assert.ok(
      typeof spritesArt.SPRITES[key] === 'string' && spritesArt.SPRITES[key].startsWith('data:image/png;base64,'),
      `Missing or invalid PNG data URI for ${key}`
    );

    // Healthy sleeping state -> <id>_sleep for large, small, and pred
    const healthySleep = simulation.createPetState({ sp, mode: 'real', rng: () => 0.5 });
    healthySleep.food = 80;
    healthySleep.crisis = null;
    healthySleep.encounter = null;
    healthySleep.mood = 'sleep';
    assert.equal(
      simulation.resolveSpriteKeyFor(healthySleep, spritesArt.SPRITES),
      key,
      `${sp.id} (${sp.role}) must render ${key} when healthy and sleeping`
    );

    // Weak state (food < 40) still prioritizes _weak over _sleep
    healthySleep.food = 30;
    assert.equal(
      simulation.resolveSpriteKeyFor(healthySleep, spritesArt.SPRITES),
      `${sp.id}_weak`,
      `${sp.id} (${sp.role}) must prioritize _weak over _sleep when weak`
    );
  }

  // Predator mercy nap (food >= 70 with prey present) displays _sleep instead of _hunt
  const eagle = simulation.createPetState({ sp: species.specOf('eagle'), mode: 'real', rng: () => 0.5 });
  eagle.food = 80;
  eagle.encounter = { type: 'other', id: 'rabbit', name: '島兔', hoursLeft: 4 };
  eagle.mood = 'sleep';
  assert.equal(simulation.resolveSpriteKeyFor(eagle, spritesArt.SPRITES), 'eagle_sleep');

  // Verify cache versions bumped cleanly for updated art bundle
  const swCode = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(swCode.includes(`island-pet-pwa-${config.APP_VERSION}`));
  assert.ok(swCode.includes(`island-pet-art-${config.ART_CACHE_VERSION}`));
});

// 15. Per-CG recap snapshots: storage, backup compatibility, security & modal playback isolation
test('15. Per-CG recap snapshots persist, survive backup/restore, block invalid payloads, and isolate album replay from active pet', () => {
  // A. Storage save/load & sanitization
  const store = createMemoryStore();
  assert.equal(storage.CG_RECAPS_KEY, 'island_pet_cg_recaps_v1');
  assert.equal(storage.makeCgRecapKey('solo', 'elephant'), 'solo:elephant');
  assert.equal(storage.makeCgRecapKey('invalid', 'elephant'), null);

  const sampleElephantSnap = {
    speciesId: 'elephant',
    endOutcome: { type: 'he', key: 'elephant' },
    milestones: [
      { h: 0, day: 1, kind: 'born', title: '踏上孤島', note: '古象初到', size: 1.0, spriteKey: 'elephant', weather: 'sun', mood: 'calm' },
      { h: 96, day: 5, kind: 'evolved', title: '演化結局：西西里侏儒象', note: '完成迷你演化', size: 0.58, spriteKey: 'elephant_dwarf', weather: 'final', mood: 'final' }
    ],
    savedAt: 1700000000000
  };
  assert.equal(storage.saveCgRecapEntry('solo:elephant', sampleElephantSnap, store), true);
  assert.equal(storage.saveCgRecapEntry('bad:key', sampleElephantSnap, store), false);
  const loadedRecaps = storage.loadCgRecaps(store);
  assert.equal(loadedRecaps['solo:elephant'].speciesId, 'elephant');
  assert.equal(loadedRecaps['solo:elephant'].milestones.length, 2);

  // Sanitizer clamps weather/mood/spriteKey and caps milestones at 20
  const noisy = storage.sanitizeCgRecapSnapshot({
    speciesId: 'fox',
    milestones: Array.from({ length: 25 }, (_, i) => ({
      h: i, day: 1, kind: 'born', title: `m${i}`, note: 'n', size: 1,
      spriteKey: 'javascript:alert(1)', weather: 'evil-class', mood: 'weird'
    }))
  });
  assert.equal(noisy.milestones.length, 20);
  assert.equal(noisy.milestones[0].spriteKey, 'fox');
  assert.equal(noisy.milestones[0].weather, 'sun');
  assert.equal(noisy.milestones[0].mood, 'calm');

  // B. Backup roundtrip includes CG_RECAPS_KEY & legacy 5-key backup clears stale recaps
  store.setItem('island_pet_completed_v1', JSON.stringify(['elephant']));
  const exported = backup.exportBackupCode(store);
  assert.equal(exported.summary.recapCount, 1);

  const dstStore = createMemoryStore();
  const impRes = backup.importBackupCode(exported.code, dstStore);
  assert.equal(impRes.ok, true);
  assert.equal(storage.loadCgRecaps(dstStore)['solo:elephant'].speciesId, 'elephant');

  // Restoring a legacy 5-key backup (without island_pet_cg_recaps_v1) succeeds and clears stale recaps
  const legacyStore = createMemoryStore({
    island_pet_completed_v1: JSON.stringify(['deer'])
  });
  const legacyCode = backup.exportBackupCode(legacyStore).code;
  const legacyImp = backup.importBackupCode(legacyCode, dstStore);
  assert.equal(legacyImp.ok, true);
  assert.deepEqual(storage.loadCgRecaps(dstStore), {});

  // Malformed CG recap map in backup is rejected without touching existing store
  const badRecapJson = JSON.stringify({
    app: 'island-diary',
    schema: 1,
    keys: {
      island_pet_cg_recaps_v1: { 'bad_key': { speciesId: 'elephant', milestones: [{ h: 0 }] } }
    }
  });
  assert.equal(backup.importBackupCode(badRecapJson, dstStore).ok, false);

  // C. Modal behavioral check: album CG replays its own snapshot, missing snapshot hides button & shows B1 notice
  function makeMockEl() {
    const classes = new Set();
    const listeners = {};
    return {
      textContent: '',
      innerHTML: '',
      src: '',
      style: {},
      className: '',
      dataset: {},
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        toggle(c, force) {
          if (force === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); }
          else if (force) classes.add(c); else classes.delete(c);
        },
        contains(c) { return classes.has(c); }
      },
      addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
      click() { (listeners.click || []).forEach((fn) => fn({ target: this })); },
      querySelectorAll() { return []; }
    };
  }

  const domIds = [
    'cgModal', 'cgBadge', 'cgImg', 'cgTitle', 'cgDesc', 'cgStats', 'btnCgKeep', 'btnCgNext',
    'islandModal', 'btnCloseIsland', 'islandResList',
    'recapModal', 'btnCloseRecap', 'recapDots', 'recapStage', 'recapDayPill', 'recapSizePill',
    'recapPet', 'recapCapTitle', 'recapCapNote', 'btnRecapPrev', 'btnRecapPlay', 'btnRecapNext',
    'btnOpenRecap', 'btnCgRecap', 'cgRecapMissing'
  ];
  const mockDom = Object.fromEntries(domIds.map((id) => [id, makeMockEl()]));
  const modalSandbox = {
    console,
    setInterval: () => 1,
    clearInterval: () => {},
    document: { getElementById: (id) => mockDom[id] || null },
    ISLAND_ART: { SPRITES: spritesArt.SPRITES, CGS: cgsArt.CGS, COEX_CGS: cgsArt.COEX_CGS, REAL_CGS: cgsArt.REAL_CGS },
    IslandDiary: Object.assign({}, species, dialogues, storage, {
      COEX_META: require(path.join(ROOT, 'src/data/field-notes.js')).COEX_META,
      SOLO_FIELD_NOTES: require(path.join(ROOT, 'src/data/field-notes.js')).SOLO_FIELD_NOTES,
      COEX_FIELD_NOTES: require(path.join(ROOT, 'src/data/field-notes.js')).COEX_FIELD_NOTES,
      REAL_FIELD_NOTES: require(path.join(ROOT, 'src/data/field-notes.js')).REAL_FIELD_NOTES,
      clamp: simulation.clamp,
      ensurePredPrey: simulation.ensurePredPrey,
      escapeHtml: domUtils.escapeHtml,
      ensureCgArtLoaded: () => Promise.resolve(null),
      setCgFieldNote: () => {},
      showToast: () => {},
      loadDone: () => ['elephant', 'deer'],
      loadCoexDone: () => [],
      loadRealLog: () => ({ unlocked: [], speciesHe: [] }),
      loadCgRecaps: () => ({ 'solo:elephant': sampleElephantSnap }),
      saveCgRecapEntry: () => true
    })
  };
  modalSandbox.window = modalSandbox;
  modalSandbox.globalThis = modalSandbox;
  const modalsCode = fs.readFileSync(path.join(ROOT, 'src/ui/modals.js'), 'utf8');
  vm.runInNewContext(modalsCode, modalSandbox);

  // Current active island pet is a Day-1 rabbit (in progress)
  const activeRabbit = simulation.createPetState({ sp: species.specOf('rabbit'), mode: 'fairy', rng: () => 0.5 });
  const modalsCtrl = modalSandbox.IslandDiary.createModalsController({
    getState: () => activeRabbit,
    ensureTrait: () => dialogues.TRAITS.gentle,
    ensureMilestones: () => activeRabbit.milestones,
    resolveSpriteKey: () => 'rabbit',
    setGameMode: () => {},
    setSelectedId: () => {},
    startPet: () => {}
  });
  modalsCtrl.bindEvents();

  // 1) Open elephant CG from album (has saved snapshot) -> button shown, missing notice hidden, replays elephant!
  modalsCtrl.openCgModal(species.specOf('elephant'), false);
  assert.equal(mockDom.btnCgRecap.classList.contains('hidden'), false);
  assert.equal(mockDom.cgRecapMissing.classList.contains('hidden'), true);
  mockDom.btnCgRecap.click();
  assert.equal(mockDom.recapCapNote.textContent, '古象初到', 'Album CG recap must replay elephant snapshot, not active rabbit');
  mockDom.btnCloseRecap.click();

  // 2) Open deer CG from album (no saved snapshot) -> button hidden, B1 missing notice shown!
  modalsCtrl.openCgModal(species.specOf('deer'), false);
  assert.equal(mockDom.btnCgRecap.classList.contains('hidden'), true);
  assert.equal(mockDom.cgRecapMissing.classList.contains('hidden'), false);

  // 3) Main-screen recap button still replays active rabbit!
  mockDom.btnOpenRecap.click();
  assert.equal(mockDom.recapCapNote.textContent, species.specOf('rabbit').startMsg);
  mockDom.btnCloseRecap.click();
});
