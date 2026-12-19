// 《斩光 · SLASH DRIFT》H5 浏览器 Playwright 端到端交互测试：node scripts/e2e.mjs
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
  args: ['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'],
});
const url = 'file://' + resolve('dist/web/index.html');
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`);
});
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
await page.goto(url);
await page.waitForTimeout(380);

async function logicalToCss(x, y) {
  return page.evaluate(
    ([lx, ly]) => {
      const r = document.getElementById('game').getBoundingClientRect();
      const k = r.width / 480;
      return [r.left + lx * k, r.top + ly * k];
    },
    [x, y]
  );
}
async function tapLogical(x, y) {
  const [px, py] = await logicalToCss(x, y);
  await page.mouse.click(px, py);
}
async function tapButton(label) {
  const b = await page.evaluate((lb) => {
    const hit = window.__SLASH_DRIFT__.buttons.find(
      (btn) => !btn.disabled && (btn.label === lb || (btn.label || '').startsWith(lb))
    );
    return hit ? { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 } : null;
  }, label);
  assert.ok(
    b,
    `找不到按钮：${label}；现有：` +
      JSON.stringify(await page.evaluate(() => window.__SLASH_DRIFT__.buttons.map((x) => x.label)))
  );
  await tapLogical(b.x, b.y);
  await page.waitForTimeout(130);
}

console.log('1. 首页流派选择、音效开关与星穹图鉴交互');
assert.equal(await page.evaluate(() => window.__SLASH_DRIFT__.screen), 'home');
await tapButton('流派:绯影');
assert.equal(await page.evaluate(() => window.__SLASH_DRIFT__.save.selectedBlade), 'crimson');
await tapButton('流派:青锋');
assert.equal(await page.evaluate(() => window.__SLASH_DRIFT__.save.selectedBlade), 'azure');

await tapButton('图鉴 CODEX');
assert.equal(await page.evaluate(() => window.__SLASH_DRIFT__.overlay), 'codex');
await tapButton('标签:星穹敌机');
assert.equal(await page.evaluate(() => window.__SLASH_DRIFT__.codexTab), 'enemies');
await tapButton('关闭');
assert.equal(await page.evaluate(() => window.__SLASH_DRIFT__.overlay), null);

console.log('2. 进入战斗：鼠标按住时停瞄准 + 松手斩光瞬闪');
await tapButton('开始斩光');
await page.waitForFunction(() => window.__SLASH_DRIFT__.engine && window.__SLASH_DRIFT__.engine.enemies.length > 0, null, {
  timeout: 5000,
});

const target = await page.evaluate(() => {
  const e = window.__SLASH_DRIFT__.engine.enemies[0];
  return { x: e.x, y: e.y };
});
const [tx, ty] = await logicalToCss(target.x, target.y);
await page.mouse.move(tx, ty);
await page.mouse.down();
await page.waitForTimeout(180);
assert.equal(await page.evaluate(() => window.__SLASH_DRIFT__.engine.aim.active), true);
await page.mouse.up();
await page.waitForTimeout(180);
assert.ok((await page.evaluate(() => window.__SLASH_DRIFT__.engine.dashes)) >= 1);

console.log('3. 暂停、波次清场三选一、结算与 localStorage 存档校验');
await tapButton('暂停');
assert.equal(await page.evaluate(() => window.__SLASH_DRIFT__.overlay), 'pause');
await tapButton('继续斩光');
assert.equal(await page.evaluate(() => window.__SLASH_DRIFT__.overlay), null);

await page.evaluate(() => {
  const eng = window.__SLASH_DRIFT__.engine;
  eng._pendingSubphases.forEach((sp) => (sp.triggered = true));
  eng.spawns = [];
  eng.enemies = [];
});
await page.waitForFunction(() => window.__SLASH_DRIFT__.engine.state === 'drafting', null, { timeout: 5000 });
await tapButton('圣遗物:');
await page.waitForFunction(() => window.__SLASH_DRIFT__.engine.wave === 2, null, { timeout: 5000 });

await page.evaluate(() => window.__SLASH_DRIFT__.engine._finishRun('gameover'));
await page.waitForTimeout(150);
await tapButton('再来一局');
await page.waitForFunction(() => window.__SLASH_DRIFT__.engine.wave === 1, null, { timeout: 5000 });

const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('slash-drift-save-v1')));
assert.equal(saved.version, 1);
assert.ok(saved.bestWave >= 2);

if (errors.length) {
  console.error('控制台错误:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('\nH5 浏览器端到端检查全部通过，零控制台错误！');
}
await browser.close();
