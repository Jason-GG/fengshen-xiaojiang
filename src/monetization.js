// 封神小将 · 商业化变现引擎（微信流量主 IAA + 米大师 IAP + 封神宝匣抽卡 + 七日签到 + 战令任务 + 聚宝盆挂机）
import { WEAPONS, WEAPON_MAP, LEGENDARY_WEAPONS, RARITIES, HEROES } from './config.js';

// =========================================================================
// 1. 变现配置中心（上线前填入微信公众平台「流量主」广告位 ID 与「米大师」offerId 即可直接产生真实收益）
// =========================================================================
export const MONETIZATION_CONFIG = {
  // 微信小游戏流量主广告位 ID（留空时自动启用内置 3 秒模拟广告预览，便于 H5 / 开发阶段全链路测试）
  wechatAdUnits: {
    rewardedVideo: '', // 例：'adunit-xxxxxxxxxxxxxxxx'
    interstitial: '', // 例：'adunit-yyyyyyyyyyyyyyyy'
    banner: '', // 例：'adunit-zzzzzzzzzzzzzzzz'
  },
  // 微信小游戏虚拟支付（米大师）配置
  wechatMidas: {
    offerId: '', // 例：'1450000000'
    env: 0, // 0=正式环境，1=沙箱环境
    mode: 'game',
    currencyType: 'CNY',
  },
  // H5 支付回调/下单接口（可选；留空时 H5 走沙箱测试支付体验）
  h5PaymentWebhookUrl: '',
  // 插屏广告频控（避免打扰玩家影响留存）
  interstitialCooldownSec: 90,
  interstitialEveryMatches: 2,
  // 微信激励视频参考 eCPM（元 / 千次展示，小游戏通常 ¥35~¥110）
  estimatedEcpmCny: 55,
  // 微信分享文案池（裂变拉新）
  shareTemplates: [
    { title: '【封神小将】哪吒三头六臂30秒横扫朝歌！敢来一战？', query: 'from=share_battle' },
    { title: '开局合成「哪+吒」召唤火尖枪神将，这把自走棋太上头了！', query: 'from=share_hero' },
    { title: '送你一柄传说火尖枪！快来封神演武台助西岐破阵！', query: 'from=share_gift' },
  ],
};

// 8 大高转化激励视频广告位定义
export const AD_PLACEMENTS = {
  battle_triple: { id: 'battle_triple', name: '战后三倍奖励', desc: '领取 300% 金币 + 传说神兵碎片' },
  battle_spirit: { id: 'battle_spirit', name: '战局天赐仙桃', desc: '立即获得 +25 灵力仙桃召唤援军' },
  battle_rescue: { id: 'battle_rescue', name: '绝境天兵救援', desc: '主营回复 35% 血量并急召传说神将' },
  battle_speed: { id: 'battle_speed', name: '战斗2倍速', desc: '本局解锁 2× 疾速交锋体验' },
  gacha_free: { id: 'gacha_free', name: '封神宝匣免费抽', desc: '每日看广告免费抽取封神神兵' },
  idle_double: { id: 'idle_double', name: '聚宝盆双倍领', desc: '双倍领取离线挂机金币与碎片' },
  signin_double: { id: 'signin_double', name: '七日签到双倍', desc: '今日登仙厚礼双倍翻番领取' },
  stamina_refill: { id: 'stamina_refill', name: '灵葫补满体力', desc: '立即恢复 +15 体力继续征战' },
  shop_refresh: { id: 'shop_refresh', name: '神通商店刷新', desc: '免费刷新一批全新传说神通' },
};

// =========================================================================
// 2. 内购商品目录（首充豪礼 + 免广告尊享月卡 + 封神战令 + 仙玉充值）
// =========================================================================
export const IAP_SKUS = [
  {
    id: 'first_charge_6',
    name: '首充豪礼',
    badge: '超值 800%',
    priceYuan: 6,
    priceFen: 600,
    oneTime: true,
    accent: '#FF6B4A',
    summary: '传说火尖枪Lv.3 + 300仙玉 + 500金币 + 鎏金龙框',
    rewards: { jade: 300, coins: 500, weaponId: 'huojianqiang', weaponLevel: 3, goldFrame: true },
  },
  {
    id: 'vip_adfree_18',
    name: '免广告尊享月卡',
    badge: '热销推荐',
    priceYuan: 18,
    priceFen: 1800,
    oneTime: false,
    accent: '#F5C445',
    summary: '30天全站免广告直领 + 永久2×加速 + 每日60仙玉 + 挂机+20%',
    rewards: { jade: 180, vipDays: 30 },
  },
  {
    id: 'battle_pass_30',
    name: '封神尊享战令',
    badge: '豪送千玉',
    priceYuan: 30,
    priceFen: 3000,
    oneTime: true,
    accent: '#A855F7',
    summary: '解锁战令鎏金奖励线，立得180仙玉，满级共领1200仙玉+打神鞭',
    rewards: { jade: 180, unlockBattlePass: true },
  },
  {
    id: 'jade_6',
    name: '60 仙玉',
    badge: '首充双倍',
    priceYuan: 6,
    priceFen: 600,
    oneTime: false,
    accent: '#38BDF8',
    summary: '立即获得 60 仙玉（首次购买额外赠 60 仙玉）',
    rewards: { jade: 60, firstDouble: true },
  },
  {
    id: 'jade_30',
    name: '300 仙玉',
    badge: '首充双倍',
    priceYuan: 30,
    priceFen: 3000,
    oneTime: false,
    accent: '#38BDF8',
    summary: '立即获得 300 仙玉（首次购买额外赠 300 仙玉）',
    rewards: { jade: 300, firstDouble: true },
  },
  {
    id: 'jade_68',
    name: '680 仙玉',
    badge: '首充双倍',
    priceYuan: 68,
    priceFen: 6800,
    oneTime: false,
    accent: '#60A5FA',
    summary: '立即获得 680 仙玉（首次购买额外赠 680 仙玉）',
    rewards: { jade: 680, firstDouble: true },
  },
  {
    id: 'jade_128',
    name: '1280 仙玉',
    badge: '至尊返利',
    priceYuan: 128,
    priceFen: 12800,
    oneTime: false,
    accent: '#F59E0B',
    summary: '立即获得 1280 仙玉（首次购买额外赠 1280 仙玉）',
    rewards: { jade: 1280, firstDouble: true },
  },
];

export const IAP_SKU_MAP = Object.fromEntries(IAP_SKUS.map((s) => [s.id, s]));

// =========================================================================
// 3. 七日登仙签到表
// =========================================================================
export const SEVEN_DAY_REWARDS = [
  { day: 1, title: '初入西岐', coins: 200, jade: 60, weaponId: null, frags: 0, desc: '200金币 + 60仙玉' },
  { day: 2, title: '神兵初现', coins: 150, jade: 80, weaponId: 'huntianling', frags: 2, desc: '史诗混天绫 + 80仙玉' },
  { day: 3, title: '灵气贯顶', coins: 320, jade: 100, weaponId: null, frags: 0, desc: '320金币 + 100仙玉' },
  { day: 4, title: '天眼赐福', coins: 220, jade: 120, weaponId: 'sanjianliangrendao', frags: 2, desc: '三尖两刃刀碎片×2 + 120仙玉' },
  { day: 5, title: '金库充盈', coins: 500, jade: 150, weaponId: null, frags: 0, desc: '500金币 + 150仙玉' },
  { day: 6, title: '打神之威', coins: 280, jade: 180, weaponId: 'dashenbian', frags: 3, desc: '打神鞭碎片×3 + 180仙玉' },
  { day: 7, title: '封神尊礼', coins: 600, jade: 300, weaponId: 'huojianqiang', frags: 5, desc: '传说火尖枪 + 300仙玉' },
];

// =========================================================================
// 4. 每日历练任务 + 封神战令阶梯
// =========================================================================
export const DAILY_QUESTS = [
  { id: 'q_play', name: '出征演武', desc: '参与 1 场封神对决', event: 'battle_play', target: 1, xp: 30, coins: 80, jade: 20 },
  { id: 'q_win', name: '旗开得胜', desc: '赢得 1 场对决胜利', event: 'battle_win', target: 1, xp: 40, coins: 120, jade: 30 },
  { id: 'q_fuse', name: '封神降临', desc: '合体召唤 1 位封神武将', event: 'hero_fuse', target: 1, xp: 35, coins: 100, jade: 25 },
  { id: 'q_merge', name: '厉兵秣马', desc: '合并升阶兵营 3 次', event: 'troop_merge', target: 3, xp: 30, coins: 90, jade: 20 },
  { id: 'q_gacha', name: '寻宝求仙', desc: '开启封神宝匣 1 次', event: 'gacha_pull', target: 1, xp: 35, coins: 100, jade: 30 },
  { id: 'q_share', name: '广邀道友', desc: '分享战绩或福利 1 次', event: 'share', target: 1, xp: 30, coins: 80, jade: 35 },
];

export const BATTLE_PASS_TIERS = [
  { tier: 1, needXp: 30, free: { coins: 100, jade: 20 }, gold: { coins: 200, jade: 120 } },
  { tier: 2, needXp: 70, free: { coins: 150, jade: 30 }, gold: { coins: 260, jade: 160, weaponId: 'fantianyin', frags: 2 } },
  { tier: 3, needXp: 120, free: { coins: 200, jade: 40 }, gold: { coins: 350, jade: 200 } },
  { tier: 4, needXp: 180, free: { coins: 260, jade: 50 }, gold: { coins: 420, jade: 240, weaponId: 'sanjianliangrendao', frags: 3 } },
  { tier: 5, needXp: 250, free: { coins: 350, jade: 60 }, gold: { coins: 550, jade: 260 } },
  { tier: 6, needXp: 330, free: { coins: 500, jade: 100 }, gold: { coins: 800, jade: 360, weaponId: 'dashenbian', frags: 5 } },
];

export const GACHA_COST_1 = 80;
export const GACHA_COST_10 = 720;
export const DAILY_FREE_AD_GACHA = 2;

export function getDayKey(now = Date.now()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDefaultCommercialState(now = Date.now()) {
  const today = getDayKey(now);
  return {
    jade: 160, // 开局赠 160 仙玉，可直接体验 2 次单抽或攒十连
    vipUntil: 0,
    vipDailyDay: '',
    firstCharged: false,
    goldFrame: false,
    battlePassUnlocked: false,
    battlePassXp: 20,
    battlePassClaimedFree: [],
    battlePassClaimedGold: [],
    purchasedSkus: [],
    gacha: {
      totalPulls: 0,
      pityEpic: 0,
      pityLegend: 0,
      freeAdDay: today,
      freeAdUsed: 0,
    },
    signIn: {
      claimedDays: 0, // 0..7
      lastClaimDay: '',
    },
    idle: {
      // 初始预存 35 分钟挂机收益，首次进入即可体验聚宝盆收获爽感
      lastClaimAt: now - 35 * 60 * 1000,
    },
    quests: {
      day: today,
      progress: {},
      claimed: [],
    },
    analytics: {
      adImpressions: 0,
      adCompletions: 0,
      interstitials: 0,
      iapOrders: 0,
      iapGrossCny: 0,
      shares: 0,
      matchesPlayed: 0,
      lastInterstitialAt: 0,
      placementHits: {},
    },
    bgmEnabled: true,
    guideDone: false,
    showcaseHeroId: 'nezha',
  };
}

export function ensureDailyReset(save, now = Date.now()) {
  const today = getDayKey(now);
  if (!save.quests || save.quests.day !== today) {
    save.quests = { day: today, progress: {}, claimed: [] };
  }
  if (!save.gacha) {
    save.gacha = { totalPulls: 0, pityEpic: 0, pityLegend: 0, freeAdDay: today, freeAdUsed: 0 };
  } else if (save.gacha.freeAdDay !== today) {
    save.gacha.freeAdDay = today;
    save.gacha.freeAdUsed = 0;
  }
  return save;
}

export function isVipActive(save, now = Date.now()) {
  return Boolean(save && save.vipUntil && save.vipUntil > now);
}

export function getVipDaysLeft(save, now = Date.now()) {
  if (!isVipActive(save, now)) return 0;
  return Math.max(1, Math.ceil((save.vipUntil - now) / (24 * 3600 * 1000)));
}

export function canClaimVipDaily(save, now = Date.now()) {
  return isVipActive(save, now) && save.vipDailyDay !== getDayKey(now);
}

export function claimVipDaily(save, now = Date.now()) {
  if (!canClaimVipDaily(save, now)) return { ok: false, reason: '今日已领取月卡仙玉' };
  save.vipDailyDay = getDayKey(now);
  save.jade = (save.jade || 0) + 60;
  return { ok: true, jade: 60 };
}

// =========================================================================
// 5. 战力计算（用于首页炫酷战力铭牌与成就驱动）
// =========================================================================
export function computeCombatPower(save) {
  const rarityScore = { common: 120, rare: 260, excellent: 480, epic: 880, legendary: 1650 };
  let power = 1200 + (save.stars || 0) * 180 + (save.ownedArts ? save.ownedArts.length * 240 : 0);
  for (const h of HEROES) {
    const wid = save.heroLoadout && save.heroLoadout[h.id];
    const w = wid ? WEAPON_MAP[wid] : null;
    const rec = wid && save.weapons ? save.weapons[wid] : null;
    if (w && rec) {
      const base = rarityScore[w.rarity] || 120;
      const lvMult = 1 + (Math.max(1, rec.level || 1) - 1) * 0.35;
      const sigBonus = w.exclusiveHero === h.id ? 1.3 : 1.0;
      power += Math.round(base * lvMult * sigBonus);
    }
  }
  if (save.goldFrame) power += 600;
  if (isVipActive(save)) power += 800;
  return power;
}

// 内部：发放武器/碎片到背包
export function grantWeaponToSave(save, weaponId, count = 1, frags = 1, minLevel = 1) {
  if (!WEAPON_MAP[weaponId]) return;
  if (!save.weapons[weaponId]) {
    save.weapons[weaponId] = { count: Math.max(1, count), level: Math.max(1, minLevel), frags: Math.max(0, frags) };
  } else {
    save.weapons[weaponId].count += Math.max(0, count);
    save.weapons[weaponId].frags += Math.max(0, frags);
    if (minLevel > save.weapons[weaponId].level) {
      save.weapons[weaponId].level = minLevel;
    }
  }
}

// =========================================================================
// 6. 封神宝匣抽卡系统（10 抽保底史诗，30 抽保底传说神兵）
// =========================================================================
export function getFreeAdGachaLeft(save, now = Date.now()) {
  ensureDailyReset(save, now);
  return Math.max(0, DAILY_FREE_AD_GACHA - (save.gacha.freeAdUsed || 0));
}

export function rollGachaPull(save, count = 1, opts = {}) {
  const { freeAd = false, rng = Math.random, now = Date.now() } = opts;
  ensureDailyReset(save, now);
  const n = count >= 10 ? 10 : 1;
  const cost = freeAd ? 0 : n === 10 ? GACHA_COST_10 : GACHA_COST_1;

  if (freeAd) {
    if (getFreeAdGachaLeft(save, now) <= 0) {
      return { ok: false, reason: '今日免费宝匣次数已用完' };
    }
    save.gacha.freeAdUsed = (save.gacha.freeAdUsed || 0) + 1;
  } else {
    if ((save.jade || 0) < cost) {
      return { ok: false, reason: `仙玉不足（需 ${cost} 仙玉）` };
    }
    save.jade -= cost;
  }

  const results = [];
  for (let i = 0; i < n; i++) {
    save.gacha.totalPulls = (save.gacha.totalPulls || 0) + 1;
    save.gacha.pityEpic = (save.gacha.pityEpic || 0) + 1;
    save.gacha.pityLegend = (save.gacha.pityLegend || 0) + 1;

    let rarity;
    if (save.gacha.pityLegend >= 30) {
      rarity = 'legendary';
    } else if (save.gacha.pityEpic >= 10) {
      rarity = rng() < 0.24 ? 'legendary' : 'epic';
    } else {
      const r = rng();
      if (r < 0.08) rarity = 'legendary';
      else if (r < 0.26) rarity = 'epic';
      else if (r < 0.58) rarity = 'excellent';
      else rarity = 'rare';
    }

    if (rarity === 'legendary') {
      save.gacha.pityLegend = 0;
      save.gacha.pityEpic = 0;
    } else if (rarity === 'epic') {
      save.gacha.pityEpic = 0;
    }

    const pool =
      rarity === 'legendary'
        ? LEGENDARY_WEAPONS
        : WEAPONS.filter((w) => w.rarity === rarity);
    const picked = pool[Math.floor(rng() * pool.length)] || LEGENDARY_WEAPONS[0];
    const fragGain = rarity === 'legendary' ? 2 : 1;
    const isNew = !save.weapons[picked.id] || save.weapons[picked.id].count <= 0;
    grantWeaponToSave(save, picked.id, 1, fragGain, 1);

    results.push({
      weaponId: picked.id,
      name: picked.name,
      rarity: picked.rarity,
      frags: fragGain,
      isNew,
    });
  }

  // 每次抽卡附赠少量金币并推进每日任务
  const bonusCoins = n === 10 ? 150 : 15;
  save.coins = (save.coins || 0) + bonusCoins;
  trackQuestProgress(save, 'gacha_pull', n, now);

  return {
    ok: true,
    results,
    bonusCoins,
    pityLegendLeft: Math.max(1, 30 - (save.gacha.pityLegend || 0)),
    pityEpicLeft: Math.max(1, 10 - (save.gacha.pityEpic || 0)),
  };
}

// =========================================================================
// 7. 七日登仙签到
// =========================================================================
export function canClaimSignIn(save, now = Date.now()) {
  if (!save.signIn) return false;
  if (save.signIn.claimedDays >= SEVEN_DAY_REWARDS.length) return false;
  return save.signIn.lastClaimDay !== getDayKey(now);
}

export function claimSignIn(save, doubleReward = false, now = Date.now()) {
  if (!canClaimSignIn(save, now)) return { ok: false, reason: '今日已签到或已全部领完' };
  const idx = save.signIn.claimedDays;
  const item = SEVEN_DAY_REWARDS[idx];
  const mult = doubleReward ? 2 : 1;
  const coins = (item.coins || 0) * mult;
  const jade = (item.jade || 0) * mult;
  save.coins = (save.coins || 0) + coins;
  save.jade = (save.jade || 0) + jade;
  if (item.weaponId) {
    grantWeaponToSave(save, item.weaponId, mult, Math.max(1, item.frags || 1) * mult, 1);
  }
  save.signIn.claimedDays = idx + 1;
  save.signIn.lastClaimDay = getDayKey(now);
  return { ok: true, day: item.day, coins, jade, weaponId: item.weaponId, mult };
}

// =========================================================================
// 8. 聚宝盆离线挂机收益
// =========================================================================
export function getIdleTreasuryStatus(save, now = Date.now()) {
  const last = (save.idle && save.idle.lastClaimAt) || now;
  const elapsedSec = Math.max(0, Math.floor((now - last) / 1000));
  const maxSec = 8 * 3600;
  const cappedSec = Math.min(maxSec, elapsedSec);
  const vipMult = isVipActive(save, now) ? 1.2 : 1.0;
  const rankBonus = 1 + Math.min(1.5, (save.stars || 0) * 0.04);
  const coinsPerMin = Math.round(18 * vipMult * rankBonus);
  const coins = Math.floor((cappedSec / 60) * coinsPerMin);
  const jade = Math.floor(cappedSec / 1800) * 5; // 每 30 分钟 5 仙玉
  const shards = Math.floor(cappedSec / 1800); // 每 30 分钟 1 枚随机史诗/传说碎片
  const ready = coins >= 10;
  return { elapsedSec: cappedSec, maxSec, fillRatio: cappedSec / maxSec, coinsPerMin, coins, jade, shards, ready };
}

export function claimIdleTreasury(save, doubleReward = false, now = Date.now(), rng = Math.random) {
  const st = getIdleTreasuryStatus(save, now);
  if (!st.ready) return { ok: false, reason: '灵气尚在汇聚，稍后再来收获' };
  const mult = doubleReward ? 2 : 1;
  const coins = st.coins * mult;
  const jade = st.jade * mult;
  const shardCount = st.shards * mult;
  save.coins = (save.coins || 0) + coins;
  save.jade = (save.jade || 0) + jade;
  const grantedWeapons = [];
  for (let i = 0; i < shardCount; i++) {
    const pool = rng() < 0.35 ? LEGENDARY_WEAPONS : WEAPONS.filter((w) => w.rarity === 'epic' || w.rarity === 'excellent');
    const pick = pool[Math.floor(rng() * pool.length)] || LEGENDARY_WEAPONS[0];
    grantWeaponToSave(save, pick.id, 0, 1, 1);
    grantedWeapons.push(pick.name);
  }
  save.idle = { lastClaimAt: now };
  return { ok: true, coins, jade, shardCount, grantedWeapons, mult };
}

// =========================================================================
// 9. 每日任务 & 封神战令
// =========================================================================
export function trackQuestProgress(save, eventType, delta = 1, now = Date.now()) {
  ensureDailyReset(save, now);
  for (const q of DAILY_QUESTS) {
    if (q.event === eventType) {
      const cur = save.quests.progress[q.id] || 0;
      save.quests.progress[q.id] = Math.min(q.target, cur + delta);
    }
  }
}

export function claimQuest(save, questId, now = Date.now()) {
  ensureDailyReset(save, now);
  const q = DAILY_QUESTS.find((x) => x.id === questId);
  if (!q) return { ok: false, reason: '任务不存在' };
  if (save.quests.claimed.includes(q.id)) return { ok: false, reason: '已领取奖励' };
  const prog = save.quests.progress[q.id] || 0;
  if (prog < q.target) return { ok: false, reason: '任务尚未完成' };
  save.quests.claimed.push(q.id);
  save.coins = (save.coins || 0) + q.coins;
  save.jade = (save.jade || 0) + q.jade;
  save.battlePassXp = (save.battlePassXp || 0) + q.xp;
  return { ok: true, coins: q.coins, jade: q.jade, xp: q.xp };
}

export function claimBattlePassTier(save, tierNum, track = 'free') {
  const row = BATTLE_PASS_TIERS.find((t) => t.tier === tierNum);
  if (!row) return { ok: false, reason: '阶梯不存在' };
  if ((save.battlePassXp || 0) < row.needXp) return { ok: false, reason: '功德经验不足' };
  if (track === 'gold' && !save.battlePassUnlocked) return { ok: false, reason: '需先解锁封神尊享战令' };

  const claimedArr =
    track === 'gold'
      ? (save.battlePassClaimedGold = save.battlePassClaimedGold || [])
      : (save.battlePassClaimedFree = save.battlePassClaimedFree || []);
  if (claimedArr.includes(tierNum)) return { ok: false, reason: '该档奖励已领取' };

  const reward = track === 'gold' ? row.gold : row.free;
  claimedArr.push(tierNum);
  save.coins = (save.coins || 0) + (reward.coins || 0);
  save.jade = (save.jade || 0) + (reward.jade || 0);
  if (reward.weaponId) {
    grantWeaponToSave(save, reward.weaponId, 1, reward.frags || 2, 1);
  }
  return { ok: true, reward };
}

// =========================================================================
// 10. 内购发货（首充 / 免广告月卡 / 封神战令 / 仙玉档位）
// =========================================================================
export function fulfillPurchase(save, skuId, now = Date.now()) {
  const sku = IAP_SKU_MAP[skuId];
  if (!sku) return { ok: false, reason: '商品不存在' };
  save.purchasedSkus = save.purchasedSkus || [];
  if (sku.oneTime && save.purchasedSkus.includes(sku.id)) {
    return { ok: false, reason: '该限购礼包已购买过' };
  }

  const firstBuyThisSku = !save.purchasedSkus.includes(sku.id);
  const r = sku.rewards;
  let jadeGain = r.jade || 0;
  if (r.firstDouble && firstBuyThisSku) {
    jadeGain *= 2;
  }
  if (jadeGain > 0) save.jade = (save.jade || 0) + jadeGain;
  if (r.coins) save.coins = (save.coins || 0) + r.coins;
  if (r.weaponId) {
    grantWeaponToSave(save, r.weaponId, 2, 3, r.weaponLevel || 1);
    if (r.weaponId === 'huojianqiang' && save.heroLoadout) {
      save.heroLoadout.nezha = 'huojianqiang';
    }
  }
  if (r.goldFrame) save.goldFrame = true;
  if (r.vipDays) {
    const base = Math.max(now, save.vipUntil || 0);
    save.vipUntil = base + r.vipDays * 24 * 3600 * 1000;
  }
  if (r.unlockBattlePass) {
    save.battlePassUnlocked = true;
  }

  if (sku.id === 'first_charge_6') save.firstCharged = true;
  if (!save.purchasedSkus.includes(sku.id)) save.purchasedSkus.push(sku.id);

  save.analytics = save.analytics || createDefaultCommercialState(now).analytics;
  save.analytics.iapOrders = (save.analytics.iapOrders || 0) + 1;
  save.analytics.iapGrossCny = Number(((save.analytics.iapGrossCny || 0) + sku.priceYuan).toFixed(2));

  return {
    ok: true,
    sku,
    jadeGain,
    coinsGain: r.coins || 0,
    weaponId: r.weaponId || null,
    vipDays: r.vipDays || 0,
  };
}

// =========================================================================
// 11. 广告埋点统计与红点提示汇总
// =========================================================================
export function recordAdEvent(save, placementId, completed = true, kind = 'rewarded') {
  save.analytics = save.analytics || createDefaultCommercialState().analytics;
  if (kind === 'interstitial') {
    save.analytics.interstitials = (save.analytics.interstitials || 0) + 1;
    save.analytics.lastInterstitialAt = Date.now();
    return;
  }
  save.analytics.adImpressions = (save.analytics.adImpressions || 0) + 1;
  if (completed) {
    save.analytics.adCompletions = (save.analytics.adCompletions || 0) + 1;
  }
  save.analytics.placementHits = save.analytics.placementHits || {};
  save.analytics.placementHits[placementId] = (save.analytics.placementHits[placementId] || 0) + 1;
}

export function getRevenueSummary(save) {
  const a = (save && save.analytics) || {};
  const rewarded = a.adCompletions || 0;
  const inter = a.interstitials || 0;
  const estAdCny = Number(((rewarded * MONETIZATION_CONFIG.estimatedEcpmCny + inter * 18) / 1000).toFixed(2));
  const iapCny = Number((a.iapGrossCny || 0).toFixed(2));
  return {
    adImpressions: a.adImpressions || 0,
    adCompletions: rewarded,
    interstitials: inter,
    iapOrders: a.iapOrders || 0,
    iapGrossCny: iapCny,
    estAdCny,
    totalEstCny: Number((estAdCny + iapCny).toFixed(2)),
    shares: a.shares || 0,
    liveWechatAds: Boolean(MONETIZATION_CONFIG.wechatAdUnits.rewardedVideo),
    liveWechatMidas: Boolean(MONETIZATION_CONFIG.wechatMidas.offerId),
  };
}

export function getHomeBadges(save, now = Date.now()) {
  ensureDailyReset(save, now);
  const signin = canClaimSignIn(save, now);
  const idle = getIdleTreasuryStatus(save, now).ready;
  const gacha = getFreeAdGachaLeft(save, now) > 0 || (save.jade || 0) >= GACHA_COST_1;

  let quest = false;
  for (const q of DAILY_QUESTS) {
    if (!save.quests.claimed.includes(q.id) && (save.quests.progress[q.id] || 0) >= q.target) {
      quest = true;
      break;
    }
  }
  if (!quest) {
    for (const row of BATTLE_PASS_TIERS) {
      if ((save.battlePassXp || 0) >= row.needXp) {
        if (!(save.battlePassClaimedFree || []).includes(row.tier)) {
          quest = true;
          break;
        }
        if (save.battlePassUnlocked && !(save.battlePassClaimedGold || []).includes(row.tier)) {
          quest = true;
          break;
        }
      }
    }
  }

  let upgradeableWeapon = false;
  for (const [wid, rec] of Object.entries(save.weapons || {})) {
    const spec = WEAPON_MAP[wid];
    if (!spec || !rec) continue;
    const need = spec.fragNeed || (RARITIES[spec.rarity] && RARITIES[spec.rarity].fragNeed) || 5;
    if (rec.frags >= need) {
      upgradeableWeapon = true;
      break;
    }
  }

  return {
    signin,
    idle,
    gacha,
    quest,
    firstCharge: !save.firstCharged,
    vipDaily: canClaimVipDaily(save, now),
    warehouse: upgradeableWeapon,
  };
}
