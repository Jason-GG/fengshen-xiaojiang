// 《理想之城 · POCKET MAYOR》宽屏横屏（1280×720）+ 移动竖屏（390×844）全场景视觉审查截图脚本
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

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

mkdirSync(resolve('screenshots'), { recursive: true });

const browser = await chromium.launch({
  executablePath: findChrome(),
  headless: true,
  args: [
    '--no-sandbox',
    '--allow-file-access-from-files',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
  ],
});

// ============ 1. 宽屏横屏天际线模式（1280×720）核心截图 ============
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('file://' + resolve('dist/web/index.html'));
  await page.waitForFunction(() => window.__POCKET_MAYOR__ && window.__POCKET_MAYOR__.assets.isAllReady(), { timeout: 10000 });
  await page.waitForTimeout(200);

  // L0. 默认原版 2.5D 视图大都会全景（验证默认启动原版 2.5D + 右上 2.5D|3D 分段切换条）
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.guideline.stop(g.engine, true);
    g.enterShowcase(true);
    for (let i = 0; i < 20; i++) g.activeEngine.step(0.05);
    g.setRenderMode('2d', { persist: false, silent: true });
    g.panToTile(26, 24, { targetZoom: 0.72 });
  });
  await page.waitForTimeout(220);
  await page.screenshot({ path: resolve('screenshots/landscape-25d-original.png') });

  // L1. 宽屏 Lv.36 天际湾大都会 3D 全景（基于 2.5D 实景忠实重建的 3D 建筑群、有机草坪海岸、跨河铁路桥与高架轻轨）
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.setRenderMode('3d', { persist: false, silent: true });
    g.panToTile(26, 24, { targetZoom: 0.72 });
  });
  await page.waitForTimeout(260);
  await page.screenshot({ path: resolve('screenshots/landscape-metropolis.png') });

  // L1b. 宽屏街景近景特写：3D 立体轿车/出租车/公交车/货车右行车道、人行道漫步市民与建筑光照遮挡校验
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    for (let i = 0; i < 16; i++) g.activeEngine.step(0.05);
    g.panToTile(24, 24, { targetZoom: 1.42 });
  });
  await page.waitForTimeout(220);
  await page.screenshot({ path: resolve('screenshots/landscape-street-life.png') });

  // L1c. 宽屏 3D 自由轨道旋转 + 低倾角暮光夜景天际线（检验 360° 视角、夜景灯火、聚变穹顶/电视塔航标与车灯）
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.activeEngine.lightingMode = 'dusk';
    g.camera.yaw = Math.PI * 0.72;
    g.camera.pitch = 0.44;
    g.panToTile(25, 24, { targetZoom: 1.05 });
  });
  await page.waitForTimeout(240);
  await page.screenshot({ path: resolve('screenshots/landscape-3d-orbit-night.png') });

  // 恢复日间与标准视角继续后续截图
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.activeEngine.lightingMode = 'day';
    g.resetCamera();
  });

  // L2. 宽屏轨交规划模式：左侧直线/曲线+标高工具栏 + 跨河曲线双向铁路蓝图遥测浮标 + 底部全宽管理栏
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.exitShowcase(true);
    g.guideline.stop(g.engine, true);
    g.engine.mayorTier = 3;
    g.engine.cash = 50000;
    g.engine.expandSector(4, 2);
    g.engine.expandSector(4, 3);
    for (let x = 21; x <= 32; x++) g.engine.build(x, 23, 'avenue');
    g.engine.build(23, 21, 'residential');
    g.engine.build(24, 21, 'commercial');
    g.engine.build(25, 21, 'grand_hotel');
    g.engine.build(26, 22, 'rail_hub');
    for (let x = 27; x <= 31; x++) g.engine.build(x, 22, 'rail_track', { elevation: 0 });
    g.engine.build(22, 24, 'metro_station');
    for (let x = 23; x <= 28; x++) g.engine.build(x, 24, 'metro_track', { elevation: 10 });
    g.engine.drainEvents();
    g.vfx.reset();
    g.openBuildPanel('transit', 'rail_track');
    g.setNetworkToolMode('curve');
    g.setNetworkElevation(0);
    g.pendingRoad = {
      start: { x: 31, y: 22 },
      end: { x: 37, y: 25 },
      cells: g._computeRoadCorridor({ x: 31, y: 22 }, { x: 37, y: 25 }, 'curve'),
      facilityId: 'rail_track',
      dragging: false,
    };
    g.panToTile(31, 23.5, { targetZoom: 0.78 });
  });
  await page.waitForTimeout(180);
  await page.screenshot({ path: resolve('screenshots/landscape-transit-planner.png') });

  // L3. 宽屏 48×48 全览 + 左侧信息视图面板（交通轨交视图）+ 战术小地图
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.pendingRoad = null;
    g.closeBuildPanel(true);
    g.infoPanelOpen = true;
    g.setOverlayMode('transit');
    g.fitCity(true);
  });
  await page.waitForTimeout(180);
  await page.screenshot({ path: resolve('screenshots/landscape-macro-infoview.png') });

  // L4. 宽屏 48×48 领土扩建规划视图（36 行政区四向扩张）
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.infoPanelOpen = false;
    g.setOverlayMode('normal');
    g.openExpandMode(2, 1);
    g.panToTile(23.5, 18, { targetZoom: 0.56 });
  });
  await page.waitForTimeout(180);
  await page.screenshot({ path: resolve('screenshots/landscape-land-expansion.png') });

  await ctx.close();
}

// ============ 2. 移动竖屏（390×844）兼容验证截图 ============
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('file://' + resolve('dist/web/index.html'));
  await page.waitForFunction(() => window.__POCKET_MAYOR__ && window.__POCKET_MAYOR__.assets.isAllReady(), { timeout: 10000 });
  await page.waitForTimeout(200);

  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.guideline.dismissIntro();
    g.guideline.stop(g.engine, true);
    g.engine.mayorTier = 3;
    g.engine.cash = 20000;
    const [hx, hy] = g.engine.stats.cityHallPos;
    g.engine.build(hx - 1, hy, 'residential');
    g.engine.build(hx + 1, hy, 'commercial');
    g.engine.build(hx - 2, hy + 1, 'avenue');
    g.engine.build(hx - 2, hy + 1, 'metro_track', { elevation: 10 });
    g.engine.build(hx + 2, hy + 2, 'rail_hub');
    g.engine.drainEvents();
    g.vfx.reset();
    g.openBuildPanel('transit', 'rail_track');
  });
  await page.waitForTimeout(160);
  await page.screenshot({ path: resolve('screenshots/portrait-transit-mobile.png') });

  // 竖屏 3D 模式截图：检验移动端窄屏下 2.5D|3D 分段切换 + 第二行轨道控制条（⟲/⟳/📐）零重叠
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.closeBuildPanel(true);
    g.setRenderMode('3d', { persist: false, silent: true });
    g.panToTile(g.engine.stats.cityHallPos[0], g.engine.stats.cityHallPos[1], { targetZoom: 0.95 });
  });
  await page.waitForTimeout(240);
  await page.screenshot({ path: resolve('screenshots/portrait-3d-mobile.png') });

  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.setRenderMode('2d', { persist: false, silent: true });
    g.openAlmanac('rail_hub', 'cards');
  });
  await page.waitForTimeout(140);
  await page.screenshot({ path: resolve('screenshots/almanac-mobile.png') });

  await ctx.close();
}

console.log('理想之城 POCKET MAYOR 宽屏横屏 + 移动竖屏视觉审查截图已生成至 screenshots/');
await browser.close();
