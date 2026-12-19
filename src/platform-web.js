// 浏览器（H5）平台适配层（含模拟激励广告、沙箱内购结算与 Web 分享裂变适配）
import { SAVE_KEY } from './config.js';
import { MONETIZATION_CONFIG, IAP_SKU_MAP } from './monetization.js';

export function createPlatform(canvas) {
  let cssW = 1;
  let cssH = 1;
  let dpr = 1;
  let pointerCb = null;
  const resizeCbs = [];

  const measure = () => {
    const r = canvas.getBoundingClientRect();
    cssW = Math.max(1, r.width);
    cssH = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  };
  measure();

  const getLogical = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    const k = 480 / Math.max(1, r.width);
    return [(clientX - r.left) * k, (clientY - r.top) * k];
  };

  canvas.addEventListener(
    'pointerdown',
    (e) => {
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        /* ignore */
      }
      const [x, y] = getLogical(e.clientX, e.clientY);
      if (pointerCb) pointerCb('down', x, y);
    },
    { passive: false }
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse' && e.buttons === 0) return;
      e.preventDefault();
      const [x, y] = getLogical(e.clientX, e.clientY);
      if (pointerCb) pointerCb('move', x, y);
    },
    { passive: false }
  );
  const end = (e) => {
    const [x, y] = getLogical(e.clientX, e.clientY);
    if (pointerCb) pointerCb('up', x, y);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('dragstart', (e) => e.preventDefault());

  const notifyResize = () => {
    measure();
    for (const cb of resizeCbs) cb();
  };
  window.addEventListener('resize', notifyResize);
  window.addEventListener('orientationchange', () => setTimeout(notifyResize, 120));
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => notifyResize()).observe(canvas);
  }

  return {
    env: 'web',
    canvas,
    prepare() {
      measure();
      const bw = Math.round(cssW * dpr);
      const bh = Math.round(cssH * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      return {
        ctx: canvas.getContext('2d'),
        H: (480 * cssH) / cssW,
        bw: canvas.width,
        bh: canvas.height,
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
        return localStorage.getItem(SAVE_KEY);
      } catch (e) {
        return null;
      }
    },
    saveSave(data) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      } catch (e) {
        /* ignore */
      }
    },
    createAudioContext() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        return AC ? new AC() : null;
      } catch (e) {
        return null;
      }
    },
    hasNativeRewardedAd() {
      return false;
    },
    showRewardedAd(placementId) {
      return Promise.resolve({ completed: false, mode: 'simulate', placementId });
    },
    showInterstitialAd() {
      return Promise.resolve({ shown: false, mode: 'web' });
    },
    purchaseProduct(skuId) {
      const sku = IAP_SKU_MAP[skuId];
      if (!sku) return Promise.resolve({ ok: false, reason: '未知商品' });
      if (MONETIZATION_CONFIG.h5PaymentWebhookUrl) {
        return fetch(MONETIZATION_CONFIG.h5PaymentWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ skuId, priceFen: sku.priceFen }),
        })
          .then((r) => r.json())
          .then((data) => ({ ok: Boolean(data && data.paid), mode: 'h5_webhook', sku }))
          .catch(() => ({ ok: false, mode: 'sandbox', sku }));
      }
      return Promise.resolve({ ok: false, mode: 'sandbox', sku });
    },
    shareApp(customTitle) {
      const list = MONETIZATION_CONFIG.shareTemplates;
      const pick = list[Math.floor(Math.random() * list.length)] || { title: '封神小将 · 水墨封神自走棋' };
      const title = customTitle || pick.title;
      try {
        if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(`${title} ${window.location.href}`).catch(() => {});
        }
      } catch (e) {
        /* ignore */
      }
      return Promise.resolve({ ok: true, mode: 'web_clipboard', title });
    },
  };
}
