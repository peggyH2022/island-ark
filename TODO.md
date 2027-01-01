# 《孤島日記 — 佩姬的孤島手記》開發待辦清單 (TODO)

目前版本：**v55**（免費零伺服器靜態 PWA，`APP_TIER = 'free'`，`CACHE_NAME = 'island-pet-pwa-v55'`，`ART_CACHE_NAME = 'island-pet-art-v3'`）

---

## ✅ 已完成事項（v48 ～ v55）

### 核心功能與架構升級
- [x] **P0｜跨網域防誤刪存檔備份碼**（`src/core/backup.js`、`#albumModal` 底部）
  - 完整打包 5 個既有 `localStorage` keys（`island_pet_v1`、`island_pet_completed_v1`、`island_pet_coex_v1`、`island_pet_real_log_v1`、`island_pet_real_pity_v1`）。
  - 支援一鍵複製、手機長按備援框與 `.json` 檔案下載／選檔還原；匯入前具備 `ISLAND1:` 格式與 FNV-1a 校驗、原型鏈污染鍵（`__proto__`/`constructor`/`prototype`）攔截、`512 KB` 大小上限、還原摘要預覽與二次確認；異常備份絕不覆寫現有存檔；缺少 `state.mode` 的舊存檔自動補 `'fairy'`。
- [x] **P1｜雷雨脫險後 6 小時喘息緩衝**（`src/core/storm.js`、`src/core/simulation.js`）
  - 由雷雨瀕危（`<=32%`）恢復至安全線（`>=40%`）時自動啟動 6 小時緩衝（`stormReliefHours = 6`）。
  - 緩衝期間能量／危機衰減放緩（`×0.55`）且不立即觸發新荒年／乾旱，並顯示 `🌤️ 雨過喘息` 狀態標示。
- [x] **P2｜模組化與免費／進階雙軌架構**（`src/`、`assets/`、`scripts/build.js`）
  - 拆分樣式、模板、資料層、核心邏輯與 UI 層，新增 `src/config.js` 的 `APP_TIER` 開關（預設 `'free'`）。
  - 抽離圖資為兩層獨立快取：`assets/sprites-data.js`（首屏立繪 52 張、2.17 MB）＋ `assets/cgs-data.js`（21 張 CG、1.79 MB 背景預載／按需補載）；`index.html` 維持輕量 ~270 KB，改版更新更快速且支援零伺服器離線 PWA。
  - 建立純 Node.js 零外部套件建置腳本 `scripts/build.js`，同步輸出 `dist/`、根目錄 GitHub Pages 部署檔並自動同步 `package.json` 版本號。
- [x] **P3｜自動化回歸測試套件**（`tests/regression.test.js`）
  - 以 Node 內建 `node:test` 實作 **15 項回歸測試**（含安全防護 XSS／原型鏈驗證、`src/core/interact.js` 行為測試、全 11 種動物睡眠圖資／優先序驗證，以及每張 CG 獨立演化回顧快照隔離與備份相容驗證），全數通過。
- [x] **P4｜第二章「公路孤島」底層架構預留**（`src/data/chapters.js`）
  - 預留 `highway_island` 章節結構（石虎、崖燕、山獅 P-22，棲地破碎化與獨立存檔命名空間）；首頁預告區塊依需求先隱藏維持簡潔版面。

### 體驗與 Bug 修復（v49 ～ v55）
- [x] **v55 結局 CG 獨立演化回顧快照**：新增 `island_pet_cg_recaps_v1` 為每張已解鎖的結局 CG（單主角／雙人共存／真實生態）各自保存當次旅程的 `speciesId`、`endOutcome` 與 `milestones` 快照並納入備份碼／`.json` 雙向相容（向下相容舊 5-key 備份）；修正從 CG 相簿點開演化回顧會誤播目前孤島主角進度的問題，無歷史快照的舊版收藏 CG 改為隱藏回顧按鈕並顯示「📜 此為舊版收藏紀錄，未留存當時的演化進程」提示，同步遞增 `APP_VERSION` 至 `v55`。
- [x] **v54 全角色睡眠圖資補齊**：匯入 7 張去背 `164×164` 睡姿 PNG（小兔、岩鼠、陸龜、石龍子、島狐、孤狼、島雕），全 11 種動物皆具備完整 `_sleep` 圖資（總立繪 45 → 52 張）；串接 `resolveSpriteKeyFor()` 支援小型動物與掠食者打盹／省電保溫／放獵物一馬打盹顯示睡姿（虛弱仍優先 `_weak`），統一 `isSleeping` 縮放與陰影判斷，同步遞增 `ART_CACHE_VERSION`（`v3`）與 `.gitignore` 排除原始素材包。
- [x] **v53 體質全面升級**：新增全站 `escapeHtml()` 防 DOM XSS、備份碼原型鏈污染與容量上限防護、`.json` 備份檔下載／選檔還原、立繪與 CG 分層延遲載入、`visibilitychange`/`pageshow` 手機 PWA 切回即時同步、抽離 `src/core/interact.js` 並將 UI 拆分為 `dom-utils`/`modals`/`backup-ui`/`minigame-ui`/`app`，同步校準 21 張 CG 文案與清除廢棄 CSS。
- [x] 修正主畫面圖層順序（主角 `.pet-wrap` 蓋過發現物 `.cameo-wrap`，島雕翅膀不再被獵物遮住，且保留躲藏前景花叢蓋過主角與可點擊進入小遊戲）。
- [x] 修正小遊戲草叢結果標籤（「🎉 抓到了！」等）被其他草叢遮擋問題（點擊草叢提升至最上層 `.picked`）。
- [x] 修正「看看牠在幹嘛」連點洗日記（改為每 3 小時最多寫入 1 筆，仍可自由切換氣泡台詞）。
- [x] 修正「陪牠打個盹」於冷卻中／天敵在場／掠食者未滿 70% 阻擋時連點洗日記。
- [x] 修正演化完成後與 BE／靜默結局後的互動防洗版與留白保護（BE 狀態膠囊與進度標題同步校準）。
- [x] 修正離線與 `+12h` 快轉時天敵驚嚇／危機扣血以剩餘重疊時數精確計算，避免過量扣血。
- [x] 修正匯入舊備份碼後 60 秒觸發離線快轉的問題（還原時重設 `lastTickAt`）。
- [x] 強化 Service Worker 更新機制（`updateViaCache: 'none'`＋`cache: 'no-cache'`）並於頁首副標顯示版本號。

---

## 📋 下一步待辦

- [ ] **GitHub Pages 上線實機驗證**
  - 確認 `https://peggyH2022.github.io/island-ark/` 已更新至 `v55`，並於手機驗證相簿 CG 獨立演化回顧（含舊版無快照提示）、全 11 種動物睡姿切換、分層圖資載入、背景切回即時同步、以及 `ISLAND1:`／`.json` 備份還原正常。
- [ ] **第二章《公路孤島》正式企劃與實作（P4 延伸）**
  - 繪製石虎、崖燕、山獅 P-22 粉彩繪本風立繪與專屬 CG。
  - 設計棲地破碎化環境事件、車流時段與野生動物生態廊道互動機制。
  - 開放首頁章節切換入口（隔離第一章與第二章存檔，互不影響）。
- [ ] **選配進階功能評估（維持免費降級）**
  - 評估是否針對 `APP_TIER = 'pro'` 增加選配功能，同時確保 `'free'` 模式永久零伺服器、零費用正常運作。
