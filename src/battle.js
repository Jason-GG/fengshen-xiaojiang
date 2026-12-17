// 封神小将 · 纯战斗仿真引擎（与 DOM/Canvas 解耦，支持确定性随机与单测/无头模拟）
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
} from './config.js';
import { getWeaponAtk } from './meta.js';

export const ARENA_W = W;
export const ARENA_H = 420; // 归一化战场高度：y=0 为敌营前线，y=420 为我营前线
const MAX_UNITS_PER_SIDE = 54;

// 判断两枚武将半字能否合体为某位封神武将（优先精确 heroId，再按字面配对，兼容 哪/金/木 + 吒）
export function resolveHeroFusion(partA, partB) {
  if (!partA || !partB) return null;
  if (partA.heroId === partB.heroId && partA.half !== partB.half) {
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

function createInitialGrid(side) {
  const grid = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    const row = [];
    for (let c = 0; c < GRID_COLS; c++) {
      // 玩家基地在底部：初始解锁中后两排 r=1,2（r=0 为前排待扩建）；敌方基地在顶部：初始解锁 r=0,1（r=2 为前排待扩建）
      const unlocked =
        c >= 1 && c <= 3 && (side === 'player' ? r >= 1 && r <= 2 : r >= 0 && r <= 1);
      const isCampfire = unlocked && r === 1 && c === 2;
      row.push({
        r,
        c,
        unlocked,
        kind: isCampfire ? 'campfire' : 'empty',
        troopId: null,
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
      });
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
    // 敌方按段位/随机配置平衡武器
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
  const startSpirit = (opts.startSpirit ?? 2) + (hasStartSpirit ? 10 : 0);
  const spiritRegen = BASE_SPIRIT_REGEN * (hasSpiritRegen ? 1.25 : 1);

  const activeArts = (opts.activeArts || [])
    .filter((id) => DIVINE_ART_MAP[id] && DIVINE_ART_MAP[id].type === 'active')
    .slice(0, 5)
    .map((id) => ({
      artId: id,
      cooldown: Math.min(8, DIVINE_ART_MAP[id].cooldown * 0.25), // 开局短冷却后可用
      maxCooldown: DIVINE_ART_MAP[id].cooldown,
    }));

  // 初始手牌（参考视频开局：2 铁锹 + 3 基础兵营，随时可扩地出兵）
  const tray = [
    { kind: 'shovel' },
    { kind: 'shovel' },
    { kind: 'troop', troopId: 'archer', level: 1 },
    { kind: 'troop', troopId: 'blade', level: 1 },
    { kind: 'troop', troopId: 'shield', level: 1 },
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
    this.effects = []; // 视觉与持续型法术实体（如横推竹简、天火凤凰、水浪、神兵特技光效）
    this.damageNums = [];
    this.events = []; // 供外部 Game/Audio 消费的帧事件队列
    this.heroBanner = null; // 当前「封神登场」横幅
    this.aiDifficulty = options.aiDifficulty ?? 1.0; // 1.0 正常；模拟可调
    this.enemyAIEnabled = options.enemyAIEnabled !== false;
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

  // 查询可扩建的绿框格子（未解锁且与已解锁格四邻接）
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

  // 校验将手牌 trayIdx 放到 (r, c) 的合法性与效果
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
    if (cell.kind === 'campfire') return { ok: false, reason: '主营篝火不可覆盖' };

    if (item.kind === 'troop') {
      if (cell.kind === 'empty') return { ok: true, action: 'place' };
      if (cell.kind === 'troop' && cell.troopId === item.troopId) {
        if (cell.level >= 5) return { ok: false, reason: '该兵营已满级（传说）' };
        return { ok: true, action: 'merge', nextLevel: cell.level + 1 };
      }
      return { ok: false, reason: '该格已有其他建筑' };
    }

    if (item.kind === 'heroPart') {
      // 直接拖放到对应的另一半武将格 -> 合体！
      if (cell.kind === 'heroPart') {
        const hero = resolveHeroFusion(item, cell);
        if (hero) {
          return { ok: true, action: 'fuse', heroId: hero.id, direct: true, partner: { r, c } };
        }
        return { ok: false, reason: '两字不匹配，无法合体' };
      }
      if (cell.kind === 'empty') {
        const nb = this._findFusionNeighbor(s.grid, r, c, item);
        if (nb) {
          return { ok: true, action: 'fuse', heroId: nb.hero.id, direct: false, partner: { r: nb.r, c: nb.c } };
        }
        return { ok: true, action: 'place' };
      }
      return { ok: false, reason: '该格已被占用' };
    }

    return { ok: false, reason: '未知棋子' };
  }

  _findFusionNeighbor(grid, r, c, item) {
    const dirs = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) continue;
      const nb = grid[nr][nc];
      if (nb.unlocked && nb.kind === 'heroPart') {
        const hero = resolveHeroFusion(item, nb);
        if (hero) return { r: nr, c: nc, hero };
      }
    }
    return null;
  }

  // 执行手牌拖放 / 扩建 / 合并 / 双字合体
  dropTrayItem(side, trayIdx, r, c) {
    const check = this.canDropTrayItem(side, trayIdx, r, c);
    if (!check.ok) return check;
    const s = this.sides[side];
    const item = s.tray[trayIdx];
    const cell = s.grid[r][c];
    s.tray[trayIdx] = null;

    if (check.action === 'expand') {
      cell.unlocked = true;
      cell.kind = 'empty';
      cell.flash = 1;
      s.stats.expansions++;
      this.emit({ type: 'expand', side, r, c });
      return { ok: true, action: 'expand', r, c };
    }

    if (check.action === 'place' && item.kind === 'troop') {
      const spec = TROOP_MAP[item.troopId];
      const interval = this._troopSpawnInterval(spec, item.level || 1, s.spawnSpeedMult);
      cell.kind = 'troop';
      cell.troopId = item.troopId;
      cell.level = item.level || 1;
      cell.spawnInterval = interval;
      cell.spawnTimer = interval * 0.65; // 新落位很快出第一波兵
      cell.flash = 0.85;
      this.emit({ type: 'place', side, r, c, troopId: cell.troopId, level: cell.level });
      return { ok: true, action: 'place', r, c };
    }

    if (check.action === 'merge') {
      const spec = TROOP_MAP[cell.troopId];
      cell.level = Math.min(5, cell.level + 1);
      cell.spawnInterval = this._troopSpawnInterval(spec, cell.level, s.spawnSpeedMult);
      cell.spawnTimer = Math.max(cell.spawnTimer, cell.spawnInterval * 0.72);
      cell.flash = 1;
      s.stats.merges++;
      this.emit({ type: 'merge', side, r, c, troopId: cell.troopId, level: cell.level });
      return { ok: true, action: 'merge', r, c, level: cell.level };
    }

    if (check.action === 'place' && item.kind === 'heroPart') {
      cell.kind = 'heroPart';
      cell.heroId = item.heroId;
      cell.half = item.half;
      cell.char = item.char;
      cell.flash = 0.85;
      this.emit({ type: 'place', side, r, c, kind: 'heroPart', char: item.char, heroId: item.heroId });
      return { ok: true, action: 'place', r, c };
    }

    if (check.action === 'fuse') {
      const hero = HERO_MAP[check.heroId];
      let p1 = { r, c };
      let p2 = check.partner;
      let compact = false;

      if (check.direct) {
        // 直接拖到伙伴格上：尝试在伙伴周围找一处空格形成2格神坛；无空格则单格紧凑神坛
        const dirs = [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ];
        let foundEmpty = null;
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) {
            const ncCell = s.grid[nr][nc];
            if (ncCell.unlocked && ncCell.kind === 'empty') {
              foundEmpty = { r: nr, c: nc };
              break;
            }
          }
        }
        if (foundEmpty) {
          p1 = { r, c };
          p2 = foundEmpty;
        } else {
          p1 = { r, c };
          p2 = { r, c };
          compact = true;
        }
      }

      const respawnCd = Math.max(11, 16.5 / s.spawnSpeedMult);
      // 排列 A/B 字符使左/上格为 charA，右/下格为 charB
      const firstIsA =
        p1.r < p2.r || (p1.r === p2.r && p1.c <= p2.c);
      const cellA = s.grid[p1.r][p1.c];
      const cellB = s.grid[p2.r][p2.c];

      if (compact) {
        Object.assign(cellA, {
          kind: 'heroShrine',
          heroId: hero.id,
          char: hero.charA + hero.charB,
          level: 1,
          partnerR: p1.r,
          partnerC: p1.c,
          isPrimary: true,
          compact: true,
          spawnInterval: respawnCd,
          spawnTimer: 0,
          flash: 1.2,
          half: null,
        });
      } else {
        Object.assign(cellA, {
          kind: 'heroShrine',
          heroId: hero.id,
          char: firstIsA ? hero.charA : hero.charB,
          level: 1,
          partnerR: p2.r,
          partnerC: p2.c,
          isPrimary: true,
          compact: false,
          spawnInterval: respawnCd,
          spawnTimer: 0,
          flash: 1.2,
          half: null,
        });
        Object.assign(cellB, {
          kind: 'heroShrine',
          heroId: hero.id,
          char: firstIsA ? hero.charB : hero.charA,
          level: 1,
          partnerR: p1.r,
          partnerC: p1.c,
          isPrimary: false,
          compact: false,
          spawnInterval: respawnCd,
          spawnTimer: 0,
          flash: 1.2,
          half: null,
        });
      }

      s.stats.fusions++;
      const weaponCfg = s.heroWeapons[hero.id] || { weaponId: 'duanren', level: 1 };
      const weaponSpec = WEAPON_MAP[weaponCfg.weaponId];
      if (side === 'player' && weaponSpec) {
        s.lastWeaponCallout = weaponSpec.name;
      }

      // 立即召唤封神武将出阵
      this._spawnHeroFromShrine(s, cellA);
      this.heroBanner = {
        side,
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
        side,
        heroId: hero.id,
        heroName: hero.name,
        weaponId: weaponCfg.weaponId,
        r: p1.r,
        c: p1.c,
        partnerR: p2.r,
        partnerC: p2.c,
      });
      return { ok: true, action: 'fuse', heroId: hero.id, r: p1.r, c: p1.c, partnerR: p2.r, partnerC: p2.c };
    }

    return { ok: false, reason: '操作失败' };
  }

  // 点击「召唤」消耗灵力抽取 5 枚新棋子
  summon(side) {
    if (this.winner) return { ok: false, reason: '战斗已结束' };
    const s = this.sides[side];
    const cost = this.getSummonCost(side);
    if (s.spirit < cost) return { ok: false, reason: '灵力不足' };
    s.spirit = Math.max(0, s.spirit - cost);
    s.summonCount++;

    const expandableCount = this.getExpandableCells(side).length;
    // 收集场上未配对的武将半字，提高刷出另一半的概率，让玩家爽快合体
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
      if (expandableCount > 0 && shovelsRolled < 1 && roll < 0.17) {
        shovelsRolled++;
        newTray.push({ kind: 'shovel' });
      } else if (roll < 0.72) {
        const t = TROOPS[Math.floor(this.rng() * TROOPS.length)];
        newTray.push({ kind: 'troop', troopId: t.id, level: 1 });
      } else {
        // 抽取封神武将半字：若场上有孤立半字，较高概率给对应另一半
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
      // 强化战鼓：全体友军攻击翻倍 6 秒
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
      // 封神竹简：宽幅竹简向前滚压击退敌军并造成高额伤害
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
        timer: 2.2,
        duration: 2.2,
      });
    } else if (artId === 'tianhuofencheng') {
      // 天火焚城：朱雀火凤掠过战场并重创敌营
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
      // 沧海翻波：东海怒涛大范围伤害并减速敌军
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
      // 雷公天罚：锁定最多 5 名高血量敌军降雷轰击并眩晕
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

  _troopSpawnInterval(spec, level, speedMult) {
    const base = spec.spawnInterval * Math.pow(0.92, level - 1);
    return Math.max(3.2, base / speedMult);
  }

  _colToArenaX(c) {
    // 5 列映射到战场居中宽度 [105 .. 375]
    return 108 + c * 66 + (this.rng() - 0.5) * 26;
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
    const lv = cell.level || 1;
    const waveCount = lv >= 5 ? 3 : lv >= 3 ? 2 : 1;
    const statScale = 1 + (lv - 1) * 0.3;

    for (let i = 0; i < waveCount; i++) {
      if (this._countSideUnits(s.side) >= MAX_UNITS_PER_SIDE) break;
      const x = Math.max(30, Math.min(ARENA_W - 30, this._colToArenaX(cell.c) + (i - (waveCount - 1) / 2) * 18));
      const y = s.side === 'player' ? ARENA_H - 12 - this.rng() * 14 : 12 + this.rng() * 14;
      const maxHp = Math.round(spec.hp * statScale);
      this.units.push({
        id: this.nextUnitId++,
        side: s.side,
        isHero: false,
        troopId: spec.id,
        char: spec.char,
        level: lv,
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
    // 同一神坛同时最多存在 2 名该武将，避免重叠过密
    const aliveSame = this.units.filter((u) => u.side === s.side && u.isHero && u.heroId === hero.id && u.hp > 0).length;
    if (aliveSame >= 2) return;

    const wCfg = s.heroWeapons[hero.id] || { weaponId: 'duanren', level: 1 };
    const wSpec = WEAPON_MAP[wCfg.weaponId] || WEAPON_MAP.duanren;
    const weaponAtk = getWeaponAtk(wCfg.weaponId, wCfg.level);
    const maxHp = Math.round(hero.hp * (1 + (cell.level - 1) * 0.2));
    const totalAtk = Math.round((hero.atk + weaponAtk) * s.heroAtkMult);
    const x = Math.max(46, Math.min(ARENA_W - 46, this._colToArenaX(cell.c)));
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

    // 1. 双方灵力恢复、神通冷却、兵营/神坛出兵、巡逻主将更新
    for (const sideName of ['player', 'enemy']) {
      const s = this.sides[sideName];
      s.spirit = Math.min(s.maxSpirit, s.spirit + s.spiritRegen * clampedDt);
      for (const art of s.activeArts) {
        if (art.cooldown > 0) art.cooldown = Math.max(0, art.cooldown - clampedDt);
      }

      // 巡逻主将动画
      const cmd = s.commander;
      cmd.phase += clampedDt * 6;
      if (cmd.speechTimer > 0) cmd.speechTimer = Math.max(0, cmd.speechTimer - clampedDt);
      if (this.elapsed > 2.2) {
        cmd.patrol = true;
        const targetY = sideName === 'player' ? ARENA_H - 8 : 8;
        cmd.y += (targetY - cmd.y) * Math.min(1, clampedDt * 3.5);
        cmd.x += cmd.dir * 52 * clampedDt;
        if (cmd.x < 110) {
          cmd.x = 110;
          cmd.dir = 1;
        } else if (cmd.x > ARENA_W - 110) {
          cmd.x = ARENA_W - 110;
          cmd.dir = -1;
        }
      }

      // 兵营与神坛计时出兵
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

    // 5. 飞行弹道（弓箭、五光石、仙珠）更新
    this._stepProjectiles(clampedDt);

    // 6. 飘字更新
    for (let i = this.damageNums.length - 1; i >= 0; i--) {
      const d = this.damageNums[i];
      d.timer -= clampedDt;
      d.y -= 24 * clampedDt;
      if (d.timer <= 0) this.damageNums.splice(i, 1);
    }

    // 7. 清理死亡单位
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      if (u.hp <= 0) {
        this.emit({ type: 'death', side: u.side, x: u.x, y: u.y, isHero: u.isHero });
        this.units.splice(i, 1);
      }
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

  // 通用 AI 决策器（可用于 enemy，也可在 simulate.mjs 中同时驱动 player 实现全自动平衡测试）
  stepAI(side, dt) {
    if (this.winner) return;
    const s = this.sides[side];
    s.aiTimer -= dt * (side === 'enemy' ? this.aiDifficulty : 1);
    if (s.aiTimer > 0) return;
    s.aiTimer = 0.72 + this.rng() * 0.42;

    // 1. 优先施放就绪的主动神通（敌军较多时）
    const opp = side === 'player' ? 'enemy' : 'player';
    const oppUnits = this.units.filter((u) => u.side === opp && u.hp > 0);
    if (oppUnits.length >= 4) {
      const readyArt = s.activeArts.find((a) => a.cooldown <= 0);
      if (readyArt) {
        const focus = oppUnits[Math.floor(oppUnits.length / 2)];
        this.castDivineArt(side, readyArt.artId, focus.x, focus.y);
        return;
      }
    }

    // 2. 尝试处理手牌：优先级 武将合体 > 铁锹扩建 > 兵营合并升级 > 放置空位
    const bestMove = this._pickBestAIMove(side);
    if (bestMove) {
      this.dropTrayItem(side, bestMove.trayIdx, bestMove.r, bestMove.c);
      return;
    }

    // 3. 手牌无可用动作或已空，且灵力够召唤时执行召唤
    const cost = this.getSummonCost(side);
    if (s.spirit >= cost) {
      this.summon(side);
    }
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
          if (!check.ok) continue;
          let score = 0;
          if (check.action === 'fuse') score = 120;
          else if (check.action === 'expand') score = 95;
          else if (check.action === 'merge') score = 70 + (check.nextLevel || 2) * 8;
          else if (check.action === 'place') {
            score = item.kind === 'heroPart' ? 48 : 55;
            // 优先前排位置
            if ((side === 'player' && r === 0) || (side === 'enemy' && r === 2)) score += 6;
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
      const opp = ef.side === 'player' ? 'enemy' : 'player';

      if (ef.kind === 'bamboo_scroll') {
        ef.y += ef.dir * ef.speed * dt;
        for (const u of this.units) {
          if (u.side === opp && !ef.hitIds.has(u.id) && Math.abs(u.y - ef.y) < 30) {
            ef.hitIds.add(u.id);
            this._damageUnit(u, 96, ef.side, true);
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
    // 1. 轻微单位间推挤，让墨兵自然排成军阵而非重叠为一点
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
          const ny = dy / d;
          a.x = Math.max(22, Math.min(ARENA_W - 22, a.x - nx * push));
          b.x = Math.max(22, Math.min(ARENA_W - 22, b.x + nx * push));
        }
      }
    }

    // 2. 逐单位状态更新、索敌、移动与攻击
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

      // 寻找最近敌方单位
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

      // 若已靠近敌方主营且无贴身敌军，或敌方无单位，则直击主营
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
        // 进入射程，攻击敌方单位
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
            this._damageUnit(target, dmg, u.side, false);
          }
          if (u.isHero) this._onHeroAttack(u, target, oppSide);
        }
      } else {
        // 向前行军或向索敌目标靠拢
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
          // 靠近主营中心推进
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
        const fakeCell = { troopId: 'spear', level: 3, c: 2 };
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
      // 通用横扫/震荡
      for (const e of enemies) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 84) {
          this._damageUnit(e, baseSkillDmg, heroUnit.side, true);
        }
      }
    }

    // 若攻击目标为主营且附近无敌兵，神兵技也可轰击主营
    if (!primaryTarget) {
      this._damageBase(oppSide, Math.round(baseSkillDmg * 0.6), heroUnit.side);
    }

    this.effects.push({
      id: this.nextEffectId++,
      kind: 'weapon_burst',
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
