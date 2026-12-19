// 在 Node 中模拟微信小游戏运行环境（wx API + 假 Canvas），验证《封神小将 3.0》dist/minigame/game.js 全链路交互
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
    setLineDash() {},
    canvas: null,
  };
  return new Proxy(target, {
    get(t, p) {
      if (p in t) return t[p];
      if (p === 'font' || p === 'fillStyle' || p === 'strokeStyle' || p === 'globalAlpha' || p === 'globalCompositeOperation') {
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
  shareAppMessage: () => {},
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

// 1. 3.0 清爽首页渲染 + 福利中心
await step(20);
tapBtn('福利中心');
await step(6);
assert.equal(game.overlay, 'welfare');
tapBtn('关闭福利');
await step(6);
assert.equal(game.overlay, null);
console.log('1. 3.0 首页大厅与福利中心渲染通过，H =', game.H.toFixed(1));

// 2. 装备库 / 藏兵阁 / 一键回收
tapBtn('武器背包');
await step(10);
assert.equal(game.screen, 'warehouse');
tapBtn('藏兵阁');
await step(6);
assert.equal(game.overlay, 'armory');
tapBtn('关闭藏兵阁');
await step(6);
const coinsBeforeRecycle = game.save.coins;
tapBtn('回收');
await step(6);
tapBtn('一键回收');
await step(6);
assert.ok(game.save.coins > coinsBeforeRecycle);
tapBtn('返回首页');
await step(6);
console.log('2. 装备库 / 藏兵阁 / 一键回收通过，金币:', coinsBeforeRecycle, '->', game.save.coins);

// 3. 神通商店购买
tapBtn('神通商店');
await step(6);
assert.equal(game.overlay, 'shop');
const buyBtn = game.buttons.find((b) => !b.disabled && b.label.startsWith('购买:'));
assert.ok(buyBtn);
touch('down', buyBtn.x + buyBtn.w / 2, buyBtn.y + buyBtn.h / 2);
touch('up', buyBtn.x + buyBtn.w / 2, buyBtn.y + buyBtn.h / 2);
await step(6);
tapBtn('关闭商店');
await step(6);
console.log('3. 神通商店购买与关闭通过');

// 4. 点击开始游戏 -> 直入 3.0 Boss 闯关实景战斗！
tapBtn('开始游戏');
await step(8);
assert.equal(game.screen, 'playing');
assert.ok(game.battle && game.battle.chapter, '闯关模式应直入 Boss 战斗');
console.log('4. 封神闯关直入实时 Boss 战斗通过:', game.battle.chapter.bossName);

// 5. 3.0 现代操作验证：轻点智能上阵武将 + 拖拽盾护弓共鸣 + 一键合成 + 召唤 + 释放奥义 + 天命三选一
const slot0 = game.getTraySlotCenter(0); // 完整武将
touch('down', slot0.x, slot0.y);
touch('up', slot0.x, slot0.y);
await step(6);
assert.ok(Object.keys(game.battle.sides.player.heroUlts).length >= 1, '轻点武将卡应一键智能上阵并激活奥义条');

// 拖拽盾兵至 (0,0)，弓兵至 (1,0) -> 激活邻格共鸣
const slot1 = game.getTraySlotCenter(1);
const slot2 = game.getTraySlotCenter(2);
const c00 = game.getPlayerCellCenter(0, 0);
const c10 = game.getPlayerCellCenter(1, 0);
touch('down', slot1.x, slot1.y);
touch('move', c00.x, c00.y);
touch('up', c00.x, c00.y);
await step(5);
touch('down', slot2.x, slot2.y);
touch('move', c10.x, c10.y);
touch('up', c10.x, c10.y);
await step(5);
assert.ok(game.battle.sides.player.formationLinks.some((l) => l.kind === 'guard_archer'));

// 一键合成 + 召唤 + 推进激战 + 释放奥义 + 天命三选一
tapBtn('一键合成');
await step(5);
tapBtn('召唤');
await step(5);
assert.equal(game.battle.sides.player.summonCount, 1);

// 充满首位武将奥义怒气并点击释放！
const hid = Object.keys(game.battle.sides.player.heroUlts)[0];
game.battle.sides.player.heroUlts[hid].rage = 100;
game.battle.sides.player.heroUlts[hid].ready = true;
await step(4);
tapBtn('奥义:');
await step(10);
assert.equal(game.battle.sides.player.stats.ultimatesCast, 1, '点击奥义头像应立即释放封神奥义大招');

// 弹出封神天命三选一并点选第 1 张卡
game.battle._triggerPlayerBlessingDraft('模拟测试天命');
await step(4);
assert.ok(game.battle.pendingBlessings);
tapBtn('天命:');
await step(6);
assert.equal(game.battle.pendingBlessings, null);
assert.equal(game.battle.sides.player.blessings.length, 1);

await step(120);
assert.ok(game.battle.units.length > 0);
console.log('5. 轻点上阵 / 邻格共鸣 / 一键合成 / 奥义大招 / 天命三选一 全链路通过！');

// 6. 击败 Boss 结算与 wx storage 持久化
game.battle.sides.enemy.hp = 0;
await step(6);
assert.equal(game.overlay, 'result');
tapBtn('双倍领取');
await step(8);
assert.equal(game.overlay, 'shop');
const saved = JSON.parse(storage.get('fengshen-xiaojiang-save-v2'));
assert.equal(saved.version, 2);
assert.ok(saved.wins >= 4);
console.log('6. Boss 战结算与 wx storage 持久化通过，金币:', saved.coins);

// 7. 窗口尺寸变化适配
const hBefore = game.H;
winInfo.windowWidth = 320;
winInfo.windowHeight = 640;
resizeCb({ windowWidth: 320, windowHeight: 640 });
await step(5);
assert.notEqual(game.H.toFixed(1), hBefore.toFixed(1));
console.log('7. 窗口尺寸变化适配通过：H', hBefore.toFixed(1), '->', game.H.toFixed(1));

console.log('\n微信小游戏适配层（3.0 全链路）检查通过！');
