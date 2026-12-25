/* App Configuration & Free/Pro Dual-Track Switch
 * Default APP_TIER is 'free': 100% static, zero-server, zero external APIs,
 * permanently deployable to GitHub Pages with no subscription required.
 */
(function (root) {
  const APP_VERSION = 'v51';
  const ART_CACHE_VERSION = 'v1';

  // One-click tier switch: 'free' (default, zero-server static) | 'pro' (future optional extensions)
  const APP_TIER = 'free';

  const TIER_FEATURES = {
    free: {
      tier: 'free',
      label: '免費靜態版（GitHub Pages）',
      offlinePwa: true,
      localBackupCode: true,
      chapterPreview: false,
      cloudSync: false,
      aiFieldJournal: false
    },
    pro: {
      tier: 'pro',
      label: '進階擴充版',
      offlinePwa: true,
      localBackupCode: true,
      chapterPreview: false,
      cloudSync: true,
      aiFieldJournal: true
    }
  };

  function getTierFeatures(tier) {
    const key = (tier || APP_TIER) === 'pro' ? 'pro' : 'free';
    return Object.assign({}, TIER_FEATURES[key]);
  }

  function isProTier(tier) {
    return (tier || APP_TIER) === 'pro';
  }

  const exp = {
    APP_VERSION,
    ART_CACHE_VERSION,
    APP_TIER,
    TIER_FEATURES,
    getTierFeatures,
    isProTier
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    root.IslandDiary.CONFIG = exp;
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
