// 《斩光 · SLASH DRIFT》核心引擎单元测试（Node 内置 node:test）
import test from 'node:test';
import assert from 'node:assert/strict';

import { BLADE_STYLES, ENEMY_TYPES, BOSS_TYPES, RELICS, buildWavePlan } from '../src/config.js';
import {
  SlashEngine,
  computeDashSegments,
  pointToSegment,
  createDefaultSave,
  normalizeSave,
} from '../src/engine.js';

function makeRng(seed = 202612) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('配置完整性：3大剑灵、8大敌机、3大星穹首领与18项肉鸽圣遗物', () => {
  assert.equal(BLADE_STYLES.length, 3);
  assert.equal(Object.keys(ENEMY_TYPES).filter((k) => k !== 'mini_shard').length, 8);
  assert.equal(BOSS_TYPES.length, 3);
  assert.equal(RELICS.length, 18);
  assert.equal(buildWavePlan(5).isBoss, true);
  assert.equal(buildWavePlan(10).isBoss, true);
  assert.equal(buildWavePlan(15).isBoss, true);
  assert.equal(buildWavePlan(20).isBoss, true);
});

test('几何计算：线段命中与【绝壁折光】墙壁弹射折线', () => {
  const hit = pointToSegment(50, 50, 0, 50, 100, 50);
  assert.equal(hit.dist, 0);
  assert.equal(hit.t, 0.5);

  const bounds = { left: 20, right: 460, top: 100, bottom: 800 };
  const noBounce = computeDashSegments(400, 400, 1, 0, 200, bounds, 0);
  assert.equal(noBounce.length, 1);
  assert.equal(noBounce[0].x2, 460);

  const withBounce = computeDashSegments(400, 400, 1, 0.2, 240, bounds, 1);
  assert.equal(withBounce.length, 2, '开启绝壁折光后触碰右墙应折返出第 2 段斩线');
  assert.ok(withBounce[1].x2 < withBounce[1].x1, '第 2 段应向左折返');
});

test('核心心流：子弹时间瞄准预览、多杀返还充能、连击与超载 OVERDRIVE', () => {
  const eng = new SlashEngine({ height: 844, bladeId: 'azure', rng: makeRng(11) });
  eng.enemies = [];
  eng.spawns = [];
  eng.player.x = 240;
  eng.player.y = 560;
  eng.player.charges = 2;

  // 在正上方排成一列放置 3 名游魂
  eng._spawnEnemy('drone', 240, 480);
  eng._spawnEnemy('drone', 240, 420);
  eng._spawnEnemy('drone', 240, 360);

  eng.beginAim(240, 360);
  assert.equal(eng.aim.active, true);
  assert.equal(eng.aim.previewEnemyIds.length, 3, '瞄准线应实时锁定路径上全部 3 名敌人');

  // 推进一帧，确认时间流速骤降至子弹时间
  eng.step(0.05);
  assert.ok(eng.timeScale < 0.6, `子弹时间应大幅降速（实测 ${eng.timeScale.toFixed(2)}）`);

  const res = eng.releaseAim();
  assert.equal(res.dashed, true);
  assert.equal(res.kills, 3);
  assert.equal(eng.player.charges, 3, '一刀 3 杀应返还斩击充能至上限');
  assert.equal(eng.combo, 3);
  assert.ok(eng.hitstop > 0, '多杀应触发顿帧打击感');
});

test('弹幕弹反与【弹反超新星】裂变追踪弹', () => {
  const eng = new SlashEngine({ height: 844, bladeId: 'prism', rng: makeRng(22) });
  eng.enemies = [];
  eng.spawns = [];
  eng.relics.parry_supernova = 1;
  eng.player.x = 240;
  eng.player.y = 580;
  eng.player.charges = 1;

  const target = eng._spawnEnemy('turret', 240, 300);
  eng.bullets.push({
    id: 999,
    x: 240,
    y: 470,
    vx: 0,
    vy: 140,
    radius: 8,
    color: '#E879F9',
    friendly: false,
    parried: false,
    damage: 1,
    life: 5,
  });

  const res = eng.dashToward(240, 440);
  assert.equal(res.parries, 1);
  assert.equal(eng.parries, 1);
  assert.equal(eng.player.charges, 2, '弹反 + 超新星应返还充能');
  const friendlyBullets = eng.bullets.filter((b) => b.friendly);
  assert.equal(friendlyBullets.length, 3, '弹反超新星应产生 1 枚主弹反球 + 2 枚额外追踪星弹');
  assert.ok(target.hp <= target.maxHp);
});

test('玄盾守卫正面格挡、绕后 2.2× 背刺与【破甲剑意】无视护盾', () => {
  const eng = new SlashEngine({ height: 844, bladeId: 'azure', rng: makeRng(33) });
  eng.enemies = [];
  eng.spawns = [];
  eng.player.x = 240;
  eng.player.y = 540;

  const aegis = eng._spawnEnemy('aegis', 240, 420);
  aegis.angle = Math.PI / 2; // 盾牌朝正下方（对着玩家）
  const hp0 = aegis.hp;

  const frontRes = eng.dashToward(240, 420);
  assert.equal(frontRes.shieldBlocked, true, '正撞盾牌应被格挡');
  const frontDmg = hp0 - aegis.hp;
  assert.ok(frontDmg < 50, '正面被格挡时仅造成少量削盾伤害');

  // 移动到玄盾背后从上往下背刺！
  eng.player.x = 240;
  eng.player.y = 300;
  eng.player.charges = 2;
  aegis.hp = 500;
  aegis.angle = Math.PI / 2;
  const backRes = eng.dashToward(240, 420);
  assert.equal(backRes.shieldBlocked, false);
  assert.ok(500 - aegis.hp >= 200, '从玄盾背后斩击应触发 2.2× 背刺暴击');

  // 装备【破甲剑意】后正面也可无视护盾
  eng.relics.shield_breaker = 1;
  eng.player.x = 240;
  eng.player.y = 540;
  eng.player.charges = 2;
  aegis.hp = 500;
  aegis.angle = Math.PI / 2;
  const pierceRes = eng.dashToward(240, 420);
  assert.equal(pierceRes.shieldBlocked, false);
  assert.ok(500 - aegis.hp >= 100);
});

test('肉鸽圣遗物构筑、波次清场三选一、首领二阶段与存档规范化', () => {
  const save = normalizeSave(createDefaultSave());
  const eng = new SlashEngine({ height: 844, bladeId: 'crimson', save, rng: makeRng(44) });

  // 清空第 1 波全部子波次与敌机，推进到三选一弹出
  eng._pendingSubphases.forEach((sp) => (sp.triggered = true));
  eng.spawns = [];
  eng.enemies = [];
  for (let i = 0; i < 30; i++) eng.step(0.04);

  assert.equal(eng.state, 'drafting');
  assert.equal(eng.draftChoices.length, 3);
  const firstId = eng.draftChoices[0].id;
  const pick = eng.chooseRelic(firstId);
  assert.equal(pick.ok, true);
  assert.equal(eng.relicLevel(firstId), 1);
  assert.equal(eng.wave, 2);
  assert.ok(save.seenRelics.includes(firstId));

  // 测试第 5 波首领生成与二阶段转换
  eng.startWave(5);
  for (let i = 0; i < 40; i++) eng.step(0.04);
  const boss = eng.enemies.find((e) => e.isBoss);
  assert.ok(boss, '第 5 波应刷出星穹首领炽阳玄枢');
  assert.equal(boss.phase, 1);

  eng._damageEnemy(boss, Math.ceil(boss.maxHp * 0.55), { cutAngle: 0 });
  assert.equal(boss.phase, 2, '首领血量降至 50% 以下应转入二阶段狂澜');

  // 流光护盾阻挡伤害
  eng.relics.phase_aegis = 1;
  eng.player.barrier = 1;
  eng.player.invuln = 0;
  const hpBefore = eng.player.hp;
  eng._hurtPlayer(boss.x, boss.y);
  assert.equal(eng.player.hp, hpBefore, '流光护盾应完全抵御 1 次受击');
  assert.equal(eng.player.barrier, 0);
});
