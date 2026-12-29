// 《理想之城 · POCKET MAYOR》交互式新手引导状态机与 48×48 天际线式 Lv.36 示范大都会生成器
import { CORE_OFFSET, GUIDELINE_REWARD } from './config.js';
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

  // 动态计算当前引导步骤在中心 16×16 城区上的推荐高亮地块（精准贴合高速入城口 -> 十字道路 -> 临路住宅/电厂/水塔）
  getTargetTiles(engine) {
    const st = this.currentStep;
    if (!st || !engine || st.id === 'intro' || st.id === 'visit' || st.id === 'finale') return [];
    const [hx, hy] = engine.stats.cityHallPos;
    const valid = (x, y, facId) => engine.canBuild(x, y, facId).ok;

    if (st.id === 'road') {
      const row = engine.mapDef.highwayRow ?? hy + 1;
      // 优先引导从中心区西侧沿 row 向东接入市政道路，再做纵向支路
      const seg1 = [
        [hx - 5, row],
        [hx - 4, row],
        [hx - 3, row],
        [hx - 2, row],
      ].filter(([x, y]) => valid(x, y, 'road'));
      if (seg1.length >= 2) return seg1.map(([x, y]) => ({ x, y }));

      const seg2 = [
        [hx - 2, row + 1],
        [hx - 2, row + 2],
        [hx - 2, row + 3],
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
        [hx - 3, row + 1],
        [hx - 2, row + 1],
        [hx - 1, row + 1],
        [hx - 3, row - 1],
        [hx - 2, row - 1],
        [hx - 1, row - 1],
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
              [hx - 4, row - 1],
              [hx - 3, row - 1],
              [hx - 3, hy - 1],
              [hx - 4, row + 1],
              [hx - 2, hy - 2],
            ]
          : [
              [hx - 4, row + 1],
              [hx - 3, row - 1],
              [hx - 3, hy],
              [hx - 2, hy],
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

// 生成一座 48×48 天际线级 Lv.36「天际湾示范大都会」
// 完整陈列：中心主城区 + 东岸商务区 + 南湾半岛 + 市中心火车站 + 跨河双向铁路大桥 + 地上高架轻轨环线 + 城市高速 + 全 35 类地标摩天群！
export function createShowcaseCity(mapId = 'sunny_bay') {
  let seed = 884217;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const eng = new CityEngine({ mapId, cityName: '天际湾大都会', rng, suppressDiscoveries: true });
  eng.mayorTier = 5;
  eng.displayLevel = 36;
  eng.displayPopLabel = '2.86万';
  eng.displayRating = 496;
  eng.cash = 250000;
  eng.cityBills = 56;
  eng.cityGems = 100;
  eng.day = 48;
  eng.tutorialDone = true;

  // 解锁环绕中心 16×16 的东、南、北、西示范行政区及南湾邮轮港（陈列跨河大都会 + 海滨/河畔/森林三大生态度假村！）
  eng.expandSector(4, 2);
  eng.expandSector(4, 3);
  eng.expandSector(2, 4);
  eng.expandSector(3, 4);
  eng.expandSector(1, 2);
  eng.expandSector(2, 1);
  eng.expandSector(2, 5);

  const O = CORE_OFFSET; // 16

  // 1) 西北至东南城市快速高速走廊（y = O + 1 = 17，东西贯通跨河大桥！）
  for (let x = O - 6; x <= O + 22; x++) {
    eng.build(x, O + 1, 'highway', { elevation: 0 });
  }

  // 2) 主城区与东岸新区棋盘式林荫大道网
  const roadRows = [O + 4, O + 7, O + 10, O + 13];
  const roadCols = [O + 2, O + 5, O + 8, O + 11, O + 14];
  for (const ry of roadRows) {
    for (let x = O; x <= O + 15; x++) eng.build(x, ry, 'avenue');
  }
  for (const rx of roadCols) {
    for (let y = O + 2; y <= O + 15; y++) eng.build(rx, y, 'avenue');
  }
  // 跨过东岸大河连入东岸 CBD 的林荫大桥（y = O + 7 = 23）
  for (let x = O + 15; x <= O + 22; x++) {
    eng.build(x, O + 7, 'avenue');
  }
  for (let y = O + 4; y <= O + 12; y++) {
    eng.build(O + 21, y, 'avenue');
  }

  // 3) 标志性「市中心火车站」(O+10, O+8) + 跨河双向铁路大桥直通东岸 CBD 新区！
  eng.build(O + 10, O + 8, 'rail_hub');
  for (let x = O + 11; x <= O + 23; x++) {
    eng.build(x, O + 8, 'rail_track', { elevation: 0 });
  }
  for (let y = O + 8; y <= O + 13; y++) {
    eng.build(O + 23, y, 'rail_track', { elevation: 0 });
  }
  for (let x = O + 9; x >= O - 4; x--) {
    eng.build(x, O + 8, 'rail_track', { elevation: 10 });
  }

  // 4) 天际线特色「地上高架轻轨环线 (+10m)」凌空穿行林荫大道与摩天楼群！
  eng.build(O + 4, O + 5, 'metro_station');
  eng.build(O + 12, O + 11, 'metro_station');
  for (let x = O + 5; x <= O + 12; x++) {
    eng.build(x, O + 5, 'metro_track', { elevation: 10 });
  }
  for (let y = O + 6; y <= O + 10; y++) {
    eng.build(O + 12, y, 'metro_track', { elevation: 10 });
  }
  for (let x = O + 4; x <= O + 11; x++) {
    eng.build(x, O + 11, 'metro_track', { elevation: 10 });
  }
  for (let y = O + 6; y <= O + 10; y++) {
    eng.build(O + 4, y, 'metro_track', { elevation: 10 });
  }

  // 5) 错落有致的地标天际线、CBD 摩天楼、花园住宅、科技海洋馆、水上乐园、能源与水务中心
  const layout = [
    [O + 0, O + 3, 'power_plant'],
    [O + 1, O + 3, 'water_plant'],
    [O + 3, O + 3, 'substation'],
    [O + 4, O + 3, 'grand_hotel'],
    [O + 6, O + 3, 'university'],
    [O + 7, O + 3, 'commercial'],
    [O + 9, O + 3, 'wind_turbine'],
    [O + 10, O + 3, 'solar_plant'],
    [O + 12, O + 3, 'fusion_dome'],

    [O + 1, O + 5, 'residential'],
    [O + 3, O + 5, 'commercial'],
    [O + 6, O + 5, 'commercial'],
    [O + 7, O + 5, 'hospital'],
    [O + 9, O + 5, 'commercial'],
    [O + 10, O + 5, 'school'],
    [O + 13, O + 5, 'grand_hotel'],

    [O + 0, O + 6, 'residential'],
    [O + 1, O + 6, 'residential'],
    [O + 3, O + 6, 'park'],
    [O + 6, O + 6, 'residential'],
    [O + 9, O + 6, 'park'],
    [O + 10, O + 6, 'commercial'],
    [O + 13, O + 6, 'fire_station'],

    [O + 0, O + 8, 'police_station'],
    [O + 1, O + 8, 'sports_arena'],
    [O + 3, O + 8, 'stadium'],
    [O + 6, O + 8, 'central_park'],
    [O + 7, O + 8, 'plaza'],
    [O + 9, O + 8, 'bus_stop'],

    [O + 1, O + 9, 'water_park'],
    [O + 3, O + 9, 'aquarium'],
    [O + 6, O + 9, 'villa'],
    [O + 7, O + 9, 'residential'],
    [O + 9, O + 9, 'industrial'],
    [O + 10, O + 9, 'tower'],
    [O + 13, O + 9, 'villa'],

    [O + 1, O + 11, 'water_pump'],
    [O + 3, O + 11, 'villa'],
    [O + 6, O + 12, 'residential'],
    [O + 7, O + 12, 'commercial'],
    [O + 9, O + 12, 'villa'],
    [O + 10, O + 12, 'park'],

    // 跨河东岸新城 CBD 组团与世界著名地标天际线（埃菲尔铁塔 / 东京铁塔 / 大本钟 / 悉尼歌剧院 / 自由女神 / 哈利法塔）
    [O + 13, O + 3, 'eiffel_tower'],
    [O + 15, O + 5, 'tokyo_tower'],
    [O + 22, O + 5, 'big_ben'],
    [O + 13, O + 12, 'opera_house'],
    [O + 12, O + 14, 'statue_liberty'],
    [O + 20, O + 5, 'burj_khalifa'],
    [O + 20, O + 6, 'commercial'],
    [O + 22, O + 6, 'grand_hotel'],
    [O + 20, O + 9, 'residential'],
    [O + 22, O + 9, 'park'],
    [O + 20, O + 10, 'villa'],
    [O + 22, O + 10, 'commercial'],
  ];

  for (const [x, y, id] of layout) {
    eng.build(x, y, id);
  }

  // 6) 三大自然秘境 2×2 生态度假村示范落子（海滨黄金湾岸 + 东岸大河水滨 + 北麓松林山坡）
  const showcaseResorts = [
    ['ocean_resort', 20, 43],
    ['river_resort', 33, 28],
    ['forest_resort', 18, 10],
  ];
  for (const [rid, rx, ry] of showcaseResorts) {
    if (!eng.build(rx, ry, rid).ok) {
      let bestSpot = null;
      let bestTier = -1;
      for (const t of eng.grid) {
        if (!t.unlocked || t.building || t.occupiedBy) continue;
        const chk = eng.canBuild(t.x, t.y, rid);
        if (!chk.ok) continue;
        const tierScore = chk.biomeTier === 'prime' ? 2 : 1;
        if (tierScore > bestTier) {
          bestTier = tierScore;
          bestSpot = t;
          if (tierScore === 2) break;
        }
      }
      if (bestSpot) eng.build(bestSpot.x, bestSpot.y, rid);
    }
  }

  const tallCommercials = new Set([
    `${O + 3},${O + 5}`,
    `${O + 6},${O + 5}`,
    `${O + 9},${O + 5}`,
    `${O + 20},${O + 6}`,
    `${O + 22},${O + 10}`,
  ]);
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
      t.building.level = (t.x + t.y) % 2 === 0 ? 3 : 2;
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
