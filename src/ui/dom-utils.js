/* UI Utilities: HTML Escaping (XSS Guard), Toast & Lazy CG Art Loader */
(function (root) {
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  let cgLoadPromise = null;

  function isCgArtLoaded() {
    const art = root && root.ISLAND_ART;
    return Boolean(art && art.CGS && art.COEX_CGS && art.REAL_CGS);
  }

  function ensureCgArtLoaded() {
    if (isCgArtLoaded()) return Promise.resolve(root.ISLAND_ART);
    if (typeof document === 'undefined') return Promise.resolve(root.ISLAND_ART || {});
    if (cgLoadPromise) return cgLoadPromise;

    cgLoadPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = './assets/cgs-data.js';
      script.async = true;
      script.onload = () => resolve(root.ISLAND_ART || {});
      script.onerror = () => {
        cgLoadPromise = null;
        resolve(root.ISLAND_ART || {});
      };
      document.head.appendChild(script);
    });
    return cgLoadPromise;
  }

  function scheduleCgPreload() {
    if (typeof window === 'undefined' || isCgArtLoaded()) return;
    const trigger = () => { ensureCgArtLoaded(); };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(trigger, { timeout: 2500 });
    } else {
      setTimeout(trigger, 1200);
    }
  }

  function setCgFieldNote(text, label = '📖 真實生態檔案') {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('cgFieldNote');
    if (!el) return;
    if (!text) {
      el.classList.add('hidden');
      el.innerHTML = '';
      return;
    }
    el.innerHTML = `<strong>${escapeHtml(label)}</strong>${escapeHtml(text)}`;
    el.classList.remove('hidden');
  }

  function showToast(msg) {
    if (typeof document === 'undefined') return;
    const toastEl = document.getElementById('toast');
    if (!toastEl) return;
    toastEl.textContent = String(msg || '');
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  const exp = {
    escapeHtml,
    isCgArtLoaded,
    ensureCgArtLoaded,
    scheduleCgPreload,
    setCgFieldNote,
    showToast
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
