/* UI Controller & Event Wiring for Island Diary (Silent Storybook PWA) */
(function (root) {
  if (typeof document === 'undefined') return;

  const D = root.IslandDiary || {};
  const ART = root.ISLAND_ART || {};

  const SPRITES = ART.SPRITES || {};
  const CGS = ART.CGS || {};
  const COEX_CGS = ART.COEX_CGS || {};
  const REAL_CGS = ART.REAL_CGS || {};
  const AUTHOR_AVATAR = ART.AUTHOR_AVATAR || '';

  const {
    APP_VERSION,
    SPECIES,
    PRED_SPECIES,
    REAL_META,
    COEX_META,
    SOLO_FIELD_NOTES,
    COEX_FIELD_NOTES,
    REAL_FIELD_NOTES,
    pairKey,
    allSpeciesList,
    specOf,
    ensureTraitFor,
    canHideInBush,
    getBeFarewellBubble,
    getPredReaction,
    pickInnerThoughtFor,
    loadDone,
    saveDone,
    loadCoexDone,
    saveCoexDone,
    loadRealLog,
    saveRealLog,
    loadPity,
    savePity,
    loadPetState,
    savePetState,
    removePetState,
    exportBackupCode,
    parseBackupCode,
    importBackupCode,
    syncStormStateFor,
    getStormNapsNeededFor,
    isStormReliefActive,
    calmSpriteFor,
    alertSpriteFor,
    ensureMilestonesFor,
    addMilestoneFor,
    isCurrentPreyLargeFor,
    getMinigameTypeForEncounter,
    generateBushPositions,
    getTraitMgPerks,
    clamp,
    getUncollectedEndingsFor,
    ensurePredPrey,
    pickPredPrey,
    buildHiddenIsland,
    isPredEncounterActiveFor,
    clearPredScareFor,
    resolveSpriteKeyFor,
    addDiaryTo,
    createPetState,
    stepSimulationHours
  } = D;

  let state = null;
  let gameMode = 'fairy'; // 'fairy' | 'real'
  let pickMode = 'random';
  let selectedId = null;

  // DOM refs
  const introScreen = document.getElementById('introScreen');
  const petScreen = document.getElementById('petScreen');
  const speciesGrid = document.getElementById('speciesGrid');
  const btnStart = document.getElementById('btnStart');
  const btnAlbum = document.getElementById('btnAlbum');
  const btnSwitch = document.getElementById('btnSwitch');
  const btnIslandInfo = document.getElementById('btnIslandInfo');
  const islandModal = document.getElementById('islandModal');
  const btnCloseIsland = document.getElementById('btnCloseIsland');
  const islandResList = document.getElementById('islandResList');
  const petWrap = document.getElementById('petWrap');
  const bushFront = document.getElementById('bushFront');
  const soloAlbumTitle = document.getElementById('soloAlbumTitle');
  const coexAlbumTitle = document.getElementById('coexAlbumTitle');
  const realAlbumTitle = document.getElementById('realAlbumTitle');
  const realAlbumGrid = document.getElementById('realAlbumGrid');
  const roleTabs = document.getElementById('roleTabs');
  const tabRolePred = document.getElementById('tabRolePred');
  const introEmoji = document.getElementById('introEmoji');
  const introTitle = document.getElementById('introTitle');
  const introDesc = document.getElementById('introDesc');
  const pityBanner = document.getElementById('pityBanner');
  const modePill = document.getElementById('modePill');
  const coexAlbumGrid = document.getElementById('coexAlbumGrid');
  const stagePill = document.getElementById('stagePill');
  const statePill = document.getElementById('statePill');
  const traitPill = document.getElementById('traitPill');
  const stageScene = document.getElementById('stageScene');
  const rainLayer = document.getElementById('rainLayer');
  const stormRainLayer = document.getElementById('stormRainLayer');
  const lightningLayer = document.getElementById('lightningLayer');
  const stormFlash = document.getElementById('stormFlash');
  const petImg = document.getElementById('petImg');
  const petShadow = document.getElementById('petShadow');
  const sleepZ = document.getElementById('sleepZ');
  const cameoWrap = document.getElementById('cameoWrap');
  const cameoImg = document.getElementById('cameoImg');
  const cameoTag = document.getElementById('cameoTag');
  const thoughtBox = document.getElementById('thoughtBox');
  const thoughtIcon = document.getElementById('thoughtIcon');
  const thoughtName = document.getElementById('thoughtName');
  const thoughtText = document.getElementById('thoughtText');
  const valSize = document.getElementById('valSize');
  const barSize = document.getElementById('barSize');
  const valFood = document.getElementById('valFood');
  const barFood = document.getElementById('barFood');
  const evoTitle = document.getElementById('evoTitle');
  const evoPct = document.getElementById('evoPct');
  const barEvo = document.getElementById('barEvo');
  const evoElapsed = document.getElementById('evoElapsed');
  const evoRemain = document.getElementById('evoRemain');
  const diaryList = document.getElementById('diaryList');
  const cgModal = document.getElementById('cgModal');
  const cgBadge = document.getElementById('cgBadge');
  const cgImg = document.getElementById('cgImg');
  const cgTitle = document.getElementById('cgTitle');
  const cgDesc = document.getElementById('cgDesc');
  const cgStats = document.getElementById('cgStats');
  const btnCgKeep = document.getElementById('btnCgKeep');
  const btnCgNext = document.getElementById('btnCgNext');
  const albumModal = document.getElementById('albumModal');
  const albumGrid = document.getElementById('albumGrid');
  const btnCloseAlbum = document.getElementById('btnCloseAlbum');
  const offlineModal = document.getElementById('offlineModal');
  const offTitle = document.getElementById('offTitle');
  const offBody = document.getElementById('offBody');
  const btnCloseOffline = document.getElementById('btnCloseOffline');
  const btnHelp = document.getElementById('btnHelp');
  const helpModal = document.getElementById('helpModal');
  const btnCloseHelp = document.getElementById('btnCloseHelp');
  const toastEl = document.getElementById('toast');
  const tabDiaryAll = document.getElementById('tabDiaryAll');
  const tabDiaryMs = document.getElementById('tabDiaryMs');
  const msPanel = document.getElementById('msPanel');
  const msList = document.getElementById('msList');
  const msCountText = document.getElementById('msCountText');
  const btnOpenRecap = document.getElementById('btnOpenRecap');
  const btnCgRecap = document.getElementById('btnCgRecap');
  const offMsBox = document.getElementById('offMsBox');
  const recapModal = document.getElementById('recapModal');
  const btnCloseRecap = document.getElementById('btnCloseRecap');
  const recapDots = document.getElementById('recapDots');
  const recapStage = document.getElementById('recapStage');
  const recapDayPill = document.getElementById('recapDayPill');
  const recapSizePill = document.getElementById('recapSizePill');
  const recapPet = document.getElementById('recapPet');
  const recapCapTitle = document.getElementById('recapCapTitle');
  const recapCapNote = document.getElementById('recapCapNote');
  const btnRecapPrev = document.getElementById('btnRecapPrev');
  const btnRecapPlay = document.getElementById('btnRecapPlay');
  const btnRecapNext = document.getElementById('btnRecapNext');

  // P0 Backup DOM refs
  const btnExportBackup = document.getElementById('btnExportBackup');
  const btnToggleImport = document.getElementById('btnToggleImport');
  const exportBackupPanel = document.getElementById('exportBackupPanel');
  const exportBackupText = document.getElementById('exportBackupText');
  const exportBackupStatus = document.getElementById('exportBackupStatus');
  const importBackupPanel = document.getElementById('importBackupPanel');
  const importBackupText = document.getElementById('importBackupText');
  const btnPreviewImport = document.getElementById('btnPreviewImport');
  const btnCancelImport = document.getElementById('btnCancelImport');
  const importBackupPreview = document.getElementById('importBackupPreview');
  const btnConfirmImport = document.getElementById('btnConfirmImport');
  const importBackupStatus = document.getElementById('importBackupStatus');
  let pendingImportCode = null;

  // Populate author avatar from external art bundle & show version badge
  const authorAvatarImg = document.getElementById('authorAvatarImg');
  if (authorAvatarImg && AUTHOR_AVATAR) {
    authorAvatarImg.src = AUTHOR_AVATAR;
  }
  const brandSubEl = document.querySelector('.brand small');
  if (brandSubEl && APP_VERSION) {
    brandSubEl.textContent = `陪一隻小動物，走過真實生態的演化旅程・${APP_VERSION}`;
  }

  let diaryTab = 'all';
  let recapIdx = 0;
  let recapPlaying = true;
  let recapTimer = null;

  function setCgFieldNote(text, label = '📖 真實生態檔案') {
    const el = document.getElementById('cgFieldNote');
    if (!el) return;
    if (!text) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.innerHTML = `<strong>${label}</strong>${text}`;
    el.classList.remove('hidden');
  }

  function updateAlbumBadge() {
    const total = loadDone().length + loadCoexDone().length + loadRealLog().unlocked.length;
    btnAlbum.textContent = `🖼️ CG ${total}/21`;
  }

  function markDone(id) {
    const a = loadDone();
    if (!a.includes(id)) { a.push(id); saveDone(a); }
    updateAlbumBadge();
  }

  function markCoexDone(key) {
    const a = loadCoexDone();
    if (!a.includes(key)) { a.push(key); saveCoexDone(a); }
    updateAlbumBadge();
  }

  function markRealUnlocked(key) {
    const log = loadRealLog();
    if (!log.unlocked.includes(key)) { log.unlocked.push(key); saveRealLog(log); }
    updateAlbumBadge();
  }

  function markRealSpeciesHe(id) {
    const log = loadRealLog();
    if (!log.speciesHe.includes(id)) { log.speciesHe.push(id); saveRealLog(log); }
    updateAlbumBadge();
  }

  function saveState() {
    savePetState(state);
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function ensureTrait() {
    return ensureTraitFor(state);
  }

  function syncStormState() {
    return syncStormStateFor(state);
  }

  function getStormNapsNeeded() {
    return getStormNapsNeededFor(state);
  }

  function resolveSpriteKey() {
    return resolveSpriteKeyFor(state, SPRITES);
  }

  function getMsDeps() {
    return {
      SPRITES,
      COEX_META,
      REAL_META,
      ensurePredPrey,
      resolveSpriteKey: (st) => resolveSpriteKeyFor(st, SPRITES)
    };
  }

  function ensureMilestones() {
    return ensureMilestonesFor(state, getMsDeps());
  }

  function addMilestone(kind, title, note, opts = {}) {
    return addMilestoneFor(state, kind, title, note, opts, getMsDeps());
  }

  function addDiary(text, type = 'normal') {
    addDiaryTo(state, text, type);
  }

  function renderIntro() {
    introScreen.classList.remove('hidden');
    petScreen.classList.add('hidden');
    btnSwitch.classList.add('hidden');
    btnIslandInfo.classList.add('hidden');
    updateAlbumBadge();
    const isReal = (gameMode === 'real');
    document.querySelectorAll('.mode-pill').forEach((b) => b.classList.toggle('active', b.dataset.gameMode === gameMode));
    roleTabs.classList.toggle('has-pred', isReal);
    tabRolePred.classList.toggle('hidden', !isReal);
    if (!isReal && pickMode === 'pred') {
      pickMode = 'random';
      selectedId = null;
      document.querySelectorAll('.role-tab').forEach((b) => b.classList.toggle('active', b.dataset.mode === 'random'));
    }
    const pity = loadPity();
    pityBanner.classList.toggle('hidden', !(isReal && pity.lastWasBe));
    if (isReal) {
      introEmoji.textContent = '🦴';
      introTitle.textContent = '真實生態模式・孤島生存挑戰';
      introDesc.innerHTML = '節奏加快至 <b>2～4 天</b>，開放 <b>島狐／孤狼／島雕</b> 三隻掠食者主角！附帶<b>危機預警</b>與<b>連敗保底</b>，退場也會收錄進專屬生態手記。';
      btnStart.textContent = '🦴 踏入真實孤島';
    } else {
      introEmoji.textContent = '🥚';
      introTitle.textContent = '今天想當哪一隻孤島住民？';
      introDesc.innerHTML = '取材自真實生態的<b>「島嶼法則」</b>：在有限資源與天敵消長間，陪伴一隻小動物生活 <b>3～6 天（真實時間）</b>，見證牠變迷你、長大，或是解鎖<b>「和平共存」</b>雙人結局！';
      btnStart.textContent = '🌱 開始陪牠生活';
    }
    const done = loadDone();
    const coexDone = loadCoexDone();
    const realLog = loadRealLog();
    const sourceList = isReal ? allSpeciesList() : SPECIES;
    const pool = sourceList.filter((s) => (pickMode === 'random' ? true : s.role === pickMode));
    speciesGrid.innerHTML = pool.map((s) => {
      const isCleared = isReal
        ? (realLog.speciesHe.includes(s.id) || (s.role === 'pred' && realLog.unlocked.includes(s.id)))
        : (getUncollectedEndingsFor(s, done, coexDone, COEX_CGS).length === 0);
      return `
      <button type="button" class="sp-pick ${selectedId === s.id ? 'active' : ''} ${isCleared ? 'done' : ''}" data-sid="${s.id}">
        <img src="${SPRITES[s.id]}" alt="${s.name}" />
        <span>${s.name}</span>
      </button>
    `;
    }).join('');
    speciesGrid.querySelectorAll('.sp-pick').forEach((el) => {
      el.addEventListener('click', () => {
        selectedId = el.dataset.sid;
        renderIntro();
      });
    });
  }

  function pickRandomUncompleted() {
    if (gameMode === 'real') {
      const realLog = loadRealLog();
      const allList = allSpeciesList();
      const basePool = allList.filter((s) => (pickMode === 'random' ? true : s.role === pickMode));
      const pending = basePool.filter((s) => !realLog.speciesHe.includes(s.id));
      if (pending.length > 0) {
        const weighted = [];
        pending.forEach((s) => {
          const w = (s.role === 'pred' && !realLog.unlocked.includes(s.id)) ? 3 : 1;
          for (let i = 0; i < w; i++) weighted.push(s);
        });
        return weighted[Math.floor(Math.random() * weighted.length)];
      }
      return basePool[Math.floor(Math.random() * basePool.length)];
    }
    const done = loadDone();
    const coexDone = loadCoexDone();
    const allPending = SPECIES.filter((s) => getUncollectedEndingsFor(s, done, coexDone, COEX_CGS).length > 0);
    let pool = allPending.filter((s) => (pickMode === 'random' ? true : s.role === pickMode));
    if (pool.length === 0) {
      if (allPending.length === 0) {
        showToast('全部 14 張華麗 CG 都收集完囉！相簿已永久保留，歡迎自由重遊～');
      }
      pool = SPECIES.filter((s) => (pickMode === 'random' ? true : s.role === pickMode));
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function startPet(idOverride = null) {
    const sp = idOverride ? specOf(idOverride) : (selectedId ? specOf(selectedId) : pickRandomUncompleted());
    const isReal = (gameMode === 'real');
    const pityNow = loadPity();
    state = createPetState({
      sp,
      mode: isReal ? 'real' : 'fairy',
      pityActive: pityNow.lastWasBe,
      done: loadDone(),
      coexDone: loadCoexDone(),
      coexCgs: COEX_CGS
    });
    const bornTr = ensureTrait();
    showToast(`${isReal ? '［真實生態］' : ''}這隻「${bornTr.icon} ${bornTr.name}」的${sp.name}踏上孤島囉！`);
    saveState();
    renderPet(true);
  }

  function renderRecapFrame() {
    if (!state) return;
    const sp = specOf(state.id);
    const list = ensureMilestones();
    if (!list.length) return;
    recapIdx = clamp(recapIdx, 0, list.length - 1);
    const m = list[recapIdx];
    recapDayPill.textContent = `第 ${m.day} 天・${Math.round(m.h)}h`;
    recapSizePill.textContent = `體型 ${Math.round(m.size * 100)}%`;
    recapCapTitle.textContent = m.title;
    recapCapNote.textContent = m.note;
    recapStage.className = 'recap-stage ' + ((m.kind === 'evolved' && m.weather !== 'dusk') ? 'final' : (m.weather === 'rain' ? 'rain' : (m.weather === 'dusk' ? 'dusk' : '')));
    recapPet.src = SPRITES[m.spriteKey] || SPRITES[sp.id];
    const basePx = sp.role === 'pred' ? 110 : sp.role === 'large' ? 116 : 58;
    const px = Math.round(clamp(basePx * m.size, 52, 138));
    recapPet.style.width = `${px}px`;
    recapPet.style.height = `${px}px`;
    recapPet.classList.toggle('hiding', m.kind === 'pred_first' && canHideInBush(sp, m.size));
    const isRecapBeEnd = (m.kind === 'evolved') && (
      (state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent')) ||
      (m.weather === 'dusk' && m.mood === 'sleep')
    );
    recapPet.style.opacity = isRecapBeEnd ? '0' : '1';
    recapPet.classList.toggle('eagle-air', !isRecapBeEnd && m.spriteKey === 'eagle_hunt');
    recapDots.innerHTML = list.map((_, i) =>
      `<button type="button" class="recap-dot ${i === recapIdx ? 'active' : ''}" data-ri="${i}" aria-label="第 ${i + 1} 幕"></button>`
    ).join('');
    recapDots.querySelectorAll('.recap-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        recapIdx = Number(btn.dataset.ri);
        renderRecapFrame();
      });
    });
    btnRecapPlay.textContent = recapPlaying ? '⏸ 暫停' : '▶ 播放';
  }

  function stopRecapTimer() {
    if (recapTimer) { clearInterval(recapTimer); recapTimer = null; }
  }

  function startRecapTimer() {
    stopRecapTimer();
    recapTimer = setInterval(() => {
      if (!recapPlaying || !state) return;
      const list = ensureMilestones();
      if (recapIdx < list.length - 1) {
        recapIdx += 1;
        renderRecapFrame();
      } else {
        recapPlaying = false;
        stopRecapTimer();
        btnRecapPlay.textContent = '↻ 重播';
      }
    }, 2300);
  }

  function openRecapModal() {
    if (!state) return;
    ensureMilestones();
    recapIdx = 0;
    recapPlaying = true;
    recapModal.classList.add('open');
    renderRecapFrame();
    startRecapTimer();
  }

  function advanceHours(dh, fromOffline = false) {
    if (!state || dh <= 0) return;
    const sp = specOf(state.id);
    const res = stepSimulationHours(state, dh, {
      SPRITES,
      COEX_CGS,
      COEX_META,
      done: loadDone(),
      coexDone: loadCoexDone()
    });
    if (!res || !res.progressed) return;

    if (res.ending) {
      if (res.ending.kind === 'real_be') {
        markRealUnlocked(res.ending.key);
        savePity(true);
        saveState();
        renderPet(true);
        openRealCgModal(res.ending.key, true);
        return;
      }
      if (res.ending.kind === 'real_pred_he') {
        markRealUnlocked(res.ending.key);
        markRealSpeciesHe(res.ending.key);
        savePity(false);
        saveState();
        renderPet(true);
        openRealCgModal(res.ending.key, true);
        return;
      }
      if (res.ending.realSurvived) {
        markRealSpeciesHe(sp.id);
        savePity(false);
      }
      if (res.ending.kind === 'coex') {
        markCoexDone(res.ending.key);
        saveState();
        renderPet(true);
        openCoexCgModal(res.ending.key, true);
        return;
      }
      if (res.ending.kind === 'solo_he') {
        markDone(sp.id);
        saveState();
        renderPet(true);
        openCgModal(sp, true);
        return;
      }
    }

    saveState();
    if (fromOffline && res.actualDh >= 2) {
      const hrs = Math.round(res.actualDh);
      const allMs = ensureMilestones();
      const newMs = allMs.slice(res.prevMsCount);
      offTitle.textContent = `你離開了約 ${hrs} 小時`;
      const dFood = state.food - res.prevFood;
      const dFoodStr = dFood > 0 ? `+${dFood}%` : dFood < 0 ? `${dFood}%` : '±0%';
      let offLead = '';
      if (sp.role === 'pred') {
        if (state.food >= 70) offLead = `這段時間成功守住體力！飽足與能量 ${res.prevFood}% → ${state.food}%（${dFoodStr}）。`;
        else if (state.food >= 40) offLead = `又平安撐過一段時間了，飽足與能量 ${res.prevFood}% → ${state.food}%（${dFoodStr}）。`;
        else offLead = `險險熬過來了…體力消耗不少，飽足與能量 ${res.prevFood}% → ${state.food}%（${dFoodStr}）。`;
      } else {
        if (state.food >= 70) offLead = `${sp.name}在孤島上自己過得還不錯！自在安心度 ${res.prevFood}% → ${state.food}%（${dFoodStr}）。`;
        else if (state.food >= 40) offLead = `${sp.name}獨自度過了這段時光，自在安心度 ${res.prevFood}% → ${state.food}%（${dFoodStr}）。`;
        else offLead = `${sp.name}這陣子有點緊張疲憊，自在安心度 ${res.prevFood}% → ${state.food}%（${dFoodStr}），回來陪牠休息一下吧。`;
      }
      offBody.textContent = `${offLead}\n體型從 ${Math.round(res.prevSize * 100)}% 變成了 ${Math.round(state.size * 100)}%。\n\n牠想跟你說：「${res.thought.text}」`;
      offBody.style.whiteSpace = 'pre-line';
      if (newMs.length > 0) {
        offMsBox.classList.remove('hidden');
        offMsBox.innerHTML = `<strong>⭐ 期間達成 ${newMs.length} 個大事紀：</strong><br/>` + newMs.map((m) => `・${m.title}`).join('<br/>');
      } else {
        offMsBox.classList.add('hidden');
      }
      offlineModal.classList.add('open');
    }
  }

  function syncRealTime() {
    if (!state || state.evolved) return;
    const now = Date.now();
    const diffH = (now - (state.lastTickAt || now)) / 3600000;
    if (diffH >= 0.05) {
      state.lastTickAt = now;
      advanceHours(diffH, diffH >= 2);
    }
  }

  function renderPet(pop = false) {
    if (!state) return renderIntro();
    const sp = specOf(state.id);
    introScreen.classList.add('hidden');
    petScreen.classList.remove('hidden');
    btnSwitch.classList.remove('hidden');
    btnIslandInfo.classList.remove('hidden');
    updateAlbumBadge();

    if ((state.encounter && state.encounter.type !== 'pred') || !(state.hiddenIsland && state.hiddenIsland.predId && !state.hiddenIsland.predExtinct)) {
      if (state.scareLeftHours > 0 || state.mood === 'nervous') clearPredScareFor(state);
    }
    const curTr = ensureTrait();
    const reliefNow = isStormReliefActive(state);
    if (modePill) {
      if (state.crisis && !state.evolved) {
        modePill.className = 'pill crisis';
        modePill.textContent = `⚠️ ${state.crisis.label}`;
      } else if (reliefNow) {
        modePill.className = 'pill relief';
        modePill.textContent = `🌤️ 雨過喘息 ${Math.ceil(state.stormReliefHours)}h`;
      } else if (state.mode === 'real') {
        modePill.className = 'pill real-badge';
        modePill.textContent = state.pityActive ? '🌾 豐年・真實生態' : '🦴 真實生態';
      } else {
        modePill.className = 'pill hidden';
      }
    }
    if (traitPill) {
      traitPill.textContent = `${curTr.icon} ${curTr.name}`;
      traitPill.style.background = curTr.bg;
      traitPill.style.color = curTr.fg;
      traitPill.style.borderColor = curTr.bd;
    }
    const dayNum = Math.floor(state.elapsedHours / 24) + 1;
    const progress = clamp(state.elapsedHours / state.targetHours, 0, 1);
    const remainH = Math.max(0, Math.ceil(state.targetHours - state.elapsedHours));

    stagePill.textContent = `第 ${dayNum} 天・${sp.name}`;
    const isStormNow = syncStormState();
    const stormNapsLeft = isStormNow ? getStormNapsNeeded() : 0;
    const isBeEndPill = Boolean(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent'));
    if (isBeEndPill) {
      statePill.textContent = state.endOutcome.type === 'silent' ? '🌑 靜默之島' : '🍃 生態手記留白';
      statePill.className = 'pill';
    } else if (state.evolved) {
      statePill.textContent = `✨ ${sp.finalName}`;
      statePill.className = 'pill gold';
    } else if (isStormNow) {
      statePill.textContent = sp.role === 'pred'
        ? `⛈️ 雷雨瀕危・再出擊 ${stormNapsLeft} 次穩住`
        : `⛈️ 雷雨瀕危・再陪睡 ${stormNapsLeft} 次穩住`;
      statePill.className = 'pill storm';
    } else if (state.mood === 'nervous') {
      statePill.textContent = '💦 警戒躲藏中';
      statePill.className = 'pill scared';
    } else if (state.mood === 'sleep') {
      statePill.textContent = '💤 省電打盹中';
      statePill.className = 'pill';
    } else {
      statePill.textContent = '🌱 演化成長中';
      statePill.className = 'pill';
    }

    // Dynamic #actRest button copy for Option B (predator conserve vs storm hunt)
    const restBtn = document.getElementById('actRest');
    if (restBtn) {
      const rIco = restBtn.querySelector('.act-ico');
      const rLbl = restBtn.querySelector('.act-lbl');
      const rSub = restBtn.querySelector('.act-sub');
      if (sp.role === 'pred' && isStormNow) {
        if (rIco) rIco.textContent = '🔥';
        if (rLbl) rLbl.textContent = '趁雨尋找獵物';
        if (rSub) rSub.textContent = '出擊 +10% 能量';
      } else if (sp.role === 'pred') {
        if (rIco) rIco.textContent = '💤';
        if (rLbl) rLbl.textContent = '陪牠打個盹';
        if (rSub) rSub.textContent = (state.conserveHours || 0) > 0 ? `省電保溫中 ${Math.ceil(state.conserveHours)}h` : '省電保溫 4h';
      } else if (isStormNow) {
        if (rIco) rIco.textContent = '⛈️';
        if (rLbl) rLbl.textContent = '陪牠撐過雷雨';
        if (rSub) rSub.textContent = '急救 +10% 安心';
      } else {
        if (rIco) rIco.textContent = '💤';
        if (rLbl) rLbl.textContent = '陪牠打個盹';
        if (rSub) rSub.textContent = '切換黃昏微光';
      }
    }

    // Real-time sky synced with local clock + top-layer event overlays
    const hasKin = Boolean(state.encounter && state.encounter.type === 'kin');
    const nowObj = new Date();
    const hrNow = nowObj.getHours() + nowObj.getMinutes() / 60;
    let clockSky = 'sun';
    if (hrNow >= 5 && hrNow < 7.5) clockSky = 'dawn';
    else if (hrNow >= 16.5 && hrNow < 18.5) clockSky = 'dusk';
    else if (hrNow >= 18.5 || hrNow < 5) clockSky = 'night';

    const isBeOrSilentEnd = Boolean(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent'));
    const isRainEvent = Boolean(state.mood === 'nervous' || state.weather === 'rain' || state.crisis);
    const isAbundant = Boolean(state.pityActive && !state.crisis && !isBeOrSilentEnd);
    const isFamine = Boolean(state.crisis && !isBeOrSilentEnd);
    let bgMode = clockSky;
    if (isBeOrSilentEnd) bgMode = 'dusk';
    else if (state.evolved || state.mood === 'final') bgMode = 'final';
    else if (isStormNow) bgMode = 'storm';
    else if (isRainEvent) bgMode = (clockSky === 'night') ? 'night-rain' : 'rain';
    else if (hasKin && clockSky === 'sun') bgMode = 'kin';
    else if (state.mood === 'sleep' && clockSky === 'sun') bgMode = 'dusk';

    stageScene.className = 'stage-scene' + (bgMode === 'sun' ? '' : ` ${bgMode}`);
    const sunLayer = document.getElementById('sunLayer');
    const moonLayer = document.getElementById('moonLayer');
    const rainbowLayer = document.getElementById('rainbowLayer');
    const butterflyLayer = document.getElementById('butterflyLayer');
    const kinHearts = document.getElementById('kinHearts');
    const cloudLayer = document.getElementById('cloudLayer');
    const hill1 = document.getElementById('hill1');
    const hill2 = document.getElementById('hill2');
    const puddleFill = document.getElementById('puddleFill');
    const bushFlowers = document.getElementById('bushFlowers');

    const isDarkSky = (bgMode === 'dusk' || bgMode === 'night' || bgMode === 'night-rain' || bgMode === 'storm');
    const showRain = (bgMode === 'rain' || bgMode === 'night-rain');
    const showStorm = (bgMode === 'storm');
    if (sunLayer) sunLayer.setAttribute('opacity', isDarkSky ? '0' : bgMode === 'rain' ? '0.32' : bgMode === 'dawn' ? '0.78' : '1');
    if (moonLayer) moonLayer.setAttribute('opacity', (bgMode === 'night' || bgMode === 'night-rain') ? '0.92' : bgMode === 'dusk' ? '0.88' : '0');
    if (rainbowLayer) rainbowLayer.setAttribute('opacity', bgMode === 'final' ? '1' : '0');
    if (butterflyLayer) butterflyLayer.setAttribute('opacity', (showRain || isDarkSky || isFamine) ? '0' : isAbundant ? '1' : '0.92');
    if (kinHearts) kinHearts.setAttribute('opacity', hasKin ? '1' : '0');
    if (cloudLayer) cloudLayer.setAttribute('opacity', (showRain || showStorm) ? '0.92' : bgMode === 'night' ? '0.32' : bgMode === 'dusk' ? '0.45' : '0.85');
    if (bushFlowers) bushFlowers.setAttribute('opacity', showStorm ? '0.14' : isFamine ? '0.22' : isAbundant ? '1' : '0.82');

    let h1Color = '#cde0c5', h2Color = '#e1ebd4';
    if (bgMode === 'storm') {
      h1Color = '#6f7e77';
      h2Color = '#84928a';
    } else if (bgMode === 'night' || bgMode === 'night-rain') {
      h1Color = isFamine ? '#8d8b7b' : isAbundant ? '#849f88' : '#8e9e90';
      h2Color = isFamine ? '#a3a08f' : isAbundant ? '#9bb49c' : '#a4b3a2';
    } else if (bgMode === 'dusk') {
      h1Color = isFamine ? '#cfc5a7' : '#c5cbb1';
      h2Color = isFamine ? '#ded5ba' : '#d8d5bd';
    } else if (bgMode === 'rain') {
      h1Color = isFamine ? '#ccc5ab' : '#b9ccba';
      h2Color = isFamine ? '#dbd4bc' : '#ccd9c6';
    } else {
      h1Color = isFamine ? '#d7ceb0' : isAbundant ? '#bddcb3' : '#cde0c5';
      h2Color = isFamine ? '#e4dcc2' : isAbundant ? '#d4eacc' : '#e1ebd4';
    }
    if (hill1) hill1.setAttribute('fill', h1Color);
    if (hill2) hill2.setAttribute('fill', h2Color);
    if (puddleFill) puddleFill.setAttribute('fill', bgMode === 'storm' ? '#687f96' : (bgMode === 'night' || bgMode === 'night-rain') ? '#8fa7c2' : bgMode === 'dusk' ? '#e7d5c2' : bgMode === 'dawn' ? '#e9d8d3' : bgMode === 'rain' ? '#9fc5d6' : '#b7dceb');

    rainLayer.setAttribute('opacity', showRain ? '0.62' : '0');
    if (showRain && !rainLayer.innerHTML) {
      rainLayer.innerHTML = [52, 114, 178, 244, 310, 374, 430].map((x, i) =>
        `<line x1="${x}" y1="${68 + (i % 3) * 26}" x2="${x - 8}" y2="${98 + (i % 3) * 26}" stroke="#0284c7" stroke-width="2" stroke-linecap="round"/>`
      ).join('');
    }
    if (stormRainLayer) {
      stormRainLayer.setAttribute('opacity', showStorm ? '0.9' : '0');
      if (showStorm && !stormRainLayer.innerHTML) {
        const xs = [26, 52, 78, 108, 134, 162, 190, 218, 246, 274, 302, 330, 358, 386, 412, 438, 464, 492];
        stormRainLayer.innerHTML = xs.map((x, i) =>
          `<line class="storm-drop" style="animation-delay:-${((i * 0.13) % 0.78).toFixed(2)}s;" x1="${x}" y1="${10 + (i % 4) * 28}" x2="${x - 14}" y2="${46 + (i % 4) * 28}" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round"/>`
        ).join('');
      }
    }
    if (lightningLayer) lightningLayer.setAttribute('class', showStorm ? 'lightning-bolt-active' : '');
    if (stormFlash) stormFlash.setAttribute('class', showStorm ? 'storm-flash-active' : '');

    // Hero sprite & dynamic size scale
    const spriteKey = resolveSpriteKey();
    petImg.src = SPRITES[spriteKey] || SPRITES[sp.id];
    petImg.className = 'pet-img' + (state.mood === 'sleep' ? ' sleeping' : state.mood === 'nervous' ? ' nervous' : '');
    const lblFoodEl = document.getElementById('lblFood');
    if (lblFoodEl) lblFoodEl.textContent = sp.role === 'pred' ? '飽足與能量' : '自在安心度';
    const isHuntPose = (sp.role === 'pred' && spriteKey === `${sp.id}_hunt`);
    const isEagleDive = (isHuntPose && sp.id === 'eagle');
    let pxSize;
    if (sp.role === 'pred') {
      pxSize = Math.round(128 + clamp((state.size - 0.90) / 0.18, 0, 1) * 14);
      if (isHuntPose) pxSize = Math.round(pxSize * (sp.id === 'eagle' ? 1.26 : 1.20));
    } else if (sp.role === 'large') {
      pxSize = Math.round(88 + clamp((state.size - 0.58) / 0.42, 0, 1.2) * 110);
    } else {
      pxSize = Math.round(82 + clamp((state.size - 1.00) / 0.56, 0, 1.2) * 130);
    }
    const isSleeping = (sp.role === 'large' && state.mood === 'sleep');
    const drawPx = isSleeping ? Math.round(pxSize * 0.88) : pxSize;
    petImg.style.width = `${drawPx}px`;
    petImg.style.height = `${drawPx}px`;
    petImg.classList.toggle('eagle-dive', isEagleDive);
    if (petShadow) petShadow.classList.toggle('eagle-air', isEagleDive);
    if (petWrap) petWrap.classList.toggle('hidden', isBeOrSilentEnd);
    const isLizard = sp.id === 'lizard';
    const isTortoise = sp.id === 'tortoise';
    const overlapRatio = isSleeping ? 0.15 : (isLizard ? 0.14 : (isTortoise ? 0.13 : 0.13));
    const shadowWidthRatio = isSleeping ? 0.86 : (isLizard ? 0.80 : (isTortoise ? 0.78 : 0.74));
    petImg.style.marginBottom = `-${Math.round(drawPx * overlapRatio)}px`;
    petShadow.style.width = `${Math.round(drawPx * shadowWidthRatio)}px`;
    petShadow.style.height = `${Math.max(12, Math.round(drawPx * 0.13))}px`;
    sleepZ.classList.toggle('hidden', state.mood !== 'sleep');
    const isHidingPred = Boolean(state.encounter && state.encounter.type === 'pred' && !state.evolved && canHideInBush(sp, state.size));
    const isNearKin = Boolean(state.encounter && state.encounter.type === 'kin');
    petWrap.classList.toggle('hiding', isHidingPred);
    petWrap.classList.toggle('near-kin', isNearKin && !isHidingPred);
    bushFront.classList.toggle('show', isHidingPred);

    if (state.encounter && !(state.evolved && state.encounter.type === 'pred')) {
      let cKey = state.encounter.id;
      let cLabel = state.encounter.name;
      if (state.encounter.type === 'kin') {
        cKey = resolveSpriteKey();
        cLabel = '同類夥伴';
      } else if (state.encounter.type === 'other') {
        const oSpec = specOf(state.encounter.id);
        const prog = clamp(state.elapsedHours / state.targetHours, 0, 1);
        const hiC = state.hiddenIsland || {};
        const heroIsPredC = (sp.role === 'pred' && !(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent')));
        const predAliveC = Boolean((hiC.predId && !hiC.predExtinct && !state.evolved) || heroIsPredC);
        const isDualSmallC = (sp.role === 'small' && oSpec.role === 'small');
        if (oSpec.role === 'large') {
          if (predAliveC && state.scareLeftHours > 0 && SPRITES[`${oSpec.id}_alert`]) { cKey = `${oSpec.id}_alert`; cLabel = `警戒${oSpec.name}`; }
          else if (prog >= 0.72 && !predAliveC && SPRITES[`${oSpec.id}_sleep`]) { cKey = `${oSpec.id}_sleep`; cLabel = oSpec.finalName; }
          else if (prog >= 0.65 && SPRITES[`${oSpec.id}_dwarf`]) { cKey = `${oSpec.id}_dwarf`; cLabel = oSpec.finalName; }
        } else {
          if (predAliveC && state.scareLeftHours > 0 && SPRITES[`${oSpec.id}_nervous`]) { cKey = `${oSpec.id}_nervous`; cLabel = `緊張${oSpec.name}`; }
          else if (!isDualSmallC && prog >= 0.55 && !predAliveC && SPRITES[`${oSpec.id}_giant`]) { cKey = `${oSpec.id}_giant`; cLabel = oSpec.finalName; }
        }
      }
      cameoImg.src = SPRITES[cKey] || SPRITES[state.encounter.id] || '';
      const mgTypeNow = getMinigameTypeForEncounter(state);
      cameoWrap.classList.toggle('playable', Boolean(mgTypeNow));
      if (mgTypeNow === 'hunt' || mgTypeNow === 'hunt_power') cameoTag.textContent = `🎯 點擊捕獵 ${cLabel}`;
      else if (mgTypeNow === 'power') cameoTag.textContent = `💪 點擊對峙 ${cLabel}`;
      else if (mgTypeNow === 'dodge') cameoTag.textContent = `🙈 點擊躲避 ${cLabel}`;
      else {
        cameoTag.textContent = state.encounter.type === 'pred' ? `⚠️ ${cLabel}`
          : state.encounter.type === 'kin' ? `💞 ${cLabel}` : `👀 ${cLabel}`;
      }
      cameoWrap.classList.remove('hidden');
    } else {
      cameoWrap.classList.add('hidden');
    }

    // Thought bubble
    if (isBeOrSilentEnd) {
      const beB = getBeFarewellBubble(sp, state.endOutcome.key);
      thoughtIcon.textContent = beB.icon;
      thoughtName.textContent = '孤島手記・留白紀錄';
      thoughtText.textContent = beB.text;
    } else {
      thoughtIcon.textContent = state.bubble.icon;
      thoughtName.textContent = `${state.evolved ? sp.finalName : sp.name}的內心戲`;
      thoughtText.textContent = state.bubble.text;
    }
    if (pop) {
      thoughtBox.classList.remove('pop');
      void thoughtBox.offsetWidth;
      thoughtBox.classList.add('pop');
    }

    // Stats
    const sizePct = Math.round(state.size * 100);
    valSize.textContent = `${sizePct}%`;
    const sizeBarW = sp.role === 'large'
      ? clamp((state.size - 0.5) / 0.6 * 100, 18, 100)
      : clamp((state.size - 0.8) / 0.85 * 100, 18, 100);
    barSize.style.width = `${sizeBarW}%`;
    barSize.style.background = sp.role === 'large' ? '#7a9e9f' : '#d4964c';

    valFood.textContent = `${state.food}%`;
    barFood.style.width = `${state.food}%`;
    barFood.style.background = state.food < 35 ? '#e07a5f' : state.food < 60 ? '#eab308' : '#10b981';

    const evoPercent = Math.round(progress * 100);
    evoTitle.textContent = isBeOrSilentEnd
      ? '📖 已收錄至真實生態手記'
      : state.evolved
        ? '🎉 已完成最終演化！'
        : `演化進度（真實時間 ${state.targetHours}h 週期）`;
    evoPct.textContent = `${evoPercent}%`;
    barEvo.style.width = `${evoPercent}%`;
    evoElapsed.textContent = `已陪伴 ${Math.floor(state.elapsedHours)} 小時`;
    evoRemain.textContent = state.evolved ? '點上方 CG 相簿可隨時回顧' : `約剩 ${remainH} 小時`;

    // Diary list & Milestones tab
    const msArr = ensureMilestones();
    tabDiaryAll.classList.toggle('active', diaryTab === 'all');
    tabDiaryMs.classList.toggle('active', diaryTab === 'milestone');
    diaryList.classList.toggle('hidden', diaryTab !== 'all');
    msPanel.classList.toggle('hidden', diaryTab !== 'milestone');
    diaryList.innerHTML = state.logs.slice(0, 10).map((l) =>
      `<div class="diary-item ${l.type}"><small>${l.h}h</small>${l.text}</div>`
    ).join('');
    msCountText.textContent = `已記錄 ${msArr.length} 個轉折點`;
    msList.innerHTML = msArr.map((m) => `
      <div class="ms-item">
        <img src="${SPRITES[m.spriteKey] || SPRITES[sp.id]}" alt="${m.title}" />
        <div class="ms-body">
          <div class="ms-head"><span>${m.title}</span><span class="ms-meta">第${m.day}天・${Math.round(m.size * 100)}%</span></div>
          <div class="ms-note">${m.note}</div>
        </div>
      </div>
    `).join('');
  }

  function computeJourneyStamp(isCoex = false) {
    if (isCoex) return '🌈 溫柔共存';
    const avg = (state && state.foodSamples) ? (state.foodSum / state.foodSamples) : 72;
    const scares = (state && state.scareCount) ? state.scareCount : 0;
    if (scares >= 2 || avg < 62) return '🌧️ 勇敢小冒險家';
    if (avg >= 78) return '☀️ 悠哉島主';
    return '🌿 靜謐旅人';
  }

  function openCgModal(sp, isEnding = true) {
    cgBadge.className = 'badge-gold';
    cgBadge.textContent = isEnding ? '🏆 演化成就達成' : '🖼️ 珍藏演化 CG';
    cgImg.src = CGS[sp.id];
    cgTitle.textContent = `${sp.finalName}｜${sp.cgTitle}`;
    cgDesc.textContent = sp.cgTitle + '——' + (sp.role === 'large' ? '在資源有限的孤島上，溫柔縮小體型成了最聰明的生存解答。' : '遠離天敵壓力後，牠終於能放鬆長大、成為這座島的守護者。');
    setCgFieldNote(SOLO_FIELD_NOTES[sp.id] || sp.real, '📖 真實生態檔案');
    const hrs = state && state.id === sp.id ? Math.round(state.elapsedHours) : '—';
    const sPct = state && state.id === sp.id ? Math.round(state.size * 100) + '%' : '—';
    cgStats.innerHTML = isEnding
      ? `<span class="stat-pill">陪伴 ${hrs} 小時</span><span class="stat-pill">最終體型 ${sPct}</span><span class="stat-pill">${ensureTrait().icon} ${ensureTrait().name}</span><span class="stat-pill">${computeJourneyStamp(false)}</span><span class="stat-pill">成就 ${loadDone().length}/8</span>`
      : '<span class="stat-pill">專屬華麗版 CG</span>';
    btnCgKeep.textContent = isEnding ? '💾 收藏這張 CG 結束' : '關閉';
    btnCgNext.classList.toggle('hidden', !isEnding);
    cgModal.classList.add('open');
  }

  function openCoexCgModal(coexKey, isEnding = true) {
    const meta = COEX_META[coexKey];
    if (!meta) return;
    cgBadge.className = 'badge-gold';
    cgBadge.textContent = isEnding ? '🤝 和平共存隱藏結局' : '🖼️ 珍藏雙人共存 CG';
    cgImg.src = COEX_CGS[coexKey];
    cgTitle.textContent = `${meta.pair}｜${meta.title}`;
    cgDesc.textContent = meta.desc;
    setCgFieldNote(COEX_FIELD_NOTES[coexKey] || '', '📖 真實生態檔案｜共生與棲位分化');
    const hrs = state ? Math.round(state.elapsedHours) : '—';
    const sPct = state ? Math.round(state.size * 100) + '%' : '—';
    cgStats.innerHTML = isEnding
      ? `<span class="stat-pill">共存 ${hrs} 小時</span><span class="stat-pill">${ensureTrait().icon} ${ensureTrait().name}</span><span class="stat-pill">${computeJourneyStamp(true)}</span><span class="stat-pill">體型 ${sPct}（溫和分享）</span><span class="stat-pill">總 CG ${loadDone().length + loadCoexDone().length}/14</span>`
      : '<span class="stat-pill">專屬雙人共存 CG</span>';
    btnCgKeep.textContent = isEnding ? '💾 收藏這張 CG 結束' : '關閉';
    btnCgNext.classList.toggle('hidden', !isEnding);
    cgModal.classList.add('open');
  }

  function openIslandModal() {
    if (!state) return;
    const sp = specOf(state.id);
    const hi = state.hiddenIsland || {};
    const nSpec = hi.neighborId ? specOf(hi.neighborId) : null;
    const predRow = !hi.predId
      ? '<div class="island-res-row"><div class="island-res-q">🌿</div><div class="island-res-info">沒有掠食者<small>這座島非常安靜安全</small></div></div>'
      : hi.predExtinct
        ? `<div class="island-res-row"><img src="${SPRITES[hi.predId]}" alt="${hi.predName}" style="opacity:0.4; filter:grayscale(1);"/><div class="island-res-info">${hi.predName}（已離開）<small>因 1/10 法則能量攝取不足而滅絕／退場</small></div></div>`
        : hi.predSeen
          ? `<div class="island-res-row"><img src="${SPRITES[hi.predId]}" alt="${hi.predName}"/><div class="island-res-info">⚠️ ${hi.predName}<small>${canHideInBush(sp, state.size) ? '正在島上巡邏中，遇到記得躲起來！' : '正在島上巡邏中，保持警戒拉開距離！'}</small></div></div>`
          : '<div class="island-res-row"><div class="island-res-q">？</div><div class="island-res-info">未知的氣息<small>多聽風聲或隨時間經過才會發現</small></div></div>';
    const modalProg = clamp(state.elapsedHours / Math.max(1, state.targetHours), 0, 1);
    const heroPredActive = (sp.role === 'pred' && !(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent')));
    const modalPredAlive = Boolean((hi.predId && !hi.predExtinct && !state.evolved) || heroPredActive);
    let nKey = nSpec ? nSpec.id : '';
    let nTitle = nSpec ? nSpec.name : '';
    let nSub = '島上的另一個住民';
    if (nSpec) {
      if (nSpec.role === 'large') {
        if ((modalProg >= 0.65 || state.evolved) && SPRITES[`${nSpec.id}_dwarf`]) {
          nKey = `${nSpec.id}_dwarf`;
          nTitle = nSpec.finalName;
          nSub = state.evolved ? '已適應孤島、完成迷你化' : '正跟著孤島節奏悄悄縮小中';
        }
      } else {
        const isDualSmall = (sp.role === 'small');
        if (isDualSmall && (!hi.predId || hi.predExtinct)) {
          nSub = '同為小型動物：會和平分享資源（雙人共存路線）';
        } else if (heroPredActive) {
          nSub = `受掠食者「${sp.name}」壓力抑制，維持普通體型`;
        } else if (!modalPredAlive && (modalProg >= 0.55 || state.evolved) && SPRITES[`${nSpec.id}_giant`]) {
          nKey = `${nSpec.id}_giant`;
          nTitle = nSpec.finalName;
          nSub = state.evolved ? '已適應孤島、完成巨型化' : '沒有天敵壓力後也開始長大了';
        }
      }
    }
    const neighRow = hi.neighborSeen && nSpec
      ? `<div class="island-res-row"><img src="${SPRITES[nKey]}" alt="${nTitle}"/><div class="island-res-info">${nTitle}<small>${nSub}</small></div></div>`
      : '<div class="island-res-row"><div class="island-res-q">？</div><div class="island-res-info">神秘鄰居<small>主角還沒親眼看過牠呢</small></div></div>';
    if (sp.role === 'pred') {
      ensurePredPrey(hi);
      const sP = specOf(hi.smallPreyId);
      const lP = specOf(hi.largePreyId);
      const smallRow = hi.smallPreySeen
        ? `<div class="island-res-row"><img src="${SPRITES[sP.id]}" alt="${sP.name}"/><div class="island-res-info">🎯 小型獵物：${sP.name}<small>${heroPredActive ? '受掠食壓力抑制，維持普通體型' : '已暫無天敵威脅'}</small></div></div>`
        : '<div class="island-res-row"><div class="island-res-q">？</div><div class="island-res-info">未知小型獵物<small>多聽風聲或隨時間巡視草叢就會發現</small></div></div>';
      const lKey = (modalProg >= 0.65 && SPRITES[`${lP.id}_dwarf`]) ? `${lP.id}_dwarf` : lP.id;
      const largeRow = hi.largePreySeen
        ? `<div class="island-res-row"><img src="${SPRITES[lKey]}" alt="${lP.name}"/><div class="island-res-info">🎯 大型獵物：${modalProg >= 0.65 ? lP.finalName : lP.name}<small>體型較大，是這座孤島穩定的能量來源</small></div></div>`
        : '<div class="island-res-row"><div class="island-res-q">？</div><div class="island-res-info">未知大型獵物<small>繼續巡視草坡與海風，說不定能遇見</small></div></div>';
      islandResList.innerHTML = `
        <div class="island-res-row"><img src="${SPRITES[resolveSpriteKey()]}" alt="${sp.name}"/><div class="island-res-info">⭐ ${state.evolved ? sp.finalName : sp.name}（你・掠食者）<small>目前體型 ${Math.round(state.size * 100)}%｜飽足與能量 ${state.food}%</small></div></div>
        ${smallRow}
        ${largeRow}
      `;
    } else {
      islandResList.innerHTML = `
        <div class="island-res-row"><img src="${SPRITES[resolveSpriteKey()]}" alt="${sp.name}"/><div class="island-res-info">⭐ ${state.evolved ? sp.finalName : sp.name}（你）<small>目前體型 ${Math.round(state.size * 100)}%｜自在安心度 ${state.food}%</small></div></div>
        ${neighRow}
        ${predRow}
      `;
    }
    islandModal.classList.add('open');
  }

  function openRealCgModal(key, isEnding = true) {
    const meta = REAL_META[key];
    if (!meta) return;
    cgBadge.className = 'badge-gold' + (meta.kind === 'be' ? ' be' : meta.kind === 'silent' ? ' silent' : '');
    cgBadge.textContent = meta.badge;
    cgImg.src = REAL_CGS[key];
    cgTitle.textContent = meta.title;
    cgDesc.textContent = meta.desc;
    setCgFieldNote(REAL_FIELD_NOTES[key] || '', meta.kind === 'silent' ? '📖 真實生態檔案｜滅絕瀑布效應' : meta.kind === 'be' ? '📖 真實生態檔案｜為何會退場？' : '📖 真實生態檔案｜孤島掠食者');
    const hrs = state ? Math.round(state.elapsedHours) : '—';
    const logCount = loadRealLog().unlocked.length;
    cgStats.innerHTML = isEnding
      ? `<span class="stat-pill">歷時 ${hrs} 小時</span><span class="stat-pill">${ensureTrait().icon} ${ensureTrait().name}</span><span class="stat-pill">${meta.kind === 'pred_he' ? '🏆 奇蹟存活' : meta.kind === 'silent' ? '🌑 隱藏結局' : '🍃 下輪保底啟動'}</span><span class="stat-pill">生態手記 ${logCount}/7</span>`
      : '<span class="stat-pill">真實生態手記 CG</span>';
    btnCgKeep.textContent = isEnding ? '💾 收錄到手記' : '關閉';
    btnCgNext.classList.toggle('hidden', !isEnding);
    cgModal.classList.add('open');
  }

  function resetBackupUi() {
    pendingImportCode = null;
    if (exportBackupPanel) exportBackupPanel.classList.add('hidden');
    if (exportBackupStatus) { exportBackupStatus.classList.add('hidden'); exportBackupStatus.textContent = ''; }
    if (importBackupPanel) importBackupPanel.classList.add('hidden');
    if (importBackupText) importBackupText.value = '';
    if (importBackupPreview) { importBackupPreview.classList.add('hidden'); importBackupPreview.innerHTML = ''; }
    if (btnConfirmImport) btnConfirmImport.classList.add('hidden');
    if (importBackupStatus) { importBackupStatus.classList.add('hidden'); importBackupStatus.textContent = ''; }
  }

  function openAlbum() {
    resetBackupUi();
    const done = loadDone();
    albumGrid.innerHTML = SPECIES.map((s) => {
      const ok = done.includes(s.id);
      return ok
        ? `<div class="album-card" data-cid="${s.id}"><img src="${CGS[s.id]}" alt="${s.finalName}"/><div class="album-name">${s.finalName}</div><div class="album-sub">${s.cgTitle}</div></div>`
        : `<div class="album-card locked"><div class="album-lock">🔒</div><div class="album-name">${s.name}（未解鎖）</div><div class="album-sub">陪伴 3～5 天演化後解鎖</div></div>`;
    }).join('');
    albumGrid.querySelectorAll('.album-card[data-cid]').forEach((el) => {
      el.addEventListener('click', () => {
        albumModal.classList.remove('open');
        openCgModal(specOf(el.dataset.cid), false);
      });
    });
    const cDone = loadCoexDone();
    soloAlbumTitle.textContent = `✨ 單主角華麗 CG（${done.length}/8）`;
    coexAlbumTitle.textContent = `🤝 和平共存雙人 CG（${cDone.length}/6）`;
    coexAlbumGrid.innerHTML = Object.keys(COEX_META).map((k) => {
      const m = COEX_META[k];
      return cDone.includes(k)
        ? `<div class="album-card" data-coex="${k}"><img src="${COEX_CGS[k]}" alt="${m.pair}"/><div class="album-name">${m.pair}</div><div class="album-sub">${m.title}</div></div>`
        : `<div class="album-card locked"><div class="album-lock">🤝</div><div class="album-name">${m.pair}</div><div class="album-sub">兩種小型無天敵共存解鎖</div></div>`;
    }).join('');
    coexAlbumGrid.querySelectorAll('.album-card[data-coex]').forEach((el) => {
      el.addEventListener('click', () => {
        albumModal.classList.remove('open');
        openCoexCgModal(el.dataset.coex, false);
      });
    });
    const rLog = loadRealLog();
    realAlbumTitle.textContent = `🦴 真實生態手記 CG（${rLog.unlocked.length}/7）`;
    const realOrder = ['fox', 'wolf', 'eagle', 'be_large', 'be_small', 'be_pred', 'silent_island'];
    realAlbumGrid.innerHTML = realOrder.map((k) => {
      const m = REAL_META[k];
      return rLog.unlocked.includes(k)
        ? `<div class="album-card" data-real="${k}"><img src="${REAL_CGS[k]}" alt="${m.title}"/><div class="album-name">${m.title}</div><div class="album-sub">${m.kind === 'pred_he' ? '奇蹟存活' : m.kind === 'silent' ? '隱藏結局' : '退場手記'}</div></div>`
        : `<div class="album-card locked"><div class="album-lock">${m.kind === 'silent' ? '🌑' : m.kind === 'be' ? '🍃' : '🦊'}</div><div class="album-name">${m.kind === 'pred_he' ? m.title.split('｜')[0] : '未解鎖'}</div><div class="album-sub">${m.kind === 'silent' ? '食物鏈崩潰隱藏結局' : m.kind === 'be' ? '真實生態退場收錄' : '真實生態存活解鎖'}</div></div>`;
    }).join('');
    realAlbumGrid.querySelectorAll('.album-card[data-real]').forEach((el) => {
      el.addEventListener('click', () => {
        albumModal.classList.remove('open');
        openRealCgModal(el.dataset.real, false);
      });
    });
    albumModal.classList.add('open');
  }

  // P0 Backup Export / Import handlers
  if (btnExportBackup) {
    btnExportBackup.addEventListener('click', async () => {
      if (importBackupPanel) importBackupPanel.classList.add('hidden');
      const { code, summary } = exportBackupCode();
      exportBackupPanel.classList.remove('hidden');
      exportBackupText.value = code;
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(code);
          copied = true;
        }
      } catch (e) {
        copied = false;
      }
      if (!copied) {
        try {
          exportBackupText.focus();
          exportBackupText.select();
          copied = document.execCommand && document.execCommand('copy');
        } catch (e) {
          copied = false;
        }
      }
      exportBackupStatus.className = 'backup-status ok';
      exportBackupStatus.textContent = copied
        ? `✅ 已複製完整備份碼！（內含 ${summary.totalCg}/21 張 CG${summary.hasActivePet ? '＋進行中主角' : ''}，請貼到備忘錄妥善保存）`
        : `📋 已產生完整備份碼（內含 ${summary.totalCg}/21 張 CG），請長按上方文字框全選複製保存！`;
      exportBackupStatus.classList.remove('hidden');
      showToast(copied ? '已一鍵複製存檔備份碼！' : '已產生備份碼，請複製保存');
    });
  }

  if (btnToggleImport) {
    btnToggleImport.addEventListener('click', () => {
      if (exportBackupPanel) exportBackupPanel.classList.add('hidden');
      const willOpen = importBackupPanel.classList.contains('hidden');
      importBackupPanel.classList.toggle('hidden', !willOpen);
      if (willOpen) {
        pendingImportCode = null;
        importBackupPreview.classList.add('hidden');
        btnConfirmImport.classList.add('hidden');
        importBackupStatus.classList.add('hidden');
        importBackupText.focus();
      }
    });
  }

  if (btnCancelImport) {
    btnCancelImport.addEventListener('click', () => {
      pendingImportCode = null;
      importBackupPanel.classList.add('hidden');
    });
  }

  if (btnPreviewImport) {
    btnPreviewImport.addEventListener('click', () => {
      const raw = importBackupText.value || '';
      const res = parseBackupCode(raw);
      if (!res.ok) {
        pendingImportCode = null;
        importBackupPreview.classList.add('hidden');
        btnConfirmImport.classList.add('hidden');
        importBackupStatus.className = 'backup-status err';
        importBackupStatus.textContent = `⚠️ ${res.error}`;
        importBackupStatus.classList.remove('hidden');
        return;
      }
      pendingImportCode = raw;
      const s = res.summary;
      const activeSp = s.hasActivePet ? specOf(s.activePetId) : null;
      const petLine = activeSp
        ? `進行中主角：<b>${activeSp.name}</b>（${s.activePetMode === 'real' ? '真實生態' : '童話模式'}・已陪伴 ${s.activePetHours}h）`
        : '進行中主角：無（將回到選角頁）';
      importBackupPreview.innerHTML = [
        '<strong>🔎 備份碼驗證成功！將還原以下紀錄：</strong>',
        `・CG 相簿：單主角 <b>${s.soloCount}/8</b>｜共存 <b>${s.coexCount}/6</b>｜真實生態 <b>${s.realCount}/7</b>（共 ${s.totalCg}/21）`,
        `・${petLine}`,
        `・豐年保底狀態：${s.pityActive ? '已啟動' : '未啟動'}`
      ].join('<br/>');
      importBackupPreview.classList.remove('hidden');
      btnConfirmImport.classList.remove('hidden');
      importBackupStatus.classList.add('hidden');
    });
  }

  if (btnConfirmImport) {
    btnConfirmImport.addEventListener('click', () => {
      if (!pendingImportCode) return;
      const res = importBackupCode(pendingImportCode);
      if (!res.ok) {
        importBackupStatus.className = 'backup-status err';
        importBackupStatus.textContent = `⚠️ ${res.error}`;
        importBackupStatus.classList.remove('hidden');
        return;
      }
      state = loadPetState();
      if (state && state.id) {
        if (!state.mode) state.mode = 'fairy';
        // Reset lastTickAt to now so restoring an older backup never fast-forwards elapsed offline days!
        if (!state.evolved) {
          state.lastTickAt = Date.now();
          saveState();
        }
        gameMode = state.mode;
        renderPet(false);
      } else {
        state = null;
        renderIntro();
      }
      openAlbum();
      showToast(`✅ 存檔還原成功！共 ${res.summary.totalCg}/21 張 CG`);
    });
  }

  function interact(kind) {
    if (!state) return;
    const isBeOrSilentEnd = Boolean(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent'));
    if (isBeOrSilentEnd) {
      showToast('這趟孤島手記已畫下句點，可點相簿回顧或換角展開新旅程');
      renderPet(false);
      return;
    }
    const sp = specOf(state.id);
    let msg = '';
    if (kind === 'sun') {
      const t = pickInnerThoughtFor(state, sp, state.size, state.elapsedHours / state.targetHours);
      msg = t.text;
      const sunSlot = Math.floor(state.elapsedHours / 3);
      if (state.sunLockSlot === sunSlot) {
        state.bubble = { icon: '👀', text: msg };
        saveState();
        renderPet(true);
        return;
      }
      state.sunLockSlot = sunSlot;
    } else if (kind === 'feed') {
      const slotSizeH = 3;
      const curSlot = state.evolved ? 'evolved_done' : Math.floor(state.elapsedHours / slotSizeH);
      if (state.diaryLockSlot === curSlot) {
        if (state.evolved) {
          msg = `這趟演化旅程的紀念日記已經寫好囉，可以點相簿回顧或展開新島旅程！`;
          state.bubble = { icon: '📔', text: msg };
          showToast('這趟旅程的紀念日記已經寫好囉');
        } else {
          const remainH = Math.max(0.1, (curSlot + 1) * slotSizeH - state.elapsedHours);
          const remainStr = remainH >= 1 ? `${Math.ceil(remainH)} 小時` : `${Math.max(1, Math.round(remainH * 60))} 分鐘`;
          msg = `這個時段的小日記已經寫好囉，等約 ${remainStr} 後有新變化再來記吧！`;
          state.bubble = { icon: '📔', text: msg };
          showToast(`本時段已記過日記，約 ${remainStr} 後再寫`);
        }
        saveState();
        renderPet(false);
        return;
      }
      state.diaryLockSlot = curSlot;
      const sizePct = Math.round(state.size * 100);
      msg = state.evolved
        ? `日記本寫著：今天的我已經是「${sp.finalName}」（體型 ${sizePct}%），真喜歡現在的自己！`
        : `日記本寫著：陪著${sp.name}度過第 ${Math.floor(state.elapsedHours / 24) + 1} 天，目前體型 ${sizePct}%，靜靜看牠自己適應孤島。`;
      showToast('已記下一筆孤島日記');
    } else if (kind === 'rest') {
      const predNear = isPredEncounterActiveFor(state);
      const isStormRescue = syncStormState();
      const isPredHunting = (sp.role === 'pred' && !state.evolved && state.encounter && state.encounter.type === 'other');
      const predMercyNap = isPredHunting && state.food >= 70;
      if (isStormRescue && sp.role === 'pred') {
        const hiS = ensurePredPrey(state.hiddenIsland || {});
        state.hiddenIsland = hiS;
        const prey = pickPredPrey(hiS, true);
        state.encounter = { type: 'other', id: prey.id, name: prey.name, hoursLeft: 4 };
        state.mood = 'calm';
        state.food = clamp(state.food + 10, 10, 100);
        addMilestone(prey.tier === 'large' ? 'prey_large_first' : 'prey_small_first', `鎖定${prey.tier === 'large' ? '大型' : '小型'}獵物「${prey.name}」`, '在雷雨中奮力鎖定獵物，替自己拚出一線生機！', { spriteKey: SPRITES[`${sp.id}_hunt`] ? `${sp.id}_hunt` : sp.id, weather: 'rain', mood: 'calm' });
        const stillStorm = syncStormState();
        const leftN = getStormNapsNeeded();
        if (!stillStorm) {
          // Prey already caught to escape storm -> clear encounter so it cannot be double-hunted
          state.encounter = null;
          if (state.crisis && state.food >= 40) state.crisis = null;
          msg = `🌧️ 趁雨成功捕獲「${prey.name}」（能量 +10%）！雨勢漸漸停了，${sp.name}終於脫離瀕危，接下來 6 小時進入雨過喘息期！`;
          showToast('撐過雷雨了！啟動 6 小時喘息緩衝');
        } else {
          msg = `⛈️ 暴雨中鎖定「${prey.name}」！${sp.name}振作起來撲擊進食（能量 +10%），再出擊 ${leftN} 次就能穩住了！`;
          showToast(`趁雨出擊 +10%｜再出擊 ${leftN} 次穩住`);
        }
      } else if (isStormRescue) {
        state.mood = predNear ? 'nervous' : 'sleep';
        state.food = clamp(state.food + 10, 10, 100);
        const stillStorm = syncStormState();
        const leftN = getStormNapsNeeded();
        if (!stillStorm) {
          if (state.crisis && state.food >= 40) state.crisis = null;
          msg = `🌧️ 雨勢漸漸小了…${sp.name}靠著你的陪伴撐過了這場雷雨（+10%），接下來 6 小時可以安心喘口氣囉！`;
          showToast('撐過雷雨了！啟動 6 小時喘息緩衝');
        } else {
          msg = `⛈️ 雷雨交加…${sp.name}緊緊貼著你取暖休息（安心度 +10%），再陪睡 ${leftN} 次就能撐過這場風暴！`;
          showToast(`雷雨急救 +10%｜再陪睡 ${leftN} 次穩住`);
        }
      } else if (isPredHunting && !predMercyNap) {
        const preyName = state.encounter.name || '獵物';
        msg = state.food < 40
          ? `肚子早就餓扁了，哪有空睡覺！先把眼前的「${preyName}」飽餐一頓再來睡吧。`
          : `肚子還在抗議呢，先飽餐一頓「${preyName}」再來睡吧！`;
        state.bubble = { icon: '💤', text: msg };
        showToast('能量未滿 70%，先填飽肚子再打盹喔');
        saveState();
        renderPet(true);
        return;
      } else if (predNear) {
        state.mood = 'nervous';
        const pn = state.scarePred || (state.encounter && state.encounter.name) || '掠食者';
        msg = `外面還有「${pn}」在附近巡邏，現在神經緊繃睡不著啦…等安全一點再打盹吧！`;
        state.bubble = { icon: '💤', text: msg };
        showToast('天敵在附近，暫時沒辦法睡覺喔');
        saveState();
        renderPet(true);
        return;
      } else {
        const slotSizeH = 3;
        const curSlot = Math.floor(state.elapsedHours / slotSizeH);
        state.mood = 'sleep';
        state.weather = 'dusk';
        const statName = sp.role === 'pred' ? '體力能量' : '自在安心度';
        if (state.restLockSlot === curSlot) {
          const remainH = Math.max(0.1, (curSlot + 1) * slotSizeH - state.elapsedHours);
          const remainStr = remainH >= 1 ? `${Math.ceil(remainH)} 小時` : `${Math.max(1, Math.round(remainH * 60))} 分鐘`;
          msg = sp.role === 'pred'
            ? `牠正蜷著省電保溫 zZ，先別吵醒牠囉（剩餘約 ${Math.ceil(state.conserveHours || 0)} 小時耗能減半）`
            : `牠正蜷著睡得香甜 zZ，先別吵醒牠囉（約 ${remainStr} 後再來安撫）`;
          state.bubble = { icon: '💤', text: msg };
          showToast(sp.role === 'pred' ? '本時段已啟動省電保溫' : `本時段已打盹過，約 ${remainStr} 後可再 +5%`);
          saveState();
          renderPet(false);
          return;
        } else {
          state.restLockSlot = curSlot;
          if (sp.role === 'pred') {
            state.conserveHours = 4;
            msg = predMercyNap
              ? `肚子還挺飽的，今天就放「${state.encounter.name || '獵物'}」一馬，先瞇一下省電保溫吧 zZ（4 小時耗能減半）`
              : '輕輕蜷成一團進入省電模式 zZ（接下來 4 小時耗能減半，想補充能量記得去聽風聲找獵物！）';
            showToast('省電保溫啟動：4 小時內耗能減半');
          } else {
            const boost = state.crisis ? 10 : 5;
            state.food = clamp(state.food + boost, 10, 100);
            if (state.crisis && state.food >= 52) {
              state.crisis = null;
              msg = '安靜休息一下、緊繃終於緩解了！危機暫時解除囉 zZ（安心度 +10%）';
            } else {
              msg = `輕輕打個哈欠、把身體蜷起來…陪牠一起安靜打個盹吧 zZ（${statName} +${boost}%）`;
            }
          }
        }
      }
    } else if (kind === 'listen') {
      if (state.evolved) {
        state.encounter = { type: 'kin', id: sp.id, name: sp.name, hoursLeft: 10 };
        state.mood = 'final';
        msg = `風吹過開滿花的草坡，遠方傳來同類「${sp.name}」的呼喚聲，現在這裡好熱鬧呀！`;
        if (state.listenLock && state.listenLock.slot === 'evolved_kin') {
          state.bubble = { icon: '👂', text: msg };
          saveState();
          renderPet(true);
          return;
        }
        state.listenLock = { slot: 'evolved_kin', type: 'kin', summary: `同類「${sp.name}」也在草坡上熱鬧陪伴` };
      } else {
        const slotSizeH = state.mode === 'real' ? 6 : 3;
        const curSlot = Math.floor(state.elapsedHours / slotSizeH);
        if (state.listenLock && state.listenLock.slot === curSlot) {
          const remainH = Math.max(0.1, (curSlot + 1) * slotSizeH - state.elapsedHours);
          const remainStr = remainH >= 1 ? `${Math.ceil(remainH)} 小時` : `${Math.max(1, Math.round(remainH * 60))} 分鐘`;
          msg = `這個時段剛剛才聽過風聲：${state.listenLock.summary}（約 ${remainStr} 後再來聽吧）`;
          state.bubble = { icon: '👂', text: msg };
          showToast(`本時段已觀察，約 ${remainStr} 後更新`);
          saveState();
          renderPet(false);
          return;
        }
        if (!state.hiddenIsland) state.hiddenIsland = buildHiddenIsland(sp.id, loadDone(), loadCoexDone(), COEX_CGS);
        const hi = state.hiddenIsland;
        const prog = state.elapsedHours / state.targetHours;
        const r = Math.random();
        let lockType = 'other';
        let lockSummary = '';
        if (prog >= 0.48 && r < 0.55) {
          clearPredScareFor(state);
          state.encounter = { type: 'kin', id: sp.id, name: sp.name, hoursLeft: 8 };
          state.food = clamp(state.food + 10, 15, 100);
          state.mood = 'calm';
          state.weather = 'sun';
          lockType = 'kin';
          lockSummary = `附近是同類「${sp.name}」`;
          msg = `仔細一聽…草坡另一頭傳來好熟悉的腳步聲！原來是同類「${sp.name}」夥伴耶！`;
        } else if (hi.predId && !hi.predExtinct && r < 0.72) {
          hi.predSeen = true;
          state.encounter = { type: 'pred', id: hi.predId, name: hi.predName, hoursLeft: 3 };
          state.scarePred = hi.predName;
          state.scareLeftHours = 3;
          state.food = clamp(state.food - Math.max(5, 12 + (ensureTrait().scareDelta || 0)), 15, 100);
          syncStormState();
          state.scareCount = (state.scareCount || 0) + 1;
          state.mood = 'nervous';
          state.weather = 'rain';
          const rxL = getPredReaction(sp, state.size, hi.predName, 'first');
          lockType = 'pred';
          lockSummary = rxL.lock;
          msg = rxL.text;
        } else {
          clearPredScareFor(state);
          if (sp.role === 'pred') {
            const prey = pickPredPrey(hi, true);
            state.encounter = { type: 'other', id: prey.id, name: prey.name, hoursLeft: 6 };
            state.mood = 'calm';
            state.weather = 'sun';
            lockType = 'other';
            lockSummary = `鎖定獵物「${prey.name}」出沒，準備捕獵！`;
            msg = `風裡傳來「${prey.name}」的氣味！${sp.name}瞬間豎耳壓低身體——生存有保障囉！`;
          } else {
            hi.neighborSeen = true;
            state.encounter = { type: 'other', id: hi.neighborId, name: hi.neighborName, hoursLeft: 6 };
            state.mood = 'calm';
            state.weather = 'sun';
            lockType = 'other';
            lockSummary = `遠處只有「${hi.neighborName}」安靜活動`;
            msg = `撥開草葉偷看了一下，遠處好像有一隻「${hi.neighborName}」也在安靜生活呢。`;
          }
        }
        state.listenLock = { slot: curSlot, type: lockType, summary: lockSummary };
        if (lockType === 'pred') addMilestone('pred_first', `初遇天敵「${hi.predName}」`, msg, { spriteKey: alertSpriteFor(sp, SPRITES), weather: 'rain', mood: 'nervous' });
        else if (lockType === 'other') {
          if (sp.role === 'pred') {
            const pId = (state.encounter && state.encounter.id) || hi.neighborId;
            const pName = (state.encounter && state.encounter.name) || hi.neighborName;
            const pTier = (pId === hi.largePreyId || specOf(pId).role === 'large') ? 'large' : 'small';
            addMilestone(pTier === 'large' ? 'prey_large_first' : 'prey_small_first', `鎖定${pTier === 'large' ? '大型' : '小型'}獵物「${pName}」`, msg, { spriteKey: SPRITES[`${sp.id}_hunt`] ? `${sp.id}_hunt` : sp.id, weather: 'sun', mood: 'calm' });
          } else {
            addMilestone('neighbor_first', `發現鄰居「${hi.neighborName}」`, msg, { spriteKey: calmSpriteFor(sp, state.size, SPRITES), weather: 'sun', mood: 'calm' });
          }
        } else if (lockType === 'kin') {
          addMilestone('kin_first', `遇見同類「${sp.name}」`, msg, { spriteKey: calmSpriteFor(sp, state.size, SPRITES), weather: 'dusk', mood: 'calm' });
        }
      }
    }
    state.bubble = { icon: kind === 'sun' ? '👀' : kind === 'feed' ? '📔' : kind === 'rest' ? '💤' : '👂', text: msg };
    addDiary(msg, state.mood === 'nervous' ? 'scare' : 'normal');
    saveState();
    renderPet(true);
  }

  // Real Ecology Optional Bonus Minigame (hunt / hunt_power / dodge / power)
  const minigameModal = document.getElementById('minigameModal');
  const mgTitle = document.getElementById('mgTitle');
  const mgDesc = document.getElementById('mgDesc');
  const mgArena = document.getElementById('mgArena');
  const mgLeftImg = document.getElementById('mgLeftImg');
  const mgLeftName = document.getElementById('mgLeftName');
  const mgRightImg = document.getElementById('mgRightImg');
  const mgRightName = document.getElementById('mgRightName');
  const mgVs = document.getElementById('mgVs');
  const mgTimerWrap = document.getElementById('mgTimerWrap');
  const mgTimerBar = document.getElementById('mgTimerBar');
  const mgBoard = document.getElementById('mgBoard');
  const mgResult = document.getElementById('mgResult');
  const mgSkipBtn = document.getElementById('mgSkipBtn');
  const mgStartBtn = document.getElementById('mgStartBtn');
  const mgDoneBtn = document.getElementById('mgDoneBtn');
  const mgCloseBtn = document.getElementById('mgCloseBtn');
  let mgRaf = null;
  let mgTimerId = null;
  let mgResolved = false;

  const BUSH_SVG = '<svg viewBox="0 0 146 96" aria-hidden="true"><circle cx="32" cy="64" r="28" fill="#8fb884"/><circle cx="68" cy="48" r="34" fill="#9ec693"/><circle cx="106" cy="62" r="28" fill="#8ab37f"/><circle cx="52" cy="70" r="26" fill="#add3a3"/><circle cx="88" cy="68" r="24" fill="#b7dcad"/><circle cx="44" cy="52" r="5" fill="#fbcfe8"/><circle cx="44" cy="52" r="2" fill="#fef08a"/><circle cx="74" cy="36" r="5.5" fill="#fff7ed"/><circle cx="74" cy="36" r="2.2" fill="#f59e0b"/><circle cx="96" cy="54" r="4.8" fill="#fde68a"/><circle cx="96" cy="54" r="2" fill="#f97316"/><circle cx="62" cy="66" r="4.6" fill="#f7c6c7"/><circle cx="62" cy="66" r="1.8" fill="#fef08a"/></svg>';

  function stopMinigameTimers() {
    if (mgRaf) { cancelAnimationFrame(mgRaf); mgRaf = null; }
    if (mgTimerId) { clearInterval(mgTimerId); mgTimerId = null; }
  }

  function settleMinigameOutcome(mgType, won) {
    if (mgResolved || !state || !state.encounter) return;
    mgResolved = true;
    stopMinigameTimers();
    const sp = specOf(state.id);
    const enc = state.encounter;
    const targetName = enc.name || '對方';
    const isHuntType = (mgType === 'hunt' || mgType === 'hunt_power');
    let delta = 0;
    let line = '';

    const tNow = ensureTrait();
    const perks = getTraitMgPerks(tNow, mgType);
    const wasStorm = Boolean(state.stormActive);
    if (won) {
      if (isHuntType) {
        delta = (isCurrentPreyLargeFor(state, enc) ? 22 : 16) + perks.bonusDelta;
        state.food = clamp(state.food + delta, 8, 100);
        line = `成功捕食「${targetName}」，暫時飽囉！（飽足與能量 +${delta}%）`;
      } else if (mgType === 'power') {
        delta = 15 + perks.bonusDelta;
        state.food = clamp(state.food + delta, 10, 100);
        clearPredScareFor(state);
        line = `穩穩逼退「${targetName}」！呼～可以安心了！（自在安心度 +${delta}%）`;
      } else {
        delta = 15 + perks.bonusDelta;
        state.food = clamp(state.food + delta, 10, 100);
        clearPredScareFor(state);
        line = `成功躲開「${targetName}」，呼～可以安心了！（自在安心度 +${delta}%）`;
      }
      state.encounter = null;
      state.mood = 'calm';
      if (state.crisis && state.food >= 40) state.crisis = null;
      const stillStorm = syncStormState();
      if (wasStorm && !stillStorm) {
        line += ' 雨過天晴，接下來 6 小時進入喘息緩衝！';
      }
      if (state.listenLock) {
        state.listenLock.summary = isHuntType
          ? `已成功捕食「${targetName}」，暫時飽囉！`
          : `已成功避開「${targetName}」，目前安心！`;
      }
      state.bubble = { icon: isHuntType ? '🍖' : '😌', text: line };
      addDiary(`🎯 ${line}`, 'event');
      mgResult.className = 'mg-result win';
      mgResult.textContent = `🎉 挑戰成功！${line}`;
      showToast(isHuntType ? `捕獵成功 +${delta}%！` : `脫險成功 +${delta}%！`);
    } else {
      const fp = perks.failPenalty;
      delta = -fp;
      state.food = clamp(state.food + delta, sp.role === 'pred' ? 8 : 10, 100);
      if (isHuntType) {
        state.encounter = null;
        state.mood = 'calm';
        line = `「${targetName}」警覺地跑走了…這次撲空了（飽足與能量 -${fp}%），先養精蓄銳吧。`;
      } else {
        enc.minigameDone = true;
        if (mgType === 'power') {
          line = `時機差了一點，沒完全嚇退「${targetName}」（自在安心度 -${fp}%），先保持警戒吧！`;
        } else {
          line = `哎呀，慢了一步被「${targetName}」發現了（自在安心度 -${fp}%），幸好牠還沒靠過來！`;
        }
      }
      syncStormState();
      if (state.listenLock) {
        state.listenLock.summary = isHuntType
          ? `「${targetName}」警覺跑走了，這次撲空了。`
          : `剛才被「${targetName}」發現了，先保持警戒。`;
      }
      state.bubble = { icon: '💦', text: line };
      addDiary(`💨 ${line}`, 'scare');
      mgResult.className = 'mg-result lose';
      mgResult.textContent = `😅 挑戰失敗：${line}`;
      showToast(isHuntType ? `獵物跑走了 -${fp}%` : `這次差一點，維持原狀態 -${fp}%`);
    }
    mgResult.classList.remove('hidden');
    mgSkipBtn.classList.add('hidden');
    mgStartBtn.classList.add('hidden');
    mgDoneBtn.classList.remove('hidden');
    saveState();
    renderPet(true);
  }

  function closeMinigameModal() {
    stopMinigameTimers();
    minigameModal.classList.remove('open');
    minigameModal.setAttribute('aria-hidden', 'true');
  }

  function startMinigameTimer(durationMs, onTimeout) {
    const startAt = Date.now();
    mgTimerWrap.classList.remove('hidden');
    mgTimerBar.style.width = '100%';
    mgTimerId = setInterval(() => {
      const left = Math.max(0, 1 - (Date.now() - startAt) / durationMs);
      mgTimerBar.style.width = `${Math.round(left * 100)}%`;
      if (left <= 0) {
        stopMinigameTimers();
        onTimeout();
      }
    }, 60);
  }

  function launchMinigamePlay(mgType) {
    if (!state || !state.encounter) return;
    const enc = state.encounter;
    const isBushMode = (mgType === 'hunt' || mgType === 'dodge');
    mgStartBtn.classList.add('hidden');
    mgBoard.innerHTML = '';

    if (isBushMode) {
      mgArena.classList.add('hidden');
      const perks = getTraitMgPerks(ensureTrait(), mgType);
      const bushCount = perks.bushCount;
      const secLabel = (perks.durationMs / 1000).toFixed(perks.durationMs % 1000 === 0 ? 0 : 1);
      const positions = generateBushPositions(bushCount);
      const meadow = document.createElement('div');
      meadow.className = 'mg-meadow';

      if (mgType === 'hunt') {
        mgDesc.textContent = `快點！找出微微呼吸膨脹的草叢抓「${enc.name}」！（${secLabel} 秒內）`;
        const targetIdx = Math.floor(Math.random() * bushCount);
        positions.forEach((pos, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mg-bush-btn free-pos' + (i === targetIdx ? (' clue-hunt' + (perks.bigBreathe ? ' big-breathe' : '')) : '');
          btn.style.left = `${pos.x}%`;
          btn.style.top = `${pos.y}%`;
          btn.innerHTML = BUSH_SVG;
          btn.addEventListener('click', () => {
            if (mgResolved) return;
            btn.classList.add('picked');
            if (i === targetIdx) {
              btn.innerHTML = '<span class="mg-bush-outcome">🎉 抓到了！</span>';
              settleMinigameOutcome('hunt', true);
            } else {
              btn.innerHTML = '<span class="mg-bush-outcome">💨 跑走了</span>';
              settleMinigameOutcome('hunt', false);
            }
          });
          meadow.appendChild(btn);
        });
        mgBoard.appendChild(meadow);
        startMinigameTimer(perks.durationMs, () => settleMinigameOutcome('hunt', false));
      } else {
        mgDesc.textContent = `避開「👀」危險視線的草叢，快選安全的草叢躲進去！（${secLabel} 秒內）`;
        const dangers = new Set();
        const dangerCount = bushCount >= 6 ? 2 : 1;
        while (dangers.size < dangerCount) dangers.add(Math.floor(Math.random() * bushCount));
        positions.forEach((pos, i) => {
          const isDanger = dangers.has(i);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mg-bush-btn free-pos' + (isDanger ? ' clue-danger' : '');
          btn.style.left = `${pos.x}%`;
          btn.style.top = `${pos.y}%`;
          btn.innerHTML = BUSH_SVG + (isDanger ? '<span class="mg-bush-eye" aria-hidden="true">👀</span>' : '');
          btn.addEventListener('click', () => {
            if (mgResolved) return;
            btn.classList.add('picked');
            if (!isDanger) {
              btn.innerHTML = '<span class="mg-bush-outcome">✅ 躲好了！</span>';
              settleMinigameOutcome('dodge', true);
            } else {
              btn.innerHTML = '<span class="mg-bush-outcome">💦 被看見</span>';
              settleMinigameOutcome('dodge', false);
            }
          });
          meadow.appendChild(btn);
        });
        mgBoard.appendChild(meadow);
        startMinigameTimer(perks.durationMs, () => settleMinigameOutcome('dodge', false));
      }
    } else {
      mgArena.classList.remove('hidden');
      mgTimerWrap.classList.add('hidden');
      const isPredHuntLarge = (mgType === 'hunt_power');
      mgDesc.textContent = isPredHuntLarge
        ? `抓準指針滑進金色區間，一口氣鎖定「${enc.name}」的破綻！`
        : `指針滑進金色區間時按下按鈕，穩穩逼退「${enc.name}」！`;
      const perks = getTraitMgPerks(ensureTrait(), mgType);
      const zL = perks.zoneLeft;
      const zR = perks.zoneLeft + perks.zoneWidth;
      const wrap = document.createElement('div');
      wrap.className = 'mg-power-wrap';
      wrap.innerHTML = `
        <div class="mg-power-track">
          <div class="mg-power-zone" style="left:${zL}%; width:${perks.zoneWidth}%;"></div>
          <div class="mg-power-cursor" id="mgPowerCursor"></div>
        </div>
        <button type="button" class="mg-stop-btn" id="mgPowerStopBtn">${isPredHuntLarge ? '🔥 抓準破綻撲擊！' : '💪 穩住頂回去！'}</button>
      `;
      mgBoard.appendChild(wrap);
      const cursor = wrap.querySelector('#mgPowerCursor');
      const stopBtn = wrap.querySelector('#mgPowerStopBtn');
      let pos = 0;
      let dir = 1;
      let lastT = performance.now();
      const speed = perks.speed;
      const step = (now) => {
        if (mgResolved) return;
        const dt = (now - lastT) / 1000;
        lastT = now;
        pos += dir * speed * dt;
        if (pos >= 98) { pos = 98; dir = -1; }
        if (pos <= 2) { pos = 2; dir = 1; }
        cursor.style.left = `${pos.toFixed(1)}%`;
        mgRaf = requestAnimationFrame(step);
      };
      mgRaf = requestAnimationFrame(step);
      stopBtn.addEventListener('click', () => {
        if (mgResolved) return;
        const won = (pos >= zL && pos <= zR);
        stopBtn.disabled = true;
        settleMinigameOutcome(mgType, won);
      });
    }
  }

  function openMinigameModal() {
    const mgType = getMinigameTypeForEncounter(state);
    if (!mgType || !state || !state.encounter) return;
    const sp = specOf(state.id);
    const enc = state.encounter;
    mgResolved = false;
    stopMinigameTimers();
    mgResult.classList.add('hidden');
    mgTimerWrap.classList.add('hidden');
    mgSkipBtn.classList.remove('hidden');
    mgStartBtn.classList.remove('hidden');
    mgDoneBtn.classList.add('hidden');
    mgBoard.innerHTML = '';

    mgArena.classList.remove('hidden');
    mgLeftImg.src = SPRITES[resolveSpriteKey()] || SPRITES[sp.id] || '';
    mgLeftName.textContent = sp.name;
    mgRightImg.src = cameoImg.src || SPRITES[enc.id] || '';
    mgRightName.textContent = enc.name || '對方';

    const tGuide = ensureTrait();
    const gp = getTraitMgPerks(tGuide, mgType);
    const traitBadgeHtml = `<div class="mg-trait-badge" style="background:${tGuide.bg}; color:${tGuide.fg}; border:1px solid ${tGuide.bd};">${gp.badgeText}</div>`;
    let guideHtml = '';
    if (mgType === 'hunt') {
      mgTitle.textContent = `🎯 草叢尋獵「${enc.name}」`;
      mgVs.textContent = '尋獵';
      mgDesc.textContent = '準備好再開始！倒數不會偷跑～';
      guideHtml = `草坡上會冒出草叢，仔細找出 <strong>微微呼吸放大</strong> 的那一叢點下去！<br/>成功 <strong>+${16 + gp.bonusDelta}%</strong> 能量｜撲空獵物會跑走 <strong>-${gp.failPenalty}%</strong>｜不玩 <strong>零懲罰</strong><br/>${traitBadgeHtml}`;
    } else if (mgType === 'hunt_power') {
      mgTitle.textContent = `🔥 大型獵物對峙「${enc.name}」`;
      mgVs.textContent = '強襲';
      mgDesc.textContent = '大型獵物不會躲草叢，來正面抓破綻吧！';
      guideHtml = `橫向指針會來回滑動，在指針進入 <strong>中間金色區間</strong> 時按下撲擊！<br/>成功 <strong>+${22 + gp.bonusDelta}%</strong> 能量｜失敗獵物會逃走 <strong>-${gp.failPenalty}%</strong>｜不玩 <strong>零懲罰</strong><br/>${traitBadgeHtml}`;
    } else if (mgType === 'dodge') {
      mgTitle.textContent = `🙈 草叢快閃「${enc.name}」`;
      mgVs.textContent = '躲藏';
      mgDesc.textContent = '準備好再開始！倒數不會偷跑～';
      guideHtml = `避開浮著 <strong>👀</strong> 光暈的草叢，快選安全的草叢躲起來！<br/>成功 <strong>+${15 + gp.bonusDelta}%</strong> 安心並解除警戒｜失敗 <strong>-${gp.failPenalty}%</strong>｜不玩 <strong>零懲罰</strong><br/>${traitBadgeHtml}`;
    } else {
      mgTitle.textContent = `💪 穩住對峙「${enc.name}」`;
      mgVs.textContent = '對峙';
      mgDesc.textContent = '準備好再開始，抓準時機逼退天敵！';
      guideHtml = `橫向指針滑進 <strong>中間金色區間</strong> 時按下按鈕，就能穩穩嚇退天敵！<br/>成功 <strong>+${15 + gp.bonusDelta}%</strong> 安心並解除警戒｜失敗 <strong>-${gp.failPenalty}%</strong>｜不玩 <strong>零懲罰</strong><br/>${traitBadgeHtml}`;
    }

    const guide = document.createElement('div');
    guide.className = 'mg-guide-box';
    guide.innerHTML = guideHtml;
    mgBoard.appendChild(guide);

    mgStartBtn.onclick = () => launchMinigamePlay(mgType);
    minigameModal.classList.add('open');
    minigameModal.setAttribute('aria-hidden', 'false');
  }

  // Event bindings
  cameoWrap.addEventListener('click', (e) => {
    if (getMinigameTypeForEncounter(state)) {
      e.stopPropagation();
      openMinigameModal();
    }
  });
  mgSkipBtn.addEventListener('click', closeMinigameModal);
  mgDoneBtn.addEventListener('click', closeMinigameModal);
  mgCloseBtn.addEventListener('click', closeMinigameModal);

  document.querySelectorAll('.mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      gameMode = btn.dataset.gameMode;
      selectedId = null;
      renderIntro();
    });
  });
  document.querySelectorAll('.role-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      pickMode = btn.dataset.mode;
      selectedId = null;
      document.querySelectorAll('.role-tab').forEach((b) => b.classList.toggle('active', b === btn));
      renderIntro();
    });
  });
  btnStart.addEventListener('click', () => startPet());
  btnSwitch.addEventListener('click', () => {
    state = null;
    diaryTab = 'all';
    removePetState();
    selectedId = null;
    renderIntro();
  });
  stageScene.addEventListener('click', () => {
    if (!state) return;
    const sp = specOf(state.id);
    state.bubble = pickInnerThoughtFor(state, sp, state.size, state.elapsedHours / state.targetHours);
    renderPet(true);
  });

  document.getElementById('actSun').addEventListener('click', () => interact('sun'));
  document.getElementById('actFeed').addEventListener('click', () => interact('feed'));
  document.getElementById('actRest').addEventListener('click', () => interact('rest'));
  document.getElementById('actListen').addEventListener('click', () => interact('listen'));

  document.getElementById('btnSim12').addEventListener('click', () => {
    if (!state) return;
    advanceHours(12, false);
    renderPet(true);
    showToast('測試快轉 +12 小時');
  });
  document.getElementById('btnSimEnd').addEventListener('click', () => {
    if (!state) return;
    const rem = Math.max(0.5, state.targetHours - state.elapsedHours);
    advanceHours(rem, false);
    renderPet(true);
  });

  btnIslandInfo.addEventListener('click', openIslandModal);
  btnCloseIsland.addEventListener('click', () => islandModal.classList.remove('open'));
  islandModal.addEventListener('click', (e) => { if (e.target === islandModal) islandModal.classList.remove('open'); });
  btnAlbum.addEventListener('click', openAlbum);
  btnCloseAlbum.addEventListener('click', () => albumModal.classList.remove('open'));
  albumModal.addEventListener('click', (e) => { if (e.target === albumModal) albumModal.classList.remove('open'); });
  btnCloseOffline.addEventListener('click', () => offlineModal.classList.remove('open'));

  // Secret dev toggle: tap "孤島日記" title 5 times to show/hide fast-forward buttons
  const brandTitle = document.getElementById('brandTitle');
  const testRowEl = document.getElementById('testRow');
  let devTapCount = 0;
  let devTapTimer = null;
  if (brandTitle && testRowEl) {
    brandTitle.addEventListener('click', () => {
      devTapCount += 1;
      clearTimeout(devTapTimer);
      devTapTimer = setTimeout(() => { devTapCount = 0; }, 2200);
      if (devTapCount >= 5) {
        devTapCount = 0;
        const nowHidden = testRowEl.classList.toggle('hidden');
        showToast(nowHidden ? '已隱藏測試按鈕' : '🛠️ 已開啟測試快轉模式');
      }
    });
  }

  btnHelp.addEventListener('click', () => helpModal.classList.add('open'));
  btnCloseHelp.addEventListener('click', () => helpModal.classList.remove('open'));
  helpModal.addEventListener('click', (e) => { if (e.target === helpModal) helpModal.classList.remove('open'); });
  tabDiaryAll.addEventListener('click', () => { diaryTab = 'all'; renderPet(false); });
  tabDiaryMs.addEventListener('click', () => { diaryTab = 'milestone'; renderPet(false); });
  btnOpenRecap.addEventListener('click', openRecapModal);
  btnCgRecap.addEventListener('click', openRecapModal);
  btnCloseRecap.addEventListener('click', () => { stopRecapTimer(); recapModal.classList.remove('open'); });
  recapModal.addEventListener('click', (e) => { if (e.target === recapModal) { stopRecapTimer(); recapModal.classList.remove('open'); } });
  btnRecapPrev.addEventListener('click', () => {
    recapPlaying = false; stopRecapTimer();
    recapIdx = Math.max(0, recapIdx - 1);
    renderRecapFrame();
  });
  btnRecapNext.addEventListener('click', () => {
    const list = ensureMilestones();
    recapPlaying = false; stopRecapTimer();
    recapIdx = Math.min(list.length - 1, recapIdx + 1);
    renderRecapFrame();
  });
  btnRecapPlay.addEventListener('click', () => {
    const list = ensureMilestones();
    if (!recapPlaying && recapIdx >= list.length - 1) recapIdx = 0;
    recapPlaying = !recapPlaying;
    renderRecapFrame();
    if (recapPlaying) startRecapTimer(); else stopRecapTimer();
  });
  btnCgKeep.addEventListener('click', () => {
    cgModal.classList.remove('open');
    showToast('已收藏到右上角 CG 相簿囉！');
  });
  btnCgNext.addEventListener('click', () => {
    cgModal.classList.remove('open');
    if (state && state.mode) gameMode = state.mode;
    selectedId = null;
    startPet();
  });

  // Register PWA service worker safely on HTTP/HTTPS origins with immediate update checks
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof location !== 'undefined' && location.protocol.startsWith('http')) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || swReloading) return;
      swReloading = true;
      location.reload();
    });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => { if (reg && reg.update) reg.update().catch(() => {}); })
      .catch(() => {});
  }

  // Boot: resume real-time pet or open intro
  state = loadPetState();
  if (state && state.id) {
    if (!state.mode) state.mode = 'fairy';
    gameMode = state.mode;
    syncRealTime();
    renderPet(false);
  } else {
    renderIntro();
  }

  // Check real-time clock every minute while open
  setInterval(() => {
    if (state) {
      if (!state.evolved) syncRealTime();
      renderPet(false);
    }
  }, 60000);
})(typeof window !== 'undefined' ? window : globalThis);
