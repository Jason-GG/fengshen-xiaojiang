// 《理想之城 · POCKET MAYOR》H5 浏览器 Playwright 端到端交互测试：node scripts/e2e.mjs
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
await page.waitForTimeout(320);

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
    const hit = window.__POCKET_MAYOR__.buttons.find(
      (btn) => !btn.disabled && (btn.label === lb || (btn.label || '').startsWith(lb))
    );
    return hit ? { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 } : null;
  }, label);
  assert.ok(
    b,
    `找不到按钮：${label}；现有：` +
      JSON.stringify(await page.evaluate(() => window.__POCKET_MAYOR__.buttons.map((x) => x.label)))
  );
  await tapLogical(b.x, b.y);
  await page.waitForTimeout(110);
}
async function tapTile(gx, gy) {
  const pos = await page.evaluate(
    ([x, y]) => {
      const g = window.__POCKET_MAYOR__;
      return g.renderer.gridToScreen(x, y, g.camera, g.H);
    },
    [gx, gy]
  );
  await tapLogical(pos[0], pos[1]);
  await page.waitForTimeout(100);
}

console.log('1. 首页地形选择、就任市长开局与新手引导激活');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.screen), 'home');
await tapButton('地图:翡翠群岛');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.save.selectedMap), 'emerald_coast');
await tapButton('地图:晴湾半岛');
await tapButton('开始建城');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.screen), 'playing');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.active), true);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'intro');

console.log('2. 跟随新手引导建造基础设施（道路、住宅、商业、水电蓝图）');
await tapButton('分类:道路');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'road');
await tapButton('设施:柏油路');
await tapTile(3, 5);
await tapTile(3, 4);
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.roadCount)) >= 6);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'residential');

await tapButton('分类:分区');
await tapButton('设施:住宅区');
await tapTile(4, 4);
await tapTile(6, 4);
await tapTile(4, 6);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'power');
await tapButton('设施:商业街');
await tapTile(6, 6);

await tapButton('分类:水电');
await tapButton('设施:风力电');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.getActiveBlueprintMode()), 'power');
await tapTile(2, 3);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'water');
await tapButton('设施:水塔');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.getActiveBlueprintMode()), 'water');
await tapTile(2, 4);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.residential), 3);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.wind_turbine), 1);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'finale');

console.log('2b. 观摩示范大都会传送门漫游、返回与领取新手引导嘉奖');
await tapButton('观摩示范大都市');
await page.waitForTimeout(950);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.visitingShowcase), true);
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.activeEngine.stats.population)) >= 1000);
await tapButton('返回城市');
await page.waitForTimeout(950);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.visitingShowcase), false);

const cashPreGuide = await page.evaluate(() => window.__POCKET_MAYOR__.engine.cash);
await tapButton('领取引导奖励');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.cash), cashPreGuide + 500);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.active), false);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.tutorialDone), true);

console.log('2c. 拖卡放置 3D 蓝图立方体 + 浮动 ✓ 确认建造');
await tapButton('分类:文娱');
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.pendingPlacement = { facilityId: 'park', x: 5, y: 7, dragging: false };
});
await page.waitForTimeout(120);
await tapButton('确认建造');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.tileAt(5, 7).building?.id), 'park');

console.log('3. 地块检视升级、热力图层、财政法令与任务领奖');
await tapButton('工具:检视');
await tapTile(4, 4);
await tapButton('升级建筑');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.tileAt(4, 4).building.level), 2);

await tapButton('视图');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlayMode), 'power');
await tapButton('昼夜');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.lightingMode), 'dusk');

await tapButton('市政');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlay), 'policy');
await tapButton('税率:12%');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.taxRate), 12);
await tapButton('发行市政债');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.bonds.length), 1);
await tapButton('关闭');

await tapButton('任务');
await tapButton('领取:安居乐业');
assert.ok(await page.evaluate(() => window.__POCKET_MAYOR__.engine.claimedQuests.includes('first_homes')));
await tapButton('关闭');

console.log('4. 刷新浏览器验证 localStorage 自动存档与「继续建设」恢复');
await page.reload();
await page.waitForTimeout(320);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.screen), 'home');
await tapButton('继续建设');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.screen), 'playing');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.residential), 3);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.tileAt(4, 4).building.level), 2);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.active), false);

if (errors.length) {
  console.error('控制台错误:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('\nH5 浏览器端到端检查全部通过，零控制台错误！');
}
await browser.close();
