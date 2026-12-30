/* Pure Core Interaction Engine (sun / feed / rest / listen)
 * Decoupled from DOM so all 4 buttons can be directly behavior-tested in Node.js!
 */
(function (root) {
  const isNode = (typeof module !== 'undefined' && module.exports);
  const speciesMod = isNode ? require('../data/species') : (root.IslandDiary || {});
  const fieldMod = isNode ? require('../data/field-notes') : (root.IslandDiary || {});
  const dlgMod = isNode ? require('../data/dialogues') : (root.IslandDiary || {});
  const stormMod = isNode ? require('./storm') : (root.IslandDiary || {});
  const msMod = isNode ? require('./milestones') : (root.IslandDiary || {});
  const simMod = isNode ? require('./simulation') : (root.IslandDiary || {});

  function applyInteraction(state, kind, opts = {}) {
    if (!state) return { handled: false, toast: '', pop: false, wroteDiary: false };

    const rng = opts.rng || Math.random;
    const SPRITES = opts.SPRITES || (root.ISLAND_ART && root.ISLAND_ART.SPRITES) || {};
    const COEX_META = opts.COEX_META || fieldMod.COEX_META || {};
    const REAL_META = speciesMod.REAL_META;
    const specOf = speciesMod.specOf;
    const clamp = simMod.clamp;

    const msDeps = {
      SPRITES,
      COEX_META,
      REAL_META,
      ensurePredPrey: (hi) => simMod.ensurePredPrey(hi, rng),
      resolveSpriteKey: (st) => simMod.resolveSpriteKeyFor(st, SPRITES)
    };

    const isBeOrSilentEnd = Boolean(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent'));
    if (isBeOrSilentEnd) {
      return {
        handled: true,
        toast: '這趟孤島手記已畫下句點，可點相簿回顧或換角展開新旅程',
        pop: false,
        wroteDiary: false,
        save: false
      };
    }

    const sp = specOf(state.id);
    let msg = '';
    let toast = '';

    if (kind === 'sun') {
      const t = dlgMod.pickInnerThoughtFor(state, sp, state.size, state.elapsedHours / state.targetHours, rng);
      msg = t.text;
      const sunSlot = Math.floor(state.elapsedHours / 3);
      if (state.sunLockSlot === sunSlot) {
        state.bubble = { icon: '👀', text: msg };
        return { handled: true, toast: '', pop: true, wroteDiary: false, save: true };
      }
      state.sunLockSlot = sunSlot;
    } else if (kind === 'feed') {
      const slotSizeH = 3;
      const curSlot = state.evolved ? 'evolved_done' : Math.floor(state.elapsedHours / slotSizeH);
      if (state.diaryLockSlot === curSlot) {
        if (state.evolved) {
          msg = '這趟演化旅程的紀念日記已經寫好囉，可以點相簿回顧或展開新島旅程！';
          toast = '這趟旅程的紀念日記已經寫好囉';
        } else {
          const remainH = Math.max(0.1, (curSlot + 1) * slotSizeH - state.elapsedHours);
          const remainStr = remainH >= 1 ? `${Math.ceil(remainH)} 小時` : `${Math.max(1, Math.round(remainH * 60))} 分鐘`;
          msg = `這個時段的小日記已經寫好囉，等約 ${remainStr} 後有新變化再來記吧！`;
          toast = `本時段已記過日記，約 ${remainStr} 後再寫`;
        }
        state.bubble = { icon: '📔', text: msg };
        return { handled: true, toast, pop: false, wroteDiary: false, save: true };
      }
      state.diaryLockSlot = curSlot;
      const sizePct = Math.round(state.size * 100);
      msg = state.evolved
        ? `日記本寫著：今天的我已經是「${sp.finalName}」（體型 ${sizePct}%），真喜歡現在的自己！`
        : `日記本寫著：陪著${sp.name}度過第 ${Math.floor(state.elapsedHours / 24) + 1} 天，目前體型 ${sizePct}%，靜靜看牠自己適應孤島。`;
      toast = '已記下一筆孤島日記';
    } else if (kind === 'rest') {
      const predNear = simMod.isPredEncounterActiveFor(state);
      const isStormRescue = stormMod.syncStormStateFor(state);
      const isPredHunting = (sp.role === 'pred' && !state.evolved && state.encounter && state.encounter.type === 'other');
      const predMercyNap = isPredHunting && state.food >= 70;

      if (isStormRescue && sp.role === 'pred') {
        const hiS = simMod.ensurePredPrey(state.hiddenIsland || {}, rng);
        state.hiddenIsland = hiS;
        const prey = simMod.pickPredPrey(hiS, true, rng);
        state.encounter = { type: 'other', id: prey.id, name: prey.name, hoursLeft: 4 };
        state.mood = 'calm';
        state.food = clamp(state.food + 10, 10, 100);
        msMod.addMilestoneFor(
          state,
          prey.tier === 'large' ? 'prey_large_first' : 'prey_small_first',
          `鎖定${prey.tier === 'large' ? '大型' : '小型'}獵物「${prey.name}」`,
          '在雷雨中奮力鎖定獵物，替自己拚出一線生機！',
          { spriteKey: SPRITES[`${sp.id}_hunt`] ? `${sp.id}_hunt` : sp.id, weather: 'rain', mood: 'calm' },
          msDeps
        );
        const stillStorm = stormMod.syncStormStateFor(state);
        const leftN = stormMod.getStormNapsNeededFor(state);
        if (!stillStorm) {
          state.encounter = null;
          if (state.crisis && state.food >= 40) state.crisis = null;
          msg = `🌧️ 趁雨成功捕獲「${prey.name}」（能量 +10%）！雨勢漸漸停了，${sp.name}終於脫離瀕危，接下來 6 小時進入雨過喘息期！`;
          toast = '撐過雷雨了！啟動 6 小時喘息緩衝';
        } else {
          msg = `⛈️ 暴雨中鎖定「${prey.name}」！${sp.name}振作起來撲擊進食（能量 +10%），再出擊 ${leftN} 次就能穩住了！`;
          toast = `趁雨出擊 +10%｜再出擊 ${leftN} 次穩住`;
        }
      } else if (isStormRescue) {
        state.mood = predNear ? 'nervous' : 'sleep';
        state.food = clamp(state.food + 10, 10, 100);
        const stillStorm = stormMod.syncStormStateFor(state);
        const leftN = stormMod.getStormNapsNeededFor(state);
        if (!stillStorm) {
          if (state.crisis && state.food >= 40) state.crisis = null;
          msg = `🌧️ 雨勢漸漸小了…${sp.name}靠著你的陪伴撐過了這場雷雨（+10%），接下來 6 小時可以安心喘口氣囉！`;
          toast = '撐過雷雨了！啟動 6 小時喘息緩衝';
        } else {
          msg = `⛈️ 雷雨交加…${sp.name}緊緊貼著你取暖休息（安心度 +10%），再陪睡 ${leftN} 次就能撐過這場風暴！`;
          toast = `雷雨急救 +10%｜再陪睡 ${leftN} 次穩住`;
        }
      } else if (isPredHunting && !predMercyNap) {
        const preyName = state.encounter.name || '獵物';
        msg = state.food < 40
          ? `肚子早就餓扁了，哪有空睡覺！先把眼前的「${preyName}」飽餐一頓再來睡吧。`
          : `肚子還在抗議呢，先飽餐一頓「${preyName}」再來睡吧！`;
        state.bubble = { icon: '💤', text: msg };
        return { handled: true, toast: '能量未滿 70%，先填飽肚子再打盹喔', pop: true, wroteDiary: false, save: true };
      } else if (predNear) {
        state.mood = 'nervous';
        const pn = state.scarePred || (state.encounter && state.encounter.name) || '掠食者';
        msg = `外面還有「${pn}」在附近巡邏，現在神經緊繃睡不著啦…等安全一點再打盹吧！`;
        state.bubble = { icon: '💤', text: msg };
        return { handled: true, toast: '天敵在附近，暫時沒辦法睡覺喔', pop: true, wroteDiary: false, save: true };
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
          toast = sp.role === 'pred' ? '本時段已啟動省電保溫' : `本時段已打盹過，約 ${remainStr} 後可再 +5%`;
          state.bubble = { icon: '💤', text: msg };
          return { handled: true, toast, pop: false, wroteDiary: false, save: true };
        }
        state.restLockSlot = curSlot;
        if (sp.role === 'pred') {
          state.conserveHours = 4;
          msg = predMercyNap
            ? `肚子還挺飽的，今天就放「${state.encounter.name || '獵物'}」一馬，先瞇一下省電保溫吧 zZ（4 小時耗能減半）`
            : '輕輕蜷成一團進入省電模式 zZ（接下來 4 小時耗能減半，想補充能量記得去聽風聲找獵物！）';
          toast = '省電保溫啟動：4 小時內耗能減半';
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
    } else if (kind === 'listen') {
      if (state.evolved) {
        state.encounter = { type: 'kin', id: sp.id, name: sp.name, hoursLeft: 10 };
        state.mood = 'final';
        msg = `風吹過開滿花的草坡，遠方傳來同類「${sp.name}」的呼喚聲，現在這裡好熱鬧呀！`;
        if (state.listenLock && state.listenLock.slot === 'evolved_kin') {
          state.bubble = { icon: '👂', text: msg };
          return { handled: true, toast: '', pop: true, wroteDiary: false, save: true };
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
          return { handled: true, toast: `本時段已觀察，約 ${remainStr} 後更新`, pop: false, wroteDiary: false, save: true };
        }
        if (!state.hiddenIsland) {
          state.hiddenIsland = simMod.buildHiddenIsland(sp.id, opts.done || [], opts.coexDone || [], COEX_META, rng);
        }
        const hi = state.hiddenIsland;
        const prog = state.elapsedHours / state.targetHours;
        const r = rng();
        let lockType = 'other';
        let lockSummary = '';
        if (prog >= 0.48 && r < 0.55) {
          simMod.clearPredScareFor(state);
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
          state.food = clamp(state.food - Math.max(5, 12 + (dlgMod.ensureTraitFor(state, rng).scareDelta || 0)), 15, 100);
          stormMod.syncStormStateFor(state);
          state.scareCount = (state.scareCount || 0) + 1;
          state.mood = 'nervous';
          state.weather = 'rain';
          const rxL = dlgMod.getPredReaction(sp, state.size, hi.predName, 'first');
          lockType = 'pred';
          lockSummary = rxL.lock;
          msg = rxL.text;
        } else {
          simMod.clearPredScareFor(state);
          if (sp.role === 'pred') {
            const prey = simMod.pickPredPrey(hi, true, rng);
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
        if (lockType === 'pred') {
          msMod.addMilestoneFor(state, 'pred_first', `初遇天敵「${hi.predName}」`, msg, { spriteKey: msMod.alertSpriteFor(sp, SPRITES), weather: 'rain', mood: 'nervous' }, msDeps);
        } else if (lockType === 'other') {
          if (sp.role === 'pred') {
            const pId = (state.encounter && state.encounter.id) || hi.neighborId;
            const pName = (state.encounter && state.encounter.name) || hi.neighborName;
            const pTier = (pId === hi.largePreyId || specOf(pId).role === 'large') ? 'large' : 'small';
            msMod.addMilestoneFor(state, pTier === 'large' ? 'prey_large_first' : 'prey_small_first', `鎖定${pTier === 'large' ? '大型' : '小型'}獵物「${pName}」`, msg, { spriteKey: SPRITES[`${sp.id}_hunt`] ? `${sp.id}_hunt` : sp.id, weather: 'sun', mood: 'calm' }, msDeps);
          } else {
            msMod.addMilestoneFor(state, 'neighbor_first', `發現鄰居「${hi.neighborName}」`, msg, { spriteKey: msMod.calmSpriteFor(sp, state.size, SPRITES), weather: 'sun', mood: 'calm' }, msDeps);
          }
        } else if (lockType === 'kin') {
          msMod.addMilestoneFor(state, 'kin_first', `遇見同類「${sp.name}」`, msg, { spriteKey: msMod.calmSpriteFor(sp, state.size, SPRITES), weather: 'dusk', mood: 'calm' }, msDeps);
        }
      }
    } else {
      return { handled: false, toast: '', pop: false, wroteDiary: false, save: false };
    }

    state.bubble = { icon: kind === 'sun' ? '👀' : kind === 'feed' ? '📔' : kind === 'rest' ? '💤' : '👂', text: msg };
    const wroteDiary = simMod.addDiaryTo(state, msg, state.mood === 'nervous' ? 'scare' : 'normal');
    return { handled: true, toast, pop: true, wroteDiary, save: true };
  }

  const exp = { applyInteraction };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
