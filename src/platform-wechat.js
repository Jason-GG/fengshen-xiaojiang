// 微信小游戏平台适配层（支持横屏宽屏/竖屏自适应逻辑画布、wx Canvas、触控、窗口缩放、Storage 存档、WebAudio 与分享菜单）
import { LOGICAL_W, SAVE_KEY } from './config.js';

function computeWxLogicalSize(cssW, cssH, forceMode = 'auto') {
  const safeW = Math.max(1, cssW);
  const safeH = Math.max(1, cssH);
  const aspect = safeW / safeH;
  const isLandscape = forceMode === 'landscape' ? true : forceMode === 'portrait' ? false : aspect > 1.05;
  if (isLandscape) {
    const rawW = 600 * aspect;
    if (rawW > 1280) return { W: 1280, H: Math.max(460, 1280 / aspect), isLandscape: true };
    if (rawW < 820) return { W: 820, H: Math.max(480, 820 / aspect), isLandscape: true };
    return { W: rawW, H: 600, isLandscape: true };
  }
  return { W: LOGICAL_W, H: Math.max(640, (LOGICAL_W * safeH) / safeW), isLandscape: false };
}

export function createPlatform() {
  const win = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
  let cssW = win.windowWidth;
  let cssH = win.windowHeight;
  const dpr = Math.min(win.pixelRatio || 2, 3);
  const canvas = wx.createCanvas();
  let viewMode = 'auto';
  let logicalW = LOGICAL_W;
  let logicalH = 844;
  let isLandscape = false;
  let pointerCb = null;
  let pinchCb = null;
  let lastPinchDist = 0;
  const resizeCbs = [];

  const syncMetrics = () => {
    const sz = computeWxLogicalSize(cssW, cssH, viewMode);
    logicalW = sz.W;
    logicalH = sz.H;
    isLandscape = sz.isLandscape;
  };
  syncMetrics();

  const toLogical = (touch) => [
    (touch.clientX * logicalW) / Math.max(1, cssW),
    (touch.clientY * logicalH) / Math.max(1, cssH),
  ];

  wx.onTouchStart((e) => {
    if (e.touches && e.touches.length >= 2) {
      const a = toLogical(e.touches[0]);
      const b = toLogical(e.touches[1]);
      lastPinchDist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      return;
    }
    const t = e.touches && e.touches[0];
    if (!t) return;
    const [x, y] = toLogical(t);
    if (pointerCb) pointerCb('down', x, y);
  });
  wx.onTouchMove((e) => {
    if (e.touches && e.touches.length >= 2) {
      const a = toLogical(e.touches[0]);
      const b = toLogical(e.touches[1]);
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (lastPinchDist > 8 && d > 8 && pinchCb) pinchCb(d / lastPinchDist);
      lastPinchDist = d;
      return;
    }
    const t = e.touches && e.touches[0];
    if (!t) return;
    const [x, y] = toLogical(t);
    if (pointerCb) pointerCb('move', x, y);
  });
  const end = (e) => {
    if (!e.touches || e.touches.length < 2) lastPinchDist = 0;
    const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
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
      syncMetrics();
      for (const cb of resizeCbs) cb();
    });
  }

  try {
    if (typeof wx.showShareMenu === 'function') {
      wx.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
    }
    if (typeof wx.onShareAppMessage === 'function') {
      wx.onShareAppMessage(() => ({
        title: '理想之城 POCKET MAYOR · 亲手建造你的梦想大都会！',
        query: '',
      }));
    }
  } catch (e) {
    /* ignore */
  }

  return {
    env: 'wechat',
    canvas,
    prepare() {
      syncMetrics();
      const bw = Math.round(cssW * dpr);
      const bh = Math.round(cssH * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      return {
        ctx: canvas.getContext('2d'),
        W: logicalW,
        H: logicalH,
        isLandscape,
        bw,
        bh,
      };
    },
    setViewMode(mode) {
      viewMode = mode === 'landscape' || mode === 'portrait' ? mode : 'auto';
      syncMetrics();
      for (const cb of resizeCbs) cb();
    },
    getViewMode() {
      return viewMode;
    },
    onPointer(cb) {
      pointerCb = cb;
    },
    onPinch(cb) {
      pinchCb = cb;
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
    createImage() {
      try {
        if (typeof wx.createImage === 'function') return wx.createImage();
      } catch (e) {
        /* ignore */
      }
      return null;
    },
    createAudioContext() {
      try {
        if (typeof wx.createWebAudioContext === 'function') return wx.createWebAudioContext();
      } catch (e) {
        /* ignore */
      }
      return null;
    },
  };
}
