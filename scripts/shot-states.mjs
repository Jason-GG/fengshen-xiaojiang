// 开发用状态截图：node scripts/shot-states.mjs
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text());
});
await page.goto('file://' + resolve('dist/web/index.html'));
await page.waitForTimeout(500);

async function tapBtn(label) {
  const b = await page.evaluate((lb) => {
    const hit = window.__YUNSHAN__.buttons.find((x) => (x.label || '').startsWith(lb));
    return hit ? { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 } : null;
  }, label);
  if (!b) throw new Error('no button ' + label);
  const pos = await page.evaluate(
    ([lx, ly]) => {
      const r = document.getElementById('game').getBoundingClientRect();
      const k = r.width / 480;
      return [r.left + lx * k, r.top + ly * k];
    },
    [b.x, b.y]
  );
  await page.mouse.click(pos[0], pos[1]);
}

// 解锁进度，查看武将录
await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.progress.unlocked = 7;
  g.progress.stars = { 0: 3, 1: 2, 2: 3, 3: 1, 4: 2, 5: 1 };
  g.progress.best = { 0: 4210, 1: 3100, 2: 4050, 3: 2650, 4: 2900, 5: 2500 };
});
await page.waitForTimeout(150);
await tapBtn('武将录');
await page.waitForTimeout(350);
await page.screenshot({ path: 'screenshots/overlay-generals-unlocked.png' });
await tapBtn('关闭');
await page.waitForTimeout(250);

// 关卡图（部分解锁）
await tapBtn('关卡图');
await page.waitForTimeout(350);
await page.screenshot({ path: 'screenshots/overlay-levels.png' });
await tapBtn('关闭');
await page.waitForTimeout(250);

// 第 3 关特殊灵物展示
await page.evaluate(() => window.__YUNSHAN__.startLevel(2));
await page.waitForTimeout(1200);
await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.grid[5][5].special = 'bomb';
  g.grid[5][5].type = 0;
  g.grid[1][1].special = 'rainbow';
  g.grid[1][1].type = -1;
  g.grid[6][2].special = 'h';
  g.grid[6][2].type = 3;
  g.grid[6][5].special = 'v';
  g.grid[6][5].type = 2;
  g.grid[2][6].type = 5;
  g.grid[4][7].type = 5;
});
await page.waitForTimeout(200);
await page.screenshot({ path: 'screenshots/specials-mobile.png' });

// 第 7 关（三目标）
await page.evaluate(() => window.__YUNSHAN__.startLevel(6));
await page.waitForTimeout(1200);
await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.targets[0].got = 14;
  g.targets[1].got = 12;
  g.targets[2].got = 4;
  g.score = 2380;
});
await page.waitForTimeout(200);
await page.screenshot({ path: 'screenshots/level7-3targets.png' });

// 最终关通关
await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.startLevel(9);
});
await page.waitForTimeout(1200);
await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.score = 6300;
  g.targets.forEach((t) => (t.got = t.need));
  g.movesLeft = 6;
  g.finishWin();
  g.busy = false;
});
await page.waitForTimeout(1600);
await page.screenshot({ path: 'screenshots/win-final.png' });

console.log('errors', errs);
await browser.close();
