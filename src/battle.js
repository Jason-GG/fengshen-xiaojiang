// 封神小将 3.0 · 封神无双 核心战斗引擎（纯逻辑，零 DOM/Canvas 依赖，支持无头仿真与单测）
// 特性：5×3 全开放战术阵地 · 完整武将直招升星 · 阵营羁绊与邻格共鸣 · 封神天命三选一肉鸽
//      · 中央封神灵坛争夺 · 武将主动奥义大招 · 拖拽瞄准神通 · Boss 预警技能 · 55秒天劫狂暴
import {
  GRID_COLS,
  GRID_ROWS,
  BASE_MAX_HP,
  MATCH_DURATION,
  OVERDRIVE_TIME,
  MAX_SPIRIT,
  BASE_SPIRIT_REGEN,
  SUMMON_COSTS,
  TROOPS,
  TROOP_MAP,
  HEROES,
  HERO_MAP,
  WEAPON_MAP,
  DIVINE_ART_MAP,
  getTroopTierByCopies,
} from './config.js';
import { getWeaponAtk, rollWeaponDrop } from './meta.js';
import {
  computeActiveBonds,
  computeFormationLinks,
  rollBlessingChoices,
  BLESSING_MAP,
  HERO_FACTION,
} from './roguelike.js';
import { getChapterByIndex } from './campaigns.js';

export const ARENA_W = 480;
export const ARENA_H = 420;
const MAX_UNITS_PER_SIDE = 30;
const MAX_LIVE_LOOT_DROPS = 5;
const KILL_BLESSING_MILESTONES = [6, 18, 34];

function makeCell(r, c, isCampfire = false) {
  return {
    r,
    c,
    unlocked: true,
    isCampfire,
    kind: isCampfire ? 'campfire' : 'empty', // empty | campfire | troop | hero
    troopId: null,
    heroId: null,
    copies: 1,
    level: 1, // ★1..★5
    spawnTimer: 0,
    spawnInterval: 5.5,
    flash: 0,
  };
}

function clearCellContent(cell) {
  cell.kind = cell.isCampfire ? 'campfire' : 'empty';
  cell.troopId = null;
  cell.heroId = null;
  cell.copies = 1;
  cell.level = 1;
  cell.spawnTimer = 0;
  cell.spawnInterval = 5.5;
}

function cellToTrayItem(cell) {
  if (!cell || cell.kind === 'empty' || cell.kind === 'campfire') return null;
  if (cell.kind === 'troop') {
    return { kind: 'troop', troopId: cell.troopId, copies: cell.copies || 1, level: cell.level || 1 };
  }
  if (cell.kind === 'hero') {
    return { kind: 'hero', heroId: cell.heroId, copies: cell.copies || 1, level: cell.level || 1 };
  }
  return null;
}

function createInitialGrid(side) {
  const grid = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    const row = [];
    for (let c = 0; c < GRID_COLS; c++) {
      // 5×3 阵地：玩家侧后排正中 (2,2) 为封神主营火坛；敌方侧顶排正中 (0,2) 为敌营/Boss 王座
      const isCampfire = c === 2 && (side === 'player' ? r === 2 : r === 0);
      row.push(makeCell(r, c, isCampfire));
    }
    grid.push(row);
  }
  return grid;
}

function buildHeroWeapons(save, isEnemy, rng) {
  const map = {};
  if (!isEnemy && save) {
    for (const h of HEROES) {
      const wid = (save.heroLoadout && save.heroLoadout[h.id]) || h.signatureWeapon || 'duanren';
      const rec = save.weapons && save.weapons[wid];
      map[h.id] = { weaponId: wid, level: rec ? rec.level : 1 };
    }
  } else {
    const pool = ['jinggangqiang', 'zhanmadao', 'liuyegong', 'lihuaqiang', 'chuanyungong', 'moyejian', 'fantianyin'];
    for (const h of HEROES) {
      const useSig = rng() < 0.35;
      const wid = useSig ? h.signatureWeapon : pool[Math.floor(rng() * pool.length)];
      map[h.id] = { weaponId: wid, level: 1 };
    }
  }
  return map;
}

function createSideState(side, opts, rng) {
  const passives = [...(opts.passiveArts || [])];
  const hasHpBuff = passives.includes('jianbiqingye');
  const hasStartSpirit = passives.includes('huichunlingjiu');
  const hasSpiritRegen = passives.includes('julingzhen');
  const hasSpeedBuff = passives.includes('jifengkuaibu');
  const hasHeroBlessing = passives.includes('fengshenjiahu');

  const baseHp = opts.customMaxHp || BASE_MAX_HP;
  const maxHp = baseHp + (hasHpBuff ? 500 : 0);
  const startSpirit = (opts.startSpirit ?? 8) + (hasStartSpirit ? 8 : 0);
  const spiritRegen = BASE_SPIRIT_REGEN * (hasSpiritRegen ? 1.25 : 1);

  const activeArts = (opts.activeArts || [])
    .filter((id) => DIVINE_ART_MAP[id] && DIVINE_ART_MAP[id].type === 'active')
    .slice(0, 3)
    .map((id) => ({
      artId: id,
      cooldown: Math.min(5, DIVINE_ART_MAP[id].cooldown * 0.16),
      maxCooldown: Math.max(14, Math.round(DIVINE_ART_MAP[id].cooldown * 0.62)),
    }));

  // 开局手牌：即刻可触发 哪吒 + 盾护弓 + 锋矢合击，零等待开爽！
  const starterHeroId = opts.starterHeroId || (side === 'player' ? 'nezha' : 'wenzhong');
  const tray = [
    { kind: 'hero', heroId: starterHeroId, copies: 1, level: 1 },
    { kind: 'troop', troopId: 'shield', copies: 1, level: 1 },
    { kind: 'troop', troopId: 'archer', copies: 1, level: 1 },
    { kind: 'troop', troopId: 'blade', copies: 1, level: 1 },
    { kind: 'troop', troopId: 'spear', copies: 1, level: 1 },
  ];

  return {
    side,
    name: opts.name || (side === 'player' ? '西岐大军' : '朝歌守军'),
    hp: maxHp,
    maxHp,
    spirit: Math.min(MAX_SPIRIT, startSpirit),
    maxSpirit: MAX_SPIRIT,
    spiritRegen,
    summonCount: 0,
    grid: createInitialGrid(side),
    tray,
    heroWeapons: buildHeroWeapons(opts.save, side === 'enemy', rng),
    activeArts,
    passiveArts: passives,
    blessings: [], // 已选的封神天命 ID 列表
    activeBonds: [],
    formationLinks: [],
    cellBuffs: new Map(),
    heroUlts: {}, // heroId -> { heroId, rage, ready, level }
    speedMult: hasSpeedBuff ? 1.2 : 1,
    heroAtkMult: hasHeroBlessing ? 1.2 : 1,
    spawnSpeedMult: hasHeroBlessing ? 1.14 : 1,
    lastWeaponCallout: null,
    aiTimer: 0.45,
    skyBoltTimer: 0,
    meteorTimer: 0,
    jinguoHealTimer: 0,
    killFrenzyTimer: 0,
    bossPhaseShieldUsed: false,
    bossShieldHp: 0,
    bossSkillTimer: 6.2,
    ultGlobalCd: 0,
    stats: {
      merges: 0,
      swaps: 0,
      benches: 0,
      starsUp: 0,
      troopsSpawned: 0,
      heroesSpawned: 0,
      weaponProcs: 0,
      exclusiveProcs: 0,
      ultimatesCast: 0,
      spellsCast: 0,
      blessingsPicked: 0,
      damageToBase: 0,
    },
  };
}

export class BattleEngine {
  constructor(options = {}) {
    this.rng = options.rng || Math.random;
    this.mode = options.mode === 'arena' ? 'arena' : 'campaign';
    this.chapter = this.mode === 'campaign' ? options.chapter || getChapterByIndex(options.save?.campaignChapter || 0) : null;
    this.elapsed = 0;
    this.timeLeft = MATCH_DURATION;
    this.phase = 1; // 1=先锋破阵 2=封神降临 3=天劫狂暴
    this.overdrive = false;
    this.winner = null;
    this.autoUlt = Boolean(options.autoUlt ?? options.save?.autoUlt);

    this.nextUnitId = 1;
    this.nextProjId = 1;
    this.nextEffectId = 1;
    this.nextLootId = 1;
    this.nextTelegraphId = 1;

    const save = options.save || null;
    const playerPassives = options.playerPassives ?? (save ? save.equippedPassive : []);
    const playerActives = options.playerActives ?? (save ? save.equippedActive : ['tianhuofencheng', 'leigongzhen']);
    const enemyActives = options.enemyActives ?? ['canghaifanbo', 'qianghua'];
    const enemyPassives = options.enemyPassives ?? [];

    const enemyName = this.chapter ? `${this.chapter.bossName}` : options.enemyName || '殷商大将';
    const enemyHp = this.chapter ? this.chapter.bossHp : BASE_MAX_HP;
    const enemyStarter = this.chapter?.enemyHeroes?.[0] || 'wenzhong';

    this.sides = {
      player: createSideState(
        'player',
        {
          name: options.playerName || save?.playerName || '西岐封神使',
          save,
          activeArts: playerActives,
          passiveArts: playerPassives,
          starterHeroId: save?.showcaseHeroId || 'nezha',
        },
        this.rng
      ),
      enemy: createSideState(
        'enemy',
        {
          name: enemyName,
          customMaxHp: enemyHp,
          save: null,
          activeArts: enemyActives,
          passiveArts: enemyPassives,
          starterHeroId: enemyStarter,
        },
        this.rng
      ),
    };

    this.units = [];
    this.projectiles = [];
    this.effects = [];
    this.telegraphs = []; // Boss 预警红圈技能
    this.damageNums = [];
    this.lootDrops = [];
    this.collectedLoot = [];
    this.events = [];

    // 中央「封神灵坛」争夺态 (-100 敌方完全占领 .. +100 玩家完全占领)
    this.altarControl = 0;
    this.altarOwner = null; // null | 'player' | 'enemy'
    this.altarBeamTimer = 0;
    this.altarFirstCaptureAwarded = false;

    // 封神天命 · 三选一肉鸽强化状态
    this.pendingBlessings = null; // null | { choices: [...], reason: string }
    this.triggeredMilestones = new Set();
    this.enemyBlessingTimer = 22;

    // 连斩与激励补给状态
    this.comboCount = 0;
    this.comboTimer = 0;
    this.playerKills = 0;
    this.spiritBoostUsed = 0;
    this.maxSpiritBoosts = 2;
    this.crisisRescueAvailable = false;
    this.crisisRescueUsed = false;

    this.aiDifficulty = options.aiDifficulty ?? (this.chapter ? this.chapter.aiDifficulty : 1.0);
    this.enemyAIEnabled = options.enemyAIEnabled !== false;

    this._recomputeSynergies('player');
    this._recomputeSynergies('enemy');
  }

  emit(ev) {
    this.events.push(ev);
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  getSide(side) {
    return this.sides[side];
  }

  hasBlessing(side, id) {
    return this.sides[side].blessings.includes(id);
  }

  getBondTier(side, bondId) {
    const b = this.sides[side].activeBonds.find((x) => x.id === bondId);
    return b ? b.activeTier : 0;
  }

  getSummonCost(side) {
    const s = this.sides[side];
    const base = SUMMON_COSTS[Math.min(s.summonCount, SUMMON_COSTS.length - 1)];
    const discount = this.hasBlessing(side, 'spirit_surge') ? 2 : 0;
    return Math.max(4, base - discount);
  }

  grantBonusSpirit(side = 'player', amount = 20) {
    if (this.winner) return { ok: false, reason: '对局已结束' };
    if (side === 'player' && this.spiritBoostUsed >= this.maxSpiritBoosts) {
      return { ok: false, reason: '本局天赐仙桃已用完' };
    }
    const s = this.sides[side];
    if (side === 'player') this.spiritBoostUsed++;
    s.spirit = Math.min(s.maxSpirit, s.spirit + amount);
    this.emit({ type: 'spiritBoost', side, amount, spirit: s.spirit });
    return { ok: true, spirit: s.spirit, remaining: this.maxSpiritBoosts - this.spiritBoostUsed };
  }

  triggerCrisisRescue() {
    if (this.winner) return { ok: false, reason: '对局已结束' };
    if (this.crisisRescueUsed) return { ok: false, reason: '本局已触发绝境救援' };
    const p = this.sides.player;
    this.crisisRescueUsed = true;
    this.crisisRescueAvailable = false;
    const healAmt = Math.round(p.maxHp * 0.35);
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    p.spirit = Math.min(p.maxSpirit, p.spirit + 16);
    // 急召满怒气哪吒助阵并清除前排威胁
    this._spawnEmergencyHero('player', 'nezha', 3);
    for (const u of this.units) {
      if (u.side === 'enemy' && u.y > ARENA_H * 0.55) {
        this._damageUnit(u, 150, 'player', true);
        u.y = Math.max(40, u.y - 85);
      }
    }
    this.emit({ type: 'crisisRescue', healAmt });
    return { ok: true, healAmt };
  }

  _recomputeSynergies(side) {
    const s = this.sides[side];
    s.activeBonds = computeActiveBonds(s.grid);
    const { links, cellBuffs } = computeFormationLinks(s.grid, side);
    s.formationLinks = links;
    s.cellBuffs = cellBuffs;

    // 同步当前阵地已部署武将的奥义条字典
    const onBoardHeroes = new Map();
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = s.grid[r][c];
        if (cell.kind === 'hero' && cell.heroId) {
          const prevLv = onBoardHeroes.get(cell.heroId) || 0;
          onBoardHeroes.set(cell.heroId, Math.max(prevLv, cell.level || 1));
        }
      }
    }
    for (const [hid, lv] of onBoardHeroes.entries()) {
      if (!s.heroUlts[hid]) {
        s.heroUlts[hid] = { heroId: hid, rage: 28, ready: false, level: lv };
      } else {
        s.heroUlts[hid].level = lv;
      }
    }
    for (const hid of Object.keys(s.heroUlts)) {
      if (!onBoardHeroes.has(hid)) delete s.heroUlts[hid];
    }
  }

  _troopSpawnInterval(spec, copies, side) {
    const s = this.sides[side];
    const tier = getTroopTierByCopies(copies);
    const base = Math.max(3.6, spec.spawnInterval * 0.78 - (tier - 1) * 0.35 - Math.min(0.6, (copies - 1) * 0.08));
    let mult = s.spawnSpeedMult;
    if (this.hasBlessing(side, 'double_barrack')) mult *= 1.25;
    if (this.getBondTier(side, 'vanguard') >= 2 && (spec.id === 'shield' || spec.id === 'blade')) mult *= 1.15;
    if (this.overdrive) mult *= 1.32;
    return Math.max(2.0, base / mult);
  }

  _heroSpawnInterval(copies, side) {
    const s = this.sides[side];
    const tier = getTroopTierByCopies(copies);
    const base = Math.max(7.2, 11.5 - (tier - 1) * 0.85);
    const mult = s.spawnSpeedMult * (this.overdrive ? 1.28 : 1);
    return Math.max(5.5, base / mult);
  }

  _placeTroopInCell(s, cell, troopId, copies, preserveRatio = null) {
    const spec = TROOP_MAP[troopId];
    const n = Math.max(1, Math.floor(copies || 1));
    const tier = getTroopTierByCopies(n);
    const interval = this._troopSpawnInterval(spec, n, s.side);
    clearCellContent(cell);
    cell.kind = 'troop';
    cell.troopId = troopId;
    cell.copies = n;
    cell.level = tier;
    cell.spawnInterval = interval;
    cell.spawnTimer = preserveRatio != null ? Math.min(interval * 0.92, interval * preserveRatio) : interval * 0.76;
    cell.flash = 1.0;
  }

  _placeHeroInCell(s, cell, heroId, copies, preserveRatio = null, immediateSpawn = false) {
    const n = Math.max(1, Math.floor(copies || 1));
    const tier = getTroopTierByCopies(n);
    const interval = this._heroSpawnInterval(n, s.side);
    clearCellContent(cell);
    cell.kind = 'hero';
    cell.heroId = heroId;
    cell.copies = n;
    cell.level = tier;
    cell.spawnInterval = interval;
    cell.spawnTimer = preserveRatio != null ? Math.min(interval * 0.92, interval * preserveRatio) : 0;
    cell.flash = 1.2;

    const wCfg = s.heroWeapons[heroId];
    if (s.side === 'player' && wCfg && WEAPON_MAP[wCfg.weaponId]) {
      s.lastWeaponCallout = WEAPON_MAP[wCfg.weaponId].name;
    }
    if (immediateSpawn) {
      this._spawnHeroFromCell(s, cell);
    }
  }

  // 检查托盘卡片能否落子/合成/互换
  canDropTrayItem(side, trayIdx, r, c) {
    const s = this.sides[side];
    const item = s.tray[trayIdx];
    if (!item || r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return { ok: false };
    const cell = s.grid[r][c];
    if (!cell || !cell.unlocked || cell.isCampfire) return { ok: false, reason: '火坛不可覆盖' };

    if (cell.kind === 'empty') return { ok: true, action: 'place' };
    if (item.kind === 'troop' && cell.kind === 'troop' && cell.troopId === item.troopId) {
      return { ok: true, action: 'merge' };
    }
    if (item.kind === 'hero' && cell.kind === 'hero' && cell.heroId === item.heroId) {
      return { ok: true, action: 'merge' };
    }
    return { ok: true, action: 'swap' };
  }

  dropTrayItem(side, trayIdx, r, c) {
    if (this.winner) return { ok: false, reason: '对局已结束' };
    const check = this.canDropTrayItem(side, trayIdx, r, c);
    if (!check.ok) return check;
    const s = this.sides[side];
    const item = s.tray[trayIdx];
    const cell = s.grid[r][c];

    if (check.action === 'place') {
      s.tray[trayIdx] = null;
      if (item.kind === 'troop') {
        this._placeTroopInCell(s, cell, item.troopId, item.copies || 1);
      } else if (item.kind === 'hero') {
        this._placeHeroInCell(s, cell, item.heroId, item.copies || 1, null, true);
      }
      this._recomputeSynergies(side);
      this.emit({ type: item.kind === 'hero' ? 'heroDeploy' : 'place', side, r, c, item });
      return { ok: true, action: 'place' };
    }

    if (check.action === 'merge') {
      const prevTier = cell.level || 1;
      const totalCopies = (cell.copies || 1) + (item.copies || 1);
      const nextTier = getTroopTierByCopies(totalCopies);
      const ratio = cell.spawnTimer / Math.max(0.1, cell.spawnInterval);
      s.tray[trayIdx] = null;
      if (item.kind === 'troop') {
        this._placeTroopInCell(s, cell, item.troopId, totalCopies, ratio);
      } else {
        this._placeHeroInCell(s, cell, item.heroId, totalCopies, ratio, nextTier > prevTier);
        // 武将升星额外立即注入 +25 奥义怒气！
        if (s.heroUlts[item.heroId]) {
          this._addHeroRage(side, item.heroId, 25);
        }
      }
      s.stats.merges++;
      if (nextTier > prevTier) s.stats.starsUp++;
      this._recomputeSynergies(side);
      this.emit({
        type: 'merge',
        side,
        r,
        c,
        kind: item.kind,
        id: item.kind === 'hero' ? item.heroId : item.troopId,
        copies: totalCopies,
        level: nextTier,
        starUp: nextTier > prevTier,
      });
      return { ok: true, action: 'merge', level: nextTier, copies: totalCopies, starUp: nextTier > prevTier };
    }

    if (check.action === 'swap') {
      const displaced = cellToTrayItem(cell);
      s.tray[trayIdx] = displaced;
      if (item.kind === 'troop') {
        this._placeTroopInCell(s, cell, item.troopId, item.copies || 1);
      } else {
        this._placeHeroInCell(s, cell, item.heroId, item.copies || 1, null, true);
      }
      s.stats.swaps++;
      this._recomputeSynergies(side);
      this.emit({ type: 'swap', side, r, c });
      return { ok: true, action: 'swap' };
    }

    return { ok: false };
  }

  canMoveBoardItem(side, r1, c1, r2, c2) {
    if (r1 === r2 && c1 === c2) return { ok: false };
    const s = this.sides[side];
    if (r1 < 0 || r1 >= GRID_ROWS || c1 < 0 || c1 >= GRID_COLS) return { ok: false };
    if (r2 < 0 || r2 >= GRID_ROWS || c2 < 0 || c2 >= GRID_COLS) return { ok: false };
    const src = s.grid[r1][c1];
    const dst = s.grid[r2][c2];
    if (!src || src.kind === 'empty' || src.isCampfire) return { ok: false };
    if (!dst || dst.isCampfire) return { ok: false };

    if (dst.kind === 'empty') return { ok: true, action: 'move' };
    if (src.kind === 'troop' && dst.kind === 'troop' && src.troopId === dst.troopId) {
      return { ok: true, action: 'merge' };
    }
    if (src.kind === 'hero' && dst.kind === 'hero' && src.heroId === dst.heroId) {
      return { ok: true, action: 'merge' };
    }
    return { ok: true, action: 'swap' };
  }

  moveBoardItem(side, r1, c1, r2, c2) {
    if (this.winner) return { ok: false };
    const check = this.canMoveBoardItem(side, r1, c1, r2, c2);
    if (!check.ok) return check;
    const s = this.sides[side];
    const src = s.grid[r1][c1];
    const dst = s.grid[r2][c2];
    const srcItem = cellToTrayItem(src);
    const srcRatio = src.spawnTimer / Math.max(0.1, src.spawnInterval);

    if (check.action === 'move') {
      clearCellContent(src);
      if (srcItem.kind === 'troop') this._placeTroopInCell(s, dst, srcItem.troopId, srcItem.copies, srcRatio);
      else this._placeHeroInCell(s, dst, srcItem.heroId, srcItem.copies, srcRatio, false);
      this._recomputeSynergies(side);
      this.emit({ type: 'move', side, r1, c1, r2, c2 });
      return { ok: true, action: 'move' };
    }

    if (check.action === 'merge') {
      const prevTier = Math.max(src.level || 1, dst.level || 1);
      const totalCopies = (src.copies || 1) + (dst.copies || 1);
      const nextTier = getTroopTierByCopies(totalCopies);
      const dstRatio = Math.max(srcRatio, dst.spawnTimer / Math.max(0.1, dst.spawnInterval));
      clearCellContent(src);
      if (srcItem.kind === 'troop') this._placeTroopInCell(s, dst, srcItem.troopId, totalCopies, dstRatio);
      else {
        this._placeHeroInCell(s, dst, srcItem.heroId, totalCopies, dstRatio, nextTier > prevTier);
        this._addHeroRage(side, srcItem.heroId, 35);
      }
      s.stats.merges++;
      if (nextTier > prevTier) s.stats.starsUp++;
      this._recomputeSynergies(side);
      this.emit({ type: 'merge', side, r: r2, c: c2, level: nextTier, copies: totalCopies, starUp: nextTier > prevTier });
      return { ok: true, action: 'merge', level: nextTier, copies: totalCopies };
    }

    if (check.action === 'swap') {
      const dstItem = cellToTrayItem(dst);
      const dstRatio = dst.spawnTimer / Math.max(0.1, dst.spawnInterval);
      if (dstItem.kind === 'troop') this._placeTroopInCell(s, src, dstItem.troopId, dstItem.copies, dstRatio);
      else this._placeHeroInCell(s, src, dstItem.heroId, dstItem.copies, dstRatio, false);
      if (srcItem.kind === 'troop') this._placeTroopInCell(s, dst, srcItem.troopId, srcItem.copies, srcRatio);
      else this._placeHeroInCell(s, dst, srcItem.heroId, srcItem.copies, srcRatio, false);
      s.stats.swaps++;
      this._recomputeSynergies(side);
      this.emit({ type: 'swap', side, r1, c1, r2, c2 });
      return { ok: true, action: 'swap' };
    }

    return { ok: false };
  }

  benchBoardItem(side, r, c, trayIdx) {
    if (this.winner) return { ok: false };
    const s = this.sides[side];
    if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS || trayIdx < 0 || trayIdx >= 5) return { ok: false };
    const cell = s.grid[r][c];
    if (!cell || cell.kind === 'empty' || cell.isCampfire) return { ok: false };
    const moving = cellToTrayItem(cell);
    const existing = s.tray[trayIdx];
    s.tray[trayIdx] = moving;
    if (existing) {
      if (existing.kind === 'troop') this._placeTroopInCell(s, cell, existing.troopId, existing.copies || 1);
      else this._placeHeroInCell(s, cell, existing.heroId, existing.copies || 1, null, false);
    } else {
      clearCellContent(cell);
    }
    s.stats.benches++;
    this._recomputeSynergies(side);
    this.emit({ type: 'bench', side, r, c, trayIdx });
    return { ok: true };
  }

  // 一键智能上阵（轻点手牌即可自动合成升星或优选共鸣格上阵！）
  smartDeployTray(side, trayIdx) {
    const s = this.sides[side];
    const item = s.tray[trayIdx];
    if (!item || this.winner) return { ok: false, reason: '无效手牌' };

    // 1. 优先与棋盘同类直接合成升星
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = s.grid[r][c];
        if (item.kind === 'hero' && cell.kind === 'hero' && cell.heroId === item.heroId) {
          return this.dropTrayItem(side, trayIdx, r, c);
        }
        if (item.kind === 'troop' && cell.kind === 'troop' && cell.troopId === item.troopId) {
          return this.dropTrayItem(side, trayIdx, r, c);
        }
      }
    }

    // 2. 优选能触发邻格共鸣（盾护弓 / 锋矢合击 / 武将统帅）的最佳空位
    const frontRow = side === 'player' ? 0 : 2;
    const midRow = 1;
    const backRow = side === 'player' ? 2 : 0;
    const backDir = side === 'player' ? 1 : -1;

    let bestPos = null;
    let bestScore = -999;

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = s.grid[r][c];
        if (cell.kind !== 'empty' || cell.isCampfire) continue;
        let score = 0;
        if (item.kind === 'troop' && item.troopId === 'shield') {
          score += r === frontRow ? 30 : r === midRow ? 10 : 0;
          const behind = s.grid[r + backDir]?.[c];
          if (behind && behind.kind === 'troop' && behind.troopId === 'archer') score += 45;
        } else if (item.kind === 'troop' && item.troopId === 'archer') {
          score += r === backRow ? 18 : r === midRow ? 22 : 5;
          const inFront = s.grid[r - backDir]?.[c];
          if (inFront && inFront.kind === 'troop' && inFront.troopId === 'shield') score += 50;
        } else if (item.kind === 'troop' && (item.troopId === 'blade' || item.troopId === 'spear')) {
          score += r === frontRow ? 22 : r === midRow ? 18 : 8;
          const mate = item.troopId === 'blade' ? 'spear' : 'blade';
          if (s.grid[r][c - 1]?.troopId === mate || s.grid[r][c + 1]?.troopId === mate) score += 42;
        } else if (item.kind === 'hero') {
          score += r === midRow ? 26 : r === frontRow ? 18 : 12;
          const dirs = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ];
          for (const [dr, dc] of dirs) {
            const nb = s.grid[r + dr]?.[c + dc];
            if (nb && nb.kind === 'troop') score += 16;
            if (nb && nb.kind === 'hero' && HERO_FACTION[nb.heroId] === HERO_FACTION[item.heroId]) score += 35;
          }
        }
        // 靠中列微弱加权，贴近中央封神台
        score += (2 - Math.abs(c - 2)) * 2;
        if (score > bestScore) {
          bestScore = score;
          bestPos = { r, c };
        }
      }
    }

    if (bestPos) return this.dropTrayItem(side, trayIdx, bestPos.r, bestPos.c);
    return { ok: false, reason: '阵地已满，可拖牌互换或点击一键合成' };
  }

  // 一键合成：自动将所有可合并的同类手牌与棋盘重复项瞬间升星，极致减负！
  autoMergeAll(side = 'player') {
    if (this.winner) return { ok: false, mergeCount: 0 };
    const s = this.sides[side];
    let mergeCount = 0;

    // 1. 先把棋盘上的同类重复项合并在一起
    let boardMerged = true;
    while (boardMerged) {
      boardMerged = false;
      const seen = new Map();
      for (let r = 0; r < GRID_ROWS && !boardMerged; r++) {
        for (let c = 0; c < GRID_COLS && !boardMerged; c++) {
          const cell = s.grid[r][c];
          if (cell.kind !== 'troop' && cell.kind !== 'hero') continue;
          const key = cell.kind === 'hero' ? `H:${cell.heroId}` : `T:${cell.troopId}`;
          if (seen.has(key)) {
            const prev = seen.get(key);
            const res = this.moveBoardItem(side, r, c, prev.r, prev.c);
            if (res.ok) {
              mergeCount++;
              boardMerged = true;
            }
          } else {
            seen.set(key, { r, c });
          }
        }
      }
    }

    // 2. 再把所有手牌中与棋盘同类的卡片自动合上去
    for (let i = 0; i < 5; i++) {
      const item = s.tray[i];
      if (!item) continue;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const cell = s.grid[r][c];
          const match =
            (item.kind === 'hero' && cell.kind === 'hero' && cell.heroId === item.heroId) ||
            (item.kind === 'troop' && cell.kind === 'troop' && cell.troopId === item.troopId);
          if (match) {
            const res = this.dropTrayItem(side, i, r, c);
            if (res.ok) mergeCount++;
            break;
          }
        }
        if (!s.tray[i]) break;
      }
    }

    // 3. 若有空位，顺手把剩余可自动上阵的高价值武将也一键摆上
    if (mergeCount === 0) {
      for (let i = 0; i < 5; i++) {
        if (!s.tray[i]) continue;
        const res = this.smartDeployTray(side, i);
        if (res.ok) mergeCount++;
      }
    }

    return { ok: mergeCount > 0, mergeCount };
  }

  // 刷新召唤 5 张卡（完整武将直招 + 兵营，智能偏向已有武将升星与同阵营羁绊！）
  summon(side) {
    if (this.winner) return { ok: false, reason: '对局已结束' };
    const s = this.sides[side];
    const cost = this.getSummonCost(side);
    if (s.spirit < cost) return { ok: false, reason: '灵力不足' };
    s.spirit = Math.max(0, s.spirit - cost);
    s.summonCount++;

    const boardHeroes = [];
    const boardFactions = new Set();
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = s.grid[r][c];
        if (cell.kind === 'hero' && cell.heroId) {
          boardHeroes.push(cell.heroId);
          if (HERO_FACTION[cell.heroId]) boardFactions.add(HERO_FACTION[cell.heroId]);
        }
      }
    }

    const newTray = [];
    let heroCards = 0;
    for (let i = 0; i < 5; i++) {
      // 每次召唤保底至少 2 张完整封神武将卡，爽快度拉满！
      const forceHero = i === 0 || (i === 3 && heroCards < 2);
      const isHero = forceHero || (heroCards < 3 && this.rng() < 0.42);
      if (isHero) {
        heroCards++;
        let heroId;
        if (boardHeroes.length > 0 && this.rng() < 0.46) {
          // 升星机会
          heroId = boardHeroes[Math.floor(this.rng() * boardHeroes.length)];
        } else if (boardFactions.size > 0 && this.rng() < 0.48) {
          // 同阵营凑羁绊机会
          const mates = HEROES.filter((h) => boardFactions.has(HERO_FACTION[h.id]));
          heroId = mates[Math.floor(this.rng() * mates.length)].id;
        } else if (side === 'enemy' && this.chapter?.enemyHeroes?.length && this.rng() < 0.55) {
          const pool = this.chapter.enemyHeroes;
          heroId = pool[Math.floor(this.rng() * pool.length)];
        } else {
          heroId = HEROES[Math.floor(this.rng() * HEROES.length)].id;
        }
        newTray.push({ kind: 'hero', heroId, copies: 1, level: 1 });
      } else {
        const t = TROOPS[Math.floor(this.rng() * TROOPS.length)];
        newTray.push({ kind: 'troop', troopId: t.id, copies: 1, level: 1 });
      }
    }

    s.tray = newTray;
    this.emit({ type: 'summon', side, cost, nextCost: this.getSummonCost(side) });
    return { ok: true, tray: newTray, cost };
  }

  // 触发三选一「封神天命」肉鸽构筑
  _triggerPlayerBlessingDraft(reason = '破敌天命') {
    if (this.pendingBlessings || this.sides.player.blessings.length >= 3 || this.winner) return;
    const choices = rollBlessingChoices(this.sides.player.blessings, this.rng);
    if (!choices.length) return;
    this.pendingBlessings = { choices, reason };
    this.emit({ type: 'blessingOpen', reason, choices });
  }

  chooseBlessing(blessingId, side = 'player') {
    const spec = BLESSING_MAP[blessingId];
    if (!spec) return { ok: false, reason: '未知天命' };
    const s = this.sides[side];
    if (!s.blessings.includes(blessingId)) {
      s.blessings.push(blessingId);
    }
    s.stats.blessingsPicked++;

    // 即时生效型天命效果
    if (blessingId === 'spirit_surge') {
      s.spirit = Math.min(s.maxSpirit, s.spirit + 18);
    } else if (blessingId === 'vampiric_sash') {
      s.hp = Math.min(s.maxHp, s.hp + 360);
    } else if (blessingId === 'god_frenzy') {
      for (const hid of Object.keys(s.heroUlts)) {
        this._addHeroRage(side, hid, 45);
      }
    }

    if (side === 'player') {
      this.pendingBlessings = null;
    }
    this.emit({ type: 'blessingPick', side, blessing: spec });
    return { ok: true, blessing: spec };
  }

  _addHeroRage(side, heroId, amount) {
    const s = this.sides[side];
    const slot = s.heroUlts[heroId];
    if (!slot) return;
    let mult = 1;
    if (this.getBondTier(side, 'chanjiao') >= 1) mult *= 1.28;
    if (this.hasBlessing(side, 'god_frenzy')) mult *= 1.85;
    if (this.overdrive) mult *= 1.35;
    slot.rage = Math.min(100, slot.rage + amount * mult);
    slot.ready = slot.rage >= 100;
  }

  // 释放武将主动「封神奥义大招」
  castHeroUltimate(side, heroId) {
    if (this.winner) return { ok: false, reason: '对局已结束' };
    const s = this.sides[side];
    const slot = s.heroUlts[heroId];
    const hero = HERO_MAP[heroId];
    if (!slot || !hero) return { ok: false, reason: '该武将未上阵' };
    if (slot.rage < 100) return { ok: false, reason: '怒气未满' };
    if (s.ultGlobalCd > 0) return { ok: false, reason: '奥义共鸣冷却中' };

    slot.rage = 0;
    slot.ready = false;
    s.ultGlobalCd = 4.0;
    s.stats.ultimatesCast++;

    const opp = side === 'player' ? 'enemy' : 'player';
    const enemies = this.units.filter((u) => u.side === opp && u.hp > 0);
    const allies = this.units.filter((u) => u.side === side && u.hp > 0);
    const starMult = 1 + ((slot.level || 1) - 1) * 0.34;
    const ultDmg = Math.round(165 * starMult * s.heroAtkMult * (this.overdrive ? 1.25 : 1));

    // 目标中心（敌军最密集位置或中场）
    let cx = ARENA_W / 2;
    let cy = side === 'player' ? ARENA_H * 0.38 : ARENA_H * 0.62;
    if (enemies.length > 0) {
      cx = enemies.reduce((acc, u) => acc + u.x, 0) / enemies.length;
      cy = enemies.reduce((acc, u) => acc + u.y, 0) / enemies.length;
    }

    const type = hero.ultType || 'fire_vortex';
    const hitPoints = [];

    if (type === 'fire_vortex') {
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 165) {
          this._damageUnit(e, ultDmg, side, true);
          e.burnTimer = Math.max(e.burnTimer, 5.0);
          e.burnDmg = Math.max(e.burnDmg, 30);
          hitPoints.push({ x: e.x, y: e.y });
        }
      }
      this._damageBase(opp, Math.round(ultDmg * 0.24), side);
      this.effects.push({ id: this.nextEffectId++, kind: 'ult_fire_vortex', side, x: cx, y: cy, radius: 155, timer: 1.5, duration: 1.5 });
    } else if (type === 'heaven_cleave') {
      for (const e of enemies) {
        if (Math.abs(e.x - cx) <= 105) {
          this._damageUnit(e, Math.round(ultDmg * 1.15), side, true);
          hitPoints.push({ x: e.x, y: e.y });
        }
      }
      this._damageBase(opp, Math.round(ultDmg * 0.28), side);
      this.effects.push({ id: this.nextEffectId++, kind: 'ult_heaven_cleave', side, x: cx, y: cy, timer: 1.2, duration: 1.2 });
    } else if (type === 'thunder_storm' || type === 'dragon_thunder') {
      const targets = enemies.sort((a, b) => b.hp - a.hp).slice(0, 7);
      for (const e of targets) {
        this._damageUnit(e, Math.round(ultDmg * 1.05), side, true);
        e.stunTimer = Math.max(e.stunTimer, 1.6);
        hitPoints.push({ x: e.x, y: e.y });
      }
      if (targets.length === 0) this._damageBase(opp, Math.round(ultDmg * 0.35), side);
      this.effects.push({ id: this.nextEffectId++, kind: 'thunder_strike', side, points: hitPoints.length ? hitPoints : [{ x: cx, y: cy }], timer: 1.1, duration: 1.1 });
    } else if (type === 'fengshen_decree') {
      const dir = side === 'player' ? -1 : 1;
      for (const e of enemies) {
        this._damageUnit(e, Math.round(ultDmg * 0.92), side, true);
        e.y = Math.max(18, Math.min(ARENA_H - 18, e.y + dir * 75));
      }
      this._damageBase(opp, Math.round(ultDmg * 0.35), side);
      this.effects.push({ id: this.nextEffectId++, kind: 'bamboo_scroll', side, x: ARENA_W / 2, y: side === 'player' ? ARENA_H - 35 : 35, dir, speed: 240, hitIds: new Set(), delay: 0, timer: 1.8, duration: 1.8 });
    } else if (type === 'frost_sanctuary') {
      for (const e of enemies) {
        this._damageUnit(e, Math.round(ultDmg * 0.75), side, true);
        e.slowTimer = Math.max(e.slowTimer, 4.5);
        e.stunTimer = Math.max(e.stunTimer, 1.0);
      }
      for (const a of allies) {
        a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.35));
      }
      s.hp = Math.min(s.maxHp, s.hp + 160);
      this.effects.push({ id: this.nextEffectId++, kind: 'ocean_wave', side, x: cx, y: cy, radius: 175, timer: 1.4, duration: 1.4 });
    } else if (type === 'ambush_bind') {
      for (const e of enemies.slice(0, 6)) {
        this._damageUnit(e, Math.round(ultDmg * 0.8), side, true);
        e.stunTimer = Math.max(e.stunTimer, 2.2);
      }
      for (let k = 0; k < 4; k++) {
        this._spawnTroopFromCell(s, { r: 0, c: 1 + (k % 3), troopId: 'spear', copies: 3, level: 2 }, true);
      }
      this.effects.push({ id: this.nextEffectId++, kind: 'weapon_burst', side, x: cx, y: cy, color: hero.accent, radius: 115, timer: 1.0, duration: 1.0 });
    } else if (type === 'golden_pillar') {
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 150) {
          this._damageUnit(e, ultDmg, side, true);
          e.stunTimer = Math.max(e.stunTimer, 1.8);
        }
      }
      for (const a of allies) {
        a.shieldHp = (a.shieldHp || 0) + 120;
      }
      this.effects.push({ id: this.nextEffectId++, kind: 'weapon_burst', side, x: cx, y: cy, color: '#FFE066', radius: 140, timer: 1.1, duration: 1.1 });
    } else if (type === 'pierce_snipe') {
      const top = enemies.sort((a, b) => b.maxHp - a.maxHp).slice(0, 3);
      for (const e of top) {
        this._damageUnit(e, Math.round(ultDmg * 1.45), side, true);
        hitPoints.push({ x: e.x, y: e.y });
      }
      this._damageBase(opp, Math.round(ultDmg * 0.42), side);
      this.effects.push({ id: this.nextEffectId++, kind: 'ult_heaven_cleave', side, x: top[0]?.x || cx, y: cy, timer: 1.0, duration: 1.0 });
    } else {
      // prism_barrage / blade_tempest / chaos_nova
      const targets = enemies.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)).slice(0, 9);
      for (const e of targets) {
        this._damageUnit(e, Math.round(ultDmg * 1.02), side, true);
        hitPoints.push({ x: e.x, y: e.y });
      }
      this._damageBase(opp, Math.round(ultDmg * 0.22), side);
      this.effects.push({ id: this.nextEffectId++, kind: 'weapon_burst', side, x: cx, y: cy, color: hero.accent, radius: 145, timer: 1.15, duration: 1.15 });
    }

    this.emit({
      type: 'ultimate',
      side,
      heroId,
      heroName: hero.name,
      ultName: hero.ultName,
      quote: hero.quote,
      color: hero.color,
      accent: hero.accent,
      x: cx,
      y: cy,
      hitPoints,
    });
    return { ok: true, heroName: hero.name, ultName: hero.ultName };
  }

  // 施放主动神通（支持拖拽精准瞄准坐标，或自动锁定敌军密集处）
  castDivineArt(side, artId, targetX = null, targetY = null) {
    if (this.winner) return { ok: false, reason: '对局已结束' };
    const s = this.sides[side];
    const slot = s.activeArts.find((a) => a.artId === artId);
    if (!slot) return { ok: false, reason: '未装配该神通' };
    if (slot.cooldown > 0) return { ok: false, reason: '冷却中' };

    slot.cooldown = slot.maxCooldown;
    s.stats.spellsCast++;
    const opp = side === 'player' ? 'enemy' : 'player';
    const enemies = this.units.filter((u) => u.side === opp && u.hp > 0);

    let tx = targetX;
    let ty = targetY;
    if (tx == null || ty == null) {
      if (enemies.length > 0) {
        tx = enemies.reduce((acc, u) => acc + u.x, 0) / enemies.length;
        ty = enemies.reduce((acc, u) => acc + u.y, 0) / enemies.length;
      } else {
        tx = ARENA_W / 2;
        ty = opp === 'enemy' ? ARENA_H * 0.35 : ARENA_H * 0.65;
      }
    }
    tx = Math.max(48, Math.min(ARENA_W - 48, tx));
    ty = Math.max(36, Math.min(ARENA_H - 36, ty));

    if (artId === 'qianghua') {
      for (const u of this.units) {
        if (u.side === side) {
          u.buffAtkMult = 2.0;
          u.buffTimer = Math.max(u.buffTimer, 6.5);
        }
      }
      for (const hid of Object.keys(s.heroUlts)) this._addHeroRage(side, hid, 28);
      this.effects.push({ id: this.nextEffectId++, kind: 'drum_buff', side, x: ARENA_W / 2, y: side === 'player' ? ARENA_H * 0.72 : ARENA_H * 0.28, timer: 1.5, duration: 1.5 });
    } else if (artId === 'fengshenzhujian') {
      const startY = side === 'player' ? ARENA_H - 28 : 28;
      const dir = side === 'player' ? -1 : 1;
      this.effects.push({ id: this.nextEffectId++, kind: 'bamboo_scroll', side, x: ARENA_W / 2, y: startY, dir, speed: 210, hitIds: new Set(), delay: 0, timer: 2.1, duration: 2.1 });
    } else if (artId === 'tianhuofencheng') {
      const rad = 115;
      for (const e of enemies) {
        if (Math.hypot(e.x - tx, e.y - ty) <= rad) {
          this._damageUnit(e, 145, side, true);
          e.burnTimer = Math.max(e.burnTimer, 4.5);
          e.burnDmg = Math.max(e.burnDmg, 28);
        }
      }
      if ((opp === 'enemy' && ty < 95) || (opp === 'player' && ty > ARENA_H - 95)) {
        this._damageBase(opp, 165, side);
      }
      this.effects.push({ id: this.nextEffectId++, kind: 'ult_fire_vortex', side, x: tx, y: ty, radius: rad, timer: 1.35, duration: 1.35 });
    } else if (artId === 'canghaifanbo') {
      const rad = 138;
      for (const e of enemies) {
        if (Math.hypot(e.x - tx, e.y - ty) <= rad) {
          this._damageUnit(e, 105, side, true);
          e.slowTimer = Math.max(e.slowTimer, 4.2);
        }
      }
      this.effects.push({ id: this.nextEffectId++, kind: 'ocean_wave', side, x: tx, y: ty, radius: rad, timer: 1.4, duration: 1.4 });
    } else if (artId === 'leigongzhen') {
      const targets = enemies
        .sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))
        .slice(0, 6);
      const pts = [];
      for (const t of targets) {
        this._damageUnit(t, 155, side, true);
        t.stunTimer = Math.max(t.stunTimer, 1.4);
        pts.push({ x: t.x, y: t.y });
      }
      if (pts.length === 0) {
        pts.push({ x: tx, y: ty });
        this._damageBase(opp, 145, side);
      }
      this.effects.push({ id: this.nextEffectId++, kind: 'thunder_strike', side, points: pts, timer: 1.1, duration: 1.1 });
    }

    this.emit({ type: 'spell', side, artId, name: DIVINE_ART_MAP[artId]?.name || artId, x: tx, y: ty });
    return { ok: true };
  }

  _colToArenaX(c) {
    // 5 列映射到左桥(96)、左中(168)、中坛(240)、右中(312)、右桥(384)
    const xs = [92, 166, 240, 314, 388];
    return xs[Math.max(0, Math.min(4, c))] + (this.rng() - 0.5) * 18;
  }

  _countSideUnits(side) {
    let n = 0;
    for (const u of this.units) if (u.side === side && u.hp > 0) n++;
    return n;
  }

  _spawnTroopFromCell(s, cell, isBonus = false) {
    if (this._countSideUnits(s.side) >= MAX_UNITS_PER_SIDE) return;
    const spec = TROOP_MAP[cell.troopId];
    if (!spec) return;

    const copies = Math.max(1, cell.copies || 1);
    const tier = getTroopTierByCopies(copies);
    const buff = s.cellBuffs.get(`${cell.r},${cell.c}`) || { atkMult: 1, hpMult: 1, rangeMult: 1 };
    const vanguardTier = this.getBondTier(s.side, 'vanguard');
    const volleyTier = this.getBondTier(s.side, 'volley');

    const extraCount = !isBonus && this.hasBlessing(s.side, 'double_barrack') ? 1 : 0;
    const count = isBonus ? 1 : Math.min(5, spec.baseSquad + Math.floor((tier - 1) * 0.7) + extraCount);

    let hpMult = (1 + (copies - 1) * 0.24 + (tier - 1) * 0.16) * buff.hpMult;
    if ((spec.id === 'shield' || spec.id === 'blade') && vanguardTier > 0) {
      hpMult *= vanguardTier >= 2 ? 1.5 : 1.25;
    }
    let atkMult = (1 + (copies - 1) * 0.2 + (tier - 1) * 0.14) * buff.atkMult;
    if (this.getBondTier(s.side, 'lishi') >= 1) atkMult *= this.getBondTier(s.side, 'lishi') >= 2 ? 1.35 : 1.18;
    if (this.overdrive) atkMult *= 1.35;

    let atkSpdMult = 1;
    if ((spec.id === 'archer' || spec.id === 'spear') && volleyTier > 0) {
      atkSpdMult *= volleyTier >= 2 ? 1.38 : 1.2;
    }
    if (this.overdrive) atkSpdMult *= 1.45;

    const baseX = this._colToArenaX(cell.c ?? 2);
    const baseY = s.side === 'player' ? ARENA_H - 22 : 22;

    for (let i = 0; i < count; i++) {
      if (this._countSideUnits(s.side) >= MAX_UNITS_PER_SIDE) break;
      const spreadX = (i - (count - 1) / 2) * 18 + (this.rng() - 0.5) * 6;
      const maxHp = Math.round(spec.hp * hpMult);
      this.units.push({
        id: this.nextUnitId++,
        side: s.side,
        isHero: false,
        troopId: spec.id,
        char: spec.char,
        level: tier,
        copies,
        x: Math.max(28, Math.min(ARENA_W - 28, baseX + spreadX)),
        y: baseY + (s.side === 'player' ? -i * 5 : i * 5),
        hp: maxHp,
        maxHp,
        shieldHp: 0,
        atk: Math.round(spec.atk * atkMult),
        range: Math.round(spec.range * buff.rangeMult),
        speed: spec.speed * 1.15 * s.speedMult,
        atkInterval: Math.max(0.32, spec.atkInterval / atkSpdMult),
        atkCd: this.rng() * 0.2,
        ranged: spec.ranged,
        projSpeed: spec.projSpeed || 280,
        radius: spec.radius + (tier - 1) * 0.6,
        color: spec.color,
        walkPhase: this.rng() * Math.PI * 2,
        swingAnim: 0,
        hitFlash: 0,
        slowTimer: 0,
        stunTimer: 0,
        burnTimer: 0,
        burnDmg: 0,
        buffAtkMult: 1,
        buffTimer: 0,
        atkCount: 0,
        revived: false,
      });
      s.stats.troopsSpawned++;
    }
  }

  _spawnHeroFromCell(s, cell) {
    const hero = HERO_MAP[cell.heroId];
    if (!hero) return;
    // 同名武将场内最多同时存在 2 位（升星后可额外上阵），避免卡顿并增强主角存在感
    const existingSame = this.units.filter((u) => u.side === s.side && u.isHero && u.heroId === hero.id && u.hp > 0);
    if (existingSame.length >= 2) {
      // 改为给场内该武将回血 + 狂暴加速 + 充能奥义！
      existingSame[0].hp = Math.min(existingSame[0].maxHp, existingSame[0].hp + Math.round(existingSame[0].maxHp * 0.45));
      existingSame[0].buffAtkMult = Math.max(existingSame[0].buffAtkMult, 1.45);
      existingSame[0].buffTimer = Math.max(existingSame[0].buffTimer, 4.5);
      this._addHeroRage(s.side, hero.id, 28);
      return;
    }
    this._spawnHeroUnit(s, hero, cell.level || 1, cell.c ?? 2, s.cellBuffs.get(`${cell.r},${cell.c}`));
  }

  _spawnEmergencyHero(side, heroId, level = 2) {
    const s = this.sides[side];
    const hero = HERO_MAP[heroId] || HEROES[0];
    this._spawnHeroUnit(s, hero, level, 2, null);
  }

  _spawnHeroUnit(s, hero, tier = 1, col = 2, buff = null) {
    const wCfg = s.heroWeapons[hero.id] || { weaponId: hero.signatureWeapon || 'duanren', level: 1 };
    const wSpec = WEAPON_MAP[wCfg.weaponId];
    const wAtk = getWeaponAtk(wCfg.weaponId, wCfg.level);
    const isExclusive = Boolean(wSpec && wSpec.exclusiveHero === hero.id);
    const starScale = 1 + (tier - 1) * 0.34;
    const lishiTier = this.getBondTier(s.side, 'lishi');
    const lishiMult = lishiTier >= 2 ? 1.35 : lishiTier >= 1 ? 1.18 : 1;

    const maxHp = Math.round(hero.hp * starScale * (buff ? buff.hpMult : 1) * (isExclusive ? 1.16 : 1));
    const atk = Math.round(
      (hero.atk + wAtk * 1.1) *
        starScale *
        s.heroAtkMult *
        lishiMult *
        (buff ? buff.atkMult : 1) *
        (isExclusive ? 1.18 : 1) *
        (this.overdrive ? 1.35 : 1)
    );
    let spdMult = 1;
    if (this.hasBlessing(s.side, 'god_frenzy')) spdMult *= 1.42;
    if (this.overdrive) spdMult *= 1.45;

    const baseX = this._colToArenaX(col);
    const baseY = s.side === 'player' ? ARENA_H - 36 : 36;

    this.units.push({
      id: this.nextUnitId++,
      side: s.side,
      isHero: true,
      heroId: hero.id,
      name: hero.name,
      char: hero.charA,
      level: tier,
      weaponId: wCfg.weaponId,
      weaponName: wSpec ? wSpec.name : '',
      isExclusive,
      x: Math.max(44, Math.min(ARENA_W - 44, baseX)),
      y: baseY,
      hp: maxHp,
      maxHp,
      shieldHp: 0,
      atk,
      range: Math.round(hero.range * (buff ? buff.rangeMult : 1)),
      speed: hero.speed * s.speedMult,
      atkInterval: Math.max(0.28, hero.atkInterval / spdMult),
      atkCd: 0.12,
      ranged: hero.ranged,
      projSpeed: hero.projSpeed || 300,
      radius: 17 + (tier - 1) * 1.2,
      color: hero.color,
      accent: hero.accent,
      walkPhase: 0,
      swingAnim: 0,
      hitFlash: 0,
      slowTimer: 0,
      stunTimer: 0,
      burnTimer: 0,
      burnDmg: 0,
      buffAtkMult: 1,
      buffTimer: 0,
      atkCount: 0,
      revived: false,
    });
    s.stats.heroesSpawned++;
  }

  // 主帧步进（肉鸽三选一弹出期间优雅暂停仿真）
  step(dt) {
    if (this.winner || this.pendingBlessings) return;
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    if (clampedDt <= 0) return;

    this.elapsed += clampedDt;
    this.timeLeft = Math.max(0, this.timeLeft - clampedDt);

    // 3幕战局节奏演进：0-25s 先锋破阵 -> 25-55s 封神降临 -> 55s+ 天劫狂暴
    if (this.elapsed >= OVERDRIVE_TIME && !this.overdrive) {
      this.overdrive = true;
      this.phase = 3;
      this.emit({ type: 'overdrive' });
    } else if (this.elapsed >= 25 && this.phase < 2) {
      this.phase = 2;
      this.emit({ type: 'phaseChange', phase: 2, label: '封神降临 · 灵坛苏醒' });
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - clampedDt);
      if (this.comboTimer === 0) this.comboCount = 0;
    }

    // 1. 双方灵力、神通冷却、羁绊周期技、天命流星雨、兵营/武将出兵与奥义怒气
    for (const sideName of ['player', 'enemy']) {
      const s = this.sides[sideName];
      let regen = s.spiritRegen;
      if (this.getBondTier(sideName, 'chanjiao') >= 1) regen *= 1.3;
      if (this.hasBlessing(sideName, 'spirit_surge')) regen *= 1.45;
      if (this.altarOwner === sideName) regen *= 1.65;
      if (this.overdrive) regen *= 2.0;
      s.spirit = Math.min(s.maxSpirit, s.spirit + regen * clampedDt);

      if (s.killFrenzyTimer > 0) s.killFrenzyTimer = Math.max(0, s.killFrenzyTimer - clampedDt);
      if (s.ultGlobalCd > 0) s.ultGlobalCd = Math.max(0, s.ultGlobalCd - clampedDt);

      for (const art of s.activeArts) {
        if (art.cooldown > 0) art.cooldown = Math.max(0, art.cooldown - clampedDt * (this.overdrive ? 1.35 : 1));
      }

      // 武将奥义怒气自然充能 + 自动释放逻辑（单侧全局 4s 节奏间隔，让每次奥义都震撼难忘）
      const ultRate = sideName === 'enemy' ? 1.35 : 1.95;
      for (const hid of Object.keys(s.heroUlts)) {
        this._addHeroRage(sideName, hid, ultRate * clampedDt);
        if (s.heroUlts[hid].ready && s.ultGlobalCd <= 0 && (sideName === 'enemy' || this.autoUlt)) {
          this.castHeroUltimate(sideName, hid);
        }
      }

      // 阐教金仙 3人羁绊：每 6s 天雷劈击 3 名敌军
      if (this.getBondTier(sideName, 'chanjiao') >= 2) {
        s.skyBoltTimer += clampedDt;
        if (s.skyBoltTimer >= 6.0) {
          s.skyBoltTimer = 0;
          const opp = sideName === 'player' ? 'enemy' : 'player';
          const targets = this.units
            .filter((u) => u.side === opp && u.hp > 0)
            .sort((a, b) => b.hp - a.hp)
            .slice(0, 3);
          const pts = [];
          for (const t of targets) {
            this._damageUnit(t, 140, sideName, true);
            t.stunTimer = Math.max(t.stunTimer, 0.8);
            pts.push({ x: t.x, y: t.y });
          }
          if (pts.length) {
            this.effects.push({ id: this.nextEffectId++, kind: 'thunder_strike', side: sideName, points: pts, timer: 0.9, duration: 0.9 });
            this.emit({ type: 'lightningChain', side: sideName, points: pts });
          }
        }
      }

      // 巾帼仙姿 2人羁绊：每 5s 全军回血 8%
      if (this.getBondTier(sideName, 'jinguo') >= 1) {
        s.jinguoHealTimer += clampedDt;
        if (s.jinguoHealTimer >= 5.0) {
          s.jinguoHealTimer = 0;
          for (const u of this.units) {
            if (u.side === sideName && u.hp > 0) {
              u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.08));
            }
          }
        }
      }

      // 肉鸽天命「天降流星火雨」：每 6.5s 砸落 3 颗陨火
      if (this.hasBlessing(sideName, 'meteor_rain')) {
        s.meteorTimer += clampedDt;
        if (s.meteorTimer >= 6.5) {
          s.meteorTimer = 0;
          const opp = sideName === 'player' ? 'enemy' : 'player';
          const targets = this.units.filter((u) => u.side === opp && u.hp > 0);
          for (let m = 0; m < 3; m++) {
            const pick = targets.length ? targets[Math.floor(this.rng() * targets.length)] : null;
            const mx = pick ? pick.x : 110 + this.rng() * (ARENA_W - 220);
            const my = pick ? pick.y : opp === 'enemy' ? 95 : ARENA_H - 95;
            for (const e of targets) {
              if (Math.hypot(e.x - mx, e.y - my) <= 78) {
                this._damageUnit(e, 160, sideName, true);
                e.burnTimer = Math.max(e.burnTimer, 3.0);
                e.burnDmg = Math.max(e.burnDmg, 20);
              }
            }
            this.effects.push({ id: this.nextEffectId++, kind: 'weapon_burst', side: sideName, x: mx, y: my, color: '#FF7038', radius: 74, timer: 0.8, duration: 0.8 });
            this.emit({ type: 'meteor', side: sideName, x: mx, y: my });
          }
        }
      }

      // 5×3 阵地格出兵
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const cell = s.grid[r][c];
          if (cell.flash > 0) cell.flash = Math.max(0, cell.flash - clampedDt * 2.4);
          if (cell.kind === 'troop') {
            const buff = s.cellBuffs.get(`${r},${c}`);
            const rate = buff ? buff.spawnSpeedMult : 1;
            cell.spawnTimer += clampedDt * rate;
            if (cell.spawnTimer >= cell.spawnInterval) {
              cell.spawnTimer -= cell.spawnInterval;
              this._spawnTroopFromCell(s, cell);
            }
          } else if (cell.kind === 'hero') {
            cell.spawnTimer += clampedDt;
            if (cell.spawnTimer >= cell.spawnInterval) {
              cell.spawnTimer -= cell.spawnInterval;
              this._spawnHeroFromCell(s, cell);
            }
          }
        }
      }
    }

    // 2. 中央「封神灵坛」据点争夺与天威射线
    this._stepAltar(clampedDt);

    // 3. 闯关 Boss 预警技能与半血金盾阶段
    if (this.mode === 'campaign' && this.chapter) {
      this._stepBoss(clampedDt);
    }

    // 4. 敌方 AI 决策与 AI 肉鸽成长
    if (this.enemyAIEnabled) {
      this.stepAI('enemy', clampedDt);
      this.enemyBlessingTimer -= clampedDt;
      if (this.enemyBlessingTimer <= 0 && this.sides.enemy.blessings.length < 2) {
        this.enemyBlessingTimer = 26;
        const choices = rollBlessingChoices(this.sides.enemy.blessings, this.rng);
        if (choices[0]) this.chooseBlessing(choices[0].id, 'enemy');
      }
    }

    // 5. 特效、单位战斗与弹道
    this._stepEffects(clampedDt);
    this._stepUnits(clampedDt);
    this._stepProjectiles(clampedDt);

    // 6. 伤害飘字与实时掉落
    for (let i = this.damageNums.length - 1; i >= 0; i--) {
      const d = this.damageNums[i];
      d.timer -= clampedDt;
      d.y -= 28 * clampedDt;
      if (d.timer <= 0) this.damageNums.splice(i, 1);
    }
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const ld = this.lootDrops[i];
      ld.timer -= clampedDt;
      ld.y -= 15 * clampedDt;
      if (ld.timer <= 0) this.lootDrops.splice(i, 1);
    }

    // 7. 死亡结算（含李氏莲花重生、金钟爆盾、殷商杀戮狂热、连斩、击杀天命里程碑）
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      if (u.hp > 0) continue;

      // 李氏神威 3人羁绊：武将濒死触发【莲花重生】！
      if (u.isHero && !u.revived && this.getBondTier(u.side, 'lishi') >= 2) {
        u.revived = true;
        u.hp = Math.round(u.maxHp * 0.55);
        this.effects.push({ id: this.nextEffectId++, kind: 'ult_fire_vortex', side: u.side, x: u.x, y: u.y, radius: 95, timer: 0.9, duration: 0.9 });
        this.emit({ type: 'revive', side: u.side, heroName: u.name, x: u.x, y: u.y });
        continue;
      }

      // 金钟反伤爆盾：阵亡炸裂 130 范围真伤
      if (!u.ranged && this.hasBlessing(u.side, 'lotus_shield')) {
        const opp = u.side === 'player' ? 'enemy' : 'player';
        for (const e of this.units) {
          if (e.side === opp && e.hp > 0 && Math.hypot(e.x - u.x, e.y - u.y) <= 78) {
            this._damageUnit(e, 130, u.side, true);
          }
        }
        this.effects.push({ id: this.nextEffectId++, kind: 'weapon_burst', side: u.side, x: u.x, y: u.y, color: '#F5C445', radius: 74, timer: 0.65, duration: 0.65 });
      }

      const killerSide = u.side === 'enemy' ? 'player' : 'enemy';
      // 殷商铁骑 3人羁绊：击杀触发 4 秒全军狂热
      if (this.getBondTier(killerSide, 'yinshang') >= 2) {
        this.sides[killerSide].killFrenzyTimer = 4.0;
      }
      // 击杀为己方所有上阵武将注入怒气
      for (const hid of Object.keys(this.sides[killerSide].heroUlts)) {
        this._addHeroRage(killerSide, hid, u.isHero ? 7 : 1.6);
      }

      if (u.side === 'enemy') {
        this.playerKills++;
        this.comboCount++;
        this.comboTimer = 3.8;
        if (this.collectedLoot.length < MAX_LIVE_LOOT_DROPS) {
          const dropChance = u.isHero ? 0.65 : 0.08;
          if (this.rng() < dropChance) {
            const w = rollWeaponDrop(this.rng, u.isHero);
            this.collectedLoot.push(w.id);
            this.lootDrops.push({
              id: this.nextLootId++,
              weaponId: w.id,
              name: w.name,
              rarity: w.rarity,
              x: Math.max(54, Math.min(ARENA_W - 54, u.x)),
              y: Math.max(36, Math.min(ARENA_H - 36, u.y)),
              timer: 2.2,
              duration: 2.2,
            });
            this.emit({ type: 'loot', weaponId: w.id, name: w.name, rarity: w.rarity });
          }
        }
      }

      this.emit({ type: 'death', side: u.side, x: u.x, y: u.y, isHero: u.isHero });
      this.units.splice(i, 1);
    }

    // 检查玩家破敌里程碑 -> 弹出「封神天命 · 三选一」
    for (const ms of KILL_BLESSING_MILESTONES) {
      if (this.playerKills >= ms && !this.triggeredMilestones.has(ms)) {
        this.triggeredMilestones.add(ms);
        this._triggerPlayerBlessingDraft(`破敌 ${ms} 名 · 封神天命`);
        break;
      }
    }

    // 玩家主营残血 <= 35% 开放绝境天兵救援
    if (!this.crisisRescueUsed && this.sides.player.hp > 0 && this.sides.player.hp <= this.sides.player.maxHp * 0.35) {
      this.crisisRescueAvailable = true;
    }

    // 8. 胜负判定
    if (this.sides.enemy.hp <= 0) {
      this.sides.enemy.hp = 0;
      this.winner = 'player';
      this.emit({ type: 'gameover', winner: 'player', reason: 'base_destroyed' });
    } else if (this.sides.player.hp <= 0) {
      this.sides.player.hp = 0;
      this.winner = 'enemy';
      this.emit({ type: 'gameover', winner: 'enemy', reason: 'base_destroyed' });
    } else if (this.timeLeft <= 0) {
      this.winner = this.sides.player.hp >= this.sides.enemy.hp ? 'player' : 'enemy';
      this.emit({ type: 'gameover', winner: this.winner, reason: 'timeout' });
    }
  }

  _stepAltar(dt) {
    const ax = ARENA_W / 2;
    const ay = ARENA_H / 2;
    let pWeight = 0;
    let eWeight = 0;
    for (const u of this.units) {
      if (u.hp <= 0) continue;
      if (Math.hypot(u.x - ax, u.y - ay) <= 95) {
        const w = u.isHero ? 2.4 : 1.0;
        if (u.side === 'player') pWeight += w;
        else eWeight += w;
      }
    }

    const diff = pWeight - eWeight;
    if (Math.abs(diff) > 0.1) {
      const capSpeed = (diff > 0 && this.hasBlessing('player', 'altar_dominion') ? 28 : 15) * Math.min(3, Math.abs(diff));
      this.altarControl = Math.max(-100, Math.min(100, this.altarControl + Math.sign(diff) * capSpeed * dt));
    }

    const prevOwner = this.altarOwner;
    if (this.altarControl >= 60) this.altarOwner = 'player';
    else if (this.altarControl <= -60) this.altarOwner = 'enemy';
    else if (Math.abs(this.altarControl) < 20) this.altarOwner = null;

    if (this.altarOwner && this.altarOwner !== prevOwner) {
      this.emit({ type: 'altarCapture', side: this.altarOwner });
      if (this.altarOwner === 'player' && !this.altarFirstCaptureAwarded) {
        this.altarFirstCaptureAwarded = true;
        this._triggerPlayerBlessingDraft('占领封神灵坛 · 天命赐福');
      }
    }

    // 占领灵坛周期性发射天威神光轰击敌军
    if (this.altarOwner) {
      this.altarBeamTimer += dt;
      const interval = this.hasBlessing(this.altarOwner, 'altar_dominion') ? 2.0 : 4.2;
      if (this.altarBeamTimer >= interval) {
        this.altarBeamTimer = 0;
        const opp = this.altarOwner === 'player' ? 'enemy' : 'player';
        const target = this.units.find((u) => u.side === opp && u.hp > 0);
        const dmg = this.hasBlessing(this.altarOwner, 'altar_dominion') ? 135 : 85;
        if (target) {
          this._damageUnit(target, dmg, this.altarOwner, true);
          this.effects.push({ id: this.nextEffectId++, kind: 'thunder_strike', side: this.altarOwner, points: [{ x: target.x, y: target.y }], timer: 0.65, duration: 0.65 });
        } else {
          this._damageBase(opp, Math.round(dmg * 0.7), this.altarOwner);
        }
      }
    }
  }

  _stepBoss(dt) {
    const ch = this.chapter;
    const e = this.sides.enemy;

    // Boss 50% 血量开启护体仙盾阶段
    if (!e.bossPhaseShieldUsed && e.hp > 0 && e.hp <= e.maxHp * 0.52) {
      e.bossPhaseShieldUsed = true;
      e.bossShieldHp = Math.round(e.maxHp * 0.14);
      this.emit({ type: 'bossPhase', bossName: ch.bossName, shieldHp: e.bossShieldHp });
    }

    // Boss 预警红圈技能调度
    e.bossSkillTimer -= dt;
    if (e.bossSkillTimer <= 0 && e.hp > 0) {
      e.bossSkillTimer = Math.max(4.8, ch.bossSkillInterval * (this.overdrive ? 0.75 : 1));
      const pUnits = this.units.filter((u) => u.side === 'player' && u.hp > 0);
      const count = ch.bossSkillKind === 'sea_pearls' || ch.bossSkillKind === 'four_swords' ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const anchor = pUnits.length ? pUnits[Math.floor(this.rng() * pUnits.length)] : null;
        const tx = anchor ? Math.max(70, Math.min(ARENA_W - 70, anchor.x + (k - 0.5) * 40)) : 120 + k * 220;
        const ty = anchor ? Math.max(90, Math.min(ARENA_H - 70, anchor.y)) : ARENA_H * 0.56;
        this.telegraphs.push({
          id: this.nextTelegraphId++,
          x: tx,
          y: ty,
          radius: ch.bossSkillRadius,
          skillName: ch.bossSkillName,
          dmg: ch.bossSkillDmg,
          color: ch.bossAccent || '#FF5858',
          timer: 1.65,
          duration: 1.65,
        });
      }
      this.emit({ type: 'bossWarn', bossName: ch.bossName, skillName: ch.bossSkillName });
    }

    // 推进所有红圈预警，归零时轰爆！
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.timer -= dt;
      if (tg.timer <= 0) {
        for (const u of this.units) {
          if (u.side === 'player' && u.hp > 0 && Math.hypot(u.x - tg.x, u.y - tg.y) <= tg.radius) {
            this._damageUnit(u, tg.dmg, 'enemy', true);
            u.stunTimer = Math.max(u.stunTimer, 0.7);
          }
        }
        this.effects.push({ id: this.nextEffectId++, kind: 'ult_fire_vortex', side: 'enemy', x: tg.x, y: tg.y, radius: tg.radius, timer: 0.9, duration: 0.9 });
        this.emit({ type: 'bossSlam', x: tg.x, y: tg.y, radius: tg.radius, color: tg.color });
        this.telegraphs.splice(i, 1);
      }
    }
  }

  // 智能 AI（支持双边仿真与流畅对手节奏）
  stepAI(side, dt) {
    if (this.winner) return;
    if (side === 'player' && this.pendingBlessings) {
      const pick = this.pendingBlessings.choices[0];
      if (pick) this.chooseBlessing(pick.id, 'player');
      return;
    }
    const s = this.sides[side];
    s.aiTimer -= dt;
    if (s.aiTimer > 0) return;
    const diff = side === 'enemy' ? this.aiDifficulty : 1.05;
    s.aiTimer = Math.max(0.45, (1.15 / diff) + this.rng() * 0.45);

    // 0. 有就绪奥义时优先释放封神奥义
    if (s.ultGlobalCd <= 0) {
      for (const hid of Object.keys(s.heroUlts)) {
        if (s.heroUlts[hid].ready) {
          this.castHeroUltimate(side, hid);
          return;
        }
      }
    }

    // 1. 优先手牌自动上阵 / 合成
    for (let i = 0; i < 5; i++) {
      if (s.tray[i]) {
        const res = this.smartDeployTray(side, i);
        if (res.ok) return;
      }
    }

    // 2. 自动尝试一键合成
    const merged = this.autoMergeAll(side);
    if (merged.ok) return;

    // 3. 灵力足够时召唤刷新
    if (s.spirit >= this.getSummonCost(side)) {
      this.summon(side);
      return;
    }

    // 4. 释放冷却完毕的主动神通
    for (const slot of s.activeArts) {
      if (slot.cooldown <= 0 && this.units.some((u) => u.side !== side && u.hp > 0)) {
        this.castDivineArt(side, slot.artId);
        return;
      }
    }
  }

  _stepEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.timer -= dt;
      if (ef.kind === 'bamboo_scroll') {
        if (ef.delay > 0) {
          ef.delay -= dt;
          continue;
        }
        ef.y += ef.dir * ef.speed * dt;
        const opp = ef.side === 'player' ? 'enemy' : 'player';
        for (const u of this.units) {
          if (u.side === opp && !ef.hitIds.has(u.id) && Math.abs(u.y - ef.y) < 34) {
            ef.hitIds.add(u.id);
            this._damageUnit(u, 115, ef.side, true);
            u.y = Math.max(18, Math.min(ARENA_H - 18, u.y + ef.dir * 65));
          }
        }
      }
      if (ef.timer <= 0) this.effects.splice(i, 1);
    }
  }

  _stepUnits(dt) {
    // 友军轻度分离，避免完全叠成一团
    for (let i = 0; i < this.units.length; i++) {
      const a = this.units[i];
      if (a.hp <= 0) continue;
      for (let j = i + 1; j < this.units.length; j++) {
        const b = this.units[j];
        if (b.hp <= 0 || a.side !== b.side) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = (a.radius + b.radius) * 1.08;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.01 && d2 < minDist * minDist) {
          const d = Math.sqrt(d2);
          const push = (minDist - d) * 0.35;
          const nx = dx / d;
          a.x = Math.max(24, Math.min(ARENA_W - 24, a.x - nx * push));
          b.x = Math.max(24, Math.min(ARENA_W - 24, b.x + nx * push));
        }
      }
    }

    for (const u of this.units) {
      if (u.hp <= 0) continue;
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 5);
      if (u.swingAnim > 0) u.swingAnim = Math.max(0, u.swingAnim - dt * 4.5);
      if (u.slowTimer > 0) u.slowTimer = Math.max(0, u.slowTimer - dt);
      if (u.buffTimer > 0) {
        u.buffTimer = Math.max(0, u.buffTimer - dt);
        if (u.buffTimer <= 0) u.buffAtkMult = 1;
      }
      if (u.burnTimer > 0) {
        u.burnTimer = Math.max(0, u.burnTimer - dt);
        u.hp -= u.burnDmg * dt;
        if (u.hp <= 0) continue;
      }
      if (u.stunTimer > 0) {
        u.stunTimer = Math.max(0, u.stunTimer - dt);
        continue;
      }

      const frenzyRate = this.sides[u.side].killFrenzyTimer > 0 ? 1.28 : 1;
      if (u.atkCd > 0) u.atkCd = Math.max(0, u.atkCd - dt * frenzyRate);

      const oppSide = u.side === 'player' ? 'enemy' : 'player';
      const forwardDir = u.side === 'player' ? -1 : 1;
      const oppBaseY = u.side === 'player' ? 14 : ARENA_H - 14;

      let target = null;
      let bestDist = Infinity;
      for (const other of this.units) {
        if (other.side !== oppSide || other.hp <= 0) continue;
        const d = Math.hypot(other.x - u.x, other.y - u.y);
        if (d < bestDist) {
          bestDist = d;
          target = other;
        }
      }

      const distToBase = Math.abs(u.y - oppBaseY);
      const effectiveRange = u.range + (target ? target.radius * 0.65 : 0);
      const attackBase = distToBase <= u.range + 22 && (!target || bestDist > u.range + 30);

      if (attackBase) {
        if (u.atkCd <= 0) {
          u.atkCd = u.atkInterval;
          u.swingAnim = 1;
          const dmg = Math.round(u.atk * u.buffAtkMult * (u.isHero ? 1.4 : 1.05));
          if (u.ranged) {
            this._fireProjectile(u, Math.max(120, Math.min(ARENA_W - 120, u.x)), oppBaseY, null, oppSide, dmg);
          } else {
            this._damageBase(oppSide, dmg, u.side);
          }
          if (u.isHero) this._onHeroAttack(u, null, oppSide);
        }
      } else if (target && bestDist <= effectiveRange) {
        if (u.atkCd <= 0) {
          u.atkCd = u.atkInterval;
          u.swingAnim = 1;
          let dmg = Math.round(u.atk * u.buffAtkMult);

          // 暴击与斩杀判定
          let critChance = u.isHero || u.level >= 3 ? 0.24 : 0.14;
          if (this.getBondTier(u.side, 'yinshang') >= 1) critChance += 0.22;
          if (this.hasBlessing(u.side, 'crit_nova')) critChance += 0.26;

          let isCrit = this.rng() < critChance;
          let critMult = 1.48;
          if (this.getBondTier(u.side, 'yinshang') >= 1) critMult += 0.3;
          if (this.getBondTier(u.side, 'volley') >= 1 && (u.troopId === 'archer' || u.troopId === 'spear')) critMult += 0.22;

          // 肉鸽「诛仙斩杀剑气」：低于 38% 血量必暴斩杀
          if (this.hasBlessing(u.side, 'execute_blade') && target.hp <= target.maxHp * 0.38) {
            isCrit = true;
            critMult = Math.max(critMult, 1.85);
          }

          const finalDmg = isCrit ? Math.round(dmg * critMult) : dmg;

          if (u.ranged) {
            this._fireProjectile(u, target.x, target.y, target.id, null, finalDmg, isCrit);
            // 肉鸽「冰封万箭齐发」或 4营神射：额外齐射侧翼箭矢！
            const extraArrows =
              (this.hasBlessing(u.side, 'frost_volley') ? 2 : 0) +
              (this.getBondTier(u.side, 'volley') >= 2 && u.troopId === 'archer' ? 1 : 0);
            if (extraArrows > 0) {
              const others = this.units
                .filter((e) => e.side === oppSide && e.hp > 0 && e.id !== target.id)
                .slice(0, extraArrows);
              for (const o of others) {
                this._fireProjectile(u, o.x, o.y, o.id, null, Math.round(finalDmg * 0.72), false, this.hasBlessing(u.side, 'frost_volley'));
              }
            }
          } else {
            this._applyHitEffects(u, target, finalDmg, isCrit);
          }

          if (u.isHero) this._onHeroAttack(u, target, oppSide);
        }
      } else {
        const moveSpd =
          u.speed *
          (u.slowTimer > 0 ? 0.55 : 1) *
          (this.sides[u.side].killFrenzyTimer > 0 ? 1.2 : 1);
        let vx = 0;
        let vy = forwardDir;
        if (target && bestDist < 195) {
          const dx = target.x - u.x;
          const dy = target.y - u.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          vx = dx / len;
          vy = dy / len;
        } else {
          // 轻微向中央封神灵坛或左右双桥聚拢，引导精彩团战
          const laneTargetX = u.x < 170 ? 110 : u.x > 310 ? 370 : ARENA_W / 2;
          vx = Math.max(-0.35, Math.min(0.35, (laneTargetX - u.x) * 0.004));
        }
        u.x = Math.max(24, Math.min(ARENA_W - 24, u.x + vx * moveSpd * dt));
        u.y = Math.max(14, Math.min(ARENA_H - 14, u.y + vy * moveSpd * dt));
        u.walkPhase += dt * (moveSpd * 0.24);
      }
    }
  }

  _fireProjectile(u, tx, ty, targetId, targetBase, dmg, isCrit = false, isFrost = false) {
    const frost = isFrost || (u.ranged && this.hasBlessing(u.side, 'frost_volley'));
    this.projectiles.push({
      id: this.nextProjId++,
      side: u.side,
      sourceUnitId: u.id,
      fromHero: u.isHero,
      color: frost ? '#78EEFF' : u.isHero ? u.accent || '#FFE066' : u.side === 'player' ? '#7CE8FF' : '#FF7B6B',
      x: u.x,
      y: u.y,
      tx,
      ty,
      targetId,
      targetBase,
      speed: u.projSpeed,
      dmg: frost ? Math.round(dmg * 1.2) : dmg,
      isCrit,
      isFrost: frost,
      bouncesLeft: this.getBondTier(u.side, 'jinguo') >= 1 ? 1 : 0,
    });
    this.emit({ type: 'arrow', side: u.side });
  }

  _applyHitEffects(attacker, target, dmg, isCrit) {
    this._damageUnit(target, dmg, attacker.side, isCrit);

    // 嗜血汲取
    if (this.hasBlessing(attacker.side, 'vampiric_sash')) {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(dmg * 0.24));
    }
    // 李氏莲火灼烧
    if (this.getBondTier(attacker.side, 'lishi') >= 1) {
      target.burnTimer = Math.max(target.burnTimer, 3.0);
      target.burnDmg = Math.max(target.burnDmg, 18);
    }
    // 暴击星火连爆
    if (isCrit && this.hasBlessing(attacker.side, 'crit_nova')) {
      for (const e of this.units) {
        if (e.side === target.side && e.hp > 0 && e.id !== target.id && Math.hypot(e.x - target.x, e.y - target.y) <= 72) {
          this._damageUnit(e, 85, attacker.side, false);
        }
      }
      this.emit({ type: 'critNova', x: target.x, y: target.y });
    }
    // 铁壁/金钟反伤
    if (!attacker.ranged && !target.ranged) {
      let reflect = 0;
      const vt = this.getBondTier(target.side, 'vanguard');
      if (vt >= 2) reflect += 0.3;
      else if (vt >= 1) reflect += 0.18;
      if (this.hasBlessing(target.side, 'lotus_shield')) reflect += 0.35;
      if (reflect > 0) {
        attacker.hp -= Math.round(dmg * reflect);
      }
    }

    if (isCrit || attacker.isHero) {
      this.emit({
        type: 'slash',
        side: attacker.side,
        x: target.x,
        y: target.y,
        color: isCrit ? '#FFE066' : attacker.accent || '#7CE8FF',
        radius: attacker.isHero ? 36 : 24,
        isCrit,
      });
    }
    if (isCrit && attacker.side === 'player') {
      this.emit({ type: 'crit', side: attacker.side, x: target.x, y: target.y, dmg });
    }
  }

  _onHeroAttack(heroUnit, primaryTarget, oppSide) {
    heroUnit.atkCount++;
    // 每次武将攻击注入奥义怒气
    this._addHeroRage(heroUnit.side, heroUnit.heroId, 6.5);

    const cx = primaryTarget ? primaryTarget.x : heroUnit.x;
    const cy = primaryTarget ? primaryTarget.y : heroUnit.y + (heroUnit.side === 'player' ? -28 : 28);
    const enemies = this.units.filter((u) => u.side === oppSide && u.hp > 0);

    // 肉鸽「三昧真火分裂」：武将攻击必溅射 2 道烈焰火球！
    if (this.hasBlessing(heroUnit.side, 'fire_split') && enemies.length > 0) {
      const targets = enemies.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)).slice(0, 2);
      for (const t of targets) {
        this._damageUnit(t, Math.round(heroUnit.atk * 0.65), heroUnit.side, false);
        t.burnTimer = Math.max(t.burnTimer, 3.2);
        t.burnDmg = Math.max(t.burnDmg, 24);
      }
    }

    // 肉鸽「九霄连锁天雷」：武将每 3 次攻击必引 5 连锁神雷！
    if (this.hasBlessing(heroUnit.side, 'chain_thunder') && heroUnit.atkCount % 3 === 0 && enemies.length > 0) {
      const targets = enemies.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)).slice(0, 5);
      const pts = [{ x: heroUnit.x, y: heroUnit.y }];
      for (const t of targets) {
        this._damageUnit(t, 120, heroUnit.side, true);
        t.stunTimer = Math.max(t.stunTimer, 0.7);
        pts.push({ x: t.x, y: t.y });
      }
      this.emit({ type: 'lightningChain', side: heroUnit.side, points: pts });
    }

    // 传说/史诗神兵周期特技（每 3~5 次攻击高频率触发，彻底告别无存在感！）
    const weapon = WEAPON_MAP[heroUnit.weaponId];
    if (!weapon || !weapon.triggerEvery || weapon.triggerEvery <= 0) return;
    const freq = Math.max(3, weapon.triggerEvery - 3);
    if (heroUnit.atkCount % freq !== 0) return;

    const s = this.sides[heroUnit.side];
    const isExclusive = weapon.exclusiveHero === heroUnit.heroId;
    s.stats.weaponProcs++;
    if (isExclusive) s.stats.exclusiveProcs++;
    if (heroUnit.side === 'player') s.lastWeaponCallout = weapon.name;

    const skillDmg = Math.round((heroUnit.atk * 1.35 + 26) * (isExclusive ? 1.38 : 1));
    const type = weapon.effectType || 'cleave';

    if (type === 'fire_burn' || type === 'orb_nova') {
      const rad = isExclusive ? 120 : 90;
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= rad) {
          this._damageUnit(e, skillDmg, heroUnit.side, true);
          e.burnTimer = Math.max(e.burnTimer, 4.0);
          e.burnDmg = Math.max(e.burnDmg, 24);
        }
      }
    } else if (type === 'chain_lightning') {
      const targets = enemies.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)).slice(0, isExclusive ? 7 : 4);
      const pts = [{ x: heroUnit.x, y: heroUnit.y }];
      for (const e of targets) {
        this._damageUnit(e, skillDmg, heroUnit.side, true);
        if (isExclusive) e.stunTimer = Math.max(e.stunTimer, 1.0);
        pts.push({ x: e.x, y: e.y });
      }
      if (pts.length > 1) this.emit({ type: 'lightningChain', side: heroUnit.side, points: pts });
    } else if (type === 'god_smite' || type === 'meteor_slam' || type === 'pillar_stun') {
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 105) {
          this._damageUnit(e, skillDmg, heroUnit.side, true);
          e.stunTimer = Math.max(e.stunTimer, 1.1);
        }
      }
      if (isExclusive && type === 'god_smite') this._damageBase(oppSide, Math.round(skillDmg * 0.75), heroUnit.side);
    } else if (type === 'frost_net') {
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 118) {
          this._damageUnit(e, Math.round(skillDmg * 0.85), heroUnit.side, true);
          e.slowTimer = Math.max(e.slowTimer, 3.5);
        }
      }
      if (isExclusive) {
        for (const a of this.units) {
          if (a.side === heroUnit.side && Math.hypot(a.x - heroUnit.x, a.y - heroUnit.y) <= 110) {
            a.hp = Math.min(a.maxHp, a.hp + 75);
          }
        }
      }
    } else {
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 100) {
          this._damageUnit(e, skillDmg, heroUnit.side, true);
        }
      }
    }

    this.effects.push({
      id: this.nextEffectId++,
      kind: 'weapon_burst',
      side: heroUnit.side,
      x: cx,
      y: cy,
      color: heroUnit.accent || '#FFE066',
      radius: isExclusive ? 88 : 66,
      timer: 0.65,
      duration: 0.65,
    });
    this.emit({ type: 'weaponProc', side: heroUnit.side, weaponName: weapon.name, isExclusive, x: cx, y: cy, color: heroUnit.accent });
  }

  _stepProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      let target = null;
      if (p.targetId) {
        target = this.units.find((u) => u.id === p.targetId && u.hp > 0);
        if (target) {
          p.tx = target.x;
          p.ty = target.y;
        }
      }
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const d = Math.hypot(dx, dy);
      const stepDist = p.speed * dt;
      if (d <= stepDist + 6) {
        if (p.targetBase) {
          this._damageBase(p.targetBase, p.dmg, p.side);
        } else if (target) {
          this._damageUnit(target, p.dmg, p.side, p.isCrit);
          if (p.isFrost) target.slowTimer = Math.max(target.slowTimer, 2.5);
          if (this.hasBlessing(p.side, 'fire_split')) {
            target.burnTimer = Math.max(target.burnTimer, 2.8);
            target.burnDmg = Math.max(target.burnDmg, 20);
          }
          // 巾帼仙姿弹射
          if (p.bouncesLeft > 0) {
            const next = this.units.find(
              (u) => u.side === target.side && u.hp > 0 && u.id !== target.id && Math.hypot(u.x - target.x, u.y - target.y) <= 130
            );
            if (next) {
              p.bouncesLeft--;
              p.targetId = next.id;
              p.x = target.x;
              p.y = target.y;
              p.tx = next.x;
              p.ty = next.y;
              p.dmg = Math.round(p.dmg * 0.78);
              continue;
            }
          }
        }
        this.projectiles.splice(i, 1);
      } else {
        p.x += (dx / d) * stepDist;
        p.y += (dy / d) * stepDist;
      }
    }
  }

  _damageUnit(unit, amount, attackerSide, crit = false) {
    if (unit.hp <= 0) return;
    let rem = Math.max(1, Math.round(amount));
    if (unit.shieldHp > 0) {
      const absorb = Math.min(unit.shieldHp, rem);
      unit.shieldHp -= absorb;
      rem -= absorb;
    }
    unit.hp -= rem;
    unit.hitFlash = 1;
    if (this.damageNums.length < 30) {
      this.damageNums.push({
        x: unit.x + (this.rng() - 0.5) * 14,
        y: unit.y - 14,
        val: Math.max(1, Math.round(amount)),
        crit,
        side: attackerSide,
        timer: crit ? 0.85 : 0.55,
        duration: crit ? 0.85 : 0.55,
      });
    }
  }

  _damageBase(targetSide, amount, attackerSide) {
    const target = this.sides[targetSide];
    let dmg = Math.max(1, Math.round(amount));
    if (target.bossShieldHp > 0) {
      const absorb = Math.min(target.bossShieldHp, dmg);
      target.bossShieldHp -= absorb;
      dmg -= absorb;
    }
    target.hp = Math.max(0, target.hp - dmg);
    this.sides[attackerSide].stats.damageToBase += dmg;
    if (this.damageNums.length < 30) {
      this.damageNums.push({
        x: ARENA_W / 2 + (this.rng() - 0.5) * 90,
        y: targetSide === 'enemy' ? 22 : ARENA_H - 22,
        val: dmg,
        crit: true,
        side: attackerSide,
        timer: 0.8,
        duration: 0.8,
      });
    }
  }
}
