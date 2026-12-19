// 《理想之城 · POCKET MAYOR》主游戏控制器（交互式新手引导、蓝图建造、拖卡确认、示范大都市观摩、惯性平移与双指缩放）
import {
  LOGICAL_W,
  TOP_HUD_H,
  DOCK_H,
  DEFAULT_ZOOM,
  OVERLAY_MODES,
  FACILITIES,
  FACILITY_MAP,
} from './config.js';
import { CityEngine, createDefaultSave, normalizeSave } from './engine.js';
import { GuidelineController, createShowcaseCity } from './tutorial.js';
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
    this.showcaseEngine = null;
    this.visitingShowcase = false;
    this.guideline = new GuidelineController();
    this.vfx = new VFXSystem();
    this.renderer = new Renderer();

    // 建造与交互状态
    this.tool = 'build'; // build | inspect | bulldoze
    this.activeCategory = 'roads';
    this.selectedFacility = 'road';
    this.overlayMode = 'normal'; // normal | power | water | services | happiness
    this.selectedTile = null;    // { x, y }
    this.hoverTile = null;       // { x, y }

    // 拖卡待确认放置预览（支持拖放微调 + 浮动 ✓/✕ 确认）
    this.pendingPlacement = null; // { facilityId, x, y, dragging }
    // 道路拖拽起止旗帜预览
    this.roadDrag = null; // { start: {x,y}, end: {x,y}, count }

    // 顶部 HUD 数字滚动缓动显示
    this.displayCash = 0;
    this.displayPop = 0;

    // 相机平移、惯性与缩放
    this.camera = { panX: 0, panY: 8, zoom: DEFAULT_ZOOM };
    this._camVel = { x: 0, y: 0 };

    // 指针状态
    this._ptr = {
      down: false,
      onButton: false,
      cardDragFac: null,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      panning: false,
      painting: false,
      repositioningPending: false,
      lastPaintedKey: '',
    };

    this.lastTime = 0;
    this.running = false;
    this._saveTimer = 0;

    this.resize();
  }

  get activeEngine() {
    return this.visitingShowcase && this.showcaseEngine ? this.showcaseEngine : this.engine;
  }

  get buttons() {
    return this.renderer.buttons;
  }

  // 自动情境蓝图视图：仅在水电设施建造时自动切换对应管网蓝图（市政厅等地标不误触发），其余遵循玩家手动视图
  getActiveBlueprintMode() {
    if (this.visitingShowcase) return 'normal';
    if (this.overlayMode !== 'normal') return this.overlayMode;
    if (this.tool === 'build') {
      const facId = this.pendingPlacement ? this.pendingPlacement.facilityId : this.selectedFacility;
      const def = FACILITY_MAP[facId];
      if (def) {
        if (def.cat === 'utilities' && def.powerGen) return 'power';
        if (def.cat === 'utilities' && def.waterGen) return 'water';
        if (this.pendingPlacement && def.zone) return 'zone';
      }
    }
    return 'normal';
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
      this.save.tutorialDone = !!this.engine.tutorialDone;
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

  // ============ 首页、场景与示范大都会观摩切换 ============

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
    this.visitingShowcase = false;
    this.showcaseEngine = null;
    this.screen = 'playing';
    this.engine = new CityEngine({ mapId: mapId || this.save.selectedMap });
    this.vfx.reset();
    this.tool = 'build';
    this.activeCategory = 'roads';
    this.selectedFacility = 'road';
    this.overlayMode = 'normal';
    this.selectedTile = null;
    this.hoverTile = null;
    this.pendingPlacement = null;
    this.roadDrag = null;
    this.displayCash = this.engine.cash;
    this.displayPop = this.engine.stats.population;
    this.resetCamera();
    this.guideline.start(this.engine, { skipIntro: false });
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
    this.visitingShowcase = false;
    this.showcaseEngine = null;
    this.screen = 'playing';
    this.engine = new CityEngine({ savedCity: this.save.activeCity });
    this.vfx.reset();
    this.tool = 'inspect';
    this.overlayMode = 'normal';
    this.selectedTile = null;
    this.hoverTile = null;
    this.pendingPlacement = null;
    this.roadDrag = null;
    this.displayCash = this.engine.cash;
    this.displayPop = this.engine.stats.population;
    this.resetCamera();
    if (this.engine.tutorialDone || this.engine.totalBuilt >= 6) {
      this.guideline.stop(this.engine, true);
    } else {
      this.guideline.start(this.engine, { skipIntro: true });
    }
  }

  goHome() {
    this.sound.playClick();
    this.visitingShowcase = false;
    this.showcaseEngine = null;
    this.pendingPlacement = null;
    this.persistSave();
    this.overlay = null;
    this.screen = 'home';
  }

  enterShowcase(instant = false) {
    this.sound.playPortal();
    this.overlay = null;
    this.pendingPlacement = null;
    this.selectedTile = null;
    this.guideline.visitedShowcase = true;
    const apply = () => {
      const mapId = this.engine ? this.engine.mapId : this.save.selectedMap;
      this.showcaseEngine = createShowcaseCity(mapId);
      this.visitingShowcase = true;
      this.screen = 'playing';
      this.camera.panX = 0;
      this.camera.panY = 58;
      this.camera.zoom = 1.04;
      this._camVel = { x: 0, y: 0 };
      this.displayCash = this.showcaseEngine.cash;
      this.displayPop = this.showcaseEngine.stats.population;
    };
    if (instant) apply();
    else this.vfx.startPortal(apply);
  }

  exitShowcase(instant = false) {
    if (!this.visitingShowcase) return;
    this.sound.playPortal();
    const apply = () => {
      this.visitingShowcase = false;
      this.showcaseEngine = null;
      if (this.engine) {
        this.resetCamera();
        this.displayCash = this.engine.cash;
        this.displayPop = this.engine.stats.population;
      } else {
        this.screen = 'home';
      }
    };
    if (instant) apply();
    else this.vfx.startPortal(apply);
  }

  // ============ 新手引导交互 ============

  skipGuideline() {
    this.sound.playClick();
    this.guideline.stop(this.engine, true);
    this.persistSave();
  }

  restartGuideline() {
    if (!this.engine) return;
    this.sound.playClick();
    this.overlay = null;
    this.visitingShowcase = false;
    this.guideline.start(this.engine, { skipIntro: false });
    this.persistSave();
  }

  claimGuidelineReward() {
    if (!this.engine) return;
    const res = this.guideline.claimReward(this.engine);
    if (res.ok) {
      this._flushEngineEvents();
      this.persistSave();
    }
  }

  focusGuidelineAction() {
    const st = this.guideline.currentStep;
    if (!st || !this.engine) return;
    if (st.id === 'intro') {
      this.guideline.dismissIntro();
      return;
    }
    if (st.id === 'finale') {
      this.claimGuidelineReward();
      return;
    }
    if (st.category && st.facility) {
      this.selectFacility(st.facility);
    }
  }

  _syncGuidelineAfterMutation() {
    if (!this.engine || !this.guideline.active) return;
    const res = this.guideline.syncProgress(this.engine);
    if (res && res.advanced) {
      this.sound.playStepComplete();
      if (res.step && res.step.id === 'finale') {
        this.vfx.addBanner('新手初建圆满完成！', '#34D399', '点击左下角领取 $500 嘉奖或观摩示范大都会');
      }
    }
  }

  // ============ 市长工具与操作 ============

  openOverlay(name) {
    this.sound.playClick();
    this.pendingPlacement = null;
    this.overlay = name;
  }

  closeOverlay() {
    this.sound.playClick();
    this.overlay = null;
  }

  selectCategory(catId) {
    this.guideline.dismissIntro();
    this.sound.playClick();
    this.tool = 'build';
    this.activeCategory = catId;
    this.pendingPlacement = null;
    const first = FACILITIES.find((f) => f.cat === catId);
    if (first) this.selectedFacility = first.id;
    this.selectedTile = null;
  }

  selectFacility(facId) {
    this.guideline.dismissIntro();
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
    this.pendingPlacement = null;
    this.selectedTile = null;
  }

  selectTool(toolId) {
    this.guideline.dismissIntro();
    this.sound.playClick();
    this.tool = toolId;
    this.pendingPlacement = null;
    if (toolId !== 'inspect') this.selectedTile = null;
  }

  confirmPendingPlacement() {
    if (!this.engine || !this.pendingPlacement) return;
    const { x, y, facilityId } = this.pendingPlacement;
    const res = this.engine.build(x, y, facilityId);
    if (res.ok) {
      this.pendingPlacement = null;
      this._flushEngineEvents();
      this._syncGuidelineAfterMutation();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '无法在此建造', '#F87171');
    }
  }

  cancelPendingPlacement() {
    this.sound.playClick();
    this.pendingPlacement = null;
  }

  cycleOverlay() {
    this.guideline.dismissIntro();
    this.sound.playClick();
    const idx = OVERLAY_MODES.findIndex((m) => m.id === this.overlayMode);
    this.overlayMode = OVERLAY_MODES[(idx + 1) % OVERLAY_MODES.length].id;
  }

  cycleSpeed() {
    const eng = this.activeEngine;
    if (!eng) return;
    this.sound.playClick();
    const order = [1, 2, 3, 0];
    const idx = order.indexOf(eng.speed);
    eng.setSpeed(order[(idx + 1) % order.length]);
  }

  cycleLighting() {
    const eng = this.activeEngine;
    if (!eng) return;
    this.sound.playClick();
    eng.cycleLighting();
    if (!this.visitingShowcase) this.persistSave();
  }

  zoomBy(delta) {
    this.camera.zoom = clamp(this.camera.zoom + delta, 0.62, 1.62);
  }

  onPinch(scaleRatio) {
    if (this.screen !== 'playing' || this.overlay || !Number.isFinite(scaleRatio)) return;
    this.camera.zoom = clamp(this.camera.zoom * scaleRatio, 0.62, 1.62);
  }

  resetCamera() {
    this.camera.panX = 0;
    this.camera.panY = 8;
    this.camera.zoom = DEFAULT_ZOOM;
    this._camVel = { x: 0, y: 0 };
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
    if (!this.engine || !this.selectedTile || this.visitingShowcase) return;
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
    if (!this.engine || !this.selectedTile || this.visitingShowcase) return;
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
    if (this.visitingShowcase) return y >= TOP_HUD_H && y <= this.H - 20;
    return y >= TOP_HUD_H && y <= this.H - DOCK_H;
  }

  _applyMapTap(gx, gy) {
    if (this.visitingShowcase) return;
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
      // 若当前有待确认的拖放预览：点其他地块移动预览，点同一地块直接确认建造
      if (this.pendingPlacement) {
        if (this.pendingPlacement.x === gx && this.pendingPlacement.y === gy) {
          this.confirmPendingPlacement();
        } else {
          this.pendingPlacement.x = gx;
          this.pendingPlacement.y = gy;
          this.sound.playClick();
        }
        return;
      }

      const res = this.engine.build(gx, gy, this.selectedFacility);
      if (res.ok) {
        this._flushEngineEvents();
        this._syncGuidelineAfterMutation();
        this.persistSave();
      } else {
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
      if (this.screen === 'playing' && !this.overlay && !this.visitingShowcase && this._inMapViewport(y)) {
        this.hoverTile = this.renderer.screenToGrid(x, y, this.camera, this.H);
      } else {
        this.hoverTile = null;
      }
      return;
    }

    if (type === 'down') {
      this.sound.unlock();
      this._camVel = { x: 0, y: 0 };
      const btn = this._findButton(x, y);
      if (btn) {
        this._ptr.down = true;
        this._ptr.onButton = true;
        this._ptr.startX = x;
        this._ptr.startY = y;
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        this._ptr.cardDragFac = btn.dragFacilityId || null;
        btn.onClick();
        return;
      }

      // 章节引导卡片非阻塞轻触关闭
      if (this.screen === 'playing' && this.guideline.isIntro) {
        this.guideline.dismissIntro();
      }

      // 弹窗外部点击保持不穿透到地图
      if (this.overlay) {
        this._ptr.down = true;
        this._ptr.onButton = true;
        this._ptr.cardDragFac = null;
        return;
      }

      this._ptr.down = true;
      this._ptr.onButton = false;
      this._ptr.cardDragFac = null;
      this._ptr.startX = x;
      this._ptr.startY = y;
      this._ptr.lastX = x;
      this._ptr.lastY = y;
      this._ptr.panning = false;
      this._ptr.painting = false;
      this._ptr.repositioningPending = false;
      this._ptr.lastPaintedKey = '';

      if (this.screen === 'playing' && !this.visitingShowcase && this._inMapViewport(y)) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
        this.hoverTile = cell;
        if (this.pendingPlacement && cell && cell.x === this.pendingPlacement.x && cell.y === this.pendingPlacement.y) {
          this._ptr.repositioningPending = true;
          this.pendingPlacement.dragging = true;
          return;
        }
        const def = FACILITY_MAP[this.selectedFacility];
        if (this.tool === 'build' && def && def.paintable && cell) {
          this._ptr.painting = true;
          this.roadDrag = { start: { x: cell.x, y: cell.y }, end: { x: cell.x, y: cell.y }, count: 0 };
          this._paintRoadAt(cell.x, cell.y);
        }
      }
      return;
    }

    if (type === 'move') {
      if (!this._ptr.down || this.screen !== 'playing' || this.overlay) return;

      // 支持从底部建造卡向上拖出到地图，形成 3D 蓝图立方体 + ✓/✕ 确认体验
      if (this._ptr.onButton && this._ptr.cardDragFac && !this.visitingShowcase) {
        if (this._inMapViewport(y) && Math.hypot(x - this._ptr.startX, y - this._ptr.startY) > 18) {
          const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
          if (cell) {
            this.pendingPlacement = { facilityId: this._ptr.cardDragFac, x: cell.x, y: cell.y, dragging: true };
            this.hoverTile = cell;
          }
        }
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        return;
      }

      if (this._ptr.onButton) return;

      if (this._ptr.repositioningPending && this.pendingPlacement) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
        if (cell) {
          this.pendingPlacement.x = cell.x;
          this.pendingPlacement.y = cell.y;
          this.hoverTile = cell;
        }
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        return;
      }

      if (this._ptr.painting) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
        this.hoverTile = cell;
        if (cell) {
          if (this.roadDrag) this.roadDrag.end = { x: cell.x, y: cell.y };
          this._paintRoadAt(cell.x, cell.y);
        }
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        return;
      }

      const dist = Math.hypot(x - this._ptr.startX, y - this._ptr.startY);
      if (dist > 9) this._ptr.panning = true;
      if (this._ptr.panning) {
        const dx = x - this._ptr.lastX;
        const dy = y - this._ptr.lastY;
        this.camera.panX = clamp(this.camera.panX + dx, -300, 300);
        this.camera.panY = clamp(this.camera.panY + dy, -240, 240);
        this._camVel.x = dx * 16;
        this._camVel.y = dy * 16;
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
      const wasRepos = this._ptr.repositioningPending;
      this._ptr.down = false;
      this._ptr.onButton = false;
      this._ptr.cardDragFac = null;
      this._ptr.panning = false;
      this._ptr.painting = false;
      this._ptr.repositioningPending = false;
      this.roadDrag = null;

      if (this.pendingPlacement && this.pendingPlacement.dragging) {
        this.pendingPlacement.dragging = false;
        return;
      }

      if (!wasDown || onBtn || wasPan || wasPaint || wasRepos) return;
      if (this.screen === 'playing' && !this.overlay && !this.visitingShowcase && this._inMapViewport(y)) {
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
      if (this.roadDrag) this.roadDrag.count += 1;
      this._flushEngineEvents();
      this._syncGuidelineAfterMutation();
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
      if (this.visitingShowcase) this.exitShowcase();
      else if (this.pendingPlacement) this.cancelPendingPlacement();
      else if (this.overlay) this.closeOverlay();
      else this.openOverlay('menu');
      return;
    }
    if (this.overlay) return;
    const panStep = 28;
    if (code === 'ArrowUp' || code === 'KeyW') this.camera.panY = clamp(this.camera.panY + panStep, -240, 240);
    if (code === 'ArrowDown' || code === 'KeyS') this.camera.panY = clamp(this.camera.panY - panStep, -240, 240);
    if (code === 'ArrowLeft' || code === 'KeyA') this.camera.panX = clamp(this.camera.panX + panStep, -300, 300);
    if (code === 'ArrowRight' || code === 'KeyD') this.camera.panX = clamp(this.camera.panX - panStep, -300, 300);
    if (code === 'Equal' || code === 'NumpadAdd') this.zoomBy(0.12);
    if (code === 'Minus' || code === 'NumpadSubtract') this.zoomBy(-0.12);
    if (code === 'Space') this.cycleSpeed();
    if (this.visitingShowcase) return;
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
    if (this.screen !== 'playing') return;

    // 丝滑惯性滑行阻尼
    if (!this._ptr.down && (Math.abs(this._camVel.x) > 0.8 || Math.abs(this._camVel.y) > 0.8)) {
      this.camera.panX = clamp(this.camera.panX + this._camVel.x * dt, -300, 300);
      this.camera.panY = clamp(this.camera.panY + this._camVel.y * dt, -240, 240);
      const decay = Math.pow(0.08, dt);
      this._camVel.x *= decay;
      this._camVel.y *= decay;
    }

    const eng = this.activeEngine;
    if (!eng) return;

    // HUD 数字平滑滚动（视觉愉悦感）
    const k = Math.min(1, dt * 10);
    this.displayCash += (eng.cash - this.displayCash) * k;
    this.displayPop += (eng.stats.population - this.displayPop) * k;
    if (Math.abs(eng.cash - this.displayCash) < 1) this.displayCash = eng.cash;
    if (Math.abs(eng.stats.population - this.displayPop) < 0.5) this.displayPop = eng.stats.population;

    if (this.visitingShowcase) {
      // 示范大都会仅步进环境车流行人，不影响玩家城市
      eng._stepEntities(dt);
      return;
    }

    if (!this.overlay) {
      this.guideline.step(dt, this.engine);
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
