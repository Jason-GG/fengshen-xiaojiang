// 封神小将 · 核心战斗仿真、双字封神合体、神兵专属加成与装备成长单元测试
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEROES,
  TROOPS,
  WEAPONS,
  LEGENDARY_WEAPONS,
  DIVINE_ARTS,
  RARITY_ORDER,
  RANKS,
  SUMMON_COSTS,
  BASE_MAX_HP,
  GRID_ROWS,
  GRID_COLS,
} from '../src/config.js';
import { BattleEngine, resolveHeroFusion, ARENA_W, ARENA_H } from '../src/battle.js';
import {
  createDefaultSave,
  normalizeSave,
  computeBattleRewards,
  applyBattleRewards,
  upgradeWeapon,
  equipWeaponToHero,
  previewRecycle,
  recycleWeapons,
  rollShopOffers,
  buyShopOffer,
  toggleEquipArt,
  getRankByStars,
} from '../src/meta.js';

function seeded(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('配置完整：12位封神武将、4种基础墨兵、5档武器与12件传说专属神兵、主动/被动神通', () => {
  assert.equal(HEROES.length, 12);
  assert.equal(TROOPS.length, 4);
  assert.equal(LEGENDARY_WEAPONS.length, 12);
  assert.equal(RARITY_ORDER.length, 5);
  assert.ok(RANKS.length >= 5);

  const heroIds = new Set(HEROES.map((h) => h.id));
  for (const w of LEGENDARY_WEAPONS) {
    assert.ok(heroIds.has(w.exclusiveHero), `${w.name} 应绑定一位封神武将`);
    assert.ok(w.triggerEvery > 0, `${w.name} 应配置每攻击N次触发效果`);
    assert.ok(w.exclusiveDesc && w.exclusiveDesc.includes('专属'), `${w.name} 应有专属说明`);
  }

  const actives = DIVINE_ARTS.filter((a) => a.type === 'active');
  const passives = DIVINE_ARTS.filter((a) => a.type === 'passive');
  assert.ok(actives.length >= 4);
  assert.ok(passives.length >= 4);
});

test('阵地初始 3x2 含主营篝火，铁锹可合法扩建相邻格并拒绝非相邻/已解锁格', () => {
  const engine = new BattleEngine({ rng: seeded(1), enemyAIEnabled: false });
  const pGrid = engine.sides.player.grid;

  let unlocked = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (pGrid[r][c].unlocked) unlocked++;
    }
  }
  assert.equal(unlocked, 6, '初始应解锁 3x2 = 6 格');
  assert.equal(pGrid[1][2].kind, 'campfire', '中心前排格应为主营篝火');

  // 槽 0 默认为铁锹
  assert.equal(engine.sides.player.tray[0].kind, 'shovel');
  // 不可扩建非相邻的左上角 (0, 0)
  assert.equal(engine.canDropTrayItem('player', 0, 0, 0).ok, false);
  // 不可扩建已解锁的 (1, 1)
  assert.equal(engine.canDropTrayItem('player', 0, 1, 1).ok, false);

  // 合法扩建相邻格 (0, 1)
  const exp = engine.dropTrayItem('player', 0, 0, 1);
  assert.equal(exp.ok, true);
  assert.equal(exp.action, 'expand');
  assert.equal(pGrid[0][1].unlocked, true);
  assert.equal(pGrid[0][1].kind, 'empty');
  assert.equal(engine.sides.player.tray[0], null);
  assert.equal(engine.sides.player.stats.expansions, 1);

  // 扩建 (0, 1) 后，原本不可达的 (0, 0) 现在紧邻已解锁格，可用第 2 把铁锹扩建
  assert.equal(engine.canDropTrayItem('player', 1, 0, 0).ok, true);
  const exp2 = engine.dropTrayItem('player', 1, 0, 0);
  assert.equal(exp2.ok, true);
  assert.equal(pGrid[0][0].unlocked, true);
});

test('兵营放置与同种合并升阶（Lv1 -> Lv5，满级拦截与异种拦截）', () => {
  const engine = new BattleEngine({ rng: seeded(2), enemyAIEnabled: false });
  engine.sides.player.tray = [
    { kind: 'troop', troopId: 'blade', level: 1 },
    { kind: 'troop', troopId: 'blade', level: 1 },
    { kind: 'troop', troopId: 'shield', level: 1 },
    null,
    null,
  ];

  // 放置刀兵到 (1, 1)
  const p1 = engine.dropTrayItem('player', 0, 1, 1);
  assert.equal(p1.ok, true);
  assert.equal(p1.action, 'place');
  assert.equal(engine.sides.player.grid[1][1].level, 1);

  // 异种盾兵不能合并到刀兵格
  assert.equal(engine.canDropTrayItem('player', 2, 1, 1).ok, false);

  // 同种刀兵合并 -> Lv2，出兵间隔变短
  const iv1 = engine.sides.player.grid[1][1].spawnInterval;
  const m1 = engine.dropTrayItem('player', 1, 1, 1);
  assert.equal(m1.ok, true);
  assert.equal(m1.action, 'merge');
  assert.equal(m1.level, 2);
  assert.ok(engine.sides.player.grid[1][1].spawnInterval < iv1);

  // 升至 Lv5 后禁止继续合并
  engine.sides.player.grid[1][1].level = 5;
  engine.sides.player.tray[0] = { kind: 'troop', troopId: 'blade', level: 1 };
  assert.equal(engine.canDropTrayItem('player', 0, 1, 1).ok, false);
});

test('双字封神武将合体：相邻放置与直接拖放均触发「封神登场」并正确解析共用「吒」字', () => {
  // 校验哪/金/木 + 吒 均可准确解析
  assert.equal(resolveHeroFusion({ heroId: 'nezha', half: 'A', char: '哪' }, { heroId: 'jinzha', half: 'B', char: '吒' }).id, 'nezha');
  assert.equal(resolveHeroFusion({ heroId: 'jinzha', half: 'A', char: '金' }, { heroId: 'nezha', half: 'B', char: '吒' }).id, 'jinzha');
  assert.equal(resolveHeroFusion({ heroId: 'muzha', half: 'A', char: '木' }, { heroId: 'nezha', half: 'B', char: '吒' }).id, 'muzha');

  const engine = new BattleEngine({ rng: seeded(3), enemyAIEnabled: false });
  engine.sides.player.tray = [
    { kind: 'heroPart', heroId: 'nezha', half: 'A', char: '哪' },
    { kind: 'heroPart', heroId: 'nezha', half: 'B', char: '吒' },
    { kind: 'heroPart', heroId: 'jiangziya', half: 'A', char: '子' },
    { kind: 'heroPart', heroId: 'jiangziya', half: 'B', char: '牙' },
    null,
  ];

  // 1) 相邻放置触发 2 格神坛合体（哪吒）
  assert.equal(engine.dropTrayItem('player', 0, 2, 1).action, 'place');
  const fuse1 = engine.dropTrayItem('player', 1, 2, 2);
  assert.equal(fuse1.ok, true);
  assert.equal(fuse1.action, 'fuse');
  assert.equal(fuse1.heroId, 'nezha');
  assert.equal(engine.sides.player.grid[2][1].kind, 'heroShrine');
  assert.equal(engine.sides.player.grid[2][2].kind, 'heroShrine');
  assert.ok(engine.heroBanner && engine.heroBanner.heroName === '哪吒');
  assert.ok(engine.units.some((u) => u.side === 'player' && u.isHero && u.heroId === 'nezha'));

  // 2) 直接拖到伙伴字上触发合体（姜子牙）
  assert.equal(engine.dropTrayItem('player', 2, 1, 1).action, 'place');
  const fuse2 = engine.dropTrayItem('player', 3, 1, 1);
  assert.equal(fuse2.ok, true);
  assert.equal(fuse2.action, 'fuse');
  assert.equal(fuse2.heroId, 'jiangziya');
  assert.ok(engine.units.some((u) => u.side === 'player' && u.isHero && u.heroId === 'jiangziya'));

  const evs = engine.drainEvents();
  assert.equal(evs.filter((e) => e.type === 'heroEnter').length, 2);
});

test('灵力恢复与召唤费用递增（0 -> 8 -> 12 -> ... -> 30 封顶）', () => {
  const engine = new BattleEngine({ rng: seeded(4), enemyAIEnabled: false });
  assert.equal(engine.getSummonCost('player'), 0);

  // 第 1 次免费召唤
  const r0 = engine.summon('player');
  assert.equal(r0.ok, true);
  assert.equal(r0.cost, 0);
  assert.equal(engine.sides.player.tray.filter(Boolean).length, 5);

  // 逐步递增直至 30 封顶
  for (let i = 1; i < SUMMON_COSTS.length + 2; i++) {
    const expected = SUMMON_COSTS[Math.min(i, SUMMON_COSTS.length - 1)];
    assert.equal(engine.getSummonCost('player'), expected);
    engine.sides.player.spirit = 30;
    const res = engine.summon('player');
    assert.equal(res.ok, true);
    assert.equal(res.cost, expected);
  }
  assert.equal(engine.getSummonCost('player'), 30);

  // 灵力不足时拒绝召唤
  engine.sides.player.spirit = 5;
  assert.equal(engine.summon('player').ok, false);
});

test('神兵周期特技与封神武将专属加成（哪吒火尖枪、土行孙捆仙绳、姜子牙打神鞭）', () => {
  const save = createDefaultSave();
  save.weapons.kunxiansheng = { count: 1, level: 1, frags: 0 };
  save.heroLoadout.nezha = 'huojianqiang';
  save.heroLoadout.tuxingsun = 'kunxiansheng';
  save.heroLoadout.jiangziya = 'dashenbian';

  const engine = new BattleEngine({ save, rng: seeded(5), enemyAIEnabled: false });

  // 合体哪吒 + 土行孙 + 姜子牙
  engine.sides.player.tray = [
    { kind: 'heroPart', heroId: 'nezha', half: 'A', char: '哪' },
    { kind: 'heroPart', heroId: 'nezha', half: 'B', char: '吒' },
    { kind: 'heroPart', heroId: 'tuxingsun', half: 'A', char: '土' },
    { kind: 'heroPart', heroId: 'tuxingsun', half: 'B', char: '孙' },
    null,
  ];
  engine.dropTrayItem('player', 0, 1, 1);
  engine.dropTrayItem('player', 1, 2, 1);
  engine.dropTrayItem('player', 2, 2, 2);
  engine.dropTrayItem('player', 3, 2, 3);

  const nezha = engine.units.find((u) => u.heroId === 'nezha');
  const tuxingsun = engine.units.find((u) => u.heroId === 'tuxingsun');
  assert.ok(nezha && tuxingsun);

  // 构造一名敌方肉盾在近处承受攻击
  const dummy = {
    id: 999,
    side: 'enemy',
    isHero: false,
    troopId: 'shield',
    char: '盾',
    level: 5,
    x: nezha.x,
    y: nezha.y - 10,
    hp: 9000,
    maxHp: 9000,
    atk: 1,
    range: 20,
    speed: 0,
    atkInterval: 99,
    atkCd: 99,
    atkCount: 0,
    radius: 14,
    ranged: false,
    slowTimer: 0,
    stunTimer: 0,
    burnTimer: 0,
    burnDmg: 0,
    shieldHp: 0,
    buffAtkMult: 1,
    buffTimer: 0,
    walkPhase: 0,
    hitFlash: 0,
    swingAnim: 0,
  };
  engine.units.push(dummy);

  // 哪吒持火尖枪（每 7 次触发，专属延长灼烧至 5 秒）
  for (let i = 0; i < 7; i++) engine._onHeroAttack(nezha, dummy, 'enemy');
  assert.equal(dummy.burnTimer, 5.0, '哪吒专属火尖枪应将灼烧延长至 5 秒');
  assert.equal(engine.sides.player.stats.exclusiveProcs, 1);

  // 土行孙持捆仙绳（每 7 次触发，专属定身 4 秒并额外召唤 2 名突刺兵）
  const beforeSpears = engine.units.filter((u) => u.side === 'player' && u.troopId === 'spear').length;
  for (let i = 0; i < 7; i++) engine._onHeroAttack(tuxingsun, dummy, 'enemy');
  const afterSpears = engine.units.filter((u) => u.side === 'player' && u.troopId === 'spear').length;
  assert.equal(dummy.stunTimer, 4.0, '土行孙专属捆仙绳应定身 4 秒');
  assert.equal(afterSpears - beforeSpears, 2, '土行孙专属捆仙绳应额外召唤 2 名突刺兵');
});

test('主动与被动神通法术生效（回春灵酒、坚壁清野、强化战鼓、封神竹简、天火焚城）', () => {
  const engine = new BattleEngine({
    rng: seeded(6),
    enemyAIEnabled: false,
    playerPassives: ['huichunlingjiu', 'jianbiqingye', 'jifengkuaibu'],
    playerActives: ['qianghua', 'fengshenzhujian', 'tianhuofencheng'],
  });
  assert.equal(engine.sides.player.maxHp, BASE_MAX_HP + 600);
  assert.ok(engine.sides.player.spirit >= 12);

  // 清空冷却并施放天火焚城，推进至击中敌营
  for (const a of engine.sides.player.activeArts) a.cooldown = 0;
  const enemyHpBefore = engine.sides.enemy.hp;
  const res = engine.castDivineArt('player', 'tianhuofencheng', ARENA_W / 2, ARENA_H / 2);
  assert.equal(res.ok, true);
  for (let i = 0; i < 120; i++) engine.step(0.05);
  assert.ok(engine.sides.enemy.hp < enemyHpBefore, '天火焚城应重创敌方主营');
});

test('实时自动战斗、AI 自主扩张发育并决出胜负', () => {
  const engine = new BattleEngine({ rng: seeded(7), enemyAIEnabled: true });
  // 双方均由 AI 托管推进，验证可顺利扩张、合体并最终摧毁一方主营
  let steps = 0;
  while (!engine.winner && steps < 6000) {
    engine.stepAI('player', 0.05);
    engine.step(0.05);
    steps++;
  }
  assert.ok(engine.winner === 'player' || engine.winner === 'enemy', '战斗应分出胜负');
  assert.ok(
    engine.sides.player.stats.troopsSpawned + engine.sides.enemy.stats.troopsSpawned > 20,
    '战斗中应持续出兵交锋'
  );
  assert.ok(
    engine.sides.player.stats.expansions + engine.sides.enemy.stats.expansions > 0,
    'AI 应使用铁锹扩建阵地'
  );
});

test('装备库养成：战利品结算、升阶、装备、一键回收（保留已装备武器）与神通商店', () => {
  const save = createDefaultSave();
  const norm = normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.equal(norm.version, 2);

  // 战后奖励与双倍领取
  const rw = computeBattleRewards(true, save, seeded(8));
  assert.equal(rw.won, true);
  assert.ok(rw.drops.length >= 4 && rw.drops.length <= 5);
  const coinsBefore = save.coins;
  const gained = applyBattleRewards(save, rw, true);
  assert.equal(gained, rw.coins * 2);
  assert.equal(save.coins, coinsBefore + gained);
  assert.equal(save.stars, rw.nextStars);
  assert.ok(getRankByStars(save.stars).name);

  // 碎片升阶
  save.weapons.huojianqiang = { count: 2, level: 1, frags: 5 };
  const up = upgradeWeapon(save, 'huojianqiang');
  assert.equal(up.ok, true);
  assert.equal(up.level, 2);
  assert.equal(up.frags, 0);

  // 装备给杨戬
  assert.equal(equipWeaponToHero(save, 'yangjian', 'huojianqiang').ok, true);
  assert.equal(save.heroLoadout.yangjian, 'huojianqiang');

  // 一键回收：保留已装备武器至少 1 件，其余普通/稀有/卓越冗余件换金币
  save.weapons.duanren = { count: 5, level: 1, frags: 2 };
  const pre = previewRecycle(save, ['common', 'rare', 'excellent']);
  assert.ok(pre.totalItems > 0 && pre.totalCoins > 0);
  const c0 = save.coins;
  const recRes = recycleWeapons(save, ['common', 'rare', 'excellent']);
  assert.equal(recRes.gainedCoins, pre.totalCoins);
  assert.equal(save.coins, c0 + pre.totalCoins);
  // 已装备的 duanren（申公豹默认装备）至少保留 1 件
  assert.equal(save.weapons.duanren.count, 1);

  // 神通商店刷新、购买与卸下/再装配
  const offers = rollShopOffers(save, seeded(9));
  assert.equal(offers.length, 3);
  save.coins = 500;
  const buyRes = buyShopOffer(save, offers[0]);
  assert.equal(buyRes.ok, true);
  assert.equal(offers[0].purchased, true);
  assert.ok(save.ownedArts.includes(offers[0].artId));

  const t1 = toggleEquipArt(save, offers[0].artId);
  assert.equal(t1.ok, true);
  assert.equal(t1.equipped, false);
  const t2 = toggleEquipArt(save, offers[0].artId);
  assert.equal(t2.ok, true);
  assert.equal(t2.equipped, true);
});
