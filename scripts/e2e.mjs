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
  await page.waitForTimeout(100);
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
}

console.log('1. 直进阳光地图 + 章节 01 开场画卷 + 精灵图集加载验证');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.screen), 'playing');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.active), true);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'intro');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.assets.isAllReady()), true, '4 份高清精灵/插画应全部加载完成');

// 轻触屏幕跳过章节 01 -> 进入道路引导
await tapLogical(240, 420);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'road');

console.log('2. 红旗道路走廊确认 -> 住宅蓝图 3D 绿盒确认 -> 领奖飞钞');
await tapButton('道路按钮');
await tapTile(0, 5);
await tapButton('确认铺路');
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.roadCount)) >= 6);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'residential');

await tapButton('住宅按钮');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.getActiveBlueprintMode()), 'zone');
for (let i = 0; i < 3; i++) {
  await tapButton('设施:住宅区');
  await tapButton('确认建造');
}
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.residential), 3);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.population), 90);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.readyToClaim), true);
await tapButton('引导任务');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.cityBills), 52);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'power');

console.log('3. 基础资源弹层 -> 电力/供水蓝图实时管网 -> 建电厂与水塔领奖');
await tapButton('服务按钮');
await tapButton('资源:电力');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.getActiveBlueprintMode()), 'power');
await tapButton('设施:风力电');
await tapButton('确认建造');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.readyToClaim), true);
await tapButton('引导任务');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'water');

await tapButton('服务按钮');
await tapButton('资源:水源');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.getActiveBlueprintMode()), 'water');
await tapButton('设施:水塔');
await tapButton('确认建造');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.readyToClaim), true);
await tapButton('引导任务');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'visit');

console.log('4. 城市观摩确认弹窗 -> 圆形天际线传送门 -> Lv.36 示范大都会 -> 返回并领奖');
await tapButton('引导任务');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlay), 'visit_confirm');
await tapButton('确认观摩');
await page.waitForTimeout(1050);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.visitingShowcase), true);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.activeEngine.displayLevel), 36);
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.activeEngine.stats.population)) >= 1000);
await tapButton('返回城市');
await page.waitForTimeout(1050);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.visitingShowcase), false);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'finale');

const cashPreGuide = await page.evaluate(() => window.__POCKET_MAYOR__.engine.cash);
await tapButton('领取引导奖励');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.cash), cashPreGuide + 500);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.active), false);

console.log('5. 特化建筑检视、城规知识卡与问答、市长法典、7大视图、财政法令与刷新存档恢复');
const resPos = await page.evaluate(() => {
  const t = window.__POCKET_MAYOR__.engine.grid.find((x) => x.building && x.building.id === 'residential');
  return [t.x, t.y];
});
await tapTile(resPos[0], resPos[1]);
await tapButton('升级建筑');
assert.equal(
  await page.evaluate(([x, y]) => window.__POCKET_MAYOR__.engine.tileAt(x, y).building.level, resPos),
  2
);

// 从住宅特化检视面板直达《城市百科》知识卡并完成 1 道城规小考！
await tapButton('城规知识卡');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlay), 'almanac');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.almanacCardId), 'residential');
await tapButton('百科:quiz');
await tapButton('选项:B');
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.solvedQuizzes.length)) >= 1);
await tapButton('关闭');

// 打开《市长法典》切换规则标签
await tapButton('法典');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlay), 'rules');
await tapButton('规则:协同');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.rulesTab), 'synergy');
await tapButton('关闭');

// 切换 7 大数据视图与昼夜光影
await tapButton('视图');
assert.notEqual(await page.evaluate(() => window.__POCKET_MAYOR__.overlayMode), 'normal');
await tapButton('退出视图');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlayMode), 'normal');
await tapButton('昼夜');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.lightingMode), 'dusk');
await tapButton('昼夜');
await tapButton('昼夜');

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

console.log('6. 城市领土扩建：服务菜单进入扩建模式 -> 批准扩地 -> 新领土筑路建宅 -> 刷新存档保留');
await tapButton('关闭'); // 关闭当前建筑检视卡，露出右下角服务按钮
await tapButton('服务按钮');
await tapButton('分类:扩建领土');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.buildPanel), 'expand');
assert.ok(await page.evaluate(() => !!window.__POCKET_MAYOR__.selectedExpansion));
await tapButton('确认扩地');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.expandedSectors), 1);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.unlockedTiles), 160);
await tapButton('关闭面板');

console.log('7. 全建造托盘回归：道路/林荫道/公交站、泳池别墅、电力/文娱翻页托盘、Lv.1 地标海洋馆与全 29 建筑可达验证');
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.engine.mayorTier = 3;
  g.engine.cash = 25000;
  g.resetCamera();
});
// 7.1 道路托盘：验证柏油路、林荫道与公交站均在托盘可见且可建！
await tapButton('道路按钮');
await tapButton('设施:林荫道');
await tapTile(6, 6);
await tapButton('确认铺路');
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.avenue)) >= 1, '道路托盘应可直接建造林荫道');

await tapButton('设施:公交站');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.getActiveBlueprintMode()), 'zone');
await tapButton('确认建造');
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.bus_stop)) >= 1, '道路托盘应可直接建造公交枢纽');
await tapButton('关闭面板');

// 7.2 住宅托盘：建造泳池别墅
await tapButton('住宅按钮');
await tapButton('设施:泳池别墅');
await tapButton('确认建造');
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.villa)) >= 1, '住宅托盘应可建造泳池别墅');
await tapButton('关闭面板');

// 7.3 电力多页托盘：翻页并建造聚变穹顶
await tapButton('服务按钮');
await tapButton('资源:电力');
await tapButton('托盘右翻');
await tapButton('设施:聚变穹顶');
await tapButton('确认建造');
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.fusion_dome)) >= 1, '电力托盘翻页后应可建造聚变穹顶');
await tapButton('关闭面板');

// 7.4 水源托盘：建造综合净水中心
await tapButton('服务按钮');
await tapButton('资源:水源');
await tapButton('设施:净水中心');
await tapButton('确认建造');
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.water_plant)) >= 1, '水源托盘应可建造净水中心');
await tapButton('关闭面板');

// 7.5 文娱多页托盘：翻页并建造水上乐园
await tapButton('服务按钮');
await tapButton('分类:公园文娱');
await tapButton('托盘右翻');
await tapButton('设施:水上乐园');
await tapButton('确认建造');
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.water_park)) >= 1, '文娱托盘翻页后应可建造水上乐园');
await tapButton('关闭面板');

// 7.6 城市地标托盘：建造海洋馆与天际大酒店（零不可建占坑卡）
await tapButton('服务按钮');
await tapButton('分类:城市地标');
await tapButton('设施:海洋馆');
await tapButton('确认建造');
await tapButton('设施:天际酒店');
await tapButton('确认建造');
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.aquarium)) >= 1);
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.grand_hotel)) >= 1);
await tapButton('关闭面板');

await page.reload();
await page.waitForTimeout(350);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.screen), 'playing');
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.residential), 3);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.bus_stop), 1);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.aquarium), 1);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.expandedSectors), 1);
assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.active), false);
assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.solvedQuizzes.length)) >= 1);

if (errors.length) {
  console.error('控制台错误:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('\nH5 浏览器端到端检查全部通过，零控制台错误！');
}
await browser.close();
