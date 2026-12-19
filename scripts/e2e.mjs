// 浏览器端到端交互测试：node scripts/e2e.mjs
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/local/bin/google-chrome',
    '/usr/local/bin/chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

const executablePath = findChrome();
const browser = await chromium.launch({
  executablePath,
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
  await page.waitForTimeout(160);
}

console.log('1. 首页展示与排行榜 / 神通商店');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.screen), 'home');
await tapButton('排行榜');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'leaderboard');
await tapButton('关闭排行');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), null);

await tapButton('神通商店');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'shop');
await tapButton('关闭商店');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), null);

console.log('1b. 商业化大厅体验：七日签到、封神宝匣、聚宝盆与仙玉商城');
await tapButton('七日签到');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'signin');
await tapButton('签到领取');
await tapButton('关闭签到');

await tapButton('封神宝匣');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'gacha');
await tapButton('宝匣单抽');
await tapButton('关闭宝匣');

await tapButton('聚宝盆');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'idle');
await tapButton('聚宝盆普通领');
await tapButton('关闭聚宝盆');

await tapButton('特惠商城入口');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'mall');
await tapButton('关闭商城');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), null);

console.log('2. 武器装备库、藏兵阁与一键回收');
await tapButton('武器背包');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.screen), 'warehouse');
await tapButton('藏兵阁');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'armory');
await tapButton('关闭藏兵阁');
await tapButton('回收');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), 'recycle');
await tapButton('一键回收');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.overlay), null);
await tapButton('返回首页');
assert.equal(await page.evaluate(() => window.__YUNSHAN__.screen), 'home');

console.log('3. 开始游戏 -> 匹配成功 -> 实战拖拽扩建、安营、移位、撤回与横向 2×1 封神合体');
await tapButton('开始游戏');
await page.waitForFunction(() => window.__YUNSHAN__.screen === 'playing', null, { timeout: 6000 });
await page.waitForTimeout(300);

const pts = await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  return {
    slot0: g.getTraySlotCenter(0),
    expCell: g.getPlayerCellCenter(1, 2),
    slot2: g.getTraySlotCenter(2),
    slot3: g.getTraySlotCenter(3),
    cell22: g.getPlayerCellCenter(2, 2),
    cell32: g.getPlayerCellCenter(3, 2),
    cell33: g.getPlayerCellCenter(3, 3),
    cell24: g.getPlayerCellCenter(2, 4),
  };
});
await dragLogical(pts.slot0, pts.expCell);
assert.equal(await page.evaluate(() => window.__YUNSHAN__.battle.sides.player.grid[1][2].unlocked), true);

// 放两只弓兵合并至 copies=2, level=2，然后从棋盘移位至 (2,4)，再撤回空托盘 slot0
await dragLogical(pts.slot2, pts.cell22);
assert.equal(await page.evaluate(() => window.__YUNSHAN__.battle.sides.player.grid[2][2].kind), 'troop');
await dragLogical(pts.slot3, pts.cell22);
assert.equal(await page.evaluate(() => window.__YUNSHAN__.battle.sides.player.grid[2][2].copies), 2);
await dragLogical(pts.cell22, pts.cell24);
assert.equal(await page.evaluate(() => window.__YUNSHAN__.battle.sides.player.grid[2][4].copies), 2);
await dragLogical(pts.cell24, pts.slot0);
assert.equal(await page.evaluate(() => window.__YUNSHAN__.battle.sides.player.tray[0].copies), 2);

// 测试哪吒横向 2×1 从左到右双字合体
await page.evaluate(() => {
  const b = window.__YUNSHAN__.battle;
  b.sides.player.tray[3] = { kind: 'heroPart', heroId: 'nezha', half: 'A', char: '哪' };
  b.sides.player.tray[4] = { kind: 'heroPart', heroId: 'nezha', half: 'B', char: '吒' };
});
await page.waitForTimeout(80);
const heroPts = await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  return {
    s3: g.getTraySlotCenter(3),
    s4: g.getTraySlotCenter(4),
    c32: g.getPlayerCellCenter(3, 2),
    c33: g.getPlayerCellCenter(3, 3),
  };
});
await dragLogical(heroPts.s3, heroPts.c32);
await dragLogical(heroPts.s4, heroPts.c33);
const hasNezha = await page.evaluate(() =>
  window.__YUNSHAN__.battle.units.some((u) => u.side === 'player' && u.isHero && u.heroId === 'nezha')
);
assert.equal(hasNezha, true, '哪+吒横向相邻放置应合体召唤哪吒出阵');

console.log('4. 召唤、实战与结算存档');
await tapButton('召唤');
await page.waitForTimeout(1200);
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
  console.log('\nH5 浏览器端到端检查全部通过，无控制台错误！');
}
await browser.close();
