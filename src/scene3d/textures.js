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
  const outfit1 = outfits[s % outfits.length];
  const outfit2 = outfits[(s * 3 + 2) % outfits.length];
  const skin1 = INTERIOR_SKINS[s % INTERIOR_SKINS.length];
  const hair1 = INTERIOR_HAIRS[(s + 1) % INTERIOR_HAIRS.length];
  const hasPeople = (s % 10) < 7; // ~70% of rooms show visible occupants!

  if (isEmissive) {
    // Some rooms stay dark for authentic nighttime skyline rhythm
    if ((s % 9) < 2) return;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    if (kind === 'hospital') {
      g.addColorStop(0, '#E0F9FF');
      g.addColorStop(1, '#7DD3FC');
    } else if (kind === 'office') {
      g.addColorStop(0, s % 2 === 0 ? '#FEF3C7' : '#DBEAFE');
      g.addColorStop(1, s % 2 === 0 ? '#F59E0B' : '#60A5FA');
    } else {
      g.addColorStop(0, '#FEF3C7');
      g.addColorStop(0.6, '#FDE047');
      g.addColorStop(1, '#D97706');
    }
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    // Warm ceiling strip glow
    ctx.fillStyle = '#FFFBEB';
    ctx.fillRect(x + w * 0.14, y + h * 0.06, w * 0.72, Math.max(2, h * 0.07));
    if (hasPeople) {
      const mode = s % 4;
      if (mode === 0) {
        drawInteriorPerson(ctx, x + w * 0.38, y + h * 0.96, h * 0.68, outfit1, hair1, skin1, 'stand', true);
        drawInteriorPerson(ctx, x + w * 0.7, y + h * 0.96, h * 0.64, outfit2, hair1, skin1, 'wave', true);
      } else if (mode === 1) {
        // Seated person at desk
        ctx.fillStyle = '#261C14';
        ctx.fillRect(x + w * 0.12, y + h * 0.72, w * 0.76, h * 0.12);
        drawInteriorPerson(ctx, x + w * 0.42, y + h * 0.94, h * 0.62, outfit1, hair1, skin1, 'stand', true);
      } else {
        drawInteriorPerson(ctx, x + w * (mode === 2 ? 0.52 : 0.36), y + h * 0.96, h * 0.7, outfit1, hair1, skin1, 'stand', true);
      }
    }
    return;
  }

  // Daytime interior room depth: sunlit warm/cool interior wall + ceiling light + furniture + clear people + glass sheen!
  const wallG = ctx.createLinearGradient(x, y, x, y + h);
  if (kind === 'res' || kind === 'hotel') {
    const warm = s % 3 !== 2;
    wallG.addColorStop(0, warm ? '#FBF0D9' : '#DDF0F8');
    wallG.addColorStop(0.55, warm ? '#ECD7B5' : '#BDDDEE');
    wallG.addColorStop(1, warm ? '#AE9170' : '#7AA8C2');
  } else if (kind === 'hospital') {
    wallG.addColorStop(0, '#F0FDFD');
    wallG.addColorStop(0.6, '#CDEFF2');
    wallG.addColorStop(1, '#8EC5D1');
  } else {
    const lit = s % 3 !== 1;
    wallG.addColorStop(0, lit ? '#EEF6FB' : '#D1E4F0');
    wallG.addColorStop(0.58, lit ? '#C7DFEE' : '#9DC2D8');
    wallG.addColorStop(1, '#6C93AD');
  }
  ctx.fillStyle = wallG;
  ctx.fillRect(x, y, w, h);

  // Recessed interior ceiling fixture strip
  ctx.fillStyle = kind === 'res' || kind === 'hotel' ? 'rgba(255, 246, 205, 0.92)' : 'rgba(240, 252, 255, 0.92)';
  ctx.fillRect(x + w * 0.16, y + h * 0.06, w * 0.68, Math.max(2, h * 0.075));

  // Subtle room furniture (desk & glowing monitor / sofa & warm lamp / hospital bed & green chart)
  if (kind === 'office') {
    ctx.fillStyle = '#5C4B3E';
    ctx.fillRect(x + w * 0.1, y + h * 0.74, w * 0.8, h * 0.1);
    // Glowing computer monitor on desk
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x + w * 0.56, y + h * 0.52, w * 0.28, h * 0.22);
    ctx.fillStyle = '#7DD3FC';
    ctx.fillRect(x + w * 0.59, y + h * 0.55, w * 0.22, h * 0.15);
  } else if (kind === 'hospital') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(x + w * 0.45, y + h * 0.72, w * 0.44, h * 0.18);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(x + w * 0.12, y + h * 0.36, w * 0.22, h * 0.18);
  } else {
    // Cozy warm floor lamp or indoor plant + sofa
    if (s % 2 === 0) {
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(x + w * 0.76, y + h * 0.42, w * 0.14, h * 0.14);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(x + w * 0.82, y + h * 0.56, Math.max(1.5, w * 0.03), h * 0.36);
    } else {
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(x + w * 0.82, y + h * 0.68, Math.max(3, w * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = s % 2 === 0 ? '#9A6341' : '#5E7C94';
    ctx.fillRect(x + w * 0.1, y + h * 0.76, w * 0.58, h * 0.18);
  }

  // Visible people inside the building room!
  if (hasPeople) {
    const mode = s % 4;
    if (mode === 0) {
      // Two people talking / standing near window
      drawInteriorPerson(ctx, x + w * 0.34, y + h * 0.96, h * 0.68, outfit1, hair1, skin1, 'stand', false);
      drawInteriorPerson(ctx, x + w * 0.66, y + h * 0.96, h * 0.64, outfit2, INTERIOR_HAIRS[s % 4], INTERIOR_SKINS[(s + 2) % 4], 'wave', false);
    } else if (mode === 1) {
      // Person working at desk / sitting in room
      drawInteriorPerson(ctx, x + w * 0.36, y + h * 0.96, h * 0.66, outfit1, hair1, skin1, 'stand', false);
    } else {
      // Person standing clearly by window looking out
      drawInteriorPerson(ctx, x + w * (mode === 2 ? 0.52 : 0.44), y + h * 0.96, h * 0.72, outfit1, hair1, skin1, mode === 3 ? 'wave' : 'stand', false);
    }
  }

  // Semi-transparent sky-blue architectural glass reflection overlay so it still reads as gleaming glass!
  const tint = ctx.createLinearGradient(x, y, x + w, y + h);
  tint.addColorStop(0, 'rgba(38, 148, 212, 0.34)');
  tint.addColorStop(0.55, 'rgba(110, 206, 245, 0.18)');
  tint.addColorStop(1, 'rgba(24, 108, 166, 0.28)');
  ctx.fillStyle = tint;
  ctx.fillRect(x, y, w, h);

  // Crisp diagonal sky reflection sheen
  ctx.fillStyle = 'rgba(235, 250, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.08, y);
  ctx.lineTo(x + w * 0.42, y);
  ctx.lineTo(x + w * 0.14, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
}

export class TextureKit {
  constructor() {
    this._cache = new Map();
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

  dispose() {
    for (const tex of this._cache.values()) {
      if (tex && typeof tex.dispose === 'function') tex.dispose();
    }
    this._cache.clear();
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
        });

      // 2) Lv.2 Haussmann European Apartment: warm terracotta brick + cream stone sills + lived-in Parisian windows with residents
      case 'res2Brick':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#C96E47';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(130, 52, 24, 0.16)';
          for (let y = 0; y < h; y += 8) {
            ctx.fillRect(0, y, w, 1.5);
          }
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
        });

      // 3) Lv.3 Commercial Skyscraper: gleaming turquoise curtain glass revealing busy office floors & workers inside!
      case 'comm3Glass':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#185E84';
          ctx.fillRect(0, 0, w, h);
          const cell = 64;
          for (let row = 0; row < h / cell; row++) {
            const y = row * cell;
            for (let col = 0; col < w / cell; col++) {
              const x = col * cell;
              drawInteriorRoom(ctx, x + 6, y + 11, cell - 10, cell - 14, 'office', row * 13 + col * 7 + 5, false);
            }
            // Crisp white-silver floor spandrel & structural shadow
            ctx.fillStyle = '#EDF7FC';
            ctx.fillRect(0, y, w, 7);
            ctx.fillStyle = 'rgba(14, 54, 82, 0.48)';
            ctx.fillRect(0, y + 7, w, 4);
          }
          // Vertical structural mullions
          for (let x = 0; x < w; x += cell) {
            ctx.fillStyle = 'rgba(240, 250, 255, 0.92)';
            ctx.fillRect(x, 0, 5, h);
            ctx.fillStyle = 'rgba(12, 46, 72, 0.35)';
            ctx.fillRect(x + 5, 0, 2, h);
          }
          // Subtle overarching skyscraper diagonal sky reflection
          ctx.fillStyle = 'rgba(224, 247, 255, 0.14)';
          ctx.beginPath();
          ctx.moveTo(0, h * 0.22);
          ctx.lineTo(w * 0.54, 0);
          ctx.lineTo(w * 0.78, 0);
          ctx.lineTo(0, h * 0.56);
          ctx.closePath();
          ctx.fill();
        });

      // 4) Grand Hotel: gleaming sapphire-sky oval glass facade revealing warmly lit hotel suites & guests inside!
      case 'hotelGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#186C9E';
          ctx.fillRect(0, 0, w, h);
          for (let row = 0; row < 8; row++) {
            const y = row * 64;
            for (let col = 0; col < 10; col++) {
              const bx = col * 51.2;
              drawInteriorRoom(ctx, bx + 4, y + 14, 43, 48, 'hotel', row * 19 + col * 11 + 2, false);
            }
            // Champagne-gold horizontal architectural bands with highlight & underside shadow
            ctx.fillStyle = '#B8892E';
            ctx.fillRect(0, y + 10, w, 4);
            ctx.fillStyle = '#E6B956';
            ctx.fillRect(0, y, w, 10);
            ctx.fillStyle = '#FBE6A6';
            ctx.fillRect(0, y, w, 3.5);
          }
          for (let col = 0; col < 10; col++) {
            const x = col * 51.2;
            ctx.fillStyle = 'rgba(235, 248, 255, 0.65)';
            ctx.fillRect(x, 0, 3.5, h);
          }
        });

      case 'hotelEmissive':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          for (let row = 0; row < 8; row++) {
            const y = row * 64;
            for (let col = 0; col < 10; col++) {
              const bx = col * 51.2;
              drawInteriorRoom(ctx, bx + 4, y + 14, 43, 48, 'hotel', row * 19 + col * 11 + 2, true);
            }
          }
        });

      case 'glassEmissive':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const cell = 64;
          for (let row = 0; row < h / cell; row++) {
            const y = row * cell;
            for (let col = 0; col < w / cell; col++) {
              const x = col * cell;
              drawInteriorRoom(ctx, x + 6, y + 11, cell - 10, cell - 14, 'office', row * 13 + col * 7 + 5, true);
            }
          }
        });

      // 5) Lv.2 Commercial Office: warm terracotta pilasters + sky-blue office glass bays showing workers inside
      case 'comm2Facade':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#CE734C';
          ctx.fillRect(0, 0, w, h);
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
        });

      // 6) Clinical / Modern Eco-Tech White Facade (Hospital, Clean-Tech, Police)
      case 'clinicalWhite':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#F3F8FA';
          ctx.fillRect(0, 0, w, h);
          const floors = 5;
          const fh = h / floors;
          const bays = 5;
          const bw = w / bays;
          for (let r = 0; r < floors; r++) {
            const y0 = r * fh;
            ctx.fillStyle = '#DCE8EE';
            ctx.fillRect(0, y0 + fh - 5, w, 4);
            for (let c = 0; c < bays; c++) {
              const x0 = c * bw + 6;
              const ww = bw - 12;
              const wh = fh - 16;
              const g = ctx.createLinearGradient(x0, y0 + 6, x0, y0 + 6 + wh);
              g.addColorStop(0, '#449FB8');
              g.addColorStop(1, '#8DD8E6');
              ctx.fillStyle = g;
              ctx.fillRect(x0, y0 + 6, ww, wh);
            }
          }
        });

      // 7) Neoclassical Ivory Stone & Arched Windows (City Hall, University, Rail Hub)
      case 'classicalStone':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#F5EFE3';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#E5DAC6';
          ctx.fillRect(0, 0, w, 16);
          ctx.fillRect(0, h - 18, w, 18);
          const bays = 5;
          const bw = w / bays;
          for (let r = 0; r < 2; r++) {
            const y0 = 30 + r * 102;
            for (let c = 0; c < bays; c++) {
              const cx = c * bw + bw * 0.5;
              const ww = bw * 0.48;
              const wh = 68;
              ctx.fillStyle = '#D8CCB4';
              ctx.fillRect(cx - ww * 0.5 - 3, y0 - 3, ww + 6, wh + 6);
              ctx.fillStyle = '#5D8AA8';
              ctx.beginPath();
              ctx.arc(cx, y0 + ww * 0.48, ww * 0.5, Math.PI, 0);
              ctx.lineTo(cx + ww * 0.5, y0 + wh);
              ctx.lineTo(cx - ww * 0.5, y0 + wh);
              ctx.closePath();
              ctx.fill();
              // Pilaster between windows
              ctx.fillStyle = '#FFFDF8';
              ctx.fillRect(c * bw + 1, 18, 6, h - 36);
            }
          }
        });

      // 8) School Warm Yellow Brick
      case 'schoolBrick':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#DFA355';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(150, 84, 24, 0.14)';
          for (let y = 0; y < h; y += 10) ctx.fillRect(0, y, w, 1.5);
          const bays = 5;
          const bw = w / bays;
          for (let r = 0; r < 2; r++) {
            const y0 = 26 + r * 112;
            for (let c = 0; c < bays; c++) {
              const x0 = c * bw + 10;
              ctx.fillStyle = '#F7EFE0';
              ctx.fillRect(x0 - 3, y0 - 3, bw - 14, 72);
              ctx.fillStyle = '#5A89AD';
              ctx.fillRect(x0, y0, bw - 20, 66);
              ctx.fillStyle = '#F7EFE0';
              ctx.fillRect(x0 + (bw - 20) * 0.5 - 1, y0, 2, 66);
              ctx.fillRect(x0, y0 + 32, bw - 20, 2);
            }
          }
        });

      // 9) Fire Station Red Brick
      case 'fireBrick':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#BF4A39';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(90, 24, 16, 0.18)';
          for (let y = 0; y < h; y += 10) ctx.fillRect(0, y, w, 1.5);
          ctx.fillStyle = '#F2E7D3';
          ctx.fillRect(0, 0, w, 16);
          ctx.fillRect(0, 126, w, 10);
          const bays = 4;
          const bw = w / bays;
          for (let c = 0; c < bays; c++) {
            const x0 = c * bw + 14;
            ctx.fillStyle = '#F2E7D3';
            ctx.fillRect(x0 - 3, 34, bw - 22, 64);
            ctx.fillStyle = '#4B7291';
            ctx.fillRect(x0, 38, bw - 28, 56);
          }
        });

      // 10) Police White & Cobalt Facade
      case 'policeFacade':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#F4F7FC';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#2563EB';
          ctx.fillRect(0, 0, w, 24);
          ctx.fillRect(0, 124, w, 14);
          const bays = 4;
          const bw = w / bays;
          for (let r = 0; r < 2; r++) {
            const y0 = 40 + r * 116;
            for (let c = 0; c < bays; c++) {
              const x0 = c * bw + 14;
              ctx.fillStyle = '#2563EB';
              ctx.fillRect(x0 - 2, y0 - 2, bw - 24, 62);
              ctx.fillStyle = '#7DC4EB';
              ctx.fillRect(x0 + 2, y0 + 2, bw - 32, 54);
            }
          }
        });

      // 11) Mansard Slate Roof Tiles
      case 'mansardSlate':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#495C76';
          ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 16) {
            ctx.fillStyle = y % 32 === 0 ? '#556B87' : '#3F5169';
            ctx.fillRect(0, y, w, 14);
            ctx.fillStyle = 'rgba(15,23,42,0.22)';
            ctx.fillRect(0, y + 14, w, 2);
          }
        });

      // 12) Mediterranean Terracotta Roof Tiles
      case 'terracottaRoof':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#D9763E';
          ctx.fillRect(0, 0, w, h);
          for (let x = 0; x < w; x += 16) {
            ctx.fillStyle = '#E68A4F';
            ctx.fillRect(x + 2, 0, 10, h);
            ctx.fillStyle = 'rgba(120, 42, 12, 0.25)';
            ctx.fillRect(x, 0, 2, h);
          }
          for (let y = 0; y < h; y += 20) {
            ctx.fillStyle = 'rgba(120, 42, 12, 0.18)';
            ctx.fillRect(0, y, w, 2);
          }
        });

      // 13) Commercial Helipad 'H' Roof Pad
      case 'helipadH':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#43B649';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, w * 0.38, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(w * 0.34, h * 0.28, w * 0.09, h * 0.44);
          ctx.fillRect(w * 0.57, h * 0.28, w * 0.09, h * 0.44);
          ctx.fillRect(w * 0.34, h * 0.46, w * 0.32, h * 0.09);
        }, { repeat: false });

      // 14) Hospital Red Cross Pad (high-contrast safety ring + subtle concrete grain + double-bordered emblem)
      case 'redCrossPad':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#E8EEF4';
          ctx.fillRect(0, 0, w, h);
          // Subtle poured-concrete micro-grain
          for (let i = 0; i < 180; i++) {
            const x = (i * 47) % w;
            const y = (i * 83) % h;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(100,116,139,0.12)';
            ctx.fillRect(x, y, 2, 2);
          }
          // Outer yellow/white contrast perimeter safety ring
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, w * 0.425, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, w * 0.37, 0, Math.PI * 2);
          ctx.fill();
          // Crisp bold white medical cross
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(w * 0.415, h * 0.24, w * 0.17, h * 0.52);
          ctx.fillRect(w * 0.24, h * 0.415, w * 0.52, h * 0.17);
        }, { repeat: false });

      // 15) Plaza Refined Architectural Polychrome Glass-and-Steel Cube Face
      case 'rubikFace':
        return buildTex(128, 128, (ctx, w, h) => {
          // Brushed metallic aluminum outer frame & sleek dark-slate tile grooves
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#334155';
          ctx.fillRect(4, 4, w - 8, h - 8);
          const cols = ['#E11D48', '#F59E0B', '#0EA5E9', '#10B981', '#2563EB', '#F8FAFC', '#FBBF24', '#FB7185', '#38BDF8'];
          const inner = w - 10;
          const cell = inner / 3;
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              const x = 5 + c * cell + 3;
              const y = 5 + r * cell + 3;
              const s = cell - 6;
              ctx.fillStyle = cols[r * 3 + c];
              ctx.fillRect(x, y, s, s);
              // Crisp architectural glass chamfer specular sheen
              const g = ctx.createLinearGradient(x, y, x + s, y + s);
              g.addColorStop(0, 'rgba(255,255,255,0.42)');
              g.addColorStop(0.45, 'rgba(255,255,255,0.06)');
              g.addColorStop(1, 'rgba(15,23,42,0.16)');
              ctx.fillStyle = g;
              ctx.fillRect(x, y, s, s);
              ctx.strokeStyle = 'rgba(248,250,252,0.45)';
              ctx.lineWidth = 1.4;
              ctx.strokeRect(x + 0.7, y + 0.7, s - 1.4, s - 1.4);
            }
          }
        }, { repeat: false });

      // 16) Stadium Striped Green Football Pitch (crisp mowing bands, penalty arcs, center/penalty spots & corner arcs)
      case 'stadiumPitch':
        return buildTex(256, 256, (ctx, w, h) => {
          for (let i = 0; i < 10; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#2BB445' : '#3BC954';
            ctx.fillRect(0, (i * h) / 10, w, h / 10 + 1);
          }
          // Subtle pitch grass wear texture
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          for (let y = 0; y < h; y += 8) ctx.fillRect(0, y, w, 2);

          ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.lineWidth = 4;
          const padX = 18;
          const padY = 16;
          ctx.strokeRect(padX, padY, w - padX * 2, h - padY * 2);
          // Halfway line, center circle & center spot
          ctx.beginPath();
          ctx.moveTo(padX, h / 2);
          ctx.lineTo(w - padX, h / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 32, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 4, 0, Math.PI * 2);
          ctx.fill();

          // Top & bottom penalty areas, 6-yard goal boxes, penalty spots & penalty arcs
          ctx.strokeRect(w * 0.25, padY, w * 0.5, 38);
          ctx.strokeRect(w * 0.37, padY, w * 0.26, 16);
          ctx.beginPath();
          ctx.arc(w / 2, padY + 28, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(w / 2, padY + 28, 22, 0.22 * Math.PI, 0.78 * Math.PI);
          ctx.stroke();

          ctx.strokeRect(w * 0.25, h - padY - 38, w * 0.5, 38);
          ctx.strokeRect(w * 0.37, h - padY - 16, w * 0.26, 16);
          ctx.beginPath();
          ctx.arc(w / 2, h - padY - 28, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(w / 2, h - padY - 28, 22, 1.22 * Math.PI, 1.78 * Math.PI);
          ctx.stroke();

          // 4 corner quadrant arcs
          for (const [cx, cy, a0, a1] of [
            [padX, padY, 0, Math.PI * 0.5],
            [w - padX, padY, Math.PI * 0.5, Math.PI],
            [w - padX, h - padY, Math.PI, Math.PI * 1.5],
            [padX, h - padY, Math.PI * 1.5, Math.PI * 2],
          ]) {
            ctx.beginPath();
            ctx.arc(cx, cy, 10, a0, a1);
            ctx.stroke();
          }
        }, { repeat: false });

      // 16b) Stadium Pearl-White & Ice-Blue Luminous Diagrid Architectural Facade (Allianz / Lusail inspired)
      case 'stadiumFacade':
        return buildTex(256, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#F8FAFC');
          g.addColorStop(0.5, '#E0F2FE');
          g.addColorStop(1, '#CBD5E1');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Crisp architectural diamond cushion panels with subtle luminous shading
          const cols = 8;
          const rows = 4;
          const cw = w / cols;
          const ch = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const x = c * cw + (r % 2 ? cw * 0.5 : 0);
              const y = r * ch;
              ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.68)' : 'rgba(186,230,253,0.52)';
              ctx.beginPath();
              ctx.moveTo(x, y + 2);
              ctx.lineTo(x + cw * 0.48, y + ch * 0.5);
              ctx.lineTo(x, y + ch - 2);
              ctx.lineTo(x - cw * 0.48, y + ch * 0.5);
              ctx.closePath();
              ctx.fill();
            }
          }
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
          ctx.lineWidth = 2;
          for (let i = -rows; i <= cols + rows; i++) {
            ctx.beginPath();
            ctx.moveTo(i * cw, 0);
            ctx.lineTo((i + rows * 0.5) * cw, h);
            ctx.moveTo(i * cw, 0);
            ctx.lineTo((i - rows * 0.5) * cw, h);
            ctx.stroke();
          }
        }, { repeat: true, repX: 4, repY: 1 });

      // 16c) Stadium Multi-Tier Spectator Grandstands with Colorful Seated Crowd & Crisp Concrete Aisles
      case 'stadiumSeats':
        return buildTex(256, 128, (ctx, w, h) => {
          ctx.fillStyle = '#1E3A8A';
          ctx.fillRect(0, 0, w, h);
          const rows = 10;
          const rh = h / rows;
          const crowdCols = ['#F8FAFC', '#38BDF8', '#FACC15', '#F87171', '#60A5FA', '#FB923C', '#E2E8F0', '#34D399'];
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            ctx.fillStyle = r % 2 === 0 ? '#1D4ED8' : '#2563EB';
            ctx.fillRect(0, y, w, rh - 1.5);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
            ctx.fillRect(0, y + rh - 2, w, 2);
            for (let c = 0; c < 36; c++) {
              const seed = (r * 37 + c * 17) % 11;
              if (seed < 8) {
                ctx.fillStyle = crowdCols[(r * 13 + c * 7) % crowdCols.length];
                ctx.beginPath();
                ctx.arc(c * (w / 36) + 3.5, y + rh * 0.48, 2.2, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
          // Vertical radial concrete stair aisles
          ctx.fillStyle = '#E2E8F0';
          for (let a = 0; a < 4; a++) {
            ctx.fillRect(a * (w / 4) + 2, 0, 7, h);
          }
        }, { repeat: true, repX: 4, repY: 1 });

      // 16d) Stadium Glowing HD Jumbotron Match Scoreboard
      case 'stadiumJumbotron':
        return buildTex(256, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#0F172A');
          g.addColorStop(0.5, '#1E3A8A');
          g.addColorStop(1, '#0F172A');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 5;
          ctx.strokeRect(8, 8, w - 16, h - 16);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(22, 34, 48, 42);
          ctx.fillStyle = '#3B82F6';
          ctx.fillRect(w - 70, 34, 48, 42);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 34px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('2 - 1', w / 2, 56);
          ctx.fillStyle = '#FACC15';
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText('LIVE MATCH', w / 2, 96);
        }, { repeat: false });

      // 16e) Tropical Water Park Sparkling Turquoise Lagoon & Mosaic Pool Caustics
      case 'waterParkPool':
        return buildTex(256, 256, (ctx, w, h) => {
          const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 12, w * 0.5, h * 0.5, w * 0.65);
          g.addColorStop(0, '#38E8FF');
          g.addColorStop(0.55, '#06B6D4');
          g.addColorStop(1, '#0284C7');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Subtle underwater ceramic pool tile grid
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.lineWidth = 1;
          for (let i = 0; i < w; i += 16) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, h);
            ctx.moveTo(0, i);
            ctx.lineTo(w, i);
            ctx.stroke();
          }
          // Bright sunlit caustic wave ribbons & splash rings
          ctx.strokeStyle = 'rgba(224, 249, 255, 0.45)';
          ctx.lineWidth = 2.5;
          for (let i = 0; i < 14; i++) {
            const cx = ((i * 67 + 29) % (w - 40)) + 20;
            const cy = ((i * 97 + 41) % (h - 40)) + 20;
            ctx.beginPath();
            ctx.arc(cx, cy, 10 + (i % 4) * 5, 0, Math.PI * 2);
            ctx.stroke();
          }
        }, { repeat: true, repX: 1, repY: 1 });

      // 17) Sports Arena Championship Deep-Cobalt & Emerald-Teal Tennis Court
      case 'tennisCourt':
        return buildTex(256, 256, (ctx, w, h) => {
          // Rich emerald-teal stadium apron
          ctx.fillStyle = '#0F766E';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#14919B';
          ctx.fillRect(10, 10, w - 20, h - 20);
          // Vivid sunlit deep-cobalt hardcourt playing surface
          const cg = ctx.createLinearGradient(0, 26, 0, h - 26);
          cg.addColorStop(0, '#1D6FA5');
          cg.addColorStop(0.5, '#2563EB');
          cg.addColorStop(1, '#1E4E8C');
          ctx.fillStyle = cg;
          ctx.fillRect(32, 26, w - 64, h - 52);
          // Subtle center net shadow
          ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
          ctx.fillRect(30, h / 2 - 4, w - 60, 8);
          // Crisp championship regulation white court markings
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
          ctx.lineWidth = 4.5;
          // Doubles perimeter
          ctx.strokeRect(32, 26, w - 64, h - 52);
          // Singles sidelines
          ctx.beginPath();
          ctx.moveTo(52, 26);
          ctx.lineTo(52, h - 26);
          ctx.moveTo(w - 52, 26);
          ctx.lineTo(w - 52, h - 26);
          // Service lines
          ctx.moveTo(52, 72);
          ctx.lineTo(w - 52, 72);
          ctx.moveTo(52, h - 72);
          ctx.lineTo(w - 52, h - 72);
          // Center service line
          ctx.moveTo(w / 2, 72);
          ctx.lineTo(w / 2, h - 72);
          // Baseline center marks
          ctx.moveTo(w / 2, 26);
          ctx.lineTo(w / 2, 36);
          ctx.moveTo(w / 2, h - 26);
          ctx.lineTo(w / 2, h - 36);
          ctx.stroke();
        }, { repeat: false });

      // 18) Solar Plant Deep Sapphire PV Array Grid (rich 256x256 cell grid matching 2.5D solar_plant)
      case 'solarGrid':
        return buildTex(256, 256, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#103582');
          g.addColorStop(0.42, '#1D54B8');
          g.addColorStop(0.65, '#3B82F6');
          g.addColorStop(1, '#123A8C');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Crisp silicon cell busbars & silver aluminum sub-frames
          ctx.strokeStyle = 'rgba(219, 234, 254, 0.85)';
          ctx.lineWidth = 3;
          for (let i = 0; i <= 4; i++) {
            ctx.beginPath();
            ctx.moveTo((i * w) / 4, 0);
            ctx.lineTo((i * w) / 4, h);
            ctx.moveTo(0, (i * h) / 4);
            ctx.lineTo(w, (i * h) / 4);
            ctx.stroke();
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

      // 19) Organic Sunlit Meadow Grass (fine seamless painterly grain matched to 2.5D — ZERO checkerboard or tiling!)
      case 'meadowGrass':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#75BC48';
          ctx.fillRect(0, 0, w, h);
          // Uniform fine organic blade/clover grain with toroidal wrap (no harsh blobs at tile edges)
          for (let i = 0; i < 650; i++) {
            const x = (i * 73 + (i % 13) * 17) % w;
            const y = (i * 139 + (i % 7) * 23) % h;
            ctx.fillStyle =
              i % 3 === 0
                ? 'rgba(168, 224, 108, 0.22)'
                : i % 3 === 1
                  ? 'rgba(84, 146, 46, 0.16)'
                  : 'rgba(198, 240, 134, 0.14)';
            ctx.fillRect(x, y, 2 + (i % 3), 3 + (i % 4));
          }
        }, { repeat: true, repX: 1, repY: 1 });

      // 20) Shimmering Ocean & River Water Texture (matched to 2.5D #219AC3/#3CBCA9)
      case 'waterSurface':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#259EC8';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 18; i++) {
            const y = (i * h) / 18;
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(186, 240, 255, 0.24)' : 'rgba(14, 96, 134, 0.18)';
            ctx.lineWidth = i % 2 === 0 ? 3 : 4;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 16) {
              const wy = y + Math.sin((x / w) * Math.PI * 2 + i * 0.9) * 5;
              if (x === 0) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            ctx.stroke();
          }
          // Delicate sunlit water glints
          for (let i = 0; i < 48; i++) {
            const x = (i * 59 + 11) % w;
            const y = (i * 103 + 23) % h;
            ctx.fillStyle = 'rgba(235, 252, 255, 0.34)';
            ctx.fillRect(x, y, 10 + (i % 8), 2);
          }
        }, { repeat: true, repX: 28, repY: 28 });

      // 21) Warm Golden Coastal Sand Texture
      case 'sandShore':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#E8D5A3';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 180; i++) {
            const x = (i * 47) % w;
            const y = (i * 89) % h;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 224, 0.45)' : 'rgba(186, 152, 92, 0.26)';
            ctx.fillRect(x, y, 3, 2);
          }
        }, { repeat: true });

      // 22) Clean Terracotta European Brick Masonry (for 3D relief walls with real windows/quoins)
      case 'brickWall':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#C96D46';
          ctx.fillRect(0, 0, w, h);
          const rows = 16;
          const rh = h / rows;
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            const off = (r % 2) * 16;
            for (let x = -16; x < w; x += 32) {
              const shade = ((r * 7 + (x >> 4) * 13) % 5);
              ctx.fillStyle = shade === 0 ? '#BD613C' : shade === 1 ? '#D67B52' : '#CA6F48';
              ctx.fillRect(x + off + 1, y + 1, 30, rh - 2);
            }
            ctx.fillStyle = 'rgba(235, 220, 198, 0.28)';
            ctx.fillRect(0, y, w, 1.2);
          }
        }, { repeat: true });

      // 23) Deep Red Civic / Industrial Brick (Fire Station, Power Plant, Brick Factory)
      case 'redBrick':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#B84B39';
          ctx.fillRect(0, 0, w, h);
          const rows = 16;
          const rh = h / rows;
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            const off = (r % 2) * 16;
            for (let x = -16; x < w; x += 32) {
              const shade = ((r * 11 + (x >> 4) * 5) % 4);
              ctx.fillStyle = shade === 0 ? '#A53F2F' : shade === 1 ? '#C65744' : '#B74B39';
              ctx.fillRect(x + off + 1, y + 1, 30, rh - 2);
            }
            ctx.fillStyle = 'rgba(240, 228, 210, 0.24)';
            ctx.fillRect(0, y, w, 1.2);
          }
        }, { repeat: true });

      // 24) Warm Honey-Ochre Schoolhouse Brick
      case 'yellowBrick':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#E0A354';
          ctx.fillRect(0, 0, w, h);
          const rows = 16;
          const rh = h / rows;
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            const off = (r % 2) * 16;
            for (let x = -16; x < w; x += 32) {
              const shade = ((r * 9 + (x >> 4) * 7) % 4);
              ctx.fillStyle = shade === 0 ? '#D49546' : shade === 1 ? '#E8B064' : '#DF9F50';
              ctx.fillRect(x + off + 1, y + 1, 30, rh - 2);
            }
            ctx.fillStyle = 'rgba(250, 240, 220, 0.28)';
            ctx.fillRect(0, y, w, 1.1);
          }
        }, { repeat: true });

      // 25) Carved Neoclassical Ashlar Limestone Blocks
      case 'ashlarStone':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#F3EDE0';
          ctx.fillRect(0, 0, w, h);
          const rows = 8;
          const rh = h / rows;
          for (let r = 0; r < rows; r++) {
            const y = r * rh;
            const off = (r % 2) * 24;
            for (let x = -24; x < w; x += 48) {
              ctx.fillStyle = ((r + (x >> 4)) % 2 === 0) ? '#F6F0E4' : '#EDE5D5';
              ctx.fillRect(x + off + 1, y + 1, 46, rh - 2);
            }
            ctx.fillStyle = 'rgba(182, 168, 146, 0.34)';
            ctx.fillRect(0, y, w, 1.4);
          }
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
          ctx.fillStyle = '#196C9B';
          ctx.fillRect(0, 0, w, h);
          const cell = 64;
          for (let row = 0; row < h / cell; row++) {
            const y = row * cell;
            for (let col = 0; col < w / cell; col++) {
              const x = col * cell;
              drawInteriorRoom(ctx, x + 5, y + 10, cell - 8, cell - 13, 'office', row * 17 + col * 9 + 4, false);
            }
            ctx.fillStyle = 'rgba(12, 46, 72, 0.42)';
            ctx.fillRect(0, y, w, 6);
            ctx.fillStyle = 'rgba(236, 248, 255, 0.72)';
            ctx.fillRect(0, y + 6, w, 3);
          }
          for (let x = 0; x < w; x += cell) {
            ctx.fillStyle = 'rgba(236, 248, 255, 0.8)';
            ctx.fillRect(x, 0, 4, h);
          }
        }, { repeat: true });

      // 29b) Hospital Ward Interior Glass (bright clean medical wards with doctors, nurses & patients visible inside!)
      case 'hospitalGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#1B7B8C';
          ctx.fillRect(0, 0, w, h);
          const cell = 64;
          for (let row = 0; row < h / cell; row++) {
            const y = row * cell;
            for (let col = 0; col < w / cell; col++) {
              const x = col * cell;
              drawInteriorRoom(ctx, x + 5, y + 10, cell - 8, cell - 13, 'hospital', row * 11 + col * 13 + 7, false);
            }
            ctx.fillStyle = '#E6F4F7';
            ctx.fillRect(0, y, w, 7);
            ctx.fillStyle = 'rgba(15, 76, 92, 0.35)';
            ctx.fillRect(0, y + 7, w, 3);
          }
          for (let x = 0; x < w; x += cell) {
            ctx.fillStyle = 'rgba(240, 252, 255, 0.85)';
            ctx.fillRect(x, 0, 4, h);
          }
        }, { repeat: true });

      case 'hospitalEmissive':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const cell = 64;
          for (let row = 0; row < h / cell; row++) {
            const y = row * cell;
            for (let col = 0; col < w / cell; col++) {
              const x = col * cell;
              drawInteriorRoom(ctx, x + 5, y + 10, cell - 8, cell - 13, 'hospital', row * 11 + col * 13 + 7, true);
            }
          }
        }, { repeat: true });

      // 29c) Vivid High-Tech Industrial & R&D Lab Curtain-Wall Glass (deep sapphire-cyan glazing with lit labs, monitors & engineers!)
      case 'techLabGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, '#0C436B');
          bg.addColorStop(0.5, '#156A99');
          bg.addColorStop(1, '#0F4D78');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          const cell = 64;
          for (let row = 0; row < h / cell; row++) {
            const y = row * cell;
            for (let col = 0; col < w / cell; col++) {
              const x = col * cell;
              const seed = row * 23 + col * 11 + 5;
              const isWarmLab = (seed % 3) === 0;
              // Deep architectural glass bay with brightly illuminated R&D laboratory interior
              const rg = ctx.createLinearGradient(x + 4, y + 8, x + 4, y + cell - 4);
              if (isWarmLab) {
                rg.addColorStop(0, '#FFF3D1');
                rg.addColorStop(0.58, '#DFC496');
                rg.addColorStop(1, '#7A5E42');
              } else {
                rg.addColorStop(0, '#DDF9FF');
                rg.addColorStop(0.56, '#7ACCE3');
                rg.addColorStop(1, '#1E5573');
              }
              ctx.fillStyle = rg;
              ctx.fillRect(x + 4, y + 9, cell - 8, cell - 13);
              // Luminous ceiling LED light strip
              ctx.fillStyle = isWarmLab ? '#FFFBEB' : '#E0FDFF';
              ctx.fillRect(x + 12, y + 11, cell - 24, 4);
              // Cleanroom lab bench + glowing dual cyan/emerald telemetry screen
              ctx.fillStyle = '#1E293B';
              ctx.fillRect(x + 8, y + cell - 18, cell - 16, 12);
              ctx.fillStyle = (seed % 2) === 0 ? '#22D3EE' : '#34D399';
              ctx.fillRect(x + 11, y + cell - 30, 16, 11);
              if ((seed % 4) !== 1) {
                // Clearly readable engineer in white/teal/amber lab gear working at console
                ctx.fillStyle = (seed % 3) === 1 ? '#F59E0B' : (seed % 3) === 2 ? '#0D9488' : '#F8FAFC';
                ctx.fillRect(x + 35, y + cell - 30, 11, 15);
                ctx.fillStyle = '#F5CBA7';
                ctx.beginPath();
                ctx.arc(x + 40.5, y + cell - 35, 4.4, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#0F172A';
                ctx.fillRect(x + 36.5, y + cell - 40, 8, 3.5);
              }
              // Crisp sapphire-sky architectural glass sheen overlay
              const sg = ctx.createLinearGradient(x + 4, y + 9, x + cell - 4, y + cell - 4);
              sg.addColorStop(0, 'rgba(186, 236, 255, 0.34)');
              sg.addColorStop(0.45, 'rgba(14, 116, 168, 0.24)');
              sg.addColorStop(1, 'rgba(7, 54, 88, 0.36)');
              ctx.fillStyle = sg;
              ctx.fillRect(x + 4, y + 9, cell - 8, cell - 13);
            }
            // Deep navy spandrel band + crisp brushed-aluminum horizontal transom
            ctx.fillStyle = '#0E2E4A';
            ctx.fillRect(0, y, w, 6);
            ctx.fillStyle = '#DCEAF6';
            ctx.fillRect(0, y + 6, w, 3);
          }
          for (let x = 0; x < w; x += cell) {
            ctx.fillStyle = '#CFE3F4';
            ctx.fillRect(x, 0, 4, h);
          }
        }, { repeat: true });

      case 'techLabEmissive':
        return buildTex(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const cell = 64;
          for (let row = 0; row < h / cell; row++) {
            const y = row * cell;
            for (let col = 0; col < w / cell; col++) {
              const x = col * cell;
              const seed = row * 23 + col * 11 + 5;
              if ((seed % 6) === 5) continue;
              const isWarmLab = (seed % 2) === 0;
              ctx.fillStyle = isWarmLab ? '#FFE28A' : '#74F0FF';
              ctx.fillRect(x + 5, y + 10, cell - 10, cell - 15);
              ctx.fillStyle = '#1E293B';
              ctx.fillRect(x + 10, y + cell - 17, cell - 20, 9);
              ctx.fillStyle = isWarmLab ? '#FFFCE6' : '#E0FDFF';
              ctx.fillRect(x + 12, y + 12, cell - 24, 5);
            }
          }
        }, { repeat: true });

      // 30) High-Speed Express Bullet Train Side Livery (CRH/Fuxing: pearl-white + cobalt/crimson speed bands + dark panoramic windows & sliding doors!)
      case 'trainExpressSide':
        return buildTex(512, 128, (ctx, w, h) => {
          // Pearl-white upper fuselage & brushed-silver lower skirt
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(0, h * 0.84, w, h * 0.16);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(0, h * 0.82, w, 3);
          // Upper roofline shadow trim
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(0, 0, w, 10);

          // Bold high-contrast cobalt-blue & crimson-red aerodynamic speed ribbons
          ctx.fillStyle = '#DC2626';
          ctx.fillRect(0, h * 0.58, w, 10);
          ctx.fillStyle = '#1D4ED8';
          ctx.fillRect(0, h * 0.67, w, 15);
          ctx.fillStyle = '#60A5FA';
          ctx.fillRect(0, h * 0.67, w, 3);

          // Continuous glossy dark-navy window surround band
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(14, h * 0.16, w - 28, h * 0.37);

          // Individual recessed panoramic passenger windows with sky glint & subtle seat interior
          const winXs = [78, 134, 190, 246, 302, 358, 414];
          for (const wx of winXs) {
            const wg = ctx.createLinearGradient(wx, h * 0.19, wx, h * 0.5);
            wg.addColorStop(0, '#0C1E38');
            wg.addColorStop(0.45, '#1D4D7A');
            wg.addColorStop(1, '#38BDF8');
            ctx.fillStyle = wg;
            ctx.fillRect(wx, h * 0.19, 44, h * 0.31);
            // Crisp diagonal sky reflection highlight
            ctx.fillStyle = 'rgba(224, 242, 254, 0.34)';
            ctx.beginPath();
            ctx.moveTo(wx + 4, h * 0.19);
            ctx.lineTo(wx + 18, h * 0.19);
            ctx.lineTo(wx + 8, h * 0.5);
            ctx.lineTo(wx, h * 0.5);
            ctx.closePath();
            ctx.fill();
            // Silver window mullion separator
            ctx.fillStyle = '#334155';
            ctx.fillRect(wx + 45, h * 0.17, 10, h * 0.35);
          }

          // Sliding double passenger doors at both coach vestibules
          for (const dx of [18, 466]) {
            ctx.fillStyle = '#E2E8F0';
            ctx.fillRect(dx, h * 0.14, 34, h * 0.72);
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(dx, h * 0.14, 34, h * 0.72);
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(dx + 6, h * 0.2, 22, h * 0.28);
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(dx + 8, h * 0.22, 18, h * 0.22);
            // Door center seam & red warning trim
            ctx.fillStyle = '#DC2626';
            ctx.fillRect(dx, h * 0.58, 34, 10);
            ctx.fillStyle = '#1D4ED8';
            ctx.fillRect(dx, h * 0.67, 34, 15);
          }
        }, { repeat: false });

      case 'trainExpressEmissive':
        return buildTex(512, 128, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const winXs = [78, 134, 190, 246, 302, 358, 414];
          ctx.fillStyle = '#FDE68A';
          for (const wx of winXs) {
            ctx.fillRect(wx + 2, h * 0.21, 40, h * 0.27);
          }
          for (const dx of [18, 466]) {
            ctx.fillRect(dx + 8, h * 0.22, 18, h * 0.22);
          }
        }, { repeat: false });

      // 31) Urban Elevated Light-Rail / Skytrain Metro Side Livery (brushed titanium-white + electric cyan double band + wide commuter doors!)
      case 'trainMetroSide':
        return buildTex(512, 128, (ctx, w, h) => {
          ctx.fillStyle = '#F1F5F9';
          ctx.fillRect(0, 0, w, h);
          // Brushed silver roof fascia & lower skirt
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(0, 0, w, 12);
          ctx.fillRect(0, h * 0.84, w, h * 0.16);
          // Vibrant electric-cyan & ocean-blue double urban transit stripe (zero washout!)
          ctx.fillStyle = '#06B6D4';
          ctx.fillRect(0, h * 0.57, w, 16);
          ctx.fillStyle = '#0369A1';
          ctx.fillRect(0, h * 0.72, w, 12);
          ctx.fillStyle = '#22D3EE';
          ctx.fillRect(0, h * 0.1, w, 7);

          // Glossy dark commuter glass ribbon
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(10, h * 0.18, w - 20, h * 0.36);

          // Wide panoramic commuter windows alternating with twin sliding metro double doors
          const windows = [16, 134, 198, 262, 326, 444];
          for (const wx of windows) {
            const ww = wx === 16 || wx === 444 ? 46 : 54;
            const wg = ctx.createLinearGradient(wx, h * 0.2, wx, h * 0.51);
            wg.addColorStop(0, '#0B1E36');
            wg.addColorStop(0.5, '#164E63');
            wg.addColorStop(1, '#38BDF8');
            ctx.fillStyle = wg;
            ctx.fillRect(wx, h * 0.2, ww, h * 0.31);
            ctx.fillStyle = 'rgba(207, 250, 254, 0.32)';
            ctx.fillRect(wx + 4, h * 0.2, 12, h * 0.31);
          }

          // Twin wide metro sliding double doors (with subtle yellow safety trim & split glass panes)
          for (const dx of [72, 388]) {
            ctx.fillStyle = '#E2E8F0';
            ctx.fillRect(dx, h * 0.15, 52, h * 0.74);
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(dx, h * 0.15, 52, h * 0.74);
            // Left & right sliding door windows
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(dx + 5, h * 0.2, 19, h * 0.34);
            ctx.fillRect(dx + 28, h * 0.2, 19, h * 0.34);
            ctx.fillStyle = '#22D3EE';
            ctx.fillRect(dx + 7, h * 0.22, 15, h * 0.28);
            ctx.fillRect(dx + 30, h * 0.22, 15, h * 0.28);
            // Center rubber seal & yellow safety indicator stripe
            ctx.fillStyle = '#1E293B';
            ctx.fillRect(dx + 25, h * 0.15, 2.5, h * 0.74);
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(dx + 2, h * 0.58, 48, 5);
            ctx.fillStyle = '#06B6D4';
            ctx.fillRect(dx + 2, h * 0.64, 48, 12);
          }
        }, { repeat: false });

      case 'trainMetroEmissive':
        return buildTex(512, 128, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const windows = [16, 134, 198, 262, 326, 444];
          ctx.fillStyle = '#FEF08A';
          for (const wx of windows) {
            const ww = wx === 16 || wx === 444 ? 46 : 54;
            ctx.fillRect(wx + 2, h * 0.22, ww - 4, h * 0.27);
          }
          for (const dx of [72, 388]) {
            ctx.fillRect(dx + 7, h * 0.22, 15, h * 0.28);
            ctx.fillRect(dx + 30, h * 0.22, 15, h * 0.28);
          }
        }, { repeat: false });

      // 32) Big Ben (Elizabeth Tower) Square Gilded Neo-Gothic Clock Dial
      case 'bigBenClock':
        return buildTex(256, 256, (ctx, w, h) => {
          const cx = w / 2;
          const cy = h / 2;
          // Carved honey limestone surround + recessed dark Gothic frame
          ctx.fillStyle = '#D8B671';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#6E501F';
          ctx.lineWidth = 8;
          ctx.strokeRect(4, 4, w - 8, h - 8);
          ctx.strokeStyle = '#EAB949';
          ctx.lineWidth = 5;
          ctx.strokeRect(11, 11, w - 22, h - 22);

          // Ornate Gothic gilded corner spandrel shields & quatrefoils
          for (const [sx, sy] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) {
            ctx.fillStyle = '#7C5A21';
            ctx.beginPath();
            ctx.arc(sx, sy, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#F2C95D';
            ctx.beginPath();
            ctx.arc(sx, sy, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#8B2E24';
            ctx.beginPath();
            ctx.arc(sx, sy, 5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Outer gilded iron ring & cusp bosses
          ctx.fillStyle = '#B8892B';
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.445, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#F8D872';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.43, 0, Math.PI * 2);
          ctx.stroke();

          // Milk-white opal glass dial face
          const dg = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.41);
          dg.addColorStop(0, '#FFFDF7');
          dg.addColorStop(0.75, '#FAF3DC');
          dg.addColorStop(1, '#EDE0BA');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.405, 0, Math.PI * 2);
          ctx.fill();

          // Fine golden Gothic concentric tracery rings & radial lead bars
          ctx.strokeStyle = '#C89B3C';
          ctx.lineWidth = 2.4;
          for (const rr of [0.385, 0.275, 0.165]) {
            ctx.beginPath();
            ctx.arc(cx, cy, w * rr, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.lineWidth = 1.8;
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * w * 0.165, cy + Math.sin(a) * w * 0.165);
            ctx.lineTo(cx + Math.cos(a) * w * 0.385, cy + Math.sin(a) * w * 0.385);
            ctx.stroke();
          }
          // Inner gilded Gothic rosette
          ctx.strokeStyle = '#D4A53E';
          ctx.lineWidth = 2;
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * w * 0.11, cy + Math.sin(a) * w * 0.11, 8, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Outer 60-minute dark tick ring
          ctx.strokeStyle = '#1E293B';
          for (let i = 0; i < 60; i++) {
            const a = (i * Math.PI) / 30;
            const isHr = i % 5 === 0;
            ctx.lineWidth = isHr ? 3.2 : 1.4;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * w * (isHr ? 0.358 : 0.37), cy + Math.sin(a) * w * (isHr ? 0.358 : 0.37));
            ctx.lineTo(cx + Math.cos(a) * w * 0.398, cy + Math.sin(a) * w * 0.398);
            ctx.stroke();
          }

          // Bold Victorian Roman numerals I..XII
          const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 18px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI) / 6 - Math.PI / 2;
            const rx = cx + Math.cos(a) * w * 0.322;
            const ry = cy + Math.sin(a) * w * 0.322;
            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate(a + Math.PI / 2);
            ctx.fillText(numerals[i], 0, 0);
            ctx.restore();
          }

          // Ornate pierced black Gothic spade hour hand (10) & long minute hand (2)
          const drawHand = (ang, len, wid, spade) => {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(ang);
            ctx.fillStyle = '#0B1220';
            ctx.beginPath();
            ctx.moveTo(-wid * 0.65, 14);
            ctx.lineTo(-wid * 0.45, -len * 0.68);
            if (spade) {
              ctx.lineTo(-wid * 1.4, -len * 0.72);
              ctx.lineTo(0, -len);
              ctx.lineTo(wid * 1.4, -len * 0.72);
            } else {
              ctx.lineTo(0, -len);
            }
            ctx.lineTo(wid * 0.45, -len * 0.68);
            ctx.lineTo(wid * 0.65, 14);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          };
          drawHand(-Math.PI * 0.32, w * 0.23, 6.2, true);
          drawHand(Math.PI * 0.34, w * 0.355, 4.2, false);

          // Central gilded boss
          ctx.fillStyle = '#EAB308';
          ctx.beginPath();
          ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2;
          ctx.stroke();
        }, { repeat: false });

      case 'bigBenClockEmissive':
        return buildTex(256, 256, (ctx, w, h) => {
          const cx = w / 2;
          const cy = h / 2;
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, w * 0.4);
          g.addColorStop(0, '#FFFBEB');
          g.addColorStop(0.75, '#FEF08A');
          g.addColorStop(1, '#F59E0B');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, w * 0.395, 0, Math.PI * 2);
          ctx.fill();
          // Silhouette hands & center boss unlit so clock reads razor-sharp at night
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.sin(-Math.PI * 0.32) * w * 0.22, cy - Math.cos(-Math.PI * 0.32) * w * 0.22);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.sin(Math.PI * 0.34) * w * 0.35, cy - Math.cos(Math.PI * 0.34) * w * 0.35);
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
              // Pointed Gothic lancet opening
              const lx = x0 + 15;
              const lw = bw - 23;
              const ly = y0 + 20;
              const lh = 38;
              ctx.fillStyle = '#314457';
              ctx.beginPath();
              ctx.moveTo(lx, ly + lh);
              ctx.lineTo(lx, ly + 11);
              ctx.quadraticCurveTo(lx + lw * 0.5, ly - 3, lx + lw, ly + 11);
              ctx.lineTo(lx + lw, ly + lh);
              ctx.closePath();
              ctx.fill();
              // Central delicate stone mullion & transom
              ctx.fillStyle = '#E5C786';
              ctx.fillRect(lx + lw * 0.5 - 1.2, ly + 4, 2.4, lh - 4);
              ctx.fillRect(lx, ly + lh * 0.52, lw, 2);
            }
          }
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
          // Fine precast concrete rib seam lines along shell span
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
          ctx.lineWidth = 1.2;
          for (let x = 0; x < w; x += 16) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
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
          ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(w * 0.55, 0);
          ctx.lineTo(w * 0.2, h);
          ctx.lineTo(0, h);
          ctx.closePath();
          ctx.fill();
          // Fine bronze-gold radiating structural mullions & glazing transoms
          ctx.strokeStyle = '#A6865A';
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
          ctx.fillStyle = '#DFDDD6';
          ctx.fillRect(0, 0, w, h);
          const rows = 8;
          const cols = 8;
          const cw = w / cols;
          const ch = h / rows;
          const shades = ['#EAE7E0', '#E2DFD7', '#DCD8CE', '#E6E4DD', '#D8D4CA'];
          for (let r = 0; r < rows; r++) {
            const off = (r % 2) * (cw * 0.5);
            for (let c = -1; c <= cols; c++) {
              const x = c * cw + off;
              const y = r * ch;
              ctx.fillStyle = shades[(r * 7 + c * 11 + 16) % shades.length];
              ctx.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
              ctx.fillStyle = 'rgba(255,255,255,0.16)';
              ctx.fillRect(x + 2, y + 2, cw - 4, 2);
            }
          }
          // Subtle natural granite speckle
          for (let i = 0; i < 240; i++) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(100,116,139,0.10)';
            ctx.fillRect((i * 53) % w, (i * 97) % h, 2, 2);
          }
        }, { repeat: true, repX: 2, repY: 2 });

      // 40) Organic Site Lawn Plinth Texture (256x256)
      case 'siteLawn':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#62B341';
          ctx.fillRect(0, 0, w, h);
          // Soft diagonal mowed bands
          for (let i = 0; i < 8; i++) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 212, 82, 0.14)' : 'rgba(46, 125, 42, 0.10)';
            ctx.fillRect(0, (i * h) / 8, w, h / 8);
          }
          // Fine sunlit grass blades & organic speckle
          for (let i = 0; i < 480; i++) {
            const x = (i * 67) % w;
            const y = (i * 113) % h;
            ctx.fillStyle = i % 3 === 0 ? 'rgba(163, 230, 95, 0.25)' : i % 3 === 1 ? 'rgba(45, 118, 44, 0.22)' : 'rgba(255, 255, 255, 0.08)';
            ctx.fillRect(x, y, 2, 4);
          }
        }, { repeat: true, repX: 2, repY: 2 });

      // 41) Procedural Sky-to-Horizon Equirectangular Reflection Environment Map (128x64)
      case 'skyEnvMap': {
        const tex = buildTex(128, 64, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0.0, '#1D74C8');
          g.addColorStop(0.28, '#5CC3F2');
          g.addColorStop(0.47, '#DFF4FF');
          g.addColorStop(0.51, '#FFF8E7');
          g.addColorStop(0.58, '#8CB984');
          g.addColorStop(0.76, '#4B6B5A');
          g.addColorStop(1.0, '#27384A');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Soft sun specular highlight lobe in upper hemisphere
          const sg = ctx.createRadialGradient(w * 0.28, h * 0.26, 2, w * 0.28, h * 0.26, 22);
          sg.addColorStop(0, 'rgba(255, 252, 235, 0.95)');
          sg.addColorStop(0.45, 'rgba(254, 240, 199, 0.42)');
          sg.addColorStop(1, 'rgba(254, 240, 199, 0)');
          ctx.fillStyle = sg;
          ctx.fillRect(0, 0, w, h * 0.6);
          // Subtle soft cloud bands for natural glass reflection streaks
          ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
          ctx.fillRect(w * 0.08, h * 0.33, w * 0.28, 3);
          ctx.fillRect(w * 0.56, h * 0.28, w * 0.32, 4);
          ctx.fillRect(w * 0.68, h * 0.39, w * 0.24, 3);
        }, { repeat: false, srgb: true });
        if (tex) {
          tex.mapping = EquirectangularReflectionMapping;
          tex.needsUpdate = true;
        }
        return tex;
      }

      // 42) City Transit Bus Panoramic Side Windows with Visible Passengers Inside
      case 'busGlass':
        return buildTex(256, 64, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#0E243B');
          g.addColorStop(0.55, '#1D496E');
          g.addColorStop(1, '#0F2A44');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Warm backlit bus interior window panels with seated/standing commuter silhouettes
          const bays = 6;
          const bw = w / bays;
          for (let i = 0; i < bays; i++) {
            const x = i * bw + 4;
            const ww = bw - 8;
            ctx.fillStyle = 'rgba(254, 243, 199, 0.34)';
            ctx.fillRect(x, 8, ww, h - 16);
            if (i !== 2) {
              drawInteriorPerson(ctx, x + ww * 0.52, h - 8, h * 0.72, INTERIOR_OUTFITS.res[i % 6], '#0F172A', '#F5CBA7', 'stand', false);
            }
            ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
            ctx.fillRect(x, 8, ww * 0.35, h - 16);
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(i * bw, 0, 4, h);
          }
        }, { repeat: false });

      // 43-51) Crisp Procedural Bilingual Building Advertisements & Architectural Signage (Zero Asset Bloat!)
      case 'adTech':
        return buildTex(256, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#0B1230');
          g.addColorStop(0.55, '#1D4ED8');
          g.addColorStop(1, '#06B6D4');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Glowing geometric AI ring emblem
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(50, h * 0.5, 28, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#67E8F9';
          ctx.beginPath();
          ctx.arc(50, h * 0.5, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
          ctx.lineWidth = 3;
          ctx.strokeRect(5, 5, w - 10, h - 10);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 25px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('FUTURE AI', 86, 46);
          ctx.fillStyle = '#A5F3FC';
          ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('未来科技 · SMART CITY', 86, 84);
        }, { repeat: false });

      case 'adCoffee':
        return buildTex(256, 96, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#3B1F11');
          g.addColorStop(1, '#7C3A16');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 4;
          ctx.strokeRect(4, 4, w - 8, h - 8);
          // Steaming coffee cup icon
          ctx.fillStyle = '#FFFBEB';
          ctx.fillRect(24, 34, 34, 32);
          ctx.strokeStyle = '#FFFBEB';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(58, 49, 9, -Math.PI * 0.5, Math.PI * 0.5);
          ctx.stroke();
          ctx.fillStyle = '#FDE68A';
          ctx.fillRect(18, 68, 48, 6);
          ctx.fillRect(32, 18, 4, 11);
          ctx.fillRect(44, 14, 4, 15);
          ctx.fillStyle = '#FFFBEB';
          ctx.font = 'bold 25px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('STAR CAFE', 80, 36);
          ctx.fillStyle = '#FDE68A';
          ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('城市精品咖啡 · ROAST', 80, 66);
        }, { repeat: false });

      case 'adAuto':
        return buildTex(256, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#064E3B');
          g.addColorStop(0.55, '#0D9488');
          g.addColorStop(1, '#0F172A');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 4;
          ctx.strokeRect(5, 5, w - 10, h - 10);
          // Sleek EV car silhouette + glowing yellow bolt
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.moveTo(16, 86);
          ctx.lineTo(24, 62);
          ctx.lineTo(54, 48);
          ctx.lineTo(94, 52);
          ctx.lineTo(108, 70);
          ctx.lineTo(108, 86);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(36, 88, 10, 0, Math.PI * 2);
          ctx.arc(88, 88, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(64, 18);
          ctx.lineTo(50, 38);
          ctx.lineTo(62, 38);
          ctx.lineTo(56, 52);
          ctx.lineTo(74, 32);
          ctx.lineTo(62, 32);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('ECO EV', 120, 46);
          ctx.fillStyle = '#6EE7B7';
          ctx.font = 'bold 17px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('新能源智行', 120, 82);
        }, { repeat: false });

      case 'adFashion':
        return buildTex(128, 256, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#BE185D');
          g.addColorStop(0.55, '#EC4899');
          g.addColorStop(1, '#7E22CE');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 5;
          ctx.strokeRect(5, 5, w - 10, h - 10);
          // Golden diamond emblem
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.moveTo(w * 0.5, 22);
          ctx.lineTo(w * 0.78, 52);
          ctx.lineTo(w * 0.5, 82);
          ctx.lineTo(w * 0.22, 52);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('LUXE', w * 0.5, 118);
          ctx.fillStyle = '#FEF08A';
          ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('时尚', w * 0.5, 160);
          ctx.fillText('百货', w * 0.5, 198);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 14px sans-serif';
          ctx.fillText('GRAND SALE', w * 0.5, 232);
        }, { repeat: false });

      case 'adTravel':
        return buildTex(256, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#0284C7');
          g.addColorStop(0.6, '#38BDF8');
          g.addColorStop(1, '#F97316');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 4;
          ctx.strokeRect(5, 5, w - 10, h - 10);
          // Stylized jet + globe arc
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(54, 92, 42, Math.PI * 1.1, Math.PI * 1.85);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(26, 62);
          ctx.lineTo(74, 34);
          ctx.lineTo(84, 40);
          ctx.lineTo(54, 62);
          ctx.lineTo(72, 74);
          ctx.lineTo(60, 78);
          ctx.lineTo(44, 66);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 27px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('SKY AIR', 96, 46);
          ctx.fillStyle = '#FEF08A';
          ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('环游世界 · FLY NOW', 96, 84);
        }, { repeat: false });

      case 'adDrink':
        return buildTex(128, 256, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#DC2626');
          g.addColorStop(0.6, '#F97316');
          g.addColorStop(1, '#FACC15');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 5;
          ctx.strokeRect(5, 5, w - 10, h - 10);
          // Sparkling soda can/bottle icon
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(44, 24, 40, 68);
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(48, 36, 32, 30);
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(32, 36, 6, 0, Math.PI * 2);
          ctx.arc(96, 48, 8, 0, Math.PI * 2);
          ctx.arc(90, 26, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('FIZZ+', w * 0.5, 130);
          ctx.fillStyle = '#FFFBEB';
          ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('畅饮', w * 0.5, 174);
          ctx.fillText('活力', w * 0.5, 212);
        }, { repeat: false });

      case 'adMall':
        return buildTex(256, 80, (ctx, w, h) => {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 4;
          ctx.strokeRect(4, 4, w - 8, h - 8);
          ctx.fillStyle = '#FACC15';
          ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('CITY MALL · 广场', w * 0.5, 28);
          ctx.fillStyle = '#E2E8F0';
          ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('SHOP · CAFE · CINEMA · MART', w * 0.5, 58);
        }, { repeat: false });

      case 'adHotel':
        return buildTex(256, 80, (ctx, w, h) => {
          ctx.fillStyle = '#10213A';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#EAB308';
          ctx.lineWidth = 4;
          ctx.strokeRect(4, 4, w - 8, h - 8);
          ctx.fillStyle = '#FDE047';
          ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('GRAND HOTEL', w * 0.5, 27);
          ctx.fillStyle = '#FEF08A';
          ctx.font = 'bold 15px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('★ ★ ★ ★ ★  天际大酒店', w * 0.5, 57);
        }, { repeat: false });

      case 'signHospital':
        return buildTex(256, 80, (ctx, w, h) => {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#0D9488';
          ctx.lineWidth = 5;
          ctx.strokeRect(4, 4, w - 8, h - 8);
          ctx.fillStyle = '#E11D48';
          ctx.fillRect(24, 18, 12, 44);
          ctx.fillRect(10, 34, 40, 12);
          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 21px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('CITY HOSPITAL', 58, 29);
          ctx.fillStyle = '#0D9488';
          ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('中心医院 · EMERGENCY', 58, 57);
        }, { repeat: false });

      case 'adIndustTech':
        return buildTex(256, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#092138');
          g.addColorStop(0.52, '#0F6C7A');
          g.addColorStop(1, '#0EA5E9');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 4;
          ctx.strokeRect(5, 5, w - 10, h - 10);
          // Hexagonal microchip & clean-energy core emblem
          ctx.strokeStyle = '#6EE7B7';
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3 - Math.PI / 6;
            const px = 48 + Math.cos(a) * 26;
            const py = h * 0.5 + Math.sin(a) * 26;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(48, h * 0.5, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('SMART LAB', 86, 46);
          ctx.fillStyle = '#A7F3D0';
          ctx.font = 'bold 15px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText('零碳智造 · ECO TECH', 86, 84);
        }, { repeat: false });

      // Soft high-res radial-feathered multi-puff organic cloud/steam wisp for 3D volumetric cloud rims, cirrus & gentle vapor
      case 'cloudWisp':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          const puffs = [
            [w * 0.5, h * 0.53, w * 0.42, 0.54],
            [w * 0.34, h * 0.56, w * 0.31, 0.42],
            [w * 0.67, h * 0.55, w * 0.31, 0.4],
            [w * 0.48, h * 0.37, w * 0.29, 0.46],
            [w * 0.36, h * 0.42, w * 0.22, 0.32],
            [w * 0.62, h * 0.41, w * 0.22, 0.32],
            [w * 0.22, h * 0.59, w * 0.19, 0.22],
            [w * 0.78, h * 0.58, w * 0.19, 0.22],
            [w * 0.51, h * 0.61, w * 0.34, 0.28],
          ];
          for (const [px, py, rad, peak] of puffs) {
            const g = ctx.createRadialGradient(px, py, rad * 0.03, px, py, rad);
            g.addColorStop(0.0, `rgba(255, 255, 255, ${peak})`);
            g.addColorStop(0.36, `rgba(255, 255, 255, ${(peak * 0.64).toFixed(3)})`);
            g.addColorStop(0.7, `rgba(255, 255, 255, ${(peak * 0.18).toFixed(3)})`);
            g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }, { repeat: false, srgb: true });

      // Crisp feathery windswept high-altitude cirrus streak filaments for 3D horizon skies
      case 'cloudCirrus':
        return buildTex(256, 64, (ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          const strands = [
            [w * 0.12, h * 0.52, w * 0.88, h * 0.42, 11, 0.88],
            [w * 0.06, h * 0.62, w * 0.74, h * 0.5, 8, 0.72],
            [w * 0.28, h * 0.36, w * 0.94, h * 0.3, 7, 0.68],
            [w * 0.2, h * 0.56, w * 0.82, h * 0.58, 6, 0.56],
          ];
          for (const [x0, y0, x1, y1, lw, peak] of strands) {
            const g = ctx.createLinearGradient(x0, y0, x1, y1);
            g.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
            g.addColorStop(0.24, `rgba(255, 255, 255, ${(peak * 0.78).toFixed(3)})`);
            g.addColorStop(0.54, `rgba(255, 255, 255, ${peak})`);
            g.addColorStop(0.82, `rgba(255, 255, 255, ${(peak * 0.55).toFixed(3)})`);
            g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
            ctx.strokeStyle = g;
            ctx.lineWidth = lw;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 6, x1, y1);
            ctx.stroke();
          }
          // Bright feathered cotton knots along primary filament
          for (const [px, py, rad, a] of [[w * 0.38, h * 0.48, 18, 0.62], [w * 0.58, h * 0.44, 16, 0.58], [w * 0.7, h * 0.39, 13, 0.46]]) {
            const rg = ctx.createRadialGradient(px, py, 1, px, py, rad);
            rg.addColorStop(0, `rgba(255, 255, 255, ${a})`);
            rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.ellipse(px, py, rad * 1.6, rad * 0.55, -0.06, 0, Math.PI * 2);
            ctx.fill();
          }
        }, { repeat: false, srgb: true });

      default:
        return null;
    }
  }
}
