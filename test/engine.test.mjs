// 《理想之城 · POCKET MAYOR》核心城市模拟引擎单元测试（Node 内置 node:test）
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CATEGORIES,
  FACILITIES,
  FACILITY_MAP,
  MAPS,
  MAYOR_TIERS,
  MAYOR_QUESTS,
  POLICIES,
  CITY_EVENTS,
} from '../src/config.js';
import { CityEngine, createDefaultSave, normalizeSave } from '../src/engine.js';
import { GUIDELINE_STEPS, GuidelineController, createShowcaseCity } from '../src/tutorial.js';

function makeRng(seed = 202612) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('配置完整性：6大类22项设施、3大地图、5级市长头衔、8任务、5法令、8事件', () => {
  assert.equal(CATEGORIES.length, 6);
  assert.equal(FACILITIES.length, 22);
  assert.equal(MAPS.length, 3);
  assert.equal(MAYOR_TIERS.length, 5);
  assert.equal(MAYOR_QUESTS.length, 8);
  assert.equal(POLICIES.length, 5);
  assert.equal(CITY_EVENTS.length, 8);
  for (const cat of CATEGORIES) {
    const count = FACILITIES.filter((f) => f.cat === cat.id).length;
    assert.ok(count >= 3 && count <= 5, `分类 ${cat.id} 应有 3~5 项设施，实测 ${count}`);
  }
});

test('开局初始化、道路自动掩码、无缝升级林荫大道与防拆除保护', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(1) });
  const [hx, hy] = eng.stats.cityHallPos;
  assert.equal(eng.tileAt(hx, hy).building.id, 'city_hall');
  assert.equal(eng.bulldoze(hx, hy).ok, false, '市政厅应不可拆除');

  // 在初始路网旁新建道路，掩码应包含对应方向位
  const buildRoad = eng.build(3, 5, 'road');
  assert.equal(buildRoad.ok, true);
  assert.ok(eng.tileAt(3, 5).building.roadMask & 2, '向东连接 (4,5) 道路应置位 E(2)');

  // 晋升 Lv.2 后允许柏油路直接升级为林荫大道（仅扣差价）
  eng.mayorTier = 2;
  const cashBefore = eng.cash;
  const upRoad = eng.build(3, 5, 'avenue');
  assert.equal(upRoad.ok, true);
  assert.equal(eng.tileAt(3, 5).building.id, 'avenue');
  assert.equal(cashBefore - eng.cash, FACILITY_MAP.avenue.cost - FACILITY_MAP.road.cost);

  // 拆除应返还 50% 成本
  const cashBeforeDel = eng.cash;
  const del = eng.bulldoze(3, 5);
  assert.equal(del.ok, true);
  assert.equal(del.refund, Math.round(FACILITY_MAP.avenue.cost * 0.5));
  assert.equal(eng.cash - cashBeforeDel, del.refund);
});

test('水电网供给分配、滨水泵站临水增产与缺水缺电告警检测', () => {
  const eng = new CityEngine({ mapId: 'twin_rivers', rng: makeRng(2) });
  eng.mayorTier = 3;
  eng.cash = 10000;

  // 在双河绿谷紧邻河流 (6, 3) 放置滨水泵站（(7,3) 为 water）
  assert.equal(eng.tileAt(7, 3).terrain, 'water');
  const pumpCheck = eng.canBuild(6, 3, 'water_pump');
  assert.equal(pumpCheck.ok, true);
  assert.equal(pumpCheck.waterfrontBonus, true, '紧邻水域的滨水泵站应触发临水增产');

  const waterBefore = eng.stats.waterSupply;
  eng.build(6, 3, 'water_pump');
  assert.equal(
    eng.stats.waterSupply - waterBefore,
    FACILITY_MAP.water_pump.waterGen + FACILITY_MAP.water_pump.waterfrontBonusGen
  );

  // 在不建发电站的情况下大量堆建产业园，验证超载触发缺电告警
  const eng2 = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(3) });
  eng2.cash = 5000;
  for (let x = 2; x <= 8; x++) eng2.build(x, 6, 'industrial');
  assert.ok(eng2.stats.powerDemand > eng2.stats.powerSupply);
  assert.ok(eng2.stats.unpoweredCount > 0, '电力超载时应准确检测缺电建筑数');

  // 补建火电厂后全城恢复供电
  eng2.build(1, 1, 'power_plant');
  assert.equal(eng2.stats.unpoweredCount, 0, '补建火电厂后缺电建筑应清零');
});

test('公共服务覆盖、公园吸污与理工学院带动产业园清洁转型', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(4) });
  eng.mayorTier = 3;
  eng.cash = 10000;

  eng.build(3, 5, 'road');
  eng.build(3, 4, 'industrial');
  eng.build(4, 4, 'residential');
  eng.build(1, 1, 'wind_turbine');
  eng.build(1, 2, 'water_tower');

  const polRaw = eng.tileAt(4, 4).building.pollution;
  assert.ok(polRaw > 0, '紧邻产业园的住宅应检测到污染');

  // 建造街心公园吸污
  eng.build(4, 3, 'park');
  const polAfterPark = eng.tileAt(4, 4).building.pollution;
  assert.ok(polAfterPark < polRaw, '街心公园应明显降低周边污染');

  // 建造理工学院，将产业园转化为低污高产清洁科创园
  eng.build(6, 4, 'university');
  assert.equal(eng.tileAt(3, 4).building.cleanTech, true, '理工学院应使产业园转型为清洁科创园');
});

test('分区自动成长升级（Lv.1 -> Lv.2 -> Lv.3）、手动升级、财政法令与市政债', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(5) });
  eng.cash = 8000;
  eng.build(4, 4, 'residential');
  eng.build(6, 4, 'commercial');
  eng.build(4, 6, 'park');
  eng.build(6, 6, 'fire_station');
  eng.build(1, 1, 'wind_turbine');
  eng.build(1, 2, 'water_tower');

  // 推进 12 个城市日，观察住宅人口增长并自动升至 Lv.2
  for (let d = 0; d < 12; d++) eng._advanceDay();
  assert.ok(eng.stats.population >= 45, `人口应稳步增长（实测 ${eng.stats.population}）`);
  assert.ok(eng.tileAt(4, 4).building.level >= 2, '幸福通水电的住宅应自动升级至 Lv.2');

  // 测试税率切换与市政法令开关
  const revStd = eng.stats.revenue;
  eng.setTaxRate(12);
  assert.ok(eng.stats.revenue > revStd, '提高税率至 12% 应提升日税收');
  eng.setTaxRate(5);
  assert.ok(eng.stats.revenue < revStd, '降低税率至 5% 应降低日税收');

  const polRes = eng.togglePolicy('green_subsidy');
  assert.equal(polRes.ok, true);
  assert.equal(polRes.active, true);

  // 测试市政债发行上限 2 笔
  const cash0 = eng.cash;
  assert.equal(eng.issueBond().ok, true);
  assert.equal(eng.cash, cash0 + 1500);
  assert.equal(eng.issueBond().ok, true);
  assert.equal(eng.issueBond().ok, false, '最多同时发行 2 笔市政债');
});

test('市长晋升、任务领奖、市民请愿决策与城市存档无损恢复', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(6) });
  eng.cash = 9000;
  eng.build(1, 1, 'wind_turbine');
  eng.build(1, 2, 'water_tower');
  eng.build(4, 4, 'residential');
  eng.build(6, 4, 'residential');
  eng.build(4, 6, 'residential');
  eng.build(6, 6, 'fire_station');
  eng.build(3, 5, 'road');
  eng.build(3, 4, 'park');

  // 任务「安居乐业」与「水电无忧」应可领取
  const q1 = eng.claimQuest('first_homes');
  assert.equal(q1.ok, true);
  assert.equal(eng.claimQuest('first_homes').ok, false, '任务不可重复领取');
  assert.equal(eng.claimQuest('power_water').ok, true);

  // 推进 14 天，人口破 80 且有消防局 -> 自动晋升至 Lv.2 活力镇区
  for (let d = 0; d < 14; d++) eng._advanceDay();
  assert.ok(eng.mayorTier >= 2, `应自动晋升至 Lv.2 活力镇区（实测 Lv.${eng.mayorTier}）`);

  // 触发并批示市民请愿
  eng.pendingEvent = CITY_EVENTS[0];
  const evRes = eng.resolveEvent('A');
  assert.equal(evRes.ok, true);
  assert.equal(eng.pendingEvent, null);

  // 无损序列化导出并重建城市实例
  const snapshot = eng.exportState();
  const restored = new CityEngine({ savedCity: snapshot, rng: makeRng(6) });
  assert.equal(restored.mapId, eng.mapId);
  assert.equal(restored.day, eng.day);
  assert.equal(restored.mayorTier, eng.mayorTier);
  assert.equal(restored.stats.population, eng.stats.population);
  assert.equal(restored.claimedQuests.length, eng.claimedQuests.length);

  const norm = normalizeSave({ ...createDefaultSave(), activeCity: snapshot, bestPop: eng.stats.population });
  assert.equal(norm.version, 1);
  assert.equal(norm.bestPop, eng.stats.population);
});

test('新手市长引导状态机（全6步推进、3图动态选点、奖励领取）与示范大都会生成', () => {
  assert.equal(GUIDELINE_STEPS.length, 7);
  for (const map of MAPS) {
    const eng = new CityEngine({ mapId: map.id, rng: makeRng(11) });
    const guide = new GuidelineController();
    guide.start(eng, { skipIntro: false });
    assert.equal(guide.isIntro, true);

    // 2.0 秒后自动进入道路引导步
    guide.step(2.1, eng);
    assert.equal(guide.currentStep.id, 'road');
    const roadTargets = guide.getTargetTiles(eng);
    assert.ok(roadTargets.length >= 2, `${map.id} 应推荐至少 2 格道路引导点`);

    for (const pt of roadTargets.slice(0, 2)) eng.build(pt.x, pt.y, 'road');
    guide.syncProgress(eng);
    assert.equal(guide.currentStep.id, 'residential');

    const resTargets = guide.getTargetTiles(eng);
    assert.ok(resTargets.length >= 2);
    for (const pt of resTargets) eng.build(pt.x, pt.y, 'residential');
    // 若首批推荐不足 3 格，补寻临路空地建满 3 处住宅
    for (const t of eng.grid) {
      if ((eng.stats.counts.residential || 0) >= 3) break;
      if (eng.isAdjacentToRoad(t.x, t.y) && eng.canBuild(t.x, t.y, 'residential').ok) {
        eng.build(t.x, t.y, 'residential');
      }
    }
    guide.syncProgress(eng);
    assert.equal(guide.currentStep.id, 'power');

    const powPt = guide.getTargetTiles(eng)[0];
    assert.ok(powPt);
    eng.build(powPt.x, powPt.y, 'wind_turbine');
    guide.syncProgress(eng);
    assert.equal(guide.currentStep.id, 'water');

    const watPt = guide.getTargetTiles(eng)[0];
    assert.ok(watPt);
    eng.build(watPt.x, watPt.y, 'water_tower');
    guide.syncProgress(eng);
    assert.equal(guide.currentStep.id, 'commercial');

    const comPt = guide.getTargetTiles(eng)[0];
    assert.ok(comPt);
    eng.build(comPt.x, comPt.y, 'commercial');
    guide.syncProgress(eng);
    assert.equal(guide.currentStep.id, 'finale');

    const cashBefore = eng.cash;
    const claim = guide.claimReward(eng);
    assert.equal(claim.ok, true);
    assert.equal(eng.cash, cashBefore + claim.reward);
    assert.equal(eng.tutorialDone, true);
    assert.equal(guide.active, false);
  }

  // 验证示范大都会生成器：Lv.5、高人口、高幸福、独立于玩家城市
  const showcase = createShowcaseCity('sunny_bay');
  assert.equal(showcase.mayorTier, 5);
  assert.ok(showcase.stats.population >= 1000, `示范大都会人口应 >= 1000，实测 ${showcase.stats.population}`);
  assert.ok(showcase.stats.happiness >= 85, `示范大都会幸福度应 >= 85%，实测 ${showcase.stats.happiness}%`);
  assert.ok(showcase.highwayCars.length >= 8, '区域高速车流应初始化完毕');
});
