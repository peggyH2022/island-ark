/* Milestones Manager — Strictly preserves BE/silent endings & independent small/large prey records */
(function (root) {
  const isNode = (typeof module !== 'undefined' && module.exports);
  const speciesMod = isNode ? require('../data/species') : (root.IslandDiary || {});
  const fieldMod = isNode ? require('../data/field-notes') : (root.IslandDiary || {});
  const dlgMod = isNode ? require('../data/dialogues') : (root.IslandDiary || {});

  function getDeps(deps = {}) {
    return {
      specOf: deps.specOf || speciesMod.specOf,
      pairKey: deps.pairKey || speciesMod.pairKey,
      REAL_META: deps.REAL_META || speciesMod.REAL_META,
      COEX_META: deps.COEX_META || fieldMod.COEX_META || {},
      SPRITES: deps.SPRITES || (root.ISLAND_ART && root.ISLAND_ART.SPRITES) || {},
      getPredReaction: deps.getPredReaction || dlgMod.getPredReaction,
      ensurePredPrey: deps.ensurePredPrey || ((hi) => hi),
      resolveSpriteKey: deps.resolveSpriteKey || ((st) => (st ? st.id : 'rabbit'))
    };
  }

  function calmSpriteFor(sp, size, sprites) {
    if (sp.role === 'pred') return sp.id;
    if (sp.role === 'large') return (size <= 0.85 && sprites[`${sp.id}_dwarf`]) ? `${sp.id}_dwarf` : sp.id;
    return (size >= 1.25 && sprites[`${sp.id}_giant`]) ? `${sp.id}_giant` : sp.id;
  }

  function alertSpriteFor(sp, sprites) {
    if (sp.role === 'large' && sprites[`${sp.id}_alert`]) return `${sp.id}_alert`;
    if (sp.role === 'small' && sprites[`${sp.id}_nervous`]) return `${sp.id}_nervous`;
    return sp.id;
  }

  function ensureMilestonesFor(state, deps) {
    if (!state) return [];
    const d = getDeps(deps);
    const sp = d.specOf(state.id);
    if (!Array.isArray(state.milestones)) state.milestones = [];
    if (!state.milestones.some((m) => m.kind === 'born')) {
      state.milestones.unshift({
        h: 0, day: 1, kind: 'born', title: '踏上孤島',
        note: sp.startMsg, size: 1.0, spriteKey: sp.id, weather: 'sun', mood: 'calm'
      });
    }
    const hi = state.hiddenIsland || {};
    if (hi.predSeen && hi.predName && !state.milestones.some((m) => m.kind === 'pred_first')) {
      const ph = Math.min(state.elapsedHours, Math.max(1, state.elapsedHours * 0.4));
      state.milestones.push({
        h: Number(ph.toFixed(1)), day: Math.max(1, Math.floor(ph / 24) + 1),
        kind: 'pred_first', title: `初遇天敵「${hi.predName}」`,
        note: d.getPredReaction(sp, Math.min(state.size, 1.08), hi.predName, 'first').text,
        size: Math.min(state.size, 1.12),
        spriteKey: alertSpriteFor(sp, d.SPRITES),
        weather: 'rain', mood: 'nervous'
      });
    }
    if (hi.predExtinct && hi.predName && !state.milestones.some((m) => m.kind === 'pred_extinct')) {
      const eh = Number(hi.predExtinctAt || state.elapsedHours * 0.6);
      state.milestones.push({
        h: Number(eh.toFixed(1)), day: Math.max(1, Math.floor(eh / 24) + 1),
        kind: 'pred_extinct', title: `1/10 法則：${hi.predName}退場`,
        note: '因能量攝取不足離開孤島，島上壓力終於解除了。',
        size: Number(hi.sizeAtExtinct || 1.12), spriteKey: sp.id, weather: 'sun', mood: 'calm'
      });
    }
    // Migrate legacy predator 'neighbor_first' -> 'prey_small_first' / 'prey_large_first' & backfill seen prey/neighbors
    if (sp.role === 'pred') {
      d.ensurePredPrey(hi);
      const huntKey = d.SPRITES[`${sp.id}_hunt`] ? `${sp.id}_hunt` : sp.id;
      state.milestones.forEach((m) => {
        if (m.kind === 'neighbor_first') {
          if (hi.largePreyName && m.title && m.title.includes(hi.largePreyName)) m.kind = 'prey_large_first';
          else if (hi.smallPreyName && m.title && m.title.includes(hi.smallPreyName)) m.kind = 'prey_small_first';
        }
      });
      if (hi.smallPreySeen && hi.smallPreyName && !state.milestones.some((m) => m.kind === 'prey_small_first')) {
        const sh = Math.min(state.elapsedHours, Math.max(1, state.elapsedHours * 0.45));
        state.milestones.push({
          h: Number(sh.toFixed(1)), day: Math.max(1, Math.floor(sh / 24) + 1),
          kind: 'prey_small_first', title: `鎖定小型獵物「${hi.smallPreyName}」`,
          note: '發現可追捕的小型獵物，生存終於多了一份保障！',
          size: Number(state.size.toFixed(2)), spriteKey: huntKey, weather: 'sun', mood: 'calm'
        });
      }
      if (hi.largePreySeen && hi.largePreyName && !state.milestones.some((m) => m.kind === 'prey_large_first')) {
        const lh = Math.min(state.elapsedHours, Math.max(1, state.elapsedHours * 0.55));
        state.milestones.push({
          h: Number(lh.toFixed(1)), day: Math.max(1, Math.floor(lh / 24) + 1),
          kind: 'prey_large_first', title: `鎖定大型獵物「${hi.largePreyName}」`,
          note: '發現可追捕的大型獵物，這座孤島有了穩定的能量來源！',
          size: Number(state.size.toFixed(2)), spriteKey: huntKey, weather: 'sun', mood: 'calm'
        });
      }
    } else if (hi.neighborSeen && hi.neighborName && !state.milestones.some((m) => m.kind === 'neighbor_first')) {
      const nh = Math.min(state.elapsedHours, Math.max(1, state.elapsedHours * 0.45));
      state.milestones.push({
        h: Number(nh.toFixed(1)), day: Math.max(1, Math.floor(nh / 24) + 1),
        kind: 'neighbor_first', title: `發現鄰居「${hi.neighborName}」`,
        note: '原來這座孤島上還有另一位住民一起生活。',
        size: Number(state.size.toFixed(2)), spriteKey: calmSpriteFor(sp, state.size, d.SPRITES), weather: 'sun', mood: 'calm'
      });
    }
    // Repair any legacy milestone sprite keys (preserve hunt pose for predators)
    state.milestones.forEach((m) => {
      if (m.kind === 'pred_first') m.spriteKey = alertSpriteFor(sp, d.SPRITES);
      else if (m.kind === 'prey_small_first' || m.kind === 'prey_large_first' || (sp.role === 'pred' && m.kind === 'neighbor_first')) {
        m.spriteKey = d.SPRITES[`${sp.id}_hunt`] ? `${sp.id}_hunt` : sp.id;
      } else if (m.kind === 'kin_first' || m.kind === 'neighbor_first') {
        m.spriteKey = calmSpriteFor(sp, m.size || state.size, d.SPRITES);
      }
    });
    // Strictly determine evolved milestone from state.endOutcome (NEVER overwrite BE/silent with HE!)
    if (state.evolved) {
      const eo = state.endOutcome || null;
      const existingEv = state.milestones.find((m) => m.kind === 'evolved');
      const eh = Number(state.elapsedHours || state.targetHours);
      if (eo && (eo.type === 'be' || eo.type === 'silent') && d.REAL_META[eo.key]) {
        const rm = d.REAL_META[eo.key];
        if (!existingEv) {
          state.milestones.push({
            h: Number(eh.toFixed(1)), day: Math.max(1, Math.floor(eh / 24) + 1),
            kind: 'evolved', title: rm.title, note: rm.desc,
            size: state.size, spriteKey: sp.id, weather: 'dusk', mood: 'sleep'
          });
        } else if (existingEv.title && existingEv.title.startsWith('演化結局：')) {
          existingEv.title = rm.title;
          existingEv.note = rm.desc;
          existingEv.spriteKey = sp.id;
          existingEv.weather = 'dusk';
          existingEv.mood = 'sleep';
        }
      } else if (eo && eo.type === 'he' && sp.role === 'pred') {
        if (!existingEv) {
          state.milestones.push({
            h: Number(eh.toFixed(1)), day: Math.max(1, Math.floor(eh / 24) + 1),
            kind: 'evolved', title: `奇蹟存活：${sp.finalName}`,
            note: '跨越 1/10 法則考驗，解鎖專屬 CG。',
            size: state.size, spriteKey: sp.id, weather: 'final', mood: 'final'
          });
        } else if (existingEv.title && existingEv.title.startsWith('演化結局：')) {
          existingEv.title = `奇蹟存活：${sp.finalName}`;
          existingEv.note = '跨越 1/10 法則考驗，解鎖專屬 CG。';
          existingEv.spriteKey = sp.id;
        }
      } else if (eo && eo.type === 'coex' && d.COEX_META[eo.key]) {
        const hiE = state.hiddenIsland || {};
        const nE = hiE.neighborId ? d.specOf(hiE.neighborId) : null;
        if (!existingEv) {
          state.milestones.push({
            h: Number(eh.toFixed(1)), day: Math.max(1, Math.floor(eh / 24) + 1),
            kind: 'evolved', title: `和平共存結局：${d.COEX_META[eo.key].title}`,
            note: `與「${nE ? nE.name : '鄰居'}」分享資源，體型停在約 ${Math.round(state.size * 100)}%。`,
            size: state.size, spriteKey: sp.id, weather: 'final', mood: 'final'
          });
        } else if (existingEv.title && existingEv.title.startsWith('演化結局：')) {
          existingEv.title = `和平共存結局：${d.COEX_META[eo.key].title}`;
          existingEv.note = `與「${nE ? nE.name : '鄰居'}」分享資源，體型停在約 ${Math.round(state.size * 100)}%。`;
          existingEv.spriteKey = sp.id;
        }
      } else if (!existingEv) {
        const hiE = state.hiddenIsland || {};
        const nE = hiE.neighborId ? d.specOf(hiE.neighborId) : null;
        const ckE = (sp.role === 'small' && nE && nE.role === 'small' && (!hiE.predId || hiE.predExtinct))
          ? d.pairKey(sp.id, nE.id)
          : null;
        if (ckE && d.COEX_META[ckE]) {
          state.milestones.push({
            h: Number(eh.toFixed(1)), day: Math.max(1, Math.floor(eh / 24) + 1),
            kind: 'evolved', title: `和平共存結局：${d.COEX_META[ckE].title}`,
            note: `與「${nE.name}」分享資源，體型停在約 ${Math.round(state.size * 100)}%。`,
            size: state.size, spriteKey: sp.id, weather: 'final', mood: 'final'
          });
        } else {
          state.milestones.push({
            h: Number(eh.toFixed(1)), day: Math.max(1, Math.floor(eh / 24) + 1),
            kind: 'evolved', title: `演化結局：${sp.finalName}`,
            note: `歷時約 ${Math.round(eh)} 小時，解鎖「${sp.cgTitle}」專屬 CG。`,
            size: state.size,
            spriteKey: sp.role === 'large'
              ? (d.SPRITES[`${sp.id}_dwarf`] ? `${sp.id}_dwarf` : sp.id)
              : (d.SPRITES[`${sp.id}_giant`] ? `${sp.id}_giant` : sp.id),
            weather: 'final', mood: 'final'
          });
        }
      }
    }
    state.milestones.sort((a, b) => a.h - b.h);
    return state.milestones;
  }

  function addMilestoneFor(state, kind, title, note, opts = {}, deps) {
    if (!state) return false;
    const d = getDeps(deps);
    ensureMilestonesFor(state, d);
    if (state.milestones.some((m) => m.kind === kind)) return false;
    const h = Number((opts.h != null ? opts.h : state.elapsedHours).toFixed(1));
    const day = Math.floor(h / 24) + 1;
    state.milestones.push({
      h, day, kind, title, note,
      size: Number((opts.size != null ? opts.size : state.size).toFixed(2)),
      spriteKey: opts.spriteKey || d.resolveSpriteKey(state),
      weather: opts.weather || state.weather || 'sun',
      mood: opts.mood || state.mood || 'calm'
    });
    state.milestones.sort((a, b) => a.h - b.h);
    return true;
  }

  const exp = {
    calmSpriteFor,
    alertSpriteFor,
    ensureMilestonesFor,
    addMilestoneFor
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
