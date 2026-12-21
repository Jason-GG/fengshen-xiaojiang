// Procedural CanvasTexture architectural & terrain texture kit calibrated 1-to-1 to the 2.5D sprite atlas
// Zero external asset bloat; works in both H5 browser and WeChat Mini Game environments
import { CanvasTexture, RepeatWrapping, ClampToEdgeWrapping, SRGBColorSpace } from 'three';

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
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
  }

  get(name) {
    if (this._cache.has(name)) return this._cache.get(name);
    const tex = this._create(name);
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

      case 'res3Emissive':
        return buildTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, w, h);
          const floors = 6;
          const fh = h / floors;
          const bays = 4;
          const bw = w / bays;
          for (let r = 0; r < floors; r++) {
            for (let c = 0; c < bays; c++) {
              if (((r * 7 + c * 13) % 5) === 0) continue;
              ctx.fillStyle = ((r + c) % 3 === 0) ? '#FEF08A' : '#FDE68A';
              ctx.fillRect(c * bw + 9, r * fh + 6, bw - 18, fh - 21);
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

      // 3) Lv.3 Commercial Skyscraper: bright turquoise-cyan curtain glass + crisp white-silver architectural mullions
      case 'comm3Glass':
        return buildTex(256, 256, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#2B9AC0');
          g.addColorStop(0.45, '#59C7E0');
          g.addColorStop(0.75, '#8CE3F2');
          g.addColorStop(1, '#3CAFD1');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Subtle sky reflection diagonal streak
          ctx.fillStyle = 'rgba(255,255,255,0.18)';
          ctx.beginPath();
          ctx.moveTo(0, h * 0.25);
          ctx.lineTo(w * 0.55, 0);
          ctx.lineTo(w * 0.85, 0);
          ctx.lineTo(0, h * 0.62);
          ctx.closePath();
          ctx.fill();
          // Floor spandrels
          for (let y = 0; y < h; y += 32) {
            ctx.fillStyle = '#E2F2F8';
            ctx.fillRect(0, y, w, 4);
            ctx.fillStyle = 'rgba(18, 66, 92, 0.26)';
            ctx.fillRect(0, y + 4, w, 3);
          }
          // Vertical architectural ribs
          for (let x = 0; x < w; x += 32) {
            ctx.fillStyle = 'rgba(236, 248, 255, 0.85)';
            ctx.fillRect(x, 0, 3, h);
          }
        });

      // 4) Grand Hotel: gleaming bright-sky oval glass facade with champagne-gold floor bands
      case 'hotelGlass':
        return buildTex(256, 256, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, 0);
          g.addColorStop(0, '#2695CC');
          g.addColorStop(0.35, '#5EC6F2');
          g.addColorStop(0.6, '#9EE3FC');
          g.addColorStop(1, '#2D9BD1');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          // Fine vertical mullions
          for (let x = 0; x < w; x += 16) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
            ctx.fillRect(x, 0, 1.5, h);
          }
          // Champagne-gold horizontal bands
          for (let y = 0; y < h; y += 32) {
            ctx.fillStyle = '#E7BF68';
            ctx.fillRect(0, y, w, 5);
            ctx.fillStyle = '#F7DF9C';
            ctx.fillRect(0, y, w, 1.8);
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

      // 14) Hospital Red Cross Pad
      case 'redCrossPad':
        return buildTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(w * 0.41, h * 0.22, w * 0.18, h * 0.56);
          ctx.fillRect(w * 0.22, h * 0.41, w * 0.56, h * 0.18);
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

      // 16) Stadium Striped Green Football Pitch
      case 'stadiumPitch':
        return buildTex(256, 256, (ctx, w, h) => {
          for (let i = 0; i < 8; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#30B848' : '#3DCA54';
            ctx.fillRect(0, (i * h) / 8, w, h / 8 + 1);
          }
          ctx.strokeStyle = 'rgba(255,255,255,0.92)';
          ctx.lineWidth = 5;
          ctx.strokeRect(20, 18, w - 40, h - 36);
          ctx.beginPath();
          ctx.moveTo(20, h / 2);
          ctx.lineTo(w - 20, h / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeRect(w * 0.28, 18, w * 0.44, 34);
          ctx.strokeRect(w * 0.28, h - 52, w * 0.44, 34);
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

      // 18) Solar Plant Deep Blue PV Array Grid
      case 'solarGrid':
        return buildTex(128, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#1D4ED8');
          g.addColorStop(0.5, '#2563EB');
          g.addColorStop(1, '#1E40AF');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(191, 219, 254, 0.72)';
          ctx.lineWidth = 2;
          for (let i = 0; i <= 4; i++) {
            ctx.beginPath();
            ctx.moveTo((i * w) / 4, 0);
            ctx.lineTo((i * w) / 4, h);
            ctx.moveTo(0, (i * h) / 4);
            ctx.lineTo(w, (i * h) / 4);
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

      // 29) Sleek Curtain-Wall Glass Panel (fine mullions & diagonal sky reflection)
      case 'curtainGlass':
        return buildTex(256, 256, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#2B93C4');
          g.addColorStop(0.42, '#5CC7E8');
          g.addColorStop(0.7, '#99E6FA');
          g.addColorStop(1, '#34A2D1');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.moveTo(0, h * 0.22);
          ctx.lineTo(w * 0.52, 0);
          ctx.lineTo(w * 0.78, 0);
          ctx.lineTo(0, h * 0.54);
          ctx.closePath();
          ctx.fill();
          for (let x = 0; x < w; x += 32) {
            ctx.fillStyle = 'rgba(230, 246, 255, 0.55)';
            ctx.fillRect(x, 0, 2, h);
          }
          for (let y = 0; y < h; y += 32) {
            ctx.fillStyle = 'rgba(15, 58, 86, 0.24)';
            ctx.fillRect(0, y, w, 2.5);
          }
        }, { repeat: true });

      default:
        return null;
    }
  }
}
