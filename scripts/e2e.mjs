// 封神小将 3.0 · H5 浏览器端到端交互测试：node scripts/e2e.mjs
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

function findChrome() {
  for (const p of [
    process.env.CHROME_PATH,
    '/usr/local/bin/google-chrome',
    '/usr/local/bin/chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean)) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

const browser = await chromium.launch({
  executablePath: findChrome(),
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'],
});
const url = 'file://' + resolve('dist/web/index.html');
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`);
});
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
await page.goto(url);
await page.waitForTimeout(450);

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
      (b) => !b.disabled && (b.label === lb || (b.label || '').startsWith(lb))
    );
    return hit ? { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 } : null;
  }, label);
  assert.ok(
    b,
    `找不到按钮：${label}；现有：` +
      JSON.stringify(await page.evaluate(() => window.__YUNSHAN__.buttons.map((b) => [b.label, b.disabled])))
  );
  await tapLogical(b.x, b.y);
  await page.waitForTimeout(140);
}
async function dragLogical(p1, p2) {
  const [x1, y1] = await logicalToCss(p1.x, p1.y);
  const [x2, y2] = await logicalToCss(p2.x, p2.y);
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  await page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 5 });
  await page.mouse.move(x2, y2, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(150);
}

console.log('1. 3.0 首页大厅、福利中心、排行榜与神通商店');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.screen), 'home');
await tapButton('排行榜');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'leaderboard');
await tapButton('关闭排行');

await tapButton('福利中心');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'welfare');
await tapButton('七日签到');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'signin');
await tapButton('签到领取');
await tapButton('关闭签到');

await tapButton('封神宝匣');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'gacha');
await tapButton('宝匣单抽');
await tapButton('关闭宝匣');

await tapButton('神通商店');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'shop');
await tapButton('关闭商店');

console.log('2. 武器装备库、藏兵阁与一键回收');
await tapButton('武器背包');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.screen), 'warehouse');
await tapButton('藏兵阁');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'armory');
await tapButton('关闭藏兵阁');
await tapButton('回收');
await tapButton('一键回收');
await tapButton('返回首页');

console.log('3. 进入封神闯关 Boss 战：轻点智能上阵、拖拽邻格共鸣、一键合成、奥义大招与天命三选一');
await tapButton('开始游戏');
await page.waitForFunction(() => window.__YUNSHAN__.screen === 'playing', null, { timeout: 5000 });
await page.waitForTimeout(250);

const pts = await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  return {
    s0: g.getTraySlotCenter(0),
    s1: g.getTraySlotCenter(1),
    s2: g.getTraySlotCenter(2),
    c00: g.getPlayerCellCenter(0, 0),
    c10: g.getPlayerCellCenter(1, 0),
  };
});
// 轻点槽 0 武将智能上阵
await tapLogical(pts.s0.x, pts.s0.y);
await page.waitForTimeout(140);
assert.ok((await page.evaluate(() => Object.keys(window.__YUNSHAN__.battle.sides.player.heroUlts).length)) >= 1);

// 拖拽盾兵+弓兵触发「盾护连射」发光共鸣连线
await dragLogical(pts.s1, pts.c00);
await dragLogical(pts.s2, pts.c10);
assert.equal(
  await page.evaluate(() => window.__YUNSHAN__.battle.sides.player.formationLinks.some((l) => l.kind === 'guard_archer')),
  true
);

await tapButton('一键合成');
await tapButton('召唤');
await tapButton('战斗加速'); // 免费 2× 战速！
assert.equal(await page.evaluate(() => window.__YUNSHAN__.battleSpeed), 2);

// 触发武将奥义大招 + 天命三选一
await page.evaluate(() => {
  const b = window.__YUNSHAN__.battle;
  const hid = Object.keys(b.sides.player.heroUlts)[0];
  b.sides.player.heroUlts[hid].rage = 100;
  b.sides.player.heroUlts[hid].ready = true;
});
await page.waitForTimeout(100);
await tapButton('奥义:');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.battle.sides.player.stats.ultimatesCast), 1);

await page.evaluate(() => window.__YUNSHAN__.battle._triggerPlayerBlessingDraft('破敌奇遇'));
await page.waitForTimeout(120);
await tapButton('天命:');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.battle.sides.player.blessings.length), 1);

console.log('4. 击败 Boss 结算与存档验证');
await page.evaluate(() => {
  window.__YUNSHAN__.battle.sides.enemy.hp = 0;
});
await page.waitForFunction(() => window.__YUNSHAN__.overlay === 'result', null, { timeout: 5000 });
await tapButton('领取');
await page.waitForFunction(() => window.__YUNSHAN__.overlay === 'shop', null, { timeout: 5000 });
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fengshen-xiaojiang-save-v2')));
assert.equal(saved.version, 2);
assert.ok(saved.wins >= 4);

if (errors.length) {
  console.error('控制台错误:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('\nH5 浏览器 3.0 端到端检查全部通过，无控制台错误！');
}
await browser.close();
