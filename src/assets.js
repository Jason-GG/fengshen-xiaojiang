// 双端精灵图集与插画加载器（同时支持 H5 Image 与微信小游戏 wx.createImage，无头模拟环境安全降级）
import { SPRITE_MANIFEST } from './sprite-manifest.js';

export class AssetStore {
  constructor(platform) {
    this.platform = platform;
    this.images = {};
    this.ready = {};
    this.tintedSheets = {};
    this.loadedCount = 0;
    this.totalCount = Object.keys(SPRITE_MANIFEST.sheets).length;
  }

  loadAll() {
    for (const [key, relPath] of Object.entries(SPRITE_MANIFEST.sheets)) {
      this._loadOne(key, relPath);
    }
  }

  _loadOne(key, relPath) {
    try {
      let img = null;
      if (this.platform && typeof this.platform.createImage === 'function') {
        img = this.platform.createImage();
      } else if (typeof wx !== 'undefined' && typeof wx.createImage === 'function') {
        img = wx.createImage();
      } else if (typeof Image !== 'undefined') {
        img = new Image();
      }
      if (!img) return;
      this.images[key] = img;
      img.onload = () => {
        this.ready[key] = true;
        this.loadedCount += 1;
      };
      img.onerror = () => {
        this.ready[key] = false;
      };
      img.src = `./${relPath}`;
    } catch (e) {
      this.ready[key] = false;
    }
  }

  getSheet(key) {
    return this.ready[key] ? this.images[key] : null;
  }

  // 为暮光/夜景一次性预生成剪影着色离屏图集（彻底杜绝主画布 source-atop 矩形暗块伪影！）
  getTintedSheet(key, tintColor = '#0C1A38') {
    const cacheKey = `${key}:${tintColor}`;
    if (cacheKey in this.tintedSheets) return this.tintedSheets[cacheKey];
    const img = this.getSheet(key);
    if (!img) return null;
    try {
      const w = img.naturalWidth || img.width || 0;
      const h = img.naturalHeight || img.height || 0;
      if (!w || !h) return null;
      let c = null;
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        c = document.createElement('canvas');
      } else if (typeof wx !== 'undefined' && typeof wx.createOffscreenCanvas === 'function') {
        try {
          c = wx.createOffscreenCanvas({ type: '2d', width: w, height: h });
        } catch (e) {
          c = null;
        }
      }
      if (!c && typeof wx !== 'undefined' && typeof wx.createCanvas === 'function') {
        c = wx.createCanvas();
      }
      if (!c) {
        this.tintedSheets[cacheKey] = null;
        return null;
      }
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      if (!g) return null;
      g.clearRect(0, 0, w, h);
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = tintColor;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
      this.tintedSheets[cacheKey] = c;
      return c;
    } catch (e) {
      this.tintedSheets[cacheKey] = null;
      return null;
    }
  }

  getSprite(spriteKey) {
    const meta = SPRITE_MANIFEST.sprites[spriteKey];
    if (!meta) return null;
    const img = this.getSheet(meta.sheet);
    if (!img) return null;
    return { img, ...meta };
  }

  isAllReady() {
    return this.loadedCount >= this.totalCount;
  }
}

// 根据建筑 id / level / cleanTech 映射最优高清 2.5D 精灵键名（28 枚独立精灵，实现 22 类设施及全部升级形态零复用！）
export function resolveBuildingSpriteKey(b) {
  if (!b) return null;
  const id = b.id;
  const lv = b.level || 1;
  if (id === 'residential') return lv >= 3 ? 'residential_3' : lv === 2 ? 'residential_2' : 'residential_1';
  if (id === 'commercial') return lv >= 3 ? 'commercial_3' : lv === 2 ? 'commercial_2' : 'commercial_1';
  if (id === 'industrial') {
    if (b.cleanTech || lv >= 3) return SPRITE_MANIFEST.sprites.industrial_tech ? 'industrial_tech' : 'industrial_1';
    if (lv === 2) return SPRITE_MANIFEST.sprites.industrial_2 ? 'industrial_2' : 'industrial_1';
    return 'industrial_1';
  }
  if (id === 'city_hall') {
    if (lv >= 3 && SPRITE_MANIFEST.sprites.city_hall_3) return 'city_hall_3';
    if (lv === 2 && SPRITE_MANIFEST.sprites.city_hall_2) return 'city_hall_2';
    return 'city_hall';
  }
  if (id === 'city_wall') {
    const m = b.wallMask || 0;
    const hasNS = (m & (1 | 4)) !== 0;
    const hasEW = (m & (2 | 8)) !== 0;
    if (hasNS && !hasEW && SPRITE_MANIFEST.sprites.city_wall_ns) return 'city_wall_ns';
    if (hasEW && !hasNS && SPRITE_MANIFEST.sprites.city_wall_ew) return 'city_wall_ew';
    return SPRITE_MANIFEST.sprites.city_wall ? 'city_wall' : null;
  }
  if (SPRITE_MANIFEST.sprites[id]) return id;
  return null;
}
