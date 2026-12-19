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
function drawInkMountainLayer(ctx, yBase, peaks, topColor, botColor, alpha = 1, rimColor = null) {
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

export function drawBattlefieldBg(ctx, H, t = 0) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#C4D8CE');
  bg.addColorStop(0.22, '#DFECE4');
  bg.addColorStop(0.5, '#EEF4EC');
  bg.addColorStop(0.78, '#E0ECE4');
  bg.addColorStop(1, '#C2D5CC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 战场中央柔光汇聚
  const centerGlow = ctx.createRadialGradient(W * 0.5, H * 0.48, 20, W * 0.5, H * 0.48, W * 0.72);
  centerGlow.addColorStop(0, 'rgba(255, 252, 240, 0.58)');
  centerGlow.addColorStop(1, 'rgba(220, 236, 228, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, W, H);

  drawPaperGrain(ctx, H);

  // 中路太极八卦演阵水墨暗纹
  drawArenaFormationWatermark(ctx, W * 0.5, H * 0.48, Math.min(138, H * 0.16), t);

  // 淡青远山侧影（留白中路突出黑红书法墨兵与神将）
  drawInkMountainLayer(
    ctx,
    H * 0.34,
    [
      [78, H * 0.25],
      [148, H * 0.31],
      [255, H * 0.33],
      [352, H * 0.26],
      [430, H * 0.3],
      [W, H * 0.24],
    ],
    '#6B8B82',
    '#B5CEC4',
    0.26,
    'rgba(255, 246, 220, 0.3)'
  );
  drawInkMountainLayer(
    ctx,
    H * 0.63,
    [
      [62, H * 0.55],
      [130, H * 0.61],
      [240, H * 0.64],
      [368, H * 0.56],
      [442, H * 0.6],
      [W, H * 0.54],
    ],
    '#68877E',
    '#B9D0C6',
    0.22
  );

  // 柔和流云带
  const drift = Math.sin(t * 0.28) * 16;
  drawInkCloud(ctx, 74 + drift, H * 0.28, 0.95, 0.38);
  drawInkCloud(ctx, W - 76 - drift, H * 0.39, 1.05, 0.34);
  drawInkCloud(ctx, 88 - drift * 0.7, H * 0.58, 0.9, 0.34);
  drawInkCloud(ctx, W - 70 + drift * 0.6, H * 0.69, 0.95, 0.3);

  // 微量漂浮灵气
  drawSpiritMotes(ctx, H, t, { count: 10, yMin: H * 0.16, yMax: H * 0.8, alphaScale: 0.62 });
}

export function drawHomeLandscape(ctx, H, t = 0) {
  // 1. 青岚朝霞天光渐变
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#9FBDB6');
  sky.addColorStop(0.24, '#CFE3DA');
  sky.addColorStop(0.46, '#EFECE0');
  sky.addColorStop(0.68, '#CBE0D7');
  sky.addColorStop(1, '#587877');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 朝霞金轮柔光（映照群峰与题字）
  const sunGlow = ctx.createRadialGradient(W * 0.5, H * 0.24, 14, W * 0.5, H * 0.24, W * 0.65);
  sunGlow.addColorStop(0, 'rgba(255, 246, 212, 0.82)');
  sunGlow.addColorStop(0.42, 'rgba(250, 224, 168, 0.34)');
  sunGlow.addColorStop(1, 'rgba(250, 224, 168, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H * 0.58);

  drawPaperGrain(ctx, H);

  // 2. 四重青墨山水层峰（带金霞脊线）
  drawInkMountainLayer(
    ctx,
    H * 0.31,
    [
      [68, H * 0.21],
      [152, H * 0.28],
      [252, H * 0.18],
      [352, H * 0.26],
      [430, H * 0.2],
      [W, H * 0.24],
    ],
    '#7F9F99',
    '#C4DAD2',
    0.46,
    'rgba(255, 244, 210, 0.52)'
  );
  drawInkMountainLayer(
    ctx,
    H * 0.38,
    [
      [88, H * 0.27],
      [180, H * 0.34],
      [294, H * 0.24],
      [388, H * 0.32],
      [W, H * 0.27],
    ],
    '#5C807B',
    '#9FBDB4',
    0.62,
    'rgba(255, 242, 200, 0.44)'
  );
  drawInkMountainLayer(
    ctx,
    H * 0.46,
    [
      [64, H * 0.36],
      [182, H * 0.44],
      [318, H * 0.34],
      [424, H * 0.41],
      [W, H * 0.36],
    ],
    '#416261',
    '#82A39D',
    0.72,
    'rgba(246, 234, 194, 0.32)'
  );
  drawInkMountainLayer(
    ctx,
    H * 0.52,
    [
      [96, H * 0.45],
      [230, H * 0.51],
      [366, H * 0.44],
      [W, H * 0.48],
    ],
    '#2F4D50',
    '#678A88',
    0.58
  );

  // 3. 山间丝绢流云
  const drift = Math.sin(t * 0.34) * 18;
  drawInkCloud(ctx, 110 + drift, H * 0.23, 1.32, 0.52);
  drawInkCloud(ctx, 372 - drift, H * 0.19, 1.15, 0.45);
  drawInkCloud(ctx, 246 + drift * 0.55, H * 0.37, 1.48, 0.42);
  drawInkCloud(ctx, 84 - drift * 0.4, H * 0.47, 1.1, 0.34);

  // 4. 潋滟青碧江水（天光倒影 + 金霞微澜）
  ctx.save();
  const riverGrad = ctx.createLinearGradient(0, H * 0.5, 0, H);
  riverGrad.addColorStop(0, '#96B8B2');
  riverGrad.addColorStop(0.24, '#79A09D');
  riverGrad.addColorStop(0.6, '#486C70');
  riverGrad.addColorStop(1, '#1A2D36');
  ctx.fillStyle = riverGrad;
  ctx.fillRect(0, H * 0.5, W, H * 0.5);

  // 江面天光倒影带
  const refl = ctx.createRadialGradient(W * 0.5, H * 0.58, 12, W * 0.5, H * 0.62, W * 0.48);
  refl.addColorStop(0, 'rgba(255, 242, 206, 0.38)');
  refl.addColorStop(0.55, 'rgba(182, 224, 214, 0.16)');
  refl.addColorStop(1, 'rgba(182, 224, 214, 0)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, H * 0.5, W, H * 0.34);

  // 柔光波纹
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const wy = H * 0.55 + i * 27;
    const wx = 128 + ((i * 41) % 96) + Math.sin(t * 1.1 + i * 0.9) * 14;
    const rw = 74 + (i % 3) * 28;
    const wg = ctx.createLinearGradient(wx, wy, wx + rw, wy);
    wg.addColorStop(0, 'rgba(255, 248, 222, 0)');
    wg.addColorStop(0.5, `rgba(255, 248, 222, ${0.42 - i * 0.03})`);
    wg.addColorStop(1, 'rgba(255, 248, 222, 0)');
    ctx.strokeStyle = wg;
    ctx.lineWidth = i < 4 ? 1.8 : 1.3;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + rw * 0.5, wy - 3, wx + rw, wy);
    ctx.stroke();
  }
  ctx.restore();

  // 5. 左侧水墨层岩青崖（三层墨石质感 + 金光顶面 + 崖底雾岚）
  ctx.save();
  // 后层暗岩
  const cliffBack = ctx.createLinearGradient(0, H * 0.36, 175, H * 0.68);
  cliffBack.addColorStop(0, '#556B6C');
  cliffBack.addColorStop(0.5, '#374B4F');
  cliffBack.addColorStop(1, '#1E2D33');
  ctx.fillStyle = cliffBack;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.36);
  ctx.quadraticCurveTo(78, H * 0.35, 140, H * 0.39);
  ctx.quadraticCurveTo(176, H * 0.43, 166, H * 0.54);
  ctx.quadraticCurveTo(188, H * 0.61, 178, H * 0.68);
  ctx.lineTo(0, H * 0.72);
  ctx.closePath();
  ctx.fill();

  // 中层苔青峭石
  const cliffMid = ctx.createLinearGradient(0, H * 0.37, 152, H * 0.64);
  cliffMid.addColorStop(0, '#789288');
  cliffMid.addColorStop(0.45, '#4A6463');
  cliffMid.addColorStop(1, '#26383E');
  ctx.fillStyle = cliffMid;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.38);
  ctx.quadraticCurveTo(84, H * 0.37, 138, H * 0.41);
  ctx.quadraticCurveTo(156, H * 0.47, 142, H * 0.59);
  ctx.lineTo(0, H * 0.64);
  ctx.closePath();
  ctx.fill();

  // 崖顶暖金青苔高光面
  const cliffTop = ctx.createLinearGradient(0, H * 0.36, 148, H * 0.43);
  cliffTop.addColorStop(0, '#D8DFC8');
  cliffTop.addColorStop(0.65, '#A6BEAE');
  cliffTop.addColorStop(1, '#6C8A82');
  ctx.fillStyle = cliffTop;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.36);
  ctx.quadraticCurveTo(78, H * 0.35, 140, H * 0.39);
  ctx.quadraticCurveTo(148, H * 0.42, 128, H * 0.44);
  ctx.quadraticCurveTo(64, H * 0.42, 0, H * 0.43);
  ctx.closePath();
  ctx.fill();

  // 细雅墨皴纹理
  ctx.strokeStyle = 'rgba(22, 34, 38, 0.38)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(22, H * 0.47);
  ctx.quadraticCurveTo(68, H * 0.49, 108, H * 0.53);
  ctx.moveTo(38, H * 0.56);
  ctx.quadraticCurveTo(84, H * 0.58, 126, H * 0.61);
  ctx.stroke();

  // 崖畔远松剪影
  ctx.fillStyle = '#253D40';
  ellipse(ctx, 26, H * 0.355, 22, 8, '#2B484A');
  ellipse(ctx, 44, H * 0.345, 16, 6, '#365A58');
  ctx.restore();

  // 6. 右侧青墨石洲高台（带暖金高光脊线）
  ctx.save();
  const bankG = ctx.createLinearGradient(268, H * 0.52, W, H * 0.74);
  bankG.addColorStop(0, '#728D85');
  bankG.addColorStop(0.42, '#415A5C');
  bankG.addColorStop(1, '#1E2F36');
  ctx.fillStyle = bankG;
  ctx.beginPath();
  ctx.moveTo(W, H * 0.52);
  ctx.quadraticCurveTo(346, H * 0.525, 294, H * 0.56);
  ctx.quadraticCurveTo(264, H * 0.61, 278, H * 0.67);
  ctx.lineTo(W, H * 0.72);
  ctx.closePath();
  ctx.fill();

  const bankTop = ctx.createLinearGradient(290, H * 0.52, W, H * 0.58);
  bankTop.addColorStop(0, '#C8D8C6');
  bankTop.addColorStop(1, '#82A096');
  ctx.fillStyle = bankTop;
  ctx.beginPath();
  ctx.moveTo(W, H * 0.52);
  ctx.quadraticCurveTo(346, H * 0.525, 294, H * 0.56);
  ctx.quadraticCurveTo(334, H * 0.585, W, H * 0.575);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 崖底轻岚过渡，柔和衔接底部操作坞
  const footMist = ctx.createLinearGradient(0, H * 0.68, 0, H);
  footMist.addColorStop(0, 'rgba(18, 30, 38, 0)');
  footMist.addColorStop(0.55, 'rgba(14, 24, 32, 0.36)');
  footMist.addColorStop(1, 'rgba(10, 18, 25, 0.72)');
  ctx.fillStyle = footMist;
  ctx.fillRect(0, H * 0.68, W, H * 0.32);

  // 7. 飘逸金玉灵气
  drawSpiritMotes(ctx, H, t, { count: 18, yMin: 56, yMax: H - 80, alphaScale: 0.95 });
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
  // 左右墨漆鎏金卷轴端柄
  const capW = 13;
  for (const cx of [x - capW + 3, x + w - 3]) {
    fillRR(ctx, cx, y - 2, capW, h + 6, 6, 'rgba(8, 12, 18, 0.42)');
    const capG = ctx.createLinearGradient(cx, y - 4, cx + capW, y - 4);
    capG.addColorStop(0, '#2B3A48');
    capG.addColorStop(0.5, '#19242F');
    capG.addColorStop(1, '#0F161E');
    fillRR(ctx, cx, y - 4, capW, h + 8, 5, capG);
    strokeRR(ctx, cx + 0.5, y - 3.5, capW - 1, h + 7, 5, '#E5B44C', 1.4);
    // 上下金箍环
    fillRR(ctx, cx + 2, y + 5, capW - 4, 5, 2, '#FFE89B');
    fillRR(ctx, cx + 2, y + h - 10, capW - 4, 5, 2, '#FFE89B');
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

// ---------- 12 位封神武将原创头像（鎏金微框 + 精致神采） ----------
export function drawHeroAvatar(ctx, heroId, cx, cy, r = 24) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  ctx.save();
  ctx.translate(cx, cy);
  const bgG = ctx.createRadialGradient(-r * 0.22, -r * 0.28, r * 0.08, 0, 0, r);
  bgG.addColorStop(0, '#FFFDF7');
  bgG.addColorStop(0.68, '#F0E7D2');
  bgG.addColorStop(1, '#D7C8A8');
  circle(ctx, 0, 0, r, bgG);

  // 裁切内部以保证战甲肩领严密贴合圆形徽章
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 1.2, 0, TAU);
  ctx.clip();

  // 战甲肩领与金领饰
  ctx.fillStyle = hero.color;
  ctx.beginPath();
  ctx.arc(0, r * 0.92, r * 0.68, Math.PI * 1.12, Math.PI * 1.88);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 232, 166, 0.75)';
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.beginPath();
  ctx.arc(0, r * 0.92, r * 0.62, Math.PI * 1.2, Math.PI * 1.8);
  ctx.stroke();

  // 脸庞柔和立体受光
  const faceG = ctx.createRadialGradient(-r * 0.14, -r * 0.06, r * 0.05, 0, r * 0.06, r * 0.56);
  faceG.addColorStop(0, '#FFF0DC');
  faceG.addColorStop(0.75, '#FFE0BE');
  faceG.addColorStop(1, '#EBC096');
  circle(ctx, 0, r * 0.06, r * 0.54, faceG);
  ctx.strokeStyle = 'rgba(68, 46, 34, 0.58)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // 剑眉、星目与高光点
  ctx.strokeStyle = '#1E1815';
  ctx.lineWidth = Math.max(1.1, r * 0.065);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.32, -r * 0.07);
  ctx.lineTo(-r * 0.1, -r * 0.02);
  ctx.moveTo(r * 0.32, -r * 0.07);
  ctx.lineTo(r * 0.1, -r * 0.02);
  ctx.stroke();
  circle(ctx, -r * 0.2, r * 0.08, r * 0.078, '#1E1815');
  circle(ctx, r * 0.2, r * 0.08, r * 0.078, '#1E1815');
  circle(ctx, -r * 0.22, r * 0.055, r * 0.026, '#FFFFFF');
  circle(ctx, r * 0.18, r * 0.055, r * 0.026, '#FFFFFF');
  ctx.strokeStyle = '#6E3E2E';
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.beginPath();
  ctx.arc(0, r * 0.25, r * 0.12, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();

  if (heroId === 'nezha') {
    circle(ctx, -r * 0.44, -r * 0.42, r * 0.22, '#1B1A1C');
    circle(ctx, r * 0.44, -r * 0.42, r * 0.22, '#1B1A1C');
    ctx.strokeStyle = '#E03B2C';
    ctx.lineWidth = Math.max(1.5, r * 0.08);
    ctx.beginPath();
    ctx.arc(-r * 0.44, -r * 0.42, r * 0.22, 0, TAU);
    ctx.arc(r * 0.44, -r * 0.42, r * 0.22, 0, TAU);
    ctx.stroke();
    circle(ctx, 0, -r * 0.13, r * 0.075, '#E03B2C');
  } else if (heroId === 'yangjian') {
    fillRR(ctx, -r * 0.36, -r * 0.65, r * 0.72, r * 0.34, 4, '#C8DCEB');
    strokeRR(ctx, -r * 0.36, -r * 0.65, r * 0.72, r * 0.34, 4, '#245873', 1.2);
    ellipse(ctx, 0, -r * 0.14, r * 0.06, r * 0.13, '#3CB8EC');
  } else if (heroId === 'leizhenzi') {
    ctx.fillStyle = '#3B64C8';
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, 0);
    ctx.lineTo(-r * 0.94, -r * 0.46);
    ctx.lineTo(-r * 0.66, r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.48, 0);
    ctx.lineTo(r * 0.94, -r * 0.46);
    ctx.lineTo(r * 0.66, r * 0.2);
    ctx.closePath();
    ctx.fill();
    fillRR(ctx, -r * 0.35, -r * 0.58, r * 0.7, r * 0.22, 3, '#F0CA4A');
  } else if (heroId === 'tuxingsun') {
    fillRR(ctx, -r * 0.54, -r * 0.48, r * 1.08, r * 0.26, 5, '#A86E2D');
    circle(ctx, r * 0.46, -r * 0.36, r * 0.14, '#D69950');
  } else if (heroId === 'huangtianhua') {
    fillRR(ctx, -r * 0.46, -r * 0.6, r * 0.92, r * 0.32, 6, '#E8AD30');
    circle(ctx, 0, -r * 0.66, r * 0.15, '#D93A2B');
  } else if (heroId === 'dengchanyu') {
    circle(ctx, 0, -r * 0.62, r * 0.22, '#241E1C');
    fillRR(ctx, -r * 0.48, -r * 0.44, r * 0.96, r * 0.18, 3, '#D64886');
    circle(ctx, 0, -r * 0.35, r * 0.09, '#7AE8FF');
  } else if (heroId === 'longji') {
    ctx.fillStyle = '#E8B838';
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.36);
    ctx.lineTo(-r * 0.24, -r * 0.7);
    ctx.lineTo(0, -r * 0.5);
    ctx.lineTo(r * 0.24, -r * 0.7);
    ctx.lineTo(r * 0.42, -r * 0.36);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, -r * 0.45, r * 0.1, '#44B4E8');
  } else if (heroId === 'jinzha') {
    fillRR(ctx, -r * 0.5, -r * 0.46, r * 1.0, r * 0.2, 4, '#E8AD30');
    circle(ctx, 0, -r * 0.56, r * 0.18, '#231D1A');
  } else if (heroId === 'muzha') {
    fillRR(ctx, -r * 0.5, -r * 0.46, r * 1.0, r * 0.2, 4, '#2A945D');
    circle(ctx, 0, -r * 0.36, r * 0.09, '#C6F7D5');
  } else if (heroId === 'jiangziya') {
    fillRR(ctx, -r * 0.26, -r * 0.74, r * 0.52, r * 0.38, 4, '#5B4EA6');
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, r * 0.34);
    ctx.quadraticCurveTo(0, r * 0.96, r * 0.32, r * 0.34);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'wenzhong') {
    fillRR(ctx, -r * 0.4, -r * 0.72, r * 0.8, r * 0.38, 4, '#3E2D28');
    fillRR(ctx, -r * 0.4, -r * 0.44, r * 0.8, r * 0.1, 2, '#E5A832');
    ellipse(ctx, 0, -r * 0.14, r * 0.05, r * 0.11, '#E5A832');
    ctx.fillStyle = '#332C2A';
    ctx.beginPath();
    ctx.moveTo(-r * 0.26, r * 0.36);
    ctx.quadraticCurveTo(0, r * 0.85, r * 0.26, r * 0.36);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'shengongbao') {
    circle(ctx, 0, -r * 0.62, r * 0.22, '#2B2030');
    ctx.strokeStyle = '#E5B44C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, -r * 0.62);
    ctx.lineTo(r * 0.36, -r * 0.62);
    ctx.stroke();
  }
  ctx.restore();

  // 双层主题色 + 鎏金微光外框
  ctx.strokeStyle = hero.color;
  ctx.lineWidth = Math.max(1.8, r * 0.09);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 240, 194, 0.65)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, r - Math.max(1.5, r * 0.08), 0, TAU);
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
    ctx.strokeStyle = '#186EB8';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.48, Math.PI, TAU * 0.86);
    ctx.stroke();
    ctx.strokeStyle = '#B8F2FF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.26, Math.PI * 0.8, TAU * 0.75);
    ctx.stroke();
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
    fillRR(ctx, -r * 0.5, -r * 0.35, r * 1.0, r * 0.8, 4, '#546878');
    strokeRR(ctx, -r * 0.5, -r * 0.35, r * 1.0, r * 0.8, 4, '#24313B', 1.4);
    fillRR(ctx, -r * 0.18, r * 0.05, r * 0.36, r * 0.4, 3, '#3D2719');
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

// ---------- 首页对峙水墨封神小将（神光背轮 + 飘逸仙绫 + 宣丝对话气泡） ----------
export function drawHomeBanterHero(ctx, heroId, char, x, y, facing, t, speech) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  const bob = Math.sin(t * 3.8 + (facing > 0 ? 0 : 1.8)) * 4;
  ctx.save();
  ctx.translate(x, y + bob);

  // 落地柔和投影
  ellipse(ctx, 0, 35 - bob, 36, 9, 'rgba(14, 22, 28, 0.32)');

  // 1. 神光背轮（旋转鎏金/玄紫光环）
  ctx.save();
  ctx.translate(0, -4);
  const haloG = ctx.createRadialGradient(0, 0, 8, 0, 0, 48);
  haloG.addColorStop(0, heroId === 'nezha' ? 'rgba(255, 224, 130, 0.45)' : 'rgba(206, 152, 255, 0.42)');
  haloG.addColorStop(0.65, heroId === 'nezha' ? 'rgba(235, 118, 52, 0.16)' : 'rgba(123, 60, 140, 0.16)');
  haloG.addColorStop(1, 'rgba(255, 224, 130, 0)');
  circle(ctx, 0, 0, 48, haloG);

  ctx.rotate(t * (facing > 0 ? 0.32 : -0.32));
  ctx.strokeStyle = heroId === 'nezha' ? 'rgba(245, 200, 96, 0.72)' : 'rgba(218, 174, 255, 0.68)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = heroId === 'nezha' ? 'rgba(255, 240, 180, 0.72)' : 'rgba(240, 214, 255, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 2. 飘逸仙绫 / 道袍丝带剪影
  ctx.save();
  const wave = Math.sin(t * 4.6 + (facing > 0 ? 0 : 2)) * 8;
  ctx.strokeStyle = heroId === 'nezha' ? 'rgba(217, 58, 43, 0.85)' : 'rgba(123, 60, 140, 0.82)';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-facing * 32, -8 + wave * 0.4);
  ctx.bezierCurveTo(-facing * 16, -34, facing * 14, 24 + wave * 0.3, facing * 34, -14 - wave * 0.4);
  ctx.stroke();
  ctx.strokeStyle = heroId === 'nezha' ? 'rgba(255, 232, 160, 0.75)' : 'rgba(232, 198, 255, 0.7)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // 墨笔双足
  ctx.strokeStyle = '#151E26';
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  const step = Math.sin(t * 5) * 3.8;
  ctx.beginPath();
  ctx.moveTo(-10, 14);
  ctx.lineTo(-14 - step * 0.4, 31);
  ctx.moveTo(10, 14);
  ctx.lineTo(14 + step * 0.4, 31);
  ctx.stroke();

  // 核心书法墨字身躯
  ctx.font = `900 58px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, char, 0, 0, '#141B22', 'rgba(255, 248, 224, 0.94)', 4.2);

  // 头饰标志（哪吒乾坤发髻红带 / 申公豹道冠金簪）
  if (heroId === 'nezha') {
    circle(ctx, -16, -32, 7.8, '#171C22');
    circle(ctx, 16, -32, 7.8, '#171C22');
    ctx.strokeStyle = '#E03E2D';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-16, -32, 7.8, 0, TAU);
    ctx.arc(16, -32, 7.8, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-22, -23);
    ctx.quadraticCurveTo(0, -34, 22, -23);
    ctx.stroke();
  } else {
    fillRR(ctx, -16, -39, 32, 11, 4, '#5E2B7A');
    strokeRR(ctx, -16, -39, 32, 11, 4, '#F2C96B', 1.3);
    circle(ctx, 0, -43, 6.5, '#F5CB5C');
  }

  // 手持专属传说神兵
  ctx.save();
  ctx.translate(facing * 31, -6);
  ctx.rotate(facing * (0.28 + Math.sin(t * 5.2) * 0.14));
  drawWeaponArt(ctx, hero.signatureWeapon, 0, 0, 68);
  ctx.restore();

  // 透亮宣丝对话气泡（自动防出界夹紧）
  if (speech) {
    const bw = Math.max(114, speech.length * 15 + 28);
    let bx = facing * 66;
    const worldLeft = x + bx - bw / 2;
    const worldRight = x + bx + bw / 2;
    if (worldLeft < 14) bx += 14 - worldLeft;
    if (worldRight > W - 14) bx -= worldRight - (W - 14);
    const by = -66;

    // 柔影
    fillRR(ctx, bx - bw / 2, by - 16, bw, 36, 16, 'rgba(12, 18, 24, 0.24)');
    const bubG = ctx.createLinearGradient(0, by - 18, 0, by + 18);
    bubG.addColorStop(0, 'rgba(255, 253, 246, 0.96)');
    bubG.addColorStop(1, 'rgba(244, 237, 220, 0.94)');
    fillRR(ctx, bx - bw / 2, by - 18, bw, 36, 16, bubG);
    strokeRR(ctx, bx - bw / 2, by - 18, bw, 36, 16, 'rgba(166, 122, 52, 0.72)', 1.5);

    // 气泡尖尾
    ctx.fillStyle = 'rgba(246, 239, 223, 0.95)';
    ctx.beginPath();
    ctx.moveTo(bx - facing * 12, by + 16.5);
    ctx.lineTo(bx - facing * 24, by + 26);
    ctx.lineTo(bx + facing * 3, by + 16.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(166, 122, 52, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(bx - facing * 12, by + 17.5);
    ctx.lineTo(bx - facing * 24, by + 26);
    ctx.lineTo(bx + facing * 3, by + 17.5);
    ctx.stroke();

    ctx.fillStyle = '#1D252C';
    ctx.font = `800 13.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(speech, bx, by + 0.5);
  }
  ctx.restore();
}

// ---------- 战场单位绘制（高对比书法墨兵 + 神光背轮武将 + 清晰墨漆名牌 + 绿红阵营血条） ----------
export function drawTroopUnit(ctx, u, sx, sy, t = 0) {
  const isPlayer = u.side === 'player';
  const mainInk = isPlayer ? C.playerInk : C.enemyInk;
  const tier = Math.max(1, Math.min(5, u.level || 1));
  const bob = Math.abs(Math.sin(u.walkPhase)) * 3.0;
  const scale = 1 + (tier - 1) * 0.055;

  ctx.save();
  ctx.translate(sx, sy);

  // 柔和脚底墨影
  ellipse(ctx, 0, 10, 10 * scale, 3.6 * scale, 'rgba(16, 22, 26, 0.24)');

  ctx.translate(0, -bob);
  ctx.scale(scale, scale);

  // 高阶兵种（卓越蓝 / 史诗紫 / 传说金）专属脚底玉光环
  if (tier >= 3) {
    const auraColors = {
      3: ['rgba(37, 121, 194, 0.34)', '#2579C2'],
      4: ['rgba(136, 70, 184, 0.4)', '#9A4CD6'],
      5: ['rgba(229, 162, 34, 0.46)', '#E5A222'],
    };
    const [fillA, strokeA] = auraColors[tier];
    circle(ctx, 0, 1, 14, fillA);
    ctx.strokeStyle = strokeA;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 1, 14, 0, TAU);
    ctx.stroke();
  }

  // 战鼓强化 / 减速 / 灼烧状态环
  if (u.buffTimer > 0) circle(ctx, 0, 1, 15, 'rgba(245, 196, 69, 0.34)');
  if (u.slowTimer > 0) circle(ctx, 0, 3, 13, 'rgba(72, 182, 240, 0.34)');
  if (u.burnTimer > 0) circle(ctx, 0, 1, 13, 'rgba(235, 80, 38, 0.34)');

  // 清晰干练的毛笔书法字
  const swingTilt = u.swingAnim > 0 ? Math.sin(u.swingAnim * Math.PI) * (isPlayer ? -0.18 : 0.18) : 0;
  ctx.rotate(swingTilt);
  ctx.font = `900 ${u.troopId === 'shield' ? 21 : 19}px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fillCol = u.hitFlash > 0.3 ? '#FFFFFF' : mainInk;
  const strokeCol = tier >= 4 ? 'rgba(255, 245, 212, 0.96)' : 'rgba(250, 248, 238, 0.94)';
  strokeTextBold(ctx, u.char, 0, 0, fillCol, strokeCol, 2.8);

  if (u.stunTimer > 0) {
    ctx.fillStyle = '#F7C948';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillText('★', Math.sin(t * 9) * 6, -15);
  }
  ctx.restore();
}

export function drawBattleHero(ctx, u, sx, sy, t = 0) {
  const isPlayer = u.side === 'player';
  const bob = Math.sin(u.walkPhase * 1.1 + t * 4) * 2.6;
  const swing = u.swingAnim > 0 ? Math.sin(u.swingAnim * Math.PI) * 0.5 : 0;

  ctx.save();
  ctx.translate(sx, sy);

  // 地面阵法光环（我方青金阵 / 敌方朱紫阵）
  const auraGrad = ctx.createRadialGradient(0, 11, 4, 0, 11, 34);
  auraGrad.addColorStop(0, isPlayer ? 'rgba(255, 224, 120, 0.72)' : 'rgba(232, 74, 116, 0.65)');
  auraGrad.addColorStop(0.62, isPlayer ? 'rgba(46, 178, 126, 0.24)' : 'rgba(186, 36, 72, 0.22)');
  auraGrad.addColorStop(1, 'rgba(255, 214, 96, 0)');
  ellipse(ctx, 0, 12, 32, 12.5, auraGrad);
  ctx.strokeStyle = isPlayer ? 'rgba(229, 180, 76, 0.8)' : 'rgba(224, 72, 112, 0.78)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 12, 23, 8.5, 0, 0, TAU);
  ctx.stroke();

  ctx.translate(0, -bob);

  // 背后轻盈神光背轮
  ctx.save();
  ctx.translate(0, -9);
  ctx.rotate(t * (isPlayer ? 0.6 : -0.6));
  ctx.strokeStyle = isPlayer ? 'rgba(245, 206, 102, 0.56)' : 'rgba(238, 106, 148, 0.52)';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 19.5, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  if (u.shieldHp > 0) {
    ctx.strokeStyle = 'rgba(255, 232, 128, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -2, 27, 0, TAU);
    ctx.stroke();
  }

  // 飘逸仙袍与披风
  const cloakWave = Math.sin(t * 7 + u.id) * 2.8;
  ctx.fillStyle = u.color;
  ctx.strokeStyle = 'rgba(24, 20, 18, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-15 - cloakWave * 0.4, 14);
  ctx.quadraticCurveTo(-16, 0, -9, -5);
  ctx.lineTo(9, -5);
  ctx.quadraticCurveTo(16, 0, 15 + cloakWave * 0.4, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  fillRR(ctx, -10, 3, 20, 4, 2, u.accent || '#F7C948');

  // 封神武将头像
  drawHeroAvatar(ctx, u.heroId, 0, -10, 15);

  // 挥舞专属神兵
  ctx.save();
  ctx.translate(18, -3);
  ctx.rotate(swing + (isPlayer ? -0.35 : 0.35));
  drawWeaponArt(ctx, u.weaponId, 0, 0, 42);
  ctx.restore();

  // 清晰墨漆微胶囊名牌（高辨识度，告别粗黑糊字与叠字）
  const nameW = Math.max(38, u.name.length * 13 + 14);
  const nameY = -36;
  fillRR(ctx, -nameW / 2, nameY - 8.5, nameW, 17, 8.5, isPlayer ? 'rgba(16, 26, 34, 0.84)' : 'rgba(48, 14, 22, 0.84)');
  strokeRR(
    ctx,
    -nameW / 2,
    nameY - 8.5,
    nameW,
    17,
    8.5,
    isPlayer ? 'rgba(235, 194, 96, 0.75)' : 'rgba(242, 114, 142, 0.75)',
    1.1
  );
  ctx.font = `800 11.5px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isPlayer ? '#FFF4C4' : '#FFE0EC';
  ctx.fillText(u.name, 0, nameY + 0.5);

  // 翡翠绿(我方) / 朱砂红(敌方) 精巧血条
  const bw = 44;
  const ratio = Math.max(0, Math.min(1, u.hp / u.maxHp));
  fillRR(ctx, -bw / 2, 17, bw, 5.5, 2.75, 'rgba(12, 18, 24, 0.84)');
  if (ratio > 0) {
    const hpG = ctx.createLinearGradient(-bw / 2, 17, -bw / 2, 22.5);
    if (isPlayer) {
      hpG.addColorStop(0, '#6DF0A8');
      hpG.addColorStop(1, '#1E9E62');
    } else {
      hpG.addColorStop(0, '#FF7D70');
      hpG.addColorStop(1, '#C42822');
    }
    fillRR(ctx, -bw / 2 + 1, 18, Math.max(2, (bw - 2) * ratio), 3.5, 1.75, hpG);
  }
  strokeRR(ctx, -bw / 2, 17, bw, 5.5, 2.75, 'rgba(255, 248, 220, 0.28)', 0.8);

  ctx.restore();
}

export function drawCommander(ctx, side, sx, sy, dir, phase, speech) {
  const isPlayer = side === 'player';
  const hop = Math.abs(Math.sin(phase)) * 2.4;
  const gallop = Math.sin(phase * 1.4) * 4;
  ctx.save();
  ctx.translate(sx, sy);

  // 马影
  ellipse(ctx, 0, 14, 18, 4.5, 'rgba(16, 22, 28, 0.24)');

  ctx.translate(0, -hop);
  ctx.save();
  ctx.scale(dir >= 0 ? 1 : -1, 1);

  // 疾驰白马：四蹄 + 马尾 + 躯干 + 拱颈马首
  ctx.strokeStyle = '#313840';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 6);
  ctx.lineTo(-13 - gallop * 0.5, 14);
  ctx.moveTo(-5, 7);
  ctx.lineTo(-4 + gallop * 0.5, 14);
  ctx.moveTo(6, 7);
  ctx.lineTo(5 - gallop * 0.5, 14);
  ctx.moveTo(10, 6);
  ctx.lineTo(14 + gallop * 0.5, 14);
  ctx.stroke();

  ctx.strokeStyle = '#D5CFC2';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-14, 2);
  ctx.quadraticCurveTo(-22, 4, -21, 11);
  ctx.stroke();

  ellipse(ctx, 0, 3, 14, 7.5, '#FDFBF5');
  ctx.strokeStyle = '#3A3E44';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  fillRR(ctx, -6, -3, 11, 7, 3, isPlayer ? '#1E825E' : '#B82E26');

  ctx.fillStyle = '#FDFBF5';
  ctx.beginPath();
  ctx.moveTo(8, 1);
  ctx.quadraticCurveTo(13, -8, 18, -8);
  ctx.lineTo(22, -4);
  ctx.lineTo(17, 1);
  ctx.lineTo(11, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  circle(ctx, 17.5, -5.5, 1.1, '#1A2026');

  // 马上封神主将（战袍 + 盔缨 + 帅旗）
  ctx.fillStyle = isPlayer ? '#DF9E2C' : '#B83428';
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.lineTo(-4, -14);
  ctx.lineTo(5, -14);
  ctx.lineTo(6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  circle(ctx, 0.5, -18, 5.5, '#FFE4C6');
  ctx.stroke();
  fillRR(ctx, -5, -24, 11, 4.5, 2, isPlayer ? '#1E6E58' : '#4E2226');

  ctx.strokeStyle = '#4A3624';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.lineTo(-8, -32);
  ctx.stroke();
  ctx.fillStyle = isPlayer ? '#FFF8E0' : '#FFE4E4';
  ctx.strokeStyle = isPlayer ? '#D49422' : '#B82824';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-8, -31);
  ctx.lineTo(-22, -27 + Math.sin(phase) * 1.5);
  ctx.lineTo(-8, -21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (speech) {
    const bw = Math.max(82, speech.length * 11.5 + 18);
    fillRR(ctx, -bw / 2, -49, bw, 22, 11, 'rgba(252, 248, 238, 0.94)');
    strokeRR(ctx, -bw / 2, -49, bw, 22, 11, 'rgba(166, 126, 56, 0.65)', 1.2);
    ctx.fillStyle = '#1D252C';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(speech, 0, -37.5);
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

      // 温润宣丝格底
      ctx.fillStyle = '#FAF6EB';
      ctx.fillRect(cx, cy, cellW, cellH);
      ctx.strokeStyle = 'rgba(156, 150, 134, 0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, cellW - 1, cellH - 1);

      ctx.save();
      if (isBeingDragged) ctx.globalAlpha = 0.28;

      if (cell.kind === 'empty') {
        ctx.strokeStyle = 'rgba(148, 154, 146, 0.65)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + cellW / 2 - 6.5, cy + cellH / 2);
        ctx.lineTo(cx + cellW / 2 + 6.5, cy + cellH / 2);
        ctx.moveTo(cx + cellW / 2, cy + cellH / 2 - 6.5);
        ctx.lineTo(cx + cellW / 2, cy + cellH / 2 + 6.5);
        ctx.stroke();
      } else if (cell.kind === 'campfire') {
        const hearthG = ctx.createRadialGradient(
          cx + cellW / 2,
          cy + cellH / 2,
          2,
          cx + cellW / 2,
          cy + cellH / 2,
          cellW * 0.55
        );
        hearthG.addColorStop(0, '#FBF0D2');
        hearthG.addColorStop(1, '#EADBB8');
        fillRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4, hearthG);
        drawCampfire(ctx, cx + cellW / 2, cy + cellH / 2 + 2, Math.min(cellW, cellH) * 0.74, t);
      } else if (cell.kind === 'troop') {
        const spec = TROOP_MAP[cell.troopId];
        const copies = Math.max(1, cell.copies || 1);
        const tier = getTroopTierByCopies(copies);
        const rar = RARITIES[TIER_RARITY[Math.min(4, tier - 1)]];
        const power = getTroopPower(cell.troopId, copies);

        if (tier >= 2) {
          ctx.fillStyle = rar.bg;
          ctx.globalAlpha = isBeingDragged ? 0.2 : 0.58;
          fillRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4, rar.bg);
          ctx.globalAlpha = isBeingDragged ? 0.28 : 1;
        }

        // 柔和半透明出兵冷却幕布
        const prog = Math.max(0, Math.min(1, cell.spawnTimer / Math.max(0.1, cell.spawnInterval)));
        const remH = (cellH - 4) * (1 - prog);
        if (remH > 0.5) {
          ctx.fillStyle = 'rgba(26, 38, 48, 0.18)';
          ctx.fillRect(cx + 2, cy + 2, cellW - 4, remH);
        }

        // 品质描边 + 顶部细高光
        strokeRR(
          ctx,
          cx + 1.8,
          cy + 1.8,
          cellW - 3.6,
          cellH - 3.6,
          4.5,
          tier === 1 ? 'rgba(92, 102, 108, 0.65)' : rar.border,
          tier >= 4 ? 2.4 : tier >= 2 ? 1.9 : 1.2
        );

        // 核心大书法字
        const fontPx = Math.round(Math.min(cellW, cellH) * 0.62);
        ctx.font = `900 ${fontPx}px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isPlayer ? '#141E26' : '#B8221E';
        ctx.fillText(spec ? spec.char : '兵', cx + cellW / 2 - 2, cy + cellH / 2 + 2);

        // 右上角单一清晰品质战力徽标
        const badgeStr = String(power);
        const bw = Math.max(15, badgeStr.length * 6.5 + 6);
        const bh = 13;
        fillRR(ctx, cx + cellW - bw - 2, cy + 2, bw, bh, 4, tier === 1 ? '#3E4C56' : rar.color);
        ctx.font = `800 9.5px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(badgeStr, cx + cellW - bw / 2 - 2, cy + 8.8);
      } else if (cell.kind === 'heroPart') {
        const hero = HERO_MAP[cell.heroId];
        fillRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4.5, '#FFF8E2');
        strokeRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4.5, hero ? hero.color : '#D99B2B', 2);
        const fontPx = Math.round(Math.min(cellW, cellH) * 0.58);
        ctx.font = `900 ${fontPx}px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = hero ? hero.color : '#221C16';
        ctx.fillText(cell.char, cx + cellW / 2, cy + cellH / 2 + 1);
        ctx.font = `800 8.5px ${FONT_SANS}`;
        ctx.fillStyle = '#A66412';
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
      bgG.addColorStop(0, '#FFFBEB');
      bgG.addColorStop(0.5, '#FDE7A8');
      bgG.addColorStop(1, '#EFC25C');
    } else {
      bgG.addColorStop(0, '#FDF0F4');
      bgG.addColorStop(0.5, '#F5C6D8');
      bgG.addColorStop(1, '#E096B4');
    }
    fillRR(ctx, sx + 1, sy + 1, sw - 2, sh - 2, 6, bgG);

    if (shrine.spawnInterval > 0) {
      const prog = Math.max(0, Math.min(1, shrine.spawnTimer / shrine.spawnInterval));
      const remH = (sh - 4) * (1 - prog);
      if (remH > 0.5) {
        ctx.fillStyle = 'rgba(24, 30, 38, 0.18)';
        ctx.fillRect(sx + 2, sy + 2, sw - 4, remH);
      }
    }

    strokeRR(
      ctx,
      sx + 1.5,
      sy + 1.5,
      sw - 3,
      sh - 3,
      6,
      isPlayer ? `rgba(218, 146, 28, ${glow})` : `rgba(196, 48, 104, ${glow})`,
      2.4
    );
    strokeRR(ctx, sx + 4, sy + 4, sw - 8, sh - 8, 4, 'rgba(255, 252, 238, 0.7)', 1);

    const avR = Math.min(15, sh * 0.36);
    drawHeroAvatar(ctx, shrine.heroId, sx + cellW * 0.5, sy + sh / 2, avR);

    ctx.font = `900 ${Math.round(Math.min(22, sh * 0.52))}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(
      ctx,
      hero ? hero.charA + hero.charB : shrine.char,
      sx + cellW * 1.38,
      sy + sh / 2 + 1,
      hero ? hero.color : '#B83424',
      'rgba(255, 253, 245, 0.96)',
      2.8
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
    const r = 40 + progress * 190;
    ctx.globalAlpha = alpha * 0.72;
    ctx.strokeStyle = '#F2C04B';
    ctx.lineWidth = 4.5 * (1 - progress * 0.55);
    ctx.beginPath();
    ctx.arc(ef.x, sy, r, 0, TAU);
    ctx.stroke();
    // 抬升至半透明墨漆金边微横幅，不遮挡中场交战单位与名牌
    const banY = Math.max(150, sy - 54 - progress * 16);
    const banW = 196;
    ctx.globalAlpha = Math.min(0.92, alpha * 1.1);
    drawLacquerCapsule(ctx, W / 2 - banW / 2, banY - 14, banW, 28, {
      border: '#F2C04B',
      bgTop: 'rgba(28, 36, 46, 0.88)',
      bgBot: 'rgba(14, 20, 28, 0.9)',
      shadow: false,
    });
    ctx.font = `900 14px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF1B8';
    ctx.fillText('战鼓齐鸣 · 伤害翻倍', W / 2, banY + 0.5);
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
  } else if (ef.kind === 'weapon_burst') {
    const sy = arenaToScreenY(ef.y);
    const r = (ef.radius || 75) * (0.35 + progress * 0.75);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ef.exclusive ? '#FFE066' : ef.color || '#F5A623';
    ctx.lineWidth = ef.exclusive ? 3.8 : 2.6;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r, 0, TAU);
    ctx.stroke();
    // 向上抬高并收紧为精致微胶囊，避免与武将头顶名牌重叠
    const labelText = ef.weaponName || '神兵技';
    const pw = Math.max(66, labelText.length * 12 + 18);
    const px = Math.max(14, Math.min(W - pw - 14, ef.x - pw / 2));
    const py = sy - 54 - progress * 18;
    fillRR(ctx, px, py - 10, pw, 20, 10, ef.exclusive ? 'rgba(138, 44, 12, 0.9)' : 'rgba(22, 34, 46, 0.88)');
    strokeRR(ctx, px, py - 10, pw, 20, 10, ef.exclusive ? '#FFE07A' : 'rgba(229, 180, 76, 0.65)', 1.2);
    ctx.font = `800 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF7D6';
    ctx.fillText(labelText, px + pw / 2, py + 0.5);
  }
  ctx.restore();
}

// ---------- 「封神登场」新国风墨金挥毫横幅 ----------
export function drawHeroBanner(ctx, banner, H) {
  if (!banner) return;
  const p = 1 - banner.timer / banner.duration;
  const slideIn = Math.min(1, p / 0.16);
  const fadeOut = banner.timer < 0.35 ? banner.timer / 0.35 : 1;
  const y = H * 0.43;
  const isPlayer = banner.side === 'player';

  ctx.save();
  ctx.globalAlpha = fadeOut;
  const offsetX = (1 - slideIn) * (isPlayer ? 260 : -260);
  ctx.translate(offsetX, 0);

  const bgG = ctx.createLinearGradient(0, y - 48, W, y + 48);
  bgG.addColorStop(0, 'rgba(14, 22, 30, 0.94)');
  bgG.addColorStop(0.5, isPlayer ? 'rgba(24, 38, 48, 0.94)' : 'rgba(52, 18, 28, 0.94)');
  bgG.addColorStop(1, 'rgba(12, 18, 24, 0.94)');
  ctx.fillStyle = bgG;
  ctx.beginPath();
  ctx.moveTo(0, y - 42);
  ctx.quadraticCurveTo(W * 0.5, y - 52, W, y - 34);
  ctx.lineTo(W, y + 38);
  ctx.quadraticCurveTo(W * 0.5, y + 48, 0, y + 34);
  ctx.closePath();
  ctx.fill();

  const accent = isPlayer ? '#F2C04B' : '#E85D88';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, y - 39);
  ctx.quadraticCurveTo(W * 0.5, y - 49, W, y - 31);
  ctx.moveTo(0, y + 32);
  ctx.quadraticCurveTo(W * 0.5, y + 45, W, y + 35);
  ctx.stroke();

  drawLacquerMedallion(ctx, 90, y - 2, 40, { border: accent });
  drawHeroAvatar(ctx, banner.heroId, 90, y - 2, 35);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 34px ${FONT_CALLI}`;
  drawCleanText(ctx, banner.heroName, 144, y - 10, '#FFF1B8', 'rgba(16, 10, 6, 0.8)', 2);

  drawPillBadge(ctx, 266, y - 22, 74, 22, '封神登场', {
    bg: isPlayer ? '#B82E22' : '#8A2252',
    border: '#FFE08A',
    textColor: '#FFF8DF',
    fontSize: 12,
  });

  ctx.font = `600 13px ${FONT_SANS}`;
  ctx.fillStyle = '#E8EDF0';
  ctx.fillText(`「${banner.quote}」`, 144, y + 20);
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

  // 顶部 1px 内镜面高光 + 可选动态扫光
  ctx.save();
  rr(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(0, radius - 1));
  ctx.clip();
  const topHi = ctx.createLinearGradient(0, y, 0, y + h * 0.44);
  topHi.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
  topHi.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topHi;
  ctx.fillRect(x, y, w, h * 0.44);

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
      isLightText ? 'rgba(14, 18, 24, 0.55)' : 'rgba(255, 248, 224, 0.35)',
      isLightText ? 1.2 : 0.8
    );
  }
  ctx.restore();
}
