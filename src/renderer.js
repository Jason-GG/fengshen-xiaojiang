// 《理想之城 · POCKET MAYOR》高质感 2.5D 等距城市渲染器（零外部素材、全屏生态地形、高速互通立交、蓝图建造模式、交互式新手引导与移动端浮层 UI）
import {
  LOGICAL_W,
  TOP_HUD_H,
  DOCK_H,
  GRID_SIZE,
  ISO_TW,
  ISO_TH,
  GUIDELINE_REWARD,
  CATEGORIES,
  OVERLAY_MODES,
  FACILITIES,
  FACILITY_MAP,
  MAYOR_TIERS,
  POLICIES,
  TAX_LEVELS,
  MAPS,
} from './config.js';

const FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';

function roundRect(ctx, x, y, w, h, r = 8) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function isoDiamond(ctx, cx, cy, hw, hh) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
}

function isoShadow(ctx, cx, cy, rx, ry, alpha = 0.22) {
  ctx.fillStyle = `rgba(15, 28, 22, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.22, cy + ry * 0.16, rx, ry, 0.1, 0, Math.PI * 2);
  ctx.fill();
}

function isoBox(ctx, cx, cy, hw, hh, h, topCol, leftCol, rightCol, strokeCol = null) {
  // 顶面
  ctx.beginPath();
  ctx.moveTo(cx, cy - h - hh);
  ctx.lineTo(cx + hw, cy - h);
  ctx.lineTo(cx, cy - h + hh);
  ctx.lineTo(cx - hw, cy - h);
  ctx.closePath();
  ctx.fillStyle = topCol;
  ctx.fill();
  if (strokeCol) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // 左侧向阳面
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy - h);
  ctx.lineTo(cx, cy - h + hh);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
  ctx.fillStyle = leftCol;
  ctx.fill();

  // 右侧背阴面
  ctx.beginPath();
  ctx.moveTo(cx + hw, cy - h);
  ctx.lineTo(cx, cy - h + hh);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx + hw, cy);
  ctx.closePath();
  ctx.fillStyle = rightCol;
  ctx.fill();

  // 精致前棱高光丝线与顶边描光
  ctx.beginPath();
  ctx.moveTo(cx, cy - h + hh);
  ctx.lineTo(cx, cy + hh);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 0.85;
  ctx.stroke();
}

function isoWindows(ctx, cx, cy, hw, hh, h, rows, cols, nightFactor, dayCol = '#CFE9FC') {
  const lit = nightFactor > 0.25;
  for (let r = 0; r < rows; r++) {
    const ry = cy - h + ((r + 0.55) / (rows + 0.45)) * (h - 2);
    for (let c = 0; c < cols; c++) {
      const u = (c + 0.5) / cols;
      const lx = cx - hw + u * hw;
      const ly = ry + u * hh;
      const ww = Math.max(1.4, (hw / cols) * 0.48);
      const wh = Math.max(1.6, (h / (rows + 1.15)) * 0.48);
      ctx.fillStyle = lit && (r * 3 + c * 7) % 5 !== 0 ? '#FDE68A' : dayCol;
      ctx.fillRect(lx - ww * 0.5, ly - wh * 0.4, ww, wh);

      const rx = cx + hw - u * hw;
      const ry2 = ry + u * hh;
      ctx.fillStyle = lit && (r * 5 + c * 3) % 4 !== 0 ? '#FCD34D' : 'rgba(186,230,253,0.72)';
      ctx.fillRect(rx - ww * 0.5, ry2 - wh * 0.4, ww, wh);
    }
  }
}

function isoTree(ctx, x, y, s, colA = '#1E7A38', colB = '#4ADE80') {
  ctx.fillStyle = 'rgba(12, 26, 18, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.28, y + s * 0.14, s * 0.58, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6B3A1E';
  ctx.fillRect(x - s * 0.11, y - s * 0.52, s * 0.22, s * 0.56);

  ctx.fillStyle = colA;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.86, s * 0.56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colB;
  ctx.beginPath();
  ctx.arc(x - s * 0.18, y - s * 1.02, s * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function isoPine(ctx, x, y, s, dark = '#1B5E2E', light = '#2E8B47') {
  ctx.fillStyle = 'rgba(10, 24, 15, 0.26)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.32, y + s * 0.12, s * 0.58, s * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5C3419';
  ctx.fillRect(x - s * 0.1, y - s * 0.38, s * 0.2, s * 0.4);

  // 两层立体针叶松塔
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 1.48);
  ctx.lineTo(x + s * 0.6, y - s * 0.35);
  ctx.lineTo(x - s * 0.6, y - s * 0.35);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 1.65);
  ctx.lineTo(x + s * 0.46, y - s * 0.78);
  ctx.lineTo(x - s * 0.46, y - s * 0.78);
  ctx.closePath();
  ctx.fill();
}

function lerpColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

// 场景外围装饰林木与岩石（确定性伪随机分布，零每帧分配）
const SCENIC_TREES = [
  [-3.8, -0.4, 'pine', 1.1],
  [-3.2, 0.5, 'pine', 0.95],
  [-4.1, 1.4, 'oak', 1.15],
  [-3.0, 2.2, 'pine', 1.05],
  [-3.6, 3.0, 'pine', 0.9],
  [-2.9, 3.7, 'gold', 1.15],
  [-3.5, 6.9, 'pine', 1.05],
  [-2.9, 7.8, 'pine', 0.95],
  [-3.6, 8.7, 'oak', 1.1],
  [-2.8, 9.6, 'pine', 1.0],
  [-3.4, 10.6, 'gold', 1.05],
  [-0.9, -1.6, 'pine', 1.0],
  [0.4, -1.8, 'pine', 1.1],
  [1.6, -1.5, 'oak', 1.05],
  [2.9, -1.9, 'pine', 0.95],
  [4.3, -1.6, 'gold', 1.15],
  [5.8, -1.8, 'pine', 1.0],
  [7.2, -1.4, 'pine', 0.9],
  [8.6, -1.7, 'oak', 1.05],
  [10.2, -1.3, 'pine', 0.95],
  [-0.8, 1.5, 'pine', 0.85],
  [-0.8, 2.6, 'gold', 0.92],
  [-0.8, 8.2, 'pine', 0.88],
  [-0.8, 9.5, 'pine', 0.95],
  [12.4, 1.2, 'pine', 0.95],
  [12.6, 2.8, 'oak', 1.05],
  [12.3, 4.4, 'pine', 0.9],
  [12.7, 5.9, 'gold', 1.0],
];

export class Renderer {
  constructor() {
    this.buttons = [];
    this._dockRects = {}; // 供新手引导精确定位手势指向的按钮位置
    this._confirmBtnRect = null; // 拖放确认 ✓ 按钮中心坐标
  }

  _addBtn(x, y, w, h, label, onClick, disabled = false, extra = null) {
    this.buttons.push({ x, y, w, h, label, onClick, disabled, ...(extra || {}) });
  }

  // ============ 坐标投影（与 Game 指针拾取严格一致） ============

  getViewport(H) {
    return {
      x: 0,
      y: TOP_HUD_H,
      w: LOGICAL_W,
      h: Math.max(240, H - TOP_HUD_H - DOCK_H),
    };
  }

  gridToScreen(gx, gy, cam, H) {
    const vp = this.getViewport(H);
    const cx = vp.x + vp.w * 0.5 + cam.panX;
    const cy = vp.y + vp.h * 0.5 + cam.panY;
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    return [cx + (gx - gy) * tw, cy + (gx + gy - (GRID_SIZE - 1)) * th];
  }

  screenToGrid(sx, sy, cam, H) {
    const vp = this.getViewport(H);
    const cx = vp.x + vp.w * 0.5 + cam.panX;
    const cy = vp.y + vp.h * 0.5 + cam.panY;
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;
    const dx = (sx - cx) / tw;
    const dy = (sy - cy) / th + (GRID_SIZE - 1);
    const gx = Math.round((dx + dy) / 2);
    const gy = Math.round((dy - dx) / 2);
    if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
    return { x: gx, y: gy };
  }

  // ============ 主渲染入口 ============

  render(ctx, game, H) {
    this.buttons = [];
    this._dockRects = {};
    this._confirmBtnRect = null;
    ctx.textBaseline = 'middle';
    ctx.font = `600 13px ${FONT}`;

    if (game.screen === 'home') {
      this._renderHome(ctx, game, H);
      return;
    }

    const bpMode = game.getActiveBlueprintMode();
    this._renderCityScene(ctx, game, H, bpMode);
    this._renderTopHUD(ctx, game, bpMode);

    if (game.visitingShowcase) {
      this._renderShowcaseControls(ctx, game, H);
    } else {
      this._renderMapFloatingControls(ctx, game, H, bpMode);
      this._renderBottomDock(ctx, game, H);
      this._renderGuideline(ctx, game, H);
    }

    this._renderHudFlyers(ctx, game.vfx);
    this._renderBanners(ctx, game);

    if (game.overlay === 'policy') this._renderPolicyModal(ctx, game, H);
    else if (game.overlay === 'quests') this._renderQuestsModal(ctx, game, H);
    else if (game.overlay === 'event' && game.engine.pendingEvent) this._renderEventModal(ctx, game, H);
    else if (game.overlay === 'menu') this._renderMenuModal(ctx, game, H);

    // 圆形城市天际线传送门转场（观摩示范大都会）
    if (game.vfx.portal) {
      this._renderPortalWipe(ctx, game.vfx.portal, H, game.vfx.time);
    }
  }

  // ============ 1. 首页（阳光海滨微缩城市展示 + 地图选择 + 继续/新建） ============

  _renderHome(ctx, game, H) {
    const t = game.vfx.time;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0B3558');
    sky.addColorStop(0.38, '#146B94');
    sky.addColorStop(0.72, '#0E486B');
    sky.addColorStop(1, '#082036');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    // 温暖朝阳辉光
    const sunGrad = ctx.createRadialGradient(365, 118, 12, 365, 118, 210);
    sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
    sunGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.16)');
    sunGrad.addColorStop(1, 'rgba(11, 53, 88, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, LOGICAL_W, 380);

    for (const c of game.vfx.clouds) {
      ctx.fillStyle = `rgba(255,255,255,${c.alpha * 1.15})`;
      ctx.beginPath();
      ctx.arc(c.x, c.y * 0.65, c.r, 0, Math.PI * 2);
      ctx.arc(c.x + c.r * 0.7, c.y * 0.65 + 4, c.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    const extraH = Math.max(0, H - 780);
    const padTop = Math.min(50, extraH * 0.15);

    this._renderHomeDiorama(ctx, LOGICAL_W * 0.5, 255 + padTop + Math.min(60, extraH * 0.2), t);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#BAE6FD';
    ctx.font = `700 11.5px ${FONT}`;
    ctx.fillText('2.5D ISOMETRIC CITY BUILDER · 新手引导 · 模拟市长', LOGICAL_W / 2, 40 + padTop * 0.45);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 38px ${FONT}`;
    ctx.fillText('理想之城', LOGICAL_W / 2, 82 + padTop * 0.45);

    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('POCKET MAYOR · 从零规划海滨大都会', LOGICAL_W / 2, 113 + padTop * 0.45);

    // 音效切换按钮
    roundRect(ctx, LOGICAL_W - 54, 24, 38, 34, 11);
    ctx.fillStyle = 'rgba(15,23,42,0.48)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(game.save.soundOn ? '🔊' : '🔇', LOGICAL_W - 35, 42);
    this._addBtn(LOGICAL_W - 54, 24, 38, 34, '音效', () => game.toggleSound());

    // 市长履历条
    const statsY = 392 + padTop + Math.min(92, extraH * 0.3);
    roundRect(ctx, 22, statsY, LOGICAL_W - 44, 54, 15);
    ctx.fillStyle = 'rgba(12, 28, 46, 0.62)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const tierObj = MAYOR_TIERS[Math.max(0, (game.save.bestTier || 1) - 1)];
    const cols = [
      ['最高人口', `${game.save.bestPop || 0}`, '#4ADE80'],
      ['最高头衔', `Lv.${tierObj.tier} ${tierObj.title}`, '#FDE047'],
      ['累计兴建', `${game.save.totalBuilt || 0} 处`, '#7DD3FC'],
    ];
    cols.forEach(([k, v, col], i) => {
      const cx = 22 + ((LOGICAL_W - 44) / 3) * (i + 0.5);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(k, cx, statsY + 18);
      ctx.fillStyle = col;
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText(v, cx, statsY + 38);
    });

    // 3 大地图选择卡
    const mapLabelY = statsY + 72;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('选择新城市地形', 24, mapLabelY);

    const cardY = mapLabelY + 14;
    const cardW = (LOGICAL_W - 44 - 16) / 3;
    const cardH = 114;
    MAPS.forEach((m, idx) => {
      const x = 22 + idx * (cardW + 8);
      const selected = game.save.selectedMap === m.id;
      roundRect(ctx, x, cardY, cardW, cardH, 15);
      ctx.fillStyle = selected ? 'rgba(14, 165, 233, 0.3)' : 'rgba(12, 28, 46, 0.62)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#7DD3FC' : 'rgba(148,163,184,0.28)';
      ctx.lineWidth = selected ? 2 : 1;
      ctx.stroke();

      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(x + cardW / 2, cardY + 25, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // 精致纯矢量地形徽章（零模糊 emoji）
      const icx = x + cardW / 2;
      const icy = cardY + 25;
      ctx.save();
      if (idx === 0) {
        // 阳光半岛：金色太阳 + 碧蓝海浪
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(icx + 4, icy - 4, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#86EFAC';
        ctx.beginPath();
        ctx.arc(icx - 2, icy + 4, 6.5, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(icx - 8, icy + 6);
        ctx.quadraticCurveTo(icx, icy + 3, icx + 8, icy + 6);
        ctx.stroke();
      } else if (idx === 1) {
        // 双河绿谷：双曲水带
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(icx - 5, icy - 7);
        ctx.quadraticCurveTo(icx + 2, icy, icx - 4, icy + 7);
        ctx.moveTo(icx + 4, icy - 7);
        ctx.quadraticCurveTo(icx - 1, icy, icx + 5, icy + 7);
        ctx.stroke();
      } else {
        // 翡翠群岛：双峰海岛 + 碧波
        ctx.fillStyle = '#A7F3D0';
        ctx.beginPath();
        ctx.moveTo(icx - 8, icy + 4);
        ctx.lineTo(icx - 2, icy - 6);
        ctx.lineTo(icx + 3, icy + 1);
        ctx.lineTo(icx + 7, icy - 4);
        ctx.lineTo(icx + 10, icy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(icx - 8, icy + 6.5);
        ctx.lineTo(icx + 8, icy + 6.5);
        ctx.stroke();
      }
      ctx.restore();
      ctx.textAlign = 'center';

      ctx.fillStyle = '#F8FAFC';
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText(m.name, x + cardW / 2, cardY + 55);

      ctx.fillStyle = '#FDE68A';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(`启动 $${m.startCash}`, x + cardW / 2, cardY + 76);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 10px ${FONT}`;
      const perk = idx === 0 ? '均衡开阔平原' : idx === 1 ? '双河亲水增产' : '文旅收益+20%';
      ctx.fillText(perk, x + cardW / 2, cardY + 96);

      this._addBtn(x, cardY, cardW, cardH, `地图:${m.name}`, () => game.selectMap(m.id));
    });

    const curMap = MAPS.find((m) => m.id === game.save.selectedMap) || MAPS[0];
    ctx.textAlign = 'center';
    ctx.fillStyle = '#BAE6FD';
    ctx.font = `500 12px ${FONT}`;
    ctx.fillText(curMap.desc, LOGICAL_W / 2, cardY + cardH + 22);

    const hasSave = !!game.save.activeCity;
    const btnY = Math.min(H - 138, cardY + cardH + 44);
    if (hasSave) {
      const sc = game.save.activeCity;
      roundRect(ctx, 24, btnY, LOGICAL_W - 48, 56, 16);
      const grad = ctx.createLinearGradient(24, btnY, LOGICAL_W - 24, btnY + 56);
      grad.addColorStop(0, '#10B981');
      grad.addColorStop(1, '#0284C7');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText(`继续建设 · ${sc.cityName || '我的城市'}`, LOGICAL_W / 2, btnY + 22);
      ctx.fillStyle = 'rgba(240,253,244,0.92)';
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(`第 ${sc.day || 1} 天 · 资金 $${sc.cash || 0} · 市长 Lv.${sc.mayorTier || 1}`, LOGICAL_W / 2, btnY + 42);
      this._addBtn(24, btnY, LOGICAL_W - 48, 56, '继续建设', () => game.continueSavedCity());

      const newY = btnY + 68;
      roundRect(ctx, 24, newY, LOGICAL_W - 48, 44, 14);
      ctx.fillStyle = 'rgba(15, 30, 48, 0.8)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(`开启新城市（${curMap.name} · 含新手引导）`, LOGICAL_W / 2, newY + 23);
      this._addBtn(24, newY, LOGICAL_W - 48, 44, '开始建城', () => game.startNewCity(curMap.id));
    } else {
      roundRect(ctx, 24, btnY + 8, LOGICAL_W - 48, 58, 16);
      const grad = ctx.createLinearGradient(24, btnY, LOGICAL_W - 24, btnY + 60);
      grad.addColorStop(0, '#10B981');
      grad.addColorStop(0.55, '#0EA5E9');
      grad.addColorStop(1, '#2563EB');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 19px ${FONT}`;
      ctx.fillText(`就任市长 · 开启 ${curMap.name}`, LOGICAL_W / 2, btnY + 37);
      this._addBtn(24, btnY + 8, LOGICAL_W - 48, 58, '开始建城', () => game.startNewCity(curMap.id));

      // 次级快捷入口：提前观摩示范大都会（均衡高屏留白）
      const previewY = btnY + 78;
      if (previewY + 42 < H - 42) {
        roundRect(ctx, 24, previewY, LOGICAL_W - 48, 42, 14);
        ctx.fillStyle = 'rgba(15, 34, 56, 0.72)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.36)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#BAE6FD';
        ctx.font = `700 13.5px ${FONT}`;
        ctx.fillText('🌆 先逛逛「示范大都会 · 天际湾」获取规划灵感', LOGICAL_W / 2, previewY + 21);
        this._addBtn(24, previewY, LOGICAL_W - 48, 42, '观摩示范大都市', () => game.enterShowcase());
      }
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('22 项市政设施 · 蓝图水电网 · 全程新手引导 · 示范大都会观摩', LOGICAL_W / 2, H - 28);
  }

  _renderHomeDiorama(ctx, cx, cy, t) {
    const bob = Math.sin(t * 1.6) * 3.5;
    const baseY = cy + bob;
    const tw = 29;
    const th = 14.5;
    const layout = [
      ['wind_turbine', 'residential', 'commercial', 'tower'],
      ['park', 'avenue', 'avenue', 'hospital'],
      ['water_tower', 'avenue', 'city_hall', 'plaza'],
      ['residential', 'avenue', 'commercial', 'stadium'],
    ];
    ctx.fillStyle = 'rgba(2, 10, 24, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 86, 114, 37, 0, 0, Math.PI * 2);
    ctx.fill();

    const slabH = 14;
    const topX = cx;
    const topY = baseY - 3 * th;
    ctx.beginPath();
    ctx.moveTo(cx - 4 * tw, baseY + th);
    ctx.lineTo(cx, baseY + 5 * th);
    ctx.lineTo(cx, baseY + 5 * th + slabH);
    ctx.lineTo(cx - 4 * tw, baseY + th + slabH);
    ctx.closePath();
    ctx.fillStyle = '#925B28';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + 4 * tw, baseY + th);
    ctx.lineTo(cx, baseY + 5 * th);
    ctx.lineTo(cx, baseY + 5 * th + slabH);
    ctx.lineTo(cx + 4 * tw, baseY + th + slabH);
    ctx.closePath();
    ctx.fillStyle = '#6B401B';
    ctx.fill();

    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        const sx = topX + (gx - gy) * tw;
        const sy = topY + (gx + gy) * th;
        isoDiamond(ctx, sx, sy, tw, th);
        ctx.fillStyle = (gx + gy) % 2 === 0 ? '#68AC4E' : '#5FA346';
        ctx.fill();
        const id = layout[gy][gx];
        const fakeBuilding = {
          id,
          level: id === 'residential' || id === 'commercial' || id === 'city_hall' ? 3 : 1,
          roadMask: id === 'avenue' ? 15 : 0,
          powered: true,
          watered: true,
          hasRoad: true,
          cleanTech: false,
        };
        this._drawFacility(ctx, sx, sy, tw, th, fakeBuilding, 0, t);
      }
    }
  }

  // ============ 2. 城市主地图（满屏海滨生态地貌 + 区域高速立交 + 蓝图水电网 + 2.5D 微缩建筑） ============

  _renderCityScene(ctx, game, H, bpMode) {
    const eng = game.activeEngine;
    const t = game.vfx.time;
    const night = eng.getNightFactor();
    const cam = game.camera;
    const isBlueprint = bpMode === 'power' || bpMode === 'water' || bpMode === 'zone';
    const isOverlay = bpMode !== 'normal';

    // 1) 满屏无缝大地底色（摒弃割裂的纯蓝大空洞）
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (isBlueprint) {
      bg.addColorStop(0, '#B9D1EC');
      bg.addColorStop(0.55, '#CEDFF3');
      bg.addColorStop(1, '#A4C3E4');
    } else if (isOverlay) {
      bg.addColorStop(0, '#1E293B');
      bg.addColorStop(1, '#0F172A');
    } else {
      bg.addColorStop(0, lerpColor('#4D8E3C', '#14262E', night));
      bg.addColorStop(0.52, lerpColor('#5B9F46', '#182C33', night));
      bg.addColorStop(1, lerpColor('#3C7D36', '#0E1F2A', night));
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;

    // 2) 外围生态地貌：南部绵延黄金沙滩与碧波海湾、北部山林池塘、西北 4 车道区域高速与互通立交
    this._drawSurroundingWorld(ctx, eng, cam, H, night, t, isBlueprint, isOverlay);

    // 3) 画家算法绘制 12×12 可建设市政核心区（地形 + 热力/蓝图 + 高亮 + 建筑）
    const guideTargets = !game.visitingShowcase && game.guideline.active ? game.guideline.getTargetTiles(eng) : [];
    const guideSet = new Set(guideTargets.map((p) => `${p.x},${p.y}`));

    for (let s = 0; s <= (GRID_SIZE - 1) * 2; s++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const gy = s - gx;
        if (gy < 0 || gy >= GRID_SIZE) continue;
        const tile = eng.tileAt(gx, gy);
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H);

        // 地表（有机自然草地/沙滩/海面，蓝图模式切换冷蓝建筑网格）
        this._drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode);

        // 数据热力/蓝图着色层
        if (bpMode !== 'normal' && tile.terrain !== 'water') {
          this._drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, bpMode);
        }

        // 选中或拆除悬停框
        const isSelected = !game.visitingShowcase && game.selectedTile && game.selectedTile.x === gx && game.selectedTile.y === gy;
        const isHover = !game.visitingShowcase && game.hoverTile && game.hoverTile.x === gx && game.hoverTile.y === gy;
        if (isSelected) {
          isoDiamond(ctx, sx, sy, tw * 0.98, th * 0.98);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else if (isHover && game.tool === 'bulldoze') {
          isoDiamond(ctx, sx, sy, tw * 0.96, th * 0.96);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
          ctx.fill();
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // 新手引导推荐金色虚线地块高亮
        if (guideSet.has(`${gx},${gy}`) && !tile.building) {
          const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);
          isoDiamond(ctx, sx, sy, tw * 0.95, th * 0.95);
          ctx.fillStyle = `rgba(250, 204, 21, ${0.14 + pulse * 0.16})`;
          ctx.fill();
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.72 + pulse * 0.28})`;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
        }

        // 建筑主体（含弹性落位缩放与高质感软阴影）
        if (tile.building) {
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
          isoPine(ctx, sx - tw * 0.24, sy, 9.2 * cam.zoom);
          isoPine(ctx, sx + tw * 0.22, sy + th * 0.16, 7.8 * cam.zoom, '#164E27', '#2A7A3F');
        }
      }
    }

    // 4) 城市边界白色规划虚线（清晰界定 12×12 建设区与外围自然风景）
    this._drawMunicipalBorder(ctx, cam, H, isBlueprint);

    // 5) 蓝图水电管网流光脉冲线（电力黄线 / 供水青线沿路网跃动连通每栋建筑！）
    if (bpMode === 'power' || bpMode === 'water' || game.vfx.networkPulses.length > 0) {
      this._drawUtilityRoadLines(ctx, eng, game.vfx, cam, H, bpMode, t);
    }

    // 6) 道路拖拽起止小红旗（铺路测量标旗，复刻并超越视频手感）
    if (game.roadDrag) {
      this._drawSurveyFlag(ctx, game.roadDrag.start.x, game.roadDrag.start.y, cam, H, '#EF4444');
      if (game.roadDrag.end.x !== game.roadDrag.start.x || game.roadDrag.end.y !== game.roadDrag.start.y) {
        this._drawSurveyFlag(ctx, game.roadDrag.end.x, game.roadDrag.end.y, cam, H, '#22C55E');
      }
    }

    // 7) 活跃车流（市内 + 区域高速）与公园市民
    this._drawTrafficAndWalkers(ctx, eng, cam, H, night);

    // 8) 缺水/缺电/无路状态浮标
    if (!game.visitingShowcase) {
      this._drawStatusWarnings(ctx, eng, cam, H, t);
    }

    // 9) 建造预览 / 3D 拖放立方体与浮动 ✓/✕ 确认按钮 / 服务覆盖圈
    if (!game.visitingShowcase) {
      if (game.pendingPlacement) {
        this._drawPendingPlacement(ctx, game, cam, H, t);
      } else if (game.tool === 'build' && game.hoverTile) {
        this._drawPlacementPreview(ctx, game, cam, H, t);
      } else if (game.selectedTile) {
        const st = eng.tileAt(game.selectedTile.x, game.selectedTile.y);
        if (st && st.building && FACILITY_MAP[st.building.id].radius) {
          this._drawCoverageRing(ctx, st.x, st.y, FACILITY_MAP[st.building.id].radius, FACILITY_MAP[st.building.id].color, cam, H);
        }
      }
    }

    // 10) 建造金色光柱、扩散冲击环、颗粒粒子与浮动文字
    this._drawVFX(ctx, game.vfx, cam, H);

    // 11) 海湾滑翔海鸥与柔和阳光云影
    if (night < 0.5 && !isOverlay) {
      this._drawCoastalBirdsAndClouds(ctx, game.vfx, night);
    }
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

    // ---- A. 无缝绵延至屏幕之外的黄金海岸与广阔海湾（彻底消除双沙坝割裂与断头海面）----
    const sandCol = isBlueprint
      ? '#C3D7EC'
      : isOverlay
        ? '#263345'
        : lerpColor('#EED797', '#3B424D', night * 0.72);
    const wetSandCol = isBlueprint
      ? '#B0CAE5'
      : isOverlay
        ? '#1E293B'
        : lerpColor('#D1B16A', '#2B3442', night * 0.75);
    const shallowCol = isBlueprint
      ? '#94B8DF'
      : isOverlay
        ? '#13263D'
        : lerpColor('#1DB7D0', '#0D334D', night * 0.8);
    const deepCol = isBlueprint
      ? '#7EA5D3'
      : isOverlay
        ? '#0D1B2A'
        : lerpColor('#0B79B2', '#071E36', night * 0.82);

    // 1) 外围连续海岸沙滩（西南陆地沙带对接城内 (2,10) 沙滩，东侧岬角沙带贴合东湾北岸，绝无游离色块）
    drawPoly([pt(-26, 10.45), pt(2.35, 10.45), pt(2.35, 11.52), pt(-26, 11.52)], sandCol);
    drawPoly([pt(-26, 11.28), pt(2.35, 11.28), pt(2.35, 11.68), pt(-26, 11.68)], wetSandCol);
    drawPoly([pt(11.45, 5.8), pt(46, 5.8), pt(46, 6.72), pt(11.45, 6.72)], sandCol);

    // 2) 统一深蓝大洋（先满铺整个海岸下半平面，彻底杜绝任何底草露出）
    drawPoly(
      [
        pt(-32, 11.45),
        pt(11.45, 11.45),
        pt(11.45, 6.62),
        pt(46, 6.62),
        pt(46, 56),
        pt(-32, 56),
      ],
      deepCol
    );

    // 3) 一体化 L 型浅海碧波浅滩（沿西南岸与东南岸平滑转角包裹，绝无交叉 "X" 溢出）
    drawPoly(
      [
        pt(-30, 11.45),
        pt(11.45, 11.45),
        pt(11.45, 6.62),
        pt(46, 6.62),
        pt(46, 8.55),
        pt(13.35, 8.55),
        pt(13.35, 13.35),
        pt(-30, 13.35),
      ],
      shallowCol
    );

    // 4) 贴合 L 型海岸线的动态白色浪花泡沫（于拐角优雅转折，不横穿深海）
    if (!isOverlay) {
      ctx.save();
      ctx.strokeStyle = night > 0.4 ? 'rgba(186,230,253,0.32)' : 'rgba(255,255,255,0.68)';
      ctx.lineWidth = Math.max(1.8, 2.4 * s);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 28; i++) {
        const gx = -16 + (i / 28) * 27.65; // -16 -> 11.65
        const gy = 11.65 + Math.sin(t * 2.2 + i * 0.65) * 0.08;
        const [wx, wy] = pt(gx, gy);
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      for (let i = 1; i <= 10; i++) {
        const gy = 11.65 - (i / 10) * 4.8; // 11.65 -> 6.85
        const gx = 11.65 + Math.sin(t * 2.2 + i * 0.7) * 0.08;
        const [wx, wy] = pt(gx, gy);
        ctx.lineTo(wx, wy);
      }
      ctx.stroke();

      // 外侧浅滩次级微浪
      ctx.strokeStyle = 'rgba(224,242,254,0.32)';
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const gx = -14 + (i / 24) * 26.8; // -14 -> 12.8
        const gy = 12.8 + Math.cos(t * 1.85 + i * 0.75) * 0.08;
        const [wx, wy] = pt(gx, gy);
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      for (let i = 1; i <= 9; i++) {
        const gy = 12.8 - (i / 9) * 4.6; // 12.8 -> 8.2
        const gx = 12.8 + Math.cos(t * 1.85 + i * 0.75) * 0.08;
        const [wx, wy] = pt(gx, gy);
        ctx.lineTo(wx, wy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // ---- B. 北部自然池塘 ----
    const [pondX, pondY] = pt(-3.5, 2.2);
    ctx.fillStyle = isBlueprint ? '#91B4DC' : isOverlay ? '#162840' : lerpColor('#22A7D2', '#10314C', night * 0.78);
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, 26 * s, 13 * s, -0.18, 0, Math.PI * 2);
    ctx.fill();
    if (!isOverlay) {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 1.2 * s;
      ctx.stroke();
    }

    // ---- C. 贯通画幅边缘的 4 车道区域高速公路 + 苜蓿叶互通立交 + 城市迎宾拱门 ----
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

    const asphaltCol = isBlueprint ? '#8DAAD0' : isOverlay ? '#273449' : lerpColor('#343D4B', '#18212E', night * 0.7);
    const shoulderCol = isBlueprint ? '#B8D0EC' : isOverlay ? '#3B4A62' : lerpColor('#94A3B8', '#334155', night * 0.65);
    const medianCol = isBlueprint ? '#E2EEF9' : isOverlay ? '#64748B' : '#F59E0B';

    drawRoadRibbon(hwStart, hwEnd, 24 * s, shoulderCol);
    drawRoadRibbon(hwStart, hwEnd, 20 * s, asphaltCol);

    ctx.save();
    drawRoadRibbon(hwStart, hwEnd, 1.5 * s, medianCol);
    const laneA1 = pt(-1.52, -26);
    const laneA2 = pt(-1.52, 28);
    const laneB1 = pt(-1.98, -26);
    const laneB2 = pt(-1.98, 28);
    ctx.setLineDash([6 * s, 6 * s]);
    drawRoadRibbon(laneA1, laneA2, 1.1 * s, isOverlay && !isBlueprint ? 'rgba(148,163,184,0.35)' : 'rgba(255,255,255,0.68)');
    drawRoadRibbon(laneB1, laneB2, 1.1 * s, isOverlay && !isBlueprint ? 'rgba(148,163,184,0.35)' : 'rgba(255,255,255,0.68)');
    ctx.restore();

    // 苜蓿叶互通立交与贯通西侧远方的高架支线
    const icCenter = pt(-1.75, hwRow);
    const rampEntry = pt(-0.36, hwRow);
    const rampLeft = pt(-20, hwRow);

    ctx.save();
    ctx.strokeStyle = asphaltCol;
    ctx.lineWidth = 7.5 * s;
    ctx.beginPath();
    ctx.ellipse(icCenter[0] - 11 * s, icCenter[1] - 12 * s, 14 * s, 7.5 * s, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(icCenter[0] + 11 * s, icCenter[1] + 11 * s, 14 * s, 7.5 * s, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawRoadRibbon(rampLeft, rampEntry, 15 * s, shoulderCol);
    drawRoadRibbon(rampLeft, rampEntry, 12 * s, asphaltCol);
    ctx.save();
    ctx.setLineDash([4 * s, 4 * s]);
    drawRoadRibbon(rampLeft, rampEntry, 1.2 * s, isOverlay && !isBlueprint ? '#94A3B8' : '#FDE68A');
    ctx.restore();

    // 城市入城标志蓝白拱门与收费广场
    const gate = pt(-0.56, hwRow);
    ctx.fillStyle = isBlueprint ? '#60A5FA' : isOverlay ? '#334155' : '#0284C7';
    ctx.beginPath();
    ctx.ellipse(gate[0], gate[1] - 9 * s, 14 * s, 7 * s, 0.45, Math.PI, 0);
    ctx.lineWidth = 4.6 * s;
    ctx.strokeStyle = isBlueprint ? '#E0F2FE' : isOverlay ? '#64748B' : '#38BDF8';
    ctx.stroke();
    ctx.fillStyle = isBlueprint ? '#3B82F6' : isOverlay ? '#1E293B' : '#0369A1';
    ctx.fillRect(gate[0] - 13 * s, gate[1] - 10 * s, 3.4 * s, 11 * s);
    ctx.fillRect(gate[0] + 10 * s, gate[1] - 3 * s, 3.4 * s, 11 * s);

    // ---- D. 外围郁郁葱葱的自然林木与秋日金橡树 ----
    for (const [tx, ty, kind, scaleMul] of SCENIC_TREES) {
      const [sx, sy] = pt(tx, ty);
      const sz = 9.5 * s * scaleMul;
      if (isBlueprint) {
        isoPine(ctx, sx, sy, sz * 0.9, '#88A9CF', '#A7C3E3');
      } else if (isOverlay) {
        isoPine(ctx, sx, sy, sz * 0.85, '#1E293B', '#334155');
      } else if (kind === 'pine') {
        isoPine(ctx, sx, sy, sz, lerpColor('#1B5E2E', '#0F2A1D', night * 0.7), lerpColor('#2D8644', '#18422B', night * 0.7));
      } else if (kind === 'gold') {
        isoTree(ctx, sx, sy, sz * 0.95, lerpColor('#C98A1B', '#543A11', night * 0.7), lerpColor('#F4C44E', '#7E5A1E', night * 0.7));
      } else {
        isoTree(ctx, sx, sy, sz * 0.95, lerpColor('#237338', '#11301C', night * 0.7), lerpColor('#4BA856', '#214D2B', night * 0.7));
      }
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
    ctx.strokeStyle = isBlueprint ? 'rgba(37, 99, 235, 0.5)' : 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  _drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode) {
    isoDiamond(ctx, sx, sy, tw + 0.4, th + 0.4);
    const checker = (tile.x + tile.y) % 2 === 0;
    const isBlueprint = bpMode === 'power' || bpMode === 'water' || bpMode === 'zone';
    const isOverlay = bpMode !== 'normal';

    if (tile.terrain === 'water') {
      const wave = Math.sin(t * 2.2 + tile.x * 0.7 + tile.y * 0.5) * 0.5 + 0.5;
      ctx.fillStyle = isBlueprint
        ? '#9ABBE1'
        : isOverlay
          ? '#0F2942'
          : lerpColor(wave > 0.5 ? '#1EB8D1' : '#129EC0', '#0D2F4A', night * 0.8);
      ctx.fill();
      if (!isOverlay && wave > 0.68) {
        ctx.strokeStyle = 'rgba(224,242,254,0.52)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(sx - tw * 0.25, sy);
        ctx.lineTo(sx + tw * 0.22, sy - th * 0.14);
        ctx.stroke();
      }
      return;
    }

    if (isBlueprint) {
      ctx.fillStyle = checker ? '#D8E7F7' : '#D0E2F5';
      ctx.fill();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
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

    // 自然有机草坪/黄金沙滩/森林缓坡（极柔微纹理，彻底消除生硬棋盘格！）
    let baseCol = checker ? '#67AD4D' : '#61A648';
    if (tile.terrain === 'sand') baseCol = checker ? '#F1DC9E' : '#EAD28E';
    else if (tile.terrain === 'hill') baseCol = checker ? '#4F943E' : '#498A39';

    ctx.fillStyle = lerpColor(baseCol, '#1D3834', night * 0.68);
    ctx.fill();

    // 极淡地块分隔线，保持空间可读性又不破坏自然质感
    ctx.strokeStyle = night > 0.4 ? 'rgba(148,163,184,0.08)' : 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 0.55;
    ctx.stroke();

    // 空草地上零星点缀野花与青草细节
    if (!tile.building && tile.terrain === 'grass' && (tile.x * 13 + tile.y * 7) % 5 === 0) {
      ctx.fillStyle = night > 0.4 ? 'rgba(134,239,172,0.18)' : 'rgba(254, 249, 195, 0.45)';
      ctx.fillRect(sx - 4, sy - 1, 2, 2);
      ctx.fillRect(sx + 5, sy + 2, 1.8, 1.8);
    }
  }

  _drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, mode) {
    let col = null;
    let stroke = null;
    const b = tile.building;
    const idx = tile.idx;

    if (mode === 'zone') {
      // 建筑蓝图模式：亮显所有临路可建地块虚线框
      if (!b && eng.isAdjacentToRoad(tile.x, tile.y)) {
        isoDiamond(ctx, sx, sy, tw * 0.9, th * 0.9);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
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
        col = 'rgba(250, 204, 21, 0.55)';
        stroke = '#EAB308';
      } else if (b && !b.powered) {
        col = 'rgba(239, 68, 68, 0.55)';
        stroke = '#EF4444';
      } else if (b && !FACILITY_MAP[b.id].isRoad) {
        col = 'rgba(253, 224, 71, 0.28)';
        stroke = '#FACC15';
      } else if (!b && eng.isAdjacentToRoad(tile.x, tile.y)) {
        col = 'rgba(59, 130, 246, 0.08)';
        stroke = 'rgba(59, 130, 246, 0.35)';
      }
    } else if (mode === 'water') {
      if (b && FACILITY_MAP[b.id].waterGen) {
        col = 'rgba(14, 165, 233, 0.55)';
        stroke = '#0284C7';
      } else if (b && !b.watered) {
        col = 'rgba(249, 115, 22, 0.58)';
        stroke = '#EA580C';
      } else if (b && !FACILITY_MAP[b.id].isRoad) {
        col = 'rgba(56, 189, 248, 0.28)';
        stroke = '#0EA5E9';
      } else if (!b && eng.isAdjacentToRoad(tile.x, tile.y)) {
        col = 'rgba(14, 165, 233, 0.08)';
        stroke = 'rgba(14, 165, 233, 0.35)';
      }
    } else if (mode === 'services') {
      const cov =
        eng.fields.fire[idx] +
        eng.fields.police[idx] +
        eng.fields.health[idx] +
        eng.fields.edu[idx] +
        eng.fields.park[idx];
      if (cov >= 2.2) {
        col = 'rgba(34, 197, 94, 0.72)';
        stroke = '#86EFAC';
      } else if (cov >= 0.9) {
        col = 'rgba(56, 189, 248, 0.64)';
        stroke = '#7DD3FC';
      } else if (cov > 0.15) {
        col = 'rgba(250, 204, 21, 0.6)';
        stroke = '#FDE047';
      } else {
        col = 'rgba(239, 68, 68, 0.5)';
        stroke = '#FCA5A5';
      }
    } else if (mode === 'happiness') {
      const h = eng.fields.happiness[idx];
      if (h >= 80) {
        col = 'rgba(34, 197, 94, 0.74)';
        stroke = '#86EFAC';
      } else if (h >= 65) {
        col = 'rgba(132, 204, 22, 0.64)';
        stroke = '#BEF264';
      } else if (h >= 50) {
        col = 'rgba(250, 204, 21, 0.62)';
        stroke = '#FDE047';
      } else {
        col = 'rgba(239, 68, 68, 0.72)';
        stroke = '#FCA5A5';
      }
    }
    if (!col) return;
    isoDiamond(ctx, sx, sy, tw * 0.94, th * 0.94);
    ctx.fillStyle = col;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // 沿道路绘制流动的黄色电网线 / 青色供水管道（SimCity BuildIt 标志性清晰反馈）
  _drawUtilityRoadLines(ctx, eng, vfx, cam, H, bpMode, t) {
    const activeKinds = [];
    if (bpMode === 'power') activeKinds.push({ kind: 'power', alpha: 0.92, col: '#FACC15', glow: '#FEF08A' });
    if (bpMode === 'water') activeKinds.push({ kind: 'water', alpha: 0.92, col: '#0284C7', glow: '#7DD3FC' });
    for (const np of vfx.networkPulses) {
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
    for (const item of activeKinds) {
      const hasSupply = item.kind === 'power' ? eng.stats.powerSupply > 0 : eng.stats.waterSupply > 0;
      ctx.save();
      ctx.globalAlpha = item.alpha;

      for (const tile of eng.grid) {
        if (!tile.building) continue;
        const def = FACILITY_MAP[tile.building.id];
        const [sx, sy] = this.gridToScreen(tile.x, tile.y, cam, H);

        if (def.isRoad) {
          // 沿道路连接相邻道路的亮色管线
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
            ctx.lineWidth = Math.max(2.6, 3.6 * s);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(nx, ny);
            ctx.stroke();

            if (hasSupply) {
              // 沿管道流动的能量光点
              const flow = (t * 1.9 + tile.x * 0.35 + tile.y * 0.25) % 1;
              const fx = sx + (nx - sx) * flow;
              const fy = sy + (ny - sy) * flow;
              ctx.fillStyle = item.glow;
              ctx.beginPath();
              ctx.arc(fx, fy, Math.max(1.8, 2.3 * s), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (
          (item.kind === 'power' && (def.powerGen || tile.building.powered)) ||
          (item.kind === 'water' && (def.waterGen || tile.building.watered))
        ) {
          // 建筑底座连入管网圆点
          ctx.fillStyle = item.col;
          ctx.beginPath();
          ctx.ellipse(sx, sy + 2 * s, 5.5 * s, 2.8 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = item.glow;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  _drawSurveyFlag(ctx, gx, gy, cam, H, col) {
    const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
    const s = cam.zoom;
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy - 22 * s);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 22 * s);
    ctx.lineTo(sx + 12 * s, sy - 17 * s);
    ctx.lineTo(sx, sy - 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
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

  // 拖放建筑时的 3D 透明绿/红立方体 + 浮动确认 ✓ / 取消 ✕ 按钮
  _drawPendingPlacement(ctx, game, cam, H, t) {
    const pp = game.pendingPlacement;
    const eng = game.engine;
    const def = FACILITY_MAP[pp.facilityId];
    if (!def) return;
    const check = eng.canBuild(pp.x, pp.y, def.id);
    const [sx, sy] = this.gridToScreen(pp.x, pp.y, cam, H);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;

    if (def.radius) {
      this._drawCoverageRing(ctx, pp.x, pp.y, def.radius, check.ok ? def.color : '#EF4444', cam, H);
    }

    // 3D 半透明体积放置盒（绿=可建，红=冲突）
    const boxH = 26 * cam.zoom;
    const fillTop = check.ok ? 'rgba(52, 211, 153, 0.34)' : 'rgba(248, 113, 113, 0.42)';
    const fillSide = check.ok ? 'rgba(16, 185, 129, 0.24)' : 'rgba(239, 68, 68, 0.32)';
    isoBox(ctx, sx, sy, tw * 0.96, th * 0.96, boxH, fillTop, fillSide, fillSide, check.ok ? '#34D399' : '#F87171');

    // 预览实体建筑
    ctx.save();
    ctx.globalAlpha = check.ok ? 0.92 : 0.6;
    this._drawFacility(
      ctx,
      sx,
      sy,
      tw,
      th,
      { id: def.id, level: 1, roadMask: 15, powered: true, watered: true, hasRoad: true, cleanTech: false },
      eng.getNightFactor(),
      t
    );
    ctx.restore();

    // 浮动价格/原因胶囊
    const label = check.ok
      ? `${def.short} -$${check.cost}${check.waterfrontBonus ? ' (+45💧)' : ''}`
      : check.reason;
    ctx.font = `700 11px ${FONT}`;
    const pw = Math.min(204, ctx.measureText(label).width + 18);
    const py = sy - boxH - th - 14;
    roundRect(ctx, sx - pw / 2, py - 11, pw, 22, 11);
    ctx.fillStyle = check.ok ? 'rgba(6, 78, 59, 0.94)' : 'rgba(127, 29, 29, 0.94)';
    ctx.fill();
    ctx.strokeStyle = check.ok ? '#34D399' : '#F87171';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, sx, py);

    // 释放手指后弹出光泽绿色 ✓ / 红色 ✕ 确认按钮（左右并排置于地块正下方，绝不遮挡邻近建筑屋顶）
    if (!pp.dragging) {
      const btnR = 19;
      const btnY = Math.max(TOP_HUD_H + 34, Math.min(H - DOCK_H - 30, sy + th + 24));
      const okX = Math.max(30, Math.min(LOGICAL_W - 82, sx - 26));
      const noX = Math.min(LOGICAL_W - 30, okX + 52);

      if (check.ok) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.arc(okX, btnY + 3, btnR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.arc(okX, btnY, btnR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 20px ${FONT}`;
        ctx.fillText('✓', okX, btnY + 1);
        this._confirmBtnRect = { x: okX, y: btnY };
        this._addBtn(okX - btnR, btnY - btnR, btnR * 2, btnR * 2, '确认建造', () => game.confirmPendingPlacement());
      }

      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.arc(noX, btnY + 3, btnR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(noX, btnY, btnR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 18px ${FONT}`;
      ctx.fillText('✕', noX, btnY + 1);
      this._addBtn(noX - btnR, btnY - btnR, btnR * 2, btnR * 2, '取消建造', () => game.cancelPendingPlacement());
    }
  }

  _drawPlacementPreview(ctx, game, cam, H, t) {
    const { x, y } = game.hoverTile;
    const eng = game.engine;
    const def = FACILITY_MAP[game.selectedFacility];
    if (!def) return;
    const check = eng.canBuild(x, y, def.id);
    const [sx, sy] = this.gridToScreen(x, y, cam, H);
    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;

    if (def.radius) {
      this._drawCoverageRing(ctx, x, y, def.radius, check.ok ? def.color : '#EF4444', cam, H);
    }

    isoDiamond(ctx, sx, sy, tw * 0.98, th * 0.98);
    ctx.fillStyle = check.ok ? 'rgba(16, 185, 129, 0.34)' : 'rgba(239, 68, 68, 0.38)';
    ctx.fill();
    ctx.strokeStyle = check.ok ? '#34D399' : '#F87171';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (check.ok) {
      ctx.save();
      ctx.globalAlpha = 0.82;
      this._drawFacility(
        ctx,
        sx,
        sy,
        tw,
        th,
        { id: def.id, level: 1, roadMask: 15, powered: true, watered: true, hasRoad: true, cleanTech: false },
        eng.getNightFactor(),
        t
      );
      ctx.restore();
    }

    const label = check.ok
      ? `${def.short} -$${check.cost}${check.waterfrontBonus ? ' (+45💧)' : ''}`
      : check.reason;
    ctx.font = `700 11px ${FONT}`;
    const pw = Math.min(204, ctx.measureText(label).width + 18);
    const py = sy - th - 26;
    roundRect(ctx, sx - pw / 2, py - 12, pw, 22, 11);
    ctx.fillStyle = check.ok ? 'rgba(6, 78, 59, 0.94)' : 'rgba(127, 29, 29, 0.94)';
    ctx.fill();
    ctx.strokeStyle = check.ok ? '#34D399' : '#F87171';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, sx, py - 1);
  }

  _drawTrafficAndWalkers(ctx, eng, cam, H, night) {
    const s = cam.zoom;
    // 区域高速来往车辆
    for (const hw of eng.highwayCars || []) {
      const [sx, sy] = this.gridToScreen(hw.lane, hw.pos, cam, H);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(sx + 1 * s, sy + 1.5 * s, 3.6 * s, 2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hw.color;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 0.5 * s, 3.4 * s, 1.9 * s, -0.42, 0, Math.PI * 2);
      ctx.fill();
      if (night > 0.3) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(sx + hw.dir * 2.5 * s, sy - hw.dir * 1.2 * s, 1.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 市内道路车流与公交
    for (const c of eng.cars) {
      const [sx, sy] = this.gridToScreen(c.x, c.y, cam, H);
      const r = c.isBus ? 4.4 * s : 3.2 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(sx + 1 * s, sy + 1.6 * s, r, r * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.isBus ? '#FACC15' : c.color;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 0.8 * s, r, r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(sx - r * 0.3, sy - 1.8 * s, r * 0.6, r * 0.32);
      if (night > 0.3) {
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(sx + r * 0.7, sy - 0.4 * s, 1.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 公园与街区行人
    for (const w of eng.walkers) {
      const [sx, sy] = this.gridToScreen(w.x, w.y, cam, H);
      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.arc(sx, sy - 2.6 * s, 1.9 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(sx, sy - 5.1 * s, 1.25 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawStatusWarnings(ctx, eng, cam, H, t) {
    const bob = Math.sin(t * 5) * 2.5;
    for (const tile of eng.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      if (def.isRoad) continue;
      let kind = null;
      let bg = '#EF4444';
      if (def.needsRoad && !b.hasRoad) {
        kind = 'road';
        bg = '#F59E0B';
      } else if (!b.powered) {
        kind = 'power';
        bg = '#EF4444';
      } else if (!b.watered) {
        kind = 'water';
        bg = '#0284C7';
      }
      if (!kind) continue;
      const [sx, sy] = this.gridToScreen(tile.x, tile.y, cam, H);
      const wy = sy - 30 * cam.zoom + bob;

      // 柔和投影 + 高对比度纯白矢量警示图标（杜绝灰暗模糊 emoji）
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.arc(sx, wy + 2, 10.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(sx, wy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FFFFFF';
      if (kind === 'power') {
        ctx.beginPath();
        ctx.moveTo(sx + 1, wy - 5.5);
        ctx.lineTo(sx - 3.8, wy + 0.6);
        ctx.lineTo(sx - 0.3, wy + 0.6);
        ctx.lineTo(sx - 1.4, wy + 5.6);
        ctx.lineTo(sx + 3.8, wy - 0.8);
        ctx.lineTo(sx + 0.4, wy - 0.8);
        ctx.closePath();
        ctx.fill();
      } else if (kind === 'water') {
        ctx.beginPath();
        ctx.moveTo(sx, wy - 5.5);
        ctx.quadraticCurveTo(sx + 4.8, wy + 0.5, sx, wy + 5);
        ctx.quadraticCurveTo(sx - 4.8, wy + 0.5, sx, wy - 5.5);
        ctx.closePath();
        ctx.fill();
      } else {
        // 无路警示：纯白双向道路符号 + 断路横杠
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sx - 3.8, wy + 4.5);
        ctx.lineTo(sx - 1.5, wy - 4.5);
        ctx.moveTo(sx + 3.8, wy + 4.5);
        ctx.lineTo(sx + 1.5, wy - 4.5);
        ctx.stroke();
        ctx.fillRect(sx - 0.7, wy - 2.5, 1.4, 2.2);
        ctx.fillRect(sx - 0.7, wy + 1.2, 1.4, 2.4);
      }
    }
  }

  _drawVFX(ctx, vfx, cam, H) {
    const s = cam.zoom;

    // 1) 地表扩散冲击光环
    for (const r of vfx.rings) {
      const p = r.t / r.dur;
      const [sx, sy] = this.gridToScreen(r.gx, r.gy, cam, H);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p) * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = (3.2 - p * 2.2) * s;
      ctx.beginPath();
      ctx.ellipse(sx, sy, ISO_TW * s * (0.4 + p * r.maxR), ISO_TH * s * (0.4 + p * r.maxR), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2) 建造/升级金色通天光柱
    for (const bm of vfx.beams) {
      const p = bm.t / bm.dur;
      const [sx, sy] = this.gridToScreen(bm.gx, bm.gy, cam, H);
      const beamH = (90 + p * 60) * s;
      const beamW = (18 * (1 - p * 0.72)) * s;
      const g = ctx.createLinearGradient(sx, sy, sx, sy - beamH);
      g.addColorStop(0, bm.color);
      g.addColorStop(0.5, 'rgba(255,255,255,0.65)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.85;
      ctx.fillStyle = g;
      ctx.fillRect(sx - beamW / 2, sy - beamH, beamW, beamH);
      ctx.restore();
    }

    // 3) 粒子与星辉
    for (const p of vfx.particles) {
      const [sx, sy] = this.gridToScreen(p.gx, p.gy, cam, H);
      const a = Math.max(0, 1 - p.t / p.dur);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx + p.ox, sy + p.oy, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4) 浮动收益/人口气泡文字
    for (const pop of vfx.popups) {
      const [sx, sy] = this.gridToScreen(pop.gx, pop.gy, cam, H);
      const a = Math.max(0, 1 - Math.max(0, (pop.t - 0.55) / (pop.dur - 0.55)));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.font = `900 ${pop.size}px ${FONT}`;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.lineWidth = 3.6;
      ctx.strokeText(pop.text, sx + pop.ox, sy + pop.oy);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, sx + pop.ox, sy + pop.oy);
      ctx.restore();
    }
  }

  _drawCoastalBirdsAndClouds(ctx, vfx, night) {
    // 淡雅阳光高空云影
    for (const c of vfx.clouds) {
      ctx.fillStyle = `rgba(255,255,255,${c.alpha * (1 - night)})`;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.arc(c.x + c.r * 0.65, c.y + 3, c.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
    // 海岸上方展翅滑翔的白鸥
    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = 1.4;
    for (const bd of vfx.birds) {
      const flap = Math.sin(bd.phase) * bd.size * 0.65;
      ctx.beginPath();
      ctx.moveTo(bd.x - bd.size, bd.y - flap);
      ctx.quadraticCurveTo(bd.x - bd.size * 0.4, bd.y - bd.size * 0.45, bd.x, bd.y);
      ctx.quadraticCurveTo(bd.x + bd.size * 0.4, bd.y - bd.size * 0.45, bd.x + bd.size, bd.y - flap);
      ctx.stroke();
    }
  }

  // ============ 2.5D 高精度微缩建筑绘制（覆盖全部 22 项设施） ============

  _drawFacility(ctx, sx, sy, tw, th, b, night, t, isBlueprint = false) {
    const id = b.id;
    const lv = b.level || 1;
    const s = tw / ISO_TW;

    if (id === 'road' || id === 'avenue') {
      this._drawRoad(ctx, sx, sy, tw, th, b.roadMask || 0, id === 'avenue', night, isBlueprint);
      return;
    }

    // 柔和建筑落地阴影 + 精致石材/绿地地基
    isoShadow(ctx, sx, sy + 2 * s, tw * 0.74, th * 0.72, isBlueprint ? 0.1 : 0.2);
    isoDiamond(ctx, sx, sy, tw * 0.9, th * 0.9);
    ctx.fillStyle =
      id === 'park' || id === 'central_park'
        ? lerpColor('#4BA850', '#1E3F2C', night * 0.68)
        : isBlueprint
          ? '#BDD4EE'
          : lerpColor('#D9E1EA', '#334155', night * 0.65);
    ctx.fill();

    switch (id) {
      case 'bus_stop': {
        isoBox(ctx, sx - 2 * s, sy + 2 * s, tw * 0.58, th * 0.46, 10 * s, '#7DD3FC', '#0284C7', '#0369A1');
        isoBox(ctx, sx + 5.5 * s, sy + 3 * s, tw * 0.28, th * 0.24, 6.5 * s, '#FEF08A', '#EAB308', '#CA8A04');
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(sx - 10 * s, sy - 11 * s, 2.6 * s, 8 * s);
        break;
      }

      case 'residential': {
        if (lv === 1) {
          // 双栋花园红顶洋房社区（庭院绿树+温暖屋顶）
          isoBox(ctx, sx - 6.5 * s, sy + 0.5 * s, tw * 0.34, th * 0.34, 10 * s, '#FDBA74', '#FFF7ED', '#E2E8F0');
          ctx.beginPath();
          ctx.moveTo(sx - 6.5 * s, sy - 15 * s);
          ctx.lineTo(sx - 6.5 * s + tw * 0.36, sy - 9 * s);
          ctx.lineTo(sx - 6.5 * s, sy - 4.5 * s);
          ctx.lineTo(sx - 6.5 * s - tw * 0.36, sy - 9 * s);
          ctx.closePath();
          ctx.fillStyle = '#DC2626';
          ctx.fill();

          isoBox(ctx, sx + 6.5 * s, sy + 3.5 * s, tw * 0.34, th * 0.34, 11 * s, '#FDE68A', '#FEF9C3', '#CBD5E1');
          ctx.beginPath();
          ctx.moveTo(sx + 6.5 * s, sy - 13 * s);
          ctx.lineTo(sx + 6.5 * s + tw * 0.36, sy - 7 * s);
          ctx.lineTo(sx + 6.5 * s, sy - 2.5 * s);
          ctx.lineTo(sx + 6.5 * s - tw * 0.36, sy - 7 * s);
          ctx.closePath();
          ctx.fillStyle = '#EA580C';
          ctx.fill();

          isoWindows(ctx, sx + 6.5 * s, sy + 3.5 * s, tw * 0.34, th * 0.34, 10 * s, 1, 2, night);
          isoTree(ctx, sx + 1.5 * s, sy - 4 * s, 4.2 * s);
          isoTree(ctx, sx - 12 * s, sy + 4.5 * s, 3.8 * s);
        } else if (lv === 2) {
          // 现代欧风花园洋楼公寓（挑檐+屋顶花坛）
          isoBox(ctx, sx, sy + 2 * s, tw * 0.64, th * 0.6, 26 * s, '#FDE68A', '#FFFBEB', '#CBD5E1');
          isoBox(ctx, sx, sy - 24 * s, tw * 0.48, th * 0.45, 5 * s, '#34D399', '#10B981', '#059669');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.64, th * 0.6, 25 * s, 3, 3, night);
          isoTree(ctx, sx - 12 * s, sy + 4 * s, 3.8 * s);
        } else {
          // 高端双塔天际豪宅（空中连廊+无边泳池）
          isoBox(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.64, 38 * s, '#F8FAFC', '#E0F2FE', '#94A3B8');
          isoBox(ctx, sx - 2 * s, sy - 36 * s, tw * 0.46, th * 0.44, 16 * s, '#38BDF8', '#CCFBF1', '#0D9488');
          // 屋顶蔚蓝泳池
          isoDiamond(ctx, sx - 2 * s, sy - 52 * s, tw * 0.25, th * 0.23);
          ctx.fillStyle = '#0EA5E9';
          ctx.fill();
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.64, 36 * s, 5, 3, night);
          isoWindows(ctx, sx - 2 * s, sy - 36 * s, tw * 0.46, th * 0.44, 15 * s, 2, 2, night);
        }
        break;
      }

      case 'commercial': {
        if (lv === 1) {
          isoBox(ctx, sx, sy + 2 * s, tw * 0.6, th * 0.56, 16 * s, '#DBEAFE', '#EFF6FF', '#93C5FD');
          // 彩色街角咖啡店遮阳篷
          isoBox(ctx, sx - 2 * s, sy + 4 * s, tw * 0.64, th * 0.25, 4.5 * s, '#FB923C', '#EA580C', '#C2410C');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.6, th * 0.56, 14 * s, 2, 2, night);
        } else if (lv === 2) {
          isoBox(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.62, 30 * s, '#93C5FD', '#3B82F6', '#1D4ED8');
          isoBox(ctx, sx, sy - 28 * s, tw * 0.42, th * 0.38, 7 * s, '#FDE047', '#F59E0B', '#B45309');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.62, 28 * s, 4, 3, night, '#E0F2FE');
        } else {
          // 标志性现代金融中心玻璃摩天大楼（楼顶 H 停机坪 + 天空幕墙反光 + 避雷塔尖）
          isoBox(ctx, sx, sy + 2 * s, tw * 0.7, th * 0.66, 46 * s, '#7DD3FC', '#1D4ED8', '#172554');
          isoBox(ctx, sx + 2 * s, sy - 44 * s, tw * 0.48, th * 0.44, 18 * s, '#E0F2FE', '#38BDF8', '#1E3A8A');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.7, th * 0.66, 44 * s, 6, 3, night, '#BAE6FD');
          isoWindows(ctx, sx + 2 * s, sy - 44 * s, tw * 0.48, th * 0.44, 16 * s, 2, 2, night, '#F0F9FF');
          // 绿色楼顶 H 停机坪
          const hy = sy - 62 * s;
          ctx.fillStyle = '#16A34A';
          ctx.beginPath();
          ctx.ellipse(sx + 2 * s, hy, 7.5 * s, 4 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.1 * s;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.font = `900 ${Math.max(5, Math.round(6.5 * s))}px ${FONT}`;
          ctx.fillText('H', sx + 2 * s, hy + 0.5 * s);
          // 镀金塔尖
          ctx.strokeStyle = '#FDE68A';
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(sx - 6 * s, sy - 58 * s);
          ctx.lineTo(sx - 6 * s, sy - 73 * s);
          ctx.stroke();
        }
        break;
      }

      case 'industrial': {
        if (b.cleanTech || lv === 3) {
          isoBox(ctx, sx, sy + 2 * s, tw * 0.7, th * 0.64, 23 * s, '#7DD3FC', '#F8FAFC', '#CBD5E1');
          isoBox(ctx, sx - 5 * s, sy - 21 * s, tw * 0.34, th * 0.32, 12 * s, '#C4B5FD', '#EDE9FE', '#7C3AED');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.7, th * 0.64, 21 * s, 2, 3, night, '#38BDF8');
        } else {
          const h = lv === 1 ? 15 * s : 22 * s;
          isoBox(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.62, h, '#FBBF24', '#D97706', '#92400E');
          // 双红白烟囱 + 飘散蒸汽
          isoBox(ctx, sx + 8 * s, sy - h + 4 * s, 3.6 * s, 2.2 * s, 14 * s, '#F8FAFC', '#EF4444', '#991B1B');
          isoBox(ctx, sx + 1 * s, sy - h + 2 * s, 3.2 * s, 2 * s, 11 * s, '#F8FAFC', '#64748B', '#475569');
          const puff = (t * 14) % 14;
          ctx.fillStyle = `rgba(241,245,249,${0.55 * (1 - puff / 14)})`;
          ctx.beginPath();
          ctx.arc(sx + 8 * s + puff * 0.3, sy - h - 10 * s - puff * s * 0.7, (2.6 + puff * 0.22) * s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'wind_turbine': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.32, th * 0.3, 4.5 * s, '#F1F5F9', '#94A3B8', '#64748B');
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.2 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy - 36 * s);
        ctx.stroke();
        const hubY = sy - 36 * s;
        ctx.save();
        ctx.translate(sx, hubY);
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2.4 * s;
        for (let i = 0; i < 3; i++) {
          const a = t * 3.2 + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 15 * s, Math.sin(a) * 15 * s);
          ctx.stroke();
        }
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.arc(0, 0, 2.8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'solar_plant': {
        const offs = [
          [-7, -3],
          [7, -3],
          [-7, 4],
          [7, 4],
        ];
        for (const [ox, oy] of offs) {
          isoBox(ctx, sx + ox * s, sy + oy * s, tw * 0.28, th * 0.25, 4.8 * s, '#2563EB', '#1E40AF', '#172554', '#93C5FD');
        }
        ctx.fillStyle = 'rgba(254,240,138,0.72)';
        ctx.fillRect(sx - 9 * s, sy - 8 * s, 4.5 * s, 1.5 * s);
        ctx.fillRect(sx + 5 * s, sy - 1 * s, 4.5 * s, 1.5 * s);
        break;
      }

      case 'power_plant': {
        isoBox(ctx, sx - 2 * s, sy + 2 * s, tw * 0.68, th * 0.6, 19 * s, '#FB923C', '#EA580C', '#9A3412');
        isoBox(ctx, sx - 8 * s, sy - 15 * s, 4.2 * s, 2.6 * s, 17 * s, '#F8FAFC', '#EF4444', '#991B1B');
        isoBox(ctx, sx + 6 * s, sy - 17 * s, 4.2 * s, 2.6 * s, 19 * s, '#F8FAFC', '#EF4444', '#991B1B');
        const p2 = (t * 16) % 16;
        ctx.fillStyle = `rgba(226,232,240,${0.58 * (1 - p2 / 16)})`;
        ctx.beginPath();
        ctx.arc(sx + 6 * s + p2 * 0.3, sy - 36 * s - p2 * 0.6 * s, (3 + p2 * 0.2) * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'water_tower': {
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.7 * s;
        for (const dx of [-6.5, 0, 6.5]) {
          ctx.beginPath();
          ctx.moveTo(sx + dx * s, sy + 2 * s);
          ctx.lineTo(sx + dx * 0.5 * s, sy - 18 * s);
          ctx.stroke();
        }
        // 横撑加强梁
        ctx.beginPath();
        ctx.moveTo(sx - 4.8 * s, sy - 8 * s);
        ctx.lineTo(sx + 4.8 * s, sy - 8 * s);
        ctx.stroke();
        isoBox(ctx, sx, sy - 17 * s, tw * 0.42, th * 0.38, 13 * s, '#BAE6FD', '#0EA5E9', '#0369A1');
        ctx.beginPath();
        ctx.moveTo(sx, sy - 37 * s);
        ctx.lineTo(sx + tw * 0.42, sy - 30 * s);
        ctx.lineTo(sx - tw * 0.42, sy - 30 * s);
        ctx.closePath();
        ctx.fillStyle = '#0284C7';
        ctx.fill();
        break;
      }

      case 'water_pump': {
        isoBox(ctx, sx - 6 * s, sy + 1 * s, tw * 0.42, th * 0.38, 14 * s, '#E0F2FE', '#0284C7', '#0369A1');
        ctx.fillStyle = '#0369A1';
        ctx.beginPath();
        ctx.ellipse(sx + 7 * s, sy + 2 * s, 9.5 * s, 5.2 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.ellipse(sx + 7 * s, sy + 0.8 * s, 7.6 * s, 4 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        // 旋转净水刮臂
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.moveTo(sx + 7 * s, sy + 0.8 * s);
        ctx.lineTo(sx + 7 * s + Math.cos(t * 1.4) * 6.5 * s, sy + 0.8 * s + Math.sin(t * 1.4) * 3.4 * s);
        ctx.stroke();
        break;
      }

      case 'fire_station': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.6, 18 * s, '#FECACA', '#EF4444', '#B91C1C');
        isoBox(ctx, sx - 8 * s, sy - 15 * s, tw * 0.25, th * 0.23, 14 * s, '#FEF2F2', '#DC2626', '#991B1B');
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(sx + 1 * s, sy - 4 * s, 7.5 * s, 7.5 * s);
        ctx.fillStyle = Math.sin(t * 9) > 0 ? '#FEF08A' : '#EF4444';
        ctx.beginPath();
        ctx.arc(sx - 8 * s, sy - 30 * s, 2.7 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'police_station': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.6, 20 * s, '#DBEAFE', '#3B82F6', '#1E3A8A');
        isoBox(ctx, sx, sy - 18 * s, tw * 0.36, th * 0.32, 6.5 * s, '#FACC15', '#2563EB', '#1E3A8A');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.6, 18 * s, 2, 3, night);
        ctx.fillStyle = Math.sin(t * 8) > 0 ? '#38BDF8' : '#EF4444';
        ctx.beginPath();
        ctx.arc(sx, sy - 26 * s, 2.6 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'hospital': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.74, th * 0.68, 28 * s, '#FFFFFF', '#F1F5F9', '#CBD5E1');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.74, th * 0.68, 26 * s, 3, 3, night, '#93C5FD');
        const ry = sy - 26 * s;
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sx - 6.5 * s, ry - 2 * s, 13 * s, 3.8 * s);
        ctx.fillRect(sx - 2 * s, ry - 6.5 * s, 4.2 * s, 12.5 * s);
        break;
      }

      case 'school': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.6, 17 * s, '#FDE68A', '#F59E0B', '#B45309');
        isoBox(ctx, sx, sy - 15 * s, tw * 0.26, th * 0.23, 10 * s, '#FEF3C7', '#D97706', '#92400E');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.6, 15 * s, 2, 3, night);
        break;
      }

      case 'university': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.76, th * 0.7, 23 * s, '#EDE9FE', '#A78BFA', '#6D28D9');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.76, th * 0.7, 22 * s, 3, 3, night);
        ctx.fillStyle = '#7C3AED';
        ctx.beginPath();
        ctx.arc(sx, sy - 23 * s, 10.5 * s, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 1.7 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 33 * s);
        ctx.lineTo(sx, sy - 43 * s);
        ctx.stroke();
        break;
      }

      case 'park': {
        // 樱花与碧池风景公园（呼应视频里的樱花池塘公园，更清新精致）
        ctx.fillStyle = '#22B8CF';
        ctx.beginPath();
        ctx.ellipse(sx + 1 * s, sy + 1 * s, 9 * s, 4.6 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        // 小木桥
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 2.4 * s;
        ctx.beginPath();
        ctx.moveTo(sx - 4 * s, sy + 3 * s);
        ctx.lineTo(sx + 5 * s, sy - 1 * s);
        ctx.stroke();
        isoTree(ctx, sx - 10 * s, sy - 1 * s, 6.2 * s, '#DB2777', '#F9A8D4'); // 樱花树
        isoTree(ctx, sx + 10 * s, sy - 2 * s, 5.6 * s, '#15803D', '#4ADE80');
        isoTree(ctx, sx - 2 * s, sy - 7.5 * s, 5.6 * s, '#E11D48', '#FBCFE8');
        break;
      }

      case 'plaza': {
        isoDiamond(ctx, sx, sy, tw * 0.86, th * 0.86);
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 10.5 * s, 5.3 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        const jet = 7.5 + Math.sin(t * 6) * 2.5;
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy - jet * s);
        ctx.stroke();
        isoTree(ctx, sx - 14 * s, sy + 1 * s, 4.4 * s);
        isoTree(ctx, sx + 14 * s, sy + 1 * s, 4.4 * s);
        break;
      }

      case 'stadium': {
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 2 * s, tw * 0.8, th * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 9.5 * s, tw * 0.78, th * 0.74, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 9 * s, tw * 0.52, th * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        // 球场中线
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 0.9 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 13 * s);
        ctx.lineTo(sx, sy - 5 * s);
        ctx.stroke();
        for (const [lx, ly] of [[-14, -14], [14, -14], [-14, -3], [14, -3]]) {
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1.4 * s;
          ctx.beginPath();
          ctx.moveTo(sx + lx * s, sy + ly * s);
          ctx.lineTo(sx + lx * s, sy + (ly - 10) * s);
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(sx + lx * s, sy + (ly - 11) * s, 2.3 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'city_hall': {
        const h = (21 + (lv - 1) * 7) * s;
        isoBox(ctx, sx, sy + 2 * s, tw * 0.76, th * 0.7, h, '#FEF9C3', '#FFFBEB', '#E2E8F0');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.76, th * 0.7, h - 2 * s, 2 + lv, 3, night, '#60A5FA');
        ctx.fillStyle = '#EAB308';
        ctx.beginPath();
        ctx.arc(sx, sy - h, 11 * s, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy - h - 11 * s);
        ctx.lineTo(sx, sy - h - 23 * s);
        ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sx, sy - h - 23 * s, 8.5 * s, 4.8 * s);
        break;
      }

      case 'tower': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.54, th * 0.5, 11 * s, '#E9D5FF', '#9333EA', '#581C87');
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3.4 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 6 * s);
        ctx.lineTo(sx, sy - 66 * s);
        ctx.stroke();
        ctx.fillStyle = '#C084FC';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 46 * s, 11.5 * s, 5.8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 47 * s, 8.5 * s, 3.2 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = Math.sin(t * 6) > 0 ? '#F43F5E' : '#FDE047';
        ctx.beginPath();
        ctx.arc(sx, sy - 68 * s, 2.9 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'central_park': {
        isoTree(ctx, sx - 13 * s, sy + 1 * s, 5.2 * s, '#15803D', '#4ADE80');
        isoTree(ctx, sx + 13 * s, sy + 1 * s, 5.2 * s, '#15803D', '#86EFAC');
        ctx.fillStyle = 'rgba(167, 243, 208, 0.78)';
        ctx.beginPath();
        ctx.arc(sx, sy - 1 * s, 14.5 * s, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.3 * s;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx, sy - 15.5 * s);
        ctx.lineTo(sx, sy - 1 * s);
        ctx.moveTo(sx - 9.5 * s, sy - 10 * s);
        ctx.lineTo(sx + 9.5 * s, sy - 10 * s);
        ctx.stroke();
        break;
      }

      default: {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.5, th * 0.5, 16 * s, '#94A3B8', '#64748B', '#475569');
      }
    }
  }

  _drawRoad(ctx, sx, sy, tw, th, mask, isAvenue, night, isBlueprint = false) {
    // 浅石材人行道缘石
    isoDiamond(ctx, sx, sy, tw * 0.96, th * 0.96);
    ctx.fillStyle = isBlueprint
      ? '#B4CEE9'
      : lerpColor(isAvenue ? '#CBD5E1' : '#D9E0E8', '#334155', night * 0.72);
    ctx.fill();

    // 柏油主车道
    const roadCol = isBlueprint
      ? '#7FA1C9'
      : lerpColor(isAvenue ? '#263242' : '#384353', '#0F172A', night * 0.65);
    isoDiamond(ctx, sx, sy, tw * 0.54, th * 0.54);
    ctx.fillStyle = roadCol;
    ctx.fill();

    const arms = [
      [1, 0.5, -0.5],
      [2, 0.5, 0.5],
      [4, -0.5, 0.5],
      [8, -0.5, -0.5],
    ];

    ctx.lineCap = 'butt';
    for (const [bit, dx, dy] of arms) {
      if (!(mask & bit)) continue;
      ctx.strokeStyle = roadCol;
      ctx.lineWidth = Math.max(4, tw * 0.4);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dx * tw, sy + dy * th);
      ctx.stroke();

      // 清晰车道标线
      ctx.strokeStyle = isBlueprint ? '#EFF6FF' : isAvenue ? '#34D399' : '#FEF08A';
      ctx.lineWidth = Math.max(1.1, tw * 0.048);
      ctx.setLineDash([3.2, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dx * tw, sy + dy * th);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 十字/丁字路口温馨夜灯与林荫绿树
    const s = tw / ISO_TW;
    if (isAvenue && !isBlueprint) {
      isoTree(ctx, sx, sy - th * 0.58, 3.3 * s, '#15803D', '#4ADE80');
      isoTree(ctx, sx, sy + th * 0.58, 3.3 * s, '#15803D', '#4ADE80');
    }
    if (night > 0.3 && !isBlueprint) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
      ctx.beginPath();
      ctx.arc(sx - tw * 0.42, sy - 4 * s, 2.1 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ============ 3. 轻盈悬浮玻璃态顶部 HUD（彻底解放城市视野） ============

  _renderTopHUD(ctx, game, bpMode) {
    const eng = game.activeEngine;
    const st = eng.stats;
    const tierObj = MAYOR_TIERS[Math.max(0, eng.mayorTier - 1)];

    // 顶部极轻柔和渐变暗角（无厚重实心黑条）
    const topFade = ctx.createLinearGradient(0, 0, 0, TOP_HUD_H + 14);
    topFade.addColorStop(0, 'rgba(10, 22, 38, 0.72)');
    topFade.addColorStop(0.75, 'rgba(10, 22, 38, 0.28)');
    topFade.addColorStop(1, 'rgba(10, 22, 38, 0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, LOGICAL_W, TOP_HUD_H + 14);

    // ---- 左上：圆形市长徽章 + 城市日历 + 表情幸福度 ----
    const crestX = 28;
    const crestY = 30;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.beginPath();
    ctx.arc(crestX, crestY, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tierObj.badgeColor;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // 晋升进度外环
    const nextTier = MAYOR_TIERS[eng.mayorTier];
    const progress = nextTier ? Math.min(1, st.population / Math.max(1, nextTier.popReq)) : 1;
    ctx.beginPath();
    ctx.arc(crestX, crestY, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 13px ${FONT}`;
    ctx.fillText(`Lv.${tierObj.tier}`, crestX, crestY + 0.5);
    this._addBtn(crestX - 22, crestY - 22, 44, 44, '任务', () => {
      if (!game.visitingShowcase) game.openOverlay('quests');
    });

    // 人口胶囊（平滑数字滚动 + maxWidth 严格防溢出）
    roundRect(ctx, 56, 11, 108, 36, 18);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.36)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7DD3FC';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('👥', 65, 29);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${FONT}`;
    ctx.fillText(`${Math.round(game.displayPop).toLocaleString()}`, 85, 23, 72);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 9.5px ${FONT}`;
    const shortCity = eng.cityName.length > 4 ? eng.cityName.slice(0, 4) : eng.cityName;
    ctx.fillText(`${shortCity}·第${eng.day}天`, 85, 38, 74);

    // 资金 + 日净收益胶囊（轻点打开财政法令）
    roundRect(ctx, 170, 11, 156, 36, 18);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.font = `900 15px ${FONT}`;
    ctx.fillText(`$${Math.round(game.displayCash).toLocaleString()}`, 182, 23, 134);
    const net = st.netIncome;
    ctx.fillStyle = net >= 0 ? '#4ADE80' : '#FB7185';
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText(`${net >= 0 ? '+' : ''}$${net}/日 · 税${eng.taxRate}%`, 182, 38, 136);
    if (!game.visitingShowcase) {
      this._addBtn(170, 11, 156, 36, '财政', () => game.openOverlay('policy'));
    }

    // 速度 / 音效 / 菜单紧凑圆角按钮
    const spdLabel = eng.speed === 0 ? '⏸' : `${eng.speed}×`;
    roundRect(ctx, 334, 11, 42, 36, 12);
    ctx.fillStyle = eng.speed === 0 ? 'rgba(220,38,38,0.62)' : 'rgba(14,165,233,0.48)';
    ctx.fill();
    ctx.strokeStyle = eng.speed === 0 ? '#FCA5A5' : '#7DD3FC';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText(spdLabel, 355, 29);
    this._addBtn(334, 11, 42, 36, '速度', () => game.cycleSpeed());

    roundRect(ctx, 382, 11, 40, 36, 12);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.34)';
    ctx.stroke();
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText(game.save.soundOn ? '🔊' : '🔇', 402, 30);
    this._addBtn(382, 11, 40, 36, '音效', () => game.toggleSound());

    roundRect(ctx, 428, 11, 42, 36, 12);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.34)';
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 16px ${FONT}`;
    ctx.fillText('☰', 449, 29);
    if (!game.visitingShowcase) {
      this._addBtn(428, 11, 42, 36, '菜单', () => game.openOverlay('menu'));
    }

    // ---- Row 2 (y: 54..84): 轻巧悬浮状态胶囊（表情幸福度 + 电力 + 供水 + RCI）----
    const happyEmoji = st.happiness >= 75 ? '😊' : st.happiness >= 55 ? '😐' : '😟';
    const happyCol = st.happiness >= 75 ? '#4ADE80' : st.happiness >= 55 ? '#FBBF24' : '#FB7185';
    const microPills = [
      { x: 10, w: 96, text: `${happyEmoji} ${st.happiness}%`, col: happyCol, warn: st.happiness < 55 },
      {
        x: 112,
        w: 116,
        text: `⚡ ${st.powerDemand}/${st.powerSupply}`,
        col: st.powerDemand <= st.powerSupply ? '#FDE047' : '#FCA5A5',
        warn: st.powerDemand > st.powerSupply,
      },
      {
        x: 234,
        w: 116,
        text: `💧 ${st.waterDemand}/${st.waterSupply}`,
        col: st.waterDemand <= st.waterSupply ? '#7DD3FC' : '#FDBA74',
        warn: st.waterDemand > st.waterSupply,
      },
    ];
    for (const p of microPills) {
      roundRect(ctx, p.x, 54, p.w, 28, 14);
      ctx.fillStyle = p.warn ? 'rgba(153, 27, 27, 0.88)' : 'rgba(15, 23, 42, 0.78)';
      ctx.fill();
      ctx.strokeStyle = p.warn ? '#F87171' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = p.col;
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(p.text, p.x + p.w / 2, 68);
    }

    // 迷你 R / C / I 需求胶囊
    roundRect(ctx, 356, 54, 114, 28, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.stroke();
    const rci = [
      ['住', st.demand.R, '#34D399'],
      ['商', st.demand.C, '#60A5FA'],
      ['产', st.demand.I, '#FBBF24'],
    ];
    rci.forEach(([ch, val, col], idx) => {
      const bx = 368 + idx * 32;
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 10px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(ch, bx, 68);
      const barH = 14;
      ctx.fillStyle = '#1E293B';
      roundRect(ctx, bx + 13, 61, 8, barH, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      const fh = Math.max(3, barH * Math.max(0.15, (val + 60) / 160));
      ctx.fillStyle = col;
      roundRect(ctx, bx + 13, 61 + barH - fh, 8, fh, 3);
      ctx.fill();
    });

    // ---- 蓝图水电实时供需大条（与顶部 HUD 口径完全统一：需求/供给，且实时预览待建增产！）----
    if ((bpMode === 'power' || bpMode === 'water') && !game.visitingShowcase) {
      const barY = game.guideline.active && !game.guideline.isIntro ? TOP_HUD_H + 90 : TOP_HUD_H + 10;
      this._renderUtilitySupplyBar(ctx, game, eng, bpMode, barY);
    }
  }

  _renderUtilitySupplyBar(ctx, game, eng, kind, y) {
    const isPow = kind === 'power';
    const supply = isPow ? eng.stats.powerSupply : eng.stats.waterSupply;
    const demand = isPow ? eng.stats.powerDemand : eng.stats.waterDemand;

    // 若正在预览/拖放对应水电设施，实时显示建造后的预期供给增量（超越参考视频！）
    let previewDelta = 0;
    const previewFacId = game.pendingPlacement
      ? game.pendingPlacement.facilityId
      : game.tool === 'build'
        ? game.selectedFacility
        : null;
    const previewPos = game.pendingPlacement || game.hoverTile;
    if (previewFacId && previewPos) {
      const def = FACILITY_MAP[previewFacId];
      const chk = eng.canBuild(previewPos.x, previewPos.y, previewFacId);
      if (def && chk.ok) {
        if (isPow && def.powerGen) previewDelta = def.powerGen;
        if (!isPow && def.waterGen) previewDelta = def.waterGen + (chk.waterfrontBonus ? def.waterfrontBonusGen || 0 : 0);
      }
    }

    const effectiveSupply = supply + previewDelta;
    const ok = effectiveSupply >= demand && effectiveSupply > 0;
    const bw = 296;
    const bx = (LOGICAL_W - bw) / 2;

    roundRect(ctx, bx, y, bw, 50, 14);
    ctx.fillStyle = 'rgba(13, 26, 48, 0.92)';
    ctx.fill();
    ctx.strokeStyle = ok ? (isPow ? '#FACC15' : '#38BDF8') : '#F87171';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText(isPow ? '⚡ 城市电力供给网络' : '💧 城市供水管网系统', bx + bw / 2, y + 15);

    const barX = bx + 16;
    const barW = 224;
    const barY = y + 27;
    roundRect(ctx, barX, barY, barW, 15, 7);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();

    const ratio = demand <= 0 ? (effectiveSupply > 0 ? 1 : 0) : Math.min(1, effectiveSupply / Math.max(1, demand));
    if (ratio > 0) {
      roundRect(ctx, barX, barY, Math.max(14, barW * ratio), 15, 7);
      ctx.fillStyle = ok ? '#22C55E' : '#F97316';
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 10.5px ${FONT}`;
    const label =
      previewDelta > 0
        ? `需求 ${demand} / 供给 ${supply} → ${effectiveSupply} (+${previewDelta})`
        : `需求 ${demand} / 供给 ${supply}`;
    ctx.fillText(label, barX + barW / 2, barY + 7.5, barW - 10);

    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(ok ? '😊' : '😟', barX + barW + 26, barY + 7.5);
  }

  // ============ 4. 地图悬浮操作胶囊（视图、市政、目标、昼夜、观摩、缩放） ============

  _renderMapFloatingControls(ctx, game, H, bpMode) {
    const eng = game.engine;
    const topY = TOP_HUD_H + 8;
    const quests = eng.getQuestStates();
    const claimable = quests.find((q) => q.canClaim);
    const activeQ = claimable || quests.find((q) => !q.claimed);

    // 非新手引导阶段且非水电蓝图供需条展示时：左侧显示当前市长任务胶囊与请愿提醒（彻底避免与中央水电供给条重叠）
    const hideLeftPillsForUtilityBar = bpMode === 'power' || bpMode === 'water';
    if (!game.guideline.active && !hideLeftPillsForUtilityBar) {
      if (activeQ) {
        const text = claimable ? `🎁 领奖：${activeQ.title} +$${activeQ.reward}` : `🎯 ${activeQ.title} · ${activeQ.progressText}`;
        ctx.font = `700 11px ${FONT}`;
        const bw = Math.min(252, ctx.measureText(text).width + 24);
        roundRect(ctx, 10, topY, bw, 32, 16);
        ctx.fillStyle = claimable ? 'rgba(6, 95, 70, 0.94)' : 'rgba(15, 23, 42, 0.84)';
        ctx.fill();
        ctx.strokeStyle = claimable ? '#34D399' : 'rgba(125,211,252,0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillStyle = claimable ? '#A7F3D0' : '#F8FAFC';
        ctx.fillText(text, 21, topY + 16);
        this._addBtn(10, topY, bw, 32, '目标', () => game.openOverlay('quests'));
      }

      if (game.overlayMode !== 'normal') {
        const ov = OVERLAY_MODES.find((o) => o.id === game.overlayMode);
        const legends = {
          power: '黄发电 · 亮通电 · 红缺电',
          water: '蓝水厂 · 青通水 · 橙缺水',
          services: '绿满 · 蓝良 · 黄低 · 红缺',
          happiness: '绿高 · 黄中 · 红低',
        };
        const ovText = `🗺 ${ov.name}：${legends[ov.id] || ''}`;
        ctx.font = `700 11px ${FONT}`;
        const ow = Math.min(266, ctx.measureText(ovText).width + 22);
        const oy = topY + 40;
        roundRect(ctx, 10, oy, ow, 28, 14);
        ctx.fillStyle = 'rgba(15,23,42,0.9)';
        ctx.fill();
        ctx.strokeStyle = ov.color;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillStyle = ov.color;
        ctx.fillText(ovText, 20, oy + 14);
      }

      if (eng.pendingEvent) {
        const py = topY + (game.overlayMode !== 'normal' ? 76 : 42);
        const evText = `🔔 请愿：${eng.pendingEvent.title}`;
        ctx.font = `800 12px ${FONT}`;
        const pw = Math.min(260, ctx.measureText(evText).width + 26);
        roundRect(ctx, 10, py, pw, 34, 17);
        ctx.fillStyle = 'rgba(124, 45, 18, 0.94)';
        ctx.fill();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FEF08A';
        ctx.fillText(evText, 22, py + 17);
        this._addBtn(10, py, pw, 34, '请愿', () => game.openOverlay('event'));
      }
    }

    // 右侧竖排操作胶囊
    const curOv = OVERLAY_MODES.find((o) => o.id === game.overlayMode) || OVERLAY_MODES[0];
    const claimCount = quests.filter((q) => q.canClaim).length;
    const lightIcon = eng.lightingMode === 'day' ? '☀' : eng.lightingMode === 'dusk' ? '🌙' : '🌓';

    const rightBtns = [
      { id: '视图', icon: '🗺', sub: curOv.short, col: bpMode !== 'normal' ? '#FDE047' : curOv.color, fn: () => game.cycleOverlay() },
      { id: '市政', icon: '🏛', sub: '法令', col: '#FBBF24', fn: () => game.openOverlay('policy') },
      { id: '任务', icon: '📋', sub: '目标', col: '#34D399', badge: claimCount, fn: () => game.openOverlay('quests') },
      { id: '昼夜', icon: lightIcon, sub: eng.lightingMode === 'day' ? '晴昼' : eng.lightingMode === 'dusk' ? '暮光' : '自动', col: '#BAE6FD', fn: () => game.cycleLighting() },
    ];

    const rx = LOGICAL_W - 52;
    rightBtns.forEach((b, idx) => {
      const y = topY + idx * 46;
      roundRect(ctx, rx, y, 42, 40, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fill();
      ctx.strokeStyle = `${b.col}77`;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = `600 15px ${FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(b.icon, rx + 21, y + 15);
      ctx.font = `700 9px ${FONT}`;
      ctx.fillStyle = b.col;
      ctx.fillText(b.sub, rx + 21, y + 31);

      if (b.badge > 0) {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(rx + 38, y + 5, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 9px ${FONT}`;
        ctx.fillText(String(b.badge), rx + 38, y + 5.5);
      }

      this._addBtn(rx, y, 42, 40, b.id, b.fn);
    });

    // 右下角缩放按钮
    const zoomBaseY = H - DOCK_H - 114;
    const zoomBtns = [
      { label: '放大', text: '+', fn: () => game.zoomBy(0.14) },
      { label: '缩小', text: '−', fn: () => game.zoomBy(-0.14) },
      { label: '居中', text: '⌖', fn: () => game.resetCamera() },
    ];
    zoomBtns.forEach((zb, idx) => {
      const y = zoomBaseY + idx * 35;
      roundRect(ctx, rx + 4, y, 36, 31, 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `800 16px ${FONT}`;
      ctx.fillText(zb.text, rx + 22, y + 15.5);
      this._addBtn(rx + 4, y, 36, 31, zb.label, zb.fn);
    });
  }

  // ============ 5. 示范大都会观摩模式专属悬浮控件 ============

  _renderShowcaseControls(ctx, game, H) {
    const t = game.vfx.time;
    const topY = TOP_HUD_H + 10;

    // 顾问寄语卡片（宽裕右边距 + 简洁引导）
    roundRect(ctx, 10, topY, 344, 68, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    this._drawAdvisorAvatar(ctx, 40, topY + 34, 24, 'secretary');
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0369A1';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillText('🌆 正在观摩：示范大都会 · 天际湾', 72, topY + 18, 266);
    ctx.fillStyle = '#1E293B';
    ctx.font = `600 11.5px ${FONT}`;
    ctx.fillText('自由拖动或双指缩放漫游天际线，带着新的规划', 72, topY + 38, 266);
    ctx.fillText('灵感，把您的理想之城建设得更加精彩！', 72, topY + 55, 266);

    // 右侧昼夜切换，方便欣赏示范都市夜景
    const rx = LOGICAL_W - 52;
    const eng = game.activeEngine;
    roundRect(ctx, rx, topY, 42, 42, 12);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fill();
    ctx.strokeStyle = '#7DD3FC';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(eng.lightingMode === 'day' ? '☀' : '🌙', rx + 21, topY + 16);
    ctx.font = `700 9px ${FONT}`;
    ctx.fillStyle = '#BAE6FD';
    ctx.fillText(eng.lightingMode === 'day' ? '晴昼' : '夜景', rx + 21, topY + 33);
    this._addBtn(rx, topY, 42, 42, '昼夜', () => game.cycleLighting());

    // 右下角醒目蓝色「↩ 返回我的城市」圆形按钮 + 脉动光圈
    const bx = LOGICAL_W - 96;
    const by = H - 72;
    const pulse = 1 + Math.sin(t * 5) * 0.08;
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 3;
    roundRect(ctx, bx - 4 * pulse, by - 4 * pulse, 168 + 8 * pulse, 48 + 8 * pulse, 26);
    ctx.stroke();
    ctx.restore();

    roundRect(ctx, bx - 84, by, 164, 46, 23);
    const g = ctx.createLinearGradient(bx - 84, by, bx + 80, by + 46);
    g.addColorStop(0, '#0EA5E9');
    g.addColorStop(1, '#2563EB');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${FONT}`;
    ctx.fillText('↩ 返回我的城市', bx - 2, by + 23);
    this._addBtn(bx - 84, by, 164, 46, '返回城市', () => game.exitShowcase());
  }

  // ============ 6. 底部精致浮层建造栏与地块检视器 ============

  _renderBottomDock(ctx, game, H) {
    const dockY = H - DOCK_H;
    // 顶部微光玻璃渐变底板
    const dGrad = ctx.createLinearGradient(0, dockY, 0, H);
    dGrad.addColorStop(0, 'rgba(13, 24, 42, 0.93)');
    dGrad.addColorStop(1, 'rgba(9, 17, 32, 0.97)');
    ctx.fillStyle = dGrad;
    roundRect(ctx, 0, dockY, LOGICAL_W, DOCK_H + 14, 16);
    ctx.fill();
    ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.fillRect(16, dockY, LOGICAL_W - 32, 1.5);

    const tabs = [
      ...CATEGORIES.map((c) => ({ id: c.id, name: c.name, color: c.color, isTool: false })),
      { id: 'inspect', name: '检视', color: '#38BDF8', isTool: true },
      { id: 'bulldoze', name: '拆除', color: '#EF4444', isTool: true },
    ];
    const tabGap = 4;
    const tabW = (LOGICAL_W - 16 - tabGap * (tabs.length - 1)) / tabs.length;
    const tabY = dockY + 8;

    tabs.forEach((tb, idx) => {
      const x = 8 + idx * (tabW + tabGap);
      const active = tb.isTool
        ? game.tool === tb.id
        : game.tool === 'build' && game.activeCategory === tb.id;

      roundRect(ctx, x, tabY, tabW, 32, 10);
      ctx.fillStyle = active ? tb.color : 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.strokeStyle = active ? '#FFFFFF' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = active ? 1.4 : 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#FFFFFF' : '#CBD5E1';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(tb.name, x + tabW / 2, tabY + 16);

      if (!tb.isTool) {
        this._dockRects[`cat:${tb.id}`] = { x, y: tabY, w: tabW, h: 32 };
      }

      this._addBtn(x, tabY, tabW, 32, tb.isTool ? `工具:${tb.name}` : `分类:${tb.name}`, () => {
        if (tb.isTool) game.selectTool(tb.id);
        else game.selectCategory(tb.id);
      });
    });

    const stripY = dockY + 46;
    const stripH = 98;

    if (game.tool === 'inspect') {
      this._renderInspectorStrip(ctx, game, stripY, stripH);
      return;
    }
    if (game.tool === 'bulldoze') {
      roundRect(ctx, 10, stripY, LOGICAL_W - 20, stripH, 13);
      ctx.fillStyle = 'rgba(69, 10, 10, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FECACA';
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText('🚜 拆除模式已开启', LOGICAL_W / 2, stripY + 30);
      ctx.fillStyle = '#FCA5A5';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText('轻点任意已建建筑拆除并返还 50% 成本（市政厅不可拆除）', LOGICAL_W / 2, stripY + 56);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 11px ${FONT}`;
      ctx.fillText('点击上方任意分类切换回建造 · 双指可缩放视角', LOGICAL_W / 2, stripY + 78);
      return;
    }

    const list = FACILITIES.filter((f) => f.cat === game.activeCategory);
    const gap = 6;
    const cardW = (LOGICAL_W - 20 - gap * (list.length - 1)) / list.length;
    const eng = game.engine;

    list.forEach((fac, idx) => {
      const x = 10 + idx * (cardW + gap);
      const selected = game.selectedFacility === fac.id;
      const locked = fac.tier > eng.mayorTier;
      const uniqueBuilt = fac.unique && (eng.stats.counts[fac.id] || 0) >= 1;
      const affordable = eng.cash >= fac.cost;

      roundRect(ctx, x, stripY, cardW, stripH, 12);
      ctx.fillStyle = selected
        ? 'rgba(14, 165, 233, 0.28)'
        : locked
          ? 'rgba(15, 23, 42, 0.72)'
          : 'rgba(30, 41, 59, 0.88)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#7DD3FC' : locked ? 'rgba(100,116,139,0.28)' : 'rgba(148,163,184,0.26)';
      ctx.lineWidth = selected ? 2 : 1;
      ctx.stroke();

      ctx.save();
      if (locked) ctx.globalAlpha = 0.45;
      const iconScale = list.length >= 5 ? 0.48 : 0.56;
      this._drawFacility(
        ctx,
        x + cardW / 2,
        stripY + 37,
        ISO_TW * iconScale,
        ISO_TH * iconScale,
        { id: fac.id, level: 1, roadMask: 10, powered: true, watered: true, hasRoad: true, cleanTech: false },
        0,
        game.vfx.time
      );
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = locked ? '#94A3B8' : '#F8FAFC';
      ctx.font = `800 ${list.length >= 5 ? 11 : 12}px ${FONT}`;
      ctx.fillText(fac.short, x + cardW / 2, stripY + 60);

      if (locked) {
        ctx.fillStyle = '#F59E0B';
        ctx.font = `700 10px ${FONT}`;
        ctx.fillText(`🔒Lv.${fac.tier}解锁`, x + cardW / 2, stripY + 75);
      } else if (uniqueBuilt) {
        ctx.fillStyle = '#34D399';
        ctx.font = `700 10px ${FONT}`;
        ctx.fillText('✓ 已建成', x + cardW / 2, stripY + 75);
      } else {
        ctx.fillStyle = affordable ? '#FDE047' : '#F87171';
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(`$${fac.cost}`, x + cardW / 2, stripY + 75);
      }

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 9.5px ${FONT}`;
      ctx.fillText(fac.tag, x + cardW / 2, stripY + 89, cardW - 8);

      this._dockRects[`fac:${fac.id}`] = { x, y: stripY, w: cardW, h: stripH };
      this._addBtn(
        x,
        stripY,
        cardW,
        stripH,
        `设施:${fac.short}`,
        () => game.selectFacility(fac.id),
        false,
        !locked && !uniqueBuilt && !fac.paintable ? { dragFacilityId: fac.id } : null
      );
    });
  }

  _renderInspectorStrip(ctx, game, stripY, stripH) {
    const eng = game.engine;
    const sel = game.selectedTile;
    const tile = sel ? eng.tileAt(sel.x, sel.y) : null;

    roundRect(ctx, 10, stripY, LOGICAL_W - 20, stripH, 13);
    ctx.fillStyle = 'rgba(24, 36, 56, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (!tile || !tile.building) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 13.5px ${FONT}`;
      ctx.fillText(
        tile
          ? `空地（${tile.terrain === 'water' ? '水域' : tile.terrain === 'sand' ? '沙滩' : tile.terrain === 'hill' ? '缓坡' : '草地'}）`
          : '🔍 检视模式 · 拖动地图漫游，轻点任意建筑查看详情',
        LOGICAL_W / 2,
        stripY + 30
      );
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 11.5px ${FONT}`;
      ctx.fillText(
        `全城岗位 ${eng.stats.jobs} · 收入 $${eng.stats.revenue}/日 · 维护 $${eng.stats.upkeep}/日 · 净收支 ${eng.stats.netIncome >= 0 ? '+' : ''}$${eng.stats.netIncome}`,
        LOGICAL_W / 2,
        stripY + 56
      );
      ctx.fillStyle = '#7DD3FC';
      ctx.font = `600 10.5px ${FONT}`;
      ctx.fillText('提示：点选分类后可单点直建，也可按住设施卡拖到地图微调确认！', LOGICAL_W / 2, stripY + 80);
      return;
    }

    const b = tile.building;
    const def = FACILITY_MAP[b.id];
    const up = eng.getUpgradeInfo(tile.x, tile.y);

    this._drawFacility(ctx, 50, stripY + 58, ISO_TW * 0.62, ISO_TH * 0.62, b, 0, game.vfx.time);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 14.5px ${FONT}`;
    const lvStr = def.zone || b.id === 'city_hall' ? ` Lv.${b.level}` : '';
    ctx.fillText(`${def.name}${lvStr}`, 92, stripY + 20);

    const badges = [
      [b.powered ? '⚡有电' : '⚡缺电', b.powered ? '#4ADE80' : '#F87171'],
      [b.watered ? '💧有水' : '💧缺水', b.watered ? '#38BDF8' : '#FB923C'],
      [b.hasRoad ? '🛣通路' : '🛣无路', b.hasRoad ? '#A7F3D0' : '#FBBF24'],
      [`☺${b.happiness}%`, b.happiness >= 70 ? '#4ADE80' : '#FBBF24'],
    ];
    let bx = 92;
    ctx.font = `700 10px ${FONT}`;
    for (const [txt, col] of badges) {
      const tw = ctx.measureText(txt).width + 10;
      roundRect(ctx, bx, stripY + 34, tw, 19, 6);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.fill();
      ctx.fillStyle = col;
      ctx.fillText(txt, bx + 5, stripY + 43.5);
      bx += tw + 5;
    }

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 11px ${FONT}`;
    let detail = def.desc.slice(0, 22);
    if (def.zone === 'R') detail = `居民 ${Math.round(b.pop)}/${def.popCap[b.level - 1]} · 升级进度 ${Math.round(b.growth)}%`;
    else if (def.zone === 'C' || def.zone === 'I') detail = `岗位 ${Math.round(b.jobs)}/${def.jobsCap[b.level - 1]} · 地价 ${b.landValue} · 污染 ${b.pollution}`;
    else if (def.powerGen) detail = `供电 +${def.powerGen} MW · 维护 $${def.upkeep}/日`;
    else if (def.waterGen) detail = `供水 +${def.waterGen} kL · 维护 $${def.upkeep}/日`;
    else if (def.radius) detail = `覆盖半径 ${def.radius} 格 · 维护 $${def.upkeep}/日`;
    ctx.fillText(detail, 92, stripY + 64, LOGICAL_W - 210);

    const idx = tile.idx;
    const covList = [
      eng.fields.fire[idx] > 0.18 ? '消防✓' : '',
      eng.fields.police[idx] > 0.18 ? '治安✓' : '',
      eng.fields.health[idx] > 0.18 ? '医疗✓' : '',
      eng.fields.edu[idx] > 0.18 ? '教育✓' : '',
      eng.fields.park[idx] > 0.18 ? '绿地✓' : '',
    ].filter(Boolean);
    ctx.fillStyle = covList.length ? '#6EE7B7' : '#CBD5E1';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText(
      covList.length ? `覆盖：${covList.join(' · ')}` : '暂无服务覆盖（可建公园/消防局）',
      92,
      stripY + 83,
      LOGICAL_W - 208
    );

    const btnX = LOGICAL_W - 104;
    if (up.cost) {
      roundRect(ctx, btnX, stripY + 12, 84, 34, 9);
      ctx.fillStyle = up.canUpgrade ? '#10B981' : 'rgba(51,65,85,0.85)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = up.canUpgrade ? '#FFFFFF' : '#94A3B8';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`升级 $${up.cost}`, btnX + 42, stripY + 29);
      this._addBtn(btnX, stripY + 12, 84, 34, '升级建筑', () => game.upgradeSelected(), !up.canUpgrade);
    }

    if (!def.indestructible) {
      const dy = up.cost ? stripY + 52 : stripY + 32;
      roundRect(ctx, btnX, dy, 84, 34, 9);
      ctx.fillStyle = 'rgba(185, 28, 28, 0.9)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEE2E2';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`拆除 +$${Math.round(def.cost * 0.5)}`, btnX + 42, dy + 17);
      this._addBtn(btnX, dy, 84, 34, '拆除当前', () => game.bulldozeSelected());
    }
  }

  // ============ 7. 新手市长引导层（章节开场卡 + 顾问气泡 + 任务进度条 + 动效指引手势） ============

  _renderGuideline(ctx, game, H) {
    const g = game.guideline;
    if (!g.active || !g.currentStep) return;
    const st = g.currentStep;
    const t = game.vfx.time;
    const eng = game.engine;

    // ---- 7A. 章节开场过场卡片「01 · 章节 · 小镇初建」（全屏电影感暗角 + 精致 2.5D 等距微缩建城插画）----
    if (st.id === 'intro') {
      const alpha = g.introTimer < 0.25 ? g.introTimer / 0.25 : g.introTimer > 1.65 ? Math.max(0, (2.0 - g.introTimer) / 0.35) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      // 全屏柔和电影暗角遮罩，避免底部栏孤立过亮
      const vig = ctx.createRadialGradient(LOGICAL_W / 2, H * 0.46, 36, LOGICAL_W / 2, H * 0.46, 460);
      vig.addColorStop(0, 'rgba(9, 19, 34, 0.86)');
      vig.addColorStop(1, 'rgba(9, 19, 34, 0.62)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, LOGICAL_W, H);

      const cy = H * 0.44;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 38px ${FONT}`;
      ctx.fillText(st.chapter, LOGICAL_W / 2, cy - 102);

      const lineGrad = ctx.createLinearGradient(LOGICAL_W / 2 - 130, 0, LOGICAL_W / 2 + 130, 0);
      lineGrad.addColorStop(0, 'rgba(255,255,255,0)');
      lineGrad.addColorStop(0.5, 'rgba(253,224,71,0.9)');
      lineGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(LOGICAL_W / 2 - 130, cy - 72);
      ctx.lineTo(LOGICAL_W / 2 + 130, cy - 72);
      ctx.stroke();

      ctx.fillStyle = '#FDE68A';
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText('章  节', LOGICAL_W / 2, cy - 52);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 24px ${FONT}`;
      ctx.fillText(`—  ${st.chapterTitle}  —`, LOGICAL_W / 2, cy - 22);

      // 精致 2.5D 等距建筑工地微缩画框（使用同源 2.5D 建筑与松林、格构塔吊、朝阳海岸）
      const cardX = LOGICAL_W / 2 - 136;
      const cardY = cy + 8;
      const cardW = 272;
      const cardH = 148;
      roundRect(ctx, cardX, cardY, cardW, cardH, 20);
      ctx.save();
      ctx.clip();

      const skyG = ctx.createLinearGradient(0, cardY, 0, cardY + cardH);
      skyG.addColorStop(0, '#0E4C75');
      skyG.addColorStop(0.45, '#F59E0B');
      skyG.addColorStop(0.7, '#FDE68A');
      skyG.addColorStop(1, '#1E7A56');
      ctx.fillStyle = skyG;
      ctx.fillRect(cardX, cardY, cardW, cardH);

      // 朝阳与海面倒影
      const sunG = ctx.createRadialGradient(cardX + 196, cardY + 52, 6, cardX + 196, cardY + 52, 68);
      sunG.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
      sunG.addColorStop(0.45, 'rgba(253, 224, 71, 0.45)');
      sunG.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(cardX, cardY, cardW, cardH);

      // 远景海岸线与山峦
      ctx.fillStyle = '#0D7AA8';
      ctx.fillRect(cardX, cardY + 98, cardW, 50);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.fillRect(cardX + 174, cardY + 104, 44, 3);
      ctx.fillRect(cardX + 182, cardY + 112, 28, 2);

      // 2.5D 等距建设基地台地
      const dCx = LOGICAL_W / 2 - 12;
      const dCy = cardY + 102;
      isoDiamond(ctx, dCx, dCy, 86, 42);
      ctx.fillStyle = '#5BA145';
      ctx.fill();
      isoDiamond(ctx, dCx + 24, dCy + 8, 28, 14);
      ctx.fillStyle = '#475569';
      ctx.fill();

      // 2.5D 市政洋房、起建中的公寓与翠松
      isoPine(ctx, dCx - 58, dCy - 2, 11);
      isoPine(ctx, dCx - 42, dCy - 14, 9.5);
      isoPine(ctx, dCx + 58, dCy - 4, 10);
      this._drawFacility(ctx, dCx - 24, dCy - 4, 26, 13, { id: 'residential', level: 1 }, 0, t);
      this._drawFacility(ctx, dCx + 12, dCy - 14, 26, 13, { id: 'city_hall', level: 1 }, 0, t);
      this._drawFacility(ctx, dCx + 42, dCy + 6, 22, 11, { id: 'wind_turbine', level: 1 }, 0, t);

      // 精细格构钢架建筑塔吊
      const crX = dCx - 4;
      const crBase = dCy + 14;
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(crX - 3, crBase);
      ctx.lineTo(crX - 2, crBase - 62);
      ctx.moveTo(crX + 3, crBase);
      ctx.lineTo(crX + 2, crBase - 62);
      ctx.moveTo(crX - 22, crBase - 58);
      ctx.lineTo(crX + 54, crBase - 58);
      ctx.moveTo(crX, crBase - 68);
      ctx.lineTo(crX + 46, crBase - 58);
      ctx.moveTo(crX, crBase - 68);
      ctx.lineTo(crX - 18, crBase - 58);
      ctx.stroke();
      // 格构斜撑与吊钩
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 5; i++) {
        const y0 = crBase - 8 - i * 10;
        ctx.beginPath();
        ctx.moveTo(crX - 2.5, y0);
        ctx.lineTo(crX + 2.5, y0 - 8);
        ctx.stroke();
      }
      ctx.strokeStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(crX + 36, crBase - 58);
      ctx.lineTo(crX + 36, crBase - 34);
      ctx.stroke();

      ctx.restore();
      roundRect(ctx, cardX, cardY, cardW, cardH, 20);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText(`欢迎来到 ${eng.cityName} · 轻触屏幕立即开建`, LOGICAL_W / 2, cardY + cardH + 26);
      ctx.restore();
      return;
    }

    // ---- 7B. 顶部左侧市长顾问头像 + 清晰对话气泡 + 「跳过 >>」----
    const cardX = 10;
    const cardY = TOP_HUD_H + 8;
    const cardW = 398;
    const cardH = 74;

    roundRect(ctx, cardX, cardY, cardW, cardH, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    this._drawAdvisorAvatar(ctx, cardX + 34, cardY + 37, 25, st.advisorRole || 'secretary');

    // 步骤胶囊
    ctx.textAlign = 'left';
    const stepNo = Math.max(1, g.stepIndex);
    ctx.fillStyle = '#0284C7';
    ctx.font = `800 10.5px ${FONT}`;
    ctx.fillText(`新手引导 ${stepNo}/6 · ${st.title}`, cardX + 68, cardY + 17);

    // 清晰双行对白（按宽度自动分行）
    const speech = st.speech(eng.cityName);
    const l1 = speech.slice(0, 22);
    const l2 = speech.slice(22);
    ctx.fillStyle = '#0F172A';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(l1, cardX + 68, cardY + 38);
    if (l2) ctx.fillText(l2, cardX + 68, cardY + 56);

    // 右上角「跳过 >>」按钮
    const skipX = cardX + cardW - 68;
    const skipY = cardY + 7;
    roundRect(ctx, skipX, skipY, 58, 22, 11);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText('跳过 >>', skipX + 29, skipY + 11.5);
    this._addBtn(skipX, skipY, 58, 22, '跳过引导', () => game.skipGuideline());

    // ---- 7C. 左下角实时引导任务胶囊（带进度与一键领奖/观摩）----
    const prog = g.getProgress(eng);
    const pillY = H - DOCK_H - 46;

    if (st.id === 'finale') {
      // 双大按钮：领 $500 嘉奖 + 观摩示范大都会
      roundRect(ctx, 10, pillY, 178, 38, 19);
      const gr = ctx.createLinearGradient(10, pillY, 188, pillY + 38);
      gr.addColorStop(0, '#10B981');
      gr.addColorStop(1, '#059669');
      ctx.fillStyle = gr;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12.5px ${FONT}`;
      ctx.fillText(`🎁 领取 $${GUIDELINE_REWARD} 嘉奖`, 99, pillY + 19);
      this._addBtn(10, pillY, 178, 38, '领取引导奖励', () => game.claimGuidelineReward());

      roundRect(ctx, 196, pillY, 172, 38, 19);
      const gv = ctx.createLinearGradient(196, pillY, 368, pillY + 38);
      gv.addColorStop(0, '#0EA5E9');
      gv.addColorStop(1, '#2563EB');
      ctx.fillStyle = gv;
      ctx.fill();
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 12.5px ${FONT}`;
      ctx.fillText('🌆 观摩示范大都市', 282, pillY + 19);
      this._addBtn(196, pillY, 172, 38, '观摩示范大都市', () => game.enterShowcase());

      this._drawPointerHand(ctx, g.visitedShowcase ? 100 : 282, pillY - 6, t);
      return;
    }

    const taskText = `📋 ${st.shortTask} (${prog.cur}/${prog.target})`;
    ctx.font = `800 12px ${FONT}`;
    const pw = Math.min(310, ctx.measureText(taskText).width + 32);
    roundRect(ctx, 10, pillY, pw, 36, 18);
    ctx.fillStyle = 'rgba(15, 29, 52, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(taskText, 24, pillY + 18);
    this._addBtn(10, pillY, pw, 36, '引导任务', () => game.focusGuidelineAction());

    // ---- 7D. 动效指引小手（待确认 ✓ 按钮优先，其次分类 / 设施卡 / 地图推荐地块）----
    if (game.pendingPlacement && !game.pendingPlacement.dragging && this._confirmBtnRect) {
      this._drawPointerHand(ctx, this._confirmBtnRect.x, this._confirmBtnRect.y + 4, t);
    } else if (st.category && (game.tool !== 'build' || game.activeCategory !== st.category)) {
      const rect = this._dockRects[`cat:${st.category}`];
      if (rect) {
        this._drawSpotlightBox(ctx, rect, t);
        this._drawPointerHand(ctx, rect.x + rect.w / 2, rect.y + 4, t);
      }
    } else if (st.facility && game.selectedFacility !== st.facility) {
      const rect = this._dockRects[`fac:${st.facility}`];
      if (rect) {
        this._drawSpotlightBox(ctx, rect, t);
        this._drawPointerHand(ctx, rect.x + rect.w / 2, rect.y + 18, t);
      }
    } else {
      const targets = g.getTargetTiles(eng);
      if (targets.length) {
        if (st.id === 'road' && targets.length >= 2) {
          // 演示道路拖铺滑动手势
          const p0 = this.gridToScreen(targets[0].x, targets[0].y, game.camera, H);
          const p1 = this.gridToScreen(targets[1].x, targets[1].y, game.camera, H);
          const slide = (Math.sin(t * 2.8 - Math.PI / 2) + 1) * 0.5;
          this._drawPointerHand(ctx, p0[0] + (p1[0] - p0[0]) * slide, p0[1] + (p1[1] - p0[1]) * slide, t);
        } else {
          const p0 = this.gridToScreen(targets[0].x, targets[0].y, game.camera, H);
          this._drawPointerHand(ctx, p0[0], p0[1], t);
        }
      }
    }
  }

  _drawSpotlightBox(ctx, rect, t) {
    const p = 0.5 + 0.5 * Math.sin(t * 6.5);
    ctx.save();
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 11);
    ctx.strokeStyle = `rgba(253, 224, 71, ${0.65 + p * 0.35})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  // 零外部素材矢量拟人指引小手（带暖色柔影与轻快点击弹跳）
  _drawPointerHand(ctx, x, y, t) {
    const bob = Math.sin(t * 6.2) * 5;
    const hx = x + 6;
    const hy = y + 8 + bob;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-0.32);

    // 点击波纹圈
    const rp = (t * 1.6) % 1;
    ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 1 - rp) * 0.9})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-4, -8, 4 + rp * 14, 0, Math.PI * 2);
    ctx.stroke();

    // 手掌与食指矢量轮廓
    ctx.fillStyle = '#FDBA8C';
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -6, -12, 7.5, 18, 3.8);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -9, 2, 18, 15, 6);
    ctx.fill();
    ctx.stroke();
    // 袖口
    roundRect(ctx, -7, 15, 14, 7, 3);
    ctx.fillStyle = '#0EA5E9';
    ctx.fill();
    ctx.restore();
  }

  // 精致矢量市长顾问头像（4种专业角色：市政秘书 / 施工工长 / 电力专家 / 水务工程师）
  _drawAdvisorAvatar(ctx, cx, cy, r, role) {
    ctx.save();
    // 圆形底盘
    const bgCols = {
      secretary: '#0284C7',
      foreman: '#D97706',
      power: '#7C3AED',
      water: '#0D9488',
    };
    ctx.fillStyle = bgCols[role] || '#0284C7';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 剪裁在圆内绘制半身肖像
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    ctx.clip();

    // 衣服/制服
    ctx.fillStyle = role === 'foreman' ? '#EA580C' : role === 'water' ? '#1E40AF' : role === 'power' ? '#0EA5E9' : '#1E293B';
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.95, r * 0.78, Math.PI, 0);
    ctx.fill();

    // 白衬衫领 / 反光背心条
    ctx.fillStyle = role === 'foreman' ? '#FDE047' : '#FFFFFF';
    ctx.fillRect(cx - 4, cy + 8, 8, 14);

    // 头发（后层）
    if (role === 'secretary' || role === 'power') {
      ctx.fillStyle = role === 'power' ? '#1E1B4B' : '#5C2D16';
      ctx.beginPath();
      ctx.arc(cx, cy - 3, 12.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 温暖脸庞与微笑
    ctx.fillStyle = '#FCD3B5';
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 9.2, 0, Math.PI * 2);
    ctx.fill();

    // 双眼与亲切笑容
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(cx - 3.2, cy - 2.5, 1.3, 0, Math.PI * 2);
    ctx.arc(cx + 3.2, cy - 2.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B91C1C';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy + 0.8, 3.2, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // 头顶安全帽（施工工长黄帽 / 水务白帽）或发髻
    if (role === 'foreman' || role === 'water') {
      ctx.fillStyle = role === 'foreman' ? '#FACC15' : '#F8FAFC';
      ctx.beginPath();
      ctx.arc(cx, cy - 7, 9.5, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(cx - 11.5, cy - 8, 23, 2.8);
    } else {
      ctx.fillStyle = role === 'power' ? '#1E1B4B' : '#5C2D16';
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 9.5, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderHudFlyers(ctx, vfx) {
    for (const f of vfx.hudFlyers) {
      if (f.delay > 0) continue;
      const p = Math.min(1, f.t / f.dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const x = f.x0 + (f.x1 - f.x0) * ease;
      const y = f.y0 + (f.y1 - f.y0) * ease - Math.sin(p * Math.PI) * 34;
      ctx.save();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(x, y, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      ctx.textAlign = 'center';
      ctx.font = `900 8px ${FONT}`;
      ctx.fillText('$', x, y + 0.5);
      ctx.restore();
    }
  }

  // 观摩示范大都会时的圆形天际线传送门转场（呼应视频 01:19）
  _renderPortalWipe(ctx, portal, H, t) {
    const p = Math.min(1, portal.t / portal.dur);
    const alpha = portal.phase === 'in' ? p : 1 - p;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0B2F52');
    bg.addColorStop(0.5, '#1D749E');
    bg.addColorStop(1, '#5CD6C4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    // 圆形城市天际线徽章
    const cx = LOGICAL_W / 2;
    const cy = H * 0.46;
    const r = 82 + Math.sin(alpha * Math.PI * 0.5) * 14;
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
    ctx.clip();
    // 简约天际线高楼剪影
    const bars = [
      [-62, 10, 18, 66, '#0284C7'],
      [-40, -14, 22, 90, '#1D4ED8'],
      [-14, -36, 26, 112, '#0EA5E9'],
      [16, -18, 22, 94, '#2563EB'],
      [42, 4, 20, 72, '#38BDF8'],
    ];
    for (const [bx, by, bw, bh, col] of bars) {
      ctx.fillStyle = col;
      ctx.fillRect(cx + bx, cy + by, bw, bh);
    }
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(cx - r, cy + 48, r * 2, 50);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 16px ${FONT}`;
    ctx.fillText('正在前往示范大都会...', cx, cy + r + 34);

    // 闪烁星光
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + t * 1.4;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (r + 24), cy + Math.sin(a) * (r + 24), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ============ 8. 庆典/提示横幅 ============

  _renderBanners(ctx, game) {
    const baseTop = game.guideline.active && !game.guideline.isIntro ? TOP_HUD_H + 92 : TOP_HUD_H + 50;
    game.vfx.banners.forEach((b, i) => {
      const a = b.t < 0.2 ? b.t / 0.2 : b.t > b.dur - 0.35 ? Math.max(0, (b.dur - b.t) / 0.35) : 1;
      const y = baseTop + i * 52;
      ctx.save();
      ctx.globalAlpha = a;
      roundRect(ctx, 74, y, LOGICAL_W - 148, 44, 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fill();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = b.color;
      ctx.font = `800 13.5px ${FONT}`;
      ctx.fillText(b.text, LOGICAL_W / 2, y + (b.sub ? 16 : 22));
      if (b.sub) {
        ctx.fillStyle = '#E2E8F0';
        ctx.font = `600 10.5px ${FONT}`;
        ctx.fillText(b.sub, LOGICAL_W / 2, y + 33);
      }
      ctx.restore();
    });
  }

  // ============ 9. 弹窗：市政财政与法令 ============

  _renderPolicyModal(ctx, game, H) {
    const eng = game.engine;
    const st = eng.stats;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 452;
    const mh = Math.min(620, H - 70);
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
    roundRect(ctx, mx + 16, revY, mw - 32, 92, 12);
    ctx.fillStyle = 'rgba(30,41,59,0.88)';
    ctx.fill();

    const rb = st.revenueBreakdown;
    const ub = st.upkeepBreakdown;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = '#4ADE80';
    ctx.fillText(`日收入 +$${st.revenue}`, mx + 28, revY + 20);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 11px ${FONT}`;
    ctx.fillText(`住宅$${rb.res} · 商业$${rb.com} · 产业$${rb.ind} · 文旅$${rb.tourism} · 拨款$${rb.grant}`, mx + 28, revY + 40);

    ctx.fillStyle = '#FB7185';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(`日支出 -$${st.upkeep}`, mx + 28, revY + 62);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 11px ${FONT}`;
    ctx.fillText(`设施维护$${ub.facilities} · 市政法令$${ub.policies} · 债息$${ub.bonds}`, mx + 28, revY + 80);

    const taxY = revY + 108;
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('市民与企业税率', mx + 18, taxY);

    const tw = (mw - 48) / 3;
    TAX_LEVELS.forEach((tx, idx) => {
      const bx = mx + 16 + idx * (tw + 8);
      const active = eng.taxRate === tx.rate;
      roundRect(ctx, bx, taxY + 14, tw, 48, 10);
      ctx.fillStyle = active ? '#0284C7' : 'rgba(30,41,59,0.9)';
      ctx.fill();
      ctx.strokeStyle = active ? '#7DD3FC' : 'rgba(148,163,184,0.28)';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(tx.label, bx + tw / 2, taxY + 32);
      ctx.fillStyle = active ? '#E0F2FE' : '#94A3B8';
      ctx.font = `600 9.5px ${FONT}`;
      ctx.fillText(tx.desc.slice(0, 9), bx + tw / 2, taxY + 50, tw - 10);
      this._addBtn(bx, taxY + 14, tw, 48, `税率:${tx.rate}%`, () => game.setTaxRate(tx.rate));
    });

    const polY = taxY + 78;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('市政法令（实时生效）', mx + 18, polY);

    POLICIES.forEach((p, idx) => {
      const py = polY + 14 + idx * 54;
      const locked = p.tier > eng.mayorTier;
      const on = !!eng.policies[p.id];
      roundRect(ctx, mx + 16, py, mw - 32, 46, 10);
      ctx.fillStyle = on ? 'rgba(6, 78, 59, 0.72)' : 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.strokeStyle = on ? '#34D399' : 'rgba(148,163,184,0.22)';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = locked ? '#64748B' : '#F8FAFC';
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText(`${p.name}（$${p.upkeep}/日）`, mx + 28, py + 17);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 11px ${FONT}`;
      ctx.fillText(p.desc, mx + 28, py + 34);

      const swX = mx + mw - 88;
      roundRect(ctx, swX, py + 9, 62, 28, 14);
      ctx.fillStyle = locked ? '#334155' : on ? '#10B981' : '#475569';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(locked ? `Lv.${p.tier}` : on ? '已启用' : '启用', swX + 31, py + 23);

      this._addBtn(mx + 16, py, mw - 32, 46, `法令:${p.name}`, () => game.togglePolicy(p.id), locked);
    });

    const bondY = my + mh - 56;
    const canBond = eng.bonds.length < 2;
    roundRect(ctx, mx + 16, bondY, mw - 32, 42, 11);
    ctx.fillStyle = canBond ? 'rgba(180, 83, 9, 0.85)' : 'rgba(51, 65, 85, 0.7)';
    ctx.fill();
    ctx.strokeStyle = canBond ? '#FBBF24' : 'rgba(148,163,184,0.25)';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FEF3C7';
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText(
      canBond
        ? `💰 发行市政建设债券 +$1,500（在贷 ${eng.bonds.length}/2 · 分20日偿还）`
        : `市政建设债券已达上限（2/2 偿还中）`,
      mx + mw / 2,
      bondY + 21
    );
    this._addBtn(mx + 16, bondY, mw - 32, 42, '发行市政债', () => game.issueBond(), !canBond);
  }

  // ============ 10. 弹窗：市长任期晋升与任务 ============

  _renderQuestsModal(ctx, game, H) {
    const eng = game.engine;
    const curTier = MAYOR_TIERS[Math.max(0, eng.mayorTier - 1)];
    const nextTier = MAYOR_TIERS[eng.mayorTier] || null;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 452;
    const mh = Math.min(604, H - 64);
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
    roundRect(ctx, mx + 16, ty, mw - 32, 96, 12);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fill();
    ctx.strokeStyle = `${curTier.badgeColor}88`;
    ctx.stroke();

    ctx.fillStyle = curTier.badgeColor;
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText(`当前头衔：Lv.${curTier.tier} ${curTier.title} (${curTier.en})`, mx + 28, ty + 22);

    if (nextTier) {
      ctx.fillStyle = '#FDE68A';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`下一级 Lv.${nextTier.tier} ${nextTier.title} · 拨款 +$${nextTier.grant.toLocaleString()}`, mx + 28, ty + 45);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(`条件：${nextTier.reqText}`, mx + 28, ty + 66);
      ctx.fillStyle = '#7DD3FC';
      ctx.font = `500 10px ${FONT}`;
      ctx.fillText(`解锁：${nextTier.unlockText.slice(0, 30)}`, mx + 28, ty + 84);
    } else {
      ctx.fillStyle = '#4ADE80';
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText('🏆 已荣膺最高「国际名城」传奇市长！', mx + 28, ty + 48);
      // 金色满级进度勋章条
      const maxBarX = mx + 28;
      const maxBarW = mw - 88;
      roundRect(ctx, maxBarX, ty + 66, maxBarW, 16, 8);
      const maxGrad = ctx.createLinearGradient(maxBarX, 0, maxBarX + maxBarW, 0);
      maxGrad.addColorStop(0, '#F59E0B');
      maxGrad.addColorStop(0.5, '#FDE047');
      maxGrad.addColorStop(1, '#F43F5E');
      ctx.fillStyle = maxGrad;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.font = `900 10px ${FONT}`;
      ctx.fillText('★ MAX · 传奇市长无尽理想大都会 ★', maxBarX + maxBarW / 2, ty + 74.5);
      ctx.textAlign = 'left';
    }

    const quests = eng.getQuestStates();
    const listY = ty + 110;
    const rowH = Math.min(54, Math.floor((mh - 178) / quests.length));

    quests.forEach((q, idx) => {
      const y = listY + idx * rowH;
      roundRect(ctx, mx + 16, y, mw - 32, rowH - 6, 10);
      ctx.fillStyle = q.canClaim
        ? 'rgba(6, 95, 70, 0.78)'
        : q.claimed
          ? 'rgba(15, 23, 42, 0.6)'
          : 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.strokeStyle = q.canClaim ? '#34D399' : 'rgba(148,163,184,0.2)';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = q.claimed ? '#64748B' : '#F8FAFC';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`${q.claimed ? '✓ ' : ''}${q.title} · ${q.desc}`, mx + 26, y + (rowH - 6) * 0.36);

      ctx.fillStyle = q.canClaim ? '#A7F3D0' : '#94A3B8';
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(`进度：${q.progressText}`, mx + 26, y + (rowH - 6) * 0.74);

      const bx = mx + mw - 98;
      roundRect(ctx, bx, y + 7, 74, rowH - 20, 8);
      ctx.fillStyle = q.canClaim ? '#10B981' : q.claimed ? '#1E293B' : '#334155';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = q.canClaim ? '#FFFFFF' : q.claimed ? '#64748B' : '#FDE047';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(q.canClaim ? `领 $${q.reward}` : q.claimed ? '已完成' : `$${q.reward}`, bx + 37, y + (rowH - 6) / 2);

      if (q.canClaim) {
        this._addBtn(mx + 16, y, mw - 32, rowH - 6, `领取:${q.title}`, () => game.claimQuest(q.id));
      }
    });
  }

  // ============ 11. 弹窗：市民请愿决策 ============

  _renderEventModal(ctx, game, H) {
    const ev = game.engine.pendingEvent;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 416;
    const mh = 290;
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
    ctx.fillText('🔔 市民请愿 · 请市长批示', mx + 22, my + 28);
    this._drawCloseBtn(ctx, mx + mw - 46, my + 12, () => game.closeOverlay());
    ctx.textAlign = 'left';

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText(ev.title, mx + 22, my + 60);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 13px ${FONT}`;
    const desc = ev.desc;
    ctx.fillText(desc.slice(0, 24), mx + 22, my + 96);
    if (desc.length > 24) ctx.fillText(desc.slice(24), mx + 22, my + 118);

    roundRect(ctx, mx + 20, my + 150, mw - 40, 50, 12);
    ctx.fillStyle = '#0284C7';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText(ev.choiceA.label, mx + mw / 2, my + 175);
    this._addBtn(mx + 20, my + 150, mw - 40, 50, '批示A', () => game.resolveEvent('A'));

    roundRect(ctx, mx + 20, my + 212, mw - 40, 50, 12);
    ctx.fillStyle = 'rgba(51, 65, 85, 0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(ev.choiceB.label, mx + mw / 2, my + 237);
    this._addBtn(mx + 20, my + 212, mw - 40, 50, '批示B', () => game.resolveEvent('B'));
  }

  // ============ 12. 弹窗：市长菜单（含示范大都会观摩与重温新手引导） ============

  _renderMenuModal(ctx, game, H) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 356;
    const mh = 424;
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
    ctx.font = `800 19px ${FONT}`;
    ctx.fillText('市长办公室菜单', mx + mw / 2, my + 34);
    this._drawCloseBtn(ctx, mx + mw - 46, my + 14, () => game.closeOverlay());

    const items = [
      { label: '继续治理城市', col: '#10B981', fn: () => game.closeOverlay() },
      { label: '🌆 观摩示范大都市', col: '#0EA5E9', fn: () => game.enterShowcase() },
      { label: '🧭 重温新手引导', col: '#6366F1', fn: () => game.restartGuideline() },
      { label: '保存并查看财政法令', col: '#0284C7', fn: () => game.openOverlay('policy') },
      { label: '重建当前地形新城市', col: '#D97706', fn: () => game.startNewCity(game.engine.mapId) },
      { label: '保存并返回首页', col: '#475569', fn: () => game.goHome() },
    ];

    items.forEach((it, idx) => {
      const y = my + 66 + idx * 56;
      roundRect(ctx, mx + 24, y, mw - 48, 44, 12);
      ctx.fillStyle = it.col;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText(it.label, mx + mw / 2, y + 22);
      this._addBtn(mx + 24, y, mw - 48, 44, it.label, it.fn);
    });
  }

  _drawCloseBtn(ctx, x, y, onClick) {
    ctx.save();
    roundRect(ctx, x, y, 32, 32, 9);
    ctx.fillStyle = 'rgba(51, 65, 85, 0.9)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText('✕', x + 16, y + 17);
    ctx.restore();
    this._addBtn(x, y, 32, 32, '关闭', onClick);
  }
}
