// 微信小游戏平台适配层（wx Canvas、触控、窗口缩放、Storage 存档、WebAudio 与分享菜单）
import { LOGICAL_W, SAVE_KEY } from './config.js';

export function createPlatform() {
  const win = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
  let cssW = win.windowWidth;
  let cssH = win.windowHeight;
  const dpr = Math.min(win.pixelRatio || 2, 3);
  const canvas = wx.createCanvas();
  let pointerCb = null;
  let pinchCb = null;
  let lastPinchDist = 0;
  const resizeCbs = [];

  const toLogical = (touch) => [(touch.clientX * LOGICAL_W) / cssW, (touch.clientY * LOGICAL_W) / cssW];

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
      const bw = Math.round(cssW * dpr);
      const bh = Math.round(cssH * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      return {
        ctx: canvas.getContext('2d'),
        H: (LOGICAL_W * cssH) / cssW,
        bw,
        bh,
      };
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
