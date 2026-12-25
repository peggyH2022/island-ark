/* Traits, Inner Thoughts, Reactions & Farewell Bubbles */
(function (root) {
  const TRAITS = {
    brave: {
      id: 'brave', name: '勇猛', icon: '🔥', bg: '#fdf0ec', fg: '#9c4c39', bd: '#f0d2c9',
      scareDelta: -2, calmBonus: 0,
      tail: ['哼，我才不會退縮！', '一點小風浪不算什麼。', '我會守住這片草坡的！']
    },
    gentle: {
      id: 'gentle', name: '溫馴', icon: '🌿', bg: '#eef6ef', fg: '#486f50', bd: '#cfe3d2',
      scareDelta: 0, calmBonus: 0.35,
      tail: ['慢慢來也沒關係呀～', '今天也是溫柔的一天呢。', '能安靜待在這裡真好。']
    },
    shy: {
      id: 'shy', name: '膽小', icon: '🫧', bg: '#eef3f9', fg: '#49637d', bd: '#d1dfee',
      scareDelta: 2, calmBonus: 0,
      tail: ['還是小心一點比較安心…', '呼…還好沒有發生什麼事。', '有你在旁邊陪我真好。']
    },
    curious: {
      id: 'curious', name: '好奇', icon: '✨', bg: '#f7f2fa', fg: '#6b4e7d', bd: '#e4d8ee',
      scareDelta: 0, calmBonus: 0.1,
      tail: ['不知道另一邊還有什麼？', '總覺得風裡藏著小秘密！', '真想再去偷看遠方一眼！']
    }
  };
  const TRAIT_KEYS = Object.keys(TRAITS);

  const COMMON_LINES = {
    large: {
      low: [
        { icon: '🍃', text: '今天心裡毛毛的，連啃草都要一邊左右張望。' },
        { icon: '🌬️', text: '這座島好像比想像中緊張…希望風趕快安靜下來。' }
      ],
      mid: [
        { icon: '🌿', text: '吹著海風慢慢散步，感覺身體好像悄悄輕了一點。' },
        { icon: '☁️', text: '草坡的陽光剛剛好，不急不躁，就這樣過完一天吧。' }
      ],
      high: [
        { icon: '☀️', text: '變迷你好像也不壞耶，整片草地都變成我的軟墊了！' },
        { icon: '🌸', text: '今天超級安心，連影子看起來都懶洋洋的。' }
      ]
    },
    small: {
      low: [
        { icon: '💦', text: '心臟跳得好快…先貼緊地面屏住呼吸，別被發現。' },
        { icon: '🌾', text: '草葉每動一下都讓我抖一下，今天一定要特別小心。' }
      ],
      mid: [
        { icon: '🍀', text: '今天也平安地出來覓食了，記下一個安靜的小日子。' },
        { icon: '🌬️', text: '風裡有淡淡的青草味，比昨天更習慣這座孤島囉。' }
      ],
      high: [
        { icon: '✨', text: '感覺身體越來越有力量了，這座花叢現在好矮呀！' },
        { icon: '☀️', text: '陽光暖呼呼的，今天一點都不怕風吹草動了～' }
      ]
    },
    pred: {
      low: [
        { icon: '🥺', text: '肚肚好餓好空…腳步變得好沉重，不知道還撐不撐得下去…' },
        { icon: '🌫️', text: '連聞風聲的力氣都快沒了，島上安靜得讓人有點發慌…' },
        { icon: '🍃', text: '眼前有點花花的，再找不到獵物真的要撐不住了…' }
      ],
      mid: [
        { icon: '🌬️', text: '順著海風巡了一圈孤島邊界，記住今天每道光影和足跡。' },
        { icon: '☁️', text: '這裡的資源不多也不少，懂得節制反而能走得更久。' }
      ],
      high: [
        { icon: '🌅', text: '今天體力滿滿！不用急著追逐，也能安穩守望整座孤島。' },
        { icon: '✨', text: '海風吹過時覺得好踏實，原來孤獨也可以這麼平靜。' }
      ]
    }
  };

  const HABIT_LINES = {
    elephant: {
      low: '我把長鼻子緊緊捲起來，大耳朵豎高聽著每一道風聲。',
      mid: '用長鼻子捲起一朵小花聞一聞，嗯，甜甜的。',
      high: '甩甩大耳朵扇風乘涼，水窪邊的水花濺到腳腳了！'
    },
    deer: {
      low: '前蹄緊緊繃住草地，隨時準備拉開距離保持警覺。',
      mid: '輕輕嚼著嫩芽，耳尖跟著海風轉了個方向。',
      high: '踩過軟軟的草地，開心到用前蹄輕輕踏了一下地面。'
    },
    hippo: {
      low: '守在水窪邊不敢走遠，小眼睛盯著草坡另一頭的動靜。',
      mid: '把下巴靠在水窪旁邊放空，忍不住打了個大呵欠。',
      high: '耳朵抖掉兩顆水珠，今天的天氣好適合曬肚皮發呆～'
    },
    buffalo: {
      low: '頭壓得低低的、四蹄站穩，今天要特別留心周圍的風向。',
      mid: '慢吞吞地反芻發呆，頭頂不小心沾了一根小草屑。',
      high: '穩穩踏著四隻蹄子繞了一圈，涼涼的海風吹起來超舒服。'
    },
    rabbit: {
      low: '長耳朵貼平在背上不敢動，聽到細微聲響就趕快縮低。',
      mid: '輕輕踏了一下後腳，確認周圍很安靜才敢出來啃草。',
      high: '抱著一朵蒲公英啃了幾口，腮幫子鼓鼓的超滿足！'
    },
    mouse: {
      low: '小鬍鬚一直抖，趕快把剛找到的種子先藏進草洞裡。',
      mid: '兩邊臉頰偷偷塞滿了小種子，走起路來圓滾滾。',
      high: '在石頭縫裡找到一顆亮晶晶的小莓果，開心地抱緊緊！'
    },
    tortoise: {
      low: '把頭縮得只露出一雙眼睛，今天決定先當一顆安靜的石頭。',
      mid: '慢吞吞地把龜殼轉向太陽那邊，暖得快要融化了。',
      high: '伸長脖子聞了聞路邊的小花，走了三步決定再曬一下太陽。'
    },
    fox: {
      low: '肚肚餓到咕嚕叫了…尾巴垂下來捲不動，海崖的風好冷好累…',
      mid: '慢慢巡視草坡，記住哪裡有風聲與足跡。',
      high: '螢火蟲出來囉～夕陽把海面染成橘粉色，今天能量很充足！'
    },
    wolf: {
      low: '好幾天沒聞到獵物了…腿軟得站不太起來，只能趴在地上喘口氣…',
      mid: '月光灑在松林裡，我聽著遠處海浪的節奏穩穩前行。',
      high: '松霧散開了，體力感覺很踏實！今天也能守住這片荒原。'
    },
    eagle: {
      low: '翅膀好重飛不動了…肚子餓到快沒力氣，只好收起羽毛縮在原地…',
      mid: '抓準上升氣流滑翔，可以省下好多力氣呢。',
      high: '金色的晨光穿透雲海！順著海風滑翔真的超級暢快～'
    },
    lizard: {
      low: '緊貼著石頭縫的陰影，安靜等天空的影子完全消失。',
      mid: '偶爾吐一下小舌頭試探空氣，感覺今天的風很溫柔。',
      high: '趴在曬得暖呼呼的石頭上，連尾巴尖都放鬆地伸直了！'
    }
  };

  function ensureTraitFor(state, rng = Math.random) {
    if (!state) return TRAITS.gentle;
    if (!state.trait || !TRAITS[state.trait]) {
      state.trait = TRAIT_KEYS[Math.floor(rng() * TRAIT_KEYS.length)];
    }
    return TRAITS[state.trait];
  }

  function canHideInBush(sp, size) {
    if (!sp) return true;
    return sp.role === 'small' || size <= 0.85;
  }

  function getBeFarewellBubble(sp, endKey) {
    if (endKey === 'silent_island') {
      return { icon: '🌑', text: '連蟲鳴與鳥叫都停了下來。海風吹過空蕩蕩的草坡，只剩浪聲一遍遍拍打岸邊，沒有任何生命的回音。' };
    }
    if (endKey === 'be_large' || (sp && sp.role === 'large')) {
      return { icon: '🌾', text: `草坡上的腳印慢慢被海風撫平了。${sp.name}走得太遠，只留下幾縷溫熱的呼吸，靜靜融進這片枯黃的矮草裡。` };
    }
    if (endKey === 'be_small' || (sp && sp.role === 'small')) {
      return { icon: '🐾', text: '花叢後面再也沒有窸窣聲響了。小小的一串足跡延伸到礁石邊，被漲潮的海浪輕輕帶走，孤島安靜了下來。' };
    }
    return { icon: '🪶', text: `風裡再也沒有${sp.name}低沉的腳步聲。高處的草坡空盪盪的，這座孤島太小，終究留不住最後的守護者。` };
  }

  function getPredReaction(sp, size, predName, mode = 'bubble') {
    const pn = predName || '掠食者';
    if (sp.role === 'large' && size > 0.85) {
      const bigMap = {
        elephant: {
          bubble: `聞到「${pn}」的氣味！我甩甩大耳朵、低頭噴氣警戒，牠暫時不敢靠近。`,
          first: `等等！遠處竟然有「${pn}」…幸好我個頭還大，壓低耳朵瞪回去保持距離！`,
          again: `風裡又有「${pn}」的味道，我穩穩站在草坡上噴氣示警，讓牠別靠過來。`,
          lock: `「${pn}」在附近徘徊，先保持警戒拉開距離`
        },
        hippo: {
          bubble: `聞到「${pn}」的氣味！我退到水窪邊壓低身體，安靜盯著對方的動靜。`,
          first: `咦！遠處出現了「${pn}」…我往水窪邊退了兩步、大口哼氣威嚇牠！`,
          again: `「${pn}」又在附近繞圈了，我守在水窪旁冷靜盯著牠。`,
          lock: `「${pn}」在附近徘徊，先在水窪邊警戒`
        },
        buffalo: {
          bubble: `聞到「${pn}」的氣味！我壓低雙角、穩穩踏住草地拉開距離。`,
          first: `等等！草坡那頭竟然有「${pn}」…我把頭壓低、原地站穩不敢大意！`,
          again: `風裡又有「${pn}」的氣味，我沉穩地低頭戒備，牠沒敢再往前。`,
          lock: `「${pn}」在附近徘徊，先站穩拉開距離`
        },
        deer: {
          bubble: `耳朵馬上豎起來！聞到「${pn}」的味道，前蹄輕敲草地拉開安全距離。`,
          first: `咦！遠處好像有「${pn}」…我緊張地退後幾步、警覺地盯著風的方向！`,
          again: `又聞到「${pn}」的氣味了，我放輕腳步慢慢拉開距離。`,
          lock: `「${pn}」在附近徘徊，先保持安全距離`
        }
      };
      const row = bigMap[sp.id] || bigMap.deer;
      return { text: row[mode] || row.bubble, lock: row.lock, icon: '👀', hides: false };
    }
    if (sp.role === 'large' && size <= 0.85) {
      const texts = {
        bubble: `咦…原來我現在已經小到可以藏在花叢後面了！先縮進花叢避開「${pn}」。`,
        first: `草叢後面竟然有「${pn}」…而且我變小之後，竟然剛剛好能躲進花叢裡耶！`,
        again: `聞到「${pn}」的味道，熟練地縮進這叢比我高的花叢後面屏住呼吸。`,
        lock: `迷你身體剛好能躲進花叢，先避開「${pn}」`
      };
      return { text: texts[mode] || texts.bubble, lock: texts.lock, icon: '🌼', hides: true };
    }
    const smallMap = {
      rabbit: {
        bubble: `耳朵緊貼背上，輕輕鑽進花叢深處屏住呼吸，別讓「${pn}」發現！`,
        first: `等等！遠處竟然有「${pn}」…兔耳朵馬上壓平，嗖地躲進花叢裡！`,
        again: `風裡又有「${pn}」的味道，我輕手輕腳鑽進花叢深處。`,
        lock: `「${pn}」在附近徘徊，壓低耳朵躲在花叢裡`
      },
      mouse: {
        bubble: `圓耳朵抖了一下，嗖地溜進花叢底下的小草洞裝安靜！`,
        first: `哇啊！那邊竟然有「${pn}」…我立刻鑽進花叢底下的陰影裡不敢動！`,
        again: `又聞到「${pn}」的味道了，趕快縮進熟悉的小草洞屏住氣。`,
        lock: `「${pn}」在附近徘徊，先縮在草洞裡安靜躲好`
      },
      tortoise: {
        bubble: `把頭跟四隻小短腳縮進硬殼裡，在原地假裝成一顆大石頭！`,
        first: `嚇一跳！草坡那邊出現了「${pn}」…我立刻縮進龜殼裝成一顆小石頭！`,
        again: `風裡又有「${pn}」的氣味，慢吞吞把頭縮進殼裡等牠走遠。`,
        lock: `「${pn}」在附近徘徊，正縮進硬殼裡裝石頭`
      },
      lizard: {
        bubble: `壓低身體緊貼溫熱石面，悄悄滑進花叢陰影的岩縫裡！`,
        first: `嘶…草坡上竟然有「${pn}」！我立刻貼低身體、溜進花叢旁的岩縫裡！`,
        again: `又發現「${pn}」的蹤影了，我緊貼石縫靜靜等著影子過去。`,
        lock: `「${pn}」在附近徘徊，先貼緊岩縫安靜躲好`
      }
    };
    const row = smallMap[sp.id] || smallMap.rabbit;
    return { text: row[mode] || row.bubble, lock: row.lock, icon: '💦', hides: true };
  }

  function pickBand(food) {
    if (food < 30) return 'low';
    if (food <= 70) return 'mid';
    return 'high';
  }

  function decorateWithTrait(text, tr, rng = Math.random) {
    if (!tr || rng() > 0.55) return text;
    const suffix = tr.tail[Math.floor(rng() * tr.tail.length)];
    return `${text} ${suffix}`;
  }

  function pickInnerThoughtFor(state, sp, prevSize, progressed, rng = Math.random) {
    if (state.encounter && state.encounter.type === 'kin') {
      return { icon: '💞', text: `好驚喜！原來島上真的有跟我一樣的「${state.encounter.name}」夥伴在附近生活耶！` };
    }
    if (state.encounter && state.encounter.type === 'other') {
      if (sp.role === 'pred') {
        const pName = state.encounter.name;
        const hungry = state.food < 58;
        const huntMap = {
          fox: hungry
            ? `耳朵瞬間豎直！聞到「${pName}」的味道了，壓低蓬鬆尾巴貼地偷溜過去——這次一定要追上！`
            : `發現「${pName}」的足跡囉！歪頭盯著牠動靜，保持精神準備隨時出擊！`,
          wolf: hungry
            ? `雙眼瞬間鎖定「${pName}」！壓低肩膀放輕腳步，呼吸屏住——等了好久，絕不能讓牠跑掉！`
            : `風向對了！前方是「${pName}」，沉穩地壓低身子盯緊草坡的一舉一動！`,
          eagle: hungry
            ? `抓到了！草坡上出現「${pName}」！銳利雙眼死死鎖定，收翅借風準備俯衝！`
            : `從高空一眼就瞥見「${pName}」囉！順著氣流慢慢盤旋壓近，氣勢滿分！`
        };
        return { icon: hungry ? '🔥' : '👁️', text: huntMap[sp.id] || `鎖定「${pName}」！身體壓低準備行動！` };
      }
      return { icon: '👀', text: `遠方那隻是「${state.encounter.name}」嗎？牠好像也在悄悄適應這座孤島…` };
    }
    if (state.mood === 'nervous') {
      const rx = getPredReaction(sp, state.size, state.scarePred || '掠食者', 'bubble');
      return { icon: rx.icon, text: rx.text };
    }
    if (state.mood === 'sleep') {
      if (sp.role === 'pred') {
        return { icon: '💤', text: `把身體蜷起來安靜休息，趁現在好好補充體力、降低耗能 zZ` };
      }
      return { icon: '💤', text: `縮小成迷你${sp.name}以後，竟然可以直接在草地上省電打盹…陽光不大也能睡得超香 zZ` };
    }
    const tr = ensureTraitFor(state, rng);
    const band = pickBand(state.food);
    if (HABIT_LINES[sp.id] && HABIT_LINES[sp.id][band] && rng() < 0.55) {
      const hIcon = band === 'low' ? '🍃' : band === 'high' ? '☀️' : '🌿';
      return { icon: hIcon, text: decorateWithTrait(HABIT_LINES[sp.id][band], tr, rng) };
    }
    const cRole = COMMON_LINES[sp.role] || COMMON_LINES.small;
    const cList = cRole[band] || cRole.mid;
    const picked = cList[Math.floor(rng() * cList.length)];
    if (picked) {
      return { icon: picked.icon, text: decorateWithTrait(picked.text, tr, rng) };
    }
    if (sp.role === 'large') {
      if (state.size <= 0.85 && prevSize > 0.85) {
        return { icon: '✨', text: `咦…我的腿好像變短了一圈，可是好奇怪，肚子竟然沒以前那麼容易餓了！` };
      }
      if (progressed >= 0.45 && state.size < 0.95) {
        return { icon: '🍃', text: `吹著海風慢慢啃草，感覺身體越來越輕盈…原來變小也蠻可愛的嘛。` };
      }
    } else {
      if (state.size >= 1.25 && prevSize < 1.25) {
        return { icon: '👑', text: `天啊！照水窪嚇一跳！我怎麼突然變這麼大隻，頭上好像還冒出一頂小皇冠？！` };
      }
      if (progressed >= 0.4 && state.size > 1.08) {
        return { icon: '🌼', text: `這顆花叢昨天不是還比我高嗎？怎麼今天好像矮了一截…是我又澎了一圈嗎？` };
      }
    }
    const pool = sp.role === 'large'
      ? [
          '這裡的草地軟綿綿的，今天也想安靜曬一下太陽。',
          '孤島的空間就這麼大，節省一點力氣就可以住很久很久吧。',
          '遠方海浪聲沙沙的，好像在幫我蓋被子一樣。'
        ]
      : [
          '四週安安靜靜的，沒有奇怪的影子飛過，太安心了～',
          '偷偷多吃兩口嫩葉，感覺尾巴都圓滾滾的了！',
          '風裡有鹽味跟花香，真想看看對岸的世界長什麼樣子。'
        ];
    return { icon: '💭', text: pool[Math.floor(rng() * pool.length)] };
  }

  const exp = {
    TRAITS,
    TRAIT_KEYS,
    COMMON_LINES,
    HABIT_LINES,
    ensureTraitFor,
    canHideInBush,
    getBeFarewellBubble,
    getPredReaction,
    pickBand,
    decorateWithTrait,
    pickInnerThoughtFor
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = exp;
  if (root) {
    root.IslandDiary = root.IslandDiary || {};
    Object.assign(root.IslandDiary, exp);
  }
})(typeof window !== 'undefined' ? window : globalThis);
