// 在 Node 中模拟微信小游戏横屏与竖屏运行环境（wx API + 假 Canvas），验证 dist/minigame/game.js 全链路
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

let createdCanvasCount = 0;
const firstCanvasContextTypes = [];
function makeCanvas() {
  const idx = createdCanvasCount++;
  const ctx = makeCtx();
  return {
    width: 0,
    height: 0,
    getContext: (type) => {
      if (idx === 0) firstCanvasContextTypes.push(type);
      return type === '2d' ? ctx : null;
    },
  };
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
// 默认以微信小游戏横屏宽屏启动（对齐 game.json deviceOrientation: "landscape"）
const winInfo = { windowWidth: 844, windowHeight: 390, pixelRatio: 2 };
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
assert.ok(firstCanvasContextTypes.includes('2d'), '微信主屏首张 wx.createCanvas() 必须绑定原生 2d 上下文');
assert.ok(
  !firstCanvasContextTypes.includes('webgl') && !firstCanvasContextTypes.includes('webgl2'),
  `微信主屏首张 wx.createCanvas() 禁止绑定 webgl/webgl2 上下文，实际请求: ${firstCanvasContextTypes.join(', ')}`
);
assert.equal(game.screen, 'playing');
assert.equal(game.isLandscape, true, '横屏窗口应自动激活天际线宽屏模式');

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

const toClient = (lx, ly) => ({
  clientX: (lx * winInfo.windowWidth) / game.W,
  clientY: (ly * winInfo.windowHeight) / game.H,
});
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
  const [sx, sy] = game.renderer.gridToScreen(gx, gy, game.camera, game.H, game.W);
  tap(sx, sy);
}

// 1. 横屏直进地图 + 章节 01 轻触关闭
await step(6);
assert.equal(game.guideline.active, true);
assert.equal(game.guideline.currentStep.id, 'intro');
tap(game.W / 2, game.H / 2);
await step(3);
assert.equal(game.guideline.currentStep.id, 'road');
console.log(`1. 微信小游戏横屏直进地图通过，逻辑尺寸 = ${game.W.toFixed(0)}×${game.H.toFixed(0)}`);

// 2. 横屏底栏道路 -> 住宅 -> 电力 -> 水源 -> 观摩 48×48 示范大都会 -> 领奖
const [hx, hy] = game.engine.stats.cityHallPos;
tapBtn('道路按钮');
await step(2);
tapTile(hx - 4, hy + 1);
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
console.log('2. 横屏触控铺路、蓝图建造、水电网、观摩 48×48 示范大都会与领奖全链路通过');

// 3. 轨交曲线/标高工具、48×48 扩建、信息视图面板、法典、百科问答与 wx storage 持久化
tapBtn('信息视图');
await step(2);
tapBtn('视图:轨交');
await step(2);
assert.equal(game.overlayMode, 'transit');
tapBtn('视图:实景');
await step(2);

tapBtn('轨交按钮');
await step(2);
tapBtn('工具:曲线');
await step(2);
assert.equal(game.networkToolMode, 'curve');
tapBtn('标高升高');
await step(2);
assert.equal(game.networkElevation, 10);
tapBtn('关闭');
await step(2);

tapBtn('分类:扩建领土');
await step(2);
assert.equal(game.buildPanel, 'expand');
tapBtn('确认扩地');
await step(3);
assert.equal(game.engine.stats.expandedSectors, 1);
assert.equal(game.engine.stats.unlockedTiles, 320);
tapBtn('关闭');
await step(2);

tapBtn('法典');
await step(2);
assert.equal(game.overlay, 'rules');
tapBtn('关闭');
await step(2);

tapBtn('百科');
await step(2);
tapBtn('百科:quiz');
await step(2);
tapBtn('选项:B');
await step(2);
assert.ok(game.engine.solvedQuizzes.length >= 1);
tapBtn('关闭');
await step(2);

// 3.5 规划蓝图布局指南面板、蓝图热区叠加层、示范城交互导览与可游玩示范城预设载入
tapBtn('蓝图指南');
await step(2);
assert.equal(game.overlay, 'blueprint', '点击蓝图应打开规划蓝图布局指南面板');
tapBtn('分区:海滨度假');
await step(2);
assert.equal(game.blueprintDistrict, 'ocean_bay');
tapBtn('蓝图:定位此区');
await step(2);
assert.equal(game.overlay, null);
assert.equal(game.overlayMode, 'blueprint', '定位蓝图分区后应自动开启地图蓝图热区叠层');
game.setOverlayMode('normal');
await step(2);

tapBtn('示范城');
await step(2);
tapBtn('确认观摩');
await step(40, 33);
assert.equal(game.visitingShowcase, true);
tapBtn('导览:海绵湖景');
await step(2);
assert.equal(game.showcaseTourDistrict, 'sponge_lake');
tapBtn('示范城开局');
await step(4);
assert.equal(game.visitingShowcase, false, '载入示范城预设后应转为可游玩城市');
assert.equal(game.engine.stats.unlockedSectors, 16, '示范城预设应解锁 16 个行政区');
assert.ok(Object.values(game.engine.stats.counts).filter((c) => c > 0).length >= 55, '示范城预设应完整包含 55 类设施（含 9 项城防军政）');

game.engine.setSpeed(3);
await step(120, 33);
const saved = JSON.parse(storage.get('pocket-mayor-save-v1'));
assert.equal(saved.version, 1);
assert.equal(saved.activeCity.gridSize, 48);
assert.ok(saved.activeCity.buildings.length >= 90);
assert.ok(Array.isArray(saved.activeCity.unlockedSectors) && saved.activeCity.unlockedSectors.length >= 16);
console.log('3. 天际线轨交工具、48×48 扩建、规划蓝图指南、46/46 示范城预设与 wx storage 持久化通过，人口:', game.engine.stats.population);

// 4. 动态横竖屏尺寸变化适配测试（844×390 横屏 -> 390×844 竖屏）
const wBefore = game.W;
winInfo.windowWidth = 390;
winInfo.windowHeight = 844;
resizeCb({ windowWidth: 390, windowHeight: 844 });
await step(4);
assert.equal(game.isLandscape, false, '旋转至竖屏后应切换竖屏布局');
assert.equal(game.W, 480);
console.log(`4. 横竖屏窗口动态切换通过：${wBefore.toFixed(0)}×600 -> ${game.W}×${game.H.toFixed(1)}`);

console.log('\n微信小游戏适配层（理想之城 · POCKET MAYOR 48×48 横屏/竖屏全链路）检查通过！');
