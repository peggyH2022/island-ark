/* Real Ecology Optional Bonus Minigame UI Controller (hunt / hunt_power / dodge / power) */
(function (root) {
  const BUSH_SVG = '<svg viewBox="0 0 146 96" aria-hidden="true"><circle cx="32" cy="64" r="28" fill="#8fb884"/><circle cx="68" cy="48" r="34" fill="#9ec693"/><circle cx="106" cy="62" r="28" fill="#8ab37f"/><circle cx="52" cy="70" r="26" fill="#add3a3"/><circle cx="88" cy="68" r="24" fill="#b7dcad"/><circle cx="44" cy="52" r="5" fill="#fbcfe8"/><circle cx="44" cy="52" r="2" fill="#fef08a"/><circle cx="74" cy="36" r="5.5" fill="#fff7ed"/><circle cx="74" cy="36" r="2.2" fill="#f59e0b"/><circle cx="96" cy="54" r="4.8" fill="#fde68a"/><circle cx="96" cy="54" r="2" fill="#f97316"/><circle cx="62" cy="66" r="4.6" fill="#f7c6c7"/><circle cx="62" cy="66" r="1.8" fill="#fef08a"/></svg>';

  function createMinigameController(ctx) {
    const D = root.IslandDiary || {};
    const {
      specOf,
      clamp,
      clearPredScareFor,
      addDiaryTo,
      isCurrentPreyLargeFor,
      getMinigameTypeForEncounter,
      generateBushPositions,
      getTraitMgPerks,
      escapeHtml,
      showToast
    } = D;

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
    const cameoWrap = document.getElementById('cameoWrap');
    const cameoImg = document.getElementById('cameoImg');

    let mgRaf = null;
    let mgTimerId = null;
    let mgResolved = false;

    function getSprites() {
      return (root.ISLAND_ART && root.ISLAND_ART.SPRITES) || {};
    }

    function stopMinigameTimers() {
      if (mgRaf) { cancelAnimationFrame(mgRaf); mgRaf = null; }
      if (mgTimerId) { clearInterval(mgTimerId); mgTimerId = null; }
    }

    function settleMinigameOutcome(mgType, won) {
      const state = ctx.getState();
      if (mgResolved || !state || !state.encounter) return;
      mgResolved = true;
      stopMinigameTimers();
      const sp = specOf(state.id);
      const enc = state.encounter;
      const targetName = enc.name || '對方';
      const isHuntType = (mgType === 'hunt' || mgType === 'hunt_power');
      let delta = 0;
      let line = '';

      const tNow = ctx.ensureTrait();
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
        const stillStorm = ctx.syncStormState();
        if (wasStorm && !stillStorm) {
          line += ' 雨過天晴，接下來 6 小時進入喘息緩衝！';
        }
        if (state.listenLock) {
          state.listenLock.summary = isHuntType
            ? `已成功捕食「${targetName}」，暫時飽囉！`
            : `已成功避開「${targetName}」，目前安心！`;
        }
        state.bubble = { icon: isHuntType ? '🍖' : '😌', text: line };
        addDiaryTo(state, `🎯 ${line}`, 'event');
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
        ctx.syncStormState();
        if (state.listenLock) {
          state.listenLock.summary = isHuntType
            ? `「${targetName}」警覺跑走了，這次撲空了。`
            : `剛才被「${targetName}」發現了，先保持警戒。`;
        }
        state.bubble = { icon: '💦', text: line };
        addDiaryTo(state, `💨 ${line}`, 'scare');
        mgResult.className = 'mg-result lose';
        mgResult.textContent = `😅 挑戰失敗：${line}`;
        showToast(isHuntType ? `獵物跑走了 -${fp}%` : `這次差一點，維持原狀態 -${fp}%`);
      }
      mgResult.classList.remove('hidden');
      mgSkipBtn.classList.add('hidden');
      mgStartBtn.classList.add('hidden');
      mgDoneBtn.classList.remove('hidden');
      ctx.saveState();
      ctx.renderPet(true);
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
      const state = ctx.getState();
      if (!state || !state.encounter) return;
      const enc = state.encounter;
      const isBushMode = (mgType === 'hunt' || mgType === 'dodge');
      mgStartBtn.classList.add('hidden');
      mgBoard.innerHTML = '';

      if (isBushMode) {
        mgArena.classList.add('hidden');
        const perks = getTraitMgPerks(ctx.ensureTrait(), mgType);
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
        const perks = getTraitMgPerks(ctx.ensureTrait(), mgType);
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
      const state = ctx.getState();
      const mgType = getMinigameTypeForEncounter(state);
      if (!mgType || !state || !state.encounter) return;
      const SPRITES = getSprites();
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
      mgLeftImg.src = SPRITES[ctx.resolveSpriteKey()] || SPRITES[sp.id] || '';
      mgLeftName.textContent = sp.name;
      mgRightImg.src = cameoImg.src || SPRITES[enc.id] || '';
      mgRightName.textContent = enc.name || '對方';

      const tGuide = ctx.ensureTrait();
      const gp = getTraitMgPerks(tGuide, mgType);
      const traitBadgeHtml = `<div class="mg-trait-badge" style="background:${tGuide.bg}; color:${tGuide.fg}; border:1px solid ${tGuide.bd};">${escapeHtml(gp.badgeText)}</div>`;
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

    function bindEvents() {
      cameoWrap.addEventListener('click', (e) => {
        if (getMinigameTypeForEncounter(ctx.getState())) {
          e.stopPropagation();
          openMinigameModal();
        }
      });
      mgSkipBtn.addEventListener('click', closeMinigameModal);
      mgDoneBtn.addEventListener('click', closeMinigameModal);
      mgCloseBtn.addEventListener('click', closeMinigameModal);
    }

    return {
      openMinigameModal,
      closeMinigameModal,
      bindEvents
    };
  }

  const exp = { createMinigameController };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
