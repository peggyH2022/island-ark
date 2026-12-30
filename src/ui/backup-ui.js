/* Album Modal + P0 Backup Code & .json File Export / Import Controller */
(function (root) {
  function createBackupAlbumController(ctx, modals) {
    const D = root.IslandDiary || {};
    const {
      SPECIES,
      REAL_META,
      COEX_META,
      specOf,
      loadDone,
      loadCoexDone,
      loadRealLog,
      loadPetState,
      exportBackupCode,
      exportBackupJson,
      parseBackupCode,
      importBackupCode,
      escapeHtml,
      ensureCgArtLoaded,
      showToast
    } = D;

    const albumModal = document.getElementById('albumModal');
    const albumGrid = document.getElementById('albumGrid');
    const btnCloseAlbum = document.getElementById('btnCloseAlbum');
    const soloAlbumTitle = document.getElementById('soloAlbumTitle');
    const coexAlbumTitle = document.getElementById('coexAlbumTitle');
    const coexAlbumGrid = document.getElementById('coexAlbumGrid');
    const realAlbumTitle = document.getElementById('realAlbumTitle');
    const realAlbumGrid = document.getElementById('realAlbumGrid');

    const btnExportBackup = document.getElementById('btnExportBackup');
    const btnToggleImport = document.getElementById('btnToggleImport');
    const btnDownloadBackupJson = document.getElementById('btnDownloadBackupJson');
    const btnUploadBackupJson = document.getElementById('btnUploadBackupJson');
    const backupFileInput = document.getElementById('backupFileInput');
    const exportBackupPanel = document.getElementById('exportBackupPanel');
    const exportBackupText = document.getElementById('exportBackupText');
    const exportBackupStatus = document.getElementById('exportBackupStatus');
    const importBackupPanel = document.getElementById('importBackupPanel');
    const importBackupText = document.getElementById('importBackupText');
    const btnPreviewImport = document.getElementById('btnPreviewImport');
    const btnCancelImport = document.getElementById('btnCancelImport');
    const importBackupPreview = document.getElementById('importBackupPreview');
    const btnConfirmImport = document.getElementById('btnConfirmImport');
    const importBackupStatus = document.getElementById('importBackupStatus');

    let pendingImportCode = null;

    function resetBackupUi() {
      pendingImportCode = null;
      if (exportBackupPanel) exportBackupPanel.classList.add('hidden');
      if (exportBackupStatus) { exportBackupStatus.classList.add('hidden'); exportBackupStatus.textContent = ''; }
      if (importBackupPanel) importBackupPanel.classList.add('hidden');
      if (importBackupText) importBackupText.value = '';
      if (importBackupPreview) { importBackupPreview.classList.add('hidden'); importBackupPreview.innerHTML = ''; }
      if (btnConfirmImport) btnConfirmImport.classList.add('hidden');
      if (importBackupStatus) { importBackupStatus.classList.add('hidden'); importBackupStatus.textContent = ''; }
      if (backupFileInput) backupFileInput.value = '';
    }

    function renderAlbumGrids() {
      const ART = root.ISLAND_ART || {};
      const CGS = ART.CGS || {};
      const COEX_CGS = ART.COEX_CGS || {};
      const REAL_CGS = ART.REAL_CGS || {};

      const done = loadDone();
      albumGrid.innerHTML = SPECIES.map((s) => {
        const ok = done.includes(s.id);
        return ok
          ? `<div class="album-card" data-cid="${escapeHtml(s.id)}"><img src="${CGS[s.id] || ''}" alt="${escapeHtml(s.finalName)}"/><div class="album-name">${escapeHtml(s.finalName)}</div><div class="album-sub">${escapeHtml(s.cgTitle)}</div></div>`
          : `<div class="album-card locked"><div class="album-lock">🔒</div><div class="album-name">${escapeHtml(s.name)}（未解鎖）</div><div class="album-sub">陪伴完成演化後解鎖</div></div>`;
      }).join('');
      albumGrid.querySelectorAll('.album-card[data-cid]').forEach((el) => {
        el.addEventListener('click', () => {
          albumModal.classList.remove('open');
          modals.openCgModal(specOf(el.dataset.cid), false);
        });
      });

      const cDone = loadCoexDone();
      soloAlbumTitle.textContent = `✨ 單主角華麗 CG（${done.length}/8）`;
      coexAlbumTitle.textContent = `🤝 和平共存雙人 CG（${cDone.length}/6）`;
      coexAlbumGrid.innerHTML = Object.keys(COEX_META).map((k) => {
        const m = COEX_META[k];
        return cDone.includes(k)
          ? `<div class="album-card" data-coex="${escapeHtml(k)}"><img src="${COEX_CGS[k] || ''}" alt="${escapeHtml(m.pair)}"/><div class="album-name">${escapeHtml(m.pair)}</div><div class="album-sub">${escapeHtml(m.title)}</div></div>`
          : `<div class="album-card locked"><div class="album-lock">🤝</div><div class="album-name">${escapeHtml(m.pair)}</div><div class="album-sub">兩種小型無天敵共存解鎖</div></div>`;
      }).join('');
      coexAlbumGrid.querySelectorAll('.album-card[data-coex]').forEach((el) => {
        el.addEventListener('click', () => {
          albumModal.classList.remove('open');
          modals.openCoexCgModal(el.dataset.coex, false);
        });
      });

      const rLog = loadRealLog();
      realAlbumTitle.textContent = `🦴 真實生態手記 CG（${rLog.unlocked.length}/7）`;
      const realOrder = ['fox', 'wolf', 'eagle', 'be_large', 'be_small', 'be_pred', 'silent_island'];
      realAlbumGrid.innerHTML = realOrder.map((k) => {
        const m = REAL_META[k];
        return rLog.unlocked.includes(k)
          ? `<div class="album-card" data-real="${escapeHtml(k)}"><img src="${REAL_CGS[k] || ''}" alt="${escapeHtml(m.title)}"/><div class="album-name">${escapeHtml(m.title)}</div><div class="album-sub">${m.kind === 'pred_he' ? '奇蹟存活' : m.kind === 'silent' ? '隱藏結局' : '退場手記'}</div></div>`
          : `<div class="album-card locked"><div class="album-lock">${m.kind === 'silent' ? '🌑' : m.kind === 'be' ? '🍃' : '🦊'}</div><div class="album-name">${escapeHtml(m.kind === 'pred_he' ? m.title.split('｜')[0] : '未解鎖')}</div><div class="album-sub">${m.kind === 'silent' ? '食物鏈崩潰隱藏結局' : m.kind === 'be' ? '真實生態退場收錄' : '真實生態存活解鎖'}</div></div>`;
      }).join('');
      realAlbumGrid.querySelectorAll('.album-card[data-real]').forEach((el) => {
        el.addEventListener('click', () => {
          albumModal.classList.remove('open');
          modals.openRealCgModal(el.dataset.real, false);
        });
      });
    }

    function openAlbum() {
      resetBackupUi();
      renderAlbumGrids();
      albumModal.classList.add('open');
      ensureCgArtLoaded().then(() => {
        if (albumModal.classList.contains('open')) renderAlbumGrids();
      });
    }

    function previewBackupRaw(raw) {
      const res = parseBackupCode(raw);
      if (!res.ok) {
        pendingImportCode = null;
        importBackupPreview.classList.add('hidden');
        btnConfirmImport.classList.add('hidden');
        importBackupStatus.className = 'backup-status err';
        importBackupStatus.textContent = `⚠️ ${res.error}`;
        importBackupStatus.classList.remove('hidden');
        return;
      }
      pendingImportCode = raw;
      const s = res.summary;
      const activeSp = s.hasActivePet ? specOf(s.activePetId) : null;
      const petLine = activeSp
        ? `進行中主角：<b>${escapeHtml(activeSp.name)}</b>（${s.activePetMode === 'real' ? '真實生態' : '童話模式'}・已陪伴 ${s.activePetHours}h）`
        : '進行中主角：無（將回到選角頁）';
      importBackupPreview.innerHTML = [
        '<strong>🔎 備份驗證成功！將還原以下紀錄：</strong>',
        `・CG 相簿：單主角 <b>${s.soloCount}/8</b>｜共存 <b>${s.coexCount}/6</b>｜真實生態 <b>${s.realCount}/7</b>（共 ${s.totalCg}/21）`,
        `・${petLine}`,
        `・豐年保底狀態：${s.pityActive ? '已啟動' : '未啟動'}`
      ].join('<br/>');
      importBackupPreview.classList.remove('hidden');
      btnConfirmImport.classList.remove('hidden');
      importBackupStatus.classList.add('hidden');
    }

    function bindEvents() {
      btnCloseAlbum.addEventListener('click', () => albumModal.classList.remove('open'));
      albumModal.addEventListener('click', (e) => { if (e.target === albumModal) albumModal.classList.remove('open'); });

      if (btnExportBackup) {
        btnExportBackup.addEventListener('click', async () => {
          if (importBackupPanel) importBackupPanel.classList.add('hidden');
          const { code, summary } = exportBackupCode();
          exportBackupPanel.classList.remove('hidden');
          exportBackupText.value = code;
          let copied = false;
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(code);
              copied = true;
            }
          } catch (e) {
            copied = false;
          }
          if (!copied) {
            try {
              exportBackupText.focus();
              exportBackupText.select();
              copied = document.execCommand && document.execCommand('copy');
            } catch (e) {
              copied = false;
            }
          }
          exportBackupStatus.className = 'backup-status ok';
          exportBackupStatus.textContent = copied
            ? `✅ 已複製完整備份碼！（內含 ${summary.totalCg}/21 張 CG${summary.hasActivePet ? '＋進行中主角' : ''}，請貼到備忘錄妥善保存）`
            : `📋 已產生完整備份碼（內含 ${summary.totalCg}/21 張 CG），請長按上方文字框全選複製保存！`;
          exportBackupStatus.classList.remove('hidden');
          showToast(copied ? '已一鍵複製存檔備份碼！' : '已產生備份碼，請複製保存');
        });
      }

      if (btnDownloadBackupJson) {
        btnDownloadBackupJson.addEventListener('click', () => {
          const { filename, json, summary } = exportBackupJson();
          const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast(`已下載備份檔（含 ${summary.totalCg}/21 張 CG）`);
        });
      }

      if (btnUploadBackupJson && backupFileInput) {
        btnUploadBackupJson.addEventListener('click', () => {
          if (exportBackupPanel) exportBackupPanel.classList.add('hidden');
          importBackupPanel.classList.remove('hidden');
          backupFileInput.value = '';
          backupFileInput.click();
        });
        backupFileInput.addEventListener('change', () => {
          const file = backupFileInput.files && backupFileInput.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const text = typeof reader.result === 'string' ? reader.result : '';
            importBackupText.value = text;
            previewBackupRaw(text);
          };
          reader.onerror = () => {
            importBackupStatus.className = 'backup-status err';
            importBackupStatus.textContent = '⚠️ 讀取備份檔失敗，請再試一次。';
            importBackupStatus.classList.remove('hidden');
          };
          reader.readAsText(file, 'utf-8');
        });
      }

      if (btnToggleImport) {
        btnToggleImport.addEventListener('click', () => {
          if (exportBackupPanel) exportBackupPanel.classList.add('hidden');
          const willOpen = importBackupPanel.classList.contains('hidden');
          importBackupPanel.classList.toggle('hidden', !willOpen);
          if (willOpen) {
            pendingImportCode = null;
            importBackupPreview.classList.add('hidden');
            btnConfirmImport.classList.add('hidden');
            importBackupStatus.classList.add('hidden');
            importBackupText.focus();
          }
        });
      }

      if (btnCancelImport) {
        btnCancelImport.addEventListener('click', () => {
          pendingImportCode = null;
          importBackupPanel.classList.add('hidden');
        });
      }

      if (btnPreviewImport) {
        btnPreviewImport.addEventListener('click', () => {
          previewBackupRaw(importBackupText.value || '');
        });
      }

      if (btnConfirmImport) {
        btnConfirmImport.addEventListener('click', () => {
          if (!pendingImportCode) return;
          const res = importBackupCode(pendingImportCode);
          if (!res.ok) {
            importBackupStatus.className = 'backup-status err';
            importBackupStatus.textContent = `⚠️ ${res.error}`;
            importBackupStatus.classList.remove('hidden');
            return;
          }
          const loaded = loadPetState();
          if (loaded && loaded.id) {
            if (!loaded.mode) loaded.mode = 'fairy';
            // Reset lastTickAt to now so restoring an older backup never fast-forwards elapsed offline days
            if (!loaded.evolved) loaded.lastTickAt = Date.now();
            ctx.setState(loaded);
            ctx.saveState();
            ctx.setGameMode(loaded.mode);
            ctx.renderPet(false);
          } else {
            ctx.setState(null);
            ctx.renderIntro();
          }
          openAlbum();
          showToast(`✅ 存檔還原成功！共 ${res.summary.totalCg}/21 張 CG`);
        });
      }
    }

    return {
      openAlbum,
      bindEvents
    };
  }

  const exp = { createBackupAlbumController };
  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
