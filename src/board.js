// 纯逻辑棋盘模块：不依赖 DOM / Canvas，可在 Node 中直接测试
import { N } from './config.js';

let nextTileId = 1;

export function makeTile(type, special = null) {
  return {
    id: nextTileId++,
    type,
    special, // null | 'h' | 'v' | 'bomb' | 'rainbow'
    ix: 0, // 视觉列坐标（以格子为单位，可为小数，用于补间动画）
    iy: 0, // 视觉行坐标
    scale: 1,
    alpha: 1,
    rot: 0,
    glow: 0,
  };
}

export function resetTileIds() {
  nextTileId = 1;
}

export function keyOf(r, c) {
  return r * N + c;
}
export function rowOf(k) {
  return (k / N) | 0;
}
export function colOf(k) {
  return k % N;
}

export function randInt(rand, n) {
  return Math.floor(rand() * n);
}

// 找出所有横/竖 >= 3 的同色连线
export function findRuns(grid) {
  const runs = [];
  for (let r = 0; r < N; r++) {
    let c = 0;
    while (c < N) {
      const tile = grid[r][c];
      if (!tile || tile.type < 0 || tile.special === 'rainbow') {
        c++;
        continue;
      }
      const t = tile.type;
      let j = c + 1;
      while (j < N) {
        const o = grid[r][j];
        if (!o || o.type !== t || o.special === 'rainbow') break;
        j++;
      }
      if (j - c >= 3) {
        const cells = [];
        for (let x = c; x < j; x++) cells.push(r * N + x);
        runs.push({ dir: 'h', type: t, len: j - c, cells, row: r, col: c });
      }
      c = j;
    }
  }
  for (let c = 0; c < N; c++) {
    let r = 0;
    while (r < N) {
      const tile = grid[r][c];
      if (!tile || tile.type < 0 || tile.special === 'rainbow') {
        r++;
        continue;
      }
      const t = tile.type;
      let j = r + 1;
      while (j < N) {
        const o = grid[j][c];
        if (!o || o.type !== t || o.special === 'rainbow') break;
        j++;
      }
      if (j - r >= 3) {
        const cells = [];
        for (let x = r; x < j; x++) cells.push(x * N + c);
        runs.push({ dir: 'v', type: t, len: j - r, cells, row: r, col: c });
      }
      r = j;
    }
  }
  return runs;
}

// 根据连线计算本轮消除计划：每个连通块生成至多一个特殊灵物
export function planMatches(grid, pivotKey = -1) {
  const runs = findRuns(grid);
  if (!runs.length) return [];
  const matched = new Set();
  for (const run of runs) for (const k of run.cells) matched.add(k);

  const seen = new Set();
  const groups = [];
  for (const start of matched) {
    if (seen.has(start)) continue;
    const comp = new Set([start]);
    seen.add(start);
    const stack = [start];
    while (stack.length) {
      const k = stack.pop();
      const r = rowOf(k);
      const c = colOf(k);
      const neigh = [];
      if (r > 0) neigh.push(k - N);
      if (r < N - 1) neigh.push(k + N);
      if (c > 0) neigh.push(k - 1);
      if (c < N - 1) neigh.push(k + 1);
      for (const nk of neigh) {
        if (matched.has(nk) && !seen.has(nk)) {
          seen.add(nk);
          comp.add(nk);
          stack.push(nk);
        }
      }
    }
    const compRuns = runs.filter((run) => run.cells.some((k) => comp.has(k)));
    let spawn = null;

    const five = compRuns.filter((r) => r.len >= 5).sort((a, b) => b.len - a.len)[0];
    if (five) {
      const pos = five.cells.includes(pivotKey) ? pivotKey : five.cells[Math.floor(five.len / 2)];
      spawn = { k: pos, kind: 'rainbow', type: -1 };
    } else {
      const dirs = new Map();
      for (const run of compRuns) {
        for (const k of run.cells) {
          const d = dirs.get(k) || { h: false, v: false };
          d[run.dir] = true;
          dirs.set(k, d);
        }
      }
      const crosses = [...comp].filter((k) => {
        const d = dirs.get(k);
        return d && d.h && d.v;
      });
      if (crosses.length) {
        const pos = crosses.includes(pivotKey) ? pivotKey : crosses[Math.floor(crosses.length / 2)];
        spawn = { k: pos, kind: 'bomb', type: grid[rowOf(pos)][colOf(pos)].type };
      } else {
        const four = compRuns.find((r) => r.len === 4);
        if (four) {
          const pos = four.cells.includes(pivotKey) ? pivotKey : four.cells[Math.floor(four.len / 2)];
          spawn = {
            k: pos,
            kind: four.dir === 'h' ? 'h' : 'v',
            type: grid[rowOf(pos)][colOf(pos)].type,
          };
        }
      }
    }

    const clear = new Set(comp);
    if (spawn) clear.delete(spawn.k);
    groups.push({ cells: comp, clear, spawn });
  }
  return groups;
}

// 递归展开特殊灵物的影响范围（横/竖/炸弹/连锁）
export function expandSpecials(grid, keys) {
  const result = new Set();
  const queue = [];
  for (const k of keys) {
    const r = rowOf(k);
    const c = colOf(k);
    if (grid[r][c] && !result.has(k)) {
      result.add(k);
      queue.push(k);
    }
  }
  while (queue.length) {
    const k = queue.pop();
    const r = rowOf(k);
    const c = colOf(k);
    const tile = grid[r][c];
    if (!tile || !tile.special || tile.special === 'rainbow') continue;
    const affected = [];
    if (tile.special === 'h') {
      for (let cc = 0; cc < N; cc++) affected.push(r * N + cc);
    } else if (tile.special === 'v') {
      for (let rr = 0; rr < N; rr++) affected.push(rr * N + c);
    } else if (tile.special === 'bomb') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < N && nc >= 0 && nc < N) affected.push(nr * N + nc);
        }
      }
    }
    for (const nk of affected) {
      if (!result.has(nk) && grid[rowOf(nk)][colOf(nk)]) {
        result.add(nk);
        queue.push(nk);
      }
    }
  }
  return result;
}

// 是否存在可消除的交换；返回第一步可行交换
export function findValidMove(grid) {
  let rainbowMove = null;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const pairs = [];
      if (c < N - 1) pairs.push([r, c + 1]);
      if (r < N - 1) pairs.push([r + 1, c]);
      for (const [nr, nc] of pairs) {
        const a = grid[r][c];
        const b = grid[nr][nc];
        if (!a || !b) continue;
        if (a.special === 'rainbow' || b.special === 'rainbow') {
          if (!rainbowMove) rainbowMove = { a: [r, c], b: [nr, nc], kind: 'rainbow' };
          continue;
        }
        grid[r][c] = b;
        grid[nr][nc] = a;
        const ok = findRuns(grid).length > 0;
        grid[r][c] = a;
        grid[nr][nc] = b;
        if (ok) return { a: [r, c], b: [nr, nc], kind: 'match' };
      }
    }
  }
  return rainbowMove;
}

// 交换两个相邻格（原地修改），返回是否产生连线
export function swapAndCheck(grid, r1, c1, r2, c2) {
  const a = grid[r1][c1];
  const b = grid[r2][c2];
  grid[r1][c1] = b;
  grid[r2][c2] = a;
  return findRuns(grid).length > 0;
}

// 生成一个无初始连线、且至少有一步可走的棋盘
export function generateGrid(typeCount, rand = Math.random, make = makeTile) {
  for (let tries = 0; tries < 400; tries++) {
    const grid = Array.from({ length: N }, () => Array(N).fill(null));
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        let t = 0;
        for (let guard = 0; guard < 50; guard++) {
          t = randInt(rand, typeCount);
          const hBad =
            c >= 2 && grid[r][c - 1].type === t && grid[r][c - 2].type === t;
          const vBad =
            r >= 2 && grid[r - 1][c].type === t && grid[r - 2][c].type === t;
          if (!hBad && !vBad) break;
        }
        grid[r][c] = make(t, null);
      }
    }
    if (findRuns(grid).length === 0 && findValidMove(grid)) return grid;
  }
  throw new Error('无法生成棋盘');
}

// 重排：保留特殊灵物位置，只打乱普通灵物的花色
export function reshuffleTypes(grid, typeCount, rand = Math.random) {
  const plain = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const tile = grid[r][c];
      if (tile && tile.special === null) plain.push(tile);
    }
  }
  if (plain.length === 0) return false;
  const tryAssign = (types) => {
    for (let i = 0; i < plain.length; i++) plain[i].type = types[i];
    return findRuns(grid).length === 0 && !!findValidMove(grid);
  };
  for (let tries = 0; tries < 300; tries++) {
    // Fisher-Yates
    const types = plain.map((t) => t.type);
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    if (tryAssign(types)) return true;
  }
  for (let tries = 0; tries < 300; tries++) {
    const types = plain.map(() => randInt(rand, typeCount));
    if (tryAssign(types)) return true;
  }
  return false;
}

// 下落与补充：返回动画所需信息
export function collapseGrid(grid, rand = Math.random, typeCount = 6, make = makeTile) {
  const falls = [];
  const spawns = [];
  for (let c = 0; c < N; c++) {
    let write = N - 1;
    for (let r = N - 1; r >= 0; r--) {
      const tile = grid[r][c];
      if (tile) {
        if (r !== write) falls.push({ tile, fromR: r, toR: write, col: c });
        grid[r][c] = null;
        grid[write][c] = tile;
        write--;
      }
    }
    const empties = write + 1;
    for (let r = write; r >= 0; r--) {
      const tile = make(randInt(rand, typeCount), null);
      grid[r][c] = tile;
      spawns.push({ tile, row: r, col: c, startRow: r - empties, colEmpties: empties });
    }
  }
  return { falls, spawns };
}

// 七彩莲：与普通灵物交换时清除该花色全部灵物
export function rainbowClearSet(grid, r1, c1, r2, c2) {
  const a = grid[r1][c1];
  const b = grid[r2][c2];
  const set = new Set();
  const aRainbow = a.special === 'rainbow';
  const bRainbow = b.special === 'rainbow';
  if (aRainbow && bRainbow) {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) set.add(r * N + c);
    return set;
  }
  const rainbowKey = aRainbow ? r1 * N + c1 : r2 * N + c2;
  const other = aRainbow ? b : a;
  set.add(rainbowKey);
  if (other.type >= 0) {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const t = grid[r][c];
        if (t && t.type === other.type) set.add(r * N + c);
      }
    }
  }
  return set;
}
