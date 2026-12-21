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
import { resolveBuildingSpriteKey } from './assets.js';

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
  const m = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(s);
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

  gridToScreen(gx, gy, cam, H, W = this.W) {
    const vp = this.getViewport(H, W);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    const sx = vp.cx + (gx - gy) * tw + cam.panX;
    const sy = vp.cy + (gx + gy - (MAX_GRID_SIZE - 1)) * th + cam.panY;
    return [sx, sy];
  }

  screenToGridFloat(px, py, cam, H, W = this.W) {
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

  screenToGrid(px, py, cam, H, W = this.W) {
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

    const bpMode = game.getActiveBlueprintMode();
    this._renderCityScene(ctx, game, H, bpMode);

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

    this._renderBanners(ctx, game);

    if (game.overlay === 'visit_confirm') this._renderVisitConfirmModal(ctx, game, H);
    else if (game.overlay === 'policy') this._renderPolicyModal(ctx, game, H);
    else if (game.overlay === 'quests') this._renderQuestsModal(ctx, game, H);
    else if (game.overlay === 'rules') this._renderRulesModal(ctx, game, H);
    else if (game.overlay === 'almanac') this._renderAlmanacModal(ctx, game, H);
    else if (game.overlay === 'event' && game.engine.pendingEvent) this._renderEventModal(ctx, game, H);
    else if (game.overlay === 'menu') this._renderMenuModal(ctx, game, H);

    if (game.vfx.portal) {
      this._renderPortalWipe(ctx, game.vfx.portal, H, game.vfx.time);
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

    // Pass A: 可见地表、2.5D 立体江海湖泊、未解锁区雾层、热力/蓝图/轨交覆盖、道路引导黄虚线
    const waterMeta = this._getWaterMeta(eng);
    for (let s = minS; s <= maxS; s++) {
      const gxStart = Math.max(vis.minGx, s - vis.maxGy);
      const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
      for (let gx = gxStart; gx <= gxEnd; gx++) {
        const gy = s - gx;
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
        if (sx < -tw * 2.4 || sx > W + tw * 2.4 || sy < -th * 4 || sy > H + th * 5) continue;
        const tile = eng.tileAt(gx, gy);

        this._drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode, isMacroLOD, waterMeta[tile.idx]);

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

        if (tile.unlocked && bpMode !== 'normal' && (tile.terrain !== 'water' || bpMode === 'transit' || bpMode === 'underground')) {
          this._drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, bpMode);
        }

        const isSelected = !game.visitingShowcase && game.selectedTile && game.selectedTile.x === gx && game.selectedTile.y === gy;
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
        const candidates = [tile.building, tile.trackOverlay];
        for (const obj of candidates) {
          if (!obj) continue;
          const def = FACILITY_MAP[obj.id];
          if (def?.isTrack && (obj.elevation || 0) < 0) {
            const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
            this._drawTrack(ctx, sx, sy, tw, th, obj, def, tile.terrain === 'water', night, isBlueprint || isUnderground, bpMode);
          }
        }
      }
    }
    if (bpMode === 'underground' || bpMode === 'transit') {
      this._drawUndergroundTrains(ctx, eng, cam, H);
    }

    // 5) 地面道路、城市高速、跨河大桥与地面轨道层（elevation === 0）
    for (let s = minS; s <= maxS; s++) {
      const gxStart = Math.max(vis.minGx, s - vis.maxGy);
      const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
      for (let gx = gxStart; gx <= gxEnd; gx++) {
        const gy = s - gx;
        const tile = eng.tileAt(gx, gy);
        if (!tile.building) continue;
        const def = FACILITY_MAP[tile.building.id];
        if (!def || (!def.isRoad && !(def.isTrack && (tile.building.elevation || 0) === 0))) continue;
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
        if (sx < -tw * 2.5 || sx > W + tw * 2.5 || sy < -th * 4 || sy > H + th * 5) continue;
        if (def.isRoad) {
          this._drawRoad(
            ctx,
            sx,
            sy,
            tw,
            th,
            tile.building.roadMask || 0,
            tile.building.id,
            night,
            isBlueprint,
            tile.terrain === 'water' || !!tile.building.isBridge,
            tile.building.elevation || 0,
            isMacroLOD
          );
        } else {
          this._drawTrack(ctx, sx, sy, tw, th, tile.building, def, tile.terrain === 'water', night, isBlueprint, bpMode);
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

    // 预分桶视口内可见的地面车辆、人行道市民、公园散步市民、地面/高架列车（按等距画家深度序与建筑严格遮挡！）
    const { groundBuckets, elevatedBuckets } = this._collectVisibleTrafficBuckets(eng, vis, minS, maxS, isMacroLOD);
    const entityAlpha = isUnderground ? 0.32 : isBlueprint ? 0.58 : 1;

    // Pass B: 严格按等距画家深度序绘制所有立体建筑、山丘树木、未解锁拓荒森林、地面车流与行人、高架轨道 (+10m) 及高架列车！
    for (let s = minS; s <= maxS; s++) {
      const gxStart = Math.max(vis.minGx, s - vis.maxGy);
      const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
      const elevatedTrackDraws = [];
      for (let gx = gxStart; gx <= gxEnd; gx++) {
        const gy = s - gx;
        const tile = eng.tileAt(gx, gy);
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
        if (sx < -tw * 3 || sx > W + tw * 3 || sy < -th * 6 || sy > H + th * 6) continue;

        if (tile.building) {
          const def = FACILITY_MAP[tile.building.id];
          if (def && def.isTrack && (tile.building.elevation || 0) > 0) {
            elevatedTrackDraws.push([sx, sy, tile.building, def, tile.terrain === 'water']);
          } else if (def && !def.isRoad && !def.isTrack) {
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
        } else if (!tile.unlocked && tile.terrain !== 'water' && !isOverlay) {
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
        } else if (tile.terrain === 'hill' && !isOverlay && (!isMacroLOD || (gx + gy) % 2 === 0)) {
          this._drawScenicTree(ctx, sx, sy + 2 * cam.zoom, 1.0 * cam.zoom, 'pine', isBlueprint, isOverlay, night);
        }

        // 暂存本对角线高架轻轨/铁路（待地面车流与行人绘完后再绘，使车辆真实从高架桥下穿过！）
        if (tile.trackOverlay && (tile.trackOverlay.elevation || 0) > 0) {
          const oDef = FACILITY_MAP[tile.trackOverlay.id];
          if (oDef) {
            elevatedTrackDraws.push([sx, sy, tile.trackOverlay, oDef, tile.terrain === 'water']);
          }
        }
      }

      // 6a) 地面道路车流、人行道市民、公园行人、地面列车（精准被前景高楼与上跨高架轨交自然遮挡！）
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
            this._drawIsoTrain(ctx, item.ref, item.lift, item.isMetro, cam, H);
          }
        }
        ctx.restore();
      }

      // 6b) 高架轨交 (+10m) 上跨地面道路与车辆
      for (const [esx, esy, eObj, eDef, eWater] of elevatedTrackDraws) {
        this._drawTrack(ctx, esx, esy, tw, th, eObj, eDef, eWater, night, isBlueprint, bpMode);
      }

      // 6c) 高架轻轨/高架铁路列车（行驶于高架轨交上方，且依然受前景摩天楼遮挡！）
      const eBucket = elevatedBuckets.get(s);
      if (eBucket) {
        if (eBucket.length > 1) eBucket.sort((a, b) => a.depth - b.depth);
        ctx.save();
        if (entityAlpha < 1) ctx.globalAlpha = entityAlpha;
        for (const item of eBucket) {
          this._drawIsoTrain(ctx, item.ref, item.lift, item.isMetro, cam, H);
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

    // 10) 蓝图建筑 3D 绿/红盒预览 / 选中建筑楼顶指针与服务覆盖圈
    if (!game.visitingShowcase) {
      if (game.pendingPlacement) {
        this._drawPendingPlacement(ctx, game, cam, H, t);
      } else if (game.selectedTile) {
        const st = eng.tileAt(game.selectedTile.x, game.selectedTile.y);
        if (st && st.building) {
          const sDef = FACILITY_MAP[st.building.id];
          if (sDef.radius) {
            this._drawCoverageRing(ctx, st.x, st.y, sDef.radius, sDef.color, cam, H);
          }
          const [ssx, ssy] = this.gridToScreen(st.x, st.y, cam, H, W);
          const spKey = resolveBuildingSpriteKey(st.building);
          const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
          const roofLift = sp
            ? tw * 2.0 * (sp.tileSpan || 1.22) * (sp.h / sp.w) * (sp.anchorY || 0.96) - th * 0.92 + 6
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
        [20, 20, 220, 'rgba(148, 206, 78, 0.16)'],
        [30, 18, 210, 'rgba(116, 178, 60, 0.15)'],
        [24, 30, 240, 'rgba(144, 198, 72, 0.15)'],
        [10, 24, 210, 'rgba(72, 136, 44, 0.14)'],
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

    // ---- A. 宏观 48×48 多阶海深外海大洋、海岸双层浪花、涌浪与尾迹帆船 ----
    const surfCol = isBlueprint ? '#9BC0E6' : isOverlay ? '#142C45' : lerpColor('#35C8D8', '#123C58', night * 0.82);
    const midCol = isBlueprint ? '#8CB4DF' : isOverlay ? '#10243A' : lerpColor('#1E98C8', '#0B2E4B', night * 0.82);
    const deepCol = isBlueprint ? '#7CA6D4' : isOverlay ? '#0D1B2A' : lerpColor('#156FA3', '#071E36', night * 0.84);
    const abyssCol = isBlueprint ? '#6E98C7' : isOverlay ? '#091422' : lerpColor('#0F578A', '#05162B', night * 0.86);

    const edge = MAX_GRID_SIZE - 0.5;
    // 外海远洋平滑渐深，与内海深水区 (depth>=2) 零接缝融合
    const [oStartX, oStartY] = pt(24, edge);
    const [oEndX, oEndY] = pt(32, edge + 20);
    const oceanGrad = ctx.createLinearGradient(oStartX, oStartY, oEndX, oEndY);
    oceanGrad.addColorStop(0, deepCol);
    oceanGrad.addColorStop(0.42, deepCol);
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

    // 仅在陆地直面外海的岸段绘制浅海过渡带（内海湾直接自然融入深蓝外海，无割裂白线）
    let runStart = null;
    for (let gx = -16; gx <= MAX_GRID_SIZE; gx++) {
      const land = gx < MAX_GRID_SIZE && isOuterSouthLand(gx);
      if (land && runStart === null) runStart = gx - 0.5;
      if (!land && runStart !== null) {
        const runEnd = gx - 0.5;
        drawPoly([pt(runStart, edge), pt(runEnd, edge), pt(runEnd, edge + 2.5), pt(runStart, edge + 2.5)], midCol);
        drawPoly([pt(runStart, edge), pt(runEnd, edge), pt(runEnd, edge + 1.05), pt(runStart, edge + 1.05)], surfCol);
        runStart = null;
      }
    }
    runStart = null;
    for (let gy = 18; gy <= MAX_GRID_SIZE; gy++) {
      const land = gy < MAX_GRID_SIZE && isOuterEastLand(gy);
      if (land && runStart === null) runStart = gy - 0.5;
      if (!land && runStart !== null) {
        const runEnd = gy - 0.5;
        drawPoly([pt(edge, runStart), pt(edge + 2.5, runStart), pt(edge + 2.5, runEnd), pt(edge, runEnd)], midCol);
        drawPoly([pt(edge, runStart), pt(edge + 1.05, runStart), pt(edge + 1.05, runEnd), pt(edge, runEnd)], surfCol);
        runStart = null;
      }
    }

    if (!isOverlay && !isMacroLOD) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      // 1) 仅沿外围陆地岸段绘制双层拍岸白沫浪花
      const strokeSurfRuns = (runs, alpha, lw) => {
        ctx.strokeStyle = night > 0.4 ? `rgba(186,230,253,${alpha * 0.62})` : `rgba(255,255,255,${alpha})`;
        ctx.lineWidth = Math.max(1.1, lw * s);
        for (const pts of runs) {
          if (pts.length < 2) continue;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
        }
      };
      const southP = [];
      const southS = [];
      let curP = [];
      let curS = [];
      for (let gx = -12; gx <= MAX_GRID_SIZE - 1; gx++) {
        if (isOuterSouthLand(gx)) {
          const w1 = Math.sin(t * 2.1 + gx * 0.55) * 0.1;
          const w2 = Math.cos(t * 1.7 + gx * 0.45) * 0.12;
          curP.push(pt(gx, edge + 0.28 + w1));
          curS.push(pt(gx, edge + 0.88 + w2));
        } else if (curP.length) {
          southP.push(curP);
          southS.push(curS);
          curP = [];
          curS = [];
        }
      }
      if (curP.length) {
        southP.push(curP);
        southS.push(curS);
      }
      strokeSurfRuns(southS, 0.32, 1.45);
      strokeSurfRuns(southP, 0.68, 2.1);

      const eastP = [];
      const eastS = [];
      curP = [];
      curS = [];
      for (let gy = 18; gy <= MAX_GRID_SIZE - 1; gy++) {
        if (isOuterEastLand(gy)) {
          const w1 = Math.sin(t * 2.0 + gy * 0.58) * 0.1;
          const w2 = Math.cos(t * 1.65 + gy * 0.48) * 0.12;
          curP.push(pt(edge + 0.28 + w1, gy));
          curS.push(pt(edge + 0.88 + w2, gy));
        } else if (curP.length) {
          eastP.push(curP);
          eastS.push(curS);
          curP = [];
          curS = [];
        }
      }
      if (curP.length) {
        eastP.push(curP);
        eastS.push(curS);
      }
      strokeSurfRuns(eastS, 0.3, 1.4);
      strokeSurfRuns(eastP, 0.64, 2.0);

      // 2) 外海滚动涌浪与日光/月光碎金高光
      const swells = [
        [4, edge + 3.6], [13, edge + 5.2], [22, edge + 3.4], [31, edge + 6.1], [41, edge + 4.4],
        [18, edge + 8.5], [35, edge + 9.2], [edge + 3.6, 24], [edge + 5.4, 33], [edge + 3.8, 42],
        [edge + 7.2, 39], [edge + 8.4, 28],
      ];
      ctx.strokeStyle = night > 0.4 ? 'rgba(186,230,253,0.22)' : 'rgba(255,255,255,0.34)';
      ctx.lineWidth = Math.max(1, 1.5 * s);
      for (let i = 0; i < swells.length; i++) {
        const drift = Math.sin(t * 1.15 + i * 1.37) * 0.38;
        const [sx, sy] = pt(swells[i][0] + drift, swells[i][1] + drift * 0.3);
        if (sx < -40 || sx > this.W + 40 || sy < -30 || sy > H + 30) continue;
        const len = (11 + (i % 3) * 4) * s;
        ctx.beginPath();
        ctx.moveTo(sx - len, sy + 1.2 * s);
        ctx.quadraticCurveTo(sx, sy - 2.6 * s, sx + len, sy + 1.2 * s);
        ctx.stroke();

        const glint = Math.sin(t * 2.8 + i * 2.13);
        if (glint > 0.45) {
          ctx.fillStyle = night > 0.4 ? `rgba(224,242,254,${(glint - 0.45) * 0.7})` : `rgba(255,252,230,${(glint - 0.45) * 1.1})`;
          ctx.beginPath();
          ctx.ellipse(sx + 4 * s, sy - 2 * s, Math.max(0.5, 3.2 * s), Math.max(0.5, 1.1 * s), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3) 外海与核心内湾游弋帆船（带 V 字白浪尾迹）
      const boats = [
        [24 + Math.sin(t * 0.22) * 2.5, edge + 2.8 + Math.cos(t * 0.2) * 0.4, Math.cos(t * 0.22) >= 0 ? 1 : -1],
        [40 + Math.cos(t * 0.18) * 2.0, edge + 2.4 + Math.sin(t * 0.24) * 0.4, -Math.sin(t * 0.18) >= 0 ? 1 : -1],
        [29.5 + Math.sin(t * 0.35) * 0.25, 29.5 + Math.cos(t * 0.32) * 0.2, Math.cos(t * 0.35) >= 0 ? 1 : -1],
      ];
      for (const [bx, by, dir] of boats) {
        const [sx, sy] = pt(bx, by);
        if (sx < -36 || sx > this.W + 36 || sy < -30 || sy > H + 30) continue;
        // 柔和 V 形尾迹白浪
        ctx.strokeStyle = night > 0.4 ? 'rgba(186,230,253,0.28)' : 'rgba(255,255,255,0.52)';
        ctx.lineWidth = Math.max(0.9, 1.2 * s);
        ctx.beginPath();
        ctx.moveTo(sx - dir * 5 * s, sy + 2 * s);
        ctx.lineTo(sx - dir * 18 * s, sy - 0.5 * s);
        ctx.moveTo(sx - dir * 5 * s, sy + 2.2 * s);
        ctx.lineTo(sx - dir * 17 * s, sy + 5.2 * s);
        ctx.stroke();
        // 船影与船体
        ctx.fillStyle = 'rgba(7, 30, 54, 0.26)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 3.2 * s, Math.max(0.5, 6.5 * s), Math.max(0.5, 2.2 * s), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.moveTo(sx - 6 * s, sy);
        ctx.lineTo(sx + 6 * s, sy);
        ctx.lineTo(sx + 3.5 * s, sy + 2.8 * s);
        ctx.lineTo(sx - 4 * s, sy + 2.8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 11 * s);
        ctx.lineTo(sx + dir * 6 * s, sy - 1 * s);
        ctx.lineTo(sx, sy - 1 * s);
        ctx.closePath();
        ctx.fill();
      }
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
    const minGx = vis ? vis.minGx : 0;
    const maxGx = vis ? vis.maxGx : MAX_GRID_SIZE - 1;
    const minGy = vis ? vis.minGy : 0;
    const maxGy = vis ? vis.maxGy : MAX_GRID_SIZE - 1;
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = isBlueprint ? 'rgba(59, 130, 246, 0.7)' : 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        if (!isUnlocked(gx, gy)) continue;
        if (!isUnlocked(gx, gy - 1)) {
          const a = this.gridToScreen(gx - 0.5, gy - 0.5, cam, H);
          const b = this.gridToScreen(gx + 0.5, gy - 0.5, cam, H);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
        if (!isUnlocked(gx + 1, gy)) {
          const a = this.gridToScreen(gx + 0.5, gy - 0.5, cam, H);
          const b = this.gridToScreen(gx + 0.5, gy + 0.5, cam, H);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
        if (!isUnlocked(gx, gy + 1)) {
          const a = this.gridToScreen(gx + 0.5, gy + 0.5, cam, H);
          const b = this.gridToScreen(gx - 0.5, gy + 0.5, cam, H);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
        if (!isUnlocked(gx - 1, gy)) {
          const a = this.gridToScreen(gx - 0.5, gy + 0.5, cam, H);
          const b = this.gridToScreen(gx - 0.5, gy - 0.5, cam, H);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
      }
    }
    ctx.stroke();
    ctx.restore();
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

  // 预计算并按地图缓存 48×48 水文元数据：区分海洋/河流/内湾泻湖、离岸水深、四向岸线/沙滩掩码与下游流速向量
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

    // 2) 分类 ocean / river / lagoon 并计算多源离岸水深 depth (0=浅岸, 1=中水, 2+=深海)
    const meta = new Array(total).fill(null);
    const depthArr = new Int16Array(total).fill(-1);
    const bfsQ = [];
    const isArchipelago = eng.mapId === 'emerald_coast';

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
          let wCount5 = 0;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              if (isWaterAt(x + dx, y + dy)) wCount5++;
            }
          }
          kind = wCount5 >= 14 ? 'ocean' : 'river';
        }

        let landMask = 0;
        let sandMask = 0;
        const dirs = [
          [1, 0, -1],
          [2, 1, 0],
          [4, 0, 1],
          [8, -1, 0],
        ];
        for (const [bit, dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (!isWaterAt(nx, ny)) {
            landMask |= bit;
            if (nx >= 0 && ny >= 0 && nx < N && ny < N && isSandGrid[ny * N + nx]) {
              sandMask |= bit;
            }
          }
        }

        if (landMask !== 0) {
          depthArr[idx] = 0;
          bfsQ.push(idx);
        }

        meta[idx] = { kind, depth: 0, landMask, sandMask, nearOcean: false, flowDx: 0, flowDy: 1 };
      }
    }

    for (let head = 0; head < bfsQ.length; head++) {
      const cur = bfsQ[head];
      const cx = cur % N;
      const cy = (cur - cx) / N;
      const d = depthArr[cur];
      const nbs = [
        [cx, cy - 1],
        [cx + 1, cy],
        [cx, cy + 1],
        [cx - 1, cy],
      ];
      for (const [nx, ny] of nbs) {
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const nIdx = ny * N + nx;
        if (isWaterGrid[nIdx] && depthArr[nIdx] === -1) {
          depthArr[nIdx] = d + 1;
          bfsQ.push(nIdx);
        }
      }
    }

    // 3) 写入最终水深、河口过渡标记与河流顺流方向
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        const m = meta[idx];
        if (!m) continue;
        m.depth = depthArr[idx] >= 0 ? Math.min(3, depthArr[idx]) : 2;
        if (m.kind === 'river') {
          let fx = 0;
          let fy = 1.2;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (!dx && !dy) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
              const nm = meta[ny * N + nx];
              if (!nm) continue;
              if (nm.kind === 'ocean') m.nearOcean = true;
              if (dy > 0) {
                fx += dx * 0.45;
                fy += dy * 0.85;
              }
            }
          }
          const len = Math.hypot(fx, fy) || 1;
          m.flowDx = fx / len;
          m.flowDy = fy / len;
        }
      }
    }

    this._waterMetaCache.set(key, meta);
    return meta;
  }

  _drawWaterTile(ctx, sx, sy, tw, th, tile, wMeta, night, t, bpMode, isMacroLOD = false) {
    const isBlueprint = bpMode === 'power' || bpMode === 'water' || bpMode === 'zone';
    const isUnderground = bpMode === 'underground';
    const isOverlay = bpMode !== 'normal';
    const kind = wMeta ? wMeta.kind : 'ocean';
    const depth = wMeta ? wMeta.depth : 0;
    const landMask = wMeta ? wMeta.landMask : 0;
    const sandMask = wMeta ? wMeta.sandMask : 0;
    const s = tw / ISO_TW;

    isoDiamond(ctx, sx, sy, tw + 0.75, th + 0.75);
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

    // 1) 水体基色：按海洋水深分层 / 河道翡翠清流渐变 / 泻湖碧玉水色渲染
    if (kind === 'river') {
      const edgeDay = wMeta?.nearOcean ? '#32C7CE' : '#28C0B4';
      const midDay = wMeta?.nearOcean ? '#28BAC9' : '#1EA3A3';
      const edgeCol = lerpColor(edgeDay, '#0E3A44', night * 0.8);
      const midCol = lerpColor(midDay, '#092B36', night * 0.82);
      const hasW = !!(landMask & 8);
      const hasE = !!(landMask & 2);
      if (!isMacroLOD && hasW !== hasE) {
        const g = hasW
          ? ctx.createLinearGradient(sx - tw * 0.5, sy - th * 0.5, sx + tw * 0.5, sy + th * 0.5)
          : ctx.createLinearGradient(sx + tw * 0.5, sy + th * 0.5, sx - tw * 0.5, sy - th * 0.5);
        g.addColorStop(0, edgeCol);
        g.addColorStop(0.85, midCol);
        g.addColorStop(1, midCol);
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = landMask ? edgeCol : midCol;
      }
      ctx.fill();
    } else if (kind === 'lagoon') {
      const shimmer = isMacroLOD ? 0 : (Math.sin(t * 1.6 + tile.x * 0.8 + tile.y * 0.6) * 0.5 + 0.5) * 0.2;
      const lagBase = lerpColor('#3AD2C4', '#5CE3D4', shimmer);
      ctx.fillStyle = night > 0.01 ? lerpColor(lagBase, '#113E4E', night * 0.8) : lagBase;
      ctx.fill();
    } else {
      // 海洋多阶水深色带（depth 0 浅海青绿 -> depth 1 中海蔚蓝 -> depth 2+ 深海宝石蓝，无缝衔接外海）
      const gentle = isMacroLOD ? 0 : (Math.sin(t * 1.35 + tile.x * 0.42 + tile.y * 0.36) * 0.5 + 0.5) * 0.16;
      if (depth === 0) {
        const base = gentle > 0.01 ? lerpColor('#35C8D8', '#26B3D0', gentle) : '#35C8D8';
        ctx.fillStyle = night > 0.01 ? lerpColor(base, '#123C58', night * 0.82) : base;
      } else if (depth === 1) {
        const base = gentle > 0.01 ? lerpColor('#1E98C8', '#1A85BA', gentle) : '#1E98C8';
        ctx.fillStyle = night > 0.01 ? lerpColor(base, '#0B2E4B', night * 0.82) : base;
      } else {
        ctx.fillStyle = lerpColor('#156FA3', '#071E36', night * 0.84);
      }
      ctx.fill();
    }

    // 2) 下沉式 2.5D 立体护岸与斜坡沙滩（N 上右岸 / W 上左岸向水下垂落并投射柔和岸影）
    const bankDrop = Math.max(2.0, 5.2 * s);
    const sandDrop = Math.max(1.4, 3.0 * s);
    const grassLip = Math.max(1.0, 1.7 * s);

    if (landMask & 1) {
      // N 岸（Top -> Right）
      const isSand = !!(sandMask & 1);
      const drop = isSand ? sandDrop : bankDrop;
      // 水面岸影
      ctx.fillStyle = isSand ? 'rgba(14, 56, 76, 0.14)' : 'rgba(6, 26, 40, 0.25)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - th + drop);
      ctx.lineTo(sx + tw, sy + drop);
      ctx.lineTo(sx + tw, sy + drop + 2.6 * s);
      ctx.lineTo(sx, sy - th + drop + 2.6 * s);
      ctx.closePath();
      ctx.fill();

      // 岸坡主体
      ctx.fillStyle = isSand
        ? lerpColor('#D9B56F', '#323A45', night * 0.72)
        : lerpColor('#876E50', '#242E3A', night * 0.75);
      ctx.beginPath();
      ctx.moveTo(sx, sy - th);
      ctx.lineTo(sx + tw, sy);
      ctx.lineTo(sx + tw, sy + drop);
      ctx.lineTo(sx, sy - th + drop);
      ctx.closePath();
      ctx.fill();

      // 草坡压檐或湿沙水线
      ctx.fillStyle = isSand
        ? lerpColor('#E9CE8E', '#3D4652', night * 0.7)
        : lerpColor('#549032', '#17302A', night * 0.7);
      ctx.beginPath();
      ctx.moveTo(sx, sy - th);
      ctx.lineTo(sx + tw, sy);
      ctx.lineTo(sx + tw, sy + grassLip);
      ctx.lineTo(sx, sy - th + grassLip);
      ctx.closePath();
      ctx.fill();
    }

    if (landMask & 8) {
      // W 岸（Left -> Top，迎光侧略明以突出 2.5D 立体折角）
      const isSand = !!(sandMask & 8);
      const drop = isSand ? sandDrop : bankDrop;
      ctx.fillStyle = isSand ? 'rgba(14, 56, 76, 0.12)' : 'rgba(6, 26, 40, 0.2)';
      ctx.beginPath();
      ctx.moveTo(sx - tw, sy + drop);
      ctx.lineTo(sx, sy - th + drop);
      ctx.lineTo(sx, sy - th + drop + 2.4 * s);
      ctx.lineTo(sx - tw, sy + drop + 2.4 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isSand
        ? lerpColor('#E4C37E', '#39424E', night * 0.72)
        : lerpColor('#A28864', '#2C3845', night * 0.75);
      ctx.beginPath();
      ctx.moveTo(sx - tw, sy);
      ctx.lineTo(sx, sy - th);
      ctx.lineTo(sx, sy - th + drop);
      ctx.lineTo(sx - tw, sy + drop);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isSand
        ? lerpColor('#EED79B', '#424B58', night * 0.7)
        : lerpColor('#619E39', '#1B3730', night * 0.7);
      ctx.beginPath();
      ctx.moveTo(sx - tw, sy);
      ctx.lineTo(sx, sy - th);
      ctx.lineTo(sx, sy - th + grassLip);
      ctx.lineTo(sx - tw, sy + grassLip);
      ctx.closePath();
      ctx.fill();
    }

    // 3) 前景岸线湿润水际线（E 下右岸 / S 下左岸）
    if (!isMacroLOD && (landMask & 6)) {
      ctx.strokeStyle = night > 0.4 ? 'rgba(10, 30, 46, 0.45)' : 'rgba(15, 76, 92, 0.32)';
      ctx.lineWidth = Math.max(1.2, 2.0 * s);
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

    // 4) 实时水面动态细节（海洋拍岸双层白浪/涌浪高光，河流顺流水流/桥墩尾波，泻湖柔光涟漪）
    if (!isMacroLOD) {
      if (kind === 'ocean') {
        // 靠岸双层起伏白沫浪花
        if (landMask) {
          const surfEdges = [
            [1, sx, sy - th + (sandMask & 1 ? sandDrop : bankDrop), sx + tw, sy + (sandMask & 1 ? sandDrop : bankDrop), -tw * 0.36, th * 0.36],
            [2, sx + tw, sy, sx, sy + th, -tw * 0.36, -th * 0.36],
            [4, sx, sy + th, sx - tw, sy, tw * 0.36, -th * 0.36],
            [8, sx - tw, sy + (sandMask & 8 ? sandDrop : bankDrop), sx, sy - th + (sandMask & 8 ? sandDrop : bankDrop), tw * 0.36, th * 0.36],
          ];
          const surfPhase = Math.sin(t * 2.2 + tile.x * 0.65 + tile.y * 0.55);
          const surfPhase2 = Math.cos(t * 1.85 + tile.x * 0.5 - tile.y * 0.45);
          const foamRgb = night > 0.4 ? '186,230,253' : '255,255,255';
          ctx.lineCap = 'round';
          for (const [bit, x0, y0, x1, y1, nx, ny] of surfEdges) {
            if (!(landMask & bit)) continue;
            const k1 = 0.09 + 0.06 * surfPhase;
            const k2 = 0.24 + 0.05 * surfPhase2;
            const mx = (x0 + x1) * 0.5;
            const my = (y0 + y1) * 0.5;
            ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.4 ? 0.22 : 0.34})`;
            ctx.lineWidth = Math.max(0.8, 1.15 * s);
            ctx.beginPath();
            ctx.moveTo(x0 + nx * k2, y0 + ny * k2);
            ctx.quadraticCurveTo(mx + nx * (k2 + 0.05), my + ny * (k2 + 0.05), x1 + nx * k2, y1 + ny * k2);
            ctx.stroke();

            ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.4 ? 0.42 : 0.72})`;
            ctx.lineWidth = Math.max(1.1, 1.75 * s);
            ctx.beginPath();
            ctx.moveTo(x0 + nx * k1, y0 + ny * k1);
            ctx.quadraticCurveTo(mx + nx * (k1 + 0.06), my + ny * (k1 + 0.06), x1 + nx * k1, y1 + ny * k1);
            ctx.stroke();
          }
        }
        // 中深海涌浪波峰与碎金微光
        if (depth >= 1) {
          const drift = Math.sin(t * 1.4 + tile.x * 0.9 + tile.y * 0.7) * 3.5 * s;
          ctx.strokeStyle = night > 0.4 ? 'rgba(186,230,253,0.2)' : 'rgba(255,255,255,0.32)';
          ctx.lineWidth = Math.max(0.9, 1.25 * s);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx - 6.5 * s + drift, sy + 1 * s);
          ctx.quadraticCurveTo(sx + drift, sy - 1.8 * s, sx + 6.5 * s + drift, sy + 1 * s);
          ctx.stroke();
        }
        const glint = Math.sin(t * 2.9 + tile.x * 2.3 + tile.y * 1.7);
        if (glint > 0.65) {
          const a = (glint - 0.65) / 0.35;
          ctx.fillStyle = night > 0.4 ? `rgba(224,242,254,${a * 0.45})` : `rgba(255,253,235,${a * 0.72})`;
          ctx.beginPath();
          ctx.ellipse(sx + (tile.x % 2 ? 4 : -4) * s, sy - 1 * s, Math.max(0.5, 2.5 * s), Math.max(0.5, 0.9 * s), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === 'river') {
        // 河流顺流丝滑水纹（投影河流方向至等距屏幕轴）
        const fdx = wMeta ? wMeta.flowDx : 0;
        const fdy = wMeta ? wMeta.flowDy : 1;
        const vx = (fdx - fdy) * tw;
        const vy = (fdx + fdy) * th;
        const vLen = Math.hypot(vx, vy) || 1;
        const ux = vx / vLen;
        const uy = vy / vLen;
        const px = -uy;
        const py = ux;
        const ribCol = night > 0.4 ? '165,243,252' : '228,255,250';
        ctx.lineCap = 'round';
        for (let i = 0; i < 2; i++) {
          const seed = posMod(tile.x * 0.37 + tile.y * 0.61 + i * 0.5, 1);
          const p = posMod(t * 0.52 + seed, 1);
          const alpha = Math.sin(p * Math.PI) * (night > 0.4 ? 0.24 : 0.46);
          const lat = (i === 0 ? -3.6 : 3.6) * s;
          const along = (p - 0.5) * 14 * s;
          const halfLen = 4.8 * s;
          const cx = sx + ux * along + px * lat;
          const cy = sy + 1.5 * s + uy * along + py * lat;
          ctx.strokeStyle = `rgba(${ribCol}, ${alpha})`;
          ctx.lineWidth = Math.max(0.85, 1.3 * s);
          ctx.beginPath();
          ctx.moveTo(cx - ux * halfLen, cy - uy * halfLen);
          ctx.lineTo(cx + ux * halfLen, cy + uy * halfLen);
          ctx.stroke();
        }
        // 跨河桥墩下方水流分水白沫
        if ((tile.building && tile.building.isBridge) || tile.trackOverlay) {
          const wp = posMod(t * 0.9 + tile.x * 0.3 + tile.y * 0.4, 1);
          ctx.strokeStyle = `rgba(255,255,255,${(1 - wp) * (night > 0.4 ? 0.28 : 0.55)})`;
          ctx.lineWidth = Math.max(0.8, 1.15 * s);
          ctx.beginPath();
          ctx.ellipse(sx + ux * 3 * s, sy + 2 * s + uy * 3 * s, Math.max(0.5, (4 + wp * 5) * s), Math.max(0.5, (2 + wp * 2.5) * s), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // 内湾泻湖晶莹波光与柔缓环纹
        const rp = posMod(t * 0.45 + tile.x * 0.4 + tile.y * 0.3, 1);
        ctx.strokeStyle = night > 0.4 ? `rgba(165,243,252,${Math.sin(rp * Math.PI) * 0.28})` : `rgba(255,255,255,${Math.sin(rp * Math.PI) * 0.48})`;
        ctx.lineWidth = Math.max(0.8, 1.1 * s);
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

    isoDiamond(ctx, sx, sy, tw + 0.6, th + 0.6);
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

    if (tile.terrain === 'sand') {
      ctx.fillStyle = lerpColor(checker ? '#EED79B' : '#E9D193', '#3B424D', night * 0.68);
      ctx.fill();
    } else if (tile.terrain === 'hill') {
      ctx.fillStyle = lerpColor(checker ? '#5D9B38' : '#589635', '#19322E', night * 0.68);
      ctx.fill();
    } else {
      ctx.fillStyle = lerpColor(checker ? '#6DAA3E' : '#69A63B', '#1D3834', night * 0.68);
      ctx.fill();
    }
  }

  _drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, mode) {
    let col = null;
    let stroke = null;
    const b = tile.building;
    const idx = tile.idx;

    if (mode === 'underground') {
      if ((b && FACILITY_MAP[b.id]?.isTransitStation) || (tile.trackOverlay && tile.trackOverlay.elevation < 0)) {
        col = 'rgba(56, 189, 248, 0.38)';
        stroke = '#38BDF8';
      }
    } else if (mode === 'transit') {
      const def = b ? FACILITY_MAP[b.id] : null;
      if (def?.isTransitStation || b?.id === 'bus_stop') {
        col = 'rgba(14, 165, 233, 0.65)';
        stroke = '#7DD3FC';
      } else if (def?.isTrack || tile.trackOverlay) {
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
  _drawPendingRoad(ctx, game, cam, H, t) {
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
    for (let ci = 0; ci < pr.cells.length; ci++) {
      const c = pr.cells[ci];
      const chk = game.engine.canBuild(c.x, c.y, facId, { elevation: elev });
      const tileHere = game.engine.tileAt(c.x, c.y);
      const isConnectAnchor =
        !chk.ok &&
        pr.cells.length > 1 &&
        (ci === 0 || ci === pr.cells.length - 1) &&
        tileHere &&
        ((tileHere.building && tileHere.building.id === facId) || (tileHere.trackOverlay && tileHere.trackOverlay.id === facId));
      const [sx, sy] = this.gridToScreen(c.x, c.y, cam, H);
      if (chk.ok) {
        validCount += 1;
        totalCost += chk.cost || 0;
        if (chk.isBridge) bridgeCount += 1;
      }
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
        ? elev < 0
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
      ctx.strokeStyle = chk.ok || isConnectAnchor ? (def.isTrack ? '#7DD3FC' : '#FEF08A') : '#EF4444';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.restore();
    }

    // 蓝图方向中轴虚线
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

    // 起止红旗 / 青色锚点
    this._drawSurveyFlag(ctx, pr.start.x, pr.start.y, cam, H, def.isTrack ? '#0EA5E9' : '#EF4444');
    if (pr.end.x !== pr.start.x || pr.end.y !== pr.start.y) {
      this._drawSurveyFlag(ctx, pr.end.x, pr.end.y, cam, H, def.isTrack ? '#38BDF8' : '#EF4444');
    }

    // 实时天际线工程遥测浮标：长度(m) · 几何模式 · 角度 · 标高 · 跨河桥 · 总造价
    const [ex, ey] = this.gridToScreen(pr.end.x, pr.end.y, cam, H);
    const lenM = pr.cells.length * 16;
    const dx = pr.end.x - pr.start.x;
    const dy = pr.end.y - pr.start.y;
    const angleDeg = dx === 0 && dy === 0 ? 0 : Math.round((Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI);
    const elevLbl = elev > 0 ? `+${elev}m高架` : elev < 0 ? `${elev}m隧道` : '0m地面';
    const modeLbl = game.networkToolMode === 'curve' && dx !== 0 && dy !== 0 ? '曲线' : '直线';
    const teleText = `${def.short || '道路'} · ${lenM}m · ${modeLbl}${angleDeg > 0 ? ` ${angleDeg}°` : ''} · ${elevLbl}${bridgeCount > 0 ? ` · 🌉×${bridgeCount}` : ''} · $${totalCost}`;
    ctx.save();
    ctx.font = `800 11px ${FONT}`;
    const tipW = Math.min(W - 40, ctx.measureText(teleText).width + 24);
    const tipX = Math.max(16, Math.min(W - tipW - 16, ex - tipW / 2));
    const tipY = Math.max(60, Math.min(H - (this.isLandscape ? 236 : 196), ey - liftY - 68));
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

    // 松手后弹出大号光泽绿 ✓ 与红 ✕ 确认按钮（与顶部遥测胶囊及终点红旗保持清晰间距！）
    if (!pr.dragging) {
      const bx = Math.max(54, Math.min(W - 52, ex + 64));
      const by = Math.max(tipY + 52, Math.min(H - (this.isLandscape ? 214 : 146), ey - liftY + 2));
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

  // 蓝图 3D 绿/红透明放置立方体 + 黄色角标 + 浮动 ✓/✕ 确认（完全复刻视频 00:19~01:08）
  _drawPendingPlacement(ctx, game, cam, H, t) {
    const pp = game.pendingPlacement;
    const eng = game.engine;
    const def = FACILITY_MAP[pp.facilityId];
    if (!def) return;
    const check = game.checkBlueprintPlacement(pp.x, pp.y, def.id);
    const [sx, sy] = this.gridToScreen(pp.x, pp.y, cam, H);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;

    if (def.radius) {
      this._drawCoverageRing(ctx, pp.x, pp.y, def.radius, check.ok ? def.color : '#EF4444', cam, H);
    }

    // 3D 半透明体积放置盒（绿=可建，红=冲突/需靠路）
    const boxH = 38 * cam.zoom;
    const fillTop = check.ok ? 'rgba(74, 222, 128, 0.32)' : 'rgba(248, 113, 113, 0.45)';
    const fillL = check.ok ? 'rgba(34, 197, 94, 0.22)' : 'rgba(239, 68, 68, 0.38)';
    const fillR = check.ok ? 'rgba(22, 163, 74, 0.26)' : 'rgba(220, 38, 38, 0.44)';
    isoBox(ctx, sx, sy, tw * 0.98, th * 0.98, boxH, fillTop, fillL, fillR, check.ok ? '#86EFAC' : '#FCA5A5');

    // 预览实体 2.5D 高清建筑精灵
    ctx.save();
    ctx.globalAlpha = check.ok ? 0.96 : 0.65;
    this._drawFacility(
      ctx,
      sx,
      sy,
      tw,
      th,
      { id: def.id, level: 1, roadMask: 15, powered: true, watered: true, hasRoad: true, cleanTech: false },
      0,
      t,
      false,
      false,
      pp.x,
      pp.y
    );
    ctx.restore();

    // 底座四向黄色指示三角（参考视频 00:20 绿盒四角箭头）
    if (check.ok) {
      ctx.fillStyle = '#FACC15';
      const pts = [
        [sx, sy + th + 6],
        [sx, sy - th - 6],
        [sx - tw - 6, sy],
        [sx + tw + 6, sy],
      ];
      for (const [ax, ay] of pts) {
        ctx.beginPath();
        ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 顶部浮动价格或原因提示胶囊 + 实时空间协同连线与加分/邻避预览（像 Islanders 一样爽！）
    const synPreview = check.ok ? eng.previewPlacementSynergies(pp.x, pp.y, def.id) : { tags: [] };
    if (check.ok && synPreview.tags.length) {
      ctx.save();
      for (const tag of synPreview.tags) {
        if (tag.tx !== pp.x || tag.ty !== pp.y) {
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

    const label = check.ok
      ? `${def.short} -$${check.cost}${check.waterfrontBonus ? ' (+45💧)' : ''}`
      : check.reason;
    ctx.font = `700 11px ${FONT}`;
    const pw = Math.min(204, ctx.measureText(label).width + 20);
    const py = sy - boxH - th - 14;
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
        const twTag = Math.min(236, ctx.measureText(tag.text).width + 18);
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
      const bx = Math.max(48, Math.min(this.W - 44, sx + tw + 26));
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
      this._drawRoad(ctx, sx, sy, tw, th, b.roadMask || 0, id, night, isBlueprint, !!b.isBridge, b.elevation || 0, isMacroLOD);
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

    const spKey = resolveBuildingSpriteKey(b);
    const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;

    if (sp) {
      ctx.save();
      if (!isMacroLOD) {
        ctx.fillStyle = isBlueprint ? 'rgba(30, 64, 120, 0.12)' : 'rgba(12, 24, 38, 0.24)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 2 * s, Math.max(0.5, tw * 0.88), Math.max(0.5, th * 0.82), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawW = tw * 2.0 * (sp.tileSpan || 1.22);
      const drawH = drawW * (sp.h / sp.w);
      const dx = sx - drawW * sp.anchorX;
      const dy = sy + th * 0.92 - drawH * sp.anchorY;

      if (isBlueprint) ctx.globalAlpha = 0.82;
      ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, dx, dy, drawW, drawH);

      if (night > 0.25 && !isBlueprint && !isMacroLOD && this.assets) {
        const tinted = this.assets.getTintedSheet(sp.sheet, '#0C1A38');
        if (tinted) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.46, night * 0.44);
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

    this._drawFacilityFallback(ctx, sx, sy, tw, th, b, s);
  }

  // 天际线标志性菱形玻璃穹顶「市中心火车站」2.5D 矢量建筑
  _drawRailHub25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint) {
    ctx.save();
    if (isBlueprint) ctx.globalAlpha = 0.85;
    // 广场石材台基
    isoBox(ctx, sx, sy + 2 * s, tw * 0.98, th * 0.98, 5 * s, '#E2E8F0', '#94A3B8', '#64748B');
    // 主体钢构玻璃大厅
    const hallH = 17 * s;
    isoBox(
      ctx,
      sx,
      sy - 3 * s,
      tw * 0.82,
      th * 0.78,
      hallH,
      night > 0.35 ? '#0EA5E9' : '#BAE6FD',
      night > 0.35 ? '#0369A1' : '#38BDF8',
      night > 0.35 ? '#075985' : '#0284C7',
      '#E0F2FE'
    );
    // 标志性菱形采光拱顶天窗与钢肋
    ctx.fillStyle = night > 0.35 ? '#38BDF8' : '#F0F9FF';
    ctx.beginPath();
    ctx.moveTo(sx, sy - hallH - th * 0.9 - 6 * s);
    ctx.lineTo(sx + tw * 0.76, sy - hallH - 2 * s);
    ctx.lineTo(sx, sy - hallH + th * 0.65 - 2 * s);
    ctx.lineTo(sx - tw * 0.76, sy - hallH - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.stroke();

    // 穹顶中脊发光灯带
    const glow = 0.6 + 0.4 * Math.sin(t * 3.5);
    ctx.strokeStyle = `rgba(254, 240, 138, ${night > 0.25 ? 0.95 : 0.45 + glow * 0.3})`;
    ctx.lineWidth = Math.max(1.2, 2.2 * s);
    ctx.beginPath();
    ctx.moveTo(sx - tw * 0.45, sy - hallH - 2 * s);
    ctx.lineTo(sx + tw * 0.45, sy - hallH - 2 * s);
    ctx.stroke();

    // 站前蓝色枢纽徽标
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.arc(sx, sy - hallH - th * 0.35, Math.max(3, 5 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(0.8, 1.3 * s);
    ctx.stroke();
    ctx.restore();
  }

  // 现代高架「轻轨地铁站」2.5D 矢量建筑
  _drawMetroStation25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint) {
    ctx.save();
    if (isBlueprint) ctx.globalAlpha = 0.85;
    // 地面出入口广场
    isoBox(ctx, sx, sy + 2 * s, tw * 0.84, th * 0.84, 3 * s, '#CBD5E1', '#64748B', '#475569');
    // 高架支撑柱
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(sx - tw * 0.36, sy - 12 * s, 4 * s, 12 * s);
    ctx.fillRect(sx + tw * 0.24, sy - 12 * s, 4 * s, 12 * s);
    // 抬升高架站台层
    isoBox(ctx, sx, sy - 10 * s, tw * 0.78, th * 0.62, 5 * s, '#F8FAFC', '#0284C7', '#0369A1');
    // 流线弧形青色玻璃雨棚
    const pulse = 0.55 + 0.45 * Math.sin(t * 4);
    isoBox(
      ctx,
      sx,
      sy - 16 * s,
      tw * 0.72,
      th * 0.52,
      6 * s,
      night > 0.35 ? '#22D3EE' : '#67E8F9',
      '#06B6D4',
      '#0891B2',
      '#ECFEFF'
    );
    ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + pulse * 0.45})`;
    ctx.beginPath();
    ctx.arc(sx, sy - 23 * s, Math.max(2, 3.2 * s), 0, Math.PI * 2);
    ctx.fill();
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
      // 水上乐园浪花水珠跳跃
      for (let i = 0; i < 2; i++) {
        const p = posMod(t * 1.35 + phase + i * 0.5, 1);
        ctx.fillStyle = `rgba(125, 211, 252, ${(1 - p) * 0.9})`;
        ctx.beginPath();
        ctx.arc(sx + (i === 0 ? -5 : 6) * s, sy - 6 * s - Math.sin(p * Math.PI) * 10 * s, safeR(2.2 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'aquarium') {
      // 科技海洋馆波浪玻璃屋顶海蓝流光
      const shimmer = posMod(t * 0.6 + phase, 2.4);
      if (shimmer < 0.8) {
        const p = shimmer / 0.8;
        ctx.fillStyle = `rgba(186, 230, 253, ${Math.sin(p * Math.PI) * 0.5})`;
        ctx.beginPath();
        ctx.ellipse(sx + (p - 0.5) * 24 * s, dy + drawH * 0.34, safeR(8 * s), safeR(3 * s), -0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'grand_hotel') {
      // 天际大酒店鎏金楼冠星芒
      const g = 0.45 + 0.55 * Math.sin(t * 2.8 + phase);
      ctx.fillStyle = `rgba(253, 224, 71, ${g})`;
      ctx.beginPath();
      ctx.arc(sx, dy + drawH * 0.08, safeR(2.6 * s), 0, Math.PI * 2);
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
      // 喷泉水珠轻跃
      const p = posMod(t * 1.4 + phase, 1);
      ctx.fillStyle = `rgba(186, 230, 253, ${(1 - p) * 0.85})`;
      ctx.beginPath();
      ctx.arc(sx, sy - 10 * s - Math.sin(p * Math.PI) * 9 * s, safeR(2.2 * s), 0, Math.PI * 2);
      ctx.fill();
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
      // 体育场/蓝馆竞技场暮光探照光束
      const sway = Math.sin(t * 1.4 + phase) * 14 * s;
      ctx.fillStyle = `rgba(254, 249, 195, ${night * 0.26})`;
      ctx.beginPath();
      ctx.moveTo(sx - 12 * s, dy + drawH * 0.35);
      ctx.lineTo(sx - 24 * s + sway, dy - 18 * s);
      ctx.lineTo(sx - 4 * s + sway, dy - 18 * s);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'city_hall') {
      // 市政厅鎏金微芒
      const g = 0.4 + 0.4 * Math.sin(t * 2.5);
      ctx.fillStyle = `rgba(254, 240, 138, ${g})`;
      ctx.beginPath();
      ctx.arc(sx, dy + drawH * 0.12, safeR(2.4 * s), 0, Math.PI * 2);
      ctx.fill();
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
    const lv = b.level || 1;
    const h = (14 + lv * 10) * s;
    isoBox(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.64, h, def.accent || '#F8FAFC', def.color || '#64748B', '#334155');
  }

  _drawRoad(ctx, sx, sy, tw, th, mask, roadKind, night, isBlueprint = false, isBridge = false, elevation = 0, isMacroLOD = false) {
    const s = tw / ISO_TW;
    const isAvenue = roadKind === 'avenue' || roadKind === true;
    const isHighway = roadKind === 'highway';
    const lift = isBridge ? 4 * s : elevation > 0 ? 8 * s : 0;
    const ry = sy - lift;

    // 跨河桥墩或高架桥墩
    if (isBridge || elevation > 0) {
      ctx.fillStyle = isBlueprint ? '#93C5FD' : '#64748B';
      ctx.fillRect(sx - 3 * s, ry + 2 * s, 6 * s, lift + (isBridge ? 6 * s : 2 * s));
    }

    // 路面基底（跨河桥带混凝土外侧护栏，高速带橘色快速路肩）
    isoDiamond(ctx, sx, ry, tw * 0.99, th * 0.99);
    ctx.fillStyle = isBlueprint
      ? '#EFF6FF'
      : isBridge
        ? lerpColor('#E2E8F0', '#475569', night * 0.65)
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
        segs.push([sx + dx * tw, ry + dy * th]);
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
      // 十字/丁字路口白色斑马线人行横道（非高速、非蓝图）
      if (!isBlueprint && !isHighway && segs.length >= 3) {
        ctx.save();
        ctx.strokeStyle = lerpColor('#F8FAFC', '#94A3B8', night * 0.45);
        ctx.lineWidth = Math.max(1, 1.3 * s);
        ctx.lineCap = 'butt';
        for (const [ex, ey] of segs) {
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

    // 跨河桥仅在无道路衔接的外侧绘制桥面护栏
    if (isBridge && !isMacroLOD) {
      const bridgeEdges = [
        [1, sx, ry - th * 0.99, sx + tw * 0.99, ry],
        [2, sx + tw * 0.99, ry, sx, ry + th * 0.99],
        [4, sx, ry + th * 0.99, sx - tw * 0.99, ry],
        [8, sx - tw * 0.99, ry, sx, ry - th * 0.99],
      ];
      ctx.save();
      ctx.strokeStyle = isHighway ? '#F97316' : lerpColor('#CBD5E1', '#64748B', night * 0.65);
      ctx.lineWidth = Math.max(1.2, 1.8 * s);
      ctx.lineCap = 'round';
      for (const [bit, x0, y0, x1, y1] of bridgeEdges) {
        if (mask & bit) continue;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 绘制双向电气化铁路与高架/地下轻轨（自动生成跨河铁路拱桥、+10m 混凝土高架桥墩、-10m 地下隧道透视！）
  _drawTrack(ctx, sx, sy, tw, th, obj, def, overWater, night, isBlueprint, bpMode) {
    const s = tw / ISO_TW;
    const isMetro = def.trackType === 'metro';
    const elev = obj.elevation || 0;
    const isTunnel = elev < 0;
    const isElevated = elev > 0;
    const lift = isElevated ? 12 * s : overWater ? 5 * s : 0;
    const ry = sy - lift;
    const mask = obj.trackMask || 0;

    ctx.save();
    if (isTunnel) {
      const showVivid = bpMode === 'underground' || bpMode === 'transit';
      ctx.globalAlpha = showVivid ? 0.92 : 0.28;
    }

    // 高架混凝土箱梁支柱或跨河铁路桥墩
    if (isElevated || overWater) {
      ctx.fillStyle = isBlueprint ? '#93C5FD' : '#94A3B8';
      ctx.fillRect(sx - 2.6 * s, ry + 2 * s, 5.2 * s, lift + (overWater ? 6 * s : 1 * s));
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - 4 * s, sy + 1 * s, 8 * s, 2.5 * s);
    }

    const dirs = [
      [1, 0.5, -0.5],
      [2, 0.5, 0.5],
      [4, -0.5, 0.5],
      [8, -0.5, -0.5],
    ];
    const segs = [];
    for (const [bit, dx, dy] of dirs) {
      if (mask & bit) segs.push([sx + dx * tw, ry + dy * th]);
    }
    if (!segs.length) {
      segs.push([sx - tw * 0.4, ry + th * 0.4], [sx + tw * 0.4, ry - th * 0.4]);
    }

    // 1) 高架混凝土桥面 / 铁路道砟底床 / 隧道管廊
    ctx.strokeStyle = isTunnel
      ? '#38BDF8'
      : isElevated
        ? '#CBD5E1'
        : overWater
          ? '#94A3B8'
          : lerpColor('#78716C', '#334155', night * 0.6);
    ctx.lineWidth = Math.max(3, (isMetro ? 11.5 : 13) * s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [ex, ey] of segs) {
      ctx.beginPath();
      ctx.moveTo(sx, ry);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    // 2) 轨道梁心与双轨电青/银钢轨
    ctx.strokeStyle = isTunnel ? '#0F172A' : isMetro ? '#0E7490' : '#334155';
    ctx.lineWidth = Math.max(2, (isMetro ? 7.5 : 8.5) * s);
    for (const [ex, ey] of segs) {
      ctx.beginPath();
      ctx.moveTo(sx, ry);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    // 3) 轨道枕木 / 轻轨青色发光导轨
    ctx.strokeStyle = isMetro ? '#67E8F9' : '#E2E8F0';
    ctx.lineWidth = Math.max(1.2, 2.2 * s);
    ctx.setLineDash(isTunnel ? [5 * s, 4 * s] : [3 * s, 3 * s]);
    for (const [ex, ey] of segs) {
      ctx.beginPath();
      ctx.moveTo(sx, ry);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 4) 跨河铁路钢拱桥桁架（还原视频跨越宽河的壮观铁路大桥！）
    if (overWater && !isTunnel) {
      ctx.strokeStyle = isMetro ? '#38BDF8' : '#E2E8F0';
      ctx.lineWidth = Math.max(1.2, 1.8 * s);
      ctx.beginPath();
      ctx.arc(sx, ry - 1 * s, Math.max(0.5, 10 * s), Math.PI, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  _getTileRoadLift(tile) {
    if (!tile || !tile.building) return 0;
    if (tile.terrain === 'water' || tile.building.isBridge) return 4;
    if ((tile.building.elevation || 0) > 0) return 8;
    return 0;
  }

  _collectVisibleTrafficBuckets(eng, vis, minS, maxS, isMacroLOD) {
    const groundBuckets = new Map();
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
      const bucketS = Math.floor(car.x + car.y + 0.35);
      pushBucket(groundBuckets, bucketS, { type: 'car', ref: car, depth: rx + ry });
    }

    if (!isMacroLOD) {
      for (const wk of eng.walkers || []) {
        if (wk.x < vis.minGx - 1 || wk.x > vis.maxGx + 1 || wk.y < vis.minGy - 1 || wk.y > vis.maxGy + 1) continue;
        let bucketS;
        if (wk.mode === 'park') {
          bucketS = Math.max((wk.ax || 0) + (wk.ay || 0), Math.floor(wk.x + wk.y));
        } else {
          const bx = wk.fromX + (wk.toX - wk.fromX) * wk.t;
          const by = wk.fromY + (wk.toY - wk.fromY) * wk.t;
          bucketS = Math.floor(bx + by + 0.35);
        }
        pushBucket(groundBuckets, bucketS, { type: 'walker', ref: wk, depth: wk.x + wk.y });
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

    return { groundBuckets, elevatedBuckets };
  }

  _drawUndergroundTrains(ctx, eng, cam, H) {
    const drawList = (list, isMetro) => {
      for (const tr of list || []) {
        const elev = eng._getTrackElevation
          ? eng._getTrackElevation(Math.round(tr.x), Math.round(tr.y), tr.trackType)
          : 0;
        if (elev >= 0) continue;
        this._drawIsoTrain(ctx, tr, 0, isMetro, cam, H);
      }
    };
    drawList(eng.trains, false);
    drawList(eng.metros, true);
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
    const lift = (l0 + (l1 - l0) * (car.t || 0)) * s;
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

    // 4) 前大灯（暖黄/亮白）或后刹车尾灯（醒目红灯）
    const lightZ = (kind === 'bus' || kind === 'truck' ? 2.2 : 2.05) * s;
    const lightCol = frontVisible ? (night > 0.25 ? '#FEF08A' : '#FEF9C3') : night > 0.25 ? '#F87171' : '#DC2626';
    const lr = Math.max(0.75, (night > 0.25 ? 1.15 : 0.9) * s);
    for (const lv of [-halfWid * 0.6, halfWid * 0.6]) {
      const [lx, ly] = proj(visEndU, lv, lightZ);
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
      lift = (l0 + (l1 - l0) * (wk.t || 0)) * s;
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

  _drawIsoTrain(ctx, tr, liftBase, isMetro, cam, H) {
    const s = cam.zoom;
    const W = this.W;
    const lift = liftBase * s;
    const dx = tr.toX - tr.fromX;
    const dy = tr.toY - tr.fromY;
    const [hx, hy] = this.gridToScreen(tr.x, tr.y, cam, H, W);
    if (hx < -36 || hx > W + 36 || hy < -36 || hy > H + 36) return;
    const [tx, ty] = this.gridToScreen(tr.x - dx * 0.44, tr.y - dy * 0.44, cam, H, W);
    ctx.save();
    ctx.strokeStyle = tr.color;
    ctx.lineWidth = Math.max(3, (isMetro ? 5.4 : 6.2) * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty - lift - 2 * s);
    ctx.lineTo(hx, hy - lift - 2 * s);
    ctx.stroke();

    ctx.strokeStyle = tr.stripe;
    ctx.lineWidth = Math.max(1.4, 2.2 * s);
    ctx.beginPath();
    ctx.moveTo(tx, ty - lift - 2 * s);
    ctx.lineTo(hx, hy - lift - 2 * s);
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(hx, hy - lift - 2 * s, Math.max(1.4, 2 * s), 0, Math.PI * 2);
    ctx.fill();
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
        const [sx, sy] = this.gridToScreen(tile.x, tile.y, cam, H);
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
    // 蓝色建造全息光罩（视频 00:22）
    for (const h of vfx.holograms) {
      const p = h.t / h.dur;
      const [sx, sy] = this.gridToScreen(h.gx, h.gy, cam, H);
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.72;
      isoBox(ctx, sx, sy, ISO_TW * s * (0.95 + p * 0.12), ISO_TH * s * (0.95 + p * 0.12), 42 * s * (1 - p * 0.3), '#7DD3FC', '#38BDF8', '#0284C7');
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
    // 尘云与烟花星火
    for (const pt of vfx.particles) {
      const p = pt.t / pt.dur;
      const [sx, sy] = this.gridToScreen(pt.gx, pt.gy, cam, H);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(sx + pt.ox * s, sy + pt.oy * s, pt.r * s * (pt.kind === 'dust' ? 1 + p * 0.8 : 1 - p * 0.5), 0, Math.PI * 2);
      ctx.fill();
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
    for (const c of vfx.clouds) {
      ctx.fillStyle = `rgba(255,255,255,${c.alpha * (1 - night)})`;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.r * 1.7, c.r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 海鸥严格投影于外海碧波上空（世界坐标 gy > MAX_GRID_SIZE + 1），绝不误飞到陆地草坪上形成白噪点
    if (cam) {
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = 1.4;
      vfx.birds.forEach((bd, idx) => {
        const gx = 3 + (((bd.x + idx * 95) * 0.042) % 21);
        const gy = MAX_GRID_SIZE + 1.4 + (idx % 3) * 1.15 + Math.sin(bd.phase * 0.3) * 0.35;
        const [bx, by] = this.gridToScreen(gx, gy, cam, H);
        if (bx < -16 || bx > this.W + 16 || by < 80 || by > H - 20) return;
        const flap = Math.sin(bd.phase) * 2.4;
        ctx.beginPath();
        ctx.moveTo(bx - bd.size, by + flap);
        ctx.quadraticCurveTo(bx - bd.size * 0.4, by - 2, bx, by);
        ctx.quadraticCurveTo(bx + bd.size * 0.4, by - 2, bx + bd.size, by + flap);
        ctx.stroke();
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
      const quickBar = [
        { label: '🗺 全览', id: '全览', col: '#0E7490', fn: () => game.fitCity() },
        { label: '🏛 市政', id: '市政', col: '#1E293B', fn: () => game.openOverlay('policy') },
        { label: '📋 任务', id: '任务', col: '#1E293B', fn: () => game.openOverlay('quests') },
        { label: '📖 法典', id: '法典', col: '#1E293B', fn: () => game.openRules('core') },
        { label: '📚 百科', id: '百科', col: '#1E293B', fn: () => game.openAlmanac(null, 'cards') },
        { label: '🌆 示范城', id: '示范城', col: '#1E293B', fn: () => game.promptShowcaseVisit() },
        { label: '📱 竖屏', id: '切换横竖屏', col: '#334155', fn: () => game.toggleViewMode() },
        { label: '☰ 菜单', id: '菜单', col: '#1E293B', fn: () => game.openOverlay('menu') },
      ];
      let qx = 58;
      const maxQx = W - 188;
      for (const qb of quickBar) {
        ctx.font = `700 11px ${FONT}`;
        const qw = Math.max(58, Math.ceil(ctx.measureText(qb.label).width + 16));
        if (qx + qw > maxQx) break;
        roundRect(ctx, qx, 15, qw, 30, 9);
        ctx.fillStyle = qb.col === '#1E293B' ? 'rgba(15, 23, 42, 0.86)' : 'rgba(14, 116, 144, 0.9)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(qb.label, qx + qw / 2, 30.5);
        this._addBtn(qx, 15, qw, 30, qb.id, qb.fn);
        qx += qw + 6;
      }
    }

    // 2) 右上角：可点击/拖拽 48×48 交互式战术小地图
    if (game.minimapVisible) {
      this._renderMinimap(ctx, game, W - 170, 12, 156, 134);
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
    const ph = Math.min(350, H - 140);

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
    const statY = py + 166;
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
    ctx.fillText('🗺 战术地图 48×48', x + 10, y + 13);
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
        if (tile.trackOverlay) {
          col = '#22D3EE';
        } else if (tile.building) {
          const def = FACILITY_MAP[tile.building.id];
          if (def?.isTrack) col = def.trackType === 'metro' ? '#22D3EE' : '#93C5FD';
          else if (def?.isHighway) col = '#F97316';
          else if (def?.isRoad) col = '#CBD5E1';
          else if (def?.zone === 'R') col = '#22C55E';
          else if (def?.zone === 'C') col = '#3B82F6';
          else if (def?.zone === 'I') col = '#F59E0B';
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
    roundRect(ctx, barX, barY, barW, barH, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.93)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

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
          ? '#DC2626'
          : '#0EA5E9'
        : 'rgba(30, 41, 59, 0.92)';
      ctx.fill();
      ctx.strokeStyle = active ? '#E0F2FE' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = active ? 1.8 : 1;
      ctx.stroke();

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
    roundRect(ctx, drawerX, drawerY, drawerW, drawerH, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.91)';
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

    // 右侧全横向建筑资产货架（宽屏下完整展示本分类全部建筑卡片，零拥挤！）
    const shelfW = drawerX + drawerW - shelfX - 46;
    const gap = 8;
    const cardW = Math.min(126, Math.floor((shelfW - gap * Math.max(0, listIds.length - 1)) / Math.max(1, listIds.length)));

    listIds.forEach((facId, idx) => {
      const fac = FACILITY_MAP[facId];
      if (!fac) return;
      const x = shelfX + idx * (cardW + gap);
      const locked = fac.tier > eng.mayorTier;
      const selected = game.selectedFacility === facId;

      roundRect(ctx, x, drawerY + 7, cardW, drawerH - 14, 10);
      ctx.fillStyle = selected ? 'rgba(14, 165, 233, 0.28)' : 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#38BDF8' : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = selected ? 2.2 : 1;
      ctx.stroke();

      this._drawFacilityCardThumb(ctx, facId, x + cardW / 2, drawerY + 30, cardW - 14, 40, locked);

      ctx.textAlign = 'center';
      ctx.fillStyle = locked ? '#94A3B8' : '#F8FAFC';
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
    } else if (facId === 'metro_track' || facId === 'rail_track' || facId === 'metro_station' || facId === 'rail_hub') {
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
      // 桥墩
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(cx - 12, cy + 2, 4, 12);
      ctx.fillRect(cx + 8, cy - 6, 4, 12);
      // 轨梁
      ctx.strokeStyle = isMetro ? '#06B6D4' : '#3B82F6';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy + 6);
      ctx.lineTo(cx + 20, cy - 10);
      ctx.stroke();
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy + 5);
      ctx.lineTo(cx + 18, cy - 9);
      ctx.stroke();
    } else if (kind === 'metro_station') {
      isoBox(ctx, cx, cy + 10, 18, 9, 6, '#E2E8F0', '#0284C7', '#0369A1');
      isoBox(ctx, cx, cy + 3, 16, 8, 7, '#67E8F9', '#06B6D4', '#0891B2');
    } else if (kind === 'rail_hub') {
      isoBox(ctx, cx, cy + 12, 22, 11, 8, '#BAE6FD', '#38BDF8', '#0284C7', '#F0F9FF');
      ctx.fillStyle = '#F0F9FF';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx + 18, cy - 1);
      ctx.lineTo(cx, cy + 8);
      ctx.lineTo(cx - 18, cy - 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 1.3;
      ctx.stroke();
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
    const ph = showAllCats ? 320 : 210;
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
    const eng = game.engine;
    const sel = game.selectedTile;
    const info = sel ? eng.getBuildingInspectorData(sel.x, sel.y) : null;
    if (!info) return;

    const { tile, b, def, style, archName, services, synergyBadges, quote, specialAction, upgradeInfo, waterfrontBonus } = info;
    const role = style.uxRole || 'service';
    const cardW = this.isLandscape ? Math.min(456, this.W - 28) : this.W - 24;
    const cardH = 162;
    const cx = 12;
    const cy = this.isLandscape ? H - cardH - 72 : H - cardH - 16;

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

    // 左侧 2.5D 高清建筑模型展示盒
    roundRect(ctx, cx + 10, cy + 14, 70, 72, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = `${style.theme || '#38BDF8'}55`;
    ctx.lineWidth = 1;
    ctx.stroke();

    const spKey = resolveBuildingSpriteKey(b);
    const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
    if (sp) {
      const sc = Math.min(58 / sp.w, 60 / sp.h);
      ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, cx + 10 + (70 - sp.w * sc) / 2, cy + 14 + (72 - sp.h * sc) / 2, sp.w * sc, sp.h * sc);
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
      ctx.fillText(
        `🛣 ${b.roadConnected ? '已并入市政厅主干网 (+8%税)' : '⚠ 孤立路段（请连通主路）'} · 全城交通 ${eng.stats.trafficScore || 85}%`,
        tx,
        midY,
        cardW - 104
      );
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(
        b.id === 'bus_stop'
          ? `🚌 TOD 辐射 ${def.radius} 格 · 已服务 ${b.coveredBuildings || 0} 处商住建筑`
          : b.id === 'avenue'
            ? '🌿 林荫道自带 1.8 格吸污净化并缓解交通拥堵'
            : '💡 市长 Lv.2 起可一键升级为法式林荫大道，大幅减噪提速',
        tx,
        midY + 21,
        cardW - 104
      );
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

    // 底部特化交互动作按钮排（高对比紧凑按钮，零拥挤）
    const actionBtns = [];
    if (upgradeInfo.cost) {
      actionBtns.push({
        label: upgradeInfo.upgradeToAvenue ? `🌿 升林荫道 $${upgradeInfo.cost}` : `⬆ 升级 $${upgradeInfo.cost}`,
        btnId: '升级建筑',
        col: upgradeInfo.canUpgrade ? '#10B981' : '#334155',
        disabled: !upgradeInfo.canUpgrade,
        fn: () => game.upgradeSelected(),
      });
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
    if (!def.indestructible) {
      actionBtns.push({
        label: `拆除 +$${Math.round(def.cost * 0.5)}`,
        btnId: '拆除当前',
        col: '#DC2626',
        disabled: false,
        fn: () => game.bulldozeSelected(),
      });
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

  // ============ 9. 示范大都会观摩模式控件（对应视频 01:21~01:44：顾问寄语 + 右下单枚蓝色圆形返回钮 ↩） ============

  _renderShowcaseControls(ctx, game, H) {
    const W = this.W;
    const t = game.vfx.time;
    const night = game.activeEngine ? game.activeEngine.getNightFactor() : 0;
    const cardX = 14;
    const cardY = this.isLandscape ? 58 : 108;
    const cardW = 342;
    const cardH = 60;

    roundRect(ctx, cardX + 26, cardY, cardW - 26, cardH, 12);
    ctx.fillStyle = night > 0.3 ? 'rgba(226, 232, 240, 0.94)' : 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.strokeStyle = night > 0.3 ? 'rgba(125, 211, 252, 0.55)' : 'rgba(125, 211, 252, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const advSp = this.assets ? this.assets.getSprite('adv_secretary') : null;
    if (advSp) {
      const aw = 74;
      const ah = aw * (advSp.h / advSp.w);
      ctx.drawImage(advSp.img, advSp.x, advSp.y, advSp.w, advSp.h, cardX - 2, cardY + cardH - ah + 2, aw, ah);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E293B';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText('48×48 天际湾示范大都会：跨河铁路与', cardX + 76, cardY + 21);
    ctx.fillText('地上高架轻轨贯通全城，可自由漫游！', cardX + 76, cardY + 41);

    // 右下角单枚光泽蓝色圆形返回钮 ↩
    const bx = W - 50;
    const by = H - 56;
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

  // ============ 10. 「城市观摩」确认弹窗 & 圆形天际线传送门 ============

  _renderVisitConfirmModal(ctx, game, H) {
    const W = this.W;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(0, 0, W, H);

    const mw = 356;
    const mh = 188;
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
    ctx.fillText('城市观摩', W / 2, my + 24);
    this._drawCloseBtn(ctx, mx + mw - 40, my + 8, () => game.closeOverlay());

    ctx.fillStyle = '#334155';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('即将前往其他市长的模拟城市观摩', W / 2, my + 88);

    const bw = 148;
    const bh = 44;
    const bx = W / 2 - bw / 2;
    const by = my + mh - 62;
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
    ctx.font = `900 16px ${FONT}`;
    ctx.fillText('确认', W / 2, by + bh / 2);
    this._addBtn(bx, by, bw, bh, '确认观摩', () => game.enterShowcase());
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
    const baseTop = this.isLandscape ? 58 : 186;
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

    // 5 大规则标签切换条
    const tabY = dashY + 140;
    const tw = Math.floor((mw - 28 - 4 * 6) / 5);
    MAYOR_RULEBOOK_TABS.forEach((tb, i) => {
      const bx = mx + 14 + i * (tw + 6);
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

    // 底部快捷跳转《城市百科》
    const footY = my + mh - 46;
    roundRect(ctx, mx + 14, footY, mw - 28, 34, 10);
    ctx.fillStyle = '#7C3AED';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 12.5px ${FONT}`;
    ctx.fillText('📚 前往《城市百科》学习 35 座建筑与轨交背后的真实城规科学 →', W / 2, footY + 17.5);
    this._addBtn(mx + 14, footY, mw - 28, 34, '前往百科', () => game.openAlmanac(null, 'cards'));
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

    // 两大模式切换：35 建筑知识卡 | 互动规划知识小考
    const modeY = rankY + 42;
    const halfW = (mw - 36) / 2;
    const modes = [
      { id: 'cards', label: '📖 35 建筑与轨交知识卡' },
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

    // 紧凑建筑选择矩阵（自适应全部 35 项清晰展示，宽屏 7 列/竖屏 7 列）
    const gridY = catY + 30;
    const cols = filtered.length <= 7 ? Math.max(3, filtered.length) : 7;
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
      const dCols = URBAN_DISCOVERIES.length > 8 ? 5 : 4;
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
      { label: `🗺 领土扩建 · 版图 ${st.unlockedSectors}/${st.totalSectors} 区 (48×48)`, btnLabel: '领土扩建', col: '#059669', fn: () => game.openExpandMode() },
      { label: '📖 市长法典 · 完整规则与五维体检', btnLabel: '📖 市长法典 · 完整规则与五维体检', col: '#0284C7', fn: () => game.openRules('core') },
      { label: '🎓 城市规划百科 · 35 知识卡与问答', btnLabel: '🎓 城市规划百科 · 35 知识卡与问答', col: '#7C3AED', fn: () => game.openAlmanac(null, 'cards') },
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
      const bw = 220;
      const hasSave = !!game.save.activeCity;
      const bx1 = hasSave ? W / 2 - bw - 12 : W / 2 - bw / 2;
      roundRect(ctx, bx1, btnY, bw, 48, 24);
      ctx.fillStyle = '#10B981';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 16px ${FONT}`;
      ctx.fillText('开始建城', bx1 + bw / 2, btnY + 24);
      this._addBtn(bx1, btnY, bw, 48, '开始建城', () => game.startNewCity(game.save.selectedMap));

      if (hasSave) {
        const bx2 = W / 2 + 12;
        roundRect(ctx, bx2, btnY, bw, 48, 24);
        ctx.fillStyle = '#0284C7';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 15px ${FONT}`;
        ctx.fillText('继续建设', bx2 + bw / 2, btnY + 24);
        this._addBtn(bx2, btnY, bw, 48, '继续建设', () => game.continueSavedCity());
      }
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

    const btnY = H - 150;
    roundRect(ctx, 44, btnY, W - 88, 52, 26);
    ctx.fillStyle = '#10B981';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 17px ${FONT}`;
    ctx.fillText('开始建城', W / 2, btnY + 26);
    this._addBtn(44, btnY, W - 88, 52, '开始建城', () => game.startNewCity(game.save.selectedMap));

    if (game.save.activeCity) {
      roundRect(ctx, 44, btnY + 66, W - 88, 48, 24);
      ctx.fillStyle = '#0284C7';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText('继续建设', W / 2, btnY + 90);
      this._addBtn(44, btnY + 66, W - 88, 48, '继续建设', () => game.continueSavedCity());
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
