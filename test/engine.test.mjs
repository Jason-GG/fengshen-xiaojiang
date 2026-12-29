// 《理想之城 · POCKET MAYOR》核心城市模拟引擎单元测试（Node 内置 node:test）
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BASE_GRID_SIZE,
  CORE_OFFSET,
  SECTOR_SIZE,
  SECTORS_PER_SIDE,
  MAX_GRID_SIZE,
  LAND_SECTORS,
  CATEGORIES,
  OVERLAY_MODES,
  FACILITIES,
  FACILITY_MAP,
  WORLD_WONDER_IDS,
  BUILDING_STYLES,
  MAPS,
  MAYOR_TIERS,
  MAYOR_QUESTS,
  POLICIES,
  CITY_EVENTS,
} from '../src/config.js';
import { CITY_KNOWLEDGE, KNOWLEDGE_QUIZZES, MAYOR_RULEBOOK_TABS, URBAN_DISCOVERIES } from '../src/knowledge.js';
import { resolveBuildingSpriteKey } from '../src/assets.js';
import { SPRITE_MANIFEST } from '../src/sprite-manifest.js';
import { CityEngine, createDefaultSave, normalizeSave, getTrackOverlays, getTrafficLightPoles } from '../src/engine.js';
import { PANEL_FACILITIES } from '../src/game.js';
import { GUIDELINE_STEPS, GuidelineController, createShowcaseCity } from '../src/tutorial.js';
import {
  BLUEPRINT_DISTRICTS,
  createPlayableBlueprintCity,
  getBlueprintZoneMap,
  analyzeCityBlueprint,
} from '../src/blueprint.js';

function makeRng(seed = 202612) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('配置完整性：8大类55项设施(含9项罗马军政城防、6座世界著名奇观、2座2×2大湖建筑与3座2×2自然秘境度假村)、48×48版图(36区)、10大视图(含规划蓝图与城防)、全54项建造面板全覆盖、知识卡与听证事件齐全', () => {
  assert.equal(BASE_GRID_SIZE, 16);
  assert.equal(SECTOR_SIZE, 8);
  assert.equal(SECTORS_PER_SIDE, 6);
  assert.equal(MAX_GRID_SIZE, 48);
  assert.equal(LAND_SECTORS.length, 32);
  assert.equal(CATEGORIES.length, 8);
  assert.equal(OVERLAY_MODES.length, 10);
  assert.ok(OVERLAY_MODES.some((o) => o.id === 'blueprint'), '应包含规划蓝图数据视图');
  assert.ok(OVERLAY_MODES.some((o) => o.id === 'military'), '应包含城防军政数据视图');
  assert.equal(FACILITIES.length, 55);
  assert.equal(WORLD_WONDER_IDS.length, 6);
  assert.equal(MAPS.length, 3);
  assert.equal(MAYOR_TIERS.length, 5);
  assert.equal(MAYOR_QUESTS.length, 11);
  assert.equal(POLICIES.length, 5);
  assert.equal(CITY_EVENTS.length, 10);
  assert.equal(MAYOR_RULEBOOK_TABS.length, 6);
  assert.equal(URBAN_DISCOVERIES.length, 12);
  assert.equal(KNOWLEDGE_QUIZZES.length, 10);

  for (const cat of CATEGORIES) {
    const count = FACILITIES.filter((f) => f.cat === cat.id).length;
    assert.ok(count >= 3 && count <= 12, `分类 ${cat.id} 应有 3~12 项设施，实测 ${count}`);
  }
  for (const fac of FACILITIES) {
    assert.ok(BUILDING_STYLES[fac.id], `设施 ${fac.id} 应拥有专属建筑风格配置`);
    assert.ok(CITY_KNOWLEDGE[fac.id], `设施 ${fac.id} 应拥有真实城市规划知识卡`);
  }

  const panelAll = Object.values(PANEL_FACILITIES).flat();
  const buildableIds = FACILITIES.filter((f) => f.id !== 'city_hall').map((f) => f.id);
  assert.equal(panelAll.includes('city_hall'), false, '预建唯一的市政厅不应占坑地标建造托盘');
  assert.equal(new Set(panelAll).size, buildableIds.length, '建造托盘不应重复且必须覆盖全部 40 项可建建筑');
  for (const id of buildableIds) {
    assert.ok(panelAll.includes(id), `设施 ${id} 必须存在于 PANEL_FACILITIES 建造托盘中`);
  }
  for (const [panel, ids] of Object.entries(PANEL_FACILITIES)) {
    assert.ok(
      ids.some((id) => FACILITY_MAP[id].tier <= 1),
      `建造面板 ${panel} 在 Lv.1 至少应有 1 项可直接建造的设施`
    );
  }

  assert.equal(resolveBuildingSpriteKey({ id: 'industrial', level: 1 }), 'industrial_1');
  assert.equal(resolveBuildingSpriteKey({ id: 'industrial', level: 2 }), 'industrial_2');
  assert.equal(resolveBuildingSpriteKey({ id: 'industrial', level: 3, cleanTech: true }), 'industrial_tech');
  assert.equal(resolveBuildingSpriteKey({ id: 'city_hall', level: 1 }), 'city_hall');
  assert.equal(resolveBuildingSpriteKey({ id: 'city_hall', level: 2 }), 'city_hall_2');
  assert.equal(resolveBuildingSpriteKey({ id: 'city_hall', level: 3 }), 'city_hall_3');
  assert.ok(SPRITE_MANIFEST.sprites.industrial_2 && SPRITE_MANIFEST.sprites.industrial_tech);
  assert.ok(SPRITE_MANIFEST.sprites.city_hall_2 && SPRITE_MANIFEST.sprites.city_hall_3);
  for (const newId of [
    'villa',
    'substation',
    'fusion_dome',
    'water_plant',
    'water_park',
    'sports_arena',
    'aquarium',
    'grand_hotel',
    'eiffel_tower',
    'tokyo_tower',
    'big_ben',
    'opera_house',
    'statue_liberty',
    'burj_khalifa',
    'lake_park',
    'lake_palace',
    'ocean_resort',
    'river_resort',
    'forest_resort',
    'city_wall',
    'city_gate',
    'watch_tower',
    'treasury_vault',
    'barracks',
    'cavalry_stable',
    'war_senate',
    'siege_bastion',
    'siege_workshop',
  ]) {
    assert.equal(resolveBuildingSpriteKey({ id: newId, level: 1 }), newId);
    assert.ok(SPRITE_MANIFEST.sprites[newId], `新建筑 ${newId} 应存在独立 2.5D 图集精灵`);
  }
  assert.ok(SPRITE_MANIFEST.sprites.city_wall_ns && SPRITE_MANIFEST.sprites.city_wall_ew, '城墙应具备 N-S 与 E-W 定向连续精灵');
  assert.equal(resolveBuildingSpriteKey({ id: 'city_wall', level: 2, wallMask: 5 }), 'city_wall_ns');
  assert.equal(resolveBuildingSpriteKey({ id: 'city_wall', level: 2, wallMask: 10 }), 'city_wall_ew');
  assert.equal(resolveBuildingSpriteKey({ id: 'city_wall', level: 2, wallMask: 3 }), 'city_wall');
});

test('开局初始化、道路自动掩码、无缝升级林荫大道与防拆除保护', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(1) });
  const [hx, hy] = eng.stats.cityHallPos;
  assert.equal(eng.tileAt(hx, hy).building.id, 'city_hall');
  assert.equal(eng.bulldoze(hx, hy).ok, false, '市政厅应不可拆除');

  const buildRoad = eng.build(hx - 2, hy + 1, 'road');
  assert.equal(buildRoad.ok, true);
  assert.ok(eng.tileAt(hx - 2, hy + 1).building.roadMask & 2, '向东连接初始道路应置位 E(2)');

  eng.mayorTier = 2;
  const cashBefore = eng.cash;
  const upRoad = eng.build(hx - 2, hy + 1, 'avenue');
  assert.equal(upRoad.ok, true);
  assert.equal(eng.tileAt(hx - 2, hy + 1).building.id, 'avenue');
  assert.equal(cashBefore - eng.cash, FACILITY_MAP.avenue.cost - FACILITY_MAP.road.cost);

  const cashBeforeDel = eng.cash;
  const del = eng.bulldoze(hx - 2, hy + 1);
  assert.equal(del.ok, true);
  assert.equal(del.refund, Math.round(FACILITY_MAP.avenue.cost * 0.5));
  assert.equal(eng.cash - cashBeforeDel, del.refund);
});

test('水电网供给分配、滨水泵站临水增产与缺水缺电告警检测', () => {
  const eng = new CityEngine({ mapId: 'twin_rivers', rng: makeRng(2) });
  eng.mayorTier = 3;
  eng.cash = 10000;

  const wfTile = eng.grid.find((t) => t.unlocked && t.terrain !== 'water' && !t.building && eng.isAdjacentToWater(t.x, t.y));
  assert.ok(wfTile, '双河大绿谷核心区应有临水可建地块');
  const pumpCheck = eng.canBuild(wfTile.x, wfTile.y, 'water_pump');
  assert.equal(pumpCheck.ok, true);
  assert.equal(pumpCheck.waterfrontBonus, true, '紧邻水域的滨水泵站应触发临水增产');

  const waterBefore = eng.stats.waterSupply;
  eng.build(wfTile.x, wfTile.y, 'water_pump');
  assert.equal(
    eng.stats.waterSupply - waterBefore,
    FACILITY_MAP.water_pump.waterGen + FACILITY_MAP.water_pump.waterfrontBonusGen
  );

  const eng2 = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(3) });
  eng2.cash = 5000;
  for (let x = CORE_OFFSET + 2; x <= CORE_OFFSET + 8; x++) eng2.build(x, CORE_OFFSET + 8, 'industrial');
  assert.ok(eng2.stats.powerDemand > eng2.stats.powerSupply);
  assert.ok(eng2.stats.unpoweredCount > 0, '电力超载时应准确检测缺电建筑数');

  eng2.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'power_plant');
  assert.equal(eng2.stats.unpoweredCount, 0, '补建火电厂后缺电建筑应清零');
});

test('公共服务覆盖、公园吸污与理工学院带动产业园清洁转型', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(4) });
  eng.mayorTier = 3;
  eng.cash = 10000;
  const [hx, hy] = eng.stats.cityHallPos;

  eng.build(hx - 2, hy + 1, 'road');
  eng.build(hx - 2, hy, 'industrial');
  eng.build(hx - 1, hy, 'residential');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'wind_turbine');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_tower');

  const polRaw = eng.tileAt(hx - 1, hy).building.pollution;
  assert.ok(polRaw > 0, '紧邻产业园的住宅应检测到污染');

  eng.build(hx - 1, hy - 1, 'park');
  const polAfterPark = eng.tileAt(hx - 1, hy).building.pollution;
  assert.ok(polAfterPark < polRaw, '街心公园应明显降低周边污染');

  eng.build(hx + 1, hy, 'university');
  assert.equal(eng.tileAt(hx - 2, hy).building.cleanTech, true, '理工学院应使产业园转型为清洁科创园');
});

test('分区自动成长升级（Lv.1 -> Lv.2 -> Lv.3）、手动升级、财政法令与市政债', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(5) });
  eng.cash = 8000;
  const [hx, hy] = eng.stats.cityHallPos;
  eng.build(hx - 1, hy, 'residential');
  eng.build(hx + 1, hy, 'commercial');
  eng.build(hx - 1, hy + 2, 'park');
  eng.build(hx + 1, hy + 2, 'fire_station');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'wind_turbine');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_tower');

  for (let d = 0; d < 12; d++) eng._advanceDay();
  assert.ok(eng.stats.population >= 45, `人口应稳步增长（实测 ${eng.stats.population}）`);
  assert.ok(eng.tileAt(hx - 1, hy).building.level >= 2, '幸福通水电的住宅应自动升级至 Lv.2');

  const revStd = eng.stats.revenue;
  eng.setTaxRate(12);
  assert.ok(eng.stats.revenue > revStd, '提高税率至 12% 应提升日税收');
  eng.setTaxRate(5);
  assert.ok(eng.stats.revenue < revStd, '降低税率至 5% 应降低日税收');

  const polRes = eng.togglePolicy('green_subsidy');
  assert.equal(polRes.ok, true);
  assert.equal(polRes.active, true);

  const cash0 = eng.cash;
  assert.equal(eng.issueBond().ok, true);
  assert.equal(eng.cash, cash0 + 1500);
  assert.equal(eng.issueBond().ok, true);
  assert.equal(eng.issueBond().ok, false, '最多同时发行 2 笔市政债');
});

test('市长晋升、任务领奖、市民请愿决策与城市存档无损恢复', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(6) });
  eng.cash = 9000;
  const [hx, hy] = eng.stats.cityHallPos;
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'wind_turbine');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_tower');
  eng.build(hx - 1, hy, 'residential');
  eng.build(hx + 1, hy, 'residential');
  eng.build(hx - 1, hy + 2, 'residential');
  eng.build(hx + 1, hy + 2, 'fire_station');
  eng.build(hx - 2, hy + 1, 'road');
  eng.build(hx - 2, hy, 'park');

  const q1 = eng.claimQuest('first_homes');
  assert.equal(q1.ok, true);
  assert.equal(eng.claimQuest('first_homes').ok, false, '任务不可重复领取');
  assert.equal(eng.claimQuest('power_water').ok, true);

  for (let d = 0; d < 14; d++) eng._advanceDay();
  assert.ok(eng.mayorTier >= 2, `应自动晋升至 Lv.2 活力镇区（实测 Lv.${eng.mayorTier}）`);

  eng.pendingEvent = CITY_EVENTS[0];
  const evRes = eng.resolveEvent('A');
  assert.equal(evRes.ok, true);
  assert.equal(eng.pendingEvent, null);

  const snapshot = eng.exportState();
  assert.equal(snapshot.gridSize, 48);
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

test('新手市长引导状态机（全6步推进、3图动态选点、奖励领取）与 48×48 轨交示范大都会生成', () => {
  assert.equal(GUIDELINE_STEPS.length, 7);
  for (const map of MAPS) {
    const eng = new CityEngine({ mapId: map.id, rng: makeRng(11) });
    const guide = new GuidelineController();
    guide.start(eng, { skipIntro: false });
    assert.equal(guide.isIntro, true);

    guide.step(2.3, eng);
    assert.equal(guide.currentStep.id, 'road');
    const roadTargets = guide.getTargetTiles(eng);
    assert.ok(roadTargets.length >= 2, `${map.id} 应推荐至少 2 格道路引导点`);

    const lineRes = eng.buildRoadLine(roadTargets.slice(0, 3), 'road');
    assert.equal(lineRes.ok, true);
    guide.syncProgress(eng);
    assert.equal(guide.currentStep.id, 'residential');

    const resTargets = guide.getTargetTiles(eng);
    assert.ok(resTargets.length >= 2);
    for (const pt of resTargets) eng.build(pt.x, pt.y, 'residential');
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
    assert.equal(guide.currentStep.id, 'visit');

    guide.markShowcaseVisited(eng);
    assert.equal(guide.currentStep.id, 'finale');

    const cashBefore = eng.cash;
    const claim = guide.claimReward(eng);
    assert.equal(claim.ok, true);
    assert.equal(eng.cash, cashBefore + claim.reward);
    assert.equal(eng.tutorialDone, true);
    assert.equal(guide.active, false);
  }

  const showcase = createShowcaseCity('sunny_bay');
  assert.equal(showcase.mayorTier, 5);
  assert.equal(showcase.displayLevel, 36);
  assert.ok(showcase.stats.population >= 1000, `示范大都会人口应 >= 1000，实测 ${showcase.stats.population}`);
  assert.ok(showcase.stats.happiness >= 85, `示范大都会幸福度应 >= 85%，实测 ${showcase.stats.happiness}%`);
  assert.ok(showcase.stats.railTiles >= 10, '示范大都会应建有跨河双向铁路干线');
  assert.ok(showcase.stats.metroTiles >= 15, '示范大都会应建有地上高架轻轨环线');
  assert.ok(showcase.trains.length >= 1 && showcase.metros.length >= 1, '示范大都会应有城际列车与高架轻轨在运行');
  for (const wid of WORLD_WONDER_IDS) {
    assert.equal(showcase.stats.counts[wid], 1, `示范大都会应成功陈列世界奇观 ${wid}`);
  }
  for (const rid of ['ocean_resort', 'river_resort', 'forest_resort']) {
    assert.equal(showcase.stats.counts[rid], 1, `示范大都会应成功陈列自然秘境度假村 ${rid}`);
  }
});

test('六大空间协同、蓝图实时预览、五维城市评级、建筑特化交互与财政纾困法则', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(42) });
  eng.mayorTier = 4;
  eng.cash = 15000;
  const [hx, hy] = eng.stats.cityHallPos;

  eng.build(hx - 2, hy + 1, 'road');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'wind_turbine');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'solar_plant');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 3, 'water_tower');
  eng.build(hx - 1, hy, 'residential');
  eng.build(hx - 2, hy, 'park');
  eng.build(hx - 1, hy + 2, 'school');
  eng.build(hx + 1, hy, 'fire_station');
  eng.build(hx + 1, hy + 2, 'bus_stop');
  eng.build(hx, hy + 3, 'commercial');
  eng.build(hx - 3, hy, 'industrial');

  assert.ok(eng.tileAt(hx - 1, hy).building.synergies.includes('15min'), '覆盖 ≥3 项公共服务的住宅应激活 15 分钟生活圈');
  assert.ok(eng.stats.cleanGridActive, '风电+光伏全额清洁供电应激活碳中和清洁电网');
  assert.ok(eng.stats.trafficScore >= 70 && eng.stats.trafficScore <= 100);
  assert.ok(['S', 'A', 'B', 'C'].includes(eng.stats.cityGrade));
  assert.ok(eng.stats.cityScoreAvg >= 50);

  const warnPrev = eng.previewPlacementSynergies(hx - 1, hy - 1, 'power_plant');
  assert.ok(warnPrev.tags.some((t) => t.kind === 'warn'), '在住宅旁预览火电厂应出现邻避效应警告');

  const polBefore = eng.tileAt(hx - 3, hy).building.pollution;
  const fRes = eng.installEcoFilter(hx - 3, hy);
  assert.equal(fRes.ok, true);
  assert.equal(eng.tileAt(hx - 3, hy).building.ecoFilter, true);
  assert.ok(eng.tileAt(hx - 3, hy).building.pollution <= polBefore);

  eng.build(hx + 1, hy - 1, 'plaza');
  const fest1 = eng.hostFestival(hx + 1, hy - 1);
  assert.equal(fest1.ok, true);
  assert.equal(eng.hostFestival(hx + 1, hy - 1).ok, false, '盛会冷却期内不可重复触发');

  const roadUp = eng.upgradeBuilding(hx - 2, hy + 1);
  assert.equal(roadUp.ok, true);
  assert.equal(eng.tileAt(hx - 2, hy + 1).building.id, 'avenue');

  const insp = eng.getBuildingInspectorData(hx - 1, hy);
  assert.equal(insp.style.uxRole, 'residential');
  assert.ok(insp.knowledge && insp.knowledge.concept.includes('15'));

  eng.cash = -350;
  const bail = eng.applyBailout();
  assert.equal(bail.ok, true);
  assert.ok(eng.cash > 0, '纾困后现金应立即转正');
});

test('城市知识百科解锁、实时现象发现、互动规划问答与存档恢复', () => {
  const eng = new CityEngine({ mapId: 'twin_rivers', rng: makeRng(88) });
  eng.mayorTier = 4;
  eng.cash = 12000;

  assert.ok(eng.unlockedKnowledge.includes('city_hall'));
  const wfTile = eng.grid.find((t) => t.unlocked && t.terrain !== 'water' && !t.building && eng.isAdjacentToWater(t.x, t.y));
  eng.build(wfTile.x, wfTile.y, 'water_pump');
  assert.ok(eng.unlockedKnowledge.includes('water_pump'), '建造后应自动解锁对应城规知识卡');
  assert.ok(eng.discoveries.includes('disc_sponge'), '临水修建泵站应自动触发海绵城市取水发现');

  const q0 = KNOWLEDGE_QUIZZES[0];
  const wrongIdx = (q0.answer + 1) % q0.options.length;
  const rWrong = eng.answerQuiz(q0.id, wrongIdx);
  assert.equal(rWrong.correct, false);
  assert.equal(rWrong.reward, 0);

  const cashPre = eng.cash;
  const rRight = eng.answerQuiz(q0.id, q0.answer);
  assert.equal(rRight.correct, true);
  assert.equal(rRight.reward, 200);
  assert.equal(eng.cash, cashPre + 200);
  assert.equal(eng.answerQuiz(q0.id, q0.answer).reward, 0, '同一题不可重复领奖');

  const snap = eng.exportState();
  const restored = new CityEngine({ savedCity: snap, rng: makeRng(88) });
  assert.ok(restored.unlockedKnowledge.includes('water_pump'));
  assert.ok(restored.discoveries.includes('disc_sponge'));
  assert.ok(restored.solvedQuizzes.includes(q0.id));
});

test('48×48 宏大版图领土扩建：中心16×16起步、四向扩城、分区统计、全36区陆路连通与存档恢复', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(99) });
  assert.equal(eng.stats.unlockedSectors, 4);
  assert.equal(eng.stats.expandedSectors, 0);
  assert.equal(eng.stats.unlockedTiles, 256);
  assert.equal(eng.tileAt(31, 23).unlocked, true);
  assert.equal(eng.tileAt(32, 23).unlocked, false);
  assert.equal(eng.tileAt(15, 23).unlocked, false);
  assert.equal(eng.canBuild(32, 23, 'road').ok, false, '未解锁行政区应禁止直接建造');

  const farCheck = eng.canExpandSector(5, 2);
  assert.equal(farCheck.ok, false);
  assert.equal(farCheck.adjacent, false);

  const cashBefore = eng.cash;
  const expE = eng.expandSector(4, 2);
  assert.equal(expE.ok, true);
  assert.equal(eng.stats.unlockedSectors, 5);
  assert.equal(eng.stats.expandedSectors, 1);
  assert.equal(eng.stats.unlockedTiles, 320);
  assert.equal(eng.tileAt(32, 23).unlocked, true);
  assert.equal(eng.tileAt(39, 23).unlocked, true);
  assert.ok(eng.discoveries.includes('disc_expansion'), '首次扩建领土应触发组团拓城现象发现');
  assert.equal(eng.cash, cashBefore - 950 + 250);

  eng.cash = 10000;
  assert.equal(eng.expandSector(2, 1).ok, true, '应支持向北扩张');
  assert.equal(eng.expandSector(1, 2).ok, true, '应支持向西扩张');
  assert.equal(eng.expandSector(2, 4).ok, true, '应支持向南扩张');
  assert.equal(eng.stats.unlockedSectors, 8);

  const qExp = eng.claimQuest('expand_land');
  assert.equal(qExp.ok, true);
  assert.equal(qExp.reward, 600);

  for (let x = 25; x <= 32; x++) {
    assert.equal(eng.build(x, 23, 'road').ok, true, `应在 (${x},23) 铺路`);
  }
  assert.equal(eng.build(32, 22, 'residential').ok, true);
  assert.equal(eng.tileAt(32, 22).building.roadConnected, true);

  const dStats = eng.getDistrictStats(4, 2);
  assert.equal(dStats.unlocked, true);
  assert.ok(dStats.population >= 30);
  assert.ok(dStats.buildingCount >= 1);

  const snap = eng.exportState();
  const restored = new CityEngine({ savedCity: snap, rng: makeRng(99) });
  assert.equal(restored.stats.unlockedSectors, 8);
  assert.equal(restored.tileAt(32, 22).building.id, 'residential');

  for (const map of MAPS) {
    const mEng = new CityEngine({ mapId: map.id, rng: makeRng(123) });
    mEng.mayorTier = 5;
    mEng.cash = 200000;
    for (let pass = 0; pass < 8; pass++) {
      for (const item of mEng.getExpandableSectors({ adjacentOnly: true })) {
        if (item.ok) mEng.expandSector(item.def.sx, item.def.sy);
      }
    }
    assert.equal(mEng.stats.unlockedSectors, 36, `${map.id} 应可解锁全部 36 个行政区`);
    assert.equal(mEng.stats.unlockedTiles, 2304);

    const visited = new Uint8Array(MAX_GRID_SIZE * MAX_GRID_SIZE);
    const [hx, hy] = mEng.mapDef.cityHallPos;
    const q = [[hx, hy]];
    visited[hy * MAX_GRID_SIZE + hx] = 1;
    for (let head = 0; head < q.length; head++) {
      const [cx, cy] = q[head];
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const nt = mEng.tileAt(cx + dx, cy + dy);
        if (!nt || nt.terrain === 'water' || visited[nt.idx]) continue;
        visited[nt.idx] = 1;
        q.push([nt.x, nt.y]);
      }
    }
    for (const sec of LAND_SECTORS) {
      const st = mEng.getSectorStats(sec.sx, sec.sy);
      assert.ok(st.buildable >= 24, `${map.id} 行政区 ${sec.id} 可建格数应 >= 24（实测 ${st.buildable}）`);
      let reachable = 0;
      for (let y = sec.y0; y <= sec.y1; y++) {
        for (let x = sec.x0; x <= sec.x1; x++) {
          if (visited[y * MAX_GRID_SIZE + x]) reachable += 1;
        }
      }
      assert.ok(reachable >= 20, `${map.id} 行政区 ${sec.id} 应与市政厅陆路连通（可达 ${reachable} 格）`);
    }
  }
});

test('8 座视频新增建筑完整引擎逻辑（别墅、变电站增税、聚变穹顶、六罐净水、水上乐园、竞技场、海洋馆、天际酒店）与解锁提示', () => {
  const eng = new CityEngine({ mapId: 'twin_rivers', rng: makeRng(777) });
  eng.cash = 30000;
  const [hx, hy] = eng.stats.cityHallPos;

  const lockCheck = eng.canBuild(hx - 3, hy - 3, 'fusion_dome');
  assert.equal(lockCheck.ok, false);
  assert.ok(lockCheck.reason.includes('Lv.3') && lockCheck.reason.includes('人口'), `锁定提示应含具体缺口：${lockCheck.reason}`);

  assert.equal(eng.build(hx - 2, hy + 1, 'avenue').ok, true, 'Lv.1 应可直接铺设林荫大道');
  assert.equal(eng.build(hx - 2, hy, 'villa').ok, true, 'Lv.1 应可直接建造泳池别墅');
  assert.equal(eng.build(hx + 1, hy, 'aquarium').ok, true, 'Lv.1 应可直接建造科技海洋馆地标');
  assert.ok(eng.discoveries.includes('disc_landmark'), '建造海洋馆应触发地标现象发现');

  assert.equal(eng.build(hx + 1, hy + 2, 'commercial').ok, true);
  assert.equal(eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'water_tower').ok, true);
  const revBeforeSub = eng.stats.revenue;
  assert.equal(eng.build(hx + 1, hy + 3, 'substation').ok, true);
  assert.ok(eng.stats.revenue >= revBeforeSub, '高压变电站应提升周边商业税收');

  eng.mayorTier = 3;
  const wfTile = eng.grid.find((t) => t.unlocked && t.terrain !== 'water' && !t.building && eng.isAdjacentToWater(t.x, t.y));
  const wBefore = eng.stats.waterSupply;
  assert.equal(eng.build(wfTile.x, wfTile.y, 'water_plant').ok, true, '紧邻河流应可建综合净水中心');
  assert.equal(
    eng.stats.waterSupply - wBefore,
    FACILITY_MAP.water_plant.waterGen + FACILITY_MAP.water_plant.waterfrontBonusGen
  );
  const pBefore = eng.stats.powerSupply;
  assert.equal(eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'fusion_dome').ok, true);
  assert.equal(eng.stats.powerSupply - pBefore, FACILITY_MAP.fusion_dome.powerGen);

  assert.equal(eng.build(hx - 1, hy + 2, 'water_park').ok, true);
  assert.equal(eng.build(hx - 2, hy + 2, 'sports_arena').ok, true);
  assert.equal(eng.build(hx + 2, hy, 'grand_hotel').ok, true);
  assert.equal(eng.hostFestival(hx - 1, hy + 2).ok, true, '水上乐园应支持举办城市盛会');
});

test('天际线立体轨交、跨河铁路/公路大桥、高架/地下轨交跨越与旧版 20×20 存档自动迁移', () => {
  const eng = new CityEngine({ mapId: 'twin_rivers', rng: makeRng(2026) });
  eng.mayorTier = 3;
  eng.cash = 50000;

  // 1) 在双河大绿谷找到中心区河道水域格，验证公路/高速/铁路跨河架桥与常规建筑阻挡水域
  const waterTile = eng.grid.find((t) => t.unlocked && t.terrain === 'water');
  assert.ok(waterTile, '中心区应含可架桥河道水域');
  assert.equal(eng.canBuild(waterTile.x, waterTile.y, 'residential').ok, false, '住宅不可建在水域');
  const railBridge = eng.build(waterTile.x, waterTile.y, 'rail_track', { elevation: 0 });
  assert.equal(railBridge.ok, true, '双向铁路应支持跨河架桥');
  assert.equal(railBridge.isBridge, true);
  assert.ok(eng.stats.bridgeTiles >= 1);

  // 2) 高架轻轨 (+10m) 立体跨越既有林荫大道（存入 trackOverlay），拆除先拆高架轻轨保留大道！
  const [hx, hy] = eng.stats.cityHallPos;
  assert.equal(eng.build(hx - 2, hy + 1, 'avenue').ok, true);
  const crossMetro = eng.build(hx - 2, hy + 1, 'metro_track', { elevation: 10 });
  assert.equal(crossMetro.ok, true, '高架轻轨 (+10m) 应可立体跨越既有林荫大道');
  assert.equal(eng.tileAt(hx - 2, hy + 1).building.id, 'avenue');
  assert.equal(eng.tileAt(hx - 2, hy + 1).trackOverlay.id, 'metro_track');
  assert.equal(eng.tileAt(hx - 2, hy + 1).trackOverlay.elevation, 10);

  const b1 = eng.bulldoze(hx - 2, hy + 1);
  assert.equal(b1.ok, true);
  assert.equal(eng.tileAt(hx - 2, hy + 1).trackOverlay, null, '首次拆除应移除上层高架轻轨');
  assert.equal(eng.tileAt(hx - 2, hy + 1).building.id, 'avenue', '地面林荫大道应完好保留');

  // 3) 地下隧道 (-10m) 铁路下穿城市高速 + 市中心火车站与双向铁路联动发车、触发发现与完成任务
  assert.equal(eng.build(hx - 3, hy + 1, 'highway', { elevation: 0 }).ok, true);
  assert.equal(eng.build(hx - 3, hy + 1, 'rail_track', { elevation: -10 }).ok, true, '地下铁路隧道应可下穿城市高速');
  assert.equal(eng.tileAt(hx - 3, hy + 1).trackOverlay.elevation, -10);

  assert.equal(eng.build(hx + 2, hy + 2, 'rail_hub').ok, true);
  for (let i = 1; i <= 6; i++) {
    eng.build(hx + 2 + i, hy + 2, 'rail_track', { elevation: 0 });
  }
  assert.ok(eng.stats.railTiles >= 6);
  assert.ok(eng.trains.length >= 1, '连通双向铁路与车站后应自动生成城际列车');
  assert.ok(eng.discoveries.includes('disc_rail_transit'), '建成火车站与轨道应触发立体轨交发现');
  assert.equal(eng.claimQuest('transit_hub').ok, true, '轨交大都会任务应可成功领取');

  // 4) 自动迁移旧版 20×20 存档（无 gridSize 字段）至新版 48×48 中心核心区
  const legacySave = {
    mapId: 'sunny_bay',
    cityName: '旧版晴湾',
    day: 15,
    cash: 4500,
    mayorTier: 2,
    unlockedSectors: ['0,0', '1,0', '2,0', '0,1', '1,1', '2,1', '0,2', '1,2', '2,2', '3,1'],
    buildings: [
      { x: 5, y: 4, id: 'city_hall', level: 2 },
      { x: 5, y: 5, id: 'road', level: 1 },
      { x: 4, y: 4, id: 'residential', level: 2, pop: 72 },
      { x: 13, y: 5, id: 'commercial', level: 1, jobs: 18 },
    ],
  };
  const migrated = new CityEngine({ savedCity: legacySave, rng: makeRng(1) });
  assert.equal(migrated.tileAt(5 + CORE_OFFSET, 4 + CORE_OFFSET).building.id, 'city_hall');
  assert.equal(migrated.tileAt(4 + CORE_OFFSET, 4 + CORE_OFFSET).building.id, 'residential');
  assert.equal(migrated.tileAt(4 + CORE_OFFSET, 4 + CORE_OFFSET).building.level, 2);
  assert.equal(migrated.tileAt(13 + CORE_OFFSET, 5 + CORE_OFFSET).building.id, 'commercial', '旧版外扩地块建筑应平滑迁移并保持解锁');
  assert.equal(migrated.tileAt(13 + CORE_OFFSET, 5 + CORE_OFFSET).unlocked, true);
});

test('街景车流与人行道市民：多车型右行车道、人行道漫步（禁入高速）、步态动画与跨日扩容', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(20261221) });
  eng.mayorTier = 3;
  eng.cash = 80000;
  const [hx, hy] = eng.stats.cityHallPos;

  // 铺设由普通道路、林荫大道、城市高速组成的网格路网，并配公交站、公园与住宅
  for (let x = hx - 4; x <= hx + 4; x++) {
    eng.build(x, hy + 1, x <= hx ? 'road' : 'avenue');
    eng.build(x, hy + 3, 'road');
  }
  for (let y = hy - 2; y <= hy + 3; y++) {
    eng.build(hx - 4, y, 'road');
    eng.build(hx + 2, y, 'avenue');
  }
  for (let x = hx - 4; x <= hx + 2; x++) {
    eng.build(x, hy + 5, 'highway');
  }
  eng.build(hx - 2, hy, 'bus_stop');
  eng.build(hx - 1, hy, 'park');
  eng.build(hx + 1, hy, 'residential');
  eng.build(hx + 3, hy, 'commercial');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'power_plant');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_tower');

  // 验证多车型、右行车道偏移与车流规模
  assert.ok(eng.cars.length >= 15, `连通网格路网应生成充足车辆（实测 ${eng.cars.length}）`);
  const validKinds = new Set(['sedan', 'suv', 'taxi', 'bus', 'truck']);
  const seenKinds = new Set();
  for (const c of eng.cars) {
    assert.ok(validKinds.has(c.kind), `未知车型 ${c.kind}`);
    seenKinds.add(c.kind);
    assert.ok(Number.isFinite(c.renderX) && Number.isFinite(c.renderY), '车辆应包含有效右行渲染坐标');
    const dotRight = c.laneOffX * -c.dy + c.laneOffY * c.dx;
    assert.ok(dotRight > 0.08, `车辆应靠右侧车道行驶（实测右偏移投影 ${dotRight.toFixed(3)}）`);
  }
  assert.ok(seenKinds.size >= 3, `车流应呈现至少 3 种车型（实测 ${[...seenKinds].join(',')}）`);

  // 验证人行道市民漫步（永不踏入城市高速）与公园市民
  const roadWalkers = eng.walkers.filter((w) => w.mode === 'road');
  const parkWalkers = eng.walkers.filter((w) => w.mode === 'park');
  assert.ok(roadWalkers.length >= 8, `人行道应有充足行走市民（实测 ${roadWalkers.length}）`);
  assert.ok(parkWalkers.length >= 1, `存在公园时也应保留公园漫步市民（实测 ${parkWalkers.length}）`);
  for (const w of roadWalkers) {
    const fromTile = eng.tileAt(w.fromX, w.fromY);
    const toTile = eng.tileAt(w.toX, w.toY);
    assert.notEqual(fromTile?.building?.id, 'highway', '行人不得出现在城市高速上');
    assert.notEqual(toTile?.building?.id, 'highway', '行人不得走向城市高速');
    assert.ok(w.color && w.pantsColor && w.skinTone && w.hairColor, '行人应具备完整衣着与肤发外观属性');
  }

  // 验证推进动画帧后车辆右行移动（允许红灯短暂停等，跨周期顺畅放行）、行人迈步步态推进，以及跨日自动刷新街景密度
  const sampleCar = eng.cars.find((c) => !eng._hasTrafficLight(eng.tileAt(c.toX, c.toY))) || eng.cars[0];
  const sampleWalker = roadWalkers.find((w) => !eng._hasTrafficLight(eng.tileAt(w.toX, w.toY))) || roadWalkers[0];
  const carX0 = sampleCar.renderX;
  const carY0 = sampleCar.renderY;
  const stride0 = sampleWalker.stride;
  for (let i = 0; i < 12; i++) eng.step(0.05);
  assert.ok(Math.hypot(sampleCar.renderX - carX0, sampleCar.renderY - carY0) > 0.05, '车辆应沿车道持续行驶');
  assert.ok(sampleWalker.stride > stride0 + 1.0, '人行道行人步态动画应持续推进');

  const walkersBeforePop = eng.walkers.length;
  eng.stats.population += 1500;
  eng._advanceDay();
  assert.ok(eng.walkers.length >= walkersBeforePop, '跨日人口增长应自动同步刷新街景行人密度');
});

test('双向铁路与地铁即刻发车（>=2格连通）、孤立轨抗断流、站点跨网衔接、三节编组折返与一键标高改建', () => {
  const eng = new CityEngine({ mapId: 'twin_rivers', rng: makeRng(20261222) });
  eng.mayorTier = 3;
  eng.cash = 50000;
  const [hx, hy] = eng.stats.cityHallPos;

  // 1) 先放置 1 格孤立铁路（绝不能导致后续连通线路断流！）
  assert.equal(eng.build(hx - 5, hy - 3, 'rail_track', { elevation: 0 }).ok, true);
  assert.equal(eng.trains.length, 0, '单格孤立铁路不应凭空生成列车');

  // 2) 在另一处仅铺设 2 格连通双向铁路：必须即刻自动生成列车（含地铁通勤涂装）！
  assert.equal(eng.build(hx - 4, hy + 2, 'rail_track', { elevation: 0 }).ok, true);
  assert.equal(eng.build(hx - 3, hy + 2, 'rail_track', { elevation: 0 }).ok, true);
  assert.ok(eng.trains.length >= 1, '铺设 2 格连通双向铁路后应立即出现列车');
  assert.equal(eng.trains[0].livery, 'subway', '首发铁路列车应呈现高辨识度地铁通勤涂装');

  // 3) 2 格短线尽头往返推进多帧后，列车应平稳折返且永不消失
  for (let i = 0; i < 60; i++) eng.step(0.05);
  assert.ok(eng.trains.length >= 1, '2 格短线上的列车应在尽头平稳折返而不消失');
  assert.ok(Number.isFinite(eng.trains[0].prevX) && Number.isFinite(eng.trains[0].nextX), '三节编组应维护前后轨道锚点');

  // 4) 轻轨站紧邻双向铁路时应无缝接入轨道掩码并保持列车运行
  assert.equal(eng.build(hx - 2, hy + 2, 'metro_station').ok, true);
  assert.ok((eng.tileAt(hx - 3, hy + 2).building.trackMask & 2) !== 0, '紧邻双向铁路的轻轨站应与铁路轨道连通');

  // 5) 2 格高架轻轨同样即刻生成地铁列车
  assert.equal(eng.build(hx - 4, hy - 1, 'metro_track', { elevation: 10 }).ok, true);
  assert.equal(eng.build(hx - 3, hy - 1, 'metro_track', { elevation: 10 }).ok, true);
  assert.ok(eng.metros.length >= 1, '铺设 2 格高架轻轨后应立即出现地铁列车');

  // 6) 一键切换轨道标高（0m -> +10m 高架 -> -10m 隧道），并阻止跨河桥切为地下隧道
  const cashBeforeElev = eng.cash;
  const toElev = eng.setTrackElevation(hx - 4, hy + 2, 10);
  assert.equal(toElev.ok, true);
  assert.equal(eng.tileAt(hx - 4, hy + 2).building.elevation, 10);
  assert.equal(cashBeforeElev - eng.cash, 20);
  const toTunnel = eng.setTrackElevation(hx - 4, hy + 2, -10);
  assert.equal(toTunnel.ok, true);
  assert.equal(eng.tileAt(hx - 4, hy + 2).building.elevation, -10);

  const waterTile = eng.grid.find((t) => t.unlocked && t.terrain === 'water');
  assert.ok(waterTile);
  assert.equal(eng.build(waterTile.x, waterTile.y, 'rail_track', { elevation: 0 }).ok, true);
  assert.equal(eng.setTrackElevation(waterTile.x, waterTile.y, -10).ok, false, '跨河铁路桥不可切换为地下隧道');
});

test('公铁平交道口（双向铺设互通）、双轨交叉、存档标高保真、道口一键改建高架与列车优先礼让', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(20261225) });
  eng.mayorTier = 3;
  eng.cash = 80000;
  const [hx, hy] = eng.stats.cityHallPos;

  // 1) 先在市政厅东侧铺设南北向 0m 地面双向铁路（复现截图场景：道路试图跨越已有地面铁路）
  const crossX = hx + 3;
  const crossY = hy + 1;
  for (let y = crossY - 2; y <= crossY + 2; y++) {
    assert.equal(eng.build(crossX, y, 'rail_track', { elevation: 0 }).ok, true, `应在 (${crossX},${y}) 铺设地面铁路`);
  }

  // 2) 使用 buildRoadLine 从市政厅初始路网直接拖拽横跨地面铁路，并在铁轨另一侧建住宅区！
  const corridor = [];
  for (let x = hx; x <= crossX + 2; x++) corridor.push({ x, y: crossY });
  const lineRes = eng.buildRoadLine(corridor, 'road');
  assert.equal(lineRes.ok, true, '拖拽道路跨越地面铁路必须成功');

  const crossTile = eng.tileAt(crossX, crossY);
  assert.equal(crossTile.building.id, 'road', '平交道口底层应为连通道路');
  assert.equal(crossTile.building.elevation, 0);
  assert.equal(crossTile.trackOverlay.id, 'rail_track', '原有地面铁路应自动转入 trackOverlay');
  assert.equal(crossTile.trackOverlay.elevation, 0, '平交道口轨交标高必须严格保持 0m');
  assert.equal(eng._getTrackElevation(crossX, crossY, 'rail'), 0, '_getTrackElevation 不可将 0m 误判为 +10m');
  assert.ok((crossTile.building.roadMask & 2) !== 0 && (crossTile.building.roadMask & 8) !== 0, '道路掩码应东西贯通');
  assert.ok((crossTile.trackOverlay.trackMask & 1) !== 0 && (crossTile.trackOverlay.trackMask & 4) !== 0, '铁路掩码应南北贯通');

  // 铁路另一侧住宅区必须通过平交道口与市政厅主路连通！
  assert.equal(eng.build(crossX + 2, crossY - 1, 'residential').ok, true);
  assert.equal(eng.tileAt(crossX + 2, crossY - 1).building.roadConnected, true, '铁轨对岸建筑应通过平交道口直连市政厅');

  // 3) 反向建造顺序：先铺林荫大道，再在其上铺设 0m 地面铁路
  const revX = hx - 3;
  const revY = hy + 1;
  assert.equal(eng.build(revX, revY, 'avenue').ok, true);
  const revRail = eng.build(revX, revY, 'rail_track', { elevation: 0 });
  assert.equal(revRail.ok, true, '0m 地面铁路应可直接跨越既有林荫大道形成平交道口');
  assert.equal(revRail.isLevelCrossing, true);
  assert.equal(eng.tileAt(revX, revY).building.id, 'avenue');
  assert.equal(eng.tileAt(revX, revY).trackOverlay.id, 'rail_track');
  assert.equal(eng.tileAt(revX, revY).trackOverlay.elevation, 0);

  // 4) 存档导出再读档，验证 0m 平交道口 trackOverlay 标高保真（绝不跳变为 10m）
  const exported = eng.exportState();
  const savedOv = exported.trackOverlays.find((o) => o.x === crossX && o.y === crossY);
  assert.ok(savedOv, '导出存档应包含平交道口 trackOverlay');
  assert.equal(savedOv.elevation, 0, '导出存档中平交道口标高应为 0');
  const reloaded = new CityEngine({ savedCity: exported, rng: makeRng(20261225) });
  const rCross = reloaded.tileAt(crossX, crossY);
  assert.equal(rCross.building.id, 'road');
  assert.equal(rCross.trackOverlay.id, 'rail_track');
  assert.equal(rCross.trackOverlay.elevation, 0, '读档后平交道口标高应仍为 0m');
  assert.equal(reloaded.tileAt(crossX + 2, crossY - 1).building.roadConnected, true);

  // 5) 列车优先礼让：当有地面列车经过平交道口时，即将进入道口的车辆应暂停等待，列车驶离后恢复通行
  assert.ok(eng.trains.length >= 1, '贯通 5 格地面铁路应已有列车运行');
  eng.trains[0].x = crossX;
  eng.trains[0].y = crossY;
  eng.trains[0].fromX = crossX;
  eng.trains[0].fromY = crossY;
  eng.trains[0].toX = crossX;
  eng.trains[0].toY = crossY + 1;
  eng.trains[0].trackType = 'rail';
  assert.equal(eng._hasGroundTrainNear(crossX, crossY, 1.85), true);
  const testCar = {
    fromX: crossX - 1,
    fromY: crossY,
    toX: crossX,
    toY: crossY,
    x: crossX - 0.5,
    y: crossY,
    nx: crossX,
    ny: crossY,
    dx: 1,
    dy: 0,
    visDx: 1,
    visDy: 0,
    laneOffX: 0,
    laneOffY: 0.14,
    renderX: crossX - 0.5,
    renderY: crossY + 0.14,
    t: 0.5,
    speed: 1.5,
    kind: 'sedan',
    color: '#3B82F6',
  };
  eng.cars = [testCar];
  eng._stepEntities(0.05);
  assert.equal(testCar.t, 0.5, '列车通过平交道口时，接近道口的车辆应在停止线前礼让等待');

  // 6) 平交道口检视数据与一键升级为高架桥 (+10m) / 隧道 (-10m) / 恢复平交 (0m)
  const insp = eng.getBuildingInspectorData(crossX, crossY);
  assert.equal(insp.trackOverlay.id, 'rail_track');
  assert.match(insp.quote, /平交道口/);
  assert.equal(eng.setTrackElevation(crossX, crossY, 10).ok, true, '道口应支持一键将轨交升级为 +10m 高架');
  assert.equal(eng.tileAt(crossX, crossY).trackOverlay.elevation, 10);
  assert.equal(eng.setTrackElevation(crossX, crossY, -10).ok, true, '道口应支持一键切换为 -10m 地下隧道');
  assert.equal(eng.tileAt(crossX, crossY).trackOverlay.elevation, -10);
  assert.equal(eng.setTrackElevation(crossX, crossY, 0).ok, true, '道口应支持切回 0m 平交道口');
  assert.equal(eng.tileAt(crossX, crossY).trackOverlay.elevation, 0);

  // 7) 道路升级保留轨交层 + 异种双轨（双向铁路 × 高架轻轨）交叉互通 + 分层拆除
  assert.equal(eng.build(crossX, crossY, 'avenue').ok, true, '道口地面道路升级林荫道应保留轨交层');
  assert.equal(eng.tileAt(crossX, crossY).building.id, 'avenue');
  assert.equal(eng.tileAt(crossX, crossY).trackOverlay.id, 'rail_track');

  const dualX = crossX;
  const dualY = crossY - 2;
  const dualRes = eng.build(dualX, dualY, 'metro_track', { elevation: 10 });
  assert.equal(dualRes.ok, true, '高架轻轨应可立体跨越已有地面双向铁路');
  assert.equal(eng.tileAt(dualX, dualY).building.id, 'rail_track');
  assert.equal(eng.tileAt(dualX, dualY).trackOverlay.id, 'metro_track');
  assert.equal(eng.bulldoze(dualX, dualY).ok, true);
  assert.equal(eng.tileAt(dualX, dualY).trackOverlay, null, '首次拆除应先移除上层轻轨');
  assert.equal(eng.tileAt(dualX, dualY).building.id, 'rail_track', '底层双向铁路应完好保留');
});

test('三层立体交通立交（道路/林荫道/高速 + 地面铁路 + 高架轻轨）：全建造顺序、路网连通、道路升级、存档保真与自上而下拆除', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(20261226) });
  eng.mayorTier = 3;
  eng.cash = 120000;
  const [hx, hy] = eng.stats.cityHallPos;

  // 1) 顺序 A：先铺南北向 0m 地面铁路 + +10m 高架轻轨双轨叠加走廊，再拖拽道路横跨！
  const hubX = hx + 3;
  const hubY = hy + 1;
  for (let y = hubY - 2; y <= hubY + 2; y++) {
    assert.equal(eng.build(hubX, y, 'rail_track', { elevation: 0 }).ok, true);
    assert.equal(eng.build(hubX, y, 'metro_track', { elevation: 10 }).ok, true);
  }
  const preTile = eng.tileAt(hubX, hubY);
  assert.equal(preTile.building.id, 'rail_track');
  assert.equal(preTile.trackOverlay.id, 'metro_track');
  assert.equal(preTile.trackOverlay2, null);

  const corridor = [];
  for (let x = hx; x <= hubX + 2; x++) corridor.push({ x, y: hubY });
  const lineRes = eng.buildRoadLine(corridor, 'road');
  assert.equal(lineRes.ok, true, '道路必须可直接横跨地面铁路 + 高架轻轨双轨叠加走廊');

  const hubTile = eng.tileAt(hubX, hubY);
  assert.equal(hubTile.building.id, 'road', '底层应为道路');
  assert.equal(hubTile.building.elevation, 0);
  assert.equal(hubTile.trackOverlay.id, 'rail_track', '0m 地面铁路应优先进入 trackOverlay');
  assert.equal(hubTile.trackOverlay.elevation, 0);
  assert.equal(hubTile.trackOverlay2.id, 'metro_track', '+10m 高架轻轨应存入 trackOverlay2');
  assert.equal(hubTile.trackOverlay2.elevation, 10);
  assert.equal(getTrackOverlays(hubTile).length, 2);

  // 验证道路掩码、双轨掩码、平交道口判定、标高查询与对岸住宅区 BFS 连通性
  assert.ok((hubTile.building.roadMask & 2) !== 0 && (hubTile.building.roadMask & 8) !== 0, '道路掩码应东西贯通');
  assert.ok((hubTile.trackOverlay.trackMask & 1) !== 0 && (hubTile.trackOverlay.trackMask & 4) !== 0, '铁路掩码应南北贯通');
  assert.ok((hubTile.trackOverlay2.trackMask & 1) !== 0 && (hubTile.trackOverlay2.trackMask & 4) !== 0, '轻轨掩码应南北贯通');
  assert.equal(eng._isGroundLevelCrossing(hubTile), true, '含 0m 地面铁路的三层立交应识别为平交道口');
  assert.equal(eng._tileHasTrack(hubX, hubY, 'rail'), true);
  assert.equal(eng._tileHasTrack(hubX, hubY, 'metro'), true);
  assert.equal(eng._getTrackElevation(hubX, hubY, 'rail'), 0);
  assert.equal(eng._getTrackElevation(hubX, hubY, 'metro'), 10);

  assert.equal(eng.build(hubX + 2, hubY - 1, 'residential').ok, true);
  assert.equal(eng.tileAt(hubX + 2, hubY - 1).building.roadConnected, true, '双轨走廊对岸住宅区应与市政厅完全连通');

  // 检视器信息验证
  const insp = eng.getBuildingInspectorData(hubX, hubY);
  assert.equal(insp.trackOverlays.length, 2);
  assert.match(insp.quote, /平交道口/);

  // 2) 直接在双轨上建造 avenue 与 highway（顺序 A 变体）
  const aveRes = eng.build(hubX, hubY - 1, 'avenue');
  assert.equal(aveRes.ok, true, '林荫大道应可直接铺设在双轨叠加地块上');
  assert.equal(eng.tileAt(hubX, hubY - 1).building.id, 'avenue');
  assert.equal(getTrackOverlays(eng.tileAt(hubX, hubY - 1)).length, 2);

  const hwRes = eng.build(hubX, hubY + 1, 'highway', { elevation: 0 });
  assert.equal(hwRes.ok, true, '城市高速应可直接铺设在双轨叠加地块上');
  assert.equal(eng.tileAt(hubX, hubY + 1).building.id, 'highway');
  assert.equal(getTrackOverlays(eng.tileAt(hubX, hubY + 1)).length, 2);

  // 3) 顺序 B：先建 road + rail_track (0m)，再叠加 metro_track (+10m)，再原位改建任一叠层标高 ($20)
  const ordBX = hx - 3;
  const ordBY = hy + 1;
  assert.equal(eng.build(ordBX, ordBY, 'road').ok, true);
  assert.equal(eng.build(ordBX, ordBY, 'rail_track', { elevation: 0 }).ok, true);
  assert.equal(eng.build(ordBX, ordBY, 'metro_track', { elevation: 10 }).ok, true);
  const ordBTile = eng.tileAt(ordBX, ordBY);
  assert.equal(ordBTile.building.id, 'road');
  assert.equal(ordBTile.trackOverlay.id, 'rail_track');
  assert.equal(ordBTile.trackOverlay2.id, 'metro_track');
  assert.equal(eng._isGroundLevelCrossing(ordBTile), true);

  // 对任一叠层原地调整标高应仅花费 $20 且保留另一轨交层
  const cashBeforeElev = eng.cash;
  const metroToTunnel = eng.build(ordBX, ordBY, 'metro_track', { elevation: -10 });
  assert.equal(metroToTunnel.ok, true, '应可原地将第二叠层轻轨调整为 -10m 隧道');
  assert.equal(cashBeforeElev - eng.cash, 20);
  assert.equal(ordBTile.trackOverlay2.elevation, -10);
  assert.equal(ordBTile.trackOverlay.elevation, 0);
  assert.equal(eng.build(ordBX, ordBY, 'metro_track', { elevation: -10 }).ok, false, '同标高重复建造应被拒绝');
  assert.equal(eng.setTrackElevation(ordBX, ordBY, 10, 'metro').ok, true, 'setTrackElevation 应支持指定 trackType 调标高');
  assert.equal(ordBTile.trackOverlay2.elevation, 10);

  // 4) 顺序 C：先建 metro_track (+10m)，再建 rail_track (0m)，再铺设 road -> 仍应优先将 0m 铁路置于 trackOverlay
  const ordCX = hx - 3;
  const ordCY = hy + 2;
  assert.equal(eng.build(ordCX, ordCY, 'metro_track', { elevation: 10 }).ok, true);
  assert.equal(eng.build(ordCX, ordCY, 'rail_track', { elevation: 0 }).ok, true);
  const roadOnMetroRail = eng.build(ordCX, ordCY, 'road');
  assert.equal(roadOnMetroRail.ok, true, '先轻轨后铁路的双轨地块同样应允许直接铺路');
  assert.equal(roadOnMetroRail.isLevelCrossing, true);
  const ordCTile = eng.tileAt(ordCX, ordCY);
  assert.equal(ordCTile.building.id, 'road');
  assert.equal(ordCTile.trackOverlay.id, 'rail_track', '0m 平交轨交应优先转入 trackOverlay');
  assert.equal(ordCTile.trackOverlay.elevation, 0);
  assert.equal(ordCTile.trackOverlay2.id, 'metro_track');
  assert.equal(ordCTile.trackOverlay2.elevation, 10);
  assert.equal(eng._isGroundLevelCrossing(ordCTile), true);

  // 5) 道路升级（road -> avenue -> highway）必须完整保留全部双轨叠层
  assert.equal(eng.build(hubX, hubY, 'avenue').ok, true);
  assert.equal(hubTile.building.id, 'avenue');
  assert.equal(hubTile.trackOverlay.id, 'rail_track');
  assert.equal(hubTile.trackOverlay2.id, 'metro_track');
  assert.equal(eng.build(hubX, hubY, 'highway', { elevation: 0 }).ok, true);
  assert.equal(hubTile.building.id, 'highway');
  assert.equal(hubTile.trackOverlay.id, 'rail_track');
  assert.equal(hubTile.trackOverlay2.id, 'metro_track');

  // 6) 存档导出与读档保真：同一坐标双轨叠层均通过既有 trackOverlays 数组完整往返还原
  const exported = eng.exportState();
  const hubSavedOverlays = exported.trackOverlays.filter((o) => o.x === hubX && o.y === hubY);
  assert.equal(hubSavedOverlays.length, 2, '导出存档应包含该地块全部 2 条轨交叠层');
  const reloaded = new CityEngine({ savedCity: exported, rng: makeRng(20261226) });
  const rHub = reloaded.tileAt(hubX, hubY);
  assert.equal(rHub.building.id, 'highway');
  assert.equal(rHub.trackOverlay.id, 'rail_track');
  assert.equal(rHub.trackOverlay.elevation, 0);
  assert.equal(rHub.trackOverlay2.id, 'metro_track');
  assert.equal(rHub.trackOverlay2.elevation, 10);
  assert.equal(reloaded._isGroundLevelCrossing(rHub), true);
  assert.equal(reloaded._getTrackElevation(hubX, hubY, 'rail'), 0);
  assert.equal(reloaded._getTrackElevation(hubX, hubY, 'metro'), 10);
  assert.equal(reloaded.tileAt(hubX + 2, hubY - 1).building.roadConnected, true);

  // 7) 自上而下分层拆除：先拆最高标高轨交 (+10m 轻轨)，再拆低层轨交 (0m 铁路)，最后拆底层道路
  assert.equal(eng.bulldoze(hubX, hubY).ok, true);
  assert.equal(hubTile.trackOverlay.id, 'rail_track', '首次拆除应先移除 +10m 高架轻轨，保留 0m 铁路');
  assert.equal(hubTile.trackOverlay2, null);
  assert.equal(hubTile.building.id, 'highway');

  assert.equal(eng.bulldoze(hubX, hubY).ok, true);
  assert.equal(hubTile.trackOverlay, null, '第二次拆除应移除 0m 地面铁路');
  assert.equal(hubTile.trackOverlay2, null);
  assert.equal(hubTile.building.id, 'highway', '底层高速道路仍应保留');

  assert.equal(eng.bulldoze(hubX, hubY).ok, true);
  assert.equal(hubTile.building, null, '第三次拆除应清空道路');

  // 反向槽位标高测试（trackOverlay 为 +10m 轻轨，trackOverlay2 为 0m 铁路）：首次拆除仍须先拆 +10m 轻轨并将 0m 铁路前移至 trackOverlay
  const revStackX = hx - 3;
  const revStackY = hy + 3;
  assert.equal(eng.build(revStackX, revStackY, 'road').ok, true);
  assert.equal(eng.build(revStackX, revStackY, 'metro_track', { elevation: 10 }).ok, true);
  assert.equal(eng.build(revStackX, revStackY, 'rail_track', { elevation: 0 }).ok, true);
  const revStackTile = eng.tileAt(revStackX, revStackY);
  assert.equal(revStackTile.trackOverlay.id, 'metro_track');
  assert.equal(revStackTile.trackOverlay2.id, 'rail_track');
  assert.equal(eng._isGroundLevelCrossing(revStackTile), true, '即便 0m 铁路位于 trackOverlay2 仍须识别为平交道口');

  assert.equal(eng.bulldoze(revStackX, revStackY).ok, true);
  assert.equal(revStackTile.trackOverlay.id, 'rail_track', '首次拆除应优先移除 +10m 轻轨并将剩余 0m 铁路压缩至 trackOverlay');
  assert.equal(revStackTile.trackOverlay2, null);
  assert.equal(revStackTile.building.id, 'road');
});

test('6座世界著名奇观建筑（埃菲尔铁塔/东京铁塔/大本钟/悉尼歌剧院/自由女神/哈利法塔）：分级解锁、唯一约束、滨水加成、盛会、奇观发现与存档恢复', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(20261229) });
  eng.cash = 100000;
  const [hx, hy] = eng.stats.cityHallPos;
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'power_plant');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'power_plant');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 3, 'water_pump');
  for (let x = hx - 4; x <= hx + 6; x++) eng.build(x, hy + 1, 'road');

  // 1) 分级解锁检查：Lv.2 禁止 Lv.3 埃菲尔铁塔；Lv.3 解锁埃菲尔与东京铁塔但禁止 Lv.4 歌剧院；Lv.4 解锁大本钟/歌剧院/自由女神但禁止 Lv.5 哈利法塔
  eng.mayorTier = 2;
  assert.equal(eng.canBuild(hx - 1, hy, 'eiffel_tower').ok, false);
  eng.mayorTier = 3;
  assert.equal(eng.canBuild(hx - 1, hy, 'eiffel_tower').ok, true);
  assert.equal(eng.canBuild(hx + 1, hy, 'tokyo_tower').ok, true);
  assert.equal(eng.canBuild(hx + 2, hy, 'opera_house').ok, false);

  // 建造埃菲尔铁塔 + 唯一性校验 + 举办国际灯光盛会
  assert.equal(eng.build(hx - 1, hy, 'eiffel_tower').ok, true);
  assert.equal(eng.canBuild(hx - 2, hy, 'eiffel_tower').ok, false, '世界奇观应严格遵循全城唯一性');
  assert.ok(eng.unlockedKnowledge.includes('eiffel_tower'));
  assert.ok(eng.discoveries.includes('disc_landmark'));
  const eiffelInsp = eng.getBuildingInspectorData(hx - 1, hy);
  assert.ok(eiffelInsp.specialAction && eiffelInsp.specialAction.kind === 'festival');
  assert.equal(eng.hostFestival(hx - 1, hy).ok, true, '埃菲尔铁塔应支持举办国际盛会');

  // 建造东京铁塔 -> 达成 ≥2 座世界奇观，触发 disc_world_wonders 现象发现与 world_wonders 任务可领奖
  assert.equal(eng.build(hx + 1, hy, 'tokyo_tower').ok, true);
  assert.ok(eng.discoveries.includes('disc_world_wonders'), '建成 2 座世界奇观应自动触发世界奇观群发现');
  const qWonder = eng.claimQuest('world_wonders');
  assert.equal(qWonder.ok, true);
  assert.equal(qWonder.reward, 5000);

  // 2) Lv.4 解锁大本钟、悉尼歌剧院、自由女神像，并验证临水滨水奇观加成
  eng.mayorTier = 4;
  assert.equal(eng.canBuild(hx + 3, hy, 'burj_khalifa').ok, false, 'Lv.4 尚不可建 Lv.5 终极奇观哈利法塔');
  assert.equal(eng.build(hx - 2, hy, 'big_ben').ok, true);

  // 在晴湾中心区内湾泻湖 (29..30, 29..30) 旁铺路并临水建造悉尼歌剧院与自由女神像
  for (let y = hy + 1; y <= 28; y++) eng.build(28, y, 'road');
  eng.build(29, 27, 'road');
  eng.build(28, 29, 'road');
  const operaPrev = eng.previewPlacementSynergies(29, 28, 'opera_house');
  assert.ok(operaPrev.tags.some((t) => t.text.includes('滨水奇观')), '临水预览悉尼歌剧院应提示滨水奇观加成');
  assert.equal(eng.build(29, 28, 'opera_house').ok, true);
  assert.ok(eng.tileAt(29, 28).building.synergies.includes('waterfront'), '临水悉尼歌剧院应激活 waterfront 协同');

  assert.equal(eng.build(28, 30, 'statue_liberty').ok, true);
  assert.ok(eng.tileAt(28, 30).building.synergies.includes('waterfront'), '临水自由女神像应激活 waterfront 协同');

  // 3) Lv.5 解锁终极奇观哈利法塔，并验证所有 6 座世界奇观存档无损往返恢复
  eng.mayorTier = 5;
  const revBeforeBurj = eng.stats.revenue;
  assert.equal(eng.build(hx + 3, hy, 'burj_khalifa').ok, true);
  assert.ok(eng.stats.revenue > revBeforeBurj + 350, '哈利法塔通水电路后应带来巨额文旅收入');

  const snap = eng.exportState();
  const restored = new CityEngine({ savedCity: snap, rng: makeRng(20261229) });
  for (const wid of WORLD_WONDER_IDS) {
    assert.equal(restored.stats.counts[wid], 1, `读档后应完整保留世界奇观 ${wid}`);
  }
  assert.ok(restored.discoveries.includes('disc_world_wonders'));
});

test('智能红绿灯系统：路口资格判定、全5种拓扑悬臂杆布局、12秒红黄绿+全红清空相位、车辆刹车礼让/队列与行人斑马线等灯', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(20261230) });
  eng.mayorTier = 3;
  eng.cash = 80000;
  const [hx, hy] = eng.stats.cityHallPos; // (23, 22), starter intersection at (23, 23)

  // 1) 开局市政厅前 (23, 23) 天然为十字路口，应自动激活红绿灯；尽头直路 (22, 23) 不设红绿灯
  assert.equal(eng.hasTrafficLight(hx, hy + 1), true, '市政厅前 4 岔路口应自动配备红绿灯');
  assert.equal(eng.hasTrafficLight(hx - 1, hy + 1), false, '非交叉直路/尽头不应设红绿灯');

  // 2) 构建林荫大道十字路口、城市高速交叉口、地面公铁平交道口、以及跨河桥路口以检验全部排除规则
  for (let x = hx - 3; x <= hx + 3; x++) eng.build(x, hy + 3, 'avenue');
  for (let y = hy + 1; y <= hy + 5; y++) eng.build(hx + 1, y, 'avenue');
  assert.equal(eng.hasTrafficLight(hx + 1, hy + 3), true, '林荫大道 4 岔路口应配备红绿灯');

  // 拐角 L 形 (armCount === 2) 不应设红绿灯
  eng.build(hx - 3, hy + 4, 'road');
  assert.equal(eng.hasTrafficLight(hx - 3, hy + 4), false, '普通直路/端头不应设红绿灯');

  // 城市高速路口不设红绿灯
  for (let x = hx - 2; x <= hx + 2; x++) eng.build(x, hy + 6, 'highway', { elevation: 0 });
  eng.build(hx, hy + 5, 'highway', { elevation: 0 });
  assert.equal(eng.hasTrafficLight(hx, hy + 6), false, '城市高速交叉口不应设红绿灯');

  // 地面公铁平交道口已有铁路栏杆与双闪红灯，不应叠放红绿灯
  eng.build(hx + 1, hy + 1, 'rail_track', { elevation: 0 });
  assert.equal(eng._isGroundLevelCrossing(eng.tileAt(hx + 1, hy + 1)), true);
  assert.equal(eng.hasTrafficLight(hx + 1, hy + 1), false, '公铁平交道口不应重复叠加红绿灯');

  // 3) 校验全部 5 种路口拓扑（十字 + 4 种丁字）的悬臂灯杆几何与非碰撞间距
  for (const mask of [15, 14, 11, 13, 7]) {
    const poles = getTrafficLightPoles(mask, true);
    assert.equal(poles.length, 2, `mask=${mask} 应返回 2 根主悬臂信号灯杆`);
    const axes = new Set(poles.map((p) => p.axis));
    assert.deepEqual([...axes].sort(), ['ew', 'ns'], `mask=${mask} 应分别覆盖 NS 与 EW 两个通行轴`);
    const tip0 = [poles[0].ox + poles[0].armX, poles[0].oy + poles[0].armY];
    const tip1 = [poles[1].ox + poles[1].armX, poles[1].oy + poles[1].armY];
    assert.ok(Math.hypot(tip0[0] - tip1[0], tip0[1] - tip1[1]) >= 0.45, `mask=${mask} 双悬臂杆端距应保持安全净空`);
  }
  assert.equal(getTrafficLightPoles(5, false).length, 0, '直路不应生成红绿灯杆');
  assert.equal(getTrafficLightPoles(3, false).length, 0, 'L 形弯道不应生成红绿灯杆');

  // 4) 校验 12 秒完整相位周期：NS绿 -> NS黄 -> 全红清空 -> EW绿 -> EW黄 -> 全红清空
  // 以及在 3 格间距规则网格上同一时刻能自然分散呈现红、黄、绿三色相位（避免全城同步锁死）
  const ix = hx + 1;
  const iy = hy + 3;
  eng.signalTime = 0;
  const initPhase = eng.getTrafficLightState(ix, iy).phase;
  const baseT = (12 - initPhase) % 12;
  const sampleAt = (dt) => {
    eng.signalTime = baseT + dt;
    return eng.getTrafficLightState(ix, iy);
  };
  assert.deepEqual({ ns: sampleAt(1.0).ns, ew: sampleAt(1.0).ew }, { ns: 'green', ew: 'red' });
  assert.deepEqual({ ns: sampleAt(5.0).ns, ew: sampleAt(5.0).ew }, { ns: 'yellow', ew: 'red' });
  assert.deepEqual({ ns: sampleAt(5.8).ns, ew: sampleAt(5.8).ew }, { ns: 'red', ew: 'red' });
  assert.deepEqual({ ns: sampleAt(7.5).ns, ew: sampleAt(7.5).ew }, { ns: 'red', ew: 'green' });
  assert.deepEqual({ ns: sampleAt(11.0).ns, ew: sampleAt(11.0).ew }, { ns: 'red', ew: 'yellow' });
  assert.deepEqual({ ns: sampleAt(11.8).ns, ew: sampleAt(11.8).ew }, { ns: 'red', ew: 'red' });

  eng.signalTime = 1.8;
  const gridColors = new Set();
  for (const gy of [20, 23, 26, 29]) {
    for (const gx of [18, 21, 24, 27, 30]) {
      const st = eng.getTrafficLightState(gx, gy);
      gridColors.add(st.ns);
      gridColors.add(st.ew);
    }
  }
  assert.deepEqual([...gridColors].sort(), ['green', 'red', 'yellow'], '3格间距规则大道网在同一时刻应同时呈现红、黄、绿三色相位');

  // 5) 检验检查器实时显示红绿灯路口语录
  eng.signalTime = baseT + 1.0;
  const insp = eng.getBuildingInspectorData(ix, iy);
  assert.ok(insp.quote.includes('红绿灯路口') && insp.quote.includes('南北🟢绿灯') && insp.quote.includes('东西🔴红灯'));

  // 6) 检验车辆红灯前精准停在停止线并点亮刹车灯、绿灯后顺利起步通行，且后车排队不追尾
  const leadCar = {
    fromX: ix - 1,
    fromY: iy,
    toX: ix,
    toY: iy,
    x: ix - 1 + 0.44,
    y: iy,
    nx: ix,
    ny: iy,
    dx: 1,
    dy: 0,
    visDx: 1,
    visDy: 0,
    laneOffX: 0,
    laneOffY: 0.145,
    renderX: ix - 1 + 0.44,
    renderY: iy + 0.145,
    t: 0.44,
    braking: false,
    kind: 'sedan',
    isBus: false,
    color: '#DC2626',
    secondaryColor: '#E2E8F0',
    roofColor: '#DC2626',
    speed: 1.0,
  };
  const tailCar = { ...leadCar, t: 0.21, x: ix - 1 + 0.21, renderX: ix - 1 + 0.21 };
  eng.cars = [leadCar, tailCar];
  eng.signalTime = baseT + 0.5; // NS 绿灯，EW 红灯 -> 东西向车辆必须停车等待！
  for (let i = 0; i < 10; i++) eng.step(0.05);
  assert.equal(leadCar.t, 0.44, '东西向红灯期间前车应稳停在停止线前');
  assert.equal(leadCar.braking, true, '红灯停车车辆应置位 braking 以点亮刹车灯');
  assert.ok(tailCar.t < leadCar.t - 0.18, '后车应保持安全车距排队不追尾');
  assert.equal(tailCar.braking, true, '排队跟停的后车也应点亮刹车灯');

  // 切至 EW 绿灯后，车辆自动松刹起步通过路口！
  eng.signalTime = baseT + 6.5;
  for (let i = 0; i < 12; i++) eng.step(0.05);
  assert.ok(leadCar.fromX !== ix - 1 || leadCar.t > 0.7, '绿灯亮起后车辆应立即起步驶入路口');
  assert.equal(leadCar.braking, false, '绿灯畅行时应熄灭刹车状态');

  // 7) 检验人行道市民遇红灯在斑马线前礼让等灯、绿灯后继续过街
  const wk = {
    mode: 'road',
    fromX: ix - 1,
    fromY: iy,
    toX: ix,
    toY: iy,
    dx: 1,
    dy: 0,
    t: 0.52,
    side: 1,
    jitter: 0,
    sideOffX: 0,
    sideOffY: 0.365,
    x: ix - 1 + 0.52,
    y: iy + 0.365,
    waiting: false,
    stride: 0,
    speed: 0.35,
    color: '#3B82F6',
    pantsColor: '#1E293B',
    skinTone: '#FDE68A',
    hairColor: '#0F172A',
    heightScale: 1,
  };
  eng.walkers = [wk];
  eng.signalTime = baseT + 0.5; // EW 红灯
  for (let i = 0; i < 6; i++) eng.step(0.05);
  assert.equal(wk.waiting, true, '红灯期间行人应在斑马线路缘等候');
  assert.equal(wk.t, 0.52, '等灯期间行人不应闯红灯踏入斑马线');

  eng.signalTime = baseT + 6.5; // EW 绿灯
  for (let i = 0; i < 8; i++) eng.step(0.05);
  assert.equal(wk.waiting, false, '绿灯亮起后行人应解除等灯状态');
  assert.ok(wk.t > 0.58, '绿灯亮起后行人应顺利通过斑马线');
});

test('2.5D 跨河公路桥引桥坡道高度分段线性插值：桥台接缝齐平、上下行严格对称', async () => {
  const { BRIDGE_LIFT, interpRoadLift } = await import('../src/renderer.js');
  assert.equal(BRIDGE_LIFT, 8, '跨河大桥桥面标准抬升应为 8px');

  // 上桥（陆地 0 -> 桥面 8）：t ∈ [0, 0.5] 在引桥坡道线性爬升至 8，t ∈ [0.5, 1] 稳平于桥面 8
  assert.equal(interpRoadLift(0, BRIDGE_LIFT, 0), 0);
  assert.equal(interpRoadLift(0, BRIDGE_LIFT, 0.25), BRIDGE_LIFT * 0.5);
  assert.equal(interpRoadLift(0, BRIDGE_LIFT, 0.5), BRIDGE_LIFT);
  assert.equal(interpRoadLift(0, BRIDGE_LIFT, 0.75), BRIDGE_LIFT);
  assert.equal(interpRoadLift(0, BRIDGE_LIFT, 1), BRIDGE_LIFT);

  // 下桥（桥面 8 -> 陆地 0）：t ∈ [0, 0.5] 稳平于桥面 8，t ∈ [0.5, 1] 沿引桥缓坡降至 0
  assert.equal(interpRoadLift(BRIDGE_LIFT, 0, 0), BRIDGE_LIFT);
  assert.equal(interpRoadLift(BRIDGE_LIFT, 0, 0.25), BRIDGE_LIFT);
  assert.equal(interpRoadLift(BRIDGE_LIFT, 0, 0.5), BRIDGE_LIFT);
  assert.equal(interpRoadLift(BRIDGE_LIFT, 0, 0.75), BRIDGE_LIFT * 0.5);
  assert.equal(interpRoadLift(BRIDGE_LIFT, 0, 1), 0);

  // 上下行全区间镜像对称与越界钳位验证
  for (const t of [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1]) {
    assert.ok(
      Math.abs(interpRoadLift(0, BRIDGE_LIFT, t) - interpRoadLift(BRIDGE_LIFT, 0, 1 - t)) < 1e-9,
      `t=${t} 时上桥与下桥高度应严格镜像对称`
    );
  }
  assert.equal(interpRoadLift(BRIDGE_LIFT, BRIDGE_LIFT, 0.5), BRIDGE_LIFT);
  assert.equal(interpRoadLift(0, 0, 0.5), 0);
  assert.equal(interpRoadLift(0, BRIDGE_LIFT, -0.5), 0);
  assert.equal(interpRoadLift(0, BRIDGE_LIFT, 1.5), BRIDGE_LIFT);
});

test('2×2 大湖建筑（翠湖大公园 / 湖心观澜宫殿）与滨水建筑涉水建造：全湖面/半湖半岸/陆地造湖、多格防冲突、任意格检视拆除与存档无损恢复', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(77) });
  eng.mayorTier = 5;
  eng.cash = 50000;
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'fusion_dome');
  eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_plant');

  // 1) 直接在晴湾中心 2×2 天然内湾湖 (29..30, 29..30) 建造 2×2 湖心观澜宫殿（无需道路紧贴）
  const lakeCheck = eng.canBuild(29, 29, 'lake_palace');
  assert.equal(lakeCheck.ok, true, '2×2 湖心宫殿应可直接建造在晴湾中心 2×2 湖面上');
  assert.equal(lakeCheck.isOverWater, true);
  assert.equal(lakeCheck.waterCount, 4);
  assert.deepEqual(lakeCheck.footprint, [2, 2]);

  const builtPalace = eng.build(29, 29, 'lake_palace');
  assert.equal(builtPalace.ok, true);
  assert.equal(builtPalace.isOverWater, true);
  assert.equal(eng.stats.counts.lake_palace, 1, '2×2 建筑不应重复计数');
  assert.equal(eng.tileAt(29, 29).building.id, 'lake_palace');
  assert.deepEqual(eng.tileAt(30, 29).occupiedBy, { x: 29, y: 29 });
  assert.deepEqual(eng.tileAt(29, 30).occupiedBy, { x: 29, y: 29 });
  assert.deepEqual(eng.tileAt(30, 30).occupiedBy, { x: 29, y: 29 });
  assert.equal(eng.tileAt(29, 29).building.hasRoad, true, '湖心宫殿无需紧贴陆路也不应触发无路告警');
  assert.ok(eng.tileAt(29, 29).building.synergies.includes('waterfront'), '涉水落成应自动激活滨水/湖心奇观协同');

  // 2) 占用冲突防护：不能在其他 3 格上重复建造 1×1 或 2×2 建筑
  assert.equal(eng.canBuild(30, 30, 'road').ok, false, '被 2×2 大建筑占用的副格不可被道路覆盖');
  assert.equal(eng.canBuild(28, 29, 'lake_park').ok, false, '与现有 2×2 建筑部分重叠的 2×2 放置必须被拦截');

  // 3) 点击 2×2 任意副格均可完整检视与举办盛会
  const insp = eng.getBuildingInspectorData(30, 30);
  assert.ok(insp && insp.b.id === 'lake_palace', '点击 2×2 任意副格应解析回主建筑检视数据');
  assert.deepEqual(insp.footprint, [2, 2]);
  assert.equal(eng.hostFestival(30, 29).ok, true, '点击副格也应可举办国际水岸盛会');

  // 4) 陆地造湖：在开阔 2×2 陆地建造翠湖生态大公园
  const landSpot = eng.grid.find(
    (t) =>
      t.unlocked &&
      t.terrain !== 'water' &&
      eng.canBuild(t.x, t.y, 'lake_park').ok &&
      !eng.canBuild(t.x, t.y, 'lake_park').isOverWater
  );
  assert.ok(landSpot, '中心区应存在可建 2×2 翠湖公园的陆地地块');
  const builtPark = eng.build(landSpot.x, landSpot.y, 'lake_park');
  assert.equal(builtPark.ok, true);
  assert.equal(builtPark.isOverWater, false);
  assert.equal(eng.stats.counts.lake_park, 1);

  // 5) 存档导出与恢复：2×2 建筑的 anchor 与 3 个 occupiedBy 副格均无损还原
  const saved = eng.exportState();
  const restored = new CityEngine({ savedCity: saved });
  assert.equal(restored.stats.counts.lake_palace, 1);
  assert.equal(restored.stats.counts.lake_park, 1);
  assert.equal(restored.tileAt(29, 29).building.id, 'lake_palace');
  assert.equal(restored.tileAt(29, 29).building.isOverWater, true);
  assert.deepEqual(restored.tileAt(30, 30).occupiedBy, { x: 29, y: 29 });

  // 6) 从副格拆除 2×2 建筑后，4 格全部清空，随后可在半湖半岸 (28, 29) 建造 2×2 翠湖公园，并可在剩余湖格 (30, 29) 涉水建造悉尼歌剧院！
  const bd = restored.bulldoze(30, 30);
  assert.equal(bd.ok, true, '从 2×2 副格应可整座拆除并退还半价');
  assert.equal(restored.tileAt(29, 29).building, null);
  assert.equal(restored.tileAt(30, 30).occupiedBy, null);

  const mixedCheck = restored.canBuild(28, 29, 'lake_park');
  assert.equal(mixedCheck.ok, true, '2×2 翠湖公园应支持半岸半湖跨水建造');
  assert.equal(mixedCheck.isOverWater, true);
  assert.equal(mixedCheck.waterCount, 2);
  assert.equal(restored.build(28, 29, 'lake_park').ok, true);

  const waterOpera = restored.build(30, 29, 'opera_house');
  assert.equal(waterOpera.ok, true, '悉尼歌剧院应支持直接筑台建于湖面之上');
  assert.equal(waterOpera.isOverWater, true);
  assert.equal(restored.tileAt(30, 29).building.hasRoad, true, '涉水落成的奇观建筑应通过水岸栈台免陆路告警');
});

test('三大 2×2 自然秘境度假村（海滨/河畔/森林）：全图水文与林坡地貌识别、专属地貌约束、分级文旅加成(+35%/+20~22%)、检视盛会与发现解锁', () => {
  // 1) 三张地图核心区西北缘与内环松林区均具备天然松林 (hill) 地貌
  for (const map of MAPS) {
    const mEng = new CityEngine({ mapId: map.id, rng: makeRng(303) });
    assert.equal(mEng.tileAt(16, 16).terrain, 'hill', `${map.id} 核心区西北林缘 (16,16) 应为天然松林 hill`);
    assert.equal(mEng.tileAt(19, 10).terrain, 'hill', `${map.id} 内环北麓松林区 2,1 应含天然松林 hill`);
    assert.equal(mEng.tileAt(9, 10).terrain, 'hill', `${map.id} 内环西北翠岭区 1,1 应含天然松林 hill`);
  }

  // 2) 晴湾大都会水文分类：中心泻湖 lagoon、东岸大河 river、南湾大海 ocean
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(808) });
  eng.mayorTier = 5;
  eng.cash = 100000;
  eng.build(CORE_OFFSET + 2, CORE_OFFSET + 2, 'fusion_dome');
  eng.build(CORE_OFFSET + 2, CORE_OFFSET + 3, 'water_plant');

  assert.equal(eng.getWaterKind(29, 29), 'lagoon', '晴湾中心内湾 (29,29) 应识别为 lagoon');
  assert.equal(eng.getWaterKind(34, 24), 'river', '晴湾东岸大河应识别为 river');
  assert.equal(eng.getWaterKind(22, 46), 'ocean', '晴湾南端大晴湾应识别为 ocean');

  // 3) 错位地貌放置必须被拦截并给出中文提示（纯内陆草坪 (20,25) 无海/无河/无松林/无公园）
  const badOcean = eng.canBuild(20, 25, 'ocean_resort');
  assert.equal(badOcean.ok, false);
  assert.ok(badOcean.reason.includes('大海') || badOcean.reason.includes('海滨'), `海滨错位提示应清晰：${badOcean.reason}`);

  const badRiver = eng.canBuild(20, 25, 'river_resort');
  assert.equal(badRiver.ok, false);
  assert.ok(badRiver.reason.includes('河'), `河畔错位提示应清晰：${badRiver.reason}`);

  const badForest = eng.canBuild(20, 25, 'forest_resort');
  assert.equal(badForest.ok, false);
  assert.ok(badForest.reason.includes('松林') || badForest.reason.includes('公园'), `森林错位提示应清晰：${badForest.reason}`);

  // 森林度假村不可建于水域
  assert.equal(eng.canBuild(29, 29, 'forest_resort').ok, false, '森林度假村不可建于水域之上');

  // 4) 森林度假村：核心区西北天然松林缘 (16,16) 获 prime +35%，纯草地旁配公园获 secondary +20%
  const forestPrimeCheck = eng.canBuild(16, 16, 'forest_resort');
  assert.equal(forestPrimeCheck.ok, true);
  assert.equal(forestPrimeCheck.biomeTier, 'prime');
  assert.equal(forestPrimeCheck.biomeBonusPct, 35);
  assert.equal(eng.build(16, 16, 'forest_resort').ok, true);
  assert.equal(eng.tileAt(16, 16).building.resortBiomeTier, 'prime');
  assert.equal(eng.tileAt(16, 16).building.resortBiomeMult, 1.35);
  assert.ok(eng.discoveries.includes('disc_eco_resort'), '首次建成自然秘境度假村应解锁 disc_eco_resort 发现');

  eng.build(20, 27, 'park');
  const forestSecCheck = eng.canBuild(20, 25, 'forest_resort');
  assert.equal(forestSecCheck.ok, true, '紧邻公园绿带时森林度假村应可建');
  assert.equal(forestSecCheck.biomeTier, 'secondary');
  assert.equal(forestSecCheck.biomeBonusPct, 20);

  // 5) 海滨度假村与河畔度假村：核心泻湖获 secondary (+22%/+20%)；扩建外海与大河后获 prime (+35%)，且跨海/跨河互不混淆！
  const oceanLagoonChk = eng.canBuild(29, 29, 'ocean_resort');
  assert.equal(oceanLagoonChk.ok, true);
  assert.equal(oceanLagoonChk.biomeTier, 'secondary');
  assert.equal(oceanLagoonChk.biomeBonusPct, 22);

  const riverLagoonChk = eng.canBuild(29, 29, 'river_resort');
  assert.equal(riverLagoonChk.ok, true);
  assert.equal(riverLagoonChk.biomeTier, 'secondary');
  assert.equal(riverLagoonChk.biomeBonusPct, 20);

  // 扩建东岸大河 (4,3) 与南湾外海 (2,4) -> (2,5)
  assert.equal(eng.expandSector(4, 3).ok, true);
  assert.equal(eng.expandSector(2, 4).ok, true);
  assert.equal(eng.expandSector(2, 5).ok, true);

  // 大河岸边：river_resort 享 prime +35%，而 ocean_resort 不可建于纯内陆河道
  const riverPrimeChk = eng.canBuild(33, 28, 'river_resort');
  assert.equal(riverPrimeChk.ok, true);
  assert.equal(riverPrimeChk.biomeTier, 'prime');
  assert.equal(riverPrimeChk.biomeBonusPct, 35);
  assert.equal(eng.canBuild(33, 28, 'ocean_resort').ok, false, '海滨度假村不应允许建于纯内陆河道');
  assert.equal(eng.build(33, 28, 'river_resort').ok, true);

  // 南湾外海沙滩：ocean_resort 享 prime +35%，而 river_resort 不可建于纯外海
  const oceanPrimeChk = eng.canBuild(20, 43, 'ocean_resort');
  assert.equal(oceanPrimeChk.ok, true);
  assert.equal(oceanPrimeChk.biomeTier, 'prime');
  assert.equal(oceanPrimeChk.biomeBonusPct, 35);
  assert.equal(eng.canBuild(20, 43, 'river_resort').ok, false, '河畔度假村不应允许建于纯外海海滩');
  assert.equal(eng.build(20, 43, 'ocean_resort').ok, true);

  // 6) 检视语录、协同预览、举办秘境度假盛会、文旅营收与存档还原全验证
  const preview = eng.previewPlacementSynergies(18, 43, 'ocean_resort');
  assert.ok(preview.tags.some((t) => t.text.includes('+35%')), '蓝图预览应展示 +35% 黄金海岸加成');
  const inspOcean = eng.getBuildingInspectorData(21, 44);
  assert.ok(inspOcean && inspOcean.b.id === 'ocean_resort');
  assert.ok(inspOcean.quote.includes('+35%'), '海滨度假村副格检视应显示黄金海岸 +35% 语录');
  assert.equal(eng.hostFestival(34, 29).ok, true, '河畔度假村应支持举办秘境度假盛会');
  assert.ok(eng.stats.revenueBreakdown.tourism >= Math.round((148 + 122 + 105) * 1.35 * 0.9), '三座巅峰秘境度假村应大幅拉升文旅营收');

  const restored = new CityEngine({ savedCity: eng.exportState() });
  assert.equal(restored.stats.counts.ocean_resort, 1);
  assert.equal(restored.stats.counts.river_resort, 1);
  assert.equal(restored.stats.counts.forest_resort, 1);
  assert.equal(restored.tileAt(20, 43).building.resortBiomeTier, 'prime');
  assert.equal(restored.tileAt(33, 28).building.resortBiomeTier, 'prime');
  assert.equal(restored.tileAt(16, 16).building.resortBiomeTier, 'prime');
});

test('全资源 46/46 示范城蓝图生成器、7大功能分区、三图适配、资源分析器与可游玩示范城预设存档回环', () => {
  assert.equal(BLUEPRINT_DISTRICTS.length, 7);

  for (const map of MAPS) {
    const zm = getBlueprintZoneMap(map.id);
    assert.equal(zm.size, 48);
    assert.equal(zm.zoneIds.length, 48 * 48);
    for (const d of BLUEPRINT_DISTRICTS) {
      assert.ok(zm.defaultAnchors[d.id], `${map.id} 蓝图分区 ${d.id} 应具备有效默认锚点`);
    }

    const sc = createShowcaseCity(map.id);
    const st = sc.stats;
    const bp = analyzeCityBlueprint(sc);

    assert.equal(bp.builtTypes, FACILITIES.length, `${map.id} 示范城应 100% 建成全部 ${FACILITIES.length} 类设施`);
    assert.equal(bp.completedDistricts, BLUEPRINT_DISTRICTS.length, `${map.id} 示范城应全部达成 7 大资源蓝图分区`);
    assert.equal(st.unlockedSectors, 16, `${map.id} 示范城应解锁 16/36 战略行政区`);
    assert.ok(st.powerSupply > st.powerDemand, `${map.id} 示范城电力应有盈余 (${st.powerSupply}/${st.powerDemand})`);
    assert.ok(st.waterSupply > st.waterDemand, `${map.id} 示范城供水应有盈余 (${st.waterSupply}/${st.waterDemand})`);
    assert.ok(st.cleanEnergyRatio >= 0.6 && st.cleanGridActive, `${map.id} 示范城应激活碳中和清洁电网`);
    assert.equal(st.unpoweredCount, 0, `${map.id} 示范城应无缺电建筑`);
    assert.equal(st.unwateredCount, 0, `${map.id} 示范城应无缺水建筑`);
    assert.equal(st.noRoadCount, 0, `${map.id} 示范城应无断路建筑`);
    assert.equal(st.cityGrade, 'S', `${map.id} 示范城综合评级应为 S 级`);
    assert.ok(st.happiness >= 92, `${map.id} 示范城幸福度应 >= 92%，实测 ${st.happiness}%`);
    assert.ok(st.netIncome > 0, `${map.id} 示范城日净收入应为正`);
    assert.ok(sc.trains.length >= 1 && sc.metros.length >= 1, `${map.id} 示范城应同时运行城际列车与高架轻轨`);
    assert.ok((st.counts.lake_park || 0) >= 1 && (st.counts.lake_palace || 0) >= 1, `${map.id} 示范城应陈列双 2×2 湖心大建筑`);
    for (const wid of WORLD_WONDER_IDS) {
      assert.ok((st.counts[wid] || 0) >= 1, `${map.id} 示范城应包含世界奇观 ${wid}`);
    }
    for (const rid of ['ocean_resort', 'river_resort', 'forest_resort']) {
      assert.ok((st.counts[rid] || 0) >= 1, `${map.id} 示范城应包含自然度假村 ${rid}`);
    }
    for (const d of BLUEPRINT_DISTRICTS) {
      assert.ok(sc.blueprintAnchors && sc.blueprintAnchors[d.id], `${map.id} 示范城应记录 ${d.id} 导览锚点`);
    }

    // 可游玩示范城预设（createPlayableBlueprintCity）与导出/还原存档回环测试
    const playable = createPlayableBlueprintCity(map.id);
    assert.equal(playable.tutorialDone, true);
    assert.equal(playable.unlockedKnowledge.length, FACILITIES.length, `${map.id} 示范城预设应解锁全部 46 张知识卡`);
    assert.ok(playable.discoveries.length >= 10, `${map.id} 示范城预设应触发 >= 10 项城规现象发现，实测 ${playable.discoveries.length}`);
    assert.ok(playable.cash >= 20000, `${map.id} 示范城预设应带有充裕起步金库`);

    const restoredPlayable = new CityEngine({ savedCity: playable.exportState() });
    const restoredBp = analyzeCityBlueprint(restoredPlayable);
    assert.equal(restoredBp.builtTypes, FACILITIES.length, `${map.id} 示范城预设存档还原后应完整保留 46/46 类设施`);
    assert.equal(restoredPlayable.stats.unlockedSectors, 16, `${map.id} 示范城预设存档还原后应保留 16 个已解锁区`);
  }
});
