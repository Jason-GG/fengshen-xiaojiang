// Procedural CanvasTexture architectural & terrain texture kit calibrated 1-to-1 to the 2.5D sprite atlas
// Zero external asset bloat; works in both H5 browser and WeChat Mini Game environments
import { CanvasTexture, RepeatWrapping, ClampToEdgeWrapping, EquirectangularReflectionMapping, SRGBColorSpace } from 'three';

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof wx !== 'undefined' && typeof wx.createOffscreenCanvas === 'function') {
    try {
      const c = wx.createOffscreenCanvas({ type: '2d', width: w, height: h });
      if (c) {
        c.width = w;
        c.height = h;
        return c;
      }
    } catch (e) {
      /* fallback to wx.createCanvas */
    }
  }
  if (typeof wx !== 'undefined' && typeof wx.createCanvas === 'function') {
    const c = wx.createCanvas();
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(w, h);
  }
  return null;
}

function buildTex(w, h, drawFn, { repeat = true, repX = 1, repY = 1, srgb = true } = {}) {
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, w, h);
  const tex = new CanvasTexture(c);
  if (srgb) tex.colorSpace = SRGBColorSpace;
  tex.wrapS = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  tex.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  if (repeat && (repX !== 1 || repY !== 1)) {
    tex.repeat.set(repX, repY);
  }
  tex.needsUpdate = true;
  return tex;
}

const F_SC = '"PingFang SC","Microsoft YaHei",sans-serif';
const W0 = 'rgba(255,255,255,0)';

// Fast deterministic [0,1) hash for seamless procedural grain, organic patches & weathering
function hash2(i, s = 0) {
  let n = (Math.imul(i + 1, 374761393) + Math.imul(s + 1, 668265263)) | 0;
  n = (n ^ (n >>> 13)) >>> 0;
  return (Math.imul(n, 1274126177) >>> 0) / 4294967296;
}

function lg(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
  return g;
}

function rg(ctx, x0, y0, r0, x1, y1, r1, stops) {
  const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
  return g;
}

function fr(ctx, col, x, y, w, h) {
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w, h);
}

function fc(ctx, col, x, y, r) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function sc(ctx, col, lw, x, y, r) {
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function txt(ctx, text, x, y, sz, col, align = 'left', font = F_SC) {
  ctx.fillStyle = col;
  ctx.font = `bold ${sz}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function toroidal(w, h, cx, cy, r, fn) {
  for (let ox = -1; ox <= 1; ox++) {
    const px = cx + ox * w;
    if (px + r < 0 || px - r > w) continue;
    for (let oy = -1; oy <= 1; oy++) {
      const py = cy + oy * h;
      if (py + r < 0 || py - r > h) continue;
      fn(px, py);
    }
  }
}

// Toroidal organic micro-grain / speckle (wraps cleanly across tile borders)
function addGrain(ctx, w, h, count, lightCol, darkCol, maxW = 2.5, maxH = 2.5, seed = 1) {
  for (let i = 0; i < count; i++) {
    const x = hash2(i, seed) * w;
    const y = hash2(i, seed + 19) * h;
    const gw = 1 + hash2(i, seed + 37) * (maxW - 1);
    const gh = 1 + hash2(i, seed + 53) * (maxH - 1);
    ctx.fillStyle = (i & 1) === 0 ? lightCol : darkCol;
    ctx.fillRect(x, y, gw, gh);
    if (x + gw > w) ctx.fillRect(x - w, y, gw, gh);
    if (y + gh > h) ctx.fillRect(x, y - h, gw, gh);
  }
}

// Toroidal soft multi-tone organic radial blotches (zero tiling seams)
function addBlotches(ctx, w, h, count, cols, r0, r1, seed = 7) {
  for (let i = 0; i < count; i++) {
    const cx = hash2(i, seed) * w;
    const cy = hash2(i, seed + 17) * h;
    const r = r0 + hash2(i, seed + 31) * (r1 - r0);
    const col = cols[i % cols.length];
    toroidal(w, h, cx, cy, r, (px, py) => {
      ctx.fillStyle = rg(ctx, px, py, r * 0.08, px, py, r, [0, col, 1, 'rgba(0,0,0,0)']);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

// Vertical architectural AO & weathering gradient (cornice shadow, warm sunlit mid, ground splash) + fine plaster/masonry micro-grain
function addWeathering(ctx, w, h, topA = 0.14, botA = 0.2, grain = 180, seed = 5, warm = 0.045) {
  ctx.fillStyle = lg(ctx, 0, 0, 0, h, [
    0, `rgba(18,28,42,${topA})`,
    0.15, 'rgba(18,28,42,0)',
    0.54, `rgba(255,244,220,${warm})`,
    0.84, 'rgba(24,20,16,0)',
    1, `rgba(22,18,14,${botA})`,
  ]);
  ctx.fillRect(0, 0, w, h);
  if (grain > 0) addGrain(ctx, w, h, grain, 'rgba(255,252,244,0.10)', 'rgba(22,26,34,0.09)', 2.2, 2.2, seed);
}

// Nuanced glass reflection & lintel-recess depth so windows never read as flat vector rectangles
function addGlassDepth(ctx, x, y, w, h, seed = 0) {
  ctx.fillStyle = lg(ctx, x, y, x + w * 0.3, y + h, [
    0, 'rgba(12,38,64,0.34)',
    0.32, (seed & 1) ? 'rgba(130,214,248,0.18)' : 'rgba(254,240,204,0.14)',
    0.72, 'rgba(218,244,255,0.22)',
    1, 'rgba(16,46,72,0.28)',
  ]);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(10,22,38,0.28)';
  ctx.fillRect(x, y, w, Math.max(2, h * 0.09));
  ctx.fillStyle = 'rgba(240,252,255,0.24)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.08, y);
  ctx.lineTo(x + w * 0.42, y);
  ctx.lineTo(x + w * 0.12, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
}

// Shared masonry brick wall generator with individual kiln variation, mortar shadow & weathering
function drawBrickMasonry(ctx, w, h, base, shades, mortar, seed) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const rh = h / 16;
  for (let r = 0; r < 16; r++) {
    const y = r * rh;
    const off = (r % 2) * 16;
    for (let x = -16; x < w; x += 32) {
      ctx.fillStyle = shades[Math.floor(hash2(r * 19 + (x >> 4) + 8, seed) * shades.length)];
      ctx.fillRect(x + off + 1, y + 1, 30, rh - 2);
      ctx.fillStyle = 'rgba(255,250,240,0.07)';
      ctx.fillRect(x + off + 1, y + 1, 30, 1.2);
    }
    ctx.fillStyle = mortar;
    ctx.fillRect(0, y, w, 1.3);
  }
  addWeathering(ctx, w, h, 0.1, 0.15, 220, seed + 9, 0.03);
}

// Shared asphalt generator for roadAsphalt & highwayAsphalt
function drawAsphalt(ctx, w, h, base, lanes, laneHalf, grain, seed, seam) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  addBlotches(ctx, w, h, 18, ['rgba(84,90,100,0.16)', 'rgba(28,32,40,0.22)'], 18, 44, seed);
  for (const lf of lanes) {
    const tx = w * lf;
    ctx.fillStyle = lg(ctx, tx - laneHalf, 0, tx + laneHalf, 0, [0, W0, 0.5, 'rgba(132,140,154,0.13)', 1, W0]);
    ctx.fillRect(tx - laneHalf, 0, laneHalf * 2, h);
  }
  if (seam) {
    ctx.fillStyle = 'rgba(16,18,24,0.34)';
    ctx.fillRect(0, h * 0.5, w, 2);
  }
  addGrain(ctx, w, h, grain, 'rgba(172,178,186,0.17)', 'rgba(16,18,24,0.27)', 2.1, 2.1, seed + 1);
}

// Shared billboard background + border frame helper
function adFrame(ctx, w, h, bg, border, lw = 4, pad = 5, vert = false) {
  ctx.fillStyle = Array.isArray(bg) ? lg(ctx, 0, 0, vert ? 0 : w, h, bg) : bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = lw;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
}

// Shared 64px curtain-wall interior room grid helper
function drawGlassGrid(ctx, w, h, bg, kind, kR, kC, kO, isEm, ox, oy, iw, ih, spandrelFn, mullionCol, mullionW = 4) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  for (let row = 0; row < h / 64; row++) {
    const y = row * 64;
    for (let col = 0; col < w / 64; col++) {
      drawInteriorRoom(ctx, col * 64 + ox, y + oy, iw, ih, kind, row * kR + col * kC + kO, isEm);
    }
    if (spandrelFn) spandrelFn(y);
  }
  if (mullionCol) {
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = mullionCol;
      ctx.fillRect(x, 0, mullionW, h);
    }
  }
}

const GLASS_FACADE_TEX = new Set([
  'res3Facade', 'res2Brick', 'comm3Glass', 'hotelGlass', 'comm2Facade',
  'clinicalWhite', 'classicalStone', 'schoolBrick', 'fireBrick', 'policeFacade',
  'curtainGlass', 'hospitalGlass', 'techLabGlass', 'res3InteriorGlass',
  'bigBenShaft', 'westminsterFacade', 'operaGlass', 'operaTiles',
  'trainExpressSide', 'trainMetroSide', 'busGlass', 'solarGrid', 'stadiumFacade',
]);
const CURTAIN_FRAME_TEX = new Set([
  'comm3Glass', 'curtainGlass', 'hotelGlass', 'techLabGlass', 'res3InteriorGlass',
  'operaGlass', 'trainExpressSide', 'trainMetroSide', 'busGlass', 'solarGrid',
]);
const SKIP_PBR_RE = /^(skyEnvMap|cloud|contactAo|waterBump|meadowBump|microGrainBump|stadiumJumbotron|ad|sign)|Emissive$/;

function derivePbrMap(baseTex, name, kind) {
  const src = baseTex && baseTex.image;
  if (!src || !src.width || !src.height) return null;
  const dw = Math.min(256, src.width);
  const dh = Math.min(256, src.height);
  const c = makeCanvas(dw, dh);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx || typeof ctx.getImageData !== 'function' || typeof ctx.putImageData !== 'function') return null;
  try {
    ctx.drawImage(src, 0, 0, dw, dh);
    const img = ctx.getImageData(0, 0, dw, dh);
    if (!img || !img.data) return null;
    const d = img.data;
    const isGlassTex = GLASS_FACADE_TEX.has(name);
    const isCurtain = CURTAIN_FRAME_TEX.has(name);
    const isOperaTile = name === 'operaTiles';
    const isStadium = name === 'stadiumFacade';
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = (r * 77 + g * 150 + b * 29) >> 8;
      let val;
      if (isGlassTex) {
        if (isOperaTile) {
          const isGlazed = lum > 236;
          val = kind === 'bump' ? (isGlazed ? 196 : 112) : (isGlazed ? 40 : 148);
        } else if (isStadium) {
          const isPillow = lum > 214;
          val = kind === 'bump' ? (isPillow ? 204 : 96) : (isPillow ? 62 : 162);
        } else {
          const isGlassPx = (b - r >= 16 && !(lum > 226 && b - r < 24)) || (lum < 94 && r - b < 18);
          if (kind === 'bump') {
            val = isGlassPx ? 64 + (lum >> 3) : Math.min(248, 146 + ((lum * 90) >> 8));
          } else {
            val = isGlassPx
              ? (lum > 210 ? 38 : 26 + ((lum >> 4) & 15))
              : isCurtain
                ? 112 + ((255 - lum) >> 3)
                : 204 + ((255 - lum) >> 3);
          }
        }
      } else if (kind === 'bump') {
        const hi = 128 + (((lum - 128) * 18) >> 4);
        val = hi < 12 ? 12 : hi > 246 ? 246 : hi;
      } else {
        // Physically grounded matte/tactile roughness: dark pores/joints rougher (~0.96), smooth peaks sleeker (~0.75)
        val = 246 - ((lum * 54) >> 8);
      }
      d[i] = d[i + 1] = d[i + 2] = val;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  } catch (e) {
    return null;
  }
  const tex = new CanvasTexture(c);
  tex.wrapS = baseTex.wrapS;
  tex.wrapT = baseTex.wrapT;
  tex.repeat.copy(baseTex.repeat);
  tex.needsUpdate = true;
  return tex;
}

function drawInteriorPerson(ctx, px, baseY, unitH, outfitCol, hairCol, skinCol, pose, isEmissive = false) {
  const headR = unitH * 0.145;
  const torsoW = unitH * 0.34;
  const torsoH = unitH * 0.38;
  const headY = baseY - unitH * 0.72;
  const shY = headY + headR * 1.15;

  if (isEmissive) {
    // Crisp dark backlit silhouette against glowing room interior at dusk/night
    ctx.fillStyle = '#181410';
    ctx.beginPath();
    ctx.arc(px, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(px - torsoW * 0.5, shY, torsoW, baseY - shY, headR * 0.5) : ctx.fillRect(px - torsoW * 0.5, shY, torsoW, baseY - shY);
    ctx.fill();
    if (pose === 'wave') {
      ctx.fillRect(px + torsoW * 0.35, headY - headR * 0.4, headR * 0.55, torsoH * 0.85);
    }
    return;
  }

  // Lower body / trousers
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(px - torsoW * 0.36, shY + torsoH * 0.86, torsoW * 0.72, Math.max(2, baseY - (shY + torsoH * 0.86)));
  // Torso / shirt / jacket / white medical coat
  ctx.fillStyle = outfitCol;
  ctx.fillRect(px - torsoW * 0.5, shY, torsoW, torsoH);
  // Arms
  ctx.fillRect(px - torsoW * 0.65, shY + 1, torsoW * 0.18, torsoH * 0.82);
  if (pose === 'wave') {
    ctx.fillRect(px + torsoW * 0.44, headY - headR * 0.3, torsoW * 0.19, torsoH * 0.78);
  } else {
    ctx.fillRect(px + torsoW * 0.47, shY + 1, torsoW * 0.18, torsoH * 0.82);
  }
  // Skin-toned head & neck
  ctx.fillStyle = skinCol;
  ctx.beginPath();
  ctx.arc(px, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  // Hair cap on top/sides of head
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.arc(px, headY - headR * 0.15, headR * 1.04, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
}

const INTERIOR_OUTFITS = {
  res: ['#EF4444', '#F59E0B', '#3B82F6', '#EC4899', '#10B981', '#8B5CF6', '#F97316'],
  office: ['#1E3A8A', '#334155', '#0F766E', '#B91C1C', '#4338CA', '#0369A1', '#475569'],
  hotel: ['#9F1239', '#1E3A8A', '#B45309', '#374151', '#0F766E', '#7C3AED'],
  hospital: ['#F8FAFC', '#E0F2FE', '#38BDF8', '#F8FAFC', '#2DD4BF', '#F8FAFC'],
};
const INTERIOR_SKINS = ['#F5CBA7', '#FDE2C4', '#E8B894', '#D49A6A'];
const INTERIOR_HAIRS = ['#0F172A', '#3B2314', '#5C3A21', '#1E293B'];

// Paints a depth-shaded lived-in room with furniture, warm lighting & readable human figures behind architectural glass
function drawInteriorRoom(ctx, x, y, w, h, kind, seed, isEmissive = false) {
  const s = Math.abs(seed | 0);
  const outfits = INTERIOR_OUTFITS[kind] || INTERIOR_OUTFITS.office;
  const outfit1 = outfits[s % outfits.length], outfit2 = outfits[(s * 3 + 2) % outfits.length];
  const skin1 = INTERIOR_SKINS[s % INTERIOR_SKINS.length], hair1 = INTERIOR_HAIRS[(s + 1) % INTERIOR_HAIRS.length];
  const hasPeople = (s % 10) < 7;

  if (isEmissive) {
    if ((s % 9) < 2) return;
    const stops = kind === 'hospital' ? [0, '#E0F9FF', 1, '#7DD3FC']
      : kind === 'office' ? (s % 2 === 0 ? [0, '#FEF3C7', 1, '#F59E0B'] : [0, '#DBEAFE', 1, '#60A5FA'])
        : [0, '#FEF3C7', 0.6, '#FDE047', 1, '#D97706'];
    fr(ctx, lg(ctx, x, y, x, y + h, stops), x, y, w, h);
    fr(ctx, '#FFFBEB', x + w * 0.14, y + h * 0.06, w * 0.72, Math.max(2, h * 0.07));
    if (hasPeople) {
      const mode = s & 3;
      if (mode === 0) {
        drawInteriorPerson(ctx, x + w * 0.38, y + h * 0.96, h * 0.68, outfit1, hair1, skin1, 'stand', true);
        drawInteriorPerson(ctx, x + w * 0.7, y + h * 0.96, h * 0.64, outfit2, hair1, skin1, 'wave', true);
      } else if (mode === 1) {
        fr(ctx, '#261C14', x + w * 0.12, y + h * 0.72, w * 0.76, h * 0.12);
        drawInteriorPerson(ctx, x + w * 0.42, y + h * 0.94, h * 0.62, outfit1, hair1, skin1, 'stand', true);
      } else {
        drawInteriorPerson(ctx, x + w * (mode === 2 ? 0.52 : 0.36), y + h * 0.96, h * 0.7, outfit1, hair1, skin1, 'stand', true);
      }
    }
    return;
  }

  const warm = s % 3 !== 2, lit = s % 3 !== 1;
  const wStops = (kind === 'res' || kind === 'hotel')
    ? (warm ? [0, '#FBF0D9', 0.55, '#ECD7B5', 1, '#AE9170'] : [0, '#DDF0F8', 0.55, '#BDDDEE', 1, '#7AA8C2'])
    : kind === 'hospital' ? [0, '#F0FDFD', 0.6, '#CDEFF2', 1, '#8EC5D1']
      : (lit ? [0, '#EEF6FB', 0.58, '#C7DFEE', 1, '#6C93AD'] : [0, '#D1E4F0', 0.58, '#9DC2D8', 1, '#6C93AD']);
  fr(ctx, lg(ctx, x, y, x, y + h, wStops), x, y, w, h);
  fr(ctx, kind === 'res' || kind === 'hotel' ? 'rgba(255,246,205,0.92)' : 'rgba(240,252,255,0.92)', x + w * 0.16, y + h * 0.06, w * 0.68, Math.max(2, h * 0.075));

  if (kind === 'office') {
    fr(ctx, '#5C4B3E', x + w * 0.1, y + h * 0.74, w * 0.8, h * 0.1);
    fr(ctx, '#1E293B', x + w * 0.56, y + h * 0.52, w * 0.28, h * 0.22);
    fr(ctx, '#7DD3FC', x + w * 0.59, y + h * 0.55, w * 0.22, h * 0.15);
  } else if (kind === 'hospital') {
    fr(ctx, '#F8FAFC', x + w * 0.45, y + h * 0.72, w * 0.44, h * 0.18);
    fr(ctx, '#10B981', x + w * 0.12, y + h * 0.36, w * 0.22, h * 0.18);
  } else {
    if ((s & 1) === 0) {
      fr(ctx, '#FEF08A', x + w * 0.76, y + h * 0.42, w * 0.14, h * 0.14);
      fr(ctx, '#78350F', x + w * 0.82, y + h * 0.56, Math.max(1.5, w * 0.03), h * 0.36);
    } else {
      fc(ctx, '#22C55E', x + w * 0.82, y + h * 0.68, Math.max(3, w * 0.1));
    }
    fr(ctx, (s & 1) === 0 ? '#9A6341' : '#5E7C94', x + w * 0.1, y + h * 0.76, w * 0.58, h * 0.18);
  }

  if (hasPeople) {
    const mode = s & 3;
    if (mode === 0) {
      drawInteriorPerson(ctx, x + w * 0.34, y + h * 0.96, h * 0.68, outfit1, hair1, skin1, 'stand', false);
      drawInteriorPerson(ctx, x + w * 0.66, y + h * 0.96, h * 0.64, outfit2, INTERIOR_HAIRS[s & 3], INTERIOR_SKINS[(s + 2) & 3], 'wave', false);
    } else if (mode === 1) {
      drawInteriorPerson(ctx, x + w * 0.36, y + h * 0.96, h * 0.66, outfit1, hair1, skin1, 'stand', false);
    } else {
      drawInteriorPerson(ctx, x + w * (mode === 2 ? 0.52 : 0.44), y + h * 0.96, h * 0.72, outfit1, hair1, skin1, mode === 3 ? 'wave' : 'stand', false);
    }
  }

  fr(ctx, lg(ctx, x, y, x + w, y + h, [0, 'rgba(38,148,212,0.34)', 0.55, 'rgba(110,206,245,0.18)', 1, 'rgba(24,108,166,0.28)']), x, y, w, h);
  ctx.fillStyle = 'rgba(235,250,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.08, y); ctx.lineTo(x + w * 0.42, y); ctx.lineTo(x + w * 0.14, y + h); ctx.lineTo(x, y + h);
  ctx.closePath(); ctx.fill();
}

export class TextureKit {
  constructor() {
    this._cache = new Map();
    this._pbrCache = new Map();
    this.maxAnisotropy = 4;
  }

  setMaxAnisotropy(maxAniso = 4) {
    const clamped = Math.max(1, Math.min(16, Math.round(maxAniso || 1)));
    this.maxAnisotropy = clamped;
    for (const tex of this._cache.values()) {
      if (tex) {
        tex.anisotropy = clamped;
        tex.needsUpdate = true;
      }
    }
    for (const tex of this._pbrCache.values()) {
      if (tex) {
        tex.anisotropy = clamped;
        tex.needsUpdate = true;
      }
    }
  }

  isGlassFacade(name) {
    return GLASS_FACADE_TEX.has(name);
  }

  get(name) {
    if (this._cache.has(name)) return this._cache.get(name);
    const tex = this._create(name);
    if (tex) {
      tex.anisotropy = this.maxAnisotropy;
    }
    this._cache.set(name, tex);
    return tex;
  }

  getBump(name) {
    if (!name || SKIP_PBR_RE.test(name)) return null;
    if (name === 'waterSurface') return this.get('waterBump');
    if (name === 'meadowGrass') return this.get('meadowBump');
    const key = `b:${name}`;
    if (this._pbrCache.has(key)) return this._pbrCache.get(key);
    const base = this.get(name);
    const tex = derivePbrMap(base, name, 'bump');
    if (tex) tex.anisotropy = this.maxAnisotropy;
    this._pbrCache.set(key, tex);
    return tex;
  }

  getRoughness(name) {
    if (!name || SKIP_PBR_RE.test(name)) return null;
    const key = `r:${name}`;
    if (this._pbrCache.has(key)) return this._pbrCache.get(key);
    const base = this.get(name);
    const tex = derivePbrMap(base, name, 'roughness');
    if (tex) tex.anisotropy = this.maxAnisotropy;
    this._pbrCache.set(key, tex);
    return tex;
  }

  dispose() {
    for (const tex of this._cache.values()) {
      if (tex && typeof tex.dispose === 'function') tex.dispose();
    }
    for (const tex of this._pbrCache.values()) {
      if (tex && typeof tex.dispose === 'function') tex.dispose();
    }
    this._cache.clear();
    this._pbrCache.clear();
  }

  _create(name) {
    switch (name) {
      // 1) Lv.3 Luxury Terraced Residential: warm sunlit ivory cream + vivid sky-blue balcony glass + crisp white railings
      case 'res3Facade':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#FAF0DC';
          ctx.fillRect(0, 0, w, h);
          const floors = 6;
          const fh = h / floors;
          const bays = 4;
          const bw = w / bays;
          for (let r = 0; r < floors; r++) {
            const y0 = r * fh;
            // Warm sandstone underside shadow beneath balcony slab
            ctx.fillStyle = '#E4D2B4';
            ctx.fillRect(0, y0 + fh - 5, w, 5);
            // Crisp sunlit cream-white balcony ledge
            ctx.fillStyle = '#FFFDF9';
            ctx.fillRect(0, y0 + fh - 11, w, 6);
            for (let c = 0; c < bays; c++) {
              const x0 = c * bw + 6;
              const ww = bw - 12;
              const wh = fh - 16;
              // Vibrant sky-blue reflective glass balcony facade (matches buildings-atlas Row 1 Col 5!)
              const g = ctx.createLinearGradient(x0, y0 + 3, x0, y0 + 3 + wh);
              g.addColorStop(0, '#2BAEE6');
              g.addColorStop(0.55, '#68D4FA');
              g.addColorStop(1, '#B8EFFF');
              ctx.fillStyle = g;
              ctx.fillRect(x0, y0 + 3, ww, wh);
              addGlassDepth(ctx, x0, y0 + 3, ww, wh * 0.54, r * 5 + c);
              // Bright frosted glass balustrade & top handrail
              ctx.fillStyle = 'rgba(255,255,255,0.42)';
              ctx.fillRect(x0, y0 + 3 + wh * 0.56, ww, wh * 0.44);
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(x0, y0 + 3 + wh * 0.54, ww, 2.5);
              // Slim cream window mullion
              ctx.fillStyle = '#F7EAD2';
              ctx.fillRect(x0 + ww * 0.5 - 1.2, y0 + 3, 2.4, wh);
            }
          }
          addWeathering(ctx, w, h, 0.14, 0.18, 220, 11);
        });

      // 2) Lv.2 Haussmann European Apartment: warm terracotta brick + cream stone sills + lived-in Parisian windows with residents
      case 'res2Brick':
        return buildTex(256, 256, (ctx, w, h) => {
          drawBrickMasonry(ctx, w, h, '#C66A44', ['#B85D38', '#CE744C', '#C46842', '#D47E56'], 'rgba(232,216,192,0.22)', 12);
          const floors = 4;
          const fh = h / floors;
          const bays = 4;
          const bw = w / bays;
          ctx.fillStyle = '#EFE5D1';
          ctx.fillRect(0, 0, 8, h);
          ctx.fillRect(w - 8, 0, 8, h);
          for (let r = 0; r < floors; r++) {
            const y0 = r * fh;
            ctx.fillStyle = '#EADDC6';
            ctx.fillRect(0, y0 + fh - 6, w, 5);
            for (let c = 0; c < bays; c++) {
              const x0 = c * bw + 14;
              const ww = bw - 28;
              const wh = fh - 20;
              ctx.fillStyle = '#F3E9D6';
              ctx.fillRect(x0 - 3, y0 + 8, ww + 6, wh + 6);
              drawInteriorRoom(ctx, x0, y0 + 11, ww, wh, 'res', r * 7 + c * 11 + 3, false);
              ctx.fillStyle = '#EFE5D1';
              ctx.fillRect(x0 + ww * 0.5 - 1, y0 + 11, 2, wh);
              ctx.fillRect(x0, y0 + 11 + wh * 0.45, ww, 2);
            }
          }
          addWeathering(ctx, w, h, 0.14, 0.2, 140, 13);
        });

      // 3) Lv.3 Commercial Skyscraper: gleaming turquoise curtain glass revealing busy office floors & workers inside!
      case 'comm3Glass':
        return buildTex(512, 512, (ctx, w, h) => {
          drawGlassGrid(ctx, w, h, '#185E84', 'office', 13, 7, 5, false, 6, 11, 54, 50, (y) => {
            ctx.fillStyle = '#EDF7FC';
            ctx.fillRect(0, y, w, 7);
            ctx.fillStyle = 'rgba(14,54,82,0.48)';
            ctx.fillRect(0, y + 7, w, 4);
          }, 'rgba(240,250,255,0.92)', 5);
          for (let x = 0; x < w; x += 64) {
            ctx.fillStyle = 'rgba(12,46,72,0.35)';
            ctx.fillRect(x + 5, 0, 2, h);
          }
          ctx.fillStyle = 'rgba(224,247,255,0.16)';
          ctx.beginPath();
          ctx.moveTo(0, h * 0.22);
          ctx.lineTo(w * 0.54, 0);
          ctx.lineTo(w * 0.78, 0);
          ctx.lineTo(0, h * 0.56);
          ctx.closePath();
          ctx.fill();
          addWeathering(ctx, w, h, 0.1, 0.16, 0, 5, 0.03);
        });

      // 4) Grand Hotel: gleaming sapphire-sky oval glass facade revealing warmly lit hotel suites & guests inside!
      case 'hotelGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#186C9E';
          ctx.fillRect(0, 0, w, h);
          for (let row = 0; row < 8; row++) {
            const y = row * 64;
            for (let col = 0; col < 10; col++) {
              drawInteriorRoom(ctx, col * 51.2 + 4, y + 14, 43, 48, 'hotel', row * 19 + col * 11 + 2, false);
            }
            ctx.fillStyle = '#B8892E';
            ctx.fillRect(0, y + 10, w, 4);
            ctx.fillStyle = '#E6B956';
            ctx.fillRect(0, y, w, 10);
            ctx.fillStyle = '#FBE6A6';
            ctx.fillRect(0, y, w, 3.5);
          }
          for (let col = 0; col < 10; col++) {
            ctx.fillStyle = 'rgba(235,248,255,0.65)';
            ctx.fillRect(col * 51.2, 0, 3.5, h);
          }
          addWeathering(ctx, w, h, 0.1, 0.15, 0, 5, 0.04);
        });

      case 'hotelEmissive':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 10; col++) {
              drawInteriorRoom(ctx, col * 51.2 + 4, row * 64 + 14, 43, 48, 'hotel', row * 19 + col * 11 + 2, true);
            }
          }
        });

      case 'glassEmissive':
        return buildTex(512, 512, (ctx, w, h) => {
          drawGlassGrid(ctx, w, h, '#000000', 'office', 13, 7, 5, true, 6, 11, 54, 50);
        });

      // 5) Lv.2 Commercial Office: warm terracotta pilasters + sky-blue office glass bays showing workers inside
      case 'comm2Facade':
        return buildTex(256, 256, (ctx, w, h) => {
          drawBrickMasonry(ctx, w, h, '#CE734C', ['#BF6440', '#D47B53', '#CC704A'], 'rgba(235,212,188,0.18)', 14);
          const floors = 5;
          const fh = h / floors;
          const bays = 4;
          const bw = w / bays;
          for (let r = 0; r < floors; r++) {
            const y0 = r * fh;
            ctx.fillStyle = '#DF956F';
            ctx.fillRect(0, y0, w, 4);
            for (let c = 0; c < bays; c++) {
              const x0 = c * bw + 8;
              const ww = bw - 16;
              const wh = fh - 14;
              drawInteriorRoom(ctx, x0, y0 + 7, ww, wh, 'office', r * 11 + c * 5 + 1, false);
              ctx.fillStyle = '#E6B293';
              ctx.fillRect(x0 + ww * 0.5 - 1, y0 + 7, 2, wh);
            }
          }
          addWeathering(ctx, w, h, 0.14, 0.18, 140, 15);
        });

      // 6) Clinical / Modern Eco-Tech White Facade (Hospital, Clean-Tech, Police)
      case 'clinicalWhite':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#F3F7F9';
          ctx.fillRect(0, 0, w, h);
          const floors = 5, fh = h / floors, bays = 5, bw = w / bays;
          for (let r = 0; r < floors; r++) {
            const y0 = r * fh;
            ctx.fillStyle = '#D9E5EC';
            ctx.fillRect(0, y0 + fh - 5, w, 4);
            for (let c = 0; c < bays; c++) {
              const x0 = c * bw + 6, ww = bw - 12, wh = fh - 16;
              ctx.fillStyle = lg(ctx, x0, y0 + 6, x0, y0 + 6 + wh, [0, '#3489A6', 1, '#82CFE0']);
              ctx.fillRect(x0, y0 + 6, ww, wh);
              addGlassDepth(ctx, x0, y0 + 6, ww, wh, r * 7 + c);
            }
          }
          addWeathering(ctx, w, h, 0.13, 0.17, 190, 16);
        });

      // 7) Neoclassical Ivory Stone & Arched Windows (City Hall, University, Rail Hub)
      case 'classicalStone':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#F2ECE0';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(150,134,110,0.18)';
          for (let y = 18; y < h - 18; y += 16) ctx.fillRect(0, y, w, 1.3);
          ctx.fillStyle = '#E2D6C0';
          ctx.fillRect(0, 0, w, 16);
          ctx.fillRect(0, h - 18, w, 18);
          const bw = w / 5;
          for (let r = 0; r < 2; r++) {
            const y0 = 30 + r * 102;
            for (let c = 0; c < 5; c++) {
              const cx = c * bw + bw * 0.5, ww = bw * 0.48, wh = 68;
              ctx.fillStyle = '#D2C4AA';
              ctx.fillRect(cx - ww * 0.5 - 3, y0 - 3, ww + 6, wh + 6);
              ctx.save();
              ctx.beginPath();
              ctx.arc(cx, y0 + ww * 0.48, ww * 0.5, Math.PI, 0);
              ctx.lineTo(cx + ww * 0.5, y0 + wh);
              ctx.lineTo(cx - ww * 0.5, y0 + wh);
              ctx.closePath();
              ctx.fillStyle = '#4B7B9C';
              ctx.fill();
              ctx.clip();
              addGlassDepth(ctx, cx - ww * 0.5, y0, ww, wh, r * 5 + c);
              ctx.restore();
              ctx.fillStyle = '#FFFDF8';
              ctx.fillRect(c * bw + 1, 18, 6, h - 36);
              ctx.fillStyle = 'rgba(120,104,82,0.2)';
              ctx.fillRect(c * bw + 7, 18, 2, h - 36);
            }
          }
          addWeathering(ctx, w, h, 0.16, 0.22, 220, 17);
        });

      // 8) School Warm Yellow Brick
      case 'schoolBrick':
        return buildTex(256, 256, (ctx, w, h) => {
          drawBrickMasonry(ctx, w, h, '#DC9F52', ['#CE9044', '#E5AB60', '#D99B4E'], 'rgba(248,236,214,0.22)', 18);
          const bw = w / 5;
          for (let r = 0; r < 2; r++) {
            const y0 = 26 + r * 112;
            for (let c = 0; c < 5; c++) {
              const x0 = c * bw + 10;
              ctx.fillStyle = '#F7EFE0';
              ctx.fillRect(x0 - 3, y0 - 3, bw - 14, 72);
              ctx.fillStyle = '#497A9F';
              ctx.fillRect(x0, y0, bw - 20, 66);
              addGlassDepth(ctx, x0, y0, bw - 20, 66, r * 7 + c);
              ctx.fillStyle = '#F7EFE0';
              ctx.fillRect(x0 + (bw - 20) * 0.5 - 1, y0, 2, 66);
              ctx.fillRect(x0, y0 + 32, bw - 20, 2);
            }
          }
          addWeathering(ctx, w, h, 0.14, 0.2, 140, 19);
        });

      // 9) Fire Station Red Brick
      case 'fireBrick':
        return buildTex(256, 256, (ctx, w, h) => {
          drawBrickMasonry(ctx, w, h, '#B94838', ['#A43C2D', '#C65442', '#B54736'], 'rgba(240,228,208,0.22)', 20);
          ctx.fillStyle = '#F2E7D3';
          ctx.fillRect(0, 0, w, 16);
          ctx.fillRect(0, 126, w, 10);
          const bw = w / 4;
          for (let c = 0; c < 4; c++) {
            const x0 = c * bw + 14;
            ctx.fillStyle = '#F2E7D3';
            ctx.fillRect(x0 - 3, 34, bw - 22, 64);
            ctx.fillStyle = '#3E6586';
            ctx.fillRect(x0, 38, bw - 28, 56);
            addGlassDepth(ctx, x0, 38, bw - 28, 56, c + 2);
          }
          addWeathering(ctx, w, h, 0.15, 0.22, 140, 21);
        });

      // 10) Police White & Cobalt Facade
      case 'policeFacade':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#F2F5FA';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#2458C8';
          ctx.fillRect(0, 0, w, 24);
          ctx.fillRect(0, 124, w, 14);
          const bw = w / 4;
          for (let r = 0; r < 2; r++) {
            const y0 = 40 + r * 116;
            for (let c = 0; c < 4; c++) {
              const x0 = c * bw + 14;
              ctx.fillStyle = '#2458C8';
              ctx.fillRect(x0 - 2, y0 - 2, bw - 24, 62);
              ctx.fillStyle = '#5CAAD8';
              ctx.fillRect(x0 + 2, y0 + 2, bw - 32, 54);
              addGlassDepth(ctx, x0 + 2, y0 + 2, bw - 32, 54, r * 4 + c);
            }
          }
          addWeathering(ctx, w, h, 0.13, 0.18, 180, 22);
        });

      // 11) Mansard Slate Roof Tiles
      case 'mansardSlate':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#475A72';
          ctx.fillRect(0, 0, w, h);
          const shCols = ['#526782', '#3F5066', '#4A5D76', '#5A6F8A', '#3B4B60'];
          for (let r = 0; r < 8; r++) {
            const y = r * 16;
            const off = (r % 2) * 10;
            for (let x = -16; x < w; x += 20) {
              ctx.fillStyle = shCols[Math.floor(hash2(r * 13 + x, 23) * shCols.length)];
              ctx.fillRect(x + off + 1, y + 1, 18, 13.5);
              ctx.fillStyle = 'rgba(255,255,255,0.08)';
              ctx.fillRect(x + off + 1, y + 1, 18, 1.5);
            }
            ctx.fillStyle = 'rgba(12,20,34,0.34)';
            ctx.fillRect(0, y + 14, w, 2);
          }
          addGrain(ctx, w, h, 180, 'rgba(220,234,250,0.09)', 'rgba(10,16,28,0.12)', 2, 2, 24);
        });

      // 12) Mediterranean Terracotta Roof Tiles
      case 'terracottaRoof':
        return buildTex(128, 128, (ctx, w, h) => {
          fr(ctx, '#C96936', 0, 0, w, h);
          for (let x = 0; x < w; x += 16) fr(ctx, lg(ctx, x, 0, x + 16, 0, [0, '#9B4820', 0.28, '#DF834A', 0.65, '#C86734', 1, '#8E3D1A']), x, 0, 16, h);
          for (let r = 0; r < 6; r++) {
            const y = r * (h / 6);
            for (let c = 0; c < 8; c++) fr(ctx, hash2(r * 11 + c, 25) > 0.55 ? 'rgba(255,214,170,0.14)' : 'rgba(92,34,12,0.16)', c * 16 + 1, y + 1, 14, h / 6 - 3);
            fr(ctx, 'rgba(84,28,8,0.28)', 0, y, w, 2.2);
          }
          addGrain(ctx, w, h, 160, 'rgba(255,232,204,0.10)', 'rgba(72,26,10,0.12)', 2, 2, 26);
        });

      // 13) Commercial Helipad 'H' Roof Pad
      case 'helipadH':
        return buildTex(128, 128, (ctx, w, h) => {
          fr(ctx, '#43B649', 0, 0, w, h);
          sc(ctx, '#FFFFFF', 8, w / 2, h / 2, w * 0.38);
          fr(ctx, '#FFFFFF', w * 0.34, h * 0.28, w * 0.09, h * 0.44);
          ctx.fillRect(w * 0.57, h * 0.28, w * 0.09, h * 0.44);
          ctx.fillRect(w * 0.34, h * 0.46, w * 0.32, h * 0.09);
        }, { repeat: false });

      // 14) Hospital Red Cross Pad
      case 'redCrossPad':
        return buildTex(128, 128, (ctx, w, h) => {
          fr(ctx, '#E8EEF4', 0, 0, w, h);
          addGrain(ctx, w, h, 180, 'rgba(255,255,255,0.22)', 'rgba(100,116,139,0.12)', 2, 2, 29);
          sc(ctx, '#F59E0B', 4, w / 2, h / 2, w * 0.46);
          fc(ctx, '#FFFFFF', w / 2, h / 2, w * 0.425);
          fc(ctx, '#E11D48', w / 2, h / 2, w * 0.37);
          fr(ctx, '#FFFFFF', w * 0.415, h * 0.24, w * 0.17, h * 0.52);
          ctx.fillRect(w * 0.24, h * 0.415, w * 0.52, h * 0.17);
        }, { repeat: false });

      // 15) Plaza Refined Architectural Polychrome Glass-and-Steel Cube Face
      case 'rubikFace':
        return buildTex(128, 128, (ctx, w, h) => {
          fr(ctx, '#CBD5E1', 0, 0, w, h);
          fr(ctx, '#334155', 4, 4, w - 8, h - 8);
          const cols = ['#E11D48', '#F59E0B', '#0EA5E9', '#10B981', '#2563EB', '#F8FAFC', '#FBBF24', '#FB7185', '#38BDF8'];
          const cell = (w - 10) / 3;
          ctx.strokeStyle = 'rgba(248,250,252,0.45)'; ctx.lineWidth = 1.4;
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              const x = 8 + c * cell, y = 8 + r * cell, s = cell - 6;
              fr(ctx, cols[r * 3 + c], x, y, s, s);
              fr(ctx, lg(ctx, x, y, x + s, y + s, [0, 'rgba(255,255,255,0.42)', 0.45, 'rgba(255,255,255,0.06)', 1, 'rgba(15,23,42,0.16)']), x, y, s, s);
              ctx.strokeRect(x + 0.7, y + 0.7, s - 1.4, s - 1.4);
            }
          }
        }, { repeat: false });

      // 16) Stadium Striped Green Football Pitch
      case 'stadiumPitch':
        return buildTex(256, 256, (ctx, w, h) => {
          for (let i = 0; i < 10; i++) fr(ctx, (i & 1) === 0 ? '#318D40' : '#3E9E4C', 0, (i * h) / 10, w, h / 10 + 1);
          addGrain(ctx, w, h, 420, 'rgba(168,214,116,0.14)', 'rgba(22,68,28,0.14)', 2, 3, 27);
          const pX = 18, pY = 16;
          ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4;
          ctx.strokeRect(pX, pY, w - pX * 2, h - pY * 2);
          ctx.beginPath(); ctx.moveTo(pX, h / 2); ctx.lineTo(w - pX, h / 2); ctx.stroke();
          sc(ctx, 'rgba(255,255,255,0.95)', 4, w / 2, h / 2, 32);
          fc(ctx, '#FFFFFF', w / 2, h / 2, 4);
          for (const top of [1, 0]) {
            const by = top ? pY : h - pY - 38, gy = top ? pY : h - pY - 16, sy = top ? pY + 28 : h - pY - 28;
            ctx.strokeRect(w * 0.25, by, w * 0.5, 38);
            ctx.strokeRect(w * 0.37, gy, w * 0.26, 16);
            fc(ctx, '#FFFFFF', w / 2, sy, 3.5);
            ctx.beginPath(); ctx.arc(w / 2, sy, 22, (top ? 0.22 : 1.22) * Math.PI, (top ? 0.78 : 1.78) * Math.PI); ctx.stroke();
          }
          for (const [cx, cy, a0] of [[pX, pY, 0], [w - pX, pY, 0.5], [w - pX, h - pY, 1], [pX, h - pY, 1.5]]) {
            ctx.beginPath(); ctx.arc(cx, cy, 10, a0 * Math.PI, (a0 + 0.5) * Math.PI); ctx.stroke();
          }
        }, { repeat: false });

      // 16b) Stadium Pearl-White & Ice-Blue Luminous Diagrid Architectural Facade
      case 'stadiumFacade':
        return buildTex(256, 128, (ctx, w, h) => {
          fr(ctx, lg(ctx, 0, 0, 0, h, [0, '#F8FAFC', 0.5, '#E0F2FE', 1, '#CBD5E1']), 0, 0, w, h);
          const cw = w / 8, ch = h / 4;
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 8; c++) {
              const x = c * cw + (r % 2 ? cw * 0.5 : 0), y = r * ch;
              ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.68)' : 'rgba(186,230,253,0.52)';
              ctx.beginPath();
              ctx.moveTo(x, y + 2); ctx.lineTo(x + cw * 0.48, y + ch * 0.5); ctx.lineTo(x, y + ch - 2); ctx.lineTo(x - cw * 0.48, y + ch * 0.5);
              ctx.closePath(); ctx.fill();
            }
          }
          ctx.strokeStyle = 'rgba(148,163,184,0.55)'; ctx.lineWidth = 2;
          for (let i = -4; i <= 12; i++) {
            ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo((i + 2) * cw, h); ctx.moveTo(i * cw, 0); ctx.lineTo((i - 2) * cw, h); ctx.stroke();
          }
          addWeathering(ctx, w, h, 0.1, 0.16, 140, 28);
        }, { repeat: true, repX: 4, repY: 1 });

      // 16c) Stadium Multi-Tier Spectator Grandstands
      case 'stadiumSeats':
        return buildTex(256, 128, (ctx, w, h) => {
          fr(ctx, '#1E3A8A', 0, 0, w, h);
          const rh = h / 10, crowdCols = ['#F8FAFC', '#38BDF8', '#FACC15', '#F87171', '#60A5FA', '#FB923C', '#E2E8F0', '#34D399'];
          for (let r = 0; r < 10; r++) {
            const y = r * rh;
            fr(ctx, (r & 1) === 0 ? '#1D4ED8' : '#2563EB', 0, y, w, rh - 1.5);
            fr(ctx, 'rgba(15,23,42,0.35)', 0, y + rh - 2, w, 2);
            for (let c = 0; c < 36; c++) {
              if (((r * 37 + c * 17) % 11) < 8) fc(ctx, crowdCols[(r * 13 + c * 7) % 8], c * (w / 36) + 3.5, y + rh * 0.48, 2.2);
            }
          }
          ctx.fillStyle = '#E2E8F0';
          for (let a = 0; a < 4; a++) ctx.fillRect(a * (w / 4) + 2, 0, 7, h);
        }, { repeat: true, repX: 4, repY: 1 });

      // 16d) Stadium Glowing HD Jumbotron Match Scoreboard
      case 'stadiumJumbotron':
        return buildTex(256, 128, (ctx, w, h) => {
          adFrame(ctx, w, h, [0, '#0F172A', 0.5, '#1E3A8A', 1, '#0F172A'], '#38BDF8', 5, 8);
          fr(ctx, '#EF4444', 22, 34, 48, 42);
          fr(ctx, '#3B82F6', w - 70, 34, 48, 42);
          txt(ctx, '2 - 1', w / 2, 56, 34, '#FFFFFF', 'center', 'sans-serif');
          txt(ctx, 'LIVE MATCH', w / 2, 96, 16, '#FACC15', 'center', 'sans-serif');
        }, { repeat: false });

      // 16e) Tropical Water Park Sparkling Turquoise Lagoon & Mosaic Pool Caustics
      case 'waterParkPool':
        return buildTex(256, 256, (ctx, w, h) => {
          fr(ctx, rg(ctx, w * 0.5, h * 0.5, 12, w * 0.5, h * 0.5, w * 0.65, [0, '#38E8FF', 0.55, '#06B6D4', 1, '#0284C7']), 0, 0, w, h);
          ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1;
          for (let i = 0; i < w; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke(); }
          for (let i = 0; i < 14; i++) sc(ctx, 'rgba(224,249,255,0.45)', 2.5, ((i * 67 + 29) % (w - 40)) + 20, ((i * 97 + 41) % (h - 40)) + 20, 10 + (i % 4) * 5);
        }, { repeat: true, repX: 1, repY: 1 });

      // 17) Sports Arena Championship Deep-Cobalt & Emerald-Teal Tennis Court
      case 'tennisCourt':
        return buildTex(256, 256, (ctx, w, h) => {
          fr(ctx, '#0F766E', 0, 0, w, h);
          fr(ctx, '#14919B', 10, 10, w - 20, h - 20);
          fr(ctx, lg(ctx, 0, 26, 0, h - 26, [0, '#1D6FA5', 0.5, '#2563EB', 1, '#1E4E8C']), 32, 26, w - 64, h - 52);
          fr(ctx, 'rgba(15,23,42,0.22)', 30, h / 2 - 4, w - 60, 8);
          ctx.strokeStyle = 'rgba(255,255,255,0.96)'; ctx.lineWidth = 4.5;
          ctx.strokeRect(32, 26, w - 64, h - 52);
          ctx.beginPath();
          for (const [x0, y0, x1, y1] of [[52, 26, 52, h - 26], [w - 52, 26, w - 52, h - 26], [52, 72, w - 52, 72], [52, h - 72, w - 52, h - 72], [w / 2, 72, w / 2, h - 72], [w / 2, 26, w / 2, 36], [w / 2, h - 26, w / 2, h - 36]]) {
            ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
          }
          ctx.stroke();
        }, { repeat: false });

      // 18) Solar Plant Deep Sapphire PV Array Grid
      case 'solarGrid':
        return buildTex(256, 256, (ctx, w, h) => {
          fr(ctx, lg(ctx, 0, 0, w, h, [0, '#103582', 0.42, '#1D54B8', 0.65, '#3B82F6', 1, '#123A8C']), 0, 0, w, h);
          ctx.strokeStyle = 'rgba(219,234,254,0.85)'; ctx.lineWidth = 3;
          for (let i = 0; i <= 4; i++) {
            ctx.beginPath(); ctx.moveTo((i * w) / 4, 0); ctx.lineTo((i * w) / 4, h); ctx.moveTo(0, (i * h) / 4); ctx.lineTo(w, (i * h) / 4); ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(147, 197, 253, 0.42)';
          ctx.lineWidth = 1.2;
          for (let i = 1; i < 16; i++) {
            ctx.beginPath();
            ctx.moveTo((i * w) / 16, 0);
            ctx.lineTo((i * w) / 16, h);
            ctx.stroke();
          }
        }, { repeat: false });

      // 19) Organic Sunlit Meadow Grass (natural photographic multi-tone turf, replacing hyper-saturated neon digital green)
      case 'meadowGrass':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#6FA648';
          ctx.fillRect(0, 0, w, h);
          addBlotches(
            ctx, w, h, 26,
            ['rgba(148,188,88,0.22)', 'rgba(72,120,48,0.20)', 'rgba(176,184,96,0.13)', 'rgba(92,146,56,0.18)'],
            18, 46, 31
          );
          addGrain(ctx, w, h, 780, 'rgba(178,214,112,0.20)', 'rgba(54,96,36,0.17)', 2.4, 4.2, 32);
        }, { repeat: true, repX: 1, repY: 1 });

      // 19b) Seamless Linear Height-Bump Map for Organic Meadow Turf Relief
      case 'meadowBump':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#808080';
          ctx.fillRect(0, 0, w, h);
          addBlotches(ctx, w, h, 22, ['rgba(205,205,205,0.24)', 'rgba(55,55,55,0.22)'], 16, 40, 33);
          addGrain(ctx, w, h, 900, 'rgba(225,225,225,0.28)', 'rgba(42,42,42,0.26)', 2, 4, 34);
        }, { repeat: true, repX: 1, repY: 1, srgb: false });

      // 20) Natural Sunlit Cerulean/Teal Water Surface (layered organic caustics & gentle ripples — zero harsh geometric white stripes!)
      case 'waterSurface':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#1E86AE';
          ctx.fillRect(0, 0, w, h);
          addBlotches(
            ctx, w, h, 24,
            ['rgba(48,166,192,0.24)', 'rgba(18,98,136,0.24)', 'rgba(66,184,204,0.16)', 'rgba(14,82,118,0.20)'],
            20, 52, 35
          );
          // Soft toroidal organic sunlit caustic rings & gentle current filaments
          ctx.lineWidth = 1.6;
          for (let i = 0; i < 36; i++) {
            const cx = hash2(i, 36) * w, cy = hash2(i, 37) * h;
            const rx = 12 + hash2(i, 38) * 18;
            const ry = rx * (0.42 + hash2(i, 39) * 0.35);
            const rot = (hash2(i, 40) - 0.5) * 0.7;
            ctx.strokeStyle = i % 3 === 0 ? 'rgba(196,242,252,0.16)' : 'rgba(128,216,236,0.12)';
            toroidal(w, h, cx, cy, rx, (px, py) => {
              ctx.beginPath();
              ctx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
              ctx.stroke();
            });
          }
          addGrain(ctx, w, h, 180, 'rgba(220,248,255,0.16)', 'rgba(12,68,100,0.12)', 5, 1.8, 41);
        }, { repeat: true, repX: 28, repY: 28 });

      // 20b) Seamless Multi-Harmonic Linear Water Ripple Bump Map (paired with waterSurface)
      case 'waterBump':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#808080';
          ctx.fillRect(0, 0, w, h);
          addBlotches(ctx, w, h, 42, ['rgba(230,230,230,0.22)', 'rgba(34,34,34,0.22)'], 10, 26, 42);
          ctx.lineWidth = 2.4;
          for (let i = 0; i < 20; i++) {
            const y0 = (i / 20) * h;
            ctx.strokeStyle = (i & 1) ? 'rgba(224,224,224,0.22)' : 'rgba(42,42,42,0.20)';
            ctx.beginPath();
            for (let x = 0; x <= w; x += 16) {
              const t = (x / w) * Math.PI * 2;
              const wy = y0 + Math.sin(t * 2 + i * 0.8) * 5 + Math.cos(t * 3 - i * 1.1) * 3;
              if (x === 0) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            ctx.stroke();
          }
        }, { repeat: true, repX: 28, repY: 28, srgb: false });

      // 21) Warm Natural Coastal Sand Texture
      case 'sandShore':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#E2CEA0';
          ctx.fillRect(0, 0, w, h);
          addBlotches(ctx, w, h, 18, ['rgba(246,232,196,0.24)', 'rgba(186,154,102,0.20)'], 18, 44, 43);
          ctx.strokeStyle = 'rgba(176,144,90,0.12)';
          ctx.lineWidth = 3;
          for (let i = 0; i < 12; i++) {
            const y = (i / 12) * h;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 16) {
              const wy = y + Math.sin((x / w) * Math.PI * 2 + i) * 4;
              if (x === 0) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            ctx.stroke();
          }
          addGrain(ctx, w, h, 420, 'rgba(255,248,228,0.34)', 'rgba(156,124,74,0.22)', 2.4, 2, 44);
        }, { repeat: true });

      // 22) Clean Terracotta European Brick Masonry (for 3D relief walls with real windows/quoins)
      case 'brickWall':
        return buildTex(128, 128, (ctx, w, h) => {
          drawBrickMasonry(ctx, w, h, '#C66A44', ['#B85D38', '#D47950', '#C76D46', '#BE633E'], 'rgba(235,220,198,0.30)', 45);
        }, { repeat: true });

      // 23) Deep Red Civic / Industrial Brick (Fire Station, Power Plant, Brick Factory)
      case 'redBrick':
        return buildTex(128, 128, (ctx, w, h) => {
          drawBrickMasonry(ctx, w, h, '#B64938', ['#A23D2D', '#C45542', '#B44937', '#AD4232'], 'rgba(240,228,210,0.26)', 46);
        }, { repeat: true });

      // 24) Warm Honey-Ochre Schoolhouse Brick
      case 'yellowBrick':
        return buildTex(128, 128, (ctx, w, h) => {
          drawBrickMasonry(ctx, w, h, '#DC9F52', ['#CE9044', '#E6AD62', '#DC9D4E', '#D59648'], 'rgba(250,240,220,0.28)', 47);
        }, { repeat: true });

      // 25) Carved Neoclassical Ashlar Limestone Blocks
      case 'ashlarStone':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#EFE8DA';
          ctx.fillRect(0, 0, w, h);
          const rows = 8;
          const rh = h / rows;
          const cols = ['#F4EEE2', '#EBE3D3', '#E4DAC8', '#F0E9DC'];
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            const off = (r % 2) * 24;
            for (let x = -24; x < w; x += 48) {
              ctx.fillStyle = cols[Math.floor(hash2(r * 13 + x, 48) * cols.length)];
              ctx.fillRect(x + off + 1, y + 1, 46, rh - 2);
              ctx.fillStyle = 'rgba(255,253,246,0.24)';
              ctx.fillRect(x + off + 1, y + 1, 46, 1.4);
            }
            ctx.fillStyle = 'rgba(156, 142, 120, 0.36)';
            ctx.fillRect(0, y, w, 1.5);
          }
          addWeathering(ctx, w, h, 0.1, 0.14, 200, 49);
        }, { repeat: true });

      // 26) Crisp Architectural Clock Face (School, City Hall, Rail Hub)
      case 'clockFace':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#E5B856';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#FFFDF7';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, w * 0.43, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 4;
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6;
            ctx.beginPath();
            ctx.moveTo(w / 2 + Math.cos(a) * w * 0.32, h / 2 + Math.sin(a) * h * 0.32);
            ctx.lineTo(w / 2 + Math.cos(a) * w * 0.39, h / 2 + Math.sin(a) * h * 0.39);
            ctx.stroke();
          }
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(w / 2, h / 2);
          ctx.lineTo(w / 2, h * 0.24);
          ctx.moveTo(w / 2, h / 2);
          ctx.lineTo(w * 0.72, h * 0.56);
          ctx.stroke();
        }, { repeat: false });

      // 27) Schoolyard Multi-Sport Playground Court
      case 'schoolCourt':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#48B85B';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#E88B3C';
          ctx.fillRect(10, 12, w - 20, h - 24);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3.5;
          ctx.strokeRect(10, 12, w - 20, h - 24);
          ctx.beginPath();
          ctx.moveTo(w / 2, 12);
          ctx.lineTo(w / 2, h - 12);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
          ctx.stroke();
        }, { repeat: false });

      // 28) Parisian Café Striped Fabric Awnings
      case 'awningGreen':
        return buildTex(128, 64, (ctx, w, h) => {
          for (let i = 0; i < 8; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#16A34A' : '#FFFDF7';
            ctx.fillRect((i * w) / 8, 0, w / 8 + 1, h);
          }
        }, { repeat: false });

      case 'awningOrange':
        return buildTex(128, 64, (ctx, w, h) => {
          for (let i = 0; i < 8; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#EA580C' : '#FFFDF7';
            ctx.fillRect((i * w) / 8, 0, w / 8 + 1, h);
          }
        }, { repeat: false });

      // 29) Sleek Curtain-Wall Glass Panel revealing bustling modern office/studio interiors & people inside!
      case 'curtainGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          drawGlassGrid(ctx, w, h, '#196C9B', 'office', 17, 9, 4, false, 5, 10, 56, 51, (y) => {
            ctx.fillStyle = 'rgba(12,46,72,0.42)';
            ctx.fillRect(0, y, w, 6);
            ctx.fillStyle = 'rgba(236,248,255,0.72)';
            ctx.fillRect(0, y + 6, w, 3);
          }, 'rgba(236,248,255,0.8)');
          addWeathering(ctx, w, h, 0.1, 0.15, 0, 5, 0.03);
        }, { repeat: true });

      // 29b) Hospital Ward Interior Glass (bright clean medical wards with doctors, nurses & patients visible inside!)
      case 'hospitalGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          drawGlassGrid(ctx, w, h, '#1B7B8C', 'hospital', 11, 13, 7, false, 5, 10, 56, 51, (y) => {
            ctx.fillStyle = '#E6F4F7';
            ctx.fillRect(0, y, w, 7);
            ctx.fillStyle = 'rgba(15,76,92,0.35)';
            ctx.fillRect(0, y + 7, w, 3);
          }, 'rgba(240,252,255,0.85)');
          addWeathering(ctx, w, h, 0.1, 0.14, 0, 5, 0.025);
        }, { repeat: true });

      case 'hospitalEmissive':
        return buildTex(512, 512, (ctx, w, h) => {
          drawGlassGrid(ctx, w, h, '#000000', 'hospital', 11, 13, 7, true, 5, 10, 56, 51);
        }, { repeat: true });

      // 29c) Vivid High-Tech Industrial & R&D Lab Curtain-Wall Glass (deep sapphire-cyan glazing with lit labs, monitors & engineers!)
      case 'techLabGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          fr(ctx, lg(ctx, 0, 0, 0, h, [0, '#0C436B', 0.5, '#156A99', 1, '#0F4D78']), 0, 0, w, h);
          for (let row = 0; row < h / 64; row++) {
            const y = row * 64;
            for (let col = 0; col < w / 64; col++) {
              const x = col * 64, seed = row * 23 + col * 11 + 5, warm = (seed % 3) === 0;
              fr(ctx, lg(ctx, x + 4, y + 8, x + 4, y + 60, warm ? [0, '#FFF3D1', 0.58, '#DFC496', 1, '#7A5E42'] : [0, '#DDF9FF', 0.56, '#7ACCE3', 1, '#1E5573']), x + 4, y + 9, 56, 51);
              fr(ctx, warm ? '#FFFBEB' : '#E0FDFF', x + 12, y + 11, 40, 4);
              fr(ctx, '#1E293B', x + 8, y + 46, 48, 12);
              fr(ctx, (seed & 1) === 0 ? '#22D3EE' : '#34D399', x + 11, y + 34, 16, 11);
              if ((seed & 3) !== 1) {
                fr(ctx, (seed % 3) === 1 ? '#F59E0B' : (seed % 3) === 2 ? '#0D9488' : '#F8FAFC', x + 35, y + 34, 11, 15);
                fc(ctx, '#F5CBA7', x + 40.5, y + 29, 4.4);
                fr(ctx, '#0F172A', x + 36.5, y + 24, 8, 3.5);
              }
              fr(ctx, lg(ctx, x + 4, y + 9, x + 60, y + 60, [0, 'rgba(186,236,255,0.34)', 0.45, 'rgba(14,116,168,0.24)', 1, 'rgba(7,54,88,0.36)']), x + 4, y + 9, 56, 51);
            }
            fr(ctx, '#0E2E4A', 0, y, w, 6);
            fr(ctx, '#DCEAF6', 0, y + 6, w, 3);
          }
          for (let x = 0; x < w; x += 64) fr(ctx, '#CFE3F4', x, 0, 4, h);
          addWeathering(ctx, w, h, 0.1, 0.15, 0, 5, 0.025);
        }, { repeat: true });

      case 'techLabEmissive':
        return buildTex(512, 512, (ctx, w, h) => {
          fr(ctx, '#000000', 0, 0, w, h);
          for (let row = 0; row < h / 64; row++) {
            const y = row * 64;
            for (let col = 0; col < w / 64; col++) {
              const x = col * 64, seed = row * 23 + col * 11 + 5;
              if ((seed % 6) === 5) continue;
              const warm = (seed & 1) === 0;
              fr(ctx, warm ? '#FFE28A' : '#74F0FF', x + 5, y + 10, 54, 49);
              fr(ctx, '#1E293B', x + 10, y + 47, 44, 9);
              fr(ctx, warm ? '#FFFCE6' : '#E0FDFF', x + 12, y + 12, 40, 5);
            }
          }
        }, { repeat: true });

      // 30) High-Speed Express Bullet Train Side Livery
      case 'trainExpressSide':
        return buildTex(512, 128, (ctx, w, h) => {
          fr(ctx, '#F8FAFC', 0, 0, w, h);
          fr(ctx, '#CBD5E1', 0, h * 0.84, w, h * 0.16);
          fr(ctx, '#94A3B8', 0, h * 0.82, w, 3);
          fr(ctx, '#E2E8F0', 0, 0, w, 10);
          fr(ctx, '#DC2626', 0, h * 0.58, w, 10);
          fr(ctx, '#1D4ED8', 0, h * 0.67, w, 15);
          fr(ctx, '#60A5FA', 0, h * 0.67, w, 3);
          fr(ctx, '#0F172A', 14, h * 0.16, w - 28, h * 0.37);
          for (const wx of [78, 134, 190, 246, 302, 358, 414]) {
            fr(ctx, lg(ctx, wx, h * 0.19, wx, h * 0.5, [0, '#0C1E38', 0.45, '#1D4D7A', 1, '#38BDF8']), wx, h * 0.19, 44, h * 0.31);
            ctx.fillStyle = 'rgba(224,242,254,0.34)';
            ctx.beginPath();
            ctx.moveTo(wx + 4, h * 0.19); ctx.lineTo(wx + 18, h * 0.19); ctx.lineTo(wx + 8, h * 0.5); ctx.lineTo(wx, h * 0.5);
            ctx.closePath(); ctx.fill();
            fr(ctx, '#334155', wx + 45, h * 0.17, 10, h * 0.35);
          }
          for (const dx of [18, 466]) {
            fr(ctx, '#E2E8F0', dx, h * 0.14, 34, h * 0.72);
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.5; ctx.strokeRect(dx, h * 0.14, 34, h * 0.72);
            fr(ctx, '#0F172A', dx + 6, h * 0.2, 22, h * 0.28);
            fr(ctx, '#38BDF8', dx + 8, h * 0.22, 18, h * 0.22);
            fr(ctx, '#DC2626', dx, h * 0.58, 34, 10);
            fr(ctx, '#1D4ED8', dx, h * 0.67, 34, 15);
          }
        }, { repeat: false });

      case 'trainExpressEmissive':
        return buildTex(512, 128, (ctx, w, h) => {
          fr(ctx, '#000000', 0, 0, w, h);
          ctx.fillStyle = '#FDE68A';
          for (const wx of [78, 134, 190, 246, 302, 358, 414]) ctx.fillRect(wx + 2, h * 0.21, 40, h * 0.27);
          for (const dx of [18, 466]) ctx.fillRect(dx + 8, h * 0.22, 18, h * 0.22);
        }, { repeat: false });

      // 31) Urban Elevated Light-Rail / Skytrain Metro Side Livery
      case 'trainMetroSide':
        return buildTex(512, 128, (ctx, w, h) => {
          fr(ctx, '#F1F5F9', 0, 0, w, h);
          fr(ctx, '#CBD5E1', 0, 0, w, 12);
          ctx.fillRect(0, h * 0.84, w, h * 0.16);
          fr(ctx, '#06B6D4', 0, h * 0.57, w, 16);
          fr(ctx, '#0369A1', 0, h * 0.72, w, 12);
          fr(ctx, '#22D3EE', 0, h * 0.1, w, 7);
          fr(ctx, '#0F172A', 10, h * 0.18, w - 20, h * 0.36);
          for (const wx of [16, 134, 198, 262, 326, 444]) {
            const ww = wx === 16 || wx === 444 ? 46 : 54;
            fr(ctx, lg(ctx, wx, h * 0.2, wx, h * 0.51, [0, '#0B1E36', 0.5, '#164E63', 1, '#38BDF8']), wx, h * 0.2, ww, h * 0.31);
            fr(ctx, 'rgba(207,250,254,0.32)', wx + 4, h * 0.2, 12, h * 0.31);
          }
          for (const dx of [72, 388]) {
            fr(ctx, '#E2E8F0', dx, h * 0.15, 52, h * 0.74);
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.5; ctx.strokeRect(dx, h * 0.15, 52, h * 0.74);
            fr(ctx, '#0F172A', dx + 5, h * 0.2, 19, h * 0.34); ctx.fillRect(dx + 28, h * 0.2, 19, h * 0.34);
            fr(ctx, '#22D3EE', dx + 7, h * 0.22, 15, h * 0.28); ctx.fillRect(dx + 30, h * 0.22, 15, h * 0.28);
            fr(ctx, '#1E293B', dx + 25, h * 0.15, 2.5, h * 0.74);
            fr(ctx, '#FACC15', dx + 2, h * 0.58, 48, 5);
            fr(ctx, '#06B6D4', dx + 2, h * 0.64, 48, 12);
          }
        }, { repeat: false });

      case 'trainMetroEmissive':
        return buildTex(512, 128, (ctx, w, h) => {
          fr(ctx, '#000000', 0, 0, w, h);
          ctx.fillStyle = '#FEF08A';
          for (const wx of [16, 134, 198, 262, 326, 444]) ctx.fillRect(wx + 2, h * 0.22, (wx === 16 || wx === 444 ? 46 : 54) - 4, h * 0.27);
          for (const dx of [72, 388]) { ctx.fillRect(dx + 7, h * 0.22, 15, h * 0.28); ctx.fillRect(dx + 30, h * 0.22, 15, h * 0.28); }
        }, { repeat: false });

      // 32) Big Ben (Elizabeth Tower) Square Gilded Neo-Gothic Clock Dial
      case 'bigBenClock':
        return buildTex(256, 256, (ctx, w, h) => {
          const cx = w / 2, cy = h / 2;
          adFrame(ctx, w, h, '#D8B671', '#6E501F', 8, 4);
          ctx.strokeStyle = '#EAB949'; ctx.lineWidth = 5; ctx.strokeRect(11, 11, w - 22, h - 22);
          for (const [sx, sy] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) {
            fc(ctx, '#7C5A21', sx, sy, 15); fc(ctx, '#F2C95D', sx, sy, 10); fc(ctx, '#8B2E24', sx, sy, 5);
          }
          fc(ctx, '#B8892B', cx, cy, w * 0.445);
          sc(ctx, '#F8D872', 4, cx, cy, w * 0.43);
          fc(ctx, rg(ctx, cx, cy, 8, cx, cy, w * 0.41, [0, '#FFFDF7', 0.75, '#FAF3DC', 1, '#EDE0BA']), cx, cy, w * 0.405);
          for (const rr of [0.385, 0.275, 0.165]) sc(ctx, '#C89B3C', 2.4, cx, cy, w * rr);
          ctx.lineWidth = 1.8;
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6;
            ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * w * 0.165, cy + Math.sin(a) * w * 0.165); ctx.lineTo(cx + Math.cos(a) * w * 0.385, cy + Math.sin(a) * w * 0.385); ctx.stroke();
            sc(ctx, '#D4A53E', 2, cx + Math.cos(a) * w * 0.11, cy + Math.sin(a) * w * 0.11, 8);
          }
          ctx.strokeStyle = '#1E293B';
          for (let i = 0; i < 60; i++) {
            const a = (i * Math.PI) / 30, isHr = i % 5 === 0;
            ctx.lineWidth = isHr ? 3.2 : 1.4;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * w * (isHr ? 0.358 : 0.37), cy + Math.sin(a) * w * (isHr ? 0.358 : 0.37));
            ctx.lineTo(cx + Math.cos(a) * w * 0.398, cy + Math.sin(a) * w * 0.398);
            ctx.stroke();
          }
          const nums = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6 - Math.PI / 2;
            ctx.save(); ctx.translate(cx + Math.cos(a) * w * 0.322, cy + Math.sin(a) * w * 0.322); ctx.rotate(a + Math.PI / 2);
            txt(ctx, nums[i], 0, 0, 18, '#0F172A', 'center', 'Georgia,serif');
            ctx.restore();
          }
          const drawHand = (ang, len, wid, spade) => {
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
            ctx.fillStyle = '#0B1220'; ctx.beginPath();
            ctx.moveTo(-wid * 0.65, 14); ctx.lineTo(-wid * 0.45, -len * 0.68);
            if (spade) { ctx.lineTo(-wid * 1.4, -len * 0.72); ctx.lineTo(0, -len); ctx.lineTo(wid * 1.4, -len * 0.72); }
            else ctx.lineTo(0, -len);
            ctx.lineTo(wid * 0.45, -len * 0.68); ctx.lineTo(wid * 0.65, 14); ctx.closePath(); ctx.fill(); ctx.restore();
          };
          drawHand(-Math.PI * 0.32, w * 0.23, 6.2, true);
          drawHand(Math.PI * 0.34, w * 0.355, 4.2, false);
          fc(ctx, '#EAB308', cx, cy, 8.5);
          sc(ctx, '#0F172A', 2, cx, cy, 8.5);
        }, { repeat: false });

      case 'bigBenClockEmissive':
        return buildTex(256, 256, (ctx, w, h) => {
          const cx = w / 2, cy = h / 2;
          fr(ctx, '#000000', 0, 0, w, h);
          fc(ctx, rg(ctx, cx, cy, 6, cx, cy, w * 0.4, [0, '#FFFBEB', 0.75, '#FEF08A', 1, '#F59E0B']), cx, cy, w * 0.395);
          ctx.strokeStyle = '#000000'; ctx.lineWidth = 7; ctx.beginPath();
          ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(-Math.PI * 0.32) * w * 0.22, cy - Math.cos(-Math.PI * 0.32) * w * 0.22);
          ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(Math.PI * 0.34) * w * 0.35, cy - Math.cos(Math.PI * 0.34) * w * 0.35);
          ctx.stroke();
        }, { repeat: false });

      // 33) Elizabeth Tower Honey Anston Limestone Perpendicular-Gothic Shaft
      case 'bigBenShaft':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#DFC07E';
          ctx.fillRect(0, 0, w, h);
          // Subtle horizontal ashlar courses
          ctx.fillStyle = 'rgba(130, 96, 42, 0.14)';
          for (let y = 0; y < h; y += 16) ctx.fillRect(0, y, w, 1.5);
          // 5 recessed perpendicular-Gothic vertical bays
          const bays = 5;
          const bw = w / bays;
          for (let c = 0; c < bays; c++) {
            const x0 = c * bw;
            // Raised sunlit stone pier & recessed groove
            ctx.fillStyle = '#EDD59D';
            ctx.fillRect(x0, 0, 7, h);
            ctx.fillStyle = '#A88242';
            ctx.fillRect(x0 + 7, 0, 3, h);
            ctx.fillRect(x0 + bw - 3, 0, 3, h);
            // 4 vertical tiers of narrow pointed-arch Gothic lancet windows & carved stone spandrels
            for (let r = 0; r < 4; r++) {
              const y0 = r * 64;
              // Carved spandrel band
              ctx.fillStyle = '#C7A058';
              ctx.fillRect(x0 + 10, y0, bw - 13, 14);
              ctx.fillStyle = '#F5E4B8';
              ctx.fillRect(x0 + 10, y0, bw - 13, 2.5);
              ctx.fillStyle = '#8F6A2E';
              ctx.fillRect(x0 + 10, y0 + 12, bw - 13, 2);
              // Pointed Gothic lancet opening with nuanced leaded-glass reflection depth
              const lx = x0 + 15, lw = bw - 23, ly = y0 + 20, lh = 38;
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(lx, ly + lh);
              ctx.lineTo(lx, ly + 11);
              ctx.quadraticCurveTo(lx + lw * 0.5, ly - 3, lx + lw, ly + 11);
              ctx.lineTo(lx + lw, ly + lh);
              ctx.closePath();
              ctx.fillStyle = '#314457';
              ctx.fill();
              ctx.clip();
              addGlassDepth(ctx, lx, ly, lw, lh, c * 5 + r);
              ctx.restore();
              // Central delicate stone mullion & transom
              ctx.fillStyle = '#E5C786';
              ctx.fillRect(lx + lw * 0.5 - 1.2, ly + 4, 2.4, lh - 4);
              ctx.fillRect(lx, ly + lh * 0.52, lw, 2);
            }
          }
          addWeathering(ctx, w, h, 0.15, 0.22, 220, 51);
        }, { repeat: true });

      case 'bigBenShaftEmissive':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const bays = 5;
          const bw = w / bays;
          for (let c = 0; c < bays; c++) {
            for (let r = 0; r < 4; r++) {
              if (((c * 5 + r * 3) % 7) > 3) continue;
              ctx.fillStyle = ((c + r) % 2 === 0) ? '#FDE68A' : '#FBBF24';
              ctx.fillRect(c * bw + 17, r * 64 + 27, bw - 27, 26);
            }
          }
        }, { repeat: true });

      // 34) Palace of Westminster Neo-Gothic Mullioned Facade
      case 'westminsterFacade':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#DFBF7C';
          ctx.fillRect(0, 0, w, h);
          // Stone string courses & diapered Gothic spandrel friezes
          for (const sy of [0, 118, 236]) {
            ctx.fillStyle = '#BE964E';
            ctx.fillRect(0, sy, w, 18);
            ctx.fillStyle = '#F3DFB0';
            ctx.fillRect(0, sy, w, 3);
            ctx.fillStyle = '#8A662C';
            ctx.fillRect(0, sy + 15, w, 3);
          }
          const bays = 4;
          const bw = w / bays;
          for (let c = 0; c < bays; c++) {
            const x0 = c * bw;
            // Protruding Gothic pier pilaster
            ctx.fillStyle = '#EED7A1';
            ctx.fillRect(x0, 0, 10, h);
            ctx.fillStyle = '#A67F3F';
            ctx.fillRect(x0 + 10, 0, 3, h);
            // 2 grand tiers of triple-mullioned pointed Gothic bay windows
            for (let r = 0; r < 2; r++) {
              const wy = r === 0 ? 24 : 142;
              const wh = 86;
              const wx = x0 + 16;
              const ww = bw - 22;
              ctx.fillStyle = '#9D783B';
              ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
              const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
              g.addColorStop(0, '#2A4156');
              g.addColorStop(0.55, '#3E607D');
              g.addColorStop(1, '#26394B');
              ctx.fillStyle = g;
              ctx.fillRect(wx, wy, ww, wh);
              // Pointed Gothic stone tracery cusps + 2 slim vertical mullions & 2 horizontal transoms
              ctx.fillStyle = '#E4C684';
              ctx.fillRect(wx + ww * 0.33 - 1.5, wy, 3, wh);
              ctx.fillRect(wx + ww * 0.67 - 1.5, wy, 3, wh);
              ctx.fillRect(wx, wy + wh * 0.34, ww, 3);
              ctx.fillRect(wx, wy + wh * 0.68, ww, 3);
              // Carved trefoil arch spandrel across window head
              ctx.fillStyle = '#D9B66E';
              ctx.fillRect(wx, wy, ww, 8);
              for (let k = 0; k < 3; k++) {
                ctx.fillStyle = '#2A4156';
                ctx.beginPath();
                ctx.arc(wx + ww * (0.165 + k * 0.335), wy + 10, ww * 0.12, Math.PI, 0);
                ctx.fill();
              }
            }
          }
          addWeathering(ctx, w, h, 0.15, 0.22, 220, 52);
        }, { repeat: true });

      case 'westminsterEmissive':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const bays = 4;
          const bw = w / bays;
          for (let c = 0; c < bays; c++) {
            for (let r = 0; r < 2; r++) {
              const wy = r === 0 ? 32 : 150;
              ctx.fillStyle = ((c + r) % 2 === 0) ? '#FEF08A' : '#FDBA4D';
              ctx.fillRect(c * bw + 18, wy, bw - 26, 74);
              // Keep stone mullions dark in silhouette
              ctx.fillStyle = '#000000';
              const ww = bw - 22;
              const wx = c * bw + 16;
              ctx.fillRect(wx + ww * 0.33 - 1.5, wy, 3, 76);
              ctx.fillRect(wx + ww * 0.67 - 1.5, wy, 3, 76);
              ctx.fillRect(wx, wy + 22, ww, 3);
              ctx.fillRect(wx, wy + 50, ww, 3);
            }
          }
        }, { repeat: true });

      // 35) Sydney Opera House Glossy White & Warm Cream Swedish Ceramic Chevron Tiles
      case 'operaTiles':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(0, 0, w, h);
          // Subtle warm ivory-cream chevron tile bands & delicate rib lines (matching Utzon's glazed/matte ceramic pattern)
          ctx.strokeStyle = '#EAE4D8';
          ctx.lineWidth = 4;
          for (let y = -128; y < 256; y += 14) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w * 0.5, y + 26);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
          // Fine precast concrete rib seam lines along shell span + ceramic micro-glaze
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
          ctx.lineWidth = 1.2;
          for (let x = 0; x < w; x += 16) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
          addWeathering(ctx, w, h, 0.06, 0.12, 100, 53, 0.03);
        }, { repeat: true });

      // 36) Sydney Opera House Recessed Bronze-Mullion Suspended Glass Curtain Wall
      case 'operaGlass':
        return buildTex(128, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#162738');
          g.addColorStop(0.45, '#253D4E');
          g.addColorStop(0.85, '#3E3A36');
          g.addColorStop(1, '#26201C');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Subtle angled harbour sky reflection sheen
          addGlassDepth(ctx, 0, 0, w, h, 3);
          // Fine bronze-gold radiating structural mullions & glazing transoms
          ctx.strokeStyle = '#B29060';
          ctx.lineWidth = 2;
          for (let x = 8; x < w; x += 16) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
          ctx.strokeStyle = '#7C6342';
          ctx.lineWidth = 1.5;
          for (let y = 16; y < h; y += 22) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
        }, { repeat: true });

      case 'operaGlassEmissive':
        return buildTex(128, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#B45309');
          g.addColorStop(0.5, '#F59E0B');
          g.addColorStop(1, '#FEF08A');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Dark silhouetted bronze mullions over warm concert hall glow
          ctx.fillStyle = '#000000';
          for (let x = 7; x < w; x += 16) ctx.fillRect(x, 0, 2.5, h);
          for (let y = 15; y < h; y += 22) ctx.fillRect(0, y, w, 2);
        }, { repeat: true });

      // 37) Statue of Liberty Tabula Ansata Inscribed Tablet (JULY IV MDCCLXXVI)
      case 'libertyTablet':
        return buildTex(64, 96, (ctx, w, h) => {
          ctx.fillStyle = '#78D0B6';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#337562';
          ctx.lineWidth = 6;
          ctx.strokeRect(4, 4, w - 8, h - 8);
          ctx.fillStyle = '#5CB99E';
          ctx.fillRect(8, 8, w - 16, h - 16);
          ctx.fillStyle = '#25594A';
          ctx.font = 'bold 10px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('JULY IV', w / 2, h * 0.36);
          ctx.font = 'bold 8px Georgia, serif';
          ctx.fillText('MDCCLXXVI', w / 2, h * 0.62);
          ctx.fillRect(14, h * 0.48, w - 28, 2);
        }, { repeat: false });

      // 38) Residential Lv.3 Interior Apartment Glazing (512x512 sliding glass doors showing lived-in apartments, furniture & people!)
      case 'res3InteriorGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#18344B';
          ctx.fillRect(0, 0, w, h);

          const rows = 4;
          const cols = 4;
          const cellW = w / cols;
          const cellH = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const x = c * cellW;
              const y = r * cellH;
              const seed = r * 13 + c * 29 + 7;
              drawInteriorRoom(ctx, x + 6, y + 8, cellW - 12, cellH - 14, 'res', seed, false);

              // Soft sheer curtain drapery framing apartment sliding-door edges
              if ((seed % 5) < 3) {
                ctx.fillStyle = 'rgba(255, 250, 240, 0.38)';
                ctx.fillRect(x + 7, y + 9, (cellW - 16) * 0.16, cellH - 18);
                ctx.fillRect(x + cellW - 7 - (cellW - 16) * 0.14, y + 9, (cellW - 16) * 0.14, cellH - 18);
              }

              // Center sliding-door aluminum stile + bronze frame surround
              ctx.fillStyle = '#18344B';
              ctx.fillRect(x + cellW * 0.5 - 2, y + 6, 4, cellH - 12);
              ctx.strokeStyle = '#132B40';
              ctx.lineWidth = 6;
              ctx.strokeRect(x + 3, y + 4, cellW - 6, cellH - 8);
              ctx.fillStyle = '#0F2233';
              ctx.fillRect(x, y, cellW, 6);
            }
          }
        }, { repeat: true });

      case 'res3Emissive':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const rows = 4;
          const cols = 4;
          const cw = w / cols;
          const ch = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const x = c * cw;
              const y = r * ch;
              drawInteriorRoom(ctx, x + 6, y + 8, cw - 12, ch - 14, 'res', r * 13 + c * 29 + 7, true);
              ctx.fillStyle = '#000000';
              ctx.fillRect(x + cw * 0.5 - 2, y + 4, 4, ch - 8);
            }
          }
        }, { repeat: true });

      // 39) Architectural Travertine / Granite Plaza Pavers (256x256)
      case 'paverPlaza':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#B8B3A8';
          ctx.fillRect(0, 0, w, h);
          const rows = 8;
          const cols = 8;
          const cw = w / cols;
          const ch = h / rows;
          const shades = ['#EAE6DD', '#E0DCD2', '#D8D3C8', '#E5E1D8', '#D3CEC2'];
          for (let r = 0; r < rows; r++) {
            const off = (r % 2) * (cw * 0.5);
            for (let c = -1; c <= cols; c++) {
              const x = c * cw + off;
              const y = r * ch;
              ctx.fillStyle = shades[Math.floor(hash2(r * 13 + c + 4, 54) * shades.length)];
              ctx.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
              ctx.fillStyle = 'rgba(255,253,246,0.26)';
              ctx.fillRect(x + 2, y + 2, cw - 4, 2);
              ctx.fillStyle = 'rgba(64,58,48,0.14)';
              ctx.fillRect(x + 2, y + ch - 3, cw - 4, 1.5);
            }
          }
          addBlotches(ctx, w, h, 14, ['rgba(255,250,240,0.12)', 'rgba(92,86,74,0.10)'], 16, 40, 55);
          addGrain(ctx, w, h, 380, 'rgba(255,255,250,0.20)', 'rgba(72,68,60,0.15)', 2.2, 2.2, 56);
        }, { repeat: true, repX: 2, repY: 2 });

      // 40) Organic Site Lawn Plinth Texture (256x256, harmonized with natural sunlit meadowGrass)
      case 'siteLawn':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#5E9842';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 8; i++) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 186, 86, 0.14)' : 'rgba(46, 94, 36, 0.12)';
            ctx.fillRect(0, (i * h) / 8, w, h / 8);
          }
          addBlotches(ctx, w, h, 16, ['rgba(146,186,88,0.18)', 'rgba(58,104,42,0.16)'], 16, 38, 57);
          addGrain(ctx, w, h, 540, 'rgba(176,214,108,0.22)', 'rgba(40,84,32,0.20)', 2, 3.8, 58);
        }, { repeat: true, repX: 2, repY: 2 });

      // 41) Crisp 512x256 Procedural Sunlit Sky-Dome Equirectangular Reflection Environment Map (for PMREM PBR IBL)
      case 'skyEnvMap': {
        const tex = buildTex(512, 256, (ctx, w, h) => {
          fr(ctx, lg(ctx, 0, 0, 0, h, [0, '#1054AC', 0.18, '#287FD6', 0.36, '#6AC0F2', 0.475, '#D7F1FF', 0.505, '#FFF4DC', 0.545, '#B7A98E', 0.64, '#88A672', 0.8, '#586A54', 1, '#2E3B39']), 0, 0, w, h);
          const sx = w * 0.24, sy = h * 0.24;
          fr(ctx, rg(ctx, sx, sy, 4, sx, sy, 86, [0, 'rgba(255,254,245,1)', 0.14, 'rgba(255,246,214,0.92)', 0.42, 'rgba(255,232,178,0.34)', 1, 'rgba(255,232,178,0)']), 0, 0, w, h * 0.62);
          for (const [ux, uy, rx, ry, a] of [[0.1, 0.35, 68, 13, 0.42], [0.22, 0.38, 54, 10, 0.34], [0.46, 0.31, 82, 15, 0.46], [0.6, 0.36, 74, 12, 0.4], [0.78, 0.29, 64, 14, 0.42], [0.89, 0.39, 58, 10, 0.32], [0.36, 0.2, 48, 8, 0.26], [0.68, 0.22, 56, 9, 0.28]]) {
            const cx = ux * w, cy = uy * h;
            ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
            fc(ctx, rg(ctx, 0, -ry * 0.2, 2, 0, 0, rx, [0, `rgba(255,253,248,${a})`, 0.55, `rgba(235,246,255,${(a * 0.52).toFixed(3)})`, 1, 'rgba(235,246,255,0)']), 0, 0, rx);
            ctx.restore();
          }
          for (let i = 0; i < 16; i++) {
            fr(ctx, (i & 1) ? 'rgba(210,188,154,0.16)' : 'rgba(116,154,94,0.16)', hash2(i, 60) * w, h * 0.53, 22 + hash2(i, 61) * 44, h * 0.16);
          }
        }, { repeat: false, srgb: true });
        if (tex) { tex.mapping = EquirectangularReflectionMapping; tex.needsUpdate = true; }
        return tex;
      }

      // 42) City Transit Bus Panoramic Side Windows with Visible Passengers Inside
      case 'busGlass':
        return buildTex(256, 64, (ctx, w, h) => {
          fr(ctx, lg(ctx, 0, 0, 0, h, [0, '#0E243B', 0.55, '#1D496E', 1, '#0F2A44']), 0, 0, w, h);
          const bw = w / 6;
          for (let i = 0; i < 6; i++) {
            const x = i * bw + 4, ww = bw - 8;
            fr(ctx, 'rgba(254,243,199,0.34)', x, 8, ww, h - 16);
            if (i !== 2) drawInteriorPerson(ctx, x + ww * 0.52, h - 8, h * 0.72, INTERIOR_OUTFITS.res[i % 6], '#0F172A', '#F5CBA7', 'stand', false);
            fr(ctx, 'rgba(186,230,253,0.24)', x, 8, ww * 0.35, h - 16);
            fr(ctx, '#0F172A', i * bw, 0, 4, h);
          }
        }, { repeat: false });

      // 43-51) Crisp Procedural Bilingual Building Advertisements & Architectural Signage (Zero Asset Bloat!)
      case 'adTech':
        return buildTex(256, 128, (ctx, w, h) => {
          adFrame(ctx, w, h, [0, '#0B1230', 0.55, '#1D4ED8', 1, '#06B6D4'], 'rgba(103,232,249,0.85)', 3);
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(50, h * 0.5, 28, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#67E8F9';
          ctx.beginPath(); ctx.arc(50, h * 0.5, 11, 0, Math.PI * 2); ctx.fill();
          txt(ctx, 'FUTURE AI', 86, 46, 25, '#FFFFFF');
          txt(ctx, '未来科技 · SMART CITY', 86, 84, 14, '#A5F3FC');
        }, { repeat: false });

      case 'adCoffee':
        return buildTex(256, 96, (ctx, w, h) => {
          adFrame(ctx, w, h, [0, '#3B1F11', 1, '#7C3A16'], '#F59E0B', 4, 4);
          ctx.fillStyle = '#FFFBEB';
          ctx.fillRect(24, 34, 34, 32);
          ctx.strokeStyle = '#FFFBEB';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(58, 49, 9, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
          ctx.fillStyle = '#FDE68A';
          ctx.fillRect(18, 68, 48, 6); ctx.fillRect(32, 18, 4, 11); ctx.fillRect(44, 14, 4, 15);
          txt(ctx, 'STAR CAFE', 80, 36, 25, '#FFFBEB');
          txt(ctx, '城市精品咖啡 · ROAST', 80, 66, 14, '#FDE68A');
        }, { repeat: false });

      case 'adAuto':
        return buildTex(256, 128, (ctx, w, h) => {
          adFrame(ctx, w, h, [0, '#064E3B', 0.55, '#0D9488', 1, '#0F172A'], '#34D399');
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.moveTo(16, 86); ctx.lineTo(24, 62); ctx.lineTo(54, 48); ctx.lineTo(94, 52); ctx.lineTo(108, 70); ctx.lineTo(108, 86);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath(); ctx.arc(36, 88, 10, 0, Math.PI * 2); ctx.arc(88, 88, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(64, 18); ctx.lineTo(50, 38); ctx.lineTo(62, 38); ctx.lineTo(56, 52); ctx.lineTo(74, 32); ctx.lineTo(62, 32);
          ctx.closePath(); ctx.fill();
          txt(ctx, 'ECO EV', 120, 46, 30, '#FFFFFF');
          txt(ctx, '新能源智行', 120, 82, 17, '#6EE7B7');
        }, { repeat: false });

      case 'adFashion':
        return buildTex(128, 256, (ctx, w, h) => {
          adFrame(ctx, w, h, [0, '#BE185D', 0.55, '#EC4899', 1, '#7E22CE'], '#FDE047', 5);
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.moveTo(w * 0.5, 22); ctx.lineTo(w * 0.78, 52); ctx.lineTo(w * 0.5, 82); ctx.lineTo(w * 0.22, 52);
          ctx.closePath(); ctx.fill();
          txt(ctx, 'LUXE', w * 0.5, 118, 30, '#FFFFFF', 'center');
          txt(ctx, '时尚', w * 0.5, 160, 28, '#FEF08A', 'center');
          txt(ctx, '百货', w * 0.5, 198, 28, '#FEF08A', 'center');
          txt(ctx, 'GRAND SALE', w * 0.5, 232, 14, '#FFFFFF', 'center', 'sans-serif');
        }, { repeat: false });

      case 'adTravel':
        return buildTex(256, 128, (ctx, w, h) => {
          adFrame(ctx, w, h, [0, '#0284C7', 0.6, '#38BDF8', 1, '#F97316'], '#FFFFFF');
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(54, 92, 42, Math.PI * 1.1, Math.PI * 1.85); ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(26, 62); ctx.lineTo(74, 34); ctx.lineTo(84, 40); ctx.lineTo(54, 62); ctx.lineTo(72, 74); ctx.lineTo(60, 78); ctx.lineTo(44, 66);
          ctx.closePath(); ctx.fill();
          txt(ctx, 'SKY AIR', 96, 46, 27, '#FFFFFF');
          txt(ctx, '环游世界 · FLY NOW', 96, 84, 14, '#FEF08A');
        }, { repeat: false });

      case 'adDrink':
        return buildTex(128, 256, (ctx, w, h) => {
          adFrame(ctx, w, h, [0, '#DC2626', 0.6, '#F97316', 1, '#FACC15'], '#FFFFFF', 5, 5, true);
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(44, 24, 40, 68);
          ctx.fillStyle = '#38BDF8'; ctx.fillRect(48, 36, 32, 30);
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath(); ctx.arc(32, 36, 6, 0, Math.PI * 2); ctx.arc(96, 48, 8, 0, Math.PI * 2); ctx.arc(90, 26, 5, 0, Math.PI * 2); ctx.fill();
          txt(ctx, 'FIZZ+', w * 0.5, 130, 30, '#FFFFFF', 'center');
          txt(ctx, '畅饮', w * 0.5, 174, 26, '#FFFBEB', 'center');
          txt(ctx, '活力', w * 0.5, 212, 26, '#FFFBEB', 'center');
        }, { repeat: false });

      case 'adMall':
        return buildTex(256, 80, (ctx, w, h) => {
          adFrame(ctx, w, h, '#0F172A', '#F59E0B', 4, 4);
          txt(ctx, 'CITY MALL · 广场', w * 0.5, 28, 26, '#FACC15', 'center');
          txt(ctx, 'SHOP · CAFE · CINEMA · MART', w * 0.5, 58, 14, '#E2E8F0', 'center');
        }, { repeat: false });

      case 'adHotel':
        return buildTex(256, 80, (ctx, w, h) => {
          adFrame(ctx, w, h, '#10213A', '#EAB308', 4, 4);
          txt(ctx, 'GRAND HOTEL', w * 0.5, 27, 24, '#FDE047', 'center');
          txt(ctx, '★ ★ ★ ★ ★  天际大酒店', w * 0.5, 57, 15, '#FEF08A', 'center');
        }, { repeat: false });

      case 'signHospital':
        return buildTex(256, 80, (ctx, w, h) => {
          adFrame(ctx, w, h, '#F8FAFC', '#0D9488', 5, 4);
          ctx.fillStyle = '#E11D48';
          ctx.fillRect(24, 18, 12, 44); ctx.fillRect(10, 34, 40, 12);
          txt(ctx, 'CITY HOSPITAL', 58, 29, 21, '#0F172A');
          txt(ctx, '中心医院 · EMERGENCY', 58, 57, 13, '#0D9488');
        }, { repeat: false });

      case 'adIndustTech':
        return buildTex(256, 128, (ctx, w, h) => {
          adFrame(ctx, w, h, [0, '#092138', 0.52, '#0F6C7A', 1, '#0EA5E9'], '#34D399');
          ctx.strokeStyle = '#6EE7B7';
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3 - Math.PI / 6;
            const px = 48 + Math.cos(a) * 26, py = h * 0.5 + Math.sin(a) * 26;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath(); ctx.arc(48, h * 0.5, 10, 0, Math.PI * 2); ctx.fill();
          txt(ctx, 'SMART LAB', 86, 46, 26, '#FFFFFF');
          txt(ctx, '零碳智造 · ECO TECH', 86, 84, 15, '#A7F3D0');
        }, { repeat: false });

      // Soft high-res radial-feathered multi-puff organic cloud/steam wisp
      case 'cloudWisp':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          for (const [ux, uy, ur, p] of [[0.5, 0.53, 0.42, 0.54], [0.34, 0.56, 0.31, 0.42], [0.67, 0.55, 0.31, 0.4], [0.48, 0.37, 0.29, 0.46], [0.36, 0.42, 0.22, 0.32], [0.62, 0.41, 0.22, 0.32], [0.22, 0.59, 0.19, 0.22], [0.78, 0.58, 0.19, 0.22], [0.51, 0.61, 0.34, 0.28]]) {
            const px = w * ux, py = h * uy, r = w * ur;
            fc(ctx, rg(ctx, px, py, r * 0.03, px, py, r, [0, `rgba(255,255,255,${p})`, 0.36, `rgba(255,255,255,${(p * 0.64).toFixed(3)})`, 0.7, `rgba(255,255,255,${(p * 0.18).toFixed(3)})`, 1, W0]), px, py, r);
          }
        }, { repeat: false, srgb: true });

      // Crisp feathery windswept high-altitude cirrus streak filaments
      case 'cloudCirrus':
        return buildTex(256, 64, (ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          ctx.lineCap = 'round';
          for (const [ux0, uy0, ux1, uy1, lw, p] of [[0.12, 0.52, 0.88, 0.42, 11, 0.88], [0.06, 0.62, 0.74, 0.5, 8, 0.72], [0.28, 0.36, 0.94, 0.3, 7, 0.68], [0.2, 0.56, 0.82, 0.58, 6, 0.56]]) {
            const x0 = w * ux0, y0 = h * uy0, x1 = w * ux1, y1 = h * uy1;
            ctx.strokeStyle = lg(ctx, x0, y0, x1, y1, [0, W0, 0.24, `rgba(255,255,255,${(p * 0.78).toFixed(3)})`, 0.54, `rgba(255,255,255,${p})`, 0.82, `rgba(255,255,255,${(p * 0.55).toFixed(3)})`, 1, W0]);
            ctx.lineWidth = lw;
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 6, x1, y1); ctx.stroke();
          }
          for (const [ux, uy, r, a] of [[0.38, 0.48, 18, 0.62], [0.58, 0.44, 16, 0.58], [0.7, 0.39, 13, 0.46]]) {
            const px = w * ux, py = h * uy;
            ctx.fillStyle = rg(ctx, px, py, 1, px, py, r, [0, `rgba(255,255,255,${a})`, 1, W0]);
            ctx.beginPath(); ctx.ellipse(px, py, r * 1.6, r * 0.55, -0.06, 0, Math.PI * 2); ctx.fill();
          }
        }, { repeat: false, srgb: true });

      // 52) Warm Charcoal Urban Road Asphalt (crushed granite aggregate + subtle tire-wear sheen)
      case 'roadAsphalt':
        return buildTex(256, 256, (ctx, w, h) => drawAsphalt(ctx, w, h, '#3B4049', [0.28, 0.72], 24, 960, 62, false));

      // 53) High-Density Expressway Highway Asphalt (darker aggregate + subtle expansion seams)
      case 'highwayAsphalt':
        return buildTex(256, 256, (ctx, w, h) => drawAsphalt(ctx, w, h, '#323741', [0.22, 0.5, 0.78], 20, 1020, 64, true));

      // 54) Sidewalk Architectural Concrete Slabs (paver control joints + fine granite grain)
      case 'sidewalkConcrete':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#D7D4CC';
          ctx.fillRect(0, 0, w, h);
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
              ctx.fillStyle = hash2(r * 7 + c, 66) > 0.5 ? 'rgba(255,252,246,0.10)' : 'rgba(116,112,102,0.08)';
              ctx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
            }
          }
          ctx.strokeStyle = 'rgba(112,108,98,0.38)';
          ctx.lineWidth = 2;
          for (let i = 0; i < w; i += 64) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
          }
          addGrain(ctx, w, h, 520, 'rgba(255,253,248,0.20)', 'rgba(84,80,72,0.14)', 2, 2, 67);
        });

      // 55) Poured Weathered Structural Concrete (bridges, piers, viaducts, plinths)
      case 'weatheredConcrete':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#C3C5C0';
          ctx.fillRect(0, 0, w, h);
          addBlotches(ctx, w, h, 22, ['rgba(244,242,234,0.16)', 'rgba(118,122,116,0.18)', 'rgba(96,92,82,0.12)'], 18, 48, 68);
          ctx.fillStyle = 'rgba(92,96,92,0.24)';
          for (let y = 32; y < h; y += 64) ctx.fillRect(0, y, w, 1.5);
          ctx.fillStyle = 'rgba(72,76,74,0.26)';
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
              ctx.beginPath(); ctx.arc(c * 64 + 32, r * 64 + 16, 2, 0, Math.PI * 2); ctx.fill();
            }
          }
          for (let i = 0; i < 18; i++) {
            const x = hash2(i, 69) * w, sh = 40 + hash2(i, 70) * 140;
            ctx.fillStyle = lg(ctx, 0, 0, 0, sh, [0, 'rgba(66,70,66,0.16)', 1, 'rgba(66,70,66,0)']);
            ctx.fillRect(x, 0, 3 + (i % 4), sh);
          }
          addGrain(ctx, w, h, 520, 'rgba(255,254,248,0.14)', 'rgba(62,64,60,0.15)', 2.4, 2.4, 71);
        });

      // 56) Tar / Ballast Gravel Commercial Rooftop Membrane
      case 'roofGravel':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#92959B';
          ctx.fillRect(0, 0, w, h);
          addBlotches(ctx, w, h, 24, ['rgba(182,184,188,0.18)', 'rgba(84,88,94,0.20)', 'rgba(130,124,114,0.14)'], 16, 44, 72);
          ctx.fillStyle = 'rgba(60,64,72,0.22)';
          for (let y = 0; y < h; y += 64) ctx.fillRect(0, y, w, 2);
          addGrain(ctx, w, h, 1100, 'rgba(224,226,230,0.22)', 'rgba(42,46,52,0.24)', 2.5, 2.5, 73);
        });

      // 57) Fine Architectural Plaster / Stucco Micro-Grain (neutral warm base for clean color tinting)
      case 'stuccoWall':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#F3EFE8';
          ctx.fillRect(0, 0, w, h);
          addBlotches(ctx, w, h, 18, ['rgba(255,253,248,0.22)', 'rgba(192,182,166,0.14)'], 20, 52, 74);
          addWeathering(ctx, w, h, 0.08, 0.14, 560, 75, 0.03);
        });

      // 58) Dappled Painterly Foliage Leaf-Cluster Canopy (neutral-luminance so oak/cypress/palm/cherry/gold tint vividly!)
      case 'foliageCanopy':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#8FA08A';
          ctx.fillRect(0, 0, w, h);
          addBlotches(ctx, w, h, 26, ['rgba(224,234,218,0.34)', 'rgba(64,78,62,0.34)'], 14, 34, 76);
          let sd = 77;
          for (const [cnt, col, r0, r1] of [[170, 'rgba(72,88,70,0.44)', 6, 12], [210, 'rgba(176,192,168,0.46)', 5, 10], [180, 'rgba(242,248,236,0.48)', 3.5, 8]]) {
            ctx.fillStyle = col;
            for (let i = 0; i < cnt; i++) {
              const cx = hash2(i, sd) * w, cy = hash2(i, sd + 11) * h;
              const rx = r0 + hash2(i, sd + 23) * (r1 - r0), ry = rx * (0.52 + hash2(i, sd + 35) * 0.36);
              const rot = hash2(i, sd + 47) * Math.PI;
              toroidal(w, h, cx, cy, rx, (px, py) => {
                ctx.beginPath(); ctx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
              });
            }
            sd += 59;
          }
        });

      // 59) Oxidized Verdigris Bronze / Copper Patina (domes, Statue of Liberty, classical spires)
      case 'copperPatina':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#5CA590';
          ctx.fillRect(0, 0, w, h);
          addBlotches(ctx, w, h, 30, ['rgba(136,210,188,0.28)', 'rgba(54,116,98,0.26)', 'rgba(132,98,58,0.18)', 'rgba(98,176,154,0.24)'], 14, 42, 82);
          for (let i = 0; i < 24; i++) {
            ctx.fillStyle = (i & 1) ? 'rgba(154,224,202,0.14)' : 'rgba(42,84,72,0.16)';
            ctx.fillRect(hash2(i, 83) * w, 0, 2 + (i % 4), h);
          }
          addGrain(ctx, w, h, 460, 'rgba(182,238,220,0.18)', 'rgba(34,68,58,0.18)', 2.4, 2.4, 84);
        });

      // 60) Directional Brushed Architectural Metal (neutral steel/aluminum, tintable with color)
      case 'brushedMetal':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = lg(ctx, 0, 0, 0, h, [0, '#DCE2E9', 0.5, '#CDD5DF', 1, '#DCE2E9']);
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 360; i++) {
            ctx.fillStyle = (i & 1) ? 'rgba(255,255,255,0.12)' : 'rgba(56,68,84,0.10)';
            ctx.fillRect(0, hash2(i, 85) * h, w, 1 + (i % 2) * 0.6);
          }
          ctx.fillStyle = 'rgba(72,84,100,0.16)';
          ctx.fillRect(0, h * 0.5, w, 1.5);
        });

      // 61) Soft Feathered Ground Ambient-Occlusion Contact Shadow Pad (transparent alpha, zero hard edges)
      case 'contactAo':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          for (let i = 0; i < 14; i++) {
            const t = i / 13, pad = 4 + t * 24, rad = Math.max(4, 24 - t * 14);
            ctx.fillStyle = `rgba(12,18,28,${(0.045 + 0.055 * t).toFixed(3)})`;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, rad);
            else ctx.rect(pad, pad, w - pad * 2, h - pad * 2);
            ctx.fill();
          }
          ctx.globalCompositeOperation = 'destination-in';
          ctx.fillStyle = rg(ctx, w * 0.5, h * 0.5, w * 0.14, w * 0.5, h * 0.5, w * 0.5, [0, 'rgba(0,0,0,1)', 0.68, 'rgba(0,0,0,0.78)', 1, 'rgba(0,0,0,0)']);
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = 'source-over';
        }, { repeat: false, srgb: true });

      // 62) Lightweight Seamless Linear Micro-Grain Bump Map for Tactile Matte std() Materials
      case 'microGrainBump':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#808080';
          ctx.fillRect(0, 0, w, h);
          addBlotches(ctx, w, h, 14, ['rgba(170,170,170,0.22)', 'rgba(86,86,86,0.22)'], 10, 26, 88);
          addGrain(ctx, w, h, 520, 'rgba(196,196,196,0.24)', 'rgba(64,64,64,0.24)', 2, 2, 89);
        }, { repeat: true, repX: 3, repY: 3, srgb: false });

      default:
        return null;
    }
  }
}
