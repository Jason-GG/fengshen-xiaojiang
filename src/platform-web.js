// H5 浏览器平台适配层（响应式横屏/竖屏逻辑画布、高分屏 DPR 缩放、Pointer Events、滚轮/双指缩放、localStorage 与 WebAudio）
import { LOGICAL_W, SAVE_KEY } from './config.js';

export function computeLogicalSize(cssW, cssH, forceMode = 'auto') {
  const safeW = Math.max(1, cssW);
  const safeH = Math.max(1, cssH);
  const aspect = safeW / safeH;
  const isLandscape = forceMode === 'landscape' ? true : forceMode === 'portrait' ? false : aspect > 1.05;

  if (isLandscape) {
    // 宽屏横屏基准：目标逻辑高度 600，宽度自适应 820..1280，并严格保持与视口等比零拉伸
    const rawW = 600 * aspect;
    if (rawW > 1280) {
      return { W: 1280, H: Math.max(460, 1280 / aspect), isLandscape: true };
    }
    if (rawW < 820) {
      return { W: 820, H: Math.max(480, 820 / aspect), isLandscape: true };
    }
    return { W: rawW, H: 600, isLandscape: true };
  }
  // 移动端竖屏基准：固定逻辑宽度 480，动态高度
  return { W: LOGICAL_W, H: Math.max(640, (LOGICAL_W * safeH) / safeW), isLandscape: false };
}

export function createPlatform(canvas, glCanvas = null) {
  let cssW = 1;
  let cssH = 1;
  let dpr = 1;
  let viewMode = 'auto'; // 'auto' | 'landscape' | 'portrait'
  let logicalW = LOGICAL_W;
  let logicalH = 844;
  let isLandscape = false;
  let pointerCb = null;
  let wheelCb = null;
  let pinchCb = null;
  let orbitCb = null;
  let orbiting = false;
  let orbitLastX = 0;
  let orbitLastY = 0;
  const activeTouches = new Map();
  let lastPinchDist = 0;
  let lastPinchAngle = 0;
  const resizeCbs = [];

  const measure = () => {
    const r = canvas.getBoundingClientRect();
    cssW = Math.max(1, r.width);
    cssH = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const sz = computeLogicalSize(cssW, cssH, viewMode === 'auto' ? 'auto' : viewMode);
    logicalW = sz.W;
    logicalH = sz.H;
    isLandscape = sz.isLandscape;
  };
  measure();

  const getLogical = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, r.width);
    const h = Math.max(1, r.height);
    return [((clientX - r.left) * logicalW) / w, ((clientY - r.top) * logicalH) / h];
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
      // Right-click / Middle-click / Alt+Left-drag orbits 3D camera smoothly
      if (e.pointerType === 'mouse' && (e.button === 2 || e.button === 1 || (e.button === 0 && e.altKey))) {
        orbiting = true;
        orbitLastX = x;
        orbitLastY = y;
        return;
      }
      if (e.pointerType === 'touch') {
        activeTouches.set(e.pointerId, [x, y]);
        if (activeTouches.size === 2) {
          const pts = Array.from(activeTouches.values());
          lastPinchDist = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
          lastPinchAngle = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]);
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
      if (orbiting) {
        e.preventDefault();
        const dx = x - orbitLastX;
        const dy = y - orbitLastY;
        orbitLastX = x;
        orbitLastY = y;
        if (orbitCb) orbitCb(-dx * 0.0085, dy * 0.0065);
        return;
      }
      if (e.pointerType === 'touch' && activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, [x, y]);
        if (activeTouches.size === 2) {
          e.preventDefault();
          const pts = Array.from(activeTouches.values());
          const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
          const ang = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]);
          if (lastPinchDist > 8 && d > 8 && pinchCb) pinchCb(d / lastPinchDist);
          let dAng = ang - lastPinchAngle;
          if (dAng > Math.PI) dAng -= Math.PI * 2;
          if (dAng < -Math.PI) dAng += Math.PI * 2;
          if (Math.abs(dAng) > 0.005 && Math.abs(dAng) < 0.6 && orbitCb) orbitCb(-dAng, 0);
          lastPinchDist = d;
          lastPinchAngle = ang;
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
    if (orbiting) {
      orbiting = false;
      return;
    }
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
    glCanvas,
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
        glCanvas,
        hudCanvas: null,
        compositeHud: false,
        W: logicalW,
        H: logicalH,
        isLandscape,
        bw: canvas.width,
        bh: canvas.height,
      };
    },
    setViewMode(mode) {
      viewMode = mode === 'landscape' || mode === 'portrait' ? mode : 'auto';
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('view-portrait', 'view-landscape');
        if (viewMode === 'portrait') document.body.classList.add('view-portrait');
        else if (viewMode === 'landscape') document.body.classList.add('view-landscape');
      }
      notifyResize();
    },
    getViewMode() {
      return viewMode;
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
    onOrbit(cb) {
      orbitCb = cb;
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
    getWarApiBase() {
      try {
        if (typeof window !== 'undefined') {
          if (window.__WAR_API_BASE__) return String(window.__WAR_API_BASE__);
          const saved = localStorage.getItem('pocket-mayor-war-api');
          if (saved) return saved;
          if (window.location && /^https?:$/i.test(window.location.protocol)) {
            return `${window.location.origin}/api`;
          }
        }
      } catch (e) {
        /* ignore */
      }
      return '';
    },
    async httpRequest({ url, method = 'GET', body = null, headers = {}, timeout = 6000 }) {
      if (typeof fetch !== 'function') return { ok: false, error: 'fetch unavailable' };
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), timeout) : null;
      try {
        const init = {
          method,
          headers: { 'Content-Type': 'application/json', ...headers },
          signal: ctrl ? ctrl.signal : undefined,
        };
        if (body != null && method !== 'GET') init.body = JSON.stringify(body);
        const resp = await fetch(url, init);
        const text = await resp.text();
        let data = null;
        try {
          data = text ? JSON.parse(text) : null;
        } catch (e) {
          data = { raw: text };
        }
        return { ok: resp.ok, status: resp.status, data, error: resp.ok ? '' : data?.error || `HTTP ${resp.status}` };
      } catch (err) {
        return { ok: false, status: 0, error: err?.name === 'AbortError' ? '连接超时' : err?.message || '网络不可达' };
      } finally {
        if (timer) clearTimeout(timer);
      }
    },
  };
}
