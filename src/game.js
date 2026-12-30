// 《理想之城 · POCKET MAYOR》主游戏控制器（横屏天际线宏观管理视图 + 竖屏兼容、48×48 宏大版图、跨河桥/高架轻轨/双向铁路、直线曲线与标高工具、交互战术小地图）
import {
  LOGICAL_W,
  DEFAULT_ZOOM,
  MIN_ZOOM,
  MAX_ZOOM,
  OVERLAY_MODES,
  FACILITIES,
  FACILITY_MAP,
  getFacilityFootprint,
  BASE_GRID_SIZE,
  CORE_OFFSET,
  SECTOR_SIZE,
  MAX_GRID_SIZE,
  ISO_TW,
  ISO_TH,
} from './config.js';
import { KNOWLEDGE_QUIZZES } from './knowledge.js';
import { CityEngine, createDefaultSave, normalizeSave } from './engine.js';
import { GuidelineController } from './tutorial.js';
import {
  BLUEPRINT_DISTRICTS,
  BLUEPRINT_DISTRICT_BY_ID,
  createShowcaseCity,
  createPlayableBlueprintCity,
  getBlueprintZoneMap,
} from './blueprint.js';
import { VFXSystem } from './vfx.js';
import { SoundEngine } from './audio.js';
import { AssetStore } from './assets.js';
import { Renderer } from './renderer.js';
import { Scene3D } from './scene3d/Scene3D.js';
import { WarNetClient } from './net.js';
import { battleScreenToGrid } from './war-ui.js';
import {
  SiegeBattle,
  TACTICAL_UNIT_IDS,
  CITY_BANNERS,
  REROLL_COST,
  getArmyCount,
  getAiRivalCities,
  buildAiRaidArmy,
} from './warfare.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// 面板名 -> 可建建筑 ID 列表（全 54 项可建现代市政、轨交、世界奇观与城防军政设施 100% 覆盖；市政厅开局自带且唯一）
export const PANEL_FACILITIES = {
  road: ['road', 'avenue', 'highway'],
  transit: ['bus_stop', 'metro_track', 'metro_station', 'rail_track', 'rail_hub'],
  zones: ['residential', 'villa', 'commercial', 'industrial'],
  power: ['wind_turbine', 'substation', 'power_plant', 'solar_plant', 'fusion_dome'],
  water: ['water_tower', 'water_pump', 'water_plant'],
  services: ['fire_station', 'police_station', 'school', 'hospital', 'university'],
  leisure: ['park', 'plaza', 'water_park', 'sports_arena', 'stadium', 'lake_park', 'ocean_resort', 'river_resort', 'forest_resort'],
  landmarks: [
    'aquarium',
    'grand_hotel',
    'central_park',
    'tower',
    'eiffel_tower',
    'tokyo_tower',
    'big_ben',
    'opera_house',
    'statue_liberty',
    'burj_khalifa',
    'lake_palace',
  ],
  defense: [
    'defense_wall',
    'defense_gate',
    'sentry_turret',
    'emp_tower',
    'missile_battery',
    'armored_vault',
    'military_barracks',
    'armor_depot',
    'command_hq',
  ],
};

export class Game {
  constructor(platform) {
    this.platform = platform;
    this.W = LOGICAL_W;
    this.H = 844;
    this.isLandscape = false;
    this.viewMode = 'auto'; // 'auto' | 'landscape' | 'portrait'
    this.ctx = null;
    this.bw = 480;
    this.bh = 844;

    this.save = this._loadSave();
    this.sound = new SoundEngine(platform);
    this.sound.setEnabled(this.save.soundOn);
    this.assets = new AssetStore(platform);
    this.assets.loadAll();

    this.screen = 'playing'; // playing | home | battle
    this.overlay = null; // null | visit_confirm | policy | quests | event | menu | rules | almanac | blueprint | war

    // 现代都市争霸（PvE 电脑城邦攻防 + PvP 真人联机匹配 & 90 秒实时战术对抗）
    this.warNet = new WarNetClient(platform);
    this.warTab = 'ai'; // 'ai' | 'pvp' | 'roster' | 'reports'
    this.warReportsSub = 'inbox'; // 'inbox' | 'ladder'
    this.warAiPage = 0;
    this.warOpponents = [];
    this.warInbox = [];
    this.warLeaderboard = [];
    this.warStatusMsg = '';
    this.warBusy = false;
    this._warSeenIds = [];
    this.battle = null;
    this.battleSelectedUnit = 'vanguard';
    this.battleResult = null;
    this.battleSubmitting = false;
    this.battleCam = { panX: 0, panY: 0, zoom: 0.72 };

    // 《市长法典》规则手册、《城市百科》与《规划蓝图指南》UI 状态
    this.rulesTab = 'core';
    this.almanacTab = 'cards';
    this.almanacCat = 'all';
    this.almanacCardId = 'residential';
    this.blueprintDistrict = 'living_core';
    this.showcaseTourDistrict = null;
    this.quizIndex = 0;
    this.quizFeedback = null;

    // 天际线式信息面板、小地图与道路/轨交几何标高工具状态
    this.infoPanelOpen = false;
    this.minimapVisible = true;
    this.networkToolMode = 'straight'; // 'straight' | 'curve'
    this.networkElevation = 0; // -10 (地下) | 0 (地面) | 10 (高架)
    this._fitMacroToggle = false;

    this.engine = null;
    this.showcaseEngine = null;
    this.visitingShowcase = false;
    this.guideline = new GuidelineController();
    this.vfx = new VFXSystem();
    this.renderer = new Renderer(this.assets);

    // 核心建造面板状态
    // null | 'road' | 'transit' | 'zones' | 'services_menu' | 'power' | 'water' | 'services' | 'leisure' | 'landmarks' | 'bulldoze' | 'expand'
    this.buildPanel = null;
    this.trayOffset = 0;
    this.tool = 'inspect'; // inspect | build | bulldoze
    this.activeCategory = 'roads';
    this.selectedFacility = 'road';
    this.overlayMode = 'normal'; // normal | transit | power | water | services | landvalue | pollution | happiness
    this.selectedTile = null;
    this.selectedExpansion = null;
    this.hoverTile = null;

    // 3D 蓝图待确认建筑预览 & 道路/轨交走廊拖拽预览
    this.pendingPlacement = null;
    this.pendingRoad = null;

    // 顶部/底部 HUD 平滑数字滚动
    this.displayCash = 0;
    this.displayPop = 0;
    this.displayBills = 50;

    // 相机平移、惯性、宽幅缩放与 3D 自由轨道视角（yaw 360°旋转 + pitch 倾角）
    this.camera = {
      panX: 0,
      panY: 0,
      zoom: DEFAULT_ZOOM,
      targetX: CORE_OFFSET + 7,
      targetY: CORE_OFFSET + 6.8,
      yaw: Math.PI / 4,
      pitch: 0.76,
    };
    this._camVel = { x: 0, y: 0 };
    this._lastDt = 1 / 60;
    this.glCanvas = null;
    this.hudCanvas = null;
    this._compositeHud = false;
    this._blit3dTo2d = false;
    this.scene3d = null;
    this.renderMode = '2d'; // '3d' | '2d'

    // 指针交互状态
    this._ptr = {
      down: false,
      onButton: false,
      cardDragFac: null,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      panning: false,
      draggingRoad: false,
      draggingMinimap: false,
      repositioningPending: false,
      traySwiping: false,
      curveHoriz: true,
    };

    this.lastTime = 0;
    this.running = false;
    this._saveTimer = 0;

    this.resize();
    this._initScene3D();
    this._bootstrapInitialSession();
  }

  _initScene3D() {
    if (!this.glCanvas) {
      this.renderMode = '2d';
      this.renderer.setScene3D(null, false);
      return;
    }
    this.scene3d = new Scene3D(this.glCanvas, {
      hudCanvas: this._compositeHud ? this.hudCanvas : null,
      preserveDrawingBuffer: this._blit3dTo2d,
    });
    if (this.scene3d.ready) {
      const want3d = this.save && this.save.renderMode === '3d';
      this.renderMode = want3d ? '3d' : '2d';
      this.scene3d.resize(this.bw, this.bh, this.W, this.H);
      this.renderer.setScene3D(this.scene3d, want3d);
      if (this.glCanvas && this.glCanvas.style) {
        this.glCanvas.style.display = want3d ? 'block' : 'none';
      }
    } else {
      this.scene3d = null;
      this.renderMode = '2d';
      this.renderer.setScene3D(null, false);
      if (this.glCanvas && this.glCanvas.style) this.glCanvas.style.display = 'none';
    }
  }

  setRenderMode(mode, { persist = true, silent = true } = {}) {
    const req3d = mode === '3d';
    if (req3d && !(this.scene3d && this.scene3d.ready)) {
      if (!silent) this.vfx.addBanner('当前环境不支持 WebGL 3D，保持原版 2.5D 视图', '#FBBF24');
      return;
    }
    const want3d = req3d && !!(this.scene3d && this.scene3d.ready);
    const changed = this.renderMode !== (want3d ? '3d' : '2d');
    this.renderMode = want3d ? '3d' : '2d';
    this.renderer.setScene3D(this.scene3d, want3d);
    if (this.glCanvas && this.glCanvas.style) {
      this.glCanvas.style.display = want3d ? 'block' : 'none';
    }
    if (want3d) {
      if (!Number.isFinite(this.camera.yaw)) this.camera.yaw = Math.PI / 4;
      if (!Number.isFinite(this.camera.pitch)) this.camera.pitch = 0.68;
      this.scene3d.resize(this.bw, this.bh, this.W, this.H);
    }
    // Keep camera focus synchronized smoothly between 2.5D and 3D views
    this.panToTile(this.camera.targetX ?? 24, this.camera.targetY ?? 24);
    if (persist) {
      this.save.renderMode = this.renderMode;
      this.persistSave();
    }
    if (!silent && changed) {
      this.vfx.addBanner(
        this.renderMode === '3d' ? '🧊 已切换至 3D 立体视图（右键/Q/E 旋转）' : '🗺 已切换至原版 2.5D 视图',
        '#38BDF8'
      );
    }
  }

  toggleRenderMode() {
    this.sound.playClick();
    if (!this.scene3d || !this.scene3d.ready) {
      this.vfx.addBanner('当前环境不支持 WebGL 3D，保持原版 2.5D 视图', '#FBBF24');
      return;
    }
    this.setRenderMode(this.renderMode === '3d' ? '2d' : '3d', { persist: true, silent: false });
  }

  orbitBy(dYaw = 0, dPitch = 0) {
    if (this.renderMode !== '3d' || !this.scene3d || !this.scene3d.ready) return;
    if (this.screen !== 'playing' || this.overlay) return;
    this.camera.yaw = (this.camera.yaw + dYaw) % (Math.PI * 2);
    this.camera.pitch = clamp((this.camera.pitch ?? 0.76) + dPitch, 0.34, 1.32);
  }

  rotateCamera90(dir = 1) {
    this.sound.playClick();
    if (this.renderMode !== '3d') return;
    this.orbitBy(dir * (Math.PI / 4), 0);
  }

  cycleCameraTilt() {
    this.sound.playClick();
    if (this.renderMode !== '3d') return;
    const presets = [0.44, 0.76, 1.18];
    const cur = this.camera.pitch ?? 0.76;
    let bestIdx = 0;
    let bestDist = Infinity;
    presets.forEach((p, i) => {
      const d = Math.abs(p - cur);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    });
    this.camera.pitch = presets[(bestIdx + 1) % presets.length];
  }

  _bootstrapInitialSession() {
    if (this.save.activeCity) {
      this.engine = new CityEngine({ savedCity: this.save.activeCity });
      this.screen = 'playing';
      this.displayCash = this.engine.cash;
      this.displayPop = this.engine.stats.population;
      this.displayBills = this.engine.cityBills || 50;
      this.resetCamera();
      if (this.engine.tutorialDone || this.engine.totalBuilt >= 6) {
        this.guideline.stop(this.engine, true);
      } else {
        this.guideline.start(this.engine, { skipIntro: true });
      }
    } else {
      this.engine = new CityEngine({ mapId: this.save.selectedMap || 'sunny_bay' });
      this.screen = 'playing';
      this.displayCash = this.engine.cash;
      this.displayPop = this.engine.stats.population;
      this.displayBills = this.engine.cityBills || 50;
      this.resetCamera();
      this.guideline.start(this.engine, { skipIntro: false });
    }
  }

  get activeEngine() {
    return this.visitingShowcase && this.showcaseEngine ? this.showcaseEngine : this.engine;
  }

  get buttons() {
    return this.renderer.buttons;
  }

  isRoadDrawingTool() {
    const def = FACILITY_MAP[this.selectedFacility];
    return (
      ((this.buildPanel === 'road' || this.buildPanel === 'transit') && !!(def && (def.isRoad || def.isTrack))) ||
      (this.buildPanel === 'defense' && !!(def && def.isWall))
    );
  }

  // 全屏蓝图模式：进入住宅/水电/服务/公园/地标/防务或站点建造抽屉时自动切换规划视图
  getActiveBlueprintMode() {
    if (this.overlayMode !== 'normal') return this.overlayMode;
    if (this.visitingShowcase) return 'normal';
    if (this.buildPanel === 'power') return 'power';
    if (this.buildPanel === 'water') return 'water';
    if (this.buildPanel === 'defense') return 'military';
    if (this.buildPanel === 'transit') {
      const def = FACILITY_MAP[this.selectedFacility];
      if (def?.isTrack && this.networkElevation < 0) return 'underground';
      return def?.isTrack ? 'transit' : 'zone';
    }
    if (this.buildPanel === 'road' && !FACILITY_MAP[this.selectedFacility]?.isRoad) return 'zone';
    if (
      this.buildPanel === 'zones' ||
      this.buildPanel === 'services' ||
      this.buildPanel === 'leisure' ||
      this.buildPanel === 'landmarks'
    ) {
      return 'zone';
    }
    if (this.pendingPlacement) {
      const def = FACILITY_MAP[this.pendingPlacement.facilityId];
      if (def) {
        if (def.cat === 'defense') return 'military';
        if (def.powerGen) return 'power';
        if (def.waterGen) return 'water';
        return 'zone';
      }
    }
    return 'normal';
  }

  // 蓝图建造时的临路校验（绿盒=可建，红盒=阻挡或未紧邻道路；涉水湖心建筑免陆路限制）
  checkBlueprintPlacement(x, y, facilityId) {
    if (!this.engine) return { ok: false, reason: '引擎未就绪' };
    const base = this.engine.canBuild(x, y, facilityId, { elevation: this.networkElevation });
    if (!base.ok) return base;
    const def = FACILITY_MAP[facilityId];
    const [fw, fh] = getFacilityFootprint(def);
    if (def && def.needsRoad && !base.isOverWater && !this.engine.isAdjacentToRoad(x, y, fw, fh)) {
      return { ok: false, reason: '需沿道路建造', footprint: [fw, fh], cells: base.cells };
    }
    return base;
  }

  _loadSave() {
    try {
      const raw = this.platform.loadSave();
      if (raw) {
        const parsed = JSON.parse(raw);
        const save = normalizeSave(parsed);
        save.renderMode = parsed && parsed.renderMode === '3d' ? '3d' : '2d';
        return save;
      }
    } catch (e) {
      /* ignore */
    }
    const save = createDefaultSave();
    save.renderMode = '2d';
    return save;
  }

  persistSave() {
    this.save.renderMode = this.renderMode === '3d' ? '3d' : '2d';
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
    this.glCanvas = info.glCanvas || this.glCanvas;
    this.hudCanvas = info.hudCanvas || this.hudCanvas;
    this._compositeHud = !!info.compositeHud;
    this._blit3dTo2d = !!info.blit3dTo2d;
    this.W = Math.max(480, info.W || LOGICAL_W);
    this.H = Math.max(460, info.H || 844);
    this.isLandscape = typeof info.isLandscape === 'boolean' ? info.isLandscape : this.W > this.H * 1.05;
    this.bw = info.bw || Math.round(this.W);
    this.bh = info.bh || Math.round(this.H);
    this.renderer.setViewportSize(this.W, this.H, this.isLandscape);
    if (this.scene3d && this.scene3d.ready) {
      this.scene3d.resize(this.bw, this.bh, this.W, this.H);
    }
  }

  toggleViewMode() {
    this.sound.playClick();
    const next = this.isLandscape ? 'portrait' : 'landscape';
    this.viewMode = next;
    if (this.platform && typeof this.platform.setViewMode === 'function') {
      this.platform.setViewMode(next);
    }
    this.resize();
    this._clampCamera();
  }

  toggleInfoPanel() {
    this.sound.playClick();
    this.infoPanelOpen = !this.infoPanelOpen;
  }

  toggleMinimap() {
    this.sound.playClick();
    this.minimapVisible = !this.minimapVisible;
  }

  setOverlayMode(modeId) {
    this.sound.playClick();
    if (OVERLAY_MODES.some((o) => o.id === modeId)) {
      this.overlayMode = modeId;
    }
  }

  setSpeed(spd) {
    this.sound.playClick();
    const eng = this.activeEngine;
    if (eng) eng.setSpeed(spd);
  }

  setNetworkToolMode(mode) {
    if (mode !== 'straight' && mode !== 'curve') return;
    this.sound.playClick();
    this.networkToolMode = mode;
    if (this.pendingRoad) {
      const cells = this._computeRoadCorridor(this.pendingRoad.start, this.pendingRoad.end);
      this.pendingRoad.cells = cells;
    }
  }

  setNetworkElevation(elev) {
    const next = elev > 0 ? 10 : elev < 0 ? -10 : 0;
    if (next !== this.networkElevation) {
      this.sound.playClick();
      this.networkElevation = next;
    }
  }

  adjustElevation(delta) {
    const seq = [-10, 0, 10];
    const idx = seq.indexOf(this.networkElevation);
    const nextIdx = clamp((idx < 0 ? 1 : idx) + (delta > 0 ? 1 : -1), 0, seq.length - 1);
    this.setNetworkElevation(seq[nextIdx]);
  }

  // ============ 城市切换、地图选择与 Lv.36 示范大都会观摩 ============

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
    this.buildPanel = null;
    this.tool = 'inspect';
    this.activeCategory = 'roads';
    this.selectedFacility = 'road';
    this.overlayMode = 'normal';
    this.selectedTile = null;
    this.selectedExpansion = null;
    this.hoverTile = null;
    this.pendingPlacement = null;
    this.pendingRoad = null;
    this.displayCash = this.engine.cash;
    this.displayPop = this.engine.stats.population;
    this.displayBills = this.engine.cityBills || 50;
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
    this.buildPanel = null;
    this.tool = 'inspect';
    this.overlayMode = 'normal';
    this.selectedTile = null;
    this.selectedExpansion = null;
    this.hoverTile = null;
    this.pendingPlacement = null;
    this.pendingRoad = null;
    this.displayCash = this.engine.cash;
    this.displayPop = this.engine.stats.population;
    this.displayBills = this.engine.cityBills || 50;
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
    this.pendingRoad = null;
    this.selectedExpansion = null;
    this.buildPanel = null;
    this.persistSave();
    this.overlay = null;
    this.screen = 'home';
  }

  promptShowcaseVisit() {
    this.sound.playClick();
    this.closeBuildPanel(true);
    this.overlay = 'visit_confirm';
  }

  enterShowcase(instant = false) {
    this.sound.playPortal();
    this.overlay = null;
    this.closeBuildPanel(true);
    this.selectedTile = null;
    this.selectedExpansion = null;
    this.showcaseTourDistrict = null;
    const apply = () => {
      const mapId = this.engine ? this.engine.mapId : this.save.selectedMap;
      this.showcaseEngine = createShowcaseCity(mapId);
      this.visitingShowcase = true;
      this.screen = 'playing';
      this.overlayMode = 'normal';
      this.panToTile(CORE_OFFSET + 9, CORE_OFFSET + 8, { targetZoom: this.isLandscape ? 0.64 : 0.56 });
      this.displayCash = this.showcaseEngine.cash;
      this.displayPop = this.showcaseEngine.stats.population;
      this.displayBills = this.showcaseEngine.cityBills || 56;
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
      this.showcaseTourDistrict = null;
      this.selectedTile = null;
      this.overlayMode = 'normal';
      this.infoPanelOpen = false;
      if (this.engine) {
        this.guideline.markShowcaseVisited(this.engine);
        this._flushEngineEvents();
        this.resetCamera();
        this.displayCash = this.engine.cash;
        this.displayPop = this.engine.stats.population;
        this.displayBills = this.engine.cityBills || 50;
        this.persistSave();
      } else {
        this.screen = 'home';
      }
    };
    if (instant) apply();
    else this.vfx.startPortal(apply);
  }

  // 一键以「46/46 全资源示范城」作为可游玩预设开局（支持自由扩建至 36 区与完整存档）
  startFromShowcasePreset(mapId = null) {
    const targetMap = mapId || (this.activeEngine ? this.activeEngine.mapId : this.save.selectedMap) || 'sunny_bay';
    this.sound.unlock();
    this.sound.playFanfare();
    this.overlay = null;
    this.visitingShowcase = false;
    this.showcaseEngine = null;
    this.showcaseTourDistrict = null;
    this.screen = 'playing';
    this.save.selectedMap = targetMap;
    this.engine = createPlayableBlueprintCity(targetMap);
    this.vfx.reset();
    this.buildPanel = null;
    this.tool = 'inspect';
    this.activeCategory = 'roads';
    this.selectedFacility = 'road';
    this.overlayMode = 'normal';
    this.infoPanelOpen = false;
    this.selectedTile = null;
    this.selectedExpansion = null;
    this.hoverTile = null;
    this.pendingPlacement = null;
    this.pendingRoad = null;
    this.displayCash = this.engine.cash;
    this.displayPop = this.engine.stats.population;
    this.displayBills = this.engine.cityBills || 60;
    this.guideline.stop(this.engine, true);
    this.panToTile(CORE_OFFSET + 8, CORE_OFFSET + 8, { targetZoom: this.isLandscape ? 0.64 : 0.56 });
    this.vfx.addBanner('🌆 已载入 46/46 全资源示范城预设！可自由改造与拓城', '#34D399');
    this.persistSave();
  }

  // ============ 规划蓝图指南与 7 大资源分区导览 ============

  openBlueprintGuide(districtId = null) {
    this.sound.playClick();
    if (!this.visitingShowcase) this.closeBuildPanel(true);
    this.selectedExpansion = null;
    if (districtId && BLUEPRINT_DISTRICT_BY_ID[districtId]) {
      this.blueprintDistrict = districtId;
    } else if (!BLUEPRINT_DISTRICT_BY_ID[this.blueprintDistrict]) {
      this.blueprintDistrict = BLUEPRINT_DISTRICTS[0].id;
    }
    this.overlay = 'blueprint';
  }

  // ============ 现代都市争霸指挥中心、PvE 电脑攻防演习与 PvP 全网 90 秒对战 ============

  _normalizeWarTab(tab) {
    if (tab === 'legion' || tab === 'roster') return 'roster';
    if (tab === 'expedition' || tab === 'pvp') return 'pvp';
    if (tab === 'ladder') {
      this.warReportsSub = 'ladder';
      return 'reports';
    }
    if (tab === 'reports') return 'reports';
    return 'ai';
  }

  openWarRoom(tab = 'ai') {
    if (!this.engine) return;
    if (this.guideline.isIntro) this.guideline.dismissIntro();
    if (!this.visitingShowcase) this.closeBuildPanel(true);
    this.selectedExpansion = null;
    this.warTab = this._normalizeWarTab(tab);
    this.overlay = 'war';
    this.sound.playClick();
    this.syncCityOnline({ silent: true });
    this.refreshMatchmaking({ paid: false });
    this.refreshWarInbox();
    this.refreshWarLeaderboard();
  }

  setWarTab(tab) {
    this.warTab = this._normalizeWarTab(tab);
    this.sound.playClick();
    if (this.warTab === 'reports') {
      this.refreshWarInbox();
      this.refreshWarLeaderboard();
    } else if (this.warTab === 'pvp') {
      this.refreshMatchmaking({ paid: false });
    }
  }

  setWarReportsSub(sub) {
    this.warReportsSub = sub === 'ladder' ? 'ladder' : 'inbox';
    this.sound.playClick();
    if (this.warReportsSub === 'ladder') this.refreshWarLeaderboard();
    else this.refreshWarInbox();
  }

  openDefenseOverlay() {
    this.overlay = null;
    this.overlayMode = 'military';
    this.sound.playClick();
    this.vfx.addBanner(
      '🛡 已开启「都市防务态势图」',
      '#38BDF8',
      '红=警局/聚变防线 · 橙=消防护甲抢修 · 粉=医院治疗 · 青=电网核心 · 绿=山地+20%'
    );
  }

  cycleEmpireBanner() {
    if (!this.engine?.warProfile) return;
    const idx = CITY_BANNERS.indexOf(this.engine.warProfile.banner || '🏙');
    this.engine.warProfile.banner = CITY_BANNERS[(idx + 1) % CITY_BANNERS.length];
    this.engine.recompute();
    this.persistSave();
    this.sound.playClick();
  }

  async syncCityOnline({ silent = false } = {}) {
    if (!this.engine) return { ok: false };
    const snap = this.engine.getWarSnapshot();
    const res = await this.warNet.syncCity(snap, this.engine.warProfile.playerToken);
    if (res.ok && res.city) {
      this.engine.warProfile.elo = res.city.elo ?? this.engine.warProfile.elo;
      this.engine.warProfile.shieldUntil = res.city.shieldUntil ?? this.engine.warProfile.shieldUntil;
      this.engine.warProfile.wins = res.city.wins ?? this.engine.warProfile.wins;
      this.engine.warProfile.losses = res.city.losses ?? this.engine.warProfile.losses;
      this.engine.warProfile.defWins = res.city.defWins ?? this.engine.warProfile.defWins;
      this.engine.warProfile.gloryMedals = res.city.gloryMedals ?? this.engine.warProfile.gloryMedals;
      this.engine.recompute();
      this.warStatusMsg = '🌐 已连接全网都市争霸服务器（真人玩家实时匹配中）';
      if (!silent) this.vfx.addBanner('🌐 城市防务快照已同步至全网！', '#34D399', `战码 ${snap.cityId} · 战力 ${snap.power}`);
    } else {
      this.warStatusMsg = '🤖 离线/本地模式：6 座现代 AI 电脑都市与守城演习随时畅玩！';
      if (!silent) this.vfx.addBanner('🤖 本地 AI 争霸模式', '#38BDF8', '启动 npm run server 即可匹配全网真人玩家城市');
    }
    return res;
  }

  async refreshMatchmaking({ paid = false } = {}) {
    if (!this.engine) return;
    if (paid) {
      if (this.engine.cash < REROLL_COST) {
        this.sound.playError();
        this.vfx.addBanner(`资金不足（换一批对手需 $${REROLL_COST}）`, '#F87171');
        return;
      }
      this.engine.cash -= REROLL_COST;
      this.sound.playClick();
    }
    this.warBusy = true;
    const war = this.engine.stats.war || {};
    const res = await this.warNet.fetchMatchmaking({
      cityId: war.cityId,
      power: war.combatPower || 400,
      elo: war.elo || 1000,
      excludeIds: paid ? this._warSeenIds.slice(-3) : [],
    });
    this.warBusy = false;
    this.warOpponents = res.opponents || [];
    if (this.warOpponents.length) {
      this._warSeenIds = [...this._warSeenIds.slice(-6), ...this.warOpponents.map((o) => o.cityId)];
    }
    this.warStatusMsg = res.online
      ? '🌐 全网真人匹配就绪（±15% 公平战力，人数不足时 AI 都市自动补位）'
      : '🤖 当前未连公网服务器，已智能匹配战力相近的 AI 电脑模拟都市';
  }

  async refreshWarInbox() {
    if (!this.engine) return;
    const res = await this.warNet.fetchInbox(this.engine.warProfile.cityId);
    const remote = res.battles || [];
    const seen = new Set(remote.map((b) => `${b.attackerId}:${b.defenderId}:${b.seed}`));
    const merged = [...remote];
    for (const h of this.engine.battleHistory || []) {
      const k = `${h.attackerId}:${h.defenderId}:${h.seed}`;
      if (!seen.has(k)) merged.push(h);
    }
    this.warInbox = merged.slice(0, 20);
  }

  async refreshWarLeaderboard() {
    if (!this.engine) return;
    const snap = this.engine.getWarSnapshot();
    const res = await this.warNet.fetchLeaderboard(snap);
    this.warLeaderboard = res.leaders || [];
  }

  openDefenseBuild(facId = 'defense_wall') {
    this.overlay = null;
    this.openBuildPanel('defense', facId);
    this.vfx.addBanner(
      '🛡 进入「城防工事与军政建造」',
      '#EF4444',
      '拖拽修筑合金防壁与装甲闸门，部署哨戒塔/防空塔/导弹堡/金库/兵营/装甲厂/指挥部！'
    );
  }

  recruitArmyUnit(unitId, toGarrison = false, qty = 1) {
    if (!this.engine) return { ok: false };
    const res = this.engine.recruitUnit(unitId, qty, { toGarrison });
    if (res.ok) {
      this._flushEngineEvents();
      this.sound.playBuild('service');
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '编组失败', '#F87171');
    }
    return res;
  }

  quickRecruitArmy(toGarrison = false) {
    if (!this.engine) return { ok: false };
    const res = this.engine.quickRecruitArmy({ toGarrison });
    if (res.ok) {
      this._flushEngineEvents();
      this.sound.playUpgrade();
      this.vfx.addBanner(
        `⚡ 一键整编完成：+${res.added} 支现代战术编队！`,
        '#34D399',
        toGarrison ? '已自动充实城市守备军团，随时迎战攻城！' : '可立刻出征攻打 AI 城邦或全网真人玩家！'
      );
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '无法继续整编', '#F87171');
    }
    return res;
  }

  transferArmyUnit(unitId, direction = 'toGarrison') {
    if (!this.engine) return { ok: false };
    const res = this.engine.transferUnit(unitId, direction, 1);
    if (res.ok) {
      this.sound.playClick();
      this.persistSave();
    } else {
      this.sound.playError();
    }
    return res;
  }

  repairCityDamage() {
    if (!this.engine) return;
    const res = this.engine.repairAllDamaged();
    if (res.ok) {
      this._flushEngineEvents();
      this.sound.playUpgrade();
      this.persistSave();
    }
  }

  async challengeByWarCode(code, { friendly = true, revengeOf = null } = {}) {
    const res = await this.warNet.lookupWarCode(code);
    if (!res.ok || !res.city) {
      this.sound.playError();
      this.vfx.addBanner(res.error || '未找到该城市战码', '#F87171');
      return { ok: false, error: res.error };
    }
    return this.startSiegeAgainst(res.city, { friendly, revengeOf });
  }

  promptFriendChallenge() {
    if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
      const code = window.prompt('输入好友城市战码（如 MC-XXXXXX 或 AI-PORT01）发起 0 损切磋：', 'AI-PORT01');
      if (code && code.trim()) {
        this.challengeByWarCode(code.trim(), { friendly: true });
      }
    } else {
      this.vfx.addBanner(`我的城市战码：${this.engine?.warProfile?.cityId || ''}`, '#38BDF8', '分享给好友即可切磋攻防');
    }
  }

  // 一键开启「迎战电脑突袭 (AI Defense Drill)」：由智能 AI 电脑指挥官多波攻打你自己的真实 48×48 城市！
  startAiDefenseDrill(difficulty = 'standard') {
    if (!this.engine) return { ok: false };
    const snap = this.engine.getWarSnapshot();
    const raidArmy = buildAiRaidArmy(snap.power || 400, difficulty);
    const seed = ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 20261229;
    const atkLabel =
      difficulty === 'invasion'
        ? '💀 帝国总攻联军统帅'
        : difficulty === 'elite'
          ? '🔥 精英 AI 攻城指挥官'
          : '🤖 标准 AI 突袭指挥官';
    const atkId = difficulty === 'invasion' ? 'AI-INVADE' : difficulty === 'elite' ? 'AI-ELITE' : 'AI-RAID';
    this.battle = new SiegeBattle({
      mode: 'defense',
      aiDifficulty: difficulty,
      defenderSnapshot: snap,
      attackerArmy: raidArmy,
      attackerHappiness: difficulty === 'invasion' ? 90 : difficulty === 'elite' ? 84 : 74,
      attackerName: atkLabel,
      attackerCityId: atkId,
      hasOrbitalRelay: false,
      hasCooldownRelay: false,
      seed,
      friendly: true,
    });
    this.battleResult = null;
    this.battleSubmitting = false;
    this.battleSelectedUnit =
      TACTICAL_UNIT_IDS.find((id) => (this.battle.garrisonRemaining[id] || 0) > 0) || 'vanguard';

    const [hx, hy] = this.battle.cityHallTarget
      ? [this.battle.cityHallTarget.cx, this.battle.cityHallTarget.cy]
      : [23, 22];
    const z = this.isLandscape ? 0.78 : 0.62;
    this.battleCam = {
      zoom: z,
      panX: -(hx - hy) * ISO_TW * z,
      panY: -(hx + hy - (MAX_GRID_SIZE - 1)) * ISO_TH * z,
    };

    this.overlay = null;
    this.screen = 'battle';
    this.sound.playClick();
    this.vfx.addBanner(
      difficulty === 'invasion'
        ? '💀 帝国总攻 5 波攻城保卫战打响！'
        : difficulty === 'elite'
          ? '🚨 精英 AI 攻城演习开始！'
          : '🛡 AI 电脑突袭演习开始！',
      difficulty === 'invasion' ? '#F43F5E' : '#38BDF8',
      '防壁与炮塔自动迎敌，点击己方街道空降守军并用三大防务战术守住主城！'
    );
    return { ok: true };
  }

  startSiegeAgainst(defenderSnapshot, { friendly = false, revengeOf = null, replay = null } = {}) {
    if (!this.engine || !defenderSnapshot) return { ok: false, reason: '缺少目标城市' };
    const isReplay = !!replay;
    const army = isReplay ? replay.attackerArmy : this.engine.army;
    if (!isReplay && getArmyCount(army) <= 0) {
      this.sound.playError();
      this.warTab = 'roster';
      this.vfx.addBanner('请先在「编队城防」编入至少 1 支现代战术编队！', '#FBBF24', '重装先锋与战术无人机开局即可直接编组出征');
      return { ok: false, reason: '远征特遣队兵力为 0' };
    }

    const war = this.engine.stats?.war || {};
    const seed = isReplay ? replay.seed || 20261229 : ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 20261229;
    this.battle = new SiegeBattle({
      mode: 'attack',
      defenderSnapshot: isReplay && replay.defenderSnapshot?.buildings ? replay.defenderSnapshot : defenderSnapshot,
      attackerArmy: army,
      attackerHappiness: this.engine.stats?.happiness ?? 75,
      attackerTechBonus: war.defense?.techBonus || null,
      attackerName: this.engine.cityName,
      attackerCityId: this.engine.warProfile.cityId,
      hasOrbitalRelay: !!war.hasOrbitalRelay,
      hasCooldownRelay: !!war.hasCooldownRelay,
      seed,
      replayCommands: isReplay ? replay.commandLog : null,
      isReplay,
      friendly,
      revengeOf,
    });
    this.battleResult = null;
    this.battleSubmitting = false;
    this.battleSelectedUnit = TACTICAL_UNIT_IDS.find((id) => (this.battle.remainingArmy[id] || 0) > 0) || 'vanguard';

    const [hx, hy] = this.battle.cityHallTarget
      ? [this.battle.cityHallTarget.cx, this.battle.cityHallTarget.cy]
      : [23, 22];
    const z = this.isLandscape ? 0.78 : 0.62;
    this.battleCam = {
      zoom: z,
      panX: -(hx - hy) * ISO_TW * z,
      panY: -(hx + hy - (MAX_GRID_SIZE - 1)) * ISO_TH * z,
    };

    this.overlay = null;
    this.screen = 'battle';
    this.sound.playClick();
    return { ok: true };
  }

  selectBattleUnit(unitId) {
    this.battleSelectedUnit = unitId;
    this.sound.playClick();
  }

  triggerBattleTactic(tacticId) {
    if (!this.battle || this.battle.isReplay) return { ok: false };
    const res =
      this.battle.mode === 'defense'
        ? this.battle.useDefenseTactic(tacticId)
        : this.battle.useTactic(tacticId);
    if (res.ok) {
      this.sound.playUpgrade();
      this.vfx.addBanner(`${res.tactic.icon} 激活战术指令：${res.tactic.name}！`, res.tactic.color);
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '战术冷却中', '#F87171');
    }
    return res;
  }

  _finalizeBattleIfReady() {
    if (!this.battle || this.battleResult || this.battle.phase !== 'finished') return;
    const localResult = this.battle.getResult();
    this.battleResult = localResult;
    if (this.battle.isReplay) return;

    if (this.battle.mode === 'defense') {
      this.engine.applyAttackResult(localResult);
      this.persistSave();
      return;
    }

    const battleRef = this.battle;
    const war = this.engine.stats?.war || {};
    this.battleSubmitting = true;
    this.warNet
      .submitBattle({
        attackerCityId: this.engine.warProfile.cityId,
        playerToken: this.engine.warProfile.playerToken,
        defenderCityId: battleRef.defender.cityId,
        attackerArmy: battleRef.initialArmy,
        attackerHappiness: this.engine.stats?.happiness ?? 75,
        hasOrbitalRelay: !!war.hasOrbitalRelay,
        hasCooldownRelay: !!war.hasCooldownRelay,
        seed: battleRef.seed,
        commandLog: battleRef.commandLog,
        friendly: battleRef.friendly,
        revengeOf: battleRef.revengeOf,
        localResult,
      })
      .then((sub) => {
        const authoritative = (sub && sub.result) || localResult;
        const applied = this.engine.applyAttackResult(authoritative) || {};
        if (this.battle === battleRef) {
          this.battleSubmitting = false;
          this.battleResult = {
            ...authoritative,
            serverVerified: !!(sub && sub.verified),
            firstClearBonusCash: applied.firstClearBonusCash || 0,
            firstClearBonusSupplies: applied.firstClearBonusSupplies || 0,
          };
        }
        this.persistSave();
        this.syncCityOnline({ silent: true });
      })
      .catch(() => {
        const applied = this.engine.applyAttackResult(localResult) || {};
        if (this.battle === battleRef) {
          this.battleSubmitting = false;
          this.battleResult = {
            ...localResult,
            firstClearBonusCash: applied.firstClearBonusCash || 0,
            firstClearBonusSupplies: applied.firstClearBonusSupplies || 0,
          };
        }
        this.persistSave();
      });
  }

  retreatBattle() {
    if (!this.battle) return;
    if (this.battle.phase !== 'finished') {
      this.battle.finishNow('主动收兵');
    }
    this._finalizeBattleIfReady();
  }

  exitBattleToCity() {
    if (this.battle && !this.battleResult) {
      this.battle.finishNow('结束观战');
      this._finalizeBattleIfReady();
    }
    this.battle = null;
    this.battleResult = null;
    this.battleSubmitting = false;
    this.screen = 'playing';
    this.sound.playClick();
  }

  selectBlueprintDistrict(districtId) {
    if (!BLUEPRINT_DISTRICT_BY_ID[districtId]) return;
    this.sound.playClick();
    this.blueprintDistrict = districtId;
  }

  focusBlueprintDistrict(districtId, { enableOverlay = false } = {}) {
    const dist = BLUEPRINT_DISTRICT_BY_ID[districtId] || BLUEPRINT_DISTRICTS[0];
    const eng = this.activeEngine;
    if (!eng || !dist) return;
    this.sound.playClick();
    this.blueprintDistrict = dist.id;
    this.overlay = null;
    this.selectedTile = null;
    if (enableOverlay) {
      this.overlayMode = 'blueprint';
    }
    if (this.visitingShowcase) {
      this.showcaseTourDistrict = dist.id;
    }
    const zoneMap = getBlueprintZoneMap(eng.mapId);
    const anchor =
      (eng.blueprintAnchors && eng.blueprintAnchors[dist.id]) ||
      (zoneMap && zoneMap.defaultAnchors[dist.id]) || { x: CORE_OFFSET + 7, y: CORE_OFFSET + 7, zoom: 0.86 };
    const zoom = this.isLandscape ? anchor.zoom || 0.86 : Math.max(0.68, (anchor.zoom || 0.86) - 0.12);
    this.panToTile(anchor.x, anchor.y, { targetZoom: zoom });
    if (!this.visitingShowcase) {
      this.vfx.addBanner(`${dist.code} ${dist.icon} ${dist.name} · ${dist.synergyBadges[0]}`, dist.color);
    }
  }

  toggleBlueprintOverlay() {
    this.sound.playClick();
    this.overlayMode = this.overlayMode === 'blueprint' ? 'normal' : 'blueprint';
    if (this.overlayMode === 'blueprint') {
      this.vfx.addBanner('🗺 已开启「规划蓝图热区」视图 · 直观查看 7 大资源分区', '#14B8A6');
    }
  }

  // ============ 新手引导动作与任务领奖 ============

  skipGuideline() {
    this.sound.playClick();
    this.guideline.stop(this.engine, true);
    this.closeBuildPanel(true);
    this.persistSave();
  }

  restartGuideline() {
    this.sound.playClick();
    this.overlay = null;
    this.closeBuildPanel(true);
    if (this.engine) {
      this.guideline.start(this.engine, { skipIntro: false });
      this.resetCamera();
    }
  }

  claimGuidelineReward() {
    if (!this.engine) return;
    const st = this.guideline.currentStep;
    if (!st) return;

    if (st.id === 'visit') {
      this.promptShowcaseVisit();
      return;
    }

    const res =
      st.id === 'finale'
        ? this.guideline.claimReward(this.engine)
        : this.guideline.claimStepReward(this.engine);

    if (res.ok) {
      this.sound.playFanfare();
      this._flushEngineEvents();
      this.persistSave();
    }
  }

  focusGuidelineAction() {
    const st = this.guideline.currentStep;
    if (!st || !this.engine) return;
    this.sound.playClick();

    // 若本步骤已达成待领奖 -> 点击任务胶囊立即领奖飞钞！
    if (this.guideline.readyToClaim || st.id === 'finale') {
      this.claimGuidelineReward();
      return;
    }
    if (st.id === 'visit') {
      this.promptShowcaseVisit();
      return;
    }
    if (st.panel) {
      this.openBuildPanel(st.panel, st.facility);
    }
  }

  _syncGuidelineAfterMutation() {
    if (!this.guideline.active || !this.engine) return;
    const beforeId = this.guideline.currentStep ? this.guideline.currentStep.id : null;
    const res = this.guideline.syncProgress(this.engine, { autoAdvance: false });
    if (res && res.advanced) {
      this.sound.playStepComplete();
      // 道路步完成后回到清爽实景地图，亮出右下角住宅按钮与底部任务胶囊
      if (beforeId === 'road') {
        this.closeBuildPanel(true);
      }
    } else if (res && res.readyToClaim) {
      this.sound.playStepComplete();
      // 完成住宅/电厂/水塔步骤后退出蓝图回实景，让玩家欣赏庆典光柱并点击绿色 ✓ 领奖！
      this.closeBuildPanel(true);
    }
  }

  // ============ 右下角按钮 -> 道路模式 / 蓝图抽屉 / 基础资源弹层 ============

  openOverlay(name) {
    this.sound.playClick();
    this.closeBuildPanel(true);
    this.selectedExpansion = null;
    this.overlay = name;
  }

  openRules(tab = 'core') {
    this.sound.playClick();
    this.closeBuildPanel(true);
    this.selectedExpansion = null;
    this.rulesTab = tab;
    this.overlay = 'rules';
  }

  setRulesTab(tab) {
    this.sound.playClick();
    this.rulesTab = tab;
  }

  openAlmanac(cardId = null, tab = 'cards') {
    this.sound.playClick();
    this.closeBuildPanel(true);
    this.selectedExpansion = null;
    this.almanacTab = tab;
    this.quizFeedback = null;
    if (cardId) {
      this.almanacCardId = cardId;
      if (this.engine) this.engine.unlockKnowledge(cardId);
    }
    this.overlay = 'almanac';
  }

  setAlmanacTab(tab) {
    this.sound.playClick();
    this.almanacTab = tab;
    this.quizFeedback = null;
    if (tab === 'quiz' && this.engine) {
      const unsolvedIdx = KNOWLEDGE_QUIZZES.findIndex((q) => !this.engine.solvedQuizzes.includes(q.id));
      if (unsolvedIdx >= 0) this.quizIndex = unsolvedIdx;
    }
  }

  setAlmanacCat(cat) {
    this.sound.playClick();
    this.almanacCat = cat;
  }

  selectAlmanacCard(cardId) {
    this.sound.playClick();
    this.almanacCardId = cardId;
  }

  submitQuizAnswer(optionIdx) {
    if (!this.engine) return;
    const quiz = KNOWLEDGE_QUIZZES[this.quizIndex % KNOWLEDGE_QUIZZES.length];
    if (!quiz) return;
    const res = this.engine.answerQuiz(quiz.id, optionIdx);
    this.quizFeedback = {
      correct: res.correct,
      chosen: optionIdx,
      answer: quiz.answer,
      explain: res.explain,
      reward: res.reward || 0,
      alreadySolved: !!res.alreadySolved,
    };
    if (res.correct) {
      this.sound.playDiscovery();
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
    }
  }

  nextQuiz() {
    this.sound.playClick();
    this.quizFeedback = null;
    this.quizIndex = (this.quizIndex + 1) % KNOWLEDGE_QUIZZES.length;
  }

  openKnowledgeForSelected() {
    const eng = this.activeEngine;
    if (!this.selectedTile || !eng) return;
    const tile = eng.resolveBuildingTile(this.selectedTile.x, this.selectedTile.y);
    if (!tile || !tile.building) return;
    this.openAlmanac(tile.building.id, 'cards');
  }

  installEcoFilterSelected() {
    if (!this.selectedTile || !this.engine) return;
    const res = this.engine.installEcoFilter(this.selectedTile.x, this.selectedTile.y);
    if (res.ok) {
      this.sound.playUpgrade();
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '无法安装滤网', '#F87171');
    }
  }

  hostFestivalSelected() {
    if (!this.selectedTile || !this.engine) return;
    const res = this.engine.hostFestival(this.selectedTile.x, this.selectedTile.y);
    if (res.ok) {
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '暂无法举办盛会', '#F87171');
    }
  }

  applyBailout() {
    if (!this.engine) return;
    const res = this.engine.applyBailout();
    if (res.ok) {
      this.sound.playFanfare();
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '当前无需纾困', '#FBBF24');
    }
  }

  closeOverlay() {
    this.sound.playClick();
    this.overlay = null;
  }

  openBuildPanel(panelId, facilityId = null) {
    this.sound.playClick();
    if (this.guideline.isIntro) this.guideline.dismissIntro();
    // 若上一步任务已达成待领奖，玩家直接打开下一面板时顺滑自动领奖，永不卡关
    if (this.guideline.readyToClaim) {
      this.claimGuidelineReward();
    }
    this.overlay = null;
    this.selectedTile = null;
    this.selectedExpansion = null;
    this.pendingPlacement = null;
    this.pendingRoad = null;

    if (panelId === 'expand') {
      this.openExpandMode();
      return;
    }

    if (panelId === 'services_menu') {
      this.buildPanel = this.buildPanel === 'services_menu' ? null : 'services_menu';
      return;
    }

    this.buildPanel = panelId;
    this.trayOffset = 0;
    if (panelId === 'bulldoze') {
      this.tool = 'bulldoze';
      return;
    }

    this.tool = 'build';
    if (panelId === 'road') {
      this.activeCategory = 'roads';
      this.selectedFacility = facilityId || 'road';
      this.networkElevation = FACILITY_MAP[this.selectedFacility]?.defaultElevation || 0;
      return;
    }

    const list = PANEL_FACILITIES[panelId] || [];
    const pick =
      facilityId ||
      list.find((id) => {
        const def = FACILITY_MAP[id];
        return def && def.tier <= this.engine.mayorTier;
      }) ||
      list[0];
    if (pick) {
      this.selectedFacility = pick;
      this.activeCategory = FACILITY_MAP[pick]?.cat || 'zones';
      this.networkElevation = FACILITY_MAP[pick]?.defaultElevation || 0;
      this._ensureTrayShows(panelId, pick);
    }
  }

  getTrayPaging(panelId = this.buildPanel) {
    const list = PANEL_FACILITIES[panelId] || [];
    if (this.isLandscape) {
      const usePager = list.length > 6;
      const visible = usePager ? 6 : list.length;
      return { usePager, visible, maxOff: usePager ? Math.max(0, list.length - visible) : 0, step: 4 };
    }
    const usePager = list.length > 4;
    const visible = usePager ? 3 : list.length;
    return { usePager, visible, maxOff: usePager ? Math.max(0, list.length - visible) : 0, step: 2 };
  }

  _ensureTrayShows(panelId, facId) {
    const list = PANEL_FACILITIES[panelId] || [];
    const idx = list.indexOf(facId);
    const { usePager, visible, maxOff } = this.getTrayPaging(panelId);
    if (idx < 0 || !usePager) {
      this.trayOffset = 0;
      return;
    }
    if (idx < this.trayOffset) this.trayOffset = idx;
    else if (idx >= this.trayOffset + visible) this.trayOffset = Math.min(maxOff, idx - visible + 1);
  }

  scrollTray(delta) {
    const { usePager, maxOff } = this.getTrayPaging(this.buildPanel);
    if (!usePager) return;
    const next = clamp(this.trayOffset + delta, 0, maxOff);
    if (next !== this.trayOffset) {
      this.sound.playClick();
      this.trayOffset = next;
    }
  }

  closeBuildPanel(silent = false) {
    if (!silent) this.sound.playClick();
    this.buildPanel = null;
    this.trayOffset = 0;
    this.pendingPlacement = null;
    this.pendingRoad = null;
    this.selectedExpansion = null;
    this.tool = 'inspect';
  }

  // ============ 城市领土扩建交互（点击边界新区或进入领土规划模式） ============

  openExpandMode(sx = null, sy = null) {
    if (!this.engine) return;
    this.sound.playClick();
    if (this.guideline.isIntro) this.guideline.dismissIntro();
    this.overlay = null;
    this.selectedTile = null;
    this.pendingPlacement = null;
    this.pendingRoad = null;
    this.buildPanel = 'expand';
    this.tool = 'inspect';

    if (Number.isInteger(sx) && Number.isInteger(sy)) {
      this.selectExpansionSector(sx, sy, { focus: true });
      return;
    }
    const candidates = this.engine.getExpandableSectors({ adjacentOnly: true });
    if (candidates.length > 0) {
      const pick = candidates[0].def;
      this.selectedExpansion = { sx: pick.sx, sy: pick.sy };
      this.panToTile(pick.x0 + (SECTOR_SIZE - 1) * 0.5, pick.y0 + (SECTOR_SIZE - 1) * 0.5, {
        targetZoom: Math.min(this.camera.zoom, this.isLandscape ? 0.58 : 0.64),
      });
    } else {
      this.selectedExpansion = null;
      this.vfx.addBanner('🏆 全城 36 个行政区已全部解锁！', '#FBBF24');
    }
  }

  selectExpansionSector(sx, sy, { focus = false } = {}) {
    if (!this.engine) return;
    const chk = this.engine.canExpandSector(sx, sy);
    if (!chk || !chk.def) return;
    if (chk.alreadyUnlocked) {
      this.selectedExpansion = null;
      return;
    }
    if (!chk.adjacent) {
      this.sound.playError();
      this.vfx.addBanner('请先解锁与之相邻的领土', '#FBBF24');
      return;
    }
    this.sound.playClick();
    this.selectedTile = null;
    this.selectedExpansion = { sx, sy };
    if (focus) {
      this.panToTile(chk.def.x0 + (SECTOR_SIZE - 1) * 0.5, chk.def.y0 + (SECTOR_SIZE - 1) * 0.5, {
        targetZoom: Math.min(this.camera.zoom, this.isLandscape ? 0.6 : 0.68),
      });
    }
  }

  confirmLandExpansion() {
    if (!this.selectedExpansion || !this.engine) return;
    const { sx, sy } = this.selectedExpansion;
    const res = this.engine.expandSector(sx, sy);
    if (res.ok) {
      this.selectedExpansion = null;
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '暂不可扩建该领土', '#F87171');
    }
  }

  cancelLandExpansion() {
    this.sound.playClick();
    this.selectedExpansion = null;
  }

  // 兼容旧测试与快捷键的分类/工具切换接口
  selectCategory(catId) {
    if (catId === 'roads') this.openBuildPanel('road');
    else if (catId === 'utilities') this.openBuildPanel('power');
    else this.openBuildPanel(catId);
  }

  selectFacility(facId, { spawnPreview = true } = {}) {
    if (this.guideline.isIntro) this.guideline.dismissIntro();
    const def = FACILITY_MAP[facId];
    if (!def || !this.engine) return;
    if (def.tier > this.engine.mayorTier) {
      this.sound.playError();
      const hint = this.engine.getTierUnlockHint(def.tier);
      this.vfx.addBanner(`🔒「${def.name}」${hint}`, '#FBBF24');
      return;
    }
    this.sound.playClick();
    this.tool = 'build';
    this.selectedFacility = facId;
    this.activeCategory = def.cat;
    this.selectedTile = null;
    if (this.buildPanel) this._ensureTrayShows(this.buildPanel, facId);

    if (def.isRoad || def.isTrack) {
      this.buildPanel = def.isTrack ? 'transit' : 'road';
      this.networkElevation = def.defaultElevation || 0;
      this.pendingPlacement = null;
      this.pendingRoad = null;
      return;
    }
    if (def.isWall) {
      this.buildPanel = 'defense';
      this.pendingPlacement = null;
      this.pendingRoad = null;
      return;
    }

    this.pendingRoad = null;
    if (spawnPreview) {
      const spot = this._findBestPlacementSpot(facId);
      if (spot) {
        this.pendingPlacement = { facilityId: facId, x: spot.x, y: spot.y, dragging: false };
        const [pcx, pcy] = this.engine.getFootprintCenter(spot.x, spot.y, def);
        const [sx, sy] = this.renderer.gridToScreen(pcx, pcy, this.camera, this.H, this.W);
        if (sx < 60 || sx > this.W - 60 || sy < 90 || sy > this.H - 185) {
          this.panToTile(pcx, pcy);
        }
      }
    }
  }

  _findBestPlacementSpot(facId) {
    if (!this.engine) return null;
    const def = FACILITY_MAP[facId];
    const [fw, fh] = getFacilityFootprint(def);
    // 1) 新手引导推荐地块优先
    if (this.guideline.active) {
      const st = this.guideline.currentStep;
      if (st && st.facility === facId) {
        const targets = this.guideline.getTargetTiles(this.engine);
        for (const pt of targets) {
          if (this.checkBlueprintPlacement(pt.x, pt.y, facId).ok) return pt;
        }
      }
    }
    // 2) 锚定当前镜头视野中心，优先在玩家眼前寻找最近合法地块；2×2 湖景大建筑优先智能吸附天然湖泊/水域！
    const centerCell = this.renderer.screenToGrid(this.W * 0.5, this.H * 0.42, this.camera, this.H, this.W);
    const [hx, hy] = this.engine.stats.cityHallPos;
    const cx = centerCell ? centerCell.x : hx;
    const cy = centerCell ? centerCell.y : hy + 1;
    const prefersLake = !!(def && def.canBuildOnWater && (fw > 1 || fh > 1) && !def.resortBiome);
    const resortBiome = def && def.resortBiome ? def.resortBiome : null;
    let best = null;
    let bestScore = Infinity;
    for (const t of this.engine.grid) {
      if (!t.unlocked || t.building || t.occupiedBy) continue;
      const chk = this.checkBlueprintPlacement(t.x, t.y, facId);
      if (!chk.ok) continue;
      const [fx, fy] = this.engine.getFootprintCenter(t.x, t.y, def);
      let bonus = 0;
      if (resortBiome) {
        const wc = chk.waterCount || 0;
        const total = fw * fh;
        bonus = chk.biomeTier === 'prime' ? -34 : -18;
        if (resortBiome === 'ocean' || resortBiome === 'river') {
          if (wc > 0 && wc < total) bonus -= 4;
          else if (wc === total) bonus -= 2;
        } else if (resortBiome === 'forest' && t.terrain === 'hill') {
          bonus -= 4;
        }
      } else if (prefersLake) {
        const wc = chk.waterCount || 0;
        const total = fw * fh;
        // 完整 2×2 湖泊最优先，其次半湖半岸，其次临水陆地，再次普通陆地
        bonus = wc === total ? -26 : wc > 0 ? -14 : chk.waterfrontBonus ? -4 : 6;
      } else {
        bonus = this.engine.isAdjacentToRoad(t.x, t.y, fw, fh) ? 0 : 8;
      }
      const d = Math.hypot(fx - cx, fy - cy) + bonus;
      if (d < bestScore) {
        bestScore = d;
        best = { x: t.x, y: t.y };
      }
    }
    return best || { x: Math.round(cx), y: Math.round(cy) };
  }

  selectTool(toolName) {
    this.sound.playClick();
    if (toolName === 'bulldoze') {
      this.openBuildPanel('bulldoze');
    } else if (toolName === 'inspect') {
      this.closeBuildPanel(true);
    } else {
      this.tool = toolName;
    }
  }

  // ============ 道路/高速/轨交走廊（直线 + 曲线折弯 + 标高 + 跨河桥预览 ✓ / ✕） ============

  _computeRoadCorridor(start, end, mode = this.networkToolMode) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const cells = [];

    if (mode === 'curve' && dx !== 0 && dy !== 0) {
      // 天际线式曲线折弯：沿先起手主轴推进至拐点再柔和折入终点，形成规整 90° 弯道/跨河引桥！
      const stepX = dx > 0 ? 1 : -1;
      const stepY = dy > 0 ? 1 : -1;
      if (this._ptr.curveHoriz) {
        for (let x = start.x; x !== end.x + stepX; x += stepX) {
          if (x >= 0 && x < MAX_GRID_SIZE) cells.push({ x, y: start.y });
        }
        for (let y = start.y + stepY; y !== end.y + stepY; y += stepY) {
          if (y >= 0 && y < MAX_GRID_SIZE) cells.push({ x: end.x, y });
        }
      } else {
        for (let y = start.y; y !== end.y + stepY; y += stepY) {
          if (y >= 0 && y < MAX_GRID_SIZE) cells.push({ x: start.x, y });
        }
        for (let x = start.x + stepX; x !== end.x + stepX; x += stepX) {
          if (x >= 0 && x < MAX_GRID_SIZE) cells.push({ x, y: end.y });
        }
      }
      return cells;
    }

    if (Math.abs(dx) >= Math.abs(dy)) {
      const step = dx >= 0 ? 1 : -1;
      for (let x = start.x; x !== end.x + step; x += step) {
        if (x >= 0 && x < MAX_GRID_SIZE) cells.push({ x, y: start.y });
      }
    } else {
      const step = dy >= 0 ? 1 : -1;
      for (let y = start.y; y !== end.y + step; y += step) {
        if (y >= 0 && y < MAX_GRID_SIZE) cells.push({ x: start.x, y });
      }
    }
    return cells;
  }

  confirmPendingRoad() {
    if (!this.pendingRoad || !this.engine) return;
    const { cells, facilityId } = this.pendingRoad;
    const res = this.engine.buildRoadLine(cells, facilityId || 'road', { elevation: this.networkElevation });
    this.pendingRoad = null;
    if (res.ok) {
      this._flushEngineEvents();
      this._syncGuidelineAfterMutation();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner('该段无法铺设或资金不足', '#F87171');
    }
  }

  cancelPendingRoad() {
    this.sound.playClick();
    this.pendingRoad = null;
  }

  // ============ 蓝图建筑 3D 预览确认 ✓ / 取消 ✕（参考视频 00:20–01:08） ============

  confirmPendingPlacement() {
    if (!this.pendingPlacement || !this.engine) return;
    const { facilityId, x, y } = this.pendingPlacement;
    const chk = this.checkBlueprintPlacement(x, y, facilityId);
    if (!chk.ok) {
      this.sound.playError();
      this.vfx.addBanner(chk.reason || '请拖至绿色可建地块', '#F87171');
      return;
    }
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

  // ============ 视图、速度、昼夜与相机控制 ============

  cycleOverlay() {
    this.sound.playClick();
    const idx = OVERLAY_MODES.findIndex((o) => o.id === this.overlayMode);
    this.overlayMode = OVERLAY_MODES[(idx + 1) % OVERLAY_MODES.length].id;
  }

  cycleSpeed() {
    this.sound.playClick();
    const eng = this.activeEngine;
    if (!eng) return;
    const seq = [1, 2, 3, 0];
    const next = seq[(seq.indexOf(eng.speed) + 1) % seq.length];
    eng.setSpeed(next);
  }

  cycleLighting() {
    this.sound.playClick();
    const eng = this.activeEngine;
    if (!eng) return;
    eng.cycleLighting();
    this.persistSave();
  }

  _getCameraPanBounds() {
    const z = Math.max(MIN_ZOOM, this.camera.zoom);
    const maxSpanX = MAX_GRID_SIZE * ISO_TW * 1.05 * z;
    const maxSpanY = MAX_GRID_SIZE * ISO_TH * 1.15 * z;
    return {
      minX: -maxSpanX,
      maxX: maxSpanX,
      minY: -maxSpanY,
      maxY: maxSpanY,
    };
  }

  _syncPanFromTarget() {
    const vp = this.renderer.getViewport(this.H, this.W);
    const tw = ISO_TW * this.camera.zoom;
    const th = ISO_TH * this.camera.zoom;
    const targetScreenY = this.isLandscape ? this.H * 0.44 : this.H * 0.42;
    const gx = this.camera.targetX ?? 24;
    const gy = this.camera.targetY ?? 24;
    this.camera.panX = -(gx - gy) * tw;
    this.camera.panY = targetScreenY - vp.cy - (gx + gy - (MAX_GRID_SIZE - 1)) * th;
  }

  _panByScreenDelta(dx, dy) {
    if (this.renderMode === '3d' && this.scene3d && this.scene3d.ready) {
      const vecs = this.scene3d.getGroundPanVectors(this.camera);
      const scale = 0.022 / Math.max(0.24, this.camera.zoom);
      this.camera.targetX = clamp((this.camera.targetX ?? 24) - dx * vecs.rightX * scale - dy * vecs.downX * scale, -2, MAX_GRID_SIZE + 1);
      this.camera.targetY = clamp((this.camera.targetY ?? 24) - dx * vecs.rightZ * scale - dy * vecs.downZ * scale, -2, MAX_GRID_SIZE + 1);
      this._syncPanFromTarget();
      this._clampCamera();
      return;
    }
    this.camera.panX += dx;
    this.camera.panY += dy;
    this._clampCamera();
    const f = this.renderer._isoScreenToGridFloat(this.W * 0.5, this.H * 0.45, this.camera, this.H, this.W);
    this.camera.targetX = clamp(f.x, -2, MAX_GRID_SIZE + 1);
    this.camera.targetY = clamp(f.y, -2, MAX_GRID_SIZE + 1);
  }

  _clampCamera() {
    const pb = this._getCameraPanBounds();
    this.camera.panX = clamp(this.camera.panX, pb.minX, pb.maxX);
    this.camera.panY = clamp(this.camera.panY, pb.minY, pb.maxY);
    this.camera.targetX = clamp(this.camera.targetX ?? 24, -2, MAX_GRID_SIZE + 1);
    this.camera.targetY = clamp(this.camera.targetY ?? 24, -2, MAX_GRID_SIZE + 1);
  }

  panToTile(gx, gy, { targetZoom = null } = {}) {
    if (targetZoom !== null) {
      this.camera.zoom = clamp(targetZoom, MIN_ZOOM, MAX_ZOOM);
    }
    this.camera.targetX = clamp(gx, -2, MAX_GRID_SIZE + 1);
    this.camera.targetY = clamp(gy, -2, MAX_GRID_SIZE + 1);
    this._syncPanFromTarget();
    this._camVel = { x: 0, y: 0 };
    this._clampCamera();
  }

  // 一键全览整个城市（在「已解锁城区全览」与「48×48 全版图宏览」间智能切换！）
  fitCity(forceMacro = null) {
    this.sound.playClick();
    const eng = this.activeEngine;
    if (!eng) return;
    const macro = forceMacro !== null ? !!forceMacro : this._fitMacroToggle;
    this._fitMacroToggle = !macro;

    const b = macro
      ? { minX: 0, minY: 0, maxX: MAX_GRID_SIZE - 1, maxY: MAX_GRID_SIZE - 1 }
      : eng.getUnlockedBounds();
    const cx = (b.minX + b.maxX) * 0.5;
    const cy = (b.minY + b.maxY) * 0.5;
    const spanTiles = Math.max(12, b.maxX - b.minX + 1 + (b.maxY - b.minY + 1));
    const availW = this.W * (this.isLandscape ? 0.78 : 0.9);
    const availH = this.H * (this.isLandscape ? 0.7 : 0.68);
    const zW = availW / (spanTiles * ISO_TW * 1.05);
    const zH = availH / (spanTiles * ISO_TH * 1.12);
    const targetZoom = clamp(Math.min(zW, zH), MIN_ZOOM, 1.15);
    this.panToTile(cx, cy, { targetZoom });
  }

  zoomBy(delta) {
    this.camera.zoom = clamp(this.camera.zoom + delta, MIN_ZOOM, MAX_ZOOM);
    this._clampCamera();
  }

  onPinch(ratio) {
    if (this.screen !== 'playing' || this.overlay) return;
    this.camera.zoom = clamp(this.camera.zoom * ratio, MIN_ZOOM, MAX_ZOOM);
    this._clampCamera();
  }

  resetCamera() {
    const eng = this.activeEngine;
    const [hx, hy] = eng ? eng.stats.cityHallPos : [CORE_OFFSET + 7, CORE_OFFSET + 6];
    this.camera.yaw = Math.PI / 4;
    this.camera.pitch = 0.76;
    this.panToTile(hx, hy + 0.8, { targetZoom: this.isLandscape ? 0.88 : 1.02 });
  }

  // ============ 市政法令、税率、债券、任务、事件与建筑操作 ============

  setTaxRate(rate) {
    this.sound.playClick();
    this.engine.setTaxRate(rate);
    this._flushEngineEvents();
    this.persistSave();
  }

  togglePolicy(id) {
    const res = this.engine.togglePolicy(id);
    if (res.ok) {
      this.sound.playClick();
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '暂不可启用', '#F87171');
    }
  }

  issueBond() {
    const res = this.engine.issueBond();
    if (res.ok) {
      this.sound.playCoin();
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '无法发行债券', '#F87171');
    }
  }

  claimQuest(id) {
    const res = this.engine.claimQuest(id);
    if (res.ok) {
      this.sound.playFanfare();
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
    }
  }

  resolveEvent(choice) {
    const res = this.engine.resolveEvent(choice);
    if (res.ok) {
      this.sound.playCoin();
      this.overlay = null;
      this._flushEngineEvents();
      this.persistSave();
    }
  }

  upgradeSelected() {
    if (!this.selectedTile || !this.engine) return;
    const res = this.engine.upgradeBuilding(this.selectedTile.x, this.selectedTile.y);
    if (res.ok) {
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '无法升级', '#F87171');
    }
  }

  setSelectedTrackElevation(elevation) {
    if (!this.selectedTile || !this.engine) return;
    const res = this.engine.setTrackElevation(this.selectedTile.x, this.selectedTile.y, elevation);
    if (res.ok) {
      this._flushEngineEvents();
      this.persistSave();
      const lbl = res.elevation > 0 ? '+10m 高架桥' : res.elevation < 0 ? '-10m 地下隧道' : '0m 地面线';
      this.vfx.addBanner(`🚆 轨道已改建为 ${lbl}`, '#38BDF8');
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '无法切换标高', '#F87171');
    }
  }

  bulldozeSelected() {
    if (!this.selectedTile || !this.engine) return;
    const res = this.engine.bulldoze(this.selectedTile.x, this.selectedTile.y);
    if (res.ok) {
      this.selectedTile = null;
      this._flushEngineEvents();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner(res.reason || '不可拆除', '#F87171');
    }
  }

  _flushEngineEvents() {
    if (!this.engine) return;
    const evs = this.engine.drainEvents();
    const proj = (gx, gy) => this.renderer.gridToScreen(gx, gy, this.camera, this.H);
    this.vfx.handleEvents(evs, proj);
    this.sound.handleEvents(evs);
  }

  // ============ 统一指针输入处理 ============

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

  _inMapViewport(y, x = null) {
    if (this.visitingShowcase) return y >= 54 && y <= this.H - 12;
    if (this.isLandscape) {
      const bottomReserve = this.selectedExpansion
        ? 182
        : this.buildPanel && this.buildPanel !== 'bulldoze'
          ? 162
          : 72;
      if (y < 52 || y > this.H - bottomReserve) return false;
      if (x !== null && this._hitMinimap(x, y)) return false;
      return true;
    }
    const bottomReserve = this.selectedExpansion
      ? 176
      : this.buildPanel === 'expand'
        ? 152
        : this.buildPanel && this.buildPanel !== 'services_menu' && this.buildPanel !== 'bulldoze'
          ? 160
          : this.buildPanel === 'bulldoze'
            ? 76
            : 12;
    return y >= 56 && y <= this.H - bottomReserve;
  }

  _hitMinimap(x, y) {
    const mm = this.renderer.minimapRect;
    if (!mm) return false;
    return x >= mm.x && x <= mm.x + mm.w && y >= mm.y && y <= mm.y + mm.h;
  }

  _panFromMinimap(x, y) {
    const mm = this.renderer.minimapRect;
    if (!mm) return false;
    const dx = (x - mm.cx) / mm.tw;
    const dy = (y - mm.cy) / mm.th + (MAX_GRID_SIZE - 1);
    const gx = clamp((dx + dy) * 0.5, 0, MAX_GRID_SIZE - 1);
    const gy = clamp((dy - dx) * 0.5, 0, MAX_GRID_SIZE - 1);
    this.panToTile(gx, gy);
    return true;
  }

  _applyMapTap(gx, gy) {
    if (this.visitingShowcase) {
      const sc = this.showcaseEngine;
      if (!sc) return;
      const root = sc.resolveBuildingTile(gx, gy);
      if (root && root.building) {
        this.selectedTile = { x: root.x, y: root.y };
        this.sound.playClick();
      } else {
        this.selectedTile = null;
      }
      return;
    }
    if (!this.engine) return;

    if (this.buildPanel === 'services_menu') {
      this.buildPanel = null;
      return;
    }

    if (this.buildPanel === 'expand') {
      const tile = this.engine.tileAt(gx, gy);
      if (tile && !tile.unlocked) {
        this.selectExpansionSector(tile.sectorX, tile.sectorY, { focus: false });
      } else {
        this.selectedExpansion = null;
      }
      return;
    }

    if (this.buildPanel === 'bulldoze' || this.tool === 'bulldoze') {
      const res = this.engine.bulldoze(gx, gy);
      if (res.ok) {
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
      }
      return;
    }

    if (this.isRoadDrawingTool()) {
      // 单点模式：在目标处形成 1 格红旗待确认道路（若恰好落在引导线起点则智能预铺引导走廊，一触即爽！）
      const targets = this.guideline.active && this.guideline.currentStep?.id === 'road' ? this.guideline.getTargetTiles(this.engine) : [];
      const hitGuide = targets.some((pt) => pt.x === gx && pt.y === gy);
      if (hitGuide && targets.length >= 2) {
        const s = targets[0];
        const e = targets[targets.length - 1];
        this.pendingRoad = {
          start: s,
          end: e,
          cells: this._computeRoadCorridor(s, e),
          facilityId: this.selectedFacility || 'road',
          dragging: false,
        };
      } else {
        this.pendingRoad = {
          start: { x: gx, y: gy },
          end: { x: gx, y: gy },
          cells: [{ x: gx, y: gy }],
          facilityId: this.selectedFacility || 'road',
          dragging: false,
        };
      }
      this.sound.playClick();
      return;
    }

    if (this.buildPanel && this.tool === 'build') {
      if (this.pendingPlacement) {
        const [pw, ph] = getFacilityFootprint(this.pendingPlacement.facilityId);
        const insidePending =
          gx >= this.pendingPlacement.x &&
          gx < this.pendingPlacement.x + pw &&
          gy >= this.pendingPlacement.y &&
          gy < this.pendingPlacement.y + ph;
        if (insidePending) {
          this.confirmPendingPlacement();
        } else {
          this.pendingPlacement.x = gx;
          this.pendingPlacement.y = gy;
          this.sound.playClick();
        }
      } else if (this.selectedFacility) {
        this.pendingPlacement = { facilityId: this.selectedFacility, x: gx, y: gy, dragging: false };
        this.sound.playClick();
      }
      return;
    }

    // 自由浏览模式：点击边界外未解锁领土直接唤起扩建确认卡；点击建筑（含 2×2 大建筑任意一格）弹出轻巧检视卡片
    const tile = this.engine.tileAt(gx, gy);
    if (tile && !tile.unlocked) {
      if (!this.guideline.active) {
        this.selectExpansionSector(tile.sectorX, tile.sectorY, { focus: false });
      }
      return;
    }
    this.selectedExpansion = null;
    const root = this.engine.resolveBuildingTile(gx, gy);
    if (root && root.building) {
      this.selectedTile = { x: root.x, y: root.y };
      this.sound.playClick();
    } else {
      this.selectedTile = null;
    }
  }

  onPointer(type, x, y) {
    if (type === 'hover') {
      if (this.screen === 'playing' && !this.overlay && !this.visitingShowcase && this._inMapViewport(y, x)) {
        this.hoverTile = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
      } else {
        this.hoverTile = null;
      }
      return;
    }

    if (type === 'down') {
      this.sound.unlock();
      this._camVel = { x: 0, y: 0 };

      // 章节 01 过场卡轻触任意处立即进入
      if (this.screen === 'playing' && this.guideline.isIntro) {
        this.guideline.dismissIntro();
        this.sound.playClick();
        return;
      }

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

      // 战术小地图支持直接点击或拖动快速飞跃 48×48 任意区域！
      if (this.screen === 'playing' && !this.overlay && this._hitMinimap(x, y)) {
        this._ptr.down = true;
        this._ptr.onButton = false;
        this._ptr.draggingMinimap = true;
        this._panFromMinimap(x, y);
        return;
      }

      if (this.overlay) {
        this._ptr.down = true;
        this._ptr.onButton = true;
        this._ptr.cardDragFac = null;
        return;
      }

      if (this.buildPanel === 'services_menu') {
        this.buildPanel = null;
        this._ptr.down = true;
        this._ptr.onButton = true;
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
      this._ptr.draggingRoad = false;
      this._ptr.draggingMinimap = false;
      this._ptr.repositioningPending = false;
      this._ptr.traySwiping = false;

      if (this.screen === 'battle' && this.battle && !this.battleResult && y > 58 && y < this.H - 96) {
        const cell = battleScreenToGrid(this.renderer, x, y, this.battleCam, this.H, this.W);
        this.hoverTile = cell;
        return;
      }
      if (this.screen === 'playing' && !this.visitingShowcase && this._inMapViewport(y, x)) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
        this.hoverTile = cell;

        if (this.pendingPlacement && cell) {
          const [pw, ph] = getFacilityFootprint(this.pendingPlacement.facilityId);
          if (
            cell.x >= this.pendingPlacement.x - 1 &&
            cell.x <= this.pendingPlacement.x + pw &&
            cell.y >= this.pendingPlacement.y - 1 &&
            cell.y <= this.pendingPlacement.y + ph
          ) {
            this._ptr.repositioningPending = true;
            this.pendingPlacement.dragging = true;
            this._ptr.pendingDragOffX = clamp(cell.x - this.pendingPlacement.x, 0, pw - 1);
            this._ptr.pendingDragOffY = clamp(cell.y - this.pendingPlacement.y, 0, ph - 1);
            return;
          }
        }

        // 道路/高速/轨交规划模式：按下并拖动拉出直线或曲线走廊！
        if (this.isRoadDrawingTool() && cell) {
          this._ptr.draggingRoad = true;
          this._ptr.curveHoriz = true;
          this.pendingRoad = {
            start: { x: cell.x, y: cell.y },
            end: { x: cell.x, y: cell.y },
            cells: [{ x: cell.x, y: cell.y }],
            facilityId: this.selectedFacility || 'road',
            dragging: true,
          };
          return;
        }
      }
      return;
    }

    if (type === 'move') {
      if (this.screen === 'battle' && this._ptr.down && !this._ptr.onButton) {
        const dist = Math.hypot(x - this._ptr.startX, y - this._ptr.startY);
        if (dist > 8) this._ptr.panning = true;
        if (this._ptr.panning) {
          this.battleCam.panX += x - this._ptr.lastX;
          this.battleCam.panY += y - this._ptr.lastY;
        }
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        return;
      }
      if (!this._ptr.down || this.screen !== 'playing' || this.overlay) return;

      if (this._ptr.draggingMinimap) {
        this._panFromMinimap(x, y);
        return;
      }

      // 底部蓝图托盘：支持水平滑动翻页，或向上拖卡直接将 3D 绿/红蓝图盒拖到地图！
      if (this._ptr.onButton && !this.visitingShowcase) {
        const dxTot = x - this._ptr.startX;
        const dyTot = y - this._ptr.startY;
        const inTrayY = this._ptr.startY >= this.H - 168 && this._ptr.startY <= this.H - 52;
        if (inTrayY && !this._ptr.traySwiping && Math.abs(dxTot) > 30 && Math.abs(dxTot) > Math.abs(dyTot) * 1.35) {
          this._ptr.traySwiping = true;
          this.scrollTray(dxTot < 0 ? 2 : -2);
          this._ptr.lastX = x;
          this._ptr.lastY = y;
          return;
        }
        if (this._ptr.cardDragFac && !this._ptr.traySwiping && Math.hypot(dxTot, dyTot) > 14 && y < this.H - 130) {
          const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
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
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
        if (cell) {
          const [pw, ph] = getFacilityFootprint(this.pendingPlacement.facilityId);
          this.pendingPlacement.x = clamp(cell.x - (this._ptr.pendingDragOffX || 0), 0, MAX_GRID_SIZE - pw);
          this.pendingPlacement.y = clamp(cell.y - (this._ptr.pendingDragOffY || 0), 0, MAX_GRID_SIZE - ph);
          this.hoverTile = cell;
        }
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        return;
      }

      if (this._ptr.draggingRoad && this.pendingRoad) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
        if (cell) {
          this.hoverTile = cell;
          const ddx = Math.abs(cell.x - this.pendingRoad.start.x);
          const ddy = Math.abs(cell.y - this.pendingRoad.start.y);
          if (this.pendingRoad.cells.length <= 2 && ddx + ddy >= 1) {
            this._ptr.curveHoriz = ddx >= ddy;
          }
          const cells = this._computeRoadCorridor(this.pendingRoad.start, cell);
          this.pendingRoad.end = cells[cells.length - 1];
          this.pendingRoad.cells = cells;
        }
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        return;
      }

      const dist = Math.hypot(x - this._ptr.startX, y - this._ptr.startY);
      if (dist > 8) this._ptr.panning = true;
      if (this._ptr.panning) {
        const dx = x - this._ptr.lastX;
        const dy = y - this._ptr.lastY;
        this._panByScreenDelta(dx, dy);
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
      const wasRoad = this._ptr.draggingRoad;
      const wasMini = this._ptr.draggingMinimap;
      const wasRepos = this._ptr.repositioningPending;
      const moveDist = Math.hypot(x - this._ptr.startX, y - this._ptr.startY);

      this._ptr.down = false;
      this._ptr.onButton = false;
      this._ptr.cardDragFac = null;
      this._ptr.panning = false;
      this._ptr.draggingRoad = false;
      this._ptr.draggingMinimap = false;
      this._ptr.repositioningPending = false;
      this._ptr.traySwiping = false;

      if (wasMini) return;

      if (this.pendingPlacement && this.pendingPlacement.dragging) {
        this.pendingPlacement.dragging = false;
        return;
      }

      if (wasRoad && this.pendingRoad) {
        this.pendingRoad.dragging = false;
        if (moveDist < 10 && this.pendingRoad.cells.length === 1) {
          this._applyMapTap(this.pendingRoad.start.x, this.pendingRoad.start.y);
        }
        return;
      }

      if (!wasDown || onBtn || wasPan || wasRepos) return;
      if (this.screen === 'battle' && this.battle && !this.battle.isReplay && !this.battleResult && y > 58 && y < this.H - 96) {
        const cell = battleScreenToGrid(this.renderer, x, y, this.battleCam, this.H, this.W);
        if (cell) {
          if (this.battle.mode === 'defense') {
            const dep = this.battle.deployDefender(this.battleSelectedUnit, cell.x, cell.y);
            if (dep.ok) {
              this.sound.playBuild('service');
              if ((this.battle.garrisonRemaining[this.battleSelectedUnit] || 0) <= 0) {
                const nextU = TACTICAL_UNIT_IDS.find((id) => (this.battle.garrisonRemaining[id] || 0) > 0);
                if (nextU) this.battleSelectedUnit = nextU;
              }
            } else {
              this.sound.playError();
              this.vfx.addBanner(dep.reason || '无法在此增援', '#F87171');
            }
          } else {
            const dep = this.battle.deploy(this.battleSelectedUnit, cell.x, cell.y);
            if (dep.ok) {
              this.sound.playBuild('road');
              if ((this.battle.remainingArmy[this.battleSelectedUnit] || 0) <= 0) {
                const nextU = TACTICAL_UNIT_IDS.find((id) => (this.battle.remainingArmy[id] || 0) > 0);
                if (nextU) this.battleSelectedUnit = nextU;
              }
            } else {
              this.sound.playError();
              this.vfx.addBanner(dep.reason || '无法在此部署', '#F87171');
            }
          }
        }
        return;
      }
      if (this.screen === 'playing' && !this.overlay && this._inMapViewport(y, x)) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
        if (cell) this._applyMapTap(cell.x, cell.y);
      }
    }
  }

  onWheel(deltaY) {
    if (this.screen === 'battle' && this.battle && !this.battleResult) {
      const nextZ = clamp(this.battleCam.zoom + (deltaY < 0 ? 0.08 : -0.08), 0.38, 1.45);
      const ratio = nextZ / Math.max(0.1, this.battleCam.zoom);
      this.battleCam.panX *= ratio;
      this.battleCam.panY *= ratio;
      this.battleCam.zoom = nextZ;
      return;
    }
    if (this.screen !== 'playing' || this.overlay) return;
    this.zoomBy(deltaY < 0 ? 0.08 : -0.08);
  }

  onKey(code, isDown) {
    if (!isDown || this.screen !== 'playing') return;
    if (code === 'Escape') {
      if (this.overlay) this.closeOverlay();
      else if (this.visitingShowcase && this.selectedTile) this.selectedTile = null;
      else if (this.visitingShowcase) this.exitShowcase();
      else if (this.selectedExpansion) this.cancelLandExpansion();
      else if (this.pendingPlacement) this.cancelPendingPlacement();
      else if (this.pendingRoad) this.cancelPendingRoad();
      else if (this.buildPanel) this.closeBuildPanel();
      else this.openOverlay('menu');
      return;
    }
    if (this.overlay) return;
    if (code === 'KeyB') {
      this.openBlueprintGuide();
      return;
    }
    const panStep = 28;
    if (code === 'ArrowUp' || code === 'KeyW') this._panByScreenDelta(0, panStep);
    if (code === 'ArrowDown' || code === 'KeyS') this._panByScreenDelta(0, -panStep);
    if (code === 'ArrowLeft' || code === 'KeyA') this._panByScreenDelta(panStep, 0);
    if (code === 'ArrowRight' || code === 'KeyD') this._panByScreenDelta(-panStep, 0);
    if (code === 'KeyQ') this.orbitBy(-0.18, 0);
    if (code === 'KeyE') this.orbitBy(0.18, 0);
    if (code === 'KeyR') this.orbitBy(0, -0.1);
    if (code === 'KeyT') this.orbitBy(0, 0.1);
    if (code === 'KeyV') this.toggleRenderMode();
    if (code === 'Equal' || code === 'NumpadAdd') this.zoomBy(0.12);
    if (code === 'Minus' || code === 'NumpadSubtract') this.zoomBy(-0.12);
    if (code === 'Space') this.cycleSpeed();
    if (code === 'KeyF') this.fitCity();
    if (code === 'KeyI') this.toggleInfoPanel();
    if (code === 'KeyM') this.toggleMinimap();
    if (code === 'PageUp') this.adjustElevation(1);
    if (code === 'PageDown') this.adjustElevation(-1);
  }

  // ============ 主循环 ============

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = 0;
    this._loopErrCount = 0;
    const loop = (ts) => {
      if (!this.running) return;
      const dt = this.lastTime ? Math.min(0.05, Math.max(0.001, (ts - this.lastTime) / 1000)) : 1 / 60;
      this.lastTime = ts;
      try {
        this.tick(dt);
        this.draw();
        this._loopErrCount = 0;
      } catch (err) {
        this._loopErrCount = (this._loopErrCount || 0) + 1;
        if (this._loopErrCount <= 3 && typeof console !== 'undefined' && console.error) {
          console.error('[PocketMayor] Frame error recovered:', err);
        }
      }
      if (this.running) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  tick(dt) {
    this._lastDt = dt;
    this.vfx.step(dt);

    // 相机惯性滑动阻尼
    if (!this._ptr.down && (Math.abs(this._camVel.x) > 1 || Math.abs(this._camVel.y) > 1)) {
      this._panByScreenDelta(this._camVel.x * dt, this._camVel.y * dt);
      const decay = Math.pow(0.04, dt);
      this._camVel.x *= decay;
      this._camVel.y *= decay;
    }

    const eng = this.activeEngine;
    if (this.screen === 'battle' && this.battle) {
      if (this.battle.phase !== 'finished') {
        this.battle.step(dt);
        if (this.battle.events && this.battle.events.length) {
          for (const ev of this.battle.events) {
            if (ev.type === 'power_brownout') {
              this.sound.playUpgrade();
              this.vfx.addBanner(
                this.battle.mode === 'defense'
                  ? '⚠ 我方电网受损瘫痪！防御塔射速下降 -35%！'
                  : '⚡ 敌方电网瘫痪！警局/聚变防线射速骤降 -35%！',
                '#F59E0B'
              );
            } else if (ev.type === 'bldg_down' && ev.isHall) {
              this.sound.playFanfare();
              this.vfx.addBanner(
                this.battle.mode === 'defense' ? '🚨 市政厅指挥中枢已被突破！' : '🏛 敌方市政指挥中枢已攻克！',
                '#F43F5E'
              );
            }
          }
          this.battle.events.length = 0;
        }
      }
      if (this.battle.phase === 'finished' && !this.battleResult) {
        this._finalizeBattleIfReady();
      }
      return;
    }
    if (this.screen === 'playing' && eng) {
      if (!this.overlay) {
        eng.step(dt);
        if (!this.visitingShowcase) {
          this._flushEngineEvents();
          const gRes = this.guideline.step(dt, this.engine);
          if (gRes && gRes.advanced) this.sound.playStepComplete();
        }
      }
      // 顶部 HUD 数字顺滑缓动
      const k = 1 - Math.exp(-dt * 9);
      this.displayCash += (eng.cash - this.displayCash) * k;
      this.displayPop += (eng.stats.population - this.displayPop) * k;
      this.displayBills += ((eng.cityBills || 50) - this.displayBills) * k;

      if (!this.visitingShowcase) {
        this._saveTimer += dt;
        if (this._saveTimer >= 6) {
          this._saveTimer = 0;
          this.persistSave();
        }
      }
    }
  }

  draw() {
    if (!this.ctx) return;
    let use3D = this.renderMode === '3d' && !!(this.scene3d && this.scene3d.ready);
    if (use3D && this.screen === 'playing') {
      this.scene3d.render(this, this._lastDt || 1 / 60);
    }
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.bw / this.W, 0, 0, this.bh / this.H, 0, 0);
    if (use3D && this.screen === 'playing') {
      if (this._blit3dTo2d && this.glCanvas) {
        try {
          const sw = this.glCanvas.width || this.bw;
          const sh = this.glCanvas.height || this.bh;
          ctx.clearRect(0, 0, this.W, this.H);
          ctx.drawImage(this.glCanvas, 0, 0, sw, sh, 0, 0, this.W, this.H);
        } catch (err) {
          use3D = false;
          this.setRenderMode('2d', { persist: false, silent: true });
        }
      } else {
        ctx.clearRect(0, 0, this.W, this.H);
      }
    }
    this.renderer.render(ctx, this, this.H, this.W);
    ctx.restore();
    if (this._compositeHud && this.scene3d && this.scene3d.ready) {
      this.scene3d.compositeHud(!use3D);
    }
  }
}
