// 《理想之城 · POCKET MAYOR》参考视频 1:1 全屏沉浸式 2.5D 渲染器
// 特点：无常驻黑底 Dock、高清 2.5D 建筑与人物精灵图集、红旗拖路走廊、全屏冷蓝蓝图模式、
// 天蓝建筑托盘 + 基础资源弹层、水电实时管网、飞钞领奖粒子、城市观摩弹窗与圆形天际线传送门
import {
  LOGICAL_W,
  BASE_GRID_SIZE,
  SECTOR_SIZE,
  MAX_GRID_SIZE,
  LAND_SECTORS,
  ISO_TW,
  ISO_TH,
  CATEGORIES,
  OVERLAY_MODES,
  FACILITIES,
  FACILITY_MAP,
  getFacilityFootprint,
  BUILDING_STYLES,
  MAYOR_TIERS,
  TAX_LEVELS,
  POLICIES,
  MAPS,
  GUIDELINE_REWARD,
} from './config.js';
import {
  CITY_KNOWLEDGE,
  KNOWLEDGE_ORDER,
  KNOWLEDGE_QUIZZES,
  MAYOR_RULEBOOK_TABS,
  URBAN_DISCOVERIES,
} from './knowledge.js';
import { PANEL_FACILITIES } from './game.js';
import { getTrackOverlays, getTrafficLightPoles } from './engine.js';
import { resolveBuildingSpriteKey } from './assets.js';
import {
  BLUEPRINT_DISTRICTS,
  BLUEPRINT_DISTRICT_BY_ID,
  getBlueprintZoneMap,
  analyzeCityBlueprint,
} from './blueprint.js';
import {
  ROMAN_UNITS,
  ROMAN_UNIT_MAP,
  COMMANDER_TACTICS,
  getEmpireLeague,
  getArmyCount,
  getMoraleMultiplier,
  REROLL_COST,
  computeVaultProtection,
} from './warfare.js';

const FONT = "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif";

const NO_START_PUNCT = new Set(['%', '％', '、', '，', '。', '！', '？', '：', '；', '）', '」', '』', '》', '.', ',', '!']);

function wrapLines(ctx, text, maxW, maxLines = 4) {
  const s = String(text || '');
  // 将连续 ASCII 数字/单位/字母（如 +15%、3.6、Lv.3）与紧跟禁止行首标点合并为不可拆词元
  const tokens = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\n') {
      tokens.push('\n');
      continue;
    }
    if (/[A-Za-z0-9.+\-]/.test(ch)) {
      let run = ch;
      while (i + 1 < s.length && /[A-Za-z0-9.%+\-]/.test(s[i + 1])) {
        run += s[++i];
      }
      tokens.push(run);
    } else if (NO_START_PUNCT.has(ch) && tokens.length > 0 && tokens[tokens.length - 1] !== '\n') {
      tokens[tokens.length - 1] += ch;
    } else {
      tokens.push(ch);
    }
  }

  const lines = [];
  let cur = '';
  for (const tok of tokens) {
    if (tok === '\n') {
      lines.push(cur);
      cur = '';
      if (lines.length >= maxLines) break;
      continue;
    }
    const next = cur + tok;
    if (ctx.measureText(next).width > maxW && cur.length > 0) {
      lines.push(cur);
      cur = tok.trimStart();
      if (lines.length >= maxLines) break;
    } else {
      cur = next;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function isoDiamond(ctx, cx, cy, tw, th) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - th);
  ctx.lineTo(cx + tw, cy);
  ctx.lineTo(cx, cy + th);
  ctx.lineTo(cx - tw, cy);
  ctx.closePath();
}

function isoBox(ctx, cx, cy, tw, th, h, topCol, leftCol, rightCol, strokeCol = null) {
  ctx.beginPath();
  ctx.moveTo(cx - tw, cy);
  ctx.lineTo(cx, cy + th);
  ctx.lineTo(cx, cy + th - h);
  ctx.lineTo(cx - tw, cy - h);
  ctx.closePath();
  ctx.fillStyle = leftCol;
  ctx.fill();
  if (strokeCol) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(cx + tw, cy);
  ctx.lineTo(cx, cy + th);
  ctx.lineTo(cx, cy + th - h);
  ctx.lineTo(cx + tw, cy - h);
  ctx.closePath();
  ctx.fillStyle = rightCol;
  ctx.fill();
  if (strokeCol) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(cx, cy - th - h);
  ctx.lineTo(cx + tw, cy - h);
  ctx.lineTo(cx, cy + th - h);
  ctx.lineTo(cx - tw, cy - h);
  ctx.closePath();
  ctx.fillStyle = topCol;
  ctx.fill();
  if (strokeCol) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
}

function posMod(v, m) {
  return ((v % m) + m) % m;
}

export const BRIDGE_LIFT = 8;

export function interpRoadLift(l0, l1, t) {
  const tc = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  if (l1 > l0 + 0.01) {
    // Ascending approach ramp: climbs from land center (t=0) to bridge deck at riverbank seam (t=0.5), then flat on bridge
    const u = Math.min(1, tc / 0.5);
    return l0 + (l1 - l0) * u;
  }
  if (l0 > l1 + 0.01) {
    // Descending from bridge onto land: stays flat on bridge until riverbank seam (t=0.5), then descends sloped ramp
    const u = Math.max(0, (tc - 0.5) / 0.5);
    return l0 + (l1 - l0) * u;
  }
  return l0 + (l1 - l0) * tc;
}

function parseHexColor(hex, fallback = 0) {
  if (typeof hex !== 'string') return fallback;
  const s = hex.trim();
  if (s.length === 7 && s[0] === '#') {
    const n = parseInt(s.slice(1), 16);
    return Number.isNaN(n) ? fallback : n;
  }
  if (s.length === 4 && s[0] === '#') {
    const r = parseInt(s[1] + s[1], 16);
    const g = parseInt(s[2] + s[2], 16);
    const b = parseInt(s[3] + s[3], 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? fallback : (r << 16) | (g << 8) | b;
  }
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*[\d.]+)?\s*\)$/i.exec(s);
  if (m) {
    const r = Math.max(0, Math.min(255, Number(m[1])));
    const g = Math.max(0, Math.min(255, Number(m[2])));
    const b = Math.max(0, Math.min(255, Number(m[3])));
    return (r << 16) | (g << 8) | b;
  }
  return fallback;
}

function lerpColor(hexA, hexB, t) {
  const k = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const a = parseHexColor(hexA, 0x000000);
  const b = parseHexColor(hexB, a);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * k);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * k);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * k);
  return `rgb(${r},${g},${bl})`;
}

// 环绕 48×48 宏观城市外围的自然林木分布（松树林与金秋橡树丛，绝不侵占任何可扩建地块）
const SCENIC_TREES = [
  [-3.8, -1.2, 'pine', 1.15],
  [-3.2, 4.5, 'pine', 1.05],
  [-3.6, 12.0, 'gold', 1.1],
  [-3.4, 20.0, 'pine', 1.1],
  [-3.2, 28.0, 'gold', 1.05],
  [-3.4, 36.0, 'pine', 1.08],
  [-3.0, 44.0, 'gold', 1.0],
  [2.0, -2.4, 'pine', 1.1],
  [8.5, -2.2, 'gold', 1.05],
  [15.0, -2.3, 'pine', 1.12],
  [22.5, -2.0, 'pine', 1.08],
  [30.0, -2.2, 'gold', 1.06],
  [37.5, -2.1, 'pine', 1.1],
  [44.0, -2.0, 'pine', 1.05],
  [49.2, 1.5, 'pine', 1.08],
  [49.5, 8.0, 'gold', 1.05],
  [49.2, 15.0, 'pine', 1.06],
];

export class Renderer {
  constructor(assets = null) {
    this.assets = assets;
    this.W = LOGICAL_W;
    this.H = 844;
    this.isLandscape = false;
    this.buttons = [];
    this._uiRects = {};
    this._confirmBtnRect = null;
    this.minimapRect = null;
    this._minimapCanvas = null;
    this._minimapDirtyTs = -1;
    this._waterMetaCache = new Map();
    this.scene3d = null;
    this.use3D = false;
  }

  setScene3D(scene3d, active) {
    this.scene3d = scene3d || null;
    this.use3D = !!(active && scene3d && scene3d.ready);
  }

  setViewportSize(W, H, isLandscape) {
    this.W = Math.max(480, W || LOGICAL_W);
    this.H = Math.max(460, H || 844);
    this.isLandscape = !!isLandscape;
  }

  _addBtn(x, y, w, h, label, onClick, disabled = false, extra = null) {
    this.buttons.push({ x, y, w, h, label, onClick, disabled, ...(extra || {}) });
  }

  // ============ 等距坐标投影与视口菱形裁剪 ============

  getViewport(H, W = this.W) {
    return {
      cx: (W || LOGICAL_W) * 0.5,
      cy: H * (this.isLandscape ? 0.46 : 0.45),
    };
  }

  _isoScreenToGridFloat(px, py, cam, H, W = this.W) {
    const vp = this.getViewport(H, W);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    const dx = (px - vp.cx - cam.panX) / tw;
    const dy = (py - vp.cy - cam.panY) / th + (MAX_GRID_SIZE - 1);
    return {
      x: (dx + dy) * 0.5,
      y: (dy - dx) * 0.5,
    };
  }

  gridToScreen(gx, gy, cam, H, W = this.W) {
    if (this.use3D && this.scene3d && this.scene3d.ready) {
      return this.scene3d.gridToScreen(gx, gy, cam, H, W);
    }
    const vp = this.getViewport(H, W);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    const sx = vp.cx + (gx - gy) * tw + cam.panX;
    const sy = vp.cy + (gx + gy - (MAX_GRID_SIZE - 1)) * th + cam.panY;
    return [sx, sy];
  }

  screenToGridFloat(px, py, cam, H, W = this.W) {
    if (this.use3D && this.scene3d && this.scene3d.ready) {
      return this.scene3d.screenToGridFloat(px, py, cam, H, W);
    }
    return this._isoScreenToGridFloat(px, py, cam, H, W);
  }

  screenToGrid(px, py, cam, H, W = this.W) {
    if (this.use3D && this.scene3d && this.scene3d.ready) {
      return this.scene3d.screenToGrid(px, py, cam, H, W);
    }
    const f = this.screenToGridFloat(px, py, cam, H, W);
    const gx = Math.round(f.x);
    const gy = Math.round(f.y);
    if (gx < 0 || gy < 0 || gx >= MAX_GRID_SIZE || gy >= MAX_GRID_SIZE) return null;
    return { x: gx, y: gy };
  }

  _getVisibleGridRange(cam, H, W = this.W, margin = 3) {
    const corners = [
      this.screenToGridFloat(-60, -90, cam, H, W),
      this.screenToGridFloat(W + 60, -90, cam, H, W),
      this.screenToGridFloat(-60, H + 140, cam, H, W),
      this.screenToGridFloat(W + 60, H + 140, cam, H, W),
    ];
    let minGx = MAX_GRID_SIZE - 1;
    let maxGx = 0;
    let minGy = MAX_GRID_SIZE - 1;
    let maxGy = 0;
    for (const c of corners) {
      if (c.x < minGx) minGx = c.x;
      if (c.x > maxGx) maxGx = c.x;
      if (c.y < minGy) minGy = c.y;
      if (c.y > maxGy) maxGy = c.y;
    }
    return {
      minGx: Math.max(0, Math.floor(minGx) - margin),
      maxGx: Math.min(MAX_GRID_SIZE - 1, Math.ceil(maxGx) + margin),
      minGy: Math.max(0, Math.floor(minGy) - margin),
      maxGy: Math.min(MAX_GRID_SIZE - 1, Math.ceil(maxGy) + margin),
    };
  }

  // ============ 主渲染入口（自适应宽屏天际线 HUD 与移动端竖屏 HUD） ============

  render(ctx, game, H, W = game.W || LOGICAL_W) {
    this.setViewportSize(W, H, game.isLandscape);
    this.buttons = [];
    this._uiRects = {};
    this._confirmBtnRect = null;
    this.minimapRect = null;
    ctx.textBaseline = 'middle';

    if (game.screen === 'home') {
      this._renderHome(ctx, game, H);
      return;
    }

    if (game.screen === 'battle' && game.battle) {
      this._renderSiegeBattle(ctx, game, H);
      return;
    }

    const bpMode = game.getActiveBlueprintMode();
    if (this.use3D && this.scene3d && this.scene3d.ready) {
      this._render3DWorldHudAnnotations(ctx, game, H, bpMode);
    } else {
      this._renderCityScene(ctx, game, H, bpMode);
    }

    if (!game.overlay && !game.guideline.isIntro) {
      this._renderHudFlyers(ctx, game.vfx);
    }

    if (game.isLandscape) {
      // ---- 宽屏天际线管理模式 ----
      if (!game.guideline.isIntro) {
        this._renderLandscapeTopAndMinimap(ctx, game, H, bpMode);
        if (game.infoPanelOpen || game.overlayMode !== 'normal') {
          this._renderInfoViewPanel(ctx, game, H);
        }
        if (game.visitingShowcase) {
          this._renderShowcaseControls(ctx, game, H);
          if (game.selectedTile && !game.overlay) {
            this._renderFloatingInspector(ctx, game, H);
          }
        } else {
          this._renderLandscapeBottomBar(ctx, game, H);
          if (game.selectedExpansion && !game.overlay) {
            this._renderExpansionConfirmCard(ctx, game, H);
          } else if (game.buildPanel === 'expand') {
            this._renderLandscapeExpansionDrawer(ctx, game, H);
          } else if (game.buildPanel && game.buildPanel !== 'bulldoze' && game.buildPanel !== 'services_menu') {
            this._renderLandscapeBuildDrawer(ctx, game, H);
          } else if (game.selectedTile && !game.overlay) {
            this._renderFloatingInspector(ctx, game, H);
          }
          if (game.guideline.active) {
            this._renderGuideline(ctx, game, H);
          }
        }
      } else {
        this._renderChapterIntro(ctx, game, H);
      }
    } else {
      // ---- 移动端竖屏兼容模式 ----
      if (!game.guideline.isIntro) {
        this._renderTopHUD(ctx, game, bpMode);
      }

      if (game.visitingShowcase) {
        this._renderShowcaseControls(ctx, game, H);
        if (game.selectedTile && !game.overlay) {
          this._renderFloatingInspector(ctx, game, H);
        }
      } else if (!game.guideline.isIntro) {
        if (game.buildPanel === 'services_menu') {
          this._renderBottomFloatingUI(ctx, game, H);
          this._renderServicesPopover(ctx, game, H);
        } else if (game.buildPanel === 'expand') {
          this._renderLandExpansionUI(ctx, game, H);
        } else if (game.selectedExpansion && !game.overlay) {
          this._renderExpansionConfirmCard(ctx, game, H);
        } else if (game.buildPanel === 'bulldoze') {
          this._renderModeCloseBar(ctx, game, H);
        } else if (game.buildPanel) {
          this._renderBlueprintTray(ctx, game, H);
        } else if (game.selectedTile && !game.overlay) {
          this._renderFloatingInspector(ctx, game, H);
        } else {
          this._renderBottomFloatingUI(ctx, game, H);
        }

        if (game.guideline.active) {
          this._renderGuideline(ctx, game, H);
        }
      } else {
        this._renderChapterIntro(ctx, game, H);
      }
    }

    if (!game.pendingPlacement) {
      this._renderBanners(ctx, game);
    }

    if (game.overlay === 'visit_confirm') this._renderVisitConfirmModal(ctx, game, H);
    else if (game.overlay === 'policy') this._renderPolicyModal(ctx, game, H);
    else if (game.overlay === 'quests') this._renderQuestsModal(ctx, game, H);
    else if (game.overlay === 'rules') this._renderRulesModal(ctx, game, H);
    else if (game.overlay === 'almanac') this._renderAlmanacModal(ctx, game, H);
    else if (game.overlay === 'blueprint') this._renderBlueprintModal(ctx, game, H);
    else if (game.overlay === 'war') this._renderWarRoomModal(ctx, game, H);
    else if (game.overlay === 'event' && game.engine.pendingEvent) this._renderEventModal(ctx, game, H);
    else if (game.overlay === 'menu') this._renderMenuModal(ctx, game, H);

    if (game.vfx.portal) {
      this._renderPortalWipe(ctx, game.vfx.portal, H, game.vfx.time);
    }
  }

  // 3D WebGL 模式下叠加在 3D 城市场景之上的高清 2D 浮标、状态告警、扩地锁章与蓝图确认按钮
  _render3DWorldHudAnnotations(ctx, game, H, bpMode) {
    const eng = game.activeEngine;
    const cam = game.camera;
    const t = game.vfx.time;
    const isMacroLOD = cam.zoom < 0.46;

    if (!game.visitingShowcase && !isMacroLOD) {
      this._drawStatusWarnings(ctx, eng, cam, H, t, null);
    }
    this._drawVFX(ctx, game.vfx, cam, H, !!game.pendingPlacement || !!game.pendingRoad);
    if (!game.visitingShowcase && !game.overlay) {
      this._drawExpansionParcels(ctx, game, eng, cam, H, t, true);
    }
    if (!game.visitingShowcase && game.pendingRoad) {
      this._drawPendingRoad(ctx, game, cam, H, t, true);
    }
    if (!game.visitingShowcase && game.pendingPlacement) {
      this._drawPendingPlacement(ctx, game, cam, H, t, true);
    }
    if (bpMode === 'blueprint' && !game.overlay) {
      this._drawBlueprintZoneBadges(ctx, game, eng, cam, H, this.W);
    }
  }

  // ============ 1. 城市主地图（油画感无网格阳光草坪 + 高速立交 + 黄金海湾 + 2.5D 高清精灵） ============

  _renderCityScene(ctx, game, H, bpMode) {
    const W = this.W;
    const eng = game.activeEngine;
    const t = game.vfx.time;
    const night = eng.getNightFactor();
    const cam = game.camera;
    const isBlueprint = bpMode === 'power' || bpMode === 'water' || bpMode === 'zone';
    const isUnderground = bpMode === 'underground';
    const isOverlay = bpMode !== 'normal';
    const isMacroLOD = cam.zoom < 0.46;

    // 1) 无缝自然大地底色（地下模式呈柔和剖面大地色调！）
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (isUnderground) {
      bg.addColorStop(0, '#3D352C');
      bg.addColorStop(0.55, '#4A4035');
      bg.addColorStop(1, '#2D2721');
    } else if (isBlueprint) {
      bg.addColorStop(0, '#AFC8E8');
      bg.addColorStop(0.55, '#C4DAFA');
      bg.addColorStop(1, '#9EBCE0');
    } else if (isOverlay) {
      bg.addColorStop(0, '#1B2838');
      bg.addColorStop(1, '#0F172A');
    } else {
      bg.addColorStop(0, lerpColor('#5B9734', '#162830', night));
      bg.addColorStop(0.52, lerpColor('#6CA93E', '#1A3038', night));
      bg.addColorStop(1, lerpColor('#528B32', '#10212C', night));
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;

    // 2) 外围生态地貌（宏观 48×48 海岸、外缘州际高速与苍松林）与西缘高速车流
    this._drawSurroundingWorld(ctx, eng, cam, H, night, t, isBlueprint, isOverlay, isMacroLOD);
    this._drawHighwayVehicles(ctx, eng, cam, H, night, isMacroLOD, isBlueprint || isUnderground);

    // 3) 视口菱形裁剪边界（仅遍历当前屏内可见地块，保障 48×48 = 2,304 格满帧 60FPS！）
    const vis = this._getVisibleGridRange(cam, H, W, 3);
    const minS = vis.minGx + vis.minGy;
    const maxS = vis.maxGx + vis.maxGy;

    const guideTargets =
      !game.visitingShowcase && game.guideline.active && !game.guideline.isIntro
        ? game.guideline.getTargetTiles(eng)
        : [];
    const guideSet = new Set(guideTargets.map((p) => `${p.x},${p.y}`));

    // Pass A1: 可见陆地地表、未解锁陆地雾层与泻湖（正常实景下河流与海洋均移入 Pass A2 连续一体水系渲染，彻底消除菱形格缝、90°水深色差断层与锯齿岸线！）
    const waterMeta = this._getWaterMeta(eng);
    const useContinuousWater = bpMode === 'normal';
    for (let s = minS; s <= maxS; s++) {
      const gxStart = Math.max(vis.minGx, s - vis.maxGy);
      const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
      for (let gx = gxStart; gx <= gxEnd; gx++) {
        const gy = s - gx;
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
        if (sx < -tw * 2.4 || sx > W + tw * 2.4 || sy < -th * 4 || sy > H + th * 5) continue;
        const tile = eng.tileAt(gx, gy);
        const wMeta = waterMeta[tile.idx];

        if (useContinuousWater && tile.terrain === 'water' && wMeta && (wMeta.kind === 'river' || wMeta.kind === 'ocean')) {
          continue;
        }

        this._drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode, isMacroLOD, wMeta);

        // 未解锁行政区叠加柔和边界雾层（保持自然地貌可见同时清晰区分已解锁版图）
        if (!tile.unlocked && tile.terrain !== 'water') {
          isoDiamond(ctx, sx, sy, tw + 0.5, th + 0.5);
          ctx.fillStyle = isUnderground
            ? 'rgba(20, 18, 16, 0.36)'
            : isBlueprint
              ? 'rgba(148, 179, 214, 0.34)'
              : isOverlay
                ? 'rgba(15, 23, 42, 0.52)'
                : night > 0.4
                  ? 'rgba(15, 23, 42, 0.34)'
                  : 'rgba(226, 245, 255, 0.22)';
          ctx.fill();
        }
      }
    }

    // Pass A2: 实景连续海岸海洋与连续圆润河道水系（C1 连续海湾/河弯、无缝多阶光学水深、世界空间自然海浪与流纹、2.5D 分层雕塑沙滩/河岸与精致等距船只）
    if (useContinuousWater) {
      this._drawContinuousOcean(ctx, eng, waterMeta, cam, H, W, vis, tw, th, night, t, isMacroLOD);
      this._drawContinuousRivers(ctx, eng, waterMeta, cam, H, W, vis, tw, th, night, t, isMacroLOD);
    }

    // Pass A3: 信息/蓝图覆盖层着色、地块选中/悬停高光与新手道路引导黄虚线
    for (let s = minS; s <= maxS; s++) {
      const gxStart = Math.max(vis.minGx, s - vis.maxGy);
      const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
      for (let gx = gxStart; gx <= gxEnd; gx++) {
        const gy = s - gx;
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
        if (sx < -tw * 2.4 || sx > W + tw * 2.4 || sy < -th * 4 || sy > H + th * 5) continue;
        const tile = eng.tileAt(gx, gy);

        if (bpMode === 'blueprint') {
          this._drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, bpMode);
        } else if (tile.unlocked && bpMode !== 'normal' && (tile.terrain !== 'water' || bpMode === 'transit' || bpMode === 'underground')) {
          this._drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, bpMode);
        }

        const isSelected = game.selectedTile && game.selectedTile.x === gx && game.selectedTile.y === gy;
        const isHover = !game.visitingShowcase && game.hoverTile && game.hoverTile.x === gx && game.hoverTile.y === gy;
        if (isSelected) {
          isoDiamond(ctx, sx, sy, tw * 0.98, th * 0.98);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else if (isHover && (game.buildPanel === 'bulldoze' || game.tool === 'bulldoze')) {
          isoDiamond(ctx, sx, sy, tw * 0.96, th * 0.96);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.36)';
          ctx.fill();
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (isHover && tile.unlocked && !game.pendingRoad && !game.pendingPlacement) {
          const isNetTool = game.isRoadDrawingTool();
          const hDef = isNetTool ? FACILITY_MAP[game.selectedFacility] : null;
          const hLift = isNetTool && hDef?.supportsElevation && (game.networkElevation || 0) > 0 ? 12 * cam.zoom : 0;
          isoDiamond(ctx, sx, sy - hLift, tw * 0.96, th * 0.96);
          ctx.fillStyle = isNetTool ? 'rgba(56, 189, 248, 0.22)' : 'rgba(255, 255, 255, 0.14)';
          ctx.fill();
          ctx.strokeStyle = isNetTool ? '#38BDF8' : 'rgba(224, 242, 254, 0.72)';
          ctx.lineWidth = isNetTool ? 1.8 : 1.3;
          ctx.stroke();
        }

        if (tile.unlocked && guideSet.has(`${gx},${gy}`) && !tile.building && (game.buildPanel === 'road' || game.guideline.currentStep?.id !== 'road')) {
          const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);
          isoDiamond(ctx, sx, sy, tw * 0.96, th * 0.96);
          ctx.fillStyle = `rgba(250, 204, 21, ${0.12 + pulse * 0.12})`;
          ctx.fill();
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.76 + pulse * 0.24})`;
          ctx.lineWidth = 2.1;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 4) 先绘可解锁行政区底色，再绘动态城市白虚线外缘
    if (!game.visitingShowcase) {
      this._drawExpansionParcels(ctx, game, eng, cam, H, t, false);
    }
    this._drawMunicipalBorder(ctx, eng, cam, H, isBlueprint, vis);

    // 4.5) 地下隧道轨交层（elevation < 0：地下视图/轨交视图高亮电青透视，常规视图绘虚线标识）
    for (let s = minS; s <= maxS; s++) {
      const gxStart = Math.max(vis.minGx, s - vis.maxGy);
      const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
      for (let gx = gxStart; gx <= gxEnd; gx++) {
        const gy = s - gx;
        const tile = eng.tileAt(gx, gy);
        const candidates = [tile.building, ...getTrackOverlays(tile)];
        for (const obj of candidates) {
          if (!obj) continue;
          const def = FACILITY_MAP[obj.id];
          if (def?.isTrack && (obj.elevation || 0) < 0) {
            const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
            this._drawTrack(ctx, sx, sy, tw, th, obj, def, tile.terrain === 'water', night, isBlueprint || isUnderground, bpMode, gx, gy, isMacroLOD);
          }
        }
      }
    }
    this._drawUndergroundTrains(ctx, eng, cam, H, night, bpMode, isMacroLOD);

    // 5) 地面陆地道路、地面轨道与公铁平交道口层（elevation === 0；跨河大桥与两岸引桥坡道移入 Pass B 按真实等距深度序渲染，彻底杜绝建筑遮挡大桥！）
    for (let s = minS; s <= maxS; s++) {
      const gxStart = Math.max(vis.minGx, s - vis.maxGy);
      const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
      for (let gx = gxStart; gx <= gxEnd; gx++) {
        const gy = s - gx;
        const tile = eng.tileAt(gx, gy);
        const b = tile.building;
        const overlays = getTrackOverlays(tile);
        const bDef = b ? FACILITY_MAP[b.id] : null;
        const groundOverlays = overlays.filter((ov) => {
          const oDef = FACILITY_MAP[ov.id];
          return !!(oDef?.isTrack && (ov.elevation || 0) === 0);
        });
        const isGroundRiverBridge = !!(bDef?.isRoad && (b.elevation || 0) === 0 && (tile.terrain === 'water' || b.isBridge));
        const drawGroundRoad = !!(bDef?.isRoad && (b.elevation || 0) === 0 && !isGroundRiverBridge);
        const drawGroundTrack = !!(bDef?.isTrack && (b.elevation || 0) === 0);
        const drawGroundOverlay = groundOverlays.length > 0 && !isGroundRiverBridge;
        if (!drawGroundRoad && !drawGroundTrack && !drawGroundOverlay) continue;
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
        if (sx < -tw * 2.5 || sx > W + tw * 2.5 || sy < -th * 4 || sy > H + th * 5) continue;
        if (drawGroundRoad) {
          const adjBridgeMask = this._getAdjacentRoadBridgeMask(eng, gx, gy, tile);
          this._drawRoad(
            ctx,
            sx,
            sy,
            tw,
            th,
            b.roadMask || 0,
            b.id,
            night,
            isBlueprint,
            false,
            b.elevation || 0,
            isMacroLOD,
            gx,
            gy,
            eng,
            adjBridgeMask
          );
          for (const ov of groundOverlays) {
            const oDef = FACILITY_MAP[ov.id];
            this._drawLevelCrossing(ctx, sx, sy, tw, th, ov, oDef, b, eng, tile.terrain === 'water', night, isBlueprint, bpMode, gx, gy, t, isMacroLOD);
          }
        } else if (drawGroundTrack) {
          this._drawTrack(ctx, sx, sy, tw, th, b, bDef, tile.terrain === 'water', night, isBlueprint, bpMode, gx, gy, isMacroLOD);
          for (const ov of groundOverlays) {
            const oDef = FACILITY_MAP[ov.id];
            this._drawTrack(ctx, sx, sy, tw, th, ov, oDef, tile.terrain === 'water', night, isBlueprint, bpMode, gx, gy, isMacroLOD);
          }
        } else if (drawGroundOverlay) {
          // 地面轨道穿过高架城市高速下方（高架高速在 Pass B 绘于地面列车之上！）
          for (const ov of groundOverlays) {
            const oDef = FACILITY_MAP[ov.id];
            this._drawTrack(ctx, sx, sy, tw, th, ov, oDef, tile.terrain === 'water', night, isBlueprint, bpMode, gx, gy, isMacroLOD);
          }
        }
      }
    }

    // 蓝图水电实时管网流光线
    const selTile = !game.visitingShowcase && game.selectedTile ? eng.tileAt(game.selectedTile.x, game.selectedTile.y) : null;
    const selDef = selTile && selTile.building ? FACILITY_MAP[selTile.building.id] : null;
    const inspectUtility = selDef ? (selDef.powerGen ? 'power' : selDef.waterGen ? 'water' : null) : null;
    if (bpMode === 'power' || bpMode === 'water' || inspectUtility || game.vfx.networkPulses.length > 0) {
      this._drawUtilityRoadLines(ctx, game, eng, cam, H, inspectUtility || bpMode, t, vis);
    }

    // 预分桶视口内可见的地面车辆、桥面/引桥车流与行人、高架高速车辆、地面/高架列车（按等距画家深度序与建筑严格遮挡！）
    const { groundBuckets, bridgeTrafficBuckets, elevatedRoadBuckets, elevatedBuckets } = this._collectVisibleTrafficBuckets(
      eng,
      vis,
      minS,
      maxS,
      isMacroLOD
    );
    const entityAlpha = isUnderground ? 0.32 : isBlueprint ? 0.58 : 1;

    // Pass B: 严格按等距画家深度序绘制跨河大桥、引桥坡道、立体建筑、山丘树木、车流与行人、高架高速 (+10m)、高架轨道 (+10m) 及列车！
    const bridgeFgByS = new Map();
    const rampFgByS = new Map();
    for (let s = minS; s <= maxS + 1; s++) {
      const hasDiag = s <= maxS;
      const gxStart = hasDiag ? Math.max(vis.minGx, s - vis.maxGy) : 1;
      const gxEnd = hasDiag ? Math.min(vis.maxGx, s - vis.minGy) : 0;
      const elevatedRoadDraws = [];
      const elevatedTrackDraws = [];
      const trafficLightDraws = [];

      // B1) 本对角线跨河公路桥桥面 + 远侧索塔/护栏 & 两岸引桥坡道（在 s-1 建筑之后、本层建筑之前，确保后景建筑永不覆盖大桥！）
      if (hasDiag) {
        const curBridgeFg = [];
        const curRampFg = [];
        for (let gx = gxStart; gx <= gxEnd; gx++) {
          const gy = s - gx;
          const tile = eng.tileAt(gx, gy);
          const b = tile.building;
          if (!b) continue;
          const def = FACILITY_MAP[b.id];
          if (!def || !def.isRoad || (b.elevation || 0) !== 0) continue;
          const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
          if (sx < -tw * 3 || sx > W + tw * 3 || sy < -th * 6 || sy > H + th * 6) continue;

          if (tile.terrain === 'water' || b.isBridge) {
            this._drawRoad(
              ctx,
              sx,
              sy,
              tw,
              th,
              b.roadMask || 0,
              b.id,
              night,
              isBlueprint,
              true,
              0,
              isMacroLOD,
              gx,
              gy,
              eng
            );
            const overlays = getTrackOverlays(tile);
            for (const ov of overlays) {
              const oDef = FACILITY_MAP[ov.id];
              if (oDef?.isTrack && (ov.elevation || 0) === 0) {
                this._drawLevelCrossing(ctx, sx, sy, tw, th, ov, oDef, b, eng, tile.terrain === 'water', night, isBlueprint, bpMode, gx, gy, t, isMacroLOD);
              }
            }
            if (!isMacroLOD) curBridgeFg.push([sx, sy, b, gx, gy]);
          } else {
            const adjBridgeMask = this._getAdjacentRoadBridgeMask(eng, gx, gy, tile);
            if (adjBridgeMask) {
              this._drawRoadBridgeRamp(ctx, sx, sy, tw, th, b.roadMask || 0, adjBridgeMask, b.id, night, isBlueprint, isMacroLOD);
              if (!isMacroLOD) curRampFg.push([sx, sy, b.roadMask || 0, adjBridgeMask, b.id]);
            }
          }
        }
        if (curBridgeFg.length) bridgeFgByS.set(s, curBridgeFg);
        if (curRampFg.length) rampFgByS.set(s, curRampFg);
      }

      // B1.5) s-1 对角线桥面与引桥坡道上的车流与行人（在 s-1 与 s 双方桥面都已绘制后绘制，跨格永不被邻格桥面裁剪！）
      const bBucket = bridgeTrafficBuckets.get(s - 1);
      if (bBucket) {
        if (bBucket.length > 1) bBucket.sort((a, b) => a.depth - b.depth);
        ctx.save();
        if (entityAlpha < 1) ctx.globalAlpha = entityAlpha;
        for (const item of bBucket) {
          if (item.type === 'car') {
            this._drawCityCar(ctx, eng, item.ref, cam, H, tw, th, night, isMacroLOD);
          } else if (item.type === 'walker') {
            this._drawCityWalker(ctx, eng, item.ref, cam, H, tw, th, night);
          }
        }
        ctx.restore();
      }

      // B1.8) s-1 跨河大桥前景护栏/拱肋/斜拉索/龙门横梁 & 引桥前景翼墙（在 s-1 桥面车流之后、s 前景建筑之前绘制！）
      if (!isMacroLOD) {
        const prevBridgeFg = bridgeFgByS.get(s - 1);
        if (prevBridgeFg) {
          for (const [bsx, bsy, bObj, bgx, bgy] of prevBridgeFg) {
            this._drawRoadBridgeForeground(ctx, bsx, bsy, tw, th, bObj.roadMask || 0, bObj.id, night, isBlueprint, bgx, bgy, eng);
          }
        }
        const prevRampFg = rampFgByS.get(s - 1);
        if (prevRampFg) {
          for (const [rsx, rsy, rMask, rAdjMask, rId] of prevRampFg) {
            this._drawRoadBridgeRampForeground(ctx, rsx, rsy, tw, th, rMask, rAdjMask, rId, night, isBlueprint);
          }
        }
      }

      if (!hasDiag) break;

      // B2) 本对角线建筑、红绿灯背杆、自然森林与高架暂存
      for (let gx = gxStart; gx <= gxEnd; gx++) {
        const gy = s - gx;
        const tile = eng.tileAt(gx, gy);
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
        if (sx < -tw * 5 || sx > W + tw * 5 || sy < -th * 8 || sy > H + th * 8) continue;

        // 2×2 等大型多格建筑在对角线 s = rx + ry + 1 处一次性绘制（严格晚于全部 5 个后邻格 s <= rx+ry，严格早于全部 5 个前邻格 s >= rx+ry+2，杜绝前后穿模！）
        if (tile.occupiedBy) {
          const root = eng.tileAt(tile.occupiedBy.x, tile.occupiedBy.y);
          if (root && root.building) {
            const rDef = FACILITY_MAP[root.building.id];
            const [fw, fh] = getFacilityFootprint(rDef);
            const drawTrigger = fw > 1 ? gx === root.x + fw - 1 && gy === root.y : gx === root.x && gy === root.y + fh - 1;
            if (drawTrigger) {
              const [cx, cy] = eng.getFootprintCenter(root.x, root.y, rDef);
              const [csx, csy] = this.gridToScreen(cx, cy, cam, H, W);
              const bScale = game.visitingShowcase ? 1 : game.vfx.getTileScale(root.idx);
              ctx.save();
              if (isUnderground) ctx.globalAlpha = 0.28;
              if (bScale !== 1) {
                ctx.translate(csx, csy);
                ctx.scale(1, bScale);
                ctx.translate(-csx, -csy);
              }
              this._drawFacility(ctx, csx, csy, tw, th, root.building, night, t, isBlueprint, isMacroLOD, root.x, root.y);
              ctx.restore();
            }
          }
        } else if (tile.building) {
          const def = FACILITY_MAP[tile.building.id];
          const [fw, fh] = getFacilityFootprint(def);
          if (def && def.isRoad && (tile.building.elevation || 0) === 0 && (tile.terrain === 'water' || tile.building.isBridge)) {
            // 已在 B1 / B1.8 按精确画家深度序绘制
          } else if (!isBlueprint && !isMacroLOD && eng._hasTrafficLight && eng._hasTrafficLight(tile)) {
            const sig = eng.getTrafficLightState(gx, gy);
            this._drawTrafficLights(ctx, sx, sy, tw, th, tile.building.roadMask || 0, tile.building.id, sig, night, 'back');
            trafficLightDraws.push([sx, sy, tile.building, sig]);
          }
          if (def && def.isRoad && (tile.building.elevation || 0) > 0) {
            elevatedRoadDraws.push([sx, sy, tile.building, tile.terrain === 'water', gx, gy]);
          } else if (def && def.isTrack && (tile.building.elevation || 0) > 0) {
            elevatedTrackDraws.push([sx, sy, tile.building, def, tile.terrain === 'water', gx, gy]);
          } else if (def && !def.isRoad && !def.isTrack && fw === 1 && fh === 1) {
            const bScale = game.visitingShowcase ? 1 : game.vfx.getTileScale(tile.idx);
            ctx.save();
            if (isUnderground) ctx.globalAlpha = 0.28;
            if (bScale !== 1) {
              ctx.translate(sx, sy);
              ctx.scale(1, bScale);
              ctx.translate(-sx, -sy);
            }
            this._drawFacility(ctx, sx, sy, tw, th, tile.building, night, t, isBlueprint, isMacroLOD, gx, gy);
            ctx.restore();
          }
        } else if (!tile.occupiedBy && !tile.unlocked && tile.terrain !== 'water' && !isOverlay) {
          // 未解锁行政区自然森林（伪随机有机分布 + 轻微偏移，消除行列僵硬感！）
          const hashMod = isMacroLOD ? 10 : 6;
          const orgHash = Math.abs(((gx * 73 + gy * 131) ^ (gx * 19 + gy * 37 + gx * gy)) % hashMod);
          if ((tile.terrain === 'hill' && orgHash <= 1) || (tile.terrain === 'grass' && orgHash === 0)) {
            const kind = (gx * 7 + gy * 13) % 3 === 0 ? 'gold' : 'pine';
            const jx = (((gx * 29 + gy * 53) % 7) - 3) * 1.5 * cam.zoom;
            const jy = (((gx * 41 + gy * 17) % 5) - 2) * 1.2 * cam.zoom;
            ctx.save();
            ctx.globalAlpha = 0.82;
            this._drawScenicTree(ctx, sx + jx, sy + 2 * cam.zoom + jy, 0.9 * cam.zoom, kind, isBlueprint, isOverlay, night);
            ctx.restore();
          }
        } else if (!tile.occupiedBy && tile.terrain === 'hill' && !isOverlay && (!isMacroLOD || (gx + gy) % 2 === 0)) {
          this._drawScenicTree(ctx, sx, sy + 2 * cam.zoom, 1.0 * cam.zoom, 'pine', isBlueprint, isOverlay, night);
        }

        // 暂存本对角线高架轻轨/铁路（待地面车流与行人绘完后再绘，使车辆真实从高架桥下穿过！）
        for (const ov of getTrackOverlays(tile)) {
          if ((ov.elevation || 0) > 0) {
            const oDef = FACILITY_MAP[ov.id];
            if (oDef) {
              elevatedTrackDraws.push([sx, sy, ov, oDef, tile.terrain === 'water', gx, gy]);
            }
          }
        }
      }

      // 6a) 地面普通道路车流、人行道市民、公园行人、地面列车（精准被前景高楼、高架高速与上跨高架轨交自然遮挡！）
      const gBucket = groundBuckets.get(s);
      if (gBucket) {
        if (gBucket.length > 1) gBucket.sort((a, b) => a.depth - b.depth);
        ctx.save();
        if (entityAlpha < 1) ctx.globalAlpha = entityAlpha;
        for (const item of gBucket) {
          if (item.type === 'car') {
            this._drawCityCar(ctx, eng, item.ref, cam, H, tw, th, night, isMacroLOD);
          } else if (item.type === 'walker') {
            this._drawCityWalker(ctx, eng, item.ref, cam, H, tw, th, night);
          } else if (item.type === 'train') {
            this._drawIsoTrain(ctx, eng, item.ref, item.lift, item.isMetro, cam, H, night, isMacroLOD);
          }
        }
        ctx.restore();
      }

      // 6a.3) 十字/丁字路口红绿灯前景悬臂杆与亮灯灯箱（位于车流之上，同时自然受前景高楼遮挡！）
      if (!isMacroLOD && trafficLightDraws.length) {
        for (const [tsx, tsy, tObj, tSig] of trafficLightDraws) {
          this._drawTrafficLights(ctx, tsx, tsy, tw, th, tObj.roadMask || 0, tObj.id, tSig, night, 'front');
        }
      }

      // 6a.5) 高架城市高速 (+10m) 上跨地面铁路与道路，及其桥面行驶车流
      for (const [rsx, rsy, rObj, rWater, rgx, rgy] of elevatedRoadDraws) {
        this._drawRoad(
          ctx,
          rsx,
          rsy,
          tw,
          th,
          rObj.roadMask || 0,
          rObj.id,
          night,
          isBlueprint,
          rWater || !!rObj.isBridge,
          rObj.elevation || 0,
          isMacroLOD,
          rgx,
          rgy,
          eng
        );
      }
      const erBucket = elevatedRoadBuckets.get(s);
      if (erBucket) {
        if (erBucket.length > 1) erBucket.sort((a, b) => a.depth - b.depth);
        ctx.save();
        if (entityAlpha < 1) ctx.globalAlpha = entityAlpha;
        for (const item of erBucket) {
          this._drawCityCar(ctx, eng, item.ref, cam, H, tw, th, night, isMacroLOD);
        }
        ctx.restore();
      }

      // 6b) 高架轨交 (+10m) 上跨地面道路、车流与高架高速
      for (const [esx, esy, eObj, eDef, eWater, egx, egy] of elevatedTrackDraws) {
        this._drawTrack(ctx, esx, esy, tw, th, eObj, eDef, eWater, night, isBlueprint, bpMode, egx, egy, isMacroLOD);
      }

      // 6c) 高架轻轨/高架铁路列车（行驶于高架轨交上方，且依然受前景摩天楼遮挡！）
      const eBucket = elevatedBuckets.get(s);
      if (eBucket) {
        if (eBucket.length > 1) eBucket.sort((a, b) => a.depth - b.depth);
        ctx.save();
        if (entityAlpha < 1) ctx.globalAlpha = entityAlpha;
        for (const item of eBucket) {
          this._drawIsoTrain(ctx, eng, item.ref, item.lift, item.isMetro, cam, H, night, isMacroLOD);
        }
        ctx.restore();
      }
    }

    // 7) 缺水/缺电/无路状态浮标
    if (!game.visitingShowcase && !isMacroLOD) {
      this._drawStatusWarnings(ctx, eng, cam, H, t, vis);
    }

    // 8) 特效层
    this._drawVFX(ctx, game.vfx, cam, H, !!game.pendingPlacement || !!game.pendingRoad);

    // 8.5) 扩建行政区浮动锁章与四角勘测红旗
    if (!game.visitingShowcase && !game.overlay) {
      this._drawExpansionParcels(ctx, game, eng, cam, H, t, true);
    }

    // 9) 道路/高速/轨交拖拽预览（天际线蓝图网格 + 直线/曲线 + 实时长度/倾角/标高/跨河/预算浮标 + ✓/✕）
    if (!game.visitingShowcase && game.pendingRoad) {
      this._drawPendingRoad(ctx, game, cam, H, t);
    }

    // 10) 蓝图建筑 3D 绿/红盒预览 / 选中建筑楼顶指针与服务覆盖圈（示范城观摩也支持只读检视！）
    if (!game.visitingShowcase && game.pendingPlacement) {
      this._drawPendingPlacement(ctx, game, cam, H, t);
    } else if (game.selectedTile) {
      const st = eng.resolveBuildingTile(game.selectedTile.x, game.selectedTile.y);
      if (st && st.building) {
        const sDef = FACILITY_MAP[st.building.id];
        const [fw, fh] = getFacilityFootprint(sDef);
        const [scx, scy] = eng.getFootprintCenter(st.x, st.y, sDef);
        if (sDef.radius) {
          this._drawCoverageRing(ctx, scx, scy, sDef.radius, sDef.color, cam, H);
        }
        const [ssx, ssy] = this.gridToScreen(scx, scy, cam, H, W);
        const spKey = resolveBuildingSpriteKey(st.building);
        const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
        const baseLift = fw > 1 || fh > 1 ? th * Math.max(fw, fh) * 0.98 : th * 0.92;
        const roofLift = sp
          ? tw * 2.0 * (sp.tileSpan || 1.22) * (sp.h / sp.w) * (sp.anchorY || 0.96) - baseLift + 6
          : 28 * cam.zoom;
        const bob = Math.sin(t * 5.2) * 3.5;
        const py = ssy - roofLift - 10 + bob;
        const themeCol = (BUILDING_STYLES[st.building.id] && BUILDING_STYLES[st.building.id].theme) || '#38BDF8';
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.beginPath();
        ctx.moveTo(ssx, py + 11);
        ctx.lineTo(ssx - 9, py - 2);
        ctx.lineTo(ssx + 9, py - 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = themeCol;
        ctx.beginPath();
        ctx.moveTo(ssx, py + 9);
        ctx.lineTo(ssx - 8, py - 4);
        ctx.lineTo(ssx + 8, py - 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }
    }

    if (bpMode === 'blueprint' && !game.overlay) {
      this._drawBlueprintZoneBadges(ctx, game, eng, cam, H, W);
    }

    // 11) 海湾滑翔海鸥与柔和阳光云影
    if (night < 0.5 && !isOverlay) {
      this._drawCoastalBirdsAndClouds(ctx, game.vfx, night, cam, H);
    }
  }

  _drawScenicTree(ctx, sx, sy, scale, kind, isBlueprint, isOverlay, night) {
    const spKey = kind === 'gold' ? 'tree_autumn' : 'tree_pine';
    const sp = this.assets ? this.assets.getSprite(spKey) : null;
    if (sp && !isOverlay) {
      const drawW = 46 * scale;
      const drawH = drawW * (sp.h / sp.w);
      ctx.save();
      if (!isBlueprint) {
        ctx.fillStyle = night > 0.35 ? 'rgba(6, 14, 24, 0.36)' : 'rgba(18, 42, 22, 0.24)';
        ctx.beginPath();
        ctx.ellipse(sx + 2.5 * scale, sy + 2.2 * scale, Math.max(0.5, 11.5 * scale), Math.max(0.5, 5.4 * scale), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (isBlueprint) ctx.globalAlpha = 0.42;
      else if (night > 0.35) ctx.globalAlpha = 0.85;
      ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, sx - drawW * sp.anchorX, sy - drawH * sp.anchorY + 6 * scale, drawW, drawH);
      ctx.restore();
      return;
    }
    // 矢量降级树
    const sz = Math.max(1, 10 * scale);
    ctx.fillStyle = isBlueprint ? '#84A8D1' : isOverlay ? '#263447' : kind === 'gold' ? '#D99B26' : '#256F35';
    ctx.beginPath();
    ctx.arc(sx, sy - sz * 0.7, Math.max(0.5, sz * 0.75), 0, Math.PI * 2);
    ctx.fill();
  }

  _drawSurroundingWorld(ctx, eng, cam, H, night, t, isBlueprint, isOverlay, isMacroLOD = false) {
    const pt = (gx, gy) => this.gridToScreen(gx, gy, cam, H);
    const s = cam.zoom;
    const drawPoly = (pts, col) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };

    if (!isOverlay) {
      const patches = [
        [20, 20, 240, 'rgba(154, 212, 86, 0.14)'],
        [30, 18, 220, 'rgba(112, 174, 62, 0.13)'],
        [24, 30, 250, 'rgba(146, 200, 78, 0.13)'],
        [10, 24, 220, 'rgba(78, 140, 50, 0.12)'],
      ];
      for (const [px, py, rad, col] of patches) {
        const [sx, sy] = pt(px, py);
        const outerR = Math.max(10, rad * s);
        const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, outerR);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sx, sy, outerR, Math.max(0.5, outerR * 0.56), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ---- A. 宏观 48×48 真实海洋连续水深渐层、浅海暗礁、有机拍岸浪花、远洋涌浪与航标帆船 ----
    const surfCol = isBlueprint ? '#9BC0E6' : isOverlay ? '#142C45' : lerpColor('#44D1DC', '#144460', night * 0.82);
    const shoalCol = isBlueprint ? '#91B8E2' : isOverlay ? '#112840' : lerpColor('#27B2D2', '#0E3654', night * 0.82);
    const midCol = isBlueprint ? '#85AEDB' : isOverlay ? '#0E2034' : lerpColor('#1A89BE', '#0A2945', night * 0.83);
    const deepCol = isBlueprint ? '#78A3D2' : isOverlay ? '#0C1A2A' : lerpColor('#136CA1', '#071E36', night * 0.85);
    const abyssCol = isBlueprint ? '#6994C4' : isOverlay ? '#081320' : lerpColor('#0B4B7D', '#041326', night * 0.88);

    const edge = MAX_GRID_SIZE - 0.5;
    // 外海远洋平滑渐深，与内海深水区零接缝融合
    const [oStartX, oStartY] = pt(24, edge);
    const [oEndX, oEndY] = pt(34, edge + 22);
    const oceanGrad = ctx.createLinearGradient(oStartX, oStartY, oEndX, oEndY);
    oceanGrad.addColorStop(0, deepCol);
    oceanGrad.addColorStop(0.35, deepCol);
    oceanGrad.addColorStop(0.75, lerpColor(deepCol, abyssCol, 0.55));
    oceanGrad.addColorStop(1, abyssCol);
    drawPoly([pt(-34, edge), pt(edge, edge), pt(edge, 18.0), pt(74, 18.0), pt(74, 88), pt(-34, 88)], oceanGrad);

    const isOuterSouthLand = (gx) => {
      if (gx < 0 || gx >= MAX_GRID_SIZE) return true;
      const tSouth = eng.tileAt(gx, MAX_GRID_SIZE - 1);
      return !tSouth || tSouth.terrain !== 'water';
    };
    const isOuterEastLand = (gy) => {
      if (gy < 0 || gy >= MAX_GRID_SIZE) return true;
      const tEast = eng.tileAt(MAX_GRID_SIZE - 1, gy);
      return !tEast || tEast.terrain !== 'water';
    };

    // 连续 5 阶海岸水深过渡梯度（彻底消除生硬的平行双色条带！）
    const drawCoastalGradientStrip = (pA, pB, pC, pD, gFrom, gTo) => {
      const grad = ctx.createLinearGradient(gFrom[0], gFrom[1], gTo[0], gTo[1]);
      grad.addColorStop(0, surfCol);
      grad.addColorStop(0.2, shoalCol);
      grad.addColorStop(0.5, midCol);
      grad.addColorStop(0.84, deepCol);
      grad.addColorStop(1, 'rgba(19, 108, 161, 0)');
      drawPoly([pA, pB, pC, pD], grad);
    };

    let runStart = null;
    for (let gx = -16; gx <= MAX_GRID_SIZE; gx++) {
      const land = gx < MAX_GRID_SIZE && isOuterSouthLand(gx);
      if (land && runStart === null) runStart = gx - 0.5;
      if (!land && runStart !== null) {
        const runEnd = gx - 0.5;
        const midGx = (runStart + runEnd) * 0.5;
        drawCoastalGradientStrip(
          pt(runStart, edge),
          pt(runEnd, edge),
          pt(runEnd, edge + 5.2),
          pt(runStart, edge + 5.2),
          pt(midGx, edge),
          pt(midGx, edge + 5.2)
        );
        runStart = null;
      }
    }
    runStart = null;
    for (let gy = 18; gy <= MAX_GRID_SIZE; gy++) {
      const land = gy < MAX_GRID_SIZE && isOuterEastLand(gy);
      if (land && runStart === null) runStart = gy - 0.5;
      if (!land && runStart !== null) {
        const runEnd = gy - 0.5;
        const midGy = (runStart + runEnd) * 0.5;
        drawCoastalGradientStrip(
          pt(edge, runStart),
          pt(edge + 5.2, runStart),
          pt(edge + 5.2, runEnd),
          pt(edge, runEnd),
          pt(edge, midGy),
          pt(edge + 5.2, midGy)
        );
        runStart = null;
      }
    }

    if (!isOverlay && !isMacroLOD) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // 0) 浅海若隐若现的柔和深青浅滩渐变柔影（径向羽化至全透明，杜绝生硬椭圆色斑！）
      const reefs = [
        [6, edge + 2.0, 2.2, 1.0],
        [15, edge + 2.4, 2.6, 1.2],
        [43, edge + 2.0, 2.0, 1.0],
        [edge + 2.2, 25, 1.2, 2.2],
        [edge + 2.5, 37, 1.3, 2.5],
      ];
      for (const [rx, ry, rw, rh] of reefs) {
        const [sx, sy] = pt(rx, ry);
        if (sx < -90 || sx > this.W + 90 || sy < -60 || sy > H + 60) continue;
        const radX = Math.max(4, rw * ISO_TW * 0.55 * s);
        const radY = Math.max(2, rh * ISO_TH * 0.65 * s);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(-0.22);
        ctx.scale(1, radY / radX);
        const rg = ctx.createRadialGradient(0, 0, radX * 0.1, 0, 0, radX);
        rg.addColorStop(0, night > 0.4 ? 'rgba(4, 20, 38, 0.06)' : 'rgba(9, 68, 104, 0.045)');
        rg.addColorStop(0.6, night > 0.4 ? 'rgba(4, 20, 38, 0.02)' : 'rgba(9, 68, 104, 0.018)');
        rg.addColorStop(1, 'rgba(9, 68, 104, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, radX, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 1) 有机扇贝状双层拍岸白沫浪花与潮汐回涌泡沫带
      const drawOrganicSurf = (runs, isPrimary) => {
        const foamCol = night > 0.4 ? '186,230,253' : '255,255,255';
        for (const pts of runs) {
          if (pts.length < 2) continue;
          // 柔和半透明碎浪白晕底座
          ctx.strokeStyle = `rgba(${foamCol}, ${isPrimary ? (night > 0.4 ? 0.22 : 0.34) : night > 0.4 ? 0.12 : 0.18})`;
          ctx.lineWidth = Math.max(1.6, (isPrimary ? 5.2 : 3.0) * s);
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) {
            const mx = (pts[i - 1][0] + pts[i][0]) * 0.5;
            const my = (pts[i - 1][1] + pts[i][1]) * 0.5;
            ctx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], mx, my);
          }
          ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
          ctx.stroke();

          // 锐利浪尖泡沫蕾丝线
          ctx.strokeStyle = `rgba(${foamCol}, ${isPrimary ? (night > 0.4 ? 0.52 : 0.8) : night > 0.4 ? 0.24 : 0.4})`;
          ctx.lineWidth = Math.max(1.0, (isPrimary ? 1.85 : 1.15) * s);
          ctx.stroke();

          // 沿浪缘点缀有机起泡白沫颗粒
          if (isPrimary) {
            ctx.fillStyle = `rgba(${foamCol}, ${night > 0.4 ? 0.36 : 0.58})`;
            for (let i = 0; i < pts.length; i += 2) {
              const [fx, fy] = pts[i];
              if (fx < -20 || fx > this.W + 20 || fy < -20 || fy > H + 20) continue;
              ctx.beginPath();
              ctx.ellipse(fx, fy, Math.max(0.5, (2.6 + (i % 3) * 0.9) * s), Math.max(0.5, 1.15 * s), -0.3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      };

      const buildCoastalRuns = (isSouth) => {
        const pRuns = [];
        const sRuns = [];
        let curP = [];
        let curS = [];
        const start = isSouth ? -12 : 18;
        const end = MAX_GRID_SIZE - 1;
        for (let k = start; k <= end; k += 0.5) {
          const idx = Math.floor(k);
          const land = isSouth ? isOuterSouthLand(idx) : isOuterEastLand(idx);
          if (land) {
            const tide = Math.sin(t * 1.45 + k * 0.22) * 0.14;
            const scallop = Math.sin(t * 2.35 + k * 0.95) * 0.09 + Math.cos(k * 1.7) * 0.06;
            const w2 = Math.cos(t * 1.65 + k * 0.58) * 0.14;
            curP.push(isSouth ? pt(k, edge + 0.3 + tide + scallop) : pt(edge + 0.3 + tide + scallop, k));
            curS.push(isSouth ? pt(k, edge + 1.1 + w2) : pt(edge + 1.1 + w2, k));
          } else if (curP.length) {
            pRuns.push(curP);
            sRuns.push(curS);
            curP = [];
            curS = [];
          }
        }
        if (curP.length) {
          pRuns.push(curP);
          sRuns.push(curS);
        }
        return [pRuns, sRuns];
      };
      const [southP, southS] = buildCoastalRuns(true);
      const [eastP, eastS] = buildCoastalRuns(false);
      drawOrganicSurf(southS, false);
      drawOrganicSurf(southP, true);
      drawOrganicSurf(eastS, false);
      drawOrganicSurf(eastP, true);

      // 2) 外海远洋涌浪、浮标与帆船/游艇已统一迁入 Pass A2 `_drawContinuousOcean`，实现跨海界零截断连贯海面波浪与精致等距船只！
      ctx.restore();
    }

    // ---- B. 西缘洲际四车道高速公路干线与互通立交 ----
    const hwRow = eng.mapDef.highwayRow ?? 23;
    const hwStart = pt(-1.85, -18);
    const hwEnd = pt(-1.85, MAX_GRID_SIZE + 16);

    const drawRoadRibbon = (a, b, width, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    };

    const asphaltCol = isBlueprint ? '#D5E4F7' : isOverlay ? '#273449' : lerpColor('#353F4B', '#18212E', night * 0.7);
    const shoulderCol = isBlueprint ? '#9DB9DC' : isOverlay ? '#3B4A62' : lerpColor('#CBD5E1', '#334155', night * 0.65);
    const medianCol = isBlueprint ? '#FFFFFF' : isOverlay ? '#64748B' : '#F59E0B';

    drawRoadRibbon(hwStart, hwEnd, Math.max(4, 24 * s), shoulderCol);
    drawRoadRibbon(hwStart, hwEnd, Math.max(3, 19 * s), asphaltCol);
    if (!isMacroLOD) {
      drawRoadRibbon(hwStart, hwEnd, Math.max(1, 1.8 * s), medianCol);
      const icCenter = pt(-1.85, hwRow);
      const rampEntry = pt(-0.35, hwRow);
      drawRoadRibbon(pt(-16, hwRow), rampEntry, 15 * s, shoulderCol);
      drawRoadRibbon(pt(-16, hwRow), rampEntry, 11.5 * s, asphaltCol);
      ctx.save();
      ctx.strokeStyle = shoulderCol;
      ctx.lineWidth = 8.5 * s;
      ctx.beginPath();
      ctx.ellipse(icCenter[0] - 11 * s, icCenter[1] - 11 * s, 14 * s, 7.5 * s, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = asphaltCol;
      ctx.lineWidth = 6 * s;
      ctx.stroke();
      ctx.restore();
    }

    // ---- C. 外围自然林木（视口裁剪避免多余绘制）----
    if (!isMacroLOD) {
      for (const [tx, ty, kind, scaleMul] of SCENIC_TREES) {
        const [sx, sy] = pt(tx, ty);
        if (sx < -60 || sx > this.W + 60 || sy < -60 || sy > H + 60) continue;
        this._drawScenicTree(ctx, sx, sy, s * scaleMul, kind, isBlueprint, isOverlay, night);
      }
    }
  }

  _drawMunicipalBorder(ctx, eng, cam, H, isBlueprint, vis = null) {
    const isUnlocked = (gx, gy) => {
      const t = eng.tileAt(gx, gy);
      return !!(t && t.unlocked);
    };
    const isOobOcean = (gx, gy) => gy >= MAX_GRID_SIZE || (gx >= MAX_GRID_SIZE && gy >= 18);
    const minGx = vis ? vis.minGx : 0;
    const maxGx = vis ? vis.maxGx : MAX_GRID_SIZE - 1;
    const minGy = vis ? vis.minGy : 0;
    const maxGy = vis ? vis.maxGy : MAX_GRID_SIZE - 1;
    const night = eng.getNightFactor ? eng.getNightFactor() : 0;
    const landSegs = [];
    const innerSeaSegs = [];
    const outerSeaSegs = [];
    const pushEdge = (tile, nx, ny, ax, ay, bx, by) => {
      const a = this.gridToScreen(ax, ay, cam, H);
      const b = this.gridToScreen(bx, by, cam, H);
      if (tile.terrain === 'water') {
        if (isOobOcean(nx, ny)) {
          outerSeaSegs.push([a, b]);
          return;
        }
        const nb = eng.tileAt(nx, ny);
        if (nb && nb.terrain === 'water') {
          innerSeaSegs.push([a, b]);
          return;
        }
      }
      landSegs.push([a, b]);
    };

    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const tile = eng.tileAt(gx, gy);
        if (!tile || !tile.unlocked) continue;
        if (!isUnlocked(gx, gy - 1)) pushEdge(tile, gx, gy - 1, gx - 0.5, gy - 0.5, gx + 0.5, gy - 0.5);
        if (!isUnlocked(gx + 1, gy)) pushEdge(tile, gx + 1, gy, gx + 0.5, gy - 0.5, gx + 0.5, gy + 0.5);
        if (!isUnlocked(gx, gy + 1)) pushEdge(tile, gx, gy + 1, gx + 0.5, gy + 0.5, gx - 0.5, gy + 0.5);
        if (!isUnlocked(gx - 1, gy)) pushEdge(tile, gx - 1, gy, gx - 0.5, gy + 0.5, gx - 0.5, gy - 0.5);
      }
    }

    const strokeBucket = (segs, style, width, dash) => {
      if (!segs.length) return;
      ctx.save();
      ctx.setLineDash(dash);
      ctx.lineCap = 'round';
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i < segs.length; i++) {
        const [a, b] = segs[i];
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
      }
      ctx.stroke();
      ctx.restore();
    };

    // 陆地边界保持高清晰白虚线，海洋水域边界改为柔雅海图浅青虚线（外海永久海界尤为轻柔，消除横切大海的生硬白杠！）
    strokeBucket(landSegs, isBlueprint ? 'rgba(59, 130, 246, 0.72)' : 'rgba(255, 255, 255, 0.80)', 1.9, [7, 6]);
    strokeBucket(
      innerSeaSegs,
      isBlueprint ? 'rgba(59, 130, 246, 0.46)' : night > 0.45 ? 'rgba(147, 213, 252, 0.34)' : 'rgba(205, 240, 255, 0.44)',
      1.4,
      [5, 7]
    );
    strokeBucket(
      outerSeaSegs,
      isBlueprint ? 'rgba(59, 130, 246, 0.36)' : night > 0.45 ? 'rgba(125, 211, 252, 0.22)' : 'rgba(186, 232, 255, 0.28)',
      1.2,
      [4, 8]
    );
  }

  // 绘制可扩建 4×4 新区轮廓、四角勘测红旗与交互式浮动「🔓 扩地 / 🔒」胶囊
  _drawExpansionParcels(ctx, game, eng, cam, H, t, drawBadgesOnly) {
    const inExpandMode = game.buildPanel === 'expand';
    // 新手第 01 章引导期间保持清爽原地图，待引导完成或主动打开扩建模式后再亮出全部可扩建新区！
    if (game.guideline.active && !inExpandMode) return;
    const hideBadges = !!game.pendingPlacement || !!game.pendingRoad || (!!game.buildPanel && !inExpandMode);

    for (const sec of LAND_SECTORS) {
      if (eng.isSectorUnlocked(sec.sx, sec.sy)) continue;
      const info = eng.canExpandSector(sec.sx, sec.sy);
      if (!info.adjacent && !inExpandMode) continue;

      const isSel = !!(game.selectedExpansion && game.selectedExpansion.sx === sec.sx && game.selectedExpansion.sy === sec.sy);
      const p0 = this.gridToScreen(sec.x0 - 0.5, sec.y0 - 0.5, cam, H);
      const p1 = this.gridToScreen(sec.x1 + 0.5, sec.y0 - 0.5, cam, H);
      const p2 = this.gridToScreen(sec.x1 + 0.5, sec.y1 + 0.5, cam, H);
      const p3 = this.gridToScreen(sec.x0 - 0.5, sec.y1 + 0.5, cam, H);

      if (!drawBadgesOnly) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();

        if (isSel) {
          const pulse = 0.55 + 0.45 * Math.sin(t * 5);
          ctx.fillStyle = info.ok ? `rgba(52, 211, 153, ${0.22 + pulse * 0.1})` : 'rgba(251, 191, 36, 0.2)';
          ctx.fill();
          ctx.strokeStyle = info.ok ? '#4ADE80' : '#FBBF24';
          ctx.lineWidth = 2.8;
          ctx.stroke();
        } else if (info.adjacent) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + sec.sx + sec.sy);
          ctx.fillStyle = info.ok
            ? `rgba(52, 211, 153, ${inExpandMode ? 0.14 + pulse * 0.08 : 0.07 + pulse * 0.05})`
            : 'rgba(15, 23, 42, 0.06)';
          ctx.fill();
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = info.ok ? 'rgba(74, 222, 128, 0.88)' : 'rgba(255, 255, 255, 0.58)';
          ctx.lineWidth = info.ok ? 2 : 1.5;
          ctx.stroke();
        } else if (inExpandMode) {
          ctx.setLineDash([3, 7]);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      // Pass 2 (前置层)：选中地块四角插高对比红/琥珀勘测旗 + 邻接地块浮动锁/扩地交互胶囊
      if (isSel) {
        const flagCol = info.ok ? '#EF4444' : '#F59E0B';
        this._drawSurveyFlag(ctx, sec.x0, sec.y0, cam, H, flagCol);
        this._drawSurveyFlag(ctx, sec.x1, sec.y0, cam, H, flagCol);
        this._drawSurveyFlag(ctx, sec.x1, sec.y1, cam, H, flagCol);
        this._drawSurveyFlag(ctx, sec.x0, sec.y1, cam, H, flagCol);
      }

      if (hideBadges || !info.adjacent) continue;
      const [cx, cy] = this.gridToScreen(sec.x0 + (SECTOR_SIZE - 1) * 0.5, sec.y0 + (SECTOR_SIZE - 1) * 0.5, cam, H);
      const bottomSafe = game.selectedExpansion ? H - 186 : inExpandMode ? H - 166 : H - (this.isLandscape ? 88 : 105);
      const rightSafe = this.isLandscape ? this.W - 185 : this.W - 44;
      if (cx < 44 || cx > rightSafe || cy < 72 || cy > bottomSafe) continue;

      const bob = info.ok ? Math.sin(t * 4 + sec.sx * 1.1 + sec.sy) * 2.5 : 0;
      const py = cy - 4 + bob;
      const txt = info.ok
        ? `🔓 扩地 $${sec.cost}`
        : eng.mayorTier < sec.reqTier
          ? `🔒 Lv.${sec.reqTier} · $${sec.cost}`
          : `🔒 $${sec.cost}`;
      ctx.save();
      ctx.font = `800 10.5px ${FONT}`;
      const pillW = Math.max(78, Math.ceil(ctx.measureText(txt).width + 18));
      const pillH = 24;
      roundRect(ctx, cx - pillW / 2, py - pillH / 2, pillW, pillH, 12);
      ctx.fillStyle = isSel
        ? 'rgba(6, 95, 70, 0.96)'
        : info.ok
          ? 'rgba(6, 78, 59, 0.9)'
          : 'rgba(15, 23, 42, 0.82)';
      ctx.fill();
      ctx.strokeStyle = isSel ? '#FEF08A' : info.ok ? '#4ADE80' : eng.mayorTier < sec.reqTier ? '#94A3B8' : '#FBBF24';
      ctx.lineWidth = isSel ? 2 : 1.4;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = info.ok ? '#ECFDF5' : '#F8FAFC';
      ctx.fillText(txt, cx, py + 0.5);
      ctx.restore();

      this._addBtn(cx - pillW / 2, py - pillH / 2, pillW, pillH, `扩地:${sec.id}`, () =>
        game.selectExpansionSector(sec.sx, sec.sy, { focus: false })
      );
    }
  }

  // 预计算并按地图缓存 48×48 水文元数据：海洋/河流/泻湖分类、离岸水深、8向岸线圆角与河口融合、陆地临水潮汐/河岸生态标记
  _getWaterMeta(eng) {
    const key = eng.mapId || 'default';
    const cached = this._waterMetaCache.get(key);
    if (cached) return cached;

    const N = MAX_GRID_SIZE;
    const total = N * N;
    const isWaterGrid = new Uint8Array(total);
    const isSandGrid = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
      const t = eng.grid[i];
      if (!t) continue;
      if (t.terrain === 'water') isWaterGrid[i] = 1;
      else if (t.terrain === 'sand') isSandGrid[i] = 1;
    }

    const isOobOcean = (x, y) => y >= N || (x >= N && y >= 18);
    const isWaterAt = (x, y) => {
      if (x < 0 || y < 0 || x >= N || y >= N) return isOobOcean(x, y);
      return isWaterGrid[y * N + x] === 1;
    };

    // 1) 连通分量识别独立小型内湾泻湖 (lagoon)
    const compId = new Int32Array(total).fill(-1);
    const compIsLagoon = [];
    let cid = 0;
    const queue = [];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        if (!isWaterGrid[idx] || compId[idx] !== -1) continue;
        let touchesEdge = false;
        let size = 0;
        queue.length = 0;
        queue.push(idx);
        compId[idx] = cid;
        for (let head = 0; head < queue.length; head++) {
          const cur = queue[head];
          const cx = cur % N;
          const cy = (cur - cx) / N;
          size++;
          if (cx === 0 || cy === 0 || cx === N - 1 || cy === N - 1) touchesEdge = true;
          const nbs = [
            [cx, cy - 1],
            [cx + 1, cy],
            [cx, cy + 1],
            [cx - 1, cy],
          ];
          for (const [nx, ny] of nbs) {
            if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
            const nIdx = ny * N + nx;
            if (isWaterGrid[nIdx] && compId[nIdx] === -1) {
              compId[nIdx] = cid;
              queue.push(nIdx);
            }
          }
        }
        compIsLagoon.push(!touchesEdge && size <= 16);
        cid++;
      }
    }

    // 2) 分类 ocean / river / lagoon 并计算离岸水深 depth (0=浅岸, 1=中水, 2+=深海) 与 8 向岸线掩码
    const meta = new Array(total).fill(null);
    const depthArr = new Int16Array(total).fill(-1);
    const bfsQ = [];
    const isArchipelago = eng.mapId === 'emerald_coast';
    const cardDirs = [
      [1, 0, -1],
      [2, 1, 0],
      [4, 0, 1],
      [8, -1, 0],
    ];
    const diagDirs = [
      [1, 1, -1],  // NE
      [2, 1, 1],   // SE
      [4, -1, 1],  // SW
      [8, -1, -1], // NW
    ];

    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        if (!isWaterGrid[idx]) continue;

        let kind = 'river';
        if (compIsLagoon[compId[idx]]) {
          kind = 'lagoon';
        } else if (isArchipelago) {
          kind = 'ocean';
        } else {
          // 狭长入海河口通道（左右 2 格内皆为陆地/沙滩）保持归类为 river，避免海湾浅青矩形块与拍岸白沫拦腰截断河口！
          const hasLandL = !isWaterAt(x - 1, y) || !isWaterAt(x - 2, y);
          const hasLandR = !isWaterAt(x + 1, y) || !isWaterAt(x + 2, y);
          if (hasLandL && hasLandR) {
            kind = 'river';
          } else {
            let wCount5 = 0;
            for (let dy = -2; dy <= 2; dy++) {
              for (let dx = -2; dx <= 2; dx++) {
                if (isWaterAt(x + dx, y + dy)) wCount5++;
              }
            }
            kind = wCount5 >= 12 ? 'ocean' : 'river';
          }
        }

        let landMask = 0;
        let sandMask = 0;
        for (const [bit, dx, dy] of cardDirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (!isWaterAt(nx, ny)) {
            landMask |= bit;
            if (nx >= 0 && ny >= 0 && nx < N && ny < N && isSandGrid[ny * N + nx]) {
              sandMask |= bit;
            }
          }
        }
        let diagLandMask = 0;
        for (const [bit, dx, dy] of diagDirs) {
          if (!isWaterAt(x + dx, y + dy)) diagLandMask |= bit;
        }

        if (landMask !== 0) {
          depthArr[idx] = 0;
          bfsQ.push(idx);
        }

        meta[idx] = {
          kind,
          depth: 0,
          landMask,
          sandMask,
          diagLandMask,
          nearOcean: false,
          estuaryBlend: 0,
          oceanEdgeMask: 0,
          riverMouthDist: 0,
          flowDx: 0,
          flowDy: 1,
          hasBoat: false,
        };
      }
    }

    for (let head = 0; head < bfsQ.length; head++) {
      const cur = bfsQ[head];
      const cx = cur % N;
      const cy = (cur - cx) / N;
      const d = depthArr[cur];
      for (const [, dx, dy] of cardDirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const nIdx = ny * N + nx;
        if (isWaterGrid[nIdx] && depthArr[nIdx] === -1) {
          depthArr[nIdx] = d + 1;
          bfsQ.push(nIdx);
        }
      }
    }

    // 3) 写入最终水深、河口渐变权重、顺流切向向量与内陆游船点位
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        const m = meta[idx];
        if (!m) continue;
        m.depth = depthArr[idx] >= 0 ? Math.min(3, depthArr[idx]) : 2;
        if (m.kind === 'river') {
          let fx = 0;
          let fy = 1.25;
          let oceanDist = 9;
          for (let dy = -3; dy <= 3; dy++) {
            for (let dx = -3; dx <= 3; dx++) {
              if (!dx && !dy) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
              const nm = meta[ny * N + nx];
              if (!nm) continue;
              if (nm.kind === 'ocean') {
                const dist = Math.abs(dx) + Math.abs(dy);
                if (dist < oceanDist) oceanDist = dist;
                if (dist <= 2) m.nearOcean = true;
              }
              if (nm.kind === 'river' && Math.abs(dx) <= 2 && Math.abs(dy) <= 2 && dy !== 0) {
                const w = 1 / (Math.abs(dx) + Math.abs(dy));
                if (dy > 0) {
                  fx += dx * 0.65 * w;
                  fy += dy * 0.9 * w;
                } else {
                  fx -= dx * 0.5 * w;
                  fy -= dy * 0.7 * w;
                }
              }
            }
          }
          const len = Math.hypot(fx, fy) || 1;
          m.flowDx = fx / len;
          m.flowDy = fy / len;
          m.estuaryBlend = oceanDist <= 1 ? 0.72 : oceanDist === 2 ? 0.44 : oceanDist === 3 ? 0.2 : 0;
          let oMask = 0;
          for (const [bit, dx, dy] of cardDirs) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < N && ny < N) {
              const nm = meta[ny * N + nx];
              if (nm && nm.kind === 'ocean') oMask |= bit;
            }
          }
          m.oceanEdgeMask = oMask;
          // 在开阔河段稀疏点缀内河轻舟（沿河道平滑巡游）
          if (y % 11 === 5 && (m.landMask === 8 || m.landMask === 0)) {
            m.hasBoat = true;
          }
        } else if (m.kind === 'ocean') {
          // 标记紧邻河口南侧 1~2 格的浅海过渡区，令河口顺滑融入海湾并消除块状深浅台阶
          const n1 = y > 0 ? meta[(y - 1) * N + x] : null;
          const n2 = y > 1 ? meta[(y - 2) * N + x] : null;
          if (n1 && n1.kind === 'river') m.riverMouthDist = 1;
          else if (n2 && n2.kind === 'river') m.riverMouthDist = 2;
          // 预计算平滑连续欧氏离岸距离 coastDist，用于自然浅水焦散、远洋涌浪分布与无断层过渡
          let minDistSq = 25;
          for (let dy = -4; dy <= 4; dy++) {
            for (let dx = -4; dx <= 4; dx++) {
              const dSq = dx * dx + dy * dy;
              if (dSq >= minDistSq) continue;
              if (!isWaterAt(x + dx, y + dy)) minDistSq = dSq;
            }
          }
          m.coastDist = Math.sqrt(minDistSq);
        }
      }
    }

    // 4) 为紧邻水域与沙滩的陆地格写入岸线感知数据（驱动海岸湿沙潮汐、草沙沙丘过渡与河畔芦苇微生态！）
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        if (isWaterGrid[idx]) continue;
        let riverMask = 0;
        let oceanMask = 0;
        let lagoonMask = 0;
        let grassMask = 0;
        const isSandHere = isSandGrid[idx] === 1;
        for (const [bit, dx, dy] of cardDirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N) {
            if (isOobOcean(nx, ny)) oceanMask |= bit;
            continue;
          }
          const nIdx = ny * N + nx;
          if (isSandHere && !isWaterGrid[nIdx] && !isSandGrid[nIdx]) {
            grassMask |= bit;
          }
          const wm = meta[nIdx];
          if (!wm) continue;
          if (wm.kind === 'river') riverMask |= bit;
          else if (wm.kind === 'ocean') oceanMask |= bit;
          else if (wm.kind === 'lagoon') lagoonMask |= bit;
        }
        if (riverMask || oceanMask || lagoonMask || grassMask) {
          meta[idx] = { kind: 'land', riverMask, oceanMask, lagoonMask, grassMask };
        }
      }
    }

    this._waterMetaCache.set(key, meta);
    return meta;
  }

  // 与 _drawTerrainTile 共享完全一致的地表草地/沙滩/丘陵配色，确保圆角河岸与圆弧海湾外侧地表零色差融合
  _getLandSurfaceColor(tile, wMeta, night) {
    if (!tile) return lerpColor('#65A03D', '#1B3632', night * 0.68);
    const checker = (tile.x + tile.y) % 2 === 0;
    const bioWave = (Math.sin(tile.x * 0.31 + tile.y * 0.23) * Math.cos(tile.x * 0.17 - tile.y * 0.29) + 1) * 0.5;
    if (tile.terrain === 'sand') {
      const sandDay = lerpColor('#F1DDA3', '#E4C782', bioWave * 0.55);
      return lerpColor(sandDay, '#3A414C', night * 0.68);
    }
    if (tile.terrain === 'hill') {
      const hillDay = lerpColor(checker ? '#5A9639' : '#559036', '#4D8733', bioWave * 0.5);
      return lerpColor(hillDay, '#18312D', night * 0.68);
    }
    const grassBase = lerpColor(checker ? '#69A440' : '#65A03D', '#5D9839', bioWave * 0.52);
    const rMask = wMeta?.kind === 'land' ? wMeta.riverMask || 0 : 0;
    const lushGrass = rMask ? lerpColor(grassBase, '#508E36', 0.28) : grassBase;
    return lerpColor(lushGrass, '#1B3632', night * 0.68);
  }

  // 选择性水体接缝菱形路径：仅对相邻水体边微扩 +0.85px 消除格缝，临陆边严格贴齐零溢边（彻底杜绝草坪青色发丝漏边！）
  _waterTilePath(ctx, sx, sy, tw, th, landMask, diagLandMask) {
    const eps = 0.85 / Math.max(12, tw);
    const eN = landMask & 1 ? 0 : eps;
    const eE = landMask & 2 ? 0 : eps;
    const eS = landMask & 4 ? 0 : eps;
    const eW = landMask & 8 ? 0 : eps;
    const nwU = -0.5 - (eW && !(eN && (diagLandMask & 8)) ? eW : 0);
    const nwV = -0.5 - (eN && !(eW && (diagLandMask & 8)) ? eN : 0);
    const neU = 0.5 + (eE && !(eN && (diagLandMask & 1)) ? eE : 0);
    const neV = -0.5 - (eN && !(eE && (diagLandMask & 1)) ? eN : 0);
    const seU = 0.5 + (eE && !(eS && (diagLandMask & 2)) ? eE : 0);
    const seV = 0.5 + (eS && !(eE && (diagLandMask & 2)) ? eS : 0);
    const swU = -0.5 - (eW && !(eS && (diagLandMask & 4)) ? eW : 0);
    const swV = 0.5 + (eS && !(eW && (diagLandMask & 4)) ? eS : 0);
    ctx.beginPath();
    ctx.moveTo(sx + (nwU - nwV) * tw, sy + (nwU + nwV) * th);
    ctx.lineTo(sx + (neU - neV) * tw, sy + (neU + neV) * th);
    ctx.lineTo(sx + (seU - seV) * tw, sy + (seU + seV) * th);
    ctx.lineTo(sx + (swU - swV) * tw, sy + (swU + swV) * th);
    ctx.closePath();
  }

  // 判定空置陆地拐角地块是否可圆滑削角形成自然内弯河湾（3=NE, 6=SE, 9=NW, 12=SW；有建筑/桥梁时保持方正岸线）
  _getCarvedRiverCoveMask(eng, waterMeta, gx, gy) {
    if (gx < 0 || gy < 0 || gx >= MAX_GRID_SIZE || gy >= MAX_GRID_SIZE) return 0;
    const tile = eng.tileAt(gx, gy);
    if (!tile || tile.terrain === 'water' || tile.terrain === 'sand') return 0;
    if (tile.building || getTrackOverlays(tile).length) return 0;
    const wm = waterMeta[tile.idx];
    if (!wm || wm.kind !== 'land' || wm.oceanMask) return 0;
    const rm = wm.riverMask || 0;
    if (rm !== 3 && rm !== 6 && rm !== 9 && rm !== 12) return 0;
    const checkPair = (dx1, dy1, dx2, dy2) => {
      const t1 = eng.tileAt(gx + dx1, gy + dy1);
      const t2 = eng.tileAt(gx + dx2, gy + dy2);
      const td = eng.tileAt(gx + dx1 + dx2, gy + dy1 + dy2);
      if (!t1 || !t2 || !td) return false;
      const m1 = waterMeta[t1.idx];
      const m2 = waterMeta[t2.idx];
      const md = waterMeta[td.idx];
      if (!m1 || !m2 || !md || m1.kind !== 'river' || m2.kind !== 'river' || md.kind !== 'river') return false;
      if (t1.building || t2.building || getTrackOverlays(t1).length || getTrackOverlays(t2).length) return false;
      return true;
    };
    if (rm === 3 && checkPair(0, -1, 1, 0)) return 3;
    if (rm === 6 && checkPair(0, 1, 1, 0)) return 6;
    if (rm === 12 && checkPair(0, 1, -1, 0)) return 12;
    if (rm === 9 && checkPair(0, -1, -1, 0)) return 9;
    return 0;
  }

  // 判定河道水格的外凸直角是否启用 1/4 圆弧圆角（bit0=NW, bit1=NE, bit2=SE, bit3=SW；桥墩格及紧邻引桥坡道角保持方正）
  _getRiverOuterCornerMask(eng, tile, wMeta) {
    if (!tile || !wMeta || wMeta.kind !== 'river') return 0;
    if (tile.building || getTrackOverlays(tile).length) return 0;
    const isRoadNb = (dx, dy) => {
      const nb = eng.tileAt(tile.x + dx, tile.y + dy);
      if (!nb) return false;
      if (nb.building && (FACILITY_MAP[nb.building.id]?.isRoad || FACILITY_MAP[nb.building.id]?.isTrack)) return true;
      return getTrackOverlays(nb).length > 0;
    };
    const lm = wMeta.landMask || 0;
    const sm = wMeta.sandMask || 0;
    let out = 0;
    if ((lm & 9) === 9 && !(sm & 9) && !isRoadNb(0, -1) && !isRoadNb(-1, 0)) out |= 1;
    if ((lm & 3) === 3 && !(sm & 3) && !isRoadNb(0, -1) && !isRoadNb(1, 0)) out |= 2;
    if ((lm & 6) === 6 && !(sm & 6) && !isRoadNb(0, 1) && !isRoadNb(1, 0)) out |= 4;
    if ((lm & 12) === 12 && !(sm & 12) && !isRoadNb(0, 1) && !isRoadNb(-1, 0)) out |= 8;
    return out;
  }

  // 判定空置海岸陆地/沙滩外凸直角是否可削角形成柔美 C1 连续岬角（3=NE, 6=SE, 9=NW, 12=SW；有建筑/路轨/临河时保持方正）
  _getCarvedOceanCoveMask(eng, waterMeta, gx, gy) {
    if (gx < 0 || gy < 0 || gx >= MAX_GRID_SIZE || gy >= MAX_GRID_SIZE) return 0;
    const tile = eng.tileAt(gx, gy);
    if (!tile || tile.terrain === 'water') return 0;
    if (tile.building || getTrackOverlays(tile).length) return 0;
    const wm = waterMeta[tile.idx];
    if (!wm || wm.kind !== 'land' || wm.riverMask) return 0;
    const om = wm.oceanMask || 0;
    if (om !== 3 && om !== 6 && om !== 9 && om !== 12) return 0;
    const isOobOcean = (x, y) => y >= MAX_GRID_SIZE || (x >= MAX_GRID_SIZE && y >= 18);
    const isOpenOceanAt = (x, y) => {
      if (x < 0 || y < 0 || x >= MAX_GRID_SIZE || y >= MAX_GRID_SIZE) return isOobOcean(x, y);
      const t = eng.tileAt(x, y);
      if (!t || t.terrain !== 'water') return false;
      if (t.building || getTrackOverlays(t).length) return false;
      const m = waterMeta[t.idx];
      return !!(m && m.kind === 'ocean');
    };
    const checkPair = (dx1, dy1, dx2, dy2) =>
      isOpenOceanAt(gx + dx1, gy + dy1) &&
      isOpenOceanAt(gx + dx2, gy + dy2) &&
      isOpenOceanAt(gx + dx1 + dx2, gy + dy1 + dy2);
    if (om === 3 && checkPair(0, -1, 1, 0)) return 3;
    if (om === 6 && checkPair(0, 1, 1, 0)) return 6;
    if (om === 12 && checkPair(0, 1, -1, 0)) return 12;
    if (om === 9 && checkPair(0, -1, -1, 0)) return 9;
    return 0;
  }

  // 判定海湾水格的内凹直角是否启用 1/4 圆弧圆角（bit0=NW, bit1=NE, bit2=SE, bit3=SW；桥梁与临路地块保持方正）
  _getOceanOuterCornerMask(eng, tile, wMeta) {
    if (!tile || !wMeta || wMeta.kind !== 'ocean') return 0;
    if (tile.building || getTrackOverlays(tile).length) return 0;
    const isBuiltNb = (dx, dy) => {
      const nb = eng.tileAt(tile.x + dx, tile.y + dy);
      if (!nb) return false;
      return !!(nb.building || getTrackOverlays(nb).length);
    };
    const lm = wMeta.landMask || 0;
    let out = 0;
    if ((lm & 9) === 9 && !isBuiltNb(0, -1) && !isBuiltNb(-1, 0)) out |= 1;
    if ((lm & 3) === 3 && !isBuiltNb(0, -1) && !isBuiltNb(1, 0)) out |= 2;
    if ((lm & 6) === 6 && !isBuiltNb(0, 1) && !isBuiltNb(1, 0)) out |= 4;
    if ((lm & 12) === 12 && !isBuiltNb(0, 1) && !isBuiltNb(-1, 0)) out |= 8;
    return out;
  }

  // 统一无格缝 2.5D 连续海岸与远洋渲染管线（C1 连续弯曲海湾岬角、多阶光学水深渐层、无断点三层拍岸泡沫、跨界世界空间自然涌浪、浮标与立体等距帆船/游艇）
  _drawContinuousOcean(ctx, eng, waterMeta, cam, H, W, vis, tw, th, night, t, isMacroLOD) {
    const vp = this.getViewport(H, W);
    const baseX = vp.cx + cam.panX;
    const baseY = vp.cy - (MAX_GRID_SIZE - 1) * th + cam.panY;
    const toX = (gx, gy) => baseX + (gx - gy) * tw;
    const toY = (gx, gy) => baseY + (gx + gy) * th;
    const s = tw / ISO_TW;
    const K = 0.55228475;
    const eps = 0.9 / Math.max(12, tw);
    const edge = MAX_GRID_SIZE - 0.5;
    const duskWarmth = Math.sin(Math.min(1, Math.max(0, night / 0.85)) * Math.PI);

    const hash01 = (a, b) => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
      return v - Math.floor(v);
    };

    const isOobOcean = (gx, gy) => gy >= MAX_GRID_SIZE || (gx >= MAX_GRID_SIZE && gy >= 18);
    const minGx = vis.minGx;
    const maxGx = vis.maxGx;
    const minGy = vis.minGy;
    const maxGy = vis.maxGy;

    // 精确求取当前屏幕四角对应的连续世界网格包围盒（同时覆盖内海与外海！）
    const cTL = this._isoScreenToGridFloat(-40, -40, cam, H, W);
    const cTR = this._isoScreenToGridFloat(W + 40, -40, cam, H, W);
    const cBL = this._isoScreenToGridFloat(-40, H + 40, cam, H, W);
    const cBR = this._isoScreenToGridFloat(W + 40, H + 40, cam, H, W);
    const viewMinGx = Math.min(cTL.x, cTR.x, cBL.x, cBR.x) - 2;
    const viewMaxGx = Math.max(cTL.x, cTR.x, cBL.x, cBR.x) + 2;
    const viewMinGy = Math.min(cTL.y, cTR.y, cBL.y, cBR.y) - 2;
    const viewMaxGy = Math.max(cTL.y, cTR.y, cBL.y, cBR.y) + 2;
    const hasOuterOceanInView = viewMaxGy > edge - 1.5 || (viewMaxGx > edge - 1.5 && viewMaxGy > 17);

    const oceanTiles = [];
    const coveMap = new Map();
    const carvedCoves = [];
    let minSX = Infinity;
    let maxSX = -Infinity;
    let minSY = Infinity;
    let maxSY = -Infinity;

    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const tile = eng.tileAt(gx, gy);
        if (!tile) continue;
        const wm = waterMeta[tile.idx];
        if (!wm) continue;
        const sx = toX(gx, gy);
        const sy = toY(gx, gy);
        if (sx < -tw * 3.4 || sx > W + tw * 3.4 || sy < -th * 5.2 || sy > H + th * 6.2) continue;
        if (tile.terrain === 'water' && wm.kind === 'ocean') {
          const outerMask = this._getOceanOuterCornerMask(eng, tile, wm);
          const hasBridge = !!(tile.building || getTrackOverlays(tile).length);
          oceanTiles.push({ gx, gy, sx, sy, tile, wm, outerMask, hasBridge });
          if (sx < minSX) minSX = sx;
          if (sx > maxSX) maxSX = sx;
          if (sy < minSY) minSY = sy;
          if (sy > maxSY) maxSY = sy;
        } else if (wm.kind === 'land' && wm.oceanMask && !wm.riverMask) {
          const cm = this._getCarvedOceanCoveMask(eng, waterMeta, gx, gy);
          if (cm) {
            coveMap.set(tile.idx, cm);
            carvedCoves.push({ gx, gy, sx, sy, tile, cm });
          }
        }
      }
    }

    if (oceanTiles.length === 0 && !hasOuterOceanInView) return;

    const getCoveAt = (gx, gy) => {
      if (gx < 0 || gy < 0 || gx >= MAX_GRID_SIZE || gy >= MAX_GRID_SIZE) return 0;
      const idx = gy * MAX_GRID_SIZE + gx;
      if (coveMap.has(idx)) return coveMap.get(idx);
      const cm = this._getCarvedOceanCoveMask(eng, waterMeta, gx, gy);
      coveMap.set(idx, cm);
      return cm;
    };

    const addQuarterArc = (ax, ay, cx, cy, bx, by) => {
      const c1x = ax + (cx - ax) * K;
      const c1y = ay + (cy - ay) * K;
      const c2x = bx + (cx - bx) * K;
      const c2y = by + (cy - by) * K;
      ctx.bezierCurveTo(toX(c1x, c1y), toY(c1x, c1y), toX(c2x, c2y), toY(c2x, c2y), toX(bx, by), toY(bx, by));
    };

    const fogStyle = night > 0.4 ? 'rgba(15, 23, 42, 0.34)' : 'rgba(226, 245, 255, 0.22)';

    // ---- 1) 内凹圆弧海湾外侧沙滩/草坡补底（与相邻沙滩/草坪零色差零缝隙） ----
    const fillOuterCornerLand = (p1x, p1y, vx, vy, p2x, p2y, nb1, nb2) => {
      const c1 = nb1 ? this._getLandSurfaceColor(nb1, waterMeta[nb1.idx], night) : null;
      const c2 = nb2 ? this._getLandSurfaceColor(nb2, waterMeta[nb2.idx], night) : null;
      const isSandCorner = (nb1 && nb1.terrain === 'sand') || (nb2 && nb2.terrain === 'sand');
      const fillCol = isSandCorner
        ? lerpColor('#DCBA74', '#343D48', night * 0.7)
        : c1 && c2
          ? lerpColor(c1, c2, 0.5)
          : c1 || c2 || lerpColor('#65A03D', '#1B3632', night * 0.68);
      ctx.beginPath();
      ctx.moveTo(toX(p1x, p1y), toY(p1x, p1y));
      ctx.lineTo(toX(vx, vy), toY(vx, vy));
      ctx.lineTo(toX(p2x, p2y), toY(p2x, p2y));
      ctx.closePath();
      ctx.fillStyle = fillCol;
      ctx.fill();
      const locked1 = !!(nb1 && !nb1.unlocked);
      const locked2 = !!(nb2 && !nb2.unlocked);
      if (locked1 || locked2) {
        ctx.save();
        if (locked1 !== locked2) ctx.globalAlpha = 0.5;
        ctx.fillStyle = fogStyle;
        ctx.fill();
        ctx.restore();
      }
    };

    for (const ot of oceanTiles) {
      const om = ot.outerMask;
      if (!om) continue;
      const { gx, gy } = ot;
      if (om & 1) {
        fillOuterCornerLand(gx - 0.5, gy, gx - 0.5, gy - 0.5, gx, gy - 0.5, eng.tileAt(gx - 1, gy), eng.tileAt(gx, gy - 1));
      }
      if (om & 2) {
        fillOuterCornerLand(gx, gy - 0.5, gx + 0.5, gy - 0.5, gx + 0.5, gy, eng.tileAt(gx, gy - 1), eng.tileAt(gx + 1, gy));
      }
      if (om & 4) {
        fillOuterCornerLand(gx + 0.5, gy, gx + 0.5, gy + 0.5, gx, gy + 0.5, eng.tileAt(gx + 1, gy), eng.tileAt(gx, gy + 1));
      }
      if (om & 8) {
        fillOuterCornerLand(gx, gy + 0.5, gx - 0.5, gy + 0.5, gx - 0.5, gy, eng.tileAt(gx, gy + 1), eng.tileAt(gx - 1, gy));
      }
    }

    // ---- 2) 收集顺时针定向海岸线链（行进方向右侧为海、左侧为岸，直岸与圆弧湾角 C1 连续相切！） ----
    const segs = [];
    for (const ot of oceanTiles) {
      const { gx, gy, wm, outerMask, hasBridge } = ot;
      const lm = wm.landMask || 0;
      const sm = wm.sandMask || 0;
      const rNW = !!(outerMask & 1);
      const rNE = !!(outerMask & 2);
      const rSE = !!(outerMask & 4);
      const rSW = !!(outerMask & 8);

      if (lm & 8) {
        const isSand = !!(sm & 8);
        const nbCove = getCoveAt(gx - 1, gy);
        if (!rSW && nbCove !== 6) segs.push({ ax: gx - 0.5, ay: gy + 0.5, bx: gx - 0.5, by: gy, curved: false, isSand, hasBridge, gx, gy });
        if (!rNW && nbCove !== 3) segs.push({ ax: gx - 0.5, ay: gy, bx: gx - 0.5, by: gy - 0.5, curved: false, isSand, hasBridge, gx, gy });
      }
      if (lm & 1) {
        const isSand = !!(sm & 1);
        const nbCove = getCoveAt(gx, gy - 1);
        if (!rNW && nbCove !== 12) segs.push({ ax: gx - 0.5, ay: gy - 0.5, bx: gx, by: gy - 0.5, curved: false, isSand, hasBridge, gx, gy });
        if (!rNE && nbCove !== 6) segs.push({ ax: gx, ay: gy - 0.5, bx: gx + 0.5, by: gy - 0.5, curved: false, isSand, hasBridge, gx, gy });
      }
      if (lm & 2) {
        const isSand = !!(sm & 2);
        const nbCove = getCoveAt(gx + 1, gy);
        if (!rNE && nbCove !== 9) segs.push({ ax: gx + 0.5, ay: gy - 0.5, bx: gx + 0.5, by: gy, curved: false, isSand, hasBridge, gx, gy });
        if (!rSE && nbCove !== 12) segs.push({ ax: gx + 0.5, ay: gy, bx: gx + 0.5, by: gy + 0.5, curved: false, isSand, hasBridge, gx, gy });
      }
      if (lm & 4) {
        const isSand = !!(sm & 4);
        const nbCove = getCoveAt(gx, gy + 1);
        if (!rSE && nbCove !== 3) segs.push({ ax: gx + 0.5, ay: gy + 0.5, bx: gx, by: gy + 0.5, curved: false, isSand, hasBridge, gx, gy });
        if (!rSW && nbCove !== 9) segs.push({ ax: gx, ay: gy + 0.5, bx: gx - 0.5, by: gy + 0.5, curved: false, isSand, hasBridge, gx, gy });
      }

      if (rNW) segs.push({ ax: gx - 0.5, ay: gy, cx: gx - 0.5, cy: gy - 0.5, bx: gx, by: gy - 0.5, curved: true, isSand: !!(sm & 9), hasBridge: false, gx, gy });
      if (rNE) segs.push({ ax: gx, ay: gy - 0.5, cx: gx + 0.5, cy: gy - 0.5, bx: gx + 0.5, by: gy, curved: true, isSand: !!(sm & 3), hasBridge: false, gx, gy });
      if (rSE) segs.push({ ax: gx + 0.5, ay: gy, cx: gx + 0.5, cy: gy + 0.5, bx: gx, by: gy + 0.5, curved: true, isSand: !!(sm & 6), hasBridge: false, gx, gy });
      if (rSW) segs.push({ ax: gx, ay: gy + 0.5, cx: gx - 0.5, cy: gy + 0.5, bx: gx - 0.5, by: gy, curved: true, isSand: !!(sm & 12), hasBridge: false, gx, gy });
    }

    for (const cv of carvedCoves) {
      const { gx, gy, cm, tile } = cv;
      const isSand = tile.terrain === 'sand';
      if (cm === 3) {
        segs.push({ ax: gx + 0.5, ay: gy, cx: gx + 0.5, cy: gy - 0.5, bx: gx, by: gy - 0.5, curved: true, isSand, hasBridge: false, gx, gy });
      } else if (cm === 6) {
        segs.push({ ax: gx, ay: gy + 0.5, cx: gx + 0.5, cy: gy + 0.5, bx: gx + 0.5, by: gy, curved: true, isSand, hasBridge: false, gx, gy });
      } else if (cm === 12) {
        segs.push({ ax: gx - 0.5, ay: gy, cx: gx - 0.5, cy: gy + 0.5, bx: gx, by: gy + 0.5, curved: true, isSand, hasBridge: false, gx, gy });
      } else if (cm === 9) {
        segs.push({ ax: gx, ay: gy - 0.5, cx: gx - 0.5, cy: gy - 0.5, bx: gx - 0.5, by: gy, curved: true, isSand, hasBridge: false, gx, gy });
      }
    }

    const ptKey = (x, y) => `${Math.round(x * 2)},${Math.round(y * 2)}`;
    const outMap = new Map();
    const inDeg = new Map();
    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i];
      const sk = ptKey(sg.ax, sg.ay);
      const ek = ptKey(sg.bx, sg.by);
      if (!outMap.has(sk)) outMap.set(sk, []);
      outMap.get(sk).push(i);
      inDeg.set(ek, (inDeg.get(ek) || 0) + 1);
    }
    const used = new Uint8Array(segs.length);
    const chains = [];
    const buildChain = (startIdx) => {
      const ch = [];
      let idx = startIdx;
      while (idx !== -1 && !used[idx]) {
        used[idx] = 1;
        const sg = segs[idx];
        ch.push(sg);
        const ek = ptKey(sg.bx, sg.by);
        const list = outMap.get(ek);
        let next = -1;
        if (list) {
          for (let j = 0; j < list.length; j++) {
            if (!used[list[j]]) {
              next = list[j];
              break;
            }
          }
        }
        idx = next;
      }
      if (ch.length) chains.push(ch);
    };
    for (let i = 0; i < segs.length; i++) {
      if (!used[i] && !inDeg.get(ptKey(segs[i].ax, segs[i].ay))) buildChain(i);
    }
    for (let i = 0; i < segs.length; i++) {
      if (!used[i]) buildChain(i);
    }

    // 复用内海裁剪路径构建函数（同时服务内海本体渲染与跨海界统一涌浪裁剪！）
    const appendInGridOceanPaths = () => {
      for (const ot of oceanTiles) {
        const { gx, gy, wm, outerMask } = ot;
        const lm = wm.landMask || 0;
        const dm = wm.diagLandMask || 0;
        const rNW = !!(outerMask & 1);
        const rNE = !!(outerMask & 2);
        const rSE = !!(outerMask & 4);
        const rSW = !!(outerMask & 8);
        const eN = lm & 1 ? 0 : eps;
        const eE = lm & 2 ? 0 : eps;
        const eS = lm & 4 ? 0 : eps;
        const eW = lm & 8 ? 0 : eps;

        const nwBlock = !!(eN && eW && (dm & 8) && getCoveAt(gx - 1, gy - 1) !== 6);
        const neBlock = !!(eN && eE && (dm & 1) && getCoveAt(gx + 1, gy - 1) !== 12);
        const seBlock = !!(eS && eE && (dm & 2) && getCoveAt(gx + 1, gy + 1) !== 9);
        const swBlock = !!(eS && eW && (dm & 4) && getCoveAt(gx - 1, gy + 1) !== 3);

        if (rNW) {
          ctx.moveTo(toX(gx - 0.5, gy), toY(gx - 0.5, gy));
          addQuarterArc(gx - 0.5, gy, gx - 0.5, gy - 0.5, gx, gy - 0.5);
        } else {
          const vx = gx - 0.5 - (nwBlock ? 0 : eW);
          const vy = gy - 0.5 - (nwBlock ? 0 : eN);
          ctx.moveTo(toX(vx, vy), toY(vx, vy));
        }
        if (rNE) {
          ctx.lineTo(toX(gx, gy - 0.5), toY(gx, gy - 0.5));
          addQuarterArc(gx, gy - 0.5, gx + 0.5, gy - 0.5, gx + 0.5, gy);
        } else {
          const vx = gx + 0.5 + (neBlock ? 0 : eE);
          const vy = gy - 0.5 - (neBlock ? 0 : eN);
          ctx.lineTo(toX(vx, vy), toY(vx, vy));
        }
        if (rSE) {
          ctx.lineTo(toX(gx + 0.5, gy), toY(gx + 0.5, gy));
          addQuarterArc(gx + 0.5, gy, gx + 0.5, gy + 0.5, gx, gy + 0.5);
        } else {
          const vx = gx + 0.5 + (seBlock ? 0 : eE);
          const vy = gy + 0.5 + (seBlock ? 0 : eS);
          ctx.lineTo(toX(vx, vy), toY(vx, vy));
        }
        if (rSW) {
          ctx.lineTo(toX(gx, gy + 0.5), toY(gx, gy + 0.5));
          addQuarterArc(gx, gy + 0.5, gx - 0.5, gy + 0.5, gx - 0.5, gy);
        } else {
          const vx = gx - 0.5 - (swBlock ? 0 : eW);
          const vy = gy + 0.5 + (swBlock ? 0 : eS);
          ctx.lineTo(toX(vx, vy), toY(vx, vy));
        }
        ctx.closePath();
      }

      for (const cv of carvedCoves) {
        const { gx, gy, cm } = cv;
        if (cm === 3) {
          ctx.moveTo(toX(gx, gy - 0.5 - eps), toY(gx, gy - 0.5 - eps));
          ctx.lineTo(toX(gx + 0.5 + eps, gy - 0.5 - eps), toY(gx + 0.5 + eps, gy - 0.5 - eps));
          ctx.lineTo(toX(gx + 0.5 + eps, gy), toY(gx + 0.5 + eps, gy));
          ctx.lineTo(toX(gx + 0.5, gy), toY(gx + 0.5, gy));
          addQuarterArc(gx + 0.5, gy, gx + 0.5, gy - 0.5, gx, gy - 0.5);
          ctx.closePath();
        } else if (cm === 6) {
          ctx.moveTo(toX(gx + 0.5 + eps, gy), toY(gx + 0.5 + eps, gy));
          ctx.lineTo(toX(gx + 0.5 + eps, gy + 0.5 + eps), toY(gx + 0.5 + eps, gy + 0.5 + eps));
          ctx.lineTo(toX(gx, gy + 0.5 + eps), toY(gx, gy + 0.5 + eps));
          ctx.lineTo(toX(gx, gy + 0.5), toY(gx, gy + 0.5));
          addQuarterArc(gx, gy + 0.5, gx + 0.5, gy + 0.5, gx + 0.5, gy);
          ctx.closePath();
        } else if (cm === 12) {
          ctx.moveTo(toX(gx, gy + 0.5 + eps), toY(gx, gy + 0.5 + eps));
          ctx.lineTo(toX(gx - 0.5 - eps, gy + 0.5 + eps), toY(gx - 0.5 - eps, gy + 0.5 + eps));
          ctx.lineTo(toX(gx - 0.5 - eps, gy), toY(gx - 0.5 - eps, gy));
          ctx.lineTo(toX(gx - 0.5, gy), toY(gx - 0.5, gy));
          addQuarterArc(gx - 0.5, gy, gx - 0.5, gy + 0.5, gx, gy + 0.5);
          ctx.closePath();
        } else if (cm === 9) {
          ctx.moveTo(toX(gx - 0.5 - eps, gy), toY(gx - 0.5 - eps, gy));
          ctx.lineTo(toX(gx - 0.5 - eps, gy - 0.5 - eps), toY(gx - 0.5 - eps, gy - 0.5 - eps));
          ctx.lineTo(toX(gx, gy - 0.5 - eps), toY(gx, gy - 0.5 - eps));
          ctx.lineTo(toX(gx, gy - 0.5), toY(gx, gy - 0.5));
          addQuarterArc(gx, gy - 0.5, gx - 0.5, gy - 0.5, gx - 0.5, gy);
          ctx.closePath();
        }
      }
    };

    const duskTone = Math.max(0, Math.min(1, duskWarmth * 0.85));
    const deepCol = lerpColor('#136CA1', '#071E36', night * 0.85);
    const midCol = lerpColor(lerpColor('#1A89BE', '#247AA8', duskTone * 0.35), '#0A2842', night * 0.86);
    const shoalCol = lerpColor(lerpColor('#24AFD1', '#3897B8', duskTone * 0.38), '#0C324E', night * 0.88);
    const aquaCol = lerpColor(lerpColor('#35C3DA', '#4CA9BE', duskTone * 0.42), '#0E3B57', night * 0.89);
    const surfCol = lerpColor(lerpColor('#47D4DF', '#65B8C2', duskTone * 0.45), '#11425E', night * 0.90);
    const sandGlowCol = lerpColor(lerpColor('#7CE3DE', '#8AC8BE', duskTone * 0.45), '#164B64', night * 0.90);

    // 预采样全部连续海岸线链（同时驱动零自交折线水深渐层、柔和沙滩缓坡与无断点拍岸白沫！）
    const sampleChain = (ch) => {
      const out = [];
      let arcAcc = 0;
      for (let si = 0; si < ch.length; si++) {
        const sg = ch[si];
        const steps = sg.curved ? (isMacroLOD ? 5 : 10) : isMacroLOD ? 1 : 3;
        for (let i = si === 0 ? 0 : 1; i <= steps; i++) {
          const u = i / steps;
          let gxP;
          let gyP;
          if (!sg.curved) {
            gxP = sg.ax + (sg.bx - sg.ax) * u;
            gyP = sg.ay + (sg.by - sg.ay) * u;
          } else {
            const om = 1 - u;
            const c1x = sg.ax + (sg.cx - sg.ax) * K;
            const c1y = sg.ay + (sg.cy - sg.ay) * K;
            const c2x = sg.bx + (sg.cx - sg.bx) * K;
            const c2y = sg.by + (sg.cy - sg.by) * K;
            gxP = om * om * om * sg.ax + 3 * om * om * u * c1x + 3 * om * u * u * c2x + u * u * u * sg.bx;
            gyP = om * om * om * sg.ay + 3 * om * om * u * c1y + 3 * om * u * u * c2y + u * u * u * sg.by;
          }
          const x = toX(gxP, gyP);
          const y = toY(gxP, gyP);
          if (out.length > 0) {
            const prev = out[out.length - 1];
            arcAcc += Math.hypot(gxP - prev.gx, gyP - prev.gy);
          }
          out.push({ x, y, gx: gxP, gy: gyP, arc: arcAcc, isSand: sg.isSand, hasBridge: sg.hasBridge });
        }
      }
      for (let i = 0; i < out.length; i++) {
        const p0 = out[Math.max(0, i - 1)];
        const p1 = out[Math.min(out.length - 1, i + 1)];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        out[i].nx = -dy / len;
        out[i].ny = dx / len;
        const gdx = p1.gx - p0.gx;
        const gdy = p1.gy - p0.gy;
        const glen = Math.hypot(gdx, gdy) || 1;
        out[i].gnx = -gdy / glen;
        out[i].gny = gdx / glen;
      }
      return out;
    };
    const sampledChains = chains.map(sampleChain);

    // ---- 3) 统一内海裁剪区：丝滑 16 阶折线光学水深、河口柔融、浅水微焦散、缓坡沙滩与连贯三层拍岸白沫 ----
    if (oceanTiles.length > 0) {
      ctx.save();
      ctx.beginPath();
      appendInGridOceanPaths();
      ctx.clip();

      // 3a) 与外海 100% 同色深海基底（彻底消除内海与外海色差缝）
      ctx.fillStyle = deepCol;
      ctx.fillRect(minSX - tw * 3, minSY - th * 4, maxSX - minSX + tw * 6, maxSY - minSY + th * 8);

      // 3b) 沿密集采样折线描边 22 阶超细腻低透明水深渐层（外中浅海跨河口连贯桥接，彻底消除河口深蓝方槽与直切阶梯；仅沙滩内缘叠绘暖沙浅光！）
      if (sampledChains.length > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const traceShelfPath = (includeEstuaryBridge) => {
          ctx.beginPath();
          for (const pts of sampledChains) {
            if (pts.length < 2) continue;
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          }
          if (includeEstuaryBridge) {
            for (const ot of oceanTiles) {
              if (ot.wm.riverMouthDist !== 1) continue;
              ctx.moveTo(toX(ot.gx - 0.52, ot.gy - 0.5), toY(ot.gx - 0.52, ot.gy - 0.5));
              ctx.lineTo(toX(ot.gx + 0.52, ot.gy - 0.5), toY(ot.gx + 0.52, ot.gy - 0.5));
            }
          }
        };
        const isNarrowArch = eng.mapId === 'emerald_coast';
        const maxSpan = isNarrowArch ? 92 : 162;
        const stepsN = isMacroLOD ? 4 : 22;
        const stops = [
          [0.0, lerpColor(deepCol, midCol, 0.55)],
          [0.24, midCol],
          [0.52, shoalCol],
          [0.74, aquaCol],
          [0.90, surfCol],
          [1.0, sandGlowCol],
        ];
        const sampleRamp = (u) => {
          for (let k = 0; k < stops.length - 1; k++) {
            const [u0, c0] = stops[k];
            const [u1, c1] = stops[k + 1];
            if (u <= u1) return lerpColor(c0, c1, (u - u0) / Math.max(1e-4, u1 - u0));
          }
          return sandGlowCol;
        };
        let bridgedPathActive = false;
        for (let k = 0; k < stepsN; k++) {
          const u = stepsN > 1 ? k / (stepsN - 1) : 1;
          const wantBridge = u <= 0.78;
          if (k === 0 || wantBridge !== bridgedPathActive) {
            traceShelfPath(wantBridge);
            bridgedPathActive = wantBridge;
          }
          const lw = Math.max(1, (maxSpan * Math.pow(1 - u * 0.94, 1.38) + 6) * s);
          const col = sampleRamp(u);
          ctx.globalAlpha = isMacroLOD ? 0.34 : 0.065 + Math.pow(u, 0.85) * 0.16;
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3c) 河口浅海柔和三角洲羽状融色（与 _drawContinuousRivers 河口终点完全同色衔接，零硬边直切！）
      const mouthColHex = lerpColor(aquaCol, surfCol, 0.38);
      const mInt = parseHexColor(mouthColHex, 0x3ac8dc);
      const mR = (mInt >> 16) & 255;
      const mG = (mInt >> 8) & 255;
      const mB = mInt & 255;
      for (const ot of oceanTiles) {
        if (ot.wm.riverMouthDist !== 1) continue;
        const px = toX(ot.gx, ot.gy - 0.15);
        const py = toY(ot.gx, ot.gy - 0.15);
        const rad = Math.max(12, 74 * s);
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, 0.56);
        const rg = ctx.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad);
        rg.addColorStop(0, `rgba(${mR},${mG},${mB},0.46)`);
        rg.addColorStop(0.55, `rgba(${mR},${mG},${mB},0.18)`);
        rg.addColorStop(1, `rgba(${mR},${mG},${mB},0)`);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3d) 浅滩径向羽化阳光焦散微晕与跨海桥墩水波（零硬边暗色椭圆斑点！）
      if (!isMacroLOD) {
        const causticRgb = duskWarmth > 0.28
          ? '253, 218, 182'
          : night > 0.45
            ? '125, 204, 244'
            : '180, 252, 248';
        for (const ot of oceanTiles) {
          const cd = ot.wm.coastDist || 2;
          const h = hash01(ot.gx * 1.37 + 3.1, ot.gy * 2.13 + 1.9);
          if (cd <= 2.1 && h < 0.46) {
            const jx = (hash01(ot.gx + 5.1, ot.gy + 2.3) - 0.5) * 0.72;
            const jy = (hash01(ot.gx + 1.7, ot.gy + 7.9) - 0.5) * 0.72;
            const drift = Math.sin(t * 0.85 + h * 15.7) * 0.14;
            const cx = toX(ot.gx + jx + drift, ot.gy + jy);
            const cy = toY(ot.gx + jx + drift, ot.gy + jy);
            const falloff = Math.max(0, 1 - (cd - 0.65) / 1.65);
            const pulse = 0.62 + 0.38 * Math.sin(t * 1.65 + h * 21.3);
            const rx = Math.max(2.5, (10.5 + h * 11.5) * s);
            const aPeak = (night > 0.45 ? 0.045 : 0.10) * falloff * pulse;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(0.35);
            ctx.scale(1, 0.44);
            const cg = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
            cg.addColorStop(0, `rgba(${causticRgb}, ${aPeak.toFixed(3)})`);
            cg.addColorStop(1, `rgba(${causticRgb}, 0)`);
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(0, 0, rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // 跨海桥梁桥墩入水柔影与涟漪（翡翠千岛湾等海峡桥）
          if (ot.hasBridge) {
            ctx.fillStyle = night > 0.45 ? 'rgba(3, 14, 24, 0.30)' : 'rgba(6, 40, 62, 0.20)';
            ctx.beginPath();
            ctx.ellipse(ot.sx, ot.sy + 2.2 * s, Math.max(1, 9.2 * s), Math.max(0.6, 4.2 * s), 0, 0, Math.PI * 2);
            ctx.fill();
            const wp = posMod(t * 0.8 + ot.gx * 0.29 + ot.gy * 0.41, 1);
            const wa = Math.sin(wp * Math.PI) * (night > 0.45 ? 0.20 : 0.40);
            ctx.strokeStyle = `rgba(235, 253, 255, ${wa.toFixed(3)})`;
            ctx.lineWidth = Math.max(0.7, 0.95 * s);
            ctx.beginPath();
            ctx.ellipse(ot.sx, ot.sy + 2.2 * s, Math.max(0.6, (3.6 + wp * 5.6) * s), Math.max(0.4, (1.7 + wp * 2.6) * s), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // 3e) 柔和沙滩缓坡入水过渡 + 连续无断点三层丝滑扇贝拍岸白沫（彻底消除硬棕垂直挡墙与念珠状断续浪点！）
      const sandDrop = Math.max(0.95, 1.55 * s);
      const bankDrop = Math.max(1.9, 4.6 * s);
      const grassLip = Math.max(0.95, 1.8 * s);
      const isNarrowArch = eng.mapId === 'emerald_coast';
      const foamRgb = duskWarmth > 0.25 ? '255,228,204' : night > 0.45 ? '164,212,240' : '255,255,255';

      for (const pts of sampledChains) {
        if (pts.length < 2) continue;

        // 3e-1: 连续平滑上岸缓坡（沙滩轻缓暖沙滑入浅水，草岸立体土坡+悬垂草檐）
        const upperSandRuns = [];
        const upperBankChords = [];
        let curSandRun = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const midNy = (a.ny + b.ny) * 0.5;
          const midNx = (a.nx + b.nx) * 0.5;
          if (midNy >= -0.14) {
            if (a.isSand || b.isSand) {
              if (!curSandRun.length) curSandRun.push(a);
              curSandRun.push(b);
            } else {
              if (curSandRun.length >= 2) upperSandRuns.push(curSandRun);
              curSandRun = [];
              const sun = Math.max(0, Math.min(1, (midNx + 0.65) / 1.3));
              upperBankChords.push({ a, b, sun });
            }
          } else if (curSandRun.length >= 2) {
            upperSandRuns.push(curSandRun);
            curSandRun = [];
          }
        }
        if (curSandRun.length >= 2) upperSandRuns.push(curSandRun);

        for (const run of upperSandRuns) {
          const fillSandRibbon = (yTopOff, yBotOff, style) => {
            ctx.fillStyle = style;
            ctx.beginPath();
            ctx.moveTo(run[0].x, run[0].y + yTopOff);
            for (let i = 1; i < run.length; i++) ctx.lineTo(run[i].x, run[i].y + yTopOff);
            for (let i = run.length - 1; i >= 0; i--) ctx.lineTo(run[i].x, run[i].y + yBotOff);
            ctx.closePath();
            ctx.fill();
          };
          // 柔和浅水下金沙晕过渡 -> 浅缓湿沙坡带（无生硬深棕垂直堤坝！）
          fillSandRibbon(sandDrop * 0.5, sandDrop + 5.6 * s, night > 0.45 ? 'rgba(36, 74, 96, 0.16)' : 'rgba(232, 206, 142, 0.28)');
          fillSandRibbon(sandDrop * 0.3, sandDrop + 2.4 * s, night > 0.45 ? 'rgba(42, 68, 86, 0.22)' : 'rgba(220, 188, 120, 0.38)');
          fillSandRibbon(-0.3, sandDrop, lerpColor('#E2C380', '#313B47', night * 0.74));
          fillSandRibbon(sandDrop * 0.55, sandDrop + 0.45 * s, lerpColor('#C9A462', '#26303C', night * 0.76));
        }

        if (upperBankChords.length > 0) {
          for (const c of upperBankChords) {
            const topEarth = lerpColor(lerpColor('#83694B', '#AC8E65', c.sun), '#283340', night * 0.76);
            const wetBase = lerpColor(lerpColor('#4D3B29', '#665038', c.sun), '#141D28', night * 0.8);
            const topGrass = lerpColor(lerpColor('#559337', '#63A23F', c.sun), '#19352E', night * 0.72);
            const dx = c.b.x - c.a.x;
            const dy = c.b.y - c.a.y;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            const x0 = c.a.x - ux * 0.45;
            const y0 = c.a.y - uy * 0.45;
            const x1 = c.b.x + ux * 0.45;
            const y1 = c.b.y + uy * 0.45;

            ctx.fillStyle = topEarth;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x1, y1 + bankDrop);
            ctx.lineTo(x0, y0 + bankDrop);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = wetBase;
            ctx.beginPath();
            ctx.moveTo(x0, y0 + bankDrop * 0.72);
            ctx.lineTo(x1, y1 + bankDrop * 0.72);
            ctx.lineTo(x1, y1 + bankDrop + 0.4 * s);
            ctx.lineTo(x0, y0 + bankDrop + 0.4 * s);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = topGrass;
            ctx.beginPath();
            ctx.moveTo(x0, y0 - 0.15);
            ctx.lineTo(x1, y1 - 0.15);
            ctx.lineTo(x1, y1 + grassLip);
            ctx.lineTo(x0, y0 + grassLip);
            ctx.closePath();
            ctx.fill();
          }
        }

        // 3e-2: 连续丝滑无断点三层扇贝拍岸白沫（细腻柔和，绝不形成粗硬念珠点或夜景荧光断线！）
        if (!isMacroLOD) {
          const surfSegments = [];
          let curSurf = [];
          for (let i = 0; i < pts.length; i++) {
            if (pts[i].hasBridge) {
              if (curSurf.length >= 2) surfSegments.push(curSurf);
              curSurf = [];
            } else {
              curSurf.push(pts[i]);
            }
          }
          if (curSurf.length >= 2) surfSegments.push(curSurf);

          const traceSmoothCurve = (curvePts) => {
            ctx.beginPath();
            ctx.moveTo(curvePts[0][0], curvePts[0][1]);
            for (let i = 1; i < curvePts.length - 1; i++) {
              const mx = (curvePts[i][0] + curvePts[i + 1][0]) * 0.5;
              const my = (curvePts[i][1] + curvePts[i + 1][1]) * 0.5;
              ctx.quadraticCurveTo(curvePts[i][0], curvePts[i][1], mx, my);
            }
            const last = curvePts[curvePts.length - 1];
            ctx.lineTo(last[0], last[1]);
          };

          const surfScale = isNarrowArch ? 0.68 : 1.0;
          const nightDim = night > 0.45 ? 0.54 : duskWarmth > 0.25 ? 0.86 : 1.0;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          for (const segPts of surfSegments) {
            const outerPts = [];
            const primaryPts = [];
            const swashPts = [];
            const waveCycle = Math.sin(t * 1.45) * 0.5 + 0.5;

            for (let i = 0; i < segPts.length; i++) {
              const p = segPts[i];
              const dropY = p.ny > 0.05 ? (p.isSand ? sandDrop : bankDrop) * Math.min(1, p.ny * 1.35) : 0;
              const phase1 = t * 1.55 + p.arc * 0.40;
              const scallop =
                (Math.sin(t * 2.1 + p.arc * 1.18) * 0.036 +
                  Math.cos(p.arc * 2.05 - t * 0.75) * 0.020) *
                surfScale;
              const dPrimary = (0.115 + Math.sin(phase1) * 0.042) * surfScale + scallop;
              const dOuter = (0.36 + Math.cos(t * 1.28 + p.arc * 0.34) * 0.062) * surfScale + Math.sin(p.arc * 1.05) * 0.018;
              const dSwash = (0.045 + Math.sin(phase1 - 1.15) * 0.024) * surfScale + scallop * 0.5;

              const ox = toX(p.gx + p.gnx * dOuter, p.gy + p.gny * dOuter);
              const oy = toY(p.gx + p.gnx * dOuter, p.gy + p.gny * dOuter) + dropY * 0.75;
              const px = toX(p.gx + p.gnx * dPrimary, p.gy + p.gny * dPrimary);
              const py = toY(p.gx + p.gnx * dPrimary, p.gy + p.gny * dPrimary) + dropY;
              const swx = toX(p.gx + p.gnx * dSwash, p.gy + p.gny * dSwash);
              const swy = toY(p.gx + p.gnx * dSwash, p.gy + p.gny * dSwash) + dropY;

              outerPts.push([ox, oy]);
              primaryPts.push([px, py]);
              swashPts.push([swx, swy]);
            }

            // Tier 1: 外层滚岸碎浪轻纱
            traceSmoothCurve(outerPts);
            ctx.strokeStyle = `rgba(${foamRgb}, ${((0.18 + waveCycle * 0.07) * nightDim * surfScale).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.75, 1.15 * s * surfScale);
            ctx.stroke();

            // Tier 3: 贴岸退潮湿沙薄水膜
            traceSmoothCurve(swashPts);
            ctx.strokeStyle = `rgba(${foamRgb}, ${(0.20 * nightDim * surfScale).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.1, 2.3 * s * surfScale);
            ctx.stroke();

            // Tier 2: 主层拍岸白沫柔晕 + 纤柔连贯蕾丝浪峰（零断开斑点！）
            traceSmoothCurve(primaryPts);
            ctx.strokeStyle = `rgba(${foamRgb}, ${(0.24 * nightDim * surfScale).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.8, 4.4 * s * surfScale);
            ctx.stroke();

            ctx.strokeStyle = `rgba(${foamRgb}, ${(0.68 * nightDim * (isNarrowArch ? 0.78 : 1)).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.85, 1.45 * s * (isNarrowArch ? 0.85 : 1));
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      ctx.restore(); // 结束内海裁剪区
    }

    // ---- 4) 跨海界统一世界空间海浪波列与纤细星芒微光（同时覆盖内海与外海，彻底消灭网格复制弧线与海界割裂感！） ----
    if (!isMacroLOD) {
      ctx.save();
      ctx.beginPath();
      appendInGridOceanPaths();
      if (hasOuterOceanInView) {
        ctx.moveTo(toX(-34, edge), toY(-34, edge));
        ctx.lineTo(toX(edge, edge), toY(edge, edge));
        ctx.lineTo(toX(edge, 18.0), toY(edge, 18.0));
        ctx.lineTo(toX(74, 18.0), toY(74, 18.0));
        ctx.lineTo(toX(74, 88), toY(74, 88));
        ctx.lineTo(toX(-34, 88), toY(-34, 88));
        ctx.closePath();
      }
      ctx.clip();

      const cellW = 2.6;
      const cellH = 2.4;
      const minCx = Math.floor(viewMinGx / cellW) - 1;
      const maxCx = Math.ceil(viewMaxGx / cellW) + 1;
      const minCy = Math.floor(viewMinGy / cellH) - 1;
      const maxCy = Math.ceil(viewMaxGy / cellH) + 1;

      const isOuterLandNear = (gx, gy) => {
        if (gy >= edge && gy < edge + 1.45 && gx < MAX_GRID_SIZE) {
          const ix = Math.floor(gx);
          if (ix < 0) return true;
          const tS = eng.tileAt(ix, MAX_GRID_SIZE - 1);
          if (!tS || tS.terrain !== 'water') return true;
        }
        if (gx >= edge && gx < edge + 1.45 && gy >= 18 && gy < MAX_GRID_SIZE) {
          const iy = Math.floor(gy);
          const tE = eng.tileAt(MAX_GRID_SIZE - 1, iy);
          if (!tE || tE.terrain !== 'water') return true;
        }
        return false;
      };

      const isClearOceanPoint = (gx, gy) => {
        if (gx >= 0 && gx < MAX_GRID_SIZE && gy >= 0 && gy < MAX_GRID_SIZE) {
          const ix = Math.floor(gx);
          const iy = Math.floor(gy);
          const tile = eng.tileAt(ix, iy);
          if (!tile || tile.terrain !== 'water') return false;
          const wm = waterMeta[tile.idx];
          if (!wm || wm.kind !== 'ocean') return false;
          return (wm.coastDist || 0) >= 0.92;
        }
        if (!isOobOcean(gx, gy)) return false;
        return !isOuterLandNear(gx, gy);
      };

      const crestRgb = duskWarmth > 0.25
        ? '255,224,192'
        : night > 0.45
          ? '168,218,248'
          : '236,251,255';
      const troughRgb = night > 0.45 ? '3,14,30' : '7,54,90';

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          const h0 = hash01(cx * 1.73 + 2.1, cy * 2.19 + 4.7);
          if (h0 < 0.22) continue;
          const h1 = hash01(cx * 3.11 + 7.3, cy * 1.47 + 1.9);
          const h2 = hash01(cx * 1.29 + 9.7, cy * 3.63 + 5.1);
          const h3 = hash01(cx * 2.57 + 4.3, cy * 2.83 + 8.3);

          const speed = 0.14 + h1 * 0.09;
          const phase = posMod(t * speed + h2, 1);
          const fade = Math.sin(phase * Math.PI);
          if (fade < 0.04) continue;

          const baseGx = (cx + 0.14 + h1 * 0.72) * cellW;
          const baseGy = (cy + 0.14 + h2 * 0.72) * cellH;
          const isEastSea = baseGx > MAX_GRID_SIZE - 4 && baseGy < MAX_GRID_SIZE - 3;
          const roll = (phase - 0.5) * 0.85;
          const gx = baseGx + (isEastSea ? -roll * 0.55 : -roll * 0.18);
          const gy = baseGy + (isEastSea ? -roll * 0.15 : -roll * 0.62);

          if (!isClearOceanPoint(gx, gy)) continue;
          const sx = toX(gx, gy);
          const sy = toY(gx, gy);
          if (sx < -60 || sx > W + 60 || sy < -40 || sy > H + 40) continue;

          const crestAng = isEastSea ? -0.37 + (h3 - 0.5) * 0.22 : 0.37 + (h3 - 0.5) * 0.22;
          const cosA = Math.cos(crestAng);
          const sinA = Math.sin(crestAng);
          const nX = -sinA;
          const nY = cosA;

          const waveletCount = h3 > 0.36 ? 2 : 1;
          for (let wIdx = 0; wIdx < waveletCount; wIdx++) {
            const scaleMul = wIdx === 0 ? 1.0 : 0.66;
            const halfLen = (10.0 + h3 * 11.5) * scaleMul * s;
            const offPar = wIdx === 0 ? 0 : (h0 > 0.6 ? 5.6 : -5.6) * s;
            const offPerp = wIdx === 0 ? 0 : 4.8 * s;
            const wx = sx + cosA * offPar + nX * offPerp;
            const wy = sy + sinA * offPar + nY * offPerp;

            const p0x = wx - cosA * halfLen;
            const p0y = wy - sinA * halfLen;
            const p2x = wx + cosA * halfLen;
            const p2y = wy + sinA * halfLen;
            const arch = (2.15 + h1 * 1.35) * scaleMul * s;
            const pmx = wx - nX * arch;
            const pmy = wy - nY * arch;

            // 柔羽化波谷暗影（两端线性渐变淡出至全透明）
            const tAlpha = fade * (night > 0.45 ? 0.24 : 0.17) * (wIdx === 0 ? 1 : 0.78);
            const tg = ctx.createLinearGradient(p0x, p0y, p2x, p2y);
            tg.addColorStop(0, `rgba(${troughRgb}, 0)`);
            tg.addColorStop(0.5, `rgba(${troughRgb}, ${tAlpha.toFixed(3)})`);
            tg.addColorStop(1, `rgba(${troughRgb}, 0)`);
            ctx.strokeStyle = tg;
            ctx.lineWidth = Math.max(0.9, (1.85 * scaleMul) * s);
            ctx.beginPath();
            ctx.moveTo(p0x + nX * 1.5 * s, p0y + nY * 1.5 * s);
            ctx.quadraticCurveTo(pmx + nX * 1.5 * s, pmy + nY * 1.5 * s, p2x + nX * 1.5 * s, p2y + nY * 1.5 * s);
            ctx.stroke();

            // 纤柔渐隐迎光浪脊丝线
            const cAlpha = fade * (night > 0.45 ? 0.24 : 0.36 + h0 * 0.10) * (wIdx === 0 ? 1 : 0.82);
            const cg = ctx.createLinearGradient(p0x, p0y, p2x, p2y);
            cg.addColorStop(0, `rgba(${crestRgb}, 0)`);
            cg.addColorStop(0.32, `rgba(${crestRgb}, ${(cAlpha * 0.86).toFixed(3)})`);
            cg.addColorStop(0.5, `rgba(${crestRgb}, ${cAlpha.toFixed(3)})`);
            cg.addColorStop(0.68, `rgba(${crestRgb}, ${(cAlpha * 0.86).toFixed(3)})`);
            cg.addColorStop(1, `rgba(${crestRgb}, 0)`);
            ctx.strokeStyle = cg;
            ctx.lineWidth = Math.max(0.7, (1.28 * scaleMul) * s);
            ctx.beginPath();
            ctx.moveTo(p0x, p0y);
            ctx.quadraticCurveTo(pmx, pmy, p2x, p2y);
            ctx.stroke();
          }

          // 纤细菱形星芒海面碎光（绝非笨拙白椭圆药丸点！）
          const twk = Math.sin(t * 2.4 + h0 * 31.4 + cx * 1.9 + cy * 2.3);
          if (twk > 0.54) {
            const ga = Math.pow((twk - 0.54) / 0.46, 1.35) * fade;
            const glx = sx + cosA * ((h1 - 0.5) * 9 * s);
            const gly = sy + sinA * ((h1 - 0.5) * 9 * s) - 1.0 * s;
            const glW = Math.max(0.85, (2.4 + h3 * 1.6) * s);
            const glH = Math.max(0.4, 0.58 * s);
            ctx.fillStyle = duskWarmth > 0.25
              ? `rgba(255, 232, 198, ${(ga * 0.74).toFixed(3)})`
              : night > 0.45
                ? `rgba(214, 242, 255, ${(ga * 0.54).toFixed(3)})`
                : `rgba(255, 254, 242, ${(ga * 0.82).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(glx - glW, gly);
            ctx.lineTo(glx, gly - glH);
            ctx.lineTo(glx + glW, gly);
            ctx.lineTo(glx, gly + glH);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // ---- 5) 精致航道浮标（随浪摇摆 + 水影与扩散水环 + 条纹塔身 + 暮夜柔光信标） ----
      if (hasOuterOceanInView) {
        const buoys = [
          [20.2, edge + 1.85, '#EF4444', '#FCA5A5'],
          [35.2, edge + 1.85, '#10B981', '#6EE7B7'],
          [edge + 2.0, 31.5, '#EF4444', '#FCA5A5'],
        ];
        for (let i = 0; i < buoys.length; i++) {
          const [bx, by, bCol, glowCol] = buoys[i];
          const sx = toX(bx, by);
          const sy = toY(bx, by);
          if (sx < -24 || sx > W + 24 || sy < -24 || sy > H + 24) continue;
          const bobY = Math.sin(t * 2.4 + i * 1.9) * 0.9 * s;
          const tilt = Math.sin(t * 1.85 + i * 2.3) * 0.14;
          const rp = posMod(t * 0.52 + i * 0.33, 1);
          ctx.strokeStyle = `rgba(224,246,255,${(Math.sin(rp * Math.PI) * (night > 0.45 ? 0.24 : 0.38)).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.65, 0.88 * s);
          ctx.beginPath();
          ctx.ellipse(sx, sy + 1.0 * s, Math.max(0.5, (2.8 + rp * 6.2) * s), Math.max(0.35, (1.3 + rp * 2.8) * s), 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = night > 0.45 ? 'rgba(2, 10, 22, 0.44)' : 'rgba(6, 34, 56, 0.28)';
          ctx.beginPath();
          ctx.ellipse(sx + 0.6 * s, sy + 1.5 * s, Math.max(0.8, 3.0 * s), Math.max(0.45, 1.35 * s), 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(sx, sy + 0.4 * s + bobY);
          ctx.rotate(tilt);
          ctx.fillStyle = lerpColor('#1E293B', '#0B1320', night * 0.5);
          ctx.beginPath();
          ctx.ellipse(0, 0.4 * s, 2.7 * s, 1.15 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = lerpColor(bCol, '#263344', night * 0.42);
          ctx.beginPath();
          ctx.moveTo(0, -5.8 * s);
          ctx.lineTo(2.2 * s, 0.2 * s);
          ctx.lineTo(-2.2 * s, 0.2 * s);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = lerpColor('#F8FAFC', '#64748B', night * 0.5);
          ctx.fillRect(-1.35 * s, -2.6 * s, 2.7 * s, 1.05 * s);
          const blink = night > 0.22 && Math.sin(t * 4.2 + i * 2.1) > -0.15;
          if (blink) {
            // 夜间水面垂直微澜倒影柱
            const refH = 11.5 * s;
            const refG = ctx.createLinearGradient(0, 1.8 * s, 0, 1.8 * s + refH);
            refG.addColorStop(0, `${bCol}55`);
            refG.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = refG;
            ctx.beginPath();
            ctx.ellipse(0, 1.8 * s + refH * 0.45, 1.65 * s, refH * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();

            const halo = ctx.createRadialGradient(0, -6.2 * s, 0.4 * s, 0, -6.2 * s, 6.2 * s);
            halo.addColorStop(0, glowCol);
            halo.addColorStop(0.45, `${bCol}66`);
            halo.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(0, -6.2 * s, 6.2 * s, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = blink ? glowCol : '#E2E8F0';
          ctx.beginPath();
          ctx.arc(0, -6.1 * s, Math.max(0.75, 1.15 * s), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // ---- 6) 精致 2.5D 等距外海帆船与近海游艇（真实切向航向 + 羽化渐变 V 字尾波 + 立体双帆/多层甲板 + 暮夜航灯倒影！） ----
        const vesselSpecs = [
          {
            bx: 23.2 + Math.sin(t * 0.18) * 3.6,
            by: edge + 2.15 + Math.cos(t * 0.16) * 0.48,
            vx: Math.cos(t * 0.18) * 3.6 * 0.18,
            vy: -Math.sin(t * 0.16) * 0.48 * 0.16,
            kind: 'sail',
            accent: '#1D4ED8',
            pennant: '#EF4444',
            phase: 0.2,
          },
          {
            bx: 37.8 + Math.cos(t * 0.15) * 2.8,
            by: edge + 2.2 + Math.sin(t * 0.19) * 0.42,
            vx: -Math.sin(t * 0.15) * 2.8 * 0.15,
            vy: Math.cos(t * 0.19) * 0.42 * 0.19,
            kind: 'yacht',
            accent: '#0284C7',
            pennant: '#38BDF8',
            phase: 1.7,
          },
          {
            bx: 14.5 + Math.sin(t * 0.14 + 1.2) * 2.8,
            by: edge + 3.25 + Math.cos(t * 0.15 + 0.4) * 0.38,
            vx: Math.cos(t * 0.14 + 1.2) * 2.8 * 0.14,
            vy: -Math.sin(t * 0.15 + 0.4) * 0.38 * 0.15,
            kind: 'sail',
            accent: '#DC2626',
            pennant: '#F59E0B',
            phase: 3.1,
          },
          {
            bx: edge + 2.65 + Math.sin(t * 0.19) * 0.40,
            by: 35 + Math.cos(t * 0.15) * 3.2,
            vx: Math.cos(t * 0.19) * 0.40 * 0.19,
            vy: -Math.sin(t * 0.15) * 3.2 * 0.15,
            kind: 'sail',
            accent: '#0F766E',
            pennant: '#F97316',
            phase: 4.5,
          },
        ];

        const activeVessels = [];
        for (const sp of vesselSpecs) {
          const sx = toX(sp.bx, sp.by);
          const sy = toY(sp.bx, sp.by) + Math.sin(t * 2.0 + sp.phase) * 0.55 * s;
          if (sx < -64 || sx > W + 64 || sy < -48 || sy > H + 48) continue;
          const vLenG = Math.hypot(sp.vx, sp.vy) || 1;
          const nfx = sp.vx / vLenG;
          const nfy = sp.vy / vLenG;
          const svx = (nfx - nfy) * tw;
          const svy = (nfx + nfy) * th;
          const svLen = Math.hypot(svx, svy) || 1;
          const ux = svx / svLen;
          const uy = svy / svLen;
          const rGx = -nfy;
          const rGy = nfx;
          const rvx = (rGx - rGy) * tw;
          const rvy = (rGx + rGy) * th;
          const px = rvx / svLen;
          const py = rvy / svLen;
          activeVessels.push({ sx, sy, ux, uy, px, py, ...sp });
        }

        for (const v of activeVessels) {
          this._drawOceanVessel(ctx, v.sx, v.sy, v.ux, v.uy, v.px, v.py, s, night, duskWarmth, t, v.phase, v.kind, v.accent, v.pennant, 'wake');
        }
        for (const v of activeVessels) {
          this._drawOceanVessel(ctx, v.sx, v.sy, v.ux, v.uy, v.px, v.py, s, night, duskWarmth, t, v.phase, v.kind, v.accent, v.pennant, 'hull');
        }
      }

      ctx.restore();
    }
  }

  // 精致 2.5D 等距外海帆船与现代游艇（pass='wake' 绘制羽化渐隐 V 字泡沫尾波、船首破浪与水影；pass='hull' 绘制立体船身、鼓风弧形双帆/双层游艇甲板与暮夜航灯）
  _drawOceanVessel(ctx, bx, by, ux, uy, px, py, s, night, duskWarmth, t, phase, kind, accent, pennant, pass) {
    const pt = (fwd, side, up = 0) => [
      bx + (ux * fwd + px * side) * s,
      by + (uy * fwd + py * side) * s - up * s,
    ];
    const isYacht = kind === 'yacht';
    const scaleL = isYacht ? 1.15 : 1.0;

    if (pass === 'wake') {
      const foamRgb = duskWarmth > 0.3
        ? '255, 228, 202'
        : night > 0.45
          ? '170, 224, 250'
          : '242, 252, 255';
      const wobble = Math.sin(t * 2.5 + phase) * 0.42;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1) 双层柔和渐隐 V 字尾迹（外层羽化水雾 + 内层纤细泡沫丝，游艇滑行尾波更修长充沛！）
      const wakeMul = isYacht ? 1.32 : 1.0;
      const outerA = (night > 0.45 ? 0.13 : 0.22) * (isYacht ? 1.18 : 1.0);
      const innerA = (night > 0.45 ? 0.28 : 0.48) * (isYacht ? 1.15 : 1.0);
      for (const side of [-1, 1]) {
        const w0 = pt(-5.6 * scaleL, side * 1.45 * scaleL);
        const wMid = pt(-13.5 * scaleL * wakeMul, side * (3.15 + wobble * 0.32) * scaleL);
        const wEnd = pt(-23.5 * scaleL * wakeMul, side * (5.2 - wobble * 0.24) * scaleL);
        const wgOut = ctx.createLinearGradient(w0[0], w0[1], wEnd[0], wEnd[1]);
        wgOut.addColorStop(0, `rgba(${foamRgb}, ${outerA.toFixed(3)})`);
        wgOut.addColorStop(0.52, `rgba(${foamRgb}, ${(outerA * 0.45).toFixed(3)})`);
        wgOut.addColorStop(1, `rgba(${foamRgb}, 0)`);
        ctx.strokeStyle = wgOut;
        ctx.lineWidth = Math.max(1.2, (isYacht ? 3.5 : 2.7) * s);
        ctx.beginPath();
        ctx.moveTo(w0[0], w0[1]);
        ctx.quadraticCurveTo(wMid[0], wMid[1], wEnd[0], wEnd[1]);
        ctx.stroke();

        const iMid = pt(-11.0 * scaleL * wakeMul, side * (2.35 + wobble * 0.22) * scaleL);
        const iEnd = pt(-18.2 * scaleL * wakeMul, side * (3.75 - wobble * 0.18) * scaleL);
        const wgIn = ctx.createLinearGradient(w0[0], w0[1], iEnd[0], iEnd[1]);
        wgIn.addColorStop(0, `rgba(${foamRgb}, ${innerA.toFixed(3)})`);
        wgIn.addColorStop(0.58, `rgba(${foamRgb}, ${(innerA * 0.42).toFixed(3)})`);
        wgIn.addColorStop(1, `rgba(${foamRgb}, 0)`);
        ctx.strokeStyle = wgIn;
        ctx.lineWidth = Math.max(0.7, (isYacht ? 1.2 : 1.05) * s);
        ctx.beginPath();
        ctx.moveTo(w0[0], w0[1]);
        ctx.quadraticCurveTo(iMid[0], iMid[1], iEnd[0], iEnd[1]);
        ctx.stroke();
      }
      if (isYacht) {
        // 游艇船尾中心白沫喷流
        const c0 = pt(-6.5 * scaleL, 0);
        const c1 = pt(-20.0 * scaleL, 0);
        const cg = ctx.createLinearGradient(c0[0], c0[1], c1[0], c1[1]);
        cg.addColorStop(0, `rgba(${foamRgb}, ${(night > 0.45 ? 0.24 : 0.44).toFixed(3)})`);
        cg.addColorStop(1, `rgba(${foamRgb}, 0)`);
        ctx.strokeStyle = cg;
        ctx.lineWidth = Math.max(1.2, 2.5 * s);
        ctx.beginPath();
        ctx.moveTo(c0[0], c0[1]);
        ctx.lineTo(c1[0], c1[1]);
        ctx.stroke();
      }

      // 2) 船尾扩散横波纹弧
      const wp = posMod(t * 0.72 + phase * 0.31, 1);
      for (let k = 0; k < 2; k++) {
        const kp = posMod(wp + k * 0.5, 1);
        const back = (-7.8 - kp * 9.0) * scaleL;
        const spread = (1.3 + kp * 2.3) * scaleL;
        const a = Math.sin(kp * Math.PI) * (night > 0.45 ? 0.15 : 0.28);
        const aL = pt(back, -spread);
        const aM = pt(back - 1.3 * scaleL, 0);
        const aR = pt(back, spread);
        ctx.strokeStyle = `rgba(${foamRgb}, ${a.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.6, 0.85 * s);
        ctx.beginPath();
        ctx.moveTo(aL[0], aL[1]);
        ctx.quadraticCurveTo(aM[0], aM[1], aR[0], aR[1]);
        ctx.stroke();
      }

      // 3) 船首破浪白沫领环
      const bL = pt(5.8 * scaleL, -2.0 * scaleL);
      const bTip = pt(9.8 * scaleL, 0);
      const bR = pt(5.8 * scaleL, 2.0 * scaleL);
      ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.45 ? 0.28 : 0.54})`;
      ctx.lineWidth = Math.max(0.75, 1.1 * s);
      ctx.beginPath();
      ctx.moveTo(bL[0], bL[1]);
      ctx.quadraticCurveTo(bTip[0], bTip[1], bR[0], bR[1]);
      ctx.stroke();

      // 4) 柔和船体水影与帆影
      const sBow = pt(8.8 * scaleL, 0.3, -1.6);
      const sL1 = pt(3.2 * scaleL, -3.1 * scaleL, -1.6);
      const sL2 = pt(-4.8 * scaleL, -2.6 * scaleL, -1.6);
      const sSt = pt(-7.8 * scaleL, 0.1, -1.6);
      const sR2 = pt(-4.8 * scaleL, 3.0 * scaleL, -1.6);
      const sR1 = pt(3.2 * scaleL, 3.2 * scaleL, -1.6);
      ctx.fillStyle = night > 0.45 ? 'rgba(2, 10, 22, 0.46)' : 'rgba(5, 30, 52, 0.30)';
      ctx.beginPath();
      ctx.moveTo(sBow[0], sBow[1]);
      ctx.quadraticCurveTo(sL1[0], sL1[1], sL2[0], sL2[1]);
      ctx.lineTo(sSt[0], sSt[1]);
      ctx.lineTo(sR2[0], sR2[1]);
      ctx.quadraticCurveTo(sR1[0], sR1[1], sBow[0], sBow[1]);
      ctx.closePath();
      ctx.fill();

      // 5) 暮光/夜景船灯水面柔光倒影
      if (night > 0.22) {
        const la = Math.min(1, (night - 0.22) / 0.45);
        const ref = pt(isYacht ? 1.5 : 4.2, 0, -0.8);
        const rg = ctx.createRadialGradient(ref[0], ref[1], 0.5 * s, ref[0], ref[1], 9.0 * s);
        rg.addColorStop(0, `rgba(254, 228, 148, ${(la * 0.40).toFixed(3)})`);
        rg.addColorStop(0.5, `rgba(245, 158, 11, ${(la * 0.14).toFixed(3)})`);
        rg.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.ellipse(ref[0], ref[1], 9.0 * s, 4.4 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // ---- pass === 'hull'：完整立体等距帆船 / 现代近海游艇 ----
    ctx.save();
    const traceHull = (sc, up) => {
      const bow = pt(8.6 * scaleL * sc, 0, up);
      const l1 = pt(3.8 * scaleL * sc, -2.8 * scaleL * sc, up);
      const l2 = pt(-4.4 * scaleL * sc, -2.5 * scaleL * sc, up);
      const stL = pt(-7.2 * scaleL * sc, -1.65 * scaleL * sc, up);
      const stR = pt(-7.2 * scaleL * sc, 1.65 * scaleL * sc, up);
      const r2 = pt(-4.4 * scaleL * sc, 2.5 * scaleL * sc, up);
      const r1 = pt(3.8 * scaleL * sc, 2.8 * scaleL * sc, up);
      ctx.beginPath();
      ctx.moveTo(bow[0], bow[1]);
      ctx.bezierCurveTo(l1[0], l1[1], l2[0], l2[1], stL[0], stL[1]);
      ctx.lineTo(stR[0], stR[1]);
      ctx.bezierCurveTo(r2[0], r2[1], r1[0], r1[1], bow[0], bow[1]);
      ctx.closePath();
    };

    const keelCol = lerpColor('#1E3A5F', '#0C1829', night * 0.72);
    const stripeCol = lerpColor(accent, '#1B2D45', night * 0.62);
    const hullWhite = lerpColor('#F8FAFC', '#5C6F87', night * 0.68);
    const deckTeak = lerpColor('#D9B17A', '#4B3E2E', night * 0.68);

    // 立体船底水线 -> 彩色腰线 -> 雪白船舷 -> 柚木甲板
    traceHull(1.02, 0.0);
    ctx.fillStyle = keelCol;
    ctx.fill();

    traceHull(1.0, 0.72);
    ctx.fillStyle = stripeCol;
    ctx.fill();

    traceHull(0.99, 1.55);
    ctx.fillStyle = hullWhite;
    ctx.fill();

    traceHull(0.82, 1.72);
    ctx.fillStyle = deckTeak;
    ctx.fill();

    if (isYacht) {
      // 现代双层游艇上层建筑 + 蔚蓝环景驾驶舱玻璃 + 飞桥雷达拱架
      const traceCabin = (fA, fB, wA, wB, up) => {
        const p1 = pt(fA, -wA, up);
        const p2 = pt(fA, wA, up);
        const p3 = pt(fB, wB, up);
        const p4 = pt(fB, -wB, up);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.lineTo(p4[0], p4[1]);
        ctx.closePath();
      };
      const glassCol = night > 0.25 ? lerpColor('#0284C7', '#FDE68A', Math.min(1, (night - 0.25) / 0.4) * 0.85) : '#0C4A6E';
      // 一层主舱窗带
      traceCabin(3.6, -5.0, 1.85, 2.05, 2.55);
      ctx.fillStyle = glassCol;
      ctx.fill();
      // 一层白色舱顶
      traceCabin(2.8, -5.2, 1.75, 1.95, 3.55);
      ctx.fillStyle = hullWhite;
      ctx.fill();
      // 二层飞桥驾驶台与蓝色风挡
      traceCabin(1.4, -3.4, 1.25, 1.38, 4.35);
      ctx.fillStyle = glassCol;
      ctx.fill();
      traceCabin(0.6, -3.6, 1.18, 1.3, 5.15);
      ctx.fillStyle = lerpColor('#FFFFFF', '#647890', night * 0.65);
      ctx.fill();
      // 雷达拱架
      const archL = pt(-2.2, -1.2, 5.1);
      const archTop = pt(-2.8, 0, 6.7);
      const archR = pt(-2.2, 1.2, 5.1);
      ctx.strokeStyle = hullWhite;
      ctx.lineWidth = Math.max(0.75, 1.05 * s);
      ctx.beginPath();
      ctx.moveTo(archL[0], archL[1]);
      ctx.quadraticCurveTo(archTop[0], archTop[1], archR[0], archR[1]);
      ctx.stroke();
    } else {
      // 经典双帆近海帆船（驾驶舱白顶 + 细长桅杆与横桁 + 鼓风立体渐变主帆/前帆 + 飘扬尾旗！）
      const cab1 = pt(2.6, -1.2, 2.35);
      const cab2 = pt(2.6, 1.2, 2.35);
      const cab3 = pt(-2.6, 1.35, 2.35);
      const cab4 = pt(-2.6, -1.35, 2.35);
      ctx.fillStyle = hullWhite;
      ctx.beginPath();
      ctx.moveTo(cab1[0], cab1[1]);
      ctx.lineTo(cab2[0], cab2[1]);
      ctx.lineTo(cab3[0], cab3[1]);
      ctx.lineTo(cab4[0], cab4[1]);
      ctx.closePath();
      ctx.fill();

      const billow = 1.65 + Math.sin(t * 2.3 + phase) * 0.35;
      const mastBase = pt(0.7, 0, 2.1);
      const mastTop = pt(0.3, 0, 15.8);
      const boomEnd = pt(-6.6, billow * 0.55, 3.0);
      const bowStay = pt(7.8, 0, 1.9);

      // 桅杆与前支索
      ctx.strokeStyle = lerpColor('#94A3B8', '#3B4C62', night * 0.65);
      ctx.lineWidth = Math.max(0.7, 1.05 * s);
      ctx.beginPath();
      ctx.moveTo(mastBase[0], mastBase[1]);
      ctx.lineTo(mastTop[0], mastTop[1]);
      ctx.stroke();
      ctx.strokeStyle = night > 0.45 ? 'rgba(148,163,184,0.28)' : 'rgba(148,163,184,0.55)';
      ctx.lineWidth = Math.max(0.45, 0.62 * s);
      ctx.beginPath();
      ctx.moveTo(mastTop[0], mastTop[1]);
      ctx.lineTo(bowStay[0], bowStay[1]);
      ctx.stroke();

      // 鼓风主帆（迎光雪白 -> 柔青背影立体曲面渐变 + 细微帆骨条）
      const mPeak = pt(0.4, 0, 15.2);
      const mFoot = pt(0.5, 0, 3.1);
      const mBelly = pt(-3.2, billow * 1.15, 8.8);
      const mGrad = ctx.createLinearGradient(mPeak[0], mPeak[1], boomEnd[0], boomEnd[1]);
      if (duskWarmth > 0.32) {
        mGrad.addColorStop(0, '#FFF4E0');
        mGrad.addColorStop(0.6, '#FDE2C4');
        mGrad.addColorStop(1, '#D1B3B8');
      } else {
        mGrad.addColorStop(0, lerpColor('#FFFFFF', '#7A90AA', night * 0.68));
        mGrad.addColorStop(0.62, lerpColor('#F1F7FD', '#5E748E', night * 0.7));
        mGrad.addColorStop(1, lerpColor('#CBDCEB', '#445870', night * 0.72));
      }
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.moveTo(mPeak[0], mPeak[1]);
      ctx.quadraticCurveTo(mBelly[0], mBelly[1], boomEnd[0], boomEnd[1]);
      ctx.lineTo(mFoot[0], mFoot[1]);
      ctx.closePath();
      ctx.fill();

      // 细帆骨与横桁
      ctx.strokeStyle = night > 0.45 ? 'rgba(51,65,85,0.35)' : 'rgba(148,163,184,0.36)';
      ctx.lineWidth = Math.max(0.45, 0.65 * s);
      const b1a = pt(0.45, 0, 7.2);
      const b1b = pt(-3.7, billow * 0.82, 6.9);
      ctx.beginPath();
      ctx.moveTo(b1a[0], b1a[1]);
      ctx.lineTo(b1b[0], b1b[1]);
      ctx.stroke();

      ctx.strokeStyle = lerpColor('#64748B', '#334155', night * 0.65);
      ctx.lineWidth = Math.max(0.65, 0.9 * s);
      ctx.beginPath();
      ctx.moveTo(mFoot[0], mFoot[1]);
      ctx.lineTo(boomEnd[0], boomEnd[1]);
      ctx.stroke();

      // 前三角帆 / 球帆（暖象牙色调配海湾配色边条，与主帆形成立体层级）
      const jTop = pt(0.7, 0, 13.4);
      const jClew = pt(1.5, billow * 0.62, 3.3);
      const jBelly = pt(4.4, billow * 0.82, 7.2);
      ctx.fillStyle = duskWarmth > 0.32
        ? '#FFE8CA'
        : lerpColor('#FDF7EB', '#63768C', night * 0.68);
      ctx.beginPath();
      ctx.moveTo(jTop[0], jTop[1]);
      ctx.quadraticCurveTo(jBelly[0], jBelly[1], bowStay[0], bowStay[1]);
      ctx.lineTo(jClew[0], jClew[1]);
      ctx.closePath();
      ctx.fill();

      // 桅顶随风飘动的彩旗小三角
      const flagWave = Math.sin(t * 4.2 + phase) * 0.6;
      const fEnd = pt(-2.2, billow * 0.35 + flagWave, 15.6);
      const fBot = pt(0.3, 0, 14.7);
      ctx.fillStyle = lerpColor(pennant, '#78483A', night * 0.52);
      ctx.beginPath();
      ctx.moveTo(mastTop[0], mastTop[1]);
      ctx.lineTo(fEnd[0], fEnd[1]);
      ctx.lineTo(fBot[0], fBot[1]);
      ctx.closePath();
      ctx.fill();
    }

    // 暮光/夜景桅顶暖光航行灯
    if (night > 0.22) {
      const la = Math.min(1, (night - 0.22) / 0.45);
      const lPos = isYacht ? pt(-2.8, 0, 6.8) : pt(0.3, 0, 16.0);
      const halo = ctx.createRadialGradient(lPos[0], lPos[1], 0.3 * s, lPos[0], lPos[1], 5.4 * s);
      halo.addColorStop(0, `rgba(254, 243, 199, ${(la * 0.92).toFixed(3)})`);
      halo.addColorStop(0.4, `rgba(251, 191, 36, ${(la * 0.44).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lPos[0], lPos[1], 5.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(lPos[0], lPos[1], Math.max(0.8, 1.1 * s), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 统一无格缝 2.5D 连续河道水系渲染管线（C1 连续弯道、连续岸距水深渐层、世界空间流纹、分层雕塑河岸、摇曳芦苇鹅卵石与精致轻舟）
  _drawContinuousRivers(ctx, eng, waterMeta, cam, H, W, vis, tw, th, night, t, isMacroLOD) {
    const vp = this.getViewport(H, W);
    const baseX = vp.cx + cam.panX;
    const baseY = vp.cy - (MAX_GRID_SIZE - 1) * th + cam.panY;
    const toX = (gx, gy) => baseX + (gx - gy) * tw;
    const toY = (gx, gy) => baseY + (gx + gy) * th;
    const s = tw / ISO_TW;
    const K = 0.55228475; // 1/4 圆标准三次贝塞尔控制点系数，实现世界空间严格 C1 连续圆弧弯道！
    const eps = 0.9 / Math.max(12, tw);

    const minGx = vis.minGx;
    const maxGx = vis.maxGx;
    const minGy = vis.minGy;
    const maxGy = vis.maxGy;

    const riverTiles = [];
    const coveMap = new Map();
    const carvedCoves = [];
    let minSX = Infinity;
    let maxSX = -Infinity;
    let minSY = Infinity;
    let maxSY = -Infinity;

    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const tile = eng.tileAt(gx, gy);
        if (!tile) continue;
        const wm = waterMeta[tile.idx];
        if (!wm) continue;
        const sx = toX(gx, gy);
        const sy = toY(gx, gy);
        if (sx < -tw * 3.2 || sx > W + tw * 3.2 || sy < -th * 5.2 || sy > H + th * 6.2) continue;
        if (tile.terrain === 'water' && wm.kind === 'river') {
          const outerMask = this._getRiverOuterCornerMask(eng, tile, wm);
          const hasBridge = !!(tile.building || getTrackOverlays(tile).length);
          riverTiles.push({ gx, gy, sx, sy, tile, wm, outerMask, hasBridge });
          if (sx < minSX) minSX = sx;
          if (sx > maxSX) maxSX = sx;
          if (sy < minSY) minSY = sy;
          if (sy > maxSY) maxSY = sy;
        } else if (wm.kind === 'land' && wm.riverMask) {
          const cm = this._getCarvedRiverCoveMask(eng, waterMeta, gx, gy);
          if (cm) {
            coveMap.set(tile.idx, cm);
            carvedCoves.push({ gx, gy, sx, sy, tile, cm });
          }
        }
      }
    }

    if (riverTiles.length === 0) return;

    const getCoveAt = (gx, gy) => {
      if (gx < 0 || gy < 0 || gx >= MAX_GRID_SIZE || gy >= MAX_GRID_SIZE) return 0;
      const idx = gy * MAX_GRID_SIZE + gx;
      if (coveMap.has(idx)) return coveMap.get(idx);
      const cm = this._getCarvedRiverCoveMask(eng, waterMeta, gx, gy);
      coveMap.set(idx, cm);
      return cm;
    };

    const addQuarterArc = (ax, ay, cx, cy, bx, by) => {
      const c1x = ax + (cx - ax) * K;
      const c1y = ay + (cy - ay) * K;
      const c2x = bx + (cx - bx) * K;
      const c2y = by + (cy - by) * K;
      ctx.bezierCurveTo(toX(c1x, c1y), toY(c1x, c1y), toX(c2x, c2y), toY(c2x, c2y), toX(bx, by), toY(bx, by));
    };

    const fogStyle = night > 0.4 ? 'rgba(15, 23, 42, 0.34)' : 'rgba(226, 245, 255, 0.22)';

    // ---- 1) 河道外凸圆角外侧草坡补底（精确采样相邻陆地地表色与未解锁雾层，与邻格草坪零色差零缝隙） ----
    const fillOuterCornerGrass = (gx, gy, p1x, p1y, vx, vy, p2x, p2y, nb1, nb2) => {
      const c1 = nb1 ? this._getLandSurfaceColor(nb1, waterMeta[nb1.idx], night) : null;
      const c2 = nb2 ? this._getLandSurfaceColor(nb2, waterMeta[nb2.idx], night) : null;
      const fillCol = c1 && c2 ? lerpColor(c1, c2, 0.5) : c1 || c2 || lerpColor('#65A03D', '#1B3632', night * 0.68);
      ctx.beginPath();
      ctx.moveTo(toX(p1x, p1y), toY(p1x, p1y));
      ctx.lineTo(toX(vx, vy), toY(vx, vy));
      ctx.lineTo(toX(p2x, p2y), toY(p2x, p2y));
      ctx.closePath();
      ctx.fillStyle = fillCol;
      ctx.fill();
      const locked1 = !!(nb1 && !nb1.unlocked);
      const locked2 = !!(nb2 && !nb2.unlocked);
      if (locked1 || locked2) {
        ctx.save();
        if (locked1 !== locked2) ctx.globalAlpha = 0.5;
        ctx.fillStyle = fogStyle;
        ctx.fill();
        ctx.restore();
      }
    };

    for (const rt of riverTiles) {
      const om = rt.outerMask;
      if (!om) continue;
      const { gx, gy } = rt;
      if (om & 1) {
        fillOuterCornerGrass(gx, gy, gx - 0.5, gy, gx - 0.5, gy - 0.5, gx, gy - 0.5, eng.tileAt(gx - 1, gy), eng.tileAt(gx, gy - 1));
      }
      if (om & 2) {
        fillOuterCornerGrass(gx, gy, gx, gy - 0.5, gx + 0.5, gy - 0.5, gx + 0.5, gy, eng.tileAt(gx, gy - 1), eng.tileAt(gx + 1, gy));
      }
      if (om & 4) {
        fillOuterCornerGrass(gx, gy, gx + 0.5, gy, gx + 0.5, gy + 0.5, gx, gy + 0.5, eng.tileAt(gx + 1, gy), eng.tileAt(gx, gy + 1));
      }
      if (om & 8) {
        fillOuterCornerGrass(gx, gy, gx, gy + 0.5, gx - 0.5, gy + 0.5, gx - 0.5, gy, eng.tileAt(gx, gy + 1), eng.tileAt(gx - 1, gy));
      }
    }

    // ---- 2) 收集全部顺时针定向河岸段（行进方向右侧为水、左侧为陆），按半格整数端点串联为完整平滑岸线链 ----
    const segs = [];
    for (const rt of riverTiles) {
      const { gx, gy, wm, outerMask, hasBridge } = rt;
      const lm = wm.landMask || 0;
      const sm = wm.sandMask || 0;
      const rNW = !!(outerMask & 1);
      const rNE = !!(outerMask & 2);
      const rSE = !!(outerMask & 4);
      const rSW = !!(outerMask & 8);

      // W 岸（Left -> Top）
      if (lm & 8) {
        const isSand = !!(sm & 8);
        const nbCove = getCoveAt(gx - 1, gy);
        if (!rSW && nbCove !== 6) {
          segs.push({ ax: gx - 0.5, ay: gy + 0.5, bx: gx - 0.5, by: gy, curved: false, isSand, hasBridge, gx, gy });
        }
        if (!rNW && nbCove !== 3) {
          segs.push({ ax: gx - 0.5, ay: gy, bx: gx - 0.5, by: gy - 0.5, curved: false, isSand, hasBridge, gx, gy });
        }
      }
      // N 岸（Top -> Right）
      if (lm & 1) {
        const isSand = !!(sm & 1);
        const nbCove = getCoveAt(gx, gy - 1);
        if (!rNW && nbCove !== 12) {
          segs.push({ ax: gx - 0.5, ay: gy - 0.5, bx: gx, by: gy - 0.5, curved: false, isSand, hasBridge, gx, gy });
        }
        if (!rNE && nbCove !== 6) {
          segs.push({ ax: gx, ay: gy - 0.5, bx: gx + 0.5, by: gy - 0.5, curved: false, isSand, hasBridge, gx, gy });
        }
      }
      // E 岸（Right -> Bottom）
      if (lm & 2) {
        const isSand = !!(sm & 2);
        const nbCove = getCoveAt(gx + 1, gy);
        if (!rNE && nbCove !== 9) {
          segs.push({ ax: gx + 0.5, ay: gy - 0.5, bx: gx + 0.5, by: gy, curved: false, isSand, hasBridge, gx, gy });
        }
        if (!rSE && nbCove !== 12) {
          segs.push({ ax: gx + 0.5, ay: gy, bx: gx + 0.5, by: gy + 0.5, curved: false, isSand, hasBridge, gx, gy });
        }
      }
      // S 岸（Bottom -> Left）
      if (lm & 4) {
        const isSand = !!(sm & 4);
        const nbCove = getCoveAt(gx, gy + 1);
        if (!rSE && nbCove !== 3) {
          segs.push({ ax: gx + 0.5, ay: gy + 0.5, bx: gx, by: gy + 0.5, curved: false, isSand, hasBridge, gx, gy });
        }
        if (!rSW && nbCove !== 9) {
          segs.push({ ax: gx, ay: gy + 0.5, bx: gx - 0.5, by: gy + 0.5, curved: false, isSand, hasBridge, gx, gy });
        }
      }

      // 外凸 1/4 圆角弧
      if (rNW) segs.push({ ax: gx - 0.5, ay: gy, cx: gx - 0.5, cy: gy - 0.5, bx: gx, by: gy - 0.5, curved: true, isSand: false, hasBridge: false, gx, gy });
      if (rNE) segs.push({ ax: gx, ay: gy - 0.5, cx: gx + 0.5, cy: gy - 0.5, bx: gx + 0.5, by: gy, curved: true, isSand: false, hasBridge: false, gx, gy });
      if (rSE) segs.push({ ax: gx + 0.5, ay: gy, cx: gx + 0.5, cy: gy + 0.5, bx: gx, by: gy + 0.5, curved: true, isSand: false, hasBridge: false, gx, gy });
      if (rSW) segs.push({ ax: gx, ay: gy + 0.5, cx: gx - 0.5, cy: gy + 0.5, bx: gx - 0.5, by: gy, curved: true, isSand: false, hasBridge: false, gx, gy });
    }

    // 内凹削角 1/4 圆弧（严格保持行进方向右侧为水，与外凸圆弧在边中点 C1 平滑相切！）
    for (const cv of carvedCoves) {
      const { gx, gy, cm } = cv;
      if (cm === 3) {
        segs.push({ ax: gx + 0.5, ay: gy, cx: gx + 0.5, cy: gy - 0.5, bx: gx, by: gy - 0.5, curved: true, isSand: false, hasBridge: false, gx, gy });
      } else if (cm === 6) {
        segs.push({ ax: gx, ay: gy + 0.5, cx: gx + 0.5, cy: gy + 0.5, bx: gx + 0.5, by: gy, curved: true, isSand: false, hasBridge: false, gx, gy });
      } else if (cm === 12) {
        segs.push({ ax: gx - 0.5, ay: gy, cx: gx - 0.5, cy: gy + 0.5, bx: gx, by: gy + 0.5, curved: true, isSand: false, hasBridge: false, gx, gy });
      } else if (cm === 9) {
        segs.push({ ax: gx, ay: gy - 0.5, cx: gx - 0.5, cy: gy - 0.5, bx: gx - 0.5, by: gy, curved: true, isSand: false, hasBridge: false, gx, gy });
      }
    }

    // 串联为连续多段链（消除半透明水深渐变与护岸描边的接点重叠亮斑！）
    const ptKey = (x, y) => `${Math.round(x * 2)},${Math.round(y * 2)}`;
    const outMap = new Map();
    const inDeg = new Map();
    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i];
      const sk = ptKey(sg.ax, sg.ay);
      const ek = ptKey(sg.bx, sg.by);
      if (!outMap.has(sk)) outMap.set(sk, []);
      outMap.get(sk).push(i);
      inDeg.set(ek, (inDeg.get(ek) || 0) + 1);
    }
    const used = new Uint8Array(segs.length);
    const chains = [];
    const buildChain = (startIdx) => {
      const ch = [];
      let idx = startIdx;
      while (idx !== -1 && !used[idx]) {
        used[idx] = 1;
        const sg = segs[idx];
        ch.push(sg);
        const ek = ptKey(sg.bx, sg.by);
        const list = outMap.get(ek);
        let next = -1;
        if (list) {
          for (let j = 0; j < list.length; j++) {
            if (!used[list[j]]) {
              next = list[j];
              break;
            }
          }
        }
        idx = next;
      }
      if (ch.length) chains.push(ch);
    };
    for (let i = 0; i < segs.length; i++) {
      if (!used[i] && !inDeg.get(ptKey(segs[i].ax, segs[i].ay))) buildChain(i);
    }
    for (let i = 0; i < segs.length; i++) {
      if (!used[i]) buildChain(i);
    }

    // ---- 3) 构建单一连续平滑河道裁剪区（零内部格缝、零外溢青边！） ----
    ctx.save();
    ctx.beginPath();
    for (const rt of riverTiles) {
      const { gx, gy, wm, outerMask } = rt;
      const lm = wm.landMask || 0;
      const dm = wm.diagLandMask || 0;
      const rNW = !!(outerMask & 1);
      const rNE = !!(outerMask & 2);
      const rSE = !!(outerMask & 4);
      const rSW = !!(outerMask & 8);
      const eN = lm & 1 ? 0 : eps;
      const eE = lm & 2 ? 0 : eps;
      const eS = lm & 4 ? 0 : eps;
      const eW = lm & 8 ? 0 : eps;

      // 若对角陆地未削角且双侧均水，则顶点不外扩以免渗入对角陆地
      const nwBlock = !!(eN && eW && (dm & 8) && getCoveAt(gx - 1, gy - 1) !== 6);
      const neBlock = !!(eN && eE && (dm & 1) && getCoveAt(gx + 1, gy - 1) !== 12);
      const seBlock = !!(eS && eE && (dm & 2) && getCoveAt(gx + 1, gy + 1) !== 9);
      const swBlock = !!(eS && eW && (dm & 4) && getCoveAt(gx - 1, gy + 1) !== 3);

      if (rNW) {
        ctx.moveTo(toX(gx - 0.5, gy), toY(gx - 0.5, gy));
        addQuarterArc(gx - 0.5, gy, gx - 0.5, gy - 0.5, gx, gy - 0.5);
      } else {
        const vx = gx - 0.5 - (nwBlock ? 0 : eW);
        const vy = gy - 0.5 - (nwBlock ? 0 : eN);
        ctx.moveTo(toX(vx, vy), toY(vx, vy));
      }

      if (rNE) {
        ctx.lineTo(toX(gx, gy - 0.5), toY(gx, gy - 0.5));
        addQuarterArc(gx, gy - 0.5, gx + 0.5, gy - 0.5, gx + 0.5, gy);
      } else {
        const vx = gx + 0.5 + (neBlock ? 0 : eE);
        const vy = gy - 0.5 - (neBlock ? 0 : eN);
        ctx.lineTo(toX(vx, vy), toY(vx, vy));
      }

      if (rSE) {
        ctx.lineTo(toX(gx + 0.5, gy), toY(gx + 0.5, gy));
        addQuarterArc(gx + 0.5, gy, gx + 0.5, gy + 0.5, gx, gy + 0.5);
      } else {
        const vx = gx + 0.5 + (seBlock ? 0 : eE);
        const vy = gy + 0.5 + (seBlock ? 0 : eS);
        ctx.lineTo(toX(vx, vy), toY(vx, vy));
      }

      if (rSW) {
        ctx.lineTo(toX(gx, gy + 0.5), toY(gx, gy + 0.5));
        addQuarterArc(gx, gy + 0.5, gx - 0.5, gy + 0.5, gx - 0.5, gy);
      } else {
        const vx = gx - 0.5 - (swBlock ? 0 : eW);
        const vy = gy + 0.5 + (swBlock ? 0 : eS);
        ctx.lineTo(toX(vx, vy), toY(vx, vy));
      }
      ctx.closePath();
    }

    for (const cv of carvedCoves) {
      const { gx, gy, cm } = cv;
      if (cm === 3) {
        ctx.moveTo(toX(gx, gy - 0.5 - eps), toY(gx, gy - 0.5 - eps));
        ctx.lineTo(toX(gx + 0.5 + eps, gy - 0.5 - eps), toY(gx + 0.5 + eps, gy - 0.5 - eps));
        ctx.lineTo(toX(gx + 0.5 + eps, gy), toY(gx + 0.5 + eps, gy));
        ctx.lineTo(toX(gx + 0.5, gy), toY(gx + 0.5, gy));
        addQuarterArc(gx + 0.5, gy, gx + 0.5, gy - 0.5, gx, gy - 0.5);
        ctx.closePath();
      } else if (cm === 6) {
        ctx.moveTo(toX(gx + 0.5 + eps, gy), toY(gx + 0.5 + eps, gy));
        ctx.lineTo(toX(gx + 0.5 + eps, gy + 0.5 + eps), toY(gx + 0.5 + eps, gy + 0.5 + eps));
        ctx.lineTo(toX(gx, gy + 0.5 + eps), toY(gx, gy + 0.5 + eps));
        ctx.lineTo(toX(gx, gy + 0.5), toY(gx, gy + 0.5));
        addQuarterArc(gx, gy + 0.5, gx + 0.5, gy + 0.5, gx + 0.5, gy);
        ctx.closePath();
      } else if (cm === 12) {
        ctx.moveTo(toX(gx, gy + 0.5 + eps), toY(gx, gy + 0.5 + eps));
        ctx.lineTo(toX(gx - 0.5 - eps, gy + 0.5 + eps), toY(gx - 0.5 - eps, gy + 0.5 + eps));
        ctx.lineTo(toX(gx - 0.5 - eps, gy), toY(gx - 0.5 - eps, gy));
        ctx.lineTo(toX(gx - 0.5, gy), toY(gx - 0.5, gy));
        addQuarterArc(gx - 0.5, gy, gx - 0.5, gy + 0.5, gx, gy + 0.5);
        ctx.closePath();
      } else if (cm === 9) {
        ctx.moveTo(toX(gx - 0.5 - eps, gy), toY(gx - 0.5 - eps, gy));
        ctx.lineTo(toX(gx - 0.5 - eps, gy - 0.5 - eps), toY(gx - 0.5 - eps, gy - 0.5 - eps));
        ctx.lineTo(toX(gx, gy - 0.5 - eps), toY(gx, gy - 0.5 - eps));
        ctx.lineTo(toX(gx, gy - 0.5), toY(gx, gy - 0.5));
        addQuarterArc(gx, gy - 0.5, gx - 0.5, gy - 0.5, gx - 0.5, gy);
        ctx.closePath();
      }
    }
    ctx.clip();

    // ---- 4) 连续河道光学水深着色（深水主航道底色 + 河口蔚蓝融色 + 沿真实曲线岸线的无缝浅水渐层！） ----
    const duskWarmth = Math.sin(Math.min(1, Math.max(0, night / 0.85)) * Math.PI);
    const deepCol = lerpColor('#116883', '#061E2E', night * 0.84);
    const midCol = lerpColor('#1C8C9D', '#0A2C3B', night * 0.83);
    const bankCol = lerpColor('#39BAA7', '#103D4A', night * 0.82);
    const shallowRimCol = lerpColor('#66D9C6', '#1D5866', night * 0.8);

    ctx.fillStyle = deepCol;
    ctx.fillRect(minSX - tw * 2.5, minSY - th * 3.5, maxSX - minSX + tw * 5, maxSY - minSY + th * 7);

    // 沿完整连续岸线链向河心描边 5 阶光学浅水带（直河段与 S 弯道均自然贴岸浅青、河心深碧，零菱形色块跳变！）
    const traceAllChains = () => {
      ctx.beginPath();
      for (const ch of chains) {
        const first = ch[0];
        ctx.moveTo(toX(first.ax, first.ay), toY(first.ax, first.ay));
        for (let i = 0; i < ch.length; i++) {
          const sg = ch[i];
          if (sg.curved) addQuarterArc(sg.ax, sg.ay, sg.cx, sg.cy, sg.bx, sg.by);
          else ctx.lineTo(toX(sg.bx, sg.by), toY(sg.bx, sg.by));
        }
      }
    };

    if (chains.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const depthBands = isMacroLOD
        ? [
            [30 * s, midCol, 0.58],
            [13 * s, bankCol, 0.72],
          ]
        : [
            [46 * s, midCol, 0.42],
            [31 * s, midCol, 0.54],
            [19.5 * s, lerpColor(midCol, bankCol, 0.56), 0.62],
            [10.8 * s, bankCol, 0.72],
            [4.8 * s, shallowRimCol, 0.34],
          ];
      traceAllChains();
      for (const [lw, col, a] of depthBands) {
        ctx.globalAlpha = a;
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1, lw);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 河口平滑渐融海湾：沿入海口流向用宽跨度线性梯度无缝衔接海洋河口浅海色，彻底消除河海交界硬折线与上游色差台阶！
    const duskToneR = Math.max(0, Math.min(1, duskWarmth * 0.85));
    const oceanAqua = lerpColor(lerpColor('#35C3DA', '#4CA9BE', duskToneR * 0.42), '#0E3B57', night * 0.89);
    const oceanSurf = lerpColor(lerpColor('#47D4DF', '#65B8C2', duskToneR * 0.45), '#11425E', night * 0.90);
    const mouthEdgeCol = lerpColor(oceanAqua, oceanSurf, 0.38);
    for (const rt of riverTiles) {
      if (!(rt.wm.oceanEdgeMask & 4)) continue;
      const gx = rt.gx;
      const gy = rt.gy;
      const gFromX = toX(gx, gy - 2.6);
      const gFromY = toY(gx, gy - 2.6);
      const gToX = toX(gx, gy + 0.52);
      const gToY = toY(gx, gy + 0.52);
      const mg = ctx.createLinearGradient(gFromX, gFromY, gToX, gToY);
      const colInt = parseHexColor(mouthEdgeCol, 0x3ac8dc);
      const rC = (colInt >> 16) & 255;
      const gC = (colInt >> 8) & 255;
      const bC = colInt & 255;
      mg.addColorStop(0, `rgba(${rC},${gC},${bC},0)`);
      mg.addColorStop(0.45, `rgba(${rC},${gC},${bC},0.38)`);
      mg.addColorStop(0.8, `rgba(${rC},${gC},${bC},0.82)`);
      mg.addColorStop(1, `rgba(${rC},${gC},${bC},0.98)`);
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(toX(gx - 0.58, gy - 2.65), toY(gx - 0.58, gy - 2.65));
      ctx.lineTo(toX(gx + 0.58, gy - 2.65), toY(gx + 0.58, gy - 2.65));
      ctx.lineTo(toX(gx + 0.58, gy + 0.58), toY(gx + 0.58, gy + 0.58));
      ctx.lineTo(toX(gx - 0.58, gy + 0.58), toY(gx - 0.58, gy + 0.58));
      ctx.closePath();
      ctx.fill();
    }

    // ---- 5) 世界空间连续有机水流纹、浅水焦散光斑与灵动微芒（彻底告别每格刻板复制的三条短弧与圆点！） ----
    const sampleFlow = (fx, fy) => {
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const u = fx - ix;
      const v = fy - iy;
      let sxF = 0;
      let syF = 0;
      let wSum = 0;
      for (let dy = 0; dy <= 1; dy++) {
        const ny = iy + dy;
        if (ny < 0 || ny >= MAX_GRID_SIZE) continue;
        const wy = dy === 0 ? 1 - v : v;
        for (let dx = 0; dx <= 1; dx++) {
          const nx = ix + dx;
          if (nx < 0 || nx >= MAX_GRID_SIZE) continue;
          const m = waterMeta[ny * MAX_GRID_SIZE + nx];
          if (!m || m.kind !== 'river') continue;
          const w = (dx === 0 ? 1 - u : u) * wy;
          sxF += m.flowDx * w;
          syF += m.flowDy * w;
          wSum += w;
        }
      }
      if (wSum < 1e-4) return [0, 1];
      const l = Math.hypot(sxF, syF) || 1;
      return [sxF / l, syF / l];
    };

    const hash01 = (a, b) => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
      return v - Math.floor(v);
    };

    if (!isMacroLOD) {
      // 5a) 柔和浅水微焦散光晕（低透明、跨格漂移，赋予水体通透深度感）
      const causticCol = duskWarmth > 0.28
        ? '253, 214, 178'
        : night > 0.45
          ? '125, 211, 252'
          : '165, 250, 240';
      const causticBaseAlpha = night > 0.5 ? 0.055 : 0.085;
      for (const rt of riverTiles) {
        const h = hash01(rt.gx + 1.3, rt.gy + 2.7);
        if (h > 0.58) continue;
        const drift = Math.sin(t * 0.85 + h * 12.5 + rt.gy * 0.45) * 0.14;
        const cgx = rt.gx + (hash01(rt.gx, rt.gy + 9.1) - 0.5) * 0.65;
        const cgy = rt.gy + (hash01(rt.gx + 5.7, rt.gy) - 0.5) * 0.65 + drift;
        const cx = toX(cgx, cgy);
        const cy = toY(cgx, cgy);
        const rx = Math.max(0.8, (5.5 + h * 6.5) * s);
        const ry = Math.max(0.6, rx * 0.44);
        const pulse = 0.65 + 0.35 * Math.sin(t * 1.9 + h * 19.3);
        ctx.fillStyle = `rgba(${causticCol}, ${(causticBaseAlpha * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, -0.42, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5b) 顺流跨格丝绸感水流细纹（沿双线性流场平流，弯道处自然弯曲，绝不暴露网格！）
      const ribRgb = duskWarmth > 0.32
        ? '255, 224, 194'
        : night > 0.45
          ? '165, 234, 252'
          : '232, 255, 252';
      const troughAlphaMax = night > 0.45 ? 0.16 : 0.12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (const rt of riverTiles) {
        const lanes = rt.wm.depth >= 1 ? 2 : 1;
        for (let k = 0; k < lanes; k++) {
          const hA = hash01(rt.gx * 1.7 + k * 7.3, rt.gy * 1.9 + k * 3.1);
          const hB = hash01(rt.gx * 2.3 + k * 5.1, rt.gy * 1.3 + k * 8.9);
          const hC = hash01(rt.gx * 0.9 + k * 11.7, rt.gy * 2.7 + k * 4.3);
          if (k === 1 && hC > 0.68) continue;

          const speed = 0.24 + hA * 0.16;
          const phase = posMod(t * speed + hB, 1);
          const fade = Math.sin(phase * Math.PI);
          if (fade < 0.04) continue;

          const span = (0.58 + hC * 0.56);
          const startGx = rt.gx + (hA - 0.5) * 0.72 + (phase - 0.5) * rt.wm.flowDx * 0.7;
          const startGy = rt.gy + (hB - 0.5) * 0.72 + (phase - 0.5) * rt.wm.flowDy * 0.7;
          const pts = [];
          let curX = startGx;
          let curY = startGy;
          const steps = 4;
          const stepLen = span / steps;
          for (let st = 0; st <= steps; st++) {
            const [fdx, fdy] = sampleFlow(curX, curY);
            const perpX = -fdy;
            const perpY = fdx;
            const wig = Math.sin(t * 1.7 + hA * 18 + st * 1.15) * 0.038;
            pts.push([toX(curX + perpX * wig, curY + perpY * wig), toY(curX + perpX * wig, curY + perpY * wig)]);
            curX += fdx * stepLen;
            curY += fdy * stepLen;
          }

          const drawSmoothRibbon = (dyOff) => {
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1] + dyOff);
            for (let pIdx = 1; pIdx < pts.length - 1; pIdx++) {
              const mx = (pts[pIdx][0] + pts[pIdx + 1][0]) * 0.5;
              const my = (pts[pIdx][1] + pts[pIdx + 1][1]) * 0.5;
              ctx.quadraticCurveTo(pts[pIdx][0], pts[pIdx][1] + dyOff, mx, my + dyOff);
            }
            const last = pts[pts.length - 1];
            ctx.lineTo(last[0], last[1] + dyOff);
            ctx.stroke();
          };

          const baseW = (0.72 + hC * 0.48) * s;
          // 轻微暗波谷衬托水纹立体感
          ctx.strokeStyle = `rgba(6, 46, 66, ${(fade * troughAlphaMax).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.65, baseW * 1.15);
          drawSmoothRibbon(0.9 * s);

          // 柔光丝绸水波脊线
          const hiAlpha = fade * (night > 0.45 ? 0.22 : 0.24 + hB * 0.14);
          ctx.strokeStyle = `rgba(${ribRgb}, ${hiAlpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, baseW);
          drawSmoothRibbon(0);
        }

        // 5c) 纤细星芒水面碎光（极细长针状微澜，绝非生硬白椭圆点！）
        const spHash = hash01(rt.gx * 3.7, rt.gy * 5.3);
        const twk = Math.sin(t * 2.6 + spHash * 27.4 + rt.gx * 1.4 + rt.gy * 2.1);
        if (twk > 0.72) {
          const sa = Math.pow((twk - 0.72) / 0.28, 1.5);
          const sgx = rt.gx + (hash01(rt.gx + 4.1, rt.gy + 1.9) - 0.5) * 0.72;
          const sgy = rt.gy + (hash01(rt.gx + 8.3, rt.gy + 6.2) - 0.5) * 0.72;
          const spx = toX(sgx, sgy);
          const spy = toY(sgx, sgy);
          const glCol = duskWarmth > 0.3
            ? `rgba(255, 232, 198, ${(sa * 0.62).toFixed(3)})`
            : night > 0.45
              ? `rgba(204, 240, 255, ${(sa * 0.45).toFixed(3)})`
              : `rgba(255, 254, 240, ${(sa * 0.68).toFixed(3)})`;
          ctx.fillStyle = glCol;
          const glW = Math.max(0.7, (1.8 + spHash * 1.2) * s);
          const glH = Math.max(0.35, 0.52 * s);
          ctx.beginPath();
          ctx.moveTo(spx - glW, spy);
          ctx.lineTo(spx, spy - glH);
          ctx.lineTo(spx + glW, spy);
          ctx.lineTo(spx, spy + glH);
          ctx.closePath();
          ctx.fill();
        }

        // 5d) 跨河桥墩下方水体投影、入水柔环与顺流分水涟漪
        if (rt.hasBridge) {
          const fdx = rt.wm.flowDx;
          const fdy = rt.wm.flowDy;
          const vx = (fdx - fdy) * tw;
          const vy = (fdx + fdy) * th;
          const vLen = Math.hypot(vx, vy) || 1;
          const ux = vx / vLen;
          const uy = vy / vLen;
          // 桥墩底座水下接触阴影
          ctx.fillStyle = night > 0.45 ? 'rgba(3, 14, 24, 0.34)' : 'rgba(6, 38, 54, 0.22)';
          ctx.beginPath();
          ctx.ellipse(rt.sx, rt.sy + 2.4 * s, Math.max(1, 9.5 * s), Math.max(0.6, 4.4 * s), 0, 0, Math.PI * 2);
          ctx.fill();
          const wp = posMod(t * 0.85 + rt.gx * 0.31 + rt.gy * 0.43, 1);
          const wa = Math.sin(wp * Math.PI) * (night > 0.45 ? 0.24 : 0.46);
          ctx.strokeStyle = `rgba(235, 253, 255, ${wa.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.75, 1.0 * s);
          ctx.beginPath();
          ctx.ellipse(
            rt.sx + ux * (2.5 + wp * 3.5) * s,
            rt.sy + 2.2 * s + uy * (2.5 + wp * 3.5) * s,
            Math.max(0.6, (3.4 + wp * 5.2) * s),
            Math.max(0.4, (1.6 + wp * 2.4) * s),
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
      }
    }

    // ---- 6) 2.5D 分层雕塑河岸（连续弯曲土石分层坡面、明暗受光差、湿润水际暗带、浅水柔影与微起伏草坡悬檐） ----
    const bankDrop = Math.max(2.2, 5.8 * s);
    const sandDrop = Math.max(1.4, 3.1 * s);
    const grassLip = Math.max(1.1, 2.05 * s);

    // 将每条岸线链细分为密集采样点以同时服务：上岸立体坡体、下岸前景柔影、水际鹅卵石与摇曳芦苇丛
    const sampleSegPoints = (sg) => {
      const steps = sg.curved ? (isMacroLOD ? 5 : 10) : 2;
      const pts = [];
      if (!sg.curved) {
        const ax = toX(sg.ax, sg.ay);
        const ay = toY(sg.ax, sg.ay);
        const bx = toX(sg.bx, sg.by);
        const by = toY(sg.bx, sg.by);
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          pts.push({ x: ax + (bx - ax) * u, y: ay + (by - ay) * u, gx: sg.ax + (sg.bx - sg.ax) * u, gy: sg.ay + (sg.by - sg.ay) * u });
        }
      } else {
        const p0x = sg.ax;
        const p0y = sg.ay;
        const c1x = sg.ax + (sg.cx - sg.ax) * K;
        const c1y = sg.ay + (sg.cy - sg.ay) * K;
        const c2x = sg.bx + (sg.cx - sg.bx) * K;
        const c2y = sg.by + (sg.cy - sg.by) * K;
        const p3x = sg.bx;
        const p3y = sg.by;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const om = 1 - u;
          const gxP = om * om * om * p0x + 3 * om * om * u * c1x + 3 * om * u * u * c2x + u * u * u * p3x;
          const gyP = om * om * om * p0y + 3 * om * om * u * c1y + 3 * om * u * u * c2y + u * u * u * p3y;
          pts.push({ x: toX(gxP, gyP), y: toY(gxP, gyP), gx: gxP, gy: gyP });
        }
      }
      return pts;
    };

    const reedAnchors = [];
    const pebbleAnchors = [];
    const bankStones = [];

    // 6a) 上岸（W 迎光侧 / N 背光侧 / 弯道切线连续过渡）分层立体护岸与投射水影
    for (const ch of chains) {
      const upperChords = [];
      const fgRun = [];

      for (let si = 0; si < ch.length; si++) {
        const sg = ch[si];
        const pts = sampleSegPoints(sg);
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const tx = b.x - a.x;
          const ty = b.y - a.y;
          const len = Math.hypot(tx, ty);
          if (len < 0.01) continue;
          const nx = -ty / len;
          const ny = tx / len; // 指向水体内部的屏幕空间单位法线

          // 上岸向弯道轮廓切点微微延展 (ny >= -0.18)，由外层河道 clip 精确裁出自然 3D 圆柱转折！
          if (ny >= -0.18) {
            const drop = sg.isSand ? sandDrop : bankDrop;
            const sun = Math.max(0, Math.min(1, (nx + 0.65) / 1.3));
            upperChords.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, ux: tx / len, uy: ty / len, nx, ny, drop, sun, isSand: sg.isSand, hasBridge: sg.hasBridge, gx: (a.gx + b.gx) * 0.5, gy: (a.gy + b.gy) * 0.5 });

            // 采样微生态（仅在清晰可见的纯上岸非桥梁非沙滩处播种）
            if (!isMacroLOD && !sg.isSand && !sg.hasBridge && ny > 0.35 && s >= 0.56) {
              const mx = (a.x + b.x) * 0.5;
              const my = (a.y + b.y) * 0.5;
              const mgx = (a.gx + b.gx) * 0.5;
              const mgy = (a.gy + b.gy) * 0.5;
              const rh = hash01(Math.round(mgx * 4) * 1.3, Math.round(mgy * 4) * 2.1);
              if (i === 0 && !sg.curved) {
                if (rh < 0.34) pebbleAnchors.push({ x: mx, y: my + drop + 0.4 * s, sun, seed: rh });
                if (rh > 0.62) reedAnchors.push({ x: mx, y: my + drop * 0.34, sun, seed: rh, isUpper: true, phase: mgx * 1.1 + mgy * 0.85 });
                if (rh >= 0.25 && rh <= 0.78) bankStones.push({ x: mx, y: my + drop * (0.48 + (rh - 0.25) * 0.62), sun, seed: rh });
              } else if (sg.curved && i === 4) {
                if (rh < 0.45) pebbleAnchors.push({ x: mx, y: my + drop + 0.35 * s, sun, seed: rh });
                if (rh > 0.52) reedAnchors.push({ x: mx, y: my + drop * 0.36, sun, seed: rh, isUpper: true, phase: mgx * 1.1 + mgy * 0.85 });
              }
            }
          }

          if (ny < 0.04) {
            fgRun.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, nx, ny, isSand: sg.isSand, hasBridge: sg.hasBridge, gx: (a.gx + b.gx) * 0.5, gy: (a.gy + b.gy) * 0.5 });
            if (!isMacroLOD && !sg.isSand && !sg.hasBridge && ny < -0.45 && i === 0 && !sg.curved && s >= 0.6) {
              const mgx = (a.gx + b.gx) * 0.5;
              const mgy = (a.gy + b.gy) * 0.5;
              const fh = hash01(Math.round(mgx * 4) * 3.1, Math.round(mgy * 4) * 1.7);
              if (fh > 0.66) {
                reedAnchors.push({ x: (a.x + b.x) * 0.5 + nx * 0.9 * s, y: (a.y + b.y) * 0.5 + ny * 0.9 * s, sun: 0.55, seed: fh, isUpper: false, phase: mgx * 0.9 + mgy * 1.2 });
              } else if (fh < 0.24) {
                pebbleAnchors.push({ x: (a.x + b.x) * 0.5 + nx * 1.8 * s, y: (a.y + b.y) * 0.5 + ny * 1.8 * s, sun: 0.5, seed: fh });
              }
            }
          }
        }
      }

      // 6a-1: 投射在浅水上的双层连续柔和岸影（按连续片段合成单一闭合带，消除半透明重叠加深条纹！）
      if (upperChords.length > 0) {
        const pad = 0.45;
        const runs = [];
        let curRun = [];
        for (let i = 0; i < upperChords.length; i++) {
          const c = upperChords[i];
          const prev = curRun.length ? curRun[curRun.length - 1] : null;
          if (prev && (Math.hypot(c.ax - prev.bx, c.ay - prev.by) > 1.2 || c.isSand !== prev.isSand)) {
            runs.push(curRun);
            curRun = [];
          }
          curRun.push(c);
        }
        if (curRun.length) runs.push(curRun);

        for (const run of runs) {
          const isSand = run[0].isSand;
          const shBase = isSand ? 'rgba(210, 178, 114, 0.20)' : night > 0.45 ? 'rgba(3, 14, 24, 0.36)' : 'rgba(6, 38, 54, 0.24)';
          const shOuter = isSand ? 'rgba(210, 178, 114, 0.09)' : night > 0.45 ? 'rgba(3, 14, 24, 0.15)' : 'rgba(6, 38, 54, 0.10)';
          const fillShadowRibbon = (extraH, style) => {
            ctx.fillStyle = style;
            ctx.beginPath();
            ctx.moveTo(run[0].ax, run[0].ay + run[0].drop);
            for (let i = 0; i < run.length; i++) {
              ctx.lineTo(run[i].bx, run[i].by + run[i].drop);
            }
            for (let i = run.length - 1; i >= 0; i--) {
              ctx.lineTo(run[i].bx, run[i].by + run[i].drop + extraH);
            }
            ctx.lineTo(run[0].ax, run[0].ay + run[0].drop + extraH);
            ctx.closePath();
            ctx.fill();
          };
          fillShadowRibbon(4.8 * s, shOuter);
          fillShadowRibbon(2.2 * s, shBase);
        }

        // 6a-2: 分层土石护岸坡面（表层暖土 -> 中层夯土岩层 -> 水际深湿泥石带，随受光角平滑明暗过渡）
        for (const c of upperChords) {
          const x0 = c.ax - c.ux * pad;
          const y0 = c.ay - c.uy * pad;
          const x1 = c.bx + c.ux * pad;
          const y1 = c.by + c.uy * pad;
          const d = c.drop;

          if (c.isSand) {
            const topSand = lerpColor(lerpColor('#D7B26B', '#E8C782', c.sun), '#343D48', night * 0.72);
            const wetSand = lerpColor(lerpColor('#B18A4A', '#C39C59', c.sun), '#252C36', night * 0.75);
            ctx.fillStyle = topSand;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x1, y1 + d);
            ctx.lineTo(x0, y0 + d);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = wetSand;
            ctx.beginPath();
            ctx.moveTo(x0, y0 + d * 0.65);
            ctx.lineTo(x1, y1 + d * 0.65);
            ctx.lineTo(x1, y1 + d + 0.4 * s);
            ctx.lineTo(x0, y0 + d + 0.4 * s);
            ctx.closePath();
            ctx.fill();
            continue;
          }

          const topEarth = lerpColor(lerpColor('#83694B', '#AC8E65', c.sun), '#283340', night * 0.76);
          const midEarth = lerpColor(lerpColor('#6B543C', '#907450', c.sun), '#1F2935', night * 0.78);
          const wetBase = lerpColor(lerpColor('#493827', '#614B34', c.sun), '#141D28', night * 0.8);

          // 完整坡壁底层（表层土）
          ctx.fillStyle = topEarth;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x1, y1 + d);
          ctx.lineTo(x0, y0 + d);
          ctx.closePath();
          ctx.fill();

          // 中层岩土分层
          ctx.fillStyle = midEarth;
          ctx.beginPath();
          ctx.moveTo(x0, y0 + d * 0.42);
          ctx.lineTo(x1, y1 + d * 0.42);
          ctx.lineTo(x1, y1 + d);
          ctx.lineTo(x0, y0 + d);
          ctx.closePath();
          ctx.fill();

          // 水际暗湿边缘带
          ctx.fillStyle = wetBase;
          ctx.beginPath();
          ctx.moveTo(x0, y0 + d * 0.78);
          ctx.lineTo(x1, y1 + d * 0.78);
          ctx.lineTo(x1, y1 + d + 0.35 * s);
          ctx.lineTo(x0, y0 + d + 0.35 * s);
          ctx.closePath();
          ctx.fill();
        }

        // 6a-3: 微妙的水际贴岸亮泽反光线
        if (!isMacroLOD) {
          ctx.strokeStyle = duskWarmth > 0.3
            ? 'rgba(255, 224, 190, 0.24)'
            : night > 0.45
              ? 'rgba(165, 234, 252, 0.20)'
              : 'rgba(225, 254, 250, 0.34)';
          ctx.lineWidth = Math.max(0.65, 0.88 * s);
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (const c of upperChords) {
            if (c.ny < 0.05) continue;
            ctx.moveTo(c.ax, c.ay + c.drop + 0.55 * s);
            ctx.lineTo(c.bx, c.by + c.drop + 0.55 * s);
          }
          ctx.stroke();
        }

        // 6a-4: 双层立体悬垂草坡压檐（深绿阴影底檐 + 贴合邻格绿草的微起伏草缘）
        for (const c of upperChords) {
          if (c.isSand) continue;
          const x0 = c.ax - c.ux * pad;
          const y0 = c.ay - c.uy * pad;
          const x1 = c.bx + c.ux * pad;
          const y1 = c.by + c.uy * pad;
          const wave = isMacroLOD
            ? 0
            : (Math.sin(c.gx * 6.3 + c.gy * 5.1) * 0.52 + Math.cos(c.gx * 11.7 - c.gy * 8.9) * 0.28) * s;
          const lipH = Math.max(0.9 * s, grassLip + wave);
          const underGrass = lerpColor(lerpColor('#346822', '#3F7D29', c.sun), '#112620', night * 0.74);
          const topGrass = lerpColor(lerpColor('#559337', '#63A23F', c.sun), '#19352E', night * 0.72);

          ctx.fillStyle = underGrass;
          ctx.beginPath();
          ctx.moveTo(x0, y0 + lipH * 0.52);
          ctx.lineTo(x1, y1 + lipH * 0.52);
          ctx.lineTo(x1, y1 + lipH + 0.75 * s);
          ctx.lineTo(x0, y0 + lipH + 0.75 * s);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = topGrass;
          ctx.beginPath();
          ctx.moveTo(x0, y0 - 0.15);
          ctx.lineTo(x1, y1 - 0.15);
          ctx.lineTo(x1, y1 + lipH);
          ctx.lineTo(x0, y0 + lipH);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 6b) 前景下岸（E / S 岸）连续柔和暗影水际线 + 微亮反光缘 + 细腻草皮边缘修边（连续子路径描边，零端点重叠加深）
      if (fgRun.length > 0 && !isMacroLOD) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const traceFg = (inwardPx) => {
          ctx.beginPath();
          for (let i = 0; i < fgRun.length; i++) {
            const f = fgRun[i];
            const prev = i > 0 ? fgRun[i - 1] : null;
            const connected = !!(prev && Math.hypot(f.ax - prev.bx, f.ay - prev.by) < 1.2);
            if (!connected) {
              ctx.moveTo(f.ax + f.nx * inwardPx, f.ay + f.ny * inwardPx);
            }
            ctx.lineTo(f.bx + f.nx * inwardPx, f.by + f.ny * inwardPx);
          }
        };
        traceFg(0);
        ctx.strokeStyle = night > 0.45 ? 'rgba(4, 16, 28, 0.36)' : 'rgba(9, 54, 70, 0.21)';
        ctx.lineWidth = Math.max(1.6, 4.6 * s);
        ctx.stroke();

        traceFg(2.0 * s);
        ctx.strokeStyle = duskWarmth > 0.3
          ? 'rgba(255, 224, 190, 0.20)'
          : night > 0.45
            ? 'rgba(165, 234, 252, 0.16)'
            : 'rgba(218, 253, 248, 0.25)';
        ctx.lineWidth = Math.max(0.55, 0.8 * s);
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i < fgRun.length; i++) {
          const f = fgRun[i];
          if (f.isSand) continue;
          const prev = i > 0 ? fgRun[i - 1] : null;
          const connected = !!(prev && !prev.isSand && Math.hypot(f.ax - prev.bx, f.ay - prev.by) < 1.2);
          if (!connected) ctx.moveTo(f.ax, f.ay);
          ctx.lineTo(f.bx, f.by);
        }
        ctx.strokeStyle = lerpColor('#589439', '#19352D', night * 0.72);
        ctx.lineWidth = Math.max(0.9, 1.45 * s);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6c) 嵌入河岸坡面的细小自然岩块质感
    if (!isMacroLOD && bankStones.length > 0) {
      for (const st of bankStones) {
        const stoneCol = lerpColor(st.sun > 0.5 ? '#9B8F7E' : '#736A5D', '#2A333E', night * 0.75);
        const rw = Math.max(0.7, (1.5 + st.seed * 1.4) * s);
        const rh = Math.max(0.45, (0.7 + (1 - st.seed) * 0.55) * s);
        ctx.fillStyle = stoneCol;
        ctx.beginPath();
        ctx.ellipse(st.x, st.y, rw, rh, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6d) 水际天然鹅卵石小簇（3~4 颗不同粒径与色相的湿润河石，带水下柔影与顶面微高光）
    if (!isMacroLOD && pebbleAnchors.length > 0) {
      const pColors = [
        lerpColor('#8E9BA3', '#2F3D4B', night * 0.72),
        lerpColor('#A4947B', '#383A44', night * 0.72),
        lerpColor('#73828C', '#24313D', night * 0.74),
      ];
      const hiCol = night > 0.45 ? 'rgba(186, 230, 253, 0.25)' : 'rgba(255, 252, 240, 0.42)';
      for (const pb of pebbleAnchors) {
        const count = pb.seed < 0.16 ? 4 : 3;
        for (let k = 0; k < count; k++) {
          const ang = pb.seed * 19 + k * 2.15;
          const ox = Math.cos(ang) * (1.8 + k * 0.9) * s;
          const oy = Math.sin(ang) * (0.7 + k * 0.35) * s;
          const rx = Math.max(0.55, (1.75 - k * 0.28 + (pb.seed * 0.5)) * s);
          const ry = Math.max(0.38, rx * 0.58);
          ctx.fillStyle = 'rgba(6, 36, 52, 0.28)';
          ctx.beginPath();
          ctx.ellipse(pb.x + ox + 0.3 * s, pb.y + oy + 0.45 * s, rx * 1.08, ry * 1.08, 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = pColors[k % pColors.length];
          ctx.beginPath();
          ctx.ellipse(pb.x + ox, pb.y + oy, rx, ry, (k - 1) * 0.2, 0, Math.PI * 2);
          ctx.fill();
          if (k === 0) {
            ctx.fillStyle = hiCol;
            ctx.beginPath();
            ctx.ellipse(pb.x + ox - rx * 0.22, pb.y + oy - ry * 0.25, rx * 0.42, ry * 0.35, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // ---- 7) 收集内河游船并在河道裁剪内先绘羽化 V 字尾波与水影（永不溢出到草地，亦绝不被单格菱形裁切！） ----
    const activeBoats = [];
    if (!isMacroLOD && s >= 0.52) {
      const hasBridgeAt = (gx, gy) => {
        const nb = eng.tileAt(gx, gy);
        return !!(nb && (nb.building || getTrackOverlays(nb).length));
      };
      for (const rt of riverTiles) {
        if (!rt.wm.hasBoat || rt.hasBridge) continue;
        if (hasBridgeAt(rt.gx, rt.gy - 1) || hasBridgeAt(rt.gx, rt.gy + 1) || hasBridgeAt(rt.gx + 1, rt.gy)) continue;
        const [fdx, fdy] = sampleFlow(rt.gx, rt.gy);
        const driftGrid = Math.sin(t * 0.36 + rt.gy * 0.53) * 0.42;
        const centerBias = rt.wm.landMask & 8 ? 0.24 : 0;
        const bgx = rt.gx + centerBias + fdx * driftGrid;
        const bgy = rt.gy + fdy * driftGrid;
        const [lfdx, lfdy] = sampleFlow(bgx, bgy);
        const vx = (lfdx - lfdy) * tw;
        const vy = (lfdx + lfdy) * th;
        const vLen = Math.hypot(vx, vy) || 1;
        const ux = vx / vLen;
        const uy = vy / vLen;
        // 真实等距水面横向基向量（在网格平面旋转 90° 后投影至屏幕，保证 V 字尾波与船体严格贴合水面透视！）
        const rGx = -lfdy;
        const rGy = lfdx;
        const rvx = (rGx - rGy) * tw;
        const rvy = (rGx + rGy) * th;
        const px = rvx / vLen;
        const py = rvy / vLen;
        const bx = toX(bgx, bgy);
        const by = toY(bgx, bgy) + Math.sin(t * 2.1 + rt.gy) * 0.45 * s;
        activeBoats.push({ bx, by, ux, uy, px, py, phase: rt.gx * 1.3 + rt.gy * 0.7 });
      }
      for (const bt of activeBoats) {
        this._drawRiverBoat(ctx, bt.bx, bt.by, bt.ux, bt.uy, bt.px, bt.py, s, night, duskWarmth, t, bt.phase, 'wake');
      }
    }

    ctx.restore(); // 结束统一平滑河道裁剪区！

    // ---- 8) 岸畔摇曳多叶芦苇与香蒲微生态（在裁剪外绘制，令修长芦叶迎风自然探出岸缘而不被截断！） ----
    if (!isMacroLOD && reedAnchors.length > 0) {
      const reedDark = lerpColor('#2B6624', '#102A20', night * 0.72);
      const reedMid = lerpColor('#4D8E31', '#1B3D2C', night * 0.7);
      const reedLight = lerpColor('#78B342', '#28523A', night * 0.7);
      const cattailCol = lerpColor('#6D4323', '#2B1F19', night * 0.72);
      ctx.lineCap = 'round';
      for (const rd of reedAnchors) {
        const sway = Math.sin(t * 2.15 + rd.phase) * 1.35 * s;
        const blades = rd.isUpper ? 5 : 4;
        for (let b = 0; b < blades; b++) {
          const frac = blades > 1 ? b / (blades - 1) - 0.5 : 0;
          const bx0 = rd.x + frac * 4.2 * s;
          const by0 = rd.y + Math.abs(frac) * 0.8 * s;
          const h = (3.8 + ((b * 37 + Math.round(rd.seed * 100)) % 10) * 0.38) * s;
          const lean = frac * 3.4 * s + sway * (0.7 + (b % 2) * 0.35);
          ctx.strokeStyle = b === 0 || b === blades - 1 ? reedDark : b % 2 === 0 ? reedMid : reedLight;
          ctx.lineWidth = Math.max(0.65, (0.95 - Math.abs(frac) * 0.3) * s);
          ctx.beginPath();
          ctx.moveTo(bx0, by0);
          ctx.quadraticCurveTo(bx0 + lean * 0.42, by0 - h * 0.55, bx0 + lean, by0 - h);
          ctx.stroke();

          // 点缀纤巧棕褐香蒲棒
          if (rd.isUpper && b === 2 && rd.seed > 0.74 && s >= 0.75) {
            const tipX = bx0 + lean * 0.86;
            const tipY = by0 - h * 0.86;
            ctx.strokeStyle = cattailCol;
            ctx.lineWidth = Math.max(1.2, 1.65 * s);
            ctx.beginPath();
            ctx.moveTo(tipX, tipY + 1.3 * s);
            ctx.lineTo(tipX + lean * 0.1, tipY - 0.9 * s);
            ctx.stroke();
          }
        }
      }
    }

    // ---- 9) 精致立体等距内河木舟主体（船体/甲板/竹篷/船夫摇橹与暮夜暖黄船头灯笼，无单格裁剪！） ----
    for (const bt of activeBoats) {
      this._drawRiverBoat(ctx, bt.bx, bt.by, bt.ux, bt.uy, bt.px, bt.py, s, night, duskWarmth, t, bt.phase, 'hull');
    }
  }

  // 精致 2.5D 等距内河木舟（pass='wake' 在河道裁剪内绘羽化 V 字尾波与水影；pass='hull' 在裁剪外绘完整立体船身与夜景灯笼）
  _drawRiverBoat(ctx, bx, by, ux, uy, px, py, s, night, duskWarmth, t, phase, pass) {
    const pt = (fwd, side, up = 0) => [
      bx + (ux * fwd + px * side) * s,
      by + (uy * fwd + py * side) * s - up * s,
    ];

    if (pass === 'wake') {
      const foamRgb = duskWarmth > 0.3
        ? '255, 226, 198'
        : night > 0.45
          ? '165, 222, 248'
          : '240, 255, 253';
      const rippleWobble = Math.sin(t * 2.8 + phase) * 0.38;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1) 渐变消散外层羽化泡沫尾迹（贴合真实等距水面狭长夹角，尾部柔和淡出至完全透明！）
      const outerA = night > 0.45 ? 0.11 : 0.19;
      const innerA = night > 0.45 ? 0.24 : 0.44;
      for (const side of [-1, 1]) {
        const w0 = pt(-4.5, side * 1.15);
        const wMid = pt(-10.5, side * (2.35 + rippleWobble * 0.35));
        const wEnd = pt(-17.8, side * (3.75 - rippleWobble * 0.25));
        const wgOut = ctx.createLinearGradient(w0[0], w0[1], wEnd[0], wEnd[1]);
        wgOut.addColorStop(0, `rgba(${foamRgb}, ${outerA})`);
        wgOut.addColorStop(0.55, `rgba(${foamRgb}, ${(outerA * 0.48).toFixed(3)})`);
        wgOut.addColorStop(1, `rgba(${foamRgb}, 0)`);
        ctx.strokeStyle = wgOut;
        ctx.lineWidth = Math.max(1.1, 2.5 * s);
        ctx.beginPath();
        ctx.moveTo(w0[0], w0[1]);
        ctx.quadraticCurveTo(wMid[0], wMid[1], wEnd[0], wEnd[1]);
        ctx.stroke();

        // 2) 细柔内层梯度消散浪纹细丝
        const iEnd = pt(-13.8, side * (2.75 - rippleWobble * 0.2));
        const wgIn = ctx.createLinearGradient(w0[0], w0[1], iEnd[0], iEnd[1]);
        wgIn.addColorStop(0, `rgba(${foamRgb}, ${innerA})`);
        wgIn.addColorStop(0.6, `rgba(${foamRgb}, ${(innerA * 0.42).toFixed(3)})`);
        wgIn.addColorStop(1, `rgba(${foamRgb}, 0)`);
        ctx.strokeStyle = wgIn;
        ctx.lineWidth = Math.max(0.65, 0.95 * s);
        ctx.beginPath();
        ctx.moveTo(w0[0], w0[1]);
        ctx.quadraticCurveTo(pt(-8.8, side * (1.85 + rippleWobble * 0.25))[0], pt(-8.8, side * (1.85 + rippleWobble * 0.25))[1], iEnd[0], iEnd[1]);
        ctx.stroke();
      }

      // 3) 船尾轻盈涟漪横弧
      const wp = posMod(t * 0.8 + phase * 0.3, 1);
      for (let k = 0; k < 2; k++) {
        const kp = posMod(wp + k * 0.5, 1);
        const back = -6.4 - kp * 6.5;
        const spread = 1.05 + kp * 1.55;
        const a = Math.sin(kp * Math.PI) * (night > 0.45 ? 0.16 : 0.3);
        const aL = pt(back, -spread);
        const aM = pt(back - 1.0, 0);
        const aR = pt(back, spread);
        ctx.strokeStyle = `rgba(${foamRgb}, ${a.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.55, 0.78 * s);
        ctx.beginPath();
        ctx.moveTo(aL[0], aL[1]);
        ctx.quadraticCurveTo(aM[0], aM[1], aR[0], aR[1]);
        ctx.stroke();
      }

      // 4) 船首破水微浪弧
      const bL = pt(4.8, -1.5);
      const bTip = pt(8.0, 0);
      const bR = pt(4.8, 1.5);
      ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.45 ? 0.26 : 0.5})`;
      ctx.lineWidth = Math.max(0.65, 0.95 * s);
      ctx.beginPath();
      ctx.moveTo(bL[0], bL[1]);
      ctx.quadraticCurveTo(bTip[0], bTip[1], bR[0], bR[1]);
      ctx.stroke();

      // 5) 柔和船体水下投影
      const sBow = pt(7.0, 0.2, -1.55);
      const sL1 = pt(2.6, -2.5, -1.55);
      const sL2 = pt(-3.8, -2.1, -1.55);
      const sSt = pt(-6.5, 0.1, -1.55);
      const sR2 = pt(-3.8, 2.5, -1.55);
      const sR1 = pt(2.6, 2.7, -1.55);
      ctx.fillStyle = night > 0.45 ? 'rgba(2, 10, 20, 0.44)' : 'rgba(5, 32, 46, 0.32)';
      ctx.beginPath();
      ctx.moveTo(sBow[0], sBow[1]);
      ctx.quadraticCurveTo(sL1[0], sL1[1], sL2[0], sL2[1]);
      ctx.lineTo(sSt[0], sSt[1]);
      ctx.lineTo(sR2[0], sR2[1]);
      ctx.quadraticCurveTo(sR1[0], sR1[1], sBow[0], sBow[1]);
      ctx.closePath();
      ctx.fill();

      // 6) 暮光/夜景船头暖黄灯笼水面倒影涟漪
      if (night > 0.22) {
        const lanAlpha = Math.min(1, (night - 0.22) / 0.45);
        const ref = pt(6.6, 0, -0.6);
        const rg = ctx.createRadialGradient(ref[0], ref[1], 0.5 * s, ref[0], ref[1], 7.5 * s);
        rg.addColorStop(0, `rgba(253, 224, 130, ${(lanAlpha * 0.42).toFixed(3)})`);
        rg.addColorStop(0.5, `rgba(245, 158, 11, ${(lanAlpha * 0.16).toFixed(3)})`);
        rg.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.ellipse(ref[0], ref[1], 7.5 * s, 3.8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // ---- pass === 'hull'：完整立体尖首木舟、内凹甲板、织布竹篷、摇橹船夫与灯笼 ----
    ctx.save();
    const hullDark = lerpColor('#5A3116', '#21140E', night * 0.7);
    const hullSide = lerpColor('#9A5625', '#3A2316', night * 0.68);
    const gunwaleCol = lerpColor('#C98242', '#523420', night * 0.65);
    const deckCol = lerpColor('#DFB178', '#553F2B', night * 0.68);
    const ribCol = lerpColor('#8D582C', '#332217', night * 0.7);

    const traceHull = (scale, up) => {
      const bow = pt(7.1 * scale, 0, up);
      const l1 = pt(3.2 * scale, -2.35 * scale, up);
      const l2 = pt(-3.8 * scale, -2.05 * scale, up);
      const stL = pt(-6.3 * scale, -1.15 * scale, up);
      const stR = pt(-6.3 * scale, 1.15 * scale, up);
      const r2 = pt(-3.8 * scale, 2.05 * scale, up);
      const r1 = pt(3.2 * scale, 2.35 * scale, up);
      ctx.beginPath();
      ctx.moveTo(bow[0], bow[1]);
      ctx.bezierCurveTo(l1[0], l1[1], l2[0], l2[1], stL[0], stL[1]);
      ctx.lineTo(stR[0], stR[1]);
      ctx.bezierCurveTo(r2[0], r2[1], r1[0], r1[1], bow[0], bow[1]);
      ctx.closePath();
    };

    // 1) 深色水线船底外廓
    traceHull(1.02, 0.0);
    ctx.fillStyle = hullDark;
    ctx.fill();

    // 2) 中层木质舷墙
    traceHull(1.0, 0.95);
    ctx.fillStyle = hullSide;
    ctx.fill();

    // 3) 抬高舷缘与内凹原木甲板
    traceHull(0.98, 1.65);
    ctx.fillStyle = gunwaleCol;
    ctx.fill();

    traceHull(0.76, 1.55);
    ctx.fillStyle = deckCol;
    ctx.fill();

    // 4) 甲板横座木凳纹理
    ctx.strokeStyle = ribCol;
    ctx.lineWidth = Math.max(0.6, 0.85 * s);
    for (const fPos of [-4.0, 2.6, 4.3]) {
      const wHalf = fPos > 3.5 ? 0.95 : 1.4;
      const a = pt(fPos, -wHalf, 1.6);
      const b = pt(fPos, wHalf, 1.6);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }

    // 5) 摇橹船夫与划水木桨（船尾轻摇）
    const oarSwing = Math.sin(t * 2.2 + phase) * 0.95;
    const oarHand = pt(-4.3, 0.65, 2.9);
    const oarTip = pt(-6.6 + oarSwing, 4.4, -0.15);
    ctx.strokeStyle = lerpColor('#6E411F', '#291B12', night * 0.7);
    ctx.lineWidth = Math.max(0.75, 1.0 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(oarHand[0], oarHand[1]);
    ctx.lineTo(oarTip[0], oarTip[1]);
    ctx.stroke();
    // 桨叶微涟漪
    ctx.strokeStyle = night > 0.45 ? 'rgba(186,230,253,0.28)' : 'rgba(255,255,255,0.48)';
    ctx.lineWidth = Math.max(0.55, 0.75 * s);
    ctx.beginPath();
    ctx.ellipse(oarTip[0], oarTip[1] + 0.3 * s, Math.max(0.6, 1.45 * s), Math.max(0.35, 0.65 * s), 0, 0, Math.PI * 2);
    ctx.stroke();

    // 船夫剪影（深青布衫 + 暖草帽）
    const rBody = pt(-4.2, -0.1, 2.65);
    const rHead = pt(-4.1, -0.1, 3.85);
    ctx.fillStyle = lerpColor('#254A5C', '#142632', night * 0.65);
    ctx.beginPath();
    ctx.ellipse(rBody[0], rBody[1], Math.max(0.65, 1.05 * s), Math.max(0.75, 1.25 * s), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lerpColor('#E9C982', '#6A5B3E', night * 0.62);
    ctx.beginPath();
    ctx.ellipse(rHead[0], rHead[1], Math.max(0.65, 1.15 * s), Math.max(0.45, 0.72 * s), 0, 0, Math.PI * 2);
    ctx.fill();

    // 6) 中舱拱形遮阳篷（米白帆布顶 + 阴影侧檐 + 竹骨横筋 + 青色滚边）
    const cF = 2.05;
    const cB = -2.55;
    const cW = 1.85;
    const canopyLight = lerpColor('#F8F2E4', '#5A6778', night * 0.68);
    const canopyShade = lerpColor('#D9CEBC', '#3D4856', night * 0.7);
    const canopyTrim = lerpColor('#2B7A78', '#173E45', night * 0.65);
    const cabinDark = 'rgba(32, 18, 10, 0.55)';

    // 篷内暗影入口
    const iF1 = pt(cF, -cW * 0.78, 1.7);
    const iF2 = pt(cF, cW * 0.78, 1.7);
    const iFTop = pt(cF, 0, 4.15);
    ctx.fillStyle = cabinDark;
    ctx.beginPath();
    ctx.moveTo(iF1[0], iF1[1]);
    ctx.quadraticCurveTo(iFTop[0], iFTop[1], iF2[0], iF2[1]);
    ctx.closePath();
    ctx.fill();

    // 拱篷主体（先绘整体背光面，再覆前半受光弧面）
    const fl = pt(cF, -cW, 1.85);
    const fr = pt(cF, cW, 1.85);
    const bl = pt(cB, -cW, 1.85);
    const br = pt(cB, cW, 1.85);
    const fTop = pt(cF, 0, 4.55);
    const bTop = pt(cB, 0, 4.55);

    ctx.fillStyle = canopyShade;
    ctx.beginPath();
    ctx.moveTo(fl[0], fl[1]);
    ctx.quadraticCurveTo(fTop[0], fTop[1], fr[0], fr[1]);
    ctx.lineTo(br[0], br[1]);
    ctx.quadraticCurveTo(bTop[0], bTop[1], bl[0], bl[1]);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = canopyLight;
    ctx.beginPath();
    ctx.moveTo(fl[0], fl[1]);
    ctx.quadraticCurveTo(fTop[0], fTop[1], pt(cF, cW * 0.18, 3.55)[0], pt(cF, cW * 0.18, 3.55)[1]);
    ctx.lineTo(pt(cB, cW * 0.18, 3.55)[0], pt(cB, cW * 0.18, 3.55)[1]);
    ctx.quadraticCurveTo(bTop[0], bTop[1], bl[0], bl[1]);
    ctx.closePath();
    ctx.fill();

    // 竹篷横肋与青色檐缘
    ctx.strokeStyle = night > 0.45 ? 'rgba(22, 32, 46, 0.48)' : 'rgba(120, 96, 68, 0.42)';
    ctx.lineWidth = Math.max(0.55, 0.75 * s);
    for (const rPos of [-1.0, 0.5]) {
      const rl = pt(rPos, -cW * 0.96, 1.9);
      const rtP = pt(rPos, 0, 4.5);
      const rr = pt(rPos, cW * 0.96, 1.9);
      ctx.beginPath();
      ctx.moveTo(rl[0], rl[1]);
      ctx.quadraticCurveTo(rtP[0], rtP[1], rr[0], rr[1]);
      ctx.stroke();
    }
    ctx.strokeStyle = canopyTrim;
    ctx.lineWidth = Math.max(0.75, 1.05 * s);
    ctx.beginPath();
    ctx.moveTo(fl[0], fl[1]);
    ctx.quadraticCurveTo(fTop[0], fTop[1], fr[0], fr[1]);
    ctx.stroke();

    // 7) 暮光/夜景船头暖黄渔火灯笼
    if (night > 0.22) {
      const lanAlpha = Math.min(1, (night - 0.22) / 0.45);
      const postBase = pt(5.5, 0, 1.6);
      const lanPos = pt(5.8, 0, 3.1);
      ctx.strokeStyle = '#3E2B1E';
      ctx.lineWidth = Math.max(0.6, 0.75 * s);
      ctx.beginPath();
      ctx.moveTo(postBase[0], postBase[1]);
      ctx.lineTo(lanPos[0], lanPos[1]);
      ctx.stroke();

      const halo = ctx.createRadialGradient(lanPos[0], lanPos[1], 0.3 * s, lanPos[0], lanPos[1], 5.6 * s);
      halo.addColorStop(0, `rgba(254, 243, 199, ${(lanAlpha * 0.92).toFixed(3)})`);
      halo.addColorStop(0.38, `rgba(251, 191, 36, ${(lanAlpha * 0.48).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lanPos[0], lanPos[1], 5.6 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(lanPos[0], lanPos[1], Math.max(0.85, 1.15 * s), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawWaterTile(ctx, sx, sy, tw, th, tile, wMeta, night, t, bpMode, isMacroLOD = false) {
    const isBlueprint = bpMode === 'power' || bpMode === 'water' || bpMode === 'zone';
    const isUnderground = bpMode === 'underground';
    const isOverlay = bpMode !== 'normal';
    const kind = wMeta && wMeta.kind !== 'land' ? wMeta.kind : 'ocean';
    const depth = wMeta ? wMeta.depth || 0 : 0;
    const landMask = wMeta ? wMeta.landMask || 0 : 0;
    const sandMask = wMeta ? wMeta.sandMask || 0 : 0;
    const diagLandMask = wMeta ? wMeta.diagLandMask || 0 : 0;
    const estuary = wMeta ? wMeta.estuaryBlend || 0 : 0;
    const s = tw / ISO_TW;

    this._waterTilePath(ctx, sx, sy, tw, th, landMask, diagLandMask);
    if (isUnderground) {
      ctx.fillStyle = kind === 'river' ? '#193B47' : '#162D45';
      ctx.fill();
      return;
    }
    if (isBlueprint) {
      ctx.fillStyle = kind === 'river' ? '#8AC7CF' : depth === 0 ? '#9DC0E6' : '#89AFDA';
      ctx.fill();
      if (landMask && !isMacroLOD) {
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.38)';
        ctx.lineWidth = Math.max(0.8, 1.1 * s);
        ctx.stroke();
      }
      return;
    }
    if (isOverlay) {
      ctx.fillStyle = kind === 'river' ? '#0F3340' : depth === 0 ? '#11304C' : '#0B2036';
      ctx.fill();
      return;
    }

    ctx.save();
    ctx.clip();

    // 1) 写实水体光学渐层（严格沿等距菱形真实屏幕空间法线方向渐变，实现零接缝连续深浅过渡！）
    const diagH = Math.hypot(tw, th) || 1;
    const halfSpan = (tw * th) / diagH;
    const makeEdgeGrad = (nx, ny) =>
      ctx.createLinearGradient(sx - nx * halfSpan, sy - ny * halfSpan, sx + nx * halfSpan, sy + ny * halfSpan);
    // N 边内法线 (-th/H, +tw/H), S 边内法线 (+th/H, -tw/H), W 边内法线 (+th/H, +tw/H), E 边内法线 (-th/H, -tw/H)
    const nNx = -th / diagH;
    const nNy = tw / diagH;
    const wNx = th / diagH;
    const wNy = tw / diagH;

    if (kind === 'river') {
      const bankDay = lerpColor('#3CBCA9', '#40C6D4', estuary);
      const midDay = lerpColor('#1E8E9E', '#219AC3', estuary);
      const deepDay = lerpColor('#146D86', '#1A80B0', estuary);
      const bankCol = lerpColor(bankDay, '#0E3843', night * 0.82);
      const midCol = lerpColor(midDay, '#092B39', night * 0.83);
      const deepCol = lerpColor(deepDay, '#06202F', night * 0.84);

      const hasW = !!(landMask & 8);
      const hasE = !!(landMask & 2);
      const hasN = !!(landMask & 1);
      const hasS = !!(landMask & 4);
      if (!isMacroLOD && hasW !== hasE) {
        const g = hasW ? makeEdgeGrad(wNx, wNy) : makeEdgeGrad(-wNx, -wNy);
        g.addColorStop(0, bankCol);
        g.addColorStop(0.36, midCol);
        g.addColorStop(1, deepCol);
        ctx.fillStyle = g;
      } else if (!isMacroLOD && hasN !== hasS) {
        const g = hasN ? makeEdgeGrad(nNx, nNy) : makeEdgeGrad(-nNx, -nNy);
        g.addColorStop(0, bankCol);
        g.addColorStop(0.36, midCol);
        g.addColorStop(1, deepCol);
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = landMask ? midCol : deepCol;
      }
      ctx.fill();
    } else if (kind === 'lagoon') {
      const shimmer = isMacroLOD ? 0 : (Math.sin(t * 1.6 + tile.x * 0.8 + tile.y * 0.6) * 0.5 + 0.5) * 0.14;
      const rim = lerpColor(lerpColor('#4AD6CA', '#6BE4D8', shimmer), '#134456', night * 0.8);
      const core = lerpColor('#1E99A8', '#0A2F40', night * 0.82);
      const lg = ctx.createRadialGradient(sx, sy, Math.max(1, 2 * s), sx, sy, Math.max(4, tw * 0.95));
      lg.addColorStop(0, core);
      lg.addColorStop(0.7, rim);
      lg.addColorStop(1, rim);
      ctx.fillStyle = lg;
      ctx.fill();
    } else {
      // 海洋连续水深梯度：按岸边真实屏幕法线平滑从透明浅青过渡至蔚蓝中海、宝石深蓝（零格缝衔接外海！）
      const cShallow = lerpColor('#44D1DC', '#144460', night * 0.82);
      const cMid = lerpColor('#1E95C6', '#0B2D4A', night * 0.83);
      const cDeep = lerpColor('#136CA1', '#071E36', night * 0.85);

      const mouthDist = wMeta ? wMeta.riverMouthDist || 0 : 0;
      if (mouthDist === 1 && !isMacroLOD) {
        // 河口南缘首行海域：与河口线性渐变无缝接轨并向下游平滑融入 cMid，彻底消除河海色差阶梯！
        const og = makeEdgeGrad(nNx, nNy);
        og.addColorStop(0, lerpColor(cShallow, cMid, 0.34));
        og.addColorStop(1, cMid);
        ctx.fillStyle = og;
      } else if (mouthDist === 2 && !isMacroLOD) {
        const og = makeEdgeGrad(nNx, nNy);
        og.addColorStop(0, cMid);
        og.addColorStop(1, cDeep);
        ctx.fillStyle = og;
      } else if (depth === 0 && !isMacroLOD && landMask) {
        let nx = 0;
        let ny = 0;
        if (landMask & 1) {
          nx += nNx;
          ny += nNy;
        }
        if (landMask & 4) {
          nx -= nNx;
          ny -= nNy;
        }
        if (landMask & 8) {
          nx += wNx;
          ny += wNy;
        }
        if (landMask & 2) {
          nx -= wNx;
          ny -= wNy;
        }
        const nLen = Math.hypot(nx, ny);
        if (nLen > 0.01) {
          const og = makeEdgeGrad(nx / nLen, ny / nLen);
          og.addColorStop(0, cShallow);
          og.addColorStop(0.55, lerpColor(cShallow, cMid, 0.56));
          og.addColorStop(1, cMid);
          ctx.fillStyle = og;
        } else {
          ctx.fillStyle = cShallow;
        }
      } else if (depth === 1 && !isMacroLOD) {
        // 中海格沿东南外海法线平滑融入深海基色 cDeep，消除阶梯色带
        const og = makeEdgeGrad(nNx, nNy);
        og.addColorStop(0, cMid);
        og.addColorStop(1, cDeep);
        ctx.fillStyle = og;
      } else {
        ctx.fillStyle = depth === 0 ? cShallow : depth === 1 ? cMid : cDeep;
      }
      ctx.fill();
    }

    // 2) 下沉式 2.5D 立体护岸、水下浅滩鹅卵石带与柔和岸影
    const bankDrop = Math.max(2.2, (kind === 'river' ? 5.6 : 5.0) * s);
    const sandDrop = Math.max(1.4, 3.0 * s);
    const grassLip = Math.max(1.1, 1.9 * s);

    if (landMask & 1) {
      // N 岸（Top -> Right）：沿岸线向西侧延伸并由格菱形 clip 裁平，彻底消除直河岸接缝处的三角缺口！
      const isSand = !!(sandMask & 1);
      const drop = isSand ? sandDrop : bankDrop;
      const extStart = !(landMask & 8) ? 0.55 : 0;
      const extEnd = !(landMask & 2) ? 0.14 : 0;
      const nx0 = sx - tw * extStart;
      const ny0 = sy - th - th * extStart;
      const nx1 = sx + tw * (1 + extEnd);
      const ny1 = sy + th * extEnd;

      // 水下浅滩暖沙/鹅卵石柔影带
      ctx.fillStyle = isSand ? 'rgba(230, 198, 130, 0.22)' : 'rgba(10, 44, 58, 0.26)';
      ctx.beginPath();
      ctx.moveTo(nx0, ny0 + drop);
      ctx.lineTo(nx1, ny1 + drop);
      ctx.lineTo(nx1, ny1 + drop + 3.4 * s);
      ctx.lineTo(nx0, ny0 + drop + 3.4 * s);
      ctx.closePath();
      ctx.fill();

      // 岸坡主体（土石分层质感）
      ctx.fillStyle = isSand
        ? lerpColor('#D9B56F', '#323A45', night * 0.72)
        : lerpColor('#7E684C', '#242E3A', night * 0.76);
      ctx.beginPath();
      ctx.moveTo(nx0, ny0);
      ctx.lineTo(nx1, ny1);
      ctx.lineTo(nx1, ny1 + drop);
      ctx.lineTo(nx0, ny0 + drop);
      ctx.closePath();
      ctx.fill();

      // 悬垂草坡压檐 / 湿沙岸缘
      ctx.fillStyle = isSand
        ? lerpColor('#E9CE8E', '#3D4652', night * 0.7)
        : lerpColor('#528B35', '#17302A', night * 0.72);
      ctx.beginPath();
      ctx.moveTo(nx0, ny0);
      ctx.lineTo(nx1, ny1);
      ctx.lineTo(nx1, ny1 + grassLip);
      ctx.lineTo(nx0, ny0 + grassLip);
      ctx.closePath();
      ctx.fill();
    }

    if (landMask & 8) {
      // W 岸（Left -> Top，迎光侧略明以突出 2.5D 河谷立体感；沿岸线向北侧延伸由 clip 裁平，消除接缝三角缺口！）
      const isSand = !!(sandMask & 8);
      const drop = isSand ? sandDrop : bankDrop;
      const extStart = !(landMask & 4) ? 0.14 : 0;
      const extEnd = !(landMask & 1) ? 0.55 : 0;
      const wx0 = sx - tw * (1 + extStart);
      const wy0 = sy + th * extStart;
      const wx1 = sx + tw * extEnd;
      const wy1 = sy - th - th * extEnd;

      ctx.fillStyle = isSand ? 'rgba(230, 198, 130, 0.2)' : 'rgba(10, 44, 58, 0.22)';
      ctx.beginPath();
      ctx.moveTo(wx0, wy0 + drop);
      ctx.lineTo(wx1, wy1 + drop);
      ctx.lineTo(wx1, wy1 + drop + 3.2 * s);
      ctx.lineTo(wx0, wy0 + drop + 3.2 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isSand
        ? lerpColor('#E4C37E', '#39424E', night * 0.72)
        : lerpColor('#9A815F', '#2C3845', night * 0.76);
      ctx.beginPath();
      ctx.moveTo(wx0, wy0);
      ctx.lineTo(wx1, wy1);
      ctx.lineTo(wx1, wy1 + drop);
      ctx.lineTo(wx0, wy0 + drop);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isSand
        ? lerpColor('#EED79B', '#424B58', night * 0.7)
        : lerpColor('#5E9B3C', '#1B3730', night * 0.72);
      ctx.beginPath();
      ctx.moveTo(wx0, wy0);
      ctx.lineTo(wx1, wy1);
      ctx.lineTo(wx1, wy1 + grassLip);
      ctx.lineTo(wx0, wy0 + grassLip);
      ctx.closePath();
      ctx.fill();
    }

    // 2.5) 河道/海岸转角自然圆角修边（用贝塞尔曲线圆润 90° 外凸棱角，消除阶梯锯齿感！）
    if (!isMacroLOD && kind === 'river') {
      const grassCornerCol = lerpColor('#5E9B3C', '#1B3730', night * 0.72);
      const bankCornerCol = lerpColor('#8A7253', '#27323F', night * 0.76);
      const drawRoundedBankCorner = (vx, vy, p1x, p1y, p2x, p2y, isUpper) => {
        if (isUpper) {
          ctx.fillStyle = bankCornerCol;
          ctx.beginPath();
          ctx.moveTo(vx, vy + bankDrop);
          ctx.lineTo(p1x, p1y + bankDrop);
          ctx.quadraticCurveTo(vx, vy + bankDrop + 2 * s, p2x, p2y + bankDrop);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = grassCornerCol;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(p1x, p1y);
        ctx.quadraticCurveTo(vx * 0.48 + (p1x + p2x) * 0.26, vy * 0.48 + (p1y + p2y) * 0.26, p2x, p2y);
        ctx.closePath();
        ctx.fill();
      };
      // N+W 顶角 (landMask & 9 === 9)
      if ((landMask & 9) === 9 && !(sandMask & 9)) {
        drawRoundedBankCorner(sx, sy - th, sx - tw * 0.44, sy - th * 0.56, sx + tw * 0.44, sy - th * 0.56, true);
      }
      // N+E 右角 (landMask & 3 === 3)
      if ((landMask & 3) === 3 && !(sandMask & 3)) {
        drawRoundedBankCorner(sx + tw, sy, sx + tw * 0.56, sy - th * 0.44, sx + tw * 0.56, sy + th * 0.44, false);
      }
      // S+E 底角 (landMask & 6 === 6)
      if ((landMask & 6) === 6 && !(sandMask & 6)) {
        drawRoundedBankCorner(sx, sy + th, sx + tw * 0.44, sy + th * 0.56, sx - tw * 0.44, sy + th * 0.56, false);
      }
      // S+W 左角 (landMask & 12 === 12)
      if ((landMask & 12) === 12 && !(sandMask & 12)) {
        drawRoundedBankCorner(sx - tw, sy, sx - tw * 0.56, sy + th * 0.44, sx - tw * 0.56, sy - th * 0.44, false);
      }
      // 内湾对角鹅卵石浅滩柔化（河道拐弯处自然浅水沙洲）
      if (diagLandMask && !landMask) {
        const shoalCorners = [
          [1, sx + tw * 0.52, sy - th * 0.34],
          [2, sx + tw * 0.35, sy + th * 0.46],
          [4, sx - tw * 0.52, sy + th * 0.34],
          [8, sx - tw * 0.35, sy - th * 0.46],
        ];
        ctx.fillStyle = night > 0.4 ? 'rgba(45, 130, 145, 0.22)' : 'rgba(134, 218, 200, 0.3)';
        for (const [bit, cx, cy] of shoalCorners) {
          if (!(diagLandMask & bit)) continue;
          ctx.beginPath();
          ctx.ellipse(cx, cy, Math.max(0.5, 6.2 * s), Math.max(0.5, 3.2 * s), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 3) 前景岸线湿润水际线（E 下右岸 / S 下左岸）
    if (!isMacroLOD && (landMask & 6)) {
      ctx.strokeStyle = night > 0.4 ? 'rgba(8, 26, 40, 0.48)' : 'rgba(14, 72, 88, 0.36)';
      ctx.lineWidth = Math.max(1.2, 2.2 * s);
      if (landMask & 2) {
        ctx.beginPath();
        ctx.moveTo(sx + tw - 1.2 * s, sy);
        ctx.lineTo(sx, sy + th - 1.0 * s);
        ctx.stroke();
      }
      if (landMask & 4) {
        ctx.beginPath();
        ctx.moveTo(sx, sy + th - 1.0 * s);
        ctx.lineTo(sx - tw + 1.2 * s, sy);
        ctx.stroke();
      }
    }

    // 4) 实时水面动态物理细节（海洋有机泡沫/涌浪波谷高光，河流 S 曲线动态水流/石砾/芦苇/轻舟，泻湖晶莹环纹）
    if (!isMacroLOD) {
      if (kind === 'ocean') {
        if (landMask) {
          const surfEdges = [
            [1, sx, sy - th + (sandMask & 1 ? sandDrop : bankDrop), sx + tw, sy + (sandMask & 1 ? sandDrop : bankDrop), -tw * 0.38, th * 0.38],
            [2, sx + tw, sy, sx, sy + th, -tw * 0.38, -th * 0.38],
            [4, sx, sy + th, sx - tw, sy, tw * 0.38, -th * 0.38],
            [8, sx - tw, sy + (sandMask & 8 ? sandDrop : bankDrop), sx, sy - th + (sandMask & 8 ? sandDrop : bankDrop), tw * 0.38, th * 0.38],
          ];
          const surfPhase = Math.sin(t * 2.1 + tile.x * 0.65 + tile.y * 0.55);
          const surfPhase2 = Math.cos(t * 1.75 + tile.x * 0.5 - tile.y * 0.45);
          const foamRgb = night > 0.4 ? '186,230,253' : '255,255,255';
          ctx.lineCap = 'round';
          for (const [bit, x0, y0, x1, y1, nx, ny] of surfEdges) {
            if (!(landMask & bit)) continue;
            const k1 = 0.08 + 0.065 * surfPhase;
            const k2 = 0.25 + 0.055 * surfPhase2;
            const mx = (x0 + x1) * 0.5;
            const my = (y0 + y1) * 0.5;
            // 外层退潮碎浪
            ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.4 ? 0.22 : 0.36})`;
            ctx.lineWidth = Math.max(0.9, 1.3 * s);
            ctx.beginPath();
            ctx.moveTo(x0 + nx * k2, y0 + ny * k2);
            ctx.quadraticCurveTo(mx + nx * (k2 + 0.07), my + ny * (k2 + 0.07), x1 + nx * k2, y1 + ny * k2);
            ctx.stroke();

            // 拍岸泡沫柔晕 + 亮白浪尖
            ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.4 ? 0.18 : 0.3})`;
            ctx.lineWidth = Math.max(2.0, 4.2 * s);
            ctx.beginPath();
            ctx.moveTo(x0 + nx * k1, y0 + ny * k1);
            ctx.quadraticCurveTo(mx + nx * (k1 + 0.08), my + ny * (k1 + 0.08), x1 + nx * k1, y1 + ny * k1);
            ctx.stroke();

            ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.4 ? 0.48 : 0.78})`;
            ctx.lineWidth = Math.max(1.1, 1.75 * s);
            ctx.stroke();
          }
        }
        // 中深海成列涌浪（暗波谷 + 亮浪脊 + 阳光碎芒）
        if (depth >= 1) {
          const drift = Math.sin(t * 1.35 + tile.x * 0.85 + tile.y * 0.7) * 3.8 * s;
          ctx.lineCap = 'round';
          ctx.strokeStyle = night > 0.4 ? 'rgba(4, 16, 32, 0.3)' : 'rgba(8, 56, 94, 0.18)';
          ctx.lineWidth = Math.max(1.1, 1.9 * s);
          ctx.beginPath();
          ctx.moveTo(sx - 7.5 * s + drift, sy + 2.0 * s);
          ctx.quadraticCurveTo(sx + drift, sy - 0.5 * s, sx + 7.5 * s + drift, sy + 2.0 * s);
          ctx.stroke();

          ctx.strokeStyle = night > 0.4 ? 'rgba(186,230,253,0.22)' : 'rgba(240,251,255,0.38)';
          ctx.lineWidth = Math.max(0.9, 1.3 * s);
          ctx.beginPath();
          ctx.moveTo(sx - 6.8 * s + drift, sy + 0.8 * s);
          ctx.quadraticCurveTo(sx + drift, sy - 1.9 * s, sx + 6.8 * s + drift, sy + 0.8 * s);
          ctx.stroke();
        }
        const glint = Math.sin(t * 2.8 + tile.x * 2.3 + tile.y * 1.7);
        if (glint > 0.58) {
          const a = (glint - 0.58) / 0.42;
          ctx.fillStyle = night > 0.4 ? `rgba(224,242,254,${a * 0.48})` : `rgba(255,253,235,${a * 0.8})`;
          ctx.beginPath();
          ctx.ellipse(sx + (tile.x % 2 ? 4 : -4) * s, sy - 1 * s, Math.max(0.5, 2.8 * s), Math.max(0.5, 0.95 * s), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === 'river') {
        // 河流顺流 S 形丝滑水纹 + 阳光波纹焦散
        const fdx = wMeta ? wMeta.flowDx : 0;
        const fdy = wMeta ? wMeta.flowDy : 1;
        const vx = (fdx - fdy) * tw;
        const vy = (fdx + fdy) * th;
        const vLen = Math.hypot(vx, vy) || 1;
        const ux = vx / vLen;
        const uy = vy / vLen;
        const px = -uy;
        const py = ux;
        const ribCol = night > 0.4 ? '165,243,252' : '236,255,252';
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const seed = posMod(tile.x * 0.37 + tile.y * 0.61 + i * 0.34, 1);
          const p = posMod(t * 0.58 + seed, 1);
          const alpha = Math.sin(p * Math.PI) * (night > 0.4 ? 0.25 : i === 1 ? 0.52 : 0.38);
          const lat = (i - 1) * 4.4 * s + Math.sin(p * Math.PI * 2 + tile.y) * 1.1 * s;
          const along = (p - 0.5) * 16 * s;
          const halfLen = (i === 1 ? 6.2 : 4.4) * s;
          const cx = sx + ux * along + px * lat;
          const cy = sy + 1.4 * s + uy * along + py * lat;
          const bend = Math.sin(t * 2.2 + i * 1.7 + tile.y) * 1.3 * s;
          ctx.strokeStyle = `rgba(${ribCol}, ${alpha})`;
          ctx.lineWidth = Math.max(0.8, (i === 1 ? 1.45 : 1.05) * s);
          ctx.beginPath();
          ctx.moveTo(cx - ux * halfLen, cy - uy * halfLen);
          ctx.quadraticCurveTo(cx + px * bend, cy + py * bend, cx + ux * halfLen, cy + uy * halfLen);
          ctx.stroke();
        }
        // 水面阳光微澜闪烁点
        const sparkle = Math.sin(t * 3.1 + tile.x * 1.9 + tile.y * 2.4);
        if (sparkle > 0.6) {
          const sa = (sparkle - 0.6) / 0.4;
          ctx.fillStyle = night > 0.4 ? `rgba(186,230,253,${sa * 0.4})` : `rgba(255,254,235,${sa * 0.72})`;
          ctx.beginPath();
          ctx.ellipse(sx + (tile.y % 2 ? 3.5 : -3.5) * s, sy + 0.8 * s, Math.max(0.5, 2.2 * s), Math.max(0.5, 0.85 * s), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // 河畔水边圆润鹅卵石与微摇绿苇（非桥梁地块）
        const hasBridgeHere = !!(tile.building || getTrackOverlays(tile).length);
        if (!hasBridgeHere && landMask && s >= 0.6) {
          const rHash = (tile.x * 31 + tile.y * 17) & 7;
          if (landMask & 8) {
            // 西岸水边碎石与嫩绿芦苇丛
            if (rHash <= 3) {
              ctx.fillStyle = lerpColor('#94A3B8', '#334155', night * 0.65);
              ctx.beginPath();
              ctx.ellipse(sx - tw * 0.34, sy - th * 0.14 + bankDrop * 0.65, Math.max(0.5, 2.4 * s), Math.max(0.5, 1.3 * s), 0.2, 0, Math.PI * 2);
              ctx.fill();
            }
            if (rHash % 2 === 0) {
              const sway = Math.sin(t * 2.4 + tile.y * 0.9) * 1.1 * s;
              const rx = sx - tw * 0.42;
              const ry = sy - th * 0.32 + bankDrop * 0.55;
              ctx.strokeStyle = lerpColor('#4D8B31', '#1A3B2B', night * 0.65);
              ctx.lineWidth = Math.max(0.8, 1.1 * s);
              ctx.beginPath();
              ctx.moveTo(rx, ry);
              ctx.lineTo(rx - 1.5 * s + sway, ry - 4.8 * s);
              ctx.moveTo(rx + 2 * s, ry + 0.8 * s);
              ctx.lineTo(rx + 2.8 * s + sway, ry - 4.2 * s);
              ctx.stroke();
            }
          }
          if (landMask & 1 && rHash % 3 === 0) {
            const sway = Math.sin(t * 2.2 + tile.x * 0.8) * 1.0 * s;
            const rx = sx + tw * 0.36;
            const ry = sy - th * 0.36 + bankDrop * 0.55;
            ctx.strokeStyle = lerpColor('#3F7C2A', '#163325', night * 0.65);
            ctx.lineWidth = Math.max(0.8, 1.1 * s);
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx + 1.2 * s + sway, ry - 4.5 * s);
            ctx.moveTo(rx - 2 * s, ry + 0.6 * s);
            ctx.lineTo(rx - 2.4 * s + sway, ry - 3.8 * s);
            ctx.stroke();
          }
        }
        // 内河轻舟游弋（极少量点缀在开阔河段，增添河流生命力！）
        if (!hasBridgeHere && wMeta?.hasBoat && s >= 0.62) {
          const drift = Math.sin(t * 0.42 + tile.y * 0.5) * 4.5 * s;
          const bx = sx + ux * drift;
          const by = sy + 1.5 * s + uy * drift;
          ctx.strokeStyle = night > 0.4 ? 'rgba(186,230,253,0.28)' : 'rgba(255,255,255,0.52)';
          ctx.lineWidth = Math.max(0.7, 0.95 * s);
          ctx.beginPath();
          ctx.moveTo(bx - ux * 3 * s, by - uy * 3 * s);
          ctx.lineTo(bx - ux * 8.5 * s + px * 2.2 * s, by - uy * 8.5 * s + py * 2.2 * s);
          ctx.moveTo(bx - ux * 3 * s, by - uy * 3 * s);
          ctx.lineTo(bx - ux * 8.5 * s - px * 2.2 * s, by - uy * 8.5 * s - py * 2.2 * s);
          ctx.stroke();
          ctx.fillStyle = '#B45309';
          ctx.beginPath();
          ctx.ellipse(bx, by, Math.max(0.5, 4.2 * s), Math.max(0.5, 1.7 * s), Math.atan2(uy, ux), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.arc(bx + ux * 0.6 * s, by + uy * 0.6 * s - 0.8 * s, Math.max(0.5, 1.25 * s), 0, Math.PI * 2);
          ctx.fill();
        }
        // 跨河桥墩下方水流分水 V 字白沫与漩涡尾波
        if (hasBridgeHere) {
          const wp = posMod(t * 0.95 + tile.x * 0.3 + tile.y * 0.4, 1);
          ctx.strokeStyle = `rgba(255,255,255,${(1 - wp) * (night > 0.4 ? 0.3 : 0.62)})`;
          ctx.lineWidth = Math.max(0.8, 1.2 * s);
          ctx.beginPath();
          ctx.ellipse(sx + ux * 3.5 * s, sy + 2 * s + uy * 3.5 * s, Math.max(0.5, (4 + wp * 5.5) * s), Math.max(0.5, (2 + wp * 2.8) * s), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // 内湾泻湖晶莹波光与柔缓环纹
        const rp = posMod(t * 0.45 + tile.x * 0.4 + tile.y * 0.3, 1);
        ctx.strokeStyle = night > 0.4 ? `rgba(165,243,252,${Math.sin(rp * Math.PI) * 0.3})` : `rgba(255,255,255,${Math.sin(rp * Math.PI) * 0.52})`;
        ctx.lineWidth = Math.max(0.8, 1.15 * s);
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1 * s, Math.max(0.5, (3 + rp * 7) * s), Math.max(0.5, (1.5 + rp * 3.5) * s), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode, isMacroLOD = false, wMeta = null) {
    if (tile.terrain === 'water') {
      this._drawWaterTile(ctx, sx, sy, tw, th, tile, wMeta, night, t, bpMode, isMacroLOD);
      return;
    }

    isoDiamond(ctx, sx, sy, tw + 0.65, th + 0.65);
    const checker = (tile.x + tile.y) % 2 === 0;
    const isBlueprint = bpMode === 'power' || bpMode === 'water' || bpMode === 'zone';
    const isUnderground = bpMode === 'underground';
    const isOverlay = bpMode !== 'normal';

    if (isUnderground) {
      ctx.fillStyle = checker ? '#52473B' : '#4A4035';
      ctx.fill();
      if (!isMacroLOD) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
      return;
    }

    if (isBlueprint) {
      ctx.fillStyle = checker ? '#D5E5F8' : '#CEE0F5';
      ctx.fill();
      if (!isMacroLOD) {
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.2)';
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
      return;
    }

    if (isOverlay) {
      ctx.fillStyle = checker ? '#334155' : '#293548';
      ctx.fill();
      if (!isMacroLOD) {
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
      return;
    }

    const s = tw / ISO_TW;
    // 自然油画感微生态地貌底色（以平滑空间波替代塑料感硬棋盘格！）
    const bioWave = (Math.sin(tile.x * 0.31 + tile.y * 0.23) * Math.cos(tile.x * 0.17 - tile.y * 0.29) + 1) * 0.5;
    if (tile.terrain === 'sand') {
      const oMask = wMeta?.kind === 'land' ? (wMeta.oceanMask || 0) | (wMeta.lagoonMask || 0) : 0;
      const gMask = wMeta?.kind === 'land' ? wMeta.grassMask || 0 : 0;
      // 柔和连续金沙滩底色（移除生硬棋盘格跳色，按岸向法线呈现干沙 -> 暖金中沙 -> 潮湿前滩三阶自然过渡！）
      const drySand = lerpColor(lerpColor('#F5E4B6', '#ECD495', bioWave * 0.45), '#3E4652', night * 0.68);
      const midSand = lerpColor(lerpColor('#ECD291', '#E2C37B', bioWave * 0.5), '#373F4A', night * 0.68);
      const wetSand = lerpColor('#C8A25F', '#29313C', night * 0.72);

      if (!isMacroLOD && oMask) {
        const diagH = Math.hypot(tw, th) || 1;
        const halfSpan = (tw * th) / diagH;
        const nNx = -th / diagH;
        const nNy = tw / diagH;
        const wNx = th / diagH;
        const wNy = tw / diagH;
        let nx = 0;
        let ny = 0;
        // 指向水体方向的向量（N 临水=-nN, S 临水=+nN, W 临水=-wN, E 临水=+wN）
        if (oMask & 4) {
          nx += nNx;
          ny += nNy;
        }
        if (oMask & 1) {
          nx -= nNx;
          ny -= nNy;
        }
        if (oMask & 2) {
          nx += wNx;
          ny += wNy;
        }
        if (oMask & 8) {
          nx -= wNx;
          ny -= wNy;
        }
        const nLen = Math.hypot(nx, ny);
        if (nLen > 0.01) {
          const ux = nx / nLen;
          const uy = ny / nLen;
          const sg = ctx.createLinearGradient(sx - ux * halfSpan, sy - uy * halfSpan, sx + ux * halfSpan, sy + uy * halfSpan);
          sg.addColorStop(0, drySand);
          sg.addColorStop(0.56, midSand);
          sg.addColorStop(0.84, lerpColor(midSand, wetSand, 0.62));
          sg.addColorStop(1, wetSand);
          ctx.fillStyle = sg;
        } else {
          ctx.fillStyle = midSand;
        }
      } else {
        ctx.fillStyle = midSand;
      }
      ctx.fill();

      // 滨海沙滩潮汐光泽水膜、草沙沙丘自然过渡带、风蚀细沙纹与贝壳鹅卵石微生态（仅空置沙滩绘制，零视觉干扰）
      if (!isMacroLOD && !tile.building && !getTrackOverlays(tile).length) {
        const sHash = ((tile.x * 47 + tile.y * 83) ^ (tile.x * 13 + tile.y * 29)) & 31;
        ctx.save();
        ctx.clip();

        // 1) 陆侧草地-沙滩柔和过渡沙丘缘（打破草地与黄沙之间的笔直生硬折线！）
        if (gMask) {
          const bermCol = night > 0.45 ? 'rgba(32, 58, 52, 0.46)' : 'rgba(130, 174, 72, 0.34)';
          const drawBermEdge = (x0, y0, x1, y1, inX, inY) => {
            ctx.fillStyle = bermCol;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            const steps = 4;
            for (let k = steps; k >= 0; k--) {
              const u = k / steps;
              const px = x0 + (x1 - x0) * u;
              const py = y0 + (y1 - y0) * u;
              const wave = (0.11 + 0.055 * Math.sin(tile.x * 2.7 + tile.y * 1.9 + u * 4.8)) * Math.sin(u * Math.PI * 0.85 + 0.2);
              ctx.lineTo(px + inX * wave, py + inY * wave);
            }
            ctx.closePath();
            ctx.fill();
          };
          if (gMask & 1) drawBermEdge(sx, sy - th, sx + tw, sy, -tw * 0.55, th * 0.55);
          if (gMask & 8) drawBermEdge(sx - tw, sy, sx, sy - th, tw * 0.55, th * 0.55);
          if (gMask & 2) drawBermEdge(sx + tw, sy, sx, sy + th, -tw * 0.55, -th * 0.55);
          if (gMask & 4) drawBermEdge(sx, sy + th, sx - tw, sy, tw * 0.55, -th * 0.55);
        }

        // 2) 潮汐湿沙呼吸波带与退潮微光泽
        if (oMask) {
          const swash = 0.14 + 0.08 * Math.sin(t * 1.65 + tile.x * 0.45 + tile.y * 0.4);
          ctx.strokeStyle = night > 0.45 ? `rgba(22, 34, 48, ${(0.42 + swash).toFixed(3)})` : `rgba(164, 122, 58, ${(0.28 + swash).toFixed(3)})`;
          ctx.lineWidth = Math.max(2.2, 6.2 * s);
          ctx.lineCap = 'round';
          if (oMask & 4) {
            ctx.beginPath();
            ctx.moveTo(sx + 1, sy + th);
            ctx.lineTo(sx - tw - 1, sy);
            ctx.stroke();
          }
          if (oMask & 2) {
            ctx.beginPath();
            ctx.moveTo(sx + tw + 1, sy);
            ctx.lineTo(sx - 1, sy + th);
            ctx.stroke();
          }
          if (oMask & 1) {
            ctx.beginPath();
            ctx.moveTo(sx - 1, sy - th);
            ctx.lineTo(sx + tw + 1, sy);
            ctx.stroke();
          }
          if (oMask & 8) {
            ctx.beginPath();
            ctx.moveTo(sx - tw - 1, sy);
            ctx.lineTo(sx + 1, sy - th);
            ctx.stroke();
          }
        }

        // 3) 细腻风吹波纹沙线
        if (sHash % 3 === 0) {
          ctx.strokeStyle = night > 0.45 ? 'rgba(255,255,255,0.06)' : 'rgba(176, 136, 68, 0.24)';
          ctx.lineWidth = Math.max(0.65, 0.85 * s);
          ctx.lineCap = 'round';
          const rx = sx + ((sHash % 5) - 2) * 2.2 * s;
          const ry = sy + (((sHash >> 2) % 3) - 1) * 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(rx - 5.2 * s, ry - 1.2 * s);
          ctx.quadraticCurveTo(rx, ry - 2.3 * s, rx + 5.2 * s, ry + 1.1 * s);
          ctx.stroke();
        }
        ctx.restore();

        // 4) 沙丘海滨芦草簇（迎海风轻摇）、天然卵石贝壳微粒与偶见白化浮木
        if (s >= 0.56) {
          if (gMask && (sHash % 3 === 1 || sHash % 5 === 0)) {
            const sway = Math.sin(t * 2.0 + tile.x * 0.9 + tile.y * 0.7) * 1.1 * s;
            let gxOff = 0;
            let gyOff = 0;
            if (gMask & 1) {
              gxOff += tw * 0.22;
              gyOff -= th * 0.34;
            } else if (gMask & 8) {
              gxOff -= tw * 0.22;
              gyOff -= th * 0.34;
            } else if (gMask & 2) {
              gxOff += tw * 0.22;
              gyOff += th * 0.3;
            } else if (gMask & 4) {
              gxOff -= tw * 0.22;
              gyOff += th * 0.3;
            }
            const dx0 = sx + gxOff + ((sHash % 5) - 2) * 2.0 * s;
            const dy0 = sy + gyOff;
            ctx.strokeStyle = lerpColor('#6D9B3E', '#214232', night * 0.68);
            ctx.lineWidth = Math.max(0.65, 0.9 * s);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(dx0 - 1.8 * s, dy0);
            ctx.quadraticCurveTo(dx0 - 2.8 * s + sway * 0.5, dy0 - 2.5 * s, dx0 - 3.6 * s + sway, dy0 - 4.4 * s);
            ctx.moveTo(dx0, dy0 + 0.3 * s);
            ctx.quadraticCurveTo(dx0 + 0.4 * s + sway * 0.5, dy0 - 2.8 * s, dx0 + 0.8 * s + sway, dy0 - 5.0 * s);
            ctx.moveTo(dx0 + 1.8 * s, dy0 + 0.4 * s);
            ctx.quadraticCurveTo(dx0 + 2.8 * s + sway * 0.5, dy0 - 2.1 * s, dx0 + 3.5 * s + sway, dy0 - 3.9 * s);
            ctx.stroke();
          }

          if (oMask && sHash % 4 === 2) {
            // 退潮线附近圆润海卵石与精致小贝壳
            const px = sx + ((sHash % 7) - 3) * 1.9 * s;
            const py = sy + (oMask & 4 ? 2.4 : oMask & 2 ? 2.0 : -1.5) * s;
            ctx.fillStyle = lerpColor('#A89F91', '#3B4552', night * 0.7);
            ctx.beginPath();
            ctx.ellipse(px, py, Math.max(0.55, 1.45 * s), Math.max(0.38, 0.82 * s), 0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = lerpColor('#F8EDE0', '#5E6A78', night * 0.65);
            ctx.beginPath();
            ctx.ellipse(px + 2.8 * s, py + 0.9 * s, Math.max(0.45, 0.95 * s), Math.max(0.35, 0.65 * s), -0.3, 0, Math.PI * 2);
            ctx.fill();
          } else if (oMask && sHash === 11) {
            // 偶见一根日晒漂白海滩浮木
            ctx.strokeStyle = lerpColor('#BFA78A', '#434C58', night * 0.7);
            ctx.lineWidth = Math.max(0.9, 1.35 * s);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx - 3.8 * s, sy - 0.6 * s);
            ctx.lineTo(sx + 2.8 * s, sy + 1.8 * s);
            ctx.stroke();
          }
        }
      }
    } else if (tile.terrain === 'hill') {
      const hillDay = lerpColor(checker ? '#5A9639' : '#559036', '#4D8733', bioWave * 0.5);
      ctx.fillStyle = lerpColor(hillDay, '#18312D', night * 0.68);
      ctx.fill();
      if (!isMacroLOD && !tile.building && (tile.x + tile.y) % 2 === 0) {
        ctx.fillStyle = night > 0.4 ? 'rgba(255,255,255,0.03)' : 'rgba(190, 235, 130, 0.14)';
        ctx.beginPath();
        ctx.ellipse(sx - 2 * s, sy - 1.5 * s, Math.max(0.5, 9 * s), Math.max(0.5, 4.2 * s), -0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const grassBase = lerpColor(checker ? '#69A440' : '#65A03D', '#5D9839', bioWave * 0.52);
      const rMask = wMeta?.kind === 'land' ? wMeta.riverMask || 0 : 0;
      const lushGrass = rMask ? lerpColor(grassBase, '#508E36', 0.28) : grassBase;
      ctx.fillStyle = lerpColor(lushGrass, '#1B3632', night * 0.68);
      ctx.fill();

      // 空旷草坪细腻微草丛与零星野花点缀（真实地景质感，绝不喧宾夺主）
      if (!isMacroLOD && !tile.building && !getTrackOverlays(tile).length && s >= 0.62) {
        const h = ((tile.x * 53 + tile.y * 97) ^ (tile.x * tile.y)) & 15;
        if (h === 0 || h === 7) {
          const ox = ((h - 3.5) * 1.8) * s;
          const oy = (((tile.x + tile.y) % 3) - 1) * 2.2 * s;
          ctx.strokeStyle = night > 0.4 ? 'rgba(40, 95, 70, 0.45)' : 'rgba(66, 122, 38, 0.42)';
          ctx.lineWidth = Math.max(0.7, 0.9 * s);
          ctx.beginPath();
          ctx.moveTo(sx + ox, sy + oy);
          ctx.lineTo(sx + ox - 1.4 * s, sy + oy - 3.2 * s);
          ctx.moveTo(sx + ox + 1.2 * s, sy + oy + 0.4 * s);
          ctx.lineTo(sx + ox + 2.4 * s, sy + oy - 2.8 * s);
          ctx.stroke();
          if (h === 0 && night < 0.4) {
            ctx.fillStyle = (tile.x + tile.y) % 2 === 0 ? 'rgba(254, 249, 195, 0.78)' : 'rgba(255, 255, 255, 0.72)';
            ctx.beginPath();
            ctx.arc(sx + ox + 2.6 * s, sy + oy - 2.2 * s, Math.max(0.5, 1.0 * s), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  _drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, mode) {
    let col = null;
    let stroke = null;
    const b = tile.building;
    const idx = tile.idx;

    const overlays = getTrackOverlays(tile);
    if (mode === 'blueprint') {
      const zm = getBlueprintZoneMap(eng.mapId);
      const zid = zm ? zm.zoneIds[idx] : null;
      if (!zid) return;
      const isKeyRes = tile.terrain === 'hill' || tile.terrain === 'sand' || (tile.terrain === 'water' && (zid === 'ocean_bay' || zid === 'sponge_lake' || zid === 'river_forest'));
      if (!tile.unlocked && !isKeyRes) return;
      const dist = BLUEPRINT_DISTRICT_BY_ID[zid];
      if (!dist) return;
      const rgb = parseHexColor(dist.color);
      const alpha = tile.unlocked ? 0.34 : 0.24;
      col = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
      stroke = tile.unlocked ? `${dist.color}AA` : `${dist.color}77`;
    } else if (mode === 'underground') {
      if ((b && FACILITY_MAP[b.id]?.isTransitStation) || overlays.some((ov) => (ov.elevation || 0) < 0)) {
        col = 'rgba(56, 189, 248, 0.38)';
        stroke = '#38BDF8';
      }
    } else if (mode === 'transit') {
      const def = b ? FACILITY_MAP[b.id] : null;
      if (def?.isTransitStation || b?.id === 'bus_stop') {
        col = 'rgba(14, 165, 233, 0.65)';
        stroke = '#7DD3FC';
      } else if (def?.isTrack || overlays.length) {
        col = 'rgba(6, 182, 212, 0.5)';
        stroke = '#67E8F9';
      } else if (def?.isHighway) {
        col = 'rgba(249, 115, 22, 0.55)';
        stroke = '#FDBA74';
      } else if (eng.fields.transit[idx] > 0.18) {
        col = 'rgba(34, 197, 94, 0.32)';
        stroke = '#86EFAC';
      }
    } else if (mode === 'zone') {
      if (!b && eng.isAdjacentToRoad(tile.x, tile.y)) {
        isoDiamond(ctx, sx, sy, tw * 0.92, th * 0.92);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
        ctx.fill();
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#EAB308';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (mode === 'power') {
      if (b && FACILITY_MAP[b.id].powerGen) {
        col = 'rgba(250, 204, 21, 0.5)';
        stroke = '#EAB308';
      } else if (b && !b.powered) {
        col = 'rgba(239, 68, 68, 0.45)';
        stroke = '#EF4444';
      } else if (b && !FACILITY_MAP[b.id].isRoad) {
        col = 'rgba(253, 224, 71, 0.25)';
        stroke = '#FACC15';
      }
    } else if (mode === 'water') {
      if (b && FACILITY_MAP[b.id].waterGen) {
        col = 'rgba(14, 165, 233, 0.5)';
        stroke = '#0284C7';
      } else if (b && !b.watered) {
        col = 'rgba(249, 115, 22, 0.48)';
        stroke = '#EA580C';
      } else if (b && !FACILITY_MAP[b.id].isRoad) {
        col = 'rgba(56, 189, 248, 0.26)';
        stroke = '#0EA5E9';
      }
    } else if (mode === 'services') {
      const cov = eng.fields.fire[idx] + eng.fields.police[idx] + eng.fields.health[idx] + eng.fields.edu[idx] + eng.fields.park[idx];
      if (cov >= 2.2) {
        col = 'rgba(34, 197, 94, 0.68)';
        stroke = '#86EFAC';
      } else if (cov >= 0.9) {
        col = 'rgba(56, 189, 248, 0.6)';
        stroke = '#7DD3FC';
      } else if (cov > 0.15) {
        col = 'rgba(250, 204, 21, 0.55)';
        stroke = '#FDE047';
      } else {
        col = 'rgba(239, 68, 68, 0.48)';
        stroke = '#FCA5A5';
      }
    } else if (mode === 'landvalue') {
      const lv = eng.fields.landValue[idx];
      col =
        lv >= 82
          ? 'rgba(250, 204, 21, 0.74)'
          : lv >= 68
            ? 'rgba(52, 211, 153, 0.66)'
            : lv >= 54
              ? 'rgba(56, 189, 248, 0.56)'
              : 'rgba(100, 116, 139, 0.45)';
      stroke = lv >= 82 ? '#FEF08A' : '#FFFFFF44';
    } else if (mode === 'pollution') {
      const pol = eng.fields.pollution[idx];
      const sc = eng.fields.scrub[idx];
      if (pol >= 12) {
        col = 'rgba(239, 68, 68, 0.72)';
        stroke = '#FCA5A5';
      } else if (pol >= 4) {
        col = 'rgba(245, 158, 11, 0.62)';
        stroke = '#FDE68A';
      } else if (sc >= 6) {
        col = 'rgba(34, 197, 94, 0.65)';
        stroke = '#86EFAC';
      } else {
        col = 'rgba(16, 185, 129, 0.25)';
        stroke = '#6EE7B744';
      }
    } else if (mode === 'happiness') {
      const h = eng.fields.happiness[idx];
      col = h >= 80 ? 'rgba(34,197,94,0.7)' : h >= 65 ? 'rgba(132,204,22,0.6)' : h >= 50 ? 'rgba(250,204,21,0.58)' : 'rgba(239,68,68,0.68)';
      stroke = '#FFFFFF55';
    } else if (mode === 'military') {
      const def = b ? FACILITY_MAP[b.id] : null;
      if (def?.isDefenseTower) {
        col = 'rgba(220, 38, 38, 0.72)';
        stroke = '#FCA5A5';
      } else if (def?.isWall || def?.isGate) {
        col = 'rgba(217, 119, 6, 0.68)';
        stroke = '#FDE68A';
      } else if (def?.cat === 'military' || b?.id === 'city_hall') {
        col = 'rgba(244, 63, 94, 0.58)';
        stroke = '#FDA4AF';
      } else if (tile.terrain === 'hill') {
        col = 'rgba(34, 197, 94, 0.42)';
        stroke = '#86EFAC';
      } else if (tile.terrain === 'sand') {
        col = 'rgba(250, 204, 21, 0.34)';
        stroke = '#FDE047';
      }
    }
    if (!col) return;
    isoDiamond(ctx, sx, sy, tw * 0.94, th * 0.94);
    ctx.fillStyle = col;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  // 规划蓝图叠层开启时：在 2.5D / 3D 地图上标注 7 大资源功能区浮动坐标徽章（内置 2D 防重叠避让算法，点击直达指南详情！）
  _drawBlueprintZoneBadges(ctx, game, eng, cam, H, W = this.W) {
    const zm = getBlueprintZoneMap(eng.mapId);
    const leftSafe = this.isLandscape && (game.infoPanelOpen || game.overlayMode !== 'normal') ? 236 : 16;
    const rightSafe = this.isLandscape && game.minimapVisible ? W - 182 : W - 16;
    const topSafe = game.visitingShowcase ? (this.isLandscape ? 100 : 200) : this.isLandscape ? 58 : 112;
    const botSafe = H - (game.visitingShowcase ? (this.isLandscape ? 94 : 126) : 78);

    ctx.save();
    ctx.font = `800 11px ${FONT}`;
    const items = [];
    for (const dist of BLUEPRINT_DISTRICTS) {
      const anchor = (eng.blueprintAnchors && eng.blueprintAnchors[dist.id]) || zm.defaultAnchors[dist.id];
      if (!anchor) continue;
      const [sx, sy] = this.gridToScreen(anchor.x, anchor.y, cam, H, W);
      if (sx < 16 || sx > W - 16 || sy < 40 || sy > H - 40) continue;
      const label = `${dist.code} ${dist.icon} ${dist.short}`;
      const bw = Math.ceil(ctx.measureText(label).width + 18);
      const bh = 24;
      const bx = Math.max(leftSafe, Math.min(rightSafe - bw, sx - bw / 2));
      const by = Math.max(topSafe, Math.min(botSafe - bh, sy - bh - 10));
      items.push({ dist, label, sx, sy, bw, bh, bx, by });
    }

    // 按纵坐标排序并推开相互碰撞的徽章，确保任意缩放级别下零遮挡！
    items.sort((a, b) => a.by - b.by || a.bx - b.bx);
    const placed = [];
    for (const it of items) {
      for (let pass = 0; pass < 6; pass++) {
        let hit = null;
        for (const p of placed) {
          const ox = it.bx < p.bx + p.bw + 6 && it.bx + it.bw + 6 > p.bx;
          const oy = it.by < p.by + p.bh + 4 && it.by + it.bh + 4 > p.by;
          if (ox && oy) {
            hit = p;
            break;
          }
        }
        if (!hit) break;
        const downY = hit.by + hit.bh + 5;
        if (downY + it.bh <= botSafe) {
          it.by = downY;
        } else {
          const rightX = hit.bx + hit.bw + 6;
          if (rightX + it.bw <= rightSafe) {
            it.bx = rightX;
          } else {
            it.by = Math.max(topSafe, hit.by - it.bh - 5);
          }
        }
      }
      placed.push(it);
    }

    for (const it of placed) {
      const { dist, label, bw, bh, bx, by } = it;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
      roundRect(ctx, bx, by + 2, bw, bh, 12);
      ctx.fill();

      roundRect(ctx, bx, by, bw, bh, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fill();
      ctx.strokeStyle = dist.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(label, bx + bw / 2, by + bh / 2 + 0.5);
      this._addBtn(bx, by, bw, bh, `地图蓝图:${dist.short}`, () => game.openBlueprintGuide(dist.id));
    }
    ctx.restore();
  }

  // 沿道路绘制实时流动的黄色电网线 / 青色供水管（拖放预览电厂/水塔时同步亮起！对应视频 00:52 & 01:07）
  _drawUtilityRoadLines(ctx, game, eng, cam, H, bpMode, t, vis = null) {
    const activeKinds = [];
    if (bpMode === 'power') activeKinds.push({ kind: 'power', alpha: 0.95, col: '#FACC15', glow: '#FEF9C3' });
    if (bpMode === 'water') activeKinds.push({ kind: 'water', alpha: 0.95, col: '#0284C7', glow: '#BAE6FD' });
    for (const np of game.vfx.networkPulses) {
      if (activeKinds.some((k) => k.kind === np.kind)) continue;
      const a = Math.max(0, 1 - np.t / np.dur);
      activeKinds.push({
        kind: np.kind,
        alpha: a * 0.85,
        col: np.kind === 'power' ? '#FACC15' : '#0EA5E9',
        glow: np.kind === 'power' ? '#FEF08A' : '#BAE6FD',
      });
    }
    if (!activeKinds.length) return;

    const s = cam.zoom;
    const pp = game.pendingPlacement;
    const ppDef = pp ? FACILITY_MAP[pp.facilityId] : null;
    const ppValid = pp && ppDef && game.checkBlueprintPlacement(pp.x, pp.y, pp.facilityId).ok;
    const minGx = vis ? vis.minGx : 0;
    const maxGx = vis ? vis.maxGx : MAX_GRID_SIZE - 1;
    const minGy = vis ? vis.minGy : 0;
    const maxGy = vis ? vis.maxGy : MAX_GRID_SIZE - 1;

    for (const item of activeKinds) {
      const previewSupplies =
        ppValid && ((item.kind === 'power' && ppDef.powerGen > 0) || (item.kind === 'water' && ppDef.waterGen > 0));
      const hasSupply = previewSupplies || (item.kind === 'power' ? eng.stats.powerSupply > 0 : eng.stats.waterSupply > 0);
      ctx.save();
      ctx.globalAlpha = item.alpha;

      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const tile = eng.tileAt(gx, gy);
          if (!tile || !tile.building) continue;
          const def = FACILITY_MAP[tile.building.id];
          const [sx, sy] = this.gridToScreen(tile.x, tile.y, cam, H);

          if (def.isRoad) {
            const mask = tile.building.roadMask || 0;
            const dirs = [
              [1, 0, -1],
              [2, 1, 0],
              [4, 0, 1],
              [8, -1, 0],
            ];
            for (const [bit, dx, dy] of dirs) {
              if (!(mask & bit)) continue;
              const [nx, ny] = this.gridToScreen(tile.x + dx * 0.5, tile.y + dy * 0.5, cam, H);
              ctx.strokeStyle = hasSupply ? item.col : '#94A3B8';
              ctx.lineWidth = Math.max(2.5, 4.2 * s);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(nx, ny);
              ctx.stroke();

              if (hasSupply) {
                const flow = posMod(t * 2.1 + tile.x * 0.35 + tile.y * 0.25, 1);
                const fx = sx + (nx - sx) * flow;
                const fy = sy + (ny - sy) * flow;
                ctx.fillStyle = item.glow;
                ctx.beginPath();
                ctx.arc(fx, fy, Math.max(1.8, 2.5 * s), 0, Math.PI * 2);
                ctx.fill();
              }
            }
          } else if (
            hasSupply ||
            (item.kind === 'power' && (def.powerGen || tile.building.powered)) ||
            (item.kind === 'water' && (def.waterGen || tile.building.watered))
          ) {
            ctx.fillStyle = item.col;
            ctx.beginPath();
            ctx.ellipse(sx, sy + 2 * s, Math.max(0.5, 6.2 * s), Math.max(0.5, 3.2 * s), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = item.glow;
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
  }

  _drawSurveyFlag(ctx, gx, gy, cam, H, col = '#EF4444') {
    const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
    const s = cam.zoom;
    ctx.save();
    // 旗杆底座阴影
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1 * s, Math.max(0.5, 5 * s), Math.max(0.5, 2.5 * s), 0, 0, Math.PI * 2);
    ctx.fill();
    // 白色竖杆
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy - 28 * s);
    ctx.stroke();
    // 鲜明红旗飘动
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 28 * s);
    ctx.lineTo(sx + 15 * s, sy - 22 * s);
    ctx.lineTo(sx, sy - 16 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // 道路/高速/轨交拖拽预览（天际线电青 3D 蓝图走廊 + 直线/曲线 + 高架/桥墩预览 + 实时长度/倾角/标高/跨河/预算浮标 + 光泽 ✓/✕）
  _drawPendingRoad(ctx, game, cam, H, t, onlyHud = false) {
    const pr = game.pendingRoad;
    if (!pr || !pr.cells.length) return;
    const W = this.W;
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    const facId = pr.facilityId || 'road';
    const def = FACILITY_MAP[facId] || {};
    const elev = def.supportsElevation ? game.networkElevation || 0 : 0;
    const liftY = elev > 0 ? 12 * cam.zoom : 0;

    let validCount = 0;
    let totalCost = 0;
    let bridgeCount = 0;
    let crossingCount = 0;
    for (let ci = 0; ci < pr.cells.length; ci++) {
      const c = pr.cells[ci];
      const chk = game.engine.canBuild(c.x, c.y, facId, { elevation: elev });
      if (chk.ok) {
        validCount += 1;
        totalCost += chk.cost || 0;
        if (chk.isBridge) bridgeCount += 1;
        if (chk.isLevelCrossing) crossingCount += 1;
      }
      if (onlyHud) continue;
      const tileHere = game.engine.tileAt(c.x, c.y);
      const isConnectAnchor =
        !chk.ok &&
        pr.cells.length > 1 &&
        (ci === 0 || ci === pr.cells.length - 1) &&
        tileHere &&
        ((def.isRoad && tileHere.building && FACILITY_MAP[tileHere.building.id]?.isRoad) ||
          (def.isTrack &&
            ((tileHere.building &&
              (FACILITY_MAP[tileHere.building.id]?.trackType === def.trackType ||
                FACILITY_MAP[tileHere.building.id]?.isTransitStation)) ||
              getTrackOverlays(tileHere).some((ov) => FACILITY_MAP[ov.id]?.trackType === def.trackType))));
      const [sx, sy] = this.gridToScreen(c.x, c.y, cam, H);
      if (chk.ok && (liftY > 0 || chk.isBridge)) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
        ctx.lineWidth = Math.max(2, 3 * cam.zoom);
        ctx.beginPath();
        ctx.moveTo(sx, sy - liftY);
        ctx.lineTo(sx, sy + (chk.isBridge ? 6 * cam.zoom : 0));
        ctx.stroke();
      }
      isoDiamond(ctx, sx, sy - liftY, tw * 0.96, th * 0.96);
      ctx.fillStyle = chk.ok
        ? chk.isLevelCrossing
          ? 'rgba(250, 204, 21, 0.44)'
          : elev < 0
            ? 'rgba(99, 102, 241, 0.42)'
            : def.isTrack || def.isHighway
              ? 'rgba(56, 189, 248, 0.38)'
              : 'rgba(74, 222, 128, 0.34)'
        : isConnectAnchor
          ? 'rgba(56, 189, 248, 0.28)'
          : 'rgba(248, 113, 113, 0.46)';
      ctx.fill();
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = chk.ok && chk.isLevelCrossing
        ? '#FDE047'
        : chk.ok || isConnectAnchor
          ? def.isTrack
            ? '#7DD3FC'
            : '#FEF08A'
          : '#EF4444';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.restore();
    }

    // 蓝图方向中轴虚线与起止红旗（2.5D 模式绘制；3D 模式由 Three.js 实体渲染）
    if (!onlyHud) {
      if (pr.cells.length >= 2) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        pr.cells.forEach((c, idx) => {
          const [px, py] = this.gridToScreen(c.x, c.y, cam, H);
          if (idx === 0) ctx.moveTo(px, py - liftY);
          else ctx.lineTo(px, py - liftY);
        });
        ctx.stroke();
        ctx.restore();
      }
      this._drawSurveyFlag(ctx, pr.start.x, pr.start.y, cam, H, def.isTrack ? '#0EA5E9' : '#EF4444');
      if (pr.end.x !== pr.start.x || pr.end.y !== pr.start.y) {
        this._drawSurveyFlag(ctx, pr.end.x, pr.end.y, cam, H, def.isTrack ? '#38BDF8' : '#EF4444');
      }
    }

    // 实时天际线工程遥测浮标：长度(m) · 几何模式 · 角度 · 标高 · 跨河桥 · 总造价
    const [ex, ey] = this.gridToScreen(pr.end.x, pr.end.y, cam, H);
    const lenM = pr.cells.length * 16;
    const dx = pr.end.x - pr.start.x;
    const dy = pr.end.y - pr.start.y;
    const angleDeg = dx === 0 && dy === 0 ? 0 : Math.round((Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI);
    const elevLbl = elev > 0 ? `+${elev}m高架` : elev < 0 ? `${elev}m隧道` : '0m地面';
    const modeLbl = game.networkToolMode === 'curve' && dx !== 0 && dy !== 0 ? '曲线' : '直线';
    const teleText = `${def.short || '道路'} · ${lenM}m · ${modeLbl}${angleDeg > 0 ? ` ${angleDeg}°` : ''} · ${elevLbl}${crossingCount > 0 ? ` · 🚧平交×${crossingCount}` : ''}${bridgeCount > 0 ? ` · 🌉×${bridgeCount}` : ''} · $${totalCost}`;
    ctx.save();
    ctx.font = `800 11px ${FONT}`;
    const tipW = Math.min(W - 40, ctx.measureText(teleText).width + 24);
    const tipX = Math.max(16, Math.min(W - tipW - 16, ex - tipW / 2));
    const tipY = Math.max(60, Math.min(H - (this.isLandscape ? 294 : 238), ey - liftY - 68));
    roundRect(ctx, tipX, tipY, tipW, 24, 12);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.strokeStyle = validCount > 0 ? '#38BDF8' : '#EF4444';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(teleText, tipX + tipW / 2, tipY + 12.5, tipW - 14);
    ctx.restore();

    // 松手后弹出大号光泽绿 ✓ 与红 ✕ 确认按钮（与顶部遥测胶囊、终点红旗及底部建造抽屉保持清晰间距！）
    if (!pr.dragging) {
      const bx = Math.max(54, Math.min(W - 52, ex + 64));
      const maxBy = H - (this.isLandscape ? 236 : 196);
      const by = Math.min(maxBy, Math.max(tipY + 46, ey - liftY - 12));
      if (validCount > 0) {
        this._drawGlossyConfirmBtn(ctx, bx, by, '#22C55E', '✓', '确认铺路', () => game.confirmPendingRoad());
        this._confirmBtnRect = { x: bx, y: by };
      }
      this._drawGlossyConfirmBtn(ctx, bx, by + 54, '#EF4444', '✕', '取消铺路', () => game.cancelPendingRoad());
    }
  }

  _drawGlossyConfirmBtn(ctx, cx, cy, col, sym, label, onClick) {
    const r = 21;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // 顶部高光弧
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 8, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText(sym, cx, cy + 1);
    ctx.restore();
    this._addBtn(cx - r, cy - r, r * 2, r * 2, label, onClick);
  }

  _drawCoverageRing(ctx, gx, gy, radius, color, cam, H) {
    const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
    const rx = Math.max(0.5, radius * ISO_TW * cam.zoom * 1.15);
    const ry = Math.max(0.5, radius * ISO_TH * cam.zoom * 1.15);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = `${color}22`;
    ctx.fill();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // 蓝图 3D 绿/红透明放置立方体 + 黄色角标 + 浮动 ✓/✕ 确认（支持 1×1 与 2×2 湖景大建筑！）
  _drawPendingPlacement(ctx, game, cam, H, t, onlyHud = false) {
    const pp = game.pendingPlacement;
    const eng = game.engine;
    const def = FACILITY_MAP[pp.facilityId];
    if (!def) return;
    const [fw, fh] = getFacilityFootprint(def);
    const isMulti = fw > 1 || fh > 1;
    const check = game.checkBlueprintPlacement(pp.x, pp.y, def.id);
    const [cx, cy] = eng.getFootprintCenter(pp.x, pp.y, def);
    const [sx, sy] = this.gridToScreen(cx, cy, cam, H);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    const boxH = (isMulti ? 52 : 38) * cam.zoom;

    if (!onlyHud) {
      if (def.radius) {
        this._drawCoverageRing(ctx, cx, cy, def.radius, check.ok ? def.color : '#EF4444', cam, H);
      }

      // 多格大建筑（2×2）逐格高亮每块土地/湖面可建或冲突状态，直观零困惑！
      if (isMulti && Array.isArray(check.cells)) {
        for (const c of check.cells) {
          const [csx, csy] = this.gridToScreen(c.x, c.y, cam, H);
          isoDiamond(ctx, csx, csy, tw * 0.96, th * 0.96);
          ctx.fillStyle = c.ok
            ? c.isWater
              ? 'rgba(56, 189, 248, 0.36)'
              : 'rgba(74, 222, 128, 0.32)'
            : 'rgba(239, 68, 68, 0.56)';
          ctx.fill();
          ctx.strokeStyle = c.ok ? (c.isWater ? '#7DD3FC' : '#86EFAC') : '#FCA5A5';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      // 3D 半透明体积放置盒（绿=可建，红=冲突/需靠路）
      const fillTop = check.ok ? 'rgba(74, 222, 128, 0.26)' : 'rgba(248, 113, 113, 0.42)';
      const fillL = check.ok ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.36)';
      const fillR = check.ok ? 'rgba(22, 163, 74, 0.24)' : 'rgba(220, 38, 38, 0.42)';
      isoBox(ctx, sx, sy, tw * fw * 0.98, th * fh * 0.98, boxH, fillTop, fillL, fillR, check.ok ? '#86EFAC' : '#FCA5A5');

      // 预览实体 2.5D 高清建筑精灵
      ctx.save();
      ctx.globalAlpha = check.ok ? 0.96 : 0.65;
      this._drawFacility(
        ctx,
        sx,
        sy,
        tw,
        th,
        {
          id: def.id,
          level: 1,
          roadMask: 15,
          powered: true,
          watered: true,
          hasRoad: true,
          cleanTech: false,
          isOverWater: !!check.isOverWater,
          footprint: [fw, fh],
        },
        0,
        t,
        false,
        false,
        pp.x,
        pp.y
      );
      ctx.restore();

      // 底座四向黄色指示角标
      if (check.ok) {
        ctx.fillStyle = '#FACC15';
        const pts = [
          [sx, sy + th * fh + 6],
          [sx, sy - th * fh - 6],
          [sx - tw * fw - 6, sy],
          [sx + tw * fw + 6, sy],
        ];
        for (const [ax, ay] of pts) {
          ctx.beginPath();
          ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 顶部浮动价格或原因提示胶囊 + 实时空间协同连线与加分/邻避预览（像 Islanders 一样爽！）
    const synPreview = check.ok ? eng.previewPlacementSynergies(pp.x, pp.y, def.id) : { tags: [] };
    if (check.ok && synPreview.tags.length) {
      ctx.save();
      for (const tag of synPreview.tags) {
        if (Math.hypot(tag.tx - cx, tag.ty - cy) > 0.25) {
          const [nx, ny] = this.gridToScreen(tag.tx, tag.ty, cam, H);
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = tag.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 10);
          ctx.lineTo(nx, ny - 10);
          ctx.stroke();
          ctx.fillStyle = tag.color;
          ctx.beginPath();
          ctx.arc(nx, ny - 10, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    const wfSuffix = check.biomeShortTag
      ? ` ${check.biomeShortTag}`
      : check.waterfrontBonus && def.waterfrontBonusGen
        ? ` (+${def.waterfrontBonusGen}💧)`
        : check.isOverWater
          ? ' 🌊湖面'
          : '';
    const label = check.ok
      ? `${isMulti ? `${fw}×${fh} ` : ''}${def.short} -$${check.cost}${wfSuffix}`
      : check.reason;
    ctx.font = `700 11px ${FONT}`;
    const pw = Math.min(232, ctx.measureText(label).width + 20);
    const py = Math.max(72, Math.min(H - 190, sy - boxH - th * fh - 14));
    roundRect(ctx, sx - pw / 2, py - 11, pw, 22, 11);
    ctx.fillStyle = check.ok ? 'rgba(6, 78, 59, 0.92)' : 'rgba(153, 27, 27, 0.94)';
    ctx.fill();
    ctx.strokeStyle = check.ok ? '#4ADE80' : '#FCA5A5';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, sx, py);

    // 紧挨价格胶囊上方展示最多 2 条实时协同/邻避提示徽章
    if (check.ok && synPreview.tags.length) {
      synPreview.tags.slice(0, 2).forEach((tag, idx) => {
        ctx.font = `700 10.5px ${FONT}`;
        const twTag = Math.min(248, ctx.measureText(tag.text).width + 18);
        const ty = py - 26 - idx * 23;
        roundRect(ctx, sx - twTag / 2, ty - 10, twTag, 20, 10);
        ctx.fillStyle = tag.kind === 'warn' ? 'rgba(120, 53, 15, 0.94)' : 'rgba(15, 23, 42, 0.9)';
        ctx.fill();
        ctx.strokeStyle = tag.color;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(tag.text, sx, ty, twTag - 10);
      });
    }

    // 松手后右侧竖排大号光泽绿 ✓ / 红 ✕
    if (!pp.dragging) {
      const bx = Math.max(48, Math.min(this.W - 44, sx + tw * fw + 26));
      const by = Math.max(96, Math.min(H - 220, sy - 6));
      if (check.ok) {
        this._drawGlossyConfirmBtn(ctx, bx, by, '#22C55E', '✓', '确认建造', () => game.confirmPendingPlacement());
        this._confirmBtnRect = { x: bx, y: by };
      }
      this._drawGlossyConfirmBtn(ctx, bx, by + 54, '#EF4444', '✕', '取消建造', () => game.cancelPendingPlacement());
    }
  }

  // ============ 2. 2.5D 高清精灵建筑绘制 + 天际线专属轨交站点/桥梁/高架轨道绘制 ============

  _drawFacility(ctx, sx, sy, tw, th, b, night, t, isBlueprint = false, isMacroLOD = false, gx = 0, gy = 0) {
    const id = b.id;
    const s = tw / ISO_TW;
    if (id === 'road' || id === 'avenue' || id === 'highway') {
      this._drawRoad(ctx, sx, sy, tw, th, b.roadMask || 0, id, night, isBlueprint, !!b.isBridge, b.elevation || 0, isMacroLOD, gx, gy);
      return;
    }

    const [fw, fh] = getFacilityFootprint(id);
    const isMulti = fw > 1 || fh > 1;
    const spKey = resolveBuildingSpriteKey(b);
    const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;

    if (sp) {
      ctx.save();
      // 涉水建筑自动铺设沉水石砌滨水台基/栈台，杜绝悬浮感！
      if (b.isOverWater && !isBlueprint) {
        if (!isMulti) {
          isoBox(
            ctx,
            sx,
            sy + 4.5 * s,
            tw * 1.0,
            th * 1.0,
            5.2 * s,
            lerpColor('#EAE0CD', '#334155', night * 0.68),
            lerpColor('#CDBFA3', '#1E293B', night * 0.72),
            lerpColor('#B1A184', '#0F172A', night * 0.75)
          );
          if (!isMacroLOD) {
            ctx.strokeStyle = night > 0.35 ? 'rgba(125,211,252,0.28)' : 'rgba(255,255,255,0.52)';
            ctx.lineWidth = Math.max(0.8, 1.3 * s);
            isoDiamond(ctx, sx, sy + 5.2 * s, tw * 1.06, th * 1.06);
            ctx.stroke();
          }
        } else if (!isMacroLOD) {
          ctx.strokeStyle = night > 0.35 ? 'rgba(125,211,252,0.3)' : 'rgba(255,255,255,0.48)';
          ctx.lineWidth = Math.max(0.9, 1.5 * s);
          isoDiamond(ctx, sx, sy + 3.2 * s, tw * fw * 1.03, th * fh * 1.03);
          ctx.stroke();
        }
      }
      if (!isMacroLOD) {
        ctx.fillStyle = isBlueprint ? 'rgba(30, 64, 120, 0.12)' : 'rgba(12, 24, 38, 0.24)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 2 * s, Math.max(0.5, tw * fw * 0.88), Math.max(0.5, th * fh * 0.82), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawW = tw * 2.0 * (sp.tileSpan || 1.22);
      const drawH = drawW * (sp.h / sp.w);
      const dx = sx - drawW * sp.anchorX;
      const baseLift = isMulti ? th * Math.max(fw, fh) * 0.98 : th * 0.92;
      const dy = sy + baseLift - drawH * sp.anchorY;
      const flipGate =
        id === 'city_gate' &&
        ((((b.wallMask || 0) & (1 | 4)) !== 0 && ((b.wallMask || 0) & (2 | 8)) === 0) ||
          (((b.wallMask || 0) & (2 | 8)) === 0 && ((b.roadMask || 0) & (2 | 8)) !== 0 && ((b.roadMask || 0) & (1 | 4)) === 0));

      if (isBlueprint) ctx.globalAlpha = 0.82;
      if (flipGate) {
        ctx.save();
        ctx.translate(sx, 0);
        ctx.scale(-1, 1);
        ctx.translate(-sx, 0);
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, dx, dy, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, dx, dy, drawW, drawH);
      }

      if (night > 0.25 && !isBlueprint && !isMacroLOD && this.assets) {
        const tinted = this.assets.getTintedSheet(sp.sheet, '#0C1A38');
        if (tinted) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.46, night * 0.44);
          if (flipGate) {
            ctx.translate(sx, 0);
            ctx.scale(-1, 1);
            ctx.translate(-sx, 0);
          }
          ctx.drawImage(tinted, sp.x, sp.y, sp.w, sp.h, dx, dy, drawW, drawH);
          ctx.restore();
        }
      }
      if (!isBlueprint && !isMacroLOD) {
        this._drawBuildingAnimations(ctx, sx, sy, s, drawW, drawH, dy, b, night, t, gx, gy);
      }
      ctx.restore();
      return;
    }

    if (id === 'rail_hub') {
      this._drawRailHub25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint);
      return;
    }
    if (id === 'metro_station') {
      this._drawMetroStation25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint);
      return;
    }
    if (FACILITY_MAP[id]?.cat === 'military') {
      this._drawMilitaryFacility25D(ctx, sx, sy, tw, th, b, night, t, isBlueprint, isMacroLOD);
      return;
    }

    this._drawFacilityFallback(ctx, sx, sy, tw, th, b, s);
  }

  // 现代高铁综合枢纽「市中心火车站」2.5D 矢量兜底（图集尚未加载完成时启用：雕塑白浪雨棚 + 青蓝菱格采光穹顶 + 发光青色枢纽柱）
  _drawRailHub25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint) {
    ctx.save();
    if (isBlueprint) ctx.globalAlpha = 0.85;
    const isNight = night > 0.3;

    // 1) 柔和投影与浅灰花岗岩站前广场台基
    ctx.fillStyle = 'rgba(12, 24, 38, 0.24)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 4 * s, Math.max(0.5, tw * 1.02), Math.max(0.5, th * 0.98), 0, 0, Math.PI * 2);
    ctx.fill();
    isoBox(
      ctx,
      sx,
      sy + 2.5 * s,
      tw * 0.96,
      th * 0.96,
      4.2 * s,
      lerpColor('#F1F5F9', '#334155', night * 0.65),
      lerpColor('#CBD5E1', '#1E293B', night * 0.65),
      lerpColor('#94A3B8', '#0F172A', night * 0.65)
    );

    // 2) 通透天蓝玻璃幕墙中庭主体
    const hallBaseY = sy - 1.5 * s;
    const hallH = 15 * s;
    isoBox(
      ctx,
      sx,
      hallBaseY,
      tw * 0.82,
      th * 0.74,
      hallH,
      lerpColor('#E0F2FE', '#0C4A6E', night * 0.6),
      lerpColor('#7DD3FC', '#0369A1', night * 0.62),
      lerpColor('#38BDF8', '#075985', night * 0.65),
      lerpColor('#F8FAFC', '#38BDF8', night * 0.45)
    );

    // 细密白色钢构竖梃 + 右立面双拱高铁进站口
    ctx.strokeStyle = isNight ? 'rgba(186, 230, 253, 0.48)' : 'rgba(248, 250, 252, 0.72)';
    ctx.lineWidth = Math.max(0.6, 0.95 * s);
    for (let k = -2; k <= 2; k++) {
      const lx = sx - tw * 0.44 + k * tw * 0.14;
      const ly = hallBaseY - 1 * s + k * th * 0.13;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly - hallH + 2 * s);
      ctx.stroke();
    }
    for (const pOff of [0.16, 0.48]) {
      const px = sx + tw * pOff;
      const py = hallBaseY + th * (0.58 - pOff * 0.78);
      ctx.fillStyle = isNight ? '#0F172A' : '#1E293B';
      ctx.beginPath();
      ctx.arc(px, py - 3.5 * s, Math.max(1.8, 3.6 * s), Math.PI, 0);
      ctx.lineTo(px + 3.6 * s, py + 1.5 * s);
      ctx.lineTo(px - 3.6 * s, py + 1.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = lerpColor('#F8FAFC', '#94A3B8', night * 0.5);
      ctx.lineWidth = Math.max(0.8, 1.3 * s);
      ctx.stroke();
      // 高铁流线银白车头微缩提示
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(px + 1.4 * s, py - 0.8 * s, Math.max(1.2, 2.4 * s), Math.max(0.8, 1.5 * s), 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) 雕塑级纯白双翼波浪顶盖 + 弧形青蓝菱格钢构采光穹顶
    const roofY = hallBaseY - hallH;
    const canopyW = tw * 0.94;
    const canopyH = th * 0.88;
    ctx.fillStyle = lerpColor('#FFFFFF', '#CBD5E1', night * 0.55);
    ctx.strokeStyle = lerpColor('#CBD5E1', '#38BDF8', night * 0.5);
    ctx.lineWidth = Math.max(0.9, 1.3 * s);
    ctx.beginPath();
    ctx.moveTo(sx - canopyW, roofY + 1 * s);
    ctx.quadraticCurveTo(sx - canopyW * 0.45, roofY - canopyH * 0.95 - 7 * s, sx, roofY - canopyH * 0.92 - 4 * s);
    ctx.quadraticCurveTo(sx + canopyW * 0.48, roofY - canopyH * 0.95 - 7 * s, sx + canopyW, roofY + 1 * s);
    ctx.quadraticCurveTo(sx + canopyW * 0.42, roofY + canopyH * 0.55 - 2 * s, sx, roofY + canopyH * 0.88);
    ctx.quadraticCurveTo(sx - canopyW * 0.42, roofY + canopyH * 0.55 - 2 * s, sx - canopyW, roofY + 1 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 中央青蓝玻璃菱格采光穹顶
    const domeG = ctx.createLinearGradient(sx - tw * 0.55, roofY - 12 * s, sx + tw * 0.55, roofY + 6 * s);
    domeG.addColorStop(0, isNight ? '#0369A1' : '#BAE6FD');
    domeG.addColorStop(0.5, isNight ? '#0EA5E9' : '#38BDF8');
    domeG.addColorStop(1, isNight ? '#075985' : '#0284C7');
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.moveTo(sx - tw * 0.54, roofY - 1 * s);
    ctx.quadraticCurveTo(sx, roofY - th * 1.02 - 8 * s, sx + tw * 0.54, roofY - 1 * s);
    ctx.quadraticCurveTo(sx, roofY + th * 0.62, sx - tw * 0.54, roofY - 1 * s);
    ctx.closePath();
    ctx.fill();

    // 菱格钢构网格线
    ctx.strokeStyle = isNight ? 'rgba(224, 242, 254, 0.58)' : 'rgba(255, 255, 255, 0.68)';
    ctx.lineWidth = Math.max(0.6, 0.9 * s);
    for (let r = -2; r <= 2; r++) {
      const rx = sx + r * tw * 0.16;
      ctx.beginPath();
      ctx.moveTo(rx - tw * 0.14, roofY + th * 0.12);
      ctx.quadraticCurveTo(rx, roofY - 8.5 * s, rx + tw * 0.14, roofY - th * 0.12);
      ctx.stroke();
    }

    // 4) 前广场悬挑玻璃雨棚入口 + 发光青色交通枢纽指示柱
    ctx.fillStyle = isNight ? '#38BDF8' : '#E0F2FE';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(0.7, 1.1 * s);
    ctx.beginPath();
    ctx.moveTo(sx - tw * 0.56, hallBaseY + th * 0.08 - 5 * s);
    ctx.lineTo(sx - tw * 0.24, hallBaseY + th * 0.28 - 5 * s);
    ctx.lineTo(sx - tw * 0.12, hallBaseY + th * 0.2 - 5 * s);
    ctx.lineTo(sx - tw * 0.44, hallBaseY - 5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const pulse = 0.65 + 0.35 * Math.sin(t * 3.4);
    ctx.fillStyle = `rgba(34, 211, 238, ${isNight ? 0.96 : 0.72 + pulse * 0.25})`;
    ctx.fillRect(sx - tw * 0.24, hallBaseY + th * 0.32 - 8 * s, Math.max(2, 3.2 * s), Math.max(4.5, 7.5 * s));
    ctx.restore();
  }

  // 现代都市建筑风「轻轨地铁站」2.5D 矢量枢纽（进站广场 + 玻璃扶梯厅 + 抬升屏蔽门站台 + 流线钢肋玻璃雨棚 + 发光 M 标牌！）
  _drawMetroStation25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint) {
    ctx.save();
    if (isBlueprint) ctx.globalAlpha = 0.85;
    const isNight = night > 0.3;

    // 1) 投影与铺装进站广场
    ctx.fillStyle = 'rgba(12, 24, 38, 0.24)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 4 * s, Math.max(0.5, tw * 0.96), Math.max(0.5, th * 0.92), 0, 0, Math.PI * 2);
    ctx.fill();
    isoBox(
      ctx,
      sx,
      sy + 2 * s,
      tw * 0.9,
      th * 0.88,
      3.2 * s,
      lerpColor('#E2E8F0', '#334155', night * 0.65),
      lerpColor('#94A3B8', '#1E293B', night * 0.65),
      lerpColor('#64748B', '#0F172A', night * 0.65)
    );

    // 2) 地面玻璃进站大厅 + 混凝土高架 Y 型支柱
    isoBox(
      ctx,
      sx - tw * 0.16,
      sy - 1 * s,
      tw * 0.38,
      th * 0.34,
      9 * s,
      isNight ? '#38BDF8' : '#E0F2FE',
      isNight ? '#0369A1' : '#7DD3FC',
      isNight ? '#0C4A6E' : '#0284C7',
      '#1E293B'
    );
    ctx.fillStyle = lerpColor('#94A3B8', '#475569', night * 0.6);
    ctx.fillRect(sx - tw * 0.42, sy - 11 * s, 4.2 * s, 11 * s);
    ctx.fillRect(sx + tw * 0.3, sy - 11 * s, 4.2 * s, 11 * s);

    // 3) 高架双侧站台层 + 醒目黄色安全盲道边线
    const platY = sy - 10 * s;
    isoBox(
      ctx,
      sx,
      platY,
      tw * 0.84,
      th * 0.64,
      4.5 * s,
      lerpColor('#F8FAFC', '#334155', night * 0.62),
      lerpColor('#64748B', '#1E293B', night * 0.62),
      lerpColor('#475569', '#0F172A', night * 0.62),
      '#06B6D4'
    );
    // 站台屏蔽门玻璃幕墙
    isoBox(
      ctx,
      sx,
      platY - 4.5 * s,
      tw * 0.72,
      th * 0.5,
      5.5 * s,
      isNight ? '#0E7490' : '#CFFAFE',
      isNight ? '#FDE68A' : '#67E8F9',
      isNight ? '#38BDF8' : '#22D3EE',
      '#0891B2'
    );

    // 4) 流线型弧面玻璃雨棚与钛银拱肋
    const roofY = platY - 10.5 * s;
    const canopyG = ctx.createLinearGradient(sx - tw * 0.75, roofY - 8 * s, sx + tw * 0.75, roofY + 6 * s);
    canopyG.addColorStop(0, isNight ? '#164E63' : '#ECFEFF');
    canopyG.addColorStop(0.5, isNight ? '#06B6D4' : '#67E8F9');
    canopyG.addColorStop(1, isNight ? '#0E7490' : '#22D3EE');
    ctx.fillStyle = canopyG;
    ctx.beginPath();
    ctx.moveTo(sx - tw * 0.8, roofY + 1 * s);
    ctx.quadraticCurveTo(sx, roofY - th * 0.9 - 7 * s, sx + tw * 0.8, roofY + 1 * s);
    ctx.lineTo(sx, roofY + th * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isNight ? '#A5F3FC' : '#0E7490';
    ctx.lineWidth = Math.max(0.9, 1.3 * s);
    ctx.stroke();

    // 雨棚金属骨架横肋
    ctx.strokeStyle = isNight ? 'rgba(207, 250, 254, 0.55)' : 'rgba(14, 116, 144, 0.45)';
    ctx.lineWidth = Math.max(0.75, 1.0 * s);
    for (let r = -1; r <= 1; r++) {
      const rx = sx + r * tw * 0.28;
      ctx.beginPath();
      ctx.moveTo(rx - tw * 0.14, roofY + th * 0.22);
      ctx.quadraticCurveTo(rx, roofY - 6 * s, rx + tw * 0.14, roofY - th * 0.12);
      ctx.stroke();
    }

    // 5) 站前发光「M」地铁换乘立柱标识牌（高识别度都市地铁地标！）
    const px = sx + tw * 0.52;
    const py = sy - 1 * s;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(px - 1.1 * s, py - 15 * s, 2.2 * s, 15 * s);
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.8);
    ctx.fillStyle = isNight ? '#06B6D4' : '#0284C7';
    ctx.beginPath();
    ctx.arc(px, py - 16.5 * s, Math.max(2.6, 4.2 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(236, 254, 255, ${0.7 + pulse * 0.3})`;
    ctx.lineWidth = Math.max(0.8, 1.2 * s);
    ctx.stroke();
    if (s >= 0.65) {
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.max(5, Math.round(6.2 * s))}px ${FONT}`;
      ctx.fillText('M', px, py - 16.2 * s);
    }
    ctx.restore();
  }

  // 一建筑一风格：每栋建筑专属轻量微动效与暮光暖灯（零外部帧图，60fps 丝滑！）
  _drawBuildingAnimations(ctx, sx, sy, s, drawW, drawH, dy, b, night, t, gx = 0, gy = 0) {
    const id = b.id;
    const phase = posMod(gx * 0.73 + gy * 1.19 + (id ? id.length * 0.41 : 0), Math.PI * 2);
    const safeR = (r) => Math.max(0.5, r);

    if (id === 'wind_turbine') {
      // 柔和旋转气流光弧，赋予风电塔轻盈律动
      const hy = dy + drawH * 0.28;
      ctx.save();
      ctx.translate(sx, hy);
      ctx.rotate(t * 2.4 + phase);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = Math.max(0.6, 1.5 * s);
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -11 * s);
        ctx.stroke();
      }
      ctx.restore();
    } else if (id === 'solar_plant') {
      // 蓝晶光伏板周期性阳光扫光
      const shimmer = posMod(t * 0.65 + phase, 2.6);
      if (shimmer < 0.7) {
        const p = shimmer / 0.7;
        ctx.fillStyle = `rgba(254, 249, 195, ${Math.sin(p * Math.PI) * 0.45})`;
        ctx.beginPath();
        ctx.ellipse(sx + (p - 0.5) * 26 * s, sy - 6 * s, safeR(9 * s), safeR(3.2 * s), -0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'power_plant' || (id === 'industrial' && !b.cleanTech)) {
      // 工业/火电轻烟缓缓上升（装环保滤网后烟雾显著减轻，转型科创谷则零烟尘！）
      const puffCount = b.ecoFilter ? 1 : 2;
      for (let i = 0; i < puffCount; i++) {
        const p = posMod(t * 0.48 + phase + i * 0.5, 1);
        const px = sx - 4 * s + Math.sin(p * 4 + phase) * 5 * s + p * 8 * s;
        const py = dy + drawH * 0.14 - p * 20 * s;
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - p) * (b.ecoFilter ? 0.25 : 0.42)})`;
        ctx.beginPath();
        ctx.arc(px, py, safeR((3 + p * 4.5) * s), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'industrial' && b.cleanTech) {
      // 零碳科创谷青绿光子微粒
      const p = posMod(t * 0.8 + phase, 1);
      ctx.fillStyle = `rgba(52, 211, 153, ${Math.sin(p * Math.PI) * 0.85})`;
      ctx.beginPath();
      ctx.arc(sx + Math.sin(t * 2 + phase) * 10 * s, dy + drawH * 0.35 - p * 12 * s, safeR(2.2 * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'water_tower' || id === 'water_pump' || id === 'water_plant') {
      // 水务青色波光涟漪
      const p = posMod(t * 0.75 + phase, 1);
      ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - p) * 0.55})`;
      ctx.lineWidth = Math.max(0.6, 1.3 * s);
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1 * s, safeR((8 + p * 14) * s), safeR((4 + p * 7) * s), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === 'fusion_dome') {
      // 聚变能源穹顶青蓝脉冲核心光环
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.8 + phase);
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.35 + pulse * 0.55})`;
      ctx.lineWidth = Math.max(0.8, 2.0 * s);
      ctx.beginPath();
      ctx.ellipse(sx - 2 * s, dy + drawH * 0.27, safeR((7 + pulse * 4) * s), safeR((3.4 + pulse * 1.8) * s), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === 'substation') {
      // 高压变电站铁塔脉冲电光信标
      const blink = 0.4 + 0.6 * Math.sin(t * 5.2 + phase);
      ctx.fillStyle = `rgba(250, 204, 21, ${0.45 + blink * 0.5})`;
      ctx.beginPath();
      ctx.arc(sx - 10 * s, dy + drawH * 0.16, safeR(2.0 * s), 0, Math.PI * 2);
      ctx.arc(sx + 8 * s, dy + drawH * 0.12, safeR(2.0 * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'water_park') {
      // 水上乐园：瀑布水雾流光 + 泳池浪花水珠轻跃
      for (let i = 0; i < 3; i++) {
        const p = posMod(t * 1.45 + phase + i * 0.33, 1);
        ctx.fillStyle = `rgba(186, 230, 253, ${(1 - p) * 0.9})`;
        ctx.beginPath();
        ctx.arc(sx + (i - 1) * 6 * s, sy - 4 * s - Math.sin(p * Math.PI) * 9 * s, safeR(2.0 * s), 0, Math.PI * 2);
        ctx.fill();
      }
      const shimmer = 0.35 + 0.45 * Math.sin(t * 3.8 + phase);
      ctx.fillStyle = `rgba(224, 249, 255, ${shimmer})`;
      ctx.beginPath();
      ctx.ellipse(sx - 2 * s, dy + drawH * 0.66, safeR(5.5 * s), safeR(2.0 * s), 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'aquarium' || id === 'rail_hub' || id === 'metro_station') {
      // 科技海洋馆 / 市中心高铁枢纽 / 现代高架轻轨站：玻璃采光雨棚流光 + 枢纽青光指示柱微脉冲
      const shimmer = posMod(t * 0.6 + phase, 2.4);
      if (shimmer < 0.8) {
        const p = shimmer / 0.8;
        ctx.fillStyle = `rgba(186, 230, 253, ${Math.sin(p * Math.PI) * (night > 0.25 ? 0.62 : 0.46)})`;
        ctx.beginPath();
        ctx.ellipse(
          sx + (p - 0.5) * 24 * s,
          dy + drawH * (id === 'metro_station' ? 0.24 : id === 'rail_hub' ? 0.28 : 0.34),
          safeR(8 * s),
          safeR(3 * s),
          -0.35,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      if ((id === 'rail_hub' || id === 'metro_station') && night > 0.25) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 3.4 + phase);
        ctx.fillStyle = `rgba(56, 189, 248, ${night * (0.45 + pulse * 0.45)})`;
        const bx = id === 'metro_station' ? sx + drawW * 0.01 : sx - drawW * 0.145;
        const by = id === 'metro_station' ? dy + drawH * 0.79 : dy + drawH * 0.72;
        ctx.beginPath();
        ctx.arc(bx, by, safeR(2.9 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'grand_hotel') {
      // 天际大酒店鎏金楼冠星芒
      const g = 0.45 + 0.55 * Math.sin(t * 2.8 + phase);
      ctx.fillStyle = `rgba(253, 224, 71, ${g})`;
      ctx.beginPath();
      ctx.arc(sx, dy + drawH * 0.08, safeR(2.6 * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'watch_tower' || id === 'siege_bastion' || id === 'war_senate') {
      // 罗马军政堡垒与元老院：铜盆烽火微光（暮夜增强）+ 鎏金穹顶日芒
      const flicker = 0.65 + 0.35 * Math.sin(t * 6.2 + phase);
      const fireAlpha = Math.min(0.88, (0.28 + night * 0.55) * flicker);
      const braziers =
        id === 'watch_tower'
          ? [[0.0, 0.14]]
          : id === 'siege_bastion'
            ? [[-0.14, 0.34], [0.16, 0.34]]
            : [[-0.11, 0.65], [0.06, 0.72]];
      for (const [bx, by] of braziers) {
        ctx.fillStyle = `rgba(251, 146, 60, ${fireAlpha})`;
        ctx.beginPath();
        ctx.arc(sx + drawW * bx, dy + drawH * by, safeR((id === 'watch_tower' ? 3.2 : 3.8) * s), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(254, 240, 138, ${fireAlpha * 0.9})`;
        ctx.beginPath();
        ctx.arc(sx + drawW * bx, dy + drawH * by, safeR(1.6 * s), 0, Math.PI * 2);
        ctx.fill();
      }
      if (id === 'war_senate') {
        const g = 0.35 + 0.55 * Math.sin(t * 2.4 + phase);
        ctx.fillStyle = `rgba(254, 240, 138, ${g * 0.75})`;
        ctx.beginPath();
        ctx.arc(sx + drawW * 0.02, dy + drawH * 0.12, safeR(2.8 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'treasury_vault') {
      // 帝国金库鎏金穹顶阳光扫芒
      const g = 0.3 + 0.55 * Math.sin(t * 2.6 + phase);
      ctx.fillStyle = `rgba(254, 240, 138, ${g * 0.72})`;
      ctx.beginPath();
      ctx.arc(sx + drawW * 0.03, dy + drawH * 0.22, safeR(2.4 * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'siege_workshop') {
      // 攻城工坊铁匠熔炉暖火与石烟囱轻烟
      const pulse = 0.65 + 0.35 * Math.sin(t * 5.0 + phase);
      ctx.fillStyle = `rgba(251, 146, 60, ${(0.34 + night * 0.42) * pulse})`;
      ctx.beginPath();
      ctx.arc(sx - drawW * 0.08, dy + drawH * 0.46, safeR(5.5 * s), 0, Math.PI * 2);
      ctx.fill();
      const p = posMod(t * 0.46 + phase, 1);
      ctx.fillStyle = `rgba(226, 232, 240, ${(1 - p) * 0.36})`;
      ctx.beginPath();
      ctx.arc(sx - drawW * 0.17 + Math.sin(p * 4 + phase) * 4 * s, dy + drawH * 0.18 - p * 16 * s, safeR((2.4 + p * 3.8) * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'park' || id === 'central_park') {
      // 樱花花瓣 / 生态萤火缓缓飘落
      for (let i = 0; i < 3; i++) {
        const p = posMod(t * 0.42 + phase + i * 0.33, 1);
        const px = sx + Math.sin(p * 6 + i * 2) * 14 * s;
        const py = dy + drawH * 0.25 + p * 22 * s;
        ctx.fillStyle = night > 0.35 ? `rgba(167, 243, 208, ${Math.sin(p * Math.PI) * 0.9})` : `rgba(251, 207, 232, ${Math.sin(p * Math.PI) * 0.88})`;
        ctx.beginPath();
        ctx.arc(px, py, safeR(1.9 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'plaza') {
      // 魔方艺术喷泉市民广场：多股跃动喷泉水珠 + 艺术魔方微光 + 暮夜广场暖灯
      for (let i = 0; i < 3; i++) {
        const p = posMod(t * 1.45 + phase + i * 0.33, 1);
        const fx = sx + (i - 1) * 5.2 * s;
        const fy = sy - 7 * s - Math.sin(p * Math.PI) * 8.5 * s;
        ctx.fillStyle = `rgba(186, 230, 253, ${(1 - p) * 0.88})`;
        ctx.beginPath();
        ctx.arc(fx, fy, safeR(1.85 * s), 0, Math.PI * 2);
        ctx.fill();
      }
      const glint = 0.35 + 0.5 * Math.sin(t * 2.8 + phase);
      ctx.fillStyle = `rgba(255, 255, 255, ${glint * 0.65})`;
      ctx.beginPath();
      ctx.arc(sx - 2 * s, dy + drawH * 0.34, safeR(2.0 * s), 0, Math.PI * 2);
      ctx.fill();
      if (night > 0.25) {
        const lg = night * (0.58 + 0.22 * Math.sin(t * 2.2 + phase));
        // Align warm globe halos to the perimeter bronze globe lamps (avoiding front-center tree foliage)
        for (const [lx, ly] of [[-0.27, 0.54], [-0.14, 0.67], [0.14, 0.67], [0.27, 0.54]]) {
          const gxLamp = sx + drawW * lx;
          const gyLamp = dy + drawH * ly;
          ctx.fillStyle = `rgba(251, 191, 36, ${lg * 0.45})`;
          ctx.beginPath();
          ctx.arc(gxLamp, gyLamp, safeR(4.2 * s), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(254, 249, 195, ${Math.min(0.95, lg * 1.15)})`;
          ctx.beginPath();
          ctx.arc(gxLamp, gyLamp, safeR(1.8 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (id === 'fire_station' || id === 'police_station' || id === 'hospital' || id === 'tower') {
      // 应急与地标航空脉冲信标
      const blink = 0.45 + 0.55 * Math.sin(t * 4.5 + phase);
      const col = id === 'fire_station' ? '#EF4444' : id === 'police_station' ? '#38BDF8' : id === 'hospital' ? '#FB7185' : '#FDE047';
      const by = id === 'tower' ? dy + 5 * s : dy + drawH * 0.22;
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.45 + blink * 0.55;
      ctx.beginPath();
      ctx.arc(sx, by, safeR((id === 'tower' ? 3.2 : 2.3) * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if ((id === 'stadium' || id === 'sports_arena') && night > 0.25) {
      // 体育场/蓝馆竞技场暮光双侧探照光束与赛场柔光（微微外展避免中心重叠）
      const sway = Math.sin(t * 1.35 + phase) * (id === 'stadium' ? 10 : 6.2) * s;
      const beamSpan = id === 'stadium' ? 18 : 16.5;
      const outBias = id === 'stadium' ? 4 : 6.5;
      ctx.fillStyle = `rgba(254, 249, 195, ${night * (id === 'stadium' ? 0.24 : 0.28)})`;
      ctx.beginPath();
      ctx.moveTo(sx - beamSpan * s, dy + drawH * 0.36);
      ctx.lineTo(sx - (beamSpan + outBias + 7) * s + sway, dy - 17 * s);
      ctx.lineTo(sx - (beamSpan + outBias - 6) * s + sway, dy - 17 * s);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + beamSpan * s, dy + drawH * 0.36);
      ctx.lineTo(sx + (beamSpan + outBias - 6) * s - sway, dy - 17 * s);
      ctx.lineTo(sx + (beamSpan + outBias + 7) * s - sway, dy - 17 * s);
      ctx.closePath();
      ctx.fill();
      if (id === 'sports_arena') {
        ctx.fillStyle = `rgba(56, 189, 248, ${night * 0.36})`;
        ctx.beginPath();
        ctx.ellipse(sx, dy + drawH * 0.54, safeR(11 * s), safeR(5.2 * s), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'city_hall') {
      // 市政厅鎏金微芒
      const g = 0.4 + 0.4 * Math.sin(t * 2.5);
      ctx.fillStyle = `rgba(254, 240, 138, ${g})`;
      ctx.beginPath();
      ctx.arc(sx, dy + drawH * 0.12, safeR(2.4 * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'eiffel_tower') {
      // 埃菲尔铁塔：塔顶旋转金光探照灯 + 暮夜香槟星光闪烁
      const tipY = dy + drawH * 0.08;
      const sweep = Math.sin(t * 1.9 + phase) * 26 * s;
      if (night > 0.2) {
        ctx.fillStyle = `rgba(254, 240, 138, ${night * 0.3})`;
        ctx.beginPath();
        ctx.moveTo(sx, tipY);
        ctx.lineTo(sx + sweep - 10 * s, tipY - 14 * s);
        ctx.lineTo(sx + sweep + 10 * s, tipY - 6 * s);
        ctx.closePath();
        ctx.fill();
      }
      const beacon = 0.5 + 0.5 * Math.sin(t * 4.0 + phase);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.48 + beacon * 0.5})`;
      ctx.beginPath();
      ctx.arc(sx, tipY, safeR(2.6 * s), 0, Math.PI * 2);
      ctx.fill();
      if (night > 0.25) {
        for (let k = 0; k < 5; k++) {
          const spk = 0.35 + 0.65 * Math.sin(t * 6.5 + phase + k * 1.7);
          ctx.fillStyle = `rgba(254, 249, 195, ${night * spk * 0.85})`;
          const ox = ((k % 2 === 0 ? -1 : 1) * (3 + (k % 3) * 2.5)) * s;
          const oy = dy + drawH * (0.24 + k * 0.12);
          ctx.beginPath();
          ctx.arc(sx + ox, oy, safeR(1.6 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (id === 'tokyo_tower') {
      // 东京铁塔：红白航空信标脉冲 + 夜景温暖灯带光晕
      const blink = 0.45 + 0.55 * Math.sin(t * 4.6 + phase);
      ctx.fillStyle = `rgba(248, 113, 113, ${0.5 + blink * 0.5})`;
      ctx.beginPath();
      ctx.arc(sx, dy + drawH * 0.06, safeR(2.8 * s), 0, Math.PI * 2);
      ctx.fill();
      if (night > 0.25) {
        ctx.fillStyle = `rgba(251, 146, 60, ${night * 0.65})`;
        ctx.fillRect(sx - 5 * s, dy + drawH * 0.52, 10 * s, 2.6 * s);
        ctx.fillStyle = `rgba(254, 240, 138, ${night * 0.72})`;
        ctx.fillRect(sx - 3.2 * s, dy + drawH * 0.29, 6.4 * s, 2.2 * s);
      }
    } else if (id === 'big_ben') {
      // 伦敦大本钟：四面鎏金夜光钟盘与柔和报时光晕
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + phase);
      const clockY = dy + drawH * 0.34;
      ctx.fillStyle = `rgba(254, 240, 138, ${night > 0.2 ? night * 0.78 : 0.28 + pulse * 0.22})`;
      ctx.beginPath();
      ctx.arc(sx - 3.5 * s, clockY, safeR(3.1 * s), 0, Math.PI * 2);
      ctx.arc(sx + 4.2 * s, clockY + 1.2 * s, safeR(3.0 * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'opera_house') {
      // 悉尼歌剧院：白瓷贝壳日间流光 + 夜景琥珀剧场幕墙微光
      const shimmer = posMod(t * 0.55 + phase, 2.8);
      if (shimmer < 0.75) {
        const p = shimmer / 0.75;
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.sin(p * Math.PI) * 0.52})`;
        ctx.beginPath();
        ctx.ellipse(sx + (p - 0.5) * 26 * s, dy + drawH * 0.38, safeR(7 * s), safeR(2.8 * s), -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (night > 0.25) {
        ctx.fillStyle = `rgba(251, 191, 36, ${night * 0.65})`;
        ctx.fillRect(sx - 9 * s, dy + drawH * 0.56, 5 * s, 3.2 * s);
        ctx.fillRect(sx + 3 * s, dy + drawH * 0.58, 5 * s, 3.2 * s);
      }
    } else if (id === 'statue_liberty') {
      // 自由女神像：火炬金焰摇曳闪烁光晕
      const flick = 0.55 + 0.45 * Math.sin(t * 6.2 + phase);
      const fy = dy + drawH * 0.11;
      const fx = sx + 2.5 * s;
      ctx.fillStyle = `rgba(251, 191, 36, ${0.42 + flick * 0.48})`;
      ctx.beginPath();
      ctx.arc(fx, fy, safeR((night > 0.25 ? 4.4 : 2.9) * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(254, 249, 195, ${0.7 + flick * 0.3})`;
      ctx.beginPath();
      ctx.arc(fx, fy - 0.5 * s, safeR(1.6 * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'burj_khalifa') {
      // 哈利法塔：超级摩天塔顶红色信标 + 夜景垂直流光灯带与音乐喷泉水雾
      const blink = 0.45 + 0.55 * Math.sin(t * 4.2 + phase);
      ctx.fillStyle = `rgba(244, 63, 94, ${0.5 + blink * 0.5})`;
      ctx.beginPath();
      ctx.arc(sx, dy + drawH * 0.04, safeR(2.6 * s), 0, Math.PI * 2);
      ctx.fill();
      const wave = posMod(t * 0.85 + phase, 1);
      ctx.fillStyle = night > 0.25 ? `rgba(56, 189, 248, ${night * 0.88})` : `rgba(186, 230, 253, 0.55)`;
      ctx.fillRect(sx - 1.6 * s, dy + drawH * (0.14 + (1 - wave) * 0.6), 3.2 * s, 9 * s);
      const fp = posMod(t * 1.45 + phase, 1);
      ctx.fillStyle = `rgba(186, 230, 253, ${(1 - fp) * 0.8})`;
      ctx.beginPath();
      ctx.arc(sx + 8 * s, sy - 4 * s - Math.sin(fp * Math.PI) * 8 * s, safeR(1.8 * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'lake_park') {
      // 2×2 翠湖生态大公园：双侧碧波涟漪 + 飘落樱花微光 + 暮色湖心亭与园灯暖光
      const rp1 = posMod(t * 0.52 + phase, 1);
      const rp2 = posMod(t * 0.52 + phase + 0.5, 1);
      ctx.strokeStyle = night > 0.35 ? `rgba(165, 243, 252, ${Math.sin(rp1 * Math.PI) * 0.36})` : `rgba(255, 255, 255, ${Math.sin(rp1 * Math.PI) * 0.58})`;
      ctx.lineWidth = Math.max(0.8, 1.2 * s);
      ctx.beginPath();
      ctx.ellipse(sx - drawW * 0.16, dy + drawH * 0.48, safeR((4 + rp1 * 9) * s), safeR((2 + rp1 * 4.5) * s), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = night > 0.35 ? `rgba(165, 243, 252, ${Math.sin(rp2 * Math.PI) * 0.34})` : `rgba(255, 255, 255, ${Math.sin(rp2 * Math.PI) * 0.54})`;
      ctx.beginPath();
      ctx.ellipse(sx + drawW * 0.18, dy + drawH * 0.55, safeR((3.5 + rp2 * 8.5) * s), safeR((1.8 + rp2 * 4.2) * s), 0, 0, Math.PI * 2);
      ctx.stroke();
      if (night > 0.25) {
        const gA = Math.min(0.86, night * 0.9);
        ctx.fillStyle = `rgba(254, 240, 138, ${gA})`;
        // 湖心亭暖光 + 环湖路灯
        ctx.beginPath();
        ctx.arc(sx, dy + drawH * 0.47, safeR(4.6 * s), 0, Math.PI * 2);
        for (const [lx, ly] of [[-0.29, 0.36], [0.31, 0.42], [-0.1, 0.72], [0.12, 0.72]]) {
          ctx.moveTo(sx + drawW * lx + 2.2 * s, dy + drawH * ly);
          ctx.arc(sx + drawW * lx, dy + drawH * ly, safeR(2.2 * s), 0, Math.PI * 2);
        }
        ctx.fill();
      }
    } else if (id === 'lake_palace') {
      // 2×2 湖心观澜宫殿：湖心喷泉动态水花 + 玻璃穹顶日间流光 + 暮色宫殿华灯与水面倒影
      const fp = posMod(t * 1.45 + phase, 1);
      const fx = sx;
      const fy = dy + drawH * 0.66;
      ctx.fillStyle = `rgba(224, 247, 255, ${(1 - fp) * 0.85})`;
      ctx.beginPath();
      ctx.arc(fx, fy - Math.sin(fp * Math.PI) * 11 * s, safeR(2.2 * s), 0, Math.PI * 2);
      ctx.arc(fx - 5 * s * fp, fy + 1 * s - Math.sin(fp * Math.PI) * 7.5 * s, safeR(1.6 * s), 0, Math.PI * 2);
      ctx.arc(fx + 5 * s * fp, fy + 1 * s - Math.sin(fp * Math.PI) * 7.5 * s, safeR(1.6 * s), 0, Math.PI * 2);
      ctx.fill();
      const rp = posMod(t * 0.48 + phase, 1);
      ctx.strokeStyle = night > 0.35 ? `rgba(125, 211, 252, ${Math.sin(rp * Math.PI) * 0.42})` : `rgba(255, 255, 255, ${Math.sin(rp * Math.PI) * 0.56})`;
      ctx.lineWidth = Math.max(0.8, 1.3 * s);
      ctx.beginPath();
      ctx.ellipse(fx, fy + 6 * s, safeR((8 + rp * 11) * s), safeR((3.8 + rp * 5.2) * s), 0, 0, Math.PI * 2);
      ctx.stroke();
      const shimmer = posMod(t * 0.5 + phase, 3.0);
      if (shimmer < 0.8) {
        const p = shimmer / 0.8;
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.sin(p * Math.PI) * 0.55})`;
        ctx.beginPath();
        ctx.ellipse(sx + (p - 0.5) * 28 * s, dy + drawH * 0.16, safeR(8 * s), safeR(3.2 * s), -0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      if (night > 0.25) {
        const gA = Math.min(0.88, night * 0.92);
        // 天蓝穹顶通透夜光 + 宫殿柱廊与长桥暖金灯串
        ctx.fillStyle = `rgba(125, 211, 252, ${gA * 0.42})`;
        ctx.beginPath();
        ctx.ellipse(sx, dy + drawH * 0.17, safeR(19 * s), safeR(11 * s), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(254, 240, 138, ${gA})`;
        for (const [lx, ly] of [
          [-0.14, 0.37],
          [0, 0.35],
          [0.14, 0.37],
          [-0.19, 0.46],
          [0.19, 0.46],
          [-0.39, 0.6],
          [0.39, 0.6],
        ]) {
          ctx.beginPath();
          ctx.arc(sx + drawW * lx, dy + drawH * ly, safeR(2.6 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (id === 'ocean_resort') {
      // 2×2 海滨度假村：珊瑚泻湖日光波纹 + 暮色水上木屋与海景长廊暖灯
      const rp = posMod(t * 0.56 + phase, 1);
      ctx.strokeStyle = night > 0.35 ? `rgba(125, 211, 252, ${Math.sin(rp * Math.PI) * 0.38})` : `rgba(255, 255, 255, ${Math.sin(rp * Math.PI) * 0.62})`;
      ctx.lineWidth = Math.max(0.8, 1.2 * s);
      ctx.beginPath();
      ctx.ellipse(sx - drawW * 0.06, dy + drawH * 0.68, safeR((7 + rp * 11) * s), safeR((3.2 + rp * 5) * s), 0, 0, Math.PI * 2);
      ctx.stroke();
      if (night > 0.25) {
        const gA = Math.min(0.88, night * 0.92);
        ctx.fillStyle = `rgba(254, 240, 138, ${gA})`;
        for (const [lx, ly] of [[-0.22, 0.34], [0.0, 0.28], [0.22, 0.36], [0.16, 0.58], [0.28, 0.66]]) {
          ctx.beginPath();
          ctx.arc(sx + drawW * lx, dy + drawH * ly, safeR(2.8 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (id === 'river_resort') {
      // 2×2 河畔度假村：翡翠河湾波光 + 叠水瀑布微粒 + 暮色茶亭与拱桥暖灯
      const rp = posMod(t * 0.5 + phase, 1);
      ctx.strokeStyle = night > 0.35 ? `rgba(153, 246, 228, ${Math.sin(rp * Math.PI) * 0.38})` : `rgba(255, 255, 255, ${Math.sin(rp * Math.PI) * 0.58})`;
      ctx.lineWidth = Math.max(0.8, 1.2 * s);
      ctx.beginPath();
      ctx.ellipse(sx - drawW * 0.04, dy + drawH * 0.68, safeR((6 + rp * 10) * s), safeR((2.8 + rp * 4.5) * s), -0.2, 0, Math.PI * 2);
      ctx.stroke();
      const fp = posMod(t * 1.3 + phase, 1);
      ctx.fillStyle = `rgba(224, 252, 250, ${(1 - fp) * 0.8})`;
      ctx.beginPath();
      ctx.arc(sx + drawW * 0.14, dy + drawH * (0.64 + fp * 0.06), safeR(2.0 * s), 0, Math.PI * 2);
      ctx.fill();
      if (night > 0.25) {
        const gA = Math.min(0.88, night * 0.92);
        ctx.fillStyle = `rgba(254, 240, 138, ${gA})`;
        for (const [lx, ly] of [[-0.08, 0.36], [0.06, 0.34], [0.16, 0.42], [-0.14, 0.58], [0.1, 0.62]]) {
          ctx.beginPath();
          ctx.arc(sx + drawW * lx, dy + drawH * ly, safeR(2.6 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (id === 'forest_resort') {
      // 2×2 森林度假村：岩石汤泉袅袅雾气 + 篝火微光摇曳 + 暮色木屋窗灯
      const stP = posMod(t * 0.45 + phase, 1);
      ctx.fillStyle = `rgba(240, 253, 255, ${Math.sin(stP * Math.PI) * 0.48})`;
      ctx.beginPath();
      ctx.arc(sx + drawW * 0.09, dy + drawH * (0.64 - stP * 0.09), safeR((3.2 + stP * 4.2) * s), 0, Math.PI * 2);
      ctx.fill();
      const flick = 0.55 + 0.45 * Math.sin(t * 6.5 + phase);
      ctx.fillStyle = `rgba(251, 146, 60, ${0.42 + flick * 0.45})`;
      ctx.beginPath();
      ctx.arc(sx - drawW * 0.14, dy + drawH * 0.62, safeR((2.6 + flick * 1.4) * s), 0, Math.PI * 2);
      ctx.fill();
      if (night > 0.25) {
        const gA = Math.min(0.88, night * 0.92);
        ctx.fillStyle = `rgba(254, 240, 138, ${gA})`;
        for (const [lx, ly] of [[0.06, 0.38], [0.16, 0.42], [-0.18, 0.34], [0.28, 0.52]]) {
          ctx.beginPath();
          ctx.arc(sx + drawW * lx, dy + drawH * ly, safeR(2.7 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 暮光/夜景：住宅、别墅、商业与酒店亮起温暖窗灯
    if (night > 0.25 && (id === 'residential' || id === 'villa' || id === 'commercial' || id === 'grand_hotel' || id === 'city_hall')) {
      const glowA = Math.min(0.88, night * 0.9);
      ctx.fillStyle = id === 'commercial' ? `rgba(186, 230, 253, ${glowA})` : `rgba(254, 240, 138, ${glowA})`;
      const rows = id === 'grand_hotel' ? 5 : b.level >= 3 ? 4 : b.level === 2 ? 2 : 1;
      for (let r = 0; r < rows; r++) {
        const wy = sy - (10 + r * 9) * s;
        ctx.fillRect(sx - 8 * s, wy, 2.8 * s, 2.6 * s);
        ctx.fillRect(sx + 4 * s, wy + 1 * s, 2.8 * s, 2.6 * s);
      }
    }
  }

  _drawFacilityFallback(ctx, sx, sy, tw, th, b, s) {
    const def = FACILITY_MAP[b.id] || { color: '#94A3B8', accent: '#E2E8F0' };
    if (b.id === 'eiffel_tower' || b.id === 'tokyo_tower') {
      const col = b.id === 'tokyo_tower' ? '#EF4444' : '#926239';
      const trim = b.id === 'tokyo_tower' ? '#FFFFFF' : '#FDE68A';
      isoBox(ctx, sx, sy + 2 * s, tw * 0.72, th * 0.72, 4 * s, '#86EFAC', '#4ADE80', '#16A34A');
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.5, 3 * s);
      ctx.beginPath();
      ctx.moveTo(sx - 12 * s, sy - 2 * s);
      ctx.quadraticCurveTo(sx - 3 * s, sy - 26 * s, sx, sy - 64 * s);
      ctx.moveTo(sx + 12 * s, sy - 2 * s);
      ctx.quadraticCurveTo(sx + 3 * s, sy - 26 * s, sx, sy - 64 * s);
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.fillRect(sx - 9 * s, sy - 24 * s, 18 * s, 3 * s);
      ctx.fillRect(sx - 6 * s, sy - 40 * s, 12 * s, 2.5 * s);
      ctx.restore();
      return;
    }
    if (b.id === 'big_ben') {
      isoBox(ctx, sx, sy + 2 * s, tw * 0.56, th * 0.56, 42 * s, '#FDE68A', '#D97706', '#92400E');
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(sx - 4 * s, sy - 30 * s, Math.max(1.5, 3.2 * s), 0, Math.PI * 2);
      ctx.arc(sx + 4 * s, sy - 29 * s, Math.max(1.5, 3.2 * s), 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (b.id === 'opera_house') {
      isoBox(ctx, sx, sy + 2 * s, tw * 0.86, th * 0.82, 6 * s, '#F5E6CC', '#DEC49A', '#B89B6A');
      ctx.fillStyle = '#F8FAFC';
      for (const [ox, h] of [[-8, 22], [-1, 28], [7, 20]]) {
        ctx.beginPath();
        ctx.moveTo(sx + (ox - 6) * s, sy - 4 * s);
        ctx.quadraticCurveTo(sx + (ox - 2) * s, sy - (4 + h) * s, sx + (ox + 7) * s, sy - 4 * s);
        ctx.closePath();
        ctx.fill();
      }
      return;
    }
    if (b.id === 'statue_liberty') {
      isoBox(ctx, sx, sy + 2 * s, tw * 0.64, th * 0.64, 14 * s, '#E7E5E4', '#D6D3D1', '#A8A29E');
      isoBox(ctx, sx, sy - 12 * s, tw * 0.24, th * 0.24, 26 * s, '#6EE7B7', '#34D399', '#059669');
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(sx + 3 * s, sy - 42 * s, Math.max(1.5, 3 * s), 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (b.id === 'burj_khalifa') {
      isoBox(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.66, 20 * s, '#E0F2FE', '#38BDF8', '#0284C7');
      isoBox(ctx, sx, sy - 18 * s, tw * 0.44, th * 0.44, 28 * s, '#F0F9FF', '#7DD3FC', '#0369A1');
      isoBox(ctx, sx, sy - 46 * s, tw * 0.22, th * 0.22, 30 * s, '#FFFFFF', '#BAE6FD', '#0284C7');
      return;
    }
    if (b.id === 'lake_park' || b.id === 'lake_palace' || b.id === 'ocean_resort' || b.id === 'river_resort' || b.id === 'forest_resort') {
      isoBox(ctx, sx, sy + 4 * s, tw * 1.92, th * 1.92, 6 * s, '#EFE6D5', '#D6C8AE', '#B6A68C');
      if (b.id === 'forest_resort') {
        isoDiamond(ctx, sx, sy + 1 * s, tw * 1.66, th * 1.66);
        ctx.fillStyle = '#22C55E';
        ctx.fill();
        isoBox(ctx, sx + 4 * s, sy - 6 * s, tw * 0.84, th * 0.72, 16 * s, '#2F6142', '#9B5C30', '#683B1D');
      } else {
        isoDiamond(ctx, sx, sy + 1 * s, tw * 1.56, th * 1.56);
        ctx.fillStyle = b.id === 'ocean_resort' ? '#38BDF8' : b.id === 'river_resort' ? '#14B8A6' : '#22D3EE';
        ctx.fill();
        if (b.id === 'lake_palace') {
          isoBox(ctx, sx, sy - 10 * s, tw * 1.0, th * 0.86, 24 * s, '#F8FAFC', '#E2E8F0', '#CBD5E1');
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.arc(sx, sy - 34 * s, Math.max(4, 14 * s), Math.PI, 0);
          ctx.fill();
        } else if (b.id === 'ocean_resort') {
          isoBox(ctx, sx, sy - 10 * s, tw * 0.96, th * 0.72, 16 * s, '#DF7346', '#FAF6EE', '#E2D8C4');
        } else if (b.id === 'river_resort') {
          isoBox(ctx, sx, sy - 10 * s, tw * 0.86, th * 0.68, 18 * s, '#497399', '#A86333', '#78421F');
        } else {
          isoBox(ctx, sx, sy - 2 * s, tw * 0.48, th * 0.48, 12 * s, '#0D9488', '#9A6B42', '#78350F');
        }
      }
      return;
    }
    const lv = b.level || 1;
    const h = (14 + lv * 10) * s;
    isoBox(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.64, h, def.accent || '#F8FAFC', def.color || '#64748B', '#334155');
  }

  _getAdjacentRoadBridgeMask(eng, gx, gy, tile) {
    if (!eng || !tile || !tile.building) return 0;
    const def = FACILITY_MAP[tile.building.id];
    if (!def || !def.isRoad) return 0;
    if ((tile.building.elevation || 0) !== 0) return 0;
    if (tile.terrain === 'water' || tile.building.isBridge) return 0;
    let adjMask = 0;
    const dirs = [
      [1, 0, -1],
      [2, 1, 0],
      [4, 0, 1],
      [8, -1, 0],
    ];
    for (const [bit, dx, dy] of dirs) {
      const nb = eng.tileAt(gx + dx, gy + dy);
      if (!nb || !nb.building) continue;
      const nDef = FACILITY_MAP[nb.building.id];
      if (nDef && nDef.isRoad && (nb.building.elevation || 0) === 0 && (nb.terrain === 'water' || nb.building.isBridge)) {
        adjMask |= bit;
      }
    }
    return adjMask;
  }

  // 2.5D 两岸桥头缓坡引桥（z = 0 -> BRIDGE_LIFT*s 与跨河大桥桥面严丝合缝衔接，带渐变混凝土挡土墙、花岗岩桥头墩柱与斜坡翼墙护栏！）
  _drawRoadBridgeRamp(ctx, sx, sy, tw, th, mask, adjBridgeMask, roadKind, night, isBlueprint = false, isMacroLOD = false) {
    if (!adjBridgeMask) return;
    const s = tw / ISO_TW;
    const isAvenue = roadKind === 'avenue' || roadKind === true;
    const isHighway = roadKind === 'highway';
    const lift = BRIDGE_LIFT * s;

    const sideCol = isBlueprint
      ? '#EFF6FF'
      : lerpColor(isHighway ? '#BFC9D6' : '#D5DCE4', '#3B4859', night * 0.66);
    const curbCol = isBlueprint ? '#93C5FD' : lerpColor('#94A3B8', '#1E293B', night * 0.62);
    const roadCol = isBlueprint
      ? '#FFFFFF'
      : lerpColor(isHighway ? '#1F2937' : isAvenue ? '#374151' : '#3F4A59', '#141B26', night * 0.65);
    const embankLit = isBlueprint ? '#93C5FD' : lerpColor('#B7C3D2', '#334155', night * 0.68);
    const embankDark = isBlueprint ? '#60A5FA' : lerpColor('#8091A6', '#1E293B', night * 0.68);
    const wallStroke = isBlueprint ? '#3B82F6' : lerpColor('#526277', '#0F172A', night * 0.65);
    const halfRoadV = isHighway ? 0.325 : isAvenue ? 0.274 : 0.231;
    const halfCurbV = halfRoadV + 0.036;

    const dirs = [
      [1, 0, -1],
      [2, 1, 0],
      [4, 0, 1],
      [8, -1, 0],
    ];

    const fillPoly = (pts, fill, stroke = null, lw = 0.7) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const [bit, dx, dy] of dirs) {
      if (!(adjBridgeMask & bit)) continue;
      const px = -dy;
      const py = dx;
      const proj = (u, v, z = 0) => {
        const lgx = u * dx + v * px;
        const lgy = u * dy + v * py;
        return [sx + (lgx - lgy) * tw, sy + (lgx + lgy) * th - z];
      };
      // 3/4-way waterfront intersection leaves a crisp flat center pad while straight approaches ramp smoothly from u = 0
      const perpBits = dx !== 0 ? 1 | 4 : 2 | 8;
      const u0 = mask & perpBits ? 0.04 : 0.0;
      const frontV = px + py > 0 ? 0.495 : -0.495;
      const backV = -frontV;
      const isLeftFacing = (frontV * (px - py)) < 0;

      // 1) 远侧斜坡挡土翼墙与桥头花岗岩墩柱（在坡面之后）
      if (!isMacroLOD) {
        this._drawRampWingWall(ctx, proj, u0, backV, lift, s, roadKind, night, isBlueprint);
      }

      // 2) 面向镜头的渐变混凝土路堤侧壁（从 z=0 渐变升至 z=lift，无缝衔接大桥桥台！）
      const embPts = [proj(u0, frontV, 0), proj(0.505, frontV, lift), proj(0.505, frontV, 0)];
      fillPoly(embPts, isLeftFacing ? embankLit : embankDark, isMacroLOD ? null : wallStroke, Math.max(0.6, 0.8 * s));

      // 3) 坡道人行道/桥肩基底 + 路缘石 + 沥青行车道
      fillPoly(
        [proj(u0, -0.495, 0), proj(0.505, -0.495, lift), proj(0.505, 0.495, lift), proj(u0, 0.495, 0)],
        sideCol
      );
      if (!isBlueprint && !isMacroLOD) {
        fillPoly(
          [proj(u0, -halfCurbV, 0), proj(0.505, -halfCurbV, lift), proj(0.505, halfCurbV, lift), proj(u0, halfCurbV, 0)],
          curbCol
        );
      }
      fillPoly(
        [proj(u0, -halfRoadV, 0), proj(0.505, -halfRoadV, lift), proj(0.505, halfRoadV, lift), proj(u0, halfRoadV, 0)],
        roadCol
      );

      // 4) 匹配等级的斜坡道路标线（高速金黄双实线 / 林荫大道翠绿中分带 / 普通道路白色虚线）
      if (!isMacroLOD) {
        const pStart = proj(u0, 0, 0);
        const pEnd = proj(0.505, 0, lift);
        ctx.save();
        ctx.strokeStyle = isBlueprint
          ? '#93C5FD'
          : isHighway
            ? '#F59E0B'
            : isAvenue
              ? '#34D399'
              : 'rgba(255,255,255,0.82)';
        ctx.lineWidth = (isHighway ? 2.4 : isAvenue ? 2.2 : 1.25) * s;
        if (!isAvenue && !isHighway) ctx.setLineDash([3.5 * s, 3.5 * s]);
        ctx.beginPath();
        ctx.moveTo(pStart[0], pStart[1]);
        ctx.lineTo(pEnd[0], pEnd[1]);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  _drawRoadBridgeRampForeground(ctx, sx, sy, tw, th, mask, adjBridgeMask, roadKind, night, isBlueprint = false) {
    if (!adjBridgeMask) return;
    const s = tw / ISO_TW;
    const lift = BRIDGE_LIFT * s;
    const dirs = [
      [1, 0, -1],
      [2, 1, 0],
      [4, 0, 1],
      [8, -1, 0],
    ];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [bit, dx, dy] of dirs) {
      if (!(adjBridgeMask & bit)) continue;
      const px = -dy;
      const py = dx;
      const proj = (u, v, z = 0) => {
        const lgx = u * dx + v * px;
        const lgy = u * dy + v * py;
        return [sx + (lgx - lgy) * tw, sy + (lgx + lgy) * th - z];
      };
      const perpBits = dx !== 0 ? 1 | 4 : 2 | 8;
      const u0 = mask & perpBits ? 0.04 : 0.0;
      const frontV = px + py > 0 ? 0.495 : -0.495;
      this._drawRampWingWall(ctx, proj, u0, frontV, lift, s, roadKind, night, isBlueprint);
    }
    ctx.restore();
  }

  _drawRampWingWall(ctx, proj, u0, vEdge, lift, s, roadKind, night, isBlueprint) {
    const isHighway = roadKind === 'highway';
    const isAvenue = roadKind === 'avenue' || roadKind === true;
    const wallH0 = (isHighway ? 1.8 : 1.5) * s;
    const wallH1 = (isHighway ? 3.8 : isAvenue ? 4.2 : 4.6) * s;
    const parapetBase = isBlueprint ? '#93C5FD' : lerpColor('#DCE4EE', '#475569', night * 0.62);
    const parapetTop = isBlueprint ? '#EFF6FF' : lerpColor('#F8FAFC', '#94A3B8', night * 0.56);
    const railStroke = isBlueprint ? '#3B82F6' : lerpColor('#526277', '#1E293B', night * 0.6);
    const hwOrange = isBlueprint ? '#60A5FA' : lerpColor('#F97316', '#C2410C', night * 0.32);

    const b0 = proj(u0, vEdge, 0);
    const b1 = proj(0.5, vEdge, lift);
    const t0 = proj(u0, vEdge, wallH0);
    const t1 = proj(0.5, vEdge, lift + wallH1);

    // 斜坡混凝土翼墙护栏
    ctx.beginPath();
    ctx.moveTo(b0[0], b0[1]);
    ctx.lineTo(b1[0], b1[1]);
    ctx.lineTo(t1[0], t1[1]);
    ctx.lineTo(t0[0], t0[1]);
    ctx.closePath();
    ctx.fillStyle = parapetBase;
    ctx.fill();
    ctx.strokeStyle = railStroke;
    ctx.lineWidth = Math.max(0.55, 0.75 * s);
    ctx.stroke();

    // 顶缘扶手（高速橘色防撞条 / 大道及普通桥亮白扶手）
    ctx.strokeStyle = isHighway ? hwOrange : parapetTop;
    ctx.lineWidth = Math.max(1.1, (isHighway ? 1.85 : 1.4) * s);
    ctx.beginPath();
    ctx.moveTo(t0[0], t0[1]);
    ctx.lineTo(t1[0], t1[1]);
    ctx.stroke();

    // 桥头花岗岩纪念方柱（位于河岸桥台接缝处，稳固视觉过渡！）
    const pilW = 2.4 * s;
    const pilH = wallH1 + 1.8 * s;
    ctx.fillStyle = parapetTop;
    ctx.fillRect(b1[0] - pilW * 0.5, b1[1] - pilH, pilW * 0.55, pilH);
    ctx.fillStyle = parapetBase;
    ctx.fillRect(b1[0] + pilW * 0.05, b1[1] - pilH, pilW * 0.45, pilH);
    ctx.strokeStyle = railStroke;
    ctx.lineWidth = Math.max(0.5, 0.65 * s);
    ctx.strokeRect(b1[0] - pilW * 0.5, b1[1] - pilH, pilW, pilH);
  }

  _drawRoad(ctx, sx, sy, tw, th, mask, roadKind, night, isBlueprint = false, isBridge = false, elevation = 0, isMacroLOD = false, gx = 0, gy = 0, eng = null, adjBridgeMask = 0) {
    const s = tw / ISO_TW;
    const isAvenue = roadKind === 'avenue' || roadKind === true;
    const isHighway = roadKind === 'highway';
    const lift = elevation > 0 ? 10 * s : isBridge ? BRIDGE_LIFT * s : 0;
    const ry = sy - lift;

    // 跨河大桥水面投影 + 双列可见立体混凝土桥墩（带破冰分水尖与水面波纹环）+ 仅临水开放侧箱梁立面（绝不在连通桥口画垂墙！）
    if (isBridge || elevation > 0) {
      if (isBridge && !isBlueprint) {
        ctx.save();
        isoDiamond(ctx, sx, sy + 2.8 * s, tw * 0.96, th * 0.96);
        ctx.fillStyle = night > 0.3 ? 'rgba(6, 16, 32, 0.40)' : 'rgba(10, 42, 68, 0.26)';
        ctx.fill();
        ctx.restore();
      }

      const girderH = (isHighway ? 3.4 : isBridge ? 3.0 : 2.8) * s;
      const pierLit = isBlueprint ? '#93C5FD' : lerpColor('#D8E0EA', '#475569', night * 0.65);
      const pierMid = isBlueprint ? '#60A5FA' : lerpColor('#9BA9BC', '#334155', night * 0.65);
      const pierDark = isBlueprint ? '#3B82F6' : lerpColor('#6D7E96', '#1E293B', night * 0.65);
      const pierW = (isHighway ? 4.8 : 4.1) * s;
      // 桥墩立足于临水开放侧箱梁正下方，清楚呈现架空桥孔净空与水面分水尖承台！
      const ewSpan = (mask & (2 | 8)) !== 0 && (mask & (1 | 4)) === 0;
      const nsSpan = (mask & (1 | 4)) !== 0 && (mask & (2 | 8)) === 0;
      const pierOffsets = isBridge
        ? ewSpan
          ? [[-tw * 0.46, th * 0.42], [tw * 0.08, th * 0.70]]
          : nsSpan
            ? [[tw * 0.46, th * 0.42], [-tw * 0.08, th * 0.70]]
            : [[-tw * 0.32, th * 0.48], [tw * 0.32, th * 0.48]]
        : [[0, th * 0.32]];
      const pierH = isBridge ? Math.max(4.5 * s, lift - girderH + 3.2 * s) : lift + 1.8 * s;

      for (const [ox, oy] of pierOffsets) {
        const px = sx + ox;
        const pyTop = ry + oy + girderH * 0.62;
        const pyWater = pyTop + pierH;
        // 水面深影 + 白色浪花环
        if (isBridge && !isBlueprint && !isMacroLOD) {
          ctx.fillStyle = night > 0.35 ? 'rgba(6, 16, 32, 0.36)' : 'rgba(10, 48, 72, 0.28)';
          ctx.beginPath();
          ctx.ellipse(px + 1.2 * s, pyWater + 0.8 * s, Math.max(1.6, pierW * 1.15), Math.max(0.8, pierW * 0.46), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = night > 0.35 ? 'rgba(186, 230, 253, 0.34)' : 'rgba(240, 253, 255, 0.72)';
          ctx.beginPath();
          ctx.ellipse(px, pyWater, Math.max(1.5, pierW * 1.05), Math.max(0.75, pierW * 0.42), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // 双面受光混凝土桥墩柱身 + 底部破冰分水尖承台 + 顶部倒角墩帽
        ctx.fillStyle = pierLit;
        ctx.fillRect(px - pierW * 0.5, pyTop, pierW * 0.52, pierH);
        ctx.fillStyle = pierDark;
        ctx.fillRect(px + pierW * 0.02, pyTop, pierW * 0.48, pierH);
        if (isBridge && !isMacroLOD) {
          ctx.fillStyle = pierMid;
          ctx.beginPath();
          ctx.moveTo(px - pierW * 0.66, pyWater - 1.8 * s);
          ctx.lineTo(px + pierW * 0.66, pyWater - 1.8 * s);
          ctx.lineTo(px + pierW * 0.52, pyWater + 0.5 * s);
          ctx.lineTo(px, pyWater + 1.4 * s);
          ctx.lineTo(px - pierW * 0.52, pyWater + 0.5 * s);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = pierMid;
        ctx.fillRect(px - pierW * 0.74, pyTop - 1.1 * s, pierW * 1.48, 2.0 * s);
      }

      // 立体桥面箱梁底腹侧壁（严格仅在临水开放边 !(mask & 4) / !(mask & 2) 绘制，桥头连接口零垂墙阻断！）
      const frontLeftFace = lerpColor(isHighway ? '#9AA8BA' : '#BCC7D6', '#334155', night * 0.68);
      const frontRightFace = lerpColor(isHighway ? '#6C7D93' : '#8596AC', '#1E293B', night * 0.68);
      const soffitShadow = lerpColor('#55657B', '#0F172A', night * 0.68);
      const girderLine = lerpColor('#526277', '#0F172A', night * 0.65);

      // 前左（S, bit 4）仅当 S 边未连接道路时绘制临水箱梁与桥孔弧底
      if (!isBridge || !(mask & 4)) {
        ctx.beginPath();
        ctx.moveTo(sx - tw * 1.005, ry);
        ctx.lineTo(sx, ry + th * 1.005);
        ctx.lineTo(sx, ry + th * 1.005 + girderH);
        if (isBridge && !isMacroLOD) {
          ctx.quadraticCurveTo(sx - tw * 0.5, ry + th * 0.5 + girderH * 0.24, sx - tw * 1.005, ry + girderH);
        } else {
          ctx.lineTo(sx - tw * 1.005, ry + girderH);
        }
        ctx.closePath();
        ctx.fillStyle = isBlueprint ? '#93C5FD' : frontLeftFace;
        ctx.fill();
        if (isBridge && !isBlueprint && !isMacroLOD) {
          ctx.strokeStyle = soffitShadow;
          ctx.lineWidth = Math.max(0.7, 1.0 * s);
          ctx.beginPath();
          ctx.moveTo(sx, ry + th * 1.005 + girderH);
          ctx.quadraticCurveTo(sx - tw * 0.5, ry + th * 0.5 + girderH * 0.24, sx - tw * 1.005, ry + girderH);
          ctx.stroke();
        }
        if (!isMacroLOD) {
          ctx.strokeStyle = girderLine;
          ctx.lineWidth = Math.max(0.55, 0.75 * s);
          ctx.stroke();
        }
      }

      // 前右（E, bit 2）仅当 E 边未连接道路时绘制临水箱梁与桥孔弧底
      if (!isBridge || !(mask & 2)) {
        ctx.beginPath();
        ctx.moveTo(sx, ry + th * 1.005);
        ctx.lineTo(sx + tw * 1.005, ry);
        ctx.lineTo(sx + tw * 1.005, ry + girderH);
        if (isBridge && !isMacroLOD) {
          ctx.quadraticCurveTo(sx + tw * 0.5, ry + th * 0.5 + girderH * 0.24, sx, ry + th * 1.005 + girderH);
        } else {
          ctx.lineTo(sx, ry + th * 1.005 + girderH);
        }
        ctx.closePath();
        ctx.fillStyle = isBlueprint ? '#60A5FA' : frontRightFace;
        ctx.fill();
        if (isBridge && !isBlueprint && !isMacroLOD) {
          ctx.strokeStyle = soffitShadow;
          ctx.lineWidth = Math.max(0.7, 1.0 * s);
          ctx.beginPath();
          ctx.moveTo(sx + tw * 1.005, ry + girderH);
          ctx.quadraticCurveTo(sx + tw * 0.5, ry + th * 0.5 + girderH * 0.24, sx, ry + th * 1.005 + girderH);
          ctx.stroke();
        }
        if (!isMacroLOD) {
          ctx.strokeStyle = girderLine;
          ctx.lineWidth = Math.max(0.55, 0.75 * s);
          ctx.stroke();
        }
      }
    }

    // 跨河桥远侧（背向镜头 N bit1 / W bit8）护栏、钢拱肋或斜拉索塔（绘于桥面及车流之后，形成真正前后纵深！）
    if (isBridge && !isMacroLOD) {
      this._drawRoadBridgeSide(ctx, sx, ry, tw, th, s, mask, roadKind, night, isBlueprint, gx, gy, 'back', eng);
    }

    // 路面基底（跨河桥人行道与陆地道路色调自然统一，无刺眼白块跳变）
    isoDiamond(ctx, sx, ry, tw * 0.99, th * 0.99);
    ctx.fillStyle = isBlueprint
      ? '#EFF6FF'
      : isBridge
        ? lerpColor(isHighway ? '#BFC9D6' : '#D5DCE4', '#3B4859', night * 0.66)
        : isHighway
          ? lerpColor('#94A3B8', '#334155', night * 0.68)
          : lerpColor('#D1D8E0', '#334155', night * 0.68);
    ctx.fill();

    const roadCol = isBlueprint
      ? '#FFFFFF'
      : lerpColor(isHighway ? '#1F2937' : isAvenue ? '#374151' : '#3F4A59', '#141B26', night * 0.65);
    const rw = (isHighway ? 18.0 : isAvenue ? 15.2 : 12.8) * s;

    const dirs = [
      [1, 0.5, -0.5],
      [2, 0.5, 0.5],
      [4, -0.5, 0.5],
      [8, -0.5, -0.5],
    ];

    const segs = [];
    const extSegs = [];
    for (const [bit, dx, dy] of dirs) {
      if (mask & bit) {
        segs.push([sx + dx * tw, ry + dy * th, bit]);
        // 延伸至菱形外并按格边界裁剪，彻底消除相邻路格之间的灰弧接缝
        extSegs.push([sx + dx * tw * 1.18, ry + dy * th * 1.18]);
      }
    }

    ctx.save();
    isoDiamond(ctx, sx, ry, tw + 0.5, th + 0.5);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const strokeRoadPath = (col, width, pts) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      if (!pts.length) {
        ctx.beginPath();
        ctx.moveTo(sx - tw * 0.35, ry + th * 0.35);
        ctx.lineTo(sx + tw * 0.35, ry - th * 0.35);
        ctx.stroke();
      } else {
        for (const [ex, ey] of pts) {
          ctx.beginPath();
          ctx.moveTo(sx, ry);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }
    };

    // 人行道与沥青路缘石分隔边线（裁剪于格内，相邻路段齐平无缝衔接）
    if (!isBlueprint && !isMacroLOD) {
      strokeRoadPath(lerpColor('#94A3B8', '#1E293B', night * 0.62), rw + 2.0 * s, extSegs);
    }
    strokeRoadPath(roadCol, rw, extSegs);

    if (!isMacroLOD) {
      // 十字/丁字路口白色斑马线人行横道 + 右行接近车道停止线（非高速、非蓝图；跳过引桥坡道方向！）
      if (!isBlueprint && !isHighway && segs.length >= 3) {
        ctx.save();
        ctx.strokeStyle = lerpColor('#F8FAFC', '#94A3B8', night * 0.45);
        ctx.lineWidth = Math.max(1, 1.3 * s);
        ctx.lineCap = 'butt';
        for (const [ex, ey, bit] of segs) {
          if (adjBridgeMask & bit) continue;
          const vx = ex - sx;
          const vy = ey - ry;
          const L = Math.hypot(vx, vy);
          if (L < 4) continue;
          const fx = vx / L;
          const fy = vy / L;
          const px = -fy;
          const py = fx;
          const d0 = L * 0.56;
          const d1 = L * 0.78;
          for (let k = -1.5; k <= 1.5; k += 1) {
            const lat = k * rw * 0.2;
            ctx.beginPath();
            ctx.moveTo(sx + fx * d0 + px * lat, ry + fy * d0 + py * lat);
            ctx.lineTo(sx + fx * d1 + px * lat, ry + fy * d1 + py * lat);
            ctx.stroke();
          }
        }
        // 红绿灯路口右行停止线（与等距网格严格齐平，清晰标示红灯停车位！）
        if (!isBridge && elevation === 0) {
          const halfLane = isAvenue ? 0.34 : 0.26;
          const stopBars = [
            [1, 0, -1],
            [2, 1, 0],
            [4, 0, 1],
            [8, -1, 0],
          ];
          ctx.lineWidth = Math.max(1.05, 1.45 * s);
          for (const [bit, agx, agy] of stopBars) {
            if (!(mask & bit) || (adjBridgeMask & bit)) continue;
            const u0x = agx * 0.44 + agy * 0.03;
            const u0y = agy * 0.44 - agx * 0.03;
            const u1x = agx * 0.44 + agy * halfLane;
            const u1y = agy * 0.44 - agx * halfLane;
            ctx.beginPath();
            ctx.moveTo(sx + (u0x - u0y) * tw, ry + (u0x + u0y) * th);
            ctx.lineTo(sx + (u1x - u1y) * tw, ry + (u1x + u1y) * th);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = isBlueprint
        ? '#93C5FD'
        : isHighway
          ? '#F59E0B'
          : isAvenue
            ? '#34D399'
            : 'rgba(255,255,255,0.78)';
      ctx.lineWidth = (isHighway ? 2.4 : isAvenue ? 2.2 : 1.25) * s;
      const linePts = isAvenue || isHighway ? extSegs : segs;
      if (!isAvenue && !isHighway) ctx.setLineDash([3.5 * s, 3.5 * s]);
      for (const [ex, ey] of linePts) {
        ctx.beginPath();
        ctx.moveTo(sx, ry);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // 跨河高架（elevation > 0 时在 Pass B 绘制）需一并补全前景护栏与斜拉索
    if (isBridge && elevation > 0 && !isMacroLOD) {
      this._drawRoadBridgeSide(ctx, sx, ry, tw, th, s, mask, roadKind, night, isBlueprint, gx, gy, 'front', eng);
    }
  }

  _drawRoadBridgeForeground(ctx, sx, sy, tw, th, mask, roadKind, night, isBlueprint, gx = 0, gy = 0, eng = null) {
    const s = tw / ISO_TW;
    const ry = sy - BRIDGE_LIFT * s;
    this._drawRoadBridgeSide(ctx, sx, ry, tw, th, s, mask, roadKind, night, isBlueprint, gx, gy, 'front', eng);
  }

  // 2.5D 十字/丁字路口悬臂式智能红绿灯（深灰钢制立柱 + L形悬臂横杆 + 三色竖排灯箱 + 昼夜自发光红黄绿灯珠与地面光晕！）
  _drawTrafficLights(ctx, sx, sy, tw, th, mask, roadKind, sig, night, sideMode = 'front') {
    const s = tw / ISO_TW;
    if (s < 0.44 || !sig) return;
    const isAvenue = roadKind === 'avenue' || roadKind === true;
    const poles = getTrafficLightPoles(mask, isAvenue);
    if (!poles.length) return;

    const poleCol = lerpColor('#334155', '#1E293B', night * 0.55);
    const poleHi = lerpColor('#94A3B8', '#475569', night * 0.5);
    const boxFill = '#0F172A';
    const boxRim = lerpColor('#64748B', '#334155', night * 0.4);
    const poleH = 12.6 * s;

    const lenses = [
      ['red', '#FF3B30', '#450A0A', 'rgba(255, 59, 48,'],
      ['yellow', '#FACC15', '#422006', 'rgba(250, 204, 21,'],
      ['green', '#22E55E', '#052E16', 'rgba(34, 229, 94,'],
    ];

    ctx.save();
    for (const p of poles) {
      const isBack = p.ox + p.oy < -0.05;
      if (sideMode === 'back' && !isBack) continue;
      if (sideMode === 'front' && isBack) continue;

      const px = sx + (p.ox - p.oy) * tw;
      const py = sy + (p.ox + p.oy) * th;
      const armTopY = py - poleH + 0.8 * s;
      const tipGx = p.ox + p.armX;
      const tipGy = p.oy + p.armY;
      const tipX = sx + (tipGx - tipGy) * tw;
      const tipY = sy + (tipGx + tipGy) * th - (poleH - 0.8 * s);
      const headFrac = 0.64;
      const hx = px + (tipX - px) * headFrac;
      const hy = armTopY + (tipY - armTopY) * headFrac;
      const activeState = sig[p.axis] || 'red';

      // 夜间/黄昏在灯箱正下方路面投射柔和红/黄/绿光池
      if (night > 0.22) {
        const gGx = p.ox + p.armX * headFrac;
        const gGy = p.oy + p.armY * headFrac;
        const gxSc = sx + (gGx - gGy) * tw;
        const gySc = sy + (gGx + gGy) * th;
        const activeMeta = lenses.find((l) => l[0] === activeState) || lenses[0];
        ctx.fillStyle = `${activeMeta[3]} ${(night * 0.2).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(gxSc, gySc, Math.max(3.2, 5.4 * s), Math.max(1.8, 2.8 * s), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1) 立柱底座阴影与混凝土基墩
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.beginPath();
      ctx.ellipse(px, py + 0.45 * s, Math.max(1.3, 2.0 * s), Math.max(0.7, 1.05 * s), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = lerpColor('#94A3B8', '#334155', night * 0.55);
      ctx.fillRect(px - 1.15 * s, py - 1.9 * s, 2.3 * s, 1.9 * s);

      // 2) 钢制主立柱 + 亮面金属高光
      ctx.lineCap = 'round';
      ctx.strokeStyle = poleCol;
      ctx.lineWidth = Math.max(1.25, 1.85 * s);
      ctx.beginPath();
      ctx.moveTo(px, py - 1.4 * s);
      ctx.lineTo(px, py - poleH);
      ctx.stroke();

      ctx.strokeStyle = poleHi;
      ctx.lineWidth = Math.max(0.5, 0.65 * s);
      ctx.beginPath();
      ctx.moveTo(px - 0.35 * s, py - 1.8 * s);
      ctx.lineTo(px - 0.35 * s, py - poleH + 0.4 * s);
      ctx.stroke();

      // 3) L 形悬臂横杆 + 转角斜撑
      ctx.strokeStyle = poleCol;
      ctx.lineWidth = Math.max(1.1, 1.55 * s);
      ctx.beginPath();
      ctx.moveTo(px, armTopY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      if (s >= 0.72) {
        const bx = px + (tipX - px) * 0.3;
        const by = armTopY + (tipY - armTopY) * 0.3;
        ctx.strokeStyle = poleHi;
        ctx.lineWidth = Math.max(0.6, 0.8 * s);
        ctx.beginPath();
        ctx.moveTo(px, armTopY + 2.6 * s);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }

      // 4) 行人过街微型指示灯（近景清晰可见）
      if (s >= 0.92) {
        const pedY = py - 6.6 * s;
        ctx.fillStyle = boxFill;
        ctx.fillRect(px - 1.0 * s, pedY - 1.4 * s, 2.0 * s, 2.8 * s);
        ctx.fillStyle = activeState === 'green' ? '#22E55E' : '#FF3B30';
        ctx.beginPath();
        ctx.arc(px, pedY, Math.max(0.55, 0.65 * s), 0, Math.PI * 2);
        ctx.fill();
      }

      // 5) 竖排三色信号灯箱（黑底银框 + 顶部警示黄帽檐 + 红/黄/绿三颗圆灯珠）
      const bw = Math.max(3.3, 3.85 * s);
      const bh = Math.max(7.6, 8.8 * s);
      const bx0 = hx - bw * 0.5;
      const by0 = hy - 0.5 * s;

      roundRect(ctx, bx0, by0, bw, bh, Math.max(0.8, 1.05 * s));
      ctx.fillStyle = boxFill;
      ctx.fill();
      ctx.strokeStyle = boxRim;
      ctx.lineWidth = Math.max(0.55, 0.75 * s);
      ctx.stroke();

      // 顶部深钢色交通灯遮阳帽檐
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx0 + 0.35 * s, by0 + 0.25 * s, bw - 0.7 * s, Math.max(0.55, 0.7 * s));

      const lr = Math.max(0.95, 1.15 * s);
      const padTop = 2.05 * s;
      const stepY = (bh - 3.3 * s) / 2;
      for (let k = 0; k < 3; k++) {
        const [key, litCol, offCol, glowPrefix] = lenses[k];
        const ly = by0 + padTop + k * stepY;
        const lit = key === activeState;
        if (lit) {
          const haloR = lr * (night > 0.25 ? 3.2 : 2.15);
          ctx.fillStyle = `${glowPrefix} ${(night > 0.25 ? 0.44 : 0.28).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(hx, ly, haloR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = lit ? litCol : offCol;
        ctx.beginPath();
        ctx.arc(hx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
        if (lit && s >= 0.72) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.beginPath();
          ctx.arc(hx - lr * 0.2, ly - lr * 0.2, Math.max(0.35, lr * 0.38), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // 分级跨河公路大桥精细构件绘制器（普通道路=经典石拱栏杆桥，林荫大道=双色白钢系杆拱桥，城市高速=现代橘白双面立体双塔斜拉大桥+龙门横梁！）
  _drawRoadBridgeSide(ctx, sx, ry, tw, th, s, mask, roadKind, night, isBlueprint, gx, gy, sideMode, eng = null) {
    const isAvenue = roadKind === 'avenue' || roadKind === true;
    const isHighway = roadKind === 'highway';
    const edges =
      sideMode === 'back'
        ? [
            [1, sx, ry - th * 1.0, sx + tw * 1.0, ry, -1, 0, 1, 0], // N edge runs W->E along x
            [8, sx - tw * 1.0, ry, sx, ry - th * 1.0, 0, 1, 0, -1], // W edge runs S->N along y
          ]
        : [
            [2, sx + tw * 1.0, ry, sx, ry + th * 1.0, 0, -1, 0, 1], // E edge runs N->S along y
            [4, sx, ry + th * 1.0, sx - tw * 1.0, ry, 1, 0, -1, 0], // S edge runs E->W along x
          ];

    const parapetBase = isBlueprint ? '#93C5FD' : lerpColor('#DCE4EE', '#475569', night * 0.6);
    const parapetShade = isBlueprint ? '#60A5FA' : lerpColor('#B8C5D6', '#334155', night * 0.62);
    const parapetTop = isBlueprint ? '#EFF6FF' : lerpColor('#F8FAFC', '#94A3B8', night * 0.55);
    const railSoft = isBlueprint ? '#3B82F6' : lerpColor('#5B6B80', '#1E293B', night * 0.6);
    const hwOrangeLit = isBlueprint ? '#60A5FA' : lerpColor('#FB923C', '#D97706', night * 0.3);
    const hwOrangeDark = isBlueprint ? '#3B82F6' : lerpColor('#EA580C', '#9A3412', night * 0.35);
    const lampGlow = night > 0.25 ? '#FEF08A' : '#FFFBEB';

    const isSameKindBridge = (nx, ny) => {
      if (!eng) return false;
      const nb = eng.tileAt(nx, ny);
      return !!(nb && nb.building && nb.building.id === roadKind && (nb.terrain === 'water' || nb.building.isBridge));
    };

    // 长跨高速斜拉桥按跨度节奏排布主塔（1~2 格对称立塔；>=3 格首尾/节奏立塔，其余跨配高速高杆灯）
    const checkHighwayPylon = (dx, dy) => {
      if (!eng) return true;
      let back = 0;
      let fwd = 0;
      while (back < 12 && isSameKindBridge(gx - dx * (back + 1), gy - dy * (back + 1))) back++;
      while (fwd < 12 && isSameKindBridge(gx + dx * (fwd + 1), gy + dy * (fwd + 1))) fwd++;
      const total = back + fwd + 1;
      if (total <= 2) return true;
      if (total === 3) return back === 0 || back === 2;
      return back === 0 || back === total - 1 || back % 2 === 0;
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const [bit, x0, y0, x1, y1, s0dx, s0dy, s1dx, s1dy] of edges) {
      if (mask & bit) continue;
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;

      if (isHighway) {
        // 1) 高速跨河大桥：防撞混凝土护墙 + 醒目亮橘色高速护栏顶条
        const wallH = 3.6 * s;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1, y1 - wallH);
        ctx.lineTo(x0, y0 - wallH);
        ctx.closePath();
        ctx.fillStyle = parapetBase;
        ctx.fill();
        ctx.strokeStyle = railSoft;
        ctx.lineWidth = Math.max(0.55, 0.75 * s);
        ctx.stroke();

        ctx.strokeStyle = hwOrangeLit;
        ctx.lineWidth = Math.max(1.25, 1.9 * s);
        ctx.beginPath();
        ctx.moveTo(x0, y0 - wallH);
        ctx.lineTo(x1, y1 - wallH);
        ctx.stroke();

        // 2) 标志性现代双面受光立体斜拉桥塔 + 6 根亮银钢斜拉索（修复 rgba->lerpColor 纯黑缆索缺陷！）
        const spanAxisX = s1dx !== 0 ? 1 : 0;
        const spanAxisY = s1dy !== 0 ? 1 : 0;
        const hasPylon = checkHighwayPylon(spanAxisX, spanAxisY);
        const pylonH = 26 * s;

        if (hasPylon) {
          // 6-cable crisp translucent silvery-white steel stay fan
          ctx.save();
          ctx.strokeStyle = isBlueprint ? '#93C5FD' : lerpColor('#F1F5F9', '#94A3B8', night * 0.45);
          ctx.globalAlpha = isBlueprint ? 0.88 : night > 0.3 ? 0.76 : 0.9;
          ctx.lineWidth = Math.max(0.65, 0.92 * s);
          for (const f of [0.06, 0.2, 0.34, 0.66, 0.8, 0.94]) {
            const ax = x0 + (x1 - x0) * f;
            const ay = y0 + (y1 - y0) * f - wallH;
            const distFromMid = Math.abs(f - 0.5);
            const topDrop = distFromMid > 0.36 ? 4.4 * s : distFromMid > 0.22 ? 2.4 * s : 0.9 * s;
            ctx.beginPath();
            ctx.moveTo(mx, my - pylonH + topDrop);
            ctx.lineTo(ax, ay);
            ctx.stroke();
          }
          ctx.restore();

          // 桥塔底座承台套箍
          ctx.fillStyle = parapetShade;
          ctx.fillRect(mx - 2.6 * s, my - 2.6 * s, 5.2 * s, 2.6 * s);

          // 双面受光 3D 混凝土桥塔（左迎光纯白、右背光柔和灰蓝，柔石板轮廓线）
          ctx.beginPath();
          ctx.moveTo(mx - 2.25 * s, my - 1.2 * s);
          ctx.lineTo(mx - 1.3 * s, my - pylonH);
          ctx.lineTo(mx, my - pylonH - 0.4 * s);
          ctx.lineTo(mx, my - 1.2 * s);
          ctx.closePath();
          ctx.fillStyle = parapetTop;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(mx, my - 1.2 * s);
          ctx.lineTo(mx, my - pylonH - 0.4 * s);
          ctx.lineTo(mx + 1.3 * s, my - pylonH);
          ctx.lineTo(mx + 2.25 * s, my - 1.2 * s);
          ctx.closePath();
          ctx.fillStyle = parapetShade;
          ctx.fill();

          ctx.strokeStyle = railSoft;
          ctx.lineWidth = Math.max(0.55, 0.72 * s);
          ctx.beginPath();
          ctx.moveTo(mx - 2.25 * s, my - 1.2 * s);
          ctx.lineTo(mx - 1.3 * s, my - pylonH);
          ctx.lineTo(mx + 1.3 * s, my - pylonH);
          ctx.lineTo(mx + 2.25 * s, my - 1.2 * s);
          ctx.closePath();
          ctx.stroke();

          // 双色调橘金塔冠饰带 + 银色塔尖避雷针
          ctx.fillStyle = hwOrangeLit;
          ctx.fillRect(mx - 1.42 * s, my - pylonH + 1.4 * s, 1.42 * s, 3.0 * s);
          ctx.fillStyle = hwOrangeDark;
          ctx.fillRect(mx, my - pylonH + 1.4 * s, 1.42 * s, 3.0 * s);

          ctx.strokeStyle = parapetTop;
          ctx.lineWidth = Math.max(0.8, 1.05 * s);
          ctx.beginPath();
          ctx.moveTo(mx, my - pylonH - 0.2 * s);
          ctx.lineTo(mx, my - pylonH - 3.6 * s);
          ctx.stroke();

          if (night > 0.2) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
            ctx.beginPath();
            ctx.arc(mx, my - pylonH - 3.8 * s, Math.max(1.8, 2.8 * s), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.arc(mx, my - pylonH - 3.8 * s, Math.max(0.95, 1.35 * s), 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // 中间跨高速弧形高杆路灯
          ctx.strokeStyle = railSoft;
          ctx.lineWidth = Math.max(0.75, 1.0 * s);
          ctx.beginPath();
          ctx.moveTo(mx, my - wallH);
          ctx.lineTo(mx, my - wallH - 7.8 * s);
          ctx.stroke();
          ctx.fillStyle = lampGlow;
          ctx.beginPath();
          ctx.arc(mx, my - wallH - 8.1 * s, Math.max(0.9, 1.35 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isAvenue) {
        // 林荫大道跨河大桥：双色白钢系杆拱桥（优雅双层立体拱肋 + 亮银竖向拉索吊杆 + 暖光球形路灯！）
        const railH = 4.2 * s;
        const archH = 14.8 * s;

        // 亮银色竖向拉索吊杆
        ctx.strokeStyle = isBlueprint ? '#93C5FD' : lerpColor('#E2E8F0', '#94A3B8', night * 0.45);
        ctx.lineWidth = Math.max(0.65, 0.88 * s);
        for (const f of [0.18, 0.34, 0.5, 0.66, 0.82]) {
          const px = x0 + (x1 - x0) * f;
          const py = y0 + (y1 - y0) * f;
          const curveY = 4 * f * (1 - f) * archH;
          ctx.beginPath();
          ctx.moveTo(px, py - railH * 0.35);
          ctx.lineTo(px, py - curveY);
          ctx.stroke();
        }
        // 双色调立体白色系杆拱肋（暗面底边 + 亮白顶脊）
        ctx.strokeStyle = railSoft;
        ctx.lineWidth = Math.max(2.0, 3.0 * s);
        ctx.beginPath();
        ctx.moveTo(x0, y0 - 1.1 * s);
        ctx.quadraticCurveTo(mx, my - archH * 1.95, x1, y1 - 1.1 * s);
        ctx.stroke();

        ctx.strokeStyle = parapetShade;
        ctx.lineWidth = Math.max(1.4, 2.2 * s);
        ctx.beginPath();
        ctx.moveTo(x0, y0 - 1.3 * s);
        ctx.quadraticCurveTo(mx, my - archH * 1.95 - 0.2 * s, x1, y1 - 1.3 * s);
        ctx.stroke();

        ctx.strokeStyle = parapetTop;
        ctx.lineWidth = Math.max(0.95, 1.35 * s);
        ctx.beginPath();
        ctx.moveTo(x0, y0 - 1.8 * s);
        ctx.quadraticCurveTo(mx, my - archH * 1.95 - 0.8 * s, x1, y1 - 1.8 * s);
        ctx.stroke();

        // 欧式护栏扶手与石座
        ctx.strokeStyle = railSoft;
        ctx.lineWidth = Math.max(0.75, 1.0 * s);
        ctx.beginPath();
        ctx.moveTo(x0, y0 - railH * 0.52);
        ctx.lineTo(x1, y1 - railH * 0.52);
        ctx.stroke();

        ctx.strokeStyle = parapetTop;
        ctx.lineWidth = Math.max(1.0, 1.45 * s);
        ctx.beginPath();
        ctx.moveTo(x0, y0 - railH);
        ctx.lineTo(x1, y1 - railH);
        ctx.stroke();

        // 复古暖光球形桥灯
        ctx.strokeStyle = railSoft;
        ctx.lineWidth = Math.max(0.75, 1.0 * s);
        ctx.beginPath();
        ctx.moveTo(mx, my - railH);
        ctx.lineTo(mx, my - railH - 6.0 * s);
        ctx.stroke();
        if (night > 0.25) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.34)';
          ctx.beginPath();
          ctx.arc(mx, my - railH - 6.6 * s, Math.max(2.0, 3.0 * s), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = lampGlow;
        ctx.beginPath();
        ctx.arc(mx, my - railH - 6.6 * s, Math.max(1.0, 1.45 * s), 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 普通双车道跨河桥：经典石砌栏杆桥（仅真实河岸桥头立厚重石墩柱，消除相邻桥格双柱堆叠！）
        const curbH = 1.9 * s;
        const railH = 4.6 * s;
        const end0Bridge = isSameKindBridge(gx + s0dx, gy + s0dy);
        const end1Bridge = isSameKindBridge(gx + s1dx, gy + s1dy);

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1, y1 - curbH);
        ctx.lineTo(x0, y0 - curbH);
        ctx.closePath();
        ctx.fillStyle = parapetBase;
        ctx.fill();
        ctx.strokeStyle = railSoft;
        ctx.lineWidth = Math.max(0.5, 0.7 * s);
        ctx.stroke();

        // 竖向石栏杆立柱：仅真正靠岸桥头端立石墩柱，中间桥跨只留细柱实现流畅连跨！
        const posts = [0.25, 0.5, 0.75];
        if (!end0Bridge) posts.unshift(0.04);
        if (!end1Bridge) posts.push(0.96);
        for (const f of posts) {
          const px = x0 + (x1 - x0) * f;
          const py = y0 + (y1 - y0) * f;
          const isBridgehead = f < 0.1 || f > 0.9;
          ctx.strokeStyle = isBridgehead ? parapetTop : railSoft;
          ctx.lineWidth = Math.max(0.75, (isBridgehead ? 1.85 : 0.95) * s);
          ctx.beginPath();
          ctx.moveTo(px, py - curbH);
          ctx.lineTo(px, py - railH - (isBridgehead ? 0.9 * s : 0));
          ctx.stroke();
        }
        // 中层横杆 + 亮白顶层石扶手
        ctx.strokeStyle = railSoft;
        ctx.lineWidth = Math.max(0.65, 0.9 * s);
        ctx.beginPath();
        ctx.moveTo(x0, y0 - railH * 0.65);
        ctx.lineTo(x1, y1 - railH * 0.65);
        ctx.stroke();

        ctx.strokeStyle = parapetTop;
        ctx.lineWidth = Math.max(1.05, 1.5 * s);
        ctx.beginPath();
        ctx.moveTo(x0, y0 - railH);
        ctx.lineTo(x1, y1 - railH);
        ctx.stroke();

        // 中央暖光球形桥灯
        ctx.strokeStyle = railSoft;
        ctx.lineWidth = Math.max(0.7, 0.95 * s);
        ctx.beginPath();
        ctx.moveTo(mx, my - railH);
        ctx.lineTo(mx, my - railH - 5.2 * s);
        ctx.stroke();
        if (night > 0.25) {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.32)';
          ctx.beginPath();
          ctx.arc(mx, my - railH - 5.7 * s, Math.max(1.9, 2.8 * s), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = lampGlow;
        ctx.beginPath();
        ctx.arc(mx, my - railH - 5.7 * s, Math.max(0.9, 1.35 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3) 高速双塔斜拉桥上跨 3D 门式联系横梁（在前景侧绘制，真实横跨车流上方连接对岸双塔！）
    if (isHighway && sideMode === 'front') {
      const ewOpen = !(mask & 1) && !(mask & 4);
      const nsOpen = !(mask & 2) && !(mask & 8);
      if (ewOpen || nsOpen) {
        const hasPylon = checkHighwayPylon(ewOpen ? 1 : 0, nsOpen ? 1 : 0);
        if (hasPylon) {
          const pylonH = 26 * s;
          const beamZ = pylonH * 0.78;
          const beamH = 2.4 * s;
          const bx0 = ewOpen ? sx + tw * 0.5 : sx - tw * 0.5;
          const by0 = ry - th * 0.5 - beamZ;
          const bx1 = ewOpen ? sx - tw * 0.5 : sx + tw * 0.5;
          const by1 = ry + th * 0.5 - beamZ;

          ctx.beginPath();
          ctx.moveTo(bx0, by0);
          ctx.lineTo(bx1, by1);
          ctx.lineTo(bx1, by1 + beamH);
          ctx.lineTo(bx0, by0 + beamH);
          ctx.closePath();
          ctx.fillStyle = parapetTop;
          ctx.fill();
          ctx.strokeStyle = railSoft;
          ctx.lineWidth = Math.max(0.55, 0.75 * s);
          ctx.stroke();

          // 横梁顶缘橘色装饰线
          ctx.strokeStyle = hwOrangeLit;
          ctx.lineWidth = Math.max(0.8, 1.15 * s);
          ctx.beginPath();
          ctx.moveTo(bx0, by0);
          ctx.lineTo(bx1, by1);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // 绘制清晰写实的双向电气化铁路与高架/地下地铁轻轨（碎石道砟 + 真实垂直枕木 + 平行双股亮钢轨 + 接触网门架 + 钢桁跨河铁路桥！）
  _drawTrack(ctx, sx, sy, tw, th, obj, def, overWater, night, isBlueprint, bpMode, gx = 0, gy = 0, isMacroLOD = false) {
    const s = tw / ISO_TW;
    const isMetro = def.trackType === 'metro';
    const elev = obj.elevation || 0;
    const isTunnel = elev < 0;
    const isElevated = elev > 0;
    const lift = isElevated ? 12 * s : overWater ? 5.5 * s : 0;
    const ry = sy - lift;
    const mask = obj.trackMask || 0;

    ctx.save();
    if (isTunnel) {
      const showVivid = bpMode === 'underground' || bpMode === 'transit';
      ctx.globalAlpha = showVivid ? 0.94 : 0.36;
    }

    const dirs = [
      [1, 0.5, -0.5],
      [2, 0.5, 0.5],
      [4, -0.5, 0.5],
      [8, -0.5, -0.5],
    ];
    const segs = [];
    const extSegs = [];
    for (const [bit, dx, dy] of dirs) {
      if (mask & bit) {
        segs.push([sx + dx * tw, ry + dy * th]);
        extSegs.push([sx + dx * tw * 1.14, ry + dy * th * 1.14]);
      }
    }
    if (!segs.length) {
      segs.push([sx - tw * 0.44, ry + th * 0.44], [sx + tw * 0.44, ry - th * 0.44]);
      extSegs.push([sx - tw * 0.46, ry + th * 0.46], [sx + tw * 0.46, ry - th * 0.46]);
    }

    // 0) 高架桥地表投影阴影 + 立体 Y 型混凝土桥墩 / 跨河石墩
    if (isElevated && !isTunnel) {
      ctx.strokeStyle = 'rgba(12, 24, 38, 0.24)';
      ctx.lineWidth = Math.max(3, (isMetro ? 11.5 : 13) * s);
      ctx.lineCap = 'round';
      for (const [ex, ey] of segs) {
        ctx.beginPath();
        ctx.moveTo(sx, sy + 1 * s);
        ctx.lineTo(ex, ey + lift + 1 * s);
        ctx.stroke();
      }
    }
    if ((isElevated || overWater) && !isTunnel) {
      const pierCol = isBlueprint ? '#93C5FD' : lerpColor('#94A3B8', '#475569', night * 0.65);
      const pierDark = isBlueprint ? '#60A5FA' : lerpColor('#64748B', '#334155', night * 0.65);
      const pierH = lift + (overWater ? 6 * s : 1.5 * s);
      ctx.fillStyle = pierCol;
      ctx.fillRect(sx - 2.6 * s, ry + 2.2 * s, 5.2 * s, pierH);
      ctx.fillStyle = pierDark;
      ctx.fillRect(sx + 0.4 * s, ry + 2.2 * s, 2.2 * s, pierH);
      // 墩帽横梁 + 承台基座
      ctx.fillStyle = pierCol;
      ctx.fillRect(sx - 4.8 * s, ry + 1.8 * s, 9.6 * s, 2.2 * s);
      ctx.fillStyle = pierDark;
      ctx.fillRect(sx - 4.2 * s, sy + 1 * s, 8.4 * s, 2.6 * s);
    }

    // 1) 在格内精确裁剪绘制无接缝道砟路基、垂直枕木与平行双股钢轨
    ctx.save();
    isoDiamond(ctx, sx, ry, tw + 0.8, th + 0.8);
    ctx.clip();
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';

    const strokeArms = (pts, col, lw, cap = 'round') => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = cap;
      for (const [ex, ey] of pts) {
        ctx.beginPath();
        ctx.moveTo(sx, ry);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    };

    if (isTunnel) {
      // 地下地铁/铁路隧道透视管廊 + 发光双轨
      strokeArms(extSegs, '#0F172A', Math.max(4, 13 * s));
      strokeArms(extSegs, isMetro ? '#22D3EE' : '#60A5FA', Math.max(2.5, 9.5 * s));
      strokeArms(extSegs, '#0C1A30', Math.max(1.8, 6.2 * s));
    } else if (isMetro) {
      // 轻轨/地铁：亮灰混凝土高架箱梁槽（外侧防撞隔音墙 + 电青色轨交饰条）或地面整体混凝土板
      const deckOuter = isBlueprint
        ? '#93C5FD'
        : lerpColor(isElevated || overWater ? '#E2E8F0' : '#CBD5E1', '#475569', night * 0.65);
      const deckTrim = isBlueprint ? '#38BDF8' : lerpColor('#06B6D4', '#0891B2', night * 0.45);
      const deckBed = isBlueprint ? '#EFF6FF' : lerpColor('#526273', '#1E293B', night * 0.65);
      strokeArms(extSegs, lerpColor('#64748B', '#1E293B', night * 0.65), Math.max(4, 14.5 * s));
      strokeArms(extSegs, deckOuter, Math.max(3.5, 13.0 * s));
      strokeArms(extSegs, deckTrim, Math.max(3, 10.6 * s));
      strokeArms(extSegs, deckBed, Math.max(2.2, 8.6 * s));
    } else {
      // 双向铁路：高辨识度暖灰碎石道砟路基（彻底区别于深黑沥青公路！）
      const edgeBallast = isBlueprint
        ? '#93C5FD'
        : overWater || isElevated
          ? lerpColor('#64748B', '#334155', night * 0.65)
          : lerpColor('#7D756A', '#2B303A', night * 0.68);
      const ballastCol = isBlueprint
        ? '#DBEAFE'
        : overWater || isElevated
          ? lerpColor('#CBD5E1', '#475569', night * 0.65)
          : lerpColor('#C2B9AC', '#424954', night * 0.68);
      const innerBedCol = isBlueprint
        ? '#EFF6FF'
        : overWater || isElevated
          ? lerpColor('#94A3B8', '#334155', night * 0.65)
          : lerpColor('#A79E90', '#373E49', night * 0.68);

      strokeArms(extSegs, edgeBallast, Math.max(4.5, 16.5 * s));
      strokeArms(extSegs, ballastCol, Math.max(3.8, 14.2 * s));
      strokeArms(extSegs, innerBedCol, Math.max(3, 10.6 * s));
    }

    // 2) 真实垂直枕木（沿每条轨臂法线垂直排列！）+ 平行双股金属亮钢轨！
    const railOff = (isMetro ? 2.65 : 3.25) * s;
    const tieHalf = (isMetro ? 4.0 : 5.3) * s;
    const tieStep = Math.max(2.5, (isMetro ? 3.9 : 3.35) * s);
    const tieCol = isTunnel
      ? 'rgba(125, 211, 252, 0.5)'
      : isMetro
        ? lerpColor('#94A3B8', '#334155', night * 0.6)
        : overWater || isElevated
          ? lerpColor('#64748B', '#1E293B', night * 0.6)
          : lerpColor('#5C402D', '#271E18', night * 0.65);
    const tieHi = isMetro ? lerpColor('#CBD5E1', '#475569', night * 0.6) : lerpColor('#7D5A3E', '#3A2C23', night * 0.65);
    const railCol = isTunnel
      ? '#E0F2FE'
      : isBlueprint
        ? '#1D4ED8'
        : lerpColor('#F8FAFC', '#CBD5E1', night * 0.45);
    const railShadow = isTunnel ? 'rgba(6, 182, 212, 0.5)' : 'rgba(15, 23, 42, 0.62)';

    if (!isMacroLOD) {
      // 垂直枕木层
      ctx.lineCap = 'butt';
      for (const [ex, ey] of extSegs) {
        const vx = ex - sx;
        const vy = ey - ry;
        const L = Math.hypot(vx, vy);
        if (L < 2) continue;
        const fx = vx / L;
        const fy = vy / L;
        const px = -fy;
        const py = fx;
        const steps = Math.max(2, Math.floor(L / tieStep));
        for (let k = 0; k <= steps; k++) {
          const d = k * tieStep;
          if (d > L) break;
          const cx = sx + fx * d;
          const cy = ry + fy * d;
          ctx.strokeStyle = tieCol;
          ctx.lineWidth = Math.max(1.0, (isMetro ? 1.35 : 1.75) * s);
          ctx.beginPath();
          ctx.moveTo(cx - px * tieHalf, cy - py * tieHalf);
          ctx.lineTo(cx + px * tieHalf, cy + py * tieHalf);
          ctx.stroke();

          if (!isTunnel && s >= 0.75) {
            ctx.strokeStyle = tieHi;
            ctx.lineWidth = Math.max(0.5, 0.65 * s);
            ctx.beginPath();
            ctx.moveTo(cx - px * (tieHalf - 0.5 * s), cy - py * (tieHalf - 0.5 * s) - 0.45 * s);
            ctx.lineTo(cx + px * (tieHalf - 0.5 * s), cy + py * (tieHalf - 0.5 * s) - 0.45 * s);
            ctx.stroke();
          }
        }
      }

      // 平行双股金属钢轨（带深色轨底影 + 银白反光轨顶，一目了然！）
      ctx.lineCap = 'round';
      for (const [ex, ey] of extSegs) {
        const vx = ex - sx;
        const vy = ey - ry;
        const L = Math.hypot(vx, vy);
        if (L < 2) continue;
        const px = -vy / L;
        const py = vx / L;

        for (const side of [-1, 1]) {
          const ox = px * railOff * side;
          const oy = py * railOff * side;
          // 轨底暗影
          ctx.strokeStyle = railShadow;
          ctx.lineWidth = Math.max(1.1, 1.75 * s);
          ctx.beginPath();
          ctx.moveTo(sx + ox, ry + oy + 0.55 * s);
          ctx.lineTo(ex + ox, ey + oy + 0.55 * s);
          ctx.stroke();

          // 亮银金属钢轨
          ctx.strokeStyle = railCol;
          ctx.lineWidth = Math.max(0.85, 1.2 * s);
          ctx.beginPath();
          ctx.moveTo(sx + ox, ry + oy);
          ctx.lineTo(ex + ox, ey + oy);
          ctx.stroke();
        }

        // 轻轨/地铁专属电青色第三轨供电导条
        if (isMetro && !isTunnel) {
          ctx.strokeStyle = night > 0.35 ? '#67E8F9' : '#22D3EE';
          ctx.lineWidth = Math.max(0.7, 1.0 * s);
          ctx.beginPath();
          ctx.moveTo(sx, ry);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }

      // 铁路道岔/十字交叉钢轨菱形心（3路/4路交汇处）
      if (segs.length >= 3) {
        ctx.strokeStyle = railCol;
        ctx.lineWidth = Math.max(0.85, 1.15 * s);
        isoDiamond(ctx, sx, ry, railOff * 1.65, railOff * 0.95);
        ctx.stroke();
      }
    } else {
      // 宏观远景 LOD：清晰双色轨道亮带（绝不与黑柏油路混淆！）
      strokeArms(extSegs, isMetro ? '#22D3EE' : '#F1F5F9', Math.max(1.3, 2.2 * s));
    }
    ctx.restore();

    // 3) 跨河双侧钢桁拱桥（立体钢拱肋 + 竖向吊杆 + 顶撑，壮观大气！）
    if (overWater && !isTunnel && !isMacroLOD) {
      const archCol = isMetro ? '#38BDF8' : lerpColor('#E2E8F0', '#94A3B8', night * 0.45);
      const archDark = isMetro ? '#0284C7' : lerpColor('#475569', '#1E293B', night * 0.55);
      for (const sideOff of [-3.2 * s, 3.2 * s]) {
        ctx.strokeStyle = archDark;
        ctx.lineWidth = Math.max(1.4, 2.2 * s);
        ctx.beginPath();
        ctx.arc(sx, ry + sideOff - 0.5 * s, Math.max(0.5, 11.5 * s), Math.PI, 0);
        ctx.stroke();

        ctx.strokeStyle = archCol;
        ctx.lineWidth = Math.max(0.95, 1.45 * s);
        ctx.beginPath();
        ctx.arc(sx, ry + sideOff - 1.2 * s, Math.max(0.5, 11.5 * s), Math.PI, 0);
        ctx.stroke();

        // 竖向钢吊杆
        ctx.lineWidth = Math.max(0.6, 0.85 * s);
        for (const frac of [-0.55, 0, 0.55]) {
          const ux = frac * 11.5 * s;
          const uy = Math.sqrt(Math.max(0, 1 - frac * frac)) * 11.5 * s;
          ctx.beginPath();
          ctx.moveTo(sx + ux, ry + sideOff - 1.2 * s);
          ctx.lineTo(sx + ux, ry + sideOff - 1.2 * s - uy);
          ctx.stroke();
        }
      }
    }

    // 4) 铁路电气化接触网门架立柱（每 3 格矗立一座，进一步拉满真实铁路辨识度！）
    if (!isMetro && !isTunnel && !overWater && !isMacroLOD && s >= 0.65 && (gx + gy) % 3 === 0) {
      const poleCol = lerpColor('#64748B', '#334155', night * 0.5);
      const px = sx - 8.5 * s;
      const py = ry - 2.2 * s;
      ctx.strokeStyle = poleCol;
      ctx.lineWidth = Math.max(0.9, 1.25 * s);
      ctx.beginPath();
      // 垂直电杆
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 11.5 * s);
      // 悬臂支架
      ctx.moveTo(px, py - 10.2 * s);
      ctx.lineTo(px + 9.5 * s, py - 11.0 * s);
      ctx.moveTo(px, py - 7.5 * s);
      ctx.lineTo(px + 7.2 * s, py - 10.6 * s);
      ctx.stroke();
      // 顶部微光绝缘子点
      ctx.fillStyle = night > 0.35 ? '#38BDF8' : '#CBD5E1';
      ctx.beginPath();
      ctx.arc(px + 9.2 * s, py - 10.9 * s, Math.max(0.6, 1.0 * s), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // 绘制公铁平交道口（齐平混凝土道口护板 + 平行双股嵌装钢轨 + 黄色安全边线 + 公路白色停止线 + 列车联动红白栏杆与双闪警示红灯！）
  _drawLevelCrossing(ctx, sx, sy, tw, th, trackObj, trackDef, roadObj, eng, overWater, night, isBlueprint, bpMode, gx = 0, gy = 0, t = 0, isMacroLOD = false) {
    const s = tw / ISO_TW;
    const isMetro = trackDef.trackType === 'metro';
    const lift = overWater ? 4 * s : 0;
    const ry = sy - lift;
    const trackMask = trackObj.trackMask || 0;
    const roadMask = roadObj.roadMask || 0;

    const dirs = [
      [1, 0.5, -0.5],
      [2, 0.5, 0.5],
      [4, -0.5, 0.5],
      [8, -0.5, -0.5],
    ];
    const tSegs = [];
    const tExtSegs = [];
    const roadApproachDirs = [];
    for (const [bit, dx, dy] of dirs) {
      if (trackMask & bit) {
        tSegs.push([sx + dx * tw, ry + dy * th]);
        tExtSegs.push([sx + dx * tw * 1.14, ry + dy * th * 1.14]);
      } else if (roadMask & bit) {
        roadApproachDirs.push([bit, dx, dy]);
      }
    }
    if (!tSegs.length) {
      tSegs.push([sx - tw * 0.44, ry + th * 0.44], [sx + tw * 0.44, ry - th * 0.44]);
      tExtSegs.push([sx - tw * 0.46, ry + th * 0.46], [sx + tw * 0.46, ry - th * 0.46]);
    }
    if (!roadApproachDirs.length) {
      const hasNS = (trackMask & 5) !== 0;
      if (hasNS) {
        roadApproachDirs.push([2, 0.5, 0.5], [8, -0.5, -0.5]);
      } else {
        roadApproachDirs.push([1, 0.5, -0.5], [4, -0.5, 0.5]);
      }
    }

    ctx.save();
    // 1) 在菱形格内绘制齐平混凝土道口板、黄色警示边线、白色公路停止线与无缝嵌装双股钢轨
    ctx.save();
    isoDiamond(ctx, sx, ry, tw + 0.8, th + 0.8);
    ctx.clip();
    ctx.lineJoin = 'round';

    const strokeArms = (pts, col, lw, cap = 'round') => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = cap;
      for (const [ex, ey] of pts) {
        ctx.beginPath();
        ctx.moveTo(sx, ry);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    };

    const apronOuter = isBlueprint
      ? '#93C5FD'
      : lerpColor('#64748B', '#1E293B', night * 0.65);
    const apronDeck = isBlueprint
      ? '#DBEAFE'
      : lerpColor(isMetro ? '#94A3B8' : '#A8A29E', '#334155', night * 0.65);
    const apronCenter = isBlueprint
      ? '#EFF6FF'
      : lerpColor(isMetro ? '#64748B' : '#78716C', '#1E293B', night * 0.65);

    // 混凝土齐平道口板
    strokeArms(tExtSegs, apronOuter, Math.max(3.6, 12.6 * s));
    strokeArms(tExtSegs, apronDeck, Math.max(3.0, 10.6 * s));
    strokeArms(tExtSegs, apronCenter, Math.max(2.0, 6.2 * s));

    const railOff = (isMetro ? 2.65 : 3.25) * s;
    const railCol = isBlueprint ? '#1D4ED8' : lerpColor('#F8FAFC', '#CBD5E1', night * 0.45);
    const grooveCol = 'rgba(15, 23, 42, 0.78)';

    if (!isMacroLOD) {
      // 预制混凝土道口护板拼缝 + 外缘黄色警示标线
      ctx.lineCap = 'butt';
      const seamStep = Math.max(3.0, 4.4 * s);
      const seamHalf = 4.9 * s;
      const warnOff = 5.9 * s;
      for (const [ex, ey] of tExtSegs) {
        const vx = ex - sx;
        const vy = ey - ry;
        const L = Math.hypot(vx, vy);
        if (L < 2) continue;
        const fx = vx / L;
        const fy = vy / L;
        const px = -fy;
        const py = fx;

        if (!isBlueprint) {
          ctx.strokeStyle = lerpColor('#475569', '#1E293B', night * 0.65);
          ctx.lineWidth = Math.max(0.6, 0.85 * s);
          const steps = Math.max(1, Math.floor(L / seamStep));
          for (let k = 1; k <= steps; k++) {
            const d = k * seamStep;
            if (d > L) break;
            const cx = sx + fx * d;
            const cy = ry + fy * d;
            ctx.beginPath();
            ctx.moveTo(cx - px * seamHalf, cy - py * seamHalf);
            ctx.lineTo(cx + px * seamHalf, cy + py * seamHalf);
            ctx.stroke();
          }

          // 道口护板外侧黄色安全提示边线
          ctx.save();
          ctx.strokeStyle = lerpColor('#FACC15', '#CA8A04', night * 0.55);
          ctx.lineWidth = Math.max(0.85, 1.15 * s);
          ctx.setLineDash([2.8 * s, 2.0 * s]);
          for (const side of [-1, 1]) {
            const ox = px * warnOff * side;
            const oy = py * warnOff * side;
            ctx.beginPath();
            ctx.moveTo(sx + ox, ry + oy);
            ctx.lineTo(ex + ox, ey + oy);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // 公路接近侧白色道口停止线（严格沿等距轨道平行轴绘制，与铁轨和车道完美对齐！）
      if (!isBlueprint) {
        const stopHalf = (roadObj.id === 'highway' ? 9.4 : roadObj.id === 'avenue' ? 7.8 : 6.6) * s;
        ctx.strokeStyle = lerpColor('#F8FAFC', '#94A3B8', night * 0.45);
        ctx.lineWidth = Math.max(1.0, 1.55 * s);
        ctx.lineCap = 'butt';
        for (const [, rdx, rdy] of roadApproachDirs) {
          const vx = rdx * tw;
          const vy = rdy * th;
          const L = Math.hypot(vx, vy);
          if (L < 4) continue;
          const fx = vx / L;
          const fy = vy / L;
          const cvx = -rdy * tw;
          const cvy = rdx * th;
          const cL = Math.hypot(cvx, cvy) || 1;
          const cx = cvx / cL;
          const cy = cvy / cL;
          const stopDist = L * 0.64;
          const bx = sx + fx * stopDist;
          const by = ry + fy * stopDist;
          ctx.beginPath();
          ctx.moveTo(bx - cx * stopHalf, by - cy * stopHalf);
          ctx.lineTo(bx + cx * stopHalf, by + cy * stopHalf);
          ctx.stroke();
        }
      }

      // 嵌装轮缘槽 + 平行双股亮银钢轨（与相邻轨道精准对齐！）
      ctx.lineCap = 'round';
      for (const [ex, ey] of tExtSegs) {
        const vx = ex - sx;
        const vy = ey - ry;
        const L = Math.hypot(vx, vy);
        if (L < 2) continue;
        const px = -vy / L;
        const py = vx / L;
        for (const side of [-1, 1]) {
          const ox = px * railOff * side;
          const oy = py * railOff * side;
          ctx.strokeStyle = grooveCol;
          ctx.lineWidth = Math.max(1.3, 2.0 * s);
          ctx.beginPath();
          ctx.moveTo(sx + ox, ry + oy + 0.4 * s);
          ctx.lineTo(ex + ox, ey + oy + 0.4 * s);
          ctx.stroke();

          ctx.strokeStyle = railCol;
          ctx.lineWidth = Math.max(0.85, 1.25 * s);
          ctx.beginPath();
          ctx.moveTo(sx + ox, ry + oy);
          ctx.lineTo(ex + ox, ey + oy);
          ctx.stroke();
        }
        if (isMetro) {
          ctx.strokeStyle = night > 0.35 ? '#67E8F9' : '#22D3EE';
          ctx.lineWidth = Math.max(0.65, 0.9 * s);
          ctx.beginPath();
          ctx.moveTo(sx, ry);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }

      if (tSegs.length >= 3) {
        ctx.strokeStyle = railCol;
        ctx.lineWidth = Math.max(0.85, 1.15 * s);
        isoDiamond(ctx, sx, ry, railOff * 1.65, railOff * 0.95);
        ctx.stroke();
      }
    } else {
      strokeArms(tExtSegs, isMetro ? '#22D3EE' : '#F8FAFC', Math.max(1.3, 2.2 * s));
    }
    ctx.restore();

    // 2) 2.5D 道口信号柱、X 形铁路警示叉牌、列车联动红白栏杆与双闪红灯
    if (!overWater && !isMacroLOD && !isBlueprint && s >= 0.48) {
      const trainNear = !!(eng._hasGroundTrainNear && eng._hasGroundTrainNear(gx, gy, 2.35));
      const flashA = trainNear && Math.sin(t * 14) >= 0;
      const flashB = trainNear && !flashA;
      const postDirs = roadApproachDirs.slice(0, 2);

      for (const [, rdx, rdy] of postDirs) {
        const vx = rdx * tw;
        const vy = rdy * th;
        const L = Math.hypot(vx, vy);
        if (L < 4) continue;
        const fx = vx / L;
        const fy = vy / L;
        const cvx = -rdy * tw;
        const cvy = rdx * th;
        const cL = Math.hypot(cvx, cvy) || 1;
        const cx = cvx / cL;
        const cy = cvy / cL;

        // 信号柱坐落于公路接近侧右缘路肩（严格沿等距轨道平行轴排布，绝不侵入轨道净空）
        const postX = sx + fx * (L * 0.62) - cx * (7.8 * s);
        const postY = ry + fy * (L * 0.62) - cy * (7.8 * s);
        const pivotY = postY - 3.6 * s;

        // 底座与银灰立柱
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.ellipse(postX, postY + 0.4 * s, Math.max(1.0, 1.8 * s), Math.max(0.6, 1.0 * s), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = lerpColor('#E2E8F0', '#94A3B8', night * 0.45);
        ctx.lineWidth = Math.max(1.1, 1.45 * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(postX, postY);
        ctx.lineTo(postX, postY - 10.6 * s);
        ctx.stroke();

        // 红白相间自动道口栏杆（列车逼近时沿等距平行轨轴水平落杆拦停，安全时斜向上方抬起放行！）
        const armLen = (trainNear ? 15.2 : 10.0) * s;
        const dirX = trainNear ? cx : cx * 0.28;
        const dirY = trainNear ? cy : cy * 0.28 - 0.96;
        const norm = Math.hypot(dirX, dirY) || 1;
        const ax = dirX / norm;
        const ay = dirY / norm;
        const segCount = 4;
        ctx.lineWidth = Math.max(1.35, 1.85 * s);
        ctx.lineCap = 'butt';
        for (let k = 0; k < segCount; k++) {
          const d0 = (k / segCount) * armLen;
          const d1 = ((k + 1) / segCount) * armLen;
          ctx.strokeStyle = k % 2 === 0 ? '#EF4444' : '#F8FAFC';
          ctx.beginPath();
          ctx.moveTo(postX + ax * d0, pivotY + ay * d0);
          ctx.lineTo(postX + ax * d1, pivotY + ay * d1);
          ctx.stroke();
        }
        // 栏杆警示小红灯珠
        if (trainNear) {
          ctx.fillStyle = '#FF3B30';
          ctx.beginPath();
          ctx.arc(postX + ax * (armLen * 0.65), pivotY + ay * (armLen * 0.65), Math.max(0.8, 1.15 * s), 0, Math.PI * 2);
          ctx.fill();
        }

        // X 形铁路平交道口警示叉牌
        const crossY = postY - 9.4 * s;
        const xr = 2.0 * s;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(0.85, 1.1 * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(postX - xr, crossY - xr * 0.72);
        ctx.lineTo(postX + xr, crossY + xr * 0.72);
        ctx.moveTo(postX + xr, crossY - xr * 0.72);
        ctx.lineTo(postX - xr, crossY + xr * 0.72);
        ctx.stroke();

        // 双红交替闪烁信号灯
        const lampY = postY - 6.8 * s;
        const lampGap = 1.65 * s;
        const lamps = [
          [postX - lampGap, lampY, flashA],
          [postX + lampGap, lampY, flashB],
        ];
        for (const [lx, ly, lit] of lamps) {
          if (lit) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
            ctx.beginPath();
            ctx.arc(lx, ly, Math.max(1.8, 2.7 * s), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = lit ? '#FF4D4F' : '#7F1D1D';
          ctx.beginPath();
          ctx.arc(lx, ly, Math.max(0.75, 1.05 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  _getTileRoadLift(tile) {
    if (!tile || !tile.building) return 0;
    if ((tile.building.elevation || 0) > 0) return 10;
    if (tile.terrain === 'water' || tile.building.isBridge) return BRIDGE_LIFT;
    return 0;
  }

  _collectVisibleTrafficBuckets(eng, vis, minS, maxS, isMacroLOD) {
    const groundBuckets = new Map();
    const bridgeTrafficBuckets = new Map();
    const elevatedRoadBuckets = new Map();
    const elevatedBuckets = new Map();
    const pushBucket = (map, key, item) => {
      const k = Math.max(minS, Math.min(maxS, key));
      let arr = map.get(k);
      if (!arr) {
        arr = [];
        map.set(k, arr);
      }
      arr.push(item);
    };

    for (const car of eng.cars || []) {
      const rx = car.renderX ?? car.x;
      const ry = car.renderY ?? car.y;
      if (rx < vis.minGx - 1 || rx > vis.maxGx + 1 || ry < vis.minGy - 1 || ry > vis.maxGy + 1) continue;
      const fromTile = eng.tileAt(car.fromX, car.fromY);
      const toTile = eng.tileAt(car.toX, car.toY);
      const l0 = this._getTileRoadLift(fromTile);
      const l1 = this._getTileRoadLift(toTile);
      if (l0 > BRIDGE_LIFT || l1 > BRIDGE_LIFT) {
        const bucketS = Math.floor(car.x + car.y + 0.35);
        pushBucket(elevatedRoadBuckets, bucketS, { type: 'car', ref: car, depth: rx + ry });
      } else if (l0 > 0 || l1 > 0) {
        // Bridge / ramp vehicles bucket onto their current tile diagonal so B1.5 draws them strictly AFTER both adjacent decks & BEFORE foreground railings!
        const tileS = (car.t || 0) < 0.5 ? car.fromX + car.fromY : car.toX + car.toY;
        pushBucket(bridgeTrafficBuckets, tileS, { type: 'car', ref: car, depth: rx + ry });
      } else {
        const bucketS = Math.floor(car.x + car.y + 0.35);
        pushBucket(groundBuckets, bucketS, { type: 'car', ref: car, depth: rx + ry });
      }
    }

    if (!isMacroLOD) {
      for (const wk of eng.walkers || []) {
        if (wk.x < vis.minGx - 1 || wk.x > vis.maxGx + 1 || wk.y < vis.minGy - 1 || wk.y > vis.maxGy + 1) continue;
        if (wk.mode === 'park') {
          const bucketS = Math.max((wk.ax || 0) + (wk.ay || 0), Math.floor(wk.x + wk.y));
          pushBucket(groundBuckets, bucketS, { type: 'walker', ref: wk, depth: wk.x + wk.y });
        } else {
          const l0 = this._getTileRoadLift(eng.tileAt(wk.fromX, wk.fromY));
          const l1 = this._getTileRoadLift(eng.tileAt(wk.toX, wk.toY));
          if (l0 > 0 || l1 > 0) {
            const tileS = (wk.t || 0) < 0.5 ? wk.fromX + wk.fromY : wk.toX + wk.toY;
            pushBucket(bridgeTrafficBuckets, tileS, { type: 'walker', ref: wk, depth: wk.x + wk.y });
          } else {
            const bx = wk.fromX + (wk.toX - wk.fromX) * wk.t;
            const by = wk.fromY + (wk.toY - wk.fromY) * wk.t;
            const bucketS = Math.floor(bx + by + 0.35);
            pushBucket(groundBuckets, bucketS, { type: 'walker', ref: wk, depth: wk.x + wk.y });
          }
        }
      }
    }

    const collectTrains = (list, isMetro) => {
      for (const tr of list || []) {
        if (tr.x < vis.minGx - 1 || tr.x > vis.maxGx + 1 || tr.y < vis.minGy - 1 || tr.y > vis.maxGy + 1) continue;
        const elev = eng._getTrackElevation
          ? eng._getTrackElevation(Math.round(tr.x), Math.round(tr.y), tr.trackType)
          : isMetro
            ? 10
            : 0;
        if (elev < 0) continue;
        const bucketS = Math.floor(tr.x + tr.y + 0.35);
        if (elev > 0) {
          pushBucket(elevatedBuckets, bucketS, { type: 'train', ref: tr, lift: 12, isMetro, depth: tr.x + tr.y + 0.2 });
        } else {
          const tile = eng.tileAt(Math.round(tr.x), Math.round(tr.y));
          const lift = tile && tile.terrain === 'water' ? 5 : 0;
          pushBucket(groundBuckets, bucketS, { type: 'train', ref: tr, lift, isMetro, depth: tr.x + tr.y + 0.08 });
        }
      }
    };
    collectTrains(eng.trains, false);
    collectTrains(eng.metros, true);

    return { groundBuckets, bridgeTrafficBuckets, elevatedRoadBuckets, elevatedBuckets };
  }

  _drawUndergroundTrains(ctx, eng, cam, H, night = 0, bpMode = 'normal', isMacroLOD = false) {
    const showVivid = bpMode === 'underground' || bpMode === 'transit';
    ctx.save();
    ctx.globalAlpha = showVivid ? 0.96 : 0.42;
    const drawList = (list, isMetro) => {
      for (const tr of list || []) {
        const elev = eng._getTrackElevation
          ? eng._getTrackElevation(Math.round(tr.x), Math.round(tr.y), tr.trackType)
          : 0;
        if (elev >= 0) continue;
        this._drawIsoTrain(ctx, eng, tr, 0, isMetro, cam, H, night, isMacroLOD);
      }
    };
    drawList(eng.trains, false);
    drawList(eng.metros, true);
    ctx.restore();
  }

  _drawHighwayVehicles(ctx, eng, cam, H, night, isMacroLOD, dimmed = false) {
    const s = cam.zoom;
    const tw = ISO_TW * s;
    const th = ISO_TH * s;
    const W = this.W;
    ctx.save();
    if (dimmed) ctx.globalAlpha = 0.45;
    for (const hw of eng.highwayCars || []) {
      const gx = hw.lane > 0 ? -1.55 : -2.15;
      const [sx, sy] = this.gridToScreen(gx, hw.pos, cam, H, W);
      if (sx < -36 || sx > W + 36 || sy < -36 || sy > H + 36) continue;
      this._drawIsoVehicle(ctx, sx, sy, tw, th, s, hw, 0, hw.dir, night, isMacroLOD);
    }
    ctx.restore();
  }

  _drawCityCar(ctx, eng, car, cam, H, tw, th, night, isMacroLOD) {
    const s = cam.zoom;
    const W = this.W;
    const rx = car.renderX ?? car.x;
    const ry = car.renderY ?? car.y;
    const [sx, sy] = this.gridToScreen(rx, ry, cam, H, W);
    if (sx < -36 || sx > W + 36 || sy < -36 || sy > H + 36) return;
    const l0 = this._getTileRoadLift(eng.tileAt(car.fromX, car.fromY));
    const l1 = this._getTileRoadLift(eng.tileAt(car.toX, car.toY));
    const lift = interpRoadLift(l0, l1, car.t || 0) * s;
    const fx = car.visDx ?? car.dx ?? (car.toX - car.fromX);
    const fy = car.visDy ?? car.dy ?? (car.toY - car.fromY);
    this._drawIsoVehicle(ctx, sx, sy - lift, tw, th, s, car, fx, fy, night, isMacroLOD);
  }

  // 2.5D 等距立体车辆渲染器（轿车 / SUV / 出租车 / 城市公交 / 厢式货车：车身、车顶、车窗玻璃、轮胎、车灯与阴影！）
  _drawIsoVehicle(ctx, cx, cy, tw, th, s, car, rawFx, rawFy, night, isMacroLOD) {
    const fLen = Math.hypot(rawFx, rawFy);
    const fx = fLen > 0.001 ? rawFx / fLen : 1;
    const fy = fLen > 0.001 ? rawFy / fLen : 0;
    const rx = -fy;
    const ry = fx;

    const proj = (u, v, z) => {
      const gx = u * fx + v * rx;
      const gy = u * fy + v * ry;
      return [cx + (gx - gy) * tw, cy + (gx + gy) * th - z];
    };

    const fillQuad = (p0, p1, p2, p3, fill, stroke = null, lw = 0.7) => {
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    };

    const kind = car.kind || (car.isBus ? 'bus' : 'sedan');
    const halfLen = kind === 'bus' ? 0.27 : kind === 'truck' ? 0.24 : kind === 'suv' ? 0.195 : 0.18;
    const halfWid = kind === 'bus' ? 0.085 : kind === 'truck' ? 0.082 : kind === 'suv' ? 0.08 : 0.075;

    // 宏观远景 LOD：保持沿道路方向精准贴合的简洁车体色块
    if (isMacroLOD) {
      const p0 = proj(-halfLen, -halfWid, 1.2 * s);
      const p1 = proj(halfLen, -halfWid, 1.2 * s);
      const p2 = proj(halfLen, halfWid, 1.2 * s);
      const p3 = proj(-halfLen, halfWid, 1.2 * s);
      fillQuad(p0, p1, p2, p3, car.color || '#3B82F6', 'rgba(15,23,42,0.45)', 0.6);
      return;
    }

    const frontVisible = fx + fy >= 0;
    const rightVisible = fx - fy >= 0;
    const visSideV = rightVisible ? halfWid : -halfWid;
    const visEndU = frontVisible ? halfLen : -halfLen;
    const outline = 'rgba(15, 23, 42, 0.58)';
    const outlineW = Math.max(0.55, 0.72 * s);

    // 辅助函数：绘制带真实等距光照的 3D 方向车厢盒
    const drawBox = (u0, u1, v0, v1, z0, z1, baseHex, topHex = null) => {
      const topCol = topHex
        ? lerpColor(topHex, '#0F172A', night * 0.32)
        : night > 0.25
          ? lerpColor(baseHex, '#0F172A', night * 0.22)
          : lerpColor(baseHex, '#FFFFFF', 0.16);
      const litFace = lerpColor(baseHex, '#0F172A', 0.1 + night * 0.35);
      const darkFace = lerpColor(baseHex, '#0F172A', 0.28 + night * 0.34);

      const uFace = frontVisible ? u1 : u0;
      const vFace = rightVisible ? v1 : v0;
      // 根据法线水平朝向分配迎光/背光面，与建筑物受光方向一致
      const uNormX = frontVisible ? fx - fy : -(fx - fy);
      const endCol = uNormX < 0 ? litFace : darkFace;
      const sideCol = uNormX < 0 ? darkFace : litFace;

      // 端面（前脸或车尾）
      fillQuad(
        proj(uFace, v0, z0),
        proj(uFace, v1, z0),
        proj(uFace, v1, z1),
        proj(uFace, v0, z1),
        endCol,
        outline,
        outlineW
      );
      // 可见侧面
      fillQuad(
        proj(u0, vFace, z0),
        proj(u1, vFace, z0),
        proj(u1, vFace, z1),
        proj(u0, vFace, z1),
        sideCol,
        outline,
        outlineW
      );
      // 顶面
      fillQuad(
        proj(u0, v0, z1),
        proj(u1, v0, z1),
        proj(u1, v1, z1),
        proj(u0, v1, z1),
        topCol,
        outline,
        outlineW
      );
    };

    // 1) 车底柔和投影阴影
    const shPad = 0.025;
    fillQuad(
      proj(-halfLen - shPad, -halfWid - shPad, 0),
      proj(halfLen + shPad, -halfWid - shPad, 0),
      proj(halfLen + shPad, halfWid + shPad, 0),
      proj(-halfLen - shPad, halfWid + shPad, 0),
      'rgba(15, 23, 42, 0.34)'
    );

    // 2) 夜间前置车灯锥光束（在车体下方道路铺开）
    if (night > 0.2) {
      const b0 = proj(halfLen, -halfWid * 0.72, 0.4 * s);
      const b1 = proj(halfLen, halfWid * 0.72, 0.4 * s);
      const b2 = proj(halfLen + 0.36, halfWid * 1.45, 0.2 * s);
      const b3 = proj(halfLen + 0.36, -halfWid * 1.45, 0.2 * s);
      fillQuad(b0, b1, b2, b3, `rgba(254, 240, 138, ${(night * 0.28).toFixed(2)})`);
    }

    // 3) 可见侧面两个深色橡胶轮胎 + 银色轮毂点
    const drawWheels = (uBack, uFront, rMul = 1) => {
      const wr = Math.max(1.0, 1.35 * s * rMul);
      for (const wu of [uBack, uFront]) {
        const [wx, wy] = proj(wu, visSideV * 1.03, 0.9 * s);
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.ellipse(wx, wy, wr * 1.05, wr * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        if (s >= 0.8) {
          ctx.fillStyle = '#CBD5E1';
          ctx.beginPath();
          ctx.arc(wx, wy, Math.max(0.45, 0.48 * s * rMul), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const bodyHex = car.color || '#3B82F6';
    const glassDay = '#7DD3FC';
    const glassDark = '#1E293B';
    const windCol = night > 0.35 ? '#334155' : '#BAE6FD';
    const sideGlassCol = night > 0.35 && kind === 'bus' ? '#FDE68A' : lerpColor(glassDark, glassDay, 0.32);

    if (kind === 'bus') {
      drawWheels(-0.16, 0.16, 1.15);
      // 下层涂装车身 + 上层全景车窗车厢
      drawBox(-halfLen, halfLen, -halfWid, halfWid, 1.0 * s, 3.8 * s, bodyHex, bodyHex);
      drawBox(-halfLen, halfLen, -halfWid, halfWid, 3.8 * s, 7.2 * s, car.secondaryColor || '#F8FAFC', car.roofColor || '#E0F2FE');

      // 全景侧面乘客玻璃窗带
      fillQuad(
        proj(-halfLen + 0.035, visSideV, 4.15 * s),
        proj(halfLen - 0.035, visSideV, 4.15 * s),
        proj(halfLen - 0.035, visSideV, 6.25 * s),
        proj(-halfLen + 0.035, visSideV, 6.25 * s),
        sideGlassCol
      );
      // 前挡风玻璃 / 后窗
      fillQuad(
        proj(visEndU, -halfWid * 0.78, 4.15 * s),
        proj(visEndU, halfWid * 0.78, 4.15 * s),
        proj(visEndU, halfWid * 0.78, 6.35 * s),
        proj(visEndU, -halfWid * 0.78, 6.35 * s),
        windCol
      );
      // 公交车顶两台白色空调机组
      if (s >= 0.72) {
        drawBox(-0.14, -0.02, -0.048, 0.048, 7.2 * s, 8.0 * s, '#CBD5E1', '#F8FAFC');
        drawBox(0.05, 0.15, -0.048, 0.048, 7.2 * s, 8.0 * s, '#CBD5E1', '#F8FAFC');
      }
      // 前脸黄色线路电子屏
      if (frontVisible && s >= 0.75) {
        fillQuad(
          proj(halfLen, -halfWid * 0.52, 6.42 * s),
          proj(halfLen, halfWid * 0.52, 6.42 * s),
          proj(halfLen, halfWid * 0.52, 6.92 * s),
          proj(halfLen, -halfWid * 0.52, 6.92 * s),
          '#FBBF24'
        );
      }
    } else if (kind === 'truck') {
      drawWheels(-0.15, 0.14, 1.12);
      const drawCargo = () => {
        drawBox(-halfLen, 0.055, -halfWid, halfWid, 1.4 * s, 7.1 * s, car.secondaryColor || '#F8FAFC', '#FFFFFF');
        // 货箱侧面物流装饰色条
        fillQuad(
          proj(-halfLen + 0.03, visSideV, 3.6 * s),
          proj(0.025, visSideV, 3.6 * s),
          proj(0.025, visSideV, 4.45 * s),
          proj(-halfLen + 0.03, visSideV, 4.45 * s),
          bodyHex
        );
      };
      const drawCab = () => {
        drawBox(0.07, halfLen, -halfWid * 0.92, halfWid * 0.92, 1.0 * s, 5.5 * s, bodyHex, bodyHex);
        // 驾驶室侧窗
        fillQuad(
          proj(0.11, visSideV * 0.92, 3.45 * s),
          proj(halfLen - 0.025, visSideV * 0.92, 3.45 * s),
          proj(halfLen - 0.025, visSideV * 0.92, 4.95 * s),
          proj(0.11, visSideV * 0.92, 4.95 * s),
          sideGlassCol
        );
        if (frontVisible) {
          fillQuad(
            proj(halfLen, -halfWid * 0.72, 3.4 * s),
            proj(halfLen, halfWid * 0.72, 3.4 * s),
            proj(halfLen, halfWid * 0.72, 4.95 * s),
            proj(halfLen, -halfWid * 0.72, 4.95 * s),
            windCol
          );
        }
      };
      // 按朝向严格决定货箱与驾驶室先后绘制次序！
      if (frontVisible) {
        drawCargo();
        drawCab();
      } else {
        drawCab();
        drawCargo();
      }
    } else {
      // 轿车 / 出租车 / SUV：明显分层的引擎盖 + 驾驶舱玻璃 + 车尾箱
      const isSuv = kind === 'suv';
      const isTaxi = kind === 'taxi';
      const bodyTopZ = (isSuv ? 3.7 : 3.3) * s;
      const cabTopZ = (isSuv ? 6.4 : 5.7) * s;
      const cabU0 = isSuv ? -0.165 : -0.115;
      const cabU1 = 0.078;
      const cabW = halfWid * 0.86;
      const cabSideV = rightVisible ? cabW : -cabW;
      const cabEndU = frontVisible ? cabU1 : cabU0;

      drawWheels(-0.11, 0.11, isSuv ? 1.08 : 0.96);
      drawBox(-halfLen, halfLen, -halfWid, halfWid, 0.95 * s, bodyTopZ, bodyHex, bodyHex);

      // 出租车侧面标志性黑白格纹条
      if (isTaxi && s >= 0.78) {
        for (let k = -2; k <= 2; k++) {
          const uA = k * 0.055 - 0.022;
          const uB = uA + 0.044;
          fillQuad(
            proj(uA, visSideV, 2.0 * s),
            proj(uB, visSideV, 2.0 * s),
            proj(uB, visSideV, 2.65 * s),
            proj(uA, visSideV, 2.65 * s),
            k % 2 === 0 ? '#0F172A' : '#F8FAFC'
          );
        }
      }

      // 上层驾驶舱与车顶
      drawBox(cabU0, cabU1, -cabW, cabW, bodyTopZ, cabTopZ, bodyHex, car.roofColor || bodyHex);

      // 侧面车窗玻璃
      fillQuad(
        proj(cabU0 + 0.022, cabSideV, bodyTopZ + 0.32 * s),
        proj(cabU1 - 0.022, cabSideV, bodyTopZ + 0.32 * s),
        proj(cabU1 - 0.022, cabSideV, cabTopZ - 0.35 * s),
        proj(cabU0 + 0.022, cabSideV, cabTopZ - 0.35 * s),
        sideGlassCol
      );
      // 前挡风 / 后挡风玻璃
      fillQuad(
        proj(cabEndU, -cabW * 0.8, bodyTopZ + 0.32 * s),
        proj(cabEndU, cabW * 0.8, bodyTopZ + 0.32 * s),
        proj(cabEndU, cabW * 0.8, cabTopZ - 0.32 * s),
        proj(cabEndU, -cabW * 0.8, cabTopZ - 0.32 * s),
        windCol
      );

      // 出租车顶灯牌（TAXI 灯箱）
      if (isTaxi) {
        drawBox(-0.024, 0.024, -0.036, 0.036, cabTopZ, cabTopZ + 1.15 * s, '#FDE047', '#FEF9C3');
      }
    }

    // 4) 前大灯（暖黄/亮白）或后刹车尾灯（遇红灯/排队制动时高亮点亮醒目红光！）
    const lightZ = (kind === 'bus' || kind === 'truck' ? 2.2 : 2.05) * s;
    const isBraking = !frontVisible && !!car.braking;
    const lightCol = frontVisible
      ? night > 0.25
        ? '#FEF08A'
        : '#FEF9C3'
      : isBraking
        ? '#FF2D20'
        : night > 0.25
          ? '#F87171'
          : '#DC2626';
    const lr = Math.max(0.75, (isBraking ? 1.25 : night > 0.25 ? 1.15 : 0.9) * s);
    for (const lv of [-halfWid * 0.6, halfWid * 0.6]) {
      const [lx, ly] = proj(visEndU, lv, lightZ);
      if (isBraking) {
        ctx.fillStyle = 'rgba(255, 45, 32, 0.42)';
        ctx.beginPath();
        ctx.arc(lx, ly, lr * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = lightCol;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawCityWalker(ctx, eng, wk, cam, H, tw, th, night) {
    const s = cam.zoom;
    const W = this.W;
    const [sx, sy] = this.gridToScreen(wk.x, wk.y, cam, H, W);
    if (sx < -16 || sx > W + 16 || sy < -20 || sy > H + 16) return;
    let lift = 0;
    if (wk.mode === 'road') {
      const l0 = this._getTileRoadLift(eng.tileAt(wk.fromX, wk.fromY));
      const l1 = this._getTileRoadLift(eng.tileAt(wk.toX, wk.toY));
      lift = interpRoadLift(l0, l1, wk.t || 0) * s;
    }
    this._drawIsoWalker(ctx, sx, sy - lift, tw, th, s, wk, night);
  }

  // 2.5D 街景与公园行人渲染器（脚底投影、交替迈步双腿、彩色外套/上衣、摆动双臂、肤色头部与发冠、可选手提袋/背包/遮阳伞！）
  _drawIsoWalker(ctx, sx, sy, tw, th, s, wk, night) {
    const h = s * (wk.heightScale || 1);
    const swing = Math.sin(wk.stride || 0);
    const bob = Math.abs(Math.cos(wk.stride || 0)) * 0.65 * h;
    const svx = ((wk.dx || 0) - (wk.dy || 0)) * tw;
    const svy = ((wk.dx || 0) + (wk.dy || 0)) * th;
    const sl = Math.hypot(svx, svy);
    const ux = sl > 0.01 ? svx / sl : 1;
    const uy = sl > 0.01 ? svy / sl : 0;

    const shirt = lerpColor(wk.color || '#3B82F6', '#0F172A', night * 0.32);
    const pants = lerpColor(wk.pantsColor || '#1E293B', '#0F172A', night * 0.3);
    const skin = lerpColor(wk.skinTone || '#FDBA74', '#0F172A', night * 0.28);
    const hair = wk.hairColor || '#0F172A';
    const outline = 'rgba(15, 23, 42, 0.58)';

    // 1) 脚底地面投影
    ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 0.35 * h, Math.max(1.2, 2.0 * h), Math.max(0.65, 1.0 * h), 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) 交替迈步双腿
    const hipY = sy - 2.65 * h - bob * 0.45;
    ctx.strokeStyle = pants;
    ctx.lineWidth = Math.max(1.0, 1.25 * h);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 0.55 * h, hipY);
    ctx.lineTo(sx - 0.55 * h + ux * swing * 1.45 * h, sy + uy * swing * 0.55 * h);
    ctx.moveTo(sx + 0.55 * h, hipY);
    ctx.lineTo(sx + 0.55 * h - ux * swing * 1.45 * h, sy - uy * swing * 0.55 * h);
    ctx.stroke();

    // 3) 可选小双肩包（画在躯干背后一侧）
    const shoulderY = sy - 5.35 * h - bob;
    if (wk.accessory === 'backpack' && s >= 0.8) {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(sx - ux * 1.05 * h, shoulderY + 1.25 * h, Math.max(0.5, 0.9 * h), Math.max(0.5, 1.25 * h), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4) 彩色上衣/风衣躯干（带清晰描边，浅灰人行道上依然一目了然！）
    ctx.fillStyle = shirt;
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(0.5, 0.65 * h);
    ctx.beginPath();
    ctx.moveTo(sx - 1.42 * h, shoulderY + 0.25 * h);
    ctx.lineTo(sx + 1.42 * h, shoulderY + 0.25 * h);
    ctx.lineTo(sx + 1.15 * h, hipY + 0.35 * h);
    ctx.lineTo(sx - 1.15 * h, hipY + 0.35 * h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5) 摆动双臂 & 手提购物袋
    if (s >= 0.72) {
      ctx.strokeStyle = shirt;
      ctx.lineWidth = Math.max(0.8, 0.95 * h);
      ctx.beginPath();
      ctx.moveTo(sx - 1.35 * h, shoulderY + 0.55 * h);
      ctx.lineTo(sx - 1.55 * h - ux * swing * 0.95 * h, hipY + 0.2 * h);
      ctx.moveTo(sx + 1.35 * h, shoulderY + 0.55 * h);
      ctx.lineTo(sx + 1.55 * h + ux * swing * 0.95 * h, hipY + 0.2 * h);
      ctx.stroke();

      if (wk.accessory === 'bag' && s >= 0.85) {
        ctx.fillStyle = '#FDE047';
        ctx.strokeStyle = outline;
        ctx.lineWidth = 0.45 * h;
        ctx.fillRect(sx + 1.25 * h, hipY - 0.1 * h, 1.25 * h, 1.4 * h);
        ctx.strokeRect(sx + 1.25 * h, hipY - 0.1 * h, 1.25 * h, 1.4 * h);
      }
    }

    // 6) 头部 + 发冠
    const headY = sy - 6.65 * h - bob;
    const headR = Math.max(1.0, 1.32 * h);
    ctx.fillStyle = skin;
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(0.45, 0.55 * h);
    ctx.beginPath();
    ctx.arc(sx, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(sx, headY - 0.15 * h, headR * 1.02, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();

    // 7) 少量路人撑彩色小遮阳伞
    if (wk.accessory === 'umbrella' && s >= 0.82) {
      const umbY = headY - 1.75 * h;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(0.55, 0.65 * h);
      ctx.beginPath();
      ctx.moveTo(sx + 0.8 * h, shoulderY + 0.8 * h);
      ctx.lineTo(sx, umbY);
      ctx.stroke();

      ctx.fillStyle = lerpColor(wk.umbrellaColor || '#F43F5E', '#0F172A', night * 0.3);
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(0.45, 0.55 * h);
      ctx.beginPath();
      ctx.arc(sx, umbY + 0.8 * h, Math.max(0.5, 2.55 * h), Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 沿三段连续轨道路网采样编组车厢坐标与切向（支持 90° 弯道、桥梁与 2 格尽头往返平滑贴合！）
  _sampleTrainCarPose(tr, sOff) {
    const fx = tr.fromX;
    const fy = tr.fromY;
    const tx = tr.toX;
    const ty = tr.toY;
    const baseDx = tx - fx;
    const baseDy = ty - fy;
    const u = (tr.t || 0) + sOff;

    if (u >= 0 && u <= 1) {
      return { x: fx + baseDx * u, y: fy + baseDy * u, dx: baseDx, dy: baseDy };
    }
    if (u > 1) {
      const rem = u - 1;
      const nx = Number.isFinite(tr.nextX) ? tr.nextX : tx + baseDx;
      const ny = Number.isFinite(tr.nextY) ? tr.nextY : ty + baseDy;
      // 尽头站即将折返时限幅在轨端内，防止车头冲出轨外
      if (nx === fx && ny === fy) {
        return { x: tx + baseDx * Math.min(0.18, rem), y: ty + baseDy * Math.min(0.18, rem), dx: baseDx, dy: baseDy };
      }
      const ndx = nx - tx;
      const ndy = ny - ty;
      return { x: tx + ndx * rem, y: ty + ndy * rem, dx: ndx || baseDx, dy: ndy || baseDy };
    }
    // u < 0：回溯至前一段轨道 (prev -> from)
    const back = -u;
    const px = Number.isFinite(tr.prevX) ? tr.prevX : fx - baseDx;
    const py = Number.isFinite(tr.prevY) ? tr.prevY : fy - baseDy;
    if ((px === fx && py === fy) || (px === tx && py === ty)) {
      return { x: fx - baseDx * Math.min(0.18, back), y: fy - baseDy * Math.min(0.18, back), dx: baseDx, dy: baseDy };
    }
    const pdx = fx - px;
    const pdy = fy - py;
    return { x: fx - pdx * back, y: fy - pdy * back, dx: pdx || baseDx, dy: pdy || baseDy };
  }

  // 2.5D 三节铰接式立体地铁/城际列车渲染器（流线驾驶舱、全景客窗、受电弓/空调机组、连接风挡、车头大灯与尾灯！）
  _drawIsoTrain(ctx, eng, tr, liftBase, isMetro, cam, H, night = 0, isMacroLOD = false) {
    const s = cam.zoom;
    const tw = ISO_TW * s;
    const th = ISO_TH * s;
    const W = this.W;
    const [chkX, chkY] = this.gridToScreen(tr.x, tr.y, cam, H, W);
    if (chkX < -70 || chkX > W + 70 || chkY < -60 || chkY > H + 60) return;

    const isSubway = isMetro || tr.livery === 'subway';
    const bodyHex = isSubway ? '#F1F5F9' : '#FFFFFF';
    const roofHex = isSubway ? '#CBD5E1' : '#E2E8F0';
    const stripeHex = isSubway ? '#06B6D4' : '#2563EB';
    const accentHex = isSubway ? '#0284C7' : '#DC2626';

    const cars = [
      { role: 'lead', pose: this._sampleTrainCarPose(tr, 0.34) },
      { role: 'mid', pose: this._sampleTrainCarPose(tr, 0.0) },
      { role: 'tail', pose: this._sampleTrainCarPose(tr, -0.34) },
    ];

    const getCarLift = (gx, gy) => {
      if (!eng) return liftBase * s;
      const elev = eng._getTrackElevation ? eng._getTrackElevation(Math.round(gx), Math.round(gy), tr.trackType) : 0;
      if (elev > 0) return 12 * s;
      const tile = eng.tileAt ? eng.tileAt(Math.round(gx), Math.round(gy)) : null;
      if (tile && tile.terrain === 'water') return 5.5 * s;
      return liftBase * s;
    };

    // 宏观远景 LOD：高辨识度 3 节发光编组带 + 车头灯，确保缩放全览时列车依然醒目清晰
    if (isMacroLOD) {
      const pLead = this.gridToScreen(cars[0].pose.x, cars[0].pose.y, cam, H, W);
      const pMid = this.gridToScreen(cars[1].pose.x, cars[1].pose.y, cam, H, W);
      const pTail = this.gridToScreen(cars[2].pose.x, cars[2].pose.y, cam, H, W);
      const l = liftBase * s;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = Math.max(4.5, 8.2 * s);
      ctx.beginPath();
      ctx.moveTo(pTail[0], pTail[1] - l - 2 * s);
      ctx.lineTo(pMid[0], pMid[1] - l - 2 * s);
      ctx.lineTo(pLead[0], pLead[1] - l - 2 * s);
      ctx.stroke();

      ctx.strokeStyle = bodyHex;
      ctx.lineWidth = Math.max(3.2, 6.2 * s);
      ctx.stroke();

      ctx.strokeStyle = stripeHex;
      ctx.lineWidth = Math.max(1.5, 2.5 * s);
      ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(pLead[0], pLead[1] - l - 2 * s, Math.max(1.4, 2.0 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // 严格按等距深度从远到近排序三节车厢，确保任意转向无遮挡错乱！
    const ordered = cars
      .map((c) => {
        const [sx, sy] = this.gridToScreen(c.pose.x, c.pose.y, cam, H, W);
        return { ...c, sx, sy: sy - getCarLift(c.pose.x, c.pose.y), depth: c.pose.x + c.pose.y };
      })
      .sort((a, b) => a.depth - b.depth);

    const fillQuad = (p0, p1, p2, p3, fill, stroke = null, lw = 0.7) => {
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    };

    const outline = 'rgba(15, 23, 42, 0.72)';
    const outlineW = Math.max(0.55, 0.78 * s);
    const halfLen = 0.155;
    const halfWid = isSubway ? 0.095 : 0.098;

    ctx.save();
    // 车厢间深色柔性风挡连接节
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = Math.max(2.6, 5.4 * s);
    ctx.lineCap = 'butt';
    const cByRole = Object.fromEntries(ordered.map((c) => [c.role, c]));
    for (const [a, b] of [
      [cByRole.tail, cByRole.mid],
      [cByRole.mid, cByRole.lead],
    ]) {
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy - 3.6 * s);
      ctx.lineTo(b.sx, b.sy - 3.6 * s);
      ctx.stroke();
    }

    for (const car of ordered) {
      const fLen = Math.hypot(car.pose.dx, car.pose.dy);
      const fx = fLen > 0.001 ? car.pose.dx / fLen : 1;
      const fy = fLen > 0.001 ? car.pose.dy / fLen : 0;
      const rx = -fy;
      const ry = fx;
      const cx = car.sx;
      const cy = car.sy;

      const proj = (u, v, z) => {
        const gx = u * fx + v * rx;
        const gy = u * fy + v * ry;
        return [cx + (gx - gy) * tw, cy + (gx + gy) * th - z];
      };

      const frontVisible = fx + fy >= 0;
      const rightVisible = fx - fy >= 0;
      const visSideV = rightVisible ? halfWid : -halfWid;
      const visEndU = frontVisible ? halfLen : -halfLen;
      const uNormX = frontVisible ? fx - fy : -(fx - fy);

      const drawBox = (u0, u1, v0, v1, z0, z1, baseHex, topHex = null) => {
        const topCol = topHex
          ? lerpColor(topHex, '#0F172A', night * 0.34)
          : lerpColor(baseHex, '#FFFFFF', 0.12);
        const litFace = lerpColor(baseHex, '#0F172A', 0.08 + night * 0.34);
        const darkFace = lerpColor(baseHex, '#0F172A', 0.24 + night * 0.36);
        const uFace = frontVisible ? u1 : u0;
        const vFace = rightVisible ? v1 : v0;
        const endCol = uNormX < 0 ? litFace : darkFace;
        const sideCol = uNormX < 0 ? darkFace : litFace;

        fillQuad(proj(uFace, v0, z0), proj(uFace, v1, z0), proj(uFace, v1, z1), proj(uFace, v0, z1), endCol, outline, outlineW);
        fillQuad(proj(u0, vFace, z0), proj(u1, vFace, z0), proj(u1, vFace, z1), proj(u0, vFace, z1), sideCol, outline, outlineW);
        fillQuad(proj(u0, v0, z1), proj(u1, v0, z1), proj(u1, v1, z1), proj(u0, v1, z1), topCol, outline, outlineW);
      };

      // 1) 车底投影 + 夜间前照灯光锥
      fillQuad(
        proj(-halfLen - 0.02, -halfWid - 0.02, 0),
        proj(halfLen + 0.02, -halfWid - 0.02, 0),
        proj(halfLen + 0.02, halfWid + 0.02, 0),
        proj(-halfLen - 0.02, halfWid + 0.02, 0),
        'rgba(12, 22, 36, 0.36)'
      );
      if (car.role === 'lead' && night > 0.18) {
        fillQuad(
          proj(halfLen, -halfWid * 0.75, 0.8 * s),
          proj(halfLen, halfWid * 0.75, 0.8 * s),
          proj(halfLen + 0.48, halfWid * 1.65, 0.2 * s),
          proj(halfLen + 0.48, -halfWid * 1.65, 0.2 * s),
          `rgba(254, 240, 138, ${(night * 0.34).toFixed(2)})`
        );
      }

      // 2) 黑色转向架底座裙板
      drawBox(-halfLen * 0.92, halfLen * 0.92, -halfWid * 0.9, halfWid * 0.9, 0.4 * s, 1.7 * s, '#1E293B', '#334155');

      // 3) 主车厢壳体
      drawBox(-halfLen, halfLen, -halfWid, halfWid, 1.7 * s, 7.2 * s, bodyHex, roofHex);

      // 4) 高对比度侧面地铁/城际涂装腰线 + 车头色带
      const bandCol = lerpColor(stripeHex, '#0F172A', night * 0.25);
      fillQuad(
        proj(-halfLen + 0.005, visSideV, 2.25 * s),
        proj(halfLen - 0.005, visSideV, 2.25 * s),
        proj(halfLen - 0.005, visSideV, 3.65 * s),
        proj(-halfLen + 0.005, visSideV, 3.65 * s),
        bandCol
      );
      // 端面涂装装饰条
      fillQuad(
        proj(visEndU, -halfWid * 0.92, 2.25 * s),
        proj(visEndU, halfWid * 0.92, 2.25 * s),
        proj(visEndU, halfWid * 0.92, 3.65 * s),
        proj(visEndU, -halfWid * 0.92, 3.65 * s),
        car.role === 'lead' || car.role === 'tail' ? accentHex : bandCol
      );

      // 5) 侧面全景乘客车窗（夜间亮起温暖明亮的地铁车厢灯火！）
      const sideWinCol = night > 0.28 ? '#FDE68A' : '#0F172A';
      const sideWinHi = night > 0.28 ? '#FEF9C3' : '#38BDF8';
      const winSegs = [
        [-0.125, -0.055],
        [-0.035, 0.035],
        [0.055, 0.125],
      ];
      for (const [wu0, wu1] of winSegs) {
        fillQuad(
          proj(wu0, visSideV, 4.15 * s),
          proj(wu1, visSideV, 4.15 * s),
          proj(wu1, visSideV, 6.2 * s),
          proj(wu0, visSideV, 6.2 * s),
          sideWinCol
        );
        if (s >= 0.7) {
          fillQuad(
            proj(wu0 + 0.008, visSideV, 5.4 * s),
            proj(wu1 - 0.008, visSideV, 5.4 * s),
            proj(wu1 - 0.008, visSideV, 6.0 * s),
            proj(wu0 + 0.008, visSideV, 6.0 * s),
            sideWinHi
          );
        }
      }

      // 6) 车顶空调机组 / 城际列车中间车厢受电弓
      if (isSubway) {
        drawBox(-0.085, 0.085, -0.055, 0.055, 7.2 * s, 8.1 * s, '#94A3B8', '#E2E8F0');
        // 车顶青色路线标识细带
        fillQuad(
          proj(-halfLen * 0.85, -0.022, 7.28 * s),
          proj(halfLen * 0.85, -0.022, 7.28 * s),
          proj(halfLen * 0.85, 0.022, 7.28 * s),
          proj(-halfLen * 0.85, 0.022, 7.28 * s),
          stripeHex
        );
      } else if (car.role === 'mid' && s >= 0.65) {
        // 电气化受电弓支架
        const [pBaseX, pBaseY] = proj(0, 0, 7.2 * s);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = Math.max(0.8, 1.15 * s);
        ctx.beginPath();
        ctx.moveTo(pBaseX - 3 * s, pBaseY);
        ctx.lineTo(pBaseX, pBaseY - 3.6 * s);
        ctx.lineTo(pBaseX + 3 * s, pBaseY);
        ctx.moveTo(pBaseX - 3.8 * s, pBaseY - 3.6 * s);
        ctx.lineTo(pBaseX + 3.8 * s, pBaseY - 3.6 * s);
        ctx.stroke();
      } else {
        drawBox(-0.07, 0.07, -0.048, 0.048, 7.2 * s, 7.9 * s, '#CBD5E1', '#F8FAFC');
      }

      // 7) 驾驶室前挡风玻璃 + 高亮前大灯 / 后红色尾灯
      if ((car.role === 'lead' && frontVisible) || (car.role === 'tail' && !frontVisible)) {
        const isHeadEnd = car.role === 'lead' && frontVisible;
        // 驾驶室宽幅前窗
        fillQuad(
          proj(visEndU, -halfWid * 0.78, 4.1 * s),
          proj(visEndU, halfWid * 0.78, 4.1 * s),
          proj(visEndU, halfWid * 0.78, 6.4 * s),
          proj(visEndU, -halfWid * 0.78, 6.4 * s),
          '#0F172A'
        );
        // 车顶线路 LED 电子牌
        fillQuad(
          proj(visEndU, -halfWid * 0.5, 6.45 * s),
          proj(visEndU, halfWid * 0.5, 6.45 * s),
          proj(visEndU, halfWid * 0.5, 6.95 * s),
          proj(visEndU, -halfWid * 0.5, 6.95 * s),
          isSubway ? '#22D3EE' : '#FBBF24'
        );
        const lCol = isHeadEnd ? '#FEF08A' : '#EF4444';
        const lr = Math.max(0.9, (night > 0.25 ? 1.55 : 1.15) * s);
        for (const lv of [-halfWid * 0.56, halfWid * 0.56]) {
          const [lx, ly] = proj(visEndU, lv, 2.55 * s);
          ctx.fillStyle = lCol;
          ctx.beginPath();
          ctx.arc(lx, ly, lr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  _drawStatusWarnings(ctx, eng, cam, H, t, vis = null) {
    const bob = Math.sin(t * 5) * 3;
    const minGx = vis ? vis.minGx : 0;
    const maxGx = vis ? vis.maxGx : MAX_GRID_SIZE - 1;
    const minGy = vis ? vis.minGy : 0;
    const maxGy = vis ? vis.maxGy : MAX_GRID_SIZE - 1;
    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const tile = eng.tileAt(gx, gy);
        const b = tile && tile.building;
        if (!b) continue;
        const def = FACILITY_MAP[b.id];
        if (!def || def.isRoad || def.isTrack || b.id === 'city_hall') continue;
        let icon = null;
        let bg = '#DC2626';
        if (!b.hasRoad && def.needsRoad) {
          icon = '🛣';
          bg = '#D97706';
        } else if (!b.powered && def.powerUse > 0) {
          icon = '⚡';
          bg = '#DC2626';
        } else if (!b.watered && def.waterUse > 0) {
          icon = '💧';
          bg = '#0284C7';
        }
        if (!icon) continue;
        const [wcx, wcy] = eng.getFootprintCenter(tile.x, tile.y, def);
        const [sx, sy] = this.gridToScreen(wcx, wcy, cam, H);
        if (sx < -24 || sx > this.W + 24 || sy < -24 || sy > H + 24) continue;
        const wy = sy - 38 * cam.zoom + bob;
        ctx.save();
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(sx, wy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 10px ${FONT}`;
        ctx.fillText(icon, sx, wy + 0.5);
        ctx.restore();
      }
    }
  }

  _drawVFX(ctx, vfx, cam, H, hidePopups = false) {
    const s = cam.zoom;
    // 蓝色建造全息光罩（视频 00:22，支持 1×1 与 2×2 大建筑全尺幅包覆）
    for (const h of vfx.holograms) {
      const p = h.t / h.dur;
      const [sx, sy] = this.gridToScreen(h.gx, h.gy, cam, H);
      const fw = h.fw || 1;
      const fh = h.fh || 1;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.72;
      isoBox(
        ctx,
        sx,
        sy,
        ISO_TW * s * fw * (0.95 + p * 0.12),
        ISO_TH * s * fh * (0.95 + p * 0.12),
        (fw > 1 ? 56 : 42) * s * (1 - p * 0.3),
        '#7DD3FC',
        '#38BDF8',
        '#0284C7'
      );
      ctx.restore();
    }
    // 金色冲天建造光柱
    for (const bm of vfx.beams) {
      const p = bm.t / bm.dur;
      const [sx, sy] = this.gridToScreen(bm.gx, bm.gy, cam, H);
      const w = (16 - p * 10) * s;
      const h = (140 + p * 60) * s;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.85;
      const g = ctx.createLinearGradient(sx, sy, sx, sy - h);
      g.addColorStop(0, bm.color);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx - w * 0.5, sy - h, w, h);
      ctx.restore();
    }
    // 地表扩散冲击环
    for (const rg of vfx.rings) {
      const p = rg.t / rg.dur;
      const [sx, sy] = this.gridToScreen(rg.gx, rg.gy, cam, H);
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 2.6 * (1 - p);
      ctx.beginPath();
      ctx.ellipse(sx, sy, ISO_TW * s * rg.maxR * p, ISO_TH * s * rg.maxR * p, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // 尘云与烟花星火（尘云采用柔和径向羽化渐变，杜绝生硬半透圆盘气泡感）
    for (const pt of vfx.particles) {
      const p = pt.t / pt.dur;
      const [sx, sy] = this.gridToScreen(pt.gx, pt.gy, cam, H);
      const px = sx + pt.ox * s;
      const py = sy + pt.oy * s;
      const fade = Math.max(0, 1 - p);
      ctx.save();
      if (pt.kind === 'dust') {
        const rad = Math.max(1.5, pt.r * s * (0.9 + p * 0.65));
        const softAlpha = fade * (1 - p * 0.32) * 0.56;
        const g = ctx.createRadialGradient(px, py, rad * 0.08, px, py, rad);
        g.addColorStop(0, `rgba(255, 253, 246, ${softAlpha.toFixed(3)})`);
        g.addColorStop(0.5, `rgba(226, 238, 248, ${(softAlpha * 0.48).toFixed(3)})`);
        g.addColorStop(1, 'rgba(226, 238, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = fade;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.6, pt.r * s * (1 - p * 0.5)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // 浮动数字文本（蓝图待确认放置期间隐藏旧扣费飘字，避免遮挡放置价格胶囊）
    if (!hidePopups) {
      for (const pop of vfx.popups) {
        const p = pop.t / pop.dur;
        const [sx, sy] = this.gridToScreen(pop.gx, pop.gy, cam, H);
        ctx.save();
        ctx.globalAlpha = p < 0.7 ? 1 : Math.max(0, (1 - p) / 0.3);
        ctx.textAlign = 'center';
        ctx.font = `900 ${pop.size}px ${FONT}`;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 3;
        ctx.strokeText(pop.text, sx + pop.ox, sy + pop.oy);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, sx + pop.ox, sy + pop.oy);
        ctx.restore();
      }
    }
  }

  _drawCoastalBirdsAndClouds(ctx, vfx, night, cam, H) {
    ctx.save();
    const dayVis = Math.max(0, 1 - night * 1.15);
    const duskMix = Math.min(1, Math.max(0, (night - 0.15) * 1.8));
    // 无缝单路径手绘立体积云（柔和地面飘影 + 平底天蓝/暮紫底影 + 立体暖金冠层高光 + 柔光银边，零圆环重叠接缝）
    for (const c of vfx.clouds) {
      const a = Math.min(0.86, Math.max(0.68, c.alpha * 6.8)) * (0.48 + 0.52 * dayVis);
      if (a <= 0.01) continue;
      const cx = (c.x / 540) * (this.W + 120) - 60;
      const cy = c.y;
      const r = c.r;

      // Feathered radial ground/sea shadow beneath each drifting 2.5D cloud (zero hard-edged oval blotches!)
      ctx.save();
      const shX = cx + r * 0.42;
      const shY = cy + r * 1.15;
      const shRx = Math.max(4, r * 1.25);
      ctx.translate(shX, shY);
      ctx.scale(1, 0.28);
      const sg = ctx.createRadialGradient(0, 0, shRx * 0.12, 0, 0, shRx);
      sg.addColorStop(0, `rgba(12, 38, 68, ${(a * 0.18).toFixed(3)})`);
      sg.addColorStop(0.58, `rgba(12, 38, 68, ${(a * 0.08).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(12, 38, 68, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, shRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - r * 1.24, cy + r * 0.24);
      ctx.quadraticCurveTo(cx - r * 1.54, cy + r * 0.06, cx - r * 1.08, cy - r * 0.14);
      ctx.quadraticCurveTo(cx - r * 0.98, cy - r * 0.56, cx - r * 0.42, cy - r * 0.46);
      ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.9, cx + r * 0.34, cy - r * 0.54);
      ctx.quadraticCurveTo(cx + r * 0.88, cy - r * 0.64, cx + r * 1.08, cy - r * 0.16);
      ctx.quadraticCurveTo(cx + r * 1.52, cy + r * 0.05, cx + r * 1.2, cy + r * 0.24);
      ctx.closePath();

      const g = ctx.createLinearGradient(cx - r * 0.18, cy - r * 0.86, cx + r * 0.1, cy + r * 0.28);
      if (duskMix > 0.35) {
        g.addColorStop(0.0, `rgba(255, 236, 184, ${(a * 0.98).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(248, 158, 134, ${(a * 0.9).toFixed(3)})`);
        g.addColorStop(1.0, `rgba(104, 92, 156, ${(a * 0.8).toFixed(3)})`);
      } else {
        g.addColorStop(0.0, `rgba(255, 253, 245, ${(a * 0.99).toFixed(3)})`);
        g.addColorStop(0.58, `rgba(240, 248, 255, ${(a * 0.91).toFixed(3)})`);
        g.addColorStop(1.0, `rgba(150, 204, 246, ${(a * 0.78).toFixed(3)})`);
      }
      ctx.shadowColor = duskMix > 0.35 ? `rgba(255, 224, 170, ${(a * 0.4).toFixed(3)})` : `rgba(255, 255, 255, ${(a * 0.42).toFixed(3)})`;
      ctx.shadowBlur = Math.max(5, r * 0.26);
      ctx.fillStyle = g;
      ctx.fill();

      // Sunlit cauliflower crown rim highlight filled directly on the seamless cloud path (zero clip-mask overhead!)
      ctx.shadowBlur = 0;
      const hi = ctx.createRadialGradient(cx + r * 0.08, cy - r * 0.62, r * 0.05, cx + r * 0.06, cy - r * 0.48, r * 0.85);
      if (duskMix > 0.35) {
        hi.addColorStop(0.0, `rgba(255, 246, 208, ${(a * 0.58).toFixed(3)})`);
        hi.addColorStop(1.0, 'rgba(255, 220, 170, 0)');
      } else {
        hi.addColorStop(0.0, `rgba(255, 254, 248, ${(a * 0.66).toFixed(3)})`);
        hi.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = hi;
      ctx.fill();
      ctx.restore();
    }
    // 海鸥严格投影于外海碧波上空（世界坐标 gy > MAX_GRID_SIZE + 1），随镜头缩放、沿航向滑翔展翼+浅灰翼背+炭黑飞羽+分叉尾羽+海面高度投影
    if (cam) {
      const birdScale = Math.max(0.68, Math.min(1.85, 0.55 + cam.zoom * 0.62));
      vfx.birds.forEach((bd, idx) => {
        const gx = 3 + (((bd.x + idx * 95) * 0.042) % 24);
        const gy = MAX_GRID_SIZE + 1.45 + (idx % 3) * 1.2 + Math.sin(bd.phase * 0.3) * 0.38;
        const [bx, by] = this.gridToScreen(gx, gy, cam, H);
        if (bx < -28 || bx > this.W + 28 || by < 64 || by > H - 16) return;
        const sz = bd.size * 1.22 * birdScale;
        const glideCycle = ((vfx.time + idx * 1.3) % 5.2) / 5.2;
        const flapEnv = glideCycle < 0.45 ? Math.sin((glideCycle / 0.45) * Math.PI) : 0;
        const flap = (Math.sin(bd.phase) * 2.9 * flapEnv - 1.35 * (1 - flapEnv * 0.5)) * birdScale;

        // 柔和偏移海面投影（凸显滑翔高度感）
        ctx.fillStyle = 'rgba(10, 44, 74, 0.16)';
        ctx.beginPath();
        ctx.ellipse(bx + 4 * birdScale, by + 13 * birdScale, sz * 0.78, sz * 0.24, 0.22, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(0.24 + Math.cos(bd.phase * 0.3) * 0.06);

        // 浅灰翼背内弧与优雅 M 形展翼白翅（暮光下同步染暖金夕色，自然融入天海色调）
        const wingBackCol = duskMix > 0.2 ? 'rgba(218, 186, 178, 0.84)' : 'rgba(203, 213, 225, 0.85)';
        const wingMainCol = duskMix > 0.2 ? 'rgba(255, 232, 206, 0.94)' : 'rgba(255, 254, 250, 0.96)';
        const bodyCol = duskMix > 0.2 ? '#FFE7CE' : '#FFFFFF';
        const tailCol = duskMix > 0.2 ? '#D9B8AE' : '#E2E8F0';
        ctx.strokeStyle = wingBackCol;
        ctx.lineWidth = Math.max(1.2, 2.3 * birdScale);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-sz * 1.18, flap + 0.5 * birdScale);
        ctx.quadraticCurveTo(-sz * 0.46, -2.2 * birdScale, 0, 0.3 * birdScale);
        ctx.quadraticCurveTo(sz * 0.46, -2.2 * birdScale, sz * 1.18, flap + 0.5 * birdScale);
        ctx.stroke();

        ctx.strokeStyle = wingMainCol;
        ctx.lineWidth = Math.max(1.0, 1.75 * birdScale);
        ctx.beginPath();
        ctx.moveTo(-sz * 1.12, flap);
        ctx.quadraticCurveTo(-sz * 0.44, -2.6 * birdScale, 0, 0);
        ctx.quadraticCurveTo(sz * 0.44, -2.6 * birdScale, sz * 1.12, flap);
        ctx.stroke();

        // 炭黑翼尖初级飞羽
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.86)';
        ctx.lineWidth = Math.max(0.85, 1.35 * birdScale);
        ctx.beginPath();
        ctx.moveTo(-sz * 0.84, flap * 0.58 - 0.55 * birdScale);
        ctx.lineTo(-sz * 1.24, flap + 0.25 * birdScale);
        ctx.moveTo(sz * 0.84, flap * 0.58 - 0.55 * birdScale);
        ctx.lineTo(sz * 1.24, flap + 0.25 * birdScale);
        ctx.stroke();

        // 轻巧尾羽 + 梭形躯体 + 暖金小喙
        ctx.fillStyle = tailCol;
        ctx.beginPath();
        ctx.moveTo(-sz * 0.25, 0.2 * birdScale);
        ctx.lineTo(-sz * 0.72, 1.05 * birdScale);
        ctx.lineTo(-sz * 0.58, -0.15 * birdScale);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, 0.1 * birdScale, sz * 0.44, sz * 0.17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(sz * 0.42, -0.05 * birdScale);
        ctx.lineTo(sz * 0.68, 0.15 * birdScale);
        ctx.lineTo(sz * 0.42, 0.3 * birdScale);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    }
    ctx.restore();
  }

  // ============ 3. 参考视频 1:1 极简悬浮顶部 HUD（左上等级星章+笑脸、中上人口/建筑双胶囊、右上三币种+菜单） ============

  _renderTopHUD(ctx, game, bpMode) {
    const eng = game.activeEngine;
    const st = eng.stats;
    const lvNum = eng.displayLevel || eng.mayorTier || 1;

    // 1) 左上：标志性玫红星芒等级圆章（对应视频 00:13「1」/ 01:21「36」）
    const lx = 34;
    const ly = 36;
    ctx.save();
    // 外层紫粉光环与进度弧
    ctx.fillStyle = 'rgba(30, 16, 48, 0.55)';
    ctx.beginPath();
    ctx.arc(lx, ly, 24, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(lx - 6, ly - 8, 2, lx, ly, 22);
    grad.addColorStop(0, '#F472B6');
    grad.addColorStop(0.6, '#C026D3');
    grad.addColorStop(1, '#7E22CE');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FCE7F3';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const nextTier = MAYOR_TIERS[eng.mayorTier];
    const progress = eng.displayLevel ? 0.78 : nextTier ? Math.min(1, st.population / Math.max(1, nextTier.popReq)) : 1;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lx, ly, 23.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 18px ${FONT}`;
    ctx.fillText(String(lvNum), lx, ly + 1);
    ctx.restore();
    if (!game.visitingShowcase) {
      this._addBtn(lx - 24, ly - 24, 48, 48, '任务', () => game.openOverlay('quests'));
    }

    // 等级章正下方：紧凑表情幸福度胶囊（仅当顾问立绘未占据左上角时展示，避免与顾问发丝重叠！）
    const advisorShowing = game.guideline.active && !game.guideline.isIntro && !game.buildPanel;
    if (!game.visitingShowcase && !advisorShowing) {
      const hVal = st.happiness;
      const emoji = hVal >= 75 ? '😊' : hVal >= 55 ? '😐' : '😡';
      const hCol = hVal >= 75 ? '#4ADE80' : hVal >= 55 ? '#FACC15' : '#FB923C';
      roundRect(ctx, 12, 66, 68, 22, 11);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fill();
      ctx.strokeStyle = `${hCol}99`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`${emoji} ${hVal}%`, 46, 77.5);
    }

    // 2) 中上：人口胶囊 + 实时 R/C/I 需求晴雨表（统一 y=15, h=32，高清易读！）
    const popText = eng.displayPopLabel || Math.round(game.displayPop).toLocaleString();
    roundRect(ctx, 68, 15, 96, 32, 9);
    ctx.fillStyle = 'rgba(20, 44, 78, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = '#7DD3FC';
    ctx.fillText('👥', 75, 31.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 13.5px ${FONT}`;
    ctx.fillText(popText, 126, 31.5, 62);

    // 实时 R/C/I 需求迷你柱状条胶囊（修长竖条 + 充裕底部留白，轻点直达法典分区规则）
    const rciX = 170;
    roundRect(ctx, rciX, 15, 84, 32, 9);
    ctx.fillStyle = 'rgba(20, 44, 78, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    const rciItems = [
      { key: 'R', lbl: '住', val: st.demand?.R ?? 50, col: '#10B981' },
      { key: 'C', lbl: '商', val: st.demand?.C ?? 45, col: '#3B82F6' },
      { key: 'I', lbl: '产', val: st.demand?.I ?? 50, col: '#F59E0B' },
    ];
    rciItems.forEach((it, idx) => {
      const bx = rciX + 12 + idx * 25;
      const pct = Math.max(0.14, Math.min(1, (it.val + 60) / 160));
      roundRect(ctx, bx, 18, 10, 14, 3);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      const bh = Math.max(3, Math.round(14 * pct));
      roundRect(ctx, bx, 18 + (14 - bh), 10, bh, 3);
      ctx.fillStyle = it.col;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 8.5px ${FONT}`;
      ctx.fillText(it.lbl, bx + 5, 40);
    });
    if (!game.visitingShowcase) {
      this._addBtn(rciX, 15, 84, 32, 'RCI需求', () => game.openRules('rci'));
    }

    // 3) 快捷工具钮（7视图切换 + 矢量昼夜图标 + 菜单）+ 右上 3 项高对比真实指标（零氪金加号）
    if (!game.visitingShowcase) {
      const curOverlay = OVERLAY_MODES.find((o) => o.id === game.overlayMode) || OVERLAY_MODES[0];
      const quickBtns = [
        { x: 260, kind: 'map', label: '视图', active: game.overlayMode !== 'normal', col: curOverlay.color, fn: () => game.cycleOverlay() },
        { x: 297, kind: 'light', label: '昼夜', active: eng.lightingMode !== 'day', col: '#FBBF24', fn: () => game.cycleLighting() },
        { x: 334, kind: 'menu', label: '菜单', active: false, col: '#7DD3FC', fn: () => game.openOverlay('menu') },
      ];
      for (const qb of quickBtns) {
        roundRect(ctx, qb.x, 15, 32, 32, 9);
        ctx.fillStyle = qb.active ? 'rgba(14, 116, 144, 0.92)' : 'rgba(15, 23, 42, 0.8)';
        ctx.fill();
        ctx.strokeStyle = qb.active ? qb.col : 'rgba(125, 211, 252, 0.44)';
        ctx.lineWidth = qb.active ? 1.6 : 1.1;
        ctx.stroke();
        const cxIcon = qb.x + 16;
        const cyIcon = 31;
        if (qb.kind === 'light') {
          ctx.save();
          if (eng.lightingMode === 'dusk') {
            ctx.fillStyle = '#FDE047';
            ctx.beginPath();
            ctx.arc(cxIcon, cyIcon, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(14, 116, 144, 0.95)';
            ctx.beginPath();
            ctx.arc(cxIcon + 3.2, cyIcon - 2.2, 5.4, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = eng.lightingMode === 'auto' ? '#38BDF8' : '#FACC15';
            ctx.beginPath();
            ctx.arc(cxIcon, cyIcon, 4.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = eng.lightingMode === 'auto' ? '#7DD3FC' : '#FDE047';
            ctx.lineWidth = 1.6;
            for (let i = 0; i < 8; i++) {
              const a = (Math.PI * 2 * i) / 8;
              ctx.beginPath();
              ctx.moveTo(cxIcon + Math.cos(a) * 6.2, cyIcon + Math.sin(a) * 6.2);
              ctx.lineTo(cxIcon + Math.cos(a) * 8.6, cyIcon + Math.sin(a) * 8.6);
              ctx.stroke();
            }
          }
          ctx.restore();
        } else {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `800 14px ${FONT}`;
          ctx.fillText(qb.kind === 'map' ? '🗺' : '☰', cxIcon, cyIcon + 0.5);
        }
        this._addBtn(qb.x, 15, 32, 32, qb.label, qb.fn);
      }

      // 若开启数据视图，在 x=88 展示无遮挡视图条 + 色阶图例条（彻底避开左上 😊 幸福胶囊 x=12..80！）
      if (game.overlayMode !== 'normal') {
        const bx = 88;
        const bw = 212;
        roundRect(ctx, bx, 52, bw, 22, 11);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fill();
        ctx.strokeStyle = curOverlay.color;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillStyle = curOverlay.color;
        ctx.font = `800 10.5px ${FONT}`;
        ctx.fillText(`🗺 ${curOverlay.name}数据视图`, bx + 10, 63.5);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `700 10px ${FONT}`;
        ctx.fillText('回实景 ✕', bx + bw - 10, 63.5);
        this._addBtn(bx, 52, bw, 22, '退出视图', () => {
          game.overlayMode = 'normal';
          game.sound.playClick();
        });

        // 色阶图例条
        const legends = {
          landvalue: [
            ['#64748B', '普通'],
            ['#38BDF8', '优质'],
            ['#34D399', '高价'],
            ['#FACC15', '黄金'],
          ],
          pollution: [
            ['#22C55E', '绿肺'],
            ['#10B981', '洁净'],
            ['#F59E0B', '轻污'],
            ['#EF4444', '重污'],
          ],
          services: [
            ['#EF4444', '缺口'],
            ['#FACC15', '基础'],
            ['#38BDF8', '良好'],
            ['#22C55E', '满配'],
          ],
          happiness: [
            ['#EF4444', '低迷'],
            ['#FACC15', '一般'],
            ['#84CC16', '满意'],
            ['#22C55E', '极佳'],
          ],
          power: [
            ['#EAB308', '电站'],
            ['#FACC15', '通电'],
            ['#EF4444', '缺电'],
          ],
          water: [
            ['#0284C7', '水厂'],
            ['#38BDF8', '供水'],
            ['#F97316', '缺水'],
          ],
          blueprint: [
            ['#10B981', '生活'],
            ['#0EA5E9', '轨交'],
            ['#A855F7', '科创'],
            ['#F59E0B', '海滨'],
          ],
        };
        const lg = legends[game.overlayMode];
        if (lg) {
          roundRect(ctx, bx, 77, bw, 20, 10);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
          const stepW = (bw - 16) / lg.length;
          lg.forEach(([col, txt], idx) => {
            const sx = bx + 12 + idx * stepW;
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(sx, 87, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.textAlign = 'left';
            ctx.fillStyle = '#E2E8F0';
            ctx.font = `700 9.5px ${FONT}`;
            ctx.fillText(txt, sx + 7, 87.5);
          });
        }
      }

      const cashDisplay =
        Math.abs(game.displayCash) >= 10000
          ? `${(game.displayCash / 10000).toFixed(1)}万`
          : `$${Math.round(game.displayCash).toLocaleString()}`;
      const scholar = eng.getScholarInfo();
      const deficit = eng.cash < 0;

      const resPills = [
        {
          y: 14,
          icon: deficit ? '⚠' : '🪙',
          val: cashDisplay,
          stroke: deficit ? '#EF4444' : 'rgba(250, 204, 21, 0.58)',
          btnLabel: '市政',
          onClick: () => game.openOverlay('policy'),
        },
        {
          y: 44,
          icon: '📚',
          val: `百科 ${scholar.unlocked}/${scholar.total}`,
          stroke: 'rgba(196, 181, 253, 0.62)',
          btnLabel: '百科',
          onClick: () => game.openAlmanac(null, 'cards'),
        },
        {
          y: 74,
          icon: '📖',
          val: `${st.cityGrade || 'B'}级 · 法典`,
          stroke: st.cityGradeColor || '#38BDF8',
          btnLabel: '法典',
          onClick: () => game.openRules('core'),
        },
      ];
      for (const rp of resPills) {
        const px = LOGICAL_W - 108;
        const pw = 98;
        roundRect(ctx, px, rp.y, pw, 25, 12.5);
        ctx.fillStyle = deficit && rp.btnLabel === '市政' ? 'rgba(127, 29, 29, 0.9)' : 'rgba(15, 23, 42, 0.84)';
        ctx.fill();
        ctx.strokeStyle = rp.stroke;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = `700 12px ${FONT}`;
        ctx.fillText(rp.icon, px + 7, rp.y + 13);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(rp.val, px + pw - 8, rp.y + 13, pw - 26);

        this._addBtn(px, rp.y, pw, 25, rp.btnLabel, rp.onClick);
      }

      // 移动端 2.5D / 3D 模式切换与视角旋转微缩胶囊
      if (game.scene3d && game.scene3d.ready) {
        this._render3DControlBar(ctx, game, LOGICAL_W - 114, 104, 104, 24, true);
      }
    }

    // 4) 电力/供水蓝图模式：中央悬浮深蓝供需条
    if ((bpMode === 'power' || bpMode === 'water') && !game.visitingShowcase) {
      this._renderUtilitySupplyBar(ctx, game, eng, bpMode, 164);
    }
  }

  // ============ 3.5 宽屏天际线式管理 HUD（左上信息视图+工具条、右上可交互战术小地图、底部全宽管理栏+模块化工具抽屉） ============

  _renderLandscapeTopAndMinimap(ctx, game, H, bpMode) {
    const W = this.W;
    const eng = game.activeEngine;

    // 1) 左上角：圆形 i 信息视图按钮 + 紧凑顶部快捷管理栏
    const ix = 14;
    const iy = 12;
    const infoActive = game.infoPanelOpen || game.overlayMode !== 'normal';
    ctx.save();
    ctx.fillStyle = infoActive ? '#0EA5E9' : 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.arc(ix + 18, iy + 18, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = infoActive ? '#E0F2FE' : 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = infoActive ? 2.2 : 1.4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 17px Georgia, serif`;
    ctx.fillText('i', ix + 18, iy + 19);
    ctx.restore();
    this._addBtn(ix, iy, 36, 36, '信息视图', () => game.toggleInfoPanel());

    if (!game.visitingShowcase) {
      const hasClaimableQuest = eng.getQuestStates().some((q) => q.canClaim);
      const quickBar = [
        { label: '🗺 全览', id: '全览', accent: true, fn: () => game.fitCity() },
        { label: '⚔ 征伐', id: '征伐', accent: true, fn: () => game.openWarRoom('expedition') },
        { label: '🏛 市政', id: '市政', fn: () => game.openOverlay('policy') },
        { label: '📋 任务', id: '任务', badge: hasClaimableQuest, fn: () => game.openOverlay('quests') },
        { label: '📖 法典', id: '法典', fn: () => game.openRules('core') },
        { label: '📚 百科', id: '百科', fn: () => game.openAlmanac(null, 'cards') },
        { label: '📐 蓝图', id: '蓝图指南', fn: () => game.openBlueprintGuide() },
        { label: '🌆 示范城', id: '示范城', fn: () => game.promptShowcaseVisit() },
        { label: '📱 竖屏', id: '切换横竖屏', fn: () => game.toggleViewMode() },
        { label: '☰ 菜单', id: '菜单', fn: () => game.openOverlay('menu') },
      ];
      ctx.save();
      ctx.font = `700 11px ${FONT}`;
      const maxQx = W - 186;
      const items = [];
      let totalW = 8;
      for (const qb of quickBar) {
        const qw = Math.max(56, Math.ceil(ctx.measureText(qb.label).width + 18));
        if (58 + totalW + qw > maxQx) break;
        items.push({ ...qb, qw });
        totalW += qw + 2;
      }
      if (items.length) {
        const barX = 58;
        const barY = 13;
        const barH = 34;
        const barW = totalW + 4;
        // 柔和玻璃阴影 + 统一磨砂暗色悬浮工具栏
        ctx.fillStyle = 'rgba(2, 6, 23, 0.32)';
        roundRect(ctx, barX, barY + 3, barW, barH, 12);
        ctx.fill();

        const tbG = ctx.createLinearGradient(barX, barY, barX, barY + barH);
        tbG.addColorStop(0, 'rgba(22, 34, 56, 0.92)');
        tbG.addColorStop(1, 'rgba(13, 21, 38, 0.94)');
        roundRect(ctx, barX, barY, barW, barH, 12);
        ctx.fillStyle = tbG;
        ctx.fill();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.38)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // 顶部柔和玻璃高光细线
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        roundRect(ctx, barX + 10, barY + 1, barW - 20, 1.5, 1);
        ctx.fill();

        let qx = barX + 5;
        items.forEach((qb, idx) => {
          if (qb.accent) {
            roundRect(ctx, qx, barY + 4, qb.qw, barH - 8, 8);
            ctx.fillStyle = 'rgba(14, 165, 233, 0.28)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          ctx.textAlign = 'center';
          ctx.fillStyle = qb.accent ? '#E0F2FE' : '#F1F5F9';
          ctx.font = `700 11px ${FONT}`;
          ctx.fillText(qb.label, qx + qb.qw / 2, barY + barH / 2 + 0.5);

          if (qb.badge) {
            ctx.fillStyle = '#4ADE80';
            ctx.beginPath();
            ctx.arc(qx + qb.qw - 7, barY + 8, 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#064E3B';
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          if (idx < items.length - 1 && !qb.accent) {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
            ctx.fillRect(qx + qb.qw + 0.5, barY + 8, 1, barH - 16);
          }

          this._addBtn(qx, barY + 2, qb.qw, barH - 4, qb.id, qb.fn);
          qx += qb.qw + 2;
        });
      }
      ctx.restore();
    }

    // 2) 右上角：可点击/拖拽 48×48 交互式战术小地图 + 下方紧凑 3D 视角控制栏
    if (game.minimapVisible) {
      this._renderMinimap(ctx, game, W - 170, 12, 156, 134);
    }
    if (game.scene3d && game.scene3d.ready) {
      const barY = game.minimapVisible ? 152 : 14;
      this._render3DControlBar(ctx, game, W - 170, barY, 156, 26, false);
    }

    // 3) 电力/供水蓝图模式：顶部居中供需条
    if ((bpMode === 'power' || bpMode === 'water') && !game.visitingShowcase) {
      this._renderUtilitySupplyBar(ctx, game, eng, bpMode, 76);
    }
  }

  _renderInfoViewPanel(ctx, game, H) {
    const eng = game.activeEngine;
    const st = eng.stats;
    const px = 14;
    const py = 56;
    const pw = 210;
    const ph = Math.min(416, H - 122);

    ctx.save();
    roundRect(ctx, px, py, pw, ph, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7DD3FC';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText('🗺 信息视图 · INFO', px + 12, py + 19, pw - 54);
    this._drawCloseBtn(ctx, px + pw - 36, py + 5, () => {
      game.infoPanelOpen = false;
      game.overlayMode = 'normal';
      game.sound.playClick();
    });

    // 8 大视图按钮（2列 × 4行）
    const bw = Math.floor((pw - 30) / 2);
    OVERLAY_MODES.forEach((ov, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = px + 10 + col * (bw + 8);
      const by = py + 36 + row * 30;
      const active = game.overlayMode === ov.id;
      roundRect(ctx, bx, by, bw, 24, 7);
      ctx.fillStyle = active ? '#0284C7' : 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.strokeStyle = active ? '#E0F2FE' : `${ov.color}66`;
      ctx.lineWidth = active ? 1.5 : 1;
      ctx.stroke();
      ctx.fillStyle = ov.color;
      ctx.beginPath();
      ctx.arc(bx + 10, by + 12, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(ov.name, bx + 18, by + 12.5, bw - 22);
      this._addBtn(bx, by, bw, 24, `视图:${ov.short}`, () => game.setOverlayMode(ov.id));
    });

    // 实时宏观基建与轨交遥测条
    const statY = py + 206;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.beginPath();
    ctx.moveTo(px + 10, statY - 8);
    ctx.lineTo(px + pw - 10, statY - 8);
    ctx.stroke();

    const rows = [
      { lbl: '⚡ 供电', val: `${st.powerSupply}/${st.powerDemand}`, ratio: st.powerDemand > 0 ? Math.min(1, st.powerSupply / Math.max(1, st.powerDemand)) : 1, col: '#FACC15' },
      { lbl: '💧 供水', val: `${st.waterSupply}/${st.waterDemand}`, ratio: st.waterDemand > 0 ? Math.min(1, st.waterSupply / Math.max(1, st.waterDemand)) : 1, col: '#38BDF8' },
      { lbl: '🚦 通行', val: `${st.trafficScore}%`, ratio: (st.trafficScore || 80) / 100, col: '#34D399' },
      { lbl: '🚆 客流', val: `${st.transitRidership || 0}人 · 轨${(st.railTiles || 0) + (st.metroTiles || 0)}`, ratio: Math.min(1, ((st.railTiles || 0) + (st.metroTiles || 0)) / 24), col: '#06B6D4' },
      { lbl: '🗺 版图', val: `${st.unlockedSectors}/${st.totalSectors}区 (${st.unlockedTiles}格)`, ratio: st.unlockedSectors / st.totalSectors, col: '#A78BFA' },
    ];
    rows.forEach((r, i) => {
      const ry = statY + i * 32;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 10px ${FONT}`;
      ctx.fillText(r.lbl, px + 12, ry + 5);
      ctx.textAlign = 'right';
      ctx.fillStyle = r.col;
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText(r.val, px + pw - 12, ry + 5);
      roundRect(ctx, px + 12, ry + 14, pw - 24, 7, 3.5);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      roundRect(ctx, px + 12, ry + 14, Math.max(8, Math.round((pw - 24) * Math.max(0.06, r.ratio))), 7, 3.5);
      ctx.fillStyle = r.col;
      ctx.fill();
    });
    ctx.restore();
  }

  // 右上角交互式 48×48 菱形战术小地图（点击/拖拽秒飞全图 + 相机视口框 + 缩放/全览钮）
  // 2.5D / 3D 分段视图切换器 + 3D 模式下 360° 轨道旋转与俯仰倾角控制栏
  _render3DControlBar(ctx, game, x, y, w, h, compact = false) {
    const is3d = game.renderMode === '3d';
    const drawStrip = (sx, sy, sw, sh, btns, highlightBorder) => {
      ctx.save();
      roundRect(ctx, sx, sy, sw, sh, 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();
      ctx.strokeStyle = highlightBorder ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      const totalFlex = btns.reduce((s, b) => s + b.flex, 0);
      const pad = 3;
      const gap = 3;
      const availW = sw - pad * 2 - gap * (btns.length - 1);
      let bx = sx + pad;
      for (const b of btns) {
        const bw = (availW * b.flex) / totalFlex;
        roundRect(ctx, bx, sy + 3, bw, sh - 6, 7);
        ctx.fillStyle = b.active ? 'rgba(14, 165, 233, 0.38)' : 'rgba(30, 41, 59, 0.9)';
        ctx.fill();
        if (b.active) {
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = b.active ? '#E0F2FE' : '#CBD5E1';
        ctx.font = `800 ${compact ? 10 : 10.5}px ${FONT}`;
        ctx.fillText(b.txt, bx + bw / 2, sy + sh / 2 + 0.5);
        this._addBtn(bx, sy + 2, bw, sh - 4, b.id, b.fn);
        bx += bw + gap;
      }
      ctx.restore();
    };

    // Row 1: 清晰的 2.5D | 3D 分段切换（原版 2.5D 与 3D 立体随时一键互切）
    drawStrip(
      x,
      y,
      w,
      h,
      [
        {
          txt: compact ? '2.5D' : '🗺 2.5D',
          id: '切换2.5D',
          flex: 1,
          active: !is3d,
          fn: () => {
            game.sound.playClick();
            game.setRenderMode('2d', { persist: true, silent: false });
          },
        },
        {
          txt: compact ? '3D' : '🧊 3D',
          id: '切换3D',
          flex: 1,
          active: is3d,
          fn: () => {
            game.sound.playClick();
            game.setRenderMode('3d', { persist: true, silent: false });
          },
        },
      ],
      is3d
    );

    // Row 2: 仅在 3D 视图下展开 360° 轨道旋转与俯仰倾角工具条
    if (is3d) {
      const subH = compact ? 22 : 24;
      drawStrip(
        x,
        y + h + 4,
        w,
        subH,
        [
          { txt: compact ? '⟲' : '⟲ 左旋', id: '左旋视角', flex: 1, active: false, fn: () => game.rotateCamera90(-1) },
          { txt: compact ? '⟳' : '⟳ 右旋', id: '右旋视角', flex: 1, active: false, fn: () => game.rotateCamera90(1) },
          { txt: compact ? '📐' : '📐 倾角', id: '切换倾角', flex: 1, active: false, fn: () => game.cycleCameraTilt() },
        ],
        true
      );
    }
  }

  _renderMinimap(ctx, game, x, y, w, h) {
    const eng = game.activeEngine;
    const st = eng.stats;
    ctx.save();
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // 标题行
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7DD3FC';
    ctx.font = `800 10px ${FONT}`;
    ctx.fillText('🗺 战术地图', x + 10, y + 13);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `700 9.5px ${FONT}`;
    ctx.fillText(`${st.unlockedSectors}/${st.totalSectors}区`, x + w - 10, y + 13);

    // 菱形小地图绘图区
    const mapX = x + 6;
    const mapY = y + 23;
    const mapW = w - 12;
    const mapH = h - 50;
    const cx = mapX + mapW * 0.5;
    const cy = mapY + mapH * 0.5;
    const tw = (mapW * 0.46) / MAX_GRID_SIZE;
    const th = (mapH * 0.46) / MAX_GRID_SIZE;
    const toMini = (gx, gy) => [cx + (gx - gy) * tw, cy + (gx + gy - (MAX_GRID_SIZE - 1)) * th];

    // 菱形外框底色
    const pTop = toMini(0, 0);
    const pRight = toMini(MAX_GRID_SIZE - 1, 0);
    const pBot = toMini(MAX_GRID_SIZE - 1, MAX_GRID_SIZE - 1);
    const pLeft = toMini(0, MAX_GRID_SIZE - 1);
    ctx.beginPath();
    ctx.moveTo(pTop[0], pTop[1]);
    ctx.lineTo(pRight[0], pRight[1]);
    ctx.lineTo(pBot[0], pBot[1]);
    ctx.lineTo(pLeft[0], pLeft[1]);
    ctx.closePath();
    ctx.fillStyle = '#1E3A2F';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 48×48 地形、行政区与核心设施微缩采样点阵
    const waterMeta = this._getWaterMeta(eng);
    const dotW = Math.max(1.8, tw * 2.1);
    const dotH = Math.max(1.3, th * 2.1);
    for (let gy = 0; gy < MAX_GRID_SIZE; gy += 1) {
      for (let gx = 0; gx < MAX_GRID_SIZE; gx += 1) {
        const tile = eng.tileAt(gx, gy);
        let col = null;
        const tileOverlays = getTrackOverlays(tile);
        if (tileOverlays.length) {
          col = tileOverlays.some((ov) => FACILITY_MAP[ov.id]?.trackType === 'metro') ? '#22D3EE' : '#93C5FD';
        } else if (tile.building || tile.occupiedBy) {
          const rTile = tile.building ? tile : eng.resolveBuildingTile(gx, gy);
          const def = rTile && rTile.building ? FACILITY_MAP[rTile.building.id] : null;
          if (def?.isTrack) col = def.trackType === 'metro' ? '#22D3EE' : '#93C5FD';
          else if (def?.isHighway) col = '#F97316';
          else if (def?.isRoad) col = '#CBD5E1';
          else if (def?.zone === 'R') col = '#22C55E';
          else if (def?.zone === 'C') col = '#3B82F6';
          else if (def?.zone === 'I') col = '#F59E0B';
          else if (def?.id === 'lake_park') col = '#2DD4BF';
          else if (def?.id === 'lake_palace') col = '#38BDF8';
          else if (def?.id === 'ocean_resort') col = '#0EA5E9';
          else if (def?.id === 'river_resort') col = '#14B8A6';
          else if (def?.id === 'forest_resort') col = '#16A34A';
          else col = '#E879F9';
        } else if (tile.terrain === 'water') {
          const wm = waterMeta[tile.idx];
          if (wm?.kind === 'river') {
            col = tile.unlocked ? '#2DD4BF' : '#0F766E';
          } else if (wm?.kind === 'lagoon') {
            col = tile.unlocked ? '#5EEAD4' : '#115E59';
          } else {
            const d = wm ? wm.depth : 0;
            col = tile.unlocked
              ? d === 0
                ? '#38BDF8'
                : d === 1
                  ? '#0284C7'
                  : '#0369A1'
              : d === 0
                ? '#0E628D'
                : d === 1
                  ? '#0A4A72'
                  : '#073558';
          }
        } else if (tile.unlocked) {
          col = tile.terrain === 'sand' ? '#D6B97A' : '#4D8B3A';
        } else if (tile.terrain === 'hill') {
          col = '#1F4231';
        }
        if (!col) continue;
        const [mx, my] = toMini(gx, gy);
        ctx.fillStyle = col;
        ctx.fillRect(mx - dotW * 0.5, my - dotH * 0.5, dotW, dotH);
      }
    }

    // 6×6 行政区格线
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 0.6;
    for (let k = 1; k < 6; k++) {
      const g = k * SECTOR_SIZE - 0.5;
      const a1 = toMini(g, 0);
      const b1 = toMini(g, MAX_GRID_SIZE - 1);
      ctx.beginPath();
      ctx.moveTo(a1[0], a1[1]);
      ctx.lineTo(b1[0], b1[1]);
      ctx.stroke();
      const a2 = toMini(0, g);
      const b2 = toMini(MAX_GRID_SIZE - 1, g);
      ctx.beginPath();
      ctx.moveTo(a2[0], a2[1]);
      ctx.lineTo(b2[0], b2[1]);
      ctx.stroke();
    }

    // 在小地图上实时闪烁奔跑中的地铁与城际列车光点
    for (const tr of eng.trains || []) {
      const [tx, ty] = toMini(tr.x, tr.y);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(tx, ty, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const mt of eng.metros || []) {
      const [tx, ty] = toMini(mt.x, mt.y);
      ctx.fillStyle = '#22D3EE';
      ctx.beginPath();
      ctx.arc(tx, ty, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 当前主镜头视野框投影到小地图
    const camCenter = this.screenToGridFloat(this.W * 0.5, this.H * 0.46, game.camera, this.H, this.W);
    const tl = this.screenToGridFloat(0, 0, game.camera, this.H, this.W);
    const br = this.screenToGridFloat(this.W, this.H, game.camera, this.H, this.W);
    const [vcx, vcy] = toMini(
      Math.max(0, Math.min(MAX_GRID_SIZE - 1, camCenter.x)),
      Math.max(0, Math.min(MAX_GRID_SIZE - 1, camCenter.y))
    );
    const [p1x, p1y] = toMini(tl.x, tl.y);
    const [p2x, p2y] = toMini(br.x, br.y);
    const vw = Math.max(12, Math.min(mapW - 8, Math.abs(p2x - p1x) * 0.72));
    const vh = Math.max(8, Math.min(mapH - 8, Math.abs(p2y - p1y) * 0.72));
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(vcx - vw * 0.5, vcy - vh * 0.5, vw, vh);

    // 记录小地图交互点击区
    this.minimapRect = { x: mapX, y: mapY, w: mapW, h: mapH, cx, cy, tw, th };

    // 底部 3 枚微缩导航按钮：－ | 全览 | ＋
    const bY = y + h - 24;
    const bW = Math.floor((w - 22) / 3);
    const navs = [
      { txt: '－', id: '缩小', fn: () => game.zoomBy(-0.18) },
      { txt: '全览', id: '小地图全览', fn: () => game.fitCity() },
      { txt: '＋', id: '放大', fn: () => game.zoomBy(0.18) },
    ];
    navs.forEach((nv, i) => {
      const bx = x + 7 + i * (bW + 4);
      roundRect(ctx, bx, bY, bW, 19, 6);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E0F2FE';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText(nv.txt, bx + bW / 2, bY + 10);
      this._addBtn(bx, bY, bW, 19, nv.id, nv.fn);
    });
    ctx.restore();
  }

  // 天际线2风格全宽底部深色玻璃管理栏（左侧人口/幸福/财政/RCI竖条 + 中央10类横向建造坞 + 右侧速度与昼夜控制）
  _renderLandscapeBottomBar(ctx, game, H) {
    const W = this.W;
    const eng = game.engine;
    const st = eng.stats;
    const barH = 54;
    const barY = H - barH - 8;
    const barX = 10;
    const barW = W - 20;

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
    roundRect(ctx, barX, barY + 3, barW, barH, 14);
    ctx.fill();

    const dockG = ctx.createLinearGradient(barX, barY, barX, barY + barH);
    dockG.addColorStop(0, 'rgba(20, 31, 52, 0.94)');
    dockG.addColorStop(1, 'rgba(11, 18, 33, 0.96)');
    roundRect(ctx, barX, barY, barW, barH, 14);
    ctx.fillStyle = dockG;
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // 顶部柔和玻璃高光条
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    roundRect(ctx, barX + 14, barY + 1, barW - 28, 1.5, 1);
    ctx.fill();

    // ---- 1) 左侧城市遥测区（等级 + 人口 + 幸福 + 资金/净收 + 竖向 R/C/I 需求条）----
    const lvNum = eng.displayLevel || eng.mayorTier || 1;
    const lx = barX + 24;
    const ly = barY + barH / 2;
    const grad = ctx.createRadialGradient(lx - 4, ly - 4, 2, lx, ly, 18);
    grad.addColorStop(0, '#F472B6');
    grad.addColorStop(1, '#7E22CE');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FCE7F3';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 13px ${FONT}`;
    ctx.fillText(`L${lvNum}`, lx, ly + 0.5);
    this._addBtn(lx - 18, ly - 18, 36, 36, '任务', () => game.openOverlay('quests'));

    // 人口 & 幸福
    const tx1 = barX + 48;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 12.5px ${FONT}`;
    ctx.fillText(`👥 ${Math.round(game.displayPop).toLocaleString()}`, tx1, barY + 17);
    const hVal = st.happiness;
    const emoji = hVal >= 75 ? '😊' : hVal >= 55 ? '😐' : '😡';
    ctx.fillStyle = hVal >= 75 ? '#4ADE80' : hVal >= 55 ? '#FACC15' : '#FB923C';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText(`${emoji} ${hVal}%`, tx1, barY + 37);

    // 资金 & 日净收支
    const tx2 = tx1 + 78;
    const cashTxt = `$${Math.round(game.displayCash).toLocaleString()}`;
    ctx.fillStyle = eng.cash < 0 ? '#F87171' : '#FDE047';
    ctx.font = `800 12.5px ${FONT}`;
    ctx.fillText(`🪙 ${cashTxt}`, tx2, barY + 17, 94);
    const net = st.netIncome || 0;
    ctx.fillStyle = net >= 0 ? '#4ADE80' : '#F87171';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(`${net >= 0 ? '+' : '-'}$${Math.abs(net)}/日`, tx2, barY + 37);
    this._addBtn(tx2 - 4, barY + 4, 96, barH - 8, '财政状态', () => game.openOverlay('policy'));

    // 标志性竖向 R / C / I 需求条
    const rciX = tx2 + 94;
    const rciBars = [
      { lbl: 'R', val: st.demand?.R ?? 50, col: '#10B981' },
      { lbl: 'C', val: st.demand?.C ?? 45, col: '#3B82F6' },
      { lbl: 'I', val: st.demand?.I ?? 50, col: '#F59E0B' },
    ];
    rciBars.forEach((rb, idx) => {
      const bx = rciX + idx * 14;
      const pct = Math.max(0.14, Math.min(1, (rb.val + 60) / 160));
      roundRect(ctx, bx, barY + 9, 10, 26, 3);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
      ctx.fill();
      const bh = Math.max(4, Math.round(26 * pct));
      roundRect(ctx, bx, barY + 9 + (26 - bh), 10, bh, 3);
      ctx.fillStyle = rb.col;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `800 8.5px ${FONT}`;
      ctx.fillText(rb.lbl, bx + 5, barY + 44);
    });
    this._addBtn(rciX - 2, barY + 4, 44, barH - 8, 'RCI需求', () => game.openRules('rci'));

    // ---- 2) 中央 10 大类建造与管理坞（道路/轨交/分区/电力/水源/服务/文娱/地标/扩地/拆除）----
    const dockItems = [
      { id: 'road', icon: '🛣', name: '道路', btnLabel: '道路按钮', fn: () => (game.buildPanel === 'road' ? game.closeBuildPanel() : game.openBuildPanel('road', 'road')) },
      { id: 'transit', icon: '🚆', name: '轨交', btnLabel: '轨交按钮', fn: () => (game.buildPanel === 'transit' ? game.closeBuildPanel() : game.openBuildPanel('transit', 'rail_track')) },
      { id: 'zones', icon: '🏘', name: '分区', btnLabel: '住宅按钮', fn: () => (game.buildPanel === 'zones' ? game.closeBuildPanel() : game.openBuildPanel('zones', 'residential')) },
      { id: 'power', icon: '⚡', name: '电力', btnLabel: '资源:电力', fn: () => (game.buildPanel === 'power' ? game.closeBuildPanel() : game.openBuildPanel('power', 'wind_turbine')) },
      { id: 'water', icon: '💧', name: '水源', btnLabel: '资源:水源', fn: () => (game.buildPanel === 'water' ? game.closeBuildPanel() : game.openBuildPanel('water', 'water_tower')) },
      { id: 'services', icon: '🏥', name: '服务', btnLabel: '分类:公共服务', fn: () => (game.buildPanel === 'services' ? game.closeBuildPanel() : game.openBuildPanel('services')) },
      { id: 'leisure', icon: '🌳', name: '文娱', btnLabel: '分类:公园文娱', fn: () => (game.buildPanel === 'leisure' ? game.closeBuildPanel() : game.openBuildPanel('leisure')) },
      { id: 'landmarks', icon: '🗼', name: '地标', btnLabel: '分类:城市地标', fn: () => (game.buildPanel === 'landmarks' ? game.closeBuildPanel() : game.openBuildPanel('landmarks')) },
      { id: 'military', icon: '⚔', name: '军政', btnLabel: '分类:军政城防', fn: () => (game.buildPanel === 'military' ? game.closeBuildPanel() : game.openBuildPanel('military')) },
      { id: 'expand', icon: '🗺', name: '扩地', btnLabel: '分类:扩建领土', fn: () => (game.buildPanel === 'expand' ? game.closeBuildPanel() : game.openExpandMode()) },
      { id: 'bulldoze', icon: '🚜', name: '拆除', btnLabel: '分类:拆除模式', fn: () => (game.buildPanel === 'bulldoze' ? game.closeBuildPanel() : game.openBuildPanel('bulldoze')) },
    ];

    const leftEnd = rciX + 50;
    const rightStart = barX + barW - 186;
    const dockAvail = Math.max(260, rightStart - leftEnd - 12);
    const gap = dockAvail > 500 ? 6 : 4;
    const btnW = Math.min(52, Math.floor((dockAvail - gap * (dockItems.length - 1)) / dockItems.length));
    const totalDockW = dockItems.length * btnW + (dockItems.length - 1) * gap;
    const dockStartX = leftEnd + Math.floor((dockAvail - totalDockW) / 2);

    dockItems.forEach((it, idx) => {
      const bx = dockStartX + idx * (btnW + gap);
      const by = barY + 6;
      const bh = barH - 12;
      const active = game.buildPanel === it.id;
      roundRect(ctx, bx, by, btnW, bh, 9);
      ctx.fillStyle = active
        ? it.id === 'bulldoze'
          ? 'rgba(220, 38, 38, 0.92)'
          : 'rgba(14, 165, 233, 0.9)'
        : 'rgba(30, 41, 59, 0.88)';
      ctx.fill();
      ctx.strokeStyle = active ? '#E0F2FE' : 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = active ? 1.6 : 1;
      ctx.stroke();
      if (active) {
        roundRect(ctx, bx + 8, by + 1.5, btnW - 16, 2.4, 1.2);
        ctx.fillStyle = it.id === 'bulldoze' ? '#FCA5A5' : '#BAE6FD';
        ctx.fill();
      }

      ctx.textAlign = 'center';
      ctx.font = `700 ${btnW >= 44 ? 17 : 15}px ${FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(it.icon, bx + btnW / 2, by + 15);
      ctx.font = `700 9.5px ${FONT}`;
      ctx.fillStyle = active ? '#FFFFFF' : '#CBD5E1';
      ctx.fillText(it.name, bx + btnW / 2, by + bh - 8);

      this._uiRects[`btn:${it.id}`] = { x: bx, y: by, w: btnW, h: bh };
      this._addBtn(bx, by, btnW, bh, it.btnLabel, it.fn);
    });

    // ---- 3) 右侧模拟速度控制（⏸ / 1× / 2× / 3×）与昼夜光影切换 ----
    const spdBtns = [
      { s: 0, txt: '⏸', id: '速度:暂停' },
      { s: 1, txt: '1×', id: '速度:1x' },
      { s: 2, txt: '2×', id: '速度:2x' },
      { s: 3, txt: '3×', id: '速度:3x' },
    ];
    const sx0 = barX + barW - 180;
    spdBtns.forEach((sb, i) => {
      const bx = sx0 + i * 28;
      const by = barY + 12;
      const active = eng.speed === sb.s;
      roundRect(ctx, bx, by, 25, 30, 7);
      ctx.fillStyle = active ? '#0EA5E9' : 'rgba(30, 41, 59, 0.92)';
      ctx.fill();
      ctx.strokeStyle = active ? '#E0F2FE' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = active ? 1.5 : 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillText(sb.txt, bx + 12.5, by + 15.5);
      this._addBtn(bx, by, 25, 30, sb.id, () => game.setSpeed(sb.s));
    });

    // 昼夜/天数按钮
    const dayX = sx0 + 116;
    roundRect(ctx, dayX, barY + 12, 58, 30, 8);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const lIcon = eng.lightingMode === 'dusk' ? '🌙' : eng.lightingMode === 'auto' ? '🔄' : '☀';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 10.5px ${FONT}`;
    ctx.fillText(`${lIcon} D${eng.day}`, dayX + 29, barY + 27.5);
    this._addBtn(dayX, barY + 12, 58, 30, '昼夜', () => game.cycleLighting());
    ctx.restore();
  }

  // 宽屏模块化建造抽屉（左侧直线/曲线+标高工具选项面板 + 右侧全横向建筑资产货架！）
  _renderLandscapeBuildDrawer(ctx, game, H) {
    const W = this.W;
    const panel = game.buildPanel;
    const listIds = PANEL_FACILITIES[panel] || [];
    const eng = game.engine;

    const drawerH = 82;
    const drawerY = H - 62 - drawerH - 8;
    const drawerX = 14;
    const drawerW = W - 28;
    const showToolOpts = panel === 'road' || panel === 'transit';

    ctx.save();
    // 道路/轨交施工时的轻量化操作引导胶囊（明确提示拖拽铺设、自动发车与跨河架桥）
    if (showToolOpts && !game.pendingRoad && !game.pendingPlacement) {
      const selDef = FACILITY_MAP[game.selectedFacility] || {};
      const tipStr = selDef.isTrack
        ? `🚆 拖拽铺设${selDef.name || '轨道'} · 连通 ≥2 格即自动发车 · 支持直线/曲线、跨河桥与升降标高`
        : selDef.isRoad
          ? `🛣 拖拽铺设${selDef.name || '道路'} · 支持直线/曲线、跨河大桥与高架快速路`
          : `🚉 点击地图选择位置预览并确认建造${selDef.name || '交通枢纽'}`;
      ctx.font = `700 10.5px ${FONT}`;
      const twPill = Math.min(drawerW - 24, ctx.measureText(tipStr).width + 26);
      const txPill = Math.floor((W - twPill) / 2);
      const tyPill = drawerY - 28;
      roundRect(ctx, txPill, tyPill, twPill, 22, 11);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E0F2FE';
      ctx.fillText(tipStr, txPill + twPill / 2, tyPill + 11.5, twPill - 16);
    }

    roundRect(ctx, drawerX, drawerY, drawerW, drawerH, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    let shelfX = drawerX + 12;

    if (showToolOpts) {
      // 天际线2风格左侧网络工具选项面板：直线/曲线切换 + 标高控制 (-10m / 0m / +10m)
      const optW = 196;
      roundRect(ctx, drawerX + 8, drawerY + 7, optW, drawerH - 14, 10);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 第一行：直线 / 曲线
      const modes = [
        { id: 'straight', txt: '━ 直线', lbl: '工具:直线' },
        { id: 'curve', txt: '╭ 曲线', lbl: '工具:曲线' },
      ];
      modes.forEach((m, i) => {
        const mx = drawerX + 14 + i * 94;
        const my = drawerY + 13;
        const active = game.networkToolMode === m.id;
        roundRect(ctx, mx, my, 88, 25, 7);
        ctx.fillStyle = active ? '#0EA5E9' : 'rgba(15, 23, 42, 0.85)';
        ctx.fill();
        ctx.strokeStyle = active ? '#E0F2FE' : 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = active ? 1.4 : 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 10.5px ${FONT}`;
        ctx.fillText(m.txt, mx + 44, my + 13);
        this._addBtn(mx, my, 88, 25, m.lbl, () => game.setNetworkToolMode(m.id));
      });

      // 第二行：标高控制（↓ | -10m地下 / 0m地面 / +10m高架 | ↑）
      const ey = drawerY + 44;
      const elev = game.networkElevation || 0;
      const elevTxt = elev > 0 ? `+${elev}m 高架` : elev < 0 ? `${elev}m 地下` : '0m 地面';
      const elevCol = elev > 0 ? '#06B6D4' : elev < 0 ? '#818CF8' : '#94A3B8';

      roundRect(ctx, drawerX + 14, ey, 34, 24, 7);
      ctx.fillStyle = elev > -10 ? '#334155' : 'rgba(15,23,42,0.5)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 12px ${FONT}`;
      ctx.fillText('↓', drawerX + 31, ey + 12.5);
      this._addBtn(drawerX + 14, ey, 34, 24, '标高降低', () => game.adjustElevation(-1), elev <= -10);

      roundRect(ctx, drawerX + 52, ey, 108, 24, 7);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();
      ctx.strokeStyle = elevCol;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = elevCol;
      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillText(elevTxt, drawerX + 106, ey + 12.5);

      roundRect(ctx, drawerX + 164, ey, 34, 24, 7);
      ctx.fillStyle = elev < 10 ? '#334155' : 'rgba(15,23,42,0.5)';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 12px ${FONT}`;
      ctx.fillText('↑', drawerX + 181, ey + 12.5);
      this._addBtn(drawerX + 164, ey, 34, 24, '标高升高', () => game.adjustElevation(1), elev >= 10);

      shelfX = drawerX + optW + 18;
    }

    // 右侧横向建筑资产货架（<=6 项完整平铺；>6 项如世界地标奇观自动启用平滑分页翻页，宽大清晰绝不挤压！）
    const paging = game.getTrayPaging(panel);
    const usePager = paging.usePager;
    const offset = usePager ? Math.max(0, Math.min(paging.maxOff, game.trayOffset || 0)) : 0;
    const shownIds = usePager ? listIds.slice(offset, offset + paging.visible) : listIds;

    let cardsStartX = shelfX;
    let cardsEndX = drawerX + drawerW - 46;
    if (usePager) {
      const pTxt = `${offset + 1}-${offset + shownIds.length} / ${listIds.length}`;
      roundRect(ctx, drawerX + drawerW - 118, drawerY - 24, 72, 20, 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E9D5FF';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText(pTxt, drawerX + drawerW - 82, drawerY - 13.5);

      const drawNav = (nx, sym, canClick, label, delta) => {
        roundRect(ctx, nx, drawerY + 14, 28, drawerH - 28, 9);
        ctx.fillStyle = canClick ? 'rgba(30, 41, 59, 0.96)' : 'rgba(15, 23, 42, 0.45)';
        ctx.fill();
        ctx.strokeStyle = canClick ? '#38BDF8' : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = canClick ? '#F8FAFC' : '#64748B';
        ctx.font = `900 17px ${FONT}`;
        ctx.fillText(sym, nx + 14, drawerY + drawerH / 2 + 1);
        this._addBtn(nx, drawerY + 10, 28, drawerH - 20, label, () => game.scrollTray(delta), !canClick);
      };
      drawNav(cardsStartX, '‹', offset > 0, '托盘左翻', -paging.step);
      drawNav(cardsEndX - 30, '›', offset < paging.maxOff, '托盘右翻', paging.step);
      cardsStartX += 34;
      cardsEndX -= 36;
    }

    const shelfW = cardsEndX - cardsStartX;
    const gap = 8;
    const cardW = Math.min(138, Math.floor((shelfW - gap * Math.max(0, shownIds.length - 1)) / Math.max(1, shownIds.length)));

    shownIds.forEach((facId, idx) => {
      const fac = FACILITY_MAP[facId];
      if (!fac) return;
      const x = cardsStartX + idx * (cardW + gap);
      const locked = fac.tier > eng.mayorTier;
      const selected = game.selectedFacility === facId;

      roundRect(ctx, x, drawerY + 7, cardW, drawerH - 14, 10);
      ctx.fillStyle = selected ? 'rgba(14, 165, 233, 0.28)' : fac.worldWonder ? 'rgba(49, 32, 76, 0.88)' : 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#38BDF8' : fac.worldWonder ? 'rgba(251, 191, 36, 0.45)' : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = selected ? 2.2 : 1;
      ctx.stroke();

      this._drawFacilityCardThumb(ctx, facId, x + cardW / 2, drawerY + 30, cardW - 14, 40, locked);

      ctx.textAlign = 'center';
      ctx.fillStyle = locked ? '#94A3B8' : fac.worldWonder ? '#FEF08A' : '#F8FAFC';
      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillText(
        locked ? `🔒Lv.${fac.tier} ${fac.short}` : `${fac.short} $${fac.cost}`,
        x + cardW / 2,
        drawerY + drawerH - 15,
        cardW - 8
      );

      this._uiRects[`fac:${facId}`] = { x, y: drawerY + 7, w: cardW, h: drawerH - 14 };
      this._addBtn(
        x,
        drawerY + 7,
        cardW,
        drawerH - 14,
        `设施:${fac.short}`,
        () => game.selectFacility(facId),
        false,
        !locked && !fac.isRoad && !fac.isTrack ? { dragFacilityId: facId } : null
      );
    });

    // 右侧关闭按钮 ✕
    this._drawCloseBtn(ctx, drawerX + drawerW - 38, drawerY + 26, () => game.closeBuildPanel());
    ctx.restore();
  }

  _renderLandscapeExpansionDrawer(ctx, game, H) {
    const W = this.W;
    const eng = game.engine;
    const st = eng.stats;
    const drawerH = 84;
    const drawerY = H - 62 - drawerH - 8;
    const drawerX = 14;
    const drawerW = W - 28;
    const adjacent = eng.getExpandableSectors({ adjacentOnly: true }).slice(0, 6);

    ctx.save();
    roundRect(ctx, drawerX, drawerY, drawerW, drawerH, 14);
    ctx.fillStyle = 'rgba(6, 78, 59, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ECFDF5';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText(`🗺 48×48 领土扩建`, drawerX + 14, drawerY + 24);
    ctx.fillStyle = '#A7F3D0';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(`已解锁 ${st.unlockedSectors}/${st.totalSectors} 区`, drawerX + 14, drawerY + 46);
    ctx.fillText(`${st.unlockedTiles} / 2,304 格`, drawerX + 14, drawerY + 64);

    if (!adjacent.length) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEF08A';
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText('🏆 恭喜市长！48×48 全城 36 个行政区已全部解锁！', drawerX + drawerW / 2 + 40, drawerY + drawerH / 2);
    } else {
      const startX = drawerX + 142;
      const availW = drawerW - 190;
      const gap = 8;
      const cw = Math.min(132, Math.floor((availW - gap * (adjacent.length - 1)) / adjacent.length));
      adjacent.forEach((item, idx) => {
        const sec = item.def;
        const x = startX + idx * (cw + gap);
        roundRect(ctx, x, drawerY + 8, cw, drawerH - 16, 10);
        ctx.fillStyle = item.ok ? 'rgba(15, 23, 42, 0.88)' : 'rgba(15, 23, 42, 0.56)';
        ctx.fill();
        ctx.strokeStyle = item.ok ? '#4ADE80' : '#64748B';
        ctx.lineWidth = item.ok ? 1.8 : 1;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = `700 18px ${FONT}`;
        ctx.fillText(sec.badge, x + cw / 2, drawerY + 24);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `800 10.5px ${FONT}`;
        ctx.fillText(sec.name, x + cw / 2, drawerY + 44, cw - 8);
        ctx.fillStyle = item.ok ? '#4ADE80' : '#FBBF24';
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(item.ok ? `🔓 $${sec.cost}` : eng.mayorTier < sec.reqTier ? `🔒 Lv.${sec.reqTier}` : `🔒 $${sec.cost}`, x + cw / 2, drawerY + 61);
        this._addBtn(x, drawerY + 8, cw, drawerH - 16, `托盘扩地:${sec.id}`, () =>
          game.selectExpansionSector(sec.sx, sec.sy, { focus: true })
        );
      });
    }
    this._drawCloseBtn(ctx, drawerX + drawerW - 38, drawerY + 27, () => game.closeBuildPanel());
    ctx.restore();
  }

  _drawFacilityCardThumb(ctx, facId, cx, cy, maxW, maxH, locked) {
    ctx.save();
    if (locked) ctx.globalAlpha = 0.45;
    if (facId === 'avenue') {
      this._drawMiniRoadIcon(ctx, cx, cy, true);
    } else if (facId === 'highway') {
      this._drawMiniTransitIcon(ctx, cx, cy, 'highway');
    } else if (facId === 'metro_track' || facId === 'rail_track') {
      this._drawMiniTransitIcon(ctx, cx, cy, facId);
    } else {
      const spKey = facId === 'road' ? 'icon_road' : resolveBuildingSpriteKey({ id: facId, level: 1 });
      const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
      if (sp) {
        const sc = Math.min(maxW / sp.w, maxH / sp.h);
        const iw = sp.w * sc;
        const ih = sp.h * sc;
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, cx - iw / 2, cy - ih / 2, iw, ih);
      } else if (facId === 'road') {
        this._drawMiniRoadIcon(ctx, cx, cy, false);
      } else if (facId === 'rail_hub' || facId === 'metro_station') {
        this._drawMiniTransitIcon(ctx, cx, cy, facId);
      } else if (FACILITY_MAP[facId]?.cat === 'military') {
        const [fw] = getFacilityFootprint(facId);
        const tw = fw > 1 ? 10.5 : 15;
        const th = tw * 0.5;
        this._drawMilitaryFacility25D(ctx, cx, cy + (fw > 1 ? 8 : 7), tw, th, { id: facId, level: 2, wallMask: 10 }, 0, 0, false, false);
      }
    }
    ctx.restore();
  }

  _drawMiniTransitIcon(ctx, cx, cy, kind) {
    ctx.save();
    if (kind === 'highway') {
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy + 4);
      ctx.lineTo(cx, cy - 10);
      ctx.lineTo(cx + 24, cy + 4);
      ctx.lineTo(cx, cy + 16);
      ctx.closePath();
      ctx.fillStyle = '#475569';
      ctx.fill();
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 8);
      ctx.lineTo(cx + 12, cy - 4);
      ctx.stroke();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 4);
      ctx.lineTo(cx + 8, cy - 8);
      ctx.moveTo(cx - 8, cy + 12);
      ctx.lineTo(cx + 16, cy);
      ctx.stroke();
    } else if (kind === 'metro_track' || kind === 'rail_track') {
      const isMetro = kind === 'metro_track';
      const x0 = cx - 21;
      const y0 = cy + 9;
      const x1 = cx + 21;
      const y1 = cy - 9;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const L = Math.hypot(dx, dy);
      const px = -dy / L;
      const py = dx / L;

      if (isMetro) {
        // 高架轻轨混凝土支柱与青边箱梁
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(cx - 12, cy + 4, 3.8, 12);
        ctx.fillRect(cx + 8, cy - 4, 3.8, 12);
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.strokeStyle = '#06B6D4';
        ctx.lineWidth = 8.4;
        ctx.stroke();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 6.2;
        ctx.stroke();
      } else {
        // 写实碎石道砟路基
        ctx.strokeStyle = '#7D756A';
        ctx.lineWidth = 12.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.strokeStyle = '#C2B9AC';
        ctx.lineWidth = 10;
        ctx.stroke();
      }

      // 垂直枕木
      ctx.strokeStyle = isMetro ? '#94A3B8' : '#5C402D';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'butt';
      for (let i = 1; i <= 7; i++) {
        const f = i / 8;
        const tx = x0 + dx * f;
        const ty = y0 + dy * f;
        ctx.beginPath();
        ctx.moveTo(tx - px * 4.5, ty - py * 4.5);
        ctx.lineTo(tx + px * 4.5, ty + py * 4.5);
        ctx.stroke();
      }

      // 平行双股亮钢轨
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (const side of [-2.4, 2.4]) {
        ctx.beginPath();
        ctx.moveTo(x0 + px * side, y0 + py * side);
        ctx.lineTo(x1 + px * side, y1 + py * side);
        ctx.stroke();
      }

      // 轨上微缩地铁/城际列车剪影（卡片与检视窗一眼即识！）
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 1.5);
      ctx.lineTo(cx + 8, cy - 5.3);
      ctx.stroke();
      ctx.strokeStyle = isMetro ? '#06B6D4' : '#2563EB';
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(cx + 8, cy - 5.3, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'metro_station') {
      isoBox(ctx, cx, cy + 12, 20, 10, 4, '#CBD5E1', '#64748B', '#475569');
      isoBox(ctx, cx, cy + 5, 18, 9, 6, '#F8FAFC', '#0284C7', '#0369A1', '#06B6D4');
      ctx.fillStyle = '#67E8F9';
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy - 1);
      ctx.quadraticCurveTo(cx, cy - 14, cx + 18, cy - 1);
      ctx.lineTo(cx, cy + 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0E7490';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 6, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `900 6px ${FONT}`;
      ctx.fillText('M', cx + 14, cy - 5.8);
    } else if (kind === 'rail_hub') {
      // 现代双翼波浪顶盖 + 青蓝菱格玻璃中庭 + 发光青色枢纽柱（图集兜底微缩图标）
      isoBox(ctx, cx, cy + 13, 22, 11, 4.5, '#F1F5F9', '#CBD5E1', '#94A3B8');
      isoBox(ctx, cx, cy + 7.5, 18.5, 9, 7.5, '#E0F2FE', '#7DD3FC', '#38BDF8', '#F8FAFC');
      // 雕塑纯白波浪顶盖
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 21, cy - 1);
      ctx.quadraticCurveTo(cx - 9, cy - 14, cx, cy - 12);
      ctx.quadraticCurveTo(cx + 9, cy - 14, cx + 21, cy - 1);
      ctx.quadraticCurveTo(cx + 8, cy + 6, cx, cy + 8);
      ctx.quadraticCurveTo(cx - 8, cy + 6, cx - 21, cy - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 青蓝菱格采光穹顶
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 2);
      ctx.quadraticCurveTo(cx, cy - 13, cx + 12, cy - 2);
      ctx.quadraticCurveTo(cx, cy + 5, cx - 12, cy - 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 1);
      ctx.lineTo(cx, cy - 7);
      ctx.lineTo(cx + 6, cy - 1);
      ctx.stroke();
      // 发光青色枢纽柱
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(cx - 6.5, cy + 5, 2.6, 6.5);
    }
    ctx.restore();
  }

  _renderUtilitySupplyBar(ctx, game, eng, kind, y) {
    const isPow = kind === 'power';
    const supply = isPow ? eng.stats.powerSupply : eng.stats.waterSupply;
    const demand = isPow ? eng.stats.powerDemand : eng.stats.waterDemand;

    let previewDelta = 0;
    const pp = game.pendingPlacement;
    if (pp) {
      const def = FACILITY_MAP[pp.facilityId];
      const chk = game.checkBlueprintPlacement(pp.x, pp.y, pp.facilityId);
      if (def && chk.ok) {
        if (isPow && def.powerGen) previewDelta = def.powerGen;
        if (!isPow && def.waterGen) previewDelta = def.waterGen + (chk.waterfrontBonus ? def.waterfrontBonusGen || 0 : 0);
      }
    }

    const effSupply = supply + previewDelta;
    const ok = effSupply >= demand && effSupply > 0;
    const bw = 286;
    const bx = (this.W - bw) / 2;

    // 上方小标题帽
    roundRect(ctx, this.W / 2 - 58, y - 18, 116, 22, 8);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText(isPow ? '电 力' : '供 水', this.W / 2, y - 7);

    // 主体圆角卡片
    roundRect(ctx, bx, y + 6, bw, 46, 12);
    ctx.fillStyle = 'rgba(42, 74, 118, 0.92)';
    ctx.fill();
    ctx.strokeStyle = ok ? '#4ADE80' : '#F87171';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText('需求', bx + 14, y + 29);

    const barX = bx + 48;
    const barW = 166;
    const barY = y + 21;
    roundRect(ctx, barX, barY, barW, 16, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fill();

    const ratio = demand <= 0 ? (effSupply > 0 ? 1 : 0) : Math.min(1, effSupply / Math.max(1, demand));
    if (ratio > 0) {
      roundRect(ctx, barX, barY, Math.max(16, barW * ratio), 16, 8);
      ctx.fillStyle = ok ? '#22C55E' : '#F59E0B';
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText(`${effSupply} / ${Math.max(demand, 3)}`, barX + barW / 2, barY + 8.5);

    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(ok ? '😊' : '😡', bx + bw - 48, y + 29);
    ctx.fillStyle = ok ? '#86EFAC' : '#FCA5A5';
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText(ok ? '+0%' : '-25%', bx + bw - 20, y + 29);
  }

  // ============ 4. 全屏地图底部极简悬浮 UI（左下任务条 + 右下竖排白框 3D 按钮，彻底告别黑底 Dock！） ============

  _renderBottomFloatingUI(ctx, game, H) {
    const eng = game.engine;
    const unlocked = game.guideline.getUnlockedButtons();

    // ---- 右下角竖排 3D 白框建造按钮（与视频 00:02 -> 00:13 -> 00:45 渐进解锁完全一致！）----
    const btns = [];
    if (unlocked.services) {
      btns.push({ id: 'services_menu', label: '服务按钮', sub: '市政', sprite: null, emoji: '🏛', fn: () => game.openBuildPanel('services_menu') });
    }
    if (unlocked.zones) {
      btns.push({ id: 'zones', label: '住宅按钮', sub: '住宅', sprite: 'icon_house', emoji: '🏠', fn: () => game.openBuildPanel('zones', 'residential') });
    }
    if (unlocked.road) {
      btns.push({ id: 'road', label: '道路按钮', sub: '道路', sprite: 'icon_road', emoji: '🛣', fn: () => game.openBuildPanel('road', 'road') });
    }

    const size = 60;
    const rx = LOGICAL_W - size - 14;
    // 从下往上排：道路在最上方或最下方？视频 00:15 道路在上、住宅在下、服务在最下！
    const ordered = [];
    if (unlocked.road) ordered.push(btns.find((b) => b.id === 'road'));
    if (unlocked.zones) ordered.push(btns.find((b) => b.id === 'zones'));
    if (unlocked.services) ordered.push(btns.find((b) => b.id === 'services_menu'));

    const startY = H - 28 - ordered.length * (size + 10) + 10;
    ordered.forEach((b, idx) => {
      const y = startY + idx * (size + 10);
      // 柔和投影
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      roundRect(ctx, rx, y + 4, size, size, 14);
      ctx.fill();

      // 白色光泽外框 + 淡蓝内底（精确对齐参考视频右下按钮质感）
      const bgG = ctx.createLinearGradient(rx, y, rx, y + size);
      bgG.addColorStop(0, '#FFFFFF');
      bgG.addColorStop(1, '#DCEEFF');
      roundRect(ctx, rx, y, size, size, 14);
      ctx.fillStyle = bgG;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const sp = b.sprite && this.assets ? this.assets.getSprite(b.sprite) : null;
      if (sp) {
        const iw = 44;
        const ih = iw * (sp.h / sp.w);
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, rx + (size - iw) / 2, y + (size - ih) / 2, iw, ih);
      } else {
        ctx.textAlign = 'center';
        ctx.font = `700 30px ${FONT}`;
        ctx.fillText(b.emoji, rx + size / 2, y + size / 2 + 1);
      }

      this._uiRects[`btn:${b.id}`] = { x: rx, y, w: size, h: size };
      this._addBtn(rx, y, size, size, b.label, b.fn);
    });

    // ---- 左下角：单条精致任务胶囊（非引导阶段展示当前市长目标）----
    if (!game.guideline.active) {
      const quests = eng.getQuestStates();
      const claimable = quests.find((q) => q.canClaim);
      const activeQ = claimable || quests.find((q) => !q.claimed);
      if (activeQ) {
        const pillY = H - 84;
        const pillW = 248;
        roundRect(ctx, 14, pillY, pillW, 44, 22);
        ctx.fillStyle = claimable ? 'rgba(6, 95, 70, 0.94)' : 'rgba(15, 29, 52, 0.84)';
        ctx.fill();
        ctx.strokeStyle = claimable ? '#4ADE80' : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.arc(36, pillY + 22, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.font = `700 15px ${FONT}`;
        ctx.fillText(claimable ? '🎁' : '💵', 36, pillY + 23);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 12.5px ${FONT}`;
        ctx.fillText(
          claimable ? `领取：${activeQ.title} +$${activeQ.reward}` : `${activeQ.title} (${activeQ.progressText})`,
          60,
          pillY + 22,
          pillW - 72
        );
        this._addBtn(14, pillY, pillW, 44, '任务胶囊', () => game.openOverlay('quests'));
      }
    }
  }

  // ============ 5. 浅天蓝「基础资源 / 市政设施」圆角弹出菜单（1:1 复刻视频 00:48 & 01:01） ============

  _renderServicesPopover(ctx, game, H) {
    const px = 22;
    const pw = LOGICAL_W - 104;
    const inGuide = game.guideline.active;
    const stepId = game.guideline.currentStep?.id;
    const showAllCats = !inGuide || stepId === 'visit' || stepId === 'finale';
    const ph = showAllCats ? 392 : 210;
    const py = H - ph - 34;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    roundRect(ctx, px, py + 5, pw, ph, 18);
    ctx.fill();

    roundRect(ctx, px, py, pw, ph, 18);
    ctx.fillStyle = 'rgba(214, 240, 255, 0.96)';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#334155';
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText('基础资源', px + 18, py + 24);

    // 第一行：电力 + 水源（大号白色圆钮，精准复刻视频 00:48 / 01:01）
    const basicItems = [
      { id: 'power', name: '电力', icon: '⚡', col: '#EF4444', unlocked: true },
      { id: 'water', name: '水源', icon: '💧', col: '#0EA5E9', unlocked: !inGuide || stepId !== 'power' },
    ];
    basicItems.forEach((it, idx) => {
      if (!it.unlocked) return;
      const cx = px + 56 + idx * 96;
      const cy = py + 84;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = `700 28px ${FONT}`;
      ctx.fillStyle = it.col;
      ctx.fillText(it.icon, cx, cy + 1);

      ctx.fillStyle = '#1E293B';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(it.name, cx, cy + 44);

      this._uiRects[`svc:${it.id}`] = { x: cx - 32, y: cy - 32, w: 64, h: 84 };
      this._addBtn(cx - 34, cy - 34, 68, 86, `资源:${it.name}`, () =>
        game.openBuildPanel(it.id, it.id === 'power' ? 'wind_turbine' : 'water_tower')
      );
    });

    if (showAllCats) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#334155';
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText('城市建设与轨交工具', px + 18, py + 150);

      const more = [
        { id: 'transit', name: '轨道交通', icon: '🚆', fn: () => game.openBuildPanel('transit', 'rail_track') },
        { id: 'services', name: '公共服务', icon: '🚒', fn: () => game.openBuildPanel('services') },
        { id: 'leisure', name: '公园文娱', icon: '🌸', fn: () => game.openBuildPanel('leisure') },
        { id: 'landmarks', name: '城市地标', icon: '🏟', fn: () => game.openBuildPanel('landmarks') },
        { id: 'military', name: '军政城防', icon: '⚔', fn: () => game.openBuildPanel('military') },
        { id: 'war', name: '全网征伐', icon: '🦅', fn: () => game.openWarRoom('expedition') },
        { id: 'expand', name: '扩建领土', icon: '🗺', fn: () => game.openExpandMode() },
        { id: 'bulldoze', name: '拆除模式', icon: '🚜', fn: () => game.openBuildPanel('bulldoze') },
      ];
      more.forEach((it, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx = px + 62 + col * 116;
        const cy = py + 194 + row * 72;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fill();
        if (it.id === 'expand' || it.id === 'transit') {
          ctx.strokeStyle = it.id === 'transit' ? '#0EA5E9' : '#10B981';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.font = `700 20px ${FONT}`;
        ctx.fillText(it.icon, cx, cy + 1);
        ctx.fillStyle = '#1E293B';
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(it.name, cx, cy + 33);
        this._addBtn(cx - 32, cy - 24, 64, 68, `分类:${it.name}`, it.fn);
      });
    }
    ctx.restore();
  }

  // ============ 6. 蓝图模式底部天蓝托盘（支持道路/林荫道/公交站及 5+ 项多页滑动翻页，1:1 复刻视频 00:17 / 00:50 / 01:03） ============

  _drawMiniRoadIcon(ctx, cx, cy, isAvenue) {
    ctx.save();
    // 精致等距微缩道路图标
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 2);
    ctx.lineTo(cx, cy - 11);
    ctx.lineTo(cx + 24, cy + 2);
    ctx.lineTo(cx, cy + 15);
    ctx.closePath();
    ctx.fillStyle = isAvenue ? '#16A34A' : '#64748B';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx - 19, cy + 2);
    ctx.lineTo(cx, cy - 8);
    ctx.lineTo(cx + 19, cy + 2);
    ctx.lineTo(cx, cy + 12);
    ctx.closePath();
    ctx.fillStyle = '#334155';
    ctx.fill();

    if (isAvenue) {
      // 中央翡翠绿化带 + 双排梧桐树冠
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + 6.5);
      ctx.lineTo(cx + 10, cy - 3.5);
      ctx.stroke();
      for (const [tx, ty] of [[-5, 2], [4, -3], [0, -1]]) {
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.arc(cx + tx, cy + ty - 4, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ADE80';
        ctx.beginPath();
        ctx.arc(cx + tx - 1, cy + ty - 5.2, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy + 7);
      ctx.lineTo(cx + 11, cy - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderBlueprintTray(ctx, game, H) {
    const panel = game.buildPanel;
    const listIds = PANEL_FACILITIES[panel] || [];
    const eng = game.engine;

    const trayH = 84;
    const trayY = H - trayH - 58;

    // 道路/轨交模式下在托盘上方浮出紧凑「直线/曲线 + 标高」工具条（严格避开左侧顾问立绘 x=0..102 及右侧分页角标！）
    const usePager = listIds.length > 4;
    if ((panel === 'road' || panel === 'transit') && !game.pendingRoad && !game.pendingPlacement) {
      const barX = 106;
      const barW = LOGICAL_W - barX - 10;
      const barY = trayY - 34;
      roundRect(ctx, barX, barY, barW, 28, 12);
      ctx.fillStyle = 'rgba(15, 29, 52, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const sAct = game.networkToolMode === 'straight';
      roundRect(ctx, barX + 5, barY + 3, 60, 22, 8);
      ctx.fillStyle = sAct ? '#0EA5E9' : '#334155';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText('━ 直线', barX + 35, barY + 14.5);
      this._addBtn(barX + 5, barY + 3, 60, 22, '工具:直线', () => game.setNetworkToolMode('straight'));

      roundRect(ctx, barX + 69, barY + 3, 60, 22, 8);
      ctx.fillStyle = !sAct ? '#0EA5E9' : '#334155';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('╭ 曲线', barX + 99, barY + 14.5);
      this._addBtn(barX + 69, barY + 3, 60, 22, '工具:曲线', () => game.setNetworkToolMode('curve'));

      const elev = game.networkElevation || 0;
      const eTxt = elev > 0 ? `+${elev}m高架` : elev < 0 ? `${elev}m地下` : '0m地面';
      roundRect(ctx, barX + 136, barY + 3, 28, 22, 7);
      ctx.fillStyle = elev > -10 ? '#334155' : 'rgba(51, 65, 85, 0.45)';
      ctx.fill();
      ctx.fillStyle = elev > -10 ? '#FFFFFF' : '#94A3B8';
      ctx.font = `900 12px ${FONT}`;
      ctx.fillText('↓', barX + 150, barY + 14.5);
      this._addBtn(barX + 136, barY + 3, 28, 22, '标高降低', () => game.adjustElevation(-1), elev <= -10);

      ctx.fillStyle = '#7DD3FC';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText(eTxt, barX + 196, barY + 14.5);

      roundRect(ctx, barX + 228, barY + 3, 28, 22, 7);
      ctx.fillStyle = elev < 10 ? '#334155' : 'rgba(51, 65, 85, 0.45)';
      ctx.fill();
      ctx.fillStyle = elev < 10 ? '#FFFFFF' : '#94A3B8';
      ctx.font = `900 12px ${FONT}`;
      ctx.fillText('↑', barX + 242, barY + 14.5);
      this._addBtn(barX + 228, barY + 3, 28, 22, '标高升高', () => game.adjustElevation(1), elev >= 10);

      if (usePager) {
        const visibleCount = 3;
        const maxOffset = Math.max(0, listIds.length - visibleCount);
        const offset = Math.max(0, Math.min(maxOffset, game.trayOffset || 0));
        ctx.textAlign = 'right';
        ctx.fillStyle = '#E0F2FE';
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(`${offset + 1}-${Math.min(listIds.length, offset + visibleCount)} / ${listIds.length}`, barX + barW - 10, barY + 14.5);
      } else {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `700 9.5px ${FONT}`;
        ctx.fillText('可跨河架桥', barX + barW - 10, barY + 14.5);
      }
    }

    // 淡蓝玻璃感横向托盘带
    const tg = ctx.createLinearGradient(0, trayY, 0, trayY + trayH);
    tg.addColorStop(0, 'rgba(176, 224, 250, 0.94)');
    tg.addColorStop(1, 'rgba(128, 198, 240, 0.97)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, trayY, LOGICAL_W, trayH);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fillRect(0, trayY, LOGICAL_W, 2);

    // 左侧真实立绘专业顾问（工长 / 电力专家 / 水务工程师 / 市政秘书）
    const advKey =
      panel === 'zones' || panel === 'road'
        ? 'adv_foreman'
        : panel === 'power'
          ? 'adv_power'
          : panel === 'water'
            ? 'adv_water'
            : 'adv_secretary';
    const advSp = this.assets ? this.assets.getSprite(advKey) : null;
    if (advSp) {
      const aw = 96;
      const ah = aw * (advSp.h / advSp.w);
      ctx.drawImage(advSp.img, advSp.x, advSp.y, advSp.w, advSp.h, 6, trayY + trayH - ah + 2, aw, ah);
    }

    // 多于 4 项设施时启用平滑分页/左右翻页箭头（3 张大卡每页，绝不挤压变形！）
    const visibleCount = usePager ? 3 : listIds.length;
    const maxOffset = usePager ? Math.max(0, listIds.length - visibleCount) : 0;
    const offset = usePager ? Math.max(0, Math.min(maxOffset, game.trayOffset || 0)) : 0;
    const shownIds = usePager ? listIds.slice(offset, offset + visibleCount) : listIds;

    if (usePager) {
      // 非道路/轨交面板在右上角独立显示页码胶囊（道路/轨交已内嵌在工具条右端，彻底零重叠！）
      if (panel !== 'road' && panel !== 'transit') {
        const pTxt = `${offset + 1}-${offset + shownIds.length} / ${listIds.length}`;
        roundRect(ctx, LOGICAL_W - 64, trayY - 22, 54, 18, 9);
        ctx.fillStyle = 'rgba(15, 29, 52, 0.8)';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#E0F2FE';
        ctx.font = `800 9.5px ${FONT}`;
        ctx.fillText(pTxt, LOGICAL_W - 37, trayY - 12.5);
      }

      const drawArrow = (ax, sym, canClick, label, delta) => {
        roundRect(ctx, ax, trayY + 20, 22, 44, 10);
        ctx.fillStyle = canClick ? 'rgba(255, 255, 255, 0.94)' : 'rgba(255, 255, 255, 0.34)';
        ctx.fill();
        ctx.strokeStyle = canClick ? '#0284C7' : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = canClick ? '#0369A1' : '#94A3B8';
        ctx.font = `900 16px ${FONT}`;
        ctx.fillText(sym, ax + 11, trayY + 42.5);
        this._addBtn(ax, trayY + 14, 24, 56, label, () => game.scrollTray(delta), !canClick);
      };
      drawArrow(106, '‹', offset > 0, '托盘左翻', -2);
      drawArrow(LOGICAL_W - 28, '›', offset < maxOffset, '托盘右翻', 2);
    }

    // 右侧 3D 建筑卡片（支持点击生成预览 + 向上拖卡直达地图！）
    const startX = usePager ? 133 : 110;
    const endPad = usePager ? 34 : 10;
    const availW = LOGICAL_W - startX - endPad;
    const gap = shownIds.length >= 4 ? 6 : 8;
    const cardW = Math.min(108, Math.floor((availW - gap * Math.max(0, shownIds.length - 1)) / Math.max(1, shownIds.length)));

    shownIds.forEach((facId, idx) => {
      const fac = FACILITY_MAP[facId];
      if (!fac) return;
      const x = startX + idx * (cardW + gap);
      const locked = fac.tier > eng.mayorTier;
      const selected = game.selectedFacility === facId;

      roundRect(ctx, x, trayY + 6, cardW, trayH - 12, 12);
      ctx.fillStyle = selected ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 255, 255, 0.62)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#0284C7' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = selected ? 2.4 : 1.2;
      ctx.stroke();

      // 3D 精灵缩略图（道路/高速/轨交采用专属微缩工程图）
      this._drawFacilityCardThumb(ctx, facId, x + cardW / 2, trayY + 31, cardW - 12, 42, locked);

      ctx.textAlign = 'center';
      ctx.fillStyle = locked ? '#64748B' : '#0F172A';
      ctx.font = `800 10.2px ${FONT}`;
      ctx.fillText(
        locked ? `🔒Lv.${fac.tier} ${fac.short}` : `${fac.short} $${fac.cost}`,
        x + cardW / 2,
        trayY + trayH - 14,
        cardW - 6
      );

      this._uiRects[`fac:${facId}`] = { x, y: trayY + 6, w: cardW, h: trayH - 12 };
      this._addBtn(
        x,
        trayY + 6,
        cardW,
        trayH - 12,
        `设施:${fac.short}`,
        () => game.selectFacility(facId),
        false,
        !locked && !fac.isRoad && !fac.isTrack ? { dragFacilityId: facId } : null
      );
    });

    // 底部居中圆形蓝色关闭钮 ✕（完全对应视频 00:17 / 00:50 / 01:03）
    this._drawBottomCloseCircle(ctx, H - 30, () => game.closeBuildPanel());
  }

  _renderModeCloseBar(ctx, game, H) {
    const tip = '🚜 拆除模式：轻点已有建筑拆除并返还 50% 经费';
    roundRect(ctx, 24, H - 96, LOGICAL_W - 48, 30, 15);
    ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 11.5px ${FONT}`;
    ctx.fillText(tip, LOGICAL_W / 2, H - 81);

    this._drawBottomCloseCircle(ctx, H - 34, () => game.closeBuildPanel());
  }

  // ============ 6.5 领土扩建规划视图（顶部版图进度条 + 底部可扩建新区托盘 / 选中新区批复卡） ============

  _renderLandExpansionUI(ctx, game, H) {
    const eng = game.engine;
    const st = eng.stats;
    // 顶部居中版图统计胶囊（避开左上等级与右上三指标）
    const bw = 312;
    const bx = (LOGICAL_W - bw) / 2;
    const by = 104;
    ctx.save();
    roundRect(ctx, bx, by, bw, 32, 16);
    ctx.fillStyle = 'rgba(6, 78, 59, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ECFDF5';
    ctx.font = `800 11.5px ${FONT}`;
    ctx.fillText(
      `🗺 城市领土规划 · 已解锁 ${st.unlockedSectors}/${st.totalSectors} 区 (${st.unlockedTiles} 格)`,
      LOGICAL_W / 2,
      by + 16.5
    );
    ctx.restore();

    if (game.selectedExpansion) {
      this._renderExpansionConfirmCard(ctx, game, H);
      return;
    }

    // 底部可扩建邻接新区快捷托盘（最多展示前 4 块，支持一键居中对焦并打开批复卡）
    const adjacent = eng.getExpandableSectors({ adjacentOnly: true }).slice(0, 4);
    const trayH = 86;
    const trayY = H - trayH - 58;
    const tg = ctx.createLinearGradient(0, trayY, 0, trayY + trayH);
    tg.addColorStop(0, 'rgba(209, 250, 229, 0.95)');
    tg.addColorStop(1, 'rgba(167, 243, 208, 0.96)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, trayY, LOGICAL_W, trayH);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(0, trayY, LOGICAL_W, 2);

    if (!adjacent.length) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#065F46';
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText('🏆 恭喜市长！全城 48×48（36 个行政区）已全部解锁！', LOGICAL_W / 2, trayY + trayH / 2);
    } else {
      const pad = 12;
      const gap = 8;
      const cw = Math.floor((LOGICAL_W - pad * 2 - gap * (adjacent.length - 1)) / adjacent.length);
      adjacent.forEach((item, idx) => {
        const sec = item.def;
        const x = pad + idx * (cw + gap);
        roundRect(ctx, x, trayY + 8, cw, trayH - 16, 12);
        ctx.fillStyle = item.ok ? 'rgba(255, 255, 255, 0.94)' : 'rgba(241, 245, 249, 0.8)';
        ctx.fill();
        ctx.strokeStyle = item.ok ? '#10B981' : '#94A3B8';
        ctx.lineWidth = item.ok ? 2 : 1.2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = `700 20px ${FONT}`;
        ctx.fillText(sec.badge, x + cw / 2, trayY + 26);

        ctx.fillStyle = '#0F172A';
        ctx.font = `800 10.5px ${FONT}`;
        ctx.fillText(sec.name, x + cw / 2, trayY + 47, cw - 8);

        ctx.fillStyle = item.ok ? '#059669' : '#64748B';
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(
          item.ok ? `🔓 $${sec.cost}` : eng.mayorTier < sec.reqTier ? `🔒 Lv.${sec.reqTier}` : `🔒 $${sec.cost}`,
          x + cw / 2,
          trayY + 64,
          cw - 8
        );

        this._addBtn(x, trayY + 8, cw, trayH - 16, `托盘扩地:${sec.id}`, () =>
          game.selectExpansionSector(sec.sx, sec.sy, { focus: true })
        );
      });
    }

    this._drawBottomCloseCircle(ctx, H - 30, () => game.closeBuildPanel());
  }

  _renderExpansionConfirmCard(ctx, game, H) {
    const eng = game.engine;
    const sel = game.selectedExpansion;
    if (!sel) return;
    const info = eng.canExpandSector(sel.sx, sel.sy);
    if (!info || !info.def || info.alreadyUnlocked) return;

    const sec = info.def;
    const ts = info.terrainSummary || { grass: 64, sand: 0, hill: 0, water: 0, buildable: 64, waterfront: 0 };
    const cardW = this.isLandscape ? Math.min(460, this.W - 28) : this.W - 24;
    const cardH = 156;
    const cx = this.isLandscape ? Math.floor((this.W - cardW) / 2) : 12;
    const cy = this.isLandscape ? H - cardH - 72 : H - cardH - 16;

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    roundRect(ctx, cx, cy + 5, cardW, cardH, 18);
    ctx.fill();

    const bgG = ctx.createLinearGradient(cx, cy, cx + cardW, cy + cardH);
    bgG.addColorStop(0, info.ok ? '#064E3B' : '#1E293B');
    bgG.addColorStop(0.55, 'rgba(15, 23, 42, 0.96)');
    bgG.addColorStop(1, 'rgba(15, 23, 42, 0.98)');
    roundRect(ctx, cx, cy, cardW, cardH, 18);
    ctx.fillStyle = bgG;
    ctx.fill();
    ctx.strokeStyle = info.ok ? '#34D399' : '#FBBF24';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 左侧地块徽章盒
    roundRect(ctx, cx + 12, cy + 14, 66, 74, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = info.ok ? 'rgba(52, 211, 153, 0.5)' : 'rgba(251, 191, 36, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 28px ${FONT}`;
    ctx.fillText(sec.badge, cx + 45, cy + 40);
    ctx.fillStyle = '#A7F3D0';
    ctx.font = `800 9.5px ${FONT}`;
    ctx.fillText('8×8 +64格', cx + 45, cy + 72, 56);

    // 关闭钮（若在扩建模式则返回托盘，否则关闭卡片）
    this._drawCloseBtn(ctx, cx + cardW - 38, cy + 10, () => {
      game.cancelLandExpansion();
    });

    const tx = cx + 90;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${FONT}`;
    ctx.fillText(`🗺 扩建：${sec.name}`, tx, cy + 24);

    // 环带与状态胶囊
    const ringLabel = sec.ring === 1 ? '内环新区' : '外环大都会';
    const badgeTxt = info.ok ? `✓ ${ringLabel}` : `🔒 ${info.reason}`;
    ctx.font = `700 10px ${FONT}`;
    const bW = Math.min(cardW - 140, ctx.measureText(badgeTxt).width + 14);
    roundRect(ctx, tx, cy + 36, bW, 18, 9);
    ctx.fillStyle = info.ok ? 'rgba(16, 185, 129, 0.25)' : 'rgba(245, 158, 11, 0.25)';
    ctx.fill();
    ctx.strokeStyle = info.ok ? '#34D399' : '#FBBF24';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = info.ok ? '#A7F3D0' : '#FDE68A';
    ctx.fillText(badgeTxt, tx + 7, cy + 45.5, bW - 10);

    // 地形组成明细
    const terrainParts = [`可建 ${ts.buildable} 格`];
    if (ts.sand > 0) terrainParts.push(`沙滩 ${ts.sand}`);
    if (ts.hill > 0) terrainParts.push(`林坡 ${ts.hill}`);
    if (ts.water > 0) terrainParts.push(`水域 ${ts.water}`);
    if (ts.waterfront > 0) terrainParts.push(`🌊 滨水溢价位 ${ts.waterfront}`);
    ctx.fillStyle = '#7DD3FC';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(terrainParts.join(' · '), tx, cy + 68, cardW - 104);

    // 规划介绍
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 10.5px ${FONT}`;
    ctx.fillText(sec.desc, tx, cy + 87, cardW - 104);

    // 底部操作按钮行
    const btnY = cy + cardH - 46;
    const okW = cardW - 126;
    roundRect(ctx, cx + 12, btnY, okW, 36, 11);
    ctx.fillStyle = info.ok ? '#10B981' : '#334155';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = info.ok ? '#FFFFFF' : '#94A3B8';
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText(
      info.ok ? `✓ 批准扩建领土 (-$${sec.cost.toLocaleString()})` : `${info.reason}（需 $${sec.cost.toLocaleString()}）`,
      cx + 12 + okW / 2,
      btnY + 18.5,
      okW - 12
    );
    this._addBtn(cx + 12, btnY, okW, 36, '确认扩地', () => game.confirmLandExpansion(), !info.ok);

    const cancelX = cx + 20 + okW;
    const cancelW = cardW - okW - 32;
    roundRect(ctx, cancelX, btnY, cancelW, 36, 11);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 12.5px ${FONT}`;
    ctx.fillText(game.buildPanel === 'expand' ? '换地块' : '取消', cancelX + cancelW / 2, btnY + 18.5);
    this._addBtn(cancelX, btnY, cancelW, 36, '取消扩地', () => game.cancelLandExpansion());
    ctx.restore();
  }

  _drawBottomCloseCircle(ctx, cy, onClick) {
    const cx = LOGICAL_W / 2;
    const r = 22;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy + 3, r, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    g.addColorStop(0, '#38BDF8');
    g.addColorStop(1, '#0284C7');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 19px ${FONT}`;
    ctx.fillText('✕', cx, cy + 1);
    ctx.restore();
    this._addBtn(cx - r, cy - r, r * 2, r * 2, '关闭面板', onClick);
  }

  // ============ 7. 9 大领域定制化特化建筑检视工作室面板（专属建筑风格主题 + 实时指标 + 特色交互 + 城规知识卡！） ============

  _renderFloatingInspector(ctx, game, H) {
    const eng = game.activeEngine;
    const sel = game.selectedTile;
    const info = sel && eng ? eng.getBuildingInspectorData(sel.x, sel.y) : null;
    if (!info) return;

    const { tile, b, def, style, archName, services, synergyBadges, quote, specialAction, upgradeInfo, waterfrontBonus } = info;
    const role = style.uxRole || 'service';
    const cardW = this.isLandscape ? Math.min(456, this.W - 28) : this.W - 24;
    const cardH = 162;
    const cx = 12;
    const cy = game.visitingShowcase
      ? this.isLandscape
        ? H - cardH - 86
        : H - cardH - 114
      : this.isLandscape
        ? H - cardH - 72
        : H - cardH - 16;

    ctx.save();
    // 柔和阴影 + 建筑流派专属渐变玻璃底座
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    roundRect(ctx, cx, cy + 5, cardW, cardH, 18);
    ctx.fill();

    const bgG = ctx.createLinearGradient(cx, cy, cx + cardW, cy + cardH);
    bgG.addColorStop(0, style.soft || '#0F172A');
    bgG.addColorStop(0.55, 'rgba(15, 23, 42, 0.96)');
    bgG.addColorStop(1, 'rgba(15, 23, 42, 0.98)');
    roundRect(ctx, cx, cy, cardW, cardH, 18);
    ctx.fillStyle = bgG;
    ctx.fill();
    ctx.strokeStyle = style.theme || '#38BDF8';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 顶部风格色带（内缩圆角范围内，绝不突出外边框）
    roundRect(ctx, cx + 16, cy + 1, cardW - 32, 3.5, 2);
    ctx.fillStyle = style.theme || '#38BDF8';
    ctx.fill();

    // 左侧 2.5D 高清建筑/轨交模型展示盒（优先高清精灵，道路/铁路/地铁站采用矢量微缩工程图，彻底告别暗淡模糊图标！）
    roundRect(ctx, cx + 10, cy + 14, 70, 72, 12);
    const thumbG = ctx.createLinearGradient(cx + 10, cy + 14, cx + 10, cy + 86);
    thumbG.addColorStop(0, 'rgba(30, 58, 95, 0.55)');
    thumbG.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
    ctx.fillStyle = thumbG;
    ctx.fill();
    ctx.strokeStyle = `${style.theme || '#38BDF8'}77`;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const spKey = resolveBuildingSpriteKey(b);
    const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
    if (sp) {
      const sc = Math.min(58 / sp.w, 60 / sp.h);
      ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, cx + 10 + (70 - sp.w * sc) / 2, cy + 14 + (72 - sp.h * sc) / 2, sp.w * sc, sp.h * sc);
    } else if (['road', 'avenue', 'highway', 'rail_track', 'metro_track', 'rail_hub', 'metro_station'].includes(b.id)) {
      this._drawFacilityCardThumb(ctx, b.id, cx + 45, cy + 50, 56, 56, false);
    } else {
      ctx.textAlign = 'center';
      ctx.font = `700 28px ${FONT}`;
      ctx.fillText(style.badge || '🏛', cx + 45, cy + 50);
    }

    // 右上角：关闭钮
    this._drawCloseBtn(ctx, cx + cardW - 38, cy + 10, () => {
      game.selectedTile = null;
      game.sound.playClick();
    });

    // 标题行：名称 + 等级 + 建筑风格标签
    const tx = cx + 90;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 14.5px ${FONT}`;
    const titleStr = `${def.name}${def.zone || b.id === 'city_hall' ? ` Lv.${b.level}` : ''}`;
    ctx.fillText(titleStr, tx, cy + 23);

    // 建筑流派徽章
    const archX = tx + Math.min(118, ctx.measureText(titleStr).width + 8);
    ctx.font = `700 10px ${FONT}`;
    const archW = Math.min(cx + cardW - 44 - archX, ctx.measureText(`${style.badge} ${archName}`).width + 12);
    if (archW > 46) {
      roundRect(ctx, archX, cy + 14, archW, 18, 9);
      ctx.fillStyle = `${style.theme || '#38BDF8'}33`;
      ctx.fill();
      ctx.strokeStyle = `${style.theme || '#38BDF8'}88`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(`${style.badge} ${archName}`, archX + 6, cy + 23.5, archW - 10);
    }

    // 领域特化核心指标区（按 9 大建筑类型定制展示！）
    const midY = cy + 44;
    if (role === 'residential') {
      // 住宅特化 UX：6 项「15分钟生活圈」覆盖灯 + 人口/地价/水电指标
      ctx.fillStyle = '#A7F3D0';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(
        `👥 ${Math.round(b.pop)}/${def.popCap[b.level - 1]}  ·  💎地价 ${b.landValue}  ·  😊${b.happiness}%  ·  ${b.powered ? '⚡' : '❌⚡'} ${b.watered ? '💧' : '❌💧'}`,
        tx,
        midY
      );
      const checks = [
        { k: 'fire', icon: '🚒消', on: services.fire },
        { k: 'police', icon: '🚓警', on: services.police },
        { k: 'health', icon: '🏥医', on: services.health },
        { k: 'edu', icon: '📚学', on: services.edu },
        { k: 'park', icon: '🌳园', on: services.park },
        { k: 'transit', icon: '🚌交', on: services.transit },
      ];
      checks.forEach((ck, i) => {
        const px = tx + i * 56;
        roundRect(ctx, px, midY + 12, 52, 18, 6);
        ctx.fillStyle = ck.on ? 'rgba(16, 185, 129, 0.28)' : 'rgba(51, 65, 85, 0.45)';
        ctx.fill();
        ctx.strokeStyle = ck.on ? '#34D399' : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.save();
        if (!ck.on) ctx.globalAlpha = 0.42;
        ctx.textAlign = 'center';
        ctx.fillStyle = ck.on ? '#ECFDF5' : '#94A3B8';
        ctx.font = `700 9.5px ${FONT}`;
        ctx.fillText(ck.icon, px + 26, midY + 21.5);
        ctx.restore();
      });
      ctx.textAlign = 'left';
    } else if (role === 'commercial') {
      ctx.fillStyle = '#93C5FD';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(`💼 岗位 ${Math.round(b.jobs)}/${def.jobsCap[b.level - 1]}  ·  💎地价 ${b.landValue}  ·  ☺${b.happiness}%`, tx, midY);
      const badges = [
        { txt: services.transit ? '🚌 TOD客流 +22%' : '🚌 无公交站', on: services.transit },
        { txt: services.edu ? '🎓 学区消费 +14%' : '🎓 无学区覆盖', on: services.edu },
        { txt: b.roadConnected ? '🛣 主干连通 +8%' : '⚠ 断头路段', on: b.roadConnected },
      ];
      badges.forEach((bg, i) => {
        const px = tx + i * 112;
        roundRect(ctx, px, midY + 12, 106, 18, 6);
        ctx.fillStyle = bg.on ? 'rgba(59, 130, 246, 0.28)' : 'rgba(51, 65, 85, 0.55)';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = bg.on ? '#DBEAFE' : '#94A3B8';
        ctx.font = `700 9.5px ${FONT}`;
        ctx.fillText(bg.txt, px + 53, midY + 21.5, 100);
      });
      ctx.textAlign = 'left';
    } else if (role === 'industrial') {
      ctx.fillStyle = b.cleanTech ? '#6EE7B7' : '#FDE68A';
      ctx.font = `700 10.5px ${FONT}`;
      const modeTxt = b.cleanTech ? '🔬 零碳科创谷 (+28%税)' : b.ecoFilter ? '🌿 环保滤网 (-40%污)' : '🏭 传统制造基地';
      ctx.fillText(`👷 ${Math.round(b.jobs)}/${def.jobsCap[b.level - 1]}  ·  💨 污染 ${b.pollution}  ·  ${modeTxt}`, tx, midY, cardW - 104);
      const synTxt = synergyBadges.length ? synergyBadges.join('  ') : '提示：建理工学院可自动转型零碳科创，或安装环保滤网';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(synTxt, tx, midY + 21, cardW - 104);
    } else if (role === 'power' || role === 'water') {
      const isPow = role === 'power';
      const sup = isPow ? eng.stats.powerSupply : eng.stats.waterSupply;
      const dem = isPow ? eng.stats.powerDemand : eng.stats.waterDemand;
      const gen = isPow ? def.powerGen : def.waterGen + (waterfrontBonus ? def.waterfrontBonusGen || 0 : 0);
      const loadPct = sup > 0 ? Math.min(100, Math.round((dem / sup) * 100)) : 100;
      ctx.fillStyle = isPow ? '#FDE047' : '#7DD3FC';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(
        isPow
          ? `⚡ 本站 +${gen} MW · 全城负载 ${dem}/${sup} (${loadPct}%) · 清洁占比 ${Math.round((eng.stats.cleanEnergyRatio || 0) * 100)}%`
          : `💧 本站 +${gen} kL${waterfrontBonus ? `(含临水+${def.waterfrontBonusGen || 45})` : ''} · 全城供需 ${dem}/${sup} (${loadPct}%)`,
        tx,
        midY,
        cardW - 104
      );
      // 实时电网/水压负载进度条
      const bw = cardW - 112;
      roundRect(ctx, tx, midY + 13, bw, 13, 6);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fill();
      roundRect(ctx, tx, midY + 13, Math.max(12, Math.round(bw * (loadPct / 100))), 13, 6);
      ctx.fillStyle = loadPct > 92 ? '#EF4444' : isPow ? '#FACC15' : '#0EA5E9';
      ctx.fill();
    } else if (role === 'service') {
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(
        `${style.badge} 覆盖半径 ${def.radius} 格 · 已守护 ${b.coveredBuildings || 0} 处分区 · 惠及 ${b.coveredPop || 0} 人`,
        tx,
        midY,
        cardW - 104
      );
      ctx.fillStyle = '#93C5FD';
      ctx.font = `600 10px ${FONT}`;
      const svcExtra = def.isUniversity
        ? `🎓 全城已转化 ${eng.stats.synergyCounts?.innovation || 0} 座生态科创园 · 教育覆盖 ${eng.stats.eduCoveragePct || 0}%`
        : `维护 -$${def.upkeep}/日 · 幸福 +${def.happyBonus || 0} · 全城基础服务覆盖 ${eng.stats.serviceCoveragePct || 0}%`;
      ctx.fillText(svcExtra, tx, midY + 21, cardW - 104);
    } else if (role === 'leisure') {
      ctx.fillStyle = '#86EFAC';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(
        `🌸 影响 ${def.radius} 格 · 惠及 ${b.coveredBuildings || 0} 处建筑${def.scrub ? ` · 吸污 -${def.scrub}` : ''}${def.tourism ? ` · 文旅 +$${def.tourism}/日` : ''}`,
        tx,
        midY,
        cardW - 104
      );
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(synergyBadges.length ? `已激活协同：${synergyBadges.join(' · ')}` : def.desc, tx, midY + 21, cardW - 104);
    } else if (role === 'transit') {
      ctx.fillStyle = '#7DD3FC';
      ctx.font = `700 10.5px ${FONT}`;
      if (def.isTrack) {
        const isMetro = def.trackType === 'metro';
        const elev = b.elevation || 0;
        const elevLbl = elev > 0 ? `+${elev}m 高架线` : elev < 0 ? `${elev}m 地下隧道` : '0m 地面双线';
        const netTiles = isMetro ? eng.stats.metroTiles || 0 : eng.stats.railTiles || 0;
        const activeTrains = isMetro ? (eng.metros || []).length : (eng.trains || []).length;
        ctx.fillText(
          `🚆 ${elevLbl}${b.isBridge ? ' · 跨河钢拱桥' : ''} · 全网 ${netTiles} 格 · 在线列车 ${activeTrains} 列`,
          tx,
          midY,
          cardW - 104
        );
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(
          activeTrains > 0
            ? `✨ 地铁/城际列车正在本线自动运行 · 可点击下方按钮一键切换标高`
            : `💡 再延伸 1 格连通轨道或衔接车站即可自动发车！`,
          tx,
          midY + 21,
          cardW - 104
        );
      } else if (def.isTransitStation) {
        ctx.fillText(
          `🚉 TOD 辐射 ${def.radius} 格 · 服务 ${b.coveredBuildings || 0} 处建筑 (${b.coveredPop || 0}人) · 客流 ${eng.stats.transitRidership || 0}`,
          tx,
          midY,
          cardW - 104
        );
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(
          `🚆 在线列车 ${(eng.trains || []).length + (eng.metros || []).length} 列 · 接驳双向铁路或轻轨线即可联动发车 · 文旅 +$${def.tourism || 0}/日`,
          tx,
          midY + 21,
          cardW - 104
        );
      } else if (b.id === 'highway') {
        const overlays = getTrackOverlays(tile);
        const ov = overlays[0] || null;
        const ovDef = ov ? FACILITY_MAP[ov.id] : null;
        const crossTxt = overlays.length >= 2
          ? ` · 🚧双轨立交(${overlays
              .map((o) => {
                const d = FACILITY_MAP[o.id];
                const e = o.elevation || 0;
                return `${d?.short || '轨交'}${e === 0 ? '平交' : e > 0 ? `+${e}m` : `${e}m`}`;
              })
              .join('+')})`
          : ov
            ? (ov.elevation || 0) === 0 && (b.elevation || 0) === 0
              ? ` · 🚧${ovDef?.short || '铁路'}平交道口`
              : (ov.elevation || 0) > 0
                ? ` · 🌉${ovDef?.short || '轨交'}+${ov.elevation}m上跨`
                : (ov.elevation || 0) < 0
                  ? ` · 🚇${ovDef?.short || '轨交'}${ov.elevation}m隧道`
                  : ` · 🌉上跨${ovDef?.short || '铁路'}`
            : '';
        ctx.fillText(
          `🛣 ${b.isBridge ? '跨河高速大桥' : (b.elevation || 0) > 0 ? '高架快速路' : '双向城市快速路'}${crossTxt} · 交通 ${eng.stats.trafficScore || 85}%`,
          tx,
          midY,
          cardW - 104
        );
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(
          overlays.length ? '✨ 公铁已连通！可点击下方按钮一键切换轨交标高（高架/平交/隧道）' : '⚡ 48×48 跨区物流与通勤动脉，显著分流中心城区车流并提升商业效率',
          tx,
          midY + 21,
          cardW - 104
        );
      } else {
        const overlays = getTrackOverlays(tile);
        const ov = overlays[0] || null;
        const ovDef = ov ? FACILITY_MAP[ov.id] : null;
        const crossTxt = overlays.length >= 2
          ? `🚧 双轨立交(${overlays
              .map((o) => {
                const d = FACILITY_MAP[o.id];
                const e = o.elevation || 0;
                return `${d?.short || '轨交'}${e === 0 ? '平交' : e > 0 ? `+${e}m` : `${e}m`}`;
              })
              .join('+')}) · `
          : ov
            ? (ov.elevation || 0) === 0
              ? `🚧 ${ovDef?.short || '铁路'}平交道口 · `
              : (ov.elevation || 0) > 0
                ? `🌉 ${ovDef?.short || '轨交'}+${ov.elevation}m上跨 · `
                : `🚇 ${ovDef?.short || '轨交'}${ov.elevation}m下穿 · `
            : '';
        ctx.fillText(
          `🛣 ${crossTxt}${b.roadConnected ? '已并入市政厅主干网 (+8%税)' : '⚠ 孤立路段（请连通主路）'} · 交通 ${eng.stats.trafficScore || 85}%`,
          tx,
          midY,
          cardW - 104
        );
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(
          overlays.length
            ? '✨ 公铁双向安全互通，列车经过自动落杆示警 · 可一键调整轨交标高'
            : b.id === 'bus_stop'
              ? `🚌 TOD 辐射 ${def.radius} 格 · 已服务 ${b.coveredBuildings || 0} 处商住建筑`
              : b.id === 'avenue'
                ? '🌿 林荫道自带 1.8 格吸污净化并缓解交通拥堵'
                : '💡 市长 Lv.2 起可一键升级为法式林荫大道，大幅减噪提速',
          tx,
          midY + 21,
          cardW - 104
        );
      }
    } else {
      // 市政厅 / 地标奇观特化 UX：五维城市评级概览
      const d = eng.stats.cityDimensions || {};
      ctx.fillStyle = '#FEF08A';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(
        b.id === 'city_hall'
          ? `🏅 综合 ${eng.stats.cityGrade} 级 (${eng.stats.cityScoreAvg}分) · 宜居${d.livability} 经济${d.economy} 生态${d.ecology} 交通${d.traffic} 科教${d.innovation}`
          : `✨ 奇观地标 · 全城幸福 +${def.globalHappy || 0} · 文旅 +$${def.tourism || 0}/日${def.globalScrub ? ` · 全城降污 -${def.globalScrub}` : ''}`,
        tx,
        midY,
        cardW - 104
      );
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(
        b.id === 'city_hall' ? `每日市政拨款 +$${eng.stats.revenueBreakdown?.grant || 65} · 应急水电 +${def.powerGen + (b.level - 1) * 16}` : def.desc,
        tx,
        midY + 21,
        cardW - 104
      );
    }

    // 实时市民/规划师点评语录（精简防挤压，清晰易读）
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 10px ${FONT}`;
    const noteLine =
      synergyBadges.length && (role === 'residential' || role === 'commercial')
        ? `${synergyBadges.slice(0, 2).join(' ')} · ${quote.length > 22 ? quote.slice(0, 21) + '…」' : quote}`
        : quote;
    ctx.fillText(noteLine, cx + 14, cy + 100, cardW - 28);

    // 底部特化交互动作按钮排（示范城观摩为只读学习模式，隐藏改造/拆除操作！）
    const actionBtns = [];
    if (game.visitingShowcase) {
      actionBtns.push({
        label: '📖 城规知识卡',
        btnId: '城规知识卡',
        col: '#7C3AED',
        disabled: false,
        fn: () => game.openKnowledgeForSelected(),
      });
      actionBtns.push({
        label: '📐 查看布局蓝图指南',
        btnId: '打开蓝图指南',
        col: '#0D9488',
        disabled: false,
        fn: () => game.openBlueprintGuide(game.showcaseTourDistrict),
      });
    } else {
      if (upgradeInfo.cost) {
        actionBtns.push({
          label: upgradeInfo.upgradeToAvenue ? `🌿 升林荫道 $${upgradeInfo.cost}` : `⬆ 升级 $${upgradeInfo.cost}`,
          btnId: '升级建筑',
          col: upgradeInfo.canUpgrade ? '#10B981' : '#334155',
          disabled: !upgradeInfo.canUpgrade,
          fn: () => game.upgradeSelected(),
        });
      }
      const tileOverlays = getTrackOverlays(tile);
      const elevOverlay = tileOverlays.find((ov) => {
        const d = FACILITY_MAP[ov.id];
        return !!(d?.isTrack && d.supportsElevation);
      });
      const elevTarget =
        def.isTrack && def.supportsElevation
          ? b
          : elevOverlay || null;
      if (elevTarget) {
        const curElev = elevTarget.elevation || 0;
        const isWaterTile = tile.terrain === 'water' || !!elevTarget.isBridge;
        const isCrossing = elevTarget !== b;
        if (curElev !== 10) {
          actionBtns.push({
            label: isCrossing ? '⬆轨高架 $20' : '⬆ 高架 $20',
            btnId: '轨道高架',
            col: eng.cash >= 20 ? '#0284C7' : '#334155',
            disabled: eng.cash < 20,
            fn: () => game.setSelectedTrackElevation(10),
          });
        }
        if (curElev !== 0) {
          actionBtns.push({
            label: isCrossing ? '━平交 $20' : '━ 地面 $20',
            btnId: '轨道地面',
            col: eng.cash >= 20 ? '#0EA5E9' : '#334155',
            disabled: eng.cash < 20,
            fn: () => game.setSelectedTrackElevation(0),
          });
        }
        if (curElev !== -10 && !isWaterTile) {
          actionBtns.push({
            label: isCrossing ? '⬇轨隧道 $20' : '⬇ 隧道 $20',
            btnId: '轨道隧道',
            col: eng.cash >= 20 ? '#4F46E5' : '#334155',
            disabled: eng.cash < 20,
            fn: () => game.setSelectedTrackElevation(-10),
          });
        }
      }
      if (specialAction) {
        const compactSp =
          specialAction.kind === 'ecoFilter'
            ? '✨ 滤网 $120'
            : eng.festivalCooldown > 0
              ? `🎆 冷却${eng.festivalCooldown}日`
              : '🎆 盛会 $180';
        actionBtns.push({
          label: compactSp,
          btnId: specialAction.kind === 'ecoFilter' ? '安装环保滤网' : '举办市民盛会',
          col: specialAction.canRun ? (specialAction.kind === 'ecoFilter' ? '#059669' : '#DB2777') : '#334155',
          disabled: !specialAction.canRun,
          fn: () => (specialAction.kind === 'ecoFilter' ? game.installEcoFilterSelected() : game.hostFestivalSelected()),
        });
      }
      if (b.id === 'city_hall') {
        actionBtns.push({
          label: '📖 法典',
          btnId: '法典',
          col: '#0284C7',
          disabled: false,
          fn: () => game.openRules('core'),
        });
        actionBtns.push({
          label: '🏛 财政',
          btnId: '市政',
          col: '#6366F1',
          disabled: false,
          fn: () => game.openOverlay('policy'),
        });
      }
      actionBtns.push({
        label: '📖 知识卡',
        btnId: '城规知识卡',
        col: '#7C3AED',
        disabled: false,
        fn: () => game.openKnowledgeForSelected(),
      });
      if (!def.indestructible || tileOverlays.length) {
        const topOv = tileOverlays.length
          ? tileOverlays.reduce((best, cur) => ((cur.elevation || 0) >= (best.elevation || 0) ? cur : best))
          : null;
        const ovDef = topOv ? FACILITY_MAP[topOv.id] : null;
        const refund = ovDef ? Math.round((ovDef.cost || 60) * 0.5) : Math.round(def.cost * 0.5);
        actionBtns.push({
          label: ovDef ? `拆轨 +$${refund}` : `拆除 +$${refund}`,
          btnId: '拆除当前',
          col: '#DC2626',
          disabled: false,
          fn: () => game.bulldozeSelected(),
        });
      }
    }

    const rowY = cy + 118;
    const gap = 6;
    const bw = Math.floor((cardW - 24 - gap * (actionBtns.length - 1)) / Math.max(1, actionBtns.length));
    actionBtns.forEach((ab, i) => {
      const bx = cx + 12 + i * (bw + gap);
      roundRect(ctx, bx, rowY, bw, 32, 9);
      ctx.fillStyle = ab.col;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(ab.label, bx + bw / 2, rowY + 16.5, bw - 8);
      this._addBtn(bx, rowY, bw, 32, ab.btnId, ab.fn, ab.disabled);
    });
    ctx.restore();
  }

  // ============ 8. 章节 01 开场画卷 & 交互式引导层（顾问气泡 + 任务胶囊 + 动效小手） ============

  _renderChapterIntro(ctx, game, H) {
    const W = this.W;
    const g = game.guideline;
    const st = g.currentStep;
    const alpha = g.introTimer < 0.25 ? g.introTimer / 0.25 : g.introTimer > 1.85 ? Math.max(0, (2.2 - g.introTimer) / 0.35) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(10, 18, 12, 0.52)';
    ctx.fillRect(0, 0, W, H);

    const cy = H * 0.48;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(st.chapter, W / 2, cy - 160);

    const lg = ctx.createLinearGradient(W * 0.15, 0, W * 0.85, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, 'rgba(255,255,255,0.88)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = lg;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(W * 0.15, cy - 134);
    ctx.lineTo(W * 0.85, cy - 134);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('章节', W / 2, cy - 114);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(`-  ${st.chapterTitle}  -`, W / 2, cy - 82);

    const introImg = this.assets ? this.assets.getSheet('intro') : null;
    const iw = Math.min(360, W - 48);
    const ih = Math.min(236, Math.round(H * 0.38));
    const ix = (W - iw) / 2;
    const iy = cy - 46;
    if (introImg) {
      ctx.save();
      roundRect(ctx, ix, iy, iw, ih, 26);
      ctx.clip();
      ctx.drawImage(introImg, ix, iy, iw, ih);
      const fg = ctx.createRadialGradient(W / 2, iy + ih / 2, iw * 0.25, W / 2, iy + ih / 2, iw * 0.62);
      fg.addColorStop(0, 'rgba(0,0,0,0)');
      fg.addColorStop(1, 'rgba(10,18,12,0.72)');
      ctx.fillStyle = fg;
      ctx.fillRect(ix, iy, iw, ih);
      ctx.restore();
    }

    roundRect(ctx, W / 2 - 96, iy + ih + 14, 192, 26, 13);
    ctx.fillStyle = 'rgba(10, 18, 28, 0.62)';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText('轻触屏幕立即开始建城', W / 2, iy + ih + 27);
    ctx.restore();
  }

  _renderGuideline(ctx, game, H) {
    const g = game.guideline;
    const st = g.currentStep;
    if (!st) return;
    const t = game.vfx.time;
    const eng = game.engine;

    // 1) 上方顾问立绘对话卡片（横屏避开信息面板与顶部栏，竖屏保留经典左上布局）
    if (!game.buildPanel) {
      const cardX = this.isLandscape ? (game.infoPanelOpen || game.overlayMode !== 'normal' ? 236 : 16) : 12;
      const cardY = this.isLandscape ? 58 : 108;
      const cardW = 326;
      const cardH = 66;

      roundRect(ctx, cardX + 26, cardY, cardW - 26, cardH, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.9)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const advSp = this.assets ? this.assets.getSprite('adv_secretary') : null;
      if (advSp) {
        const aw = 78;
        const ah = aw * (advSp.h / advSp.w);
        ctx.drawImage(advSp.img, advSp.x, advSp.y, advSp.w, advSp.h, cardX - 2, cardY + cardH - ah + 2, aw, ah);
      }

      const speech = st.speech(eng.cityName);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1E293B';
      ctx.font = `600 12px ${FONT}`;
      const lines = [speech.slice(0, 18), speech.slice(18, 36), speech.slice(36)].filter(Boolean);
      lines.slice(0, 3).forEach((ln, idx) => {
        ctx.fillText(ln, cardX + 78, cardY + 18 + idx * 17, cardW - 88);
      });

      const skipX = cardX + cardW - 62;
      const skipY = cardY + cardH + 6;
      roundRect(ctx, skipX, skipY, 62, 22, 11);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText('跳过 >>', skipX + 31, skipY + 11.5);
      this._addBtn(skipX, skipY, 62, 22, '跳过引导', () => game.skipGuideline());
    }

    // 2) 左下角实时引导任务胶囊（横屏置于底部管理栏正上方）
    if (!game.buildPanel && st.id !== 'road') {
      const prog = g.getProgress(eng);
      const ready = g.readyToClaim || st.id === 'finale';
      const pillY = this.isLandscape ? H - 118 : H - 150;
      const text =
        st.id === 'finale'
          ? `🎁 领取 $${GUIDELINE_REWARD} 建城启动金`
          : `${st.shortTask} (${prog.cur}/${prog.target})`;
      ctx.font = `800 13px ${FONT}`;
      const pw = Math.min(268, Math.max(198, ctx.measureText(text).width + 74));

      roundRect(ctx, 16, pillY, pw, 44, 22);
      ctx.fillStyle = ready ? 'rgba(22, 163, 74, 0.94)' : 'rgba(15, 29, 52, 0.84)';
      ctx.fill();
      ctx.strokeStyle = ready ? '#86EFAC' : 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.arc(38, pillY + 22, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText('💵', 38, pillY + 23);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(text, 64, pillY + 22.5, pw - 74);

      if (ready) {
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(16 + pw - 6, pillY + 22, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 16px ${FONT}`;
        ctx.fillText('✓', 16 + pw - 6, pillY + 23);
      }

      this._uiRects.missionPill = { x: 16, y: pillY, w: pw, h: 44 };
      this._addBtn(16, pillY, pw, 44, st.id === 'finale' ? '领取引导奖励' : '引导任务', () => game.focusGuidelineAction());
    }

    // 3) 智能动效指引小手
    if (this._confirmBtnRect) {
      this._drawPointerHand(ctx, this._confirmBtnRect.x, this._confirmBtnRect.y + 8, t);
    } else if (g.readyToClaim || st.id === 'visit' || st.id === 'finale') {
      const mp = this._uiRects.missionPill;
      if (mp) this._drawPointerHand(ctx, mp.x + mp.w - 10, mp.y + mp.h + 4, t);
    } else if (!game.buildPanel) {
      const btnKey =
        st.id === 'road'
          ? 'btn:road'
          : st.id === 'residential'
            ? 'btn:zones'
            : this.isLandscape
              ? st.id === 'power'
                ? 'btn:power'
                : 'btn:water'
              : 'btn:services_menu';
      const rect = this._uiRects[btnKey];
      if (rect) this._drawPointerHand(ctx, rect.x + rect.w * 0.55, rect.y + rect.h * 0.6, t);
    } else if (game.buildPanel === 'services_menu') {
      const key = st.id === 'power' ? 'svc:power' : 'svc:water';
      const rect = this._uiRects[key];
      if (rect) this._drawPointerHand(ctx, rect.x + rect.w * 0.55, rect.y + rect.h * 0.5, t);
    } else if (game.buildPanel === 'road' && !game.pendingRoad) {
      const targets = g.getTargetTiles(eng);
      if (targets.length >= 2) {
        const p0 = this.gridToScreen(targets[0].x, targets[0].y, game.camera, H);
        const p1 = this.gridToScreen(targets[targets.length - 1].x, targets[targets.length - 1].y, game.camera, H);
        const slide = (Math.sin(t * 2.4 - Math.PI / 2) + 1) * 0.5;
        this._drawPointerHand(ctx, p0[0] + (p1[0] - p0[0]) * slide, p0[1] + (p1[1] - p0[1]) * slide, t);
      }
    } else if (game.buildPanel && !game.pendingPlacement && st.facility) {
      const rect = this._uiRects[`fac:${st.facility}`];
      if (rect) this._drawPointerHand(ctx, rect.x + rect.w * 0.55, rect.y + rect.h * 0.5, t);
    }
  }

  _drawPointerHand(ctx, x, y, t) {
    const bob = Math.sin(t * 6.2) * 5;
    const hx = x + 6;
    const hy = y + 8 + bob;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-0.35);

    const rp = posMod(t * 1.6, 1);
    ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 1 - rp) * 0.9})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-4, -8, Math.max(0.5, 4 + rp * 14), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FDBA8C';
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -6, -12, 7.5, 18, 3.8);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -9, 2, 18, 15, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ============ 9. 示范大都会交互式导览控件（实时全资源遥测 + 7 大蓝图分区一键飞往 + 复制为可玩预设 + 返回钮 ↩） ============

  _renderShowcaseControls(ctx, game, H) {
    const W = this.W;
    const t = game.vfx.time;
    const eng = game.activeEngine;
    const st = eng ? eng.stats : {};
    const bp = eng ? analyzeCityBlueprint(eng) : null;
    const mapName = eng?.mapDef?.name || '天际湾大都会';

    // 1) 顶部示范城全资源遥测卡 + 快捷操作排（宽屏占顶部空置栏位并自动避让左侧信息视图栏，绝不重叠！）
    const infoOpen = this.isLandscape && (game.infoPanelOpen || game.overlayMode !== 'normal');
    const cardX = this.isLandscape ? (infoOpen ? 232 : 58) : 14;
    const cardY = this.isLandscape ? 10 : 106;
    const cardW = this.isLandscape ? Math.min(448, Math.max(300, W - cardX - 182)) : Math.min(352, W - 24);
    const cardH = 82;

    ctx.save();
    roundRect(ctx, cardX + 24, cardY, cardW - 24, cardH, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.62)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const advSp = this.assets ? this.assets.getSprite('adv_secretary') : null;
    if (advSp) {
      const aw = 64;
      const ah = aw * (advSp.h / advSp.w);
      ctx.drawImage(advSp.img, advSp.x, advSp.y, advSp.w, advSp.h, cardX - 4, cardY + cardH - ah + 4, aw, ah);
    }

    const tx = cardX + 66;
    const textMaxW = cardW - 76;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText(`🌆 ${mapName}·全资源示范城 (${st.cityGrade || 'S'}级 ${st.cityScoreAvg || 100}分)`, tx, cardY + 16, textMaxW);

    ctx.fillStyle = '#7DD3FC';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(
      `🏛 ${bp ? `${bp.builtTypes}/${bp.totalTypes}` : '46/46'}设施 · 🗺 ${st.unlockedSectors || 16}/36区 · ⚡绿电${bp ? bp.cleanPct : 90}% · 点建筑看协同`,
      tx,
      cardY + 34,
      textMaxW
    );

    const bpActive = game.overlayMode === 'blueprint';
    const actBtns = [
      { label: '📐 蓝图指南', id: '蓝图指南', col: '#0284C7', fn: () => game.openBlueprintGuide(game.showcaseTourDistrict) },
      { label: bpActive ? '🗺 蓝图叠层:开' : '🗺 蓝图叠层', id: '蓝图:地图叠层', col: bpActive ? '#0D9488' : '#334155', fn: () => game.toggleBlueprintOverlay() },
      { label: '🚀 载入为我的城', id: '示范城开局', col: '#059669', fn: () => game.startFromShowcasePreset(eng?.mapId) },
    ];
    const bGap = 5;
    const bw = Math.floor((textMaxW - bGap * 2) / 3);
    actBtns.forEach((ab, i) => {
      const bx = tx + i * (bw + bGap);
      const by = cardY + 48;
      roundRect(ctx, bx, by, bw, 26, 8);
      ctx.fillStyle = ab.col;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillText(ab.label, bx + bw / 2, by + 13.5, bw - 6);
      this._addBtn(bx, by, bw, 26, ab.id, ab.fn);
    });

    // 2) 底部交互式 7 大蓝图分区导览条（轻点直飞各自然资源区与地标群！）
    const stripRightLimit = W - 92;
    const stripX = 12;
    const stripW = Math.max(240, stripRightLimit - stripX);
    const activeTourDist = game.showcaseTourDistrict ? BLUEPRINT_DISTRICT_BY_ID[game.showcaseTourDistrict] : null;

    if (this.isLandscape) {
      const stripH = 42;
      const stripY = H - stripH - 14;
      roundRect(ctx, stripX, stripY, stripW, stripH, 13);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const cGap = 5;
      const cw = Math.floor((stripW - 14 - cGap * (BLUEPRINT_DISTRICTS.length - 1)) / BLUEPRINT_DISTRICTS.length);
      BLUEPRINT_DISTRICTS.forEach((d, idx) => {
        const cx = stripX + 7 + idx * (cw + cGap);
        const cy = stripY + 6;
        const active = game.showcaseTourDistrict === d.id;
        roundRect(ctx, cx, cy, cw, stripH - 12, 9);
        ctx.fillStyle = active ? `${d.color}55` : 'rgba(30, 41, 59, 0.92)';
        ctx.fill();
        ctx.strokeStyle = active ? '#FFFFFF' : `${d.color}88`;
        ctx.lineWidth = active ? 1.6 : 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(`${d.icon} ${d.short}`, cx + cw / 2, cy + (stripH - 12) / 2 + 0.5, cw - 6);
        this._addBtn(cx, cy, cw, stripH - 12, `导览:${d.short}`, () => game.focusBlueprintDistrict(d.id));
      });

      if (activeTourDist && !game.selectedTile) {
        const noteY = stripY - 36;
        const noteW = Math.min(stripW, 680);
        roundRect(ctx, stripX, noteY, noteW, 30, 10);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.fill();
        ctx.strokeStyle = activeTourDist.color;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        const titleTxt = `${activeTourDist.code} ${activeTourDist.icon} ${activeTourDist.name}`;
        ctx.font = `800 11px ${FONT}`;
        const pillW = Math.min(210, Math.ceil(ctx.measureText(titleTxt).width + 16));
        roundRect(ctx, stripX + 6, noteY + 4, pillW, 22, 7);
        ctx.fillStyle = `${activeTourDist.color}38`;
        ctx.fill();
        ctx.strokeStyle = activeTourDist.color;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(titleTxt, stripX + 14, noteY + 15.5, pillW - 14);
        ctx.fillStyle = '#E2E8F0';
        ctx.font = `600 10.5px ${FONT}`;
        ctx.fillText(
          `${activeTourDist.synergyBadges.join(' · ')}`,
          stripX + pillW + 16,
          noteY + 15.5,
          noteW - pillW - 26
        );
      }
    } else {
      // 移动端竖屏：双行紧凑 4+3 分区导览条（上方附高对比当前分区解说条）
      const stripH = 72;
      const stripY = H - stripH - 16;
      if (activeTourDist && !game.selectedTile) {
        const noteY = stripY - 32;
        roundRect(ctx, stripX, noteY, stripW, 26, 9);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.fill();
        ctx.strokeStyle = activeTourDist.color;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(
          `${activeTourDist.code} ${activeTourDist.name} · ${activeTourDist.synergyBadges[0]}`,
          stripX + 9,
          noteY + 13.5,
          stripW - 18
        );
      }
      roundRect(ctx, stripX, stripY, stripW, stripH, 13);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      const row1 = BLUEPRINT_DISTRICTS.slice(0, 4);
      const row2 = BLUEPRINT_DISTRICTS.slice(4);
      [row1, row2].forEach((row, rIdx) => {
        const cGap = 4;
        const cw = Math.floor((stripW - 12 - cGap * (row.length - 1)) / row.length);
        row.forEach((d, cIdx) => {
          const cx = stripX + 6 + cIdx * (cw + cGap);
          const cy = stripY + 6 + rIdx * 32;
          const active = game.showcaseTourDistrict === d.id;
          roundRect(ctx, cx, cy, cw, 28, 8);
          ctx.fillStyle = active ? `${d.color}55` : 'rgba(30, 41, 59, 0.92)';
          ctx.fill();
          ctx.strokeStyle = active ? '#FFFFFF' : `${d.color}88`;
          ctx.lineWidth = active ? 1.5 : 1;
          ctx.stroke();
          ctx.textAlign = 'center';
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `800 10px ${FONT}`;
          ctx.fillText(`${d.icon}${d.short}`, cx + cw / 2, cy + 14.5, cw - 4);
          this._addBtn(cx, cy, cw, 28, `导览:${d.short}`, () => game.focusBlueprintDistrict(d.id));
        });
      });
    }
    ctx.restore();

    // 3) 右下角单枚光泽蓝色圆形返回钮 ↩（保持按钮 ID「返回城市」100% 兼容）
    const bx = W - 46;
    const by = H - 48;
    const r = 28;
    const pulse = 1 + Math.sin(t * 5) * 0.08;
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, (r + 5) * pulse, 0, Math.PI * 2);
    ctx.stroke();

    const g = ctx.createLinearGradient(bx, by - r, bx, by + r);
    g.addColorStop(0, '#38BDF8');
    g.addColorStop(1, '#0284C7');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 26px ${FONT}`;
    ctx.fillText('↩', bx, by + 2);
    ctx.restore();
    this._addBtn(bx - r, by - r, r * 2, r * 2, '返回城市', () => game.exitShowcase());
  }

  // ============ 10. 「城市观摩 · 全资源示范城蓝图」确认弹窗 & 圆形天际线传送门 ============

  _renderVisitConfirmModal(ctx, game, H) {
    const W = this.W;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
    ctx.fillRect(0, 0, W, H);

    const mw = Math.min(410, W - 28);
    const mh = 266;
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#F0F9FF';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    roundRect(ctx, mx, my, mw, 46, 18);
    const hg = ctx.createLinearGradient(mx, my, mx, my + 46);
    hg.addColorStop(0, '#38BDF8');
    hg.addColorStop(1, '#0284C7');
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.fillRect(mx, my + 24, mw, 22);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 17px ${FONT}`;
    ctx.fillText('城市观摩 · 46/46 全资源示范城', W / 2, my + 24);
    this._drawCloseBtn(ctx, mx + mw - 40, my + 8, () => game.closeOverlay());

    ctx.fillStyle = '#1E293B';
    ctx.font = `700 13.5px ${FONT}`;
    ctx.fillText('16/36 行政区全资源示范大都会（S级 100分）', W / 2, my + 74);

    ctx.fillStyle = '#475569';
    ctx.font = `600 11.5px ${FONT}`;
    ctx.fillText('完整陈列：46类设施 · 3大自然度假村 · 2大湖心奇观', W / 2, my + 98);
    ctx.fillText('6座世界奇观 · +10m高架轻轨环线 · 海绵泵站与零碳科创', W / 2, my + 118);

    // 主按钮：确认观摩（保持按钮 ID「确认观摩」100% 兼容）
    const bw = mw - 56;
    const bh = 42;
    const bx = mx + 28;
    const by = my + 142;
    roundRect(ctx, bx, by, bw, bh, 12);
    const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
    bg.addColorStop(0, '#65A30D');
    bg.addColorStop(1, '#4D7C0F');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#BEF264';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${FONT}`;
    ctx.fillText('🌆 进入示范城自由观摩', W / 2, by + bh / 2);
    this._addBtn(bx, by, bw, bh, '确认观摩', () => game.enterShowcase());

    // 次排双按钮：打开布局蓝图指南 | 直接以示范城预设开局
    const subY = by + bh + 12;
    const subW = Math.floor((bw - 10) / 2);
    roundRect(ctx, bx, subY, subW, 40, 11);
    ctx.fillStyle = '#0284C7';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 12.5px ${FONT}`;
    ctx.fillText('📐 布局蓝图指南', bx + subW / 2, subY + 20.5);
    this._addBtn(bx, subY, subW, 40, '打开蓝图指南', () => game.openBlueprintGuide());

    const bx2 = bx + subW + 10;
    roundRect(ctx, bx2, subY, subW, 40, 11);
    ctx.fillStyle = '#7C3AED';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 12.5px ${FONT}`;
    ctx.fillText('🚀 示范城预设开局', bx2 + subW / 2, subY + 20.5);
    this._addBtn(bx2, subY, subW, 40, '示范城开局', () => game.startFromShowcasePreset());
  }

  _renderPortalWipe(ctx, portal, H, t) {
    const W = this.W;
    const p = Math.min(1, portal.t / portal.dur);
    const alpha = portal.phase === 'in' ? p : 1 - p;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0B2F52');
    bg.addColorStop(0.5, '#2587B0');
    bg.addColorStop(1, '#68DFCE');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H * 0.46;
    const r = 118 + Math.sin(alpha * Math.PI * 0.5) * 14;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fill();

    const portalImg = this.assets ? this.assets.getSheet('portal') : null;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    if (portalImg) {
      ctx.drawImage(portalImg, cx - r, cy - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.restore();

    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10 + t * 1.2;
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (r + 28), cy + Math.sin(a) * (r + 28), 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ============ 11. 飞向顶部 HUD 的金币/绿钞/XP粉星/蓝人口流光 ============

  _renderHudFlyers(ctx, vfx) {
    for (const f of vfx.hudFlyers) {
      if (f.delay > 0) continue;
      const p = Math.min(1, f.t / f.dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const x = f.x0 + (f.x1 - f.x0) * ease;
      const y = f.y0 + (f.y1 - f.y0) * ease - Math.sin(p * Math.PI) * 38;
      ctx.save();
      if (f.kind === 'bill') {
        roundRect(ctx, x - 9, y - 5, 18, 10, 3);
        ctx.fillStyle = '#22C55E';
        ctx.fill();
        ctx.strokeStyle = '#DCFCE7';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (f.kind === 'xp') {
        ctx.fillStyle = '#F472B6';
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      } else if (f.kind === 'pop') {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(x, y, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FEF9C3';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _renderBanners(ctx, game) {
    const W = this.W;
    const baseTop = game.visitingShowcase
      ? this.isLandscape
        ? 100
        : 200
      : this.isLandscape
        ? 58
        : 186;
    const bw = Math.min(360, W - 96);
    const bx = (W - bw) / 2;
    game.vfx.banners.forEach((b, i) => {
      const a = b.t < 0.2 ? b.t / 0.2 : b.t > b.dur - 0.35 ? Math.max(0, (b.dur - b.t) / 0.35) : 1;
      const y = baseTop + i * 50;
      ctx.save();
      ctx.globalAlpha = a;
      roundRect(ctx, bx, y, bw, 42, 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = b.color;
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(b.text, W / 2, y + (b.sub ? 15 : 21), bw - 18);
      if (b.sub) {
        ctx.fillStyle = '#E2E8F0';
        ctx.font = `600 10.5px ${FONT}`;
        ctx.fillText(b.sub, W / 2, y + 31, bw - 18);
      }
      ctx.restore();
    });
  }

  // ============ 12. 完整市政弹窗（财政法令 / 晋升任务 / 请愿 / 菜单 / 地图首页，全宽屏居中自适应） ============

  _renderPolicyModal(ctx, game, H) {
    const W = this.W;
    const eng = game.engine;
    const st = eng.stats;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, 0, W, H);

    const mw = Math.min(480, W - 32);
    const mh = Math.min(568, H - 30);
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText('🏛 市政财政与法令', mx + 20, my + 28);
    this._drawCloseBtn(ctx, mx + mw - 46, my + 12, () => game.closeOverlay());
    ctx.textAlign = 'left';

    const revY = my + 54;
    roundRect(ctx, mx + 16, revY, mw - 32, 86, 12);
    ctx.fillStyle = 'rgba(30,41,59,0.88)';
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.font = `700 12.5px ${FONT}`;
    ctx.fillText(`日收入 +$${st.revenue} · 日支出 -$${st.upkeep} · 净收益 ${st.netIncome >= 0 ? '+' : ''}$${st.netIncome}/日`, mx + 28, revY + 28);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText(
      `税率 ${eng.taxRate}% · 幸福 ${st.happiness}% · 交通 ${st.trafficScore || 85}% · 绿电 ${Math.round((st.cleanEnergyRatio || 0) * 100)}%`,
      mx + 28,
      revY + 58
    );

    const taxY = revY + 102;
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('市民与企业税率', mx + 18, taxY);

    const tw = (mw - 48) / 3;
    TAX_LEVELS.forEach((tx, idx) => {
      const bx = mx + 16 + idx * (tw + 8);
      const active = eng.taxRate === tx.rate;
      roundRect(ctx, bx, taxY + 14, tw, 46, 10);
      ctx.fillStyle = active ? '#0284C7' : 'rgba(30,41,59,0.9)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(tx.label, bx + tw / 2, taxY + 37);
      this._addBtn(bx, taxY + 14, tw, 46, `税率:${tx.rate}%`, () => game.setTaxRate(tx.rate));
    });

    const polY = taxY + 76;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('市政法令（实时生效）', mx + 18, polY);

    POLICIES.forEach((p, idx) => {
      const stepY = mh < 550 ? 44 : 49;
      const py = polY + 12 + idx * stepY;
      const locked = p.tier > eng.mayorTier;
      const on = !!eng.policies[p.id];
      roundRect(ctx, mx + 16, py, mw - 32, stepY - 6, 10);
      ctx.fillStyle = on ? 'rgba(6, 78, 59, 0.78)' : 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = locked ? '#64748B' : '#F8FAFC';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`${p.name}（$${p.upkeep}/日）`, mx + 28, py + 14);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 10px ${FONT}`;
      ctx.fillText(p.desc, mx + 28, py + 28);

      const swX = mx + mw - 86;
      roundRect(ctx, swX, py + 6, 60, 26, 13);
      ctx.fillStyle = locked ? '#334155' : on ? '#10B981' : '#475569';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(locked ? `Lv.${p.tier}` : on ? '已启用' : '启用', swX + 30, py + 19);
      this._addBtn(mx + 16, py, mw - 32, stepY - 6, `法令:${p.name}`, () => game.togglePolicy(p.id), locked);
    });

    const bondY = my + mh - 50;
    const canBond = eng.bonds.length < 2;
    const needBailout = eng.cash < 0;
    if (needBailout) {
      const halfW = (mw - 40) / 2;
      roundRect(ctx, mx + 16, bondY, halfW, 38, 11);
      ctx.fillStyle = canBond ? '#B45309' : '#334155';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEF3C7';
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(canBond ? `💰 市政债 +$1500 (${eng.bonds.length}/2)` : '债券上限 (2/2)', mx + 16 + halfW / 2, bondY + 19);
      this._addBtn(mx + 16, bondY, halfW, 38, '发行市政债', () => game.issueBond(), !canBond);

      const bx2 = mx + 24 + halfW;
      roundRect(ctx, bx2, bondY, halfW, 38, 11);
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText('🆘 市议会纾困 +$1200', bx2 + halfW / 2, bondY + 19);
      this._addBtn(bx2, bondY, halfW, 38, '应急纾困', () => game.applyBailout());
    } else {
      roundRect(ctx, mx + 16, bondY, mw - 32, 38, 11);
      ctx.fillStyle = canBond ? '#B45309' : '#334155';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEF3C7';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(canBond ? `💰 发行市政建设债券 +$1,500（在贷 ${eng.bonds.length}/2）` : '市政债券已达上限（2/2）', W / 2, bondY + 19);
      this._addBtn(mx + 16, bondY, mw - 32, 38, '发行市政债', () => game.issueBond(), !canBond);
    }
  }

  _renderQuestsModal(ctx, game, H) {
    const W = this.W;
    const eng = game.engine;
    const curTier = MAYOR_TIERS[Math.max(0, eng.mayorTier - 1)];
    const nextTier = MAYOR_TIERS[eng.mayorTier] || null;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, 0, W, H);

    const mw = Math.min(480, W - 32);
    const mh = Math.min(572, H - 30);
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText('📋 市长晋升与建设目标', mx + 20, my + 28);
    this._drawCloseBtn(ctx, mx + mw - 46, my + 12, () => game.closeOverlay());
    ctx.textAlign = 'left';

    const ty = my + 54;
    roundRect(ctx, mx + 16, ty, mw - 32, 74, 12);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fill();
    ctx.fillStyle = curTier.badgeColor;
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText(`当前头衔：Lv.${curTier.tier} ${curTier.title}`, mx + 28, ty + 24);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 11.5px ${FONT}`;
    ctx.fillText(nextTier ? `下一级 Lv.${nextTier.tier} ${nextTier.title}：${nextTier.reqText}` : '🏆 已荣膺最高「国际名城」传奇市长！', mx + 28, ty + 52);

    const quests = eng.getQuestStates();
    const listY = ty + 88;
    const rowH = Math.min(54, Math.floor((mh - 156) / quests.length));
    quests.forEach((q, idx) => {
      const y = listY + idx * rowH;
      roundRect(ctx, mx + 16, y, mw - 32, rowH - 6, 10);
      ctx.fillStyle = q.canClaim ? 'rgba(6, 95, 70, 0.8)' : 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = q.claimed ? '#64748B' : '#F8FAFC';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`${q.claimed ? '✓ ' : ''}${q.title} · ${q.desc}`, mx + 26, y + (rowH - 6) * 0.36);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(`进度：${q.progressText}`, mx + 26, y + (rowH - 6) * 0.74);

      const bx = mx + mw - 96;
      roundRect(ctx, bx, y + 7, 72, rowH - 20, 8);
      ctx.fillStyle = q.canClaim ? '#10B981' : '#334155';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(q.canClaim ? `领 $${q.reward}` : q.claimed ? '已完成' : `$${q.reward}`, bx + 36, y + (rowH - 6) / 2);
      if (q.canClaim) this._addBtn(mx + 16, y, mw - 32, rowH - 6, `领取:${q.title}`, () => game.claimQuest(q.id));
    });
  }

  _renderEventModal(ctx, game, H) {
    const W = this.W;
    const ev = game.engine.pendingEvent;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, W, H);
    const mw = 424;
    const mh = ev.isHearing ? 336 : 292;
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2;
    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = ev.isHearing ? '#38BDF8' : '#FBBF24';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = ev.isHearing ? '#7DD3FC' : '#FDE047';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText(ev.isHearing ? '🏛 城市规划听证会 · 城规实战决策' : '🔔 市民请愿', mx + 22, my + 28);
    this._drawCloseBtn(ctx, mx + mw - 46, my + 12, () => game.closeOverlay());
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 18.5px ${FONT}`;
    ctx.fillText(ev.title, mx + 22, my + 60, mw - 44);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 12.5px ${FONT}`;
    const descLines = wrapLines(ctx, ev.desc, mw - 44, 3);
    descLines.forEach((ln, i) => ctx.fillText(ln, mx + 22, my + 90 + i * 19));

    if (ev.knowledgeNote) {
      const ky = my + 150;
      roundRect(ctx, mx + 20, ky, mw - 40, 44, 10);
      ctx.fillStyle = 'rgba(14, 116, 144, 0.25)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#BAE6FD';
      ctx.font = `600 10.5px ${FONT}`;
      const kLines = wrapLines(ctx, `💡 ${ev.knowledgeNote}`, mw - 56, 2);
      kLines.forEach((ln, i) => ctx.fillText(ln, mx + 28, ky + 14 + i * 16));
    }

    const btnTop = my + mh - 122;
    roundRect(ctx, mx + 20, btnTop, mw - 40, 48, 12);
    ctx.fillStyle = '#0284C7';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 13.5px ${FONT}`;
    ctx.fillText(ev.choiceA.label, W / 2, btnTop + 24);
    this._addBtn(mx + 20, btnTop, mw - 40, 48, '批示A', () => game.resolveEvent('A'));

    roundRect(ctx, mx + 20, btnTop + 58, mw - 40, 48, 12);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 13.5px ${FONT}`;
    ctx.fillText(ev.choiceB.label, W / 2, btnTop + 82);
    this._addBtn(mx + 20, btnTop + 58, mw - 40, 48, '批示B', () => game.resolveEvent('B'));
  }

  // ============ 12.5 《市长法典》完整规则手册 & 五维城市体检弹窗 ============

  _renderRulesModal(ctx, game, H) {
    const W = this.W;
    const eng = game.engine;
    const st = eng.stats;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(0, 0, W, H);

    const mw = Math.min(520, W - 32);
    const mh = Math.min(600, H - 28);
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 17.5px ${FONT}`;
    ctx.fillText('📖 市长法典 · 完整规则与五维体检', mx + 18, my + 28);
    this._drawCloseBtn(ctx, mx + mw - 44, my + 12, () => game.closeOverlay());

    // 顶部五维城市综合评级面板
    const dashY = my + 52;
    roundRect(ctx, mx + 14, dashY, mw - 28, 128, 14);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.fill();
    ctx.strokeStyle = `${st.cityGradeColor || '#38BDF8'}66`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 左侧大号等级勋章（S/A/B/C）
    const gCx = mx + 56;
    const gCy = dashY + 54;
    ctx.fillStyle = `${st.cityGradeColor || '#38BDF8'}22`;
    ctx.beginPath();
    ctx.arc(gCx, gCy, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = st.cityGradeColor || '#38BDF8';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = st.cityGradeColor || '#38BDF8';
    ctx.font = `900 28px ${FONT}`;
    ctx.fillText(st.cityGrade || 'B', gCx, gCy - 2);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText(`${st.cityScoreAvg || 65}分`, gCx, gCy + 20);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 9.5px ${FONT}`;
    ctx.fillText(st.cityGradeTitle || '稳健成长新城', gCx, dashY + 108);

    // 右侧 5 维度实时进度条
    const dims = st.cityDimensions || {};
    const dimList = [
      { lbl: '宜居', val: dims.livability || 70, col: '#10B981' },
      { lbl: '经济', val: dims.economy || 60, col: '#F59E0B' },
      { lbl: '生态', val: dims.ecology || 75, col: '#22C55E' },
      { lbl: '交通', val: dims.traffic || 85, col: '#38BDF8' },
      { lbl: '科教', val: dims.innovation || 40, col: '#A78BFA' },
    ];
    dimList.forEach((dm, i) => {
      const ry = dashY + 18 + i * 21;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(dm.lbl, mx + 104, ry);
      const bx = mx + 138;
      const bw = mw - 196;
      roundRect(ctx, bx, ry - 5, bw, 10, 5);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fill();
      roundRect(ctx, bx, ry - 5, Math.max(10, Math.round(bw * (dm.val / 100))), 10, 5);
      ctx.fillStyle = dm.col;
      ctx.fill();
      ctx.textAlign = 'right';
      ctx.fillStyle = dm.col;
      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillText(String(dm.val), mx + mw - 24, ry);
    });

    // 6 大规则标签切换条（自适应数量，含「征伐」罗马城邦战规则！）
    const tabY = dashY + 140;
    const tGap = 5;
    const tw = Math.floor((mw - 28 - (MAYOR_RULEBOOK_TABS.length - 1) * tGap) / MAYOR_RULEBOOK_TABS.length);
    MAYOR_RULEBOOK_TABS.forEach((tb, i) => {
      const bx = mx + 14 + i * (tw + tGap);
      const active = game.rulesTab === tb.id;
      roundRect(ctx, bx, tabY, tw, 30, 9);
      ctx.fillStyle = active ? '#0284C7' : 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.strokeStyle = active ? '#7DD3FC' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#FFFFFF' : '#CBD5E1';
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(tb.short, bx + tw / 2, tabY + 15.5);
      this._addBtn(bx, tabY, tw, 30, `规则:${tb.short}`, () => game.setRulesTab(tb.id));
    });

    // 当前标签规则正文卡片
    const curTab = MAYOR_RULEBOOK_TABS.find((t) => t.id === game.rulesTab) || MAYOR_RULEBOOK_TABS[0];
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7DD3FC';
    ctx.font = `800 13.5px ${FONT}`;
    ctx.fillText(curTab.title, mx + 18, tabY + 48);

    const cardStart = tabY + 62;
    const availH = my + mh - cardStart - 54;
    const secGap = 7;
    const secH = Math.floor((availH - secGap * Math.max(0, curTab.sections.length - 1)) / curTab.sections.length);
    curTab.sections.forEach((sec, idx) => {
      const sy = cardStart + idx * (secH + secGap);
      roundRect(ctx, mx + 14, sy, mw - 28, secH, 12);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const compact = secH < 84;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `800 ${compact ? 12 : 12.5}px ${FONT}`;
      ctx.fillText(sec.head, mx + 26, sy + (compact ? 15 : 18));

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 ${compact ? 11 : 11.5}px ${FONT}`;
      const lines = wrapLines(ctx, sec.body, mw - 52, compact ? 3 : 4);
      lines.forEach((ln, li) => ctx.fillText(ln, mx + 26, sy + (compact ? 33 : 38) + li * (compact ? 15 : 17)));
    });

    // 底部快捷跳转《规划蓝图》与《城市百科》
    const footY = my + mh - 46;
    const fHalf = Math.floor((mw - 36) / 2);
    roundRect(ctx, mx + 14, footY, fHalf, 34, 10);
    ctx.fillStyle = '#0D9488';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText('📐 规划蓝图与全资源指南', mx + 14 + fHalf / 2, footY + 17.5);
    this._addBtn(mx + 14, footY, fHalf, 34, '打开蓝图指南', () => game.openBlueprintGuide());

    const fx2 = mx + 22 + fHalf;
    roundRect(ctx, fx2, footY, fHalf, 34, 10);
    ctx.fillStyle = '#7C3AED';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText('📚 《城市百科》知识卡 →', fx2 + fHalf / 2, footY + 17.5);
    this._addBtn(fx2, footY, fHalf, 34, '前往百科', () => game.openAlmanac(null, 'cards'));
  }

  // ============ 12.55 《全资源示范城蓝图与布局指南》面板（48×48 实时资源图谱 + 7 大分区布局公式 + 一键飞往/预设开局） ============

  _renderBlueprintModal(ctx, game, H) {
    const W = this.W;
    const eng = game.activeEngine || game.engine;
    if (!eng) return;
    const zm = getBlueprintZoneMap(eng.mapId);
    const bp = analyzeCityBlueprint(eng);
    const curDist = BLUEPRINT_DISTRICT_BY_ID[game.blueprintDistrict] || BLUEPRINT_DISTRICTS[0];
    const curStat = bp.districtStatus[curDist.id] || { done: false, metric: '', progress: 0 };
    const isWide = W >= 680;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
    ctx.fillRect(0, 0, W, H);

    const mw = isWide ? Math.min(720, W - 28) : Math.min(460, W - 20);
    const mh = isWide ? Math.min(600, H - 24) : Math.min(730, H - 20);
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 184, 166, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 标题栏 + 当前地图与模式胶囊
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isWide ? 17 : 15}px ${FONT}`;
    ctx.fillText('📐 规划蓝图 · 全资源示范布局指南', mx + 18, my + 26);

    const modeBadge = `${eng.mapDef?.name || '晴湾大都会'} · ${game.visitingShowcase ? '示范城导览' : '我的城实时对照'}`;
    ctx.fillStyle = '#5EEAD4';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(`${modeBadge}  ·  分区达成 ${bp.completedDistricts}/${bp.totalDistricts}`, mx + 18, my + 46, mw - 72);
    this._drawCloseBtn(ctx, mx + mw - 44, my + 12, () => game.closeOverlay());

    // 顶部 6 项自然资源与系统利用率仪表条
    const scY = my + 58;
    const scCols = isWide ? 6 : 3;
    const scGap = 6;
    const scW = Math.floor((mw - 28 - (scCols - 1) * scGap) / scCols);
    const scH = isWide ? 36 : 30;
    bp.resources.forEach((r, i) => {
      const col = i % scCols;
      const row = Math.floor(i / scCols);
      const rx = mx + 14 + col * (scW + scGap);
      const ry = scY + row * (scH + 5);
      roundRect(ctx, rx, ry, scW, scH, 9);
      ctx.fillStyle = r.ok ? `${r.col}26` : 'rgba(30, 41, 59, 0.88)';
      ctx.fill();
      ctx.strokeStyle = r.ok ? r.col : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = r.ok ? 1.3 : 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 9.5px ${FONT}`;
      ctx.fillText(`${r.icon} ${r.label}`, rx + 7, ry + (isWide ? 12 : 10), scW - 14);
      ctx.fillStyle = r.ok ? '#FFFFFF' : '#94A3B8';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText(r.ok ? `✓ ${r.val}` : r.val, rx + 7, ry + (isWide ? 26 : 21), scW - 14);
    });

    const bodyTop = scY + (isWide ? scH + 10 : scH * 2 + 13);
    const footH = 44;
    const bodyH = my + mh - bodyTop - footH - 12;

    // 48×48 交互式自然地形 + 7 大蓝图分区微缩图谱绘制函数
    const drawBlueprintAtlas = (ax, ay, aw, ah) => {
      roundRect(ctx, ax, ay, aw, ah, 14);
      ctx.fillStyle = '#071324';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#7DD3FC';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText('🗺 48×48 地形资源与 7 大蓝图分区图谱（点击编号直选）', ax + 10, ay + 16, aw - 20);

      const mapPad = 10;
      const legH = 22;
      const side = Math.min(aw - mapPad * 2, ah - 30 - legH);
      const ox = ax + (aw - side) / 2;
      const oy = ay + 28 + (ah - 28 - legH - side) / 2;
      const cell = side / MAX_GRID_SIZE;

      const terCol = {
        ocean: '#0369A1',
        river: '#0EA5E9',
        lagoon: '#06B6D4',
        sand: '#EAB308',
        hill: '#15803D',
        grass: '#1E293B',
      };

      for (let y = 0; y < MAX_GRID_SIZE; y++) {
        for (let x = 0; x < MAX_GRID_SIZE; x++) {
          const idx = y * MAX_GRID_SIZE + x;
          const rk = zm.resourceKinds[idx];
          const zid = zm.zoneIds[idx];
          const tile = eng.grid[idx];
          const px = ox + x * cell;
          const py = oy + y * cell;

          ctx.fillStyle = terCol[rk] || '#1E293B';
          ctx.fillRect(px, py, Math.ceil(cell), Math.ceil(cell));

          if (zid) {
            const d = BLUEPRINT_DISTRICT_BY_ID[zid];
            if (d) {
              const rgb = parseHexColor(d.color);
              const isSel = zid === curDist.id;
              ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isSel ? 0.68 : 0.32})`;
              ctx.fillRect(px, py, Math.ceil(cell), Math.ceil(cell));
            }
          }
          // 叠加已建建筑/道路亮点，直观呈现当前城市与蓝图热区贴合度
          if (tile && tile.building) {
            const bDef = FACILITY_MAP[tile.building.id];
            ctx.fillStyle = bDef?.isTrack
              ? '#67E8F9'
              : bDef?.isRoad
                ? 'rgba(226, 232, 240, 0.55)'
                : bDef?.worldWonder || bDef?.resortBiome
                  ? '#FDE047'
                  : 'rgba(255, 255, 255, 0.72)';
            ctx.fillRect(px, py, Math.max(1.4, cell * 0.9), Math.max(1.4, cell * 0.9));
          }
        }
      }

      // 6×6 行政区虚线网格 + 16 区当前解锁框
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 0.8;
      for (let g = 1; g < 6; g++) {
        const gp = g * SECTOR_SIZE * cell;
        ctx.beginPath();
        ctx.moveTo(ox + gp, oy);
        ctx.lineTo(ox + gp, oy + side);
        ctx.moveTo(ox, oy + gp);
        ctx.lineTo(ox + side, oy + gp);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(ox, oy, side, side);

      // 7 大蓝图分区编号可点击圆标 ①–⑦
      BLUEPRINT_DISTRICTS.forEach((d) => {
        const anc = (eng.blueprintAnchors && eng.blueprintAnchors[d.id]) || zm.defaultAnchors[d.id];
        if (!anc) return;
        const px = ox + (anc.x + 0.5) * cell;
        const py = oy + (anc.y + 0.5) * cell;
        const sel = d.id === curDist.id;
        const r = sel ? 11 : 8.5;

        ctx.fillStyle = sel ? d.color : 'rgba(15, 23, 42, 0.92)';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = sel ? '#FFFFFF' : d.color;
        ctx.lineWidth = sel ? 2 : 1.4;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 ${sel ? 11 : 9.5}px ${FONT}`;
        ctx.fillText(d.code, px, py + 0.5);
        this._addBtn(px - 13, py - 13, 26, 26, `图谱:${d.short}`, () => game.selectBlueprintDistrict(d.id));
      });

      // 图谱底栏自然资源图例
      const legItems = [
        ['#0369A1', '大海'],
        ['#0EA5E9', '河湖'],
        ['#EAB308', '沙滩'],
        ['#15803D', '松林'],
        ['#FDE047', '奇观/度假'],
      ];
      const legY = ay + ah - 11;
      const stepW = (aw - 20) / legItems.length;
      legItems.forEach(([c, lbl], idx) => {
        const lx = ax + 12 + idx * stepW;
        ctx.fillStyle = c;
        ctx.fillRect(lx, legY - 4, 8, 8);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `700 9.5px ${FONT}`;
        ctx.fillText(lbl, lx + 11, legY + 0.5);
      });
    };

    // 右侧（宽屏）或下方（竖屏）：7 分区切换条 + 当前分区布局配方详解卡
    const drawDistrictDetail = (dx, dy, dw, dh) => {
      // 7 大分区双行标签网格（4 + 3）
      const tabRows = [BLUEPRINT_DISTRICTS.slice(0, 4), BLUEPRINT_DISTRICTS.slice(4)];
      const tabH = 28;
      tabRows.forEach((row, rIdx) => {
        const gap = 5;
        const tw = Math.floor((dw - gap * (row.length - 1)) / row.length);
        row.forEach((d, cIdx) => {
          const bx = dx + cIdx * (tw + gap);
          const by = dy + rIdx * (tabH + 5);
          const sel = d.id === curDist.id;
          const ds = bp.districtStatus[d.id];
          roundRect(ctx, bx, by, tw, tabH, 8);
          ctx.fillStyle = sel ? d.color : 'rgba(30, 41, 59, 0.92)';
          ctx.fill();
          ctx.strokeStyle = sel ? '#FFFFFF' : ds?.done ? `${d.color}AA` : 'rgba(148, 163, 184, 0.28)';
          ctx.lineWidth = sel ? 1.6 : 1;
          ctx.stroke();

          ctx.textAlign = 'center';
          const isBrightTab = sel && (d.color === '#F59E0B' || d.color === '#FBBF24' || d.color === '#22C55E');
          ctx.fillStyle = isBrightTab ? '#0F172A' : '#FFFFFF';
          ctx.font = `800 10.5px ${FONT}`;
          ctx.fillText(`${ds?.done ? '✓' : d.code}${d.short}`, bx + tw / 2, by + tabH / 2 + 0.5, tw - 6);
          this._addBtn(bx, by, tw, tabH, `分区:${d.short}`, () => game.selectBlueprintDistrict(d.id));
        });
      });

      const cardY = dy + (tabH + 5) * 2 + 4;
      const cardH = dy + dh - cardY;
      roundRect(ctx, dx, cardY, dw, cardH, 14);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.94)';
      ctx.fill();
      ctx.strokeStyle = curDist.color;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 14.5px ${FONT}`;
      ctx.fillText(`${curDist.code} ${curDist.icon} ${curDist.name}`, dx + 14, cardY + 22, dw - 28);

      ctx.fillStyle = curDist.color;
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(`🌍 利用资源：${curDist.resourceTag}`, dx + 14, cardY + 42, dw - 28);

      // 当前达成状态进度条
      const progY = cardY + 56;
      roundRect(ctx, dx + 14, progY, dw - 28, 22, 7);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fill();
      roundRect(ctx, dx + 14, progY, Math.max(12, Math.round((dw - 28) * Math.max(0.08, curStat.progress))), 22, 7);
      ctx.fillStyle = curStat.done ? 'rgba(16, 185, 129, 0.45)' : `${curDist.color}44`;
      ctx.fill();
      ctx.fillStyle = curStat.done ? '#86EFAC' : '#E2E8F0';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(`${curStat.done ? '✓ 已达成 · ' : '🎯 进度 · '}${curStat.metric}`, dx + 22, progY + 11.5, dw - 44);

      // 空间布局公式
      ctx.fillStyle = '#F1F5F9';
      ctx.font = `600 11.5px ${FONT}`;
      const recLines = wrapLines(ctx, `📋 布局公式：${curDist.recipe}`, dw - 28, 3);
      recLines.forEach((ln, i) => ctx.fillText(ln, dx + 14, progY + 36 + i * 17));

      // 协同加成标签胶囊
      const synY = progY + 42 + recLines.length * 17;
      let sx = dx + 14;
      let sy = synY;
      ctx.font = `800 10px ${FONT}`;
      for (const badge of curDist.synergyBadges) {
        const bw = Math.ceil(ctx.measureText(badge).width + 14);
        if (sx + bw > dx + dw - 12) {
          sx = dx + 14;
          sy += 24;
        }
        roundRect(ctx, sx, sy, bw, 20, 7);
        ctx.fillStyle = `${curDist.color}2A`;
        ctx.fill();
        ctx.strokeStyle = `${curDist.color}99`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(badge, sx + 7, sy + 10.5);
        sx += bw + 6;
      }

      // 核心建筑清单（已建亮绿 ✓，未建灰标）
      const facY = sy + 30;
      if (facY + 36 < cardY + cardH) {
        ctx.fillStyle = '#94A3B8';
        ctx.font = `700 10px ${FONT}`;
        ctx.fillText('🏗 核心配套设施：', dx + 14, facY);
        const facNames = curDist.facilities
          .map((fid) => {
            const has = (eng.stats.counts?.[fid] || 0) > 0;
            const fn = FACILITY_MAP[fid]?.short || fid;
            return `${has ? '✓' : '·'}${fn}`;
          })
          .join('  ');
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `600 10.5px ${FONT}`;
        const fLines = wrapLines(ctx, facNames, dw - 28, 2);
        fLines.forEach((ln, i) => ctx.fillText(ln, dx + 14, facY + 16 + i * 15));

        const tipY = facY + 20 + fLines.length * 15;
        if (tipY + 30 <= cardY + cardH - 6) {
          const tipH = Math.min(46, cardY + cardH - tipY - 8);
          roundRect(ctx, dx + 12, tipY, dw - 24, tipH, 9);
          ctx.fillStyle = 'rgba(6, 78, 59, 0.5)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.42)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#A7F3D0';
          ctx.font = `600 10.5px ${FONT}`;
          const tLines = wrapLines(ctx, `💡 规划诀窍：${curDist.guideTip}`, dw - 40, 2);
          tLines.forEach((ln, i) => ctx.fillText(ln, dx + 20, tipY + 13 + i * 15));
        }
      }
    };

    if (isWide) {
      const atlasW = Math.floor((mw - 38) * 0.44);
      const detailW = mw - 38 - atlasW;
      drawBlueprintAtlas(mx + 14, bodyTop, atlasW, bodyH);
      drawDistrictDetail(mx + 24 + atlasW, bodyTop, detailW, bodyH);
    } else {
      const atlasH = Math.min(220, Math.floor(bodyH * 0.42));
      drawBlueprintAtlas(mx + 14, bodyTop, mw - 28, atlasH);
      drawDistrictDetail(mx + 14, bodyTop + atlasH + 8, mw - 28, bodyH - atlasH - 8);
    }

    // 底部操作栏：飞往此区查看 | 地图蓝图热区开关 | 观摩示范城 / 以示范城开局
    const footY = my + mh - footH - 6;
    const bpOvOn = game.overlayMode === 'blueprint';
    const footBtns = game.visitingShowcase
      ? [
          { label: `📍 飞往 ${curDist.short}`, id: '蓝图:定位此区', col: '#0284C7', fn: () => game.focusBlueprintDistrict(curDist.id, { enableOverlay: false }) },
          { label: bpOvOn ? '🗺 蓝图热区：开' : '🗺 蓝图热区：关', id: '蓝图:地图叠层', col: bpOvOn ? '#0D9488' : '#334155', fn: () => { game.toggleBlueprintOverlay(); game.closeOverlay(); } },
          { label: '🚀 复制为我的城市', id: '示范城开局', col: '#059669', fn: () => game.startFromShowcasePreset(eng.mapId) },
        ]
      : [
          { label: `📍 飞往 ${curDist.short}`, id: '蓝图:定位此区', col: '#0284C7', fn: () => game.focusBlueprintDistrict(curDist.id, { enableOverlay: true }) },
          { label: bpOvOn ? '🗺 蓝图热区：开' : '🗺 蓝图热区：关', id: '蓝图:地图叠层', col: bpOvOn ? '#0D9488' : '#334155', fn: () => { game.toggleBlueprintOverlay(); game.closeOverlay(); } },
          { label: '🌆 观摩示范城', id: '观摩示范城', col: '#0EA5E9', fn: () => game.enterShowcase() },
          { label: '🚀 示范城开局', id: '示范城开局', col: '#7C3AED', fn: () => game.startFromShowcasePreset(eng.mapId) },
        ];
    const fGap = 6;
    const fW = Math.floor((mw - 28 - fGap * (footBtns.length - 1)) / footBtns.length);
    footBtns.forEach((fb, idx) => {
      const fx = mx + 14 + idx * (fW + fGap);
      roundRect(ctx, fx, footY, fW, 36, 10);
      ctx.fillStyle = fb.col;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${isWide ? 12 : 10.5}px ${FONT}`;
      ctx.fillText(fb.label, fx + fW / 2, footY + 18.5, fW - 8);
      this._addBtn(fx, footY, fW, 36, fb.id, fb.fn);
    });
  }

  // ============ 12.6 《城市百科 · City Almanac》35 张真实城规知识卡 & 10 题互动问答 ============

  _renderAlmanacModal(ctx, game, H) {
    const W = this.W;
    const eng = game.engine;
    const scholar = eng.getScholarInfo();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.fillRect(0, 0, W, H);

    const mw = Math.min(540, W - 32);
    const mh = Math.min(660, H - 24);
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.6)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 17.5px ${FONT}`;
    ctx.fillText('📚 城市规划百科 · City Almanac', mx + 18, my + 26);
    this._drawCloseBtn(ctx, mx + mw - 44, my + 10, () => game.closeOverlay());

    // 学识头衔进度条
    const rankY = my + 48;
    roundRect(ctx, mx + 14, rankY, mw - 28, 34, 10);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = scholar.rank.color;
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText(`${scholar.rank.badge} ${scholar.rank.title}`, mx + 24, rankY + 17.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText(
      `知识卡 ${scholar.unlocked}/${scholar.total} · 现象 ${scholar.discoveries}/${scholar.totalDiscoveries} · 问答 ${scholar.solvedQuizzes}/${scholar.totalQuizzes}`,
      mx + mw - 24,
      rankY + 17.5
    );

    // 两大模式切换：41 建筑与奇观知识卡 | 互动规划知识小考
    const modeY = rankY + 42;
    const halfW = (mw - 36) / 2;
    const modes = [
      { id: 'cards', label: `📖 ${KNOWLEDGE_ORDER.length} 建筑与奇观知识卡` },
      { id: 'quiz', label: '🧠 规划知识小考 (+$200)' },
    ];
    modes.forEach((md, idx) => {
      const bx = mx + 14 + idx * (halfW + 8);
      const active = game.almanacTab === md.id;
      roundRect(ctx, bx, modeY, halfW, 32, 10);
      ctx.fillStyle = active ? '#7C3AED' : 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.strokeStyle = active ? '#DDD6FE' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(md.label, bx + halfW / 2, modeY + 16.5);
      this._addBtn(bx, modeY, halfW, 32, `百科:${md.id}`, () => game.setAlmanacTab(md.id));
    });

    if (game.almanacTab === 'quiz') {
      this._renderAlmanacQuiz(ctx, game, mx, modeY + 44, mw, my + mh - (modeY + 56));
      return;
    }

    // ---- 模式 A：22 张一建筑一知识卡 ----
    const catY = modeY + 42;
    const cats = [{ id: 'all', name: '全部' }, ...CATEGORIES];
    const cw = Math.floor((mw - 28 - (cats.length - 1) * 4) / cats.length);
    cats.forEach((c, idx) => {
      const bx = mx + 14 + idx * (cw + 4);
      const active = game.almanacCat === c.id;
      roundRect(ctx, bx, catY, cw, 24, 7);
      ctx.fillStyle = active ? '#0284C7' : 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#FFFFFF' : '#94A3B8';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(c.name, bx + cw / 2, catY + 12.5);
      this._addBtn(bx, catY, cw, 24, `分类:${c.name}`, () => game.setAlmanacCat(c.id));
    });

    const filtered = KNOWLEDGE_ORDER.filter((id) => game.almanacCat === 'all' || CITY_KNOWLEDGE[id].cat === game.almanacCat);
    if (!filtered.includes(game.almanacCardId) && filtered.length) {
      game.almanacCardId = filtered[0];
    }

    // 紧凑建筑选择矩阵（自适应全部 41 项清晰展示：>35 项自动 9 列 5 行，绝不挤压底部详情卡！）
    const gridY = catY + 30;
    const cols = filtered.length > 35 ? 9 : filtered.length <= 7 ? Math.max(3, filtered.length) : filtered.length <= 12 ? 6 : 7;
    const tileGap = filtered.length > 24 ? 4 : 5;
    const tileW = Math.floor((mw - 28 - (cols - 1) * tileGap) / cols);
    const tileH = filtered.length > 24 ? (mh < 590 ? 28 : 32) : filtered.length > 12 ? 40 : 48;
    const rows = Math.ceil(filtered.length / cols);

    filtered.forEach((facId, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const bx = mx + 14 + col * (tileW + tileGap);
      const by = gridY + row * (tileH + tileGap);
      const unlocked = eng.unlockedKnowledge.includes(facId);
      const selected = game.almanacCardId === facId;
      const fac = FACILITY_MAP[facId];
      const st = BUILDING_STYLES[facId];

      roundRect(ctx, bx, by, tileW, tileH, 8);
      ctx.fillStyle = selected ? `${st?.theme || '#38BDF8'}44` : unlocked ? 'rgba(30, 41, 59, 0.92)' : 'rgba(15, 23, 42, 0.65)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#FFFFFF' : unlocked ? `${st?.theme || '#38BDF8'}66` : 'rgba(71, 85, 105, 0.4)';
      ctx.lineWidth = selected ? 1.8 : 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = `700 ${tileH > 46 ? 15 : tileH > 38 ? 13 : 11.5}px ${FONT}`;
      ctx.fillStyle = unlocked ? '#FFFFFF' : '#94A3B8';
      ctx.fillText(unlocked ? st?.badge || '🏛' : '🔒', bx + tileW / 2, by + (tileH > 46 ? 18 : tileH > 38 ? 15 : 11.5));

      ctx.font = `700 ${tileH > 38 ? 9.5 : 8.6}px ${FONT}`;
      ctx.fillStyle = selected ? '#FFFFFF' : unlocked ? '#E2E8F0' : '#94A3B8';
      ctx.fillText(fac?.short || facId, bx + tileW / 2, by + tileH - (tileH > 38 ? 11 : 8.5), tileW - 4);

      this._addBtn(bx, by, tileW, tileH, `知识:${fac?.short || facId}`, () => game.selectAlmanacCard(facId));
    });

    // 底部知识详情大卡（真实城规概念 + 世界标杆城市 + 原理科普 + 游戏策略）
    const detY = gridY + rows * (tileH + tileGap) + 8;
    const detH = my + mh - detY - 12;
    const card = CITY_KNOWLEDGE[game.almanacCardId] || CITY_KNOWLEDGE.residential;
    const fac = FACILITY_MAP[card.id];
    const st = BUILDING_STYLES[card.id] || {};
    const unlocked = eng.unlockedKnowledge.includes(card.id);

    roundRect(ctx, mx + 14, detY, mw - 28, detH, 14);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.96)';
    ctx.fill();
    ctx.strokeStyle = st.theme || '#A78BFA';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const spKey = resolveBuildingSpriteKey({ id: card.id, level: card.id === 'industrial' ? 3 : 1, cleanTech: card.id === 'industrial' });
    const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
    if (sp) {
      const sc = Math.min(62 / sp.w, 66 / sp.h);
      ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, mx + 24 + (62 - sp.w * sc) / 2, detY + 12 + (66 - sp.h * sc) / 2, sp.w * sc, sp.h * sc);
    } else {
      roundRect(ctx, mx + 24, detY + 14, 62, 62, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = `${st.theme || '#38BDF8'}55`;
      ctx.lineWidth = 1;
      ctx.stroke();
      this._drawFacilityCardThumb(ctx, card.id, mx + 55, detY + 45, 52, 52, false);
    }

    const tx = mx + 98;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 14.5px ${FONT}`;
    ctx.fillText(`${fac?.name || card.id} · ${card.concept}`, tx, detY + 24, mw - 122);

    ctx.fillStyle = '#A78BFA';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(`${card.en}  ${unlocked ? '✓ 已建解锁' : '📖 预览'}`, tx, detY + 44, mw - 122);

    ctx.fillStyle = '#38BDF8';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText(`🌍 标杆城市：${card.city}`, tx, detY + 64, mw - 122);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = `500 11.5px ${FONT}`;
    const sumLines = wrapLines(ctx, card.summary, mw - 52, 3);
    sumLines.forEach((ln, i) => ctx.fillText(ln, mx + 26, detY + 90 + i * 17));

    const tipY = Math.min(detY + detH - 96, detY + 96 + sumLines.length * 17);
    roundRect(ctx, mx + 24, tipY, mw - 48, 36, 9);
    ctx.fillStyle = 'rgba(6, 78, 59, 0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#A7F3D0';
    ctx.font = `700 10.5px ${FONT}`;
    const tipLines = wrapLines(ctx, `🎮 建城策略：${card.ruleTip}`, mw - 64, 2);
    tipLines.forEach((ln, i) => ctx.fillText(ln, mx + 32, tipY + 12 + i * 14));

    // 底部 9 大实时城市现象发现徽章墙（自适应 5 列双行排布，绝不溢出底卡！）
    const discY = tipY + 46;
    if (discY + 72 <= detY + detH) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(`🔍 城规现象图鉴（${scholar.discoveries}/${scholar.totalDiscoveries} 已在城中触发）`, mx + 24, discY + 7);
      const dCols = URBAN_DISCOVERIES.length > 10 ? 6 : URBAN_DISCOVERIES.length > 8 ? 5 : 4;
      const dw = Math.floor((mw - 48 - (dCols - 1) * 5) / dCols);
      URBAN_DISCOVERIES.forEach((d, i) => {
        const col = i % dCols;
        const row = Math.floor(i / dCols);
        const dx = mx + 24 + col * (dw + 5);
        const dy = discY + 19 + row * 28;
        const hit = eng.discoveries.includes(d.id);
        roundRect(ctx, dx, dy, dw, 23, 8);
        ctx.fillStyle = hit ? `${d.color}36` : 'rgba(15, 23, 42, 0.72)';
        ctx.fill();
        ctx.strokeStyle = hit ? d.color : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = hit ? '#FFFFFF' : '#94A3B8';
        ctx.font = `700 8.5px ${FONT}`;
        ctx.fillText(hit ? `✓ ${d.short}` : d.short, dx + dw / 2, dy + 12, dw - 8);
      });
    }
  }

  _renderAlmanacQuiz(ctx, game, mx, topY, mw, availH) {
    const eng = game.engine;
    const quiz = KNOWLEDGE_QUIZZES[game.quizIndex % KNOWLEDGE_QUIZZES.length];
    const solved = eng.solvedQuizzes.includes(quiz.id);
    const fb = game.quizFeedback;

    roundRect(ctx, mx + 14, topY, mw - 28, availH, 14);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#C4B5FD';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText(
      `城市规划知识小考 · 第 ${(game.quizIndex % KNOWLEDGE_QUIZZES.length) + 1}/${KNOWLEDGE_QUIZZES.length} 题  ${solved ? '✓ 已获 $200 奖学金' : '🎁 首次答对奖励 +$200'}`,
      mx + 26,
      topY + 24
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 14.5px ${FONT}`;
    const qLines = wrapLines(ctx, quiz.q, mw - 52, 3);
    qLines.forEach((ln, i) => ctx.fillText(ln, mx + 26, topY + 54 + i * 22));

    const optStart = topY + 58 + qLines.length * 22 + 16;
    const letters = ['A', 'B', 'C'];
    quiz.options.forEach((opt, idx) => {
      const oy = optStart + idx * 58;
      let fill = 'rgba(15, 23, 42, 0.85)';
      let stroke = 'rgba(148, 163, 184, 0.35)';
      if (fb) {
        if (idx === quiz.answer) {
          fill = 'rgba(6, 95, 70, 0.9)';
          stroke = '#4ADE80';
        } else if (idx === fb.chosen && !fb.correct) {
          fill = 'rgba(153, 27, 27, 0.88)';
          stroke = '#F87171';
        }
      }
      roundRect(ctx, mx + 24, oy, mw - 48, 48, 12);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 12.5px ${FONT}`;
      ctx.fillText(`${letters[idx]}. ${opt}`, mx + 36, oy + 24.5, mw - 72);
      if (!fb) {
        this._addBtn(mx + 24, oy, mw - 48, 48, `选项:${letters[idx]}`, () => game.submitQuizAnswer(idx));
      }
    });

    if (fb) {
      const fy = optStart + 186;
      roundRect(ctx, mx + 24, fy, mw - 48, 86, 12);
      ctx.fillStyle = fb.correct ? 'rgba(6, 78, 59, 0.65)' : 'rgba(120, 53, 15, 0.65)';
      ctx.fill();
      ctx.strokeStyle = fb.correct ? '#34D399' : '#FBBF24';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = fb.correct ? '#86EFAC' : '#FDE047';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(
        fb.correct ? (fb.reward > 0 ? `🎉 回答正确！荣获 +$${fb.reward} 城规奖学金` : '🎉 回答正确！温故知新') : '💡 再接再厉！来看看城规解析：',
        mx + 34,
        fy + 20
      );
      ctx.fillStyle = '#F1F5F9';
      ctx.font = `500 11.5px ${FONT}`;
      const exLines = wrapLines(ctx, fb.explain, mw - 68, 3);
      exLines.forEach((ln, i) => ctx.fillText(ln, mx + 34, fy + 42 + i * 16));

      const ny = Math.min(topY + availH - 48, fy + 98);
      roundRect(ctx, mx + 24, ny, mw - 48, 38, 11);
      ctx.fillStyle = '#0284C7';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 13.5px ${FONT}`;
      ctx.fillText('挑战下一题 →', this.W / 2, ny + 19.5);
      this._addBtn(mx + 24, ny, mw - 48, 38, '下一题', () => game.nextQuiz());
    } else {
      const footBoxY = Math.min(topY + availH - 102, optStart + 186);
      roundRect(ctx, mx + 24, footBoxY, mw - 48, 92, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 11px ${FONT}`;
      const earned = eng.solvedQuizzes.length * 200;
      ctx.fillText(`🏆 累计城规奖学金：$${earned.toLocaleString()} / $${(KNOWLEDGE_QUIZZES.length * 200).toLocaleString()}`, mx + 36, footBoxY + 19);

      KNOWLEDGE_QUIZZES.forEach((qItem, qi) => {
        const dx = mx + 44 + qi * Math.min(36, Math.floor((mw - 96) / KNOWLEDGE_QUIZZES.length));
        const dy = footBoxY + 43;
        const isDone = eng.solvedQuizzes.includes(qItem.id);
        const isCur = qi === game.quizIndex % KNOWLEDGE_QUIZZES.length;
        ctx.fillStyle = isDone ? '#22C55E' : isCur ? '#A78BFA' : 'rgba(71, 85, 105, 0.6)';
        ctx.beginPath();
        ctx.arc(dx, dy, isCur ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fill();
        if (isCur) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      });

      const skipY = footBoxY + 59;
      roundRect(ctx, mx + 36, skipY, mw - 72, 26, 8);
      ctx.fillStyle = 'rgba(51, 65, 85, 0.9)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 11.5px ${FONT}`;
      ctx.fillText('先看下一题 →', this.W / 2, skipY + 13.5);
      this._addBtn(mx + 36, skipY, mw - 72, 26, '下一题', () => game.nextQuiz());
    }
  }

  _renderMenuModal(ctx, game, H) {
    const W = this.W;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, W, H);
    const mw = Math.min(420, W - 32);
    const mh = Math.min(568, H - 24);
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125,211,252,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText('市长办公室菜单', W / 2, my + 26);
    this._drawCloseBtn(ctx, mx + mw - 44, my + 10, () => game.closeOverlay());

    const eng = game.engine;
    const curOv = OVERLAY_MODES.find((o) => o.id === game.overlayMode) || OVERLAY_MODES[0];

    // 顶部双列快捷开关网格（含横竖屏切换 + 全览 + 视图 + 昼夜 + 速度 + 音效！）
    const halfW = (mw - 52) / 2;
    const toggles = [
      { x: mx + 20, y: my + 50, label: game.isLandscape ? '📱 切换竖屏模式' : '🖥 切换横屏宽屏', id: '切换横竖屏', col: '#0E7490', fn: () => { game.closeOverlay(); game.toggleViewMode(); } },
      { x: mx + 32 + halfW, y: my + 50, label: '🗺 一键全览城市', id: '全览', col: '#0284C7', fn: () => { game.closeOverlay(); game.fitCity(); } },
      { x: mx + 20, y: my + 94, label: `🗺 视图：${curOv.name}`, id: '切换视图', col: '#334155', fn: () => game.cycleOverlay() },
      { x: mx + 32 + halfW, y: my + 94, label: `☀ 昼夜：${eng.lightingMode === 'day' ? '晴日' : eng.lightingMode === 'dusk' ? '暮光' : '自动'}`, id: '切换昼夜', col: '#334155', fn: () => game.cycleLighting() },
      { x: mx + 20, y: my + 138, label: `⏩ 速度：${eng.speed === 0 ? '暂停' : eng.speed + '×'}`, id: '切换速度', col: '#334155', fn: () => game.cycleSpeed() },
      { x: mx + 32 + halfW, y: my + 138, label: game.save.soundOn ? '🔊 音效：开' : '🔇 音效：关', id: '切换音效', col: '#334155', fn: () => game.toggleSound() },
    ];
    for (const tg of toggles) {
      roundRect(ctx, tg.x, tg.y, halfW, 36, 9);
      ctx.fillStyle = tg.col;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(tg.label, tg.x + halfW / 2, tg.y + 18.5);
      this._addBtn(tg.x, tg.y, halfW, 36, tg.id, tg.fn);
    }

    const st = eng.stats;
    const items = [
      { label: `⚔ 罗马帝国军政与全网征伐 · 战力 ${st.war?.combatPower || 200}`, btnLabel: '全网征伐', col: '#B91C1C', fn: () => game.openWarRoom('expedition') },
      { label: `🗺 领土扩建 · 版图 ${st.unlockedSectors}/${st.totalSectors} 区 (48×48)`, btnLabel: '领土扩建', col: '#059669', fn: () => game.openExpandMode() },
      { label: '📖 市长法典 · 完整规则与五维体检', btnLabel: '📖 市长法典 · 完整规则与五维体检', col: '#0284C7', fn: () => game.openRules('core') },
      { label: '📐 规划蓝图 · 46/46全资源布局指南', btnLabel: '规划蓝图指南', col: '#0D9488', fn: () => game.openBlueprintGuide() },
      { label: '🎓 城市规划百科 · 46 知识卡与问答', btnLabel: '🎓 城市规划百科 · 35 知识卡与问答', col: '#7C3AED', fn: () => game.openAlmanac(null, 'cards') },
      { label: '🏛 市政财政、税率与法令', btnLabel: '🏛 市政财政、税率与法令', col: '#0F766E', fn: () => game.openOverlay('policy') },
      { label: '📋 市长晋升与建设目标', btnLabel: '📋 市长晋升与建设目标', col: '#10B981', fn: () => game.openOverlay('quests') },
      { label: '🌆 观摩 Lv.36 示范大都市', btnLabel: '🌆 观摩 Lv.36 示范大都市', col: '#0EA5E9', fn: () => game.promptShowcaseVisit() },
      { label: '🧭 重温新手引导（第 01 章）', btnLabel: '🧭 重温新手引导（第 01 章）', col: '#6366F1', fn: () => game.restartGuideline() },
      { label: '🗺 切换地形 / 新建城市', btnLabel: '🗺 切换地形 / 新建城市', col: '#D97706', fn: () => game.goHome() },
    ];
    const listTop = my + 184;
    const rowH = Math.min(46, Math.floor((my + mh - listTop - 12) / items.length));
    items.forEach((it, idx) => {
      const y = listTop + idx * rowH;
      roundRect(ctx, mx + 20, y, mw - 40, rowH - 6, 10);
      ctx.fillStyle = it.col;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12.5px ${FONT}`;
      ctx.fillText(it.label, W / 2, y + (rowH - 6) / 2);
      this._addBtn(mx + 20, y, mw - 40, rowH - 6, it.btnLabel, it.fn);
    });
  }

  _renderHome(ctx, game, H) {
    const W = this.W;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0B2F52');
    bg.addColorStop(0.5, '#17628C');
    bg.addColorStop(1, '#0A2540');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${this.isLandscape ? 30 : 28}px ${FONT}`;
    ctx.fillText('理想之城 · POCKET MAYOR', W / 2, this.isLandscape ? 58 : 86);
    ctx.fillStyle = '#BAE6FD';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('48×48 宏大地形 · 跨河铁路与地上地铁 · 选择海滨或河谷开启大都会', W / 2, this.isLandscape ? 92 : 122);

    if (this.isLandscape) {
      // 横屏 3 卡并排展示！
      const gap = 16;
      const cw = Math.min(280, Math.floor((W - 80 - gap * 2) / 3));
      const totalW = cw * 3 + gap * 2;
      const startX = (W - totalW) / 2;
      const cardY = 132;
      const cardH = Math.min(290, H - 260);
      MAPS.forEach((m, idx) => {
        const x = startX + idx * (cw + gap);
        const sel = game.save.selectedMap === m.id;
        roundRect(ctx, x, cardY, cw, cardH, 16);
        ctx.fillStyle = sel ? 'rgba(14, 165, 233, 0.34)' : 'rgba(15, 23, 42, 0.78)';
        ctx.fill();
        ctx.strokeStyle = sel ? '#7DD3FC' : 'rgba(148,163,184,0.34)';
        ctx.lineWidth = sel ? 2.4 : 1.2;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = m.color;
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(m.en, x + 18, cardY + 26);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 20px ${FONT}`;
        ctx.fillText(m.name, x + 18, cardY + 54);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `500 12px ${FONT}`;
        const lines = wrapLines(ctx, m.desc, cw - 36, 5);
        lines.forEach((ln, li) => ctx.fillText(ln, x + 18, cardY + 92 + li * 20));

        ctx.fillStyle = '#4ADE80';
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText(`启动资金 $${m.startCash.toLocaleString()} · 48×48 (36区)`, x + 18, cardY + cardH - 26);
        this._addBtn(x, cardY, cw, cardH, `地图:${m.name}`, () => game.selectMap(m.id));
      });

      const btnY = H - 96;
      const hasSave = !!game.save.activeCity;
      const homeBtns = [
        { label: '开始建城', id: '开始建城', col: '#10B981', fn: () => game.startNewCity(game.save.selectedMap) },
        { label: '🌆 示范城预设开局', id: '示范城预设', col: '#7C3AED', fn: () => game.startFromShowcasePreset(game.save.selectedMap) },
      ];
      if (hasSave) {
        homeBtns.push({ label: '继续建设', id: '继续建设', col: '#0284C7', fn: () => game.continueSavedCity() });
      }
      const bGap = 14;
      const bw = Math.min(210, Math.floor((W - 80 - bGap * (homeBtns.length - 1)) / homeBtns.length));
      const totalBW = bw * homeBtns.length + bGap * (homeBtns.length - 1);
      const startBX = (W - totalBW) / 2;
      homeBtns.forEach((hb, idx) => {
        const bx = startBX + idx * (bw + bGap);
        roundRect(ctx, bx, btnY, bw, 48, 24);
        ctx.fillStyle = hb.col;
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 15px ${FONT}`;
        ctx.fillText(hb.label, bx + bw / 2, btnY + 24);
        this._addBtn(bx, btnY, bw, 48, hb.id, hb.fn);
      });
      return;
    }

    MAPS.forEach((m, idx) => {
      const y = 176 + idx * 124;
      const sel = game.save.selectedMap === m.id;
      roundRect(ctx, 28, y, W - 56, 108, 16);
      ctx.fillStyle = sel ? 'rgba(14, 165, 233, 0.32)' : 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = sel ? '#7DD3FC' : 'rgba(148,163,184,0.32)';
      ctx.lineWidth = sel ? 2.2 : 1.2;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText(m.name, 48, y + 32);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 12px ${FONT}`;
      const lines = wrapLines(ctx, m.desc, W - 96, 2);
      lines.forEach((ln, li) => ctx.fillText(ln, 48, y + 64 + li * 20));
      this._addBtn(28, y, W - 56, 108, `地图:${m.name}`, () => game.selectMap(m.id));
    });

    const btnY = H - 188;
    roundRect(ctx, 44, btnY, W - 88, 48, 24);
    ctx.fillStyle = '#10B981';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 16.5px ${FONT}`;
    ctx.fillText('开始建城', W / 2, btnY + 24);
    this._addBtn(44, btnY, W - 88, 48, '开始建城', () => game.startNewCity(game.save.selectedMap));

    roundRect(ctx, 44, btnY + 58, W - 88, 44, 22);
    ctx.fillStyle = '#7C3AED';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 14.5px ${FONT}`;
    ctx.fillText('🌆 载入 46/46 全资源示范城预设', W / 2, btnY + 80);
    this._addBtn(44, btnY + 58, W - 88, 44, '示范城预设', () => game.startFromShowcasePreset(game.save.selectedMap));

    if (game.save.activeCity) {
      roundRect(ctx, 44, btnY + 112, W - 88, 44, 22);
      ctx.fillStyle = '#0284C7';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 14.5px ${FONT}`;
      ctx.fillText('继续建设', W / 2, btnY + 134);
      this._addBtn(44, btnY + 112, W - 88, 44, '继续建设', () => game.continueSavedCity());
    }
  }

  // ============ 13. 罗马帝国 9 类军政与城防建筑 2.5D 精致等距矢量绘制（零图集增量，兼容昼夜与蓝图！） ============

  _drawMilitaryFacility25D(ctx, sx, sy, tw, th, b, night, t, isBlueprint = false, isMacroLOD = false) {
    const id = b.id;
    const lv = b.level || 1;
    const s = tw / ISO_TW;
    const [fw, fh] = getFacilityFootprint(id);
    ctx.save();
    if (isBlueprint) ctx.globalAlpha = 0.85;

    const topStone = lerpColor('#EFE6D5', '#475569', night * 0.65);
    const leftStone = lerpColor('#D4C7AF', '#334155', night * 0.7);
    const rightStone = lerpColor('#B7A88D', '#1E293B', night * 0.74);
    const darkTop = lerpColor('#BEB4A2', '#334155', night * 0.68);
    const darkLeft = lerpColor('#9A8F7C', '#1E293B', night * 0.72);
    const darkRight = lerpColor('#7D7363', '#0F172A', night * 0.76);
    const roofTop = lerpColor('#DC2626', '#7F1D1D', night * 0.55);
    const roofLeft = lerpColor('#B91C1C', '#691818', night * 0.6);
    const roofRight = lerpColor('#991B1B', '#450A0A', night * 0.65);
    const goldTop = lerpColor('#FDE047', '#CA8A04', night * 0.45);
    const goldLeft = lerpColor('#EAB308', '#A16207', night * 0.5);
    const goldRight = lerpColor('#CA8A04', '#713F12', night * 0.55);
    const woodTop = lerpColor('#A16207', '#451A03', night * 0.6);
    const woodLeft = lerpColor('#854D0E', '#3B1906', night * 0.65);
    const woodRight = lerpColor('#6B3D0B', '#271104', night * 0.7);

    // 地面接触阴影
    if (!isMacroLOD) {
      ctx.fillStyle = 'rgba(12, 24, 38, 0.25)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2 * s, Math.max(0.5, tw * fw * 0.86), Math.max(0.5, th * fh * 0.8), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (id === 'city_wall') {
      const h = (lv >= 3 ? 21 : lv === 2 ? 16 : 12) * s;
      const mask = b.wallMask || 0;
      const colT = lv === 1 ? woodTop : topStone;
      const colL = lv === 1 ? woodLeft : leftStone;
      const colR = lv === 1 ? woodRight : rightStone;
      isoBox(ctx, sx, sy, tw * 0.52, th * 0.52, h, colT, colL, colR);
      // 自动向邻接城墙/城门延伸衔接段
      const dirs = [
        [1, tw * 0.28, -th * 0.28], // N
        [2, tw * 0.28, th * 0.28],  // E
        [4, -tw * 0.28, th * 0.28], // S
        [8, -tw * 0.28, -th * 0.28], // W
      ];
      for (const [bit, ox, oy] of dirs) {
        if (mask & bit) {
          isoBox(ctx, sx + ox, sy + oy, tw * 0.34, th * 0.34, h * 0.88, colT, colL, colR);
        }
      }
      // 城垛与 Lv.3 绯红盾徽
      if (!isMacroLOD && lv >= 2) {
        isoBox(ctx, sx - tw * 0.2, sy - h, tw * 0.14, th * 0.14, 3.6 * s, topStone, leftStone, rightStone);
        isoBox(ctx, sx + tw * 0.2, sy - h, tw * 0.14, th * 0.14, 3.6 * s, topStone, leftStone, rightStone);
        if (lv >= 3) {
          ctx.fillStyle = '#DC2626';
          ctx.fillRect(sx - 3 * s, sy - h * 0.58, 6 * s, 7 * s);
          ctx.fillStyle = '#FDE047';
          ctx.fillRect(sx - 1.2 * s, sy - h * 0.5, 2.4 * s, 4.5 * s);
        }
      }
    } else if (id === 'city_gate') {
      const h = (24 + (lv - 1) * 4) * s;
      // 铺石通道基座
      isoDiamond(ctx, sx, sy, tw * 0.94, th * 0.94);
      ctx.fillStyle = lerpColor('#64748B', '#1E293B', night * 0.65);
      ctx.fill();
      // 两侧厚重石塔墩 + 顶部凯旋门楣
      isoBox(ctx, sx - tw * 0.36, sy - th * 0.1, tw * 0.28, th * 0.32, h, topStone, leftStone, rightStone);
      isoBox(ctx, sx + tw * 0.36, sy + th * 0.1, tw * 0.28, th * 0.32, h, topStone, leftStone, rightStone);
      isoBox(ctx, sx, sy - h * 0.66, tw * 0.62, th * 0.38, h * 0.38, topStone, leftStone, rightStone);
      // 铁栅闸门与鎏金凯旋匾额
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 6 * s, sy - h * 0.62, 12 * s, 9 * s);
      ctx.fillStyle = goldTop;
      ctx.fillRect(sx - 8 * s, sy - h * 0.88, 16 * s, 3.6 * s);
      if (!isMacroLOD) {
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(sx - tw * 0.42, sy - h * 0.64, 4.2 * s, 9 * s);
        ctx.fillRect(sx + tw * 0.34, sy - h * 0.54, 4.2 * s, 9 * s);
      }
    } else if (id === 'watch_tower') {
      const h = (32 + (lv - 1) * 5) * s;
      isoBox(ctx, sx, sy, tw * 0.62, th * 0.62, 7 * s, darkTop, darkLeft, darkRight);
      isoBox(ctx, sx, sy - 6 * s, tw * 0.46, th * 0.46, h, topStone, leftStone, rightStone);
      isoBox(ctx, sx, sy - 6 * s - h, tw * 0.6, th * 0.6, 5.5 * s, woodTop, woodLeft, woodRight);
      // 顶部罗马扭力弩炮 + 飘动军旗
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = Math.max(1.2, 2.2 * s);
      ctx.beginPath();
      ctx.moveTo(sx - 8 * s, sy - h - 13 * s);
      ctx.lineTo(sx + 8 * s, sy - h - 13 * s);
      ctx.moveTo(sx, sy - h - 17 * s);
      ctx.lineTo(sx, sy - h - 9 * s);
      ctx.stroke();
      const wave = Math.sin(t * 4.5) * 2 * s;
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(sx + 6 * s, sy - h - 22 * s);
      ctx.lineTo(sx + 16 * s, sy - h - 19 * s + wave);
      ctx.lineTo(sx + 6 * s, sy - h - 15 * s);
      ctx.closePath();
      ctx.fill();
      if (night > 0.3 && !isBlueprint) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.72)';
        ctx.beginPath();
        ctx.arc(sx, sy - h - 12 * s, 5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'treasury_vault') {
      const h = (20 + (lv - 1) * 4) * s;
      isoBox(ctx, sx, sy, tw * 0.86, th * 0.86, 5 * s, darkTop, darkLeft, darkRight);
      isoBox(ctx, sx, sy - 4 * s, tw * 0.7, th * 0.7, h, topStone, leftStone, rightStone);
      // 鎏金穹顶
      ctx.fillStyle = lv >= 2 ? goldTop : '#D97706';
      ctx.beginPath();
      ctx.arc(sx, sy - h - 6 * s, 11 * s, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = goldLeft;
      ctx.fillRect(sx - 4 * s, sy - h * 0.65, 8 * s, 11 * s);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = Math.max(1, 1.3 * s);
      ctx.strokeRect(sx - 4 * s, sy - h * 0.65, 8 * s, 11 * s);
    } else if (id === 'siege_bastion') {
      // 2×2 重型投石堡垒
      isoBox(ctx, sx, sy + 2 * s, tw * 1.72, th * 1.72, 12 * s, darkTop, darkLeft, darkRight);
      isoBox(ctx, sx, sy - 9 * s, tw * 1.38, th * 1.38, 16 * s, topStone, leftStone, rightStone);
      // 四角角楼
      for (const [ox, oy] of [[-tw * 0.68, 0], [tw * 0.68, 0], [0, -th * 0.68], [0, th * 0.68]]) {
        isoBox(ctx, sx + ox, sy - 10 * s + oy, tw * 0.34, th * 0.34, 22 * s, topStone, leftStone, rightStone);
      }
      // 中央扭力投石臂与石弹
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = Math.max(2, 4.2 * s);
      ctx.beginPath();
      ctx.moveTo(sx - 4 * s, sy - 27 * s);
      ctx.lineTo(sx + 13 * s, sy - 46 * s);
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(sx + 14 * s, sy - 47 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'barracks') {
      // 2×2 罗马军团方阵兵营（U形红瓦兵舍 + 阅兵场 + 金鹰战旗）
      isoBox(ctx, sx, sy + 2 * s, tw * 1.82, th * 1.82, 4 * s, darkTop, darkLeft, darkRight);
      isoBox(ctx, sx - tw * 0.34, sy - th * 0.34, tw * 0.96, th * 0.56, 15 * s, roofTop, leftStone, rightStone);
      isoBox(ctx, sx + tw * 0.44, sy - th * 0.04, tw * 0.54, th * 0.88, 14 * s, roofTop, leftStone, rightStone);
      isoBox(ctx, sx - tw * 0.44, sy + th * 0.36, tw * 0.56, th * 0.56, 13 * s, roofLeft, leftStone, rightStone);
      // 中央金鹰战旗
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = Math.max(1.2, 2.2 * s);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4 * s);
      ctx.lineTo(sx, sy - 34 * s);
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(sx, sy - 31 * s, 12 * s, 8 * s);
    } else if (id === 'cavalry_stable') {
      // 2×2 帝国骑士团马厩（主马棚 + 金沙围场）
      isoBox(ctx, sx, sy + 2 * s, tw * 1.8, th * 1.8, 4 * s, lerpColor('#E7D1A4', '#475569', night * 0.6), darkLeft, darkRight);
      isoBox(ctx, sx - tw * 0.25, sy - th * 0.35, tw * 1.12, th * 0.64, 17 * s, roofTop, woodLeft, woodRight);
      isoBox(ctx, sx + tw * 0.38, sy + th * 0.34, tw * 0.72, th * 0.56, 5 * s, woodTop, woodLeft, woodRight);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(sx - 4 * s, sy - 27 * s, 10 * s, 7 * s);
    } else if (id === 'siege_workshop') {
      // 2×2 攻城器械重工坊（锻炉主房 + 铁烟囱 + 露天木架冲城槌）
      isoBox(ctx, sx, sy + 2 * s, tw * 1.8, th * 1.8, 4 * s, darkTop, darkLeft, darkRight);
      isoBox(ctx, sx - tw * 0.32, sy - th * 0.22, tw * 0.96, th * 0.88, 22 * s, woodTop, darkLeft, darkRight);
      isoBox(ctx, sx - tw * 0.65, sy - th * 0.52 - 18 * s, tw * 0.16, th * 0.16, 18 * s, '#64748B', '#475569', '#334155');
      isoBox(ctx, sx + tw * 0.48, sy + th * 0.16, tw * 0.62, th * 0.52, 12 * s, roofLeft, woodLeft, woodRight);
      if (night > 0.25 && !isBlueprint) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.75)';
        ctx.fillRect(sx - tw * 0.38, sy - 11 * s, 9 * s, 6 * s);
      }
    } else if (id === 'war_senate') {
      // 2×2 元老院帝国军政厅（白石阶台 + 万神殿鎏金大穹顶 + 双绯红军团旗）
      isoBox(ctx, sx, sy + 2 * s, tw * 1.86, th * 1.86, 7 * s, darkTop, darkLeft, darkRight);
      isoBox(ctx, sx, sy - 5 * s, tw * 1.46, th * 1.46, 22 * s, topStone, leftStone, rightStone);
      // 鎏金万神殿大穹顶
      ctx.fillStyle = goldTop;
      ctx.beginPath();
      ctx.arc(sx, sy - 27 * s, 21 * s, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = goldRight;
      ctx.lineWidth = Math.max(1.2, 2 * s);
      ctx.stroke();
      // 两侧帝国绯红旌旗
      ctx.fillStyle = '#BE123C';
      ctx.fillRect(sx - tw * 0.74, sy - 34 * s, 7 * s, 16 * s);
      ctx.fillRect(sx + tw * 0.62, sy - 34 * s, 7 * s, 16 * s);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(sx, sy - 49 * s, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ============ 14. 《罗马帝国元老院军政厅 · 全网征伐》四标签联机大战弹窗 ============

  _renderWarRoomModal(ctx, game, H) {
    const W = this.W;
    const eng = game.engine;
    const war = eng.stats.war || {};
    const league = war.league || getEmpireLeague(war.elo || 1000);
    const isWide = W >= 680;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
    ctx.fillRect(0, 0, W, H);

    const mw = isWide ? Math.min(760, W - 24) : Math.min(460, W - 16);
    const mh = isWide ? Math.min(570, H - 20) : Math.min(740, H - 20);
    const mx = (W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 顶部帝国护照栏
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isWide ? 18 : 15.5}px ${FONT}`;
    ctx.fillText(`${war.banner || '🦅'} 罗马帝国军政厅 · 全网城邦征伐`, mx + 18, my + 24);
    this._drawCloseBtn(ctx, mx + mw - 44, my + 10, () => game.closeOverlay());

    // 城邦战码 / 军阶 / 战力 / 军备物资 / 护盾胶囊行
    const infoY = my + 44;
    roundRect(ctx, mx + 14, infoY, mw - 28, isWide ? 46 : 62, 12);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.94)';
    ctx.fill();
    ctx.strokeStyle = `${league.color}66`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = league.color;
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText(
      `${league.badge} ${league.name} (Elo ${war.elo || 1000})  ·  ⚔ 战力 ${war.combatPower || 200}  ·  🪪 战码 ${war.cityId || ''}`,
      mx + 24,
      infoY + 16,
      mw - 175
    );
    const shieldHrs = Math.ceil((war.shieldRemainingMs || 0) / 3600000);
    const moralePct = Math.round((getMoraleMultiplier(eng.stats.happiness) - 1) * 100);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(
      `📦 军备 ${war.warSupplies || 0} (+${war.dailySupplies || 8}/日) · 👥 兵员 ${war.armyPop || 0}/${war.troopCap || 16} · 金库护财 ${Math.round((war.vaultProtectPct || 0) * 100)}% · 士气 ${moralePct >= 0 ? '+' : ''}${moralePct}%${shieldHrs > 0 ? ` · 🛡 护盾 ${shieldHrs}h` : ''}`,
      mx + 24,
      infoY + (isWide ? 34 : 36),
      mw - 175
    );

    // 右侧同步全网 + 换徽旗按钮
    const syncW = 74;
    const syncX = mx + mw - 20 - syncW;
    roundRect(ctx, syncX, infoY + 8, syncW, 30, 8);
    ctx.fillStyle = game.warNet.online ? '#059669' : '#0284C7';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 10.5px ${FONT}`;
    ctx.fillText('🌐 同步全网', syncX + syncW / 2, infoY + 23.5);
    this._addBtn(syncX, infoY + 8, syncW, 30, '同步城邦', () => game.syncCityOnline({ silent: false }));

    const banX = syncX - 54;
    roundRect(ctx, banX, infoY + 8, 48, 30, 8);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText(`${war.banner || '🦅'}旗`, banX + 24, infoY + 23.5);
    this._addBtn(banX, infoY + 8, 48, 30, '切换军旗', () => game.cycleEmpireBanner());

    // 若城邦有临时战损，展示醒目的一键免费修复横条（强调零永久毁城规则）
    let tabY = infoY + (isWide ? 54 : 70);
    if ((war.damagedCount || 0) > 0) {
      roundRect(ctx, mx + 14, tabY, mw - 28, 28, 8);
      ctx.fillStyle = 'rgba(180, 83, 9, 0.35)';
      ctx.fill();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FDE68A';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(`🔥 城防有 ${war.damagedCount} 处临时战损（绝不永久删建筑，3日自动修好）`, mx + 22, tabY + 14.5, mw - 140);
      roundRect(ctx, mx + mw - 104, tabY + 4, 84, 20, 6);
      ctx.fillStyle = '#10B981';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText('🛠 一键修复', mx + mw - 62, tabY + 14.5);
      this._addBtn(mx + mw - 104, tabY + 4, 84, 20, '一键修复战损', () => game.repairCityDamage());
      tabY += 34;
    }

    // 4 大标签切换条
    const tabs = [
      { id: 'expedition', label: '⚔ 全网出征' },
      { id: 'legion', label: `🛡 军团整编 (${war.armyCount || 0}/${war.garrisonCount || 0})` },
      { id: 'reports', label: `📜 战报复仇 (${game.warInbox.length})` },
      { id: 'ladder', label: '🏆 帝国天梯' },
    ];
    const tGap = 6;
    const tW = Math.floor((mw - 28 - tGap * (tabs.length - 1)) / tabs.length);
    tabs.forEach((tb, i) => {
      const bx = mx + 14 + i * (tW + tGap);
      const active = game.warTab === tb.id;
      roundRect(ctx, bx, tabY, tW, 30, 9);
      ctx.fillStyle = active ? '#DC2626' : 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.strokeStyle = active ? '#FCA5A5' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = active ? 1.5 : 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${isWide ? 11.5 : 10}px ${FONT}`;
      ctx.fillText(tb.label, bx + tW / 2, tabY + 15.5, tW - 8);
      this._addBtn(bx, tabY, tW, 30, `征伐标签:${tb.id}`, () => game.setWarTab(tb.id));
    });

    const bodyY = tabY + 38;
    const footH = 44;
    const bodyH = my + mh - bodyY - footH - 10;

    if (game.warTab === 'expedition') {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(
        game.warStatusMsg || '匹配 ±15% 公平战力城邦（攻城前享 20s 免费侦察，90s 实时攻城）',
        mx + 16,
        bodyY + 8,
        mw - 32
      );
      const list = game.warOpponents || [];
      const cardY0 = bodyY + 22;
      const cGap = 8;
      const cols = isWide ? Math.min(3, Math.max(1, list.length)) : 1;
      const cardW = isWide ? Math.floor((mw - 28 - cGap * (cols - 1)) / cols) : mw - 28;
      const cardH = isWide ? bodyH - 26 : Math.min(118, Math.floor((bodyH - 24 - cGap * 2) / 3));

      list.slice(0, 3).forEach((opp, idx) => {
        const cx = isWide ? mx + 14 + idx * (cardW + cGap) : mx + 14;
        const cy = isWide ? cardY0 : cardY0 + idx * (cardH + cGap);
        const oppLg = getEmpireLeague(opp.elo || 1000);
        const garCnt = getArmyCount(opp.garrison);
        const vPct = Math.round(computeVaultProtection(opp.buildings || []) * 100);
        const wallCnt = (opp.buildings || []).filter((b) => b.id === 'city_wall' || b.id === 'city_gate').length;
        const twCnt = (opp.buildings || []).filter((b) => b.id === 'watch_tower' || b.id === 'siege_bastion').length;

        roundRect(ctx, cx, cy, cardW, cardH, 13);
        ctx.fillStyle = opp.isNpc ? 'rgba(30, 41, 59, 0.92)' : 'rgba(15, 52, 67, 0.92)';
        ctx.fill();
        ctx.strokeStyle = opp.isNpc ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = opp.isNpc ? '#FDE68A' : '#7DD3FC';
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(opp.isNpc ? '🏛 帝国战役城邦' : '🌐 全网真实玩家城邦', cx + 12, cy + 16);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 ${isWide ? 14 : 13}px ${FONT}`;
        ctx.fillText(`${opp.banner || '🛡'} ${opp.cityName}`, cx + 12, cy + 36, cardW - 24);

        ctx.fillStyle = oppLg.color;
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(`${oppLg.badge} ${oppLg.name} · Elo ${opp.elo || 1000} · ⚔ 战力 ${opp.power || 300}`, cx + 12, cy + 56, cardW - 24);

        ctx.fillStyle = '#CBD5E1';
        ctx.font = `600 10.5px ${FONT}`;
        ctx.fillText(`🧱 城墙 ${wallCnt} · 🏹 防御塔 ${twCnt} · 🛡 守军 ${garCnt}`, cx + 12, cy + 76, cardW - 24);

        if (isWide) {
          ctx.fillStyle = '#A7F3D0';
          ctx.font = `700 10.5px ${FONT}`;
          ctx.fillText(`💰 预计可掠：约 $${Math.round(Math.max(0, (opp.cash - 350) * (1 - vPct / 100) * 0.18))} · 物资 ${Math.round(Math.max(0, (opp.warSupplies - 30) * (1 - vPct / 100) * 0.18))}`, cx + 12, cy + 98, cardW - 24);
          ctx.fillStyle = '#94A3B8';
          ctx.font = `600 10px ${FONT}`;
          ctx.fillText(`🪪 战码：${opp.cityId} · Lv.${opp.mayorTier || 1} 市长`, cx + 12, cy + 118, cardW - 24);
        }

        const atkBtnY = isWide ? cy + cardH - 44 : cy + cardH - 34;
        const atkBtnX = isWide ? cx + 12 : cx + cardW - 118;
        const atkBtnW = isWide ? cardW - 24 : 106;
        const atkBtnH = isWide ? 34 : 26;
        roundRect(ctx, atkBtnX, atkBtnY, atkBtnW, atkBtnH, 9);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText('⚔ 侦察出征', atkBtnX + atkBtnW / 2, atkBtnY + atkBtnH / 2 + 0.5);
        this._addBtn(atkBtnX, atkBtnY, atkBtnW, atkBtnH, `出征:${opp.cityId}`, () =>
          game.startSiegeAgainst(opp, { friendly: false })
        );
      });
    } else if (game.warTab === 'legion') {
      const unlocked = eng.getUnlockedUnits();
      const rowH = Math.floor((bodyH - 22) / ROMAN_UNITS.length);
      ROMAN_UNITS.forEach((u, idx) => {
        const ry = bodyY + idx * rowH;
        const canRec = !!unlocked[u.id];
        const expCnt = eng.army[u.id] || 0;
        const garCnt = eng.garrison[u.id] || 0;

        roundRect(ctx, mx + 14, ry, mw - 28, rowH - 6, 11);
        ctx.fillStyle = canRec ? 'rgba(30, 41, 59, 0.94)' : 'rgba(15, 23, 42, 0.72)';
        ctx.fill();
        ctx.strokeStyle = canRec ? `${u.color}88` : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 13px ${FONT}`;
        ctx.fillText(`${u.icon} ${u.name}`, mx + 24, ry + 18);
        ctx.fillStyle = '#FDE68A';
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(`$${u.costCash} · 📦${u.costSupplies} · 👥${u.popCost} · 军饷$${u.upkeep}/日`, mx + 142, ry + 18, mw - 310);

        ctx.fillStyle = '#94A3B8';
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(
          canRec ? u.roleDesc : `🔒 需建造「${FACILITY_MAP[u.reqFacility]?.name || u.reqFacility}」解锁`,
          mx + 24,
          ry + 38,
          mw - 240
        );

        ctx.fillStyle = '#E2E8F0';
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(`⚔ 远征 ${expCnt}   🛡 守城 ${garCnt}`, mx + 24, ry + Math.min(rowH - 16, 56));

        // 右侧招募与调防按钮组
        const bw = isWide ? 66 : 54;
        const bh = 26;
        const by = ry + Math.floor((rowH - 6 - bh) / 2);
        const rx = mx + mw - 24;
        const actions = [
          { lbl: '+远征', id: `招募远征:${u.id}`, col: canRec ? '#DC2626' : '#334155', dis: !canRec, fn: () => game.recruitArmyUnit(u.id, false) },
          { lbl: '+守城', id: `招募守城:${u.id}`, col: canRec ? '#0284C7' : '#334155', dis: !canRec, fn: () => game.recruitArmyUnit(u.id, true) },
          { lbl: '⇄调防', id: `调防:${u.id}`, col: expCnt > 0 || garCnt > 0 ? '#475569' : '#1E293B', dis: expCnt <= 0 && garCnt <= 0, fn: () => game.transferArmyUnit(u.id, expCnt > 0 ? 'toGarrison' : 'toArmy') },
        ];
        actions.forEach((act, ai) => {
          const ax = rx - (actions.length - ai) * (bw + 5) + 5;
          roundRect(ctx, ax, by, bw, bh, 7);
          ctx.fillStyle = act.col;
          ctx.fill();
          ctx.textAlign = 'center';
          ctx.fillStyle = act.dis ? '#64748B' : '#FFFFFF';
          ctx.font = `800 10.5px ${FONT}`;
          ctx.fillText(act.lbl, ax + bw / 2, by + bh / 2 + 0.5);
          this._addBtn(ax, by, bw, bh, act.id, act.fn, act.dis);
        });
      });
    } else if (game.warTab === 'reports') {
      const logs = game.warInbox || [];
      if (!logs.length) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#94A3B8';
        ctx.font = `700 13px ${FONT}`;
        ctx.fillText('尚无出征或守城战报，快去「全网出征」打响第一战吧！', mx + mw / 2, bodyY + bodyH / 2);
      } else {
        const show = logs.slice(0, 6);
        const rh = Math.min(54, Math.floor(bodyH / Math.max(1, show.length)));
        show.forEach((rep, i) => {
          const ry = bodyY + i * rh;
          const isDef = rep.role === 'defender';
          const starsTxt = '★'.repeat(rep.stars || 0) + '☆'.repeat(Math.max(0, 3 - (rep.stars || 0)));
          const eloD = isDef ? rep.defenderEloDelta : rep.attackerEloDelta ?? rep.eloDelta ?? 0;

          roundRect(ctx, mx + 14, ry, mw - 28, rh - 6, 10);
          ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
          ctx.fill();
          ctx.textAlign = 'left';
          ctx.fillStyle = isDef ? '#38BDF8' : '#FCA5A5';
          ctx.font = `800 11.5px ${FONT}`;
          ctx.fillText(
            `${isDef ? '🛡 守城' : '⚔ 攻城'} · ${isDef ? rep.attackerName : rep.defenderName}  ${starsTxt} (${rep.destructionPct}%)`,
            mx + 24,
            ry + 16,
            mw - 200
          );
          ctx.fillStyle = '#CBD5E1';
          ctx.font = `600 10px ${FONT}`;
          ctx.fillText(
            `${rep.friendly ? '友谊切磋(0损)' : `掠夺 $${rep.lootCash || 0} / 📦${rep.lootSupplies || 0} · Elo ${eloD >= 0 ? '+' : ''}${eloD}`}`,
            mx + 24,
            ry + 35,
            mw - 200
          );

          let rightCursor = mx + mw - 22;
          if (rep.canRevenge) {
            rightCursor -= 66;
            roundRect(ctx, rightCursor, ry + 10, 62, 26, 7);
            ctx.fillStyle = '#DC2626';
            ctx.fill();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `800 10.5px ${FONT}`;
            ctx.fillText('🔥 复仇', rightCursor + 31, ry + 23.5);
            this._addBtn(rightCursor, ry + 10, 62, 26, `复仇:${rep.battleId}`, () =>
              game.challengeByWarCode(rep.attackerId, { friendly: false, revengeOf: rep.battleId })
            );
            rightCursor -= 6;
          }
          if (rep.replay && rep.replay.defenderSnapshot?.buildings) {
            rightCursor -= 66;
            roundRect(ctx, rightCursor, ry + 10, 62, 26, 7);
            ctx.fillStyle = '#0284C7';
            ctx.fill();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `800 10.5px ${FONT}`;
            ctx.fillText('▶ 回放', rightCursor + 31, ry + 23.5);
            this._addBtn(rightCursor, ry + 10, 62, 26, `回放:${rep.battleId}`, () =>
              game.startSiegeAgainst(rep.replay.defenderSnapshot, { friendly: true, replay: { ...rep.replay, seed: rep.seed } })
            );
          }
        });
      }
    } else if (game.warTab === 'ladder') {
      const leaders = (game.warLeaderboard || []).slice(0, 8);
      const rh = Math.min(42, Math.floor(bodyH / Math.max(1, leaders.length)));
      leaders.forEach((ld, idx) => {
        const ry = bodyY + idx * rh;
        const lg = getEmpireLeague(ld.elo || 1000);
        const isSelf = ld.cityId === war.cityId;
        roundRect(ctx, mx + 14, ry, mw - 28, rh - 5, 9);
        ctx.fillStyle = isSelf ? 'rgba(14, 116, 144, 0.45)' : 'rgba(30, 41, 59, 0.88)';
        ctx.fill();
        ctx.textAlign = 'left';
        ctx.fillStyle = idx < 3 ? '#FDE047' : '#94A3B8';
        ctx.font = `900 12px ${FONT}`;
        ctx.fillText(`#${idx + 1}`, mx + 24, ry + (rh - 5) / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText(`${ld.banner || '🦅'} ${ld.cityName}${isSelf ? '（我）' : ''}`, mx + 56, ry + (rh - 5) / 2, mw - 250);
        ctx.textAlign = 'right';
        ctx.fillStyle = lg.color;
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(`${lg.badge} Elo ${ld.elo} · ⚔ ${ld.power}`, mx + mw - 24, ry + (rh - 5) / 2);
      });
    }

    // 底部操作按钮条
    const footY = my + mh - footH - 4;
    const fBtns = [
      { label: `🔄 换一批对手 (-$${REROLL_COST})`, id: '换一批对手', col: '#334155', fn: () => game.refreshMatchmaking({ paid: true }) },
      { label: '🤝 战码好友切磋', id: '战码约战', col: '#0284C7', fn: () => game.promptFriendChallenge() },
      { label: '🧱 建造城防军营', id: '前往军政建造', col: '#B45309', fn: () => game.openBuildPanel('military', 'city_wall') },
    ];
    const fGap = 8;
    const fW = Math.floor((mw - 28 - fGap * (fBtns.length - 1)) / fBtns.length);
    fBtns.forEach((fb, i) => {
      const fx = mx + 14 + i * (fW + fGap);
      roundRect(ctx, fx, footY, fW, 34, 10);
      ctx.fillStyle = fb.col;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${isWide ? 12 : 10.5}px ${FONT}`;
      ctx.fillText(fb.label, fx + fW / 2, footY + 17.5, fW - 8);
      this._addBtn(fx, footY, fW, 34, fb.id, fb.fn);
    });
  }

  // ============ 15. 90 秒罗马帝国实时异步攻城战场渲染与战术 HUD ============

  _renderSiegeBattle(ctx, game, H) {
    const W = this.W;
    const battle = game.battle;
    const cam = game.battleCam;
    const t = game.vfx.time || 0;
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;

    // 战场背景（深海/硝烟微暖苍穹）
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0C243B');
    bg.addColorStop(1, '#102F4C');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const vis = this._getVisibleGridRange(cam, H, W, 3);
    const roadMap = new Map();
    for (const b of battle.defender.buildings || []) {
      const d = FACILITY_MAP[b.id];
      if (d?.isRoad || d?.isTrack) roadMap.set(`${b.x},${b.y}`, b);
    }

    // 1) 绘制敌城真实 48×48 地形 + 桥梁 + 绿色边界/金色海滩可部署登陆点
    for (let sum = vis.minX + vis.minY; sum <= vis.maxX + vis.maxY; sum++) {
      const xStart = Math.max(vis.minX, sum - vis.maxY);
      const xEnd = Math.min(vis.maxX, sum - vis.minY);
      for (let gx = xStart; gx <= xEnd; gx++) {
        const gy = sum - gx;
        const unlocked = battle._isUnlocked(gx, gy);
        const ter = battle._terrainAt(gx, gy);
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);

        isoDiamond(ctx, sx, sy, tw * 1.01, th * 1.01);
        if (ter === 'water') ctx.fillStyle = unlocked ? '#0EA5E9' : '#0B4F78';
        else if (ter === 'sand') ctx.fillStyle = unlocked ? '#EAB308' : '#78663B';
        else if (ter === 'hill') ctx.fillStyle = unlocked ? '#3F8E47' : '#234C2B';
        else ctx.fillStyle = unlocked ? '#6BBF59' : '#2E5B3A';
        ctx.fill();

        if (unlocked && battle.deployTileSet.has(`${gx},${gy}`) && !battle.isReplay && battle.phase !== 'finished') {
          const pulse = 0.25 + 0.22 * Math.sin(t * 4.5 + (gx + gy) * 0.4);
          isoDiamond(ctx, sx, sy, tw * 0.9, th * 0.9);
          ctx.fillStyle = ter === 'sand' ? `rgba(250, 204, 21, ${pulse})` : `rgba(52, 211, 153, ${pulse})`;
          ctx.fill();
          ctx.strokeStyle = ter === 'sand' ? 'rgba(254, 240, 138, 0.75)' : 'rgba(110, 231, 183, 0.65)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        const rObj = roadMap.get(`${gx},${gy}`);
        if (rObj) {
          this._drawRoad(ctx, sx, sy, tw, th, rObj.roadMask || 15, rObj.id, 0, false, !!rObj.isBridge, 0, false, gx, gy);
        }
      }
    }

    // 2) 侦察阶段显示敌方防御塔射程圈（帮助规划突破口）
    if (battle.phase === 'scout') {
      for (const twObj of battle.targets) {
        if (!twObj.isTower || twObj.destroyed) continue;
        this._drawCoverageRing(ctx, twObj.cx, twObj.cy, twObj.attackRange, '#EF4444', cam, H);
      }
    }

    // 3) 按等距深度绘制所有建筑目标（未毁显示完整 2.5D 建筑+血条，已毁显示废墟烟痕）
    const sortedTargets = battle.targets.slice().sort((a, b) => a.cx + a.cy - (b.cx + b.cy));
    for (const tg of sortedTargets) {
      const [sx, sy] = this.gridToScreen(tg.cx, tg.cy, cam, H, W);
      if (tg.destroyed) {
        isoDiamond(ctx, sx, sy, tw * tg.fw * 0.72, th * tg.fh * 0.72);
        ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.font = `700 ${Math.max(10, Math.round(13 * cam.zoom))}px ${FONT}`;
        ctx.fillText('🔥', sx, sy - 4 * cam.zoom);
        continue;
      }
      this._drawFacility(ctx, sx, sy, tw, th, { id: tg.id, level: tg.level, wallMask: 15 }, 0, t, false, false, tg.x, tg.y);
      if (tg.hp < tg.maxHp || tg.isHall || tg.isVault || tg.isTower) {
        const bw = Math.max(24, 34 * cam.zoom);
        const by = sy - (tg.isTower ? 46 : 30) * cam.zoom;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(sx - bw / 2, by, bw, 4.5);
        ctx.fillStyle = tg.isHall ? '#FBBF24' : tg.isTower ? '#EF4444' : '#34D399';
        ctx.fillRect(sx - bw / 2, by, Math.max(2, bw * (tg.hp / Math.max(1, tg.maxHp))), 4.5);
      }
    }

    // 4) 绘制活跃攻守双方罗马军团单位与血条
    const aliveUnits = battle.units.filter((u) => u.alive).sort((a, b) => a.x + a.y - (b.x + b.y));
    for (const u of aliveUnits) {
      const [ux, uy] = this.gridToScreen(u.x, u.y, cam, H, W);
      const uDef = ROMAN_UNIT_MAP[u.id] || ROMAN_UNITS[0];
      const r = Math.max(6, (u.id === 'siege_ram' ? 11 : 8.5) * cam.zoom);
      const bob = Math.abs(Math.sin(t * 9 + u.uid)) * 2.5 * cam.zoom;

      // 龟甲阵金盾光环 / 鹰旗冲锋红环
      if (u.side === 'attacker' && battle.tacticActive.testudo > 0 && (u.id === 'legionary' || u.id === 'siege_ram')) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ux, uy - bob, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (u.side === 'attacker' && battle.tacticActive.eagle_charge > 0) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ux, uy - bob, r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
      ctx.beginPath();
      ctx.ellipse(ux, uy + 2, r * 0.9, r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = u.side === 'attacker' ? uDef.color : '#2563EB';
      ctx.beginPath();
      ctx.arc(ux, uy - bob - r * 0.4, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = u.side === 'attacker' ? '#FEF08A' : '#BAE6FD';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = `700 ${Math.max(9, Math.round(r * 1.15))}px ${FONT}`;
      ctx.fillText(uDef.icon, ux, uy - bob - r * 0.35);

      const hbw = Math.max(16, r * 2.2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(ux - hbw / 2, uy - bob - r * 1.75, hbw, 3.2);
      ctx.fillStyle = u.side === 'attacker' ? '#4ADE80' : '#38BDF8';
      ctx.fillRect(ux - hbw / 2, uy - bob - r * 1.75, Math.max(1, hbw * (u.hp / Math.max(1, u.maxHp))), 3.2);
    }

    // 5) 绘制箭矢、弩箭、巨石弹道与攻城集火冲击波
    for (const p of battle.projectiles) {
      const prog = 1 - p.ttl / Math.max(0.05, p.maxTtl);
      const px = p.x + (p.tx - p.x) * prog;
      const py = p.y + (p.ty - p.y) * prog;
      const [sx, sy] = this.gridToScreen(px, py, cam, H, W);
      const arc = Math.sin(prog * Math.PI) * (p.kind === 'boulder' ? 32 : 14) * cam.zoom;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy - arc, p.kind === 'boulder' ? 4.5 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const fx of battle.tacticFx) {
      if (fx.type === 'volley') {
        const [sx, sy] = this.gridToScreen(fx.x, fx.y, cam, H, W);
        const rad = (1.6 - fx.ttl) * 34 + 12;
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 6) 顶部攻城战况 HUD（敌城名 + 倒计时 + 摧毁度 + 3 星进度 + 收兵按钮）
    const topW = Math.min(W - 20, 760);
    const topX = (W - topW) / 2;
    roundRect(ctx, topX, 10, topW, 46, 13);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const phaseTxt = battle.isReplay
      ? `▶ 回放 ${Math.ceil(battle.battleLeft)}s`
      : battle.phase === 'scout'
        ? `🔭 侦察 ${Math.ceil(battle.scoutLeft)}s（点击绿/金边部署）`
        : `⚔ 攻城 ${Math.ceil(battle.battleLeft)}s`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 13px ${FONT}`;
    ctx.fillText(`${battle.defender.banner || '🛡'} ${battle.defender.cityName}`, topX + 14, 25, topW * 0.42);
    ctx.fillStyle = battle.phase === 'scout' ? '#FDE047' : '#FCA5A5';
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText(phaseTxt, topX + 14, 43, topW * 0.48);

    const stars = battle.getStars();
    const pct = battle.getDestructionPct();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FBBF24';
    ctx.font = `900 16px ${FONT}`;
    ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), topX + topW * 0.66, 26);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText(`摧毁度 ${pct}%`, topX + topW * 0.66, 44);

    const retW = 86;
    const retX = topX + topW - retW - 10;
    roundRect(ctx, retX, 18, retW, 30, 8);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 11.5px ${FONT}`;
    ctx.fillText(battle.isReplay ? '✕ 退出回放' : '🏳 收兵结算', retX + retW / 2, 33.5);
    this._addBtn(retX, 18, retW, 30, '攻城收兵', () => (battle.isReplay ? game.exitBattleToCity() : game.retreatBattle()));

    // 7) 底部军团部署栏 + 三大统帅战术栏
    if (!battle.isReplay && !game.battleResult) {
      const dockW = Math.min(W - 16, 780);
      const dockX = (W - dockW) / 2;
      const dockH = 82;
      const dockY = H - dockH - 8;
      roundRect(ctx, dockX, dockY, dockW, dockH, 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      const totalBtns = ROMAN_UNITS.length + COMMANDER_TACTICS.length;
      const gap = 6;
      const bw = Math.floor((dockW - 20 - gap * (totalBtns - 1)) / totalBtns);

      ROMAN_UNITS.forEach((u, i) => {
        const bx = dockX + 10 + i * (bw + gap);
        const rem = battle.remainingArmy[u.id] || 0;
        const sel = game.battleSelectedUnit === u.id;
        roundRect(ctx, bx, dockY + 8, bw, dockH - 16, 10);
        ctx.fillStyle = sel ? `${u.color}55` : 'rgba(30, 41, 59, 0.9)';
        ctx.fill();
        ctx.strokeStyle = sel ? '#FDE047' : rem > 0 ? u.color : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = sel ? 2 : 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = `700 20px ${FONT}`;
        ctx.fillText(u.icon, bx + bw / 2, dockY + 28);
        ctx.fillStyle = rem > 0 ? '#FFFFFF' : '#64748B';
        ctx.font = `800 10.5px ${FONT}`;
        ctx.fillText(`${u.short} ×${rem}`, bx + bw / 2, dockY + 56, bw - 6);
        this._addBtn(bx, dockY + 8, bw, dockH - 16, `选择兵种:${u.id}`, () => game.selectBattleUnit(u.id), rem <= 0);
      });

      COMMANDER_TACTICS.forEach((tc, i) => {
        const bx = dockX + 10 + (ROMAN_UNITS.length + i) * (bw + gap);
        const cd = Math.ceil(battle.tacticCd[tc.id] || 0);
        const active = (battle.tacticActive[tc.id] || 0) > 0;
        const locked = tc.reqWarSenate && !battle.hasWarSenate;
        const dis = locked || cd > 0;
        roundRect(ctx, bx, dockY + 8, bw, dockH - 16, 10);
        ctx.fillStyle = active ? `${tc.color}66` : dis ? 'rgba(15, 23, 42, 0.75)' : 'rgba(127, 29, 29, 0.65)';
        ctx.fill();
        ctx.strokeStyle = active ? '#FFFFFF' : dis ? 'rgba(148, 163, 184, 0.22)' : tc.color;
        ctx.lineWidth = active ? 2 : 1.2;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = `700 19px ${FONT}`;
        ctx.fillText(tc.icon, bx + bw / 2, dockY + 28);
        ctx.fillStyle = dis ? '#94A3B8' : '#FEF08A';
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(locked ? '🔒军政厅' : cd > 0 ? `${cd}s` : tc.short, bx + bw / 2, dockY + 56, bw - 6);
        this._addBtn(bx, dockY + 8, bw, dockH - 16, `战术:${tc.id}`, () => game.triggerBattleTactic(tc.id), dis);
      });
    }

    this._renderBanners(ctx, game);

    // 8) 战后结算战果卡
    if (game.battleResult) {
      const r = game.battleResult;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
      ctx.fillRect(0, 0, W, H);
      const cw = Math.min(440, W - 28);
      const ch = 310;
      const cx = (W - cw) / 2;
      const cy = (H - ch) / 2;
      roundRect(ctx, cx, cy, cw, ch, 18);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.strokeStyle = r.victory ? '#FBBF24' : '#64748B';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = r.victory ? '#FDE047' : '#CBD5E1';
      ctx.font = `900 22px ${FONT}`;
      ctx.fillText(r.victory ? '🏆 攻城大捷 · IMPERATOR!' : '🛡 攻势受挫 · 守城告捷', W / 2, cy + 36);

      ctx.fillStyle = '#FBBF24';
      ctx.font = `900 32px ${FONT}`;
      ctx.fillText('★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), W / 2, cy + 78);

      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 11.5px ${FONT}`;
      ctx.fillText(
        `${r.defenderName} · 摧毁度 ${r.destructionPct}% · ${r.serverVerified ? '✓ 全网服务端确定性裁定' : r.friendly ? '友谊切磋（0 战损）' : '帝国战役结算'}`,
        W / 2,
        cy + 112
      );

      roundRect(ctx, cx + 20, cy + 132, cw - 40, 102, 12);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(`💰 战利品：+$${r.lootCash} 现金 · +${r.lootSupplies} 军备物资`, W / 2, cy + 158);
      ctx.fillStyle = r.attackerEloDelta >= 0 ? '#4ADE80' : '#F87171';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(`🏅 天梯 Elo：${r.attackerEloDelta >= 0 ? '+' : ''}${r.attackerEloDelta}${r.gloryMedals ? ' · 👑 +1 荣耀勋章' : ''}`, W / 2, cy + 186);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 10.5px ${FONT}`;
      ctx.fillText(
        `金库保护 ${Math.round((r.vaultProtectPct || 0) * 100)}% · 守方建筑零永久损毁${r.shieldHours ? ` · 自动获 ${r.shieldHours}h 休战护盾` : ''}`,
        W / 2,
        cy + 214,
        cw - 56
      );

      roundRect(ctx, cx + 44, cy + ch - 54, cw - 88, 38, 12);
      ctx.fillStyle = '#10B981';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 14px ${FONT}`;
      ctx.fillText('🏛 凯旋返回我的城市', W / 2, cy + ch - 35);
      this._addBtn(cx + 44, cy + ch - 54, cw - 88, 38, '返回我的城市', () => game.exitBattleToCity());
    }
  }

  _drawCloseBtn(ctx, x, y, onClick) {
    ctx.save();
    roundRect(ctx, x, y, 30, 30, 15);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText('✕', x + 15, y + 16);
    ctx.restore();
    this._addBtn(x, y, 30, 30, '关闭', onClick);
  }
}
