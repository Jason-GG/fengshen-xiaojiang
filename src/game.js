// 封神小将 · 主游戏控制器（水墨演阵自走棋 · H5 与微信小游戏共用核心）
import {
  W,
  PALETTE as C,
  RARITIES,
  RARITY_ORDER,
  TIER_RARITY,
  HEROES,
  HERO_MAP,
  TROOP_MAP,
  WEAPON_MAP,
  LEGENDARY_WEAPONS,
  DIVINE_ART_MAP,
  GRID_COLS,
  GRID_ROWS,
  ENTRY_STAMINA_COST,
  MAX_STAMINA,
  getTroopTierByCopies,
  getTroopPower,
} from './config.js';
import {
  createDefaultSave,
  normalizeSave,
  getRankByStars,
  getWinRate,
  getWeaponAtk,
  computeBattleRewards,
  applyBattleRewards,
  upgradeWeapon,
  equipWeaponToHero,
  previewRecycle,
  recycleWeapons,
  rollShopOffers,
  buyShopOffer,
  toggleEquipArt,
  buildLeaderboard,
  getSortedOwnedWeapons,
} from './meta.js';
import {
  MONETIZATION_CONFIG,
  AD_PLACEMENTS,
  IAP_SKUS,
  IAP_SKU_MAP,
  SEVEN_DAY_REWARDS,
  DAILY_QUESTS,
  BATTLE_PASS_TIERS,
  GACHA_COST_1,
  GACHA_COST_10,
  isVipActive,
  getVipDaysLeft,
  canClaimVipDaily,
  claimVipDaily,
  computeCombatPower,
  getFreeAdGachaLeft,
  rollGachaPull,
  canClaimSignIn,
  claimSignIn,
  getIdleTreasuryStatus,
  claimIdleTreasury,
  trackQuestProgress,
  claimQuest,
  claimBattlePassTier,
  fulfillPurchase,
  recordAdEvent,
  getRevenueSummary,
  getHomeBadges,
} from './monetization.js';
import { BattleEngine, ARENA_W, ARENA_H } from './battle.js';
import { Sfx } from './audio.js';
import { VfxSystem } from './vfx.js';
import { CAMPAIGN_CHAPTERS, getChapterByIndex } from './campaigns.js';
import {
  drawAnimeHeroBody,
  drawLobbyBg3,
  drawBattleArena3,
  drawBossCitadel3,
  drawTelegraphs3,
  drawUnit3,
  drawFormationBoard3,
  drawSpellReticle3,
  drawBlessingDraftModal3,
} from './art3.js';
import { renderHome3, renderWelfareModal3, renderPlaying3 } from './ui3.js';
import {
  FONT_SANS,
  FONT_CALLI,
  fillRR,
  strokeRR,
  circle,
  drawStar,
  strokeTextBold,
  drawCleanText,
  drawCornerFiligree,
  drawLacquerCapsule,
  drawLacquerMedallion,
  drawPillBadge,
  drawSlimProgressBar,
  drawSealStamp,
  drawCoinIcon,
  drawJadeIcon,
  drawChestIcon,
  drawRedDot,
  drawAdBadge,
  drawLobbyIcon,
  drawTroopMiniEmblem,
  drawPeachIcon,
  drawStaminaIcon,
  drawGearIcon,
  drawRecycleIcon,
  drawShovelIcon,
  drawBattlefieldBg,
  drawWarehouseBg,
  drawHomeLandscape,
  drawMatchmakingBg,
  drawRankCrest,
  drawCloudScrollButton,
  drawHeroAvatar,
  drawWeaponArt,
  drawDivineArtIcon,
  drawShowcaseHero,
  drawTroopUnit,
  drawBattleHero,
  drawCommander,
  drawLootTag,
  drawBaseGrid,
  drawBaseHpBar,
  drawBattleEffect,
  drawHeroBanner,
  drawScrollModal,
  drawWoodenButton,
} from './draw.js';

const WEAPONS_PER_PAGE = 16;

export class Game {
  constructor(platform) {
    this.platform = platform;
    this.ctx = null;
    this.H = 854;
    this.bw = 480;
    this.bh = 854;
    this.time = 0;
    this._lastTs = 0;
    this._rafRunning = false;

    // 存档加载与迁移
    this.save = this._loadSave();
    this.sfx = null;

    // 界面状态：home | matchmaking | playing | warehouse
    this.screen = 'home';
    // 弹层：null | result | shop | armory | weaponDetail | recycle | leaderboard | settings
    this.overlay = null;
    this.buttons = [];
    this.particles = [];
    this.toast = null;

    // 对局状态
    this.battle = null;
    this.matchmaking = null;
    this.pendingRewards = null;

    // 战斗交互（支持托盘拖拽、棋盘拖拽移位/互换/合并/撤回托盘，以及单手点选）
    this.selectedTrayIdx = -1;
    this.selectedSource = null; // null | { kind: 'tray', idx } | { kind: 'board', r, c }
    this.dragState = null; // { kind: 'tray'|'board'|'weapon', idx?, r?, c?, item?, weaponId?, x, y, startX, startY, moved }

    // 商店与装备库状态
    this.shopOffers = [];
    this.shopRefreshLeft = 1;
    this.warehousePage = 0;
    this.detailWeaponId = null;
    this.equipPickWeaponId = null;
    this.recycleRarities = new Set(['common', 'rare', 'excellent']);

    // 炫酷动效与商业化运营状态
    this.vfx = new VfxSystem();
    this.battleSpeed = 1;
    this.speedUnlockedMatch = true; // 3.0 免费开放 1×/2× 战斗加速，绝不卡玩家体验！
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.heroFlourish = 0;
    this.heroSpeech = null;
    this.heroSpeechTimer = 0;
    this.gachaLastResults = [];
    this.gachaAnimTimer = 0;
    this.questTab = 'daily'; // 'daily' | 'pass'
    this.checkoutSkuId = null;
    this.adOverlay = null; // { placementId, title, desc, timer, duration, onComplete }
    this.spellDrag = null; // { artId, art, x, y, startX, startY, moved }
    this.spellButtons = []; // 实时记录主动神通按钮区域用于拖拽瞄准

    // 布局缓存
    this.layout = {};

    this.resize();
  }

  _loadSave() {
    try {
      const raw = this.platform.loadSave();
      if (!raw) return createDefaultSave();
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return normalizeSave(parsed);
    } catch (e) {
      return createDefaultSave();
    }
  }

  persist() {
    try {
      this.platform.saveSave(this.save);
    } catch (e) {
      /* ignore */
    }
  }

  _ensureAudio() {
    if (!this.sfx) {
      const ac = this.platform.createAudioContext();
      if (ac) {
        this.sfx = new Sfx(ac);
        this.sfx.muted = Boolean(this.save.muted);
        this.sfx.bgmEnabled = this.save.bgmEnabled !== false;
        if (!this.sfx.muted && this.sfx.bgmEnabled) {
          this.sfx.startBgm(this.screen === 'playing' ? 'battle' : 'lobby');
        }
      }
    }
    if (this.sfx) this.sfx.resume();
  }

  triggerShake(mag = 6, dur = 0.22) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  // 统一激励视频广告调度（VIP 免广告月卡直领 / 微信流量主原生激励视频 / H5内置 3 秒演示预览）
  runRewardedAd(placementId, onReward) {
    const info = AD_PLACEMENTS[placementId] || { id: placementId, name: '激励福利', desc: '观看视频领取丰厚奖励' };
    if (isVipActive(this.save)) {
      recordAdEvent(this.save, placementId, true, 'rewarded');
      this.persist();
      this._playSfx('purchase');
      this.showToast(`【免广告月卡】${info.name}免广直领成功！`, '#FFE88A');
      if (onReward) onReward();
      return;
    }

    if (this.platform && typeof this.platform.hasNativeRewardedAd === 'function' && this.platform.hasNativeRewardedAd()) {
      this.platform.showRewardedAd(placementId).then((res) => {
        if (res && res.completed) {
          recordAdEvent(this.save, placementId, true, 'rewarded');
          this.persist();
          if (onReward) onReward();
        } else if (res && res.mode === 'simulate') {
          this._openSimulatedAd(info, onReward);
        } else {
          recordAdEvent(this.save, placementId, false, 'rewarded');
          this.persist();
          this.showToast('未完整观看视频，奖励未发放', '#FFBEB8');
        }
      });
      return;
    }

    this._openSimulatedAd(info, onReward);
  }

  _openSimulatedAd(info, onReward) {
    this.adOverlay = {
      placementId: info.id,
      title: info.name,
      desc: info.desc,
      timer: 2.6,
      duration: 2.6,
      onComplete: () => {
        recordAdEvent(this.save, info.id, true, 'rewarded');
        this.persist();
        if (onReward) onReward();
      },
    };
  }

  // 统一内购下单调度（微信米大师支付 / H5 Webhook / 沙箱演示确认弹窗）
  startPurchase(skuId) {
    const sku = IAP_SKU_MAP[skuId];
    if (!sku) return;
    if (sku.oneTime && (this.save.purchasedSkus || []).includes(sku.id)) {
      this.showToast('该限购豪礼已拥有！', '#FFE88A');
      return;
    }
    if (this.platform && typeof this.platform.purchaseProduct === 'function') {
      this.platform.purchaseProduct(skuId).then((res) => {
        if (res && res.ok) {
          this._completePurchase(skuId);
        } else if (res && res.mode === 'sandbox') {
          this.checkoutSkuId = skuId;
          this.overlay = 'checkout';
        } else {
          this.showToast((res && res.reason) || '支付已取消', '#FFBEB8');
        }
      });
      return;
    }
    this.checkoutSkuId = skuId;
    this.overlay = 'checkout';
  }

  _completePurchase(skuId) {
    const res = fulfillPurchase(this.save, skuId);
    if (!res.ok) {
      this.showToast(res.reason || '发货失败', '#FFBEB8');
      return;
    }
    this.persist();
    this._playSfx('purchase');
    this.spawnCoinBurst(W / 2, this.H * 0.45, 18);
    this.showToast(`购买【${res.sku.name}】成功！已发放至背包`, '#FFE88A');
    this.checkoutSkuId = null;
    if (this.overlay === 'checkout' || this.overlay === 'firstCharge') {
      this.overlay = 'mall';
    }
  }

  // 微信分享裂变（赠金币+仙玉并推进任务）
  shareForReward(customTitle) {
    const afterShare = () => {
      this.save.coins = (this.save.coins || 0) + 30;
      this.save.jade = (this.save.jade || 0) + 15;
      this.save.analytics = this.save.analytics || {};
      this.save.analytics.shares = (this.save.analytics.shares || 0) + 1;
      trackQuestProgress(this.save, 'share', 1);
      this.persist();
      this._playSfx('coin');
      this.spawnCoinBurst(W / 2, this.H * 0.5, 10);
      this.showToast('分享成功！获得 30 金币 + 15 仙玉！', '#72F7B6');
    };
    if (this.platform && typeof this.platform.shareApp === 'function') {
      this.platform.shareApp(customTitle).then(afterShare);
    } else {
      afterShare();
    }
  }

  // 频控插屏广告（VIP 自动免打扰）
  maybeShowInterstitial() {
    if (isVipActive(this.save)) return;
    const a = this.save.analytics || {};
    const now = Date.now();
    const cooldownMs = MONETIZATION_CONFIG.interstitialCooldownSec * 1000;
    if (
      (a.matchesPlayed || 0) % MONETIZATION_CONFIG.interstitialEveryMatches === 0 &&
      now - (a.lastInterstitialAt || 0) >= cooldownMs
    ) {
      if (this.platform && typeof this.platform.showInterstitialAd === 'function') {
        this.platform.showInterstitialAd().then((res) => {
          if (res && res.shown) {
            recordAdEvent(this.save, 'post_match_interstitial', true, 'interstitial');
            this.persist();
          }
        });
      }
    }
  }

  _playSfx(name, ...args) {
    if (!this.sfx || this.save.muted) return;
    if (typeof this.sfx[name] === 'function') this.sfx[name](...args);
  }

  showToast(text, color = '#FFF5CC') {
    this.toast = { text, color, timer: 2.1, duration: 2.1 };
  }

  spawnInkBurst(x, y, color = '#1F1C19', count = 8) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const spd = 28 + Math.random() * 68;
      this.particles.push({
        kind: 'ink',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 4,
        color,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65,
      });
    }
  }

  spawnCoinBurst(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'coin',
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 24,
        tx: 112,
        ty: 34,
        life: 0.65 + Math.random() * 0.25,
        maxLife: 0.9,
      });
    }
  }

  resize() {
    const info = this.platform.prepare();
    this.ctx = info.ctx;
    this.H = Math.max(660, info.H || 854);
    this.bw = info.bw;
    this.bh = info.bh;
    this._computeLayout();
  }

  _computeLayout() {
    const H = this.H;
    // 3.0 现代 5×3 大格战术阵地 + 宽阔实景中场灵坛布局
    const cellW = 84;
    const gap = 4;
    const cellH = Math.min(48, Math.max(36, Math.floor((H - 420) / 10.5)));
    const gridW = cellW * GRID_COLS + gap * (GRID_COLS - 1);
    const gridH = cellH * GRID_ROWS + gap * (GRID_ROWS - 1);
    const gridX0 = Math.round((W - gridW) / 2);

    const summonBtnH = 50;
    const summonBtnY = H - summonBtnH - 12;
    const traySize = Math.min(58, Math.max(48, Math.floor(H * 0.062)));
    const trayGap = 7;
    const trayTotalW = traySize * 5 + trayGap * 4;
    const trayX0 = Math.round((W - trayTotalW) / 2) + 22;
    const trayY = summonBtnY - traySize - 12;

    const playerGridY0 = trayY - gridH - 16;
    const bondBarY = playerGridY0 - 34;
    const playerHpY = playerGridY0 - 62;
    const enemyCitadelY = 48;
    const fieldTop = 94;
    const fieldBottom = Math.max(fieldTop + 140, playerHpY - 12);

    this.layout = {
      cellW,
      cellH,
      gap,
      gridW,
      gridH,
      gridX0,
      enemyCitadelY,
      playerGrid: { x0: gridX0, y0: playerGridY0, cellW, cellH, gap },
      playerHpY,
      bondBarY,
      fieldTop,
      fieldBottom,
      trayX0,
      trayY,
      traySize,
      trayGap,
      mergeBtn: { x: 12, y: summonBtnY, w: 102, h: summonBtnH },
      summonBtn: { x: 122, y: summonBtnY, w: 152, h: summonBtnH },
      spellX0: 282,
    };
  }

  _getDynamicArenaMetrics() {
    return {
      fieldTop: this.layout.fieldTop,
      fieldBottom: this.layout.fieldBottom,
      enemyCitadelY: this.layout.enemyCitadelY,
      playerHpY: this.layout.playerHpY,
      bondBarY: this.layout.bondBarY,
    };
  }

  arenaToScreenY(ay) {
    const { fieldTop, fieldBottom } = this.layout;
    return fieldTop + (ay / ARENA_H) * (fieldBottom - fieldTop);
  }

  screenToArenaY(sy) {
    const { fieldTop, fieldBottom } = this.layout;
    return ((sy - fieldTop) / Math.max(1, fieldBottom - fieldTop)) * ARENA_H;
  }

  // 便于自动化测试获取网格与槽位中心坐标
  getPlayerCellCenter(r, c) {
    const g = this.layout.playerGrid;
    const gap = g.gap || 0;
    return {
      x: g.x0 + c * (g.cellW + gap) + g.cellW / 2,
      y: g.y0 + r * (g.cellH + gap) + g.cellH / 2,
    };
  }

  getTraySlotCenter(idx) {
    const { trayX0, trayY, traySize, trayGap } = this.layout;
    return { x: trayX0 + idx * (traySize + trayGap) + traySize / 2, y: trayY + traySize / 2 };
  }

  getWarehouseGridGeometry() {
    const topY = 82;
    const cols = 4;
    const rows = 4;
    const availH = Math.max(540, this.H - topY - 16);
    const gapX = 8;
    const gapY = 8;
    const cardW = 106;
    const cardH = Math.min(82, Math.max(54, Math.floor((availH * 0.44 - 3 * gapY) / 4)));
    const totalW = cols * cardW + (cols - 1) * gapX;
    const x0 = Math.round((W - totalW) / 2);
    const pagerY = topY + rows * (cardH + gapY) + 8;
    const heroBarY = pagerY + 40;
    const heroGridY = heroBarY + 48;
    const heroGapX = 8;
    const heroGapY = 10;
    const heroCardW = 106;
    const heroRemainH = Math.max(216, this.H - heroGridY - 14);
    const heroCardH = Math.min(118, Math.max(66, Math.floor((heroRemainH - 2 * heroGapY) / 3)));
    const heroX0 = Math.round((W - (4 * heroCardW + 3 * heroGapX)) / 2);
    return {
      x0,
      topY,
      cols,
      rows,
      cardW,
      cardH,
      gapX,
      gapY,
      pagerY,
      heroBarY,
      heroGridY,
      heroX0,
      heroCardW,
      heroCardH,
      heroGapX,
      heroGapY,
    };
  }

  getHeroCardCenter(heroId) {
    const idx = HEROES.findIndex((h) => h.id === heroId);
    if (idx < 0) return null;
    const g = this.getWarehouseGridGeometry();
    const r = Math.floor(idx / 4);
    const c = idx % 4;
    return {
      x: g.heroX0 + c * (g.heroCardW + g.heroGapX) + g.heroCardW / 2,
      y: g.heroGridY + r * (g.heroCardH + g.heroGapY) + g.heroCardH / 2,
    };
  }

  getWeaponCellCenter(pageIdx) {
    const g = this.getWarehouseGridGeometry();
    const r = Math.floor(pageIdx / 4);
    const c = pageIdx % 4;
    return {
      x: g.x0 + c * (g.cardW + g.gapX) + g.cardW / 2,
      y: g.topY + r * (g.cardH + g.gapY) + g.cardH / 2,
    };
  }

  // ---------- 界面跳转 ----------
  goHome() {
    this.screen = 'home';
    this.overlay = null;
    this.battle = null;
    this.matchmaking = null;
    this.dragState = null;
    this.selectedTrayIdx = -1;
    this.selectedSource = null;
    this.equipPickWeaponId = null;
  }

  openWarehouse() {
    this.screen = 'warehouse';
    this.overlay = null;
    this.warehousePage = 0;
    this.equipPickWeaponId = null;
    this.dragState = null;
  }

  openShop(fresh = true) {
    if (fresh || !this.shopOffers.length) {
      this.shopOffers = rollShopOffers(this.save);
      this.shopRefreshLeft = 1;
    }
    this.overlay = 'shop';
  }

  startMatchmaking() {
    if (this.save.stamina < ENTRY_STAMINA_COST) {
      this.save.stamina = MAX_STAMINA;
      this.persist();
      this.showToast('灵葫已自动补满体力！');
    }
    this.save.stamina = Math.max(0, this.save.stamina - ENTRY_STAMINA_COST);
    this.persist();

    // 闯关 Boss 模式直入激战，排位模式展示干脆的 0.9s 对决过场
    if (this.save.gameMode !== 'arena') {
      const ch = getChapterByIndex(this.save.campaignChapter || 0);
      this.startBattle({ mode: 'campaign', chapter: ch });
      return;
    }

    const oppPool = [
      { name: '闻仲太师', heroId: 'wenzhong', rankName: '至尊王者', winRate: 75 },
      { name: '申公豹道友', heroId: 'shengongbao', rankName: '封神大将', winRate: 71 },
      { name: '青龙关守将', heroId: 'yangjian', rankName: '玉虚先锋', winRate: 68 },
      { name: '朝歌大元帅', heroId: 'leizhenzi', rankName: '巅峰王者', winRate: 74 },
    ];
    const opp = oppPool[Math.floor(Math.random() * oppPool.length)];
    this.matchmaking = {
      timer: 0.95,
      opponent: opp,
      playerRank: getRankByStars(this.save.stars),
      playerWinRate: getWinRate(this.save),
    };
    this.screen = 'matchmaking';
    this.overlay = null;
    this._playSfx('summon');
  }

  startBattle(opts = {}) {
    const mode = opts.mode || this.save.gameMode || 'campaign';
    const chapter = mode === 'campaign' ? opts.chapter || getChapterByIndex(this.save.campaignChapter || 0) : null;
    const oppName = chapter ? chapter.bossName : this.matchmaking ? this.matchmaking.opponent.name : '殷商大将';
    this.vfx.reset();
    this.battle = new BattleEngine({
      save: this.save,
      mode,
      chapter,
      playerName: this.save.playerName,
      enemyName: oppName,
      autoUlt: Boolean(this.save.autoUlt),
      ...opts,
    });
    this.screen = 'playing';
    this.overlay = null;
    this.pendingRewards = null;
    this.selectedTrayIdx = -1;
    this.selectedSource = null;
    this.dragState = null;
    this.spellDrag = null;
    this.speedUnlockedMatch = true;
    this.battleSpeed = 1;
    this._playSfx('heroEnter');
    if (this.sfx && this.sfx.bgmEnabled && !this.save.muted) this.sfx.startBgm('battle');
  }

  finishBattle(won) {
    if (this.overlay === 'result') return;
    const loot = this.battle ? this.battle.collectedLoot : [];
    const rewards = computeBattleRewards(won, this.save, Math.random, loot);
    if (this.battle && this.battle.chapter) {
      rewards.chapter = this.battle.chapter;
      if (won) {
        rewards.coins = Math.max(rewards.coins, this.battle.chapter.rewardCoins);
        rewards.jadeBonus = this.battle.chapter.rewardJade;
      }
    }
    this.pendingRewards = rewards;
    this.overlay = 'result';
    this._playSfx(won ? 'win' : 'lose');
    if (this.sfx && this.sfx.bgmEnabled && !this.save.muted) this.sfx.startBgm('lobby');
  }

  claimBattleRewards(doubleCoins = false) {
    if (!this.pendingRewards) return;
    const mult = typeof doubleCoins === 'number' ? doubleCoins : doubleCoins ? 2 : 1;
    const gained = applyBattleRewards(this.save, this.pendingRewards, mult);
    this.persist();
    this._playSfx('coin');
    this.spawnCoinBurst(W / 2, this.H * 0.58, mult >= 3 ? 20 : 12);
    this.pendingRewards = null;
    this.battle = null;
    this.screen = 'home';
    this.maybeShowInterstitial();
    this.openShop(true);
    this.showToast(
      mult >= 3
        ? `三倍豪礼！金币 +${gained} + 双倍仙玉 + 传说碎片！`
        : `获得金币 +${gained}、仙玉与战利品武器！`
    );
  }

  // ---------- 主循环 ----------
  start() {
    if (this._rafRunning) return;
    this._rafRunning = true;
    const loop = (ts) => {
      const dt = this._lastTs ? Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000)) : 1 / 60;
      this._lastTs = ts;
      this.update(dt);
      this.render();
      if (this._rafRunning) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  update(dt) {
    this.time += dt;

    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeMag = 0;
    }
    if (this.heroFlourish > 0) this.heroFlourish = Math.max(0, this.heroFlourish - dt * 2.2);
    if (this.heroSpeechTimer > 0) {
      this.heroSpeechTimer = Math.max(0, this.heroSpeechTimer - dt);
      if (this.heroSpeechTimer === 0) this.heroSpeech = null;
    }
    if (this.gachaAnimTimer > 0) this.gachaAnimTimer = Math.max(0, this.gachaAnimTimer - dt);

    // 模拟激励视频倒计时推进
    if (this.adOverlay) {
      this.adOverlay.timer = Math.max(0, this.adOverlay.timer - dt);
      if (this.adOverlay.timer <= 0) {
        const done = this.adOverlay.onComplete;
        this.adOverlay = null;
        if (done) done();
      }
      return;
    }

    // 粒子更新
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.kind === 'ink') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
      } else if (p.kind === 'coin') {
        p.x += (p.tx - p.x) * Math.min(1, dt * 6.5);
        p.y += (p.ty - p.y) * Math.min(1, dt * 6.5);
      }
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.screen === 'matchmaking' && this.matchmaking) {
      this.matchmaking.timer -= dt;
      if (this.matchmaking.timer <= 0) {
        this.startBattle();
      }
    }

    // VFX 打击停顿与粒子更新
    this.vfx.update(dt);

    if (this.screen === 'playing' && this.battle && !this.overlay && !this.adOverlay) {
      if (this.vfx.hitStopTimer <= 0) {
        const steps = this.battleSpeed >= 2 ? 2 : 1;
        for (let sIdx = 0; sIdx < steps; sIdx++) {
          this.battle.step(dt);
        }
      }
      const events = this.battle.drainEvents();
      for (const ev of events) {
        if (ev.type === 'place' || ev.type === 'heroDeploy') {
          if (ev.side === 'player') {
            this.save.guideDone = true;
            this._playSfx(ev.type === 'heroDeploy' ? 'heroEnter' : 'place');
            const pt = this.getPlayerCellCenter(ev.r, ev.c);
            this.vfx.spawnBurst(pt.x, pt.y, ev.type === 'heroDeploy' ? '#FFE066' : '#5CEEC0', 14);
            this.vfx.spawnRing(pt.x, pt.y, 44, ev.type === 'heroDeploy' ? '#FFE066' : '#5CEEC0', 3, 0.35);
          }
        } else if (ev.type === 'swap' || ev.type === 'bench' || ev.type === 'move') {
          if (ev.side === 'player') this._playSfx('select');
        } else if (ev.type === 'loot') {
          this._playSfx('coin');
        } else if (ev.type === 'merge') {
          if (ev.side === 'player') {
            this.save.guideDone = true;
            trackQuestProgress(this.save, 'troop_merge', 1);
            if (ev.kind === 'hero') trackQuestProgress(this.save, 'hero_fuse', 1);
            this._playSfx('merge', ev.level);
            this.vfx.triggerShake(ev.starUp ? 7 : 4);
            const pt = this.getPlayerCellCenter(ev.r, ev.c);
            this.vfx.spawnBurst(pt.x, pt.y, '#FFE066', ev.starUp ? 22 : 12, { shape: 'diamond' });
            this.vfx.spawnRing(pt.x, pt.y, 58, '#FFE066', 4, 0.42);
            if (ev.starUp) this.showToast(`★ 升星成功！已晋升 ${ev.level} 星！`, '#FFE88A');
          }
        } else if (ev.type === 'ultimate') {
          this._playSfx('ultimate');
          const sy = this.arenaToScreenY(ev.y);
          if (ev.side === 'player') {
            this.vfx.triggerUltCutIn(ev);
          } else {
            this.vfx.triggerShake(7);
          }
          this.vfx.spawnRing(ev.x, sy, 145, ev.accent || '#FFE066', 5.5, 0.55);
          this.vfx.spawnBurst(ev.x, sy, ev.accent || '#FFE066', 26, { speed: 220, size: 4.8, shape: 'diamond' });
          this.vfx.spawnGroundZone(ev.x, ev.y, 92, ev.color === '#2B94D6' ? 'frost' : 'fire', 2.4);
          if (ev.hitPoints && ev.hitPoints.length >= 2) {
            this.vfx.spawnLightning(ev.hitPoints.map((p) => ({ x: p.x, y: this.arenaToScreenY(p.y) })), ev.accent || '#7CE8FF');
          }
        } else if (ev.type === 'slash') {
          const sy = this.arenaToScreenY(ev.y);
          this.vfx.spawnSlash(ev.x, sy, (Math.random() - 0.5) * 2.4, ev.color, ev.radius || 30, ev.isCrit ? 8 : 5);
        } else if (ev.type === 'crit') {
          this._playSfx('crit');
          this.vfx.triggerHitStop(0.022);
          this.vfx.triggerShake(4.2);
          const sy = this.arenaToScreenY(ev.y);
          this.vfx.spawnBurst(ev.x, sy, '#FFE066', 10, { speed: 170, size: 3.6 });
        } else if (ev.type === 'critNova') {
          const sy = this.arenaToScreenY(ev.y);
          this.vfx.spawnRing(ev.x, sy, 75, '#FFE066', 3.5, 0.35);
        } else if (ev.type === 'lightningChain') {
          this._playSfx('spell');
          this.vfx.spawnLightning(ev.points.map((p) => ({ x: p.x, y: this.arenaToScreenY(p.y) })), '#78EEFF', 0.38);
        } else if (ev.type === 'meteor') {
          const sy = this.arenaToScreenY(ev.y);
          this.vfx.triggerShake(6);
          this.vfx.spawnRing(ev.x, sy, 82, '#FF7A30', 4.5, 0.45);
          this.vfx.spawnBurst(ev.x, sy, '#FF9E38', 18, { speed: 190 });
          this.vfx.spawnGroundZone(ev.x, ev.y, 68, 'fire', 2.2);
        } else if (ev.type === 'revive') {
          const sy = this.arenaToScreenY(ev.y);
          this._playSfx('heroEnter');
          this.vfx.spawnRing(ev.x, sy, 95, '#FF6838', 4.5, 0.55);
          this.vfx.spawnBurst(ev.x, sy, '#FFE066', 22, { shape: 'diamond' });
          this.showToast(`🔥 莲花重生！${ev.heroName}浴火归来！`, '#FFE88A');
        } else if (ev.type === 'altarCapture') {
          this._playSfx('altarCapture');
          this.vfx.triggerFlash(ev.side === 'player' ? '#5CEEC0' : '#FF5A52', 0.25);
          this.showToast(
            ev.side === 'player' ? '☯️ 占领封神灵坛！灵力 +65% & 天威助阵！' : '⚠️ 敌军夺取了封神灵坛！',
            ev.side === 'player' ? '#7CFFD2' : '#FFB8B2'
          );
        } else if (ev.type === 'blessingOpen') {
          this.toast = null; // 弹出肉鸽三选一时清空旧提示，避免遮挡天命标题
          this._playSfx('blessingOpen');
        } else if (ev.type === 'blessingPick') {
          if (ev.side === 'player') {
            this._playSfx('blessingPick');
            this.vfx.triggerFlash('#FFE066', 0.26);
            this.showToast(`✦ 获得天命【${ev.blessing.name}】！`, '#FFE88A');
          }
        } else if (ev.type === 'bossWarn') {
          this._playSfx('bossWarn');
          this.showToast(`⚠️ ${ev.bossName} 正在蓄力【${ev.skillName}】！`, '#FFB8A8');
        } else if (ev.type === 'bossSlam') {
          this._playSfx('bossSlam');
          this.vfx.triggerShake(11);
          const sy = this.arenaToScreenY(ev.y);
          this.vfx.spawnRing(ev.x, sy, ev.radius + 18, ev.color || '#FF5858', 5.5, 0.5);
          this.vfx.spawnBurst(ev.x, sy, '#FF6848', 24, { speed: 210 });
        } else if (ev.type === 'bossPhase') {
          this._playSfx('bossWarn');
          this.vfx.triggerShake(8);
          this.showToast(`🛡️ ${ev.bossName} 开启半血护体仙盾 (+${ev.shieldHp})！`, '#7CE8FF');
        } else if (ev.type === 'overdrive') {
          this._playSfx('overdrive');
          this.vfx.triggerShake(9);
          this.vfx.triggerFlash('#FF6030', 0.34);
          this.showToast('🔥 55秒·天劫狂暴！灵力翻倍，全军攻速暴涨！', '#FFE066');
        } else if (ev.type === 'crisisRescue') {
          this._playSfx('rescue');
          this.vfx.triggerShake(11);
          this.vfx.spawnBurst(W / 2, this.H * 0.55, '#FFE066', 28, { shape: 'diamond' });
        } else if (ev.type === 'arrow') {
          this._playSfx('arrow');
        } else if (ev.type === 'weaponProc') {
          this._playSfx('weaponProc');
          const sy = this.arenaToScreenY(ev.y || ARENA_H / 2);
          this.vfx.spawnRing(ev.x || W / 2, sy, ev.isExclusive ? 82 : 56, ev.color || '#FFE066', 3.5, 0.38);
          if (ev.isExclusive) this.vfx.triggerShake(5.5);
        } else if (ev.type === 'spell') {
          this._playSfx('spell');
          this.vfx.triggerShake(6.5);
          const sy = this.arenaToScreenY(ev.y || ARENA_H / 2);
          this.vfx.spawnRing(ev.x || W / 2, sy, 115, '#FFE066', 4.5, 0.45);
          this.vfx.spawnBurst(ev.x || W / 2, sy, '#FF9E44', 20, { speed: 190 });
        } else if (ev.type === 'death') {
          const sy = this.arenaToScreenY(ev.y);
          this.vfx.spawnBurst(ev.x, sy, ev.side === 'player' ? '#5CEEC0' : '#FF6B5C', ev.isHero ? 20 : 8);
        } else if (ev.type === 'gameover') {
          this.finishBattle(ev.winner === 'player');
        }
      }
    }
  }

  // ---------- 指针与触摸交互 ----------
  onPointer(type, x, y) {
    this._ensureAudio();

    if (type === 'down') {
      // 0. 模拟广告预览浮层优先拦截点击
      if (this.adOverlay) {
        for (let i = this.buttons.length - 1; i >= 0; i--) {
          const b = this.buttons[i];
          if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
            this._playSfx('click');
            if (b.onClick) b.onClick(x, y);
            return;
          }
        }
        return;
      }

      // 1. 匹配页面点击直接跳过进战斗
      if (this.screen === 'matchmaking') {
        this.startBattle();
        return;
      }

      // 2. 战斗中（无弹层 & 无天命三选一弹窗）：拖拽瞄准神通 + 托盘拖拽/轻点智能上阵 + 棋盘移位/合成/撤回
      if (this.screen === 'playing' && !this.overlay && this.battle && !this.battle.pendingBlessings) {
        // 2a. 主动神通按钮：按下后可拖拽到战场精准瞄准，或轻点自动轰击敌群
        for (const sb of this.spellButtons || []) {
          if (!sb.disabled && x >= sb.x && x <= sb.x + sb.w && y >= sb.y && y <= sb.y + sb.h) {
            this.spellDrag = { artId: sb.artId, art: sb.art, x, y, startX: x, startY: y, moved: false };
            this._playSfx('select');
            return;
          }
        }

        const trayIdx = this._hitTraySlot(x, y);
        if (trayIdx >= 0) {
          if (this.selectedSource && this.selectedSource.kind === 'board') {
            this._tryBenchBoard(this.selectedSource.r, this.selectedSource.c, trayIdx);
            this._clearSelection();
            return;
          }
          const item = this.battle.sides.player.tray[trayIdx];
          if (item) {
            this.dragState = {
              kind: 'tray',
              idx: trayIdx,
              item,
              x,
              y,
              startX: x,
              startY: y,
              moved: false,
            };
            this._playSfx('select');
            return;
          }
        }

        const cellPos = this._hitPlayerGrid(x, y);
        if (cellPos) {
          const cell = this.battle.sides.player.grid[cellPos.r][cellPos.c];
          if (this.selectedSource) {
            if (this.selectedSource.kind === 'tray') {
              this._tryDropTray(this.selectedSource.idx, cellPos.r, cellPos.c);
              this._clearSelection();
              return;
            }
            if (this.selectedSource.kind === 'board') {
              if (this.selectedSource.r === cellPos.r && this.selectedSource.c === cellPos.c) {
                this._clearSelection();
                return;
              }
              this._tryMoveBoard(this.selectedSource.r, this.selectedSource.c, cellPos.r, cellPos.c);
              this._clearSelection();
              return;
            }
          }
          if (cell && !cell.isCampfire && (cell.kind === 'troop' || cell.kind === 'hero')) {
            const item =
              cell.kind === 'troop'
                ? { kind: 'troop', troopId: cell.troopId, copies: cell.copies || 1, level: cell.level || 1 }
                : { kind: 'hero', heroId: cell.heroId, copies: cell.copies || 1, level: cell.level || 1 };
            this.dragState = {
              kind: 'board',
              r: cellPos.r,
              c: cellPos.c,
              item,
              x,
              y,
              startX: x,
              startY: y,
              moved: false,
            };
            this._playSfx('select');
            return;
          }
        }
      }

      // 3. 装备库中（无弹层）：检测武器卡片拖拽到封神武将身上
      if (this.screen === 'warehouse' && !this.overlay) {
        const wHit = this._hitWarehouseWeapon(x, y);
        if (wHit) {
          this.dragState = {
            kind: 'weapon',
            weaponId: wHit.id,
            x,
            y,
            startX: x,
            startY: y,
            moved: false,
          };
          this._playSfx('select');
          return;
        }
      }

      // 4. 按钮命中（逆序，优先弹层按钮）
      for (let i = this.buttons.length - 1; i >= 0; i--) {
        const b = this.buttons[i];
        if (b.disabled) continue;
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          this._playSfx('click');
          if (b.onClick) b.onClick(x, y);
          return;
        }
      }
      return;
    }

    if (type === 'move') {
      if (this.spellDrag) {
        this.spellDrag.x = x;
        this.spellDrag.y = y;
        if (Math.hypot(x - this.spellDrag.startX, y - this.spellDrag.startY) > 12) {
          this.spellDrag.moved = true;
        }
        return;
      }
      if (this.dragState) {
        this.dragState.x = x;
        this.dragState.y = y;
        if (Math.hypot(x - this.dragState.startX, y - this.dragState.startY) > 10) {
          this.dragState.moved = true;
        }
      }
      return;
    }

    if (type === 'up') {
      if (this.spellDrag) {
        const sd = this.spellDrag;
        this.spellDrag = null;
        if (this.battle && this.screen === 'playing') {
          const inArena = sd.moved && y >= this.layout.fieldTop - 20 && y <= this.layout.fieldBottom + 24;
          const tx = inArena ? Math.max(40, Math.min(ARENA_W - 40, x)) : null;
          const ty = inArena ? Math.max(24, Math.min(ARENA_H - 24, this.screenToArenaY(y))) : null;
          const res = this.battle.castDivineArt('player', sd.artId, tx, ty);
          if (!res.ok) this._playSfx('invalid');
        }
        return;
      }
      if (!this.dragState) return;
      const d = this.dragState;
      this.dragState = null;

      if (d.kind === 'tray' && this.battle && this.screen === 'playing') {
        const cellPos = this._hitPlayerGrid(x, y);
        if (cellPos) {
          this._tryDropTray(d.idx, cellPos.r, cellPos.c);
          this._clearSelection();
        } else if (!d.moved) {
          // 3.0 极速单手体验：轻点手牌直接智能合成升星或优选共鸣格上阵！
          const smart = this.battle.smartDeployTray('player', d.idx);
          if (!smart.ok) {
            this.selectedSource = { kind: 'tray', idx: d.idx };
            this.selectedTrayIdx = d.idx;
            if (smart.reason) this.showToast(smart.reason, '#FFBEB8');
          } else {
            this._clearSelection();
          }
        }
      } else if (d.kind === 'board' && this.battle && this.screen === 'playing') {
        const cellPos = this._hitPlayerGrid(x, y);
        const trayIdx = this._hitTraySlot(x, y);
        if (trayIdx >= 0) {
          this._tryBenchBoard(d.r, d.c, trayIdx);
          this._clearSelection();
        } else if (cellPos && (cellPos.r !== d.r || cellPos.c !== d.c)) {
          this._tryMoveBoard(d.r, d.c, cellPos.r, cellPos.c);
          this._clearSelection();
        } else if (!d.moved) {
          this.selectedSource = { kind: 'board', r: d.r, c: d.c };
          this.selectedTrayIdx = -1;
        }
      } else if (d.kind === 'weapon' && this.screen === 'warehouse') {
        const heroHit = this._hitWarehouseHero(x, y);
        if (d.moved && heroHit) {
          const res = equipWeaponToHero(this.save, heroHit.id, d.weaponId);
          if (res.ok) {
            this.persist();
            this._playSfx('merge', 3);
            this.showToast(`${heroHit.name} 已装备【${WEAPON_MAP[d.weaponId].name}】！`);
          }
        } else if (!d.moved) {
          this.detailWeaponId = d.weaponId;
          this.overlay = 'weaponDetail';
        }
      }
    }
  }

  _clearSelection() {
    this.selectedSource = null;
    this.selectedTrayIdx = -1;
  }

  _tryDropTray(trayIdx, r, c) {
    if (!this.battle) return;
    const res = this.battle.dropTrayItem('player', trayIdx, r, c);
    if (!res.ok) {
      this._playSfx('invalid');
      if (res.reason) this.showToast(res.reason, '#FFBEB8');
    }
  }

  _tryMoveBoard(r1, c1, r2, c2) {
    if (!this.battle) return;
    const res = this.battle.moveBoardItem('player', r1, c1, r2, c2);
    if (!res.ok) {
      this._playSfx('invalid');
      if (res.reason) this.showToast(res.reason, '#FFBEB8');
    }
  }

  _tryBenchBoard(r, c, trayIdx) {
    if (!this.battle) return;
    const res = this.battle.benchBoardItem('player', r, c, trayIdx);
    if (!res.ok) {
      this._playSfx('invalid');
      if (res.reason) this.showToast(res.reason, '#FFBEB8');
    }
  }

  _hitTraySlot(x, y) {
    const { trayX0, trayY, traySize, trayGap } = this.layout;
    for (let i = 0; i < 5; i++) {
      const sx = trayX0 + i * (traySize + trayGap);
      if (x >= sx && x <= sx + traySize && y >= trayY && y <= trayY + traySize) return i;
    }
    return -1;
  }

  _hitPlayerGrid(x, y) {
    const g = this.layout.playerGrid;
    const gap = g.gap || 0;
    const rx = x - g.x0;
    const ry = y - g.y0;
    if (rx < 0 || ry < 0) return null;
    const c = Math.floor(rx / (g.cellW + gap));
    const r = Math.floor(ry / (g.cellH + gap));
    if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) return { r, c };
    return null;
  }

  _hitWarehouseWeapon(x, y) {
    const list = getSortedOwnedWeapons(this.save);
    const start = this.warehousePage * WEAPONS_PER_PAGE;
    const pageItems = list.slice(start, start + WEAPONS_PER_PAGE);
    const g = this.getWarehouseGridGeometry();
    for (let i = 0; i < pageItems.length; i++) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const cx = g.x0 + c * (g.cardW + g.gapX);
      const cy = g.topY + r * (g.cardH + g.gapY);
      if (x >= cx && x <= cx + g.cardW && y >= cy && y <= cy + g.cardH) {
        return pageItems[i];
      }
    }
    return null;
  }

  _hitWarehouseHero(x, y) {
    const g = this.getWarehouseGridGeometry();
    for (let i = 0; i < HEROES.length; i++) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const cx = g.heroX0 + c * (g.heroCardW + g.heroGapX);
      const cy = g.heroGridY + r * (g.heroCardH + g.heroGapY);
      if (x >= cx && x <= cx + g.heroCardW && y >= cy && y <= cy + g.heroCardH) {
        return HEROES[i];
      }
    }
    return null;
  }

  _addBtn(x, y, w, h, label, onClick, disabled = false) {
    this.buttons.push({ x, y, w, h, label, onClick, disabled });
  }

  // ---------- 渲染总控 ----------
  render() {
    const ctx = this.ctx;
    if (!ctx) return;
    this.buttons = [];

    ctx.save();
    const scale = this.bw / W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    if (this.screen === 'home') {
      this._renderHome(ctx);
    } else if (this.screen === 'matchmaking') {
      this._renderMatchmaking(ctx);
    } else if (this.screen === 'playing') {
      ctx.save();
      const sx = this.vfx.shakeX + (this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag : 0);
      const sy = this.vfx.shakeY + (this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag : 0);
      if (sx || sy) ctx.translate(sx, sy);
      this._renderPlaying(ctx);
      ctx.restore();
      this.vfx.renderScreenOverlay(ctx, this.H, drawHeroAvatar);
    } else if (this.screen === 'warehouse') {
      this._renderWarehouse(ctx);
    }

    // 弹层渲染（弹层打开时屏蔽底层按钮命中，防止点穿）
    if (this.overlay) {
      this.buttons = [];
      if (this.overlay === 'result') this._renderResultModal(ctx);
      else if (this.overlay === 'shop') this._renderShopModal(ctx);
      else if (this.overlay === 'armory') this._renderArmoryModal(ctx);
      else if (this.overlay === 'weaponDetail') this._renderWeaponDetailModal(ctx);
      else if (this.overlay === 'recycle') this._renderRecycleModal(ctx);
      else if (this.overlay === 'leaderboard') this._renderLeaderboardModal(ctx);
      else if (this.overlay === 'settings') this._renderSettingsModal(ctx);
      else if (this.overlay === 'gacha') this._renderGachaModal(ctx);
      else if (this.overlay === 'mall') this._renderMallModal(ctx);
      else if (this.overlay === 'firstCharge') this._renderFirstChargeModal(ctx);
      else if (this.overlay === 'signin') this._renderSignInModal(ctx);
      else if (this.overlay === 'quest') this._renderQuestModal(ctx);
      else if (this.overlay === 'idle') this._renderIdleModal(ctx);
      else if (this.overlay === 'welfare') this._renderWelfareModal(ctx);
      else if (this.overlay === 'checkout') this._renderCheckoutModal(ctx);
      else if (this.overlay === 'revenue') this._renderRevenueModal(ctx);
    }

    // 最高层级：内置激励视频演示播放器
    if (this.adOverlay) {
      this.buttons = [];
      this._renderAdPreviewModal(ctx);
    }

    // 全局粒子与提示飘条（天命三选一弹出期间隐藏飘条保持画面纯净）
    this._renderParticles(ctx);
    if (!(this.screen === 'playing' && this.battle && this.battle.pendingBlessings)) {
      this._renderToast(ctx);
    }

    ctx.restore();
  }

  // ---------- 1. 首页大厅 3.0（委托至 src/ui3.js） ----------
  _renderHome(ctx) {
    renderHome3(this, ctx);
  }

  _renderWelfareModal(ctx) {
    renderWelfareModal3(this, ctx);
  }

  _renderHomeLegacyUnused(ctx) {
    const H = this.H;
    const badges = getHomeBadges(this.save);
    const vip = isVipActive(this.save);
    const idleSt = getIdleTreasuryStatus(this.save);
    const power = computeCombatPower(this.save);

    drawHomeLandscape(ctx, H, this.time);

    // ===== 顶栏：鎏金头像 + 金币 + 仙玉 + 体力 + 设置 =====
    drawLacquerCapsule(ctx, 12, 13, 44, 44, {
      radius: 13,
      border: this.save.goldFrame || vip ? '#FFE066' : '#E5B44C',
      bgTop: '#24384C',
      bgBot: '#0F1B28',
    });
    const showHeroId = this.save.showcaseHeroId || 'nezha';
    drawHeroAvatar(ctx, showHeroId, 34, 35, 17);
    if (vip) {
      drawPillBadge(ctx, 14, 50, 40, 14, 'VIP', {
        bg: '#F5C445',
        border: '#FFF7CC',
        textColor: '#3A1C04',
        fontSize: 9,
      });
    }

    // 金币胶囊
    drawLacquerCapsule(ctx, 62, 18, 92, 32, { border: 'rgba(245, 200, 96, 0.65)' });
    drawCoinIcon(ctx, 77, 34, 10);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.save.coins), 92, 34.5);

    // 仙玉胶囊（点击直达仙玉商城）
    drawLacquerCapsule(ctx, 160, 18, 106, 32, { border: 'rgba(76, 232, 224, 0.68)' });
    drawJadeIcon(ctx, 175, 34, 10);
    ctx.fillStyle = '#D8FFFF';
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.fillText(String(this.save.jade || 0), 190, 34.5);
    circle(ctx, 251, 34, 9.5, '#1AA8B8');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('+', 251, 34.5);
    this._addBtn(160, 15, 106, 38, '仙玉充值', () => {
      this.overlay = 'mall';
    });

    // 体力胶囊（点击 + 看广告/免广领 +15 体力，满体力自动提示）
    drawLacquerCapsule(ctx, 272, 18, 114, 32, { border: 'rgba(94, 227, 159, 0.58)' });
    drawStaminaIcon(ctx, 287, 34, 9.5);
    ctx.fillStyle = '#E6FFF0';
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${this.save.stamina}/${MAX_STAMINA}`, 301, 34.5);
    circle(ctx, 371, 34, 9.5, '#1E9E62');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('+', 371, 34.5);
    this._addBtn(352, 14, 38, 40, '补充体力', () => {
      if (this.save.stamina >= MAX_STAMINA) {
        this.showToast('体力已满（30/30），快去出征吧！');
        return;
      }
      this.runRewardedAd('stamina_refill', () => {
        this.save.stamina = Math.min(MAX_STAMINA, this.save.stamina + 15);
        this.persist();
        this._playSfx('coin');
        this.showToast(`灵葫充能！体力恢复至 ${this.save.stamina}/${MAX_STAMINA}`);
      });
    });

    // 右上设置按钮（含收益与广告配置入口）
    drawLacquerMedallion(ctx, 444, 34, 18.5, { border: 'rgba(245, 200, 96, 0.78)' });
    drawGearIcon(ctx, 444, 34, 12.5);
    this._addBtn(422, 12, 46, 46, '设置', () => {
      this.overlay = 'settings';
    });

    // ===== 顶部荣耀题字 + 段位牌匾 + 总战力鎏金铭牌 =====
    const rank = getRankByStars(this.save.stars);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 32px ${FONT_CALLI}`;
    const titleG = ctx.createLinearGradient(0, 68, 0, 102);
    titleG.addColorStop(0, '#FFF8D6');
    titleG.addColorStop(0.55, '#F5C445');
    titleG.addColorStop(1, '#C87816');
    strokeTextBold(ctx, '封神小将', W / 2 - 12, 86, titleG, 'rgba(14, 22, 34, 0.94)', 4.5);
    drawSealStamp(ctx, W / 2 + 72, 84, '封', 19);
    ctx.restore();

    drawRankCrest(ctx, W / 2, 131, rank, this.save.stars);

    // 战力铭牌（与上方 ★x3 胶囊拉开清晰间距，杜绝重叠）
    const pwrW = 152;
    drawLacquerCapsule(ctx, W / 2 - pwrW / 2, 190, pwrW, 26, {
      radius: 13,
      border: '#F5CB5C',
      bgTop: 'rgba(48, 28, 16, 0.92)',
      bgBot: 'rgba(20, 14, 12, 0.95)',
    });
    ctx.font = `900 12.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE484';
    ctx.fillText(`总战力 · ${power.toLocaleString()}`, W / 2, 203.5);

    // ===== 左侧运营入口列：七日礼 / 封神令 / 聚宝盆 / 神通 =====
    const sideY0 = Math.max(230, Math.round(H * 0.275));
    const sideGap = Math.min(76, Math.max(64, Math.floor((H - sideY0 - 200) / 4)));
    const leftItems = [
      { kind: 'signin', label: '七日礼', btn: '七日签到', dot: badges.signin, cb: () => (this.overlay = 'signin') },
      { kind: 'quest', label: '封神令', btn: '每日历练', dot: badges.quest, cb: () => (this.overlay = 'quest') },
      {
        kind: 'idle',
        label: '聚宝盆',
        subNum: idleSt.coins > 0 ? `+${idleSt.coins}` : '',
        btn: '聚宝盆',
        dot: badges.idle,
        cb: () => (this.overlay = 'idle'),
      },
      { kind: 'art', label: '神通', btn: '神通商店', dot: false, cb: () => this.openShop(false) },
    ];
    leftItems.forEach((it, idx) => {
      const cx = 38;
      const cy = sideY0 + idx * sideGap;
      drawLacquerMedallion(ctx, cx, cy, 20, {
        border: it.dot ? '#FFE066' : 'rgba(229, 180, 76, 0.72)',
        bgTop: '#24384B',
        bgBot: '#101B26',
      });
      if (it.kind === 'art') drawDivineArtIcon(ctx, DIVINE_ART_MAP.fengshenzhujian, cx, cy, 14.5);
      else drawLobbyIcon(ctx, it.kind, cx, cy, 14.5, this.time);
      if (it.subNum) {
        drawPillBadge(ctx, cx - 26, cy - 27, 42, 14, it.subNum, {
          bg: '#C97810',
          border: '#FFF0A0',
          textColor: '#FFFDF0',
          fontSize: 9,
        });
      }
      if (it.dot) drawRedDot(ctx, cx + 16, cy - 15, this.time);
      drawPillBadge(ctx, cx - 29, cy + 23, 58, 17, it.label, {
        bg: 'rgba(12, 22, 34, 0.92)',
        border: 'rgba(242, 198, 94, 0.55)',
        textColor: '#FFF2C2',
        fontSize: 10,
      });
      this._addBtn(cx - 29, cy - 22, 58, 64, it.btn, it.cb);
    });

    // ===== 右侧变现入口列：首充¥6 / 仙玉商城 / 封神宝匣 / 分享有礼 =====
    const rightItems = [
      {
        kind: 'firstCharge',
        label: this.save.firstCharged ? (vip ? '月卡VIP' : '免广月卡') : '首充¥6',
        btn: this.save.firstCharged ? '特惠商城' : '首充豪礼',
        dot: badges.firstCharge || badges.vipDaily,
        hot: true,
        cb: () => (this.overlay = this.save.firstCharged ? 'mall' : 'firstCharge'),
      },
      { kind: 'mall', label: '仙玉商城', btn: '特惠商城入口', dot: badges.vipDaily, cb: () => (this.overlay = 'mall') },
      {
        kind: 'gacha',
        label: getFreeAdGachaLeft(this.save) > 0 ? '免费宝匣' : '封神宝匣',
        btn: '封神宝匣',
        dot: badges.gacha,
        cb: () => (this.overlay = 'gacha'),
      },
      {
        kind: 'share',
        label: '分享领玉',
        btn: '分享有礼',
        dot: false,
        cb: () => this.shareForReward(),
      },
    ];
    rightItems.forEach((it, idx) => {
      const cx = W - 38;
      const cy = sideY0 + idx * sideGap;
      drawLacquerMedallion(ctx, cx, cy, 20, {
        border: it.hot ? '#FF8055' : it.dot ? '#FFE066' : 'rgba(229, 180, 76, 0.72)',
        bgTop: it.hot ? '#5E1E18' : '#24384B',
        bgBot: it.hot ? '#2C0D0C' : '#101B26',
      });
      drawLobbyIcon(ctx, it.kind, cx, cy, 14.5, this.time);
      if (it.dot) drawRedDot(ctx, cx + 16, cy - 15, this.time);
      drawPillBadge(ctx, cx - 31, cy + 23, 62, 17, it.label, {
        bg: it.hot ? 'rgba(168, 36, 24, 0.94)' : 'rgba(12, 22, 34, 0.92)',
        border: it.hot ? '#FFE07A' : 'rgba(242, 198, 94, 0.55)',
        textColor: '#FFF5D0',
        fontSize: 10,
      });
      this._addBtn(cx - 31, cy - 22, 62, 64, it.btn, it.cb);
    });

    // ===== 中央玉台：互动全身 Q 版封神神将展示（视觉重心下沉衔接开始按钮，消除中下部留白） =====
    const heroObj = HERO_MAP[showHeroId] || HEROES[0];
    const eqWid = (this.save.heroLoadout && this.save.heroLoadout[heroObj.id]) || heroObj.signatureWeapon;
    const eqWeapon = WEAPON_MAP[eqWid] || WEAPON_MAP.huojianqiang;
    const eqLv = (this.save.weapons[eqWid] && this.save.weapons[eqWid].level) || 1;
    const stageY = Math.round(H * 0.53);

    drawShowcaseHero(ctx, heroObj.id, W / 2, stageY, this.time, {
      speech: this.heroSpeech,
      flourish: this.heroFlourish,
      weaponId: eqWid,
    });
    // 点击中央英雄触发互动动作与霸气台词
    this._addBtn(W / 2 - 74, stageY - 82, 148, 140, '互动神将', () => {
      this.heroFlourish = 1;
      this.heroSpeech = heroObj.quote;
      this.heroSpeechTimer = 2.6;
      this._playSfx('weaponProc');
      this.spawnInkBurst(W / 2, stageY - 12, heroObj.accent || '#FFE066', 14);
    });

    // 左右切换展示武将小箭头
    for (const dir of [-1, 1]) {
      const ax = W / 2 + dir * 116;
      const ay = stageY + 12;
      drawLacquerMedallion(ctx, ax, ay, 14, { border: 'rgba(245, 200, 96, 0.55)' });
      ctx.fillStyle = '#FFF0B8';
      ctx.font = `900 13px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dir < 0 ? '◀' : '▶', ax, ay + 0.5);
      this._addBtn(ax - 18, ay - 18, 36, 36, dir < 0 ? '上一神将' : '下一神将', () => {
        const idx = HEROES.findIndex((h) => h.id === heroObj.id);
        const next = HEROES[(idx + dir + HEROES.length) % HEROES.length];
        this.save.showcaseHeroId = next.id;
        this.heroFlourish = 0.7;
        this.heroSpeech = `${next.name}听令！`;
        this.heroSpeechTimer = 1.8;
        this.persist();
      });
    }

    // 玉台下方英雄名号与神兵标签（紧贴玉台前缘，自然衔接下方开始征战）
    const plateY = Math.round(H * 0.665);
    drawLacquerCapsule(ctx, W / 2 - 114, plateY, 228, 28, {
      radius: 14,
      border: 'rgba(245, 200, 96, 0.72)',
      bgTop: 'rgba(18, 30, 44, 0.92)',
      bgBot: 'rgba(10, 18, 28, 0.96)',
    });
    ctx.font = `900 13.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF4C4';
    ctx.fillText(`${heroObj.name} · ${eqWeapon.name} Lv.${eqLv}`, W / 2, plateY + 14.5);

    // ===== 底部炽金卷轴主 CTA「开始游戏」 + 3栏现代底部导航坞 =====
    const ctaY = H - 176;
    const btnW = 228;
    const btnH = 56;
    const btnX = Math.round(W / 2 - btnW / 2);
    drawCloudScrollButton(ctx, btnX, ctaY, btnW, btnH, '开始游戏', {
      bgTop: '#E59A20',
      bgMid: '#C84E14',
      bgBot: '#8A1C10',
      fontSize: 27,
      sheenTime: this.time,
    });
    this._addBtn(btnX - 10, ctaY, btnW + 20, btnH, '开始游戏', () => this.startMatchmaking());

    // 体力消耗微章紧嵌于主按钮下沿，视觉一体化
    const costW = 92;
    const costY = ctaY + btnH - 4;
    drawLacquerCapsule(ctx, W / 2 - costW / 2, costY, costW, 22, {
      border: '#FFE07A',
      bgTop: '#162836',
      bgBot: '#0C1722',
    });
    drawStaminaIcon(ctx, W / 2 - 20, costY + 11, 7.8);
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E6FFF0';
    ctx.fillText(`消耗 x${ENTRY_STAMINA_COST}`, W / 2 - 8, costY + 11.5);

    // 底部 3 栏商业导航坞（统一圆角金边图标徽框）
    const navY = H - 78;
    const dockW = 140;
    const dockH = 64;
    const docks = [
      {
        x: 16,
        title: '排行榜',
        sub: '全服争霸',
        btn: '排行榜',
        dot: false,
        drawIcon: (ix, iy) => {
          fillRR(ctx, ix - 15, iy - 14, 30, 28, 8, '#C93428');
          strokeRR(ctx, ix - 15, iy - 14, 30, 28, 8, '#FFE07A', 1.3);
          drawStar(ctx, ix, iy, 8.5, 4, 5);
          ctx.fillStyle = '#FFF2A0';
          ctx.fill();
        },
        cb: () => (this.overlay = 'leaderboard'),
      },
      {
        x: 170,
        title: '封神宝匣',
        sub: '十连必史诗',
        btn: '封神宝匣底部',
        dot: badges.gacha,
        accent: true,
        drawIcon: (ix, iy) => {
          fillRR(ctx, ix - 15, iy - 14, 30, 28, 8, '#5A2216');
          strokeRR(ctx, ix - 15, iy - 14, 30, 28, 8, '#FFE07A', 1.3);
          drawChestIcon(ctx, ix, iy + 1, 11.5);
        },
        cb: () => (this.overlay = 'gacha'),
      },
      {
        x: 324,
        title: '武器背包',
        sub: '神兵升阶',
        btn: '武器背包',
        dot: badges.warehouse,
        drawIcon: (ix, iy) => {
          fillRR(ctx, ix - 15, iy - 14, 30, 28, 8, '#1B364B');
          strokeRR(ctx, ix - 15, iy - 14, 30, 28, 8, '#FFE07A', 1.3);
          drawWeaponArt(ctx, 'huojianqiang', ix, iy, 28);
        },
        cb: () => this.openWarehouse(),
      },
    ];

    for (const d of docks) {
      drawLacquerCapsule(ctx, d.x, navY, dockW, dockH, {
        radius: 14,
        border: d.accent ? '#FFE066' : 'rgba(229, 180, 76, 0.68)',
        bgTop: d.accent ? 'rgba(68, 34, 20, 0.94)' : 'rgba(24, 38, 52, 0.92)',
        bgBot: d.accent ? 'rgba(30, 14, 12, 0.96)' : 'rgba(12, 20, 30, 0.95)',
      });
      drawCornerFiligree(ctx, d.x, navY, dockW, dockH, 6, 'rgba(245, 200, 96, 0.45)', 5);
      d.drawIcon(d.x + 28, navY + dockH / 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `900 14px ${FONT_SANS}`;
      drawCleanText(ctx, d.title, d.x + 52, navY + 23, '#FFF5D0', 'rgba(8, 12, 18, 0.85)', 1);
      ctx.font = `700 10.5px ${FONT_SANS}`;
      ctx.fillStyle = d.accent ? '#FFE07A' : '#8EB4C4';
      ctx.fillText(d.sub, d.x + 52, navY + 43);
      if (d.dot) drawRedDot(ctx, d.x + dockW - 10, navY + 10, this.time);
      this._addBtn(d.x, navY, dockW, dockH, d.btn, d.cb);
    }
  }

  // ---------- 2. 匹配成功过场 ----------
  _renderMatchmaking(ctx) {
    const H = this.H;
    const m = this.matchmaking;
    drawMatchmakingBg(ctx, H, this.time);
    if (!m) return;

    // 右上：敌方名片（磨砂墨漆鎏金卡）
    const opp = m.opponent;
    drawLacquerCapsule(ctx, 198, H * 0.19, 258, 88, {
      radius: 16,
      border: 'rgba(130, 222, 232, 0.72)',
      bgTop: 'rgba(22, 46, 54, 0.88)',
      bgBot: 'rgba(12, 24, 30, 0.92)',
    });
    drawCornerFiligree(ctx, 198, H * 0.19, 258, 88, 8, 'rgba(130, 222, 232, 0.45)', 6);
    drawLacquerMedallion(ctx, 412, H * 0.19 + 44, 32, { border: '#9AE6EC' });
    drawHeroAvatar(ctx, opp.heroId, 412, H * 0.19 + 44, 28);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = `900 21px ${FONT_CALLI}`;
    drawCleanText(ctx, opp.rankName, 368, H * 0.19 + 29, '#FFF0B8', 'rgba(8, 14, 18, 0.8)', 1.4);
    ctx.font = `700 14.5px ${FONT_SANS}`;
    ctx.fillStyle = '#E4F4F6';
    ctx.fillText(`${opp.name} · 胜率 ${opp.winRate}%`, 368, H * 0.19 + 58);

    // 左下：我方名片（磨砂墨漆朱金卡）
    drawLacquerCapsule(ctx, 24, H * 0.68, 258, 88, {
      radius: 16,
      border: 'rgba(242, 196, 102, 0.76)',
      bgTop: 'rgba(56, 26, 22, 0.88)',
      bgBot: 'rgba(24, 12, 12, 0.92)',
    });
    drawCornerFiligree(ctx, 24, H * 0.68, 258, 88, 8, 'rgba(242, 196, 102, 0.45)', 6);
    drawLacquerMedallion(ctx, 68, H * 0.68 + 44, 32, { border: '#F5CB69' });
    drawHeroAvatar(ctx, 'nezha', 68, H * 0.68 + 44, 28);
    ctx.textAlign = 'left';
    ctx.font = `900 21px ${FONT_CALLI}`;
    drawCleanText(ctx, m.playerRank.name, 112, H * 0.68 + 29, '#FFF0B8', 'rgba(18, 8, 6, 0.8)', 1.4);
    ctx.font = `700 14.5px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF2DF';
    ctx.fillText(`${this.save.playerName} · 胜率 ${m.playerWinRate}%`, 112, H * 0.68 + 58);
  }

  // ---------- 3. 实时战斗画面 3.0（委托至 src/ui3.js） ----------
  _renderPlaying(ctx) {
    renderPlaying3(this, ctx);
  }

  _renderPlayingLegacyUnused(ctx) {
    const H = this.H;
    const b = this.battle;
    if (!b) return;
    drawBattlefieldBg(ctx, H, this.time);

    const metrics = this._getDynamicArenaMetrics();

    // 左上磨砂墨漆倒计时胶囊 + 圆形设置徽章 + 1x/2x 战斗加速切换
    const mins = Math.floor(b.timeLeft / 60);
    const secs = Math.floor(b.timeLeft % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    drawLacquerCapsule(ctx, 8, 28, 62, 24, {
      border: 'rgba(245, 200, 96, 0.72)',
    });
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF2B2';
    ctx.fillText(timeStr, 39, 40.5);

    drawLacquerMedallion(ctx, 26, 76, 16, { border: 'rgba(229, 180, 76, 0.72)' });
    drawGearIcon(ctx, 26, 76, 11);
    this._addBtn(8, 58, 36, 36, '设置', () => {
      this.overlay = 'settings';
    });

    // 1x / 2x 战斗加速按钮（内嵌 ▶ 标识，杜绝压边悬浮贴纸）
    const isFast = this.battleSpeed >= 2;
    const speedNeedAd = !this.speedUnlockedMatch && !isVipActive(this.save);
    drawLacquerCapsule(ctx, 8, 98, 66, 26, {
      radius: 13,
      border: isFast ? '#FFE066' : 'rgba(92, 232, 212, 0.65)',
      bgTop: isFast ? '#6E3C0E' : '#1A2D3C',
      bgBot: isFast ? '#3E1E06' : '#0E1A24',
    });
    ctx.font = `900 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = isFast ? '#FFF09E' : '#C8F8FF';
    ctx.fillText(isFast ? '⚡ 2×速' : speedNeedAd ? '▶ 2×速' : '1× 战速', 41, 111.5);
    this._addBtn(6, 95, 70, 32, '战斗加速', () => {
      if (this.speedUnlockedMatch || isVipActive(this.save)) {
        this.battleSpeed = this.battleSpeed >= 2 ? 1 : 2;
        this.showToast(`已切换为 ${this.battleSpeed}× 战速`);
      } else {
        this.runRewardedAd('battle_speed', () => {
          this.speedUnlockedMatch = true;
          this.battleSpeed = 2;
          this.showToast('本局已开启 ⚡2× 疾速激战！', '#FFE88A');
        });
      }
    });

    // 右上角：天赐仙桃激励补给按钮（内嵌 ▶ 标识，清爽不压边框）
    const boostLeft = Math.max(0, (b.maxSpiritBoosts || 2) - (b.spiritBoostUsed || 0));
    if (boostLeft > 0) {
      const bx = W - 74;
      const by = 28;
      drawLacquerCapsule(ctx, bx, by, 66, 46, {
        radius: 12,
        border: '#FFE066',
        bgTop: 'rgba(54, 28, 22, 0.92)',
        bgBot: 'rgba(26, 12, 12, 0.95)',
      });
      drawPeachIcon(ctx, bx + 16, by + 16, 9.5);
      ctx.font = `900 12px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFE88A';
      ctx.fillText('+25', bx + 28, by + 17);
      ctx.font = `800 9.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#D8FFF0';
      ctx.fillText(`${isVipActive(this.save) ? '免' : '▶'}仙桃${boostLeft}/2`, bx + 33, by + 36);
      this._addBtn(bx - 2, by - 2, 70, 50, '天赐仙桃', () => {
        this.runRewardedAd('battle_spirit', () => {
          const r = b.grantBonusSpirit('player', 25);
          if (r.ok) {
            this._playSfx('coin');
            this.showToast('天赐仙桃降临！灵力 +25！', '#72F7B6');
          }
        });
      });
    }

    // 绝境天兵救援按钮（残血 <= 35% 触发：回血 35% + 急召哪吒）
    if (b.crisisRescueAvailable && !b.crisisRescueUsed) {
      const rx = W - 122;
      const ry = 82;
      const pulse = 0.8 + Math.sin(this.time * 8) * 0.2;
      drawLacquerCapsule(ctx, rx, ry, 114, 34, {
        radius: 12,
        border: `rgba(255, 224, 102, ${pulse})`,
        bgTop: '#C92C22',
        bgBot: '#7A1412',
      });
      ctx.font = `900 11.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFF7D0';
      ctx.fillText('⚡绝境天兵救驾', rx + 52, ry + 17.5);
      drawAdBadge(ctx, rx + 104, ry + 4, isVipActive(this.save));
      this._addBtn(rx, ry, 116, 36, '绝境天兵', () => {
        this.runRewardedAd('battle_rescue', () => {
          const r = b.triggerCrisisRescue();
          if (r.ok) {
            this.showToast(`天兵降临！主营回血 +${r.healAmt}，哪吒杀入敌阵！`, '#FFE88A');
          }
        });
      });
    }

    // 实战连斩飘徽（>= 2 连斩激活）
    if (b.comboCount >= 2) {
      const cy = 126;
      const cw = 96;
      drawLacquerCapsule(ctx, W - cw - 8, cy, cw, 26, {
        radius: 13,
        border: '#FF8A4C',
        bgTop: 'rgba(130, 32, 16, 0.9)',
        bgBot: 'rgba(64, 14, 10, 0.92)',
      });
      ctx.font = `900 12.5px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFE87A';
      ctx.fillText(`🔥 连斩 ×${b.comboCount}`, W - cw / 2 - 8, cy + 13.5);
    }

    // 敌方 7×4 2.5D 城墙基地 + 紧贴前排朱红血条
    drawBaseGrid(ctx, b.sides.enemy, this.layout.enemyGrid, { t: this.time });
    drawBaseHpBar(
      ctx,
      metrics.enemyHpX,
      metrics.enemyHpY,
      metrics.enemyHpW,
      metrics.hpH || 17,
      b.sides.enemy.hp,
      b.sides.enemy.maxHp,
      false
    );

    // 玩家 7×4 2.5D 城墙基地 + 紧贴前排翡翠绿血条（含托盘/棋盘拖拽与单手点选预览）
    const activeDragItem =
      this.dragState && (this.dragState.kind === 'tray' || this.dragState.kind === 'board')
        ? this.dragState.item
        : this.selectedSource && this.selectedSource.kind === 'tray'
        ? b.sides.player.tray[this.selectedSource.idx]
        : null;
    const draggingSource =
      this.dragState && this.dragState.kind === 'board'
        ? { kind: 'board', r: this.dragState.r, c: this.dragState.c }
        : null;

    let hoverCell = null;
    if (this.dragState && this.dragState.kind === 'tray') {
      const hit = this._hitPlayerGrid(this.dragState.x, this.dragState.y);
      if (hit) {
        hoverCell = {
          r: hit.r,
          c: hit.c,
          check: b.canDropTrayItem('player', this.dragState.idx, hit.r, hit.c),
        };
      }
    } else if (this.dragState && this.dragState.kind === 'board') {
      const hit = this._hitPlayerGrid(this.dragState.x, this.dragState.y);
      if (hit && (hit.r !== this.dragState.r || hit.c !== this.dragState.c)) {
        hoverCell = {
          r: hit.r,
          c: hit.c,
          check: b.canMoveBoardItem('player', this.dragState.r, this.dragState.c, hit.r, hit.c),
        };
      }
    }
    const expandable =
      activeDragItem && activeDragItem.kind === 'shovel' ? b.getExpandableCells('player') : [];

    drawBaseHpBar(
      ctx,
      metrics.playerHpX,
      metrics.playerHpY,
      metrics.playerHpW,
      metrics.hpH || 17,
      b.sides.player.hp,
      b.sides.player.maxHp,
      true
    );
    drawBaseGrid(ctx, b.sides.player, this.layout.playerGrid, {
      draggingItem: activeDragItem,
      draggingSource,
      selectedSource: this.selectedSource,
      hoverCell,
      expandable,
      t: this.time,
    });

    // 战场中景：骑马巡逻主将（紧贴双方营门巡弋）
    for (const sideName of ['enemy', 'player']) {
      const cmd = b.sides[sideName].commander;
      drawCommander(
        ctx,
        sideName,
        cmd.x,
        this.arenaToScreenY(cmd.y),
        cmd.dir,
        cmd.phase,
        cmd.speechTimer > 0 ? cmd.speech : null
      );
    }

    // 战场单位（按 y 排序营造纵深，同时记录武将名牌禁区以防飘字遮挡）
    const sortedUnits = [...b.units].sort((u1, u2) => u1.y - u2.y);
    const heroNameZones = [];
    for (const u of sortedUnits) {
      const sy = this.arenaToScreenY(u.y);
      if (u.isHero) {
        drawBattleHero(ctx, u, u.x, sy, this.time);
        heroNameZones.push({ x: u.x, y: sy - 36 });
      } else {
        drawTroopUnit(ctx, u, u.x, sy, this.time);
      }
    }

    // 飞行弓箭/法宝弹道
    for (const p of b.projectiles) {
      const sy = this.arenaToScreenY(p.y);
      const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
      ctx.save();
      ctx.translate(p.x, sy);
      ctx.rotate(ang);
      if (p.fromHero) {
        circle(ctx, 0, 0, 6.2, p.color || '#FFE066');
        circle(ctx, -6, 0, 3.8, 'rgba(255, 244, 184, 0.72)');
        circle(ctx, -11, 0, 2.2, 'rgba(255, 210, 110, 0.38)');
      } else {
        const boltCol = p.side === 'player' ? '#7CE8FF' : '#FF7B6B';
        ctx.strokeStyle = boltCol;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(6, 0);
        ctx.stroke();
        ctx.fillStyle = '#FFF7CC';
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(3, -3.2);
        ctx.lineTo(3, 3.2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 战场特效（神通与神兵爆发）
    for (const ef of b.effects) {
      drawBattleEffect(ctx, ef, (ay) => this.arenaToScreenY(ay), this.time);
    }

    // 战场实时掉落武器标签
    for (const ld of b.lootDrops) {
      drawLootTag(ctx, ld, ld.x, this.arenaToScreenY(ld.y));
    }

    // 精致伤害飘字（自动错开堆叠 + 避让武将头顶名牌，渐隐不糊屏）
    const placedDmg = [];
    for (let idx = 0; idx < b.damageNums.length; idx++) {
      const d = b.damageNums[idx];
      let dx = d.x + ((idx % 3) - 1) * 6;
      let dy = this.arenaToScreenY(d.y);
      // 避开武将头顶名牌
      for (const hz of heroNameZones) {
        if (Math.abs(dx - hz.x) < 30 && Math.abs(dy - hz.y) < 15) {
          dx += dx >= hz.x ? 26 : -26;
          dy -= 8;
        }
      }
      // 轻度防同点叠字
      for (const prev of placedDmg) {
        if (Math.abs(dx - prev.x) < 16 && Math.abs(dy - prev.y) < 11) {
          dy -= 11;
          dx += idx % 2 === 0 ? 8 : -8;
        }
      }
      placedDmg.push({ x: dx, y: dy });

      const alpha = Math.max(0.15, Math.min(1, d.timer / 0.28));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${d.crit ? 15.5 : 11.5}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      strokeTextBold(
        ctx,
        d.crit ? `⚡${d.val}` : String(d.val),
        dx,
        dy,
        d.crit ? '#FFE866' : '#FFFFFF',
        d.side === 'player' ? 'rgba(38, 18, 6, 0.92)' : 'rgba(72, 12, 16, 0.92)',
        2.6
      );
      ctx.restore();
    }

    // 左侧竖排墨漆鎏金玉牌：当前活跃封神神兵（置于左留白处不遮挡 7×4 城墙）
    const callout = b.sides.player.lastWeaponCallout || '火尖枪';
    ctx.save();
    const chars = [...callout];
    const startY = Math.round((metrics.fieldTop + metrics.fieldBottom) / 2 - (chars.length * 17) / 2);
    const tagH = chars.length * 17 + 16;
    drawLacquerCapsule(ctx, 6, startY - 12, 26, tagH, {
      radius: 9,
      border: 'rgba(229, 180, 76, 0.65)',
      bgTop: 'rgba(26, 38, 48, 0.86)',
      bgBot: 'rgba(13, 21, 28, 0.9)',
    });
    circle(ctx, 19, startY - 5, 2.2, '#F2C65E');
    ctx.font = `800 13.5px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF3C8';
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 19, startY + idx * 17 + 5);
    });
    ctx.restore();

    // 底部：灵力桃 + 5 槽备战手牌 + 底部停靠主动神通 + 召唤按钮
    this._renderBattleControls(ctx, b);

    // 新手首局轻量悬浮指引（首次拖放后自动隐藏，不遮挡操作）
    if (!this.save.guideDone && b.elapsed < 10) {
      const gy = this.layout.trayY - 38;
      drawLacquerCapsule(ctx, 34, gy, W - 68, 26, {
        radius: 13,
        border: '#FFE066',
        bgTop: 'rgba(18, 34, 48, 0.92)',
        bgBot: 'rgba(10, 20, 30, 0.94)',
      });
      ctx.font = `800 11.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFF3BE';
      ctx.fillText('👆 拖动下方兵牌/铁锹安营扩地，同类合并升阶，横排【哪+吒】封神合体！', W / 2, gy + 13.5);
    }

    // 封神登场横幅
    if (b.heroBanner) {
      drawHeroBanner(ctx, b.heroBanner, H);
    }

    // 拖拽中的浮动棋子（手牌或棋盘棋子）
    if (this.dragState && (this.dragState.kind === 'tray' || this.dragState.kind === 'board')) {
      this._drawTrayItemGraphic(
        ctx,
        this.dragState.item,
        this.dragState.x - 27,
        this.dragState.y - 27,
        54,
        true
      );
    }
  }

  _renderBattleControls(ctx, b) {
    const p = b.sides.player;
    const { trayX0, trayY, traySize, trayGap, summonBtn } = this.layout;

    // 底部统一磨砂墨漆操控坞背景条
    const dockX = 12;
    const dockY = trayY - 6;
    const dockW = W - 24;
    const dockH = traySize + 12;
    drawLacquerCapsule(ctx, dockX, dockY, dockW, dockH, {
      radius: 14,
      border: 'rgba(229, 180, 76, 0.42)',
      bgTop: 'rgba(22, 34, 44, 0.86)',
      bgBot: 'rgba(13, 21, 28, 0.9)',
    });

    // 左侧灵力仙桃墨金圆徽 + 清晰数字微章
    const peachX = 44;
    const peachY = trayY + traySize / 2;
    drawLacquerMedallion(ctx, peachX, peachY, 23, {
      border: '#F2C65E',
      bgTop: '#293A48',
      bgBot: '#141F28',
    });
    drawPeachIcon(ctx, peachX, peachY - 2, 16);
    drawPillBadge(ctx, peachX - 15, peachY + 11, 30, 16, String(Math.floor(p.spirit)), {
      bg: '#16232E',
      border: '#F5CB69',
      textColor: '#FFF1A8',
      fontSize: 11.5,
    });

    const draggingFromBoard = this.dragState && this.dragState.kind === 'board';
    const hoveredTrayIdx = draggingFromBoard ? this._hitTraySlot(this.dragState.x, this.dragState.y) : -1;

    // 5 格备战手牌区（玄金深玉格 + 可合体金光脉冲 + 拖回备战翡翠绿高亮）
    for (let i = 0; i < 5; i++) {
      const sx = trayX0 + i * (traySize + trayGap);
      const isSelected = this.selectedSource && this.selectedSource.kind === 'tray' && this.selectedSource.idx === i;
      const isDraggingThis = this.dragState && this.dragState.kind === 'tray' && this.dragState.idx === i;
      const item = p.tray[i];
      const hasPartner = item && item.kind === 'heroPart' && b.hasFusionPartnerOnBoard('player', item);
      const isBenchTarget = draggingFromBoard && hoveredTrayIdx === i;

      fillRR(ctx, sx, trayY, traySize, traySize, 9, isBenchTarget ? '#194D3E' : '#162735');
      const borderCol = isBenchTarget
        ? '#5CE59E'
        : isSelected
        ? '#FFE066'
        : hasPartner
        ? '#FFE066'
        : 'rgba(128, 178, 190, 0.42)';
      const borderW = isBenchTarget || isSelected || hasPartner ? 2.6 : 1.4;
      strokeRR(ctx, sx + 0.5, trayY + 0.5, traySize - 1, traySize - 1, 9, borderCol, borderW);

      if (item && !isDraggingThis) {
        this._drawTrayItemGraphic(ctx, item, sx, trayY, traySize, false);
      } else if (isBenchTarget) {
        ctx.font = `800 11px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#72F7B6';
        ctx.fillText('撤回', sx + traySize / 2, trayY + traySize / 2);
      }
    }

    // 底部中央：「召唤」鎏金金属按钮（可召唤带流光扫辉，灵力不足费用红字醒目提示）
    const cost = b.getSummonCost('player');
    const canAfford = p.spirit >= cost;
    drawWoodenButton(ctx, summonBtn.x, summonBtn.y, summonBtn.w, summonBtn.h, '', {
      bgTop: canAfford ? '#F9D368' : '#8C979F',
      bgBot: canAfford ? '#C8781A' : '#58636C',
      border: canAfford ? '#FFF0B8' : '#3C464E',
      disabled: !canAfford,
      sheenTime: canAfford ? this.time : 0,
      radius: 13,
    });
    ctx.font = `900 20px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(
      ctx,
      '召唤',
      summonBtn.x + summonBtn.w / 2,
      summonBtn.y + 18,
      canAfford ? '#361A06' : '#DCE4E8',
      canAfford ? 'rgba(255, 248, 220, 0.35)' : 'rgba(12, 16, 20, 0.45)',
      0.9
    );
    drawPeachIcon(ctx, summonBtn.x + summonBtn.w / 2 - 14, summonBtn.y + 38.5, 9);
    ctx.font = `900 14.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = canAfford ? '#2E1606' : '#FFE0DC';
    ctx.fillText(String(cost), summonBtn.x + summonBtn.w / 2 + 2, summonBtn.y + 39.5);

    this._addBtn(
      summonBtn.x,
      summonBtn.y,
      summonBtn.w,
      summonBtn.h,
      '召唤',
      () => {
        const res = b.summon('player');
        if (res.ok) {
          this._clearSelection();
          this._playSfx('summon');
        } else {
          this._playSfx('invalid');
          this.showToast('灵力不足，请稍候恢复！', '#FFBEB8');
        }
      },
      !canAfford
    );

    // 底部左侧战局态势微卡（平衡底部视觉重心，消除召唤按钮左侧空洞）
    const infoW = summonBtn.x - 24;
    if (infoW >= 90) {
      drawLacquerCapsule(ctx, 12, summonBtn.y, infoW, summonBtn.h, {
        radius: 12,
        border: 'rgba(92, 232, 212, 0.42)',
        bgTop: 'rgba(20, 34, 46, 0.9)',
        bgBot: 'rgba(11, 20, 30, 0.94)',
      });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.fillStyle = '#7CE8D8';
      ctx.fillText(`灵力 +${p.spiritRegen.toFixed(1)}/s`, 12 + infoW / 2, summonBtn.y + 18);
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.fillStyle = '#FFE484';
      ctx.fillText(`已破敌 ${b.playerKills || 0}`, 12 + infoW / 2, summonBtn.y + 37);
    }

    // 底部右侧停靠主动神通墨漆鎏金快捷钮（图标与文字清晰分层不重压圆环）
    const activeSlots = p.activeArts.slice(0, 2);
    activeSlots.forEach((slot, idx) => {
      const art = DIVINE_ART_MAP[slot.artId];
      if (!art) return;
      const bw = 58;
      const bh = 52;
      const bx = summonBtn.x + summonBtn.w + 10 + idx * (bw + 8);
      const by = summonBtn.y;
      const ax = bx + bw / 2;
      const ay = by + bh / 2;
      const ready = slot.cooldown <= 0;
      drawLacquerCapsule(ctx, bx, by, bw, bh, {
        radius: 12,
        border: ready ? '#F2C65E' : 'rgba(130, 146, 158, 0.42)',
        bgTop: ready ? '#283A4A' : '#1E2832',
        bgBot: ready ? '#141E28' : '#12181E',
      });
      drawDivineArtIcon(ctx, art, ax, by + 18, 12.5);
      if (!ready) {
        fillRR(ctx, bx + 1.5, by + 1.5, bw - 3, bh - 3, 10.5, 'rgba(10, 16, 22, 0.68)');
        ctx.font = `900 15px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(String(Math.ceil(slot.cooldown)), ax, ay);
      } else {
        ctx.font = `800 10px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFF1B8';
        ctx.fillText(art.shortName, ax, by + bh - 10);
      }
      this._addBtn(
        bx,
        by,
        bw,
        bh,
        `神通:${art.name}`,
        () => {
          const enemies = b.units.filter((u) => u.side === 'enemy' && u.hp > 0);
          let tx = ARENA_W / 2;
          let ty = ARENA_H * 0.42;
          if (enemies.length > 0) {
            tx = enemies.reduce((s, u) => s + u.x, 0) / enemies.length;
            ty = enemies.reduce((s, u) => s + u.y, 0) / enemies.length;
          }
          const res = b.castDivineArt('player', art.id, tx, ty);
          if (!res.ok) this._playSfx('invalid');
        },
        !ready
      );
    });
  }

  _drawTrayItemGraphic(ctx, item, x, y, size, floating) {
    ctx.save();
    if (floating) {
      ctx.globalAlpha = 0.96;
      fillRR(ctx, x, y + 3, size, size, 10, 'rgba(6, 12, 18, 0.45)');
      fillRR(ctx, x, y, size, size, 10, '#1D3244');
      strokeRR(ctx, x, y, size, size, 10, '#FFE066', 2.4);
    }
    const cx = x + size / 2;
    const cy = y + size / 2;
    if (item.kind === 'shovel') {
      drawShovelIcon(ctx, cx, cy, size * 0.78);
    } else if (item.kind === 'troop') {
      const spec = TROOP_MAP[item.troopId];
      const copies = Math.max(1, item.copies || 1);
      const tier = getTroopTierByCopies(copies);
      const rar = RARITIES[TIER_RARITY[Math.min(4, tier - 1)]];
      const power = getTroopPower(item.troopId, copies);
      const bgMap = { 1: '#1E3342', 2: '#184A3E', 3: '#1B3D64', 4: '#42225E', 5: '#6B3D0E' };
      fillRR(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 7, bgMap[tier] || '#1E3342');
      strokeRR(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 7, tier === 1 ? 'rgba(130, 198, 208, 0.55)' : rar.color, 1.8);
      drawTroopMiniEmblem(ctx, item.troopId, x + size * 0.36, y + size * 0.5, size * 0.3, true);
      ctx.font = `900 ${Math.round(size * 0.32)}px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawCleanText(ctx, spec ? spec.char : '兵', x + size * 0.74, y + size * 0.68, '#FFF4CE', 'rgba(8, 12, 18, 0.85)', 1.2);
      // 右上角战力品质标
      const pStr = String(power);
      const bw = Math.max(15, pStr.length * 6.5 + 6);
      fillRR(ctx, x + size - bw - 3, y + 3, bw, 13, 4, tier === 1 ? '#2E4050' : rar.color);
      ctx.font = `800 9.5px ${FONT_SANS}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(pStr, x + size - bw / 2 - 3, y + 9.5);
    } else if (item.kind === 'heroPart') {
      const hero = HERO_MAP[item.heroId];
      const hg = ctx.createLinearGradient(x, y, x + size, y + size);
      hg.addColorStop(0, '#6B2816');
      hg.addColorStop(1, '#2B1014');
      fillRR(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 7, hg);
      strokeRR(ctx, x + 2.5, y + 2.5, size - 5, size - 5, 7, '#FFE066', 2);
      // 精致神将小头像 + 金符偏字 + 底部暗金名条（告别粗糙纯文字块）
      drawHeroAvatar(ctx, item.heroId, x + size * 0.32, y + size * 0.38, size * 0.21);
      ctx.font = `900 ${Math.round(size * 0.36)}px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawCleanText(ctx, item.char, x + size * 0.72, y + size * 0.39, '#FFF4B0', hero ? hero.color : '#8C2214', 1.6);
      fillRR(ctx, x + 4, y + size - 15.5, size - 8, 12.5, 4, 'rgba(12, 18, 28, 0.85)');
      ctx.font = `800 8.5px ${FONT_SANS}`;
      ctx.fillStyle = '#FFE896';
      ctx.textAlign = 'center';
      ctx.fillText(hero ? hero.name : '仙将', cx, y + size - 9);
    }
    ctx.restore();
  }

  // ---------- 4. 装备库与 12 封神武将配装（统一玄金深蓝美学，彻底杜绝战场背景穿帮） ----------
  _renderWarehouse(ctx) {
    const H = this.H;
    drawWarehouseBg(ctx, H, this.time);

    // 顶栏：齐平排列返回按钮 + 金币胶囊 + 书名 + 水平朱金「藏兵阁」徽牌
    drawLacquerCapsule(ctx, 14, 18, 42, 36, {
      radius: 11,
      border: '#E5B44C',
    });
    ctx.fillStyle = '#FFF2B8';
    ctx.font = `900 20px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('←', 35, 36);
    this._addBtn(14, 18, 42, 36, '返回首页', () => this.goHome());

    drawLacquerCapsule(ctx, 64, 19, 100, 34, {
      border: 'rgba(229, 180, 76, 0.58)',
    });
    drawCoinIcon(ctx, 81, 36, 10);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(this.save.coins), 96, 36.5);

    ctx.textAlign = 'center';
    ctx.font = `900 26px ${FONT_CALLI}`;
    strokeTextBold(ctx, '装备库', W / 2 + 2, 36, '#FFF4C4', 'rgba(10, 18, 28, 0.92)', 3.8);

    // 右上「藏兵阁」齐平横版朱金牌匾（与顶栏等高，不再下探挤压首排武器卡）
    const armX = W - 108;
    const armG = ctx.createLinearGradient(0, 17, 0, 55);
    armG.addColorStop(0, '#B83428');
    armG.addColorStop(1, '#6E1814');
    fillRR(ctx, armX, 17, 94, 38, 11, armG);
    strokeRR(ctx, armX + 0.5, 17.5, 93, 37, 11, '#FFE07A', 1.7);
    drawWeaponArt(ctx, 'sanjianliangrendao', armX + 20, 36, 26);
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    drawCleanText(ctx, '藏兵阁', armX + 37, 36.5, '#FFF3C4', 'rgba(16, 6, 4, 0.85)', 1.1);
    this._addBtn(armX, 16, 94, 40, '藏兵阁', () => {
      this.overlay = 'armory';
    });

    // 装备库 4×4 分页网格（玄金卡片 + 完整武器名 + ×N 数量微标 + 通栏底进度条）
    const allWeapons = getSortedOwnedWeapons(this.save);
    const totalPages = Math.max(1, Math.ceil(allWeapons.length / WEAPONS_PER_PAGE));
    if (this.warehousePage >= totalPages) this.warehousePage = totalPages - 1;
    const pageItems = allWeapons.slice(
      this.warehousePage * WEAPONS_PER_PAGE,
      (this.warehousePage + 1) * WEAPONS_PER_PAGE
    );
    const g = this.getWarehouseGridGeometry();

    for (let i = 0; i < pageItems.length; i++) {
      const w = pageItems[i];
      const rar = RARITIES[w.rarity] || RARITIES.common;
      const r = Math.floor(i / 4);
      const c = i % 4;
      const cx = g.x0 + c * (g.cardW + g.gapX);
      const cy = g.topY + r * (g.cardH + g.gapY);
      const isPick = this.equipPickWeaponId === w.id;
      const need = w.fragNeed || rar.fragNeed;
      const canUp = w.frags >= need;

      fillRR(ctx, cx, cy + 2, g.cardW, g.cardH, 10, 'rgba(4, 10, 16, 0.35)');
      const cardG = ctx.createLinearGradient(cx, cy, cx, cy + g.cardH);
      cardG.addColorStop(0, '#FFFDF7');
      cardG.addColorStop(1, rar.bg);
      fillRR(ctx, cx, cy, g.cardW, g.cardH, 10, cardG);
      fillRR(ctx, cx + 1, cy + 1, g.cardW - 2, 3.8, 2, rar.color);
      strokeRR(
        ctx,
        cx + 0.5,
        cy + 0.5,
        g.cardW - 1,
        g.cardH - 1,
        10,
        isPick ? '#FFE066' : rar.border,
        isPick ? 2.6 : 1.4
      );

      const iconS = Math.min(34, g.cardH * 0.54);
      drawWeaponArt(ctx, w.id, cx + 21, cy + g.cardH * 0.44, iconS);

      ctx.font = `800 ${w.name.length >= 5 ? 10.5 : 12}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rar.text;
      ctx.fillText(w.name.slice(0, 5), cx + 38, cy + g.cardH * 0.34);

      ctx.font = `800 10px ${FONT_SANS}`;
      ctx.fillStyle = canUp ? '#C9382B' : '#4E5860';
      ctx.fillText(`Lv.${w.level}`, cx + 38, cy + g.cardH * 0.62);
      ctx.textAlign = 'right';
      ctx.fillStyle = canUp ? '#C9382B' : '#58626A';
      ctx.fillText(`${w.frags}/${need}`, cx + g.cardW - 7, cy + g.cardH * 0.62);

      drawSlimProgressBar(ctx, cx + 8, cy + g.cardH - 10, g.cardW - 16, 5, w.frags / Math.max(1, need), {
        trackBg: 'rgba(20, 30, 38, 0.16)',
        fillTop: canUp ? '#5CE59E' : '#F5C445',
        fillBot: canUp ? '#1E9A60' : rar.color,
        border: 'rgba(20, 30, 38, 0.12)',
      });

      if (w.count > 1) {
        fillRR(ctx, cx + g.cardW - 23, cy + 5, 20, 13.5, 6.5, '#162432');
        strokeRR(ctx, cx + g.cardW - 23, cy + 5, 20, 13.5, 6.5, '#E5B44C', 0.9);
        ctx.fillStyle = '#FFF4C4';
        ctx.font = `800 9px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(`×${w.count}`, cx + g.cardW - 13, cy + 12);
      }
    }

    // 翻页控件（墨漆鎏金分页胶囊）
    drawLacquerCapsule(ctx, W / 2 - 34, g.pagerY - 2, 68, 28, {
      border: 'rgba(229, 180, 76, 0.45)',
    });
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF3C4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.warehousePage + 1} / ${totalPages}`, W / 2, g.pagerY + 12.5);

    drawWoodenButton(ctx, W / 2 - 96, g.pagerY - 4, 48, 32, '◀', {
      bgTop: '#2B3D4E',
      bgBot: '#16222D',
      border: '#E5B44C',
      textColor: '#FFF5D0',
      fontSize: 15,
      disabled: this.warehousePage <= 0,
      radius: 10,
    });
    this._addBtn(
      W / 2 - 96,
      g.pagerY - 4,
      48,
      32,
      '上一页',
      () => {
        if (this.warehousePage > 0) this.warehousePage--;
      },
      this.warehousePage <= 0
    );

    drawWoodenButton(ctx, W / 2 + 48, g.pagerY - 4, 48, 32, '▶', {
      bgTop: '#2B3D4E',
      bgBot: '#16222D',
      border: '#E5B44C',
      textColor: '#FFF5D0',
      fontSize: 15,
      disabled: this.warehousePage >= totalPages - 1,
      radius: 10,
    });
    this._addBtn(
      W / 2 + 48,
      g.pagerY - 4,
      48,
      32,
      '下一页',
      () => {
        if (this.warehousePage < totalPages - 1) this.warehousePage++;
      },
      this.warehousePage >= totalPages - 1
    );

    // 底部：「封神武将」统一玄金深墨漆展区（消除割裂灰底与底部空白）
    const lowerBg = ctx.createLinearGradient(0, g.heroBarY, 0, H);
    lowerBg.addColorStop(0, '#122232');
    lowerBg.addColorStop(1, '#08111B');
    fillRR(ctx, 0, g.heroBarY, W, H - g.heroBarY, 0, lowerBg);

    const barG = ctx.createLinearGradient(0, g.heroBarY, 0, g.heroBarY + 40);
    barG.addColorStop(0, '#223648');
    barG.addColorStop(1, '#121E2B');
    fillRR(ctx, 0, g.heroBarY, W, 40, 0, barG);
    ctx.fillStyle = 'rgba(245, 200, 96, 0.78)';
    ctx.fillRect(0, g.heroBarY, W, 1.5);
    ctx.fillRect(0, g.heroBarY + 39, W, 1.2);

    ctx.font = `900 19px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(
      ctx,
      this.equipPickWeaponId ? `点击武将装备【${WEAPON_MAP[this.equipPickWeaponId].name}】` : '封神武将',
      W / 2 - 12,
      g.heroBarY + 20.5,
      '#FFF0B8',
      'rgba(8, 12, 18, 0.85)',
      1.3
    );

    drawWoodenButton(ctx, W - 88, g.heroBarY + 7, 74, 26, '', {
      bgTop: '#F8D46A',
      bgBot: '#CE861C',
      border: '#FFF0B8',
      radius: 8,
    });
    drawRecycleIcon(ctx, W - 72, g.heroBarY + 20, 13);
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#361A06';
    ctx.fillText('回收', W - 60, g.heroBarY + 20.5);
    this._addBtn(W - 88, g.heroBarY + 6, 74, 28, '回收', () => {
      this.overlay = 'recycle';
    });

    for (let i = 0; i < HEROES.length; i++) {
      const hero = HEROES[i];
      const r = Math.floor(i / 4);
      const c = i % 4;
      const cx = g.heroX0 + c * (g.heroCardW + g.heroGapX);
      const cy = g.heroGridY + r * (g.heroCardH + g.heroGapY);
      const eqWid = this.save.heroLoadout[hero.id] || 'duanren';
      const eqW = WEAPON_MAP[eqWid] || WEAPON_MAP.duanren;
      const rar = RARITIES[eqW.rarity] || RARITIES.common;
      const isSig = eqW.exclusiveHero === hero.id;

      fillRR(ctx, cx, cy + 2, g.heroCardW, g.heroCardH, 11, 'rgba(4, 8, 14, 0.38)');
      const hcG = ctx.createLinearGradient(cx, cy, cx, cy + g.heroCardH);
      hcG.addColorStop(0, '#22364A');
      hcG.addColorStop(1, '#121E2B');
      fillRR(ctx, cx, cy, g.heroCardW, g.heroCardH, 11, hcG);
      strokeRR(
        ctx,
        cx + 0.5,
        cy + 0.5,
        g.heroCardW - 1,
        g.heroCardH - 1,
        11,
        this.equipPickWeaponId ? '#FFE066' : isSig ? '#E8B548' : 'rgba(154, 178, 194, 0.36)',
        this.equipPickWeaponId ? 2.4 : isSig ? 1.8 : 1.2
      );

      const avR = Math.min(15, Math.max(12, g.heroCardH * 0.17));
      drawHeroAvatar(ctx, hero.id, cx + 20, cy + g.heroCardH * 0.35, avR);

      ctx.font = `900 ${hero.name.length >= 4 ? 11.5 : hero.name.length === 3 ? 13 : 14.5}px ${FONT_CALLI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      drawCleanText(ctx, hero.name, cx + 38, cy + g.heroCardH * 0.35, '#FFF2C2', 'rgba(8, 12, 18, 0.85)', 1.1);

      const pillH = Math.min(25, Math.max(20, g.heroCardH * 0.27));
      const pillY = cy + g.heroCardH - pillH - 7;
      fillRR(ctx, cx + 6, pillY, g.heroCardW - 12, pillH, 7, rar.bg);
      strokeRR(ctx, cx + 6, pillY, g.heroCardW - 12, pillH, 7, rar.border, 1.3);
      const pillTxt = (isSig ? '★' : '') + eqW.name.slice(0, 5);
      ctx.font = `800 ${pillTxt.length >= 6 ? 9.5 : 10.5}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = rar.text;
      ctx.fillText(pillTxt, cx + g.heroCardW / 2, pillY + pillH / 2 + 0.5);

      this._addBtn(cx, cy, g.heroCardW, g.heroCardH, `武将:${hero.name}`, () => {
        if (this.equipPickWeaponId) {
          const res = equipWeaponToHero(this.save, hero.id, this.equipPickWeaponId);
          if (res.ok) {
            this.persist();
            this._playSfx('merge', 3);
            this.showToast(`${hero.name} 已装备【${WEAPON_MAP[this.equipPickWeaponId].name}】！`);
            this.equipPickWeaponId = null;
          }
        } else {
          this.detailWeaponId = eqWid;
          this.overlay = 'weaponDetail';
        }
      });
    }

    // 拖拽武器悬空卡片
    if (this.dragState && this.dragState.kind === 'weapon' && this.dragState.moved) {
      const w = WEAPON_MAP[this.dragState.weaponId];
      const rar = RARITIES[w.rarity] || RARITIES.common;
      fillRR(ctx, this.dragState.x - 50, this.dragState.y - 20, 100, 44, 10, 'rgba(10, 16, 22, 0.3)');
      fillRR(ctx, this.dragState.x - 50, this.dragState.y - 22, 100, 44, 10, rar.bg);
      strokeRR(ctx, this.dragState.x - 50, this.dragState.y - 22, 100, 44, 10, '#F5C445', 2.4);
      ctx.font = `800 13.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rar.text;
      ctx.fillText(w.name, this.dragState.x, this.dragState.y);
    }
  }

  // ---------- 弹层 1：战后结算（胜利/惜败 + 战利品 + 三倍视频豪礼 / 双倍分享 / 普通领取） ----------
  _renderResultModal(ctx) {
    const rw = this.pendingRewards;
    if (!rw) return;
    const H = this.H;
    const mw = 408;
    const mh = 492;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '');

    // 顶部骑马主将与鎏金胜利/墨黛惜败牌匾
    drawCommander(ctx, rw.won ? 'player' : 'enemy', W / 2, my + 46, 1, this.time * 4, null);
    const banG = ctx.createLinearGradient(0, my + 64, 0, my + 108);
    if (rw.won) {
      banG.addColorStop(0, '#E64A36');
      banG.addColorStop(1, '#8C1F18');
    } else {
      banG.addColorStop(0, '#445566');
      banG.addColorStop(1, '#222E3A');
    }
    fillRR(ctx, W / 2 - 114, my + 64, 228, 44, 13, banG);
    strokeRR(ctx, W / 2 - 114, my + 64, 228, 44, 13, '#FFE07A', 2.2);
    ctx.font = `900 28px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, rw.won ? '封 神 凯 旋' : '卷 土 重 来', W / 2, my + 86.5, '#FFF8DF', 'rgba(18, 8, 6, 0.78)', 1.6);

    // 星数与段位胶囊
    drawLacquerCapsule(ctx, W / 2 - 84, my + 120, 168, 28, {
      border: 'rgba(229, 180, 76, 0.65)',
    });
    drawStar(ctx, W / 2 - 58, my + 134, 9.5, 4.3, 5);
    ctx.fillStyle = '#FFE066';
    ctx.fill();
    ctx.font = `900 16px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF4C4';
    ctx.fillText(`x${rw.nextStars} (${rw.starDelta >= 0 ? '+' + rw.starDelta : rw.starDelta})`, W / 2 + 10, my + 134.5);

    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.fillStyle = rw.promoted ? '#C9382B' : '#4A555E';
    ctx.fillText(
      rw.promoted ? `【恭喜晋升 · ${rw.nextRank.name}】` : `当前段位：${rw.nextRank.name}`,
      W / 2,
      my + 165
    );

    // 金币 + 仙玉双奖励胶囊
    drawLacquerCapsule(ctx, W / 2 - 122, my + 184, 116, 30, { border: 'rgba(229, 180, 76, 0.58)' });
    drawCoinIcon(ctx, W / 2 - 96, my + 199, 10.5);
    ctx.font = `900 17px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE680';
    ctx.fillText(`+${rw.coins}`, W / 2 - 78, my + 199.5);

    const jadeBase = rw.won ? 15 : 8;
    drawLacquerCapsule(ctx, W / 2 + 6, my + 184, 116, 30, { border: 'rgba(76, 232, 224, 0.6)' });
    drawJadeIcon(ctx, W / 2 + 30, my + 199, 10.5);
    ctx.fillStyle = '#C8FFFF';
    ctx.fillText(`+${jadeBase}玉`, W / 2 + 46, my + 199.5);

    // 战利品武器掉落条
    ctx.textAlign = 'center';
    ctx.font = `800 12.5px ${FONT_SANS}`;
    ctx.fillStyle = '#525E68';
    ctx.fillText('获得武器战利品', W / 2, my + 234);
    const chipW = 70;
    const chipGap = 6;
    const totalChipW = rw.drops.length * chipW + (rw.drops.length - 1) * chipGap;
    const chipX0 = Math.round(W / 2 - totalChipW / 2);
    rw.drops.forEach((wid, idx) => {
      const w = WEAPON_MAP[wid] || WEAPON_MAP.duanren;
      const rar = RARITIES[w.rarity] || RARITIES.common;
      const cx = chipX0 + idx * (chipW + chipGap);
      fillRR(ctx, cx, my + 250, chipW, 34, 8, rar.bg);
      strokeRR(ctx, cx, my + 250, chipW, 34, 8, rar.border, 1.5);
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.fillStyle = rar.text;
      ctx.fillText(w.name.slice(0, 4), cx + chipW / 2, my + 267);
    });

    // 高转化主变现 CTA：三倍豪礼（激励视频 / VIP免广直领）
    const vip = isVipActive(this.save);
    drawWoodenButton(
      ctx,
      mx + 24,
      my + 306,
      mw - 48,
      54,
      vip ? '免广直领 · 三倍豪礼 + 传说碎片' : '看视频领 3× 豪礼 + 传说碎片',
      {
        bgTop: '#FF784E',
        bgBot: '#C42B1E',
        border: '#FFE896',
        textColor: '#FFFDF5',
        fontSize: 18,
        sheenTime: this.time,
      }
    );
    drawAdBadge(ctx, mx + mw - 38, my + 314, vip);
    this._addBtn(mx + 24, my + 306, mw - 48, 54, '三倍领取', () => {
      this.runRewardedAd('battle_triple', () => this.claimBattleRewards(3));
    });

    // 次行：双倍领取（微信分享裂变）/ 普通领取
    drawWoodenButton(ctx, mx + 24, my + 374, 174, 48, '双倍领取', {
      bgTop: '#5AE09B',
      bgBot: '#1E8C58',
      border: '#B8F7D6',
      textColor: '#FFFDF5',
      fontSize: 19,
      sheenTime: this.time,
    });
    this._addBtn(mx + 24, my + 374, 174, 48, '双倍领取', () => {
      if (this.platform && typeof this.platform.shareApp === 'function') {
        this.platform.shareApp('刚在《封神小将》打出一局封神对决，快来领传说神兵！');
      }
      this.claimBattleRewards(2);
    });

    drawWoodenButton(ctx, mx + mw - 198, my + 374, 174, 48, '领取', {
      bgTop: '#F8D46A',
      bgBot: '#CF841C',
      border: '#FFF0B8',
      fontSize: 20,
    });
    this._addBtn(mx + mw - 198, my + 374, 174, 48, '领取', () => this.claimBattleRewards(1));
  }

  // ---------- 弹层 2：神通法术商店（新国风微胶囊图例 + 精修卡片） ----------
  _renderShopModal(ctx) {
    const H = this.H;
    const mw = 428;
    const mh = Math.min(H - 80, 558);
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '神通法术');

    // 关闭 X（朱砂墨漆圆章）
    drawLacquerMedallion(ctx, mx + mw - 20, my + 3, 17, {
      border: '#F2C65E',
      bgTop: '#D44234',
      bgBot: '#8A1C16',
    });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 16px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', mx + mw - 20, my + 3.5);
    this._addBtn(mx + mw - 38, my - 15, 36, 36, '关闭商店', () => {
      this.overlay = null;
    });

    // 金币余额胶囊 + 精致彩色圆点品质微胶囊图例（取代原始 传说>史诗 文本）
    drawLacquerCapsule(ctx, mx + 14, my + 24, 108, 26, {
      border: 'rgba(229, 180, 76, 0.58)',
    });
    drawCoinIcon(ctx, mx + 29, my + 37, 9.5);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(this.save.coins), mx + 44, my + 37.5);

    const legendRarities = ['legendary', 'epic', 'excellent', 'rare'];
    const legW = 48;
    const legGap = 5;
    let lx = mx + mw - 14 - (legendRarities.length * legW + (legendRarities.length - 1) * legGap);
    for (const rid of legendRarities) {
      const rar = RARITIES[rid];
      drawPillBadge(ctx, lx, my + 27, legW, 20, rar.name, {
        bg: rar.bg,
        border: rar.border,
        textColor: rar.text,
        dotColor: rar.color,
        fontSize: 10.5,
      });
      lx += legW + legGap;
    }

    // 3 张可购神通卡（宣丝浮雕卡 + 左侧品质色条 + 主动/被动微胶囊）
    const cardY0 = my + 58;
    const cardH = 86;
    this.shopOffers.forEach((offer, idx) => {
      const art = DIVINE_ART_MAP[offer.artId];
      if (!art) return;
      const rar = RARITIES[art.rarity] || RARITIES.rare;
      const cy = cardY0 + idx * (cardH + 10);
      fillRR(ctx, mx + 14, cy + 2, mw - 28, cardH, 11, 'rgba(14, 22, 30, 0.1)');
      fillRR(ctx, mx + 14, cy, mw - 28, cardH, 11, '#FFFDF7');
      // 左侧品质强调色条
      fillRR(ctx, mx + 14, cy + 8, 4, cardH - 16, 2, rar.color);
      strokeRR(ctx, mx + 14.5, cy + 0.5, mw - 29, cardH - 1, 11, 'rgba(166, 138, 92, 0.45)', 1.3);
      drawDivineArtIcon(ctx, art, mx + 52, cy + cardH / 2, 25);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `900 15.5px ${FONT_SANS}`;
      ctx.fillStyle = '#1B252E';
      ctx.fillText(art.name, mx + 88, cy + 24);

      const isActive = art.type === 'active';
      drawPillBadge(ctx, mx + 162, cy + 14.5, 42, 19, isActive ? '主动' : '被动', {
        bg: isActive ? '#FCE6E4' : '#DCF6E8',
        border: isActive ? '#D95448' : '#249A64',
        textColor: isActive ? '#A6221B' : '#14663E',
        fontSize: 10.5,
      });

      ctx.font = `600 11.5px ${FONT_SANS}`;
      ctx.fillStyle = '#4E5860';
      let cut = art.desc.length > 18 ? Math.ceil(art.desc.length / 2) : 18;
      if (art.desc.length > cut && '，。、！）；,.'.includes(art.desc[cut])) cut += 1;
      const line1 = art.desc.slice(0, cut);
      const line2 = art.desc.slice(cut);
      ctx.fillText(line1, mx + 88, cy + 48);
      if (line2) ctx.fillText(line2, mx + 88, cy + 66);

      const bx = mx + mw - 102;
      const by = cy + 22;
      if (offer.purchased) {
        drawPillBadge(ctx, bx, by + 4, 76, 34, '✓ 已得', {
          bg: '#DCF6E8',
          border: '#249A64',
          textColor: '#13663E',
          fontSize: 14,
        });
      } else {
        const isFree = offer.price === 0;
        const canBuy = this.save.coins >= offer.price;
        drawWoodenButton(ctx, bx, by, 76, 42, isFree ? '免费' : '', {
          bgTop: isFree ? '#28A86C' : '#F8D46A',
          bgBot: isFree ? '#12663D' : '#CF841C',
          border: isFree ? '#9EF2C4' : '#FFF0B8',
          textColor: isFree ? '#FFFFFF' : '#361A06',
          fontSize: 15.5,
          disabled: !canBuy,
          radius: 10,
        });
        if (!isFree) {
          drawCoinIcon(ctx, bx + 22, by + 21, 9);
          ctx.font = `900 15.5px ${FONT_SANS}`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = canBuy ? '#361A06' : '#554E45';
          ctx.fillText(String(offer.price), bx + 36, by + 22);
        }
        this._addBtn(
          bx,
          by,
          76,
          42,
          `购买:${art.name}`,
          () => {
            const res = buyShopOffer(this.save, offer);
            if (res.ok) {
              this.persist();
              this._playSfx('coin');
              this.showToast(`恭喜你，成功获得【${art.name}】！`);
            } else {
              this._playSfx('invalid');
              this.showToast(res.reason || '购买失败', '#FFBEB8');
            }
          },
          !canBuy
        );
      }
    });

    // 我的神通（主动 5 槽 + 被动 5 槽）
    const myY = cardY0 + 3 * (cardH + 10) + 12;
    ctx.textAlign = 'left';
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.fillStyle = '#243240';
    ctx.fillText('我的神通（点击可装配/卸下）', mx + 16, myY);

    const ownedActives = this.save.ownedArts.filter((id) => DIVINE_ART_MAP[id]?.type === 'active');
    const ownedPassives = this.save.ownedArts.filter((id) => DIVINE_ART_MAP[id]?.type === 'passive');
    const rows = [
      { label: '主动', owned: ownedActives, equipped: this.save.equippedActive, type: 'active', y: myY + 18 },
      { label: '被动', owned: ownedPassives, equipped: this.save.equippedPassive, type: 'passive', y: myY + 76 },
    ];
    for (const row of rows) {
      drawLacquerCapsule(ctx, mx + 14, row.y, 44, 48, {
        radius: 10,
        border: row.type === 'active' ? 'rgba(240, 106, 91, 0.72)' : 'rgba(94, 227, 159, 0.65)',
      });
      ctx.fillStyle = '#FFF5D6';
      ctx.font = `800 13px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(row.label, mx + 36, row.y + 24.5);
      for (let i = 0; i < 5; i++) {
        const sx = mx + 66 + i * 68;
        const aid = row.owned[i];
        const isEq = aid ? row.equipped.includes(aid) : false;
        fillRR(ctx, sx, row.y, 58, 48, 10, isEq ? '#FFFBF0' : 'rgba(220, 212, 194, 0.68)');
        strokeRR(ctx, sx + 0.5, row.y + 0.5, 57, 47, 10, isEq ? '#249A64' : 'rgba(130, 120, 102, 0.48)', isEq ? 2.2 : 1.2);
        if (aid && DIVINE_ART_MAP[aid]) {
          ctx.save();
          if (!isEq) ctx.globalAlpha = 0.46;
          drawDivineArtIcon(ctx, DIVINE_ART_MAP[aid], sx + 29, row.y + 25, 14.5);
          ctx.restore();
          if (isEq) {
            circle(ctx, sx + 48, row.y + 10, 6.2, '#1E8C58');
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `900 9px ${FONT_SANS}`;
            ctx.fillText('✓', sx + 48, row.y + 10.5);
          }
          this._addBtn(sx, row.y, 58, 48, `槽位:${DIVINE_ART_MAP[aid].name}`, () => {
            const res = toggleEquipArt(this.save, aid);
            if (res.ok) {
              this.persist();
              this.showToast(`${res.equipped ? '已装配' : '已卸下'}【${DIVINE_ART_MAP[aid].name}】`);
            }
          });
        } else {
          ctx.font = `700 10.5px ${FONT_SANS}`;
          ctx.fillStyle = 'rgba(78, 86, 94, 0.52)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('待解锁', sx + 29, row.y + 24);
        }
      }
    }

    const refY = my + mh - 52;
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = '#52606A';
    ctx.textAlign = 'center';
    ctx.fillText('提示：点击上方神通槽位可随时装配或卸下', W / 2, refY - 12);
    const needAdRef = this.shopRefreshLeft <= 0;
    const vip = isVipActive(this.save);
    drawWoodenButton(
      ctx,
      W / 2 - 108,
      refY,
      216,
      40,
      needAdRef ? (vip ? '免广直刷神通' : '▶ 看视频免费刷新') : `免费刷新 (${this.shopRefreshLeft}/1)`,
      {
        bgTop: needAdRef ? '#28A86C' : '#F8D46A',
        bgBot: needAdRef ? '#12663D' : '#CF841C',
        border: needAdRef ? '#9EF2C4' : '#FFF0B8',
        textColor: needAdRef ? '#FFFFFF' : '#2E1A08',
        fontSize: 16,
        sheenTime: this.time,
      }
    );
    this._addBtn(W / 2 - 108, refY, 216, 40, '刷新商店', () => {
      if (this.shopRefreshLeft > 0) {
        this.shopRefreshLeft--;
        this.shopOffers = rollShopOffers(this.save);
        this._playSfx('summon');
      } else {
        this.runRewardedAd('shop_refresh', () => {
          this.shopOffers = rollShopOffers(this.save);
          this._playSfx('summon');
          this.showToast('神通货架已全新刷新！');
        });
      }
    });
  }

  // ---------- 弹层 3：藏兵阁（12 件传说封神神兵 · 深墨漆朱金展阁 · 彻底分离进度条与 2/5 文本） ----------
  _renderArmoryModal(ctx) {
    const H = this.H;
    const mw = 434;
    const mh = Math.min(H - 92, 504);
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);

    ctx.fillStyle = 'rgba(6, 11, 16, 0.74)';
    ctx.fillRect(0, 0, W, H);

    // 深层投影 + 朱金墨漆外框
    fillRR(ctx, mx - 5, my + 4, mw + 10, mh + 10, 20, 'rgba(0, 0, 0, 0.56)');
    const rimG = ctx.createLinearGradient(0, my - 5, 0, my + mh + 5);
    rimG.addColorStop(0, '#9E2C22');
    rimG.addColorStop(0.5, '#5C1814');
    rimG.addColorStop(1, '#2C0B0C');
    fillRR(ctx, mx - 5, my - 5, mw + 10, mh + 10, 18, rimG);
    strokeRR(ctx, mx - 4.5, my - 4.5, mw + 9, mh + 9, 17.5, '#E5B44C', 1.6);

    // 曜黑墨漆主殿底板
    const bodyG = ctx.createLinearGradient(0, my, 0, my + mh);
    bodyG.addColorStop(0, '#1B2734');
    bodyG.addColorStop(0.5, '#121B25');
    bodyG.addColorStop(1, '#0C131B');
    fillRR(ctx, mx, my, mw, mh, 14, bodyG);
    strokeRR(ctx, mx + 2.5, my + 2.5, mw - 5, mh - 5, 11.5, 'rgba(229, 180, 76, 0.45)', 1.2);
    drawCornerFiligree(ctx, mx, my, mw, mh, 11, 'rgba(242, 198, 94, 0.68)', 7);

    // 藏兵阁朱金匾额
    const plW = 178;
    const plX = W / 2 - plW / 2;
    const plG = ctx.createLinearGradient(0, my - 22, 0, my + 20);
    plG.addColorStop(0, '#C93A2B');
    plG.addColorStop(1, '#781914');
    fillRR(ctx, plX, my - 22, plW, 42, 12, plG);
    strokeRR(ctx, plX + 0.5, my - 21.5, plW - 1, 41, 12, '#F5CB69', 2);
    ctx.font = `900 23px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, '藏兵阁', W / 2, my - 0.5, '#FFF5CC', 'rgba(30, 8, 4, 0.85)', 1.5);

    // 关闭 X
    drawLacquerMedallion(ctx, mx + mw - 18, my + 3, 17, {
      border: '#F2C65E',
      bgTop: '#D44234',
      bgBot: '#8A1C16',
    });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 16px ${FONT_SANS}`;
    ctx.fillText('✕', mx + mw - 18, my + 3.5);
    this._addBtn(mx + mw - 36, my - 15, 36, 36, '关闭藏兵阁', () => {
      this.overlay = null;
    });

    const collectedCount = LEGENDARY_WEAPONS.filter((w) => this.save.weapons[w.id] && this.save.weapons[w.id].count > 0).length;
    drawPillBadge(ctx, W / 2 - 134, my + 24, 268, 20, `已收集传说神兵 ${collectedCount}/12 · 点击查看升阶与专属特技`, {
      bg: 'rgba(18, 30, 44, 0.9)',
      border: 'rgba(242, 198, 94, 0.5)',
      textColor: '#FFE8A0',
      fontSize: 10,
    });

    const cardW = 94;
    const cardH = 136;
    const gapX = 10;
    const gapY = 10;
    const x0 = mx + Math.round((mw - (4 * cardW + 3 * gapX)) / 2);
    const y0 = my + 52;

    LEGENDARY_WEAPONS.forEach((w, idx) => {
      const r = Math.floor(idx / 4);
      const c = idx % 4;
      const cx = x0 + c * (cardW + gapX);
      const cy = y0 + r * (cardH + gapY);
      const rec = this.save.weapons[w.id];
      const frags = rec ? rec.frags : 0;
      const need = w.fragNeed || 5;
      const readyUp = frags >= need;

      const slotG = ctx.createLinearGradient(cx, cy, cx, cy + cardH);
      if (rec) {
        slotG.addColorStop(0, '#2A3D50');
        slotG.addColorStop(1, '#162330');
      } else {
        slotG.addColorStop(0, '#1D2B3A');
        slotG.addColorStop(1, '#131D28');
      }
      fillRR(ctx, cx, cy, cardW, cardH, 11, slotG);
      strokeRR(
        ctx,
        cx + 0.5,
        cy + 0.5,
        cardW - 1,
        cardH - 1,
        11,
        rec ? 'rgba(242, 198, 94, 0.88)' : 'rgba(148, 174, 198, 0.48)',
        rec ? 1.7 : 1.2
      );

      if (rec) {
        const aura = ctx.createRadialGradient(cx + cardW / 2, cy + 38, 4, cx + cardW / 2, cy + 38, 34);
        aura.addColorStop(0, 'rgba(255, 224, 128, 0.44)');
        aura.addColorStop(1, 'rgba(255, 190, 62, 0)');
        circle(ctx, cx + cardW / 2, cy + 38, 34, aura);
      }

      ctx.save();
      if (!rec) ctx.globalAlpha = 0.8;
      drawWeaponArt(ctx, w.id, cx + cardW / 2, cy + 38, 58);
      ctx.restore();

      ctx.font = `800 ${w.name.length >= 5 ? 10.5 : 11.5}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rec ? '#FFF1BA' : '#C2D2E2';
      ctx.fillText(w.name, cx + cardW / 2, cy + 81);

      const barX = cx + 9;
      const barY = cy + 96;
      const barW = cardW - 18;
      drawSlimProgressBar(ctx, barX, barY, barW, 6.5, frags / Math.max(1, need), {
        trackBg: rec ? 'rgba(8, 12, 18, 0.88)' : 'rgba(130, 162, 192, 0.24)',
        fillTop: readyUp ? '#6CF2AC' : '#FFF0A0',
        fillBot: readyUp ? '#1E9A60' : '#D98618',
        border: rec ? 'rgba(229, 180, 76, 0.48)' : 'rgba(162, 192, 220, 0.45)',
      });

      ctx.font = `800 10.5px ${FONT_SANS}`;
      ctx.fillStyle = readyUp ? '#6CF2AC' : rec ? '#F0DFB0' : '#A4B8CC';
      ctx.fillText(`碎片 ${frags}/${need}`, cx + cardW / 2, cy + 118);

      this._addBtn(cx, cy, cardW, cardH, `神兵:${w.name}`, () => {
        this.detailWeaponId = w.id;
        this.overlay = 'weaponDetail';
      });
    });
  }

  // ---------- 弹层 4：武器详情（攻/品质/专属效果/升阶/装备） ----------
  _renderWeaponDetailModal(ctx) {
    const w = WEAPON_MAP[this.detailWeaponId];
    if (!w) {
      this.overlay = null;
      return;
    }
    const rar = RARITIES[w.rarity] || RARITIES.common;
    const rec = this.save.weapons[w.id];
    const lv = rec ? rec.level : 1;
    const frags = rec ? rec.frags : 0;
    const need = w.fragNeed || rar.fragNeed;
    const atk = getWeaponAtk(w.id, lv);

    const mw = 396;
    const mh = 344;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((this.H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, w.name);

    // 武器大图展示框
    fillRR(ctx, mx + 22, my + 34, 96, 96, 14, rar.bg);
    strokeRR(ctx, mx + 22, my + 34, 96, 96, 14, rar.border, 2);
    drawWeaponArt(ctx, w.id, mx + 70, my + 82, 74);

    // 品质与属性微胶囊
    drawPillBadge(ctx, mx + 132, my + 38, 66, 22, rar.name, {
      bg: rar.bg,
      border: rar.border,
      textColor: rar.text,
      dotColor: rar.color,
      fontSize: 12,
    });
    drawPillBadge(ctx, mx + 206, my + 38, 64, 22, `Lv.${lv}`, {
      bg: '#1A2734',
      border: '#E5B44C',
      textColor: '#FFF3C4',
      fontSize: 12,
    });

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 15px ${FONT_SANS}`;
    ctx.fillStyle = '#1D2832';
    ctx.fillText(`攻击力：+${atk}`, mx + 134, my + 82);
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.fillStyle = frags >= need ? '#C9382B' : '#4E5860';
    ctx.fillText(`碎片：${frags}/${need} ${rec ? `(拥有${rec.count}件)` : '(未获得)'}`, mx + 134, my + 106);

    drawSlimProgressBar(ctx, mx + 134, my + 120, mw - 156, 7, frags / Math.max(1, need), {
      trackBg: 'rgba(20, 30, 38, 0.16)',
      fillTop: frags >= need ? '#5CE59E' : '#FFE88A',
      fillBot: frags >= need ? '#1E9A60' : rar.color,
      border: 'rgba(20, 30, 38, 0.14)',
    });

    // 触发效果 + 封神武将专属加成
    fillRR(ctx, mx + 20, my + 148, mw - 40, 108, 11, '#FFFDF7');
    strokeRR(ctx, mx + 20, my + 148, mw - 40, 108, 11, 'rgba(166, 138, 92, 0.48)', 1.3);
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.fillStyle = '#24303A';
    const e1 = w.effectDesc.slice(0, 23);
    const e2 = w.effectDesc.slice(23);
    ctx.fillText(e1, mx + 32, my + 172);
    if (e2) ctx.fillText(e2, mx + 32, my + 192);

    if (w.exclusiveDesc) {
      ctx.font = `800 13px ${FONT_SANS}`;
      ctx.fillStyle = '#B84A09';
      const ex1 = w.exclusiveDesc.slice(0, 23);
      const ex2 = w.exclusiveDesc.slice(23);
      ctx.fillText(ex1, mx + 32, my + 218);
      if (ex2) ctx.fillText(ex2, mx + 32, my + 238);
    }

    // 底部按钮：升阶 / 装备给武将 / 关闭
    const canUpgrade = Boolean(rec && frags >= need);
    drawWoodenButton(ctx, mx + 20, my + 276, 106, 46, '升阶', {
      bgTop: '#5AE09B',
      bgBot: '#1E8C58',
      border: '#B8F7D6',
      textColor: '#FFFDF5',
      fontSize: 18,
      disabled: !canUpgrade,
    });
    this._addBtn(
      mx + 20,
      my + 276,
      106,
      46,
      '升阶',
      () => {
        const res = upgradeWeapon(this.save, w.id);
        if (res.ok) {
          this.persist();
          this._playSfx('merge', res.level);
          this.showToast(`【${w.name}】升阶至 Lv.${res.level}！`);
        }
      },
      !canUpgrade
    );

    const canEquip = Boolean(rec && rec.count > 0);
    drawWoodenButton(ctx, mx + 138, my + 276, 134, 46, '装备武将', {
      bgTop: '#F8D46A',
      bgBot: '#CF841C',
      border: '#FFF0B8',
      fontSize: 18,
      disabled: !canEquip,
    });
    this._addBtn(
      mx + 138,
      my + 276,
      134,
      46,
      '装备武将',
      () => {
        this.equipPickWeaponId = w.id;
        this.overlay = null;
        this.screen = 'warehouse';
        this.showToast(`请点击下方一位封神武将装备【${w.name}】`);
      },
      !canEquip
    );

    drawWoodenButton(ctx, mx + 284, my + 276, 92, 46, '关闭', {
      bgTop: '#324454',
      bgBot: '#1B2834',
      border: 'rgba(229, 180, 76, 0.5)',
      textColor: '#EEF2F5',
      fontSize: 18,
    });
    this._addBtn(mx + 284, my + 276, 92, 46, '关闭详情', () => {
      this.overlay = null;
    });
  }

  // ---------- 弹层 5：一键回收 ----------
  _renderRecycleModal(ctx) {
    const mw = 374;
    const mh = 294;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((this.H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '选择要回收的品级');

    drawLacquerMedallion(ctx, mx + mw - 18, my + 2, 16, {
      border: '#F2C65E',
      bgTop: '#D44234',
      bgBot: '#8A1C16',
    });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', mx + mw - 18, my + 2.5);
    this._addBtn(mx + mw - 36, my - 14, 34, 34, '关闭回收', () => {
      this.overlay = null;
    });

    const selectedList = [...this.recycleRarities];
    const preview = previewRecycle(this.save, selectedList);
    const opts = ['common', 'rare', 'excellent'];

    opts.forEach((rid, idx) => {
      const rar = RARITIES[rid];
      const checked = this.recycleRarities.has(rid);
      const bx = mx + 34 + idx * 108;
      const by = my + 56;
      fillRR(ctx, bx, by + 2, 88, 86, 12, 'rgba(14, 22, 30, 0.12)');
      fillRR(ctx, bx, by, 88, 86, 12, rar.bg);
      strokeRR(ctx, bx, by, 88, 86, 12, checked ? '#249A64' : rar.border, checked ? 2.6 : 1.5);
      ctx.font = `900 17px ${FONT_SANS}`;
      ctx.fillStyle = rar.text;
      ctx.fillText(rar.name, bx + 44, by + 30);
      ctx.font = `800 14.5px ${FONT_SANS}`;
      ctx.fillStyle = '#2B3640';
      ctx.fillText(`${preview.counts[rid]} 件`, bx + 44, by + 58);
      if (checked) {
        circle(ctx, bx + 75, by + 13, 10, '#249A64');
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 12px ${FONT_SANS}`;
        ctx.fillText('✓', bx + 75, by + 13.5);
      }
      this._addBtn(bx, by, 88, 86, `勾选:${rar.name}`, () => {
        if (this.recycleRarities.has(rid)) this.recycleRarities.delete(rid);
        else this.recycleRarities.add(rid);
      });
    });

    // 预计收益金币胶囊
    drawLacquerCapsule(ctx, W / 2 - 64, my + 160, 128, 32, {
      border: 'rgba(229, 180, 76, 0.6)',
    });
    drawCoinIcon(ctx, W / 2 - 34, my + 176, 11.5);
    ctx.font = `900 19px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE680';
    ctx.fillText(String(preview.totalCoins), W / 2 - 14, my + 176.5);

    // 一键回收按钮
    drawWoodenButton(ctx, W / 2 - 90, my + 214, 180, 50, '一键回收', {
      bgTop: '#F8D46A',
      bgBot: '#CF841C',
      border: '#FFF0B8',
      fontSize: 21,
      disabled: preview.totalItems <= 0,
      sheenTime: preview.totalItems > 0 ? this.time : 0,
    });
    this._addBtn(
      W / 2 - 90,
      my + 214,
      180,
      50,
      '一键回收',
      () => {
        const res = recycleWeapons(this.save, [...this.recycleRarities]);
        if (res.removedCount > 0) {
          this.persist();
          this._playSfx('recycle');
          this.spawnCoinBurst(W / 2, my + 170, 14);
          this.showToast(`回收 ${res.removedCount} 件闲置武器，获得金币 +${res.gainedCoins}！`);
          this.overlay = null;
        }
      },
      preview.totalItems <= 0
    );
  }

  // ---------- 弹层 6：封神排行榜 ----------
  _renderLeaderboardModal(ctx) {
    const H = this.H;
    const mw = 416;
    const mh = Math.min(H - 110, 560);
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '封神排行榜');

    const rows = buildLeaderboard(this.save).slice(0, 9);
    const medalCols = ['#E5A828', '#98A8B8', '#C67B44'];
    rows.forEach((entry, idx) => {
      const ry = my + 38 + idx * 48;
      fillRR(ctx, mx + 16, ry, mw - 32, 42, 10, entry.isPlayer ? '#FFF4CE' : '#FFFDF7');
      strokeRR(
        ctx,
        mx + 16,
        ry,
        mw - 32,
        42,
        10,
        entry.isPlayer ? '#E5A828' : 'rgba(166, 146, 112, 0.36)',
        entry.isPlayer ? 2 : 1.1
      );

      if (idx < 3) {
        circle(ctx, mx + 36, ry + 21, 12, medalCols[idx]);
        ctx.font = `900 13px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(String(entry.position), mx + 36, ry + 21.5);
      } else {
        ctx.font = `800 14.5px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#52606A';
        ctx.fillText(String(entry.position), mx + 36, ry + 21);
      }

      drawHeroAvatar(ctx, entry.heroId, mx + 72, ry + 21, 15);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1B252E';
      ctx.font = `800 14px ${FONT_SANS}`;
      ctx.fillText(entry.name + (entry.isPlayer ? ' (你)' : ''), mx + 98, ry + 15);
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.fillStyle = entry.rank.color;
      ctx.fillText(`${entry.rank.name} · 胜率 ${entry.winRate}%`, mx + 98, ry + 31);

      drawPillBadge(ctx, mx + mw - 78, ry + 10, 52, 22, `★${entry.stars}`, {
        bg: '#1A2734',
        border: 'rgba(229, 180, 76, 0.55)',
        textColor: '#FFE88A',
        fontSize: 12,
      });
    });

    drawWoodenButton(ctx, W / 2 - 76, my + mh - 56, 152, 42, '关闭', {
      bgTop: '#324454',
      bgBot: '#1B2834',
      border: '#E5B44C',
      textColor: '#FFF5D0',
      fontSize: 18,
    });
    this._addBtn(W / 2 - 76, my + mh - 56, 152, 42, '关闭排行', () => {
      this.overlay = null;
    });
  }

  // ---------- 弹层 7：设置（音效 + 国风背景乐 + 变现收益与广告配置面板） ----------
  _renderSettingsModal(ctx) {
    const inBattle = this.screen === 'playing';
    const mw = 356;
    const mh = inBattle ? 364 : 316;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((this.H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '设置与运营');

    drawWoodenButton(
      ctx,
      mx + 30,
      my + 42,
      mw - 60,
      44,
      this.save.muted ? '全局音效：已静音（点此开启）' : '全局音效：已开启（点此静音）',
      {
        bgTop: this.save.muted ? '#7E8C96' : '#5AE09B',
        bgBot: this.save.muted ? '#525E68' : '#1E8C58',
        border: this.save.muted ? '#C0CBD2' : '#B8F7D6',
        textColor: '#FFFDF5',
        fontSize: 15.5,
      }
    );
    this._addBtn(mx + 30, my + 42, mw - 60, 44, '切换音效', () => {
      this.save.muted = !this.save.muted;
      if (this.sfx) {
        this.sfx.muted = this.save.muted;
        if (this.save.muted) this.sfx.stopBgm();
        else if (this.save.bgmEnabled !== false) this.sfx.startBgm(inBattle ? 'battle' : 'lobby');
      }
      this.persist();
    });

    const bgmOn = this.save.bgmEnabled !== false;
    drawWoodenButton(
      ctx,
      mx + 30,
      my + 98,
      mw - 60,
      44,
      bgmOn ? '国风战乐 BGM：开启' : '国风战乐 BGM：关闭',
      {
        bgTop: bgmOn ? '#4EC6D8' : '#7E8C96',
        bgBot: bgmOn ? '#1B7B94' : '#525E68',
        border: bgmOn ? '#B8F4FF' : '#C0CBD2',
        textColor: '#FFFDF5',
        fontSize: 15.5,
      }
    );
    this._addBtn(mx + 30, my + 98, mw - 60, 44, '切换战乐', () => {
      this.save.bgmEnabled = !bgmOn;
      if (this.sfx) this.sfx.setBgmEnabled(this.save.bgmEnabled, inBattle ? 'battle' : 'lobby');
      this.persist();
    });

    if (inBattle) {
      drawWoodenButton(ctx, mx + 30, my + 154, mw - 60, 44, '认输并结算', {
        bgTop: '#EB6B5C',
        bgBot: '#A8261E',
        border: '#FFC0B8',
        textColor: '#FFFDF5',
        fontSize: 17,
      });
      this._addBtn(mx + 30, my + 154, mw - 60, 44, '认输', () => {
        this.overlay = null;
        this.finishBattle(false);
      });

      drawWoodenButton(ctx, mx + 30, my + 210, mw - 60, 44, '返回首页', {
        bgTop: '#384C5E',
        bgBot: '#1E2C38',
        border: '#E5B44C',
        textColor: '#FFF5D0',
        fontSize: 17,
      });
      this._addBtn(mx + 30, my + 210, mw - 60, 44, '返回首页', () => this.goHome());
    } else {
      drawWoodenButton(ctx, mx + 30, my + 154, mw - 60, 46, '📊 变现收益与微信广告配置', {
        bgTop: '#324860',
        bgBot: '#182838',
        border: '#FFE066',
        textColor: '#FFF3BA',
        fontSize: 15.5,
      });
      this._addBtn(mx + 30, my + 154, mw - 60, 46, '收益面板', () => {
        this.overlay = 'revenue';
      });
    }

    drawWoodenButton(ctx, W / 2 - 74, my + mh - 56, 148, 42, '继续', {
      bgTop: '#F8D46A',
      bgBot: '#CF841C',
      border: '#FFF0B8',
      fontSize: 18,
    });
    this._addBtn(W / 2 - 74, my + mh - 56, 148, 42, '继续', () => {
      this.overlay = null;
    });
  }

  // ---------- 弹层 8：封神宝匣（核心抽卡变现祭坛：免费看广告抽 + 单抽80玉 + 十连720玉 + 传说保底） ----------
  _renderGachaModal(ctx) {
    const H = this.H;
    const mw = 434;
    const mh = Math.min(H - 68, 608);
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);

    ctx.fillStyle = 'rgba(5, 10, 18, 0.78)';
    ctx.fillRect(0, 0, W, H);
    fillRR(ctx, mx - 5, my + 4, mw + 10, mh + 10, 20, 'rgba(0, 0, 0, 0.6)');
    const bgG = ctx.createLinearGradient(0, my, 0, my + mh);
    bgG.addColorStop(0, '#1A2B3F');
    bgG.addColorStop(0.5, '#111C2B');
    bgG.addColorStop(1, '#09101B');
    fillRR(ctx, mx, my, mw, mh, 16, bgG);
    strokeRR(ctx, mx + 0.5, my + 0.5, mw - 1, mh - 1, 16, '#F5CB5C', 2);
    drawCornerFiligree(ctx, mx, my, mw, mh, 11, 'rgba(255, 224, 128, 0.68)', 7);

    // 标题牌匾
    const plG = ctx.createLinearGradient(0, my - 22, 0, my + 20);
    plG.addColorStop(0, '#D9432E');
    plG.addColorStop(1, '#7D1914');
    fillRR(ctx, W / 2 - 102, my - 22, 204, 42, 13, plG);
    strokeRR(ctx, W / 2 - 102, my - 22, 204, 42, 13, '#FFE484', 2);
    ctx.font = `900 23px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, '封 神 宝 匣', W / 2, my - 0.5, '#FFF5CC', 'rgba(30, 8, 4, 0.9)', 1.6);

    // 关闭 X
    drawLacquerMedallion(ctx, mx + mw - 18, my + 4, 17, { border: '#F2C65E', bgTop: '#D44234', bgBot: '#8A1C16' });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 16px ${FONT_SANS}`;
    ctx.fillText('✕', mx + mw - 18, my + 4.5);
    this._addBtn(mx + mw - 36, my - 14, 36, 36, '关闭宝匣', () => {
      this.overlay = null;
    });

    // 仙玉余额紧凑胶囊（含 + 充值入口）+ 保底进度
    drawLacquerCapsule(ctx, mx + 16, my + 28, 102, 28, { border: 'rgba(76, 232, 224, 0.72)' });
    drawJadeIcon(ctx, mx + 31, my + 42, 9.5);
    ctx.textAlign = 'left';
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.fillStyle = '#D8FFFF';
    ctx.fillText(String(this.save.jade || 0), mx + 46, my + 42.5);
    circle(ctx, mx + 104, my + 42, 8.5, '#1AA8B8');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 12px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('+', mx + 104, my + 42.5);
    this._addBtn(mx + 16, my + 26, 102, 32, '去充值仙玉', () => {
      this.overlay = 'mall';
    });

    const gachaState = this.save.gacha || { pityEpic: 0, pityLegend: 0 };
    const legendLeft = Math.max(1, 30 - (gachaState.pityLegend || 0));
    const epicLeft = Math.max(1, 10 - (gachaState.pityEpic || 0));
    drawPillBadge(ctx, mx + 126, my + 30, mw - 144, 24, `再抽 ${epicLeft} 次必史诗 · ${legendLeft} 次必传说`, {
      bg: 'rgba(46, 28, 14, 0.92)',
      border: '#FFE07A',
      textColor: '#FFE89E',
      fontSize: 11,
    });

    // 中央炫酷展示区：有最新抽卡结果则展示战利品网格，否则展示发光神兵宝箱
    const stageY = my + 70;
    const stageH = mh - 238;
    const stG = ctx.createRadialGradient(W / 2, stageY + stageH / 2, 12, W / 2, stageY + stageH / 2, 190);
    stG.addColorStop(0, this.gachaAnimTimer > 0 ? 'rgba(255, 228, 120, 0.42)' : 'rgba(56, 160, 178, 0.22)');
    stG.addColorStop(1, 'rgba(10, 18, 30, 0.72)');
    fillRR(ctx, mx + 16, stageY, mw - 32, stageH, 14, stG);
    strokeRR(ctx, mx + 16, stageY, mw - 32, stageH, 14, 'rgba(245, 200, 96, 0.42)', 1.3);

    if (this.gachaLastResults && this.gachaLastResults.length > 0) {
      const res = this.gachaLastResults;
      const isTen = res.length > 1;
      const cols = isTen ? 5 : 1;
      const cw = isTen ? 72 : 148;
      const ch = isTen ? 112 : 166;
      const gx = isTen ? 8 : 0;
      const gy = isTen ? 12 : 0;
      const rows = Math.ceil(res.length / cols);
      const x0 = Math.round(W / 2 - (cols * cw + (cols - 1) * gx) / 2);
      const y0 = Math.round(stageY + (stageH - (rows * ch + (rows - 1) * gy)) / 2);

      res.forEach((item, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const cx = x0 + c * (cw + gx);
        const cy = y0 + r * (ch + gy);
        const rar = RARITIES[item.rarity] || RARITIES.rare;
        const isLeg = item.rarity === 'legendary';
        fillRR(ctx, cx, cy, cw, ch, 10, isLeg ? '#4A280A' : '#1A2C3E');
        strokeRR(ctx, cx, cy, cw, ch, 10, isLeg ? '#FFE066' : rar.color, isLeg ? 2.4 : 1.7);
        if (isLeg) {
          const lg = ctx.createRadialGradient(cx + cw / 2, cy + ch * 0.4, 4, cx + cw / 2, cy + ch * 0.4, cw * 0.6);
          lg.addColorStop(0, 'rgba(255, 232, 128, 0.55)');
          lg.addColorStop(1, 'rgba(255, 180, 48, 0)');
          circle(ctx, cx + cw / 2, cy + ch * 0.4, cw * 0.6, lg);
        }
        drawWeaponArt(ctx, item.weaponId, cx + cw / 2, cy + ch * 0.38, isTen ? 44 : 84);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${isTen ? 10.5 : 15}px ${FONT_SANS}`;
        ctx.fillStyle = isLeg ? '#FFE88A' : '#F2F6FA';
        ctx.fillText(item.name.slice(0, 5), cx + cw / 2, cy + ch - (isTen ? 28 : 38));
        ctx.font = `700 ${isTen ? 9.5 : 12}px ${FONT_SANS}`;
        ctx.fillStyle = rar.color;
        ctx.fillText(`${rar.name} 碎片+${item.frags}`, cx + cw / 2, cy + ch - (isTen ? 12 : 16));
      });
    } else {
      // 华丽神兵抽奖祭坛展示：辐射金芒 + 中央封神宝匣 + 四方传说神兵预览大奖轮阵
      const cx = W / 2;
      const cy = stageY + stageH * 0.44;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.time * 0.16);
      for (let i = 0; i < 10; i++) {
        ctx.rotate((Math.PI * 2) / 10);
        const rg = ctx.createLinearGradient(0, 0, 0, -130);
        rg.addColorStop(0, 'rgba(255, 224, 118, 0.22)');
        rg.addColorStop(1, 'rgba(255, 224, 118, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(8, 0);
        ctx.lineTo(22, -130);
        ctx.lineTo(-22, -130);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      const halo = ctx.createRadialGradient(cx, cy, 12, cx, cy, 112);
      halo.addColorStop(0, 'rgba(255, 232, 138, 0.62)');
      halo.addColorStop(0.55, 'rgba(235, 128, 48, 0.22)');
      halo.addColorStop(1, 'rgba(235, 128, 48, 0)');
      circle(ctx, cx, cy, 112, halo);
      drawChestIcon(ctx, cx, cy + Math.sin(this.time * 3.5) * 4, 46);

      // 四方传说神兵精选大奖预览卡（消除中央大片空洞，拉满抽卡欲望！）
      const showcaseDrops = [
        { id: 'huojianqiang', name: '火尖枪', dx: -124, dy: -66 },
        { id: 'sanjianliangrendao', name: '三尖两刃刀', dx: 124, dy: -66 },
        { id: 'dashenbian', name: '打神鞭', dx: -124, dy: 58 },
        { id: 'fantianyin', name: '番天印', dx: 124, dy: 58 },
      ];
      showcaseDrops.forEach((sd, idx) => {
        const sx = cx + sd.dx;
        const sy = cy + sd.dy + Math.sin(this.time * 2.5 + idx) * 2.5;
        drawLacquerMedallion(ctx, sx, sy, 28, {
          border: '#FFE066',
          bgTop: '#3E2414',
          bgBot: '#1B1114',
        });
        drawWeaponArt(ctx, sd.id, sx, sy, 46);
        drawPillBadge(ctx, sx - 34, sy + 24, 68, 16, sd.name, {
          bg: 'rgba(18, 26, 38, 0.94)',
          border: '#F5CB5C',
          textColor: '#FFE89E',
          fontSize: 9.5,
        });
      });

      drawPillBadge(ctx, cx - 144, stageY + stageH - 32, 288, 22, '★ 必得稀有以上封神法宝 · 十连必出史诗/传说', {
        bg: 'rgba(20, 34, 48, 0.9)',
        border: 'rgba(245, 200, 96, 0.55)',
        textColor: '#FFE89E',
        fontSize: 11,
      });
    }

    // 底部 3 大抽卡按钮（内嵌 ▶ 标识，深邃高对比绿/蓝底，杜绝压框贴纸与白字发灰）
    const freeLeft = getFreeAdGachaLeft(this.save);
    const vip = isVipActive(this.save);
    const by1 = my + mh - 154;
    drawWoodenButton(
      ctx,
      mx + 20,
      by1,
      mw - 40,
      46,
      freeLeft > 0
        ? vip
          ? `免广直领 · 免费抽宝匣 (${freeLeft}/2)`
          : `▶ 看视频免费抽神兵 (${freeLeft}/2)`
        : '今日免费次数已用完（明日刷新）',
      {
        bgTop: '#28A86C',
        bgBot: '#12663D',
        border: '#9EF2C4',
        textColor: '#FFFFFF',
        fontSize: 16.5,
        disabled: freeLeft <= 0,
        sheenTime: freeLeft > 0 ? this.time : 0,
      }
    );
    this._addBtn(
      mx + 20,
      by1,
      mw - 40,
      46,
      '免费抽宝匣',
      () => {
        this.runRewardedAd('gacha_free', () => {
          const r = rollGachaPull(this.save, 1, { freeAd: true });
          if (r.ok) {
            this.gachaLastResults = r.results;
            this.gachaAnimTimer = 0.8;
            this.persist();
            const hasLeg = r.results.some((x) => x.rarity === 'legendary');
            this._playSfx('gachaOpen', hasLeg);
            this.showToast(`喜得【${r.results[0].name}】！`, hasLeg ? '#FFE066' : '#FFF5D0');
          }
        });
      },
      freeLeft <= 0
    );

    const by2 = my + mh - 94;
    drawWoodenButton(ctx, mx + 20, by2, 186, 52, `祈福 1 次 (${GACHA_COST_1}玉)`, {
      bgTop: '#2684C4',
      bgBot: '#11487A',
      border: '#9CE4FF',
      textColor: '#FFFFFF',
      fontSize: 16,
    });
    this._addBtn(mx + 20, by2, 186, 52, '宝匣单抽', () => {
      if ((this.save.jade || 0) < GACHA_COST_1) {
        this.showToast('仙玉不足，前往特惠商城获取！', '#FFE07A');
        this.overlay = 'mall';
        return;
      }
      const r = rollGachaPull(this.save, 1);
      if (r.ok) {
        this.gachaLastResults = r.results;
        this.gachaAnimTimer = 0.8;
        this.persist();
        const hasLeg = r.results.some((x) => x.rarity === 'legendary');
        this._playSfx('gachaOpen', hasLeg);
        this.showToast(`喜得【${r.results[0].name}】！`);
      }
    });

    drawWoodenButton(ctx, mx + mw - 206, by2, 186, 52, `十连抽 (${GACHA_COST_10}玉)`, {
      bgTop: '#FFE066',
      bgBot: '#D97416',
      border: '#FFF5BE',
      textColor: '#361604',
      fontSize: 16.5,
      sheenTime: this.time,
    });
    this._addBtn(mx + mw - 206, by2, 186, 52, '宝匣十连', () => {
      if ((this.save.jade || 0) < GACHA_COST_10) {
        this.showToast('仙玉不足，享首充双倍超划算！', '#FFE07A');
        this.overlay = 'mall';
        return;
      }
      const r = rollGachaPull(this.save, 10);
      if (r.ok) {
        this.gachaLastResults = r.results;
        this.gachaAnimTimer = 1.0;
        this.persist();
        const hasLeg = r.results.some((x) => x.rarity === 'legendary');
        this._playSfx('gachaOpen', hasLeg);
        this.showToast(hasLeg ? '✨ 传说神兵降临！十连大吉！' : '十连必出史诗！全部存入背包！', '#FFE066');
      }
    });

    ctx.textAlign = 'center';
    ctx.font = `700 10.5px ${FONT_SANS}`;
    ctx.fillStyle = '#9BB8CC';
    ctx.fillText('概率公示：传说 8% · 史诗 18% · 卓越 32% · 稀有 42%（含保底）', W / 2, my + mh - 24);
  }

  // ---------- 弹层 9：特惠商城（紧致精准高度无底空 + 四角鎏金回纹 + 清晰排版） ----------
  _renderMallModal(ctx) {
    const H = this.H;
    const mw = 438;
    const mh = Math.min(H - 64, 558);
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);

    ctx.fillStyle = 'rgba(5, 10, 18, 0.78)';
    ctx.fillRect(0, 0, W, H);
    const bgG = ctx.createLinearGradient(0, my, 0, my + mh);
    bgG.addColorStop(0, '#1B2C3E');
    bgG.addColorStop(1, '#0B131E');
    fillRR(ctx, mx, my, mw, mh, 16, bgG);
    strokeRR(ctx, mx + 0.5, my + 0.5, mw - 1, mh - 1, 16, '#F5CB5C', 2);
    drawCornerFiligree(ctx, mx, my, mw, mh, 11, 'rgba(255, 224, 128, 0.62)', 7);

    // 标题
    fillRR(ctx, W / 2 - 96, my - 22, 192, 42, 13, '#C9382B');
    strokeRR(ctx, W / 2 - 96, my - 22, 192, 42, 13, '#FFE484', 2);
    ctx.font = `900 22px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, '仙 玉 商 城', W / 2, my - 0.5, '#FFF5CC', 'rgba(30, 8, 4, 0.9)', 1.5);

    drawLacquerMedallion(ctx, mx + mw - 18, my + 4, 17, { border: '#F2C65E', bgTop: '#D44234', bgBot: '#8A1C16' });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 16px ${FONT_SANS}`;
    ctx.fillText('✕', mx + mw - 18, my + 4.5);
    this._addBtn(mx + mw - 36, my - 14, 36, 36, '关闭商城', () => {
      this.overlay = null;
    });

    // 余额栏
    drawLacquerCapsule(ctx, mx + 16, my + 28, 114, 26, { border: 'rgba(76, 232, 224, 0.7)' });
    drawJadeIcon(ctx, mx + 31, my + 41, 9.5);
    ctx.textAlign = 'left';
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.fillStyle = '#D8FFFF';
    ctx.fillText(`仙玉 ${this.save.jade || 0}`, mx + 46, my + 41.5);

    const vip = isVipActive(this.save);
    drawPillBadge(
      ctx,
      mx + 138,
      my + 30,
      mw - 156,
      22,
      vip ? `VIP 免广告月卡生效中（剩 ${getVipDaysLeft(this.save)} 天）` : '开通月卡全站免广告直领 + 永久2×加速',
      { bg: vip ? '#4A340C' : '#182A3A', border: '#F5CB5C', textColor: '#FFE89E', fontSize: 10.5 }
    );

    // 卡片 1：免广告尊享月卡 ¥18（右侧留足 24px 安全间距，精简文案绝不挤压按钮）
    let cy = my + 64;
    const vipCardG = ctx.createLinearGradient(mx + 16, cy, mx + mw - 16, cy + 88);
    vipCardG.addColorStop(0, '#5A380E');
    vipCardG.addColorStop(0.5, '#3A220B');
    vipCardG.addColorStop(1, '#24140A');
    fillRR(ctx, mx + 16, cy, mw - 32, 88, 12, vipCardG);
    strokeRR(ctx, mx + 16, cy, mw - 32, 88, 12, '#FFE066', 2);
    drawPillBadge(ctx, mx + 26, cy + 12, 38, 18, 'VIP', { bg: '#FFE066', border: '#FFF8D6', textColor: '#3A1A04', fontSize: 10.5 });
    ctx.textAlign = 'left';
    ctx.font = `900 16px ${FONT_CALLI}`;
    ctx.fillStyle = '#FFF2A8';
    ctx.fillText('免广告尊享月卡（30天）', mx + 70, cy + 21.5);
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = '#F0DEC0';
    ctx.fillText('全站免广直领 · 永久2×战速 · 挂机+20%', mx + 28, cy + 46);
    ctx.fillStyle = '#72F7B6';
    ctx.fillText('立得 180 玉 + 每日再领 60 玉（共1980玉）', mx + 28, cy + 67);

    const canDaily = canClaimVipDaily(this.save);
    const vipBtnLabel = canDaily ? '领今日60玉' : vip ? '续费 ¥18' : '¥18 开通';
    drawWoodenButton(ctx, mx + mw - 116, cy + 23, 90, 42, vipBtnLabel, {
      bgTop: canDaily ? '#28A86C' : '#FFE066',
      bgBot: canDaily ? '#12663D' : '#D97C16',
      border: '#FFF5C4',
      textColor: canDaily ? '#FFFFFF' : '#361604',
      fontSize: 13.5,
      sheenTime: this.time,
    });
    this._addBtn(mx + mw - 116, cy + 23, 90, 42, '购买月卡', () => {
      if (canDaily) {
        const r = claimVipDaily(this.save);
        if (r.ok) {
          this.persist();
          this._playSfx('coin');
          this.showToast('领取月卡每日福利 +60 仙玉！', '#72F7B6');
        }
      } else {
        this.startPurchase('vip_adfree_18');
      }
    });

    // 卡片 2：首充豪礼 ¥6 + 封神战令 ¥30 并排精选（高醒目红金角标 + 宽裕文案）
    cy += 98;
    const halfW = Math.floor((mw - 42) / 2);
    const topPacks = [
      {
        sku: IAP_SKU_MAP.first_charge_6,
        owned: Boolean(this.save.firstCharged),
        bg: '#581E18',
        bd: '#FF865C',
        shortDesc: '火尖枪Lv.3 + 300仙玉 + 金框',
      },
      {
        sku: IAP_SKU_MAP.battle_pass_30,
        owned: Boolean(this.save.battlePassUnlocked),
        bg: '#381C54',
        bd: '#C084FC',
        shortDesc: '立得180玉 · 满级送打神鞭',
      },
    ];
    topPacks.forEach((pk, i) => {
      const px = mx + 16 + i * (halfW + 10);
      fillRR(ctx, px, cy, halfW, 108, 12, pk.bg);
      strokeRR(ctx, px, cy, halfW, 108, 12, pk.bd, 1.8);
      drawPillBadge(ctx, px + 10, cy + 8, 68, 18, pk.sku.badge, {
        bg: '#C93224',
        border: '#FFE07A',
        textColor: '#FFFDF0',
        fontSize: 9.5,
      });
      ctx.textAlign = 'left';
      ctx.font = `900 15px ${FONT_CALLI}`;
      ctx.fillStyle = '#FFF5D0';
      ctx.fillText(pk.sku.name, px + 10, cy + 39);
      ctx.font = `700 10.5px ${FONT_SANS}`;
      ctx.fillStyle = '#F2E4F0';
      ctx.fillText(pk.shortDesc, px + 10, cy + 57);
      drawWoodenButton(ctx, px + 10, cy + 69, halfW - 20, 31, pk.owned ? '✓ 已拥有' : `¥${pk.sku.priceYuan} 立即抢购`, {
        bgTop: pk.owned ? '#586874' : '#FFE066',
        bgBot: pk.owned ? '#38444E' : '#CF7816',
        border: '#FFF0B8',
        textColor: pk.owned ? '#DCE4E8' : '#361604',
        fontSize: 13.5,
        disabled: pk.owned,
      });
      this._addBtn(px + 10, cy + 69, halfW - 20, 31, `购买:${pk.sku.id}`, () => this.startPurchase(pk.sku.id), pk.owned);
    });

    // 卡片 3：4 档仙玉充值（2×2 网格，深蓝高对比按钮 + 精准贴底边距）
    cy += 120;
    ctx.textAlign = 'left';
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.fillStyle = '#CFE4F0';
    ctx.fillText('仙玉灵石直充（各档首次充值双倍返利！）', mx + 18, cy + 4);
    cy += 20;

    const jadeSkus = ['jade_6', 'jade_30', 'jade_68', 'jade_128'].map((id) => IAP_SKU_MAP[id]);
    jadeSkus.forEach((sku, idx) => {
      const r = Math.floor(idx / 2);
      const c = idx % 2;
      const px = mx + 16 + c * (halfW + 10);
      const py = cy + r * 116;
      const firstDouble = !(this.save.purchasedSkus || []).includes(sku.id);
      fillRR(ctx, px, py, halfW, 106, 12, '#16283A');
      strokeRR(ctx, px, py, halfW, 106, 12, firstDouble ? '#4CE8E0' : 'rgba(130, 178, 200, 0.45)', 1.5);
      if (firstDouble) {
        drawPillBadge(ctx, px + halfW - 62, py + 6, 54, 16, '首充双倍', {
          bg: '#C93224',
          border: '#FFE07A',
          textColor: '#FFF8DF',
          fontSize: 9,
        });
      }
      drawJadeIcon(ctx, px + 32, py + 39, 16);
      ctx.textAlign = 'left';
      ctx.font = `900 15px ${FONT_SANS}`;
      ctx.fillStyle = '#D8FFFF';
      ctx.fillText(sku.name, px + 56, py + 33);
      ctx.font = `700 10.5px ${FONT_SANS}`;
      ctx.fillStyle = '#FFE484';
      ctx.fillText(firstDouble ? `另赠 +${sku.rewards.jade} 玉` : '超值直充', px + 56, py + 51);

      drawWoodenButton(ctx, px + 12, py + 66, halfW - 24, 32, `¥${sku.priceYuan}`, {
        bgTop: '#2684C4',
        bgBot: '#11487A',
        border: '#9CE4FF',
        textColor: '#FFFFFF',
        fontSize: 15.5,
      });
      this._addBtn(px + 12, py + 66, halfW - 24, 32, `购买:${sku.id}`, () => this.startPurchase(sku.id));
    });
  }

  // ---------- 弹层 10：¥6 首充豪礼专属弹窗 ----------
  _renderFirstChargeModal(ctx) {
    const H = this.H;
    const mw = 408;
    const mh = 450;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);

    ctx.fillStyle = 'rgba(5, 10, 18, 0.8)';
    ctx.fillRect(0, 0, W, H);
    const bgG = ctx.createLinearGradient(0, my, 0, my + mh);
    bgG.addColorStop(0, '#5A1B16');
    bgG.addColorStop(0.55, '#2A1216');
    bgG.addColorStop(1, '#120C14');
    fillRR(ctx, mx, my, mw, mh, 18, bgG);
    strokeRR(ctx, mx + 0.5, my + 0.5, mw - 1, mh - 1, 18, '#FFE066', 2.4);
    drawCornerFiligree(ctx, mx, my, mw, mh, 12, '#FFE066', 8);

    drawLacquerMedallion(ctx, mx + mw - 18, my + 18, 16, { border: '#F2C65E', bgTop: '#D44234', bgBot: '#8A1C16' });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', mx + mw - 18, my + 18.5);
    this._addBtn(mx + mw - 36, my, 36, 36, '关闭首充', () => {
      this.overlay = null;
    });

    ctx.font = `900 28px ${FONT_CALLI}`;
    drawCleanText(ctx, '首 充 豪 礼 · 800% 返 利', W / 2, my + 44, '#FFE88A', 'rgba(38, 8, 4, 0.9)', 2);
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.fillStyle = '#FFD4BE';
    ctx.fillText('仅需 ¥6，立领传说火尖枪 Lv.3 助哪吒横扫三界！', W / 2, my + 74);

    // 居中神兵与哪吒展示
    const glow = ctx.createRadialGradient(W / 2, my + 158, 10, W / 2, my + 158, 88);
    glow.addColorStop(0, 'rgba(255, 224, 118, 0.65)');
    glow.addColorStop(1, 'rgba(255, 118, 48, 0)');
    circle(ctx, W / 2, my + 158, 88, glow);
    drawWeaponArt(ctx, 'huojianqiang', W / 2, my + 158, 118);

    // 4 项豪礼图标卡
    const items = [
      { title: '火尖枪 Lv.3', sub: '传说神兵', col: '#FFE066' },
      { title: '300 仙玉', sub: '立即抽奖', col: '#5CE8E0' },
      { title: '500 金币', sub: '神通任买', col: '#F5C445' },
      { title: '鎏金龙框', sub: '战力+600', col: '#FF9E66' },
    ];
    items.forEach((it, idx) => {
      const cw = 84;
      const cx = mx + 24 + idx * 92;
      const cy = my + 246;
      fillRR(ctx, cx, cy, cw, 78, 10, 'rgba(18, 26, 38, 0.88)');
      strokeRR(ctx, cx, cy, cw, 78, 10, it.col, 1.5);
      ctx.font = `900 12.5px ${FONT_SANS}`;
      ctx.fillStyle = it.col;
      ctx.fillText(it.title, cx + cw / 2, cy + 30);
      ctx.font = `700 10.5px ${FONT_SANS}`;
      ctx.fillStyle = '#DCE4EC';
      ctx.fillText(it.sub, cx + cw / 2, cy + 54);
    });

    drawWoodenButton(ctx, mx + 44, my + 356, mw - 88, 56, '¥6 立即抢购首充豪礼', {
      bgTop: '#FFE47A',
      bgBot: '#D96B14',
      border: '#FFF8D6',
      textColor: '#361204',
      fontSize: 21,
      sheenTime: this.time,
    });
    this._addBtn(mx + 44, my + 356, mw - 88, 56, '抢购首充', () => this.startPurchase('first_charge_6'));
  }

  // ---------- 弹层 11：七日登仙签到（全图文展示 + 两行零截断 + 紧凑高度） ----------
  _renderSignInModal(ctx) {
    const H = this.H;
    const mw = 424;
    const mh = 468;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '七日登仙厚礼');

    drawLacquerMedallion(ctx, mx + mw - 18, my + 4, 16, { border: '#F2C65E', bgTop: '#D44234', bgBot: '#8A1C16' });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', mx + mw - 18, my + 4.5);
    this._addBtn(mx + mw - 36, my - 14, 36, 36, '关闭签到', () => {
      this.overlay = null;
    });

    const claimed = (this.save.signIn && this.save.signIn.claimedDays) || 0;
    const canClaim = canClaimSignIn(this.save);

    // 第 1~6 天 3×2 网格（专属图标 + 双行奖励明晰排布，零截断！）
    for (let i = 0; i < 6; i++) {
      const rw = SEVEN_DAY_REWARDS[i];
      const r = Math.floor(i / 3);
      const c = i % 3;
      const cw = 122;
      const ch = 112;
      const cx = mx + 20 + c * (cw + 9);
      const cy = my + 32 + r * (ch + 10);
      const isDone = i < claimed;
      const isToday = i === claimed && canClaim;

      fillRR(ctx, cx, cy, cw, ch, 11, isDone ? '#E2EAE4' : isToday ? '#FFF4CE' : '#FFFDF7');
      strokeRR(
        ctx,
        cx,
        cy,
        cw,
        ch,
        11,
        isToday ? '#E6831E' : isDone ? '#249A64' : 'rgba(166, 138, 92, 0.5)',
        isToday ? 2.4 : 1.3
      );

      drawPillBadge(ctx, cx + 8, cy + 7, 50, 17, `第${rw.day}天`, {
        bg: isToday ? '#C9382B' : '#1B2C3B',
        border: '#E5B44C',
        textColor: '#FFF5D0',
        fontSize: 9.5,
      });
      if (isDone) {
        ctx.font = `900 11px ${FONT_SANS}`;
        ctx.fillStyle = '#1E8C58';
        ctx.textAlign = 'right';
        ctx.fillText('✓已领', cx + cw - 8, cy + 16);
      }

      // 居中奖励视觉图标（神兵图 / 双币图）
      if (rw.weaponId) {
        drawWeaponArt(ctx, rw.weaponId, cx + cw / 2, cy + 48, 42);
      } else {
        drawCoinIcon(ctx, cx + cw / 2 - 14, cy + 48, 12.5);
        drawJadeIcon(ctx, cx + cw / 2 + 14, cy + 48, 12.5);
      }

      // 双行完整清晰文案（绝不裁切任何字符）
      ctx.textAlign = 'center';
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.fillStyle = '#1B252E';
      const wSpec = rw.weaponId ? WEAPON_MAP[rw.weaponId] : null;
      const line1 = wSpec ? `${wSpec.name}${rw.frags > 1 ? `×${rw.frags}` : ''}` : `${rw.coins} 金币`;
      const line2 = `+ ${rw.jade} 仙玉`;
      ctx.fillText(line1, cx + cw / 2, cy + 80);
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.fillStyle = '#0F788C';
      ctx.fillText(line2, cx + cw / 2, cy + 97);
    }

    // 第 7 天至尊大奖通栏
    const d7 = SEVEN_DAY_REWARDS[6];
    const d7y = my + 278;
    const d7Done = claimed >= 7;
    const d7Today = claimed === 6 && canClaim;
    const d7G = ctx.createLinearGradient(mx + 20, d7y, mx + mw - 20, d7y + 92);
    d7G.addColorStop(0, '#5E2214');
    d7G.addColorStop(1, '#261418');
    fillRR(ctx, mx + 20, d7y, mw - 40, 92, 12, d7G);
    strokeRR(ctx, mx + 20, d7y, mw - 40, 92, 12, d7Today ? '#FFE066' : '#E5B44C', 2);
    drawWeaponArt(ctx, 'huojianqiang', mx + 68, d7y + 46, 66);
    ctx.textAlign = 'left';
    ctx.font = `900 18px ${FONT_CALLI}`;
    ctx.fillStyle = '#FFE88A';
    ctx.fillText(`第 7 天终极大奖 · ${d7.title}`, mx + 114, d7y + 32);
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF5DC';
    ctx.fillText(d7.desc + (d7Done ? '  ✓ 已领取' : ''), mx + 114, d7y + 62);

    // 领取按钮（内嵌 ▶ 标识，深翠高对比绿底，贴底紧凑无空洞）
    const vip = isVipActive(this.save);
    drawWoodenButton(ctx, mx + 20, my + 392, 206, 50, vip ? '免广双倍领取' : '▶ 看视频双倍领取', {
      bgTop: '#28A86C',
      bgBot: '#12663D',
      border: '#9EF2C4',
      textColor: '#FFFFFF',
      fontSize: 16.5,
      disabled: !canClaim,
      sheenTime: canClaim ? this.time : 0,
    });
    this._addBtn(
      mx + 20,
      my + 392,
      206,
      50,
      '签到双倍领',
      () => {
        this.runRewardedAd('signin_double', () => {
          const r = claimSignIn(this.save, true);
          if (r.ok) {
            this.persist();
            this._playSfx('purchase');
            this.spawnCoinBurst(W / 2, my + 300, 14);
            this.showToast(`第 ${r.day} 天双倍签到成功！金币+${r.coins} 仙玉+${r.jade}`, '#FFE066');
          }
        });
      },
      !canClaim
    );

    drawWoodenButton(ctx, mx + mw - 186, my + 392, 166, 50, canClaim ? '普通领取' : '今日已签', {
      bgTop: '#F8D46A',
      bgBot: '#CF841C',
      border: '#FFF0B8',
      fontSize: 18,
      disabled: !canClaim,
    });
    this._addBtn(
      mx + mw - 186,
      my + 392,
      166,
      50,
      '签到领取',
      () => {
        const r = claimSignIn(this.save, false);
        if (r.ok) {
          this.persist();
          this._playSfx('coin');
          this.showToast(`第 ${r.day} 天签到成功！金币+${r.coins} 仙玉+${r.jade}`);
        }
      },
      !canClaim
    );
  }

  // ---------- 弹层 12：每日历练 & 封神战令 ----------
  _renderQuestModal(ctx) {
    const H = this.H;
    const mw = 428;
    const mh = Math.min(H - 80, 586);
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '封神令 · 历练');

    drawLacquerMedallion(ctx, mx + mw - 18, my + 4, 16, { border: '#F2C65E', bgTop: '#D44234', bgBot: '#8A1C16' });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', mx + mw - 18, my + 4.5);
    this._addBtn(mx + mw - 36, my - 14, 36, 36, '关闭历练', () => {
      this.overlay = null;
    });

    // 顶部双页签：「每日历练」 / 「封神战令」
    const tabs = [
      { id: 'daily', label: '每日历练' },
      { id: 'pass', label: `封神战令 (功德 ${this.save.battlePassXp || 0})` },
    ];
    tabs.forEach((tb, idx) => {
      const tw = idx === 0 ? 156 : 226;
      const tx = mx + 18 + (idx === 0 ? 0 : 166);
      const active = this.questTab === tb.id;
      drawWoodenButton(ctx, tx, my + 28, tw, 36, tb.label, {
        bgTop: active ? '#F8D46A' : '#2C3E4F',
        bgBot: active ? '#CF841C' : '#182430',
        border: active ? '#FFF0B8' : 'rgba(229, 180, 76, 0.4)',
        textColor: active ? '#361604' : '#DCE4EC',
        fontSize: 14,
        radius: 10,
      });
      this._addBtn(tx, my + 28, tw, 36, `页签:${tb.id}`, () => {
        this.questTab = tb.id;
      });
    });

    if (this.questTab === 'daily') {
      const progress = (this.save.quests && this.save.quests.progress) || {};
      const claimed = (this.save.quests && this.save.quests.claimed) || [];
      DAILY_QUESTS.forEach((q, idx) => {
        const ry = my + 78 + idx * 76;
        const cur = Math.min(q.target, progress[q.id] || 0);
        const done = cur >= q.target;
        const isClaimed = claimed.includes(q.id);
        fillRR(ctx, mx + 16, ry, mw - 32, 68, 11, '#FFFDF7');
        strokeRR(ctx, mx + 16, ry, mw - 32, 68, 11, done && !isClaimed ? '#249A64' : 'rgba(166, 138, 92, 0.45)', done && !isClaimed ? 2 : 1.2);
        ctx.textAlign = 'left';
        ctx.font = `900 14.5px ${FONT_SANS}`;
        ctx.fillStyle = '#1B252E';
        ctx.fillText(`${q.name}  (${cur}/${q.target})`, mx + 28, ry + 20);
        ctx.font = `700 11px ${FONT_SANS}`;
        ctx.fillStyle = '#58646E';
        ctx.fillText(`${q.desc} · 赏 金币${q.coins} 仙玉${q.jade} 功德+${q.xp}`, mx + 28, ry + 41);
        drawSlimProgressBar(ctx, mx + 28, ry + 54, 240, 5.5, cur / q.target, {
          fillTop: '#5CE59E',
          fillBot: '#1E8C58',
        });

        const bx = mx + mw - 104;
        drawWoodenButton(ctx, bx, ry + 15, 78, 38, isClaimed ? '已领' : done ? '领取' : '进行中', {
          bgTop: isClaimed ? '#8A96A0' : done ? '#5CE59E' : '#C8C0AE',
          bgBot: isClaimed ? '#5A6670' : done ? '#1E8C58' : '#9E9482',
          border: '#FFF5D0',
          textColor: '#FFFDF5',
          fontSize: 14,
          disabled: !done || isClaimed,
          radius: 9,
        });
        this._addBtn(
          bx,
          ry + 15,
          78,
          38,
          `领任务:${q.id}`,
          () => {
            const r = claimQuest(this.save, q.id);
            if (r.ok) {
              this.persist();
              this._playSfx('coin');
              this.showToast(`任务完成！金币+${r.coins} 仙玉+${r.jade} 功德+${r.xp}`);
            }
          },
          !done || isClaimed
        );
      });
    } else {
      // 封神战令阶梯（免费线 + 尊享金线）
      const xp = this.save.battlePassXp || 0;
      const unlocked = Boolean(this.save.battlePassUnlocked);
      const cf = this.save.battlePassClaimedFree || [];
      const cg = this.save.battlePassClaimedGold || [];

      BATTLE_PASS_TIERS.forEach((row, idx) => {
        const ry = my + 78 + idx * 70;
        const reached = xp >= row.needXp;
        fillRR(ctx, mx + 16, ry, mw - 32, 62, 10, reached ? '#FFF9E8' : '#F2ECDC');
        strokeRR(ctx, mx + 16, ry, mw - 32, 62, 10, reached ? '#E5A828' : 'rgba(156, 138, 106, 0.45)', 1.4);

        drawPillBadge(ctx, mx + 24, ry + 18, 66, 26, `Lv.${row.tier} (${row.needXp})`, {
          bg: reached ? '#1E8C58' : '#324250',
          border: '#FFE07A',
          textColor: '#FFF8DF',
          fontSize: 10.5,
        });

        // 免费档
        const fClaimed = cf.includes(row.tier);
        const fCan = reached && !fClaimed;
        drawWoodenButton(ctx, mx + 100, ry + 12, 134, 38, fClaimed ? '免费✓' : `免费:${row.free.jade}玉+${row.free.coins}金`, {
          bgTop: fCan ? '#5CE59E' : '#B8C2C8',
          bgBot: fCan ? '#1E8C58' : '#7E8A94',
          border: '#FFFFFF',
          textColor: '#FFFDF5',
          fontSize: 11.5,
          disabled: !fCan,
          radius: 8,
        });
        this._addBtn(
          mx + 100,
          ry + 12,
          134,
          38,
          `战令免费:${row.tier}`,
          () => {
            const r = claimBattlePassTier(this.save, row.tier, 'free');
            if (r.ok) {
              this.persist();
              this._playSfx('coin');
              this.showToast(`领取战令 Lv.${row.tier} 免费奖励！`);
            }
          },
          !fCan
        );

        // 尊享金线档
        const gClaimed = cg.includes(row.tier);
        const gCan = reached && unlocked && !gClaimed;
        const gLabel = gClaimed
          ? '尊享✓'
          : row.gold.weaponId
          ? `尊享:${row.gold.jade}玉+神兵`
          : `尊享:${row.gold.jade}玉+${row.gold.coins}金`;
        drawWoodenButton(ctx, mx + 242, ry + 12, 160, 38, gLabel, {
          bgTop: gCan ? '#FFE066' : unlocked ? '#9B8A68' : '#563670',
          bgBot: gCan ? '#CF7816' : unlocked ? '#6B5E46' : '#2E1A42',
          border: '#FFE89E',
          textColor: gCan ? '#361604' : '#FFF2D6',
          fontSize: 11.5,
          disabled: unlocked && !gCan,
          radius: 8,
        });
        this._addBtn(
          mx + 242,
          ry + 12,
          160,
          38,
          `战令尊享:${row.tier}`,
          () => {
            if (!unlocked) {
              this.startPurchase('battle_pass_30');
              return;
            }
            const r = claimBattlePassTier(this.save, row.tier, 'gold');
            if (r.ok) {
              this.persist();
              this._playSfx('purchase');
              this.showToast(`领取战令 Lv.${row.tier} 尊享大奖！`, '#FFE066');
            }
          },
          unlocked && !gCan
        );
      });

      if (!unlocked) {
        drawWoodenButton(ctx, mx + 44, my + mh - 56, mw - 88, 44, '¥30 解锁封神尊享战令（总价值 1200+ 仙玉）', {
          bgTop: '#B864F8',
          bgBot: '#6B21A8',
          border: '#F0D0FF',
          textColor: '#FFFDF5',
          fontSize: 14.5,
          sheenTime: this.time,
        });
        this._addBtn(mx + 44, my + mh - 56, mw - 88, 44, '解锁战令', () => this.startPurchase('battle_pass_30'));
      }
    }
  }

  // ---------- 弹层 13：聚宝盆离线挂机收益 ----------
  _renderIdleModal(ctx) {
    const H = this.H;
    const mw = 392;
    const mh = 390;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '聚宝盆 · 挂机收益');

    drawLacquerMedallion(ctx, mx + mw - 18, my + 4, 16, { border: '#F2C65E', bgTop: '#D44234', bgBot: '#8A1C16' });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', mx + mw - 18, my + 4.5);
    this._addBtn(mx + mw - 36, my - 14, 36, 36, '关闭聚宝盆', () => {
      this.overlay = null;
    });

    const st = getIdleTreasuryStatus(this.save);
    const mins = Math.floor(st.elapsedSec / 60);
    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;
    const vip = isVipActive(this.save);

    drawLobbyIcon(ctx, 'idle', W / 2, my + 90, 40, this.time);
    ctx.textAlign = 'center';
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.fillStyle = '#4A5660';
    ctx.fillText(`已汇聚灵气：${hrs > 0 ? `${hrs}小时` : ''}${remM}分钟（上限 8 小时）`, W / 2, my + 148);
    ctx.font = `700 12px ${FONT_SANS}`;
    ctx.fillStyle = vip ? '#1E8C58' : '#8C4B12';
    ctx.fillText(`当前产速：${st.coinsPerMin} 金币/分 ${vip ? '（VIP +20% 生效中）' : '（开通月卡产速 +20%）'}`, W / 2, my + 170);

    // 收益预览条
    drawLacquerCapsule(ctx, mx + 26, my + 194, mw - 52, 62, { radius: 13, border: '#E5B44C' });
    drawCoinIcon(ctx, mx + 64, my + 225, 13);
    ctx.textAlign = 'left';
    ctx.font = `900 18px ${FONT_SANS}`;
    ctx.fillStyle = '#FFE484';
    ctx.fillText(`+${st.coins}`, mx + 84, my + 225.5);

    drawJadeIcon(ctx, W / 2 + 2, my + 225, 12);
    ctx.fillStyle = '#C8FFFF';
    ctx.fillText(`+${st.jade}玉`, W / 2 + 20, my + 225.5);

    ctx.textAlign = 'right';
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.fillStyle = '#FFE0B8';
    ctx.fillText(`神兵碎片 +${st.shards}`, mx + mw - 42, my + 225.5);

    drawWoodenButton(ctx, mx + 22, my + 292, 186, 54, vip ? '免广双倍收获' : '看视频双倍收获', {
      bgTop: '#5CE59E',
      bgBot: '#1E8C58',
      border: '#B8F7D6',
      textColor: '#FFFDF5',
      fontSize: 16.5,
      disabled: !st.ready,
      sheenTime: st.ready ? this.time : 0,
    });
    if (st.ready) drawAdBadge(ctx, mx + 198, my + 298, vip);
    this._addBtn(
      mx + 22,
      my + 292,
      186,
      54,
      '聚宝盆双倍领',
      () => {
        this.runRewardedAd('idle_double', () => {
          const r = claimIdleTreasury(this.save, true);
          if (r.ok) {
            this.persist();
            this._playSfx('purchase');
            this.spawnCoinBurst(W / 2, my + 210, 16);
            this.showToast(`双倍收获！金币+${r.coins} 仙玉+${r.jade} 碎片+${r.shardCount}`, '#FFE066');
          }
        });
      },
      !st.ready
    );

    drawWoodenButton(ctx, mx + mw - 172, my + 292, 150, 54, st.ready ? '普通收获' : '汇聚中', {
      bgTop: '#F8D46A',
      bgBot: '#CF841C',
      border: '#FFF0B8',
      fontSize: 17.5,
      disabled: !st.ready,
    });
    this._addBtn(
      mx + mw - 172,
      my + 292,
      150,
      54,
      '聚宝盆普通领',
      () => {
        const r = claimIdleTreasury(this.save, false);
        if (r.ok) {
          this.persist();
          this._playSfx('coin');
          this.spawnCoinBurst(W / 2, my + 210, 10);
          this.showToast(`聚宝盆收获 金币+${r.coins} 仙玉+${r.jade}`);
        }
      },
      !st.ready
    );
  }

  // ---------- 弹层 14：内购沙箱/订单确认弹层（未配置微信米大师 offerId 时的 H5/开发演示通道） ----------
  _renderCheckoutModal(ctx) {
    const sku = IAP_SKU_MAP[this.checkoutSkuId];
    if (!sku) {
      this.overlay = null;
      return;
    }
    const mw = 382;
    const mh = 310;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((this.H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '订单支付确认');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 20px ${FONT_CALLI}`;
    ctx.fillStyle = '#1B252E';
    ctx.fillText(sku.name, W / 2, my + 56);

    ctx.font = `900 28px ${FONT_SANS}`;
    ctx.fillStyle = '#C9382B';
    ctx.fillText(`¥ ${sku.priceYuan}.00`, W / 2, my + 96);

    fillRR(ctx, mx + 24, my + 124, mw - 48, 70, 10, '#FFFDF7');
    strokeRR(ctx, mx + 24, my + 124, mw - 48, 70, 10, 'rgba(166, 138, 92, 0.5)', 1.2);
    ctx.font = `700 12px ${FONT_SANS}`;
    ctx.fillStyle = '#3B4854';
    ctx.fillText(sku.summary.slice(0, 26), W / 2, my + 148);
    ctx.fillStyle = '#1B6B9E';
    ctx.fillText('开发预览模式：填入微信米大师 offerId 即切真实收款', W / 2, my + 174);

    drawWoodenButton(ctx, mx + 26, my + 224, 152, 48, '取消', {
      bgTop: '#4A5D6E',
      bgBot: '#263442',
      border: '#C8D4DE',
      textColor: '#EEF2F5',
      fontSize: 17,
    });
    this._addBtn(mx + 26, my + 224, 152, 48, '取消支付', () => {
      this.checkoutSkuId = null;
      this.overlay = 'mall';
    });

    drawWoodenButton(ctx, mx + mw - 178, my + 224, 152, 48, '模拟支付发货', {
      bgTop: '#5CE59E',
      bgBot: '#1E8C58',
      border: '#B8F7D6',
      textColor: '#FFFDF5',
      fontSize: 16.5,
      sheenTime: this.time,
    });
    this._addBtn(mx + mw - 178, my + 224, 152, 48, '确认模拟支付', () => {
      this._completePurchase(sku.id);
    });
  }

  // ---------- 弹层 15：变现收益与微信流量主配置总览 ----------
  _renderRevenueModal(ctx) {
    const rev = getRevenueSummary(this.save);
    const mw = 414;
    const mh = 434;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((this.H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '变现收益与配置');

    const rows = [
      ['激励视频完播 / 展示', `${rev.adCompletions} / ${rev.adImpressions} 次`],
      ['插屏广告展示', `${rev.interstitials} 次`],
      ['估算 IAA 广告收益 (eCPM ¥55)', `¥ ${rev.estAdCny.toFixed(2)}`],
      ['IAP 内购订单 / 模拟流水', `${rev.iapOrders} 单 · ¥ ${rev.iapGrossCny.toFixed(2)}`],
      ['微信分享裂变次数', `${rev.shares} 次`],
      ['微信流量主 adUnitId 状态', rev.liveWechatAds ? '✅ 已配置正式广告位' : '🟡 预览模式（填 monetization.js）'],
      ['微信米大师 offerId 状态', rev.liveWechatMidas ? '✅ 已配置正式支付' : '🟡 沙箱模式（填 monetization.js）'],
    ];

    rows.forEach(([k, v], idx) => {
      const ry = my + 40 + idx * 42;
      fillRR(ctx, mx + 18, ry, mw - 36, 36, 9, '#FFFDF7');
      strokeRR(ctx, mx + 18, ry, mw - 36, 36, 9, 'rgba(166, 138, 92, 0.36)', 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `700 12.5px ${FONT_SANS}`;
      ctx.fillStyle = '#384652';
      ctx.fillText(k, mx + 28, ry + 18.5);
      ctx.textAlign = 'right';
      ctx.font = `800 12.5px ${FONT_SANS}`;
      ctx.fillStyle = k.includes('收益') || k.includes('流水') ? '#C9382B' : '#1B2A38';
      ctx.fillText(v, mx + mw - 28, ry + 18.5);
    });

    ctx.textAlign = 'center';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = '#52606A';
    ctx.fillText('上线步骤：在 src/monetization.js 填入微信流量主 adunit ID 即可收款', W / 2, my + mh - 74);

    drawWoodenButton(ctx, W / 2 - 80, my + mh - 56, 160, 42, '返回', {
      bgTop: '#F8D46A',
      bgBot: '#CF841C',
      border: '#FFF0B8',
      fontSize: 18,
    });
    this._addBtn(W / 2 - 80, my + mh - 56, 160, 42, '关闭收益面板', () => {
      this.overlay = null;
    });
  }

  // ---------- 最高层：内置 3 秒激励视频广告预览播放器（无真 adUnitId 时流畅体验闭环） ----------
  _renderAdPreviewModal(ctx) {
    const ad = this.adOverlay;
    if (!ad) return;
    const H = this.H;
    ctx.fillStyle = 'rgba(4, 8, 14, 0.9)';
    ctx.fillRect(0, 0, W, H);

    const mw = 396;
    const mh = 330;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    fillRR(ctx, mx, my, mw, mh, 18, '#132030');
    strokeRR(ctx, mx, my, mw, mh, 18, '#FFE066', 2.2);

    drawPillBadge(ctx, mx + 18, my + 16, 132, 24, '🎬 激励视频广告位', {
      bg: '#C93224',
      border: '#FFE07A',
      textColor: '#FFFDF0',
      fontSize: 11.5,
    });
    const secLeft = Math.ceil(ad.timer);
    drawPillBadge(ctx, mx + mw - 104, my + 16, 86, 24, `${secLeft}s 后领奖`, {
      bg: '#1D3346',
      border: '#4CE8E0',
      textColor: '#C8FFFF',
      fontSize: 11.5,
    });

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 24px ${FONT_CALLI}`;
    drawCleanText(ctx, ad.title, W / 2, my + 96, '#FFE88A', 'rgba(8, 12, 18, 0.9)', 1.5);
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillStyle = '#E6F2FA';
    ctx.fillText(ad.desc, W / 2, my + 132);

    const prog = 1 - ad.timer / Math.max(0.1, ad.duration);
    drawSlimProgressBar(ctx, mx + 36, my + 168, mw - 72, 10, prog, {
      fillTop: '#72F7B6',
      fillBot: '#1E8C58',
    });

    ctx.font = `600 11.5px ${FONT_SANS}`;
    ctx.fillStyle = '#8AA8BC';
    ctx.fillText(`广告位 ID: ${ad.placementId}（正式包自动唤起微信流量主视频）`, W / 2, my + 204);

    drawWoodenButton(ctx, mx + 44, my + 240, mw - 88, 52, '跳过演示 · 立即领取奖励', {
      bgTop: '#5CE59E',
      bgBot: '#1E8C58',
      border: '#B8F7D6',
      textColor: '#FFFDF5',
      fontSize: 17,
      sheenTime: this.time,
    });
    this._addBtn(mx + 44, my + 240, mw - 88, 52, '完成广告领奖', () => {
      const done = ad.onComplete;
      this.adOverlay = null;
      if (done) done();
    });
  }

  _renderParticles(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'ink') {
        circle(ctx, p.x, p.y, p.r * (0.5 + a * 0.5), p.color);
      } else if (p.kind === 'coin') {
        drawCoinIcon(ctx, p.x, p.y, 10);
      }
      ctx.restore();
    }
  }

  _renderToast(ctx) {
    if (!this.toast) return;
    const a = Math.min(1, this.toast.timer * 2.5);
    ctx.save();
    ctx.globalAlpha = a;
    const tw = Math.min(W - 40, Math.max(180, this.toast.text.length * 14.5 + 36));
    drawLacquerCapsule(ctx, (W - tw) / 2, 128, tw, 36, {
      border: '#F2C65E',
      bgTop: 'rgba(24, 36, 48, 0.94)',
      bgBot: 'rgba(12, 20, 28, 0.96)',
    });
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.toast.color;
    ctx.fillText(this.toast.text, W / 2, 146.5);
    ctx.restore();
  }
}
