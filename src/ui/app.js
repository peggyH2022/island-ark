/* Main UI Orchestrator for Island Diary (Silent Storybook PWA)
 * Delegates interactions to src/core/interact.js and modals/album/minigame to src/ui/*.js
 */
(function (root) {
  if (typeof document === 'undefined') return;

  const D = root.IslandDiary || {};
  const {
    APP_VERSION,
    SPECIES,
    REAL_META,
    COEX_META,
    allSpeciesList,
    specOf,
    ensureTraitFor,
    canHideInBush,
    getBeFarewellBubble,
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
    makeCgRecapKey,
    saveCgRecapEntry,
    syncStormStateFor,
    getStormNapsNeededFor,
    isStormReliefActive,
    ensureMilestonesFor,
    getMinigameTypeForEncounter,
    clamp,
    getUncollectedEndingsFor,
    ensurePredPrey,
    clearPredScareFor,
    resolveSpriteKeyFor,
    createPetState,
    stepSimulationHours,
    applyInteraction,
    escapeHtml,
    scheduleCgPreload,
    showToast,
    createModalsController,
    createBackupAlbumController,
    createMinigameController
  } = D;

  let state = null;
  let gameMode = 'fairy'; // 'fairy' | 'real'
  let pickMode = 'random';
  let selectedId = null;
  let diaryTab = 'all';

  // Core DOM refs
  const introScreen = document.getElementById('introScreen');
  const petScreen = document.getElementById('petScreen');
  const speciesGrid = document.getElementById('speciesGrid');
  const btnStart = document.getElementById('btnStart');
  const btnAlbum = document.getElementById('btnAlbum');
  const btnSwitch = document.getElementById('btnSwitch');
  const btnIslandInfo = document.getElementById('btnIslandInfo');
  const petWrap = document.getElementById('petWrap');
  const bushFront = document.getElementById('bushFront');
  const roleTabs = document.getElementById('roleTabs');
  const tabRolePred = document.getElementById('tabRolePred');
  const introEmoji = document.getElementById('introEmoji');
  const introTitle = document.getElementById('introTitle');
  const introDesc = document.getElementById('introDesc');
  const pityBanner = document.getElementById('pityBanner');
  const modePill = document.getElementById('modePill');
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
  const offlineModal = document.getElementById('offlineModal');
  const offTitle = document.getElementById('offTitle');
  const offBody = document.getElementById('offBody');
  const offMsBox = document.getElementById('offMsBox');
  const btnCloseOffline = document.getElementById('btnCloseOffline');
  const btnHelp = document.getElementById('btnHelp');
  const helpModal = document.getElementById('helpModal');
  const btnCloseHelp = document.getElementById('btnCloseHelp');
  const tabDiaryAll = document.getElementById('tabDiaryAll');
  const tabDiaryMs = document.getElementById('tabDiaryMs');
  const msPanel = document.getElementById('msPanel');
  const msList = document.getElementById('msList');
  const msCountText = document.getElementById('msCountText');

  function getSprites() {
    return (root.ISLAND_ART && root.ISLAND_ART.SPRITES) || {};
  }

  // Author avatar & visible version indicator
  const authorAvatarImg = document.getElementById('authorAvatarImg');
  if (authorAvatarImg && root.ISLAND_ART && root.ISLAND_ART.AUTHOR_AVATAR) {
    authorAvatarImg.src = root.ISLAND_ART.AUTHOR_AVATAR;
  }
  const brandSubEl = document.querySelector('.brand small');
  if (brandSubEl && APP_VERSION) {
    brandSubEl.textContent = `陪一隻小動物，走過真實生態的演化旅程・${APP_VERSION}`;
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
    return resolveSpriteKeyFor(state, getSprites());
  }

  function ensureMilestones() {
    const SPRITES = getSprites();
    return ensureMilestonesFor(state, {
      SPRITES,
      COEX_META,
      REAL_META,
      ensurePredPrey,
      resolveSpriteKey: (st) => resolveSpriteKeyFor(st, SPRITES)
    });
  }

  function saveEndingRecap(kind, key) {
    if (!state) return;
    const recapKey = makeCgRecapKey(kind, key);
    if (!recapKey) return;
    const list = ensureMilestones();
    saveCgRecapEntry(recapKey, {
      speciesId: state.id,
      endOutcome: state.endOutcome || null,
      milestones: list,
      savedAt: Date.now()
    });
  }

  function renderIntro() {
    const SPRITES = getSprites();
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
        : (getUncollectedEndingsFor(s, done, coexDone, COEX_META).length === 0);
      return `
      <button type="button" class="sp-pick ${selectedId === s.id ? 'active' : ''} ${isCleared ? 'done' : ''}" data-sid="${escapeHtml(s.id)}">
        <img src="${SPRITES[s.id] || ''}" alt="${escapeHtml(s.name)}" />
        <span>${escapeHtml(s.name)}</span>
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
    const allPending = SPECIES.filter((s) => getUncollectedEndingsFor(s, done, coexDone, COEX_META).length > 0);
    let pool = allPending.filter((s) => (pickMode === 'random' ? true : s.role === pickMode));
    if (pool.length === 0) {
      if (allPending.length === 0) {
        showToast('全部 14 張童話與共存 CG 都收集完囉！相簿已永久保留，歡迎自由重遊～');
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
      coexCgs: COEX_META
    });
    const bornTr = ensureTrait();
    showToast(`${isReal ? '［真實生態］' : ''}這隻「${bornTr.icon} ${bornTr.name}」的${sp.name}踏上孤島囉！`);
    saveState();
    renderPet(true);
  }

  function renderPet(pop = false) {
    if (!state) return renderIntro();
    const SPRITES = getSprites();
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
    const isBeOrSilentEnd = Boolean(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent'));
    if (isBeOrSilentEnd) {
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
    petImg.src = SPRITES[spriteKey] || SPRITES[sp.id] || '';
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
    const isSleeping = (spriteKey === `${sp.id}_sleep`);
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

    // Diary list & Milestones tab (escaped against XSS from tampered imports)
    const msArr = ensureMilestones();
    tabDiaryAll.classList.toggle('active', diaryTab === 'all');
    tabDiaryMs.classList.toggle('active', diaryTab === 'milestone');
    diaryList.classList.toggle('hidden', diaryTab !== 'all');
    msPanel.classList.toggle('hidden', diaryTab !== 'milestone');
    const safeType = (t) => (/^(normal|event|scare|eco)$/.test(String(t || '')) ? t : 'normal');
    diaryList.innerHTML = (state.logs || []).slice(0, 10).map((l) =>
      `<div class="diary-item ${safeType(l.type)}"><small>${Number(l.h) || 0}h</small>${escapeHtml(l.text)}</div>`
    ).join('');
    msCountText.textContent = `已記錄 ${msArr.length} 個轉折點`;
    msList.innerHTML = msArr.map((m) => `
      <div class="ms-item">
        <img src="${SPRITES[m.spriteKey] || SPRITES[sp.id] || ''}" alt="${escapeHtml(m.title)}" />
        <div class="ms-body">
          <div class="ms-head"><span>${escapeHtml(m.title)}</span><span class="ms-meta">第${Number(m.day) || 1}天・${Math.round((Number(m.size) || 1) * 100)}%</span></div>
          <div class="ms-note">${escapeHtml(m.note)}</div>
        </div>
      </div>
    `).join('');
  }

  // Shared UI context for sub-controllers
  const ctx = {
    getState: () => state,
    setState: (s) => { state = s; },
    getGameMode: () => gameMode,
    setGameMode: (m) => { gameMode = m; },
    setSelectedId: (id) => { selectedId = id; },
    saveState,
    ensureTrait,
    syncStormState,
    resolveSpriteKey,
    ensureMilestones,
    renderIntro,
    renderPet,
    startPet
  };

  const modals = createModalsController(ctx);
  const albumBackup = createBackupAlbumController(ctx, modals);
  const minigameUi = createMinigameController(ctx);

  function advanceHours(dh, fromOffline = false) {
    if (!state || dh <= 0) return;
    const sp = specOf(state.id);
    const res = stepSimulationHours(state, dh, {
      SPRITES: getSprites(),
      COEX_CGS: COEX_META,
      COEX_META,
      done: loadDone(),
      coexDone: loadCoexDone()
    });
    if (!res || !res.progressed) return;

    if (res.ending) {
      if (res.ending.kind === 'real_be') {
        markRealUnlocked(res.ending.key);
        saveEndingRecap('real', res.ending.key);
        savePity(true);
        saveState();
        renderPet(true);
        modals.openRealCgModal(res.ending.key, true);
        return;
      }
      if (res.ending.kind === 'real_pred_he') {
        markRealUnlocked(res.ending.key);
        markRealSpeciesHe(res.ending.key);
        saveEndingRecap('real', res.ending.key);
        savePity(false);
        saveState();
        renderPet(true);
        modals.openRealCgModal(res.ending.key, true);
        return;
      }
      if (res.ending.realSurvived) {
        markRealSpeciesHe(sp.id);
        savePity(false);
      }
      if (res.ending.kind === 'coex') {
        markCoexDone(res.ending.key);
        saveEndingRecap('coex', res.ending.key);
        saveState();
        renderPet(true);
        modals.openCoexCgModal(res.ending.key, true);
        return;
      }
      if (res.ending.kind === 'solo_he') {
        markDone(sp.id);
        saveEndingRecap('solo', sp.id);
        saveState();
        renderPet(true);
        modals.openCgModal(sp, true);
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
        offMsBox.innerHTML = `<strong>⭐ 期間達成 ${newMs.length} 個大事紀：</strong><br/>` + newMs.map((m) => `・${escapeHtml(m.title)}`).join('<br/>');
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

  function interact(kind) {
    if (!state) return;
    const res = applyInteraction(state, kind, {
      SPRITES: getSprites(),
      COEX_META,
      done: loadDone(),
      coexDone: loadCoexDone()
    });
    if (!res || !res.handled) return;
    if (res.toast) showToast(res.toast);
    if (res.save) saveState();
    renderPet(Boolean(res.pop));
  }

  // Bind sub-controllers & core events
  modals.bindEvents();
  albumBackup.bindEvents();
  minigameUi.bindEvents();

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
    const isBeEnd = Boolean(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent'));
    if (isBeEnd) return;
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

  btnIslandInfo.addEventListener('click', modals.openIslandModal);
  btnAlbum.addEventListener('click', albumBackup.openAlbum);
  btnCloseOffline.addEventListener('click', () => offlineModal.classList.remove('open'));
  btnHelp.addEventListener('click', () => helpModal.classList.add('open'));
  btnCloseHelp.addEventListener('click', () => helpModal.classList.remove('open'));
  helpModal.addEventListener('click', (e) => { if (e.target === helpModal) helpModal.classList.remove('open'); });
  tabDiaryAll.addEventListener('click', () => { diaryTab = 'all'; renderPet(false); });
  tabDiaryMs.addEventListener('click', () => { diaryTab = 'milestone'; renderPet(false); });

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

  // Instant foreground sync when returning to mobile PWA / background browser tab
  function onForegroundResume() {
    if (!state) return;
    if (!state.evolved) syncRealTime();
    renderPet(false);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') onForegroundResume();
  });
  window.addEventListener('pageshow', (e) => {
    if (e && e.persisted) onForegroundResume();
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

  // Boot: resume real-time pet or open intro, then idle-preload CG bundle
  state = loadPetState();
  if (state && state.id) {
    if (!state.mode) state.mode = 'fairy';
    gameMode = state.mode;
    syncRealTime();
    renderPet(false);
  } else {
    renderIntro();
  }
  scheduleCgPreload();

  // Check real-time clock every minute while open
  setInterval(() => {
    if (state) {
      if (!state.evolved) syncRealTime();
      renderPet(false);
    }
  }, 60000);
})(typeof window !== 'undefined' ? window : globalThis);
