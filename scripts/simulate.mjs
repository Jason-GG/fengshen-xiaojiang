// 用贪心机器人模拟通关，验证《封神小将》关卡可解性与星级阈值（仅用于开发调参）
import {
  makeTile,
  generateGrid,
  findRuns,
  planMatches,
  expandSpecials,
  collapseGrid,
  reshuffleTypes,
  rainbowClearSet,
  keyOf,
  rowOf,
  colOf,
} from '../src/board.js';
import { N, LEVELS } from '../src/config.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function cloneGrid(grid) {
  return grid.map((row) => row.map((t) => (t ? { type: t.type, special: t.special } : null)));
}

// 在副本上完整结算一次交换，返回逐花色消除数与得分
function resolveWithCounts(grid, r1, c1, r2, c2, ctx) {
  const g = cloneGrid(grid);
  const a = g[r1][c1];
  const b = g[r2][c2];
  let initial = null;
  let pivot = keyOf(r2, c2);
  if (a.special === 'rainbow' || b.special === 'rainbow') {
    initial = rainbowClearSet(g, r1, c1, r2, c2);
    pivot = -1;
  } else {
    g[r1][c1] = b;
    g[r2][c2] = a;
    if (findRuns(g).length === 0) return { ok: false };
  }
  const counts = new Array(6).fill(0);
  let cleared = 0;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let pending = initial;
  let specialsMade = 0;
  while (true) {
    const spawns = [];
    let clearSet;
    if (pending) {
      clearSet = expandSpecials(g, pending);
      pending = null;
    } else {
      const groups = planMatches(g, pivot);
      if (!groups.length) break;
      const init = new Set();
      for (const grp of groups) {
        for (const k of grp.clear) init.add(k);
        if (grp.spawn) spawns.push(grp.spawn);
      }
      clearSet = expandSpecials(g, init);
      for (const s of spawns) clearSet.delete(s.k);
    }
    combo++;
    bestCombo = Math.max(bestCombo, combo);
    for (const k of clearSet) {
      const t = g[rowOf(k)][colOf(k)];
      if (!t) continue;
      cleared++;
      if (t.type >= 0) counts[t.type]++;
      score += 20 * combo;
      g[rowOf(k)][colOf(k)] = null;
    }
    for (const s of spawns) {
      const t = g[rowOf(s.k)][colOf(s.k)];
      if (t) {
        t.special = s.kind;
        t.type = s.kind === 'rainbow' ? -1 : s.type;
      }
      score += 30;
      specialsMade++;
    }
    collapseGrid(g, ctx.rand, ctx.typeCount, (t, sp) => ({ type: t, special: sp }));
    pivot = -1;
  }
  return { ok: true, counts, cleared, score, combo: bestCombo, grid: g, specialsMade };
}

function play(levelIndex, seed) {
  const level = LEVELS[levelIndex];
  const rand = seeded(seed * 7919 + levelIndex * 104729 + 13);
  const ctx = { rand, typeCount: level.typeCount };
  let grid = generateGrid(level.typeCount, rand, makeTile).map((row) =>
    row.map((t) => ({ type: t.type, special: t.special }))
  );
  const got = level.targets.map(() => 0);
  const isDone = () => level.targets.every((t, i) => got[i] >= t.need);
  let score = 0;
  let moves = level.moves;
  let shuffles = 0;

  while (moves > 0 && !isDone()) {
    let best = null;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const pairs = [];
        if (c < N - 1) pairs.push([r, c, r, c + 1]);
        if (r < N - 1) pairs.push([r, c, r + 1, c]);
        for (const mv of pairs) {
          const sim = resolveWithCounts(grid, ...mv, ctx);
          if (!sim.ok) continue;
          let value = 0;
          for (let i = 0; i < level.targets.length; i++) {
            const t = level.targets[i];
            const useful = Math.max(0, Math.min(t.need, got[i] + sim.counts[t.type]) - got[i]);
            const raw = sim.counts[t.type];
            value += useful * 12 + (raw - useful) * 2;
          }
          value += sim.cleared * 0.6 + Math.min(sim.combo, 4) * 3 + sim.score / 300;
          if (sim.specialsMade > 0) value += 2;
          if (!best || value > best.value) best = { value, mv, sim };
        }
      }
    }
    if (!best) {
      reshuffleTypes(grid, level.typeCount, rand);
      shuffles++;
      if (shuffles > 30) break;
      continue;
    }
    const res = best.sim;
    grid = res.grid;
    score += res.score;
    moves--;
    for (let i = 0; i < level.targets.length; i++) {
      got[i] = Math.min(level.targets[i].need, got[i] + res.counts[level.targets[i].type]);
    }
  }
  const win = isDone();
  const stars = win ? 1 + (score >= level.s2 ? 1 : 0) + (score >= level.s3 ? 1 : 0) : 0;
  return { win, score, stars, movesLeft: moves };
}

const runs = Number(process.argv[2] || 60);
console.log(`每人模拟 ${runs} 局（贪心机器人）`);
for (let i = 0; i < LEVELS.length; i++) {
  let wins = 0;
  let winScore = 0;
  let bestScore = 0;
  const stars = [0, 0, 0, 0];
  for (let s = 1; s <= runs; s++) {
    const r = play(i, s);
    if (r.win) {
      wins++;
      winScore += r.score;
      stars[r.stars]++;
      bestScore = Math.max(bestScore, r.score);
    }
  }
  const lv = LEVELS[i];
  console.log(
    `L${String(i + 1).padStart(2)} ${lv.title}  胜率 ${((wins / runs) * 100).toFixed(0).padStart(3)}%  通关均分 ${wins ? (winScore / wins).toFixed(0) : '-'}  最高 ${bestScore}  星数分布 3★${stars[3]} 2★${stars[2]} 1★${stars[1]}  (阈值 s2=${lv.s2}, s3=${lv.s3})`
  );
}
