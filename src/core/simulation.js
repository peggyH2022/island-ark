/* Island Ecosystem Simulation Engine
 * Includes P1 Post-Storm 6h Relief Buffer & P4 ChapterId default ('island')
 */
(function (root) {
  const isNode = (typeof module !== 'undefined' && module.exports);
  const speciesMod = isNode ? require('../data/species') : (root.IslandDiary || {});
  const fieldMod = isNode ? require('../data/field-notes') : (root.IslandDiary || {});
  const dlgMod = isNode ? require('../data/dialogues') : (root.IslandDiary || {});
  const stormMod = isNode ? require('./storm') : (root.IslandDiary || {});
  const msMod = isNode ? require('./milestones') : (root.IslandDiary || {});
  const chaptersMod = isNode ? require('../data/chapters') : (root.IslandDiary || {});

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function getUncollectedEndingsFor(sp, done, coexDone, coexCgs) {
    const SPECIES = speciesMod.SPECIES;
    const pairKey = speciesMod.pairKey;
    const cgs = coexCgs || fieldMod.COEX_META || (root.ISLAND_ART && root.ISLAND_ART.COEX_CGS) || {};
    const list = [];
    if (!done.includes(sp.id)) list.push({ kind: 'solo' });
    if (sp.role === 'small') {
      SPECIES.filter((o) => o.role === 'small' && o.id !== sp.id).forEach((o) => {
        const ck = pairKey(sp.id, o.id);
        if (cgs[ck] && !coexDone.includes(ck)) {
          list.push({ kind: 'coex', partnerId: o.id, coexKey: ck });
        }
      });
    }
    return list;
  }

  function buildPredIsland(rng = Math.random) {
    const SPECIES = speciesMod.SPECIES;
    const smalls = SPECIES.filter((s) => s.role === 'small');
    const larges = SPECIES.filter((s) => s.role === 'large');
    const spS = smalls[Math.floor(rng() * smalls.length)];
    const spL = larges[Math.floor(rng() * larges.length)];
    return {
      smallPreyId: spS.id, smallPreyName: spS.name, smallPreySeen: false,
      largePreyId: spL.id, largePreyName: spL.name, largePreySeen: false,
      neighborId: spS.id, neighborName: spS.name, neighborSeen: false,
      predId: null, predName: null, predSeen: false, predExtinct: false
    };
  }

  function ensurePredPrey(hi, rng = Math.random) {
    if (!hi) return buildPredIsland(rng);
    const SPECIES = speciesMod.SPECIES;
    const specOf = speciesMod.specOf;
    const smalls = SPECIES.filter((s) => s.role === 'small');
    const larges = SPECIES.filter((s) => s.role === 'large');
    if (!hi.smallPreyId) {
      const cand = (hi.neighborId && specOf(hi.neighborId).role === 'small')
        ? specOf(hi.neighborId)
        : smalls[Math.floor(rng() * smalls.length)];
      hi.smallPreyId = cand.id;
      hi.smallPreyName = cand.name;
      hi.smallPreySeen = Boolean(hi.neighborSeen && hi.neighborId === cand.id);
    }
    if (!hi.largePreyId) {
      const cand = (hi.neighborId && specOf(hi.neighborId).role === 'large')
        ? specOf(hi.neighborId)
        : larges[Math.floor(rng() * larges.length)];
      hi.largePreyId = cand.id;
      hi.largePreyName = cand.name;
      hi.largePreySeen = Boolean(hi.neighborSeen && hi.neighborId === cand.id);
    }
    return hi;
  }

  function pickPredPrey(hi, markSeen = true, rng = Math.random) {
    ensurePredPrey(hi, rng);
    const pickSmall = rng() < 0.55;
    if (pickSmall) {
      if (markSeen) { hi.smallPreySeen = true; hi.neighborSeen = true; }
      hi.neighborId = hi.smallPreyId;
      hi.neighborName = hi.smallPreyName;
      return { id: hi.smallPreyId, name: hi.smallPreyName, tier: 'small' };
    } else {
      if (markSeen) { hi.largePreySeen = true; hi.neighborSeen = true; }
      hi.neighborId = hi.largePreyId;
      hi.neighborName = hi.largePreyName;
      return { id: hi.largePreyId, name: hi.largePreyName, tier: 'large' };
    }
  }

  function buildHiddenIsland(heroId, done = [], coexDone = [], coexCgs, rng = Math.random) {
    const SPECIES = speciesMod.SPECIES;
    const PRED_LIST = speciesMod.PRED_LIST;
    const specOf = speciesMod.specOf;
    const heroSp = specOf(heroId);
    const others = SPECIES.filter((s) => s.id !== heroId);
    const pending = getUncollectedEndingsFor(heroSp, done, coexDone, coexCgs);
    let neighbor;
    if (pending.length > 0 && heroSp.role === 'small') {
      const target = pending[Math.floor(rng() * pending.length)];
      if (target.kind === 'coex') {
        neighbor = specOf(target.partnerId);
      } else {
        const larges = SPECIES.filter((s) => s.role === 'large');
        neighbor = larges[Math.floor(rng() * larges.length)];
      }
    } else {
      neighbor = others[Math.floor(rng() * others.length)];
    }
    const hasPred = rng() < 0.60;
    const pred = hasPred ? PRED_LIST[Math.floor(rng() * PRED_LIST.length)] : null;
    return {
      neighborId: neighbor.id,
      neighborName: neighbor.name,
      neighborSeen: false,
      predId: pred ? pred.id : null,
      predName: pred ? pred.name : null,
      predSeen: false,
      predExtinct: false
    };
  }

  function isPredEncounterActiveFor(state) {
    if (!state || state.evolved) return false;
    const hi = state.hiddenIsland || {};
    if (!hi.predId || hi.predExtinct) return false;
    return Boolean((state.encounter && state.encounter.type === 'pred') || state.scareLeftHours > 0);
  }

  function clearPredScareFor(state) {
    if (!state) return;
    state.scareLeftHours = 0;
    state.scarePred = '';
    if (state.mood === 'nervous') state.mood = state.evolved ? 'final' : 'calm';
    if (state.weather === 'rain') state.weather = state.mood === 'sleep' ? 'dusk' : 'sun';
  }

  function resolveSpriteKeyFor(state, sprites) {
    if (!state) return 'rabbit';
    const SPRITES = sprites || (root.ISLAND_ART && root.ISLAND_ART.SPRITES) || {};
    const sp = speciesMod.specOf(state.id);
    const isWeakState = !state.evolved && (state.food < 40 || (state.crisis && state.food < 52));
    if (sp.role === 'pred') {
      if (!state.evolved && state.mood !== 'sleep' && state.encounter && state.encounter.type === 'other' && SPRITES[`${sp.id}_hunt`]) {
        return `${sp.id}_hunt`;
      }
      if (isWeakState && SPRITES[`${sp.id}_weak`]) return `${sp.id}_weak`;
      if (state.mood === 'sleep' && SPRITES[`${sp.id}_sleep`]) return `${sp.id}_sleep`;
      return sp.id;
    } else if (sp.role === 'large') {
      const facingPred = isPredEncounterActiveFor(state);
      if (facingPred && SPRITES[`${sp.id}_alert`]) return `${sp.id}_alert`;
      if (isWeakState && SPRITES[`${sp.id}_weak`]) return `${sp.id}_weak`;
      if (state.mood === 'sleep' && SPRITES[`${sp.id}_sleep`]) return `${sp.id}_sleep`;
      if (state.size <= 0.85) return `${sp.id}_dwarf`;
      return sp.id;
    } else {
      const hi = state.hiddenIsland || {};
      const predAlive = Boolean(hi.predId && !hi.predExtinct && !state.evolved);
      if (state.mood === 'nervous') return `${sp.id}_nervous`;
      if (isWeakState && SPRITES[`${sp.id}_weak`]) return `${sp.id}_weak`;
      if (state.mood === 'sleep' && SPRITES[`${sp.id}_sleep`]) return `${sp.id}_sleep`;
      if (!predAlive && (state.size >= 1.25 || state.evolved)) return `${sp.id}_giant`;
      return sp.id;
    }
  }

  function addDiaryTo(state, text, type = 'normal') {
    const h = Math.floor(state.elapsedHours);
    if (!Array.isArray(state.logs)) state.logs = [];
    // Adjacent duplicate guard: never spam identical entries within the same hour
    if (state.logs.length > 0 && state.logs[0].h === h && state.logs[0].text === text) {
      return false;
    }
    state.logs.unshift({ h, type, text });
    if (state.logs.length > 24) state.logs.pop();
    return true;
  }

  function createPetState(options = {}) {
    const {
      sp,
      mode = 'fairy',
      pityActive = false,
      done = [],
      coexDone = [],
      coexCgs,
      now = Date.now(),
      chapterId = chaptersMod.DEFAULT_CHAPTER_ID || 'island',
      rng = Math.random
    } = options;

    const isReal = (mode === 'real');
    // Fairy mode isolation: never spawn predator protagonists in fairy mode
    const safeSp = (!isReal && sp && sp.role === 'pred') ? speciesMod.SPECIES[0] : (sp || speciesMod.SPECIES[0]);
    const hiddenIsland = safeSp.role === 'pred'
      ? buildPredIsland(rng)
      : buildHiddenIsland(safeSp.id, done, coexDone, coexCgs, rng);
    const baseTarget = isReal
      ? (48 + Math.floor(rng() * 49))
      : (72 + Math.floor(rng() * 49));
    const targetHours = (!isReal && safeSp.role === 'small' && hiddenIsland.predId) ? baseTarget + 24 : baseTarget;
    const initFood = isReal ? (safeSp.role === 'pred' ? 62 : 68) : 72;

    return {
      chapterId: chaptersMod.normalizeChapterId ? chaptersMod.normalizeChapterId(chapterId) : 'island',
      id: safeSp.id,
      role: safeSp.role,
      bornAt: now,
      lastTickAt: now,
      targetHours,
      elapsedHours: 0,
      size: 1.0,
      food: initFood,
      mood: 'calm',
      weather: 'sun',
      stormActive: false,
      stormReliefHours: 0,
      scareLeftHours: 0,
      scarePred: '',
      hiddenIsland,
      encounter: null,
      listenLock: null,
      trait: dlgMod.TRAIT_KEYS[Math.floor(rng() * dlgMod.TRAIT_KEYS.length)],
      mode: isReal ? 'real' : 'fairy',
      pityActive: Boolean(isReal && pityActive),
      crisis: null,
      endOutcome: null,
      restLockSlot: -1,
      foodSum: initFood,
      foodSamples: 1,
      scareCount: 0,
      evolved: false,
      bubble: { icon: isReal ? '🦴' : '🌿', text: safeSp.startMsg },
      logs: [{ h: 0, type: 'normal', text: `第 1 天・${isReal ? '［真實生態］' : ''}${safeSp.name}踏上孤島：${safeSp.startMsg}` }],
      milestones: [{ h: 0, day: 1, kind: 'born', title: '踏上孤島', note: safeSp.startMsg, size: 1.0, spriteKey: safeSp.id, weather: 'sun', mood: 'calm' }]
    };
  }

  function stepSimulationHours(state, dh, opts = {}) {
    if (!state || dh <= 0) return { progressed: false };
    const rng = opts.rng || Math.random;
    const SPRITES = opts.SPRITES || (root.ISLAND_ART && root.ISLAND_ART.SPRITES) || {};
    const COEX_CGS = opts.COEX_CGS || fieldMod.COEX_META || (root.ISLAND_ART && root.ISLAND_ART.COEX_CGS) || {};
    const COEX_META = opts.COEX_META || fieldMod.COEX_META || {};
    const REAL_META = speciesMod.REAL_META;
    const specOf = speciesMod.specOf;
    const pairKey = speciesMod.pairKey;
    const msDeps = {
      SPRITES,
      COEX_META,
      REAL_META,
      ensurePredPrey: (hi) => ensurePredPrey(hi, rng),
      resolveSpriteKey: (st) => resolveSpriteKeyFor(st, SPRITES)
    };

    const sp = specOf(state.id);
    const prevSize = state.size;
    const prevFood = state.food;
    const prevElapsed = state.elapsedHours;
    const prevMsCount = msMod.ensureMilestonesFor(state, msDeps).length;

    state.elapsedHours = Math.min(state.targetHours, state.elapsedHours + dh);
    const actualDh = state.elapsedHours - prevElapsed;
    const progress = state.elapsedHours / state.targetHours;
    const isRealMode = (state.mode === 'real');

    // P1: Compute post-storm 6h relief multiplier BEFORE consuming relief hours
    const reliefInfo = stormMod.getReliefStepInfo(state, actualDh);

    if (state.scareLeftHours > 0 || (state.encounter && state.encounter.type === 'pred')) {
      const predDur = Math.max(
        state.scareLeftHours || 0,
        (state.encounter && state.encounter.type === 'pred') ? (state.encounter.hoursLeft || 0) : 0
      );
      const scareCovered = Math.min(actualDh, predDur > 0 ? predDur : actualDh);
      const calmAfter = Math.max(0, actualDh - scareCovered);
      const minLoss = reliefInfo.drainMultiplier < 1 ? 1 : 2;
      const scareLoss = Math.max(minLoss, scareCovered * (isRealMode ? 3.0 : 2.4) * reliefInfo.drainMultiplier);
      const baseDrift = state.pityActive ? 1.55 : (isRealMode ? 0.35 : 0.9);
      const calmGain = calmAfter > 0
        ? calmAfter * (baseDrift + (dlgMod.ensureTraitFor(state, rng).calmBonus || 0))
        : 0;
      state.food = clamp(Math.round(state.food - scareLoss + calmGain), 10, 100);
    } else if (state.role === 'pred') {
      const traitSave = (dlgMod.ensureTraitFor(state, rng).calmBonus || 0) * 0.40;
      const scarcityBoost = (!state.pityActive && progress >= 0.58) ? 0.95 : 0;
      const prevConserve = Math.max(0, state.conserveHours || 0);
      const conserveCovered = Math.min(actualDh, prevConserve);
      const conserveMul = actualDh > 0
        ? (conserveCovered * 0.5 + Math.max(0, actualDh - conserveCovered) * 1.0) / actualDh
        : 1.0;
      if (prevConserve > 0) state.conserveHours = Math.max(0, prevConserve - actualDh);
      const drain = (state.pityActive ? Math.max(0.35, 0.55 - traitSave * 0.5) : Math.max(0.75, 1.15 + scarcityBoost - traitSave)) * conserveMul * reliefInfo.drainMultiplier;
      const huntRate = (state.encounter && state.encounter.type === 'other')
        ? (state.pityActive ? 3.2 : (progress >= 0.58 ? 1.5 : 2.3))
        : 0;
      const huntCovered = (state.encounter && state.encounter.type === 'other')
        ? Math.min(actualDh, Math.max(0, state.encounter.hoursLeft || actualDh))
        : 0;
      state.food = clamp(Math.round(state.food + huntCovered * huntRate - actualDh * drain), 8, 100);
    } else if (isRealMode && state.crisis) {
      const crisisCovered = Math.min(actualDh, Math.max(0, state.crisis.hoursLeft || actualDh));
      const calmAfter = Math.max(0, actualDh - crisisCovered);
      const crisisLoss = Math.max(1, crisisCovered * 1.4 * reliefInfo.drainMultiplier);
      const baseDrift = state.pityActive ? 1.55 : 0.35;
      const calmGain = calmAfter > 0
        ? calmAfter * (baseDrift + (dlgMod.ensureTraitFor(state, rng).calmBonus || 0))
        : 0;
      state.food = clamp(Math.round(state.food - crisisLoss + calmGain), 10, 100);
    } else if (state.encounter && state.encounter.type === 'kin') {
      state.food = clamp(Math.round(state.food + Math.max(4, actualDh * (state.pityActive ? 2.6 : 1.8))), 10, 100);
    } else if (state.mood === 'sleep') {
      state.food = clamp(Math.round(state.food + Math.max(2, actualDh * (state.pityActive ? 2.0 : 1.2))), 10, 100);
    } else {
      const baseDrift = state.pityActive ? 1.55 : (isRealMode ? 0.35 : 0.9);
      state.food = clamp(Math.round(state.food + Math.max(isRealMode && !state.pityActive ? 0 : 1, actualDh * (baseDrift + (dlgMod.ensureTraitFor(state, rng).calmBonus || 0)))), 10, 100);
    }

    // Decrement post-storm relief buffer
    stormMod.consumeStormRelief(state, actualDh);

    // Real Ecology: visible & rescuable crisis warnings (blocked during P1 6h post-storm relief!)
    if (state.crisis) {
      state.crisis.hoursLeft = Math.max(0, state.crisis.hoursLeft - dh);
      if (state.crisis.hoursLeft === 0 || state.food >= 65) state.crisis = null;
    }
    if (isRealMode && !state.evolved && !state.crisis && !reliefInfo.blockNewCrisis && progress >= 0.22 && progress < 0.95) {
      if (!state.pityActive && state.food <= 38) {
        state.crisis = { kind: 'famine', hoursLeft: 10, label: state.role === 'pred' ? '獵物稀缺預警' : '資源荒年預警' };
        addDiaryTo(state, `⚠️ 危機預警：${state.crisis.label}！記得來「陪牠打個盹」或「仔細聽風聲」幫牠度過低谷。`, 'scare');
      } else if (!state.pityActive && rng() < Math.min(0.28, actualDh * 0.032)) {
        state.crisis = { kind: 'drought', hoursLeft: 9, label: state.role === 'pred' ? '氣溫驟降耗能' : '季節乾旱警報' };
        addDiaryTo(state, `⚠️ 危機預警：${state.crisis.label}出現，島上食物變少了。`, 'scare');
      }
    }
    state.foodSum = (state.foodSum || state.food) + state.food;
    state.foodSamples = (state.foodSamples || 1) + 1;

    const hiNow = state.hiddenIsland || {};
    const nSpecNow = hiNow.neighborId ? specOf(hiNow.neighborId) : null;

    // Dual-layer 1/10 Rule predator departure mid-journey
    if (sp.role !== 'pred' && hiNow.predId && !hiNow.predExtinct && !state.evolved && progress >= 0.65 && (rng() < Math.min(0.5, actualDh * 0.06) || progress >= 0.65)) {
      hiNow.predExtinct = true;
      hiNow.predSeen = true;
      hiNow.predExtinctAt = Math.min(state.elapsedHours, state.targetHours * 0.68);
      hiNow.sizeAtExtinct = state.size || 1.10;
      if (state.encounter && state.encounter.type === 'pred') state.encounter = null;
      if (state.listenLock && state.listenLock.type === 'pred') state.listenLock = null;
      state.scareLeftHours = 0;
      state.scarePred = '';
      addDiaryTo(state, `咦…好幾天沒聞到「${hiNow.predName}」的味道了，牠是不是因為找不到足夠的食物，已經離開這座島了？`, 'event');
      addDiaryTo(state, `📖 生態註記：因為 1/10 法則的能量傳遞損耗，高階掠食者「${hiNow.predName}」因能量攝取不足而滅絕／退出這座孤島。`, 'eco');
      msMod.addMilestoneFor(state, 'pred_extinct', `1/10 法則：${hiNow.predName}退場`, '掠食者因能量攝取不足離開孤島，島上壓力終於解除了。', { size: hiNow.sizeAtExtinct || state.size, spriteKey: sp.id, weather: 'sun', mood: 'calm' }, msDeps);
      if (sp.role === 'small') {
        addDiaryTo(state, `沒有天敵盯著之後，${sp.name}好像終於可以安心吃東西、身體也開始悄悄變大了…`, 'event');
      }
    }

    const isCoexRun = (sp.role === 'small' && nSpecNow && nSpecNow.role === 'small' && (!hiNow.predId || hiNow.predExtinct));

    if (sp.role === 'pred') {
      const thriveOffset = (state.food - 55) / 45 * 0.08;
      state.size = Number(clamp(1.0 + thriveOffset, 0.90, 1.08).toFixed(2));
    } else if (sp.role === 'large') {
      state.size = Number((1.0 - progress * 0.42).toFixed(2));
    } else if (hiNow.predId && !hiNow.predExtinct && progress < 1) {
      state.size = Number((1.0 + Math.min(progress / 0.65, 1) * 0.14).toFixed(2));
    } else if (hiNow.predId && hiNow.predExtinct) {
      const targetMax = isCoexRun ? 1.22 : 1.56;
      const baseSz = Number(hiNow.sizeAtExtinct || 1.12);
      const extAt = Number(hiNow.predExtinctAt || state.targetHours * 0.55);
      const postProg = clamp((state.elapsedHours - extAt) / Math.max(8, state.targetHours - extAt), 0, 1);
      const eased = 1 - Math.pow(1 - postProg, 1.45);
      state.size = Number((baseSz + eased * (targetMax - baseSz)).toFixed(2));
    } else if (isCoexRun) {
      state.size = Number((1.0 + progress * 0.22).toFixed(2));
    } else {
      state.size = Number((1.0 + progress * 0.56).toFixed(2));
    }

    if (sp.role === 'large' && state.size <= 0.85 && prevSize > 0.85) {
      msMod.addMilestoneFor(state, 'dwarf_start', '變小了！解鎖躲花叢', `體型縮小至 ${Math.round(state.size * 100)}%，已經能藏進固定大小的花叢後面了。`, { spriteKey: `${sp.id}_dwarf`, weather: 'sun', mood: 'calm' }, msDeps);
    }
    if (sp.role === 'small' && state.size >= 1.25 && prevSize < 1.25) {
      msMod.addMilestoneFor(state, 'giant_start', '開始明顯長大囉', `體型來到 ${Math.round(state.size * 100)}%，花叢對牠來說越來越矮了。`, { spriteKey: `${sp.id}_giant`, weather: 'sun', mood: 'calm' }, msDeps);
    }

    // Hidden-ecosystem encounter engine
    if (!state.hiddenIsland) state.hiddenIsland = buildHiddenIsland(sp.id, opts.done || [], opts.coexDone || [], COEX_CGS, rng);
    if (state.encounter && !(state.evolved && state.encounter.type === 'pred')) {
      state.encounter.hoursLeft = Math.max(0, state.encounter.hoursLeft - dh);
      if (state.encounter.hoursLeft === 0) {
        if (state.encounter.type === 'pred') {
          addDiaryTo(state, `呼…遠方那隻「${state.encounter.name}」已經走遠了，終於可以鬆一口氣！`, 'event');
          clearPredScareFor(state);
        }
        state.encounter = null;
      }
    }
    if (state.scareLeftHours > 0) {
      state.scareLeftHours = Math.max(0, state.scareLeftHours - dh);
    }
    if (hiNow.predExtinct || !hiNow.predId || (state.encounter && state.encounter.type !== 'pred')) {
      clearPredScareFor(state);
      if ((hiNow.predExtinct || !hiNow.predId) && state.encounter && state.encounter.type === 'pred') state.encounter = null;
    }

    const encRate = (state.pityActive && sp.role === 'pred') ? 0.22 : (state.pityActive ? 0.12 : 0.08);
    if (!state.encounter && !state.evolved && rng() < Math.min(state.pityActive ? 0.92 : 0.65, actualDh * encRate)) {
      const hi = state.hiddenIsland;
      const roll = rng();
      if (progress < 0.48) {
        if (sp.role === 'pred' && state.pityActive) {
          const prey = pickPredPrey(hi, true, rng); clearPredScareFor(state);
          state.encounter = { type: 'other', id: prey.id, name: prey.name, hoursLeft: 9 };
          addDiaryTo(state, `🔥 豐年好機會！草坡上出現了「${prey.name}」，${sp.name}精神滿滿地壓低身子！`, 'event');
          msMod.addMilestoneFor(state, prey.tier === 'large' ? 'prey_large_first' : 'prey_small_first', `鎖定${prey.tier === 'large' ? '大型' : '小型'}獵物「${prey.name}」`, `終於找到可追捕的${prey.tier === 'large' ? '大型' : '小型'}獵物，生存多了一份保障！`, { spriteKey: SPRITES[`${sp.id}_hunt`] ? `${sp.id}_hunt` : sp.id, weather: 'sun', mood: 'calm' }, msDeps);
        } else if (hi.predId && !hi.predExtinct && roll < (state.pityActive ? 0.22 : 0.58)) {
          hi.predSeen = true; state.encounter = { type: 'pred', id: hi.predId, name: hi.predName, hoursLeft: 3 };
          state.scarePred = hi.predName;
          state.scareLeftHours = 3;
          state.food = clamp(state.food - Math.max(6, Math.round((14 + (dlgMod.ensureTraitFor(state, rng).scareDelta || 0)) * reliefInfo.drainMultiplier)), 15, 100);
          state.scareCount = (state.scareCount || 0) + 1;
          const rx1 = dlgMod.getPredReaction(sp, state.size, hi.predName, 'first');
          addDiaryTo(state, rx1.text, 'scare');
          msMod.addMilestoneFor(state, 'pred_first', `初遇天敵「${hi.predName}」`, rx1.text, { spriteKey: msMod.alertSpriteFor(sp, SPRITES), weather: 'rain', mood: 'nervous' }, msDeps);
        } else {
          clearPredScareFor(state);
          if (sp.role === 'pred') {
            const prey = pickPredPrey(hi, true, rng);
            state.encounter = { type: 'other', id: prey.id, name: prey.name, hoursLeft: 8 };
            addDiaryTo(state, `🔥 鎖定獵物！草坡上出現了「${prey.name}」，${sp.name}壓低身體盯緊前方！`, 'event');
            msMod.addMilestoneFor(state, prey.tier === 'large' ? 'prey_large_first' : 'prey_small_first', `鎖定${prey.tier === 'large' ? '大型' : '小型'}獵物「${prey.name}」`, `發現可追捕的${prey.tier === 'large' ? '大型' : '小型'}獵物，生存終於多了一份保障！`, { spriteKey: SPRITES[`${sp.id}_hunt`] ? `${sp.id}_hunt` : sp.id, weather: 'sun', mood: 'calm' }, msDeps);
          } else {
            hi.neighborSeen = true;
            state.encounter = { type: 'other', id: hi.neighborId, name: hi.neighborName, hoursLeft: 8 };
            addDiaryTo(state, `咦！遠遠看到一隻「${hi.neighborName}」路過草坡耶，不知道牠是不是也剛到這裡？`, 'event');
            msMod.addMilestoneFor(state, 'neighbor_first', `發現鄰居「${hi.neighborName}」`, '原來這座孤島上還有另一位住民一起生活。', { spriteKey: msMod.calmSpriteFor(sp, state.size, SPRITES), weather: 'sun', mood: 'calm' }, msDeps);
          }
        }
      } else {
        if (roll < 0.62) {
          clearPredScareFor(state);
          state.encounter = { type: 'kin', id: sp.id, name: sp.name, hoursLeft: 10 };
          state.food = clamp(state.food + 12, 15, 100);
          const kinLine = sp.role === 'large'
            ? `哇！！竟然遇見另一隻「${sp.name}」夥伴了！我們兩隻都縮成一樣可愛的迷你體型耶！`
            : `好開心！終於遇見同類「${sp.name}」了，大家一起在草地上曬太陽，一點都不孤單～`;
          addDiaryTo(state, kinLine, 'event');
          msMod.addMilestoneFor(state, 'kin_first', `遇見同類「${sp.name}」`, sp.role === 'pred' ? '在草坡另一頭遇見同樣守護孤島的夥伴，體力能量也穩了不少！' : '在草坡另一頭遇見夥伴，自在安心度大大提升！', { spriteKey: msMod.calmSpriteFor(sp, state.size, SPRITES), weather: 'dusk', mood: 'calm' }, msDeps);
        } else if (hi.predId && !hi.predExtinct && roll < 0.80) {
          hi.predSeen = true; state.encounter = { type: 'pred', id: hi.predId, name: hi.predName, hoursLeft: 3 };
          state.scarePred = hi.predName;
          state.scareLeftHours = 3;
          state.food = clamp(state.food - Math.max(5, Math.round(10 * reliefInfo.drainMultiplier)), 15, 100);
          state.scareCount = (state.scareCount || 0) + 1;
          const rxLate = dlgMod.getPredReaction(sp, state.size, hi.predName, 'again');
          addDiaryTo(state, rxLate.text, 'scare');
          msMod.addMilestoneFor(state, 'pred_first', `初遇天敵「${hi.predName}」`, rxLate.text, { spriteKey: msMod.alertSpriteFor(sp, SPRITES), weather: 'rain', mood: 'nervous' }, msDeps);
        } else {
          clearPredScareFor(state);
          if (sp.role === 'pred') {
            const prey = pickPredPrey(hi, true, rng);
            state.encounter = { type: 'other', id: prey.id, name: prey.name, hoursLeft: 8 };
            addDiaryTo(state, `🔥 再次聞到「${prey.name}」的蹤跡！${sp.name}眼神銳利地鎖定目標，準備補充滿滿能量！`, 'event');
            msMod.addMilestoneFor(state, prey.tier === 'large' ? 'prey_large_first' : 'prey_small_first', `鎖定${prey.tier === 'large' ? '大型' : '小型'}獵物「${prey.name}」`, `發現可追捕的${prey.tier === 'large' ? '大型' : '小型'}獵物，生存終於多了一份保障！`, { spriteKey: SPRITES[`${sp.id}_hunt`] ? `${sp.id}_hunt` : sp.id, weather: 'sun', mood: 'calm' }, msDeps);
          } else {
            hi.neighborSeen = true;
            state.encounter = { type: 'other', id: hi.neighborId, name: hi.neighborName, hoursLeft: 8 };
            addDiaryTo(state, `又遇見島上的老鄰居「${hi.neighborName}」囉，我們點點頭就各自去啃草了。`, 'event');
            msMod.addMilestoneFor(state, 'neighbor_first', `發現鄰居「${hi.neighborName}」`, '原來這座孤島上還有另一位住民一起生活。', { spriteKey: msMod.calmSpriteFor(sp, state.size, SPRITES), weather: 'sun', mood: 'calm' }, msDeps);
          }
        }
      }
    }

    // Keep storm state & P1 relief synced after food updates
    stormMod.syncStormStateFor(state);

    // Visual mood
    if (state.scareLeftHours > 0) {
      state.mood = 'nervous';
    } else if (sp.role === 'large' && state.size <= 0.78) {
      state.mood = 'sleep';
    } else if (state.evolved || progress >= 1) {
      state.mood = 'final';
    } else {
      state.mood = 'calm';
    }

    // Subtle sky mood
    if (state.scareLeftHours > 0) state.weather = 'rain';
    else if (state.food <= 40 || state.mood === 'sleep') state.weather = 'dusk';
    else state.weather = 'sun';

    const thought = dlgMod.pickInnerThoughtFor(state, sp, prevSize, progress, rng);
    state.bubble = thought;
    if (actualDh >= 6) {
      addDiaryTo(state, thought.text, state.mood === 'nervous' ? 'scare' : 'normal');
    }

    // Reached 100% real-time evolution
    if (!state.evolved && progress >= 1) {
      state.evolved = true;
      state.encounter = null;
      state.scareLeftHours = 0;
      state.scarePred = '';
      state.stormActive = false;
      state.stormReliefHours = 0;
      const avgFood = state.foodSamples ? (state.foodSum / state.foodSamples) : state.food;
      const isRealEnd = (state.mode === 'real');
      const hiEnd = state.hiddenIsland || {};
      const nEnd = hiEnd.neighborId ? specOf(hiEnd.neighborId) : null;

      if (isRealEnd) {
        const pityGuaranteed = Boolean(state.pityActive);
        let failChance = 0;
        if (state.food >= 60 && !state.crisis) {
          failChance = 0;
        } else if (state.food <= 28) {
          failChance = 1.0;
        } else if (state.food < 42) {
          failChance = sp.role === 'pred' ? 0.85 : 0.72;
          if (state.crisis) failChance = Math.min(0.95, failChance + 0.10);
        } else {
          failChance = sp.role === 'pred' ? 0.30 : 0.22;
          if (state.crisis) failChance += 0.18;
        }
        const failed = !pityGuaranteed && (failChance > 0) && (rng() < failChance);

        if (failed) {
          const isSilent = (sp.role !== 'pred' && avgFood < 38) || (!pityGuaranteed && rng() < (avgFood < 45 ? 0.26 : 0.10));
          const endKey = isSilent ? 'silent_island' : (sp.role === 'pred' ? 'be_pred' : (sp.role === 'large' ? 'be_large' : 'be_small'));
          state.endOutcome = { type: isSilent ? 'silent' : 'be', key: endKey };
          state.mood = 'sleep';
          state.weather = 'dusk';
          state.bubble = dlgMod.getBeFarewellBubble(sp, endKey);
          const meta = REAL_META[endKey];
          addDiaryTo(state, `${meta.badge}：${meta.title}（已收錄進真實生態手記，下一輪將啟動溫柔保底！）`, 'event');
          msMod.addMilestoneFor(state, 'evolved', `${meta.title}`, meta.desc, { spriteKey: sp.id, weather: 'dusk', mood: 'sleep' }, msDeps);
          return { progressed: true, actualDh, prevFood, prevSize, prevMsCount, thought, ending: { kind: 'real_be', key: endKey } };
        } else if (sp.role === 'pred') {
          state.food = 100;
          state.mood = 'final';
          state.endOutcome = { type: 'he', key: sp.id };
          const meta = REAL_META[sp.id];
          addDiaryTo(state, `🏆 真實生態奇蹟存活！解鎖「${meta.title}」！`, 'event');
          msMod.addMilestoneFor(state, 'evolved', `奇蹟存活：${sp.finalName}`, '跨越 1/10 法則考驗，解鎖專屬 CG。', { spriteKey: sp.id, weather: 'final', mood: 'final' }, msDeps);
          return { progressed: true, actualDh, prevFood, prevSize, prevMsCount, thought, ending: { kind: 'real_pred_he', key: sp.id } };
        }
      }

      state.food = 100;
      state.mood = sp.role === 'large' ? 'sleep' : 'final';
      const coexKey = (sp.role === 'small' && nEnd && nEnd.role === 'small' && (!hiEnd.predId || hiEnd.predExtinct))
        ? pairKey(sp.id, nEnd.id) : null;
      if (coexKey && COEX_CGS[coexKey]) {
        hiEnd.neighborSeen = true;
        state.endOutcome = { type: 'coex', key: coexKey };
        addDiaryTo(state, `🤝 和平共存結局！因與「${nEnd.name}」共享資源，雙方都沒有長到最大，解鎖專屬雙人 CG「${COEX_META[coexKey].title}」！`, 'event');
        msMod.addMilestoneFor(state, 'evolved', `和平共存結局：${COEX_META[coexKey].title}`, `與「${nEnd.name}」分享資源，體型停在約 ${Math.round(state.size * 100)}%。`, { spriteKey: sp.id, weather: 'final', mood: 'final' }, msDeps);
        return { progressed: true, actualDh, prevFood, prevSize, prevMsCount, thought, ending: { kind: 'coex', key: coexKey, realSurvived: isRealEnd } };
      } else {
        state.endOutcome = { type: 'he', key: sp.id };
        addDiaryTo(state, `🏆 完成 ${Math.round(state.targetHours / 24 * 10) / 10} 天演化！變身成為「${sp.finalName}」，解鎖專屬華麗 CG！`, 'event');
        msMod.addMilestoneFor(state, 'evolved', `演化結局：${sp.finalName}`, `歷時約 ${Math.round(state.elapsedHours)} 小時，解鎖「${sp.cgTitle}」專屬 CG。`, {
          spriteKey: sp.role === 'large' ? (SPRITES[`${sp.id}_dwarf`] ? `${sp.id}_dwarf` : sp.id) : (SPRITES[`${sp.id}_giant`] ? `${sp.id}_giant` : sp.id),
          weather: 'final', mood: 'final'
        }, msDeps);
        return { progressed: true, actualDh, prevFood, prevSize, prevMsCount, thought, ending: { kind: 'solo_he', key: sp.id, realSurvived: isRealEnd } };
      }
    }

    return { progressed: true, actualDh, prevFood, prevSize, prevMsCount, thought, ending: null };
  }

  const exp = {
    clamp,
    getUncollectedEndingsFor,
    buildPredIsland,
    ensurePredPrey,
    pickPredPrey,
    buildHiddenIsland,
    isPredEncounterActiveFor,
    clearPredScareFor,
    resolveSpriteKeyFor,
    addDiaryTo,
    createPetState,
    stepSimulationHours
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
