// 《理想之城 · POCKET MAYOR》全场景移动端 UX 视觉审查截图脚本（10 张场景覆盖新手引导、蓝图水电网、示范大都会与市政全流程）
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
await page.waitForTimeout(350);

// 1. 首页（阳光海滨微缩示范岛 + 履历 + 3 张地形卡）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.save.bestPop = 1680;
  g.save.bestTier = 5;
  g.save.totalBuilt = 96;
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/home-mobile.png') });

// 2. 新手引导 · 章节开场卡「01 · 小镇初建」
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.startNewCity('sunny_bay');
  g.guideline.introTimer = 0.85;
});
await page.waitForTimeout(120);
await page.screenshot({ path: resolve('screenshots/guideline-intro-mobile.png') });

// 3. 新手引导 Step 1 · 顾问气泡 + 金色虚线道路区 + 动效小手 + 任务进度胶囊
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.guideline.dismissIntro();
  g.selectFacility('road');
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/guideline-road-mobile.png') });

// 4. 新手引导 Step 3 · 电力蓝图建造模式（冷蓝蓝图网格 + 顶部供给进度条 + 流动黄色电网线 + 3D 绿盒 ✓/✕）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  const e = g.engine;
  e.build(3, 5, 'road');
  e.build(2, 5, 'road');
  e.build(4, 4, 'residential');
  e.build(6, 4, 'residential');
  e.build(4, 6, 'residential');
  g.guideline.syncProgress(e);
  e.drainEvents();
  g.vfx.banners = [];
  g.selectFacility('wind_turbine');
  g.pendingPlacement = { facilityId: 'wind_turbine', x: 2, y: 3, dragging: false };
});
await page.waitForTimeout(150);
await page.screenshot({ path: resolve('screenshots/guideline-power-mobile.png') });

// 5. 起步繁荣海滨小镇（晴昼全屏生态地貌 + 高速立交 + 黄金海滩浪花 + 消防局覆盖圈与 3D 放置确认）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.guideline.stop(g.engine, true);
  g.pendingPlacement = null;
  const e = g.engine;
  e.cash = 6800;
  for (let x = 1; x <= 8; x++) e.build(x, 5, 'road');
  for (let y = 3; y <= 8; y++) e.build(5, y, 'road');
  e.build(3, 4, 'residential');
  e.build(6, 4, 'commercial');
  e.build(7, 4, 'commercial');
  e.build(3, 6, 'residential');
  e.build(4, 6, 'park');
  e.build(6, 6, 'industrial');
  e.build(7, 6, 'industrial');
  e.build(1, 2, 'wind_turbine');
  e.build(2, 2, 'wind_turbine');
  e.build(8, 8, 'water_tower');
  e.build(3, 7, 'residential');
  for (let d = 0; d < 8; d++) e._advanceDay();
  e.drainEvents();
  g.vfx.banners = [];
  g.displayCash = e.cash;
  g.displayPop = e.stats.population;
  g.selectCategory('services');
  g.selectFacility('fire_station');
  g.pendingPlacement = { facilityId: 'fire_station', x: 4, y: 7, dragging: false };
  g.camera.zoom = 0.96;
  g.camera.panX = 0;
  g.camera.panY = 8;
});
await page.waitForTimeout(160);
await page.screenshot({ path: resolve('screenshots/city-early-mobile.png') });

// 6. 示范大都会观摩模式（Lv.5 天际湾：满屏天际线 + 摩天楼 H 停机坪 + 樱花公园 + 体育馆 + 观光塔 + 返回按钮）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.pendingPlacement = null;
  g.enterShowcase(true);
  g.camera.zoom = 1.04;
  g.camera.panX = 0;
  g.camera.panY = 62;
});
await page.waitForTimeout(160);
await page.screenshot({ path: resolve('screenshots/showcase-metropolis-mobile.png') });

// 7. 宏伟国际大都会暮光夜景（玩家城市 Lv.4 暮光灯火 + 摩天楼群）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.exitShowcase(true);
  const e = g.engine;
  e.mayorTier = 4;
  e.cash = 18000;
  for (let x = 1; x <= 9; x++) e.build(x, 5, 'avenue');
  for (let y = 2; y <= 8; y++) e.build(5, y, 'avenue');
  for (let x = 2; x <= 8; x++) e.build(x, 8, 'road');
  e.build(4, 7, 'fire_station');
  e.build(6, 7, 'police_station');
  e.build(4, 3, 'hospital');
  e.build(6, 3, 'school');
  e.build(7, 3, 'university');
  e.build(8, 4, 'bus_stop');
  e.build(2, 4, 'plaza');
  e.build(2, 6, 'stadium');
  e.build(8, 6, 'tower');
  e.build(3, 3, 'central_park');
  e.build(1, 3, 'solar_plant');
  e.build(1, 4, 'solar_plant');
  e.build(8, 9, 'water_pump');
  e.build(2, 7, 'residential');
  e.build(7, 7, 'commercial');
  e.build(3, 9, 'residential');
  e.build(4, 9, 'residential');
  e.build(6, 9, 'commercial');
  for (const t of e.grid) {
    if (!t.building) continue;
    if (t.building.id === 'city_hall') t.building.level = 3;
    if (t.building.id === 'residential' || t.building.id === 'commercial') {
      t.building.level = (t.x + t.y) % 2 === 0 ? 3 : 2;
      t.building.pop = t.building.id === 'residential' ? 140 : 0;
      t.building.jobs = t.building.id === 'commercial' ? 96 : 0;
    }
  }
  e.lightingMode = 'dusk';
  e.recompute();
  e._checkTierUps();
  e.drainEvents();
  g.vfx.banners = [];
  g.displayCash = e.cash;
  g.displayPop = e.stats.population;
  g.hoverTile = null;
  g.selectCategory('landmarks');
  g.camera.zoom = 0.9;
  g.camera.panX = 0;
  g.camera.panY = 12;
});
await page.waitForTimeout(180);
await page.screenshot({ path: resolve('screenshots/city-metropolis-mobile.png') });

// 8. 服务热力图层
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.engine.lightingMode = 'day';
  g.overlayMode = 'services';
  g.selectCategory('services');
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/overlay-services-mobile.png') });

// 9. 地块检视卡片
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.overlayMode = 'normal';
  g.selectTool('inspect');
  g.selectedTile = { x: 4, y: 3 };
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/inspector-mobile.png') });

// 10. 市政财政法令 & 市长晋升目标弹窗
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.engine.policies.green_subsidy = true;
  g.engine.policies.free_transit = true;
  g.engine.recompute();
  g.openOverlay('policy');
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/policy-mobile.png') });

await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.openOverlay('quests');
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/quests-mobile.png') });

console.log('理想之城 POCKET MAYOR 全套 11 张移动端 UX 截图已生成至 screenshots/');
await browser.close();
