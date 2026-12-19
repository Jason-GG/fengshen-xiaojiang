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

// ---------- 刀客硬派几何原语：45°切角刀锋框、枯笔墨痕与泼墨飞白 ----------
export function chamferRect(ctx, x, y, w, h, cut = 7) {
  const c = Math.max(0, Math.min(cut, w * 0.32, h * 0.42));
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

export function fillChamfer(ctx, x, y, w, h, cut, fill) {
  chamferRect(ctx, x, y, w, h, cut);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeChamfer(ctx, x, y, w, h, cut, stroke, lw = 1.4) {
  chamferRect(ctx, x, y, w, h, cut);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

// 狂草枯笔墨痕（用于标题横划、刀锋分界与奥义扫墨）
export function drawBrushStroke(ctx, x1, y1, x2, y2, width = 8, color = '#0A0908', alpha = 0.86) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - ny * width * 0.16);
  ctx.quadraticCurveTo(mx + nx * width * 0.52, my + ny * width * 0.52, x2, y2);
  ctx.quadraticCurveTo(mx - nx * width * 0.44, my - ny * width * 0.44, x1, y1 + ny * width * 0.18);
  ctx.closePath();
  ctx.fill();
  // 枯笔飞白细丝
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.8, width * 0.14);
  ctx.globalAlpha = alpha * 0.55;
  ctx.beginPath();
  ctx.moveTo(x1 + dx * 0.08 + nx * width * 0.34, y1 + dy * 0.08 + ny * width * 0.34);
  ctx.lineTo(x2 - dx * 0.04 + nx * width * 0.1, y2 - dy * 0.04 + ny * width * 0.1);
  ctx.moveTo(x1 + dx * 0.15 - nx * width * 0.3, y1 + dy * 0.15 - ny * width * 0.3);
  ctx.lineTo(x2 - dx * 0.12 - nx * width * 0.08, y2 - dy * 0.12 - ny * width * 0.08);
  ctx.stroke();
  ctx.restore();
}

// 确定性墨点飞溅（零抖动，营造武侠江湖墨韵）
export function drawInkSplatter(ctx, cx, cy, r = 18, color = 'rgba(196, 37, 28, 0.55)', seed = 1) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 9; i++) {
    const a = (i * 2.39996 + seed * 1.7) % TAU;
    const dist = r * (0.28 + ((i * 37 + seed * 13) % 10) * 0.085);
    const sz = Math.max(0.9, (3.2 - (i % 4) * 0.65) * (r / 20));
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(a) * dist,
      cy + Math.sin(a) * dist * 0.65,
      sz * 1.35,
      sz * 0.72,
      a,
      0,
      TAU
    );
    ctx.fill();
  }
  ctx.restore();
}

// 刀客冷铁自绘矢量小徽标（彻底取代幼稚系统 Emoji！）
export function drawBladeIcon(ctx, kind, cx, cy, r = 10, color = '#EED49B') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'miter';
  if (kind === 'crossed_blades') {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * 0.68);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.lineTo(r * 0.22, -r * 0.25);
      ctx.lineTo(r * 0.12, r * 0.48);
      ctx.lineTo(-r * 0.12, r * 0.48);
      ctx.lineTo(-r * 0.16, -r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-r * 0.34, r * 0.42, r * 0.68, r * 0.15);
      ctx.fillRect(-r * 0.1, r * 0.56, r * 0.2, r * 0.34);
      ctx.restore();
    }
  } else if (kind === 'banner') {
    ctx.lineWidth = Math.max(1.4, r * 0.16);
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, -r * 0.85);
    ctx.lineTo(-r * 0.52, r * 0.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.72);
    ctx.lineTo(r * 0.72, -r * 0.48);
    ctx.lineTo(r * 0.42, -r * 0.06);
    ctx.lineTo(r * 0.78, r * 0.3);
    ctx.lineTo(-r * 0.44, r * 0.42);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'merge_blades') {
    // 淬刃合成：双菱剑锋向心汇聚
    ctx.lineWidth = Math.max(1.5, r * 0.18);
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, 0);
    ctx.lineTo(0, -r * 0.82);
    ctx.lineTo(r * 0.72, 0);
    ctx.lineTo(0, r * 0.82);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.48);
    ctx.lineTo(r * 0.36, 0);
    ctx.lineTo(0, r * 0.48);
    ctx.lineTo(-r * 0.36, 0);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'slash_bolt') {
    ctx.beginPath();
    ctx.moveTo(r * 0.25, -r * 0.92);
    ctx.lineTo(-r * 0.55, r * 0.08);
    ctx.lineTo(0, r * 0.08);
    ctx.lineTo(-r * 0.25, r * 0.92);
    ctx.lineTo(r * 0.55, -r * 0.08);
    ctx.lineTo(0, -r * 0.08);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'seal_diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(r * 0.68, 0);
    ctx.lineTo(0, r * 0.85);
    ctx.lineTo(-r * 0.68, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // 单刃战刀
    ctx.rotate(-0.45);
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, r * 0.5);
    ctx.lineTo(-r * 0.2, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.42, -r * 0.92, r * 0.34, -r * 0.15);
    ctx.lineTo(r * 0.12, r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-r * 0.34, r * 0.44, r * 0.68, r * 0.16);
  }
  ctx.restore();
}

// 刀客锻铁四角尖锐铆钉与冷铁折角饰（替代圆润回纹）
export function drawCornerFiligree(ctx, x, y, w, h, len = 10, color = 'rgba(207, 162, 88, 0.72)', inset = 5) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'square';
  const x1 = x + inset;
  const y1 = y + inset;
  const x2 = x + w - inset;
  const y2 = y + h - inset;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + len);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x1 + len, y1);
  ctx.moveTo(x2 - len, y1);
  ctx.lineTo(x2, y1);
  ctx.lineTo(x2, y1 + len);
  ctx.moveTo(x1, y2 - len);
  ctx.lineTo(x1, y2);
  ctx.lineTo(x1 + len, y2);
  ctx.moveTo(x2 - len, y2);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2, y2 - len);
  ctx.stroke();
  ctx.restore();
}

// 玄铁切角战牌（硬朗 45° 刀削折角，彻底告别圆滚滚胶囊！）
export function drawLacquerCapsule(ctx, x, y, w, h, opts = {}) {
  const {
    radius = Math.min(8, h * 0.28),
    border = 'rgba(207, 162, 88, 0.58)',
    bgTop = 'rgba(28, 24, 20, 0.94)',
    bgBot = 'rgba(13, 11, 10, 0.96)',
    shadow = true,
  } = opts;
  const cut = Math.max(4, Math.min(10, radius * 0.62, h * 0.34, w * 0.24));
  ctx.save();
  if (shadow) {
    fillChamfer(ctx, x + 1, y + 3, w, h, cut, 'rgba(3, 2, 2, 0.52)');
  }
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  fillChamfer(ctx, x, y, w, h, cut, g);
  // 顶部冷铁细高光与底部暗蚀阴影
  ctx.save();
  chamferRect(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, cut - 1));
  ctx.clip();
  ctx.fillStyle = 'rgba(238, 224, 198, 0.12)';
  ctx.fillRect(x + cut, y + 1, Math.max(0, w - cut * 2), 1.3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.fillRect(x, y + h - 2.5, w, 2.5);
  ctx.restore();
  strokeChamfer(ctx, x + 0.5, y + 0.5, w - 1, h - 1, cut, border, 1.25);
  ctx.restore();
}

// 八角锻铁徽章底座（取代圆滑糖果圆钮）
export function drawLacquerMedallion(ctx, cx, cy, r, opts = {}) {
  const {
    border = 'rgba(207, 162, 88, 0.78)',
    bgTop = '#25201B',
    bgBot = '#0F0D0B',
    innerRing = 'rgba(234, 224, 200, 0.18)',
  } = opts;
  const s = r * 2;
  const cut = Math.max(4, r * 0.42);
  ctx.save();
  fillChamfer(ctx, cx - r, cy - r + 2.5, s, s, cut, 'rgba(2, 2, 2, 0.55)');
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  fillChamfer(ctx, cx - r, cy - r, s, s, cut, g);
  strokeChamfer(ctx, cx - r + 0.5, cy - r + 0.5, s - 1, s - 1, cut, border, 1.6);
  strokeChamfer(ctx, cx - r + 3, cy - r + 3, s - 6, s - 6, Math.max(2, cut - 2), innerRing, 0.9);
  ctx.restore();
}

// 刀客切角腰牌微标（锐利切角 + 金属边，彻底告别圆润气泡徽章）
export function drawPillBadge(ctx, x, y, w, h, text, opts = {}) {
  const {
    bg = 'rgba(24, 20, 17, 0.92)',
    border = 'rgba(207, 162, 88, 0.55)',
    textColor = '#EAE0C8',
    fontSize = 11,
    dotColor = null,
    fontWeight = '800',
  } = opts;
  const cut = Math.max(3, Math.min(6, h * 0.28));
  ctx.save();
  fillChamfer(ctx, x, y, w, h, cut, bg);
  strokeChamfer(ctx, x + 0.5, y + 0.5, w - 1, h - 1, cut, border, 1.1);
  ctx.font = `${fontWeight} ${fontSize}px ${FONT_SANS}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  if (dotColor) {
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.moveTo(x + 8.5, y + h / 2 - 3.2);
    ctx.lineTo(x + 11.7, y + h / 2);
    ctx.lineTo(x + 8.5, y + h / 2 + 3.2);
    ctx.lineTo(x + 5.3, y + h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = textColor;
    ctx.textAlign = 'left';
    ctx.fillText(text, x + 15, y + h / 2 + 0.5);
  } else {
    ctx.textAlign = 'center';
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  }
  ctx.restore();
}

// 刀锋淬火进度条（棱角冷铁凹槽）
export function drawSlimProgressBar(ctx, x, y, w, h, ratio, opts = {}) {
  const {
    trackBg = 'rgba(10, 9, 8, 0.9)',
    fillTop = '#E8C684',
    fillBot = '#9B6520',
    border = 'rgba(207, 162, 88, 0.42)',
  } = opts;
  const clamped = Math.max(0, Math.min(1, ratio));
  const cut = Math.max(2, h * 0.3);
  ctx.save();
  fillChamfer(ctx, x, y, w, h, cut, trackBg);
  if (clamped > 0.005) {
    const fw = Math.max(h * 0.8, (w - 2) * clamped);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, fillBot);
    g.addColorStop(0.6, fillTop);
    g.addColorStop(1, fillBot);
    fillChamfer(ctx, x + 1, y + 1, Math.min(w - 2, fw), h - 2, Math.max(1, cut - 0.8), g);
  }
  strokeChamfer(ctx, x + 0.5, y + 0.5, w - 1, h - 1, cut, border, 1);
  ctx.restore();
}

// 朱砂篆书方印（残边古韵印章，刀客书名/品质落款）
export function drawSealStamp(ctx, cx, cy, char = '刃', size = 22) {
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#B8231B';
  ctx.fillRect(-half, -half, size, size);
  // 仿古朱印内线与四角微缺印味
  ctx.strokeStyle = 'rgba(244, 224, 186, 0.78)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-half + 1.6, -half + 1.6, size - 3.2, size - 3.2);
  ctx.fillStyle = 'rgba(14, 11, 10, 0.32)';
  ctx.fillRect(-half, -half + size * 0.25, 1.4, 2.2);
  ctx.fillRect(half - 1.4, half - size * 0.35, 1.4, 2.4);
  ctx.font = `900 ${Math.round(size * (char.length > 1 ? 0.42 : 0.64))}px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F7EAD2';
  ctx.fillText(char, 0, 0.8);
  ctx.restore();
}

// 飘荡余烬与江湖飞尘（替代柔和蓝金泡泡）
export function drawSpiritMotes(ctx, H, t = 0, opts = {}) {
  const { count = 16, yMin = 50, yMax = H - 60, alphaScale = 1 } = opts;
  const span = Math.max(120, yMax - yMin);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 73.13 + 17;
    const speed = 12 + (i % 5) * 5.2;
    const rawY = (seed * 19 - t * speed) % span;
    const py = yMin + (rawY < 0 ? rawY + span : rawY);
    const baseX = ((i * 89 + 37) % (W - 24)) + 12;
    const px = baseX + Math.sin(t * (1.1 + (i % 4) * 0.3) + seed) * 18;
    const pulse = 0.45 + 0.55 * Math.sin(t * 2.8 + seed);
    const isEmber = i % 3 !== 0;

    ctx.globalAlpha = pulse * 0.68 * alphaScale;
    ctx.fillStyle = isEmber ? '#E0522D' : '#D8C39A';
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.6 + Math.sin(t + i) * 0.3);
    ctx.fillRect(-1.8, -0.7, isEmber ? 4.4 : 3.2, 1.3);
    ctx.restore();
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

// 封神玄铁藏兵匣图标（黑铁切角箱身 + 古铜包铁带 + 朱砂封印扣，告别扁平卡通红盒！）
export function drawChestIcon(ctx, cx, cy, r = 16) {
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.45);
  glow.addColorStop(0, 'rgba(207, 162, 88, 0.42)');
  glow.addColorStop(0.55, 'rgba(196, 37, 28, 0.22)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  circle(ctx, 0, 0, r * 1.45, glow);

  const w = r * 1.72;
  const h = r * 1.28;
  // 玄铁锻造箱身
  const bodyG = ctx.createLinearGradient(0, -h * 0.12, 0, h * 0.6);
  bodyG.addColorStop(0, '#362A22');
  bodyG.addColorStop(1, '#120E0C');
  fillChamfer(ctx, -w / 2, -h * 0.1, w, h * 0.68, 3.5, bodyG);
  // 切角玄红古铜匣盖
  const lidG = ctx.createLinearGradient(0, -h * 0.58, 0, 0);
  lidG.addColorStop(0, '#9E2219');
  lidG.addColorStop(0.6, '#5E120E');
  lidG.addColorStop(1, '#260B09');
  fillChamfer(ctx, -w * 0.55, -h * 0.56, w * 1.1, h * 0.5, 4, lidG);
  // 古铜纵铁带
  ctx.fillStyle = '#CFA258';
  ctx.fillRect(-w * 0.34, -h * 0.54, w * 0.09, h * 1.1);
  ctx.fillRect(w * 0.25, -h * 0.54, w * 0.09, h * 1.1);
  // 外金铁包边
  strokeChamfer(ctx, -w / 2, -h * 0.1, w, h * 0.68, 3.5, '#CFA258', 1.3);
  strokeChamfer(ctx, -w * 0.55, -h * 0.56, w * 1.1, h * 0.5, 4, '#E8C684', 1.4);
  // 中央朱砂方印锁扣
  fillChamfer(ctx, -w * 0.15, -h * 0.22, w * 0.3, h * 0.42, 2.5, '#B8231B');
  strokeChamfer(ctx, -w * 0.15, -h * 0.22, w * 0.3, h * 0.42, 2.5, '#F2DFB4', 1.1);
  ctx.fillStyle = '#F5ECD8';
  ctx.fillRect(-w * 0.04, -h * 0.08, w * 0.08, h * 0.14);
  ctx.restore();
}

// 朱砂菱印提醒（冷峻武侠角标，取代亮红气泡红点）
export function drawRedDot(ctx, x, y, t = 0) {
  ctx.save();
  const s = 4.8 + Math.sin(t * 5) * 0.55;
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(196, 37, 28, 0.36)';
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.45);
  ctx.lineTo(s * 1.45, 0);
  ctx.lineTo(0, s * 1.45);
  ctx.lineTo(-s * 1.45, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#D92E22';
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s, 0);
  ctx.lineTo(0, s);
  ctx.lineTo(-s, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#EED49B';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
}

// 激励广告 / VIP免广告小角标
export function drawAdBadge(ctx, cx, cy, isVip = false) {
  ctx.save();
  ctx.translate(cx, cy);
  if (isVip) {
    fillChamfer(ctx, -10, -7, 20, 14, 3, '#CFA258');
    strokeChamfer(ctx, -10, -7, 20, 14, 3, '#F4E2B8', 1);
    ctx.fillStyle = '#1E1106';
    ctx.font = `900 9px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('免', 0, 0.5);
  } else {
    fillChamfer(ctx, -10, -7, 20, 14, 3, '#171411');
    strokeChamfer(ctx, -10, -7, 20, 14, 3, '#CFA258', 1.1);
    ctx.fillStyle = '#E8C684';
    ctx.beginPath();
    ctx.moveTo(-3, -4);
    ctx.lineTo(5, 0);
    ctx.lineTo(-3, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// 刀客冷铁古铜徽标集（竹简契书/玄铁令/青铜宝匣/残玉）
export function drawLobbyIcon(ctx, kind, cx, cy, r = 15, t = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'signin') {
    // 江湖竹简契帖（取代幼稚白底红头 7 日历）
    fillChamfer(ctx, -r * 0.72, -r * 0.74, r * 1.44, r * 1.48, 3.5, '#D8C7A4');
    fillChamfer(ctx, -r * 0.72, -r * 0.74, r * 1.44, r * 0.34, 2.5, '#8E1E17');
    strokeChamfer(ctx, -r * 0.72, -r * 0.74, r * 1.44, r * 1.48, 3.5, '#CFA258', 1.3);
    ctx.strokeStyle = 'rgba(42, 32, 22, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.25, -r * 0.36);
    ctx.lineTo(-r * 0.25, r * 0.68);
    ctx.moveTo(r * 0.25, -r * 0.36);
    ctx.lineTo(r * 0.25, r * 0.68);
    ctx.stroke();
    ctx.fillStyle = '#2B1610';
    ctx.font = `900 ${Math.round(r * 0.78)}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('契', 0, r * 0.22);
  } else if (kind === 'quest') {
    // 封神玄铁战令
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, '#E8C684');
    g.addColorStop(1, '#7D511C');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.lineTo(r * 0.68, -r * 0.4);
    ctx.lineTo(r * 0.56, r * 0.76);
    ctx.lineTo(0, r * 0.96);
    ctx.lineTo(-r * 0.56, r * 0.76);
    ctx.lineTo(-r * 0.68, -r * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#F2DFB4';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#241208';
    ctx.font = `900 ${Math.round(r * 0.82)}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('令', 0, 1);
  } else if (kind === 'idle') {
    // 商周青铜三足聚宝鼎（双耳 + 三足 + 暗金鼎身）
    const shine = 0.5 + 0.5 * Math.sin(t * 4);
    circle(ctx, 0, -r * 0.18, r * 0.66, `rgba(207, 162, 88, ${0.14 + shine * 0.14})`);
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-r * 0.72, -r * 0.56, r * 0.24, r * 0.32);
    ctx.strokeRect(r * 0.48, -r * 0.56, r * 0.24, r * 0.32);
    const potG = ctx.createLinearGradient(-r, -r * 0.3, r, r);
    potG.addColorStop(0, '#D8B268');
    potG.addColorStop(0.55, '#7E5320');
    potG.addColorStop(1, '#2E1C0C');
    ctx.fillStyle = potG;
    fillChamfer(ctx, -r * 0.7, -r * 0.26, r * 1.4, r * 0.82, 4, potG);
    strokeChamfer(ctx, -r * 0.7, -r * 0.26, r * 1.4, r * 0.82, 4, '#E8C684', 1.2);
    // 鼎足
    ctx.fillStyle = '#8C5C24';
    ctx.fillRect(-r * 0.54, r * 0.54, r * 0.2, r * 0.32);
    ctx.fillRect(-r * 0.1, r * 0.54, r * 0.2, r * 0.32);
    ctx.fillRect(r * 0.34, r * 0.54, r * 0.2, r * 0.32);
    ctx.fillStyle = '#18100A';
    ctx.font = `900 ${Math.round(r * 0.62)}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('鼎', 0, r * 0.16);
  } else if (kind === 'firstCharge') {
    drawWeaponArt(ctx, 'huojianqiang', 0, 0, r * 2.2);
  } else if (kind === 'mall') {
    drawJadeIcon(ctx, 0, 0, r * 0.78);
  } else if (kind === 'gacha') {
    drawChestIcon(ctx, 0, 1, r * 0.76);
  } else if (kind === 'share') {
    // 飞鸿传书玉简（宣卷 + 朱砂封带 + 飞羽，替代现代信封！）
    ctx.rotate(-0.35);
    fillChamfer(ctx, -r * 0.66, -r * 0.34, r * 1.32, r * 0.68, 3, '#E4D6B8');
    strokeChamfer(ctx, -r * 0.66, -r * 0.34, r * 1.32, r * 0.68, 3, '#CFA258', 1.2);
    ctx.fillStyle = '#B8231B';
    ctx.fillRect(-r * 0.16, -r * 0.36, r * 0.32, r * 0.72);
    ctx.fillStyle = '#2B1E14';
    ctx.fillRect(-r * 0.78, -r * 0.44, r * 0.16, r * 0.88);
    ctx.fillRect(r * 0.62, -r * 0.44, r * 0.16, r * 0.88);
  }
  ctx.restore();
}

// 7×4 战棋卡片与备战槽微型武装徽章（替代枯燥纯黑字）
export function drawTroopMiniEmblem(ctx, troopId, cx, cy, r = 14, isPlayer = true) {
  ctx.save();
  ctx.translate(cx, cy);
  const accent = isPlayer ? '#7CC4B2' : '#D93829';
  const metal = isPlayer ? '#DCE4E8' : '#F2D8D0';
  const gold = '#CFA258';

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

// 刀客真气赤炎火芯（替代粉红卡通仙桃，保持导出函数名完全兼容）
export function drawPeachIcon(ctx, cx, cy, r = 16) {
  ctx.save();
  ctx.translate(cx, cy);
  // 外层朱砂刀气焰
  const g = ctx.createRadialGradient(0, r * 0.1, r * 0.08, 0, 0, r);
  g.addColorStop(0, '#FFF1C2');
  g.addColorStop(0.45, '#E0522A');
  g.addColorStop(0.82, '#A81E18');
  g.addColorStop(1, '#3D0908');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.96);
  ctx.lineTo(r * 0.52, -r * 0.2);
  ctx.lineTo(r * 0.72, r * 0.38);
  ctx.lineTo(0, r * 0.88);
  ctx.lineTo(-r * 0.72, r * 0.38);
  ctx.lineTo(-r * 0.52, -r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#E8C684';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // 内层冷白剑焰核
  ctx.fillStyle = '#FFF4D2';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.45);
  ctx.lineTo(r * 0.26, r * 0.18);
  ctx.lineTo(0, r * 0.52);
  ctx.lineTo(-r * 0.26, r * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 刀客江湖酒葫芦（古铜黑漆配朱砂绳结，替代亮绿糖果葫芦）
export function drawStaminaIcon(ctx, cx, cy, r = 11) {
  ctx.save();
  ctx.translate(cx, cy);
  const g = ctx.createLinearGradient(-r * 0.5, -r, r * 0.5, r);
  g.addColorStop(0, '#E0B972');
  g.addColorStop(0.5, '#9A6828');
  g.addColorStop(1, '#4A2D10');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, r * 0.28, r * 0.62, 0, TAU);
  ctx.arc(0, -r * 0.38, r * 0.35, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#1E140B';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // 朱砂葫芦腰绳与飘须
  ctx.fillStyle = '#C4251C';
  ctx.fillRect(-r * 0.36, -r * 0.14, r * 0.72, r * 0.2);
  ctx.strokeStyle = '#E03A28';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(r * 0.28, -r * 0.04);
  ctx.lineTo(r * 0.62, r * 0.26);
  ctx.stroke();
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

// 熔炉重铸焰徽（替代现代办公垃圾桶图标！）
export function drawRecycleIcon(ctx, cx, cy, size = 18) {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#3A1E0A';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.9);
  ctx.lineTo(s * 0.62, -s * 0.05);
  ctx.lineTo(s * 0.48, s * 0.78);
  ctx.lineTo(-s * 0.48, s * 0.78);
  ctx.lineTo(-s * 0.62, -s * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#C4251C';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.45);
  ctx.lineTo(s * 0.34, s * 0.2);
  ctx.lineTo(0, s * 0.62);
  ctx.lineTo(-s * 0.34, s * 0.2);
  ctx.closePath();
  ctx.fill();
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

// 刀客玄铁铸兵阁底景（曜黑炭墨 + 炉火残烬 + 极淡铁器纹）
export function drawWarehouseBg(ctx, H, t = 0) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0C0A09');
  bg.addColorStop(0.48, '#171310');
  bg.addColorStop(1, '#080706');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, 165, 18, W * 0.5, 165, 310);
  glow.addColorStop(0, 'rgba(196, 37, 28, 0.16)');
  glow.addColorStop(0.55, 'rgba(207, 162, 88, 0.06)');
  glow.addColorStop(1, 'rgba(10, 9, 8, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = 'rgba(207, 162, 88, 0.05)';
  ctx.lineWidth = 1;
  for (let y = 72; y < H; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();
  drawSpiritMotes(ctx, H, t, { count: 12, yMin: 60, yMax: H - 40, alphaScale: 0.65 });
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
  // 刀客墨刃对峙斜幕：玄铁黑墨 vs 血月朱砂
  const topG = ctx.createLinearGradient(0, 0, W, H * 0.55);
  topG.addColorStop(0, '#0B0A09');
  topG.addColorStop(1, '#1F1B17');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, W, H);

  const botG = ctx.createLinearGradient(0, H * 0.35, W, H);
  botG.addColorStop(0, '#781813');
  botG.addColorStop(0.55, '#3E0D0B');
  botG.addColorStop(1, '#0F0808');
  ctx.fillStyle = botG;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.31);
  ctx.lineTo(W, H * 0.63);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  drawPaperGrain(ctx, H);

  // 寒铁刀痕裂空分界线 + 墨迹飞溅
  ctx.save();
  drawBrushStroke(ctx, -20, H * 0.3, W + 20, H * 0.64, 22, '#070606', 0.72);
  const riftG = ctx.createLinearGradient(0, H * 0.3, W, H * 0.64);
  riftG.addColorStop(0, '#F5EFE0');
  riftG.addColorStop(0.5, '#E03A28');
  riftG.addColorStop(1, '#F5EFE0');
  ctx.strokeStyle = riftG;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-20, H * 0.3);
  ctx.lineTo(W + 20, H * 0.64);
  ctx.stroke();
  ctx.restore();

  const cx = W / 2;
  const cy = H * 0.47;
  const pulse = 1 + Math.sin(t * 7) * 0.04;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  drawInkSplatter(ctx, 0, 0, 68, 'rgba(196, 37, 28, 0.38)', 4);
  drawLacquerMedallion(ctx, 0, 0, 52, { border: '#CFA258', bgTop: '#241D18', bgBot: '#0B0A09' });
  ctx.save();
  ctx.rotate(-0.62);
  drawWeaponArt(ctx, 'huojianqiang', 0, 0, 90);
  ctx.restore();
  ctx.save();
  ctx.rotate(0.62);
  drawWeaponArt(ctx, 'dashenbian', 0, 0, 86);
  ctx.restore();
  ctx.restore();

  ctx.save();
  ctx.font = `900 34px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, '狭 路 相 逢', cx, cy + 78, '#EAE0C8', 'rgba(12, 8, 6, 0.95)', 4.5);
  ctx.restore();

  drawSpiritMotes(ctx, H, t, { count: 16, yMin: 40, yMax: H - 40, alphaScale: 0.9 });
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

// ---------- 血墨断刃战令主 CTA 按钮（斜切刀锋玄铁朱砂战牌，彻底告别油亮圆角卷轴！） ----------
export function drawCloudScrollButton(ctx, x, y, w, h, label, opts = {}) {
  const {
    bgTop = '#B5261D',
    bgMid = '#7F1510',
    bgBot = '#460B09',
    fontSize = 25,
    sheenTime = 0,
  } = opts;
  const skew = 14;
  ctx.save();

  // 背后狂草干笔墨痕与血墨飞点
  drawBrushStroke(ctx, x - 26, y + h * 0.56, x + w + 26, y + h * 0.44, h * 0.72, '#070606', 0.78);
  drawInkSplatter(ctx, x - 8, y + h * 0.5, 22, 'rgba(196, 37, 28, 0.48)', 2);
  drawInkSplatter(ctx, x + w + 8, y + h * 0.5, 22, 'rgba(196, 37, 28, 0.48)', 7);

  // 刀锋斜切多边形路径（左右锋芒突刺）
  const bladePath = (ox = 0, oy = 0) => {
    ctx.beginPath();
    ctx.moveTo(x + skew + ox, y + oy);
    ctx.lineTo(x + w + ox, y + oy);
    ctx.lineTo(x + w + 8 + ox, y + h * 0.42 + oy);
    ctx.lineTo(x + w - skew + ox, y + h + oy);
    ctx.lineTo(x + ox, y + h + oy);
    ctx.lineTo(x - 8 + ox, y + h * 0.58 + oy);
    ctx.closePath();
  };

  // 硬朗投影
  bladePath(2, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fill();

  // 暗红玄铁锻造主面
  bladePath(0, 0);
  const bodyG = ctx.createLinearGradient(x, y, x, y + h);
  bodyG.addColorStop(0, bgTop);
  bodyG.addColorStop(0.54, bgMid);
  bodyG.addColorStop(1, bgBot);
  ctx.fillStyle = bodyG;
  ctx.fill();

  // 内部冷铁拉丝肌理与刀光掠影
  ctx.save();
  bladePath(0, 0);
  ctx.clip();
  ctx.strokeStyle = 'rgba(244, 230, 200, 0.08)';
  ctx.lineWidth = 1;
  for (let i = -2; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 22, y);
    ctx.lineTo(x + i * 22 - 18, y + h);
    ctx.stroke();
  }
  // 顶部刃口寒铁高光
  ctx.fillStyle = 'rgba(246, 234, 210, 0.24)';
  ctx.fillRect(x - 10, y, w + 20, 2.2);

  if (sheenTime > 0) {
    const cycle = (sheenTime * 0.55) % 2.4;
    if (cycle < 1.0) {
      const sx = x - 70 + cycle * (w + 150);
      const sg = ctx.createLinearGradient(sx - 20, y, sx + 22, y + h);
      sg.addColorStop(0, 'rgba(246, 240, 224, 0)');
      sg.addColorStop(0.5, 'rgba(246, 240, 224, 0.44)');
      sg.addColorStop(1, 'rgba(246, 240, 224, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx - 12, y);
      ctx.lineTo(sx + 16, y);
      ctx.lineTo(sx - 16, y + h);
      ctx.lineTo(sx - 44, y + h);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 古铜寒铁双刃外框
  bladePath(0, 0);
  const rimG = ctx.createLinearGradient(x, y, x, y + h);
  rimG.addColorStop(0, '#F0DBA8');
  rimG.addColorStop(0.5, '#CFA258');
  rimG.addColorStop(1, '#5A3A14');
  ctx.strokeStyle = rimG;
  ctx.lineWidth = 2.1;
  ctx.stroke();

  // 左右剑芒微饰
  ctx.fillStyle = '#EED49B';
  for (const dx of [x + 16, x + w - 16]) {
    ctx.beginPath();
    ctx.moveTo(dx, y + h * 0.5 - 4);
    ctx.lineTo(dx + 4, y + h * 0.5);
    ctx.lineTo(dx, y + h * 0.5 + 4);
    ctx.lineTo(dx - 4, y + h * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  if (label) {
    ctx.font = `900 ${fontSize}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, label, x + w / 2, y + h / 2 + 1, '#F6ECD4', 'rgba(18, 6, 5, 0.92)', 3.6);
  }
  ctx.restore();
}

// ---------- 12 位封神刀客 · 硬派水墨肖像（凌厉眉眼 + 阴影斗笠/战盔 + 零幼态腮红与笑脸！） ----------
export function drawHeroAvatar(ctx, heroId, cx, cy, r = 24) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  const s = r * 2;
  const cut = Math.max(4, r * 0.42);
  ctx.save();
  ctx.translate(cx, cy);

  // 八角黑铁肖像底框
  const bgG = ctx.createRadialGradient(-r * 0.2, -r * 0.35, r * 0.08, 0, 0, r * 1.1);
  bgG.addColorStop(0, '#30251E');
  bgG.addColorStop(0.58, '#171310');
  bgG.addColorStop(1, '#090807');
  fillChamfer(ctx, -r, -r, s, s, cut, bgG);

  ctx.save();
  chamferRect(ctx, -r + 1.2, -r + 1.2, s - 2.4, s - 2.4, Math.max(2, cut - 1));
  ctx.clip();

  // 背后残月朱砂晕（刀客标志血月背光）
  const moonG = ctx.createRadialGradient(0, -r * 0.16, r * 0.1, 0, -r * 0.16, r * 0.78);
  moonG.addColorStop(0, 'rgba(196, 37, 28, 0.46)');
  moonG.addColorStop(0.6, 'rgba(148, 28, 20, 0.18)');
  moonG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  circle(ctx, 0, -r * 0.16, r * 0.78, moonG);

  // 凌厉玄铁高领护肩与朱砂围巾
  ctx.fillStyle = '#12100E';
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, r);
  ctx.lineTo(-r * 0.6, r * 0.42);
  ctx.lineTo(0, r * 0.56);
  ctx.lineTo(r * 0.6, r * 0.42);
  ctx.lineTo(r * 0.85, r);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#CFA258';
  ctx.lineWidth = Math.max(1.0, r * 0.055);
  ctx.stroke();

  // 血红/墨青飘带领巾
  ctx.fillStyle = heroId === 'yangjian' ? '#364A52' : heroId === 'jiangziya' ? '#4C463C' : '#9E1F18';
  ctx.beginPath();
  ctx.moveTo(-r * 0.48, r * 0.46);
  ctx.lineTo(r * 0.48, r * 0.46);
  ctx.lineTo(r * 0.34, r * 0.72);
  ctx.lineTo(-r * 0.34, r * 0.72);
  ctx.closePath();
  ctx.fill();

  // 后发狂草碎影
  const hairCol = heroId === 'jiangziya' ? '#D6D0C4' : '#0B0A09';
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.moveTo(-r * 0.56, r * 0.25);
  ctx.lineTo(-r * 0.64, -r * 0.28);
  ctx.lineTo(-r * 0.3, -r * 0.68);
  ctx.lineTo(r * 0.3, -r * 0.68);
  ctx.lineTo(r * 0.64, -r * 0.28);
  ctx.lineTo(r * 0.56, r * 0.25);
  ctx.closePath();
  ctx.fill();

  // 棱角分明的侠客削瘦面庞（古宣冷肤 + 半面水墨阴影）
  const faceG = ctx.createLinearGradient(-r * 0.38, -r * 0.3, r * 0.38, r * 0.38);
  faceG.addColorStop(0, '#E8DAC0');
  faceG.addColorStop(0.62, '#C8B08E');
  faceG.addColorStop(1, '#7D664E');
  ctx.fillStyle = faceG;
  ctx.beginPath();
  ctx.moveTo(-r * 0.38, -r * 0.22);
  ctx.lineTo(-r * 0.36, r * 0.14);
  ctx.lineTo(-r * 0.18, r * 0.38);
  ctx.lineTo(0, r * 0.48);
  ctx.lineTo(r * 0.18, r * 0.38);
  ctx.lineTo(r * 0.36, r * 0.14);
  ctx.lineTo(r * 0.38, -r * 0.22);
  ctx.lineTo(0, -r * 0.42);
  ctx.closePath();
  ctx.fill();

  // 额部深邃刀客水墨压影
  ctx.fillStyle = 'rgba(12, 10, 9, 0.44)';
  ctx.beginPath();
  ctx.moveTo(-r * 0.4, -r * 0.26);
  ctx.lineTo(r * 0.4, -r * 0.26);
  ctx.lineTo(r * 0.36, r * 0.02);
  ctx.lineTo(-r * 0.36, r * 0.02);
  ctx.closePath();
  ctx.fill();

  // 凌厉狭长凤目/鹰瞳（冷峻微光，绝无大圆萌眼！）
  const eyeGlow =
    heroId === 'nezha'
      ? '#FF4D32'
      : heroId === 'yangjian' || heroId === 'leizhenzi'
      ? '#B4E8E0'
      : '#E8C684';
  for (const sx of [-1, 1]) {
    const ex = sx * r * 0.18;
    const ey = r * 0.04;
    // 锐利剑眉（向下紧锁）
    ctx.strokeStyle = '#0D0B0A';
    ctx.lineWidth = Math.max(1.4, r * 0.08);
    ctx.beginPath();
    ctx.moveTo(ex - sx * r * 0.12, ey - r * 0.04);
    ctx.lineTo(ex + sx * r * 0.14, ey - r * 0.13);
    ctx.stroke();
    // 细长寒芒眼眸
    ctx.fillStyle = '#0A0908';
    ctx.beginPath();
    ctx.moveTo(ex - sx * r * 0.11, ey + r * 0.03);
    ctx.lineTo(ex + sx * r * 0.02, ey - r * 0.02);
    ctx.lineTo(ex + sx * r * 0.13, ey - r * 0.05);
    ctx.lineTo(ex + sx * r * 0.03, ey + r * 0.06);
    ctx.closePath();
    ctx.fill();
    // 瞳仁寒光一点
    ctx.fillStyle = eyeGlow;
    ctx.fillRect(ex - r * 0.025, ey - r * 0.01, r * 0.05, r * 0.04);
  }

  // 刚毅冷峻唇线（微抿，绝无幼态微笑弧！）
  ctx.strokeStyle = '#4E3024';
  ctx.lineWidth = Math.max(1.0, r * 0.05);
  ctx.beginPath();
  ctx.moveTo(-r * 0.11, r * 0.28);
  ctx.lineTo(r * 0.11, r * 0.26);
  ctx.stroke();

  // 锐利刀锋刘海碎发
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.moveTo(-r * 0.46, -r * 0.12);
  ctx.lineTo(-r * 0.34, -r * 0.54);
  ctx.lineTo(0, -r * 0.6);
  ctx.lineTo(r * 0.34, -r * 0.54);
  ctx.lineTo(r * 0.46, -r * 0.12);
  ctx.lineTo(r * 0.24, -r * 0.26);
  ctx.lineTo(r * 0.12, -r * 0.02);
  ctx.lineTo(0, -r * 0.28);
  ctx.lineTo(-r * 0.14, -r * 0.02);
  ctx.lineTo(-r * 0.26, -r * 0.26);
  ctx.closePath();
  ctx.fill();

  // 角色专属硬派标志：斗笠 / 铁额冠 / 天眼 / 赤焰印 / 雷翼
  if (heroId === 'nezha') {
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#0D0B0A';
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.26, -r * 0.46);
      ctx.lineTo(sx * r * 0.56, -r * 0.72);
      ctx.lineTo(sx * r * 0.58, -r * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#C4251C';
      ctx.lineWidth = Math.max(1.4, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.34, -r * 0.46);
      ctx.lineTo(sx * r * 0.76, -r * 0.22);
      ctx.stroke();
    }
    // 眉心朱砂焰裂纹
    ctx.fillStyle = '#E03A28';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.22);
    ctx.lineTo(r * 0.05, -r * 0.08);
    ctx.lineTo(0, r * 0.01);
    ctx.lineTo(-r * 0.05, -r * 0.08);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'yangjian') {
    // 寒铁三叉额冠 + 竖立寒银天眼
    ctx.fillStyle = '#C6D0D8';
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.44);
    ctx.lineTo(0, -r * 0.78);
    ctx.lineTo(r * 0.34, -r * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#E8C684';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.2);
    ctx.lineTo(r * 0.045, -r * 0.09);
    ctx.lineTo(0, r * 0.01);
    ctx.lineTo(-r * 0.045, -r * 0.09);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'jiangziya') {
    // 标志性江湖斗笠（宽檐压影，绝世刀客气场！）
    ctx.fillStyle = '#4A3B2A';
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, -r * 0.14);
    ctx.lineTo(0, -r * 0.74);
    ctx.lineTo(r * 0.92, -r * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    ctx.stroke();
    // 银白长髯
    ctx.fillStyle = '#DCD6C8';
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, r * 0.36);
    ctx.lineTo(0, r * 0.92);
    ctx.lineTo(r * 0.18, r * 0.36);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'leizhenzi') {
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = Math.max(1.6, r * 0.08);
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, -r * 0.32);
    ctx.lineTo(r * 0.38, -r * 0.32);
    ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#1E2A36';
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.44, -r * 0.12);
      ctx.lineTo(sx * r * 0.94, -r * 0.56);
      ctx.lineTo(sx * r * 0.72, r * 0.16);
      ctx.closePath();
      ctx.fill();
    }
  } else if (heroId === 'dengchanyu' || heroId === 'longji') {
    // 侠女青铜发钗与利落高束发
    ctx.strokeStyle = '#E8C684';
    ctx.lineWidth = Math.max(1.5, r * 0.075);
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r * 0.48);
    ctx.lineTo(r * 0.56, -r * 0.36);
    ctx.stroke();
    ctx.fillStyle = '#C4251C';
    ctx.fillRect(-r * 0.06, -r * 0.5, r * 0.12, r * 0.12);
  } else if (heroId === 'tuxingsun') {
    // 暗影地行半面铁面罩 + 束额巾
    ctx.fillStyle = '#241F1C';
    ctx.fillRect(-r * 0.36, r * 0.14, r * 0.72, r * 0.34);
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, r * 0.16);
    ctx.lineTo(r * 0.36, r * 0.16);
    ctx.stroke();
  } else if (heroId === 'shengongbao') {
    // 黑袍兜帽覆影（阴鸷道客风！）
    ctx.fillStyle = '#141216';
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, r * 0.45);
    ctx.lineTo(-r * 0.58, -r * 0.66);
    ctx.lineTo(0, -r * 0.84);
    ctx.lineTo(r * 0.58, -r * 0.66);
    ctx.lineTo(r * 0.78, r * 0.45);
    ctx.lineTo(r * 0.44, -r * 0.22);
    ctx.lineTo(0, -r * 0.42);
    ctx.lineTo(-r * 0.44, -r * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9E76B8';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else if (heroId === 'wenzhong') {
    // 殷商太师玄铁双角战盔 + 额心赤目
    ctx.fillStyle = '#1C1616';
    ctx.beginPath();
    ctx.moveTo(-r * 0.46, -r * 0.3);
    ctx.lineTo(-r * 0.62, -r * 0.78);
    ctx.lineTo(-r * 0.22, -r * 0.52);
    ctx.lineTo(0, -r * 0.72);
    ctx.lineTo(r * 0.22, -r * 0.52);
    ctx.lineTo(r * 0.62, -r * 0.78);
    ctx.lineTo(r * 0.46, -r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#CFA258';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#E03A28';
    ctx.fillRect(-r * 0.035, -r * 0.19, r * 0.07, r * 0.15);
  } else if (heroId === 'huangtianhua') {
    // 银缨高束战冠 + 赤额带
    ctx.fillStyle = '#C4251C';
    ctx.fillRect(-r * 0.42, -r * 0.36, r * 0.84, r * 0.12);
    ctx.fillStyle = '#D6DEE2';
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.46);
    ctx.lineTo(0, -r * 0.86);
    ctx.lineTo(r * 0.18, -r * 0.46);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'jinzha') {
    // 金玉束发铁箍 + 斜颊战疤
    ctx.fillStyle = '#CFA258';
    ctx.fillRect(-r * 0.42, -r * 0.38, r * 0.84, r * 0.14);
    ctx.fillStyle = '#E8C684';
    ctx.fillRect(-r * 0.08, -r * 0.66, r * 0.16, r * 0.28);
    ctx.strokeStyle = '#8C2A22';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(r * 0.12, r * 0.12);
    ctx.lineTo(r * 0.28, r * 0.26);
    ctx.stroke();
  } else {
    // 木吒：玄青竹冠 + 剑气额纹
    ctx.fillStyle = '#2A4E46';
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, -r * 0.36);
    ctx.lineTo(0, -r * 0.72);
    ctx.lineTo(r * 0.36, -r * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7CC4B2';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();

  // 双层寒铁暗金八角边框
  strokeChamfer(ctx, -r, -r, s, s, cut, '#CFA258', Math.max(1.6, r * 0.08));
  strokeChamfer(ctx, -r + 2, -r + 2, s - 4, s - 4, Math.max(2, cut - 1.5), 'rgba(234, 224, 200, 0.28)', 0.8);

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
    // 商周玄铜翻天大印（黑铁阶座 + 青铜蟠龙钮 + 朱砂印底，告别黄色方块！）
    const baseG = ctx.createLinearGradient(-s * 0.6, -s * 0.2, s * 0.6, s * 0.6);
    baseG.addColorStop(0, '#CFA258');
    baseG.addColorStop(0.55, '#784E1A');
    baseG.addColorStop(1, '#2E1B0A');
    fillChamfer(ctx, -s * 0.62, -s * 0.18, s * 1.24, s * 0.72, 4, baseG);
    strokeChamfer(ctx, -s * 0.62, -s * 0.18, s * 1.24, s * 0.72, 4, '#E8C684', 1.4);
    // 朱砂印底边
    ctx.fillStyle = '#B8231B';
    ctx.fillRect(-s * 0.54, s * 0.4, s * 1.08, s * 0.14);
    // 雕纹古铜龙钮顶
    ctx.fillStyle = '#3B2814';
    ctx.beginPath();
    ctx.moveTo(-s * 0.38, -s * 0.18);
    ctx.lineTo(-s * 0.24, -s * 0.66);
    ctx.lineTo(0, -s * 0.78);
    ctx.lineTo(s * 0.24, -s * 0.66);
    ctx.lineTo(s * 0.38, -s * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E8C684';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#F2DFB4';
    ctx.font = `900 ${Math.round(s * 0.52)}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('印', 0, s * 0.14);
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

// ---------- 刀客秘传神通八角玄铁印章（书法古篆单字 + 寒铁切角框，彻底告别圆亮卡通图标！） ----------
const DIVINE_ART_CHOP = {
  drum: '鼓',
  scroll: '简',
  phoenix: '焰',
  wave: '涛',
  thunder: '雷',
  wine: '酒',
  wind: '风',
  fort: '垒',
  array: '阵',
};

export function drawDivineArtIcon(ctx, art, cx, cy, r = 24) {
  ctx.save();
  ctx.translate(cx, cy);
  const rar = RARITIES[art.rarity] || RARITIES.rare;
  const s = r * 2;
  const cut = Math.max(4, r * 0.44);
  const isAct = art.type === 'active';
  const accentCol =
    art.rarity === 'legendary'
      ? '#E8C684'
      : art.rarity === 'epic'
      ? '#D95842'
      : isAct
      ? '#C4251C'
      : '#7CC4B2';

  fillChamfer(ctx, -r, -r + 2, s, s, cut, 'rgba(4, 3, 3, 0.55)');
  const bgG = ctx.createLinearGradient(-r, -r, r, r);
  bgG.addColorStop(0, isAct ? '#381612' : '#1B2825');
  bgG.addColorStop(0.55, '#171310');
  bgG.addColorStop(1, '#0A0908');
  fillChamfer(ctx, -r, -r, s, s, cut, bgG);

  // 内层细框与隐约刀光斜纹
  strokeChamfer(ctx, -r + 0.5, -r + 0.5, s - 1, s - 1, cut, accentCol, 1.8);
  strokeChamfer(ctx, -r + 3, -r + 3, s - 6, s - 6, Math.max(2, cut - 2), 'rgba(234, 224, 200, 0.22)', 0.9);

  // 居中朱砂/暗金篆字印（刚劲有力，零卡通画感）
  const glyph = DIVINE_ART_CHOP[art.icon] || (art.name ? art.name[0] : '秘');
  const innerR = r * 0.62;
  if (isAct) {
    ctx.fillStyle = 'rgba(184, 35, 27, 0.36)';
    ctx.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);
  }
  ctx.font = `900 ${Math.round(r * 1.12)}px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, glyph, 0, 1, '#F5ECD8', 'rgba(8, 6, 5, 0.95)', 2.0);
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

// ---------- 战场实时掉落武器飘标（切角古宣玄铁签） ----------
export function drawLootTag(ctx, loot, sx, sy) {
  const rar = RARITIES[loot.rarity] || RARITIES.common;
  const alpha = Math.min(1, loot.timer / 0.45);
  ctx.save();
  ctx.globalAlpha = alpha;
  const tw = Math.max(60, loot.name.length * 12.5 + 18);
  fillChamfer(ctx, sx - tw / 2, sy - 9, tw, 22, 5, 'rgba(6, 5, 5, 0.48)');
  fillChamfer(ctx, sx - tw / 2, sy - 11, tw, 22, 5, '#191512');
  strokeChamfer(ctx, sx - tw / 2, sy - 11, tw, 22, 5, rar.color, 1.5);
  ctx.font = `800 11px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#EFE6D2';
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

// ---------- 刀客玄铁血条（斜切刃槽 + 菱形玄铁家徽，告别圆弧爱心泡泡！） ----------
export function drawBaseHpBar(ctx, x, y, w, h, hp, maxHp, isPlayer) {
  const cut = 5;
  ctx.save();
  fillChamfer(ctx, x + 1, y + 2.5, w, h, cut, 'rgba(4, 3, 3, 0.62)');
  fillChamfer(ctx, x, y, w, h, cut, isPlayer ? '#141210' : '#220E0D');

  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (ratio > 0) {
    const fw = Math.max(8, (w - 4) * ratio);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    if (isPlayer) {
      g.addColorStop(0, '#2B685E');
      g.addColorStop(0.55, '#4B9B8A');
      g.addColorStop(1, '#7CC4B2');
    } else {
      g.addColorStop(0, '#781410');
      g.addColorStop(0.6, '#C4251C');
      g.addColorStop(1, '#E04B34');
    }
    fillChamfer(ctx, x + 2, y + 2, Math.min(w - 4, fw), h - 4, Math.max(2, cut - 1.5), g);
    ctx.fillStyle = 'rgba(244, 234, 212, 0.2)';
    ctx.fillRect(x + cut, y + 2.5, Math.max(0, Math.min(w - 4, fw) - cut * 1.4), 1.6);
  }

  strokeChamfer(
    ctx,
    x + 0.5,
    y + 0.5,
    w - 1,
    h - 1,
    cut,
    isPlayer ? 'rgba(207, 162, 88, 0.8)' : 'rgba(224, 58, 40, 0.78)',
    1.35
  );

  // 左侧玄铁菱形家徽（替代可爱爱心圆章）
  ctx.save();
  ctx.translate(x + 2, y + h / 2);
  ctx.fillStyle = isPlayer ? '#181410' : '#2A0F0E';
  ctx.beginPath();
  ctx.moveTo(0, -10.5);
  ctx.lineTo(10.5, 0);
  ctx.lineTo(0, 10.5);
  ctx.lineTo(-10.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = isPlayer ? '#CFA258' : '#E03A28';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = isPlayer ? '#7CC4B2' : '#E03A28';
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.font = `800 11px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawCleanText(ctx, `${Math.ceil(hp)}/${maxHp}`, x + w / 2 + 5, y + h / 2 + 0.5, '#F5ECD8', 'rgba(6, 5, 4, 0.92)', 1.2);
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

// ---------- 「封神登场」硬派水墨刀客奥义切屏横幅 ----------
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

  // 黑墨血朱斜切刀痕横幅
  const bgG = ctx.createLinearGradient(0, y - 54, W, y + 54);
  bgG.addColorStop(0, '#0A0908');
  bgG.addColorStop(0.5, isPlayer ? '#2A1812' : '#4A100E');
  bgG.addColorStop(1, '#080706');
  ctx.fillStyle = bgG;
  ctx.beginPath();
  ctx.moveTo(0, y - 42);
  ctx.lineTo(W, y - 58);
  ctx.lineTo(W, y + 40);
  ctx.lineTo(0, y + 56);
  ctx.closePath();
  ctx.fill();

  drawInkSplatter(ctx, 130, y - 24, 34, 'rgba(196, 37, 28, 0.42)', 3);

  // 疾速冷铁刀痕线
  ctx.strokeStyle = isPlayer ? 'rgba(234, 224, 200, 0.22)' : 'rgba(224, 58, 40, 0.32)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const ly = y - 34 + i * 14;
    ctx.beginPath();
    ctx.moveTo(138 + i * 24, ly);
    ctx.lineTo(W - 8, ly - 10);
    ctx.stroke();
  }

  const accent = isPlayer ? '#CFA258' : '#E03A28';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, y - 42);
  ctx.lineTo(W, y - 58);
  ctx.moveTo(0, y + 56);
  ctx.lineTo(W, y + 40);
  ctx.stroke();

  drawHeroAvatar(ctx, banner.heroId, 84, y, 38);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 34px ${FONT_CALLI}`;
  strokeTextBold(ctx, banner.heroName, 140, y - 10, '#EFE6D2', 'rgba(10, 6, 5, 0.96)', 4);

  drawSealStamp(ctx, 282, y - 12, '绝学', 28);

  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.fillStyle = '#D8C7A4';
  ctx.fillText(`「${banner.quote}」`, 140, y + 22);
  ctx.restore();
}

// ---------- 刀客玄铁古宣弹窗底板（切角黑铁外匣 + 泛黄残宣内卷 + 朱砂落款） ----------
export function drawScrollModal(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 4, 4, 0.78)';
  ctx.fillRect(0, 0, W, 1400);

  // 深重投影
  fillChamfer(ctx, x - 4, y + 5, w + 8, h + 8, 13, 'rgba(0, 0, 0, 0.65)');

  // 锻造黑铁切角外匣
  const outerG = ctx.createLinearGradient(0, y - 4, 0, y + h + 4);
  outerG.addColorStop(0, '#241F1B');
  outerG.addColorStop(1, '#0E0C0A');
  fillChamfer(ctx, x - 4, y - 4, w + 8, h + 8, 12, outerG);
  strokeChamfer(ctx, x - 3.5, y - 3.5, w + 7, h + 7, 12, 'rgba(207, 162, 88, 0.68)', 1.5);

  // 古旧泛黄宣纸内卷
  const innerG = ctx.createLinearGradient(0, y, 0, y + h);
  innerG.addColorStop(0, '#EFE6D2');
  innerG.addColorStop(0.55, '#E4D7BC');
  innerG.addColorStop(1, '#D2C09D');
  fillChamfer(ctx, x, y, w, h, 9, innerG);

  // 纸面极淡墨渍肌理与内铁边
  const pat = _getPaperPattern(ctx);
  if (pat) {
    ctx.save();
    chamferRect(ctx, x, y, w, h, 9);
    ctx.clip();
    ctx.fillStyle = pat;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
  strokeChamfer(ctx, x + 3, y + 3, w - 6, h - 6, 7, 'rgba(92, 68, 38, 0.45)', 1.2);
  drawCornerFiligree(ctx, x, y, w, h, 10, 'rgba(138, 96, 42, 0.68)', 7);

  if (title) {
    const tw = Math.min(w - 58, Math.max(182, title.length * 24 + 58));
    const tx = x + (w - tw) / 2;
    const ty = y - 22;
    fillChamfer(ctx, tx + 2, ty + 4, tw, 40, 8, 'rgba(0, 0, 0, 0.52)');
    const tg = ctx.createLinearGradient(0, ty, 0, ty + 40);
    tg.addColorStop(0, '#241E19');
    tg.addColorStop(0.55, '#15120F');
    tg.addColorStop(1, '#0B0908');
    fillChamfer(ctx, tx, ty, tw, 40, 8, tg);
    strokeChamfer(ctx, tx + 0.5, ty + 0.5, tw - 1, 39, 8, '#CFA258', 1.7);
    // 匾额左朱砂小印与右铁菱饰
    drawSealStamp(ctx, tx + 18, ty + 20, '令', 16);
    ctx.fillStyle = '#CFA258';
    ctx.beginPath();
    ctx.moveTo(tx + tw - 16, ty + 15);
    ctx.lineTo(tx + tw - 11, ty + 20);
    ctx.lineTo(tx + tw - 16, ty + 25);
    ctx.lineTo(tx + tw - 21, ty + 20);
    ctx.closePath();
    ctx.fill();

    ctx.font = `900 21px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawCleanText(ctx, title, x + w / 2 + 4, ty + 20.5, '#F2E7CF', 'rgba(6, 5, 4, 0.88)', 1.4);
  }
  ctx.restore();
}

// ---------- 刀客锻铁战牌按钮（硬朗 45° 切角 + 冷铁扫光，兼容所有调用参数） ----------
export function drawWoodenButton(ctx, x, y, w, h, label, opts = {}) {
  const {
    bgTop = '#C89B54',
    bgBot = '#7D511C',
    border = '#4E3110',
    textColor = '#1E1106',
    fontSize = 20,
    disabled = false,
    sheenTime = 0,
    radius = 8,
  } = opts;
  const cut = Math.max(4, Math.min(9, radius * 0.72, h * 0.28));
  ctx.save();
  if (disabled) ctx.globalAlpha = 0.48;

  fillChamfer(ctx, x + 1, y + 3, w, h, cut, 'rgba(3, 2, 2, 0.48)');

  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  fillChamfer(ctx, x, y, w, h, cut, g);

  ctx.save();
  chamferRect(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, cut - 1));
  ctx.clip();
  const topHi = ctx.createLinearGradient(0, y, 0, y + h * 0.32);
  topHi.addColorStop(0, 'rgba(248, 240, 224, 0.16)');
  topHi.addColorStop(1, 'rgba(248, 240, 224, 0)');
  ctx.fillStyle = topHi;
  ctx.fillRect(x, y, w, h * 0.32);

  if (sheenTime > 0 && !disabled) {
    const cycle = (sheenTime * 0.5) % 2.8;
    if (cycle < 1.0) {
      const sx = x - 48 + cycle * (w + 96);
      const sg = ctx.createLinearGradient(sx - 20, y, sx + 20, y + h);
      sg.addColorStop(0, 'rgba(248, 242, 226, 0)');
      sg.addColorStop(0.5, 'rgba(248, 242, 226, 0.34)');
      sg.addColorStop(1, 'rgba(248, 242, 226, 0)');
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

  strokeChamfer(ctx, x + 0.5, y + 0.5, w - 1, h - 1, cut, border, 1.7);
  strokeChamfer(ctx, x + 2.5, y + 2.5, w - 5, h - 5, Math.max(1.5, cut - 2), 'rgba(244, 232, 204, 0.24)', 0.85);

  if (label) {
    ctx.font = `900 ${fontSize}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isLightText =
      textColor === '#FFFFFF' ||
      textColor === '#FFFDF5' ||
      textColor === '#FFF8DF' ||
      textColor === '#F5ECD8' ||
      textColor === '#EAE0C8' ||
      textColor === '#FFF5D0';
    drawCleanText(
      ctx,
      label,
      x + w / 2,
      y + h / 2 + 0.5,
      textColor,
      isLightText ? 'rgba(6, 5, 4, 0.88)' : 'rgba(255, 246, 224, 0.28)',
      isLightText ? 1.5 : 0.7
    );
  }
  ctx.restore();
}
