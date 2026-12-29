// 《理想之城 · 罗马帝国争霸》城邦战争、确定性 90 秒攻城回放与 Node/SQLite 全网联机集成测试
import test from 'node:test';
import assert from 'node:assert/strict';

import { CityEngine } from '../src/engine.js';
import { CORE_OFFSET } from '../src/config.js';
import {
  ROMAN_UNIT_MAP,
  SiegeBattle,
  verifySiegeReplay,
  getNpcEmpireCities,
  computeVaultProtection,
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

test('罗马城防建造：凯旋城门覆建道路保持路网连通、石砌城墙自动衔接、金库护财与军团招募调防存档回环', () => {
  const eng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(101) });
  eng.mayorTier = 3;
  eng.cash = 20000;
  eng.warSupplies = 400;
  const [hx, hy] = eng.stats.cityHallPos;

  // 1) 在已有初始道路上覆建凯旋城门，路网保持连通
  const gateRes = eng.build(hx + 1, hy + 1, 'city_gate');
  assert.equal(gateRes.ok, true, '凯旋城门应可直接覆建在既有道路上');
  assert.equal(eng.tileAt(hx + 1, hy + 1).building.id, 'city_gate');

  // 2) 连铺石砌城墙并校验自动衔接掩码 wallMask
  assert.equal(eng.build(hx + 2, hy + 1, 'city_wall').ok, true);
  assert.equal(eng.build(hx + 3, hy + 1, 'city_wall').ok, true);
  assert.ok((eng.tileAt(hx + 2, hy + 1).building.wallMask & 8) !== 0, '城墙应西连凯旋城门');
  assert.ok((eng.tileAt(hx + 2, hy + 1).building.wallMask & 2) !== 0, '城墙应东连相邻城墙');

  // 3) 帝国金库可升级并提升护财比例（50% -> 62% -> 75%）
  assert.equal(eng.build(hx - 1, hy, 'treasury_vault').ok, true);
  assert.equal(eng.stats.war.vaultProtectPct, 0.5);
  assert.equal(eng.upgradeBuilding(hx - 1, hy).ok, true);
  assert.equal(eng.stats.war.vaultProtectPct, 0.62);
  assert.equal(eng.upgradeBuilding(hx - 1, hy).ok, true);
  assert.equal(eng.stats.war.vaultProtectPct, 0.75);

  // 4) 未建兵营前不可招募，建成军团兵营/骑兵马厩/攻城工坊/军政厅后全兵种解锁
  assert.equal(eng.recruitUnit('legionary', 1).ok, false, '未建军团兵营前应禁止招募');
  assert.equal(eng.build(hx - 3, hy - 1, 'barracks').ok, true);
  assert.equal(eng.build(hx - 3, hy + 2, 'cavalry_stable').ok, true);
  assert.equal(eng.build(hx + 3, hy - 2, 'siege_workshop').ok, true);
  assert.equal(eng.build(hx + 1, hy - 2, 'war_senate').ok, true);
  assert.equal(eng.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'power_plant').ok, true);
  assert.equal(eng.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_tower').ok, true);
  assert.equal(eng.build(hx - 1, hy + 2, 'road').ok, true);
  assert.equal(eng.build(hx + 2, hy, 'road').ok, true);
  assert.equal(eng.stats.war.hasWarSenate, true);

  assert.equal(eng.recruitUnit('legionary', 2).ok, true);
  assert.equal(eng.recruitUnit('archer', 2).ok, true);
  assert.equal(eng.recruitUnit('cavalry', 1, { toGarrison: true }).ok, true);
  assert.equal(eng.recruitUnit('siege_ram', 1).ok, true);
  assert.equal(eng.army.legionary, 2);
  assert.equal(eng.garrison.cavalry, 1);

  assert.equal(eng.transferUnit('legionary', 'toGarrison', 1).ok, true);
  assert.equal(eng.army.legionary, 1);
  assert.equal(eng.garrison.legionary, 1);

  // 5) 存档无损回环
  const exported = eng.exportState();
  const restored = new CityEngine({ mapId: 'sunny_bay', savedCity: exported, rng: makeRng(102) });
  assert.equal(restored.warProfile.cityId, eng.warProfile.cityId);
  assert.equal(restored.army.siege_ram, 1);
  assert.equal(restored.garrison.cavalry, 1);
  assert.equal(restored.stats.war.vaultProtectPct, 0.75);
});

test('兵种克制、河道桥梁险关、山地箭塔 +20% 加成、统帅战术与 100% 确定性回放校验', () => {
  const npc = getNpcEmpireCities()[0]; // 高卢木寨
  // 校验河道阻断陆行、桥梁可通、山地箭塔射程/攻击 +20%
  const customSnap = {
    ...npc,
    mapId: 'sunny_bay',
    buildings: [
      ...npc.buildings,
      { x: 17, y: 16, id: 'watch_tower', level: 1 }, // (17,16) 在晴湾为 hill 松林山坡
      { x: 20, y: 20, id: 'watch_tower', level: 1 }, // (20,20) 为平地 grass
    ],
  };

  const b = new SiegeBattle({
    defenderSnapshot: customSnap,
    attackerArmy: { legionary: 6, archer: 4, cavalry: 3, siege_ram: 2 },
    attackerHappiness: 82,
    hasWarSenate: true,
    seed: 987654321,
  });

  // (29,29) 是晴湾内湾湖水域，无桥时不可陆行
  assert.equal(b.isWalkableTerrain(29, 29), false, '无桥水域应严格阻断敌方地面军团通行');
  const hillTw = b.targets.find((t) => t.x === 17 && t.y === 16 && t.isTower);
  const flatTw = b.targets.find((t) => t.x === 20 && t.y === 20 && t.isTower);
  assert.ok(hillTw && flatTw);
  assert.equal(hillTw.onHill, true);
  assert.ok(hillTw.attackRange > flatTw.attackRange, '山地箭塔应享 +20% 射程加成');
  assert.ok(hillTw.attackDamage > flatTw.attackDamage, '山地箭塔应享 +20% 伤害加成');

  // 校验兵种克制与龟甲阵 -45% 箭伤
  assert.equal(ROMAN_UNIT_MAP.legionary.counter.cavalry, 1.35);
  assert.equal(ROMAN_UNIT_MAP.cavalry.counter.archer, 1.4);
  assert.equal(ROMAN_UNIT_MAP.archer.counter.legionary, 1.35);
  assert.equal(ROMAN_UNIT_MAP.siege_ram.wallMult, 3.0);

  // 部署大军并施放三大统帅战术跑完 90 秒攻城
  const dp = b.deployTiles[0];
  assert.ok(dp, '应存在有效的边界或沙滩部署点');
  for (let i = 0; i < 6; i++) assert.equal(b.deploy('legionary', dp.x, dp.y).ok, true);
  for (let i = 0; i < 4; i++) assert.equal(b.deploy('archer', dp.x, dp.y).ok, true);
  for (let i = 0; i < 3; i++) assert.equal(b.deploy('cavalry', dp.x, dp.y).ok, true);
  for (let i = 0; i < 2; i++) assert.equal(b.deploy('siege_ram', dp.x, dp.y).ok, true);
  assert.equal(b.useTactic('testudo').ok, true);
  assert.equal(b.useTactic('eagle_charge').ok, true);
  assert.equal(b.useTactic('siege_volley').ok, true);

  for (let i = 0; i < 950 && b.phase !== 'finished'; i++) {
    b._simTick();
  }
  if (b.phase !== 'finished') b.finishNow('测试结算');
  const liveResult = b.getResult();
  assert.ok(liveResult.destructionPct > 0, '攻城军团应造成实质城防破坏');

  // 确定性无头回放应产出 100% 比特级一致结果！
  const replayResult = verifySiegeReplay({
    defenderSnapshot: customSnap,
    attackerArmy: { legionary: 6, archer: 4, cavalry: 3, siege_ram: 2 },
    attackerHappiness: 82,
    attackerName: b.attackerName,
    attackerCityId: b.attackerCityId,
    hasWarSenate: true,
    seed: 987654321,
    commandLog: liveResult.commandLog,
  });
  assert.equal(replayResult.stars, liveResult.stars);
  assert.equal(replayResult.destructionPct, liveResult.destructionPct);
  assert.equal(replayResult.lootCash, liveResult.lootCash);
  assert.equal(replayResult.lootSupplies, liveResult.lootSupplies);
  assert.equal(replayResult.attackerEloDelta, liveResult.attackerEloDelta);
  assert.equal(replayResult.ticks, liveResult.ticks);
});

test('零永久毁城、金库护财与 3 日战损自动免费修复法则', () => {
  const defEng = new CityEngine({ mapId: 'sunny_bay', rng: makeRng(202) });
  defEng.cash = 4000;
  defEng.warSupplies = 200;
  const [hx, hy] = defEng.stats.cityHallPos;
  defEng.build(hx - 1, hy, 'treasury_vault');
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

  // 建筑总数零减少 + 自动激活 16h 休战护盾 + 临时战损标记
  assert.equal(defEng.grid.filter((t) => !!t.building).length, bldgCountBefore, '战败绝不可永久删除任何玩家建筑');
  assert.ok(defEng.warProfile.shieldUntil > Date.now() + 15 * 3600 * 1000, '2星战败应自动获得 16h 休战护盾');
  assert.equal(defEng.warProfile.damagedTiles.length, 1);
  assert.ok(defEng.cash >= SAFE_CASH_FLOOR, '被掠夺后现金不应跌破安全保底线');
  assert.equal(computeVaultProtection([{ id: 'treasury_vault', level: 3 }]), 0.75);

  // 经过 3 个城市日后自动免费修复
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

    // 1) 健康检查
    const health = await api('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);

    // 2) 构建两座真实玩家城邦（罗马第一军团 vs 迦太基玩家城）
    const cityA = new CityEngine({ mapId: 'sunny_bay', cityName: '新罗马城', rng: makeRng(301) });
    cityA.mayorTier = 3;
    cityA.cash = 12000;
    cityA.warSupplies = 400;
    const [ax, ay] = cityA.stats.cityHallPos;
    cityA.build(ax - 3, ay - 1, 'barracks');
    cityA.build(ax + 2, ay - 2, 'war_senate');
    cityA.build(ax - 1, ay, 'watch_tower');
    cityA.build(CORE_OFFSET + 1, CORE_OFFSET + 1, 'power_plant');
    cityA.build(CORE_OFFSET + 1, CORE_OFFSET + 2, 'water_tower');
    cityA.recruitUnit('legionary', 6);
    cityA.recruitUnit('archer', 4);

    const cityB = new CityEngine({ mapId: 'sunny_bay', cityName: '高卢铁壁城', rng: makeRng(302) });
    cityB.mayorTier = 2;
    cityB.cash = 6000;
    cityB.warSupplies = 260;
    const [bx, by] = cityB.stats.cityHallPos;
    cityB.build(bx - 1, by, 'treasury_vault');
    cityB.build(bx + 2, by, 'watch_tower');
    cityB.build(bx + 2, by + 1, 'city_wall');

    const syncA = await api('/api/cities/sync', 'POST', {
      snapshot: cityA.getWarSnapshot(),
      token: cityA.warProfile.playerToken,
    });
    assert.equal(syncA.status, 200);
    assert.equal(syncA.data.city.cityName, '新罗马城');

    const syncB = await api('/api/cities/sync', 'POST', {
      snapshot: cityB.getWarSnapshot(),
      token: cityB.warProfile.playerToken,
    });
    assert.equal(syncB.status, 200);

    // 3) 校验错误 token 无法越权覆盖他人城邦（403）
    const spoof = await api('/api/cities/sync', 'POST', {
      snapshot: cityB.getWarSnapshot(),
      token: 'tok_wrong_attacker_token_1234',
    });
    assert.equal(spoof.status, 403);

    // 4) 公平匹配应返回真实玩家城邦 B，且按战码可直接查询
    const mm = await api(`/api/matchmaking?cityId=${cityA.warProfile.cityId}&power=${syncA.data.city.power}`);
    assert.equal(mm.status, 200);
    assert.ok(mm.data.opponents.some((o) => o.cityId === cityB.warProfile.cityId), '匹配池应命中真实玩家城邦 B');

    const lookup = await api(`/api/cities/${cityB.warProfile.cityId}`);
    assert.equal(lookup.status, 200);
    assert.equal(lookup.data.city.cityName, '高卢铁壁城');

    // 5) 城邦 A 实时攻打城邦 B 并提交指令日志由服务端确定性验证裁定
    const liveBattle = new SiegeBattle({
      defenderSnapshot: lookup.data.city,
      attackerArmy: cityA.army,
      attackerHappiness: cityA.stats.happiness,
      attackerName: cityA.cityName,
      attackerCityId: cityA.warProfile.cityId,
      hasWarSenate: true,
      seed: 20261229,
    });
    const pt = liveBattle.deployTiles[0];
    for (let i = 0; i < 6; i++) liveBattle.deploy('legionary', pt.x, pt.y);
    for (let i = 0; i < 4; i++) liveBattle.deploy('archer', pt.x, pt.y);
    liveBattle.useTactic('eagle_charge');
    liveBattle.useTactic('siege_volley');
    for (let i = 0; i < 950 && liveBattle.phase !== 'finished'; i++) liveBattle._simTick();
    if (liveBattle.phase !== 'finished') liveBattle.finishNow('结算');
    const localRes = liveBattle.getResult();
    assert.ok(localRes.stars >= 1, `压倒性军团应至少获得 1★ 胜利（实测 ${localRes.stars}★, 摧毁 ${localRes.destructionPct}%）`);

    const sub = await api('/api/battles/submit', 'POST', {
      attackerCityId: cityA.warProfile.cityId,
      token: cityA.warProfile.playerToken,
      defenderCityId: cityB.warProfile.cityId,
      attackerArmy: cityA.army,
      attackerHappiness: cityA.stats.happiness,
      hasWarSenate: true,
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

    // 6) 守方进入休战护盾后，后续全网匹配应跳过城邦 B
    const mmAfter = await api(`/api/matchmaking?cityId=${cityA.warProfile.cityId}&power=${syncA.data.city.power}`);
    assert.equal(
      mmAfter.data.opponents.some((o) => o.cityId === cityB.warProfile.cityId),
      false,
      '处于休战护盾内的城邦不应再次被全网匹配到'
    );

    // 7) 守方战报收件箱包含可复仇记录与完整回放数据，且天梯榜首为新罗马城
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
