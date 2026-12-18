// Canvas 水墨绘制引擎与原创矢量美术（封神小将 · 无任何外部图片或字体文件）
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

// ---------- 基础图形 ----------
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

export function strokeTextBold(ctx, text, x, y, fill, stroke = '#2A1A10', lw = 3.5) {
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// ---------- 常用小图标 ----------
export function drawCoinIcon(ctx, cx, cy, r = 11) {
  ctx.save();
  const g = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#FFF2A6');
  g.addColorStop(0.6, '#F4BE37');
  g.addColorStop(1, '#B8720C');
  circle(ctx, cx, cy, r, g);
  circle(ctx, cx, cy, r * 0.72, '#E5A323');
  ctx.fillStyle = '#FFF5C4';
  ctx.fillRect(cx - r * 0.22, cy - r * 0.22, r * 0.44, r * 0.44);
  ctx.strokeStyle = '#7E4A06';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawPeachIcon(ctx, cx, cy, r = 16) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#3E9B4B';
  ctx.beginPath();
  ctx.ellipse(-r * 0.46, r * 0.44, r * 0.48, r * 0.23, -0.45, 0, TAU);
  ctx.ellipse(r * 0.46, r * 0.44, r * 0.48, r * 0.23, 0.45, 0, TAU);
  ctx.fill();
  const grad = ctx.createRadialGradient(-r * 0.22, -r * 0.25, r * 0.1, 0, 0, r);
  grad.addColorStop(0, '#FFF8E6');
  grad.addColorStop(0.52, '#FFA598');
  grad.addColorStop(1, '#D94954');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.92);
  ctx.bezierCurveTo(r * 0.94, -r * 0.44, r * 0.95, r * 0.72, 0, r * 0.85);
  ctx.bezierCurveTo(-r * 0.95, r * 0.72, -r * 0.94, -r * 0.44, 0, -r * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6E2A26';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function drawStaminaIcon(ctx, cx, cy, r = 11) {
  ctx.save();
  ctx.translate(cx, cy);
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#A6F4C0');
  g.addColorStop(1, '#267E50');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, r * 0.28, r * 0.65, 0, TAU);
  ctx.arc(0, -r * 0.42, r * 0.38, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#184A2F';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ECC86E';
  ctx.fillRect(-r * 0.32, -r * 0.15, r * 0.64, r * 0.16);
  ctx.restore();
}

export function drawGearIcon(ctx, cx, cy, r = 14) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#E0DCCE';
  ctx.strokeStyle = '#36322C';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  const teeth = 8;
  for (let i = 0; i < teeth * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.72;
    const a = (i * Math.PI) / teeth;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  circle(ctx, 0, 0, r * 0.36, '#6E685D');
  ctx.stroke();
  ctx.restore();
}

export function drawRecycleIcon(ctx, cx, cy, size = 18) {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  fillRR(ctx, -s * 0.65, -s * 0.35, s * 1.3, s * 1.15, 2, '#6A3B14');
  fillRR(ctx, -s * 0.8, -s * 0.6, s * 1.6, s * 0.25, 2, '#4E2A0C');
  fillRR(ctx, -s * 0.3, -s * 0.84, s * 0.6, s * 0.24, 2, '#4E2A0C');
  ctx.strokeStyle = '#FFE499';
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
  ctx.lineWidth = size * 0.16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, 0);
  ctx.lineTo(size * 0.12, 0);
  ctx.stroke();
  ctx.strokeStyle = '#C98E50';
  ctx.lineWidth = size * 0.1;
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, 0);
  ctx.lineTo(size * 0.12, 0);
  ctx.stroke();
  ctx.strokeStyle = '#5B371B';
  ctx.lineWidth = size * 0.08;
  ctx.beginPath();
  ctx.arc(-size * 0.44, 0, size * 0.11, -Math.PI / 2, Math.PI / 2, true);
  ctx.stroke();
  const bladeGrad = ctx.createLinearGradient(size * 0.08, -size * 0.22, size * 0.46, size * 0.22);
  bladeGrad.addColorStop(0, '#DCE3E8');
  bladeGrad.addColorStop(1, '#8D98A1');
  ctx.fillStyle = bladeGrad;
  ctx.strokeStyle = '#2B3136';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(size * 0.08, -size * 0.23);
  ctx.lineTo(size * 0.34, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.55, 0, size * 0.34, size * 0.2);
  ctx.lineTo(size * 0.08, size * 0.23);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.fillRect(size * 0.14, -size * 0.13, size * 0.18, size * 0.07);
  ctx.restore();
}

export function drawCampfire(ctx, cx, cy, size = 34, t = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  // 暖光火晕
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.58);
  glow.addColorStop(0, 'rgba(255, 196, 82, 0.42)');
  glow.addColorStop(1, 'rgba(255, 140, 42, 0)');
  circle(ctx, 0, 0, size * 0.58, glow);

  // 石围灶底与交叉柴木
  ellipse(ctx, 0, size * 0.26, size * 0.38, size * 0.13, 'rgba(72, 46, 28, 0.38)');
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4A2811';
  ctx.lineWidth = size * 0.17;
  ctx.beginPath();
  ctx.moveTo(-size * 0.36, size * 0.28);
  ctx.lineTo(size * 0.36, size * 0.08);
  ctx.moveTo(size * 0.36, size * 0.28);
  ctx.lineTo(-size * 0.36, size * 0.08);
  ctx.stroke();
  ctx.strokeStyle = '#8F5328';
  ctx.lineWidth = size * 0.1;
  ctx.stroke();

  // 三层摇曳火焰
  const sway = Math.sin(t * 8.5) * 2.4;
  const sway2 = Math.cos(t * 11) * 1.8;
  ctx.fillStyle = '#D93B1E';
  ctx.beginPath();
  ctx.moveTo(-size * 0.33, size * 0.17);
  ctx.bezierCurveTo(-size * 0.38, -size * 0.14, -size * 0.14, -size * 0.34, sway, -size * 0.5);
  ctx.bezierCurveTo(size * 0.18, -size * 0.34, size * 0.38, -size * 0.14, size * 0.33, size * 0.17);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FF9326';
  ctx.beginPath();
  ctx.moveTo(-size * 0.22, size * 0.16);
  ctx.quadraticCurveTo(-size * 0.24, -size * 0.12, sway2, -size * 0.35);
  ctx.quadraticCurveTo(size * 0.24, -size * 0.12, size * 0.22, size * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFF08A';
  ctx.beginPath();
  ctx.moveTo(-size * 0.12, size * 0.14);
  ctx.quadraticCurveTo(-size * 0.13, -size * 0.04, sway * 0.4, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.13, -size * 0.04, size * 0.12, size * 0.14);
  ctx.closePath();
  ctx.fill();

  // 火星点点
  circle(ctx, sway * 1.2, -size * 0.56 - ((t * 18) % 6), 1.6, '#FFD24C');
  circle(ctx, -size * 0.18 + sway2, -size * 0.44 - ((t * 14 + 3) % 6), 1.2, '#FF8C32');
  ctx.restore();
}

// ---------- 水墨山水背景（青绿宣纸质感 + 远山云雾） ----------
function drawInkMountainLayer(ctx, yBase, peaks, topColor, botColor, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const minY = Math.min(yBase, ...peaks.map((p) => p[1])) - 20;
  const g = ctx.createLinearGradient(0, minY, 0, yBase + 160);
  g.addColorStop(0, topColor);
  g.addColorStop(0.68, botColor);
  g.addColorStop(1, 'rgba(235, 237, 217, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, yBase + 220);
  ctx.lineTo(0, yBase);
  for (let i = 0; i < peaks.length; i++) {
    const [px, py] = peaks[i];
    const prev = i === 0 ? [0, yBase] : peaks[i - 1];
    const cx = (prev[0] + px) / 2;
    ctx.quadraticCurveTo(cx, Math.min(prev[1], py) - 20, px, py);
  }
  ctx.lineTo(W, yBase + 220);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawInkCloud(ctx, x, y, s = 1, alpha = 0.34) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(x, y - 16 * s, x, y + 16 * s);
  g.addColorStop(0, '#FCFDF6');
  g.addColorStop(1, 'rgba(232, 238, 222, 0.25)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, 48 * s, 13 * s, 0, 0, TAU);
  ctx.ellipse(x - 26 * s, y + 4 * s, 30 * s, 10 * s, 0, 0, TAU);
  ctx.ellipse(x + 28 * s, y + 4 * s, 32 * s, 9 * s, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawPaperGrain(ctx, H) {
  // 宣纸细微纤维纹理（纯确定性几何点，零外部贴图）
  ctx.save();
  ctx.fillStyle = 'rgba(110, 104, 86, 0.045)';
  for (let i = 0; i < 42; i++) {
    const px = ((i * 97 + 23) % 468) + 6;
    const py = ((i * 173 + 41) % Math.max(200, Math.floor(H - 20))) + 10;
    ctx.fillRect(px, py, (i % 3) + 1.5, 1.2);
  }
  ctx.restore();
}

export function drawBattlefieldBg(ctx, H, t = 0) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#D4DFC8');
  bg.addColorStop(0.24, '#E6ECDA');
  bg.addColorStop(0.5, '#EEF0DF');
  bg.addColorStop(0.76, '#E6EBDA');
  bg.addColorStop(1, '#D2DDC5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawPaperGrain(ctx, H);

  // 远山层叠（淡青墨渲染，留白中路突出黑红书法墨兵）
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
    '#8FA592',
    '#C4D3BF',
    0.3
  );
  drawInkMountainLayer(
    ctx,
    H * 0.62,
    [
      [62, H * 0.54],
      [130, H * 0.6],
      [240, H * 0.63],
      [368, H * 0.55],
      [442, H * 0.59],
      [W, H * 0.53],
    ],
    '#8FA391',
    '#CBD7C5',
    0.26
  );

  // 淡墨云带
  const drift = Math.sin(t * 0.28) * 16;
  drawInkCloud(ctx, 76 + drift, H * 0.29, 0.95, 0.38);
  drawInkCloud(ctx, W - 78 - drift, H * 0.4, 1.05, 0.35);
  drawInkCloud(ctx, 90 - drift * 0.7, H * 0.58, 0.9, 0.34);
  drawInkCloud(ctx, W - 72 + drift * 0.6, H * 0.69, 0.95, 0.32);
}

export function drawHomeLandscape(ctx, H, t = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#CBD7BE');
  sky.addColorStop(0.32, '#E5EBD6');
  sky.addColorStop(0.62, '#E6D9BE');
  sky.addColorStop(1, '#C2AA84');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  drawPaperGrain(ctx, H);

  // 三重水墨群峰
  drawInkMountainLayer(
    ctx,
    H * 0.36,
    [
      [84, H * 0.25],
      [176, H * 0.33],
      [288, H * 0.22],
      [386, H * 0.3],
      [W, H * 0.25],
    ],
    '#7F9483',
    '#BBC8B5',
    0.55
  );
  drawInkMountainLayer(
    ctx,
    H * 0.44,
    [
      [70, H * 0.35],
      [188, H * 0.43],
      [318, H * 0.33],
      [424, H * 0.4],
      [W, H * 0.35],
    ],
    '#6B8071',
    '#A8B8A2',
    0.6
  );

  // 山间流云
  const drift = Math.sin(t * 0.34) * 18;
  drawInkCloud(ctx, 118 + drift, H * 0.24, 1.25, 0.48);
  drawInkCloud(ctx, 368 - drift, H * 0.2, 1.1, 0.42);
  drawInkCloud(ctx, 240 + drift * 0.5, H * 0.38, 1.35, 0.34);

  // 蜿蜒江水（柔和水墨渐变与微光波纹）
  ctx.save();
  const riverGrad = ctx.createLinearGradient(0, H * 0.5, 0, H);
  riverGrad.addColorStop(0, '#AFC0B0');
  riverGrad.addColorStop(0.45, '#C3B699');
  riverGrad.addColorStop(1, '#AB916B');
  ctx.fillStyle = riverGrad;
  ctx.fillRect(0, H * 0.51, W, H * 0.49);

  ctx.strokeStyle = 'rgba(255, 250, 232, 0.38)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const wy = H * 0.56 + i * 28;
    const wx = 150 + ((i * 37) % 80) + Math.sin(t * 1.1 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 50, wy - 3.5, wx + 108, wy);
    ctx.stroke();
  }
  ctx.restore();

  // 左侧水墨峭壁（带岩面皴染层次）
  ctx.save();
  const cliffG = ctx.createLinearGradient(0, H * 0.34, 185, H * 0.68);
  cliffG.addColorStop(0, '#CBB38E');
  cliffG.addColorStop(0.55, '#AC906B');
  cliffG.addColorStop(1, '#846B4C');
  ctx.fillStyle = cliffG;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.35);
  ctx.lineTo(136, H * 0.38);
  ctx.lineTo(172, H * 0.45);
  ctx.lineTo(154, H * 0.6);
  ctx.lineTo(192, H * 0.66);
  ctx.lineTo(0, H * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(72, 54, 36, 0.58)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 崖顶明面与墨皴笔触
  ctx.fillStyle = 'rgba(232, 218, 188, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.35);
  ctx.lineTo(136, H * 0.38);
  ctx.lineTo(156, H * 0.43);
  ctx.lineTo(0, H * 0.43);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(65, 48, 32, 0.3)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(28, H * 0.48);
  ctx.lineTo(92, H * 0.53);
  ctx.moveTo(52, H * 0.58);
  ctx.lineTo(126, H * 0.61);
  ctx.stroke();
  ctx.restore();

  // 右侧沙洲岩岸
  ctx.save();
  const bankG = ctx.createLinearGradient(270, H * 0.52, W, H * 0.72);
  bankG.addColorStop(0, '#D4BF98');
  bankG.addColorStop(1, '#9E835C');
  ctx.fillStyle = bankG;
  ctx.beginPath();
  ctx.moveTo(W, H * 0.53);
  ctx.lineTo(290, H * 0.56);
  ctx.lineTo(268, H * 0.65);
  ctx.lineTo(W, H * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(76, 58, 38, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

export function drawMatchmakingBg(ctx, H, t = 0) {
  ctx.fillStyle = C.skyTeal;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.warmTerracotta;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.31);
  ctx.lineTo(W, H * 0.63);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 245, 215, 0.85)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-20, H * 0.3);
  ctx.lineTo(W + 20, H * 0.64);
  ctx.stroke();

  const cx = W / 2;
  const cy = H * 0.47;
  const pulse = 1 + Math.sin(t * 7) * 0.05;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 82);
  g.addColorStop(0, '#FFF8D0');
  g.addColorStop(0.55, '#F5A623');
  g.addColorStop(0.85, 'rgba(220, 65, 25, 0.72)');
  g.addColorStop(1, 'rgba(220, 65, 25, 0)');
  circle(ctx, 0, 0, 82, g);
  ctx.save();
  ctx.rotate(-0.62);
  drawWeaponArt(ctx, 'huojianqiang', 0, 0, 96);
  ctx.restore();
  ctx.save();
  ctx.rotate(0.62);
  drawWeaponArt(ctx, 'dashenbian', 0, 0, 92);
  ctx.restore();
  ctx.restore();

  ctx.save();
  ctx.font = `900 36px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, '匹配成功', cx, cy + 56, '#FFF7D6', '#5A220D', 6);
  ctx.restore();
}

// ---------- 首页祥云段位徽章 & 卷轴开始按钮 ----------
export function drawRankCrest(ctx, cx, cy, rank, stars) {
  ctx.save();
  ctx.translate(cx, cy);
  // 祥云衬底
  ctx.fillStyle = 'rgba(250, 245, 226, 0.88)';
  ctx.strokeStyle = '#6E5233';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-66, 4, 24, 13, 0, 0, TAU);
  ctx.ellipse(66, 4, 24, 13, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  // 段位锦匾
  const g = ctx.createLinearGradient(0, -20, 0, 20);
  g.addColorStop(0, rank.accent || '#FFE08A');
  g.addColorStop(0.55, rank.color);
  g.addColorStop(1, '#2D1D10');
  fillRR(ctx, -84, -20, 168, 40, 18, g);
  strokeRR(ctx, -84, -20, 168, 40, 18, '#FFF2C0', 2.4);

  ctx.font = `900 22px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, rank.name, 0, 1, '#FFF9DF', '#2E1A08', 3.6);

  // 星级徽标
  drawStar(ctx, -24, 38, 13, 6, 5);
  ctx.fillStyle = '#F7C948';
  ctx.fill();
  ctx.strokeStyle = '#7A4608';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.font = `900 20px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  strokeTextBold(ctx, `x${stars}`, -5, 39, '#FFF5C2', '#522C08', 3.8);
  ctx.restore();
}

export function drawCloudScrollButton(ctx, x, y, w, h, label, opts = {}) {
  const { bgTop = '#F9D874', bgBot = '#D98E1E', fontSize = 28 } = opts;
  ctx.save();
  // 左右卷轴木柄与祥云端盖
  const capW = 14;
  fillRR(ctx, x - capW + 3, y - 4, capW, h + 8, 6, '#6E3C19');
  strokeRR(ctx, x - capW + 3, y - 4, capW, h + 8, 6, '#3B1E08', 2);
  fillRR(ctx, x + w - 3, y - 4, capW, h + 8, 6, '#6E3C19');
  strokeRR(ctx, x + w - 3, y - 4, capW, h + 8, 6, '#3B1E08', 2);
  // 金扣饰环
  fillRR(ctx, x - capW + 5, y + 6, capW - 4, 8, 2, '#F7C948');
  fillRR(ctx, x - capW + 5, y + h - 14, capW - 4, 8, 2, '#F7C948');
  fillRR(ctx, x + w - 1, y + 6, capW - 4, 8, 2, '#F7C948');
  fillRR(ctx, x + w - 1, y + h - 14, capW - 4, 8, 2, '#F7C948');

  drawWoodenButton(ctx, x, y, w, h, label, { bgTop, bgBot, fontSize, border: '#4F290C' });

  // 内框金丝边
  strokeRR(ctx, x + 5, y + 5, w - 10, h - 10, 8, 'rgba(255, 248, 210, 0.55)', 1.3);
  ctx.restore();
}

// ---------- 12 位封神武将原创头像 ----------
export function drawHeroAvatar(ctx, heroId, cx, cy, r = 24) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  ctx.save();
  ctx.translate(cx, cy);
  const bgG = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
  bgG.addColorStop(0, '#FFFDF5');
  bgG.addColorStop(1, '#E8DFC5');
  circle(ctx, 0, 0, r, bgG);
  ctx.strokeStyle = hero.color;
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.stroke();

  // 战甲肩领
  ctx.fillStyle = hero.color;
  ctx.beginPath();
  ctx.arc(0, r * 0.9, r * 0.66, Math.PI * 1.15, Math.PI * 1.85);
  ctx.fill();

  // 脸庞
  circle(ctx, 0, r * 0.06, r * 0.54, '#FFE2C2');
  ctx.strokeStyle = '#3B281E';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 剑眉与神目
  ctx.strokeStyle = '#231914';
  ctx.lineWidth = Math.max(1.2, r * 0.07);
  ctx.beginPath();
  ctx.moveTo(-r * 0.32, -r * 0.06);
  ctx.lineTo(-r * 0.1, -r * 0.02);
  ctx.moveTo(r * 0.32, -r * 0.06);
  ctx.lineTo(r * 0.1, -r * 0.02);
  ctx.stroke();
  circle(ctx, -r * 0.2, r * 0.08, r * 0.075, '#231914');
  circle(ctx, r * 0.2, r * 0.08, r * 0.075, '#231914');
  ctx.beginPath();
  ctx.arc(0, r * 0.26, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  if (heroId === 'nezha') {
    circle(ctx, -r * 0.44, -r * 0.42, r * 0.22, '#1E1A18');
    circle(ctx, r * 0.44, -r * 0.42, r * 0.22, '#1E1A18');
    ctx.strokeStyle = '#D93A2B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-r * 0.44, -r * 0.42, r * 0.22, 0, TAU);
    ctx.arc(r * 0.44, -r * 0.42, r * 0.22, 0, TAU);
    ctx.stroke();
    circle(ctx, 0, -r * 0.13, r * 0.075, '#D93A2B');
  } else if (heroId === 'yangjian') {
    fillRR(ctx, -r * 0.36, -r * 0.65, r * 0.72, r * 0.34, 4, '#C8D8E4');
    strokeRR(ctx, -r * 0.36, -r * 0.65, r * 0.72, r * 0.34, 4, '#2B5B73', 1.4);
    ellipse(ctx, 0, -r * 0.14, r * 0.06, r * 0.13, '#3CA6D6');
  } else if (heroId === 'leizhenzi') {
    ctx.fillStyle = '#3B64C8';
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, 0);
    ctx.lineTo(-r * 0.96, -r * 0.48);
    ctx.lineTo(-r * 0.68, r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.5, 0);
    ctx.lineTo(r * 0.96, -r * 0.48);
    ctx.lineTo(r * 0.68, r * 0.2);
    ctx.closePath();
    ctx.fill();
    fillRR(ctx, -r * 0.35, -r * 0.58, r * 0.7, r * 0.22, 3, '#E8C547');
  } else if (heroId === 'tuxingsun') {
    fillRR(ctx, -r * 0.54, -r * 0.48, r * 1.08, r * 0.26, 5, '#A86E2D');
    circle(ctx, r * 0.48, -r * 0.36, r * 0.14, '#C68B46');
  } else if (heroId === 'huangtianhua') {
    fillRR(ctx, -r * 0.46, -r * 0.6, r * 0.92, r * 0.32, 6, '#E3A72F');
    circle(ctx, 0, -r * 0.68, r * 0.16, '#D93A2B');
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
    fillRR(ctx, -r * 0.5, -r * 0.46, r * 1.0, r * 0.2, 4, '#E3A72F');
    circle(ctx, 0, -r * 0.56, r * 0.18, '#231D1A');
  } else if (heroId === 'muzha') {
    fillRR(ctx, -r * 0.5, -r * 0.46, r * 1.0, r * 0.2, 4, '#348A58');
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
    ctx.strokeStyle = '#D9A738';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, -r * 0.62);
    ctx.lineTo(r * 0.36, -r * 0.62);
    ctx.stroke();
  }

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

// ---------- 神通法术圆形勋章图标 ----------
export function drawDivineArtIcon(ctx, art, cx, cy, r = 24) {
  ctx.save();
  ctx.translate(cx, cy);
  const rar = RARITIES[art.rarity] || RARITIES.rare;
  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#FFFDF5');
  g.addColorStop(0.55, rar.bg);
  g.addColorStop(1, rar.color);
  circle(ctx, 0, 0, r, g);
  ctx.strokeStyle = rar.border;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.7)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, r - 2.6, 0, TAU);
  ctx.stroke();

  const icon = art.icon;
  if (icon === 'drum') {
    ellipse(ctx, 0, 2, r * 0.56, r * 0.44, '#B82E22');
    ellipse(ctx, 0, -r * 0.08, r * 0.46, r * 0.28, '#FFF2CE');
    ctx.strokeStyle = '#5C1E12';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, -r * 0.48);
    ctx.lineTo(r * 0.08, -r * 0.08);
    ctx.moveTo(r * 0.52, -r * 0.48);
    ctx.lineTo(-r * 0.08, -r * 0.08);
    ctx.stroke();
  } else if (icon === 'scroll') {
    fillRR(ctx, -r * 0.56, -r * 0.28, r * 1.12, r * 0.56, 4, '#E8C072');
    strokeRR(ctx, -r * 0.56, -r * 0.28, r * 1.12, r * 0.56, 4, '#5E3812', 1.6);
    fillRR(ctx, -r * 0.68, -r * 0.36, r * 0.16, r * 0.72, 3, '#7E4218');
    fillRR(ctx, r * 0.52, -r * 0.36, r * 0.16, r * 0.72, 3, '#7E4218');
    ctx.strokeStyle = '#8F5B24';
    ctx.lineWidth = 1.2;
    for (const dx of [-r * 0.28, 0, r * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(dx, -r * 0.22);
      ctx.lineTo(dx, r * 0.22);
      ctx.stroke();
    }
  } else if (icon === 'phoenix') {
    ctx.fillStyle = '#D93220';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.64);
    ctx.quadraticCurveTo(r * 0.72, -r * 0.2, r * 0.48, r * 0.44);
    ctx.lineTo(0, r * 0.14);
    ctx.lineTo(-r * 0.48, r * 0.44);
    ctx.quadraticCurveTo(-r * 0.72, -r * 0.2, 0, -r * 0.64);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, -r * 0.14, r * 0.22, '#FFE066');
  } else if (icon === 'wave') {
    ctx.strokeStyle = '#1E72B8';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.48, Math.PI, TAU * 0.86);
    ctx.stroke();
    ctx.strokeStyle = '#A8ECFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.26, Math.PI * 0.8, TAU * 0.75);
    ctx.stroke();
  } else if (icon === 'thunder') {
    ctx.fillStyle = '#FFE047';
    ctx.strokeStyle = '#4B2B85';
    ctx.lineWidth = 1.6;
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
    strokeRR(ctx, -r * 0.4, -r * 0.18, r * 0.8, r * 0.72, r * 0.3, '#5A2210', 1.6);
    fillRR(ctx, -r * 0.22, -r * 0.54, r * 0.44, r * 0.36, 3, '#ECD09A');
    fillRR(ctx, -r * 0.32, r * 0.04, r * 0.64, r * 0.22, 3, '#FFF2C6');
  } else if (icon === 'wind') {
    ctx.strokeStyle = '#248A54';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dy of [-r * 0.28, 0, r * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, dy);
      ctx.quadraticCurveTo(0, dy - r * 0.18, r * 0.48, dy);
      ctx.stroke();
    }
  } else if (icon === 'fort') {
    fillRR(ctx, -r * 0.5, -r * 0.35, r * 1.0, r * 0.8, 4, '#6A7682');
    strokeRR(ctx, -r * 0.5, -r * 0.35, r * 1.0, r * 0.8, 4, '#2E353B', 1.6);
    fillRR(ctx, -r * 0.18, r * 0.05, r * 0.36, r * 0.4, 3, '#3D2719');
  } else if (icon === 'array') {
    ctx.strokeStyle = '#733EC2';
    ctx.lineWidth = 2;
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
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- 首页对峙水墨书法小将（带喊话气泡） ----------
export function drawHomeBanterHero(ctx, heroId, char, x, y, facing, t, speech) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  const bob = Math.sin(t * 4.2 + (facing > 0 ? 0 : 1.8)) * 4;
  ctx.save();
  ctx.translate(x, y + bob);

  ellipse(ctx, 0, 34 - bob, 34, 9, 'rgba(30,26,22,0.22)');

  ctx.strokeStyle = '#1E1A18';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  const step = Math.sin(t * 5) * 4;
  ctx.beginPath();
  ctx.moveTo(-10, 14);
  ctx.lineTo(-14 - step * 0.4, 31);
  ctx.moveTo(10, 14);
  ctx.lineTo(14 + step * 0.4, 31);
  ctx.stroke();

  ctx.font = `900 58px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, char, 0, 0, '#1B1815', '#F4EED9', 4.5);

  if (heroId === 'nezha') {
    circle(ctx, -16, -32, 8, '#1E1A18');
    circle(ctx, 16, -32, 8, '#1E1A18');
    ctx.strokeStyle = '#D93A2B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-24, -22);
    ctx.quadraticCurveTo(0, -36, 24, -22);
    ctx.stroke();
  } else {
    fillRR(ctx, -18, -38, 36, 12, 4, hero.color);
    circle(ctx, 0, -42, 7, '#F5C445');
  }

  ctx.save();
  ctx.translate(facing * 30, -6);
  ctx.rotate(facing * (0.28 + Math.sin(t * 5.2) * 0.16));
  drawWeaponArt(ctx, hero.signatureWeapon, 0, 0, 68);
  ctx.restore();

  if (speech) {
    const bx = facing * 66;
    const by = -62;
    const bw = Math.max(112, speech.length * 16 + 24);
    fillRR(ctx, bx - bw / 2, by - 18, bw, 36, 16, '#FFFDF7');
    strokeRR(ctx, bx - bw / 2, by - 18, bw, 36, 16, '#3A2E24', 2);
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.moveTo(bx - facing * 12, by + 16);
    ctx.lineTo(bx - facing * 26, by + 27);
    ctx.lineTo(bx + facing * 4, by + 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3A2E24';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#2B221B';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(speech, bx, by);
  }
  ctx.restore();
}

// ---------- 战场单位绘制（清晰书法墨兵 + 高阶光环 + 全身封神武将 + 精绘白马巡逻主将） ----------
export function drawTroopUnit(ctx, u, sx, sy, t = 0) {
  const isPlayer = u.side === 'player';
  const mainInk = isPlayer ? C.playerInk : C.enemyInk;
  const tier = Math.max(1, Math.min(5, u.level || 1));
  const bob = Math.abs(Math.sin(u.walkPhase)) * 3.0;
  const scale = 1 + (tier - 1) * 0.055;

  ctx.save();
  ctx.translate(sx, sy);

  // 柔和脚底墨影
  ellipse(ctx, 0, 10, 10 * scale, 3.6 * scale, 'rgba(30, 26, 22, 0.22)');

  ctx.translate(0, -bob);
  ctx.scale(scale, scale);

  // 高阶兵种（卓越蓝 / 史诗紫 / 传说金）专属脚底光环
  if (tier >= 3) {
    const auraColors = {
      3: ['rgba(42, 126, 200, 0.45)', '#2A7EC8'],
      4: ['rgba(148, 68, 198, 0.52)', '#9B48D4'],
      5: ['rgba(235, 152, 24, 0.58)', '#E89B1E'],
    };
    const [fillA, strokeA] = auraColors[tier];
    circle(ctx, 0, 1, 14, fillA);
    ctx.strokeStyle = strokeA;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 1, 14, 0, TAU);
    ctx.stroke();
  }

  // 战鼓强化 / 减速 / 灼烧状态环
  if (u.buffTimer > 0) circle(ctx, 0, 1, 15, 'rgba(245, 196, 69, 0.36)');
  if (u.slowTimer > 0) circle(ctx, 0, 3, 13, 'rgba(80, 180, 240, 0.34)');
  if (u.burnTimer > 0) circle(ctx, 0, 1, 13, 'rgba(240, 82, 34, 0.34)');

  // 清晰干练的毛笔书法字（去掉易混淆的多余火柴棍，让 盾/刀/弓/刺 一目了然）
  const swingTilt = u.swingAnim > 0 ? Math.sin(u.swingAnim * Math.PI) * (isPlayer ? -0.18 : 0.18) : 0;
  ctx.rotate(swingTilt);
  ctx.font = `900 ${u.troopId === 'shield' ? 21 : 19}px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fillCol = u.hitFlash > 0.3 ? '#FFFFFF' : mainInk;
  const strokeCol = tier >= 4 ? '#FFF2D6' : '#F6F4E6';
  strokeTextBold(ctx, u.char, 0, 0, fillCol, strokeCol, 3.0);

  if (u.stunTimer > 0) {
    ctx.fillStyle = '#F7C948';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillText('★', Math.sin(t * 9) * 6, -15);
  }
  ctx.restore();
}

export function drawBattleHero(ctx, u, sx, sy, t = 0) {
  const isPlayer = u.side === 'player';
  const bob = Math.sin(u.walkPhase * 1.1 + t * 4) * 2.8;
  const swing = u.swingAnim > 0 ? Math.sin(u.swingAnim * Math.PI) * 0.5 : 0;

  ctx.save();
  ctx.translate(sx, sy);

  // 祥云金环法阵
  const auraGrad = ctx.createRadialGradient(0, 10, 4, 0, 10, 34);
  auraGrad.addColorStop(0, isPlayer ? 'rgba(255, 214, 96, 0.78)' : 'rgba(230, 86, 178, 0.68)');
  auraGrad.addColorStop(0.65, isPlayer ? 'rgba(245, 168, 36, 0.28)' : 'rgba(195, 52, 128, 0.24)');
  auraGrad.addColorStop(1, 'rgba(255, 214, 96, 0)');
  ellipse(ctx, 0, 12, 32, 13, auraGrad);
  ctx.strokeStyle = isPlayer ? 'rgba(235, 168, 32, 0.75)' : 'rgba(214, 66, 136, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 12, 24, 9, 0, 0, TAU);
  ctx.stroke();

  ctx.translate(0, -bob);

  if (u.shieldHp > 0) {
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.92)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -2, 28, 0, TAU);
    ctx.stroke();
  }

  // 飘逸仙袍与披风
  const cloakWave = Math.sin(t * 7 + u.id) * 3;
  ctx.fillStyle = u.color;
  ctx.strokeStyle = '#2B1D14';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-15 - cloakWave * 0.4, 14);
  ctx.quadraticCurveTo(-16, 0, -9, -5);
  ctx.lineTo(9, -5);
  ctx.quadraticCurveTo(16, 0, 15 + cloakWave * 0.4, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 金腰带
  fillRR(ctx, -10, 3, 20, 4, 2, u.accent || '#F7C948');

  // 封神武将头像
  drawHeroAvatar(ctx, u.heroId, 0, -10, 15);

  // 挥舞专属神兵
  ctx.save();
  ctx.translate(18, -3);
  ctx.rotate(swing + (isPlayer ? -0.35 : 0.35));
  drawWeaponArt(ctx, u.weaponId, 0, 0, 42);
  ctx.restore();

  // 金边毛笔名牌
  ctx.font = `900 14px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(
    ctx,
    u.name,
    0,
    -32,
    isPlayer ? '#FFF4B8' : '#FFD4E8',
    isPlayer ? '#5C2B0C' : '#661133',
    3.6
  );

  // 精巧血条
  const bw = 42;
  const ratio = Math.max(0, Math.min(1, u.hp / u.maxHp));
  fillRR(ctx, -bw / 2, 17, bw, 5, 2.5, 'rgba(20, 16, 12, 0.72)');
  fillRR(ctx, -bw / 2 + 1, 18, (bw - 2) * ratio, 3, 1.5, isPlayer ? '#4AD66D' : '#FF5A52');

  ctx.restore();
}

export function drawCommander(ctx, side, sx, sy, dir, phase, speech) {
  const isPlayer = side === 'player';
  const hop = Math.abs(Math.sin(phase)) * 2.5;
  const gallop = Math.sin(phase * 1.4) * 4;
  ctx.save();
  ctx.translate(sx, sy);

  // 马影
  ellipse(ctx, 0, 14, 18, 4.5, 'rgba(30, 24, 18, 0.22)');

  ctx.translate(0, -hop);
  ctx.save();
  ctx.scale(dir >= 0 ? 1 : -1, 1);

  // 疾驰白马：四蹄 + 马尾 + 躯干 + 拱颈马首
  ctx.strokeStyle = '#3A322C';
  ctx.lineWidth = 2.4;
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

  // 马尾
  ctx.strokeStyle = '#C9C0B0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, 2);
  ctx.quadraticCurveTo(-22, 4, -21, 11);
  ctx.stroke();

  // 马身与鞍垫
  ellipse(ctx, 0, 3, 14, 7.5, '#FAF7EE');
  ctx.strokeStyle = '#3A322C';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  fillRR(ctx, -6, -3, 11, 7, 3, isPlayer ? '#C9382B' : '#3E4652');

  // 拱颈马首
  ctx.fillStyle = '#FAF7EE';
  ctx.beginPath();
  ctx.moveTo(8, 1);
  ctx.quadraticCurveTo(13, -8, 18, -8);
  ctx.lineTo(22, -4);
  ctx.lineTo(17, 1);
  ctx.lineTo(11, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  circle(ctx, 17.5, -5.5, 1.1, '#231914');

  // 马上封神主将（战袍 + 盔缨 + 帅旗）
  ctx.fillStyle = isPlayer ? '#D99B26' : '#B83428';
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.lineTo(-4, -14);
  ctx.lineTo(5, -14);
  ctx.lineTo(6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  circle(ctx, 0.5, -18, 5.5, '#FFE0BE');
  ctx.stroke();
  fillRR(ctx, -5, -24, 11, 4.5, 2, isPlayer ? '#C93A2B' : '#3E2B26');

  // 飘扬帅旗
  ctx.strokeStyle = '#52341A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.lineTo(-8, -32);
  ctx.stroke();
  ctx.fillStyle = isPlayer ? '#FFF7DF' : '#FCE0E0';
  ctx.strokeStyle = isPlayer ? '#B86A14' : '#A62420';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-8, -31);
  ctx.lineTo(-22, -27 + Math.sin(phase) * 1.5);
  ctx.lineTo(-8, -21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (speech) {
    const bw = Math.max(82, speech.length * 12 + 16);
    fillRR(ctx, -bw / 2, -48, bw, 21, 7, '#FFFBF0');
    strokeRR(ctx, -bw / 2, -48, bw, 21, 7, '#4A3623', 1.4);
    ctx.fillStyle = '#2B1F16';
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
  const tw = Math.max(58, loot.name.length * 13 + 16);
  fillRR(ctx, sx - tw / 2, sy - 11, tw, 22, 11, rar.bg);
  strokeRR(ctx, sx - tw / 2, sy - 11, tw, 22, 11, rar.border, 1.8);
  ctx.font = `800 11px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = rar.text;
  ctx.fillText(loot.name, sx, sy + 0.5);
  ctx.restore();
}

// ---------- 7×4 可扩张石砖城墙阵地（砌砖城墙 + 统一2×1封神神坛 + 单一高对比品质标） ----------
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

  // 1. 拖铁锹时绘制 7×4 淡灰网格与四向正交可扩建绿框格
  if (draggingItem && draggingItem.kind === 'shovel' && isPlayer) {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (grid[r][c].unlocked) continue;
        const cx = x0 + c * cellW;
        const cy = y0 + r * cellH;
        const canExp = expandSet.has(`${r},${c}`);
        ctx.fillStyle = canExp ? C.expandGreen : 'rgba(175, 182, 166, 0.22)';
        ctx.fillRect(cx + 1, cy + 1, cellW - 2, cellH - 2);
        ctx.strokeStyle = canExp ? C.expandStroke : 'rgba(115, 122, 110, 0.32)';
        ctx.lineWidth = canExp ? 2.2 : 1;
        ctx.strokeRect(cx + 1, cy + 1, cellW - 2, cellH - 2);
      }
    }
  }

  // 2. 分块青石砖城墙外框（仅沿已解锁多联骨牌外围绘制厚重砖墙与砖缝）
  const wallT = 6;
  ctx.save();
  // 墙基投影
  ctx.fillStyle = 'rgba(32, 28, 26, 0.24)';
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!grid[r][c].unlocked) continue;
      const cx = x0 + c * cellW;
      const cy = y0 + r * cellH;
      ctx.fillRect(cx - wallT + 2, cy - wallT + 3, cellW + wallT * 2, cellH + wallT * 2);
    }
  }
  // 深青砖底
  ctx.fillStyle = '#474247';
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!grid[r][c].unlocked) continue;
      const cx = x0 + c * cellW;
      const cy = y0 + r * cellH;
      ctx.fillRect(cx - wallT, cy - wallT, cellW + wallT * 2, cellH + wallT * 2);
    }
  }
  // 沿暴露外缘绘制独立石砖块与灰缝
  const isUnlocked = (rr, cc) => rr >= 0 && rr < GRID_ROWS && cc >= 0 && cc < GRID_COLS && grid[rr][cc].unlocked;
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
          ctx.fillStyle = (c + k) % 2 === 0 ? '#686268' : '#5B555B';
          ctx.fillRect(cx + k * bw + 1, cy - wallT + 1, bw - 2, wallT - 1);
          ctx.fillStyle = '#999299';
          ctx.fillRect(cx + k * bw + 1, cy - wallT + 1, bw - 2, 1.4);
        }
      }
      // 底墙
      if (!isUnlocked(r + 1, c)) {
        for (let k = 0; k < bricksH; k++) {
          ctx.fillStyle = (c + k) % 2 === 0 ? '#5C565C' : '#504A50';
          ctx.fillRect(cx + k * bw + 1, cy + cellH, bw - 2, wallT - 1);
          ctx.fillStyle = '#857E85';
          ctx.fillRect(cx + k * bw + 1, cy + cellH, bw - 2, 1.2);
        }
      }
      // 左墙
      if (!isUnlocked(r, c - 1)) {
        const bh = cellH / 2;
        for (let k = 0; k < 2; k++) {
          ctx.fillStyle = (r + k) % 2 === 0 ? '#676167' : '#595359';
          ctx.fillRect(cx - wallT + 1, cy + k * bh + 1, wallT - 1, bh - 2);
          ctx.fillStyle = '#989198';
          ctx.fillRect(cx - wallT + 1, cy + k * bh + 1, 1.4, bh - 2);
        }
      }
      // 右墙
      if (!isUnlocked(r, c + 1)) {
        const bh = cellH / 2;
        for (let k = 0; k < 2; k++) {
          ctx.fillStyle = (r + k) % 2 === 0 ? '#5C565C' : '#4E494E';
          ctx.fillRect(cx + cellW, cy + k * bh + 1, wallT - 1, bh - 2);
        }
      }
    }
  }
  ctx.restore();

  // 3. 逐格绘制内部宣纸格与常规建筑（2×1 神坛单独在下一遍统一跨格精绘，消除中缝）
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

      // 格底
      ctx.fillStyle = '#F5F4E8';
      ctx.fillRect(cx, cy, cellW, cellH);
      ctx.strokeStyle = '#C0BAAA';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, cellW - 1, cellH - 1);

      ctx.save();
      if (isBeingDragged) ctx.globalAlpha = 0.28;

      if (cell.kind === 'empty') {
        ctx.strokeStyle = '#B2AEA2';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + cellW / 2 - 7, cy + cellH / 2);
        ctx.lineTo(cx + cellW / 2 + 7, cy + cellH / 2);
        ctx.moveTo(cx + cellW / 2, cy + cellH / 2 - 7);
        ctx.lineTo(cx + cellW / 2, cy + cellH / 2 + 7);
        ctx.stroke();
      } else if (cell.kind === 'campfire') {
        fillRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4, '#EFE7D0');
        drawCampfire(ctx, cx + cellW / 2, cy + cellH / 2 + 2, Math.min(cellW, cellH) * 0.74, t);
      } else if (cell.kind === 'troop') {
        const spec = TROOP_MAP[cell.troopId];
        const copies = Math.max(1, cell.copies || 1);
        const tier = getTroopTierByCopies(copies);
        const rar = RARITIES[TIER_RARITY[Math.min(4, tier - 1)]];
        const power = getTroopPower(cell.troopId, copies);

        // 高阶品质淡底晕染（保持浅底，保证墨字高对比度）
        if (tier >= 2) {
          ctx.fillStyle = rar.bg;
          ctx.globalAlpha = isBeingDragged ? 0.2 : 0.45;
          ctx.fillRect(cx + 2, cy + 2, cellW - 4, cellH - 4);
          ctx.globalAlpha = isBeingDragged ? 0.28 : 1;
        }

        // 半透明灰影出兵冷却幕布（从上往下回落，直观呈现倒计时，无需数字遮挡）
        const prog = Math.max(0, Math.min(1, cell.spawnTimer / Math.max(0.1, cell.spawnInterval)));
        const remH = (cellH - 4) * (1 - prog);
        if (remH > 0.5) {
          ctx.fillStyle = 'rgba(46, 52, 58, 0.22)';
          ctx.fillRect(cx + 2, cy + 2, cellW - 4, remH);
        }

        // 品质描边（高阶紫/金附带外环亮感）
        strokeRR(
          ctx,
          cx + 1.8,
          cy + 1.8,
          cellW - 3.6,
          cellH - 3.6,
          4,
          tier === 1 ? '#6A655C' : rar.border,
          tier >= 4 ? 2.6 : tier >= 2 ? 2.1 : 1.3
        );

        // 核心大书法字（永远高对比深墨/朱红，绝不发灰发黄）
        const fontPx = Math.round(Math.min(cellW, cellH) * 0.62);
        ctx.font = `900 ${fontPx}px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isPlayer ? '#1A1715' : '#BD1E1B';
        ctx.fillText(spec ? spec.char : '兵', cx + cellW / 2 - 2, cy + cellH / 2 + 2);

        // 右上角单一清晰品质战力徽标（彻底消除 L2 + 倒计时双角标杂乱）
        const badgeStr = String(power);
        const bw = Math.max(15, badgeStr.length * 6.5 + 6);
        const bh = 13;
        fillRR(ctx, cx + cellW - bw - 2, cy + 2, bw, bh, 4, tier === 1 ? '#4E545A' : rar.color);
        ctx.font = `800 9.5px ${FONT_SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(badgeStr, cx + cellW - bw / 2 - 2, cy + 8.8);
      } else if (cell.kind === 'heroPart') {
        const hero = HERO_MAP[cell.heroId];
        fillRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4, '#FFF6DA');
        strokeRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4, hero ? hero.color : '#C98A2B', 2.1);
        const fontPx = Math.round(Math.min(cellW, cellH) * 0.58);
        ctx.font = `900 ${fontPx}px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = hero ? hero.color : '#2B1F16';
        ctx.fillText(cell.char, cx + cellW / 2, cy + cellH / 2 + 1);
        // 角落小印
        ctx.font = `700 8.5px ${FONT_SANS}`;
        ctx.fillStyle = '#995E14';
        ctx.textAlign = 'right';
        ctx.fillText('仙', cx + cellW - 3.5, cy + 9);
      }
      ctx.restore();

      if (isSelected) {
        strokeRR(ctx, cx + 1.5, cy + 1.5, cellW - 3, cellH - 3, 4, '#F5B82E', 3);
      }

      if (cell.flash > 0) {
        ctx.fillStyle = `rgba(255, 244, 175, ${Math.min(0.75, cell.flash * 0.75)})`;
        ctx.fillRect(cx, cy, cellW, cellH);
      }
    }
  }

  // 4. 统一跨两格绘制 2×1 封神武将合体神坛（无中间分割线！）
  for (const shrine of shrinesToDraw) {
    const hero = HERO_MAP[shrine.heroId];
    const sx = x0 + shrine.c * cellW;
    const sy = y0 + shrine.r * cellH;
    const sw = cellW * 2;
    const sh = cellH;
    const glow = 0.78 + Math.sin(t * 5) * 0.22;

    const bgG = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    if (isPlayer) {
      bgG.addColorStop(0, '#FFF8DC');
      bgG.addColorStop(0.5, '#FBE29D');
      bgG.addColorStop(1, '#F3C866');
    } else {
      bgG.addColorStop(0, '#FCEAF2');
      bgG.addColorStop(0.5, '#F5C4D8');
      bgG.addColorStop(1, '#E59CBD');
    }
    fillRR(ctx, sx + 1, sy + 1, sw - 2, sh - 2, 6, bgG);

    // 冷却重铸幕布（平滑覆盖整块 2×1 神坛）
    if (shrine.spawnInterval > 0) {
      const prog = Math.max(0, Math.min(1, shrine.spawnTimer / shrine.spawnInterval));
      const remH = (sh - 4) * (1 - prog);
      if (remH > 0.5) {
        ctx.fillStyle = 'rgba(42, 34, 24, 0.2)';
        ctx.fillRect(sx + 2, sy + 2, sw - 4, remH);
      }
    }

    // 祥云金丝双边框
    strokeRR(
      ctx,
      sx + 1.5,
      sy + 1.5,
      sw - 3,
      sh - 3,
      6,
      isPlayer ? `rgba(218, 128, 16, ${glow})` : `rgba(196, 44, 108, ${glow})`,
      2.6
    );
    strokeRR(ctx, sx + 4, sy + 4, sw - 8, sh - 8, 4, 'rgba(255, 252, 235, 0.72)', 1);

    // 左侧武将头像徽章 + 右侧毛笔全名（跨两格融为一体）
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
      '#FFFDF5',
      3.0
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
    let col = 'rgba(110, 208, 86, 0.5)';
    let tag = '';
    if (!check.ok) {
      col = 'rgba(220, 50, 40, 0.42)';
    } else if (check.action === 'fuse' || check.action === 'shrineSwap') {
      col = 'rgba(255, 198, 40, 0.65)';
      tag = check.action === 'shrineSwap' ? '换神' : '合体';
    } else if (check.action === 'merge') {
      col = 'rgba(56, 166, 242, 0.56)';
      tag = '合并';
    } else if (check.action === 'swap' || check.action === 'swapTrayBoard') {
      col = 'rgba(46, 178, 162, 0.5)';
      tag = '交换';
    }
    fillRR(ctx, cx + 1, cy + 1, cellW - 2, cellH - 2, 4, col);
    strokeRR(ctx, cx + 1, cy + 1, cellW - 2, cellH - 2, 4, '#FFFFFF', 2.2);
    if (tag) {
      ctx.font = `900 11px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      strokeTextBold(ctx, tag, cx + cellW / 2, cy + cellH / 2, '#FFFDF5', '#2B1D12', 2.6);
    }
  }
}

// ---------- 主营血条（紧贴城墙前线） ----------
export function drawBaseHpBar(ctx, x, y, w, h, hp, maxHp, isPlayer) {
  fillRR(ctx, x, y, w, h, h / 2, '#342B29');
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (ratio > 0) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, isPlayer ? '#F25A4B' : '#E34C40');
    g.addColorStop(1, isPlayer ? '#B82B20' : '#A6231B');
    fillRR(ctx, x + 2, y + 2, (w - 4) * ratio, h - 4, (h - 4) / 2, g);
  }
  strokeRR(ctx, x, y, w, h, h / 2, '#211816', 1.6);
  // 左侧小红心
  ctx.save();
  ctx.translate(x + 1, y + h / 2);
  ctx.fillStyle = '#EA4338';
  ctx.strokeStyle = '#3B1612';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 6.5);
  ctx.bezierCurveTo(-9.5, 0, -9.5, -7.5, -4.2, -7.5);
  ctx.bezierCurveTo(-1.4, -7.5, 0, -5.2, 0, -3.8);
  ctx.bezierCurveTo(0, -5.2, 1.4, -7.5, 4.2, -7.5);
  ctx.bezierCurveTo(9.5, -7.5, 9.5, 0, 0, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.font = `800 11.5px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, `${Math.ceil(hp)}/${maxHp}`, x + w / 2, y + h / 2 + 0.5, '#FFFFFF', '#2A1815', 2.6);
}

// ---------- 战场特效（神通法术与神兵爆发） ----------
export function drawBattleEffect(ctx, ef, arenaToScreenY, t = 0) {
  if (ef.delay && ef.delay > 0) return;
  const progress = Math.max(0, Math.min(1, 1 - ef.timer / Math.max(0.01, ef.duration)));
  const alpha = Math.max(0, Math.min(1, ef.timer / Math.min(0.45, ef.duration)));

  ctx.save();
  if (ef.kind === 'bamboo_scroll') {
    const sy = arenaToScreenY(ef.y);
    ctx.globalAlpha = Math.min(1, alpha * 1.4);
    const isEnemyWave = ef.side === 'enemy';
    fillRR(ctx, 22, sy - 16, W - 44, 32, 8, isEnemyWave ? '#A9C97E' : '#DFB868');
    strokeRR(ctx, 22, sy - 16, W - 44, 32, 8, isEnemyWave ? '#2F5926' : '#6B3E14', 2.5);
    ctx.strokeStyle = isEnemyWave ? '#4E7A3C' : '#8F5B24';
    ctx.lineWidth = 1.5;
    for (let x = 42; x < W - 42; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, sy - 15);
      ctx.lineTo(x, sy + 15);
      ctx.stroke();
    }
    fillRR(ctx, 12, sy - 20, 14, 40, 4, '#5E3012');
    fillRR(ctx, W - 26, sy - 20, 14, 40, 4, '#5E3012');
    ctx.font = `900 18px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, '封 神 竹 简', W / 2, sy, '#FFF7D0', isEnemyWave ? '#244A1D' : '#4E290E', 3.5);
  } else if (ef.kind === 'flame_phoenix') {
    const sy = arenaToScreenY(ef.y);
    const sx = ef.x;
    const flap = Math.sin(t * 24) * 14;
    ctx.globalAlpha = Math.min(1, alpha * 1.6);
    const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 70);
    g.addColorStop(0, 'rgba(255, 240, 140, 0.94)');
    g.addColorStop(0.5, 'rgba(235, 68, 28, 0.72)');
    g.addColorStop(1, 'rgba(235, 68, 28, 0)');
    circle(ctx, sx, sy, 70, g);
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
    g.addColorStop(0, 'rgba(210, 246, 255, 0.52)');
    g.addColorStop(0.7, 'rgba(42, 146, 224, 0.44)');
    g.addColorStop(1, 'rgba(42, 146, 224, 0)');
    circle(ctx, ef.x, sy, r, g);
    ctx.strokeStyle = '#D8F6FF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r * 0.72, t * 4, t * 4 + Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = '#2B8AC8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r * 0.9, -t * 3, -t * 3 + Math.PI * 1.2);
    ctx.stroke();
  } else if (ef.kind === 'drum_buff') {
    const sy = arenaToScreenY(ef.y);
    const r = 40 + progress * 190;
    ctx.globalAlpha = alpha * 0.78;
    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 5.5 * (1 - progress * 0.55);
    ctx.beginPath();
    ctx.arc(ef.x, sy, r, 0, TAU);
    ctx.stroke();
    ctx.font = `900 22px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    strokeTextBold(ctx, '战鼓齐鸣 · 伤害翻倍!', ef.x, sy - 10, '#FFF5C2', '#8A3B08', 4);
  } else if (ef.kind === 'thunder_strike') {
    ctx.globalAlpha = alpha;
    for (const pt of ef.points || []) {
      const sy = arenaToScreenY(pt.y);
      ctx.strokeStyle = '#FFF48C';
      ctx.lineWidth = 5;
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
    ctx.strokeStyle = ef.exclusive ? '#FFD84D' : ef.color || '#F5A623';
    ctx.lineWidth = ef.exclusive ? 4.5 : 3;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r, 0, TAU);
    ctx.stroke();
    fillRR(ctx, ef.x - 42, sy - 26 - progress * 16, 84, 22, 6, ef.exclusive ? '#B84A09' : '#3C4752');
    ctx.font = `800 12px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF5CC';
    ctx.fillText(ef.weaponName || '神兵技', ef.x, sy - 15 - progress * 16);
  }
  ctx.restore();
}

// ---------- 「封神登场」水墨挥毫横幅 ----------
export function drawHeroBanner(ctx, banner, H) {
  if (!banner) return;
  const p = 1 - banner.timer / banner.duration;
  const slideIn = Math.min(1, p / 0.16);
  const fadeOut = banner.timer < 0.35 ? banner.timer / 0.35 : 1;
  const y = H * 0.43;

  ctx.save();
  ctx.globalAlpha = fadeOut;
  const offsetX = (1 - slideIn) * (banner.side === 'player' ? 260 : -260);
  ctx.translate(offsetX, 0);

  ctx.fillStyle = 'rgba(26, 20, 18, 0.9)';
  ctx.beginPath();
  ctx.moveTo(0, y - 42);
  ctx.quadraticCurveTo(W * 0.5, y - 54, W, y - 34);
  ctx.lineTo(W, y + 38);
  ctx.quadraticCurveTo(W * 0.5, y + 50, 0, y + 34);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = banner.side === 'player' ? '#F5B82E' : '#E0528A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, y - 38);
  ctx.quadraticCurveTo(W * 0.5, y - 49, W, y - 31);
  ctx.moveTo(0, y + 31);
  ctx.quadraticCurveTo(W * 0.5, y + 46, W, y + 35);
  ctx.stroke();

  drawHeroAvatar(ctx, banner.heroId, 92, y - 2, 36);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 36px ${FONT_CALLI}`;
  strokeTextBold(ctx, banner.heroName, 142, y - 10, '#FFE380', '#4A1809', 5);
  ctx.font = `800 17px ${FONT_CALLI}`;
  strokeTextBold(ctx, '封神登场', 268, y - 12, '#FF8066', '#2B0D06', 3.5);
  ctx.font = `600 13px ${FONT_SANS}`;
  ctx.fillStyle = '#F7F0DC';
  ctx.fillText(`「${banner.quote}」`, 142, y + 20);
  ctx.restore();
}

// ---------- 通用木框/宣纸弹窗底板 ----------
export function drawScrollModal(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(20, 18, 15, 0.58)';
  ctx.fillRect(0, 0, W, 1400);
  fillRR(ctx, x - 4, y - 4, w + 8, h + 8, 18, C.woodDark);
  fillRR(ctx, x, y, w, h, 14, '#ECE4CE');
  strokeRR(ctx, x + 3, y + 3, w - 6, h - 6, 11, C.woodLight, 2);
  if (title) {
    const tw = Math.min(w - 60, 210);
    fillRR(ctx, x + (w - tw) / 2, y - 22, tw, 40, 10, '#C78A42');
    strokeRR(ctx, x + (w - tw) / 2, y - 22, tw, 40, 10, C.woodDark, 2.5);
    ctx.font = `900 22px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, title, x + w / 2, y - 2, '#FFF8DF', '#4D2B14', 4);
  }
}

export function drawWoodenButton(ctx, x, y, w, h, label, opts = {}) {
  const {
    bgTop = '#F4C65E',
    bgBot = '#D99426',
    border = '#5C3310',
    textColor = '#3A1F0A',
    fontSize = 20,
    disabled = false,
  } = opts;
  ctx.save();
  if (disabled) ctx.globalAlpha = 0.55;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  fillRR(ctx, x, y + 3, w, h, 12, 'rgba(30,18,8,0.28)');
  fillRR(ctx, x, y, w, h, 12, g);
  strokeRR(ctx, x, y, w, h, 12, border, 2.4);
  fillRR(ctx, x + 6, y + 3, w - 12, 4, 2, 'rgba(255,255,255,0.38)');
  if (label) {
    ctx.font = `900 ${fontSize}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = textColor;
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  }
  ctx.restore();
}
