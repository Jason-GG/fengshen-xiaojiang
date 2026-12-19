// 《斩光 · SLASH DRIFT》主游戏控制器（RAF 循环、触控/鼠标/键盘输入、场景切换与本地存档）
import { LOGICAL_W, TOP_HUD_H } from './config.js';
import { SlashEngine, createDefaultSave, normalizeSave } from './engine.js';
import { VFXSystem } from './vfx.js';
import { SoundEngine } from './audio.js';
import { Renderer } from './renderer.js';

export class Game {
  constructor(platform) {
    this.platform = platform;
    this.H = 844;
    this.ctx = null;
    this.bw = 480;
    this.bh = 844;

    this.save = this._loadSave();
    this.sound = new SoundEngine(platform);
    this.sound.setEnabled(this.save.soundOn);

    this.screen = 'home'; // home | playing
    this.overlay = null; // null | pause | codex
    this.codexTab = 'relics';
    this.codexPage = 0;

    this.engine = null;
    this.vfx = new VFXSystem({ x: 18, y: TOP_HUD_H + 8, w: LOGICAL_W - 36, h: this.H - TOP_HUD_H - 28 });
    this.renderer = new Renderer();

    this.lastTime = 0;
    this.running = false;
    this.homePulseTimer = 1.2;
    this._pointerDownOnButton = false;
    this._lastEngineState = null;

    this.resize();
  }

  get buttons() {
    return this.renderer.buttons;
  }

  _loadSave() {
    try {
      const raw = this.platform.loadSave();
      if (raw) return normalizeSave(JSON.parse(raw));
    } catch (e) {
      /* ignore */
    }
    return createDefaultSave();
  }

  persistSave() {
    try {
      this.platform.saveSave(this.save);
    } catch (e) {
      /* ignore */
    }
  }

  resize() {
    const info = this.platform.prepare();
    this.ctx = info.ctx;
    this.H = Math.max(640, info.H || 844);
    this.bw = info.bw || 480;
    this.bh = info.bh || Math.round(this.H);
    const arena = { x: 18, y: TOP_HUD_H + 8, w: LOGICAL_W - 36, h: Math.max(460, this.H - TOP_HUD_H - 28) };
    if (this.engine) {
      this.engine.resize(this.H);
      this.vfx.resize(this.engine.arena);
    } else {
      this.vfx.resize(arena);
    }
  }

  selectBlade(bladeId) {
    this.sound.playClick();
    this.save.selectedBlade = bladeId;
    this.persistSave();
  }

  toggleSound() {
    this.save.soundOn = !this.save.soundOn;
    this.sound.setEnabled(this.save.soundOn);
    if (this.save.soundOn) this.sound.playClick();
    this.persistSave();
  }

  openCodex() {
    this.sound.playClick();
    this.overlay = 'codex';
    this.codexTab = 'relics';
    this.codexPage = 0;
  }

  closeCodex() {
    this.sound.playClick();
    this.overlay = null;
  }

  startRun() {
    this.sound.unlock();
    this.sound.playClick();
    this.overlay = null;
    this.screen = 'playing';
    this.engine = new SlashEngine({
      height: this.H,
      bladeId: this.save.selectedBlade,
      save: this.save,
    });
    this._lastEngineState = this.engine.state;
    this.vfx.reset(this.engine.arena);
    this.renderer.bossDisplayHp = 1;
  }

  goHome() {
    this.sound.playClick();
    this.overlay = null;
    this.screen = 'home';
    this.engine = null;
    const arena = { x: 18, y: TOP_HUD_H + 8, w: LOGICAL_W - 36, h: Math.max(460, this.H - TOP_HUD_H - 28) };
    this.vfx.reset(arena);
    this.persistSave();
  }

  togglePause() {
    if (this.screen !== 'playing' || !this.engine || this.engine.state !== 'playing') return;
    this.sound.playClick();
    if (this.overlay === 'pause') {
      this.overlay = null;
    } else {
      this.engine.cancelAim();
      this.overlay = 'pause';
    }
  }

  pickRelic(relicId) {
    if (!this.engine || this.engine.state !== 'drafting') return;
    const res = this.engine.chooseRelic(relicId);
    if (res.ok) {
      const evs = this.engine.drainEvents();
      this.vfx.handleEvents(evs);
      this.sound.handleEvents(evs);
      this.persistSave();
    }
  }

  continueEndless() {
    if (!this.engine || this.engine.state !== 'victory') return;
    this.sound.playClick();
    this.engine.continueEndless();
  }

  // ============ 指针与键盘交互 ============

  _findButton(x, y) {
    const list = this.renderer.buttons;
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  onPointer(type, x, y) {
    if (type === 'down') {
      this.sound.unlock();
      const btn = this._findButton(x, y);
      if (btn) {
        this._pointerDownOnButton = true;
        btn.onClick();
        return;
      }
      this._pointerDownOnButton = false;

      if (this.screen === 'playing' && !this.overlay && this.engine && this.engine.state === 'playing') {
        this.engine.beginAim(x, y);
      }
    } else if (type === 'move') {
      if (this._pointerDownOnButton) return;
      if (this.screen === 'playing' && !this.overlay && this.engine && this.engine.state === 'playing') {
        this.engine.updateAim(x, y);
      }
    } else if (type === 'up') {
      if (this._pointerDownOnButton) {
        this._pointerDownOnButton = false;
        return;
      }
      if (this.screen === 'playing' && !this.overlay && this.engine && this.engine.state === 'playing') {
        this.engine.releaseAim();
      }
    }
  }

  onKey(code, isDown) {
    if (!this.engine) return;
    if (code === 'Escape' && isDown) {
      this.togglePause();
      return;
    }
    if (code === 'KeyW' || code === 'ArrowUp') this.engine.keys.up = isDown;
    if (code === 'KeyS' || code === 'ArrowDown') this.engine.keys.down = isDown;
    if (code === 'KeyA' || code === 'ArrowLeft') this.engine.keys.left = isDown;
    if (code === 'KeyD' || code === 'ArrowRight') this.engine.keys.right = isDown;
    if (code === 'Space' && isDown && this.engine.aim.active) {
      this.engine.cancelAim();
    }
  }

  // ============ 主循环 ============

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = 0;
    const loop = (ts) => {
      if (!this.running) return;
      const now = typeof ts === 'number' ? ts : Date.now();
      const dt = this.lastTime ? Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000)) : 1 / 60;
      this.lastTime = now;
      this.tick(dt);
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  tick(dt) {
    if (this.screen === 'home') {
      this.homePulseTimer -= dt;
      if (this.homePulseTimer <= 0) {
        this.homePulseTimer = 2.4;
        const a = this.vfx.grid.arena;
        this.vfx.grid.impulse(a.x + a.w * (0.25 + Math.random() * 0.5), a.y + a.h * 0.25, 110, 140, 0.55);
      }
      this.vfx.step(dt, this.H);
      return;
    }

    if (this.engine && !this.overlay) {
      this.engine.step(dt);
      const evs = this.engine.drainEvents();
      if (evs.length) {
        this.vfx.handleEvents(evs);
        this.sound.handleEvents(evs);
      }
      const stateChanged = this._lastEngineState !== this.engine.state;
      this._lastEngineState = this.engine.state;
      const shouldSave =
        stateChanged ||
        evs.some((ev) => ev.type === 'gameover' || ev.type === 'victory' || ev.type === 'draftOpen' || ev.type === 'waveStart');
      if (shouldSave) {
        this.persistSave();
      }
    }

    this.vfx.step(dt, this.H);
  }

  draw() {
    const info = this.platform.prepare();
    this.ctx = info.ctx;
    this.H = Math.max(640, info.H || this.H);
    this.bw = info.bw || this.bw;
    this.bh = info.bh || this.bh;

    const ctx = this.ctx;
    if (!ctx) return;

    const scale = this.bw / LOGICAL_W;
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.renderer.render(ctx, this, this.H);
    ctx.restore();
  }
}
