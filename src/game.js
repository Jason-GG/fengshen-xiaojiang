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
  drawRecycleIcon,
  drawShovelIcon,
  drawBattlefieldBg,
  drawHomeLandscape,
  drawMatchmakingBg,
  drawRankCrest,
  drawCloudScrollButton,
  drawHeroAvatar,
  drawWeaponArt,
  drawDivineArtIcon,
  drawHomeBanterHero,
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
    // 7×4 阵地自适应高度，确保 640~1100 屏幕均宽敞不遮挡
    const cellW = 50;
    const cellH = Math.min(44, Math.max(28, Math.floor((H - 350) / 10)));
    const gridW = cellW * GRID_COLS;
    const gridH = cellH * GRID_ROWS;
    const gridX0 = Math.round((W - gridW) / 2);

    const enemyGridY0 = 32;
    const summonBtnH = 52;
    const summonBtnY = H - summonBtnH - 12;
    const traySize = Math.min(54, Math.max(46, Math.floor(H * 0.06)));
    const trayGap = 6;
    const trayTotalW = traySize * 5 + trayGap * 4;
    const trayX0 = Math.round((W - trayTotalW) / 2) + 8;
    const trayY = summonBtnY - traySize - 10;

    const playerGridY0 = trayY - gridH - 16;

    const enemyHpY = enemyGridY0 + 2 * cellH + 9;
    const playerHpY = playerGridY0 + 2 * cellH - 26;
    const fieldTop = enemyHpY + 24;
    const fieldBottom = Math.max(fieldTop + 120, playerHpY - 12);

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
      summonBtn: { x: Math.round(W / 2 - 82), y: summonBtnY, w: 164, h: summonBtnH },
    };
  }

  _getDynamicArenaMetrics() {
    const { enemyGrid, playerGrid, cellW, cellH } = this.layout;
    const wallT = 6;
    const hpH = 17;
    if (!this.battle) {
      return {
        enemyHpX: enemyGrid.x0 + 60,
        enemyHpY: this.layout.enemyHpY,
        enemyHpW: 230,
        playerHpX: playerGrid.x0 + 60,
        playerHpY: this.layout.playerHpY,
        playerHpW: 230,
        fieldTop: this.layout.fieldTop,
        fieldBottom: this.layout.fieldBottom,
      };
    }
    const eb = this.battle.getUnlockedBounds('enemy');
    const pb = this.battle.getUnlockedBounds('player');
    const enemyHpW = Math.min(240, Math.max(152, (eb.maxCol - eb.minCol + 1) * cellW + 12));
    const enemyCenterX = enemyGrid.x0 + ((eb.minCol + eb.maxCol + 1) / 2) * cellW;
    const enemyHpX = Math.max(24, Math.min(W - 24 - enemyHpW, Math.round(enemyCenterX - enemyHpW / 2)));
    const enemyHpY = enemyGrid.y0 + (eb.maxRow + 1) * cellH + wallT + 3;

    const playerHpW = Math.min(240, Math.max(152, (pb.maxCol - pb.minCol + 1) * cellW + 12));
    const playerCenterX = playerGrid.x0 + ((pb.minCol + pb.maxCol + 1) / 2) * cellW;
    const playerHpX = Math.max(24, Math.min(W - 24 - playerHpW, Math.round(playerCenterX - playerHpW / 2)));
    const playerHpY = playerGrid.y0 + pb.minRow * cellH - wallT - hpH - 3;

    const fieldTop = enemyHpY + hpH + 14;
    const fieldBottom = Math.max(fieldTop + 110, playerHpY - 12);
    return { enemyHpX, enemyHpY, enemyHpW, playerHpX, playerHpY, playerHpW, fieldTop, fieldBottom, hpH };
  }

  arenaToScreenY(ay) {
    const { fieldTop, fieldBottom } = this._getDynamicArenaMetrics();
    return fieldTop + (ay / ARENA_H) * (fieldBottom - fieldTop);
  }

  screenToArenaY(sy) {
    const { fieldTop, fieldBottom } = this._getDynamicArenaMetrics();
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
    const heroRemainH = Math.max(198, this.H - heroGridY - 16);
    const heroCardH = Math.min(104, Math.max(60, Math.floor((heroRemainH - 2 * heroGapY) / 3)));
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
    this.selectedSource = null;
    this.dragState = null;
    this._playSfx('heroEnter');
  }

  finishBattle(won) {
    if (this.overlay === 'result') return;
    const loot = this.battle ? this.battle.collectedLoot : [];
    this.pendingRewards = computeBattleRewards(won, this.save, Math.random, loot);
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
        } else if (ev.type === 'swap' || ev.type === 'bench') {
          if (ev.side === 'player') this._playSfx('select');
        } else if (ev.type === 'loot') {
          this._playSfx('coin');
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

      // 2. 战斗中（无弹层）：支持手牌槽拖拽 + 棋盘棋子拖拽（移位/互换/合并/撤回手牌）+ 单手点选
      if (this.screen === 'playing' && !this.overlay && this.battle) {
        const trayIdx = this._hitTraySlot(x, y);
        if (trayIdx >= 0) {
          // 若当前已点选了棋盘棋子，轻点任意手牌槽直接执行撤回/互换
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
          // 若已有选中来源，且点击目标并非自身，则执行单手点选放置/移动/交换/合并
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
          // 若按在可移动的棋盘棋子（兵营或未合体武将半字）上，开始拖拽
          if (cell.unlocked && (cell.kind === 'troop' || cell.kind === 'heroPart')) {
            const item =
              cell.kind === 'troop'
                ? { kind: 'troop', troopId: cell.troopId, copies: cell.copies || 1, level: cell.level || 1 }
                : { kind: 'heroPart', heroId: cell.heroId, half: cell.half, char: cell.char };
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
          this._clearSelection();
        } else if (!d.moved) {
          if (this.selectedSource && this.selectedSource.kind === 'tray' && this.selectedSource.idx === d.idx) {
            this._clearSelection();
          } else {
            this.selectedSource = { kind: 'tray', idx: d.idx };
            this.selectedTrayIdx = d.idx;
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

    // 顶栏：头像、金币、体力（含恢复提示）
    fillRR(ctx, 14, 16, 50, 50, 12, '#F7F1DF');
    strokeRR(ctx, 14, 16, 50, 50, 12, '#5C3B1E', 2.4);
    drawHeroAvatar(ctx, 'nezha', 39, 41, 20);

    // 金币栏
    fillRR(ctx, 76, 22, 114, 30, 15, 'rgba(38, 28, 20, 0.74)');
    strokeRR(ctx, 76, 22, 114, 30, 15, 'rgba(235, 196, 110, 0.5)', 1.2);
    drawCoinIcon(ctx, 92, 37, 12);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 16px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.save.coins), 110, 37);

    // 体力栏（含 + 补满按钮与恢复提示）
    fillRR(ctx, 202, 22, 130, 30, 15, 'rgba(38, 28, 20, 0.74)');
    strokeRR(ctx, 202, 22, 130, 30, 15, 'rgba(130, 220, 150, 0.45)', 1.2);
    drawStaminaIcon(ctx, 218, 37, 11);
    ctx.fillStyle = '#E6FFEC';
    ctx.font = `800 15px ${FONT_SANS}`;
    ctx.fillText(`${this.save.stamina}/${MAX_STAMINA}`, 234, 37);
    circle(ctx, 319, 37, 11.5, '#46A652');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 17px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('+', 319, 37.5);
    this._addBtn(300, 18, 38, 38, '补充体力', () => {
      this.save.stamina = MAX_STAMINA;
      this.persist();
      this._playSfx('coin');
      this.showToast('体力已补满至 30/30！');
    });

    // 体力恢复小字提示
    ctx.font = `700 10.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3B342B';
    const staminaSub =
      this.save.stamina >= MAX_STAMINA
        ? '灵葫充沛'
        : `${String(14 - (Math.floor(this.time / 60) % 15)).padStart(2, '0')}:${String(
            59 - (Math.floor(this.time) % 60)
          ).padStart(2, '0')} 后+1`;
    ctx.fillText(staminaSub, 267, 63);

    // 左上双快捷图标：设置 + 神通商店
    drawGearIcon(ctx, 39, 96, 17);
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    strokeTextBold(ctx, '设置', 39, 122, '#FFF8DF', '#2E2318', 2.8);
    this._addBtn(16, 74, 46, 56, '设置', () => {
      this.overlay = 'settings';
    });

    drawDivineArtIcon(ctx, DIVINE_ART_MAP.fengshenzhujian, 39, 158, 19);
    ctx.font = `800 11px ${FONT_SANS}`;
    strokeTextBold(ctx, '神通', 39, 186, '#FFF5C2', '#3B200B', 2.8);
    this._addBtn(16, 136, 46, 58, '神通商店', () => this.openShop(false));

    // 顶部水墨书名印 + 祥云段位徽章
    const rank = getRankByStars(this.save.stars);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 30px ${FONT_CALLI}`;
    strokeTextBold(ctx, '封神小将', W / 2, 92, '#2B2016', '#F8F2DE', 5);
    drawRankCrest(ctx, W / 2, 146, rank, this.save.stars);

    // 两位封神墨将对峙喊话（左崖哪吒，右岸申公豹）
    const phase = Math.floor(this.time / 3.2) % 2;
    const leftSpeech = phase === 0 ? '你敢上来吗！' : null;
    const rightSpeech = phase === 1 ? '你敢下来吗！' : null;
    drawHomeBanterHero(ctx, 'nezha', '哪', 108, H * 0.42, 1, this.time, leftSpeech);
    drawHomeBanterHero(ctx, 'shengongbao', '申', 368, H * 0.54, -1, this.time, rightSpeech);

    // 中央下方：交叉神兵 + 祥云卷轴「开始游戏」主按钮
    const ctaY = H - 208;
    ctx.save();
    ctx.translate(W / 2, ctaY - 30);
    ctx.save();
    ctx.rotate(-0.62);
    drawWeaponArt(ctx, 'huojianqiang', 0, 0, 68);
    ctx.restore();
    ctx.save();
    ctx.rotate(0.62);
    drawWeaponArt(ctx, 'dashenbian', 0, 0, 66);
    ctx.restore();
    ctx.restore();

    const btnW = 216;
    const btnH = 60;
    const btnX = Math.round(W / 2 - btnW / 2);
    drawCloudScrollButton(ctx, btnX, ctaY, btnW, btnH, '开始游戏', {
      bgTop: '#FAD975',
      bgBot: '#D88D1D',
      fontSize: 28,
    });
    this._addBtn(btnX - 12, ctaY, btnW + 24, btnH, '开始游戏', () => this.startMatchmaking());

    // 消耗体力标注
    drawStaminaIcon(ctx, W / 2 - 14, ctaY + btnH + 22, 10);
    ctx.font = `800 15px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    strokeTextBold(ctx, `x${ENTRY_STAMINA_COST}`, W / 2 + 2, ctaY + btnH + 22, '#FFF8DF', '#2B1D0E', 3);

    // 底部左右精致徽章入口：左下「排行榜」锦旗 + 右下「武器背包」神兵囊
    const navY = H - 92;
    // 左下：排行榜
    const rkX = 24;
    fillRR(ctx, rkX, navY, 92, 70, 14, 'rgba(66, 26, 20, 0.78)');
    strokeRR(ctx, rkX, navY, 92, 70, 14, '#F0C86B', 2.2);
    fillRR(ctx, rkX + 30, navY + 8, 32, 30, 6, '#C93A2B');
    strokeRR(ctx, rkX + 30, navY + 8, 32, 30, 6, '#FFE08A', 1.4);
    drawStar(ctx, rkX + 46, navY + 23, 10, 4.5, 5);
    ctx.fillStyle = '#FFE066';
    ctx.fill();
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, '排行榜', rkX + 46, navY + 54, '#FFF6D6', '#3A180B', 2.6);
    this._addBtn(rkX, navY, 92, 70, '排行榜', () => {
      this.overlay = 'leaderboard';
    });

    // 右下：武器背包
    const bagX = W - 116;
    fillRR(ctx, bagX, navY, 92, 70, 14, 'rgba(58, 36, 18, 0.78)');
    strokeRR(ctx, bagX, navY, 92, 70, 14, '#F0C86B', 2.2);
    drawWeaponArt(ctx, 'huojianqiang', bagX + 46, navY + 23, 42);
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    strokeTextBold(ctx, '武器背包', bagX + 46, navY + 54, '#FFF6D6', '#3A180B', 2.6);
    this._addBtn(bagX, navY, 92, 70, '武器背包', () => this.openWarehouse());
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

    const metrics = this._getDynamicArenaMetrics();

    // 左上倒计时 + 设置按钮
    const mins = Math.floor(b.timeLeft / 60);
    const secs = Math.floor(b.timeLeft % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    ctx.font = `900 19px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, timeStr, 10, 44, '#FFF28A', '#4D2B0D', 3.6);

    drawGearIcon(ctx, 32, 82, 15);
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    strokeTextBold(ctx, '设置', 32, 108, '#FFF8DF', '#2E2318', 2.8);
    this._addBtn(10, 62, 44, 54, '设置', () => {
      this.overlay = 'settings';
    });

    // 敌方 7×4 城墙基地 + 紧贴前排城墙血条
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

    // 玩家 7×4 城墙基地 + 紧贴前排城墙血条（含托盘/棋盘拖拽与单手点选预览）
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

    // 战场单位（按 y 排序营造纵深）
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

    // 战场实时掉落武器标签
    for (const ld of b.lootDrops) {
      drawLootTag(ctx, ld, ld.x, this.arenaToScreenY(ld.y));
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

    // 左侧竖排毛笔字卷标：当前活跃封神神兵（置于左留白处不遮挡 7×4 城墙）
    const callout = b.sides.player.lastWeaponCallout || '火尖枪';
    ctx.save();
    const chars = [...callout];
    const startY = Math.round((metrics.fieldTop + metrics.fieldBottom) / 2 - (chars.length * 18) / 2);
    const tagH = chars.length * 18 + 14;
    fillRR(ctx, 6, startY - 12, 26, tagH, 8, 'rgba(246, 242, 224, 0.72)');
    strokeRR(ctx, 6, startY - 12, 26, tagH, 8, 'rgba(110, 88, 60, 0.45)', 1.2);
    ctx.font = `800 14px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2A2018';
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 19, startY + idx * 18 + 2);
    });
    ctx.restore();

    // 底部：灵力桃 + 5 槽备战手牌 + 底部停靠主动神通 + 召唤按钮
    this._renderBattleControls(ctx, b);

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

    // 左侧灵力仙桃
    const peachX = 44;
    const peachY = trayY + traySize / 2;
    drawPeachIcon(ctx, peachX, peachY, 21);
    ctx.font = `900 18px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, String(Math.floor(p.spirit)), peachX + 10, peachY + 14, '#FFF28A', '#4A1F0A', 3.5);

    const draggingFromBoard = this.dragState && this.dragState.kind === 'board';
    const hoveredTrayIdx = draggingFromBoard ? this._hitTraySlot(this.dragState.x, this.dragState.y) : -1;

    // 5 格备战手牌区（支持可合体金边脉冲 + 棋盘拖回备战高亮）
    for (let i = 0; i < 5; i++) {
      const sx = trayX0 + i * (traySize + trayGap);
      const isSelected = this.selectedSource && this.selectedSource.kind === 'tray' && this.selectedSource.idx === i;
      const isDraggingThis = this.dragState && this.dragState.kind === 'tray' && this.dragState.idx === i;
      const item = p.tray[i];
      const hasPartner = item && item.kind === 'heroPart' && b.hasFusionPartnerOnBoard('player', item);
      const isBenchTarget = draggingFromBoard && hoveredTrayIdx === i;

      fillRR(ctx, sx, trayY, traySize, traySize, 8, isBenchTarget ? '#E6F7EE' : '#FAF8EE');
      const borderCol = isBenchTarget
        ? '#2E9B4B'
        : isSelected
        ? '#E89B1E'
        : hasPartner
        ? '#F2B418'
        : '#4A433B';
      const borderW = isBenchTarget || isSelected || hasPartner ? 3 : 2;
      strokeRR(ctx, sx, trayY, traySize, traySize, 8, borderCol, borderW);

      if (item && !isDraggingThis) {
        this._drawTrayItemGraphic(ctx, item, sx, trayY, traySize, false);
      } else if (isBenchTarget) {
        ctx.font = `800 11px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#247A3C';
        ctx.fillText('撤回', sx + traySize / 2, trayY + traySize / 2);
      }
    }

    // 底部中央：「召唤」按钮（灵力不足时费用红字醒目提示）
    const cost = b.getSummonCost('player');
    const canAfford = p.spirit >= cost;
    drawWoodenButton(ctx, summonBtn.x, summonBtn.y, summonBtn.w, summonBtn.h, '', {
      bgTop: canAfford ? '#F8CF62' : '#C8C1B2',
      bgBot: canAfford ? '#D98E1E' : '#9B9384',
      disabled: !canAfford,
    });
    ctx.font = `900 21px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = canAfford ? '#3A1E0A' : '#4E4A42';
    ctx.fillText('召唤', summonBtn.x + summonBtn.w / 2, summonBtn.y + 19);
    drawPeachIcon(ctx, summonBtn.x + summonBtn.w / 2 - 14, summonBtn.y + 39, 9.5);
    ctx.font = `900 15px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = canAfford ? '#2B1608' : '#C41E1A';
    ctx.fillText(String(cost), summonBtn.x + summonBtn.w / 2 + 2, summonBtn.y + 40);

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

    // 底部右侧停靠主动神通快捷按钮（位于召唤按钮右侧，彻底杜绝与 7×4 扩张阵地重叠！）
    const activeSlots = p.activeArts.slice(0, 2);
    activeSlots.forEach((slot, idx) => {
      const art = DIVINE_ART_MAP[slot.artId];
      if (!art) return;
      const bw = 54;
      const bh = 52;
      const bx = summonBtn.x + summonBtn.w + 14 + idx * (bw + 8);
      const by = summonBtn.y;
      const ax = bx + bw / 2;
      const ay = by + bh / 2;
      const ready = slot.cooldown <= 0;
      fillRR(ctx, bx, by, bw, bh, 11, ready ? '#F8DC78' : '#7D766B');
      strokeRR(ctx, bx, by, bw, bh, 11, ready ? '#8A480B' : '#3E3934', 2);
      drawDivineArtIcon(ctx, art, ax, ay - 6, 14);
      if (!ready) {
        fillRR(ctx, bx + 2, by + 2, bw - 4, bh - 4, 9, 'rgba(20, 18, 16, 0.58)');
        ctx.font = `900 15px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(String(Math.ceil(slot.cooldown)), ax, ay);
      } else {
        ctx.font = `800 10px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        strokeTextBold(ctx, art.shortName, ax, ay + 17, '#FFF9DC', '#3B1E08', 2.4);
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
      ctx.globalAlpha = 0.94;
      fillRR(ctx, x, y, size, size, 10, '#FFFDF2');
      strokeRR(ctx, x, y, size, size, 10, '#D98F1E', 2.6);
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
      if (tier >= 2) {
        fillRR(ctx, x + 3, y + 3, size - 6, size - 6, 6, rar.bg);
        strokeRR(ctx, x + 3, y + 3, size - 6, size - 6, 6, rar.border, 2);
      }
      ctx.font = `900 ${Math.round(size * 0.54)}px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = C.playerInk;
      ctx.fillText(spec ? spec.char : '兵', cx - 1, cy + 2);
      // 右上角战力品质标
      const pStr = String(power);
      const bw = Math.max(15, pStr.length * 6.5 + 6);
      fillRR(ctx, x + size - bw - 3, y + 3, bw, 13, 4, tier === 1 ? '#4E545A' : rar.color);
      ctx.font = `800 9.5px ${FONT_SANS}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(pStr, x + size - bw / 2 - 3, y + 9.5);
    } else if (item.kind === 'heroPart') {
      const hero = HERO_MAP[item.heroId];
      fillRR(ctx, x + 3, y + 3, size - 6, size - 6, 6, '#FFF5D6');
      strokeRR(ctx, x + 3, y + 3, size - 6, size - 6, 6, hero ? hero.color : '#C98A2B', 2);
      ctx.font = `900 ${Math.round(size * 0.5)}px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = hero ? hero.color : C.ink;
      ctx.fillText(item.char, cx, cy + 1);
      ctx.font = `700 8.5px ${FONT_SANS}`;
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

    // 右上「藏兵阁」鎏金阁楼徽标
    fillRR(ctx, W - 82, 12, 68, 62, 12, '#8F2D1E');
    strokeRR(ctx, W - 82, 12, 68, 62, 12, '#F7C948', 2.4);
    fillRR(ctx, W - 78, 15, 60, 8, 3, '#C9422B');
    drawWeaponArt(ctx, 'sanjianliangrendao', W - 48, 37, 36);
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    strokeTextBold(ctx, '藏兵阁', W - 48, 62, '#FFF5C2', '#3A1508', 2.8);
    this._addBtn(W - 82, 12, 68, 62, '藏兵阁', () => {
      this.overlay = 'armory';
    });

    // 装备库 4×4 分页网格（带武器彩绘缩略图 + 高对比标题 + 升阶进度）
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

      const cardG = ctx.createLinearGradient(cx, cy, cx, cy + g.cardH);
      cardG.addColorStop(0, '#FFFDF5');
      cardG.addColorStop(1, rar.bg);
      fillRR(ctx, cx, cy, g.cardW, g.cardH, 9, cardG);
      strokeRR(ctx, cx, cy, g.cardW, g.cardH, 9, isPick ? '#FFD84D' : rar.border, isPick ? 3 : 2);

      // 左侧武器小图 + 右侧信息
      const iconS = Math.min(34, g.cardH * 0.56);
      drawWeaponArt(ctx, w.id, cx + 22, cy + g.cardH * 0.44, iconS);

      ctx.font = `800 13px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rar.text;
      ctx.fillText(w.name.slice(0, 4), cx + 40, cy + g.cardH * 0.34);

      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.fillStyle = canUp ? '#C9362B' : '#4E463D';
      ctx.fillText(`Lv${w.level} ${w.frags}/${need}`, cx + 40, cy + g.cardH * 0.68);

      // 持有数量角标
      if (w.count > 1) {
        circle(ctx, cx + g.cardW - 8, cy + 8, 9, '#4D453D');
        ctx.fillStyle = '#FFF5CC';
        ctx.font = `800 10px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(String(w.count), cx + g.cardW - 8, cy + 8.5);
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

    // 回收按钮（带金铜回收图标，严密嵌入 38px 栏内）
    fillRR(ctx, W - 84, g.heroBarY + 4, 72, 30, 8, '#EAA935');
    strokeRR(ctx, W - 84, g.heroBarY + 4, 72, 30, 8, '#5C3310', 1.8);
    drawRecycleIcon(ctx, W - 68, g.heroBarY + 19, 15);
    ctx.font = `900 13px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#3B1E08';
    ctx.fillText('回收', W - 56, g.heroBarY + 19.5);
    this._addBtn(W - 84, g.heroBarY + 4, 72, 30, '回收', () => {
      this.overlay = 'recycle';
    });

    // 12 位封神武将 4×3 配装卡（含武将头像 + 书法名 + 彩底神兵铭牌，铺满底部无留白）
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

      const hcG = ctx.createLinearGradient(cx, cy, cx, cy + g.heroCardH);
      hcG.addColorStop(0, '#786D61');
      hcG.addColorStop(1, '#584E45');
      fillRR(ctx, cx, cy, g.heroCardW, g.heroCardH, 10, hcG);
      strokeRR(
        ctx,
        cx,
        cy,
        g.heroCardW,
        g.heroCardH,
        10,
        this.equipPickWeaponId ? '#F7C948' : isSig ? '#E8A832' : '#3E362F',
        this.equipPickWeaponId ? 2.5 : 1.9
      );

      // 武将头像 + 名字并排居中
      const avR = Math.min(16, Math.max(12, g.heroCardH * 0.19));
      drawHeroAvatar(ctx, hero.id, cx + 22, cy + g.heroCardH * 0.34, avR);

      ctx.font = `900 15px ${FONT_CALLI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      strokeTextBold(ctx, hero.name, cx + 42, cy + g.heroCardH * 0.34, '#FFE8A0', '#2E1C0E', 2.6);

      // 底部已装备武器小牌
      const pillH = Math.min(26, Math.max(21, g.heroCardH * 0.3));
      const pillY = cy + g.heroCardH - pillH - 7;
      fillRR(ctx, cx + 6, pillY, g.heroCardW - 12, pillH, 6, rar.bg);
      strokeRR(ctx, cx + 6, pillY, g.heroCardW - 12, pillH, 6, rar.border, 1.5);
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = rar.text;
      ctx.fillText((isSig ? '★' : '') + eqW.name.slice(0, 5), cx + g.heroCardW / 2, pillY + pillH / 2 + 0.5);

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

    // 金币余额胶囊 + 品质阶梯图例
    fillRR(ctx, mx + 14, my + 24, 108, 26, 13, 'rgba(54, 34, 18, 0.84)');
    drawCoinIcon(ctx, mx + 28, my + 37, 10);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 14px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(this.save.coins), mx + 44, my + 37.5);

    const legendItems = [
      { label: '传说', col: RARITIES.legendary.color },
      { label: '>', col: '#6E5A44' },
      { label: '史诗', col: RARITIES.epic.color },
      { label: '>', col: '#6E5A44' },
      { label: '卓越', col: RARITIES.excellent.color },
      { label: '>', col: '#6E5A44' },
      { label: '稀有', col: RARITIES.rare.color },
    ];
    ctx.font = `800 11.5px ${FONT_SANS}`;
    let lx = mx + mw - 186;
    for (const lg of legendItems) {
      ctx.fillStyle = lg.col;
      ctx.fillText(lg.label, lx, my + 37.5);
      lx += lg.label === '>' ? 14 : 30;
    }

    // 3 张可购神通卡
    const cardY0 = my + 58;
    const cardH = 86;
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
        drawWoodenButton(ctx, bx, by, 76, 42, isFree ? '▶ 免费' : '', {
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
        } else {
          ctx.font = `700 11px ${FONT_SANS}`;
          ctx.fillStyle = 'rgba(92, 74, 52, 0.55)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('待解锁', sx + 29, row.y + 24);
        }
      }
    }

    // 底部提示 + 刷新按钮
    const refY = my + mh - 56;
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = '#6E5A44';
    ctx.textAlign = 'center';
    ctx.fillText('提示：神通增益本轮有效，点击上方槽位可随时装配/卸下', W / 2, refY - 12);
    drawWoodenButton(
      ctx,
      W / 2 - 86,
      refY,
      172,
      42,
      `▶ 刷新 (${this.shopRefreshLeft}/1)`,
      {
        bgTop: '#F8D46A',
        bgBot: '#DD9522',
        fontSize: 17,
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

    // 4×3 传说神兵展架（修复进度条与白字重叠，增强木雕金边质感与传说光晕）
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

      const slotG = ctx.createLinearGradient(cx, cy, cx, cy + cardH);
      if (rec) {
        slotG.addColorStop(0, '#8C542F');
        slotG.addColorStop(1, '#58301B');
      } else {
        slotG.addColorStop(0, '#4E301F');
        slotG.addColorStop(1, '#341E13');
      }
      fillRR(ctx, cx, cy, cardW, cardH, 10, slotG);
      strokeRR(ctx, cx, cy, cardW, cardH, 10, rec ? '#F7C948' : '#7D583E', rec ? 2 : 1.6);

      // 已拥有神兵背后柔金光晕
      if (rec) {
        const aura = ctx.createRadialGradient(cx + cardW / 2, cy + 44, 4, cx + cardW / 2, cy + 44, 38);
        aura.addColorStop(0, 'rgba(255, 224, 118, 0.45)');
        aura.addColorStop(1, 'rgba(255, 190, 62, 0)');
        circle(ctx, cx + cardW / 2, cy + 44, 38, aura);
      }

      drawWeaponArt(ctx, w.id, cx + cardW / 2, cy + 44, 68);

      // 碎片进度条（高对比深轨 + 琥珀填充 + 粗黑描边白字，任何进度均清晰不重叠）
      const ratio = Math.min(1, frags / need);
      const barX = cx + 8;
      const barY = cy + 88;
      const barW = cardW - 16;
      const barH = 16;
      fillRR(ctx, barX, barY, barW, barH, 8, '#231309');
      if (ratio > 0) {
        fillRR(ctx, barX + 1.5, barY + 1.5, Math.max(8, (barW - 3) * ratio), barH - 3, 6.5, '#D48618');
      }
      strokeRR(ctx, barX, barY, barW, barH, 8, '#9C6B3A', 1.1);
      ctx.font = `900 11px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      strokeTextBold(ctx, `${frags}/${need}`, cx + cardW / 2, barY + barH / 2 + 0.5, '#FFFFFF', '#241004', 3.4);

      ctx.font = `800 12px ${FONT_SANS}`;
      ctx.fillStyle = rec ? '#FFE8A6' : '#CBB69A';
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
