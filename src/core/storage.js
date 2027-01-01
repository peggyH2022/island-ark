/* Storage Layer — Strictly preserves the 5 original localStorage keys */
(function (root) {
  const PET_KEY = 'island_pet_v1';
  const DONE_KEY = 'island_pet_completed_v1';
  const COEX_DONE_KEY = 'island_pet_coex_v1';
  const REAL_LOG_KEY = 'island_pet_real_log_v1';
  const REAL_PITY_KEY = 'island_pet_real_pity_v1';
  const CG_RECAPS_KEY = 'island_pet_cg_recaps_v1';

  const STORAGE_KEYS = [
    PET_KEY,
    DONE_KEY,
    COEX_DONE_KEY,
    REAL_LOG_KEY,
    REAL_PITY_KEY
  ];

  const ALL_BACKUP_KEYS = STORAGE_KEYS.concat([CG_RECAPS_KEY]);

  const VALID_CG_RECAP_KEY_RE = /^(solo|coex|real):[a-z0-9_]+$/;
  const SAFE_ID_RE = /^[a-z0-9_]+$/;
  const MAX_CG_RECAPS = 21;
  const MAX_RECAP_MILESTONES = 20;
  const MAX_RECAP_TEXT_LEN = 200;
  const VALID_WEATHERS = new Set(['sun', 'rain', 'dusk', 'final']);
  const VALID_MOODS = new Set(['calm', 'nervous', 'sleep', 'final']);
  const VALID_OUTCOME_TYPES = new Set(['he', 'coex', 'be', 'silent']);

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

  function makeCgRecapKey(kind, key) {
    if ((kind !== 'solo' && kind !== 'coex' && kind !== 'real') || typeof key !== 'string' || !SAFE_ID_RE.test(key)) {
      return null;
    }
    return `${kind}:${key}`;
  }

  function sanitizeCgRecapSnapshot(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (typeof raw.speciesId !== 'string' || !SAFE_ID_RE.test(raw.speciesId) || raw.speciesId.length > 32) return null;
    if (!Array.isArray(raw.milestones) || raw.milestones.length === 0) return null;
    const speciesId = raw.speciesId;
    const cleanedMs = [];
    const limit = Math.min(raw.milestones.length, MAX_RECAP_MILESTONES);
    for (let i = 0; i < limit; i++) {
      const m = raw.milestones[i];
      if (!m || typeof m !== 'object' || Array.isArray(m)) continue;
      const hNum = Number(m.h);
      const dayNum = Number(m.day);
      const sizeNum = Number(m.size);
      cleanedMs.push({
        h: Number.isFinite(hNum) ? Number(hNum.toFixed(1)) : 0,
        day: Number.isFinite(dayNum) ? Math.max(1, Math.floor(dayNum)) : 1,
        kind: typeof m.kind === 'string' ? m.kind.slice(0, 32) : '',
        title: typeof m.title === 'string' ? m.title.slice(0, MAX_RECAP_TEXT_LEN) : '',
        note: typeof m.note === 'string' ? m.note.slice(0, MAX_RECAP_TEXT_LEN) : '',
        size: Number.isFinite(sizeNum) ? Number(sizeNum.toFixed(2)) : 1,
        spriteKey: (typeof m.spriteKey === 'string' && SAFE_ID_RE.test(m.spriteKey)) ? m.spriteKey : speciesId,
        weather: VALID_WEATHERS.has(m.weather) ? m.weather : 'sun',
        mood: VALID_MOODS.has(m.mood) ? m.mood : 'calm'
      });
    }
    if (cleanedMs.length === 0) return null;
    let endOutcome = null;
    if (raw.endOutcome && typeof raw.endOutcome === 'object' && !Array.isArray(raw.endOutcome)) {
      if (VALID_OUTCOME_TYPES.has(raw.endOutcome.type) && typeof raw.endOutcome.key === 'string' && SAFE_ID_RE.test(raw.endOutcome.key)) {
        endOutcome = { type: raw.endOutcome.type, key: raw.endOutcome.key };
      }
    }
    const savedAtNum = Number(raw.savedAt);
    return {
      speciesId,
      endOutcome,
      milestones: cleanedMs,
      savedAt: Number.isFinite(savedAtNum) ? savedAtNum : Date.now()
    };
  }

  function sanitizeCgRecapsMap(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    const keys = Object.keys(raw);
    let count = 0;
    for (let i = 0; i < keys.length && count < MAX_CG_RECAPS; i++) {
      const k = keys[i];
      if (!VALID_CG_RECAP_KEY_RE.test(k)) continue;
      const snap = sanitizeCgRecapSnapshot(raw[k]);
      if (snap) {
        out[k] = snap;
        count += 1;
      }
    }
    return out;
  }

  function loadCgRecaps(store = getDefaultStore()) {
    try {
      if (!store) return {};
      const r = store.getItem(CG_RECAPS_KEY);
      if (!r) return {};
      return sanitizeCgRecapsMap(JSON.parse(r));
    } catch (e) {
      return {};
    }
  }

  function saveCgRecaps(map, store = getDefaultStore()) {
    try {
      if (store) store.setItem(CG_RECAPS_KEY, JSON.stringify(sanitizeCgRecapsMap(map)));
    } catch (e) {}
  }

  function saveCgRecapEntry(recapKey, snapshot, store = getDefaultStore()) {
    if (!recapKey || !VALID_CG_RECAP_KEY_RE.test(recapKey)) return false;
    const clean = sanitizeCgRecapSnapshot(snapshot);
    if (!clean) return false;
    const map = loadCgRecaps(store);
    map[recapKey] = clean;
    saveCgRecaps(map, store);
    return true;
  }

  const exp = {
    PET_KEY,
    DONE_KEY,
    COEX_DONE_KEY,
    REAL_LOG_KEY,
    REAL_PITY_KEY,
    CG_RECAPS_KEY,
    STORAGE_KEYS,
    ALL_BACKUP_KEYS,
    VALID_CG_RECAP_KEY_RE,
    MAX_CG_RECAPS,
    MAX_RECAP_MILESTONES,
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
    removePetState,
    makeCgRecapKey,
    sanitizeCgRecapSnapshot,
    sanitizeCgRecapsMap,
    loadCgRecaps,
    saveCgRecaps,
    saveCgRecapEntry
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
