// 《理想之城 · 都市争霸战》现代城市攻防、电网瘫痪/消防护甲/医院治疗/AI守城演习、确定性回放与 Node/SQLite 全网联机集成测试
import test from 'node:test';
import assert from 'node:assert/strict';

import { CityEngine } from '../src/engine.js';
import { CORE_OFFSET, FACILITY_MAP } from '../src/config.js';
import {
  TACTICAL_UNIT_MAP,
  SiegeBattle,
  verifySiegeReplay,
  getAiRivalCities,
  computeVaultProtection,
  summarizeCityDefense,
  buildAiRaidArmy,
  normalizeArmy,
  SAFE_CASH_FLOOR,
} from '../src/warfare.js';
import { startWarServer } from '../server/war-server.mjs';

function makeRng(seed = 20261229) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('现代都市建城即建防：零罗马建筑、市政基建直连城防与编队解锁、旧版存档兵种无损迁移与存档回环', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(101) });
  eng.mayorTier = 3;
  eng.cash = 20000;
  eng.warSupplies = 500;
  const [hx, hy] = eng.stats.cityHallPos;

  // 1) Lv.1 开局即可招募重装先锋与战术无人机（无需建造违和兵营）；产业园解锁疾风战车，大学/聚变穹顶解锁电磁重炮
  assert.equal(eng.getUnlockedUnits().vanguard, true);
  assert.equal(eng.getUnlockedUnits().drone, true);
  assert.equal(eng.getUnlockedUnits().striker, false, '未建产业园/公交站/高速前疾风战车应锁定');
  assert.equal(eng.getUnlockedUnits().railgun, false, '未建理工学院/聚变穹顶/科创园前电磁重炮应锁定');

  assert.equal(eng.build(hx - 1, hy, 'police_station').ok, true);
  assert.equal(eng.build(hx + 1, hy, 'police_station').ok, true);
  assert.equal(eng.build(hx - 2, hy + 1, 'road').ok, true);
  assert.equal(eng.build(hx - 2, hy, 'fire_station').ok, true);
  assert.equal(eng.build(hx + 2, hy + 1, 'road').ok, true);
  assert.equal(eng.build(hx + 2, hy, 'hospital').ok, true);
  assert.equal(eng.build(hx - 1, hy + 2, 'industrial').ok, true);
  assert.equal(eng.build(hx + 1, hy + 2, 'university').ok, true);
  assert.equal(eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'fusion_dome').ok, true);
  assert.equal(eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_plant').ok, true);

  assert.equal(eng.getUnlockedUnits().striker, true, '建成产业园后应解锁疾风战车');
  assert.equal(eng.getUnlockedUnits().railgun, true, '建成理工学院/聚变穹顶后应解锁电磁重炮');
  assert.equal(eng.stats.war.hasOrbitalRelay, true, '建成理工学院后应解锁轨道精准打击');
  assert.equal(eng.stats.war.defense.policeTurrets, 2);
  assert.equal(eng.stats.war.defense.fusionAegis, 1);
  assert.equal(eng.stats.war.defense.fireRepairHubs, 1);
  assert.equal(eng.stats.war.defense.hospitalHealHubs, 1);

  // 2) 市政厅等级 + 警局安保决定护财比例（无需古代金库建筑！）
  assert.equal(eng.stats.war.vaultProtectPct, 0.47, 'Lv.1市政厅(35%) + 2座警局(12%) 应保护 47%');
  assert.equal(eng.upgradeBuilding(hx, hy).ok, true);
  assert.equal(eng.upgradeBuilding(hx, hy).ok, true);
  assert.equal(eng.build(hx - 2, hy + 2, 'police_station').ok, true);
  assert.equal(eng.stats.war.vaultProtectPct, 0.75, 'Lv.3市政厅(60%) + 3座警局(+15%上限) 应达最高 75% 护财');

  // 3) 招募现代四兵种与调防 + 存档无损回环 + 旧版罗马兵种键名迁移
  assert.equal(eng.recruitUnit('vanguard', 2).ok, true);
  assert.equal(eng.recruitUnit('drone', 2).ok, true);
  assert.equal(eng.recruitUnit('striker', 1, { toGarrison: true }).ok, true);
  assert.equal(eng.recruitUnit('railgun', 1).ok, true);
  assert.equal(eng.transferUnit('vanguard', 'toGarrison', 1).ok, true);
  assert.equal(eng.army.vanguard, 1);
  assert.equal(eng.garrison.vanguard, 1);

  const migrated = normalizeArmy({ legionary: 3, archer: 2, cavalry: 1, siege_ram: 1 });
  assert.deepEqual(migrated, { vanguard: 3, drone: 2, breacher: 0, striker: 1, railgun: 1 });

  const exported = eng.exportState();
  const restored = new CityEngine({ mapId: 'sunny_bay', savedCity: exported, rng: makeRng(102) });
  assert.equal(restored.warProfile.cityId, eng.warProfile.cityId);
  assert.equal(restored.army.railgun, 1);
  assert.equal(restored.garrison.striker, 1);
  assert.equal(restored.stats.war.vaultProtectPct, 0.75);
});

test('6 座现代 AI 电脑都市 100% 零罗马建筑、电网瘫痪/消防减伤/山地警局加成/无人机越河空袭与 100% 确定性回放', () => {
  const aiCities = getAiRivalCities();
  assert.equal(aiCities.length, 6, '应提供 6 座梯度现代 AI 电脑对手都市');
  for (const c of aiCities) {
    assert.ok(c.cityId.startsWith('AI-'));
    assert.ok(c.intelTip && c.archetype);
    for (const b of c.buildings) {
      assert.ok(FACILITY_MAP[b.id], `AI 都市 ${c.cityName} 中的 ${b.id} 必须是合法现代市政设施`);
    }
    const ds = summarizeCityDefense(c.buildings);
    assert.ok(ds.turretTotal >= 2 && ds.powerNodes >= 1, `AI 都市 ${c.cityName} 应具备真实警局/聚变防线与电网`);
  }

  const ai0 = aiCities[0]; // 星港工业镇
  const customSnap = {
    ...ai0,
    mapId: 'sunny_bay',
    buildings: [
      ...ai0.buildings,
      { x: 17, y: 16, id: 'police_station', level: 1 }, // (17,16) 为 hill 松林山坡
      { x: 20, y: 20, id: 'police_station', level: 1 }, // (20,20) 为平地 grass
    ],
  };

  const b = new SiegeBattle({
    mode: 'attack',
    defenderSnapshot: customSnap,
    attackerArmy: { vanguard: 6, drone: 5, striker: 3, railgun: 2 },
    attackerHappiness: 82,
    hasOrbitalRelay: true,
    hasCooldownRelay: true,
    seed: 987654321,
  });

  // 江河阻断地面单位，但战术无人机可自由飞越水域！
  assert.equal(b.isWalkableTerrain(29, 29, false), false, '无桥水域应阻断地面编队通行');
  assert.equal(b.isWalkableTerrain(29, 29, true), true, '战术无人机应可飞越水域空袭');

  // 山地警察局享 +20% 射程与伤害加成
  const hillTw = b.targets.find((t) => t.x === 17 && t.y === 16 && t.isTower);
  const flatTw = b.targets.find((t) => t.x === 20 && t.y === 20 && t.isTower);
  assert.ok(hillTw && flatTw);
  assert.equal(hillTw.onHill, true);
  assert.ok(hillTw.attackRange > flatTw.attackRange, '山地警局脉冲防线应享 +20% 射程加成');
  assert.ok(hillTw.attackDamage > flatTw.attackDamage, '山地警局脉冲防线应享 +20% 伤害加成');

  // 消防局 4.2 格护甲减伤 -25% 校验
  const protectedHall = b.cityHallTarget;
  const hp0 = protectedHall.hp;
  b._damageBuilding(protectedHall, 100);
  assert.equal(hp0 - protectedHall.hp, 75, '消防局覆盖范围内的市政厅应享 -25% 护甲减伤');

  // 摧毁敌方全部发电节点触发「电网瘫痪 Power Brownout」
  assert.equal(b.powerBrownout, false);
  for (const pt of b.powerTargets) b._damageBuilding(pt, 9999, { bypassArmor: true });
  assert.equal(b.powerBrownout, true, '摧毁敌方发电站应立即触发电网瘫痪');

  // 校验四兵种克制系数
  assert.equal(TACTICAL_UNIT_MAP.vanguard.counter.striker, 1.35);
  assert.equal(TACTICAL_UNIT_MAP.striker.counter.drone, 1.4);
  assert.equal(TACTICAL_UNIT_MAP.drone.counter.vanguard, 1.35);
  assert.equal(TACTICAL_UNIT_MAP.railgun.towerMult, 2.8);

  // 全新战场实跑 90 秒攻城并验证 100% 比特级确定性回放！
  const live = new SiegeBattle({
    mode: 'attack',
    defenderSnapshot: customSnap,
    attackerArmy: { vanguard: 6, drone: 5, striker: 3, railgun: 2 },
    attackerHappiness: 82,
    hasOrbitalRelay: true,
    hasCooldownRelay: true,
    seed: 987654321,
  });
  const dp = live.deployTiles[0];
  assert.ok(dp, '应存在有效的边界或海滩部署点');
  for (let i = 0; i < 6; i++) assert.equal(live.deploy('vanguard', dp.x, dp.y).ok, true);
  for (let i = 0; i < 5; i++) assert.equal(live.deploy('drone', dp.x, dp.y).ok, true);
  for (let i = 0; i < 3; i++) assert.equal(live.deploy('striker', dp.x, dp.y).ok, true);
  for (let i = 0; i < 2; i++) assert.equal(live.deploy('railgun', dp.x, dp.y).ok, true);
  assert.equal(live.useTactic('holo_shield').ok, true);
  assert.equal(live.useTactic('overdrive').ok, true);
  assert.equal(live.useTactic('orbital_strike').ok, true);

  for (let i = 0; i < 950 && live.phase !== 'finished'; i++) live._simTick();
  if (live.phase !== 'finished') live.finishNow('测试结算');
  const liveResult = live.getResult();
  assert.ok(liveResult.destructionPct > 0, '现代进攻特遣队应造成实质破坏');

  const replayResult = verifySiegeReplay({
    defenderSnapshot: customSnap,
    attackerArmy: { vanguard: 6, drone: 5, striker: 3, railgun: 2 },
    attackerHappiness: 82,
    attackerName: live.attackerName,
    attackerCityId: live.attackerCityId,
    hasOrbitalRelay: true,
    hasCooldownRelay: true,
    seed: 987654321,
    commandLog: liveResult.commandLog,
  });
  assert.equal(replayResult.stars, liveResult.stars);
  assert.equal(replayResult.destructionPct, liveResult.destructionPct);
  assert.equal(replayResult.lootCash, liveResult.lootCash);
  assert.equal(replayResult.lootSupplies, liveResult.lootSupplies);
  assert.equal(replayResult.powerBrownout, liveResult.powerBrownout);
  assert.equal(replayResult.ticks, liveResult.ticks);
});

test('迎战电脑突袭守城演习（AI Defense Drill）：智能 AI 多波攻势、手动增援与三大防务战术、零战损与 AI 首胜嘉奖', () => {
  const playerEng = new CityEngine({ mapId: 'sunny_bay', cityName: '滨海梦想城', rng: makeRng(404) });
  playerEng.mayorTier = 3;
  playerEng.cash = 15000;
  const [hx, hy] = playerEng.stats.cityHallPos;
  playerEng.build(hx - 1, hy, 'police_station');
  playerEng.build(hx + 1, hy, 'police_station');
  playerEng.build(hx - 2, hy + 1, 'road');
  playerEng.build(hx - 2, hy, 'fire_station');
  playerEng.build(hx + 2, hy + 1, 'road');
  playerEng.build(hx + 2, hy, 'hospital');
  playerEng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'fusion_dome');
  playerEng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_plant');

  const snap = playerEng.getWarSnapshot();
  const raidArmy = buildAiRaidArmy(snap.power, 'standard');
  const defBattle = new SiegeBattle({
    mode: 'defense',
    aiDifficulty: 'standard',
    defenderSnapshot: snap,
    attackerArmy: raidArmy,
    attackerName: '🤖 标准 AI 突袭指挥官',
    attackerCityId: 'AI-RAID',
    seed: 555666,
  });

  // 推进至战斗阶段，验证 AI 指挥官自动派遣进攻编队
  for (let i = 0; i < 90; i++) defBattle._simTick();
  assert.equal(defBattle.phase, 'fighting');
  assert.ok(defBattle.units.some((u) => u.side === 'attacker'), 'AI 电脑指挥官应按多波计划自动出兵攻打我方城市');

  // 玩家可手动点击己方街道增援应急守军 + 施放三大防务战术
  assert.equal(defBattle.deployDefender('vanguard', hx, hy + 1).ok, true);
  assert.equal(defBattle.useDefenseTactic('grid_overcharge').ok, true);
  assert.equal(defBattle.useDefenseTactic('nano_repair').ok, true);
  assert.equal(defBattle.useDefenseTactic('emp_pulse').ok, true);

  for (let i = 0; i < 950 && defBattle.phase !== 'finished'; i++) defBattle._simTick();
  if (defBattle.phase !== 'finished') defBattle.finishNow('演习结算');
  const defRes = defBattle.getResult();
  assert.equal(defRes.mode, 'defense');
  assert.ok(defRes.lootCash > 0 && defRes.lootSupplies > 0, '守城演习应颁发演习财政与物资嘉奖');

  const cashBefore = playerEng.cash;
  playerEng.applyAttackResult(defRes);
  assert.equal(playerEng.cash, cashBefore + defRes.lootCash, '守城演习嘉奖应即时入账');

  // 首次攻克 AI-PORT01 应颁发首胜嘉奖且不重复领取
  const firstWin = playerEng.applyAttackResult({
    mode: 'attack',
    attackerCityId: playerEng.warProfile.cityId,
    attackerName: playerEng.cityName,
    defenderCityId: 'AI-PORT01',
    defenderName: '星港工业镇',
    stars: 2,
    destructionPct: 75,
    lootCash: 100,
    lootSupplies: 10,
    attackerEloDelta: 20,
    gloryMedals: 0,
    friendly: false,
    seed: 777,
    casualties: {},
  });
  assert.ok(firstWin.firstClearBonusCash >= 400, '首次攻克 AI 都市应获得战役首胜嘉奖');
  const repeatWin = playerEng.applyAttackResult({
    mode: 'attack',
    attackerCityId: playerEng.warProfile.cityId,
    attackerName: playerEng.cityName,
    defenderCityId: 'AI-PORT01',
    defenderName: '星港工业镇',
    stars: 3,
    destructionPct: 100,
    lootCash: 100,
    lootSupplies: 10,
    attackerEloDelta: 30,
    gloryMedals: 1,
    friendly: false,
    seed: 778,
    casualties: {},
  });
  assert.equal(repeatWin.firstClearBonusCash, 0, '同一 AI 都市首胜嘉奖不可重复领取');
});

test('零永久毁城、现代护财与 3 日战损自动免费修复法则', () => {
  const defEng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(202) });
  defEng.cash = 4000;
  defEng.warSupplies = 200;
  const [hx, hy] = defEng.stats.cityHallPos;
  defEng.build(hx - 1, hy, 'police_station');
  const bldgCountBefore = defEng.grid.filter((t) => !!t.building).length;

  defEng.applyDefenseResult({
    stars: 2,
    destructionPct: 75,
    lootCash: 300,
    lootSupplies: 20,
    defenderEloDelta: -12,
    shieldHours: 16,
    friendly: false,
    damagedTiles: [{ x: hx, y: hy, id: 'city_hall' }],
  });

  assert.equal(defEng.grid.filter((t) => !!t.building).length, bldgCountBefore, '战败绝不可永久删除任何玩家建筑');
  assert.ok(defEng.warProfile.shieldUntil > Date.now() + 15 * 3600 * 1000, '2星战败应自动获得 16h 休战护盾');
  assert.equal(defEng.warProfile.damagedTiles.length, 1);
  assert.ok(defEng.cash >= SAFE_CASH_FLOOR, '被掠夺后现金不应跌破安全保底线');
  assert.equal(
    computeVaultProtection([
      { id: 'city_hall', level: 3 },
      { id: 'police_station', level: 1 },
      { id: 'police_station', level: 1 },
      { id: 'police_station', level: 1 },
    ]),
    0.75
  );

  for (let i = 0; i < 3; i++) defEng._advanceDay();
  assert.equal(defEng.warProfile.damagedTiles.length, 0, '3 个城市日后临时战损应自动免费修复清零');
});

test('全网联机 Node/SQLite 服务器端到端集成：城邦同步、防越权令牌、公平匹配、服务端确定性回放裁定、休战护盾、复仇收件箱与天梯', async () => {
  const srv = await startWarServer({ port: 0, host: '127.0.0.1', dbPath: ':memory:' });
  try {
    const api = async (path, method = 'GET', body = null) => {
      const resp = await fetch(`${srv.url}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      return { status: resp.status, data: await resp.json() };
    };

    const health = await api('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.service, 'city-clash-war-server');

    // 两座纯现代真人玩家城市（新海湾科创城 vs 东岸明珠城）
    const cityA = new CityEngine({ mapId: 'sunny_bay', cityName: '新海湾科创城', rng: makeRng(301) });
    cityA.mayorTier = 3;
    cityA.cash = 14000;
    cityA.warSupplies = 500;
    const [ax, ay] = cityA.stats.cityHallPos;
    cityA.build(ax - 1, ay, 'police_station');
    cityA.build(ax + 1, ay, 'university');
    cityA.build(ax - 1, ay + 2, 'industrial');
    cityA.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'power_plant');
    cityA.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_tower');
    cityA.recruitUnit('vanguard', 6);
    cityA.recruitUnit('drone', 5);
    cityA.recruitUnit('railgun', 1);

    const cityB = new CityEngine({ mapId: 'sunny_bay', cityName: '东岸明珠城', rng: makeRng(302) });
    cityB.mayorTier = 2;
    cityB.cash = 6000;
    cityB.warSupplies = 260;
    const [bx, by] = cityB.stats.cityHallPos;
    cityB.build(bx - 1, by, 'police_station');
    cityB.build(bx + 1, by, 'fire_station');
    cityB.build(bx + 2, by + 2, 'power_plant');

    const syncA = await api('/api/cities/sync', 'POST', {
      snapshot: cityA.getWarSnapshot(),
      token: cityA.warProfile.playerToken,
    });
    assert.equal(syncA.status, 200);
    assert.equal(syncA.data.city.cityName, '新海湾科创城');

    const syncB = await api('/api/cities/sync', 'POST', {
      snapshot: cityB.getWarSnapshot(),
      token: cityB.warProfile.playerToken,
    });
    assert.equal(syncB.status, 200);

    // 错误 token 不可越权覆盖（403）
    const spoof = await api('/api/cities/sync', 'POST', {
      snapshot: cityB.getWarSnapshot(),
      token: 'tok_wrong_attacker_token_1234',
    });
    assert.equal(spoof.status, 403);

    // 公平匹配应返回真人玩家城市 B，且按战码可直接查询
    const mm = await api(`/api/matchmaking?cityId=${cityA.warProfile.cityId}&power=${syncA.data.city.power}`);
    assert.equal(mm.status, 200);
    assert.ok(mm.data.opponents.some((o) => o.cityId === cityB.warProfile.cityId), '匹配池应命中真人玩家城市 B');

    const lookup = await api(`/api/cities/${cityB.warProfile.cityId}`);
    assert.equal(lookup.status, 200);
    assert.equal(lookup.data.city.cityName, '东岸明珠城');

    // 城市 A 攻打城市 B，服务端 100% 确定性回放验证防作弊
    const liveBattle = new SiegeBattle({
      mode: 'attack',
      defenderSnapshot: lookup.data.city,
      attackerArmy: cityA.army,
      attackerHappiness: cityA.stats.happiness,
      attackerName: cityA.cityName,
      attackerCityId: cityA.warProfile.cityId,
      hasOrbitalRelay: true,
      hasCooldownRelay: true,
      seed: 20261229,
    });
    const pt = liveBattle.deployTiles[0];
    for (let i = 0; i < 6; i++) liveBattle.deploy('vanguard', pt.x, pt.y);
    for (let i = 0; i < 5; i++) liveBattle.deploy('drone', pt.x, pt.y);
    liveBattle.deploy('railgun', pt.x, pt.y);
    liveBattle.useTactic('overdrive');
    liveBattle.useTactic('orbital_strike');
    for (let i = 0; i < 950 && liveBattle.phase !== 'finished'; i++) liveBattle._simTick();
    if (liveBattle.phase !== 'finished') liveBattle.finishNow('结算');
    const localRes = liveBattle.getResult();
    assert.ok(localRes.stars >= 1, `压倒性编队应至少获 1★ 胜利（实测 ${localRes.stars}★, 摧毁 ${localRes.destructionPct}%）`);

    const sub = await api('/api/battles/submit', 'POST', {
      attackerCityId: cityA.warProfile.cityId,
      token: cityA.warProfile.playerToken,
      defenderCityId: cityB.warProfile.cityId,
      attackerArmy: cityA.army,
      attackerHappiness: cityA.stats.happiness,
      hasOrbitalRelay: true,
      hasCooldownRelay: true,
      seed: liveBattle.seed,
      commandLog: localRes.commandLog,
      friendly: false,
    });
    assert.equal(sub.status, 200);
    assert.equal(sub.data.verified, true);
    assert.equal(sub.data.result.stars, localRes.stars);
    assert.equal(sub.data.result.lootCash, localRes.lootCash);
    assert.ok(sub.data.attacker.elo > 1000, '攻方胜利后天梯 Elo 应上升');
    assert.ok(sub.data.defender.shieldUntil > Date.now(), '守方战败后服务端应自动赋予休战护盾');

    const mmAfter = await api(`/api/matchmaking?cityId=${cityA.warProfile.cityId}&power=${syncA.data.city.power}`);
    assert.equal(
      mmAfter.data.opponents.some((o) => o.cityId === cityB.warProfile.cityId),
      false,
      '处于休战护盾内的城市不应再次被全网匹配到'
    );

    const inboxB = await api(`/api/battles/inbox?cityId=${cityB.warProfile.cityId}`);
    assert.equal(inboxB.status, 200);
    assert.equal(inboxB.data.battles.length, 1);
    assert.equal(inboxB.data.battles[0].canRevenge, true);
    assert.ok(Array.isArray(inboxB.data.battles[0].replay.commandLog));

    const ladder = await api('/api/leaderboard');
    assert.equal(ladder.status, 200);
    assert.equal(ladder.data.leaders[0].cityId, cityA.warProfile.cityId);
  } finally {
    await srv.close();
  }
});

test('罗马帝国时代式现代城防建造与攻防深度机制：9项城防工事、墙体自动拼接与阻挡/破壁工兵爆破、闸门友军通行、防空塔克无人机、导弹堡溅射、地下金库85%护财与Lv.1→3升级', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', cityName: '钢铁要塞城', rng: makeRng(808) });
  eng.mayorTier = 3;
  eng.cash = 30000;
  eng.warSupplies = 900;
  const [hx, hy] = eng.stats.cityHallPos;

  // 1) 建造全套 9 项现代城防工事与军政设施（含道路上直接架设装甲闸门 + 拖拽连建合金防壁！）
  assert.equal(eng.build(hx - 2, hy, 'defense_wall').ok, true);
  assert.equal(eng.build(hx - 2, hy + 1, 'defense_gate').ok, true, '装甲闸门应可直接建于主干道上替换并维持道路连通');
  assert.equal(eng.build(hx - 2, hy + 2, 'defense_wall').ok, true);
  assert.equal(eng.tileAt(hx - 2, hy + 1).building.wallMask, 1 | 4, '装甲闸门应与南北相邻防壁自动拼接 wallMask');

  assert.equal(eng.build(hx - 1, hy - 1, 'sentry_turret').ok, true);
  assert.equal(eng.build(hx + 1, hy - 1, 'emp_tower').ok, true);
  assert.equal(eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'missile_battery').ok, true);
  assert.equal(eng.build(hx + 1, hy + 2, 'armored_vault').ok, true);
  assert.equal(eng.build(hx - 1, hy + 2, 'military_barracks').ok, true);
  assert.equal(eng.build(hx + 2, hy + 2, 'armor_depot').ok, true);
  assert.equal(eng.build(CORE_OFFSET + 1, CORE_OFFSET + 4, 'command_hq').ok, true);

  // 2) 战术兵营与装甲厂解锁全部 5 大兵种（含破壁工兵）且显著提升兵容与物资
  const unlocked = eng.getUnlockedUnits();
  assert.equal(unlocked.breacher, true, '建成战术兵营后应解锁破壁工兵');
  assert.equal(unlocked.striker, true, '建成装甲车库后应立即解锁疾风战车');
  assert.equal(unlocked.railgun, true, '建成装甲车库后应立即解锁电磁重炮');
  assert.ok(eng.stats.war.troopCap >= 60, `兵营+装甲厂+指挥部应大幅扩充编队容量，实测 ${eng.stats.war.troopCap}`);

  // 3) 全部城防与军政设施支持 Lv.1 -> Lv.2 -> Lv.3 升级（消耗现金与战略物资，提升科技与护财上限至 85%）
  assert.equal(eng.upgradeBuilding(hx - 2, hy).ok, true);
  assert.equal(eng.upgradeBuilding(hx - 2, hy).ok, true);
  assert.equal(eng.tileAt(hx - 2, hy).building.level, 3, '合金防壁应可升至 Lv.3 电磁光盾壁垒');
  assert.equal(eng.upgradeBuilding(hx - 1, hy + 2).ok, true);
  assert.equal(eng.upgradeBuilding(hx + 2, hy + 2).ok, true);
  assert.equal(eng.stats.war.defense.techBonus.infantryMult, 1.08, 'Lv.2 战术兵营应赋予步兵/无人机/工兵 +8% 科技加成');
  assert.equal(eng.stats.war.defense.techBonus.armorMult, 1.1, 'Lv.2 装甲车库应赋予战车/重炮 +10% 科技加成');

  // 地下金库突破 75% 限制，最高护财达 85%
  assert.equal(
    computeVaultProtection([
      { id: 'city_hall', level: 3 },
      { id: 'police_station', level: 1 },
      { id: 'police_station', level: 1 },
      { id: 'police_station', level: 1 },
      { id: 'armored_vault', level: 3 },
    ]),
    0.85,
    '建造 Lv.3 地下金库应将全城护财比例提升至 85% 上限'
  );

  // 4) 一键整编均衡现代军团（含破壁工兵）
  const qr = eng.quickRecruitArmy({ toGarrison: false });
  assert.equal(qr.ok, true);
  assert.ok(eng.army.breacher >= 1 && eng.army.vanguard >= 1 && eng.army.railgun >= 1, '一键整编应包含破壁工兵、重装先锋与电磁重炮');

  // 5) 战场物理阻挡与破壁校验：敌方地面单位被防壁/闸门拦截，我方守军可自由穿行闸门，无人机飞越防壁，破壁工兵优先爆破防壁！
  const snap = eng.getWarSnapshot();
  const wallTarget = snap.buildings.find((b) => b.id === 'defense_wall');
  const gateTarget = snap.buildings.find((b) => b.id === 'defense_gate');
  assert.ok(wallTarget && gateTarget, '联机快照应完整保留所有合金防壁与装甲闸门');

  const sim = new SiegeBattle({
    mode: 'attack',
    defenderSnapshot: snap,
    attackerArmy: { vanguard: 2, breacher: 3, drone: 2, striker: 1, railgun: 1 },
    attackerTechBonus: eng.stats.war.defense.techBonus,
    seed: 112233,
  });
  const wallObj = sim.wallTileMap.get(`${wallTarget.x},${wallTarget.y}`);
  const gateObj = sim.wallTileMap.get(`${gateTarget.x},${gateTarget.y}`);
  assert.ok(wallObj && gateObj, '战场初始化应建立完好城墙与闸门物理阻挡表');

  // 友军可穿闸门，敌军不可穿闸门，无人机飞越一切防壁
  assert.equal(sim._isWallBlockedForUnit({ side: 'defender', canFlyWater: false }, gateTarget.x, gateTarget.y), null, '我方守军应可自由穿行装甲闸门');
  assert.ok(sim._isWallBlockedForUnit({ side: 'attacker', canFlyWater: false }, gateTarget.x, gateTarget.y), '敌方地面部队应被完好装甲闸门物理阻挡');
  assert.equal(sim._isWallBlockedForUnit({ side: 'attacker', canFlyWater: true }, wallTarget.x, wallTarget.y), null, '战术无人机应可飞越合金防壁');

  // 破壁工兵主动优先锁定防壁目标并用 ×5.2 爆破摧毁
  sim._spawnUnit('attacker', 'breacher', wallTarget.x - 1, wallTarget.y);
  const brUnit = sim.units[sim.units.length - 1];
  const chosen = sim._pickAttackerTarget(brUnit);
  assert.ok(chosen && chosen.kind === 'bldg' && (chosen.obj.isWall || chosen.obj.isGate), '破壁工兵应优先锁定合金防壁或装甲闸门');

  // 6) 三档守城演习新增「帝国总攻 invasion」5 波高烈度攻城校验
  const invArmy = buildAiRaidArmy(snap.power, 'invasion');
  assert.ok(invArmy.breacher >= 1, '帝国总攻 AI 军团应编入破壁工兵专门攻城破壁');
  const invBattle = new SiegeBattle({
    mode: 'defense',
    aiDifficulty: 'invasion',
    defenderSnapshot: snap,
    attackerArmy: invArmy,
    attackerName: '💀 帝国总攻联军统帅',
    attackerCityId: 'AI-INVADE',
    seed: 998877,
  });
  for (let i = 0; i < 600 && invBattle.phase !== 'finished'; i++) invBattle._simTick();
  if (invBattle.phase !== 'finished') invBattle.finishNow('总攻结算');
  const invRes = invBattle.getResult();
  assert.equal(invRes.mode, 'defense');
  assert.equal(invRes.aiDifficulty, 'invasion');
  assert.ok(invRes.lootCash > 0, '帝国总攻演习应颁发丰厚嘉奖');
});
