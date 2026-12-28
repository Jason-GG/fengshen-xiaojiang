// True-3D procedural architectural geometry primitives, per-material BufferGeometry merger,
// template cache, and reusable detail builders (lattice struts, picket fences, cars, trees)
import {
  Group,
  Mesh,
  BufferGeometry,
  Float32BufferAttribute,
  BoxGeometry,
  PlaneGeometry,
  CylinderGeometry,
  ConeGeometry,
  SphereGeometry,
  TorusGeometry,
  IcosahedronGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  TubeGeometry,
  Shape,
  Path,
  CatmullRomCurve3,
  MeshStandardMaterial,
  Color,
  Vector2,
  Vector3,
  Quaternion,
  Euler,
  Matrix4,
  Matrix3,
  FrontSide,
  DoubleSide,
} from 'three';
import { TextureKit } from './textures.js';

// Shared unit geometries
export const UNIT_BOX = new BoxGeometry(1, 1, 1);
export const UNIT_PLANE_Z = new PlaneGeometry(1, 1);
export const UNIT_PLANE_XZ = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export const UNIT_CYL_6 = new CylinderGeometry(0.5, 0.5, 1, 6);
export const UNIT_CYL_8 = new CylinderGeometry(0.5, 0.5, 1, 8);
export const UNIT_CYL_12 = new CylinderGeometry(0.5, 0.5, 1, 12);
export const UNIT_CYL_16 = new CylinderGeometry(0.5, 0.5, 1, 16);
export const UNIT_CONE_4 = new ConeGeometry(0.5, 1, 4);
export const UNIT_CONE_8 = new ConeGeometry(0.5, 1, 8);
export const UNIT_CONE_12 = new ConeGeometry(0.5, 1, 12);
export const UNIT_SPHERE_12 = new SphereGeometry(0.5, 10, 8);
export const UNIT_ICO = new IcosahedronGeometry(0.5, 1);
export const UNIT_TORUS = new TorusGeometry(0.5, 0.14, 6, 16);
export const UNIT_ARCH = new TorusGeometry(0.5, 0.11, 6, 14, Math.PI);

const _geoCache = new Map();
function cachedGeo(key, factory) {
  if (_geoCache.has(key)) return _geoCache.get(key);
  const g = factory();
  _geoCache.set(key, g);
  return g;
}

function scaleUV(geo, su, sv = su) {
  const uv = geo.getAttribute('uv');
  if (!uv) return geo;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

// 1) ExtrudeGeometry: Pitched gable roof (base Y=0, peak Y=h, ridge along X of length w, eave span d along Z)
export function gableRoofGeo(w, h, d, uvScale = 2.4) {
  const key = `gable:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
  return cachedGeo(key, () => {
    const s = new Shape();
    s.moveTo(-d / 2, 0);
    s.lineTo(d / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2);
    g.rotateY(Math.PI / 2);
    g.computeVertexNormals();
    return scaleUV(g, uvScale);
  });
}

// 2) ExtrudeGeometry: Classical triangular pediment (faces +Z, width w along X, height h along Y, depth d along Z)
export function pedimentGeo(w, h, d) {
  const key = `ped:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
  return cachedGeo(key, () => {
    const s = new Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    g.computeVertexNormals();
    return scaleUV(g, 2.0);
  });
}

// 3) True 4-sided sloped mansard / hipped roof frustum (base Y=0, top Y=h) with exact flat outward normals & crisp UVs
export function mansardFrustumGeo(wTop, dTop, wBot, dBot, h) {
  const key = `man:${wTop.toFixed(3)}:${dTop.toFixed(3)}:${wBot.toFixed(3)}:${dBot.toFixed(3)}:${h.toFixed(3)}`;
  return cachedGeo(key, () => {
    const hwB = wBot / 2, hdB = dBot / 2;
    const hwT = wTop / 2, hdT = dTop / 2;
    const b0 = [-hwB, 0, hdB];
    const b1 = [hwB, 0, hdB];
    const b2 = [hwB, 0, -hdB];
    const b3 = [-hwB, 0, -hdB];
    const t0 = [-hwT, h, hdT];
    const t1 = [hwT, h, hdT];
    const t2 = [hwT, h, -hdT];
    const t3 = [-hwT, h, -hdT];

    const pos = [];
    const norm = [];
    const uv = [];
    const va = new Vector3(), vb = new Vector3(), vc = new Vector3(), e1 = new Vector3(), e2 = new Vector3(), n = new Vector3();

    function pushQuad(a, b, c, d, uScale = 2.0, vScale = 1.2) {
      va.set(a[0], a[1], a[2]);
      vb.set(b[0], b[1], b[2]);
      vc.set(d[0], d[1], d[2]);
      e1.subVectors(vb, va);
      e2.subVectors(vc, va);
      n.crossVectors(e1, e2).normalize();
      const verts = [a, b, c, a, c, d];
      const uvs = [[0, 0], [uScale, 0], [uScale, vScale], [0, 0], [uScale, vScale], [0, vScale]];
      for (let i = 0; i < 6; i++) {
        pos.push(verts[i][0], verts[i][1], verts[i][2]);
        norm.push(n.x, n.y, n.z);
        uv.push(uvs[i][0], uvs[i][1]);
      }
    }

    pushQuad(b0, b1, t1, t0, Math.max(1, wBot * 3), Math.max(0.8, h * 5)); // Front +Z
    pushQuad(b1, b2, t2, t1, Math.max(1, dBot * 3), Math.max(0.8, h * 5)); // Right +X
    pushQuad(b2, b3, t3, t2, Math.max(1, wBot * 3), Math.max(0.8, h * 5)); // Back -Z
    pushQuad(b3, b0, t0, t3, Math.max(1, dBot * 3), Math.max(0.8, h * 5)); // Left -X
    pushQuad(t0, t1, t2, t3, 1, 1); // Top +Y
    pushQuad(b3, b2, b1, b0, 1, 1); // Bottom -Y

    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(norm, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    return g;
  });
}

// 4) ExtrudeGeometry: Asymmetric industrial sawtooth roof bay (width w along X, height h, depth d along Z)
export function sawtoothBayGeo(w, h, d, peakRatio = 0.24) {
  const key = `saw:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${peakRatio.toFixed(2)}`;
  return cachedGeo(key, () => {
    const s = new Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(-w / 2 + w * peakRatio, h);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    g.computeVertexNormals();
    return scaleUV(g, 2.0);
  });
}

// 5) ExtrudeGeometry: Iconic curved sail skyscraper profile for commercial Lv.3 (width w, height h, depth d)
export function sailTowerGeo(w, h, d) {
  const key = `sail:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
  return cachedGeo(key, () => {
    const s = new Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h * 0.44);
    s.quadraticCurveTo(w * 0.46, h * 0.88, -w * 0.34, h);
    s.lineTo(-w / 2, h * 0.96);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 16 });
    g.translate(0, 0, -d / 2);
    g.computeVertexNormals();
    return scaleUV(g, 2.6, 2.4);
  });
}

// 6) ExtrudeGeometry: Rounded pill / stadium slab in XZ with Y in [0, h]
export function pillSlabGeo(len, wid, h) {
  const key = `pill:${len.toFixed(3)}:${wid.toFixed(3)}:${h.toFixed(3)}`;
  return cachedGeo(key, () => {
    const r = Math.min(wid / 2, len / 2 - 0.005);
    const halfStraight = Math.max(0.002, len / 2 - r);
    const s = new Shape();
    s.moveTo(-halfStraight, -r);
    s.lineTo(halfStraight, -r);
    s.absarc(halfStraight, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-halfStraight, r);
    s.absarc(-halfStraight, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
    const g = new ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 14 });
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return scaleUV(g, 2.4);
  });
}

// 7) ExtrudeGeometry: Hollow oval bowl (base Y=0, rim Y=h) for true sunken Stadium & Sports Arena
export function hollowOvalBowlGeo(rxOut, rzOut, rxIn, rzIn, h, segs = 28) {
  const key = `bowl:${rxOut.toFixed(3)}:${rzOut.toFixed(3)}:${rxIn.toFixed(3)}:${rzIn.toFixed(3)}:${h.toFixed(3)}`;
  return cachedGeo(key, () => {
    const outer = new Shape();
    outer.absellipse(0, 0, rxOut, rzOut, 0, Math.PI * 2, false, 0);
    const hole = new Path();
    hole.absellipse(0, 0, rxIn, rzIn, 0, Math.PI * 2, true, 0);
    outer.holes.push(hole);
    const g = new ExtrudeGeometry(outer, { depth: h, bevelEnabled: false, curveSegments: segs });
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

// 8) ExtrudeGeometry: Double-wave sculptural roof shell & body for Aquarium
export function waveRoofShellGeo(w, h, d, thick = 0.045) {
  const key = `waveS:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${thick.toFixed(3)}`;
  return cachedGeo(key, () => {
    const pts = [];
    const N = 22;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const x = -w / 2 + t * w;
      const y = h * (0.48 + 0.36 * Math.sin(t * Math.PI * 1.65 + 0.15) + 0.16 * Math.sin(t * Math.PI * 3.1));
      pts.push([x, Math.max(0.06, y)]);
    }
    const s = new Shape();
    s.moveTo(pts[0][0], pts[0][1] + thick);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1] + thick);
    for (let i = pts.length - 1; i >= 0; i--) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    g.computeVertexNormals();
    return g;
  });
}

export function waveBodyGeo(w, h, d) {
  const key = `waveB:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
  return cachedGeo(key, () => {
    const N = 22;
    const s = new Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    for (let i = N; i >= 0; i--) {
      const t = i / N;
      const x = -w / 2 + t * w;
      const y = h * (0.48 + 0.36 * Math.sin(t * Math.PI * 1.65 + 0.15) + 0.16 * Math.sin(t * Math.PI * 3.1));
      s.lineTo(x, Math.max(0.06, y));
    }
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    g.computeVertexNormals();
    return scaleUV(g, 1.8);
  });
}

// 9) ExtrudeGeometry: True curved barrel-arch vault (arch curve in YZ, span along X, base Y=0, apex Y=ry)
export function archVaultGeo(rz, ry, spanX, thickness = 0.03, segs = 16, startAngle = 0, endAngle = Math.PI) {
  const key = `vault:${rz.toFixed(3)}:${ry.toFixed(3)}:${spanX.toFixed(3)}:${thickness.toFixed(3)}:${startAngle.toFixed(2)}:${endAngle.toFixed(2)}`;
  return cachedGeo(key, () => {
    const s = new Shape();
    for (let i = 0; i <= segs; i++) {
      const a = startAngle + (i / segs) * (endAngle - startAngle);
      const x = Math.cos(a) * rz;
      const y = Math.sin(a) * ry;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const a = startAngle + (i / segs) * (endAngle - startAngle);
      const x = Math.cos(a) * Math.max(0.01, rz - thickness);
      const y = Math.sin(a) * Math.max(0.01, ry - thickness);
      s.lineTo(x, y);
    }
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: spanX, bevelEnabled: false });
    g.translate(0, 0, -spanX / 2);
    g.rotateY(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

// 10) LatheGeometry: Smooth concave flared observation shaft for Tower (base Y=0, top Y=1.52)
export function flaredTowerShaftGeo() {
  return cachedGeo('towerShaft', () => {
    const pts = [
      new Vector2(0.001, 0.0),
      new Vector2(0.24, 0.0),
      new Vector2(0.22, 0.06),
      new Vector2(0.165, 0.18),
      new Vector2(0.125, 0.36),
      new Vector2(0.098, 0.58),
      new Vector2(0.084, 0.84),
      new Vector2(0.086, 1.06),
      new Vector2(0.106, 1.24),
      new Vector2(0.15, 1.4),
      new Vector2(0.215, 1.52),
      new Vector2(0.001, 1.52),
    ];
    const g = new LatheGeometry(pts, 18);
    g.computeVertexNormals();
    return g;
  });
}

// 11) LatheGeometry: Rounded ellipsoidal water tower tank (base Y=0, top Y=0.48)
export function ellipsoidTankGeo() {
  return cachedGeo('waterTank', () => {
    const pts = [
      new Vector2(0.001, 0.0),
      new Vector2(0.09, 0.015),
      new Vector2(0.165, 0.055),
      new Vector2(0.21, 0.115),
      new Vector2(0.22, 0.16),
      new Vector2(0.22, 0.34),
      new Vector2(0.236, 0.348),
      new Vector2(0.236, 0.362),
      new Vector2(0.16, 0.42),
      new Vector2(0.075, 0.468),
      new Vector2(0.001, 0.49),
    ];
    const g = new LatheGeometry(pts, 18);
    g.computeVertexNormals();
    return g;
  });
}

// 12) Tapered cylinder (base centered at Y=0 -> [-h/2, +h/2])
export function taperedCylGeo(rTop, rBot, h, segs = 12) {
  const key = `tcyl:${rTop.toFixed(3)}:${rBot.toFixed(3)}:${h.toFixed(3)}:${segs}`;
  return cachedGeo(key, () => new CylinderGeometry(rTop, rBot, h, segs));
}

// 13) TubeGeometry along CatmullRomCurve3: True 3D helical spiraling waterslides
export function spiralSlideGeo(rTop, rBot, yTop, yBot, turns, tubeR, startAngle, dir = 1) {
  const key = `slide:${rTop.toFixed(2)}:${rBot.toFixed(2)}:${yTop.toFixed(2)}:${yBot.toFixed(2)}:${turns.toFixed(2)}:${tubeR.toFixed(3)}:${startAngle.toFixed(2)}:${dir}`;
  return cachedGeo(key, () => {
    const pts = [];
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = startAngle + dir * t * Math.PI * 2 * turns;
      // Flare gently outward near splashdown exit
      const flare = t > 0.78 ? Math.pow((t - 0.78) / 0.22, 1.45) * 0.085 : 0;
      const r = rTop + (rBot - rTop) * t + flare;
      const y = yTop + (yBot - yTop) * Math.pow(t, 0.92);
      pts.push(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new CatmullRomCurve3(pts);
    return new TubeGeometry(curve, 52, tubeR, 10, false);
  });
}

// 14) TubeGeometry along CatmullRomCurve3: Sagging overhead power cable
export function saggingCableGeo(x1, y1, z1, x2, y2, z2, sag = 0.08, radius = 0.008) {
  const key = `cab:${x1.toFixed(2)},${y1.toFixed(2)},${z1.toFixed(2)}:${x2.toFixed(2)},${y2.toFixed(2)},${z2.toFixed(2)}:${sag.toFixed(2)}`;
  return cachedGeo(key, () => {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      const py = y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * sag;
      pts.push(new Vector3(px, py, pz));
    }
    return new TubeGeometry(new CatmullRomCurve3(pts), 12, radius, 5, false);
  });
}

// 15) TubeGeometry: Sweeping elevated spiral ramp around Tower plinth
export function spiralRampGeo(r, yStart, yEnd, startAngle, endAngle, tubeR = 0.036) {
  const key = `ramp:${r.toFixed(2)}:${yStart.toFixed(2)}:${yEnd.toFixed(2)}:${startAngle.toFixed(2)}:${endAngle.toFixed(2)}`;
  return cachedGeo(key, () => {
    const pts = [];
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = startAngle + (endAngle - startAngle) * t;
      const rad = r * (1.0 - t * 0.14);
      const y = yStart + (yEnd - yStart) * t;
      pts.push(new Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
    }
    return new TubeGeometry(new CatmullRomCurve3(pts), 28, tubeR, 6, false);
  });
}

// ==================== MaterialPalette + Template Cache ====================
export class MaterialPalette {
  constructor() {
    this._cache = new Map();
    this._templateCache = new Map(); // templateKey -> { buckets: [{ geo, mat, cast, receive }], animDefs: [...] }
    this.tex = new TextureKit();
    this.nightWindows = [];
    this.beacons = [];
    this.waters = [];
  }

  _mkMat(key, params) {
    const mat = new MeshStandardMaterial(params);
    mat.userData._cacheKey = key;
    this._cache.set(key, mat);
    return mat;
  }

  std(hex, roughness = 0.72, metalness = 0.08, opts = {}) {
    const autoMicro =
      !opts.bumpMap && !opts.bumpTex && !opts.noMicroBump &&
      roughness >= 0.52 && metalness <= 0.22 &&
      !opts.transparent && !opts.emissive && !opts.water && !opts.beacon;
    const bTex = opts.bumpTex || (autoMicro ? 'microGrainBump' : '');
    const bScale = opts.bumpScale ?? (autoMicro ? 0.008 : 0.02);
    const rTex = opts.roughnessTex || '';
    const envI = opts.envMapIntensity ?? (metalness >= 0.4 ? 1.25 : roughness >= 0.65 && metalness < 0.15 ? 0.72 : 0.95);
    const key = `s:${hex}:${roughness}:${metalness}:${opts.emissive || ''}:${opts.opacity ?? 1}:${+!!opts.transparent}:${+!!opts.doubleSide}:${opts.depthWrite ?? 1}:${bTex || opts.bumpMap?.uuid || ''}:${bScale}:${rTex || opts.roughnessMap?.uuid || ''}:${envI}:${+!!opts.polygonOffset}`;
    if (this._cache.has(key)) return this._cache.get(key);
    const bumpMap = opts.bumpMap || (bTex ? this.tex.get(bTex) : null);
    const roughnessMap = opts.roughnessMap || (rTex ? this.tex.get(rTex) : null);
    const mat = this._mkMat(key, {
      color: new Color(hex),
      roughness,
      metalness,
      bumpMap,
      bumpScale: bumpMap ? bScale : 0,
      roughnessMap,
      envMapIntensity: envI,
      emissive: new Color(opts.emissive || 0x000000),
      emissiveIntensity: opts.emissiveIntensity || 0,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1,
      side: opts.doubleSide ? DoubleSide : FrontSide,
      depthWrite: opts.depthWrite ?? true,
      polygonOffset: !!opts.polygonOffset,
      polygonOffsetFactor: opts.polygonOffsetFactor ?? 0,
      polygonOffsetUnits: opts.polygonOffsetUnits ?? 0,
    });
    if (opts.nightWindow) this.nightWindows.push({ mat, nightScale: opts.nightScale ?? 0.65, baseEmissive: opts.baseEmissive ?? 0.03 });
    if (opts.beacon) this.beacons.push(mat);
    if (opts.water) this.waters.push(mat);
    return mat;
  }

  textured(texName, opts = {}) {
    const autoPbr = opts.autoPbr !== false;
    const isGlassTex = autoPbr && !opts.roughnessMap && !opts.roughnessTex && this.tex.isGlassFacade(texName);
    const bScale = opts.bumpScale ?? (isGlassTex ? 0.016 : 0.022);
    const envI = opts.envMapIntensity ?? (isGlassTex ? 1.28 : (opts.metalness ?? 0.1) >= 0.35 ? 1.2 : 0.85);
    const key = `t:${texName}:${opts.color || '#FFF'}:${opts.roughness ?? 0.65}:${opts.metalness ?? 0.1}:${opts.emissiveTex || ''}:${opts.emissiveColor || ''}:${opts.nightScale ?? ''}:${opts.baseEmissive ?? ''}:${+!!opts.nightWindow}:${opts.opacity ?? 1}:${+!!opts.transparent}:${+!!opts.doubleSide}:${opts.depthWrite ?? 1}:${opts.bumpTex || opts.bumpMap?.uuid || ''}:${bScale}:${opts.roughnessTex || opts.roughnessMap?.uuid || ''}:${envI}:${+autoPbr}:${+!!opts.polygonOffset}`;
    if (this._cache.has(key)) return this._cache.get(key);
    const map = this.tex.get(texName);
    const bumpMap = opts.bumpMap || (opts.bumpTex ? this.tex.get(opts.bumpTex) : autoPbr ? this.tex.getBump(texName) : null);
    const roughnessMap =
      opts.roughnessMap || (opts.roughnessTex ? this.tex.get(opts.roughnessTex) : autoPbr ? this.tex.getRoughness(texName) : null);
    const emissiveMap = opts.emissiveTex === 'self' ? map : opts.emissiveTex ? this.tex.get(opts.emissiveTex) : null;
    const hasEm = !!(emissiveMap || opts.emissiveColor || opts.nightWindow);
    const baseEm = opts.baseEmissive ?? (emissiveMap ? 0.04 : 0);
    const mat = this._mkMat(key, {
      color: new Color(opts.color || '#FFFFFF'),
      map,
      bumpMap,
      bumpScale: bumpMap ? bScale : 0,
      roughnessMap,
      roughness: roughnessMap && isGlassTex ? 1.0 : (opts.roughness ?? 0.65),
      metalness: opts.metalness ?? 0.1,
      envMapIntensity: envI,
      emissive: new Color(hasEm ? (opts.emissiveColor || '#FFEFA8') : 0x000000),
      emissiveMap,
      emissiveIntensity: opts.emissiveIntensity ?? baseEm,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1,
      side: opts.doubleSide ? DoubleSide : FrontSide,
      depthWrite: opts.depthWrite ?? true,
      polygonOffset: !!opts.polygonOffset,
      polygonOffsetFactor: opts.polygonOffsetFactor ?? 0,
      polygonOffsetUnits: opts.polygonOffsetUnits ?? 0,
    });
    if (emissiveMap || opts.nightWindow) this.nightWindows.push({ mat, nightScale: opts.nightScale ?? 0.72, baseEmissive: baseEm });
    return mat;
  }

  glass(hex = '#5BC6E8', nightGlow = '#FEF08A', nightScale = 0.58, opts = {}) {
    const r = opts.roughness ?? 0.10, m = opts.metalness ?? 0.36, envI = opts.envMapIntensity ?? 1.65;
    const key = `g:${hex}:${nightGlow}:${nightScale}:${r}:${m}:${envI}:${opts.opacity ?? 1}:${+!!opts.transparent}`;
    if (this._cache.has(key)) return this._cache.get(key);
    const mat = this._mkMat(key, {
      color: new Color(hex),
      roughness: r,
      metalness: m,
      envMapIntensity: envI,
      emissive: new Color(nightGlow),
      emissiveIntensity: opts.baseEmissive ?? 0.03,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1,
    });
    this.nightWindows.push({ mat, nightScale, baseEmissive: opts.baseEmissive ?? 0.03 });
    return mat;
  }

  getTemplate(key, buildFn) {
    if (this._templateCache.has(key)) return this._templateCache.get(key);
    const b = new MeshBuilder(this);
    buildFn(b);
    const tpl = b.compile();
    this._templateCache.set(key, tpl);
    return tpl;
  }

  updateNight(night, time) {
    for (const item of this.nightWindows) {
      const m = item.mat || item;
      const sc = item.nightScale ?? 0.65;
      const base = item.baseEmissive ?? 0.03;
      m.emissiveIntensity = base + night * sc;
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
    for (const m of this.beacons) {
      m.emissiveIntensity = 0.45 + pulse * (0.75 + night * 1.15);
    }
    for (const m of this.waters) {
      m.emissiveIntensity = 0.14 + 0.08 * Math.sin(time * 2.1);
    }
  }

  dispose() {
    for (const tpl of this._templateCache.values()) {
      for (const b of tpl.buckets) b.geo.dispose();
    }
    this._templateCache.clear();
    for (const m of this._cache.values()) m.dispose();
    this._cache.clear();
    this.tex.dispose();
    this.nightWindows = [];
    this.beacons = [];
    this.waters = [];
  }
}

// ==================== Fast Per-Material BufferGeometry Merger ====================
const _m4 = new Matrix4();
const _m3 = new Matrix3();
const _pos = new Vector3();
const _scale = new Vector3();
const _quat = new Quaternion();
const _euler = new Euler();
const _up = new Vector3(0, 1, 0);
const _vA = new Vector3();
const _vB = new Vector3();
const _dir = new Vector3();
const _mid = new Vector3();

export function mergeBucketGeometries(entries) {
  let totalVerts = 0;
  for (let e = 0; e < entries.length; e++) {
    const geo = entries[e].geo;
    const idx = geo.getIndex();
    const pos = geo.getAttribute('position');
    totalVerts += idx ? idx.count : pos.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let pOff = 0;
  let uOff = 0;

  for (let e = 0; e < entries.length; e++) {
    const { geo, mat4 } = entries[e];
    const posAttr = geo.getAttribute('position');
    const normAttr = geo.getAttribute('normal');
    const uvAttr = geo.getAttribute('uv');
    const idx = geo.getIndex();
    const count = idx ? idx.count : posAttr.count;
    _m3.getNormalMatrix(mat4);
    const flipped = mat4.determinant() < 0;

    for (let i = 0; i < count; i += 3) {
      const i0 = i;
      const i1 = flipped ? i + 2 : i + 1;
      const i2 = flipped ? i + 1 : i + 2;
      const tri = [i0, i1, i2];
      for (let k = 0; k < 3; k++) {
        const ti = tri[k];
        if (ti >= count) break;
        const vi = idx ? idx.getX(ti) : ti;
        _vA.fromBufferAttribute(posAttr, vi).applyMatrix4(mat4);
        positions[pOff] = _vA.x;
        positions[pOff + 1] = _vA.y;
        positions[pOff + 2] = _vA.z;

        if (normAttr) {
          _vB.fromBufferAttribute(normAttr, vi).applyMatrix3(_m3).normalize();
          normals[pOff] = _vB.x;
          normals[pOff + 1] = _vB.y;
          normals[pOff + 2] = _vB.z;
        } else {
          normals[pOff] = 0;
          normals[pOff + 1] = 1;
          normals[pOff + 2] = 0;
        }
        pOff += 3;

        if (uvAttr) {
          uvs[uOff] = uvAttr.getX(vi);
          uvs[uOff + 1] = uvAttr.getY(vi);
        } else {
          uvs[uOff] = 0;
          uvs[uOff + 1] = 0;
        }
        uOff += 2;
      }
    }
  }

  const merged = new BufferGeometry();
  merged.setAttribute('position', new Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  merged.computeBoundingSphere();
  return merged;
}

export class MeshBuilder {
  constructor(pal) {
    this.pal = pal;
    this._buckets = new Map();
    this._animFactories = [];
  }

  addGeo(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0, cast = true, receive = true) {
    _pos.set(x, y, z);
    _euler.set(rx, ry, rz, 'XYZ');
    _quat.setFromEuler(_euler);
    _scale.set(sx, sy, sz);
    const mat4 = new Matrix4().compose(_pos, _quat, _scale);
    this._push(geo, mat, mat4, cast, receive);
  }

  _push(geo, mat, mat4, cast, receive) {
    const mKey = mat.userData._cacheKey || mat.uuid;
    const key = `${mKey}|${cast ? 1 : 0}|${receive ? 1 : 0}`;
    let bucket = this._buckets.get(key);
    if (!bucket) {
      bucket = { mat, cast, receive, entries: [] };
      this._buckets.set(key, bucket);
    }
    bucket.entries.push({ geo, mat4 });
  }

  box(mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, cast = true, receive = true) {
    this.addGeo(UNIT_BOX, mat, x, y, z, sx, sy, sz, ry, rx, rz, cast, receive);
  }

  cyl(mat, x, y, z, r, h, segs = 12, ry = 0, rx = 0, rz = 0, cast = true, receive = true) {
    const geo = segs <= 6 ? UNIT_CYL_6 : segs <= 8 ? UNIT_CYL_8 : segs <= 12 ? UNIT_CYL_12 : UNIT_CYL_16;
    this.addGeo(geo, mat, x, y, z, r * 2, h, r * 2, ry, rx, rz, cast, receive);
  }

  ellCyl(mat, x, y, z, sx, sy, sz, segs = 16, ry = 0, cast = true, receive = true) {
    const geo = segs <= 8 ? UNIT_CYL_8 : segs <= 12 ? UNIT_CYL_12 : UNIT_CYL_16;
    this.addGeo(geo, mat, x, y, z, sx, sy, sz, ry, 0, 0, cast, receive);
  }

  cone(mat, x, y, z, r, h, pyramid = false, ry = 0, cast = true, receive = true) {
    const geo = pyramid ? UNIT_CONE_4 : UNIT_CONE_12;
    this.addGeo(geo, mat, x, y, z, r * 2, h, r * 2, ry, 0, 0, cast, receive);
  }

  sphere(mat, x, y, z, sx, sy = sx, sz = sx, cast = true, receive = true) {
    this.addGeo(UNIT_SPHERE_12, mat, x, y, z, sx, sy, sz, 0, 0, 0, cast, receive);
  }

  torus(mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, cast = true, receive = true) {
    this.addGeo(UNIT_TORUS, mat, x, y, z, sx, sy, sz, ry, rx, rz, cast, receive);
  }

  // Point-to-point 3D steel lattice strut builder
  strut(mat, p1, p2, radius = 0.011, cast = true) {
    _vA.set(p1[0], p1[1], p1[2]);
    _vB.set(p2[0], p2[1], p2[2]);
    _dir.subVectors(_vB, _vA);
    const len = _dir.length();
    if (len < 0.0005) return;
    _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
    _dir.divideScalar(len);
    const q = new Quaternion().setFromUnitVectors(_up, _dir);
    _scale.set(radius * 2, len, radius * 2);
    const mat4 = new Matrix4().compose(_mid, q, _scale);
    this._push(UNIT_CYL_6, mat, mat4, cast, false);
  }

  // Open 4-leg tapered X-braced steel lattice tower
  addLatticeTower(mat, cx, y0, cz, botHalf, topHalf, height, tiers = 3, legR = 0.011, braceR = 0.007) {
    const cornerAt = (t) => {
      const hw = botHalf + (topHalf - botHalf) * t;
      const y = y0 + height * t;
      return [
        [cx - hw, y, cz - hw],
        [cx + hw, y, cz - hw],
        [cx + hw, y, cz + hw],
        [cx - hw, y, cz + hw],
      ];
    };
    const bot = cornerAt(0);
    const top = cornerAt(1);
    for (let c = 0; c < 4; c++) {
      this.strut(mat, bot[c], top[c], legR);
    }
    for (let i = 0; i < tiers; i++) {
      const c0 = cornerAt(i / tiers);
      const c1 = cornerAt((i + 1) / tiers);
      for (let f = 0; f < 4; f++) {
        const nf = (f + 1) % 4;
        // Horizontal ring beam at tier top
        this.strut(mat, c1[f], c1[nf], braceR * 1.1);
        // X diagonal cross-bracing on all 4 faces
        this.strut(mat, c0[f], c1[nf], braceR);
        this.strut(mat, c0[nf], c1[f], braceR);
      }
    }
  }

  // Posted white picket fence along segment (x1,z1)->(x2,z2)
  addPicketFence(mat, x1, z1, x2, z2, y, h = 0.055, spacing = 0.065) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.02) return;
    const ry = Math.atan2(dx, dz);
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    // Upper & lower horizontal rails
    this.box(mat, mx, y + h * 0.72, mz, 0.008, 0.01, len, ry, 0, 0, false, false);
    this.box(mat, mx, y + h * 0.28, mz, 0.008, 0.01, len, ry, 0, 0, false, false);
    // Individual vertical pickets
    const count = Math.max(2, Math.round(len / spacing));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      this.box(mat, x1 + dx * t, y + h * 0.5, z1 + dz * t, 0.012, h, 0.014, ry, 0, 0, false, false);
    }
  }

  // Detailed miniature 3D parked vehicle (sedan, ambulance, police, fire_truck, van, bus)
  // Includes real tires + alloy wheel rims, tinted glass cabin, chrome grille, headlights & taillights
  addVehicle(x, y, z, ry, bodyHex, kind = 'car') {
    const pal = this.pal;
    const body = pal.std(bodyHex, 0.3, 0.28);
    const tire = pal.std('#18202C', 0.88, 0.08);
    const rim = pal.std('#E2E8F0', 0.22, 0.76);
    const win = pal.std('#183654', 0.1, 0.52);
    const white = pal.std('#F8FAFC', 0.4, 0.12);
    const head = pal.std('#FFFBEB', 0.15, 0.1, { emissive: '#FEF08A', emissiveIntensity: 0.22, nightWindow: true, baseEmissive: 0.22, nightScale: 1.1 });
    const tail = pal.std('#DC2626', 0.2, 0.1, { emissive: '#FF2D20', emissiveIntensity: 0.22, nightWindow: true, baseEmissive: 0.22, nightScale: 0.9 });
    const cos = Math.cos(ry);
    const sin = Math.sin(ry);
    const pt = (lx, ly, lz) => [x + lx * cos + lz * sin, y + ly, z - lx * sin + lz * cos];
    const addWheel = (lx, ly, lz, r, w) => {
      const [tx, ty, tz] = pt(lx, ly, lz);
      this.cyl(tire, tx, ty, tz, r, w, 10, ry, Math.PI / 2, 0, false, false);
      this.cyl(rim, tx, ty, tz, r * 0.56, w + 0.004, 8, ry, Math.PI / 2, 0, false, false);
    };

    if (kind === 'bus') {
      const [bx, by, bz] = pt(0, 0.078, 0);
      this.box(body, bx, by, bz, 0.38, 0.115, 0.14, ry);
      const [rx, ry2, rz] = pt(0, 0.138, 0);
      this.box(white, rx, ry2, rz, 0.365, 0.016, 0.132, ry);
      const [wx, wy, wz] = pt(0.01, 0.098, 0);
      this.box(win, wx, wy, wz, 0.372, 0.048, 0.145, ry);
      const [ax, ay, az] = pt(-0.04, 0.152, 0);
      this.box(white, ax, ay, az, 0.14, 0.016, 0.085, ry);
      for (const lz of [-0.045, 0.045]) {
        const [hx, hy, hz] = pt(0.192, 0.046, lz);
        this.box(head, hx, hy, hz, 0.008, 0.016, 0.024, ry, 0, 0, false, false);
        const [tx2, ty2, tz2] = pt(-0.192, 0.048, lz);
        this.box(tail, tx2, ty2, tz2, 0.008, 0.016, 0.024, ry, 0, 0, false, false);
      }
      for (const lx of [-0.115, 0.115]) {
        for (const lz of [-0.068, 0.068]) addWheel(lx, 0.024, lz, 0.024, 0.016);
      }
      return;
    }

    if (kind === 'fire_truck') {
      const [bx, by, bz] = pt(0, 0.06, 0);
      this.box(body, bx, by, bz, 0.21, 0.078, 0.096, ry);
      const [cx, cy, cz] = pt(0.068, 0.076, 0);
      this.box(win, cx, cy, cz, 0.068, 0.032, 0.1, ry);
      const [gx, gy, gz] = pt(0.107, 0.044, 0);
      this.box(rim, gx, gy, gz, 0.006, 0.026, 0.062, ry, 0, 0, false, false);
      const [lx, ly, lz] = pt(-0.025, 0.11, 0);
      this.box(pal.std('#E2E8F0', 0.35, 0.55), lx, ly, lz, 0.15, 0.018, 0.044, ry);
      const [sx, sy, sz] = pt(0.07, 0.108, 0);
      this.box(pal.std('#38BDF8', 0.2, 0.2, { emissive: '#38BDF8', emissiveIntensity: 0.75 }), sx, sy, sz, 0.018, 0.014, 0.06, ry);
      for (const oz of [-0.032, 0.032]) {
        const [hx, hy, hz] = pt(0.107, 0.042, oz);
        this.box(head, hx, hy, hz, 0.006, 0.014, 0.018, ry, 0, 0, false, false);
        const [tx2, ty2, tz2] = pt(-0.107, 0.046, oz);
        this.box(tail, tx2, ty2, tz2, 0.006, 0.014, 0.018, ry, 0, 0, false, false);
      }
      for (const lx2 of [-0.062, 0.062]) {
        for (const oz of [-0.046, 0.046]) addWheel(lx2, 0.02, oz, 0.02, 0.015);
      }
      return;
    }

    if (kind === 'ambulance' || kind === 'van') {
      const [bx, by, bz] = pt(0, 0.058, 0);
      this.box(body, bx, by, bz, 0.175, 0.076, 0.09, ry);
      const [wx, wy, wz] = pt(0.05, 0.072, 0);
      this.box(win, wx, wy, wz, 0.062, 0.03, 0.094, ry);
      if (kind === 'ambulance') {
        const [rx, ry2, rz] = pt(-0.018, 0.056, 0);
        this.box(pal.std('#EF4444', 0.42), rx, ry2, rz, 0.12, 0.016, 0.094, ry);
        const [sx, sy, sz] = pt(0.048, 0.102, 0);
        this.box(pal.std('#EF4444', 0.2, 0.2, { emissive: '#EF4444', emissiveIntensity: 0.7 }), sx, sy, sz, 0.016, 0.012, 0.046, ry);
      }
      for (const oz of [-0.03, 0.03]) {
        const [hx, hy, hz] = pt(0.089, 0.04, oz);
        this.box(head, hx, hy, hz, 0.006, 0.013, 0.016, ry, 0, 0, false, false);
        const [tx2, ty2, tz2] = pt(-0.089, 0.044, oz);
        this.box(tail, tx2, ty2, tz2, 0.006, 0.013, 0.016, ry, 0, 0, false, false);
      }
      for (const lx2 of [-0.052, 0.052]) {
        for (const oz of [-0.043, 0.043]) addWheel(lx2, 0.019, oz, 0.019, 0.014);
      }
      return;
    }

    // Sedan / police cruiser
    const [bx, by, bz] = pt(0, 0.04, 0);
    this.box(body, bx, by, bz, 0.16, 0.04, 0.086, ry);
    const [cx, cy, cz] = pt(-0.008, 0.072, 0);
    this.box(kind === 'police' ? white : body, cx, cy, cz, 0.086, 0.03, 0.076, ry);
    const [wx, wy, wz] = pt(-0.008, 0.071, 0);
    this.box(win, wx, wy, wz, 0.078, 0.023, 0.08, ry);
    const [gx, gy, gz] = pt(0.081, 0.036, 0);
    this.box(rim, gx, gy, gz, 0.006, 0.016, 0.042, ry, 0, 0, false, false);
    if (kind === 'police') {
      const [lx, ly, lz] = pt(-0.008, 0.092, 0);
      this.box(pal.std('#38BDF8', 0.2, 0.2, { emissive: '#38BDF8', emissiveIntensity: 0.78 }), lx, ly, lz, 0.016, 0.012, 0.048, ry);
    }
    for (const oz of [-0.028, 0.028]) {
      const [hx, hy, hz] = pt(0.081, 0.04, oz);
      this.box(head, hx, hy, hz, 0.006, 0.012, 0.016, ry, 0, 0, false, false);
      const [tx2, ty2, tz2] = pt(-0.081, 0.042, oz);
      this.box(tail, tx2, ty2, tz2, 0.006, 0.012, 0.016, ry, 0, 0, false, false);
    }
    for (const lx2 of [-0.05, 0.05]) {
      for (const oz of [-0.041, 0.041]) addWheel(lx2, 0.018, oz, 0.018, 0.014);
    }
  }

  // Detailed merged 3D human figure for indoor glass lobbies, skybridges, balconies, rooftops & transit shelters
  addPerson(x, y, z, ry = 0, shirtHex = '#3B82F6', pantsHex = '#1E293B', skinHex = '#F5CBA7', hairHex = '#1E293B', scale = 1, pose = 'stand') {
    const pal = this.pal;
    const shirt = pal.std(shirtHex, 0.72, 0.04, { emissive: shirtHex, emissiveIntensity: 0.08 });
    const pants = pal.std(pantsHex, 0.82, 0.02);
    const skin = pal.std(skinHex, 0.72, 0.02, { emissive: skinHex, emissiveIntensity: 0.06 });
    const hair = pal.std(hairHex, 0.85, 0.02);
    const shoe = pal.std('#111827', 0.85, 0.05);
    const s = 0.145 * scale;
    const c = Math.cos(ry);
    const sn = Math.sin(ry);
    const pt = (lx, ly, lz) => [x + (lx * c + lz * sn) * s, y + ly * s, z + (-lx * sn + lz * c) * s];

    const isSit = pose === 'sit';
    const isWalk = pose === 'walk';
    const hipY = isSit ? 0.34 : 0.44;

    // Legs & shoes
    for (const side of [-1, 1]) {
      if (isSit) {
        const [tx, ty, tz] = pt(side * 0.085, 0.31, 0.12);
        this.box(pants, tx, ty, tz, 0.105 * s, 0.11 * s, 0.24 * s, ry, 0, 0, false, false);
        const [cx2, cy2, cz2] = pt(side * 0.085, 0.16, 0.22);
        this.box(pants, cx2, cy2, cz2, 0.095 * s, 0.24 * s, 0.1 * s, ry, 0, 0, false, false);
        const [sx2, sy2, sz2] = pt(side * 0.085, 0.04, 0.24);
        this.box(shoe, sx2, sy2, sz2, 0.1 * s, 0.07 * s, 0.15 * s, ry, 0, 0, false, false);
      } else {
        const strideZ = isWalk ? side * 0.09 : 0;
        const [lx, ly, lz] = pt(side * 0.075, 0.23, strideZ);
        this.cyl(pants, lx, ly, lz, 0.058 * s, 0.4 * s, 6, ry, isWalk ? -side * 0.32 : 0, 0, false, false);
        const [sx2, sy2, sz2] = pt(side * 0.075, 0.04, strideZ + 0.03);
        this.box(shoe, sx2, sy2, sz2, 0.105 * s, 0.07 * s, 0.16 * s, ry, 0, 0, false, false);
      }
    }

    // Sculpted torso (shirt/jacket)
    const [bx, by, bz] = pt(0, hipY + 0.2, 0);
    this.box(shirt, bx, by, bz, 0.31 * s, 0.38 * s, 0.18 * s, ry, 0, 0, false, false);

    // Arms & skin-tone hands
    for (const side of [-1, 1]) {
      const armPitch = pose === 'wave' && side === 1 ? -2.3 : isWalk ? side * 0.32 : 0.08;
      const ayOff = pose === 'wave' && side === 1 ? 0.37 : 0.19;
      const azOff = pose === 'wave' && side === 1 ? 0.06 : isWalk ? -side * 0.06 : 0.02;
      const [ax, ay, az] = pt(side * 0.2, hipY + ayOff, azOff);
      this.cyl(shirt, ax, ay, az, 0.048 * s, 0.26 * s, 6, ry, armPitch, side * 0.08, false, false);
      const [hx, hy, hz] = pt(side * 0.21, hipY + (pose === 'wave' && side === 1 ? 0.5 : 0.04), azOff + 0.02);
      this.sphere(skin, hx, hy, hz, 0.085 * s, 0.085 * s, 0.085 * s, false, false);
    }

    // Head & sculpted hair cap
    const [hx, hy, hz] = pt(0, hipY + 0.5, 0.01);
    this.sphere(skin, hx, hy, hz, 0.24 * s, 0.25 * s, 0.24 * s, false, false);
    const [hrx, hry, hrz] = pt(0, hipY + 0.54, -0.025);
    this.sphere(hair, hrx, hry, hrz, 0.255 * s, 0.22 * s, 0.255 * s, false, false);
  }

  // Steel-framed rooftop advertisement billboard with A-frame struts, dark cabinet back & gooseneck top lamps
  addRooftopBillboard(x, y, z, w = 0.34, h = 0.17, ry = 0, adTex = 'adTech') {
    const pal = this.pal;
    const frame = pal.std('#1E293B', 0.42, 0.58);
    const trim = pal.std('#94A3B8', 0.34, 0.62);
    const adMat = pal.textured(adTex, {
      roughness: 0.28,
      metalness: 0.06,
      emissiveTex: 'self',
      emissiveColor: '#FFFFFF',
      baseEmissive: 0.26,
      nightScale: 0.72,
    });
    const lampGlow = pal.std('#FFFBEB', 0.2, 0.1, { emissive: '#FEF08A', emissiveIntensity: 0.65, nightWindow: true, baseEmissive: 0.35, nightScale: 0.9 });
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const pt = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];

    const legH = 0.062;
    const boardY = legH + h * 0.5;
    // Vertical steel legs & slim base gussets (centered so both front & back graphic faces stay 100% unobstructed!)
    for (const sx of [-w * 0.34, w * 0.34]) {
      const [lx, ly, lz] = pt(sx, legH * 0.5 + h * 0.25, 0);
      this.box(frame, lx, ly, lz, 0.016, legH + h * 0.5, 0.016, ry);
      const [fx0, fy0, fz0] = pt(sx, 0.008, 0);
      this.box(trim, fx0, fy0, fz0, 0.032, 0.014, 0.038, ry, 0, 0, false, false);
    }
    // Outer beveled billboard cabinet & crisp silver rim
    const [bx, by, bz] = pt(0, boardY, 0);
    this.box(frame, bx, by, bz, w + 0.024, h + 0.024, 0.02, ry);
    this.box(trim, bx, by + h * 0.5 + 0.012, bz, w + 0.03, 0.008, 0.026, ry, 0, 0, false, false);
    this.box(trim, bx, by - h * 0.5 - 0.012, bz, w + 0.03, 0.008, 0.026, ry, 0, 0, false, false);
    // Double-sided crisp illuminated advertisement planes (+Z front & -Z back) so 360° orbit never shows a blank gray back!
    const [px, py, pz] = pt(0, boardY, 0.012);
    this.addGeo(UNIT_PLANE_Z, adMat, px, py, pz, w, h, 1, ry, 0, 0, false, false);
    const [rx, ry2, rz] = pt(0, boardY, -0.012);
    this.addGeo(UNIT_PLANE_Z, adMat, rx, ry2, rz, w, h, 1, ry + Math.PI, 0, 0, false, false);
    // Miniature overhanging gooseneck billboard floodlights on both front & rear crowns
    for (const side of [1, -1]) {
      for (const gx of [-w * 0.28, w * 0.28]) {
        const [ax, ay, az] = pt(gx, boardY + h * 0.5 + 0.016, side * 0.022);
        this.box(frame, ax, ay, az, 0.008, 0.008, 0.038, ry, 0, 0, false, false);
        const [fx, fy, fz] = pt(gx, boardY + h * 0.5 + 0.008, side * 0.04);
        this.box(lampGlow, fx, fy, fz, 0.024, 0.008, 0.014, ry, side * 0.35, 0, false, false);
      }
    }
  }

  // Flush wall-mounted digital LED billboard / storefront fascia lightbox
  addWallBillboard(x, y, z, w = 0.28, h = 0.14, ry = 0, adTex = 'adTech', baseEmissive = 0.28) {
    const pal = this.pal;
    const frame = pal.std('#1E293B', 0.38, 0.6);
    const adMat = pal.textured(adTex, {
      roughness: 0.24,
      metalness: 0.08,
      emissiveTex: 'self',
      emissiveColor: '#FFFFFF',
      baseEmissive,
      nightScale: 0.78,
    });
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const pt = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];

    const [bx, by, bz] = pt(0, 0, 0);
    this.box(frame, bx, by, bz, w + 0.018, h + 0.018, 0.016, ry, 0, 0, false, false);
    const [px, py, pz] = pt(0, 0, 0.01);
    this.addGeo(UNIT_PLANE_Z, adMat, px, py, pz, w, h, 1, ry, 0, 0, false, false);
  }

  // Double-sided vertical glowing blade / neon skyscraper ad banner with steel mounting brackets
  addVerticalBanner(x, y, z, w = 0.095, h = 0.34, ry = 0, adTex = 'adFashion') {
    const pal = this.pal;
    const frame = pal.std('#1E293B', 0.38, 0.62);
    const adMat = pal.textured(adTex, {
      roughness: 0.22,
      metalness: 0.08,
      emissiveTex: 'self',
      emissiveColor: '#FFFFFF',
      baseEmissive: 0.3,
      nightScale: 0.82,
    });
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const pt = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];

    // Mounting arms extending outward from building wall (local -X -> +X)
    for (const oy of [-h * 0.36, h * 0.36]) {
      const [mx, my, mz] = pt(-w * 0.5 - 0.018, oy, 0);
      this.box(frame, mx, my, mz, 0.036, 0.012, 0.012, ry, 0, 0, false, false);
    }
    const [bx, by, bz] = pt(0, 0, 0);
    this.box(frame, bx, by, bz, w + 0.014, h + 0.016, 0.018, ry);
    // Front (+Z) & Back (-Z) illuminated faces so vertical blade reads from both directions along the street!
    const [fx, fy, fz] = pt(0, 0, 0.011);
    this.addGeo(UNIT_PLANE_Z, adMat, fx, fy, fz, w, h, 1, ry, 0, 0, false, false);
    const [rx, ry2, rz] = pt(0, 0, -0.011);
    this.addGeo(UNIT_PLANE_Z, adMat, rx, ry2, rz, w, h, 1, ry + Math.PI, 0, 0, false, false);
  }

  // Lightweight feathered contact ambient-occlusion ground shadow skirt (grounds plinths, walls & trees cleanly)
  addContactAo(x, y, z, w = 0.92, d = w, opacity = 0.4, ry = 0) {
    const aoMat = this.pal.textured('contactAo', {
      autoPbr: false,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.addGeo(UNIT_PLANE_XZ, aoMat, x, y + 0.004, z, w, 1, d, ry, 0, 0, false, false);
  }

  // Lush painterly organic miniature trees with foliageCanopy PBR skin + contact AO pad
  addMiniTree(x, y, z, scale = 1, kind = 'oak') {
    const pal = this.pal;
    const trunk = pal.std('#6D4930', 0.92, 0.02);
    const leaf = (color, roughness = 0.86) =>
      pal.textured('foliageCanopy', { color, roughness, metalness: 0.01, bumpScale: 0.026, envMapIntensity: 0.62 });
    this.addContactAo(x, y, z, 0.26 * scale, 0.26 * scale, 0.28);
    if (kind === 'palm') {
      this.cyl(trunk, x, y + 0.14 * scale, z, 0.019 * scale, 0.28 * scale, 6, 0, 0.1, 0.06);
      const frond = leaf('#318442', 0.82);
      const frondHi = leaf('#4F9E4C', 0.8);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6 + 0.25;
        this.box(
          i % 2 === 0 ? frond : frondHi,
          x + Math.cos(a) * 0.085 * scale,
          y + 0.275 * scale,
          z + Math.sin(a) * 0.085 * scale,
          0.17 * scale,
          0.02 * scale,
          0.052 * scale,
          -a,
          0,
          -0.28
        );
      }
      return;
    }
    if (kind === 'cypress') {
      this.cyl(trunk, x, y + 0.045 * scale, z, 0.018 * scale, 0.09 * scale, 6);
      this.addGeo(UNIT_CONE_8, leaf('#245E2D', 0.88), x, y + 0.2 * scale, z, 0.125 * scale, 0.28 * scale, 0.125 * scale);
      this.sphere(leaf('#36763A', 0.86), x, y + 0.11 * scale, z, 0.11 * scale, 0.1 * scale, 0.11 * scale);
      return;
    }
    this.cyl(trunk, x, y + 0.075 * scale, z, 0.023 * scale, 0.15 * scale, 6);
    if (kind === 'cherry') {
      const pink = leaf('#EE8CAE', 0.82);
      const soft = leaf('#FCE2EC', 0.78);
      const deep = leaf('#D8668F', 0.84);
      this.sphere(deep, x, y + 0.17 * scale, z, 0.2 * scale, 0.14 * scale, 0.2 * scale);
      this.sphere(pink, x + 0.045 * scale, y + 0.215 * scale, z - 0.03 * scale, 0.16 * scale, 0.13 * scale, 0.16 * scale);
      this.sphere(soft, x - 0.045 * scale, y + 0.22 * scale, z + 0.035 * scale, 0.14 * scale, 0.12 * scale, 0.14 * scale);
      this.sphere(pink, x, y + 0.25 * scale, z, 0.12 * scale, 0.1 * scale, 0.12 * scale);
    } else if (kind === 'gold') {
      const amber = leaf('#CC7F22', 0.84);
      const sun = leaf('#E9B340', 0.8);
      this.sphere(amber, x, y + 0.18 * scale, z, 0.2 * scale, 0.15 * scale, 0.2 * scale);
      this.sphere(sun, x + 0.045 * scale, y + 0.225 * scale, z - 0.03 * scale, 0.14 * scale, 0.12 * scale, 0.14 * scale);
      this.sphere(sun, x - 0.04 * scale, y + 0.2 * scale, z + 0.035 * scale, 0.12 * scale, 0.1 * scale, 0.12 * scale);
    } else {
      const leafDark = leaf('#2F6E31', 0.88);
      const leafMid = leaf('#498B3B', 0.86);
      const leafLight = leaf('#6DA84B', 0.84);
      this.sphere(leafDark, x, y + 0.175 * scale, z, 0.2 * scale, 0.15 * scale, 0.2 * scale);
      this.sphere(leafMid, x + 0.048 * scale, y + 0.215 * scale, z - 0.032 * scale, 0.145 * scale, 0.12 * scale, 0.145 * scale);
      this.sphere(leafLight, x - 0.048 * scale, y + 0.21 * scale, z + 0.03 * scale, 0.13 * scale, 0.11 * scale, 0.13 * scale);
    }
  }

  // Merged-geometry architectural detail helpers (zero extra draw calls per building!)
  addRooftopHvac(x, y, z, scale = 1, ry = 0) {
    const pal = this.pal;
    const body = pal.std('#CFD8E3', 0.56, 0.3);
    const dark = pal.std('#334155', 0.5, 0.45);
    const duct = pal.std('#94A3B8', 0.46, 0.42);
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const pt = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];

    const [bx, by, bz] = pt(0, 0.022 * scale, 0);
    this.box(body, bx, by, bz, 0.095 * scale, 0.044 * scale, 0.062 * scale, ry);
    // Louvered dark side vents & twin top fan grilles
    for (const fx of [-0.024, 0.024]) {
      const [gx, gy, gz] = pt(fx * scale, 0.045 * scale, 0);
      this.cyl(dark, gx, gy, gz, 0.017 * scale, 0.008 * scale, 8, ry, 0, 0, false, false);
    }
    const [vx, vy, vz] = pt(0, 0.022 * scale, 0.032 * scale);
    this.box(dark, vx, vy, vz, 0.072 * scale, 0.022 * scale, 0.006 * scale, ry, 0, 0, false, false);
    // Galvanized supply duct elbow
    const [dx, dy, dz] = pt(0.058 * scale, 0.018 * scale, -0.008 * scale);
    this.box(duct, dx, dy, dz, 0.03 * scale, 0.022 * scale, 0.022 * scale, ry);
  }

  addPergola(x, y, z, w = 0.16, d = 0.12, h = 0.085, woodColor = '#A46A3D', ry = 0) {
    const pal = this.pal;
    const timber = pal.std(woodColor, 0.72, 0.06);
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const pt = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];

    const hw = w * 0.5 - 0.008;
    const hd = d * 0.5 - 0.008;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const [px, py, pz] = pt(sx * hw, h * 0.5, sz * hd);
        this.box(timber, px, py, pz, 0.013, h, 0.013, ry);
      }
    }
    for (const sz of [-1, 1]) {
      const [bx, by, bz] = pt(0, h, sz * hd);
      this.box(timber, bx, by, bz, w + 0.016, 0.014, 0.015, ry);
    }
    const slats = 5;
    for (let i = 0; i < slats; i++) {
      const ox = -hw + (hw * 2 * i) / (slats - 1);
      const [rx, ry2, rz] = pt(ox, h + 0.008, 0);
      this.box(timber, rx, ry2, rz, 0.011, 0.009, d + 0.018, ry);
    }
  }

  addPlanterBox(x, y, z, w = 0.11, d = 0.042, h = 0.034, flowerColor = '#F472B6', ry = 0) {
    const pal = this.pal;
    const pot = pal.std('#EDE6DA', 0.74, 0.04);
    const bush = pal.std('#47A230', 0.82, 0.02);
    const bloom = flowerColor ? pal.std(flowerColor, 0.65, 0.05) : null;
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const pt = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];

    const [px, py, pz] = pt(0, h * 0.5, 0);
    this.box(pot, px, py, pz, w, h, d, ry);
    const [fx, fy, fz] = pt(0, h + 0.014, 0);
    this.box(bush, fx, fy, fz, w * 0.86, 0.028, d * 0.78, ry, 0, 0, false, false);
    if (bloom) {
      for (const ox of [-w * 0.28, 0, w * 0.28]) {
        const [bx, by, bz] = pt(ox, h + 0.03, 0);
        this.sphere(bloom, bx, by, bz, 0.016, 0.012, 0.016, false, false);
      }
    }
  }

  addBench(x, y, z, ry = 0, scale = 1) {
    const pal = this.pal;
    const timber = pal.std('#B47744', 0.74, 0.05);
    const leg = pal.std('#334155', 0.45, 0.45);
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const pt = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];

    const [sx, sy, sz] = pt(0, 0.016 * scale, 0);
    this.box(timber, sx, sy, sz, 0.068 * scale, 0.008 * scale, 0.026 * scale, ry, 0, 0, false, true);
    const [bx, by, bz] = pt(0, 0.03 * scale, -0.011 * scale);
    this.box(timber, bx, by, bz, 0.068 * scale, 0.018 * scale, 0.006 * scale, ry, -0.18, 0, false, false);
    for (const lx of [-0.026, 0.026]) {
      const [px, py, pz] = pt(lx * scale, 0.009 * scale, 0);
      this.box(leg, px, py, pz, 0.007 * scale, 0.018 * scale, 0.024 * scale, ry, 0, 0, false, false);
    }
  }

  addBollardLamp(x, y, z, scale = 1) {
    const pal = this.pal;
    const post = pal.std('#334155', 0.42, 0.48);
    const glow = pal.std('#FEF08A', 0.25, 0.08, { emissive: '#FDE047', emissiveIntensity: 0.9, nightWindow: true });
    this.cyl(post, x, y + 0.022 * scale, z, 0.007 * scale, 0.044 * scale, 6, 0, 0, 0, false, false);
    this.cyl(glow, x, y + 0.046 * scale, z, 0.0085 * scale, 0.012 * scale, 6, 0, 0, 0, false, false);
    this.cyl(post, x, y + 0.054 * scale, z, 0.011 * scale, 0.005 * scale, 6, 0, 0, 0, false, false);
  }

  // Register a factory `(group, pal, animated, gx, gy)` that builds dynamic animated sub-parts per instance
  addAnimated(factory) {
    this._animFactories.push(factory);
  }

  compile() {
    const buckets = [];
    for (const b of this._buckets.values()) {
      buckets.push({
        geo: mergeBucketGeometries(b.entries),
        mat: b.mat,
        cast: b.cast,
        receive: b.receive,
      });
    }
    return { buckets, animFactories: this._animFactories };
  }
}

export function instantiateTemplate(tpl, pal, gx = 0, gy = 0) {
  const g = new Group();
  for (let i = 0; i < tpl.buckets.length; i++) {
    const b = tpl.buckets[i];
    const m = new Mesh(b.geo, b.mat);
    m.castShadow = b.cast;
    m.receiveShadow = b.receive;
    g.add(m);
  }
  const animated = [];
  for (let i = 0; i < tpl.animFactories.length; i++) {
    tpl.animFactories[i](g, pal, animated, gx, gy);
  }
  g.userData.animated = animated;
  return g;
}

// Standalone helper for animated sub-part meshes
export function makeMesh(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0, cast = true, receive = true) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  if (ry) m.rotation.y = ry;
  if (rx) m.rotation.x = rx;
  if (rz) m.rotation.z = rz;
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}
