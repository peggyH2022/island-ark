/* CG Ending Modals, Island Silhouette Modal & Evolution Time-Lapse Recap */
(function (root) {
  function createModalsController(ctx) {
    const D = root.IslandDiary || {};
    const {
      REAL_META,
      COEX_META,
      SOLO_FIELD_NOTES,
      COEX_FIELD_NOTES,
      REAL_FIELD_NOTES,
      specOf,
      canHideInBush,
      loadDone,
      loadCoexDone,
      loadRealLog,
      makeCgRecapKey,
      sanitizeCgRecapSnapshot,
      loadCgRecaps,
      saveCgRecapEntry,
      clamp,
      ensurePredPrey,
      escapeHtml,
      ensureCgArtLoaded,
      setCgFieldNote,
      showToast
    } = D;

    const cgModal = document.getElementById('cgModal');
    const cgBadge = document.getElementById('cgBadge');
    const cgImg = document.getElementById('cgImg');
    const cgTitle = document.getElementById('cgTitle');
    const cgDesc = document.getElementById('cgDesc');
    const cgStats = document.getElementById('cgStats');
    const btnCgKeep = document.getElementById('btnCgKeep');
    const btnCgNext = document.getElementById('btnCgNext');

    const islandModal = document.getElementById('islandModal');
    const btnCloseIsland = document.getElementById('btnCloseIsland');
    const islandResList = document.getElementById('islandResList');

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
    const btnOpenRecap = document.getElementById('btnOpenRecap');
    const btnCgRecap = document.getElementById('btnCgRecap');
    const cgRecapMissing = document.getElementById('cgRecapMissing');

    let recapIdx = 0;
    let recapPlaying = true;
    let recapTimer = null;
    let activeCgRecap = null;
    let currentRecapSource = null;

    function getSprites() {
      return (root.ISLAND_ART && root.ISLAND_ART.SPRITES) || {};
    }

    function computeJourneyStamp(isCoex = false) {
      if (isCoex) return '🌈 溫柔共存';
      const state = ctx.getState();
      const avg = (state && state.foodSamples) ? (state.foodSum / state.foodSamples) : 72;
      const scares = (state && state.scareCount) ? state.scareCount : 0;
      if (scares >= 2 || avg < 62) return '🌧️ 勇敢小冒險家';
      if (avg >= 78) return '☀️ 悠哉島主';
      return '🌿 靜謐旅人';
    }

    function matchesCurrentEnding(state, kind, key) {
      if (!state || !state.evolved || !state.endOutcome) return false;
      const eo = state.endOutcome;
      if (kind === 'solo') return eo.type === 'he' && state.id === key && eo.key === key;
      if (kind === 'coex') return eo.type === 'coex' && eo.key === key;
      if (kind === 'real') {
        const isPredHe = (eo.type === 'he' && state.role === 'pred');
        return (eo.type === 'be' || eo.type === 'silent' || isPredHe) && eo.key === key;
      }
      return false;
    }

    function buildLiveRecapSnapshot(state) {
      if (!state) return null;
      return sanitizeCgRecapSnapshot({
        speciesId: state.id,
        endOutcome: state.endOutcome || null,
        milestones: ctx.ensureMilestones(),
        savedAt: Date.now()
      });
    }

    function resolveCgRecapSnapshot(kind, key, isEnding) {
      const state = ctx.getState();
      const recapKey = makeCgRecapKey(kind, key);
      if (isEnding && state) {
        return buildLiveRecapSnapshot(state);
      }
      const map = loadCgRecaps();
      if (recapKey && map[recapKey]) {
        return map[recapKey];
      }
      if (matchesCurrentEnding(state, kind, key)) {
        const snap = buildLiveRecapSnapshot(state);
        if (recapKey && snap) saveCgRecapEntry(recapKey, snap);
        return snap;
      }
      return null;
    }

    function applyCgRecapState(snapshot) {
      activeCgRecap = snapshot || null;
      const hasRecap = Boolean(activeCgRecap && Array.isArray(activeCgRecap.milestones) && activeCgRecap.milestones.length > 0);
      btnCgRecap.classList.toggle('hidden', !hasRecap);
      if (cgRecapMissing) cgRecapMissing.classList.toggle('hidden', hasRecap);
    }

    function getActiveRecapContext() {
      if (currentRecapSource && Array.isArray(currentRecapSource.milestones) && currentRecapSource.milestones.length > 0) {
        return {
          sp: specOf(currentRecapSource.speciesId),
          endOutcome: currentRecapSource.endOutcome || null,
          list: currentRecapSource.milestones
        };
      }
      const state = ctx.getState();
      if (!state) return null;
      return {
        sp: specOf(state.id),
        endOutcome: state.endOutcome || null,
        list: ctx.ensureMilestones()
      };
    }

    function openCgModal(sp, isEnding = true) {
      const state = ctx.getState();
      cgBadge.className = 'badge-gold';
      cgBadge.textContent = isEnding ? '🏆 演化成就達成' : '🖼️ 珍藏演化 CG';
      cgImg.src = (root.ISLAND_ART && root.ISLAND_ART.CGS && root.ISLAND_ART.CGS[sp.id]) || '';
      cgTitle.textContent = `${sp.finalName}｜${sp.cgTitle}`;
      cgDesc.textContent = sp.cgTitle + '——' + (sp.role === 'large'
        ? '在資源有限的孤島上，溫柔縮小體型成了最聰明的生存解答。'
        : '遠離天敵壓力後，牠終於能放鬆長大、成為這座島的守護者。');
      setCgFieldNote(SOLO_FIELD_NOTES[sp.id] || sp.real, '📖 真實生態檔案');
      const hrs = state && state.id === sp.id ? Math.round(state.elapsedHours) : '—';
      const sPct = state && state.id === sp.id ? Math.round(state.size * 100) + '%' : '—';
      const tr = ctx.ensureTrait();
      cgStats.innerHTML = isEnding
        ? `<span class="stat-pill">陪伴 ${hrs} 小時</span><span class="stat-pill">最終體型 ${sPct}</span><span class="stat-pill">${escapeHtml(tr.icon)} ${escapeHtml(tr.name)}</span><span class="stat-pill">${escapeHtml(computeJourneyStamp(false))}</span><span class="stat-pill">成就 ${loadDone().length}/8</span>`
        : '<span class="stat-pill">專屬華麗版 CG</span>';
      applyCgRecapState(resolveCgRecapSnapshot('solo', sp.id, isEnding));
      btnCgKeep.textContent = isEnding ? '💾 收藏這張 CG 結束' : '關閉';
      btnCgNext.classList.toggle('hidden', !isEnding);
      cgModal.classList.add('open');
      ensureCgArtLoaded().then((art) => {
        if (art && art.CGS && art.CGS[sp.id]) cgImg.src = art.CGS[sp.id];
      });
    }

    function openCoexCgModal(coexKey, isEnding = true) {
      const meta = COEX_META[coexKey];
      if (!meta) return;
      const state = ctx.getState();
      cgBadge.className = 'badge-gold';
      cgBadge.textContent = isEnding ? '🤝 和平共存隱藏結局' : '🖼️ 珍藏雙人共存 CG';
      cgImg.src = (root.ISLAND_ART && root.ISLAND_ART.COEX_CGS && root.ISLAND_ART.COEX_CGS[coexKey]) || '';
      cgTitle.textContent = `${meta.pair}｜${meta.title}`;
      cgDesc.textContent = meta.desc;
      setCgFieldNote(COEX_FIELD_NOTES[coexKey] || '', '📖 真實生態檔案｜共生與棲位分化');
      const hrs = state ? Math.round(state.elapsedHours) : '—';
      const sPct = state ? Math.round(state.size * 100) + '%' : '—';
      const tr = ctx.ensureTrait();
      cgStats.innerHTML = isEnding
        ? `<span class="stat-pill">共存 ${hrs} 小時</span><span class="stat-pill">${escapeHtml(tr.icon)} ${escapeHtml(tr.name)}</span><span class="stat-pill">${escapeHtml(computeJourneyStamp(true))}</span><span class="stat-pill">體型 ${sPct}（溫和分享）</span><span class="stat-pill">總 CG ${loadDone().length + loadCoexDone().length}/14</span>`
        : '<span class="stat-pill">專屬雙人共存 CG</span>';
      applyCgRecapState(resolveCgRecapSnapshot('coex', coexKey, isEnding));
      btnCgKeep.textContent = isEnding ? '💾 收藏這張 CG 結束' : '關閉';
      btnCgNext.classList.toggle('hidden', !isEnding);
      cgModal.classList.add('open');
      ensureCgArtLoaded().then((art) => {
        if (art && art.COEX_CGS && art.COEX_CGS[coexKey]) cgImg.src = art.COEX_CGS[coexKey];
      });
    }

    function openRealCgModal(key, isEnding = true) {
      const meta = REAL_META[key];
      if (!meta) return;
      const state = ctx.getState();
      cgBadge.className = 'badge-gold' + (meta.kind === 'be' ? ' be' : meta.kind === 'silent' ? ' silent' : '');
      cgBadge.textContent = meta.badge;
      cgImg.src = (root.ISLAND_ART && root.ISLAND_ART.REAL_CGS && root.ISLAND_ART.REAL_CGS[key]) || '';
      cgTitle.textContent = meta.title;
      cgDesc.textContent = meta.desc;
      setCgFieldNote(
        REAL_FIELD_NOTES[key] || '',
        meta.kind === 'silent'
          ? '📖 真實生態檔案｜滅絕瀑布效應'
          : meta.kind === 'be'
            ? '📖 真實生態檔案｜為何會退場？'
            : '📖 真實生態檔案｜孤島掠食者'
      );
      const hrs = state ? Math.round(state.elapsedHours) : '—';
      const logCount = loadRealLog().unlocked.length;
      const tr = ctx.ensureTrait();
      cgStats.innerHTML = isEnding
        ? `<span class="stat-pill">歷時 ${hrs} 小時</span><span class="stat-pill">${escapeHtml(tr.icon)} ${escapeHtml(tr.name)}</span><span class="stat-pill">${meta.kind === 'pred_he' ? '🏆 奇蹟存活' : meta.kind === 'silent' ? '🌑 隱藏結局' : '🍃 下輪保底啟動'}</span><span class="stat-pill">生態手記 ${logCount}/7</span>`
        : '<span class="stat-pill">真實生態手記 CG</span>';
      applyCgRecapState(resolveCgRecapSnapshot('real', key, isEnding));
      btnCgKeep.textContent = isEnding ? '💾 收錄到手記' : '關閉';
      btnCgNext.classList.toggle('hidden', !isEnding);
      cgModal.classList.add('open');
      ensureCgArtLoaded().then((art) => {
        if (art && art.REAL_CGS && art.REAL_CGS[key]) cgImg.src = art.REAL_CGS[key];
      });
    }

    function openIslandModal() {
      const state = ctx.getState();
      if (!state) return;
      const SPRITES = getSprites();
      const sp = specOf(state.id);
      const hi = state.hiddenIsland || {};
      const nSpec = hi.neighborId ? specOf(hi.neighborId) : null;
      const safePredName = escapeHtml(hi.predName || '掠食者');
      const predRow = !hi.predId
        ? '<div class="island-res-row"><div class="island-res-q">🌿</div><div class="island-res-info">沒有掠食者<small>這座島非常安靜安全</small></div></div>'
        : hi.predExtinct
          ? `<div class="island-res-row"><img src="${SPRITES[hi.predId] || ''}" alt="${safePredName}" style="opacity:0.4; filter:grayscale(1);"/><div class="island-res-info">${safePredName}（已離開）<small>因 1/10 法則能量攝取不足而滅絕／退場</small></div></div>`
          : hi.predSeen
            ? `<div class="island-res-row"><img src="${SPRITES[hi.predId] || ''}" alt="${safePredName}"/><div class="island-res-info">⚠️ ${safePredName}<small>${canHideInBush(sp, state.size) ? '正在島上巡邏中，遇到記得躲起來！' : '正在島上巡邏中，保持警戒拉開距離！'}</small></div></div>`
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
        ? `<div class="island-res-row"><img src="${SPRITES[nKey] || ''}" alt="${escapeHtml(nTitle)}"/><div class="island-res-info">${escapeHtml(nTitle)}<small>${escapeHtml(nSub)}</small></div></div>`
        : '<div class="island-res-row"><div class="island-res-q">？</div><div class="island-res-info">神秘鄰居<small>主角還沒親眼看過牠呢</small></div></div>';

      const isBeOrSilentEnd = Boolean(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent'));
      const heroLabel = isBeOrSilentEnd
        ? `${sp.name}（已收錄留白手記）`
        : (state.evolved ? sp.finalName : sp.name);

      if (sp.role === 'pred') {
        ensurePredPrey(hi);
        const sP = specOf(hi.smallPreyId);
        const lP = specOf(hi.largePreyId);
        const smallRow = hi.smallPreySeen
          ? `<div class="island-res-row"><img src="${SPRITES[sP.id] || ''}" alt="${escapeHtml(sP.name)}"/><div class="island-res-info">🎯 小型獵物：${escapeHtml(sP.name)}<small>${heroPredActive ? '受掠食壓力抑制，維持普通體型' : '已暫無天敵威脅'}</small></div></div>`
          : '<div class="island-res-row"><div class="island-res-q">？</div><div class="island-res-info">未知小型獵物<small>多聽風聲或隨時間巡視草叢就會發現</small></div></div>';
        const lKey = (modalProg >= 0.65 && SPRITES[`${lP.id}_dwarf`]) ? `${lP.id}_dwarf` : lP.id;
        const largeRow = hi.largePreySeen
          ? `<div class="island-res-row"><img src="${SPRITES[lKey] || ''}" alt="${escapeHtml(lP.name)}"/><div class="island-res-info">🎯 大型獵物：${escapeHtml(modalProg >= 0.65 ? lP.finalName : lP.name)}<small>體型較大，是這座孤島穩定的能量來源</small></div></div>`
          : '<div class="island-res-row"><div class="island-res-q">？</div><div class="island-res-info">未知大型獵物<small>繼續巡視草坡與海風，說不定能遇見</small></div></div>';
        islandResList.innerHTML = `
          <div class="island-res-row"><img src="${SPRITES[ctx.resolveSpriteKey()] || ''}" alt="${escapeHtml(sp.name)}"/><div class="island-res-info">⭐ ${escapeHtml(heroLabel)}（你・掠食者）<small>目前體型 ${Math.round(state.size * 100)}%｜飽足與能量 ${state.food}%</small></div></div>
          ${smallRow}
          ${largeRow}
        `;
      } else {
        islandResList.innerHTML = `
          <div class="island-res-row"><img src="${SPRITES[ctx.resolveSpriteKey()] || ''}" alt="${escapeHtml(sp.name)}"/><div class="island-res-info">⭐ ${escapeHtml(heroLabel)}（你）<small>目前體型 ${Math.round(state.size * 100)}%｜自在安心度 ${state.food}%</small></div></div>
          ${neighRow}
          ${predRow}
        `;
      }
      islandModal.classList.add('open');
    }

    function renderRecapFrame() {
      const rctx = getActiveRecapContext();
      if (!rctx || !rctx.list.length) return;
      const SPRITES = getSprites();
      const { sp, endOutcome, list } = rctx;
      recapIdx = clamp(recapIdx, 0, list.length - 1);
      const m = list[recapIdx];
      recapDayPill.textContent = `第 ${m.day} 天・${Math.round(m.h)}h`;
      recapSizePill.textContent = `體型 ${Math.round(m.size * 100)}%`;
      recapCapTitle.textContent = m.title;
      recapCapNote.textContent = m.note;
      recapStage.className = 'recap-stage ' + ((m.kind === 'evolved' && m.weather !== 'dusk') ? 'final' : (m.weather === 'rain' ? 'rain' : (m.weather === 'dusk' ? 'dusk' : '')));
      recapPet.src = SPRITES[m.spriteKey] || SPRITES[sp.id] || '';
      const basePx = sp.role === 'pred' ? 110 : sp.role === 'large' ? 116 : 58;
      const px = Math.round(clamp(basePx * m.size, 52, 138));
      recapPet.style.width = `${px}px`;
      recapPet.style.height = `${px}px`;
      recapPet.classList.toggle('hiding', m.kind === 'pred_first' && canHideInBush(sp, m.size));
      const isRecapBeEnd = (m.kind === 'evolved') && (
        (endOutcome && (endOutcome.type === 'be' || endOutcome.type === 'silent')) ||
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
        const rctx = getActiveRecapContext();
        if (!recapPlaying || !rctx || !rctx.list.length) return;
        const { list } = rctx;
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

    function openRecapModal(snapshot = null) {
      currentRecapSource = (snapshot && Array.isArray(snapshot.milestones) && snapshot.milestones.length > 0)
        ? snapshot
        : null;
      const rctx = getActiveRecapContext();
      if (!rctx || !rctx.list.length) return;
      recapIdx = 0;
      recapPlaying = true;
      recapModal.classList.add('open');
      renderRecapFrame();
      startRecapTimer();
    }

    function bindEvents() {
      btnCloseIsland.addEventListener('click', () => islandModal.classList.remove('open'));
      islandModal.addEventListener('click', (e) => { if (e.target === islandModal) islandModal.classList.remove('open'); });
      btnOpenRecap.addEventListener('click', () => openRecapModal(null));
      btnCgRecap.addEventListener('click', () => {
        if (activeCgRecap) openRecapModal(activeCgRecap);
      });
      btnCloseRecap.addEventListener('click', () => { stopRecapTimer(); currentRecapSource = null; recapModal.classList.remove('open'); });
      recapModal.addEventListener('click', (e) => { if (e.target === recapModal) { stopRecapTimer(); currentRecapSource = null; recapModal.classList.remove('open'); } });
      btnRecapPrev.addEventListener('click', () => {
        recapPlaying = false; stopRecapTimer();
        recapIdx = Math.max(0, recapIdx - 1);
        renderRecapFrame();
      });
      btnRecapNext.addEventListener('click', () => {
        const rctx = getActiveRecapContext();
        if (!rctx || !rctx.list.length) return;
        recapPlaying = false; stopRecapTimer();
        recapIdx = Math.min(rctx.list.length - 1, recapIdx + 1);
        renderRecapFrame();
      });
      btnRecapPlay.addEventListener('click', () => {
        const rctx = getActiveRecapContext();
        if (!rctx || !rctx.list.length) return;
        if (!recapPlaying && recapIdx >= rctx.list.length - 1) recapIdx = 0;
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
        const state = ctx.getState();
        if (state && state.mode) ctx.setGameMode(state.mode);
        ctx.setSelectedId(null);
        ctx.startPet();
      });
    }

    return {
      openCgModal,
      openCoexCgModal,
      openRealCgModal,
      openIslandModal,
      openRecapModal,
      renderRecapFrame,
      stopRecapTimer,
      bindEvents
    };
  }

  const exp = { createModalsController };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
