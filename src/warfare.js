// 《理想之城 · 罗马帝国争霸》确定性城邦军事引擎与 90 秒异步攻城模拟器（客户端与服务端共用，支持确定性防作弊回放校验！）
import {
  FACILITY_MAP,
  MAP_BY_ID,
  MAX_GRID_SIZE,
  SECTOR_SIZE,
  CORE_SECTOR_IDS,
  getFacilityFootprint,
} from './config.js';

export const SCOUT_SECONDS = 20;
export const BATTLE_SECONDS = 90;
export const SIM_STEP = 0.1; // 10 Hz 确定性仿真步长（客户端与服务器严格同频）
export const UNPROTECTED_LOOT_PCT = 0.18;
export const SAFE_CASH_FLOOR = 350;
export const SAFE_SUPPLIES_FLOOR = 30;
export const REROLL_COST = 100;
export const SHIELD_HOURS_BY_STARS = { 0: 0, 1: 8, 2: 16, 3: 24 };
export const ELO_DELTA_BY_STARS = {
  0: { atk: -10, def: 12 },
  1: { atk: 10, def: -6 },
  2: { atk: 20, def: -12 },
  3: { atk: 30, def: -18 },
};

// 四大经典罗马帝国兵种（重步兵 > 骑兵 > 弓弩/攻城 > 重步兵；攻城器械 ×3.0 破墙/拆塔）
export const ROMAN_UNITS = [
  {
    id: 'legionary',
    name: '罗马重步兵',
    short: '重步兵',
    icon: '🛡',
    color: '#DC2626',
    accent: '#FCA5A5',
    hp: 165,
    atk: 20,
    range: 0.95,
    speed: 1.65,
    atkCd: 0.95,
    costCash: 45,
    costSupplies: 8,
    popCost: 2,
    upkeep: 1,
    reqFacility: 'barracks',
    counter: { cavalry: 1.35 },
    roleDesc: '前排方阵肉盾，克制骑兵 +35%，可结龟甲阵抗箭雨',
  },
  {
    id: 'archer',
    name: '辅助弓弩手',
    short: '弓弩手',
    icon: '🏹',
    color: '#F59E0B',
    accent: '#FDE68A',
    hp: 92,
    atk: 23,
    range: 3.85,
    speed: 1.8,
    atkCd: 1.0,
    costCash: 55,
    costSupplies: 10,
    popCost: 2,
    upkeep: 1,
    reqFacility: 'barracks',
    canShootOverWalls: true,
    counter: { legionary: 1.35 },
    roleDesc: '远程越墙齐射，克制重步兵 +35%，畏惧骑兵突袭',
  },
  {
    id: 'cavalry',
    name: '帝国骑兵',
    short: '帝国骑兵',
    icon: '🐎',
    color: '#EA580C',
    accent: '#FDBA74',
    hp: 142,
    atk: 28,
    range: 1.05,
    speed: 2.85,
    atkCd: 0.88,
    costCash: 85,
    costSupplies: 16,
    popCost: 3,
    upkeep: 2,
    reqFacility: 'cavalry_stable',
    counter: { archer: 1.4, siege_ram: 1.4 },
    roleDesc: '高速两翼包抄，克制弓弩与攻城器械 +40%',
  },
  {
    id: 'siege_ram',
    name: '攻城器械',
    short: '攻城车',
    icon: '🪵',
    color: '#92400E',
    accent: '#FDE68A',
    hp: 260,
    atk: 36,
    range: 1.45,
    speed: 1.15,
    atkCd: 1.45,
    costCash: 135,
    costSupplies: 26,
    popCost: 4,
    upkeep: 3,
    reqFacility: 'siege_workshop',
    wallMult: 3.0,
    towerMult: 3.0,
    bldgMult: 1.65,
    counter: {},
    roleDesc: '破城利器：对城墙/城门/防御塔造成 ×3.0 巨额伤害',
  },
];

export const ROMAN_UNIT_MAP = Object.fromEntries(ROMAN_UNITS.map((u) => [u.id, u]));
export const ROMAN_UNIT_IDS = ROMAN_UNITS.map((u) => u.id);

// 三大罗马统帅主动战术（攻城战中可随时施放）
export const COMMANDER_TACTICS = [
  {
    id: 'testudo',
    name: '龟甲阵',
    short: '龟甲阵',
    icon: '🛡',
    color: '#F59E0B',
    duration: 6,
    cooldown: 22,
    reqWarSenate: false,
    desc: '6 秒内己方重步兵与攻城车所受箭塔/弓弩伤害 -45%',
  },
  {
    id: 'eagle_charge',
    name: '鹰旗冲锋',
    short: '鹰旗冲锋',
    icon: '🦅',
    color: '#EF4444',
    duration: 6,
    cooldown: 24,
    reqWarSenate: false,
    desc: '6 秒内全军移动速度 +30%、攻击伤害 +25%',
  },
  {
    id: 'siege_volley',
    name: '攻城集火',
    short: '攻城集火',
    icon: '☄',
    color: '#FB923C',
    duration: 2.5,
    cooldown: 20,
    reqWarSenate: true,
    damage: 280,
    desc: '需元老院军政厅：向指定或最近防御塔/城墙倾泻 280 点远程齐射伤害',
  },
];

export const COMMANDER_TACTIC_MAP = Object.fromEntries(COMMANDER_TACTICS.map((t) => [t.id, t]));

// 五大罗马帝国军阶天梯
export const EMPIRE_LEAGUES = [
  { id: 'centurion', name: '百夫长', en: 'CENTURION', minElo: 0, badge: '🥉', color: '#D97706' },
  { id: 'tribune', name: '护民官', en: 'TRIBUNE', minElo: 1100, badge: '🥈', color: '#94A3B8' },
  { id: 'legate', name: '军团长', en: 'LEGATE', minElo: 1300, badge: '🥇', color: '#FBBF24' },
  { id: 'consul', name: '执政官', en: 'CONSUL', minElo: 1550, badge: '💎', color: '#38BDF8' },
  { id: 'imperator', name: '凯撒大帝', en: 'IMPERATOR', minElo: 1850, badge: '👑', color: '#F43F5E' },
];

export const EMPIRE_BANNERS = ['🦅', '🛡', '⚔', '🏛', '🦁', '👑', '🔥', '⚓'];

export function createEmptyArmy() {
  return { legionary: 0, archer: 0, cavalry: 0, siege_ram: 0 };
}

export function normalizeArmy(raw) {
  const out = createEmptyArmy();
  if (!raw || typeof raw !== 'object') return out;
  for (const id of ROMAN_UNIT_IDS) {
    const n = Number(raw[id]);
    out[id] = Number.isFinite(n) ? Math.max(0, Math.min(200, Math.floor(n))) : 0;
  }
  return out;
}

export function getArmyPop(army) {
  let pop = 0;
  if (!army) return 0;
  for (const u of ROMAN_UNITS) {
    pop += (army[u.id] || 0) * u.popCost;
  }
  return pop;
}

export function getArmyCount(army) {
  if (!army) return 0;
  return ROMAN_UNIT_IDS.reduce((acc, id) => acc + (army[id] || 0), 0);
}

export function getArmyUpkeep(army) {
  if (!army) return 0;
  let up = 0;
  for (const u of ROMAN_UNITS) up += (army[u.id] || 0) * u.upkeep;
  return up;
}

export function getArmyPower(army, happiness = 75) {
  if (!army) return 0;
  const morale = getMoraleMultiplier(happiness);
  let p = 0;
  for (const u of ROMAN_UNITS) {
    const cnt = army[u.id] || 0;
    const unitVal = u.id === 'siege_ram' ? 36 : u.id === 'cavalry' ? 24 : u.id === 'archer' ? 16 : 15;
    p += cnt * unitVal;
  }
  return Math.round(p * morale);
}

export function getEmpireLeague(elo = 1000) {
  let best = EMPIRE_LEAGUES[0];
  for (const lg of EMPIRE_LEAGUES) {
    if (elo >= lg.minElo) best = lg;
  }
  return best;
}

export function getMoraleMultiplier(happiness = 75) {
  if (happiness >= 75) return 1.15;
  if (happiness < 50) return 0.85;
  return 1.0;
}

export function computeVaultProtection(buildings = []) {
  let best = 0;
  for (const b of buildings) {
    if (!b || b.id !== 'treasury_vault') continue;
    const def = FACILITY_MAP.treasury_vault;
    const lv = Math.max(1, Math.min(3, Math.floor(b.level || 1)));
    const pct = def?.vaultProtectPct?.[lv - 1] ?? 0.5;
    if (pct > best) best = pct;
  }
  return best;
}

export function computeCityCombatPower({ mayorTier = 1, buildings = [], army = null, garrison = null, happiness = 75, innovation = 40 } = {}) {
  let defScore = mayorTier * 85 + Math.round(innovation * 1.4);
  for (const b of buildings) {
    const def = FACILITY_MAP[b.id];
    if (!def) continue;
    const lv = Math.max(1, Math.min(3, Math.floor(b.level || 1)));
    const lvMult = 1 + (lv - 1) * 0.35;
    if (def.defenseScore) {
      defScore += def.defenseScore * lvMult;
    } else if (b.id === 'city_hall') {
      defScore += 180 * lvMult;
    } else if (def.worldWonder) {
      defScore += 65;
    } else if (b.id === 'stadium' || b.id === 'university') {
      defScore += 30;
    }
  }
  const armyScore = getArmyPower(army, happiness) + Math.round(getArmyPower(garrison, happiness) * 1.15);
  return Math.max(120, Math.round(defScore + armyScore));
}

export function makeSeededRng(seed = 20261229) {
  let s = (Number(seed) >>> 0) || 20261229;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateCityId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'RM-';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function generatePlayerToken() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = 'tok_';
  for (let i = 0; i < 28; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

// 从 CityEngine 导出紧凑的城防联机快照（约 4~14 KB，含完整城防/桥梁/关键建筑/地形/驻军）
export function extractWarSnapshot(eng) {
  const buildings = [];
  let maxKeyBuildings = 0;
  for (const t of eng.grid) {
    if (!t.building) continue;
    const b = t.building;
    const def = FACILITY_MAP[b.id];
    if (!def) continue;
    const isEssential =
      b.id === 'city_hall' ||
      def.cat === 'military' ||
      !!b.isBridge ||
      def.worldWonder ||
      b.id === 'stadium' ||
      b.id === 'university' ||
      b.id === 'industrial';
    if (isEssential || (!def.isRoad && !def.isTrack && maxKeyBuildings < 90)) {
      if (!isEssential) maxKeyBuildings += 1;
      buildings.push({
        x: t.x,
        y: t.y,
        id: b.id,
        level: Math.max(1, Math.min(3, Math.floor(b.level || 1))),
        isBridge: !!b.isBridge,
        wallMask: b.wallMask || 0,
      });
    } else if (def.isRoad) {
      // 保留所有主干道/道路用于渲染敌城真实街区
      buildings.push({
        x: t.x,
        y: t.y,
        id: b.id,
        level: 1,
        isBridge: !!b.isBridge,
        roadMask: b.roadMask || 0,
      });
    }
  }
  const wp = eng.warProfile || {};
  const garrison = normalizeArmy(eng.garrison);
  const power = computeCityCombatPower({
    mayorTier: eng.mayorTier || 1,
    buildings,
    army: eng.army,
    garrison,
    happiness: eng.stats?.happiness ?? 75,
    innovation: eng.stats?.cityDimensions?.innovation ?? 40,
  });
  const elo = Number.isFinite(wp.elo) ? Math.round(wp.elo) : 1000;
  return {
    version: 1,
    cityId: wp.cityId || 'RM-LOCAL1',
    cityName: eng.cityName || eng.mapDef?.name || '罗马新城',
    banner: wp.banner || '🦅',
    mapId: eng.mapId || 'sunny_bay',
    mayorTier: eng.mayorTier || 1,
    population: Math.round(eng.stats?.population || 0),
    happiness: Math.round(eng.stats?.happiness ?? 75),
    cash: Math.max(0, Math.round(eng.cash || 0)),
    warSupplies: Math.max(0, Math.round(eng.warSupplies || 0)),
    innovation: Math.round(eng.stats?.cityDimensions?.innovation ?? 40),
    power,
    elo,
    league: getEmpireLeague(elo).id,
    shieldUntil: wp.shieldUntil || 0,
    unlockedSectors: Array.from(eng.unlockedSectors || CORE_SECTOR_IDS).sort(),
    cityHallPos: [...(eng.stats?.cityHallPos || eng.mapDef?.cityHallPos || [23, 22])],
    garrison,
    buildings,
    isNpc: false,
  };
}

// 5 座精选罗马帝国战役 NPC 城邦（离线游玩 / 小人数服务器无缝补位，建于真实 48×48 地形并带真实城墙、箭塔与河桥防线）
function buildNpcCity({ cityId, cityName, banner, mapId, mayorTier, elo, cash, warSupplies, happiness, population, garrison, extraSectors, fortRing, towers, bastions, extras }) {
  const mapDef = MAP_BY_ID[mapId] || MAP_BY_ID.sunny_bay;
  const [hx, hy] = mapDef.cityHallPos;
  const unlockedSectors = Array.from(new Set([...CORE_SECTOR_IDS, ...(extraSectors || [])])).sort();
  const occupied = new Set();
  const buildings = [];

  const isUnlocked = (x, y) => {
    if (x < 0 || y < 0 || x >= MAX_GRID_SIZE || y >= MAX_GRID_SIZE) return false;
    const sx = Math.floor(x / SECTOR_SIZE);
    const sy = Math.floor(y / SECTOR_SIZE);
    return unlockedSectors.includes(`${sx},${sy}`);
  };
  const tryPlace = (x, y, id, level = 1) => {
    const def = FACILITY_MAP[id];
    if (!def) return false;
    const [fw, fh] = getFacilityFootprint(def);
    for (let dy = 0; dy < fh; dy++) {
      for (let dx = 0; dx < fw; dx++) {
        const cx = x + dx;
        const cy = y + dy;
        if (!isUnlocked(cx, cy)) return false;
        if (occupied.has(`${cx},${cy}`)) return false;
        const ter = mapDef.terrainAt(cx, cy);
        if (ter === 'water' && !def.canBridgeWater && !def.canBuildOnWater) return false;
      }
    }
    for (let dy = 0; dy < fh; dy++) {
      for (let dx = 0; dx < fw; dx++) occupied.add(`${x + dx},${y + dy}`);
    }
    buildings.push({ x, y, id, level, isBridge: mapDef.terrainAt(x, y) === 'water' && !!def.canBridgeWater });
    return true;
  };

  tryPlace(hx, hy, 'city_hall', Math.min(3, mayorTier));
  tryPlace(hx + 2, hy, 'treasury_vault', Math.min(3, mayorTier));
  tryPlace(hx - 3, hy - 1, 'barracks', 1);
  if (mayorTier >= 2) tryPlace(hx + 3, hy - 2, 'war_senate', 1);
  if (mayorTier >= 2) tryPlace(hx - 3, hy + 2, 'cavalry_stable', 1);
  if (mayorTier >= 3) tryPlace(hx + 3, hy + 2, 'siege_workshop', 1);

  // 十字主干道 + 凯旋城门
  for (let d = -fortRing; d <= fortRing; d++) {
    if (d !== 0) {
      if (Math.abs(d) === fortRing) {
        tryPlace(hx + d, hy + 1, 'city_gate', Math.min(3, mayorTier));
        tryPlace(hx, hy + d, 'city_gate', Math.min(3, mayorTier));
      } else {
        tryPlace(hx + d, hy + 1, 'road', 1);
        tryPlace(hx, hy + d, 'road', 1);
      }
    }
  }

  // 环形石砌城墙
  const r = fortRing;
  for (let dx = -r; dx <= r; dx++) {
    tryPlace(hx + dx, hy - r, 'city_wall', Math.min(3, mayorTier));
    tryPlace(hx + dx, hy + r, 'city_wall', Math.min(3, mayorTier));
  }
  for (let dy = -r + 1; dy <= r - 1; dy++) {
    tryPlace(hx - r, hy + dy, 'city_wall', Math.min(3, mayorTier));
    tryPlace(hx + r, hy + dy, 'city_wall', Math.min(3, mayorTier));
  }

  // 箭塔与投石堡垒
  for (const [tx, ty] of towers || []) tryPlace(hx + tx, hy + ty, 'watch_tower', Math.min(3, mayorTier));
  for (const [bx, by] of bastions || []) tryPlace(hx + bx, hy + by, 'siege_bastion', Math.min(3, mayorTier));
  for (const [ex, ey, eid, elv] of extras || []) tryPlace(hx + ex, hy + ey, eid, elv || 1);

  // 自动补全墙体衔接掩码
  const wallSet = new Set(buildings.filter((b) => b.id === 'city_wall' || b.id === 'city_gate').map((b) => `${b.x},${b.y}`));
  for (const b of buildings) {
    if (b.id === 'city_wall' || b.id === 'city_gate') {
      let m = 0;
      if (wallSet.has(`${b.x},${b.y - 1}`)) m |= 1;
      if (wallSet.has(`${b.x + 1},${b.y}`)) m |= 2;
      if (wallSet.has(`${b.x},${b.y + 1}`)) m |= 4;
      if (wallSet.has(`${b.x - 1},${b.y}`)) m |= 8;
      b.wallMask = m;
    }
  }

  const normGarrison = normalizeArmy(garrison);
  const power = computeCityCombatPower({ mayorTier, buildings, garrison: normGarrison, happiness, innovation: 40 + mayorTier * 10 });
  return {
    version: 1,
    cityId,
    cityName,
    banner,
    mapId,
    mayorTier,
    population,
    happiness,
    cash,
    warSupplies,
    innovation: 40 + mayorTier * 10,
    power,
    elo,
    league: getEmpireLeague(elo).id,
    shieldUntil: 0,
    unlockedSectors,
    cityHallPos: [hx, hy],
    garrison: normGarrison,
    buildings,
    isNpc: true,
  };
}

let _npcCache = null;
export function getNpcEmpireCities() {
  if (_npcCache) return _npcCache;
  _npcCache = [
    buildNpcCity({
      cityId: 'NPC-GAUL01',
      cityName: '高卢木寨 · 阿莱西亚',
      banner: '🛡',
      mapId: 'sunny_bay',
      mayorTier: 1,
      elo: 960,
      cash: 2200,
      warSupplies: 140,
      happiness: 72,
      population: 120,
      garrison: { legionary: 3, archer: 2, cavalry: 0, siege_ram: 0 },
      fortRing: 4,
      towers: [[-3, -3], [3, -3], [-3, 3]],
      bastions: [],
      extras: [[-2, -2, 'residential', 1], [1, -2, 'commercial', 1], [-1, 2, 'industrial', 1]],
    }),
    buildNpcCity({
      cityId: 'NPC-CART02',
      cityName: '迦太基海港要塞',
      banner: '⚓',
      mapId: 'emerald_coast',
      mayorTier: 2,
      elo: 1140,
      cash: 4200,
      warSupplies: 240,
      happiness: 78,
      population: 320,
      garrison: { legionary: 5, archer: 4, cavalry: 2, siege_ram: 0 },
      extraSectors: ['2,4', '3,4'],
      fortRing: 5,
      towers: [[-4, -4], [4, -4], [-4, 4], [4, 4]],
      bastions: [],
      extras: [[-2, -2, 'residential', 2], [2, -2, 'commercial', 2], [-2, 3, 'park', 1], [1, 3, 'stadium', 1]],
    }),
    buildNpcCity({
      cityId: 'NPC-SPAR03',
      cityName: '斯巴达双河险关',
      banner: '⚔',
      mapId: 'twin_rivers',
      mayorTier: 3,
      elo: 1340,
      cash: 6800,
      warSupplies: 380,
      happiness: 80,
      population: 620,
      garrison: { legionary: 8, archer: 5, cavalry: 4, siege_ram: 1 },
      extraSectors: ['4,2', '4,3'],
      fortRing: 5,
      towers: [[-4, -4], [4, -4], [-4, 4], [4, 4], [0, -4]],
      bastions: [[-2, -3]],
      extras: [[2, 3, 'university', 1], [-3, 1, 'commercial', 3]],
    }),
    buildNpcCity({
      cityId: 'NPC-ALEX04',
      cityName: '亚历山大灯塔名城',
      banner: '🦁',
      mapId: 'sunny_bay',
      mayorTier: 4,
      elo: 1580,
      cash: 9800,
      warSupplies: 540,
      happiness: 84,
      population: 980,
      garrison: { legionary: 10, archer: 8, cavalry: 6, siege_ram: 2 },
      extraSectors: ['2,1', '3,1', '4,2', '2,4'],
      fortRing: 6,
      towers: [[-5, -5], [5, -5], [-5, 5], [5, 5], [0, -5], [0, 5]],
      bastions: [[-3, -4], [2, 3]],
      extras: [[-1, -3, 'university', 1], [4, -1, 'grand_hotel', 1], [-4, 2, 'opera_house', 1]],
    }),
    buildNpcCity({
      cityId: 'NPC-ROME05',
      cityName: '君士坦丁帝国皇都',
      banner: '👑',
      mapId: 'twin_rivers',
      mayorTier: 5,
      elo: 1880,
      cash: 15000,
      warSupplies: 820,
      happiness: 88,
      population: 1480,
      garrison: { legionary: 14, archer: 10, cavalry: 8, siege_ram: 3 },
      extraSectors: ['2,1', '3,1', '1,2', '4,2', '1,3', '4,3'],
      fortRing: 6,
      towers: [[-5, -5], [5, -5], [-5, 5], [5, 5], [-5, 0], [5, 0]],
      bastions: [[-3, -4], [2, -4], [-3, 3]],
      extras: [[2, 3, 'university', 1], [-2, -1, 'eiffel_tower', 1], [4, 2, 'statue_liberty', 1]],
    }),
  ];
  return _npcCache;
}

export function pickFallbackOpponents(targetPower = 600, excludeIds = []) {
  const ex = new Set(excludeIds);
  const pool = getNpcEmpireCities().filter((c) => !ex.has(c.cityId));
  return pool
    .slice()
    .sort((a, b) => Math.abs(a.power - targetPower) - Math.abs(b.power - targetPower))
    .slice(0, 3);
}

// =========================================================================
// 确定性 90 秒异步攻城战模拟器（SiegeBattle）
// 支持实时 60 FPS 客户端渲染 + 服务端无头 100% 确定性回放防作弊校验！
// =========================================================================
export class SiegeBattle {
  constructor({
    defenderSnapshot,
    attackerArmy,
    attackerHappiness = 75,
    attackerName = '我方城邦',
    attackerCityId = 'RM-LOCAL1',
    hasWarSenate = false,
    seed = 20261229,
    replayCommands = null,
    isReplay = false,
    friendly = false,
    revengeOf = null,
  }) {
    this.defender = defenderSnapshot;
    this.mapDef = MAP_BY_ID[defenderSnapshot.mapId] || MAP_BY_ID.sunny_bay;
    this.attackerName = attackerName;
    this.attackerCityId = attackerCityId;
    this.attackerHappiness = attackerHappiness;
    this.attackerMorale = getMoraleMultiplier(attackerHappiness);
    this.defenderMorale = getMoraleMultiplier(defenderSnapshot.happiness ?? 75);
    this.hasWarSenate = !!hasWarSenate;
    this.seed = (Number(seed) >>> 0) || 20261229;
    this.rng = makeSeededRng(this.seed);
    this.friendly = !!friendly;
    this.revengeOf = revengeOf || null;
    this.isReplay = !!isReplay;
    this.replayCommands = Array.isArray(replayCommands) ? replayCommands.slice().sort((a, b) => (a.tick || 0) - (b.tick || 0)) : [];
    this._replayCursor = 0;

    this.initialArmy = normalizeArmy(attackerArmy);
    this.remainingArmy = { ...this.initialArmy };
    this.commandLog = [];

    this.phase = 'scout'; // 'scout' | 'fighting' | 'finished'
    this.scoutLeft = SCOUT_SECONDS;
    this.battleLeft = BATTLE_SECONDS;
    this.tick = 0;
    this._accum = 0;
    this.finishedReason = '';

    // 活跃战术状态与冷却
    this.tacticCd = { testudo: 0, eagle_charge: 0, siege_volley: 0 };
    this.tacticActive = { testudo: 0, eagle_charge: 0, siege_volley: 0 };
    this.tacticFx = []; // 仅用于视觉呈现的特效粒子/光环

    // 解锁领土网格与地形/桥梁/建筑初始化
    this.unlockedSet = new Set(defenderSnapshot.unlockedSectors || CORE_SECTOR_IDS);
    this.bridges = new Set();
    this.tileBlockedByBldg = new Map(); // "x,y" -> targetObj
    this.targets = [];
    this.units = [];
    this.projectiles = [];
    this.nextUnitId = 1;
    this._garrisonSpawned = false;
    this.garrisonRemaining = normalizeArmy(defenderSnapshot.garrison);
    this.destroyedCount = 0;
    this.totalWeight = 0;
    this.destroyedWeight = 0;
    this.cityHallTarget = null;
    this.vaultTargets = [];
    this.events = [];

    this._initMapAndTargets();
    this.deployTiles = this._computeDeployTiles();
    this.deployTileSet = new Set(this.deployTiles.map((p) => `${p.x},${p.y}`));
  }

  _isUnlocked(x, y) {
    if (x < 0 || y < 0 || x >= MAX_GRID_SIZE || y >= MAX_GRID_SIZE) return false;
    const sx = Math.floor(x / SECTOR_SIZE);
    const sy = Math.floor(y / SECTOR_SIZE);
    return this.unlockedSet.has(`${sx},${sy}`);
  }

  _terrainAt(x, y) {
    if (x < 0 || y < 0 || x >= MAX_GRID_SIZE || y >= MAX_GRID_SIZE) return 'water';
    return this.mapDef.terrainAt(x, y);
  }

  isWalkableTerrain(x, y) {
    if (!this._isUnlocked(x, y)) return false;
    const ter = this._terrainAt(x, y);
    if (ter === 'water') return this.bridges.has(`${x},${y}`);
    return true;
  }

  _initMapAndTargets() {
    const bldgs = this.defender.buildings || [];
    let tid = 1;
    for (const b of bldgs) {
      const def = FACILITY_MAP[b.id];
      if (!def) continue;
      const [fw, fh] = getFacilityFootprint(def);
      if (b.isBridge || (def.canBridgeWater && this._terrainAt(b.x, b.y) === 'water')) {
        this.bridges.add(`${b.x},${b.y}`);
      }
      // 道路/纯轨道不作为摧毁目标，但城门/城墙/防御塔/市政厅/金库/军事建筑/核心市政建筑均可被攻占
      if (def.isRoad || def.isTrack) continue;
      const lv = Math.max(1, Math.min(3, Math.floor(b.level || 1)));
      const lvMult = 1 + (lv - 1) * 0.35;
      const baseHp =
        b.id === 'city_hall'
          ? 1450
          : def.defenseHp || (def.worldWonder ? 860 : fw > 1 || fh > 1 ? 560 : 320);
      const maxHp = Math.round(baseHp * lvMult);
      const isWall = !!def.isWall;
      const isGate = !!def.isGate;
      const isTower = !!def.isDefenseTower;
      const isVault = !!def.isVault;
      const isHall = b.id === 'city_hall';
      const weight = isHall ? 25 : isTower ? 14 : isVault ? 12 : isGate ? 8 : isWall ? 3 : def.cat === 'military' ? 10 : 5;
      const cx = b.x + (fw - 1) * 0.5;
      const cy = b.y + (fh - 1) * 0.5;
      const onHill = this._terrainAt(b.x, b.y) === 'hill';
      const hillMul = isTower && onHill ? 1 + (def.hillBonus || 0.2) : 1;

      const obj = {
        uid: tid++,
        x: b.x,
        y: b.y,
        cx,
        cy,
        fw,
        fh,
        id: b.id,
        level: lv,
        hp: maxHp,
        maxHp,
        weight,
        isWall,
        isGate,
        isTower,
        isVault,
        isHall,
        onHill,
        attackRange: isTower ? Number(((def.attackRange || 4.5) * hillMul).toFixed(2)) : 0,
        attackDamage: isTower ? Math.round((def.attackDamage || 28) * hillMul * lvMult * this.defenderMorale) : 0,
        attackRate: isTower ? def.attackRate || 1.1 : 0,
        splashRadius: isTower ? def.splashRadius || 0 : 0,
        cd: 0,
        destroyed: false,
      };
      this.targets.push(obj);
      this.totalWeight += weight;
      if (isHall) this.cityHallTarget = obj;
      if (isVault) this.vaultTargets.push(obj);

      for (let dy = 0; dy < fh; dy++) {
        for (let dx = 0; dx < fw; dx++) {
          this.tileBlockedByBldg.set(`${b.x + dx},${b.y + dy}`, obj);
        }
      }
    }

    // 保底确保存在市政厅目标
    if (!this.cityHallTarget) {
      const [hx, hy] = this.defender.cityHallPos || this.mapDef.cityHallPos || [23, 22];
      const hall = {
        uid: tid++,
        x: hx,
        y: hy,
        cx: hx,
        cy: hy,
        fw: 1,
        fh: 1,
        id: 'city_hall',
        level: 1,
        hp: 1450,
        maxHp: 1450,
        weight: 25,
        isWall: false,
        isGate: false,
        isTower: false,
        isVault: false,
        isHall: true,
        onHill: false,
        attackRange: 0,
        attackDamage: 0,
        attackRate: 0,
        splashRadius: 0,
        cd: 0,
        destroyed: false,
      };
      this.targets.push(hall);
      this.cityHallTarget = hall;
      this.totalWeight += hall.weight;
      this.tileBlockedByBldg.set(`${hx},${hy}`, hall);
    }
  }

  _computeDeployTiles() {
    const out = [];
    for (let y = 0; y < MAX_GRID_SIZE; y++) {
      for (let x = 0; x < MAX_GRID_SIZE; x++) {
        if (!this._isUnlocked(x, y)) continue;
        const ter = this._terrainAt(x, y);
        if (ter === 'water') continue;
        if (this.tileBlockedByBldg.has(`${x},${y}`)) continue;
        const touchesLocked =
          !this._isUnlocked(x - 1, y) ||
          !this._isUnlocked(x + 1, y) ||
          !this._isUnlocked(x, y - 1) ||
          !this._isUnlocked(x, y + 1);
        const isBeachhead =
          ter === 'sand' &&
          (this._terrainAt(x - 1, y) === 'water' ||
            this._terrainAt(x + 1, y) === 'water' ||
            this._terrainAt(x, y - 1) === 'water' ||
            this._terrainAt(x, y + 1) === 'water');
        if (touchesLocked || isBeachhead) {
          out.push({ x, y, kind: isBeachhead ? 'beach' : 'border' });
        }
      }
    }
    return out;
  }

  findNearestDeployTile(gx, gy, maxDist = 4.5) {
    if (this.deployTileSet.has(`${gx},${gy}`)) return { x: gx, y: gy };
    let best = null;
    let bestD = Infinity;
    for (const p of this.deployTiles) {
      const d = Math.hypot(p.x - gx, p.y - gy);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best && bestD <= maxDist ? { x: best.x, y: best.y } : null;
  }

  deploy(unitId, gx, gy, { fromReplay = false } = {}) {
    if (this.phase === 'finished') return { ok: false, reason: '战斗已结束' };
    const uDef = ROMAN_UNIT_MAP[unitId];
    if (!uDef) return { ok: false, reason: '未知兵种' };
    if ((this.remainingArmy[unitId] || 0) <= 0) return { ok: false, reason: `${uDef.short}已全部投入战场` };
    const spot = this.findNearestDeployTile(Math.round(gx), Math.round(gy), fromReplay ? 6 : 4.5);
    if (!spot) return { ok: false, reason: '请部署在绿色边界或金色海滩登陆点' };

    if (this.phase === 'scout') {
      this.phase = 'fighting';
      this.scoutLeft = 0;
    }

    this.remainingArmy[unitId] -= 1;
    if (!fromReplay) {
      this.commandLog.push({ tick: this.tick, type: 'deploy', unitId, gx: spot.x, gy: spot.y });
    }
    this._spawnUnit('attacker', unitId, spot.x + (this.rng() - 0.5) * 0.24, spot.y + (this.rng() - 0.5) * 0.24);
    return { ok: true, x: spot.x, y: spot.y };
  }

  useTactic(tacticId, gx = null, gy = null, { fromReplay = false } = {}) {
    if (this.phase === 'finished') return { ok: false, reason: '战斗已结束' };
    const tac = COMMANDER_TACTIC_MAP[tacticId];
    if (!tac) return { ok: false, reason: '未知战术' };
    if (tac.reqWarSenate && !this.hasWarSenate) return { ok: false, reason: '需建成「元老院军政厅」解锁此战术' };
    if ((this.tacticCd[tacticId] || 0) > 0) return { ok: false, reason: `冷却中（${Math.ceil(this.tacticCd[tacticId])}s）` };
    if (this.phase === 'scout') {
      this.phase = 'fighting';
      this.scoutLeft = 0;
    }

    const cdMul = this.hasWarSenate ? 0.8 : 1.0;
    this.tacticCd[tacticId] = Number((tac.cooldown * cdMul).toFixed(1));
    this.tacticActive[tacticId] = tac.duration;
    const tx = Number.isFinite(gx) ? Math.round(gx) : null;
    const ty = Number.isFinite(gy) ? Math.round(gy) : null;
    if (!fromReplay) {
      this.commandLog.push({ tick: this.tick, type: 'tactic', tacticId, gx: tx, gy: ty });
    }

    if (tacticId === 'siege_volley') {
      const alivePriority = this.targets.filter((t) => !t.destroyed && (t.isTower || t.isWall || t.isGate));
      const fallbackTargets = this.targets.filter((t) => !t.destroyed);
      const pool = alivePriority.length ? alivePriority : fallbackTargets;
      if (pool.length) {
        let best = pool[0];
        if (tx != null && ty != null) {
          let bestD = Infinity;
          for (const t of pool) {
            const d = Math.hypot(t.cx - tx, t.cy - ty);
            if (d < bestD) {
              bestD = d;
              best = t;
            }
          }
        }
        this._damageBuilding(best, tac.damage || 280);
        this.tacticFx.push({ type: 'volley', x: best.cx, y: best.cy, ttl: 1.6, color: tac.color });
      }
    } else {
      this.tacticFx.push({ type: tacticId, x: this.cityHallTarget.cx, y: this.cityHallTarget.cy, ttl: tac.duration, color: tac.color });
    }
    this.events.push({ type: 'tactic', id: tacticId, name: tac.name });
    return { ok: true, tactic: tac };
  }

  _spawnUnit(side, unitId, x, y) {
    const def = ROMAN_UNIT_MAP[unitId];
    const morale = side === 'attacker' ? this.attackerMorale : this.defenderMorale;
    const maxHp = Math.round(def.hp * morale);
    this.units.push({
      uid: this.nextUnitId++,
      side, // 'attacker' | 'defender'
      id: unitId,
      x,
      y,
      hp: maxHp,
      maxHp,
      atk: Math.round(def.atk * morale),
      range: def.range,
      speed: def.speed,
      atkCd: def.atkCd,
      cd: 0,
      canShootOverWalls: !!def.canShootOverWalls,
      wallMult: def.wallMult || 1,
      towerMult: def.towerMult || 1,
      bldgMult: def.bldgMult || 1,
      counter: def.counter || {},
      alive: true,
      facing: 0,
    });
  }

  _maybeSpawnGarrison() {
    if (this._garrisonSpawned) return;
    const atkUnits = this.units.filter((u) => u.side === 'attacker' && u.alive);
    if (!atkUnits.length) return;
    this._garrisonSpawned = true;
    const hx = this.cityHallTarget ? this.cityHallTarget.cx : 23;
    const hy = this.cityHallTarget ? this.cityHallTarget.cy : 22;
    for (const id of ROMAN_UNIT_IDS) {
      const count = this.garrisonRemaining[id] || 0;
      for (let i = 0; i < count; i++) {
        const ang = (i * 2.39996 + this.rng() * 0.5) % (Math.PI * 2);
        const rad = 1.4 + (i % 3) * 0.65;
        let sx = Math.round(hx + Math.cos(ang) * rad);
        let sy = Math.round(hy + Math.sin(ang) * rad);
        if (!this.isWalkableTerrain(sx, sy)) {
          sx = Math.round(hx);
          sy = Math.round(hy + 1);
        }
        this._spawnUnit('defender', id, sx + (this.rng() - 0.5) * 0.25, sy + (this.rng() - 0.5) * 0.25);
      }
      this.garrisonRemaining[id] = 0;
    }
  }

  _damageBuilding(bldg, dmg) {
    if (!bldg || bldg.destroyed) return;
    bldg.hp = Math.max(0, bldg.hp - dmg);
    if (bldg.hp <= 0) {
      bldg.destroyed = true;
      this.destroyedCount += 1;
      this.destroyedWeight += bldg.weight;
      for (let dy = 0; dy < bldg.fh; dy++) {
        for (let dx = 0; dx < bldg.fw; dx++) {
          this.tileBlockedByBldg.delete(`${bldg.x + dx},${bldg.y + dy}`);
        }
      }
      this.events.push({ type: 'bldg_down', id: bldg.id, x: bldg.x, y: bldg.y, isHall: bldg.isHall, isVault: bldg.isVault });
    }
  }

  _damageUnit(targetUnit, rawDmg, { ranged = false, attackerUnit = null } = {}) {
    if (!targetUnit || !targetUnit.alive) return;
    let dmg = rawDmg;
    if (attackerUnit && attackerUnit.counter && attackerUnit.counter[targetUnit.id]) {
      dmg *= attackerUnit.counter[targetUnit.id];
    }
    if (
      ranged &&
      targetUnit.side === 'attacker' &&
      this.tacticActive.testudo > 0 &&
      (targetUnit.id === 'legionary' || targetUnit.id === 'siege_ram')
    ) {
      dmg *= 0.55; // 龟甲阵：-45% 箭塔与远程伤害
    }
    targetUnit.hp = Math.max(0, targetUnit.hp - Math.round(dmg));
    if (targetUnit.hp <= 0) targetUnit.alive = false;
  }

  _pickAttackerTarget(u) {
    // 1) 若附近 3.5 格内有敌方守军，先交锋（攻城车仍优先拆城防）
    if (u.id !== 'siege_ram') {
      let bestDef = null;
      let bestD = u.id === 'cavalry' ? 6.5 : 4.2;
      for (const e of this.units) {
        if (!e.alive || e.side !== 'defender') continue;
        const d = Math.hypot(e.x - u.x, e.y - u.y);
        // 骑兵优先切弓弩手
        const priority = u.id === 'cavalry' && e.id === 'archer' ? d * 0.68 : d;
        if (priority < bestD) {
          bestD = priority;
          bestDef = e;
        }
      }
      if (bestDef) return { kind: 'unit', obj: bestDef };
    }

    // 2) 建筑目标：攻城车优先打防御塔/城门/城墙，其余优先打防御塔、金库与市政厅
    let bestB = null;
    let bestScore = Infinity;
    for (const b of this.targets) {
      if (b.destroyed) continue;
      if (b.isWall && u.id !== 'siege_ram') continue; // 普通兵种除非挡路，否则不绕远打城墙
      const d = Math.hypot(b.cx - u.x, b.cy - u.y);
      let bias = 1.0;
      if (u.id === 'siege_ram' && (b.isTower || b.isGate || b.isWall)) bias = 0.62;
      else if (b.isTower) bias = 0.78;
      else if (b.isVault) bias = 0.85;
      else if (b.isHall) bias = 0.9;
      const sc = d * bias;
      if (sc < bestScore) {
        bestScore = sc;
        bestB = b;
      }
    }
    if (!bestB) {
      for (const b of this.targets) {
        if (b.destroyed) continue;
        const d = Math.hypot(b.cx - u.x, b.cy - u.y);
        if (d < bestScore) {
          bestScore = d;
          bestB = b;
        }
      }
    }
    return bestB ? { kind: 'bldg', obj: bestB } : null;
  }

  _pickDefenderTarget(u) {
    let best = null;
    let bestD = Infinity;
    for (const e of this.units) {
      if (!e.alive || e.side !== 'attacker') continue;
      const d = Math.hypot(e.x - u.x, e.y - u.y);
      const sc = u.id === 'cavalry' && (e.id === 'archer' || e.id === 'siege_ram') ? d * 0.65 : d;
      if (sc < bestD) {
        bestD = sc;
        best = e;
      }
    }
    return best;
  }

  _moveUnitToward(u, tx, ty, stepDist) {
    const dx = tx - u.x;
    const dy = ty - u.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.05) return null;
    u.facing = Math.atan2(dy, dx);
    const ux = dx / dist;
    const uy = dy / dist;

    // 尝试主方向与两个偏转角绕开水面/未解锁边界
    const angles = [0, 0.55, -0.55, 1.15, -1.15];
    for (const ang of angles) {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const vx = ux * ca - uy * sa;
      const vy = ux * sa + uy * ca;
      const nx = u.x + vx * stepDist;
      const ny = u.y + vy * stepDist;
      const gx = Math.round(nx);
      const gy = Math.round(ny);
      if (!this.isWalkableTerrain(gx, gy)) continue;

      const blocker = this.tileBlockedByBldg.get(`${gx},${gy}`);
      if (blocker && !blocker.destroyed && (blocker.isWall || blocker.isGate)) {
        // 守方通过自家凯旋城门畅通无阻；攻方被城墙/城门拦住时立即破城！
        if (u.side === 'defender' && blocker.isGate) {
          u.x = nx;
          u.y = ny;
          return null;
        }
        if (u.side === 'attacker') {
          return blocker;
        }
        continue;
      }
      u.x = nx;
      u.y = ny;
      return null;
    }
    // 实在遇河受阻时朝最近的已建桥梁移动
    if (this.bridges.size > 0) {
      let bestBr = null;
      let bestD = Infinity;
      for (const k of this.bridges) {
        const [bx, by] = k.split(',').map(Number);
        const d = Math.hypot(bx - u.x, by - u.y);
        if (d < bestD) {
          bestD = d;
          bestBr = [bx, by];
        }
      }
      if (bestBr && bestD > 0.35) {
        const bdx = bestBr[0] - u.x;
        const bdy = bestBr[1] - u.y;
        const bd = Math.hypot(bdx, bdy);
        const nx = u.x + (bdx / bd) * stepDist;
        const ny = u.y + (bdy / bd) * stepDist;
        if (this.isWalkableTerrain(Math.round(nx), Math.round(ny))) {
          u.x = nx;
          u.y = ny;
        }
      }
    }
    return null;
  }

  _simTick() {
    if (this.phase === 'finished') return;

    // 回放模式按精确 tick 重放指令
    while (this._replayCursor < this.replayCommands.length && (this.replayCommands[this._replayCursor].tick || 0) <= this.tick) {
      const cmd = this.replayCommands[this._replayCursor++];
      if (cmd.type === 'deploy') this.deploy(cmd.unitId, cmd.gx, cmd.gy, { fromReplay: true });
      else if (cmd.type === 'tactic') this.useTactic(cmd.tacticId, cmd.gx, cmd.gy, { fromReplay: true });
    }

    if (this.phase === 'scout') {
      this.scoutLeft = Math.max(0, Number((this.scoutLeft - SIM_STEP).toFixed(2)));
      if (this.scoutLeft <= 0) {
        this.phase = 'fighting';
      }
      this.tick += 1;
      return;
    }

    this.battleLeft = Math.max(0, Number((this.battleLeft - SIM_STEP).toFixed(2)));

    // 战术持续时间与冷却推进
    for (const tid of Object.keys(this.tacticCd)) {
      if (this.tacticCd[tid] > 0) this.tacticCd[tid] = Math.max(0, Number((this.tacticCd[tid] - SIM_STEP).toFixed(2)));
      if (this.tacticActive[tid] > 0) this.tacticActive[tid] = Math.max(0, Number((this.tacticActive[tid] - SIM_STEP).toFixed(2)));
    }
    this.tacticFx = this.tacticFx
      .map((fx) => ({ ...fx, ttl: fx.ttl - SIM_STEP }))
      .filter((fx) => fx.ttl > 0);

    // 触发守城驻军迎战
    this._maybeSpawnGarrison();

    const chargeSpdMul = this.tacticActive.eagle_charge > 0 ? 1.3 : 1.0;
    const chargeAtkMul = this.tacticActive.eagle_charge > 0 ? 1.25 : 1.0;

    // 1) 双方军团行动
    for (const u of this.units) {
      if (!u.alive) continue;
      if (u.cd > 0) u.cd = Math.max(0, Number((u.cd - SIM_STEP).toFixed(2)));

      if (u.side === 'attacker') {
        const tgt = this._pickAttackerTarget(u);
        if (!tgt) continue;
        const tx = tgt.kind === 'unit' ? tgt.obj.x : tgt.obj.cx;
        const ty = tgt.kind === 'unit' ? tgt.obj.y : tgt.obj.cy;
        const reach = tgt.kind === 'unit' ? u.range : u.range + Math.max(tgt.obj.fw, tgt.obj.fh) * 0.45;
        const dist = Math.hypot(tx - u.x, ty - u.y);

        if (dist <= reach) {
          if (u.cd <= 0) {
            u.cd = u.atkCd;
            const rawAtk = u.atk * chargeAtkMul;
            if (tgt.kind === 'unit') {
              this._damageUnit(tgt.obj, rawAtk, { ranged: u.range > 1.8, attackerUnit: u });
              if (u.range > 1.8) {
                this.projectiles.push({ x: u.x, y: u.y, tx, ty, color: '#FDE047', ttl: 0.25, maxTtl: 0.25, kind: 'arrow' });
              }
            } else {
              const b = tgt.obj;
              const mult = b.isWall || b.isGate ? u.wallMult : b.isTower ? u.towerMult : u.bldgMult;
              this._damageBuilding(b, Math.round(rawAtk * mult));
              if (u.range > 1.8) {
                this.projectiles.push({ x: u.x, y: u.y, tx, ty, color: '#FDE047', ttl: 0.25, maxTtl: 0.25, kind: 'arrow' });
              }
            }
          }
        } else {
          const blocker = this._moveUnitToward(u, tx, ty, u.speed * chargeSpdMul * SIM_STEP);
          if (blocker && u.cd <= 0) {
            u.cd = u.atkCd;
            this._damageBuilding(blocker, Math.round(u.atk * chargeAtkMul * u.wallMult));
          }
        }
      } else {
        const foe = this._pickDefenderTarget(u);
        if (!foe) continue;
        const dist = Math.hypot(foe.x - u.x, foe.y - u.y);
        if (dist <= u.range) {
          if (u.cd <= 0) {
            u.cd = u.atkCd;
            this._damageUnit(foe, u.atk, { ranged: u.range > 1.8, attackerUnit: u });
            if (u.range > 1.8) {
              this.projectiles.push({ x: u.x, y: u.y, tx: foe.x, ty: foe.y, color: '#38BDF8', ttl: 0.25, maxTtl: 0.25, kind: 'arrow' });
            }
          }
        } else {
          this._moveUnitToward(u, foe.x, foe.y, u.speed * SIM_STEP);
        }
      }
    }

    // 2) 防御箭塔与投石堡垒自动开火
    for (const tw of this.targets) {
      if (tw.destroyed || !tw.isTower) continue;
      if (tw.cd > 0) tw.cd = Math.max(0, Number((tw.cd - SIM_STEP).toFixed(2)));
      if (tw.cd > 0) continue;

      let best = null;
      let bestD = tw.attackRange;
      for (const u of this.units) {
        if (!u.alive || u.side !== 'attacker') continue;
        const d = Math.hypot(u.x - tw.cx, u.y - tw.cy);
        if (d <= bestD) {
          bestD = d;
          best = u;
        }
      }
      if (best) {
        tw.cd = tw.attackRate;
        this.projectiles.push({
          x: tw.cx,
          y: tw.cy,
          tx: best.x,
          ty: best.y,
          color: tw.splashRadius > 0 ? '#FB923C' : '#F87171',
          ttl: tw.splashRadius > 0 ? 0.42 : 0.26,
          maxTtl: tw.splashRadius > 0 ? 0.42 : 0.26,
          kind: tw.splashRadius > 0 ? 'boulder' : 'bolt',
        });
        if (tw.splashRadius > 0) {
          for (const u of this.units) {
            if (!u.alive || u.side !== 'attacker') continue;
            const sd = Math.hypot(u.x - best.x, u.y - best.y);
            if (sd <= tw.splashRadius) {
              const falloff = sd < 0.6 ? 1 : 0.65;
              this._damageUnit(u, tw.attackDamage * falloff, { ranged: true });
            }
          }
        } else {
          this._damageUnit(best, tw.attackDamage, { ranged: true });
        }
      }
    }

    // 弹道视觉更新
    this.projectiles = this.projectiles
      .map((p) => ({ ...p, ttl: p.ttl - SIM_STEP }))
      .filter((p) => p.ttl > 0);

    // 3) 判定胜负结束条件
    const aliveAttackers = this.units.some((u) => u.side === 'attacker' && u.alive);
    const hasReserve = getArmyCount(this.remainingArmy) > 0;
    const allTargetsDown = this.targets.every((t) => t.destroyed);
    const noMoreReplay = !this.isReplay || this._replayCursor >= this.replayCommands.length;

    if (allTargetsDown) {
      this.phase = 'finished';
      this.finishedReason = '全城征服';
    } else if (this.battleLeft <= 0) {
      this.phase = 'finished';
      this.finishedReason = '时间耗尽';
    } else if (!aliveAttackers && !hasReserve && noMoreReplay) {
      this.phase = 'finished';
      this.finishedReason = '军团耗尽';
    }

    this.tick += 1;
  }

  step(dt) {
    if (this.phase === 'finished') return;
    const safeDt = Math.min(0.25, Math.max(0, dt));
    this._accum += safeDt;
    while (this._accum >= SIM_STEP && this.phase !== 'finished') {
      this._accum -= SIM_STEP;
      this._simTick();
    }
  }

  finishNow(reason = '主动收兵') {
    if (this.phase !== 'finished') {
      this.phase = 'finished';
      this.finishedReason = reason;
    }
    return this.getResult();
  }

  getDestructionPct() {
    if (this.totalWeight <= 0) return 0;
    return Math.min(100, Math.round((this.destroyedWeight / this.totalWeight) * 100));
  }

  getStars() {
    const pct = this.getDestructionPct();
    const hallDown = !!(this.cityHallTarget && this.cityHallTarget.destroyed);
    const vaultDown = this.vaultTargets.some((v) => v.destroyed);
    const allDefDown = this.targets.filter((t) => t.isTower || t.isHall || t.isVault).every((t) => t.destroyed);
    if (hallDown && (pct >= 95 || allDefDown)) return 3;
    if (hallDown || pct >= 70) return 2;
    if (pct >= 40 || vaultDown) return 1;
    return 0;
  }

  getResult() {
    const stars = this.getStars();
    const destructionPct = this.getDestructionPct();
    const hallDown = !!(this.cityHallTarget && this.cityHallTarget.destroyed);
    const vaultDown = this.vaultTargets.some((v) => v.destroyed);
    const vaultPct = computeVaultProtection(this.defender.buildings || []);
    const unprotectedCash = Math.max(0, ((this.defender.cash || 0) - SAFE_CASH_FLOOR) * (1 - vaultPct));
    const unprotectedSupplies = Math.max(0, ((this.defender.warSupplies || 0) - SAFE_SUPPLIES_FLOOR) * (1 - vaultPct));

    let lootScale = stars === 3 ? 1.0 : stars === 2 ? 0.72 : stars === 1 ? 0.42 : 0;
    if (vaultDown && lootScale > 0) lootScale = Math.min(1.0, lootScale + 0.15);

    const lootCash = this.friendly ? 0 : Math.round(unprotectedCash * UNPROTECTED_LOOT_PCT * lootScale);
    const lootSupplies = this.friendly ? 0 : Math.round(unprotectedSupplies * UNPROTECTED_LOOT_PCT * lootScale);
    const eloDelta = this.friendly ? { atk: 0, def: 0 } : ELO_DELTA_BY_STARS[stars] || ELO_DELTA_BY_STARS[0];
    const shieldHours = this.friendly ? 0 : SHIELD_HOURS_BY_STARS[stars] || 0;
    const gloryMedals = !this.friendly && stars === 3 ? 1 : 0;

    // 计算消耗兵力（已投入且阵亡的单位）
    const casualties = createEmptyArmy();
    const survived = createEmptyArmy();
    for (const id of ROMAN_UNIT_IDS) survived[id] = this.remainingArmy[id] || 0;
    for (const u of this.units) {
      if (u.side !== 'attacker') continue;
      if (u.alive) survived[u.id] = (survived[u.id] || 0) + 1;
      else casualties[u.id] = (casualties[u.id] || 0) + 1;
    }

    const damagedTiles = this.targets
      .filter((t) => t.destroyed || t.hp < t.maxHp * 0.6)
      .map((t) => ({ x: t.x, y: t.y, id: t.id }));

    return {
      attackerCityId: this.attackerCityId,
      attackerName: this.attackerName,
      defenderCityId: this.defender.cityId,
      defenderName: this.defender.cityName,
      stars,
      victory: stars >= 1,
      destructionPct,
      hallDown,
      vaultDown,
      vaultProtectPct: vaultPct,
      lootCash,
      lootSupplies,
      attackerEloDelta: eloDelta.atk,
      defenderEloDelta: eloDelta.def,
      shieldHours,
      gloryMedals,
      friendly: this.friendly,
      revengeOf: this.revengeOf,
      seed: this.seed,
      ticks: this.tick,
      finishedReason: this.finishedReason || (stars >= 1 ? '攻城告捷' : '守城成功'),
      casualties,
      survived,
      damagedTiles,
      commandLog: this.commandLog.slice(),
    };
  }
}

// 服务端与单元测试共用的无头确定性回放校验器：输入快照 + 军团 + 种子 + 指令日志，产出 100% 一致的裁定结果！
export function verifySiegeReplay({
  defenderSnapshot,
  attackerArmy,
  attackerHappiness = 75,
  attackerName = '进攻方',
  attackerCityId = 'RM-ATK',
  hasWarSenate = false,
  seed = 20261229,
  commandLog = [],
  friendly = false,
  revengeOf = null,
  maxTicks = 1200,
}) {
  const battle = new SiegeBattle({
    defenderSnapshot,
    attackerArmy,
    attackerHappiness,
    attackerName,
    attackerCityId,
    hasWarSenate,
    seed,
    replayCommands: commandLog,
    isReplay: true,
    friendly,
    revengeOf,
  });
  let guard = 0;
  while (battle.phase !== 'finished' && guard < maxTicks) {
    battle._simTick();
    guard += 1;
  }
  if (battle.phase !== 'finished') battle.finishNow('回放结算');
  return battle.getResult();
}
