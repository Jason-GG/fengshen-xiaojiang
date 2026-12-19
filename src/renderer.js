// 《理想之城 · POCKET MAYOR》参考视频 1:1 全屏沉浸式 2.5D 渲染器
// 特点：无常驻黑底 Dock、高清 2.5D 建筑与人物精灵图集、红旗拖路走廊、全屏冷蓝蓝图模式、
// 天蓝建筑托盘 + 基础资源弹层、水电实时管网、飞钞领奖粒子、城市观摩弹窗与圆形天际线传送门
import {
  LOGICAL_W,
  GRID_SIZE,
  ISO_TW,
  ISO_TH,
  FACILITY_MAP,
  MAYOR_TIERS,
  TAX_LEVELS,
  POLICIES,
  MAPS,
  GUIDELINE_REWARD,
} from './config.js';
import { PANEL_FACILITIES } from './game.js';
import { resolveBuildingSpriteKey } from './assets.js';

const FONT = "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif";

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

// 环绕城市外围的自然林木分布（松树林与金秋橡树丛）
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
  [12.2, -0.4, 'pine', 1.08],
  [12.6, 1.2, 'gold', 1.0],
  [12.4, 2.8, 'pine', 1.05],
  [12.8, 4.4, 'pine', 0.95],
  [-3.4, 7.6, 'pine', 1.05],
  [-2.6, 8.8, 'gold', 1.08],
  [-1.2, 9.6, 'pine', 1.02],
  [0.2, 10.1, 'gold', 0.95],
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
    const sy = vp.cy + (gx + gy - (GRID_SIZE - 1)) * th + cam.panY;
    return [sx, sy];
  }

  screenToGrid(px, py, cam, H) {
    const vp = this.getViewport(H);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    const dx = (px - vp.cx - cam.panX) / tw;
    const dy = (py - vp.cy - cam.panY) / th + (GRID_SIZE - 1);
    const gx = Math.round((dx + dy) * 0.5);
    const gy = Math.round((dy - dx) * 0.5);
    if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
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
      } else if (game.buildPanel === 'road' || game.buildPanel === 'bulldoze') {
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

    // Pass A: 全图地表、水域、蓝图底格、道路引导黄虚线
    for (let s = 0; s <= (GRID_SIZE - 1) * 2; s++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const gy = s - gx;
        if (gy < 0 || gy >= GRID_SIZE) continue;
        const tile = eng.tileAt(gx, gy);
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H);

        this._drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode);

        if (bpMode !== 'normal' && tile.terrain !== 'water') {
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
        if (guideSet.has(`${gx},${gy}`) && !tile.building && (game.buildPanel === 'road' || game.guideline.currentStep?.id !== 'road')) {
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

    // 4) 城市边界白色规划虚线 + 待解锁地块点线（对应视频 00:02）
    this._drawMunicipalBorder(ctx, cam, H, isBlueprint);

    // 5) 先绘制全部道路与水电管网流光线（确保建筑永远立在道路与管线之上！）
    for (let s = 0; s <= (GRID_SIZE - 1) * 2; s++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const gy = s - gx;
        if (gy < 0 || gy >= GRID_SIZE) continue;
        const tile = eng.tileAt(gx, gy);
        if (!tile.building) continue;
        const def = FACILITY_MAP[tile.building.id];
        if (!def || !def.isRoad) continue;
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
        this._drawRoad(ctx, sx, sy, tw, th, tile.building.roadMask || 0, tile.building.id === 'avenue', night, isBlueprint);
      }
    }

    // 蓝图水电实时管网流光线（支持拖放预览电厂/水塔时实时点亮整条路网！）
    if (bpMode === 'power' || bpMode === 'water' || game.vfx.networkPulses.length > 0) {
      this._drawUtilityRoadLines(ctx, game, eng, cam, H, bpMode, t);
    }

    // Pass B: 严格按等距画家深度序绘制所有立体建筑与山丘树丛
    for (let s = 0; s <= (GRID_SIZE - 1) * 2; s++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const gy = s - gx;
        if (gy < 0 || gy >= GRID_SIZE) continue;
        const tile = eng.tileAt(gx, gy);
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H);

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

    // 9) 道路走廊拖拽预览（红旗起止标 + 浮动 ✓ / ✕）
    if (!game.visitingShowcase && game.pendingRoad) {
      this._drawPendingRoad(ctx, game, cam, H, t);
    }

    // 10) 蓝图建筑 3D 绿/红半透明体积盒 + 浮动 ✓ / ✕ 确认按钮 / 选中建筑青色高亮框与服务覆盖圈
    if (!game.visitingShowcase) {
      if (game.pendingPlacement) {
        this._drawPendingPlacement(ctx, game, cam, H, t);
      } else if (game.selectedTile) {
        const st = eng.tileAt(game.selectedTile.x, game.selectedTile.y);
        if (st && st.building) {
          if (FACILITY_MAP[st.building.id].radius) {
            this._drawCoverageRing(ctx, st.x, st.y, FACILITY_MAP[st.building.id].radius, FACILITY_MAP[st.building.id].color, cam, H);
          }
          const [ssx, ssy] = this.gridToScreen(st.x, st.y, cam, H);
          ctx.save();
          isoDiamond(ctx, ssx, ssy, tw * 1.02, th * 1.02);
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 11) 海湾滑翔海鸥与柔和阳光云影
    if (night < 0.5 && !isOverlay) {
      this._drawCoastalBirdsAndClouds(ctx, game.vfx, night);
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

    // ---- A. 温暖黄金沙滩 + 湿沙线 + 碧波浅海 + 深蓝大洋 ----
    const sandCol = isBlueprint ? '#C4D9EE' : isOverlay ? '#263345' : lerpColor('#EAD397', '#3B424D', night * 0.72);
    const wetSandCol = isBlueprint ? '#AEC8E4' : isOverlay ? '#1E293B' : lerpColor('#CFAF6D', '#2B3442', night * 0.75);
    const shallowCol = isBlueprint ? '#94B8DF' : isOverlay ? '#13263D' : lerpColor('#2EB2C8', '#0D334D', night * 0.8);
    const deepCol = isBlueprint ? '#7EA5D3' : isOverlay ? '#0D1B2A' : lerpColor('#1776A9', '#071E36', night * 0.82);

    drawPoly([pt(-26, 10.4), pt(2.4, 10.4), pt(2.4, 11.55), pt(-26, 11.55)], sandCol);
    drawPoly([pt(-26, 11.25), pt(2.4, 11.25), pt(2.4, 11.7), pt(-26, 11.7)], wetSandCol);
    drawPoly([pt(11.45, 5.8), pt(46, 5.8), pt(46, 6.72), pt(11.45, 6.72)], sandCol);

    drawPoly([pt(-32, 11.45), pt(11.45, 11.45), pt(11.45, 6.62), pt(46, 6.62), pt(46, 56), pt(-32, 56)], deepCol);
    drawPoly(
      [
        pt(-30, 11.45),
        pt(11.45, 11.45),
        pt(11.45, 6.62),
        pt(46, 6.62),
        pt(46, 8.6),
        pt(13.4, 8.6),
        pt(13.4, 13.4),
        pt(-30, 13.4),
      ],
      shallowCol
    );

    if (!isOverlay) {
      ctx.save();
      ctx.strokeStyle = night > 0.4 ? 'rgba(186,230,253,0.32)' : 'rgba(255,255,255,0.72)';
      ctx.lineWidth = Math.max(2, 2.6 * s);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 28; i++) {
        const gx = -16 + (i / 28) * 27.65;
        const gy = 11.65 + Math.sin(t * 2.2 + i * 0.65) * 0.08;
        const [wx, wy] = pt(gx, gy);
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      for (let i = 1; i <= 10; i++) {
        const gy = 11.65 - (i / 10) * 4.8;
        const gx = 11.65 + Math.sin(t * 2.2 + i * 0.7) * 0.08;
        const [wx, wy] = pt(gx, gy);
        ctx.lineTo(wx, wy);
      }
      ctx.stroke();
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
    const hwEnd = pt(-1.75, 28);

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
    drawRoadRibbon(pt(-1.5, -26), pt(-1.5, 28), 1.1 * s, isBlueprint ? '#93B4DA' : 'rgba(255,255,255,0.72)');
    drawRoadRibbon(pt(-2.0, -26), pt(-2.0, 28), 1.1 * s, isBlueprint ? '#93B4DA' : 'rgba(255,255,255,0.72)');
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

  _drawMunicipalBorder(ctx, cam, H, isBlueprint) {
    const p0 = this.gridToScreen(-0.5, -0.5, cam, H);
    const p1 = this.gridToScreen(GRID_SIZE - 0.5, -0.5, cam, H);
    const p2 = this.gridToScreen(GRID_SIZE - 0.5, GRID_SIZE - 0.5, cam, H);
    const p3 = this.gridToScreen(-0.5, GRID_SIZE - 0.5, cam, H);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p3[0], p3[1]);
    ctx.closePath();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = isBlueprint ? 'rgba(59, 130, 246, 0.55)' : 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 南部待解锁扩展区点线与标识（对应视频 00:02「🔒 待解锁地块」）
    const e0 = this.gridToScreen(0.5, 9.5, cam, H);
    const e1 = this.gridToScreen(10.5, 9.5, cam, H);
    ctx.setLineDash([2, 10]);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(e0[0], e0[1]);
    ctx.lineTo(e1[0], e1[1]);
    ctx.stroke();

    const lblPt = this.gridToScreen(8.2, 10.1, cam, H);
    if (lblPt[0] > 40 && lblPt[0] < LOGICAL_W - 40 && lblPt[1] > 100 && lblPt[1] < H - 80) {
      ctx.font = `700 10.5px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      roundRect(ctx, lblPt[0] - 42, lblPt[1] - 10, 84, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText('🔒 待解锁地块', lblPt[0], lblPt[1] + 0.5);
    }
    ctx.restore();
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

    // 顶部浮动价格或原因提示胶囊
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

      // 暮光/夜景柔和暗化与窗口微光氛围
      if (night > 0.25 && !isBlueprint) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(12, 26, 56, ${night * 0.36})`;
        ctx.fillRect(dx, dy, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    // 轻量矢量降级绘制（仅用于无图集加载完成的瞬间或 Node 无头模拟环境）
    this._drawFacilityFallback(ctx, sx, sy, tw, th, b, s);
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

  _drawCoastalBirdsAndClouds(ctx, vfx, night) {
    ctx.save();
    for (const c of vfx.clouds) {
      ctx.fillStyle = `rgba(255,255,255,${c.alpha * (1 - night)})`;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.r * 1.7, c.r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 1.4;
    for (const bd of vfx.birds) {
      const flap = Math.sin(bd.phase) * 2.4;
      ctx.beginPath();
      ctx.moveTo(bd.x - bd.size, bd.y + flap);
      ctx.quadraticCurveTo(bd.x - bd.size * 0.4, bd.y - 2, bd.x, bd.y);
      ctx.quadraticCurveTo(bd.x + bd.size * 0.4, bd.y - 2, bd.x + bd.size, bd.y + flap);
      ctx.stroke();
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

    // 2) 中上：双联深蓝半透明胶囊（人口 + 建筑数/城市指数，完全对齐视频 00:13 / 01:21）
    const popText = eng.displayPopLabel || Math.round(game.displayPop).toLocaleString();
    const scoreText = String(eng.displayRating != null ? eng.displayRating : st.buildingScore || 0);

    roundRect(ctx, 96, 16, 108, 30, 8);
    ctx.fillStyle = 'rgba(26, 56, 96, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = '#7DD3FC';
    ctx.fillText('👥', 104, 31.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 14px ${FONT}`;
    ctx.fillText(popText, 160, 31.5, 70);

    roundRect(ctx, 210, 16, 86, 30, 8);
    ctx.fillStyle = 'rgba(26, 56, 96, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('📊', 218, 31.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 14px ${FONT}`;
    ctx.fillText(scoreText, 264, 31.5, 50);

    // 3) 右上：紧凑竖排资源胶囊（钻石 + 绿钞 + 金币）与紧凑菜单按钮（仅在非观摩模式展示）
    if (!game.visitingShowcase) {
      const cashDisplay =
        game.displayCash >= 10000
          ? `${(game.displayCash / 10000).toFixed(1)}万`
          : `$${Math.round(game.displayCash).toLocaleString()}`;

      const resPills = [
        { y: 16, icon: '💎', val: String(eng.cityGems || 100), col: '#38BDF8' },
        { y: 46, icon: '💵', val: String(Math.round(game.displayBills)), col: '#4ADE80' },
        { y: 76, icon: '🪙', val: cashDisplay, col: '#FACC15', onClick: () => game.openOverlay('policy') },
      ];
      for (const rp of resPills) {
        const px = LOGICAL_W - 118;
        roundRect(ctx, px, rp.y, 106, 24, 12);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.font = `700 12px ${FONT}`;
        ctx.fillText(rp.icon, px + 7, rp.y + 12.5);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText(rp.val, px + 84, rp.y + 12.5, 56);

        // 绿色小加号按钮
        ctx.fillStyle = '#22C55E';
        roundRect(ctx, px + 88, rp.y + 4, 15, 16, 4);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 12px ${FONT}`;
        ctx.fillText('+', px + 95.5, rp.y + 12.5);

        if (rp.onClick) this._addBtn(px, rp.y, 106, 24, '市政', rp.onClick);
      }

      // 紧凑菜单圆钮（收敛法令/任务/视图/昼夜/速度/切换地图，保持画布零杂乱！）
      const mx = LOGICAL_W - 156;
      const my = 16;
      roundRect(ctx, mx, my, 32, 30, 9);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText('☰', mx + 16, my + 15.5);
      this._addBtn(mx, my, 32, 30, '菜单', () => game.openOverlay('menu'));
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
    const ph = inGuide ? 210 : 320;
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

    if (!inGuide) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#334155';
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText('城市建设与工具', px + 18, py + 158);

      const more = [
        { id: 'services', name: '公共服务', icon: '🚒', fn: () => game.openBuildPanel('services') },
        { id: 'leisure', name: '公园文娱', icon: '🌸', fn: () => game.openBuildPanel('leisure') },
        { id: 'landmarks', name: '城市地标', icon: '🏟', fn: () => game.openBuildPanel('landmarks') },
        { id: 'bulldoze', name: '拆除模式', icon: '🚜', fn: () => game.openBuildPanel('bulldoze') },
      ];
      more.forEach((it, idx) => {
        const cx = px + 48 + idx * 82;
        const cy = py + 216;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.font = `700 24px ${FONT}`;
        ctx.fillText(it.icon, cx, cy + 1);
        ctx.fillStyle = '#1E293B';
        ctx.font = `700 11px ${FONT}`;
        ctx.fillText(it.name, cx, cy + 38);
        this._addBtn(cx - 30, cy - 30, 60, 78, `分类:${it.name}`, it.fn);
      });
    }
    ctx.restore();
  }

  // ============ 6. 蓝图模式底部天蓝托盘（左侧专业顾问立绘 + 右侧 3D 建筑缩略卡 + 底部蓝色 ✕，1:1 复刻视频 00:17 / 00:50 / 01:03） ============

  _renderBlueprintTray(ctx, game, H) {
    const panel = game.buildPanel;
    const listIds = PANEL_FACILITIES[panel] || [];
    const eng = game.engine;

    const trayH = 82;
    const trayY = H - trayH - 58;

    // 淡蓝玻璃感横向托盘带
    const tg = ctx.createLinearGradient(0, trayY, 0, trayY + trayH);
    tg.addColorStop(0, 'rgba(176, 224, 250, 0.92)');
    tg.addColorStop(1, 'rgba(128, 198, 240, 0.96)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, trayY, LOGICAL_W, trayH);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(0, trayY, LOGICAL_W, 2);

    // 左侧真实立绘专业顾问（工长 / 电力专家 / 水务工程师 / 市政秘书）
    const advKey =
      panel === 'zones'
        ? 'adv_foreman'
        : panel === 'power'
          ? 'adv_power'
          : panel === 'water'
            ? 'adv_water'
            : 'adv_secretary';
    const advSp = this.assets ? this.assets.getSprite(advKey) : null;
    if (advSp) {
      const aw = 98;
      const ah = aw * (advSp.h / advSp.w);
      ctx.drawImage(advSp.img, advSp.x, advSp.y, advSp.w, advSp.h, 8, trayY + trayH - ah + 2, aw, ah);
    }

    // 右侧 3D 建筑卡片（支持点击生成预览 + 向上拖卡直达地图！）
    const startX = 114;
    const availW = LOGICAL_W - startX - 12;
    const gap = 8;
    const cardW = Math.min(108, Math.floor((availW - gap * Math.max(0, listIds.length - 1)) / Math.max(1, listIds.length)));

    listIds.forEach((facId, idx) => {
      const fac = FACILITY_MAP[facId];
      if (!fac) return;
      const x = startX + idx * (cardW + gap);
      const locked = fac.tier > eng.mayorTier;
      const selected = game.selectedFacility === facId;

      roundRect(ctx, x, trayY + 6, cardW, trayH - 12, 12);
      ctx.fillStyle = selected ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.56)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#0284C7' : 'rgba(255,255,255,0.8)';
      ctx.lineWidth = selected ? 2.2 : 1.2;
      ctx.stroke();

      // 3D 精灵缩略图
      const spKey = resolveBuildingSpriteKey({ id: facId, level: 1 });
      const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
      ctx.save();
      if (locked) ctx.globalAlpha = 0.45;
      if (sp) {
        const sc = Math.min((cardW - 14) / sp.w, 42 / sp.h);
        const iw = sp.w * sc;
        const ih = sp.h * sc;
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, x + (cardW - iw) / 2, trayY + 10 + (40 - ih) / 2, iw, ih);
      }
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = locked ? '#64748B' : '#0F172A';
      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillText(locked ? `🔒Lv.${fac.tier}` : `${fac.short} $${fac.cost}`, x + cardW / 2, trayY + trayH - 14, cardW - 6);

      this._uiRects[`fac:${facId}`] = { x, y: trayY + 6, w: cardW, h: trayH - 12 };
      this._addBtn(
        x,
        trayY + 6,
        cardW,
        trayH - 12,
        `设施:${fac.short}`,
        () => game.selectFacility(facId),
        false,
        !locked ? { dragFacilityId: facId } : null
      );
    });

    // 底部居中圆形蓝色关闭钮 ✕（完全对应视频 00:17 / 00:50 / 01:03）
    this._drawBottomCloseCircle(ctx, H - 30, () => game.closeBuildPanel());
  }

  _renderModeCloseBar(ctx, game, H) {
    const isRoad = game.buildPanel === 'road';
    const tip = isRoad
      ? '🛣 道路规划：在草地上滑动拉出带红旗的道路走廊，点绿色 ✓ 筑路'
      : '🚜 拆除模式：轻点已有建筑拆除并返还 50% 经费';
    roundRect(ctx, 24, H - 96, LOGICAL_W - 48, 30, 15);
    ctx.fillStyle = isRoad ? 'rgba(15, 29, 52, 0.84)' : 'rgba(127, 29, 29, 0.88)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 11.5px ${FONT}`;
    ctx.fillText(tip, LOGICAL_W / 2, H - 81);

    this._drawBottomCloseCircle(ctx, H - 34, () => game.closeBuildPanel());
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

  // ============ 7. 轻盈悬浮建筑检视卡（仅在点击已有建筑时弹出） ============

  _renderFloatingInspector(ctx, game, H) {
    const eng = game.engine;
    const sel = game.selectedTile;
    const tile = sel ? eng.tileAt(sel.x, sel.y) : null;
    if (!tile || !tile.building) return;

    const b = tile.building;
    const def = FACILITY_MAP[b.id];
    const up = eng.getUpgradeInfo(tile.x, tile.y);
    const cardW = LOGICAL_W - 28;
    const cardH = 92;
    const cx = 14;
    const cy = H - cardH - 18;

    roundRect(ctx, cx, cy, cardW, cardH, 16);
    ctx.fillStyle = 'rgba(15, 29, 52, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const spKey = resolveBuildingSpriteKey(b);
    const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
    if (sp) {
      const sc = Math.min(62 / sp.w, 66 / sp.h);
      ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, cx + 12 + (62 - sp.w * sc) / 2, cy + 12 + (66 - sp.h * sc) / 2, sp.w * sc, sp.h * sc);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 14.5px ${FONT}`;
    ctx.fillText(`${def.name}${def.zone || b.id === 'city_hall' ? ` Lv.${b.level}` : ''}`, cx + 86, cy + 24);

    ctx.fillStyle = '#93C5FD';
    ctx.font = `700 11px ${FONT}`;
    const status = `${b.powered ? '⚡有电' : '⚡缺电'} · ${b.watered ? '💧有水' : '💧缺水'} · ☺${b.happiness}%`;
    ctx.fillText(status, cx + 86, cy + 48);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 10.5px ${FONT}`;
    const sub =
      def.zone === 'R'
        ? `市民 ${Math.round(b.pop)}/${def.popCap[b.level - 1]}`
        : def.powerGen
          ? `供电 +${def.powerGen} MW`
          : def.waterGen
            ? `供水 +${def.waterGen} kL`
            : def.tag;
    ctx.fillText(sub, cx + 86, cy + 70);

    const bx = cx + cardW - 96;
    if (up.cost) {
      roundRect(ctx, bx, cy + 12, 82, 32, 9);
      ctx.fillStyle = up.canUpgrade ? '#10B981' : '#334155';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`升级 $${up.cost}`, bx + 41, cy + 28);
      this._addBtn(bx, cy + 12, 82, 32, '升级建筑', () => game.upgradeSelected(), !up.canUpgrade);
    }
    if (!def.indestructible) {
      const dy = up.cost ? cy + 50 : cy + 30;
      roundRect(ctx, bx, dy, 82, 32, 9);
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`拆除 +$${Math.round(def.cost * 0.5)}`, bx + 41, dy + 16);
      this._addBtn(bx, dy, 82, 32, '拆除当前', () => game.bulldozeSelected());
    }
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

    // 1) 上方左侧顾问立绘对话卡片（仅在未打开蓝图/服务面板时展示，避免遮挡水电供需条！）
    if (!game.buildPanel) {
      const cardX = 12;
      const cardY = 104;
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
    const cardX = 12;
    const cardY = 104;
    const cardW = 326;
    const cardH = 66;

    roundRect(ctx, cardX + 26, cardY, cardW - 26, cardH, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const advSp = this.assets ? this.assets.getSprite('adv_secretary') : null;
    if (advSp) {
      const aw = 78;
      const ah = aw * (advSp.h / advSp.w);
      ctx.drawImage(advSp.img, advSp.x, advSp.y, advSp.w, advSp.h, cardX - 2, cardY + cardH - ah + 2, aw, ah);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E293B';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText('带着新的思路与信心，相信您一', cardX + 78, cardY + 20);
    ctx.fillText('定能把自己的模拟城市建设得更', cardX + 78, cardY + 37);
    ctx.fillText('精彩！', cardX + 78, cardY + 54);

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
    ctx.fillText(`当前税率 ${eng.taxRate}% · 市民幸福 ${st.happiness}% · 全城岗位 ${st.jobs}`, mx + 28, revY + 58);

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
    roundRect(ctx, mx + 16, bondY, mw - 32, 40, 11);
    ctx.fillStyle = canBond ? '#B45309' : '#334155';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FEF3C7';
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText(canBond ? `💰 发行市政建设债券 +$1,500（在贷 ${eng.bonds.length}/2）` : '市政债券已达上限（2/2）', LOGICAL_W / 2, bondY + 20);
    this._addBtn(mx + 16, bondY, mw - 32, 40, '发行市政债', () => game.issueBond(), !canBond);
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
    const mw = 416;
    const mh = 284;
    const mx = (LOGICAL_W - mw) / 2;
    const my = (H - mh) / 2;
    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FDE047';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText('🔔 市民请愿', mx + 22, my + 28);
    this._drawCloseBtn(ctx, mx + mw - 46, my + 12, () => game.closeOverlay());
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 19px ${FONT}`;
    ctx.fillText(ev.title, mx + 22, my + 60);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 13px ${FONT}`;
    ctx.fillText(ev.desc.slice(0, 24), mx + 22, my + 94);
    if (ev.desc.length > 24) ctx.fillText(ev.desc.slice(24), mx + 22, my + 114);

    roundRect(ctx, mx + 20, my + 148, mw - 40, 48, 12);
    ctx.fillStyle = '#0284C7';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText(ev.choiceA.label, LOGICAL_W / 2, my + 172);
    this._addBtn(mx + 20, my + 148, mw - 40, 48, '批示A', () => game.resolveEvent('A'));

    roundRect(ctx, mx + 20, my + 208, mw - 40, 48, 12);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(ev.choiceB.label, LOGICAL_W / 2, my + 232);
    this._addBtn(mx + 20, my + 208, mw - 40, 48, '批示B', () => game.resolveEvent('B'));
  }

  _renderMenuModal(ctx, game, H) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, LOGICAL_W, H);
    const mw = 368;
    const mh = 496;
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
    ctx.fillText('市长办公室菜单', LOGICAL_W / 2, my + 32);
    this._drawCloseBtn(ctx, mx + mw - 44, my + 12, () => game.closeOverlay());

    const eng = game.engine;
    const items = [
      { label: '🌆 观摩 Lv.36 示范大都市', col: '#0EA5E9', fn: () => game.promptShowcaseVisit() },
      { label: '🏛 市政财政与法令', col: '#0284C7', fn: () => game.openOverlay('policy') },
      { label: '📋 市长晋升与目标', col: '#10B981', fn: () => game.openOverlay('quests') },
      { label: `🗺 视图模式：${game.overlayMode}  |  ☀ 昼夜：${eng.lightingMode}`, col: '#475569', fn: () => game.cycleOverlay() },
      { label: `⏩ 速度：${eng.speed === 0 ? '暂停' : eng.speed + '×'}  |  ${game.save.soundOn ? '🔊 音效开' : '🔇 音效关'}`, col: '#334155', fn: () => game.cycleSpeed() },
      { label: '🧭 重温新手引导（第 01 章）', col: '#6366F1', fn: () => game.restartGuideline() },
      { label: '🗺 切换地形 / 新建城市', col: '#D97706', fn: () => game.goHome() },
    ];
    items.forEach((it, idx) => {
      const y = my + 62 + idx * 58;
      roundRect(ctx, mx + 22, y, mw - 44, 46, 12);
      ctx.fillStyle = it.col;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 13.5px ${FONT}`;
      ctx.fillText(it.label, LOGICAL_W / 2, y + 23);
      this._addBtn(mx + 22, y, mw - 44, 46, it.label, it.fn);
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
