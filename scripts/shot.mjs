// 开发用截图脚本：node scripts/shot.mjs home|play|overlays
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';

const target = process.argv[2] || 'home';
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'],
});
const url = 'file://' + resolve('dist/web/index.html');
const errors = [];

async function open(viewport, dpr) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
  await page.goto(url);
  await page.waitForTimeout(600);
  return page;
}

async function clickLogical(page, x, y) {
  const pos = await page.evaluate(
    ([lx, ly]) => {
      const r = document.getElementById('game').getBoundingClientRect();
      const k = r.width / 480;
      return [r.left + lx * k, r.top + ly * k];
    },
    [x, y]
  );
  await page.mouse.click(pos[0], pos[1]);
}

async function clickButton(page, label) {
  const b = await page.evaluate((lb) => {
    const btns = window.__YUNSHAN__.buttons;
    const hit = btns.find((b) => b.label === lb) || btns.find((b) => b.label && b.label.startsWith(lb));
    if (!hit) return null;
    return { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 };
  }, label);
  if (!b) {
    throw new Error(
      'button not found: ' +
        label +
        ' / ' +
        JSON.stringify(await page.evaluate(() => window.__YUNSHAN__.buttons.map((b) => b.label)))
    );
  }
  await clickLogical(page, b.x, b.y);
}

if (target === 'home') {
  for (const [name, vp, dpr] of [
    ['home-mobile', { width: 390, height: 844 }, 2],
    ['home-desktop', { width: 1440, height: 900 }, 1],
  ]) {
    const page = await open(vp, dpr);
    await page.screenshot({ path: `screenshots/${name}.png` });
    console.log(name, await page.evaluate(() => ({ H: window.__YUNSHAN__.H, screen: window.__YUNSHAN__.screen })));
    await page.context().close();
  }
} else if (target === 'play') {
  const page = await open({ width: 390, height: 844 }, 2);
  await clickButton(page, '开始闯关');
  await page.waitForTimeout(1300);
  await page.screenshot({ path: 'screenshots/play-mobile.png' });
  console.log(
    await page.evaluate(() => {
      const g = window.__YUNSHAN__;
      return {
        H: g.H,
        screen: g.screen,
        busy: g.busy,
        boardY: g.boardY,
        moves: g.movesLeft,
        general: g.general,
        buttons: g.buttons.map((b) => [b.label, Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)]),
      };
    })
  );
  await page.context().close();

  const page2 = await open({ width: 1440, height: 900 }, 1);
  await clickButton(page2, '开始闯关');
  await page2.waitForTimeout(1300);
  await page2.screenshot({ path: 'screenshots/play-desktop.png' });
  await page2.context().close();
} else if (target === 'overlays') {
  const page = await open({ width: 390, height: 844 }, 2);
  await clickButton(page, '关卡图');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'screenshots/overlay-levels.png' });
  await clickButton(page, '关闭');
  await page.waitForTimeout(300);
  await clickButton(page, '武将录');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'screenshots/overlay-generals.png' });
  await clickButton(page, '关闭');
  await page.waitForTimeout(300);
  await clickButton(page, '玩法');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'screenshots/overlay-howto.png' });
  await page.context().close();
}

if (errors.length) {
  console.log('--- console errors ---');
  for (const e of errors) console.log(e);
}
await browser.close();
