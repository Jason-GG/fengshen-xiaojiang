// 十位封神武将技逐关测试：node scripts/e2e-skills.mjs
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'],
});
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
await page.goto('file://' + resolve('dist/web/index.html'));
await page.waitForTimeout(500);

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
    const hit = window.__YUNSHAN__.buttons.find((b) => !b.disabled && (b.label || '').startsWith(lb));
    return hit ? { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 } : null;
  }, label);
  assert.ok(
    b,
    `找不到按钮：${label}；现有：` +
      JSON.stringify(await page.evaluate(() => window.__YUNSHAN__.buttons.map((b) => [b.label, b.disabled])))
  );
  await tapLogical(b.x, b.y);
}
async function tapCell(cell) {
  const p = await page.evaluate(([r, c]) => window.__YUNSHAN__.cellCenter(r, c), cell);
  await tapLogical(p.x, p.y);
}
async function waitIdle(timeout = 20000) {
  await page.waitForFunction(
    () => {
      const g = window.__YUNSHAN__;
      return !g.busy && g.tweens.length === 0 && g.waits.length === 0;
    },
    null,
    { timeout }
  );
  await page.waitForTimeout(70);
}

async function prepareLevel(idx) {
  await page.evaluate((i) => window.__YUNSHAN__.startLevel(i), idx);
  await page.waitForTimeout(1250);
  await page.waitForFunction(() => !window.__YUNSHAN__.busy);
  return page.evaluate(() => {
    const g = window.__YUNSHAN__;
    // 干净底图 (r + 2c) % 6，无初始连线
    for (let r = 0; r < 8; r++) {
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
    }
    g.movesLeft = 20;
    g.score = 0;
    g.skillCharges = 1;
    g.skillMode = false;
    g.selected = null;
    g.hintMove = null;
    for (const tg of g.targets) tg.got = -50;
    const gen = g.general;
    const countType = (type) => {
      let n = 0;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (g.grid[r][c].type === type) n++;
      return n;
    };
    return { gen: { id: gen.id, name: gen.name, skill: gen.skill, mode: gen.mode }, colorCount: countType(0) };
  });
}
async function snapshot() {
  return page.evaluate(() => {
    const g = window.__YUNSHAN__;
    const t = g.grid[4][4];
    return {
      moves: g.movesLeft,
      score: g.score,
      charges: g.skillCharges,
      skillMode: g.skillMode,
      overlay: g.overlay,
      busy: g.busy,
      center: t ? { type: t.type, special: t.special } : null,
    };
  });
}

console.log('逐关测试 10 位封神武将技（均不耗步数、每关 1 次）');

// 1. 哪吒 · 三头六臂：整行 + 整列 = 15 格
let info = await prepareLevel(0);
assert.equal(info.gen.name, '哪吒');
await tapButton('哪吒·三头六臂');
assert.equal((await snapshot()).skillMode, true);
await tapCell([4, 4]);
await waitIdle();
let s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 20);
assert.ok(s.score >= 15 * 20, `哪吒期望至少 +300，实际 +${s.score}`);
assert.equal(s.overlay, null);
console.log(`1. 哪吒·三头六臂：+${s.score} 分，步数不变 OK`);

// 2. 杨戬 · 天眼通：清除全场同色（(4,4) 为 0 号花色）
info = await prepareLevel(1);
assert.equal(info.gen.name, '杨戬');
await tapButton('杨戬·天眼通');
await tapCell([4, 4]);
await waitIdle();
s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 20);
assert.ok(s.score >= info.colorCount * 20, `杨戬期望至少 +${info.colorCount * 20}，实际 +${s.score}`);
assert.equal(s.overlay, null);
console.log(`2. 杨戬·天眼通：清除 ${info.colorCount} 枚同色，+${s.score} 分 OK`);

// 3. 雷震子 · 风雷震：立即清除上下各两行 = 32 格
info = await prepareLevel(2);
assert.equal(info.gen.name, '雷震子');
assert.equal(info.gen.mode, 'instant');
await tapButton('雷震子·风雷震');
await waitIdle();
s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 20);
assert.ok(s.score >= 32 * 20, `雷震子期望至少 +640，实际 +${s.score}`);
assert.equal(s.overlay, null);
console.log(`3. 雷震子·风雷震：立即清除上下四行，+${s.score} 分 OK`);

// 4. 土行孙 · 地行术：立即 +3 步
info = await prepareLevel(3);
assert.equal(info.gen.name, '土行孙');
assert.equal(info.gen.mode, 'instant');
await tapButton('土行孙·地行术');
await waitIdle();
s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 23);
assert.equal(s.score, 0);
assert.equal(s.overlay, null);
console.log('4. 土行孙·地行术：步数 20 → 23 OK');

// 5. 黄天化 · 钻心钉：周围 3×3 = 9 格
info = await prepareLevel(4);
assert.equal(info.gen.name, '黄天化');
await tapButton('黄天化·钻心钉');
await tapCell([4, 4]);
await waitIdle();
s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 20);
assert.ok(s.score >= 9 * 20, `黄天化期望至少 +180，实际 +${s.score}`);
assert.equal(s.overlay, null);
console.log(`5. 黄天化·钻心钉：清除 3×3，+${s.score} 分 OK`);

// 6. 邓婵玉 · 五光石：点选灵物变成七彩莲
info = await prepareLevel(5);
assert.equal(info.gen.name, '邓婵玉');
await tapButton('邓婵玉·五光石');
await tapCell([4, 4]);
await waitIdle();
s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 20);
assert.equal(s.center.special, 'rainbow');
assert.equal(s.center.type, -1);
assert.equal(s.score, 0, '五光石变身本身不消除、不得分');
assert.equal(s.overlay, null);
console.log('6. 邓婵玉·五光石：点选灵物变为七彩莲 OK');

// 7. 龙吉公主 · 雾露乾坤网：两条对角线 = 8 + 7 - 1 = 14 格
info = await prepareLevel(6);
assert.equal(info.gen.name, '龙吉公主');
await tapButton('龙吉公主·雾露乾坤网');
await tapCell([4, 4]);
await waitIdle();
s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 20);
assert.ok(s.score >= 14 * 20, `龙吉公主期望至少 +280，实际 +${s.score}`);
assert.equal(s.overlay, null);
console.log(`7. 龙吉公主·雾露乾坤网：清除两条对角线，+${s.score} 分 OK`);

// 8. 金吒 · 遁龙桩：所在及左右三列 = 24 格
info = await prepareLevel(7);
assert.equal(info.gen.name, '金吒');
await tapButton('金吒·遁龙桩');
await tapCell([4, 4]);
await waitIdle();
s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 20);
assert.ok(s.score >= 24 * 20, `金吒期望至少 +480，实际 +${s.score}`);
assert.equal(s.overlay, null);
console.log(`8. 金吒·遁龙桩：清除三列，+${s.score} 分 OK`);

// 9. 木吒 · 吴钩双剑：所在及上下三行 = 24 格
info = await prepareLevel(8);
assert.equal(info.gen.name, '木吒');
await tapButton('木吒·吴钩双剑');
await tapCell([4, 4]);
await waitIdle();
s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 20);
assert.ok(s.score >= 24 * 20, `木吒期望至少 +480，实际 +${s.score}`);
assert.equal(s.overlay, null);
console.log(`9. 木吒·吴钩双剑：清除三行，+${s.score} 分 OK`);

// 10. 姜子牙 · 打神鞭：米字 = 行 8 + 列 8 + 主对角 8 + 副对角 7 - 重叠 3 = 28 格
info = await prepareLevel(9);
assert.equal(info.gen.name, '姜子牙');
await tapButton('姜子牙·打神鞭');
await tapCell([4, 4]);
await waitIdle();
s = await snapshot();
assert.equal(s.charges, 0);
assert.equal(s.moves, 20);
assert.ok(s.score >= 28 * 20, `姜子牙期望至少 +560，实际 +${s.score}`);
assert.equal(s.overlay, null);
console.log(`10. 姜子牙·打神鞭：清除米字，+${s.score} 分 OK`);

// 追加：再次点击已发动武将会提示且不重复生效；取消瞄准
await page.evaluate(() => window.__YUNSHAN__.startLevel(6));
await page.waitForTimeout(1250);
await page.waitForFunction(() => !window.__YUNSHAN__.busy);
await tapButton('龙吉公主·雾露乾坤网');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.skillMode), true);
await tapButton('龙吉公主·雾露乾坤网'); // 再次点击取消瞄准
assert.equal(await page.evaluate(() => window.__YUNSHAN__.skillMode), false);
assert.equal(await page.evaluate(() => window.__YUNSHAN__.skillCharges), 1);
console.log('附加：武将技瞄准可再次点击取消 OK');

if (errors.length) {
  console.log('--- 控制台错误 ---');
  for (const e of errors) console.log(e);
  process.exitCode = 1;
} else {
  console.log('\n十位武将技全部检查通过，无控制台错误。');
}
await browser.close();
