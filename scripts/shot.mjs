// 截图脚本：捕获首页、匹配、实战、装备库、藏兵阁、神通商店截图至 screenshots/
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
await page.waitForTimeout(400);
await page.screenshot({ path: resolve('screenshots/home-mobile.png') });

await page.evaluate(() => window.__YUNSHAN__.openWarehouse());
await page.waitForTimeout(250);
await page.screenshot({ path: resolve('screenshots/warehouse-mobile.png') });

await page.evaluate(() => {
  window.__YUNSHAN__.overlay = 'armory';
});
await page.waitForTimeout(250);
await page.screenshot({ path: resolve('screenshots/armory-mobile.png') });

await page.evaluate(() => {
  window.__YUNSHAN__.goHome();
  window.__YUNSHAN__.openShop(true);
});
await page.waitForTimeout(250);
await page.screenshot({ path: resolve('screenshots/shop-mobile.png') });

await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.startBattle();
  const b = g.battle;
  b.dropTrayItem('player', 0, 0, 1);
  b.dropTrayItem('player', 2, 1, 1);
  b.dropTrayItem('player', 3, 2, 1);
  b.sides.player.tray[0] = { kind: 'heroPart', heroId: 'nezha', half: 'A', char: '哪' };
  b.sides.player.tray[1] = { kind: 'heroPart', heroId: 'nezha', half: 'B', char: '吒' };
  b.dropTrayItem('player', 0, 2, 2);
  b.dropTrayItem('player', 1, 2, 3);
  for (let i = 0; i < 180; i++) b.step(0.05);
});
await page.waitForTimeout(200);
await page.screenshot({ path: resolve('screenshots/battle-mobile.png') });

console.log('截图已更新至 screenshots/（home, warehouse, armory, shop, battle）');
await browser.close();
