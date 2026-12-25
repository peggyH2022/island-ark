/* Chapter Registry — Preserves Chapter 1 (Island Rule) & Reserves Chapter 2 (Highway Island) */
(function (root) {
  const DEFAULT_CHAPTER_ID = 'island';

  const CHAPTERS = {
    island: {
      id: 'island',
      order: 1,
      enabled: true,
      comingSoon: false,
      title: '第一章・孤島手記',
      shortTitle: '孤島手記',
      theme: 'island_rule',
      subtitle: '島嶼法則（侏儒化、巨型化、1/10 能量法則與和平共存）',
      modes: ['fairy', 'real'],
      // Strictly preserves the original 5 localStorage keys
      storageKeys: {
        pet: 'island_pet_v1',
        completed: 'island_pet_completed_v1',
        coex: 'island_pet_coex_v1',
        realLog: 'island_pet_real_log_v1',
        realPity: 'island_pet_real_pity_v1'
      },
      mechanics: {
        fosterRule: true,
        stormHysteresis: true,
        stormReliefHours: 6,
        minigames: ['hunt', 'hunt_power', 'dodge', 'power']
      }
    },
    highway_island: {
      id: 'highway_island',
      order: 2,
      enabled: false,
      comingSoon: true,
      title: '第二章・公路孤島',
      shortTitle: '公路孤島',
      theme: 'habitat_fragmentation',
      subtitle: '棲地破碎化、路殺風險與野生動物生態廊道',
      modes: ['fairy', 'real'],
      // Isolated future storage namespace — never touches Chapter 1 saves
      storageKeys: {
        pet: 'highway_pet_v1',
        completed: 'highway_pet_completed_v1',
        coex: 'highway_pet_coex_v1',
        realLog: 'highway_pet_real_log_v1',
        realPity: 'highway_pet_real_pity_v1'
      },
      speciesRoster: [
        {
          id: 'leopard_cat',
          role: 'pred',
          name: '石虎',
          region: '台灣淺山農田與公路邊緣',
          ecologyNote: '棲地被省道與縣道切割成孤島般的淺山片段，仰賴涵洞與生態廊道安全通行。'
        },
        {
          id: 'cliff_swallow',
          role: 'small',
          name: '崖燕',
          region: '跨河高架橋與公路涵洞',
          ecologyNote: '築巢於橋梁下方的崖燕族群，在車流壓力下演化出更短、更靈活轉向的翅膀。'
        },
        {
          id: 'mountain_lion_p22',
          role: 'pred',
          name: '山獅 P-22',
          region: '洛杉磯格里菲斯公園（101／405 公路包圍）',
          ecologyNote: '穿越多條十線道高速公路後受困於都市公園孤島的傳奇山獅，促成全球最大野生動物跨路廊道計畫。'
        }
      ],
      mechanics: {
        habitatFragmentation: true,
        wildlifeCorridor: true,
        trafficWindow: true,
        lightNoiseDisturbance: true
      }
    }
  };

  function normalizeChapterId(chapterId) {
    if (chapterId && Object.prototype.hasOwnProperty.call(CHAPTERS, chapterId)) {
      return chapterId;
    }
    return DEFAULT_CHAPTER_ID;
  }

  function getChapter(chapterId) {
    return CHAPTERS[normalizeChapterId(chapterId)];
  }

  function listChapters() {
    return Object.keys(CHAPTERS)
      .map((k) => CHAPTERS[k])
      .sort((a, b) => a.order - b.order);
  }

  const exp = {
    DEFAULT_CHAPTER_ID,
    CHAPTERS,
    normalizeChapterId,
    getChapter,
    listChapters
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
