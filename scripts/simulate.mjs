// 无头 AI 对战平衡性模拟（玩家 AI vs 敌方 AI），验证对局节奏、扩建、合体、神兵触发与零异常
import assert from 'node:assert/strict';
import { BattleEngine } from '../src/battle.js';
import { createDefaultSave } from '../src/meta.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const runs = Number(process.argv[2] || 20);
let playerWins = 0;
let enemyWins = 0;
let timeouts = 0;
let totalDur = 0;
let totalFusions = 0;
let totalExpansions = 0;
let totalMerges = 0;
let totalWeaponProcs = 0;

for (let i = 1; i <= runs; i++) {
  const rng = seeded(i * 9973 + 17);
  const save = createDefaultSave();
  const engine = new BattleEngine({ save, rng, enemyAIEnabled: true });

  const dt = 0.05;
  let guard = 0;
  while (!engine.winner && guard < 20000) {
    engine.stepAI('player', dt);
    engine.step(dt);
    engine.drainEvents();
    guard++;
  }

  assert.ok(engine.winner === 'player' || engine.winner === 'enemy', `第 ${i} 局应正常决出胜负`);
  if (engine.winner === 'player') playerWins++;
  else enemyWins++;
  if (engine.timeLeft <= 0) timeouts++;

  totalDur += engine.elapsed;
  totalFusions += engine.sides.player.stats.fusions + engine.sides.enemy.stats.fusions;
  totalExpansions += engine.sides.player.stats.expansions + engine.sides.enemy.stats.expansions;
  totalMerges += engine.sides.player.stats.merges + engine.sides.enemy.stats.merges;
  totalWeaponProcs += engine.sides.player.stats.weaponProcs + engine.sides.enemy.stats.weaponProcs;
}

const avgDur = totalDur / runs;
const pWinRate = ((playerWins / runs) * 100).toFixed(1);
console.log(`=== 封神小将 · 无头战斗模拟（共 ${runs} 局）===`);
console.log(`玩家 AI 胜率: ${pWinRate}% (${playerWins} 胜 / ${enemyWins} 负，超时 ${timeouts} 局)`);
console.log(`平均战局时长: ${avgDur.toFixed(1)} 秒`);
console.log(`场均阵地扩建: ${(totalExpansions / runs).toFixed(1)} 次`);
console.log(`场均兵营升阶: ${(totalMerges / runs).toFixed(1)} 次`);
console.log(`场均封神合体: ${(totalFusions / runs).toFixed(1)} 次`);
console.log(`场均神兵特技: ${(totalWeaponProcs / runs).toFixed(1)} 次`);

assert.ok(avgDur >= 25 && avgDur <= 420, `平均对局时长应合理（实测 ${avgDur.toFixed(1)}s）`);
assert.ok(totalFusions > 0, '模拟中应出现封神武将双字合体');
assert.ok(totalExpansions > 0, '模拟中应出现铁锹阵地扩建');
console.log('无头战斗模拟平衡性与稳定性检查通过！');
