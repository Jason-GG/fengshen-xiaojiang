// 封神小将 3.0 · 封神无双 单元测试（Node 内置 node:test）
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GRID_COLS,
  GRID_ROWS,
  BASE_SPIRIT_REGEN,
  SUMMON_COSTS,
  TROOPS,
  HEROES,
  LEGENDARY_WEAPONS,
  DIVINE_ARTS,
  getTroopTierByCopies,
} from '../src/config.js';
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
} from '../src/meta.js';
import {
  FACTION_BONDS,
  ROGUELIKE_BLESSINGS,
  computeActiveBonds,
  computeFormationLinks,
  rollBlessingChoices,
} from '../src/roguelike.js';
import { CAMPAIGN_CHAPTERS, getChapterByIndex } from '../src/campaigns.js';
import { BattleEngine } from '../src/battle.js';
import {
  rollGachaPull,
  claimSignIn,
  getIdleTreasuryStatus,
  claimIdleTreasury,
  claimQuest,
  fulfillPurchase,
  isVipActive,
  computeCombatPower,
  trackQuestProgress,
  claimBattlePassTier,
} from '../src/monetization.js';

function makeRng(seed = 202612) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('3.0 配置完整：5×3 全开放战术阵地、畅快灵力、12位奥义封神武将、6大羁绊与12项天命肉鸽', () => {
  assert.equal(GRID_COLS, 5);
  assert.equal(GRID_ROWS, 3);
  assert.ok(BASE_SPIRIT_REGEN >= 2.0);
  assert.deepEqual(SUMMON_COSTS, [6, 7, 8, 9, 10, 12]);
  assert.equal(TROOPS.length, 4);
  assert.equal(HEROES.length, 12);
  assert.equal(LEGENDARY_WEAPONS.length, 12);
  assert.equal(DIVINE_ARTS.length, 10);
  assert.equal(FACTION_BONDS.length, 6);
  assert.equal(ROGUELIKE_BLESSINGS.length, 12);
  assert.equal(CAMPAIGN_CHAPTERS.length, 5);
  for (const h of HEROES) {
    assert.ok(h.ultName && h.ultType && h.faction, `${h.name} 应配置专属奥义与阵营`);
  }
  assert.equal(getTroopTierByCopies(1), 1);
  assert.equal(getTroopTierByCopies(2), 2);
  assert.equal(getTroopTierByCopies(4), 3);
  assert.equal(getTroopTierByCopies(7), 4);
  assert.equal(getTroopTierByCopies(11), 5);
});

test('5×3 阵地直接招将、轻点智能上阵、一键合成升星、棋盘移位互换与撤回备战', () => {
  const b = new BattleEngine({ rng: makeRng(101), enemyAIEnabled: false, mode: 'campaign' });
  const p = b.sides.player;

  // (2,2) 为封神主营火坛，不可覆盖；其余 14 格全开放
  assert.equal(p.grid[2][2].isCampfire, true);
  assert.equal(b.dropTrayItem('player', 0, 2, 2).ok, false);

  // 开局手牌直接包含完整封神武将与四兵种
  assert.equal(p.tray[0].kind, 'hero');
  const heroId = p.tray[0].heroId;

  // 一键智能上阵武将 -> 自动立即出阵并激活奥义条
  const d0 = b.smartDeployTray('player', 0);
  assert.equal(d0.ok, true);
  assert.ok(p.heroUlts[heroId], '武将上阵后应自动激活专属奥义槽');
  assert.ok(b.units.some((u) => u.side === 'player' && u.isHero && u.heroId === heroId));

  // 放置盾兵至 (0,0) 与弓兵至 (1,0) -> 激活「盾护连射」邻格共鸣连线
  assert.equal(b.dropTrayItem('player', 1, 0, 0).ok, true); // shield
  assert.equal(b.dropTrayItem('player', 2, 1, 0).ok, true); // archer
  assert.ok(
    p.formationLinks.some((l) => l.kind === 'guard_archer'),
    '盾前弓后应激活【盾护连射】发光邻格共鸣'
  );

  // 放入重复盾兵并测试一键合成升星
  p.tray[1] = { kind: 'troop', troopId: 'shield', copies: 1, level: 1 };
  const merged = b.autoMergeAll('player');
  assert.equal(merged.ok, true);
  assert.equal(p.grid[0][0].copies, 2);
  assert.equal(p.grid[0][0].level, 2);

  // 棋盘移位与撤回手牌
  assert.equal(b.moveBoardItem('player', 0, 0, 0, 1).ok, true);
  assert.equal(p.grid[0][1].copies, 2);
  assert.equal(b.benchBoardItem('player', 0, 1, 1).ok, true);
  assert.equal(p.tray[1].copies, 2);
});

test('封神阵营羁绊实时生效：李氏神威、阐教金仙、巾帼仙姿与邻格同门共鸣', () => {
  const b = new BattleEngine({ rng: makeRng(202), enemyAIEnabled: false, mode: 'arena' });
  const p = b.sides.player;
  p.tray = [
    { kind: 'hero', heroId: 'nezha', copies: 1, level: 1 },
    { kind: 'hero', heroId: 'jinzha', copies: 1, level: 1 },
    { kind: 'hero', heroId: 'muzha', copies: 1, level: 1 },
    { kind: 'hero', heroId: 'jiangziya', copies: 1, level: 1 },
    { kind: 'hero', heroId: 'yangjian', copies: 1, level: 1 },
  ];
  assert.equal(b.dropTrayItem('player', 0, 1, 1).ok, true);
  assert.equal(b.dropTrayItem('player', 1, 1, 2).ok, true);
  assert.equal(b.dropTrayItem('player', 2, 1, 3).ok, true);
  assert.equal(b.getBondTier('player', 'lishi'), 2, '哪吒+金吒+木吒应激活【李氏神威】3人满阶羁绊');
  assert.ok(
    p.formationLinks.some((l) => l.kind === 'faction_sync'),
    '同门李氏相邻摆放应激活【同门共鸣】发光连线'
  );

  // 阐教 2 人羁绊
  assert.equal(b.dropTrayItem('player', 3, 2, 0).ok, true);
  assert.equal(b.dropTrayItem('player', 4, 2, 1).ok, true);
  assert.equal(b.getBondTier('player', 'chanjiao'), 1);

  const bonds = computeActiveBonds(p.grid);
  assert.ok(bonds[0].activeTier >= 1);
  const { links } = computeFormationLinks(p.grid, 'player');
  assert.ok(links.length >= 2);
});

test('武将主动奥义大招、拖拽瞄准主动神通与肉鸽「封神天命 · 三选一」系统', () => {
  const b = new BattleEngine({ rng: makeRng(303), enemyAIEnabled: false, mode: 'campaign' });
  const p = b.sides.player;

  // 部署哪吒并充满怒气释放【九龙神火罩】
  assert.equal(b.smartDeployTray('player', 0).ok, true);
  const heroId = Object.keys(p.heroUlts)[0];
  p.heroUlts[heroId].rage = 100;
  p.heroUlts[heroId].ready = true;
  const enemyHpBefore = b.sides.enemy.hp;
  const ultRes = b.castHeroUltimate('player', heroId);
  assert.equal(ultRes.ok, true);
  assert.equal(p.heroUlts[heroId].rage, 0);
  assert.equal(p.stats.ultimatesCast, 1);
  assert.ok(b.sides.enemy.hp < enemyHpBefore, '奥义大招应可重创敌方主营/Boss');

  // 拖拽瞄准主动神通
  p.activeArts[0].cooldown = 0;
  const artRes = b.castDivineArt('player', p.activeArts[0].artId, 240, 80);
  assert.equal(artRes.ok, true);
  assert.equal(p.stats.spellsCast, 1);

  // 三选一肉鸽抽取与即时生效（灵泉涌动 +18 灵力且召唤减费）
  const choices = rollBlessingChoices([], makeRng(7));
  assert.equal(choices.length, 3);
  const costBefore = b.getSummonCost('player');
  const pick = b.chooseBlessing('spirit_surge', 'player');
  assert.equal(pick.ok, true);
  assert.ok(b.hasBlessing('player', 'spirit_surge'));
  assert.ok(b.getSummonCost('player') <= costBefore);
});

test('中央封神灵坛争夺、Boss 预警红圈技能、55秒天劫狂暴与完整战斗决胜', () => {
  const ch = getChapterByIndex(0);
  const b = new BattleEngine({ rng: makeRng(404), enemyAIEnabled: true, mode: 'campaign', chapter: ch });
  assert.equal(b.sides.enemy.maxHp, ch.bossHp);

  let bossWarnSeen = false;
  let altarSeen = false;
  let guard = 0;
  while (!b.winner && guard < 3600) {
    b.stepAI('player', 0.05);
    b.step(0.05);
    for (const ev of b.drainEvents()) {
      if (ev.type === 'bossWarn') bossWarnSeen = true;
      if (ev.type === 'altarCapture') altarSeen = true;
    }
    guard++;
  }
  assert.ok(b.winner === 'player' || b.winner === 'enemy', '对局应在合理时间内决出胜负');
  assert.ok(bossWarnSeen, 'Boss 闯关应触发预警红圈技能');
  assert.ok(b.sides.player.stats.ultimatesCast > 0, '实战中应触发多次封神奥义大招');
  assert.ok(b.sides.player.stats.blessingsPicked > 0, '实战中应触发封神天命肉鸽三选一');
  assert.ok(altarSeen || Math.abs(b.altarControl) > 0, '战场应发生中央封神灵坛争夺');
});

test('装备库养成、闯关章节首通推进与商业化变现系统全链路通过', () => {
  const save = normalizeSave(createDefaultSave());
  const ch = getChapterByIndex(0);
  const rewards = computeBattleRewards(true, save, makeRng(55));
  rewards.chapter = ch;
  const gained = applyBattleRewards(save, rewards, 2);
  assert.ok(gained > 0);
  assert.ok(save.clearedChapters.includes(ch.id), '首通章节应记入已通关列表');
  assert.equal(save.campaignChapter, 1, '首通第一章后应自动解锁第二章');

  save.weapons.huojianqiang.frags = 6;
  assert.equal(upgradeWeapon(save, 'huojianqiang').ok, true);
  assert.equal(equipWeaponToHero(save, 'nezha', 'huojianqiang').ok, true);

  const preview = previewRecycle(save, ['common']);
  if (preview.totalItems > 0) {
    const rec = recycleWeapons(save, ['common']);
    assert.ok(rec.gainedCoins > 0);
  }

  const offers = rollShopOffers(save, makeRng(88));
  assert.equal(offers.length, 3);
  save.coins += 200;
  assert.equal(buyShopOffer(save, offers[1]).ok, true);

  // 商业化闭环校验
  assert.ok(computeCombatPower(save) > 0);
  const g1 = rollGachaPull(save, 1, true, makeRng(91));
  assert.equal(g1.ok, true);
  assert.equal(claimSignIn(save, true).ok, true);
  save.idle.lastClaimAt = Date.now() - 3600 * 1000;
  assert.ok(getIdleTreasuryStatus(save).coins > 0);
  assert.equal(claimIdleTreasury(save, true).ok, true);
  trackQuestProgress(save, 'battle_play', 1);
  assert.equal(claimQuest(save, 'q_play').ok, true);
  assert.equal(fulfillPurchase(save, 'vip_adfree_18').ok, true);
  assert.equal(isVipActive(save), true);
  assert.equal(claimBattlePassTier(save, 1, false).ok, true);
});
