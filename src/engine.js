// 《理想之城 · POCKET MAYOR》纯逻辑城市模拟引擎（12x12 等距网格、水电网、服务覆盖、RCI 成长、预算税收、市长晋升与车辆行人模拟）
import {
  GRID_SIZE,
  DAY_DURATION,
  FACILITIES,
  FACILITY_MAP,
  MAYOR_TIERS,
  MAYOR_QUESTS,
  POLICIES,
  TAX_LEVELS,
  CITY_EVENTS,
  MAPS,
  MAP_BY_ID,
} from './config.js';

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
      pollution: new Float32Array(n),
      landValue: new Float32Array(n),
      happiness: new Float32Array(n),
      cleanTech: new Uint8Array(n),
    };
  }

  _initFreshMap() {
    this.grid = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const idx = y * GRID_SIZE + x;
        const terrain = this.mapDef.terrainAt(x, y);
        this.grid.push({ x, y, idx, terrain, building: null });
      }
    }
    // 预置市政厅与初始迎宾大道，让开局 1 秒就有城市生气
    const [hx, hy] = this.mapDef.cityHallPos;
    this.tileAt(hx, hy).building = this._makeBuilding('city_hall', 1);
    for (const [rx, ry] of this.mapDef.starterRoads) {
      const t = this.tileAt(rx, ry);
      if (t && t.terrain !== 'water' && !t.building) {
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
      roadMask: 0,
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

    this.grid = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const idx = y * GRID_SIZE + x;
        const terrain = this.mapDef.terrainAt(x, y);
        this.grid.push({ x, y, idx, terrain, building: null });
      }
    }
    let hasHall = false;
    if (Array.isArray(s.buildings)) {
      for (const item of s.buildings) {
        if (!item || !FACILITY_MAP[item.id]) continue;
        const t = this.tileAt(item.x, item.y);
        if (!t || t.terrain === 'water') continue;
        const b = this._makeBuilding(item.id, clamp(Math.floor(item.level || 1), 1, 3));
        b.pop = Math.max(0, Number(item.pop) || 0);
        b.jobs = Math.max(0, Number(item.jobs) || 0);
        b.growth = clamp(Number(item.growth) || 0, 0, 100);
        t.building = b;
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
      buildings,
    };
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

  canBuild(x, y, facilityId) {
    const def = FACILITY_MAP[facilityId];
    if (!def) return { ok: false, reason: '未知设施' };
    const tile = this.tileAt(x, y);
    if (!tile) return { ok: false, reason: '超出城市范围' };
    if (tile.terrain === 'water') return { ok: false, reason: '水域不可直接建造' };
    if (def.tier > this.mayorTier) {
      return { ok: false, reason: `需晋升至 Lv.${def.tier} 市长解锁` };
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

    this.recompute();
    this._syncAmbientEntities();
    const popDelta = Math.max(0, this.stats.population - popBefore);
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
    });
    this._checkTierUps();
    return { ok: true, tile, cost: check.cost, waterfrontBonus: check.waterfrontBonus };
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
    this._checkTierUps();
    return { ok: true, level: b.level, cost: info.cost };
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
    f.pollution.fill(0);
    f.landValue.fill(55);
    f.happiness.fill(64);
    f.cleanTech.fill(0);

    const counts = {};
    for (const fac of FACILITIES) counts[fac.id] = 0;

    let cityHallPos = [...this.mapDef.cityHallPos];
    let cityHallLevel = 1;
    let powerSupply = 0;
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
      const def = FACILITY_MAP[b.id];
      counts[b.id] = (counts[b.id] || 0) + 1;

      if (b.id === 'city_hall') {
        cityHallPos = [tile.x, tile.y];
        cityHallLevel = b.level;
        powerSupply += def.powerGen + (b.level - 1) * 16;
        waterSupply += def.waterGen + (b.level - 1) * 16;
      } else {
        if (def.powerGen) {
          powerSupply += def.powerGen;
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

      if (def.radius && (def.serviceType || def.happyBonus || def.scrub || def.isUniversity)) {
        const rad = def.radius;
        for (let y = 0; y < GRID_SIZE; y++) {
          for (let x = 0; x < GRID_SIZE; x++) {
            const d = Math.hypot(x - tile.x, y - tile.y);
            if (d > rad) continue;
            const falloff = 1 - (d / (rad + 0.6)) * 0.5;
            const idx = y * GRID_SIZE + x;
            if (def.serviceType === 'fire') f.fire[idx] = Math.min(1, f.fire[idx] + falloff);
            if (def.serviceType === 'police') f.police[idx] = Math.min(1, f.police[idx] + falloff);
            if (def.serviceType === 'health') f.health[idx] = Math.min(1, f.health[idx] + falloff);
            if (def.serviceType === 'edu') f.edu[idx] = Math.min(1, f.edu[idx] + falloff);
            if (def.serviceType === 'park') f.park[idx] = Math.min(1, f.park[idx] + falloff);
            if (def.serviceType === 'transit') f.transit[idx] = Math.min(1, f.transit[idx] + falloff);
            if (def.isUniversity) f.cleanTech[idx] = 1;
            if (def.happyBonus) f.happiness[idx] += def.happyBonus * falloff;
            if (def.scrub) f.pollution[idx] -= def.scrub * falloff;
          }
        }
      }
    }

    // 污染投射（若理工学院已覆盖产业园，污染降低 72% 变为清洁科创园）
    const greenPolMult = this.policies.green_subsidy ? 0.72 : 1.0;
    for (const tile of this.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (!def.pollution || !def.radius) continue;

      const cleanTech = b.id === 'industrial' && (f.cleanTech[tile.idx] === 1 || hasUniversity);
      b.cleanTech = cleanTech;
      const polBase = def.pollution * (cleanTech ? 0.28 : 1.0) * greenPolMult;
      const rad = def.radius;
      for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
          const d = Math.hypot(x - tile.x, y - tile.y);
          if (d > rad) continue;
          const idx = y * GRID_SIZE + x;
          f.pollution[idx] += polBase * (1 - d / (rad + 0.5));
        }
      }
    }

    // 5) 合成全图每格的污染、幸福度与地价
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

    for (let i = 0; i < n; i++) {
      const tile = this.grid[i];
      const pol = Math.max(0, f.pollution[i] - globalScrub);
      f.pollution[i] = pol;

      const waterAdj = this.isAdjacentToWater(tile.x, tile.y) ? 8 : 0;
      const svcCount =
        (f.fire[i] > 0.2 ? 1 : 0) +
        (f.police[i] > 0.2 ? 1 : 0) +
        (f.health[i] > 0.2 ? 1 : 0) +
        (f.edu[i] > 0.2 ? 1 : 0) +
        (f.park[i] > 0.2 ? 1 : 0);

      let happy = f.happiness[i] + globalHappy + policyHappy + buffHappy + taxObj.happyDelta + waterAdj - pol * 1.15;
      if (tile.building) {
        if (!tile.building.powered) happy -= 22;
        if (!tile.building.watered) happy -= 22;
        if (!tile.building.hasRoad) happy -= 18;
      }
      f.happiness[i] = clamp(happy, 10, 100);
      f.landValue[i] = clamp(42 + waterAdj * 1.2 + svcCount * 10 + f.park[i] * 14 + f.transit[i] * 8 - pol * 0.9, 10, 100);

      if (tile.building) {
        tile.building.pollution = Math.round(pol);
        tile.building.happiness = Math.round(f.happiness[i]);
        tile.building.landValue = Math.round(f.landValue[i]);
      }
    }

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
        tourismRev += def.tourism * tourMult;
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
            resRev += def.taxBase[lvIdx] * occ * taxObj.mult * happyMult * connBonus;
          }
        } else if (def.zone === 'C') {
          totalJobs += b.jobs;
          if (operational) {
            const transitBonus = 1 + f.transit[tile.idx] * 0.22 + f.edu[tile.idx] * 0.14;
            comRev += def.taxBase[lvIdx] * taxObj.mult * comMult * transitBonus * happyMult * connBonus;
          }
        } else if (def.zone === 'I') {
          totalJobs += b.jobs;
          if (operational) {
            const techBonus = b.cleanTech ? 1.24 : 1.0;
            indRev += def.taxBase[lvIdx] * taxObj.mult * indMult * techBonus * connBonus;
          }
        }
      }
    }

    const avgHappiness = happyWeight > 0
      ? clamp(happySum / happyWeight, 15, 100)
      : clamp(72 + globalHappy + policyHappy + taxObj.happyDelta, 20, 100);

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
          const gain = (20 + Math.max(0, b.happiness - 58) * 0.7 + svcCount * 6) * growthMult;
          b.growth = Math.min(100, b.growth + gain);
          if (b.growth >= 100) {
            b.level += 1;
            b.growth = 0;
            this.events.push({ type: 'upgrade', x: tile.x, y: tile.y, idx: tile.idx, level: b.level, auto: true });
          }
        }
      }
    }

    // 2) 递减市政债与临时活动增益
    for (let i = this.bonds.length - 1; i >= 0; i--) {
      this.bonds[i].remainingDays -= 1;
      if (this.bonds[i].remainingDays <= 0) this.bonds.splice(i, 1);
    }
    for (let i = this.activeBuffs.length - 1; i >= 0; i--) {
      this.activeBuffs[i].daysLeft -= 1;
      if (this.activeBuffs[i].daysLeft <= 0) this.activeBuffs.splice(i, 1);
    }

    // 3) 重算并入账当日净收支
    this.recompute();
    const net = this.stats.netIncome;
    this.cash = Math.max(-500, this.cash + net);
    if (this.stats.revenue > 0) this.totalEarned += this.stats.revenue;

    const [hx, hy] = this.stats.cityHallPos;
    this.events.push({ type: 'dayTick', day: this.day, net, pop: this.stats.population, hallX: hx, hallY: hy });

    // 4) 检查市长晋升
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

    // 2) 找到可用空地（优先邻近道路，或延伸道路）
    const roadAdjEmpty = [];
    const anyEmpty = [];
    for (const t of this.grid) {
      if (t.terrain === 'water' || t.building) continue;
      anyEmpty.push(t);
      if (this.isAdjacentToRoad(t.x, t.y)) roadAdjEmpty.push(t);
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
      const id = this.mayorTier >= 2 && this.cash >= 460 ? 'solar_plant' : 'wind_turbine';
      const t = pickBest(anyEmpty);
      if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
    }
    if (this.stats.waterDemand + 18 >= this.stats.waterSupply) {
      const id = this.mayorTier >= 2 && this.cash >= 420 ? 'water_pump' : 'water_tower';
      const t = pickBest(anyEmpty, id === 'water_pump');
      if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
    }

    // 4) 道路延伸（保证充足临路地块）
    if (roadAdjEmpty.length < 4) {
      const roadNext = anyEmpty.filter((t) => this.isAdjacentToRoad(t.x, t.y));
      const t = pickBest(roadNext.length ? roadNext : anyEmpty);
      const id = this.mayorTier >= 2 && this.cash >= 260 ? 'avenue' : 'road';
      if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
    }

    // 5) 关键公共服务与地标（驱动市长晋升）
    const svcPlan = [
      ['fire_station', 1, 1],
      ['park', 1, 2],
      ['police_station', 2, 1],
      ['school', 2, 1],
      ['plaza', 2, 1],
      ['bus_stop', 2, 1],
      ['hospital', 3, 1],
      ['university', 3, 1],
      ['stadium', 3, 1],
      ['central_park', 4, 1],
      ['tower', 4, 1],
    ];
    for (const [id, tier, minCount] of svcPlan) {
      if (this.mayorTier >= tier && (this.stats.counts[id] || 0) < minCount) {
        const t = pickBest(FACILITY_MAP[id].needsRoad ? roadAdjEmpty : anyEmpty);
        if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
      }
    }

    // 6) 按 R / C / I 需求修建住宅、商业、产业
    const r = this.stats.counts.residential || 0;
    const c = this.stats.counts.commercial || 0;
    const ind = this.stats.counts.industrial || 0;
    let zoneId = 'residential';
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
