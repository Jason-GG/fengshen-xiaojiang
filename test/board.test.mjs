import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeTile,
  generateGrid,
  findRuns,
  planMatches,
  expandSpecials,
  findValidMove,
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

function emptyGrid() {
  return Array.from({ length: N }, () =>
    Array.from({ length: N }, () => makeTile(0))
  );
}

function setTypes(grid, rows) {
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      grid[r][c] = makeTile(rows[r][c]);
    }
  }
}

test('生成棋盘无初始连线且必有可行步', () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const typeCount of [5, 6]) {
      const grid = generateGrid(typeCount, seeded(seed));
      assert.equal(findRuns(grid).length, 0);
      assert.ok(findValidMove(grid));
      for (const row of grid) for (const t of row) assert.ok(t.type >= 0 && t.type < typeCount);
    }
  }
});

// 无任何初始连线的底图：base[r][c] = (r + 2c) % 6
function baseGrid() {
  const rows = [];
  for (let r = 0; r < N; r++) {
    const row = [];
    for (let c = 0; c < N; c++) row.push((r + 2 * c) % 6);
    rows.push(row);
  }
  const grid = emptyGrid();
  setTypes(grid, rows);
  return grid;
}

function paintRow(grid, r, patch) {
  for (const [c, t] of Object.entries(patch)) grid[r][Number(c)].type = t;
}

test('横向三连、四连、五连分别生成普通消除/横排灵符/七彩莲', () => {
  // 三连：第 4 行 2..4 列设为 5
  let grid = baseGrid();
  paintRow(grid, 4, { 1: 4, 2: 5, 3: 5, 4: 5, 5: 0 });
  paintRow(grid, 3, { 2: 0, 3: 1, 4: 2 });
  paintRow(grid, 5, { 2: 2, 3: 3, 4: 4 });
  assert.deepEqual(findRuns(grid).map((r) => [r.dir, r.len]), [['h', 3]]);
  let groups = planMatches(grid, keyOf(4, 3));
  assert.equal(groups.length, 1);
  assert.equal(groups[0].spawn, null);
  assert.equal(groups[0].clear.size, 3);

  // 四连（横向）→ 横排灵符
  grid = baseGrid();
  paintRow(grid, 5, { 0: 0, 1: 3, 2: 3, 3: 3, 4: 3, 5: 0 });
  assert.deepEqual(findRuns(grid).map((r) => [r.dir, r.len]), [['h', 4]]);
  groups = planMatches(grid, keyOf(5, 3));
  assert.equal(groups.length, 1);
  assert.equal(groups[0].spawn.kind, 'h');
  assert.equal(groups[0].spawn.k, keyOf(5, 3));
  assert.equal(groups[0].clear.size, 3);

  // 五连 → 七彩莲
  grid = baseGrid();
  paintRow(grid, 6, { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 });
  assert.deepEqual(findRuns(grid).map((r) => [r.dir, r.len]), [['h', 5]]);
  groups = planMatches(grid, -1);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].spawn.kind, 'rainbow');
  assert.equal(groups[0].spawn.type, -1);
  assert.equal(groups[0].clear.size, 4);
});

test('L 形消除生成炸弹', () => {
  const grid = baseGrid();
  paintRow(grid, 2, { 2: 1, 3: 2, 4: 3 });
  paintRow(grid, 3, { 1: 0, 2: 4, 3: 4, 4: 4, 5: 0 });
  paintRow(grid, 4, { 2: 1, 3: 4, 4: 2 });
  paintRow(grid, 5, { 2: 1, 3: 4, 4: 1 });
  assert.deepEqual(findRuns(grid).map((r) => [r.dir, r.len]).sort(), [['h', 3], ['v', 3]]);
  const groups = planMatches(grid, keyOf(3, 3));
  assert.equal(groups.length, 1);
  assert.equal(groups[0].spawn.kind, 'bomb');
  assert.equal(groups[0].spawn.k, keyOf(3, 3));
  assert.equal(groups[0].clear.size, 4);
});

test('特殊灵物连锁展开：横排灵符触发竖排灵符', () => {
  const grid = emptyGrid();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) grid[r][c] = makeTile((r + c) % 6);
  grid[2][5] = makeTile(1, 'v');
  const keys = expandSpecials(grid, new Set([keyOf(2, 2)]));
  // 手写一个横排灵符来触发
  grid[2][2] = makeTile(0, 'h');
  const keys2 = expandSpecials(grid, new Set([keyOf(2, 2)]));
  assert.ok(keys2.size >= N + 1); // 整行 + 被触发的整列
  for (let r = 0; r < N; r++) assert.ok(keys2.has(keyOf(r, 5)));
  for (let c = 0; c < N; c++) assert.ok(keys2.has(keyOf(2, c)));
  assert.ok(keys.size >= 1);
});

test('下落补充保持每列填满且不丢原有灵物', () => {
  const grid = generateGrid(6, seeded(7));
  const rand = seeded(11);
  const before = new Map();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) before.set(grid[r][c], [r, c]);
  // 挖掉一些格子
  const holes = [[7, 0], [6, 0], [5, 0], [7, 1], [4, 3], [7, 3]];
  for (const [r, c] of holes) grid[r][c] = null;
  const { falls, spawns } = collapseGrid(grid, rand, 6);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) assert.ok(grid[r][c]);
  assert.ok(falls.length + spawns.length > 0);
  // 原有灵物仍在
  let found = 0;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (before.has(grid[r][c])) found++;
  assert.equal(found, N * N - holes.length);
  // 第 0 列应该补充 3 个
  assert.equal(spawns.filter((s) => s.col === 0).length, 3);
});

test('重排后无初始连线且有可行步', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const grid = generateGrid(6, seeded(seed));
    // 人为制造无可行步：先用重排验证一般情况
    assert.ok(reshuffleTypes(grid, 6, seeded(seed + 100)));
    assert.equal(findRuns(grid).length, 0);
    assert.ok(findValidMove(grid));
  }
});

test('七彩莲清除同色全部灵物', () => {
  const grid = generateGrid(6, seeded(42));
  const color = grid[0][0].type;
  grid[0][1] = makeTile(-1, 'rainbow');
  const set = rainbowClearSet(grid, 0, 1, 0, 0);
  let expected = 1 + grid.flat().filter((t) => t && t.type === color).length;
  // 上面第 0 列的两个都被算进去（原 (0,0) 已移走？未移走，仍然计入）
  assert.equal(set.size, expected);
  assert.ok(set.has(keyOf(0, 1)));
});

test('所有关卡目标花色都在 0..typeCount-1 内', () => {
  for (const lv of LEVELS) {
    for (const t of lv.targets) {
      assert.ok(t.type >= 0 && t.type < lv.typeCount, `${lv.title} 目标花色非法`);
      assert.ok(t.need > 0);
    }
    assert.ok(lv.moves > 0);
    assert.ok(lv.s2 < lv.s3);
  }
  assert.equal(LEVELS.length, 10);
});
