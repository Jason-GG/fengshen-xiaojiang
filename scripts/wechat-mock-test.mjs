// 在 Node 中模拟微信小游戏运行环境（wx API + 假 Canvas），验证《斩光 · SLASH DRIFT》dist/minigame/game.js 全链路
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const code = readFileSync(resolve('dist/minigame/game.js'), 'utf8');

function makeCtx() {
  const gradient = { addColorStop() {} };
  const target = {
    measureText: (s) => ({ width: String(s).length * 12 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    setLineDash() {},
    canvas: null,
  };
  return new Proxy(target, {
    get(t, p) {
      if (p in t) return t[p];
      if (['font', 'fillStyle', 'strokeStyle', 'globalAlpha', 'shadowBlur', 'shadowColor'].includes(p)) {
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
const game = sandbox.__SLASH_DRIFT__;
assert.ok(game, '入口应挂载 GameGlobal.__SLASH_DRIFT__');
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
function tapBtn(label) {
  const btn = game.buttons.find((b) => !b.disabled && (b.label === label || b.label.startsWith(label)));
  assert.ok(btn, `找不到按钮: ${label}；现有: ${game.buttons.map((b) => b.label).join(', ')}`);
  touch('down', btn.x + btn.w / 2, btn.y + btn.h / 2);
  touch('up', btn.x + btn.w / 2, btn.y + btn.h / 2);
}

// 1. 首页渲染、切换流派、打开并切换图鉴
await step(12);
tapBtn('流派:流光');
await step(4);
assert.equal(game.save.selectedBlade, 'prism');
tapBtn('图鉴 CODEX');
await step(4);
assert.equal(game.overlay, 'codex');
tapBtn('标签:星穹敌机');
await step(4);
assert.equal(game.codexTab, 'enemies');
tapBtn('关闭');
await step(4);
assert.equal(game.overlay, null);
console.log('1. 首页流派选择与星穹图鉴通过，H =', game.H.toFixed(1));

// 2. 点击开始斩光 -> 进入实战 & 模拟单指按住瞄准时停并斩击
tapBtn('开始斩光');
await step(60); // 让首波敌机刷出
assert.equal(game.screen, 'playing');
assert.ok(game.engine.enemies.length > 0, '首波敌机应已降临');
const target = game.engine.enemies[0];
touch('down', target.x, target.y);
await step(6);
assert.equal(game.engine.aim.active, true, '按住拖拽应触发子弹时间瞄准');
touch('move', target.x, target.y);
await step(4);
touch('up', target.x, target.y);
await step(8);
assert.equal(game.engine.dashes, 1, '松手应立即执行斩光瞬闪');
console.log('2. 单指时停瞄准与松手斩光瞬闪通过，当前得分:', game.engine.score);

// 3. 暂停与恢复
tapBtn('暂停');
await step(4);
assert.equal(game.overlay, 'pause');
tapBtn('继续斩光');
await step(4);
assert.equal(game.overlay, null);

// 4. 清波进入肉鸽三选一并点选圣遗物
game.engine._pendingSubphases.forEach((sp) => (sp.triggered = true));
game.engine.spawns = [];
game.engine.enemies = [];
await step(60);
assert.equal(game.engine.state, 'drafting');
tapBtn('圣遗物:');
await step(6);
assert.equal(game.engine.state, 'playing');
assert.equal(game.engine.wave, 2);
console.log('3. 暂停、波次清场与圣遗物三选一进入第 2 波通过');

// 5. 结算与 wx storage 持久化
game.engine._finishRun('gameover');
await step(6);
const saved = JSON.parse(storage.get('slash-drift-save-v1'));
assert.equal(saved.version, 1);
assert.equal(saved.selectedBlade, 'prism');
assert.ok(saved.bestWave >= 2);
console.log('4. 结算与 wx storage 持久化通过，bestWave:', saved.bestWave);

// 6. 窗口尺寸变化适配
const hBefore = game.H;
winInfo.windowWidth = 320;
winInfo.windowHeight = 640;
resizeCb({ windowWidth: 320, windowHeight: 640 });
await step(5);
assert.notEqual(game.H.toFixed(1), hBefore.toFixed(1));
console.log('5. 窗口尺寸变化适配通过：H', hBefore.toFixed(1), '->', game.H.toFixed(1));

console.log('\n微信小游戏适配层（斩光 · SLASH DRIFT 全链路）检查通过！');
