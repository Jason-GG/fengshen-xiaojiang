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
      if (['font', 'fillStyle', 'strokeStyle', 'globalAlpha', 'shadowBlur', 'shadowColor', 'lineWidth', 'lineCap'].includes(p)) {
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
assert.equal(game.screen, 'home');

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

// 1. 首页切换地图并就任市长开启建城
await step(6);
tapBtn('地图:双河绿谷');
await step(3);
assert.equal(game.save.selectedMap, 'twin_rivers');
tapBtn('地图:晴湾半岛');
await step(3);
tapBtn('开始建城');
await step(6);
assert.equal(game.screen, 'playing');
assert.equal(game.engine.mapId, 'sunny_bay');
assert.equal(game.guideline.active, true);
console.log('1. 首页地图选择、开启新城市与新手引导激活通过，H =', game.H.toFixed(1));

// 2. 铺路、建造住宅、商业、风电、水塔、消防局并完成新手引导 + 观摩示范大都会
tapBtn('分类:道路');
await step(2);
tapTile(3, 5);
tapTile(2, 5);
await step(2);
assert.equal(game.guideline.currentStep.id, 'residential');

tapBtn('分类:分区');
await step(2);
tapBtn('设施:住宅区');
await step(2);
tapTile(4, 4);
tapTile(6, 4);
tapTile(4, 6);
await step(3);
assert.equal(game.engine.stats.counts.residential, 3);
assert.equal(game.guideline.currentStep.id, 'power');

tapBtn('分类:水电');
await step(2);
tapBtn('设施:风力电');
await step(2);
assert.equal(game.getActiveBlueprintMode(), 'power');
tapTile(2, 3);
tapBtn('设施:水塔');
await step(2);
assert.equal(game.getActiveBlueprintMode(), 'water');
tapTile(2, 4);
await step(3);
assert.equal(game.engine.stats.counts.wind_turbine, 1);
assert.equal(game.engine.stats.counts.water_tower, 1);
assert.equal(game.guideline.currentStep.id, 'commercial');

tapBtn('分类:分区');
await step(2);
tapBtn('设施:商业街');
await step(2);
tapTile(6, 6);
await step(3);
assert.equal(game.guideline.currentStep.id, 'finale');

// 观摩示范大都会并返回 + 领取引导嘉奖
tapBtn('观摩示范大都市');
await step(70, 20);
assert.equal(game.visitingShowcase, true);
assert.ok(game.activeEngine.stats.population >= 1000);
tapBtn('返回城市');
await step(70, 20);
assert.equal(game.visitingShowcase, false);
tapBtn('领取引导奖励');
await step(3);
assert.equal(game.guideline.active, false);

tapBtn('分类:服务');
await step(2);
tapBtn('设施:消防局');
await step(2);
tapTile(5, 7);
await step(3);
assert.equal(game.engine.stats.counts.fire_station, 1);
console.log('2. 触控新手引导全链路、蓝图水电网、示范大都会观摩与等距建造通过');

// 3. 切换数据热力层、检视建筑、财政法令面板与市长目标领奖
tapBtn('视图');
await step(2);
assert.equal(game.overlayMode, 'power');
tapBtn('工具:检视');
await step(2);
tapTile(4, 4);
await step(3);
assert.equal(game.selectedTile.x, 4);
assert.equal(game.selectedTile.y, 4);

tapBtn('市政');
await step(3);
assert.equal(game.overlay, 'policy');
tapBtn('税率:5%');
await step(2);
assert.equal(game.engine.taxRate, 5);
tapBtn('法令:绿色环保补贴');
await step(2);
assert.equal(game.engine.policies.green_subsidy, true);
tapBtn('关闭');
await step(3);

tapBtn('任务');
await step(3);
assert.equal(game.overlay, 'quests');
tapBtn('领取:安居乐业');
await step(2);
assert.ok(game.engine.claimedQuests.includes('first_homes'));
tapBtn('关闭');
await step(3);
console.log('3. 热力视图、地块检视、市政法令与任务领奖通过');

// 4. 推进模拟天并校验 wx storage 城市持久化
game.engine.setSpeed(3);
await step(180, 33);
assert.ok(game.engine.day >= 2);
assert.ok(game.engine.stats.population > 24);
const saved = JSON.parse(storage.get('pocket-mayor-save-v1'));
assert.equal(saved.version, 1);
assert.ok(saved.activeCity && saved.activeCity.buildings.length >= 10);
console.log('4. 模拟推进与 wx storage 自动存档持久化通过，当前人口:', game.engine.stats.population);

// 5. 窗口尺寸变化适配
const hBefore = game.H;
winInfo.windowWidth = 320;
winInfo.windowHeight = 640;
resizeCb({ windowWidth: 320, windowHeight: 640 });
await step(4);
assert.notEqual(game.H.toFixed(1), hBefore.toFixed(1));
console.log('5. 窗口尺寸变化适配通过：H', hBefore.toFixed(1), '->', game.H.toFixed(1));

console.log('\n微信小游戏适配层（理想之城 · POCKET MAYOR 全链路）检查通过！');
