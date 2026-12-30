// 《理想之城 · POCKET MAYOR》纯逻辑城市模拟引擎（中心 16×16 起步可四向扩建至 48×48 = 2,304 格 / 36 行政区、跨河桥、高架/地下轨交、列车车流与存档自动迁移）
import {
  BASE_GRID_SIZE,
  CORE_OFFSET,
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
  getFacilityFootprint,
  WORLD_WONDER_IDS,
  LANDMARK_BUILD_IDS,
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
import {
  TACTICAL_UNIT_MAP,
  TACTICAL_UNIT_IDS,
  SAFE_CASH_FLOOR,
  SAFE_SUPPLIES_FLOOR,
  createEmptyArmy,
  normalizeArmy,
  getArmyPop,
  getArmyCount,
  getArmyUpkeep,
  getCityLeague,
  getAiRivalCities,
  summarizeCityDefense,
  computeCityCombatPower,
  generateCityId,
  generatePlayerToken,
  extractWarSnapshot,
} from './warfare.js';

const DIRS = [
  [0, -1, 1], // N
  [1, 0, 2],  // E
  [0, 1, 4],  // S
  [-1, 0, 8], // W
];

const CAR_COLORS = ['#DC2626', '#2563EB', '#F8FAFC', '#10B981', '#F97316', '#0284C7', '#64748B', '#8B5CF6'];
const SUV_COLORS = ['#1E3A8A', '#0F766E', '#B91C1C', '#334155', '#E2E8F0', '#D97706'];
const TRUCK_CARGO_COLORS = ['#F8FAFC', '#FEF3C7', '#DBEAFE', '#DCFCE7', '#FFE4E6'];
const BUS_LIVERIES = [
  { body: '#0284C7', stripe: '#F8FAFC', roof: '#E0F2FE' },
  { body: '#059669', stripe: '#ECFDF5', roof: '#D1FAE5' },
  { body: '#2563EB', stripe: '#DBEAFE', roof: '#F8FAFC' },
];
const WALKER_SHIRTS = ['#EF4444', '#3B82F6', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899', '#F97316', '#06B6D4', '#F8FAFC'];
const WALKER_PANTS = ['#1E293B', '#334155', '#1D4ED8', '#78350F', '#475569'];
const WALKER_SKINS = ['#FDE68A', '#FDBA74', '#E5B89B', '#C68642', '#F5D0B5'];
const WALKER_HAIRS = ['#0F172A', '#3B2314', '#78350F', '#92400E', '#1E293B'];

export function getTrackOverlays(tile) {
  if (!tile) return [];
  const list = [];
  if (tile.trackOverlay) list.push(tile.trackOverlay);
  if (tile.trackOverlay2) list.push(tile.trackOverlay2);
  return list;
}

export function getTrafficLightPoles(mask, isAvenue = false) {
  const m = mask || 0;
  const armCount = ((m & 1) ? 1 : 0) + ((m & 2) ? 1 : 0) + ((m & 4) ? 1 : 0) + ((m & 8) ? 1 : 0);
  if (armCount < 3) return [];
  const c = isAvenue ? 0.41 : 0.35;
  const arm = isAvenue ? 0.34 : 0.28;
  // 4-way crossroad (N|E|S|W): diagonal NE (EW) + SW (NS) cantilever mast-arms
  if (armCount === 4) {
    return [
      { ox: c, oy: -c, armX: 0, armY: arm, axis: 'ew' },
      { ox: -c, oy: c, armX: arm, armY: 0, axis: 'ns' },
    ];
  }
  // 3-way T-junctions: 2 inner sidewalk corners where stem meets crossbar
  if (!(m & 1)) {
    // Missing N (E|S|W): SE (EW) + SW (NS)
    return [
      { ox: c, oy: c, armX: 0, armY: -arm, axis: 'ew' },
      { ox: -c, oy: c, armX: arm, armY: 0, axis: 'ns' },
    ];
  }
  if (!(m & 4)) {
    // Missing S (N|E|W): NE (EW) + NW (NS)
    return [
      { ox: c, oy: -c, armX: 0, armY: arm, axis: 'ew' },
      { ox: -c, oy: -c, armX: arm, armY: 0, axis: 'ns' },
    ];
  }
  if (!(m & 2)) {
    // Missing E (N|S|W): NW (EW) + SW (NS)
    return [
      { ox: -c, oy: -c, armX: 0, armY: arm, axis: 'ew' },
      { ox: -c, oy: c, armX: arm, armY: 0, axis: 'ns' },
    ];
  }
  // Missing W (N|E|S): NE (EW) + SE (NS)
  return [
    { ox: c, oy: -c, armX: 0, armY: arm, axis: 'ew' },
    { ox: c, oy: c, armX: -arm, armY: 0, axis: 'ns' },
  ];
}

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
    this.signalTime = 0; // 红绿灯周期模拟时钟（秒），随游戏速度同步推进/暂停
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

    // 现代都市争霸攻防与全网对战状态（建城即建防、零永久毁城、休战护盾）
    this.warSupplies = 80;
    this.army = createEmptyArmy();
    this.garrison = createEmptyArmy();
    this.warProfile = {
      cityId: generateCityId(),
      playerToken: generatePlayerToken(),
      banner: '🏙',
      elo: 1000,
      wins: 0,
      losses: 0,
      defWins: 0,
      gloryMedals: 0,
      shieldUntil: 0,
      damagedTiles: [],
      clearedAiCities: [],
    };
    this.battleHistory = [];

    this.gridSize = MAX_GRID_SIZE;
    this.baseGridSize = BASE_GRID_SIZE;
    this.unlockedSectors = new Set(CORE_SECTOR_IDS);
    this.grid = [];
    this.waterKinds = null;
    this.fields = this._createEmptyFields();
    this.events = [];
    this.cars = [];
    this.highwayCars = [];
    this.trains = [];
    this.metros = [];
    this.walkers = [];
    this._roadIndices = [];
    this._walkableRoadIndices = [];
    this._railIndices = [];
    this._metroIndices = [];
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
      highwayTiles: 0,
      railTiles: 0,
      metroTiles: 0,
      bridgeTiles: 0,
      transitRidership: 0,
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
      minUnlockedX: CORE_OFFSET,
      minUnlockedY: CORE_OFFSET,
      maxUnlockedX: CORE_OFFSET + BASE_GRID_SIZE - 1,
      maxUnlockedY: CORE_OFFSET + BASE_GRID_SIZE - 1,
    };

    if (opts.savedCity) {
      this._loadFromSaved(opts.savedCity);
    } else {
      this._initFreshMap();
    }
    this._computeWaterKinds();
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
          occupiedBy: null,
          trackOverlay: null,
          trackOverlay2: null,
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

  _makeBuilding(id, level = 1, elevation = null) {
    const def = FACILITY_MAP[id];
    const elev = elevation !== null && elevation !== undefined ? elevation : def?.defaultElevation || 0;
    const [fw, fh] = getFacilityFootprint(def);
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
      trackMask: 0,
      elevation: elev,
      isBridge: false,
      isOverWater: false,
      footprint: [fw, fh],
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
    this.warSupplies = Number.isFinite(s.warSupplies) ? Math.max(0, Math.round(s.warSupplies)) : 80;
    this.army = normalizeArmy(s.army);
    this.garrison = normalizeArmy(s.garrison);
    const wp = s.warProfile && typeof s.warProfile === 'object' ? s.warProfile : {};
    this.warProfile = {
      cityId: typeof wp.cityId === 'string' && wp.cityId.length >= 4 ? wp.cityId : generateCityId(),
      playerToken: typeof wp.playerToken === 'string' && wp.playerToken.length >= 8 ? wp.playerToken : generatePlayerToken(),
      banner: typeof wp.banner === 'string' && wp.banner ? wp.banner : '🏙',
      elo: Number.isFinite(wp.elo) ? Math.max(400, Math.round(wp.elo)) : 1000,
      wins: Math.max(0, Math.floor(wp.wins || 0)),
      losses: Math.max(0, Math.floor(wp.losses || 0)),
      defWins: Math.max(0, Math.floor(wp.defWins || 0)),
      gloryMedals: Math.max(0, Math.floor(wp.gloryMedals || 0)),
      shieldUntil: Number.isFinite(wp.shieldUntil) ? Math.max(0, Math.floor(wp.shieldUntil)) : 0,
      damagedTiles: Array.isArray(wp.damagedTiles) ? wp.damagedTiles.slice(0, 80) : [],
      clearedAiCities: Array.isArray(wp.clearedAiCities) ? Array.from(new Set(wp.clearedAiCities.map(String))) : [],
    };
    this.battleHistory = Array.isArray(s.battleHistory) ? s.battleHistory.slice(0, 25) : [];

    // 自动识别并无损迁移旧版 20×20 存档至新版 48×48 中心 16×16 核心区！
    const isLegacy20 = !s.gridSize || s.gridSize <= 20;
    const shift = isLegacy20 ? CORE_OFFSET : 0;

    this.unlockedSectors = new Set(CORE_SECTOR_IDS);
    if (!isLegacy20 && Array.isArray(s.unlockedSectors)) {
      for (const sid of s.unlockedSectors) {
        if (LAND_SECTOR_BY_ID[sid] || CORE_SECTOR_IDS.includes(sid)) {
          this.unlockedSectors.add(sid);
        }
      }
    } else if (isLegacy20 && Array.isArray(s.unlockedSectors)) {
      // 将旧版已扩建的 4×4 外环地块自动映射到新版 48×48 对应的邻接 8×8 行政区
      for (const sid of s.unlockedSectors) {
        const [osx, osy] = String(sid).split(',').map(Number);
        if (!Number.isFinite(osx) || !Number.isFinite(osy)) continue;
        if (osx >= 3 || osy >= 3) {
          const mx = clamp(osx * 4 + 2 + shift, 0, MAX_GRID_SIZE - 1);
          const my = clamp(osy * 4 + 2 + shift, 0, MAX_GRID_SIZE - 1);
          const nsid = `${Math.floor(mx / SECTOR_SIZE)},${Math.floor(my / SECTOR_SIZE)}`;
          if (LAND_SECTOR_BY_ID[nsid] || CORE_SECTOR_IDS.includes(nsid)) {
            this.unlockedSectors.add(nsid);
          }
        }
      }
    }

    // 预扫描迁移建筑坐标，确保任何落入核心区外的旧建筑所属 8×8 行政区均自动解锁不丢建筑
    if (isLegacy20 && Array.isArray(s.buildings)) {
      for (const item of s.buildings) {
        if (!item || !FACILITY_MAP[item.id]) continue;
        const nx = Math.floor(item.x) + shift;
        const ny = Math.floor(item.y) + shift;
        if (nx >= 0 && ny >= 0 && nx < MAX_GRID_SIZE && ny < MAX_GRID_SIZE) {
          const nsid = `${Math.floor(nx / SECTOR_SIZE)},${Math.floor(ny / SECTOR_SIZE)}`;
          if (LAND_SECTOR_BY_ID[nsid] || CORE_SECTOR_IDS.includes(nsid)) {
            this.unlockedSectors.add(nsid);
          }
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
          occupiedBy: null,
          trackOverlay: null,
          trackOverlay2: null,
        });
      }
    }
    let hasHall = false;
    if (Array.isArray(s.buildings)) {
      for (const item of s.buildings) {
        if (!item || !FACILITY_MAP[item.id]) continue;
        const def = FACILITY_MAP[item.id];
        const [fw, fh] = getFacilityFootprint(def);
        const nx = Math.floor(item.x) + shift;
        const ny = Math.floor(item.y) + shift;
        const t = this.tileAt(nx, ny);
        if (!t || !t.unlocked) continue;
        // Validate full footprint for multi-tile buildings and water allowance
        let footprintOk = true;
        let hasWaterCell = false;
        for (let dy = 0; dy < fh && footprintOk; dy++) {
          for (let dx = 0; dx < fw; dx++) {
            const ft = this.tileAt(nx + dx, ny + dy);
            if (!ft || !ft.unlocked || ft.building || ft.occupiedBy) {
              footprintOk = false;
              break;
            }
            if (ft.terrain === 'water') {
              hasWaterCell = true;
              if (!def.canBridgeWater && !def.canBuildOnWater) {
                footprintOk = false;
                break;
              }
            }
          }
        }
        if (!footprintOk) continue;
        const elev = Number.isFinite(item.elevation) ? item.elevation : def.defaultElevation || 0;
        const b = this._makeBuilding(item.id, clamp(Math.floor(item.level || 1), 1, 3), elev);
        b.pop = Math.max(0, Number(item.pop) || 0);
        b.jobs = Math.max(0, Number(item.jobs) || 0);
        b.growth = clamp(Number(item.growth) || 0, 0, 100);
        b.ecoFilter = !!item.ecoFilter;
        b.isBridge = !!(def.canBridgeWater && (t.terrain === 'water' || item.isBridge));
        b.isOverWater = !!(def.canBuildOnWater && (hasWaterCell || item.isOverWater));
        t.building = b;
        if (fw > 1 || fh > 1) {
          for (let dy = 0; dy < fh; dy++) {
            for (let dx = 0; dx < fw; dx++) {
              if (dx === 0 && dy === 0) continue;
              const ft = this.tileAt(nx + dx, ny + dy);
              if (ft) ft.occupiedBy = { x: nx, y: ny };
            }
          }
        }
        if (!this.unlockedKnowledge.includes(item.id) && CITY_KNOWLEDGE[item.id]) {
          this.unlockedKnowledge.push(item.id);
        }
        if (item.id === 'city_hall') hasHall = true;
      }
    }
    if (Array.isArray(s.trackOverlays)) {
      for (const ov of s.trackOverlays) {
        if (!ov || !FACILITY_MAP[ov.id]) continue;
        const nx = Math.floor(ov.x) + shift;
        const ny = Math.floor(ov.y) + shift;
        const t = this.tileAt(nx, ny);
        if (!t || !t.unlocked) continue;
        const def = FACILITY_MAP[ov.id];
        const elev = Number.isFinite(ov.elevation) ? ov.elevation : def.defaultElevation ?? 0;
        const tb = this._makeBuilding(ov.id, 1, elev);
        tb.isBridge = t.terrain === 'water' || !!ov.isBridge;
        if (!t.trackOverlay || t.trackOverlay.id === tb.id) {
          t.trackOverlay = tb;
        } else if (!t.trackOverlay2 || t.trackOverlay2.id === tb.id) {
          t.trackOverlay2 = tb;
        }
      }
    }
    if (!hasHall) {
      const [hx, hy] = this.mapDef.cityHallPos;
      this.tileAt(hx, hy).building = this._makeBuilding('city_hall', 1);
    }
  }

  exportState() {
    const buildings = [];
    const trackOverlays = [];
    for (const t of this.grid) {
      if (t.building) {
        buildings.push({
          x: t.x,
          y: t.y,
          id: t.building.id,
          level: t.building.level,
          pop: Math.round(t.building.pop),
          jobs: Math.round(t.building.jobs),
          growth: Math.round(t.building.growth),
          ecoFilter: !!t.building.ecoFilter,
          elevation: t.building.elevation || 0,
          isBridge: !!t.building.isBridge,
          isOverWater: !!t.building.isOverWater,
        });
      }
      for (const ov of getTrackOverlays(t)) {
        trackOverlays.push({
          x: t.x,
          y: t.y,
          id: ov.id,
          elevation: Number.isFinite(ov.elevation) ? ov.elevation : 0,
          isBridge: !!ov.isBridge,
        });
      }
    }
    return {
      gridSize: MAX_GRID_SIZE,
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
      warSupplies: Math.round(this.warSupplies || 0),
      army: { ...this.army },
      garrison: { ...this.garrison },
      warProfile: {
        ...this.warProfile,
        damagedTiles: Array.isArray(this.warProfile.damagedTiles) ? this.warProfile.damagedTiles.slice(0, 80) : [],
      },
      battleHistory: Array.isArray(this.battleHistory) ? this.battleHistory.slice(0, 25) : [],
      unlockedSectors: Array.from(this.unlockedSectors).sort(),
      buildings,
      trackOverlays,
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

  getDistrictStats(sx, sy) {
    const def = this.getSectorDef(sx, sy);
    if (!def) return null;
    const terrainSummary = this.getSectorStats(sx, sy);
    let population = 0;
    let jobs = 0;
    let buildingCount = 0;
    let roadCount = 0;
    let trackCount = 0;
    let happySum = 0;
    let valSum = 0;
    let polSum = 0;
    let tileCount = 0;
    for (let y = def.y0; y <= def.y1; y++) {
      for (let x = def.x0; x <= def.x1; x++) {
        const t = this.tileAt(x, y);
        if (!t) continue;
        tileCount += 1;
        happySum += this.fields.happiness[t.idx] || 64;
        valSum += this.fields.landValue[t.idx] || 55;
        polSum += this.fields.pollution[t.idx] || 0;
        if (t.building) {
          const d = FACILITY_MAP[t.building.id];
          if (d?.isRoad) roadCount += 1;
          else if (d?.isTrack) trackCount += 1;
          else buildingCount += 1;
          population += Math.round(t.building.pop || 0);
          jobs += Math.round(t.building.jobs || 0);
        }
        trackCount += getTrackOverlays(t).length;
      }
    }
    return {
      def,
      unlocked: this.isSectorUnlocked(sx, sy),
      adjacent: this.isSectorAdjacentToUnlocked(sx, sy),
      terrainSummary,
      population,
      jobs,
      buildingCount,
      roadCount,
      trackCount,
      avgHappiness: tileCount ? Math.round(happySum / tileCount) : 70,
      avgLandValue: tileCount ? Math.round(valSum / tileCount) : 55,
      avgPollution: tileCount ? Number((polSum / tileCount).toFixed(1)) : 0,
    };
  }

  getUnlockedBounds() {
    let minX = MAX_GRID_SIZE - 1;
    let minY = MAX_GRID_SIZE - 1;
    let maxX = 0;
    let maxY = 0;
    for (const sid of this.unlockedSectors) {
      const [sxStr, syStr] = sid.split(',');
      const sx = Number(sxStr);
      const sy = Number(syStr);
      if (Number.isFinite(sx)) {
        minX = Math.min(minX, sx * SECTOR_SIZE);
        maxX = Math.max(maxX, (sx + 1) * SECTOR_SIZE - 1);
      }
      if (Number.isFinite(sy)) {
        minY = Math.min(minY, sy * SECTOR_SIZE);
        maxY = Math.max(maxY, (sy + 1) * SECTOR_SIZE - 1);
      }
    }
    if (minX > maxX || minY > maxY) {
      return {
        minX: CORE_OFFSET,
        minY: CORE_OFFSET,
        maxX: CORE_OFFSET + BASE_GRID_SIZE - 1,
        maxY: CORE_OFFSET + BASE_GRID_SIZE - 1,
      };
    }
    return { minX, minY, maxX, maxY };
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

  resolveBuildingTile(x, y) {
    const t = this.tileAt(x, y);
    if (!t) return null;
    if (t.building) return t;
    if (t.occupiedBy) {
      const root = this.tileAt(t.occupiedBy.x, t.occupiedBy.y);
      if (root && root.building) return root;
    }
    return null;
  }

  getFootprintCells(x, y, facilityIdOrDef) {
    const [w, h] = getFacilityFootprint(facilityIdOrDef);
    const cells = [];
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        cells.push({ x: x + dx, y: y + dy });
      }
    }
    return cells;
  }

  getFootprintCenter(x, y, facilityIdOrDef) {
    const [w, h] = getFacilityFootprint(facilityIdOrDef);
    return [x + (w - 1) * 0.5, y + (h - 1) * 0.5];
  }

  _computeWaterKinds() {
    const N = MAX_GRID_SIZE;
    const total = N * N;
    const isWaterGrid = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
      const t = this.grid[i];
      if (t && t.terrain === 'water') isWaterGrid[i] = 1;
    }

    const isOobOcean = (x, y) => y >= N || (x >= N && y >= 18);
    const isWaterAt = (x, y) => {
      if (x < 0 || y < 0 || x >= N || y >= N) return isOobOcean(x, y);
      return isWaterGrid[y * N + x] === 1;
    };

    const compId = new Int32Array(total).fill(-1);
    const compIsLagoon = [];
    let cid = 0;
    const queue = [];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        if (!isWaterGrid[idx] || compId[idx] !== -1) continue;
        let touchesEdge = false;
        let size = 0;
        queue.length = 0;
        queue.push(idx);
        compId[idx] = cid;
        for (let head = 0; head < queue.length; head++) {
          const cur = queue[head];
          const cx = cur % N;
          const cy = (cur - cx) / N;
          size += 1;
          if (cx === 0 || cy === 0 || cx === N - 1 || cy === N - 1) touchesEdge = true;
          for (const [dx, dy] of DIRS) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
            const nIdx = ny * N + nx;
            if (isWaterGrid[nIdx] && compId[nIdx] === -1) {
              compId[nIdx] = cid;
              queue.push(nIdx);
            }
          }
        }
        compIsLagoon.push(!touchesEdge && size <= 16);
        cid += 1;
      }
    }

    const kinds = new Array(total).fill(null);
    const isArchipelago = this.mapId === 'emerald_coast';
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        if (!isWaterGrid[idx]) continue;
        if (compIsLagoon[compId[idx]]) {
          kinds[idx] = 'lagoon';
        } else if (isArchipelago) {
          kinds[idx] = 'ocean';
        } else {
          const hasLandL = !isWaterAt(x - 1, y) || !isWaterAt(x - 2, y);
          const hasLandR = !isWaterAt(x + 1, y) || !isWaterAt(x + 2, y);
          if (hasLandL && hasLandR) {
            kinds[idx] = 'river';
          } else {
            let wCount5 = 0;
            for (let dy = -2; dy <= 2; dy++) {
              for (let dx = -2; dx <= 2; dx++) {
                if (isWaterAt(x + dx, y + dy)) wCount5 += 1;
              }
            }
            kinds[idx] = wCount5 >= 12 ? 'ocean' : 'river';
          }
        }
      }
    }
    this.waterKinds = kinds;
    return kinds;
  }

  getWaterKind(x, y) {
    if (x < 0 || y < 0 || x >= MAX_GRID_SIZE || y >= MAX_GRID_SIZE) return null;
    if (!this.waterKinds) this._computeWaterKinds();
    return this.waterKinds[y * MAX_GRID_SIZE + x] || null;
  }

  getFootprintBiomeInfo(x, y, w = 1, h = 1) {
    let waterCount = 0;
    let onOcean = false;
    let adjOcean = false;
    let onRiver = false;
    let adjRiver = false;
    let onLagoon = false;
    let adjLagoon = false;
    let onSand = false;
    let adjSand = false;
    let onHill = false;
    let adjHill = false;
    let adjParkland = false;
    let adjLakeBuilding = false;
    const total = w * h;

    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const cx = x + dx;
        const cy = y + dy;
        const t = this.tileAt(cx, cy);
        if (t) {
          if (t.terrain === 'water') {
            waterCount += 1;
            const wk = this.getWaterKind(cx, cy);
            if (wk === 'ocean') onOcean = true;
            else if (wk === 'river') onRiver = true;
            else if (wk === 'lagoon') onLagoon = true;
          } else if (t.terrain === 'sand') {
            onSand = true;
          } else if (t.terrain === 'hill') {
            onHill = true;
          }
        }
        for (const [nx, ny] of DIRS) {
          const ox = cx + nx;
          const oy = cy + ny;
          if (ox >= x && ox < x + w && oy >= y && oy < y + h) continue;
          const nb = this.tileAt(ox, oy);
          if (!nb) continue;
          if (nb.terrain === 'water') {
            const wk = this.getWaterKind(ox, oy);
            if (wk === 'ocean') adjOcean = true;
            else if (wk === 'river') adjRiver = true;
            else if (wk === 'lagoon') adjLagoon = true;
          } else if (nb.terrain === 'sand') {
            adjSand = true;
          } else if (nb.terrain === 'hill') {
            adjHill = true;
          }
          const nbRoot = this.resolveBuildingTile(ox, oy);
          const nbId = nbRoot && nbRoot.building ? nbRoot.building.id : null;
          if (nbId === 'park' || nbId === 'central_park' || nbId === 'lake_park') {
            adjParkland = true;
          }
          if (nbId === 'lake_park' || nbId === 'lake_palace') {
            adjLakeBuilding = true;
          }
        }
      }
    }

    const hasOcean = onOcean || adjOcean;
    const hasRiver = onRiver || adjRiver;
    const hasLagoon = onLagoon || adjLagoon;
    const hasSand = onSand || adjSand;
    const hasForestHill = onHill || adjHill;
    const hasWater = waterCount > 0 || adjOcean || adjRiver || adjLagoon;

    return {
      onWater: waterCount > 0,
      allWater: waterCount === total,
      waterCount,
      hasWater,
      onOcean,
      adjOcean,
      hasOcean,
      onRiver,
      adjRiver,
      hasRiver,
      onLagoon,
      adjLagoon,
      hasLagoon,
      onSand,
      adjSand,
      hasSand,
      onHill,
      adjHill,
      hasForestHill,
      adjParkland,
      hasParkland: adjParkland,
      adjLakeBuilding,
      hasWaterway: hasRiver || hasLagoon || adjLakeBuilding,
    };
  }

  getResortBiomeMatch(x, y, facilityIdOrDef) {
    const def = typeof facilityIdOrDef === 'string' ? FACILITY_MAP[facilityIdOrDef] : facilityIdOrDef;
    if (!def || !def.resortBiome) return null;
    const [fw, fh] = getFacilityFootprint(def);
    const bio = this.getFootprintBiomeInfo(x, y, fw, fh);

    if (def.resortBiome === 'ocean') {
      if (bio.hasOcean) {
        return {
          ok: true,
          tier: 'prime',
          mult: 1.35,
          bonusPct: 35,
          landValueBonus: 16,
          shortTag: '🌊海滨+35%',
          label: '🌊 黄金海岸海景 +35%文旅 · +16地价',
          bio,
        };
      }
      if (bio.hasSand || bio.hasLagoon) {
        return {
          ok: true,
          tier: 'secondary',
          mult: 1.22,
          bonusPct: 22,
          landValueBonus: 12,
          shortTag: '🏖湾滩+22%',
          label: '🏖 碧湾沙滩泻湖 +22%文旅 · +12地价',
          bio,
        };
      }
      return {
        ok: false,
        tier: 'none',
        mult: 1.0,
        bonusPct: 0,
        landValueBonus: 0,
        reason: '海滨度假村需建于大海、沙滩或内湾泻湖岸边/水面上',
        bio,
      };
    }

    if (def.resortBiome === 'river') {
      if (bio.hasRiver) {
        return {
          ok: true,
          tier: 'prime',
          mult: 1.35,
          bonusPct: 35,
          landValueBonus: 16,
          shortTag: '🛶临河+35%',
          label: '🛶 黄金河岸水景 +35%文旅 · +16地价',
          bio,
        };
      }
      if (bio.hasLagoon || bio.adjLakeBuilding) {
        return {
          ok: true,
          tier: 'secondary',
          mult: 1.2,
          bonusPct: 20,
          landValueBonus: 12,
          shortTag: '💧水畔+20%',
          label: '💧 湖湾水道联动 +20%文旅 · +12地价',
          bio,
        };
      }
      return {
        ok: false,
        tier: 'none',
        mult: 1.0,
        bonusPct: 0,
        landValueBonus: 0,
        reason: '河畔度假村需建于天然河道、内湾泻湖或湖园水畔',
        bio,
      };
    }

    if (def.resortBiome === 'forest') {
      if (bio.hasForestHill) {
        return {
          ok: true,
          tier: 'prime',
          mult: 1.35,
          bonusPct: 35,
          landValueBonus: 16,
          shortTag: '🌲松林+35%',
          label: '🌲 天然松林秘境 +35%文旅 · +16地价',
          bio,
        };
      }
      if (bio.hasParkland) {
        return {
          ok: true,
          tier: 'secondary',
          mult: 1.2,
          bonusPct: 20,
          landValueBonus: 12,
          shortTag: '🌿绿带+20%',
          label: '🌿 公园生态绿带 +20%文旅 · +12地价',
          bio,
        };
      }
      return {
        ok: false,
        tier: 'none',
        mult: 1.0,
        bonusPct: 0,
        landValueBonus: 0,
        reason: '森林度假村需建于天然松林山坡或公园/植物园生态绿带旁',
        bio,
      };
    }

    return null;
  }

  isFootprintTouchingWater(x, y, w = 1, h = 1) {
    let waterCount = 0;
    let adjWater = false;
    const total = w * h;
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const cx = x + dx;
        const cy = y + dy;
        const t = this.tileAt(cx, cy);
        if (t && t.terrain === 'water') {
          waterCount += 1;
        }
        for (const [nx, ny] of DIRS) {
          const ox = cx + nx;
          const oy = cy + ny;
          if (ox >= x && ox < x + w && oy >= y && oy < y + h) continue;
          const nb = this.tileAt(ox, oy);
          if (nb && nb.terrain === 'water') adjWater = true;
        }
      }
    }
    return {
      onWater: waterCount > 0,
      allWater: waterCount === total,
      adjWater,
      waterCount,
      hasWater: waterCount > 0 || adjWater,
    };
  }

  isAdjacentToWater(x, y, w = 1, h = 1) {
    if (w > 1 || h > 1) {
      return this.isFootprintTouchingWater(x, y, w, h).hasWater;
    }
    const self = this.tileAt(x, y);
    if (self && self.terrain === 'water') return true;
    for (const [dx, dy] of DIRS) {
      const n = this.tileAt(x + dx, y + dy);
      if (n && n.terrain === 'water') return true;
    }
    return false;
  }

  isAdjacentToRoad(x, y, w = 1, h = 1) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const cx = x + dx;
        const cy = y + dy;
        for (const [nx, ny] of DIRS) {
          const ox = cx + nx;
          const oy = cy + ny;
          if (ox >= x && ox < x + w && oy >= y && oy < y + h) continue;
          const n = this.tileAt(ox, oy);
          if (n && n.building && (FACILITY_MAP[n.building.id].isRoad || FACILITY_MAP[n.building.id].actsAsRoad || n.building.id === 'city_hall')) {
            return true;
          }
        }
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

  canBuild(x, y, facilityId, opts = {}) {
    const def = FACILITY_MAP[facilityId];
    if (!def) return { ok: false, reason: '未知设施' };
    const [fw, fh] = getFacilityFootprint(def);
    const isMulti = fw > 1 || fh > 1;

    if (isMulti) {
      const cells = [];
      let outOfBounds = false;
      let hasLocked = false;
      let hasOccupied = false;
      let hasBadWater = false;
      let waterCount = 0;

      for (let dy = 0; dy < fh; dy++) {
        for (let dx = 0; dx < fw; dx++) {
          const cx = x + dx;
          const cy = y + dy;
          const ft = this.tileAt(cx, cy);
          let cellOk = true;
          let cellReason = '';
          if (!ft) {
            outOfBounds = true;
            cellOk = false;
            cellReason = '超出城市范围';
          } else if (!ft.unlocked) {
            hasLocked = true;
            cellOk = false;
            cellReason = '未解锁领土';
          } else if (ft.building || ft.occupiedBy || getTrackOverlays(ft).length > 0) {
            hasOccupied = true;
            cellOk = false;
            cellReason = '已有建筑或轨交';
          } else if (ft.terrain === 'water') {
            waterCount += 1;
            if (!def.canBuildOnWater) {
              hasBadWater = true;
              cellOk = false;
              cellReason = '不可建于水域';
            }
          }
          cells.push({ x: cx, y: cy, ok: cellOk, reason: cellReason, isWater: !!(ft && ft.terrain === 'water') });
        }
      }

      if (outOfBounds) return { ok: false, reason: '超出城市范围', footprint: [fw, fh], cells };
      if (hasLocked) return { ok: false, reason: `该 ${fw}×${fh} 区域包含未扩建地块，请先扩建领土`, footprint: [fw, fh], cells };
      if (hasBadWater) return { ok: false, reason: '水域不可直接建造该建筑', footprint: [fw, fh], cells };
      if (hasOccupied) return { ok: false, reason: `该 ${fw}×${fh} 区域内已有建筑，请先拆除`, footprint: [fw, fh], cells };
      let biomeMatch = null;
      if (def.resortBiome) {
        biomeMatch = this.getResortBiomeMatch(x, y, def);
        if (!biomeMatch || !biomeMatch.ok) {
          return {
            ok: false,
            reason: biomeMatch?.reason || '需建造在对应的自然地貌旁',
            footprint: [fw, fh],
            cells,
            resortBiome: def.resortBiome,
            biomeTier: 'none',
            biomeBonusPct: 0,
          };
        }
      }
      if (def.tier > this.mayorTier) {
        return { ok: false, reason: this.getTierUnlockHint(def.tier), footprint: [fw, fh], cells };
      }
      if (def.unique) {
        const exists = this.grid.some((t) => t.building && t.building.id === facilityId);
        if (exists) return { ok: false, reason: `${def.name} 全城仅可建 1 座`, footprint: [fw, fh], cells };
      }
      const cost = def.cost;
      if (this.cash < cost) {
        return { ok: false, reason: `资金不足（需要 $${cost}）`, cost, footprint: [fw, fh], cells };
      }
      const waterInfo = this.isFootprintTouchingWater(x, y, fw, fh);
      return {
        ok: true,
        cost,
        footprint: [fw, fh],
        cells,
        waterfrontBonus: waterInfo.hasWater,
        isOverWater: waterCount > 0,
        waterCount,
        resortBiome: def.resortBiome || null,
        biomeTier: biomeMatch ? biomeMatch.tier : null,
        biomeBonusPct: biomeMatch ? biomeMatch.bonusPct : 0,
        biomeShortTag: biomeMatch ? biomeMatch.shortTag : '',
        isBridge: false,
        elevation: 0,
        useTrackOverlay: false,
        promoteTrackToOverlay: false,
        updateTrackOverlayElevation: false,
        updateTrackOverlaySlot: null,
        isLevelCrossing: false,
      };
    }

    const tile = this.tileAt(x, y);
    if (!tile) return { ok: false, reason: '超出城市范围' };
    if (!tile.unlocked) return { ok: false, reason: '该地块尚未扩建解锁，请先扩建领土' };
    if (tile.occupiedBy) {
      return { ok: false, reason: '该地块已被大型建筑占用，请先拆除' };
    }

    const rawElevation = def.supportsElevation
      ? opts && Number.isFinite(opts.elevation)
        ? clamp(Math.round(opts.elevation), -10, 10)
        : def.defaultElevation || 0
      : 0;
    const isWaterTile = tile.terrain === 'water';
    const isBridge = isWaterTile && !!def.canBridgeWater;
    const isOverWater = isWaterTile && !def.canBridgeWater && !!def.canBuildOnWater;
    const elevation = isBridge && rawElevation < 0 ? 0 : rawElevation;
    if (isWaterTile && !def.canBridgeWater && !def.canBuildOnWater) {
      return { ok: false, reason: '水域不可直接建造（道路/轨交/滨水与湖景大建筑可建）' };
    }
    if (def.tier > this.mayorTier) {
      return { ok: false, reason: this.getTierUnlockHint(def.tier) };
    }
    if (def.unique) {
      const exists = this.grid.some((t) => t.building && t.building.id === facilityId);
      if (exists) return { ok: false, reason: `${def.name} 全城仅可建 1 座` };
    }

    let cost = def.cost + (isBridge ? def.bridgeSurcharge || 35 : 0);
    if (def.supportsElevation && elevation !== 0 && !isBridge) {
      cost += elevation > 0 ? 15 : 25; // 高架桥墩 +$15 / 地下隧道 +$25
    }

    let useTrackOverlay = false;
    let promoteTrackToOverlay = false;
    let updateTrackOverlayElevation = false;
    let updateTrackOverlaySlot = null;
    let isLevelCrossing = false;

    if (tile.building) {
      const curDef = FACILITY_MAP[tile.building.id];
      const overlays = getTrackOverlays(tile);
      // 1) 道路无缝升级：柏油路 -> 林荫道 / 城市高速；林荫道 -> 城市高速（保留全部既有轨交交叉层）
      if (tile.building.id === 'road' && (facilityId === 'avenue' || facilityId === 'highway')) {
        cost = Math.max(10, def.cost - FACILITY_MAP.road.cost) + (isBridge ? 10 : 0);
      } else if (tile.building.id === 'avenue' && facilityId === 'highway') {
        cost = Math.max(15, def.cost - FACILITY_MAP.avenue.cost);
      } else if (
        def.isGate &&
        (tile.building.id === 'road' || tile.building.id === 'avenue' || tile.building.id === 'defense_wall')
      ) {
        // 1.5) 装甲闸门可直接架设在现有柏油路/林荫道或合金防壁上，无缝保持道路连通并封锁敌军！
        cost = Math.max(30, def.cost - Math.round((curDef?.cost || 0) * 0.5));
      } else if (def.isTrack && curDef?.isRoad) {
        // 2) 轻轨/铁路跨越既有道路与高速：支持 0m 铁路平交道口、+10m 高架上跨与 -10m 地下隧道下穿，并支持同格双轨叠加！
        const matchingSlot =
          tile.trackOverlay?.id === facilityId
            ? 'trackOverlay'
            : tile.trackOverlay2?.id === facilityId
              ? 'trackOverlay2'
              : null;
        if (matchingSlot) {
          if (isBridge && rawElevation < 0) {
            return { ok: false, reason: '跨河大桥段不可切换为地下隧道' };
          }
          if ((tile[matchingSlot].elevation || 0) === elevation) {
            return { ok: false, reason: '该地块已是相同设施' };
          }
          cost = 20;
          updateTrackOverlayElevation = true;
          updateTrackOverlaySlot = matchingSlot;
        } else if (
          (!tile.trackOverlay || !tile.trackOverlay2) &&
          !overlays.some((ov) => FACILITY_MAP[ov.id]?.trackType === def.trackType)
        ) {
          useTrackOverlay = true;
        } else {
          return { ok: false, reason: '该路段已有轨交交叉跨越' };
        }
        isLevelCrossing = (tile.building.elevation || 0) === 0 && elevation === 0;
      } else if (def.isRoad && curDef?.isTrack && !tile.trackOverlay2) {
        // 3) 允许在已建好的单层或双层轨道（0m 地面铁路 / +10m 高架轻轨 / -10m 地下隧道，含双轨立交）直接铺设道路连通！
        promoteTrackToOverlay = true;
        isLevelCrossing =
          elevation === 0 &&
          ((tile.building.elevation || 0) === 0 || overlays.some((ov) => (ov.elevation || 0) === 0));
      } else if (def.isTrack && curDef?.isTrack && def.trackType !== curDef.trackType) {
        // 4) 允许双向铁路与高架/地下轻轨交叉互通（平交或立体跨线）！
        const matchingSlot =
          tile.trackOverlay?.id === facilityId
            ? 'trackOverlay'
            : tile.trackOverlay2?.id === facilityId
              ? 'trackOverlay2'
              : null;
        if (matchingSlot) {
          if (isBridge && rawElevation < 0) {
            return { ok: false, reason: '跨河大桥段不可切换为地下隧道' };
          }
          if ((tile[matchingSlot].elevation || 0) === elevation) {
            return { ok: false, reason: '该地块已是相同设施' };
          }
          cost = 20;
          updateTrackOverlayElevation = true;
          updateTrackOverlaySlot = matchingSlot;
        } else if (
          (!tile.trackOverlay || !tile.trackOverlay2) &&
          !overlays.some((ov) => FACILITY_MAP[ov.id]?.trackType === def.trackType)
        ) {
          useTrackOverlay = true;
        } else {
          return { ok: false, reason: '该地块已有双轨交汇' };
        }
      } else if (tile.building.id === facilityId && (!def.supportsElevation || (tile.building.elevation || 0) === elevation)) {
        return { ok: false, reason: '该地块已是相同设施' };
      } else if (tile.building.id === facilityId && def.supportsElevation && (tile.building.elevation || 0) !== elevation) {
        // 允许对同类型轨道/高速原地调整标高（如地面变高架/隧道）
        if (isBridge && rawElevation < 0) {
          return { ok: false, reason: '跨河大桥段不可切换为地下隧道' };
        }
        cost = 20;
      } else {
        return { ok: false, reason: '地块已有建筑，请先拆除' };
      }
    }

    if (this.cash < cost) {
      return { ok: false, reason: `资金不足（需要 $${cost}）`, cost };
    }

    const waterfrontBonus = !!(def.waterfrontBonusGen && this.isAdjacentToWater(x, y));
    return {
      ok: true,
      cost,
      footprint: [1, 1],
      waterfrontBonus,
      isBridge,
      isOverWater,
      waterCount: isWaterTile ? 1 : 0,
      elevation,
      useTrackOverlay,
      promoteTrackToOverlay,
      updateTrackOverlayElevation,
      updateTrackOverlaySlot,
      isLevelCrossing,
    };
  }

  build(x, y, facilityId, opts = {}) {
    const check = this.canBuild(x, y, facilityId, opts);
    if (!check.ok) return { ok: false, reason: check.reason };

    const def = FACILITY_MAP[facilityId];
    const [fw, fh] = getFacilityFootprint(def);
    const tile = this.tileAt(x, y);
    this.cash -= check.cost;
    if (!check.updateTrackOverlayElevation) {
      this.totalBuilt += 1;
    }

    const popBefore = this.stats.population;
    const builtObj = this._makeBuilding(facilityId, 1, check.elevation);
    builtObj.isBridge = !!check.isBridge;
    builtObj.isOverWater = !!check.isOverWater;
    builtObj.footprint = [fw, fh];
    if (def.zone === 'R') builtObj.pop = def.popCap ? def.popCap[0] : 30;
    if (def.zone === 'C' || def.zone === 'I') builtObj.jobs = 12;

    if (check.updateTrackOverlayElevation && check.updateTrackOverlaySlot && tile[check.updateTrackOverlaySlot]) {
      tile[check.updateTrackOverlaySlot].elevation = check.elevation;
    } else if (check.useTrackOverlay) {
      if (!tile.trackOverlay) {
        tile.trackOverlay = builtObj;
      } else if (!tile.trackOverlay2) {
        tile.trackOverlay2 = builtObj;
      }
    } else {
      if (check.promoteTrackToOverlay && tile.building) {
        const promoted = [tile.building, ...getTrackOverlays(tile)];
        promoted.sort((a, b) => {
          const aGround = (a.elevation || 0) === 0 ? 0 : 1;
          const bGround = (b.elevation || 0) === 0 ? 0 : 1;
          return aGround - bGround;
        });
        tile.trackOverlay = promoted[0] || null;
        tile.trackOverlay2 = promoted[1] || null;
      }
      tile.building = builtObj;
      if (fw > 1 || fh > 1) {
        for (let dy = 0; dy < fh; dy++) {
          for (let dx = 0; dx < fw; dx++) {
            if (dx === 0 && dy === 0) continue;
            const ft = this.tileAt(x + dx, y + dy);
            if (ft) ft.occupiedBy = { x, y };
          }
        }
      }
    }

    const firstKnowledgeUnlock = this.unlockKnowledge(facilityId);
    this.recompute();
    this._syncAmbientEntities();
    const popDelta = Math.max(0, this.stats.population - popBefore);
    const style = BUILDING_STYLES[facilityId];
    const [cx, cy] = this.getFootprintCenter(x, y, def);
    this.events.push({
      type: 'build',
      x: cx,
      y: cy,
      anchorX: x,
      anchorY: y,
      footprint: [fw, fh],
      idx: tile.idx,
      facilityId,
      cost: check.cost,
      color: def.color,
      isRoad: !!(def.isRoad || def.isTrack),
      isTrack: !!def.isTrack,
      isBridge: !!check.isBridge,
      isOverWater: !!check.isOverWater,
      isLevelCrossing: !!check.isLevelCrossing,
      elevation: check.elevation || 0,
      popDelta,
      powerGen: def.powerGen || 0,
      waterGen: (def.waterGen || 0) + (check.waterfrontBonus && def.waterfrontBonusGen ? def.waterfrontBonusGen : 0),
      networkPulse: def.powerGen ? 'power' : def.waterGen ? 'water' : null,
      soundKind: style ? style.sound : null,
      firstKnowledgeUnlock,
    });
    if (builtObj.synergies && builtObj.synergies.length) {
      const synLabels = {
        '15min': '✨ 15分钟生活圈！',
        tod: '🚌 TOD 轨交赋能！',
        greenbelt: '🌳 绿肺隔离生效！',
        waterfront: builtObj.isOverWater ? '🌊 湖心水岸奇观！' : '🌊 滨水景观溢价！',
        innovation: '🔬 科创零碳转型！',
        resort_prime: '🌟 黄金生态秘境 +35%文旅！',
        resort_biome: '🌿 自然秘境度假加成！',
      };
      const topSyn = builtObj.synergies[0];
      if (synLabels[topSyn]) {
        this.events.push({ type: 'synergy', x: cx, y: cy, label: synLabels[topSyn], color: def.accent || '#34D399' });
      }
    }
    this._checkUrbanDiscoveries();
    this._checkTierUps();
    return {
      ok: true,
      tile,
      footprint: [fw, fh],
      cost: check.cost,
      waterfrontBonus: check.waterfrontBonus,
      isBridge: !!check.isBridge,
      isOverWater: !!check.isOverWater,
      isLevelCrossing: !!check.isLevelCrossing,
      elevation: check.elevation || 0,
      firstKnowledgeUnlock,
    };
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

  // 批量确认拖拽道路/高速/轨交走廊（支持直线/曲线 + 跨河架桥 + 高架/地下标高！）
  buildRoadLine(cells, facilityId = 'road', opts = {}) {
    if (!Array.isArray(cells) || !cells.length) return { ok: false, built: 0, cost: 0 };
    let built = 0;
    let totalCost = 0;
    for (const c of cells) {
      const res = this.build(c.x, c.y, facilityId, opts);
      if (res.ok) {
        built += 1;
        totalCost += res.cost || 0;
      }
    }
    return { ok: built > 0, built, cost: totalCost };
  }

  bulldoze(x, y) {
    const tile = this.tileAt(x, y);
    const overlays = getTrackOverlays(tile);
    const root = this.resolveBuildingTile(x, y);
    if (!tile || (!root && !overlays.length)) return { ok: false, reason: '该地块没有建筑' };
    // 若存在立体跨越轨交层，按自上而下顺序先拆除最高标高轨交，保留低层轨交与地面道路
    if (overlays.length > 0) {
      let removed = null;
      if (tile.trackOverlay && tile.trackOverlay2) {
        if ((tile.trackOverlay2.elevation || 0) >= (tile.trackOverlay.elevation || 0)) {
          removed = tile.trackOverlay2;
          tile.trackOverlay2 = null;
        } else {
          removed = tile.trackOverlay;
          tile.trackOverlay = tile.trackOverlay2;
          tile.trackOverlay2 = null;
        }
      } else if (tile.trackOverlay) {
        removed = tile.trackOverlay;
        tile.trackOverlay = null;
      } else {
        removed = tile.trackOverlay2;
        tile.trackOverlay2 = null;
      }
      const tDef = FACILITY_MAP[removed.id];
      const refund = Math.round((tDef?.cost || 60) * 0.5);
      this.cash += refund;
      this.recompute();
      this._syncAmbientEntities();
      this.events.push({ type: 'bulldoze', x, y, idx: tile.idx, refund, facilityId: tDef?.id || 'metro_track' });
      return { ok: true, refund };
    }
    const def = FACILITY_MAP[root.building.id];
    if (def.indestructible) return { ok: false, reason: `${def.name} 不可拆除` };

    const [fw, fh] = getFacilityFootprint(def);
    const [cx, cy] = this.getFootprintCenter(root.x, root.y, def);
    const refund = Math.round(def.cost * 0.5);
    root.building = null;
    if (fw > 1 || fh > 1) {
      for (let dy = 0; dy < fh; dy++) {
        for (let dx = 0; dx < fw; dx++) {
          const ft = this.tileAt(root.x + dx, root.y + dy);
          if (ft && ft.occupiedBy && ft.occupiedBy.x === root.x && ft.occupiedBy.y === root.y) {
            ft.occupiedBy = null;
          }
        }
      }
    }
    this.cash += refund;
    this.recompute();
    this._syncAmbientEntities();
    this.events.push({ type: 'bulldoze', x: cx, y: cy, idx: root.idx, refund, facilityId: def.id, footprint: [fw, fh] });
    return { ok: true, refund };
  }

  getUpgradeInfo(x, y) {
    const tile = this.resolveBuildingTile(x, y);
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
    if (def.upgradableDefense) {
      const idx = Math.max(0, Math.min(1, (b.level || 1) - 1));
      const cost = Array.isArray(def.upgradeCosts) ? def.upgradeCosts[idx] : b.level === 1 ? 260 : 520;
      const suppliesCost = Array.isArray(def.upgradeSupplies) ? def.upgradeSupplies[idx] : b.level === 1 ? 16 : 36;
      if (this.cash < cost) return { canUpgrade: false, cost, suppliesCost, reason: `资金不足（需 $${cost}）` };
      if ((this.warSupplies || 0) < suppliesCost) {
        return { canUpgrade: false, cost, suppliesCost, reason: `战略物资不足（需 ${suppliesCost} 物资）` };
      }
      return { canUpgrade: true, cost, suppliesCost, reason: '' };
    }
    return { canUpgrade: false, reason: '该设施无需升级' };
  }

  upgradeBuilding(x, y) {
    const tile = this.resolveBuildingTile(x, y);
    if (!tile) return { ok: false, reason: '无建筑' };
    const info = this.getUpgradeInfo(tile.x, tile.y);
    if (!info.canUpgrade) return { ok: false, reason: info.reason };
    const b = tile.building;
    if (info.upgradeToAvenue && b.id === 'road') {
      return this.build(tile.x, tile.y, 'avenue');
    }
    this.cash -= info.cost;
    if (info.suppliesCost > 0) {
      this.warSupplies = Math.max(0, (this.warSupplies || 0) - info.suppliesCost);
    }
    b.level += 1;
    b.growth = 0;
    const def = FACILITY_MAP[b.id];
    if (def.zone === 'R') b.pop = Math.max(b.pop, Math.round(def.popCap[b.level - 1] * 0.65));
    if (def.zone === 'C' || def.zone === 'I') {
      b.jobs = Math.max(b.jobs, Math.round(def.jobsCap[b.level - 1] * 0.65));
    }
    this.recompute();
    this._syncAmbientEntities();
    this.events.push({ type: 'upgrade', x, y, idx: tile.idx, level: b.level, cost: info.cost });
    this._checkUrbanDiscoveries();
    this._checkTierUps();
    return { ok: true, level: b.level, cost: info.cost, suppliesCost: info.suppliesCost || 0 };
  }

  // 直接调整已铺设轨道的标高（-10m 地下隧道 / 0m 地面线·平交道口 / +10m 高架桥），支持单层轨道、公铁平交道口与三层双轨立交！
  setTrackElevation(x, y, elevation, trackType = null) {
    const tile = this.tileAt(x, y);
    const overlays = getTrackOverlays(tile);
    if (!tile || (!tile.building && !overlays.length)) return { ok: false, reason: '该地块没有轨道' };
    const candidates = [tile.building, ...overlays].filter((obj) => {
      if (!obj) return false;
      const d = FACILITY_MAP[obj.id];
      return !!(d?.isTrack && d.supportsElevation);
    });
    const target = trackType
      ? candidates.find((obj) => FACILITY_MAP[obj.id]?.trackType === trackType || obj.id === trackType) || null
      : candidates[0] || null;
    if (!target) {
      return { ok: false, reason: '仅轨道设施支持标高切换' };
    }
    const def = FACILITY_MAP[target.id];
    const targetElev = elevation > 0 ? 10 : elevation < 0 ? -10 : 0;
    if ((tile.terrain === 'water' || target.isBridge) && targetElev < 0) {
      return { ok: false, reason: '跨河大桥段不可切换为地下隧道' };
    }
    if ((target.elevation || 0) === targetElev) {
      return { ok: false, reason: '当前已处于该标高' };
    }
    const cost = 20;
    if (this.cash < cost) {
      return { ok: false, reason: `资金不足（改建标高需 $${cost}）` };
    }
    this.cash -= cost;
    target.elevation = targetElev;
    this.recompute();
    this._syncAmbientEntities();
    this.events.push({
      type: 'build',
      x,
      y,
      idx: tile.idx,
      facilityId: target.id,
      cost,
      color: def.color,
      isRoad: true,
      isTrack: true,
      isBridge: !!target.isBridge,
      elevation: targetElev,
      soundKind: 'road',
    });
    return { ok: true, elevation: targetElev, cost };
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
    const tile = this.resolveBuildingTile(x, y);
    const festIds = [
      'stadium',
      'plaza',
      'water_park',
      'sports_arena',
      'lake_park',
      'ocean_resort',
      'river_resort',
      'forest_resort',
      'lake_palace',
      'eiffel_tower',
      'tokyo_tower',
      'opera_house',
      'burj_khalifa',
    ];
    if (!tile || !tile.building || !festIds.includes(tile.building.id)) {
      return { ok: false, reason: '仅市民广场、文体场馆、生态度假村、大湖建筑及部分世界奇观支持举办城市盛会' };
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
    const [cx, cy] = this.getFootprintCenter(tile.x, tile.y, def);
    this.events.push({ type: 'festival', x: cx, y: cy, idx: tile.idx, cost, name: def.name });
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

  // ============ 现代都市战术编队招募、城防守备调度与攻防战果结算 ============

  getUnlockedUnits() {
    const c = this.stats.counts || {};
    let hasCleanTech = false;
    for (const t of this.grid) {
      if (t.building && t.building.id === 'industrial' && (t.building.cleanTech || t.building.level >= 3)) {
        hasCleanTech = true;
        break;
      }
    }
    return {
      vanguard: true,
      drone: true,
      breacher: (c.military_barracks || 0) > 0 || (c.armor_depot || 0) > 0 || (c.industrial || 0) > 0,
      striker: (c.armor_depot || 0) > 0 || (c.industrial || 0) > 0 || (c.bus_stop || 0) > 0 || (c.highway || 0) > 0,
      railgun:
        (c.armor_depot || 0) > 0 ||
        (c.command_hq || 0) > 0 ||
        (c.university || 0) > 0 ||
        (c.fusion_dome || 0) > 0 ||
        hasCleanTech,
    };
  }

  // 一键快速整编均衡现代攻防军团（优先填补重装先锋、破壁工兵、无人机、疾风战车与电磁重炮！）
  quickRecruitArmy({ toGarrison = false } = {}) {
    const unlocked = this.getUnlockedUnits();
    const order = toGarrison
      ? ['vanguard', 'drone', 'striker', 'railgun']
      : ['vanguard', 'breacher', 'drone', 'striker', 'railgun'];
    let added = 0;
    for (let round = 0; round < 6; round++) {
      let roundAdded = 0;
      for (const uid of order) {
        if (!unlocked[uid]) continue;
        const r = this.recruitUnit(uid, 1, { toGarrison });
        if (r.ok) {
          added += 1;
          roundAdded += 1;
        }
      }
      if (roundAdded === 0) break;
    }
    if (added <= 0) {
      return { ok: false, reason: '当前兵力已满或资金/战略物资不足（建战术兵营/装甲厂可扩容）' };
    }
    return { ok: true, added };
  }

  recruitUnit(unitId, count = 1, { toGarrison = false } = {}) {
    const u = TACTICAL_UNIT_MAP[unitId];
    if (!u) return { ok: false, reason: '未知现代战术单位' };
    const qty = Math.max(1, Math.min(20, Math.floor(count || 1)));
    const unlocked = this.getUnlockedUnits();
    if (!unlocked[unitId]) {
      return { ok: false, reason: `${u.unlockHint || '未解锁'}（${u.name}）` };
    }
    const war = this.stats.war || {};
    const needPop = u.popCost * qty;
    if ((war.armyPop || 0) + needPop > (war.troopCap || 18)) {
      return { ok: false, reason: `编队容量不足（${war.armyPop || 0}/${war.troopCap || 18}，建住宅/产业园/大学/轨交枢纽扩容）` };
    }
    const needCash = u.costCash * qty;
    const needSup = u.costSupplies * qty;
    if (this.cash < needCash) return { ok: false, reason: `资金不足（需 $${needCash}）` };
    if ((this.warSupplies || 0) < needSup) return { ok: false, reason: `战略物资不足（需 ${needSup} 物资）` };

    this.cash -= needCash;
    this.warSupplies -= needSup;
    const bag = toGarrison ? this.garrison : this.army;
    bag[unitId] = (bag[unitId] || 0) + qty;
    this.recompute();
    this.events.push({
      type: 'toast',
      text: `${u.icon} 编入 ${u.short} ×${qty}${toGarrison ? '（城市守备队）' : '（远征特遣队）'}`,
      color: u.color,
    });
    return { ok: true, unitId, qty, army: { ...this.army }, garrison: { ...this.garrison } };
  }

  transferUnit(unitId, direction = 'toGarrison', count = 1) {
    if (!TACTICAL_UNIT_MAP[unitId]) return { ok: false, reason: '未知单位' };
    const from = direction === 'toGarrison' ? this.army : this.garrison;
    const to = direction === 'toGarrison' ? this.garrison : this.army;
    const qty = Math.min(from[unitId] || 0, Math.max(1, Math.floor(count || 1)));
    if (qty <= 0) return { ok: false, reason: '无可调动编队' };
    from[unitId] -= qty;
    to[unitId] = (to[unitId] || 0) + qty;
    this.recompute();
    return { ok: true, qty };
  }

  dismissUnit(unitId, fromGarrison = false) {
    const u = TACTICAL_UNIT_MAP[unitId];
    if (!u) return { ok: false, reason: '未知单位' };
    const bag = fromGarrison ? this.garrison : this.army;
    if ((bag[unitId] || 0) <= 0) return { ok: false, reason: '该编队数量为 0' };
    bag[unitId] -= 1;
    this.warSupplies = Math.min(9999, (this.warSupplies || 0) + Math.round(u.costSupplies * 0.5));
    this.recompute();
    return { ok: true };
  }

  repairAllDamaged() {
    const n = (this.warProfile?.damagedTiles || []).length;
    if (!n) return { ok: false, reason: '当前城市设施完好无损' };
    this.warProfile.damagedTiles = [];
    this.recompute();
    this.events.push({ type: 'toast', text: `🛠 全城 ${n} 处战损已一键修复完好！`, color: '#34D399' });
    return { ok: true, repaired: n };
  }

  getWarSnapshot() {
    return extractWarSnapshot(this);
  }

  applyAttackResult(result) {
    if (!result) return { ok: false };
    // 守城演习模式（迎战 AI 电脑突袭）单独结算：零损耗、发嘉奖！
    if (result.mode === 'defense') {
      if (result.lootCash > 0) {
        this.cash += result.lootCash;
        this.totalEarned += result.lootCash;
      }
      if (result.lootSupplies > 0) {
        this.warSupplies = Math.min(9999, (this.warSupplies || 0) + result.lootSupplies);
      }
      if (result.victory) {
        this.warProfile.defWins = (this.warProfile.defWins || 0) + 1;
        this.warProfile.gloryMedals = (this.warProfile.gloryMedals || 0) + (result.gloryMedals || 0);
      }
      this.battleHistory.unshift({
        role: 'defender',
        mode: 'defense',
        attackerId: result.attackerCityId,
        attackerName: result.attackerName,
        defenderId: result.defenderCityId,
        defenderName: result.defenderName,
        stars: result.stars,
        destructionPct: result.destructionPct,
        lootCash: result.lootCash,
        lootSupplies: result.lootSupplies,
        eloDelta: result.defenderEloDelta || 0,
        friendly: true,
        seed: result.seed,
        createdAt: Date.now(),
      });
      if (this.battleHistory.length > 25) this.battleHistory.length = 25;
      this.recompute();
      return { ok: true };
    }

    if (result.casualties) {
      for (const id of TACTICAL_UNIT_IDS) {
        this.army[id] = Math.max(0, (this.army[id] || 0) - (result.casualties[id] || 0));
      }
    }
    let firstClearBonusCash = 0;
    let firstClearBonusSupplies = 0;
    if (!result.friendly) {
      if (result.lootCash > 0) {
        this.cash += result.lootCash;
        this.totalEarned += result.lootCash;
      }
      if (result.lootSupplies > 0) {
        this.warSupplies = Math.min(9999, (this.warSupplies || 0) + result.lootSupplies);
      }
      // 首次攻克某座 AI 电脑都市额外颁发战役首胜嘉奖！
      if (result.stars >= 1 && String(result.defenderCityId || '').startsWith('AI-')) {
        if (!Array.isArray(this.warProfile.clearedAiCities)) this.warProfile.clearedAiCities = [];
        if (!this.warProfile.clearedAiCities.includes(result.defenderCityId)) {
          this.warProfile.clearedAiCities.push(result.defenderCityId);
          const aiCity = getAiRivalCities().find((c) => c.cityId === result.defenderCityId);
          if (aiCity) {
            firstClearBonusCash = aiCity.firstClearCash || 400;
            firstClearBonusSupplies = aiCity.firstClearSupplies || 40;
            this.cash += firstClearBonusCash;
            this.totalEarned += firstClearBonusCash;
            this.warSupplies = Math.min(9999, (this.warSupplies || 0) + firstClearBonusSupplies);
          }
        }
      }
      this.warProfile.elo = Math.max(400, (this.warProfile.elo || 1000) + (result.attackerEloDelta || 0));
      if (result.stars >= 1) this.warProfile.wins = (this.warProfile.wins || 0) + 1;
      else this.warProfile.losses = (this.warProfile.losses || 0) + 1;
      this.warProfile.gloryMedals = (this.warProfile.gloryMedals || 0) + (result.gloryMedals || 0);
      this.warProfile.shieldUntil = 0;
    }
    this.battleHistory.unshift({
      role: 'attacker',
      mode: 'attack',
      attackerId: result.attackerCityId,
      attackerName: result.attackerName,
      defenderId: result.defenderCityId,
      defenderName: result.defenderName,
      stars: result.stars,
      destructionPct: result.destructionPct,
      lootCash: (result.lootCash || 0) + firstClearBonusCash,
      lootSupplies: (result.lootSupplies || 0) + firstClearBonusSupplies,
      eloDelta: result.attackerEloDelta,
      friendly: !!result.friendly,
      seed: result.seed,
      createdAt: Date.now(),
    });
    if (this.battleHistory.length > 25) this.battleHistory.length = 25;
    this.recompute();
    return { ok: true, firstClearBonusCash, firstClearBonusSupplies };
  }

  applyDefenseResult(result, now = Date.now()) {
    if (!result) return { ok: false };
    if (!result.friendly) {
      if (result.lootCash > 0) {
        this.cash = Math.max(SAFE_CASH_FLOOR, this.cash - result.lootCash);
      }
      if (result.lootSupplies > 0) {
        this.warSupplies = Math.max(SAFE_SUPPLIES_FLOOR, (this.warSupplies || 0) - result.lootSupplies);
      }
      this.warProfile.elo = Math.max(400, (this.warProfile.elo || 1000) + (result.defenderEloDelta || 0));
      if (result.stars === 0) {
        this.warProfile.defWins = (this.warProfile.defWins || 0) + 1;
      } else if (result.shieldHours > 0) {
        const until = now + result.shieldHours * 3600 * 1000;
        this.warProfile.shieldUntil = Math.max(this.warProfile.shieldUntil || 0, until);
      }
      if (Array.isArray(result.damagedTiles) && result.damagedTiles.length) {
        const map = new Map((this.warProfile.damagedTiles || []).map((d) => [`${d.x},${d.y}`, d]));
        for (const dt of result.damagedTiles) {
          map.set(`${dt.x},${dt.y}`, { x: dt.x, y: dt.y, id: dt.id, repairDay: this.day + 3 });
        }
        this.warProfile.damagedTiles = Array.from(map.values()).slice(0, 80);
      }
    }
    this.recompute();
    return { ok: true };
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
    const [fw, fh] = getFacilityFootprint(def);
    const [cx, cy] = this.getFootprintCenter(x, y, def);
    const waterInfo = this.isFootprintTouchingWater(x, y, fw, fh);

    if (def.waterfrontBonusGen && waterInfo.hasWater) {
      tags.push({
        text: waterInfo.onWater ? `🌊 湖面取水增产 +${def.waterfrontBonusGen} kL` : `🌊 滨水海绵取水 +${def.waterfrontBonusGen} kL`,
        color: '#38BDF8',
        kind: 'good',
        tx: cx,
        ty: cy,
      });
    } else if (def.resortBiome) {
      const bm = this.getResortBiomeMatch(x, y, def);
      if (bm && bm.ok) {
        tags.push({
          text: bm.label,
          color: bm.tier === 'prime' ? '#FBBF24' : def.accent || '#34D399',
          kind: 'good',
          tx: cx,
          ty: cy,
        });
        if (def.resortBiome === 'ocean' && waterInfo.onWater) {
          tags.push({ text: '🏝 水上木屋栈桥 · 免路直达海湾', color: '#38BDF8', kind: 'good', tx: cx, ty: cy });
        } else if (def.resortBiome === 'river' && waterInfo.onWater) {
          tags.push({ text: '🛶 亲水临河栈台 · 泛舟景廊', color: '#2DD4BF', kind: 'good', tx: cx, ty: cy });
        } else if (def.resortBiome === 'forest') {
          tags.push({ text: `🌲 强力生态吸污 -${def.scrub} · 森林康养`, color: '#4ADE80', kind: 'good', tx: cx, ty: cy });
        }
      }
    } else if (facilityId === 'lake_palace' || facilityId === 'lake_park') {
      if (waterInfo.onWater) {
        tags.push({
          text: facilityId === 'lake_palace' ? '🌊 湖心水岸奇观 +25%文旅 · +12地价' : '🌊 湖面生态融景 +25%文旅 · +12地价',
          color: '#38BDF8',
          kind: 'good',
          tx: cx,
          ty: cy,
        });
      } else if (waterInfo.adjWater) {
        tags.push({ text: '🌊 滨水景湖联动 +18%文旅 · +12地价', color: '#38BDF8', kind: 'good', tx: cx, ty: cy });
      } else {
        tags.push({ text: `🏞 ${fw}×${fh} 陆地造湖生态大景`, color: '#2DD4BF', kind: 'good', tx: cx, ty: cy });
      }
    } else if (
      ['residential', 'villa', 'park', 'plaza', 'water_park', 'aquarium', 'grand_hotel', 'opera_house', 'statue_liberty'].includes(facilityId) &&
      waterInfo.hasWater
    ) {
      tags.push({
        text: waterInfo.onWater
          ? '🌊 湖心筑台奇观 +18%文旅 · 免路直达'
          : def.worldWonder
            ? '🌊 滨水奇观 +18%文旅 · +12地价'
            : '🌊 滨水景观 +12地价',
        color: '#38BDF8',
        kind: 'good',
        tx: cx,
        ty: cy,
      });
    }
    if (def.worldWonder) {
      tags.push({
        text: `🌍 国际奇观 · 全城+${def.globalHappy || 0}☺ · 文旅+$${def.tourism || 0}/日`,
        color: '#FBBF24',
        kind: 'good',
        tx: x,
        ty: y,
      });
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
      const rCeil = Math.ceil(def.radius);
      for (let yy = Math.max(0, y - rCeil); yy <= Math.min(MAX_GRID_SIZE - 1, y + rCeil); yy++) {
        for (let xx = Math.max(0, x - rCeil); xx <= Math.min(MAX_GRID_SIZE - 1, x + rCeil); xx++) {
          const t = this.tileAt(xx, yy);
          if (!t || !t.building || (t.building.id !== 'residential' && t.building.id !== 'villa')) continue;
          if (Math.hypot(xx - x, yy - y) <= def.radius) {
            hitRes += 1;
            if (!hitTarget) hitTarget = t;
          }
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
      const rCeil = Math.ceil(def.radius + 1.2);
      for (let yy = Math.max(0, y - rCeil); yy <= Math.min(MAX_GRID_SIZE - 1, y + rCeil) && !scrubbed; yy++) {
        for (let xx = Math.max(0, x - rCeil); xx <= Math.min(MAX_GRID_SIZE - 1, x + rCeil); xx++) {
          const t = this.tileAt(xx, yy);
          if (!t || !t.building) continue;
          const td = FACILITY_MAP[t.building.id];
          if (td.pollution && Math.hypot(xx - x, yy - y) <= def.radius + 1.2) {
            scrubbed = t;
            break;
          }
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
      const rCeil = Math.ceil(def.radius);
      for (let yy = Math.max(0, y - rCeil); yy <= Math.min(MAX_GRID_SIZE - 1, y + rCeil); yy++) {
        for (let xx = Math.max(0, x - rCeil); xx <= Math.min(MAX_GRID_SIZE - 1, x + rCeil); xx++) {
          const t = this.tileAt(xx, yy);
          if (!t || !t.building) continue;
          const td = FACILITY_MAP[t.building.id];
          if (td.zone && Math.hypot(xx - x, yy - y) <= def.radius) {
            cov += 1;
            if (!firstCov) firstCov = t;
          }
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
    const tile = this.resolveBuildingTile(x, y);
    if (!tile || !tile.building) return null;
    const b = tile.building;
    const def = FACILITY_MAP[b.id];
    const [fw, fh] = getFacilityFootprint(def);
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
      resort_prime: '🌟黄金秘境+35%',
      resort_biome: '🌿生态秘境加成',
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
    } else if (b.id === 'rail_hub') {
      quote = `「市中心火车站日均客流 ${this.stats.transitRidership} 人次！连接跨河双向铁路可大幅拉动全城商旅！」`;
    } else if (b.id === 'metro_station') {
      quote = '「高架轻轨换乘站高效运转中！辐射 5.5 格高密商圈与住区，彻底缓解地面拥堵。」';
    } else if (b.id === 'metro_track' || b.id === 'rail_track') {
      const eTxt = (b.elevation || 0) > 0 ? `+${b.elevation}m 高架桥` : (b.elevation || 0) < 0 ? `${b.elevation}m 地下隧道` : '0m 地面线';
      quote = `「${def.name}（${eTxt}${b.isBridge ? ' · 跨河大桥' : ''}）：联动车站自动发车，构建立体轨交网络！」`;
    } else if (b.id === 'highway') {
      quote = `「城市高速（${b.isBridge ? '跨河高速大桥' : (b.elevation || 0) > 0 ? '高架快速路' : '地面快速路'}）：承担 48×48 跨区物流与通勤干线！」`;
    } else if (b.id === 'eiffel_tower') {
      quote = '「巴黎锻铁镂空奇迹点亮天际线！夜幕降临香槟星光闪烁，随时可举办国际灯光盛会！」';
    } else if (b.id === 'tokyo_tower') {
      quote = '「国际橙白钢架广播塔俯瞰全城！兼顾 5.8 格科教广播活力与超高国际观光客流！」';
    } else if (b.id === 'big_ben') {
      quote = '「威斯敏斯特鎏金钟声回荡全城！四面夜光钟盘为周边 6.0 格注入浓郁人文底蕴！」';
    } else if (b.id === 'opera_house') {
      quote = this.isAdjacentToWater(x, y)
        ? '「白瓷风帆映照碧水海湾！滨水奇观 +18% 文旅加成已激活，世界乐团齐聚献演！」'
        : '「绝美风帆艺术殿堂日夜满座！若建在河岸或海湾旁还可再享 +18% 滨水文旅溢价！」';
    } else if (b.id === 'statue_liberty') {
      quote = this.isAdjacentToWater(x, y)
        ? '「金色火炬守望碧海港湾！滨水奇观 +18% 文旅溢价激活，全城迎宾幸福度大涨 +15！」'
        : '「自由火炬屹立城市门户！全城 +15 幸福；若临水布局更能额外激活 +18% 海港观光加成！」';
    } else if (b.id === 'burj_khalifa') {
      quote = '「世界第一云霄奇观封顶！Y 形银翼直破云层，携音乐喷泉与每日 $440 巅峰文旅傲视全球！」';
    } else if (b.id === 'lake_park') {
      quote = b.isOverWater
        ? '「2×2 翠湖生态大公园与天然碧湖浑然一体！激活 +25% 湖心文旅溢价，强力净化 5.6 格空气并支持举办湖畔盛会！」'
        : '「2×2 翠湖生态大公园自带碧波湖岛与拱桥樱花！强力净化周边 5.6 格空气，若落成于天然湖面更能触发 +25% 湖心奇观加成！」';
    } else if (b.id === 'lake_palace') {
      quote = b.isOverWater
        ? '「2×2 湖心观澜宫殿屹立碧水中央！白石柱廊与玻璃穹顶映照湖光，已激活 +25% 湖心水岸奇观文旅溢价与全城 +12 幸福！」'
        : '「2×2 湖心观澜宫殿携中庭碧湖与叠水喷泉落成！赋予全城 +12 幸福与 6.4 格文化绿意，建于天然湖面更享 +25% 湖心奇观加成！」';
    } else if (b.id === 'ocean_resort') {
      quote =
        b.resortBiomeTier === 'prime'
          ? '「2×2 海滨度假村直面蔚蓝大海！水上茅草木屋与珊瑚白沙海湾激活 +35% 黄金海岸巅峰文旅与全城 +8 幸福，随时可举办滨海音乐盛会！」'
          : '「2×2 海滨度假村依傍阳光沙滩与碧波泻湖！已激活 +22% 湾滩文旅加成，若落子外海黄金海岸更可冲刺 +35% 巅峰营收！」';
    } else if (b.id === 'river_resort') {
      quote =
        b.resortBiomeTier === 'prime'
          ? '「2×2 河畔度假村枕水大河之滨！青瓦驿栈、拱桥茶亭与皮划艇码头激活 +35% 黄金河岸文旅溢价，同时净化 5.6 格水岸生态！」'
          : '「2×2 河畔度假村临水内湾湖畔落成！已激活 +20% 水畔文旅加成，若沿天然大河布局更可触发 +35% 黄金河岸巅峰溢价！」';
    } else if (b.id === 'forest_resort') {
      quote =
        b.resortBiomeTier === 'prime'
          ? '「2×2 森林度假村隐匿于苍翠松林山坡！原木树屋与天然汤泉激活 +35% 秘境文旅溢价，并以 36 点强力绿肺吸污守护周边社区！」'
          : '「2×2 森林度假村依托公园生态绿带落成！已激活 +20% 绿带文旅加成与 36 点强力吸污，若依山枕林落子松林山坡更享 +35% 巅峰营收！」';
    } else if (this._hasTrafficLight(tile)) {
      const sig = this.getTrafficLightState(x, y);
      const sigLabel = (st) => (st === 'green' ? '🟢绿灯' : st === 'yellow' ? '🟡黄灯' : '🔴红灯');
      quote = `「🚥 智能红绿灯路口运转中（南北${sigLabel(sig.ns)} / 东西${sigLabel(sig.ew)}）：车辆与斑马线行人自动依灯礼让通行！」`;
    }
    const overlays = getTrackOverlays(tile);
    if (overlays.length && def.isRoad) {
      const roadElev = b.elevation || 0;
      if (overlays.length >= 2) {
        const labels = overlays.map((ov) => {
          const d = FACILITY_MAP[ov.id];
          const e = ov.elevation || 0;
          const tag = e === 0 ? '0m平交' : e > 0 ? `+${e}m高架` : `${e}m隧道`;
          return `${d?.short || d?.name || '轨交'}(${tag})`;
        });
        const hasLevel = roadElev === 0 && overlays.some((ov) => (ov.elevation || 0) === 0);
        quote = hasLevel
          ? `「🚧 三层公铁立交枢纽：${labels.join(' + ')} 含平交道口全向贯通，列车经过自动落杆示警！」`
          : `「🌉 三层立体交通枢纽：${labels.join(' + ')} 立体跨越本路段，地面车流与双轨互不干扰！」`;
      } else {
        const ov = overlays[0];
        const ovDef = FACILITY_MAP[ov.id];
        const ovElev = ov.elevation || 0;
        if (ovElev === 0 && roadElev === 0) {
          quote = `「🚧 ${ovDef?.name || '铁路'}平交道口：公路与轨交同层安全互通，列车通过时自动落杆示警，亦可一键升为高架/隧道！」`;
        } else if (ovElev > 0) {
          quote = `「🌉 ${ovDef?.name || '高架轻轨'} (+${ovElev}m) 凌空跨越本路段，地面车流与轨道交通互不干扰！」`;
        } else if (ovElev < 0) {
          quote = `「🚇 ${ovDef?.name || '地下轨交'} (${ovElev}m) 下穿本路段隧道通行，释放宝贵地面空间！」`;
        } else {
          quote = `「🌉 高架快速路 (+${roadElev}m) 立体上跨 ${ovDef?.name || '地面铁路'}，公铁双线全速通行！」`;
        }
      }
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
    } else if (
      [
        'stadium',
        'plaza',
        'water_park',
        'sports_arena',
        'lake_park',
        'ocean_resort',
        'river_resort',
        'forest_resort',
        'lake_palace',
        'eiffel_tower',
        'tokyo_tower',
        'opera_house',
        'burj_khalifa',
      ].includes(b.id)
    ) {
      const festTitle = def.resortBiome
        ? '🎆 秘境度假盛会 $180'
        : def.worldWonder || b.id === 'lake_palace'
          ? '🎆 国际水岸盛会 $180'
          : '🎆 市民盛会 $180';
      specialAction = {
        kind: 'festival',
        label: this.festivalCooldown > 0 ? `🎆 冷却 ${this.festivalCooldown}日` : festTitle,
        canRun: this.festivalCooldown <= 0 && this.cash >= 180,
        desc: '全城幸福+8 · 文旅+25% (3日)',
      };
    }

    return {
      tile,
      b,
      trackOverlay: tile.trackOverlay || null,
      trackOverlay2: tile.trackOverlay2 || null,
      trackOverlays: overlays,
      def,
      style,
      archName,
      services,
      synergyBadges,
      quote,
      specialAction,
      upgradeInfo: this.getUpgradeInfo(x, y),
      knowledge: CITY_KNOWLEDGE[b.id] || null,
      waterfrontBonus: !!(def.waterfrontBonusGen && this.isAdjacentToWater(tile.x, tile.y, fw, fh)),
      footprint: [fw, fh],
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
    if (LANDMARK_BUILD_IDS.reduce((acc, id) => acc + (s.counts[id] || 0), 0) >= 1) {
      unlock('disc_landmark');
    }
    if (WORLD_WONDER_IDS.reduce((acc, id) => acc + (s.counts[id] || 0), 0) >= 2) {
      unlock('disc_world_wonders');
    }
    if ((s.expandedSectors || 0) >= 1) {
      unlock('disc_expansion');
    }
    if (((s.counts.rail_hub || 0) + (s.counts.metro_station || 0) >= 1) && ((s.railTiles || 0) + (s.metroTiles || 0) >= 4)) {
      unlock('disc_rail_transit');
    }
    if ((s.counts.ocean_resort || 0) + (s.counts.river_resort || 0) + (s.counts.forest_resort || 0) >= 1) {
      unlock('disc_eco_resort');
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
    let highwayTiles = 0;
    let railTiles = 0;
    let metroTiles = 0;
    let bridgeTiles = 0;
    let powerFacilities = 0;
    let waterFacilities = 0;
    this._roadIndices = [];
    this._walkableRoadIndices = [];
    this._railIndices = [];
    this._metroIndices = [];
    this._parkIndices = [];

    const hasTrackOfType = (gx, gy, trackType) => {
      const nb = this.tileAt(gx, gy);
      if (!nb) return false;
      const b1 = nb.building;
      if (b1) {
        const d1 = FACILITY_MAP[b1.id];
        if (d1?.trackType === trackType || d1?.isTransitStation) return true;
      }
      for (const ov of getTrackOverlays(nb)) {
        const d2 = FACILITY_MAP[ov.id];
        if (d2?.trackType === trackType) return true;
      }
      return false;
    };

    // 1) 遍历建筑与立体轨交层：统计数量、发电/供水、道路/轨道掩码与全局效果
    for (const tile of this.grid) {
      const b = tile.building;
      if (b) {
        b.synergies = [];
        b.coveredBuildings = 0;
        b.coveredPop = 0;
        const def = FACILITY_MAP[b.id];
        const [fw, fh] = getFacilityFootprint(def);
        const wInfo = this.isFootprintTouchingWater(tile.x, tile.y, fw, fh);
        b.isOverWater = !!(def.canBuildOnWater && wInfo.onWater);
        counts[b.id] = (counts[b.id] || 0) + 1;
        if (b.isBridge || (def.canBridgeWater && tile.terrain === 'water')) bridgeTiles += 1;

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
            waterSupply += def.waterGen + (def.waterfrontBonusGen && wInfo.hasWater ? def.waterfrontBonusGen : 0);
            waterFacilities += 1;
          }
        }

        if (def.isRoad || def.actsAsRoad) {
          roadCount += 1;
          if (def.isHighway) highwayTiles += 1;
          this._roadIndices.push(tile.idx);
          if (!def.isHighway) this._walkableRoadIndices.push(tile.idx);
          let mask = 0;
          for (const [dx, dy, bit] of DIRS) {
            const nb = this.tileAt(tile.x + dx, tile.y + dy);
            if (nb && nb.building && (FACILITY_MAP[nb.building.id].isRoad || FACILITY_MAP[nb.building.id].actsAsRoad || nb.building.id === 'city_hall')) {
              mask |= bit;
            }
          }
          b.roadMask = mask;
        }

        if (def.isWall || def.isGate) {
          let wMask = 0;
          for (const [dx, dy, bit] of DIRS) {
            const nb = this.tileAt(tile.x + dx, tile.y + dy);
            const nd = nb && nb.building ? FACILITY_MAP[nb.building.id] : null;
            if (nd && (nd.isWall || nd.isGate)) {
              wMask |= bit;
            }
          }
          b.wallMask = wMask;
        }

        if (def.isTrack || def.isTransitStation) {
          const tType = def.trackType || def.isTransitStation;
          if (def.trackType === 'rail') {
            railTiles += 1;
            this._railIndices.push(tile.idx);
          } else if (def.trackType === 'metro') {
            metroTiles += 1;
            this._metroIndices.push(tile.idx);
          } else if (def.isTransitStation === 'rail') {
            this._railIndices.push(tile.idx);
            if (DIRS.some(([dx, dy]) => hasTrackOfType(tile.x + dx, tile.y + dy, 'metro'))) {
              this._metroIndices.push(tile.idx);
            }
          } else if (def.isTransitStation === 'metro') {
            this._metroIndices.push(tile.idx);
            if (DIRS.some(([dx, dy]) => hasTrackOfType(tile.x + dx, tile.y + dy, 'rail'))) {
              this._railIndices.push(tile.idx);
            }
          }
          let tMask = 0;
          for (const [dx, dy, bit] of DIRS) {
            if (hasTrackOfType(tile.x + dx, tile.y + dy, tType)) tMask |= bit;
          }
          b.trackMask = tMask;
        }

        if (def.serviceType === 'park' && !b.isOverWater) this._parkIndices.push(tile.idx);
        if (def.globalHappy) globalHappy += def.globalHappy;
        if (def.globalScrub) globalScrub += def.globalScrub;
        if (def.isUniversity) hasUniversity = true;
      }

      for (const ov of getTrackOverlays(tile)) {
        const oDef = FACILITY_MAP[ov.id];
        counts[ov.id] = (counts[ov.id] || 0) + 1;
        if (ov.isBridge || tile.terrain === 'water') bridgeTiles += 1;
        if (oDef?.trackType === 'rail') {
          railTiles += 1;
          this._railIndices.push(tile.idx);
        } else if (oDef?.trackType === 'metro') {
          metroTiles += 1;
          this._metroIndices.push(tile.idx);
        }
        let tMask = 0;
        for (const [dx, dy, bit] of DIRS) {
          if (hasTrackOfType(tile.x + dx, tile.y + dy, oDef?.trackType)) tMask |= bit;
        }
        ov.trackMask = tMask;
      }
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
        if (FACILITY_MAP[nb.building.id].isRoad || FACILITY_MAP[nb.building.id].actsAsRoad) {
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
      const [fw, fh] = getFacilityFootprint(def);
      const [cx, cy] = this.getFootprintCenter(tile.x, tile.y, def);

      if (def.needsRoad && !b.isOverWater) {
        b.hasRoad = this.isAdjacentToRoad(tile.x, tile.y, fw, fh);
        let conn = false;
        for (let dy = 0; dy < fh && !conn; dy++) {
          for (let dx = 0; dx < fw && !conn; dx++) {
            for (const [nx, ny] of DIRS) {
              const ox = tile.x + dx + nx;
              const oy = tile.y + dy + ny;
              if (ox >= tile.x && ox < tile.x + fw && oy >= tile.y && oy < tile.y + fh) continue;
              const nb = this.tileAt(ox, oy);
              if (nb && connectedRoads[nb.idx]) conn = true;
            }
          }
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

      const distHall = Math.hypot(cx - cityHallPos[0], cy - cityHallPos[1]);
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
        const [cx, cy] = this.getFootprintCenter(tile.x, tile.y, def);
        const rad = def.radius;
        const rCeil = Math.ceil(rad + 1);
        const y0 = Math.max(0, Math.floor(cy - rCeil));
        const y1 = Math.min(MAX_GRID_SIZE - 1, Math.ceil(cy + rCeil));
        const x0 = Math.max(0, Math.floor(cx - rCeil));
        const x1 = Math.min(MAX_GRID_SIZE - 1, Math.ceil(cx + rCeil));
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const d = Math.hypot(x - cx, y - cy);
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
        const [fw, fh] = getFacilityFootprint(def);
        if (def.resortBiome) {
          const bm = this.getResortBiomeMatch(tile.x, tile.y, def);
          if (bm && bm.ok) {
            b.resortBiomeTier = bm.tier;
            b.resortBiomeMult = bm.mult;
            b.synergies.push(bm.tier === 'prime' ? 'resort_prime' : 'resort_biome');
            synValue += bm.landValueBonus;
            synHappy += bm.tier === 'prime' ? 6 : 3;
            if (def.resortBiome === 'ocean' || def.resortBiome === 'river') {
              synergyCounts.waterfront += 1;
            } else {
              synergyCounts.greenbelt += 1;
            }
          } else {
            b.resortBiomeTier = 'none';
            b.resortBiomeMult = 1.0;
          }
        } else {
          const bWaterfront = this.isAdjacentToWater(tile.x, tile.y, fw, fh);
          if (
            bWaterfront &&
            ['residential', 'villa', 'park', 'plaza', 'water_park', 'water_pump', 'water_plant', 'aquarium', 'grand_hotel', 'opera_house', 'statue_liberty', 'lake_park', 'lake_palace'].includes(b.id)
          ) {
            b.synergies.push('waterfront');
            synergyCounts.waterfront += 1;
            synValue += 12;
          }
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

    // 统计每座公共服务/绿地/公交/轨交设施实际守护的分区建筑数与惠及市民数（局部边界盒扫描，48×48 下极速零卡顿！）
    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (!def.radius || (!def.serviceType && !def.isUniversity && b.id !== 'city_hall')) continue;
      const [cx, cy] = this.getFootprintCenter(tile.x, tile.y, def);
      let covB = 0;
      let covP = 0;
      const rCeil = Math.ceil(def.radius + 1);
      const y0 = Math.max(0, Math.floor(cy - rCeil));
      const y1 = Math.min(MAX_GRID_SIZE - 1, Math.ceil(cy + rCeil));
      const x0 = Math.max(0, Math.floor(cx - rCeil));
      const x1 = Math.min(MAX_GRID_SIZE - 1, Math.ceil(cx + rCeil));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (x === tile.x && y === tile.y) continue;
          const other = this.tileAt(x, y);
          if (!other || !other.building) continue;
          const od = FACILITY_MAP[other.building.id];
          if (!od.zone) continue;
          if (Math.hypot(x - cx, y - cy) <= def.radius) {
            covB += 1;
            covP += Math.round(other.building.pop || other.building.jobs || 0);
          }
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
    const avenueRatio = roadCount > 0 ? ((counts.avenue || 0) + highwayTiles * 1.4) / roadCount : 0;
    const transitRatio = zoneCount > 0 ? transitCoveredZones / zoneCount : 0;
    const railMetroBonus = Math.min(12, (counts.rail_hub || 0) * 4 + (counts.metro_station || 0) * 3 + Math.floor((railTiles + metroTiles) / 6));
    const congestionPenalty = zoneCount > roadCount * 2.2 ? (zoneCount - roadCount * 2.2) * 3.5 : 0;
    const trafficScore = clamp(
      Math.round(84 + avenueRatio * 12 + transitRatio * 14 + railMetroBonus - noRoadCount * 14 - disconnectedZones * 5 - congestionPenalty),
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
      for (const ov of getTrackOverlays(tile)) {
        const oDef = FACILITY_MAP[ov.id];
        facilityUpkeep += oDef?.upkeep || 0;
      }
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (!def.isRoad && !def.isTrack && b.id !== 'city_hall') {
        buildingScore += b.level || 1;
      }
      facilityUpkeep += def.upkeep || 0;

      if (def.tourism && b.powered && b.watered && b.hasRoad) {
        let wfTour = 1.0;
        if (def.resortBiome) {
          wfTour = b.resortBiomeMult || 1.0;
        } else if ((b.synergies || []).includes('waterfront')) {
          wfTour = (b.id === 'lake_palace' || b.id === 'lake_park') && b.isOverWater ? 1.25 : 1.18;
        }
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
    const militaryUpkeep = getArmyUpkeep(this.army) + getArmyUpkeep(this.garrison);
    const upkeep = Math.round(facilityUpkeep + policyUpkeep + bondUpkeep + militaryUpkeep);
    const netIncome = revenue - upkeep;

    // 6.5) 生态碳排得分与五维城市综合评级（S / A / B / C）
    const avgPollution = zoneCount > 0 ? totalZonePollution / zoneCount : 0;
    const greenFacilities =
      (counts.park || 0) +
      (counts.plaza || 0) * 1.2 +
      (counts.water_park || 0) * 1.1 +
      (counts.lake_park || 0) * 2.2 +
      (counts.ocean_resort || 0) * 1.6 +
      (counts.river_resort || 0) * 2.0 +
      (counts.forest_resort || 0) * 2.8 +
      (counts.water_plant || 0) * 0.9 +
      (counts.central_park || 0) * 3 +
      (counts.opera_house || 0) * 1.5 +
      (counts.statue_liberty || 0) * 1.8 +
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
        Math.round(
          28 +
            eduCoveragePct * 0.36 +
            (hasUniversity ? 22 : 0) +
            Math.min(18, (this.unlockedKnowledge.length / Math.max(22, Object.keys(CITY_KNOWLEDGE).length * 0.65)) * 18)
        ),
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

    const transitRidership = Math.round(
      totalPop *
        clamp(
          (counts.bus_stop || 0) * 0.08 +
            (counts.metro_station || 0) * (0.14 + Math.min(0.18, metroTiles * 0.015)) +
            (counts.rail_hub || 0) * (0.2 + Math.min(0.24, railTiles * 0.015)),
          0,
          0.95
        ) +
        (counts.rail_hub || 0) * 45 +
        (counts.metro_station || 0) * 24
    );

    // 8) 现代都市防务与争霸统计（专用城防工事+军政兵营 + 城市原生现代设施共同驱动！）
    let cleanTechCount = 0;
    let militaryCapBonus = 0;
    let militarySupplyBonus = 0;
    const allBldgsForWar = [];
    for (const t of this.grid) {
      if (!t.building) continue;
      const b = t.building;
      const lv = Math.max(1, Math.min(3, Math.floor(b.level || 1)));
      allBldgsForWar.push({
        x: t.x,
        y: t.y,
        id: b.id,
        level: lv,
        cleanTech: !!b.cleanTech,
        wallMask: b.wallMask || 0,
        roadMask: b.roadMask || 0,
      });
      if (b.id === 'industrial' && (b.cleanTech || lv >= 3)) cleanTechCount += 1;
      if (b.id === 'military_barracks') {
        militaryCapBonus += [16, 24, 34][lv - 1];
        militarySupplyBonus += [10, 16, 24][lv - 1];
      } else if (b.id === 'armor_depot') {
        militaryCapBonus += [14, 22, 32][lv - 1];
        militarySupplyBonus += [12, 18, 26][lv - 1];
      } else if (b.id === 'command_hq') {
        militaryCapBonus += [22, 32, 44][lv - 1];
        militarySupplyBonus += [18, 26, 36][lv - 1];
      }
    }
    const defSummary = summarizeCityDefense(allBldgsForWar);
    const troopCap = Math.max(
      18,
      Math.round(totalPop * 0.15) +
        defSummary.hallLevel * 8 +
        militaryCapBonus +
        (counts.industrial || 0) * 6 +
        (counts.school || 0) * 4 +
        (counts.university || 0) * 10 +
        (counts.metro_station || 0) * 8 +
        (counts.rail_hub || 0) * 14 +
        (counts.police_station || 0) * 4
    );
    const armyPop = getArmyPop(this.army) + getArmyPop(this.garrison);
    const dailySupplies = Math.round(
      12 +
        militarySupplyBonus +
        (counts.industrial || 0) * 8 +
        cleanTechCount * 6 +
        (counts.school || 0) * 5 +
        (counts.university || 0) * 14 +
        (counts.fusion_dome || 0) * 12
    );
    const vaultProtectPct = defSummary.vaultProtectPct;
    const combatPower = computeCityCombatPower({
      mayorTier: this.mayorTier,
      buildings: allBldgsForWar,
      army: this.army,
      garrison: this.garrison,
      happiness: avgHappiness,
      innovation: cityDimensions.innovation,
    });
    const leagueObj = getCityLeague(this.warProfile?.elo || 1000);
    const hasOrbitalRelay = defSummary.hasOrbitalRelay;
    const hasCooldownRelay = defSummary.hasCooldownRelay;
    const towerCount = defSummary.turretTotal;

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
        military: Math.round(militaryUpkeep),
      },
      war: {
        cityId: this.warProfile.cityId,
        banner: this.warProfile.banner,
        elo: this.warProfile.elo,
        league: leagueObj,
        combatPower,
        warSupplies: Math.round(this.warSupplies || 0),
        dailySupplies,
        troopCap,
        armyPop,
        armyCount: getArmyCount(this.army),
        garrisonCount: getArmyCount(this.garrison),
        vaultProtectPct,
        hasOrbitalRelay,
        hasCooldownRelay,
        defense: defSummary,
        towerCount,
        clearedAiCities: this.warProfile.clearedAiCities || [],
        shieldRemainingMs: Math.max(0, (this.warProfile.shieldUntil || 0) - Date.now()),
        damagedCount: (this.warProfile.damagedTiles || []).length,
        wins: this.warProfile.wins || 0,
        losses: this.warProfile.losses || 0,
        defWins: this.warProfile.defWins || 0,
        gloryMedals: this.warProfile.gloryMedals || 0,
      },
      demand: { R: rDemand, C: cDemand, I: iDemand },
      counts,
      roadCount,
      highwayTiles,
      railTiles,
      metroTiles,
      bridgeTiles,
      transitRidership,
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
      minUnlockedX: unlockedBounds.minX,
      minUnlockedY: unlockedBounds.minY,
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
      this.signalTime += scaled;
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

    // 3) 重算并入账当日净收支、军备物资与战损免费自动修复，监测赤字预警与纾困条件
    this.recompute();
    const net = this.stats.netIncome;
    this.cash = Math.max(-500, this.cash + net);
    this.warSupplies = Math.min(9999, Math.round((this.warSupplies || 0) + (this.stats.war?.dailySupplies || 8)));
    if (this.warProfile && Array.isArray(this.warProfile.damagedTiles) && this.warProfile.damagedTiles.length > 0) {
      this.warProfile.damagedTiles = this.warProfile.damagedTiles.filter((d) => (d.repairDay || 0) > this.day);
      if (this.stats.war) this.stats.war.damagedCount = this.warProfile.damagedTiles.length;
    }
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
    this._syncAmbientEntities();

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

  // ============ 道路车流、城际列车、高架轻轨列车与街景行人动画 ============

  _getRoadLaneOffset(tile) {
    const id = tile?.building?.id;
    if (id === 'highway') return 0.175;
    if (id === 'avenue') return 0.145;
    return 0.115;
  }

  _getRoadSpeedMult(tile) {
    const id = tile?.building?.id;
    if (id === 'highway') return 1.55;
    if (id === 'avenue') return 1.18;
    return 1.0;
  }

  _getSidewalkOffset(tile, jitter = 0) {
    const id = tile?.building?.id;
    const base = id === 'avenue' ? 0.365 : 0.34;
    return base + jitter;
  }

  _pickVehicleSpec(forHighway = false) {
    const r = this.rng();
    const hasBusStop = (this.stats.counts.bus_stop || 0) > 0;
    const busChance = forHighway ? 0.08 : hasBusStop ? 0.16 : this.stats.population >= 100 ? 0.07 : 0.03;
    const taxiChance = forHighway ? 0.08 : 0.15;
    const truckChance = forHighway ? 0.22 : 0.14;
    const suvChance = 0.23;

    if (r < busChance) {
      const liv = BUS_LIVERIES[Math.floor(this.rng() * BUS_LIVERIES.length)];
      return {
        kind: 'bus',
        isBus: true,
        color: liv.body,
        secondaryColor: liv.stripe,
        roofColor: liv.roof,
        speed: 0.64 + this.rng() * 0.22,
      };
    }
    if (r < busChance + taxiChance) {
      return {
        kind: 'taxi',
        isBus: false,
        color: '#FACC15',
        secondaryColor: '#1E293B',
        roofColor: '#FEF08A',
        speed: 0.94 + this.rng() * 0.38,
      };
    }
    if (r < busChance + taxiChance + truckChance) {
      const cabColor = this.rng() < 0.55 ? '#F8FAFC' : CAR_COLORS[Math.floor(this.rng() * CAR_COLORS.length)];
      return {
        kind: 'truck',
        isBus: false,
        color: cabColor,
        secondaryColor: TRUCK_CARGO_COLORS[Math.floor(this.rng() * TRUCK_CARGO_COLORS.length)],
        roofColor: '#E2E8F0',
        speed: 0.68 + this.rng() * 0.25,
      };
    }
    if (r < busChance + taxiChance + truckChance + suvChance) {
      const col = SUV_COLORS[Math.floor(this.rng() * SUV_COLORS.length)];
      return {
        kind: 'suv',
        isBus: false,
        color: col,
        secondaryColor: '#CBD5E1',
        roofColor: col,
        speed: 0.84 + this.rng() * 0.36,
      };
    }
    const col = CAR_COLORS[Math.floor(this.rng() * CAR_COLORS.length)];
    return {
      kind: 'sedan',
      isBus: false,
      color: col,
      secondaryColor: '#E2E8F0',
      roofColor: col,
      speed: 0.9 + this.rng() * 0.42,
    };
  }

  _makeWalkerAppearance() {
    const accRoll = this.rng();
    const accessory = accRoll < 0.14 ? 'bag' : accRoll < 0.26 ? 'backpack' : accRoll < 0.32 ? 'umbrella' : null;
    return {
      color: WALKER_SHIRTS[Math.floor(this.rng() * WALKER_SHIRTS.length)],
      pantsColor: WALKER_PANTS[Math.floor(this.rng() * WALKER_PANTS.length)],
      skinTone: WALKER_SKINS[Math.floor(this.rng() * WALKER_SKINS.length)],
      hairColor: WALKER_HAIRS[Math.floor(this.rng() * WALKER_HAIRS.length)],
      accessory,
      umbrellaColor: WALKER_SHIRTS[Math.floor(this.rng() * WALKER_SHIRTS.length)],
      heightScale: 0.92 + this.rng() * 0.16,
    };
  }

  _isWalkableRoad(gx, gy) {
    const t = this.tileAt(gx, gy);
    if (!t || !t.building) return false;
    const def = FACILITY_MAP[t.building.id];
    return !!(def && def.isRoad && !def.isHighway);
  }

  _pickNextWalkableRoad(gx, gy, prevX, prevY) {
    const opts = [];
    for (const [dx, dy] of DIRS) {
      if (this._isWalkableRoad(gx + dx, gy + dy)) {
        opts.push([gx + dx, gy + dy]);
      }
    }
    if (!opts.length) return null;
    const forward = opts.filter(([nx, ny]) => nx !== prevX || ny !== prevY);
    const pool = forward.length ? forward : opts;
    return pool[Math.floor(this.rng() * pool.length)];
  }

  _syncAmbientEntities() {
    const roadLen = this._roadIndices.length;
    const wantCars = roadLen >= 2 ? Math.min(120, Math.max(4, Math.floor(roadLen * 0.72 + this.stats.population / 220))) : 0;
    while (this.cars.length > wantCars) this.cars.pop();
    let carAttempts = 0;
    const maxCarAttempts = Math.max(24, (wantCars - this.cars.length) * 4);
    while (this.cars.length < wantCars && roadLen >= 2 && carAttempts < maxCarAttempts) {
      carAttempts += 1;
      const pickPos = (this.cars.length * 7 + Math.floor(this.rng() * roadLen)) % roadLen;
      const idx = this._roadIndices[pickPos];
      const gx = idx % GRID_SIZE;
      const gy = (idx - gx) / GRID_SIZE;
      const next = this._pickNextRoad(gx, gy, -1, -1);
      if (!next) continue;
      const dx = next[0] - gx;
      const dy = next[1] - gy;
      const tile = this.tileAt(gx, gy);
      const laneDist = this._getRoadLaneOffset(tile);
      const laneOffX = -dy * laneDist;
      const laneOffY = dx * laneDist;
      const t = this.rng();
      const x = gx + dx * t;
      const y = gy + dy * t;
      const spec = this._pickVehicleSpec(false);
      this.cars.push({
        fromX: gx,
        fromY: gy,
        toX: next[0],
        toY: next[1],
        x,
        y,
        nx: next[0],
        ny: next[1],
        dx,
        dy,
        visDx: dx,
        visDy: dy,
        laneOffX,
        laneOffY,
        renderX: x + laneOffX,
        renderY: y + laneOffY,
        t,
        braking: false,
        ...spec,
      });
    }

    // 清理失效轨道列车，并在铺设 >= 2 格连通轨道/车站时立即发车（过滤孤立格防止断流）
    const pruneTrains = (list, trackType) => {
      for (let i = list.length - 1; i >= 0; i--) {
        const tr = list[i];
        if (!this._tileHasTrack(tr.fromX, tr.fromY, trackType) || !this._tileHasTrack(tr.toX, tr.toY, trackType)) {
          list.splice(i, 1);
        }
      }
    };
    const getConnectedTracks = (indices, trackType) => {
      const seen = new Set();
      const out = [];
      for (const idx of indices) {
        if (seen.has(idx)) continue;
        seen.add(idx);
        const gx = idx % GRID_SIZE;
        const gy = (idx - gx) / GRID_SIZE;
        if (this._pickNextTrack(gx, gy, -1, -1, trackType)) out.push(idx);
      }
      return out;
    };
    const makeTrainEntity = (gx, gy, next, trackType, isSubwayLivery) => {
      const back = this._pickNextTrack(gx, gy, next[0], next[1], trackType);
      const prevX = back && (back[0] !== next[0] || back[1] !== next[1]) ? back[0] : gx;
      const prevY = back && (back[0] !== next[0] || back[1] !== next[1]) ? back[1] : gy;
      const fwd = this._pickNextTrack(next[0], next[1], gx, gy, trackType);
      const nextX = fwd ? fwd[0] : gx;
      const nextY = fwd ? fwd[1] : gy;
      const t = 0.25 + this.rng() * 0.5;
      return {
        prevX,
        prevY,
        fromX: gx,
        fromY: gy,
        toX: next[0],
        toY: next[1],
        nextX,
        nextY,
        x: gx + (next[0] - gx) * t,
        y: gy + (next[1] - gy) * t,
        t,
        dwell: 0,
        speed: isSubwayLivery ? 1.85 + this.rng() * 0.35 : 1.7 + this.rng() * 0.35,
        color: isSubwayLivery ? '#F1F5F9' : '#F8FAFC',
        stripe: isSubwayLivery ? '#06B6D4' : '#2563EB',
        accent: isSubwayLivery ? '#0EA5E9' : '#EF4444',
        livery: isSubwayLivery ? 'subway' : 'express',
        trackType,
      };
    };

    // 城际铁路与市域地铁列车（双向铁路 >= 2 格连通即刻发车，并按配比穿行地铁通勤列车与城际快线！）
    pruneTrains(this.trains, 'rail');
    const connRail = getConnectedTracks(this._railIndices, 'rail');
    const wantTrains = connRail.length >= 2 ? Math.min(10, Math.max(1, Math.ceil(connRail.length / 6))) : 0;
    while (this.trains.length > wantTrains) this.trains.pop();
    const hasMetroStationOnRail = (this.stats.counts?.metro_station || 0) > 0;
    let railSpawnIdx = 0;
    while (this.trains.length < wantTrains && connRail.length >= 2 && railSpawnIdx < connRail.length * 2) {
      const idx = connRail[(this.trains.length * 5 + railSpawnIdx) % connRail.length];
      railSpawnIdx += 1;
      const gx = idx % GRID_SIZE;
      const gy = (idx - gx) / GRID_SIZE;
      const next = this._pickNextTrack(gx, gy, -1, -1, 'rail');
      if (!next) continue;
      // 首发列车即配市域地铁涂装（若已建轻轨站或无独立轻轨线时更突出地铁列车，城际与地铁交错运行）
      const useSubway = hasMetroStationOnRail
        ? this.trains.length % 2 === 0
        : this.trains.length === 0 || this.trains.length % 2 === 1;
      this.trains.push(makeTrainEntity(gx, gy, next, 'rail', useSubway));
    }

    // 地上地铁 / 高架轻轨列车（在轻轨线与轻轨站间 >= 2 格即刻穿梭！）
    pruneTrains(this.metros, 'metro');
    const connMetro = getConnectedTracks(this._metroIndices, 'metro');
    const wantMetros = connMetro.length >= 2 ? Math.min(12, Math.max(1, Math.ceil(connMetro.length / 5))) : 0;
    while (this.metros.length > wantMetros) this.metros.pop();
    let metroSpawnIdx = 0;
    while (this.metros.length < wantMetros && connMetro.length >= 2 && metroSpawnIdx < connMetro.length * 2) {
      const idx = connMetro[(this.metros.length * 5 + metroSpawnIdx) % connMetro.length];
      metroSpawnIdx += 1;
      const gx = idx % GRID_SIZE;
      const gy = (idx - gx) / GRID_SIZE;
      const next = this._pickNextTrack(gx, gy, -1, -1, 'metro');
      if (!next) continue;
      this.metros.push(makeTrainEntity(gx, gy, next, 'metro', true));
    }

    // 区域洲际高速车流（沿 48×48 外缘高速干线川流不息）
    const wantHwCars = 18;
    while (this.highwayCars.length < wantHwCars) {
      const dir = this.highwayCars.length % 2 === 0 ? 1 : -1;
      const spec = this._pickVehicleSpec(true);
      this.highwayCars.push({
        lane: dir > 0 ? 1 : -1,
        pos: -2 + this.rng() * (MAX_GRID_SIZE + 4),
        dir,
        dx: 0,
        dy: dir,
        ...spec,
        speed: (spec.kind === 'truck' || spec.kind === 'bus' ? 1.9 : 2.35) + this.rng() * 0.95,
      });
    }

    // 街景行人（~82% 沿道路/林荫大道人行道结伴漫步过街，~18% 在公园/广场休闲散步）
    const walkRoadLen = this._walkableRoadIndices.length;
    const parkLen = this._parkIndices.length;
    const wantWalkers =
      walkRoadLen >= 2
        ? Math.min(110, Math.max(8, Math.floor(walkRoadLen * 0.65 + parkLen * 2 + this.stats.population / 95)))
        : parkLen > 0
          ? Math.min(24, parkLen * 3)
          : 0;
    while (this.walkers.length > wantWalkers) this.walkers.pop();
    let wkAttempts = 0;
    const maxWkAttempts = Math.max(24, (wantWalkers - this.walkers.length) * 4);
    while (this.walkers.length < wantWalkers && wkAttempts < maxWkAttempts) {
      wkAttempts += 1;
      const preferRoad = walkRoadLen >= 2 && (parkLen === 0 || this.rng() < 0.82);
      if (preferRoad) {
        const pickPos = (this.walkers.length * 5 + Math.floor(this.rng() * walkRoadLen)) % walkRoadLen;
        const idx = this._walkableRoadIndices[pickPos];
        const gx = idx % GRID_SIZE;
        const gy = (idx - gx) / GRID_SIZE;
        const next = this._pickNextWalkableRoad(gx, gy, -1, -1);
        if (!next) continue;
        const dx = next[0] - gx;
        const dy = next[1] - gy;
        const side = this.rng() < 0.5 ? 1 : -1;
        const jitter = (this.rng() - 0.5) * 0.05;
        const sideDist = this._getSidewalkOffset(this.tileAt(gx, gy), jitter);
        const sideOffX = side * -dy * sideDist;
        const sideOffY = side * dx * sideDist;
        const t = this.rng();
        const cx = gx + dx * t;
        const cy = gy + dy * t;
        this.walkers.push({
          mode: 'road',
          fromX: gx,
          fromY: gy,
          toX: next[0],
          toY: next[1],
          dx,
          dy,
          t,
          side,
          jitter,
          sideOffX,
          sideOffY,
          x: cx + sideOffX,
          y: cy + sideOffY,
          waiting: false,
          stride: this.rng() * Math.PI * 2,
          speed: 0.26 + this.rng() * 0.16,
          ...this._makeWalkerAppearance(),
        });
      } else if (parkLen > 0) {
        const idx = this._parkIndices[Math.floor(this.rng() * parkLen)];
        const gx = idx % GRID_SIZE;
        const gy = (idx - gx) / GRID_SIZE;
        const phase = this.rng() * Math.PI * 2;
        this.walkers.push({
          mode: 'park',
          ax: gx,
          ay: gy,
          x: gx + Math.cos(phase) * 0.26,
          y: gy + Math.sin(phase * 1.3) * 0.22,
          dx: -Math.sin(phase),
          dy: Math.cos(phase * 1.3),
          phase,
          stride: this.rng() * Math.PI * 2,
          speed: 1.05 + this.rng() * 0.65,
          ...this._makeWalkerAppearance(),
        });
      } else {
        break;
      }
    }
  }

  _tileHasTrack(gx, gy, trackType) {
    const nb = this.tileAt(gx, gy);
    if (!nb) return false;
    if (nb.building) {
      const d = FACILITY_MAP[nb.building.id];
      if (d?.trackType === trackType || d?.isTransitStation) return true;
    }
    for (const ov of getTrackOverlays(nb)) {
      const d = FACILITY_MAP[ov.id];
      if (d?.trackType === trackType) return true;
    }
    return false;
  }

  _getTrackElevation(gx, gy, trackType) {
    const t = this.tileAt(gx, gy);
    if (!t) return 0;
    for (const ov of getTrackOverlays(t)) {
      if (FACILITY_MAP[ov.id]?.trackType === trackType) {
        return Number.isFinite(ov.elevation) ? ov.elevation : 0;
      }
    }
    if (t.building) {
      const d = FACILITY_MAP[t.building.id];
      if (d?.trackType === trackType) {
        return t.building.elevation || 0;
      }
      if (d?.isTransitStation) {
        // 站点标高跟随相邻对应轨道标高，避免进出站高度跳变
        for (const [dx, dy] of DIRS) {
          const nb = this.tileAt(gx + dx, gy + dy);
          if (!nb) continue;
          for (const ov of getTrackOverlays(nb)) {
            if (FACILITY_MAP[ov.id]?.trackType === trackType) {
              return Number.isFinite(ov.elevation) ? ov.elevation : 0;
            }
          }
          if (nb.building && FACILITY_MAP[nb.building.id]?.trackType === trackType) {
            return nb.building.elevation || 0;
          }
        }
        return trackType === 'metro' ? 10 : 0;
      }
    }
    return 0;
  }

  _isGroundLevelCrossing(tile) {
    if (!tile || !tile.building) return false;
    const bDef = FACILITY_MAP[tile.building.id];
    if (!bDef?.isRoad || (tile.building.elevation || 0) !== 0) return false;
    return getTrackOverlays(tile).some((ov) => {
      const oDef = FACILITY_MAP[ov.id];
      return !!(oDef?.isTrack && (ov.elevation || 0) === 0);
    });
  }

  _hasTrafficLight(tile) {
    if (!tile || !tile.building) return false;
    const b = tile.building;
    const def = FACILITY_MAP[b.id];
    if (!def?.isRoad || def.isHighway) return false;
    if ((b.elevation || 0) !== 0) return false;
    if (tile.terrain === 'water' || b.isBridge) return false;
    if (this._isGroundLevelCrossing(tile)) return false;
    const m = b.roadMask || 0;
    const armCount = ((m & 1) ? 1 : 0) + ((m & 2) ? 1 : 0) + ((m & 4) ? 1 : 0) + ((m & 8) ? 1 : 0);
    return armCount >= 3;
  }

  hasTrafficLight(gx, gy) {
    return this._hasTrafficLight(this.tileAt(gx, gy));
  }

  getTrafficLightState(gx, gy) {
    const cycle = 12.0;
    const h = (Math.imul(gx + 17, 37) ^ Math.imul(gy + 31, 73)) >>> 0;
    const offset = (h % 12) * 1.0;
    const raw = (this.signalTime + offset) % cycle;
    const phase = raw < 0 ? raw + cycle : raw;
    let ns = 'red';
    let ew = 'red';
    if (phase < 4.6) {
      ns = 'green';
    } else if (phase < 5.6) {
      ns = 'yellow';
    } else if (phase >= 6.0 && phase < 10.6) {
      ew = 'green';
    } else if (phase >= 10.6 && phase < 11.6) {
      ew = 'yellow';
    }
    return { ns, ew, phase, cycle };
  }

  _hasGroundTrainNear(gx, gy, radius = 1.85) {
    const r2 = radius * radius;
    const checkList = (list) => {
      for (const tr of list || []) {
        const dx = tr.x - gx;
        const dy = tr.y - gy;
        if (dx * dx + dy * dy > r2) continue;
        const elev = this._getTrackElevation(Math.round(tr.x), Math.round(tr.y), tr.trackType);
        if (elev === 0) return true;
      }
      return false;
    };
    return checkList(this.trains) || checkList(this.metros);
  }

  _pickNextTrack(gx, gy, prevX, prevY, trackType) {
    const opts = [];
    for (const [dx, dy] of DIRS) {
      if (this._tileHasTrack(gx + dx, gy + dy, trackType)) {
        opts.push([gx + dx, gy + dy]);
      }
    }
    if (!opts.length) return null;
    const forward = opts.filter(([nx, ny]) => nx !== prevX || ny !== prevY);
    const pool = forward.length ? forward : opts;
    return pool[Math.floor(this.rng() * pool.length)];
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

  _stepRailList(list, dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const tr = list[i];
      if (tr.dwell > 0) {
        tr.dwell = Math.max(0, tr.dwell - dt);
        continue;
      }
      // 经过车站时适度减速，模拟真实客运停靠感
      const curTile = this.tileAt(tr.fromX, tr.fromY);
      const curDef = curTile?.building ? FACILITY_MAP[curTile.building.id] : null;
      const spdMult = curDef?.isTransitStation ? 0.58 : 1.0;

      // 预检测终点站/尽头轨折返：三节编组列车不冲出轨道尽头、直接双向平稳折返！
      const isDeadEnd =
        tr.nextX === tr.fromX && tr.nextY === tr.fromY;
      tr.t += tr.speed * spdMult * dt;

      if (isDeadEnd && tr.t >= 0.72) {
        const oldFromX = tr.fromX;
        const oldFromY = tr.fromY;
        const oldToX = tr.toX;
        const oldToY = tr.toY;
        tr.prevX = oldToX;
        tr.prevY = oldToY;
        tr.fromX = oldToX;
        tr.fromY = oldToY;
        tr.toX = oldFromX;
        tr.toY = oldFromY;
        const fwd = this._pickNextTrack(tr.toX, tr.toY, tr.fromX, tr.fromY, tr.trackType);
        tr.nextX = fwd ? fwd[0] : tr.fromX;
        tr.nextY = fwd ? fwd[1] : tr.fromY;
        tr.t = Math.max(0.18, 1 - tr.t);
        tr.dwell = 0.35;
      } else if (tr.t >= 1) {
        tr.t -= 1;
        const prevX = tr.fromX;
        const prevY = tr.fromY;
        tr.prevX = prevX;
        tr.prevY = prevY;
        tr.fromX = tr.toX;
        tr.fromY = tr.toY;
        if (!this._tileHasTrack(tr.fromX, tr.fromY, tr.trackType)) {
          list.splice(i, 1);
          continue;
        }
        let next = null;
        if (
          Number.isFinite(tr.nextX) &&
          Number.isFinite(tr.nextY) &&
          (tr.nextX !== prevX || tr.nextY !== prevY) &&
          Math.abs(tr.nextX - tr.fromX) + Math.abs(tr.nextY - tr.fromY) === 1 &&
          this._tileHasTrack(tr.nextX, tr.nextY, tr.trackType)
        ) {
          next = [tr.nextX, tr.nextY];
        } else {
          next = this._pickNextTrack(tr.fromX, tr.fromY, prevX, prevY, tr.trackType);
        }
        if (!next) {
          list.splice(i, 1);
          continue;
        }
        tr.toX = next[0];
        tr.toY = next[1];
        const lookAhead = this._pickNextTrack(tr.toX, tr.toY, tr.fromX, tr.fromY, tr.trackType);
        tr.nextX = lookAhead ? lookAhead[0] : tr.fromX;
        tr.nextY = lookAhead ? lookAhead[1] : tr.fromY;
        const arrivedDef = this.tileAt(tr.fromX, tr.fromY)?.building
          ? FACILITY_MAP[this.tileAt(tr.fromX, tr.fromY).building.id]
          : null;
        if (arrivedDef?.isTransitStation) {
          tr.dwell = 0.4;
        }
      }
      tr.x = tr.fromX + (tr.toX - tr.fromX) * tr.t;
      tr.y = tr.fromY + (tr.toY - tr.fromY) * tr.t;
    }
  }

  _stepEntities(dt) {
    // 同向车道跟车间距索引（避免车辆在同路段重叠堆叠）
    const segMap = new Map();
    for (const c of this.cars) {
      const key = ((c.fromX << 18) | (c.fromY << 12) | (c.toX << 6) | c.toY);
      let arr = segMap.get(key);
      if (!arr) {
        arr = [];
        segMap.set(key, arr);
      }
      arr.push(c);
    }

    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      const curTile = this.tileAt(c.fromX, c.fromY);
      const roadMult = this._getRoadSpeedMult(curTile);
      let spacingMult = 1;
      let braking = false;
      const segKey = ((c.fromX << 18) | (c.fromY << 12) | (c.toX << 6) | c.toY);
      const peers = segMap.get(segKey);
      if (peers && peers.length > 1) {
        let minGap = 1;
        let leadBraking = false;
        for (const other of peers) {
          if (other === c) continue;
          const gap = other.t - c.t;
          if (gap > 0 && gap < minGap) {
            minGap = gap;
            leadBraking = !!other.braking;
          }
        }
        if (minGap < 0.38) {
          if (minGap < 0.23 || (leadBraking && minGap < 0.28)) {
            spacingMult = 0;
            braking = true;
          } else {
            spacingMult = Math.max(0.14, (minGap - 0.18) / 0.2);
            if (leadBraking) braking = true;
          }
        }
      }

      if (spacingMult > 0 && c.t >= 0.2 && c.t <= 0.72) {
        const nextTile = this.tileAt(c.toX, c.toY);
        if (c.t >= 0.35 && this._isGroundLevelCrossing(nextTile) && this._hasGroundTrainNear(c.toX, c.toY, 1.85)) {
          spacingMult = 0;
          braking = true;
        } else if (c.t <= 0.58 && this._hasTrafficLight(nextTile)) {
          const axis = c.dx !== 0 ? 'ew' : 'ns';
          const sig = this.getTrafficLightState(c.toX, c.toY)[axis];
          const mustStop = sig === 'red' || (sig === 'yellow' && c.t < 0.46);
          if (mustStop) {
            if (c.t >= 0.38) {
              spacingMult = 0;
              braking = true;
            } else {
              spacingMult = Math.min(spacingMult, Math.max(0.18, (0.38 - c.t) / 0.18));
              braking = true;
            }
          }
        }
      }
      c.braking = braking || spacingMult <= 0.05;

      c.t += c.speed * roadMult * spacingMult * dt;
      if (c.t >= 1) {
        c.t -= 1;
        const prevX = c.fromX;
        const prevY = c.fromY;
        c.fromX = c.toX;
        c.fromY = c.toY;
        const nextCurTile = this.tileAt(c.fromX, c.fromY);
        if (!nextCurTile || !nextCurTile.building || !FACILITY_MAP[nextCurTile.building.id].isRoad) {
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
        c.dx = c.toX - c.fromX;
        c.dy = c.toY - c.fromY;
      }

      const activeTile = this.tileAt(c.fromX, c.fromY);
      const laneDist = this._getRoadLaneOffset(activeTile);
      const targetOffX = -c.dy * laneDist;
      const targetOffY = c.dx * laneDist;
      const laneRate = Math.min(1, dt * 8.5);
      c.laneOffX += (targetOffX - c.laneOffX) * laneRate;
      c.laneOffY += (targetOffY - c.laneOffY) * laneRate;

      // 平滑转弯朝向插值（掉头直接切换避免零向量）
      if (c.dx * c.visDx + c.dy * c.visDy < -0.5) {
        c.visDx = c.dx;
        c.visDy = c.dy;
      } else {
        const turnRate = Math.min(1, dt * 11);
        c.visDx += (c.dx - c.visDx) * turnRate;
        c.visDy += (c.dy - c.visDy) * turnRate;
        const vLen = Math.hypot(c.visDx, c.visDy);
        if (vLen > 0.001) {
          c.visDx /= vLen;
          c.visDy /= vLen;
        } else {
          c.visDx = c.dx;
          c.visDy = c.dy;
        }
      }

      c.x = c.fromX + (c.toX - c.fromX) * c.t;
      c.y = c.fromY + (c.toY - c.fromY) * c.t;
      c.renderX = c.x + c.laneOffX;
      c.renderY = c.y + c.laneOffY;
      c.nx = c.toX;
      c.ny = c.toY;
    }

    this._stepRailList(this.trains, dt);
    this._stepRailList(this.metros, dt);

    for (const hw of this.highwayCars) {
      hw.pos += hw.dir * hw.speed * dt;
      if (hw.dir > 0 && hw.pos > MAX_GRID_SIZE + 2) hw.pos = -2;
      else if (hw.dir < 0 && hw.pos < -2) hw.pos = MAX_GRID_SIZE + 2;
    }

    for (let i = this.walkers.length - 1; i >= 0; i--) {
      const w = this.walkers[i];
      if (w.mode === 'road') {
        let waiting = false;
        if (w.t >= 0.48 && w.t <= 0.58) {
          const nextTile = this.tileAt(w.toX, w.toY);
          if (this._hasTrafficLight(nextTile)) {
            const axis = w.dx !== 0 ? 'ew' : 'ns';
            if (this.getTrafficLightState(w.toX, w.toY)[axis] !== 'green') {
              waiting = true;
            }
          }
        }
        w.waiting = waiting;
        if (!waiting) {
          w.t += w.speed * dt;
          w.stride += w.speed * dt * 14;
        }
        if (w.t >= 1) {
          w.t -= 1;
          const prevX = w.fromX;
          const prevY = w.fromY;
          w.fromX = w.toX;
          w.fromY = w.toY;
          if (!this._isWalkableRoad(w.fromX, w.fromY)) {
            this.walkers.splice(i, 1);
            continue;
          }
          const next = this._pickNextWalkableRoad(w.fromX, w.fromY, prevX, prevY);
          if (!next) {
            this.walkers.splice(i, 1);
            continue;
          }
          w.toX = next[0];
          w.toY = next[1];
          w.dx = w.toX - w.fromX;
          w.dy = w.toY - w.fromY;
        }
        const sideDist = this._getSidewalkOffset(this.tileAt(w.fromX, w.fromY), w.jitter || 0);
        const targetOffX = w.side * -w.dy * sideDist;
        const targetOffY = w.side * w.dx * sideDist;
        const sRate = Math.min(1, dt * 6.5);
        w.sideOffX += (targetOffX - w.sideOffX) * sRate;
        w.sideOffY += (targetOffY - w.sideOffY) * sRate;
        const cx = w.fromX + (w.toX - w.fromX) * w.t;
        const cy = w.fromY + (w.toY - w.fromY) * w.t;
        w.x = cx + w.sideOffX;
        w.y = cy + w.sideOffY;
      } else {
        w.phase += w.speed * dt;
        w.stride += w.speed * dt * 4.5;
        const nx = w.ax + Math.cos(w.phase) * 0.26;
        const ny = w.ay + Math.sin(w.phase * 1.3) * 0.22;
        w.dx = nx - w.x;
        w.dy = ny - w.y;
        w.x = nx;
        w.y = ny;
      }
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
      ['bus_stop', 1, 1],
      ['hospital', 2, 1],
      ['metro_station', 2, 1],
      ['rail_hub', 2, 1],
      ['water_park', 2, 1],
      ['sports_arena', 2, 1],
      ['grand_hotel', 2, 1],
      ['university', 3, 1],
      ['stadium', 3, 1],
      ['central_park', 3, 1],
      ['tower', 3, 1],
      ['eiffel_tower', 3, 1],
      ['tokyo_tower', 3, 1],
      ['big_ben', 4, 1],
      ['opera_house', 4, 1],
      ['statue_liberty', 4, 1],
      ['burj_khalifa', 5, 1],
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
