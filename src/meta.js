// 封神小将 · 存档、武器装备库、一键回收、神通商店与段位成长（纯逻辑，可单测）
import {
  HEROES,
  WEAPONS,
  WEAPON_MAP,
  RARITIES,
  RARITY_ORDER,
  DIVINE_ARTS,
  DIVINE_ART_MAP,
  RANKS,
  MAX_STAMINA,
  LEADERBOARD_BOTS,
} from './config.js';
import {
  createDefaultCommercialState,
  ensureDailyReset,
  grantWeaponToSave,
  trackQuestProgress,
} from './monetization.js';

export function getRankByStars(stars) {
  let rank = RANKS[0];
  for (const r of RANKS) {
    if (stars >= r.minStars) rank = r;
  }
  return rank;
}

export function getWeaponAtk(weaponId, level = 1) {
  const w = WEAPON_MAP[weaponId];
  if (!w) return 0;
  const lv = Math.max(1, level);
  return Math.round(w.atk * (1 + (lv - 1) * 0.25));
}

export function createDefaultSave() {
  // 初始赠送基础武器、若干碎片与初始神通，开局即有良好可玩性
  const weapons = {
    duanren: { count: 2, level: 1, frags: 1 },
    mugun: { count: 2, level: 1, frags: 1 },
    tietaigong: { count: 2, level: 1, frags: 0 },
    qingtongdao: { count: 2, level: 1, frags: 2 },
    jinggangqiang: { count: 1, level: 1, frags: 1 },
    zhanmadao: { count: 1, level: 1, frags: 1 },
    liuyegong: { count: 1, level: 1, frags: 0 },
    lihuaqiang: { count: 1, level: 1, frags: 1 },
    chuanyungong: { count: 1, level: 1, frags: 2 },
    fantianyin: { count: 1, level: 1, frags: 1 },
    huojianqiang: { count: 1, level: 1, frags: 2 },
    sanjianliangrendao: { count: 1, level: 1, frags: 1 },
    dashenbian: { count: 1, level: 1, frags: 1 },
  };

  // 默认给12位封神武将装配初始武器（哪吒持火尖枪、杨戬持三尖两刃刀、姜子牙持打神鞭）
  const heroLoadout = {};
  const starterPool = [
    'huojianqiang',
    'sanjianliangrendao',
    'jinggangqiang',
    'mugun',
    'lihuaqiang',
    'chuanyungong',
    'liuyegong',
    'zhanmadao',
    'qingtongdao',
    'dashenbian',
    'fantianyin',
    'duanren',
  ];
  HEROES.forEach((h, idx) => {
    heroLoadout[h.id] = starterPool[idx] || 'duanren';
  });

  return {
    version: 2,
    playerName: '西岐封神使',
    coins: 120,
    stamina: MAX_STAMINA,
    stars: 3,
    wins: 3,
    losses: 1,
    muted: false,
    weapons,
    heroLoadout,
    ownedArts: ['qianghua', 'tianhuofencheng', 'huichunlingjiu'],
    equippedActive: ['tianhuofencheng', 'qianghua'],
    equippedPassive: ['huichunlingjiu'],
    gameMode: 'campaign',
    campaignChapter: 0,
    clearedChapters: [],
    autoUlt: false,
    ...createDefaultCommercialState(),
  };
}

export function normalizeSave(raw) {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object' || raw.version !== 2) return base;
  const commBase = createDefaultCommercialState();
  const out = {
    ...base,
    playerName: typeof raw.playerName === 'string' && raw.playerName ? raw.playerName : base.playerName,
    coins: Number.isFinite(raw.coins) ? Math.max(0, Math.floor(raw.coins)) : base.coins,
    jade: Number.isFinite(raw.jade) ? Math.max(0, Math.floor(raw.jade)) : commBase.jade,
    stamina: Number.isFinite(raw.stamina)
      ? Math.max(0, Math.min(MAX_STAMINA, Math.floor(raw.stamina)))
      : base.stamina,
    stars: Number.isFinite(raw.stars) ? Math.max(0, Math.floor(raw.stars)) : base.stars,
    wins: Number.isFinite(raw.wins) ? Math.max(0, Math.floor(raw.wins)) : base.wins,
    losses: Number.isFinite(raw.losses) ? Math.max(0, Math.floor(raw.losses)) : base.losses,
    muted: Boolean(raw.muted),
    bgmEnabled: raw.bgmEnabled === undefined ? true : Boolean(raw.bgmEnabled),
    guideDone: Boolean(raw.guideDone),
    showcaseHeroId: typeof raw.showcaseHeroId === 'string' && raw.showcaseHeroId ? raw.showcaseHeroId : 'nezha',
    vipUntil: Number.isFinite(raw.vipUntil) ? Math.max(0, Math.floor(raw.vipUntil)) : 0,
    vipDailyDay: typeof raw.vipDailyDay === 'string' ? raw.vipDailyDay : '',
    firstCharged: Boolean(raw.firstCharged),
    goldFrame: Boolean(raw.goldFrame),
    battlePassUnlocked: Boolean(raw.battlePassUnlocked),
    battlePassXp: Number.isFinite(raw.battlePassXp) ? Math.max(0, Math.floor(raw.battlePassXp)) : commBase.battlePassXp,
    battlePassClaimedFree: Array.isArray(raw.battlePassClaimedFree) ? [...raw.battlePassClaimedFree] : [],
    battlePassClaimedGold: Array.isArray(raw.battlePassClaimedGold) ? [...raw.battlePassClaimedGold] : [],
    purchasedSkus: Array.isArray(raw.purchasedSkus) ? [...raw.purchasedSkus] : [],
    gacha: raw.gacha && typeof raw.gacha === 'object' ? { ...commBase.gacha, ...raw.gacha } : commBase.gacha,
    signIn: raw.signIn && typeof raw.signIn === 'object' ? { ...commBase.signIn, ...raw.signIn } : commBase.signIn,
    idle: raw.idle && typeof raw.idle === 'object' && Number.isFinite(raw.idle.lastClaimAt)
      ? { lastClaimAt: raw.idle.lastClaimAt }
      : commBase.idle,
    quests: raw.quests && typeof raw.quests === 'object'
      ? {
          day: typeof raw.quests.day === 'string' ? raw.quests.day : commBase.quests.day,
          progress: raw.quests.progress && typeof raw.quests.progress === 'object' ? { ...raw.quests.progress } : {},
          claimed: Array.isArray(raw.quests.claimed) ? [...raw.quests.claimed] : [],
        }
      : commBase.quests,
    analytics: raw.analytics && typeof raw.analytics === 'object'
      ? { ...commBase.analytics, ...raw.analytics }
      : commBase.analytics,
    weapons: { ...base.weapons },
    heroLoadout: { ...base.heroLoadout },
    ownedArts: Array.isArray(raw.ownedArts)
      ? raw.ownedArts.filter((id) => Boolean(DIVINE_ART_MAP[id]))
      : base.ownedArts,
    equippedActive: Array.isArray(raw.equippedActive)
      ? raw.equippedActive.filter((id) => DIVINE_ART_MAP[id]?.type === 'active').slice(0, 5)
      : base.equippedActive,
    equippedPassive: Array.isArray(raw.equippedPassive)
      ? raw.equippedPassive.filter((id) => DIVINE_ART_MAP[id]?.type === 'passive').slice(0, 5)
      : base.equippedPassive,
    gameMode: raw.gameMode === 'arena' ? 'arena' : 'campaign',
    campaignChapter: Number.isFinite(raw.campaignChapter) ? Math.max(0, Math.min(4, Math.floor(raw.campaignChapter))) : 0,
    clearedChapters: Array.isArray(raw.clearedChapters) ? [...new Set(raw.clearedChapters)] : [],
    autoUlt: Boolean(raw.autoUlt),
  };
  ensureDailyReset(out);
  if (raw.weapons && typeof raw.weapons === 'object') {
    const cleanW = {};
    for (const [id, rec] of Object.entries(raw.weapons)) {
      if (!WEAPON_MAP[id] || !rec) continue;
      cleanW[id] = {
        count: Math.max(0, Math.floor(rec.count || 0)),
        level: Math.max(1, Math.floor(rec.level || 1)),
        frags: Math.max(0, Math.floor(rec.frags || 0)),
      };
    }
    if (Object.keys(cleanW).length > 0) out.weapons = cleanW;
  }
  if (raw.heroLoadout && typeof raw.heroLoadout === 'object') {
    for (const h of HEROES) {
      const wid = raw.heroLoadout[h.id];
      if (wid && WEAPON_MAP[wid] && out.weapons[wid] && out.weapons[wid].count > 0) {
        out.heroLoadout[h.id] = wid;
      }
    }
  }
  return out;
}

export function getWinRate(save) {
  const total = (save.wins || 0) + (save.losses || 0);
  if (total <= 0) return 50;
  return Math.round((save.wins / total) * 100);
}

// 抽取单件随机武器（按品质权重）
export function rollWeaponDrop(rng = Math.random, winBonus = false) {
  const weights = RARITY_ORDER.map((r) => {
    const base = RARITIES[r].weight;
    if (winBonus && (r === 'epic' || r === 'legendary')) return base * 1.9;
    if (winBonus && r === 'excellent') return base * 1.3;
    return base;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let pick = rng() * total;
  let rarity = 'common';
  for (let i = 0; i < RARITY_ORDER.length; i++) {
    pick -= weights[i];
    if (pick <= 0) {
      rarity = RARITY_ORDER[i];
      break;
    }
  }
  const pool = WEAPONS.filter((w) => w.rarity === rarity);
  return pool[Math.floor(rng() * pool.length)] || WEAPONS[0];
}

// 计算战后奖励（金币、星数变化、3~5件武器掉落，优先保留战局内实时拾取的战利品）
export function computeBattleRewards(won, save, rng = Math.random, collectedLoot = []) {
  const prevStars = save.stars || 0;
  const starDelta = won ? 1 : prevStars > 0 ? -1 : 0;
  const nextStars = Math.max(0, prevStars + starDelta);
  const prevRank = getRankByStars(prevStars);
  const nextRank = getRankByStars(nextStars);
  const promoted = nextRank.minStars > prevRank.minStars;
  const baseCoins = won ? 20 + Math.floor(rng() * 11) : 10 + Math.floor(rng() * 6);
  const dropCount = won ? 4 + (rng() < 0.45 ? 1 : 0) : 3;
  const drops = Array.isArray(collectedLoot) ? collectedLoot.filter((id) => Boolean(WEAPON_MAP[id])).slice(0, dropCount) : [];
  while (drops.length < dropCount) {
    drops.push(rollWeaponDrop(rng, won).id);
  }
  return {
    won,
    starDelta,
    prevStars,
    nextStars,
    prevRank,
    nextRank,
    promoted,
    coins: baseCoins,
    drops,
  };
}

// 将战后奖励写入存档（doubleCoins 支持 boolean 或倍率数值如 3，高倍领取额外赠仙玉与传说碎片）
export function applyBattleRewards(save, rewards, doubleCoins = false) {
  const mult = typeof doubleCoins === 'number' ? Math.max(1, doubleCoins) : doubleCoins ? 2 : 1;
  const coinGain = rewards.coins * mult;
  const jadeGain = (rewards.jadeBonus || (rewards.won ? 18 : 8)) * (mult >= 3 ? 2 : 1);
  save.coins = (save.coins || 0) + coinGain;
  save.jade = (save.jade || 0) + jadeGain;
  save.stars = rewards.nextStars;
  if (rewards.won) save.wins = (save.wins || 0) + 1;
  else save.losses = (save.losses || 0) + 1;

  // 闯关首通推进章节并赠首通神兵
  if (rewards.won && rewards.chapter && rewards.chapter.id) {
    save.clearedChapters = Array.isArray(save.clearedChapters) ? save.clearedChapters : [];
    const isFirst = !save.clearedChapters.includes(rewards.chapter.id);
    if (isFirst) {
      save.clearedChapters.push(rewards.chapter.id);
      if (rewards.chapter.firstClearWeapon && WEAPON_MAP[rewards.chapter.firstClearWeapon]) {
        grantWeaponToSave(save, rewards.chapter.firstClearWeapon, 1, 2, 1);
      }
    }
    if ((save.campaignChapter || 0) <= rewards.chapter.index - 1 && rewards.chapter.index < 5) {
      save.campaignChapter = rewards.chapter.index;
    }
  }

  for (const wid of rewards.drops) {
    if (!WEAPON_MAP[wid]) continue;
    grantWeaponToSave(save, wid, 1, 1, 1);
  }
  if (mult >= 3) {
    // 激励视频三倍领取：额外赠送 1 枚传说神兵碎片
    const bonusPool = ['huojianqiang', 'sanjianliangrendao', 'dashenbian', 'fantianyin'];
    const bonusWid = bonusPool[(save.wins + save.losses) % bonusPool.length];
    grantWeaponToSave(save, bonusWid, 0, 1, 1);
  }

  trackQuestProgress(save, 'battle_play', 1);
  if (rewards.won) trackQuestProgress(save, 'battle_win', 1);
  save.analytics = save.analytics || createDefaultCommercialState().analytics;
  save.analytics.matchesPlayed = (save.analytics.matchesPlayed || 0) + 1;
  return coinGain;
}

// 升阶武器（消耗碎片，提升等级）
export function upgradeWeapon(save, weaponId) {
  const spec = WEAPON_MAP[weaponId];
  const rec = save.weapons[weaponId];
  if (!spec || !rec) return { ok: false, reason: '未拥有该武器' };
  const need = spec.fragNeed || RARITIES[spec.rarity].fragNeed;
  if (rec.frags < need) return { ok: false, reason: `碎片不足（${rec.frags}/${need}）` };
  rec.frags -= need;
  rec.level += 1;
  return { ok: true, level: rec.level, frags: rec.frags };
}

// 给封神武将装备武器
export function equipWeaponToHero(save, heroId, weaponId) {
  if (!WEAPON_MAP[weaponId]) return { ok: false, reason: '未知武器' };
  const rec = save.weapons[weaponId];
  if (!rec || rec.count <= 0) return { ok: false, reason: '尚未拥有该武器' };
  save.heroLoadout[heroId] = weaponId;
  return { ok: true };
}

// 统计某品质可一键回收的闲置数量与金币（已装备的武器至少保留 1 件，其余闲置与多出副本可回收）
export function previewRecycle(save, selectedRarities = ['common', 'rare', 'excellent']) {
  const equippedSet = new Set(Object.values(save.heroLoadout || {}));
  const counts = {};
  let totalCoins = 0;
  let totalItems = 0;
  for (const r of RARITY_ORDER) counts[r] = 0;

  for (const [wid, rec] of Object.entries(save.weapons || {})) {
    const spec = WEAPON_MAP[wid];
    if (!spec || !rec || rec.count <= 0) continue;
    const keepMin = equippedSet.has(wid) ? 1 : 0;
    const recyclable = Math.max(0, rec.count - keepMin);
    if (recyclable <= 0) continue;
    counts[spec.rarity] += recyclable;
    if (selectedRarities.includes(spec.rarity)) {
      totalItems += recyclable;
      totalCoins += recyclable * RARITIES[spec.rarity].recycleCoins;
    }
  }
  return { counts, totalItems, totalCoins };
}

// 执行一键回收，返还金币
export function recycleWeapons(save, selectedRarities = ['common', 'rare', 'excellent']) {
  const equippedSet = new Set(Object.values(save.heroLoadout || {}));
  let gainedCoins = 0;
  let removedCount = 0;
  for (const [wid, rec] of Object.entries(save.weapons || {})) {
    const spec = WEAPON_MAP[wid];
    if (!spec || !rec || rec.count <= 0) continue;
    if (!selectedRarities.includes(spec.rarity)) continue;
    const keepMin = equippedSet.has(wid) ? 1 : 0;
    const recyclable = Math.max(0, rec.count - keepMin);
    if (recyclable <= 0) continue;
    rec.count -= recyclable;
    rec.frags = Math.min(rec.frags, rec.count);
    removedCount += recyclable;
    gainedCoins += recyclable * RARITIES[spec.rarity].recycleCoins;
    if (rec.count <= 0 && !equippedSet.has(wid)) {
      delete save.weapons[wid];
    }
  }
  save.coins = (save.coins || 0) + gainedCoins;
  return { gainedCoins, removedCount };
}

// 刷新神通法术商店（3个商品，优先出现未拥有或高稀有度神通，含1个免费/特惠项）
export function rollShopOffers(save, rng = Math.random) {
  const pool = [...DIVINE_ARTS];
  // 简易洗牌
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // 尽量包含主动与被动混合
  const actives = pool.filter((a) => a.type === 'active');
  const passives = pool.filter((a) => a.type === 'passive');
  const picked = [];
  if (passives[0]) picked.push(passives[0]);
  if (actives[0]) picked.push(actives[0]);
  if (passives[1]) picked.push(passives[1]);
  while (picked.length < 3) {
    const next = pool.find((a) => !picked.includes(a));
    if (!next) break;
    picked.push(next);
  }
  return picked.slice(0, 3).map((art, idx) => ({
    artId: art.id,
    price: idx === 1 ? 0 : art.price, // 中间栏位提供免费领取（参考视频）
    purchased: false,
  }));
}

// 购买或免费领取神通法术并自动装配
export function buyShopOffer(save, offer) {
  if (!offer || offer.purchased) return { ok: false, reason: '已购买' };
  const art = DIVINE_ART_MAP[offer.artId];
  if (!art) return { ok: false, reason: '神通不存在' };
  if ((save.coins || 0) < offer.price) return { ok: false, reason: '金币不足' };
  save.coins -= offer.price;
  offer.purchased = true;
  if (!save.ownedArts.includes(art.id)) {
    save.ownedArts.push(art.id);
  }
  const slotList = art.type === 'active' ? save.equippedActive : save.equippedPassive;
  if (!slotList.includes(art.id) && slotList.length < 5) {
    slotList.push(art.id);
  }
  return { ok: true, art };
}

// 切换神通装配状态
export function toggleEquipArt(save, artId) {
  const art = DIVINE_ART_MAP[artId];
  if (!art || !save.ownedArts.includes(artId)) return { ok: false };
  const list = art.type === 'active' ? save.equippedActive : save.equippedPassive;
  const idx = list.indexOf(artId);
  if (idx >= 0) {
    list.splice(idx, 1);
    return { ok: true, equipped: false };
  }
  if (list.length >= 5) return { ok: false, reason: '该栏位已满（最多5个）' };
  list.push(artId);
  return { ok: true, equipped: true };
}

// 生成包含玩家的排行榜
export function buildLeaderboard(save) {
  const entries = LEADERBOARD_BOTS.map((b) => ({
    ...b,
    rank: getRankByStars(b.stars),
    isPlayer: false,
  }));
  entries.push({
    name: save.playerName || '西岐封神使',
    stars: save.stars || 0,
    winRate: getWinRate(save),
    heroId: 'nezha',
    rank: getRankByStars(save.stars || 0),
    isPlayer: true,
  });
  entries.sort((a, b) => b.stars - a.stars || b.winRate - a.winRate);
  return entries.map((e, i) => ({ ...e, position: i + 1 }));
}

// 装备库排序（按品质从低到高或高到低分页，参考视频第1页普通/稀有、第2页卓越/史诗/传说、第3页传说神兵）
export function getSortedOwnedWeapons(save) {
  const orderMap = Object.fromEntries(RARITY_ORDER.map((r, i) => [r, i]));
  const list = [];
  for (const [wid, rec] of Object.entries(save.weapons || {})) {
    const spec = WEAPON_MAP[wid];
    if (!spec || !rec || rec.count <= 0) continue;
    list.push({ ...spec, ...rec });
  }
  list.sort(
    (a, b) =>
      orderMap[a.rarity] - orderMap[b.rarity] ||
      b.level - a.level ||
      a.id.localeCompare(b.id)
  );
  return list;
}
