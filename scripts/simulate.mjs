// 封神小将 3.0 · 无头战斗平衡性模拟（双模式：Boss 闯关 + 1v1 演武排位）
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
let totalUlts = 0;
let totalMerges = 0;
let totalWeaponProcs = 0;
let totalBlessings = 0;

for (let i = 1; i <= runs; i++) {
  const rng = seeded(i * 9973 + 17);
  const save = createDefaultSave();
  const mode = i % 2 === 0 ? 'campaign' : 'arena';
  const engine = new BattleEngine({ save, rng, mode, enemyAIEnabled: true });

  const dt = 0.05;
  let guard = 0;
  while (!engine.winner && guard < 12000) {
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
  totalUlts += engine.sides.player.stats.ultimatesCast + engine.sides.enemy.stats.ultimatesCast;
  totalMerges += engine.sides.player.stats.merges + engine.sides.enemy.stats.merges;
  totalWeaponProcs += engine.sides.player.stats.weaponProcs + engine.sides.enemy.stats.weaponProcs;
  totalBlessings += engine.sides.player.stats.blessingsPicked;
}

const avgDur = totalDur / runs;
const pWinRate = ((playerWins / runs) * 100).toFixed(1);
console.log(`=== 封神小将 3.0 · 无头战斗模拟（共 ${runs} 局）===`);
console.log(`玩家 AI 胜率: ${pWinRate}% (${playerWins} 胜 / ${enemyWins} 负，超时 ${timeouts} 局)`);
console.log(`平均战局时长: ${avgDur.toFixed(1)} 秒`);
console.log(`场均封神奥义: ${(totalUlts / runs).toFixed(1)} 次`);
console.log(`场均神兵特技: ${(totalWeaponProcs / runs).toFixed(1)} 次`);
console.log(`场均升星合成: ${(totalMerges / runs).toFixed(1)} 次`);
console.log(`场均天命三选一: ${(totalBlessings / runs).toFixed(1)} 次`);

assert.ok(avgDur >= 25 && avgDur <= 160, `平均对局时长应爽快紧凑（实测 ${avgDur.toFixed(1)}s）`);
assert.ok(totalUlts > 0, '模拟中应高频释放封神奥义大招');
assert.ok(totalBlessings > 0, '模拟中应触发封神天命肉鸽三选一');
console.log('3.0 无头战斗模拟平衡性与稳定性检查通过！');
