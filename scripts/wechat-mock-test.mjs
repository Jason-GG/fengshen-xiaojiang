// 在 Node 中模拟微信小游戏运行环境（wx API + 假 Canvas），验证《封神小将》dist/minigame/game.js 全链路交互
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
      if (p === 'font' || p === 'fillStyle' || p === 'strokeStyle' || p === 'globalAlpha') return t[p];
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

// 1. 首页渲染
await step(20);
console.log('1. 首页渲染正常，H =', game.H.toFixed(1));

// 2. 进入装备库 -> 藏兵阁 -> 一键回收 -> 返回首页
tapBtn('武器背包');
await step(10);
assert.equal(game.screen, 'warehouse');
tapBtn('藏兵阁');
await step(6);
assert.equal(game.overlay, 'armory');
tapBtn('关闭藏兵阁');
await step(6);
assert.equal(game.overlay, null);

const coinsBeforeRecycle = game.save.coins;
tapBtn('回收');
await step(6);
assert.equal(game.overlay, 'recycle');
tapBtn('一键回收');
await step(6);
assert.equal(game.overlay, null);
assert.ok(game.save.coins > coinsBeforeRecycle, '一键回收应增加金币');
console.log('2. 装备库 / 藏兵阁 / 一键回收通过，金币:', coinsBeforeRecycle, '->', game.save.coins);

tapBtn('返回首页');
await step(6);
assert.equal(game.screen, 'home');

// 3. 神通商店购买与关闭
tapBtn('神通商店');
await step(6);
assert.equal(game.overlay, 'shop');
const buyBtn = game.buttons.find((b) => !b.disabled && b.label.startsWith('购买:'));
assert.ok(buyBtn, '神通商店应有可购买项');
touch('down', buyBtn.x + buyBtn.w / 2, buyBtn.y + buyBtn.h / 2);
touch('up', buyBtn.x + buyBtn.w / 2, buyBtn.y + buyBtn.h / 2);
await step(6);
tapBtn('关闭商店');
await step(6);
assert.equal(game.overlay, null);
console.log('3. 神通商店购买与关闭通过');

// 4. 点击开始游戏 -> 匹配成功 -> 进入战斗
tapBtn('开始游戏');
await step(6);
assert.equal(game.screen, 'matchmaking');
await step(100); // 自动过渡到 playing
assert.equal(game.screen, 'playing');
assert.ok(game.battle, '战斗引擎应初始化');
console.log('4. 匹配过场 -> 实时战斗切换通过');

// 5. 触摸拖拽：铁锹扩建 (1, 2)、放置与累计合并、棋盘移位与撤回、点击召唤
const slot0 = game.getTraySlotCenter(0); // 铁锹
const expCell = game.getPlayerCellCenter(1, 2);
touch('down', slot0.x, slot0.y);
touch('move', (slot0.x + expCell.x) / 2, (slot0.y + expCell.y) / 2);
touch('move', expCell.x, expCell.y);
touch('up', expCell.x, expCell.y);
await step(5);
assert.equal(game.battle.sides.player.grid[1][2].unlocked, true, '铁锹拖放应成功扩建 (1,2)');

// 放置槽 2 弓兵到 (2, 2)，合并槽 3 弓兵 -> copies=2, level=2
const slot2 = game.getTraySlotCenter(2);
const slot3 = game.getTraySlotCenter(3);
const cell22 = game.getPlayerCellCenter(2, 2);
touch('down', slot2.x, slot2.y);
touch('move', cell22.x, cell22.y);
touch('up', cell22.x, cell22.y);
await step(5);
assert.equal(game.battle.sides.player.grid[2][2].kind, 'troop');

touch('down', slot3.x, slot3.y);
touch('move', cell22.x, cell22.y);
touch('up', cell22.x, cell22.y);
await step(5);
assert.equal(game.battle.sides.player.grid[2][2].copies, 2, '同种兵营拖放应累计至 2 份');
assert.equal(game.battle.sides.player.grid[2][2].level, 2, '2 份应升至稀有 Tier 2');

// 测试棋盘移位 (2,2) -> (3,2)
const cell32 = game.getPlayerCellCenter(3, 2);
touch('down', cell22.x, cell22.y);
touch('move', cell32.x, cell32.y);
touch('up', cell32.x, cell32.y);
await step(5);
assert.equal(game.battle.sides.player.grid[3][2].copies, 2, '棋盘移位应保留份数');

// 测试点击召唤（默认配装回春灵酒开局 11 灵力 >= 8）
tapBtn('召唤');
await step(5);
assert.equal(game.battle.sides.player.summonCount, 1);

// 推进 180 帧实战交锋
await step(180);
assert.ok(game.battle.units.length > 0, '双方兵营应持续出兵交锋');
console.log('5. 铁锹扩建 / 兵营放置与合并 / 召唤 / 实战交锋验证通过，场内单位数:', game.battle.units.length);

// 6. 触发敌方主营归零 -> 结算弹层 -> 领取奖励 -> 写 wx storage 并弹出战后神通商店
game.battle.sides.enemy.hp = 0;
await step(6);
assert.equal(game.overlay, 'result');
tapBtn('双倍领取');
await step(8);
assert.equal(game.overlay, 'shop', '战后领取应进入神通法术商店');
assert.ok(storage.get('fengshen-xiaojiang-save-v2'), '存档应写入 wx storage');
const saved = JSON.parse(storage.get('fengshen-xiaojiang-save-v2'));
assert.equal(saved.version, 2);
assert.ok(saved.wins >= 4);
console.log('6. 战后结算、双倍领取与 wx storage 持久化验证通过，星数:', saved.stars, '金币:', saved.coins);

// 7. 窗口尺寸变化适配
const hBefore = game.H;
winInfo.windowWidth = 320;
winInfo.windowHeight = 640;
resizeCb({ windowWidth: 320, windowHeight: 640 });
await step(5);
assert.notEqual(game.H.toFixed(1), hBefore.toFixed(1), 'H 应随窗口比例动态调整');
console.log('7. 窗口尺寸变化适配通过：H', hBefore.toFixed(1), '->', game.H.toFixed(1));

console.log('\n微信小游戏适配层（模拟环境）全链路检查通过！');
