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
  circle(ctx, cx, cy, r, '#D98E1A');
  circle(ctx, cx, cy, r * 0.84, '#F7C948');
  circle(ctx, cx, cy, r * 0.62, '#E5A323');
  ctx.fillStyle = '#FFF3B0';
  ctx.fillRect(cx - r * 0.22, cy - r * 0.22, r * 0.44, r * 0.44);
  ctx.strokeStyle = '#9C5E0B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawPeachIcon(ctx, cx, cy, r = 16) {
  // 灵力仙桃图标
  ctx.save();
  ctx.translate(cx, cy);
  // 绿叶
  ctx.fillStyle = '#4CA652';
  ctx.beginPath();
  ctx.ellipse(-r * 0.45, r * 0.45, r * 0.48, r * 0.24, -0.5, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(r * 0.45, r * 0.45, r * 0.48, r * 0.24, 0.5, 0, TAU);
  ctx.fill();
  // 桃身
  const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
  grad.addColorStop(0, '#FFF5E0');
  grad.addColorStop(0.55, '#FF9E94');
  grad.addColorStop(1, '#E0525B');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.92);
  ctx.bezierCurveTo(r * 0.92, -r * 0.45, r * 0.95, r * 0.72, 0, r * 0.85);
  ctx.bezierCurveTo(-r * 0.95, r * 0.72, -r * 0.92, -r * 0.45, 0, -r * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#75332E';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function drawStaminaIcon(ctx, cx, cy, r = 11) {
  // 玉虚灵葫（体力）
  ctx.save();
  ctx.translate(cx, cy);
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#9BF0BA');
  g.addColorStop(1, '#2D8C5B');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, r * 0.28, r * 0.65, 0, TAU);
  ctx.arc(0, -r * 0.42, r * 0.38, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#194D32';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#E8C56E';
  ctx.fillRect(-r * 0.3, -r * 0.15, r * 0.6, r * 0.16);
  ctx.restore();
}

export function drawGearIcon(ctx, cx, cy, r = 14) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#D9D6C9';
  ctx.strokeStyle = '#3B3732';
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
  circle(ctx, 0, 0, r * 0.36, '#706B60');
  ctx.stroke();
  ctx.restore();
}

export function drawShovelIcon(ctx, cx, cy, size = 34) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.68);
  // 木柄
  ctx.strokeStyle = '#3A2312';
  ctx.lineWidth = size * 0.16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, 0);
  ctx.lineTo(size * 0.12, 0);
  ctx.stroke();
  ctx.strokeStyle = '#C68C4E';
  ctx.lineWidth = size * 0.1;
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, 0);
  ctx.lineTo(size * 0.12, 0);
  ctx.stroke();
  // D形握把
  ctx.strokeStyle = '#5B371B';
  ctx.lineWidth = size * 0.08;
  ctx.beginPath();
  ctx.arc(-size * 0.44, 0, size * 0.11, -Math.PI / 2, Math.PI / 2, true);
  ctx.stroke();
  // 铁锹头
  ctx.fillStyle = '#B7BEC4';
  ctx.strokeStyle = '#2F353A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(size * 0.08, -size * 0.22);
  ctx.lineTo(size * 0.34, -size * 0.2);
  ctx.quadraticCurveTo(size * 0.54, 0, size * 0.34, size * 0.2);
  ctx.lineTo(size * 0.08, size * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(size * 0.14, -size * 0.14, size * 0.18, size * 0.08);
  ctx.restore();
}

export function drawCampfire(ctx, cx, cy, size = 34, t = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  // 柴木
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#6A3D1D';
  ctx.lineWidth = size * 0.16;
  ctx.beginPath();
  ctx.moveTo(-size * 0.35, size * 0.3);
  ctx.lineTo(size * 0.35, size * 0.1);
  ctx.moveTo(size * 0.35, size * 0.3);
  ctx.lineTo(-size * 0.35, size * 0.1);
  ctx.stroke();
  // 外焰
  const sway = Math.sin(t * 9) * 2.5;
  ctx.fillStyle = '#E64B22';
  ctx.beginPath();
  ctx.moveTo(-size * 0.32, size * 0.18);
  ctx.quadraticCurveTo(-size * 0.36, -size * 0.15, sway, -size * 0.48);
  ctx.quadraticCurveTo(size * 0.36, -size * 0.15, size * 0.32, size * 0.18);
  ctx.closePath();
  ctx.fill();
  // 内焰
  ctx.fillStyle = '#FFD24C';
  ctx.beginPath();
  ctx.moveTo(-size * 0.18, size * 0.16);
  ctx.quadraticCurveTo(-size * 0.2, -size * 0.06, sway * 0.6, -size * 0.28);
  ctx.quadraticCurveTo(size * 0.2, -size * 0.06, size * 0.18, size * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- 水墨山水背景 ----------
function drawInkMountainLayer(ctx, yBase, peaks, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, yBase + 260);
  ctx.lineTo(0, yBase);
  for (let i = 0; i < peaks.length; i++) {
    const [px, py] = peaks[i];
    const prev = i === 0 ? [0, yBase] : peaks[i - 1];
    const cx = (prev[0] + px) / 2;
    ctx.quadraticCurveTo(cx, Math.min(prev[1], py) - 18, px, py);
  }
  ctx.lineTo(W, yBase + 260);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawInkCloud(ctx, x, y, s = 1, alpha = 0.28) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#F7F9EF';
  ctx.beginPath();
  ctx.ellipse(x, y, 42 * s, 14 * s, 0, 0, TAU);
  ctx.ellipse(x - 24 * s, y + 4 * s, 26 * s, 11 * s, 0, 0, TAU);
  ctx.ellipse(x + 26 * s, y + 4 * s, 28 * s, 10 * s, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawBattlefieldBg(ctx, H, t = 0) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#DCE4D1');
  bg.addColorStop(0.32, '#EAEEDB');
  bg.addColorStop(0.68, '#ECEFDE');
  bg.addColorStop(1, '#D7DFCC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 两侧远山剪影（淡墨青色，不干扰中央文字兵）
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#99AD98';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.22);
  ctx.quadraticCurveTo(56, H * 0.16, 110, H * 0.25);
  ctx.quadraticCurveTo(55, H * 0.3, 0, H * 0.32);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(W, H * 0.48);
  ctx.quadraticCurveTo(W - 62, H * 0.41, W - 115, H * 0.51);
  ctx.quadraticCurveTo(W - 55, H * 0.56, W, H * 0.58);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, H * 0.66);
  ctx.quadraticCurveTo(48, H * 0.6, 98, H * 0.7);
  ctx.lineTo(0, H * 0.76);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 飘浮淡墨云纹
  const drift = Math.sin(t * 0.3) * 14;
  drawInkCloud(ctx, 68 + drift, H * 0.26, 0.9, 0.32);
  drawInkCloud(ctx, W - 76 - drift, H * 0.36, 1.0, 0.3);
  drawInkCloud(ctx, 84 - drift * 0.6, H * 0.64, 0.85, 0.28);
  drawInkCloud(ctx, W - 64 + drift * 0.7, H * 0.74, 0.9, 0.28);
}

export function drawHomeLandscape(ctx, H, t = 0) {
  // 首页水墨峡谷山水（左峭壁、右河岸，两位封神墨将对峙喊话）
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#D7DFCA');
  sky.addColorStop(0.38, '#EAEBD7');
  sky.addColorStop(0.66, '#E4D8BD');
  sky.addColorStop(1, '#CCB793');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 远山层叠
  drawInkMountainLayer(
    ctx,
    H * 0.42,
    [
      [95, H * 0.31],
      [185, H * 0.38],
      [295, H * 0.27],
      [395, H * 0.35],
      [W, H * 0.3],
    ],
    '#A4B29D',
    0.45
  );
  drawInkMountainLayer(
    ctx,
    H * 0.48,
    [
      [75, H * 0.4],
      [190, H * 0.47],
      [330, H * 0.37],
      [430, H * 0.43],
      [W, H * 0.39],
    ],
    '#8B9C88',
    0.55
  );

  // 云雾飘带
  const drift = Math.sin(t * 0.35) * 16;
  drawInkCloud(ctx, 130 + drift, H * 0.25, 1.15, 0.42);
  drawInkCloud(ctx, 360 - drift, H * 0.22, 1.0, 0.36);

  // 河水蜿蜒
  ctx.save();
  const riverGrad = ctx.createLinearGradient(0, H * 0.52, 0, H);
  riverGrad.addColorStop(0, '#B9C7B7');
  riverGrad.addColorStop(0.5, '#C4B395');
  riverGrad.addColorStop(1, '#B39871');
  ctx.fillStyle = riverGrad;
  ctx.fillRect(0, H * 0.54, W, H * 0.46);
  // 细水波纹
  ctx.strokeStyle = 'rgba(255,250,235,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const wy = H * 0.62 + i * 32;
    const wx = 175 + Math.sin(t * 1.2 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 55, wy - 4, wx + 115, wy);
    ctx.stroke();
  }
  ctx.restore();

  // 左侧岩石峭壁（哪吒站立处）
  ctx.save();
  ctx.fillStyle = '#B89E7A';
  ctx.strokeStyle = '#5D4B37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.36);
  ctx.lineTo(132, H * 0.39);
  ctx.lineTo(166, H * 0.45);
  ctx.lineTo(148, H * 0.61);
  ctx.lineTo(188, H * 0.66);
  ctx.lineTo(0, H * 0.69);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 岩壁亮面与水墨皴法
  ctx.fillStyle = '#CDB794';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.36);
  ctx.lineTo(132, H * 0.39);
  ctx.lineTo(156, H * 0.44);
  ctx.lineTo(10, H * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 右侧沙洲岩岸（申公豹/杨戬站立处）
  ctx.save();
  ctx.fillStyle = '#C9B38D';
  ctx.strokeStyle = '#6B573D';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(W, H * 0.54);
  ctx.lineTo(295, H * 0.57);
  ctx.lineTo(275, H * 0.66);
  ctx.lineTo(W, H * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawMatchmakingBg(ctx, H, t = 0) {
  // 对角分裂：右上青黛，左下赭红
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

  // 白色斜裂光带
  ctx.strokeStyle = 'rgba(255, 245, 215, 0.85)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-20, H * 0.3);
  ctx.lineTo(W + 20, H * 0.64);
  ctx.stroke();

  // 中央烈焰光环与交叉封神兵器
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
  // 交叉火尖枪与打神鞭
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

// ---------- 12 位封神武将原创头像 ----------
export function drawHeroAvatar(ctx, heroId, cx, cy, r = 24) {
  const hero = HERO_MAP[heroId] || HERO_MAP.nezha;
  ctx.save();
  ctx.translate(cx, cy);
  // 宣纸圆底
  circle(ctx, 0, 0, r, '#F6F2E2');
  ctx.strokeStyle = hero.color;
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.stroke();

  // 脸庞
  circle(ctx, 0, r * 0.08, r * 0.56, '#FFE3C6');
  ctx.strokeStyle = '#3B281E';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 眼眉
  circle(ctx, -r * 0.2, r * 0.08, r * 0.08, '#231914');
  circle(ctx, r * 0.2, r * 0.08, r * 0.08, '#231914');
  ctx.beginPath();
  ctx.arc(0, r * 0.28, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // 各封神武将辨识特征
  if (heroId === 'nezha') {
    // 双丸子头 + 红额印 + 混天红带
    circle(ctx, -r * 0.44, -r * 0.42, r * 0.22, '#1E1A18');
    circle(ctx, r * 0.44, -r * 0.42, r * 0.22, '#1E1A18');
    ctx.strokeStyle = '#D93A2B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-r * 0.44, -r * 0.42, r * 0.22, 0, TAU);
    ctx.arc(r * 0.44, -r * 0.42, r * 0.22, 0, TAU);
    ctx.stroke();
    circle(ctx, 0, -r * 0.12, r * 0.08, '#D93A2B');
  } else if (heroId === 'yangjian') {
    // 银冠 + 额间天眼
    fillRR(ctx, -r * 0.36, -r * 0.65, r * 0.72, r * 0.34, 4, '#C8D8E4');
    strokeRR(ctx, -r * 0.36, -r * 0.65, r * 0.72, r * 0.34, 4, '#2B5B73', 1.4);
    ellipse(ctx, 0, -r * 0.14, r * 0.06, r * 0.13, '#3CA6D6');
  } else if (heroId === 'leizhenzi') {
    // 蓝紫风雷双翼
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
    // 土布头巾 + 绑结
    fillRR(ctx, -r * 0.54, -r * 0.48, r * 1.08, r * 0.26, 5, '#A86E2D');
    circle(ctx, r * 0.48, -r * 0.36, r * 0.14, '#C68B46');
  } else if (heroId === 'huangtianhua') {
    // 金盔红缨
    fillRR(ctx, -r * 0.46, -r * 0.6, r * 0.92, r * 0.32, 6, '#E3A72F');
    circle(ctx, 0, -r * 0.68, r * 0.16, '#D93A2B');
  } else if (heroId === 'dengchanyu') {
    // 高马尾 + 红发带 + 五光宝石
    circle(ctx, 0, -r * 0.62, r * 0.22, '#241E1C');
    fillRR(ctx, -r * 0.48, -r * 0.44, r * 0.96, r * 0.18, 3, '#D64886');
    circle(ctx, 0, -r * 0.35, r * 0.09, '#7AE8FF');
  } else if (heroId === 'longji') {
    // 瑶池金冠蓝宝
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
    // 金箍莲冠
    fillRR(ctx, -r * 0.5, -r * 0.46, r * 1.0, r * 0.2, 4, '#E3A72F');
    circle(ctx, 0, -r * 0.56, r * 0.18, '#231D1A');
  } else if (heroId === 'muzha') {
    // 碧玉抹额
    fillRR(ctx, -r * 0.5, -r * 0.46, r * 1.0, r * 0.2, 4, '#348A58');
    circle(ctx, 0, -r * 0.36, r * 0.09, '#C6F7D5');
  } else if (heroId === 'jiangziya') {
    // 道冠 + 白须
    fillRR(ctx, -r * 0.26, -r * 0.74, r * 0.52, r * 0.38, 4, '#5B4EA6');
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, r * 0.34);
    ctx.quadraticCurveTo(0, r * 0.96, r * 0.32, r * 0.34);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'wenzhong') {
    // 太师黑金冠 + 额间神目 + 长须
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
    // 紫金道髻 + 犀利剑眉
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

// ---------- 12 件传说封神专属神兵 + 通用武器矢量绘制 ----------
export function drawWeaponArt(ctx, weaponId, cx, cy, size = 56) {
  const w = WEAPON_MAP[weaponId] || WEAPON_MAP.duanren;
  const style = w.style || 'blade';
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);

  if (style === 'huojianqiang') {
    ctx.rotate(-0.65);
    // 枪杆
    ctx.strokeStyle = '#7A2418';
    ctx.lineWidth = s * 0.16;
    ctx.beginPath();
    ctx.moveTo(-s * 0.88, 0);
    ctx.lineTo(s * 0.42, 0);
    ctx.stroke();
    // 红缨
    ctx.fillStyle = '#E03626';
    ctx.beginPath();
    ctx.ellipse(s * 0.25, s * 0.18, s * 0.22, s * 0.12, 0.5, 0, TAU);
    ctx.fill();
    // 烈焰枪尖
    ctx.fillStyle = '#FF9C2A';
    ctx.beginPath();
    ctx.moveTo(s * 0.35, -s * 0.22);
    ctx.lineTo(s * 0.96, 0);
    ctx.lineTo(s * 0.35, s * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.moveTo(s * 0.42, -s * 0.1);
    ctx.lineTo(s * 0.85, 0);
    ctx.lineTo(s * 0.42, s * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'sanjianliangrendao') {
    ctx.rotate(-0.65);
    ctx.strokeStyle = '#385C75';
    ctx.lineWidth = s * 0.15;
    ctx.beginPath();
    ctx.moveTo(-s * 0.88, 0);
    ctx.lineTo(s * 0.3, 0);
    ctx.stroke();
    // 三尖刀刃
    ctx.fillStyle = '#DCEAF5';
    ctx.strokeStyle = '#2B5B73';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(s * 0.22, -s * 0.32);
    ctx.lineTo(s * 0.65, -s * 0.22);
    ctx.lineTo(s * 0.48, -s * 0.08);
    ctx.lineTo(s * 0.96, 0);
    ctx.lineTo(s * 0.48, s * 0.08);
    ctx.lineTo(s * 0.65, s * 0.22);
    ctx.lineTo(s * 0.22, s * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'fengleihuangjingun') {
    ctx.rotate(-0.65);
    // 黄金棍体
    fillRR(ctx, -s * 0.86, -s * 0.14, s * 1.72, s * 0.28, s * 0.12, '#E8A825');
    strokeRR(ctx, -s * 0.86, -s * 0.14, s * 1.72, s * 0.28, s * 0.12, '#7D4E0B', 1.6);
    // 雷电纹
    ctx.strokeStyle = '#6EE6FF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, -s * 0.26);
    ctx.lineTo(-s * 0.2, 0);
    ctx.lineTo(s * 0.15, -s * 0.26);
    ctx.lineTo(s * 0.52, s * 0.18);
    ctx.stroke();
  } else if (style === 'kunxiansheng') {
    // 盘旋金绳
    ctx.strokeStyle = '#8F5508';
    ctx.lineWidth = s * 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.56, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#F7C948';
    ctx.lineWidth = s * 0.14;
    ctx.setLineDash([s * 0.22, s * 0.1]);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.56, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    circle(ctx, s * 0.42, -s * 0.35, s * 0.16, '#48B872');
  } else if (style === 'zuanxinding') {
    ctx.rotate(-0.55);
    // 金光攒心钉
    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = '#995A0B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, -s * 0.14);
    ctx.lineTo(s * 0.15, -s * 0.28);
    ctx.lineTo(s * 0.92, 0);
    ctx.lineTo(s * 0.15, s * 0.28);
    ctx.lineTo(-s * 0.72, s * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    circle(ctx, -s * 0.12, 0, s * 0.14, '#E0422B');
  } else if (style === 'wuguangshi') {
    const colors = ['#E84A5F', '#F7C948', '#48B872', '#4AA8E8', '#A55EEA'];
    const pos = [
      [0, -s * 0.35],
      [-s * 0.42, -s * 0.02],
      [s * 0.42, -s * 0.02],
      [-s * 0.24, s * 0.4],
      [s * 0.24, s * 0.4],
    ];
    pos.forEach(([px, py], i) => {
      circle(ctx, px, py, s * 0.26, colors[i]);
      ctx.strokeStyle = '#3B2820';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      circle(ctx, px - s * 0.08, py - s * 0.08, s * 0.08, 'rgba(255,255,255,0.65)');
    });
  } else if (style === 'wuluqiankunwang') {
    // 雾露乾坤网
    circle(ctx, 0, 0, s * 0.72, 'rgba(130, 212, 245, 0.38)');
    ctx.strokeStyle = '#2B7DA8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, 0, TAU);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.58, i * s * 0.24);
      ctx.lineTo(s * 0.58, i * s * 0.24);
      ctx.moveTo(i * s * 0.24, -s * 0.58);
      ctx.lineTo(i * s * 0.24, s * 0.58);
      ctx.stroke();
    }
    circle(ctx, 0, 0, s * 0.16, '#E8FBFF');
  } else if (style === 'dunlongzhuang') {
    // 七宝金柱 + 三金环
    fillRR(ctx, -s * 0.2, -s * 0.82, s * 0.4, s * 1.64, 5, '#D99B26');
    strokeRR(ctx, -s * 0.2, -s * 0.82, s * 0.4, s * 1.64, 5, '#6B4208', 1.6);
    ctx.strokeStyle = '#FFF0A0';
    ctx.lineWidth = 3;
    for (const ry of [-s * 0.42, 0, s * 0.42]) {
      ctx.beginPath();
      ctx.ellipse(0, ry, s * 0.48, s * 0.14, 0, 0, TAU);
      ctx.stroke();
    }
  } else if (style === 'wugoushuangjian' || style === 'twinsword') {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * 0.48);
      ctx.fillStyle = style === 'wugoushuangjian' ? '#9EE8C0' : '#DCE4EC';
      ctx.strokeStyle = '#24543B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.72);
      ctx.lineTo(-s * 0.14, -s * 0.4);
      ctx.quadraticCurveTo(0, -s * 0.9, dir * s * 0.34, -s * 0.58);
      ctx.lineTo(s * 0.12, s * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      fillRR(ctx, -s * 0.24, s * 0.42, s * 0.48, s * 0.14, 3, '#D99B26');
      ctx.restore();
    }
  } else if (style === 'dashenbian') {
    ctx.rotate(-0.68);
    // 21 节打神金鞭
    fillRR(ctx, -s * 0.86, -s * 0.15, s * 1.72, s * 0.3, 4, '#E8AD2E');
    strokeRR(ctx, -s * 0.86, -s * 0.15, s * 1.72, s * 0.3, 4, '#6E400A', 1.7);
    ctx.strokeStyle = '#7A4609';
    ctx.lineWidth = 1.5;
    for (let x = -s * 0.6; x <= s * 0.65; x += s * 0.25) {
      ctx.beginPath();
      ctx.moveTo(x, -s * 0.15);
      ctx.lineTo(x, s * 0.15);
      ctx.stroke();
    }
    circle(ctx, s * 0.78, 0, s * 0.14, '#FFF3B0');
  } else if (style === 'cixiongshuangbian') {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * 0.44);
      fillRR(ctx, -s * 0.12, -s * 0.78, s * 0.24, s * 1.56, 4, dir < 0 ? '#5D483F' : '#C98F2B');
      strokeRR(ctx, -s * 0.12, -s * 0.78, s * 0.24, s * 1.56, 4, '#291D18', 1.5);
      ctx.restore();
    }
  } else if (style === 'kaitianzhu') {
    const g = ctx.createRadialGradient(-s * 0.15, -s * 0.15, s * 0.08, 0, 0, s * 0.62);
    g.addColorStop(0, '#FFF5C2');
    g.addColorStop(0.5, '#A65CE6');
    g.addColorStop(1, '#3B1966');
    circle(ctx, 0, 0, s * 0.56, g);
    ctx.strokeStyle = '#F7C948';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.84, s * 0.26, -0.45, 0, TAU);
    ctx.stroke();
  } else if (style === 'bow') {
    ctx.rotate(-0.4);
    ctx.strokeStyle = '#7A461C';
    ctx.lineWidth = s * 0.16;
    ctx.beginPath();
    ctx.arc(-s * 0.1, 0, s * 0.72, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = '#D9D2C0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(s * 0.19, -s * 0.66);
    ctx.lineTo(s * 0.19, s * 0.66);
    ctx.stroke();
  } else if (style === 'spear') {
    ctx.rotate(-0.65);
    ctx.strokeStyle = '#6E4624';
    ctx.lineWidth = s * 0.14;
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, 0);
    ctx.lineTo(s * 0.4, 0);
    ctx.stroke();
    ctx.fillStyle = '#D2DEE8';
    ctx.strokeStyle = '#33424F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s * 0.35, -s * 0.18);
    ctx.lineTo(s * 0.92, 0);
    ctx.lineTo(s * 0.35, s * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'mirror') {
    circle(ctx, 0, 0, s * 0.64, '#E3A72F');
    circle(ctx, 0, 0, s * 0.48, '#F7F8FA');
    ctx.fillStyle = '#1E1C1A';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.48, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
  } else if (style === 'seal') {
    fillRR(ctx, -s * 0.56, -s * 0.42, s * 1.12, s * 0.84, 6, '#D99B26');
    strokeRR(ctx, -s * 0.56, -s * 0.42, s * 1.12, s * 0.84, 6, '#6E400A', 2);
    fillRR(ctx, -s * 0.24, -s * 0.72, s * 0.48, s * 0.32, 4, '#F5C445');
  } else if (style === 'sash') {
    ctx.strokeStyle = '#D93426';
    ctx.lineWidth = s * 0.24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, s * 0.35);
    ctx.bezierCurveTo(-s * 0.2, -s * 0.65, s * 0.2, s * 0.65, s * 0.72, -s * 0.35);
    ctx.stroke();
  } else if (style === 'ring') {
    ctx.strokeStyle = '#D99B26';
    ctx.lineWidth = s * 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.56, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#FFF3B0';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (style === 'hammer') {
    ctx.rotate(-0.6);
    ctx.strokeStyle = '#6B421C';
    ctx.lineWidth = s * 0.14;
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, 0);
    ctx.lineTo(s * 0.35, 0);
    ctx.stroke();
    circle(ctx, s * 0.45, 0, s * 0.34, '#8A56AC');
    ctx.strokeStyle = '#E8C252';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // 刀/短刃/木棍/铁鞭通用绘制
    ctx.rotate(-0.62);
    const col = style === 'staff' ? '#B57B42' : style === 'whip' ? '#6D7680' : '#CFD8E0';
    ctx.fillStyle = col;
    ctx.strokeStyle = '#2E343B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.78, -s * 0.1);
    ctx.lineTo(s * 0.55, -s * 0.22);
    ctx.lineTo(s * 0.88, 0);
    ctx.lineTo(s * 0.55, s * 0.18);
    ctx.lineTo(-s * 0.78, s * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    fillRR(ctx, -s * 0.46, -s * 0.24, s * 0.14, s * 0.48, 3, '#D99B26');
  }
  ctx.restore();
}

// ---------- 神通法术圆形图标 ----------
export function drawDivineArtIcon(ctx, art, cx, cy, r = 24) {
  ctx.save();
  ctx.translate(cx, cy);
  const rar = RARITIES[art.rarity] || RARITIES.rare;
  circle(ctx, 0, 0, r, rar.bg);
  ctx.strokeStyle = rar.border;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  const icon = art.icon;
  if (icon === 'drum') {
    ellipse(ctx, 0, 0, r * 0.56, r * 0.46, '#C9422B');
    ellipse(ctx, 0, -r * 0.08, r * 0.46, r * 0.3, '#F8E7C0');
    ctx.strokeStyle = '#6B2416';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.48);
    ctx.lineTo(r * 0.1, -r * 0.08);
    ctx.stroke();
  } else if (icon === 'scroll') {
    fillRR(ctx, -r * 0.56, -r * 0.26, r * 1.12, r * 0.52, 4, '#DFB468');
    strokeRR(ctx, -r * 0.56, -r * 0.26, r * 1.12, r * 0.52, 4, '#6A4115', 1.6);
    fillRR(ctx, -r * 0.66, -r * 0.34, r * 0.16, r * 0.68, 3, '#8F4E1E');
    fillRR(ctx, r * 0.5, -r * 0.34, r * 0.16, r * 0.68, 3, '#8F4E1E');
  } else if (icon === 'phoenix') {
    ctx.fillStyle = '#E03B26';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.62);
    ctx.quadraticCurveTo(r * 0.68, -r * 0.2, r * 0.46, r * 0.42);
    ctx.lineTo(0, r * 0.15);
    ctx.lineTo(-r * 0.46, r * 0.42);
    ctx.quadraticCurveTo(-r * 0.68, -r * 0.2, 0, -r * 0.62);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, -r * 0.15, r * 0.2, '#FFE066');
  } else if (icon === 'wave') {
    ctx.strokeStyle = '#247EC4';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.48, Math.PI, TAU * 0.85);
    ctx.stroke();
    ctx.strokeStyle = '#8FE0FF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.26, Math.PI * 0.8, TAU * 0.75);
    ctx.stroke();
  } else if (icon === 'thunder') {
    ctx.fillStyle = '#FFE047';
    ctx.strokeStyle = '#573694';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, -r * 0.62);
    ctx.lineTo(-r * 0.35, r * 0.06);
    ctx.lineTo(0, r * 0.06);
    ctx.lineTo(-r * 0.15, r * 0.62);
    ctx.lineTo(r * 0.38, -r * 0.08);
    ctx.lineTo(r * 0.04, -r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'wine') {
    fillRR(ctx, -r * 0.38, -r * 0.2, r * 0.76, r * 0.72, r * 0.28, '#C95E36');
    strokeRR(ctx, -r * 0.38, -r * 0.2, r * 0.76, r * 0.72, r * 0.28, '#5E2714', 1.6);
    fillRR(ctx, -r * 0.22, -r * 0.52, r * 0.44, r * 0.34, 3, '#E8C58E');
  } else if (icon === 'wind') {
    ctx.strokeStyle = '#2B945E';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dy of [-r * 0.28, 0, r * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, dy);
      ctx.quadraticCurveTo(0, dy - r * 0.18, r * 0.48, dy);
      ctx.stroke();
    }
  } else if (icon === 'fort') {
    fillRR(ctx, -r * 0.48, -r * 0.35, r * 0.96, r * 0.8, 4, '#6A7682');
    strokeRR(ctx, -r * 0.48, -r * 0.35, r * 0.96, r * 0.8, 4, '#2E353B', 1.6);
    fillRR(ctx, -r * 0.18, r * 0.05, r * 0.36, r * 0.4, 3, '#3D2719');
  } else if (icon === 'array') {
    ctx.strokeStyle = '#7A48C4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.54, 0, TAU);
    ctx.stroke();
    drawStar(ctx, 0, 0, r * 0.52, r * 0.22, 6);
    ctx.fillStyle = 'rgba(142, 68, 173, 0.35)';
    ctx.fill();
    ctx.stroke();
  } else {
    drawStar(ctx, 0, 0, r * 0.58, r * 0.26, 5);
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

  // 脚底墨影
  ellipse(ctx, 0, 32 - bob, 32, 9, 'rgba(30,26,22,0.22)');

  // 摆动墨腿
  ctx.strokeStyle = '#1E1A18';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  const step = Math.sin(t * 5) * 4;
  ctx.beginPath();
  ctx.moveTo(-10, 14);
  ctx.lineTo(-14 - step * 0.4, 30);
  ctx.moveTo(10, 14);
  ctx.lineTo(14 + step * 0.4, 30);
  ctx.stroke();

  // 大号毛笔字身躯
  ctx.font = `900 54px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, char, 0, 0, '#1D1A17', '#F2EBD7', 4);

  // 头饰标志（缩小戴在字顶）
  if (heroId === 'nezha') {
    circle(ctx, -16, -30, 8, '#1E1A18');
    circle(ctx, 16, -30, 8, '#1E1A18');
    ctx.strokeStyle = '#D93A2B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-24, -20);
    ctx.quadraticCurveTo(0, -34, 24, -20);
    ctx.stroke();
  } else {
    fillRR(ctx, -18, -36, 36, 12, 4, hero.color);
    circle(ctx, 0, -40, 7, '#F5C445');
  }

  // 手持专属神兵挥舞
  ctx.save();
  ctx.translate(facing * 26, -6);
  ctx.rotate(facing * (0.28 + Math.sin(t * 5.2) * 0.16));
  drawWeaponArt(ctx, hero.signatureWeapon, 0, 0, 62);
  ctx.restore();

  // 喊话漫画气泡
  if (speech) {
    const bx = facing * 66;
    const by = -58;
    const bw = Math.max(106, speech.length * 16 + 22);
    fillRR(ctx, bx - bw / 2, by - 17, bw, 34, 15, '#FFFDF7');
    strokeRR(ctx, bx - bw / 2, by - 17, bw, 34, 15, '#3A2E24', 2);
    // 气泡尖角
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.moveTo(bx - facing * 12, by + 15);
    ctx.lineTo(bx - facing * 26, by + 26);
    ctx.lineTo(bx + facing * 4, by + 15);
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

// ---------- 战场单位绘制（墨字兵 + 骑马主将 + 封神武将） ----------
export function drawTroopUnit(ctx, u, sx, sy, t = 0) {
  const isPlayer = u.side === 'player';
  const mainInk = isPlayer ? C.playerInk : C.enemyInk;
  const bob = Math.abs(Math.sin(u.walkPhase)) * 3.5;
  const swing = u.swingAnim > 0 ? Math.sin(u.swingAnim * Math.PI) * 6 : 0;
  const scale = 1 + (u.level - 1) * 0.06;

  ctx.save();
  ctx.translate(sx, sy - bob);
  ctx.scale(scale, scale);

  // 战鼓强化光环
  if (u.buffTimer > 0) {
    circle(ctx, 0, 2, 16, 'rgba(245, 196, 69, 0.34)');
  }
  // 减速冰环 / 灼烧红环
  if (u.slowTimer > 0) {
    circle(ctx, 0, 4, 14, 'rgba(80, 180, 240, 0.32)');
  }
  if (u.burnTimer > 0) {
    circle(ctx, 0, 2, 14, 'rgba(240, 82, 34, 0.3)');
  }

  // 小墨腿动态步态
  const leg = Math.sin(u.walkPhase) * 4;
  ctx.strokeStyle = mainInk;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 7);
  ctx.lineTo(-6 - leg * 0.5, 13);
  ctx.moveTo(4, 7);
  ctx.lineTo(6 + leg * 0.5, 13);
  ctx.stroke();

  // 兵器简笔
  if (u.troopId === 'shield') {
    fillRR(ctx, -14, -4, 7, 13, 2, isPlayer ? '#495863' : '#9E3228');
  } else if (u.troopId === 'blade') {
    ctx.strokeStyle = mainInk;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(8, 2);
    ctx.lineTo(14 + swing, -8);
    ctx.stroke();
  } else if (u.troopId === 'spear') {
    ctx.strokeStyle = mainInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(7, 4);
    ctx.lineTo(16 + swing, -10);
    ctx.stroke();
  }

  // 核心书法字（盾/刀/弓/刺）
  ctx.font = `900 ${u.troopId === 'shield' ? 22 : 20}px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fillCol = u.hitFlash > 0.3 ? '#FFFFFF' : mainInk;
  const strokeCol = u.level >= 3 ? RARITIES[TIER_RARITY[Math.min(4, u.level - 1)]].bg : '#F6F4E6';
  strokeTextBold(ctx, u.char, 0, 0, fillCol, strokeCol, 2.8);

  // 眩晕星标
  if (u.stunTimer > 0) {
    ctx.fillStyle = '#F7C948';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillText('★', Math.sin(t * 9) * 6, -15);
  }
  ctx.restore();
}

export function drawBattleHero(ctx, u, sx, sy, t = 0) {
  const isPlayer = u.side === 'player';
  const bob = Math.sin(u.walkPhase * 1.1 + t * 4) * 3;
  const swing = u.swingAnim > 0 ? Math.sin(u.swingAnim * Math.PI) * 0.45 : 0;

  ctx.save();
  ctx.translate(sx, sy - bob);

  // 脚底祥云与金圈光环（区别于普通墨兵，一看就是封神大佬）
  const auraGrad = ctx.createRadialGradient(0, 10, 4, 0, 10, 32);
  auraGrad.addColorStop(0, isPlayer ? 'rgba(255, 214, 96, 0.72)' : 'rgba(230, 86, 178, 0.65)');
  auraGrad.addColorStop(1, 'rgba(255, 214, 96, 0)');
  ellipse(ctx, 0, 12, 30, 12, auraGrad);

  // 护盾光圈
  if (u.shieldHp > 0) {
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, TAU);
    ctx.stroke();
  }

  // 武将披风/战袍
  ctx.fillStyle = u.color;
  ctx.beginPath();
  ctx.moveTo(-14, 12);
  ctx.lineTo(-10, -4);
  ctx.lineTo(10, -4);
  ctx.lineTo(14, 12);
  ctx.closePath();
  ctx.fill();

  // 武将头像主体
  drawHeroAvatar(ctx, u.heroId, 0, -6, 16);

  // 挥舞手持武器
  ctx.save();
  ctx.translate(16, -2);
  ctx.rotate(swing + (isPlayer ? -0.35 : 0.35));
  drawWeaponArt(ctx, u.weaponId, 0, 0, 36);
  ctx.restore();

  // 武将名书法标签
  ctx.font = `900 13px ${FONT_CALLI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(
    ctx,
    u.name,
    0,
    -27,
    isPlayer ? '#FFF4C2' : '#FFD4E8',
    isPlayer ? '#5C2B0C' : '#661133',
    3.2
  );

  // 武将血条
  const bw = 38;
  const ratio = Math.max(0, Math.min(1, u.hp / u.maxHp));
  fillRR(ctx, -bw / 2, 16, bw, 5, 2, 'rgba(20, 16, 12, 0.65)');
  fillRR(ctx, -bw / 2 + 1, 17, (bw - 2) * ratio, 3, 1.5, isPlayer ? '#4AD66D' : '#FF5A52');

  ctx.restore();
}

export function drawCommander(ctx, side, sx, sy, dir, phase, speech) {
  const isPlayer = side === 'player';
  const hop = Math.abs(Math.sin(phase)) * 3;
  ctx.save();
  ctx.translate(sx, sy - hop);

  // 白马身躯
  ctx.save();
  ctx.scale(dir >= 0 ? 1 : -1, 1);
  ellipse(ctx, 0, 6, 16, 9, '#F7F4EC');
  ctx.strokeStyle = '#3D352E';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // 马头与马腿
  circle(ctx, 13, -3, 6, '#F7F4EC');
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10, 12);
  ctx.lineTo(-12, 20);
  ctx.moveTo(8, 12);
  ctx.lineTo(11, 20);
  ctx.stroke();

  // 主将身形（西岐金甲 / 殷商朱甲）
  fillRR(ctx, -7, -14, 14, 16, 4, isPlayer ? '#D99B26' : '#B83428');
  circle(ctx, 0, -18, 7, '#FFE0BE');
  fillRR(ctx, -7, -25, 14, 6, 2, isPlayer ? '#C93A2B' : '#3E2B26');
  // 旗枪
  ctx.strokeStyle = '#52341A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-10, -32);
  ctx.stroke();
  ctx.restore();

  // 开局喊话战旗
  if (speech) {
    fillRR(ctx, -38, -46, 76, 20, 6, '#FFFBF0');
    strokeRR(ctx, -38, -46, 76, 20, 6, '#4A3623', 1.4);
    ctx.fillStyle = '#2B1F16';
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(speech, 0, -36);
  }
  ctx.restore();
}

// ---------- 5×3 可扩张石砖城墙阵地 ----------
export function drawBaseGrid(ctx, sideState, layout, opts = {}) {
  const { x0, y0, cellW, cellH } = layout;
  const { grid, side } = sideState;
  const isPlayer = side === 'player';
  const { draggingItem = null, hoverCell = null, expandable = [], t = 0 } = opts;
  const expandSet = new Set(expandable.map((p) => `${p.r},${p.c}`));

  // 1. 拖铁锹时绘制 5×3 浅灰网格与可扩建绿亮格
  if (draggingItem && draggingItem.kind === 'shovel' && isPlayer) {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cx = x0 + c * cellW;
        const cy = y0 + r * cellH;
        if (grid[r][c].unlocked) continue;
        const canExp = expandSet.has(`${r},${c}`);
        ctx.fillStyle = canExp ? C.expandGreen : 'rgba(180, 185, 170, 0.24)';
        ctx.fillRect(cx + 1, cy + 1, cellW - 2, cellH - 2);
        ctx.strokeStyle = canExp ? C.expandStroke : 'rgba(120, 125, 115, 0.35)';
        ctx.lineWidth = canExp ? 2 : 1;
        ctx.strokeRect(cx + 1, cy + 1, cellW - 2, cellH - 2);
      }
    }
  }

  // 2. 城墙外框（仅围绕已解锁格子的多联骨牌轮廓绘制厚石砖墙！）
  const wallT = 6;
  ctx.save();
  ctx.fillStyle = C.wallDark;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!grid[r][c].unlocked) continue;
      const cx = x0 + c * cellW;
      const cy = y0 + r * cellH;
      ctx.fillRect(cx - wallT, cy - wallT, cellW + wallT * 2, cellH + wallT * 2);
    }
  }
  // 砖缝质感高光
  ctx.strokeStyle = C.wallLight;
  ctx.lineWidth = 1.2;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (!grid[r][c].unlocked) continue;
      const cx = x0 + c * cellW;
      const cy = y0 + r * cellH;
      if (r === 0 || !grid[r - 1][c].unlocked) {
        ctx.beginPath();
        ctx.moveTo(cx - wallT + 2, cy - wallT + 2);
        ctx.lineTo(cx + cellW + wallT - 2, cy - wallT + 2);
        ctx.stroke();
      }
      if (c === 0 || !grid[r][c - 1].unlocked) {
        ctx.beginPath();
        ctx.moveTo(cx - wallT + 2, cy - wallT + 2);
        ctx.lineTo(cx - wallT + 2, cy + cellH + wallT - 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // 3. 逐格绘制内部建筑（空地 + / 主营篝火 / 兵营 / 武将半字 / 双字封神神坛）
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r][c];
      if (!cell.unlocked) continue;
      const cx = x0 + c * cellW;
      const cy = y0 + r * cellH;

      // 格底
      ctx.fillStyle = C.cellBg;
      ctx.fillRect(cx, cy, cellW, cellH);
      ctx.strokeStyle = C.cellLine;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx + 0.5, cy + 0.5, cellW - 1, cellH - 1);

      if (cell.kind === 'empty') {
        // 灰色十字 +
        ctx.strokeStyle = '#A8A59B';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx + cellW / 2 - 9, cy + cellH / 2);
        ctx.lineTo(cx + cellW / 2 + 9, cy + cellH / 2);
        ctx.moveTo(cx + cellW / 2, cy + cellH / 2 - 9);
        ctx.lineTo(cx + cellW / 2, cy + cellH / 2 + 9);
        ctx.stroke();
      } else if (cell.kind === 'campfire') {
        fillRR(ctx, cx + 3, cy + 3, cellW - 6, cellH - 6, 4, '#EFE7D2');
        drawCampfire(ctx, cx + cellW / 2, cy + cellH / 2 + 2, Math.min(cellW, cellH) * 0.72, t);
      } else if (cell.kind === 'troop') {
        const spec = TROOP_MAP[cell.troopId];
        const rar = RARITIES[TIER_RARITY[Math.min(4, Math.max(0, cell.level - 1))]];
        // 底部出兵进度水墨填充
        const prog = Math.max(0, Math.min(1, cell.spawnTimer / Math.max(0.1, cell.spawnInterval)));
        ctx.fillStyle = rar.bg;
        ctx.fillRect(cx + 2, cy + cellH - 2 - (cellH - 4) * prog, cellW - 4, (cellH - 4) * prog);
        // 品质外框
        strokeRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4, rar.border, cell.level >= 2 ? 2.4 : 1.5);
        // 兵种大书法字
        ctx.font = `900 28px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isPlayer ? C.playerInk : C.enemyInk;
        ctx.fillText(spec ? spec.char : '兵', cx + cellW / 2, cy + cellH / 2 + 2);
        // 右上角出兵倒计时 / 左上角等级标
        const secLeft = Math.max(1, Math.ceil(cell.spawnInterval - cell.spawnTimer));
        ctx.font = `700 10px ${FONT_SANS}`;
        ctx.fillStyle = rar.text;
        ctx.textAlign = 'right';
        ctx.fillText(String(secLeft), cx + cellW - 5, cy + 10);
        if (cell.level > 1) {
          ctx.textAlign = 'left';
          ctx.fillStyle = rar.color;
          ctx.fillText('L' + cell.level, cx + 4, cy + 10);
        }
      } else if (cell.kind === 'heroPart') {
        const hero = HERO_MAP[cell.heroId];
        fillRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4, '#FAF3DC');
        strokeRR(ctx, cx + 2, cy + 2, cellW - 4, cellH - 4, 4, hero ? hero.color : '#C98A2B', 2.2);
        ctx.font = `900 26px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = hero ? hero.color : C.ink;
        ctx.fillText(cell.char, cx + cellW / 2, cy + cellH / 2 + 1);
        // 角落仙标
        ctx.font = `700 9px ${FONT_SANS}`;
        ctx.fillStyle = '#8F5B14';
        ctx.textAlign = 'right';
        ctx.fillText('仙', cx + cellW - 4, cy + 10);
      } else if (cell.kind === 'heroShrine') {
        const hero = HERO_MAP[cell.heroId];
        const glow = 0.75 + Math.sin(t * 5) * 0.25;
        fillRR(ctx, cx + 1, cy + 1, cellW - 2, cellH - 2, 4, isPlayer ? '#FFF2C6' : '#FBE0EB');
        strokeRR(
          ctx,
          cx + 1.5,
          cy + 1.5,
          cellW - 3,
          cellH - 3,
          4,
          isPlayer ? `rgba(227, 138, 22, ${glow})` : `rgba(204, 46, 118, ${glow})`,
          2.6
        );
        // 若是主格显示重铸进度
        if (cell.isPrimary && cell.spawnInterval > 0) {
          const prog = Math.max(0, Math.min(1, cell.spawnTimer / cell.spawnInterval));
          ctx.fillStyle = 'rgba(247, 201, 72, 0.35)';
          ctx.fillRect(cx + 2, cy + cellH - 2 - (cellH - 4) * prog, cellW - 4, (cellH - 4) * prog);
        }
        ctx.font = `900 ${cell.compact ? 17 : 26}px ${FONT_CALLI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        strokeTextBold(
          ctx,
          cell.char,
          cx + cellW / 2,
          cy + cellH / 2 + 1,
          hero ? hero.color : '#C93A2B',
          '#FFFDF5',
          2.5
        );
      }

      // 升级/扩建瞬间高光
      if (cell.flash > 0) {
        ctx.fillStyle = `rgba(255, 244, 175, ${Math.min(0.75, cell.flash * 0.75)})`;
        ctx.fillRect(cx, cy, cellW, cellH);
      }
    }
  }

  // 4. 拖拽悬停预览高亮（合并/合体提示）
  if (hoverCell && isPlayer && draggingItem) {
    const { r, c, check } = hoverCell;
    const cx = x0 + c * cellW;
    const cy = y0 + r * cellH;
    const col = !check.ok
      ? 'rgba(220, 50, 40, 0.45)'
      : check.action === 'fuse'
      ? 'rgba(255, 198, 40, 0.65)'
      : check.action === 'merge'
      ? 'rgba(65, 175, 245, 0.58)'
      : 'rgba(110, 208, 86, 0.55)';
    fillRR(ctx, cx + 1, cy + 1, cellW - 2, cellH - 2, 4, col);
    strokeRR(ctx, cx + 1, cy + 1, cellW - 2, cellH - 2, 4, '#FFFFFF', 2.2);
  }
}

// ---------- 主营血条 ----------
export function drawBaseHpBar(ctx, x, y, w, h, hp, maxHp, isPlayer) {
  fillRR(ctx, x, y, w, h, h / 2, '#3C3230');
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  if (ratio > 0) {
    fillRR(ctx, x + 2, y + 2, (w - 4) * ratio, h - 4, (h - 4) / 2, isPlayer ? '#D94336' : '#C9362B');
  }
  strokeRR(ctx, x, y, w, h, h / 2, '#241B19', 1.6);
  // 左侧经典小红心
  ctx.save();
  ctx.translate(x, y + h / 2);
  ctx.fillStyle = '#E64238';
  ctx.strokeStyle = '#3B1612';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-10, 0, -10, -8, -4.5, -8);
  ctx.bezierCurveTo(-1.5, -8, 0, -5.5, 0, -4);
  ctx.bezierCurveTo(0, -5.5, 1.5, -8, 4.5, -8);
  ctx.bezierCurveTo(10, -8, 10, 0, 0, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // 数值
  ctx.font = `800 12px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  strokeTextBold(ctx, `${Math.ceil(hp)}/${maxHp}`, x + w / 2, y + h / 2 + 0.5, '#FFFFFF', '#2A1815', 2.6);
}

// ---------- 战场特效（神通法术与神兵爆发） ----------
export function drawBattleEffect(ctx, ef, arenaToScreenY, t = 0) {
  const progress = 1 - ef.timer / Math.max(0.01, ef.duration);
  const alpha = Math.max(0, Math.min(1, ef.timer / Math.min(0.45, ef.duration)));

  ctx.save();
  if (ef.kind === 'bamboo_scroll') {
    const sy = arenaToScreenY(ef.y);
    // 横跨全屏的封神竹简滚轴
    ctx.globalAlpha = Math.min(1, alpha * 1.4);
    fillRR(ctx, 24, sy - 16, W - 48, 32, 8, '#D9AF62');
    strokeRR(ctx, 24, sy - 16, W - 48, 32, 8, '#6B3E14', 2.5);
    // 竹简条纹与青金仙气
    ctx.strokeStyle = '#8F5B24';
    ctx.lineWidth = 1.6;
    for (let x = 44; x < W - 44; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, sy - 15);
      ctx.lineTo(x, sy + 15);
      ctx.stroke();
    }
    fillRR(ctx, 14, sy - 20, 14, 40, 4, '#6E3714');
    fillRR(ctx, W - 28, sy - 20, 14, 40, 4, '#6E3714');
    ctx.font = `900 18px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    strokeTextBold(ctx, '封 神 竹 简', W / 2, sy, '#FFF5C2', '#3B6E3D', 3.5);
  } else if (ef.kind === 'flame_phoenix') {
    const sy = arenaToScreenY(ef.y);
    const sx = ef.x;
    const flap = Math.sin(t * 24) * 14;
    ctx.globalAlpha = Math.min(1, alpha * 1.6);
    // 烈焰尾迹
    const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 68);
    g.addColorStop(0, 'rgba(255, 238, 130, 0.92)');
    g.addColorStop(0.5, 'rgba(235, 68, 28, 0.72)');
    g.addColorStop(1, 'rgba(235, 68, 28, 0)');
    circle(ctx, sx, sy, 68, g);
    // 朱雀双翼
    ctx.fillStyle = '#E63B24';
    ctx.beginPath();
    ctx.moveTo(sx, sy + ef.dir * 26);
    ctx.quadraticCurveTo(sx - 66, sy - flap, sx - 82, sy - ef.dir * 18);
    ctx.lineTo(sx, sy - ef.dir * 32);
    ctx.lineTo(sx + 82, sy - ef.dir * 18);
    ctx.quadraticCurveTo(sx + 66, sy - flap, sx, sy + ef.dir * 26);
    ctx.closePath();
    ctx.fill();
    circle(ctx, sx, sy, 14, '#FFF2A6');
  } else if (ef.kind === 'ocean_wave') {
    const sy = arenaToScreenY(ef.y);
    const r = ef.radius * (0.45 + progress * 0.65);
    ctx.globalAlpha = alpha * 0.85;
    const g = ctx.createRadialGradient(ef.x, sy, r * 0.15, ef.x, sy, r);
    g.addColorStop(0, 'rgba(180, 240, 255, 0.85)');
    g.addColorStop(0.65, 'rgba(38, 138, 214, 0.58)');
    g.addColorStop(1, 'rgba(38, 138, 214, 0)');
    circle(ctx, ef.x, sy, r, g);
    ctx.strokeStyle = '#E8FBFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ef.x, sy, r * 0.7, t * 4, t * 4 + Math.PI * 1.4);
    ctx.stroke();
  } else if (ef.kind === 'drum_buff') {
    const sy = arenaToScreenY(ef.y);
    const r = 40 + progress * 190;
    ctx.globalAlpha = alpha * 0.75;
    ctx.strokeStyle = '#F5B82E';
    ctx.lineWidth = 6 * (1 - progress * 0.6);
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
    ctx.lineWidth = ef.exclusive ? 5 : 3;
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

  // 泼墨黑金卷轴笔触
  ctx.fillStyle = 'rgba(28, 22, 20, 0.88)';
  ctx.beginPath();
  ctx.moveTo(0, y - 42);
  ctx.quadraticCurveTo(W * 0.5, y - 54, W, y - 34);
  ctx.lineTo(W, y + 38);
  ctx.quadraticCurveTo(W * 0.5, y + 50, 0, y + 34);
  ctx.closePath();
  ctx.fill();

  // 金边笔锋
  ctx.strokeStyle = banner.side === 'player' ? '#F5B82E' : '#E0528A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, y - 38);
  ctx.quadraticCurveTo(W * 0.5, y - 49, W, y - 31);
  ctx.moveTo(0, y + 31);
  ctx.quadraticCurveTo(W * 0.5, y + 46, W, y + 35);
  ctx.stroke();

  // 左侧武将大头像
  drawHeroAvatar(ctx, banner.heroId, 92, y - 2, 36);

  // 武将巨字与封神登场印记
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
  // 半透明压暗背景
  ctx.fillStyle = 'rgba(20, 18, 15, 0.58)';
  ctx.fillRect(0, 0, W, 1400);
  // 外木框
  fillRR(ctx, x - 4, y - 4, w + 8, h + 8, 18, C.woodDark);
  fillRR(ctx, x, y, w, h, 14, '#E8DFC8');
  strokeRR(ctx, x + 3, y + 3, w - 6, h - 6, 11, C.woodLight, 2);
  // 顶部标题木匾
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
  if (disabled) ctx.globalAlpha = 0.52;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  fillRR(ctx, x, y + 3, w, h, 12, 'rgba(30,18,8,0.28)');
  fillRR(ctx, x, y, w, h, 12, g);
  strokeRR(ctx, x, y, w, h, 12, border, 2.4);
  // 顶沿高光
  fillRR(ctx, x + 6, y + 3, w - 12, 4, 2, 'rgba(255,255,255,0.35)');
  if (label) {
    ctx.font = `900 ${fontSize}px ${FONT_CALLI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = textColor;
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  }
  ctx.restore();
}
