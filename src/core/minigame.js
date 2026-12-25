/* Real Ecology Optional Encounter Minigame Core Logic */
(function (root) {
  const isNode = (typeof module !== 'undefined' && module.exports);
  const speciesMod = isNode ? require('../data/species') : (root.IslandDiary || {});

  function isCurrentPreyLargeFor(state, enc, specOfFn) {
    if (!enc) return false;
    const specOf = specOfFn || speciesMod.specOf;
    const targetSp = specOf(enc.id);
    return Boolean(
      (state && state.hiddenIsland && enc.id === state.hiddenIsland.largePreyId) ||
      (targetSp && targetSp.role === 'large')
    );
  }

  function getMinigameTypeForEncounter(state, specOfFn) {
    if (!state || state.mode !== 'real' || state.evolved || !state.encounter) return null;
    if (state.encounter.minigameDone) return null;
    const specOf = specOfFn || speciesMod.specOf;
    const sp = specOf(state.id);
    if (sp.role === 'pred' && state.encounter.type === 'other') {
      return isCurrentPreyLargeFor(state, state.encounter, specOf) ? 'hunt_power' : 'hunt';
    }
    if (sp.role !== 'pred' && state.encounter.type === 'pred') {
      if (sp.role === 'large' && state.size > 0.85) return 'power';
      return 'dodge';
    }
    return null;
  }

  function generateBushPositions(count, rng = Math.random) {
    const positions = [];
    let tries = 0;
    while (positions.length < count && tries < 240) {
      tries++;
      const x = 15 + rng() * 70;
      const y = 19 + rng() * 62;
      const ok = positions.every((p) => Math.hypot((p.x - x) * 1.15, p.y - y) >= 24);
      if (ok) positions.push({ x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) });
    }
    const fallback = [
      { x: 20, y: 28 }, { x: 50, y: 24 }, { x: 80, y: 30 },
      { x: 24, y: 72 }, { x: 54, y: 68 }, { x: 82, y: 74 }, { x: 38, y: 48 }
    ];
    while (positions.length < count) positions.push(fallback[positions.length % fallback.length]);
    return positions;
  }

  function getTraitMgPerks(trait, mgType, rng = Math.random) {
    const tid = (trait && trait.id) || 'gentle';
    const isHuntType = (mgType === 'hunt' || mgType === 'hunt_power');
    const perks = {
      zoneWidth: 28,
      zoneLeft: 36,
      speed: 92,
      bushCount: 5 + Math.floor(rng() * 3), // 5~7
      durationMs: 6500,
      bonusDelta: 0,
      failPenalty: 4,
      bigBreathe: false,
      badgeText: ''
    };
    if (tid === 'brave') {
      perks.zoneWidth = 36;
      perks.zoneLeft = 32;
      perks.failPenalty = (mgType === 'hunt' || mgType === 'dodge') ? 3 : 4;
      perks.badgeText = isHuntType
        ? '🔥 勇猛性格：大型強襲金色區間加寬，尋獵失誤僅 -3%'
        : '🔥 勇猛性格：對峙金色區間加寬，躲避失誤僅 -3%';
    } else if (tid === 'gentle') {
      perks.speed = 74;
      perks.failPenalty = 2;
      perks.badgeText = '🌿 溫馴性格：指針滑動放慢，所有失誤扣分減半（-2%）';
    } else if (tid === 'shy') {
      perks.bushCount = 5;
      perks.durationMs = 8000;
      perks.badgeText = isHuntType
        ? '💦 膽小性格・謹慎潛行：草叢固定 5 叢，尋獵放寬至 8 秒'
        : '💦 膽小性格・閃避高手：草叢固定 5 叢，躲避放寬至 8 秒';
    } else if (tid === 'curious') {
      perks.durationMs = 7500;
      perks.bonusDelta = 3;
      perks.bigBreathe = true;
      perks.badgeText = isHuntType
        ? '✨ 好奇性格・觀察敏銳：草叢呼吸更明顯＋7.5 秒，成功額外 +3%'
        : '✨ 好奇性格・善於找機會：躲避放寬至 7.5 秒，成功額外 +3%';
    }
    return perks;
  }

  function computeMinigameDelta(mgType, won, isLargePrey, trait, rng = Math.random) {
    const perks = getTraitMgPerks(trait, mgType, rng);
    const isHuntType = (mgType === 'hunt' || mgType === 'hunt_power');
    if (won) {
      if (isHuntType) return (isLargePrey ? 22 : 16) + perks.bonusDelta;
      return 15 + perks.bonusDelta;
    }
    return -perks.failPenalty;
  }

  const exp = {
    isCurrentPreyLargeFor,
    getMinigameTypeForEncounter,
    generateBushPositions,
    getTraitMgPerks,
    computeMinigameDelta
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
