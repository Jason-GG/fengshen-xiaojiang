// 《理想之城 · 都市争霸战》现代城市攻防引擎（支持 PvE 电脑城邦攻防双模式 + PvP 真人全网确定性回放校验！）
// 核心理念「建城即建防 · 都市即战场」：零违和古代建筑，完全由你的真实现代市政基建驱动城防与兵力！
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
export const DEFENSE_PREP_SECONDS = 6;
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

// 兼容旧版存档兵种键名映射
const LEGACY_UNIT_ALIASES = {
  legionary: 'vanguard',
  archer: 'drone',
  cavalry: 'striker',
  siege_ram: 'railgun',
};

// 五大现代都市战术编队（重装先锋 > 疾风战车 > 无人机/破壁工兵/重炮 > 重装先锋；无人机越墙越河空袭；破壁工兵 ×5.2 爆破防壁与闸门；电磁重炮 ×2.8~3.2 摧毁炮塔/防壁/电站）
export const TACTICAL_UNITS = [
  {
    id: 'vanguard',
    name: '重装先锋排',
    short: '重装先锋',
    icon: '🛡',
    color: '#0EA5E9',
    accent: '#BAE6FD',
    hp: 175,
    atk: 21,
    range: 1.0,
    speed: 1.65,
    atkCd: 0.95,
    costCash: 45,
    costSupplies: 8,
    popCost: 2,
    upkeep: 1,
    techGroup: 'infantry',
    unlockHint: '开局可用 / 战术兵营强化',
    counter: { striker: 1.35 },
    roleDesc: '重甲护盾前排，吸收哨戒塔与导弹火力，克制疾风战车 +35%',
  },
  {
    id: 'drone',
    name: '战术无人机群',
    short: '无人机',
    icon: '🛸',
    color: '#8B5CF6',
    accent: '#DDD6FE',
    hp: 94,
    atk: 24,
    range: 3.9,
    speed: 2.05,
    atkCd: 0.98,
    costCash: 55,
    costSupplies: 10,
    popCost: 2,
    upkeep: 1,
    techGroup: 'infantry',
    unlockHint: '开局可用 / 战术兵营强化',
    canFlyWater: true,
    counter: { vanguard: 1.35 },
    roleDesc: '可飞越合金防壁与江河空袭电站和内城，克制重装先锋 +35%（畏惧防空塔）',
  },
  {
    id: 'breacher',
    name: '破壁工兵小队',
    short: '破壁工兵',
    icon: '💣',
    color: '#10B981',
    accent: '#A7F3D0',
    hp: 118,
    atk: 26,
    range: 1.05,
    speed: 2.35,
    atkCd: 0.92,
    costCash: 65,
    costSupplies: 12,
    popCost: 2,
    upkeep: 1,
    techGroup: 'infantry',
    wallMult: 5.2,
    gateMult: 4.8,
    wallSplashRadius: 1.45,
    bldgMult: 1.35,
    unlockHint: '建「战术兵营 / 装甲车库 / 产业园」解锁',
    counter: {},
    roleDesc: '专职攻城爆破工兵：对合金防壁与装甲闸门造成 ×5.2 溅射爆破，撕开突破口！',
  },
  {
    id: 'striker',
    name: '疾风突击战车',
    short: '疾风战车',
    icon: '🚙',
    color: '#F59E0B',
    accent: '#FDE68A',
    hp: 145,
    atk: 28,
    range: 1.15,
    speed: 2.85,
    atkCd: 0.88,
    costCash: 85,
    costSupplies: 16,
    popCost: 3,
    upkeep: 2,
    techGroup: 'armor',
    roadSpeedMult: 1.25,
    highwaySpeedMult: 1.35,
    unlockHint: '建「装甲车库 / 产业园 / 公交站 / 城市高速」解锁',
    counter: { drone: 1.4, railgun: 1.4, breacher: 1.3 },
    roleDesc: '沿柏油路/高速狂飙突袭(+25~35%移速)，穿插缺口专克无人机与重炮 +40%',
  },
  {
    id: 'railgun',
    name: '电磁破防重炮',
    short: '电磁重炮',
    icon: '🚀',
    color: '#EF4444',
    accent: '#FCA5A5',
    hp: 250,
    atk: 38,
    range: 2.4,
    speed: 1.15,
    atkCd: 1.45,
    costCash: 135,
    costSupplies: 26,
    popCost: 4,
    upkeep: 3,
    techGroup: 'armor',
    unlockHint: '建「装甲车库 / 战略指挥部 / 理工学院 / 聚变穹顶」解锁',
    towerMult: 2.8,
    powerMult: 2.8,
    wallMult: 3.2,
    gateMult: 3.0,
    hallMult: 2.2,
    bldgMult: 1.65,
    counter: {},
    roleDesc: '重型远程破防核心：对防壁/哨戒塔/导弹堡/发电站造成 ×2.8~3.2 巨额破坏',
  },
];

export const TACTICAL_UNIT_MAP = Object.fromEntries(TACTICAL_UNITS.map((u) => [u.id, u]));
export const TACTICAL_UNIT_IDS = TACTICAL_UNITS.map((u) => u.id);

// 三大进攻方市长指挥官主动战术
export const COMMANDER_TACTICS = [
  {
    id: 'holo_shield',
    name: '全息护盾',
    short: '全息护盾',
    icon: '🛡',
    color: '#38BDF8',
    duration: 6,
    cooldown: 22,
    reqRelay: false,
    desc: '6 秒内己方重装先锋与电磁重炮所受防御塔/无人机伤害 -45%',
  },
  {
    id: 'overdrive',
    name: '全域超频',
    short: '全域超频',
    icon: '⚡',
    color: '#F59E0B',
    duration: 6,
    cooldown: 24,
    reqRelay: false,
    desc: '6 秒内全体进攻编队移动速度 +30%、火力伤害 +25%',
  },
  {
    id: 'orbital_strike',
    name: '轨道精准打击',
    short: '轨道打击',
    icon: '🛰',
    color: '#F43F5E',
    duration: 2.5,
    cooldown: 20,
    reqRelay: true,
    damage: 300,
    stunSeconds: 3.0,
    desc: '市政厅Lv.2+/理工学院/高塔地标解锁：向敌方防御塔或电站发射 300 伤害并 EMP 瘫痪 3 秒！',
  },
];

export const COMMANDER_TACTIC_MAP = Object.fromEntries(COMMANDER_TACTICS.map((t) => [t.id, t]));

// 三大守城演习主动防务战术（迎战 AI 电脑突袭我方城市时施放！）
export const DEFENSE_TACTICS = [
  {
    id: 'grid_overcharge',
    name: '电网过载',
    short: '电网过载',
    icon: '⚡',
    color: '#0EA5E9',
    duration: 6,
    cooldown: 20,
    desc: '6 秒内全城通电的警察局与聚变穹顶防御射速 +40%、射程 +20%',
  },
  {
    id: 'nano_repair',
    name: '纳米抢修',
    short: '纳米抢修',
    icon: '🛠',
    color: '#10B981',
    duration: 2.0,
    cooldown: 22,
    desc: '立即为全城受损建筑与守备队恢复 25% 最大耐久/生命值',
  },
  {
    id: 'emp_pulse',
    name: '全城电磁脉冲',
    short: '电磁脉冲',
    icon: '📡',
    color: '#A855F7',
    duration: 4,
    cooldown: 24,
    damage: 85,
    desc: '释放城市级 EMP 冲击波：对所有来犯 AI 单位造成 85 伤害并减速 50%（持续 4 秒）',
  },
];

export const DEFENSE_TACTIC_MAP = Object.fromEntries(DEFENSE_TACTICS.map((t) => [t.id, t]));

// 五大现代都市争霸天梯段位
export const CITY_LEAGUES = [
  { id: 'pioneer', name: '新锐都市', en: 'PIONEER', minElo: 0, badge: '🥉', color: '#38BDF8' },
  { id: 'metro', name: '区域强城', en: 'METRO', minElo: 1100, badge: '🥈', color: '#34D399' },
  { id: 'bastion', name: '战略名城', en: 'BASTION', minElo: 1300, badge: '🥇', color: '#FBBF24' },
  { id: 'titan', name: '超级都会', en: 'TITAN', minElo: 1550, badge: '💎', color: '#C084FC' },
  { id: 'sovereign', name: '世界霸主', en: 'SOVEREIGN', minElo: 1850, badge: '👑', color: '#F43F5E' },
];

export const CITY_BANNERS = ['🏙', '⚡', '🛡', '🚀', '🌊', '👑', '🌟', '🛰'];

// 高塔中继地标（解锁轨道打击 + 战术冷却 -20%）
export const ORBITAL_RELAY_IDS = new Set(['tower', 'eiffel_tower', 'tokyo_tower', 'burj_khalifa', 'command_hq']);
export const POWER_FACILITY_IDS = new Set(['wind_turbine', 'substation', 'solar_plant', 'power_plant', 'fusion_dome']);
export const DEDICATED_DEFENSE_IDS = new Set([
  'defense_wall',
  'defense_gate',
  'sentry_turret',
  'emp_tower',
  'missile_battery',
  'armored_vault',
  'military_barracks',
  'armor_depot',
  'command_hq',
]);

export function createEmptyArmy() {
  return { vanguard: 0, drone: 0, breacher: 0, striker: 0, railgun: 0 };
}

export function normalizeArmy(raw) {
  const out = createEmptyArmy();
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    const id = TACTICAL_UNIT_MAP[k] ? k : LEGACY_UNIT_ALIASES[k];
    if (!id) continue;
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) {
      out[id] = Math.min(200, out[id] + Math.floor(n));
    }
  }
  return out;
}

export function getArmyPop(army) {
  let pop = 0;
  if (!army) return 0;
  for (const u of TACTICAL_UNITS) {
    pop += (army[u.id] || 0) * u.popCost;
  }
  return pop;
}

export function getArmyCount(army) {
  if (!army) return 0;
  return TACTICAL_UNIT_IDS.reduce((acc, id) => acc + (army[id] || 0), 0);
}

export function getArmyUpkeep(army) {
  if (!army) return 0;
  let up = 0;
  for (const u of TACTICAL_UNITS) up += (army[u.id] || 0) * u.upkeep;
  return up;
}

export function getMoraleMultiplier(happiness = 75) {
  if (happiness >= 75) return 1.15;
  if (happiness < 50) return 0.85;
  return 1.0;
}

export function getArmyPower(army, happiness = 75) {
  if (!army) return 0;
  const morale = getMoraleMultiplier(happiness);
  let p = 0;
  for (const u of TACTICAL_UNITS) {
    const cnt = army[u.id] || 0;
    const unitVal = u.id === 'railgun' ? 36 : u.id === 'striker' ? 24 : u.id === 'breacher' ? 19 : u.id === 'drone' ? 16 : 15;
    p += cnt * unitVal;
  }
  return Math.round(p * morale);
}

// 由战术兵营与装甲车库最高等级赋予全军编队属性加成（Lv.1=0% / Lv.2=+8~10% / Lv.3=+16~20%）
export function computeArmyTechBonus(buildings = []) {
  let barracksLv = 0;
  let depotLv = 0;
  for (const b of buildings) {
    if (!b) continue;
    const lv = Math.max(1, Math.min(3, Math.floor(b.level || 1)));
    if (b.id === 'military_barracks') barracksLv = Math.max(barracksLv, lv);
    else if (b.id === 'armor_depot') depotLv = Math.max(depotLv, lv);
  }
  return {
    barracksLv,
    depotLv,
    infantryMult: Number((1 + Math.max(0, barracksLv - 1) * 0.08).toFixed(2)),
    armorMult: Number((1 + Math.max(0, depotLv - 1) * 0.1).toFixed(2)),
  };
}

export function getCityLeague(elo = 1000) {
  let best = CITY_LEAGUES[0];
  for (const lg of CITY_LEAGUES) {
    if (elo >= lg.minElo) best = lg;
  }
  return best;
}

// 现代市政建筑 -> 都市争霸战战术角色映射（单一权威数据源：战场仿真、战力计算、城防总览与热力图层共用！）
export function getBuildingCombatRole(b) {
  if (!b) return null;
  const def = FACILITY_MAP[b.id];
  if (!def || def.isRoad || def.isTrack) return null;
  const id = b.id;
  const lv = Math.max(1, Math.min(3, Math.floor(b.level || 1)));
  const lvMult = 1 + (lv - 1) * 0.35;
  const [fw, fh] = getFacilityFootprint(def);

  if (id === 'city_hall') {
    return {
      role: 'hq',
      label: '市政指挥中枢',
      baseHp: 1500,
      maxHp: Math.round(1500 * lvMult),
      weight: 28,
      defenseScore: Math.round(190 * lvMult),
      isHall: true,
    };
  }
  // ---- 专用现代城防工事与军事建筑（Lv.1 -> Lv.3 全面成长） ----
  if (id === 'defense_wall') {
    const hpByLv = [700, 1150, 1750][lv - 1];
    return {
      role: 'wall',
      label: ['复合防爆隔离壁', '钛钢合金装甲墙', '电磁光盾要塞壁垒'][lv - 1],
      baseHp: 700,
      maxHp: hpByLv,
      weight: 2,
      defenseScore: [14, 24, 36][lv - 1],
      isWall: true,
    };
  }
  if (id === 'defense_gate') {
    const hpByLv = [950, 1500, 2200][lv - 1];
    return {
      role: 'gate',
      label: ['脉冲安检通道闸', '钛钢双拱装甲门', '电磁光盾要塞主门'][lv - 1],
      baseHp: 950,
      maxHp: hpByLv,
      weight: 4,
      defenseScore: [28, 44, 64][lv - 1],
      isGate: true,
    };
  }
  if (id === 'sentry_turret') {
    const hpByLv = [580, 860, 1200][lv - 1];
    const dmgByLv = [32, 44, 58][lv - 1];
    const rngByLv = [4.8, 5.1, 5.4][lv - 1];
    return {
      role: 'turret',
      label: ['单联脉冲哨戒塔', '双联高速机炮塔', '天穹重装离子炮塔'][lv - 1],
      baseHp: 580,
      maxHp: hpByLv,
      weight: 16,
      defenseScore: [115, 160, 215][lv - 1],
      isTower: true,
      isDedicatedTurret: true,
      attackRange: rngByLv,
      attackDamage: dmgByLv,
      attackRate: 0.9,
      hillBonus: 0.2,
      splashRadius: 0,
    };
  }
  if (id === 'emp_tower') {
    const hpByLv = [620, 900, 1260][lv - 1];
    const dmgByLv = [28, 38, 50][lv - 1];
    const rngByLv = [5.4, 5.7, 6.0][lv - 1];
    return {
      role: 'emp_tower',
      label: ['高频防空雷达塔', '弧光电磁拦截塔', '天网全频电磁护盾塔'][lv - 1],
      baseHp: 620,
      maxHp: hpByLv,
      weight: 16,
      defenseScore: [125, 175, 230][lv - 1],
      isTower: true,
      isDedicatedTurret: true,
      isAntiAir: true,
      antiAirMult: 1.8,
      slowDuration: 1.8,
      attackRange: rngByLv,
      attackDamage: dmgByLv,
      attackRate: 1.0,
      hillBonus: 0.15,
      splashRadius: 0,
    };
  }
  if (id === 'missile_battery') {
    const hpByLv = [1250, 1750, 2350][lv - 1];
    const dmgByLv = [64, 86, 112][lv - 1];
    const rngByLv = [7.0, 7.4, 7.8][lv - 1];
    return {
      role: 'missile',
      label: ['双联远程火箭堡', '四联精确导弹堡', '八联天火重型导弹堡'][lv - 1],
      baseHp: 1250,
      maxHp: hpByLv,
      weight: 22,
      defenseScore: [190, 260, 340][lv - 1],
      isTower: true,
      isDedicatedTurret: true,
      attackRange: rngByLv,
      minRange: 1.8,
      attackDamage: dmgByLv,
      attackRate: 2.2,
      hillBonus: 0.15,
      splashRadius: 1.8,
    };
  }
  if (id === 'armored_vault') {
    const hpByLv = [780, 1150, 1600][lv - 1];
    return {
      role: 'vault',
      label: ['钢筋混凝储备库', '钛钢地下防爆金库', '量子加密战略国库'][lv - 1],
      baseHp: 780,
      maxHp: hpByLv,
      weight: 12,
      defenseScore: [75, 110, 150][lv - 1],
      isVault: true,
    };
  }
  if (id === 'military_barracks') {
    const hpByLv = [650, 920, 1250][lv - 1];
    return {
      role: 'barracks',
      label: ['特遣快速反应营', '综合机械化战术营', '精英特种联合兵营'][lv - 1],
      baseHp: 650,
      maxHp: hpByLv,
      weight: 12,
      defenseScore: [65, 95, 130][lv - 1],
      isDispatchHub: true,
      isMilitary: true,
    };
  }
  if (id === 'armor_depot') {
    const hpByLv = [720, 1020, 1380][lv - 1];
    return {
      role: 'depot',
      label: ['轻型战车整备库', '重装突击装甲厂', '电磁重炮军工基地'][lv - 1],
      baseHp: 720,
      maxHp: hpByLv,
      weight: 13,
      defenseScore: [75, 110, 150][lv - 1],
      isDispatchHub: true,
      isMilitary: true,
    };
  }
  if (id === 'command_hq') {
    const hpByLv = [1350, 1850, 2400][lv - 1];
    return {
      role: 'command_hq',
      label: ['都市防务联合中心', '战区雷达联合作战部', '天基轨道战略司令部'][lv - 1],
      baseHp: 1350,
      maxHp: hpByLv,
      weight: 20,
      defenseScore: [170, 230, 300][lv - 1],
      isDispatchHub: true,
      isMilitary: true,
      isRelay: true,
      isCommandAura: true,
      auraRadius: 5.5,
      auraFireRateBonus: [0.15, 0.2, 0.25][lv - 1],
    };
  }
  if (id === 'police_station') {
    return {
      role: 'turret',
      label: '脉冲治安防线',
      baseHp: 520,
      maxHp: 520,
      weight: 14,
      defenseScore: 95,
      isTower: true,
      attackRange: 4.5,
      attackDamage: 28,
      attackRate: 1.05,
      hillBonus: 0.2,
      splashRadius: 0,
    };
  }
  if (id === 'fusion_dome') {
    return {
      role: 'aegis',
      label: '聚变等离子防盾',
      baseHp: 1080,
      maxHp: 1080,
      weight: 18,
      defenseScore: 195,
      isTower: true,
      isPower: true,
      powerVal: def.powerGen || 320,
      attackRange: 6.2,
      attackDamage: 52,
      attackRate: 2.0,
      hillBonus: 0.2,
      splashRadius: 1.6,
    };
  }
  if (id === 'fire_station') {
    return {
      role: 'repair',
      label: '消防护甲抢修站',
      baseHp: 540,
      maxHp: 540,
      weight: 12,
      defenseScore: 80,
      isRepairHub: true,
      armorRadius: 4.2,
      armorPct: 0.25,
      repairAmount: 30,
      repairCd: 2.5,
    };
  }
  if (id === 'hospital') {
    return {
      role: 'heal',
      label: '战地医疗支援',
      baseHp: 620,
      maxHp: 620,
      weight: 12,
      defenseScore: 85,
      isHealHub: true,
      healRadius: 4.6,
      healAmount: 16,
      healCd: 1.5,
    };
  }
  if (id === 'substation') {
    return {
      role: 'power_boost',
      label: '超频电网枢纽',
      baseHp: 460,
      maxHp: 460,
      weight: 10,
      defenseScore: 65,
      isPower: true,
      powerVal: def.powerGen || 75,
      overclockRadius: 3.8,
      overclockBonus: 0.25,
    };
  }
  if (POWER_FACILITY_IDS.has(id)) {
    const baseHp = id === 'power_plant' ? 520 : id === 'solar_plant' ? 460 : 360;
    return {
      role: 'power',
      label: '城市供能节点',
      baseHp,
      maxHp: baseHp,
      weight: id === 'power_plant' ? 10 : id === 'solar_plant' ? 9 : 6,
      defenseScore: id === 'power_plant' ? 55 : 40,
      isPower: true,
      powerVal: def.powerGen || 48,
    };
  }
  if (id === 'rail_hub' || id === 'metro_station') {
    const isRail = id === 'rail_hub';
    return {
      role: 'dispatch',
      label: isRail ? '中心轨交投送枢纽' : '轻轨快反站',
      baseHp: isRail ? 760 : 520,
      maxHp: isRail ? 760 : 520,
      weight: isRail ? 11 : 8,
      defenseScore: isRail ? 70 : 45,
      isDispatchHub: true,
    };
  }
  if (ORBITAL_RELAY_IDS.has(id)) {
    const baseHp = id === 'burj_khalifa' ? 980 : 820;
    return {
      role: 'relay',
      label: '天际雷达中继塔',
      baseHp,
      maxHp: baseHp,
      weight: 10,
      defenseScore: 85,
      isRelay: true,
    };
  }
  if (id === 'university') {
    return {
      role: 'tech',
      label: '军工科创学院',
      baseHp: 680,
      maxHp: 680,
      weight: 10,
      defenseScore: 65,
      isTechHub: true,
    };
  }
  const baseHp = def.worldWonder ? 860 : fw > 1 || fh > 1 ? 580 : def.zone ? 340 : 360;
  return {
    role: 'civic',
    label: def.name,
    baseHp,
    maxHp: Math.round(baseHp * (def.zone ? lvMult : 1)),
    weight: def.worldWonder ? 8 : fw > 1 || fh > 1 ? 6 : 4,
    defenseScore: def.worldWonder ? 55 : id === 'stadium' ? 35 : id === 'industrial' ? 18 : 6,
  };
}

// 现代市政财库护财率：市政厅等级（35/48/60%）+ 警局安保（最高 +15%，无金库上限 75%）+ 地下金库（每座 +12/18/24%，总上限 85%）！
export function computeVaultProtection(buildings = []) {
  let hallLv = 1;
  let policeCount = 0;
  let vaultBonus = 0;
  let hasVault = false;
  for (const b of buildings) {
    if (!b) continue;
    if (b.id === 'city_hall') hallLv = Math.max(hallLv, Math.min(3, Math.floor(b.level || 1)));
    else if (b.id === 'police_station') policeCount += 1;
    else if (b.id === 'armored_vault') {
      hasVault = true;
      const lv = Math.max(1, Math.min(3, Math.floor(b.level || 1)));
      vaultBonus += [0.12, 0.18, 0.24][lv - 1];
    }
  }
  const base = hallLv >= 3 ? 0.6 : hallLv === 2 ? 0.48 : 0.35;
  const policeBonus = Math.min(0.15, policeCount * 0.06);
  const maxCap = hasVault ? 0.85 : 0.75;
  return Number(Math.min(maxCap, base + policeBonus + vaultBonus).toFixed(2));
}

// 统计现代城市的防务构成（专用城防工事 + 军事设施 + 市政协同，供指挥中心面板与引擎复用）
export function summarizeCityDefense(buildings = []) {
  let wallCount = 0;
  let gateCount = 0;
  let sentryTurrets = 0;
  let empTowers = 0;
  let missileBatteries = 0;
  let armoredVaults = 0;
  let barracksCount = 0;
  let armorDepots = 0;
  let commandHqs = 0;
  let policeTurrets = 0;
  let fusionAegis = 0;
  let fireRepairHubs = 0;
  let hospitalHealHubs = 0;
  let substations = 0;
  let powerNodes = 0;
  let totalPowerGen = 0;
  let dispatchHubs = 0;
  let relayTowers = 0;
  let hasUniversity = false;
  let hallLevel = 1;
  let wonders = 0;

  for (const b of buildings) {
    if (!b) continue;
    const def = FACILITY_MAP[b.id];
    if (!def) continue;
    if (b.id === 'city_hall') hallLevel = Math.max(hallLevel, Math.min(3, Math.floor(b.level || 1)));
    else if (b.id === 'defense_wall') wallCount += 1;
    else if (b.id === 'defense_gate') gateCount += 1;
    else if (b.id === 'sentry_turret') sentryTurrets += 1;
    else if (b.id === 'emp_tower') empTowers += 1;
    else if (b.id === 'missile_battery') missileBatteries += 1;
    else if (b.id === 'armored_vault') armoredVaults += 1;
    else if (b.id === 'military_barracks') {
      barracksCount += 1;
      dispatchHubs += 1;
    } else if (b.id === 'armor_depot') {
      armorDepots += 1;
      dispatchHubs += 1;
    } else if (b.id === 'command_hq') {
      commandHqs += 1;
      dispatchHubs += 1;
    } else if (b.id === 'police_station') policeTurrets += 1;
    else if (b.id === 'fusion_dome') {
      fusionAegis += 1;
      powerNodes += 1;
      totalPowerGen += def.powerGen || 320;
    } else if (b.id === 'fire_station') fireRepairHubs += 1;
    else if (b.id === 'hospital') hospitalHealHubs += 1;
    else if (b.id === 'substation') {
      substations += 1;
      powerNodes += 1;
      totalPowerGen += def.powerGen || 75;
    } else if (POWER_FACILITY_IDS.has(b.id)) {
      powerNodes += 1;
      totalPowerGen += def.powerGen || 48;
    } else if (b.id === 'metro_station' || b.id === 'rail_hub') {
      dispatchHubs += 1;
    } else if (b.id === 'university') {
      hasUniversity = true;
    }
    if (ORBITAL_RELAY_IDS.has(b.id)) relayTowers += 1;
    if (def.worldWonder) wonders += 1;
  }

  const dedicatedTurrets = sentryTurrets + empTowers + missileBatteries;
  const hasOrbitalRelay = hallLevel >= 2 || hasUniversity || relayTowers > 0 || commandHqs > 0;
  const hasCooldownRelay = hasUniversity || relayTowers > 0 || commandHqs > 0;
  const techBonus = computeArmyTechBonus(buildings);
  return {
    wallCount,
    gateCount,
    sentryTurrets,
    empTowers,
    missileBatteries,
    dedicatedTurrets,
    armoredVaults,
    barracksCount,
    armorDepots,
    commandHqs,
    policeTurrets,
    fusionAegis,
    turretTotal: dedicatedTurrets + policeTurrets + fusionAegis,
    fireRepairHubs,
    hospitalHealHubs,
    substations,
    powerNodes,
    totalPowerGen,
    dispatchHubs,
    relayTowers,
    hasUniversity,
    hallLevel,
    wonders,
    hasOrbitalRelay,
    hasCooldownRelay,
    techBonus,
    vaultProtectPct: computeVaultProtection(buildings),
  };
}

export function computeCityCombatPower({ mayorTier = 1, buildings = [], army = null, garrison = null, happiness = 75, innovation = 40 } = {}) {
  let defScore = mayorTier * 85 + Math.round(innovation * 1.4);
  for (const b of buildings) {
    const role = getBuildingCombatRole(b);
    if (role && role.defenseScore) defScore += role.defenseScore;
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
  let code = 'MC-';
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

// 从 CityEngine 导出紧凑的现代城防联机快照（含警察防线/消防抢修/医院/电网/轨交桥梁/地标/驻军）
export function extractWarSnapshot(eng) {
  const buildings = [];
  let maxCivicBuildings = 0;
  for (const t of eng.grid) {
    if (!t.building) continue;
    const b = t.building;
    const def = FACILITY_MAP[b.id];
    if (!def) continue;
    const isEssential =
      b.id === 'city_hall' ||
      DEDICATED_DEFENSE_IDS.has(b.id) ||
      b.id === 'police_station' ||
      b.id === 'fire_station' ||
      b.id === 'hospital' ||
      b.id === 'university' ||
      b.id === 'metro_station' ||
      b.id === 'rail_hub' ||
      POWER_FACILITY_IDS.has(b.id) ||
      ORBITAL_RELAY_IDS.has(b.id) ||
      !!b.isBridge ||
      !!def.worldWonder ||
      b.id === 'stadium' ||
      b.id === 'industrial';

    if (isEssential || (!def.isRoad && !def.isTrack && maxCivicBuildings < 85)) {
      if (!isEssential) maxCivicBuildings += 1;
      buildings.push({
        x: t.x,
        y: t.y,
        id: b.id,
        level: Math.max(1, Math.min(3, Math.floor(b.level || 1))),
        cleanTech: !!b.cleanTech,
        isBridge: !!b.isBridge,
        isOverWater: !!b.isOverWater,
        wallMask: b.wallMask || 0,
        roadMask: b.roadMask || 0,
      });
    } else if (def.isRoad) {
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
    version: 2,
    cityId: wp.cityId || 'MC-LOCAL1',
    cityName: eng.cityName || eng.mapDef?.name || '理想新城',
    banner: wp.banner || '🏙',
    mapId: eng.mapId || 'sunny_bay',
    mayorTier: eng.mayorTier || 1,
    population: Math.round(eng.stats?.population || 0),
    happiness: Math.round(eng.stats?.happiness ?? 75),
    cash: Math.max(0, Math.round(eng.cash || 0)),
    warSupplies: Math.max(0, Math.round(eng.warSupplies || 0)),
    innovation: Math.round(eng.stats?.cityDimensions?.innovation ?? 40),
    power,
    elo,
    league: getCityLeague(elo).id,
    shieldUntil: wp.shieldUntil || 0,
    unlockedSectors: Array.from(eng.unlockedSectors || CORE_SECTOR_IDS).sort(),
    cityHallPos: [...(eng.stats?.cityHallPos || eng.mapDef?.cityHallPos || [23, 22])],
    garrison,
    buildings,
    isNpc: false,
  };
}

// =========================================================================
// 6 座纯现代都市 AI 电脑对手城邦（100% 由游戏原生 46 种现代建筑构筑，零罗马建筑！）
// =========================================================================
function buildAiRivalCity({
  cityId,
  cityName,
  archetype,
  intelTip,
  firstClearCash,
  firstClearSupplies,
  banner,
  mapId,
  mayorTier,
  elo,
  cash,
  warSupplies,
  happiness,
  population,
  garrison,
  extraSectors,
  roadRadius,
  roadType = 'road',
  wallRings = [],
  placements = [],
}) {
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
  const tryPlace = (x, y, id, level = 1, extra = null) => {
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
    let hasWater = false;
    for (let dy = 0; dy < fh; dy++) {
      for (let dx = 0; dx < fw; dx++) {
        occupied.add(`${x + dx},${y + dy}`);
        if (mapDef.terrainAt(x + dx, y + dy) === 'water') hasWater = true;
      }
    }
    buildings.push({
      x,
      y,
      id,
      level,
      cleanTech: !!(extra && extra.cleanTech),
      isBridge: mapDef.terrainAt(x, y) === 'water' && !!def.canBridgeWater,
      isOverWater: hasWater && !!def.canBuildOnWater,
    });
    return true;
  };

  // 市政厅核心
  tryPlace(hx, hy, 'city_hall', Math.min(3, mayorTier));

  // 十字与环城现代道路网（含跨河公路大桥）
  const r = roadRadius || 4;
  for (let d = -r; d <= r; d++) {
    if (d !== 0) {
      tryPlace(hx + d, hy + 1, roadType, 1);
      tryPlace(hx, hy + d, roadType, 1);
    }
  }
  for (let d = -r; d <= r; d++) {
    tryPlace(hx + d, hy - r, 'road', 1);
    tryPlace(hx + d, hy + r, 'road', 1);
    tryPlace(hx - r, hy + d, 'road', 1);
    tryPlace(hx + r, hy + d, 'road', 1);
  }

  // 按规划落位现代城防工事、军事兵营与市政建筑（支持先落主建筑与闸门，再围合合金防壁！）
  for (const [dx, dy, id, lv, extra] of placements) {
    // 装甲闸门可直接架设在道路上替换并维持连通
    if (id === 'defense_gate') {
      const gx = hx + dx;
      const gy = hy + dy;
      const idx = buildings.findIndex((b) => b.x === gx && b.y === gy && FACILITY_MAP[b.id]?.isRoad);
      if (idx >= 0) {
        buildings.splice(idx, 1);
        occupied.delete(`${gx},${gy}`);
      }
    }
    tryPlace(hx + dx, hy + dy, id, lv || 1, extra || null);
  }

  // 可选：沿指定半径自动修筑封闭式现代合金防壁圈（道路穿墙处自动升级为装甲闸门！）
  for (const ring of wallRings || []) {
    const wr = ring.radius || 3;
    const wLv = ring.level || 1;
    const gLv = ring.gateLevel || wLv;
    for (let d = -wr; d <= wr; d++) {
      const pts = [
        [hx + d, hy - wr],
        [hx + d, hy + wr],
        [hx - wr, hy + d],
        [hx + wr, hy + d],
      ];
      for (const [wx, wy] of pts) {
        const existingIdx = buildings.findIndex((b) => b.x === wx && b.y === wy);
        if (existingIdx >= 0) {
          const exB = buildings[existingIdx];
          if (FACILITY_MAP[exB.id]?.isRoad && !exB.isBridge) {
            buildings.splice(existingIdx, 1);
            occupied.delete(`${wx},${wy}`);
            tryPlace(wx, wy, 'defense_gate', gLv);
          }
          continue;
        }
        tryPlace(wx, wy, 'defense_wall', wLv);
      }
    }
  }

  // 补齐道路连接掩码与合金防壁/装甲闸门四向连接掩码，让战场内道路与城防围墙无缝衔接！
  const roadSet = new Set(
    buildings
      .filter((b) => FACILITY_MAP[b.id]?.isRoad || FACILITY_MAP[b.id]?.actsAsRoad)
      .map((b) => `${b.x},${b.y}`)
  );
  const wallSet = new Set(
    buildings
      .filter((b) => FACILITY_MAP[b.id]?.isWall || FACILITY_MAP[b.id]?.isGate)
      .map((b) => `${b.x},${b.y}`)
  );
  for (const b of buildings) {
    const d = FACILITY_MAP[b.id];
    if (d?.isRoad || d?.actsAsRoad) {
      let m = 0;
      if (roadSet.has(`${b.x},${b.y - 1}`)) m |= 1;
      if (roadSet.has(`${b.x + 1},${b.y}`)) m |= 2;
      if (roadSet.has(`${b.x},${b.y + 1}`)) m |= 4;
      if (roadSet.has(`${b.x - 1},${b.y}`)) m |= 8;
      b.roadMask = m;
    }
    if (d?.isWall || d?.isGate) {
      let wm = 0;
      if (wallSet.has(`${b.x},${b.y - 1}`)) wm |= 1;
      if (wallSet.has(`${b.x + 1},${b.y}`)) wm |= 2;
      if (wallSet.has(`${b.x},${b.y + 1}`)) wm |= 4;
      if (wallSet.has(`${b.x - 1},${b.y}`)) wm |= 8;
      b.wallMask = wm;
    }
  }

  const normGarrison = normalizeArmy(garrison);
  const power = computeCityCombatPower({
    mayorTier,
    buildings,
    garrison: normGarrison,
    happiness,
    innovation: 40 + mayorTier * 11,
  });
  return {
    version: 2,
    cityId,
    cityName,
    archetype,
    intelTip,
    firstClearCash: firstClearCash || 400,
    firstClearSupplies: firstClearSupplies || 40,
    banner,
    mapId,
    mayorTier,
    population,
    happiness,
    cash,
    warSupplies,
    innovation: 40 + mayorTier * 11,
    power,
    elo,
    league: getCityLeague(elo).id,
    shieldUntil: 0,
    unlockedSectors,
    cityHallPos: [hx, hy],
    garrison: normGarrison,
    buildings,
    isNpc: true,
  };
}

let _aiCitiesCache = null;
export function getAiRivalCities() {
  if (_aiCitiesCache) return _aiCitiesCache;
  _aiCitiesCache = [
    buildAiRivalCity({
      cityId: 'AI-PORT01',
      cityName: '星港前哨镇',
      archetype: 'Lv.1 城防起步前哨',
      intelTip: '战术提示：带 1~2 支「💣破壁工兵」炸开外围防壁或装甲闸门，再摧毁东南电厂！',
      firstClearCash: 450,
      firstClearSupplies: 45,
      banner: '🏭',
      mapId: 'sunny_bay',
      mayorTier: 1,
      elo: 950,
      cash: 2400,
      warSupplies: 150,
      happiness: 72,
      population: 140,
      garrison: { vanguard: 2, drone: 2, breacher: 0, striker: 0, railgun: 0 },
      roadRadius: 4,
      wallRings: [{ radius: 3, level: 1 }],
      placements: [
        [-2, -1, 'sentry_turret', 1],
        [2, -1, 'sentry_turret', 1],
        [-1, -2, 'fire_station', 1],
        [1, -2, 'armored_vault', 1],
        [-2, 2, 'military_barracks', 1],
        [2, 2, 'police_station', 1],
        [5, 2, 'power_plant', 1],
        [-5, -2, 'wind_turbine', 1],
        [2, -5, 'water_tower', 1],
        [-2, 5, 'residential', 1],
        [1, 5, 'commercial', 1],
        [5, -1, 'industrial', 1],
      ],
    }),
    buildAiRivalCity({
      cityId: 'AI-BAY02',
      cityName: '碧湾防空堡',
      archetype: 'Lv.2 滨海防空要塞',
      intelTip: '战术提示：配备电磁防空塔专克无人机，建议「重装先锋 + 破壁工兵 + 疾风战车」陆路突破！',
      firstClearCash: 700,
      firstClearSupplies: 65,
      banner: '🌊',
      mapId: 'emerald_coast',
      mayorTier: 2,
      elo: 1120,
      cash: 4500,
      warSupplies: 260,
      happiness: 78,
      population: 340,
      garrison: { vanguard: 4, drone: 3, breacher: 0, striker: 2, railgun: 0 },
      extraSectors: ['2,4', '3,4'],
      roadRadius: 5,
      roadType: 'avenue',
      wallRings: [{ radius: 3, level: 1 }],
      placements: [
        [-2, -2, 'sentry_turret', 2],
        [2, -2, 'sentry_turret', 1],
        [1, -2, 'emp_tower', 1],
        [-2, 2, 'fire_station', 1],
        [2, 2, 'armored_vault', 2],
        [-1, 2, 'military_barracks', 2],
        [1, 2, 'armor_depot', 1],
        [4, 0, 'substation', 1],
        [-4, -3, 'solar_plant', 1],
        [4, -3, 'solar_plant', 1],
        [-4, 2, 'police_station', 1],
        [4, 2, 'commercial', 2],
        [-4, 4, 'residential', 2],
        [4, 4, 'villa', 2],
      ],
    }),
    buildAiRivalCity({
      cityId: 'AI-VAL03',
      cityName: '双河导弹要塞',
      archetype: 'Lv.3 重型炮火堡垒',
      intelTip: '战术提示：内圈坐镇 2×2 重型导弹堡！分散编队避免溅射，用电磁重炮或轨道打击优先点杀！',
      firstClearCash: 1050,
      firstClearSupplies: 90,
      banner: '🚀',
      mapId: 'twin_rivers',
      mayorTier: 3,
      elo: 1320,
      cash: 7200,
      warSupplies: 400,
      happiness: 80,
      population: 640,
      garrison: { vanguard: 6, drone: 5, breacher: 0, striker: 4, railgun: 1 },
      extraSectors: ['4,2', '4,3'],
      roadRadius: 5,
      roadType: 'avenue',
      wallRings: [{ radius: 4, level: 2 }],
      placements: [
        [-3, -3, 'sentry_turret', 2],
        [3, -3, 'sentry_turret', 2],
        [-3, 3, 'emp_tower', 2],
        [3, 3, 'emp_tower', 1],
        [1, -3, 'missile_battery', 1],
        [-2, -1, 'fire_station', 1],
        [-2, 2, 'hospital', 1],
        [2, 2, 'armored_vault', 2],
        [-3, 0, 'military_barracks', 2],
        [3, 0, 'armor_depot', 2],
        [6, 0, 'substation', 1],
        [-6, -1, 'solar_plant', 1],
        [6, -2, 'power_plant', 1],
        [-2, -6, 'university', 1],
        [2, -6, 'tower', 1],
      ],
    }),
    buildAiRivalCity({
      cityId: 'AI-ECO04',
      cityName: '翡翠指挥要塞',
      archetype: 'Lv.4 聚变双盾城塞',
      intelTip: '战术提示：战略指挥部为周围炮塔提速 +20%，先以破壁工兵+重炮切入摧毁指挥部与聚变穹顶！',
      firstClearCash: 1450,
      firstClearSupplies: 120,
      banner: '⚛',
      mapId: 'emerald_coast',
      mayorTier: 4,
      elo: 1540,
      cash: 10200,
      warSupplies: 560,
      happiness: 84,
      population: 960,
      garrison: { vanguard: 8, drone: 6, breacher: 1, striker: 5, railgun: 2 },
      extraSectors: ['2,1', '3,1', '4,2', '2,4'],
      roadRadius: 6,
      roadType: 'highway',
      wallRings: [{ radius: 4, level: 2 }],
      placements: [
        [-3, -3, 'sentry_turret', 2],
        [3, -3, 'sentry_turret', 2],
        [-3, 3, 'emp_tower', 2],
        [3, 3, 'emp_tower', 2],
        [-3, -1, 'missile_battery', 2],
        [1, -3, 'command_hq', 2],
        [2, 2, 'fusion_dome', 1],
        [-1, 2, 'fire_station', 1],
        [-2, 2, 'hospital', 1],
        [1, 2, 'armored_vault', 2],
        [-5, -2, 'military_barracks', 2],
        [5, -2, 'armor_depot', 2],
        [-5, 0, 'substation', 1],
        [5, 0, 'solar_plant', 1],
        [-5, 3, 'rail_hub', 1],
        [5, 3, 'metro_station', 1],
      ],
    }),
    buildAiRivalCity({
      cityId: 'AI-SKY05',
      cityName: '天际钛钢壁垒',
      archetype: 'Lv.4 双层要塞都会',
      intelTip: '战术提示：双层城防+双导弹堡纵深防御！采用「全息护盾+破壁工兵」强破外墙后双路包抄！',
      firstClearCash: 1850,
      firstClearSupplies: 150,
      banner: '🛡',
      mapId: 'sunny_bay',
      mayorTier: 4,
      elo: 1720,
      cash: 13000,
      warSupplies: 700,
      happiness: 86,
      population: 1220,
      garrison: { vanguard: 10, drone: 8, breacher: 1, striker: 7, railgun: 2 },
      extraSectors: ['2,1', '3,1', '1,2', '4,2', '2,4'],
      roadRadius: 6,
      roadType: 'highway',
      wallRings: [{ radius: 5, level: 2 }],
      placements: [
        [-4, -4, 'sentry_turret', 3],
        [4, -4, 'sentry_turret', 3],
        [-4, 4, 'sentry_turret', 2],
        [4, 4, 'sentry_turret', 2],
        [-2, -3, 'emp_tower', 2],
        [2, -3, 'emp_tower', 2],
        [-4, -2, 'missile_battery', 2],
        [2, 2, 'missile_battery', 2],
        [1, -2, 'command_hq', 2],
        [-2, 2, 'fusion_dome', 1],
        [-1, -2, 'fire_station', 1],
        [2, -1, 'hospital', 1],
        [-2, -1, 'armored_vault', 3],
        [3, 0, 'armored_vault', 2],
        [-4, 2, 'military_barracks', 3],
        [4, -2, 'armor_depot', 3],
        [-5, 2, 'substation', 1],
        [5, -2, 'substation', 1],
      ],
    }),
    buildAiRivalCity({
      cityId: 'AI-APEX06',
      cityName: '苍穹终极帝国',
      archetype: 'Lv.5 光盾终极霸主',
      intelTip: '巅峰挑战：Lv.3 电磁光盾全封闭壁垒 + 双Lv.3导弹堡 + 战略司令部，务必升满兵营/装甲厂再总攻！',
      firstClearCash: 2600,
      firstClearSupplies: 220,
      banner: '👑',
      mapId: 'twin_rivers',
      mayorTier: 5,
      elo: 1920,
      cash: 18000,
      warSupplies: 960,
      happiness: 90,
      population: 1680,
      garrison: { vanguard: 12, drone: 9, breacher: 2, striker: 8, railgun: 3 },
      extraSectors: ['2,1', '3,1', '1,2', '4,2', '1,3', '4,3'],
      roadRadius: 6,
      roadType: 'highway',
      wallRings: [{ radius: 5, level: 3 }],
      placements: [
        [-4, -4, 'sentry_turret', 3],
        [4, -4, 'sentry_turret', 3],
        [-4, 4, 'sentry_turret', 3],
        [4, 4, 'sentry_turret', 3],
        [-2, -4, 'emp_tower', 3],
        [2, -4, 'emp_tower', 3],
        [0, 4, 'emp_tower', 3],
        [-4, -2, 'missile_battery', 3],
        [2, 2, 'missile_battery', 3],
        [1, -3, 'command_hq', 3],
        [-2, 2, 'fusion_dome', 1],
        [-1, -2, 'fire_station', 1],
        [3, -1, 'fire_station', 1],
        [-3, 0, 'hospital', 1],
        [3, 0, 'hospital', 1],
        [-2, -1, 'armored_vault', 3],
        [2, -1, 'armored_vault', 3],
        [-4, 2, 'military_barracks', 3],
        [4, -2, 'armor_depot', 3],
        [-5, -2, 'substation', 1],
        [5, -2, 'substation', 1],
        [-1, -4, 'burj_khalifa', 1],
      ],
    }),
  ];
  return _aiCitiesCache;
}

export function pickFallbackOpponents(targetPower = 600, excludeIds = []) {
  const ex = new Set(excludeIds);
  const pool = getAiRivalCities().filter((c) => !ex.has(c.cityId));
  return pool
    .slice()
    .sort((a, b) => Math.abs(a.power - targetPower) - Math.abs(b.power - targetPower))
    .slice(0, 3);
}

// 为「迎战电脑突袭 (AI Defense Drill)」按我方战力与难度生成智能 AI 攻城军团（含破壁工兵！）
export function buildAiRaidArmy(playerPower = 500, difficulty = 'standard') {
  const mult = difficulty === 'invasion' ? 1.55 : difficulty === 'elite' ? 1.25 : 0.92;
  const budget = Math.max(180, Math.round(playerPower * 0.54 * mult));
  const vanguard = Math.max(2, Math.min(18, Math.round((budget * 0.3) / 16)));
  const drone = Math.max(2, Math.min(14, Math.round((budget * 0.24) / 16)));
  const breacher = Math.max(1, Math.min(8, Math.round((budget * 0.14) / 19)));
  const striker = Math.max(1, Math.min(12, Math.round((budget * 0.2) / 24)));
  const railgun = budget >= 260 ? Math.max(1, Math.min(6, Math.round((budget * 0.18) / 36))) : 0;
  return { vanguard, drone, breacher, striker, railgun };
}

// 守城演习中即使玩家未提前招募守军，市政厅、战术兵营与城防设施也会提供基础「都市应急守备队」
export function buildDefenseReserveGarrison(playerSnapshot) {
  const base = normalizeArmy(playerSnapshot?.garrison);
  const defSummary = summarizeCityDefense(playerSnapshot?.buildings || []);
  const minVan = Math.max(2, 1 + defSummary.hallLevel + Math.min(4, defSummary.policeTurrets + defSummary.barracksCount * 2));
  const minDrone = Math.max(2, 1 + Math.min(5, defSummary.policeTurrets + defSummary.dispatchHubs));
  const minStriker = defSummary.armorDepots > 0 ? 2 : defSummary.dispatchHubs > 0 ? 1 : 0;
  return {
    vanguard: Math.max(base.vanguard, minVan),
    drone: Math.max(base.drone, minDrone),
    breacher: base.breacher || 0,
    striker: Math.max(base.striker, minStriker),
    railgun: Math.max(base.railgun, defSummary.commandHqs > 0 ? 1 : 0),
  };
}

// =========================================================================
// 确定性 90 秒现代都市攻防模拟器（SiegeBattle）
// 支持两种模式：
//   - mode = 'attack'  : 玩家进攻 AI 电脑城邦 或 全网真人玩家城邦（含 100% 确定性服务端回放防作弊）
//   - mode = 'defense' : 玩家守卫自己的真实 48×48 城市，迎战智能 AI 电脑指挥官多波突袭！
// =========================================================================
export class SiegeBattle {
  constructor({
    mode = 'attack', // 'attack' | 'defense'
    defenderSnapshot,
    attackerArmy,
    attackerHappiness = 75,
    attackerTechBonus = null,
    attackerName = '我方都市',
    attackerCityId = 'MC-LOCAL1',
    hasOrbitalRelay = false,
    hasCooldownRelay = false,
    hasWarSenate = false, // 兼容旧调用字段
    seed = 20261229,
    replayCommands = null,
    isReplay = false,
    friendly = false,
    revengeOf = null,
    aiDifficulty = 'standard',
  }) {
    this.mode = mode === 'defense' ? 'defense' : 'attack';
    this.aiDifficulty = aiDifficulty || 'standard';
    this.defender = defenderSnapshot;
    this.mapDef = MAP_BY_ID[defenderSnapshot.mapId] || MAP_BY_ID.sunny_bay;
    this.attackerName = attackerName;
    this.attackerCityId = attackerCityId;
    this.attackerHappiness = attackerHappiness;
    this.attackerMorale = getMoraleMultiplier(attackerHappiness);
    this.defenderMorale = getMoraleMultiplier(defenderSnapshot.happiness ?? 75);
    this.attackerTechBonus = attackerTechBonus || { infantryMult: 1, armorMult: 1, barracksLv: 0, depotLv: 0 };
    this.defenderTechBonus = computeArmyTechBonus(defenderSnapshot.buildings || []);
    this.hasOrbitalRelay = !!(hasOrbitalRelay || hasWarSenate);
    this.hasCooldownRelay = !!(hasCooldownRelay || hasWarSenate);
    this.seed = (Number(seed) >>> 0) || 20261229;
    this.rng = makeSeededRng(this.seed);
    this.friendly = !!friendly;
    this.revengeOf = revengeOf || null;
    this.isReplay = !!isReplay;
    this.replayCommands = Array.isArray(replayCommands)
      ? replayCommands.slice().sort((a, b) => (a.tick || 0) - (b.tick || 0))
      : [];
    this._replayCursor = 0;

    this.initialArmy = normalizeArmy(attackerArmy);
    this.remainingArmy = { ...this.initialArmy };
    this.commandLog = [];

    this.phase = 'scout'; // 'scout' | 'fighting' | 'finished'
    this.scoutLeft = this.mode === 'defense' ? DEFENSE_PREP_SECONDS : SCOUT_SECONDS;
    this.battleLeft = BATTLE_SECONDS;
    this.tick = 0;
    this._accum = 0;
    this.finishedReason = '';

    // 进攻方战术冷却/激活状态
    this.tacticCd = { holo_shield: 0, overdrive: 0, orbital_strike: 0 };
    this.tacticActive = { holo_shield: 0, overdrive: 0, orbital_strike: 0 };
    // 守城演习方战术冷却/激活状态
    this.defTacticCd = { grid_overcharge: 0, nano_repair: 0, emp_pulse: 0 };
    this.defTacticActive = { grid_overcharge: 0, nano_repair: 0, emp_pulse: 0 };
    this.tacticFx = [];

    // 地形、道路、桥梁、城防围墙、电网与建筑初始化
    this.unlockedSet = new Set(defenderSnapshot.unlockedSectors || CORE_SECTOR_IDS);
    this.bridges = new Set();
    this.roadTiles = new Map(); // "x,y" -> roadId ('road' | 'avenue' | 'highway')
    this.tileBlockedByBldg = new Map(); // "x,y" -> targetObj
    this.wallTileMap = new Map(); // "x,y" -> intact wall/gate targetObj
    this.targets = [];
    this.units = [];
    this.projectiles = [];
    this.nextUnitId = 1;
    this._garrisonSpawned = false;
    this.garrisonRemaining =
      this.mode === 'defense'
        ? buildDefenseReserveGarrison(defenderSnapshot)
        : normalizeArmy(defenderSnapshot.garrison);
    this.initialGarrison = { ...this.garrisonRemaining };
    this.destroyedCount = 0;
    this.totalWeight = 0;
    this.destroyedWeight = 0;
    this.cityHallTarget = null;
    this.powerTargets = [];
    this.repairHubs = [];
    this.healHubs = [];
    this.overclockHubs = [];
    this.commandAuraHubs = [];
    this.dispatchHubs = [];
    this.totalPowerGen = 0;
    this.alivePowerGen = 0;
    this.powerBrownout = false;
    this.events = [];

    this._initMapAndTargets();
    this.deployTiles = this._computeDeployTiles();
    this.deployTileSet = new Set(this.deployTiles.map((p) => `${p.x},${p.y}`));

    // 守城演习模式：预生成 AI 电脑指挥官的多波智能攻势脚本
    this._aiPlan = this.mode === 'defense' ? this._buildAiAttackPlan() : [];
    this._aiCursor = 0;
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

  isWalkableTerrain(x, y, canFlyWater = false) {
    if (!this._isUnlocked(x, y)) return false;
    const ter = this._terrainAt(x, y);
    if (ter === 'water') return canFlyWater || this.bridges.has(`${x},${y}`);
    return true;
  }

  getPowerGridRatio() {
    if (this.totalPowerGen <= 0) return 1;
    return Math.max(0, Math.min(1, this.alivePowerGen / this.totalPowerGen));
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
      if (def.isRoad) {
        this.roadTiles.set(`${b.x},${b.y}`, b.id);
        continue;
      }
      if (def.isTrack) continue;

      const role = getBuildingCombatRole(b);
      if (!role) continue;
      const lv = Math.max(1, Math.min(3, Math.floor(b.level || 1)));
      const cx = b.x + (fw - 1) * 0.5;
      const cy = b.y + (fh - 1) * 0.5;
      const onHill = this._terrainAt(b.x, b.y) === 'hill';
      const hillMul = role.isTower && onHill ? 1 + (role.hillBonus || 0.2) : 1;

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
        cleanTech: !!b.cleanTech,
        wallMask: b.wallMask || 0,
        roadMask: b.roadMask || 0,
        role: role.role,
        label: role.label,
        hp: role.maxHp,
        maxHp: role.maxHp,
        weight: role.weight,
        isHall: !!role.isHall,
        isWall: !!role.isWall,
        isGate: !!role.isGate,
        isVault: !!role.isVault,
        isMilitary: !!role.isMilitary,
        isTower: !!role.isTower,
        isDedicatedTurret: !!role.isDedicatedTurret,
        isAntiAir: !!role.isAntiAir,
        antiAirMult: role.antiAirMult || 1,
        slowDuration: role.slowDuration || 0,
        minRange: role.minRange || 0,
        isPower: !!role.isPower,
        powerVal: role.powerVal || 0,
        isRepairHub: !!role.isRepairHub,
        armorRadius: role.armorRadius || 0,
        armorPct: role.armorPct || 0,
        repairAmount: role.repairAmount || 0,
        repairCd: role.repairCd || 0,
        repairTimer: 1.5,
        isHealHub: !!role.isHealHub,
        healRadius: role.healRadius || 0,
        healAmount: role.healAmount || 0,
        healCd: role.healCd || 0,
        healTimer: 1.0,
        overclockRadius: role.overclockRadius || 0,
        overclockBonus: role.overclockBonus || 0,
        isCommandAura: !!role.isCommandAura,
        auraRadius: role.auraRadius || 0,
        auraFireRateBonus: role.auraFireRateBonus || 0,
        isDispatchHub: !!role.isDispatchHub,
        isRelay: !!role.isRelay,
        onHill,
        attackRange: role.isTower ? Number(((role.attackRange || 4.5) * hillMul).toFixed(2)) : 0,
        attackDamage: role.isTower ? Math.round((role.attackDamage || 28) * hillMul * this.defenderMorale) : 0,
        attackRate: role.isTower ? role.attackRate || 1.05 : 0,
        splashRadius: role.isTower ? role.splashRadius || 0 : 0,
        cd: 0,
        stunLeft: 0,
        destroyed: false,
      };
      this.targets.push(obj);
      this.totalWeight += obj.weight;
      if (obj.isHall) this.cityHallTarget = obj;
      if (obj.isPower) {
        this.powerTargets.push(obj);
        this.totalPowerGen += obj.powerVal;
        this.alivePowerGen += obj.powerVal;
      }
      if (obj.isRepairHub) this.repairHubs.push(obj);
      if (obj.isHealHub) this.healHubs.push(obj);
      if (obj.overclockRadius > 0) this.overclockHubs.push(obj);
      if (obj.isCommandAura) this.commandAuraHubs.push(obj);
      if (obj.isDispatchHub) this.dispatchHubs.push(obj);

      for (let dy = 0; dy < fh; dy++) {
        for (let dx = 0; dx < fw; dx++) {
          const k = `${b.x + dx},${b.y + dy}`;
          this.tileBlockedByBldg.set(k, obj);
          if (obj.isWall || obj.isGate) {
            this.wallTileMap.set(k, obj);
          }
        }
      }
    }

    // 保底确保存在市政厅指挥中枢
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
        role: 'hq',
        label: '市政指挥中枢',
        hp: 1500,
        maxHp: 1500,
        weight: 28,
        isHall: true,
        isTower: false,
        isPower: false,
        powerVal: 0,
        isRepairHub: false,
        isHealHub: false,
        isDispatchHub: false,
        isRelay: false,
        onHill: false,
        attackRange: 0,
        attackDamage: 0,
        attackRate: 0,
        splashRadius: 0,
        cd: 0,
        stunLeft: 0,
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

  // 智能 AI 电脑指挥官多波攻势规划（用于守城演习 mode === 'defense'）
  _buildAiAttackPlan() {
    if (!this.deployTiles.length) return [];
    const hall = this.cityHallTarget || { cx: 23, cy: 22 };
    const pickClosestDeploy = (tx, ty, preferBeach = false) => {
      let best = this.deployTiles[0];
      let bestScore = Infinity;
      for (const p of this.deployTiles) {
        const d = Math.hypot(p.x - tx, p.y - ty);
        const bias = preferBeach && p.kind === 'beach' ? 0.8 : 1.0;
        if (d * bias < bestScore) {
          bestScore = d * bias;
          best = p;
        }
      }
      return best;
    };

    const mainEntry = pickClosestDeploy(hall.cx, hall.cy, false);
    const powerTarget = this.powerTargets[0] || hall;
    const flankEntry = pickClosestDeploy(powerTarget.cx, powerTarget.cy, true);
    // 再找一个与主攻方向尽量远离的第三侧翼点
    let thirdEntry = mainEntry;
    let maxSep = -1;
    for (const p of this.deployTiles) {
      const sep = Math.hypot(p.x - mainEntry.x, p.y - mainEntry.y);
      if (sep > maxSep) {
        maxSep = sep;
        thirdEntry = p;
      }
    }

    const plan = [];
    const pool = { ...this.initialArmy };
    const scheduleWave = (startTick, entries, unitList) => {
      let t = startTick;
      let idx = 0;
      for (const uId of unitList) {
        if ((pool[uId] || 0) <= 0) continue;
        pool[uId] -= 1;
        const pt = entries[idx % entries.length];
        plan.push({ tick: t, type: 'deploy', unitId: uId, gx: pt.x, gy: pt.y });
        t += 5;
        idx += 1;
      }
    };

    // Wave 1 (tick 65): 先遣破壁工兵 + 无人机切入侧翼 + 重装先锋试探主轴
    const w1 = [];
    for (let i = 0; i < Math.ceil((pool.breacher || 0) * 0.55); i++) w1.push('breacher');
    for (let i = 0; i < Math.ceil((pool.drone || 0) * 0.45); i++) w1.push('drone');
    for (let i = 0; i < Math.ceil((pool.vanguard || 0) * 0.4); i++) w1.push('vanguard');
    scheduleWave(65, [mainEntry, flankEntry], w1);

    // Wave 2 (tick 180): 疾风战车高速侧翼包抄 + 施放全息护盾
    const w2 = [];
    for (let i = 0; i < Math.ceil((pool.striker || 0) * 0.55); i++) w2.push('striker');
    for (let i = 0; i < Math.ceil((pool.vanguard || 0) * 0.45); i++) w2.push('vanguard');
    for (let i = 0; i < Math.ceil((pool.breacher || 0) * 0.5); i++) w2.push('breacher');
    scheduleWave(180, [mainEntry, thirdEntry], w2);
    plan.push({ tick: 215, type: 'tactic', tacticId: 'holo_shield', gx: hall.cx, gy: hall.cy });

    // Wave 3 (tick 310) & 帝国总攻额外第 4~5 波（tick 440 / 560）
    if (this.aiDifficulty === 'invasion') {
      const w3 = [];
      for (let i = 0; i < Math.ceil((pool.railgun || 0) * 0.5); i++) w3.push('railgun');
      for (let i = 0; i < Math.ceil((pool.drone || 0) * 0.55); i++) w3.push('drone');
      for (let i = 0; i < Math.ceil((pool.striker || 0) * 0.5); i++) w3.push('striker');
      scheduleWave(300, [flankEntry, thirdEntry], w3);
      plan.push({ tick: 345, type: 'tactic', tacticId: 'overdrive', gx: hall.cx, gy: hall.cy });

      const w4 = [];
      for (const id of ['breacher', 'vanguard', 'railgun', 'striker', 'drone']) {
        while ((pool[id] || 0) > 0) {
          w4.push(id);
          pool[id] -= 1;
        }
      }
      scheduleWave(440, [mainEntry, flankEntry, thirdEntry], w4);
      plan.push({ tick: 520, type: 'tactic', tacticId: 'holo_shield', gx: hall.cx, gy: hall.cy });
    } else {
      const w3 = [];
      for (const id of ['breacher', 'vanguard', 'railgun', 'drone', 'striker']) {
        while ((pool[id] || 0) > 0) {
          w3.push(id);
          pool[id] -= 1;
        }
      }
      scheduleWave(320, [mainEntry, flankEntry, thirdEntry], w3);
      plan.push({ tick: 365, type: 'tactic', tacticId: 'overdrive', gx: hall.cx, gy: hall.cy });
    }

    plan.sort((a, b) => a.tick - b.tick);
    return plan;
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

  // 进攻模式：部署我方进攻特遣队
  deploy(unitId, gx, gy, { fromReplay = false, fromAi = false } = {}) {
    if (this.phase === 'finished') return { ok: false, reason: '战斗已结束' };
    const uDef = TACTICAL_UNIT_MAP[unitId];
    if (!uDef) return { ok: false, reason: '未知战术单位' };
    if ((this.remainingArmy[unitId] || 0) <= 0) return { ok: false, reason: `${uDef.short}已全部投入战场` };
    const spot = this.findNearestDeployTile(Math.round(gx), Math.round(gy), fromReplay || fromAi ? 8 : 4.5);
    if (!spot) return { ok: false, reason: '请部署在绿色边界或金色海滩登陆点' };

    if (this.phase === 'scout') {
      this.phase = 'fighting';
      this.scoutLeft = 0;
    }

    this.remainingArmy[unitId] -= 1;
    if (!fromReplay && !fromAi) {
      this.commandLog.push({ tick: this.tick, type: 'deploy', unitId, gx: spot.x, gy: spot.y });
    }
    this._spawnUnit('attacker', unitId, spot.x + (this.rng() - 0.5) * 0.24, spot.y + (this.rng() - 0.5) * 0.24);
    return { ok: true, x: spot.x, y: spot.y };
  }

  // 守城演习模式：玩家点击己方城市任意可通行地块空降应急守备队！
  deployDefender(unitId, gx, gy) {
    if (this.mode !== 'defense') return { ok: false, reason: '仅守城演习支持手动调度守备队' };
    if (this.phase === 'finished') return { ok: false, reason: '演习已结束' };
    const uDef = TACTICAL_UNIT_MAP[unitId];
    if (!uDef) return { ok: false, reason: '未知单位' };
    if ((this.garrisonRemaining[unitId] || 0) <= 0) return { ok: false, reason: `${uDef.short}守备队已全部出动` };
    let tx = Math.round(gx);
    let ty = Math.round(gy);
    if (!this.isWalkableTerrain(tx, ty, !!uDef.canFlyWater)) {
      // 自动吸附附近 3 格内最近陆地/道路
      let found = null;
      let bestD = Infinity;
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const cx = tx + dx;
          const cy = ty + dy;
          if (!this.isWalkableTerrain(cx, cy, !!uDef.canFlyWater)) continue;
          const d = Math.hypot(dx, dy);
          if (d < bestD) {
            bestD = d;
            found = [cx, cy];
          }
        }
      }
      if (!found) return { ok: false, reason: '请点击己方城市陆地或街道派遣守军' };
      [tx, ty] = found;
    }
    this.garrisonRemaining[unitId] -= 1;
    this._spawnUnit('defender', unitId, tx + (this.rng() - 0.5) * 0.2, ty + (this.rng() - 0.5) * 0.2);
    this.tacticFx.push({ type: 'dispatch', x: tx, y: ty, ttl: 0.9, color: '#38BDF8' });
    return { ok: true, x: tx, y: ty };
  }

  // 进攻方指挥官主动战术
  useTactic(tacticId, gx = null, gy = null, { fromReplay = false, fromAi = false } = {}) {
    if (this.phase === 'finished') return { ok: false, reason: '战斗已结束' };
    const tac = COMMANDER_TACTIC_MAP[tacticId];
    if (!tac) return { ok: false, reason: '未知战术' };
    if (tac.reqRelay && !this.hasOrbitalRelay) {
      return { ok: false, reason: '需市政厅 Lv.2+、理工学院或高塔地标解锁「轨道精准打击」' };
    }
    if ((this.tacticCd[tacticId] || 0) > 0) {
      return { ok: false, reason: `冷却中（${Math.ceil(this.tacticCd[tacticId])}s）` };
    }
    if (this.phase === 'scout') {
      this.phase = 'fighting';
      this.scoutLeft = 0;
    }

    const cdMul = this.hasCooldownRelay ? 0.8 : 1.0;
    this.tacticCd[tacticId] = Number((tac.cooldown * cdMul).toFixed(1));
    this.tacticActive[tacticId] = tac.duration;
    const tx = Number.isFinite(gx) ? Math.round(gx) : null;
    const ty = Number.isFinite(gy) ? Math.round(gy) : null;
    if (!fromReplay && !fromAi) {
      this.commandLog.push({ tick: this.tick, type: 'tactic', tacticId, gx: tx, gy: ty });
    }

    if (tacticId === 'orbital_strike') {
      const priority = this.targets.filter((t) => !t.destroyed && (t.isTower || t.isPower || t.isRepairHub || t.isHealHub));
      const pool = priority.length ? priority : this.targets.filter((t) => !t.destroyed);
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
        this._damageBuilding(best, tac.damage || 300, { bypassArmor: true });
        if (!best.destroyed && best.isTower) {
          best.stunLeft = Math.max(best.stunLeft || 0, tac.stunSeconds || 3.0);
        }
        this.tacticFx.push({ type: 'orbital', x: best.cx, y: best.cy, ttl: 1.8, color: tac.color });
      }
    } else {
      this.tacticFx.push({
        type: tacticId,
        x: this.cityHallTarget.cx,
        y: this.cityHallTarget.cy,
        ttl: tac.duration,
        color: tac.color,
      });
    }
    this.events.push({ type: 'tactic', id: tacticId, name: tac.name });
    return { ok: true, tactic: tac };
  }

  // 守城演习模式：玩家作为城市市长施放三大现代城市防务战术！
  useDefenseTactic(tacticId) {
    if (this.mode !== 'defense') return { ok: false, reason: '仅守城演习可用防务战术' };
    if (this.phase === 'finished') return { ok: false, reason: '演习已结束' };
    const tac = DEFENSE_TACTIC_MAP[tacticId];
    if (!tac) return { ok: false, reason: '未知防务战术' };
    if ((this.defTacticCd[tacticId] || 0) > 0) {
      return { ok: false, reason: `冷却中（${Math.ceil(this.defTacticCd[tacticId])}s）` };
    }
    this.defTacticCd[tacticId] = tac.cooldown;
    this.defTacticActive[tacticId] = tac.duration;

    if (tacticId === 'nano_repair') {
      for (const b of this.targets) {
        if (!b.destroyed && b.hp < b.maxHp) {
          b.hp = Math.min(b.maxHp, Math.round(b.hp + b.maxHp * 0.25));
        }
      }
      for (const u of this.units) {
        if (u.alive && u.side === 'defender' && u.hp < u.maxHp) {
          u.hp = Math.min(u.maxHp, Math.round(u.hp + u.maxHp * 0.25));
        }
      }
      this.tacticFx.push({ type: 'repair_wave', x: this.cityHallTarget.cx, y: this.cityHallTarget.cy, ttl: 1.5, color: tac.color });
    } else if (tacticId === 'emp_pulse') {
      for (const u of this.units) {
        if (u.alive && u.side === 'attacker') {
          this._damageUnit(u, tac.damage || 85, { ranged: true });
          u.slowLeft = Math.max(u.slowLeft || 0, tac.duration || 4);
        }
      }
      this.tacticFx.push({ type: 'emp_wave', x: this.cityHallTarget.cx, y: this.cityHallTarget.cy, ttl: 1.8, color: tac.color });
    } else {
      this.tacticFx.push({ type: 'overcharge', x: this.cityHallTarget.cx, y: this.cityHallTarget.cy, ttl: tac.duration, color: tac.color });
    }
    this.events.push({ type: 'def_tactic', id: tacticId, name: tac.name });
    return { ok: true, tactic: tac };
  }

  _spawnUnit(side, unitId, x, y) {
    const def = TACTICAL_UNIT_MAP[unitId];
    const morale = side === 'attacker' ? this.attackerMorale : this.defenderMorale;
    const tech = side === 'attacker' ? this.attackerTechBonus : this.defenderTechBonus;
    const techMult = def.techGroup === 'armor' ? tech?.armorMult || 1 : tech?.infantryMult || 1;
    const statMul = morale * techMult;
    const maxHp = Math.round(def.hp * statMul);
    this.units.push({
      uid: this.nextUnitId++,
      side, // 'attacker' | 'defender'
      id: unitId,
      x,
      y,
      hp: maxHp,
      maxHp,
      atk: Math.round(def.atk * statMul),
      range: def.range,
      speed: def.speed,
      atkCd: def.atkCd,
      cd: 0,
      slowLeft: 0,
      canFlyWater: !!def.canFlyWater,
      roadSpeedMult: def.roadSpeedMult || 1.12,
      highwaySpeedMult: def.highwaySpeedMult || 1.18,
      towerMult: def.towerMult || 1,
      powerMult: def.powerMult || 1,
      wallMult: def.wallMult || 1,
      gateMult: def.gateMult || 1,
      wallSplashRadius: def.wallSplashRadius || 0,
      hallMult: def.hallMult || 1,
      bldgMult: def.bldgMult || 1,
      counter: def.counter || {},
      blockedByWall: null,
      alive: true,
      facing: 0,
    });
  }

  // 进攻模式下敌方守备队从市政厅 + 轻轨站/火车站动态快速集结！
  _maybeSpawnGarrison() {
    if (this._garrisonSpawned) return;
    if (this.mode === 'defense') {
      // 守城演习：初始自动出动 40% 守军巡防，其余 60% 留给玩家随时手动空降拦截！
      this._garrisonSpawned = true;
      const anchors = [
        this.cityHallTarget,
        ...this.dispatchHubs.filter((h) => !h.destroyed),
      ].filter(Boolean);
      let aIdx = 0;
      for (const id of TACTICAL_UNIT_IDS) {
        const autoCnt = Math.floor((this.garrisonRemaining[id] || 0) * 0.4);
        for (let i = 0; i < autoCnt; i++) {
          const anchor = anchors[aIdx % anchors.length];
          aIdx += 1;
          const ang = (i * 2.39996 + this.rng() * 0.5) % (Math.PI * 2);
          let sx = Math.round(anchor.cx + Math.cos(ang) * 1.6);
          let sy = Math.round(anchor.cy + Math.sin(ang) * 1.6);
          if (!this.isWalkableTerrain(sx, sy, !!TACTICAL_UNIT_MAP[id]?.canFlyWater)) {
            sx = Math.round(anchor.cx);
            sy = Math.round(anchor.cy + 1);
          }
          this._spawnUnit('defender', id, sx + (this.rng() - 0.5) * 0.25, sy + (this.rng() - 0.5) * 0.25);
        }
        this.garrisonRemaining[id] = Math.max(0, (this.garrisonRemaining[id] || 0) - autoCnt);
      }
      return;
    }

    const atkUnits = this.units.filter((u) => u.side === 'attacker' && u.alive);
    if (!atkUnits.length) return;
    this._garrisonSpawned = true;
    const anchors = [
      this.cityHallTarget,
      ...this.dispatchHubs.filter((h) => !h.destroyed),
    ].filter(Boolean);
    let aIdx = 0;
    for (const id of TACTICAL_UNIT_IDS) {
      const count = this.garrisonRemaining[id] || 0;
      for (let i = 0; i < count; i++) {
        const anchor = anchors[aIdx % anchors.length];
        aIdx += 1;
        const ang = (i * 2.39996 + this.rng() * 0.5) % (Math.PI * 2);
        const rad = 1.4 + (i % 3) * 0.65;
        let sx = Math.round(anchor.cx + Math.cos(ang) * rad);
        let sy = Math.round(anchor.cy + Math.sin(ang) * rad);
        if (!this.isWalkableTerrain(sx, sy, !!TACTICAL_UNIT_MAP[id]?.canFlyWater)) {
          sx = Math.round(anchor.cx);
          sy = Math.round(anchor.cy + 1);
        }
        this._spawnUnit('defender', id, sx + (this.rng() - 0.5) * 0.25, sy + (this.rng() - 0.5) * 0.25);
      }
      this.garrisonRemaining[id] = 0;
    }
  }

  _isProtectedByFireStation(bldg) {
    if (!bldg || bldg.isRepairHub) return false;
    for (const fs of this.repairHubs) {
      if (fs.destroyed) continue;
      if (Math.hypot(fs.cx - bldg.cx, fs.cy - bldg.cy) <= fs.armorRadius) return true;
    }
    return false;
  }

  _isOverclockedBySubstation(turret) {
    if (this.powerBrownout) return false;
    for (const sub of this.overclockHubs) {
      if (sub.destroyed) continue;
      if (Math.hypot(sub.cx - turret.cx, sub.cy - turret.cy) <= sub.overclockRadius) return true;
    }
    return false;
  }

  _getCommandAuraBonus(turret) {
    let best = 0;
    for (const hq of this.commandAuraHubs) {
      if (hq.destroyed) continue;
      if (Math.hypot(hq.cx - turret.cx, hq.cy - turret.cy) <= hq.auraRadius) {
        best = Math.max(best, hq.auraFireRateBonus || 0.15);
      }
    }
    return best;
  }

  _damageBuilding(bldg, rawDmg, { bypassArmor = false } = {}) {
    if (!bldg || bldg.destroyed) return;
    let dmg = rawDmg;
    if (!bypassArmor && this._isProtectedByFireStation(bldg)) {
      dmg = Math.max(1, Math.round(dmg * 0.75)); // 消防局 4.2 格护甲减伤 -25%！
    }
    bldg.hp = Math.max(0, bldg.hp - dmg);
    if (bldg.hp <= 0) {
      bldg.destroyed = true;
      this.destroyedCount += 1;
      this.destroyedWeight += bldg.weight;
      for (let dy = 0; dy < bldg.fh; dy++) {
        for (let dx = 0; dx < bldg.fw; dx++) {
          const k = `${bldg.x + dx},${bldg.y + dy}`;
          this.tileBlockedByBldg.delete(k);
          this.wallTileMap.delete(k);
        }
      }
      // 实时检测城市电网瘫痪（Power Brownout）！
      if (bldg.isPower && bldg.powerVal > 0) {
        this.alivePowerGen = Math.max(0, this.alivePowerGen - bldg.powerVal);
        if (!this.powerBrownout && this.totalPowerGen > 0 && this.alivePowerGen / this.totalPowerGen < 0.5) {
          this.powerBrownout = true;
          this.events.push({ type: 'power_brownout', ratio: this.getPowerGridRatio() });
          this.tacticFx.push({ type: 'brownout', x: bldg.cx, y: bldg.cy, ttl: 2.0, color: '#38BDF8' });
        }
      }
      this.events.push({
        type: 'bldg_down',
        id: bldg.id,
        x: bldg.x,
        y: bldg.y,
        isHall: bldg.isHall,
        isPower: bldg.isPower,
      });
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
      this.tacticActive.holo_shield > 0 &&
      (targetUnit.id === 'vanguard' || targetUnit.id === 'railgun')
    ) {
      dmg *= 0.55; // 全息护盾：-45% 防御塔与远程无人机伤害
    }
    targetUnit.hp = Math.max(0, targetUnit.hp - Math.round(dmg));
    if (targetUnit.hp <= 0) targetUnit.alive = false;
  }

  _pickAttackerTarget(u) {
    // 0) 地面单位若正被前方完好合金防壁/装甲闸门拦住，立即就地强攻破壁！
    if (!u.canFlyWater && u.blockedByWall && !u.blockedByWall.destroyed) {
      if (Math.hypot(u.blockedByWall.cx - u.x, u.blockedByWall.cy - u.y) <= u.range + 1.6) {
        return { kind: 'bldg', obj: u.blockedByWall };
      }
      u.blockedByWall = null;
    }

    // 1) 破壁工兵优先锁定 14 格内完好的合金防壁或装甲闸门爆破开路！
    if (u.id === 'breacher') {
      let bestW = null;
      let bestD = 14;
      for (const b of this.targets) {
        if (b.destroyed || (!b.isWall && !b.isGate)) continue;
        const d = Math.hypot(b.cx - u.x, b.cy - u.y);
        const sc = b.isGate ? d * 0.92 : d;
        if (sc < bestD) {
          bestD = sc;
          bestW = b;
        }
      }
      if (bestW) return { kind: 'bldg', obj: bestW };
    }

    // 2) 附近有敌方守备队时优先接敌（电磁重炮与破壁工兵仍专注攻坚建筑）
    if (u.id !== 'railgun' && u.id !== 'breacher') {
      let bestDef = null;
      let bestD = u.id === 'striker' ? 6.5 : 4.2;
      for (const e of this.units) {
        if (!e.alive || e.side !== 'defender') continue;
        const d = Math.hypot(e.x - u.x, e.y - u.y);
        const priority = u.id === 'striker' && (e.id === 'drone' || e.id === 'railgun') ? d * 0.65 : d;
        if (priority < bestD) {
          bestD = priority;
          bestDef = e;
        }
      }
      if (bestDef) return { kind: 'unit', obj: bestDef };
    }

    // 3) 战术建筑优先级：重炮优先点杀防御塔/导弹堡/电站；无人机优先切入电站与医疗站；普通地面兵不主动去啃无关外墙（仅被阻挡时破墙！）
    let bestB = null;
    let bestScore = Infinity;
    for (const b of this.targets) {
      if (b.destroyed) continue;
      if ((b.isWall || b.isGate) && u.id !== 'breacher') continue;
      const d = Math.hypot(b.cx - u.x, b.cy - u.y);
      let bias = 1.0;
      if (u.id === 'railgun' && (b.isTower || b.isPower)) bias = 0.56;
      else if (u.id === 'drone' && (b.isPower || b.isHealHub || b.isRepairHub)) bias = 0.7;
      else if (b.isTower) bias = 0.74;
      else if (b.isPower || b.isRepairHub || b.isCommandAura) bias = 0.8;
      else if (b.isHall) bias = 0.86;
      const sc = d * bias;
      if (sc < bestScore) {
        bestScore = sc;
        bestB = b;
      }
    }
    if (!bestB) {
      // 若除城墙外全部目标均已摧毁，收尾清理剩余墙体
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
      const sc = u.id === 'striker' && (e.id === 'drone' || e.id === 'railgun') ? d * 0.65 : d;
      if (sc < bestD) {
        bestD = sc;
        best = e;
      }
    }
    return best;
  }

  _getTileSpeedBoost(u) {
    if (u.canFlyWater) return 1.0;
    const roadId = this.roadTiles.get(`${Math.round(u.x)},${Math.round(u.y)}`);
    if (!roadId) return 1.0;
    return roadId === 'highway' ? u.highwaySpeedMult : u.roadSpeedMult;
  }

  _isWallBlockedForUnit(u, gx, gy) {
    if (u.canFlyWater) return null; // 无人机可飞越合金防壁与闸门
    const wall = this.wallTileMap.get(`${gx},${gy}`);
    if (!wall || wall.destroyed) return null;
    // 装甲闸门：我方守军可畅通无阻，敌方进攻部队被物理拦停！
    if (wall.isGate && u.side === 'defender') return null;
    return wall;
  }

  _moveUnitToward(u, tx, ty, baseStepDist) {
    const dx = tx - u.x;
    const dy = ty - u.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.05) return;
    u.facing = Math.atan2(dy, dx);
    const ux = dx / dist;
    const uy = dy / dist;
    const slowMul = u.slowLeft > 0 ? 0.5 : 1.0;
    const stepDist = baseStepDist * this._getTileSpeedBoost(u) * slowMul;

    let firstWallBlocker = null;
    const angles = [0, 0.45, -0.45, 0.95, -0.95];
    for (let i = 0; i < angles.length; i++) {
      const ang = angles[i];
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const vx = ux * ca - uy * sa;
      const vy = ux * sa + uy * ca;
      const nx = u.x + vx * stepDist;
      const ny = u.y + vy * stepDist;
      const gx = Math.round(nx);
      const gy = Math.round(ny);
      if (!this.isWalkableTerrain(gx, gy, u.canFlyWater)) continue;
      const blocker = this._isWallBlockedForUnit(u, gx, gy);
      if (blocker) {
        if (!firstWallBlocker) firstWallBlocker = blocker;
        continue;
      }
      // 顺着防壁前冲时若正面被墙堵死且仅靠大角绕行（i >= 3），进攻单位优先直接破壁而非来回蹭墙
      if (u.side === 'attacker' && firstWallBlocker && i >= 3) {
        u.blockedByWall = firstWallBlocker;
        return;
      }
      u.blockedByWall = null;
      u.x = nx;
      u.y = ny;
      return;
    }

    // 正面和侧翼全被城墙封锁：进攻方立刻锁定前方防壁/闸门发起强攻破壁！
    if (u.side === 'attacker' && firstWallBlocker) {
      u.blockedByWall = firstWallBlocker;
      return;
    }

    // 地面单位遇江河阻隔时自动寻路朝最近跨河大桥机动
    if (!u.canFlyWater && this.bridges.size > 0) {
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
        const gx = Math.round(nx);
        const gy = Math.round(ny);
        if (this.isWalkableTerrain(gx, gy, false) && !this._isWallBlockedForUnit(u, gx, gy)) {
          u.x = nx;
          u.y = ny;
        }
      }
    }
  }

  _simTick() {
    if (this.phase === 'finished') return;

    // 回放模式按精确 tick 重放指令
    while (this._replayCursor < this.replayCommands.length && (this.replayCommands[this._replayCursor].tick || 0) <= this.tick) {
      const cmd = this.replayCommands[this._replayCursor++];
      if (cmd.type === 'deploy') this.deploy(cmd.unitId, cmd.gx, cmd.gy, { fromReplay: true });
      else if (cmd.type === 'tactic') this.useTactic(cmd.tacticId, cmd.gx, cmd.gy, { fromReplay: true });
    }

    // 守城演习模式：推进智能 AI 电脑指挥官脚本
    if (this.mode === 'defense' && this.phase === 'fighting') {
      while (this._aiCursor < this._aiPlan.length && this._aiPlan[this._aiCursor].tick <= this.tick) {
        const cmd = this._aiPlan[this._aiCursor++];
        if (cmd.type === 'deploy') this.deploy(cmd.unitId, cmd.gx, cmd.gy, { fromAi: true });
        else if (cmd.type === 'tactic') this.useTactic(cmd.tacticId, cmd.gx, cmd.gy, { fromAi: true });
      }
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

    // 双方战术持续时间与冷却推进
    for (const tid of Object.keys(this.tacticCd)) {
      if (this.tacticCd[tid] > 0) this.tacticCd[tid] = Math.max(0, Number((this.tacticCd[tid] - SIM_STEP).toFixed(2)));
      if (this.tacticActive[tid] > 0) this.tacticActive[tid] = Math.max(0, Number((this.tacticActive[tid] - SIM_STEP).toFixed(2)));
    }
    for (const tid of Object.keys(this.defTacticCd)) {
      if (this.defTacticCd[tid] > 0) this.defTacticCd[tid] = Math.max(0, Number((this.defTacticCd[tid] - SIM_STEP).toFixed(2)));
      if (this.defTacticActive[tid] > 0) this.defTacticActive[tid] = Math.max(0, Number((this.defTacticActive[tid] - SIM_STEP).toFixed(2)));
    }
    this.tacticFx = this.tacticFx
      .map((fx) => ({ ...fx, ttl: fx.ttl - SIM_STEP }))
      .filter((fx) => fx.ttl > 0);

    // 触发守城守备队迎战
    this._maybeSpawnGarrison();

    const chargeSpdMul = this.tacticActive.overdrive > 0 ? 1.3 : 1.0;
    const chargeAtkMul = this.tacticActive.overdrive > 0 ? 1.25 : 1.0;

    // 1) 双方现代战术单位行动
    for (const u of this.units) {
      if (!u.alive) continue;
      if (u.cd > 0) u.cd = Math.max(0, Number((u.cd - SIM_STEP).toFixed(2)));
      if (u.slowLeft > 0) u.slowLeft = Math.max(0, Number((u.slowLeft - SIM_STEP).toFixed(2)));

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
                this.projectiles.push({
                  x: u.x,
                  y: u.y,
                  tx,
                  ty,
                  color: u.id === 'railgun' ? '#FB7185' : '#C084FC',
                  ttl: u.id === 'railgun' ? 0.34 : 0.24,
                  maxTtl: u.id === 'railgun' ? 0.34 : 0.24,
                  kind: u.id === 'railgun' ? 'rail' : 'pulse',
                });
              }
            } else {
              const b = tgt.obj;
              const mult = b.isWall
                ? u.wallMult
                : b.isGate
                  ? u.gateMult
                  : b.isTower
                    ? u.towerMult
                    : b.isPower
                      ? u.powerMult
                      : b.isHall
                        ? u.hallMult
                        : u.bldgMult;
              const dealt = Math.round(rawAtk * mult);
              this._damageBuilding(b, dealt);
              // 破壁工兵定向爆破对相邻 1.45 格内墙段触发 60% 连锁溅射！
              if (u.wallSplashRadius > 0 && (b.isWall || b.isGate)) {
                this.tacticFx.push({ type: 'breach', x: b.cx, y: b.cy, ttl: 0.45, color: '#F97316' });
                for (const nb of this.targets) {
                  if (nb === b || nb.destroyed || (!nb.isWall && !nb.isGate)) continue;
                  if (Math.hypot(nb.cx - b.cx, nb.cy - b.cy) <= u.wallSplashRadius) {
                    this._damageBuilding(nb, Math.round(dealt * 0.6));
                  }
                }
              }
              if (u.range > 1.8) {
                this.projectiles.push({
                  x: u.x,
                  y: u.y,
                  tx,
                  ty,
                  color: u.id === 'railgun' ? '#FB7185' : '#C084FC',
                  ttl: u.id === 'railgun' ? 0.34 : 0.24,
                  maxTtl: u.id === 'railgun' ? 0.34 : 0.24,
                  kind: u.id === 'railgun' ? 'rail' : 'pulse',
                });
              }
            }
          }
        } else {
          this._moveUnitToward(u, tx, ty, u.speed * chargeSpdMul * SIM_STEP);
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
              this.projectiles.push({
                x: u.x,
                y: u.y,
                tx: foe.x,
                ty: foe.y,
                color: '#38BDF8',
                ttl: 0.24,
                maxTtl: 0.24,
                kind: 'pulse',
              });
            }
          }
        } else {
          this._moveUnitToward(u, foe.x, foe.y, u.speed * SIM_STEP);
        }
      }
    }

    // 2) 全城防御塔自动开火（脉冲哨戒塔、电磁防空塔、2×2重型导弹堡、警察局、聚变穹顶；含战略指挥部光环、变电站超频与电网瘫痪！）
    const defOvercharge = this.defTacticActive.grid_overcharge > 0;
    for (const tw of this.targets) {
      if (tw.destroyed || !tw.isTower) continue;
      if (tw.stunLeft > 0) {
        tw.stunLeft = Math.max(0, Number((tw.stunLeft - SIM_STEP).toFixed(2)));
        continue;
      }
      if (tw.cd > 0) tw.cd = Math.max(0, Number((tw.cd - SIM_STEP).toFixed(2)));
      if (tw.cd > 0) continue;

      const effRange = defOvercharge && !this.powerBrownout ? tw.attackRange * 1.2 : tw.attackRange;
      const minR = tw.minRange || 0;
      let best = null;
      let bestScore = Infinity;
      for (const u of this.units) {
        if (!u.alive || u.side !== 'attacker') continue;
        const d = Math.hypot(u.x - tw.cx, u.y - tw.cy);
        if (d > effRange || d < minR) continue;
        // 电磁防空塔优先锁定空中无人机！
        const sc = tw.isAntiAir && u.canFlyWater ? d * 0.45 : d;
        if (sc < bestScore) {
          bestScore = sc;
          best = u;
        }
      }
      if (best) {
        let rateMul = 1.0;
        if (this.powerBrownout) rateMul *= 1.54; // 电网瘫痪：射速 -35%！
        else {
          if (this._isOverclockedBySubstation(tw)) rateMul *= 0.8; // 变电站超频：射速 +25%
          const hqBonus = this._getCommandAuraBonus(tw);
          if (hqBonus > 0) rateMul *= 1 / (1 + hqBonus); // 战略指挥部光环：射速 +15~25%
        }
        if (defOvercharge && !this.powerBrownout) rateMul *= 0.72; // 电网过载：射速 +40%
        tw.cd = Number((tw.attackRate * rateMul).toFixed(2));
        const projKind =
          tw.role === 'missile' ? 'missile' : tw.isAntiAir ? 'emp_arc' : tw.splashRadius > 0 ? 'plasma' : 'emp';
        const projCol =
          tw.role === 'missile' ? '#F97316' : tw.isAntiAir ? '#A855F7' : tw.splashRadius > 0 ? '#06B6D4' : '#38BDF8';
        this.projectiles.push({
          x: tw.cx,
          y: tw.cy,
          tx: best.x,
          ty: best.y,
          color: projCol,
          ttl: tw.splashRadius > 0 ? 0.42 : 0.24,
          maxTtl: tw.splashRadius > 0 ? 0.42 : 0.24,
          kind: projKind,
        });
        if (tw.splashRadius > 0) {
          for (const u of this.units) {
            if (!u.alive || u.side !== 'attacker') continue;
            const sd = Math.hypot(u.x - best.x, u.y - best.y);
            if (sd <= tw.splashRadius) {
              const falloff = sd < 0.65 ? 1 : 0.65;
              this._damageUnit(u, tw.attackDamage * falloff, { ranged: true });
            }
          }
        } else {
          const dmg = tw.isAntiAir && best.canFlyWater ? tw.attackDamage * (tw.antiAirMult || 1.8) : tw.attackDamage;
          this._damageUnit(best, dmg, { ranged: true });
          if (tw.slowDuration > 0 && best.alive) {
            best.slowLeft = Math.max(best.slowLeft || 0, tw.slowDuration);
          }
        }
      }
    }

    // 3) 消防局应急纳米抢修脉冲（每 2.5s 修复半径内受损最重的友方建筑）
    for (const fs of this.repairHubs) {
      if (fs.destroyed) continue;
      fs.repairTimer -= SIM_STEP;
      if (fs.repairTimer <= 0) {
        fs.repairTimer = fs.repairCd || 2.5;
        let needy = null;
        let lowRatio = 0.99;
        for (const b of this.targets) {
          if (b.destroyed || b === fs) continue;
          if (Math.hypot(b.cx - fs.cx, b.cy - fs.cy) > fs.armorRadius) continue;
          const r = b.hp / Math.max(1, b.maxHp);
          if (r < lowRatio) {
            lowRatio = r;
            needy = b;
          }
        }
        if (needy) {
          needy.hp = Math.min(needy.maxHp, needy.hp + (fs.repairAmount || 30));
          this.tacticFx.push({ type: 'repair', x: needy.cx, y: needy.cy, ttl: 0.6, color: '#34D399' });
        }
      }
    }

    // 4) 中心医院战地医疗支援（每 1.5s 治疗半径内受损守备队）
    for (const hosp of this.healHubs) {
      if (hosp.destroyed) continue;
      hosp.healTimer -= SIM_STEP;
      if (hosp.healTimer <= 0) {
        hosp.healTimer = hosp.healCd || 1.5;
        let healed = false;
        for (const u of this.units) {
          if (!u.alive || u.side !== 'defender' || u.hp >= u.maxHp) continue;
          if (Math.hypot(u.x - hosp.cx, u.y - hosp.cy) <= hosp.healRadius) {
            u.hp = Math.min(u.maxHp, u.hp + (hosp.healAmount || 16));
            healed = true;
          }
        }
        if (healed) {
          this.tacticFx.push({ type: 'heal', x: hosp.cx, y: hosp.cy, ttl: 0.55, color: '#FB7185' });
        }
      }
    }

    // 弹道视觉更新
    this.projectiles = this.projectiles
      .map((p) => ({ ...p, ttl: p.ttl - SIM_STEP }))
      .filter((p) => p.ttl > 0);

    // 5) 判定胜负结束条件
    const aliveAttackers = this.units.some((u) => u.side === 'attacker' && u.alive);
    const hasReserve = getArmyCount(this.remainingArmy) > 0;
    const allTargetsDown = this.targets.every((t) => t.destroyed);
    const noMoreReplay = !this.isReplay || this._replayCursor >= this.replayCommands.length;
    const noMoreAi = this.mode !== 'defense' || this._aiCursor >= this._aiPlan.length;

    if (allTargetsDown) {
      this.phase = 'finished';
      this.finishedReason = this.mode === 'defense' ? '防线失守' : '全城攻克';
    } else if (this.battleLeft <= 0) {
      this.phase = 'finished';
      this.finishedReason = this.mode === 'defense' ? '成功坚守 90 秒' : '时间耗尽';
    } else if (!aliveAttackers && !hasReserve && noMoreReplay && noMoreAi) {
      this.phase = 'finished';
      this.finishedReason = this.mode === 'defense' ? '全歼来犯 AI 敌军' : '特遣队耗尽';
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
    const allDefDown = this.targets.filter((t) => t.isTower || t.isHall).every((t) => t.destroyed);
    if (hallDown && (pct >= 95 || allDefDown)) return 3;
    if (hallDown || pct >= 70) return 2;
    if (pct >= 40 || this.powerBrownout) return 1;
    return 0;
  }

  getResult() {
    const stars = this.getStars();
    const destructionPct = this.getDestructionPct();
    const hallDown = !!(this.cityHallTarget && this.cityHallTarget.destroyed);
    const vaultPct = computeVaultProtection(this.defender.buildings || []);

    // 守城演习模式（mode === 'defense'）：玩家是守方，压制 AI < 1★ 即大捷！
    if (this.mode === 'defense') {
      const defenseSuccess = stars === 0;
      const tierMult = this.aiDifficulty === 'invasion' ? 2.1 : this.aiDifficulty === 'elite' ? 1.5 : 1.0;
      const rewardCash = defenseSuccess
        ? Math.round((360 + (this.defender.mayorTier || 1) * 160) * tierMult)
        : Math.round((120 + (this.defender.mayorTier || 1) * 40) * tierMult);
      const rewardSupplies = defenseSuccess
        ? Math.round((35 + (this.defender.mayorTier || 1) * 15) * tierMult)
        : 15;
      return {
        mode: 'defense',
        aiDifficulty: this.aiDifficulty,
        attackerCityId: this.attackerCityId,
        attackerName: this.attackerName,
        defenderCityId: this.defender.cityId,
        defenderName: this.defender.cityName,
        stars, // 敌方取得的星数（0★ = 完美守城！）
        victory: defenseSuccess,
        destructionPct,
        hallDown,
        powerBrownout: this.powerBrownout,
        vaultProtectPct: vaultPct,
        lootCash: rewardCash,
        lootSupplies: rewardSupplies,
        attackerEloDelta: 0,
        defenderEloDelta: defenseSuccess ? (this.aiDifficulty === 'invasion' ? 20 : this.aiDifficulty === 'elite' ? 12 : 6) : 0,
        shieldHours: 0,
        gloryMedals: defenseSuccess && (this.aiDifficulty === 'elite' || this.aiDifficulty === 'invasion') ? (this.aiDifficulty === 'invasion' ? 2 : 1) : 0,
        friendly: true,
        revengeOf: null,
        seed: this.seed,
        ticks: this.tick,
        finishedReason: this.finishedReason || (defenseSuccess ? '守城大捷' : 'AI 突袭突破防线'),
        casualties: createEmptyArmy(),
        survived: { ...this.initialGarrison },
        damagedTiles: [],
        commandLog: [],
      };
    }

    const unprotectedCash = Math.max(0, ((this.defender.cash || 0) - SAFE_CASH_FLOOR) * (1 - vaultPct));
    const unprotectedSupplies = Math.max(0, ((this.defender.warSupplies || 0) - SAFE_SUPPLIES_FLOOR) * (1 - vaultPct));

    let lootScale = stars === 3 ? 1.0 : stars === 2 ? 0.72 : stars === 1 ? 0.42 : 0;
    if (this.powerBrownout && lootScale > 0) lootScale = Math.min(1.0, lootScale + 0.12);

    const lootCash = this.friendly ? 0 : Math.round(unprotectedCash * UNPROTECTED_LOOT_PCT * lootScale);
    const lootSupplies = this.friendly ? 0 : Math.round(unprotectedSupplies * UNPROTECTED_LOOT_PCT * lootScale);
    const eloDelta = this.friendly ? { atk: 0, def: 0 } : ELO_DELTA_BY_STARS[stars] || ELO_DELTA_BY_STARS[0];
    const shieldHours = this.friendly ? 0 : SHIELD_HOURS_BY_STARS[stars] || 0;
    const gloryMedals = !this.friendly && stars === 3 ? 1 : 0;

    const casualties = createEmptyArmy();
    const survived = createEmptyArmy();
    for (const id of TACTICAL_UNIT_IDS) survived[id] = this.remainingArmy[id] || 0;
    for (const u of this.units) {
      if (u.side !== 'attacker') continue;
      if (u.alive) survived[u.id] = (survived[u.id] || 0) + 1;
      else casualties[u.id] = (casualties[u.id] || 0) + 1;
    }

    const damagedTiles = this.targets
      .filter((t) => t.destroyed || t.hp < t.maxHp * 0.6)
      .map((t) => ({ x: t.x, y: t.y, id: t.id }));

    return {
      mode: 'attack',
      attackerCityId: this.attackerCityId,
      attackerName: this.attackerName,
      defenderCityId: this.defender.cityId,
      defenderName: this.defender.cityName,
      stars,
      victory: stars >= 1,
      destructionPct,
      hallDown,
      powerBrownout: this.powerBrownout,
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

// 服务端与单元测试共用的无头确定性回放校验器：输入快照 + 编队 + 种子 + 指令日志，产出 100% 一致的裁定结果！
export function verifySiegeReplay({
  defenderSnapshot,
  attackerArmy,
  attackerHappiness = 75,
  attackerTechBonus = null,
  attackerName = '进攻都市',
  attackerCityId = 'MC-ATK',
  hasOrbitalRelay = false,
  hasCooldownRelay = false,
  hasWarSenate = false,
  seed = 20261229,
  commandLog = [],
  friendly = false,
  revengeOf = null,
  maxTicks = 1200,
}) {
  const battle = new SiegeBattle({
    mode: 'attack',
    defenderSnapshot,
    attackerArmy,
    attackerHappiness,
    attackerTechBonus,
    attackerName,
    attackerCityId,
    hasOrbitalRelay: hasOrbitalRelay || hasWarSenate,
    hasCooldownRelay: hasCooldownRelay || hasWarSenate,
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

// 兼容导出别名，避免外部脚本引用断裂
export const ROMAN_UNITS = TACTICAL_UNITS;
export const ROMAN_UNIT_MAP = TACTICAL_UNIT_MAP;
export const ROMAN_UNIT_IDS = TACTICAL_UNIT_IDS;
export const EMPIRE_LEAGUES = CITY_LEAGUES;
export const EMPIRE_BANNERS = CITY_BANNERS;
export const getEmpireLeague = getCityLeague;
export const getNpcEmpireCities = getAiRivalCities;
