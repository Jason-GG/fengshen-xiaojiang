// 《理想之城 · POCKET MAYOR》纯逻辑城市模拟引擎（12x12 起步可扩建至 20x20 等距网格、水电网、服务覆盖、RCI 成长、预算税收、市长晋升与车辆行人模拟）
import {
  BASE_GRID_SIZE,
  SECTOR_SIZE,
  SECTORS_PER_SIDE,
  MAX_GRID_SIZE,
  GRID_SIZE,
  CORE_SECTOR_IDS,
  LAND_SECTORS,
  LAND_SECTOR_BY_ID,
  DAY_DURATION,
  FACILITIES,
  FACILITY_MAP,
  BUILDING_STYLES,
  CITY_GRADES,
  MAYOR_TIERS,
  MAYOR_QUESTS,
  POLICIES,
  TAX_LEVELS,
  CITY_EVENTS,
  MAPS,
  MAP_BY_ID,
} from './config.js';
import { CITY_KNOWLEDGE, URBAN_DISCOVERIES, KNOWLEDGE_QUIZZES, getScholarRank } from './knowledge.js';

const DIRS = [
  [0, -1, 1], // N
  [1, 0, 2],  // E
  [0, 1, 4],  // S
  [-1, 0, 8], // W
];

const CAR_COLORS = ['#EF4444', '#3B82F6', '#F59E0B', '#F8FAFC', '#10B981', '#EC4899', '#38BDF8'];
const WALKER_COLORS = ['#F43F5E', '#38BDF8', '#FBBF24', '#A78BFA', '#34D399', '#FB923C'];

export function createDefaultSave() {
  return {
    version: 1,
    soundOn: true,
    selectedMap: 'sunny_bay',
    tutorialDone: false,
    bestPop: 0,
    bestTier: 1,
    bestCash: 0,
    totalBuilt: 0,
    activeCity: null,
  };
}

export function normalizeSave(raw) {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  return {
    version: 1,
    soundOn: typeof raw.soundOn === 'boolean' ? raw.soundOn : true,
    selectedMap: MAP_BY_ID[raw.selectedMap] ? raw.selectedMap : 'sunny_bay',
    tutorialDone: typeof raw.tutorialDone === 'boolean' ? raw.tutorialDone : false,
    bestPop: Number.isFinite(raw.bestPop) ? Math.max(0, Math.floor(raw.bestPop)) : 0,
    bestTier: Number.isFinite(raw.bestTier) ? Math.max(1, Math.min(5, Math.floor(raw.bestTier))) : 1,
    bestCash: Number.isFinite(raw.bestCash) ? Math.max(0, Math.floor(raw.bestCash)) : 0,
    totalBuilt: Number.isFinite(raw.totalBuilt) ? Math.max(0, Math.floor(raw.totalBuilt)) : 0,
    activeCity: raw.activeCity && typeof raw.activeCity === 'object' ? raw.activeCity : null,
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class CityEngine {
  constructor(opts = {}) {
    this.rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    this.mapDef = MAP_BY_ID[opts.mapId] || MAPS[0];
    this.mapId = this.mapDef.id;
    this.cityName = opts.cityName || this.mapDef.name;

    this.day = 1;
    this.dayProgress = 0;
    this.timeOfDay = 0.28; // 0..1，0.28 为明媚上午
    this.lightingMode = 'day'; // 'day' | 'dusk' | 'auto'
    this.speed = 1; // 0 暂停 | 1 | 2 | 3

    this.cash = this.mapDef.startCash;
    this.cityBills = 50;
    this.cityGems = 100;
    this.mayorTier = 1;
    this.taxRate = 8;
    this.policies = {};
    this.bonds = []; // [{ remainingDays, dailyPayment }]
    this.activeBuffs = []; // [{ daysLeft, incomeMult, happyBonus }]
    this.claimedQuests = [];
    this.pendingEvent = null;
    this.eventCooldown = 8;
    this.totalBuilt = 0;
    this.totalEarned = 0;
    this.tutorialDone = false;

    // 城市知识百科、现象发现、互动问答与财政危机纾困状态
    this.unlockedKnowledge = ['city_hall', 'road'];
    this.discoveries = [];
    this.solvedQuizzes = [];
    this.festivalCooldown = 0;
    this.deficitDays = 0;
    this.bailoutCount = 0;
    this._suppressDiscoveries = !!opts.suppressDiscoveries;

    this.gridSize = MAX_GRID_SIZE;
    this.baseGridSize = BASE_GRID_SIZE;
    this.unlockedSectors = new Set(CORE_SECTOR_IDS);
    this.grid = [];
    this.fields = this._createEmptyFields();
    this.events = [];
    this.cars = [];
    this.highwayCars = [];
    this.walkers = [];
    this._roadIndices = [];
    this._parkIndices = [];

    this.stats = {
      population: 0,
      jobs: 0,
      happiness: 75,
      powerSupply: 0,
      powerDemand: 0,
      waterSupply: 0,
      waterDemand: 0,
      revenue: 0,
      upkeep: 0,
      netIncome: 0,
      revenueBreakdown: { res: 0, com: 0, ind: 0, tourism: 0, grant: 0 },
      upkeepBreakdown: { facilities: 0, policies: 0, bonds: 0 },
      demand: { R: 70, C: 45, I: 55 },
      counts: {},
      roadCount: 0,
      powerFacilities: 0,
      waterFacilities: 0,
      lv2PlusZones: 0,
      cityHallPos: [...this.mapDef.cityHallPos],
      unpoweredCount: 0,
      unwateredCount: 0,
      noRoadCount: 0,
      buildingScore: 0,
      trafficScore: 88,
      cleanEnergyRatio: 1,
      cleanGridActive: false,
      ecoScore: 80,
      avgPollution: 0,
      serviceCoveragePct: 0,
      eduCoveragePct: 0,
      cityDimensions: { livability: 72, economy: 58, ecology: 80, traffic: 88, innovation: 36 },
      cityScoreAvg: 67,
      cityGrade: 'B',
      cityGradeTitle: '稳健成长新城',
      cityGradeColor: '#38BDF8',
      synergyCounts: { min15: 0, tod: 0, greenbelt: 0, waterfront: 0, innovation: 0 },
      deficitWarning: false,
      bailoutNeeded: false,
      unlockedSectors: CORE_SECTOR_IDS.length,
      expandedSectors: 0,
      totalSectors: SECTORS_PER_SIDE * SECTORS_PER_SIDE,
      unlockedTiles: BASE_GRID_SIZE * BASE_GRID_SIZE,
      buildableTiles: 0,
      usedBuildableTiles: 0,
      maxUnlockedX: BASE_GRID_SIZE - 1,
      maxUnlockedY: BASE_GRID_SIZE - 1,
    };

    if (opts.savedCity) {
      this._loadFromSaved(opts.savedCity);
    } else {
      this._initFreshMap();
    }
    this.recompute();
    this._syncAmbientEntities();
  }

  _createEmptyFields() {
    const n = GRID_SIZE * GRID_SIZE;
    return {
      fire: new Float32Array(n),
      police: new Float32Array(n),
      health: new Float32Array(n),
      edu: new Float32Array(n),
      park: new Float32Array(n),
      transit: new Float32Array(n),
      powerBoost: new Float32Array(n),
      pollution: new Float32Array(n),
      rawPollution: new Float32Array(n),
      scrub: new Float32Array(n),
      landValue: new Float32Array(n),
      happiness: new Float32Array(n),
      cleanTech: new Uint8Array(n),
    };
  }

  _initFreshMap() {
    this.unlockedSectors = new Set(CORE_SECTOR_IDS);
    this.grid = [];
    for (let y = 0; y < MAX_GRID_SIZE; y++) {
      for (let x = 0; x < MAX_GRID_SIZE; x++) {
        const idx = y * MAX_GRID_SIZE + x;
        const sectorX = Math.floor(x / SECTOR_SIZE);
        const sectorY = Math.floor(y / SECTOR_SIZE);
        const sectorId = `${sectorX},${sectorY}`;
        const terrain = this.mapDef.terrainAt(x, y);
        this.grid.push({
          x,
          y,
          idx,
          sectorX,
          sectorY,
          sectorId,
          terrain,
          unlocked: this.unlockedSectors.has(sectorId),
          building: null,
        });
      }
    }
    // 预置市政厅与初始迎宾大道，让开局 1 秒就有城市生气
    const [hx, hy] = this.mapDef.cityHallPos;
    this.tileAt(hx, hy).building = this._makeBuilding('city_hall', 1);
    for (const [rx, ry] of this.mapDef.starterRoads) {
      const t = this.tileAt(rx, ry);
      if (t && t.unlocked && t.terrain !== 'water' && !t.building) {
        t.building = this._makeBuilding('road', 1);
      }
    }
  }

  _makeBuilding(id, level = 1) {
    return {
      id,
      level,
      pop: 0,
      jobs: 0,
      growth: 0,
      powered: true,
      watered: true,
      hasRoad: true,
      roadConnected: true,
      happiness: 75,
      landValue: 60,
      pollution: 0,
      cleanTech: false,
      ecoFilter: false,
      roadMask: 0,
      synergies: [],
      coveredBuildings: 0,
      coveredPop: 0,
    };
  }

  _loadFromSaved(s) {
    this.mapDef = MAP_BY_ID[s.mapId] || MAPS[0];
    this.mapId = this.mapDef.id;
    this.cityName = s.cityName || this.mapDef.name;
    this.day = Math.max(1, Math.floor(s.day || 1));
    this.dayProgress = clamp(Number(s.dayProgress) || 0, 0, 0.99);
    this.timeOfDay = clamp(Number(s.timeOfDay) || 0.28, 0, 1);
    this.lightingMode = ['day', 'dusk', 'auto'].includes(s.lightingMode) ? s.lightingMode : 'day';
    this.cash = Number.isFinite(s.cash) ? Math.round(s.cash) : this.mapDef.startCash;
    this.cityBills = Number.isFinite(s.cityBills) ? Math.round(s.cityBills) : 50;
    this.cityGems = Number.isFinite(s.cityGems) ? Math.round(s.cityGems) : 100;
    this.mayorTier = clamp(Math.floor(s.mayorTier || 1), 1, 5);
    this.taxRate = TAX_LEVELS.some((t) => t.rate === s.taxRate) ? s.taxRate : 8;
    this.policies = s.policies && typeof s.policies === 'object' ? { ...s.policies } : {};
    this.bonds = Array.isArray(s.bonds)
      ? s.bonds.slice(0, 2).map((b) => ({
          remainingDays: Math.max(1, Math.floor(b.remainingDays || 1)),
          dailyPayment: Math.max(1, Math.floor(b.dailyPayment || 90)),
        }))
      : [];
    this.activeBuffs = Array.isArray(s.activeBuffs)
      ? s.activeBuffs.map((b) => ({
          daysLeft: Math.max(1, Math.floor(b.daysLeft || 1)),
          incomeMult: Number(b.incomeMult) || 1,
          happyBonus: Number(b.happyBonus) || 0,
        }))
      : [];
    this.claimedQuests = Array.isArray(s.claimedQuests) ? [...s.claimedQuests] : [];
    this.pendingEvent = s.pendingEvent && CITY_EVENTS.some((e) => e.id === s.pendingEvent.id)
      ? CITY_EVENTS.find((e) => e.id === s.pendingEvent.id)
      : null;
    this.eventCooldown = Number.isFinite(s.eventCooldown) ? Math.max(1, Math.floor(s.eventCooldown)) : 8;
    this.totalBuilt = Math.max(0, Math.floor(s.totalBuilt || 0));
    this.totalEarned = Math.max(0, Math.floor(s.totalEarned || 0));
    this.tutorialDone = !!s.tutorialDone;
    this.unlockedKnowledge = Array.isArray(s.unlockedKnowledge)
      ? Array.from(new Set(['city_hall', 'road', ...s.unlockedKnowledge.filter((k) => !!CITY_KNOWLEDGE[k])]))
      : ['city_hall', 'road'];
    this.discoveries = Array.isArray(s.discoveries)
      ? Array.from(new Set(s.discoveries.filter((id) => URBAN_DISCOVERIES.some((d) => d.id === id))))
      : [];
    this.solvedQuizzes = Array.isArray(s.solvedQuizzes)
      ? Array.from(new Set(s.solvedQuizzes.filter((id) => KNOWLEDGE_QUIZZES.some((q) => q.id === id))))
      : [];
    this.festivalCooldown = Math.max(0, Math.floor(s.festivalCooldown || 0));
    this.deficitDays = Math.max(0, Math.floor(s.deficitDays || 0));
    this.bailoutCount = Math.max(0, Math.floor(s.bailoutCount || 0));

    this.unlockedSectors = new Set(CORE_SECTOR_IDS);
    if (Array.isArray(s.unlockedSectors)) {
      for (const sid of s.unlockedSectors) {
        if (LAND_SECTOR_BY_ID[sid] || CORE_SECTOR_IDS.includes(sid)) {
          this.unlockedSectors.add(sid);
        }
      }
    }

    this.grid = [];
    for (let y = 0; y < MAX_GRID_SIZE; y++) {
      for (let x = 0; x < MAX_GRID_SIZE; x++) {
        const idx = y * MAX_GRID_SIZE + x;
        const sectorX = Math.floor(x / SECTOR_SIZE);
        const sectorY = Math.floor(y / SECTOR_SIZE);
        const sectorId = `${sectorX},${sectorY}`;
        const terrain = this.mapDef.terrainAt(x, y);
        this.grid.push({
          x,
          y,
          idx,
          sectorX,
          sectorY,
          sectorId,
          terrain,
          unlocked: this.unlockedSectors.has(sectorId),
          building: null,
        });
      }
    }
    let hasHall = false;
    if (Array.isArray(s.buildings)) {
      for (const item of s.buildings) {
        if (!item || !FACILITY_MAP[item.id]) continue;
        const t = this.tileAt(item.x, item.y);
        if (!t || !t.unlocked || t.terrain === 'water') continue;
        const b = this._makeBuilding(item.id, clamp(Math.floor(item.level || 1), 1, 3));
        b.pop = Math.max(0, Number(item.pop) || 0);
        b.jobs = Math.max(0, Number(item.jobs) || 0);
        b.growth = clamp(Number(item.growth) || 0, 0, 100);
        b.ecoFilter = !!item.ecoFilter;
        t.building = b;
        if (!this.unlockedKnowledge.includes(item.id) && CITY_KNOWLEDGE[item.id]) {
          this.unlockedKnowledge.push(item.id);
        }
        if (item.id === 'city_hall') hasHall = true;
      }
    }
    if (!hasHall) {
      const [hx, hy] = this.mapDef.cityHallPos;
      this.tileAt(hx, hy).building = this._makeBuilding('city_hall', 1);
    }
  }

  exportState() {
    const buildings = [];
    for (const t of this.grid) {
      if (!t.building) continue;
      buildings.push({
        x: t.x,
        y: t.y,
        id: t.building.id,
        level: t.building.level,
        pop: Math.round(t.building.pop),
        jobs: Math.round(t.building.jobs),
        growth: Math.round(t.building.growth),
        ecoFilter: !!t.building.ecoFilter,
      });
    }
    return {
      mapId: this.mapId,
      cityName: this.cityName,
      day: this.day,
      dayProgress: Number(this.dayProgress.toFixed(3)),
      timeOfDay: Number(this.timeOfDay.toFixed(3)),
      lightingMode: this.lightingMode,
      cash: Math.round(this.cash),
      cityBills: Math.round(this.cityBills || 50),
      cityGems: Math.round(this.cityGems || 100),
      mayorTier: this.mayorTier,
      taxRate: this.taxRate,
      policies: { ...this.policies },
      bonds: this.bonds.map((b) => ({ ...b })),
      activeBuffs: this.activeBuffs.map((b) => ({ ...b })),
      claimedQuests: [...this.claimedQuests],
      pendingEvent: this.pendingEvent ? { id: this.pendingEvent.id } : null,
      eventCooldown: this.eventCooldown,
      totalBuilt: this.totalBuilt,
      totalEarned: Math.round(this.totalEarned),
      tutorialDone: !!this.tutorialDone,
      unlockedKnowledge: [...this.unlockedKnowledge],
      discoveries: [...this.discoveries],
      solvedQuizzes: [...this.solvedQuizzes],
      festivalCooldown: this.festivalCooldown,
      deficitDays: this.deficitDays,
      bailoutCount: this.bailoutCount,
      unlockedSectors: Array.from(this.unlockedSectors).sort(),
      buildings,
    };
  }

  // ============ 城市领土扩建系统（12×12 起步 -> 20×20，16 块 4×4 可解锁新区） ============

  getSectorDef(sx, sy) {
    if (sx < 0 || sy < 0 || sx >= SECTORS_PER_SIDE || sy >= SECTORS_PER_SIDE) return null;
    const id = `${sx},${sy}`;
    if (LAND_SECTOR_BY_ID[id]) return LAND_SECTOR_BY_ID[id];
    return {
      id,
      sx,
      sy,
      ring: 0,
      cost: 0,
      reqTier: 1,
      badge: '🏛',
      name: '核心老城区',
      desc: '城市初始核心规划区',
      x0: sx * SECTOR_SIZE,
      y0: sy * SECTOR_SIZE,
      x1: (sx + 1) * SECTOR_SIZE - 1,
      y1: (sy + 1) * SECTOR_SIZE - 1,
    };
  }

  isSectorUnlocked(sx, sy) {
    if (sx < 0 || sy < 0 || sx >= SECTORS_PER_SIDE || sy >= SECTORS_PER_SIDE) return false;
    return this.unlockedSectors.has(`${sx},${sy}`);
  }

  isSectorAdjacentToUnlocked(sx, sy) {
    if (sx < 0 || sy < 0 || sx >= SECTORS_PER_SIDE || sy >= SECTORS_PER_SIDE) return false;
    return (
      this.isSectorUnlocked(sx - 1, sy) ||
      this.isSectorUnlocked(sx + 1, sy) ||
      this.isSectorUnlocked(sx, sy - 1) ||
      this.isSectorUnlocked(sx, sy + 1)
    );
  }

  getSectorStats(sx, sy) {
    const def = this.getSectorDef(sx, sy);
    if (!def) return null;
    let grass = 0;
    let sand = 0;
    let hill = 0;
    let water = 0;
    let waterfront = 0;
    for (let y = def.y0; y <= def.y1; y++) {
      for (let x = def.x0; x <= def.x1; x++) {
        const t = this.tileAt(x, y);
        if (!t) continue;
        if (t.terrain === 'water') water += 1;
        else {
          if (t.terrain === 'sand') sand += 1;
          else if (t.terrain === 'hill') hill += 1;
          else grass += 1;
          if (this.isAdjacentToWater(x, y)) waterfront += 1;
        }
      }
    }
    const buildable = grass + sand + hill;
    return { total: SECTOR_SIZE * SECTOR_SIZE, grass, sand, hill, water, buildable, waterfront };
  }

  getUnlockedBounds() {
    let maxX = BASE_GRID_SIZE - 1;
    let maxY = BASE_GRID_SIZE - 1;
    for (const sid of this.unlockedSectors) {
      const [sxStr, syStr] = sid.split(',');
      const sx = Number(sxStr);
      const sy = Number(syStr);
      if (Number.isFinite(sx)) maxX = Math.max(maxX, (sx + 1) * SECTOR_SIZE - 1);
      if (Number.isFinite(sy)) maxY = Math.max(maxY, (sy + 1) * SECTOR_SIZE - 1);
    }
    return { minX: 0, minY: 0, maxX, maxY };
  }

  canExpandSector(sx, sy) {
    const def = this.getSectorDef(sx, sy);
    if (!def) return { ok: false, reason: '无效领土地块' };
    const terrainSummary = this.getSectorStats(sx, sy);
    if (this.isSectorUnlocked(sx, sy)) {
      return { ok: false, alreadyUnlocked: true, adjacent: true, cost: 0, reqTier: def.reqTier, def, terrainSummary, reason: '该领土已解锁' };
    }
    const adjacent = this.isSectorAdjacentToUnlocked(sx, sy);
    if (!adjacent) {
      return { ok: false, alreadyUnlocked: false, adjacent: false, cost: def.cost, reqTier: def.reqTier, def, terrainSummary, reason: '需先解锁与之相邻的领土' };
    }
    if (this.mayorTier < def.reqTier) {
      return {
        ok: false,
        alreadyUnlocked: false,
        adjacent: true,
        cost: def.cost,
        reqTier: def.reqTier,
        def,
        terrainSummary,
        reason: `需晋升至 Lv.${def.reqTier} 市长`,
      };
    }
    if (this.cash < def.cost) {
      return {
        ok: false,
        alreadyUnlocked: false,
        adjacent: true,
        cost: def.cost,
        reqTier: def.reqTier,
        def,
        terrainSummary,
        reason: `资金不足（需要 $${def.cost.toLocaleString()}）`,
      };
    }
    return { ok: true, alreadyUnlocked: false, adjacent: true, cost: def.cost, reqTier: def.reqTier, def, terrainSummary, reason: '' };
  }

  expandSector(sx, sy) {
    const check = this.canExpandSector(sx, sy);
    if (!check.ok) return { ok: false, reason: check.reason };
    const def = check.def;
    this.cash -= def.cost;
    this.unlockedSectors.add(def.id);

    const tiles = [];
    for (let y = def.y0; y <= def.y1; y++) {
      for (let x = def.x0; x <= def.x1; x++) {
        const t = this.tileAt(x, y);
        if (t) {
          t.unlocked = true;
          tiles.push({ x, y });
        }
      }
    }

    this.recompute();
    this._syncAmbientEntities();
    this.events.push({
      type: 'expandLand',
      sx,
      sy,
      sectorId: def.id,
      name: def.name,
      cost: def.cost,
      centerX: def.x0 + (SECTOR_SIZE - 1) * 0.5,
      centerY: def.y0 + (SECTOR_SIZE - 1) * 0.5,
      tiles,
      unlockedSectors: this.unlockedSectors.size,
      totalSectors: SECTORS_PER_SIDE * SECTORS_PER_SIDE,
    });
    this._checkUrbanDiscoveries();
    this._checkTierUps();
    return {
      ok: true,
      sector: def,
      cost: def.cost,
      unlockedSectors: this.unlockedSectors.size,
      expandedSectors: this.unlockedSectors.size - CORE_SECTOR_IDS.length,
    };
  }

  getExpandableSectors({ adjacentOnly = false } = {}) {
    const list = [];
    for (const sec of LAND_SECTORS) {
      if (this.unlockedSectors.has(sec.id)) continue;
      const check = this.canExpandSector(sec.sx, sec.sy);
      if (adjacentOnly && !check.adjacent) continue;
      list.push(check);
    }
    list.sort((a, b) => {
      if (a.ok !== b.ok) return a.ok ? -1 : 1;
      if (a.adjacent !== b.adjacent) return a.adjacent ? -1 : 1;
      if (a.def.reqTier !== b.def.reqTier) return a.def.reqTier - b.def.reqTier;
      return a.cost - b.cost;
    });
    return list;
  }

  tileAt(x, y) {
    if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) return null;
    return this.grid[y * GRID_SIZE + x];
  }

  isAdjacentToWater(x, y) {
    for (const [dx, dy] of DIRS) {
      const n = this.tileAt(x + dx, y + dy);
      if (n && n.terrain === 'water') return true;
    }
    return false;
  }

  isAdjacentToRoad(x, y) {
    for (const [dx, dy] of DIRS) {
      const n = this.tileAt(x + dx, y + dy);
      if (n && n.building && (FACILITY_MAP[n.building.id].isRoad || n.building.id === 'city_hall')) {
        return true;
      }
    }
    return false;
  }

  drainEvents() {
    if (!this.events.length) return [];
    const copy = this.events;
    this.events = [];
    return copy;
  }

  // ============ 建造、升级与拆除 ============

  // 返回晋升至指定市长等级尚缺的具体条件提示（让玩家随时清楚如何解锁高阶建筑）
  getTierUnlockHint(reqTier) {
    const target = MAYOR_TIERS[Math.max(0, Math.min(MAYOR_TIERS.length - 1, reqTier - 1))];
    if (!target || this.mayorTier >= reqTier) return '';
    const gaps = [];
    if (this.stats.population < target.popReq) {
      gaps.push(`人口 ${Math.round(this.stats.population)}/${target.popReq}`);
    }
    if (this.stats.happiness < target.happyReq) {
      gaps.push(`幸福 ${Math.round(this.stats.happiness)}%/${target.happyReq}%`);
    }
    if (target.facilityReq) {
      const missing = target.facilityReq.filter((id) => (this.stats.counts[id] || 0) < 1);
      if (missing.length) {
        gaps.push(`需建${missing.map((id) => FACILITY_MAP[id]?.short || id).join('+')}`);
      }
    }
    return gaps.length ? `需升至 Lv.${reqTier}（${gaps.join(' · ')}）` : `需晋升至 Lv.${reqTier} 市长解锁`;
  }

  canBuild(x, y, facilityId) {
    const def = FACILITY_MAP[facilityId];
    if (!def) return { ok: false, reason: '未知设施' };
    const tile = this.tileAt(x, y);
    if (!tile) return { ok: false, reason: '超出城市范围' };
    if (!tile.unlocked) return { ok: false, reason: '该地块尚未扩建解锁，请先扩建领土' };
    if (tile.terrain === 'water') return { ok: false, reason: '水域不可直接建造' };
    if (def.tier > this.mayorTier) {
      return { ok: false, reason: this.getTierUnlockHint(def.tier) };
    }
    if (def.unique) {
      const exists = this.grid.some((t) => t.building && t.building.id === facilityId);
      if (exists) return { ok: false, reason: `${def.name} 全城仅可建 1 座` };
    }

    let cost = def.cost;
    if (tile.building) {
      // 允许柏油大道无缝升级为林荫大道
      if (tile.building.id === 'road' && facilityId === 'avenue') {
        cost = Math.max(10, def.cost - FACILITY_MAP.road.cost);
      } else if (tile.building.id === facilityId) {
        return { ok: false, reason: '该地块已是相同设施' };
      } else {
        return { ok: false, reason: '地块已有建筑，请先拆除' };
      }
    }

    if (this.cash < cost) {
      return { ok: false, reason: `资金不足（需要 $${cost}）`, cost };
    }

    const waterfrontBonus = !!(def.waterfrontBonusGen && this.isAdjacentToWater(x, y));
    return { ok: true, cost, waterfrontBonus };
  }

  build(x, y, facilityId) {
    const check = this.canBuild(x, y, facilityId);
    if (!check.ok) return { ok: false, reason: check.reason };

    const def = FACILITY_MAP[facilityId];
    const tile = this.tileAt(x, y);
    this.cash -= check.cost;
    this.totalBuilt += 1;

    const popBefore = this.stats.population;
    tile.building = this._makeBuilding(facilityId, 1);
    if (def.zone === 'R') tile.building.pop = def.popCap ? def.popCap[0] : 30;
    if (def.zone === 'C' || def.zone === 'I') tile.building.jobs = 12;

    const firstKnowledgeUnlock = this.unlockKnowledge(facilityId);
    this.recompute();
    this._syncAmbientEntities();
    const popDelta = Math.max(0, this.stats.population - popBefore);
    const style = BUILDING_STYLES[facilityId];
    this.events.push({
      type: 'build',
      x,
      y,
      idx: tile.idx,
      facilityId,
      cost: check.cost,
      color: def.color,
      isRoad: !!def.isRoad,
      popDelta,
      powerGen: def.powerGen || 0,
      waterGen: (def.waterGen || 0) + (check.waterfrontBonus ? def.waterfrontBonusGen || 0 : 0),
      networkPulse: def.powerGen ? 'power' : def.waterGen ? 'water' : null,
      soundKind: style ? style.sound : null,
      firstKnowledgeUnlock,
    });
    if (tile.building.synergies && tile.building.synergies.length) {
      const synLabels = {
        '15min': '✨ 15分钟生活圈！',
        tod: '🚌 TOD 公交赋能！',
        greenbelt: '🌳 绿肺隔离生效！',
        waterfront: '🌊 滨水景观溢价！',
        innovation: '🔬 科创零碳转型！',
      };
      const topSyn = tile.building.synergies[0];
      if (synLabels[topSyn]) {
        this.events.push({ type: 'synergy', x, y, label: synLabels[topSyn], color: def.accent || '#34D399' });
      }
    }
    this._checkUrbanDiscoveries();
    this._checkTierUps();
    return { ok: true, tile, cost: check.cost, waterfrontBonus: check.waterfrontBonus, firstKnowledgeUnlock };
  }

  grantBonus(amount, title = '市政专项奖励', bills = 0) {
    const val = Math.max(0, Math.round(amount || 0));
    const bVal = Math.max(0, Math.round(bills || 0));
    if (!val && !bVal) return { ok: false };
    this.cash += val;
    this.totalEarned += val;
    this.cityBills = (this.cityBills || 50) + bVal;
    const [hx, hy] = this.stats.cityHallPos;
    this.events.push({ type: 'questClaim', title, reward: val, bills: bVal, hallX: hx, hallY: hy });
    return { ok: true, reward: val, bills: bVal };
  }

  // 批量确认拖拽道路走廊（复刻参考视频：拉出红旗虚线走廊 -> 点击绿色 ✓ 一次性筑路）
  buildRoadLine(cells, facilityId = 'road') {
    if (!Array.isArray(cells) || !cells.length) return { ok: false, built: 0, cost: 0 };
    let built = 0;
    let totalCost = 0;
    for (const c of cells) {
      const res = this.build(c.x, c.y, facilityId);
      if (res.ok) {
        built += 1;
        totalCost += res.cost || 0;
      }
    }
    return { ok: built > 0, built, cost: totalCost };
  }

  bulldoze(x, y) {
    const tile = this.tileAt(x, y);
    if (!tile || !tile.building) return { ok: false, reason: '该地块没有建筑' };
    const def = FACILITY_MAP[tile.building.id];
    if (def.indestructible) return { ok: false, reason: `${def.name} 不可拆除` };

    const refund = Math.round(def.cost * 0.5);
    tile.building = null;
    this.cash += refund;
    this.recompute();
    this._syncAmbientEntities();
    this.events.push({ type: 'bulldoze', x, y, idx: tile.idx, refund, facilityId: def.id });
    return { ok: true, refund };
  }

  getUpgradeInfo(x, y) {
    const tile = this.tileAt(x, y);
    if (!tile || !tile.building) return { canUpgrade: false, reason: '无建筑' };
    const b = tile.building;
    const def = FACILITY_MAP[b.id];

    // 柏油大道支持一键升级为林荫大道（Lv.2 解锁，仅补差价 $40）
    if (b.id === 'road') {
      const cost = Math.max(10, FACILITY_MAP.avenue.cost - FACILITY_MAP.road.cost);
      if (this.mayorTier < FACILITY_MAP.avenue.tier) {
        return { canUpgrade: false, reason: `需市长 Lv.${FACILITY_MAP.avenue.tier} 升级林荫道`, cost, upgradeToAvenue: true };
      }
      return { canUpgrade: this.cash >= cost, cost, reason: this.cash >= cost ? '' : '资金不足', upgradeToAvenue: true };
    }

    if (b.level >= 3) return { canUpgrade: false, reason: '已达最高 Lv.3' };

    if (b.id === 'city_hall') {
      const cost = b.level === 1 ? 800 : 1800;
      const reqTier = b.level === 1 ? 2 : 3;
      if (this.mayorTier < reqTier) return { canUpgrade: false, reason: `需市长 Lv.${reqTier}`, cost };
      return { canUpgrade: this.cash >= cost, cost, reason: this.cash >= cost ? '' : '资金不足' };
    }
    if (def.zone) {
      if (!b.hasRoad || !b.powered || !b.watered) {
        return { canUpgrade: false, reason: '需先接通道路、电力与供水' };
      }
      const cost = b.level === 1 ? 160 : 380;
      return { canUpgrade: this.cash >= cost, cost, reason: this.cash >= cost ? '' : '资金不足' };
    }
    return { canUpgrade: false, reason: '该设施无需升级' };
  }

  upgradeBuilding(x, y) {
    const info = this.getUpgradeInfo(x, y);
    if (!info.canUpgrade) return { ok: false, reason: info.reason };
    const tile = this.tileAt(x, y);
    const b = tile.building;
    if (info.upgradeToAvenue && b.id === 'road') {
      return this.build(x, y, 'avenue');
    }
    this.cash -= info.cost;
    b.level += 1;
    b.growth = 0;
    const def = FACILITY_MAP[b.id];
    if (def.zone === 'R') b.pop = Math.max(b.pop, Math.round(def.popCap[b.level - 1] * 0.65));
    if (def.zone === 'C' || def.zone === 'I') {
      b.jobs = Math.max(b.jobs, Math.round(def.jobsCap[b.level - 1] * 0.65));
    }
    this.recompute();
    this.events.push({ type: 'upgrade', x, y, idx: tile.idx, level: b.level, cost: info.cost });
    this._checkUrbanDiscoveries();
    this._checkTierUps();
    return { ok: true, level: b.level, cost: info.cost };
  }

  // ============ 建筑专属特色交互：产业环保滤网、文娱盛会、应急纾困与城市知识问答 ============

  installEcoFilter(x, y) {
    const tile = this.tileAt(x, y);
    if (!tile || !tile.building || tile.building.id !== 'industrial') {
      return { ok: false, reason: '仅产业园支持安装环保滤网' };
    }
    const b = tile.building;
    if (b.ecoFilter) return { ok: false, reason: '已配备高效环保滤网' };
    const cost = 120;
    if (this.cash < cost) return { ok: false, reason: `资金不足（需要 $${cost}）` };
    this.cash -= cost;
    b.ecoFilter = true;
    this.recompute();
    this.events.push({ type: 'ecoFilter', x, y, idx: tile.idx, cost });
    this._checkUrbanDiscoveries();
    return { ok: true, cost };
  }

  hostFestival(x, y) {
    const tile = this.tileAt(x, y);
    const festIds = ['stadium', 'plaza', 'water_park', 'sports_arena'];
    if (!tile || !tile.building || !festIds.includes(tile.building.id)) {
      return { ok: false, reason: '仅市民广场、水上乐园、竞技场与体育中心支持举办城市盛会' };
    }
    if (this.festivalCooldown > 0) {
      return { ok: false, reason: `盛会筹备冷却中（还剩 ${this.festivalCooldown} 日）` };
    }
    const cost = 180;
    if (this.cash < cost) return { ok: false, reason: `资金不足（需要 $${cost}）` };
    this.cash -= cost;
    this.festivalCooldown = 5;
    this.activeBuffs.push({ daysLeft: 3, incomeMult: 1.25, happyBonus: 8 });
    this.recompute();
    const def = FACILITY_MAP[tile.building.id];
    this.events.push({ type: 'festival', x, y, idx: tile.idx, cost, name: def.name });
    return { ok: true, cost };
  }

  applyBailout() {
    if (this.cash > 0) return { ok: false, reason: '当前财政盈余，无需市议会纾困' };
    const grant = 1200;
    this.cash += grant;
    this.deficitDays = 0;
    this.bailoutCount += 1;
    // 纾困时自动暂停高维护法令帮助财政回正
    for (const p of POLICIES) {
      if (p.upkeep >= 40) this.policies[p.id] = false;
    }
    this.recompute();
    this.events.push({
      type: 'toast',
      text: `市议会紧急纾困 +$${grant.toLocaleString()}`,
      color: '#34D399',
      sub: '已自动削减高耗法令支出，请优先稳定日净收入！',
    });
    return { ok: true, grant };
  }

  unlockKnowledge(facilityId) {
    if (!CITY_KNOWLEDGE[facilityId]) return false;
    if (this.unlockedKnowledge.includes(facilityId)) return false;
    this.unlockedKnowledge.push(facilityId);
    return true;
  }

  getScholarInfo() {
    const count = this.unlockedKnowledge.length;
    const rank = getScholarRank(count);
    return {
      unlocked: count,
      total: Object.keys(CITY_KNOWLEDGE).length,
      discoveries: this.discoveries.length,
      totalDiscoveries: URBAN_DISCOVERIES.length,
      solvedQuizzes: this.solvedQuizzes.length,
      totalQuizzes: KNOWLEDGE_QUIZZES.length,
      rank,
    };
  }

  answerQuiz(quizId, optionIndex) {
    const quiz = KNOWLEDGE_QUIZZES.find((q) => q.id === quizId);
    if (!quiz) return { ok: false, correct: false, reason: '题目不存在' };
    const correct = optionIndex === quiz.answer;
    if (!correct) {
      return { ok: true, correct: false, explain: quiz.explain, reward: 0 };
    }
    const alreadySolved = this.solvedQuizzes.includes(quizId);
    let reward = 0;
    if (!alreadySolved) {
      this.solvedQuizzes.push(quizId);
      reward = 200;
      this.grantBonus(reward, '城规知识奖学金', 1);
      this.recompute();
    }
    return { ok: true, correct: true, explain: quiz.explain, reward, alreadySolved };
  }

  // 实时放置蓝图协同预览（放置前告诉玩家与周围地块的联动加分或邻避警告）
  previewPlacementSynergies(x, y, facilityId) {
    const def = FACILITY_MAP[facilityId];
    const tags = [];
    if (!def) return { tags };

    if (def.waterfrontBonusGen && this.isAdjacentToWater(x, y)) {
      tags.push({ text: `🌊 滨水海绵取水 +${def.waterfrontBonusGen} kL`, color: '#38BDF8', kind: 'good', tx: x, ty: y });
    } else if (
      ['residential', 'villa', 'park', 'plaza', 'water_park', 'aquarium', 'grand_hotel'].includes(facilityId) &&
      this.isAdjacentToWater(x, y)
    ) {
      tags.push({ text: '🌊 滨水景观 +12地价', color: '#38BDF8', kind: 'good', tx: x, ty: y });
    }

    const idx = y * GRID_SIZE + x;
    if ((facilityId === 'residential' || facilityId === 'villa') && idx >= 0 && idx < this.grid.length) {
      const svcs =
        (this.fields.fire[idx] > 0.18 ? 1 : 0) +
        (this.fields.police[idx] > 0.18 ? 1 : 0) +
        (this.fields.health[idx] > 0.18 ? 1 : 0) +
        (this.fields.edu[idx] > 0.18 ? 1 : 0) +
        (this.fields.park[idx] > 0.18 ? 1 : 0) +
        (this.fields.transit[idx] > 0.18 ? 1 : 0);
      if (svcs >= 3) {
        tags.push({ text: '✨ 15分钟生活圈 +15%地价', color: '#34D399', kind: 'good', tx: x, ty: y });
      }
      if (this.fields.pollution[idx] > 5) {
        tags.push({ text: '⚠ 周边有污染，建议远离工业', color: '#F59E0B', kind: 'warn', tx: x, ty: y });
      }
    }

    if ((facilityId === 'commercial' || facilityId === 'residential' || facilityId === 'villa') && idx >= 0 && idx < this.grid.length) {
      if (this.fields.transit[idx] > 0.18) {
        tags.push({ text: '🚌 TOD 公交赋能 +22%商圈', color: '#38BDF8', kind: 'good', tx: x, ty: y });
      }
    }

    if (def.pollution && def.radius) {
      let hitRes = 0;
      let hitTarget = null;
      for (const t of this.grid) {
        if (!t.building || (t.building.id !== 'residential' && t.building.id !== 'villa')) continue;
        if (Math.hypot(t.x - x, t.y - y) <= def.radius) {
          hitRes += 1;
          if (!hitTarget) hitTarget = t;
        }
      }
      if (hitRes > 0) {
        tags.push({
          text: `⚠ 邻避警告：烟尘波及 ${hitRes} 处住宅`,
          color: '#F59E0B',
          kind: 'warn',
          tx: hitTarget.x,
          ty: hitTarget.y,
        });
      }
    }

    if (def.scrub && def.radius) {
      let scrubbed = null;
      for (const t of this.grid) {
        if (!t.building) continue;
        const td = FACILITY_MAP[t.building.id];
        if (td.pollution && Math.hypot(t.x - x, t.y - y) <= def.radius + 1.2) {
          scrubbed = t;
          break;
        }
      }
      if (scrubbed) {
        tags.push({ text: '🌳 绿肺隔离：强力净化烟尘', color: '#4ADE80', kind: 'good', tx: scrubbed.x, ty: scrubbed.y });
      }
    }

    if (def.isUniversity) {
      let indCount = 0;
      let firstInd = null;
      for (const t of this.grid) {
        if (t.building && t.building.id === 'industrial') {
          indCount += 1;
          if (!firstInd) firstInd = t;
        }
      }
      if (indCount > 0) {
        tags.push({
          text: `🔬 科创升级 ${indCount} 座产业园！`,
          color: '#A78BFA',
          kind: 'good',
          tx: firstInd.x,
          ty: firstInd.y,
        });
      }
    } else if (def.serviceType && def.radius) {
      let cov = 0;
      let firstCov = null;
      for (const t of this.grid) {
        if (!t.building) continue;
        const td = FACILITY_MAP[t.building.id];
        if (td.zone && Math.hypot(t.x - x, t.y - y) <= def.radius) {
          cov += 1;
          if (!firstCov) firstCov = t;
        }
      }
      if (cov > 0) {
        tags.push({
          text: `${BUILDING_STYLES[facilityId]?.badge || '🏛'} 覆盖 ${cov} 处分区建筑`,
          color: def.color,
          kind: 'good',
          tx: firstCov.x,
          ty: firstCov.y,
        });
      }
    }

    if (facilityId === 'wind_turbine' || facilityId === 'solar_plant' || facilityId === 'fusion_dome' || facilityId === 'substation') {
      tags.push({
        text: facilityId === 'substation' ? '🔌 零碳供电 · 商工增税 +10%' : '🌿 零碳清洁绿电',
        color: '#34D399',
        kind: 'good',
        tx: x,
        ty: y,
      });
    }

    return { tags: tags.slice(0, 3) };
  }

  // 为每栋建筑生成定制化特化检视面板数据（驱动 9 类建筑专属工作室 UX）
  getBuildingInspectorData(x, y) {
    const tile = this.tileAt(x, y);
    if (!tile || !tile.building) return null;
    const b = tile.building;
    const def = FACILITY_MAP[b.id];
    const style = BUILDING_STYLES[b.id] || { arch: def.name, badge: '🏛', theme: def.color, soft: '#0F172A', uxRole: 'service' };
    const lvIdx = clamp((b.level || 1) - 1, 0, 2);
    const archName =
      b.id === 'industrial' && b.cleanTech
        ? style.lvArch[2]
        : style.lvArch
          ? style.lvArch[lvIdx] || style.arch
          : style.arch;
    const idx = tile.idx;

    const services = {
      fire: this.fields.fire[idx] > 0.18,
      police: this.fields.police[idx] > 0.18,
      health: this.fields.health[idx] > 0.18,
      edu: this.fields.edu[idx] > 0.18,
      park: this.fields.park[idx] > 0.18,
      transit: this.fields.transit[idx] > 0.18,
    };

    const synNames = {
      '15min': '✨15分钟生活圈',
      tod: '🚌TOD公交',
      greenbelt: '🌳绿肺隔离',
      waterfront: '🌊滨水溢价',
      innovation: '🔬零碳科创',
    };
    const synergyBadges = (b.synergies || []).map((s) => synNames[s]).filter(Boolean);

    // 市民/建筑实时语录
    let quote = def.desc;
    if (b.id === 'residential' || b.id === 'villa') {
      if (!b.powered || !b.watered || !b.hasRoad) quote = '「快帮我们通水电道路吧，市民正等着搬进来！」';
      else if (b.pollution > 8) quote = '「附近工业烟尘偏大，种片公园做绿肺隔离会舒服很多！」';
      else if ((b.synergies || []).includes('15min')) quote = '「下楼走几步就有公园、学校和商铺，15分钟生活圈真宜居！」';
      else if (b.id === 'villa') quote = '「私享庭院泳池太惬意了，紧邻海湾或公园更显尊贵！」';
      else if (b.level >= 3) quote = '「空中花园住宅视野一流，全城人都羡慕我们小区！」';
      else quote = '「社区很温馨，若再覆盖消防/公园/学校就能更快升级高楼！」';
    } else if (b.id === 'commercial') {
      if (services.transit) quote = '「公交枢纽源源不断送来客流，商圈营业额大涨 +22%！」';
      else quote = '「紧邻公交枢纽或育才学校能显著提升客单价与税收！」';
    } else if (b.id === 'industrial') {
      if (b.cleanTech) quote = '「理工学院赋能转型！零碳科创谷产税 +28% 且几乎无烟尘。」';
      else if (b.ecoFilter) quote = '「环保滤网稳定运转中，周边空气清新了许多！」';
      else quote = '「传统工厂产税高但有烟尘，可装环保滤网或建大学升级科创！」';
    } else if (b.id === 'water_pump' || b.id === 'water_plant') {
      const wfAdd = def.waterfrontBonusGen || 45;
      quote = this.isAdjacentToWater(x, y)
        ? `「紧邻天然水岸取水，海绵增产 +${wfAdd} kL 已全速激活！」`
        : `「若移至河流或海湾岸边，还可额外激活 +${wfAdd} kL 滨水增产！」`;
    } else if (b.id === 'substation') {
      quote = '「高压变电稳压运行中，周边 3.8 格商业与产业税收额外 +10%！」';
    }

    // 建筑专属互动动作
    let specialAction = null;
    if (b.id === 'industrial' && !b.ecoFilter && !b.cleanTech) {
      specialAction = {
        kind: 'ecoFilter',
        label: '🌿 环保滤网 $120',
        canRun: this.cash >= 120,
        desc: '永久减污 40%',
      };
    } else if (['stadium', 'plaza', 'water_park', 'sports_arena'].includes(b.id)) {
      specialAction = {
        kind: 'festival',
        label: this.festivalCooldown > 0 ? `🎆 冷却 ${this.festivalCooldown}日` : '🎆 市民盛会 $180',
        canRun: this.festivalCooldown <= 0 && this.cash >= 180,
        desc: '全城幸福+8 · 文旅+25% (3日)',
      };
    }

    return {
      tile,
      b,
      def,
      style,
      archName,
      services,
      synergyBadges,
      quote,
      specialAction,
      upgradeInfo: this.getUpgradeInfo(x, y),
      knowledge: CITY_KNOWLEDGE[b.id] || null,
      waterfrontBonus: !!(def.waterfrontBonusGen && this.isAdjacentToWater(x, y)),
    };
  }

  _checkUrbanDiscoveries() {
    if (this._suppressDiscoveries) return;
    const unlock = (id) => {
      if (this.discoveries.includes(id)) return;
      const d = URBAN_DISCOVERIES.find((item) => item.id === id);
      if (!d) return;
      this.discoveries.push(id);
      this.cash += d.reward;
      this.totalEarned += d.reward;
      this.events.push({ type: 'discovery', id: d.id, title: d.title, tip: d.tip, reward: d.reward, color: d.color });
    };

    const s = this.stats;
    if (this.grid.some((t) => t.building && (t.building.id === 'residential' || t.building.id === 'villa') && t.building.pollution >= 6)) {
      unlock('disc_nimby');
    }
    if ((s.synergyCounts?.greenbelt || 0) >= 1) unlock('disc_greenbelt');
    if ((s.synergyCounts?.min15 || 0) >= 1) unlock('disc_15min');
    if ((s.synergyCounts?.tod || 0) >= 1) unlock('disc_tod');
    if (
      this.grid.some(
        (t) => t.building && (t.building.id === 'water_pump' || t.building.id === 'water_plant') && this.isAdjacentToWater(t.x, t.y)
      )
    ) {
      unlock('disc_sponge');
    }
    if ((s.synergyCounts?.innovation || 0) >= 1) unlock('disc_innovation');
    if (
      s.cleanGridActive &&
      (s.counts.wind_turbine || 0) + (s.counts.solar_plant || 0) + (s.counts.fusion_dome || 0) + (s.counts.substation || 0) >= 2
    ) {
      unlock('disc_cleangrid');
    }
    if (
      (s.counts.tower || 0) + (s.counts.central_park || 0) + (s.counts.aquarium || 0) + (s.counts.grand_hotel || 0) >= 1
    ) {
      unlock('disc_landmark');
    }
    if ((s.expandedSectors || 0) >= 1) {
      unlock('disc_expansion');
    }
  }

  // ============ 税收、法令、市政债、任务与市民请愿 ============

  setTaxRate(rate) {
    if (!TAX_LEVELS.some((t) => t.rate === rate)) return false;
    this.taxRate = rate;
    this.recompute();
    return true;
  }

  togglePolicy(policyId) {
    const pol = POLICIES.find((p) => p.id === policyId);
    if (!pol) return { ok: false, reason: '未知法令' };
    if (pol.tier > this.mayorTier && !this.policies[policyId]) {
      return { ok: false, reason: `需市长 Lv.${pol.tier} 解锁` };
    }
    this.policies[policyId] = !this.policies[policyId];
    this.recompute();
    return { ok: true, active: !!this.policies[policyId] };
  }

  issueBond() {
    if (this.bonds.length >= 2) return { ok: false, reason: '最多同时发行 2 笔市政债' };
    this.cash += 1500;
    this.bonds.push({ remainingDays: 20, dailyPayment: 90 });
    this.recompute();
    this.events.push({ type: 'toast', text: '发行市政债 +$1,500', color: '#FBBF24', sub: '分 20 日偿还，每日 $90' });
    return { ok: true, amount: 1500 };
  }

  getQuestStates() {
    return MAYOR_QUESTS.map((q) => {
      const claimed = this.claimedQuests.includes(q.id);
      const completed = claimed || q.check(this.stats);
      return {
        ...q,
        claimed,
        completed,
        canClaim: completed && !claimed,
        progressText: claimed ? '已领奖' : q.progress(this.stats),
      };
    });
  }

  claimQuest(questId) {
    const q = MAYOR_QUESTS.find((item) => item.id === questId);
    if (!q) return { ok: false, reason: '未知任务' };
    if (this.claimedQuests.includes(questId)) return { ok: false, reason: '奖励已领取' };
    if (!q.check(this.stats)) return { ok: false, reason: '任务条件尚未达成' };

    this.claimedQuests.push(questId);
    this.cash += q.reward;
    this.totalEarned += q.reward;
    const [hx, hy] = this.stats.cityHallPos;
    this.events.push({ type: 'questClaim', id: q.id, title: q.title, reward: q.reward, hallX: hx, hallY: hy });
    return { ok: true, reward: q.reward };
  }

  resolveEvent(choiceKey) {
    if (!this.pendingEvent) return { ok: false, reason: '当前无待处理请愿' };
    const ev = this.pendingEvent;
    const ch = choiceKey === 'B' ? ev.choiceB : ev.choiceA;

    let covered = false;
    if (ev.requiresService === 'fire') covered = (this.stats.counts.fire_station || 0) >= 1;
    if (ev.requiresService === 'health') covered = (this.stats.counts.hospital || 0) >= 1;

    const cashDelta = covered && ch.cashIfCovered !== undefined ? ch.cashIfCovered : ch.cash;
    const happyDelta = covered && ch.happyIfCovered !== undefined ? ch.happyIfCovered : ch.happy;

    this.cash += cashDelta;
    if (cashDelta > 0) this.totalEarned += cashDelta;
    if (ch.buffDays > 0 || happyDelta !== 0) {
      this.activeBuffs.push({
        daysLeft: Math.max(4, ch.buffDays || 5),
        incomeMult: ch.incomeMult || 1.0,
        happyBonus: happyDelta,
      });
    }
    this.pendingEvent = null;
    this.eventCooldown = 10 + Math.floor(this.rng() * 6);
    this.recompute();

    const summary = `${cashDelta >= 0 ? '+' : '-'}$${Math.abs(cashDelta)} · 幸福 ${happyDelta >= 0 ? '+' : ''}${happyDelta}`;
    this.events.push({
      type: 'toast',
      text: ch.result,
      color: happyDelta >= 0 ? '#34D399' : '#FBBF24',
      sub: covered && ev.requiresService ? `市政服务已覆盖！${summary}` : summary,
    });
    return { ok: true, cashDelta, happyDelta };
  }

  setSpeed(spd) {
    this.speed = clamp(Math.floor(spd), 0, 3);
  }

  cycleLighting() {
    const order = ['day', 'dusk', 'auto'];
    const idx = (order.indexOf(this.lightingMode) + 1) % order.length;
    this.lightingMode = order[idx];
    return this.lightingMode;
  }

  getNightFactor() {
    if (this.lightingMode === 'day') return 0;
    if (this.lightingMode === 'dusk') return 0.78;
    // auto：柔和昼夜循环（白天偏长，傍晚微光）
    const phase = Math.sin(this.timeOfDay * Math.PI * 2 - Math.PI * 0.5);
    return clamp((-phase - 0.15) * 1.15, 0, 0.85);
  }

  // ============ 核心模拟重算（水电、路网、覆盖率、污染、地价、经济） ============

  recompute() {
    const n = GRID_SIZE * GRID_SIZE;
    const f = this.fields;
    f.fire.fill(0);
    f.police.fill(0);
    f.health.fill(0);
    f.edu.fill(0);
    f.park.fill(0);
    f.transit.fill(0);
    f.powerBoost.fill(0);
    f.pollution.fill(0);
    f.rawPollution.fill(0);
    f.scrub.fill(0);
    f.landValue.fill(55);
    f.happiness.fill(64);
    f.cleanTech.fill(0);

    const counts = {};
    for (const fac of FACILITIES) counts[fac.id] = 0;

    let cityHallPos = [...this.mapDef.cityHallPos];
    let cityHallLevel = 1;
    let powerSupply = 0;
    let cleanPowerGen = 0;
    let waterSupply = 0;
    let globalHappy = 0;
    let globalScrub = 0;
    let hasUniversity = false;
    let roadCount = 0;
    let powerFacilities = 0;
    let waterFacilities = 0;
    this._roadIndices = [];
    this._parkIndices = [];

    // 1) 遍历建筑：统计数量、发电/供水、道路掩码与全局效果
    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      b.synergies = [];
      b.coveredBuildings = 0;
      b.coveredPop = 0;
      const def = FACILITY_MAP[b.id];
      counts[b.id] = (counts[b.id] || 0) + 1;

      if (b.id === 'city_hall') {
        cityHallPos = [tile.x, tile.y];
        cityHallLevel = b.level;
        const chPow = def.powerGen + (b.level - 1) * 16;
        powerSupply += chPow;
        cleanPowerGen += chPow;
        waterSupply += def.waterGen + (b.level - 1) * 16;
      } else {
        if (def.powerGen) {
          powerSupply += def.powerGen;
          if (!def.pollution) cleanPowerGen += def.powerGen;
          powerFacilities += 1;
        }
        if (def.waterGen) {
          waterSupply += def.waterGen + (def.waterfrontBonusGen && this.isAdjacentToWater(tile.x, tile.y) ? def.waterfrontBonusGen : 0);
          waterFacilities += 1;
        }
      }

      if (def.isRoad) {
        roadCount += 1;
        this._roadIndices.push(tile.idx);
        let mask = 0;
        for (const [dx, dy, bit] of DIRS) {
          const nb = this.tileAt(tile.x + dx, tile.y + dy);
          if (nb && nb.building && (FACILITY_MAP[nb.building.id].isRoad || nb.building.id === 'city_hall')) {
            mask |= bit;
          }
        }
        b.roadMask = mask;
      }

      if (def.serviceType === 'park') this._parkIndices.push(tile.idx);
      if (def.globalHappy) globalHappy += def.globalHappy;
      if (def.globalScrub) globalScrub += def.globalScrub;
      if (def.isUniversity) hasUniversity = true;
    }

    // 2) 道路连通性 BFS（从市政厅出发，记录与市政厅连通的所有路网地块）
    const connectedRoads = new Uint8Array(n);
    const queue = [];
    const hallIdx = cityHallPos[1] * GRID_SIZE + cityHallPos[0];
    connectedRoads[hallIdx] = 1;
    queue.push(hallIdx);
    for (let head = 0; head < queue.length; head++) {
      const cur = queue[head];
      const cx = cur % GRID_SIZE;
      const cy = (cur - cx) / GRID_SIZE;
      for (const [dx, dy] of DIRS) {
        const nb = this.tileAt(cx + dx, cy + dy);
        if (!nb || connectedRoads[nb.idx] || !nb.building) continue;
        if (FACILITY_MAP[nb.building.id].isRoad) {
          connectedRoads[nb.idx] = 1;
          queue.push(nb.idx);
        }
      }
    }

    // 3) 水电需求分配（距离市政厅由近及远优先供电供水，确保总供给充足时 100% 满供）
    const consumers = [];
    let powerDemand = 0;
    let waterDemand = 0;
    let noRoadCount = 0;

    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];

      if (def.needsRoad) {
        b.hasRoad = this.isAdjacentToRoad(tile.x, tile.y);
        let conn = false;
        for (const [dx, dy] of DIRS) {
          const nb = this.tileAt(tile.x + dx, tile.y + dy);
          if (nb && connectedRoads[nb.idx]) conn = true;
        }
        b.roadConnected = conn;
        if (!b.hasRoad) noRoadCount += 1;
      } else {
        b.hasRoad = true;
        b.roadConnected = true;
      }

      const lvMult = def.zone ? 1 + (b.level - 1) * 0.65 : 1;
      const pUse = Math.round((def.powerUse || 0) * lvMult);
      const wUse = Math.round((def.waterUse || 0) * lvMult);
      powerDemand += pUse;
      waterDemand += wUse;

      const distHall = Math.hypot(tile.x - cityHallPos[0], tile.y - cityHallPos[1]);
      consumers.push({ tile, b, pUse, wUse, distHall });
    }

    consumers.sort((a, b) => a.distHall - b.distHall);
    let remPower = powerSupply;
    let remWater = waterSupply;
    let unpoweredCount = 0;
    let unwateredCount = 0;

    for (const c of consumers) {
      if (c.pUse <= 0 || remPower >= c.pUse) {
        c.b.powered = true;
        remPower -= c.pUse;
      } else {
        c.b.powered = false;
        unpoweredCount += 1;
      }
      if (c.wUse <= 0 || remWater >= c.wUse) {
        c.b.watered = true;
        remWater -= c.wUse;
      } else {
        c.b.watered = false;
        unwateredCount += 1;
      }
    }

    // 4) 投射公共服务覆盖场与污染场（先投射服务/绿地，后投射污染以便科创园减污生效）
    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      const active = b.powered && b.watered && b.hasRoad;
      if (!active && def.needsRoad) continue;

      if (def.radius && (def.serviceType || def.happyBonus || def.scrub || def.isUniversity || def.powerBoost)) {
        const rad = def.radius;
        const rCeil = Math.ceil(rad);
        const y0 = Math.max(0, tile.y - rCeil);
        const y1 = Math.min(MAX_GRID_SIZE - 1, tile.y + rCeil);
        const x0 = Math.max(0, tile.x - rCeil);
        const x1 = Math.min(MAX_GRID_SIZE - 1, tile.x + rCeil);
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const d = Math.hypot(x - tile.x, y - tile.y);
            if (d > rad) continue;
            const falloff = 1 - (d / (rad + 0.6)) * 0.5;
            const idx = y * MAX_GRID_SIZE + x;
            if (def.serviceType === 'fire') f.fire[idx] = Math.min(1, f.fire[idx] + falloff);
            if (def.serviceType === 'police') f.police[idx] = Math.min(1, f.police[idx] + falloff);
            if (def.serviceType === 'health') f.health[idx] = Math.min(1, f.health[idx] + falloff);
            if (def.serviceType === 'edu') f.edu[idx] = Math.min(1, f.edu[idx] + falloff);
            if (def.serviceType === 'park') f.park[idx] = Math.min(1, f.park[idx] + falloff);
            if (def.serviceType === 'transit') f.transit[idx] = Math.min(1, f.transit[idx] + falloff);
            if (def.powerBoost) f.powerBoost[idx] = Math.min(1, f.powerBoost[idx] + falloff);
            if (def.isUniversity) f.cleanTech[idx] = 1;
            if (def.happyBonus) f.happiness[idx] += def.happyBonus * falloff;
            if (def.scrub) {
              f.scrub[idx] += def.scrub * falloff;
              f.pollution[idx] -= def.scrub * falloff;
            }
          }
        }
      }
    }

    // 污染投射（若理工学院已覆盖产业园，污染降低 72% 变为清洁科创园；安装环保滤网再降 40%）
    const greenPolMult = this.policies.green_subsidy ? 0.72 : 1.0;
    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (!def.pollution || !def.radius) continue;

      const cleanTech = b.id === 'industrial' && (f.cleanTech[tile.idx] === 1 || hasUniversity);
      b.cleanTech = cleanTech;
      const filterMult = b.ecoFilter ? 0.6 : 1.0;
      const polBase = def.pollution * (cleanTech ? 0.28 : 1.0) * filterMult * greenPolMult;
      const rad = def.radius;
      const rCeil = Math.ceil(rad);
      const y0 = Math.max(0, tile.y - rCeil);
      const y1 = Math.min(MAX_GRID_SIZE - 1, tile.y + rCeil);
      const x0 = Math.max(0, tile.x - rCeil);
      const x1 = Math.min(MAX_GRID_SIZE - 1, tile.x + rCeil);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x - tile.x, y - tile.y);
          if (d > rad) continue;
          const idx = y * MAX_GRID_SIZE + x;
          const addPol = polBase * (1 - d / (rad + 0.5));
          f.rawPollution[idx] += addPol;
          f.pollution[idx] += addPol;
        }
      }
    }

    // 碳中和清洁电网加成：风电+光伏占比 >= 60% 且已建成发电设施
    const cleanEnergyRatio = powerSupply > 0 ? clamp(cleanPowerGen / powerSupply, 0, 1) : 1;
    const cleanGridActive = powerFacilities >= 1 && cleanEnergyRatio >= 0.6;
    const cleanGridHappy = cleanGridActive ? 6 : 0;

    // 5) 合成全图每格的污染、六大空间协同、幸福度与地价
    const taxObj = TAX_LEVELS.find((t) => t.rate === this.taxRate) || TAX_LEVELS[1];
    let policyHappy = 0;
    let policyUpkeep = 0;
    let comMult = 1.0;
    let indMult = 1.0;
    let tourMult = this.mapDef.tourismBonus;
    for (const p of POLICIES) {
      if (!this.policies[p.id]) continue;
      policyUpkeep += p.upkeep;
      if (p.happyBonus) policyHappy += p.happyBonus;
      if (p.commercialMult) comMult *= p.commercialMult;
      if (p.industrialMult) indMult *= p.industrialMult;
      if (p.tourismMult) tourMult *= p.tourismMult;
    }

    let buffHappy = 0;
    let buffIncomeMult = 1.0;
    for (const bf of this.activeBuffs) {
      buffHappy += bf.happyBonus || 0;
      buffIncomeMult *= bf.incomeMult || 1;
    }

    const synergyCounts = { min15: 0, tod: 0, greenbelt: 0, waterfront: 0, innovation: 0 };

    for (let i = 0; i < n; i++) {
      const tile = this.grid[i];
      const pol = Math.max(0, f.pollution[i] - globalScrub);
      f.pollution[i] = pol;

      const isWaterfront = this.isAdjacentToWater(tile.x, tile.y);
      const waterAdj = isWaterfront ? 8 : 0;
      const svcCount =
        (f.fire[i] > 0.18 ? 1 : 0) +
        (f.police[i] > 0.18 ? 1 : 0) +
        (f.health[i] > 0.18 ? 1 : 0) +
        (f.edu[i] > 0.18 ? 1 : 0) +
        (f.park[i] > 0.18 ? 1 : 0);
      const totalAmenityCount = svcCount + (f.transit[i] > 0.18 ? 1 : 0);

      let synHappy = 0;
      let synValue = 0;
      const b = tile.building;
      if (b) {
        const def = FACILITY_MAP[b.id];
        const isRes = b.id === 'residential' || b.id === 'villa';
        if (isRes && totalAmenityCount >= 3) {
          b.synergies.push('15min');
          synergyCounts.min15 += 1;
          synHappy += 10;
          synValue += 15;
        }
        const adjAvenue = DIRS.some(([dx, dy]) => {
          const nb = this.tileAt(tile.x + dx, tile.y + dy);
          return nb && nb.building && nb.building.id === 'avenue';
        });
        if ((b.id === 'commercial' || isRes) && (f.transit[i] > 0.18 || adjAvenue)) {
          b.synergies.push('tod');
          synergyCounts.tod += 1;
          synValue += 6;
        }
        if ((def.scrub && f.rawPollution[i] > 1.5) || (isRes && f.scrub[i] > 3 && f.rawPollution[i] > 2)) {
          b.synergies.push('greenbelt');
          synergyCounts.greenbelt += 1;
          synHappy += 4;
        }
        if (
          isWaterfront &&
          ['residential', 'villa', 'park', 'plaza', 'water_park', 'water_pump', 'water_plant', 'aquarium', 'grand_hotel'].includes(b.id)
        ) {
          b.synergies.push('waterfront');
          synergyCounts.waterfront += 1;
          synValue += 12;
        }
        if (b.id === 'industrial' && b.cleanTech) {
          b.synergies.push('innovation');
          synergyCounts.innovation += 1;
        }
      }

      let happy =
        f.happiness[i] + globalHappy + cleanGridHappy + policyHappy + buffHappy + taxObj.happyDelta + waterAdj + synHappy - pol * 1.15;
      if (b) {
        if (!b.powered) happy -= 22;
        if (!b.watered) happy -= 22;
        if (!b.hasRoad) happy -= 18;
      }
      f.happiness[i] = clamp(happy, 10, 100);
      f.landValue[i] = clamp(
        42 + waterAdj * 1.2 + svcCount * 10 + f.park[i] * 14 + f.transit[i] * 8 + synValue - pol * 0.9,
        10,
        100
      );

      if (b) {
        b.pollution = Math.round(pol);
        b.happiness = Math.round(f.happiness[i]);
        b.landValue = Math.round(f.landValue[i]);
      }
    }

    // 统计每座公共服务/绿地/公交设施实际守护的分区建筑数与惠及市民数（驱动特化建筑检视面板）
    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (!def.radius || (!def.serviceType && !def.isUniversity && b.id !== 'city_hall')) continue;
      let covB = 0;
      let covP = 0;
      for (const other of this.grid) {
        if (!other.building || other === tile) continue;
        const od = FACILITY_MAP[other.building.id];
        if (!od.zone) continue;
        if (Math.hypot(other.x - tile.x, other.y - tile.y) <= def.radius) {
          covB += 1;
          covP += Math.round(other.building.pop || other.building.jobs || 0);
        }
      }
      b.coveredBuildings = covB;
      b.coveredPop = covP;
    }

    // 5.5) 计算交通通行度（道路连通 + 林荫大道占比 + 公交覆盖 - 断头路/高密拥堵）
    let zoneCount = 0;
    let disconnectedZones = 0;
    let transitCoveredZones = 0;
    let svcCoveredZones = 0;
    let eduCoveredZones = 0;
    let totalZonePollution = 0;

    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (def.zone) {
        zoneCount += 1;
        if (!b.roadConnected) disconnectedZones += 1;
        if (f.transit[tile.idx] > 0.18) transitCoveredZones += 1;
        if (f.fire[tile.idx] > 0.18 || f.police[tile.idx] > 0.18 || f.health[tile.idx] > 0.18 || f.park[tile.idx] > 0.18) {
          svcCoveredZones += 1;
        }
        if (f.edu[tile.idx] > 0.18 || hasUniversity) eduCoveredZones += 1;
        totalZonePollution += b.pollution || 0;
      }
    }
    const avenueRatio = roadCount > 0 ? (counts.avenue || 0) / roadCount : 0;
    const transitRatio = zoneCount > 0 ? transitCoveredZones / zoneCount : 0;
    const congestionPenalty = zoneCount > roadCount * 2.2 ? (zoneCount - roadCount * 2.2) * 3.5 : 0;
    const trafficScore = clamp(
      Math.round(84 + avenueRatio * 14 + transitRatio * 14 - noRoadCount * 14 - disconnectedZones * 5 - congestionPenalty),
      25,
      100
    );
    const trafficTaxMult = 0.94 + (trafficScore / 100) * 0.14;

    // 6) 人口、岗位、市民总幸福度与每日预算
    let totalPop = 0;
    let totalJobs = 0;
    let happySum = 0;
    let happyWeight = 0;
    let lv2PlusZones = 0;

    let resRev = 0;
    let comRev = 0;
    let indRev = 0;
    let tourismRev = 0;
    let facilityUpkeep = 0;

    let buildingScore = 0;
    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (!def.isRoad && b.id !== 'city_hall') {
        buildingScore += b.level || 1;
      }
      facilityUpkeep += def.upkeep || 0;

      if (def.tourism && b.powered && b.watered && b.hasRoad) {
        const wfTour = (b.synergies || []).includes('waterfront') ? 1.18 : 1.0;
        tourismRev += def.tourism * tourMult * wfTour;
      }

      if (def.zone) {
        if (b.level >= 2) lv2PlusZones += 1;
        const operational = b.powered && b.watered && b.hasRoad;
        const connBonus = b.roadConnected ? 1.08 : 0.94;
        const happyMult = 0.65 + (b.happiness / 100) * 0.55;
        const lvIdx = clamp(b.level - 1, 0, 2);

        if (def.zone === 'R') {
          totalPop += b.pop;
          happySum += b.happiness * Math.max(8, b.pop);
          happyWeight += Math.max(8, b.pop);
          if (operational) {
            const occ = clamp(b.pop / def.popCap[lvIdx], 0.25, 1);
            const min15Bonus = (b.synergies || []).includes('15min') ? 1.12 : 1.0;
            resRev += def.taxBase[lvIdx] * occ * taxObj.mult * happyMult * connBonus * min15Bonus;
          }
        } else if (def.zone === 'C') {
          totalJobs += b.jobs;
          if (operational) {
            const gridBoost = f.powerBoost[tile.idx] > 0.15 ? 1.1 : 1.0;
            const transitBonus = 1 + f.transit[tile.idx] * 0.22 + f.edu[tile.idx] * 0.14;
            comRev += def.taxBase[lvIdx] * taxObj.mult * comMult * transitBonus * gridBoost * happyMult * connBonus * trafficTaxMult;
          }
        } else if (def.zone === 'I') {
          totalJobs += b.jobs;
          if (operational) {
            const gridBoost = f.powerBoost[tile.idx] > 0.15 ? 1.1 : 1.0;
            const techBonus = b.cleanTech ? 1.28 : 1.0;
            indRev += def.taxBase[lvIdx] * taxObj.mult * indMult * techBonus * gridBoost * connBonus * trafficTaxMult;
          }
        }
      }
    }

    const avgHappiness = happyWeight > 0
      ? clamp(happySum / happyWeight, 15, 100)
      : clamp(72 + globalHappy + cleanGridHappy + policyHappy + taxObj.happyDelta, 20, 100);

    // 市政厅基础财政拨款，避免前期卡死
    const hallGrant = 65 + (cityHallLevel - 1) * 45 + (this.mayorTier - 1) * 20;
    const bondUpkeep = this.bonds.reduce((acc, b) => acc + b.dailyPayment, 0);

    resRev *= buffIncomeMult;
    comRev *= buffIncomeMult;
    indRev *= buffIncomeMult;
    tourismRev *= buffIncomeMult;

    const revenue = Math.round(resRev + comRev + indRev + tourismRev + hallGrant);
    const upkeep = Math.round(facilityUpkeep + policyUpkeep + bondUpkeep);
    const netIncome = revenue - upkeep;

    // 6.5) 生态碳排得分与五维城市综合评级（S / A / B / C）
    const avgPollution = zoneCount > 0 ? totalZonePollution / zoneCount : 0;
    const greenFacilities =
      (counts.park || 0) +
      (counts.plaza || 0) * 1.2 +
      (counts.water_park || 0) * 1.1 +
      (counts.water_plant || 0) * 0.9 +
      (counts.central_park || 0) * 3 +
      (counts.avenue || 0) * 0.35;
    const ecoScore = clamp(
      Math.round(
        38 +
          cleanEnergyRatio * 34 +
          Math.min(24, greenFacilities * 5) +
          (this.policies.green_subsidy ? 8 : 0) +
          (cleanGridActive ? 8 : 0) -
          avgPollution * 2.1
      ),
      15,
      100
    );
    const serviceCoveragePct = zoneCount > 0 ? Math.round((svcCoveredZones / zoneCount) * 100) : 65;
    const eduCoveragePct = zoneCount > 0 ? Math.round((eduCoveredZones / zoneCount) * 100) : 30;
    const cityDimensions = {
      livability: clamp(Math.round(avgHappiness * 0.72 + serviceCoveragePct * 0.28), 15, 100),
      economy: clamp(
        Math.round(46 + (netIncome >= 0 ? Math.min(34, netIncome / 10) : Math.max(-26, netIncome / 8)) + Math.min(20, totalJobs / 14)),
        15,
        100
      ),
      ecology: ecoScore,
      traffic: trafficScore,
      innovation: clamp(
        Math.round(28 + eduCoveragePct * 0.36 + (hasUniversity ? 22 : 0) + Math.min(18, (this.unlockedKnowledge.length / 22) * 18)),
        15,
        100
      ),
    };
    const cityScoreAvg = Math.round(
      (cityDimensions.livability +
        cityDimensions.economy +
        cityDimensions.ecology +
        cityDimensions.traffic +
        cityDimensions.innovation) /
        5
    );
    const gradeObj = CITY_GRADES.find((g) => cityScoreAvg >= g.min) || CITY_GRADES[CITY_GRADES.length - 1];

    // 7) 计算 R / C / I 需求条（-100 .. +100）
    const popForDemand = Math.max(12, totalPop);
    const jobRatio = totalJobs / popForDemand;
    const rDemand = clamp(
      Math.round(52 + (jobRatio - 0.72) * 58 + (avgHappiness - 65) * 0.8 + taxObj.demandBonus - (unpoweredCount + unwateredCount) * 8),
      -60,
      100
    );
    const cDemand = clamp(
      Math.round(45 + (totalPop * 0.55 - (counts.commercial || 0) * 24) * 0.85 + taxObj.demandBonus * 0.6),
      -60,
      100
    );
    const iDemand = clamp(
      Math.round(50 + (totalPop * 0.48 - (counts.industrial || 0) * 26) * 0.9 + taxObj.demandBonus * 0.5),
      -60,
      100
    );

    // 统计已解锁领土与可建土地占用率
    let unlockedTiles = 0;
    let buildableTiles = 0;
    let usedBuildableTiles = 0;
    for (const t of this.grid) {
      if (!t.unlocked) continue;
      unlockedTiles += 1;
      if (t.terrain !== 'water') {
        buildableTiles += 1;
        if (t.building) usedBuildableTiles += 1;
      }
    }
    const unlockedBounds = this.getUnlockedBounds();

    this.stats = {
      population: Math.round(totalPop),
      jobs: Math.round(totalJobs),
      happiness: Math.round(avgHappiness),
      powerSupply: Math.round(powerSupply),
      powerDemand: Math.round(powerDemand),
      waterSupply: Math.round(waterSupply),
      waterDemand: Math.round(waterDemand),
      revenue,
      upkeep,
      netIncome,
      revenueBreakdown: {
        res: Math.round(resRev),
        com: Math.round(comRev),
        ind: Math.round(indRev),
        tourism: Math.round(tourismRev),
        grant: Math.round(hallGrant),
      },
      upkeepBreakdown: {
        facilities: Math.round(facilityUpkeep),
        policies: Math.round(policyUpkeep),
        bonds: Math.round(bondUpkeep),
      },
      demand: { R: rDemand, C: cDemand, I: iDemand },
      counts,
      roadCount,
      powerFacilities,
      waterFacilities,
      lv2PlusZones,
      cityHallPos,
      unpoweredCount,
      unwateredCount,
      noRoadCount,
      buildingScore,
      trafficScore,
      cleanEnergyRatio: Number(cleanEnergyRatio.toFixed(2)),
      cleanGridActive,
      ecoScore,
      avgPollution: Number(avgPollution.toFixed(1)),
      serviceCoveragePct,
      eduCoveragePct,
      cityDimensions,
      cityScoreAvg,
      cityGrade: gradeObj.grade,
      cityGradeTitle: gradeObj.title,
      cityGradeColor: gradeObj.color,
      synergyCounts,
      deficitWarning: this.cash < 0,
      bailoutNeeded: this.cash <= -300 || this.deficitDays >= 3,
      unlockedSectors: this.unlockedSectors.size,
      expandedSectors: Math.max(0, this.unlockedSectors.size - CORE_SECTOR_IDS.length),
      totalSectors: SECTORS_PER_SIDE * SECTORS_PER_SIDE,
      unlockedTiles,
      buildableTiles,
      usedBuildableTiles,
      maxUnlockedX: unlockedBounds.maxX,
      maxUnlockedY: unlockedBounds.maxY,
    };
  }

  // ============ 每日结算、分区自然升级、晋升与动态实体 ============

  step(dt) {
    const safeDt = Math.min(0.1, Math.max(0, dt));
    if (this.speed > 0) {
      const scaled = safeDt * this.speed;
      this.timeOfDay = (this.timeOfDay + scaled * 0.012) % 1;
      this.dayProgress += scaled / DAY_DURATION;
      while (this.dayProgress >= 1) {
        this.dayProgress -= 1;
        this._advanceDay();
      }
      this._stepEntities(scaled);
    }
  }

  _advanceDay() {
    this.day += 1;
    const growthMult = this.policies.universal_care ? 1.35 : 1.0;

    // 1) 更新各分区人口、就业与自动升级进度
    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (!def.zone) continue;

      const lvIdx = clamp(b.level - 1, 0, 2);
      const operational = b.powered && b.watered && b.hasRoad;

      if (def.zone === 'R') {
        const targetCap = def.popCap[lvIdx];
        if (operational) {
          const fillRate = b.happiness >= 60 ? 0.34 : 0.16;
          b.pop = Math.min(targetCap, b.pop + Math.max(3, (targetCap - b.pop) * fillRate));
        } else {
          b.pop = Math.max(4, b.pop - 3);
        }
      } else {
        const targetJobs = def.jobsCap[lvIdx];
        if (operational) {
          b.jobs = Math.min(targetJobs, b.jobs + Math.max(4, (targetJobs - b.jobs) * 0.38));
        } else {
          b.jobs = Math.max(4, b.jobs - 3);
        }
      }

      // 自动升级判定：Lv.1 -> Lv.2 -> Lv.3
      if (operational && b.level < 3) {
        const idx = tile.idx;
        const svcCount =
          (this.fields.fire[idx] > 0.18 ? 1 : 0) +
          (this.fields.police[idx] > 0.18 ? 1 : 0) +
          (this.fields.health[idx] > 0.18 ? 1 : 0) +
          (this.fields.edu[idx] > 0.18 ? 1 : 0) +
          (this.fields.park[idx] > 0.18 ? 1 : 0) +
          (this.fields.transit[idx] > 0.18 ? 1 : 0);

        const canLv2 = b.level === 1 && b.happiness >= 58;
        const canLv3 = b.level === 2 && b.happiness >= 74 && (svcCount >= 2 || b.landValue >= 68);
        if (canLv2 || canLv3) {
          const min15Mult = (b.synergies || []).includes('15min') ? 1.4 : 1.0;
          const gain = (20 + Math.max(0, b.happiness - 58) * 0.7 + svcCount * 6) * growthMult * min15Mult;
          b.growth = Math.min(100, b.growth + gain);
          if (b.growth >= 100) {
            b.level += 1;
            b.growth = 0;
            this.events.push({ type: 'upgrade', x: tile.x, y: tile.y, idx: tile.idx, level: b.level, auto: true });
          }
        }
      }
    }

    // 2) 递减市政债、临时活动增益与盛会冷却
    if (this.festivalCooldown > 0) this.festivalCooldown -= 1;
    for (let i = this.bonds.length - 1; i >= 0; i--) {
      this.bonds[i].remainingDays -= 1;
      if (this.bonds[i].remainingDays <= 0) this.bonds.splice(i, 1);
    }
    for (let i = this.activeBuffs.length - 1; i >= 0; i--) {
      this.activeBuffs[i].daysLeft -= 1;
      if (this.activeBuffs[i].daysLeft <= 0) this.activeBuffs.splice(i, 1);
    }

    // 3) 重算并入账当日净收支，监测赤字预警与纾困条件
    this.recompute();
    const net = this.stats.netIncome;
    this.cash = Math.max(-500, this.cash + net);
    if (this.stats.revenue > 0) this.totalEarned += this.stats.revenue;
    if (this.cash < 0) {
      this.deficitDays += 1;
      if (this.deficitDays === 1) {
        this.events.push({
          type: 'toast',
          text: '⚠ 财政赤字预警！',
          color: '#F87171',
          sub: '点击右上资金栏调税、发债或启用市议会纾困',
        });
      }
    } else {
      this.deficitDays = 0;
    }
    this.stats.deficitWarning = this.cash < 0;
    this.stats.bailoutNeeded = this.cash <= -300 || this.deficitDays >= 3;

    const [hx, hy] = this.stats.cityHallPos;
    this.events.push({ type: 'dayTick', day: this.day, net, pop: this.stats.population, hallX: hx, hallY: hy });

    // 4) 检查城市现象发现与市长晋升
    this._checkUrbanDiscoveries();
    this._checkTierUps();

    // 5) 市民请愿触发
    if (!this.pendingEvent && this.stats.population >= 45) {
      this.eventCooldown -= 1;
      if (this.eventCooldown <= 0) {
        const pick = CITY_EVENTS[Math.floor(this.rng() * CITY_EVENTS.length)];
        this.pendingEvent = pick;
        this.events.push({ type: 'eventNotice', id: pick.id, title: pick.title });
      }
    }
  }

  _checkTierUps() {
    while (this.mayorTier < MAYOR_TIERS.length) {
      const next = MAYOR_TIERS[this.mayorTier]; // tier = index + 1
      if (!next) break;
      const popOk = this.stats.population >= next.popReq;
      const happyOk = this.stats.happiness >= next.happyReq;
      const reqOk = !next.facilityReq || next.facilityReq.every((id) => (this.stats.counts[id] || 0) >= 1);
      const anyOk = !next.anyFacilityReq || next.anyFacilityReq.some((id) => (this.stats.counts[id] || 0) >= 1);
      if (popOk && happyOk && reqOk && anyOk) {
        this.mayorTier = next.tier;
        this.cash += next.grant;
        this.totalEarned += next.grant;
        const [hx, hy] = this.stats.cityHallPos;
        this.events.push({
          type: 'tierUp',
          tier: next.tier,
          title: next.title,
          grant: next.grant,
          hallX: hx,
          hallY: hy,
        });
      } else {
        break;
      }
    }
  }

  // ============ 道路车流与公园市民动画 ============

  _syncAmbientEntities() {
    const wantCars = Math.min(22, Math.max(0, Math.floor(this._roadIndices.length * 0.7)));
    while (this.cars.length > wantCars) this.cars.pop();
    while (this.cars.length < wantCars && this._roadIndices.length >= 2) {
      const idx = this._roadIndices[Math.floor(this.rng() * this._roadIndices.length)];
      const gx = idx % GRID_SIZE;
      const gy = (idx - gx) / GRID_SIZE;
      const next = this._pickNextRoad(gx, gy, -1, -1);
      if (!next) break;
      this.cars.push({
        fromX: gx,
        fromY: gy,
        toX: next[0],
        toY: next[1],
        x: gx,
        y: gy,
        t: this.rng(),
        speed: 0.75 + this.rng() * 0.55,
        color: CAR_COLORS[Math.floor(this.rng() * CAR_COLORS.length)],
        isBus: (this.stats.counts.bus_stop || 0) > 0 && this.rng() < 0.25,
      });
    }

    // 区域高速路来往车流（始终流动，赋予画面持久城市生机）
    const wantHwCars = 10;
    while (this.highwayCars.length < wantHwCars) {
      const dir = this.highwayCars.length % 2 === 0 ? 1 : -1;
      this.highwayCars.push({
        lane: dir > 0 ? -1.48 : -2.02,
        pos: -3 + this.rng() * 18,
        dir,
        speed: 1.55 + this.rng() * 0.9,
        color: CAR_COLORS[Math.floor(this.rng() * CAR_COLORS.length)],
      });
    }

    const wantWalkers = Math.min(16, Math.max(0, this._parkIndices.length * 3 + Math.floor(this.stats.population / 90)));
    while (this.walkers.length > wantWalkers) this.walkers.pop();
    const anchors = this._parkIndices.length ? this._parkIndices : this._roadIndices;
    while (this.walkers.length < wantWalkers && anchors.length > 0) {
      const idx = anchors[Math.floor(this.rng() * anchors.length)];
      const gx = idx % GRID_SIZE;
      const gy = (idx - gx) / GRID_SIZE;
      this.walkers.push({
        ax: gx,
        ay: gy,
        x: gx + (this.rng() - 0.5) * 0.5,
        y: gy + (this.rng() - 0.5) * 0.5,
        phase: this.rng() * Math.PI * 2,
        speed: 1.2 + this.rng() * 0.8,
        color: WALKER_COLORS[Math.floor(this.rng() * WALKER_COLORS.length)],
      });
    }
  }

  _pickNextRoad(gx, gy, prevX, prevY) {
    const opts = [];
    for (const [dx, dy] of DIRS) {
      const nb = this.tileAt(gx + dx, gy + dy);
      if (nb && nb.building && FACILITY_MAP[nb.building.id].isRoad) {
        opts.push([nb.x, nb.y]);
      }
    }
    if (!opts.length) return null;
    const forward = opts.filter(([nx, ny]) => nx !== prevX || ny !== prevY);
    const pool = forward.length ? forward : opts;
    return pool[Math.floor(this.rng() * pool.length)];
  }

  _stepEntities(dt) {
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      c.t += c.speed * dt;
      if (c.t >= 1) {
        c.t -= 1;
        const prevX = c.fromX;
        const prevY = c.fromY;
        c.fromX = c.toX;
        c.fromY = c.toY;
        const curTile = this.tileAt(c.fromX, c.fromY);
        if (!curTile || !curTile.building || !FACILITY_MAP[curTile.building.id].isRoad) {
          this.cars.splice(i, 1);
          continue;
        }
        const next = this._pickNextRoad(c.fromX, c.fromY, prevX, prevY);
        if (!next) {
          this.cars.splice(i, 1);
          continue;
        }
        c.toX = next[0];
        c.toY = next[1];
      }
      c.x = c.fromX + (c.toX - c.fromX) * c.t;
      c.y = c.fromY + (c.toY - c.fromY) * c.t;
    }

    for (const hw of this.highwayCars) {
      hw.pos += hw.dir * hw.speed * dt;
      if (hw.dir > 0 && hw.pos > 15.5) hw.pos = -3.5;
      else if (hw.dir < 0 && hw.pos < -3.5) hw.pos = 15.5;
    }

    for (const w of this.walkers) {
      w.phase += w.speed * dt;
      w.x = w.ax + Math.cos(w.phase) * 0.28;
      w.y = w.ay + Math.sin(w.phase * 1.3) * 0.24;
    }
  }

  // ============ 无头 AI 市长（供 scripts/simulate.mjs 进行长期平衡性与稳定性模拟） ============

  stepBot() {
    // 1) 处理待领取任务与市民请愿
    for (const q of this.getQuestStates()) {
      if (q.canClaim) this.claimQuest(q.id);
    }
    if (this.pendingEvent) {
      this.resolveEvent(this.cash >= 600 ? 'A' : 'B');
    }

    // 2) 找到可用空地（仅限已解锁领土，优先邻近道路，或延伸道路）
    const roadAdjEmpty = [];
    const anyEmpty = [];
    for (const t of this.grid) {
      if (!t.unlocked || t.terrain === 'water' || t.building) continue;
      anyEmpty.push(t);
      if (this.isAdjacentToRoad(t.x, t.y)) roadAdjEmpty.push(t);
    }

    // 当可用空地趋紧且财政充裕时，主动扩建城市新领土！
    if (anyEmpty.length < 22 && this.cash >= 1300) {
      const nextExp = this.getExpandableSectors({ adjacentOnly: true }).find((e) => e.ok);
      if (nextExp) return this.expandSector(nextExp.def.sx, nextExp.def.sy).ok;
    }
    if (!anyEmpty.length) return false;

    const pickBest = (list, preferWater = false) => {
      if (!list.length) return null;
      if (preferWater) {
        const w = list.filter((t) => this.isAdjacentToWater(t.x, t.y));
        if (w.length) return w[Math.floor(this.rng() * w.length)];
      }
      return list[Math.floor(this.rng() * list.length)];
    };

    // 3) 水电紧缺优先补水电
    if (this.stats.powerDemand + 18 >= this.stats.powerSupply) {
      const id =
        this.mayorTier >= 3 && this.cash >= 880
          ? 'fusion_dome'
          : this.mayorTier >= 2 && this.cash >= 460
            ? 'solar_plant'
            : this.cash >= 280
              ? 'substation'
              : 'wind_turbine';
      const t = pickBest(anyEmpty);
      if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
    }
    if (this.stats.waterDemand + 18 >= this.stats.waterSupply) {
      const id =
        this.mayorTier >= 2 && this.cash >= 720
          ? 'water_plant'
          : this.cash >= 420
            ? 'water_pump'
            : 'water_tower';
      const t = pickBest(anyEmpty, id === 'water_pump' || id === 'water_plant');
      if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
    }

    // 4) 道路延伸（保证充足临路地块）
    if (roadAdjEmpty.length < 4) {
      const roadNext = anyEmpty.filter((t) => this.isAdjacentToRoad(t.x, t.y));
      const t = pickBest(roadNext.length ? roadNext : anyEmpty);
      const id = this.cash >= 260 ? 'avenue' : 'road';
      if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
    }

    // 5) 关键公共服务与地标（驱动市长晋升）
    const svcPlan = [
      ['fire_station', 1, 1],
      ['park', 1, 2],
      ['police_station', 1, 1],
      ['school', 1, 1],
      ['plaza', 1, 1],
      ['aquarium', 1, 1],
      ['bus_stop', 2, 1],
      ['hospital', 2, 1],
      ['water_park', 2, 1],
      ['sports_arena', 2, 1],
      ['grand_hotel', 2, 1],
      ['university', 3, 1],
      ['stadium', 3, 1],
      ['central_park', 3, 1],
      ['tower', 3, 1],
    ];
    for (const [id, tier, minCount] of svcPlan) {
      if (this.mayorTier >= tier && (this.stats.counts[id] || 0) < minCount) {
        const t = pickBest(FACILITY_MAP[id].needsRoad ? roadAdjEmpty : anyEmpty);
        if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
      }
    }

    // 6) 按 R / C / I 需求修建住宅、泳池别墅、商业、产业
    const r = (this.stats.counts.residential || 0) + (this.stats.counts.villa || 0);
    const c = this.stats.counts.commercial || 0;
    const ind = this.stats.counts.industrial || 0;
    let zoneId = r >= 3 && (this.stats.counts.villa || 0) < Math.floor(r / 3) ? 'villa' : 'residential';
    if (r >= 2 && c < Math.max(1, Math.floor(r * 0.6))) zoneId = 'commercial';
    else if (r >= 2 && ind < Math.max(1, Math.floor(r * 0.45))) zoneId = 'industrial';

    const spot = pickBest(roadAdjEmpty);
    if (spot && this.canBuild(spot.x, spot.y, zoneId).ok) {
      return this.build(spot.x, spot.y, zoneId).ok;
    }

    // 7) 扩建道路网
    const ext = pickBest(roadAdjEmpty);
    if (ext && this.canBuild(ext.x, ext.y, 'road').ok) {
      return this.build(ext.x, ext.y, 'road').ok;
    }
    return false;
  }
}
