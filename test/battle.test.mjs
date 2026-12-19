// 封神小将 · 核心战斗仿真、7×4 扩张、棋子移位/互换/累计合并/撤回、横向2×1合体与养成单元测试
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEROES,
  TROOPS,
  LEGENDARY_WEAPONS,
  DIVINE_ARTS,
  RARITY_ORDER,
  RANKS,
  SUMMON_COSTS,
  BASE_MAX_HP,
  BASE_SPIRIT_REGEN,
  GRID_ROWS,
  GRID_COLS,
  getTroopTierByCopies,
  getTroopPower,
} from '../src/config.js';
import { BattleEngine, resolveHeroFusion, resolveOrderedHeroFusion, ARENA_W, ARENA_H } from '../src/battle.js';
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
import {
  computeCombatPower,
  rollGachaPull,
  claimSignIn,
  getIdleTreasuryStatus,
  claimIdleTreasury,
  trackQuestProgress,
  claimQuest,
  claimBattlePassTier,
  fulfillPurchase,
  isVipActive,
  claimVipDaily,
  recordAdEvent,
  getRevenueSummary,
} from '../src/monetization.js';

function seeded(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('配置完整：7×4 阵地、+1/s 灵力、8->30 召唤递增、12位封神武将与专属神兵', () => {
  assert.equal(GRID_COLS, 7);
  assert.equal(GRID_ROWS, 4);
  assert.equal(BASE_SPIRIT_REGEN, 1.0);
  assert.deepEqual(SUMMON_COSTS, [8, 12, 16, 20, 24, 28, 30]);
  assert.equal(HEROES.length, 12);
  assert.equal(TROOPS.length, 4);
  assert.equal(LEGENDARY_WEAPONS.length, 12);
  assert.equal(RARITY_ORDER.length, 5);
  assert.ok(RANKS.length >= 5);

  // 验证累计份数品质阈值：1普通 / 2-3稀有 / 4-6卓越 / 7-10史诗 / 11+传说
  assert.equal(getTroopTierByCopies(1), 1);
  assert.equal(getTroopTierByCopies(2), 2);
  assert.equal(getTroopTierByCopies(3), 2);
  assert.equal(getTroopTierByCopies(4), 3);
  assert.equal(getTroopTierByCopies(6), 3);
  assert.equal(getTroopTierByCopies(7), 4);
  assert.equal(getTroopTierByCopies(10), 4);
  assert.equal(getTroopTierByCopies(11), 5);
  assert.equal(getTroopTierByCopies(15), 5);
  assert.ok(getTroopPower('archer', 2) > getTroopPower('archer', 1));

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

test('7×4 阵地初始居中 3×2 含前排中位篝火，铁锹仅可扩建四向相邻格', () => {
  const engine = new BattleEngine({ rng: seeded(1), enemyAIEnabled: false });
  const pGrid = engine.sides.player.grid;
  const eGrid = engine.sides.enemy.grid;

  let pUnlocked = 0;
  let eUnlocked = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (pGrid[r][c].unlocked) pUnlocked++;
      if (eGrid[r][c].unlocked) eUnlocked++;
    }
  }
  assert.equal(pUnlocked, 6, '玩家初始应解锁 3x2 = 6 格 (r=2..3, c=2..4)');
  assert.equal(eUnlocked, 6, '敌方初始应解锁 3x2 = 6 格 (r=0..1, c=2..4)');
  assert.equal(pGrid[2][3].kind, 'campfire', '玩家初始前排正中 (2,3) 应为主营篝火');
  assert.equal(eGrid[1][3].kind, 'campfire', '敌方初始前排正中 (1,3) 应为主营篝火');

  assert.equal(engine.sides.player.tray[0].kind, 'shovel');
  // 不可扩建非相邻的左上角 (0, 0) 与已解锁的 (2, 2)
  assert.equal(engine.canDropTrayItem('player', 0, 0, 0).ok, false);
  assert.equal(engine.canDropTrayItem('player', 0, 2, 2).ok, false);

  // 合法扩建相邻格 (1, 2)
  const exp = engine.dropTrayItem('player', 0, 1, 2);
  assert.equal(exp.ok, true);
  assert.equal(exp.action, 'expand');
  assert.equal(pGrid[1][2].unlocked, true);
  assert.equal(pGrid[1][2].kind, 'empty');
  assert.equal(engine.sides.player.tray[0], null);
  assert.equal(engine.sides.player.stats.expansions, 1);

  // 扩建 (1, 2) 后，原本不可达的 (1, 1) 与 (0, 2) 变为合法可扩建格
  assert.equal(engine.canDropTrayItem('player', 1, 1, 1).ok, true);
  const exp2 = engine.dropTrayItem('player', 1, 1, 1);
  assert.equal(exp2.ok, true);
  assert.equal(pGrid[1][1].unlocked, true);
});

test('兵营累计份数合并、棋盘移位、棋盘互换、棋盘累计合并、托盘↔棋盘互换与撤回备战', () => {
  const engine = new BattleEngine({ rng: seeded(2), enemyAIEnabled: false });
  const p = engine.sides.player;
  p.tray = [
    { kind: 'troop', troopId: 'blade', copies: 1, level: 1 },
    { kind: 'troop', troopId: 'blade', copies: 1, level: 1 },
    { kind: 'troop', troopId: 'blade', copies: 2, level: 2 },
    { kind: 'troop', troopId: 'shield', copies: 1, level: 1 },
    null,
  ];

  // 1) 放置刀兵到 (2, 2)，再从托盘累计合并 1 -> 2 -> 4（晋升卓越 Tier 3）
  assert.equal(engine.dropTrayItem('player', 0, 2, 2).action, 'place');
  assert.equal(p.grid[2][2].copies, 1);
  assert.equal(p.grid[2][2].level, 1);

  const iv1 = p.grid[2][2].spawnInterval;
  const m1 = engine.dropTrayItem('player', 1, 2, 2);
  assert.equal(m1.action, 'merge');
  assert.equal(p.grid[2][2].copies, 2);
  assert.equal(p.grid[2][2].level, 2);
  assert.ok(p.grid[2][2].spawnInterval < iv1);

  const m2 = engine.dropTrayItem('player', 2, 2, 2);
  assert.equal(m2.action, 'merge');
  assert.equal(p.grid[2][2].copies, 4);
  assert.equal(p.grid[2][2].level, 3);

  // 2) 托盘↔棋盘异种互换：拖盾兵 (slot 3) 到刀兵格 (2, 2)，刀兵（保留 4 份）退回 slot 3
  const sw1 = engine.dropTrayItem('player', 3, 2, 2);
  assert.equal(sw1.ok, true);
  assert.equal(sw1.action, 'swapTrayBoard');
  assert.equal(p.grid[2][2].troopId, 'shield');
  assert.equal(p.tray[3].troopId, 'blade');
  assert.equal(p.tray[3].copies, 4);

  // 3) 棋盘 -> 空位移动：把 (2,2) 盾兵移到 (3,2)，保留进度与份数
  p.grid[2][2].spawnTimer = 3.5;
  const mv = engine.moveBoardItem('player', 2, 2, 3, 2);
  assert.equal(mv.ok, true);
  assert.equal(mv.action, 'move');
  assert.equal(p.grid[2][2].kind, 'empty');
  assert.equal(p.grid[3][2].troopId, 'shield');
  assert.equal(p.grid[3][2].spawnTimer, 3.5);

  // 4) 棋盘 ↔ 棋盘互换：把 4 份刀兵放到 (3,3)，与 (3,2) 盾兵互换
  engine.dropTrayItem('player', 3, 3, 3);
  const sw2 = engine.moveBoardItem('player', 3, 2, 3, 3);
  assert.equal(sw2.ok, true);
  assert.equal(sw2.action, 'swap');
  assert.equal(p.grid[3][2].troopId, 'blade');
  assert.equal(p.grid[3][2].copies, 4);
  assert.equal(p.grid[3][3].troopId, 'shield');

  // 5) 棋盘 -> 棋盘同种累计合并：在 (2,4) 放 7 份刀兵，与 (3,2) 4 份刀兵合并 -> 11 份传说 Tier 5！
  p.tray[0] = { kind: 'troop', troopId: 'blade', copies: 7, level: 4 };
  engine.dropTrayItem('player', 0, 2, 4);
  const bm = engine.moveBoardItem('player', 2, 4, 3, 2);
  assert.equal(bm.ok, true);
  assert.equal(bm.action, 'merge');
  assert.equal(p.grid[2][4].kind, 'empty');
  assert.equal(p.grid[3][2].copies, 11);
  assert.equal(p.grid[3][2].level, 5);

  // 6) 棋盘 -> 托盘撤回备战，下次召唤覆盖
  const bn = engine.benchBoardItem('player', 3, 3, 4);
  assert.equal(bn.ok, true);
  assert.equal(bn.action, 'bench');
  assert.equal(p.grid[3][3].kind, 'empty');
  assert.equal(p.tray[4].troopId, 'shield');

  // 主营篝火不可移动或覆盖
  assert.equal(engine.canMoveBoardItem('player', 2, 3, 2, 2).ok, false);
  assert.equal(engine.canBenchBoardItem('player', 2, 3, 0).ok, false);
});

test('横向 2×1 从左到右双字封神合体、纵向/逆序不触发与共用「吒」字神坛替换', () => {
  assert.equal(resolveOrderedHeroFusion({ char: '哪' }, { char: '吒' }).id, 'nezha');
  assert.equal(resolveOrderedHeroFusion({ char: '吒' }, { char: '哪' }), null, '逆序不可直接合体');
  assert.equal(resolveHeroFusion({ heroId: 'jinzha', half: 'A', char: '金' }, { heroId: 'nezha', half: 'B', char: '吒' }).id, 'jinzha');

  const engine = new BattleEngine({ rng: seeded(3), enemyAIEnabled: false });
  const p = engine.sides.player;
  p.tray = [
    { kind: 'heroPart', heroId: 'nezha', half: 'A', char: '哪' },
    { kind: 'heroPart', heroId: 'nezha', half: 'B', char: '吒' },
    { kind: 'heroPart', heroId: 'jiangziya', half: 'B', char: '牙' },
    { kind: 'heroPart', heroId: 'jiangziya', half: 'A', char: '子' },
    { kind: 'heroPart', heroId: 'jinzha', half: 'A', char: '金' },
  ];

  // 1) 纵向相邻（(2,2) 哪 + (3,2) 吒）不合体，保持两个独立 1×1 半字
  assert.equal(engine.dropTrayItem('player', 0, 2, 2).action, 'place');
  assert.equal(engine.dropTrayItem('player', 1, 3, 2).action, 'place');
  assert.equal(p.grid[2][2].kind, 'heroPart');
  assert.equal(p.grid[3][2].kind, 'heroPart');

  // 移位让「哪」「吒」呈横向从左到右 (3,2) 哪 + (3,3) 吒 -> 立即触发 2×1 哪吒合体！
  assert.equal(engine.moveBoardItem('player', 3, 2, 3, 3).action, 'move');
  const fuse1 = engine.moveBoardItem('player', 2, 2, 3, 2);
  assert.equal(fuse1.ok, true);
  assert.equal(fuse1.action, 'fuse');
  assert.equal(fuse1.heroId, 'nezha');
  assert.equal(p.grid[3][2].kind, 'heroShrine');
  assert.equal(p.grid[3][2].isPrimary, true);
  assert.equal(p.grid[3][3].kind, 'heroShrine');
  assert.equal(p.grid[3][3].isPrimary, false);
  assert.ok(engine.units.some((u) => u.side === 'player' && u.isHero && u.heroId === 'nezha'));

  // 2) 共用「吒」字神坛替换：拖「金」到哪吒神坛上 -> 合体「金吒」并将「哪」退回托盘！
  const swapRes = engine.dropTrayItem('player', 4, 3, 2);
  assert.equal(swapRes.ok, true);
  assert.equal(swapRes.action, 'shrineSwap');
  assert.equal(swapRes.heroId, 'jinzha');
  assert.equal(p.grid[3][2].heroId, 'jinzha');
  assert.equal(p.tray[4].char, '哪');
  assert.ok(engine.units.some((u) => u.side === 'player' && u.isHero && u.heroId === 'jinzha'));

  // 3) 逆序横向摆放（牙在左、子在右）不合体；棋盘互换为「子+牙」立刻触发姜子牙合体！
  p.grid[1][2].unlocked = true;
  p.grid[1][3].unlocked = true;
  assert.equal(engine.dropTrayItem('player', 2, 1, 2).action, 'place'); // 牙
  assert.equal(engine.dropTrayItem('player', 3, 1, 3).action, 'place'); // 子
  assert.equal(p.grid[1][2].kind, 'heroPart');
  const fuse2 = engine.moveBoardItem('player', 1, 2, 1, 3);
  assert.equal(fuse2.ok, true);
  assert.equal(fuse2.action, 'fuse');
  assert.equal(fuse2.heroId, 'jiangziya');
  assert.ok(engine.units.some((u) => u.side === 'player' && u.isHero && u.heroId === 'jiangziya'));
});

test('灵力 +1/s 稳定恢复与召唤费用递增（8 -> 12 -> 16 -> 20 -> 24 -> 28 -> 30 封顶）', () => {
  const engine = new BattleEngine({ rng: seeded(4), enemyAIEnabled: false });
  assert.equal(engine.getSummonCost('player'), 8);
  const s0 = engine.sides.player.spirit;
  for (let i = 0; i < 20; i++) engine.step(0.05);
  assert.ok(Math.abs(engine.sides.player.spirit - (s0 + 1.0)) < 0.05, '灵力应按 +1/秒恢复');

  for (let i = 0; i < SUMMON_COSTS.length + 2; i++) {
    const expected = SUMMON_COSTS[Math.min(i, SUMMON_COSTS.length - 1)];
    assert.equal(engine.getSummonCost('player'), expected);
    engine.sides.player.spirit = 30;
    const res = engine.summon('player');
    assert.equal(res.ok, true);
    assert.equal(res.cost, expected);
    assert.equal(engine.sides.player.tray.filter(Boolean).length, 5);
  }
  assert.equal(engine.getSummonCost('player'), 30);

  engine.sides.player.spirit = 5;
  assert.equal(engine.summon('player').ok, false);
});

test('神兵周期特技、专属加成与敌营残血 3 卷封神竹简护城波', () => {
  const save = createDefaultSave();
  save.weapons.kunxiansheng = { count: 1, level: 1, frags: 0 };
  save.heroLoadout.nezha = 'huojianqiang';
  save.heroLoadout.tuxingsun = 'kunxiansheng';

  const engine = new BattleEngine({ save, rng: seeded(5), enemyAIEnabled: false });
  engine.sides.player.tray = [
    { kind: 'heroPart', heroId: 'nezha', half: 'A', char: '哪' },
    { kind: 'heroPart', heroId: 'nezha', half: 'B', char: '吒' },
    { kind: 'heroPart', heroId: 'tuxingsun', half: 'A', char: '土' },
    { kind: 'heroPart', heroId: 'tuxingsun', half: 'B', char: '孙' },
    null,
  ];
  engine.sides.player.grid[1][2].unlocked = true;
  engine.sides.player.grid[1][3].unlocked = true;
  engine.dropTrayItem('player', 0, 3, 2);
  engine.dropTrayItem('player', 1, 3, 3);
  engine.dropTrayItem('player', 2, 1, 2);
  engine.dropTrayItem('player', 3, 1, 3);

  const nezha = engine.units.find((u) => u.heroId === 'nezha');
  const tuxingsun = engine.units.find((u) => u.heroId === 'tuxingsun');
  assert.ok(nezha && tuxingsun);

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

  for (let i = 0; i < 7; i++) engine._onHeroAttack(nezha, dummy, 'enemy');
  assert.equal(dummy.burnTimer, 5.0, '哪吒专属火尖枪应将灼烧延长至 5 秒');
  assert.equal(engine.sides.player.stats.exclusiveProcs, 1);

  const beforeSpears = engine.units.filter((u) => u.side === 'player' && u.troopId === 'spear').length;
  for (let i = 0; i < 7; i++) engine._onHeroAttack(tuxingsun, dummy, 'enemy');
  const afterSpears = engine.units.filter((u) => u.side === 'player' && u.troopId === 'spear').length;
  assert.equal(dummy.stunTimer, 4.0, '土行孙专属捆仙绳应定身 4 秒');
  assert.equal(afterSpears - beforeSpears, 2, '土行孙专属捆仙绳应额外召唤 2 名突刺兵');

  // 敌营血量降至 35% 以下触发 3 卷封神竹简护城波
  engine.sides.enemy.hp = Math.floor(engine.sides.enemy.maxHp * 0.3);
  engine.step(0.05);
  assert.equal(engine.enemyScrollWaveTriggered, true);
  assert.equal(engine.effects.filter((e) => e.kind === 'bamboo_scroll' && e.side === 'enemy').length, 3);
});

test('主动与被动神通法术生效（回春灵酒、坚壁清野、天火焚城）', () => {
  const engine = new BattleEngine({
    rng: seeded(6),
    enemyAIEnabled: false,
    playerPassives: ['huichunlingjiu', 'jianbiqingye', 'jifengkuaibu'],
    playerActives: ['qianghua', 'fengshenzhujian', 'tianhuofencheng'],
  });
  assert.equal(engine.sides.player.maxHp, BASE_MAX_HP + 600);
  assert.ok(engine.sides.player.spirit >= 11);

  for (const a of engine.sides.player.activeArts) a.cooldown = 0;
  const enemyHpBefore = engine.sides.enemy.hp;
  const res = engine.castDivineArt('player', 'tianhuofencheng', ARENA_W / 2, ARENA_H / 2);
  assert.equal(res.ok, true);
  for (let i = 0; i < 120; i++) engine.step(0.05);
  assert.ok(engine.sides.enemy.hp < enemyHpBefore, '天火焚城应重创敌方主营');
});

test('实时自动战斗、AI 自主扩张发育并决出胜负', () => {
  const engine = new BattleEngine({ rng: seeded(7), enemyAIEnabled: true });
  let steps = 0;
  while (!engine.winner && steps < 10000) {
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

test('装备库养成：战利品结算、升阶、装备、一键回收与神通商店', () => {
  const save = createDefaultSave();
  const norm = normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.equal(norm.version, 2);

  const rw = computeBattleRewards(true, save, seeded(8), ['huojianqiang']);
  assert.equal(rw.won, true);
  assert.equal(rw.drops[0], 'huojianqiang', '战局内实时拾取的战利品应保留在结算列表');
  assert.ok(rw.drops.length >= 4 && rw.drops.length <= 5);
  const coinsBefore = save.coins;
  const gained = applyBattleRewards(save, rw, true);
  assert.equal(gained, rw.coins * 2);
  assert.equal(save.coins, coinsBefore + gained);
  assert.equal(save.stars, rw.nextStars);
  assert.ok(getRankByStars(save.stars).name);

  save.weapons.huojianqiang = { count: 2, level: 1, frags: 5 };
  const up = upgradeWeapon(save, 'huojianqiang');
  assert.equal(up.ok, true);
  assert.equal(up.level, 2);
  assert.equal(up.frags, 0);

  assert.equal(equipWeaponToHero(save, 'yangjian', 'huojianqiang').ok, true);
  assert.equal(save.heroLoadout.yangjian, 'huojianqiang');

  save.weapons.duanren = { count: 5, level: 1, frags: 2 };
  const pre = previewRecycle(save, ['common', 'rare', 'excellent']);
  assert.ok(pre.totalItems > 0 && pre.totalCoins > 0);
  const c0 = save.coins;
  const recRes = recycleWeapons(save, ['common', 'rare', 'excellent']);
  assert.equal(recRes.gainedCoins, pre.totalCoins);
  assert.equal(save.coins, c0 + pre.totalCoins);
  assert.equal(save.weapons.duanren.count, 1);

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

test('商业化变现系统：抽卡保底、七日签到、聚宝盆挂机、任务战令、首充/VIP免广告发货与战局救援', () => {
  const now = Date.UTC(2026, 11, 18, 12, 0, 0);
  const save = createDefaultSave();
  assert.ok(computeCombatPower(save) > 1000, '总战力应为正值');

  // 1) 封神宝匣十连必出史诗+与免费广告抽
  const freePull = rollGachaPull(save, 1, { freeAd: true, rng: seeded(11), now });
  assert.equal(freePull.ok, true);
  assert.equal(freePull.results.length, 1);
  save.jade = 2000;
  const tenPull = rollGachaPull(save, 10, { rng: seeded(12), now });
  assert.equal(tenPull.ok, true);
  assert.equal(tenPull.results.length, 10);
  assert.ok(
    tenPull.results.some((r) => r.rarity === 'epic' || r.rarity === 'legendary'),
    '十连抽应触发保底必出史诗或传说'
  );

  // 2) 七日登仙双倍签到
  const s1 = claimSignIn(save, true, now);
  assert.equal(s1.ok, true);
  assert.equal(s1.day, 1);
  assert.equal(s1.mult, 2);
  assert.equal(claimSignIn(save, false, now).ok, false, '同日不可重复签到');

  // 3) 聚宝盆离线挂机双倍领取
  save.idle.lastClaimAt = now - 60 * 60 * 1000;
  const st = getIdleTreasuryStatus(save, now);
  assert.equal(st.ready, true);
  assert.ok(st.coins > 500);
  const idleClaim = claimIdleTreasury(save, true, now, seeded(13));
  assert.equal(idleClaim.ok, true);
  assert.equal(idleClaim.coins, st.coins * 2);

  // 4) 首充豪礼 + 免广告月卡 VIP + 封神战令发货与收益统计
  const fc = fulfillPurchase(save, 'first_charge_6', now);
  assert.equal(fc.ok, true);
  assert.equal(save.firstCharged, true);
  assert.equal(save.goldFrame, true);
  assert.ok(save.weapons.huojianqiang.level >= 3);
  assert.equal(fulfillPurchase(save, 'first_charge_6', now).ok, false, '首充不可重复购买');

  const vipBuy = fulfillPurchase(save, 'vip_adfree_18', now);
  assert.equal(vipBuy.ok, true);
  assert.equal(isVipActive(save, now), true);
  assert.equal(claimVipDaily(save, now).ok, true);

  fulfillPurchase(save, 'battle_pass_30', now);
  trackQuestProgress(save, 'battle_play', 1, now);
  const qRes = claimQuest(save, 'q_play', now);
  assert.equal(qRes.ok, true);
  assert.equal(claimBattlePassTier(save, 1, 'free').ok, true);
  assert.equal(claimBattlePassTier(save, 1, 'gold').ok, true);

  recordAdEvent(save, 'battle_triple', true, 'rewarded');
  const rev = getRevenueSummary(save);
  assert.equal(rev.adCompletions, 1);
  assert.equal(rev.iapOrders, 3);
  assert.ok(rev.iapGrossCny >= 54);

  // 5) 战局天赐仙桃与绝境天兵救援
  const engine = new BattleEngine({ rng: seeded(14), enemyAIEnabled: false, save });
  const spBefore = engine.sides.player.spirit;
  assert.equal(engine.grantBonusSpirit('player', 25).ok, true);
  assert.ok(engine.sides.player.spirit > spBefore);

  engine.sides.player.hp = Math.round(engine.sides.player.maxHp * 0.25);
  engine.step(0.05);
  assert.equal(engine.crisisRescueAvailable, true);
  const rescueRes = engine.triggerCrisisRescue();
  assert.equal(rescueRes.ok, true);
  assert.ok(engine.sides.player.hp > engine.sides.player.maxHp * 0.5);
  assert.ok(engine.units.some((u) => u.side === 'player' && u.isHero), '绝境救援应立即急召神将出阵');
});
