// 端到端交互测试：node scripts/e2e.mjs
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'],
});
const url = 'file://' + resolve('dist/web/index.html');
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
await page.goto(url);
await page.waitForTimeout(600);

async function logicalToCss(x, y) {
  return page.evaluate(
    ([lx, ly]) => {
      const r = document.getElementById('game').getBoundingClientRect();
      const k = r.width / 480;
      return [r.left + lx * k, r.top + ly * k];
    },
    [x, y]
  );
}
async function tapLogical(x, y) {
  const [px, py] = await logicalToCss(x, y);
  await page.mouse.click(px, py);
}
async function tapButton(label) {
  const b = await page.evaluate((lb) => {
    const hit = window.__YUNSHAN__.buttons.find(
      (b) => !b.disabled && (b.label || '').startsWith(lb)
    );
    return hit ? { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 } : null;
  }, label);
  assert.ok(
    b,
    `找不到按钮：${label}；现有：` +
      JSON.stringify(await page.evaluate(() => window.__YUNSHAN__.buttons.map((b) => [b.label, b.disabled])))
  );
  await tapLogical(b.x, b.y);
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
async function tapCell(cell) {
  const p = await page.evaluate(([r, c]) => window.__YUNSHAN__.cellCenter(r, c), cell);
  await tapLogical(p.x, p.y);
}
async function waitIdle(timeout = 20000) {
  await page.waitForFunction(
    () => {
      const g = window.__YUNSHAN__;
      return !g.busy && g.tweens.length === 0 && g.waits.length === 0 && !g.overlay;
    },
    null,
    { timeout }
  );
  await page.waitForTimeout(60);
}
async function state() {
  return page.evaluate(() => {
    const g = window.__YUNSHAN__;
    return {
      screen: g.screen,
      overlay: g.overlay,
      level: g.levelIndex,
      general: g.general && g.general.name,
      moves: g.movesLeft,
      score: g.score,
      targets: g.targets.map((t) => ({ type: t.type, got: t.got, need: t.need })),
      skillCharges: g.skillCharges,
      skillMode: g.skillMode,
      shuffle: g.shuffleCharges,
      busy: g.busy,
      progress: JSON.parse(JSON.stringify(g.progress)),
      types: g.grid ? g.grid.map((row) => row.map((t) => (t ? (t.special === 'rainbow' ? -1 : t.type) : -9))) : null,
    };
  });
}
async function hasRuns() {
  return page.evaluate(() => {
    const g = window.__YUNSHAN__;
    const grid = g.grid;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) {
      const a = grid[r][c], b = grid[r][c + 1], d = grid[r][c + 2];
      if (a && b && d && a.special !== 'rainbow' && b.special !== 'rainbow' && d.special !== 'rainbow' && a.type === b.type && b.type === d.type) return true;
    }
    for (let c = 0; c < 8; c++) for (let r = 0; r < 6; r++) {
      const a = grid[r][c], b = grid[r + 1][c], d = grid[r + 2][c];
      if (a && b && d && a.special !== 'rainbow' && b.special !== 'rainbow' && d.special !== 'rainbow' && a.type === b.type && b.type === d.type) return true;
    }
    return false;
  });
}
async function findMoves() {
  return page.evaluate(() => {
    const g = window.__YUNSHAN__;
    const grid = g.grid;
    const hasRun = () => {
      for (let r = 0; r < 8; r++) {
        let c = 0;
        while (c < 8) {
          const t = grid[r][c];
          if (!t || t.special === 'rainbow') { c++; continue; }
          let j = c + 1;
          while (j < 8 && grid[r][j] && grid[r][j].special !== 'rainbow' && grid[r][j].type === t.type) j++;
          if (j - c >= 3) return true;
          c = j;
        }
      }
      for (let c = 0; c < 8; c++) {
        let r = 0;
        while (r < 8) {
          const t = grid[r][c];
          if (!t || t.special === 'rainbow') { r++; continue; }
          let j = r + 1;
          while (j < 8 && grid[j][c] && grid[j][c].special !== 'rainbow' && grid[j][c].type === t.type) j++;
          if (j - r >= 3) return true;
          r = j;
        }
      }
      return false;
    };
    const valid = [];
    const invalid = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const pairs = [];
        if (c < 7) pairs.push([r, c, r, c + 1]);
        if (r < 7) pairs.push([r, c, r + 1, c]);
        for (const [r1, c1, r2, c2] of pairs) {
          const a = grid[r1][c1];
          const b = grid[r2][c2];
          if (!a || !b) continue;
          if (a.special === 'rainbow' || b.special === 'rainbow') { valid.push([r1, c1, r2, c2]); continue; }
          if (a.type === b.type) continue;
          grid[r1][c1] = b;
          grid[r2][c2] = a;
          const ok = hasRun();
          grid[r1][c1] = a;
          grid[r2][c2] = b;
          (ok ? valid : invalid).push([r1, c1, r2, c2]);
        }
      }
    }
    return { valid, invalid };
  });
}

console.log('1. 首页 → 开始闯关（第 1 关 · 陈塘关 · 哪吒同行）');
assert.equal((await state()).screen, 'home');
await tapButton('开始闯关');
await waitIdle();
let s = await state();
assert.equal(s.screen, 'playing');
assert.equal(s.level, 0);
assert.equal(s.moves, 20);
assert.equal(s.general, '哪吒');
assert.equal(s.skillCharges, 1);
assert.deepEqual(s.targets.map((t) => [t.got, t.need]), [[0, 8], [0, 6]]);
console.log('   OK 进入第 1 关，20 步，同行武将：哪吒');

console.log('2. 无效交换（点击两次相邻灵物）不耗步数并还原');
let moves = await findMoves();
assert.ok(moves.invalid.length > 0);
let before = await state();
let [r1, c1, r2, c2] = moves.invalid[0];
await tapCell([r1, c1]);
await tapCell([r2, c2]);
await waitIdle();
let after = await state();
assert.equal(after.moves, before.moves);
assert.deepEqual(after.types, before.types);
console.log('   OK 无效交换已还原');

console.log('3. 提示按钮 + 有效拖动交换');
await tapButton('提示');
await page.waitForTimeout(80);
const hint = await page.evaluate(() => window.__YUNSHAN__.hintMove);
assert.ok(hint, '提示应给出可行走法');
await dragCells(hint.a, hint.b);
await page.waitForTimeout(200);
await page.screenshot({ path: 'screenshots/e2e-mid-cascade.png' });
await waitIdle();
after = await state();
assert.equal(after.moves, before.moves - 1);
assert.ok(after.score > 0, '得分应增加');
assert.notDeepEqual(after.types, before.types, '棋盘应发生变化');
console.log('   OK 有效交换后步数 -1，得分', after.score);

console.log('4. 棋盘稳定后无残留连线');
assert.equal(await hasRuns(), false);
console.log('   OK 结算后棋盘稳定');

console.log('5. 武将技「哪吒·三头六臂」：点选一枚灵物，清除整行与整列，不耗步数');
before = await state();
// 先点按钮进入瞄准，再点棋盘中心
await tapButton('哪吒·三头六臂');
await page.waitForTimeout(80);
assert.equal(await page.evaluate(() => window.__YUNSHAN__.skillMode), true);
await page.screenshot({ path: 'screenshots/e2e-skill-targeting.png' });
await tapCell([4, 4]);
await waitIdle();
after = await state();
assert.equal(after.skillCharges, 0);
assert.equal(after.skillMode, false);
assert.equal(after.moves, before.moves, '武将技不耗步数');
assert.ok(after.score >= before.score + 15 * 20, '十字至少清除 15 枚灵物');
assert.equal(await hasRuns(), false);
const skillBtn = await page.evaluate(() =>
  window.__YUNSHAN__.buttons.find((b) => (b.label || '').includes('哪吒'))
);
assert.ok(skillBtn && skillBtn.label.includes('已发动') && skillBtn.disabled, '用完后按钮应显示已发动并禁用');
console.log('   OK 三头六臂清除整行整列，得分 +' + (after.score - before.score));

console.log('6. 重排：不耗步数，重排后无自动连线');
before = await state();
await tapButton('重排');
await waitIdle();
after = await state();
assert.equal(after.shuffle, 0);
assert.equal(after.moves, before.moves);
assert.equal(await hasRuns(), false);
console.log('   OK 重排完成');

console.log('7. 特殊灵物：番天印点击发动 / 七彩莲交换发动');
await page.evaluate(() => window.__YUNSHAN__.startLevel(0));
await waitIdle();
const info = await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.grid[5][5].special = 'bomb';
  g.grid[5][5].type = 0;
  g.grid[1][1].special = 'rainbow';
  g.grid[1][1].type = -1;
  g.grid[1][2].special = null;
  g.grid[1][2].type = 2; // 非目标花色（混天绫）
  g.grid[6][2].special = 'h';
  g.grid[6][2].type = 2;
  return { moves: g.movesLeft, score: g.score };
});
await page.waitForTimeout(150);
await page.screenshot({ path: 'screenshots/specials-mobile.png' });
await tapCell([5, 5]);
await waitIdle();
after = await state();
assert.equal(after.moves, info.moves - 1);
assert.ok(after.score > info.score);
assert.equal(after.overlay, null);
console.log('   OK 番天印点击发动，步数 -1，得分', after.score);

const rainbowTest = await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.grid[1][1].special = 'rainbow';
  g.grid[1][1].type = -1;
  g.grid[1][2].special = null;
  g.grid[1][2].type = 2;
  for (const t of g.targets) t.got = -50;
  return { type: 2, moves: g.movesLeft, score: g.score };
});
await page.waitForTimeout(80);
await dragCells([1, 1], [1, 2]);
await waitIdle();
after = await state();
assert.equal(after.overlay, null);
assert.equal(after.moves, rainbowTest.moves - 1);
assert.ok(after.score >= rainbowTest.score + 100, '七彩莲应清除多个同色灵物并得分');
console.log('   OK 七彩莲交换发动，得分', after.score);

console.log('8. 达成目标 → 通关弹层与进度存档');
await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  for (const t of g.targets) t.got = t.need;
});
moves = await findMoves();
assert.ok(moves.valid.length > 0);
await dragCells(moves.valid[0].slice(0, 2), moves.valid[0].slice(2));
await page.waitForFunction(() => window.__YUNSHAN__.overlay === 'win', null, { timeout: 20000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'screenshots/win-mobile.png' });
s = await state();
assert.equal(s.overlay, 'win');
assert.equal(s.progress.unlocked, 2);
assert.ok(s.progress.stars[0] >= 1);
assert.ok(s.progress.best[0] > 0);
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fengshen-xiaojiang-save-v1')));
assert.equal(saved.unlocked, 2);
console.log('   OK 通关！星级', s.progress.stars[0], '最佳得分', s.progress.best[0], '已解锁第 2 关与杨戬');

console.log('9. 继续前行 → 第 2 关（杨戬）；步数用完 → 失败弹层');
await tapButton('继续前行');
await waitIdle();
s = await state();
assert.equal(s.level, 1);
assert.equal(s.general, '杨戬');
assert.equal(s.overlay, null);
assert.equal(s.moves, 20);
await page.evaluate(() => {
  window.__YUNSHAN__.movesLeft = 1;
});
moves = await findMoves();
await dragCells(moves.valid[0].slice(0, 2), moves.valid[0].slice(2));
await page.waitForFunction(() => window.__YUNSHAN__.overlay === 'lose', null, { timeout: 20000 });
await page.waitForTimeout(500);
await page.screenshot({ path: 'screenshots/lose-mobile.png' });
s = await state();
assert.equal(s.overlay, 'lose');
assert.equal(s.moves, 0);
console.log('   OK 步数耗尽进入失败弹层');

console.log('10. 再闯一次 / 菜单按钮 / 关卡图选择与关闭');
await tapButton('再闯一次');
await waitIdle();
s = await state();
assert.equal(s.level, 1);
assert.equal(s.moves, 20);
assert.equal(s.overlay, null);
await tapLogical(42, 42);
await page.waitForTimeout(150);
assert.equal((await state()).overlay, 'levels');
await page.screenshot({ path: 'screenshots/levels-unlocked.png' });
const card = await page.evaluate(() => {
  const b = window.__YUNSHAN__.buttons.find((b) => b.w === 192 && b.h === 84 && !b.disabled);
  return b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : null;
});
assert.ok(card);
await tapLogical(card.x, card.y);
await waitIdle();
s = await state();
assert.equal(s.level, 0);
assert.equal(s.overlay, null);
await tapLogical(42, 42);
await page.waitForTimeout(120);
assert.equal((await state()).overlay, 'levels');
const beforeMoves = (await state()).moves;
await tapLogical(240, 40);
await page.waitForTimeout(120);
s = await state();
assert.equal(s.overlay, null);
assert.equal(s.screen, 'playing');
assert.equal(s.moves, beforeMoves);
console.log('   OK 关卡图选择与关闭正常');

console.log('11. 刷新页面后进度保留、首页显示“继续闯关”');
await page.reload();
await page.waitForTimeout(700);
s = await state();
assert.equal(s.screen, 'home');
assert.equal(s.progress.unlocked, 2);
const labels = await page.evaluate(() => window.__YUNSHAN__.buttons.map((b) => b.label));
assert.ok(labels.some((l) => l === '继续闯关'), '首页主按钮应为继续闯关：' + JSON.stringify(labels));
await page.screenshot({ path: 'screenshots/home-progress.png' });
await tapButton('继续闯关');
await waitIdle();
s = await state();
assert.equal(s.level, 1);
console.log('   OK 刷新后直接继续第 2 关（杨戬）');

console.log('12. 首页玩法与武将录弹层');
await page.evaluate(() => window.__YUNSHAN__.goHome());
await page.waitForTimeout(500);
await tapButton('玩法');
await page.waitForTimeout(200);
assert.equal((await state()).overlay, 'howto');
await tapButton('知道了');
await page.waitForTimeout(150);
assert.equal((await state()).overlay, null);
await tapButton('武将录');
await page.waitForTimeout(250);
assert.equal((await state()).overlay, 'generals');
await page.screenshot({ path: 'screenshots/overlay-generals.png' });
await tapButton('关闭');
await page.waitForTimeout(150);
assert.equal((await state()).overlay, null);
console.log('   OK 玩法说明 / 武将录打开与关闭正常');

if (errors.length) {
  console.log('--- 控制台错误 ---');
  for (const e of errors) console.log(e);
  process.exitCode = 1;
} else {
  console.log('\n全部端到端检查通过，无控制台错误。');
}
await browser.close();
