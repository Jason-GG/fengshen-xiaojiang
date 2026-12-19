// 封神小将 · 纯战斗仿真引擎（7×4 可扩张阵地 · 棋子拖移/交换/累计合并/回备战槽 · 横向2×1双字封神合体）
import {
  W,
  GRID_COLS,
  GRID_ROWS,
  BASE_MAX_HP,
  MATCH_DURATION,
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
  getTroopPower,
} from './config.js';
import { getWeaponAtk, rollWeaponDrop } from './meta.js';

export const ARENA_W = W;
export const ARENA_H = 420; // 归一化战场高度：y=0 为敌营前线，y=420 为我营前线
const MAX_UNITS_PER_SIDE = 64;
const MAX_LIVE_LOOT_DROPS = 4;

// 无序配对校验（用于检查手牌/棋盘是否存在潜在合体伙伴，兼容 哪/金/木 + 吒）
export function resolveHeroFusion(partA, partB) {
  if (!partA || !partB) return null;
  if (partA.heroId === partB.heroId && partA.half && partB.half && partA.half !== partB.half) {
    return HERO_MAP[partA.heroId] || null;
  }
  const c1 = partA.char;
  const c2 = partB.char;
  if (!c1 || !c2 || c1 === c2) return null;
  for (const h of HEROES) {
    if ((c1 === h.charA && c2 === h.charB) || (c1 === h.charB && c2 === h.charA)) {
      return h;
    }
  }
  return null;
}

// 严格从左到右横向 2×1 配对校验（左格 charA + 右格 charB）
export function resolveOrderedHeroFusion(leftPart, rightPart) {
  if (!leftPart || !rightPart) return null;
  const c1 = leftPart.char;
  const c2 = rightPart.char;
  if (!c1 || !c2 || c1 === c2) return null;
  for (const h of HEROES) {
    if (c1 === h.charA && c2 === h.charB) {
      return h;
    }
  }
  return null;
}

function makeCell(r, c, unlocked, isCampfire = false) {
  return {
    r,
    c,
    unlocked,
    kind: isCampfire ? 'campfire' : 'empty',
    troopId: null,
    copies: 0,
    level: 0,
    spawnTimer: 0,
    spawnInterval: 0,
    heroId: null,
    half: null,
    char: null,
    partnerR: -1,
    partnerC: -1,
    isPrimary: false,
    compact: false,
    flash: 0,
  };
}

function clearCellContent(cell) {
  cell.kind = 'empty';
  cell.troopId = null;
  cell.copies = 0;
  cell.level = 0;
  cell.spawnTimer = 0;
  cell.spawnInterval = 0;
  cell.heroId = null;
  cell.half = null;
  cell.char = null;
  cell.partnerR = -1;
  cell.partnerC = -1;
  cell.isPrimary = false;
  cell.compact = false;
}

function snapshotCellContent(cell) {
  return {
    kind: cell.kind,
    troopId: cell.troopId,
    copies: cell.copies,
    level: cell.level,
    spawnTimer: cell.spawnTimer,
    spawnInterval: cell.spawnInterval,
    heroId: cell.heroId,
    half: cell.half,
    char: cell.char,
    partnerR: cell.partnerR,
    partnerC: cell.partnerC,
    isPrimary: cell.isPrimary,
    compact: cell.compact,
  };
}

function restoreCellContent(cell, snap) {
  cell.kind = snap.kind;
  cell.troopId = snap.troopId;
  cell.copies = snap.copies;
  cell.level = snap.level;
  cell.spawnTimer = snap.spawnTimer;
  cell.spawnInterval = snap.spawnInterval;
  cell.heroId = snap.heroId;
  cell.half = snap.half;
  cell.char = snap.char;
  cell.partnerR = snap.partnerR;
  cell.partnerC = snap.partnerC;
  cell.isPrimary = snap.isPrimary;
  cell.compact = snap.compact;
}

function cellToTrayItem(cell) {
  if (cell.kind === 'troop') {
    const copies = Math.max(1, cell.copies || 1);
    return {
      kind: 'troop',
      troopId: cell.troopId,
      copies,
      level: getTroopTierByCopies(copies),
    };
  }
  if (cell.kind === 'heroPart') {
    return {
      kind: 'heroPart',
      heroId: cell.heroId,
      half: cell.half,
      char: cell.char,
    };
  }
  return null;
}

function createInitialGrid(side) {
  const grid = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    const row = [];
    for (let c = 0; c < GRID_COLS; c++) {
      // 7×4 阵地：初始居中 3×2 解锁（c=2..4；玩家 r=2..3，敌方 r=0..1）
      const unlocked =
        c >= 2 && c <= 4 && (side === 'player' ? r >= 2 && r <= 3 : r >= 0 && r <= 1);
      // 篝火位于初始 3×2 面向战场的前排正中：玩家 (2,3)，敌方 (1,3)
      const isCampfire = unlocked && c === 3 && (side === 'player' ? r === 2 : r === 1);
      row.push(makeCell(r, c, unlocked, isCampfire));
    }
    grid.push(row);
  }
  return grid;
}

function buildDefaultHeroWeapons(save, isEnemy, rng) {
  const map = {};
  if (!isEnemy && save) {
    for (const h of HEROES) {
      const wid = (save.heroLoadout && save.heroLoadout[h.id]) || 'duanren';
      const rec = save.weapons && save.weapons[wid];
      map[h.id] = { weaponId: wid, level: rec ? rec.level : 1 };
    }
  } else {
    const pool = ['jinggangqiang', 'zhanmadao', 'liuyegong', 'lihuaqiang', 'chuanyungong', 'moyejian', 'fantianyin'];
    for (const h of HEROES) {
      const useSig = rng() < 0.25;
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

  const maxHp = BASE_MAX_HP + (hasHpBuff ? 600 : 0);
  const startSpirit = (opts.startSpirit ?? 1) + (hasStartSpirit ? 10 : 0);
  const spiritRegen = BASE_SPIRIT_REGEN * (hasSpiritRegen ? 1.25 : 1);

  const activeArts = (opts.activeArts || [])
    .filter((id) => DIVINE_ART_MAP[id] && DIVINE_ART_MAP[id].type === 'active')
    .slice(0, 5)
    .map((id) => ({
      artId: id,
      cooldown: Math.min(8, DIVINE_ART_MAP[id].cooldown * 0.25),
      maxCooldown: DIVINE_ART_MAP[id].cooldown,
    }));

  // 初始手牌（对齐参考视频开局：2 铁锹 + 2 弓 + 1 盾，开局即可扩地与初次合并）
  const tray = [
    { kind: 'shovel' },
    { kind: 'shovel' },
    { kind: 'troop', troopId: 'archer', copies: 1, level: 1 },
    { kind: 'troop', troopId: 'archer', copies: 1, level: 1 },
    { kind: 'troop', troopId: 'shield', copies: 1, level: 1 },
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
    heroWeapons: buildDefaultHeroWeapons(opts.save, side === 'enemy', rng),
    activeArts,
    passiveArts: passives,
    speedMult: hasSpeedBuff ? 1.2 : 1,
    heroAtkMult: hasHeroBlessing ? 1.2 : 1,
    spawnSpeedMult: hasHeroBlessing ? 1.12 : 1,
    lastWeaponCallout: null,
    aiTimer: 0.7,
    commander: {
      x: ARENA_W / 2,
      y: side === 'player' ? ARENA_H * 0.56 : ARENA_H * 0.44,
      dir: side === 'player' ? 1 : -1,
      patrol: false,
      speech: side === 'player' ? '封神破阵！' : '来者何人！',
      speechTimer: 2.6,
      phase: 0,
    },
    stats: {
      expansions: 0,
      merges: 0,
      swaps: 0,
      benches: 0,
      fusions: 0,
      troopsSpawned: 0,
      heroesSpawned: 0,
      weaponProcs: 0,
      exclusiveProcs: 0,
      spellsCast: 0,
      damageToBase: 0,
    },
  };
}

export class BattleEngine {
  constructor(options = {}) {
    this.rng = options.rng || Math.random;
    this.elapsed = 0;
    this.timeLeft = MATCH_DURATION;
    this.winner = null;
    this.nextUnitId = 1;
    this.nextProjId = 1;
    this.nextEffectId = 1;
    this.nextLootId = 1;

    const save = options.save || null;
    const playerPassives = options.playerPassives ?? (save ? save.equippedPassive : []);
    const playerActives = options.playerActives ?? (save ? save.equippedActive : ['tianhuofencheng', 'qianghua']);
    const enemyActives = options.enemyActives ?? ['canghaifanbo', 'qianghua'];
    const enemyPassives = options.enemyPassives ?? [];

    this.sides = {
      player: createSideState(
        'player',
        {
          name: options.playerName || save?.playerName || '西岐封神使',
          save,
          activeArts: playerActives,
          passiveArts: playerPassives,
        },
        this.rng
      ),
      enemy: createSideState(
        'enemy',
        {
          name: options.enemyName || '殷商大将',
          save: null,
          activeArts: enemyActives,
          passiveArts: enemyPassives,
        },
        this.rng
      ),
    };

    this.units = [];
    this.projectiles = [];
    this.effects = [];
    this.damageNums = [];
    this.lootDrops = []; // 战场实时掉落武器飘标
    this.collectedLoot = []; // 本局收集的武器 ID，结算时汇入战利品
    this.enemyScrollWaveTriggered = false; // 敌营低血量（<=35%）触发 3 卷封神竹简反推波
    this.events = [];
    this.heroBanner = null;
    this.aiDifficulty = options.aiDifficulty ?? 1.0;
    this.enemyAIEnabled = options.enemyAIEnabled !== false;

    // 爽感与商业化实战增效状态（连斩、天赐仙桃次数、绝境天兵救援）
    this.comboCount = 0;
    this.comboTimer = 0;
    this.playerKills = 0;
    this.spiritBoostUsed = 0;
    this.maxSpiritBoosts = 2;
    this.crisisRescueAvailable = false;
    this.crisisRescueUsed = false;
  }

  // 战局激励视频：天赐仙桃（立即获得灵力补给）
  grantBonusSpirit(side = 'player', amount = 25) {
    if (this.winner) return { ok: false, reason: '对局已结束' };
    if (side === 'player' && this.spiritBoostUsed >= this.maxSpiritBoosts) {
      return { ok: false, reason: '本局天赐仙桃次数已用完' };
    }
    const s = this.sides[side];
    if (side === 'player') this.spiritBoostUsed++;
    s.spirit = Math.min(s.maxSpirit, s.spirit + amount);
    s.commander.speech = `天赐仙桃 +${amount} 灵力！`;
    s.commander.speechTimer = 2.6;
    this.effects.push({
      id: this.nextEffectId++,
      kind: 'heal_pulse',
      side,
      x: ARENA_W / 2,
      y: side === 'player' ? ARENA_H - 40 : 40,
      radius: 130,
      timer: 0.9,
      duration: 0.9,
    });
    this.emit({ type: 'spell', side, artId: 'bonus_spirit', name: '天赐仙桃' });
    return { ok: true, spirit: s.spirit, remaining: this.maxSpiritBoosts - this.spiritBoostUsed };
  }

  // 战局激励视频：绝境天兵（主营残血 <35% 触发，回血 35% + 清退先锋 + 急召满威封神神将）
  triggerCrisisRescue() {
    if (this.winner || this.crisisRescueUsed) return { ok: false, reason: '本局已使用绝境救援' };
    const p = this.sides.player;
    this.crisisRescueUsed = true;
    this.crisisRescueAvailable = false;
    const healAmt = Math.round(p.maxHp * 0.35);
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    p.spirit = Math.min(p.maxSpirit, p.spirit + 15);
    p.commander.speech = '天兵降临，逆转乾坤！';
    p.commander.speechTimer = 3.2;

    // 击退并重创靠近我方营门的敌军先锋
    for (const u of this.units) {
      if (u.side === 'enemy' && u.hp > 0 && u.y > ARENA_H * 0.48) {
        this._damageUnit(u, Math.round(u.maxHp * 0.45 + 65), 'player', true);
        u.y = Math.max(40, u.y - 72);
        u.stunTimer = Math.max(u.stunTimer, 1.4);
      }
    }

    // 立即派遣哪吒神将降临支援
    const heroId = p.heroWeapons && p.heroWeapons.nezha ? 'nezha' : HEROES[0].id;
    const fakeShrine = { heroId, c: 3 };
    this._spawnHeroFromShrine(p, fakeShrine);
    this.effects.push({
      id: this.nextEffectId++,
      kind: 'fire_rain',
      side: 'player',
      x: ARENA_W / 2,
      y: ARENA_H * 0.65,
      radius: 170,
      timer: 1.2,
      duration: 1.2,
    });
    this.emit({ type: 'rescue', side: 'player', healAmt, heroId });
    return { ok: true, healAmt, heroId };
  }

  drainEvents() {
    if (!this.events.length) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  emit(ev) {
    this.events.push(ev);
  }

  getSide(side) {
    return this.sides[side];
  }

  getSummonCost(side) {
    const s = this.sides[side];
    const idx = Math.min(s.summonCount, SUMMON_COSTS.length - 1);
    return SUMMON_COSTS[idx];
  }

  // 查询已解锁格子的行列边界，用于血条紧贴前排城墙
  getUnlockedBounds(side) {
    const g = this.sides[side].grid;
    let minRow = GRID_ROWS - 1;
    let maxRow = 0;
    let minCol = GRID_COLS - 1;
    let maxCol = 0;
    let any = false;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (!g[r][c].unlocked) continue;
        any = true;
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
      }
    }
    return any ? { minRow, maxRow, minCol, maxCol } : { minRow: 0, maxRow: GRID_ROWS - 1, minCol: 0, maxCol: GRID_COLS - 1 };
  }

  // 查询可扩建的绿框格子（未解锁且与已解锁格四向正交相邻）
  getExpandableCells(side) {
    const g = this.sides[side].grid;
    const res = [];
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (g[r][c].unlocked) continue;
        let adj = false;
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS && g[nr][nc].unlocked) {
            adj = true;
            break;
          }
        }
        if (adj) res.push({ r, c });
      }
    }
    return res;
  }

  // 检查手牌中的某枚武将半字是否在棋盘上已有可合体/可替换神坛伙伴（用于金色描边提示）
  hasFusionPartnerOnBoard(side, item) {
    if (!item || item.kind !== 'heroPart') return false;
    const g = this.sides[side].grid;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = g[r][c];
        if (!cell.unlocked) continue;
        if (cell.kind === 'heroPart' && resolveHeroFusion(item, cell)) return true;
        if (cell.kind === 'heroShrine' && this._checkShrineSwap(g, cell, item)) return true;
      }
    }
    return false;
  }

  // 检查在 (r, c) 处的武将半字能否与左右紧邻格按「左 charA + 右 charB」形成横向 2×1 合体
  _findHorizontalFusionAt(grid, r, c, part, ignorePos = null) {
    if (!part || part.kind !== 'heroPart') return null;
    // 1. 检查左侧格：(r, c-1) 为左字，当前 (r, c) 为右字
    if (c - 1 >= 0 && !(ignorePos && ignorePos.r === r && ignorePos.c === c - 1)) {
      const leftCell = grid[r][c - 1];
      if (leftCell.unlocked && leftCell.kind === 'heroPart') {
        const hero = resolveOrderedHeroFusion(leftCell, part);
        if (hero) return { hero, r, cLeft: c - 1 };
      }
    }
    // 2. 检查右侧格：当前 (r, c) 为左字，(r, c+1) 为右字
    if (c + 1 < GRID_COLS && !(ignorePos && ignorePos.r === r && ignorePos.c === c + 1)) {
      const rightCell = grid[r][c + 1];
      if (rightCell.unlocked && rightCell.kind === 'heroPart') {
        const hero = resolveOrderedHeroFusion(part, rightCell);
        if (hero) return { hero, r, cLeft: c };
      }
    }
    return null;
  }

  // 直接拖到伙伴格上时，解析横向 2×1 的合法落位（要求左右之一有空格或源格可让出横向 2×1）
  _resolveDirectHorizontalFusion(grid, r, c, incomingPart, freePos = null) {
    const targetCell = grid[r][c];
    if (!targetCell || !targetCell.unlocked || targetCell.kind !== 'heroPart') return null;
    const isEmptyOrFree = (rr, cc) => {
      if (rr < 0 || rr >= GRID_ROWS || cc < 0 || cc >= GRID_COLS) return false;
      const cell = grid[rr][cc];
      if (!cell.unlocked) return false;
      if (freePos && freePos.r === rr && freePos.c === cc) return true;
      return cell.kind === 'empty';
    };

    // targetCell 为左字，incomingPart 为右字
    const hRight = resolveOrderedHeroFusion(targetCell, incomingPart);
    if (hRight) {
      if (isEmptyOrFree(r, c + 1)) return { hero: hRight, r, cLeft: c };
      if (isEmptyOrFree(r, c - 1)) return { hero: hRight, r, cLeft: c - 1 };
      return { blocked: true, hero: hRight };
    }
    // incomingPart 为左字，targetCell 为右字
    const hLeft = resolveOrderedHeroFusion(incomingPart, targetCell);
    if (hLeft) {
      if (isEmptyOrFree(r, c - 1)) return { hero: hLeft, r, cLeft: c - 1 };
      if (isEmptyOrFree(r, c + 1)) return { hero: hLeft, r, cLeft: c };
      return { blocked: true, hero: hLeft };
    }
    return null;
  }

  // 共用字神坛替换（如 哪吒「哪+吒」遇到「金」或「木」-> 替换为 金吒/木吒 并退回「哪」）
  _checkShrineSwap(grid, shrineCell, incomingPart) {
    if (!shrineCell || shrineCell.kind !== 'heroShrine' || !incomingPart || incomingPart.kind !== 'heroPart') {
      return null;
    }
    const oldHero = HERO_MAP[shrineCell.heroId];
    if (!oldHero) return null;
    const cLeft = shrineCell.isPrimary ? shrineCell.c : shrineCell.partnerC;
    const r = shrineCell.r;
    if (cLeft < 0 || cLeft + 1 >= GRID_COLS) return null;

    // 尝试用 incomingPart 替换左字：incoming + oldHero.charB
    const asLeft = resolveOrderedHeroFusion(incomingPart, { char: oldHero.charB });
    if (asLeft && asLeft.id !== oldHero.id) {
      return {
        newHero: asLeft,
        r,
        cLeft,
        displaced: { kind: 'heroPart', heroId: oldHero.id, half: 'A', char: oldHero.charA },
      };
    }
    // 尝试用 incomingPart 替换右字：oldHero.charA + incoming
    const asRight = resolveOrderedHeroFusion({ char: oldHero.charA }, incomingPart);
    if (asRight && asRight.id !== oldHero.id) {
      return {
        newHero: asRight,
        r,
        cLeft,
        displaced: { kind: 'heroPart', heroId: oldHero.id, half: 'B', char: oldHero.charB },
      };
    }
    return null;
  }

  _activateHeroShrine(s, hero, r, cLeft) {
    const respawnCd = Math.max(12, 18.0 / s.spawnSpeedMult);
    const cellA = s.grid[r][cLeft];
    const cellB = s.grid[r][cLeft + 1];
    clearCellContent(cellA);
    clearCellContent(cellB);

    Object.assign(cellA, {
      kind: 'heroShrine',
      heroId: hero.id,
      char: hero.charA,
      copies: 1,
      level: 1,
      partnerR: r,
      partnerC: cLeft + 1,
      isPrimary: true,
      compact: false,
      spawnInterval: respawnCd,
      spawnTimer: 0,
      flash: 1.25,
    });
    Object.assign(cellB, {
      kind: 'heroShrine',
      heroId: hero.id,
      char: hero.charB,
      copies: 1,
      level: 1,
      partnerR: r,
      partnerC: cLeft,
      isPrimary: false,
      compact: false,
      spawnInterval: respawnCd,
      spawnTimer: 0,
      flash: 1.25,
    });

    s.stats.fusions++;
    const weaponCfg = s.heroWeapons[hero.id] || { weaponId: 'duanren', level: 1 };
    const weaponSpec = WEAPON_MAP[weaponCfg.weaponId];
    if (s.side === 'player' && weaponSpec) {
      s.lastWeaponCallout = weaponSpec.name;
    }

    this._spawnHeroFromShrine(s, cellA);
    this.heroBanner = {
      side: s.side,
      heroId: hero.id,
      heroName: hero.name,
      title: hero.title,
      quote: hero.quote,
      color: hero.color,
      weaponName: weaponSpec ? weaponSpec.name : '',
      timer: 2.3,
      duration: 2.3,
    };
    this.emit({
      type: 'heroEnter',
      side: s.side,
      heroId: hero.id,
      heroName: hero.name,
      weaponId: weaponCfg.weaponId,
      r,
      c: cLeft,
      partnerR: r,
      partnerC: cLeft + 1,
    });
  }

  _placeTroopInCell(s, cell, troopId, copies, preserveTimerRatio = null) {
    const spec = TROOP_MAP[troopId];
    const n = Math.max(1, Math.floor(copies || 1));
    const tier = getTroopTierByCopies(n);
    const interval = this._troopSpawnInterval(spec, n, s.spawnSpeedMult);
    clearCellContent(cell);
    cell.kind = 'troop';
    cell.troopId = troopId;
    cell.copies = n;
    cell.level = tier;
    cell.spawnInterval = interval;
    cell.spawnTimer =
      preserveTimerRatio != null
        ? Math.max(0, Math.min(interval * 0.95, interval * preserveTimerRatio))
        : interval * 0.65;
    cell.flash = 0.85;
  }

  _placeHeroPartInCell(cell, item) {
    clearCellContent(cell);
    cell.kind = 'heroPart';
    cell.heroId = item.heroId;
    cell.half = item.half;
    cell.char = item.char;
    cell.flash = 0.85;
  }

  // ---------- 1. 手牌 -> 棋盘（扩建 / 放置 / 累计合并 / 横向2×1合体 / 托盘↔棋盘交换） ----------
  canDropTrayItem(side, trayIdx, r, c) {
    if (this.winner) return { ok: false, reason: '战斗已结束' };
    const s = this.sides[side];
    const item = s.tray[trayIdx];
    if (!item) return { ok: false, reason: '空槽位' };
    if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) {
      return { ok: false, reason: '超出阵地范围' };
    }
    const cell = s.grid[r][c];

    if (item.kind === 'shovel') {
      if (cell.unlocked) return { ok: false, reason: '该格已解锁' };
      const expandable = this.getExpandableCells(side).some((p) => p.r === r && p.c === c);
      return expandable ? { ok: true, action: 'expand' } : { ok: false, reason: '需紧邻已解锁阵地' };
    }

    if (!cell.unlocked) return { ok: false, reason: '需先用铁锹扩建该格' };
    if (cell.kind === 'campfire') return { ok: false, reason: '主营篝火不可移动或覆盖' };

    if (item.kind === 'troop') {
      if (cell.kind === 'empty') return { ok: true, action: 'place' };
      if (cell.kind === 'troop' && cell.troopId === item.troopId) {
        const nextCopies = (cell.copies || 1) + (item.copies || 1);
        return {
          ok: true,
          action: 'merge',
          nextCopies,
          nextLevel: getTroopTierByCopies(nextCopies),
        };
      }
      if (cell.kind === 'troop' || cell.kind === 'heroPart') {
        return { ok: true, action: 'swapTrayBoard' };
      }
      return { ok: false, reason: '已合体封神神坛不可覆盖' };
    }

    if (item.kind === 'heroPart') {
      if (cell.kind === 'empty') {
        const fusion = this._findHorizontalFusionAt(s.grid, r, c, item);
        if (fusion) {
          return { ok: true, action: 'fuse', heroId: fusion.hero.id, r: fusion.r, cLeft: fusion.cLeft };
        }
        return { ok: true, action: 'place' };
      }
      if (cell.kind === 'heroPart') {
        const direct = this._resolveDirectHorizontalFusion(s.grid, r, c, item);
        if (direct && !direct.blocked) {
          return { ok: true, action: 'fuse', heroId: direct.hero.id, r: direct.r, cLeft: direct.cLeft, direct: true };
        }
        if (direct && direct.blocked) {
          return { ok: false, reason: '左右需留出1个空格才能横向合体' };
        }
        return { ok: true, action: 'swapTrayBoard' };
      }
      if (cell.kind === 'troop') {
        return { ok: true, action: 'swapTrayBoard' };
      }
      if (cell.kind === 'heroShrine') {
        const swap = this._checkShrineSwap(s.grid, cell, item);
        if (swap) {
          return { ok: true, action: 'shrineSwap', heroId: swap.newHero.id, r: swap.r, cLeft: swap.cLeft };
        }
        return { ok: false, reason: '该神坛不可替换' };
      }
    }

    return { ok: false, reason: '未知棋子' };
  }

  dropTrayItem(side, trayIdx, r, c) {
    const check = this.canDropTrayItem(side, trayIdx, r, c);
    if (!check.ok) return check;
    const s = this.sides[side];
    const item = s.tray[trayIdx];
    const cell = s.grid[r][c];

    if (check.action === 'expand') {
      s.tray[trayIdx] = null;
      cell.unlocked = true;
      clearCellContent(cell);
      cell.flash = 1;
      s.stats.expansions++;
      this.emit({ type: 'expand', side, r, c });
      return { ok: true, action: 'expand', r, c };
    }

    if (check.action === 'place' && item.kind === 'troop') {
      s.tray[trayIdx] = null;
      this._placeTroopInCell(s, cell, item.troopId, item.copies || 1);
      this.emit({ type: 'place', side, r, c, troopId: cell.troopId, copies: cell.copies, level: cell.level });
      return { ok: true, action: 'place', r, c };
    }

    if (check.action === 'merge') {
      s.tray[trayIdx] = null;
      const spec = TROOP_MAP[cell.troopId];
      const prevRatio = cell.spawnTimer / Math.max(0.1, cell.spawnInterval);
      cell.copies = (cell.copies || 1) + (item.copies || 1);
      cell.level = getTroopTierByCopies(cell.copies);
      cell.spawnInterval = this._troopSpawnInterval(spec, cell.copies, s.spawnSpeedMult);
      cell.spawnTimer = Math.max(cell.spawnInterval * prevRatio, cell.spawnInterval * 0.72);
      cell.flash = 1;
      s.stats.merges++;
      this.emit({ type: 'merge', side, r, c, troopId: cell.troopId, copies: cell.copies, level: cell.level });
      return { ok: true, action: 'merge', r, c, copies: cell.copies, level: cell.level };
    }

    if (check.action === 'place' && item.kind === 'heroPart') {
      s.tray[trayIdx] = null;
      this._placeHeroPartInCell(cell, item);
      this.emit({ type: 'place', side, r, c, kind: 'heroPart', char: item.char, heroId: item.heroId });
      return { ok: true, action: 'place', r, c };
    }

    if (check.action === 'fuse') {
      s.tray[trayIdx] = null;
      const hero = HERO_MAP[check.heroId];
      this._activateHeroShrine(s, hero, check.r, check.cLeft);
      return {
        ok: true,
        action: 'fuse',
        heroId: hero.id,
        r: check.r,
        c: check.cLeft,
        partnerR: check.r,
        partnerC: check.cLeft + 1,
      };
    }

    if (check.action === 'shrineSwap') {
      const swap = this._checkShrineSwap(s.grid, cell, item);
      s.tray[trayIdx] = swap.displaced;
      s.stats.swaps++;
      this._activateHeroShrine(s, swap.newHero, swap.r, swap.cLeft);
      return {
        ok: true,
        action: 'shrineSwap',
        heroId: swap.newHero.id,
        r: swap.r,
        c: swap.cLeft,
        displaced: swap.displaced,
      };
    }

    if (check.action === 'swapTrayBoard') {
      const displaced = cellToTrayItem(cell);
      s.tray[trayIdx] = displaced;
      s.stats.swaps++;
      if (item.kind === 'troop') {
        this._placeTroopInCell(s, cell, item.troopId, item.copies || 1);
        this.emit({ type: 'swap', side, r, c, trayIdx });
        return { ok: true, action: 'swapTrayBoard', r, c, trayIdx, displaced };
      }
      if (item.kind === 'heroPart') {
        this._placeHeroPartInCell(cell, item);
        const fusion = this._findHorizontalFusionAt(s.grid, r, c, cell);
        if (fusion) {
          this._activateHeroShrine(s, fusion.hero, fusion.r, fusion.cLeft);
          return {
            ok: true,
            action: 'fuse',
            swapped: true,
            heroId: fusion.hero.id,
            r: fusion.r,
            c: fusion.cLeft,
            displaced,
          };
        }
        this.emit({ type: 'swap', side, r, c, trayIdx });
        return { ok: true, action: 'swapTrayBoard', r, c, trayIdx, displaced };
      }
    }

    return { ok: false, reason: '操作失败' };
  }

  // ---------- 2. 棋盘 -> 棋盘（空位移位 / 双格互换 / 棋盘同种累计合并 / 移位触发横向2×1合体） ----------
  canMoveBoardItem(side, r1, c1, r2, c2) {
    if (this.winner) return { ok: false, reason: '战斗已结束' };
    if (r1 < 0 || r1 >= GRID_ROWS || c1 < 0 || c1 >= GRID_COLS) return { ok: false, reason: '起点无效' };
    if (r2 < 0 || r2 >= GRID_ROWS || c2 < 0 || c2 >= GRID_COLS) return { ok: false, reason: '终点无效' };
    if (r1 === r2 && c1 === c2) return { ok: false, reason: '同一格' };

    const s = this.sides[side];
    const src = s.grid[r1][c1];
    const dst = s.grid[r2][c2];
    if (!src.unlocked || (src.kind !== 'troop' && src.kind !== 'heroPart')) {
      return { ok: false, reason: '该建筑不可移动' };
    }
    if (!dst.unlocked) return { ok: false, reason: '目标格未解锁' };
    if (dst.kind === 'campfire') return { ok: false, reason: '主营篝火不可移动' };

    if (dst.kind === 'heroShrine') {
      if (src.kind === 'heroPart') {
        const swap = this._checkShrineSwap(s.grid, dst, src);
        if (swap) return { ok: true, action: 'shrineSwap', heroId: swap.newHero.id, r: swap.r, cLeft: swap.cLeft };
      }
      return { ok: false, reason: '封神神坛不可移动' };
    }

    if (dst.kind === 'empty') {
      if (src.kind === 'heroPart') {
        const fusion = this._findHorizontalFusionAt(s.grid, r2, c2, src, { r: r1, c: c1 });
        if (fusion) return { ok: true, action: 'fuse', heroId: fusion.hero.id, r: fusion.r, cLeft: fusion.cLeft };
      }
      return { ok: true, action: 'move' };
    }

    if (src.kind === 'troop' && dst.kind === 'troop' && src.troopId === dst.troopId) {
      const nextCopies = (dst.copies || 1) + (src.copies || 1);
      return { ok: true, action: 'merge', nextCopies, nextLevel: getTroopTierByCopies(nextCopies) };
    }

    // 棋盘相邻异序半字互换（如 吒+哪 互换为 哪+吒 -> 直接合体）
    if (src.kind === 'heroPart' && dst.kind === 'heroPart') {
      const adjacentSameRow = r1 === r2 && Math.abs(c1 - c2) === 1;
      if (adjacentSameRow) {
        const leftPart = c1 < c2 ? dst : src;
        const rightPart = c1 < c2 ? src : dst;
        const hero = resolveOrderedHeroFusion(leftPart, rightPart);
        if (hero) {
          return { ok: true, action: 'fuse', heroId: hero.id, r: r1, cLeft: Math.min(c1, c2) };
        }
      } else if (resolveHeroFusion(src, dst)) {
        const direct = this._resolveDirectHorizontalFusion(s.grid, r2, c2, src, { r: r1, c: c1 });
        if (direct && !direct.blocked) {
          return { ok: true, action: 'fuse', heroId: direct.hero.id, r: direct.r, cLeft: direct.cLeft };
        }
      }
    }

    // 其余任意两个可移动棋子（不同兵种、兵种↔武将半字、不匹配半字）均可自由互换位置
    if (dst.kind === 'troop' || dst.kind === 'heroPart') {
      return { ok: true, action: 'swap' };
    }

    return { ok: false, reason: '无法移动到此格' };
  }

  moveBoardItem(side, r1, c1, r2, c2) {
    const check = this.canMoveBoardItem(side, r1, c1, r2, c2);
    if (!check.ok) return check;
    const s = this.sides[side];
    const src = s.grid[r1][c1];
    const dst = s.grid[r2][c2];

    if (check.action === 'move') {
      const snap = snapshotCellContent(src);
      restoreCellContent(dst, snap);
      dst.flash = 0.65;
      clearCellContent(src);
      this.emit({ type: 'place', side, r: r2, c: c2, moved: true });
      return { ok: true, action: 'move', from: { r: r1, c: c1 }, to: { r: r2, c: c2 } };
    }

    if (check.action === 'merge') {
      const spec = TROOP_MAP[dst.troopId];
      const bestRatio = Math.max(
        dst.spawnTimer / Math.max(0.1, dst.spawnInterval),
        src.spawnTimer / Math.max(0.1, src.spawnInterval)
      );
      dst.copies = (dst.copies || 1) + (src.copies || 1);
      dst.level = getTroopTierByCopies(dst.copies);
      dst.spawnInterval = this._troopSpawnInterval(spec, dst.copies, s.spawnSpeedMult);
      dst.spawnTimer = Math.max(dst.spawnInterval * bestRatio, dst.spawnInterval * 0.72);
      dst.flash = 1.0;
      clearCellContent(src);
      s.stats.merges++;
      this.emit({ type: 'merge', side, r: r2, c: c2, troopId: dst.troopId, copies: dst.copies, level: dst.level });
      return { ok: true, action: 'merge', r: r2, c: c2, copies: dst.copies, level: dst.level };
    }

    if (check.action === 'fuse') {
      const hero = HERO_MAP[check.heroId];
      clearCellContent(src);
      this._activateHeroShrine(s, hero, check.r, check.cLeft);
      return {
        ok: true,
        action: 'fuse',
        heroId: hero.id,
        r: check.r,
        c: check.cLeft,
        partnerR: check.r,
        partnerC: check.cLeft + 1,
      };
    }

    if (check.action === 'shrineSwap') {
      const swap = this._checkShrineSwap(s.grid, dst, src);
      this._placeHeroPartInCell(src, swap.displaced);
      s.stats.swaps++;
      this._activateHeroShrine(s, swap.newHero, swap.r, swap.cLeft);
      return {
        ok: true,
        action: 'shrineSwap',
        heroId: swap.newHero.id,
        r: swap.r,
        c: swap.cLeft,
        displacedAt: { r: r1, c: c1 },
      };
    }

    if (check.action === 'swap') {
      const snapSrc = snapshotCellContent(src);
      const snapDst = snapshotCellContent(dst);
      restoreCellContent(dst, snapSrc);
      restoreCellContent(src, snapDst);
      src.flash = 0.65;
      dst.flash = 0.65;
      s.stats.swaps++;

      // 互换后检查双方落点是否凑成横向 2×1 封神合体
      const fusions = [];
      for (const pos of [
        { r: r2, c: c2 },
        { r: r1, c: c1 },
      ]) {
        const cell = s.grid[pos.r][pos.c];
        if (cell.kind === 'heroPart') {
          const f = this._findHorizontalFusionAt(s.grid, pos.r, pos.c, cell);
          if (f) {
            this._activateHeroShrine(s, f.hero, f.r, f.cLeft);
            fusions.push({ heroId: f.hero.id, r: f.r, c: f.cLeft });
          }
        }
      }
      if (fusions.length > 0) {
        return { ok: true, action: 'fuse', swapped: true, heroId: fusions[0].heroId, fusions };
      }
      this.emit({ type: 'swap', side, from: { r: r1, c: c1 }, to: { r: r2, c: c2 } });
      return { ok: true, action: 'swap', from: { r: r1, c: c1 }, to: { r: r2, c: c2 } };
    }

    return { ok: false, reason: '移动失败' };
  }

  // ---------- 3. 棋盘 -> 备战手牌槽（撤回备战 / 互换手牌，下次召唤可刷新覆写） ----------
  canBenchBoardItem(side, r, c, trayIdx) {
    if (this.winner) return { ok: false, reason: '战斗已结束' };
    if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return { ok: false, reason: '格子无效' };
    if (trayIdx < 0 || trayIdx >= 5) return { ok: false, reason: '槽位无效' };
    const s = this.sides[side];
    const cell = s.grid[r][c];
    if (!cell.unlocked || (cell.kind !== 'troop' && cell.kind !== 'heroPart')) {
      return { ok: false, reason: '该建筑不可撤回备战槽' };
    }
    const existing = s.tray[trayIdx];
    if (!existing) return { ok: true, action: 'bench' };
    if (existing.kind === 'shovel') return { ok: false, reason: '请拖至空槽或兵种/武将槽' };
    return { ok: true, action: 'swapBoardTray' };
  }

  benchBoardItem(side, r, c, trayIdx) {
    const check = this.canBenchBoardItem(side, r, c, trayIdx);
    if (!check.ok) return check;
    const s = this.sides[side];
    const cell = s.grid[r][c];
    const boardAsItem = cellToTrayItem(cell);

    if (check.action === 'bench') {
      s.tray[trayIdx] = boardAsItem;
      clearCellContent(cell);
      s.stats.benches++;
      this.emit({ type: 'bench', side, r, c, trayIdx });
      return { ok: true, action: 'bench', r, c, trayIdx, item: boardAsItem };
    }

    if (check.action === 'swapBoardTray') {
      const trayItem = s.tray[trayIdx];
      s.tray[trayIdx] = boardAsItem;
      s.stats.swaps++;
      if (trayItem.kind === 'troop') {
        this._placeTroopInCell(s, cell, trayItem.troopId, trayItem.copies || 1);
      } else if (trayItem.kind === 'heroPart') {
        this._placeHeroPartInCell(cell, trayItem);
        const fusion = this._findHorizontalFusionAt(s.grid, r, c, cell);
        if (fusion) {
          this._activateHeroShrine(s, fusion.hero, fusion.r, fusion.cLeft);
          return { ok: true, action: 'fuse', swapped: true, heroId: fusion.hero.id, r: fusion.r, c: fusion.cLeft };
        }
      }
      this.emit({ type: 'swap', side, r, c, trayIdx });
      return { ok: true, action: 'swapBoardTray', r, c, trayIdx };
    }

    return { ok: false, reason: '撤回失败' };
  }

  // 点击「召唤」消耗灵力抽取 5 枚新棋子（覆写整个托盘，包括撤回的棋子）
  summon(side) {
    if (this.winner) return { ok: false, reason: '战斗已结束' };
    const s = this.sides[side];
    const cost = this.getSummonCost(side);
    if (s.spirit < cost) return { ok: false, reason: '灵力不足' };
    s.spirit = Math.max(0, s.spirit - cost);
    s.summonCount++;

    const expandableCount = this.getExpandableCells(side).length;
    const lonelyParts = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = s.grid[r][c];
        if (cell.unlocked && cell.kind === 'heroPart') {
          lonelyParts.push(cell);
        }
      }
    }

    const newTray = [];
    let shovelsRolled = 0;
    let partnerGuaranteed = false;
    for (let i = 0; i < 5; i++) {
      const roll = this.rng();
      if (expandableCount > 0 && shovelsRolled < 1 && roll < 0.19) {
        shovelsRolled++;
        newTray.push({ kind: 'shovel' });
      } else if (roll < 0.72) {
        const t = TROOPS[Math.floor(this.rng() * TROOPS.length)];
        newTray.push({ kind: 'troop', troopId: t.id, copies: 1, level: 1 });
      } else {
        if (lonelyParts.length > 0 && !partnerGuaranteed && this.rng() < 0.56) {
          partnerGuaranteed = true;
          const pick = lonelyParts[Math.floor(this.rng() * lonelyParts.length)];
          const hero = HERO_MAP[pick.heroId];
          const needHalf = pick.half === 'A' ? 'B' : 'A';
          newTray.push({
            kind: 'heroPart',
            heroId: hero.id,
            half: needHalf,
            char: needHalf === 'A' ? hero.charA : hero.charB,
          });
        } else {
          const hero = HEROES[Math.floor(this.rng() * HEROES.length)];
          const half = this.rng() < 0.5 ? 'A' : 'B';
          newTray.push({
            kind: 'heroPart',
            heroId: hero.id,
            half,
            char: half === 'A' ? hero.charA : hero.charB,
          });
        }
      }
    }
    s.tray = newTray;
    this.emit({ type: 'summon', side, cost, nextCost: this.getSummonCost(side) });
    return { ok: true, tray: newTray, cost };
  }

  // 施放主动神通法术
  castDivineArt(side, artId, targetX = ARENA_W / 2, targetY = ARENA_H / 2) {
    if (this.winner) return { ok: false, reason: '战斗已结束' };
    const s = this.sides[side];
    const slot = s.activeArts.find((a) => a.artId === artId);
    if (!slot) return { ok: false, reason: '未装配该神通' };
    if (slot.cooldown > 0) return { ok: false, reason: '冷却中' };

    slot.cooldown = slot.maxCooldown;
    s.stats.spellsCast++;
    const opp = side === 'player' ? 'enemy' : 'player';

    if (artId === 'qianghua') {
      for (const u of this.units) {
        if (u.side === side) {
          u.buffAtkMult = 2.0;
          u.buffTimer = Math.max(u.buffTimer, 6.0);
        }
      }
      this.effects.push({
        id: this.nextEffectId++,
        kind: 'drum_buff',
        side,
        x: ARENA_W / 2,
        y: side === 'player' ? ARENA_H * 0.7 : ARENA_H * 0.3,
        timer: 1.6,
        duration: 1.6,
      });
    } else if (artId === 'fengshenzhujian') {
      const startY = side === 'player' ? ARENA_H - 30 : 30;
      const dir = side === 'player' ? -1 : 1;
      this.effects.push({
        id: this.nextEffectId++,
        kind: 'bamboo_scroll',
        side,
        x: ARENA_W / 2,
        y: startY,
        dir,
        speed: 195,
        hitIds: new Set(),
        delay: 0,
        timer: 2.2,
        duration: 2.2,
      });
    } else if (artId === 'tianhuofencheng') {
      const startY = side === 'player' ? ARENA_H - 20 : 20;
      const dir = side === 'player' ? -1 : 1;
      const laneX = Math.max(70, Math.min(ARENA_W - 70, targetX));
      this.effects.push({
        id: this.nextEffectId++,
        kind: 'flame_phoenix',
        side,
        x: laneX,
        y: startY,
        dir,
        speed: 270,
        hitIds: new Set(),
        hitBase: false,
        timer: 1.8,
        duration: 1.8,
      });
    } else if (artId === 'canghaifanbo') {
      const cx = Math.max(60, Math.min(ARENA_W - 60, targetX));
      const cy = Math.max(55, Math.min(ARENA_H - 55, targetY));
      for (const u of this.units) {
        if (u.side === opp && Math.hypot(u.x - cx, u.y - cy) <= 135) {
          this._damageUnit(u, 78, side, true);
          u.slowTimer = Math.max(u.slowTimer, 4.0);
        }
      }
      this.effects.push({
        id: this.nextEffectId++,
        kind: 'ocean_wave',
        side,
        x: cx,
        y: cy,
        radius: 135,
        timer: 1.5,
        duration: 1.5,
      });
    } else if (artId === 'leigongzhen') {
      const targets = this.units
        .filter((u) => u.side === opp && u.hp > 0)
        .sort((a, b) => (b.isHero ? 1 : 0) - (a.isHero ? 1 : 0) || b.hp - a.hp)
        .slice(0, 5);
      const pts = [];
      for (const t of targets) {
        this._damageUnit(t, 130, side, true);
        t.stunTimer = Math.max(t.stunTimer, 1.2);
        pts.push({ x: t.x, y: t.y });
      }
      if (pts.length === 0) {
        pts.push({ x: ARENA_W / 2, y: opp === 'enemy' ? 36 : ARENA_H - 36 });
        this._damageBase(opp, 120, side);
      }
      this.effects.push({
        id: this.nextEffectId++,
        kind: 'thunder_strike',
        side,
        points: pts,
        timer: 0.9,
        duration: 0.9,
      });
    }

    this.emit({ type: 'spell', side, artId, name: DIVINE_ART_MAP[artId]?.name || artId });
    return { ok: true, artId };
  }

  _troopSpawnInterval(spec, copies, speedMult) {
    const n = Math.max(1, copies || 1);
    const base = spec.spawnInterval * Math.pow(0.955, Math.min(12, n - 1));
    return Math.max(3.6, base / speedMult);
  }

  _colToArenaX(c) {
    // 7 列映射到战场宽度 [72 .. 408]
    return 72 + c * 56 + (this.rng() - 0.5) * 18;
  }

  _countSideUnits(side) {
    let n = 0;
    for (const u of this.units) if (u.side === side && u.hp > 0) n++;
    return n;
  }

  _spawnTroopFromCell(s, cell) {
    if (this._countSideUnits(s.side) >= MAX_UNITS_PER_SIDE) return;
    const spec = TROOP_MAP[cell.troopId];
    if (!spec) return;
    const copies = Math.max(1, cell.copies || 1);
    const tier = getTroopTierByCopies(copies);
    const baseSquad = spec.baseSquad || 2;
    const waveCount = baseSquad + (tier >= 5 ? 2 : tier >= 3 ? 1 : 0);
    const statScale = 1 + (copies - 1) * 0.16 + (tier - 1) * 0.12;

    for (let i = 0; i < waveCount; i++) {
      if (this._countSideUnits(s.side) >= MAX_UNITS_PER_SIDE) break;
      const spread = (i - (waveCount - 1) / 2) * 17;
      const x = Math.max(30, Math.min(ARENA_W - 30, this._colToArenaX(cell.c) + spread));
      const y = s.side === 'player' ? ARENA_H - 12 - this.rng() * 14 : 12 + this.rng() * 14;
      const maxHp = Math.round(spec.hp * statScale);
      this.units.push({
        id: this.nextUnitId++,
        side: s.side,
        isHero: false,
        troopId: spec.id,
        char: spec.char,
        copies,
        level: tier,
        power: getTroopPower(spec.id, copies),
        x,
        y,
        hp: maxHp,
        maxHp,
        atk: Math.round(spec.atk * statScale),
        range: spec.range,
        speed: spec.speed * s.speedMult,
        atkInterval: spec.atkInterval,
        atkCd: this.rng() * 0.2,
        atkCount: 0,
        radius: spec.radius,
        ranged: spec.ranged,
        projSpeed: spec.projSpeed || 240,
        slowTimer: 0,
        stunTimer: 0,
        burnTimer: 0,
        burnDmg: 0,
        shieldHp: 0,
        buffAtkMult: 1,
        buffTimer: 0,
        walkPhase: this.rng() * Math.PI * 2,
        hitFlash: 0,
        swingAnim: 0,
      });
      s.stats.troopsSpawned++;
    }
  }

  _spawnHeroFromShrine(s, cell) {
    const hero = HERO_MAP[cell.heroId];
    if (!hero) return;
    const aliveSame = this.units.filter((u) => u.side === s.side && u.isHero && u.heroId === hero.id && u.hp > 0).length;
    if (aliveSame >= 2) return;

    const wCfg = s.heroWeapons[hero.id] || { weaponId: 'duanren', level: 1 };
    const wSpec = WEAPON_MAP[wCfg.weaponId] || WEAPON_MAP.duanren;
    const weaponAtk = getWeaponAtk(wCfg.weaponId, wCfg.level);
    const maxHp = Math.round(hero.hp * (1 + ((cell.level || 1) - 1) * 0.2));
    const totalAtk = Math.round((hero.atk + weaponAtk) * s.heroAtkMult);
    const x = Math.max(48, Math.min(ARENA_W - 48, this._colToArenaX(cell.c + 0.5)));
    const y = s.side === 'player' ? ARENA_H - 18 : 18;

    this.units.push({
      id: this.nextUnitId++,
      side: s.side,
      isHero: true,
      heroId: hero.id,
      name: hero.name,
      char: hero.name,
      color: hero.color,
      accent: hero.accent,
      level: cell.level || 1,
      weaponId: wSpec.id,
      weaponName: wSpec.name,
      weaponLevel: wCfg.level || 1,
      x,
      y,
      hp: maxHp,
      maxHp,
      atk: totalAtk,
      range: hero.range,
      speed: hero.speed * s.speedMult,
      atkInterval: hero.atkInterval,
      atkCd: 0.1,
      atkCount: 0,
      radius: 21,
      ranged: hero.ranged,
      projSpeed: hero.projSpeed || 280,
      slowTimer: 0,
      stunTimer: 0,
      burnTimer: 0,
      burnDmg: 0,
      shieldHp: 0,
      buffAtkMult: 1,
      buffTimer: 0,
      walkPhase: 0,
      hitFlash: 0,
      swingAnim: 0,
    });
    s.stats.heroesSpawned++;
  }

  // 主仿真步进（dt 单位：秒）
  step(dt) {
    if (this.winner) return;
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    if (clampedDt <= 0) return;

    this.elapsed += clampedDt;
    this.timeLeft = Math.max(0, this.timeLeft - clampedDt);

    if (this.heroBanner) {
      this.heroBanner.timer -= clampedDt;
      if (this.heroBanner.timer <= 0) this.heroBanner = null;
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - clampedDt);
      if (this.comboTimer === 0) this.comboCount = 0;
    }

    // 1. 双方灵力恢复、神通冷却、兵营/神坛出兵、巡逻主将更新
    for (const sideName of ['player', 'enemy']) {
      const s = this.sides[sideName];
      s.spirit = Math.min(s.maxSpirit, s.spirit + s.spiritRegen * clampedDt);
      for (const art of s.activeArts) {
        if (art.cooldown > 0) art.cooldown = Math.max(0, art.cooldown - clampedDt);
      }

      const cmd = s.commander;
      cmd.phase += clampedDt * 6;
      if (cmd.speechTimer > 0) cmd.speechTimer = Math.max(0, cmd.speechTimer - clampedDt);
      if (this.elapsed > 2.2) {
        cmd.patrol = true;
        const targetY = sideName === 'player' ? ARENA_H - 6 : 6;
        cmd.y += (targetY - cmd.y) * Math.min(1, clampedDt * 3.5);
        cmd.x += cmd.dir * 54 * clampedDt;
        if (cmd.x < 105) {
          cmd.x = 105;
          cmd.dir = 1;
        } else if (cmd.x > ARENA_W - 105) {
          cmd.x = ARENA_W - 105;
          cmd.dir = -1;
        }
      }

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const cell = s.grid[r][c];
          if (cell.flash > 0) cell.flash = Math.max(0, cell.flash - clampedDt * 2.2);
          if (!cell.unlocked) continue;
          if (cell.kind === 'troop') {
            cell.spawnTimer += clampedDt;
            if (cell.spawnTimer >= cell.spawnInterval) {
              cell.spawnTimer -= cell.spawnInterval;
              this._spawnTroopFromCell(s, cell);
            }
          } else if (cell.kind === 'heroShrine' && cell.isPrimary) {
            cell.spawnTimer += clampedDt;
            if (cell.spawnTimer >= cell.spawnInterval) {
              cell.spawnTimer -= cell.spawnInterval;
              this._spawnHeroFromShrine(s, cell);
            }
          }
        }
      }
    }

    // 2. 敌方 AI 自动决策
    if (this.enemyAIEnabled) {
      this.stepAI('enemy', clampedDt);
    }

    // 3. 持续型主动神通与视觉特效更新
    this._stepEffects(clampedDt);

    // 4. 场内单位移动、寻敌、攻击与神兵特技
    this._stepUnits(clampedDt);

    // 5. 飞行弹道更新
    this._stepProjectiles(clampedDt);

    // 6. 飘字与实时战利品掉落飘标更新
    for (let i = this.damageNums.length - 1; i >= 0; i--) {
      const d = this.damageNums[i];
      d.timer -= clampedDt;
      d.y -= 24 * clampedDt;
      if (d.timer <= 0) this.damageNums.splice(i, 1);
    }
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const ld = this.lootDrops[i];
      ld.timer -= clampedDt;
      ld.y -= 14 * clampedDt;
      if (ld.timer <= 0) this.lootDrops.splice(i, 1);
    }

    // 7. 清理死亡单位并结算战场实时武器掉落
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      if (u.hp <= 0) {
        if (u.side === 'enemy') {
          this.playerKills++;
          this.comboCount++;
          this.comboTimer = 3.4;
        }
        if (u.side === 'enemy' && this.collectedLoot.length < MAX_LIVE_LOOT_DROPS) {
          const dropChance = u.isHero ? 0.55 : 0.065;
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
        this.emit({ type: 'death', side: u.side, x: u.x, y: u.y, isHero: u.isHero });
        this.units.splice(i, 1);
      }
    }

    // 8. 敌营低血量（<=35%）触发 3 卷「封神竹简」防卫反推波（对齐参考视频 02:06）
    if (
      !this.enemyScrollWaveTriggered &&
      this.sides.enemy.hp > 0 &&
      this.sides.enemy.hp <= this.sides.enemy.maxHp * 0.35
    ) {
      this.enemyScrollWaveTriggered = true;
      this.sides.enemy.commander.speech = '封神竹简，护我朝歌！';
      this.sides.enemy.commander.speechTimer = 3.0;
      for (let k = 0; k < 3; k++) {
        this.effects.push({
          id: this.nextEffectId++,
          kind: 'bamboo_scroll',
          side: 'enemy',
          x: ARENA_W / 2,
          y: 22,
          dir: 1,
          speed: 185,
          hitIds: new Set(),
          delay: k * 0.42,
          timer: 2.35 + k * 0.42,
          duration: 2.35,
        });
      }
      this.emit({ type: 'spell', side: 'enemy', artId: 'fengshenzhujian', name: '封神竹简护城' });
    }

    // 8b. 玩家主营残血（<=35%）激活绝境天兵救援契机（不中断战斗，由玩家自选是否触发）
    if (
      !this.crisisRescueUsed &&
      this.sides.player.hp > 0 &&
      this.sides.player.hp <= this.sides.player.maxHp * 0.35
    ) {
      this.crisisRescueAvailable = true;
    } else if (this.sides.player.hp > this.sides.player.maxHp * 0.45) {
      this.crisisRescueAvailable = false;
    }

    // 9. 胜负判定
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

  // 通用 AI 决策器（支持扩建、棋盘合体调整、棋盘合并与托盘落子）
  stepAI(side, dt) {
    if (this.winner) return;
    const s = this.sides[side];
    s.aiTimer -= dt * (side === 'enemy' ? this.aiDifficulty : 1);
    if (s.aiTimer > 0) return;
    s.aiTimer = 0.72 + this.rng() * 0.42;

    // 1. 敌军较多时施放就绪的主动神通
    const opp = side === 'player' ? 'enemy' : 'player';
    const oppUnits = this.units.filter((u) => u.side === opp && u.hp > 0);
    if (oppUnits.length >= 5) {
      const readyArt = s.activeArts.find((a) => a.cooldown <= 0);
      if (readyArt) {
        const focus = oppUnits[Math.floor(oppUnits.length / 2)];
        this.castDivineArt(side, readyArt.artId, focus.x, focus.y);
        return;
      }
    }

    // 2. 若棋盘上已有可配对的两枚未合体武将半字，主动调位合体
    const boardFusion = this._pickBoardFusionMove(side);
    if (boardFusion) {
      this.moveBoardItem(side, boardFusion.r1, boardFusion.c1, boardFusion.r2, boardFusion.c2);
      return;
    }

    // 3. 优先处理手牌：横向武将合体 > 铁锹扩建 > 兵营累计合并 > 放置空位
    const bestMove = this._pickBestAIMove(side);
    if (bestMove) {
      this.dropTrayItem(side, bestMove.trayIdx, bestMove.r, bestMove.c);
      return;
    }

    // 4. 若无空位但棋盘上有同种兵营可腾格合并，合并释放空间
    const boardMerge = this._pickBoardMergeMove(side);
    if (boardMerge) {
      this.moveBoardItem(side, boardMerge.r1, boardMerge.c1, boardMerge.r2, boardMerge.c2);
      return;
    }

    // 5. 手牌无可用动作且灵力足够时执行召唤
    const cost = this.getSummonCost(side);
    if (s.spirit >= cost) {
      this.summon(side);
    }
  }

  _pickBoardFusionMove(side) {
    const g = this.sides[side].grid;
    const parts = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (g[r][c].unlocked && g[r][c].kind === 'heroPart') parts.push({ r, c, cell: g[r][c] });
      }
    }
    if (parts.length < 2) return null;
    for (const p of parts) {
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (r === p.r && c === p.c) continue;
          const check = this.canMoveBoardItem(side, p.r, p.c, r, c);
          if (check.ok && check.action === 'fuse') {
            return { r1: p.r, c1: p.c, r2: r, c2: c };
          }
        }
      }
    }
    return null;
  }

  _pickBoardMergeMove(side) {
    const g = this.sides[side].grid;
    let emptyCount = 0;
    const troops = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (!g[r][c].unlocked) continue;
        if (g[r][c].kind === 'empty') emptyCount++;
        else if (g[r][c].kind === 'troop') troops.push({ r, c, troopId: g[r][c].troopId, copies: g[r][c].copies });
      }
    }
    if (emptyCount > 1) return null;
    for (let i = 0; i < troops.length; i++) {
      for (let j = i + 1; j < troops.length; j++) {
        if (troops[i].troopId === troops[j].troopId) {
          return { r1: troops[i].r, c1: troops[i].c, r2: troops[j].r, c2: troops[j].c };
        }
      }
    }
    return null;
  }

  _pickBestAIMove(side) {
    const s = this.sides[side];
    let best = null;
    for (let i = 0; i < s.tray.length; i++) {
      const item = s.tray[i];
      if (!item) continue;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const check = this.canDropTrayItem(side, i, r, c);
          if (!check.ok || check.action === 'swapTrayBoard') continue;
          let score = 0;
          if (check.action === 'fuse' || check.action === 'shrineSwap') score = 130;
          else if (check.action === 'expand') score = 96;
          else if (check.action === 'merge') score = 74 + Math.min(25, (check.nextCopies || 2) * 3);
          else if (check.action === 'place') {
            score = item.kind === 'heroPart' ? 50 : 56;
            if ((side === 'player' && r <= 1) || (side === 'enemy' && r >= 2)) score += 6;
          }
          score += this.rng() * 4;
          if (!best || score > best.score) {
            best = { trayIdx: i, r, c, score };
          }
        }
      }
    }
    return best;
  }

  _stepEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.timer -= dt;
      if (ef.delay && ef.delay > 0) {
        ef.delay = Math.max(0, ef.delay - dt);
        continue;
      }
      const opp = ef.side === 'player' ? 'enemy' : 'player';

      if (ef.kind === 'bamboo_scroll') {
        ef.y += ef.dir * ef.speed * dt;
        for (const u of this.units) {
          if (u.side === opp && !ef.hitIds.has(u.id) && Math.abs(u.y - ef.y) < 30) {
            ef.hitIds.add(u.id);
            this._damageUnit(u, 78, ef.side, true);
            u.y = Math.max(12, Math.min(ARENA_H - 12, u.y + ef.dir * 86));
          }
        }
      } else if (ef.kind === 'flame_phoenix') {
        ef.y += ef.dir * ef.speed * dt;
        for (const u of this.units) {
          if (u.side === opp && !ef.hitIds.has(u.id) && Math.abs(u.y - ef.y) < 38 && Math.abs(u.x - ef.x) < 95) {
            ef.hitIds.add(u.id);
            this._damageUnit(u, 88, ef.side, true);
            u.burnTimer = Math.max(u.burnTimer, 3.0);
            u.burnDmg = Math.max(u.burnDmg, 18);
          }
        }
        if (!ef.hitBase && ((ef.dir < 0 && ef.y <= 14) || (ef.dir > 0 && ef.y >= ARENA_H - 14))) {
          ef.hitBase = true;
          this._damageBase(opp, 180, ef.side);
        }
      }

      if (ef.timer <= 0) this.effects.splice(i, 1);
    }
  }

  _stepUnits(dt) {
    for (let i = 0; i < this.units.length; i++) {
      const a = this.units[i];
      if (a.hp <= 0) continue;
      for (let j = i + 1; j < this.units.length; j++) {
        const b = this.units[j];
        if (b.hp <= 0 || a.side !== b.side) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = (a.radius + b.radius) * 1.05;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.01 && d2 < minDist * minDist) {
          const d = Math.sqrt(d2);
          const push = (minDist - d) * 0.35;
          const nx = dx / d;
          a.x = Math.max(22, Math.min(ARENA_W - 22, a.x - nx * push));
          b.x = Math.max(22, Math.min(ARENA_W - 22, b.x + nx * push));
        }
      }
    }

    for (const u of this.units) {
      if (u.hp <= 0) continue;
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 5);
      if (u.swingAnim > 0) u.swingAnim = Math.max(0, u.swingAnim - dt * 4);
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

      if (u.atkCd > 0) u.atkCd = Math.max(0, u.atkCd - dt);

      const oppSide = u.side === 'player' ? 'enemy' : 'player';
      const forwardDir = u.side === 'player' ? -1 : 1;
      const oppBaseY = u.side === 'player' ? 8 : ARENA_H - 8;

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
      const effectiveRange = u.range + (target ? target.radius * 0.6 : 0);
      const attackBase = distToBase <= u.range + 16 && (!target || bestDist > u.range + 26);

      if (attackBase) {
        if (u.atkCd <= 0) {
          u.atkCd = u.atkInterval;
          u.swingAnim = 1;
          const dmg = Math.round(u.atk * u.buffAtkMult * (u.isHero ? 1.35 : 1));
          if (u.ranged) {
            this.projectiles.push({
              id: this.nextProjId++,
              side: u.side,
              fromHero: u.isHero,
              color: u.isHero ? u.color : u.side === 'player' ? '#1C1A18' : '#C42822',
              x: u.x,
              y: u.y,
              tx: Math.max(120, Math.min(ARENA_W - 120, u.x)),
              ty: oppBaseY,
              targetId: null,
              targetBase: oppSide,
              speed: u.projSpeed,
              dmg,
            });
            this.emit({ type: 'arrow', side: u.side });
          } else {
            this._damageBase(oppSide, dmg, u.side);
          }
          if (u.isHero) this._onHeroAttack(u, null, oppSide);
        }
      } else if (target && bestDist <= effectiveRange) {
        if (u.atkCd <= 0) {
          u.atkCd = u.atkInterval;
          u.swingAnim = 1;
          const dmg = Math.round(u.atk * u.buffAtkMult);
          if (u.ranged) {
            this.projectiles.push({
              id: this.nextProjId++,
              side: u.side,
              fromHero: u.isHero,
              color: u.isHero ? u.color : u.side === 'player' ? '#1C1A18' : '#C42822',
              x: u.x,
              y: u.y,
              tx: target.x,
              ty: target.y,
              targetId: target.id,
              targetBase: null,
              speed: u.projSpeed,
              dmg,
            });
            this.emit({ type: 'arrow', side: u.side });
          } else {
            const critChance = u.isHero || (u.level || 1) >= 4 ? 0.22 : 0.12;
            const isCrit = this.rng() < critChance;
            const finalDmg = isCrit ? Math.round(dmg * 1.38) : dmg;
            this._damageUnit(target, finalDmg, u.side, isCrit);
            if (this.effects.length < 30 && (isCrit || u.isHero)) {
              this.effects.push({
                id: this.nextEffectId++,
                kind: 'slash_arc',
                side: u.side,
                x: target.x,
                y: target.y,
                color: isCrit ? '#FFE066' : u.side === 'player' ? '#7CE8FF' : '#FF7B72',
                radius: u.isHero ? 30 : 20,
                timer: 0.26,
                duration: 0.26,
              });
            }
            if (isCrit && u.side === 'player') {
              this.emit({ type: 'crit', side: u.side, x: target.x, y: target.y, dmg: finalDmg });
            }
          }
          if (u.isHero) this._onHeroAttack(u, target, oppSide);
        }
      } else {
        const moveSpd = u.speed * (u.slowTimer > 0 ? 0.55 : 1);
        let vx = 0;
        let vy = forwardDir;
        if (target && bestDist < 175) {
          const dx = target.x - u.x;
          const dy = target.y - u.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          vx = dx / len;
          vy = dy / len;
        } else {
          const centerPull = (ARENA_W / 2 - u.x) * 0.0025;
          vx = Math.max(-0.35, Math.min(0.35, centerPull));
        }
        u.x = Math.max(22, Math.min(ARENA_W - 22, u.x + vx * moveSpd * dt));
        u.y = Math.max(10, Math.min(ARENA_H - 10, u.y + vy * moveSpd * dt));
        u.walkPhase += dt * (moveSpd * 0.24);
      }
    }
  }

  _onHeroAttack(heroUnit, primaryTarget, oppSide) {
    heroUnit.atkCount++;
    const weapon = WEAPON_MAP[heroUnit.weaponId];
    if (!weapon || !weapon.triggerEvery || weapon.triggerEvery <= 0) return;
    if (heroUnit.atkCount % weapon.triggerEvery !== 0) return;

    const s = this.sides[heroUnit.side];
    const isExclusive = weapon.exclusiveHero === heroUnit.heroId;
    s.stats.weaponProcs++;
    if (isExclusive) s.stats.exclusiveProcs++;
    if (heroUnit.side === 'player') {
      s.lastWeaponCallout = weapon.name;
    }

    const baseSkillDmg = Math.round((heroUnit.atk * 1.45 + 24) * (isExclusive ? 1.38 : 1));
    const cx = primaryTarget ? primaryTarget.x : heroUnit.x;
    const cy = primaryTarget ? primaryTarget.y : heroUnit.y + (heroUnit.side === 'player' ? -28 : 28);
    const enemies = this.units.filter((u) => u.side === oppSide && u.hp > 0);
    const type = weapon.effectType || 'cleave';

    if (type === 'fire_burn') {
      const rad = isExclusive ? 115 : 85;
      const dur = isExclusive ? 5.0 : 3.0;
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= rad) {
          this._damageUnit(e, baseSkillDmg, heroUnit.side, true);
          e.burnTimer = Math.max(e.burnTimer, dur);
          e.burnDmg = Math.max(e.burnDmg, isExclusive ? 22 : 16);
        }
      }
    } else if (type === 'triple_slash') {
      const dmg = Math.round(baseSkillDmg * (isExclusive ? 1.25 : 1));
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 105) {
          this._damageUnit(e, dmg, heroUnit.side, true);
        }
      }
    } else if (type === 'chain_lightning') {
      const maxTargets = isExclusive ? 8 : 5;
      const sorted = enemies
        .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))
        .slice(0, maxTargets);
      for (const e of sorted) {
        this._damageUnit(e, baseSkillDmg, heroUnit.side, true);
        if (isExclusive) e.stunTimer = Math.max(e.stunTimer, 1.2);
      }
    } else if (type === 'bind_summon') {
      const stunDur = isExclusive ? 4.0 : 2.5;
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 95) {
          this._damageUnit(e, Math.round(baseSkillDmg * 0.8), heroUnit.side, true);
          e.stunTimer = Math.max(e.stunTimer, stunDur);
        }
      }
      if (isExclusive) {
        // 专属：土行孙额外召唤 2 名地行刺兵
        const fakeCell = { troopId: 'spear', copies: 2, level: 2, c: 3 };
        this._spawnTroopFromCell(s, fakeCell);
      }
    } else if (type === 'pierce_crit' || type === 'pierce') {
      const dmg = Math.round(baseSkillDmg * (isExclusive ? 1.6 : 1.15));
      for (const e of enemies) {
        if (Math.abs(e.x - cx) <= 44 && Math.abs(e.y - cy) <= 130) {
          this._damageUnit(e, dmg, heroUnit.side, true);
        }
      }
    } else if (type === 'ricochet' || type === 'multishot') {
      const count = isExclusive ? 10 : weapon.rarity === 'legendary' ? 6 : 4;
      const sorted = enemies
        .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))
        .slice(0, count);
      const pushDir = heroUnit.side === 'player' ? -1 : 1;
      for (const e of sorted) {
        this._damageUnit(e, Math.round(baseSkillDmg * 0.82), heroUnit.side, true);
        if (isExclusive) e.y = Math.max(10, Math.min(ARENA_H - 10, e.y + pushDir * 24));
      }
    } else if (type === 'frost_net') {
      const rad = isExclusive ? 130 : 96;
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= rad) {
          this._damageUnit(e, Math.round(baseSkillDmg * 0.9), heroUnit.side, true);
          e.slowTimer = Math.max(e.slowTimer, 4.0);
        }
      }
      if (isExclusive) {
        for (const ally of this.units) {
          if (ally.side === heroUnit.side && Math.hypot(ally.x - heroUnit.x, ally.y - heroUnit.y) <= 120) {
            ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.16));
          }
        }
      }
    } else if (type === 'pillar_stun' || type === 'stun_slam') {
      const rad = 98;
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= rad) {
          this._damageUnit(e, baseSkillDmg, heroUnit.side, true);
          e.stunTimer = Math.max(e.stunTimer, 1.8);
        }
      }
      if (isExclusive) {
        heroUnit.shieldHp += 140;
      }
    } else if (type === 'whirlwind') {
      const hits = isExclusive ? 2 : 1;
      for (let k = 0; k < hits; k++) {
        for (const e of enemies) {
          if (Math.hypot(e.x - heroUnit.x, e.y - heroUnit.y) <= 95) {
            this._damageUnit(e, Math.round(baseSkillDmg * 0.8), heroUnit.side, true);
          }
        }
      }
    } else if (type === 'god_smite') {
      const pushDir = heroUnit.side === 'player' ? -1 : 1;
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 115) {
          this._damageUnit(e, baseSkillDmg, heroUnit.side, true);
          e.y = Math.max(10, Math.min(ARENA_H - 10, e.y + pushDir * 36));
        }
      }
      if (isExclusive) {
        this._damageBase(oppSide, 110, heroUnit.side);
      }
    } else if (type === 'dragon_sweep') {
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 112) {
          this._damageUnit(e, baseSkillDmg, heroUnit.side, true);
          if (isExclusive) e.slowTimer = Math.max(e.slowTimer, 3.5);
        }
      }
    } else if (type === 'orb_nova' || type === 'meteor_slam') {
      const rad = isExclusive ? 128 : 96;
      const mult = isExclusive ? 1.35 : 1.0;
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= rad) {
          this._damageUnit(e, Math.round(baseSkillDmg * mult), heroUnit.side, true);
        }
      }
    } else {
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 84) {
          this._damageUnit(e, baseSkillDmg, heroUnit.side, true);
        }
      }
    }

    if (!primaryTarget) {
      this._damageBase(oppSide, Math.round(baseSkillDmg * 0.6), heroUnit.side);
    }

    this.effects.push({
      id: this.nextEffectId++,
      kind: 'weapon_burst',
      effectType: type,
      side: heroUnit.side,
      x: cx,
      y: cy,
      color: heroUnit.color,
      accent: heroUnit.accent,
      weaponName: weapon.name,
      exclusive: isExclusive,
      radius: isExclusive ? 95 : 74,
      timer: 0.95,
      duration: 0.95,
    });

    this.emit({
      type: 'weaponProc',
      side: heroUnit.side,
      heroId: heroUnit.heroId,
      weaponId: weapon.id,
      weaponName: weapon.name,
      exclusive: isExclusive,
      x: cx,
      y: cy,
    });
  }

  _stepProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      let tx = p.tx;
      let ty = p.ty;
      let targetUnit = null;
      if (p.targetId != null) {
        targetUnit = this.units.find((u) => u.id === p.targetId && u.hp > 0);
        if (targetUnit) {
          tx = targetUnit.x;
          ty = targetUnit.y;
          p.tx = tx;
          p.ty = ty;
        }
      }
      const dx = tx - p.x;
      const dy = ty - p.y;
      const dist = Math.hypot(dx, dy);
      const stepDist = p.speed * dt;
      if (dist <= stepDist + 6) {
        if (p.targetBase) {
          this._damageBase(p.targetBase, p.dmg, p.side);
        } else if (targetUnit) {
          this._damageUnit(targetUnit, p.dmg, p.side, false);
        }
        this.projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * stepDist;
        p.y += (dy / dist) * stepDist;
      }
    }
  }

  _damageUnit(unit, amount, attackerSide, isSkill) {
    if (unit.hp <= 0) return;
    let dmg = Math.max(1, Math.round(amount));
    if (unit.shieldHp > 0) {
      const absorbed = Math.min(unit.shieldHp, dmg);
      unit.shieldHp -= absorbed;
      dmg -= absorbed;
    }
    unit.hp -= dmg;
    unit.hitFlash = 1;
    if (this.damageNums.length < 36) {
      this.damageNums.push({
        x: unit.x + (this.rng() - 0.5) * 18,
        y: unit.y - (unit.isHero ? 32 : 18),
        val: dmg,
        crit: isSkill,
        side: attackerSide,
        timer: 0.55,
      });
    }
    if (!isSkill) {
      this.emit({ type: 'hit', side: attackerSide, x: unit.x, y: unit.y, dmg });
    }
  }

  _damageBase(targetSide, amount, attackerSide) {
    const s = this.sides[targetSide];
    const dmg = Math.max(1, Math.round(amount));
    s.hp = Math.max(0, s.hp - dmg);
    this.sides[attackerSide].stats.damageToBase += dmg;
    if (this.damageNums.length < 36) {
      this.damageNums.push({
        x: ARENA_W / 2 + (this.rng() - 0.5) * 80,
        y: targetSide === 'enemy' ? 14 : ARENA_H - 14,
        val: dmg,
        crit: true,
        side: attackerSide,
        timer: 0.65,
      });
    }
    this.emit({ type: 'baseHit', targetSide, attackerSide, dmg, hp: s.hp });
  }
}
