// 《理想之城 · POCKET MAYOR》新手市长交互式引导系统与示范大都会生成器
import { FACILITY_MAP, GUIDELINE_REWARD } from './config.js';
import { CityEngine } from './engine.js';

export const GUIDELINE_STEPS = [
  {
    id: 'intro',
    chapter: '01',
    chapterTitle: '小镇初建',
    title: '就任新市长',
    shortTask: '开启建城之旅',
    category: 'roads',
    facility: 'road',
    advisorRole: 'secretary',
    targetCount: 1,
    speech: (city) => `欢迎就任「${city}」市长！让我们一起规划一座令人向往的梦想大都会吧！`,
  },
  {
    id: 'road',
    chapter: '01',
    title: '铺设城市道路',
    shortTask: '沿虚线铺设 2 段道路',
    category: 'roads',
    facility: 'road',
    advisorRole: 'secretary',
    targetCount: 2,
    speech: () => '您好市长！城市发展交通先行——点击「道路」在金色虚线框处铺设 2 段柏油大道吧！',
  },
  {
    id: 'residential',
    chapter: '01',
    title: '建造首批住宅',
    shortTask: '沿道路建 3 处住宅区',
    category: 'zones',
    facility: 'residential',
    advisorRole: 'foreman',
    targetCount: 3,
    speech: () => '道路贯通啦！切换到「分区 → 住宅区」，沿道路建造 3 处温馨家园迎接市民入住！',
  },
  {
    id: 'power',
    chapter: '01',
    title: '点亮城市电网',
    shortTask: '建造 1 座发电设施',
    category: 'utilities',
    facility: 'wind_turbine',
    autoBlueprint: 'power',
    advisorRole: 'power',
    targetCount: 1,
    speech: () => '不少市民已经入住啦！大家反映家里需要通电，快在「水电」里建 1 座风力电站吧！',
  },
  {
    id: 'water',
    chapter: '01',
    title: '接通城市供水',
    shortTask: '建造 1 座供水设施',
    category: 'utilities',
    facility: 'water_tower',
    autoBlueprint: 'water',
    advisorRole: 'water',
    targetCount: 1,
    speech: () => '全城灯火通明了！再建 1 座「城市水塔」保障洁净自来水，幸福度会立刻飙升！',
  },
  {
    id: 'commercial',
    chapter: '01',
    title: '打造活力商圈',
    shortTask: '沿道路建 1 处商业街',
    category: 'zones',
    facility: 'commercial',
    advisorRole: 'secretary',
    targetCount: 1,
    speech: () => '水电齐备、安居乐业！最后沿路建 1 处「商业街」，带动就业与每日税收吧！',
  },
  {
    id: 'finale',
    chapter: '01',
    title: '领取建城嘉奖',
    shortTask: `领取 $${GUIDELINE_REWARD} 或观摩示范大都会`,
    category: null,
    facility: null,
    advisorRole: 'secretary',
    targetCount: 1,
    speech: () => `太出色了市长！请领取 $${GUIDELINE_REWARD} 建城启动金，还可一键「观摩示范大都市」获取规划灵感！`,
  },
];

export class GuidelineController {
  constructor() {
    this.active = false;
    this.completed = false;
    this.stepIndex = 0;
    this.introTimer = 0;
    this.stepTimer = 0;
    this.baseRoadCount = 4;
    this.rewardClaimed = false;
    this.visitedShowcase = false;
  }

  start(engine, { skipIntro = false } = {}) {
    this.active = true;
    this.completed = false;
    this.stepIndex = skipIntro ? 1 : 0;
    this.introTimer = 0;
    this.stepTimer = 0;
    this.baseRoadCount = engine ? engine.stats.roadCount : 4;
    this.rewardClaimed = false;
    this.visitedShowcase = false;
    if (engine) {
      engine.tutorialDone = false;
      this.syncProgress(engine);
    }
  }

  stop(engine, markDone = true) {
    this.active = false;
    if (markDone) {
      this.completed = true;
      if (engine) engine.tutorialDone = true;
    }
  }

  dismissIntro() {
    if (this.active && this.currentStep && this.currentStep.id === 'intro') {
      this.stepIndex = 1;
      this.stepTimer = 0;
      return true;
    }
    return false;
  }

  get currentStep() {
    if (!this.active) return null;
    return GUIDELINE_STEPS[this.stepIndex] || null;
  }

  get isIntro() {
    return this.active && this.currentStep && this.currentStep.id === 'intro';
  }

  step(dt, engine) {
    if (!this.active) return null;
    this.stepTimer += dt;
    if (this.isIntro) {
      this.introTimer += dt;
      if (this.introTimer >= 2.0) {
        this.stepIndex = 1;
        this.stepTimer = 0;
        return { advanced: true, step: this.currentStep };
      }
      return null;
    }
    return this.syncProgress(engine);
  }

  getProgress(engine) {
    const st = this.currentStep;
    if (!st || !engine) return { cur: 0, target: 1, done: false };
    const s = engine.stats;
    if (st.id === 'road') {
      const cur = Math.max(0, s.roadCount - this.baseRoadCount);
      return { cur: Math.min(st.targetCount, cur), target: st.targetCount, done: cur >= st.targetCount };
    }
    if (st.id === 'residential') {
      const cur = s.counts.residential || 0;
      return { cur: Math.min(st.targetCount, cur), target: st.targetCount, done: cur >= st.targetCount };
    }
    if (st.id === 'power') {
      const cur = s.powerFacilities || 0;
      return { cur: Math.min(st.targetCount, cur), target: st.targetCount, done: cur >= st.targetCount };
    }
    if (st.id === 'water') {
      const cur = s.waterFacilities || 0;
      return { cur: Math.min(st.targetCount, cur), target: st.targetCount, done: cur >= st.targetCount };
    }
    if (st.id === 'commercial') {
      const cur = s.counts.commercial || 0;
      return { cur: Math.min(st.targetCount, cur), target: st.targetCount, done: cur >= st.targetCount };
    }
    if (st.id === 'finale') {
      return { cur: this.rewardClaimed ? 1 : 0, target: 1, done: this.rewardClaimed };
    }
    return { cur: 0, target: 1, done: false };
  }

  syncProgress(engine) {
    if (!this.active || !engine || this.isIntro) return null;
    let advanced = false;
    while (this.active && this.currentStep && this.currentStep.id !== 'finale') {
      const prog = this.getProgress(engine);
      if (!prog.done) break;
      this.stepIndex += 1;
      this.stepTimer = 0;
      advanced = true;
      if (this.stepIndex >= GUIDELINE_STEPS.length) {
        this.stop(engine, true);
        break;
      }
    }
    return advanced ? { advanced: true, step: this.currentStep } : null;
  }

  claimReward(engine) {
    if (!this.active || this.rewardClaimed || !engine) return { ok: false };
    this.rewardClaimed = true;
    engine.grantBonus(GUIDELINE_REWARD, '新任市长建城嘉奖');
    this.stop(engine, true);
    return { ok: true, reward: GUIDELINE_REWARD };
  }

  // 动态计算当前引导步骤在地图上的推荐高亮地块（适配全部 3 张地形）
  getTargetTiles(engine) {
    const st = this.currentStep;
    if (!st || !engine || st.id === 'intro' || st.id === 'finale') return [];
    const [hx, hy] = engine.stats.cityHallPos;
    const valid = (x, y, facId) => {
      const r = engine.canBuild(x, y, facId);
      return r.ok;
    };

    if (st.id === 'road') {
      const row = engine.mapDef.highwayRow ?? hy + 1;
      const candidates = [
        [hx - 2, row],
        [hx - 3, row],
        [hx + 2, row],
        [hx + 3, row],
        [hx, row + 2],
      ];
      const out = [];
      for (const [x, y] of candidates) {
        if (valid(x, y, 'road') && engine.isAdjacentToRoad(x, y)) out.push({ x, y });
        if (out.length >= 2) break;
      }
      if (!out.length) {
        for (const t of engine.grid) {
          if (valid(t.x, t.y, 'road') && engine.isAdjacentToRoad(t.x, t.y)) {
            out.push({ x: t.x, y: t.y });
            if (out.length >= 2) break;
          }
        }
      }
      return out;
    }

    if (st.id === 'residential' || st.id === 'commercial') {
      const facId = st.facility;
      const pref =
        st.id === 'residential'
          ? [
              [hx - 1, hy],
              [hx + 1, hy],
              [hx - 1, hy + 2],
              [hx - 2, hy],
              [hx + 1, hy + 2],
              [hx - 2, hy + 2],
            ]
          : [
              [hx + 1, hy + 2],
              [hx + 2, hy],
              [hx + 2, hy + 2],
              [hx - 2, hy + 2],
            ];
      const out = [];
      const seen = new Set();
      for (const [x, y] of pref) {
        const k = `${x},${y}`;
        if (!seen.has(k) && valid(x, y, facId) && engine.isAdjacentToRoad(x, y)) {
          seen.add(k);
          out.push({ x, y });
          if (out.length >= (st.id === 'residential' ? 3 : 2)) break;
        }
      }
      if (!out.length) {
        for (const t of engine.grid) {
          if (valid(t.x, t.y, facId) && engine.isAdjacentToRoad(t.x, t.y)) {
            out.push({ x: t.x, y: t.y });
            if (out.length >= 2) break;
          }
        }
      }
      return out;
    }

    if (st.id === 'power' || st.id === 'water') {
      const facId = st.facility;
      const pref =
        st.id === 'power'
          ? [
              [2, 3],
              [2, 2],
              [3, 2],
              [1, 3],
              [hx - 3, hy - 1],
            ]
          : [
              [2, 4],
              [3, 4],
              [hx + 2, hy + 2],
              [hx - 2, hy + 2],
            ];
      for (const [x, y] of pref) {
        if (valid(x, y, facId)) return [{ x, y }];
      }
      for (const t of engine.grid) {
        if (valid(t.x, t.y, facId)) return [{ x: t.x, y: t.y }];
      }
    }
    return [];
  }
}

// 生成一座生机勃勃的 Lv.5「示范大都会」供新手市长观摩汲取规划灵感（完全独立，不影响玩家存档）
export function createShowcaseCity(mapId = 'sunny_bay') {
  let seed = 884217;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const eng = new CityEngine({ mapId, cityName: '天际湾', rng });
  eng.mayorTier = 5;
  eng.cash = 128600;
  eng.day = 36;
  eng.tutorialDone = true;

  // 铺设纵横林荫大道主干网 + 滨海景致支路
  for (let x = 0; x <= 9; x++) eng.build(x, 5, 'avenue');
  for (let y = 2; y <= 8; y++) eng.build(5, y, 'avenue');
  for (let x = 2; x <= 8; x++) eng.build(x, 8, 'avenue');
  for (let y = 2; y <= 8; y++) eng.build(2, y, 'road');
  for (let y = 2; y <= 7; y++) eng.build(8, y, 'road');

  const placements = [
    // 清洁能源与水务集群
    [1, 1, 'wind_turbine'],
    [2, 1, 'wind_turbine'],
    [1, 2, 'solar_plant'],
    [1, 3, 'solar_plant'],
    [1, 4, 'solar_plant'],
    [8, 9, 'water_pump'],
    [7, 9, 'water_pump'],
    [1, 6, 'water_tower'],
    // 核心地标与公共服务
    [8, 6, 'tower'],
    [3, 3, 'central_park'],
    [3, 6, 'stadium'],
    [4, 3, 'hospital'],
    [6, 3, 'university'],
    [7, 3, 'school'],
    [4, 7, 'fire_station'],
    [6, 7, 'police_station'],
    [9, 4, 'bus_stop'],
    [3, 4, 'plaza'],
    [7, 4, 'plaza'],
    [4, 6, 'park'],
    [7, 6, 'park'],
    // 摩天住宅与繁华金融天际线（确保人口稳超 1,400+，尽显 Lv.5 国际名城气势）
    [4, 4, 'residential'],
    [6, 4, 'commercial'],
    [6, 6, 'commercial'],
    [3, 7, 'residential'],
    [7, 7, 'commercial'],
    [3, 9, 'residential'],
    [4, 9, 'residential'],
    [5, 9, 'residential'],
    [6, 9, 'residential'],
    [9, 3, 'commercial'],
    [9, 6, 'residential'],
    [1, 7, 'residential'],
    [1, 8, 'industrial'],
    [3, 2, 'residential'],
    [4, 2, 'residential'],
    [6, 2, 'residential'],
    [7, 2, 'commercial'],
    [9, 7, 'residential'],
    [0, 4, 'residential'],
    [0, 6, 'commercial'],
  ];

  for (const [x, y, id] of placements) {
    eng.build(x, y, id);
  }

  // 将主力社区与商务楼升级为 Lv.3 天际摩天楼集群
  for (const t of eng.grid) {
    if (!t.building) continue;
    const def = FACILITY_MAP[t.building.id];
    if (t.building.id === 'city_hall') {
      t.building.level = 3;
    } else if (def.zone) {
      t.building.level = (t.x + t.y) % 4 === 0 ? 2 : 3;
      if (def.zone === 'R') t.building.pop = def.popCap[t.building.level - 1];
      else t.building.jobs = def.jobsCap[t.building.level - 1];
    }
  }

  eng.policies.green_subsidy = true;
  eng.policies.free_transit = true;
  eng.policies.night_market = true;
  eng.recompute();
  eng._syncAmbientEntities();
  eng.drainEvents();
  return eng;
}
