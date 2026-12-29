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

function ensureFinalizationRegistryGuard() {
  const g = typeof globalThis !== 'undefined' ? globalThis : typeof GameGlobal !== 'undefined' ? GameGlobal : null;
  if (g && typeof g.FinalizationRegistry === 'undefined') {
    g.FinalizationRegistry = class NoopFinalizationRegistry {
      register() {}
      unregister() {}
    };
  }
}

function shimCanvasAndGl(canvas, gl) {
  if (canvas) {
    if (typeof canvas.addEventListener !== 'function') canvas.addEventListener = () => {};
    if (typeof canvas.removeEventListener !== 'function') canvas.removeEventListener = () => {};
  }
  if (gl) {
    const origGetAttrs = typeof gl.getContextAttributes === 'function' ? gl.getContextAttributes.bind(gl) : null;
    gl.getContextAttributes = () => {
      try {
        const attrs = origGetAttrs ? origGetAttrs() : null;
        if (attrs && typeof attrs === 'object') return attrs;
      } catch (e) {
        /* ignore */
      }
      return {
        alpha: false,
        antialias: true,
        depth: true,
        stencil: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
      };
    };
  }
}

function createProbe2DCanvas(mainCanvas, glCandidate) {
  try {
    if (typeof wx !== 'undefined' && typeof wx.createOffscreenCanvas === 'function') {
      const c = wx.createOffscreenCanvas({ type: '2d', width: 4, height: 4 });
      if (c && c !== mainCanvas && c !== glCandidate) {
        c.width = 4;
        c.height = 4;
        return c;
      }
    }
  } catch (e) {
    /* ignore */
  }
  try {
    if (typeof wx !== 'undefined' && typeof wx.createCanvas === 'function') {
      const c = wx.createCanvas();
      if (c && c !== mainCanvas && c !== glCandidate) {
        c.width = 4;
        c.height = 4;
        return c;
      }
    }
  } catch (e) {
    /* ignore */
  }
  return null;
}

function probeOffscreenWebGL2(mainCanvas) {
  const candidates = [];
  try {
    if (typeof wx !== 'undefined' && typeof wx.createOffscreenCanvas === 'function') {
      const off = wx.createOffscreenCanvas({ type: 'webgl', width: 256, height: 256 });
      if (off && off !== mainCanvas) candidates.push(off);
    }
  } catch (e) {
    /* ignore */
  }
  try {
    if (typeof wx !== 'undefined' && typeof wx.createCanvas === 'function') {
      const sec = wx.createCanvas();
      if (sec && sec !== mainCanvas && !candidates.includes(sec)) candidates.push(sec);
    }
  } catch (e) {
    /* ignore */
  }

  for (const cand of candidates) {
    try {
      if (typeof cand.getContext !== 'function') continue;
      cand.width = 4;
      cand.height = 4;
      const testGl = cand.getContext('webgl2', {
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      if (
        !testGl ||
        typeof testGl.getParameter !== 'function' ||
        typeof testGl.getShaderPrecisionFormat !== 'function' ||
        typeof testGl.getParameter(testGl.VERSION) !== 'string'
      ) {
        continue;
      }
      shimCanvasAndGl(cand, testGl);

      // Fast 4x4 WebGL2 -> 2D drawImage pixel-transfer verification before enabling 3D blit mode
      const probe2d = createProbe2DCanvas(mainCanvas, cand);
      const probeCtx = probe2d && typeof probe2d.getContext === 'function' ? probe2d.getContext('2d') : null;
      if (!probeCtx || typeof probeCtx.drawImage !== 'function' || typeof probeCtx.getImageData !== 'function') {
        continue;
      }
      testGl.viewport(0, 0, 4, 4);
      testGl.clearColor(0.25, 0.78, 0.45, 1.0);
      testGl.clear(testGl.COLOR_BUFFER_BIT);
      if (typeof testGl.finish === 'function') testGl.finish();
      probeCtx.clearRect(0, 0, 4, 4);
      probeCtx.drawImage(cand, 0, 0, 4, 4);
      const px = probeCtx.getImageData(2, 2, 1, 1).data;
      if (px && px[3] > 200 && px[1] > 120) {
        cand.width = 256;
        cand.height = 256;
        return cand;
      }
    } catch (e) {
      /* ignore and try next candidate */
    }
  }
  return null;
}

export function createPlatform() {
  ensureFinalizationRegistryGuard();
  const win = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
  let cssW = win.windowWidth;
  let cssH = win.windowHeight;
  const dpr = Math.min(win.pixelRatio || 2, 3);
  // Keep WeChat's 1st (only on-screen) wx.createCanvas() strictly native 2D — never lock it to WebGL2!
  const mainCanvas = wx.createCanvas();
  const mainCtx = typeof mainCanvas.getContext === 'function' ? mainCanvas.getContext('2d') : null;
  const glCanvas = probeOffscreenWebGL2(mainCanvas);
  const canvas = mainCanvas;
  let viewMode = 'auto';
  let logicalW = LOGICAL_W;
  let logicalH = 844;
  let isLandscape = false;
  let pointerCb = null;
  let pinchCb = null;
  let orbitCb = null;
  let lastPinchDist = 0;
  let lastPinchAngle = 0;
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
      lastPinchAngle = Math.atan2(b[1] - a[1], b[0] - a[0]);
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
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (lastPinchDist > 8 && d > 8 && pinchCb) pinchCb(d / lastPinchDist);
      let dAng = ang - lastPinchAngle;
      if (dAng > Math.PI) dAng -= Math.PI * 2;
      if (dAng < -Math.PI) dAng += Math.PI * 2;
      if (Math.abs(dAng) > 0.005 && Math.abs(dAng) < 0.6 && orbitCb) orbitCb(-dAng, 0);
      lastPinchDist = d;
      lastPinchAngle = ang;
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
    glCanvas,
    prepare() {
      syncMetrics();
      const bw = Math.round(cssW * dpr);
      const bh = Math.round(cssH * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      return {
        ctx: mainCtx || canvas.getContext('2d'),
        glCanvas,
        hudCanvas: null,
        compositeHud: false,
        blit3dTo2d: !!glCanvas,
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
    onOrbit(cb) {
      orbitCb = cb;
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
    getWarApiBase() {
      try {
        const g = typeof globalThis !== 'undefined' ? globalThis : typeof GameGlobal !== 'undefined' ? GameGlobal : null;
        if (g && g.__WAR_API_BASE__) return String(g.__WAR_API_BASE__);
        const saved = typeof wx.getStorageSync === 'function' ? wx.getStorageSync('pocket-mayor-war-api') : '';
        if (saved) return String(saved);
      } catch (e) {
        /* ignore */
      }
      return '';
    },
    httpRequest({ url, method = 'GET', body = null, headers = {}, timeout = 6000 }) {
      return new Promise((resolve) => {
        if (typeof wx === 'undefined' || typeof wx.request !== 'function') {
          resolve({ ok: false, status: 0, error: 'wx.request unavailable' });
          return;
        }
        try {
          wx.request({
            url,
            method,
            data: body != null && method !== 'GET' ? body : undefined,
            header: { 'Content-Type': 'application/json', ...headers },
            timeout,
            success: (res) => {
              const ok = res.statusCode >= 200 && res.statusCode < 300;
              resolve({ ok, status: res.statusCode, data: res.data, error: ok ? '' : res.data?.error || `HTTP ${res.statusCode}` });
            },
            fail: (err) => {
              resolve({ ok: false, status: 0, error: err?.errMsg || '微信网络请求失败' });
            },
          });
        } catch (err) {
          resolve({ ok: false, status: 0, error: err?.message || '请求异常' });
        }
      });
    },
  };
}
