// 《理想之城 · POCKET MAYOR》H5 浏览器 Playwright 双端（宽屏横屏 + 移动竖屏）端到端交互测试：node scripts/e2e.mjs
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
  args: [
    '--no-sandbox',
    '--allow-file-access-from-files',
    '--autoplay-policy=no-user-gesture-required',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
  ],
});
const url = 'file://' + resolve('dist/web/index.html');
const errors = [];

function makeHelpers(page) {
  const logicalToCss = async (x, y) =>
    page.evaluate(
      ([lx, ly]) => {
        const g = window.__POCKET_MAYOR__;
        const r = document.getElementById('game').getBoundingClientRect();
        return [r.left + (lx * r.width) / g.W, r.top + (ly * r.height) / g.H];
      },
      [x, y]
    );
  const tapLogical = async (x, y) => {
    const [px, py] = await logicalToCss(x, y);
    await page.mouse.click(px, py);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  };
  const tapButton = async (label) => {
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
  };
  const tapTile = async (gx, gy) => {
    const pos = await page.evaluate(
      ([x, y]) => {
        const g = window.__POCKET_MAYOR__;
        return g.renderer.gridToScreen(x, y, g.camera, g.H, g.W);
      },
      [gx, gy]
    );
    await tapLogical(pos[0], pos[1]);
  };
  return { logicalToCss, tapLogical, tapButton, tapTile };
}

// =========================================================================
// PART A：宽屏横屏天际线模式（1280×720）完整管理流 + 小地图 + 轨交曲线标高 + 48×48 拓城
// =========================================================================
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[landscape console.error] ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push('[landscape pageerror] ' + e.message));
  await page.goto(url);
  await page.waitForTimeout(450);

  const { tapLogical, tapButton, tapTile } = makeHelpers(page);

  console.log('1. [宽屏横屏 1280×720] 验证全屏宽屏逻辑尺寸、默认原版 2.5D 视图、3D WebGL 就绪、图集加载与章节01');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.isLandscape), true);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.renderMode), '2d', '默认应启动原版 2.5D 视图');
  assert.equal(await page.evaluate(() => !!window.__POCKET_MAYOR__.scene3d?.ready), true, 'Three.js Scene3D 应就绪待切换');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.W)) >= 1000);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.H), 600);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.assets.isAllReady()), true);

  await tapLogical(533, 300);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'road');

  console.log('2. [宽屏横屏] 跳过引导 -> 信息视图面板 -> 速度控制 -> 战术小地图点击导航 -> 全览');
  await tapButton('跳过引导');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.active), false);

  await tapButton('信息视图');
  await tapButton('视图:轨交');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlayMode), 'transit');
  await tapButton('视图:实景');
  await tapButton('关闭');

  await tapButton('速度:2x');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.speed), 2);
  await tapButton('速度:1x');

  // 点击右上角交互式 48×48 战术小地图跳转相机
  const panBefore = await page.evaluate(() => ({ ...window.__POCKET_MAYOR__.camera }));
  const mmSpot = await page.evaluate(() => {
    const mm = window.__POCKET_MAYOR__.renderer.minimapRect;
    return mm ? { x: mm.x + mm.w * 0.28, y: mm.y + mm.h * 0.32 } : null;
  });
  assert.ok(mmSpot, '宽屏右上角应渲染可交互战术小地图');
  await tapLogical(mmSpot.x, mmSpot.y);
  const panAfter = await page.evaluate(() => ({ ...window.__POCKET_MAYOR__.camera }));
  assert.ok(
    Math.abs(panAfter.panX - panBefore.panX) > 20 || Math.abs(panAfter.panY - panBefore.panY) > 20,
    '点击战术小地图应立即平滑跳转主相机'
  );

  // 点击全览缩放至广角宏观视野
  await tapButton('全览');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.camera.zoom)) <= 0.9);

  console.log('3. [宽屏横屏] 轨交工具抽屉（直线/曲线 + 标高 +10m/-10m）-> 跨河铁路 + 市中心火车站 + 高架轻轨 + 48×48 扩地');
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.engine.mayorTier = 3;
    g.engine.cash = 35000;
    g.resetCamera();
  });

  await tapButton('轨交按钮');
  await tapButton('工具:曲线');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.networkToolMode), 'curve');
  await tapButton('标高升高');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.networkElevation), 10);
  await tapButton('设施:高架轻轨');
  const hxHy = await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.cityHallPos);
  await tapTile(hxHy[0] - 2, hxHy[1] + 2);
  await tapButton('确认铺路');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.metroTiles)) >= 1, '应成功建造高架轻轨');

  await tapButton('设施:中心车站');
  await tapButton('确认建造');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.rail_hub)) >= 1, '应成功建造市中心火车站');

  // 切换到道路抽屉建造城市高速
  await tapButton('道路按钮');
  await tapButton('设施:城市高速');
  await tapTile(hxHy[0] + 2, hxHy[1] + 1);
  await tapButton('确认铺路');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.highwayTiles)) >= 1, '应成功建造城市高速');

  // 48×48 领土扩建
  await tapButton('分类:扩建领土');
  await tapButton('确认扩地');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.expandedSectors), 1);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.unlockedTiles), 320);

  // 世界著名地标奇观抽屉分页、建造全部6大国际地标并校验 3D WebGL 渲染零报错
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.engine.mayorTier = 5;
    g.engine.cash = 200000;
    g.resetCamera();
  });
  await tapButton('分类:城市地标');
  await tapButton('设施:埃菲尔塔');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.eiffel_tower), 1, '应成功建造埃菲尔铁塔');
  await tapButton('设施:东京铁塔');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.tokyo_tower), 1, '应成功建造东京铁塔');
  await tapButton('托盘右翻');
  await tapButton('设施:大本钟');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.big_ben), 1, '分页后应成功建造大本钟');
  await tapButton('设施:歌剧院');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.opera_house), 1, '分页后应成功建造悉尼歌剧院');
  await tapButton('设施:自由女神');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.statue_liberty), 1, '分页后应成功建造自由女神像');
  await tapButton('设施:哈利法塔');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.burj_khalifa), 1, '分页后应成功建造 Lv.5 终极奇观哈利法塔');
  await tapButton('托盘右翻');
  await tapButton('设施:湖心宫殿');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.lake_palace), 1, '应成功自动吸附 2×2 湖面并建造湖心观澜宫殿');
  await tapButton('关闭');

  // 公园文娱抽屉建造 2×2 翠湖生态大公园 + 三大自然秘境度假村（海滨/河畔/森林）
  await tapButton('分类:公园文娱');
  await tapButton('设施:翠湖公园');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.lake_park), 1, '应成功建造 2×2 翠湖生态大公园');
  await tapButton('托盘右翻');
  await tapButton('设施:海滨度假');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.ocean_resort), 1, '应成功自动吸附湾滩并建造 2×2 海滨度假村');
  await tapButton('设施:河畔度假');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.river_resort), 1, '应成功自动吸附水岸并建造 2×2 河畔度假村');
  await tapButton('设施:森林度假');
  await tapButton('确认建造');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.forest_resort), 1, '应成功自动吸附松林并建造 2×2 森林度假村');
  await tapButton('关闭');

  // 2.5D <-> 3D 分段切换、3D 360° 轨道旋转、倾角切换与射线拾取回环精度校验
  await tapButton('切换3D');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.renderMode), '3d', '点击 3D 分段钮应平滑切入 3D 视图');

  const yawBefore = await page.evaluate(() => window.__POCKET_MAYOR__.camera.yaw);
  await tapButton('右旋视角');
  const yawAfter = await page.evaluate(() => window.__POCKET_MAYOR__.camera.yaw);
  assert.ok(Math.abs(yawAfter - yawBefore) > 0.5, '点击右旋视角应旋转 3D 镜头方位角');

  const pitchBefore = await page.evaluate(() => window.__POCKET_MAYOR__.camera.pitch);
  await tapButton('切换倾角');
  const pitchAfter = await page.evaluate(() => window.__POCKET_MAYOR__.camera.pitch);
  assert.ok(Math.abs(pitchAfter - pitchBefore) > 0.15, '点击切换倾角应改变 3D 镜头俯仰角');

  const pickCheck = await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    const [tx, ty] = g.engine.stats.cityHallPos;
    const [sx, sy] = g.renderer.gridToScreen(tx, ty, g.camera, g.H, g.W);
    const back = g.renderer.screenToGrid(sx, sy, g.camera, g.H, g.W);
    return { tx, ty, back };
  });
  assert.deepEqual(pickCheck.back, { x: pickCheck.tx, y: pickCheck.ty }, '旋转 3D 视角后 gridToScreen -> screenToGrid 射线拾取应零偏差');

  await tapButton('切换2.5D');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.renderMode), '2d', '点击 2.5D 分段钮应平滑切回原版 2.5D 视图');
  await tapButton('切换3D');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.renderMode), '3d', '再次点击 3D 应切回 3D 视图');
  await page.reload();
  await page.waitForTimeout(380);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.renderMode), '3d', '刷新后应持久化保留用户选中的 3D 视图模式');
  await tapButton('切换2.5D');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.renderMode), '2d', '切回 2.5D 模式应恢复原版视图');
  await page.evaluate(() => window.__POCKET_MAYOR__.resetCamera());

  // 规划蓝图布局指南面板 + 2.5D/3D 蓝图热区叠加层 + 示范城 7 区交互导览 + 只读检视 + 46/46 示范城预设开局校验
  await tapButton('蓝图指南');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlay), 'blueprint', '点击蓝图按钮应打开规划蓝图布局指南');
  await tapButton('分区:海滨度假');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.blueprintDistrict), 'ocean_bay');
  await tapButton('蓝图:定位此区');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlayMode), 'blueprint', '飞往蓝图分区后应激活地图蓝图热区视图');
  await tapButton('切换3D');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.renderMode), '3d', '规划蓝图热区叠层应在 3D 视图下无错渲染');
  await tapButton('切换2.5D');
  await page.evaluate(() => window.__POCKET_MAYOR__.setOverlayMode('normal'));

  await tapButton('示范城');
  await tapButton('确认观摩');
  await page.waitForFunction(() => window.__POCKET_MAYOR__.visitingShowcase === true, null, { timeout: 60000 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.visitingShowcase), true);
  await tapButton('导览:世界奇观');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.showcaseTourDistrict), 'wonders_skyline');
  const [scHx, scHy] = await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    const [hx, hy] = g.showcaseEngine.stats.cityHallPos;
    g.panToTile(hx, hy, { targetZoom: 0.9 });
    g.draw();
    return [hx, hy];
  });
  await tapTile(scHx, scHy);
  const readOnlyCheck = await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    const btns = g.buttons.map((b) => b.label);
    return { selected: !!g.selectedTile, hasDelete: btns.includes('拆除当前'), hasKnowledge: btns.includes('城规知识卡') };
  });
  assert.equal(readOnlyCheck.selected, true, '示范城观摩应支持点击建筑弹出只读检视面板');
  assert.equal(readOnlyCheck.hasDelete, false, '示范城只读检视不应暴露拆除按钮');
  assert.equal(readOnlyCheck.hasKnowledge, true, '示范城只读检视应提供城规知识卡入口');

  await tapButton('示范城开局');
  await page.waitForTimeout(260);
  const presetCheck = await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    const counts = g.engine.stats.counts || {};
    const builtTypes = Object.keys(counts).filter((k) => counts[k] > 0).length;
    return { visiting: g.visitingShowcase, builtTypes, sectors: g.engine.stats.unlockedSectors, grade: g.engine.stats.cityGrade };
  });
  assert.equal(presetCheck.visiting, false, '点击示范城开局应载入为可游玩城市');
  assert.equal(presetCheck.builtTypes, 55, '可游玩示范城预设应 100% 包含全部 55 类现代都市与城防军政设施');
  assert.equal(presetCheck.sectors, 16, '可游玩示范城预设应解锁 16 个行政区');
  assert.equal(presetCheck.grade, 'S', '可游玩示范城预设应为 S 级');

  // 现代都市争霸：3D PBR 校验 + 城防工事建造面板 + 现代五兵种整编 + 90 秒 AI 要塞攻城实战 + 迎战 AI 电脑守城演习全流程校验
  console.log('3.5 [宽屏横屏] 现代都市城防工事与争霸（3D 视图、防务建造面板、五兵种整编、攻打 AI 要塞、守城演习）');
  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.engine.warSupplies = 500;
    g.engine.cash = 100000;
  });
  await tapButton('切换3D');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.renderMode), '3d', '55 类现代大都会（含9项城防军政）应在 3D 视图零报错渲染');
  await tapButton('切换2.5D');

  // 打开底部「🛡 防务」建造抽屉，校验全部城防与军政设施可点选建造
  await tapButton('分类:城防军政');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.buildPanel), 'defense', '点击底部防务按钮应展开现代城防军政建造抽屉');
  await tapButton('设施:哨戒塔');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.selectedFacility), 'sentry_turret', '应可选中脉冲哨戒塔进入建造预览');
  await page.evaluate(() => window.__POCKET_MAYOR__.closeBuildPanel(true));

  await tapButton('征伐');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.overlay), 'war', '点击争霸应打开现代都市争霸指挥中心弹窗');
  await tapButton('征伐标签:roster');
  await tapButton('一键整编军团');
  await tapButton('招募守城:vanguard');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.army.vanguard)) >= 1, '应成功编入重装先锋加入远征特遣队');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.army.breacher)) >= 1, '一键整编应成功编入破壁工兵');

  // 3.5a) 进攻 AI 电脑现代都市
  await tapButton('征伐标签:ai');
  await tapButton('出征:AI-PORT01');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.screen), 'battle', '点击出征应进入 90 秒现代都市攻防战场');

  const deployScreenPt = await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    const dp = g.battle.deployTiles[0];
    return dp ? g.renderer.gridToScreen(dp.x, dp.y, g.battleCam, g.H, g.W) : null;
  });
  assert.ok(deployScreenPt, '战场应提供可点击部署坐标');
  await tapLogical(deployScreenPt[0], deployScreenPt[1]);
  await tapButton('战术:holo_shield');
  await tapButton('战术:overdrive');
  await page.waitForTimeout(260);
  await tapButton('攻城收兵');
  assert.ok((await page.evaluate(() => !!window.__POCKET_MAYOR__.battleResult)), '点击收兵应生成现代都市攻防战果卡');
  await tapButton('返回我的城市');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.screen), 'playing', '战后应顺滑返回城市主视角');

  // 3.5b) 迎战 AI 电脑突袭守城演习（玩家守卫自己的真实城市！）
  await tapButton('征伐');
  await tapButton('征伐标签:ai');
  await tapButton('守城演习:standard');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.battle?.mode), 'defense', '点击标准守城演习应进入防御模式');
  await tapButton('战术:grid_overcharge');
  await tapButton('战术:emp_pulse');
  await page.waitForTimeout(240);
  await tapButton('攻城收兵');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.battleResult?.mode), 'defense', '守城演习结束应展示守城嘉奖结算卡');
  await tapButton('返回我的城市');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.screen), 'playing', '守城演习结束后应返回城市主视角');

  // 横屏 <-> 竖屏实时切换校验
  await tapButton('切换横竖屏');
  await page.waitForTimeout(160);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.isLandscape), false, '点击竖屏切换钮应切入竖屏模式');
  await ctx.close();
}

// =========================================================================
// PART B：移动端竖屏（390×844）完整新手引导、法典百科、全托盘与刷新存档回归
// =========================================================================
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[portrait console.error] ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push('[portrait pageerror] ' + e.message));
  await page.goto(url);
  await page.waitForTimeout(450);

  const { tapLogical, tapButton, tapTile } = makeHelpers(page);

  console.log('4. [移动竖屏 390×844] 完整引导流程：道路 -> 住宅 -> 电力 -> 水源 -> Lv.36 示范大都会 -> 领奖');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.isLandscape), false);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'intro');
  await tapLogical(240, 420);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'road');

  const roadFirst = await page.evaluate(() => window.__POCKET_MAYOR__.guideline.getTargetTiles(window.__POCKET_MAYOR__.engine)[0]);
  await tapButton('道路按钮');
  await tapTile(roadFirst.x, roadFirst.y);
  await tapButton('确认铺路');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'residential');

  await tapButton('住宅按钮');
  for (let i = 0; i < 3; i++) {
    await tapButton('设施:住宅区');
    await tapButton('确认建造');
  }
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.residential), 3);
  await tapButton('引导任务');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'power');

  await tapButton('服务按钮');
  await tapButton('资源:电力');
  await tapButton('设施:风力电');
  await tapButton('确认建造');
  await tapButton('引导任务');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'water');

  await tapButton('服务按钮');
  await tapButton('资源:水源');
  await tapButton('设施:水塔');
  await tapButton('确认建造');
  await tapButton('引导任务');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.currentStep.id), 'visit');

  await tapButton('引导任务');
  await tapButton('确认观摩');
  await page.waitForFunction(() => window.__POCKET_MAYOR__.visitingShowcase === true, null, { timeout: 60000 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.visitingShowcase), true);
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.activeEngine.stats.railTiles)) >= 10);
  await tapButton('返回城市');
  await page.waitForFunction(() => window.__POCKET_MAYOR__.visitingShowcase === false, null, { timeout: 60000 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.visitingShowcase), false);
  await tapButton('领取引导奖励');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.guideline.active), false);

  console.log('5. [移动竖屏] 百科问答、法典、服务菜单轨交托盘、扩地与刷新持久化校验');
  await tapButton('百科');
  await tapButton('百科:quiz');
  await tapButton('选项:B');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.solvedQuizzes.length)) >= 1);
  await tapButton('关闭');

  await tapButton('法典');
  await tapButton('规则:基建');
  await tapButton('关闭');

  await page.evaluate(() => {
    const g = window.__POCKET_MAYOR__;
    g.engine.mayorTier = 3;
    g.engine.cash = 25000;
    g.resetCamera();
  });

  await tapButton('服务按钮');
  await tapButton('分类:轨道交通');
  await tapButton('托盘左翻');
  await tapButton('设施:公交站');
  await tapButton('确认建造');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.bus_stop)) >= 1);
  await tapButton('托盘右翻');
  await tapButton('设施:中心车站');
  await tapButton('确认建造');
  assert.ok((await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.rail_hub)) >= 1);
  await tapButton('关闭面板');

  await tapButton('服务按钮');
  await tapButton('分类:扩建领土');
  await tapButton('确认扩地');
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.expandedSectors), 1);
  await tapButton('关闭面板');

  await page.reload();
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.residential), 3);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.counts.bus_stop), 1);
  assert.equal(await page.evaluate(() => window.__POCKET_MAYOR__.engine.stats.expandedSectors), 1);
  await ctx.close();
}

if (errors.length) {
  console.error('控制台错误:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('\nH5 浏览器双端（1280×720 宽屏天际线模式 + 390×844 移动竖屏模式）E2E 检查全部通过，零控制台错误！');
}
await browser.close();
