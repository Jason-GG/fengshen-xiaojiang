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

await page.evaluate(() => {
  const g = window.__YUNSHAN__;
  g.save.guideDone = true;
  g.startBattle();
  const b = g.battle;
  // 展示 7×4 扩张、多品质兵营、横向 2×1 哪吒合体与实战激战
  b.dropTrayItem('player', 0, 1, 2);
  b.dropTrayItem('player', 1, 2, 5);
  b.dropTrayItem('player', 2, 2, 2);
  b.dropTrayItem('player', 3, 2, 2); // 弓 Tier 2 (2份)
  b.dropTrayItem('player', 4, 2, 4); // 盾 Tier 1
  b.sides.player.tray = [
    { kind: 'troop', troopId: 'blade', copies: 4, level: 3 },
    { kind: 'heroPart', heroId: 'nezha', half: 'A', char: '哪' },
    { kind: 'heroPart', heroId: 'nezha', half: 'B', char: '吒' },
    { kind: 'troop', troopId: 'spear', copies: 1, level: 1 },
    { kind: 'heroPart', heroId: 'jinzha', half: 'A', char: '金' },
  ];
  b.dropTrayItem('player', 0, 1, 2); // 刀 Tier 3 (4份)
  b.dropTrayItem('player', 1, 3, 2);
  b.dropTrayItem('player', 2, 3, 3); // 哪+吒 横向 2×1 神坛合体！
  for (let i = 0; i < 180; i++) b.step(0.05);
  b.heroBanner = null; // 隐藏横幅以清晰展示完整战场与 2×1 神坛
});
await page.waitForTimeout(200);
await page.screenshot({ path: resolve('screenshots/battle-mobile.png') });

console.log('截图已更新至 screenshots/（home, warehouse, armory, shop, gacha, mall, signin, battle）');
await browser.close();
