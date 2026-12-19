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

function lerpColor(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

// 环绕 20×20 城市满版图外围的自然林木分布（松树林与金秋橡树丛，绝不侵占任何可扩建地块）
const SCENIC_TREES = [
  [-3.8, -1.2, 'pine', 1.1],
  [-3.0, -0.4, 'pine', 1.0],
  [-4.4, 0.8, 'pine', 1.15],
  [-3.3, 1.4, 'pine', 0.95],
  [-4.6, 3.3, 'pine', 1.05],
  [-3.4, 3.8, 'gold', 1.05],
  [-0.8, -2.0, 'pine', 1.05],
  [0.6, -2.2, 'pine', 1.12],
  [1.9, -1.8, 'gold', 1.0],
  [3.4, -2.3, 'pine', 1.1],
  [5.0, -2.0, 'pine', 1.05],
  [6.5, -1.8, 'gold', 1.0],
  [8.2, -2.2, 'pine', 1.1],
  [10.0, -1.8, 'pine', 1.0],
  [12.4, -2.0, 'pine', 1.08],
  [14.6, -1.9, 'gold', 1.04],
  [17.0, -2.1, 'pine', 1.08],
  [20.6, -0.4, 'pine', 1.08],
  [21.0, 2.0, 'gold', 1.0],
  [20.8, 5.2, 'pine', 1.05],
  [21.0, 8.6, 'pine', 1.0],
  [-3.4, 7.6, 'pine', 1.05],
  [-2.6, 8.8, 'gold', 1.08],
  [-3.2, 12.0, 'pine', 1.04],
  [-2.8, 15.2, 'gold', 1.02],
  [-2.4, 17.8, 'pine', 1.0],
];

export class Renderer {
  constructor(assets = null) {
    this.assets = assets;
    this.buttons = [];
    this._uiRects = {};
    this._confirmBtnRect = null;
  }

  _addBtn(x, y, w, h, label, onClick, disabled = false, extra = null) {
    this.buttons.push({ x, y, w, h, label, onClick, disabled, ...(extra || {}) });
  }

  // ============ 等距坐标投影 ============

  getViewport(H) {
    return {
      cx: LOGICAL_W * 0.5,
      cy: H * 0.45,
    };
  }

  gridToScreen(gx, gy, cam, H) {
    const vp = this.getViewport(H);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    const sx = vp.cx + (gx - gy) * tw + cam.panX;
    const sy = vp.cy + (gx + gy - (BASE_GRID_SIZE - 1)) * th + cam.panY;
    return [sx, sy];
  }

  screenToGrid(px, py, cam, H) {
    const vp = this.getViewport(H);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    const dx = (px - vp.cx - cam.panX) / tw;
    const dy = (py - vp.cy - cam.panY) / th + (BASE_GRID_SIZE - 1);
    const gx = Math.round((dx + dy) * 0.5);
    const gy = Math.round((dy - dx) * 0.5);
    if (gx < 0 || gy < 0 || gx >= MAX_GRID_SIZE || gy >= MAX_GRID_SIZE) return null;
    return { x: gx, y: gy };
  }

  // ============ 主渲染入口 ============

  render(ctx, game, H) {
    this.buttons = [];
    this._uiRects = {};
    this._confirmBtnRect = null;
    ctx.textBaseline = 'middle';

    if (game.screen === 'home') {
      this._renderHome(ctx, game, H);
      return;
    }

    const bpMode = game.getActiveBlueprintMode();
    this._renderCityScene(ctx, game, H, bpMode);

    // 飞向顶部 HUD 的奖章/绿钞光球绘制在 HUD 与顾问层下方，绝不遮挡人物脸部与等级数字！
    if (!game.overlay && !game.guideline.isIntro) {
      this._renderHudFlyers(ctx, game.vfx);
    }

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
      // 章节 01 开场画卷覆盖在实景地图上方
      this._renderChapterIntro(ctx, game, H);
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
    const eng = game.activeEngine;
    const t = game.vfx.time;
    const night = eng.getNightFactor();
    const cam = game.camera;
    const isBlueprint = bpMode === 'power' || bpMode === 'water' || bpMode === 'zone';
    const isOverlay = bpMode !== 'normal';

    // 1) 无缝自然大地底色
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (isBlueprint) {
      bg.addColorStop(0, '#AFC8E8');
      bg.addColorStop(0.55, '#C4DAFA');
      bg.addColorStop(1, '#9EBCE0');
    } else if (isOverlay) {
      bg.addColorStop(0, '#1E293B');
      bg.addColorStop(1, '#0F172A');
    } else {
      bg.addColorStop(0, lerpColor('#5B9734', '#162830', night));
      bg.addColorStop(0.52, lerpColor('#6CA93E', '#1A3038', night));
      bg.addColorStop(1, lerpColor('#528B32', '#10212C', night));
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;

    // 2) 外围生态地貌：南部绵延黄金沙滩与碧波海湾、西北 4 车道区域高速立交与蓝色入城拱门、池塘与苍松林
    this._drawSurroundingWorld(ctx, eng, cam, H, night, t, isBlueprint, isOverlay);

    // 3) 画家算法：先绘地表 + 热力/蓝图 + 引导框，再按深度序绘高清 2.5D 建筑（防止高楼顶部被前排地表盖住！）
    const guideTargets =
      !game.visitingShowcase && game.guideline.active && !game.guideline.isIntro
        ? game.guideline.getTargetTiles(eng)
        : [];
    const guideSet = new Set(guideTargets.map((p) => `${p.x},${p.y}`));

    // Pass A: 全图地表（20×20，带视口裁剪）、未解锁前哨迷雾、蓝图底格、道路引导黄虚线
    for (let s = 0; s <= (MAX_GRID_SIZE - 1) * 2; s++) {
      for (let gx = 0; gx < MAX_GRID_SIZE; gx++) {
        const gy = s - gx;
        if (gy < 0 || gy >= MAX_GRID_SIZE) continue;
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
        if (sx < -tw * 2.5 || sx > LOGICAL_W + tw * 2.5 || sy < -th * 4 || sy > H + th * 5) continue;
        const tile = eng.tileAt(gx, gy);

        this._drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode);

        // 未解锁扩建领土叠加柔和自然前哨薄雾，清晰区分已解锁城区与待拓荒土地
        if (!tile.unlocked && tile.terrain !== 'water') {
          isoDiamond(ctx, sx, sy, tw + 0.5, th + 0.5);
          ctx.fillStyle = isBlueprint
            ? 'rgba(148, 179, 214, 0.34)'
            : isOverlay
              ? 'rgba(15, 23, 42, 0.5)'
              : night > 0.4
                ? 'rgba(15, 23, 42, 0.32)'
                : 'rgba(226, 245, 255, 0.22)';
          ctx.fill();
        }

        if (tile.unlocked && bpMode !== 'normal' && tile.terrain !== 'water') {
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

        // 道路引导模式：高亮金色虚线走廊（对应视频 00:05）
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

    // 4) 先绘可解锁新区交互底色与虚线，再绘动态城市白虚线外缘（确保已解锁边界永不被绿色虚线压灰！）
    if (!game.visitingShowcase) {
      this._drawExpansionParcels(ctx, game, eng, cam, H, t, false);
    }
    this._drawMunicipalBorder(ctx, eng, cam, H, isBlueprint);

    // 5) 先绘制全部道路与水电管网流光线（确保建筑永远立在道路与管线之上！）
    for (let s = 0; s <= (MAX_GRID_SIZE - 1) * 2; s++) {
      for (let gx = 0; gx < MAX_GRID_SIZE; gx++) {
        const gy = s - gx;
        if (gy < 0 || gy >= MAX_GRID_SIZE) continue;
        const tile = eng.tileAt(gx, gy);
        if (!tile.building) continue;
        const def = FACILITY_MAP[tile.building.id];
        if (!def || !def.isRoad) continue;
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
        if (sx < -tw * 2.5 || sx > LOGICAL_W + tw * 2.5 || sy < -th * 4 || sy > H + th * 5) continue;
        this._drawRoad(ctx, sx, sy, tw, th, tile.building.roadMask || 0, tile.building.id === 'avenue', night, isBlueprint);
      }
    }

    // 蓝图水电实时管网流光线（支持拖放预览或点击检视电厂/水塔时同步点亮整条路网！）
    const selTile = !game.visitingShowcase && game.selectedTile ? eng.tileAt(game.selectedTile.x, game.selectedTile.y) : null;
    const selDef = selTile && selTile.building ? FACILITY_MAP[selTile.building.id] : null;
    const inspectUtility = selDef ? (selDef.powerGen ? 'power' : selDef.waterGen ? 'water' : null) : null;
    if (bpMode === 'power' || bpMode === 'water' || inspectUtility || game.vfx.networkPulses.length > 0) {
      this._drawUtilityRoadLines(ctx, game, eng, cam, H, inspectUtility || bpMode, t);
    }

    // Pass B: 严格按等距画家深度序绘制所有立体建筑、山丘树丛与未解锁拓荒林木
    for (let s = 0; s <= (MAX_GRID_SIZE - 1) * 2; s++) {
      for (let gx = 0; gx < MAX_GRID_SIZE; gx++) {
        const gy = s - gx;
        if (gy < 0 || gy >= MAX_GRID_SIZE) continue;
        const tile = eng.tileAt(gx, gy);
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
        if (sx < -tw * 3 || sx > LOGICAL_W + tw * 3 || sy < -th * 6 || sy > H + th * 6) continue;

        if (tile.building) {
          const def = FACILITY_MAP[tile.building.id];
          if (def && def.isRoad) continue;
          const bScale = game.visitingShowcase ? 1 : game.vfx.getTileScale(tile.idx);
          ctx.save();
          if (bScale !== 1) {
            ctx.translate(sx, sy);
            ctx.scale(1, bScale);
            ctx.translate(-sx, -sy);
          }
          this._drawFacility(ctx, sx, sy, tw, th, tile.building, night, t, isBlueprint);
          ctx.restore();
        } else if (!tile.unlocked && tile.terrain !== 'water' && !isOverlay) {
          // 未解锁拓荒区自然林木（解锁瞬间自动清场释放建城绿地！）
          const treeHash = (gx * 37 + gy * 17) % 5;
          if (tile.terrain === 'hill' || (tile.terrain === 'grass' && treeHash === 0)) {
            const kind = (gx + gy) % 3 === 0 ? 'gold' : 'pine';
            ctx.save();
            ctx.globalAlpha = 0.82;
            this._drawScenicTree(ctx, sx, sy + 2 * cam.zoom, 0.9 * cam.zoom, kind, isBlueprint, isOverlay, night);
            ctx.restore();
          }
        } else if (tile.terrain === 'hill' && !isOverlay) {
          this._drawScenicTree(ctx, sx, sy + 2 * cam.zoom, 1.0 * cam.zoom, 'pine', isBlueprint, isOverlay, night);
        }
      }
    }

    // 6) 活跃车流（市内 + 区域高速）与公园市民
    this._drawTrafficAndWalkers(ctx, eng, cam, H, night);

    // 7) 缺水/缺电/无路状态浮标
    if (!game.visitingShowcase) {
      this._drawStatusWarnings(ctx, eng, cam, H, t);
    }

    // 8) 蓝色建造全息、金色光柱、扩散冲击环、烟花星火与浮动文字（置于放置确认盒下方，绝不遮挡 ✓/✕ 与价格胶囊！）
    this._drawVFX(ctx, game.vfx, cam, H, !!game.pendingPlacement || !!game.pendingRoad);

    // 8.5) 扩建地块浮动锁章与选中地块四角勘测红旗（置于树木与地表之上，清晰易点！）
    if (!game.visitingShowcase && !game.overlay) {
      this._drawExpansionParcels(ctx, game, eng, cam, H, t, true);
    }

    // 9) 道路走廊拖拽预览（红旗起止标 + 浮动 ✓ / ✕）
    if (!game.visitingShowcase && game.pendingRoad) {
      this._drawPendingRoad(ctx, game, cam, H, t);
    }

    // 10) 蓝图建筑 3D 绿/红半透明体积盒 + 浮动 ✓ / ✕ 确认按钮 / 选中建筑楼顶浮动指针与服务覆盖圈（绝不画在屋顶上方造成遮切误判！）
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
          const [ssx, ssy] = this.gridToScreen(st.x, st.y, cam, H);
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

    // 11) 海湾滑翔海鸥（严格投影在碧海深水区上空）与柔和阳光云影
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
    const sz = 10 * scale;
    ctx.fillStyle = isBlueprint ? '#84A8D1' : isOverlay ? '#263447' : kind === 'gold' ? '#D99B26' : '#256F35';
    ctx.beginPath();
    ctx.arc(sx, sy - sz * 0.7, sz * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawSurroundingWorld(ctx, eng, cam, H, night, t, isBlueprint, isOverlay) {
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

    // 油画感阳光草坪柔和光斑（彻底打破单调纯色）
    if (!isOverlay) {
      const patches = [
        [2, 3, 145, 'rgba(148, 206, 78, 0.18)'],
        [7, 2, 130, 'rgba(116, 178, 60, 0.16)'],
        [5, 7, 160, 'rgba(144, 198, 72, 0.16)'],
        [-2, 5, 135, 'rgba(72, 136, 44, 0.16)'],
      ];
      for (const [px, py, rad, col] of patches) {
        const [sx, sy] = pt(px, py);
        const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, rad * s);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rad * s, rad * s * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ---- A. 温暖黄金沙滩 + 湿沙线 + 碧波浅海 + 深蓝大洋（环绕完整 20×20 大都会外缘，永不遮压扩建新区！）----
    const sandCol = isBlueprint ? '#C4D9EE' : isOverlay ? '#263345' : lerpColor('#EAD397', '#3B424D', night * 0.72);
    const wetSandCol = isBlueprint ? '#AEC8E4' : isOverlay ? '#1E293B' : lerpColor('#CFAF6D', '#2B3442', night * 0.75);
    const shallowCol = isBlueprint ? '#94B8DF' : isOverlay ? '#13263D' : lerpColor('#2EB2C8', '#0D334D', night * 0.8);
    const deepCol = isBlueprint ? '#7EA5D3' : isOverlay ? '#0D1B2A' : lerpColor('#1776A9', '#071E36', night * 0.82);

    const edge = MAX_GRID_SIZE - 0.45; // 19.55：海湾岸线严格位于 20×20 满版图外缘（19.5）之外，绝不切穿外环地块边框
    drawPoly([pt(-26, edge - 1.05), pt(8.2, edge - 1.05), pt(8.2, edge + 0.1), pt(-26, edge + 0.1)], sandCol);
    drawPoly([pt(-26, edge - 0.2), pt(8.2, edge - 0.2), pt(8.2, edge + 0.25), pt(-26, edge + 0.25)], wetSandCol);
    drawPoly([pt(edge, 13.0), pt(46, 13.0), pt(46, 14.0), pt(edge, 14.0)], sandCol);

    drawPoly([pt(-32, edge), pt(edge, edge), pt(edge, 13.8), pt(46, 13.8), pt(46, 62), pt(-32, 62)], deepCol);
    drawPoly(
      [
        pt(-30, edge),
        pt(edge, edge),
        pt(edge, 13.8),
        pt(46, 13.8),
        pt(46, 15.8),
        pt(edge + 2.0, 15.8),
        pt(edge + 2.0, edge + 2.0),
        pt(-30, edge + 2.0),
      ],
      shallowCol
    );

    if (!isOverlay) {
      ctx.save();
      ctx.strokeStyle = night > 0.4 ? 'rgba(186,230,253,0.32)' : 'rgba(255,255,255,0.72)';
      ctx.lineWidth = Math.max(2, 2.6 * s);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const gx = -16 + (i / 32) * (edge + 16.2);
        const gy = edge + 0.2 + Math.sin(t * 2.2 + i * 0.65) * 0.08;
        const [wx, wy] = pt(gx, gy);
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      for (let i = 1; i <= 10; i++) {
        const gy = edge + 0.2 - (i / 10) * (edge - 13.8);
        const gx = edge + 0.2 + Math.sin(t * 2.2 + i * 0.7) * 0.08;
        const [wx, wy] = pt(gx, gy);
        ctx.lineTo(wx, wy);
      }
      // 补齐东南外海滩第三段浪花，彻底消除岸线中段突兀截断
      for (let i = 1; i <= 18; i++) {
        const gx = edge + 0.2 + (i / 18) * (46 - edge);
        const gy = 14.0 + Math.sin(t * 2.2 + i * 0.6) * 0.08;
        const [wx, wy] = pt(gx, gy);
        ctx.lineTo(wx, wy);
      }
      ctx.stroke();

      // 碧海游弋小帆船（外海 + 晴湾内湾游艇点缀）
      const boats = [
        [6.2 + Math.sin(t * 0.25) * 1.4, edge + 2.2 + Math.cos(t * 0.22) * 0.3],
        [15.4 + Math.cos(t * 0.2) * 1.2, edge + 1.4 + Math.sin(t * 0.26) * 0.35],
      ];
      if (eng.mapId === 'sunny_bay') {
        boats.push([11.0 + Math.sin(t * 0.35) * 0.28, 10.9 + Math.cos(t * 0.32) * 0.18]);
      }
      for (const [bx, by] of boats) {
        const [sx, sy] = pt(bx, by);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 2 * s, 9 * s, 3 * s, 0, 0, Math.PI * 2);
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
        ctx.lineTo(sx + 6 * s, sy - 1 * s);
        ctx.lineTo(sx, sy - 1 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(sx - 0.8 * s, sy - 9 * s);
        ctx.lineTo(sx - 4.5 * s, sy - 1.2 * s);
        ctx.lineTo(sx - 0.8 * s, sy - 1.2 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // ---- B. 北部镜面自然池塘 ----
    const [pondX, pondY] = pt(-3.5, 1.8);
    ctx.fillStyle = isBlueprint ? '#91B4DC' : isOverlay ? '#162840' : lerpColor('#259DC6', '#10314C', night * 0.78);
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, 27 * s, 14 * s, -0.18, 0, Math.PI * 2);
    ctx.fill();
    if (!isOverlay) {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.52)';
      ctx.lineWidth = 1.4 * s;
      ctx.stroke();
    }

    // ---- C. 西北 4 车道区域高速 + 互通立交匝道 + 蓝色迎宾收费拱门 ----
    const hwRow = eng.mapDef.highwayRow ?? 5;
    const hwStart = pt(-1.75, -26);
    const hwEnd = pt(-1.75, 36);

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

    drawRoadRibbon(hwStart, hwEnd, 26 * s, shoulderCol);
    drawRoadRibbon(hwStart, hwEnd, 21 * s, asphaltCol);

    ctx.save();
    drawRoadRibbon(hwStart, hwEnd, 1.8 * s, medianCol);
    ctx.setLineDash([6 * s, 6 * s]);
    drawRoadRibbon(pt(-1.5, -26), pt(-1.5, 36), 1.1 * s, isBlueprint ? '#93B4DA' : 'rgba(255,255,255,0.72)');
    drawRoadRibbon(pt(-2.0, -26), pt(-2.0, 36), 1.1 * s, isBlueprint ? '#93B4DA' : 'rgba(255,255,255,0.72)');
    ctx.restore();

    const icCenter = pt(-1.75, hwRow);
    const rampEntry = pt(-0.32, hwRow);
    const rampLeft = pt(-20, hwRow);

    ctx.save();
    ctx.strokeStyle = shoulderCol;
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.ellipse(icCenter[0] - 12 * s, icCenter[1] - 12 * s, 15 * s, 8 * s, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(icCenter[0] + 12 * s, icCenter[1] + 12 * s, 15 * s, 8 * s, -0.35, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = asphaltCol;
    ctx.lineWidth = 7.2 * s;
    ctx.beginPath();
    ctx.ellipse(icCenter[0] - 12 * s, icCenter[1] - 12 * s, 15 * s, 8 * s, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(icCenter[0] + 12 * s, icCenter[1] + 12 * s, 15 * s, 8 * s, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawRoadRibbon(rampLeft, rampEntry, 16 * s, shoulderCol);
    drawRoadRibbon(rampLeft, rampEntry, 12.5 * s, asphaltCol);
    ctx.save();
    ctx.setLineDash([4 * s, 4 * s]);
    drawRoadRibbon(rampLeft, rampEntry, 1.2 * s, isBlueprint ? '#93B4DA' : '#FDE68A');
    ctx.restore();

    // 蓝白现代收费站迎宾拱门（对齐视频 00:02）
    const gate = pt(-0.52, hwRow);
    ctx.save();
    ctx.strokeStyle = isBlueprint ? '#93C5FD' : '#38BDF8';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.ellipse(gate[0], gate[1] - 9 * s, 15 * s, 7.5 * s, 0.45, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = isBlueprint ? '#60A5FA' : '#0284C7';
    ctx.fillRect(gate[0] - 14 * s, gate[1] - 10 * s, 3.8 * s, 12 * s);
    ctx.fillRect(gate[0] + 10.5 * s, gate[1] - 3 * s, 3.8 * s, 12 * s);
    ctx.restore();

    // ---- D. 外围郁郁葱葱的自然树丛（使用高清 3D 松树/金橡树精灵）----
    for (const [tx, ty, kind, scaleMul] of SCENIC_TREES) {
      const [sx, sy] = pt(tx, ty);
      this._drawScenicTree(ctx, sx, sy, s * scaleMul, kind, isBlueprint, isOverlay, night);
    }
  }

  _drawMunicipalBorder(ctx, eng, cam, H, isBlueprint) {
    const isUnlocked = (gx, gy) => {
      const t = eng.tileAt(gx, gy);
      return !!(t && t.unlocked);
    };
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = isBlueprint ? 'rgba(59, 130, 246, 0.65)' : 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let gy = 0; gy < MAX_GRID_SIZE; gy++) {
      for (let gx = 0; gx < MAX_GRID_SIZE; gx++) {
        if (!isUnlocked(gx, gy)) continue;
        // 仅绘制与未解锁区域/世界边界相接的精确外缘线段，扩地后自动动态包络任意形状！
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
      const bottomSafe = game.selectedExpansion ? H - 186 : inExpandMode ? H - 160 : H - 105;
      if (cx < 44 || cx > LOGICAL_W - 44 || cy < 104 || cy > bottomSafe) continue;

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

  _drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode) {
    isoDiamond(ctx, sx, sy, tw + 0.6, th + 0.6);
    const checker = (tile.x + tile.y) % 2 === 0;
    const isBlueprint = bpMode === 'power' || bpMode === 'water' || bpMode === 'zone';
    const isOverlay = bpMode !== 'normal';

    if (tile.terrain === 'water') {
      const wave = Math.sin(t * 2.2 + tile.x * 0.7 + tile.y * 0.5) * 0.5 + 0.5;
      ctx.fillStyle = isBlueprint
        ? '#9ABBE1'
        : isOverlay
          ? '#0F2942'
          : lerpColor(wave > 0.5 ? '#2EB2C8' : '#1E9BC0', '#0D2F4A', night * 0.8);
      ctx.fill();
      return;
    }

    if (isBlueprint) {
      ctx.fillStyle = checker ? '#D5E5F8' : '#CEE0F5';
      ctx.fill();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.2)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
      return;
    }

    if (isOverlay) {
      ctx.fillStyle = checker ? '#334155' : '#293548';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      return;
    }

    // 正常实景：平滑自然阳光草坪（绝无生硬网格线！）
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

    if (mode === 'zone') {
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
  _drawUtilityRoadLines(ctx, game, eng, cam, H, bpMode, t) {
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

    for (const item of activeKinds) {
      const previewSupplies =
        ppValid && ((item.kind === 'power' && ppDef.powerGen > 0) || (item.kind === 'water' && ppDef.waterGen > 0));
      const hasSupply = previewSupplies || (item.kind === 'power' ? eng.stats.powerSupply > 0 : eng.stats.waterSupply > 0);
      ctx.save();
      ctx.globalAlpha = item.alpha;

      for (const tile of eng.grid) {
        if (!tile.building) continue;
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
            ctx.lineWidth = Math.max(3, 4.2 * s);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(nx, ny);
            ctx.stroke();

            if (hasSupply) {
              const flow = (t * 2.1 + tile.x * 0.35 + tile.y * 0.25) % 1;
              const fx = sx + (nx - sx) * flow;
              const fy = sy + (ny - sy) * flow;
              ctx.fillStyle = item.glow;
              ctx.beginPath();
              ctx.arc(fx, fy, Math.max(2, 2.5 * s), 0, Math.PI * 2);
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
          ctx.ellipse(sx, sy + 2 * s, 6.2 * s, 3.2 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = item.glow;
          ctx.lineWidth = 1.4;
          ctx.stroke();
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
    ctx.ellipse(sx, sy + 1 * s, 5 * s, 2.5 * s, 0, 0, Math.PI * 2);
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

  // 道路走廊拖拽预览 + 两面小红旗 + 浮动光泽绿 ✓ / 红 ✕（复刻视频 00:08~00:13）
  _drawPendingRoad(ctx, game, cam, H, t) {
    const pr = game.pendingRoad;
    if (!pr || !pr.cells.length) return;
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;

    let validCount = 0;
    let totalCost = 0;
    for (const c of pr.cells) {
      const chk = game.engine.canBuild(c.x, c.y, pr.facilityId || 'road');
      const [sx, sy] = this.gridToScreen(c.x, c.y, cam, H);
      if (chk.ok) {
        validCount += 1;
        totalCost += chk.cost || 0;
      }
      isoDiamond(ctx, sx, sy, tw * 0.96, th * 0.96);
      ctx.fillStyle = chk.ok ? 'rgba(74, 222, 128, 0.32)' : 'rgba(248, 113, 113, 0.42)';
      ctx.fill();
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = chk.ok ? '#FEF08A' : '#EF4444';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    // 起止红旗
    this._drawSurveyFlag(ctx, pr.start.x, pr.start.y, cam, H, '#EF4444');
    if (pr.end.x !== pr.start.x || pr.end.y !== pr.start.y) {
      this._drawSurveyFlag(ctx, pr.end.x, pr.end.y, cam, H, '#EF4444');
    }

    // 松手后弹出大号光泽绿 ✓ 与红 ✕ 确认按钮
    if (!pr.dragging) {
      const [ex, ey] = this.gridToScreen(pr.end.x, pr.end.y, cam, H);
      const bx = Math.max(54, Math.min(LOGICAL_W - 64, ex + 48));
      const by = Math.max(120, Math.min(H - 130, ey - 10));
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
    const rx = radius * ISO_TW * cam.zoom * 1.15;
    const ry = radius * ISO_TH * cam.zoom * 1.15;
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
      false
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

    // 松手后右侧竖排大号光泽绿 ✓ / 红 ✕（完全对应视频 00:20 / 00:31 / 00:53 / 01:07）
    if (!pp.dragging) {
      const bx = Math.max(48, Math.min(LOGICAL_W - 44, sx + tw + 26));
      const by = Math.max(130, Math.min(H - 220, sy - 6));
      if (check.ok) {
        this._drawGlossyConfirmBtn(ctx, bx, by, '#22C55E', '✓', '确认建造', () => game.confirmPendingPlacement());
        this._confirmBtnRect = { x: bx, y: by };
      }
      this._drawGlossyConfirmBtn(ctx, bx, by + 54, '#EF4444', '✕', '取消建造', () => game.cancelPendingPlacement());
    }
  }

  // ============ 2. 2.5D 高清精灵建筑绘制 + 道路绘制 ============

  _drawFacility(ctx, sx, sy, tw, th, b, night, t, isBlueprint = false) {
    const id = b.id;
    const s = tw / ISO_TW;
    if (id === 'road' || id === 'avenue') {
      this._drawRoad(ctx, sx, sy, tw, th, b.roadMask || 0, id === 'avenue', night, isBlueprint);
      return;
    }

    const spKey = resolveBuildingSpriteKey(b);
    const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;

    if (sp) {
      // 轻柔落地接触阴影
      ctx.save();
      ctx.fillStyle = isBlueprint ? 'rgba(30, 64, 120, 0.12)' : 'rgba(12, 24, 38, 0.24)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2 * s, tw * 0.88, th * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();

      // 高清 2.5D 精灵精准等距贴地绘制
      const drawW = tw * 2.0 * (sp.tileSpan || 1.22);
      const drawH = drawW * (sp.h / sp.w);
      const dx = sx - drawW * sp.anchorX;
      const dy = sy + th * 0.92 - drawH * sp.anchorY;

      if (isBlueprint) ctx.globalAlpha = 0.82;
      ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, dx, dy, drawW, drawH);

      // 暮光/夜景：使用预生成精灵轮廓离屏着色图集精准压暗，彻底消除矩形暗块伪影！
      if (night > 0.25 && !isBlueprint && this.assets) {
        const tinted = this.assets.getTintedSheet(sp.sheet, '#0C1A38');
        if (tinted) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.46, night * 0.44);
          ctx.drawImage(tinted, sp.x, sp.y, sp.w, sp.h, dx, dy, drawW, drawH);
          ctx.restore();
        }
      }
      if (!isBlueprint) {
        this._drawBuildingAnimations(ctx, sx, sy, s, drawW, drawH, dy, b, night, t);
      }
      ctx.restore();
      return;
    }

    // 轻量矢量降级绘制（仅用于无图集加载完成的瞬间或 Node 无头模拟环境）
    this._drawFacilityFallback(ctx, sx, sy, tw, th, b, s);
  }

  // 一建筑一风格：每栋建筑专属轻量微动效与暮光暖灯（零外部帧图，60fps 丝滑！）
  _drawBuildingAnimations(ctx, sx, sy, s, drawW, drawH, dy, b, night, t) {
    const id = b.id;
    const phase = (sx * 0.03 + sy * 0.02) % 6.28;

    if (id === 'wind_turbine') {
      // 柔和旋转气流光弧，赋予风电塔轻盈律动
      const hy = dy + drawH * 0.28;
      ctx.save();
      ctx.translate(sx, hy);
      ctx.rotate(t * 2.4 + phase);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.5 * s;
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
      const shimmer = (t * 0.65 + phase) % 2.6;
      if (shimmer < 0.7) {
        const p = shimmer / 0.7;
        ctx.fillStyle = `rgba(254, 249, 195, ${Math.sin(p * Math.PI) * 0.45})`;
        ctx.beginPath();
        ctx.ellipse(sx + (p - 0.5) * 26 * s, sy - 6 * s, 9 * s, 3.2 * s, -0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'power_plant' || (id === 'industrial' && !b.cleanTech)) {
      // 工业/火电轻烟缓缓上升（装环保滤网后烟雾显著减轻，转型科创谷则零烟尘！）
      const puffCount = b.ecoFilter ? 1 : 2;
      for (let i = 0; i < puffCount; i++) {
        const p = (t * 0.48 + phase + i * 0.5) % 1;
        const px = sx - 4 * s + Math.sin(p * 4 + phase) * 5 * s + p * 8 * s;
        const py = dy + drawH * 0.14 - p * 20 * s;
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - p) * (b.ecoFilter ? 0.25 : 0.42)})`;
        ctx.beginPath();
        ctx.arc(px, py, (3 + p * 4.5) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'industrial' && b.cleanTech) {
      // 零碳科创谷青绿光子微粒
      const p = (t * 0.8 + phase) % 1;
      ctx.fillStyle = `rgba(52, 211, 153, ${Math.sin(p * Math.PI) * 0.85})`;
      ctx.beginPath();
      ctx.arc(sx + Math.sin(t * 2 + phase) * 10 * s, dy + drawH * 0.35 - p * 12 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'water_tower' || id === 'water_pump' || id === 'water_plant') {
      // 水务青色波光涟漪
      const p = (t * 0.75 + phase) % 1;
      ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - p) * 0.55})`;
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1 * s, (8 + p * 14) * s, (4 + p * 7) * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === 'fusion_dome') {
      // 聚变能源穹顶青蓝脉冲核心光环
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.8 + phase);
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.35 + pulse * 0.55})`;
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.ellipse(sx - 2 * s, dy + drawH * 0.27, (7 + pulse * 4) * s, (3.4 + pulse * 1.8) * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === 'substation') {
      // 高压变电站铁塔脉冲电光信标
      const blink = 0.4 + 0.6 * Math.sin(t * 5.2 + phase);
      ctx.fillStyle = `rgba(250, 204, 21, ${0.45 + blink * 0.5})`;
      ctx.beginPath();
      ctx.arc(sx - 10 * s, dy + drawH * 0.16, 2.0 * s, 0, Math.PI * 2);
      ctx.arc(sx + 8 * s, dy + drawH * 0.12, 2.0 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'water_park') {
      // 水上乐园浪花水珠跳跃
      for (let i = 0; i < 2; i++) {
        const p = (t * 1.35 + phase + i * 0.5) % 1;
        ctx.fillStyle = `rgba(125, 211, 252, ${(1 - p) * 0.9})`;
        ctx.beginPath();
        ctx.arc(sx + (i === 0 ? -5 : 6) * s, sy - 6 * s - Math.sin(p * Math.PI) * 10 * s, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'aquarium') {
      // 科技海洋馆波浪玻璃屋顶海蓝流光
      const shimmer = (t * 0.6 + phase) % 2.4;
      if (shimmer < 0.8) {
        const p = shimmer / 0.8;
        ctx.fillStyle = `rgba(186, 230, 253, ${Math.sin(p * Math.PI) * 0.5})`;
        ctx.beginPath();
        ctx.ellipse(sx + (p - 0.5) * 24 * s, dy + drawH * 0.34, 8 * s, 3 * s, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'grand_hotel') {
      // 天际大酒店鎏金楼冠星芒
      const g = 0.45 + 0.55 * Math.sin(t * 2.8 + phase);
      ctx.fillStyle = `rgba(253, 224, 71, ${g})`;
      ctx.beginPath();
      ctx.arc(sx, dy + drawH * 0.08, 2.6 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'park' || id === 'central_park') {
      // 樱花花瓣 / 生态萤火缓缓飘落
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.42 + phase + i * 0.33) % 1;
        const px = sx + Math.sin(p * 6 + i * 2) * 14 * s;
        const py = dy + drawH * 0.25 + p * 22 * s;
        ctx.fillStyle = night > 0.35 ? `rgba(167, 243, 208, ${Math.sin(p * Math.PI) * 0.9})` : `rgba(251, 207, 232, ${Math.sin(p * Math.PI) * 0.88})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'plaza') {
      // 喷泉水珠轻跃
      const p = (t * 1.4 + phase) % 1;
      ctx.fillStyle = `rgba(186, 230, 253, ${(1 - p) * 0.85})`;
      ctx.beginPath();
      ctx.arc(sx, sy - 10 * s - Math.sin(p * Math.PI) * 9 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'fire_station' || id === 'police_station' || id === 'hospital' || id === 'tower') {
      // 应急与地标航空脉冲信标
      const blink = 0.45 + 0.55 * Math.sin(t * 4.5 + phase);
      const col = id === 'fire_station' ? '#EF4444' : id === 'police_station' ? '#38BDF8' : id === 'hospital' ? '#FB7185' : '#FDE047';
      const by = id === 'tower' ? dy + 5 * s : dy + drawH * 0.22;
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.45 + blink * 0.55;
      ctx.beginPath();
      ctx.arc(sx, by, (id === 'tower' ? 3.2 : 2.3) * s, 0, Math.PI * 2);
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
      ctx.arc(sx, dy + drawH * 0.12, 2.4 * s, 0, Math.PI * 2);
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

  _drawRoad(ctx, sx, sy, tw, th, mask, isAvenue, night, isBlueprint = false) {
    const s = tw / ISO_TW;
    // 人行道石材垫层
    isoDiamond(ctx, sx, sy, tw * 0.98, th * 0.98);
    ctx.fillStyle = isBlueprint ? '#EFF6FF' : lerpColor('#D1D8E0', '#334155', night * 0.68);
    ctx.fill();

    // 柏油路面与连接方向
    const roadCol = isBlueprint ? '#FFFFFF' : lerpColor(isAvenue ? '#374151' : '#3F4A59', '#192230', night * 0.65);
    const rw = (isAvenue ? 14 : 11.5) * s;
    ctx.strokeStyle = roadCol;
    ctx.lineWidth = rw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const dirs = [
      [1, 0.5, -0.5], // N (gy - 1)
      [2, 0.5, 0.5],  // E (gx + 1)
      [4, -0.5, 0.5], // S (gy + 1)
      [8, -0.5, -0.5], // W (gx - 1)
    ];

    const segs = [];
    for (const [bit, dx, dy] of dirs) {
      if (mask & bit) segs.push([sx + dx * tw, sy + dy * th]);
    }
    if (!segs.length) {
      ctx.beginPath();
      ctx.moveTo(sx - tw * 0.35, sy + th * 0.35);
      ctx.lineTo(sx + tw * 0.35, sy - th * 0.35);
      ctx.stroke();
    } else {
      for (const [ex, ey] of segs) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }

    // 中央标线（林荫道为翠绿中分带，柏油路为白色虚线）
    ctx.save();
    ctx.strokeStyle = isBlueprint ? '#93C5FD' : isAvenue ? '#34D399' : 'rgba(255,255,255,0.78)';
    ctx.lineWidth = (isAvenue ? 2.4 : 1.3) * s;
    if (!isAvenue) ctx.setLineDash([3.5 * s, 3.5 * s]);
    for (const [ex, ey] of segs) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawTrafficAndWalkers(ctx, eng, cam, H, night) {
    const s = cam.zoom;
    for (const hw of eng.highwayCars || []) {
      const gx = hw.lane > 0 ? -1.52 : -1.98;
      const [sx, sy] = this.gridToScreen(gx, hw.pos, cam, H);
      if (sx < -20 || sx > LOGICAL_W + 20 || sy < -20 || sy > H + 20) continue;
      ctx.fillStyle = hw.color;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 3.8 * s, 2.1 * s, -0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const car of eng.cars || []) {
      const gx = car.x + (car.nx - car.x) * car.t;
      const gy = car.y + (car.ny - car.y) * car.t;
      const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 3.3 * s, 1.9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      if (night > 0.3) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
        ctx.beginPath();
        ctx.arc(sx + 1.5 * s, sy, 1.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const wk of eng.walkers || []) {
      const [sx, sy] = this.gridToScreen(wk.x, wk.y, cam, H);
      ctx.fillStyle = wk.color;
      ctx.beginPath();
      ctx.arc(sx, sy - 2 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawStatusWarnings(ctx, eng, cam, H, t) {
    const bob = Math.sin(t * 5) * 3;
    for (const tile of eng.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (!def || def.isRoad || b.id === 'city_hall') continue;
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
        if (bx < -16 || bx > LOGICAL_W + 16 || by < 80 || by > H - 20) return;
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

    // 4) 电力/供水蓝图模式：中央悬浮深蓝供需条（完全复刻视频 00:50「电力 | 需求 0/3 -> 6/3」& 01:03「供水」）
    if ((bpMode === 'power' || bpMode === 'water') && !game.visitingShowcase) {
      this._renderUtilitySupplyBar(ctx, game, eng, bpMode, 164);
    }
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
    const bx = (LOGICAL_W - bw) / 2;

    // 上方小标题帽
    roundRect(ctx, LOGICAL_W / 2 - 58, y - 18, 116, 22, 8);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText(isPow ? '电 力' : '供 水', LOGICAL_W / 2, y - 7);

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
      ctx.fillText('城市建设与工具', px + 18, py + 158);

      const more = [
        { id: 'services', name: '公共服务', icon: '🚒', fn: () => game.openBuildPanel('services') },
        { id: 'leisure', name: '公园文娱', icon: '🌸', fn: () => game.openBuildPanel('leisure') },
        { id: 'landmarks', name: '城市地标', icon: '🏟', fn: () => game.openBuildPanel('landmarks') },
        { id: 'expand', name: '扩建领土', icon: '🗺', fn: () => game.openExpandMode() },
        { id: 'bulldoze', name: '拆除模式', icon: '🚜', fn: () => game.openBuildPanel('bulldoze') },
      ];
      more.forEach((it, idx) => {
        const cx = px + 44 + idx * 72;
        const cy = py + 216;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx, cy, 23, 0, Math.PI * 2);
        ctx.fill();
        if (it.id === 'expand') {
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.font = `700 21px ${FONT}`;
        ctx.fillText(it.icon, cx, cy + 1);
        ctx.fillStyle = '#1E293B';
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(it.name, cx, cy + 36);
        this._addBtn(cx - 28, cy - 28, 56, 74, `分类:${it.name}`, it.fn);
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

    // 道路模式下额外在托盘上方轻浮一行极简提示条（不影响草地视野）
    if (panel === 'road' && !game.pendingRoad && !game.pendingPlacement) {
      const tip = game.isRoadDrawingTool()
        ? `🛣 ${FACILITY_MAP[game.selectedFacility]?.name || '道路'}：在草地拖动拉出红旗走廊，点 ✓ 筑路`
        : '🚌 公交枢纽：拖放或轻点道路旁空地，点 ✓ 落成 TOD 枢纽';
      roundRect(ctx, 22, trayY - 32, LOGICAL_W - 44, 24, 12);
      ctx.fillStyle = 'rgba(15, 29, 52, 0.82)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(tip, LOGICAL_W / 2, trayY - 19.5, LOGICAL_W - 60);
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
    const usePager = listIds.length > 4;
    const visibleCount = usePager ? 3 : listIds.length;
    const maxOffset = usePager ? Math.max(0, listIds.length - visibleCount) : 0;
    const offset = usePager ? Math.max(0, Math.min(maxOffset, game.trayOffset || 0)) : 0;
    const shownIds = usePager ? listIds.slice(offset, offset + visibleCount) : listIds;

    if (usePager) {
      // 页码胶囊（右上角贴边悬浮）
      const pTxt = `${offset + 1}-${offset + shownIds.length} / ${listIds.length}`;
      roundRect(ctx, LOGICAL_W - 64, trayY - 22, 54, 18, 9);
      ctx.fillStyle = 'rgba(15, 29, 52, 0.8)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E0F2FE';
      ctx.font = `800 9.5px ${FONT}`;
      ctx.fillText(pTxt, LOGICAL_W - 37, trayY - 12.5);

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

      // 3D 精灵缩略图（道路/林荫道采用专属精致微缩道路图）
      const spKey = facId === 'road' ? 'icon_road' : resolveBuildingSpriteKey({ id: facId, level: 1 });
      const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
      ctx.save();
      if (locked) ctx.globalAlpha = 0.45;
      if (facId === 'avenue') {
        this._drawMiniRoadIcon(ctx, x + cardW / 2, trayY + 31, true);
      } else if (sp) {
        const sc = Math.min((cardW - 12) / sp.w, 44 / sp.h);
        const iw = sp.w * sc;
        const ih = sp.h * sc;
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, x + (cardW - iw) / 2, trayY + 9 + (42 - ih) / 2, iw, ih);
      } else if (facId === 'road') {
        this._drawMiniRoadIcon(ctx, x + cardW / 2, trayY + 31, false);
      }
      ctx.restore();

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
        !locked && !fac.isRoad ? { dragFacilityId: facId } : null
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
      ctx.fillText('🏆 恭喜市长！全城 20×20（25 块领土）已全部解锁！', LOGICAL_W / 2, trayY + trayH / 2);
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
    const ts = info.terrainSummary || { grass: 16, sand: 0, hill: 0, water: 0, buildable: 16, waterfront: 0 };
    const cardW = LOGICAL_W - 24;
    const cardH = 156;
    const cx = 12;
    const cy = H - cardH - 16;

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
    ctx.fillText('4×4 +16格', cx + 45, cy + 72, 56);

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
    const cardW = LOGICAL_W - 24;
    const cardH = 162;
    const cx = 12;
    const cy = H - cardH - 16;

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
    const g = game.guideline;
    const st = g.currentStep;
    const alpha = g.introTimer < 0.25 ? g.introTimer / 0.25 : g.introTimer > 1.85 ? Math.max(0, (2.2 - g.introTimer) / 0.35) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    // 全屏柔和暗化幕布，底层阳光草坪与高速立交隐约透出（与视频 00:01 完全一致！）
    ctx.fillStyle = 'rgba(10, 18, 12, 0.52)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const cy = H * 0.48;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(st.chapter, LOGICAL_W / 2, cy - 160);

    const lg = ctx.createLinearGradient(60, 0, LOGICAL_W - 60, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, 'rgba(255,255,255,0.88)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = lg;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(60, cy - 134);
    ctx.lineTo(LOGICAL_W - 60, cy - 134);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('章节', LOGICAL_W / 2, cy - 114);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(`-  ${st.chapterTitle}  -`, LOGICAL_W / 2, cy - 82);

    // 油画感羽化建城插画（assets/intro-diorama.jpg，完全对应视频 00:01）
    const introImg = this.assets ? this.assets.getSheet('intro') : null;
    const iw = 360;
    const ih = 236;
    const ix = (LOGICAL_W - iw) / 2;
    const iy = cy - 46;
    if (introImg) {
      ctx.save();
      roundRect(ctx, ix, iy, iw, ih, 26);
      ctx.clip();
      ctx.drawImage(introImg, ix, iy, iw, ih);
      // 柔和边缘暗角羽化融入背景
      const fg = ctx.createRadialGradient(LOGICAL_W / 2, iy + ih / 2, iw * 0.25, LOGICAL_W / 2, iy + ih / 2, iw * 0.62);
      fg.addColorStop(0, 'rgba(0,0,0,0)');
      fg.addColorStop(1, 'rgba(10,18,12,0.72)');
      ctx.fillStyle = fg;
      ctx.fillRect(ix, iy, iw, ih);
      ctx.restore();
    }

    roundRect(ctx, LOGICAL_W / 2 - 96, iy + ih + 14, 192, 26, 13);
    ctx.fillStyle = 'rgba(10, 18, 28, 0.62)';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText('轻触屏幕立即开始建城', LOGICAL_W / 2, iy + ih + 27);
    ctx.restore();
  }

  _renderGuideline(ctx, game, H) {
    const g = game.guideline;
    const st = g.currentStep;
    if (!st) return;
    const t = game.vfx.time;
    const eng = game.engine;

    // 1) 上方左侧顾问立绘对话卡片（下移至 y=108，发丝与左上等级星章留足清爽间距！）
    if (!game.buildPanel) {
      const cardX = 12;
      const cardY = 108;
      const cardW = 326;
      const cardH = 66;

      roundRect(ctx, cardX + 26, cardY, cardW - 26, cardH, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.9)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // 真实立绘女秘书顾问站在气泡左侧（对应视频 00:03 / 00:13 / 00:42 / 00:59 / 01:11）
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

      // 卡片右下「跳过 >>」深色胶囊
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

    // 2) 左下角实时引导任务胶囊（道路步之后的任务条，完成后亮起大号绿色 ✓ 领奖！对应视频 00:13~01:17）
    if (!game.buildPanel && st.id !== 'road') {
      const prog = g.getProgress(eng);
      const ready = g.readyToClaim || st.id === 'finale';
      const pillY = H - 150;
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

      // 左侧绿钞圆形徽章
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
        // 右侧亮眼绿色打钩 ✓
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
      const btnKey = st.id === 'road' ? 'btn:road' : st.id === 'residential' ? 'btn:zones' : 'btn:services_menu';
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

    const rp = (t * 1.6) % 1;
    ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 1 - rp) * 0.9})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-4, -8, 4 + rp * 14, 0, Math.PI * 2);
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
    const t = game.vfx.time;
    const night = game.activeEngine ? game.activeEngine.getNightFactor() : 0;
    const cardX = 12;
    const cardY = 108;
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
    ctx.fillText('带着新的思路与信心，相信您一定能', cardX + 76, cardY + 21);
    ctx.fillText('把自己的模拟城市建设得更加精彩！', cardX + 76, cardY + 41);

    // 右下角单枚光泽蓝色圆形返回钮 ↩（1:1 复刻视频 01:21~01:43）
    const bx = LOGICAL_W - 50;
    const by = H - 64;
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

  // ============ 10. 「城市观摩」确认弹窗（视频 01:18）& 圆形天际线传送门（视频 01:19） ============

  _renderVisitConfirmModal(ctx, game, H) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 356;
    const mh = 188;
    const mx = (LOGICAL_W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#F0F9FF';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 蓝色顶部标题栏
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
    ctx.fillText('城市观摩', LOGICAL_W / 2, my + 24);
    this._drawCloseBtn(ctx, mx + mw - 40, my + 8, () => game.closeOverlay());

    ctx.fillStyle = '#334155';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('即将前往其他市长的模拟城市观摩', LOGICAL_W / 2, my + 88);

    // 绿色大号「确认」按钮
    const bw = 148;
    const bh = 44;
    const bx = LOGICAL_W / 2 - bw / 2;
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
    ctx.fillText('确认', LOGICAL_W / 2, by + bh / 2);
    this._addBtn(bx, by, bw, bh, '确认观摩', () => game.enterShowcase());
  }

  _renderPortalWipe(ctx, portal, H, t) {
    const p = Math.min(1, portal.t / portal.dur);
    const alpha = portal.phase === 'in' ? p : 1 - p;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0B2F52');
    bg.addColorStop(0.5, '#2587B0');
    bg.addColorStop(1, '#68DFCE');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const cx = LOGICAL_W / 2;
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
    const baseTop = 186;
    game.vfx.banners.forEach((b, i) => {
      const a = b.t < 0.2 ? b.t / 0.2 : b.t > b.dur - 0.35 ? Math.max(0, (b.dur - b.t) / 0.35) : 1;
      const y = baseTop + i * 50;
      ctx.save();
      ctx.globalAlpha = a;
      roundRect(ctx, 74, y, LOGICAL_W - 148, 42, 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = b.color;
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(b.text, LOGICAL_W / 2, y + (b.sub ? 15 : 21));
      if (b.sub) {
        ctx.fillStyle = '#E2E8F0';
        ctx.font = `600 10.5px ${FONT}`;
        ctx.fillText(b.sub, LOGICAL_W / 2, y + 31);
      }
      ctx.restore();
    });
  }

  // ============ 12. 完整市政弹窗（财政法令 / 晋升任务 / 请愿 / 菜单 / 地图首页） ============

  _renderPolicyModal(ctx, game, H) {
    const eng = game.engine;
    const st = eng.stats;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 446;
    const mh = Math.min(610, H - 70);
    const mx = (LOGICAL_W - mw) / 2;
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
      const py = polY + 14 + idx * 52;
      const locked = p.tier > eng.mayorTier;
      const on = !!eng.policies[p.id];
      roundRect(ctx, mx + 16, py, mw - 32, 44, 10);
      ctx.fillStyle = on ? 'rgba(6, 78, 59, 0.78)' : 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = locked ? '#64748B' : '#F8FAFC';
      ctx.font = `700 12.5px ${FONT}`;
      ctx.fillText(`${p.name}（$${p.upkeep}/日）`, mx + 28, py + 16);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 10.5px ${FONT}`;
      ctx.fillText(p.desc, mx + 28, py + 32);

      const swX = mx + mw - 86;
      roundRect(ctx, swX, py + 8, 60, 28, 14);
      ctx.fillStyle = locked ? '#334155' : on ? '#10B981' : '#475569';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(locked ? `Lv.${p.tier}` : on ? '已启用' : '启用', swX + 30, py + 22);
      this._addBtn(mx + 16, py, mw - 32, 44, `法令:${p.name}`, () => game.togglePolicy(p.id), locked);
    });

    const bondY = my + mh - 54;
    const canBond = eng.bonds.length < 2;
    const needBailout = eng.cash < 0;
    if (needBailout) {
      const halfW = (mw - 40) / 2;
      roundRect(ctx, mx + 16, bondY, halfW, 40, 11);
      ctx.fillStyle = canBond ? '#B45309' : '#334155';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEF3C7';
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(canBond ? `💰 市政债 +$1500 (${eng.bonds.length}/2)` : '债券上限 (2/2)', mx + 16 + halfW / 2, bondY + 20);
      this._addBtn(mx + 16, bondY, halfW, 40, '发行市政债', () => game.issueBond(), !canBond);

      const bx2 = mx + 24 + halfW;
      roundRect(ctx, bx2, bondY, halfW, 40, 11);
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText('🆘 市议会纾困 +$1200', bx2 + halfW / 2, bondY + 20);
      this._addBtn(bx2, bondY, halfW, 40, '应急纾困', () => game.applyBailout());
    } else {
      roundRect(ctx, mx + 16, bondY, mw - 32, 40, 11);
      ctx.fillStyle = canBond ? '#B45309' : '#334155';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEF3C7';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(canBond ? `💰 发行市政建设债券 +$1,500（在贷 ${eng.bonds.length}/2）` : '市政债券已达上限（2/2）', LOGICAL_W / 2, bondY + 20);
      this._addBtn(mx + 16, bondY, mw - 32, 40, '发行市政债', () => game.issueBond(), !canBond);
    }
  }

  _renderQuestsModal(ctx, game, H) {
    const eng = game.engine;
    const curTier = MAYOR_TIERS[Math.max(0, eng.mayorTier - 1)];
    const nextTier = MAYOR_TIERS[eng.mayorTier] || null;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 446;
    const mh = Math.min(600, H - 64);
    const mx = (LOGICAL_W - mw) / 2;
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
    const ev = game.engine.pendingEvent;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, LOGICAL_W, H);
    const mw = 424;
    const mh = ev.isHearing ? 336 : 292;
    const mx = (LOGICAL_W - mw) / 2;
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
    ctx.fillText(ev.choiceA.label, LOGICAL_W / 2, btnTop + 24);
    this._addBtn(mx + 20, btnTop, mw - 40, 48, '批示A', () => game.resolveEvent('A'));

    roundRect(ctx, mx + 20, btnTop + 58, mw - 40, 48, 12);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 13.5px ${FONT}`;
    ctx.fillText(ev.choiceB.label, LOGICAL_W / 2, btnTop + 82);
    this._addBtn(mx + 20, btnTop + 58, mw - 40, 48, '批示B', () => game.resolveEvent('B'));
  }

  // ============ 12.5 《市长法典》完整规则手册 & 五维城市体检弹窗 ============

  _renderRulesModal(ctx, game, H) {
    const eng = game.engine;
    const st = eng.stats;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 448;
    const mh = Math.min(646, H - 52);
    const mx = (LOGICAL_W - mw) / 2;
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
    ctx.fillText('📚 前往《城市百科》学习 22 座建筑背后的真实城规科学 →', LOGICAL_W / 2, footY + 17.5);
    this._addBtn(mx + 14, footY, mw - 28, 34, '前往百科', () => game.openAlmanac(null, 'cards'));
  }

  // ============ 12.6 《城市百科 · City Almanac》22 张真实城规知识卡 & 10 题互动问答 ============

  _renderAlmanacModal(ctx, game, H) {
    const eng = game.engine;
    const scholar = eng.getScholarInfo();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 448;
    const mh = Math.min(690, H - 44);
    const mx = (LOGICAL_W - mw) / 2;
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

    // 两大模式切换：30 建筑知识卡 | 互动规划知识小考
    const modeY = rankY + 42;
    const halfW = (mw - 36) / 2;
    const modes = [
      { id: 'cards', label: '📖 30 建筑城规知识卡' },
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

    // 紧凑建筑选择矩阵（自适应全部 30 项清晰展示，绝不挤压底部详情卡）
    const gridY = catY + 32;
    const cols = filtered.length <= 6 ? Math.max(3, filtered.length) : 6;
    const tileGap = filtered.length > 24 ? 4 : 5;
    const tileW = Math.floor((mw - 28 - (cols - 1) * tileGap) / cols);
    const tileH = filtered.length > 24 ? 34 : filtered.length > 12 ? 42 : 52;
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
        ctx.font = `700 9px ${FONT}`;
        ctx.fillText(hit ? `✓ ${d.short}` : d.short, dx + dw / 2, dy + 12, dw - 10);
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
      ctx.fillText('挑战下一题 →', LOGICAL_W / 2, ny + 19.5);
      this._addBtn(mx + 24, ny, mw - 48, 38, '下一题', () => game.nextQuiz());
    } else {
      // 未作答时展示题库进度点阵、累计奖学金与「换一题」按钮，消除底部留白
      const footBoxY = Math.min(topY + availH - 110, optStart + 190);
      roundRect(ctx, mx + 24, footBoxY, mw - 48, 96, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 11px ${FONT}`;
      const earned = eng.solvedQuizzes.length * 200;
      ctx.fillText(`🏆 累计城规奖学金：$${earned.toLocaleString()} / $${(KNOWLEDGE_QUIZZES.length * 200).toLocaleString()}`, mx + 36, footBoxY + 20);

      // 10 题进度圆点阵
      KNOWLEDGE_QUIZZES.forEach((qItem, qi) => {
        const dx = mx + 44 + qi * 36;
        const dy = footBoxY + 46;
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

      const skipY = footBoxY + 62;
      roundRect(ctx, mx + 36, skipY, mw - 72, 26, 8);
      ctx.fillStyle = 'rgba(51, 65, 85, 0.9)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 11.5px ${FONT}`;
      ctx.fillText('先看下一题 →', LOGICAL_W / 2, skipY + 13.5);
      this._addBtn(mx + 36, skipY, mw - 72, 26, '下一题', () => game.nextQuiz());
    }
  }

  _renderMenuModal(ctx, game, H) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, LOGICAL_W, H);
    const mw = 392;
    const mh = 576;
    const mx = (LOGICAL_W - mw) / 2;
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
    ctx.fillText('市长办公室菜单', LOGICAL_W / 2, my + 30);
    this._drawCloseBtn(ctx, mx + mw - 44, my + 10, () => game.closeOverlay());

    const eng = game.engine;
    const curOv = OVERLAY_MODES.find((o) => o.id === game.overlayMode) || OVERLAY_MODES[0];

    // 顶部双列快捷开关网格（视图 / 昼夜 / 速度 / 音效全部独立一键操作！）
    const halfW = (mw - 52) / 2;
    const toggles = [
      { x: mx + 20, y: my + 58, label: `🗺 视图：${curOv.name}`, col: '#334155', fn: () => game.cycleOverlay() },
      { x: mx + 32 + halfW, y: my + 58, label: `☀ 昼夜：${eng.lightingMode === 'day' ? '晴日' : eng.lightingMode === 'dusk' ? '暮光' : '自动'}`, col: '#334155', fn: () => game.cycleLighting() },
      { x: mx + 20, y: my + 108, label: `⏩ 速度：${eng.speed === 0 ? '暂停' : eng.speed + '×'}`, col: '#334155', fn: () => game.cycleSpeed() },
      { x: mx + 32 + halfW, y: my + 108, label: game.save.soundOn ? '🔊 音效：开' : '🔇 音效：关', col: '#334155', fn: () => game.toggleSound() },
    ];
    for (const tg of toggles) {
      roundRect(ctx, tg.x, tg.y, halfW, 40, 10);
      ctx.fillStyle = tg.col;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12.5px ${FONT}`;
      ctx.fillText(tg.label, tg.x + halfW / 2, tg.y + 20.5);
      this._addBtn(tg.x, tg.y, halfW, 40, tg.label, tg.fn);
    }

    const st = eng.stats;
    const items = [
      { label: `🗺 领土扩建 · 版图 ${st.unlockedSectors}/${st.totalSectors} 区`, btnLabel: '领土扩建', col: '#059669', fn: () => game.openExpandMode() },
      { label: '📖 市长法典 · 完整规则与五维体检', btnLabel: '📖 市长法典 · 完整规则与五维体检', col: '#0284C7', fn: () => game.openRules('core') },
      { label: '🎓 城市规划百科 · 22 知识卡与问答', btnLabel: '🎓 城市规划百科 · 22 知识卡与问答', col: '#7C3AED', fn: () => game.openAlmanac(null, 'cards') },
      { label: '🏛 市政财政、税率与法令', btnLabel: '🏛 市政财政、税率与法令', col: '#0F766E', fn: () => game.openOverlay('policy') },
      { label: '📋 市长晋升与建设目标', btnLabel: '📋 市长晋升与建设目标', col: '#10B981', fn: () => game.openOverlay('quests') },
      { label: '🌆 观摩 Lv.36 示范大都市', btnLabel: '🌆 观摩 Lv.36 示范大都市', col: '#0EA5E9', fn: () => game.promptShowcaseVisit() },
      { label: '🧭 重温新手引导（第 01 章）', btnLabel: '🧭 重温新手引导（第 01 章）', col: '#6366F1', fn: () => game.restartGuideline() },
      { label: '🗺 切换地形 / 新建城市', btnLabel: '🗺 切换地形 / 新建城市', col: '#D97706', fn: () => game.goHome() },
    ];
    items.forEach((it, idx) => {
      const y = my + 160 + idx * 50;
      roundRect(ctx, mx + 20, y, mw - 40, 42, 12);
      ctx.fillStyle = it.col;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(it.label, LOGICAL_W / 2, y + 21.5);
      this._addBtn(mx + 20, y, mw - 40, 42, it.btnLabel, it.fn);
    });
  }

  _renderHome(ctx, game, H) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0B2F52');
    bg.addColorStop(0.5, '#17628C');
    bg.addColorStop(1, '#0A2540');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 32px ${FONT}`;
    ctx.fillText('理想之城 · POCKET MAYOR', LOGICAL_W / 2, 86);
    ctx.fillStyle = '#BAE6FD';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('选择海滨或河谷地形，开启你的梦想大都会', LOGICAL_W / 2, 122);

    MAPS.forEach((m, idx) => {
      const y = 176 + idx * 124;
      const sel = game.save.selectedMap === m.id;
      roundRect(ctx, 28, y, LOGICAL_W - 56, 108, 16);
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
      ctx.fillText(m.desc.slice(0, 26), 48, y + 64);
      ctx.fillText(m.desc.slice(26), 48, y + 84);
      this._addBtn(28, y, LOGICAL_W - 56, 108, `地图:${m.name}`, () => game.selectMap(m.id));
    });

    const btnY = H - 150;
    roundRect(ctx, 44, btnY, LOGICAL_W - 88, 52, 26);
    ctx.fillStyle = '#10B981';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 17px ${FONT}`;
    ctx.fillText('开始建城', LOGICAL_W / 2, btnY + 26);
    this._addBtn(44, btnY, LOGICAL_W - 88, 52, '开始建城', () => game.startNewCity(game.save.selectedMap));

    if (game.save.activeCity) {
      roundRect(ctx, 44, btnY + 66, LOGICAL_W - 88, 48, 24);
      ctx.fillStyle = '#0284C7';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText('继续建设', LOGICAL_W / 2, btnY + 90);
      this._addBtn(44, btnY + 66, LOGICAL_W - 88, 48, '继续建设', () => game.continueSavedCity());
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
