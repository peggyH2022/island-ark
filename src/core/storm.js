/* Real Ecology Storm Hysteresis (<=32 enter / >=40 exit)
 * + P1: 6-hour Post-Storm Relief Buffer (slower decay & no immediate new famine/drought)
 */
(function (root) {
  const STORM_ENTER_FOOD = 32;
  const STORM_EXIT_FOOD = 40;
  const STORM_RELIEF_HOURS = 6;
  const STORM_RELIEF_DRAIN_MULTIPLIER = 0.55;

  function syncStormStateFor(state) {
    if (!state || state.mode !== 'real' || state.evolved) {
      if (state) {
        state.stormActive = false;
        if (state.mode !== 'real' || state.evolved) state.stormReliefHours = 0;
      }
      return false;
    }
    const isEndBe = Boolean(state.endOutcome && (state.endOutcome.type === 'be' || state.endOutcome.type === 'silent'));
    if (isEndBe) {
      state.stormActive = false;
      state.stormReliefHours = 0;
      return false;
    }
    const wasStorm = Boolean(state.stormActive);
    if (state.food <= STORM_ENTER_FOOD) {
      state.stormActive = true;
      state.stormReliefHours = 0;
    } else if (state.food >= STORM_EXIT_FOOD) {
      state.stormActive = false;
      // P1: Just escaped thunderstorm danger -> grant 6h gentle breathing buffer!
      if (wasStorm) {
        state.stormReliefHours = STORM_RELIEF_HOURS;
      }
    }
    return Boolean(state.stormActive);
  }

  function getStormNapsNeededFor(state) {
    if (!syncStormStateFor(state)) return 0;
    return Math.max(1, Math.ceil((STORM_EXIT_FOOD - state.food) / 10));
  }

  function isStormReliefActive(state) {
    return Boolean(
      state &&
      state.mode === 'real' &&
      !state.evolved &&
      !state.stormActive &&
      (state.stormReliefHours || 0) > 0
    );
  }

  /* Computes effective decay multiplier across a time step `actualDh`
   * when part or all of the step falls inside the 6h storm relief window.
   */
  function getReliefStepInfo(state, actualDh) {
    const prevRelief = (state && state.mode === 'real' && !state.evolved && !state.stormActive)
      ? Math.max(0, Number(state.stormReliefHours || 0))
      : 0;
    if (prevRelief <= 0 || actualDh <= 0) {
      return {
        prevRelief: 0,
        reliefCovered: 0,
        drainMultiplier: 1.0,
        blockNewCrisis: false
      };
    }
    const reliefCovered = Math.min(actualDh, prevRelief);
    const normalHours = Math.max(0, actualDh - reliefCovered);
    const drainMultiplier = (reliefCovered * STORM_RELIEF_DRAIN_MULTIPLIER + normalHours * 1.0) / actualDh;
    // Do not trigger a new famine/drought while inside (or ending right at) the 6h post-storm relief buffer
    const blockNewCrisis = reliefCovered >= actualDh || (prevRelief - actualDh) > 0;
    return {
      prevRelief,
      reliefCovered,
      drainMultiplier,
      blockNewCrisis
    };
  }

  function consumeStormRelief(state, actualDh) {
    if (!state || (state.stormReliefHours || 0) <= 0 || actualDh <= 0) return 0;
    state.stormReliefHours = Number(Math.max(0, (state.stormReliefHours || 0) - actualDh).toFixed(2));
    return state.stormReliefHours;
  }

  const exp = {
    STORM_ENTER_FOOD,
    STORM_EXIT_FOOD,
    STORM_RELIEF_HOURS,
    STORM_RELIEF_DRAIN_MULTIPLIER,
    syncStormStateFor,
    getStormNapsNeededFor,
    isStormReliefActive,
    getReliefStepInfo,
    consumeStormRelief
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
