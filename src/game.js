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
  drawCleanText,
  drawCornerFiligree,
  drawLacquerCapsule,
  drawLacquerMedallion,
  drawPillBadge,
  drawSlimProgressBar,
  drawSealStamp,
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

  // ---------- 1. 首页（新国风·青墨鎏金） ----------
  _renderHome(ctx) {
    const H = this.H;
    drawHomeLandscape(ctx, H, this.time);

    // 顶栏：磨砂墨漆鎏金头像框 + 金币胶囊 + 体力胶囊（含状态微章）
    drawLacquerCapsule(ctx, 14, 16, 48, 48, {
      radius: 14,
      border: '#E5B44C',
      bgTop: '#243442',
      bgBot: '#111A24',
    });
    drawHeroAvatar(ctx, 'nezha', 38, 40, 19);

    // 金币胶囊
    drawLacquerCapsule(ctx, 72, 21, 118, 34, {
      border: 'rgba(229, 180, 76, 0.62)',
    });
    drawCoinIcon(ctx, 90, 38, 11.5);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 15.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.save.coins), 108, 38.5);

    // 体力胶囊（含翡翠 + 补满钮与下方微章）
    drawLacquerCapsule(ctx, 198, 21, 138, 34, {
      border: 'rgba(94, 227, 159, 0.52)',
    });
    drawStaminaIcon(ctx, 215, 38, 10.5);
    ctx.fillStyle = '#E6FFF0';
    ctx.font = `800 14.5px ${FONT_SANS}`;
    ctx.fillText(`${this.save.stamina}/${MAX_STAMINA}`, 231, 38.5);

    // 内嵌翡翠 + 圆形按钮
    const plusG = ctx.createLinearGradient(320, 26, 320, 50);
    plusG.addColorStop(0, '#5CE59E');
    plusG.addColorStop(1, '#1E8E58');
    circle(ctx, 320, 38, 11.5, plusG);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(320, 38, 11.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 16px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('+', 320, 38.5);
    this._addBtn(300, 18, 40, 40, '补充体力', () => {
      this.save.stamina = MAX_STAMINA;
      this.persist();
      this._playSfx('coin');
      this.showToast('体力已补满至 30/30！');
    });

    // 体力恢复磨砂微章（消除裸露悬浮小字）
    const staminaSub =
      this.save.stamina >= MAX_STAMINA
        ? '灵葫充沛'
        : `${String(14 - (Math.floor(this.time / 60) % 15)).padStart(2, '0')}:${String(
            59 - (Math.floor(this.time) % 60)
          ).padStart(2, '0')} 后+1`;
    drawPillBadge(ctx, 224, 59, 86, 18, staminaSub, {
      bg: 'rgba(16, 26, 34, 0.72)',
      border: 'rgba(94, 227, 159, 0.4)',
      textColor: '#CCF7DF',
      fontSize: 10,
      fontWeight: '700',
    });

    // 左上双墨漆鎏金圆形徽章：设置 + 神通商店
    drawLacquerMedallion(ctx, 38, 96, 20, { border: 'rgba(229, 180, 76, 0.72)' });
    drawGearIcon(ctx, 38, 96, 13.5);
    drawPillBadge(ctx, 18, 118, 40, 17, '设置', {
      bg: 'rgba(16, 26, 34, 0.8)',
      border: 'rgba(229, 180, 76, 0.42)',
      textColor: '#FFF5D6',
      fontSize: 10.5,
    });
    this._addBtn(14, 74, 48, 62, '设置', () => {
      this.overlay = 'settings';
    });

    drawLacquerMedallion(ctx, 38, 162, 20, { border: 'rgba(235, 188, 86, 0.82)' });
    drawDivineArtIcon(ctx, DIVINE_ART_MAP.fengshenzhujian, 38, 162, 15.5);
    drawPillBadge(ctx, 18, 184, 40, 17, '神通', {
      bg: 'rgba(16, 26, 34, 0.8)',
      border: 'rgba(229, 180, 76, 0.5)',
      textColor: '#FFE89E',
      fontSize: 10.5,
    });
    this._addBtn(14, 140, 48, 62, '神通商店', () => this.openShop(false));

    // 顶部鎏金书法书名 + 朱红落款方印 + 八角段位牌匾
    const rank = getRankByStars(this.save.stars);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 33px ${FONT_CALLI}`;
    const titleG = ctx.createLinearGradient(0, 76, 0, 110);
    titleG.addColorStop(0, '#2B2218');
    titleG.addColorStop(0.65, '#18242E');
    titleG.addColorStop(1, '#3A2814');
    strokeTextBold(ctx, '封神小将', W / 2 - 10, 96, titleG, 'rgba(255, 250, 232, 0.92)', 4.2);
    drawSealStamp(ctx, W / 2 + 74, 94, '封', 20);
    ctx.restore();

    drawRankCrest(ctx, W / 2, 146, rank, this.save.stars);

    // 两位封神墨将对峙喊话（左崖哪吒，右岸申公豹）
    const phase = Math.floor(this.time / 3.2) % 2;
    const leftSpeech = phase === 0 ? '你敢上来吗！' : null;
    const rightSpeech = phase === 1 ? '你敢下来吗！' : null;
    drawHomeBanterHero(ctx, 'nezha', '哪', 108, H * 0.42, 1, this.time, leftSpeech);
    drawHomeBanterHero(ctx, 'shengongbao', '申', 368, H * 0.54, -1, this.time, rightSpeech);

    // 中央下方：交叉神兵墨金圆徽 + 鎏金卷轴「开始游戏」主按钮 + 体力消耗微胶囊
    const ctaY = H - 204;
    ctx.save();
    ctx.translate(W / 2, ctaY - 32);
    const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 42);
    halo.addColorStop(0, 'rgba(255, 232, 148, 0.55)');
    halo.addColorStop(1, 'rgba(255, 232, 148, 0)');
    circle(ctx, 0, 0, 42, halo);
    drawLacquerMedallion(ctx, 0, 0, 27, { border: '#F2C65E', bgTop: '#263645', bgBot: '#121B24' });
    ctx.save();
    ctx.rotate(-0.62);
    drawWeaponArt(ctx, 'huojianqiang', 0, 0, 62);
    ctx.restore();
    ctx.save();
    ctx.rotate(0.62);
    drawWeaponArt(ctx, 'dashenbian', 0, 0, 60);
    ctx.restore();
    ctx.restore();

    const btnW = 216;
    const btnH = 58;
    const btnX = Math.round(W / 2 - btnW / 2);
    drawCloudScrollButton(ctx, btnX, ctaY, btnW, btnH, '开始游戏', {
      bgTop: '#F8CE62',
      bgMid: '#DA7E20',
      bgBot: '#9B3416',
      fontSize: 27,
      sheenTime: this.time,
    });
    this._addBtn(btnX - 12, ctaY, btnW + 24, btnH, '开始游戏', () => this.startMatchmaking());

    // 消耗体力磨砂微胶囊
    const costW = 78;
    const costY = ctaY + btnH + 10;
    drawLacquerCapsule(ctx, W / 2 - costW / 2, costY, costW, 24, {
      border: 'rgba(94, 227, 159, 0.45)',
    });
    drawStaminaIcon(ctx, W / 2 - 14, costY + 12, 8.5);
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E6FFF0';
    ctx.fillText(`x${ENTRY_STAMINA_COST}`, W / 2 + 1, costY + 12.5);

    // 底部左右平衡墨漆鎏金入口卡片：「排行榜」+「武器背包」
    const navY = H - 92;
    const dockW = 96;
    const dockH = 72;

    // 左下：排行榜
    const rkX = 22;
    drawLacquerCapsule(ctx, rkX, navY, dockW, dockH, {
      radius: 14,
      border: 'rgba(229, 180, 76, 0.72)',
      bgTop: 'rgba(34, 46, 58, 0.9)',
      bgBot: 'rgba(15, 22, 30, 0.94)',
    });
    drawCornerFiligree(ctx, rkX, navY, dockW, dockH, 7, 'rgba(229, 180, 76, 0.45)', 5);
    const rkBadgeG = ctx.createLinearGradient(0, navY + 8, 0, navY + 42);
    rkBadgeG.addColorStop(0, '#E24A3B');
    rkBadgeG.addColorStop(1, '#8C1E16');
    fillRR(ctx, rkX + 30, navY + 9, 36, 32, 8, rkBadgeG);
    strokeRR(ctx, rkX + 30, navY + 9, 36, 32, 8, '#F7D274', 1.3);
    drawStar(ctx, rkX + 48, navY + 25, 10, 4.6, 5);
    ctx.fillStyle = '#FFF09E';
    ctx.fill();
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, '排行榜', rkX + dockW / 2, navY + 56, '#FFF5D2', 'rgba(8, 12, 18, 0.75)', 1);
    this._addBtn(rkX, navY, dockW, dockH, '排行榜', () => {
      this.overlay = 'leaderboard';
    });

    // 右下：武器背包
    const bagX = W - 22 - dockW;
    drawLacquerCapsule(ctx, bagX, navY, dockW, dockH, {
      radius: 14,
      border: 'rgba(229, 180, 76, 0.72)',
      bgTop: 'rgba(34, 46, 58, 0.9)',
      bgBot: 'rgba(15, 22, 30, 0.94)',
    });
    drawCornerFiligree(ctx, bagX, navY, dockW, dockH, 7, 'rgba(229, 180, 76, 0.45)', 5);
    drawLacquerMedallion(ctx, bagX + dockW / 2, navY + 25, 18, {
      border: 'rgba(242, 198, 94, 0.78)',
      bgTop: '#2E3F50',
      bgBot: '#182430',
    });
    drawWeaponArt(ctx, 'huojianqiang', bagX + dockW / 2, navY + 25, 38);
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    drawCleanText(ctx, '武器背包', bagX + dockW / 2, navY + 56, '#FFF5D2', 'rgba(8, 12, 18, 0.75)', 1);
    this._addBtn(bagX, navY, dockW, dockH, '武器背包', () => this.openWarehouse());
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

  // ---------- 3. 实时战斗画面 ----------
  _renderPlaying(ctx) {
    const H = this.H;
    const b = this.battle;
    if (!b) return;
    drawBattlefieldBg(ctx, H, this.time);

    const metrics = this._getDynamicArenaMetrics();

    // 左上磨砂墨漆倒计时胶囊 + 圆形设置徽章
    const mins = Math.floor(b.timeLeft / 60);
    const secs = Math.floor(b.timeLeft % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    drawLacquerCapsule(ctx, 8, 30, 62, 26, {
      border: 'rgba(229, 180, 76, 0.62)',
    });
    ctx.font = `800 14.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF2B2';
    ctx.fillText(timeStr, 39, 43.5);

    drawLacquerMedallion(ctx, 32, 82, 17.5, { border: 'rgba(229, 180, 76, 0.68)' });
    drawGearIcon(ctx, 32, 82, 12);
    drawPillBadge(ctx, 14, 102, 36, 15, '设置', {
      bg: 'rgba(16, 26, 34, 0.78)',
      border: 'rgba(229, 180, 76, 0.38)',
      textColor: '#FFF5D6',
      fontSize: 9.5,
    });
    this._addBtn(10, 62, 44, 56, '设置', () => {
      this.overlay = 'settings';
    });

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
      ctx.font = `800 ${d.crit ? 13.5 : 11}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      strokeTextBold(
        ctx,
        String(d.val),
        dx,
        dy,
        d.crit ? '#FFE875' : '#FFFFFF',
        d.side === 'player' ? 'rgba(38, 22, 8, 0.88)' : 'rgba(72, 12, 16, 0.88)',
        2.2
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

    // 5 格备战手牌区（温润宣丝格 + 可合体金光脉冲 + 拖回备战翡翠绿高亮）
    for (let i = 0; i < 5; i++) {
      const sx = trayX0 + i * (traySize + trayGap);
      const isSelected = this.selectedSource && this.selectedSource.kind === 'tray' && this.selectedSource.idx === i;
      const isDraggingThis = this.dragState && this.dragState.kind === 'tray' && this.dragState.idx === i;
      const item = p.tray[i];
      const hasPartner = item && item.kind === 'heroPart' && b.hasFusionPartnerOnBoard('player', item);
      const isBenchTarget = draggingFromBoard && hoveredTrayIdx === i;

      fillRR(ctx, sx, trayY, traySize, traySize, 9, isBenchTarget ? '#DCF8E8' : '#FAF6EA');
      const borderCol = isBenchTarget
        ? '#249A64'
        : isSelected
        ? '#F2B830'
        : hasPartner
        ? '#F5C445'
        : 'rgba(130, 146, 156, 0.58)';
      const borderW = isBenchTarget || isSelected || hasPartner ? 2.6 : 1.5;
      strokeRR(ctx, sx + 0.5, trayY + 0.5, traySize - 1, traySize - 1, 9, borderCol, borderW);

      if (item && !isDraggingThis) {
        this._drawTrayItemGraphic(ctx, item, sx, trayY, traySize, false);
      } else if (isBenchTarget) {
        ctx.font = `800 11px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#187548';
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

    // 底部右侧停靠主动神通墨漆鎏金快捷钮（位于召唤按钮右侧，杜绝与阵地重叠）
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
      drawLacquerCapsule(ctx, bx, by, bw, bh, {
        radius: 12,
        border: ready ? '#F2C65E' : 'rgba(130, 146, 158, 0.42)',
        bgTop: ready ? '#283A4A' : '#1E2832',
        bgBot: ready ? '#141E28' : '#12181E',
      });
      drawDivineArtIcon(ctx, art, ax, ay - 6, 14);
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
        ctx.fillText(art.shortName, ax, ay + 17.5);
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
      fillRR(ctx, x, y + 3, size, size, 10, 'rgba(10, 16, 22, 0.34)');
      fillRR(ctx, x, y, size, size, 10, '#FFFDF5');
      strokeRR(ctx, x, y, size, size, 10, '#E5B44C', 2.4);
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
        strokeRR(ctx, x + 3, y + 3, size - 6, size - 6, 6, rar.border, 1.8);
      }
      ctx.font = `900 ${Math.round(size * 0.54)}px ${FONT_CALLI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = C.playerInk;
      ctx.fillText(spec ? spec.char : '兵', cx - 1, cy + 2);
      // 右上角战力品质标
      const pStr = String(power);
      const bw = Math.max(15, pStr.length * 6.5 + 6);
      fillRR(ctx, x + size - bw - 3, y + 3, bw, 13, 4, tier === 1 ? '#3E4C56' : rar.color);
      ctx.font = `800 9.5px ${FONT_SANS}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(pStr, x + size - bw / 2 - 3, y + 9.5);
    } else if (item.kind === 'heroPart') {
      const hero = HERO_MAP[item.heroId];
      fillRR(ctx, x + 3, y + 3, size - 6, size - 6, 6, '#FFF7DF');
      strokeRR(ctx, x + 3, y + 3, size - 6, size - 6, 6, hero ? hero.color : '#D99B2B', 1.9);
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

  // ---------- 4. 装备库与 12 封神武将配装（新国风·青墨鎏金） ----------
  _renderWarehouse(ctx) {
    const H = this.H;
    drawBattlefieldBg(ctx, H, this.time);

    // 顶栏：墨漆鎏金返回按钮 + 金币胶囊 + 书名题字 + 藏兵阁朱金阁牌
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

    drawLacquerCapsule(ctx, 64, 20, 106, 32, {
      border: 'rgba(229, 180, 76, 0.58)',
    });
    drawCoinIcon(ctx, 81, 36, 10.5);
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 14.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(this.save.coins), 98, 36.5);

    ctx.textAlign = 'center';
    ctx.font = `900 27px ${FONT_CALLI}`;
    strokeTextBold(ctx, '装备库', W / 2 + 10, 37, '#1B252E', 'rgba(255, 252, 240, 0.92)', 3.6);

    // 右上「藏兵阁」朱金鎏光阁楼徽牌
    const armX = W - 84;
    fillRR(ctx, armX, 14, 70, 62, 13, 'rgba(10, 14, 20, 0.34)');
    const armG = ctx.createLinearGradient(0, 12, 0, 74);
    armG.addColorStop(0, '#9E2B22');
    armG.addColorStop(0.55, '#6B1A16');
    armG.addColorStop(1, '#3A0E0E');
    fillRR(ctx, armX, 12, 70, 62, 13, armG);
    strokeRR(ctx, armX + 0.5, 12.5, 69, 61, 13, '#F2C65E', 1.8);
    drawCornerFiligree(ctx, armX, 12, 70, 62, 6, 'rgba(255, 232, 160, 0.55)', 4.5);
    drawWeaponArt(ctx, 'sanjianliangrendao', armX + 35, 34, 34);
    ctx.font = `800 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    drawCleanText(ctx, '藏兵阁', armX + 35, 61, '#FFF3C4', 'rgba(16, 6, 4, 0.85)', 1.1);
    this._addBtn(armX, 12, 70, 62, '藏兵阁', () => {
      this.overlay = 'armory';
    });

    // 装备库 4×4 分页网格（宣丝卡片 + 顶部品质色带 + 纤细碎片进度条 + 持有角标）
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

      // 柔和投影
      fillRR(ctx, cx, cy + 2, g.cardW, g.cardH, 10, 'rgba(14, 24, 30, 0.14)');
      const cardG = ctx.createLinearGradient(cx, cy, cx, cy + g.cardH);
      cardG.addColorStop(0, '#FFFDF7');
      cardG.addColorStop(1, rar.bg);
      fillRR(ctx, cx, cy, g.cardW, g.cardH, 10, cardG);

      // 顶部品质饰条
      ctx.save();
      fillRR(ctx, cx + 1, cy + 1, g.cardW - 2, 4, 2, rar.color);
      ctx.restore();

      strokeRR(
        ctx,
        cx + 0.5,
        cy + 0.5,
        g.cardW - 1,
        g.cardH - 1,
        10,
        isPick ? '#F5C445' : rar.border,
        isPick ? 2.6 : 1.4
      );

      // 左侧武器图 + 右侧信息（名称 + 等级/碎片 + 底部纤细进度条）
      const iconS = Math.min(34, g.cardH * 0.54);
      drawWeaponArt(ctx, w.id, cx + 21, cy + g.cardH * 0.48, iconS);

      ctx.font = `800 12.5px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rar.text;
      ctx.fillText(w.name.slice(0, 4), cx + 40, cy + g.cardH * 0.34);

      ctx.font = `800 10.5px ${FONT_SANS}`;
      ctx.fillStyle = canUp ? '#C9382B' : '#4E5860';
      ctx.fillText(`Lv.${w.level}`, cx + 40, cy + g.cardH * 0.62);
      ctx.textAlign = 'right';
      ctx.fillStyle = canUp ? '#C9382B' : '#58626A';
      ctx.fillText(`${w.frags}/${need}`, cx + g.cardW - 7, cy + g.cardH * 0.62);

      // 底部纤细升阶进度条
      drawSlimProgressBar(ctx, cx + 40, cy + g.cardH - 11, g.cardW - 47, 5, w.frags / Math.max(1, need), {
        trackBg: 'rgba(20, 30, 38, 0.16)',
        fillTop: canUp ? '#5CE59E' : '#F5C445',
        fillBot: canUp ? '#1E9A60' : rar.color,
        border: 'rgba(20, 30, 38, 0.12)',
      });

      // 持有数量角标
      if (w.count > 1) {
        fillRR(ctx, cx + g.cardW - 19, cy + 5, 16, 14, 7, '#1B2834');
        strokeRR(ctx, cx + g.cardW - 19, cy + 5, 16, 14, 7, '#E5B44C', 0.9);
        ctx.fillStyle = '#FFF4C4';
        ctx.font = `800 9.5px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText(String(w.count), cx + g.cardW - 11, cy + 12.5);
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

    // 底部：「封神武将」深墨漆鎏金栏 + 宣丝低饱和托盘 + 一键回收按钮
    const lowerBg = ctx.createLinearGradient(0, g.heroBarY, 0, H);
    lowerBg.addColorStop(0, '#DCE5DF');
    lowerBg.addColorStop(1, '#C9D6D0');
    fillRR(ctx, 0, g.heroBarY, W, H - g.heroBarY, 0, lowerBg);

    const barG = ctx.createLinearGradient(0, g.heroBarY, 0, g.heroBarY + 38);
    barG.addColorStop(0, '#223240');
    barG.addColorStop(1, '#131E28');
    fillRR(ctx, 0, g.heroBarY, W, 38, 0, barG);
    ctx.fillStyle = 'rgba(229, 180, 76, 0.72)';
    ctx.fillRect(0, g.heroBarY, W, 1.5);
    ctx.fillRect(0, g.heroBarY + 37, W, 1.2);

    ctx.font = `900 20px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(
      ctx,
      this.equipPickWeaponId ? `点击武将装备【${WEAPON_MAP[this.equipPickWeaponId].name}】` : '封神武将',
      W / 2 - 12,
      g.heroBarY + 19.5,
      '#FFF0B8',
      'rgba(8, 12, 18, 0.8)',
      1.3
    );

    // 回收按钮（鎏金微牌嵌入 38px 栏内）
    drawWoodenButton(ctx, W - 84, g.heroBarY + 5, 72, 28, '', {
      bgTop: '#F8D46A',
      bgBot: '#CE861C',
      border: '#FFF0B8',
      radius: 8,
    });
    drawRecycleIcon(ctx, W - 68, g.heroBarY + 19, 14);
    ctx.font = `800 12.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#361A06';
    ctx.fillText('回收', W - 56, g.heroBarY + 19.5);
    this._addBtn(W - 84, g.heroBarY + 5, 72, 28, '回收', () => {
      this.overlay = 'recycle';
    });

    // 12 位封神武将 4×3 墨漆鎏金配装卡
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

      fillRR(ctx, cx, cy + 2, g.heroCardW, g.heroCardH, 11, 'rgba(10, 16, 22, 0.22)');
      const hcG = ctx.createLinearGradient(cx, cy, cx, cy + g.heroCardH);
      hcG.addColorStop(0, '#243544');
      hcG.addColorStop(1, '#141F29');
      fillRR(ctx, cx, cy, g.heroCardW, g.heroCardH, 11, hcG);
      strokeRR(
        ctx,
        cx + 0.5,
        cy + 0.5,
        g.heroCardW - 1,
        g.heroCardH - 1,
        11,
        this.equipPickWeaponId ? '#FFE066' : isSig ? '#E8B548' : 'rgba(154, 178, 194, 0.35)',
        this.equipPickWeaponId ? 2.4 : isSig ? 1.8 : 1.2
      );

      // 武将头像 + 书法名
      const avR = Math.min(16, Math.max(12, g.heroCardH * 0.19));
      drawHeroAvatar(ctx, hero.id, cx + 22, cy + g.heroCardH * 0.34, avR);

      ctx.font = `900 14.5px ${FONT_CALLI}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      drawCleanText(ctx, hero.name, cx + 42, cy + g.heroCardH * 0.34, '#FFF2C2', 'rgba(8, 12, 18, 0.8)', 1.1);

      // 底部已装备武器品质微牌
      const pillH = Math.min(25, Math.max(20, g.heroCardH * 0.29));
      const pillY = cy + g.heroCardH - pillH - 6;
      fillRR(ctx, cx + 6, pillY, g.heroCardW - 12, pillH, 7, rar.bg);
      strokeRR(ctx, cx + 6, pillY, g.heroCardW - 12, pillH, 7, rar.border, 1.3);
      ctx.font = `800 10.5px ${FONT_SANS}`;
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

  // ---------- 弹层 1：战后结算（胜利/惜败 + 掉落武器 + 双倍领取/领取） ----------
  _renderResultModal(ctx) {
    const rw = this.pendingRewards;
    if (!rw) return;
    const H = this.H;
    const mw = 404;
    const mh = 436;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '');

    // 顶部骑马主将与鎏金胜利/墨黛惜败牌匾
    drawCommander(ctx, rw.won ? 'player' : 'enemy', W / 2, my + 48, 1, this.time * 4, null);
    const banG = ctx.createLinearGradient(0, my + 66, 0, my + 110);
    if (rw.won) {
      banG.addColorStop(0, '#DC4636');
      banG.addColorStop(1, '#8C1F18');
    } else {
      banG.addColorStop(0, '#445566');
      banG.addColorStop(1, '#222E3A');
    }
    fillRR(ctx, W / 2 - 110, my + 66, 220, 44, 13, banG);
    strokeRR(ctx, W / 2 - 110, my + 66, 220, 44, 13, '#F2C65E', 2);
    ctx.font = `900 28px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, rw.won ? '胜 利' : '惜 败', W / 2, my + 88.5, '#FFF8DF', 'rgba(18, 8, 6, 0.72)', 1.5);

    // 星数与段位胶囊
    drawLacquerCapsule(ctx, W / 2 - 78, my + 124, 156, 30, {
      border: 'rgba(229, 180, 76, 0.65)',
    });
    drawStar(ctx, W / 2 - 52, my + 139, 10, 4.5, 5);
    ctx.fillStyle = '#FFE066';
    ctx.fill();
    ctx.font = `900 17px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF4C4';
    ctx.fillText(`x${rw.nextStars} (${rw.starDelta >= 0 ? '+' + rw.starDelta : rw.starDelta})`, W / 2 + 10, my + 139.5);

    ctx.font = `800 14.5px ${FONT_SANS}`;
    ctx.fillStyle = rw.promoted ? '#C9382B' : '#4A555E';
    ctx.fillText(
      rw.promoted ? `【恭喜晋升 · ${rw.nextRank.name}】` : `当前段位：${rw.nextRank.name}`,
      W / 2,
      my + 174
    );

    // 金币奖励胶囊
    drawLacquerCapsule(ctx, W / 2 - 64, my + 194, 128, 32, {
      border: 'rgba(229, 180, 76, 0.58)',
    });
    drawCoinIcon(ctx, W / 2 - 36, my + 210, 12);
    ctx.font = `900 19px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE680';
    ctx.fillText(`+${rw.coins}`, W / 2 - 16, my + 210.5);

    // 战利品武器掉落条
    ctx.textAlign = 'center';
    ctx.font = `800 12.5px ${FONT_SANS}`;
    ctx.fillStyle = '#525E68';
    ctx.fillText('获得武器战利品', W / 2, my + 246);
    const chipW = 70;
    const chipGap = 6;
    const totalChipW = rw.drops.length * chipW + (rw.drops.length - 1) * chipGap;
    const chipX0 = Math.round(W / 2 - totalChipW / 2);
    rw.drops.forEach((wid, idx) => {
      const w = WEAPON_MAP[wid] || WEAPON_MAP.duanren;
      const rar = RARITIES[w.rarity] || RARITIES.common;
      const cx = chipX0 + idx * (chipW + chipGap);
      fillRR(ctx, cx, my + 262, chipW, 34, 8, rar.bg);
      strokeRR(ctx, cx, my + 262, chipW, 34, 8, rar.border, 1.5);
      ctx.font = `800 11px ${FONT_SANS}`;
      ctx.fillStyle = rar.text;
      ctx.fillText(w.name.slice(0, 4), cx + chipW / 2, my + 279);
    });

    // 双倍领取 / 领取金属牌匾按钮
    drawWoodenButton(ctx, mx + 26, my + 338, 166, 54, '双倍领取', {
      bgTop: '#5AE09B',
      bgBot: '#1E8C58',
      border: '#B8F7D6',
      textColor: '#FFFDF5',
      fontSize: 21,
      sheenTime: this.time,
    });
    this._addBtn(mx + 26, my + 338, 166, 54, '双倍领取', () => this.claimBattleRewards(true));

    drawWoodenButton(ctx, mx + mw - 192, my + 338, 166, 54, '领取', {
      bgTop: '#F8D46A',
      bgBot: '#CF841C',
      border: '#FFF0B8',
      fontSize: 22,
    });
    this._addBtn(mx + mw - 192, my + 338, 166, 54, '领取', () => this.claimBattleRewards(false));
  }

  // ---------- 弹层 2：神通法术商店（新国风微胶囊图例 + 精修卡片） ----------
  _renderShopModal(ctx) {
    const H = this.H;
    const mw = 428;
    const mh = Math.min(H - 80, 622);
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

      // 描述避头标点换行展示
      ctx.font = `600 11.5px ${FONT_SANS}`;
      ctx.fillStyle = '#4E5860';
      let cut = 17;
      if (art.desc.length > cut && '，。、！）；,.'.includes(art.desc[cut])) cut += 1;
      const line1 = art.desc.slice(0, cut);
      const line2 = art.desc.slice(cut, cut + 20);
      ctx.fillText(line1, mx + 88, cy + 48);
      if (line2) ctx.fillText(line2, mx + 88, cy + 66);

      // 购买 / 免费领取 / 已购按钮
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
          bgTop: isFree ? '#5CE59E' : '#F8D46A',
          bgBot: isFree ? '#1E8C58' : '#CF841C',
          border: isFree ? '#B8F7D6' : '#FFF0B8',
          textColor: isFree ? '#FFFDF5' : '#361A06',
          fontSize: 15,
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
          drawDivineArtIcon(ctx, DIVINE_ART_MAP[aid], sx + 29, row.y + 24, 17.5);
          ctx.restore();
          if (isEq) {
            circle(ctx, sx + 49, row.y + 9, 7, '#249A64');
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `900 10px ${FONT_SANS}`;
            ctx.fillText('✓', sx + 49, row.y + 9.5);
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

    // 底部提示 + 刷新按钮
    const refY = my + mh - 56;
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = '#52606A';
    ctx.textAlign = 'center';
    ctx.fillText('提示：神通增益本轮有效，点击上方槽位可随时装配/卸下', W / 2, refY - 12);
    drawWoodenButton(
      ctx,
      W / 2 - 86,
      refY,
      172,
      42,
      `刷新 (${this.shopRefreshLeft}/1)`,
      {
        bgTop: '#F8D46A',
        bgBot: '#CF841C',
        border: '#FFF0B8',
        fontSize: 17,
        disabled: this.shopRefreshLeft <= 0,
        sheenTime: this.shopRefreshLeft > 0 ? this.time : 0,
      }
    );
    this._addBtn(
      W / 2 - 86,
      refY,
      172,
      42,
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

    // 4×3 传说神兵展龛（神兵图 -> 名称 -> 独立纤细鎏金条 -> 独立清晰 2/5 碎片数，零碰撞零重叠）
    const cardW = 94;
    const cardH = 140;
    const gapX = 10;
    const gapY = 11;
    const x0 = mx + Math.round((mw - (4 * cardW + 3 * gapX)) / 2);
    const y0 = my + 36;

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
        slotG.addColorStop(0, '#283848');
        slotG.addColorStop(1, '#16212C');
      } else {
        slotG.addColorStop(0, '#18222C');
        slotG.addColorStop(1, '#10171F');
      }
      fillRR(ctx, cx, cy, cardW, cardH, 11, slotG);
      strokeRR(
        ctx,
        cx + 0.5,
        cy + 0.5,
        cardW - 1,
        cardH - 1,
        11,
        rec ? 'rgba(242, 198, 94, 0.85)' : 'rgba(128, 148, 166, 0.34)',
        rec ? 1.7 : 1.1
      );

      // 已拥有神兵背后柔金仙光
      if (rec) {
        const aura = ctx.createRadialGradient(cx + cardW / 2, cy + 40, 4, cx + cardW / 2, cy + 40, 36);
        aura.addColorStop(0, 'rgba(255, 224, 128, 0.44)');
        aura.addColorStop(1, 'rgba(255, 190, 62, 0)');
        circle(ctx, cx + cardW / 2, cy + 40, 36, aura);
      }

      // 1) 神兵精绘图标
      ctx.save();
      if (!rec) ctx.globalAlpha = 0.72;
      drawWeaponArt(ctx, w.id, cx + cardW / 2, cy + 40, 62);
      ctx.restore();

      // 2) 神兵名（独立行，不压图）
      ctx.font = `800 11.5px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rec ? '#FFF1BA' : '#9AA7B4';
      ctx.fillText(w.name, cx + cardW / 2, cy + 84);

      // 3) 独立纤细鎏金进度条（barH=6.5，上方为名，下方为碎片数，绝不碰撞！）
      const barX = cx + 9;
      const barY = cy + 100;
      const barW = cardW - 18;
      drawSlimProgressBar(ctx, barX, barY, barW, 6.5, frags / Math.max(1, need), {
        trackBg: 'rgba(8, 12, 18, 0.88)',
        fillTop: readyUp ? '#6CF2AC' : '#FFF0A0',
        fillBot: readyUp ? '#1E9A60' : '#D98618',
        border: rec ? 'rgba(229, 180, 76, 0.42)' : 'rgba(130, 146, 162, 0.25)',
      });

      // 4) 清晰独立的碎片计数行（位于进度条下方 13px，零重叠）
      ctx.font = `800 10.5px ${FONT_SANS}`;
      ctx.fillStyle = readyUp ? '#6CF2AC' : rec ? '#E8D5A8' : '#7C8A98';
      ctx.fillText(`碎片 ${frags}/${need}`, cx + cardW / 2, cy + 122);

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

  // ---------- 弹层 7：设置 ----------
  _renderSettingsModal(ctx) {
    const inBattle = this.screen === 'playing';
    const mw = 344;
    const mh = inBattle ? 304 : 212;
    const mx = Math.round((W - mw) / 2);
    const my = Math.round((this.H - mh) / 2);
    drawScrollModal(ctx, mx, my, mw, mh, '设置');

    drawWoodenButton(
      ctx,
      mx + 36,
      my + 46,
      mw - 72,
      48,
      this.save.muted ? '音效：已静音（点击开启）' : '音效：已开启（点击静音）',
      {
        bgTop: this.save.muted ? '#7E8C96' : '#5AE09B',
        bgBot: this.save.muted ? '#525E68' : '#1E8C58',
        border: this.save.muted ? '#C0CBD2' : '#B8F7D6',
        textColor: '#FFFDF5',
        fontSize: 16,
      }
    );
    this._addBtn(mx + 36, my + 46, mw - 72, 48, '切换音效', () => {
      this.save.muted = !this.save.muted;
      if (this.sfx) this.sfx.muted = this.save.muted;
      this.persist();
    });

    if (inBattle) {
      drawWoodenButton(ctx, mx + 36, my + 110, mw - 72, 48, '认输并结算', {
        bgTop: '#EB6B5C',
        bgBot: '#A8261E',
        border: '#FFC0B8',
        textColor: '#FFFDF5',
        fontSize: 18,
      });
      this._addBtn(mx + 36, my + 110, mw - 72, 48, '认输', () => {
        this.overlay = null;
        this.finishBattle(false);
      });

      drawWoodenButton(ctx, mx + 36, my + 174, mw - 72, 48, '返回首页', {
        bgTop: '#384C5E',
        bgBot: '#1E2C38',
        border: '#E5B44C',
        textColor: '#FFF5D0',
        fontSize: 18,
      });
      this._addBtn(mx + 36, my + 174, mw - 72, 48, '返回首页', () => this.goHome());
    }

    drawWoodenButton(ctx, W / 2 - 74, my + mh - 58, 148, 42, '继续', {
      bgTop: '#F8D46A',
      bgBot: '#CF841C',
      border: '#FFF0B8',
      fontSize: 18,
    });
    this._addBtn(W / 2 - 74, my + mh - 58, 148, 42, '继续', () => {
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
