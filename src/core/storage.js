/* Storage Layer — Strictly preserves the 5 original localStorage keys */
(function (root) {
  const PET_KEY = 'island_pet_v1';
  const DONE_KEY = 'island_pet_completed_v1';
  const COEX_DONE_KEY = 'island_pet_coex_v1';
  const REAL_LOG_KEY = 'island_pet_real_log_v1';
  const REAL_PITY_KEY = 'island_pet_real_pity_v1';

  const STORAGE_KEYS = [
    PET_KEY,
    DONE_KEY,
    COEX_DONE_KEY,
    REAL_LOG_KEY,
    REAL_PITY_KEY
  ];

  function getDefaultStore() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (e) {
      return null;
    }
  }

  function normalizePetState(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (!raw.mode) raw.mode = 'fairy';
    if (!raw.chapterId) raw.chapterId = 'island';
    return raw;
  }

  function loadDone(store = getDefaultStore()) {
    try {
      if (!store) return [];
      const a = JSON.parse(store.getItem(DONE_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) {
      return [];
    }
  }

  function saveDone(arr, store = getDefaultStore()) {
    try {
      if (store) store.setItem(DONE_KEY, JSON.stringify(arr));
    } catch (e) {}
  }

  function loadCoexDone(store = getDefaultStore()) {
    try {
      if (!store) return [];
      const a = JSON.parse(store.getItem(COEX_DONE_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) {
      return [];
    }
  }

  function saveCoexDone(arr, store = getDefaultStore()) {
    try {
      if (store) store.setItem(COEX_DONE_KEY, JSON.stringify(arr));
    } catch (e) {}
  }

  function loadRealLog(store = getDefaultStore()) {
    try {
      if (!store) return { unlocked: [], speciesHe: [] };
      const r = JSON.parse(store.getItem(REAL_LOG_KEY) || '{}');
      return {
        unlocked: Array.isArray(r.unlocked) ? r.unlocked : [],
        speciesHe: Array.isArray(r.speciesHe) ? r.speciesHe : []
      };
    } catch (e) {
      return { unlocked: [], speciesHe: [] };
    }
  }

  function saveRealLog(log, store = getDefaultStore()) {
    try {
      if (store) store.setItem(REAL_LOG_KEY, JSON.stringify(log));
    } catch (e) {}
  }

  function loadPity(store = getDefaultStore()) {
    try {
      if (!store) return { lastWasBe: false };
      const r = JSON.parse(store.getItem(REAL_PITY_KEY) || '{}');
      return { lastWasBe: Boolean(r.lastWasBe) };
    } catch (e) {
      return { lastWasBe: false };
    }
  }

  function savePity(lastWasBe, store = getDefaultStore()) {
    try {
      if (store) store.setItem(REAL_PITY_KEY, JSON.stringify({ lastWasBe: Boolean(lastWasBe) }));
    } catch (e) {}
  }

  function loadPetState(store = getDefaultStore()) {
    try {
      if (!store) return null;
      const r = store.getItem(PET_KEY);
      return r ? normalizePetState(JSON.parse(r)) : null;
    } catch (e) {
      return null;
    }
  }

  function savePetState(petState, store = getDefaultStore()) {
    try {
      if (store && petState) store.setItem(PET_KEY, JSON.stringify(petState));
    } catch (e) {}
  }

  function removePetState(store = getDefaultStore()) {
    try {
      if (store) store.removeItem(PET_KEY);
    } catch (e) {}
  }

  const exp = {
    PET_KEY,
    DONE_KEY,
    COEX_DONE_KEY,
    REAL_LOG_KEY,
    REAL_PITY_KEY,
    STORAGE_KEYS,
    normalizePetState,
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
    removePetState
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
