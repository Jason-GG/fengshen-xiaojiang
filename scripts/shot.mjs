// 《理想之城 · POCKET MAYOR》参考视频 1:1 移动端全场景视觉审查截图脚本（10 张核心场景）
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

function findChrome() {
  for (const p of [
    process.env.CHROME_PATH,
    '/usr/local/bin/google-chrome',
    '/usr/local/bin/chromium',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean)) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

mkdirSync(resolve('screenshots'), { recursive: true });

const browser = await chromium.launch({
  executablePath: findChrome(),
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files'],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto('file://' + resolve('dist/web/index.html'));
await page.waitForFunction(() => window.__POCKET_MAYOR__ && window.__POCKET_MAYOR__.assets.isAllReady(), { timeout: 10000 });
await page.waitForTimeout(200);

// 1. 章节 01 开场画卷「01 · 章节 · 小镇初建」（对齐视频 00:01）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.guideline.introTimer = 0.9;
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/guideline-intro-mobile.png') });

// 2. 道路拖拽走廊 + 双红旗 + 光泽 ✓ / ✕（对齐视频 00:08）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.guideline.dismissIntro();
  g.openBuildPanel('road', 'road');
  g.pendingRoad = {
    start: { x: 0, y: 5 },
    end: { x: 3, y: 5 },
    cells: [
      { x: 0, y: 5 },
      { x: 1, y: 5 },
      { x: 2, y: 5 },
      { x: 3, y: 5 },
    ],
    facilityId: 'road',
    dragging: false,
  };
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/guideline-road-mobile.png') });

// 3. 住宅冷蓝蓝图模式 + 工长立绘天蓝托盘 + 3D 绿盒 ✓ / ✕（对齐视频 00:20）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.confirmPendingRoad();
  g.vfx.reset();
  g.openBuildPanel('zones', 'residential');
  g.selectFacility('residential');
});
await page.waitForTimeout(150);
await page.screenshot({ path: resolve('screenshots/guideline-res-blueprint-mobile.png') });

// 4. 电力蓝图模式 + 女电力专家立绘 + 顶部深蓝供需条 + 流动黄色电网线（对齐视频 00:53）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  const e = g.engine;
  e.build(2, 6, 'residential');
  e.build(3, 6, 'residential');
  e.build(4, 6, 'residential');
  g.guideline.syncProgress(e, { autoAdvance: true });
  e.drainEvents();
  g.vfx.banners = [];
  g.openBuildPanel('power', 'wind_turbine');
  g.pendingPlacement = { facilityId: 'wind_turbine', x: 1, y: 4, dragging: false };
});
await page.waitForTimeout(150);
await page.screenshot({ path: resolve('screenshots/guideline-power-mobile.png') });

// 5. 供水蓝图模式 + 水务工程师立绘 + 顶部供水条 + 流动青色水管（对齐视频 01:07）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.confirmPendingPlacement();
  g.guideline.syncProgress(g.engine, { autoAdvance: true });
  g.engine.drainEvents();
  g.vfx.reset();
  g.openBuildPanel('water', 'water_tower');
  g.pendingPlacement = { facilityId: 'water_tower', x: 1, y: 6, dragging: false };
});
await page.waitForTimeout(150);
await page.screenshot({ path: resolve('screenshots/guideline-water-mobile.png') });

// 6. 实景阳光起步海滨小镇（全屏零黑底 Dock + 高清红顶洋房/风电/水塔 + 左下任务胶囊 + 右下 3D 按钮，对齐视频 01:12）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.confirmPendingPlacement();
  g.guideline.syncProgress(g.engine, { autoAdvance: true });
  g.closeBuildPanel(true);
  g.engine.drainEvents();
  g.vfx.reset();
  g.displayCash = g.engine.cash;
  g.displayPop = g.engine.stats.population;
});
await page.waitForTimeout(150);
await page.screenshot({ path: resolve('screenshots/city-early-mobile.png') });

// 7. 「城市观摩」确认弹窗（对齐视频 01:18）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.promptShowcaseVisit();
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/visit-modal-mobile.png') });

// 8. Lv.36 示范大都会观摩模式（双子弧形玻璃摩天楼 + 体育馆 + 樱花公园 + 魔方广场 + 足球塔 + 银罐水厂 + 蓝色返回钮，对齐视频 01:24~01:35）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.enterShowcase(true);
  g.camera.zoom = 0.94;
  g.camera.panX = 0;
  g.camera.panY = 54;
});
await page.waitForTimeout(180);
await page.screenshot({ path: resolve('screenshots/showcase-metropolis-mobile.png') });

// 9. 轻巧悬浮建筑检视卡 + 市政财政弹窗
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.exitShowcase(true);
  g.guideline.stop(g.engine, true);
  g.vfx.reset();
  g.selectedTile = { x: 2, y: 6 };
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/inspector-mobile.png') });

await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.openOverlay('policy');
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/policy-mobile.png') });

console.log('理想之城 POCKET MAYOR 参考视频 1:1 全套 10 张移动端 UX 截图已生成至 screenshots/');
await browser.close();
