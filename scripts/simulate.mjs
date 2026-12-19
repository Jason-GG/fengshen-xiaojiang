// 《斩光 · SLASH DRIFT》无头多局平衡性与稳定性模拟
import assert from 'node:assert/strict';
import { SlashEngine, createDefaultSave } from '../src/engine.js';
import { BLADE_STYLES } from '../src/config.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const runs = Number(process.argv[2] || 18);
let totalWaves = 0;
let totalKills = 0;
let totalParries = 0;
let totalScore = 0;
let maxWaveReached = 0;

for (let i = 1; i <= runs; i++) {
  const blade = BLADE_STYLES[(i - 1) % BLADE_STYLES.length].id;
  const save = createDefaultSave();
  const eng = new SlashEngine({ height: 844, bladeId: blade, save, rng: seeded(i * 7919 + 42) });

  const dt = 0.04;
  let botCooldown = 0;
  let guard = 0;
  while (eng.state !== 'gameover' && eng.state !== 'victory' && guard < 6000) {
    botCooldown -= dt;
    if (botCooldown <= 0) {
      eng.stepBot(dt);
      botCooldown = 0.42;
    }
    eng.step(dt);
    eng.drainEvents();
    guard++;
  }

  assert.ok(Number.isFinite(eng.score) && eng.score > 0, `第 ${i} 局应产生有效得分`);
  assert.ok(eng.kills > 0, `第 ${i} 局应产生有效斩杀`);
  totalWaves += eng.wave;
  totalKills += eng.kills;
  totalParries += eng.parries;
  totalScore += eng.score;
  if (eng.wave > maxWaveReached) maxWaveReached = eng.wave;
}

console.log(`=== 斩光 SLASH DRIFT · 无头平衡性模拟（共 ${runs} 局）===`);
console.log(`场均推进波次: ${(totalWaves / runs).toFixed(1)}（最高第 ${maxWaveReached} 波）`);
console.log(`场均斩杀敌机: ${(totalKills / runs).toFixed(1)}`);
console.log(`场均弹反次数: ${(totalParries / runs).toFixed(1)}`);
console.log(`场均综合得分: ${Math.round(totalScore / runs).toLocaleString()}`);

assert.ok(totalWaves / runs >= 2.0, '简易机器人平均应能爽快推进至第 2 波以上');
console.log('无头平衡性与稳定性模拟检查通过！');
