// Canvas 绘制工具与原创矢量美术（封神小将 · 无任何外部图片素材）
import { TYPES, PALETTE as C, GENERALS } from './config.js';

export const FONT_SANS =
  "'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC','Helvetica Neue',sans-serif";
export const FONT_TITLE =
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

export function drawSparkle(ctx, cx, cy, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.18, cy - r * 0.18, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.18, cy + r * 0.18, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.18, cy + r * 0.18, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.18, cy - r * 0.18, cx, cy - r);
  ctx.fill();
  ctx.restore();
}

// ---------- 颜色 ----------
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
export function mix(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---------- 文字 ----------
export function setFont(ctx, size, weight = '500', family = FONT_SANS) {
  ctx.font = `${weight} ${size}px ${family}`;
}

export function text(ctx, str, x, y, opts = {}) {
  const {
    size = 16,
    weight = '500',
    color = C.ink,
    align = 'center',
    baseline = 'middle',
    family = FONT_SANS,
    alpha = 1,
    stroke = null,
    strokeWidth = 3,
    shadow = null,
    shadowBlur = 0,
    shadowY = 0,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  setFont(ctx, size, weight, family);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetY = shadowY;
  }
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = stroke;
    ctx.strokeText(str, x, y);
    ctx.shadowColor = 'transparent';
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

// 中文按字符折行，返回新的 y
export function wrapText(ctx, str, x, y, maxWidth, lineHeight, opts = {}) {
  const size = opts.size || 15;
  const weight = opts.weight || '500';
  const family = opts.family || FONT_SANS;
  setFont(ctx, size, weight, family);
  const lines = [];
  let line = '';
  for (const ch of str) {
    if (ch === '\n') {
      lines.push(line);
      line = '';
      continue;
    }
    if (line && ctx.measureText(line + ch).width > maxWidth) {
      if ('，。！？；：、）》」』”'.includes(ch)) {
        line += ch;
        lines.push(line);
        line = '';
      } else {
        lines.push(line);
        line = ch;
      }
    } else {
      line += ch;
    }
  }
  if (line) lines.push(line);
  const align = opts.align || 'center';
  lines.forEach((ln, i) => text(ctx, ln, x, y + i * lineHeight, { ...opts, align }));
  return y + lines.length * lineHeight;
}

// ---------- 灵物图标（本地坐标约 ±15） ----------
function localScale(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
}

// 0 灵珠
function drawSpiritPearl(ctx) {
  const g = ctx.createRadialGradient(-4.5, -5, 1.5, 0, 0, 13);
  g.addColorStop(0, '#F4FDFF');
  g.addColorStop(0.38, '#8FDDF3');
  g.addColorStop(0.82, '#2FA3C7');
  g.addColorStop(1, '#1A83A8');
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, TAU);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // 珠内灵纹
  ctx.strokeStyle = 'rgba(255,255,255,.62)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 1, 6.2, 0.3, Math.PI * 1.25);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 1, 2.6, Math.PI * 1.1, Math.PI * 0.35);
  ctx.stroke();
  ctx.save();
  ctx.translate(-4.4, -4.6);
  ctx.rotate(-0.5);
  ellipse(ctx, 0, 0, 3.2, 2, 'rgba(255,255,255,.85)');
  ctx.restore();
  drawSparkle(ctx, 9.8, -9.4, 3.6, '#FFF1B8');
}

// 1 莲华
function drawLotus(ctx) {
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 5);
    ctx.translate(0, 3);
    const g = ctx.createLinearGradient(0, 0, 0, -16);
    g.addColorStop(0, '#FFC4D5');
    g.addColorStop(1, '#EF6389');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-8, -4, -7.5, -12, 0, -16);
    ctx.bezierCurveTo(7.5, -12, 8, -4, 0, 0);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  for (const a of [-0.5, 0, 0.5]) {
    ctx.save();
    ctx.rotate(a);
    ctx.translate(0, 4);
    const g = ctx.createLinearGradient(0, 0, 0, -13);
    g.addColorStop(0, '#FFF1F5');
    g.addColorStop(1, '#FF9AB5');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-6, -4, -5, -9, 0, -12);
    ctx.bezierCurveTo(5, -9, 6, -4, 0, 0);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  circle(ctx, 0, 2.5, 3.6, '#FFD66B');
  circle(ctx, 0, 2.5, 1.7, '#E79A2B');
}

// 2 混天绫
function drawRibbonIcon(ctx) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const g = ctx.createLinearGradient(-15, -12, 15, 12);
  g.addColorStop(0, '#FF8A70');
  g.addColorStop(0.5, '#E04B3A');
  g.addColorStop(1, '#AE2E21');
  ctx.strokeStyle = g;
  ctx.lineWidth = 8.4;
  ctx.beginPath();
  ctx.moveTo(-14, 11);
  ctx.bezierCurveTo(-6, 14, 0, 8, 2, 0);
  ctx.bezierCurveTo(4, -8, 9, -12, 15, -8);
  ctx.stroke();
  // 回卷的一端
  ctx.beginPath();
  ctx.moveTo(-14, 11);
  ctx.bezierCurveTo(-18, 2, -13, -6, -6, -11);
  ctx.stroke();
  // 系带小尾
  ctx.fillStyle = '#C93528';
  ctx.beginPath();
  ctx.moveTo(12, -11);
  ctx.lineTo(18, -2);
  ctx.lineTo(8, -3);
  ctx.closePath();
  ctx.fill();
  // 绸面高光
  ctx.strokeStyle = 'rgba(255,228,196,.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-13, 10);
  ctx.bezierCurveTo(-6, 12, 0, 7, 2, 0);
  ctx.bezierCurveTo(4, -7, 8, -10, 12, -8);
  ctx.stroke();
  ctx.restore();
  drawSparkle(ctx, 13, -12.5, 3.2, '#FFE7A8');
}

// 3 乾坤圈
function drawQianKun(ctx) {
  ctx.save();
  ctx.lineCap = 'round';
  const g = ctx.createLinearGradient(-11, -11, 11, 11);
  g.addColorStop(0, '#FFF0B0');
  g.addColorStop(0.45, '#E9A82D');
  g.addColorStop(1, '#B97714');
  ctx.strokeStyle = g;
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.arc(0, 0, 10.2, 0, TAU);
  ctx.stroke();
  // 外缘描边
  ctx.strokeStyle = 'rgba(140,85,15,.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 12.9, 0, TAU);
  ctx.stroke();
  // 高光
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 10.2, -2.55, -1.35);
  ctx.stroke();
  // 金珠
  circle(ctx, 9.6, 9.6, 2.2, '#F7D36B');
  ctx.restore();
  drawSparkle(ctx, 11.5, -10.5, 3.8, '#FFE9A8');
}

function drawWheelFlame(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-6, -5, -4, -13, 2, -17);
  ctx.bezierCurveTo(1, -11, 7, -10, 5, -3);
  ctx.bezierCurveTo(4, 0, 2, 1, 0, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, -17);
  g.addColorStop(0, '#FF7A2E');
  g.addColorStop(0.6, '#FFB03A');
  g.addColorStop(1, '#FFE27A');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

// 4 风火轮
function drawWindFire(ctx) {
  drawWheelFlame(ctx, -9, -4, 0.72, -0.58);
  drawWheelFlame(ctx, 9, -4, 0.72, 0.58);
  drawWheelFlame(ctx, 0, -8, 0.6, 0);
  // 轮身
  ctx.strokeStyle = '#D9531E';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, 3.4, 11.3, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#FFB03A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 3.4, 11.3, -2.6, -1.1);
  ctx.stroke();
  // 轮辐
  ctx.strokeStyle = '#E9A62B';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 4, 3.4 + Math.sin(a) * 4);
    ctx.lineTo(Math.cos(a) * 10, 3.4 + Math.sin(a) * 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-Math.cos(a) * 4, 3.4 - Math.sin(a) * 4);
    ctx.lineTo(-Math.cos(a) * 10, 3.4 - Math.sin(a) * 10);
    ctx.stroke();
  }
  circle(ctx, 0, 3.4, 4.1, '#FFE08A');
  circle(ctx, 0, 3.4, 1.9, '#C55717');
}

// 5 封神令
function drawEdict(ctx) {
  for (const y of [-13.5, 13.5]) {
    fillRR(ctx, -15, y - 3, 30, 6, 3, '#C98F26');
    fillRR(ctx, -15, y - 3, 30, 3, 1.5, '#F5CC65');
    circle(ctx, -15.5, y, 2.6, '#E9B242');
    circle(ctx, 15.5, y, 2.6, '#E9B242');
  }
  const g = ctx.createLinearGradient(0, -10, 0, 10);
  g.addColorStop(0, '#9A84E2');
  g.addColorStop(1, '#6B52BC');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-11, -11);
  ctx.lineTo(11, -11);
  ctx.bezierCurveTo(9, -4, 9, 4, 11, 11);
  ctx.lineTo(-11, 11);
  ctx.bezierCurveTo(-9, 4, -9, -4, -11, -11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-8.5, -8);
  ctx.lineTo(-8.5, 8);
  ctx.stroke();
  ctx.save();
  setFont(ctx, 14, '800', FONT_TITLE);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFE9A8';
  ctx.fillText('封', 0, 0.5);
  ctx.restore();
  drawSparkle(ctx, 11, -15, 3, '#FFE7A8');
}

const ICON_FN = [drawSpiritPearl, drawLotus, drawRibbonIcon, drawQianKun, drawWindFire, drawEdict];

export function drawIcon(ctx, type, cx, cy, s = 1) {
  const fn = ICON_FN[type];
  if (!fn) return;
  localScale(ctx, cx, cy, s);
  fn(ctx);
  ctx.restore();
}

// 七彩莲（特殊灵物：五连生成，清除同色）
function drawRainbowLotus(ctx, cx, cy, s) {
  localScale(ctx, cx, cy, s);
  const cols = ['#FF8A9B', '#FFB84D', '#FFE067', '#7BD88F', '#5CC0F2', '#A98BFF'];
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 6);
    ctx.translate(0, 3);
    const g = ctx.createLinearGradient(0, 0, 0, -15);
    g.addColorStop(0, cols[i]);
    g.addColorStop(1, '#FFFFFF');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-8, -4, -7.5, -11, 0, -15);
    ctx.bezierCurveTo(7.5, -11, 8, -4, 0, 0);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = cols[i];
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
  circle(ctx, 0, 0, 5.4, '#FFFDF5');
  circle(ctx, 0, 0, 3.2, '#FFE08A');
  ctx.save();
  ctx.fillStyle = '#FFF8E6';
  drawStar(ctx, 0, 0, 2.6, 1.2);
  ctx.fill();
  ctx.restore();
  drawSparkle(ctx, -16, -13, 3.6, '#FFFFFF', 0.95);
  drawSparkle(ctx, 16, 9, 3, '#FFFFFF', 0.85);
  ctx.restore();
}

function drawLineOverlay(ctx, dir) {
  ctx.save();
  if (dir === 'v') ctx.rotate(Math.PI / 2);
  ctx.strokeStyle = '#FFE27A';
  ctx.shadowColor = '#E99A1F';
  ctx.shadowBlur = 5;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const y of [-20, 20]) {
    ctx.beginPath();
    ctx.moveTo(-11, y);
    ctx.lineTo(11, y);
    ctx.moveTo(-7, y - 3.6);
    ctx.lineTo(-11.4, y);
    ctx.lineTo(-7, y + 3.6);
    ctx.moveTo(7, y - 3.6);
    ctx.lineTo(11.4, y);
    ctx.lineTo(7, y + 3.6);
    ctx.stroke();
  }
  ctx.restore();
}

// 番天印（3×3 爆炸）叠加效果
function drawBombOverlay(ctx) {
  ctx.save();
  ctx.shadowColor = '#F2A72E';
  ctx.shadowBlur = 6;
  ctx.strokeStyle = '#FFD866';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 20.6, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#FFE27A';
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    ctx.beginPath();
    ctx.arc(sx * 17.5, sy * 17.5, 2.3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// 单个灵物方块：本地居中绘制
export function drawTile(ctx, tile, cx, cy, size, opts = {}) {
  const { selected = false, hint = 0 } = opts;
  const T = tile.type >= 0 ? TYPES[tile.type] : null;
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  if (tile.rot) ctx.rotate(tile.rot);
  const sc = (tile.scale ?? 1) * (selected ? 1.09 : 1);
  ctx.scale(sc, sc);
  ctx.globalAlpha *= tile.alpha ?? 1;

  // 选中光环
  if (selected) {
    ctx.save();
    ctx.shadowColor = 'rgba(233,166,43,.9)';
    ctx.shadowBlur = 16;
    fillRR(ctx, -half - 2, -half - 2, size + 4, size + 4, 16, 'rgba(255,220,130,.55)');
    ctx.restore();
  }

  // 底部投影
  ctx.save();
  ctx.shadowColor = 'rgba(110,60,35,.20)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  fillRR(ctx, -half, -half, size, size, 14, tile.special === 'rainbow' ? '#FFF2DC' : T ? T.light : '#EEE');
  ctx.restore();

  // 渐变底色
  const bg = ctx.createLinearGradient(0, -half, 0, half);
  if (tile.special === 'rainbow') {
    bg.addColorStop(0, '#FFF9E8');
    bg.addColorStop(0.5, '#FFEBF0');
    bg.addColorStop(1, '#E7F1FF');
  } else if (T) {
    bg.addColorStop(0, mix(T.light, '#FFFFFF', 0.7));
    bg.addColorStop(1, T.light);
  }
  fillRR(ctx, -half, -half, size, size, 14, bg);

  // 顶部高光 + 描边
  ctx.save();
  rr(ctx, -half, -half, size, size, 14);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.fillRect(-half, -half, size, size * 0.34);
  ctx.restore();
  rr(ctx, -half + 0.8, -half + 0.8, size - 1.6, size - 1.6, 13.2);
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (tile.special === 'rainbow') {
    drawRainbowLotus(ctx, 0, 0, size / 50);
  } else {
    if (tile.special === 'bomb') {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 25);
      g.addColorStop(0, 'rgba(255,213,92,.55)');
      g.addColorStop(1, 'rgba(255,213,92,0)');
      circle(ctx, 0, 0, 25, g);
    }
    drawIcon(ctx, tile.type, 0, -1, size / 50);
    if (tile.special === 'h' || tile.special === 'v') drawLineOverlay(ctx, tile.special);
    if (tile.special === 'bomb') drawBombOverlay(ctx);
  }

  // 提示呼吸圈
  if (hint > 0) {
    ctx.save();
    ctx.globalAlpha *= hint;
    ctx.strokeStyle = '#FFC53D';
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(255,197,61,.9)';
    ctx.shadowBlur = 10;
    rr(ctx, -half - 2.5 - hint * 1.5, -half - 2.5 - hint * 1.5, size + 5 + hint * 3, size + 5 + hint * 3, 17);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// ---------- 按钮 ----------
export function drawButton(ctx, b) {
  const { x, y, w, h, label, sub, style = 'primary', pressed = false, disabled = false, size = 20 } = b;
  const s = pressed ? 0.965 : 1;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(s, s);
  ctx.translate(-w / 2, -h / 2);
  const alpha = disabled ? 0.55 : 1;
  ctx.globalAlpha *= alpha;

  const styles = {
    primary: { top: '#FF7F5C', bottom: '#DE4A32', lip: '#AB3523', text: '#FFF8EC', edge: null },
    jade: { top: '#5DB8A8', bottom: '#2F8579', lip: '#1F635A', text: '#F4FFF9', edge: null },
    secondary: { top: '#FFFBF2', bottom: '#FBEBD5', lip: '#E2BF99', text: C.ink, edge: '#E6C7A4' },
    ghost: {
      top: 'rgba(255,251,242,.85)',
      bottom: 'rgba(251,235,213,.85)',
      lip: 'rgba(226,191,153,.7)',
      text: C.ink,
      edge: '#E6C7A4',
    },
    gold: { top: '#FFD777', bottom: '#F0A92F', lip: '#C07F18', text: '#4A2A20', edge: null },
  };
  const st = styles[style] || styles.primary;
  const r = Math.min(h / 2, 26);

  if (st.lip) fillRR(ctx, 0, 3, w, h, r, st.lip);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, st.top);
  g.addColorStop(1, st.bottom);
  ctx.save();
  if (style === 'primary' || style === 'jade') {
    ctx.shadowColor = 'rgba(90,45,25,.28)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
  }
  fillRR(ctx, 0, 0, w, h, r, g);
  ctx.restore();
  if (st.edge) strokeRR(ctx, 0.75, 0.75, w - 1.5, h - 1.5, r, st.edge, 1.5);
  ctx.save();
  rr(ctx, 0, 0, w, h, r);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.fillRect(0, 0, w, h * 0.45);
  ctx.restore();

  const ty = sub ? h * 0.4 : (h - 2) / 2;
  text(ctx, label, w / 2, ty, { size, weight: '700', color: st.text, baseline: 'middle' });
  if (sub) {
    text(ctx, sub, w / 2, h * 0.69, {
      size: 12,
      weight: '500',
      color: style === 'primary' || style === 'jade' ? 'rgba(255,248,236,.88)' : C.inkSoft,
      baseline: 'middle',
    });
  }
  ctx.restore();
}

// ---------- 主视觉：小将哪吒 ----------
function drawFireWheel(ctx, x, y, r, t, phase) {
  ctx.save();
  ctx.translate(x, y);
  // 火焰
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i - 2) * 0.55;
    const flick = 0.75 + 0.25 * Math.sin(t * 7 + i * 1.3 + phase);
    const fx = Math.cos(a) * (r + 2);
    const fy = Math.sin(a) * (r + 1);
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(a + Math.PI / 2);
    ctx.scale(0.55 * flick, 0.55 * flick);
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-9, 2, -6, -8, 1, -15);
    ctx.bezierCurveTo(1, -7, 9, -6, 6, 2);
    ctx.bezierCurveTo(4, 6, 2, 8, 0, 8);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 8, 0, -15);
    g.addColorStop(0, '#FF6A2A');
    g.addColorStop(0.55, '#FFA93A');
    g.addColorStop(1, '#FFE27A');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  // 轮
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#FF9A52');
  g.addColorStop(1, '#C94415');
  ctx.strokeStyle = g;
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#FFE08A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, -2.5, -1.2);
  ctx.stroke();
  // 轮辐
  ctx.strokeStyle = '#E9A62B';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4 + t * 1.2 + phase;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
    ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-Math.cos(a) * 4, -Math.sin(a) * 4);
    ctx.lineTo(-Math.cos(a) * (r - 3), -Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  circle(ctx, 0, 0, r * 0.27, '#FFE9A8');
  circle(ctx, 0, 0, r * 0.13, '#C55717');
  ctx.restore();
}

function drawNezhaRibbon(ctx, t) {
  const sway = Math.sin(t * 2.1) * 6;
  const sway2 = Math.sin(t * 2.1 + 1.1) * 7;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const g = ctx.createLinearGradient(-90, 20, 80, 60);
  g.addColorStop(0, '#FF7660');
  g.addColorStop(0.5, '#DA4733');
  g.addColorStop(1, '#B33224');
  ctx.strokeStyle = g;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-24, 26);
  ctx.bezierCurveTo(-56, 14 + sway, -84, 40 + sway2, -64, 62 + sway * 0.4);
  ctx.bezierCurveTo(-48, 78, -18, 62, 2, 60);
  ctx.bezierCurveTo(26, 60, 52, 76, 70, 54 + sway);
  ctx.bezierCurveTo(86, 34 + sway2, 76, 10 + sway, 66, 6 + sway);
  ctx.stroke();
  // 高光丝带
  ctx.strokeStyle = 'rgba(255,224,188,.42)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-58, 26 + sway * 0.5);
  ctx.bezierCurveTo(-76, 46 + sway2 * 0.5, -56, 64, -34, 64);
  ctx.stroke();
  // 飘带尾端
  ctx.fillStyle = '#C93528';
  ctx.beginPath();
  ctx.moveTo(-70, 58 + sway * 0.3);
  ctx.quadraticCurveTo(-88, 68 + sway2, -94, 54 + sway2);
  ctx.quadraticCurveTo(-80, 56, -72, 48);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(64, 10 + sway);
  ctx.quadraticCurveTo(86, 4 + sway2, 92, -8 + sway);
  ctx.quadraticCurveTo(76, -6 + sway, 62, -2 + sway);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawNezha(ctx, cx, cy, t, scale = 1) {
  // 地面投影
  ctx.save();
  ellipse(ctx, cx, cy + 100 * scale, 64 * scale, 12 * scale, 'rgba(80,35,20,.18)');
  ctx.restore();

  const bob = Math.sin(t * 2.1) * 4;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);

  // 混天绫（身后）
  drawNezhaRibbon(ctx, t);

  // 风火轮
  drawFireWheel(ctx, -26, 82, 18, t, 0);
  drawFireWheel(ctx, 26, 82, 18, t, 1.4);

  // 火尖枪
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#6E3A26';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(35, 64);
  ctx.lineTo(60, -50);
  ctx.stroke();
  ctx.strokeStyle = '#C98F26';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(35, 64);
  ctx.lineTo(39, 50);
  ctx.stroke();
  // 红缨
  ctx.fillStyle = '#E04B3A';
  ctx.beginPath();
  ctx.moveTo(60, -40);
  ctx.bezierCurveTo(52, -34, 50, -24, 57, -16 + Math.sin(t * 3) * 2);
  ctx.bezierCurveTo(60, -25, 64, -31, 63, -40);
  ctx.closePath();
  ctx.fill();
  // 枪尖（火焰形）
  const fg = ctx.createLinearGradient(60, -66, 60, -40);
  fg.addColorStop(0, '#FFE27A');
  fg.addColorStop(0.5, '#FFA53A');
  fg.addColorStop(1, '#E04B3A');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(61, -68);
  ctx.bezierCurveTo(70, -55, 68, -47, 61, -41);
  ctx.bezierCurveTo(54, -47, 52, -56, 61, -68);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFE9A8';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();

  // 腿与靴
  fillRR(ctx, -33, 50, 15, 28, 7.5, '#4A3340');
  fillRR(ctx, 18, 50, 15, 28, 7.5, '#4A3340');
  ellipse(ctx, -26, 78, 14.5, 8.5, '#3A2A2E');
  ellipse(ctx, 26, 78, 14.5, 8.5, '#3A2A2E');
  fillRR(ctx, -39, 72.5, 26, 5, 2.5, '#E9A62B');
  fillRR(ctx, 13, 72.5, 26, 5, 2.5, '#E9A62B');

  // 左臂（举乾坤圈）
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#F0644A';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-22, 24);
  ctx.quadraticCurveTo(-39, 25, -49, 9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,35,25,.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, 30);
  ctx.quadraticCurveTo(-40, 31, -50, 15);
  ctx.stroke();
  circle(ctx, -51, 5, 7.4, '#FFE5CE');
  // 乾坤圈
  ctx.save();
  ctx.translate(-62, -7);
  ctx.rotate(-0.25 + Math.sin(t * 2) * 0.05);
  ctx.strokeStyle = '#E9A62B';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#FFE9A8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 12, -2.5, -1.2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140,85,15,.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 14.6, 0.3, 1.9);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // 身体（红衣金边）
  const bg = ctx.createLinearGradient(0, 8, 0, 56);
  bg.addColorStop(0, '#FF7658');
  bg.addColorStop(1, '#D2402E');
  ctx.beginPath();
  ctx.moveTo(-23, 16);
  ctx.quadraticCurveTo(-31, 14, -31, 27);
  ctx.lineTo(-29, 46);
  ctx.quadraticCurveTo(-28, 54, -16, 55);
  ctx.lineTo(16, 55);
  ctx.quadraticCurveTo(28, 54, 29, 46);
  ctx.lineTo(31, 27);
  ctx.quadraticCurveTo(31, 14, 23, 16);
  ctx.quadraticCurveTo(12, 8, 0, 8);
  ctx.quadraticCurveTo(-12, 8, -23, 16);
  ctx.closePath();
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = '#7E2A1F';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // 胸前莲纹护心镜
  circle(ctx, 0, 32, 12.5, '#FFF1D8');
  ctx.strokeStyle = '#E9A62B';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 32, 12.5, 0, TAU);
  ctx.stroke();
  for (const a of [-0.6, 0, 0.6]) {
    ctx.save();
    ctx.translate(0, 35);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-3.2, -4.4, 0, -8.6);
    ctx.quadraticCurveTo(3.2, -4.4, 0, 0);
    ctx.fillStyle = a === 0 ? '#E0523A' : '#F2905A';
    ctx.fill();
    ctx.restore();
  }
  // 金腰带
  fillRR(ctx, -29, 45, 58, 7.5, 3.7, '#E9A62B');
  strokeRR(ctx, -29, 45, 58, 7.5, 3.7, '#9C6714', 1.2);
  circle(ctx, 0, 48.7, 3.4, '#FFE08A');
  ctx.strokeStyle = '#9C6714';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 48.7, 3.4, 0, TAU);
  ctx.stroke();

  // 右臂（握枪）
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#F0644A';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(22, 24);
  ctx.quadraticCurveTo(38, 26, 44, 36);
  ctx.stroke();
  circle(ctx, 43, 38, 7, '#FFE5CE');
  ctx.restore();

  // 头部
  ctx.save();
  ctx.translate(0, -16 + Math.sin(t * 2.1 + 0.4) * 1.6);

  // 耳朵
  circle(ctx, -38, 4, 7, '#FFD9BC');
  circle(ctx, 38, 4, 7, '#FFD9BC');

  // 丸子头
  for (const sx of [-1, 1]) {
    circle(ctx, sx * 29, -37, 14, '#3A2A2A');
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(sx * 29, -37, 8.5, Math.PI * 1.05, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
    // 红色发带
    ctx.save();
    ctx.translate(sx * 29, -24);
    ctx.rotate(sx * 0.25);
    fillRR(ctx, -10, -3.5, 20, 7, 3.5, '#E04B3A');
    ctx.restore();
    // 发带飘尾
    const sway = Math.sin(t * 3 + sx) * 4;
    ctx.fillStyle = '#E04B3A';
    ctx.beginPath();
    ctx.moveTo(sx * 37, -26);
    ctx.quadraticCurveTo(sx * 48 + sway, -24, sx * 53 + sway, -10);
    ctx.quadraticCurveTo(sx * 42 + sway, -17, sx * 36, -20);
    ctx.closePath();
    ctx.fill();
  }

  // 脸
  const skin = ctx.createLinearGradient(0, -38, 0, 28);
  skin.addColorStop(0, '#FFEDDC');
  skin.addColorStop(1, '#FFD4B4');
  ctx.beginPath();
  ctx.arc(0, 0, 39, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.strokeStyle = '#5B3527';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 刘海与头发
  ctx.fillStyle = '#3A2A2A';
  ctx.beginPath();
  ctx.moveTo(-37, -6);
  ctx.bezierCurveTo(-40, -32, -22, -42, 0, -42);
  ctx.bezierCurveTo(22, -42, 40, -32, 37, -6);
  ctx.bezierCurveTo(32, -16, 24, -22, 15, -25);
  ctx.bezierCurveTo(8, -18, -6, -17, -18, -25);
  ctx.bezierCurveTo(-27, -21, -33, -14, -37, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2A1D1D';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // 鬓角
  ctx.fillStyle = '#3A2A2A';
  ctx.beginPath();
  ctx.moveTo(-37, -7);
  ctx.quadraticCurveTo(-36, 8, -30, 15);
  ctx.quadraticCurveTo(-32, 3, -31, -9);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(37, -7);
  ctx.quadraticCurveTo(36, 8, 30, 15);
  ctx.quadraticCurveTo(32, 3, 31, -9);
  ctx.closePath();
  ctx.fill();

  // 眉心火印
  ctx.fillStyle = '#E04B3A';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.bezierCurveTo(4.5, -23, 6.5, -20, 3.2, -16.5);
  ctx.bezierCurveTo(1, -18.5, 0, -18.5, -1.5, -16.5);
  ctx.bezierCurveTo(-4.5, -19.5, -4.5, -24, 0, -28);
  ctx.closePath();
  ctx.fill();
  circle(ctx, 0, -12, 2.4, '#E04B3A');

  // 眼睛
  const blink = t % 3.4 > 3.25 ? 0.14 : 1;
  for (const sx of [-1, 1]) {
    ctx.save();
    ctx.translate(sx * 15, 2);
    ellipse(ctx, 0, 0, 6, 7.6 * blink, '#3A2622');
    if (blink > 0.5) {
      circle(ctx, -1.8, -2.8, 2.3, '#FFFFFF');
      circle(ctx, 2, 2.2, 1.1, 'rgba(255,255,255,.65)');
    }
    ctx.restore();
    ellipse(ctx, sx * 26, 13, 6.5, 3.8, 'rgba(240,115,115,.42)');
  }
  // 自信的笑
  ctx.fillStyle = '#7A2E2A';
  ctx.beginPath();
  ctx.moveTo(-7, 14);
  ctx.quadraticCurveTo(0, 16.5, 7, 14);
  ctx.quadraticCurveTo(5, 23, 0, 23);
  ctx.quadraticCurveTo(-5, 23, -7, 14);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 0, 21.4, 3.1, 1.7, '#F28A7A');
  ctx.restore();

  // 混天绫（身前斜披）
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#E04B3A';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-30, 18);
  ctx.quadraticCurveTo(-6, 40, 30, 27);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,224,188,.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-26, 19);
  ctx.quadraticCurveTo(-6, 37, 27, 26);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// ---------- 封神小将头像（圆形） ----------
const HAIR = '#3A2A2A';
const SKIN = '#FFE8D3';

function avatarFace(ctx, opts = {}) {
  const { mouth = 'smile', eyes = '#3A2622' } = opts;
  // 耳朵
  ellipse(ctx, -17, 4, 3.6, 5, '#FFDDC0');
  ellipse(ctx, 17, 4, 3.6, 5, '#FFDDC0');
  // 脸
  ellipse(ctx, 0, 3, 17, 17.5, SKIN);
  ctx.strokeStyle = 'rgba(91,53,39,.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 3, 17, 17.5, 0, 0, TAU);
  ctx.stroke();
  // 腮红
  ellipse(ctx, -11, 11.5, 3.8, 2.3, 'rgba(240,118,118,.38)');
  ellipse(ctx, 11, 11.5, 3.8, 2.3, 'rgba(240,118,118,.38)');
  // 眼睛
  for (const sx of [-1, 1]) {
    ellipse(ctx, sx * 6.6, 5, 2.5, 3.2, eyes);
    circle(ctx, sx * 6.6 - 0.8, 3.8, 0.95, '#FFFFFF');
  }
  // 嘴
  ctx.strokeStyle = '#6B3B2C';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mouth === 'open') {
    ctx.arc(0, 10.2, 3.3, 0.12, Math.PI - 0.12);
    ctx.fillStyle = '#7A2E2A';
    ctx.fill();
  } else {
    ctx.arc(0, 10.8, 3.3, 0.16, Math.PI - 0.16);
    ctx.stroke();
  }
}

function hairCap(ctx, color, top = -21) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-19, 0);
  ctx.bezierCurveTo(-21, -15, -12, top, 0, top);
  ctx.bezierCurveTo(12, top, 21, -15, 19, 0);
  ctx.bezierCurveTo(13, -8, 6, -9, 0, -8);
  ctx.bezierCurveTo(-6, -9, -13, -8, -19, 0);
  ctx.closePath();
  ctx.fill();
}

function avatarNezha(ctx) {
  // 丸子头
  for (const sx of [-1, 1]) {
    circle(ctx, sx * 15, -16, 7.6, HAIR);
    ctx.save();
    ctx.translate(sx * 15, -9.5);
    ctx.rotate(sx * 0.2);
    fillRR(ctx, -6.5, -2.4, 13, 4.8, 2.4, '#E04B3A');
    ctx.restore();
  }
  hairCap(ctx, HAIR, -22);
  avatarFace(ctx, { mouth: 'open' });
  ctx.fillStyle = '#E04B3A';
  ctx.beginPath();
  ctx.moveTo(0, -7.5);
  ctx.bezierCurveTo(2.6, -5, 3.4, -3.3, 1.8, -1.6);
  ctx.bezierCurveTo(0.6, -2.6, -0.6, -2.6, -1.8, -1.6);
  ctx.bezierCurveTo(-3.4, -3.3, -2.4, -5.4, 0, -7.5);
  ctx.closePath();
  ctx.fill();
}

function avatarYangjian(ctx) {
  // 银蓝头盔与三尖冠
  hairCap(ctx, '#62808E', -20);
  const g = ctx.createLinearGradient(0, -24, 0, -4);
  g.addColorStop(0, '#E8F2F7');
  g.addColorStop(1, '#8FA9B8');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-19, -3);
  ctx.bezierCurveTo(-20, -17, -10, -24, 0, -24);
  ctx.bezierCurveTo(10, -24, 20, -17, 19, -3);
  ctx.bezierCurveTo(10, -10, -10, -10, -19, -3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#657E8C';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // 三尖金冠
  ctx.fillStyle = '#E9A62B';
  ctx.beginPath();
  ctx.moveTo(-7, -21);
  ctx.lineTo(-5, -29);
  ctx.lineTo(-1, -23);
  ctx.lineTo(0, -31);
  ctx.lineTo(1, -23);
  ctx.lineTo(5, -29);
  ctx.lineTo(7, -21);
  ctx.closePath();
  ctx.fill();
  circle(ctx, 0, -23, 2.2, '#E0523A');
  // 天眼
  ellipse(ctx, 0, -3.4, 2.4, 3.7, '#FFF3C4');
  ctx.strokeStyle = '#A56A16';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(0, -3.4, 2.4, 3.7, 0, 0, TAU);
  ctx.stroke();
  circle(ctx, 0, -3.4, 1.0, '#6B4A12');
  avatarFace(ctx);
}

function avatarLeizhenzi(ctx) {
  // 风雷双翼
  for (const sx of [-1, 1]) {
    ctx.save();
    ctx.scale(sx, 1);
    ctx.fillStyle = '#5C8FE6';
    ctx.beginPath();
    ctx.moveTo(20, 12);
    ctx.quadraticCurveTo(31, 4, 32, -8);
    ctx.quadraticCurveTo(27, 0, 24, -1);
    ctx.quadraticCurveTo(27, 9, 18, 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9CC0F8';
    ctx.beginPath();
    ctx.moveTo(22, 12);
    ctx.quadraticCurveTo(29, 7, 31, -2);
    ctx.quadraticCurveTo(27, 3, 24, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // 蓝色尖发
  ctx.fillStyle = '#3E6FD0';
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(-18, -10);
  ctx.lineTo(-10, -18);
  ctx.lineTo(-8, -25);
  ctx.lineTo(-1, -19);
  ctx.lineTo(3, -28);
  ctx.lineTo(8, -19);
  ctx.lineTo(15, -24);
  ctx.lineTo(14, -14);
  ctx.lineTo(19, -6);
  ctx.lineTo(19, 0);
  ctx.bezierCurveTo(12, -8, -12, -8, -18, 0);
  ctx.closePath();
  ctx.fill();
  avatarFace(ctx, { mouth: 'open' });
  // 额头闪电印记
  ctx.strokeStyle = '#FFD34D';
  ctx.lineWidth = 1.7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(1.5, -8.5);
  ctx.lineTo(-1.5, -5);
  ctx.lineTo(1.5, -5);
  ctx.lineTo(-1, -1.5);
  ctx.stroke();
}

function avatarTuxingsun(ctx) {
  // 土布头巾
  hairCap(ctx, '#8A6238', -20);
  ctx.fillStyle = '#A87B4A';
  ctx.beginPath();
  ctx.moveTo(-18, -4);
  ctx.quadraticCurveTo(0, -13, 18, -4);
  ctx.quadraticCurveTo(0, -7.5, -18, -4);
  ctx.closePath();
  ctx.fill();
  // 头巾结
  ctx.fillStyle = '#8A6238';
  ctx.beginPath();
  ctx.moveTo(13, -17);
  ctx.quadraticCurveTo(21, -23, 23, -17);
  ctx.quadraticCurveTo(18, -14, 13, -17);
  ctx.closePath();
  ctx.fill();
  avatarFace(ctx, { mouth: 'open' });
  // 脸颊泥土印
  ellipse(ctx, 12.5, 10.5, 2.4, 1.5, 'rgba(150,105,60,.45)', 0.4);
}

function avatarHuangtianhua(ctx) {
  // 金盔红缨
  hairCap(ctx, HAIR, -20);
  const g = ctx.createLinearGradient(0, -22, 0, -3);
  g.addColorStop(0, '#FFE08A');
  g.addColorStop(1, '#D09122');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-19, -3);
  ctx.bezierCurveTo(-20, -16, -11, -23, 0, -23);
  ctx.bezierCurveTo(11, -23, 20, -16, 19, -3);
  ctx.bezierCurveTo(10, -9, -10, -9, -19, -3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#A56A16';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // 红缨
  ctx.fillStyle = '#E0523A';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.quadraticCurveTo(-6, -30, 0, -33);
  ctx.quadraticCurveTo(7, -29, 2, -22);
  ctx.closePath();
  ctx.fill();
  circle(ctx, 0, -13, 2.3, '#E0523A');
  avatarFace(ctx);
}

function avatarDengchanyu(ctx) {
  // 长发
  ctx.fillStyle = '#3B2A2F';
  ctx.beginPath();
  ctx.moveTo(-19, -2);
  ctx.bezierCurveTo(-24, 10, -24, 20, -18, 26);
  ctx.lineTo(-12, 26);
  ctx.bezierCurveTo(-17, 16, -17, 6, -16, -2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(19, -2);
  ctx.bezierCurveTo(24, 10, 24, 20, 18, 26);
  ctx.lineTo(12, 26);
  ctx.bezierCurveTo(17, 16, 17, 6, 16, -2);
  ctx.closePath();
  ctx.fill();
  hairCap(ctx, '#3B2A2F', -21);
  // 高马尾（甩向右上方）+ 红发带
  ctx.save();
  ctx.translate(15, -19);
  ctx.rotate(0.68);
  ellipse(ctx, 0, -9, 6.4, 13, '#3B2A2F');
  ellipse(ctx, -1.5, -13, 2, 6, 'rgba(255,255,255,.16)');
  fillRR(ctx, -6.5, -3.2, 13, 4.2, 2.1, '#E0523A');
  ctx.restore();
  // 金簪
  ctx.strokeStyle = '#E9A62B';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(9, -13);
  ctx.lineTo(21, -9);
  ctx.stroke();
  circle(ctx, 22, -8.6, 2.2, '#4FB7A6');
  avatarFace(ctx);
  // 眼尾睫线
  ctx.strokeStyle = '#3A2622';
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 8.4, 2.6);
    ctx.lineTo(sx * 10.4, 1.8);
    ctx.stroke();
  }
}

function avatarLongji(ctx) {
  // 瑶池长发
  ctx.fillStyle = '#2F3D55';
  ctx.beginPath();
  ctx.moveTo(-19, -3);
  ctx.bezierCurveTo(-26, 10, -25, 22, -19, 29);
  ctx.lineTo(-11, 29);
  ctx.bezierCurveTo(-17, 18, -17, 7, -16, -3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(19, -3);
  ctx.bezierCurveTo(26, 10, 25, 22, 19, 29);
  ctx.lineTo(11, 29);
  ctx.bezierCurveTo(17, 18, 17, 7, 16, -3);
  ctx.closePath();
  ctx.fill();
  hairCap(ctx, '#2F3D55', -22);
  // 金冠
  ctx.fillStyle = '#E9A62B';
  ctx.beginPath();
  ctx.moveTo(-7, -19);
  ctx.lineTo(-5, -26);
  ctx.lineTo(-1, -21);
  ctx.lineTo(0, -28);
  ctx.lineTo(1, -21);
  ctx.lineTo(5, -26);
  ctx.lineTo(7, -19);
  ctx.closePath();
  ctx.fill();
  circle(ctx, 0, -20, 2.2, '#6FC6E8');
  avatarFace(ctx);
  // 额间蓝宝与碧玉耳坠
  ctx.save();
  ctx.translate(0, -8.5);
  ctx.rotate(Math.PI / 4);
  fillRR(ctx, -2.1, -2.1, 4.2, 4.2, 1, '#6FC6E8');
  ctx.restore();
  circle(ctx, -17, 12, 1.9, '#6FC6E8');
  circle(ctx, 17, 12, 1.9, '#6FC6E8');
}

function avatarJinzha(ctx) {
  // 发髻
  circle(ctx, 0, -22, 6.5, HAIR);
  hairCap(ctx, HAIR, -21);
  // 金箍
  const g = ctx.createLinearGradient(-17, 0, 17, 0);
  g.addColorStop(0, '#FFE08A');
  g.addColorStop(1, '#D09122');
  fillRR(ctx, -17.5, -12.5, 35, 4.6, 2.3, g);
  circle(ctx, 0, -10.2, 2.5, '#E0523A');
  avatarFace(ctx);
}

function avatarMuzha(ctx) {
  circle(ctx, 0, -22, 6.5, HAIR);
  hairCap(ctx, HAIR, -21);
  // 碧色抹额
  fillRR(ctx, -17.5, -12.5, 35, 4.6, 2.3, '#3E9C63');
  ctx.fillStyle = '#2F8552';
  ctx.beginPath();
  ctx.moveTo(16, -12);
  ctx.lineTo(23, -9);
  ctx.lineTo(22, -3);
  ctx.lineTo(15, -8);
  ctx.closePath();
  ctx.fill();
  circle(ctx, 0, -10.2, 2.3, '#FFE08A');
  avatarFace(ctx);
}

function avatarJiangziya(ctx) {
  // 白发发髻与玉簪
  circle(ctx, 0, -22, 7, '#EFE9DF');
  hairCap(ctx, '#EFE9DF', -21);
  ctx.strokeStyle = '#3E9B8F';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -24);
  ctx.lineTo(9, -21);
  ctx.stroke();
  // 慈眉
  ctx.strokeStyle = '#F4EFE6';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 4.2, 0.6);
    ctx.quadraticCurveTo(sx * 6.8, -1.4, sx * 9.4, 0.6);
    ctx.stroke();
  }
  avatarFace(ctx);
  // 白须
  ctx.fillStyle = '#F4EFE6';
  ctx.beginPath();
  ctx.moveTo(-10, 14);
  ctx.quadraticCurveTo(-9, 28, 0, 31);
  ctx.quadraticCurveTo(9, 28, 10, 14);
  ctx.quadraticCurveTo(5, 17, 0, 14);
  ctx.quadraticCurveTo(-5, 17, -10, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,100,80,.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // 八字胡
  ctx.strokeStyle = '#F4EFE6';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, 12.5);
  ctx.quadraticCurveTo(-1, 11, 0, 12.5);
  ctx.quadraticCurveTo(1, 11, 5, 12.5);
  ctx.stroke();
}

const AVATAR_FN = {
  nezha: avatarNezha,
  yangjian: avatarYangjian,
  leizhenzi: avatarLeizhenzi,
  tuxingsun: avatarTuxingsun,
  huangtianhua: avatarHuangtianhua,
  dengchanyu: avatarDengchanyu,
  longji: avatarLongji,
  jinzha: avatarJinzha,
  muzha: avatarMuzha,
  jiangziya: avatarJiangziya,
};

export function drawAvatar(ctx, id, cx, cy, r, opts = {}) {
  const gen = GENERALS.find((g) => g.id === id) || GENERALS[0];
  const { locked = false } = opts;
  ctx.save();
  ctx.translate(cx, cy);
  // 圆底
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.clip();
  const bg = ctx.createLinearGradient(0, -r, 0, r);
  if (locked) {
    bg.addColorStop(0, '#F1E8DC');
    bg.addColorStop(1, '#DCCDBB');
  } else {
    bg.addColorStop(0, gen.light);
    bg.addColorStop(1, '#FFF7EA');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  const k = r / 32;
  ctx.scale(k, k);
  // 肩部衣襟
  ellipse(ctx, 0, 38, 28, 18, locked ? '#BFAE9C' : gen.color);
  ellipse(ctx, 0, 36, 12, 9, locked ? '#D9CBB9' : 'rgba(255,247,232,.85)');
  if (locked) ctx.globalAlpha = 0.55;
  const fn = AVATAR_FN[id] || avatarNezha;
  fn(ctx);
  ctx.restore();
  // 外圈
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.strokeStyle = locked ? '#C4B19D' : gen.color;
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r - Math.max(1.6, r * 0.075), 0, TAU);
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

// 装饰小云
export function drawCloud(ctx, x, y, s, alpha = 0.8, color = '#FFFFFF') {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-32, 4, 20, 0, TAU);
  ctx.arc(-6, -8, 27, 0, TAU);
  ctx.arc(24, -2, 22, 0, TAU);
  ctx.arc(46, 8, 15, 0, TAU);
  ctx.fill();
  fillRR(ctx, -48, 4, 110, 22, 11, color);
  ctx.restore();
}

// 封神主题远山
export function drawMountains(ctx, W, H, layer) {
  ctx.save();
  if (layer === 'far') {
    const g = ctx.createLinearGradient(0, H * 0.38, 0, H);
    g.addColorStop(0, '#F7C79E');
    g.addColorStop(1, '#EC9F80');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-20, H * 0.64);
    ctx.lineTo(W * 0.1, H * 0.46);
    ctx.lineTo(W * 0.19, H * 0.54);
    ctx.lineTo(W * 0.33, H * 0.36);
    ctx.lineTo(W * 0.42, H * 0.5);
    ctx.lineTo(W * 0.56, H * 0.34);
    ctx.lineTo(W * 0.67, H * 0.5);
    ctx.lineTo(W * 0.8, H * 0.42);
    ctx.lineTo(W * 0.92, H * 0.54);
    ctx.lineTo(W + 20, H * 0.48);
    ctx.lineTo(W + 20, H + 20);
    ctx.lineTo(-20, H + 20);
    ctx.closePath();
    ctx.fill();
  } else if (layer === 'mid') {
    const g = ctx.createLinearGradient(0, H * 0.55, 0, H);
    g.addColorStop(0, '#CE6E54');
    g.addColorStop(1, '#A64B40');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-20, H * 0.76);
    ctx.lineTo(W * 0.16, H * 0.58);
    ctx.lineTo(W * 0.29, H * 0.7);
    ctx.lineTo(W * 0.46, H * 0.54);
    ctx.lineTo(W * 0.58, H * 0.68);
    ctx.lineTo(W * 0.76, H * 0.6);
    ctx.lineTo(W * 0.9, H * 0.72);
    ctx.lineTo(W + 20, H * 0.66);
    ctx.lineTo(W + 20, H + 20);
    ctx.lineTo(-20, H + 20);
    ctx.closePath();
    ctx.fill();
    // 山脊暖光
    ctx.strokeStyle = 'rgba(255,214,160,.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-20, H * 0.76);
    ctx.lineTo(W * 0.16, H * 0.58);
    ctx.lineTo(W * 0.29, H * 0.7);
    ctx.lineTo(W * 0.46, H * 0.54);
    ctx.lineTo(W * 0.58, H * 0.68);
    ctx.lineTo(W * 0.76, H * 0.6);
    ctx.lineTo(W * 0.9, H * 0.72);
    ctx.lineTo(W + 20, H * 0.66);
    ctx.stroke();
  } else if (layer === 'ridge') {
    const g = ctx.createLinearGradient(0, H * 0.7, 0, H);
    g.addColorStop(0, '#8E463C');
    g.addColorStop(0.5, '#6A302C');
    g.addColorStop(1, '#3D1F20');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-20, H * 0.9);
    ctx.quadraticCurveTo(W * 0.16, H * 0.74, W * 0.4, H * 0.86);
    ctx.quadraticCurveTo(W * 0.66, H * 0.72, W * 0.9, H * 0.84);
    ctx.quadraticCurveTo(W + 5, H * 0.8, W + 20, H * 0.82);
    ctx.lineTo(W + 20, H + 20);
    ctx.lineTo(-20, H + 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
