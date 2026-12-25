/* Species Definitions & Real Ecology Metadata */
(function (root) {
  const REAL_META = {
    fox: { kind: 'pred_he', badge: '🏆 孤島霸主：奇蹟存活', title: '孤島守望狐｜晚霞海崖', desc: '在有限的獵物與漫長海風裡，這隻島狐學會控制活動與節約能量，意外寫下孤島掠食者的存活奇蹟。' },
    wolf: { kind: 'pred_he', badge: '🏆 孤島霸主：奇蹟存活', title: '荒原銀灰狼｜月光松霧', desc: '孤島上的孤狼沒有同伴可以圍獵，卻靠著沉穩與耐心守住了這片松林霧坡，成為傳說中的月光守望者。' },
    eagle: { kind: 'pred_he', badge: '🏆 孤島霸主：奇蹟存活', title: '雲海孤島雕｜晨金翱翔', desc: '順著海島上升氣流滑翔，將能量消耗降到最低。這隻島雕成功跨越了 1/10 法則的考驗，成為天空的主人。' },
    be_large: { kind: 'be', badge: '🍃 生態手記：適應退場', title: '靜默草坡與遠去的蹄印', desc: '大型草食動物需要龐大的能量。在真實的荒年與島嶼隔絕壓力下，未能及時縮小的族群靜靜離開了草坡，留下溫柔的蹄印。' },
    be_small: { kind: 'be', badge: '🍃 生態手記：適應退場', title: '空了的樹根小洞與蒲公英', desc: '當糧食短缺與天敵巡邏同時發生，小型生物有時難以撐過嚴苛的季節。樹洞旁留下的幾枚漿果與爪印，記住了牠來過的痕跡。' },
    be_pred: { kind: 'be', badge: '🍃 生態手記：1/10 法則退場', title: '退潮爪印與浮木落羽', desc: '生態系中每一階層只保留約 1/10 的能量。孤島面積有限，高階掠食者往往最先因獵物不足而優雅退場，把海邊留給風與浪。' },
    silent_island: { kind: 'silent', badge: '🌑 隱藏結局：島嶼全滅', title: '靜默之島', desc: '當乾旱、飢荒與掠食壓力連鎖發生，食物鏈徹底中斷，整座孤島暫時歸於沉寂。但海流終會帶來新的種子，下一次黎明仍在等待。' }
  };

  const SPECIES = [
    { id: 'elephant', role: 'large', name: '古象', finalName: '西西里侏儒象', cgTitle: '陽光苔丘上的迷你午睡', real: '西西里矮象（Palaeoloxodon falconeri）演化後肩高不到 1 公尺，完美適應孤島有限資源。', startMsg: '哇…這座草地好安靜，身體好像有點大隻耶，不知道草夠不夠吃？' },
    { id: 'deer',     role: 'large', name: '紅鹿', finalName: '澤西島迷你鹿', cgTitle: '林間海風的星光小鹿', real: '更新世冰期隔絕的澤西島紅鹿，短短數千年內體型就大幅縮小。', startMsg: '海風吹過來涼涼的，腳步好像可以放輕一點，好好看看這座島。' },
    { id: 'hippo',    role: 'large', name: '河馬', finalName: '賽普勒斯矮河馬', cgTitle: '粉紅蓮池畔的溫柔小睡', real: '賽普勒斯矮河馬為了適應少水的島嶼，演化成只有現代河馬約五分之一大的迷你體型。', startMsg: '這裡的水窪淺淺的但好舒服～縮起來泡水剛剛好。' },
    { id: 'buffalo',  role: 'large', name: '水牛', finalName: '塔瑪勞迷你水牛', cgTitle: '金色夕陽下的溫馴角牛', real: '菲律賓民都洛島的塔瑪勞水牛（Bubalus mindorensis），是島嶼侏儒化的真實活化石。', startMsg: '呼呼，這裡的夕陽好軟，我好像不需要長那麼高大也能穩穩生活。' },
    { id: 'rabbit',   role: 'small', name: '島兔', finalName: '梅諾卡島兔王', cgTitle: '花海懸崖上的毛茸兔王', real: '絕種的梅諾卡島兔王（Nuralagus rex）在無天敵的島上長到約 12 公斤，是現代家兔的好幾倍大。', startMsg: '咦…四週都沒看到狐狸或老鷹耶！那我可以慢慢吃草、安心打哈欠囉？' },
    { id: 'mouse',    role: 'small', name: '岩鼠', finalName: '加那利巨型岩鼠', cgTitle: '金色麥穗的孤島鼠王', real: '加那利群島的巨型岩鼠（Canariomys）沒有大型掠食者，體型比一般田鼠大上許多。', startMsg: '嗅嗅～草籽好香！沒有奇怪的腳步聲，今天也能放心大口吃。' },
    { id: 'tortoise', role: 'small', name: '象龜', finalName: '彩虹海岸巨象龜', cgTitle: '開滿小花的彩虹象龜王', real: '加拉巴哥與亞達伯拉象龜在孤島無天敵環境下，長成能活超過百歲的溫柔巨獸。', startMsg: '慢慢走、慢慢曬太陽…聽說在這裡不用趕時間呢。' },
    { id: 'lizard',   role: 'small', name: '石龍子', finalName: '孤島巨型石龍子', cgTitle: '落日海岬上的輝煌龍子王', real: '維德角巨型石龍子與多種島嶼蜥蜴，在缺乏天敵的孤島上演化出驚人的大體型。', startMsg: '哇～這塊石頭曬起來超暖！沒有大鳥盯著我看，尾巴可以安心伸直囉。' }
  ];

  const PRED_SPECIES = [
    { id: 'fox',   role: 'pred', name: '島狐', finalName: '孤島守望狐', cgTitle: '晚霞海崖的孤狐守望者', real: '真實的加州海峽群島島狐是極罕見的孤島小型犬科動物，成功適應狹小棲地與有限獵物。', startMsg: '海風裡有草籽跟小腳步的味道…這座島不大，得聰明一點保存體力才行。' },
    { id: 'wolf',  role: 'pred', name: '孤狼', finalName: '荒原銀灰狼', cgTitle: '月光松霧的荒原孤狼', real: '孤島狼群常因 1/10 能量法則與近親壓力而極為脆弱，能獨自撐過荒年的個體十分稀少。', startMsg: '好安靜的松林…只有我一個人的腳步聲。得好好聽風聲、記住每個季節的變化。' },
    { id: 'eagle', role: 'pred', name: '島雕', finalName: '雲海孤島雕', cgTitle: '晨金雲海的孤島翔雕', real: '孤島猛禽通常會利用海風滑翔減少耗能，但獵物總量依然決定了牠們能否長期留駐。', startMsg: '從雲海上面看下去，整座孤島好小好可愛～先順著氣流慢慢盤旋看看吧。' }
  ];

  const PRED_LIST = [
    { id: 'fox', name: '島狐' },
    { id: 'wolf', name: '孤狼' },
    { id: 'eagle', name: '島雕' }
  ];
  const PRED_NAMES = PRED_LIST.map((p) => p.name);

  function pairKey(a, b) {
    return [a, b].sort().join('_');
  }

  function allSpeciesList() {
    return SPECIES.concat(PRED_SPECIES);
  }

  function specOf(id) {
    return allSpeciesList().find((x) => x.id === id) || SPECIES[0];
  }

  const exp = {
    REAL_META,
    SPECIES,
    PRED_SPECIES,
    PRED_LIST,
    PRED_NAMES,
    pairKey,
    allSpeciesList,
    specOf
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
