// 微信小游戏平台适配层（含微信流量主激励视频/插屏广告、米大师虚拟支付与微信分享裂变接口）
import { SAVE_KEY } from './config.js';
import { MONETIZATION_CONFIG, IAP_SKU_MAP } from './monetization.js';

export function createPlatform() {
  const win =
    typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
  let cssW = win.windowWidth;
  let cssH = win.windowHeight;
  const dpr = Math.min(win.pixelRatio || 2, 3);
  const canvas = wx.createCanvas();
  let pointerCb = null;
  const resizeCbs = [];

  const toLogical = (touch) => [(touch.clientX * 480) / cssW, (touch.clientY * 480) / cssW];

  wx.onTouchStart((e) => {
    const t = e.touches && e.touches[0];
    if (!t) return;
    const [x, y] = toLogical(t);
    if (pointerCb) pointerCb('down', x, y);
  });
  wx.onTouchMove((e) => {
    const t = e.touches && e.touches[0];
    if (!t) return;
    const [x, y] = toLogical(t);
    if (pointerCb) pointerCb('move', x, y);
  });
  const end = (e) => {
    const t =
      (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
    if (!t) return;
    const [x, y] = toLogical(t);
    if (pointerCb) pointerCb('up', x, y);
  };
  wx.onTouchEnd(end);
  wx.onTouchCancel(end);

  if (typeof wx.onWindowResize === 'function') {
    wx.onWindowResize((res) => {
      if (res && res.windowWidth) cssW = res.windowWidth;
      if (res && res.windowHeight) cssH = res.windowHeight;
      for (const cb of resizeCbs) cb();
    });
  }

  // 开启微信右上角转发分享菜单（免费裂变拉新）
  try {
    if (typeof wx.showShareMenu === 'function') {
      wx.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
    }
    if (typeof wx.onShareAppMessage === 'function') {
      wx.onShareAppMessage(() => {
        const list = MONETIZATION_CONFIG.shareTemplates;
        const pick = list[Math.floor(Math.random() * list.length)] || { title: '封神小将 · 封神演阵自走棋' };
        return { title: pick.title, query: pick.query || '' };
      });
    }
  } catch (e) {
    /* ignore */
  }

  let rewardedAdInstance = null;
  let interstitialAdInstance = null;

  return {
    env: 'wechat',
    canvas,
    prepare() {
      const bw = Math.round(cssW * dpr);
      const bh = Math.round(cssH * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      return {
        ctx: canvas.getContext('2d'),
        H: (480 * cssH) / cssW,
        bw,
        bh,
      };
    },
    onPointer(cb) {
      pointerCb = cb;
    },
    onResize(cb) {
      resizeCbs.push(cb);
    },
    loadSave() {
      try {
        return wx.getStorageSync(SAVE_KEY) || null;
      } catch (e) {
        return null;
      }
    },
    saveSave(data) {
      try {
        wx.setStorageSync(SAVE_KEY, JSON.stringify(data));
      } catch (e) {
        /* ignore */
      }
    },
    createAudioContext() {
      try {
        if (typeof wx.createWebAudioContext === 'function') return wx.createWebAudioContext();
      } catch (e) {
        /* ignore */
      }
      return null;
    },

    // 是否已配置真实微信激励视频广告位 ID
    hasNativeRewardedAd() {
      return Boolean(
        MONETIZATION_CONFIG.wechatAdUnits.rewardedVideo &&
          typeof wx.createRewardedVideoAd === 'function'
      );
    },

    // 播放微信流量主激励视频广告（返回 Promise<{ completed: boolean, mode: 'wechat'|'fallback' }>）
    showRewardedAd(placementId) {
      const adUnitId = MONETIZATION_CONFIG.wechatAdUnits.rewardedVideo;
      if (!adUnitId || typeof wx.createRewardedVideoAd !== 'function') {
        return Promise.resolve({ completed: false, mode: 'simulate', placementId });
      }
      return new Promise((resolve) => {
        try {
          if (!rewardedAdInstance) {
            rewardedAdInstance = wx.createRewardedVideoAd({ adUnitId });
          }
          const onClose = (res) => {
            rewardedAdInstance.offClose(onClose);
            rewardedAdInstance.offError(onError);
            const completed = !res || res.isEnded !== false;
            resolve({ completed, mode: 'wechat', placementId });
          };
          const onError = () => {
            rewardedAdInstance.offClose(onClose);
            rewardedAdInstance.offError(onError);
            resolve({ completed: false, mode: 'simulate', placementId });
          };
          rewardedAdInstance.onClose(onClose);
          rewardedAdInstance.onError(onError);
          rewardedAdInstance
            .show()
            .catch(() => rewardedAdInstance.load().then(() => rewardedAdInstance.show()))
            .catch(() => onError());
        } catch (e) {
          resolve({ completed: false, mode: 'simulate', placementId });
        }
      });
    },

    // 展示微信流量主插屏广告
    showInterstitialAd() {
      const adUnitId = MONETIZATION_CONFIG.wechatAdUnits.interstitial;
      if (!adUnitId || typeof wx.createInterstitialAd !== 'function') {
        return Promise.resolve({ shown: false, mode: 'disabled' });
      }
      try {
        if (!interstitialAdInstance) {
          interstitialAdInstance = wx.createInterstitialAd({ adUnitId });
        }
        return interstitialAdInstance
          .show()
          .then(() => ({ shown: true, mode: 'wechat' }))
          .catch(() => ({ shown: false, mode: 'error' }));
      } catch (e) {
        return Promise.resolve({ shown: false, mode: 'error' });
      }
    },

    // 微信米大师虚拟支付（已填 offerId 时唤起原生支付，否则返回 sandbox 供游戏内演示弹层处理）
    purchaseProduct(skuId) {
      const sku = IAP_SKU_MAP[skuId];
      if (!sku) return Promise.resolve({ ok: false, reason: '未知商品' });
      const { offerId, env, mode, currencyType } = MONETIZATION_CONFIG.wechatMidas;
      if (!offerId || typeof wx.requestMidasPayment !== 'function') {
        return Promise.resolve({ ok: false, mode: 'sandbox', sku });
      }
      return new Promise((resolve) => {
        try {
          wx.requestMidasPayment({
            mode: mode || 'game',
            env: env || 0,
            offerId,
            currencyType: currencyType || 'CNY',
            platform: 'android',
            buyQuantity: Math.max(1, sku.priceYuan * 10),
            zoneId: '1',
            success: () => resolve({ ok: true, mode: 'wechat_midas', sku }),
            fail: (err) => resolve({ ok: false, mode: 'wechat_midas', reason: (err && err.errMsg) || '支付取消' }),
          });
        } catch (e) {
          resolve({ ok: false, mode: 'sandbox', sku });
        }
      });
    },

    // 微信分享裂变
    shareApp(customTitle) {
      const list = MONETIZATION_CONFIG.shareTemplates;
      const pick = list[Math.floor(Math.random() * list.length)] || { title: '封神小将 · 水墨封神自走棋' };
      const title = customTitle || pick.title;
      try {
        if (typeof wx.shareAppMessage === 'function') {
          wx.shareAppMessage({ title, query: pick.query || '' });
          return Promise.resolve({ ok: true, mode: 'wechat', title });
        }
      } catch (e) {
        /* ignore */
      }
      return Promise.resolve({ ok: true, mode: 'fallback', title });
    },
  };
}
