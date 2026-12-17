// 《封神小将》主游戏：Canvas 渲染 + 交互 + 关卡流程 + 封神武将技（H5 与微信小游戏共用）
import {
  W,
  N,
  TYPES,
  PALETTE as C,
  LEVELS,
  SKILL_CHARGES,
  SHUFFLE_CHARGES,
} from './config.js';
import * as Board from './board.js';
import {
  rr,
  fillRR,
  strokeRR,
  circle,
  ellipse,
  drawStar,
  drawSparkle,
  rgba,
  mix,
  text,
  wrapText,
  setFont,
  drawTile,
  drawButton,
  drawIcon,
  drawNezha,
  drawAvatar,
  drawCloud,
  drawMountains,
  FONT_SANS,
  FONT_TITLE,
} from './draw.js';
import { Sfx } from './audio.js';

const PAD = 8;
const CELL = 54;
const BOARD = 448; // 8 * 54 + 2 * 8
const BOARD_X = 16;
const TAU = Math.PI * 2;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

const EASE = {
  linear: (p) => p,
  outQuad: (p) => 1 - (1 - p) * (1 - p),
  outCubic: (p) => 1 - Math.pow(1 - p, 3),
  inQuad: (p) => p * p,
  inOutQuad: (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2),
  outBack: (p) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  },
};

const CONFETTI_COLORS = ['#FFD15C', '#FF8A5C', '#FF6B6B', '#FFB3C1', '#7BD88F', '#5CC0F2'];

export class Game {
  constructor(platform) {
    this.platform = platform;
    this.ctx = null;
    this.H = 960;
    this.screen = 'home';
    this.overlay = null;
    this.levelsReturn = null;
    this.overlayTime = 0;
    this.buttons = [];
    this.pointer = null;
    this.time = 0;
    this.lastTs = 0;
    this.idle = 0;
    this.tweens = [];
    this.waits = [];
    this.timers = [];
    this.epoch = 0;
    this.particles = [];
    this.floaters = [];
    this.pressFx = null;
    this.toast = null;
    this.screenFade = 0;
    this.ambient = [];
    this.progress = this.loadProgress();
    this.audioCtx = null;
    this.sfx = null;
    this.audioTried = false;

    this.levelIndex = 0;
    this.level = null;
    this.grid = null;
    this.targets = [];
    this.movesLeft = 0;
    this.score = 0;
    this.combo = 0;
    this.busy = false;
    this.selected = null;
    this.hintMove = null;
    this.skillMode = false;
    this.skillCharges = 0;
    this.shuffleCharges = 0;
    this.winStars = 0;
    this.typeCount = 6;

    this.loop = this.loop.bind(this);
    this.initAmbient();
  }

  // ---------- 存档 ----------
  loadProgress() {
    const def = { unlocked: 1, stars: {}, best: {}, muted: false };
    try {
      const raw = this.platform.loadSave();
      if (!raw) return def;
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!data || typeof data !== 'object') return def;
      return {
        unlocked: clamp(parseInt(data.unlocked, 10) || 1, 1, LEVELS.length),
        stars: data.stars && typeof data.stars === 'object' ? data.stars : {},
        best: data.best && typeof data.best === 'object' ? data.best : {},
        muted: !!data.muted,
      };
    } catch (e) {
      return def;
    }
  }

  persist() {
    try {
      this.platform.saveSave({ ...this.progress });
    } catch (e) {
      /* ignore */
    }
  }

  // ---------- 音效 ----------
  ensureAudio() {
    if (this.audioCtx || this.audioTried) return;
    this.audioTried = true;
    try {
      const ctx = this.platform.createAudioContext();
      if (!ctx) return;
      this.audioCtx = ctx;
      this.sfx = new Sfx(ctx);
      this.sfx.muted = this.progress.muted;
      this.sfx.resume();
    } catch (e) {
      this.audioFailed = true;
    }
  }

  playSfx(name, ...args) {
    if (!this.sfx) return;
    try {
      if (this.sfx.muted) return;
      this.sfx.resume();
      if (typeof this.sfx[name] === 'function') this.sfx[name](...args);
    } catch (e) {
      /* ignore */
    }
  }

  toggleSound() {
    this.progress.muted = !this.progress.muted;
    if (this.sfx) {
      this.sfx.muted = this.progress.muted;
      if (!this.progress.muted) this.playSfx('click');
    }
    this.persist();
  }

  // ---------- 主循环 ----------
  start() {
    this.resize();
    requestAnimationFrame(this.loop);
  }

  resize() {
    const view = this.platform.prepare();
    this.ctx = view.ctx;
    this.H = view.H;
  }

  loop(ts) {
    if (!this.lastTs) this.lastTs = ts;
    const dt = clamp((ts - this.lastTs) / 1000, 0, 0.05);
    this.lastTs = ts;
    this.update(dt);
    this.render();
    requestAnimationFrame(this.loop);
  }

  update(dt) {
    this.time += dt;

    // 补间
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      if (tw.delay > 0) {
        tw.delay -= dt * 1000;
        continue;
      }
      tw.elapsed += dt * 1000;
      const p = clamp(tw.elapsed / tw.duration, 0, 1);
      const e = EASE[tw.ease](p);
      for (const k in tw.to) {
        tw.target[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
      }
      if (p >= 1) {
        this.tweens.splice(i, 1);
        tw.resolve();
      }
    }
    // 等待
    for (let i = this.waits.length - 1; i >= 0; i--) {
      const w = this.waits[i];
      w.left -= dt * 1000;
      if (w.left <= 0) {
        this.waits.splice(i, 1);
        w.resolve();
      }
    }
    // 定时器
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const tm = this.timers[i];
      tm.left -= dt * 1000;
      if (tm.left <= 0) {
        this.timers.splice(i, 1);
        try {
          tm.fn();
        } catch (e) {
          /* ignore */
        }
      }
    }

    // 环境粒子
    for (const p of this.ambient) {
      if (p.kind === 'petal' || p.kind === 'ember') {
        p.yf += p.vy * dt;
        p.x += Math.sin(this.time * 0.7 + p.phase) * p.drift * dt + (p.kind === 'ember' ? 2 : 5) * dt;
        p.rot += p.vr * dt;
        if (p.vy > 0 && p.yf > 1.06) {
          p.yf = -0.05;
          p.x = rand(W);
        }
        if (p.vy < 0 && p.yf < -0.06) {
          p.yf = 1.06;
          p.x = rand(W);
        }
        if (p.x > W + 20) p.x = -20;
      } else if (p.kind === 'cloud') {
        p.x += p.speed * dt;
        if (p.x > W + 100) p.x = -100;
      }
    }

    // 粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity || 0) * dt;
      if (p.vr) p.rot += p.vr * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y > this.H + 60) this.particles.splice(i, 1);
    }
    // 飘字
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    if (this.pressFx) {
      this.pressFx.t += dt;
      if (this.pressFx.t > 0.38) this.pressFx = null;
    }
    if (this.targets) {
      for (const t of this.targets) if (t.pulse > 0) t.pulse = Math.max(0, t.pulse - dt * 3.2);
    }
    if (this.toast && this.time > this.toast.until) this.toast = null;

    // 自动提示
    if (this.screen === 'playing' && !this.overlay) {
      if (!this.busy && !this.skillMode && this.grid) {
        this.idle += dt;
        if (this.idle > 5 && !this.hintMove) {
          this.hintMove = Board.findValidMove(this.grid);
        }
      } else {
        this.idle = 0;
      }
    }
    if (this.overlay) this.overlayTime += dt;

    // 切屏淡入
    if (this.screenFade > 0) this.screenFade = Math.max(0, this.screenFade - dt * 2.6);
  }

  // ---------- 异步小工具 ----------
  addTween(target, props, duration, ease = 'outCubic', delay = 0) {
    const from = {};
    for (const k in props) from[k] = target[k] ?? 0;
    return new Promise((resolve) => {
      this.tweens.push({ target, from, to: props, duration: Math.max(1, duration), delay, elapsed: 0, ease, resolve });
    });
  }

  wait(ms) {
    return new Promise((resolve) => {
      this.waits.push({ left: ms, resolve });
    });
  }

  schedule(ms, fn) {
    this.timers.push({ left: ms, fn });
  }

  cancelAsync() {
    this.epoch++;
    this.tweens = [];
    this.waits = [];
    this.timers = [];
    this.busy = false;
    this.pointer = null;
  }

  // ---------- 环境粒子 ----------
  initAmbient() {
    this.ambient = [];
    for (let i = 0; i < 6; i++) {
      this.ambient.push({
        kind: 'cloud',
        x: rand(-80, W + 60),
        yf: rand(0.05, 0.3),
        speed: rand(3, 8),
        scale: rand(0.75, 1.25),
        alpha: rand(0.35, 0.62),
      });
    }
    // 上升的火星
    for (let i = 0; i < 16; i++) {
      this.ambient.push({
        kind: 'ember',
        x: rand(W),
        yf: rand(1),
        vy: rand(-0.05, -0.022),
        drift: rand(6, 18),
        phase: rand(TAU),
        size: rand(1.8, 4.2),
        color: ['#FFC46B', '#FF925C', '#FFE08A', '#FFB07A'][i % 4],
        alpha: rand(0.45, 0.9),
      });
    }
    // 飘落的莲瓣
    for (let i = 0; i < 8; i++) {
      this.ambient.push({
        kind: 'petal',
        x: rand(W),
        yf: rand(1),
        vy: rand(0.014, 0.03),
        drift: rand(8, 20),
        phase: rand(TAU),
        rot: rand(TAU),
        vr: rand(-0.6, 0.6),
        size: rand(3, 5.5),
        color: ['#FFC4D0', '#FFD8BC', '#FFE7D0', '#FFB8C6'][i % 4],
        alpha: rand(0.35, 0.65),
      });
    }
  }

  // ---------- 特效 ----------
  burst(x, y, color, count = 6, opts = {}) {
    for (let i = 0; i < count; i++) {
      const a = rand(TAU);
      const sp = rand(40, opts.speed || 170);
      const life = rand(0.35, 0.72);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (opts.up ?? 45),
        gravity: opts.gravity ?? 280,
        size: rand(2.2, 5),
        color,
        life,
        maxLife: life,
        shape: Math.random() < 0.3 ? 'petal' : 'dot',
        rot: rand(TAU),
        vr: rand(-8, 8),
      });
    }
    if (this.particles.length > 320) this.particles.splice(0, this.particles.length - 320);
  }

  spawnConfetti() {
    for (let i = 0; i < 46; i++) {
      const life = rand(2.8, 4.6);
      this.particles.push({
        x: rand(W),
        y: rand(-80, this.H * 0.35),
        vx: rand(-28, 28),
        vy: rand(55, 120),
        gravity: 28,
        size: rand(4, 7.5),
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        life,
        maxLife: life,
        shape: i % 3 === 0 ? 'dot' : 'petal',
        rot: rand(TAU),
        vr: rand(-5, 5),
      });
    }
  }

  addFloater(str, x, y, opts = {}) {
    const life = opts.life ?? 1.0;
    this.floaters.push({
      text: str,
      x,
      y,
      vy: opts.vy ?? -36,
      life,
      maxLife: life,
      size: opts.size ?? 20,
      weight: opts.weight ?? '800',
      color: opts.color ?? '#E8942A',
      stroke: opts.stroke ?? '#FFF8EC',
      strokeWidth: opts.strokeWidth ?? 5,
    });
  }

  showToast(str, ms = 1900) {
    this.toast = { text: str, start: this.time, until: this.time + ms / 1000 };
  }

  // ---------- 布局 ----------
  get boardY() {
    return Math.round(184 + (this.H - 808) / 2);
  }
  get controlsY() {
    return this.boardY + BOARD + 16;
  }
  get scoreY() {
    return this.controlsY + 48 + 14;
  }
  get footerY() {
    return this.H - 26;
  }
  cellCenter(r, c) {
    return {
      x: BOARD_X + PAD + (c + 0.5) * CELL,
      y: this.boardY + PAD + (r + 0.5) * CELL,
    };
  }
  cellAt(x, y) {
    const gx = (x - BOARD_X - PAD) / CELL;
    const gy = (y - this.boardY - PAD) / CELL;
    const c = Math.floor(gx);
    const r = Math.floor(gy);
    if (r < 0 || r >= N || c < 0 || c >= N) return null;
    return { r, c };
  }
  canInteract() {
    return this.screen === 'playing' && !this.overlay && !this.busy && !!this.grid;
  }
  get general() {
    return this.level ? this.level.general : LEVELS[0].general;
  }
  isTapSpecial(tile) {
    return !!tile && (tile.special === 'h' || tile.special === 'v' || tile.special === 'bomb');
  }

  // ---------- 输入 ----------
  onPointer(type, x, y) {
    if (type === 'down') {
      this.ensureAudio();
      this.idle = 0;
      this.pressFx = { x, y, t: 0 };
      // 按钮优先（从后往前，后绘制的在上层）
      for (let i = this.buttons.length - 1; i >= 0; i--) {
        const b = this.buttons[i];
        if (b.disabled) continue;
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          this.pointer = null;
          this.playSfx('click');
          try {
            b.action();
          } catch (e) {
            /* ignore */
          }
          return;
        }
      }
      this.pointer = { x0: x, y0: y, x, y, cell: null, swiped: false };
      if (this.canInteract()) {
        this.pointer.cell = this.cellAt(x, y);
      }
    } else if (type === 'move') {
      const p = this.pointer;
      if (!p) return;
      p.x = x;
      p.y = y;
      this.idle = 0;
      this.handleBoardMove(x, y);
    } else {
      const p = this.pointer;
      this.pointer = null;
      if (!p) return;
      this.idle = 0;
      if (!p.swiped) this.handleBoardTap(p.x0, p.y0);
    }
  }

  handleBoardMove(x, y) {
    const p = this.pointer;
    if (!p || p.swiped || !p.cell || !this.canInteract() || this.skillMode) return;
    const dx = x - p.x0;
    const dy = y - p.y0;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < CELL * 0.3) return;
    p.swiped = true;
    let target = null;
    if (Math.abs(dx) > Math.abs(dy)) {
      target = { r: p.cell.r, c: p.cell.c + (dx > 0 ? 1 : -1) };
    } else {
      target = { r: p.cell.r + (dy > 0 ? 1 : -1), c: p.cell.c };
    }
    if (target.r < 0 || target.r >= N || target.c < 0 || target.c >= N) return;
    const from = p.cell;
    this.selected = null;
    this.hintMove = null;
    this.attemptSwap(from, target);
  }

  handleBoardTap(x, y) {
    if (!this.canInteract()) return;
    const cell = this.cellAt(x, y);
    if (!cell) {
      this.selected = null;
      return;
    }
    const tile = this.grid[cell.r][cell.c];
    if (!tile) return;
    if (this.skillMode) {
      this.useSkillAt(cell.r, cell.c);
      return;
    }
    const sel = this.selected;
    if (sel) {
      if (sel.r === cell.r && sel.c === cell.c) {
        this.selected = null;
        return;
      }
      if (Math.abs(sel.r - cell.r) + Math.abs(sel.c - cell.c) === 1) {
        this.selected = null;
        this.hintMove = null;
        this.attemptSwap(sel, cell);
        return;
      }
    }
    if (this.isTapSpecial(tile)) {
      this.selected = null;
      this.activateSpecialTap(cell);
      return;
    }
    this.selected = cell;
    this.hintMove = null;
    this.playSfx('select');
  }

  // ---------- 交换与结算 ----------
  async attemptSwap(a, b) {
    if (!this.canInteract()) return;
    const ta = this.grid[a.r][a.c];
    const tb = this.grid[b.r][b.c];
    if (!ta || !tb) return;
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return;

    this.busy = true;
    this.selected = null;
    this.skillMode = false;
    this.hintMove = null;
    this.idle = 0;
    this.movesLeft--;
    this.playSfx('select');

    // 逻辑交换 + 视觉补间
    this.grid[a.r][a.c] = tb;
    this.grid[b.r][b.c] = ta;
    await Promise.all([
      this.addTween(ta, { ix: b.c, iy: b.r }, 150, 'outCubic'),
      this.addTween(tb, { ix: a.c, iy: a.r }, 150, 'outCubic'),
    ]);

    const rainbow = ta.special === 'rainbow' || tb.special === 'rainbow';
    if (rainbow) {
      const initial = Board.rainbowClearSet(this.grid, b.r, b.c, a.r, a.c);
      for (const t of [ta, tb]) if (t.special === 'rainbow') t.special = null;
      this.playSfx('rainbow');
      this.burst(240, this.boardY + 224, '#FFD15C', 22, { speed: 260 });
      this.addFloater('七彩莲 · 满堂彩！', 240, this.boardY + 52, {
        size: 24,
        color: '#F2553D',
        stroke: '#FFF8EC',
        strokeWidth: 6,
        life: 1.1,
        vy: -14,
      });
      await this.resolveBoard(initial, -1);
      await this.afterResolution();
      return;
    }

    if (Board.findRuns(this.grid).length === 0) {
      // 无效交换：换回，不耗步数
      this.grid[a.r][a.c] = ta;
      this.grid[b.r][b.c] = tb;
      await Promise.all([
        this.addTween(ta, { ix: a.c, iy: a.r }, 150, 'outCubic'),
        this.addTween(tb, { ix: b.c, iy: b.r }, 150, 'outCubic'),
      ]);
      this.movesLeft++;
      this.playSfx('invalid');
      this.busy = false;
      this.idle = 0;
      return;
    }

    await this.resolveBoard(null, Board.keyOf(b.r, b.c));
    await this.afterResolution();
  }

  async activateSpecialTap(cell) {
    if (!this.canInteract()) return;
    const tile = this.grid[cell.r][cell.c];
    if (!this.isTapSpecial(tile)) return;
    this.busy = true;
    this.selected = null;
    this.hintMove = null;
    this.idle = 0;
    this.movesLeft--;
    this.skillMode = false;
    const k = Board.keyOf(cell.r, cell.c);
    const pos = this.cellCenter(cell.r, cell.c);
    this.burst(pos.x, pos.y, '#FFD15C', 12, { speed: 220 });
    this.playSfx('special');
    await this.resolveBoard(new Set([k]), -1);
    await this.afterResolution();
  }

  async resolveBoard(initialSet = null, pivot = -1) {
    let pending = initialSet;
    let pivotKey = pivot;
    let combo = 0;
    while (true) {
      let spawns = [];
      let clearSet;
      if (pending) {
        clearSet = Board.expandSpecials(this.grid, pending);
        pending = null;
        pivotKey = -1;
        if (!clearSet.size) break;
      } else {
        const groups = Board.planMatches(this.grid, pivotKey);
        if (!groups.length) break;
        const init = new Set();
        for (const g of groups) {
          for (const k of g.clear) init.add(k);
          if (g.spawn) spawns.push(g.spawn);
        }
        clearSet = Board.expandSpecials(this.grid, init);
        for (const s of spawns) clearSet.delete(s.k);
      }
      combo++;
      this.combo = combo;
      await this.animateClear(clearSet, spawns, combo);
      await this.dropAndFill();
      pivotKey = -1;
    }
    this.combo = 0;
  }

  async animateClear(clearSet, spawns, combo) {
    const keys = [...clearSet];
    const ps = [];
    const removed = [];
    let delta = 0;
    let sumX = 0;
    let sumY = 0;
    let n = 0;
    let hitsAny = false;

    for (const k of keys) {
      const r = Board.rowOf(k);
      const c = Board.colOf(k);
      const tile = this.grid[r][c];
      if (!tile) continue;
      // 目标计数
      for (const tg of this.targets) {
        if (tg.type === tile.type && tg.got < tg.need) {
          tg.got++;
          tg.pulse = 1;
          hitsAny = true;
        }
      }
      delta += 20 * combo;
      const pos = this.cellCenter(r, c);
      sumX += pos.x;
      sumY += pos.y;
      n++;
      const color = tile.type >= 0 ? TYPES[tile.type].color : '#FFD15C';
      this.burst(pos.x, pos.y, color, 5 + Math.min(3, combo - 1));
      if (tile.special) this.burst(pos.x, pos.y, '#FFD15C', 8, { speed: 220 });
      removed.push([r, c]);
      ps.push(
        this.addTween(
          tile,
          { scale: 0.12, alpha: 0, rot: tile.rot + rand(-0.6, 0.6) },
          170,
          'inQuad',
          rand(0, 45)
        )
      );
    }

    // 生成特殊灵物（不消失，原地变身）
    let spawnScore = 0;
    for (const s of spawns) {
      const r = Board.rowOf(s.k);
      const c = Board.colOf(s.k);
      const tile = this.grid[r][c];
      if (!tile) continue;
      spawnScore += 40;
      const pos = this.cellCenter(r, c);
      ps.push(
        (async () => {
          await this.addTween(tile, { scale: 1.3 }, 110, 'outQuad');
          tile.special = s.kind;
          tile.type = s.kind === 'rainbow' ? -1 : s.type;
          this.burst(pos.x, pos.y, s.kind === 'rainbow' ? '#FFD15C' : '#FFE27A', 12, { speed: 230 });
          this.playSfx('special');
          await this.addTween(tile, { scale: 1 }, 230, 'outBack');
        })()
      );
    }

    this.playSfx('match', combo);
    if (hitsAny) this.playSfx('target');
    const total = delta + spawnScore;
    if (total > 0) {
      this.score += total;
      const fx = n ? sumX / n : 240;
      const fy = n ? sumY / n : this.boardY + 224;
      this.addFloater(`+${total}`, fx, fy, {
        size: 20 + Math.min(8, combo * 2),
        weight: '800',
        color: '#E8942A',
        stroke: '#FFF8EC',
        strokeWidth: 5,
      });
    }
    if (combo >= 2) {
      this.addFloater(`连击 ×${combo}`, 240, this.boardY + 34, {
        size: 24,
        color: '#F2553D',
        stroke: '#FFF8EC',
        strokeWidth: 6,
        vy: -16,
        life: 1.05,
      });
    }

    await Promise.all(ps);
    for (const [r, c] of removed) {
      const tile = this.grid[r][c];
      if (tile && tile.scale < 0.5) this.grid[r][c] = null;
    }
  }

  async dropAndFill() {
    const { falls, spawns } = Board.collapseGrid(this.grid, Math.random, this.typeCount, Board.makeTile);
    const ps = [];
    for (const f of falls) {
      const t = f.tile;
      t.ix = f.col;
      t.iy = f.fromR;
      t.rot = 0;
      const dist = f.toR - f.fromR;
      ps.push(this.addTween(t, { iy: f.toR }, 150 + dist * 30, 'outCubic', f.col * 10));
    }
    for (const s of spawns) {
      const t = s.tile;
      t.ix = s.col;
      t.iy = s.startRow;
      t.scale = 1;
      t.alpha = 1;
      t.rot = 0;
      const dist = s.row - s.startRow;
      ps.push(this.addTween(t, { iy: s.row }, 170 + dist * 30, 'outCubic', s.col * 9));
    }
    if (ps.length) await Promise.all(ps);
  }

  async afterResolution() {
    if (!this.grid) {
      this.busy = false;
      return;
    }
    if (!Board.findValidMove(this.grid)) {
      await this.autoShuffle('山风拂过，灵物重新排好了');
    }
    if (this.isWin()) {
      this.finishWin();
      this.busy = false;
      return;
    }
    if (this.movesLeft <= 0) {
      this.finishLose();
      this.busy = false;
      return;
    }
    this.busy = false;
    this.idle = 0;
  }

  async autoShuffle(message) {
    this.showToast(message);
    const ok = Board.reshuffleTypes(this.grid, this.typeCount, Math.random);
    if (!ok) {
      // 极端情况下重新生成普通灵物
      for (let tries = 0; tries < 50; tries++) {
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const t = this.grid[r][c];
            if (t && t.special === null) t.type = Math.floor(Math.random() * this.typeCount);
          }
        }
        if (Board.findRuns(this.grid).length === 0 && Board.findValidMove(this.grid)) break;
      }
    }
    const ps = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const t = this.grid[r][c];
        if (!t) continue;
        t.scale = 0.72;
        t.alpha = 0.35;
        t.rot = rand(-0.4, 0.4);
        const delay = (r + c) * 14;
        ps.push(this.addTween(t, { alpha: 1 }, 150, 'linear', delay));
        ps.push(this.addTween(t, { scale: 1, rot: 0 }, 300, 'outBack', delay));
      }
    }
    this.playSfx('shuffle');
    if (ps.length) await Promise.all(ps);
  }

  isWin() {
    return this.targets.length > 0 && this.targets.every((t) => t.got >= t.need);
  }

  finishWin() {
    const lv = this.level;
    const stars = 1 + (this.score >= lv.s2 ? 1 : 0) + (this.score >= lv.s3 ? 1 : 0);
    this.winStars = stars;
    const p = this.progress;
    p.stars[this.levelIndex] = Math.max(p.stars[this.levelIndex] || 0, stars);
    p.best[this.levelIndex] = Math.max(p.best[this.levelIndex] || 0, this.score);
    p.unlocked = Math.max(p.unlocked, Math.min(LEVELS.length, this.levelIndex + 2));
    this.persist();
    this.overlay = 'win';
    this.overlayTime = 0;
    this.selected = null;
    this.skillMode = false;
    this.hintMove = null;
    this.playSfx('win');
    for (let i = 0; i < stars; i++) {
      this.schedule(380 + i * 250, () => this.playSfx('star', i));
    }
    this.spawnConfetti();
  }

  finishLose() {
    this.overlay = 'lose';
    this.overlayTime = 0;
    this.selected = null;
    this.skillMode = false;
    this.hintMove = null;
    this.playSfx('lose');
  }

  // ---------- 武将技 ----------
  useSkillButton() {
    if (!this.canInteract()) return;
    const gen = this.general;
    if (this.skillCharges <= 0) {
      this.showToast(`「${gen.skill}」本关已经发动过了`);
      return;
    }
    if (gen.mode === 'instant') {
      this.skillMode = false;
      this.selected = null;
      this.hintMove = null;
      this.activateInstantSkill();
      return;
    }
    if (this.skillMode) {
      this.skillMode = false;
      return;
    }
    this.skillMode = true;
    this.selected = null;
    this.hintMove = null;
    this.playSfx('select');
    this.showToast(`「${gen.skill}」点选一枚灵物发动`, 1600);
  }

  // 按武将技规则计算要清除的格子集合；返回 null 表示当前选择无效
  skillKeys(gen, r, c) {
    const set = new Set();
    const add = (rr2, cc2) => {
      if (rr2 >= 0 && rr2 < N && cc2 >= 0 && cc2 < N) set.add(Board.keyOf(rr2, cc2));
    };
    switch (gen.id) {
      case 'nezha': // 三头六臂：整行 + 整列
        for (let i = 0; i < N; i++) {
          add(r, i);
          add(i, c);
        }
        break;
      case 'yangjian': { // 天眼通：清除全场同色灵物
        const tile = this.grid[r][c];
        if (!tile || tile.type < 0) return null;
        const t = tile.type;
        for (let rr2 = 0; rr2 < N; rr2++) {
          for (let cc2 = 0; cc2 < N; cc2++) {
            const o = this.grid[rr2][cc2];
            if (o && o.type === t) set.add(Board.keyOf(rr2, cc2));
          }
        }
        break;
      }
      case 'huangtianhua': // 钻心钉：周围 3×3
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add(r + dr, c + dc);
        break;
      case 'longji': // 雾露乾坤网：两条对角线
        for (let i = 0; i < N; i++) {
          add(i, c + (i - r));
          add(i, c - (i - r));
        }
        break;
      case 'jinzha': // 遁龙桩：所在及左右三列
        for (let dc = -1; dc <= 1; dc++) for (let rr2 = 0; rr2 < N; rr2++) add(rr2, c + dc);
        break;
      case 'muzha': // 吴钩双剑：所在及上下三行
        for (let dr = -1; dr <= 1; dr++) for (let cc2 = 0; cc2 < N; cc2++) add(r + dr, cc2);
        break;
      case 'jiangziya': // 打神鞭：米字（行、列、双对角线）
        for (let i = 0; i < N; i++) {
          add(r, i);
          add(i, c);
          add(i, c + (i - r));
          add(i, c - (i - r));
        }
        break;
      default:
        add(r, c);
    }
    return set;
  }

  async useSkillAt(r, c) {
    if (!this.canInteract() || !this.skillMode) return;
    const gen = this.general;
    if (this.skillCharges <= 0) {
      this.skillMode = false;
      return;
    }
    const tile = this.grid[r][c];
    if (!tile) return;
    const pos = this.cellCenter(r, c);

    if (gen.id === 'dengchanyu') {
      // 五光石：将选中的灵物点化成七彩莲
      if (tile.special === 'rainbow') {
        this.showToast('这已经是一枚七彩莲了，换一枚吧');
        return;
      }
      this.skillCharges--;
      this.skillMode = false;
      this.selected = null;
      this.hintMove = null;
      this.busy = true;
      this.idle = 0;
      this.playSfx('special');
      this.burst(pos.x, pos.y, '#FFD15C', 12, { speed: 220 });
      this.burst(pos.x, pos.y, '#FF8A9B', 6, { speed: 160 });
      await this.addTween(tile, { scale: 1.32 }, 120, 'outQuad');
      tile.special = 'rainbow';
      tile.type = -1;
      this.addFloater('五光石！', pos.x, pos.y - 18, {
        size: 18,
        color: '#C55A8E',
        stroke: '#FFF8EC',
        strokeWidth: 5,
      });
      await this.addTween(tile, { scale: 1 }, 240, 'outBack');
      this.busy = false;
      this.idle = 0;
      return;
    }

    if (gen.id === 'yangjian' && tile.type < 0) {
      this.showToast('天眼通需要点选一枚普通灵物');
      return;
    }

    const keys = this.skillKeys(gen, r, c);
    if (!keys || !keys.size) return;

    this.skillCharges--;
    this.skillMode = false;
    this.selected = null;
    this.hintMove = null;
    this.busy = true;
    this.idle = 0;
    this.playSfx('special');
    this.burst(pos.x, pos.y, gen.color, 16, { speed: 260 });
    this.addFloater(`${gen.name}·${gen.skill}`, pos.x, pos.y - 26, {
      size: 19,
      color: gen.color,
      stroke: '#FFF8EC',
      strokeWidth: 5.5,
      vy: -28,
      life: 1.15,
    });
    await this.resolveBoard(keys, -1);
    await this.afterResolution();
  }

  async activateInstantSkill() {
    const gen = this.general;
    if (this.skillCharges <= 0) {
      this.showToast(`「${gen.skill}」本关已经发动过了`);
      return;
    }
    this.skillCharges--;
    this.skillMode = false;
    this.selected = null;
    this.hintMove = null;
    this.idle = 0;

    if (gen.id === 'tuxingsun') {
      this.movesLeft += 3;
      this.playSfx('target');
      const p = { x: 394, y: 132 };
      this.burst(p.x, p.y, '#FFD15C', 14, { speed: 200 });
      this.burst(p.x, p.y, '#FF8A64', 8, { speed: 150 });
      this.addFloater('+3 步', p.x, p.y - 6, {
        size: 22,
        color: '#E0523A',
        stroke: '#FFF8EC',
        strokeWidth: 5,
        vy: -30,
        life: 1.1,
      });
      this.showToast('「地行术」步数 +3', 1500);
      return;
    }

    if (gen.id === 'leizhenzi') {
      this.busy = true;
      const keys = new Set();
      for (let r = 0; r < 2; r++) for (let c = 0; c < N; c++) keys.add(Board.keyOf(r, c));
      for (let r = N - 2; r < N; r++) for (let c = 0; c < N; c++) keys.add(Board.keyOf(r, c));
      this.playSfx('special');
      const y1 = this.boardY + 56;
      const y2 = this.boardY + BOARD - 56;
      for (let i = 0; i < 5; i++) {
        this.burst(72 + i * 84, y1, '#BFE0FF', 8, { speed: 210 });
        this.burst(72 + i * 84, y2, '#BFE0FF', 8, { speed: 210 });
      }
      this.addFloater('风雷震！', 240, this.boardY + 224, {
        size: 26,
        color: '#3E6FD0',
        stroke: '#FFF8EC',
        strokeWidth: 6,
        life: 1.1,
      });
      await this.resolveBoard(keys, -1);
      await this.afterResolution();
      return;
    }
  }

  async useShuffle() {
    if (!this.canInteract()) return;
    if (this.shuffleCharges <= 0) {
      this.showToast('「重排」次数用完了');
      return;
    }
    this.shuffleCharges--;
    this.skillMode = false;
    this.selected = null;
    this.hintMove = null;
    this.busy = true;
    this.idle = 0;
    await this.autoShuffle('重排完成');
    this.busy = false;
    this.idle = 0;
  }

  useHint() {
    if (!this.canInteract()) return;
    this.hintMove = Board.findValidMove(this.grid);
    this.idle = 0;
    this.skillMode = false;
    if (this.hintMove) this.playSfx('select');
  }

  // ---------- 页面跳转 ----------
  startLevel(idx) {
    idx = clamp(idx, 0, LEVELS.length - 1);
    this.cancelAsync();
    const epoch = this.epoch;
    const lv = LEVELS[idx];
    this.levelIndex = idx;
    this.level = lv;
    this.typeCount = lv.typeCount;
    this.screen = 'playing';
    this.overlay = null;
    this.levelsReturn = null;
    this.overlayTime = 0;
    this.selected = null;
    this.hintMove = null;
    this.skillMode = false;
    this.idle = 0;
    this.combo = 0;
    this.movesLeft = lv.moves;
    this.score = 0;
    this.skillCharges = SKILL_CHARGES;
    this.shuffleCharges = SHUFFLE_CHARGES;
    this.targets = lv.targets.map((t) => ({ type: t.type, need: t.need, got: 0, pulse: 0 }));
    this.grid = Board.generateGrid(this.typeCount, Math.random, Board.makeTile);
    this.floaters = [];
    this.busy = true;
    this.screenFade = 1;

    const ps = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const t = this.grid[r][c];
        t.ix = c;
        t.iy = r;
        t.scale = 0.35;
        t.alpha = 0;
        t.rot = rand(-0.35, 0.35);
        const delay = (r + c) * 20;
        ps.push(this.addTween(t, { alpha: 1 }, 140, 'linear', delay));
        ps.push(this.addTween(t, { scale: 1, rot: 0 }, 320, 'outBack', delay));
      }
    }
    Promise.all(ps).then(() => {
      if (this.epoch === epoch && this.screen === 'playing' && !this.overlay) {
        this.busy = false;
        this.idle = 0;
      }
    });
  }

  goHome() {
    this.cancelAsync();
    this.screen = 'home';
    this.overlay = null;
    this.levelsReturn = null;
    this.overlayTime = 0;
    this.selected = null;
    this.skillMode = false;
    this.hintMove = null;
    this.busy = false;
    this.grid = null;
    this.floaters = [];
    this.screenFade = 1;
  }

  retryLevel() {
    this.startLevel(this.levelIndex);
  }

  nextLevel() {
    if (this.levelIndex + 1 < LEVELS.length) this.startLevel(this.levelIndex + 1);
    else this.goHome();
  }

  openLevels() {
    if (this.overlay === 'levels') return;
    if (!this.overlay) {
      if (this.screen === 'playing' && this.busy) return;
      this.levelsReturn = null;
    } else {
      this.levelsReturn = this.overlay;
    }
    this.overlay = 'levels';
    this.overlayTime = 0;
    this.skillMode = false;
    this.selected = null;
    this.pointer = null;
  }

  openHowto() {
    this.overlay = 'howto';
    this.overlayTime = 0;
    this.pointer = null;
  }

  openGenerals() {
    this.levelsReturn = null;
    this.overlay = 'generals';
    this.overlayTime = 0;
    this.pointer = null;
  }

  closeOverlay() {
    if (this.overlay === 'levels') {
      this.overlay = this.levelsReturn || null;
      this.levelsReturn = null;
      this.overlayTime = 0;
    } else if (this.overlay === 'howto' || this.overlay === 'generals') {
      this.overlay = null;
      this.overlayTime = 0;
    }
  }

  // ---------- 渲染 ----------
  loopRenderSetup() {
    const view = this.platform.prepare();
    this.ctx = view.ctx;
    this.H = view.H;
    const ctx = this.ctx;
    ctx.setTransform(view.bw / W, 0, 0, view.bh / view.H, 0, 0);
    ctx.globalAlpha = 1;
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    return ctx;
  }

  render() {
    if (!this.ctx && !this.platform) return;
    const ctx = this.loopRenderSetup();
    if (!ctx) return;
    const H = this.H;
    this.buttons = [];

    // 背景
    if (this.screen === 'home') {
      this.drawHome(ctx);
    } else {
      this.drawPlaying(ctx);
    }

    // 弹层
    if (this.overlay) {
      this.buttons = [];
      this.drawOverlay(ctx);
    }

    // 飘字/粒子（弹层之上也保留一些）
    if (!this.overlay || this.overlay === 'levels' || this.overlay === 'howto' || this.overlay === 'generals') {
      this.drawEffects(ctx);
    }

    // 按压波纹
    if (this.pressFx) {
      const p = this.pressFx;
      const k = p.t / 0.38;
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8 + k * 26, 0, TAU);
      ctx.strokeStyle = '#FFD15C';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // 切屏淡入
    if (this.screenFade > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.screenFade) * 0.85;
      ctx.fillStyle = this.screen === 'home' ? '#FFF1D8' : '#FFF6E6';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // ---------- 绘制：首页 ----------
  drawXiqiCity(ctx, H, t) {
    const baseY = H - 96;
    ctx.save();
    // 城墙主体
    const g = ctx.createLinearGradient(0, baseY, 0, H);
    g.addColorStop(0, '#7E3E36');
    g.addColorStop(1, '#432124');
    ctx.fillStyle = g;
    ctx.fillRect(-10, baseY, W + 20, H - baseY + 10);
    // 垛口
    for (let x = 8; x < W; x += 34) {
      fillRR(ctx, x, baseY - 13, 20, 16, 3, '#7E3E36');
    }
    // 砖纹
    ctx.strokeStyle = 'rgba(255,214,170,.10)';
    ctx.lineWidth = 1.2;
    for (let r = 0; r < 3; r++) {
      const y = baseY + 20 + r * 22;
      ctx.beginPath();
      ctx.moveTo(-10, y);
      ctx.lineTo(W + 10, y);
      ctx.stroke();
    }
    // 两侧箭楼
    for (const sx of [42, W - 42]) {
      fillRR(ctx, sx - 28, baseY - 50, 56, 52, 4, '#6E352F');
      ctx.fillStyle = '#3B1E21';
      ctx.beginPath();
      ctx.moveTo(sx - 42, baseY - 48);
      ctx.quadraticCurveTo(sx - 30, baseY - 56, sx - 25, baseY - 62);
      ctx.lineTo(sx - 22, baseY - 78);
      ctx.lineTo(sx + 22, baseY - 78);
      ctx.lineTo(sx + 25, baseY - 62);
      ctx.quadraticCurveTo(sx + 30, baseY - 56, sx + 42, baseY - 48);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#C98F3A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 25, baseY - 78);
      ctx.lineTo(sx + 25, baseY - 78);
      ctx.stroke();
      fillRR(ctx, sx - 5, baseY - 40, 10, 15, 5, 'rgba(255,196,90,.88)');
    }
    // 中央城楼
    const cx = 240;
    fillRR(ctx, cx - 78, baseY - 24, 156, 46, 5, '#5C2C2A');
    fillRR(ctx, cx - 64, baseY - 56, 128, 36, 4, '#6E352F');
    ctx.fillStyle = '#341B1F';
    ctx.beginPath();
    ctx.moveTo(cx - 92, baseY - 52);
    ctx.quadraticCurveTo(cx - 70, baseY - 61, cx - 64, baseY - 68);
    ctx.lineTo(cx - 54, baseY - 92);
    ctx.lineTo(cx + 54, baseY - 92);
    ctx.lineTo(cx + 64, baseY - 68);
    ctx.quadraticCurveTo(cx + 70, baseY - 61, cx + 92, baseY - 52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D39A42';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 56, baseY - 92);
    ctx.lineTo(cx + 56, baseY - 92);
    ctx.stroke();
    // 匾额「西岐」
    fillRR(ctx, cx - 30, baseY - 48, 60, 22, 6, '#2C1619');
    strokeRR(ctx, cx - 29, baseY - 47, 58, 20, 5.5, 'rgba(233,166,43,.7)', 1.4);
    text(ctx, '西岐', cx, baseY - 36.5, {
      size: 13,
      weight: '800',
      family: FONT_TITLE,
      color: '#FFD98A',
    });
    // 城门洞与暖光
    ctx.fillStyle = '#2B1619';
    ctx.beginPath();
    ctx.moveTo(cx - 34, H + 6);
    ctx.lineTo(cx - 34, baseY + 54);
    ctx.quadraticCurveTo(cx - 34, baseY + 22, cx, baseY + 22);
    ctx.quadraticCurveTo(cx + 34, baseY + 22, cx + 34, baseY + 54);
    ctx.lineTo(cx + 34, H + 6);
    ctx.closePath();
    ctx.fill();
    const gateGlow = ctx.createLinearGradient(0, baseY + 30, 0, H);
    gateGlow.addColorStop(0, 'rgba(255,178,80,0)');
    gateGlow.addColorStop(1, 'rgba(255,178,80,.4)');
    ctx.fillStyle = gateGlow;
    ctx.fillRect(cx - 33, baseY + 24, 66, H - baseY);
    // 城头旗
    for (const [fx, dir] of [
      [cx - 72, -1],
      [cx + 72, 1],
    ]) {
      ctx.strokeStyle = '#2C1619';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx, baseY - 56);
      ctx.lineTo(fx, baseY - 104);
      ctx.stroke();
      const wave = Math.sin(t * 3 + dir) * 4;
      ctx.fillStyle = '#D9432F';
      ctx.beginPath();
      ctx.moveTo(fx, baseY - 104);
      ctx.quadraticCurveTo(fx + dir * 14, baseY - 108 + wave, fx + dir * 30, baseY - 100 + wave);
      ctx.lineTo(fx + dir * 26, baseY - 82 + wave);
      ctx.quadraticCurveTo(fx + dir * 12, baseY - 86 - wave, fx, baseY - 84);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawHome(ctx) {
    const H = this.H;
    const t = this.time;

    // 夕阳天空
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#FFF5E1');
    sky.addColorStop(0.36, '#FFE4C0');
    sky.addColorStop(0.66, '#FFC69B');
    sky.addColorStop(1, '#F19A7B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 暖阳
    const sun = ctx.createRadialGradient(360, 156, 10, 360, 156, 200);
    sun.addColorStop(0, 'rgba(255,242,196,.95)');
    sun.addColorStop(0.35, 'rgba(255,220,150,.55)');
    sun.addColorStop(1, 'rgba(255,210,140,0)');
    circle(ctx, 360, 156, 200, sun);
    circle(ctx, 360, 156, 48, 'rgba(255,246,214,.78)');

    // 云
    for (const p of this.ambient) {
      if (p.kind === 'cloud') drawCloud(ctx, p.x, p.yf * H, p.scale, p.alpha, '#FFF6E4');
    }

    // 群山
    drawMountains(ctx, W, H, 'far');
    drawMountains(ctx, W, H, 'mid');
    drawMountains(ctx, W, H, 'ridge');

    // 山间尘雾
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const mx = 96 + i * 150 + Math.sin(t * 0.25 + i * 1.7) * 26;
      const my = H * 0.68 + i * 20;
      const g = ctx.createRadialGradient(mx, my, 4, mx, my, 150);
      g.addColorStop(0, 'rgba(255,232,204,.42)');
      g.addColorStop(1, 'rgba(255,232,204,0)');
      ellipse(ctx, mx, my, 150, 32, g);
    }
    ctx.restore();

    // 西岐城
    this.drawXiqiCity(ctx, H, t);

    // 火星与莲瓣
    this.drawAmbient(ctx, 'ember');
    this.drawAmbient(ctx, 'petal');

    // 顶部印章
    const sealText = '封神榜 · 原创三消小游戏';
    setFont(ctx, 12, '600');
    const sealW = ctx.measureText(sealText).width + 34;
    fillRR(ctx, (W - sealW) / 2, 48, sealW, 28, 14, 'rgba(255,251,242,.72)');
    strokeRR(ctx, (W - sealW) / 2 + 0.5, 48.5, sealW - 1, 27, 13.5, 'rgba(190,130,90,.45)', 1);
    text(ctx, sealText, W / 2, 62, { size: 12, weight: '600', color: '#9A5A42' });

    // 标题
    text(ctx, '封神小将', W / 2, 148, {
      size: 74,
      weight: '900',
      family: FONT_TITLE,
      color: '#4A241C',
      stroke: '#FFF6E3',
      strokeWidth: 11,
      shadow: 'rgba(130,50,25,.28)',
      shadowBlur: 10,
      shadowY: 5,
    });
    drawIcon(ctx, 4, 50, 124, 1.05);
    drawIcon(ctx, 1, 430, 166, 0.95);
    drawSparkle(ctx, 422, 112, 7, '#FFE7A8', 0.9);
    drawSparkle(ctx, 64, 178, 5, '#FFE7A8', 0.8);

    // 副标题
    text(ctx, '西岐护驾 · 三消封神', W / 2, 208, {
      size: 17,
      weight: '700',
      color: '#9C3E2A',
    });

    // 哪吒
    const mascotY = Math.round(H * 0.445);
    const halo = ctx.createRadialGradient(W / 2, mascotY + 8, 20, W / 2, mascotY + 8, 150);
    halo.addColorStop(0, 'rgba(255,246,214,.62)');
    halo.addColorStop(1, 'rgba(255,246,214,0)');
    circle(ctx, W / 2, mascotY + 8, 150, halo);
    drawNezha(ctx, W / 2, mascotY - 6, t, 1.0);

    // 标语
    const tagY = mascotY + 140;
    text(ctx, '三消破阵，护送武王出五关', W / 2, tagY, {
      size: 21,
      weight: '800',
      color: '#5B2A1E',
    });
    text(ctx, '商纣无道，西岐起兵。和封神小将们一起', W / 2, tagY + 32, {
      size: 14,
      weight: '500',
      color: '#7C4A3A',
    });
    text(ctx, '集齐封神灵物，闯过十关，会师孟津。', W / 2, tagY + 54, {
      size: 14,
      weight: '500',
      color: '#7C4A3A',
    });

    // 统计
    const cleared = LEVELS.reduce(
      (acc, _, i) => acc + ((this.progress.stars[i] || 0) > 0 ? 1 : 0),
      0
    );
    const bound = clamp(this.progress.unlocked, 1, LEVELS.length);
    const nextIdx = bound - 1;

    // 主按钮
    const btnY = mascotY + 232;
    this.drawBtn({
      x: 90,
      y: btnY,
      w: 300,
      h: 76,
      label: cleared > 0 ? '继续闯关' : '开始闯关',
      sub: `第 ${nextIdx + 1} 关 · ${LEVELS[nextIdx].title} · ${LEVELS[nextIdx].general.name}同行`,
      style: 'primary',
      size: 26,
      action: () => this.startLevel(nextIdx),
    });

    // 次级按钮
    const secY = btnY + 94;
    const secW = 124;
    const secGap = 10;
    const secX0 = (W - (secW * 3 + secGap * 2)) / 2;
    this.drawBtn({
      x: secX0,
      y: secY,
      w: secW,
      h: 48,
      label: '关卡图',
      style: 'ghost',
      size: 16,
      action: () => {
        this.levelsReturn = null;
        this.overlay = 'levels';
        this.overlayTime = 0;
      },
    });
    this.drawBtn({
      x: secX0 + secW + secGap,
      y: secY,
      w: secW,
      h: 48,
      label: '武将录',
      style: 'ghost',
      size: 16,
      action: () => this.openGenerals(),
    });
    this.drawBtn({
      x: secX0 + (secW + secGap) * 2,
      y: secY,
      w: secW,
      h: 48,
      label: '玩法',
      style: 'ghost',
      size: 16,
      action: () => this.openHowto(),
    });

    // 统计文字
    const statY = secY + 70;
    const statText = `已破 ${cleared} / ${LEVELS.length} 关 · 结缘武将 ${bound} / ${LEVELS.length} 位`;
    setFont(ctx, 13, '600');
    const statW = ctx.measureText(statText).width + 32;
    fillRR(ctx, (W - statW) / 2, statY - 15, statW, 30, 15, 'rgba(255,251,242,.72)');
    text(ctx, statText, W / 2, statY, {
      size: 13,
      weight: '600',
      color: '#6E3E2E',
    });

    // 页脚
    text(ctx, '封神小将 · 三消破阵，护送武王', W / 2, H - 22, {
      size: 11,
      weight: '500',
      color: 'rgba(255,246,232,.82)',
    });
  }

  // ---------- 绘制：通用小工具 ----------
  drawBtn(b) {
    const disabled = !!b.disabled;
    drawButton(this.ctx, { ...b, disabled });
    this.buttons.push({ ...b, disabled });
  }

  drawRoundBtn(x, y, size, action, iconFn, opts = {}) {
    const ctx = this.ctx;
    const disabled = !!opts.disabled;
    ctx.save();
    ctx.globalAlpha *= disabled ? 0.5 : 1;
    ctx.shadowColor = 'rgba(120,70,40,.2)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    fillRR(ctx, x, y, size, size, size / 2, 'rgba(255,251,242,.94)');
    ctx.restore();
    strokeRR(ctx, x + 0.75, y + 0.75, size - 1.5, size - 1.5, size / 2, 'rgba(214,176,138,.7)', 1.5);
    ctx.save();
    if (disabled) ctx.globalAlpha *= 0.5;
    iconFn(ctx, x + size / 2, y + size / 2);
    ctx.restore();
    this.buttons.push({ x, y, w: size, h: size, action, disabled });
  }

  drawAmbient(ctx, kind) {
    const H = this.H;
    const t = this.time;
    for (const p of this.ambient) {
      if (p.kind !== kind) continue;
      if (p.kind === 'petal') {
        ctx.save();
        ctx.translate(p.x, p.yf * H);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.5, p.size * 0.8, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'ember') {
        const pulse = 0.65 + 0.35 * Math.sin(t * 3 + p.phase);
        ctx.save();
        ctx.globalAlpha = p.alpha * pulse;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 9;
        circle(ctx, p.x, p.yf * H, p.size, p.color);
        ctx.restore();
      }
    }
  }

  drawEffects(ctx) {
    // 粒子
    for (const p of this.particles) {
      const a = clamp(p.life / Math.min(p.maxLife, 0.6), 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.shape === 'petal') {
        ctx.rotate(p.rot || 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.45, p.size * 0.78, 0, 0, TAU);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    // 飘字
    for (const f of this.floaters) {
      const a = clamp(f.life / 0.3, 0, 1);
      const pop = f.maxLife - f.life < 0.12 ? 0.85 + 0.15 * ((f.maxLife - f.life) / 0.12) : 1;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(f.x, f.y);
      ctx.scale(pop, pop);
      text(ctx, f.text, 0, 0, {
        size: f.size,
        weight: f.weight,
        color: f.color,
        stroke: f.stroke,
        strokeWidth: f.strokeWidth,
      });
      ctx.restore();
    }
  }

  drawToast(ctx) {
    if (!this.toast) return;
    const t = this.toast;
    const left = t.until - this.time;
    const elapsed = this.time - t.start;
    const a = clamp(Math.min(elapsed / 0.15, left / 0.3), 0, 1);
    if (a <= 0) return;
    setFont(ctx, 14, '600');
    const w = ctx.measureText(t.text).width + 40;
    const x = (W - w) / 2;
    const y = this.boardY - 34;
    ctx.save();
    ctx.globalAlpha = a;
    fillRR(ctx, x, y - 17, w, 34, 17, 'rgba(74,42,28,.88)');
    text(ctx, t.text, W / 2, y + 1, { size: 14, weight: '600', color: '#FFF8EC' });
    ctx.restore();
  }

  // ---------- 绘制：游戏界面 ----------
  drawPlaying(ctx) {
    const H = this.H;
    // 背景
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#FFF9EE');
    bg.addColorStop(0.5, '#FFEEDD');
    bg.addColorStop(1, '#FFD9C4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 暖光
    const glow = ctx.createRadialGradient(408, 54, 8, 408, 54, 190);
    glow.addColorStop(0, 'rgba(255,225,170,.55)');
    glow.addColorStop(1, 'rgba(255,225,170,0)');
    circle(ctx, 408, 54, 190, glow);

    // 底部柔和暖光
    const footGlow = ctx.createRadialGradient(240, H - 40, 20, 240, H - 40, 300);
    footGlow.addColorStop(0, 'rgba(255,186,140,.30)');
    footGlow.addColorStop(1, 'rgba(255,186,140,0)');
    ellipse(ctx, 240, H - 40, 300, 170, footGlow);

    // 火星与莲瓣
    this.drawAmbient(ctx, 'ember');
    this.drawAmbient(ctx, 'petal');

    // 同行武将的台词
    if (this.level) {
      const gen = this.level.general;
      const line = `「${gen.name}」${this.level.story}`;
      setFont(ctx, 12.5, '500');
      const sw = ctx.measureText(line).width;
      drawSparkle(ctx, W / 2 - sw / 2 - 14, 218, 4, '#E7B56A', 0.85);
      drawSparkle(ctx, W / 2 + sw / 2 + 14, 218, 4, '#E7B56A', 0.85);
      text(ctx, line, W / 2, 218, {
        size: 12.5,
        weight: '500',
        color: 'rgba(134,96,79,.88)',
      });
    }

    // 顶部 HUD
    this.drawHud(ctx);

    // 目标面板
    this.drawTargets(ctx);

    // 棋盘
    this.drawBoard(ctx);

    // 武将技 / 提示 / 重排
    this.drawControls(ctx);

    // 得分与星级进度
    this.drawScore(ctx);

    // 页脚提示
    const gen = this.general;
    let foot = '拖动或点击相邻灵物交换 · 三连即可消除';
    if (this.skillMode) foot = `武将技「${gen.skill}」：${gen.desc}（不耗步数）`;
    text(ctx, foot, W / 2, H - 26, {
      size: 12.5,
      weight: '500',
      color: this.skillMode ? '#C2462F' : 'rgba(74,42,32,.5)',
    });

    // 提示气泡
    this.drawToast(ctx);
  }

  drawHud(ctx) {
    const canUse = this.canInteract();

    // 菜单按钮
    this.drawRoundBtn(
      20,
      20,
      44,
      () => this.openLevels(),
      (c, cx, cy) => {
        c.save();
        c.strokeStyle = C.ink;
        c.lineWidth = 2.6;
        c.lineCap = 'round';
        for (const dy of [-6, 0, 6]) {
          c.beginPath();
          c.moveTo(cx - 8, cy + dy);
          c.lineTo(cx + 8, cy + dy);
          c.stroke();
        }
        c.restore();
      },
      { disabled: !canUse }
    );

    // 关卡标题
    text(ctx, `第 ${this.levelIndex + 1} 关 · ${this.level.title}`, W / 2, 42, {
      size: 17,
      weight: '800',
      color: C.ink,
    });

    // 音效按钮
    this.drawRoundBtn(
      W - 64,
      20,
      44,
      () => this.toggleSound(),
      (c, cx, cy) => {
        c.save();
        c.strokeStyle = C.ink;
        c.fillStyle = C.ink;
        c.lineWidth = 2.2;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        // 小喇叭
        c.beginPath();
        c.moveTo(cx - 10, cy - 4);
        c.lineTo(cx - 5, cy - 4);
        c.lineTo(cx + 1, cy - 9);
        c.lineTo(cx + 1, cy + 9);
        c.lineTo(cx - 5, cy + 4);
        c.lineTo(cx - 10, cy + 4);
        c.closePath();
        c.fill();
        if (this.progress.muted) {
          c.strokeStyle = '#D2553C';
          c.beginPath();
          c.moveTo(cx + 5, cy - 5);
          c.lineTo(cx + 13, cy + 5);
          c.moveTo(cx + 13, cy - 5);
          c.lineTo(cx + 5, cy + 5);
          c.stroke();
        } else {
          c.beginPath();
          c.arc(cx + 2, cy, 6.5, -0.85, 0.85);
          c.stroke();
          c.beginPath();
          c.arc(cx + 2, cy, 11.5, -0.85, 0.85);
          c.stroke();
        }
        c.restore();
      }
    );
  }

  drawTargets(ctx) {
    const px = 20;
    const py = 78;
    const pw = 440;
    const ph = 108;

    ctx.save();
    ctx.shadowColor = 'rgba(150,90,50,.16)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    fillRR(ctx, px, py, pw, ph, 26, 'rgba(255,251,242,.95)');
    ctx.restore();
    strokeRR(ctx, px + 0.75, py + 0.75, pw - 1.5, ph - 1.5, 25.5, 'rgba(232,200,166,.8)', 1.5);

    // 标题
    circle(ctx, px + 26, py + 21, 3.5, C.jade);
    text(ctx, '本关目标', px + 36, py + 22, {
      size: 13,
      weight: '700',
      color: C.jadeDeep,
      align: 'left',
    });

    // 步数框
    const mx = 344;
    const my = 90;
    const mw = 100;
    const mh = 84;
    const low = this.movesLeft <= 5;
    ctx.save();
    ctx.shadowColor = 'rgba(210,80,50,.3)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    const mg = ctx.createLinearGradient(0, my, 0, my + mh);
    if (low) {
      mg.addColorStop(0, '#FF9D6B');
      mg.addColorStop(1, '#E54C36');
    } else {
      mg.addColorStop(0, '#FF8D68');
      mg.addColorStop(1, '#F26146');
    }
    fillRR(ctx, mx, my, mw, mh, 22, mg);
    ctx.restore();
    ctx.save();
    rr(ctx, mx, my, mw, mh, 22);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.fillRect(mx, my, mw, mh * 0.45);
    ctx.restore();
    text(ctx, '剩余步数', mx + mw / 2, my + 20, {
      size: 12,
      weight: '600',
      color: 'rgba(255,248,236,.9)',
    });
    text(ctx, String(Math.max(0, this.movesLeft)), mx + mw / 2, my + 53, {
      size: 36,
      weight: '800',
      color: low ? '#FFF0A8' : '#FFF8EC',
    });

    // 目标卡片
    const n = this.targets.length;
    const areaX = 40;
    const areaW = 290;
    const gap = n === 2 ? 8 : 7;
    const cw = (areaW - gap * (n - 1)) / n;
    const ch = 62;
    const cy = 112;
    for (let i = 0; i < n; i++) {
      const tg = this.targets[i];
      const T = TYPES[tg.type];
      const x = areaX + i * (cw + gap);
      const done = tg.got >= tg.need;
      const pulse = tg.pulse;
      ctx.save();
      ctx.translate(x + cw / 2, cy + ch / 2);
      ctx.scale(1 + pulse * 0.07, 1 + pulse * 0.07);
      ctx.translate(-cw / 2, -ch / 2);
      const narrow = n >= 3;
      fillRR(ctx, 0, 0, cw, ch, 16, done ? rgba(T.light, 0.9) : '#FFFDF8');
      strokeRR(ctx, 0.75, 0.75, cw - 1.5, ch - 1.5, 15.5, done ? rgba(T.color, 0.55) : rgba(T.color, 0.22), done ? 1.8 : 1.2);
      // 图标
      drawIcon(ctx, tg.type, narrow ? 19 : 23, ch / 2 - 1, narrow ? 0.68 : 0.8);
      // 计数
      const tx = narrow ? 35 : 42;
      const countY = narrow ? 25 : 23;
      text(ctx, `${Math.min(tg.got, tg.need)}/${tg.need}`, tx, countY, {
        size: narrow ? 15.5 : 17,
        weight: '800',
        color: done ? T.dark : C.ink,
        align: 'left',
      });
      // 进度条
      const bw = cw - tx - (narrow ? 8 : 12);
      const barY = narrow ? 43 : 40;
      fillRR(ctx, tx, barY, bw, 7, 3.5, rgba(T.color, 0.18));
      const frac = clamp(tg.got / tg.need, 0, 1);
      if (frac > 0) fillRR(ctx, tx, barY, Math.max(7, bw * frac), 7, 3.5, T.color);
      if (done) {
        // 完成小勾
        const ckx = narrow ? cw - 9 : cw - 11;
        const cky = narrow ? 9.5 : 11;
        const ckr = narrow ? 5.6 : 7;
        circle(ctx, ckx, cky, ckr, T.color);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = narrow ? 1.4 : 1.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const u = narrow ? 0.8 : 1;
        ctx.beginPath();
        ctx.moveTo(ckx - 3 * u, cky);
        ctx.lineTo(ckx - 1 * u, cky + 2.5 * u);
        ctx.lineTo(ckx + 3 * u, cky - 2.5 * u);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawBoard(ctx) {
    const bx = BOARD_X;
    const by = this.boardY;
    const t = this.time;

    // 棋盘底板
    ctx.save();
    ctx.shadowColor = 'rgba(150,90,50,.24)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    fillRR(ctx, bx, by, BOARD, BOARD, 26, '#F4D9B8');
    ctx.restore();
    const bg = ctx.createLinearGradient(0, by, 0, by + BOARD);
    bg.addColorStop(0, '#FFFAF0');
    bg.addColorStop(1, '#FFF1DE');
    fillRR(ctx, bx, by, BOARD, BOARD, 26, bg);
    strokeRR(ctx, bx + 1, by + 1, BOARD - 2, BOARD - 2, 25, 'rgba(232,196,158,.95)', 2);

    // 格子底纹
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const sx = bx + PAD + c * CELL + 3;
        const sy = by + PAD + r * CELL + 3;
        fillRR(
          ctx,
          sx,
          sy,
          CELL - 6,
          CELL - 6,
          13,
          (r + c) % 2 === 0 ? 'rgba(235,190,140,.20)' : 'rgba(235,190,140,.10)'
        );
      }
    }

    // 灵物
    ctx.save();
    rr(ctx, bx + 2, by + 2, BOARD - 4, BOARD - 4, 24);
    ctx.clip();
    let selectedDraw = null;
    for (let pass = 0; pass < 2; pass++) {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const tile = this.grid ? this.grid[r][c] : null;
          if (!tile || tile.alpha <= 0.01) continue;
          const isSelected = !!this.selected && this.selected.r === r && this.selected.c === c;
          if ((pass === 1) !== isSelected) continue;
          if (isSelected) {
            selectedDraw = { tile, r, c };
            continue;
          }
          this.drawBoardTile(ctx, tile, r, c);
        }
      }
      if (pass === 1 && selectedDraw) {
        this.drawBoardTile(ctx, selectedDraw.tile, selectedDraw.r, selectedDraw.c);
      }
    }
    ctx.restore();

    // 提示环（画在棋盘上层、不裁剪）
    if (this.hintMove && !this.busy && !this.selected && !this.overlay) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 5.5);
      for (const cell of [this.hintMove.a, this.hintMove.b]) {
        const p = this.cellCenter(cell[0], cell[1]);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = '#FFC53D';
        ctx.lineWidth = 3.2;
        ctx.shadowColor = 'rgba(255,197,61,.85)';
        ctx.shadowBlur = 12;
        rr(ctx, p.x - 27.5, p.y - 27.5, 55, 55, 17);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 武将技瞄准边框
    if (this.skillMode && !this.overlay) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 5);
      const gen = this.general;
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.35 * pulse;
      ctx.strokeStyle = gen.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = rgba(gen.color, 0.7);
      ctx.shadowBlur = 12;
      rr(ctx, bx - 3, by - 3, BOARD + 6, BOARD + 6, 29);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBoardTile(ctx, tile, r, c) {
    const cx = BOARD_X + PAD + (tile.ix + 0.5) * CELL;
    const cy = this.boardY + PAD + (tile.iy + 0.5) * CELL;
    const selected = !!this.selected && this.selected.r === r && this.selected.c === c;
    drawTile(ctx, tile, cx, cy, 50, { selected });
  }

  drawControls(ctx) {
    const y = this.controlsY;
    const can = this.canInteract();
    const gen = this.general;
    const noCharge = this.skillCharges <= 0;
    const label = noCharge ? `${gen.name}·已发动` : `${gen.name}·${gen.skill} ×${this.skillCharges}`;
    this.drawBtn({
      x: 20,
      y,
      w: 200,
      h: 48,
      label,
      style: this.skillMode ? 'primary' : noCharge ? 'ghost' : 'gold',
      size: 14,
      disabled: !can || noCharge,
      pressed: this.skillMode,
      action: () => this.useSkillButton(),
    });
    this.drawBtn({
      x: 230,
      y,
      w: 96,
      h: 48,
      label: '提示',
      style: 'secondary',
      size: 16,
      disabled: !can,
      action: () => this.useHint(),
    });
    this.drawBtn({
      x: 336,
      y,
      w: 124,
      h: 48,
      label: `重排 ×${this.shuffleCharges}`,
      style: 'secondary',
      size: 14,
      disabled: !can || this.shuffleCharges <= 0,
      action: () => this.useShuffle(),
    });
  }

  drawScore(ctx) {
    const cy = this.scoreY + 17;
    const lv = this.level;
    text(ctx, '得分', 24, cy, { size: 13, weight: '600', color: C.inkSoft, align: 'left' });
    text(ctx, String(this.score), 56, cy + 1, { size: 21, weight: '800', color: C.ink, align: 'left' });

    const x0 = 214;
    const x1 = 444;
    const len = x1 - x0;
    fillRR(ctx, x0, cy - 5, len, 10, 5, 'rgba(90,58,46,.14)');
    const frac = clamp(this.score / lv.s3, 0, 1);
    if (frac > 0.01) {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, '#FFD777');
      g.addColorStop(1, '#F0A92F');
      fillRR(ctx, x0, cy - 5, Math.max(10, len * frac), 10, 5, g);
    }
    const p2 = clamp(lv.s2 / lv.s3, 0.15, 0.9);
    const marks = [
      { p: 0.3, thr: lv.s3 * 0.3 },
      { p: p2, thr: lv.s2 },
      { p: 1, thr: lv.s3 },
    ];
    for (const m of marks) {
      const sx = x0 + len * m.p;
      const earned = this.score >= m.thr;
      circle(ctx, sx, cy, 13, '#FFF8EC');
      ctx.save();
      drawStar(ctx, sx, cy + 0.5, 11.5, 5.1);
      if (earned) {
        ctx.shadowColor = 'rgba(242,181,68,.75)';
        ctx.shadowBlur = 8;
        const g = ctx.createLinearGradient(0, cy - 11, 0, cy + 12);
        g.addColorStop(0, '#FFE08A');
        g.addColorStop(1, '#EFA526');
        ctx.fillStyle = g;
        ctx.fill();
      } else {
        ctx.fillStyle = '#E2D1BC';
        ctx.fill();
        ctx.strokeStyle = '#D2BEA5';
        ctx.lineWidth = 1.2;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ---------- 绘制：弹层 ----------
  drawBackdrop(ctx, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(52,24,18,${alpha})`;
    ctx.fillRect(0, 0, W, this.H);
    ctx.restore();
  }

  drawCard(ctx, x, y, w, h, r = 28) {
    ctx.save();
    ctx.shadowColor = 'rgba(40,18,8,.35)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    fillRR(ctx, x, y, w, h, r, '#FFF9EE');
    ctx.restore();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#FFFDF7');
    g.addColorStop(0.7, '#FFF8EC');
    g.addColorStop(1, '#FBEFDD');
    fillRR(ctx, x, y, w, h, r, g);
    strokeRR(ctx, x + 1, y + 1, w - 2, h - 2, r - 1, 'rgba(232,200,166,.9)', 2);
  }

  drawOverlay(ctx) {
    if (this.overlay === 'win') this.drawWin(ctx);
    else if (this.overlay === 'lose') this.drawLose(ctx);
    else if (this.overlay === 'levels') this.drawLevels(ctx);
    else if (this.overlay === 'generals') this.drawGenerals(ctx);
    else if (this.overlay === 'howto') this.drawHowto(ctx);
  }

  drawWin(ctx) {
    const H = this.H;
    const lv = this.level;
    const idx = this.levelIndex;
    const gen = lv.general;
    const final = idx === LEVELS.length - 1;
    this.drawBackdrop(ctx, 0.48);

    const w = 392;
    const h = 540;
    const x = (W - w) / 2;
    const y = Math.round((H - h) / 2);
    this.drawCard(ctx, x, y, w, h, 32);

    // 小飘带
    const pillText = final ? '十关功成 · 诸神归位' : `第 ${idx + 1} 关 · ${gen.name}同行`;
    setFont(ctx, 13, '700');
    const pw = ctx.measureText(pillText).width + 40;
    fillRR(ctx, W / 2 - pw / 2, y + 28, pw, 30, 15, 'rgba(233,166,43,.2)');
    strokeRR(ctx, W / 2 - pw / 2 + 0.5, y + 28.5, pw - 1, 29, 14.5, 'rgba(190,130,45,.5)', 1.2);
    text(ctx, pillText, W / 2, y + 44, { size: 13, weight: '700', color: '#A56A16' });

    // 标题 + 两侧小装饰
    text(ctx, final ? '封神功成' : lv.title, W / 2, y + 92, {
      size: 36,
      weight: '900',
      family: FONT_TITLE,
      color: C.ink,
    });
    drawAvatar(ctx, gen.id, x + 56, y + 90, 20);
    drawIcon(ctx, 1, x + w - 56, y + 92, 0.8);

    // 星星
    const starY = y + 152;
    for (let i = 0; i < 3; i++) {
      const sx = W / 2 + (i - 1) * 78;
      const earned = i < this.winStars;
      const appear = this.overlayTime - (0.3 + i * 0.24);
      let sc = 1;
      if (earned) sc = clamp(appear / 0.32, 0, 1);
      if (sc <= 0) continue;
      const scale = earned ? EASE.outBack(sc) : 1;
      const cy = starY + (i === 1 ? -7 : 0);
      ctx.save();
      ctx.translate(sx, cy);
      ctx.scale(scale, scale);
      drawStar(ctx, 0, 0, i === 1 ? 31 : 27, i === 1 ? 13.5 : 11.5);
      if (earned) {
        ctx.save();
        ctx.shadowColor = 'rgba(242,160,40,.65)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 3;
        const g = ctx.createLinearGradient(0, -28, 0, 28);
        g.addColorStop(0, '#FFE79B');
        g.addColorStop(0.55, '#FFC64F');
        g.addColorStop(1, '#EE9A22');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#D98A1C';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        drawSparkle(ctx, -9, -10, 5, 'rgba(255,255,255,.85)');
        if (sc >= 1) drawSparkle(ctx, 24, -22, 5, '#FFE08A', 0.9);
      } else {
        ctx.fillStyle = '#EDE1D0';
        ctx.fill();
        ctx.strokeStyle = '#DDCBB5';
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    // 台词
    wrapText(ctx, lv.story, W / 2, y + 204, 312, 23, {
      size: 14.5,
      weight: '500',
      color: C.inkSoft,
      align: 'center',
    });

    // 得分框
    const boxY = y + 246;
    fillRR(ctx, W / 2 - 130, boxY, 260, 80, 22, 'rgba(233,166,43,.16)');
    strokeRR(ctx, W / 2 - 130 + 0.75, boxY + 0.75, 260 - 1.5, 80 - 1.5, 21.5, 'rgba(190,130,45,.32)', 1.2);
    text(ctx, '本关得分', W / 2, boxY + 21, { size: 12, weight: '600', color: '#A56A16' });
    text(ctx, String(this.score), W / 2, boxY + 52, { size: 32, weight: '800', color: '#B46A18' });
    text(ctx, `最佳战绩 ${Math.max(this.progress.best[idx] || 0, this.score)} 分`, W / 2, y + 350, {
      size: 12.5,
      weight: '600',
      color: C.inkSoft,
    });

    // 主按钮
    this.drawBtn({
      x: 90,
      y: y + 376,
      w: 300,
      h: 58,
      label: final ? '凯旋回朝' : '继续前行',
      style: 'primary',
      size: 22,
      action: () => (final ? this.goHome() : this.nextLevel()),
    });

    // 次级按钮
    this.drawBtn({
      x: 90,
      y: y + 448,
      w: 144,
      h: 46,
      label: '再闯一次',
      style: 'ghost',
      size: 16,
      action: () => this.retryLevel(),
    });
    this.drawBtn({
      x: 246,
      y: y + 448,
      w: 144,
      h: 46,
      label: '关卡图',
      style: 'ghost',
      size: 16,
      action: () => this.openLevels(),
    });
  }

  drawLose(ctx) {
    const H = this.H;
    this.drawBackdrop(ctx, 0.48);
    const w = 380;
    const h = 430;
    const x = (W - w) / 2;
    const y = Math.round((H - h) / 2);
    this.drawCard(ctx, x, y, w, h, 32);

    const missing = this.targets.filter((t) => t.got < t.need);
    const gen = this.general;

    setFont(ctx, 13, '700');
    const pillText = '差一点点';
    const pw = ctx.measureText(pillText).width + 40;
    fillRR(ctx, W / 2 - pw / 2, y + 28, pw, 30, 15, 'rgba(47,143,123,.15)');
    strokeRR(ctx, W / 2 - pw / 2 + 0.5, y + 28.5, pw - 1, 29, 14.5, 'rgba(47,143,123,.42)', 1.2);
    text(ctx, pillText, W / 2, y + 44, { size: 13, weight: '700', color: C.jadeDeep });

    text(ctx, '阵未破', W / 2, y + 96, {
      size: 36,
      weight: '900',
      family: FONT_TITLE,
      color: C.ink,
    });
    text(ctx, '妖阵未破，重整旗鼓再来一次吧。', W / 2, y + 144, {
      size: 14.5,
      weight: '500',
      color: C.inkSoft,
    });

    if (missing.length) {
      const parts = missing.map((t) => `${TYPES[t.type].name} ×${t.need - t.got}`);
      wrapText(ctx, `还差：${parts.join('、')}`, W / 2, y + 182, 300, 22, {
        size: 14.5,
        weight: '700',
        color: '#B4623C',
        align: 'center',
      });
    }

    const tip = `小提示：别忘了发动${gen.name}的武将技「${gen.skill}」，关键时候能省下不少步数。`;
    wrapText(ctx, tip, W / 2, y + 238, 296, 21, {
      size: 12.5,
      weight: '500',
      color: 'rgba(74,42,32,.62)',
      align: 'center',
    });

    this.drawBtn({
      x: 100,
      y: y + 288,
      w: 280,
      h: 58,
      label: '再闯一次',
      style: 'primary',
      size: 22,
      action: () => this.retryLevel(),
    });
    this.drawBtn({
      x: 140,
      y: y + 358,
      w: 200,
      h: 42,
      label: '回到西岐',
      style: 'ghost',
      size: 16,
      action: () => this.goHome(),
    });
  }

  drawLevels(ctx) {
    const H = this.H;
    this.drawBackdrop(ctx, 0.52);
    this.buttons.push({ x: 0, y: 0, w: W, h: H, action: () => this.closeOverlay() });

    const cw = 432;
    const ch = 650;
    const cx = (W - cw) / 2;
    const cy = Math.round((H - ch) / 2);
    this.drawCard(ctx, cx, cy, cw, ch, 32);

    text(ctx, '封神之路', W / 2, cy + 48, {
      size: 28,
      weight: '900',
      family: FONT_TITLE,
      color: C.ink,
    });
    text(ctx, '护送武王 · 会师孟津 · 十关封神', W / 2, cy + 80, {
      size: 13,
      weight: '600',
      color: C.inkSoft,
    });

    const colW = 192;
    const gapX = 14;
    const left = cx + (cw - (colW * 2 + gapX)) / 2;
    const top = cy + 104;
    const rowH = 84;
    const gapY = 10;
    const curIdx = clamp(this.progress.unlocked, 1, LEVELS.length) - 1;

    for (let i = 0; i < LEVELS.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = left + col * (colW + gapX);
      const y = top + row * (rowH + gapY);
      const unlocked = i < this.progress.unlocked;
      const stars = this.progress.stars[i] || 0;
      const cur = unlocked && i === curIdx;
      const gen = LEVELS[i].general;

      ctx.save();
      if (cur) {
        ctx.shadowColor = 'rgba(224,82,58,.3)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 4;
      }
      fillRR(ctx, x, y, colW, rowH, 20, unlocked ? (cur ? '#FFFDF6' : '#FFFBF2') : '#F2E8DA');
      ctx.restore();
      strokeRR(
        ctx,
        x + 0.75,
        y + 0.75,
        colW - 1.5,
        rowH - 1.5,
        19.5,
        cur ? '#E9977E' : unlocked ? 'rgba(214,183,148,.55)' : 'rgba(205,180,152,.35)',
        cur ? 2 : 1.5
      );

      // 序号圆
      const bx = x + 33;
      const by2 = y + rowH / 2;
      if (unlocked) {
        const g = ctx.createLinearGradient(0, by2 - 19, 0, by2 + 19);
        g.addColorStop(0, '#F0785A');
        g.addColorStop(1, '#C9442E');
        circle(ctx, bx, by2, 19, g);
      } else {
        circle(ctx, bx, by2, 19, '#DFD1C1');
      }
      text(ctx, String(i + 1), bx, by2 + 1, {
        size: 17,
        weight: '800',
        color: unlocked ? '#FFF8EC' : '#A8957F',
      });

      text(ctx, `第 ${i + 1} 关 · ${gen.name}`, x + 62, y + 23, {
        size: 11,
        weight: '600',
        color: unlocked ? C.inkSoft : '#B5A493',
        align: 'left',
      });
      text(ctx, LEVELS[i].title, x + 62, y + 44, {
        size: 17,
        weight: '800',
        color: unlocked ? C.ink : '#B5A493',
        align: 'left',
      });
      for (let s = 0; s < 3; s++) {
        drawStar(ctx, x + 70 + s * 19, y + 64, 6.6, 2.9);
        ctx.fillStyle = s < stars ? '#E9A62B' : unlocked ? 'rgba(150,120,100,.2)' : 'rgba(150,120,100,.14)';
        ctx.fill();
      }

      if (!unlocked) {
        const lx = x + colW - 26;
        const ly = y + rowH / 2 + 1;
        ctx.save();
        ctx.strokeStyle = '#B7A491';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(lx, ly - 3, 5, Math.PI, 0);
        ctx.stroke();
        fillRR(ctx, lx - 7, ly - 3, 14, 11, 3, '#C7B5A2');
        ctx.restore();
      } else if (cur) {
        text(ctx, '同行中', x + colW - 14, y + rowH / 2, {
          size: 10,
          weight: '700',
          color: '#C2462F',
          align: 'right',
        });
      } else {
        const ax = x + colW - 20;
        const ay = y + rowH / 2;
        ctx.save();
        ctx.strokeStyle = 'rgba(138,106,92,.55)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(ax - 3, ay - 5);
        ctx.lineTo(ax + 2, ay);
        ctx.lineTo(ax - 3, ay + 5);
        ctx.stroke();
        ctx.restore();
      }

      if (unlocked) {
        this.buttons.push({ x, y, w: colW, h: rowH, action: () => this.startLevel(i) });
      }
    }

    this.drawBtn({
      x: W / 2 - 100,
      y: cy + ch - 68,
      w: 200,
      h: 46,
      label: '关闭',
      style: 'secondary',
      size: 16,
      action: () => this.closeOverlay(),
    });
  }

  drawGenerals(ctx) {
    const H = this.H;
    this.drawBackdrop(ctx, 0.54);
    this.buttons.push({ x: 0, y: 0, w: W, h: H, action: () => this.closeOverlay() });

    const cw = 432;
    const ch = 650;
    const cx = (W - cw) / 2;
    const cy = Math.round((H - ch) / 2);
    this.drawCard(ctx, cx, cy, cw, ch, 32);

    const bound = clamp(this.progress.unlocked, 1, LEVELS.length);
    const darkMap = {
      nezha: '#B93A27',
      yangjian: '#226B78',
      leizhenzi: '#2F5FB8',
      tuxingsun: '#8A5A26',
      huangtianhua: '#A86710',
      dengchanyu: '#A33D70',
      longji: '#2B7AA3',
      jinzha: '#9A6E14',
      muzha: '#2F7A4E',
      jiangziya: '#4E47A0',
    };

    text(ctx, '封神小将录', W / 2, cy + 46, {
      size: 28,
      weight: '900',
      family: FONT_TITLE,
      color: C.ink,
    });
    text(ctx, `已结缘 ${bound} / ${LEVELS.length} 位小将 · 每位小将守护一关`, W / 2, cy + 78, {
      size: 12.5,
      weight: '600',
      color: C.inkSoft,
    });

    const colW = 192;
    const gapX = 10;
    const left = cx + (cw - (colW * 2 + gapX)) / 2;
    const top = cy + 102;
    const rowH = 84;
    const gapY = 10;
    const curIdx = bound - 1;

    for (let i = 0; i < LEVELS.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = left + col * (colW + gapX);
      const y = top + row * (rowH + gapY);
      const gen = LEVELS[i].general;
      const unlocked = i < bound;
      const cur = i === curIdx;
      const dk = darkMap[gen.id] || C.inkSoft;

      fillRR(ctx, x, y, colW, rowH, 20, unlocked ? (cur ? '#FFFDF6' : '#FFFBF2') : '#F2E8DA');
      strokeRR(
        ctx,
        x + 0.75,
        y + 0.75,
        colW - 1.5,
        rowH - 1.5,
        19.5,
        cur ? rgba(gen.color, 0.85) : unlocked ? 'rgba(214,183,148,.55)' : 'rgba(205,180,152,.35)',
        cur ? 2 : 1.5
      );

      drawAvatar(ctx, gen.id, x + 34, y + 42, 25, { locked: !unlocked });

      if (unlocked) {
        text(ctx, gen.name, x + 67, y + 24, {
          size: 16.5,
          weight: '800',
          color: C.ink,
          align: 'left',
        });
        text(ctx, gen.skill, x + 67, y + 46, {
          size: 11.5,
          weight: '800',
          color: dk,
          align: 'left',
        });
        text(ctx, gen.short, x + 67, y + 64, {
          size: 10.5,
          weight: '500',
          color: C.inkSoft,
          align: 'left',
        });
        if (cur) {
          text(ctx, '同行中', x + colW - 11, y + 18, {
            size: 10,
            weight: '700',
            color: '#C2462F',
            align: 'right',
          });
        }
      } else {
        text(ctx, gen.name, x + 67, y + 28, {
          size: 16.5,
          weight: '800',
          color: '#B5A493',
          align: 'left',
        });
        text(ctx, '尚未结缘', x + 67, y + 50, {
          size: 11,
          weight: '600',
          color: '#B5A493',
          align: 'left',
        });
        const lx = x + colW - 20;
        const ly = y + 20;
        ctx.save();
        ctx.strokeStyle = '#BCAA96';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(lx, ly - 2.5, 4.2, Math.PI, 0);
        ctx.stroke();
        fillRR(ctx, lx - 6, ly - 2.5, 12, 9.5, 2.5, '#CDBBA8');
        ctx.restore();
      }
    }

    this.drawBtn({
      x: W / 2 - 100,
      y: cy + ch - 68,
      w: 200,
      h: 46,
      label: '关闭',
      style: 'secondary',
      size: 16,
      action: () => this.closeOverlay(),
    });
  }

  drawHowto(ctx) {
    const H = this.H;
    this.drawBackdrop(ctx, 0.52);
    this.buttons.push({ x: 0, y: 0, w: W, h: H, action: () => this.closeOverlay() });

    const cw = 424;
    const ch = 690;
    const cx = (W - cw) / 2;
    const cy = Math.round((H - ch) / 2);
    this.drawCard(ctx, cx, cy, cw, ch, 32);

    text(ctx, '怎么破阵', W / 2, cy + 46, {
      size: 28,
      weight: '900',
      family: FONT_TITLE,
      color: C.ink,
    });
    text(ctx, '三消玩法 + 封神武将技，一看就会', W / 2, cy + 78, {
      size: 13,
      weight: '600',
      color: C.inkSoft,
    });

    const demoTile = (type, special, x, y, size = 36) =>
      drawTile(ctx, { type, special, ix: 0, iy: 0, scale: 1, alpha: 1, rot: 0, glow: 0 }, x, y, size);

    const startX = cx + 26;

    // 第一行：三连
    let rowY = cy + 118;
    demoTile(1, null, startX + 22, rowY, 34);
    demoTile(1, null, startX + 54, rowY, 34);
    demoTile(1, null, startX + 86, rowY, 34);
    wrapText(ctx, '交换相邻灵物，三枚同色连线即可消除。', startX + 114, rowY - 10, 258, 21, {
      size: 14,
      weight: '600',
      color: C.ink,
      align: 'left',
    });

    // 第二行：四连
    rowY = cy + 188;
    for (let i = 0; i < 4; i++) demoTile(3, null, startX + 18 + i * 29, rowY, 30);
    wrapText(ctx, '四连生成灵符：横排灵符消整行，竖排灵符消整列。', startX + 132, rowY - 10, 240, 21, {
      size: 14,
      weight: '600',
      color: C.ink,
      align: 'left',
    });

    // 第三行：五连
    rowY = cy + 258;
    demoTile(-1, 'rainbow', startX + 24, rowY, 38);
    demoTile(0, null, startX + 62, rowY, 28);
    demoTile(2, null, startX + 90, rowY, 28);
    wrapText(ctx, '五连生成七彩莲：与任意灵物交换，清除场上全部同色灵物。', startX + 116, rowY - 10, 256, 21, {
      size: 14,
      weight: '600',
      color: C.ink,
      align: 'left',
    });

    // 第四行：L/T
    rowY = cy + 328;
    demoTile(0, 'bomb', startX + 56, rowY, 38);
    wrapText(ctx, 'L / T 形消除生成番天印：炸掉周围 3×3 范围内的灵物。', startX + 92, rowY - 10, 280, 21, {
      size: 14,
      weight: '600',
      color: C.ink,
      align: 'left',
    });

    // 分割线
    ctx.save();
    ctx.strokeStyle = 'rgba(74,42,32,.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 28, cy + 378);
    ctx.lineTo(cx + cw - 28, cy + 378);
    ctx.stroke();
    ctx.restore();

    // 规则说明
    const bullets = [
      '每关都有目标和步数限制，步数用完前集齐目标即可破阵。',
      '每关有一位封神小将同行，「武将技」每关可发动 1 次且不耗步数：有的需要点选一枚灵物，有的立即生效。',
      '灵符与番天印可以点击直接发动（消耗 1 步）；七彩莲需与相邻灵物交换发动。',
      '「重排」每关 1 次；无步可走时，阵中灵物会自动重排。',
    ];
    let by = cy + 400;
    for (const line of bullets) {
      circle(ctx, cx + 28, by - 5, 3, '#E9A62B');
      by = wrapText(ctx, line, cx + 40, by, cw - 40 - 28, 21, {
        size: 13.5,
        weight: '500',
        color: C.inkSoft,
        align: 'left',
      });
      by += 5;
    }

    this.drawBtn({
      x: W / 2 - 100,
      y: cy + ch - 66,
      w: 200,
      h: 46,
      label: '知道了',
      style: 'primary',
      size: 17,
      action: () => this.closeOverlay(),
    });
  }
}
