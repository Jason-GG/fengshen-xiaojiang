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

// 8. Lv.36 示范大都会观摩模式（全景无裁切取景：金顶市政厅 + 生态科创谷 + 双子摩天楼 + 体育馆 + 樱花公园 + 帆船海湾）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.enterShowcase(true);
  g.camera.zoom = 0.74;
  g.camera.panX = 0;
  g.camera.panY = 86;
});
await page.waitForTimeout(180);
await page.screenshot({ path: resolve('screenshots/showcase-metropolis-mobile.png') });

// 9. 特化建筑检视工作室（住宅 15 分钟生活圈 + 产业园环保滤网）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.exitShowcase(true);
  g.guideline.stop(g.engine, true);
  g.engine.mayorTier = 3;
  g.engine.cash = 8000;
  g.engine.build(3, 4, 'park');
  g.engine.build(4, 4, 'school');
  g.engine.build(6, 6, 'fire_station');
  g.engine.build(2, 4, 'industrial');
  g.engine.drainEvents();
  g.vfx.reset();
  g.selectedTile = { x: 2, y: 6 };
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/inspector-mobile.png') });

await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.selectedTile = { x: 2, y: 4 };
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/inspector-industrial-mobile.png') });

// 10. 市政财政、《市长法典》、《城市百科》知识卡与互动问答、暮光大都会、地价热力视图
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.openOverlay('policy');
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/policy-mobile.png') });

await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.openRules('synergy');
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/rules-mobile.png') });

await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.openAlmanac('residential', 'cards');
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/almanac-mobile.png') });

await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.setAlmanacTab('quiz');
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/almanac-quiz-mobile.png') });

await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.closeOverlay();
  g.selectedTile = null;
  g.overlayMode = 'landvalue';
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/overlay-landvalue-mobile.png') });

await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.overlayMode = 'normal';
  g.enterShowcase(true);
  g.activeEngine.lightingMode = 'dusk';
  g.camera.zoom = 0.74;
  g.camera.panX = 0;
  g.camera.panY = 86;
});
await page.waitForTimeout(160);
await page.screenshot({ path: resolve('screenshots/dusk-city-mobile.png') });

// 11. 城市领土扩建规划视图（选中东城商贸平原 + 四角勘测旗 + 浮动扩地胶囊 + 底部扩建批复卡）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.exitShowcase(true);
  g.guideline.stop(g.engine, true);
  g.engine.mayorTier = 3;
  g.engine.cash = 6000;
  g.engine.drainEvents();
  g.vfx.reset();
  g.openExpandMode(3, 1);
});
await page.waitForTimeout(160);
await page.screenshot({ path: resolve('screenshots/land-expansion-mobile.png') });

// 12. 领土扩建完成后实景（解锁东城商贸平原 + 晴湾滨海走廊，动态 L 形边界与新领土建筑群！）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.confirmLandExpansion();
  g.engine.expandSector(1, 3);
  g.closeBuildPanel(true);
  for (let x = 7; x <= 14; x++) g.engine.build(x, 5, 'avenue');
  g.engine.build(12, 4, 'commercial');
  g.engine.build(13, 4, 'residential');
  g.engine.build(14, 4, 'plaza');
  g.engine.build(13, 6, 'residential');
  for (let y = 7; y <= 13; y++) g.engine.build(5, y, 'avenue');
  g.engine.build(4, 12, 'residential');
  g.engine.build(6, 12, 'park');
  g.engine.build(6, 13, 'commercial');
  g.engine.drainEvents();
  g.vfx.reset();
  g.panToTile(8.5, 7.5, { targetZoom: 0.7 });
});
await page.waitForTimeout(160);
await page.screenshot({ path: resolve('screenshots/land-expanded-mobile.png') });

// 13. 新版「道路与公交」建造托盘（柏油路 + 林荫道 + 公交枢纽 3D 绿盒预览）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.engine.mayorTier = 3;
  g.engine.cash = 15000;
  g.resetCamera();
  g.openBuildPanel('road', 'bus_stop');
  g.selectFacility('bus_stop');
  g.engine.drainEvents();
  g.vfx.reset();
});
await page.waitForTimeout(150);
await page.screenshot({ path: resolve('screenshots/tray-road-transit-mobile.png') });

// 14. 新版可翻页建造托盘与 8 座视频新建筑一览（电力翻页托盘 + 海洋馆/水上乐园/天际大酒店/泳池别墅/聚变穹顶/净水中心/竞技场/变电站）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.closeBuildPanel(true);
  g.engine.build(6, 4, 'grand_hotel');
  g.engine.build(7, 4, 'water_park');
  g.engine.build(8, 4, 'fusion_dome');
  g.engine.build(9, 4, 'substation');
  g.engine.build(7, 6, 'sports_arena');
  g.engine.build(8, 6, 'water_plant');
  g.engine.build(9, 6, 'villa');
  g.engine.build(10, 6, 'aquarium');
  g.engine.drainEvents();
  g.vfx.reset();
  g.openBuildPanel('power', 'fusion_dome');
  g.pendingPlacement = null;
  g.panToTile(8.0, 5.2, { targetZoom: 0.84 });
});
await page.waitForTimeout(160);
await page.screenshot({ path: resolve('screenshots/video-buildings-mobile.png') });

console.log('理想之城 POCKET MAYOR 全套 19 张新版移动端 UX 截图已生成至 screenshots/');
await browser.close();
