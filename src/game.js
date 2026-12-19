// 《理想之城 · POCKET MAYOR》主游戏控制器（1:1 复刻参考视频核心 UX：直进地图、红旗拖路确认、全屏蓝图建造、拖卡 3D 绿/红盒确认、水电实时管网、任务飞钞领奖与 Lv.36 示范大都会观摩）
import {
  LOGICAL_W,
  DEFAULT_ZOOM,
  OVERLAY_MODES,
  FACILITIES,
  FACILITY_MAP,
  BASE_GRID_SIZE,
  MAX_GRID_SIZE,
  ISO_TW,
  ISO_TH,
} from './config.js';
import { KNOWLEDGE_QUIZZES } from './knowledge.js';
import { CityEngine, createDefaultSave, normalizeSave } from './engine.js';
import { GuidelineController, createShowcaseCity } from './tutorial.js';
import { VFXSystem } from './vfx.js';
import { SoundEngine } from './audio.js';
import { AssetStore } from './assets.js';
import { Renderer } from './renderer.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// 面板名 -> 可建建筑 ID 列表（全 29 项可建市政设施 100% 覆盖；市政厅开局已自带且唯一，故不占位地标建造栏）
export const PANEL_FACILITIES = {
  road: ['road', 'avenue', 'bus_stop'],
  zones: ['residential', 'villa', 'commercial', 'industrial'],
  power: ['wind_turbine', 'substation', 'power_plant', 'solar_plant', 'fusion_dome'],
  water: ['water_tower', 'water_pump', 'water_plant'],
  services: ['fire_station', 'police_station', 'school', 'hospital', 'university'],
  leisure: ['park', 'plaza', 'water_park', 'sports_arena', 'stadium'],
  landmarks: ['aquarium', 'grand_hotel', 'central_park', 'tower'],
};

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
    this.assets = new AssetStore(platform);
    this.assets.loadAll();

    this.screen = 'playing'; // playing | home（默认直接进入阳光地图 + 章节01，与参考视频完全一致）
    this.overlay = null; // null | visit_confirm | policy | quests | event | menu | rules | almanac

    // 《市长法典》规则手册与《城市百科》知识问答 UI 状态
    this.rulesTab = 'core'; // core | rci | synergy | infra | finance
    this.almanacTab = 'cards'; // cards | quiz
    this.almanacCat = 'all'; // all | roads | zones | utilities | services | leisure | landmarks
    this.almanacCardId = 'residential';
    this.quizIndex = 0;
    this.quizFeedback = null; // { correct, explain, reward } | null

    this.engine = null;
    this.showcaseEngine = null;
    this.visitingShowcase = false;
    this.guideline = new GuidelineController();
    this.vfx = new VFXSystem();
    this.renderer = new Renderer(this.assets);

    // 核心建造面板状态（彻底移除常驻黑底 Dock！）
    // null | 'road' | 'zones' | 'services_menu' | 'power' | 'water' | 'services' | 'leisure' | 'landmarks' | 'bulldoze' | 'expand'
    this.buildPanel = null;
    this.trayOffset = 0;
    this.tool = 'inspect'; // inspect | build | bulldoze
    this.activeCategory = 'roads';
    this.selectedFacility = 'road';
    this.overlayMode = 'normal'; // normal | power | water | services | happiness
    this.selectedTile = null; // { x, y }
    this.selectedExpansion = null; // { sx, sy }
    this.hoverTile = null; // { x, y }

    // 3D 蓝图待确认建筑预览（支持从托盘拖出 / 地图任意拖动微调 + 浮动 ✓/✕ 确认）
    this.pendingPlacement = null; // { facilityId, x, y, dragging }
    // 道路走廊拖拽预览（红旗起止标 + 轴向直线吸附 + 浮动 ✓/✕ 确认）
    this.pendingRoad = null; // { start: {x,y}, end: {x,y}, cells: [{x,y}], facilityId, dragging }

    // 顶部 HUD 平滑数字滚动
    this.displayCash = 0;
    this.displayPop = 0;
    this.displayBills = 50;

    // 相机平移、惯性与双指缩放
    this.camera = { panX: 44, panY: 54, zoom: 1.08 };
    this._camVel = { x: 0, y: 0 };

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
      repositioningPending: false,
      traySwiping: false,
    };

    this.lastTime = 0;
    this.running = false;
    this._saveTimer = 0;

    this.resize();
    this._bootstrapInitialSession();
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
    return this.buildPanel === 'road' && !!FACILITY_MAP[this.selectedFacility]?.isRoad;
  }

  // 全屏蓝图模式：进入住宅/水电/服务/公园/地标或公交站建造抽屉时自动切换清爽冷蓝建筑规划视图
  getActiveBlueprintMode() {
    if (this.visitingShowcase) return 'normal';
    if (this.overlayMode !== 'normal') return this.overlayMode;
    if (this.buildPanel === 'power') return 'power';
    if (this.buildPanel === 'water') return 'water';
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
        if (def.powerGen) return 'power';
        if (def.waterGen) return 'water';
        return 'zone';
      }
    }
    return 'normal';
  }

  // 蓝图建造时的临路校验（绿盒=可建，红盒=阻挡或未紧邻道路，完全匹配参考视频 00:19 / 00:29 / 01:06）
  checkBlueprintPlacement(x, y, facilityId) {
    if (!this.engine) return { ok: false, reason: '引擎未就绪' };
    const base = this.engine.canBuild(x, y, facilityId);
    if (!base.ok) return base;
    const def = FACILITY_MAP[facilityId];
    if (def && def.needsRoad && !this.engine.isAdjacentToRoad(x, y)) {
      return { ok: false, reason: '需沿道路建造' };
    }
    return base;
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
    const apply = () => {
      const mapId = this.engine ? this.engine.mapId : this.save.selectedMap;
      this.showcaseEngine = createShowcaseCity(mapId);
      this.visitingShowcase = true;
      this.screen = 'playing';
      this.camera.panX = 0;
      this.camera.panY = 80;
      this.camera.zoom = 0.85;
      this._camVel = { x: 0, y: 0 };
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
    if (!this.selectedTile || !this.engine) return;
    const tile = this.engine.tileAt(this.selectedTile.x, this.selectedTile.y);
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
      this._ensureTrayShows(panelId, pick);
    }
  }

  _ensureTrayShows(panelId, facId) {
    const list = PANEL_FACILITIES[panelId] || [];
    const idx = list.indexOf(facId);
    if (idx < 0 || list.length <= 4) {
      this.trayOffset = 0;
      return;
    }
    const visible = 3;
    const maxOff = Math.max(0, list.length - visible);
    if (idx < this.trayOffset) this.trayOffset = idx;
    else if (idx >= this.trayOffset + visible) this.trayOffset = Math.min(maxOff, idx - visible + 1);
  }

  scrollTray(delta) {
    const list = PANEL_FACILITIES[this.buildPanel] || [];
    if (list.length <= 4) return;
    const visible = 3;
    const maxOff = Math.max(0, list.length - visible);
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
      this.panToTile(pick.x0 + 1.5, pick.y0 + 1.5, { targetZoom: Math.min(this.camera.zoom, 0.84) });
    } else {
      this.selectedExpansion = null;
      this.vfx.addBanner('🏆 全城 25 块领土已全部解锁！', '#FBBF24');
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
      this.panToTile(chk.def.x0 + 1.5, chk.def.y0 + 1.5, { targetZoom: Math.min(this.camera.zoom, 0.88) });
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

    if (def.isRoad) {
      this.buildPanel = 'road';
      this.pendingPlacement = null;
      this.pendingRoad = null;
      return;
    }

    this.pendingRoad = null;
    if (spawnPreview) {
      const spot = this._findBestPlacementSpot(facId);
      if (spot) {
        this.pendingPlacement = { facilityId: facId, x: spot.x, y: spot.y, dragging: false };
        const [sx, sy] = this.renderer.gridToScreen(spot.x, spot.y, this.camera, this.H);
        if (sx < 44 || sx > LOGICAL_W - 44 || sy < 110 || sy > this.H - 185) {
          this.panToTile(spot.x, spot.y);
        }
      }
    }
  }

  _findBestPlacementSpot(facId) {
    if (!this.engine) return null;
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
    // 2) 锚定当前镜头视野中心，优先在玩家眼前寻找最近的合法临路地块（支持 20×20 扩建新区！）
    const centerCell = this.renderer.screenToGrid(LOGICAL_W * 0.5, this.H * 0.42, this.camera, this.H);
    const cx = centerCell ? centerCell.x : 4.5;
    const cy = centerCell ? centerCell.y : 5.2;
    let best = null;
    let bestDist = Infinity;
    for (const t of this.engine.grid) {
      if (!this.checkBlueprintPlacement(t.x, t.y, facId).ok) continue;
      const bonus = this.engine.isAdjacentToRoad(t.x, t.y) ? 0 : 8;
      const d = Math.hypot(t.x - cx, t.y - cy) + bonus;
      if (d < bestDist) {
        bestDist = d;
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

  // ============ 道路走廊确认 ✓ / 取消 ✕（参考视频 00:08–00:13） ============

  _computeRoadCorridor(start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const cells = [];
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
    const res = this.engine.buildRoadLine(cells, facilityId || 'road');
    this.pendingRoad = null;
    if (res.ok) {
      this._flushEngineEvents();
      this._syncGuidelineAfterMutation();
      this.persistSave();
    } else {
      this.sound.playError();
      this.vfx.addBanner('该段无法铺设道路或资金不足', '#F87171');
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
    const eng = this.activeEngine;
    const b =
      eng && typeof eng.getUnlockedBounds === 'function'
        ? eng.getUnlockedBounds()
        : { maxX: BASE_GRID_SIZE - 1, maxY: BASE_GRID_SIZE - 1 };
    const extra = Math.max(0, b.maxX - (BASE_GRID_SIZE - 1)) + Math.max(0, b.maxY - (BASE_GRID_SIZE - 1));
    const z = Math.max(0.65, this.camera.zoom);
    return {
      minX: -(460 + extra * 28) * z,
      maxX: (460 + extra * 28) * z,
      minY: -(420 + extra * 28) * z,
      maxY: (340 + extra * 16) * z,
    };
  }

  _clampCamera() {
    const pb = this._getCameraPanBounds();
    this.camera.panX = clamp(this.camera.panX, pb.minX, pb.maxX);
    this.camera.panY = clamp(this.camera.panY, pb.minY, pb.maxY);
  }

  panToTile(gx, gy, { targetZoom = null } = {}) {
    if (targetZoom !== null) {
      this.camera.zoom = clamp(targetZoom, 0.48, 1.65);
    }
    const vp = this.renderer.getViewport(this.H);
    const tw = ISO_TW * this.camera.zoom;
    const th = ISO_TH * this.camera.zoom;
    this.camera.panX = -(gx - gy) * tw;
    this.camera.panY = this.H * 0.4 - vp.cy - (gx + gy - (BASE_GRID_SIZE - 1)) * th;
    this._camVel = { x: 0, y: 0 };
    this._clampCamera();
  }

  zoomBy(delta) {
    this.camera.zoom = clamp(this.camera.zoom + delta, 0.48, 1.65);
    this._clampCamera();
  }

  onPinch(ratio) {
    if (this.screen !== 'playing' || this.overlay) return;
    this.camera.zoom = clamp(this.camera.zoom * ratio, 0.48, 1.65);
    this._clampCamera();
  }

  resetCamera() {
    this.camera.panX = 44;
    this.camera.panY = 54;
    this.camera.zoom = 1.08;
    this._camVel = { x: 0, y: 0 };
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

  _inMapViewport(y) {
    if (this.visitingShowcase) return y >= 58 && y <= this.H - 12;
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

  _applyMapTap(gx, gy) {
    if (this.visitingShowcase || !this.engine) return;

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
        if (this.pendingPlacement.x === gx && this.pendingPlacement.y === gy) {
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

    // 自由浏览模式：点击边界外未解锁领土直接唤起扩建确认卡；点击建筑弹出轻巧检视卡片
    const tile = this.engine.tileAt(gx, gy);
    if (tile && !tile.unlocked) {
      if (!this.guideline.active) {
        this.selectExpansionSector(tile.sectorX, tile.sectorY, { focus: false });
      }
      return;
    }
    this.selectedExpansion = null;
    if (tile && tile.building) {
      this.selectedTile = { x: gx, y: gy };
      this.sound.playClick();
    } else {
      this.selectedTile = null;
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
      this._ptr.repositioningPending = false;
      this._ptr.traySwiping = false;

      if (this.screen === 'playing' && !this.visitingShowcase && this._inMapViewport(y)) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
        this.hoverTile = cell;

        // 拖动已存在的 3D 蓝图建筑盒自由微调位置（允许在 ±1 格宽容度内抓起，极度顺手）
        if (
          this.pendingPlacement &&
          cell &&
          Math.abs(cell.x - this.pendingPlacement.x) <= 1 &&
          Math.abs(cell.y - this.pendingPlacement.y) <= 1
        ) {
          this._ptr.repositioningPending = true;
          this.pendingPlacement.dragging = true;
          this.pendingPlacement.x = cell.x;
          this.pendingPlacement.y = cell.y;
          return;
        }

        // 道路规划模式（柏油路/林荫道）：按下并拖动拉出带红旗的直线道路走廊！
        if (this.isRoadDrawingTool() && cell) {
          this._ptr.draggingRoad = true;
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
      if (!this._ptr.down || this.screen !== 'playing' || this.overlay) return;

      // 底部蓝图托盘：支持水平滑动翻页，或向上拖卡直接将 3D 绿/红蓝图盒拖到地图！
      if (this._ptr.onButton && !this.visitingShowcase) {
        const dxTot = x - this._ptr.startX;
        const dyTot = y - this._ptr.startY;
        const inTrayY = this._ptr.startY >= this.H - 148 && this._ptr.startY <= this.H - 52;
        if (inTrayY && !this._ptr.traySwiping && Math.abs(dxTot) > 30 && Math.abs(dxTot) > Math.abs(dyTot) * 1.35) {
          this._ptr.traySwiping = true;
          this.scrollTray(dxTot < 0 ? 2 : -2);
          this._ptr.lastX = x;
          this._ptr.lastY = y;
          return;
        }
        if (this._ptr.cardDragFac && !this._ptr.traySwiping && Math.hypot(dxTot, dyTot) > 14 && y < this.H - 120) {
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

      if (this._ptr.draggingRoad && this.pendingRoad) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
        if (cell) {
          this.hoverTile = cell;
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
        this.camera.panX += dx;
        this.camera.panY += dy;
        this._clampCamera();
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
      const wasRepos = this._ptr.repositioningPending;
      const moveDist = Math.hypot(x - this._ptr.startX, y - this._ptr.startY);

      this._ptr.down = false;
      this._ptr.onButton = false;
      this._ptr.cardDragFac = null;
      this._ptr.panning = false;
      this._ptr.draggingRoad = false;
      this._ptr.repositioningPending = false;
      this._ptr.traySwiping = false;

      if (this.pendingPlacement && this.pendingPlacement.dragging) {
        this.pendingPlacement.dragging = false;
        return;
      }

      if (wasRoad && this.pendingRoad) {
        this.pendingRoad.dragging = false;
        // 如果只是轻点未拉动且正好点在引导线上，自动贴合引导线长度方便单点体验
        if (moveDist < 10 && this.pendingRoad.cells.length === 1) {
          this._applyMapTap(this.pendingRoad.start.x, this.pendingRoad.start.y);
        }
        return;
      }

      if (!wasDown || onBtn || wasPan || wasRepos) return;
      if (this.screen === 'playing' && !this.overlay && !this.visitingShowcase && this._inMapViewport(y)) {
        const cell = this.renderer.screenToGrid(x, y, this.camera, this.H);
        if (cell) this._applyMapTap(cell.x, cell.y);
      }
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
      else if (this.selectedExpansion) this.cancelLandExpansion();
      else if (this.pendingPlacement) this.cancelPendingPlacement();
      else if (this.pendingRoad) this.cancelPendingRoad();
      else if (this.buildPanel) this.closeBuildPanel();
      else if (this.overlay) this.closeOverlay();
      else this.openOverlay('menu');
      return;
    }
    if (this.overlay) return;
    const panStep = 28;
    if (code === 'ArrowUp' || code === 'KeyW') this.camera.panY += panStep;
    if (code === 'ArrowDown' || code === 'KeyS') this.camera.panY -= panStep;
    if (code === 'ArrowLeft' || code === 'KeyA') this.camera.panX += panStep;
    if (code === 'ArrowRight' || code === 'KeyD') this.camera.panX -= panStep;
    this._clampCamera();
    if (code === 'Equal' || code === 'NumpadAdd') this.zoomBy(0.12);
    if (code === 'Minus' || code === 'NumpadSubtract') this.zoomBy(-0.12);
    if (code === 'Space') this.cycleSpeed();
  }

  // ============ 主循环 ============

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = 0;
    const loop = (ts) => {
      if (!this.running) return;
      const dt = this.lastTime ? Math.min(0.05, Math.max(0.001, (ts - this.lastTime) / 1000)) : 1 / 60;
      this.lastTime = ts;
      this.tick(dt);
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  tick(dt) {
    this.vfx.step(dt);

    // 相机惯性滑动阻尼
    if (!this._ptr.down && (Math.abs(this._camVel.x) > 1 || Math.abs(this._camVel.y) > 1)) {
      this.camera.panX += this._camVel.x * dt;
      this.camera.panY += this._camVel.y * dt;
      this._clampCamera();
      const decay = Math.pow(0.04, dt);
      this._camVel.x *= decay;
      this._camVel.y *= decay;
    }

    const eng = this.activeEngine;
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
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.bw / LOGICAL_W, 0, 0, this.bh / this.H, 0, 0);
    this.renderer.render(ctx, this, this.H);
    ctx.restore();
  }
}
