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
const artBundle = require(path.join(ROOT, 'assets/art-data.js'));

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

// 1. JS syntax & static build output validation
test('1. JS syntax valid across src/, assets/, scripts/, sw.js, and built dist/index.html', () => {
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
    'src/ui/app.js',
    'assets/art-data.js',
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

  // Verify art bundle integrity
  assert.equal(Object.keys(artBundle.SPRITES).length, 45);
  assert.equal(Object.keys(artBundle.CGS).length, 8);
  assert.equal(Object.keys(artBundle.COEX_CGS).length, 6);
  assert.equal(Object.keys(artBundle.REAL_CGS).length, 7);
  assert.ok(artBundle.AUTHOR_AVATAR.startsWith('data:image/jpeg;base64,'));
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
    // Case A: missing evolved milestone gets backfilled with exact BE/silent title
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
    const msA = milestones.ensureMilestonesFor(stA, { SPRITES: artBundle.SPRITES });
    const evA = msA.find((m) => m.kind === 'evolved');
    assert.ok(evA, `Missing evolved milestone for ${c.endOutcome.key}`);
    assert.equal(evA.title, c.expectedTitle);
    assert.equal(evA.weather, 'dusk');
    assert.equal(evA.mood, 'sleep');

    // Case B: corrupted legacy "演化結局：" milestone gets repaired back to BE/silent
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
    const msB = milestones.ensureMilestonesFor(stB, { SPRITES: artBundle.SPRITES });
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
  const ms = milestones.ensureMilestonesFor(st, { SPRITES: artBundle.SPRITES, ensurePredPrey: simulation.ensurePredPrey });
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
  st.trait = 'brave'; // calmBonus = 0
  st.elapsedHours = 30;
  st.targetHours = 72;

  // 33% -> should NOT enter storm
  st.food = 33;
  assert.equal(storm.syncStormStateFor(st), false);

  // 32% -> MUST enter storm
  st.food = 32;
  assert.equal(storm.syncStormStateFor(st), true);
  assert.equal(st.stormActive, true);

  // 39% -> stays in storm (hysteresis band 33..39)
  st.food = 39;
  assert.equal(storm.syncStormStateFor(st), true);

  // 40% -> exits storm AND activates P1 6h relief buffer!
  st.food = 40;
  assert.equal(storm.syncStormStateFor(st), false);
  assert.equal(st.stormActive, false);
  assert.equal(st.stormReliefHours, 6);
  assert.equal(storm.isStormReliefActive(st), true);

  // Compare predator drain over 4h WITH relief vs WITHOUT relief, and confirm no new famine triggers during relief!
  const withRelief = JSON.parse(JSON.stringify(st));
  withRelief.food = 38; // <= 38 would normally trigger famine!
  withRelief.crisis = null;
  withRelief.pityActive = false;

  const withoutRelief = JSON.parse(JSON.stringify(withRelief));
  withoutRelief.stormReliefHours = 0;

  // Use deterministic rng that avoids random encounters (roll > 0.65) while allowing drought if not blocked
  const noEncRng = () => 0.99;
  simulation.stepSimulationHours(withRelief, 4, { rng: noEncRng, SPRITES: artBundle.SPRITES });
  simulation.stepSimulationHours(withoutRelief, 4, { rng: noEncRng, SPRITES: artBundle.SPRITES });

  assert.ok(
    withRelief.food > withoutRelief.food,
    `Expected slower energy drain during 6h relief (${withRelief.food}) vs normal (${withoutRelief.food})`
  );
  assert.equal(withRelief.crisis, null, 'Must NOT trigger new famine/drought inside 6h post-storm relief buffer');
  assert.equal(withRelief.stormReliefHours, 2, '6h relief minus 4h step should leave 2h');
  assert.ok(withoutRelief.crisis !== null, 'Without relief, food <= 38 should trigger famine warning');

  // After remaining 2h (total 6h), still blocked for the 6th hour, then relief reaches 0
  simulation.stepSimulationHours(withRelief, 2, { rng: noEncRng, SPRITES: artBundle.SPRITES });
  assert.equal(withRelief.stormReliefHours, 0);
  assert.equal(withRelief.crisis, null, 'Crisis remains blocked through the full 6h relief window');

  // Once relief is 0, subsequent step at low food can trigger crisis normally
  withRelief.food = 36;
  simulation.stepSimulationHours(withRelief, 2, { rng: noEncRng, SPRITES: artBundle.SPRITES });
  assert.ok(withRelief.crisis !== null, 'After 6h relief expires, crisis system resumes normally');
});

// 6. All 4 traits dual-faction minigame perks & encounter type routing
test('6. All 4 traits (brave/gentle/shy/curious) apply bonuses across both hunter & prey minigames', () => {
  const huntModes = ['hunt', 'hunt_power'];
  const preyModes = ['dodge', 'power'];
  const allModes = huntModes.concat(preyModes);
  const fixedRng = () => 0.5;

  for (const tid of ['brave', 'gentle', 'shy', 'curious']) {
    const tr = dialogues.TRAITS[tid];
    assert.ok(tr, `Trait ${tid} must exist`);
    for (const m of allModes) {
      const p = minigame.getTraitMgPerks(tr, m, fixedRng);
      assert.ok(p.badgeText.length > 0, `Trait ${tid} must provide badge text for ${m}`);
    }
  }

  // Brave: wider golden zone (36 vs 28) & softer bush mistake (-3 vs -4) on both factions
  assert.equal(minigame.getTraitMgPerks(dialogues.TRAITS.brave, 'hunt_power', fixedRng).zoneWidth, 36);
  assert.equal(minigame.getTraitMgPerks(dialogues.TRAITS.brave, 'power', fixedRng).zoneWidth, 36);
  assert.equal(minigame.getTraitMgPerks(dialogues.TRAITS.brave, 'hunt', fixedRng).failPenalty, 3);
  assert.equal(minigame.getTraitMgPerks(dialogues.TRAITS.brave, 'dodge', fixedRng).failPenalty, 3);

  // Gentle: slower pointer (74 vs 92) & halved penalty (-2) on both factions
  for (const m of allModes) {
    const p = minigame.getTraitMgPerks(dialogues.TRAITS.gentle, m, fixedRng);
    assert.equal(p.speed, 74);
    assert.equal(p.failPenalty, 2);
  }

  // Shy: 5 bushes & 8000ms timer on both factions
  for (const m of ['hunt', 'dodge']) {
    const p = minigame.getTraitMgPerks(dialogues.TRAITS.shy, m, fixedRng);
    assert.equal(p.bushCount, 5);
    assert.equal(p.durationMs, 8000);
  }

  // Curious: +3% bonus, 7500ms, bigBreathe on both factions
  assert.equal(minigame.computeMinigameDelta('hunt', true, false, dialogues.TRAITS.curious, fixedRng), 19);
  assert.equal(minigame.computeMinigameDelta('hunt_power', true, true, dialogues.TRAITS.curious, fixedRng), 25);
  assert.equal(minigame.computeMinigameDelta('dodge', true, false, dialogues.TRAITS.curious, fixedRng), 18);
  assert.equal(minigame.computeMinigameDelta('power', true, false, dialogues.TRAITS.curious, fixedRng), 18);

  // Encounter routing check
  assert.equal(
    minigame.getMinigameTypeForEncounter({ mode: 'real', id: 'fox', evolved: false, encounter: { type: 'other', id: 'rabbit' } }),
    'hunt'
  );
  assert.equal(
    minigame.getMinigameTypeForEncounter({ mode: 'real', id: 'wolf', evolved: false, encounter: { type: 'other', id: 'elephant' } }),
    'hunt_power'
  );
  assert.equal(
    minigame.getMinigameTypeForEncounter({ mode: 'real', id: 'elephant', size: 0.92, evolved: false, encounter: { type: 'pred', id: 'wolf' } }),
    'power'
  );
  assert.equal(
    minigame.getMinigameTypeForEncounter({ mode: 'real', id: 'elephant', size: 0.85, evolved: false, encounter: { type: 'pred', id: 'wolf' } }),
    'dodge'
  );
  assert.equal(
    minigame.getMinigameTypeForEncounter({ mode: 'fairy', id: 'elephant', size: 0.92, evolved: false, encounter: { type: 'pred', id: 'wolf' } }),
    null,
    'Minigame must stay disabled in fairy mode'
  );
});

// 7. Fairy mode isolation
test('7. Fairy mode isolation: no storm, no crisis, no BE, no predator protagonist, 3-6 day cycle', () => {
  // Predator selection in fairy mode safely falls back to non-predator
  const safeFromPred = simulation.createPetState({
    sp: species.specOf('fox'),
    mode: 'fairy',
    rng: () => 0.5
  });
  assert.notEqual(safeFromPred.role, 'pred');
  assert.equal(safeFromPred.mode, 'fairy');
  assert.ok(safeFromPred.targetHours >= 72 && safeFromPred.targetHours <= 144);

  // Low food in fairy mode never triggers storm, crisis, or BE
  const fairyPet = simulation.createPetState({
    sp: species.specOf('elephant'),
    mode: 'fairy',
    rng: () => 0.99
  });
  fairyPet.food = 15;
  assert.equal(storm.syncStormStateFor(fairyPet), false);
  const midRes = simulation.stepSimulationHours(fairyPet, 40, { rng: () => 0.99, SPRITES: artBundle.SPRITES });
  assert.equal(fairyPet.crisis, null);
  assert.equal(fairyPet.stormActive, false);
  assert.equal(midRes.ending, null);

  fairyPet.food = 15;
  const endRes = simulation.stepSimulationHours(fairyPet, 200, { rng: () => 0.01, SPRITES: artBundle.SPRITES });
  assert.equal(endRes.ending.kind, 'solo_he');
  assert.equal(fairyPet.endOutcome.type, 'he');
});

// 8. P0 Export / Import backup code lossless roundtrip & corruption guard
test('8. P0 Backup code export/import roundtrips all 5 keys losslessly and rejects tampered codes', () => {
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
  assert.equal(exported.summary.hasActivePet, true);
  assert.equal(exported.summary.pityActive, true);

  // Import into a brand new store (with whitespace/newlines as users often copy from chat/notes)
  const dstStore = createMemoryStore();
  const res = backup.importBackupCode(`\n  ${exported.code.slice(0, 40)}\n${exported.code.slice(40)}  \n`, dstStore);
  assert.equal(res.ok, true);
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_v1')), JSON.parse(sourceData.island_pet_v1));
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_completed_v1')), ['elephant', 'rabbit', 'tortoise']);
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_coex_v1')), ['mouse_rabbit', 'lizard_tortoise']);
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_real_log_v1')), { unlocked: ['fox', 'be_large', 'silent_island'], speciesHe: ['fox', 'elephant'] });
  assert.deepEqual(JSON.parse(dstStore.getItem('island_pet_real_pity_v1')), { lastWasBe: true });

  // Corrupted / truncated code must NOT overwrite existing store!
  const beforeDump = dstStore.dump();
  const bad1 = backup.importBackupCode(exported.code.slice(0, -3), dstStore);
  assert.equal(bad1.ok, false);
  assert.deepEqual(dstStore.dump(), beforeDump, 'Truncated backup code must leave existing save untouched');

  const bad2 = backup.importBackupCode('NOT_A_VALID_CODE', dstStore);
  assert.equal(bad2.ok, false);
  assert.deepEqual(dstStore.dump(), beforeDump);

  // Legacy pet without state.mode inside backup normalizes to 'fairy'
  const legacyStore = createMemoryStore({
    island_pet_v1: JSON.stringify({ id: 'deer', role: 'large', elapsedHours: 10, targetHours: 96 })
  });
  const legacyCode = backup.exportBackupCode(legacyStore).code;
  const restoredLegacy = createMemoryStore();
  const legacyRes = backup.importBackupCode(legacyCode, restoredLegacy);
  assert.equal(legacyRes.ok, true);
  assert.equal(JSON.parse(restoredLegacy.getItem('island_pet_v1')).mode, 'fairy');
});

// 9. Silent design, Free/Pro tier switch, Chapter 2 reservation & SW version bump
test('9. Silent constraint, APP_TIER free default, Chapter 2 Highway Island & SW v48+ verified', () => {
  // Silent constraint check
  const builtHtml = fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8');
  assert.equal(/new\s+Audio\s*\(|AudioContext|webkitAudioContext|<audio\b/i.test(builtHtml), false, 'App must remain strictly silent (no audio APIs)');

  // Free / Pro dual-track switch
  assert.equal(config.APP_TIER, 'free');
  assert.equal(config.getTierFeatures('free').cloudSync, false);
  assert.equal(config.getTierFeatures('free').localBackupCode, true);
  assert.equal(config.getTierFeatures('pro').cloudSync, true);

  // P4 Chapter 2 reservation
  const ch1 = chapters.getChapter('island');
  const ch2 = chapters.getChapter('highway_island');
  assert.equal(ch1.enabled, true);
  assert.equal(ch2.enabled, false);
  assert.equal(ch2.comingSoon, true);
  assert.deepEqual(
    ch2.speciesRoster.map((s) => s.id),
    ['leopard_cat', 'cliff_swallow', 'mountain_lion_p22']
  );
  assert.notEqual(ch2.storageKeys.pet, ch1.storageKeys.pet, 'Chapter 2 storage keys must not collide with Chapter 1');

  // SW cache version bumped above v47 & synced
  const distSw = fs.readFileSync(path.join(ROOT, 'dist/sw.js'), 'utf8');
  const rootSw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.equal(distSw, rootSw, 'Root sw.js must stay synced with dist/sw.js');
  const verMatch = distSw.match(/const\s+CACHE_NAME\s*=\s*'island-pet-pwa-v(\d+)'/);
  assert.ok(verMatch, 'sw.js must define versioned CACHE_NAME');
  assert.ok(Number(verMatch[1]) >= 52, `CACHE_NAME version must be >= 52, got v${verMatch[1]}`);
  assert.match(distSw, /ART_CACHE_NAME/);
  assert.match(distSw, /\.\/assets\/art-data\.js/);
  assert.match(distSw, /cache:\s*'no-cache'/);
});

// 10. Runtime bundle wiring check: all DOM IDs, IslandDiary exports, and diary anti-spam guards
test('10. Built bundle resolves all IslandDiary exports, DOM IDs, eagle-air, and anti-spam diary guards', () => {
  const html = fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(ROOT, 'src/ui/app.js'), 'utf8');

  const ids = [...new Set([...appJs.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]))];
  const missingIds = ids.filter((id) => !html.includes(`id="${id}"`));
  assert.deepEqual(missingIds, [], `Missing DOM IDs in built index.html: ${missingIds.join(', ')}`);

  const artCode = fs.readFileSync(path.join(ROOT, 'assets/art-data.js'), 'utf8');
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'Inline script must exist in dist/index.html');

  const sandbox = { console };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(artCode, sandbox);
  vm.runInNewContext(scriptMatch[1], sandbox);

  const destructMatch = appJs.match(/const\s*\{([\s\S]*?)\}\s*=\s*D;/);
  assert.ok(destructMatch, 'app.js destructuring block must exist');
  const names = destructMatch[1].split(',').map((s) => s.trim()).filter(Boolean);
  const missingExports = names.filter((n) => sandbox.IslandDiary[n] === undefined);
  assert.deepEqual(missingExports, [], `Undefined IslandDiary exports: ${missingExports.join(', ')}`);

  assert.ok(html.includes('eagle-air'), 'Recap aerial dive class .eagle-air must remain intact');
  assert.match(appJs, /state\.sunLockSlot\s*===\s*sunSlot[\s\S]*?return;/, 'sun interaction must dedupe diary writes per 3h slot');
  assert.match(appJs, /state\.restLockSlot\s*===\s*curSlot[\s\S]*?return;/, 'rest cooldown must return early without spamming diary');
  assert.match(appJs, /if\s*\(isBeOrSilentEnd\)\s*\{[\s\S]*?return;/, 'BE/silent ending must block interactive mutations');
  assert.match(appJs, /state\.lastTickAt\s*=\s*Date\.now\(\)/, 'Backup import must reset lastTickAt to prevent offline time-bomb');
  assert.match(appJs, /updateViaCache:\s*'none'/, 'SW registration must bypass HTTP cache for updates');
  assert.match(appJs, /btn\.classList\.add\('picked'\)/, 'Picked minigame bush must elevate z-index above sibling bushes');

  // Verify z-index layering: cameoWrap (2) < petWrap (3) < bushFront (4) < stageTop (5), and picked bush (20)
  const css = fs.readFileSync(path.join(ROOT, 'src/styles/main.css'), 'utf8');
  assert.match(css, /\.cameo-wrap\.playable\s*\{[^}]*z-index:\s*2;/, 'Playable cameo must stay below protagonist');
  assert.match(css, /\.pet-wrap\s*\{[^}]*z-index:\s*3;/, 'Protagonist must render above cameo encounter');
  assert.match(css, /\.bush-front\s*\{[^}]*z-index:\s*4;/, 'Hiding foreground bush must remain above protagonist');
  assert.match(css, /\.mg-bush-btn\.free-pos\.picked\s*\{[^}]*z-index:\s*20\s*!important;/, 'Minigame outcome badge must render above all bushes');
});

// 11. v50 Audit fixes: addDiaryTo dedupe & accurate overlap math on long offline/fast-forward jumps
test('11. addDiaryTo prevents duplicate spam & long offline jumps cap predator scare loss to remaining hours', () => {
  const st = simulation.createPetState({
    sp: species.specOf('rabbit'),
    mode: 'real',
    rng: () => 0.99
  });
  st.trait = 'brave'; // calmBonus = 0
  st.food = 60;
  st.logs = [];

  // Duplicate diary guard within same hour
  assert.equal(simulation.addDiaryTo(st, '重複台詞測試', 'normal'), true);
  assert.equal(simulation.addDiaryTo(st, '重複台詞測試', 'normal'), false);
  assert.equal(st.logs.length, 1);

  // Predator encounter with only 2h remaining during a 12h jump should NOT deduct 12 * 3 = 36%!
  st.hiddenIsland.predId = 'fox';
  st.hiddenIsland.predName = '島狐';
  st.hiddenIsland.predExtinct = false;
  st.encounter = { type: 'pred', id: 'fox', name: '島狐', hoursLeft: 2 };
  st.scareLeftHours = 2;
  st.scarePred = '島狐';

  simulation.stepSimulationHours(st, 12, { rng: () => 0.99, SPRITES: artBundle.SPRITES });
  // 2h scare (-6) + 10h calm drift (+3.5) -> food around 58, NOT 24!
  assert.ok(st.food >= 52, `Expected capped 2h predator loss (food >= 52), got ${st.food}`);
  assert.equal(st.encounter, null, 'Predator encounter should have expired after 12h');
  assert.equal(st.scareLeftHours, 0);
});

