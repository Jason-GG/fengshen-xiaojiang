// Canvas 新国风·青墨鎏金绘制引擎与原创矢量美术（封神小将 · 零外部图片或字体文件）
import {
  W,
  PALETTE as C,
  RARITIES,
  TIER_RARITY,
  HERO_MAP,
  TROOP_MAP,
  WEAPON_MAP,
  GRID_COLS,
  GRID_ROWS,
  getTroopTierByCopies,
  getTroopPower,
} from './config.js';

export const FONT_SANS =
  "'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC','Helvetica Neue',sans-serif";
export const FONT_CALLI =
  "'Kaiti SC','STKaiti','KaiTi','Songti SC','Noto Serif SC','SimSun',serif";

const TAU = Math.PI * 2;

// 轻量缓存程序化宣丝纹理（按 ctx 弱引用缓存，零外部资产且兼容微信小游戏）
const _paperPatternCache = new WeakMap();
let _paperTileCanvas = null;

function _getPaperTile() {
  if (_paperTileCanvas) return _paperTileCanvas;
  try {
    let tile = null;
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      tile = document.createElement('canvas');
    } else if (typeof wx !== 'undefined' && typeof wx.createCanvas === 'function') {
      tile = wx.createCanvas();
    }
    if (!tile) return null;
    tile.width = 96;
    tile.height = 96;
    const tctx = tile.getContext && tile.getContext('2d');
    if (!tctx) return null;

    // 细微宣丝横纬与纵经交织
    tctx.strokeStyle = 'rgba(72, 88, 82, 0.032)';
    tctx.lineWidth = 1;
    for (let y = 3; y < 96; y += 6) {
      tctx.beginPath();
      tctx.moveTo(0, y + 0.5);
      tctx.lineTo(96, y + 0.5);
      tctx.stroke();
    }
    tctx.strokeStyle = 'rgba(255, 252, 240, 0.045)';
    for (let x = 4; x < 96; x += 12) {
      tctx.beginPath();
      tctx.moveTo(x + 0.5, 0);
      tctx.lineTo(x + 0.5, 96);
      tctx.stroke();
    }
    // 矿物金砂与宣纸微纤点
    for (let i = 0; i < 36; i++) {
      const px = (i * 37 + 11) % 94;
      const py = (i * 53 + 7) % 94;
      tctx.fillStyle = i % 5 === 0 ? 'rgba(218, 178, 92, 0.055)' : 'rgba(62, 74, 68, 0.045)';
      tctx.fillRect(px, py, (i % 3) + 1, 1.1);
    }
    _paperTileCanvas = tile;
    return tile;
  } catch (e) {
    return null;
  }
}

function _getPaperPattern(ctx) {
  if (!ctx || typeof ctx.createPattern !== 'function') return null;
  if (_paperPatternCache.has(ctx)) return _paperPatternCache.get(ctx);
  const tile = _getPaperTile();
  if (!tile) {
    _paperPatternCache.set(ctx, null);
    return null;
  }
  try {
    const pat = ctx.createPattern(tile, 'repeat') || null;
    _paperPatternCache.set(ctx, pat);
    return pat;
  } catch (e) {
    _paperPatternCache.set(ctx, null);
    return null;
  }
}

// ---------- 基础图形与现代国风 UI 原语 ----------
export function rr(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRR(ctx, x, y, w, h, r, stroke, lw = 1.5) {
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

export function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawStar(ctx, cx, cy, outer, inner, points = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// 精修柔边描字（保留接口兼容，默认收细外框，杜绝厚重糊黑边）
export function strokeTextBold(ctx, text, x, y, fill, stroke = 'rgba(18, 24, 30, 0.82)', lw = 2.6) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(1.2, lw * 0.82);
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// 精致投影清晰字（用于牌匾、胶囊、弹窗正文字体）
export function drawCleanText(ctx, text, x, y, fill, shadowColor = 'rgba(10, 16, 22, 0.48)', offsetY = 1.2) {
  ctx.save();
  if (shadowColor) {
    ctx.fillStyle = shadowColor;
    ctx.fillText(text, x, y + offsetY);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// 金丝回纹角饰（牌匾四角微雕）
export function drawCornerFiligree(ctx, x, y, w, h, len = 10, color = 'rgba(229, 180, 76, 0.72)', inset = 6) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  const x1 = x + inset;
  const y1 = y + inset;
  const x2 = x + w - inset;
  const y2 = y + h - inset;
  ctx.beginPath();
  // 左上
  ctx.moveTo(x1, y1 + len);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x1 + len, y1);
  // 右上
  ctx.moveTo(x2 - len, y1);
  ctx.lineTo(x2, y1);
  ctx.lineTo(x2, y1 + len);
  // 左下
  ctx.moveTo(x1, y2 - len);
  ctx.lineTo(x1, y2);
  ctx.lineTo(x1 + len, y2);
  // 右下
  ctx.moveTo(x2 - len, y2);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2, y2 - len);
  ctx.stroke();
  ctx.restore();
}

// 磨砂墨漆玻璃胶囊（顶栏、计时器、状态微章）
export function drawLacquerCapsule(ctx, x, y, w, h, opts = {}) {
  const {
    radius = h / 2,
    border = 'rgba(229, 180, 76, 0.56)',
    bgTop = 'rgba(30, 44, 56, 0.9)',
    bgBot = 'rgba(15, 23, 32, 0.92)',
    shadow = true,
  } = opts;
  ctx.save();
  if (shadow) {
    fillRR(ctx, x, y + 2.5, w, h, radius, 'rgba(8, 13, 18, 0.34)');
  }
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  fillRR(ctx, x, y, w, h, radius, g);
  // 顶部 1px 内高光
  ctx.save();
  rr(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(0, radius - 1));
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 250, 232, 0.14)';
  ctx.fillRect(x + 2, y + 1, w - 4, 1.4);
  ctx.restore();
  strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius, border, 1.2);
  ctx.restore();
}

// 磨砂墨漆圆形徽章底座（左侧快捷按钮 / 关闭按钮）
export function drawLacquerMedallion(ctx, cx, cy, r, opts = {}) {
  const {
    border = 'rgba(229, 180, 76, 0.72)',
    bgTop = '#243544',
    bgBot = '#121C26',
    innerRing = 'rgba(255, 245, 210, 0.16)',
  } = opts;
  ctx.save();
  // 柔和投影
  circle(ctx, cx, cy + 2.6, r, 'rgba(8, 13, 18, 0.38)');
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  circle(ctx, cx, cy, r, g);
  // 上半弧微高光
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.2, 0, TAU);
  ctx.clip();
  const shine = ctx.createLinearGradient(cx, cy - r, cx, cy);
  shine.addColorStop(0, 'rgba(255, 252, 238, 0.24)');
  shine.addColorStop(1, 'rgba(255, 252, 238, 0)');
  ctx.fillStyle = shine;
  ctx.fillRect(cx - r, cy - r, r * 2, r);
  ctx.restore();
  // 外金丝环 + 内微环
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.5, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = innerRing;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3.2, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

// 现代微胶囊标签（替代原始 [主动]/[被动] 与杂乱图例）
export function drawPillBadge(ctx, x, y, w, h, text, opts = {}) {
  const {
    bg = 'rgba(22, 34, 44, 0.85)',
    border = 'rgba(229, 180, 76, 0.5)',
    textColor = '#FFF5D6',
    fontSize = 11,
    dotColor = null,
    fontWeight = '800',
  } = opts;
  ctx.save();
  const r = h / 2;
  fillRR(ctx, x, y, w, h, r, bg);
  strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r, border, 1.1);
  ctx.font = `${fontWeight} ${fontSize}px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  if (dotColor) {
    circle(ctx, x + 8.5, y + h / 2, 3.2, dotColor);
    ctx.textAlign = 'left';
    ctx.fillText(text, x + 15, y + h / 2 + 0.5);
  } else {
    ctx.textAlign = 'center';
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  }
  ctx.restore();
}

// 精致纤细进度条（无文字叠加冲突）
export function drawSlimProgressBar(ctx, x, y, w, h, ratio, opts = {}) {
  const {
    trackBg = 'rgba(10, 16, 22, 0.82)',
    fillTop = '#FFE89A',
    fillBot = '#D68A1C',
    border = 'rgba(229, 180, 76, 0.35)',
  } = opts;
  const clamped = Math.max(0, Math.min(1, ratio));
  const r = h / 2;
  ctx.save();
  fillRR(ctx, x, y, w, h, r, trackBg);
  if (clamped > 0.005) {
    const fw = Math.max(h, (w - 2) * clamped);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, fillBot);
    g.addColorStop(0.55, fillTop);
    g.addColorStop(1, fillBot);
    fillRR(ctx, x + 1, y + 1, Math.min(w - 2, fw), h - 2, Math.max(1, r - 1), g);
    // 顶部细高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.fillRect(x + r, y + 1.2, Math.max(0, Math.min(w - 2, fw) - r * 1.4), 1.3);
  }
  strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r, border, 1);
  ctx.restore();
}

// 朱红方印章（书名落款「封」）
export function drawSealStamp(ctx, cx, cy, char = '封', size = 20) {
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  fillRR(ctx, -half, -half, size, size, 3.5, '#C42E24');
  strokeRR(ctx, -half + 0.8, -half + 0.8, size - 1.6, size - 1.6, 3, '#F8D49A', 1.1);
  ctx.font = `900 ${Math.round(size * 0.64)}px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFF5E0';
  ctx.fillText(char, 0, 0.8);
  ctx.restore();
}

// 飘逸金玉灵气光点（低耗动态氛围）
export function drawSpiritMotes(ctx, H, t = 0, opts = {}) {
  const { count = 16, yMin = 50, yMax = H - 60, alphaScale = 1 } = opts;
  const span = Math.max(120, yMax - yMin);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 73.13 + 17;
    const speed = 7 + (i % 5) * 3.2;
    const rawY = (seed * 19 - t * speed) % span;
    const py = yMin + (rawY < 0 ? rawY + span : rawY);
    const baseX = ((i * 89 + 37) % (W - 36)) + 18;
    const px = baseX + Math.sin(t * (0.7 + (i % 4) * 0.22) + seed) * 14;
    const pulse = 0.45 + 0.55 * Math.sin(t * 2.1 + seed);
    const rad = 1.6 + (i % 3) * 0.9;
    const isGold = i % 3 !== 0;

    ctx.globalAlpha = pulse * 0.52 * alphaScale;
    const g = ctx.createRadialGradient(px, py, 0.2, px, py, rad * 3.4);
    g.addColorStop(0, isGold ? 'rgba(255, 242, 184, 0.95)' : 'rgba(156, 246, 210, 0.92)');
    g.addColorStop(0.5, isGold ? 'rgba(235, 185, 76, 0.35)' : 'rgba(66, 198, 152, 0.3)');
    g.addColorStop(1, 'rgba(255, 242, 184, 0)');
    circle(ctx, px, py, rad * 3.4, g);
    ctx.globalAlpha = pulse * 0.85 * alphaScale;
    circle(ctx, px, py, rad * 0.65, isGold ? '#FFF8D6' : '#DCFFF0');
  }
  ctx.restore();
}

// ---------- 常用小图标 ----------
export function drawCoinIcon(ctx, cx, cy, r = 11) {
  ctx.save();
  const g = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#FFF7C4');
  g.addColorStop(0.55, '#F0BE42');
  g.addColorStop(1, '#9E620C');
  circle(ctx, cx, cy, r, g);
  ctx.strokeStyle = '#6E4106';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 248, 200, 0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.72, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#734408';
  ctx.fillRect(cx - r * 0.22, cy - r * 0.22, r * 0.44, r * 0.44);
  ctx.fillStyle = '#FFF5C4';
  ctx.fillRect(cx - r * 0.17, cy - r * 0.17, r * 0.34, r * 0.34);
  ctx.restore();
}

// 仙玉图标（高贵青翠多面晶玉，用于内购与抽卡）
export function drawJadeIcon(ctx, cx, cy, r = 11) {
  ctx.save();
  ctx.translate(cx, cy);
  // 柔光背晕
  const halo = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.45);
  halo.addColorStop(0, 'rgba(96, 245, 255, 0.5)');
  halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
  circle(ctx, 0, 0, r * 1.45, halo);

  // 六角晶玉主体
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#E0FFFF');
  g.addColorStop(0.35, '#4CE8E0');
  g.addColorStop(0.75, '#0FA3B1');
  g.addColorStop(1, '#095870');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.82, -r * 0.35);
  ctx.lineTo(r * 0.82, r * 0.35);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.82, r * 0.35);
  ctx.lineTo(-r * 0.82, -r * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#E8FFFF';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // 内晶面高光
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.72);
  ctx.lineTo(r * 0.45, -r * 0.2);
  ctx.lineTo(0, r * 0.15);
  ctx.lineTo(-r * 0.45, -r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 封神宝匣图标（朱金华丽神兵宝箱）
export function drawChestIcon(ctx, cx, cy, r = 16) {
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, -2, 2, 0, 0, r * 1.35);
  glow.addColorStop(0, 'rgba(255, 224, 118, 0.58)');
  glow.addColorStop(1, 'rgba(255, 180, 50, 0)');
  circle(ctx, 0, 0, r * 1.35, glow);

  const w = r * 1.65;
  const h = r * 1.25;
  // 箱身
  const bodyG = ctx.createLinearGradient(0, -h * 0.2, 0, h * 0.55);
  bodyG.addColorStop(0, '#B82E22');
  bodyG.addColorStop(1, '#5E110E');
  fillRR(ctx, -w / 2, -h * 0.1, w, h * 0.65, 4, bodyG);
  // 弧顶盖
  const lidG = ctx.createLinearGradient(0, -h * 0.58, 0, 0);
  lidG.addColorStop(0, '#F5CB5C');
  lidG.addColorStop(0.35, '#D9432E');
  lidG.addColorStop(1, '#8C1D14');
  fillRR(ctx, -w * 0.54, -h * 0.55, w * 1.08, h * 0.52, 5, lidG);
  // 鎏金包边与锁扣
  strokeRR(ctx, -w / 2, -h * 0.1, w, h * 0.65, 4, '#F5CB5C', 1.4);
  strokeRR(ctx, -w * 0.54, -h * 0.55, w * 1.08, h * 0.52, 5, '#FFE89E', 1.5);
  fillRR(ctx, -w * 0.14, -h * 0.18, w * 0.28, h * 0.36, 3, '#FFE88A');
  strokeRR(ctx, -w * 0.14, -h * 0.18, w * 0.28, h * 0.36, 3, '#8F560E', 1);
  circle(ctx, 0, 0, r * 0.14, '#E53935');
  ctx.restore();
}

// 商业化红点提醒（脉冲呼吸）
export function drawRedDot(ctx, x, y, t = 0) {
  ctx.save();
  const pulse = 1 + Math.sin(t * 6) * 0.16;
  circle(ctx, x, y, 7.5 * pulse, 'rgba(255, 68, 56, 0.35)');
  circle(ctx, x, y, 5.2, '#FF3B30');
  ctx.strokeStyle = '#FFF5E0';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, 5.2, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

// 激励广告 / VIP免广告小角标
export function drawAdBadge(ctx, cx, cy, isVip = false) {
  ctx.save();
  ctx.translate(cx, cy);
  if (isVip) {
    fillRR(ctx, -10, -7, 20, 14, 4, '#F5C445');
    strokeRR(ctx, -10, -7, 20, 14, 4, '#FFF7CC', 1);
    ctx.fillStyle = '#3B1E04';
    ctx.font = `900 9px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('免', 0, 0.5);
  } else {
    fillRR(ctx, -10, -7, 20, 14, 4, '#182A38');
    strokeRR(ctx, -10, -7, 20, 14, 4, '#FFE07A', 1.1);
    ctx.fillStyle = '#FFE07A';
    ctx.beginPath();
    ctx.moveTo(-3, -4);
    ctx.lineTo(5, 0);
    ctx.lineTo(-3, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// 首页商业化侧栏高质感图标集
export function drawLobbyIcon(ctx, kind, cx, cy, r = 15, t = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'signin') {
    // 七日登仙礼盒/日历
    fillRR(ctx, -r * 0.72, -r * 0.65, r * 1.44, r * 1.35, 4, '#FFF5DC');
    fillRR(ctx, -r * 0.72, -r * 0.65, r * 1.44, r * 0.44, 4, '#D93829');
    strokeRR(ctx, -r * 0.72, -r * 0.65, r * 1.44, r * 1.35, 4, '#F2C65E', 1.4);
    ctx.fillStyle = '#B8291E';
    ctx.font = `900 ${Math.round(r * 0.75)}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('7', 0, r * 0.24);
  } else if (kind === 'quest') {
    // 封神令战令勋章
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, '#FFE88A');
    g.addColorStop(1, '#B86E14');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.88);
    ctx.lineTo(r * 0.72, -r * 0.35);
    ctx.lineTo(r * 0.54, r * 0.78);
    ctx.lineTo(0, r * 0.92);
    ctx.lineTo(-r * 0.54, r * 0.78);
    ctx.lineTo(-r * 0.72, -r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFF7D6';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#4A1F06';
    ctx.font = `900 ${Math.round(r * 0.82)}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('令', 0, 1);
  } else if (kind === 'idle') {
    // 聚宝盆
    const shine = 0.5 + 0.5 * Math.sin(t * 4);
    circle(ctx, 0, -r * 0.25, r * 0.75, `rgba(255, 224, 110, ${0.22 + shine * 0.22})`);
    // 堆叠元宝
    circle(ctx, -r * 0.32, -r * 0.18, r * 0.28, '#FFE066');
    circle(ctx, r * 0.3, -r * 0.16, r * 0.28, '#F5B82E');
    circle(ctx, 0, -r * 0.34, r * 0.32, '#FFF0A0');
    // 铜金宝盆
    const potG = ctx.createLinearGradient(-r, 0, r, r);
    potG.addColorStop(0, '#F5C445');
    potG.addColorStop(0.5, '#C47514');
    potG.addColorStop(1, '#6E3808');
    ctx.fillStyle = potG;
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, -r * 0.08);
    ctx.lineTo(r * 0.78, -r * 0.08);
    ctx.quadraticCurveTo(r * 0.68, r * 0.75, 0, r * 0.75);
    ctx.quadraticCurveTo(-r * 0.68, r * 0.75, -r * 0.78, -r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFF0A8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (kind === 'firstCharge') {
    // 首充炎龙枪徽
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.1);
    glow.addColorStop(0, 'rgba(255, 130, 64, 0.75)');
    glow.addColorStop(1, 'rgba(255, 80, 40, 0)');
    circle(ctx, 0, 0, r * 1.1, glow);
    drawWeaponArt(ctx, 'huojianqiang', 0, 0, r * 2.2);
  } else if (kind === 'mall') {
    drawJadeIcon(ctx, 0, 0, r * 0.78);
  } else if (kind === 'gacha') {
    drawChestIcon(ctx, 0, 1, r * 0.76);
  } else if (kind === 'share') {
    // 分享礼盒/玉羽
    fillRR(ctx, -r * 0.65, -r * 0.48, r * 1.3, r * 1.05, 4, '#E04236');
    strokeRR(ctx, -r * 0.65, -r * 0.48, r * 1.3, r * 1.05, 4, '#FFE89E', 1.3);
    ctx.fillStyle = '#FFE484';
    ctx.fillRect(-r * 0.14, -r * 0.48, r * 0.28, r * 1.05);
    ctx.fillRect(-r * 0.65, -r * 0.08, r * 1.3, r * 0.24);
    circle(ctx, -r * 0.26, -r * 0.56, r * 0.22, '#FFE484');
    circle(ctx, r * 0.26, -r * 0.56, r * 0.22, '#FFE484');
  }
  ctx.restore();
}

// 7×4 战棋卡片与备战槽微型武装徽章（替代枯燥纯黑字）
export function drawTroopMiniEmblem(ctx, troopId, cx, cy, r = 14, isPlayer = true) {
  ctx.save();
  ctx.translate(cx, cy);
  const accent = isPlayer ? '#5CE5C8' : '#FF7B72';
  const metal = isPlayer ? '#E8F7FF' : '#FFE4DC';
  const gold = '#F5CB5C';

  if (troopId === 'blade') {
    // 鎏金战刀
    ctx.rotate(-0.42);
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(-r * 0.15, r * 0.35);
    ctx.lineTo(-r * 0.22, -r * 0.65);
    ctx.quadraticCurveTo(r * 0.36, -r * 0.85, r * 0.34, -r * 0.22);
    ctx.lineTo(r * 0.14, r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    fillRR(ctx, -r * 0.38, r * 0.28, r * 0.76, r * 0.18, 2, gold);
    fillRR(ctx, -r * 0.11, r * 0.44, r * 0.22, r * 0.38, 2, '#9E2A22');
  } else if (troopId === 'archer') {
    // 碧玉神弓 + 光箭
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-r * 0.22, 0, r * 0.72, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, -r * 0.68);
    ctx.lineTo(-r * 0.56, 0);
    ctx.lineTo(-r * 0.12, r * 0.68);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, 0);
    ctx.lineTo(r * 0.75, 0);
    ctx.stroke();
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.moveTo(r * 0.9, 0);
    ctx.lineTo(r * 0.48, -r * 0.24);
    ctx.lineTo(r * 0.48, r * 0.24);
    ctx.closePath();
    ctx.fill();
  } else if (troopId === 'shield') {
    // 金龙玄铁巨盾
    const sg = ctx.createLinearGradient(-r * 0.6, -r * 0.7, r * 0.6, r * 0.8);
    sg.addColorStop(0, isPlayer ? '#387892' : '#9E322C');
    sg.addColorStop(1, isPlayer ? '#163448' : '#4C1414');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.82);
    ctx.lineTo(r * 0.68, -r * 0.46);
    ctx.lineTo(r * 0.54, r * 0.36);
    ctx.lineTo(0, r * 0.88);
    ctx.lineTo(-r * 0.54, r * 0.36);
    ctx.lineTo(-r * 0.68, -r * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    // 盾心玉珠
    circle(ctx, 0, -r * 0.05, r * 0.26, accent);
    circle(ctx, 0, -r * 0.05, r * 0.13, '#FFF8D6');
  } else {
    // 红缨疾风长枪
    ctx.rotate(-0.55);
    ctx.strokeStyle = '#C68834';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.lineTo(0, -r * 0.38);
    ctx.stroke();
    // 红缨
    ctx.fillStyle = '#E63B2E';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.32);
    ctx.lineTo(-r * 0.32, r * 0.06);
    ctx.lineTo(r * 0.32, r * 0.06);
    ctx.closePath();
    ctx.fill();
    // 枪尖
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.94);
    ctx.lineTo(r * 0.24, -r * 0.32);
    ctx.lineTo(-r * 0.24, -r * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPeachIcon(ctx, cx, cy, r = 16) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#2F9E64';
  ctx.beginPath();
  ctx.ellipse(-r * 0.46, r * 0.44, r * 0.48, r * 0.23, -0.45, 0, TAU);
  ctx.ellipse(r * 0.46, r * 0.44, r * 0.48, r * 0.23, 0.45, 0, TAU);
  ctx.fill();
  const grad = ctx.createRadialGradient(-r * 0.24, -r * 0.28, r * 0.08, 0, 0, r);
  grad.addColorStop(0, '#FFFDF2');
  grad.addColorStop(0.45, '#FFB2A0');
  grad.addColorStop(0.85, '#E4525C');
  grad.addColorStop(1, '#A82638');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.92);
  ctx.bezierCurveTo(r * 0.94, -r * 0.44, r * 0.95, r * 0.72, 0, r * 0.85);
  ctx.bezierCurveTo(-r * 0.95, r * 0.72, -r * 0.94, -r * 0.44, 0, -r * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(116, 36, 38, 0.75)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // 仙桃高光点
  ellipse(ctx, -r * 0.25, -r * 0.16, r * 0.16, r * 0.26, 'rgba(255, 255, 255, 0.48)', -0.35);
  ctx.restore();
}

export function drawStaminaIcon(ctx, cx, cy, r = 11) {
  ctx.save();
  ctx.translate(cx, cy);
  const g = ctx.createLinearGradient(-r * 0.5, -r, r * 0.5, r);
  g.addColorStop(0, '#C8FFE0');
  g.addColorStop(0.5, '#46C782');
  g.addColorStop(1, '#196B44');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, r * 0.28, r * 0.64, 0, TAU);
  ctx.arc(0, -r * 0.4, r * 0.37, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#12462E';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  fillRR(ctx, -r * 0.34, -r * 0.16, r * 0.68, r * 0.18, 1.5, '#F5CE6B');
  circle(ctx, -r * 0.18, r * 0.16, r * 0.14, 'rgba(255, 255, 255, 0.42)');
  ctx.restore();
}

export function drawGearIcon(ctx, cx, cy, r = 14) {
  ctx.save();
  ctx.translate(cx, cy);
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#FFF2C6');
  g.addColorStop(0.55, '#D8B268');
  g.addColorStop(1, '#8C682C');
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(34, 24, 14, 0.72)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  const teeth = 8;
  for (let i = 0; i < teeth * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.74;
    const a = (i * Math.PI) / teeth;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  circle(ctx, 0, 0, r * 0.36, '#182430');
  ctx.strokeStyle = '#F2D28B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawRecycleIcon(ctx, cx, cy, size = 18) {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  fillRR(ctx, -s * 0.65, -s * 0.35, s * 1.3, s * 1.15, 2.5, '#5C3210');
  fillRR(ctx, -s * 0.82, -s * 0.62, s * 1.64, s * 0.25, 2, '#3D2008');
  fillRR(ctx, -s * 0.32, -s * 0.86, s * 0.64, s * 0.24, 2, '#3D2008');
  ctx.strokeStyle = '#FFF0B2';
  ctx.lineWidth = 1.4;
  for (const dx of [-s * 0.28, 0, s * 0.28]) {
    ctx.beginPath();
    ctx.moveTo(dx, -s * 0.12);
    ctx.lineTo(dx, s * 0.55);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawShovelIcon(ctx, cx, cy, size = 34) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.68);
  ctx.strokeStyle = '#382010';
  ctx.lineWidth = size * 0.15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, 0);
  ctx.lineTo(size * 0.12, 0);
  ctx.stroke();
  ctx.strokeStyle = '#D69E5A';
  ctx.lineWidth = size * 0.09;
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, 0);
  ctx.lineTo(size * 0.12, 0);
  ctx.stroke();
  ctx.strokeStyle = '#6B421E';
  ctx.lineWidth = size * 0.075;
  ctx.beginPath();
  ctx.arc(-size * 0.44, 0, size * 0.11, -Math.PI / 2, Math.PI / 2, true);
  ctx.stroke();
  const bladeGrad = ctx.createLinearGradient(size * 0.08, -size * 0.22, size * 0.46, size * 0.22);
  bladeGrad.addColorStop(0, '#F0F6FA');
  bladeGrad.addColorStop(0.55, '#B6C6D2');
  bladeGrad.addColorStop(1, '#6E808E');
  ctx.fillStyle = bladeGrad;
  ctx.strokeStyle = '#24313B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(size * 0.08, -size * 0.23);
  ctx.lineTo(size * 0.34, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.55, 0, size * 0.34, size * 0.2);
  ctx.lineTo(size * 0.08, size * 0.23);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.fillRect(size * 0.14, -size * 0.13, size * 0.19, size * 0.065);
  ctx.restore();
}

export function drawCampfire(ctx, cx, cy, size = 34, t = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.65);
  glow.addColorStop(0, 'rgba(255, 212, 108, 0.52)');
  glow.addColorStop(0.6, 'rgba(255, 140, 42, 0.18)');
  glow.addColorStop(1, 'rgba(255, 140, 42, 0)');
  circle(ctx, 0, 0, size * 0.65, glow);

  ellipse(ctx, 0, size * 0.26, size * 0.38, size * 0.13, 'rgba(60, 38, 22, 0.36)');
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4A2811';
  ctx.lineWidth = size * 0.16;
  ctx.beginPath();
  ctx.moveTo(-size * 0.36, size * 0.28);
  ctx.lineTo(size * 0.36, size * 0.08);
  ctx.moveTo(size * 0.36, size * 0.28);
  ctx.lineTo(-size * 0.36, size * 0.08);
  ctx.stroke();
  ctx.strokeStyle = '#995A2B';
  ctx.lineWidth = size * 0.095;
  ctx.stroke();

  const sway = Math.sin(t * 8.5) * 2.4;
  const sway2 = Math.cos(t * 11) * 1.8;
  ctx.fillStyle = '#E04222';
  ctx.beginPath();
  ctx.moveTo(-size * 0.33, size * 0.17);
  ctx.bezierCurveTo(-size * 0.38, -size * 0.14, -size * 0.14, -size * 0.34, sway, -size * 0.52);
  ctx.bezierCurveTo(size * 0.18, -size * 0.34, size * 0.38, -size * 0.14, size * 0.33, size * 0.17);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFA02C';
  ctx.beginPath();
  ctx.moveTo(-size * 0.22, size * 0.16);
  ctx.quadraticCurveTo(-size * 0.24, -size * 0.12, sway2, -size * 0.36);
  ctx.quadraticCurveTo(size * 0.24, -size * 0.12, size * 0.22, size * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFF49C';
  ctx.beginPath();
  ctx.moveTo(-size * 0.12, size * 0.14);
  ctx.quadraticCurveTo(-size * 0.13, -size * 0.04, sway * 0.4, -size * 0.21);
  ctx.quadraticCurveTo(size * 0.13, -size * 0.04, size * 0.12, size * 0.14);
  ctx.closePath();
  ctx.fill();

  circle(ctx, sway * 1.2, -size * 0.56 - ((t * 18) % 6), 1.6, '#FFE066');
  circle(ctx, -size * 0.18 + sway2, -size * 0.44 - ((t * 14 + 3) % 6), 1.2, '#FF9638');
  ctx.restore();
}

// ---------- 新国风青绿水墨山水背景（四层青黛远山 + 朝霞金边 + 宣丝纹理 + 灵气飘尘） ----------
export function drawInkMountainLayer(ctx, yBase, peaks, topColor, botColor, alpha = 1, rimColor = null) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const minY = Math.min(yBase, ...peaks.map((p) => p[1])) - 24;
  const g = ctx.createLinearGradient(0, minY, 0, yBase + 165);
  g.addColorStop(0, topColor);
  g.addColorStop(0.62, botColor);
  g.addColorStop(1, 'rgba(232, 240, 232, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, yBase + 220);
  ctx.lineTo(0, yBase);
  for (let i = 0; i < peaks.length; i++) {
    const [px, py] = peaks[i];
    const prev = i === 0 ? [0, yBase] : peaks[i - 1];
    const cx = (prev[0] + px) / 2;
    ctx.quadraticCurveTo(cx, Math.min(prev[1], py) - 22, px, py);
  }
  ctx.lineTo(W, yBase + 220);
  ctx.closePath();
  ctx.fill();

  // 朝霞金青脊线微光
  if (rimColor) {
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    for (let i = 0; i < peaks.length; i++) {
      const [px, py] = peaks[i];
      const prev = i === 0 ? [0, yBase] : peaks[i - 1];
      const cx = (prev[0] + px) / 2;
      ctx.quadraticCurveTo(cx, Math.min(prev[1], py) - 22, px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawInkCloud(ctx, x, y, s = 1, alpha = 0.42) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(x, y - 16 * s, x, y + 14 * s);
  g.addColorStop(0, '#FFFEF8');
  g.addColorStop(0.6, 'rgba(244, 248, 240, 0.65)');
  g.addColorStop(1, 'rgba(220, 234, 226, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, 52 * s, 13 * s, 0, 0, TAU);
  ctx.ellipse(x - 28 * s, y + 4 * s, 32 * s, 10 * s, 0, 0, TAU);
  ctx.ellipse(x + 30 * s, y + 3.5 * s, 34 * s, 9 * s, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawPaperGrain(ctx, H) {
  const pat = _getPaperPattern(ctx);
  if (pat) {
    ctx.save();
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.fillStyle = 'rgba(72, 86, 80, 0.04)';
  for (let i = 0; i < 42; i++) {
    const px = ((i * 97 + 23) % 468) + 6;
    const py = ((i * 173 + 41) % Math.max(200, Math.floor(H - 20))) + 10;
    ctx.fillRect(px, py, (i % 3) + 1.5, 1.2);
  }
  ctx.restore();
}

// 古风太极八卦暗纹阵图（居中微淡映于战场宣纸之上）
function drawArenaFormationWatermark(ctx, cx, cy, r, t = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = 0.085;
  ctx.strokeStyle = '#365852';
  ctx.lineWidth = 1.4;

  // 外双环
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, TAU);
  ctx.stroke();

  // 八卦卦象短横线（极缓顺时针流转）
  ctx.save();
  ctx.rotate(t * 0.03);
  const trigrams = [
    [1, 1, 1],
    [0, 1, 1],
    [1, 0, 1],
    [0, 0, 1],
    [1, 1, 0],
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    const bars = trigrams[i];
    for (let b = 0; b < 3; b++) {
      const y = -r * (0.87 + b * 0.045);
      ctx.beginPath();
      if (bars[b]) {
        ctx.moveTo(-11, y);
        ctx.lineTo(11, y);
      } else {
        ctx.moveTo(-11, y);
        ctx.lineTo(-2.5, y);
        ctx.moveTo(2.5, y);
        ctx.lineTo(11, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // 中心八角演阵星芒与太极圈
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#9C7B32';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-r * 0.78, 0);
  ctx.lineTo(r * 0.78, 0);
  ctx.moveTo(0, -r * 0.78);
  ctx.lineTo(0, r * 0.78);
  ctx.stroke();
  ctx.restore();
}

// 烽火铜鼎（战场两侧跃动仙火，营造史诗演武氛围）
function drawWarBrazier(ctx, x, y, t = 0, isPlayer = true) {
  ctx.save();
  ctx.translate(x, y);
  const flick = Math.sin(t * 14 + x) * 2.2;
  const glow = ctx.createRadialGradient(0, -8, 2, 0, -6, 26);
  glow.addColorStop(0, isPlayer ? 'rgba(96, 240, 198, 0.58)' : 'rgba(255, 118, 62, 0.62)');
  glow.addColorStop(1, 'rgba(255, 140, 50, 0)');
  circle(ctx, 0, -6, 26, glow);

  // 火焰
  ctx.fillStyle = isPlayer ? '#4EECC4' : '#FF6B35';
  ctx.beginPath();
  ctx.moveTo(-7, -3);
  ctx.quadraticCurveTo(-5, -18 + flick, 0, -21 - flick);
  ctx.quadraticCurveTo(6, -16 - flick * 0.5, 7, -3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFF7C4';
  ctx.beginPath();
  ctx.moveTo(-3.5, -3);
  ctx.quadraticCurveTo(0, -14 + flick, 3.5, -3);
  ctx.closePath();
  ctx.fill();

  // 青铜三足鼎身
  fillRR(ctx, -9, -4, 18, 9, 3, '#2E3D4B');
  strokeRR(ctx, -9, -4, 18, 9, 3, '#E5B44C', 1.2);
  ctx.fillStyle = '#182430';
  ctx.fillRect(-6, 5, 3, 5);
  ctx.fillRect(3, 5, 3, 5);
  ctx.restore();
}

export function drawBattlefieldBg(ctx, H, t = 0) {
  // 1. 玄金青石封神演武台深邃高对比底色（让彩色Q版神将、雷火特效与暴击金字极致耀眼！）
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1B1118');
  bg.addColorStop(0.18, '#1B2A38');
  bg.addColorStop(0.5, '#243C4B');
  bg.addColorStop(0.82, '#1A303B');
  bg.addColorStop(1, '#0F1C26');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 中央演武聚光（温暖青金天光，清晰区分交锋主舞台）
  const stageGlow = ctx.createRadialGradient(W * 0.5, H * 0.48, 20, W * 0.5, H * 0.48, W * 0.7);
  stageGlow.addColorStop(0, 'rgba(116, 204, 198, 0.24)');
  stageGlow.addColorStop(0.55, 'rgba(42, 86, 108, 0.12)');
  stageGlow.addColorStop(1, 'rgba(12, 22, 32, 0)');
  ctx.fillStyle = stageGlow;
  ctx.fillRect(0, 0, W, H);

  // 上方朝歌赤焰战气 & 下方西岐青玉战气
  const topAura = ctx.createLinearGradient(0, 0, 0, H * 0.24);
  topAura.addColorStop(0, 'rgba(210, 48, 42, 0.28)');
  topAura.addColorStop(1, 'rgba(210, 48, 42, 0)');
  ctx.fillStyle = topAura;
  ctx.fillRect(0, 0, W, H * 0.24);

  const botAura = ctx.createLinearGradient(0, H * 0.74, 0, H);
  botAura.addColorStop(0, 'rgba(42, 186, 146, 0)');
  botAura.addColorStop(1, 'rgba(42, 186, 146, 0.22)');
  ctx.fillStyle = botAura;
  ctx.fillRect(0, H * 0.74, W, H * 0.26);

  // 2. 演武石砖纹理与黄金侧栏线
  ctx.save();
  ctx.strokeStyle = 'rgba(164, 214, 216, 0.08)';
  ctx.lineWidth = 1;
  const tileStep = 44;
  for (let y = 130; y < H - 150; y += tileStep) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(W - 22, y);
    ctx.stroke();
  }
  for (let x = 60; x < W; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 130);
    ctx.lineTo(x, H - 150);
    ctx.stroke();
  }
  // 左右鎏金汉白玉栏杆线（内收至 x=34 / W-34，为左侧神兵玉牌留出专属走廊）
  ctx.strokeStyle = 'rgba(229, 180, 76, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(34, 140);
  ctx.lineTo(34, H - 170);
  ctx.moveTo(W - 34, 140);
  ctx.lineTo(W - 34, H - 170);
  ctx.stroke();

  // 中线楚河汉界（西岐 vs 朝歌演武分界线）
  const midY = H * 0.48;
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = 'rgba(245, 200, 96, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(28, midY);
  ctx.lineTo(W - 28, midY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 3. 中央流金太极八卦仙阵（旋转微光，玄幻感拉满）
  ctx.save();
  ctx.translate(W * 0.5, midY);
  const r = Math.min(126, H * 0.145);
  const ringG = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  ringG.addColorStop(0, 'rgba(245, 200, 96, 0.11)');
  ringG.addColorStop(0.7, 'rgba(76, 224, 202, 0.08)');
  ringG.addColorStop(1, 'rgba(76, 224, 202, 0)');
  circle(ctx, 0, 0, r, ringG);

  ctx.globalAlpha = 0.26;
  ctx.strokeStyle = '#F2C65E';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#5CE5D0';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, TAU);
  ctx.stroke();

  ctx.rotate(t * 0.09);
  const trigrams = [
    [1, 1, 1],
    [0, 1, 1],
    [1, 0, 1],
    [0, 0, 1],
    [1, 1, 0],
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, 0],
  ];
  ctx.strokeStyle = '#FFE49E';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    for (let b = 0; b < 3; b++) {
      const yy = -r * (0.85 + b * 0.048);
      ctx.beginPath();
      if (trigrams[i][b]) {
        ctx.moveTo(-10, yy);
        ctx.lineTo(10, yy);
      } else {
        ctx.moveTo(-10, yy);
        ctx.lineTo(-2.5, yy);
        ctx.moveTo(2.5, yy);
        ctx.lineTo(10, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // 4. 两侧四尊跃动烽火铜鼎
  drawWarBrazier(ctx, 18, H * 0.28, t, false);
  drawWarBrazier(ctx, W - 18, H * 0.28, t + 1.1, false);
  drawWarBrazier(ctx, 18, H * 0.68, t + 0.5, true);
  drawWarBrazier(ctx, W - 18, H * 0.68, t + 1.9, true);

  // 5. 飘浮仙灵光尘
  drawSpiritMotes(ctx, H, t, { count: 14, yMin: H * 0.16, yMax: H * 0.8, alphaScale: 0.85 });
}

// 装备库专属典雅玄金墨玉藏阁底景（彻底杜绝战场烽火鼎与八卦阵穿帮透底！）
export function drawWarehouseBg(ctx, H, t = 0) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0D1926');
  bg.addColorStop(0.45, '#152738');
  bg.addColorStop(1, '#0B131E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, 180, 20, W * 0.5, 180, 320);
  glow.addColorStop(0, 'rgba(72, 168, 178, 0.18)');
  glow.addColorStop(0.6, 'rgba(229, 180, 76, 0.06)');
  glow.addColorStop(1, 'rgba(12, 22, 34, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 极淡装饰菱格纹
  ctx.save();
  ctx.strokeStyle = 'rgba(229, 180, 76, 0.045)';
  ctx.lineWidth = 1;
  for (let y = 70; y < H; y += 56) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();
  drawSpiritMotes(ctx, H, t, { count: 10, yMin: 60, yMax: H - 40, alphaScale: 0.45 });
}

// 辅助绘制：远景玉虚宫阙飞檐剪影（带温暖宫灯窗光）
export function drawCelestialPagoda(ctx, cx, baseY, scale = 1) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  // 三重飞檐宝塔
  const tiers = [
    { y: -18, w: 68, h: 18 },
    { y: -42, w: 52, h: 16 },
    { y: -64, w: 36, h: 14 },
  ];
  for (const tier of tiers) {
    // 殿身
    ctx.fillStyle = '#122234';
    ctx.fillRect(-tier.w * 0.36, tier.y, tier.w * 0.72, tier.h);
    // 暖金宫灯窗
    ctx.fillStyle = 'rgba(255, 220, 128, 0.75)';
    ctx.fillRect(-5, tier.y + 4, 10, tier.h - 7);
    // 翘角飞檐
    ctx.fillStyle = '#1A3046';
    ctx.beginPath();
    ctx.moveTo(-tier.w * 0.58, tier.y + 3);
    ctx.quadraticCurveTo(-tier.w * 0.42, tier.y - 6, 0, tier.y - 10);
    ctx.quadraticCurveTo(tier.w * 0.42, tier.y - 6, tier.w * 0.58, tier.y + 3);
    ctx.lineTo(tier.w * 0.4, tier.y + 5);
    ctx.lineTo(-tier.w * 0.4, tier.y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 200, 96, 0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // 塔刹金顶
  ctx.fillStyle = '#F5CB5C';
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.lineTo(3, -72);
  ctx.lineTo(-3, -72);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHomeLandscape(ctx, H, t = 0) {
  // 1. 玄金仙侠星穹朝霞天幕（告别死气沉沉灰绿山头！）
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#07111F');
  sky.addColorStop(0.24, '#11253D');
  sky.addColorStop(0.48, '#1E435A');
  sky.addColorStop(0.68, '#2C525C');
  sky.addColorStop(0.84, '#132636');
  sky.addColorStop(1, '#08101A');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 璀璨仙穹星辰
  ctx.save();
  for (let i = 0; i < 34; i++) {
    const sx = ((i * 97 + 23) % (W - 20)) + 10;
    const sy = ((i * 53 + 17) % Math.round(H * 0.36)) + 12;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.2 + (i % 4) * 0.5) + i * 2.1));
    ctx.globalAlpha = tw * 0.8;
    circle(ctx, sx, sy, i % 5 === 0 ? 1.8 : 1.1, i % 4 === 0 ? '#FFE8A0' : '#D6F4FF');
  }
  ctx.restore();

  // 封神天门旭日鎏金圣光
  const sunY = H * 0.34;
  const sunGlow = ctx.createRadialGradient(W * 0.5, sunY, 16, W * 0.5, sunY, W * 0.68);
  sunGlow.addColorStop(0, 'rgba(255, 236, 168, 0.72)');
  sunGlow.addColorStop(0.32, 'rgba(242, 168, 68, 0.34)');
  sunGlow.addColorStop(0.65, 'rgba(64, 178, 172, 0.14)');
  sunGlow.addColorStop(1, 'rgba(18, 40, 58, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H * 0.75);

  // 圣光放射金线（缓慢流转）
  ctx.save();
  ctx.translate(W * 0.5, sunY);
  ctx.rotate(t * 0.04);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    const rayG = ctx.createLinearGradient(0, 0, 0, -240);
    rayG.addColorStop(0, 'rgba(255, 232, 152, 0.16)');
    rayG.addColorStop(1, 'rgba(255, 232, 152, 0)');
    ctx.fillStyle = rayG;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(28, -240);
    ctx.lineTo(-28, -240);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 2. 昆仑仙山层峰与远景玉虚宫阙飞檐
  drawInkMountainLayer(
    ctx,
    H * 0.44,
    [
      [74, H * 0.3],
      [162, H * 0.38],
      [246, H * 0.28],
      [344, H * 0.36],
      [428, H * 0.29],
      [W, H * 0.34],
    ],
    '#1A384D',
    '#2E5A6C',
    0.85,
    'rgba(255, 224, 146, 0.45)'
  );
  // 左右飞檐宫阙剪影
  drawCelestialPagoda(ctx, 84, H * 0.37, 0.78);
  drawCelestialPagoda(ctx, W - 82, H * 0.39, 0.72);
  drawCelestialPagoda(ctx, W * 0.5, H * 0.33, 0.62);

  drawInkMountainLayer(
    ctx,
    H * 0.54,
    [
      [60, H * 0.43],
      [168, H * 0.51],
      [296, H * 0.44],
      [414, H * 0.49],
      [W, H * 0.43],
    ],
    '#12293A',
    '#1D3F52',
    0.92,
    'rgba(245, 198, 108, 0.32)'
  );

  // 3. 流金翻涌云海
  const drift = Math.sin(t * 0.38) * 18;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const cx = 56 + i * 94 + (i % 2 === 0 ? drift : -drift * 0.7);
    const cy = H * 0.49 + (i % 2) * 14;
    const cg = ctx.createRadialGradient(cx, cy - 8, 8, cx, cy, 86);
    cg.addColorStop(0, 'rgba(255, 238, 198, 0.34)');
    cg.addColorStop(0.55, 'rgba(130, 198, 206, 0.16)');
    cg.addColorStop(1, 'rgba(24, 48, 66, 0)');
    ellipse(ctx, cx, cy, 88, 30, cg);
  }
  ctx.restore();

  // 4. 飘升孔明灯（暖金仙灯营造繁华国风烟火气）
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const span = H * 0.46;
    const ly = H * 0.54 - ((t * (10 + i * 2) + i * 74) % span);
    const lx = 52 + ((i * 86) % (W - 104)) + Math.sin(t * 1.1 + i * 1.7) * 12;
    const sc = 0.65 + (i % 3) * 0.22;
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 14 * sc);
    lg.addColorStop(0, 'rgba(255, 224, 128, 0.72)');
    lg.addColorStop(1, 'rgba(255, 160, 48, 0)');
    circle(ctx, lx, ly, 14 * sc, lg);
    fillRR(ctx, lx - 4 * sc, ly - 5.5 * sc, 8 * sc, 10 * sc, 2.5, '#FFCC5C');
    fillRR(ctx, lx - 2.4 * sc, ly - 3.5 * sc, 4.8 * sc, 6 * sc, 1.5, '#FFF7CC');
  }
  ctx.restore();

  // 5. 中央「封神演武玉台」八角悬浮仙坛（烘托中心 3D 质感英雄展示台，黄金视觉重心）
  const altarX = W * 0.5;
  const altarY = H * 0.605;
  ctx.save();
  // 仙坛底部青金托光
  const baseGlow = ctx.createRadialGradient(altarX, altarY + 12, 16, altarX, altarY + 16, 178);
  baseGlow.addColorStop(0, 'rgba(76, 232, 212, 0.46)');
  baseGlow.addColorStop(0.5, 'rgba(245, 196, 69, 0.22)');
  baseGlow.addColorStop(1, 'rgba(12, 24, 36, 0)');
  ellipse(ctx, altarX, altarY + 16, 176, 62, baseGlow);

  // 石坛厚实台座（立体暗蓝石阶 + 金边浮雕）
  const baseG = ctx.createLinearGradient(altarX, altarY - 12, altarX, altarY + 54);
  baseG.addColorStop(0, '#274356');
  baseG.addColorStop(0.55, '#162838');
  baseG.addColorStop(1, '#0A131E');
  ctx.fillStyle = baseG;
  ctx.beginPath();
  ctx.ellipse(altarX, altarY + 16, 134, 42, 0, 0, Math.PI);
  ctx.lineTo(altarX - 118, altarY + 46);
  ctx.quadraticCurveTo(altarX, altarY + 66, altarX + 118, altarY + 46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 198, 94, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 玉台顶面
  const topG = ctx.createRadialGradient(altarX, altarY + 4, 8, altarX, altarY + 8, 136);
  topG.addColorStop(0, '#376174');
  topG.addColorStop(0.55, '#1E394B');
  topG.addColorStop(1, '#122434');
  ellipse(ctx, altarX, altarY + 8, 136, 40, topG);
  ctx.strokeStyle = '#F5CB5C';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(altarX, altarY + 8, 136, 40, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(92, 240, 218, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(altarX, altarY + 8, 110, 31, 0, 0, TAU);
  ctx.stroke();

  // 旋转鎏金八卦仙阵（透视压扁）
  ctx.save();
  ctx.translate(altarX, altarY + 8);
  ctx.scale(1, 0.3);
  ctx.rotate(t * 0.45);
  ctx.strokeStyle = 'rgba(255, 224, 128, 0.62)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 56, Math.sin(a) * 56);
    ctx.lineTo(Math.cos(a) * 92, Math.sin(a) * 92);
    ctx.stroke();
  }
  ctx.restore();

  // 升腾光柱细丝
  for (let i = 0; i < 6; i++) {
    const rx = altarX - 75 + i * 30;
    const rh = 70 + Math.sin(t * 3 + i * 1.4) * 28;
    const lg = ctx.createLinearGradient(rx, altarY + 6, rx, altarY - rh);
    lg.addColorStop(0, i % 2 === 0 ? 'rgba(255, 228, 130, 0.32)' : 'rgba(92, 240, 218, 0.28)');
    lg.addColorStop(1, 'rgba(255, 228, 130, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(rx - 2, altarY - rh, 4, rh);
  }
  ctx.restore();

  // 底部深暗过渡，烘托现代底部导航坞与金焰主按钮
  const foot = ctx.createLinearGradient(0, H * 0.72, 0, H);
  foot.addColorStop(0, 'rgba(8, 16, 26, 0)');
  foot.addColorStop(0.55, 'rgba(8, 16, 26, 0.62)');
  foot.addColorStop(1, 'rgba(5, 11, 18, 0.94)');
  ctx.fillStyle = foot;
  ctx.fillRect(0, H * 0.72, W, H * 0.28);

  // 6. 漫天金玉灵气
  drawSpiritMotes(ctx, H, t, { count: 24, yMin: 56, yMax: H - 70, alphaScale: 1.0 });
}

export function drawMatchmakingBg(ctx, H, t = 0) {
  // 深青墨玉 vs 朱砂曜黑 对峙斜幕
  const topG = ctx.createLinearGradient(0, 0, W, H * 0.55);
  topG.addColorStop(0, '#122933');
  topG.addColorStop(1, '#1F4B56');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, W, H);

  const botG = ctx.createLinearGradient(0, H * 0.35, W, H);
  botG.addColorStop(0, '#782622');
  botG.addColorStop(0.55, '#4A1818');
  botG.addColorStop(1, '#1C0D12');
  ctx.fillStyle = botG;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.31);
  ctx.lineTo(W, H * 0.63);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  drawPaperGrain(ctx, H);

  // 鎏金裂光分界线
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 224, 128, 0.32)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(-20, H * 0.3);
  ctx.lineTo(W + 20, H * 0.64);
  ctx.stroke();

  const riftG = ctx.createLinearGradient(0, H * 0.3, W, H * 0.64);
  riftG.addColorStop(0, '#FFF6CC');
  riftG.addColorStop(0.5, '#F2BE48');
  riftG.addColorStop(1, '#FFF6CC');
  ctx.strokeStyle = riftG;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-20, H * 0.3);
  ctx.lineTo(W + 20, H * 0.64);
  ctx.stroke();
  ctx.restore();

  const cx = W / 2;
  const cy = H * 0.47;
  const pulse = 1 + Math.sin(t * 7) * 0.045;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 92);
  g.addColorStop(0, 'rgba(255, 248, 210, 0.92)');
  g.addColorStop(0.45, 'rgba(235, 174, 52, 0.56)');
  g.addColorStop(0.8, 'rgba(201, 56, 43, 0.25)');
  g.addColorStop(1, 'rgba(201, 56, 43, 0)');
  circle(ctx, 0, 0, 92, g);
  drawLacquerMedallion(ctx, 0, 0, 56, { border: '#F5CB69', bgTop: '#263442', bgBot: '#121A24' });
  ctx.save();
  ctx.rotate(-0.62);
  drawWeaponArt(ctx, 'huojianqiang', 0, 0, 92);
  ctx.restore();
  ctx.save();
  ctx.rotate(0.62);
  drawWeaponArt(ctx, 'dashenbian', 0, 0, 88);
  ctx.restore();
  ctx.restore();

  ctx.save();
  ctx.font = `900 34px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, '匹配成功', cx, cy + 78, '#FFF4C8', 'rgba(26, 12, 8, 0.9)', 4.5);
  ctx.restore();

  drawSpiritMotes(ctx, H, t, { count: 14, yMin: 40, yMax: H - 40, alphaScale: 0.85 });
}

// ---------- 首页八角鎏金段位牌匾 & 鎏金卷轴开始按钮 ----------
export function drawRankCrest(ctx, cx, cy, rank, stars) {
  ctx.save();
  ctx.translate(cx, cy);

  // 八角切角牌匾路径（彻底消除旧版被裁切的半圆侧耳）
  const hw = 86;
  const hh = 20;
  const ch = 10;
  const traceOctagon = (xOff = 0, yOff = 0, pad = 0) => {
    const w = hw + pad;
    const h = hh + pad;
    const c = ch + pad * 0.4;
    ctx.beginPath();
    ctx.moveTo(-w + c + xOff, -h + yOff);
    ctx.lineTo(w - c + xOff, -h + yOff);
    ctx.lineTo(w + xOff, -h + c + yOff);
    ctx.lineTo(w + xOff, h - c + yOff);
    ctx.lineTo(w - c + xOff, h + yOff);
    ctx.lineTo(-w + c + xOff, h + yOff);
    ctx.lineTo(-w + xOff, h - c + yOff);
    ctx.lineTo(-w + xOff, -h + c + yOff);
    ctx.closePath();
  };

  // 投影
  traceOctagon(0, 3.5, 1);
  ctx.fillStyle = 'rgba(10, 16, 22, 0.38)';
  ctx.fill();

  // 墨漆底 + 段位宝石渐变
  const g = ctx.createLinearGradient(0, -hh, 0, hh);
  g.addColorStop(0, '#263544');
  g.addColorStop(0.45, rank.color || '#325E7A');
  g.addColorStop(1, '#121B24');
  traceOctagon(0, 0, 0);
  ctx.fillStyle = g;
  ctx.fill();

  // 顶部内微高光
  ctx.save();
  traceOctagon(0, 0, -1);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 250, 226, 0.16)';
  ctx.fillRect(-hw, -hh, hw * 2, hh * 0.85);
  ctx.restore();

  // 外鎏金边 + 内细金线
  const rimG = ctx.createLinearGradient(-hw, -hh, hw, hh);
  rimG.addColorStop(0, '#FFF1B8');
  rimG.addColorStop(0.5, '#E5B44C');
  rimG.addColorStop(1, '#A66F1A');
  traceOctagon(0, 0, 0);
  ctx.strokeStyle = rimG;
  ctx.lineWidth = 2;
  ctx.stroke();

  traceOctagon(0, 0, -3.5);
  ctx.strokeStyle = 'rgba(255, 244, 204, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // 左右精致菱形金钉
  for (const sx of [-hw + 14, hw - 14]) {
    ctx.fillStyle = '#FFE99E';
    ctx.beginPath();
    ctx.moveTo(sx, -4);
    ctx.lineTo(sx + 4, 0);
    ctx.lineTo(sx, 4);
    ctx.lineTo(sx - 4, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.font = `900 20px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawCleanText(ctx, rank.name, 0, 1, '#FFF7DC', 'rgba(12, 18, 24, 0.65)', 1.4);

  // 下方紧致星数微胶囊
  const pillW = 72;
  const pillH = 24;
  drawLacquerCapsule(ctx, -pillW / 2, 26, pillW, pillH, {
    border: 'rgba(235, 192, 98, 0.65)',
    bgTop: 'rgba(28, 40, 52, 0.92)',
    bgBot: 'rgba(14, 22, 30, 0.94)',
  });
  drawStar(ctx, -16, 38, 8.5, 4, 5);
  ctx.fillStyle = '#FFDC66';
  ctx.fill();
  ctx.strokeStyle = '#995E0E';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = `800 14px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFF3C4';
  ctx.fillText(`x${stars}`, -3, 38.5);
  ctx.restore();
}

export function drawCloudScrollButton(ctx, x, y, w, h, label, opts = {}) {
  const {
    bgTop = '#F2B84B',
    bgMid = '#D67C22',
    bgBot = '#9B3A18',
    fontSize = 27,
    sheenTime = 0,
  } = opts;
  ctx.save();
  // 左右墨漆鎏金卷轴端柄（紧贴主牌匾，无松散缝隙）
  const capW = 12;
  for (const cx of [x - 9, x + w - 3]) {
    fillRR(ctx, cx, y - 2, capW, h + 6, 5.5, 'rgba(8, 12, 18, 0.45)');
    const capG = ctx.createLinearGradient(cx, y - 4, cx + capW, y - 4);
    capG.addColorStop(0, '#2B3A48');
    capG.addColorStop(0.5, '#19242F');
    capG.addColorStop(1, '#0F161E');
    fillRR(ctx, cx, y - 4, capW, h + 8, 5, capG);
    strokeRR(ctx, cx + 0.5, y - 3.5, capW - 1, h + 7, 5, '#E5B44C', 1.4);
    fillRR(ctx, cx + 2, y + 5, capW - 4, 4.5, 2, '#FFE89B');
    fillRR(ctx, cx + 2, y + h - 9.5, capW - 4, 4.5, 2, '#FFE89B');
  }

  // 主体鎏金朱砂琥珀牌匾
  fillRR(ctx, x, y + 4, w, h, 13, 'rgba(12, 10, 8, 0.44)');
  const bodyG = ctx.createLinearGradient(0, y, 0, y + h);
  bodyG.addColorStop(0, bgTop);
  bodyG.addColorStop(0.52, bgMid);
  bodyG.addColorStop(1, bgBot);
  fillRR(ctx, x, y, w, h, 13, bodyG);

  // 动态斜向扫光流辉
  ctx.save();
  rr(ctx, x + 1, y + 1, w - 2, h - 2, 12);
  ctx.clip();
  // 顶部柔光高光带
  const topGlint = ctx.createLinearGradient(0, y, 0, y + h * 0.46);
  topGlint.addColorStop(0, 'rgba(255, 252, 232, 0.44)');
  topGlint.addColorStop(1, 'rgba(255, 252, 232, 0)');
  ctx.fillStyle = topGlint;
  ctx.fillRect(x, y, w, h * 0.46);

  if (sheenTime > 0) {
    const cycle = (sheenTime * 0.55) % 2.4;
    if (cycle < 1.0) {
      const sx = x - 60 + cycle * (w + 120);
      const sg = ctx.createLinearGradient(sx - 24, y, sx + 24, y + h);
      sg.addColorStop(0, 'rgba(255, 252, 230, 0)');
      sg.addColorStop(0.5, 'rgba(255, 252, 230, 0.42)');
      sg.addColorStop(1, 'rgba(255, 252, 230, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx - 18, y);
      ctx.lineTo(sx + 18, y);
      ctx.lineTo(sx - 8, y + h);
      ctx.lineTo(sx - 44, y + h);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 双层鎏金边与四角回纹
  const rimG = ctx.createLinearGradient(x, y, x, y + h);
  rimG.addColorStop(0, '#FFF5C4');
  rimG.addColorStop(0.5, '#E5B44C');
  rimG.addColorStop(1, '#7A490C');
  strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 13, rimG, 2.2);
  strokeRR(ctx, x + 5, y + 5, w - 10, h - 10, 9, 'rgba(255, 248, 214, 0.48)', 1.1);
  drawCornerFiligree(ctx, x, y, w, h, 8, 'rgba(255, 244, 200, 0.72)', 8);

  if (label) {
    ctx.font = `900 ${fontSize}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, label, x + w / 2, y + h / 2 + 1, '#FFFBF0', 'rgba(74, 22, 6, 0.65)', 1.8);
  }
  ctx.restore();
}

// ---------- 12 位封神武将 3.0 精绘国漫风头像（深邃星瞳 + 流光发丝 + 主题灵晕） ----------
export function drawHeroAvatar(ctx, heroId, cx, cy, r = 24) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  ctx.save();
  ctx.translate(cx, cy);

  // 主题灵韵暗金渐变底圆
  const bgG = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.08, 0, 0, r);
  bgG.addColorStop(0, hero.accent || '#FFE89E');
  bgG.addColorStop(0.55, hero.color || '#C83B2B');
  bgG.addColorStop(1, '#101826');
  circle(ctx, 0, 0, r, bgG);

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 1.2, 0, TAU);
  ctx.clip();

  // 背光仙光环
  const halo = ctx.createRadialGradient(0, -r * 0.1, r * 0.1, 0, -r * 0.1, r * 0.85);
  halo.addColorStop(0, 'rgba(255, 252, 230, 0.45)');
  halo.addColorStop(1, 'rgba(255, 252, 230, 0)');
  circle(ctx, 0, -r * 0.1, r * 0.85, halo);

  // 立体铠甲肩领与丝绸领口
  const armorG = ctx.createLinearGradient(0, r * 0.35, 0, r);
  armorG.addColorStop(0, hero.color);
  armorG.addColorStop(1, '#141A24');
  ctx.fillStyle = armorG;
  ctx.beginPath();
  ctx.moveTo(-r * 0.72, r);
  ctx.quadraticCurveTo(-r * 0.55, r * 0.45, 0, r * 0.48);
  ctx.quadraticCurveTo(r * 0.55, r * 0.45, r * 0.72, r);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFE496';
  ctx.lineWidth = Math.max(1.1, r * 0.065);
  ctx.beginPath();
  ctx.moveTo(-r * 0.46, r * 0.56);
  ctx.quadraticCurveTo(0, r * 0.74, r * 0.46, r * 0.56);
  ctx.stroke();

  // 后发衬底（国漫蓬松黑发轮廓）
  const hairCol = heroId === 'jiangziya' ? '#E4ECF2' : heroId === 'wenzhong' ? '#2A2530' : '#181A24';
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.08, r * 0.58, r * 0.56, 0, 0, TAU);
  ctx.fill();

  // 精致瓜子幼态脸庞（柔光肌肤 + 微红腮晕）
  const faceG = ctx.createRadialGradient(-r * 0.12, -r * 0.04, r * 0.06, 0, r * 0.06, r * 0.52);
  faceG.addColorStop(0, '#FFF5E6');
  faceG.addColorStop(0.75, '#FFE2C2');
  faceG.addColorStop(1, '#E6B78D');
  ctx.fillStyle = faceG;
  ctx.beginPath();
  ctx.moveTo(-r * 0.44, -r * 0.06);
  ctx.quadraticCurveTo(-r * 0.46, r * 0.36, 0, r * 0.48);
  ctx.quadraticCurveTo(r * 0.46, r * 0.36, r * 0.44, -r * 0.06);
  ctx.quadraticCurveTo(0, -r * 0.44, -r * 0.44, -r * 0.06);
  ctx.closePath();
  ctx.fill();

  // 腮红微晕
  ellipse(ctx, -r * 0.28, r * 0.19, r * 0.1, r * 0.055, 'rgba(245, 118, 108, 0.34)');
  ellipse(ctx, r * 0.28, r * 0.19, r * 0.1, r * 0.055, 'rgba(245, 118, 108, 0.34)');

  // 灵动国漫大眼（双层虹膜 + 双高光星点）
  for (const sx of [-1, 1]) {
    const ex = sx * r * 0.2;
    const ey = r * 0.06;
    ellipse(ctx, ex, ey, r * 0.11, r * 0.12, '#FFFFFF');
    ellipse(ctx, ex, ey + r * 0.01, r * 0.088, r * 0.1, '#1A1C28');
    ellipse(ctx, ex, ey + r * 0.035, r * 0.062, r * 0.052, hero.color);
    circle(ctx, ex - r * 0.035, ey - r * 0.035, r * 0.038, '#FFFFFF');
    circle(ctx, ex + r * 0.03, ey + r * 0.035, r * 0.018, '#FFFFFF');
    // 上睫毛与英气眉
    ctx.strokeStyle = '#181620';
    ctx.lineWidth = Math.max(1.2, r * 0.065);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - sx * r * 0.12, ey - r * 0.12);
    ctx.lineTo(ex + sx * r * 0.11, ey - r * 0.08);
    ctx.stroke();
  }

  // 自信笑口
  ctx.strokeStyle = '#8A3E30';
  ctx.lineWidth = Math.max(1, r * 0.048);
  ctx.beginPath();
  ctx.arc(0, r * 0.24, r * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // 层次前刘海
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.14);
  ctx.quadraticCurveTo(-r * 0.36, -r * 0.58, 0, -r * 0.58);
  ctx.quadraticCurveTo(r * 0.36, -r * 0.58, r * 0.5, -r * 0.14);
  ctx.lineTo(r * 0.28, -r * 0.24);
  ctx.lineTo(r * 0.14, -r * 0.08);
  ctx.lineTo(0, -r * 0.25);
  ctx.lineTo(-r * 0.15, -r * 0.08);
  ctx.lineTo(-r * 0.28, -r * 0.24);
  ctx.closePath();
  ctx.fill();

  // 角色专属标识头饰 / 天眼 / 双髻 / 仙冠
  if (heroId === 'nezha') {
    for (const sx of [-1, 1]) {
      circle(ctx, sx * r * 0.44, -r * 0.46, r * 0.2, '#181A24');
      ctx.strokeStyle = '#FF4838';
      ctx.lineWidth = Math.max(1.8, r * 0.09);
      ctx.beginPath();
      ctx.arc(sx * r * 0.44, -r * 0.46, r * 0.2, 0, TAU);
      ctx.stroke();
    }
    // 眉心火莲印
    ctx.fillStyle = '#FF3828';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.18);
    ctx.lineTo(r * 0.06, -r * 0.09);
    ctx.lineTo(0, -r * 0.02);
    ctx.lineTo(-r * 0.06, -r * 0.09);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'yangjian') {
    fillRR(ctx, -r * 0.34, -r * 0.68, r * 0.68, r * 0.28, 4, '#DCEEFF');
    strokeRR(ctx, -r * 0.34, -r * 0.68, r * 0.68, r * 0.28, 4, '#4CC9F0', 1.3);
    // 发光竖立金色天眼
    ellipse(ctx, 0, -r * 0.11, r * 0.055, r * 0.12, '#FFE066');
    ellipse(ctx, 0, -r * 0.11, r * 0.03, r * 0.075, '#5CEEFF');
  } else if (heroId === 'leizhenzi') {
    fillRR(ctx, -r * 0.36, -r * 0.6, r * 0.72, r * 0.2, 4, '#FFE066');
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#5C88FF';
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.46, -r * 0.1);
      ctx.lineTo(sx * r * 0.92, -r * 0.48);
      ctx.lineTo(sx * r * 0.68, r * 0.18);
      ctx.closePath();
      ctx.fill();
    }
  } else if (heroId === 'jiangziya') {
    fillRR(ctx, -r * 0.24, -r * 0.76, r * 0.48, r * 0.34, 4, '#6A58D4');
    circle(ctx, 0, -r * 0.56, r * 0.09, '#FFE066');
    ctx.fillStyle = '#F2F6FA';
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, r * 0.34);
    ctx.quadraticCurveTo(0, r * 0.94, r * 0.28, r * 0.34);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'dengchanyu' || heroId === 'longji') {
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, -r * 0.44);
    ctx.lineTo(-r * 0.18, -r * 0.74);
    ctx.lineTo(0, -r * 0.56);
    ctx.lineTo(r * 0.18, -r * 0.74);
    ctx.lineTo(r * 0.38, -r * 0.44);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, -r * 0.5, r * 0.09, hero.accent);
  } else {
    // 其余名将鎏金战冠
    fillRR(ctx, -r * 0.4, -r * 0.66, r * 0.8, r * 0.24, 5, hero.accent || '#F5C445');
    circle(ctx, 0, -r * 0.54, r * 0.09, hero.color);
    if (heroId === 'wenzhong') ellipse(ctx, 0, -r * 0.11, r * 0.045, r * 0.1, '#FFE066');
  }

  ctx.restore();

  // 双层鎏金流光外框
  ctx.strokeStyle = hero.accent || '#FFE066';
  ctx.lineWidth = Math.max(2, r * 0.095);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 252, 232, 0.75)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, r - Math.max(1.8, r * 0.09), 0, TAU);
  ctx.stroke();

  ctx.restore();
}

// ---------- 12 件传说封神专属神兵 + 通用武器精绘矢量图 ----------
export function drawWeaponArt(ctx, weaponId, cx, cy, size = 56) {
  const w = WEAPON_MAP[weaponId] || WEAPON_MAP.duanren;
  const style = w.style || 'blade';
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);

  if (style === 'huojianqiang') {
    ctx.rotate(-0.68);
    // 烈焰光晕
    const fg = ctx.createRadialGradient(s * 0.58, 0, s * 0.06, s * 0.58, 0, s * 0.52);
    fg.addColorStop(0, 'rgba(255, 224, 102, 0.72)');
    fg.addColorStop(0.6, 'rgba(235, 68, 28, 0.35)');
    fg.addColorStop(1, 'rgba(235, 68, 28, 0)');
    circle(ctx, s * 0.58, 0, s * 0.52, fg);
    // 紫檀金箍枪杆
    ctx.strokeStyle = '#4A150E';
    ctx.lineWidth = s * 0.19;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.9, 0);
    ctx.lineTo(s * 0.38, 0);
    ctx.stroke();
    ctx.strokeStyle = '#9C2D1E';
    ctx.lineWidth = s * 0.11;
    ctx.stroke();
    fillRR(ctx, s * 0.24, -s * 0.14, s * 0.14, s * 0.28, 2, '#F7C948');
    // 飘逸红缨
    ctx.fillStyle = '#D92B20';
    ctx.beginPath();
    ctx.moveTo(s * 0.28, s * 0.08);
    ctx.quadraticCurveTo(s * 0.08, s * 0.44, -s * 0.14, s * 0.36);
    ctx.quadraticCurveTo(s * 0.06, s * 0.22, s * 0.24, s * 0.04);
    ctx.closePath();
    ctx.fill();
    // 烈焰火尖枪刃
    const bg = ctx.createLinearGradient(s * 0.3, 0, s * 1.0, 0);
    bg.addColorStop(0, '#FF681E');
    bg.addColorStop(0.55, '#FFBE33');
    bg.addColorStop(1, '#FFF8CC');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#7A1B0E';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s * 0.34, -s * 0.24);
    ctx.quadraticCurveTo(s * 0.58, -s * 0.16, s * 0.98, 0);
    ctx.quadraticCurveTo(s * 0.58, s * 0.16, s * 0.34, s * 0.24);
    ctx.quadraticCurveTo(s * 0.45, 0, s * 0.34, -s * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'sanjianliangrendao') {
    ctx.rotate(-0.68);
    ctx.strokeStyle = '#243C4F';
    ctx.lineWidth = s * 0.18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.9, 0);
    ctx.lineTo(s * 0.26, 0);
    ctx.stroke();
    ctx.strokeStyle = '#6893B0';
    ctx.lineWidth = s * 0.09;
    ctx.stroke();
    fillRR(ctx, s * 0.16, -s * 0.18, s * 0.14, s * 0.36, 3, '#E8B838');
    // 三尖冷银利刃
    const bg = ctx.createLinearGradient(s * 0.22, -s * 0.35, s * 0.96, s * 0.35);
    bg.addColorStop(0, '#F5FBFF');
    bg.addColorStop(0.5, '#BFD9EC');
    bg.addColorStop(1, '#6C98B8');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#1E3F54';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s * 0.24, -s * 0.38);
    ctx.quadraticCurveTo(s * 0.5, -s * 0.34, s * 0.72, -s * 0.24);
    ctx.lineTo(s * 0.48, -s * 0.09);
    ctx.lineTo(s * 0.98, 0);
    ctx.lineTo(s * 0.48, s * 0.09);
    ctx.lineTo(s * 0.72, s * 0.24);
    ctx.quadraticCurveTo(s * 0.5, s * 0.34, s * 0.24, s * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    circle(ctx, s * 0.36, 0, s * 0.07, '#42C2FF');
  } else if (style === 'fengleihuangjingun') {
    ctx.rotate(-0.65);
    const gg = ctx.createLinearGradient(0, -s * 0.16, 0, s * 0.16);
    gg.addColorStop(0, '#FFF099');
    gg.addColorStop(0.5, '#E5A21E');
    gg.addColorStop(1, '#8C5208');
    fillRR(ctx, -s * 0.88, -s * 0.15, s * 1.76, s * 0.3, s * 0.1, gg);
    strokeRR(ctx, -s * 0.88, -s * 0.15, s * 1.76, s * 0.3, s * 0.1, '#5A3206', 1.6);
    // 两端雷纹金箍
    fillRR(ctx, -s * 0.88, -s * 0.19, s * 0.26, s * 0.38, 3, '#C9382B');
    fillRR(ctx, s * 0.62, -s * 0.19, s * 0.26, s * 0.38, 3, '#C9382B');
    // 缠绕九天青雷
    ctx.strokeStyle = '#7AF0FF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, -s * 0.3);
    ctx.lineTo(-s * 0.26, s * 0.14);
    ctx.lineTo(s * 0.08, -s * 0.32);
    ctx.lineTo(s * 0.38, s * 0.22);
    ctx.lineTo(s * 0.64, -s * 0.16);
    ctx.stroke();
  } else if (style === 'kunxiansheng') {
    // 盘旋金丝仙索（双圈叠绕 + 翡翠玉扣）
    const glow = ctx.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 0.82);
    glow.addColorStop(0, 'rgba(255, 224, 112, 0.4)');
    glow.addColorStop(1, 'rgba(255, 224, 112, 0)');
    circle(ctx, 0, 0, s * 0.82, glow);
    ctx.strokeStyle = '#6E3C06';
    ctx.lineWidth = s * 0.22;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.62, s * 0.46, -0.35, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#F7C948';
    ctx.lineWidth = s * 0.14;
    ctx.setLineDash([s * 0.2, s * 0.08]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#FFF5B8';
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.42, s * 0.3, 0.45, 0, TAU);
    ctx.stroke();
    circle(ctx, s * 0.44, -s * 0.36, s * 0.17, '#34A862');
    ctx.strokeStyle = '#FFF2A6';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (style === 'zuanxinding') {
    ctx.rotate(-0.58);
    // 多面金芒棱锥攒心钉
    const g = ctx.createLinearGradient(-s * 0.8, 0, s * 0.95, 0);
    g.addColorStop(0, '#B86A08');
    g.addColorStop(0.45, '#FFE066');
    g.addColorStop(1, '#FFFDF0');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#6E3A06';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, -s * 0.12);
    ctx.lineTo(s * 0.12, -s * 0.3);
    ctx.lineTo(s * 0.96, 0);
    ctx.lineTo(s * 0.12, s * 0.3);
    ctx.lineTo(-s * 0.8, s * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 中脊金棱 + 红宝心
    ctx.strokeStyle = '#FFF8CC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, 0);
    ctx.lineTo(s * 0.9, 0);
    ctx.stroke();
    circle(ctx, -s * 0.04, 0, s * 0.15, '#D92B20');
    circle(ctx, -s * 0.08, -s * 0.04, s * 0.05, '#FFB8B0');
  } else if (style === 'wuguangshi') {
    // 五彩棱晶奇石（含虹光圆晕）
    const glow = ctx.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 0.86);
    glow.addColorStop(0, 'rgba(255, 240, 185, 0.52)');
    glow.addColorStop(1, 'rgba(255, 180, 220, 0)');
    circle(ctx, 0, 0, s * 0.86, glow);
    const gems = [
      [0, -s * 0.38, '#E63B52', '#FFC2CC'],
      [-s * 0.44, -s * 0.04, '#F5B82E', '#FFF3B8'],
      [s * 0.44, -s * 0.04, '#2EA866', '#B8F5D4'],
      [-s * 0.26, s * 0.4, '#3494E6', '#BEE4FF'],
      [s * 0.26, s * 0.4, '#9B4CE6', '#E4C4FF'],
    ];
    gems.forEach(([px, py, col, hi]) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#33221C';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(px, py - s * 0.28);
      ctx.lineTo(px + s * 0.24, py - s * 0.05);
      ctx.lineTo(px + s * 0.16, py + s * 0.24);
      ctx.lineTo(px - s * 0.16, py + s * 0.24);
      ctx.lineTo(px - s * 0.24, py - s * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.moveTo(px, py - s * 0.22);
      ctx.lineTo(px + s * 0.12, py - s * 0.04);
      ctx.lineTo(px, py + s * 0.04);
      ctx.lineTo(px - s * 0.12, py - s * 0.04);
      ctx.closePath();
      ctx.fill();
    });
  } else if (style === 'wuluqiankunwang') {
    // 雾露乾坤网（玄冰雾晕 + 经纬星丝 + 八角玉铃）
    const g = ctx.createRadialGradient(0, 0, s * 0.08, 0, 0, s * 0.8);
    g.addColorStop(0, 'rgba(230, 250, 255, 0.88)');
    g.addColorStop(0.6, 'rgba(72, 178, 232, 0.42)');
    g.addColorStop(1, 'rgba(38, 120, 185, 0.08)');
    circle(ctx, 0, 0, s * 0.78, g);
    ctx.strokeStyle = '#1E6E9E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(225, 248, 255, 0.9)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7);
      ctx.stroke();
      circle(ctx, Math.cos(a) * s * 0.72, Math.sin(a) * s * 0.72, s * 0.08, '#F7C948');
    }
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.42, 0, TAU);
    ctx.stroke();
    circle(ctx, 0, 0, s * 0.16, '#FFFFFF');
  } else if (style === 'dunlongzhuang') {
    // 遁龙桩（七宝龙柱 + 三重金光锁环）
    const g = ctx.createLinearGradient(-s * 0.24, 0, s * 0.24, 0);
    g.addColorStop(0, '#8A520A');
    g.addColorStop(0.45, '#FFE066');
    g.addColorStop(1, '#9E5D0A');
    fillRR(ctx, -s * 0.22, -s * 0.84, s * 0.44, s * 1.68, 6, g);
    strokeRR(ctx, -s * 0.22, -s * 0.84, s * 0.44, s * 1.68, 6, '#522C06', 1.6);
    fillRR(ctx, -s * 0.34, -s * 0.88, s * 0.68, s * 0.16, 4, '#C93A2B');
    for (const ry of [-s * 0.42, 0, s * 0.42]) {
      ctx.strokeStyle = '#6E3C06';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.ellipse(0, ry, s * 0.56, s * 0.15, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#FFF2A6';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  } else if (style === 'wugoushuangjian' || style === 'twinsword') {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * 0.52);
      const bg = ctx.createLinearGradient(-s * 0.15, 0, s * 0.2, 0);
      bg.addColorStop(0, style === 'wugoushuangjian' ? '#D6FCE6' : '#F4F8FC');
      bg.addColorStop(1, style === 'wugoushuangjian' ? '#42A86E' : '#95AABF');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#1E4630';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.72);
      ctx.lineTo(-s * 0.14, -s * 0.4);
      ctx.quadraticCurveTo(0, -s * 0.94, dir * s * 0.38, -s * 0.58);
      ctx.lineTo(s * 0.12, s * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      fillRR(ctx, -s * 0.28, s * 0.4, s * 0.56, s * 0.15, 3, '#E8AD2E');
      strokeRR(ctx, -s * 0.28, s * 0.4, s * 0.56, s * 0.15, 3, '#6E400A', 1.2);
      ctx.restore();
    }
  } else if (style === 'dashenbian') {
    ctx.rotate(-0.68);
    // 21 节封神打神金鞭（符文金脊 + 流苏手柄）
    const g = ctx.createLinearGradient(0, -s * 0.18, 0, s * 0.18);
    g.addColorStop(0, '#FFF5B8');
    g.addColorStop(0.5, '#E5A222');
    g.addColorStop(1, '#854B08');
    fillRR(ctx, -s * 0.88, -s * 0.16, s * 1.76, s * 0.32, 4, g);
    strokeRR(ctx, -s * 0.88, -s * 0.16, s * 1.76, s * 0.32, 4, '#542D06', 1.7);
    ctx.strokeStyle = '#6E3C08';
    ctx.lineWidth = 1.6;
    for (let x = -s * 0.55; x <= s * 0.65; x += s * 0.24) {
      ctx.beginPath();
      ctx.moveTo(x, -s * 0.16);
      ctx.lineTo(x, s * 0.16);
      ctx.stroke();
    }
    fillRR(ctx, -s * 0.62, -s * 0.26, s * 0.14, s * 0.52, 3, '#C9382B');
    circle(ctx, s * 0.8, 0, s * 0.16, '#FFF5C2');
  } else if (style === 'cixiongshuangbian') {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * 0.46);
      const colTop = dir < 0 ? '#8E7368' : '#FFE07A';
      const colBot = dir < 0 ? '#362722' : '#B57012';
      const g = ctx.createLinearGradient(-s * 0.14, 0, s * 0.14, 0);
      g.addColorStop(0, colTop);
      g.addColorStop(1, colBot);
      fillRR(ctx, -s * 0.13, -s * 0.82, s * 0.26, s * 1.64, 4, g);
      strokeRR(ctx, -s * 0.13, -s * 0.82, s * 0.26, s * 1.64, 4, '#241814', 1.5);
      // 龙节纹
      ctx.strokeStyle = dir < 0 ? '#D9A738' : '#6E3C08';
      ctx.lineWidth = 1.4;
      for (let y = -s * 0.55; y <= s * 0.4; y += s * 0.24) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.13, y);
        ctx.lineTo(s * 0.13, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (style === 'kaitianzhu') {
    // 开天玄珠（太极星云宝珠 + 双金环）
    const glow = ctx.createRadialGradient(0, 0, s * 0.15, 0, 0, s * 0.88);
    glow.addColorStop(0, 'rgba(218, 152, 255, 0.72)');
    glow.addColorStop(1, 'rgba(92, 34, 158, 0)');
    circle(ctx, 0, 0, s * 0.88, glow);
    const g = ctx.createRadialGradient(-s * 0.18, -s * 0.18, s * 0.08, 0, 0, s * 0.58);
    g.addColorStop(0, '#FFF8D6');
    g.addColorStop(0.45, '#B264F0');
    g.addColorStop(1, '#321259');
    circle(ctx, 0, 0, s * 0.56, g);
    ctx.strokeStyle = '#F7C948';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.84, s * 0.26, -0.45, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 240, 175, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.76, s * 0.22, 0.6, 0, TAU);
    ctx.stroke();
  } else if (style === 'bow') {
    ctx.rotate(-0.4);
    ctx.strokeStyle = '#5E3212';
    ctx.lineWidth = s * 0.18;
    ctx.beginPath();
    ctx.arc(-s * 0.1, 0, s * 0.72, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = '#D99B42';
    ctx.lineWidth = s * 0.08;
    ctx.stroke();
    ctx.strokeStyle = '#EDE6D5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(s * 0.19, -s * 0.66);
    ctx.lineTo(s * 0.19, s * 0.66);
    ctx.stroke();
  } else if (style === 'spear') {
    ctx.rotate(-0.65);
    ctx.strokeStyle = '#5E3A1A';
    ctx.lineWidth = s * 0.15;
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, 0);
    ctx.lineTo(s * 0.4, 0);
    ctx.stroke();
    ctx.fillStyle = '#DCE8F2';
    ctx.strokeStyle = '#2A3945';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s * 0.35, -s * 0.2);
    ctx.lineTo(s * 0.94, 0);
    ctx.lineTo(s * 0.35, s * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'mirror') {
    circle(ctx, 0, 0, s * 0.66, '#E3A72F');
    circle(ctx, 0, 0, s * 0.5, '#FAFBF8');
    ctx.fillStyle = '#1E1C1A';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.5, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    circle(ctx, 0, -s * 0.25, s * 0.1, '#1E1C1A');
    circle(ctx, 0, s * 0.25, s * 0.1, '#FAFBF8');
  } else if (style === 'seal') {
    fillRR(ctx, -s * 0.58, -s * 0.38, s * 1.16, s * 0.8, 6, '#E5A82E');
    strokeRR(ctx, -s * 0.58, -s * 0.38, s * 1.16, s * 0.8, 6, '#6E400A', 2);
    fillRR(ctx, -s * 0.26, -s * 0.72, s * 0.52, s * 0.36, 4, '#FFE066');
    strokeRR(ctx, -s * 0.26, -s * 0.72, s * 0.52, s * 0.36, 4, '#6E400A', 1.6);
  } else if (style === 'sash') {
    ctx.strokeStyle = '#C92B1E';
    ctx.lineWidth = s * 0.26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.74, s * 0.38);
    ctx.bezierCurveTo(-s * 0.2, -s * 0.68, s * 0.2, s * 0.68, s * 0.74, -s * 0.38);
    ctx.stroke();
    ctx.strokeStyle = '#FFE08A';
    ctx.lineWidth = s * 0.06;
    ctx.stroke();
  } else if (style === 'ring') {
    ctx.strokeStyle = '#C98A1A';
    ctx.lineWidth = s * 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.58, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#FFF5B8';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (style === 'hammer') {
    ctx.rotate(-0.6);
    ctx.strokeStyle = '#6B421C';
    ctx.lineWidth = s * 0.14;
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, 0);
    ctx.lineTo(s * 0.35, 0);
    ctx.stroke();
    circle(ctx, s * 0.46, 0, s * 0.36, '#8A56AC');
    ctx.strokeStyle = '#F7C948';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else {
    ctx.rotate(-0.62);
    const col = style === 'staff' ? '#B87E44' : style === 'whip' ? '#6D7680' : '#D5DFE8';
    ctx.fillStyle = col;
    ctx.strokeStyle = '#2B3138';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.78, -s * 0.11);
    ctx.lineTo(s * 0.55, -s * 0.23);
    ctx.lineTo(s * 0.9, 0);
    ctx.lineTo(s * 0.55, s * 0.19);
    ctx.lineTo(-s * 0.78, s * 0.11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    fillRR(ctx, -s * 0.46, -s * 0.25, s * 0.14, s * 0.5, 3, '#E3A72F');
  }
  ctx.restore();
}

// ---------- 神通法术圆形勋章图标（墨漆鎏金玉佩质感） ----------
export function drawDivineArtIcon(ctx, art, cx, cy, r = 24) {
  ctx.save();
  ctx.translate(cx, cy);
  const rar = RARITIES[art.rarity] || RARITIES.rare;
  // 柔和阴影
  circle(ctx, 0, 2, r, 'rgba(10, 14, 20, 0.34)');
  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.28, r * 0.08, 0, 0, r);
  g.addColorStop(0, '#FFFDF7');
  g.addColorStop(0.55, rar.bg);
  g.addColorStop(1, rar.color);
  circle(ctx, 0, 0, r, g);

  // 上半弧微镜面反光
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 1.5, 0, TAU);
  ctx.clip();
  const gloss = ctx.createLinearGradient(0, -r, 0, 0);
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gloss;
  ctx.fillRect(-r, -r, r * 2, r * 0.9);
  ctx.restore();

  ctx.strokeStyle = rar.border;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.72)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r - 2.3, 0, TAU);
  ctx.stroke();

  const icon = art.icon;
  if (icon === 'drum') {
    ellipse(ctx, 0, 2, r * 0.56, r * 0.44, '#B82E22');
    ctx.strokeStyle = '#F5CC66';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ellipse(ctx, 0, -r * 0.08, r * 0.46, r * 0.28, '#FFF5D6');
    ctx.strokeStyle = '#5C1E12';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, -r * 0.48);
    ctx.lineTo(r * 0.08, -r * 0.08);
    ctx.moveTo(r * 0.52, -r * 0.48);
    ctx.lineTo(-r * 0.08, -r * 0.08);
    ctx.stroke();
  } else if (icon === 'scroll') {
    fillRR(ctx, -r * 0.56, -r * 0.28, r * 1.12, r * 0.56, 4, '#F0CA7A');
    strokeRR(ctx, -r * 0.56, -r * 0.28, r * 1.12, r * 0.56, 4, '#5E3812', 1.4);
    fillRR(ctx, -r * 0.68, -r * 0.36, r * 0.16, r * 0.72, 3, '#6B3312');
    fillRR(ctx, r * 0.52, -r * 0.36, r * 0.16, r * 0.72, 3, '#6B3312');
    ctx.strokeStyle = '#8F5B24';
    ctx.lineWidth = 1.2;
    for (const dx of [-r * 0.28, 0, r * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(dx, -r * 0.22);
      ctx.lineTo(dx, r * 0.22);
      ctx.stroke();
    }
  } else if (icon === 'phoenix') {
    const pg = ctx.createLinearGradient(0, -r * 0.64, 0, r * 0.48);
    pg.addColorStop(0, '#FFAE38');
    pg.addColorStop(0.5, '#E43A24');
    pg.addColorStop(1, '#9E1A14');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.64);
    ctx.quadraticCurveTo(r * 0.72, -r * 0.2, r * 0.48, r * 0.44);
    ctx.lineTo(0, r * 0.14);
    ctx.lineTo(-r * 0.48, r * 0.44);
    ctx.quadraticCurveTo(-r * 0.72, -r * 0.2, 0, -r * 0.64);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, -r * 0.14, r * 0.22, '#FFF094');
  } else if (icon === 'wave') {
    // 沧海翻波：三重青蓝怒涛 + 雪白浪花卷峰
    const wg = ctx.createLinearGradient(0, -r * 0.45, 0, r * 0.55);
    wg.addColorStop(0, '#4CC9F0');
    wg.addColorStop(0.55, '#1A73B8');
    wg.addColorStop(1, '#0D3B66');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, r * 0.42);
    ctx.quadraticCurveTo(-r * 0.48, -r * 0.55, r * 0.14, -r * 0.48);
    ctx.quadraticCurveTo(r * 0.48, -r * 0.44, r * 0.34, -r * 0.1);
    ctx.quadraticCurveTo(r * 0.08, -r * 0.2, r * 0.12, r * 0.08);
    ctx.quadraticCurveTo(r * 0.44, -r * 0.04, r * 0.62, r * 0.42);
    ctx.closePath();
    ctx.fill();
    // 白色浪峰飞沫
    ctx.strokeStyle = '#E8FCFF';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.46, r * 0.12);
    ctx.quadraticCurveTo(-r * 0.18, -r * 0.42, r * 0.28, -r * 0.32);
    ctx.stroke();
    circle(ctx, r * 0.36, -r * 0.22, r * 0.1, '#FFFFFF');
    circle(ctx, -r * 0.18, r * 0.26, r * 0.08, '#D8F8FF');
  } else if (icon === 'thunder') {
    ctx.fillStyle = '#FFE454';
    ctx.strokeStyle = '#4B2B85';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, -r * 0.64);
    ctx.lineTo(-r * 0.36, r * 0.06);
    ctx.lineTo(0, r * 0.06);
    ctx.lineTo(-r * 0.16, r * 0.64);
    ctx.lineTo(r * 0.38, -r * 0.08);
    ctx.lineTo(r * 0.04, -r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'wine') {
    fillRR(ctx, -r * 0.4, -r * 0.18, r * 0.8, r * 0.72, r * 0.3, '#C9562E');
    strokeRR(ctx, -r * 0.4, -r * 0.18, r * 0.8, r * 0.72, r * 0.3, '#5A2210', 1.4);
    fillRR(ctx, -r * 0.22, -r * 0.54, r * 0.44, r * 0.36, 3, '#ECD09A');
    fillRR(ctx, -r * 0.32, r * 0.04, r * 0.64, r * 0.22, 3, '#FFF5D0');
  } else if (icon === 'wind') {
    ctx.strokeStyle = '#1E8A56';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    for (const dy of [-r * 0.28, 0, r * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, dy);
      ctx.quadraticCurveTo(0, dy - r * 0.18, r * 0.48, dy);
      ctx.stroke();
    }
  } else if (icon === 'fort') {
    // 坚壁清野：鎏金垛口城关 + 碧玉守护金盾
    const fg = ctx.createLinearGradient(0, -r * 0.55, 0, r * 0.55);
    fg.addColorStop(0, '#4E728A');
    fg.addColorStop(1, '#1E3344');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, r * 0.5);
    ctx.lineTo(-r * 0.52, -r * 0.42);
    ctx.lineTo(-r * 0.3, -r * 0.42);
    ctx.lineTo(-r * 0.3, -r * 0.24);
    ctx.lineTo(-r * 0.1, -r * 0.24);
    ctx.lineTo(-r * 0.1, -r * 0.48);
    ctx.lineTo(r * 0.1, -r * 0.48);
    ctx.lineTo(r * 0.1, -r * 0.24);
    ctx.lineTo(r * 0.3, -r * 0.24);
    ctx.lineTo(r * 0.3, -r * 0.42);
    ctx.lineTo(r * 0.52, -r * 0.42);
    ctx.lineTo(r * 0.52, r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#F5CB5C';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // 城门中央翡翠护盾
    ctx.fillStyle = '#38C88A';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.1);
    ctx.lineTo(r * 0.26, r * 0.04);
    ctx.lineTo(r * 0.2, r * 0.34);
    ctx.lineTo(0, r * 0.46);
    ctx.lineTo(-r * 0.2, r * 0.34);
    ctx.lineTo(-r * 0.26, r * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFF3B0';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (icon === 'array') {
    ctx.strokeStyle = '#733EC2';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.54, 0, TAU);
    ctx.stroke();
    drawStar(ctx, 0, 0, r * 0.52, r * 0.22, 6);
    ctx.fillStyle = 'rgba(142, 68, 173, 0.38)';
    ctx.fill();
    ctx.stroke();
  } else {
    drawStar(ctx, 0, 0, r * 0.6, r * 0.26, 5);
    ctx.fillStyle = '#F7C948';
    ctx.fill();
    ctx.strokeStyle = '#8F520A';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- 首页中央炫酷 Q 版全身封神神将展示（风火轮 / 混天绫 / 神光背轮 / 互动绽放） ----------
export function drawShowcaseHero(ctx, heroId, x, y, t = 0, opts = {}) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  const { speech = null, flourish = 0, weaponId = null } = opts;
  const wid = weaponId || hero.signatureWeapon || 'huojianqiang';
  const floatY = Math.sin(t * 2.8) * 5.5 - flourish * 12;
  const scalePop = 1 + flourish * 0.1;

  ctx.save();
  ctx.translate(x, y + floatY);
  ctx.scale(scalePop, scalePop);

  // 1. 炫丽多重神光法轮（后背旋转金焰光环）
  ctx.save();
  ctx.translate(0, -18);
  const backGlow = ctx.createRadialGradient(0, 0, 12, 0, 0, 96);
  backGlow.addColorStop(0, hero.accent ? `${hero.accent}88` : 'rgba(255, 224, 128, 0.55)');
  backGlow.addColorStop(0.5, hero.color ? `${hero.color}38` : 'rgba(229, 72, 48, 0.22)');
  backGlow.addColorStop(1, 'rgba(255, 200, 80, 0)');
  circle(ctx, 0, 0, 96, backGlow);

  ctx.save();
  ctx.rotate(t * 0.55);
  ctx.strokeStyle = 'rgba(255, 228, 132, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = 'rgba(92, 240, 218, 0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 78, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  // 八方金焰芒角
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    ctx.fillStyle = i % 2 === 0 ? '#FFE88A' : '#5CE5D0';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 63, Math.sin(a) * 63);
    ctx.lineTo(Math.cos(a - 0.08) * 72, Math.sin(a - 0.08) * 72);
    ctx.lineTo(Math.cos(a) * 82, Math.sin(a) * 82);
    ctx.lineTo(Math.cos(a + 0.08) * 72, Math.sin(a + 0.08) * 72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // 2. 英雄专属背饰（哪吒混天绫 / 雷震子雷翼 / 姜子牙八卦金盘）
  const wave = Math.sin(t * 4.5) * 10;
  if (heroId === 'leizhenzi') {
    ctx.save();
    for (const sgn of [-1, 1]) {
      const wingG = ctx.createLinearGradient(0, -34, sgn * 84, -8);
      wingG.addColorStop(0, '#1B3B78');
      wingG.addColorStop(0.6, '#3B82F6');
      wingG.addColorStop(1, '#FDE047');
      ctx.fillStyle = wingG;
      ctx.beginPath();
      ctx.moveTo(sgn * 14, -18);
      ctx.quadraticCurveTo(sgn * 56, -58 + wave * 0.5, sgn * 86, -24 + wave);
      ctx.quadraticCurveTo(sgn * 62, -2, sgn * 20, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // 飘逸仙绫与战袍披风
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = hero.color || '#D93A2B';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-66, -10 + wave * 0.6);
    ctx.bezierCurveTo(-36, -56, 32, -52, 68, -14 - wave * 0.5);
    ctx.stroke();
    ctx.strokeStyle = '#FFE89E';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  // 3. 脚底风火轮 / 踏云仙焰
  for (const wx of [-22, 22]) {
    ctx.save();
    ctx.translate(wx, 44);
    const fg = ctx.createRadialGradient(0, 0, 3, 0, 0, 22);
    fg.addColorStop(0, 'rgba(255, 240, 148, 0.95)');
    fg.addColorStop(0.55, heroId === 'nezha' ? 'rgba(245, 86, 32, 0.72)' : 'rgba(76, 224, 210, 0.65)');
    fg.addColorStop(1, 'rgba(245, 86, 32, 0)');
    circle(ctx, 0, 0, 22, fg);
    ctx.rotate(t * 7 * (wx < 0 ? -1 : 1));
    ctx.strokeStyle = '#FFE484';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, TAU);
    ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * 11, -Math.sin(a) * 11);
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Q版精致全身战甲躯干（暗红/玄青战袍 + 鎏金护心镜 + 玉带 + 战靴）
  // 双靴
  fillRR(ctx, -20, 24, 15, 16, 6, '#1E2A38');
  fillRR(ctx, 5, 24, 15, 16, 6, '#1E2A38');
  strokeRR(ctx, -20, 24, 15, 16, 6, '#F2C65E', 1.4);
  strokeRR(ctx, 5, 24, 15, 16, 6, '#F2C65E', 1.4);

  // 战甲裙摆
  const robeG = ctx.createLinearGradient(0, -14, 0, 30);
  robeG.addColorStop(0, hero.color || '#D93A2B');
  robeG.addColorStop(1, '#1B2432');
  ctx.fillStyle = robeG;
  ctx.beginPath();
  ctx.moveTo(-26, 26);
  ctx.quadraticCurveTo(-28, -2, -16, -12);
  ctx.lineTo(16, -12);
  ctx.quadraticCurveTo(28, -2, 26, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#F5CB5C';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 中央莲花/龙纹护心金甲
  const armorG = ctx.createLinearGradient(0, -10, 0, 14);
  armorG.addColorStop(0, '#FFF2B2');
  armorG.addColorStop(0.5, '#E5A82E');
  armorG.addColorStop(1, '#8C520C');
  ctx.fillStyle = armorG;
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.lineTo(16, -8);
  ctx.lineTo(12, 12);
  ctx.lineTo(0, 18);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#522906';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // 护心宝玉
  circle(ctx, 0, 2, 5.5, '#38E8D8');
  circle(ctx, -1.5, 0.5, 2.1, '#FFFFFF');

  // 双肩鎏金云肩
  for (const sgn of [-1, 1]) {
    ellipse(ctx, sgn * 22, -5, 11, 8, armorG);
    ctx.strokeStyle = '#522906';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  // 5. 高精 Q 版英雄头部
  drawHeroAvatar(ctx, heroId, 0, -34, 30);

  // 6. 右手持专属传说神兵（动态挥舞 + 剑气火芒）
  ctx.save();
  ctx.translate(38, -6);
  ctx.rotate(-0.28 + Math.sin(t * 3.8) * 0.12 - flourish * 0.85);
  const wGlow = ctx.createRadialGradient(0, -24, 4, 0, -24, 38);
  wGlow.addColorStop(0, 'rgba(255, 236, 140, 0.65)');
  wGlow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  circle(ctx, 0, -24, 38, wGlow);
  drawWeaponArt(ctx, wid, 0, -8, 108);
  ctx.restore();

  // 点击绽放金光冲击环
  if (flourish > 0.02) {
    ctx.save();
    ctx.globalAlpha = flourish;
    ctx.strokeStyle = '#FFE88A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -10, 56 + (1 - flourish) * 70, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // 7. 精致玄金半透明台词气泡
  if (speech) {
    const bw = Math.max(126, speech.length * 14 + 30);
    const bx = 0;
    const by = -94;
    drawLacquerCapsule(ctx, bx - bw / 2, by - 16, bw, 32, {
      radius: 16,
      border: '#F5CB5C',
      bgTop: 'rgba(26, 40, 56, 0.94)',
      bgBot: 'rgba(13, 22, 34, 0.96)',
    });
    ctx.fillStyle = '#FFF5D0';
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(speech, bx, by + 0.5);
  }
  ctx.restore();
}

export function drawHomeBanterHero(ctx, heroId, char, x, y, facing, t, speech) {
  drawShowcaseHero(ctx, heroId, x, y, t, { speech });
}

// ---------- 战场 Q 版精绘玄甲小兵（彻底告别光秃秃的「刀/弓/盾」文字！） ----------
export function drawTroopUnit(ctx, u, sx, sy, t = 0) {
  const isPlayer = u.side === 'player';
  const tier = Math.max(1, Math.min(5, u.level || 1));
  const bob = Math.abs(Math.sin(u.walkPhase)) * 2.8;
  const stride = Math.sin(u.walkPhase) * 3.2;
  const scale = 0.94 + (tier - 1) * 0.065;
  const swing = u.swingAnim > 0 ? Math.sin(u.swingAnim * Math.PI) : 0;

  // 阵营战甲色（我方西岐青玉鎏金 vs 敌方朝歌赤焰暗铜）
  const armorTop = isPlayer ? '#32B89A' : '#E04238';
  const armorBot = isPlayer ? '#13544B' : '#6E1418';
  const capeCol = isPlayer ? '#1A7B8E' : '#8A1C28';
  const trimCol = tier >= 4 ? '#FFE47A' : isPlayer ? '#E5B852' : '#E89062';

  ctx.save();
  ctx.translate(sx, sy);

  // 落地阴影
  ellipse(ctx, 0, 11 * scale, 11 * scale, 4 * scale, 'rgba(6, 12, 18, 0.42)');

  // 高阶品阶脚底战气法环（卓越蓝 / 史诗紫 / 传说鎏金火焰）
  if (tier >= 3) {
    const auraMap = {
      3: ['rgba(56, 189, 248, 0.34)', '#38BDF8'],
      4: ['rgba(168, 85, 247, 0.42)', '#C084FC'],
      5: ['rgba(251, 191, 36, 0.5)', '#FDE047'],
    };
    const [aFill, aStroke] = auraMap[tier];
    ellipse(ctx, 0, 9 * scale, 14 * scale, 5.5 * scale, aFill);
    ctx.strokeStyle = aStroke;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 9 * scale, 14 * scale, 5.5 * scale, 0, 0, TAU);
    ctx.stroke();
  }

  // 强化 / 减速 / 灼烧状态特效
  if (u.buffTimer > 0) circle(ctx, 0, 0, 16 * scale, 'rgba(255, 220, 92, 0.32)');
  if (u.slowTimer > 0) circle(ctx, 0, 2, 14 * scale, 'rgba(80, 210, 255, 0.35)');
  if (u.burnTimer > 0) circle(ctx, 0, 0, 14 * scale, 'rgba(255, 92, 42, 0.38)');

  ctx.translate(0, -bob);
  ctx.scale(scale, scale);

  const faceDir = isPlayer ? 1 : -1;

  // 1. 飘动小披风
  ctx.fillStyle = capeCol;
  ctx.beginPath();
  ctx.moveTo(-6, -3);
  ctx.lineTo(6, -3);
  ctx.lineTo(9, 9 + Math.sin(t * 9 + u.id) * 1.5);
  ctx.lineTo(-9, 9 - Math.sin(t * 9 + u.id) * 1.5);
  ctx.closePath();
  ctx.fill();

  // 2. 迈步双足
  ctx.fillStyle = '#18222C';
  circle(ctx, -3.5, 9 + stride * 0.4, 2.6, '#18222C');
  circle(ctx, 3.5, 9 - stride * 0.4, 2.6, '#18222C');

  // 3. Q 版战甲身躯
  const bodyG = ctx.createLinearGradient(0, -5, 0, 9);
  bodyG.addColorStop(0, u.hitFlash > 0.3 ? '#FFFFFF' : armorTop);
  bodyG.addColorStop(1, u.hitFlash > 0.3 ? '#FFE8C8' : armorBot);
  fillRR(ctx, -7.5, -4, 15, 13, 5, bodyG);
  strokeRR(ctx, -7.5, -4, 15, 13, 5, trimCol, 1.2);
  // 胸甲腰带金扣
  ctx.fillStyle = trimCol;
  ctx.fillRect(-6.5, 3, 13, 2.2);

  // 4. Q 版小将头部 + 兵种专属战盔
  circle(ctx, 0, -9.5, 6.2, u.hitFlash > 0.3 ? '#FFFFFF' : '#FFE3C6');
  ctx.strokeStyle = '#2B221C';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // 坚毅小眼神
  circle(ctx, -2.2, -9.2, 1.05, '#181E24');
  circle(ctx, 2.2, -9.2, 1.05, '#181E24');

  // 战盔与羽缨（按兵种区分轮廓）
  if (u.troopId === 'shield') {
    // 金甲巨盾盔
    ctx.fillStyle = armorBot;
    ctx.beginPath();
    ctx.arc(0, -10.5, 6.8, Math.PI, TAU);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // 顶冠金角
    ctx.fillStyle = '#FFE47A';
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(3, -15);
    ctx.lineTo(-3, -15);
    ctx.closePath();
    ctx.fill();
  } else if (u.troopId === 'archer') {
    // 翎羽游侠帽
    ctx.fillStyle = isPlayer ? '#166556' : '#8C1D24';
    ctx.beginPath();
    ctx.arc(0, -10.5, 6.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.closePath();
    ctx.fill();
    // 飘逸翎羽
    ctx.strokeStyle = '#FFE88A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -15);
    ctx.quadraticCurveTo(10, -20, 8, -12);
    ctx.stroke();
  } else if (u.troopId === 'spear') {
    // 疾风刺客抹额红带
    fillRR(ctx, -6.4, -14.5, 12.8, 4, 2, isPlayer ? '#184E68' : '#7A1828');
    ctx.strokeStyle = isPlayer ? '#5CE5D0' : '#FF7B72';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -12.5);
    ctx.quadraticCurveTo(12, -13 + Math.sin(t * 10) * 2, 13, -8);
    ctx.stroke();
  } else {
    // 玄甲刀卫铁盔 + 红缨
    ctx.fillStyle = '#2B3B4B';
    ctx.beginPath();
    ctx.arc(0, -10.5, 6.6, Math.PI, TAU);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    circle(ctx, 0, -17.5, 2.5, isPlayer ? '#F5C445' : '#FF5A4E');
  }

  // 5. 兵种手持精绘武器 + 攻击挥砍特效
  ctx.save();
  if (u.troopId === 'blade') {
    ctx.translate(8, 1);
    ctx.rotate(-0.4 + swing * faceDir * -1.4);
    ctx.fillStyle = '#EDF7FF';
    ctx.beginPath();
    ctx.moveTo(-1.5, 4);
    ctx.lineTo(-2.5, -13);
    ctx.quadraticCurveTo(5, -15, 4.5, -5);
    ctx.lineTo(1.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 1;
    ctx.stroke();
    if (swing > 0.25) {
      ctx.strokeStyle = isPlayer ? 'rgba(92, 240, 218, 0.85)' : 'rgba(255, 110, 90, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-4, -2, 15, -1.6, 0.4);
      ctx.stroke();
    }
  } else if (u.troopId === 'archer') {
    ctx.translate(8, 0);
    ctx.strokeStyle = '#F5CB5C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-2, 0, 8.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = isPlayer ? '#7CE8FF' : '#FF9482';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(9, 0);
    ctx.stroke();
  } else if (u.troopId === 'shield') {
    ctx.translate(8, 1);
    const shG = ctx.createLinearGradient(-5, -8, 5, 9);
    shG.addColorStop(0, isPlayer ? '#38869C' : '#B8342A');
    shG.addColorStop(1, isPlayer ? '#163B4D' : '#581414');
    ctx.fillStyle = shG;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6.5, -5);
    ctx.lineTo(5.5, 5);
    ctx.lineTo(0, 10);
    ctx.lineTo(-5.5, 5);
    ctx.lineTo(-6.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFE07A';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    circle(ctx, 0, 0, 2.3, '#FFE89E');
  } else {
    // 疾风长枪突刺
    ctx.translate(8, 0);
    const thrust = swing * 7;
    ctx.rotate(-0.35 * faceDir);
    ctx.strokeStyle = '#D49A3A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 9 - thrust);
    ctx.lineTo(0, -12 - thrust);
    ctx.stroke();
    ctx.fillStyle = '#FF4238';
    ctx.beginPath();
    ctx.moveTo(0, -10 - thrust);
    ctx.lineTo(-3.2, -5 - thrust);
    ctx.lineTo(3.2, -5 - thrust);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F2FAFF';
    ctx.beginPath();
    ctx.moveTo(0, -18 - thrust);
    ctx.lineTo(2.8, -10 - thrust);
    ctx.lineTo(-2.8, -10 - thrust);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 受损时显示极细微血条
  if (u.hp < u.maxHp) {
    const ratio = Math.max(0, u.hp / Math.max(1, u.maxHp));
    fillRR(ctx, -10, -22, 20, 3.2, 1.6, 'rgba(8, 12, 18, 0.78)');
    fillRR(ctx, -9.5, -21.5, Math.max(1.5, 19 * ratio), 2.2, 1.1, isPlayer ? '#5CE59E' : '#FF6B5C');
  }

  if (u.stunTimer > 0) {
    ctx.fillStyle = '#FFE066';
    ctx.font = `800 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('★', Math.sin(t * 10) * 6, -24);
  }
  ctx.restore();
}

export function drawBattleHero(ctx, u, sx, sy, t = 0) {
  const isPlayer = u.side === 'player';
  const bob = Math.sin(u.walkPhase * 1.1 + t * 4.2) * 3;
  const swing = u.swingAnim > 0 ? Math.sin(u.swingAnim * Math.PI) * 0.85 : 0;

  ctx.save();
  ctx.translate(sx, sy);

  // 地面玄金/赤紫法阵光环
  const auraGrad = ctx.createRadialGradient(0, 13, 4, 0, 13, 38);
  auraGrad.addColorStop(0, isPlayer ? 'rgba(255, 228, 128, 0.78)' : 'rgba(244, 72, 118, 0.72)');
  auraGrad.addColorStop(0.58, isPlayer ? 'rgba(56, 224, 188, 0.3)' : 'rgba(196, 36, 78, 0.28)');
  auraGrad.addColorStop(1, 'rgba(255, 214, 96, 0)');
  ellipse(ctx, 0, 14, 36, 13.5, auraGrad);
  ctx.strokeStyle = isPlayer ? '#FFE07A' : '#FF6B96';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(0, 14, 25, 9, 0, 0, TAU);
  ctx.stroke();

  ctx.translate(0, -bob);

  // 背后旋转神光法轮
  ctx.save();
  ctx.translate(0, -10);
  ctx.rotate(t * (isPlayer ? 0.9 : -0.9));
  ctx.strokeStyle = isPlayer ? 'rgba(255, 224, 116, 0.72)' : 'rgba(255, 110, 152, 0.68)';
  ctx.lineWidth = 1.7;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  if (u.shieldHp > 0) {
    const shGlow = ctx.createRadialGradient(0, -2, 18, 0, -2, 31);
    shGlow.addColorStop(0, 'rgba(255, 238, 148, 0.08)');
    shGlow.addColorStop(1, 'rgba(255, 224, 110, 0.55)');
    circle(ctx, 0, -2, 31, shGlow);
    ctx.strokeStyle = '#FFF09E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -2, 29, 0, TAU);
    ctx.stroke();
  }

  // 哪吒风火轮 / 雷震子雷翼特色细节
  if (u.heroId === 'nezha') {
    for (const wx of [-9, 9]) {
      circle(ctx, wx, 15, 6.5, 'rgba(255, 112, 42, 0.75)');
      ctx.strokeStyle = '#FFE47A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(wx, 15, 4.2, 0, TAU);
      ctx.stroke();
    }
  } else if (u.heroId === 'leizhenzi') {
    for (const sgn of [-1, 1]) {
      ctx.fillStyle = 'rgba(72, 142, 248, 0.85)';
      ctx.beginPath();
      ctx.moveTo(sgn * 8, -4);
      ctx.lineTo(sgn * 28, -16 + Math.sin(t * 14) * 3);
      ctx.lineTo(sgn * 22, 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 全身 Q 版战袍、鎏金胸甲与飘带
  const cloakWave = Math.sin(t * 8 + u.id) * 3.5;
  ctx.fillStyle = u.hitFlash > 0.3 ? '#FFFFFF' : u.color;
  ctx.strokeStyle = '#F5CB5C';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-16 - cloakWave * 0.4, 15);
  ctx.quadraticCurveTo(-18, 0, -10, -5);
  ctx.lineTo(10, -5);
  ctx.quadraticCurveTo(18, 0, 16 + cloakWave * 0.4, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 鎏金胸甲与玉带
  fillRR(ctx, -9, -2, 18, 10, 4, '#E8B23A');
  fillRR(ctx, -11, 5, 22, 3.8, 2, u.accent || '#FFF0A0');
  circle(ctx, 0, 3, 2.8, '#3CE8D8');

  // 封神武将高精头像
  drawHeroAvatar(ctx, u.heroId, 0, -13, 16);

  // 挥舞专属神兵 + 攻击弧光
  ctx.save();
  ctx.translate(19, -3);
  ctx.rotate(swing * (isPlayer ? -1 : 1) + (isPlayer ? -0.35 : 0.35));
  drawWeaponArt(ctx, u.weaponId, 0, 0, 48);
  if (swing > 0.3) {
    ctx.strokeStyle = u.accent || '#FFE88A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-8, 0, 26, -1.3, 0.7);
    ctx.stroke();
  }
  ctx.restore();

  // 玄金尊贵名牌微胶囊
  const nameW = Math.max(44, u.name.length * 13 + 16);
  const nameY = -39;
  fillRR(ctx, -nameW / 2, nameY - 9, nameW, 18, 9, isPlayer ? 'rgba(12, 22, 34, 0.92)' : 'rgba(54, 14, 24, 0.92)');
  strokeRR(ctx, -nameW / 2, nameY - 9, nameW, 18, 9, isPlayer ? '#F5CB5C' : '#FF789A', 1.3);
  ctx.font = `900 11.5px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isPlayer ? '#FFF4B8' : '#FFE0EC';
  ctx.fillText(u.name, 0, nameY + 0.5);

  // 炫亮生命条
  const bw = 48;
  const ratio = Math.max(0, Math.min(1, u.hp / u.maxHp));
  fillRR(ctx, -bw / 2, 18, bw, 6, 3, 'rgba(8, 14, 20, 0.9)');
  if (ratio > 0) {
    const hpG = ctx.createLinearGradient(-bw / 2, 18, -bw / 2, 24);
    if (isPlayer) {
      hpG.addColorStop(0, '#72F7B6');
      hpG.addColorStop(1, '#1A9E62');
    } else {
      hpG.addColorStop(0, '#FF8478');
      hpG.addColorStop(1, '#C9241E');
    }
    fillRR(ctx, -bw / 2 + 1, 19, Math.max(2, (bw - 2) * ratio), 4, 2, hpG);
  }
  strokeRR(ctx, -bw / 2, 18, bw, 6, 3, 'rgba(255, 242, 190, 0.42)', 0.9);
  ctx.restore();
}

export function drawCommander(ctx, side, sx, sy, dir, phase, speech) {
  const isPlayer = side === 'player';
  const hop = Math.abs(Math.sin(phase)) * 2.4;
  const gallop = Math.sin(phase * 1.4) * 4.5;
  ctx.save();
  ctx.translate(sx, sy);

  // 马蹄尘雾 + 地面柔影
  ellipse(ctx, 0, 15, 21, 5.5, 'rgba(6, 12, 18, 0.42)');
  circle(ctx, -dir * 16, 13, 3.2, 'rgba(245, 232, 198, 0.25)');

  ctx.translate(0, -hop);
  ctx.save();
  ctx.scale(dir >= 0 ? 1 : -1, 1);

  // 披甲天马：矫健四蹄 + 银鬃马尾 + 战马金甲
  ctx.strokeStyle = isPlayer ? '#D8E8F2' : '#4E2A30';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 6);
  ctx.lineTo(-14 - gallop * 0.55, 15);
  ctx.moveTo(-5, 7);
  ctx.lineTo(-3 + gallop * 0.55, 15);
  ctx.moveTo(6, 7);
  ctx.lineTo(5 - gallop * 0.55, 15);
  ctx.moveTo(11, 6);
  ctx.lineTo(15 + gallop * 0.55, 15);
  ctx.stroke();

  // 飘逸马尾
  ctx.strokeStyle = isPlayer ? '#FFE8A0' : '#FF8266';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-15, 1);
  ctx.quadraticCurveTo(-24, 3 + Math.sin(phase) * 2, -23, 11);
  ctx.stroke();

  // 战马躯干 + 鎏金马鞍马铠
  const horseG = ctx.createLinearGradient(0, -5, 0, 10);
  horseG.addColorStop(0, isPlayer ? '#FFFFFF' : '#7A3236');
  horseG.addColorStop(1, isPlayer ? '#B8CCD8' : '#3A1418');
  ellipse(ctx, 0, 3, 15.5, 8.2, horseG);
  ctx.strokeStyle = '#F2C65E';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  fillRR(ctx, -7, -4, 13, 8, 3.5, isPlayer ? '#1C8C68' : '#C92B24');
  strokeRR(ctx, -7, -4, 13, 8, 3.5, '#FFE07A', 1.1);

  // 昂首马头
  ctx.fillStyle = horseG;
  ctx.beginPath();
  ctx.moveTo(9, 1);
  ctx.quadraticCurveTo(14, -9, 19.5, -9);
  ctx.lineTo(24, -4.5);
  ctx.lineTo(18, 1);
  ctx.lineTo(12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#E5B44C';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  circle(ctx, 18.5, -6, 1.2, '#101820');

  // 披甲封神大元帅（金盔红缨 + 绣金帅旗）
  const genG = ctx.createLinearGradient(0, -16, 0, -2);
  genG.addColorStop(0, isPlayer ? '#FFE484' : '#F05648');
  genG.addColorStop(1, isPlayer ? '#C27C14' : '#7A1614');
  fillRR(ctx, -6, -15, 12, 13, 4, genG);
  strokeRR(ctx, -6, -15, 12, 13, 4, '#FFF2B8', 1.1);
  circle(ctx, 0, -19.5, 5.8, '#FFE4C6');
  // 黄金兜鍪
  ctx.fillStyle = isPlayer ? '#1E7A64' : '#5E1820';
  ctx.beginPath();
  ctx.arc(0, -20.5, 6.2, Math.PI, TAU);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFE07A';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // 飘扬帅旗
  ctx.strokeStyle = '#F2C65E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -5);
  ctx.lineTo(-9, -36);
  ctx.stroke();
  const flagG = ctx.createLinearGradient(-26, -34, -9, -22);
  flagG.addColorStop(0, isPlayer ? '#22A878' : '#E03B2F');
  flagG.addColorStop(1, isPlayer ? '#0E5840' : '#7D1614');
  ctx.fillStyle = flagG;
  ctx.beginPath();
  ctx.moveTo(-9, -35);
  ctx.lineTo(-27, -30 + Math.sin(phase) * 2);
  ctx.lineTo(-9, -22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFE484';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  if (speech) {
    const bw = Math.max(92, speech.length * 11.5 + 22);
    drawLacquerCapsule(ctx, -bw / 2, -54, bw, 24, {
      radius: 12,
      border: '#F2C65E',
      bgTop: 'rgba(20, 32, 46, 0.94)',
      bgBot: 'rgba(10, 18, 28, 0.96)',
      shadow: false,
    });
    ctx.fillStyle = '#FFF4C8';
    ctx.font = `800 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(speech, 0, -41.5);
  }
  ctx.restore();
}

// ---------- 战场实时掉落武器飘标 ----------
export function drawLootTag(ctx, loot, sx, sy) {
  const rar = RARITIES[loot.rarity] || RARITIES.common;
  const alpha = Math.min(1, loot.timer / 0.45);
  ctx.save();
  ctx.globalAlpha = alpha;
  const tw = Math.max(60, loot.name.length * 12.5 + 18);
  fillRR(ctx, sx - tw / 2, sy - 9, tw, 22, 11, 'rgba(10, 14, 20, 0.25)');
  fillRR(ctx, sx - tw / 2, sy - 11, tw, 22, 11, rar.bg);
  strokeRR(ctx, sx - tw / 2, sy - 11, tw, 22, 11, rar.border, 1.6);
  ctx.font = `800 11px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = rar.text;
  ctx.fillText(loot.name, sx, sy + 0.5);
  ctx.restore();
}

// ---------- 7×4 2.5D 阵营区分青石城墙阵地（我方青黛鎏金城 / 敌方玄红青铜城 + 统一2×1封神神坛） ----------
export function drawBaseGrid(ctx, sideState, layout, opts = {}) {
  const { x0, y0, cellW, cellH } = layout;
  const { grid, side } = sideState;
  const isPlayer = side === 'player';
  const {
    draggingItem = null,
    draggingSource = null,
    selectedSource = null,
    hoverCell = null,
    expandable = [],
    t = 0,
  } = opts;
  const expandSet = new Set(expandable.map((p) => `${p.r},${p.c}`));

  // 阵营城墙色阶（青黛玉金 vs 曜红古铜）
  const wallBase = isPlayer ? '#1E3038' : '#351D21';
  const wallBrickA = isPlayer ? '#375460' : '#5E3238';
  const wallBrickB = isPlayer ? '#2C444F' : '#4E282D';
  const wallTopHi = isPlayer ? '#80A8B4' : '#B87880';
  const wallDepth = isPlayer ? '#142228' : '#261215';
  const wallTrim = isPlayer ? 'rgba(229, 180, 76, 0.7)' : 'rgba(224, 118, 96, 0.65)';

  // 1. 拖铁锹时绘制 7×4 淡网格与四向正交可扩建翡翠绿框格
  if (draggingItem && draggingItem.kind === 'shovel' && isPlayer) {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (grid[r][c].unlocked) continue;
        const cx = x0 + c * cellW;
        const cy = y0 + r * cellH;
        const canExp = expandSet.has(`${r},${c}`);
        fillRR(ctx, cx + 1.5, cy + 1.5, cellW - 3, cellH - 3, 4, canExp ? C.expandGreen : 'rgba(130, 152, 146, 0.16)');
        strokeRR(
          ctx,
          cx + 1.5,
          cy + 1.5,
          cellW - 3,
          cellH - 3,
          4,
          canExp ? C.expandStroke : 'rgba(92, 116, 110, 0.28)',
          canExp ? 2 : 1
        );
      }
    }
  }

  // 2. 2.5D 分块城墙外框（柔影 + 前立面厚度裙边 + 砖块砌缝 + 鎏金角饰）
  const wallT = 6;
  const skirtH = 5;
  const isUnlocked = (rr, cc) => rr >= 0 && rr < GRID_ROWS && cc >= 0 && cc < GRID_COLS && grid[rr][cc].unlocked;
  ctx.save();
  // 城基柔和投影
  ctx.fillStyle = 'rgba(12, 20, 24, 0.24)';
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!grid[r][c].unlocked) continue;
      const cx = x0 + c * cellW;
      const cy = y0 + r * cellH;
      ctx.fillRect(cx - wallT + 2, cy - wallT + 4, cellW + wallT * 2, cellH + wallT * 2 + skirtH);
    }
  }
  // 2.5D 前立面深度裙边（暴露底缘）
  ctx.fillStyle = wallDepth;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!grid[r][c].unlocked) continue;
      if (!isUnlocked(r + 1, c)) {
        const cx = x0 + c * cellW;
        const cy = y0 + r * cellH;
        ctx.fillRect(cx - wallT, cy + cellH + wallT - 1, cellW + wallT * 2, skirtH + 1);
      }
    }
  }
  // 城墙主体底色
  ctx.fillStyle = wallBase;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!grid[r][c].unlocked) continue;
      const cx = x0 + c * cellW;
      const cy = y0 + r * cellH;
      ctx.fillRect(cx - wallT, cy - wallT, cellW + wallT * 2, cellH + wallT * 2);
    }
  }
  // 沿暴露外缘绘制斜切石砖与顶部明棱
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!grid[r][c].unlocked) continue;
      const cx = x0 + c * cellW;
      const cy = y0 + r * cellH;
      const bricksH = 3;
      const bw = cellW / bricksH;
      // 顶墙
      if (!isUnlocked(r - 1, c)) {
        for (let k = 0; k < bricksH; k++) {
          ctx.fillStyle = (c + k) % 2 === 0 ? wallBrickA : wallBrickB;
          ctx.fillRect(cx + k * bw + 1, cy - wallT + 1, bw - 2, wallT - 1);
          ctx.fillStyle = wallTopHi;
          ctx.fillRect(cx + k * bw + 1, cy - wallT + 1, bw - 2, 1.3);
        }
      }
      // 底墙
      if (!isUnlocked(r + 1, c)) {
        for (let k = 0; k < bricksH; k++) {
          ctx.fillStyle = (c + k) % 2 === 0 ? wallBrickB : wallBase;
          ctx.fillRect(cx + k * bw + 1, cy + cellH, bw - 2, wallT - 1);
          ctx.fillStyle = wallTopHi;
          ctx.globalAlpha = 0.55;
          ctx.fillRect(cx + k * bw + 1, cy + cellH, bw - 2, 1.1);
          ctx.globalAlpha = 1;
        }
      }
      // 左墙
      if (!isUnlocked(r, c - 1)) {
        const bh = cellH / 2;
        for (let k = 0; k < 2; k++) {
          ctx.fillStyle = (r + k) % 2 === 0 ? wallBrickA : wallBrickB;
          ctx.fillRect(cx - wallT + 1, cy + k * bh + 1, wallT - 1, bh - 2);
          ctx.fillStyle = wallTopHi;
          ctx.fillRect(cx - wallT + 1, cy + k * bh + 1, 1.3, bh - 2);
        }
      }
      // 右墙
      if (!isUnlocked(r, c + 1)) {
        const bh = cellH / 2;
        for (let k = 0; k < 2; k++) {
          ctx.fillStyle = (r + k) % 2 === 0 ? wallBrickB : wallBase;
          ctx.fillRect(cx + cellW, cy + k * bh + 1, wallT - 1, bh - 2);
        }
      }
      // 外露转角金/铜垛口钉饰
      if (!isUnlocked(r - 1, c) && !isUnlocked(r, c - 1)) {
        ctx.fillStyle = wallTrim;
        ctx.fillRect(cx - wallT + 1, cy - wallT + 1, 4, 4);
      }
      if (!isUnlocked(r - 1, c) && !isUnlocked(r, c + 1)) {
        ctx.fillStyle = wallTrim;
        ctx.fillRect(cx + cellW + wallT - 5, cy - wallT + 1, 4, 4);
      }
      if (!isUnlocked(r + 1, c) && !isUnlocked(r, c - 1)) {
        ctx.fillStyle = wallTrim;
        ctx.fillRect(cx - wallT + 1, cy + cellH + wallT - 5, 4, 4);
      }
      if (!isUnlocked(r + 1, c) && !isUnlocked(r, c + 1)) {
        ctx.fillStyle = wallTrim;
        ctx.fillRect(cx + cellW + wallT - 5, cy + cellH + wallT - 5, 4, 4);
      }
    }
  }
  ctx.restore();

  // 3. 逐格绘制内部宣丝格与常规建筑（2×1 神坛单独在下一遍统一跨格精绘，消除中缝）
  const shrinesToDraw = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r][c];
      if (!cell.unlocked) continue;
      if (cell.kind === 'heroShrine') {
        if (cell.isPrimary) shrinesToDraw.push(cell);
        continue;
      }

      const cx = x0 + c * cellW;
      const cy = y0 + r * cellH;
      const isBeingDragged =
        draggingSource && draggingSource.kind === 'board' && draggingSource.r === r && draggingSource.c === c;
      const isSelected =
        selectedSource && selectedSource.kind === 'board' && selectedSource.r === r && selectedSource.c === c;

      // 玄金深玉暗纹战棋格底（告别简陋纯白表格框！）
      const slotBg = isPlayer ? '#152532' : '#26151B';
      ctx.fillStyle = slotBg;
      ctx.fillRect(cx, cy, cellW, cellH);
      ctx.strokeStyle = isPlayer ? 'rgba(110, 186, 182, 0.28)' : 'rgba(224, 116, 110, 0.26)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, cellW - 1, cellH - 1);

      ctx.save();
      if (isBeingDragged) ctx.globalAlpha = 0.28;

      if (cell.kind === 'empty') {
        ctx.strokeStyle = isPlayer ? 'rgba(92, 220, 194, 0.34)' : 'rgba(235, 130, 118, 0.3)';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + cellW / 2 - 5.5, cy + cellH / 2);
        ctx.lineTo(cx + cellW / 2 + 5.5, cy + cellH / 2);
        ctx.moveTo(cx + cellW / 2, cy + cellH / 2 - 5.5);
        ctx.lineTo(cx + cellW / 2, cy + cellH / 2 + 5.5);
        ctx.stroke();
      } else if (cell.kind === 'campfire') {
        const hearthG = ctx.createRadialGradient(
          cx + cellW / 2,
          cy + cellH / 2,
          2,
          cx + cellW / 2,
          cy + cellH / 2,
          cellW * 0.58
        );
        hearthG.addColorStop(0, 'rgba(255, 192, 72, 0.42)');
        hearthG.addColorStop(1, isPlayer ? '#182C3A' : '#30161C');
        fillRR(ctx, cx + 1.5, cy + 1.5, cellW - 3, cellH - 3, 5, hearthG);
        strokeRR(ctx, cx + 1.5, cy + 1.5, cellW - 3, cellH - 3, 5, 'rgba(245, 196, 69, 0.65)', 1.3);
        drawCampfire(ctx, cx + cellW / 2, cy + cellH / 2 + 2, Math.min(cellW, cellH) * 0.76, t);
      } else if (cell.kind === 'troop') {
        const spec = TROOP_MAP[cell.troopId];
        const copies = Math.max(1, cell.copies || 1);
        const tier = getTroopTierByCopies(copies);
        const rar = RARITIES[TIER_RARITY[Math.min(4, tier - 1)]];
        const power = getTroopPower(cell.troopId, copies);

        // 玄金 RPG 兵营卡牌渐变底色
        const tierTopMap = {
          1: isPlayer ? '#213847' : '#3B1F26',
          2: '#1B4B3E',
          3: '#1B3E64',
          4: '#42225E',
          5: '#6B3D0E',
        };
        const tierBotMap = {
          1: isPlayer ? '#12222E' : '#241116',
          2: '#0E2924',
          3: '#0E223A',
          4: '#231036',
          5: '#3B1F06',
        };
        const cardG = ctx.createLinearGradient(cx, cy, cx, cy + cellH);
        cardG.addColorStop(0, tierTopMap[tier] || tierTopMap[1]);
        cardG.addColorStop(1, tierBotMap[tier] || tierBotMap[1]);
        fillRR(ctx, cx + 1.5, cy + 1.5, cellW - 3, cellH - 3, 5.5, cardG);

        // 底部自下而上的鎏金出兵充能进度条
        const prog = Math.max(0, Math.min(1, cell.spawnTimer / Math.max(0.1, cell.spawnInterval)));
        fillRR(ctx, cx + 3, cy + cellH - 5, (cellW - 6) * prog, 2.8, 1.4, tier >= 4 ? '#FFE066' : '#5CE5C8');

        // 品质发光边框（传说金焰呼吸闪烁）
        const borderCol = tier === 1 ? (isPlayer ? 'rgba(130, 198, 208, 0.55)' : 'rgba(232, 126, 118, 0.55)') : rar.color;
        strokeRR(ctx, cx + 1.8, cy + 1.8, cellW - 3.6, cellH - 3.6, 5.5, borderCol, tier >= 4 ? 2.2 : tier >= 2 ? 1.8 : 1.2);

        // 左侧微绘精装武器徽章 + 右下精干兵种汉字识别标（错位排布，绝不拥挤碰撞）
        drawTroopMiniEmblem(ctx, cell.troopId, cx + cellW * 0.31, cy + cellH * 0.5, Math.min(cellW, cellH) * 0.27, isPlayer);

        ctx.font = `900 ${Math.round(Math.min(cellW, cellH) * 0.31)}px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawCleanText(
          ctx,
          spec ? spec.char : '兵',
          cx + cellW * 0.76,
          cy + cellH * 0.68,
          isPlayer ? '#FFF4CE' : '#FFD6D2',
          'rgba(8, 12, 18, 0.88)',
          1.2
        );

        // 右上角战力品质微标
        const badgeStr = String(power);
        const bw = Math.max(15, badgeStr.length * 6.2 + 6);
        const bh = 12.5;
        fillRR(ctx, cx + cellW - bw - 2, cy + 2, bw, bh, 4, tier === 1 ? '#2E4050' : rar.color);
        ctx.font = `800 9px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(badgeStr, cx + cellW - bw / 2 - 2, cy + 8.5);
      } else if (cell.kind === 'heroPart') {
        const hero = HERO_MAP[cell.heroId];
        const hpG = ctx.createLinearGradient(cx, cy, cx + cellW, cy + cellH);
        hpG.addColorStop(0, '#5E2418');
        hpG.addColorStop(0.5, '#3E1A18');
        hpG.addColorStop(1, '#261014');
        fillRR(ctx, cx + 1.5, cy + 1.5, cellW - 3, cellH - 3, 5.5, hpG);
        strokeRR(ctx, cx + 1.8, cy + 1.8, cellW - 3.6, cellH - 3.6, 5.5, '#F5CB5C', 2.1);
        const fontPx = Math.round(Math.min(cellW, cellH) * 0.56);
        ctx.font = `900 ${fontPx}px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawCleanText(ctx, cell.char, cx + cellW / 2, cy + cellH / 2 + 1, '#FFF1A8', hero ? hero.color : '#8C2214', 1.8);
        ctx.font = `800 8px ${FONT_SANS}`;
        ctx.fillStyle = '#FFE082';
        ctx.textAlign = 'right';
        ctx.fillText('仙', cx + cellW - 3.5, cy + 9);
      }
      ctx.restore();

      if (isSelected) {
        strokeRR(ctx, cx + 1.5, cy + 1.5, cellW - 3, cellH - 3, 4.5, '#F5C445', 2.8);
      }

      if (cell.flash > 0) {
        ctx.fillStyle = `rgba(255, 246, 185, ${Math.min(0.75, cell.flash * 0.75)})`;
        ctx.fillRect(cx, cy, cellW, cellH);
      }
    }
  }

  // 4. 统一跨两格绘制 2×1 封神武将合体神坛（无中间分割线 + 鎏金回纹角饰）
  for (const shrine of shrinesToDraw) {
    const hero = HERO_MAP[shrine.heroId];
    const sx = x0 + shrine.c * cellW;
    const sy = y0 + shrine.r * cellH;
    const sw = cellW * 2;
    const sh = cellH;
    const glow = 0.78 + Math.sin(t * 5) * 0.22;

    const bgG = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    if (isPlayer) {
      bgG.addColorStop(0, '#5E2810');
      bgG.addColorStop(0.5, '#9A5412');
      bgG.addColorStop(1, '#3D1C0B');
    } else {
      bgG.addColorStop(0, '#5E162B');
      bgG.addColorStop(0.5, '#8A2444');
      bgG.addColorStop(1, '#380E1B');
    }
    fillRR(ctx, sx + 1, sy + 1, sw - 2, sh - 2, 6, bgG);

    if (shrine.spawnInterval > 0) {
      const prog = Math.max(0, Math.min(1, shrine.spawnTimer / shrine.spawnInterval));
      fillRR(ctx, sx + 4, sy + sh - 5.5, (sw - 8) * prog, 3, 1.5, '#FFE88A');
    }

    strokeRR(
      ctx,
      sx + 1.5,
      sy + 1.5,
      sw - 3,
      sh - 3,
      6,
      isPlayer ? `rgba(255, 224, 118, ${glow})` : `rgba(255, 110, 152, ${glow})`,
      2.4
    );
    strokeRR(ctx, sx + 4, sy + 4, sw - 8, sh - 8, 4, 'rgba(255, 245, 200, 0.45)', 1);

    const avR = Math.min(15, sh * 0.36);
    drawHeroAvatar(ctx, shrine.heroId, sx + cellW * 0.5, sy + sh / 2, avR);

    ctx.font = `900 ${Math.round(Math.min(22, sh * 0.52))}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(
      ctx,
      hero ? hero.charA + hero.charB : shrine.char,
      sx + cellW * 1.38,
      sy + sh / 2 + 1,
      '#FFF3B8',
      'rgba(34, 12, 4, 0.9)',
      1.8
    );

    if (shrine.flash > 0) {
      ctx.fillStyle = `rgba(255, 248, 195, ${Math.min(0.75, shrine.flash * 0.75)})`;
      ctx.fillRect(sx, sy, sw, sh);
    }
  }

  // 5. 拖拽悬停预览高亮（区分 合体 / 合并 / 交换 / 扩建 / 无效）
  if (hoverCell && isPlayer && (draggingItem || draggingSource)) {
    const { r, c, check } = hoverCell;
    const cx = x0 + c * cellW;
    const cy = y0 + r * cellH;
    let col = 'rgba(66, 198, 134, 0.48)';
    let tag = '';
    if (!check.ok) {
      col = 'rgba(220, 56, 48, 0.42)';
    } else if (check.action === 'fuse' || check.action === 'shrineSwap') {
      col = 'rgba(245, 192, 48, 0.62)';
      tag = check.action === 'shrineSwap' ? '换神' : '合体';
    } else if (check.action === 'merge') {
      col = 'rgba(46, 152, 232, 0.54)';
      tag = '合并';
    } else if (check.action === 'swap' || check.action === 'swapTrayBoard') {
      col = 'rgba(42, 178, 162, 0.5)';
      tag = '交换';
    }
    fillRR(ctx, cx + 1, cy + 1, cellW - 2, cellH - 2, 4.5, col);
    strokeRR(ctx, cx + 1, cy + 1, cellW - 2, cellH - 2, 4.5, '#FFFFFF', 2);
    if (tag) {
      ctx.font = `900 11px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawCleanText(ctx, tag, cx + cellW / 2, cy + cellH / 2, '#FFFDF5', 'rgba(18, 22, 28, 0.85)', 1.2);
    }
  }
}

// ---------- 主营血条（鲜明区分：我方翡翠碧玉绿 vs 敌方朱砂赤红） ----------
export function drawBaseHpBar(ctx, x, y, w, h, hp, maxHp, isPlayer) {
  ctx.save();
  // 投影 + 墨漆凹槽
  fillRR(ctx, x, y + 2, w, h, h / 2, 'rgba(10, 16, 22, 0.34)');
  fillRR(ctx, x, y, w, h, h / 2, isPlayer ? '#101E24' : '#241216');

  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (ratio > 0) {
    const fw = Math.max(h - 4, (w - 4) * ratio);
    const g = ctx.createLinearGradient(0, y + 2, 0, y + h - 2);
    if (isPlayer) {
      g.addColorStop(0, '#6CF2AC');
      g.addColorStop(0.5, '#26A86C');
      g.addColorStop(1, '#146E46');
    } else {
      g.addColorStop(0, '#FF7D6E');
      g.addColorStop(0.5, '#D8342A');
      g.addColorStop(1, '#8C1712');
    }
    fillRR(ctx, x + 2, y + 2, Math.min(w - 4, fw), h - 4, (h - 4) / 2, g);
    // 顶部玻璃细高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x + h * 0.45, y + 2.5, Math.max(0, Math.min(w - 4, fw) - h * 0.7), 2);
  }

  strokeRR(
    ctx,
    x + 0.5,
    y + 0.5,
    w - 1,
    h - 1,
    h / 2,
    isPlayer ? 'rgba(235, 198, 110, 0.78)' : 'rgba(232, 128, 112, 0.72)',
    1.3
  );

  // 左侧阵营心盾徽记（我方玉金盾心 / 敌方朱砂赤心）
  ctx.save();
  ctx.translate(x + 2, y + h / 2);
  circle(ctx, 0, 0, 10, isPlayer ? '#13282E' : '#2E1318');
  ctx.strokeStyle = isPlayer ? '#F2C96B' : '#E8766A';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = isPlayer ? '#4FE498' : '#F05246';
  ctx.beginPath();
  ctx.moveTo(0, 5.2);
  ctx.bezierCurveTo(-7.2, 0, -7.2, -5.8, -3.2, -5.8);
  ctx.bezierCurveTo(-1, -5.8, 0, -4, 0, -2.8);
  ctx.bezierCurveTo(0, -4, 1, -5.8, 3.2, -5.8);
  ctx.bezierCurveTo(7.2, -5.8, 7.2, 0, 0, 5.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.font = `800 11px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawCleanText(ctx, `${Math.ceil(hp)}/${maxHp}`, x + w / 2 + 4, y + h / 2 + 0.5, '#FFFFFF', 'rgba(8, 12, 16, 0.8)', 1.1);
  ctx.restore();
}

// ---------- 战场特效（神通法术与神兵爆发 · 避让武将名牌不遮挡） ----------
export function drawBattleEffect(ctx, ef, arenaToScreenY, t = 0) {
  if (ef.delay && ef.delay > 0) return;
  const progress = Math.max(0, Math.min(1, 1 - ef.timer / Math.max(0.01, ef.duration)));
  const alpha = Math.max(0, Math.min(1, ef.timer / Math.min(0.45, ef.duration)));

  ctx.save();
  if (ef.kind === 'bamboo_scroll') {
    const sy = arenaToScreenY(ef.y);
    ctx.globalAlpha = Math.min(1, alpha * 1.4);
    const isEnemyWave = ef.side === 'enemy';
    const sg = ctx.createLinearGradient(0, sy - 16, 0, sy + 16);
    if (isEnemyWave) {
      sg.addColorStop(0, '#C2DE98');
      sg.addColorStop(1, '#7CA658');
    } else {
      sg.addColorStop(0, '#F7DC94');
      sg.addColorStop(1, '#C88F36');
    }
    fillRR(ctx, 22, sy - 16, W - 44, 32, 8, sg);
    strokeRR(ctx, 22, sy - 16, W - 44, 32, 8, isEnemyWave ? '#2F5926' : '#6B3E14', 2);
    ctx.strokeStyle = isEnemyWave ? 'rgba(47, 89, 38, 0.5)' : 'rgba(120, 72, 22, 0.45)';
    ctx.lineWidth = 1.3;
    for (let x = 42; x < W - 42; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, sy - 15);
      ctx.lineTo(x, sy + 15);
      ctx.stroke();
    }
    fillRR(ctx, 12, sy - 20, 14, 40, 4, '#24323E');
    strokeRR(ctx, 12, sy - 20, 14, 40, 4, '#E5B44C', 1.2);
    fillRR(ctx, W - 26, sy - 20, 14, 40, 4, '#24323E');
    strokeRR(ctx, W - 26, sy - 20, 14, 40, 4, '#E5B44C', 1.2);
    ctx.font = `900 18px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, '封 神 竹 简', W / 2, sy, '#FFF9DF', isEnemyWave ? '#1F3D18' : '#4E290E', 1.4);
  } else if (ef.kind === 'flame_phoenix') {
    const sy = arenaToScreenY(ef.y);
    const sx = ef.x;
    const flap = Math.sin(t * 24) * 14;
    ctx.globalAlpha = Math.min(1, alpha * 1.6);
    const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 74);
    g.addColorStop(0, 'rgba(255, 244, 156, 0.94)');
    g.addColorStop(0.5, 'rgba(235, 68, 28, 0.7)');
    g.addColorStop(1, 'rgba(235, 68, 28, 0)');
    circle(ctx, sx, sy, 74, g);
    ctx.fillStyle = '#E63B24';
    ctx.beginPath();
    ctx.moveTo(sx, sy + ef.dir * 26);
    ctx.quadraticCurveTo(sx - 68, sy - flap, sx - 86, sy - ef.dir * 18);
    ctx.lineTo(sx, sy - ef.dir * 34);
    ctx.lineTo(sx + 86, sy - ef.dir * 18);
    ctx.quadraticCurveTo(sx + 68, sy - flap, sx, sy + ef.dir * 26);
    ctx.closePath();
    ctx.fill();
    circle(ctx, sx, sy, 14, '#FFF2A6');
  } else if (ef.kind === 'ocean_wave') {
    const sy = arenaToScreenY(ef.y);
    const r = ef.radius * (0.45 + progress * 0.65);
    ctx.globalAlpha = alpha * 0.85;
    const g = ctx.createRadialGradient(ef.x, sy, r * 0.25, ef.x, sy, r);
    g.addColorStop(0, 'rgba(210, 248, 255, 0.52)');
    g.addColorStop(0.7, 'rgba(38, 146, 224, 0.42)');
    g.addColorStop(1, 'rgba(38, 146, 224, 0)');
    circle(ctx, ef.x, sy, r, g);
    ctx.strokeStyle = '#D8F6FF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r * 0.72, t * 4, t * 4 + Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = '#2588C8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r * 0.9, -t * 3, -t * 3 + Math.PI * 1.2);
    ctx.stroke();
  } else if (ef.kind === 'drum_buff') {
    const sy = arenaToScreenY(ef.y);
    const r = 36 + progress * 155;
    ctx.globalAlpha = alpha * 0.68;
    const rg = ctx.createRadialGradient(ef.x, sy, r * 0.55, ef.x, sy, r);
    rg.addColorStop(0, 'rgba(255, 224, 118, 0)');
    rg.addColorStop(0.75, 'rgba(255, 214, 96, 0.32)');
    rg.addColorStop(1, 'rgba(255, 214, 96, 0)');
    circle(ctx, ef.x, sy, r, rg);
    ctx.strokeStyle = 'rgba(255, 232, 140, 0.65)';
    ctx.lineWidth = 2.6 * (1 - progress * 0.5);
    ctx.beginPath();
    ctx.arc(ef.x, sy, r * 0.88, 0, TAU);
    ctx.stroke();
    // 固定于顶部安全提示带（y=18，彻底杜绝遮挡战场英雄与名牌！）
    const banY = 18;
    const banW = 190;
    ctx.globalAlpha = Math.min(0.95, alpha * 1.2);
    drawLacquerCapsule(ctx, W / 2 - banW / 2, banY - 12, banW, 24, {
      border: '#FFE066',
      bgTop: 'rgba(64, 34, 14, 0.94)',
      bgBot: 'rgba(28, 14, 10, 0.96)',
      shadow: false,
    });
    ctx.font = `900 12.5px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF3BE';
    ctx.fillText('⚡ 战鼓齐鸣 · 伤害翻倍', W / 2, banY + 0.5);
  } else if (ef.kind === 'thunder_strike') {
    ctx.globalAlpha = alpha;
    for (const pt of ef.points || []) {
      const sy = arenaToScreenY(pt.y);
      ctx.strokeStyle = '#FFF48C';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(pt.x + 8, sy - 150);
      ctx.lineTo(pt.x - 12, sy - 90);
      ctx.lineTo(pt.x + 10, sy - 40);
      ctx.lineTo(pt.x, sy);
      ctx.stroke();
      circle(ctx, pt.x, sy, 22 * (1 - progress * 0.3), 'rgba(255, 240, 120, 0.55)');
    }
  } else if (ef.kind === 'slash_arc') {
    const sy = arenaToScreenY(ef.y);
    const rad = (ef.radius || 24) * (0.7 + progress * 0.55);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ef.color || '#FFE066';
    ctx.lineWidth = 4 * (1 - progress * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ef.x, sy, rad, -Math.PI * 0.75, Math.PI * 0.15);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ef.x, sy, rad * 0.85, -Math.PI * 0.65, Math.PI * 0.05);
    ctx.stroke();
  } else if (ef.kind === 'heal_pulse') {
    const sy = arenaToScreenY(ef.y);
    const r = (ef.radius || 120) * (0.25 + progress * 0.85);
    ctx.globalAlpha = alpha * 0.85;
    const hg = ctx.createRadialGradient(ef.x, sy, r * 0.2, ef.x, sy, r);
    hg.addColorStop(0, 'rgba(114, 247, 182, 0.05)');
    hg.addColorStop(0.7, 'rgba(92, 240, 198, 0.42)');
    hg.addColorStop(1, 'rgba(92, 240, 198, 0)');
    circle(ctx, ef.x, sy, r, hg);
    ctx.strokeStyle = '#8CFCE0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r * 0.82, 0, TAU);
    ctx.stroke();
  } else if (ef.kind === 'fire_rain') {
    const sy = arenaToScreenY(ef.y);
    const r = (ef.radius || 150) * (0.35 + progress * 0.7);
    ctx.globalAlpha = alpha * 0.9;
    const fg = ctx.createRadialGradient(ef.x, sy, 8, ef.x, sy, r);
    fg.addColorStop(0, 'rgba(255, 248, 178, 0.78)');
    fg.addColorStop(0.45, 'rgba(245, 92, 34, 0.45)');
    fg.addColorStop(1, 'rgba(245, 92, 34, 0)');
    circle(ctx, ef.x, sy, r, fg);
    ctx.strokeStyle = '#FFE47A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r * 0.88, 0, TAU);
    ctx.stroke();
  } else if (ef.kind === 'ult_fire_vortex') {
    const sy = arenaToScreenY(ef.y);
    const r = (ef.radius || 140) * (0.38 + progress * 0.72);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.92;
    const fg = ctx.createRadialGradient(ef.x, sy, r * 0.1, ef.x, sy, r);
    fg.addColorStop(0, 'rgba(255, 252, 200, 0.88)');
    fg.addColorStop(0.42, 'rgba(255, 118, 34, 0.62)');
    fg.addColorStop(0.8, 'rgba(218, 36, 22, 0.32)');
    fg.addColorStop(1, 'rgba(218, 36, 22, 0)');
    circle(ctx, ef.x, sy, r, fg);
    for (let k = 0; k < 3; k++) {
      const a0 = t * 7 + k * 2.1;
      ctx.strokeStyle = k === 0 ? '#FFF2A0' : '#FF7630';
      ctx.lineWidth = 4 - k;
      ctx.beginPath();
      ctx.arc(ef.x, sy, r * (0.52 + k * 0.18), a0, a0 + Math.PI * 1.15);
      ctx.stroke();
    }
    ctx.restore();
  } else if (ef.kind === 'ult_heaven_cleave') {
    const sy = arenaToScreenY(ef.y);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.95;
    const bw = 46 * (1 - progress * 0.55);
    const g = ctx.createLinearGradient(ef.x - bw, 0, ef.x + bw, 0);
    g.addColorStop(0, 'rgba(72, 236, 255, 0)');
    g.addColorStop(0.35, 'rgba(72, 236, 255, 0.75)');
    g.addColorStop(0.5, 'rgba(255, 255, 240, 0.98)');
    g.addColorStop(0.65, 'rgba(72, 236, 255, 0.75)');
    g.addColorStop(1, 'rgba(72, 236, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(ef.x - bw, sy - 220, bw * 2, 440);
    ctx.restore();
  } else if (ef.kind === 'weapon_burst') {
    const sy = arenaToScreenY(ef.y);
    const r = (ef.radius || 75) * (0.35 + progress * 0.75);
    ctx.globalAlpha = alpha;
    const bg = ctx.createRadialGradient(ef.x, sy, r * 0.15, ef.x, sy, r);
    bg.addColorStop(0, 'rgba(255, 246, 190, 0.35)');
    bg.addColorStop(0.7, ef.exclusive ? 'rgba(255, 190, 48, 0.25)' : 'rgba(92, 224, 210, 0.18)');
    bg.addColorStop(1, 'rgba(255, 180, 40, 0)');
    circle(ctx, ef.x, sy, r, bg);
    ctx.strokeStyle = ef.exclusive ? '#FFE066' : ef.color || '#F5A623';
    ctx.lineWidth = ef.exclusive ? 4 : 2.8;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r, 0, TAU);
    ctx.stroke();
    // 向上抬高并收紧为精致微胶囊，避免与武将头顶名牌重叠
    const labelText = ef.weaponName || '神兵技';
    const pw = Math.max(66, labelText.length * 12 + 18);
    const px = Math.max(14, Math.min(W - pw - 14, ef.x - pw / 2));
    const py = sy - 54 - progress * 18;
    fillRR(ctx, px, py - 10, pw, 20, 10, ef.exclusive ? 'rgba(154, 42, 12, 0.94)' : 'rgba(18, 30, 44, 0.92)');
    strokeRR(ctx, px, py - 10, pw, 20, 10, ef.exclusive ? '#FFE88A' : 'rgba(245, 200, 96, 0.72)', 1.3);
    ctx.font = `800 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF7D6';
    ctx.fillText(labelText, px + pw / 2, py + 0.5);
  }
  ctx.restore();
}

// ---------- 「封神登场」动感国漫风奥义切屏横幅 ----------
export function drawHeroBanner(ctx, banner, H) {
  if (!banner) return;
  const p = 1 - banner.timer / banner.duration;
  const slideIn = Math.min(1, p / 0.14);
  const fadeOut = banner.timer < 0.35 ? banner.timer / 0.35 : 1;
  const y = H * 0.42;
  const isPlayer = banner.side === 'player';

  ctx.save();
  ctx.globalAlpha = fadeOut;
  const offsetX = (1 - slideIn) * (isPlayer ? 300 : -300);
  ctx.translate(offsetX, 0);

  // 斜切速度感暗金幕布
  const bgG = ctx.createLinearGradient(0, y - 54, W, y + 54);
  bgG.addColorStop(0, isPlayer ? 'rgba(10, 22, 36, 0.96)' : 'rgba(42, 10, 18, 0.96)');
  bgG.addColorStop(0.5, isPlayer ? 'rgba(28, 52, 68, 0.96)' : 'rgba(84, 18, 36, 0.96)');
  bgG.addColorStop(1, 'rgba(8, 16, 26, 0.96)');
  ctx.fillStyle = bgG;
  ctx.beginPath();
  ctx.moveTo(0, y - 44);
  ctx.lineTo(W, y - 56);
  ctx.lineTo(W, y + 42);
  ctx.lineTo(0, y + 54);
  ctx.closePath();
  ctx.fill();

  // 动感疾速光纹线
  ctx.strokeStyle = isPlayer ? 'rgba(255, 228, 128, 0.25)' : 'rgba(255, 118, 152, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const ly = y - 34 + i * 14;
    ctx.beginPath();
    ctx.moveTo(140 + i * 24, ly);
    ctx.lineTo(W - 10, ly - 8);
    ctx.stroke();
  }

  const accent = isPlayer ? '#FFE066' : '#FF6B96';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, y - 44);
  ctx.lineTo(W, y - 56);
  ctx.moveTo(0, y + 54);
  ctx.lineTo(W, y + 42);
  ctx.stroke();

  // 背后星芒金晕 + 封神神将大头像
  const starG = ctx.createRadialGradient(88, y, 8, 88, y, 60);
  starG.addColorStop(0, 'rgba(255, 232, 138, 0.72)');
  starG.addColorStop(1, 'rgba(255, 200, 72, 0)');
  circle(ctx, 88, y, 60, starG);
  drawLacquerMedallion(ctx, 88, y, 42, { border: accent });
  drawHeroAvatar(ctx, banner.heroId, 88, y, 37);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 35px ${FONT_CALLI}`;
  drawCleanText(ctx, banner.heroName, 146, y - 10, '#FFF5BE', 'rgba(24, 10, 4, 0.9)', 2.2);

  drawPillBadge(ctx, 268, y - 23, 82, 24, '封神奥义', {
    bg: isPlayer ? '#C93224' : '#9E1E56',
    border: '#FFE88A',
    textColor: '#FFFDF0',
    fontSize: 12.5,
  });

  ctx.font = `700 13.5px ${FONT_SANS}`;
  ctx.fillStyle = '#F2F6FA';
  ctx.fillText(`「${banner.quote}」`, 146, y + 21);
  ctx.restore();
}

// ---------- 现代新国风墨漆鎏金宣丝弹窗底板 ----------
export function drawScrollModal(ctx, x, y, w, h, title) {
  ctx.save();
  // 深墨雾遮罩
  ctx.fillStyle = 'rgba(8, 14, 20, 0.68)';
  ctx.fillRect(0, 0, W, 1400);

  // 柔和深层投影
  fillRR(ctx, x - 4, y + 4, w + 8, h + 10, 20, 'rgba(4, 8, 14, 0.48)');

  // 墨漆外框
  const outerG = ctx.createLinearGradient(0, y - 4, 0, y + h + 4);
  outerG.addColorStop(0, '#243444');
  outerG.addColorStop(1, '#101923');
  fillRR(ctx, x - 4, y - 4, w + 8, h + 8, 18, outerG);
  strokeRR(ctx, x - 3.5, y - 3.5, w + 7, h + 7, 17.5, 'rgba(229, 180, 76, 0.68)', 1.5);

  // 温润宣丝内板
  const innerG = ctx.createLinearGradient(0, y, 0, y + h);
  innerG.addColorStop(0, '#FCF8EE');
  innerG.addColorStop(0.55, '#F5EEDB');
  innerG.addColorStop(1, '#EAE0C6');
  fillRR(ctx, x, y, w, h, 14, innerG);

  // 顶部 1px 内高光 + 内金细框 + 四角回纹
  strokeRR(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 11.5, 'rgba(186, 146, 76, 0.45)', 1.2);
  drawCornerFiligree(ctx, x, y, w, h, 10, 'rgba(186, 142, 62, 0.52)', 7);

  if (title) {
    const tw = Math.min(w - 64, Math.max(176, title.length * 24 + 54));
    const tx = x + (w - tw) / 2;
    const ty = y - 22;
    fillRR(ctx, tx, ty + 3, tw, 40, 12, 'rgba(8, 13, 18, 0.38)');
    const tg = ctx.createLinearGradient(0, ty, 0, ty + 40);
    tg.addColorStop(0, '#263646');
    tg.addColorStop(0.5, '#17232F');
    tg.addColorStop(1, '#0F1821');
    fillRR(ctx, tx, ty, tw, 40, 12, tg);
    strokeRR(ctx, tx + 0.5, ty + 0.5, tw - 1, 39, 12, '#E5B44C', 1.8);
    // 匾额左右金菱饰
    for (const dx of [tx + 14, tx + tw - 14]) {
      ctx.fillStyle = '#FFE89A';
      ctx.beginPath();
      ctx.moveTo(dx, ty + 16);
      ctx.lineTo(dx + 3.5, ty + 20);
      ctx.lineTo(dx, ty + 24);
      ctx.lineTo(dx - 3.5, ty + 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.font = `900 21px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, title, x + w / 2, ty + 20.5, '#FFF5D0', 'rgba(8, 12, 18, 0.72)', 1.4);
  }
  ctx.restore();
}

// ---------- 现代鎏金金属牌匾按钮（取代旧平木色块，兼容所有调用参数） ----------
export function drawWoodenButton(ctx, x, y, w, h, label, opts = {}) {
  const {
    bgTop = '#F4CA68',
    bgBot = '#CC841E',
    border = '#7A4B12',
    textColor = '#2E1A08',
    fontSize = 20,
    disabled = false,
    sheenTime = 0,
    radius = 12,
  } = opts;
  ctx.save();
  if (disabled) ctx.globalAlpha = 0.52;

  // 柔和双层投影
  fillRR(ctx, x, y + 3, w, h, radius, 'rgba(12, 18, 24, 0.28)');

  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  fillRR(ctx, x, y, w, h, radius, g);

  // 顶部 1px 内镜面高光（柔化避免压低白色按钮文字对比度） + 可选动态扫光
  ctx.save();
  rr(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(0, radius - 1));
  ctx.clip();
  const topHi = ctx.createLinearGradient(0, y, 0, y + h * 0.36);
  topHi.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  topHi.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topHi;
  ctx.fillRect(x, y, w, h * 0.36);

  if (sheenTime > 0 && !disabled) {
    const cycle = (sheenTime * 0.5) % 2.8;
    if (cycle < 1.0) {
      const sx = x - 48 + cycle * (w + 96);
      const sg = ctx.createLinearGradient(sx - 20, y, sx + 20, y + h);
      sg.addColorStop(0, 'rgba(255, 252, 232, 0)');
      sg.addColorStop(0.5, 'rgba(255, 252, 232, 0.36)');
      sg.addColorStop(1, 'rgba(255, 252, 232, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx - 14, y);
      ctx.lineTo(sx + 14, y);
      ctx.lineTo(sx - 8, y + h);
      ctx.lineTo(sx - 36, y + h);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 精致调色边框 + 内细亮线
  strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius, border, 1.8);
  strokeRR(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(0, radius - 2), 'rgba(255, 250, 224, 0.32)', 0.9);

  if (label) {
    ctx.font = `900 ${fontSize}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isLightText = textColor === '#FFFFFF' || textColor === '#FFFDF5' || textColor === '#FFF8DF';
    drawCleanText(
      ctx,
      label,
      x + w / 2,
      y + h / 2 + 0.5,
      textColor,
      isLightText ? 'rgba(8, 12, 18, 0.78)' : 'rgba(255, 248, 224, 0.35)',
      isLightText ? 1.5 : 0.8
    );
  }
  ctx.restore();
}
