// 封神小将 · 主游戏控制器（水墨演阵自走棋 · H5 与微信小游戏共用核心）
import {
  W,
  PALETTE as C,
  RARITIES,
  RARITY_ORDER,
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
import { BattleEngine, ARENA_W, ARENA_H } from './battle.js';
import { Sfx } from './audio.js';
import {
  FONT_SANS,
  FONT_CALLI,
  fillRR,
  strokeRR,
  circle,
  drawStar,
  strokeTextBold,
  drawCoinIcon,
  drawPeachIcon,
  drawStaminaIcon,
  drawGearIcon,
  drawShovelIcon,
  drawBattlefieldBg,
  drawHomeLandscape,
  drawMatchmakingBg,
  drawHeroAvatar,
  drawWeaponArt,
  drawDivineArtIcon,
  drawHomeBanterHero,
  drawTroopUnit,
  drawBattleHero,
  drawCommander,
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

    // 战斗交互（拖拽手牌或点击选中手牌）
    this.selectedTrayIdx = -1;
    this.dragState = null; // { kind: 'tray'|'weapon', idx, item, weaponId, x, y, startX, startY, moved }

    // 商店与装备库状态
    this.shopOffers = [];
    this.shopRefreshLeft = 1;
    this.warehousePage = 0;
    this.detailWeaponId = null;
    this.equipPickWeaponId = null;
    this.recycleRarities = new Set(['common', 'rare', 'excellent']);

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
      }
    }
    if (this.sfx) this.sfx.resume();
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
    // 战斗界面自适应高度，确保 660~1050 高度均不遮挡
    const cellW = 54;
    const cellH = Math.min(48, Math.max(38, Math.floor((H - 420) / 8)));
    const gridW = cellW * GRID_COLS;
    const gridH = cellH * GRID_ROWS;
    const gridX0 = Math.round((W - gridW) / 2);

    const enemyGridY0 = 42;
    const enemyHpY = enemyGridY0 + gridH + 10;

    const summonBtnH = 54;
    const summonBtnY = H - summonBtnH - 12;
    const traySize = 56;
    const trayY = summonBtnY - traySize - 10;
    const trayGap = 7;
    const trayTotalW = traySize * 5 + trayGap * 4;
    const trayX0 = Math.round((W - trayTotalW) / 2) + 8;

    const playerGridY0 = trayY - gridH - 18;
    const playerHpY = playerGridY0 - 22;

    const fieldTop = enemyHpY + 26;
    const fieldBottom = Math.max(fieldTop + 140, playerHpY - 12);

    this.layout = {
      cellW,
      cellH,
      gridW,
      gridH,
      gridX0,
      enemyGrid: { x0: gridX0, y0: enemyGridY0, cellW, cellH },
      enemyHpY,
      playerGrid: { x0: gridX0, y0: playerGridY0, cellW, cellH },
      playerHpY,
      fieldTop,
      fieldBottom,
      trayX0,
      trayY,
      traySize,
      trayGap,
      summonBtn: { x: Math.round(W / 2 - 84), y: summonBtnY, w: 168, h: summonBtnH },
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
    return { x: g.x0 + (c + 0.5) * g.cellW, y: g.y0 + (r + 0.5) * g.cellH };
  }

  getTraySlotCenter(idx) {
    const { trayX0, trayY, traySize, trayGap } = this.layout;
    return { x: trayX0 + idx * (traySize + trayGap) + traySize / 2, y: trayY + traySize / 2 };
  }

  getWarehouseGridGeometry() {
    const topY = 82;
    const cols = 4;
    const rows = 4;
    const cardW = 104;
    const cardH = Math.min(62, Math.max(48, Math.floor((this.H - 410) / 5.2)));
    const gapX = 8;
    const gapY = 8;
    const totalW = cols * cardW + (cols - 1) * gapX;
    const x0 = Math.round((W - totalW) / 2);
    const pagerY = topY + rows * (cardH + gapY) + 12;
    const heroCardH = Math.min(72, Math.max(58, Math.floor((this.H - pagerY - 124) / 3)));
    const heroBarY = pagerY + 42;
    const heroGridY = heroBarY + 48;
    const heroCardW = 106;
    const heroGapX = 8;
    const heroGapY = 10;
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

    const oppPool = [
      { name: '闻仲太师', heroId: 'wenzhong', rankName: '至尊王者', winRate: 75 },
      { name: '申公豹道友', heroId: 'shengongbao', rankName: '封神大将', winRate: 71 },
      { name: '青龙关守将', heroId: 'yangjian', rankName: '玉虚先锋', winRate: 68 },
      { name: '朝歌大元帅', heroId: 'leizhenzi', rankName: '巅峰王者', winRate: 74 },
    ];
    const opp = oppPool[Math.floor(Math.random() * oppPool.length)];
    this.matchmaking = {
      timer: 1.45,
      opponent: opp,
      playerRank: getRankByStars(this.save.stars),
      playerWinRate: getWinRate(this.save),
    };
    this.screen = 'matchmaking';
    this.overlay = null;
    this._playSfx('summon');
  }

  startBattle(opts = {}) {
    const oppName = this.matchmaking ? this.matchmaking.opponent.name : '殷商大将';
    this.battle = new BattleEngine({
      save: this.save,
      playerName: this.save.playerName,
      enemyName: oppName,
      ...opts,
    });
    this.screen = 'playing';
    this.overlay = null;
    this.pendingRewards = null;
    this.selectedTrayIdx = -1;
    this.dragState = null;
    this._playSfx('heroEnter');
  }

  finishBattle(won) {
    if (this.overlay === 'result') return;
    this.pendingRewards = computeBattleRewards(won, this.save);
    this.overlay = 'result';
    this._playSfx(won ? 'win' : 'lose');
  }

  claimBattleRewards(doubleCoins = false) {
    if (!this.pendingRewards) return;
    const gained = applyBattleRewards(this.save, this.pendingRewards, doubleCoins);
    this.persist();
    this._playSfx('coin');
    this.spawnCoinBurst(W / 2, this.H * 0.58, 12);
    this.pendingRewards = null;
    this.battle = null;
    this.screen = 'home';
    this.openShop(true);
    this.showToast(`获得金币 +${gained} 与战利品武器！`);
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

    if (this.screen === 'playing' && this.battle && !this.overlay) {
      this.battle.step(dt);
      const events = this.battle.drainEvents();
      for (const ev of events) {
        if (ev.type === 'expand') {
          this._playSfx('shovel');
          if (ev.side === 'player') {
            const pt = this.getPlayerCellCenter(ev.r, ev.c);
            this.spawnInkBurst(pt.x, pt.y, '#8B6B43', 10);
          }
        } else if (ev.type === 'place') {
          if (ev.side === 'player') this._playSfx('place');
        } else if (ev.type === 'merge') {
          if (ev.side === 'player') {
            this._playSfx('merge', ev.level);
            const pt = this.getPlayerCellCenter(ev.r, ev.c);
            this.spawnInkBurst(pt.x, pt.y, '#F5C445', 12);
          }
        } else if (ev.type === 'heroEnter') {
          this._playSfx('heroEnter');
        } else if (ev.type === 'hit') {
          this._playSfx('clash');
        } else if (ev.type === 'arrow') {
          this._playSfx('arrow');
        } else if (ev.type === 'weaponProc') {
          this._playSfx('weaponProc');
        } else if (ev.type === 'spell') {
          this._playSfx('spell');
        } else if (ev.type === 'death') {
          const sy = this.arenaToScreenY(ev.y);
          this.spawnInkBurst(ev.x, sy, ev.side === 'player' ? '#24201C' : '#C42822', ev.isHero ? 14 : 6);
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
      // 1. 匹配页面点击直接跳过进战斗
      if (this.screen === 'matchmaking') {
        this.startBattle();
        return;
      }

      // 2. 战斗中（无弹层）：检测手牌槽拖拽开始
      if (this.screen === 'playing' && !this.overlay && this.battle) {
        const trayIdx = this._hitTraySlot(x, y);
        if (trayIdx >= 0) {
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
        // 点选已选中手牌后的格子放置
        if (this.selectedTrayIdx >= 0) {
          const cellPos = this._hitPlayerGrid(x, y);
          if (cellPos) {
            this._tryDropTray(this.selectedTrayIdx, cellPos.r, cellPos.c);
            this.selectedTrayIdx = -1;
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
      if (!this.dragState) return;
      const d = this.dragState;
      this.dragState = null;

      if (d.kind === 'tray' && this.battle && this.screen === 'playing') {
        const cellPos = this._hitPlayerGrid(x, y);
        if (cellPos) {
          this._tryDropTray(d.idx, cellPos.r, cellPos.c);
          this.selectedTrayIdx = -1;
        } else if (!d.moved) {
          // 轻点切换选中状态，方便单手点格放置
          this.selectedTrayIdx = this.selectedTrayIdx === d.idx ? -1 : d.idx;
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

  _tryDropTray(trayIdx, r, c) {
    if (!this.battle) return;
    const res = this.battle.dropTrayItem('player', trayIdx, r, c);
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
    const c = Math.floor((x - g.x0) / g.cellW);
    const r = Math.floor((y - g.y0) / g.cellH);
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
      this._renderPlaying(ctx);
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
    }

    // 全局粒子与提示飘条
    this._renderParticles(ctx);
    this._renderToast(ctx);

    ctx.restore();
  }

  // ---------- 1. 首页 ----------
  _renderHome(ctx) {
    const H = this.H;
    drawHomeLandscape(ctx, H, this.time);

    // 顶栏：头像、金币、体力、设置
    fillRR(ctx, 14, 16, 48, 48, 10, '#F5EFE0');
    strokeRR(ctx, 14, 16, 48, 48, 10, '#5C3B1E', 2.2);
    drawHeroAvatar(ctx, 'nezha', 38, 40, 19);

    // 金币栏
    fillRR(ctx, 74, 24, 114, 30, 15, 'rgba(38, 28, 20, 0.72)');
    drawCoinIcon(ctx, 90, 39, 12);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 16px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.save.coins), 108, 39);

    // 体力栏（含 + 补满按钮）
    fillRR(ctx, 200, 24, 126, 30, 15, 'rgba(38, 28, 20, 0.72)');
    drawStaminaIcon(ctx, 216, 39, 11);
    ctx.fillStyle = '#E6FFEC';
    ctx.font = `800 15px ${FONT_SANS}`;
    ctx.fillText(`${this.save.stamina}/${MAX_STAMINA}`, 232, 39);
    circle(ctx, 314, 39, 12, '#4CA652');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 17px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('+', 314, 39);
    this._addBtn(296, 21, 36, 36, '补充体力', () => {
      this.save.stamina = MAX_STAMINA;
      this.persist();
      this._playSfx('coin');
      this.showToast('体力已补满至 30/30！');
    });

    // 设置按钮
    drawGearIcon(ctx, 40, 96, 17);
    this._addBtn(18, 74, 44, 44, '设置', () => {
      this.overlay = 'settings';
    });

    // 游戏标题与段位徽章
    const rank = getRankByStars(this.save.stars);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 32px ${FONT_CALLI}`;
    strokeTextBold(ctx, '封神小将', W / 2, 92, '#2B2016', '#F8F2DE', 5);

    // 段位山岳徽章 + 星数
    const badgeY = 148;
    fillRR(ctx, W / 2 - 74, badgeY - 18, 148, 36, 16, rank.color);
    strokeRR(ctx, W / 2 - 74, badgeY - 18, 148, 36, 16, '#FFF2C2', 2.2);
    ctx.font = `900 18px ${FONT_CALLI}`;
    strokeTextBold(ctx, rank.name, W / 2, badgeY, '#FFF9DF', '#2E1A08', 3.2);

    drawStar(ctx, W / 2 - 26, badgeY + 34, 13, 6, 5);
    ctx.fillStyle = '#F7C948';
    ctx.fill();
    ctx.strokeStyle = '#7A4608';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.font = `900 20px ${FONT_SANS}`;
    strokeTextBold(ctx, `x${this.save.stars}`, W / 2 + 12, badgeY + 35, '#FFF5C2', '#522C08', 3.8);

    // 两位封神墨将对峙喊话（左崖哪吒，右岸申公豹）
    const phase = Math.floor(this.time / 3.2) % 2;
    const leftSpeech = phase === 0 ? '你敢上来吗！' : null;
    const rightSpeech = phase === 1 ? '你敢下来吗！' : null;
    drawHomeBanterHero(ctx, 'nezha', '哪', 108, H * 0.43, 1, this.time, leftSpeech);
    drawHomeBanterHero(ctx, 'shengongbao', '申', 368, H * 0.56, -1, this.time, rightSpeech);

    // 中央下方：交叉神兵 + 「开始游戏」主按钮
    const ctaY = H - 200;
    ctx.save();
    ctx.translate(W / 2, ctaY - 26);
    ctx.save();
    ctx.rotate(-0.6);
    drawWeaponArt(ctx, 'huojianqiang', 0, 0, 62);
    ctx.restore();
    ctx.save();
    ctx.rotate(0.6);
    drawWeaponArt(ctx, 'dashenbian', 0, 0, 60);
    ctx.restore();
    ctx.restore();

    const btnW = 224;
    const btnH = 62;
    const btnX = Math.round(W / 2 - btnW / 2);
    drawWoodenButton(ctx, btnX, ctaY, btnW, btnH, '开始游戏', {
      bgTop: '#F8D46A',
      bgBot: '#DD9522',
      fontSize: 28,
    });
    this._addBtn(btnX, ctaY, btnW, btnH, '开始游戏', () => this.startMatchmaking());

    // 消耗体力标注
    drawStaminaIcon(ctx, W / 2 - 14, ctaY + btnH + 22, 10);
    ctx.font = `800 15px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    strokeTextBold(ctx, `x${ENTRY_STAMINA_COST}`, W / 2 + 2, ctaY + btnH + 22, '#FFF8DF', '#2B1D0E', 3);

    // 底部三键导航：排行榜 | 神通商店 | 武器背包
    const navY = H - 88;
    const navItems = [
      {
        x: 30,
        label: '排行榜',
        color: '#C94132',
        icon: 'rank',
        action: () => {
          this.overlay = 'leaderboard';
        },
      },
      {
        x: W / 2 - 44,
        label: '神通商店',
        color: '#7D4CC8',
        icon: 'shop',
        action: () => this.openShop(false),
      },
      {
        x: W - 118,
        label: '武器背包',
        color: '#B87228',
        icon: 'bag',
        action: () => this.openWarehouse(),
      },
    ];
    for (const nav of navItems) {
      fillRR(ctx, nav.x, navY, 88, 66, 14, 'rgba(42, 28, 16, 0.72)');
      strokeRR(ctx, nav.x, navY, 88, 66, 14, '#E8C574', 2);
      if (nav.icon === 'rank') {
        fillRR(ctx, nav.x + 28, navY + 9, 32, 26, 5, nav.color);
        drawStar(ctx, nav.x + 44, navY + 22, 9, 4, 5);
        ctx.fillStyle = '#FFE066';
        ctx.fill();
      } else if (nav.icon === 'shop') {
        drawDivineArtIcon(ctx, DIVINE_ART_MAP.fengshenzhujian, nav.x + 44, navY + 22, 16);
      } else {
        drawWeaponArt(ctx, 'huojianqiang', nav.x + 44, navY + 22, 34);
      }
      ctx.font = `800 13px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFF5D6';
      ctx.fillText(nav.label, nav.x + 44, navY + 51);
      this._addBtn(nav.x, navY, 88, 66, nav.label, nav.action);
    }
  }

  // ---------- 2. 匹配成功过场 ----------
  _renderMatchmaking(ctx) {
    const H = this.H;
    const m = this.matchmaking;
    drawMatchmakingBg(ctx, H, this.time);
    if (!m) return;

    // 右上：敌方名片
    const opp = m.opponent;
    fillRR(ctx, 210, H * 0.2, 246, 86, 14, 'rgba(20, 42, 46, 0.56)');
    strokeRR(ctx, 210, H * 0.2, 246, 86, 14, '#A8E4E8', 2);
    drawHeroAvatar(ctx, opp.heroId, 412, H * 0.2 + 43, 30);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = `900 22px ${FONT_CALLI}`;
    strokeTextBold(ctx, opp.rankName, 368, H * 0.2 + 28, '#FFE38A', '#3D1A08', 4);
    ctx.font = `800 16px ${FONT_SANS}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${opp.name} · 胜率:${opp.winRate}%`, 368, H * 0.2 + 58);

    // 左下：我方名片
    fillRR(ctx, 24, H * 0.68, 250, 86, 14, 'rgba(60, 26, 14, 0.58)');
    strokeRR(ctx, 24, H * 0.68, 250, 86, 14, '#FFD699', 2);
    drawHeroAvatar(ctx, 'nezha', 68, H * 0.68 + 43, 30);
    ctx.textAlign = 'left';
    ctx.font = `900 22px ${FONT_CALLI}`;
    strokeTextBold(ctx, m.playerRank.name, 112, H * 0.68 + 28, '#FFE38A', '#3D1A08', 4);
    ctx.font = `800 16px ${FONT_SANS}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`胜率:${m.playerWinRate}%`, 112, H * 0.68 + 58);
  }

  // ---------- 3. 实时战斗画面 ----------
  _renderPlaying(ctx) {
    const H = this.H;
    const b = this.battle;
    if (!b) return;
    drawBattlefieldBg(ctx, H, this.time);

    // 左上倒计时 + 设置按钮
    const mins = Math.floor(b.timeLeft / 60);
    const secs = Math.floor(b.timeLeft % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    ctx.font = `900 20px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, timeStr, 14, 58, '#FFF28A', '#4D2B0D', 3.8);

    drawGearIcon(ctx, 36, 96, 16);
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    strokeTextBold(ctx, '设置', 36, 124, '#FFF8DF', '#2E2318', 2.8);
    this._addBtn(14, 74, 46, 58, '设置', () => {
      this.overlay = 'settings';
    });

    // 敌方 5×3 城墙基地 + 血条
    drawBaseGrid(ctx, b.sides.enemy, this.layout.enemyGrid, { t: this.time });
    drawBaseHpBar(
      ctx,
      this.layout.gridX0 + 40,
      this.layout.enemyHpY,
      this.layout.gridW - 80,
      16,
      b.sides.enemy.hp,
      b.sides.enemy.maxHp,
      false
    );

    // 玩家 5×3 城墙基地 + 血条（含拖拽高亮预览）
    const activeDragItem =
      this.dragState && this.dragState.kind === 'tray'
        ? this.dragState.item
        : this.selectedTrayIdx >= 0
        ? b.sides.player.tray[this.selectedTrayIdx]
        : null;
    const activeTrayIdx =
      this.dragState && this.dragState.kind === 'tray' ? this.dragState.idx : this.selectedTrayIdx;

    let hoverCell = null;
    if (this.dragState && this.dragState.kind === 'tray') {
      const hit = this._hitPlayerGrid(this.dragState.x, this.dragState.y);
      if (hit) {
        hoverCell = {
          r: hit.r,
          c: hit.c,
          check: b.canDropTrayItem('player', activeTrayIdx, hit.r, hit.c),
        };
      }
    }
    const expandable =
      activeDragItem && activeDragItem.kind === 'shovel' ? b.getExpandableCells('player') : [];

    drawBaseHpBar(
      ctx,
      this.layout.gridX0 + 40,
      this.layout.playerHpY,
      this.layout.gridW - 80,
      16,
      b.sides.player.hp,
      b.sides.player.maxHp,
      true
    );
    drawBaseGrid(ctx, b.sides.player, this.layout.playerGrid, {
      draggingItem: activeDragItem,
      hoverCell,
      expandable,
      t: this.time,
    });

    // 战场中景：骑马巡逻主将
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

    // 战场单位（按 y 排序营造前后纵深）
    const sortedUnits = [...b.units].sort((u1, u2) => u1.y - u2.y);
    for (const u of sortedUnits) {
      const sy = this.arenaToScreenY(u.y);
      if (u.isHero) drawBattleHero(ctx, u, u.x, sy, this.time);
      else drawTroopUnit(ctx, u, u.x, sy, this.time);
    }

    // 飞行弓箭/法宝弹道
    for (const p of b.projectiles) {
      const sy = this.arenaToScreenY(p.y);
      const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
      ctx.save();
      ctx.translate(p.x, sy);
      ctx.rotate(ang);
      if (p.fromHero) {
        circle(ctx, 0, 0, 5, p.color || '#F5C445');
        circle(ctx, -5, 0, 3, 'rgba(255,240,170,0.65)');
      } else {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(6, 0);
        ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(3, -3);
        ctx.lineTo(3, 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 战场特效（神通与神兵爆发）
    for (const ef of b.effects) {
      drawBattleEffect(ctx, ef, (ay) => this.arenaToScreenY(ay), this.time);
    }

    // 伤害飘字
    for (const d of b.damageNums) {
      const sy = this.arenaToScreenY(d.y);
      ctx.font = `900 ${d.crit ? 15 : 12}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      strokeTextBold(
        ctx,
        String(d.val),
        d.x,
        sy,
        d.crit ? '#FFE55C' : '#FFFFFF',
        d.side === 'player' ? '#4A2408' : '#5E0E0E',
        2.5
      );
    }

    // 左侧竖排毛笔字卷标：当前活跃封神神兵
    const callout = b.sides.player.lastWeaponCallout || '火尖枪';
    ctx.save();
    const chars = [...callout];
    const startY = this.layout.playerGrid.y0 + 18;
    const tagH = chars.length * 19 + 14;
    fillRR(ctx, 6, startY - 14, 28, tagH, 8, 'rgba(246, 242, 224, 0.72)');
    strokeRR(ctx, 6, startY - 14, 28, tagH, 8, 'rgba(110, 88, 60, 0.48)', 1.2);
    ctx.font = `800 15px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2A2018';
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 20, startY + idx * 19 + 2);
    });
    ctx.restore();

    // 底部：灵力桃 + 5 槽手牌 + 主动神通按钮 + 召唤按钮
    this._renderBattleControls(ctx, b);

    // 封神登场横幅（置于单位之上）
    if (b.heroBanner) {
      drawHeroBanner(ctx, b.heroBanner, H);
    }

    // 拖拽中的浮动棋子（置于最顶层）
    if (this.dragState && this.dragState.kind === 'tray') {
      this._drawTrayItemGraphic(
        ctx,
        this.dragState.item,
        this.dragState.x - 28,
        this.dragState.y - 28,
        56,
        true
      );
    }
  }

  _renderBattleControls(ctx, b) {
    const p = b.sides.player;
    const { trayX0, trayY, traySize, trayGap, summonBtn } = this.layout;

    // 左侧灵力仙桃
    const peachX = 36;
    const peachY = trayY + traySize / 2;
    drawPeachIcon(ctx, peachX, peachY, 22);
    ctx.font = `900 18px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, String(Math.floor(p.spirit)), peachX + 10, peachY + 14, '#FFF28A', '#4A1F0A', 3.5);

    // 5 格手牌区
    for (let i = 0; i < 5; i++) {
      const sx = trayX0 + i * (traySize + trayGap);
      const isSelected = this.selectedTrayIdx === i;
      const isDraggingThis = this.dragState && this.dragState.kind === 'tray' && this.dragState.idx === i;
      fillRR(ctx, sx, trayY, traySize, traySize, 8, '#FAF8EE');
      strokeRR(
        ctx,
        sx,
        trayY,
        traySize,
        traySize,
        8,
        isSelected ? '#E89B1E' : '#4A433B',
        isSelected ? 3 : 2
      );
      const item = p.tray[i];
      if (item && !isDraggingThis) {
        this._drawTrayItemGraphic(ctx, item, sx, trayY, traySize, false);
      }
    }

    // 右侧主动神通快捷施放按钮（最多显示 2 个，位于托盘右/右上方）
    const activeSlots = p.activeArts.slice(0, 2);
    activeSlots.forEach((slot, idx) => {
      const art = DIVINE_ART_MAP[slot.artId];
      if (!art) return;
      const ax = W - 44;
      const ay = trayY - 12 - idx * 62;
      const ready = slot.cooldown <= 0;
      fillRR(ctx, ax - 25, ay - 27, 50, 54, 12, ready ? '#F8DC78' : '#7D766B');
      strokeRR(ctx, ax - 25, ay - 27, 50, 54, 12, ready ? '#8A480B' : '#3E3934', 2.2);
      drawDivineArtIcon(ctx, art, ax, ay - 6, 15);
      if (!ready) {
        fillRR(ctx, ax - 23, ay - 25, 46, 50, 10, 'rgba(20, 18, 16, 0.58)');
        ctx.font = `900 15px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(String(Math.ceil(slot.cooldown)), ax, ay);
      } else {
        ctx.font = `800 10px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        strokeTextBold(ctx, art.shortName, ax, ay + 18, '#FFF9DC', '#3B1E08', 2.4);
      }
      this._addBtn(
        ax - 25,
        ay - 27,
        50,
        54,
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

    // 底部中央：「召唤」按钮
    const cost = b.getSummonCost('player');
    const canAfford = p.spirit >= cost;
    drawWoodenButton(ctx, summonBtn.x, summonBtn.y, summonBtn.w, summonBtn.h, '', {
      bgTop: canAfford ? '#F6CA5E' : '#B8B0A0',
      bgBot: canAfford ? '#D98F1E' : '#8C8476',
      disabled: !canAfford,
    });
    ctx.font = `900 22px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = canAfford ? '#3A1E0A' : '#4E4A42';
    ctx.fillText('召唤', summonBtn.x + summonBtn.w / 2, summonBtn.y + 20);
    drawPeachIcon(ctx, summonBtn.x + summonBtn.w / 2 - 14, summonBtn.y + 40, 10);
    ctx.font = `900 15px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = canAfford ? '#4A1F0A' : '#4E4A42';
    ctx.fillText(String(cost), summonBtn.x + summonBtn.w / 2 + 2, summonBtn.y + 41);

    this._addBtn(
      summonBtn.x,
      summonBtn.y,
      summonBtn.w,
      summonBtn.h,
      '召唤',
      () => {
        const res = b.summon('player');
        if (res.ok) {
          this.selectedTrayIdx = -1;
          this._playSfx('summon');
        } else {
          this._playSfx('invalid');
          this.showToast('灵力不足，请稍候恢复！', '#FFBEB8');
        }
      },
      !canAfford
    );
  }

  _drawTrayItemGraphic(ctx, item, x, y, size, floating) {
    ctx.save();
    if (floating) {
      ctx.globalAlpha = 0.92;
      fillRR(ctx, x, y, size, size, 10, '#FFFDF2');
      strokeRR(ctx, x, y, size, size, 10, '#D98F1E', 2.6);
    }
    const cx = x + size / 2;
    const cy = y + size / 2;
    if (item.kind === 'shovel') {
      drawShovelIcon(ctx, cx, cy, size * 0.78);
    } else if (item.kind === 'troop') {
      const spec = TROOP_MAP[item.troopId];
      ctx.font = `900 30px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = C.playerInk;
      ctx.fillText(spec ? spec.char : '兵', cx, cy + 2);
      ctx.font = `700 10px ${FONT_SANS}`;
      ctx.fillStyle = '#6E665A';
      ctx.textAlign = 'right';
      ctx.fillText('兵', x + size - 5, y + 11);
    } else if (item.kind === 'heroPart') {
      const hero = HERO_MAP[item.heroId];
      fillRR(ctx, x + 3, y + 3, size - 6, size - 6, 6, '#FFF4D4');
      strokeRR(ctx, x + 3, y + 3, size - 6, size - 6, 6, hero ? hero.color : '#C98A2B', 2);
      ctx.font = `900 28px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = hero ? hero.color : C.ink;
      ctx.fillText(item.char, cx, cy + 1);
      ctx.font = `700 9px ${FONT_SANS}`;
      ctx.fillStyle = '#995810';
      ctx.textAlign = 'right';
      ctx.fillText(hero ? hero.name : '仙', x + size - 4, y + size - 7);
    }
    ctx.restore();
  }

  // ---------- 4. 装备库与 12 封神武将配装 ----------
  _renderWarehouse(ctx) {
    const H = this.H;
    drawBattlefieldBg(ctx, H, this.time);

    // 顶栏：返回、金币、标题、藏兵阁按钮
    fillRR(ctx, 14, 18, 44, 38, 10, '#E8A838');
    strokeRR(ctx, 14, 18, 44, 38, 10, '#5C3310', 2);
    ctx.fillStyle = '#3B1E08';
    ctx.font = `900 22px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('←', 36, 37);
    this._addBtn(14, 18, 44, 38, '返回首页', () => this.goHome());

    fillRR(ctx, 68, 22, 104, 30, 15, 'rgba(38, 28, 20, 0.72)');
    drawCoinIcon(ctx, 84, 37, 11);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 15px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(this.save.coins), 102, 37);

    ctx.textAlign = 'center';
    ctx.font = `900 28px ${FONT_CALLI}`;
    strokeTextBold(ctx, '装备库', W / 2 + 12, 39, '#2A221A', '#FBF6E6', 4);

    // 右上「藏兵阁」按钮
    fillRR(ctx, W - 78, 16, 64, 58, 12, '#A84824');
    strokeRR(ctx, W - 78, 16, 64, 58, 12, '#F7C948', 2.2);
    drawWeaponArt(ctx, 'sanjianliangrendao', W - 46, 36, 30);
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF5CC';
    ctx.fillText('藏兵阁', W - 46, 63);
    this._addBtn(W - 78, 16, 64, 58, '藏兵阁', () => {
      this.overlay = 'armory';
    });

    // 装备库 4×4 分页网格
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

      fillRR(ctx, cx, cy, g.cardW, g.cardH, 8, rar.bg);
      strokeRR(ctx, cx, cy, g.cardW, g.cardH, 8, isPick ? '#FFD84D' : rar.border, isPick ? 3 : 2);
      ctx.font = `800 14px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rar.text;
      ctx.fillText(w.name, cx + g.cardW / 2, cy + 17);

      const need = w.fragNeed || rar.fragNeed;
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.fillStyle = w.frags >= need ? '#C9362B' : '#554E45';
      ctx.fillText(`Lv${w.level} · ${w.frags}/${need}`, cx + g.cardW / 2, cy + 36);

      // 持有数量角标
      if (w.count > 1) {
        circle(ctx, cx + g.cardW - 8, cy + 8, 9, '#4D453D');
        ctx.fillStyle = '#FFF5CC';
        ctx.font = `800 10px ${FONT_SANS}`;
        ctx.fillText(String(w.count), cx + g.cardW - 8, cy + 8);
      }
    }

    // 翻页控件
    ctx.font = `800 16px ${FONT_SANS}`;
    ctx.fillStyle = '#3B3228';
    ctx.textAlign = 'center';
    ctx.fillText(`${this.warehousePage + 1}/${totalPages}`, W / 2, g.pagerY + 12);

    drawWoodenButton(ctx, W / 2 - 96, g.pagerY - 4, 48, 32, '◀', {
      fontSize: 16,
      disabled: this.warehousePage <= 0,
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
      fontSize: 16,
      disabled: this.warehousePage >= totalPages - 1,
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

    // 底部：「封神武将」深木色栏 + 一键回收按钮
    fillRR(ctx, 0, g.heroBarY, W, H - g.heroBarY, 0, '#E8E3D0');
    fillRR(ctx, 0, g.heroBarY, W, 38, 0, '#5A5048');
    ctx.font = `900 22px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(
      ctx,
      this.equipPickWeaponId ? `点击武将装备【${WEAPON_MAP[this.equipPickWeaponId].name}】` : '封神武将',
      W / 2,
      g.heroBarY + 19,
      '#FFE28A',
      '#2E1E12',
      3.5
    );

    // 回收按钮（严密嵌入 38px 栏内，不溢出遮挡武将卡片）
    fillRR(ctx, W - 78, g.heroBarY + 4, 66, 30, 8, '#E5A832');
    strokeRR(ctx, W - 78, g.heroBarY + 4, 66, 30, 8, '#5C3310', 1.8);
    ctx.font = `900 13px ${FONT_SANS}`;
    ctx.fillStyle = '#3B1E08';
    ctx.fillText('回收', W - 45, g.heroBarY + 19);
    this._addBtn(W - 78, g.heroBarY + 4, 66, 30, '回收', () => {
      this.overlay = 'recycle';
    });

    // 12 位封神武将 4×3 配装卡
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

      fillRR(ctx, cx, cy, g.heroCardW, g.heroCardH, 8, '#6B6257');
      strokeRR(
        ctx,
        cx,
        cy,
        g.heroCardW,
        g.heroCardH,
        8,
        this.equipPickWeaponId ? '#F7C948' : isSig ? '#E5A832' : '#403932',
        this.equipPickWeaponId ? 2.4 : 1.8
      );
      ctx.font = `900 15px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFE89E';
      ctx.fillText(hero.name, cx + g.heroCardW / 2, cy + 16);

      // 已装备武器小牌
      fillRR(ctx, cx + 6, cy + 29, g.heroCardW - 12, 23, 5, rar.bg);
      strokeRR(ctx, cx + 6, cy + 29, g.heroCardW - 12, 23, 5, rar.border, 1.4);
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.fillStyle = rar.text;
      ctx.fillText((isSig ? '★' : '') + eqW.name, cx + g.heroCardW / 2, cy + 41);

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
      fillRR(ctx, this.dragState.x - 50, this.dragState.y - 22, 100, 44, 8, rar.bg);
      strokeRR(ctx, this.dragState.x - 50, this.dragState.y - 22, 100, 44, 8, '#FFE066', 2.6);
      ctx.font = `800 14px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rar.text;
      ctx.fillText(w.name, this.dragState.x, this.dragState.y);
    }
  }

  // ---------- 弹层 1：战后结算（胜利/惜败 + 掉落武器 + 双倍领取/领取） ----------
  _renderResultModal(ctx) {
    const rw = this.pendingRewards;
    if (!rw) return;
    const H = this.H;
    const mw = 400;
    const mh = 430;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '');

    // 顶部骑马主将与红幅/灰幅
    drawCommander(ctx, rw.won ? 'player' : 'enemy', W / 2, my + 46, 1, this.time * 4, null);
    fillRR(ctx, W / 2 - 110, my + 66, 220, 44, 12, rw.won ? '#C9382B' : '#656D74');
    strokeRR(ctx, W / 2 - 110, my + 66, 220, 44, 12, '#FFE28A', 2.4);
    ctx.font = `900 30px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, rw.won ? '胜 利' : '惜 败', W / 2, my + 88, '#FFF8DF', '#4A1809', 4.5);

    // 星数与段位
    drawStar(ctx, W / 2 - 36, my + 136, 14, 6, 5);
    ctx.fillStyle = '#F7C948';
    ctx.fill();
    ctx.strokeStyle = '#7A4608';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = `900 22px ${FONT_SANS}`;
    strokeTextBold(
      ctx,
      `x${rw.nextStars} (${rw.starDelta >= 0 ? '+' + rw.starDelta : rw.starDelta})`,
      W / 2 + 24,
      my + 136,
      '#FFF5C2',
      '#4A280A',
      3.5
    );
    ctx.font = `800 16px ${FONT_SANS}`;
    ctx.fillStyle = rw.promoted ? '#C9382B' : '#524436';
    ctx.fillText(
      rw.promoted ? `【恭喜晋升 · ${rw.nextRank.name}】` : `当前段位：${rw.nextRank.name}`,
      W / 2,
      my + 168
    );

    // 金币奖励
    drawCoinIcon(ctx, W / 2 - 26, my + 206, 16);
    ctx.font = `900 22px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    strokeTextBold(ctx, `x${rw.coins}`, W / 2 - 4, my + 206, '#FFE066', '#5A2C08', 3.5);

    // 战利品武器掉落条
    ctx.textAlign = 'center';
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.fillStyle = '#5E4B3A';
    ctx.fillText('获得武器战利品', W / 2, my + 242);
    const chipW = 70;
    const chipGap = 6;
    const totalChipW = rw.drops.length * chipW + (rw.drops.length - 1) * chipGap;
    const chipX0 = Math.round(W / 2 - totalChipW / 2);
    rw.drops.forEach((wid, idx) => {
      const w = WEAPON_MAP[wid] || WEAPON_MAP.duanren;
      const rar = RARITIES[w.rarity] || RARITIES.common;
      const cx = chipX0 + idx * (chipW + chipGap);
      fillRR(ctx, cx, my + 258, chipW, 34, 6, rar.bg);
      strokeRR(ctx, cx, my + 258, chipW, 34, 6, rar.border, 1.6);
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.fillStyle = rar.text;
      ctx.fillText(w.name.slice(0, 4), cx + chipW / 2, my + 275);
    });

    // 双倍领取 / 领取按钮
    drawWoodenButton(ctx, mx + 26, my + 332, 164, 54, '双倍领取', {
      bgTop: '#64CE7E',
      bgBot: '#2E9B4B',
      textColor: '#FFFDF5',
      fontSize: 21,
    });
    this._addBtn(mx + 26, my + 332, 164, 54, '双倍领取', () => this.claimBattleRewards(true));

    drawWoodenButton(ctx, mx + mw - 190, my + 332, 164, 54, '领取', {
      bgTop: '#F8D46A',
      bgBot: '#DD9522',
      fontSize: 22,
    });
    this._addBtn(mx + mw - 190, my + 332, 164, 54, '领取', () => this.claimBattleRewards(false));
  }

  // ---------- 弹层 2：神通法术商店 ----------
  _renderShopModal(ctx) {
    const H = this.H;
    const mw = 428;
    const mh = Math.min(H - 80, 620);
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '神通法术');

    // 关闭 X
    fillRR(ctx, mx + mw - 38, my - 14, 34, 34, 9, '#C94132');
    strokeRR(ctx, mx + mw - 38, my - 14, 34, 34, 9, '#4A1809', 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 18px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', mx + mw - 21, my + 3);
    this._addBtn(mx + mw - 38, my - 14, 34, 34, '关闭商店', () => {
      this.overlay = null;
    });

    // 金币余额
    drawCoinIcon(ctx, mx + 28, my + 34, 11);
    ctx.fillStyle = '#4A2C12';
    ctx.font = `800 15px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(`当前金币: ${this.save.coins}`, mx + 44, my + 35);

    // 3 张可购神通卡
    const cardY0 = my + 56;
    const cardH = 88;
    this.shopOffers.forEach((offer, idx) => {
      const art = DIVINE_ART_MAP[offer.artId];
      if (!art) return;
      const cy = cardY0 + idx * (cardH + 10);
      fillRR(ctx, mx + 14, cy, mw - 28, cardH, 10, '#F7F1DE');
      strokeRR(ctx, mx + 14, cy, mw - 28, cardH, 10, '#A8895C', 1.8);
      drawDivineArtIcon(ctx, art, mx + 52, cy + cardH / 2, 26);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `900 16px ${FONT_SANS}`;
      ctx.fillStyle = '#2B1F14';
      ctx.fillText(art.name, mx + 88, cy + 24);
      ctx.font = `800 12px ${FONT_SANS}`;
      ctx.fillStyle = art.type === 'active' ? '#C9382B' : '#2C8A4B';
      ctx.fillText(art.type === 'active' ? '[主动]' : '[被动]', mx + 162, cy + 24);

      // 描述避头标点换行展示
      ctx.font = `600 11.5px ${FONT_SANS}`;
      ctx.fillStyle = '#5E5040';
      let cut = 17;
      if (art.desc.length > cut && '，。、！）；,.'.includes(art.desc[cut])) cut += 1;
      const line1 = art.desc.slice(0, cut);
      const line2 = art.desc.slice(cut, cut + 20);
      ctx.fillText(line1, mx + 88, cy + 48);
      if (line2) ctx.fillText(line2, mx + 88, cy + 66);

      // 购买 / 免费领取 / 已购按钮（使用清晰矢量金币图标替代 emoji）
      const bx = mx + mw - 102;
      const by = cy + 22;
      if (offer.purchased) {
        fillRR(ctx, bx, by, 76, 42, 10, '#D4F2DB');
        ctx.fillStyle = '#1E7A38';
        ctx.font = `900 18px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText('✓ 已得', bx + 38, by + 21);
      } else {
        const isFree = offer.price === 0;
        const canBuy = this.save.coins >= offer.price;
        drawWoodenButton(ctx, bx, by, 76, 42, isFree ? '免费领' : '', {
          bgTop: isFree ? '#76DA8B' : '#F8D46A',
          bgBot: isFree ? '#349E4E' : '#DD9522',
          fontSize: 15,
          disabled: !canBuy,
        });
        if (!isFree) {
          drawCoinIcon(ctx, bx + 22, by + 21, 9);
          ctx.font = `900 16px ${FONT_SANS}`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = canBuy ? '#3A1F0A' : '#554E45';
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
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.fillStyle = '#3B2818';
    ctx.fillText('我的神通（点击可装配/卸下）', mx + 16, myY);

    const ownedActives = this.save.ownedArts.filter((id) => DIVINE_ART_MAP[id]?.type === 'active');
    const ownedPassives = this.save.ownedArts.filter((id) => DIVINE_ART_MAP[id]?.type === 'passive');
    const rows = [
      { label: '主动', owned: ownedActives, equipped: this.save.equippedActive, type: 'active', y: myY + 18 },
      { label: '被动', owned: ownedPassives, equipped: this.save.equippedPassive, type: 'passive', y: myY + 76 },
    ];
    for (const row of rows) {
      fillRR(ctx, mx + 14, row.y, 44, 48, 8, '#7A5638');
      ctx.fillStyle = '#FFF5D6';
      ctx.font = `800 14px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(row.label, mx + 36, row.y + 24);
      for (let i = 0; i < 5; i++) {
        const sx = mx + 66 + i * 68;
        const aid = row.owned[i];
        const isEq = aid ? row.equipped.includes(aid) : false;
        fillRR(ctx, sx, row.y, 58, 48, 8, isEq ? '#F4E8C2' : '#D7CCB2');
        strokeRR(ctx, sx, row.y, 58, 48, 8, isEq ? '#2E9B4B' : '#7D684E', isEq ? 2.2 : 1.6);
        if (aid && DIVINE_ART_MAP[aid]) {
          ctx.save();
          if (!isEq) ctx.globalAlpha = 0.48;
          drawDivineArtIcon(ctx, DIVINE_ART_MAP[aid], sx + 29, row.y + 24, 18);
          ctx.restore();
          if (isEq) {
            circle(ctx, sx + 50, row.y + 9, 7, '#2E9B4B');
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `900 10px ${FONT_SANS}`;
            ctx.fillText('✓', sx + 50, row.y + 10);
          }
          this._addBtn(sx, row.y, 58, 48, `槽位:${DIVINE_ART_MAP[aid].name}`, () => {
            const res = toggleEquipArt(this.save, aid);
            if (res.ok) {
              this.persist();
              this.showToast(`${res.equipped ? '已装配' : '已卸下'}【${DIVINE_ART_MAP[aid].name}】`);
            }
          });
        }
      }
    }

    // 底部刷新按钮
    const refY = my + mh - 58;
    drawWoodenButton(
      ctx,
      W / 2 - 84,
      refY,
      168,
      44,
      `刷新 (${this.shopRefreshLeft}/1)`,
      {
        bgTop: '#F8D46A',
        bgBot: '#DD9522',
        fontSize: 18,
        disabled: this.shopRefreshLeft <= 0,
      }
    );
    this._addBtn(
      W / 2 - 84,
      refY,
      168,
      44,
      '刷新商店',
      () => {
        if (this.shopRefreshLeft <= 0) return;
        this.shopRefreshLeft--;
        this.shopOffers = rollShopOffers(this.save);
        this._playSfx('summon');
      },
      this.shopRefreshLeft <= 0
    );
  }

  // ---------- 弹层 3：藏兵阁（12 件传说封神神兵画廊） ----------
  _renderArmoryModal(ctx) {
    const H = this.H;
    const mw = 432;
    const mh = Math.min(H - 96, 492);
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);

    ctx.fillStyle = 'rgba(18, 14, 12, 0.68)';
    ctx.fillRect(0, 0, W, H);
    fillRR(ctx, mx - 5, my - 5, mw + 10, mh + 10, 18, '#B83424');
    fillRR(ctx, mx, my, mw, mh, 14, '#5A321C');
    strokeRR(ctx, mx + 3, my + 3, mw - 6, mh - 6, 11, '#E8A832', 2.4);

    // 藏兵阁匾额
    fillRR(ctx, W / 2 - 90, my - 22, 180, 42, 10, '#C9442B');
    strokeRR(ctx, W / 2 - 90, my - 22, 180, 42, 10, '#F7C948', 2.4);
    ctx.font = `900 24px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, '藏兵阁', W / 2, my - 1, '#FFF5CC', '#4A1508', 4);

    // 关闭 X
    fillRR(ctx, mx + mw - 36, my - 14, 34, 34, 9, '#C94132');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 18px ${FONT_SANS}`;
    ctx.fillText('✕', mx + mw - 19, my + 3);
    this._addBtn(mx + mw - 36, my - 14, 34, 34, '关闭藏兵阁', () => {
      this.overlay = null;
    });

    // 4×3 传说神兵展架
    const cardW = 94;
    const cardH = 136;
    const gapX = 10;
    const gapY = 12;
    const x0 = mx + Math.round((mw - (4 * cardW + 3 * gapX)) / 2);
    const y0 = my + 38;

    LEGENDARY_WEAPONS.forEach((w, idx) => {
      const r = Math.floor(idx / 4);
      const c = idx % 4;
      const cx = x0 + c * (cardW + gapX);
      const cy = y0 + r * (cardH + gapY);
      const rec = this.save.weapons[w.id];
      const frags = rec ? rec.frags : 0;
      const need = w.fragNeed || 5;

      fillRR(ctx, cx, cy, cardW, cardH, 10, rec ? '#7B4A2A' : '#462A1B');
      strokeRR(ctx, cx, cy, cardW, cardH, 10, rec ? '#F7C948' : '#805A3E', 1.8);
      drawWeaponArt(ctx, w.id, cx + cardW / 2, cy + 48, 66);

      // 碎片进度条
      const ratio = Math.min(1, frags / need);
      fillRR(ctx, cx + 10, cy + 92, cardW - 20, 12, 5, '#2E1A0E');
      if (ratio > 0) {
        fillRR(ctx, cx + 10, cy + 92, (cardW - 20) * ratio, 12, 5, '#F5B82E');
      }
      ctx.font = `800 10px ${FONT_SANS}`;
      strokeTextBold(ctx, `${frags}/${need}`, cx + cardW / 2, cy + 98, '#FFFFFF', '#3D2008', 2.6);

      ctx.font = `800 12px ${FONT_SANS}`;
      ctx.fillStyle = '#FFE8A6';
      ctx.fillText(w.name, cx + cardW / 2, cy + 120);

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
    const mh = 340;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((this.H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, w.name);

    // 武器大图
    fillRR(ctx, mx + 24, my + 34, 96, 96, 12, rar.bg);
    strokeRR(ctx, mx + 24, my + 34, 96, 96, 12, rar.border, 2.4);
    drawWeaponArt(ctx, w.id, mx + 72, my + 82, 74);

    // 基础属性
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 16px ${FONT_SANS}`;
    ctx.fillStyle = rar.text;
    ctx.fillText(`品质：【${rar.name}】  Lv.${lv}`, mx + 136, my + 54);
    ctx.fillStyle = '#3B2818';
    ctx.fillText(`攻击力：+${atk}`, mx + 136, my + 84);
    ctx.fillStyle = frags >= need ? '#C9382B' : '#5C4D3E';
    ctx.fillText(`碎片：${frags}/${need} ${rec ? `(拥有${rec.count}件)` : '(未获得)'}`, mx + 136, my + 114);

    // 触发效果 + 封神武将专属加成
    fillRR(ctx, mx + 20, my + 146, mw - 40, 108, 10, '#F6F0DC');
    strokeRR(ctx, mx + 20, my + 146, mw - 40, 108, 10, '#B59B72', 1.4);
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.fillStyle = '#2F2418';
    const e1 = w.effectDesc.slice(0, 23);
    const e2 = w.effectDesc.slice(23);
    ctx.fillText(e1, mx + 32, my + 170);
    if (e2) ctx.fillText(e2, mx + 32, my + 190);

    if (w.exclusiveDesc) {
      ctx.font = `800 13px ${FONT_SANS}`;
      ctx.fillStyle = '#B84A09';
      const ex1 = w.exclusiveDesc.slice(0, 23);
      const ex2 = w.exclusiveDesc.slice(23);
      ctx.fillText(ex1, mx + 32, my + 216);
      if (ex2) ctx.fillText(ex2, mx + 32, my + 236);
    }

    // 底部按钮：升阶 / 装备给武将 / 关闭
    const canUpgrade = Boolean(rec && frags >= need);
    drawWoodenButton(ctx, mx + 20, my + 272, 106, 46, '升阶', {
      bgTop: '#76DA8B',
      bgBot: '#349E4E',
      fontSize: 18,
      disabled: !canUpgrade,
    });
    this._addBtn(
      mx + 20,
      my + 272,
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
    drawWoodenButton(ctx, mx + 138, my + 272, 134, 46, '装备武将', {
      bgTop: '#F8D46A',
      bgBot: '#DD9522',
      fontSize: 18,
      disabled: !canEquip,
    });
    this._addBtn(
      mx + 138,
      my + 272,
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

    drawWoodenButton(ctx, mx + 284, my + 272, 92, 46, '关闭', {
      bgTop: '#D4CFC2',
      bgBot: '#A8A295',
      fontSize: 18,
    });
    this._addBtn(mx + 284, my + 272, 92, 46, '关闭详情', () => {
      this.overlay = null;
    });
  }

  // ---------- 弹层 5：一键回收 ----------
  _renderRecycleModal(ctx) {
    const mw = 372;
    const mh = 290;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((this.H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '选择要回收的品级');

    fillRR(ctx, mx + mw - 36, my - 14, 32, 32, 8, '#C94132');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 16px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', mx + mw - 20, my + 2);
    this._addBtn(mx + mw - 36, my - 14, 32, 32, '关闭回收', () => {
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
      fillRR(ctx, bx, by, 88, 86, 12, rar.bg);
      strokeRR(ctx, bx, by, 88, 86, 12, checked ? '#2B9446' : rar.border, checked ? 3 : 1.8);
      ctx.font = `900 18px ${FONT_SANS}`;
      ctx.fillStyle = rar.text;
      ctx.fillText(rar.name, bx + 44, by + 30);
      ctx.font = `800 15px ${FONT_SANS}`;
      ctx.fillStyle = '#3B3228';
      ctx.fillText(`${preview.counts[rid]} 件`, bx + 44, by + 58);
      if (checked) {
        circle(ctx, bx + 76, by + 12, 10, '#2E9B4B');
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 12px ${FONT_SANS}`;
        ctx.fillText('✓', bx + 76, by + 13);
      }
      this._addBtn(bx, by, 88, 86, `勾选:${rar.name}`, () => {
        if (this.recycleRarities.has(rid)) this.recycleRarities.delete(rid);
        else this.recycleRarities.add(rid);
      });
    });

    // 预计收益金币
    drawCoinIcon(ctx, W / 2 - 28, my + 174, 14);
    ctx.font = `900 22px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    strokeTextBold(ctx, String(preview.totalCoins), W / 2 - 8, my + 175, '#FFE066', '#4A280A', 3.5);

    // 一键回收按钮
    drawWoodenButton(ctx, W / 2 - 90, my + 210, 180, 50, '一键回收', {
      bgTop: '#F8D46A',
      bgBot: '#DD9522',
      fontSize: 22,
      disabled: preview.totalItems <= 0,
    });
    this._addBtn(
      W / 2 - 90,
      my + 210,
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
    rows.forEach((entry, idx) => {
      const ry = my + 38 + idx * 48;
      fillRR(ctx, mx + 16, ry, mw - 32, 42, 8, entry.isPlayer ? '#FFF2C6' : '#F6F0DC');
      strokeRR(ctx, mx + 16, ry, mw - 32, 42, 8, entry.isPlayer ? '#D98F1E' : '#C2B398', entry.isPlayer ? 2.2 : 1.2);

      ctx.font = `900 16px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = idx < 3 ? '#C9382B' : '#5E5040';
      ctx.fillText(String(entry.position), mx + 36, ry + 21);

      drawHeroAvatar(ctx, entry.heroId, mx + 72, ry + 21, 15);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2A1F14';
      ctx.font = `800 14px ${FONT_SANS}`;
      ctx.fillText(entry.name + (entry.isPlayer ? ' (你)' : ''), mx + 98, ry + 15);
      ctx.font = `700 11px ${FONT_SANS}`;
      ctx.fillStyle = entry.rank.color;
      ctx.fillText(`${entry.rank.name} · 胜率${entry.winRate}%`, mx + 98, ry + 31);

      ctx.textAlign = 'right';
      ctx.font = `900 15px ${FONT_SANS}`;
      ctx.fillStyle = '#B86A08';
      ctx.fillText(`★${entry.stars}`, mx + mw - 28, ry + 21);
    });

    drawWoodenButton(ctx, W / 2 - 76, my + mh - 56, 152, 42, '关闭', { fontSize: 18 });
    this._addBtn(W / 2 - 76, my + mh - 56, 152, 42, '关闭排行', () => {
      this.overlay = null;
    });
  }

  // ---------- 弹层 7：设置 ----------
  _renderSettingsModal(ctx) {
    const inBattle = this.screen === 'playing';
    const mw = 340;
    const mh = inBattle ? 300 : 210;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((this.H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '设置');

    drawWoodenButton(
      ctx,
      mx + 38,
      my + 46,
      mw - 76,
      48,
      this.save.muted ? '音效：已静音（点击开启）' : '音效：已开启（点击静音）',
      {
        bgTop: this.save.muted ? '#D4CFC2' : '#76DA8B',
        bgBot: this.save.muted ? '#A39C8E' : '#349E4E',
        fontSize: 16,
      }
    );
    this._addBtn(mx + 38, my + 46, mw - 76, 48, '切换音效', () => {
      this.save.muted = !this.save.muted;
      if (this.sfx) this.sfx.muted = this.save.muted;
      this.persist();
    });

    if (inBattle) {
      drawWoodenButton(ctx, mx + 38, my + 110, mw - 76, 48, '认输并结算', {
        bgTop: '#EB7D6B',
        bgBot: '#C43E2B',
        textColor: '#FFFDF5',
        fontSize: 18,
      });
      this._addBtn(mx + 38, my + 110, mw - 76, 48, '认输', () => {
        this.overlay = null;
        this.finishBattle(false);
      });

      drawWoodenButton(ctx, mx + 38, my + 174, mw - 76, 48, '返回首页', {
        bgTop: '#DFC798',
        bgBot: '#B8965E',
        fontSize: 18,
      });
      this._addBtn(mx + 38, my + 174, mw - 76, 48, '返回首页', () => this.goHome());
    }

    drawWoodenButton(ctx, W / 2 - 72, my + mh - 58, 144, 42, '继续', { fontSize: 18 });
    this._addBtn(W / 2 - 72, my + mh - 58, 144, 42, '继续', () => {
      this.overlay = null;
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
    const tw = Math.min(W - 40, Math.max(180, this.toast.text.length * 15 + 34));
    fillRR(ctx, (W - tw) / 2, 128, tw, 36, 18, 'rgba(32, 24, 18, 0.86)');
    strokeRR(ctx, (W - tw) / 2, 128, tw, 36, 18, '#F5C445', 1.6);
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.toast.color;
    ctx.fillText(this.toast.text, W / 2, 146);
    ctx.restore();
  }
}
