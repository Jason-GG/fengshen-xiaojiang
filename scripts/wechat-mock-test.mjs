// 在 Node 中模拟微信小游戏运行环境（wx API + 假 Canvas），验证《理想之城 · POCKET MAYOR》dist/minigame/game.js 全链路
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const code = readFileSync(resolve('dist/minigame/game.js'), 'utf8');

function makeCtx() {
  const gradient = { addColorStop() {} };
  const target = {
    measureText: (s) => ({ width: String(s).length * 10 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    setLineDash() {},
    canvas: null,
  };
  return new Proxy(target, {
    get(t, p) {
      if (p in t) return t[p];
      if (
        ['font', 'fillStyle', 'strokeStyle', 'globalAlpha', 'shadowBlur', 'shadowColor', 'lineWidth', 'lineCap', 'lineJoin', 'globalCompositeOperation'].includes(
          p
        )
      ) {
        return t[p];
      }
      return () => undefined;
    },
    set(t, p, v) {
      t[p] = v;
      return true;
    },
  });
}

function makeCanvas() {
  const ctx = makeCtx();
  return { width: 0, height: 0, getContext: () => ctx };
}

function makeAudioCtx() {
  const node = () => ({
    connect() {},
    disconnect() {},
    start() {},
    stop() {},
    frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
    gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
  });
  return {
    state: 'running',
    currentTime: 0,
    destination: {},
    resume() {},
    createGain: node,
    createOscillator: node,
  };
}

const touchHandlers = {};
const storage = new Map();
let rafCb = null;
let resizeCb = null;
const winInfo = { windowWidth: 390, windowHeight: 844, pixelRatio: 2 };
const wx = {
  getWindowInfo: () => ({ ...winInfo }),
  createCanvas: () => makeCanvas(),
  createImage: () => ({ src: '', onload: null, onerror: null }),
  onTouchStart: (cb) => (touchHandlers.start = cb),
  onTouchMove: (cb) => (touchHandlers.move = cb),
  onTouchEnd: (cb) => (touchHandlers.end = cb),
  onTouchCancel: (cb) => (touchHandlers.cancel = cb),
  onWindowResize: (cb) => (resizeCb = cb),
  getStorageSync: (k) => storage.get(k) || '',
  setStorageSync: (k, v) => storage.set(k, v),
  createWebAudioContext: () => makeAudioCtx(),
  showShareMenu: () => {},
  onShareAppMessage: () => {},
};

const sandbox = {
  wx,
  console,
  requestAnimationFrame: (cb) => {
    rafCb = cb;
  },
};
sandbox.GameGlobal = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const game = sandbox.__POCKET_MAYOR__;
assert.ok(game, '入口应挂载 GameGlobal.__POCKET_MAYOR__');
assert.equal(game.screen, 'playing');

let now = 0;
async function step(frames = 1, ms = 16.67) {
  for (let i = 0; i < frames; i++) {
    const cb = rafCb;
    rafCb = null;
    assert.ok(typeof cb === 'function', 'requestAnimationFrame 应持续调度');
    now += ms;
    cb(now);
    await new Promise((r) => setImmediate(r));
  }
}

const toClient = (lx, ly) => ({ clientX: (lx * winInfo.windowWidth) / 480, clientY: (ly * winInfo.windowWidth) / 480 });
function touch(type, lx, ly) {
  const t = toClient(lx, ly);
  if (type === 'down') touchHandlers.start({ touches: [t], changedTouches: [t] });
  else if (type === 'move') touchHandlers.move({ touches: [t], changedTouches: [t] });
  else touchHandlers.end({ touches: [], changedTouches: [t] });
}
function tap(lx, ly) {
  touch('down', lx, ly);
  touch('up', lx, ly);
}
function tapBtn(label) {
  const btn = game.buttons.find((b) => !b.disabled && (b.label === label || b.label.startsWith(label)));
  assert.ok(btn, `找不到按钮: ${label}；现有: ${game.buttons.map((b) => b.label).join(', ')}`);
  tap(btn.x + btn.w / 2, btn.y + btn.h / 2);
}
function tapTile(gx, gy) {
  const [sx, sy] = game.renderer.gridToScreen(gx, gy, game.camera, game.H);
  tap(sx, sy);
}

// 1. 直进地图 + 章节 01 轻触关闭
await step(6);
assert.equal(game.guideline.active, true);
assert.equal(game.guideline.currentStep.id, 'intro');
tap(240, 420);
await step(3);
assert.equal(game.guideline.currentStep.id, 'road');
console.log('1. 微信小游戏直进阳光地图与章节01开场通过，H =', game.H.toFixed(1));

// 2. 道路红旗确认 -> 住宅蓝图 -> 电厂蓝图 -> 水塔蓝图 -> 观摩 Lv.36 示范大都会
tapBtn('道路按钮');
await step(2);
tapTile(0, 5);
await step(2);
tapBtn('确认铺路');
await step(3);
assert.equal(game.guideline.currentStep.id, 'residential');

tapBtn('住宅按钮');
await step(2);
for (let i = 0; i < 3; i++) {
  tapBtn('设施:住宅区');
  await step(2);
  tapBtn('确认建造');
  await step(2);
}
assert.equal(game.engine.stats.counts.residential, 3);
assert.equal(game.guideline.readyToClaim, true);
tapBtn('引导任务');
await step(3);
assert.equal(game.guideline.currentStep.id, 'power');

tapBtn('服务按钮');
await step(2);
tapBtn('资源:电力');
await step(2);
assert.equal(game.getActiveBlueprintMode(), 'power');
tapBtn('设施:风力电');
await step(2);
tapBtn('确认建造');
await step(3);
tapBtn('引导任务');
await step(3);
assert.equal(game.guideline.currentStep.id, 'water');

tapBtn('服务按钮');
await step(2);
tapBtn('资源:水源');
await step(2);
assert.equal(game.getActiveBlueprintMode(), 'water');
tapBtn('设施:水塔');
await step(2);
tapBtn('确认建造');
await step(3);
tapBtn('引导任务');
await step(3);
assert.equal(game.guideline.currentStep.id, 'visit');

tapBtn('引导任务');
await step(2);
assert.equal(game.overlay, 'visit_confirm');
tapBtn('确认观摩');
await step(75, 20);
assert.equal(game.visitingShowcase, true);
assert.equal(game.activeEngine.displayLevel, 36);
tapBtn('返回城市');
await step(75, 20);
assert.equal(game.visitingShowcase, false);
tapBtn('领取引导奖励');
await step(3);
assert.equal(game.guideline.active, false);
console.log('2. 触控红旗铺路、蓝图建造、水电网、观摩 Lv.36 示范大都会与领奖全链路通过');

// 3. 《市长法典》、城市百科问答、财政法令、任务领奖、wx storage 持久化与窗口缩放适配
tapBtn('法典');
await step(2);
assert.equal(game.overlay, 'rules');
tapBtn('规则:协同');
await step(2);
assert.equal(game.rulesTab, 'synergy');
tapBtn('关闭');
await step(2);

tapBtn('百科');
await step(2);
assert.equal(game.overlay, 'almanac');
tapBtn('百科:quiz');
await step(2);
tapBtn('选项:B');
await step(2);
assert.ok(game.engine.solvedQuizzes.length >= 1);
tapBtn('关闭');
await step(2);

tapBtn('市政');
await step(3);
tapBtn('税率:5%');
await step(2);
assert.equal(game.engine.taxRate, 5);
tapBtn('关闭');
await step(2);

tapBtn('任务');
await step(3);
tapBtn('领取:安居乐业');
await step(2);
assert.ok(game.engine.claimedQuests.includes('first_homes'));
tapBtn('关闭');
await step(2);

// 领土扩建触控交互：服务按钮 -> 扩建领土 -> 批准扩地 -> 持久化校验
tapBtn('服务按钮');
await step(2);
tapBtn('分类:扩建领土');
await step(2);
assert.equal(game.buildPanel, 'expand');
tapBtn('确认扩地');
await step(3);
assert.equal(game.engine.stats.expandedSectors, 1);
assert.equal(game.engine.stats.unlockedTiles, 160);
tapBtn('关闭面板');
await step(2);

game.engine.setSpeed(3);
await step(180, 33);
const saved = JSON.parse(storage.get('pocket-mayor-save-v1'));
assert.equal(saved.version, 1);
assert.ok(saved.activeCity && saved.activeCity.buildings.length >= 9);
assert.ok(saved.activeCity.solvedQuizzes && saved.activeCity.solvedQuizzes.length >= 1);
assert.ok(Array.isArray(saved.activeCity.unlockedSectors) && saved.activeCity.unlockedSectors.length >= 10);
console.log('3. 市长法典、百科问答、市政法令、领土扩建与 wx storage 持久化通过，当前人口:', game.engine.stats.population);

const hBefore = game.H;
winInfo.windowWidth = 320;
winInfo.windowHeight = 640;
resizeCb({ windowWidth: 320, windowHeight: 640 });
await step(4);
assert.notEqual(game.H.toFixed(1), hBefore.toFixed(1));
console.log('4. 窗口尺寸变化适配通过：H', hBefore.toFixed(1), '->', game.H.toFixed(1));

console.log('\n微信小游戏适配层（理想之城 · POCKET MAYOR 全链路）检查通过！');
