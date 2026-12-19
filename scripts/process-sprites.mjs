// 无头 Chromium 2.5D 建筑与 UI 精灵后处理 + 图集打包器：
// 1. 自适应四角采样 #FF00FF 亮品红背景 -> 边界泛洪 + 孔洞扣除 + 2px 紫边溢色净化（去紫边无锯齿）
// 2. 自动搜寻 2x2 象限最稀疏分割缝，绝不裁切超高摩天楼楼尖或宽阔体育馆边缘
// 3. 自动基于底座 12% 像素质心校准等距菱形落点 (anchorX, anchorY)
// 4. 打包输出轻量双端资源：assets/buildings-atlas.png、assets/ui-atlas.png、assets/intro-diorama.jpg、assets/portal-skyline.jpg
// 5. 自动生成 src/sprite-manifest.js 供 H5 与微信小游戏共用
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

const ARTIFACT_DIRS = [
  process.env.SPRITE_RAW_DIR,
  '/root/.gemini/antigravity-cli/brain/097bdc10-2ebe-4bf6-8099-b8c0673a7eb8',
  '/root/.gemini/antigravity-cli/brain/810a3357-8b75-438b-a7a7-e83c1e12a146',
  '/root/.gemini/antigravity-cli/brain/1e13477f-5ae6-4e65-a650-586540949f3c',
  '/root/.gemini/antigravity-cli/brain/3d581171-360e-43b9-97a1-fab042f2ec92',
].filter(Boolean);
const OUT_DIR = resolve('assets');
mkdirSync(OUT_DIR, { recursive: true });

function findChrome() {
  for (const p of [
    process.env.CHROME_PATH,
    '/usr/local/bin/google-chrome',
    '/usr/local/bin/chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean)) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

function findLatestRaw(prefix) {
  // 优先检查 assets/raw/<prefix>.png，其次从多个 artifact 目录找最新匹配文件
  const localRaw = resolve('assets/raw', `${prefix}.png`);
  if (existsSync(localRaw)) return localRaw;
  const found = [];
  for (const dir of ARTIFACT_DIRS) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) {
      if (f.startsWith(prefix) && /\.(png|jpe?g|webp)$/i.test(f)) {
        const full = join(dir, f);
        found.push({ full, mtime: statSync(full).mtimeMs });
      }
    }
  }
  found.sort((a, b) => a.mtime - b.mtime);
  if (!found.length) return null;
  return found[found.length - 1].full;
}

function toDataUrl(filePath) {
  const buf = readFileSync(filePath);
  const ext = filePath.toLowerCase().endsWith('.jpg') || filePath.toLowerCase().endsWith('.jpeg') ? 'image/jpeg' : 'image/png';
  return `data:${ext};base64,${buf.toString('base64')}`;
}

// 2x2 精灵表映射配置：targetW 控制打包后的高清像素宽度（2x Retina 逻辑 64~96px 对应 160~230px）
const BUILDING_SHEETS = [
  {
    prefix: 'sheet_residential',
    items: [
      { key: 'residential_1', qx: 0, qy: 0, maxW: 176, maxH: 180, tileSpan: 1.18 },
      { key: 'residential_2', qx: 1, qy: 0, maxW: 180, maxH: 205, tileSpan: 1.2 },
      { key: 'residential_3', qx: 0, qy: 1, maxW: 188, maxH: 245, tileSpan: 1.24 },
      { key: 'commercial_1', qx: 1, qy: 1, maxW: 176, maxH: 185, tileSpan: 1.18 },
    ],
  },
  {
    prefix: 'sheet_towers',
    items: [
      { key: 'commercial_2', qx: 0, qy: 0, maxW: 184, maxH: 225, tileSpan: 1.22 },
      { key: 'commercial_3', qx: 1, qy: 0, maxW: 215, maxH: 280, tileSpan: 1.36 },
      { key: 'city_hall', qx: 0, qy: 1, maxW: 196, maxH: 215, tileSpan: 1.28 },
      { key: 'tower', qx: 1, qy: 1, maxW: 196, maxH: 265, tileSpan: 1.28 },
    ],
  },
  {
    prefix: 'sheet_utilities',
    items: [
      { key: 'wind_turbine', qx: 0, qy: 0, maxW: 172, maxH: 220, tileSpan: 1.16 },
      { key: 'power_plant', qx: 1, qy: 0, maxW: 196, maxH: 225, tileSpan: 1.28 },
      { key: 'water_tower', qx: 0, qy: 1, maxW: 172, maxH: 220, tileSpan: 1.16 },
      { key: 'water_pump', qx: 1, qy: 1, maxW: 196, maxH: 195, tileSpan: 1.28 },
    ],
  },
  {
    prefix: 'sheet_services',
    items: [
      { key: 'solar_plant', qx: 0, qy: 0, maxW: 180, maxH: 170, tileSpan: 1.2 },
      { key: 'industrial_1', qx: 1, qy: 0, maxW: 186, maxH: 195, tileSpan: 1.24 },
      { key: 'fire_station', qx: 0, qy: 1, maxW: 184, maxH: 195, tileSpan: 1.22 },
      { key: 'police_station', qx: 1, qy: 1, maxW: 184, maxH: 195, tileSpan: 1.22 },
    ],
  },
  {
    prefix: 'sheet_civic2',
    items: [
      { key: 'hospital', qx: 0, qy: 0, maxW: 196, maxH: 215, tileSpan: 1.28 },
      { key: 'school', qx: 1, qy: 0, maxW: 186, maxH: 195, tileSpan: 1.22 },
      { key: 'university', qx: 0, qy: 1, maxW: 204, maxH: 215, tileSpan: 1.32 },
      { key: 'bus_stop', qx: 1, qy: 1, maxW: 176, maxH: 170, tileSpan: 1.16 },
    ],
  },
  {
    prefix: 'sheet_landmarks',
    items: [
      { key: 'park', qx: 0, qy: 0, maxW: 188, maxH: 180, tileSpan: 1.26 },
      { key: 'central_park', qx: 1, qy: 0, maxW: 196, maxH: 190, tileSpan: 1.3 },
      { key: 'plaza', qx: 0, qy: 1, maxW: 192, maxH: 210, tileSpan: 1.26 },
      { key: 'stadium', qx: 1, qy: 1, maxW: 216, maxH: 200, tileSpan: 1.42 },
    ],
  },
  {
    prefix: 'sheet_upgrades',
    items: [
      { key: 'industrial_2', qx: 0, qy: 0, maxW: 190, maxH: 195, tileSpan: 1.26 },
      { key: 'industrial_tech', qx: 1, qy: 0, maxW: 198, maxH: 205, tileSpan: 1.3 },
      { key: 'city_hall_2', qx: 0, qy: 1, maxW: 202, maxH: 220, tileSpan: 1.32 },
      { key: 'city_hall_3', qx: 1, qy: 1, maxW: 212, maxH: 235, tileSpan: 1.36 },
    ],
  },
  {
    prefix: 'sheet_video_pack1',
    items: [
      { key: 'villa', qx: 0, qy: 0, maxW: 184, maxH: 175, tileSpan: 1.22 },
      { key: 'substation', qx: 1, qy: 0, maxW: 188, maxH: 195, tileSpan: 1.24 },
      { key: 'fusion_dome', qx: 0, qy: 1, maxW: 204, maxH: 190, tileSpan: 1.32 },
      { key: 'water_plant', qx: 1, qy: 1, maxW: 204, maxH: 190, tileSpan: 1.32 },
    ],
  },
  {
    prefix: 'sheet_video_pack2',
    items: [
      { key: 'water_park', qx: 0, qy: 0, maxW: 204, maxH: 185, tileSpan: 1.34 },
      { key: 'sports_arena', qx: 1, qy: 0, maxW: 202, maxH: 175, tileSpan: 1.32 },
      { key: 'aquarium', qx: 0, qy: 1, maxW: 204, maxH: 180, tileSpan: 1.32 },
      { key: 'grand_hotel', qx: 1, qy: 1, maxW: 202, maxH: 265, tileSpan: 1.3 },
    ],
  },
];

const UI_SHEETS = [
  {
    prefix: 'sheet_portraits',
    isPortrait: true,
    items: [
      { key: 'adv_secretary', qx: 0, qy: 0, maxW: 176, maxH: 210 },
      { key: 'adv_foreman', qx: 1, qy: 0, maxW: 176, maxH: 210 },
      { key: 'adv_power', qx: 0, qy: 1, maxW: 176, maxH: 210 },
      { key: 'adv_water', qx: 1, qy: 1, maxW: 176, maxH: 210 },
    ],
  },
  {
    prefix: 'sheet_ui_trees',
    items: [
      { key: 'tree_pine', qx: 0, qy: 0, maxW: 140, maxH: 165, tileSpan: 0.9 },
      { key: 'tree_autumn', qx: 1, qy: 0, maxW: 140, maxH: 155, tileSpan: 0.92 },
      { key: 'icon_road', qx: 0, qy: 1, maxW: 128, maxH: 128 },
      { key: 'icon_house', qx: 1, qy: 1, maxW: 128, maxH: 128 },
    ],
  },
];

const browser = await chromium.launch({
  executablePath: findChrome(),
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage();

// 注入浏览器端图像处理核心
await page.setContent('<!doctype html><html><body></body></html>');

async function processSheetGroup(sheets, atlasName, maxAtlasW = 1024) {
  const payload = [];
  for (const sh of sheets) {
    const fp = findLatestRaw(sh.prefix);
    if (!fp) {
      throw new Error(`找不到原始素材：${sh.prefix}（搜索路径 ${ARTIFACT_DIRS.join(', ')}）`);
    }
    payload.push({ ...sh, dataUrl: toDataUrl(fp), filePath: fp });
  }

  const result = await page.evaluate(async ({ sheetsIn, atlasW }) => {
    function loadImg(url) {
      return new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = url;
      });
    }

    function removeMagentaAndExtract(im, items, isPortrait) {
      const W = im.naturalWidth;
      const H = im.naturalHeight;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(im, 0, 0);
      const id = ctx.getImageData(0, 0, W, H);
      const d = id.data;

      // 采样四角估计实际背景品红 RGB
      let sr = 0, sg = 0, sb = 0, sn = 0;
      const corners = [
        [2, 2],
        [W - 10, 2],
        [2, H - 10],
        [W - 10, H - 10],
      ];
      for (const [cx, cy] of corners) {
        for (let dy = 0; dy < 8; dy++) {
          for (let dx = 0; dx < 8; dx++) {
            const p = ((cy + dy) * W + (cx + dx)) * 4;
            sr += d[p];
            sg += d[p + 1];
            sb += d[p + 2];
            sn++;
          }
        }
      }
      const bgR = sr / sn;
      const bgG = sg / sn;
      const bgB = sb / sn;

      const isBgSeed = (p) => {
        const r = d[p], g = d[p + 1], b = d[p + 2];
        const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
        const mDom = Math.min(r, b) - g;
        return (dist < 92 && mDom > 62) || (mDom > 105 && g < 110);
      };

      const isBgWalk = (p) => {
        const r = d[p], g = d[p + 1], b = d[p + 2];
        const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
        const mDom = Math.min(r, b) - g;
        return (dist < 118 && mDom > 45) || (mDom > 88 && g < 125);
      };

      // BFS 从外圈边界 + 极纯内部品红孔洞泛洪抠背
      const bgMask = new Uint8Array(W * H);
      const q = new Int32Array(W * H);
      let qh = 0, qt = 0;

      const push = (idx) => {
        if (!bgMask[idx]) {
          bgMask[idx] = 1;
          q[qt++] = idx;
        }
      };

      for (let x = 0; x < W; x++) {
        if (isBgWalk(x * 4)) push(x);
        const bot = (H - 1) * W + x;
        if (isBgWalk(bot * 4)) push(bot);
      }
      for (let y = 0; y < H; y++) {
        const l = y * W;
        const r = y * W + (W - 1);
        if (isBgWalk(l * 4)) push(l);
        if (isBgWalk(r * 4)) push(r);
      }
      // 同时扣除支架/拱门内部的纯品红孔洞
      for (let i = 0; i < W * H; i++) {
        if (!bgMask[i] && isBgSeed(i * 4)) push(i);
      }

      while (qh < qt) {
        const cur = q[qh++];
        const x = cur % W;
        const y = (cur - x) / W;
        if (x > 0) {
          const n = cur - 1;
          if (!bgMask[n] && isBgWalk(n * 4)) push(n);
        }
        if (x + 1 < W) {
          const n = cur + 1;
          if (!bgMask[n] && isBgWalk(n * 4)) push(n);
        }
        if (y > 0) {
          const n = cur - W;
          if (!bgMask[n] && isBgWalk(n * 4)) push(n);
        }
        if (y + 1 < H) {
          const n = cur + W;
          if (!bgMask[n] && isBgWalk(n * 4)) push(n);
        }
      }

      // 将背景置透明
      for (let i = 0; i < W * H; i++) {
        if (bgMask[i]) d[i * 4 + 3] = 0;
      }

      // 3 像素羽化 + 强力品红溢色/反光净化（彻底消除水罐银面、钢架孔洞与暗发丝上的紫边，同时保护樱花公园粉红花瓣）
      const isSakuraSheet = items.some((it) => it.key === 'park');
      const edgeDist = new Uint8Array(W * H);
      edgeDist.fill(9);
      for (let i = 0; i < W * H; i++) if (bgMask[i]) edgeDist[i] = 0;
      for (let pass = 1; pass <= 4; pass++) {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const i = y * W + x;
            if (edgeDist[i] <= pass) continue;
            if (
              edgeDist[i - 1] === pass - 1 ||
              edgeDist[i + 1] === pass - 1 ||
              edgeDist[i - W] === pass - 1 ||
              edgeDist[i + W] === pass - 1
            ) {
              edgeDist[i] = pass;
            }
          }
        }
      }

      for (let i = 0; i < W * H; i++) {
        if (bgMask[i]) continue;
        const ed = edgeDist[i];
        const p = i * 4;
        let r = d[p], g = d[p + 1], b = d[p + 2];
        const mDom = Math.min(r, b) - g;
        const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
        const x = i % W;
        const y = (i - x) / W;
        const inSakuraQuad = isSakuraSheet && x < W * 0.5 && y < H * 0.5;
        const isMagentaHue = r > g + 16 && b > g + 16 && Math.abs(r - b) < 62;

        if (ed <= 3) {
          if (mDom > 16 && (!inSakuraQuad || mDom > 42)) {
            const spill = Math.min(mDom, 150);
            r = Math.max(0, Math.round(r - spill * 0.88));
            b = Math.max(0, Math.round(b - spill * 0.88));
            d[p] = r;
            d[p + 2] = b;
            if (ed === 1 && dist < 190) {
              const keep = Math.max(0, Math.min(1, (dist - 102) / 88));
              d[p + 3] = Math.round(d[p + 3] * keep);
            } else if (ed === 2 && dist < 155) {
              d[p + 3] = Math.round(d[p + 3] * 0.65);
            }
          }
        } else if (!inSakuraQuad && isMagentaHue && mDom > 20) {
          // 净化银色水罐反光、阴影和钢架内部的品红反射溢色（转为自然冷灰）
          const spill = Math.min(mDom, 140);
          d[p] = Math.max(0, Math.round(r - spill * 0.85));
          d[p + 2] = Math.max(0, Math.round(b - spill * 0.82));
        } else if (mDom > 82 && g < 90 && dist < 120) {
          d[p + 3] = 0;
        }
      }

      ctx.putImageData(id, 0, 0);

      // 自动寻找中间最稀疏的水平与垂直分割缝（40%~60% 区间）
      const xLo = Math.floor(W * 0.4), xHi = Math.floor(W * 0.6);
      let splitX = Math.floor(W * 0.5), bestX = Infinity;
      for (let x = xLo; x <= xHi; x++) {
        let cnt = 0;
        for (let y = 0; y < H; y += 2) {
          if (d[(y * W + x) * 4 + 3] > 28) cnt++;
        }
        if (cnt < bestX) {
          bestX = cnt;
          splitX = x;
        }
      }
      const yLo = Math.floor(H * 0.4), yHi = Math.floor(H * 0.6);
      let splitY = Math.floor(H * 0.5), bestY = Infinity;
      for (let y = yLo; y <= yHi; y++) {
        let cnt = 0;
        for (let x = 0; x < W; x += 2) {
          if (d[(y * W + x) * 4 + 3] > 28) cnt++;
        }
        if (cnt < bestY) {
          bestY = cnt;
          splitY = y;
        }
      }

      const outSprites = [];
      for (const it of items) {
        const rx0 = it.qx === 0 ? 0 : splitX;
        const rx1 = it.qx === 0 ? splitX : W;
        const ry0 = it.qy === 0 ? 0 : splitY;
        const ry1 = it.qy === 0 ? splitY : H;

        // 紧致边界框裁剪（过滤极小噪点：行列像素数 >= 3）
        let minX = rx1, maxX = rx0, minY = ry1, maxY = ry0;
        for (let y = ry0; y < ry1; y++) {
          let rowCnt = 0;
          for (let x = rx0; x < rx1; x++) {
            if (d[(y * W + x) * 4 + 3] > 32) rowCnt++;
          }
          if (rowCnt >= 3) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
        for (let x = rx0; x < rx1; x++) {
          let colCnt = 0;
          for (let y = Math.max(ry0, minY); y <= Math.min(ry1 - 1, maxY); y++) {
            if (d[(y * W + x) * 4 + 3] > 32) colCnt++;
          }
          if (colCnt >= 3) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
        }
        if (maxX <= minX || maxY <= minY) {
          minX = rx0; maxX = rx1 - 1; minY = ry0; maxY = ry1 - 1;
        }
        const pad = 5;
        minX = Math.max(rx0, minX - pad);
        minY = Math.max(ry0, minY - pad);
        maxX = Math.min(rx1 - 1, maxX + pad);
        maxY = Math.min(ry1 - 1, maxY + pad);

        const sw = maxX - minX + 1;
        const sh = maxY - minY + 1;

        // 基于底座 14% 像素质心计算水平锚点 anchorX（保证等距基座严丝合缝）
        let bxSum = 0, bxCnt = 0;
        const baseTop = Math.max(minY, maxY - Math.max(6, Math.round(sh * 0.14)));
        for (let y = baseTop; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            if (d[(y * W + x) * 4 + 3] > 40) {
              bxSum += x - minX;
              bxCnt++;
            }
          }
        }
        const rawAnchorX = bxCnt > 0 ? bxSum / bxCnt / sw : 0.5;
        const anchorX = Math.max(0.38, Math.min(0.62, Number(rawAnchorX.toFixed(3))));
        const anchorY = isPortrait ? 1.0 : 0.96;

        // 按 maxW / maxH 等比缩放至高清 2x 尺寸
        const scale = Math.min(1, it.maxW / sw, it.maxH / sh);
        const tw = Math.max(16, Math.round(sw * scale));
        const th = Math.max(16, Math.round(sh * scale));

        const sc = document.createElement('canvas');
        sc.width = tw;
        sc.height = th;
        const sctx = sc.getContext('2d');
        sctx.imageSmoothingEnabled = true;
        sctx.imageSmoothingQuality = 'high';
        sctx.drawImage(c, minX, minY, sw, sh, 0, 0, tw, th);

        outSprites.push({
          key: it.key,
          canvas: sc,
          w: tw,
          h: th,
          anchorX,
          anchorY,
          tileSpan: it.tileSpan || 1.2,
        });
      }
      return outSprites;
    }

    const allSprites = [];
    for (const sh of sheetsIn) {
      const im = await loadImg(sh.dataUrl);
      const list = removeMagentaAndExtract(im, sh.items, !!sh.isPortrait);
      allSprites.push(...list);
    }

    // 按高度降序货架装箱（Shelf Packing）生成紧凑图集
    allSprites.sort((a, b) => b.h - a.h);
    const pad = 4;
    let curX = pad, curY = pad, rowH = 0;
    const placed = [];
    for (const sp of allSprites) {
      if (curX + sp.w + pad > atlasW) {
        curX = pad;
        curY += rowH + pad;
        rowH = 0;
      }
      placed.push({ ...sp, x: curX, y: curY });
      curX += sp.w + pad;
      if (sp.h > rowH) rowH = sp.h;
    }
    const atlasH = curY + rowH + pad;

    const atlas = document.createElement('canvas');
    atlas.width = atlasW;
    atlas.height = atlasH;
    const actx = atlas.getContext('2d');
    const entries = {};
    for (const p of placed) {
      actx.drawImage(p.canvas, p.x, p.y);
      entries[p.key] = {
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        anchorX: p.anchorX,
        anchorY: p.anchorY,
        tileSpan: p.tileSpan,
      };
    }

    return {
      width: atlasW,
      height: atlasH,
      dataUrl: atlas.toDataURL('image/png'),
      entries,
    };
  }, { sheetsIn: payload, atlasW: maxAtlasW });

  const b64 = result.dataUrl.replace(/^data:image\/png;base64,/, '');
  const outPath = join(OUT_DIR, atlasName);
  writeFileSync(outPath, Buffer.from(b64, 'base64'));
  const kb = (Buffer.byteLength(b64, 'base64') / 1024).toFixed(1);
  console.log(`已生成图集 ${atlasName} (${result.width}x${result.height}, ${kb} KB, ${Object.keys(result.entries).length} 精灵)`);
  return result.entries;
}

async function processIllustration(prefix, outName, maxW, maxH, quality = 0.86) {
  const fp = findLatestRaw(prefix);
  if (!fp) throw new Error(`找不到插画素材：${prefix}`);
  const dataUrl = toDataUrl(fp);
  const res = await page.evaluate(
    async ({ url, mw, mh, q }) => {
      const im = await new Promise((r, j) => {
        const i = new Image();
        i.onload = () => r(i);
        i.onerror = j;
        i.src = url;
      });
      const sc = Math.min(1, mw / im.naturalWidth, mh / im.naturalHeight);
      const w = Math.round(im.naturalWidth * sc);
      const h = Math.round(im.naturalHeight * sc);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(im, 0, 0, w, h);
      return { w, h, dataUrl: c.toDataURL('image/jpeg', q) };
    },
    { url: dataUrl, mw: maxW, mh: maxH, q: quality }
  );
  const b64 = res.dataUrl.replace(/^data:image\/jpeg;base64,/, '');
  const outPath = join(OUT_DIR, outName);
  writeFileSync(outPath, Buffer.from(b64, 'base64'));
  const kb = (Buffer.byteLength(b64, 'base64') / 1024).toFixed(1);
  console.log(`已优化插画 ${outName} (${res.w}x${res.h}, ${kb} KB)`);
  return { w: res.w, h: res.h };
}

try {
  const bEntries = await processSheetGroup(BUILDING_SHEETS, 'buildings-atlas.png', 1120);
  const uEntries = await processSheetGroup(UI_SHEETS, 'ui-atlas.png', 768);
  const introMeta = await processIllustration('intro_diorama', 'intro-diorama.jpg', 640, 420, 0.86);
  const portalMeta = await processIllustration('portal_skyline', 'portal-skyline.jpg', 520, 520, 0.88);

  const manifest = {
    sheets: {
      buildings: 'assets/buildings-atlas.png',
      ui: 'assets/ui-atlas.png',
      intro: 'assets/intro-diorama.jpg',
      portal: 'assets/portal-skyline.jpg',
    },
    illustrations: {
      intro: introMeta,
      portal: portalMeta,
    },
    sprites: {},
  };
  for (const [k, v] of Object.entries(bEntries)) {
    manifest.sprites[k] = { sheet: 'buildings', ...v };
  }
  for (const [k, v] of Object.entries(uEntries)) {
    manifest.sprites[k] = { sheet: 'ui', ...v };
  }

  const code = `// 自动生成的 2.5D 建筑与 UI 图集清单（由 scripts/process-sprites.mjs 生成）\nexport const SPRITE_MANIFEST = ${JSON.stringify(manifest, null, 2)};\n`;
  writeFileSync(resolve('src/sprite-manifest.js'), code);
  console.log(`已更新 src/sprite-manifest.js（共 ${Object.keys(manifest.sprites).length} 项精灵）`);
} finally {
  await browser.close();
}
