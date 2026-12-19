// 《理想之城 · POCKET MAYOR》无头 AI 市长长期平衡性与稳定性模拟（覆盖全部 3 张地图）
import assert from 'node:assert/strict';
import { CityEngine } from '../src/engine.js';
import { MAPS } from '../src/config.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const daysPerRun = Number(process.argv[2] || 120);
let totalPop = 0;
let totalHappy = 0;
let totalTier = 0;
let totalCash = 0;
const runs = [];

for (let r = 0; r < MAPS.length * 2; r++) {
  const map = MAPS[r % MAPS.length];
  const eng = new CityEngine({ mapId: map.id, rng: seeded((r + 1) * 9973 + 17) });

  for (let d = 0; d < daysPerRun; d++) {
    eng.stepBot();
    eng.stepBot();
    eng._advanceDay();
    eng.drainEvents();
    assert.ok(Number.isFinite(eng.cash), `资金不应出现 NaN/Infinity（${map.id} 第 ${d} 天）`);
    assert.ok(Number.isFinite(eng.stats.population), '人口应保持有限数值');
    assert.ok(eng.stats.happiness >= 10 && eng.stats.happiness <= 100, '幸福度应处于 10~100 合理区间');
  }

  runs.push({
    map: map.name,
    pop: eng.stats.population,
    happy: eng.stats.happiness,
    tier: eng.mayorTier,
    cash: Math.round(eng.cash),
    net: eng.stats.netIncome,
    built: eng.totalBuilt,
  });
  totalPop += eng.stats.population;
  totalHappy += eng.stats.happiness;
  totalTier += eng.mayorTier;
  totalCash += eng.cash;
}

const n = runs.length;
console.log(`=== 理想之城 POCKET MAYOR · 无头 AI 市长模拟（${n} 座城市 × ${daysPerRun} 天）===`);
for (const r of runs) {
  console.log(
    `  [${r.map}] 人口 ${r.pop} · 幸福 ${r.happy}% · 市长 Lv.${r.tier} · 财政 $${r.cash} (${r.net >= 0 ? '+' : ''}$${r.net}/日) · 兴建 ${r.built} 处`
  );
}
console.log(
  `均值：人口 ${Math.round(totalPop / n)} · 幸福 ${(totalHappy / n).toFixed(1)}% · 市长 Lv.${(totalTier / n).toFixed(1)} · 财政 $${Math.round(totalCash / n)}`
);

assert.ok(totalPop / n >= 260, 'AI 市长 120 天场均人口应稳步突破 260');
assert.ok(totalHappy / n >= 70, 'AI 市长 120 天场均幸福度应保持 >= 70%');
assert.ok(totalTier / n >= 2.5, 'AI 市长应稳定晋升至繁华都市及以上');
console.log('无头城市经济平衡性与稳定性模拟检查通过！');
