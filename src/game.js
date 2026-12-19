// 《理想之城 · POCKET MAYOR》主游戏控制器（RAF 循环、触控/鼠标拖拽平移与道路连铺、缩放、自动存档与音效）
import { LOGICAL_W, TOP_HUD_H, DOCK_H, OVERLAY_MODES, FACILITIES, FACILITY_MAP } from './config.js';
import { CityEngine, createDefaultSave, normalizeSave } from './engine.js';
import { VFXSystem } from './vfx.js';
import { SoundEngine } from './audio.js';
import { Renderer } from './renderer.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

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
    this.overlay = null;  // null | policy | quests | event | menu

    this.engine = null;
    this.vfx = new VFXSystem();
    this.renderer = new Renderer();

    // 建造与交互状态
    this.tool = 'build'; // build | inspect | bulldoze
    this.activeCategory = 'roads';
    this.selectedFacility = 'road';
    this.overlayMode = 'normal'; // normal | power | water | services | happiness
    this.selectedTile = null;    // { x, y }
    this.hoverTile = null;       // { x, y }

    // 相机平移与缩放
    this.camera = { panX: 0, panY: 10, zoom: 0.72 };

    // 指针状态
    this._ptr = {
      down: false,
      onButton: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      panning: false,
      painting: false,
      lastPaintedKey: '',
    };

    this.lastTime = 0;
    this.running = false;
    this._saveTimer = 0;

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
    if (this.engine) {
      this.save.activeCity = this.engine.exportState();
      this.save.bestPop = Math.max(this.save.bestPop || 0, this.engine.stats.population);
      this.save.bestTier = Math.max(this.save.bestTier || 1, this.engine.mayorTier);
      this.save.bestCash = Math.max(this.save.bestCash || 0, Math.round(this.engine.cash));
      this.save.totalBuilt = Math.max(this.save.totalBuilt || 0, this.engine.totalBuilt);
    }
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
  }

  // ============ 首页与场景切换 ============

  selectMap(mapId) {
    this.sound.playClick();
    this.save.selectedMap = mapId;
    this.persistSave();
  }

  toggleSound() {
    this.save.soundOn = !this.save.soundOn;
    this.sound.setEnabled(this.save.soundOn);
    if (this.save.soundOn) this.sound.playClick();
    this.persistSave();
  }

  startNewCity(mapId) {
    this.sound.unlock();
    this.sound.playFanfare();
    this.overlay = null;
    this.screen = 'playing';
    this.engine = new CityEngine({ mapId: mapId || this.save.selectedMap });
    this.vfx.reset();
    this.tool = 'build';
    this.activeCategory = 'zones';
    this.selectedFacility = 'residential';
    this.overlayMode = 'normal';
    this.selectedTile = null;
    this.hoverTile = null;
    this.resetCamera();
    this.vfx.addBanner(`欢迎就任 ${this.engine.cityName} 市长！`, '#38BDF8', '点击地块建造住宅、水电与服务设施');
    this.persistSave();
  }

  continueSavedCity() {
    if (!this.save.activeCity) {
      this.startNewCity(this.save.selectedMap);
      return;
    }
    this.sound.unlock();
    this.sound.playClick();
    this.overlay = null;
    this.screen = 'playing';
    this.engine = new CityEngine({ savedCity: this.save.activeCity });
    this.vfx.reset();
    this.tool = 'inspect';
    this.overlayMode = 'normal';
    this.selectedTile = null;
    this.hoverTile = null;
    this.resetCamera();
  }

  goHome() {
    this.sound.playClick();
    this.persistSave();
    this.overlay = null;
    this.screen = 'home';
  }

  // ============ 市长工具与操作 ============

  openOverlay(name) {
    this.sound.playClick();
    this.overlay = name;
  }

  closeOverlay() {
    this.sound.playClick();
    this.overlay = null;
  }

  selectCategory(catId) {
    this.sound.playClick();
    this.tool = 'build';
    this.activeCategory = catId;
    const first = FACILITIES.find((f) => f.cat === catId);
    if (first) this.selectedFacility = first.id;
    this.selectedTile = null;
  }

  selectFacility(facId) {
    const def = FACILITY_MAP[facId];
    if (!def) return;
    if (this.engine && def.tier > this.engine.mayorTier) {
      this.sound.playError();
      this.vfx.addBanner(`需晋升至 Lv.${def.tier} 市长解锁 ${def.name}`, '#F59E0B', '点击右侧「目标」查看晋升条件');
      return;
    }
    this.sound.playClick();
    this.tool = 'build';
    this.activeCategory = def.cat;
    this.selectedFacility = facId;
    this.selectedTile = null;
  }

  selectTool(toolId) {
    this.sound.playClick();
    this.tool = toolId;
    if (toolId !== 'inspect') this.selectedTile = null;
  }

  cycleOverlay() {
    this.sound.playClick();
    const idx = OVERLAY_MODES.findIndex((m) => m.id === this.overlayMode);
    this.overlayMode = OVERLAY_MODES[(idx + 1) % OVERLAY_MODES.length].id;
  }

  cycleSpeed() {
    if (!this.engine) return;
    this.sound.playClick();
    const order = [1, 2, 3, 0];
    const idx = order.indexOf(this.engine.speed);
    this.engine.setSpeed(order[(idx + 1) % order.length]);
  }

  cycleLighting() {
    if (!this.engine) return;
    this.sound.playClick();
    this.engine.cycleLighting();
    this.persistSave();
  }

  zoomBy(delta) {
    this.camera.zoom = clamp(this.camera.zoom + delta, 0.54, 1.42);
  }

  resetCamera() {
    this.camera.panX = 0;
    this.camera.panY = 8;
    this.camera.zoom = 0.72;
  }

  setTaxRate(rate) {
    if (!this.engine) return;
    this.sound.playClick();
    this.engine.setTaxRate(rate);
    this.persistSave();
  }

  togglePolicy(policyId) {
    if (!this.engine) return;
    const res = this.engine.togglePolicy(policyId);
    if (res.ok) {
      this.sound.playClick();
      this.persistSave();
    } else {
      this.sound.playError();
    }
  }

  issueBond() {
    if (!this.engine) return;
    const res = this.engine.issueBond();
    if (res.ok) {
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
    }
  }

  claimQuest(questId) {
    if (!this.engine) return;
    const res = this.engine.claimQuest(questId);
    if (res.ok) {
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
    }
  }

  resolveEvent(choiceKey) {
    if (!this.engine) return;
    const res = this.engine.resolveEvent(choiceKey);
    if (res.ok) {
      this.overlay = null;
      this._flushEngineEvents();
      this.persistSave();
    }
  }

  upgradeSelected() {
    if (!this.engine || !this.selectedTile) return;
    const res = this.engine.upgradeBuilding(this.selectedTile.x, this.selectedTile.y);
    if (res.ok) {
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
      if (res.reason) this.vfx.addBanner(res.reason, '#F87171');
    }
  }

  bulldozeSelected() {
    if (!this.engine || !this.selectedTile) return;
    const res = this.engine.bulldoze(this.selectedTile.x, this.selectedTile.y);
    if (res.ok) {
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
    }
  }

  _flushEngineEvents() {
    if (!this.engine) return;
    const evs = this.engine.drainEvents();
    if (evs.length) {
      this.vfx.handleEvents(evs);
      this.sound.handleEvents(evs);
    }
  }

  // ============ 指针、滚轮与键盘交互 ============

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

  _inMapViewport(y) {
    return y >= TOP_HUD_H && y <= this.H - DOCK_H;
  }

  _applyMapTap(gx, gy) {
    if (!this.engine) return;
    if (this.tool === 'inspect') {
      this.selectedTile = { x: gx, y: gy };
      this.sound.playClick();
      return;
    }
    if (this.tool === 'bulldoze') {
      const res = this.engine.bulldoze(gx, gy);
      if (res.ok) {
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
      }
      return;
    }
    if (this.tool === 'build') {
      const res = this.engine.build(gx, gy, this.selectedFacility);
      if (res.ok) {
        this._flushEngineEvents();
        this.persistSave();
      } else {
        // 如果点击到了已建建筑且非同设施，自动切入检视方便查看，否则轻提示原因
        const existing = this.engine.tileAt(gx, gy);
        if (existing && existing.building && res.reason === '地块已有建筑，请先拆除') {
          this.tool = 'inspect';
          this.selectedTile = { x: gx, y: gy };
          this.sound.playClick();
        } else {
          this.sound.playError();
          this.vfx.addBanner(res.reason || '无法在此建造', '#F87171');
        }
      }
    }
  }

  onPointer(type, x, y) {
    if (type === 'hover') {
      if (this.screen === 'playing' && !this.overlay && this._inMapViewport(y)) {
        this.hoverTile = this.renderer.screenToGrid(x, y, this.camera, this.H);
      } else {
        this.hoverTile = null;
      }
      return;
    }

    if (type === 'down') {
      this.sound.unlock();
      const btn = this._findButton(x, y);
      if (btn) {
        this._ptr.down = true;
        this._ptr.onButton = true;
        btn.onClick();
        return;
      }

      // 弹窗外部点击关闭
      if (this.overlay) {
        this._ptr.down = true;
        this._ptr.onButton = true;
        return;
      }

      this._ptr.down = true;
      this._ptr.onButton = false;
      this._ptr.startX = x;
      this._ptr.startY = y;
      this._ptr.lastX = x;
      this._ptr.lastY = y;
      this._ptr.panning = false;
      this._ptr.painting = false;
      this._ptr.lastPaintedKey = '';

      if (this.screen === 'playing' && this._inMapViewport(y)) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
        this.hoverTile = cell;
        const def = FACILITY_MAP[this.selectedFacility];
        if (this.tool === 'build' && def && def.paintable && cell) {
          this._ptr.painting = true;
          this._paintRoadAt(cell.x, cell.y);
        }
      }
      return;
    }

    if (type === 'move') {
      if (!this._ptr.down || this._ptr.onButton || this.screen !== 'playing' || this.overlay) return;

      if (this._ptr.painting) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
        this.hoverTile = cell;
        if (cell) this._paintRoadAt(cell.x, cell.y);
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        return;
      }

      const dist = Math.hypot(x - this._ptr.startX, y - this._ptr.startY);
      if (dist > 10) this._ptr.panning = true;
      if (this._ptr.panning) {
        this.camera.panX = clamp(this.camera.panX + (x - this._ptr.lastX), -220, 220);
        this.camera.panY = clamp(this.camera.panY + (y - this._ptr.lastY), -180, 180);
      }
      this._ptr.lastX = x;
      this._ptr.lastY = y;
      return;
    }

    if (type === 'up') {
      const wasDown = this._ptr.down;
      const onBtn = this._ptr.onButton;
      const wasPan = this._ptr.panning;
      const wasPaint = this._ptr.painting;
      this._ptr.down = false;
      this._ptr.onButton = false;
      this._ptr.panning = false;
      this._ptr.painting = false;

      if (!wasDown || onBtn || wasPan || wasPaint) return;
      if (this.screen === 'playing' && !this.overlay && this._inMapViewport(y)) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
        if (cell) this._applyMapTap(cell.x, cell.y);
      }
    }
  }

  _paintRoadAt(gx, gy) {
    const key = `${gx},${gy}`;
    if (this._ptr.lastPaintedKey === key) return;
    this._ptr.lastPaintedKey = key;
    const res = this.engine.build(gx, gy, this.selectedFacility);
    if (res.ok) {
      this._flushEngineEvents();
      this.persistSave();
    }
  }

  onWheel(deltaY) {
    if (this.screen !== 'playing' || this.overlay) return;
    this.zoomBy(deltaY < 0 ? 0.08 : -0.08);
  }

  onKey(code, isDown) {
    if (!isDown || this.screen !== 'playing') return;
    if (code === 'Escape') {
      if (this.overlay) this.closeOverlay();
      else this.openOverlay('menu');
      return;
    }
    if (this.overlay) return;
    const panStep = 28;
    if (code === 'ArrowUp' || code === 'KeyW') this.camera.panY = clamp(this.camera.panY + panStep, -180, 180);
    if (code === 'ArrowDown' || code === 'KeyS') this.camera.panY = clamp(this.camera.panY - panStep, -180, 180);
    if (code === 'ArrowLeft' || code === 'KeyA') this.camera.panX = clamp(this.camera.panX + panStep, -220, 220);
    if (code === 'ArrowRight' || code === 'KeyD') this.camera.panX = clamp(this.camera.panX - panStep, -220, 220);
    if (code === 'Equal' || code === 'NumpadAdd') this.zoomBy(0.12);
    if (code === 'Minus' || code === 'NumpadSubtract') this.zoomBy(-0.12);
    if (code === 'Space') this.cycleSpeed();
    if (code === 'KeyB') this.selectTool('bulldoze');
    if (code === 'KeyI') this.selectTool('inspect');
    if (code === 'Digit1') this.selectCategory('roads');
    if (code === 'Digit2') this.selectCategory('zones');
    if (code === 'Digit3') this.selectCategory('utilities');
    if (code === 'Digit4') this.selectCategory('services');
    if (code === 'Digit5') this.selectCategory('leisure');
    if (code === 'Digit6') this.selectCategory('landmarks');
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
    this.vfx.step(dt);
    if (this.screen !== 'playing' || !this.engine) return;

    if (!this.overlay) {
      this.engine.step(dt);
      const evs = this.engine.drainEvents();
      if (evs.length) {
        this.vfx.handleEvents(evs);
        this.sound.handleEvents(evs);
        if (evs.some((e) => e.type === 'dayTick' || e.type === 'tierUp' || e.type === 'upgrade')) {
          this.persistSave();
        }
      }
      this._saveTimer += dt;
      if (this._saveTimer >= 10) {
        this._saveTimer = 0;
        this.persistSave();
      }
    }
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
