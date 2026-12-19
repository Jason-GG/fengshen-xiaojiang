// 《理想之城 · POCKET MAYOR》全场景移动端 UX 视觉审查截图脚本（7 张场景覆盖全部核心玩法）
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, unlinkSync } from 'node:fs';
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
for (const old of ['aim-mobile.png', 'boss-mobile.png', 'codex-mobile.png', 'combat-mobile.png', 'draft-mobile.png', 'summary-mobile.png']) {
  const p = resolve('screenshots', old);
  if (existsSync(p)) unlinkSync(p);
}

const browser = await chromium.launch({
  executablePath: findChrome(),
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files'],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto('file://' + resolve('dist/web/index.html'));
await page.waitForTimeout(350);

// 1. 首页（展示漂浮 2.5D 微缩岛屿、履历与 3 张地形卡）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.save.bestPop = 1280;
  g.save.bestTier = 5;
  g.save.totalBuilt = 96;
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/home-mobile.png') });

// 2. 起步繁荣海滨小镇（晴昼 + 放置消防局覆盖半径预览）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.startNewCity('sunny_bay');
  const e = g.engine;
  e.cash = 6000;
  for (let x = 2; x <= 8; x++) e.build(x, 5, 'road');
  for (let y = 3; y <= 8; y++) e.build(5, y, 'road');
  e.build(3, 4, 'residential');
  e.build(4, 4, 'residential');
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
  g.selectCategory('services');
  g.selectFacility('fire_station');
  g.hoverTile = { x: 4, y: 7 };
  g.camera.zoom = 0.78;
});
await page.waitForTimeout(160);
await page.screenshot({ path: resolve('screenshots/city-early-mobile.png') });

// 3. 宏伟国际大都会（暮光夜景 + 摩天楼、观光塔、体育馆、植物园、车流与林荫大道）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  const e = g.engine;
  e.mayorTier = 4;
  e.cash = 18000;
  // 升级林荫大道主干道网
  for (let x = 2; x <= 9; x++) e.build(x, 5, 'avenue');
  for (let y = 2; y <= 8; y++) e.build(5, y, 'avenue');
  for (let x = 2; x <= 8; x++) e.build(x, 8, 'road');
  // 丰富所有核心市政设施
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

  // 将主力分区升至 Lv.2 / Lv.3 打造天际线
  for (const t of e.grid) {
    if (!t.building) continue;
    if (t.building.id === 'city_hall') t.building.level = 3;
    if (t.building.id === 'residential' || t.building.id === 'commercial') {
      t.building.level = (t.x + t.y) % 2 === 0 ? 3 : 2;
      t.building.pop = t.building.id === 'residential' ? 135 : 0;
      t.building.jobs = t.building.id === 'commercial' ? 92 : 0;
    }
  }
  e.lightingMode = 'dusk';
  e.recompute();
  e._checkTierUps();
  e.drainEvents();
  g.vfx.banners = [];
  g.hoverTile = null;
  g.selectCategory('landmarks');
  g.camera.zoom = 0.74;
  g.camera.panX = 0;
  g.camera.panY = 14;
});
await page.waitForTimeout(180);
await page.screenshot({ path: resolve('screenshots/city-metropolis-mobile.png') });

// 4. 服务热力图层（晴昼服务覆盖热力视角）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.engine.lightingMode = 'day';
  g.overlayMode = 'services';
  g.selectCategory('utilities');
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/overlay-services-mobile.png') });

// 5. 地块检视卡片（点击 Lv.3 市政厅 / 住宅区 + 覆盖圈）
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.overlayMode = 'normal';
  g.selectTool('inspect');
  g.selectedTile = { x: 4, y: 3 }; // 中心医院（带 4.6 格覆盖圈与详情）
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/inspector-mobile.png') });

// 6. 市政财政与法令弹窗
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.engine.policies.green_subsidy = true;
  g.engine.policies.free_transit = true;
  g.engine.recompute();
  g.openOverlay('policy');
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/policy-mobile.png') });

// 7. 市长晋升与建设目标弹窗
await page.evaluate(() => {
  const g = window.__POCKET_MAYOR__;
  g.openOverlay('quests');
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/quests-mobile.png') });

console.log('理想之城 POCKET MAYOR 全套 7 张移动端 UX 截图已生成至 screenshots/');
await browser.close();
