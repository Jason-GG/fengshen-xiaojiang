// 双端精灵图集与插画加载器（同时支持 H5 Image 与微信小游戏 wx.createImage，无头模拟环境安全降级）
import { SPRITE_MANIFEST } from './sprite-manifest.js';

export class AssetStore {
  constructor(platform) {
    this.platform = platform;
    this.images = {};
    this.ready = {};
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

// 根据建筑 id / level / cleanTech 映射最优高清 2.5D 精灵键名
export function resolveBuildingSpriteKey(b) {
  if (!b) return null;
  const id = b.id;
  const lv = b.level || 1;
  if (id === 'residential') return lv >= 3 ? 'residential_3' : lv === 2 ? 'residential_2' : 'residential_1';
  if (id === 'commercial') return lv >= 3 ? 'commercial_3' : lv === 2 ? 'commercial_2' : 'commercial_1';
  if (id === 'industrial') return b.cleanTech || lv >= 3 ? 'university' : 'industrial_1';
  if (SPRITE_MANIFEST.sprites[id]) return id;
  return null;
}
