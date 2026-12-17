// 特殊灵物「生成」路径测试：四连生成灵符、五连生成七彩莲
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--allow-file-access-from-files'],
});
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
await page.goto('file://' + resolve('dist/web/index.html'));
await page.waitForTimeout(500);

async function setupBase() {
  await page.evaluate(() => window.__YUNSHAN__.startLevel(2)); // 第 3 关：6 种花色
  await page.waitForTimeout(1200);
  await page.waitForFunction(() => !window.__YUNSHAN__.busy);
}
async function dragCells(a, b) {
  const pts = await page.evaluate(
    ([ca, cb]) => {
      const g = window.__YUNSHAN__;
      const p1 = g.cellCenter(ca[0], ca[1]);
      const p2 = g.cellCenter(cb[0], cb[1]);
      const r = document.getElementById('game').getBoundingClientRect();
      const k = r.width / 480;
      return [r.left + p1.x * k, r.top + p1.y * k, r.left + p2.x * k, r.top + p2.y * k];
    },
    [a, b]
  );
  await page.mouse.move(pts[0], pts[1]);
  await page.mouse.down();
  await page.mouse.move((pts[0] + pts[2]) / 2, (pts[1] + pts[3]) / 2, { steps: 4 });
  await page.mouse.move(pts[2], pts[3], { steps: 6 });
  await page.mouse.up();
}
async function waitIdle() {
  await page.waitForFunction(
    () => {
      const g = window.__YUNSHAN__;
      return !g.busy && g.tweens.length === 0 && g.waits.length === 0;
    },
    null,
    { timeout: 20000 }
  );
  await page.waitForTimeout(80);
}

console.log('A. 横向四连 → 生成横排灵符');
await setupBase();
const a = await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  // 干净底图（无连线）
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const t = g.grid[r][c];
      t.type = (r + 2 * c) % 6;
      t.special = null;
      t.ix = c;
      t.iy = r;
      t.scale = 1;
      t.alpha = 1;
      t.rot = 0;
    }
  g.grid[4][3].type = 4;
  g.grid[5][0].type = 0;
  g.grid[5][1].type = 4;
  g.grid[5][2].type = 4;
  g.grid[5][3].type = 2;
  g.grid[5][4].type = 4;
  g.grid[5][5].type = 3;
  g.movesLeft = 20;
  g.score = 0;
  for (const tg of g.targets) tg.got = 0;
  return { score: g.score };
});
await dragCells([4, 3], [5, 3]);
await waitIdle();
let res = await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  const specials = [];
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const t = g.grid[r][c];
      if (t && t.special) specials.push({ r, c, type: t.type, special: t.special });
    }
  return { score: g.score, moves: g.movesLeft, overlay: g.overlay, specials, at: g.grid[5][3] && { type: g.grid[5][3].type, special: g.grid[5][3].special } };
});
console.log('   结果', res);
assert.equal(res.moves, 19);
assert.ok(res.score >= 100, '至少 3 消 60 + 生成灵符 40（+可能的连锁）');
assert.ok(res.specials.some((s) => s.special === 'h') || res.at?.special === 'h', '应生成横排灵符');
await page.screenshot({ path: 'screenshots/spawn-line.png' });

console.log('B. 横向五连 → 生成七彩莲');
await setupBase();
await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const t = g.grid[r][c];
      t.type = (r + 2 * c) % 6;
      t.special = null;
      t.ix = c;
      t.iy = r;
      t.scale = 1;
      t.alpha = 1;
      t.rot = 0;
    }
  g.grid[4][2].type = 5;
  g.grid[5][0].type = 5;
  g.grid[5][1].type = 5;
  g.grid[5][2].type = 1;
  g.grid[5][3].type = 5;
  g.grid[5][4].type = 5;
  g.grid[5][5].type = 2;
  g.movesLeft = 20;
  g.score = 0;
  for (const tg of g.targets) tg.got = 0;
});
await dragCells([4, 2], [5, 2]);
await waitIdle();
res = await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  const specials = [];
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const t = g.grid[r][c];
      if (t && t.special) specials.push({ r, c, type: t.type, special: t.special });
    }
  return { score: g.score, moves: g.movesLeft, overlay: g.overlay, specials, at: g.grid[5][2] && { type: g.grid[5][2].type, special: g.grid[5][2].special } };
});
console.log('   结果', res);
assert.equal(res.moves, 19);
assert.ok(res.score >= 120, '至少 4 消 80 + 生成七彩莲 40（+可能的连锁）');
assert.ok(res.specials.some((s) => s.special === 'rainbow') || res.at?.special === 'rainbow', '应生成七彩莲');
await page.screenshot({ path: 'screenshots/spawn-rainbow.png' });

if (errors.length) {
  console.log('--- 控制台错误 ---');
  for (const e of errors) console.log(e);
  process.exitCode = 1;
} else {
  console.log('\n特殊灵物生成路径检查通过，无控制台错误。');
}
await browser.close();
