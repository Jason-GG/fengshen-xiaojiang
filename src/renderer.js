// 《理想之城 · POCKET MAYOR》2.5D 等距城市渲染器（零外部素材、22 项程序化微缩建筑、数据热力层、车流市民与市长移动端 UI）
import {
  LOGICAL_W,
  TOP_HUD_H,
  DOCK_H,
  GRID_SIZE,
  ISO_TW,
  ISO_TH,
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

  // 左侧面（向阳微暗）
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy - h);
  ctx.lineTo(cx, cy - h + hh);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
  ctx.fillStyle = leftCol;
  ctx.fill();

  // 右侧面（背阴）
  ctx.beginPath();
  ctx.moveTo(cx + hw, cy - h);
  ctx.lineTo(cx, cy - h + hh);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx + hw, cy);
  ctx.closePath();
  ctx.fillStyle = rightCol;
  ctx.fill();

  // 前棱高光丝线
  ctx.beginPath();
  ctx.moveTo(cx, cy - h + hh);
  ctx.lineTo(cx, cy + hh);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

function isoWindows(ctx, cx, cy, hw, hh, h, rows, cols, nightFactor, dayCol = '#BAE6FD') {
  const lit = nightFactor > 0.25;
  for (let r = 0; r < rows; r++) {
    const ry = cy - h + ((r + 0.55) / (rows + 0.45)) * (h - 2);
    for (let c = 0; c < cols; c++) {
      const u = (c + 0.5) / cols;
      // 左侧墙面窗
      const lx = cx - hw + u * hw;
      const ly = ry + u * hh;
      const ww = Math.max(1.4, (hw / cols) * 0.46);
      const wh = Math.max(1.6, (h / (rows + 1.2)) * 0.46);
      ctx.fillStyle = lit && ((r * 3 + c * 7) % 5 !== 0) ? '#FDE68A' : dayCol;
      ctx.fillRect(lx - ww * 0.5, ly - wh * 0.4, ww, wh);
      // 右侧墙面窗
      const rx = cx + hw - u * hw;
      const ry2 = ry + u * hh;
      ctx.fillStyle = lit && ((r * 5 + c * 3) % 4 !== 0) ? '#FCD34D' : 'rgba(186,230,253,0.72)';
      ctx.fillRect(rx - ww * 0.5, ry2 - wh * 0.4, ww, wh);
    }
  }
}

function isoTree(ctx, x, y, s, colA = '#16A34A', colB = '#4ADE80') {
  ctx.fillStyle = 'rgba(15,23,42,0.22)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.18, y + s * 0.12, s * 0.55, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#78350F';
  ctx.fillRect(x - s * 0.12, y - s * 0.5, s * 0.24, s * 0.55);

  ctx.fillStyle = colA;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.85, s * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colB;
  ctx.beginPath();
  ctx.arc(x - s * 0.16, y - s * 1.0, s * 0.34, 0, Math.PI * 2);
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

export class Renderer {
  constructor() {
    this.buttons = [];
  }

  _addBtn(x, y, w, h, label, onClick, disabled = false) {
    this.buttons.push({ x, y, w, h, label, onClick, disabled });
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
    return [
      cx + (gx - gy) * tw,
      cy + (gx + gy - (GRID_SIZE - 1)) * th,
    ];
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
    ctx.textBaseline = 'middle';
    ctx.font = `600 13px ${FONT}`;

    if (game.screen === 'home') {
      this._renderHome(ctx, game, H);
      return;
    }

    this._renderCityScene(ctx, game, H);
    this._renderTopHUD(ctx, game);
    this._renderMapFloatingControls(ctx, game, H);
    this._renderBottomDock(ctx, game, H);
    this._renderBanners(ctx, game);

    if (game.overlay === 'policy') this._renderPolicyModal(ctx, game, H);
    else if (game.overlay === 'quests') this._renderQuestsModal(ctx, game, H);
    else if (game.overlay === 'event' && game.engine.pendingEvent) this._renderEventModal(ctx, game, H);
    else if (game.overlay === 'menu') this._renderMenuModal(ctx, game, H);
  }

  // ============ 1. 首页（实时微缩城市展示 + 地图选择 + 继续/新建） ============

  _renderHome(ctx, game, H) {
    const t = game.vfx.time;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0C2D48');
    sky.addColorStop(0.45, '#145374');
    sky.addColorStop(1, '#0B1F33');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    // 背景太阳光晕与云朵
    const sunGrad = ctx.createRadialGradient(365, 110, 12, 365, 110, 170);
    sunGrad.addColorStop(0, 'rgba(253, 224, 71, 0.32)');
    sunGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.12)');
    sunGrad.addColorStop(1, 'rgba(12, 45, 72, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, LOGICAL_W, 340);

    for (const c of game.vfx.clouds) {
      ctx.fillStyle = `rgba(255,255,255,${c.alpha * 0.7})`;
      ctx.beginPath();
      ctx.arc(c.x, c.y * 0.65, c.r, 0, Math.PI * 2);
      ctx.arc(c.x + c.r * 0.7, c.y * 0.65 + 4, c.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    // 随屏幕高度弹性垂直居中排布，消除高屏底部空洞
    const extraH = Math.max(0, H - 780);
    const padTop = Math.min(54, extraH * 0.16);

    // 中央漂浮 2.5D 微缩示范岛屿（展示城市建设魅力）
    this._renderHomeDiorama(ctx, LOGICAL_W * 0.5, 255 + padTop + Math.min(62, extraH * 0.2), t);

    // 标题区
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7DD3FC';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('2.5D ISOMETRIC CITY BUILDER · 模拟市长', LOGICAL_W / 2, 42 + padTop * 0.45);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 36px ${FONT}`;
    ctx.fillText('理想之城', LOGICAL_W / 2, 82 + padTop * 0.45);

    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('POCKET MAYOR · 亲手规划建造你的梦想都市', LOGICAL_W / 2, 112 + padTop * 0.45);

    // 音效小按钮（右上角）
    roundRect(ctx, LOGICAL_W - 54, 24, 38, 34, 10);
    ctx.fillStyle = 'rgba(15,23,42,0.52)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(game.save.soundOn ? '🔊' : '🔇', LOGICAL_W - 35, 42);
    this._addBtn(LOGICAL_W - 54, 24, 38, 34, '音效', () => game.toggleSound());

    // 最佳市长履历条
    const statsY = 392 + padTop + Math.min(96, extraH * 0.32);
    roundRect(ctx, 22, statsY, LOGICAL_W - 44, 54, 14);
    ctx.fillStyle = 'rgba(15,23,42,0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125,211,252,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const tierObj = MAYOR_TIERS[Math.max(0, (game.save.bestTier || 1) - 1)];
    const cols = [
      ['最高人口', `${game.save.bestPop || 0}`, '#34D399'],
      ['最高头衔', `Lv.${tierObj.tier} ${tierObj.title}`, '#FBBF24'],
      ['累计兴建', `${game.save.totalBuilt || 0} 处`, '#38BDF8'],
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
    const mapLabelY = statsY + 74;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('选择新城市地形', 24, mapLabelY);

    const cardY = mapLabelY + 14;
    const cardW = (LOGICAL_W - 44 - 16) / 3;
    const cardH = 114;
    MAPS.forEach((m, idx) => {
      const x = 22 + idx * (cardW + 8);
      const selected = game.save.selectedMap === m.id;
      roundRect(ctx, x, cardY, cardW, cardH, 14);
      ctx.fillStyle = selected ? 'rgba(14,165,233,0.26)' : 'rgba(15,23,42,0.58)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#38BDF8' : 'rgba(148,163,184,0.25)';
      ctx.lineWidth = selected ? 2 : 1;
      ctx.stroke();

      // 地图色标点
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(x + cardW / 2, cardY + 24, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText(idx === 0 ? '🏝' : idx === 1 ? '🏞' : '🌊', x + cardW / 2, cardY + 25);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText(m.name, x + cardW / 2, cardY + 54);

      ctx.fillStyle = '#FDE68A';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(`启动 $${m.startCash}`, x + cardW / 2, cardY + 75);

      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 10px ${FONT}`;
      const perk = idx === 0 ? '均衡开阔平原' : idx === 1 ? '双河亲水增产' : '文旅收益+20%';
      ctx.fillText(perk, x + cardW / 2, cardY + 95);

      this._addBtn(x, cardY, cardW, cardH, `地图:${m.name}`, () => game.selectMap(m.id));
    });

    // 当前所选地图简介
    const curMap = MAPS.find((m) => m.id === game.save.selectedMap) || MAPS[0];
    ctx.textAlign = 'center';
    ctx.fillStyle = '#BAE6FD';
    ctx.font = `500 12px ${FONT}`;
    ctx.fillText(curMap.desc, LOGICAL_W / 2, cardY + cardH + 22);

    // 主行动按钮（有存档时提供「继续我的城市」+「新建城市」）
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
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText(`继续建设 · ${sc.cityName || '我的城市'}`, LOGICAL_W / 2, btnY + 22);
      ctx.fillStyle = 'rgba(240,253,244,0.92)';
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(`第 ${sc.day || 1} 天 · 资金 $${sc.cash || 0} · 市长 Lv.${sc.mayorTier || 1}`, LOGICAL_W / 2, btnY + 42);
      this._addBtn(24, btnY, LOGICAL_W - 48, 56, '继续建设', () => game.continueSavedCity());

      // 开启新城市次按钮
      const newY = btnY + 68;
      roundRect(ctx, 24, newY, LOGICAL_W - 48, 44, 14);
      ctx.fillStyle = 'rgba(30,41,59,0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(`开启新城市（${curMap.name}）`, LOGICAL_W / 2, newY + 23);
      this._addBtn(24, newY, LOGICAL_W - 48, 44, '开始建城', () => game.startNewCity(curMap.id));
    } else {
      roundRect(ctx, 24, btnY + 8, LOGICAL_W - 48, 58, 16);
      const grad = ctx.createLinearGradient(24, btnY, LOGICAL_W - 24, btnY + 60);
      grad.addColorStop(0, '#10B981');
      grad.addColorStop(0.55, '#0EA5E9');
      grad.addColorStop(1, '#2563EB');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 19px ${FONT}`;
      ctx.fillText(`就任市长 · 开启 ${curMap.name}`, LOGICAL_W / 2, btnY + 37);
      this._addBtn(24, btnY + 8, LOGICAL_W - 48, 58, '开始建城', () => game.startNewCity(curMap.id));
    }

    // 底部特色信息脚标（让高屏移动端上下视觉均衡收尾）
    const footY = H - 30;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('22 项市政设施 · 4 大数据热力视图 · H5 / 微信小游戏实时自动存档', LOGICAL_W / 2, footY);
  }

  _renderHomeDiorama(ctx, cx, cy, t) {
    const bob = Math.sin(t * 1.6) * 3.5;
    const baseY = cy + bob;
    const tw = 28;
    const th = 14;
    // 4x4 微缩漂浮海岛
    const layout = [
      ['wind_turbine', 'residential', 'commercial', 'tower'],
      ['park', 'road', 'road', 'hospital'],
      ['water_tower', 'road', 'city_hall', 'plaza'],
      ['residential', 'road', 'commercial', 'stadium'],
    ];
    // 底座阴影
    ctx.fillStyle = 'rgba(2,6,23,0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 84, 108, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    // 岛屿立体土层边缘
    const slabH = 14;
    const topX = cx;
    const topY = baseY - 3 * th;
    ctx.beginPath();
    ctx.moveTo(cx - 4 * tw, baseY + th);
    ctx.lineTo(cx, baseY + 5 * th);
    ctx.lineTo(cx, baseY + 5 * th + slabH);
    ctx.lineTo(cx - 4 * tw, baseY + th + slabH);
    ctx.closePath();
    ctx.fillStyle = '#854D0E';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + 4 * tw, baseY + th);
    ctx.lineTo(cx, baseY + 5 * th);
    ctx.lineTo(cx, baseY + 5 * th + slabH);
    ctx.lineTo(cx + 4 * tw, baseY + th + slabH);
    ctx.closePath();
    ctx.fillStyle = '#713F12';
    ctx.fill();

    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        const sx = topX + (gx - gy) * tw;
        const sy = topY + (gx + gy) * th;
        isoDiamond(ctx, sx, sy, tw, th);
        ctx.fillStyle = (gx + gy) % 2 === 0 ? '#4ADE80' : '#34D399';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 0.7;
        ctx.stroke();

        const id = layout[gy][gx];
        const fakeBuilding = {
          id,
          level: id === 'residential' || id === 'commercial' ? 3 : 1,
          roadMask: id === 'road' ? 15 : 0,
          powered: true,
          watered: true,
          hasRoad: true,
          cleanTech: false,
        };
        this._drawFacility(ctx, sx, sy, tw, th, fakeBuilding, 0, t);
      }
    }
  }

  // ============ 2. 城市主地图（等距地形、22种设施、热力覆盖层、车流行人、建造预览） ============

  _renderCityScene(ctx, game, H) {
    const eng = game.engine;
    const t = game.vfx.time;
    const night = eng.getNightFactor();
    const cam = game.camera;

    // 渐变海洋/天空背景
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, lerpColor('#38BDF8', '#0F172A', night));
    bg.addColorStop(0.55, lerpColor('#0284C7', '#1E293B', night));
    bg.addColorStop(1, lerpColor('#0369A1', '#0B1120', night));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_W, H);

    // 温和海面波纹线
    ctx.strokeStyle = night > 0.4 ? 'rgba(148,163,184,0.1)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const wy = TOP_HUD_H + 38 + i * 86;
      const wx = ((i * 73 + t * 14) % 520) - 40;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 24, wy - 5, wx + 48, wy);
      ctx.stroke();
    }

    const tw = ISO_TW * cam.zoom;
    const th = ISO_TH * cam.zoom;

    // 绘制整个 12x12 岛屿底座厚边（增强立体微缩模型质感）
    const [topX, topY] = this.gridToScreen(0, 0, cam, H);
    const [rightX, rightY] = this.gridToScreen(GRID_SIZE - 1, 0, cam, H);
    const [leftX, leftY] = this.gridToScreen(0, GRID_SIZE - 1, cam, H);
    const [botX, botY] = this.gridToScreen(GRID_SIZE - 1, GRID_SIZE - 1, cam, H);
    const slabH = 14 * cam.zoom;

    ctx.fillStyle = lerpColor('#78350F', '#334155', night * 0.7);
    ctx.beginPath();
    ctx.moveTo(leftX - tw, leftY);
    ctx.lineTo(botX, botY + th);
    ctx.lineTo(botX, botY + th + slabH);
    ctx.lineTo(leftX - tw, leftY + slabH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = lerpColor('#451A03', '#1E293B', night * 0.7);
    ctx.beginPath();
    ctx.moveTo(rightX + tw, rightY);
    ctx.lineTo(botX, botY + th);
    ctx.lineTo(botX, botY + th + slabH);
    ctx.lineTo(rightX + tw, rightY + slabH);
    ctx.closePath();
    ctx.fill();

    // 按画家算法从后往前绘制地块（x + y 从小到大）
    for (let s = 0; s <= (GRID_SIZE - 1) * 2; s++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const gy = s - gx;
        if (gy < 0 || gy >= GRID_SIZE) continue;
        const tile = eng.tileAt(gx, gy);
        const [sx, sy] = this.gridToScreen(gx, gy, cam, H);

        // 1) 地表菱形（热力视图下将草地切换为深灰蓝底板以高对比突显热力分布）
        this._drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, game.overlayMode !== 'normal');

        // 2) 数据视图热力层（power / water / services / happiness）
        if (game.overlayMode !== 'normal' && tile.terrain !== 'water') {
          this._drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, game.overlayMode);
        }

        // 3) 选中或悬停高亮框
        const isSelected = game.selectedTile && game.selectedTile.x === gx && game.selectedTile.y === gy;
        const isHover = game.hoverTile && game.hoverTile.x === gx && game.hoverTile.y === gy;
        if (isSelected) {
          isoDiamond(ctx, sx, sy, tw * 0.98, th * 0.98);
          ctx.fillStyle = 'rgba(56,189,248,0.22)';
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else if (isHover && game.tool === 'bulldoze') {
          isoDiamond(ctx, sx, sy, tw * 0.96, th * 0.96);
          ctx.fillStyle = 'rgba(239,68,68,0.3)';
          ctx.fill();
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // 4) 建筑绘制（含建造弹性缩放）
        if (tile.building) {
          const bScale = game.vfx.getTileScale(tile.idx);
          ctx.save();
          if (bScale !== 1) {
            ctx.translate(sx, sy);
            ctx.scale(1, bScale);
            ctx.translate(-sx, -sy);
          }
          this._drawFacility(ctx, sx, sy, tw, th, tile.building, night, t);
          ctx.restore();
        } else if (tile.terrain === 'hill') {
          // 原始苍松装饰
          isoTree(ctx, sx - tw * 0.22, sy, 8.5 * cam.zoom, '#15803D', '#22C55E');
          isoTree(ctx, sx + tw * 0.2, sy + th * 0.14, 7 * cam.zoom, '#166534', '#4ADE80');
        }
      }
    }

    // 绘制活跃车辆与市民
    this._drawTrafficAndWalkers(ctx, eng, cam, H, night);

    // 绘制缺水/缺电/无路微型告警浮标（置于建造预览下方，确保价格气泡永不被遮挡）
    this._drawStatusWarnings(ctx, eng, cam, H, t);

    // 绘制建造预览幽灵与覆盖半径圈
    if (game.tool === 'build' && game.hoverTile) {
      this._drawPlacementPreview(ctx, game, cam, H, t);
    } else if (game.selectedTile) {
      const st = eng.tileAt(game.selectedTile.x, game.selectedTile.y);
      if (st && st.building && FACILITY_MAP[st.building.id].radius) {
        this._drawCoverageRing(ctx, st.x, st.y, FACILITY_MAP[st.building.id].radius, FACILITY_MAP[st.building.id].color, cam, H);
      }
    }

    // 绘制粒子与浮动收益文字
    this._drawVFX(ctx, game.vfx, cam, H);

    // 淡雅漂浮高空云影
    if (night < 0.5) {
      for (const c of game.vfx.clouds) {
        ctx.fillStyle = `rgba(255,255,255,${c.alpha * (1 - night)})`;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.arc(c.x + c.r * 0.65, c.y + 3, c.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, isOverlay = false) {
    isoDiamond(ctx, sx, sy, tw, th);
    const checker = (tile.x + tile.y) % 2 === 0;
    if (tile.terrain === 'water') {
      const wave = Math.sin(t * 2.2 + tile.x * 0.7 + tile.y * 0.5) * 0.5 + 0.5;
      ctx.fillStyle = isOverlay
        ? '#0F2942'
        : lerpColor(wave > 0.5 ? '#0EA5E9' : '#0284C7', '#0F2942', night * 0.8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
      // 水面高光闪烁
      if (!isOverlay && wave > 0.72) {
        ctx.strokeStyle = 'rgba(224,242,254,0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - tw * 0.25, sy);
        ctx.lineTo(sx + tw * 0.2, sy - th * 0.12);
        ctx.stroke();
      }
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

    let baseCol = checker ? '#4ADE80' : '#3ED374';
    if (tile.terrain === 'sand') baseCol = checker ? '#FDE68A' : '#FCD34D';
    else if (tile.terrain === 'hill') baseCol = checker ? '#22C55E' : '#16A34A';

    ctx.fillStyle = lerpColor(baseCol, '#1E3A34', night * 0.62);
    ctx.fill();
    ctx.strokeStyle = night > 0.4 ? 'rgba(148,163,184,0.12)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  _drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, mode) {
    let col = null;
    let stroke = null;
    const b = tile.building;
    const idx = tile.idx;
    if (mode === 'power') {
      if (b && FACILITY_MAP[b.id].powerGen) {
        col = 'rgba(250, 204, 21, 0.78)';
        stroke = '#FDE047';
      } else if (b && !b.powered) {
        col = 'rgba(239, 68, 68, 0.8)';
        stroke = '#FCA5A5';
      } else if (b) {
        col = 'rgba(56, 189, 248, 0.56)';
        stroke = '#7DD3FC';
      }
    } else if (mode === 'water') {
      if (b && FACILITY_MAP[b.id].waterGen) {
        col = 'rgba(14, 165, 233, 0.8)';
        stroke = '#7DD3FC';
      } else if (b && !b.watered) {
        col = 'rgba(249, 115, 22, 0.82)';
        stroke = '#FDBA74';
      } else if (b) {
        col = 'rgba(45, 212, 191, 0.54)';
        stroke = '#99F6E4';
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
        col = 'rgba(239, 68, 68, 0.52)';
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
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }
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
    ctx.fillStyle = check.ok ? 'rgba(16,185,129,0.32)' : 'rgba(239,68,68,0.38)';
    ctx.fill();
    ctx.strokeStyle = check.ok ? '#34D399' : '#F87171';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (check.ok) {
      ctx.save();
      ctx.globalAlpha = 0.78;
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

    // 预览价格气泡
    const label = check.ok
      ? `${def.short} -$${check.cost}${check.waterfrontBonus ? ' (+45💧)' : ''}`
      : check.reason;
    ctx.font = `700 11px ${FONT}`;
    const pw = Math.min(200, ctx.measureText(label).width + 18);
    const py = sy - th - 26;
    roundRect(ctx, sx - pw / 2, py - 12, pw, 22, 11);
    ctx.fillStyle = check.ok ? 'rgba(6, 78, 59, 0.92)' : 'rgba(127, 29, 29, 0.92)';
    ctx.fill();
    ctx.strokeStyle = check.ok ? '#34D399' : '#F87171';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, sx, py - 1);
  }

  _drawTrafficAndWalkers(ctx, eng, cam, H, night) {
    const z = cam.zoom;
    // 汽车与公交
    for (const c of eng.cars) {
      const [sx, sy] = this.gridToScreen(c.x, c.y, cam, H);
      const r = (c.isBus ? 4.2 : 3.0) * z;
      ctx.fillStyle = 'rgba(15,23,42,0.35)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1.5 * z, r * 1.15, r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c.isBus ? '#F59E0B' : c.color;
      roundRect(ctx, sx - r, sy - r * 1.1, r * 2, r * 1.35, 2 * z);
      ctx.fill();
      ctx.fillStyle = night > 0.35 ? '#FEF08A' : 'rgba(255,255,255,0.65)';
      ctx.fillRect(sx - r * 0.45, sy - r * 0.85, r * 0.9, r * 0.42);
    }

    // 公园/街区散步市民
    for (const w of eng.walkers) {
      const [sx, sy] = this.gridToScreen(w.x, w.y, cam, H);
      const r = 1.9 * z;
      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.arc(sx, sy - r * 1.5, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(sx, sy - r * 3.1, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawStatusWarnings(ctx, eng, cam, H, t) {
    const bob = Math.sin(t * 5) * 2.5;
    for (const tile of eng.grid) {
      const b = tile.building;
      if (!b) continue;
      const def = FACILITY_MAP[b.id];
      let icon = null;
      let bg = '#EF4444';
      if (def.needsRoad && !b.hasRoad) {
        icon = '🛣';
        bg = '#D97706';
      } else if (!b.powered) {
        icon = '⚡';
        bg = '#EF4444';
      } else if (!b.watered) {
        icon = '💧';
        bg = '#0284C7';
      }
      if (!icon) continue;
      const [sx, sy] = this.gridToScreen(tile.x, tile.y, cam, H);
      const wy = sy - 26 * cam.zoom + bob;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(sx, wy, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 10px ${FONT}`;
      ctx.fillText(icon, sx, wy + 0.5);
    }
  }

  _drawVFX(ctx, vfx, cam, H) {
    for (const p of vfx.particles) {
      const [sx, sy] = this.gridToScreen(p.gx, p.gy, cam, H);
      const a = Math.max(0, 1 - p.t / p.dur);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx + p.ox * cam.zoom, sy + p.oy * cam.zoom, p.r * cam.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    for (const pop of vfx.popups) {
      const [sx, sy] = this.gridToScreen(pop.gx, pop.gy, cam, H);
      const a = Math.max(0, 1 - Math.pow(pop.t / pop.dur, 1.8));
      ctx.globalAlpha = a;
      ctx.font = `800 ${pop.size}px ${FONT}`;
      ctx.strokeStyle = 'rgba(15,23,42,0.82)';
      ctx.lineWidth = 3;
      ctx.strokeText(pop.text, sx + pop.ox, sy + pop.oy);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, sx + pop.ox, sy + pop.oy);
    }
    ctx.globalAlpha = 1;
  }

  // ============ 22 项市政设施 2.5D 微缩程序化绘图 ============

  _drawFacility(ctx, sx, sy, tw, th, b, night, t) {
    const id = b.id;
    const lv = b.level || 1;
    const s = tw / ISO_TW; // 相对缩放因子

    // 1) 道路与林荫大道
    if (id === 'road' || id === 'avenue') {
      this._drawRoad(ctx, sx, sy, tw, th, b.roadMask || 0, id === 'avenue', night);
      return;
    }

    // 建筑地基小垫台
    isoDiamond(ctx, sx, sy, tw * 0.9, th * 0.9);
    ctx.fillStyle = id === 'park' || id === 'central_park' ? '#22C55E' : lerpColor('#CBD5E1', '#334155', night * 0.65);
    ctx.fill();

    switch (id) {
      case 'bus_stop': {
        isoBox(ctx, sx - 2 * s, sy + 2 * s, tw * 0.56, th * 0.45, 9 * s, '#38BDF8', '#0284C7', '#0369A1');
        // 玻璃候车顶棚与黄色巴士
        isoBox(ctx, sx + 5 * s, sy + 3 * s, tw * 0.28, th * 0.24, 6 * s, '#FDE047', '#EAB308', '#CA8A04');
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(sx - 10 * s, sy - 11 * s, 2.5 * s, 8 * s);
        break;
      }

      case 'residential': {
        if (lv === 1) {
          // 温馨红顶洋房
          isoBox(ctx, sx, sy + 2 * s, tw * 0.54, th * 0.52, 13 * s, '#FB7185', '#FEF3C7', '#E2E8F0');
          // 尖坡屋顶
          ctx.beginPath();
          ctx.moveTo(sx, sy - 20 * s);
          ctx.lineTo(sx + tw * 0.56, sy - 11 * s);
          ctx.lineTo(sx, sy - 5 * s);
          ctx.lineTo(sx - tw * 0.56, sy - 11 * s);
          ctx.closePath();
          ctx.fillStyle = '#E11D48';
          ctx.fill();
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.54, th * 0.52, 12 * s, 1, 2, night);
          isoTree(ctx, sx + tw * 0.55, sy + 2 * s, 4.5 * s);
        } else if (lv === 2) {
          // 花园公寓楼
          isoBox(ctx, sx, sy + 2 * s, tw * 0.62, th * 0.58, 25 * s, '#6EE7B7', '#ECFDF5', '#A7F3D0');
          isoBox(ctx, sx, sy - 23 * s, tw * 0.42, th * 0.4, 4 * s, '#34D399', '#10B981', '#059669');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.62, th * 0.58, 24 * s, 3, 2, night);
        } else {
          // 天际高端住宅塔楼
          isoBox(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.62, 36 * s, '#F8FAFC', '#E0F2FE', '#94A3B8');
          isoBox(ctx, sx, sy - 34 * s, tw * 0.44, th * 0.42, 14 * s, '#34D399', '#A7F3D0', '#0D9488');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.62, 35 * s, 5, 3, night);
          isoWindows(ctx, sx, sy - 34 * s, tw * 0.44, th * 0.42, 13 * s, 2, 2, night);
        }
        break;
      }

      case 'commercial': {
        if (lv === 1) {
          isoBox(ctx, sx, sy + 2 * s, tw * 0.58, th * 0.54, 15 * s, '#93C5FD', '#EFF6FF', '#BFDBFE');
          // 商铺彩条遮阳篷
          isoBox(ctx, sx - 2 * s, sy + 4 * s, tw * 0.62, th * 0.25, 4 * s, '#F97316', '#EA580C', '#C2410C');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.58, th * 0.54, 14 * s, 1, 2, night);
        } else if (lv === 2) {
          isoBox(ctx, sx, sy + 2 * s, tw * 0.64, th * 0.6, 28 * s, '#60A5FA', '#3B82F6', '#1D4ED8');
          isoBox(ctx, sx, sy - 26 * s, tw * 0.4, th * 0.36, 6 * s, '#FBBF24', '#F59E0B', '#D97706');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.64, th * 0.6, 27 * s, 4, 3, night, '#DBEAFE');
        } else {
          // 金融中心玻璃摩天大楼
          isoBox(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.64, 42 * s, '#38BDF8', '#2563EB', '#1E3A8A');
          isoBox(ctx, sx, sy - 40 * s, tw * 0.42, th * 0.4, 16 * s, '#FDE047', '#60A5FA', '#1D4ED8');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.64, 40 * s, 6, 3, night, '#E0F2FE');
          // 塔尖
          ctx.strokeStyle = '#FDE68A';
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 56 * s);
          ctx.lineTo(sx, sy - 68 * s);
          ctx.stroke();
        }
        break;
      }

      case 'industrial': {
        if (b.cleanTech || lv === 3) {
          // 清洁高新科创园
          isoBox(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.62, 22 * s, '#38BDF8', '#F1F5F9', '#CBD5E1');
          isoBox(ctx, sx - 6 * s, sy - 20 * s, tw * 0.32, th * 0.3, 12 * s, '#A78BFA', '#E0E7FF', '#818CF8');
          isoWindows(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.62, 21 * s, 2, 3, night, '#7DD3FC');
        } else {
          const h = lv === 1 ? 14 * s : 21 * s;
          isoBox(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.6, h, '#F59E0B', '#D97706', '#92400E');
          // 烟囱与轻微蒸汽
          isoBox(ctx, sx + 8 * s, sy - h + 4 * s, 3.5 * s, 2 * s, 13 * s, '#CBD5E1', '#64748B', '#475569');
          const puff = (t * 14) % 14;
          ctx.fillStyle = `rgba(226,232,240,${0.55 * (1 - puff / 14)})`;
          ctx.beginPath();
          ctx.arc(sx + 8 * s + puff * 0.3, sy - h - 10 * s - puff * s * 0.7, (2.5 + puff * 0.22) * s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'wind_turbine': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.32, th * 0.3, 4 * s, '#E2E8F0', '#94A3B8', '#64748B');
        // 洁白塔杆
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy - 34 * s);
        ctx.stroke();
        // 旋转三叶片
        const hubY = sy - 34 * s;
        ctx.save();
        ctx.translate(sx, hubY);
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2.2 * s;
        for (let i = 0; i < 3; i++) {
          const a = t * 3.1 + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 14 * s, Math.sin(a) * 14 * s);
          ctx.stroke();
        }
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(0, 0, 2.6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'solar_plant': {
        // 4 片倾斜晶硅蓝色光伏板
        const offs = [
          [-7, -3],
          [7, -3],
          [-7, 4],
          [7, 4],
        ];
        for (const [ox, oy] of offs) {
          isoBox(ctx, sx + ox * s, sy + oy * s, tw * 0.27, th * 0.24, 4.5 * s, '#2563EB', '#1E40AF', '#1E3A8A', '#93C5FD');
        }
        // 反光亮点
        ctx.fillStyle = 'rgba(254,240,138,0.65)';
        ctx.fillRect(sx - 9 * s, sy - 8 * s, 4 * s, 1.5 * s);
        ctx.fillRect(sx + 5 * s, sy - 1 * s, 4 * s, 1.5 * s);
        break;
      }

      case 'power_plant': {
        isoBox(ctx, sx - 2 * s, sy + 2 * s, tw * 0.66, th * 0.58, 18 * s, '#FB923C', '#EA580C', '#9A3412');
        isoBox(ctx, sx - 8 * s, sy - 14 * s, 4 * s, 2.5 * s, 16 * s, '#F8FAFC', '#EF4444', '#991B1B');
        isoBox(ctx, sx + 6 * s, sy - 16 * s, 4 * s, 2.5 * s, 18 * s, '#F8FAFC', '#EF4444', '#991B1B');
        const p2 = (t * 16) % 16;
        ctx.fillStyle = `rgba(203,213,225,${0.55 * (1 - p2 / 16)})`;
        ctx.beginPath();
        ctx.arc(sx + 6 * s + p2 * 0.3, sy - 35 * s - p2 * 0.6 * s, (3 + p2 * 0.2) * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'water_tower': {
        // 支架
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.6 * s;
        for (const dx of [-6, 0, 6]) {
          ctx.beginPath();
          ctx.moveTo(sx + dx * s, sy + 2 * s);
          ctx.lineTo(sx + dx * 0.5 * s, sy - 18 * s);
          ctx.stroke();
        }
        // 高架蓝色蓄水罐
        isoBox(ctx, sx, sy - 17 * s, tw * 0.4, th * 0.36, 12 * s, '#7DD3FC', '#0EA5E9', '#0284C7');
        ctx.beginPath();
        ctx.moveTo(sx, sy - 36 * s);
        ctx.lineTo(sx + tw * 0.4, sy - 29 * s);
        ctx.lineTo(sx - tw * 0.4, sy - 29 * s);
        ctx.closePath();
        ctx.fillStyle = '#0369A1';
        ctx.fill();
        break;
      }

      case 'water_pump': {
        isoBox(ctx, sx - 5 * s, sy + 1 * s, tw * 0.42, th * 0.38, 13 * s, '#E0F2FE', '#0284C7', '#0369A1');
        // 圆形沉淀净水池
        ctx.fillStyle = '#0369A1';
        ctx.beginPath();
        ctx.ellipse(sx + 7 * s, sy + 2 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.ellipse(sx + 7 * s, sy + 0.8 * s, 7.2 * s, 3.8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'fire_station': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.64, th * 0.58, 17 * s, '#FCA5A5', '#EF4444', '#B91C1C');
        // 瞭望钟塔
        isoBox(ctx, sx - 8 * s, sy - 14 * s, tw * 0.24, th * 0.22, 13 * s, '#FEF2F2', '#DC2626', '#991B1B');
        // 消防车门与红色闪烁警灯
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(sx + 2 * s, sy - 4 * s, 7 * s, 7 * s);
        ctx.fillStyle = Math.sin(t * 9) > 0 ? '#FEF08A' : '#EF4444';
        ctx.beginPath();
        ctx.arc(sx - 8 * s, sy - 28 * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'police_station': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.64, th * 0.58, 19 * s, '#DBEAFE', '#3B82F6', '#1E40AF');
        isoBox(ctx, sx, sy - 17 * s, tw * 0.34, th * 0.3, 6 * s, '#FACC15', '#2563EB', '#1E3A8A');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.64, th * 0.58, 18 * s, 2, 3, night);
        ctx.fillStyle = Math.sin(t * 8) > 0 ? '#38BDF8' : '#EF4444';
        ctx.beginPath();
        ctx.arc(sx, sy - 25 * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'hospital': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.72, th * 0.66, 26 * s, '#FFFFFF', '#F1F5F9', '#CBD5E1');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.72, th * 0.66, 25 * s, 3, 3, night, '#93C5FD');
        // 屋顶鲜明红十字 + H 停机坪
        const ry = sy - 24 * s;
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sx - 6 * s, ry - 2 * s, 12 * s, 3.6 * s);
        ctx.fillRect(sx - 2 * s, ry - 6 * s, 4 * s, 11.5 * s);
        break;
      }

      case 'school': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.58, 16 * s, '#FDE68A', '#F59E0B', '#B45309');
        isoBox(ctx, sx, sy - 14 * s, tw * 0.25, th * 0.22, 9 * s, '#FEF3C7', '#D97706', '#92400E');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.66, th * 0.58, 15 * s, 2, 3, night);
        break;
      }

      case 'university': {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.74, th * 0.68, 22 * s, '#EDE9FE', '#A78BFA', '#6D28D9');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.74, th * 0.68, 21 * s, 3, 3, night);
        // 紫色穹顶与学术尖塔
        ctx.fillStyle = '#7C3AED';
        ctx.beginPath();
        ctx.arc(sx, sy - 22 * s, 10 * s, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 32 * s);
        ctx.lineTo(sx, sy - 41 * s);
        ctx.stroke();
        break;
      }

      case 'park': {
        // 池塘 + 三棵绿树
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.ellipse(sx + 2 * s, sy + 1 * s, 8 * s, 4 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        isoTree(ctx, sx - 10 * s, sy - 1 * s, 6.2 * s, '#15803D', '#4ADE80');
        isoTree(ctx, sx + 10 * s, sy - 2 * s, 5.4 * s, '#16A34A', '#86EFAC');
        isoTree(ctx, sx - 2 * s, sy - 7 * s, 5.8 * s, '#15803D', '#22C55E');
        break;
      }

      case 'plaza': {
        isoDiamond(ctx, sx, sy, tw * 0.85, th * 0.85);
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
        // 中心喷泉
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 10 * s, 5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        const jet = 7 + Math.sin(t * 6) * 2.5;
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy - jet * s);
        ctx.stroke();
        isoTree(ctx, sx - 14 * s, sy + 1 * s, 4.2 * s);
        isoTree(ctx, sx + 14 * s, sy + 1 * s, 4.2 * s);
        break;
      }

      case 'stadium': {
        // 椭圆形现代化宏伟体育场
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 2 * s, tw * 0.78, th * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 9 * s, tw * 0.76, th * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 8.5 * s, tw * 0.5, th * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        // 4 座灯塔
        for (const [lx, ly] of [[-14, -14], [14, -14], [-14, -3], [14, -3]]) {
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1.4 * s;
          ctx.beginPath();
          ctx.moveTo(sx + lx * s, sy + ly * s);
          ctx.lineTo(sx + lx * s, sy + (ly - 10) * s);
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(sx + lx * s, sy + (ly - 11) * s, 2.2 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'city_hall': {
        const h = (20 + (lv - 1) * 7) * s;
        isoBox(ctx, sx, sy + 2 * s, tw * 0.74, th * 0.68, h, '#FEF9C3', '#FFFBEB', '#E2E8F0');
        isoWindows(ctx, sx, sy + 2 * s, tw * 0.74, th * 0.68, h - 2 * s, 2 + lv, 3, night, '#60A5FA');
        // 金色圆顶 + 市长旗帜
        ctx.fillStyle = '#EAB308';
        ctx.beginPath();
        ctx.arc(sx, sy - h, 10.5 * s, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy - h - 10 * s);
        ctx.lineTo(sx, sy - h - 22 * s);
        ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sx, sy - h - 22 * s, 8 * s, 4.5 * s);
        break;
      }

      case 'tower': {
        // 观光电视塔（地标超高建筑）
        isoBox(ctx, sx, sy + 2 * s, tw * 0.52, th * 0.48, 10 * s, '#E9D5FF', '#9333EA', '#581C87');
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3.2 * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 6 * s);
        ctx.lineTo(sx, sy - 62 * s);
        ctx.stroke();
        // 发光观光舱
        ctx.fillStyle = '#C084FC';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 44 * s, 11 * s, 5.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 45 * s, 8 * s, 3 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        // 顶部闪烁航空灯
        ctx.fillStyle = Math.sin(t * 6) > 0 ? '#F43F5E' : '#FDE047';
        ctx.beginPath();
        ctx.arc(sx, sy - 64 * s, 2.8 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'central_park': {
        // 玻璃穹顶植物园
        isoTree(ctx, sx - 13 * s, sy + 1 * s, 5 * s, '#15803D', '#4ADE80');
        isoTree(ctx, sx + 13 * s, sy + 1 * s, 5 * s, '#15803D', '#86EFAC');
        ctx.fillStyle = 'rgba(167, 243, 208, 0.72)';
        ctx.beginPath();
        ctx.arc(sx, sy - 1 * s, 14 * s, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2 * s;
        ctx.stroke();
        // 穹顶网格肋条
        ctx.beginPath();
        ctx.moveTo(sx, sy - 15 * s);
        ctx.lineTo(sx, sy - 1 * s);
        ctx.moveTo(sx - 9 * s, sy - 10 * s);
        ctx.lineTo(sx + 9 * s, sy - 10 * s);
        ctx.stroke();
        break;
      }

      default: {
        isoBox(ctx, sx, sy + 2 * s, tw * 0.5, th * 0.5, 16 * s, '#94A3B8', '#64748B', '#475569');
      }
    }
  }

  _drawRoad(ctx, sx, sy, tw, th, mask, isAvenue, night) {
    // 人行道浅灰基座
    isoDiamond(ctx, sx, sy, tw * 0.96, th * 0.96);
    ctx.fillStyle = lerpColor(isAvenue ? '#94A3B8' : '#CBD5E1', '#334155', night * 0.7);
    ctx.fill();

    // 中央沥青主路
    const roadCol = lerpColor(isAvenue ? '#1E293B' : '#334155', '#0F172A', night * 0.6);
    isoDiamond(ctx, sx, sy, tw * 0.52, th * 0.52);
    ctx.fillStyle = roadCol;
    ctx.fill();

    // 按 N(1)/E(2)/S(4)/W(8) 连接四个方向等距路臂
    const arms = [
      [1, 0.5, -0.5],  // N: 指向右上 (x, y-1) -> (+tw/2, -th/2)
      [2, 0.5, 0.5],   // E: 指向右下 (x+1, y) -> (+tw/2, +th/2)
      [4, -0.5, 0.5],  // S: 指向左下 (x, y+1) -> (-tw/2, +th/2)
      [8, -0.5, -0.5], // W: 指向左上 (x-1, y) -> (-tw/2, -th/2)
    ];

    ctx.lineCap = 'butt';
    for (const [bit, dx, dy] of arms) {
      if (!(mask & bit)) continue;
      ctx.strokeStyle = roadCol;
      ctx.lineWidth = Math.max(4, tw * 0.38);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dx * tw, sy + dy * th);
      ctx.stroke();

      // 车道标线
      ctx.strokeStyle = isAvenue ? '#34D399' : '#FDE68A';
      ctx.lineWidth = Math.max(1, tw * 0.045);
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dx * tw, sy + dy * th);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 林荫大道角落小绿树
    if (isAvenue) {
      isoTree(ctx, sx, sy - th * 0.56, 3.2 * (tw / ISO_TW), '#15803D', '#4ADE80');
      isoTree(ctx, sx, sy + th * 0.56, 3.2 * (tw / ISO_TW), '#15803D', '#4ADE80');
    }
  }

  // ============ 3. 顶部市长信息 HUD ============

  _renderTopHUD(ctx, game) {
    const eng = game.engine;
    const st = eng.stats;
    const tierObj = MAYOR_TIERS[Math.max(0, eng.mayorTier - 1)];

    // 顶部玻璃质感深蓝底条
    const grad = ctx.createLinearGradient(0, 0, 0, TOP_HUD_H);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.84)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, TOP_HUD_H);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fillRect(0, TOP_HUD_H - 1, LOGICAL_W, 1);

    // ---- Row 1 (y: 8..52): 头衔 + 资金 + 速度/音效/菜单 ----
    roundRect(ctx, 10, 10, 134, 42, 11);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.fill();
    ctx.strokeStyle = `${tierObj.badgeColor}66`;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = tierObj.badgeColor;
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText(`Lv.${tierObj.tier} ${tierObj.title}`, 20, 23);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText(`${eng.cityName} · 第${eng.day}天`, 20, 41);

    // 资金胶囊
    roundRect(ctx, 150, 10, 168, 42, 11);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.font = `800 16px ${FONT}`;
    ctx.fillText(`$${Math.round(eng.cash).toLocaleString()}`, 160, 25);

    const net = st.netIncome;
    ctx.fillStyle = net >= 0 ? '#4ADE80' : '#FB7185';
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText(`${net >= 0 ? '+' : ''}$${net}/日  (税${eng.taxRate}%)`, 160, 42);
    this._addBtn(150, 10, 168, 42, '财政', () => game.openOverlay('policy'));

    // 速度按钮（⏸ / 1x / 2x / 3x）
    const spdLabel = eng.speed === 0 ? '⏸' : `${eng.speed}×`;
    roundRect(ctx, 326, 10, 46, 42, 11);
    ctx.fillStyle = eng.speed === 0 ? 'rgba(239,68,68,0.28)' : 'rgba(14,165,233,0.26)';
    ctx.fill();
    ctx.strokeStyle = eng.speed === 0 ? '#F87171' : '#38BDF8';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText(spdLabel, 349, 31);
    this._addBtn(326, 10, 46, 42, '速度', () => game.cycleSpeed());

    // 音效按钮
    roundRect(ctx, 378, 10, 44, 42, 11);
    ctx.fillStyle = 'rgba(30,41,59,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.3)';
    ctx.stroke();
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(game.save.soundOn ? '🔊' : '🔇', 400, 32);
    this._addBtn(378, 10, 44, 42, '音效', () => game.toggleSound());

    // 菜单按钮
    roundRect(ctx, 428, 10, 42, 42, 11);
    ctx.fillStyle = 'rgba(30,41,59,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.3)';
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `800 17px ${FONT}`;
    ctx.fillText('☰', 449, 31);
    this._addBtn(428, 10, 42, 42, '菜单', () => game.openOverlay('menu'));

    // ---- Row 2 (y: 58..106): 人口、幸福度、电力、供水、RCI 需求柱 ----
    const pills = [
      { x: 10, w: 86, label: '人口', val: `${st.population}`, col: '#34D399', warn: false },
      {
        x: 102,
        w: 84,
        label: '幸福',
        val: `${st.happiness}%`,
        col: st.happiness >= 75 ? '#4ADE80' : st.happiness >= 58 ? '#FBBF24' : '#FB7185',
        warn: st.happiness < 55,
      },
      {
        x: 192,
        w: 94,
        label: '⚡电力',
        val: `${st.powerDemand}/${st.powerSupply}`,
        col: st.powerDemand <= st.powerSupply ? '#FDE047' : '#F87171',
        warn: st.powerDemand > st.powerSupply,
      },
      {
        x: 292,
        w: 94,
        label: '💧供水',
        val: `${st.waterDemand}/${st.waterSupply}`,
        col: st.waterDemand <= st.waterSupply ? '#38BDF8' : '#FB923C',
        warn: st.waterDemand > st.waterSupply,
      },
    ];

    for (const p of pills) {
      roundRect(ctx, p.x, 59, p.w, 46, 10);
      ctx.fillStyle = p.warn ? 'rgba(127, 29, 29, 0.72)' : 'rgba(30, 41, 59, 0.85)';
      ctx.fill();
      ctx.strokeStyle = p.warn ? '#F87171' : 'rgba(148,163,184,0.22)';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(p.label, p.x + p.w / 2, 72);
      ctx.fillStyle = p.col;
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(p.val, p.x + p.w / 2, 92);
    }

    // R / C / I 需求迷你晴雨表 (x: 392..470)
    roundRect(ctx, 392, 59, 78, 46, 10);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.stroke();

    const rci = [
      ['住', st.demand.R, '#10B981'],
      ['商', st.demand.C, '#3B82F6'],
      ['产', st.demand.I, '#F59E0B'],
    ];
    rci.forEach(([ch, val, col], idx) => {
      const bx = 403 + idx * 23;
      const barH = 22;
      const by = 66;
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      roundRect(ctx, bx, by, 10, barH, 3);
      ctx.fill();
      const fillRatio = Math.max(0.12, (val + 60) / 160);
      const fh = barH * fillRatio;
      ctx.fillStyle = col;
      roundRect(ctx, bx, by + barH - fh, 10, fh, 3);
      ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `700 9px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(ch, bx + 5, 97);
    });
  }

  // ============ 4. 地图左右悬浮快捷按钮（视图层、市政、目标、请愿、缩放、昼夜） ============

  _renderMapFloatingControls(ctx, game, H) {
    const eng = game.engine;
    const topY = TOP_HUD_H + 10;

    // 左侧：当前首要市长目标胶囊 + 市民请愿提醒
    const quests = eng.getQuestStates();
    const claimable = quests.find((q) => q.canClaim);
    const activeQ = claimable || quests.find((q) => !q.claimed);
    if (activeQ) {
      const text = claimable ? `🎁 领奖：${activeQ.title} +$${activeQ.reward}` : `🎯 ${activeQ.title} · ${activeQ.progressText}`;
      ctx.font = `700 11px ${FONT}`;
      const bw = Math.min(248, ctx.measureText(text).width + 24);
      roundRect(ctx, 10, topY, bw, 32, 16);
      ctx.fillStyle = claimable ? 'rgba(6, 95, 70, 0.94)' : 'rgba(15, 23, 42, 0.84)';
      ctx.fill();
      ctx.strokeStyle = claimable ? '#34D399' : 'rgba(125,211,252,0.4)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = claimable ? '#A7F3D0' : '#E2E8F0';
      ctx.fillText(text, 21, topY + 16);
      this._addBtn(10, topY, bw, 32, '目标', () => game.openOverlay('quests'));
    }

    // 若处于非实景热力视图，在左上角显示带图例的高对比视图条
    if (game.overlayMode !== 'normal') {
      const ov = OVERLAY_MODES.find((o) => o.id === game.overlayMode);
      const legends = {
        power: '黄发电 · 蓝通电 · 红缺电',
        water: '蓝水厂 · 青通水 · 橙缺水',
        services: '绿满 · 蓝良 · 黄低 · 红缺',
        happiness: '绿高 · 黄中 · 红低',
      };
      const ovText = `🗺 ${ov.name}：${legends[ov.id] || ''}`;
      ctx.font = `700 11px ${FONT}`;
      const ow = Math.min(266, ctx.measureText(ovText).width + 22);
      const oy = topY + 40;
      roundRect(ctx, 10, oy, ow, 28, 14);
      ctx.fillStyle = 'rgba(15,23,42,0.92)';
      ctx.fill();
      ctx.strokeStyle = ov.color;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = ov.color;
      ctx.fillText(ovText, 20, oy + 14);
    }

    // 若有待处理市民请愿，动态计算胶囊宽度完整显示标题
    if (eng.pendingEvent) {
      const py = topY + (game.overlayMode !== 'normal' ? 76 : 42);
      const evText = `🔔 请愿：${eng.pendingEvent.title}`;
      ctx.font = `800 12px ${FONT}`;
      const pw = Math.min(260, ctx.measureText(evText).width + 26);
      roundRect(ctx, 10, py, pw, 36, 18);
      ctx.fillStyle = 'rgba(124, 45, 18, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(evText, 22, py + 18);
      this._addBtn(10, py, pw, 36, '请愿', () => game.openOverlay('event'));
    }

    // 右侧竖排操作胶囊（视图、市政、目标、昼夜、+、-、复位）
    const curOv = OVERLAY_MODES.find((o) => o.id === game.overlayMode) || OVERLAY_MODES[0];
    const claimCount = quests.filter((q) => q.canClaim).length;
    const lightIcon = eng.lightingMode === 'day' ? '☀' : eng.lightingMode === 'dusk' ? '🌙' : '🌓';

    const rightBtns = [
      { id: '视图', icon: '🗺', sub: curOv.short, col: curOv.color, fn: () => game.cycleOverlay() },
      { id: '市政', icon: '🏛', sub: '法令', col: '#FBBF24', fn: () => game.openOverlay('policy') },
      { id: '任务', icon: '📋', sub: '目标', col: '#34D399', badge: claimCount, fn: () => game.openOverlay('quests') },
      { id: '昼夜', icon: lightIcon, sub: eng.lightingMode === 'day' ? '晴昼' : eng.lightingMode === 'dusk' ? '暮光' : '自动', col: '#BAE6FD', fn: () => game.cycleLighting() },
    ];

    const rx = LOGICAL_W - 52;
    rightBtns.forEach((b, idx) => {
      const y = topY + idx * 48;
      roundRect(ctx, rx, y, 42, 42, 12);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.fill();
      ctx.strokeStyle = `${b.col}66`;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = `600 15px ${FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(b.icon, rx + 21, y + 16);
      ctx.font = `700 9px ${FONT}`;
      ctx.fillStyle = b.col;
      ctx.fillText(b.sub, rx + 21, y + 33);

      if (b.badge > 0) {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(rx + 38, y + 5, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 9px ${FONT}`;
        ctx.fillText(String(b.badge), rx + 38, y + 5.5);
      }

      this._addBtn(rx, y, 42, 42, b.id, b.fn);
    });

    // 右下角紧凑缩放控制（+ / - / 居中）
    const zoomBaseY = H - DOCK_H - 116;
    const zoomBtns = [
      { label: '放大', text: '+', fn: () => game.zoomBy(0.14) },
      { label: '缩小', text: '−', fn: () => game.zoomBy(-0.14) },
      { label: '居中', text: '⌖', fn: () => game.resetCamera() },
    ];
    zoomBtns.forEach((zb, idx) => {
      const y = zoomBaseY + idx * 36;
      roundRect(ctx, rx + 4, y, 36, 32, 10);
      ctx.fillStyle = 'rgba(15,23,42,0.82)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.34)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `800 16px ${FONT}`;
      ctx.fillText(zb.text, rx + 22, y + 16);
      this._addBtn(rx + 4, y, 36, 32, zb.label, zb.fn);
    });
  }

  // ============ 5. 底部建设工具栏与地块检视器 ============

  _renderBottomDock(ctx, game, H) {
    const dockY = H - DOCK_H;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(0, dockY, LOGICAL_W, DOCK_H);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.fillRect(0, dockY, LOGICAL_W, 1.5);

    // ---- Row 1: 6 大分类标签 + 检视 + 拆除（8 个均分按钮，清爽无重叠） ----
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

      roundRect(ctx, x, tabY, tabW, 34, 9);
      ctx.fillStyle = active ? tb.color : 'rgba(30, 41, 59, 0.9)';
      ctx.fill();
      ctx.strokeStyle = active ? '#FFFFFF' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = active ? 1.3 : 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#FFFFFF' : '#CBD5E1';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(tb.name, x + tabW / 2, tabY + 17);

      this._addBtn(x, tabY, tabW, 34, tb.isTool ? `工具:${tb.name}` : `分类:${tb.name}`, () => {
        if (tb.isTool) game.selectTool(tb.id);
        else game.selectCategory(tb.id);
      });
    });

    // ---- Row 2: 设施建造卡片 / 地块检视卡片 / 拆除提示 ----
    const stripY = dockY + 49;
    const stripH = 108;

    if (game.tool === 'inspect') {
      this._renderInspectorStrip(ctx, game, stripY, stripH);
      return;
    }
    if (game.tool === 'bulldoze') {
      roundRect(ctx, 10, stripY, LOGICAL_W - 20, stripH, 12);
      ctx.fillStyle = 'rgba(69, 10, 10, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FECACA';
      ctx.font = `800 16px ${FONT}`;
      ctx.fillText('🚜 拆除模式已开启', LOGICAL_W / 2, stripY + 34);
      ctx.fillStyle = '#FCA5A5';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText('轻点地图上任意已建建筑即可拆除，自动返还 50% 建造成本', LOGICAL_W / 2, stripY + 60);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 11px ${FONT}`;
      ctx.fillText('提示：市政厅为城市核心不可拆除 · 拖动地图可平移视角', LOGICAL_W / 2, stripY + 84);
      return;
    }

    // 建造模式：展示当前分类的所有设施卡片（3~5 张全部一屏直显）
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
        ? 'rgba(14, 165, 233, 0.25)'
        : locked
          ? 'rgba(15, 23, 42, 0.72)'
          : 'rgba(30, 41, 59, 0.92)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#38BDF8' : locked ? 'rgba(100,116,139,0.3)' : 'rgba(148,163,184,0.28)';
      ctx.lineWidth = selected ? 2 : 1;
      ctx.stroke();

      // 迷你等距 2.5D 建筑预览图
      ctx.save();
      if (locked) ctx.globalAlpha = 0.45;
      const iconScale = list.length >= 5 ? 0.52 : 0.62;
      this._drawFacility(
        ctx,
        x + cardW / 2,
        stripY + 40,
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
      ctx.fillText(fac.short, x + cardW / 2, stripY + 67);

      // 费用或解锁状态
      if (locked) {
        ctx.fillStyle = '#F59E0B';
        ctx.font = `700 10px ${FONT}`;
        ctx.fillText(`🔒Lv.${fac.tier}解锁`, x + cardW / 2, stripY + 83);
      } else if (uniqueBuilt) {
        ctx.fillStyle = '#34D399';
        ctx.font = `700 10px ${FONT}`;
        ctx.fillText('✓ 已建成', x + cardW / 2, stripY + 83);
      } else {
        ctx.fillStyle = affordable ? '#FDE047' : '#F87171';
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(`$${fac.cost}`, x + cardW / 2, stripY + 83);
      }

      // 特性短签（完整显示，使用 maxWidth 防溢出，不硬截断 UTF-16 emoji）
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 9.5px ${FONT}`;
      ctx.fillText(fac.tag, x + cardW / 2, stripY + 98, cardW - 8);

      this._addBtn(x, stripY, cardW, stripH, `设施:${fac.short}`, () => game.selectFacility(fac.id));
    });
  }

  _renderInspectorStrip(ctx, game, stripY, stripH) {
    const eng = game.engine;
    const sel = game.selectedTile;
    const tile = sel ? eng.tileAt(sel.x, sel.y) : null;

    roundRect(ctx, 10, stripY, LOGICAL_W - 20, stripH, 12);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (!tile || !tile.building) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(
        tile ? `空地（${tile.terrain === 'water' ? '水域' : tile.terrain === 'sand' ? '沙滩' : tile.terrain === 'hill' ? '缓坡' : '草地'}）` : '🔍 检视模式 · 拖动地图浏览，轻点任意建筑查看详情',
        LOGICAL_W / 2,
        stripY + 34
      );
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText(
        `全城岗位 ${eng.stats.jobs} · 收入 $${eng.stats.revenue}/日 · 维护 $${eng.stats.upkeep}/日 · 净收支 ${eng.stats.netIncome >= 0 ? '+' : ''}$${eng.stats.netIncome}`,
        LOGICAL_W / 2,
        stripY + 64
      );
      ctx.fillStyle = '#38BDF8';
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText('提示：点击下方任意分类标签即可立刻开始建造对应市政设施', LOGICAL_W / 2, stripY + 88);
      return;
    }

    const b = tile.building;
    const def = FACILITY_MAP[b.id];
    const up = eng.getUpgradeInfo(tile.x, tile.y);

    // 左侧迷你 2.5D 图标
    this._drawFacility(ctx, 52, stripY + 62, ISO_TW * 0.65, ISO_TH * 0.65, b, 0, game.vfx.time);

    // 中部详情文字
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 15px ${FONT}`;
    const lvStr = def.zone || b.id === 'city_hall' ? ` Lv.${b.level}` : '';
    ctx.fillText(`${def.name}${lvStr}`, 94, stripY + 23);

    // 状态胶囊（水、电、路、幸福）
    const badges = [
      [b.powered ? '⚡有电' : '⚡缺电', b.powered ? '#4ADE80' : '#F87171'],
      [b.watered ? '💧有水' : '💧缺水', b.watered ? '#38BDF8' : '#FB923C'],
      [b.hasRoad ? '🛣通路' : '🛣无路', b.hasRoad ? '#A7F3D0' : '#FBBF24'],
      [`☺${b.happiness}%`, b.happiness >= 70 ? '#4ADE80' : '#FBBF24'],
    ];
    let bx = 94;
    ctx.font = `700 10px ${FONT}`;
    for (const [txt, col] of badges) {
      const tw = ctx.measureText(txt).width + 10;
      roundRect(ctx, bx, stripY + 38, tw, 20, 6);
      ctx.fillStyle = 'rgba(15,23,42,0.8)';
      ctx.fill();
      ctx.fillStyle = col;
      ctx.fillText(txt, bx + 5, stripY + 48);
      bx += tw + 5;
    }

    // 详情数值行
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 11px ${FONT}`;
    let detail = def.desc.slice(0, 22);
    if (def.zone === 'R') detail = `居民 ${Math.round(b.pop)}/${def.popCap[b.level - 1]} · 升级进度 ${Math.round(b.growth)}%`;
    else if (def.zone === 'C' || def.zone === 'I') detail = `岗位 ${Math.round(b.jobs)}/${def.jobsCap[b.level - 1]} · 地价 ${b.landValue} · 污染 ${b.pollution}`;
    else if (def.powerGen) detail = `供电 +${def.powerGen} MW · 维护 $${def.upkeep}/日`;
    else if (def.waterGen) detail = `供水 +${def.waterGen} kL · 维护 $${def.upkeep}/日`;
    else if (def.radius) detail = `覆盖半径 ${def.radius} 格 · 维护 $${def.upkeep}/日`;
    ctx.fillText(detail, 94, stripY + 74);

    // 公共服务覆盖提示
    const idx = tile.idx;
    const covList = [
      eng.fields.fire[idx] > 0.18 ? '消防✓' : '',
      eng.fields.police[idx] > 0.18 ? '治安✓' : '',
      eng.fields.health[idx] > 0.18 ? '医疗✓' : '',
      eng.fields.edu[idx] > 0.18 ? '教育✓' : '',
      eng.fields.park[idx] > 0.18 ? '绿地✓' : '',
    ].filter(Boolean);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 10px ${FONT}`;
    ctx.fillText(covList.length ? `覆盖：${covList.join(' ')}` : '暂无公共服务覆盖（可建公园/消防局）', 94, stripY + 94);

    // 右侧操作按钮（升级 / 拆除）
    const btnX = LOGICAL_W - 104;
    if (up.cost) {
      roundRect(ctx, btnX, stripY + 14, 84, 36, 9);
      ctx.fillStyle = up.canUpgrade ? '#10B981' : 'rgba(51,65,85,0.85)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = up.canUpgrade ? '#FFFFFF' : '#94A3B8';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`升级 $${up.cost}`, btnX + 42, stripY + 32);
      this._addBtn(btnX, stripY + 14, 84, 36, '升级建筑', () => game.upgradeSelected(), !up.canUpgrade);
    }

    if (!def.indestructible) {
      const dy = up.cost ? stripY + 58 : stripY + 36;
      roundRect(ctx, btnX, dy, 84, 36, 9);
      ctx.fillStyle = 'rgba(185, 28, 28, 0.88)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEE2E2';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`拆除 +$${Math.round(def.cost * 0.5)}`, btnX + 42, dy + 18);
      this._addBtn(btnX, dy, 84, 36, '拆除当前', () => game.bulldozeSelected());
    }
  }

  // ============ 6. 庆典/提示横幅 ============

  _renderBanners(ctx, game) {
    game.vfx.banners.forEach((b, i) => {
      const a = b.t < 0.2 ? b.t / 0.2 : b.t > b.dur - 0.35 ? Math.max(0, (b.dur - b.t) / 0.35) : 1;
      const y = TOP_HUD_H + 54 + i * 54;
      ctx.save();
      ctx.globalAlpha = a;
      roundRect(ctx, 74, y, LOGICAL_W - 148, 46, 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fill();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = b.color;
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText(b.text, LOGICAL_W / 2, y + (b.sub ? 17 : 23));
      if (b.sub) {
        ctx.fillStyle = '#E2E8F0';
        ctx.font = `600 11px ${FONT}`;
        ctx.fillText(b.sub, LOGICAL_W / 2, y + 35);
      }
      ctx.restore();
    });
  }

  // ============ 7. 弹窗：市政财政与法令 ============

  _renderPolicyModal(ctx, game, H) {
    const eng = game.engine;
    const st = eng.stats;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 440;
    const mh = Math.min(620, H - 70);
    const mx = (LOGICAL_W - mw) / 2;
    const my = (H - mh) / 2;

    roundRect(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 标题与关闭
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText('🏛 市政财政与法令', mx + 20, my + 28);
    this._drawCloseBtn(ctx, mx + mw - 46, my + 12, () => game.closeOverlay());
    ctx.textAlign = 'left';

    // 收支明细卡片
    const revY = my + 54;
    roundRect(ctx, mx + 16, revY, mw - 32, 92, 12);
    ctx.fillStyle = 'rgba(30,41,59,0.85)';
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

    // 税率三档调节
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
      ctx.font = `600 10px ${FONT}`;
      ctx.fillText(tx.desc.slice(0, 9), bx + tw / 2, taxY + 50);
      this._addBtn(bx, taxY + 14, tw, 48, `税率:${tx.rate}%`, () => game.setTaxRate(tx.rate));
    });

    // 5 项市政法令开关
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

    // 底部发行市政债应急融资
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

  // ============ 8. 弹窗：市长任期晋升与任务 ============

  _renderQuestsModal(ctx, game, H) {
    const eng = game.engine;
    const curTier = MAYOR_TIERS[Math.max(0, eng.mayorTier - 1)];
    const nextTier = MAYOR_TIERS[eng.mayorTier] || null;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 440;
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

    // 市长头衔与下一级晋升卡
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
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText('🏆 已荣膺最高「国际名城」传奇市长！', mx + 28, ty + 56);
    }

    // 8 项市政任务（分页或紧凑展示全部 8 项）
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

  // ============ 9. 弹窗：市民请愿决策 ============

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

    // 简单换行展示事件描述
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 13px ${FONT}`;
    const desc = ev.desc;
    const line1 = desc.slice(0, 24);
    const line2 = desc.slice(24);
    ctx.fillText(line1, mx + 22, my + 96);
    if (line2) ctx.fillText(line2, mx + 22, my + 118);

    // 方案 A
    roundRect(ctx, mx + 20, my + 150, mw - 40, 50, 12);
    ctx.fillStyle = '#0284C7';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText(ev.choiceA.label, mx + mw / 2, my + 175);
    this._addBtn(mx + 20, my + 150, mw - 40, 50, '批示A', () => game.resolveEvent('A'));

    // 方案 B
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

  // ============ 10. 弹窗：市长菜单 ============

  _renderMenuModal(ctx, game, H) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, LOGICAL_W, H);

    const mw = 340;
    const mh = 320;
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

    const items = [
      { label: '继续治理城市', col: '#10B981', fn: () => game.closeOverlay() },
      { label: '保存并查看财政法令', col: '#0284C7', fn: () => game.openOverlay('policy') },
      { label: '重建当前地形新城市', col: '#D97706', fn: () => game.startNewCity(game.engine.mapId) },
      { label: '保存并返回首页', col: '#475569', fn: () => game.goHome() },
    ];

    items.forEach((it, idx) => {
      const y = my + 68 + idx * 58;
      roundRect(ctx, mx + 24, y, mw - 48, 46, 12);
      ctx.fillStyle = it.col;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText(it.label, mx + mw / 2, y + 23);
      this._addBtn(mx + 24, y, mw - 48, 46, it.label, it.fn);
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
