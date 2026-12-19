// 《理想之城 · POCKET MAYOR》参考视频 1:1 交互式新手引导状态机与 Lv.36 示范大都会生成器
import { GUIDELINE_REWARD } from './config.js';
import { CityEngine } from './engine.js';

export const GUIDELINE_STEPS = [
  {
    id: 'intro',
    chapter: '01',
    chapterTitle: '小镇初建',
    title: '就任新市长',
    shortTask: '开启建城之旅',
    panel: null,
    facility: null,
    advisorRole: 'secretary',
    targetCount: 1,
    rewardBills: 0,
    rewardCash: 0,
    speech: () => '欢迎就任市长！现在就开始建设一座宏伟的理想都市吧！',
  },
  {
    id: 'road',
    chapter: '01',
    title: '铺设城市道路',
    shortTask: '铺设城市道路',
    panel: 'road',
    facility: 'road',
    advisorRole: 'secretary',
    targetCount: 2,
    rewardBills: 0,
    rewardCash: 0,
    highlightKeyword: '道路按钮',
    speech: () => '您好市长！现在就开始建设一座宏伟的都市吧！请您点击右下角道路按钮先进行道路建设吧',
  },
  {
    id: 'residential',
    chapter: '01',
    title: '建造首批住宅',
    shortTask: '沿道路建3个住宅',
    panel: 'zones',
    facility: 'residential',
    advisorRole: 'secretary',
    trayAdvisorRole: 'foreman',
    targetCount: 3,
    rewardBills: 2,
    rewardCash: 150,
    speech: () => '让我们建造一些住宅吧！请点击右下角住宅按钮，在道路旁安置3座温馨住宅。',
  },
  {
    id: 'power',
    chapter: '01',
    title: '点亮城市电网',
    shortTask: '沿道路建1个电厂',
    panel: 'power',
    facility: 'wind_turbine',
    autoBlueprint: 'power',
    advisorRole: 'secretary',
    trayAdvisorRole: 'power',
    targetCount: 1,
    rewardBills: 2,
    rewardCash: 180,
    speech: () => '有不少模拟市民入住了！市民反映需要通电，接下来我们来建造电厂吧！',
  },
  {
    id: 'water',
    chapter: '01',
    title: '接通城市供水',
    shortTask: '沿道路建1个水塔',
    panel: 'water',
    facility: 'water_tower',
    autoBlueprint: 'water',
    advisorRole: 'secretary',
    trayAdvisorRole: 'water',
    targetCount: 1,
    rewardBills: 2,
    rewardCash: 180,
    speech: () => '我们的小镇成功有了自己的电力系统！市民都点亮了自己的灯。只要我们继续把水厂建造一下就好啦！',
  },
  {
    id: 'visit',
    chapter: '01',
    title: '观摩示范城市',
    shortTask: '观摩1个城市',
    panel: null,
    facility: null,
    advisorRole: 'secretary',
    targetCount: 1,
    rewardBills: 2,
    rewardCash: 0,
    speech: () => '邻近市长向您发出邀请，请您去看看他们的模拟城市！',
  },
  {
    id: 'finale',
    chapter: '01',
    title: '领取建城嘉奖',
    shortTask: `领取 $${GUIDELINE_REWARD} 建城启动金`,
    panel: null,
    facility: null,
    advisorRole: 'secretary',
    targetCount: 1,
    rewardBills: 4,
    rewardCash: GUIDELINE_REWARD,
    speech: () => `带着新的思路与信心，领取 $${GUIDELINE_REWARD} 建城启动金，把您的模拟城市建设得更精彩！`,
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
    this.readyToClaim = false;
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
    this.readyToClaim = false;
    if (engine) {
      engine.tutorialDone = false;
      this.syncProgress(engine, { autoAdvance: false });
    }
  }

  stop(engine, markDone = true) {
    this.active = false;
    this.readyToClaim = false;
    if (markDone) {
      this.completed = true;
      if (engine) engine.tutorialDone = true;
    }
  }

  dismissIntro() {
    if (this.active && this.currentStep && this.currentStep.id === 'intro') {
      this.stepIndex = 1;
      this.stepTimer = 0;
      this.readyToClaim = false;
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

  // 右下角渐进解锁按钮状态（与参考视频完全一致：道路 -> 住宅 -> 市政水电）
  getUnlockedButtons() {
    if (!this.active) {
      return { road: true, zones: true, services: true };
    }
    const idx = this.stepIndex;
    return {
      road: idx >= 1,
      zones: idx >= 2,
      services: idx >= 3,
    };
  }

  step(dt, engine) {
    if (!this.active) return null;
    this.stepTimer += dt;
    if (this.isIntro) {
      this.introTimer += dt;
      if (this.introTimer >= 2.2) {
        this.stepIndex = 1;
        this.stepTimer = 0;
        return { advanced: true, step: this.currentStep };
      }
      return null;
    }
    return null;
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
    if (st.id === 'visit') {
      const cur = this.visitedShowcase ? 1 : 0;
      return { cur, target: 1, done: this.visitedShowcase };
    }
    if (st.id === 'finale') {
      return { cur: this.rewardClaimed ? 1 : 0, target: 1, done: this.rewardClaimed };
    }
    return { cur: 0, target: 1, done: false };
  }

  // autoAdvance=true 用于无头测试；交互 UI 下 residential/power/water 会先亮起绿色 ✓ 等玩家点击任务胶囊领奖飞钞！
  syncProgress(engine, { autoAdvance = true } = {}) {
    if (!this.active || !engine || this.isIntro) return null;
    let advanced = false;
    while (this.active && this.currentStep && this.currentStep.id !== 'finale') {
      const st = this.currentStep;
      const prog = this.getProgress(engine);
      if (!prog.done) {
        this.readyToClaim = false;
        break;
      }
      const needsClickClaim = !autoAdvance && (st.id === 'residential' || st.id === 'power' || st.id === 'water');
      if (needsClickClaim) {
        this.readyToClaim = true;
        break;
      }
      this.stepIndex += 1;
      this.stepTimer = 0;
      this.readyToClaim = false;
      advanced = true;
      if (this.stepIndex >= GUIDELINE_STEPS.length) {
        this.stop(engine, true);
        break;
      }
    }
    return advanced ? { advanced: true, step: this.currentStep } : { advanced: false, readyToClaim: this.readyToClaim };
  }

  // 玩家点击左下角绿色 ✓ 任务胶囊领取本步骤钞票与金币奖励并进入下一步
  claimStepReward(engine) {
    if (!this.active || !this.currentStep || !engine) return { ok: false };
    const st = this.currentStep;
    if (st.id === 'finale') return this.claimReward(engine);
    const prog = this.getProgress(engine);
    if (!prog.done) return { ok: false };

    const bills = st.rewardBills || 0;
    const cash = st.rewardCash || 0;
    if (bills > 0 || cash > 0) {
      engine.grantBonus(cash, `完成：${st.shortTask}`, bills);
    }
    this.readyToClaim = false;
    this.stepIndex += 1;
    this.stepTimer = 0;
    if (this.stepIndex >= GUIDELINE_STEPS.length) {
      this.stop(engine, true);
    }
    return { ok: true, bills, cash, nextStep: this.currentStep };
  }

  markShowcaseVisited(engine) {
    this.visitedShowcase = true;
    if (this.active && this.currentStep && this.currentStep.id === 'visit') {
      this.stepIndex += 1;
      this.stepTimer = 0;
      this.readyToClaim = false;
      if (engine) engine.grantBonus(0, '完成：观摩示范城市', 2);
    }
  }

  claimReward(engine) {
    if (!this.active || this.rewardClaimed || !engine) return { ok: false };
    this.rewardClaimed = true;
    engine.grantBonus(GUIDELINE_REWARD, '新任市长建城嘉奖', 4);
    this.stop(engine, true);
    return { ok: true, reward: GUIDELINE_REWARD, bills: 4 };
  }

  // 动态计算当前引导步骤在地图上的推荐高亮地块（精准贴合高速收费口 -> 十字道路 -> 临路住宅/电厂/水塔）
  getTargetTiles(engine) {
    const st = this.currentStep;
    if (!st || !engine || st.id === 'intro' || st.id === 'visit' || st.id === 'finale') return [];
    const [hx, hy] = engine.stats.cityHallPos;
    const valid = (x, y, facId) => engine.canBuild(x, y, facId).ok;

    if (st.id === 'road') {
      const row = engine.mapDef.highwayRow ?? hy + 1;
      // 优先引导从左上高速入口沿 row 向右连入市政道路，再做纵向支路
      const seg1 = [
        [0, row],
        [1, row],
        [2, row],
        [3, row],
      ].filter(([x, y]) => valid(x, y, 'road'));
      if (seg1.length >= 2) return seg1.map(([x, y]) => ({ x, y }));

      const seg2 = [
        [3, row + 1],
        [3, row + 2],
        [3, row + 3],
      ].filter(([x, y]) => valid(x, y, 'road'));
      if (seg2.length >= 2) return seg2.map(([x, y]) => ({ x, y }));

      const out = [];
      for (const t of engine.grid) {
        if (valid(t.x, t.y, 'road') && engine.isAdjacentToRoad(t.x, t.y)) {
          out.push({ x: t.x, y: t.y });
          if (out.length >= 3) break;
        }
      }
      return out;
    }

    if (st.id === 'residential') {
      const row = engine.mapDef.highwayRow ?? hy + 1;
      const pref = [
        [2, row + 1],
        [3, row + 1],
        [4, row + 1],
        [2, row - 1],
        [3, row - 1],
        [4, row - 1],
        [hx - 1, hy],
        [hx + 1, hy],
      ];
      const out = [];
      const seen = new Set();
      for (const [x, y] of pref) {
        const k = `${x},${y}`;
        if (!seen.has(k) && valid(x, y, 'residential') && engine.isAdjacentToRoad(x, y)) {
          seen.add(k);
          out.push({ x, y });
          if (out.length >= 3) break;
        }
      }
      if (!out.length) {
        for (const t of engine.grid) {
          if (valid(t.x, t.y, 'residential') && engine.isAdjacentToRoad(t.x, t.y)) {
            out.push({ x: t.x, y: t.y });
            if (out.length >= 3) break;
          }
        }
      }
      return out;
    }

    if (st.id === 'power' || st.id === 'water') {
      const facId = st.facility;
      const row = engine.mapDef.highwayRow ?? hy + 1;
      const pref =
        st.id === 'power'
          ? [
              [1, row - 1],
              [2, row - 1],
              [2, 3],
              [1, row + 1],
              [3, 2],
            ]
          : [
              [1, row + 1],
              [2, row - 1],
              [2, 4],
              [3, 4],
              [hx + 2, hy + 2],
            ];
      for (const [x, y] of pref) {
        if (valid(x, y, facId) && engine.isAdjacentToRoad(x, y)) return [{ x, y }];
      }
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

// 生成一座媲美视频 01:21~01:43 的 Lv.36「天际湾示范大都会」
// 完整陈列：双子弧形玻璃摩天大楼(带H停机坪)、欧式红砖公寓、樱花锦鲤公园、魔方艺术广场、现代化体育场、
// 足球观光地标塔、红白双烟囱电厂、银色球罐水务中心、古典市政厅与繁忙双车道林荫大道
export function createShowcaseCity(mapId = 'sunny_bay') {
  let seed = 884217;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const eng = new CityEngine({ mapId, cityName: '天际湾', rng, suppressDiscoveries: true });
  eng.mayorTier = 5;
  eng.displayLevel = 36;
  eng.displayPopLabel = '2.103万';
  eng.displayRating = 486;
  eng.cash = 200000;
  eng.cityBills = 56;
  eng.cityGems = 100;
  eng.day = 36;
  eng.tutorialDone = true;

  // 铺设贯通高速入口的棋盘式现代林荫大道网
  const roadRows = [2, 5, 8];
  const roadCols = [2, 5, 8];
  for (const ry of roadRows) {
    for (let x = 0; x <= 10; x++) eng.build(x, ry, 'avenue');
  }
  for (const rx of roadCols) {
    for (let y = 1; y <= 9; y++) eng.build(rx, y, 'avenue');
  }

    // 精心排布参考视频中的标志性高颜值建筑群：
    // 后排(y=1,3)高耸双子玻璃摩天楼、天际大酒店与红白烟囱电厂形成壮丽天际线；中前排(y=4,6,7,9)错落陈列市政厅、体育场、蓝馆竞技场、水上乐园、科技海洋馆、聚变穹顶、六罐净水中心、魔方广场、樱花公园与泳池别墅！
    const layout = [
      // 北部天际线与能源科教带
      [0, 1, 'power_plant'],
      [1, 1, 'water_plant'], // 六罐综合净水中心（视频 01:21/01:26）
      [3, 1, 'substation'], // 高压输电变电站（视频 01:29）
      [4, 1, 'grand_hotel'], // 鎏金圆柱天际大酒店（视频 01:24/01:34）
      [6, 1, 'university'],
      [7, 1, 'commercial'],
      [9, 1, 'wind_turbine'],
      [10, 1, 'solar_plant'],

      // 中北摩天楼核心天际线（置于后排绝不遮挡前排地标！）
      [0, 3, 'water_plant'],
      [1, 3, 'residential'],
      [3, 3, 'commercial'], // 双子弧形玻璃摩天楼 + H停机坪
      [4, 3, 'grand_hotel'], // 鎏金圆柱天际大酒店
      [6, 3, 'commercial'], // 双子弧形玻璃摩天楼 + H停机坪
      [7, 3, 'hospital'],
      [9, 3, 'residential'],
      [10, 3, 'school'],

      // 中央大道北侧（欧风红砖公寓 + 樱花公园 + 古典市政厅 + 现代商业）
      [0, 4, 'residential'],
      [1, 4, 'residential'],
      [3, 4, 'park'], // 樱花锦鲤公园
      [4, 4, 'residential'], // 欧风红砖公寓
      // (5,4) 为古典市政厅（前排视野完全敞开！）
      [6, 4, 'residential'],
      [7, 4, 'park'], // 樱花锦鲤公园
      [9, 4, 'commercial'],
      [10, 4, 'fire_station'],

      // 中央大道南侧（地标博览带：现代体育场 + 蓝馆竞技场 + 魔方广场 + 观光塔 + 公交枢纽）
      [0, 6, 'police_station'],
      [1, 6, 'sports_arena'], // 蓝馆竞技场（视频 01:29-01:31）
      [3, 6, 'stadium'], // 现代弧顶体育场
      [4, 6, 'central_park'], // 中央玻璃植物园
      [6, 6, 'park'], // 樱花低矮公园，完全敞开后排 (5,4) 金顶市政厅喷泉广场视野！
      [7, 6, 'plaza'], // 魔方艺术广场
      [9, 6, 'tower'], // 足球球形观光塔
      [10, 6, 'bus_stop'],

      // 南部海滨度假文娱带：水上乐园 + 科技海洋馆 + 聚变穹顶 + 生态科创谷 + 泳池别墅
      [0, 7, 'fusion_dome'], // 聚变能源穹顶（视频 01:21/01:25）
      [1, 7, 'water_park'], // 螺旋滑道水上乐园（视频 01:30-01:31）
      [3, 7, 'aquarium'], // 波浪玻璃科技海洋馆（视频 01:30-01:31）
      [4, 7, 'villa'], // 地中海泳池花园别墅（视频 01:32）
      [6, 7, 'residential'],
      [7, 7, 'industrial'], // 前排临街零碳生态科创谷
      [9, 7, 'villa'],

      // 滨海前排综合净水厂与海景泳池别墅
      [0, 9, 'water_pump'],
      [1, 9, 'villa'],
      [3, 9, 'residential'],
      [4, 9, 'villa'],
    ];

    for (const [x, y, id] of layout) {
      eng.build(x, y, id);
    }

    // 精细设定建筑等级：后排 y=1,3 摩天楼直插云霄，前排中低层错落有致，保证体育场/魔方广场/金顶市政厅/科创谷/樱花公园全部清晰可见
    const tallCommercials = new Set(['3,3', '4,3', '6,3', '4,1', '7,1', '9,4']);
    const midRes = new Set(['1,3', '0,4', '1,4', '4,4', '6,4', '1,6', '9,6', '4,7', '6,7', '3,9', '4,9']);
    for (const t of eng.grid) {
      if (!t.building) continue;
      const key = `${t.x},${t.y}`;
      if (t.building.id === 'city_hall') t.building.level = 3;
      if (t.building.id === 'commercial') {
        t.building.level = tallCommercials.has(key) ? 3 : 2;
        t.building.jobs = t.building.level === 3 ? 105 : 46;
      } else if (t.building.id === 'industrial') {
        t.building.level = 3;
        t.building.cleanTech = true;
        t.building.jobs = 118;
      } else if (t.building.id === 'residential') {
        t.building.level = midRes.has(key) ? 2 : 3;
        t.building.pop = t.building.level === 3 ? 156 : 74;
      } else if (t.building.id === 'villa') {
        t.building.level = 3;
        t.building.pop = 148;
      }
    }

  eng.policies.green_subsidy = true;
  eng.policies.free_transit = true;
  eng.policies.night_market = true;
  eng.lightingMode = 'day';
  eng.recompute();
  eng._syncAmbientEntities();
  eng.drainEvents();
  return eng;
}
