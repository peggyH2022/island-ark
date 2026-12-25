/* P0: Cross-Origin Safe Save Export / Import Backup Code
 * Packs all 5 localStorage keys with checksum & schema validation.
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
  const STORAGE_KEYS = storageMod.STORAGE_KEYS || [
    PET_KEY, DONE_KEY, COEX_DONE_KEY, REAL_LOG_KEY, REAL_PITY_KEY
  ];
  const normalizePetState = storageMod.normalizePetState || ((r) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    if (!r.mode) r.mode = 'fairy';
    if (!r.chapterId) r.chapterId = 'island';
    return r;
  });

  const BACKUP_PREFIX = 'ISLAND1:';
  const BACKUP_APP = 'island-diary';
  const BACKUP_SCHEMA = 1;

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
    return {
      soloCount: done.length,
      coexCount: coex.length,
      realCount: realUnlocked.length,
      totalCg: done.length + coex.length + realUnlocked.length,
      speciesHeCount: speciesHe.length,
      hasActivePet: Boolean(pet && pet.id),
      activePetId: pet && pet.id ? pet.id : null,
      activePetMode: pet && pet.id ? (pet.mode || 'fairy') : null,
      activePetHours: pet && typeof pet.elapsedHours === 'number' ? Math.floor(pet.elapsedHours) : 0,
      pityActive: pity
    };
  }

  function exportBackupCode(store) {
    const st = getStore(store);
    const keys = {};
    STORAGE_KEYS.forEach((k) => {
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
          keys[k] = (k === PET_KEY && parsed) ? normalizePetState(parsed) : parsed;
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

  function parseBackupCode(rawInput) {
    if (typeof rawInput !== 'string') {
      return { ok: false, error: '備份碼格式不正確，請重新複製完整備份碼。' };
    }
    const trimmed = rawInput.replace(/\s+/g, '');
    if (!trimmed.startsWith(BACKUP_PREFIX)) {
      return { ok: false, error: '這不是《孤島日記》的備份碼（需以 ISLAND1: 開頭）。' };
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

    if (!payload || typeof payload !== 'object' || payload.app !== BACKUP_APP || payload.schema !== BACKUP_SCHEMA) {
      return { ok: false, error: '備份碼版本不相容，未更動你目前的存檔。' };
    }
    if (!payload.keys || typeof payload.keys !== 'object' || Array.isArray(payload.keys)) {
      return { ok: false, error: '備份碼缺少存檔資料欄位，未更動你目前的存檔。' };
    }

    const cleanKeys = {};
    // Validate every key strictly before allowing any write
    const petRaw = payload.keys[PET_KEY];
    if (petRaw != null) {
      if (typeof petRaw !== 'object' || Array.isArray(petRaw) || typeof petRaw.id !== 'string' || !petRaw.id) {
        return { ok: false, error: '備份碼中的主角存檔格式異常，未更動你目前的存檔。' };
      }
      cleanKeys[PET_KEY] = normalizePetState(JSON.parse(JSON.stringify(petRaw)));
    } else {
      cleanKeys[PET_KEY] = null;
    }

    const doneRaw = payload.keys[DONE_KEY];
    if (doneRaw != null) {
      if (!Array.isArray(doneRaw) || !doneRaw.every((x) => typeof x === 'string')) {
        return { ok: false, error: '備份碼中的單主角 CG 清單異常，未更動你目前的存檔。' };
      }
      cleanKeys[DONE_KEY] = doneRaw.slice();
    } else {
      cleanKeys[DONE_KEY] = null;
    }

    const coexRaw = payload.keys[COEX_DONE_KEY];
    if (coexRaw != null) {
      if (!Array.isArray(coexRaw) || !coexRaw.every((x) => typeof x === 'string')) {
        return { ok: false, error: '備份碼中的共存 CG 清單異常，未更動你目前的存檔。' };
      }
      cleanKeys[COEX_DONE_KEY] = coexRaw.slice();
    } else {
      cleanKeys[COEX_DONE_KEY] = null;
    }

    const realRaw = payload.keys[REAL_LOG_KEY];
    if (realRaw != null) {
      if (typeof realRaw !== 'object' || Array.isArray(realRaw)) {
        return { ok: false, error: '備份碼中的真實生態紀錄格式異常，未更動你目前的存檔。' };
      }
      if (realRaw.unlocked != null && (!Array.isArray(realRaw.unlocked) || !realRaw.unlocked.every((x) => typeof x === 'string'))) {
        return { ok: false, error: '備份碼中的真實生態 CG 清單異常，未更動你目前的存檔。' };
      }
      if (realRaw.speciesHe != null && (!Array.isArray(realRaw.speciesHe) || !realRaw.speciesHe.every((x) => typeof x === 'string'))) {
        return { ok: false, error: '備份碼中的物種通關清單異常，未更動你目前的存檔。' };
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
        return { ok: false, error: '備份碼中的保底紀錄格式異常，未更動你目前的存檔。' };
      }
      cleanKeys[REAL_PITY_KEY] = { lastWasBe: Boolean(pityRaw.lastWasBe) };
    } else {
      cleanKeys[REAL_PITY_KEY] = null;
    }

    const cleanPayload = {
      app: payload.app,
      schema: payload.schema,
      exportedAt: payload.exportedAt || null,
      keys: cleanKeys
    };
    return {
      ok: true,
      payload: cleanPayload,
      summary: summarizeKeys(cleanKeys)
    };
  }

  function importBackupCode(rawInput, store) {
    const parsed = parseBackupCode(rawInput);
    if (!parsed.ok) return parsed;
    const st = getStore(store);
    if (!st) return { ok: false, error: '目前環境無法存取瀏覽器存檔空間。' };

    STORAGE_KEYS.forEach((k) => {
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
    computeChecksum,
    encodeUtf8Base64,
    decodeUtf8Base64,
    exportBackupCode,
    parseBackupCode,
    importBackupCode
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
