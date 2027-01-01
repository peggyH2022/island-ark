/* P0: Cross-Origin Safe Save Export / Import Backup Code & .json File
 * Packs all 5 localStorage keys with FNV-1a checksum, schema validation,
 * prototype-pollution sanitization, and max payload size protection.
 * Zero external dependencies — works identically in Browser & Node.js.
 */
(function (root) {
  const storageMod = (typeof module !== 'undefined' && module.exports)
    ? require('./storage')
    : (root.IslandDiary || {});

  const PET_KEY = storageMod.PET_KEY || 'island_pet_v1';
  const DONE_KEY = storageMod.DONE_KEY || 'island_pet_completed_v1';
  const COEX_DONE_KEY = storageMod.COEX_DONE_KEY || 'island_pet_coex_v1';
  const REAL_LOG_KEY = storageMod.REAL_LOG_KEY || 'island_pet_real_log_v1';
  const REAL_PITY_KEY = storageMod.REAL_PITY_KEY || 'island_pet_real_pity_v1';
  const CG_RECAPS_KEY = storageMod.CG_RECAPS_KEY || 'island_pet_cg_recaps_v1';
  const STORAGE_KEYS = storageMod.STORAGE_KEYS || [
    PET_KEY, DONE_KEY, COEX_DONE_KEY, REAL_LOG_KEY, REAL_PITY_KEY
  ];
  const ALL_BACKUP_KEYS = storageMod.ALL_BACKUP_KEYS || STORAGE_KEYS.concat([CG_RECAPS_KEY]);
  const VALID_CG_RECAP_KEY_RE = storageMod.VALID_CG_RECAP_KEY_RE || /^(solo|coex|real):[a-z0-9_]+$/;
  const MAX_CG_RECAPS = storageMod.MAX_CG_RECAPS || 21;
  const MAX_RECAP_MILESTONES = storageMod.MAX_RECAP_MILESTONES || 20;
  const sanitizeCgRecapSnapshot = storageMod.sanitizeCgRecapSnapshot || ((v) => v);
  const normalizePetState = storageMod.normalizePetState || ((r) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    if (!r.mode) r.mode = 'fairy';
    if (!r.chapterId) r.chapterId = 'island';
    return r;
  });

  const BACKUP_PREFIX = 'ISLAND1:';
  const BACKUP_APP = 'island-diary';
  const BACKUP_SCHEMA = 1;
  const MAX_BACKUP_CHARS = 512 * 1024; // 512 KB cap to prevent localStorage/memory DoS
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  function hasForbiddenKeyDeep(val, depth = 0) {
    if (depth > 16 || val === null || typeof val !== 'object') return false;
    if (Array.isArray(val)) {
      return val.some((item) => hasForbiddenKeyDeep(item, depth + 1));
    }
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (FORBIDDEN_KEYS.has(k)) return true;
      if (hasForbiddenKeyDeep(val[k], depth + 1)) return true;
    }
    return false;
  }

  function sanitizeDeep(val, depth = 0) {
    if (depth > 16) return null;
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) {
      return val.map((item) => sanitizeDeep(item, depth + 1));
    }
    const out = {};
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (FORBIDDEN_KEYS.has(k)) continue;
      out[k] = sanitizeDeep(val[k], depth + 1);
    }
    return out;
  }

  function computeChecksum(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }

  function encodeUtf8Base64(str) {
    if (typeof Buffer !== 'undefined' && typeof btoa === 'undefined') {
      return Buffer.from(str, 'utf8').toString('base64');
    }
    if (typeof TextEncoder !== 'undefined' && typeof btoa !== 'undefined') {
      const bytes = new TextEncoder().encode(str);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin);
    }
    return btoa(unescape(encodeURIComponent(str)));
  }

  function decodeUtf8Base64(b64) {
    if (typeof Buffer !== 'undefined' && typeof atob === 'undefined') {
      return Buffer.from(b64, 'base64').toString('utf8');
    }
    const bin = atob(b64);
    if (typeof TextDecoder !== 'undefined') {
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    }
    return decodeURIComponent(escape(bin));
  }

  function getStore(store) {
    if (store) return store;
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (e) {
      return null;
    }
  }

  function summarizeKeys(keysObj) {
    const done = Array.isArray(keysObj[DONE_KEY]) ? keysObj[DONE_KEY] : [];
    const coex = Array.isArray(keysObj[COEX_DONE_KEY]) ? keysObj[COEX_DONE_KEY] : [];
    const realLog = (keysObj[REAL_LOG_KEY] && typeof keysObj[REAL_LOG_KEY] === 'object')
      ? keysObj[REAL_LOG_KEY]
      : { unlocked: [], speciesHe: [] };
    const realUnlocked = Array.isArray(realLog.unlocked) ? realLog.unlocked : [];
    const speciesHe = Array.isArray(realLog.speciesHe) ? realLog.speciesHe : [];
    const pet = (keysObj[PET_KEY] && typeof keysObj[PET_KEY] === 'object') ? keysObj[PET_KEY] : null;
    const pity = (keysObj[REAL_PITY_KEY] && typeof keysObj[REAL_PITY_KEY] === 'object')
      ? Boolean(keysObj[REAL_PITY_KEY].lastWasBe)
      : false;
    const recaps = (keysObj[CG_RECAPS_KEY] && typeof keysObj[CG_RECAPS_KEY] === 'object' && !Array.isArray(keysObj[CG_RECAPS_KEY]))
      ? keysObj[CG_RECAPS_KEY]
      : null;
    return {
      soloCount: done.length,
      coexCount: coex.length,
      realCount: realUnlocked.length,
      totalCg: done.length + coex.length + realUnlocked.length,
      recapCount: recaps ? Object.keys(recaps).length : 0,
      speciesHeCount: speciesHe.length,
      hasActivePet: Boolean(pet && pet.id),
      activePetId: pet && pet.id ? pet.id : null,
      activePetMode: pet && pet.id ? (pet.mode || 'fairy') : null,
      activePetHours: pet && typeof pet.elapsedHours === 'number' ? Math.floor(pet.elapsedHours) : 0,
      pityActive: pity
    };
  }

  function validatePayload(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { ok: false, error: '備份內容格式異常，未更動你目前的存檔。' };
    }
    if (hasForbiddenKeyDeep(payload)) {
      return { ok: false, error: '偵測到不安全的資料欄位，已拒絕匯入以保護存檔。' };
    }
    if (payload.app !== BACKUP_APP || payload.schema !== BACKUP_SCHEMA) {
      return { ok: false, error: '備份版本不相容，未更動你目前的存檔。' };
    }
    if (!payload.keys || typeof payload.keys !== 'object' || Array.isArray(payload.keys)) {
      return { ok: false, error: '備份缺少存檔資料欄位，未更動你目前的存檔。' };
    }

    const cleanKeys = {};
    const petRaw = payload.keys[PET_KEY];
    if (petRaw != null) {
      if (typeof petRaw !== 'object' || Array.isArray(petRaw) || typeof petRaw.id !== 'string' || !petRaw.id) {
        return { ok: false, error: '備份中的主角存檔格式異常，未更動你目前的存檔。' };
      }
      cleanKeys[PET_KEY] = normalizePetState(sanitizeDeep(petRaw));
    } else {
      cleanKeys[PET_KEY] = null;
    }

    const doneRaw = payload.keys[DONE_KEY];
    if (doneRaw != null) {
      if (!Array.isArray(doneRaw) || !doneRaw.every((x) => typeof x === 'string')) {
        return { ok: false, error: '備份中的單主角 CG 清單異常，未更動你目前的存檔。' };
      }
      cleanKeys[DONE_KEY] = doneRaw.slice();
    } else {
      cleanKeys[DONE_KEY] = null;
    }

    const coexRaw = payload.keys[COEX_DONE_KEY];
    if (coexRaw != null) {
      if (!Array.isArray(coexRaw) || !coexRaw.every((x) => typeof x === 'string')) {
        return { ok: false, error: '備份中的共存 CG 清單異常，未更動你目前的存檔。' };
      }
      cleanKeys[COEX_DONE_KEY] = coexRaw.slice();
    } else {
      cleanKeys[COEX_DONE_KEY] = null;
    }

    const realRaw = payload.keys[REAL_LOG_KEY];
    if (realRaw != null) {
      if (typeof realRaw !== 'object' || Array.isArray(realRaw)) {
        return { ok: false, error: '備份中的真實生態紀錄格式異常，未更動你目前的存檔。' };
      }
      if (realRaw.unlocked != null && (!Array.isArray(realRaw.unlocked) || !realRaw.unlocked.every((x) => typeof x === 'string'))) {
        return { ok: false, error: '備份中的真實生態 CG 清單異常，未更動你目前的存檔。' };
      }
      if (realRaw.speciesHe != null && (!Array.isArray(realRaw.speciesHe) || !realRaw.speciesHe.every((x) => typeof x === 'string'))) {
        return { ok: false, error: '備份中的物種通關清單異常，未更動你目前的存檔。' };
      }
      cleanKeys[REAL_LOG_KEY] = {
        unlocked: Array.isArray(realRaw.unlocked) ? realRaw.unlocked.slice() : [],
        speciesHe: Array.isArray(realRaw.speciesHe) ? realRaw.speciesHe.slice() : []
      };
    } else {
      cleanKeys[REAL_LOG_KEY] = null;
    }

    const pityRaw = payload.keys[REAL_PITY_KEY];
    if (pityRaw != null) {
      if (typeof pityRaw !== 'object' || Array.isArray(pityRaw)) {
        return { ok: false, error: '備份中的保底紀錄格式異常，未更動你目前的存檔。' };
      }
      cleanKeys[REAL_PITY_KEY] = { lastWasBe: Boolean(pityRaw.lastWasBe) };
    } else {
      cleanKeys[REAL_PITY_KEY] = null;
    }

    const recapsRaw = payload.keys[CG_RECAPS_KEY];
    if (recapsRaw != null) {
      if (typeof recapsRaw !== 'object' || Array.isArray(recapsRaw)) {
        return { ok: false, error: '備份中的 CG 演化回顧紀錄格式異常，未更動你目前的存檔。' };
      }
      const rKeys = Object.keys(recapsRaw);
      if (rKeys.length > MAX_CG_RECAPS) {
        return { ok: false, error: '備份中的 CG 演化回顧筆數超出上限，未更動你目前的存檔。' };
      }
      const cleanRecaps = {};
      for (let i = 0; i < rKeys.length; i++) {
        const rk = rKeys[i];
        const rv = recapsRaw[rk];
        if (!VALID_CG_RECAP_KEY_RE.test(rk) || !rv || typeof rv !== 'object' || Array.isArray(rv) || !Array.isArray(rv.milestones) || rv.milestones.length === 0 || rv.milestones.length > MAX_RECAP_MILESTONES) {
          return { ok: false, error: '備份中的 CG 演化回顧紀錄格式異常，未更動你目前的存檔。' };
        }
        const snap = sanitizeCgRecapSnapshot(sanitizeDeep(rv));
        if (!snap) {
          return { ok: false, error: '備份中的 CG 演化回顧紀錄格式異常，未更動你目前的存檔。' };
        }
        cleanRecaps[rk] = snap;
      }
      cleanKeys[CG_RECAPS_KEY] = cleanRecaps;
    } else {
      cleanKeys[CG_RECAPS_KEY] = null;
    }

    const cleanPayload = {
      app: payload.app,
      schema: payload.schema,
      exportedAt: typeof payload.exportedAt === 'string' ? payload.exportedAt : null,
      keys: cleanKeys
    };
    return {
      ok: true,
      payload: cleanPayload,
      summary: summarizeKeys(cleanKeys)
    };
  }

  function exportBackupCode(store) {
    const st = getStore(store);
    const keys = {};
    ALL_BACKUP_KEYS.forEach((k) => {
      let raw = null;
      try {
        raw = st ? st.getItem(k) : null;
      } catch (e) {
        raw = null;
      }
      if (raw == null || raw === '') {
        keys[k] = null;
      } else {
        try {
          const parsed = JSON.parse(raw);
          keys[k] = (k === PET_KEY && parsed) ? normalizePetState(sanitizeDeep(parsed)) : sanitizeDeep(parsed);
        } catch (e) {
          keys[k] = null;
        }
      }
    });

    const payload = {
      app: BACKUP_APP,
      schema: BACKUP_SCHEMA,
      exportedAt: new Date().toISOString(),
      keys
    };
    const json = JSON.stringify(payload);
    const b64 = encodeUtf8Base64(json);
    const checksum = computeChecksum(b64);
    const code = `${BACKUP_PREFIX}${checksum}.${b64}`;
    return {
      code,
      payload,
      summary: summarizeKeys(keys)
    };
  }

  function exportBackupJson(store) {
    const exported = exportBackupCode(store);
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const fileObj = {
      app: BACKUP_APP,
      schema: BACKUP_SCHEMA,
      exportedAt: exported.payload.exportedAt,
      code: exported.code,
      keys: exported.payload.keys
    };
    return {
      filename: `island-diary-backup-${stamp}.json`,
      json: JSON.stringify(fileObj, null, 2),
      code: exported.code,
      payload: exported.payload,
      summary: exported.summary
    };
  }

  function parseBackupCode(rawInput) {
    if (typeof rawInput !== 'string') {
      return { ok: false, error: '備份碼格式不正確，請重新複製完整備份碼。' };
    }
    if (rawInput.length > MAX_BACKUP_CHARS) {
      return { ok: false, error: '備份內容超過安全大小上限，未更動你目前的存檔。' };
    }
    const stripped = rawInput.trim();
    if (!stripped) {
      return { ok: false, error: '請先貼上備份碼或選擇 .json 備份檔。' };
    }

    // Seamlessly support .json backup files as well as ISLAND1: text codes
    if (stripped.startsWith('{')) {
      let fileObj;
      try {
        fileObj = JSON.parse(stripped);
      } catch (e) {
        return { ok: false, error: 'JSON 備份檔解析失敗，檔案可能已損毀，未更動你目前的存檔。' };
      }
      if (!fileObj || typeof fileObj !== 'object' || Array.isArray(fileObj)) {
        return { ok: false, error: 'JSON 備份檔結構異常，未更動你目前的存檔。' };
      }
      if (hasForbiddenKeyDeep(fileObj)) {
        return { ok: false, error: '偵測到不安全的資料欄位，已拒絕匯入以保護存檔。' };
      }
      if (typeof fileObj.code === 'string' && fileObj.code.trim().startsWith(BACKUP_PREFIX)) {
        return parseBackupCode(fileObj.code);
      }
      return validatePayload(fileObj);
    }

    const trimmed = stripped.replace(/\s+/g, '');
    if (!trimmed.startsWith(BACKUP_PREFIX)) {
      return { ok: false, error: '這不是《孤島日記》的備份碼（需以 ISLAND1: 開頭，或匯入 .json 備份檔）。' };
    }
    const body = trimmed.slice(BACKUP_PREFIX.length);
    const dotIdx = body.indexOf('.');
    if (dotIdx !== 8) {
      return { ok: false, error: '備份碼結構不完整，請確認沒有漏複製開頭或結尾字元。' };
    }
    const givenSum = body.slice(0, 8).toLowerCase();
    const b64 = body.slice(9);
    if (!b64 || !/^[0-9a-f]{8}$/.test(givenSum)) {
      return { ok: false, error: '備份碼校驗資訊異常，請重新匯出備份碼。' };
    }
    const expectedSum = computeChecksum(b64);
    if (givenSum !== expectedSum) {
      return { ok: false, error: '備份碼校驗失敗（可能有漏字或被截斷），未更動你目前的存檔。' };
    }

    let payload;
    try {
      const jsonStr = decodeUtf8Base64(b64);
      payload = JSON.parse(jsonStr);
    } catch (e) {
      return { ok: false, error: '備份碼解碼失敗，內容已損毀，未更動你目前的存檔。' };
    }
    return validatePayload(payload);
  }

  function importBackupCode(rawInput, store) {
    const parsed = parseBackupCode(rawInput);
    if (!parsed.ok) return parsed;
    const st = getStore(store);
    if (!st) return { ok: false, error: '目前環境無法存取瀏覽器存檔空間。' };

    ALL_BACKUP_KEYS.forEach((k) => {
      const val = parsed.payload.keys[k];
      if (val == null) {
        st.removeItem(k);
      } else {
        st.setItem(k, JSON.stringify(val));
      }
    });

    return {
      ok: true,
      payload: parsed.payload,
      summary: parsed.summary
    };
  }

  const exp = {
    BACKUP_PREFIX,
    BACKUP_APP,
    BACKUP_SCHEMA,
    MAX_BACKUP_CHARS,
    computeChecksum,
    encodeUtf8Base64,
    decodeUtf8Base64,
    hasForbiddenKeyDeep,
    sanitizeDeep,
    exportBackupCode,
    exportBackupJson,
    parseBackupCode,
    importBackupCode
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
