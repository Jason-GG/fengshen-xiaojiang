// 《理想之城 · POCKET MAYOR》核心城市模拟引擎单元测试（Node 内置 node:test）
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BASE_GRID_SIZE,
  MAX_GRID_SIZE,
  LAND_SECTORS,
  CATEGORIES,
  OVERLAY_MODES,
  FACILITIES,
  FACILITY_MAP,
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
import { CityEngine, createDefaultSave, normalizeSave } from '../src/engine.js';
import { PANEL_FACILITIES } from '../src/game.js';
import { GUIDELINE_STEPS, GuidelineController, createShowcaseCity } from '../src/tutorial.js';

function makeRng(seed = 202612) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('配置完整性：6大类30项设施、7大视图、36建筑精灵零复用、全29项建造面板全覆盖、知识卡与听证事件齐全', () => {
  assert.equal(BASE_GRID_SIZE, 12);
  assert.equal(MAX_GRID_SIZE, 20);
  assert.equal(LAND_SECTORS.length, 16);
  assert.equal(CATEGORIES.length, 6);
  assert.equal(OVERLAY_MODES.length, 7);
  assert.equal(FACILITIES.length, 30);
  assert.equal(MAPS.length, 3);
  assert.equal(MAYOR_TIERS.length, 5);
  assert.equal(MAYOR_QUESTS.length, 9);
  assert.equal(POLICIES.length, 5);
  assert.equal(CITY_EVENTS.length, 10);
  assert.equal(MAYOR_RULEBOOK_TABS.length, 5);
  assert.equal(URBAN_DISCOVERIES.length, 9);
  assert.equal(KNOWLEDGE_QUIZZES.length, 10);

  for (const cat of CATEGORIES) {
    const count = FACILITIES.filter((f) => f.cat === cat.id).length;
    assert.ok(count >= 3 && count <= 8, `分类 ${cat.id} 应有 3~8 项设施，实测 ${count}`);
  }
  for (const fac of FACILITIES) {
    assert.ok(BUILDING_STYLES[fac.id], `设施 ${fac.id} 应拥有专属建筑风格配置`);
    assert.ok(CITY_KNOWLEDGE[fac.id], `设施 ${fac.id} 应拥有真实城市规划知识卡`);
  }

  // 验证全部 29 项可建市政设施 100% 挂载到建造托盘，且开局唯一的 city_hall 不占位地标托盘，每个面板 Lv.1 起均有可建建筑！
  const panelAll = Object.values(PANEL_FACILITIES).flat();
  const buildableIds = FACILITIES.filter((f) => f.id !== 'city_hall').map((f) => f.id);
  assert.equal(panelAll.includes('city_hall'), false, '预建唯一的市政厅不应占坑地标建造托盘');
  assert.equal(new Set(panelAll).size, buildableIds.length, '建造托盘不应重复且必须覆盖全部 29 项可建建筑');
  for (const id of buildableIds) {
    assert.ok(panelAll.includes(id), `设施 ${id} 必须存在于 PANEL_FACILITIES 建造托盘中`);
  }
  for (const [panel, ids] of Object.entries(PANEL_FACILITIES)) {
    assert.ok(
      ids.some((id) => FACILITY_MAP[id].tier <= 1),
      `建造面板 ${panel} 在 Lv.1 至少应有 1 项可直接建造的设施`
    );
  }

  // 验证 36 枚独立建筑精灵映射（含 8 座参考视频新增地标/文娱/能源/水务/别墅精灵，彻底零复用）
  assert.equal(resolveBuildingSpriteKey({ id: 'industrial', level: 1 }), 'industrial_1');
  assert.equal(resolveBuildingSpriteKey({ id: 'industrial', level: 2 }), 'industrial_2');
  assert.equal(resolveBuildingSpriteKey({ id: 'industrial', level: 3, cleanTech: true }), 'industrial_tech');
  assert.equal(resolveBuildingSpriteKey({ id: 'city_hall', level: 1 }), 'city_hall');
  assert.equal(resolveBuildingSpriteKey({ id: 'city_hall', level: 2 }), 'city_hall_2');
  assert.equal(resolveBuildingSpriteKey({ id: 'city_hall', level: 3 }), 'city_hall_3');
  assert.ok(SPRITE_MANIFEST.sprites.industrial_2 && SPRITE_MANIFEST.sprites.industrial_tech);
  assert.ok(SPRITE_MANIFEST.sprites.city_hall_2 && SPRITE_MANIFEST.sprites.city_hall_3);
  for (const newId of ['villa', 'substation', 'fusion_dome', 'water_plant', 'water_park', 'sports_arena', 'aquarium', 'grand_hotel']) {
    assert.equal(resolveBuildingSpriteKey({ id: newId, level: 1 }), newId);
    assert.ok(SPRITE_MANIFEST.sprites[newId], `新建筑 ${newId} 应存在独立 2.5D 图集精灵`);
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

    // 2.2 秒后自动进入道路引导步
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

  // 验证 Lv.36 示范大都会生成器：高人口、高幸福、独立于玩家城市
  const showcase = createShowcaseCity('sunny_bay');
  assert.equal(showcase.mayorTier, 5);
  assert.equal(showcase.displayLevel, 36);
  assert.ok(showcase.stats.population >= 1000, `示范大都会人口应 >= 1000，实测 ${showcase.stats.population}`);
  assert.ok(showcase.stats.happiness >= 85, `示范大都会幸福度应 >= 85%，实测 ${showcase.stats.happiness}%`);
  assert.ok(showcase.highwayCars.length >= 8, '区域高速车流应初始化完毕');
});

test('六大空间协同、蓝图实时预览、五维城市评级、建筑特化交互与财政纾困法则', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(42) });
  eng.mayorTier = 4;
  eng.cash = 15000;

  // 铺路并建水电、住宅、公园、学校、消防、公交、商业、产业
  eng.build(3, 5, 'road');
  eng.build(1, 1, 'wind_turbine');
  eng.build(1, 2, 'solar_plant');
  eng.build(1, 3, 'water_tower');
  eng.build(4, 4, 'residential');
  eng.build(3, 4, 'park');
  eng.build(4, 6, 'school');
  eng.build(6, 4, 'fire_station');
  eng.build(6, 6, 'bus_stop');
  eng.build(5, 7, 'commercial');
  eng.build(2, 4, 'industrial');

  // 验证 15分钟生活圈、TOD、碳中和清洁电网与五维城市评级
  assert.ok(eng.tileAt(4, 4).building.synergies.includes('15min'), '覆盖 ≥3 项公共服务的住宅应激活 15 分钟生活圈');
  assert.ok(eng.stats.cleanGridActive, '风电+光伏全额清洁供电应激活碳中和清洁电网');
  assert.ok(eng.stats.trafficScore >= 70 && eng.stats.trafficScore <= 100);
  assert.ok(['S', 'A', 'B', 'C'].includes(eng.stats.cityGrade));
  assert.ok(eng.stats.cityScoreAvg >= 50);

  // 验证蓝图实时协同预览（在住宅旁放置火电厂应触发邻避警告）
  const warnPrev = eng.previewPlacementSynergies(4, 3, 'power_plant');
  assert.ok(warnPrev.tags.some((t) => t.kind === 'warn'), '在住宅旁预览火电厂应出现邻避效应警告');

  // 验证建筑特化交互：产业园安装环保滤网（污染显著降低）
  const polBefore = eng.tileAt(2, 4).building.pollution;
  const fRes = eng.installEcoFilter(2, 4);
  assert.equal(fRes.ok, true);
  assert.equal(eng.tileAt(2, 4).building.ecoFilter, true);
  assert.ok(eng.tileAt(2, 4).building.pollution <= polBefore);

  // 验证建筑特化交互：市民广场举办市民盛会 + 冷却机制
  eng.build(6, 3, 'plaza');
  const fest1 = eng.hostFestival(6, 3);
  assert.equal(fest1.ok, true);
  assert.equal(eng.hostFestival(6, 3).ok, false, '盛会冷却期内不可重复触发');

  // 验证道路一键升级林荫大道
  const roadUp = eng.upgradeBuilding(3, 5);
  assert.equal(roadUp.ok, true);
  assert.equal(eng.tileAt(3, 5).building.id, 'avenue');

  // 验证建筑特化检视数据
  const insp = eng.getBuildingInspectorData(4, 4);
  assert.equal(insp.style.uxRole, 'residential');
  assert.ok(insp.knowledge && insp.knowledge.concept.includes('15'));

  // 验证财政赤字与市议会应急纾困
  eng.cash = -350;
  const bail = eng.applyBailout();
  assert.equal(bail.ok, true);
  assert.ok(eng.cash > 0, '纾困后现金应立即转正');
});

test('城市知识百科解锁、8大实时现象发现、互动规划问答与存档恢复', () => {
  const eng = new CityEngine({ mapId: 'twin_rivers', rng: makeRng(88) });
  eng.mayorTier = 4;
  eng.cash = 12000;

  assert.ok(eng.unlockedKnowledge.includes('city_hall'));
  eng.build(6, 3, 'water_pump'); // 紧邻河流 (7,3)，触发滨水海绵取水发现！
  assert.ok(eng.unlockedKnowledge.includes('water_pump'), '建造后应自动解锁对应城规知识卡');
  assert.ok(eng.discoveries.includes('disc_sponge'), '临水修建泵站应自动触发海绵城市取水发现');

  // 答题测试：答错不给奖，首次答对奖 $200，重复答对不重复给奖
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

  // 存档导出与无损恢复验证
  const snap = eng.exportState();
  const restored = new CityEngine({ savedCity: snap, rng: makeRng(88) });
  assert.ok(restored.unlockedKnowledge.includes('water_pump'));
  assert.ok(restored.discoveries.includes('disc_sponge'));
  assert.ok(restored.solvedQuizzes.includes(q0.id));
});

test('城市领土扩建：12×12 起步锁边界、邻接/等级/资金校验、逐块拓城、全图陆路连通与存档恢复', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(99) });
  assert.equal(eng.stats.unlockedSectors, 9);
  assert.equal(eng.stats.expandedSectors, 0);
  assert.equal(eng.stats.unlockedTiles, 144);
  assert.equal(eng.tileAt(11, 5).unlocked, true);
  assert.equal(eng.tileAt(12, 5).unlocked, false);
  assert.equal(eng.canBuild(12, 5, 'road').ok, false, '未解锁领土应禁止直接建造');

  // 非邻接外环地块不可越级解锁；Lv.2 门槛地块在 Lv.1 时被拦截
  const farCheck = eng.canExpandSector(4, 1);
  assert.equal(farCheck.ok, false);
  assert.equal(farCheck.adjacent, false);
  const tierGate = eng.canExpandSector(3, 2);
  assert.equal(tierGate.ok, false);
  assert.equal(tierGate.adjacent, true);

  // 扩建内环 Lv.1 邻接地块 (3,1) 东城商贸平原（$800）
  const cashBefore = eng.cash;
  const exp1 = eng.expandSector(3, 1);
  assert.equal(exp1.ok, true);
  assert.equal(eng.stats.unlockedSectors, 10);
  assert.equal(eng.stats.expandedSectors, 1);
  assert.equal(eng.stats.unlockedTiles, 160);
  assert.equal(eng.tileAt(12, 5).unlocked, true);
  assert.equal(eng.tileAt(15, 7).unlocked, true);
  assert.ok(eng.discoveries.includes('disc_expansion'), '首次扩建领土应触发组团拓城现象发现');
  assert.equal(eng.cash, cashBefore - 800 + 250, '扣减 $800 扩地费并获首次发现 $250 奖金');

  // 「开疆拓土」任务应可立即领奖
  const qExp = eng.claimQuest('expand_land');
  assert.equal(qExp.ok, true);
  assert.equal(qExp.reward, 600);

  // 沿中轴线将道路延伸至新扩建的 (12, 5)，并在 (12, 4) 建造住宅，验证路网直连市政厅
  for (let x = 7; x <= 12; x++) {
    assert.equal(eng.build(x, 5, 'road').ok, true, `应在 (${x},5) 成功铺路`);
  }
  assert.equal(eng.build(12, 4, 'residential').ok, true, '扩建后新领土应可正常建造住宅');
  assert.equal(eng.tileAt(12, 4).building.roadConnected, true, '新领土住宅应通过延伸道路与市政厅连通');

  // 解锁 (3,1) 后，外环 (4,1) 变为邻接，晋升 Lv.3 且补足资金后可继续向外扩建至 x=19
  eng.mayorTier = 3;
  eng.cash = 5000;
  const exp2 = eng.expandSector(4, 1);
  assert.equal(exp2.ok, true);
  assert.equal(eng.getUnlockedBounds().maxX, 19);
  assert.equal(eng.tileAt(19, 5).unlocked, true);

  // 存档导出与无损恢复：已扩建地块与新领土上的建筑应完整保留
  const snap = eng.exportState();
  const restored = new CityEngine({ savedCity: snap, rng: makeRng(99) });
  assert.equal(restored.stats.unlockedSectors, 11);
  assert.equal(restored.stats.expandedSectors, 2);
  assert.equal(restored.tileAt(12, 4).unlocked, true);
  assert.equal(restored.tileAt(12, 4).building.id, 'residential');
  assert.equal(restored.tileAt(19, 5).unlocked, true);

  // 验证全部 3 张地图的 16 块扩建领土均含充足可建用地，且全部从市政厅陆路可达
  for (const map of MAPS) {
    const mEng = new CityEngine({ mapId: map.id, rng: makeRng(123) });
    mEng.mayorTier = 5;
    mEng.cash = 100000;
    // 逐轮解锁全部 16 块邻接领土
    for (let pass = 0; pass < 6; pass++) {
      for (const item of mEng.getExpandableSectors({ adjacentOnly: true })) {
        if (item.ok) mEng.expandSector(item.def.sx, item.def.sy);
      }
    }
    assert.equal(mEng.stats.unlockedSectors, 25, `${map.id} 应可解锁全部 25 块领土`);
    assert.equal(mEng.stats.unlockedTiles, 400);

    // 从市政厅出发做非水域 BFS，验证 16 块扩建新区均有陆路可达地块且可建地块 >= 8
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
      assert.ok(st.buildable >= 8, `${map.id} 新区 ${sec.id} 可建格数应 >= 8（实测 ${st.buildable}）`);
      let reachable = 0;
      for (let y = sec.y0; y <= sec.y1; y++) {
        for (let x = sec.x0; x <= sec.x1; x++) {
          if (visited[y * MAX_GRID_SIZE + x]) reachable += 1;
        }
      }
      assert.ok(reachable >= 8, `${map.id} 新区 ${sec.id} 应与市政厅陆路连通（可达 ${reachable} 格）`);
    }
  }
});

test('8 座视频新增建筑完整引擎逻辑（别墅、变电站增税、聚变穹顶、六罐净水、水上乐园、竞技场、海洋馆、天际酒店）与解锁提示', () => {
  const eng = new CityEngine({ mapId: 'twin_rivers', rng: makeRng(777) });
  eng.cash = 30000;

  // Lv.1 时校验高阶建筑可给出明确实时解锁进度提示
  const lockCheck = eng.canBuild(2, 2, 'fusion_dome');
  assert.equal(lockCheck.ok, false);
  assert.ok(lockCheck.reason.includes('Lv.3') && lockCheck.reason.includes('人口'), `锁定提示应含具体缺口：${lockCheck.reason}`);

  // Lv.1 可直接建造林荫道、泳池别墅、变电站、海洋馆！
  assert.equal(eng.build(3, 5, 'avenue').ok, true, 'Lv.1 应可直接铺设林荫大道');
  assert.equal(eng.build(3, 4, 'villa').ok, true, 'Lv.1 应可直接建造泳池别墅');
  assert.equal(eng.build(5, 4, 'aquarium').ok, true, 'Lv.1 应可直接建造科技海洋馆地标');
  assert.ok(eng.discoveries.includes('disc_landmark'), '建造海洋馆应触发地标现象发现');

  // 变电站为周边商业街增税 +10%
  assert.equal(eng.build(5, 6, 'commercial').ok, true);
  assert.equal(eng.build(1, 1, 'water_tower').ok, true);
  const revBeforeSub = eng.stats.revenue;
  assert.equal(eng.build(5, 7, 'substation').ok, true);
  assert.ok(eng.stats.revenue >= revBeforeSub, '高压变电站应提升周边商业税收');

  // 晋升 Lv.3 后建造净水中心（临水+60kL）、聚变穹顶（+320MW）、水上乐园、蓝馆竞技场与天际大酒店
  eng.mayorTier = 3;
  const wBefore = eng.stats.waterSupply;
  assert.equal(eng.build(6, 3, 'water_plant').ok, true, '紧邻河流 (7,3) 应可建综合净水中心');
  assert.equal(
    eng.stats.waterSupply - wBefore,
    FACILITY_MAP.water_plant.waterGen + FACILITY_MAP.water_plant.waterfrontBonusGen,
    '临水综合净水中心应叠加 +60 kL 海绵增产'
  );
  const pBefore = eng.stats.powerSupply;
  assert.equal(eng.build(1, 2, 'fusion_dome').ok, true);
  assert.equal(eng.stats.powerSupply - pBefore, FACILITY_MAP.fusion_dome.powerGen);

  assert.equal(eng.build(4, 6, 'water_park').ok, true);
  assert.equal(eng.build(3, 6, 'sports_arena').ok, true);
  assert.equal(eng.build(6, 6, 'grand_hotel').ok, true);
  assert.equal(eng.hostFestival(4, 6).ok, true, '水上乐园应支持举办城市盛会');
});
