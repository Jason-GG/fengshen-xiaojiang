// 在 Node 中模拟微信小游戏运行环境（wx API + 假 Canvas），验证《封神小将》dist/minigame/game.js 可加载并完成基本交互
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const code = readFileSync(resolve('dist/minigame/game.js'), 'utf8');

function makeCtx() {
  const gradient = { addColorStop() {} };
  const target = {
    measureText: (s) => ({ width: String(s).length * 14 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    canvas: null,
  };
  return new Proxy(target, {
    get(t, p) {
      if (p in t) return t[p];
      if (p === 'font' || p === 'fillStyle' || p === 'strokeStyle' || p === 'globalAlpha') return t[p];
      return (...args) => undefined;
    },
    set(t, p, v) {
      t[p] = v;
      return true;
    },
  });
}

function makeCanvas() {
  const ctx = makeCtx();
  return {
    width: 0,
    height: 0,
    getContext() {
      return ctx;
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
const game = sandbox.__YUNSHAN__;
assert.ok(game, '入口应挂载 GameGlobal.__YUNSHAN__');
assert.equal(game.screen, 'home');

let now = 0;
async function step(frames = 1, ms = 16.67) {
  for (let i = 0; i < frames; i++) {
    const cb = rafCb;
    rafCb = null;
    assert.ok(typeof cb === 'function', 'requestAnimationFrame 应持续调度');
    now += ms;
    cb(now);
    // 让 Promise 微任务在帧之间执行（与浏览器事件循环一致）
    await new Promise((r) => setImmediate(r));
  }
}
const toClient = (lx, ly) => ({ clientX: (lx * 390) / 480, clientY: (ly * 390) / 480 });
function touch(type, lx, ly) {
  const t = toClient(lx, ly);
  if (type === 'down') touchHandlers.start({ touches: [t], changedTouches: [t] });
  else if (type === 'move') touchHandlers.move({ touches: [t], changedTouches: [t] });
  else touchHandlers.end({ touches: [], changedTouches: [t] });
}

await step(30);
console.log('首页渲染帧数正常，H =', game.H.toFixed(1));

// 点击“开始闯关”
const primary = game.buttons.find((b) => b.label === '开始闯关');
assert.ok(primary, '首页应有开始按钮');
touch('down', primary.x + primary.w / 2, primary.y + primary.h / 2);
touch('up', primary.x + primary.w / 2, primary.y + primary.h / 2);
assert.equal(game.screen, 'playing');
await step(70);
assert.equal(game.busy, false, '开场动画后应可操作');
console.log('通过 wx.onTouchStart/End 点击开始 → 进入第 1 关，棋盘', game.grid.length + 'x' + game.grid[0].length);

// 拖动一次提示交换：从 (r,c) 向相邻方向滑动（用触摸事件）
game.useHint();
const mv = game.hintMove;
assert.ok(mv, '应存在可行走法');
const p1 = game.cellCenter(mv.a[0], mv.a[1]);
const p2 = game.cellCenter(mv.b[0], mv.b[1]);
const before = { moves: game.movesLeft, score: game.score };
touch('down', p1.x, p1.y);
touch('move', (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
touch('move', p2.x, p2.y);
touch('up', p2.x, p2.y);
await step(160);
assert.equal(game.busy, false, '消除结算应完成');
assert.equal(game.movesLeft, before.moves - 1);
assert.ok(game.score > before.score, '得分应增加');
console.log('通过 wx 触摸事件拖动交换成功：步数', game.movesLeft, '得分', game.score);

// 触发胜利：把目标补满后走一步，检查弹层与存档
for (const t of game.targets) t.got = t.need;
game.useHint();
const mv2 = game.hintMove;
const q1 = game.cellCenter(mv2.a[0], mv2.a[1]);
const q2 = game.cellCenter(mv2.b[0], mv2.b[1]);
touch('down', q1.x, q1.y);
touch('move', (q1.x + q2.x) / 2, (q1.y + q2.y) / 2);
touch('move', q2.x, q2.y);
touch('up', q2.x, q2.y);
await step(240);
assert.equal(game.overlay, 'win');
assert.ok(storage.get('fengshen-xiaojiang-save-v1'), '存档应写入 wx storage');
const saved = JSON.parse(storage.get('fengshen-xiaojiang-save-v1'));
assert.equal(saved.unlocked, 2);
console.log('通关弹层出现，wx storage 存档：', storage.get('fengshen-xiaojiang-save-v1'));

// 通关弹层渲染（星星动画）与点击“继续前行”
await step(90);
const nextBtn = game.buttons.find((b) => b.label === '继续前行');
assert.ok(nextBtn, '应有继续前行按钮');
touch('down', nextBtn.x + nextBtn.w / 2, nextBtn.y + nextBtn.h / 2);
touch('up', nextBtn.x + nextBtn.w / 2, nextBtn.y + nextBtn.h / 2);
await step(80);
assert.equal(game.levelIndex, 1);
assert.equal(game.overlay, null);
assert.equal(game.busy, false);
console.log('进入第 2 关：', game.level.title, '，剩余步数', game.movesLeft);

// 窗口尺寸变化（如旋转 / 分屏）
const hBefore = game.H;
winInfo.windowWidth = 320;
winInfo.windowHeight = 640;
resizeCb({ windowWidth: 320, windowHeight: 640 });
await step(5);
assert.notEqual(game.H.toFixed(1), hBefore.toFixed(1), 'H 应随窗口比例变化');
console.log('模拟窗口变化：H', hBefore.toFixed(1), '→', game.H.toFixed(1));

console.log('\n微信小游戏适配层（模拟环境）检查通过。');
