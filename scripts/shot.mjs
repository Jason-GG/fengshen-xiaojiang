// 《斩光 · SLASH DRIFT》全场景 UX 视觉审查截图脚本：捕获首页、时停瞄准、高能连斩、首领战、肉鸽三选一、图鉴与结算截图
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
await page.waitForTimeout(420);

// 1. 主页（填入美观示例战绩）
await page.evaluate(() => {
  const g = window.__SLASH_DRIFT__;
  g.save.bestScore = 18450;
  g.save.bestWave = 12;
  g.save.bestCombo = 19;
  g.save.seenRelics = ['wall_ricochet', 'echo_phantom', 'chain_lightning', 'blade_orbit', 'singularity_pull', 'parry_supernova'];
});
await page.waitForTimeout(140);
await page.screenshot({ path: resolve('screenshots/home-mobile.png') });

// 2. 图鉴页
await page.evaluate(() => window.__SLASH_DRIFT__.openCodex());
await page.waitForTimeout(150);
await page.screenshot({ path: resolve('screenshots/codex-mobile.png') });

// 3. 时停瞄准 + 绝壁折光墙壁弹射预览！
await page.evaluate(() => {
  const g = window.__SLASH_DRIFT__;
  g.closeCodex();
  g.save.selectedBlade = 'prism';
  g.save.guideSeen = true;
  g.startRun();
  const e = g.engine;
  e.relics.blade_orbit = 2;
  e.relics.wall_ricochet = 1;
  e.waveBannerTimer = 0;
  e.enemies = [];
  e.spawns = [];
  e.player.x = 180;
  e.player.y = 620;
  e.player.charges = 2;
  e.score = 4280;
  e.combo = 5;
  e.comboTimer = 3.1;

  e._spawnEnemy('drone', 310, 505);
  e._spawnEnemy('turret', 405, 420);
  const aegis = e._spawnEnemy('aegis', 320, 325);
  aegis.angle = Math.PI * 0.75;
  e._spawnEnemy('bomber', 140, 360);
  e._spawnEnemy('lancer', 120, 490);
  e.bullets.push({
    id: 7001,
    x: 360,
    y: 460,
    vx: -90,
    vy: 90,
    radius: 7,
    color: '#E879F9',
    friendly: false,
    parried: false,
    damage: 1,
    life: 5,
  });
  e.beginAim(380, 445);
});
await page.waitForTimeout(180);
await page.screenshot({ path: resolve('screenshots/aim-mobile.png') });

// 4. 高能超载连斩 + 刀光断体闪电实战瞬间！
await page.evaluate(() => {
  const g = window.__SLASH_DRIFT__;
  const e = g.engine;
  e.relics.chain_lightning = 2;
  e.relics.cross_slash = 1;
  e.overdrive = true;
  e.combo = 11;
  e.comboTimer = 3.6;
  e.score = 9640;
  e.releaseAim();
  const evs = e.drainEvents();
  g.vfx.handleEvents(evs);
  g.vfx.addBanner('OVERDRIVE · 斩光超载！', '#FBBF24');
  g.vfx.step(0.05, g.H);
});
await page.waitForTimeout(80);
await page.screenshot({ path: resolve('screenshots/combat-mobile.png') });

// 5. 第 5 波星穹首领「炽阳玄枢」Boss 战
await page.evaluate(() => {
  const g = window.__SLASH_DRIFT__;
  const e = g.engine;
  e.startWave(5);
  e.waveBannerTimer = 0;
  e.enemies = [];
  e.spawns = [];
  e.bullets = [];
  e.lasers = [];
  g.vfx.reset(e.arena);
  e.player.x = 240;
  e.player.y = 650;
  e.player.barrier = 1;
  e.score = 12400;
  e.combo = 8;
  e.overdrive = true;
  const boss = e._spawnBoss(
    {
      id: 'solar_sentinel',
      wave: 5,
      name: '炽阳玄枢',
      en: 'SOLAR SENTINEL',
      subtitle: '星环护盾 · 弹反日轮',
      hp: 1150,
      radius: 36,
      color: '#FBBF24',
      accent: '#FB7185',
      score: 1500,
      petals: 3,
    },
    0,
    240,
    295
  );
  boss.hp = 680;
  e._spawnEnemy('drone', 125, 445);
  e._spawnEnemy('drone', 355, 445);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + 0.3;
    e._spawnEnemyBullet(240 + Math.cos(a) * 96, 295 + Math.sin(a) * 96, a, 145, '#FBBF24');
  }
  e.lasers.push({
    id: 8001,
    ownerId: boss.id,
    x: boss.x,
    y: boss.y,
    angle: Math.PI / 2 - 0.32,
    rotSpeed: 0,
    length: 520,
    charge: 0.45,
    active: 0.7,
    color: '#FBBF24',
  });
  e.beginAim(138, 452);
});
await page.waitForTimeout(160);
await page.screenshot({ path: resolve('screenshots/boss-mobile.png') });

// 6. 肉鸽三选一圣遗物界面
await page.evaluate(() => {
  const g = window.__SLASH_DRIFT__;
  g.engine.cancelAim();
  g.engine._openDraft();
});
await page.waitForTimeout(150);
await page.screenshot({ path: resolve('screenshots/draft-mobile.png') });

// 7. 结算页面（完整通关 15 波状态）
await page.evaluate(() => {
  const g = window.__SLASH_DRIFT__;
  g.engine.wave = 15;
  g.engine.enemies = [];
  g.engine.bullets = [];
  g.engine.lasers = [];
  g.engine.relics = { wall_ricochet: 2, echo_phantom: 1, chain_lightning: 2, blade_orbit: 1 };
  g.engine.kills = 86;
  g.engine.parries = 14;
  g.engine.maxCombo = 19;
  g.engine.score = 18450;
  g.engine._finishRun('victory');
});
await page.waitForTimeout(150);
await page.screenshot({ path: resolve('screenshots/summary-mobile.png') });

console.log('斩光 SLASH DRIFT 全套 7 张 UX 截图已生成至 screenshots/（home, codex, aim, combat, boss, draft, summary）');
await browser.close();
