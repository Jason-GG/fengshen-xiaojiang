// H5 浏览器平台适配层（高分屏 DPR 缩放、Pointer Events 悬停/拖拽、滚轮缩放、localStorage 存档与 WebAudio）
import { LOGICAL_W, SAVE_KEY } from './config.js';

export function createPlatform(canvas) {
  let cssW = 1;
  let cssH = 1;
  let dpr = 1;
  let pointerCb = null;
  let wheelCb = null;
  let pinchCb = null;
  const activeTouches = new Map();
  let lastPinchDist = 0;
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
    const k = LOGICAL_W / Math.max(1, r.width);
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
      if (e.pointerType === 'touch') {
        activeTouches.set(e.pointerId, [x, y]);
        if (activeTouches.size === 2) {
          const pts = Array.from(activeTouches.values());
          lastPinchDist = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
          return;
        }
      }
      if (pointerCb) pointerCb('down', x, y);
    },
    { passive: false }
  );

  canvas.addEventListener(
    'pointermove',
    (e) => {
      const [x, y] = getLogical(e.clientX, e.clientY);
      if (e.pointerType === 'touch' && activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, [x, y]);
        if (activeTouches.size === 2) {
          e.preventDefault();
          const pts = Array.from(activeTouches.values());
          const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
          if (lastPinchDist > 8 && d > 8 && pinchCb) pinchCb(d / lastPinchDist);
          lastPinchDist = d;
          return;
        }
      }
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        if (pointerCb) pointerCb('hover', x, y);
        return;
      }
      e.preventDefault();
      if (pointerCb) pointerCb('move', x, y);
    },
    { passive: false }
  );

  const end = (e) => {
    if (e.pointerType === 'touch') {
      activeTouches.delete(e.pointerId);
      if (activeTouches.size < 2) lastPinchDist = 0;
    }
    const [x, y] = getLogical(e.clientX, e.clientY);
    if (pointerCb) pointerCb('up', x, y);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (wheelCb) wheelCb(e.deltaY);
    },
    { passive: false }
  );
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
        H: (LOGICAL_W * cssH) / cssW,
        bw: canvas.width,
        bh: canvas.height,
      };
    },
    onPointer(cb) {
      pointerCb = cb;
    },
    onWheel(cb) {
      wheelCb = cb;
    },
    onPinch(cb) {
      pinchCb = cb;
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
    createImage() {
      return typeof Image !== 'undefined' ? new Image() : null;
    },
    createAudioContext() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        return AC ? new AC() : null;
      } catch (e) {
        return null;
      }
    },
  };
}
