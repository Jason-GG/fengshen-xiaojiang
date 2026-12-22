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

      // 2) Lv.2 Haussmann European Apartment: warm terracotta brick + cream stone sills + tall Parisian windows
      case 'res2Brick':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#C96E47';
          ctx.fillRect(0, 0, w, h);
          // Subtle warm masonry courses
          ctx.fillStyle = 'rgba(130, 52, 24, 0.16)';
          for (let y = 0; y < h; y += 8) {
            ctx.fillRect(0, y, w, 1.5);
          }
          const floors = 4;
          const fh = h / floors;
          const bays = 4;
          const bw = w / bays;
          // Cream stone corner quoins & floor bands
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
              // Cream stone window surround
              ctx.fillStyle = '#F3E9D6';
              ctx.fillRect(x0 - 3, y0 + 8, ww + 6, wh + 6);
              // Warm illuminated interior glass
              const g = ctx.createLinearGradient(x0, y0 + 11, x0, y0 + 11 + wh);
              g.addColorStop(0, '#3D5E78');
              g.addColorStop(0.55, '#6893B0');
              g.addColorStop(1, '#F6C975');
              ctx.fillStyle = g;
              ctx.fillRect(x0, y0 + 11, ww, wh);
              // Mullion cross
              ctx.fillStyle = '#EFE5D1';
              ctx.fillRect(x0 + ww * 0.5 - 1, y0 + 11, 2, wh);
              ctx.fillRect(x0, y0 + 11 + wh * 0.45, ww, 2);
            }
          }
        });

      // 3) Lv.3 Commercial Skyscraper: deep gleaming emerald-turquoise curtain glass + crisp white-silver architectural mullions
      case 'comm3Glass':
        return buildTex(512, 512, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#166D96');
          g.addColorStop(0.38, '#2C9AC4');
          g.addColorStop(0.68, '#5CC7E6');
          g.addColorStop(1, '#1D7FA8');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Crisp architectural glass reflection diagonal streaks
          ctx.fillStyle = 'rgba(224, 247, 255, 0.24)';
          ctx.beginPath();
          ctx.moveTo(0, h * 0.2);
          ctx.lineTo(w * 0.54, 0);
          ctx.lineTo(w * 0.78, 0);
          ctx.lineTo(0, h * 0.54);
          ctx.closePath();
          ctx.fill();
          // Recessed interior floor depth bands + bright white-silver floor spandrels
          for (let y = 0; y < h; y += 64) {
            ctx.fillStyle = 'rgba(10, 42, 66, 0.42)';
            ctx.fillRect(0, y + 10, w, 12);
            ctx.fillStyle = '#EDF7FC';
            ctx.fillRect(0, y, w, 7);
            ctx.fillStyle = 'rgba(14, 54, 82, 0.38)';
            ctx.fillRect(0, y + 7, w, 4);
          }
          // Crisp vertical structural mullions
          for (let x = 0; x < w; x += 64) {
            ctx.fillStyle = 'rgba(240, 250, 255, 0.92)';
            ctx.fillRect(x, 0, 5, h);
            ctx.fillStyle = 'rgba(12, 46, 72, 0.32)';
            ctx.fillRect(x + 5, 0, 3, h);
          }
        });

      // 4) Grand Hotel: gleaming sapphire-sky oval glass facade with deep window contrast & champagne-gold floor bands
      case 'hotelGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, 0);
          g.addColorStop(0, '#186C9E');
          g.addColorStop(0.32, '#349ED4');
          g.addColorStop(0.55, '#7DD3F7');
          g.addColorStop(0.76, '#2A8EC4');
          g.addColorStop(1, '#186C9E');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Interior shadowed suite bays + fine reflective vertical mullions
          for (let y = 0; y < h; y += 64) {
            for (let x = 0; x < w; x += 32) {
              ctx.fillStyle = ((x + y) % 64 === 0) ? 'rgba(12, 45, 74, 0.28)' : 'rgba(224, 245, 255, 0.14)';
              ctx.fillRect(x + 4, y + 14, 24, 42);
            }
            // Champagne-gold horizontal architectural bands with highlight & underside shadow
            ctx.fillStyle = '#B8892E';
            ctx.fillRect(0, y + 10, w, 4);
            ctx.fillStyle = '#E6B956';
            ctx.fillRect(0, y, w, 10);
            ctx.fillStyle = '#FBE6A6';
            ctx.fillRect(0, y, w, 3.5);
          }
          for (let x = 0; x < w; x += 32) {
            ctx.fillStyle = 'rgba(235, 248, 255, 0.56)';
            ctx.fillRect(x, 0, 3, h);
          }
        });

      case 'glassEmissive':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          for (let y = 6; y < h; y += 32) {
            for (let x = 4; x < w; x += 32) {
              const v = (x * 3 + y * 5) % 7;
              if (v === 0) continue;
              ctx.fillStyle = v % 2 === 0 ? '#7DD3FC' : '#FEF08A';
              ctx.fillRect(x, y, 22, 19);
            }
          }
        });

      // 5) Lv.2 Commercial Office: warm terracotta pilasters + sky-blue office glass bays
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
              const g = ctx.createLinearGradient(x0, y0 + 7, x0, y0 + 7 + wh);
              g.addColorStop(0, '#3C88B8');
              g.addColorStop(1, '#7EC6E8');
              ctx.fillStyle = g;
              ctx.fillRect(x0, y0 + 7, ww, wh);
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

      // 15) Plaza Iconic Rubik's Cube Face
      case 'rubikFace':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(0, 0, w, h);
          const cols = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#F8FAFC', '#FACC15', '#EF4444', '#38BDF8'];
          const cell = w / 3;
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              ctx.fillStyle = cols[r * 3 + c];
              ctx.fillRect(c * cell + 5, r * cell + 5, cell - 10, cell - 10);
              ctx.fillStyle = 'rgba(255,255,255,0.22)';
              ctx.fillRect(c * cell + 6, r * cell + 6, cell - 12, 6);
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

      // 17) Sports Arena Sky-Blue Tennis Court
      case 'tennisCourt':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#36B3E6';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#1B8CC4';
          ctx.fillRect(36, 30, w - 72, h - 60);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 5;
          ctx.strokeRect(36, 30, w - 72, h - 60);
          ctx.beginPath();
          ctx.moveTo(36, h / 2);
          ctx.lineTo(w - 36, h / 2);
          ctx.moveTo(w / 2, 68);
          ctx.lineTo(w / 2, h - 68);
          ctx.moveTo(56, 68);
          ctx.lineTo(w - 56, 68);
          ctx.moveTo(56, h - 68);
          ctx.lineTo(w - 56, h - 68);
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

      // 29) Sleek Curtain-Wall Glass Panel (crisp 512x512 mullions, interior shadow depth & diagonal sky reflection)
      case 'curtainGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#196C9B');
          g.addColorStop(0.4, '#36A3D1');
          g.addColorStop(0.68, '#7ADAF5');
          g.addColorStop(1, '#1F7FB0');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(235, 250, 255, 0.25)';
          ctx.beginPath();
          ctx.moveTo(0, h * 0.22);
          ctx.lineTo(w * 0.52, 0);
          ctx.lineTo(w * 0.78, 0);
          ctx.lineTo(0, h * 0.54);
          ctx.closePath();
          ctx.fill();
          for (let x = 0; x < w; x += 64) {
            ctx.fillStyle = 'rgba(236, 248, 255, 0.74)';
            ctx.fillRect(x, 0, 4, h);
          }
          for (let y = 0; y < h; y += 64) {
            ctx.fillStyle = 'rgba(12, 46, 72, 0.36)';
            ctx.fillRect(0, y, w, 6);
            ctx.fillStyle = 'rgba(236, 248, 255, 0.55)';
            ctx.fillRect(0, y + 6, w, 3);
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

      // 38) Residential Lv.3 Interior Apartment Glazing (512x512 sliding glass doors, sheer curtains, warm room depth & sky sheen)
      case 'res3InteriorGlass':
        return buildTex(512, 512, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#1D4E73');
          g.addColorStop(0.5, '#25608A');
          g.addColorStop(1, '#1A4566');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);

          const rows = 4;
          const cols = 4;
          const cellW = w / cols;
          const cellH = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const x = c * cellW;
              const y = r * cellH;
              const seed = (r * 13 + c * 29 + 7) % 11;
              // Warm recessed apartment interior glow / ceiling bounce
              const roomGrad = ctx.createLinearGradient(x, y, x, y + cellH);
              roomGrad.addColorStop(0, seed % 3 === 0 ? '#2E6991' : '#21547A');
              roomGrad.addColorStop(0.55, seed % 2 === 0 ? '#3E7EA6' : '#2B6288');
              roomGrad.addColorStop(1, seed % 4 === 0 ? '#5C7B8C' : '#1E4666');
              ctx.fillStyle = roomGrad;
              ctx.fillRect(x + 6, y + 8, cellW - 12, cellH - 16);

              // Subtle sheer curtain / venetian blind accents on varied apartments
              if (seed < 5) {
                ctx.fillStyle = 'rgba(248, 240, 224, 0.24)';
                ctx.fillRect(x + 8, y + 10, (cellW - 16) * 0.28, cellH - 20);
                if (seed < 3) {
                  ctx.fillRect(x + cellW - 8 - (cellW - 16) * 0.22, y + 10, (cellW - 16) * 0.22, cellH - 20);
                }
              } else if (seed > 7) {
                ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
                for (let by = y + 12; by < y + cellH * 0.52; by += 7) {
                  ctx.fillRect(x + 8, by, cellW - 16, 3);
                }
              }

              // Diagonal crisp sky reflection streak across sliding-door pane
              ctx.fillStyle = 'rgba(224, 242, 254, 0.18)';
              ctx.beginPath();
              ctx.moveTo(x + 12, y + 10);
              ctx.lineTo(x + cellW * 0.56, y + 10);
              ctx.lineTo(x + cellW * 0.22, y + cellH - 10);
              ctx.lineTo(x + 12, y + cellH - 10);
              ctx.closePath();
              ctx.fill();

              // Center sliding-door aluminum stile + bronze frame surround
              ctx.fillStyle = '#18344B';
              ctx.fillRect(x + cellW * 0.5 - 2, y + 6, 4, cellH - 12);
              ctx.strokeStyle = '#132B40';
              ctx.lineWidth = 6;
              ctx.strokeRect(x + 3, y + 4, cellW - 6, cellH - 8);
              // Floor spandrel shadow line
              ctx.fillStyle = '#0F2233';
              ctx.fillRect(x, y, cellW, 6);
            }
          }
        }, { repeat: true });

      case 'res3Emissive':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const rows = 4;
          const cols = 4;
          const cw = w / cols;
          const ch = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const seed = (r * 17 + c * 31 + 5) % 9;
              if (seed < 2) continue; // Some dark rooms for realistic residential skyline rhythm
              const x = c * cw;
              const y = r * ch;
              const g = ctx.createLinearGradient(x, y, x, y + ch);
              if (seed % 3 === 0) {
                g.addColorStop(0, '#FDE68A');
                g.addColorStop(1, '#F59E0B');
              } else if (seed % 3 === 1) {
                g.addColorStop(0, '#FEF3C7');
                g.addColorStop(1, '#FBBF24');
              } else {
                g.addColorStop(0, '#D97706');
                g.addColorStop(1, '#78350F');
              }
              ctx.fillStyle = g;
              ctx.fillRect(x + 4, y + 5, cw - 8, ch - 10);
              ctx.fillStyle = '#000000';
              ctx.fillRect(x + cw * 0.5 - 1.5, y + 4, 3, ch - 8);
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

      default:
        return null;
    }
  }
}
