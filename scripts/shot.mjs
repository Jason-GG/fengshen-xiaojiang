// 封神小将 3.0 · 视觉审查截图脚本：捕获首页、实战、天命三选一、福利中心、装备库、藏兵阁、神通商店、宝匣与商城截图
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
await page.waitForTimeout(450);
await page.screenshot({ path: resolve('screenshots/home-mobile.png') });

await page.evaluate(() => {
  window.__YUNSHAN__.overlay = 'welfare';
});
await page.waitForTimeout(200);
await page.screenshot({ path: resolve('screenshots/welfare-mobile.png') });

await page.evaluate(() => {
  window.__YUNSHAN__.goHome();
  window.__YUNSHAN__.openWarehouse();
});
await page.waitForTimeout(220);
await page.screenshot({ path: resolve('screenshots/warehouse-mobile.png') });

await page.evaluate(() => {
  window.__YUNSHAN__.overlay = 'armory';
});
await page.waitForTimeout(220);
await page.screenshot({ path: resolve('screenshots/armory-mobile.png') });

await page.evaluate(() => {
  window.__YUNSHAN__.goHome();
  window.__YUNSHAN__.openShop(true);
});
await page.waitForTimeout(220);
await page.screenshot({ path: resolve('screenshots/shop-mobile.png') });

await page.evaluate(() => {
  window.__YUNSHAN__.goHome();
  window.__YUNSHAN__.overlay = 'gacha';
});
await page.waitForTimeout(200);
await page.screenshot({ path: resolve('screenshots/gacha-mobile.png') });

await page.evaluate(() => {
  window.__YUNSHAN__.goHome();
  window.__YUNSHAN__.overlay = 'mall';
});
await page.waitForTimeout(200);
await page.screenshot({ path: resolve('screenshots/mall-mobile.png') });

await page.evaluate(() => {
  window.__YUNSHAN__.goHome();
  window.__YUNSHAN__.overlay = 'signin';
});
await page.waitForTimeout(200);
await page.screenshot({ path: resolve('screenshots/signin-mobile.png') });

// 捕获 3.0 实景 Boss 战斗截图（展示双桥、旋转封神灵坛、Boss王座预警圈、满怒奥义、李氏/铁壁羁绊、5×3 发光共鸣连线！）
await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.save.guideDone = true;
  g.startBattle({ mode: 'campaign' });
  const b = g.battle;
  // 摆出华丽 5×3 共鸣阵型：盾护弓 + 刀刺合击 + 哪吒/金吒/杨戬三仙同阵！
  b.dropTrayItem('player', 1, 0, 0); // 盾
  b.dropTrayItem('player', 2, 1, 0); // 弓（激活盾护连射）
  b.dropTrayItem('player', 3, 0, 3); // 刀
  b.dropTrayItem('player', 4, 0, 4); // 刺（激活锋矢合击）
  b.dropTrayItem('player', 0, 1, 1); // 哪吒
  b.sides.player.tray = [
    { kind: 'hero', heroId: 'jinzha', copies: 2, level: 2 },
    { kind: 'hero', heroId: 'yangjian', copies: 2, level: 2 },
    { kind: 'hero', heroId: 'nezha', copies: 1, level: 1 },
    { kind: 'troop', troopId: 'shield', copies: 1, level: 1 },
    { kind: 'hero', heroId: 'leizhenzi', copies: 1, level: 1 },
  ];
  b.dropTrayItem('player', 0, 1, 2); // 金吒（激活李氏+同门共鸣）
  b.dropTrayItem('player', 1, 1, 3); // 杨戬
  b.sides.player.tray[0] = { kind: 'troop', troopId: 'archer', copies: 1, level: 1 };
  b.sides.player.tray[1] = { kind: 'hero', heroId: 'dengchanyu', copies: 1, level: 1 };

  for (let i = 0; i < 190; i++) {
    b.step(0.05);
    if (b.pendingBlessings) b.chooseBlessing(b.pendingBlessings.choices[0].id, 'player');
  }
  // 让哪吒满怒气展示炫酷奥义就绪微光，并保留震撼连斩态
  if (b.sides.player.heroUlts.nezha) {
    b.sides.player.heroUlts.nezha.rage = 100;
    b.sides.player.heroUlts.nezha.ready = true;
  }
  b.comboCount = 6;
  b.comboTimer = 3.5;
  b.altarControl = 75;
  b.altarOwner = 'player';
  g.vfx.ultCutIn = null;
  g.toast = null;
});
await page.waitForTimeout(220);
await page.screenshot({ path: resolve('screenshots/battle-mobile.png') });

// 捕获肉鸽「封神天命 · 三选一」弹窗截图！
await page.evaluate(() => {
  window.__YUNSHAN__.battle._triggerPlayerBlessingDraft('占领封神灵坛 · 天命赐福');
});
await page.waitForTimeout(220);
await page.screenshot({ path: resolve('screenshots/blessing-mobile.png') });

console.log('3.0 截图已更新至 screenshots/（home, welfare, battle, blessing, warehouse, armory, shop, gacha, mall, signin）');
await browser.close();
