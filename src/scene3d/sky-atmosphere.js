// Vivid 3D Volumetric Cumulus Clouds & Articulated Instanced Bird Flocks for 理想之城 · POCKET MAYOR
// Zero external asset bloat; smooth vertex-colored seamless cumulus archetypes + 4-draw-call articulated gull/swallow flocks
import {
  Group,
  Mesh,
  InstancedMesh,
  Sprite,
  SpriteMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  ConeGeometry,
  MeshLambertMaterial,
  MeshStandardMaterial,
  MeshBasicMaterial,
  Object3D,
  Color,
  Vector3,
  Matrix4,
  Quaternion,
  Euler,
  DoubleSide,
} from 'three';

const MAX_BIRDS = 28;

// Reusable scratch math objects (zero per-frame heap churn)
const _vA = new Vector3();
const _vB = new Vector3();
const _vC = new Vector3();
const _vDir = new Vector3();
const _vToCloud = new Vector3();
const _col = new Color();
const _colLow = new Color();
const _colMid = new Color();
const _colHigh = new Color();
const _colRim = new Color();
const _cTmp = new Color();
const _dummy = new Object3D();
const _birdMat = new Matrix4();
const _wingLocal = new Matrix4();
const _wingWorld = new Matrix4();
const _quat = new Quaternion();
const _euler = new Euler(0, 0, 0, 'YXZ');
const _pos = new Vector3();
const _scl = new Vector3();

const _DAY_LOW = new Color('#B5DCF8');
const _DAY_MID = new Color('#EFF7FE');
const _DAY_HIGH = new Color('#FFFDF7');
const _DAY_RIM = new Color('#FFFFFF');

const _DUSK_LOW = new Color('#625890');
const _DUSK_MID = new Color('#F29186');
const _DUSK_HIGH = new Color('#FFDFAA');
const _DUSK_RIM = new Color('#FFEBC4');

const _NIGHT_LOW = new Color('#3C547A');
const _NIGHT_MID = new Color('#7496C2');
const _NIGHT_HIGH = new Color('#B6CEE8');
const _NIGHT_RIM = new Color('#CBDDF2');

const _SUN_DIR = new Vector3(0.56, 0.72, 0.41).normalize();

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// =========================================================================
// 1. Sculpted 3D Volumetric Cumulus Cloud Archetypes (4 organic shapes, 9–16 lobes)
// =========================================================================
const CLOUD_ARCHETYPE_LOBES = [
  // Archetype 0: Classic fair-weather puffy cumulus (11 lobes)
  [
    [-1.75, -0.18, 0.12, 1.12, 0.62, 0.96],
    [-0.92, -0.14, 0.42, 1.24, 0.72, 1.06],
    [0.05, -0.12, 0.18, 1.42, 0.78, 1.18],
    [1.06, -0.15, 0.34, 1.22, 0.68, 1.02],
    [1.82, -0.22, -0.05, 1.02, 0.56, 0.88],
    [-0.78, -0.16, -0.46, 1.16, 0.66, 0.98],
    [0.58, -0.18, -0.48, 1.22, 0.68, 1.02],
    [-0.86, 0.44, 0.04, 0.98, 0.76, 0.88],
    [0.12, 0.68, -0.04, 1.18, 0.94, 1.04],
    [0.98, 0.38, 0.06, 0.94, 0.72, 0.86],
    [-0.22, 0.96, 0.08, 0.74, 0.62, 0.68],
  ],
  // Archetype 1: Soaring cumulus tower / billowing castle cloud (14 lobes)
  [
    [-2.05, -0.22, 0.08, 1.16, 0.6, 1.02],
    [-1.12, -0.16, 0.52, 1.32, 0.72, 1.12],
    [0.02, -0.14, 0.32, 1.52, 0.82, 1.28],
    [1.18, -0.16, 0.44, 1.28, 0.7, 1.08],
    [2.08, -0.24, 0.02, 1.08, 0.58, 0.94],
    [-1.08, -0.18, -0.52, 1.24, 0.68, 1.06],
    [0.16, -0.16, -0.58, 1.38, 0.74, 1.16],
    [1.24, -0.2, -0.46, 1.18, 0.64, 0.98],
    [-1.05, 0.42, 0.02, 1.04, 0.78, 0.94],
    [-0.12, 0.74, 0.14, 1.26, 1.02, 1.12],
    [0.96, 0.48, -0.04, 1.06, 0.82, 0.96],
    [0.24, 1.12, -0.06, 0.96, 0.86, 0.88],
    [-0.56, 0.96, -0.12, 0.78, 0.68, 0.74],
    [0.08, 1.46, 0.04, 0.68, 0.58, 0.64],
  ],
  // Archetype 2: Elongated breezy trade-wind cumulus bank (12 lobes)
  [
    [-2.65, -0.22, 0.05, 1.18, 0.54, 0.92],
    [-1.62, -0.16, 0.34, 1.32, 0.64, 1.02],
    [-0.45, -0.14, 0.16, 1.46, 0.7, 1.08],
    [0.72, -0.15, 0.32, 1.38, 0.68, 1.04],
    [1.82, -0.18, 0.14, 1.26, 0.6, 0.96],
    [2.72, -0.24, -0.08, 1.04, 0.5, 0.84],
    [-1.35, -0.18, -0.38, 1.22, 0.6, 0.94],
    [0.12, -0.16, -0.44, 1.34, 0.64, 1.02],
    [1.42, -0.2, -0.36, 1.16, 0.56, 0.92],
    [-1.12, 0.36, 0.04, 1.02, 0.68, 0.88],
    [0.18, 0.54, -0.02, 1.18, 0.8, 0.96],
    [1.36, 0.34, 0.06, 0.96, 0.64, 0.82],
  ],
  // Archetype 3: Grand horizon cumulus cluster for mountain & ocean skyline (16 lobes)
  [
    [-3.15, -0.26, 0.12, 1.38, 0.68, 1.18],
    [-2.02, -0.18, 0.62, 1.56, 0.8, 1.32],
    [-0.68, -0.14, 0.42, 1.72, 0.88, 1.42],
    [0.78, -0.14, 0.56, 1.66, 0.84, 1.38],
    [2.12, -0.18, 0.34, 1.48, 0.76, 1.24],
    [3.18, -0.26, -0.04, 1.24, 0.62, 1.06],
    [-1.88, -0.2, -0.64, 1.48, 0.76, 1.26],
    [-0.36, -0.16, -0.74, 1.64, 0.84, 1.36],
    [1.14, -0.18, -0.66, 1.54, 0.78, 1.28],
    [2.38, -0.22, -0.52, 1.32, 0.66, 1.12],
    [-1.82, 0.5, 0.06, 1.24, 0.88, 1.08],
    [-0.56, 0.82, 0.14, 1.44, 1.12, 1.24],
    [0.84, 0.72, -0.06, 1.36, 1.02, 1.18],
    [2.04, 0.44, 0.04, 1.12, 0.78, 0.98],
    [-0.24, 1.38, -0.04, 1.04, 0.92, 0.94],
    [0.72, 1.24, 0.1, 0.92, 0.82, 0.86],
  ],
];

function buildCloudArchetype(lobes, seed) {
  const baseSphere = new SphereGeometry(1, 14, 10);
  const posAttr = baseSphere.getAttribute('position');
  const normAttr = baseSphere.getAttribute('normal');
  const idxAttr = baseSphere.getIndex();
  const triCount = idxAttr ? idxAttr.count : posAttr.count;
  const baseFloor = -0.34;

  const keptPos = [];
  const keptLocalNorm = [];

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  const evalVert = (lobe, vi, outP, outN) => {
    const [lx, ly, lz, rx, ry, rz] = lobe;
    const ux = posAttr.getX(vi);
    const uy = posAttr.getY(vi);
    const uz = posAttr.getZ(vi);
    const nx = normAttr.getX(vi);
    const ny = normAttr.getY(vi);
    const nz = normAttr.getZ(vi);

    let vx = lx + ux * rx;
    let vy = ly + uy * ry;
    let vz = lz + uz * rz;

    // Gentle deterministic organic cotton-billow displacement
    const wave =
      0.052 * Math.sin(vx * 2.05 + seed * 1.7) * Math.cos(vz * 1.85 - seed * 0.9) +
      0.032 * Math.sin(vy * 3.1 + vx * 1.35 + seed);
    vx += nx * wave * rx;
    vy += ny * wave * ry * 0.85;
    vz += nz * wave * rz;

    // Smooth flat-bottomed cumulus condensation base
    if (vy < baseFloor) {
      vy = baseFloor + (vy - baseFloor) * 0.22;
    }

    outP.set(vx, vy, vz);
    outN.set(nx / rx, (vy < baseFloor + 0.05 ? Math.min(ny, -0.55) : ny) / ry, nz / rz).normalize();
  };

  const p0 = new Vector3(), p1 = new Vector3(), p2 = new Vector3();
  const n0 = new Vector3(), n1 = new Vector3(), n2 = new Vector3();

  for (let li = 0; li < lobes.length; li++) {
    const lobe = lobes[li];
    for (let i = 0; i < triCount; i += 3) {
      const i0 = idxAttr ? idxAttr.getX(i) : i;
      const i1 = idxAttr ? idxAttr.getX(i + 1) : i + 1;
      const i2 = idxAttr ? idxAttr.getX(i + 2) : i + 2;

      evalVert(lobe, i0, p0, n0);
      evalVert(lobe, i1, p1, n1);
      evalVert(lobe, i2, p2, n2);

      // Watertight interior-triangle culling: only discard if ALL 3 vertices AND centroid lie strictly inside another lobe
      const cx = (p0.x + p1.x + p2.x) / 3;
      const cy = (p0.y + p1.y + p2.y) / 3;
      const cz = (p0.z + p1.z + p2.z) / 3;
      let buried = false;
      for (let oi = 0; oi < lobes.length; oi++) {
        if (oi === li) continue;
        const [ox, oy, oz, orx, ory, orz] = lobes[oi];
        const inLobe = (px, py, pz) => {
          const dx = (px - ox) / orx;
          const dy = (py - oy) / ory;
          const dz = (pz - oz) / orz;
          return dx * dx + dy * dy + dz * dz < 0.96;
        };
        if (inLobe(cx, cy, cz) && inLobe(p0.x, p0.y, p0.z) && inLobe(p1.x, p1.y, p1.z) && inLobe(p2.x, p2.y, p2.z)) {
          buried = true;
          break;
        }
      }
      if (buried) continue;

      const pts = [p0, p1, p2];
      const nms = [n0, n1, n2];
      for (let k = 0; k < 3; k++) {
        const pt = pts[k];
        const nm = nms[k];
        keptPos.push(pt.x, pt.y, pt.z);
        keptLocalNorm.push(nm.x, nm.y, nm.z);
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
        if (pt.z < minZ) minZ = pt.z;
        if (pt.z > maxZ) maxZ = pt.z;
      }
    }
  }
  baseSphere.dispose();

  const vertCount = keptPos.length / 3;
  const positions = new Float32Array(keptPos);
  const normals = new Float32Array(keptPos.length);
  const colors = new Float32Array(keptPos.length);
  const shadeMeta = new Float32Array(vertCount * 3); // [h01, sunDot, rim]

  const envCx = (minX + maxX) * 0.5;
  const envCy = minY + (maxY - minY) * 0.36;
  const envCz = (minZ + maxZ) * 0.5;
  const envRx = Math.max(0.5, (maxX - minX) * 0.5);
  const envRy = Math.max(0.35, (maxY - minY) * 0.55);
  const envRz = Math.max(0.5, (maxZ - minZ) * 0.5);
  const invSpanY = 1 / Math.max(0.15, maxY - minY);

  for (let i = 0; i < vertCount; i++) {
    const o = i * 3;
    const vx = positions[o];
    const vy = positions[o + 1];
    const vz = positions[o + 2];

    // Blend local billow normal (32%) with smooth macro cloud-hull normal (68%) for seamless painterly volume
    const ex = (vx - envCx) / envRx;
    const ey = (vy - envCy) / envRy;
    const ez = (vz - envCz) / envRz;
    const elen = Math.hypot(ex, ey, ez) || 1;
    const hnx = ex / elen;
    const hny = ey / elen;
    const hnz = ez / elen;

    const bnx = keptLocalNorm[o] * 0.32 + hnx * 0.68;
    const bny = keptLocalNorm[o + 1] * 0.32 + hny * 0.68;
    const bnz = keptLocalNorm[o + 2] * 0.32 + hnz * 0.68;
    const blen = Math.hypot(bnx, bny, bnz) || 1;
    const nx = bnx / blen;
    const ny = bny / blen;
    const nz = bnz / blen;

    normals[o] = nx;
    normals[o + 1] = ny;
    normals[o + 2] = nz;

    const h01 = clamp((vy - minY) * invSpanY, 0, 1);
    const sunDot = clamp((nx * _SUN_DIR.x + ny * _SUN_DIR.y + nz * _SUN_DIR.z) * 0.5 + 0.5, 0, 1);
    const rim = clamp(Math.pow(1 - Math.abs(ny), 1.35) * (0.4 + 0.6 * sunDot) * (0.3 + 0.7 * h01), 0, 1);

    shadeMeta[o] = h01;
    shadeMeta[o + 1] = sunDot;
    shadeMeta[o + 2] = rim;
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.computeBoundingSphere();

  return {
    geo,
    shadeMeta,
    vertCount,
    halfW: envRx,
    halfH: (maxY - minY) * 0.5,
    halfD: envRz,
  };
}

function paintCloudArchetypeColors(arch, mode, night) {
  if (mode === 'dusk') {
    _colLow.copy(_DUSK_LOW);
    _colMid.copy(_DUSK_MID);
    _colHigh.copy(_DUSK_HIGH);
    _colRim.copy(_DUSK_RIM);
  } else {
    const n = clamp(night, 0, 1);
    _colLow.copy(_DAY_LOW).lerp(_NIGHT_LOW, n);
    _colMid.copy(_DAY_MID).lerp(_NIGHT_MID, n);
    _colHigh.copy(_DAY_HIGH).lerp(_NIGHT_HIGH, n);
    _colRim.copy(_DAY_RIM).lerp(_NIGHT_RIM, n);
  }

  const colAttr = arch.geo.getAttribute('color');
  const arr = colAttr.array;
  const meta = arch.shadeMeta;
  const count = arch.vertCount;
  const rimBoost = mode === 'dusk' ? 0.52 : 0.24;

  for (let i = 0; i < count; i++) {
    const o = i * 3;
    const h01 = meta[o];
    const sunDot = meta[o + 1];
    const rim = meta[o + 2];

    const lit = clamp(h01 * 0.64 + sunDot * 0.36, 0, 1);
    if (lit < 0.48) {
      _cTmp.copy(_colLow).lerp(_colMid, lit / 0.48);
    } else {
      _cTmp.copy(_colMid).lerp(_colHigh, (lit - 0.48) / 0.52);
    }
    if (rim > 0.01) {
      _cTmp.lerp(_colRim, clamp(rim * rimBoost, 0, 0.65));
    }
    arr[o] = _cTmp.r;
    arr[o + 1] = _cTmp.g;
    arr[o + 2] = _cTmp.b;
  }
  colAttr.needsUpdate = true;
}

// =========================================================================
// 2. Sculpted Articulated 3D Flying Bird Geometries (Body, Beak, WingL, WingR)
// =========================================================================
function pushColoredTri(posOut, colOut, a, b, c, ca, cb, cc) {
  posOut.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  colOut.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
}

function appendColoredSphere(posOut, colOut, cx, cy, cz, rx, ry, rz, topCol, botCol, segW = 8, segH = 6, taperBack = false) {
  const g = new SphereGeometry(1, segW, segH);
  const pa = g.getAttribute('position');
  const ia = g.getIndex();
  const cnt = ia ? ia.count : pa.count;
  const c0 = new Color();
  const c1 = new Color();
  const c2 = new Color();
  const xform = (vi) => {
    const ux = pa.getX(vi);
    const uy = pa.getY(vi);
    const uz = pa.getZ(vi);
    const pinch = taperBack && uz < 0 ? 1 + uz * 0.42 : 1;
    return [cx + ux * rx * pinch, cy + uy * ry * pinch, cz + uz * rz, clamp(uy * 0.5 + 0.5, 0, 1)];
  };
  for (let i = 0; i < cnt; i += 3) {
    const a = xform(ia ? ia.getX(i) : i);
    const b = xform(ia ? ia.getX(i + 1) : i + 1);
    const c = xform(ia ? ia.getX(i + 2) : i + 2);
    c0.copy(botCol).lerp(topCol, a[3]);
    c1.copy(botCol).lerp(topCol, b[3]);
    c2.copy(botCol).lerp(topCol, c[3]);
    pushColoredTri(posOut, colOut, a, b, c, c0, c1, c2);
  }
  g.dispose();
}

function buildBirdGeometryPack() {
  // A) Tapered vertex-colored fuselage + head + neck + fanned tail
  const bodyPos = [];
  const bodyCol = [];
  const whiteTop = new Color('#FFFFFF');
  const pearlBot = new Color('#E8EFF6');
  const mantle = new Color('#DCE6F0');
  const tailTip = new Color('#1E293B');

  appendColoredSphere(bodyPos, bodyCol, 0, 0.0, 0.0, 0.044, 0.036, 0.138, mantle, whiteTop, 10, 7, true);
  appendColoredSphere(bodyPos, bodyCol, 0, 0.012, 0.092, 0.03, 0.028, 0.048, whiteTop, pearlBot, 7, 5, false);
  appendColoredSphere(bodyPos, bodyCol, 0, 0.022, 0.132, 0.031, 0.029, 0.039, whiteTop, pearlBot, 8, 6, false);

  // Fanned tail feathers (tapered dual-surface chevron extending along -Z with crisp dark tail-band)
  const tL0 = [-0.022, 0.004, -0.105];
  const tR0 = [0.022, 0.004, -0.105];
  const tC0 = [0.0, 0.01, -0.105];
  const tL1 = [-0.056, 0.006, -0.225];
  const tR1 = [0.056, 0.006, -0.225];
  const tC1 = [0.0, 0.011, -0.24];
  pushColoredTri(bodyPos, bodyCol, tL0, tC0, tC1, mantle, whiteTop, tailTip);
  pushColoredTri(bodyPos, bodyCol, tL0, tC1, tL1, mantle, tailTip, tailTip);
  pushColoredTri(bodyPos, bodyCol, tC0, tR0, tR1, whiteTop, mantle, tailTip);
  pushColoredTri(bodyPos, bodyCol, tC0, tR1, tC1, whiteTop, tailTip, tailTip);

  const body = new BufferGeometry();
  body.setAttribute('position', new Float32BufferAttribute(bodyPos, 3));
  body.setAttribute('color', new Float32BufferAttribute(bodyCol, 3));
  body.computeVertexNormals();
  body.computeBoundingSphere();

  // B) Pointed warm golden-amber beak projecting forward from head (+Z)
  const beak = new ConeGeometry(0.018, 0.074, 6);
  beak.rotateX(Math.PI / 2);
  beak.translate(0, 0.018, 0.19);
  beak.computeVertexNormals();

  // C) Independently pivoting cambered swept-back gull wings (left = -X, right = +X) with crisp #1E293B charcoal wingtips
  const buildWing = (side) => {
    // Span ribs: [xDist, yArch, zLead, zTrail, thickness, hexColor]
    const ribs = [
      [0.0, 0.0, 0.052, -0.054, 0.017, '#FFFFFF'],
      [0.118, 0.025, 0.064, -0.044, 0.014, '#F4F8FC'],
      [0.214, 0.016, 0.02, -0.074, 0.01, '#DCE6F2'],
      [0.268, 0.006, -0.032, -0.104, 0.006, '#273549'],
      [0.336, -0.004, -0.112, -0.136, 0.002, '#1E293B'],
    ];

    const wPos = [];
    const wCol = [];
    const ringOf = (rib) => {
      const [xd, ya, zl, zt, th, hex] = rib;
      const x = side * xd;
      const zm = (zl + zt) * 0.52;
      return {
        col: new Color(hex),
        botCol: new Color(hex).multiplyScalar(0.88),
        lead: [x, ya, zl],
        top: [x, ya + th, zm],
        trail: [x, ya - th * 0.25, zt],
        bot: [x, ya - th * 0.55, zm],
      };
    };

    const rings = ribs.map(ringOf);
    const emitQuad = (pA, pB, pC, pD, cA, cB, cC, cD) => {
      if (side > 0) {
        pushColoredTri(wPos, wCol, pA, pB, pC, cA, cB, cC);
        pushColoredTri(wPos, wCol, pA, pC, pD, cA, cC, cD);
      } else {
        pushColoredTri(wPos, wCol, pA, pC, pB, cA, cC, cB);
        pushColoredTri(wPos, wCol, pA, pD, pC, cA, cD, cC);
      }
    };

    for (let i = 0; i < rings.length - 1; i++) {
      const r0 = rings[i];
      const r1 = rings[i + 1];
      // Upper front & rear airfoil camber
      emitQuad(r0.lead, r1.lead, r1.top, r0.top, r0.col, r1.col, r1.col, r0.col);
      emitQuad(r0.top, r1.top, r1.trail, r0.trail, r0.col, r1.col, r1.col, r0.col);
      // Lower underside
      emitQuad(r0.trail, r1.trail, r1.bot, r0.bot, r0.botCol, r1.botCol, r1.botCol, r0.botCol);
      emitQuad(r0.bot, r1.bot, r1.lead, r0.lead, r0.botCol, r1.botCol, r1.botCol, r0.botCol);
    }

    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(wPos, 3));
    g.setAttribute('color', new Float32BufferAttribute(wCol, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };

  return {
    body,
    beak,
    wingL: buildWing(-1),
    wingR: buildWing(1),
  };
}

// =========================================================================
// 3. SkyAtmosphere3D Controller (Volumetric Clouds + Articulated Bird Flocks)
// =========================================================================
export class SkyAtmosphere3D {
  constructor(pal) {
    this.pal = pal;
    this.root = new Group();
    this.cloudGroup = new Group();
    this.birdGroup = new Group();
    this.root.add(this.cloudGroup, this.birdGroup);

    this._ownedDisposables = [];
    this._lastPaletteMode = '';
    this._lastPaletteNight = -1;

    // 1) Build 4 sculpted volumetric cumulus archetypes
    this._archetypes = CLOUD_ARCHETYPE_LOBES.map((lobes, idx) => {
      const arch = buildCloudArchetype(lobes, idx * 2.13 + 0.7);
      this._ownedDisposables.push(arch.geo);
      return arch;
    });

    const wispTex = pal?.tex ? pal.tex.get('cloudWisp') : null;
    this._clouds = [];
    this._initClouds(wispTex);

    // 2) Build 4-draw-call articulated instanced bird flocks (~21 birds across 4 natural flocks)
    const bp = buildBirdGeometryPack();
    this._ownedDisposables.push(bp.body, bp.beak, bp.wingL, bp.wingR);

    this._birdBodyMat = new MeshStandardMaterial({
      color: '#FFFFFF',
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.04,
      emissive: new Color('#FFF8EB'),
      emissiveIntensity: 0.14,
      side: DoubleSide,
    });
    this._birdWingMat = new MeshStandardMaterial({
      color: '#FFFFFF',
      vertexColors: true,
      roughness: 0.66,
      metalness: 0.04,
      emissive: new Color('#FFF8EB'),
      emissiveIntensity: 0.14,
      side: DoubleSide,
    });
    this._birdBeakMat = new MeshStandardMaterial({
      color: '#FBBF24',
      roughness: 0.36,
      metalness: 0.06,
      emissive: new Color('#F59E0B'),
      emissiveIntensity: 0.32,
    });
    this._ownedDisposables.push(this._birdBodyMat, this._birdWingMat, this._birdBeakMat);

    const mkInst = (geo, mat) => {
      const m = new InstancedMesh(geo, mat, MAX_BIRDS);
      m.castShadow = false;
      m.receiveShadow = false;
      m.frustumCulled = false;
      m.count = 0;
      this.birdGroup.add(m);
      return m;
    };
    this.birdBody = mkInst(bp.body, this._birdBodyMat);
    this.birdBeak = mkInst(bp.beak, this._birdBeakMat);
    this.birdWingL = mkInst(bp.wingL, this._birdWingMat);
    this.birdWingR = mkInst(bp.wingR, this._birdWingMat);

    this._birds = [];
    this._initBirdFlocks();

    // Prime initial daytime cloud palette
    this._syncCloudPalette('day', 0);
  }

  _initClouds(wispTex) {
    // Shared depth-only prepass material: ensures ZERO inner-bubble overdraw seams even during smooth alpha fades!
    this._cloudDepthMat = new MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
      depthTest: true,
      transparent: true,
    });
    this._ownedDisposables.push(this._cloudDepthMat);

    // Layer A: Drifting fair-weather clouds across the outer 48x48 city, parks & coastal bay (y = 7.8..11.4)
    const citySpecs = [
      { x: 4, y: 8.2, z: 4, sx: 0.56, sy: 0.52, sz: 0.54, ry: 0.25, arch: 0, vx: 0.28, vz: 0.07, bob: 0.2 },
      { x: 38, y: 9.2, z: 4, sx: 0.62, sy: 0.56, sz: 0.58, ry: -0.4, arch: 1, vx: 0.26, vz: 0.07, bob: 0.24 },
      { x: 6, y: 9.6, z: 44, sx: 0.58, sy: 0.54, sz: 0.56, ry: 0.72, arch: 2, vx: 0.3, vz: 0.08, bob: 0.22 },
      { x: 48, y: 8.4, z: 46, sx: 0.6, sy: 0.54, sz: 0.58, ry: -0.85, arch: 0, vx: 0.28, vz: 0.08, bob: 0.18 },
      { x: 20, y: 10.6, z: 6, sx: 0.58, sy: 0.54, sz: 0.56, ry: 0.15, arch: 2, vx: 0.25, vz: 0.06, bob: 0.24 },
      { x: -4, y: 8.6, z: 22, sx: 0.56, sy: 0.52, sz: 0.54, ry: 1.05, arch: 0, vx: 0.3, vz: 0.08, bob: 0.2 },
      { x: 52, y: 9.4, z: 18, sx: 0.64, sy: 0.58, sz: 0.6, ry: -0.22, arch: 1, vx: 0.27, vz: 0.07, bob: 0.26 },
      { x: 28, y: 7.9, z: 54, sx: 0.68, sy: 0.6, sz: 0.64, ry: 0.48, arch: 2, vx: 0.32, vz: 0.09, bob: 0.22 },
      { x: 12, y: 11.2, z: 52, sx: 0.62, sy: 0.56, sz: 0.6, ry: -0.62, arch: 0, vx: 0.29, vz: 0.08, bob: 0.22 },
      { x: 42, y: 10.8, z: 32, sx: 0.54, sy: 0.5, sz: 0.52, ry: 1.32, arch: 0, vx: 0.28, vz: 0.08, bob: 0.2 },
    ];

    // Layer B: Multi-altitude distant horizon cumulus banks ringing the mountains (N/W) & ocean (S/E)
    // Lower horizon rim deck (y = 4.2..5.8) fills the upper sky band in low-pitch skyline views;
    // Upper cumulus deck (y = 8.8..13.8) crowns wide panoramas & macro orbits
    const horizonSpecs = [
      // Northern & NE skyline horizon rim (clearly framed above mountains & bay across x = -18..62)
      { x: -15, y: 4.8, z: -17, sx: 1.06, sy: 0.88, sz: 0.94, ry: 0.18, arch: 3, vx: 0.14, vz: 0.03 },
      { x: 0, y: 5.2, z: -19, sx: 1.18, sy: 0.98, sz: 1.02, ry: -0.14, arch: 1, vx: 0.13, vz: 0.02 },
      { x: 16, y: 4.7, z: -18, sx: 1.16, sy: 0.94, sz: 1.0, ry: 0.26, arch: 3, vx: 0.15, vz: 0.03 },
      { x: 32, y: 4.5, z: -17, sx: 1.14, sy: 0.92, sz: 0.98, ry: -0.22, arch: 2, vx: 0.14, vz: 0.02 },
      { x: 46, y: 4.2, z: -12, sx: 1.12, sy: 0.9, sz: 0.96, ry: -0.45, arch: 1, vx: 0.14, vz: 0.03 },
      { x: 56, y: 4.0, z: -1, sx: 1.08, sy: 0.88, sz: 0.94, ry: 0.65, arch: 3, vx: 0.15, vz: 0.04 },
      // Western & SW mountain/bay horizon rim
      { x: -19, y: 4.9, z: 2, sx: 1.12, sy: 0.92, sz: 1.0, ry: 1.35, arch: 3, vx: 0.12, vz: 0.05 },
      { x: -20, y: 5.2, z: 20, sx: 1.18, sy: 0.96, sz: 1.04, ry: 1.68, arch: 1, vx: 0.11, vz: 0.04 },
      { x: -18, y: 4.8, z: 38, sx: 1.08, sy: 0.9, sz: 0.96, ry: 1.42, arch: 2, vx: 0.14, vz: 0.05 },
      // Southern & Eastern ocean horizon rim
      { x: 8, y: 4.7, z: 59, sx: 1.12, sy: 0.92, sz: 1.0, ry: 0.12, arch: 3, vx: 0.17, vz: 0.03 },
      { x: 28, y: 5.0, z: 61, sx: 1.2, sy: 0.98, sz: 1.04, ry: -0.22, arch: 3, vx: 0.16, vz: 0.02 },
      { x: 58, y: 4.6, z: 36, sx: 1.12, sy: 0.92, sz: 0.98, ry: 1.22, arch: 3, vx: 0.14, vz: 0.04 },
      { x: 59, y: 4.4, z: 14, sx: 1.1, sy: 0.9, sz: 0.96, ry: 1.56, arch: 1, vx: 0.14, vz: 0.04 },
      // Soaring upper horizon cumulus deck for wide macro & high-altitude panoramas (y = 8.8..13.8)
      { x: 10, y: 10.6, z: -26, sx: 1.38, sy: 1.2, sz: 1.18, ry: 0.08, arch: 3, vx: 0.12, vz: 0.02 },
      { x: 46, y: 9.8, z: -24, sx: 1.32, sy: 1.14, sz: 1.14, ry: -0.24, arch: 1, vx: 0.13, vz: 0.02 },
      { x: -24, y: 11.4, z: 14, sx: 1.34, sy: 1.18, sz: 1.16, ry: 1.5, arch: 3, vx: 0.11, vz: 0.04 },
      { x: 48, y: 12.6, z: 64, sx: 1.36, sy: 1.18, sz: 1.16, ry: 0.34, arch: 1, vx: 0.15, vz: 0.03 },
    ];

    const addCloud = (sp, isHorizon, idx) => {
      const arch = this._archetypes[sp.arch % this._archetypes.length];
      const mat = new MeshLambertMaterial({
        color: '#FFFFFF',
        vertexColors: true,
        emissive: new Color('#FFFFFF'),
        emissiveIntensity: 0.18,
        transparent: false,
        opacity: 1,
        depthWrite: true,
        fog: true,
      });
      this._ownedDisposables.push(mat);

      const grp = new Group();
      grp.position.set(sp.x, sp.y, sp.z);
      grp.rotation.y = sp.ry || 0;

      // Depth-only prepass mesh (enabled only when cloud is alpha-fading so interior lobe intersections never bleed through!)
      const depthMesh = new Mesh(arch.geo, this._cloudDepthMat);
      depthMesh.scale.set(sp.sx, sp.sy, sp.sz);
      depthMesh.castShadow = false;
      depthMesh.receiveShadow = false;
      depthMesh.renderOrder = 10;
      depthMesh.visible = false;
      grp.add(depthMesh);

      const mesh = new Mesh(arch.geo, mat);
      mesh.scale.set(sp.sx, sp.sy, sp.sz);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 11;
      grp.add(mesh);

      const radius = Math.max(arch.halfW * sp.sx, arch.halfH * sp.sy, arch.halfD * sp.sz);

      // Subtle soft radial-feathered mist rim sprites around cloud flanks for airy transitions
      const wispMats = [];
      if (wispTex) {
        const wispOffsets = [
          [-arch.halfW * 0.8 * sp.sx, -0.06 * sp.sy, 0.1 * sp.sz, arch.halfW * 0.88 * sp.sx, arch.halfH * 1.05 * sp.sy],
          [arch.halfW * 0.78 * sp.sx, -0.04 * sp.sy, -0.1 * sp.sz, arch.halfW * 0.86 * sp.sx, arch.halfH * 1.02 * sp.sy],
        ];
        for (let k = 0; k < wispOffsets.length; k++) {
          const [wx, wy, wz, wsx, wsy] = wispOffsets[k];
          const sm = new SpriteMaterial({
            map: wispTex,
            color: new Color('#FFFFFF'),
            transparent: true,
            opacity: isHorizon ? 0.18 : 0.2,
            depthWrite: false,
            fog: true,
          });
          this._ownedDisposables.push(sm);
          wispMats.push(sm);
          const spr = new Sprite(sm);
          spr.position.set(wx, wy, wz);
          spr.scale.set(wsx, wsy, 1);
          spr.renderOrder = 12;
          grp.add(spr);
        }
      }

      this.cloudGroup.add(grp);
      this._clouds.push({
        group: grp,
        depthMesh,
        mat,
        wispMats,
        isHorizon,
        radius,
        baseX: sp.x,
        baseY: sp.y,
        baseZ: sp.z,
        vx: sp.vx,
        vz: sp.vz,
        bobAmp: sp.bob || 0.16,
        phase: idx * 1.17 + 0.4,
        baseOpacity: 1.0,
      });
    };

    citySpecs.forEach((sp, i) => addCloud(sp, false, i));
    horizonSpecs.forEach((sp, i) => addCloud(sp, true, i + 20));
  }

  _initBirdFlocks() {
    // 4 natural flocks (21 birds total) with distinct species tints & natural flight envelopes
    const specs = [
      // Flock 0: Coastal Bay Seagulls (6 birds) — figure-8 & wide bayside patrol
      ...[0, 1, 2, 3, 4, 5].map((k) => ({
        flock: 0,
        cx: 33.5 + (k % 3 - 1) * 2.2,
        cz: 47.0 + (k - 2.5) * 0.85,
        rx: 11.2 + (k % 3) * 1.8,
        rz: 4.4 + (k % 2) * 1.4,
        baseY: 3.9 + (k % 4) * 0.42,
        altAmp: 0.48,
        omega: 0.19 + (k % 3) * 0.015,
        phase: k * 0.56 + 0.3,
        figure8: k % 2 === 0,
        scale: 0.86 + (k % 3) * 0.09,
        tint: ['#FFFFFF', '#F6FAFE', '#EEF4FA'][k % 3],
        beatFreq: 7.4 + (k % 3) * 0.55,
        cycleDur: 5.2 + (k % 3) * 0.65,
        cycleOff: k * 1.13,
      })),
      // Flock 1: Riverfront / Stadium / Water-Park Corridor (5 birds)
      ...[0, 1, 2, 3, 4].map((k) => ({
        flock: 1,
        cx: 27.5 + (k - 2) * 0.9,
        cz: 28.0 + (k % 2 - 0.5) * 1.3,
        rx: 9.4 + (k % 3) * 1.4,
        rz: 7.8 + (k % 2) * 1.3,
        baseY: 4.8 + (k % 3) * 0.48,
        altAmp: 0.52,
        omega: 0.21 + (k % 2) * 0.014,
        phase: 1.2 + k * 0.42,
        figure8: false,
        scale: 0.84 + (k % 3) * 0.08,
        tint: ['#FFFFFF', '#FBF5E8', '#F2F6FA', '#F7F1E5', '#FFFFFF'][k],
        beatFreq: 7.8 + (k % 3) * 0.45,
        cycleDur: 4.9 + (k % 3) * 0.55,
        cycleOff: 0.7 + k * 0.95,
      })),
      // Flock 2: Downtown Park Thermals (5 birds) — dove-grey/cream city birds & sky swallows
      ...[0, 1, 2, 3, 4].map((k) => ({
        flock: 2,
        cx: 22.0 + (k % 3 - 1) * 1.4,
        cz: 21.5 + (k % 2 - 0.5) * 1.5,
        rx: 6.8 + (k % 3) * 1.2,
        rz: 6.2 + (k % 2) * 1.1,
        baseY: 5.6 + (k % 4) * 0.44,
        altAmp: 0.65,
        omega: -0.23 - (k % 2) * 0.016,
        phase: 2.5 + k * 0.68,
        figure8: false,
        scale: 0.78 + (k % 3) * 0.07,
        tint: ['#F5EEE0', '#DDE6F0', '#C6DCF2', '#EFE8DC', '#D4E2F0'][k],
        beatFreq: 8.4 + (k % 3) * 0.5,
        cycleDur: 5.6 + (k % 2) * 0.7,
        cycleOff: 2.1 + k * 0.82,
      })),
      // Flock 3: High Horizon V-Formation (5 birds) — cohesive sweeping chevron across skyline
      ...[0, 1, 2, 3, 4].map((k) => {
        const rank = k === 0 ? 0 : Math.ceil(k / 2);
        const side = k === 0 ? 0 : k % 2 === 1 ? -1 : 1;
        return {
          flock: 3,
          isVForm: true,
          rank,
          side,
          cx: 24.0,
          cz: 18.0,
          rx: 18.5,
          rz: 14.5,
          baseY: 8.1 + rank * 0.22,
          altAmp: 0.42,
          omega: 0.145,
          phase: 0.65,
          scale: 0.96 - rank * 0.04,
          tint: ['#FFFFFF', '#E6EFF8', '#EBF2FA', '#DCE7F4', '#E2ECF6'][k],
          beatFreq: 6.6 + rank * 0.2,
          cycleDur: 6.1,
          cycleOff: rank * 0.35 + (side > 0 ? 0.15 : 0),
        };
      }),
    ];

    this._birds = specs.map((sp) => ({ ...sp, color: new Color(sp.tint) }));
  }

  _evalBirdPos(b, t, out) {
    const a = b.phase + t * b.omega;
    if (b.isVForm) {
      // Leader position & tangent for cohesive V-chevron formation
      const lx = b.cx + Math.cos(a) * b.rx;
      const lz = b.cz + Math.sin(a) * b.rz;
      const ly = b.baseY + Math.sin(a * 2.0 + 0.4) * b.altAmp;
      const tx = -Math.sin(a) * b.rx * b.omega;
      const tz = Math.cos(a) * b.rz * b.omega;
      const tl = Math.hypot(tx, tz) || 1;
      const fx = tx / tl;
      const fz = tz / tl;
      // Right perpendicular to forward (fx, fz) in XZ
      const rx = -fz;
      const rz = fx;
      const backDist = b.rank * 0.92;
      const sideDist = b.side * b.rank * 0.88 + Math.sin(t * 0.9 + b.rank * 1.4) * 0.12;
      out.set(
        lx - fx * backDist + rx * sideDist,
        ly + Math.sin(t * 1.3 + b.rank * 1.1) * 0.12,
        lz - fz * backDist + rz * sideDist
      );
      return out;
    }

    const x = b.cx + Math.cos(a) * b.rx;
    const z = b.figure8
      ? b.cz + Math.sin(a * 2.0) * b.rz * 0.68
      : b.cz + Math.sin(a) * b.rz + Math.cos(a * 2.0 + b.phase) * 0.9;
    const y = b.baseY + Math.sin(a * 1.5 + b.phase) * b.altAmp;
    out.set(x, y, z);
    return out;
  }

  _syncCloudPalette(mode, night) {
    if (mode === this._lastPaletteMode && Math.abs(night - this._lastPaletteNight) < 0.015) {
      return;
    }
    this._lastPaletteMode = mode;
    this._lastPaletteNight = night;

    for (let i = 0; i < this._archetypes.length; i++) {
      paintCloudArchetypeColors(this._archetypes[i], mode, night);
    }

    // Match volumetric scattering emissive + rim mist sprite tint to lighting mode
    const isDusk = mode === 'dusk';
    const n = isDusk ? 0 : clamp(night, 0, 1);
    const emHex = isDusk ? '#D46E4E' : n > 0.45 ? '#3D5B87' : '#F4F9FF';
    const emInt = isDusk ? 0.42 : 0.18 + n * 0.08;
    const wispHex = isDusk ? '#FDBA8C' : n > 0.45 ? '#8FB0D8' : '#FFFFFF';
    const nightOpacityScale = isDusk ? 1.0 : 1 - n * 0.24;

    for (let i = 0; i < this._clouds.length; i++) {
      const c = this._clouds[i];
      c.mat.emissive.set(emHex);
      c.mat.emissiveIntensity = emInt;
      c._litOpacity = c.baseOpacity * nightOpacityScale;
      for (let k = 0; k < c.wispMats.length; k++) {
        c.wispMats[k].color.set(wispHex);
      }
    }
  }

  update(camera, lightingMode, night, bpMode, isExplicitInfoView, time, _dt, gameCam) {
    // Auto-hide clouds & birds cleanly in underground, blueprint, and info-view modes
    const hideAtmosphere =
      bpMode === 'underground' ||
      bpMode === 'power' ||
      bpMode === 'water' ||
      bpMode === 'zone' ||
      !!isExplicitInfoView;
    this.root.visible = !hideAtmosphere;
    if (hideAtmosphere) return;

    const mode = lightingMode || 'day';
    this._syncCloudPalette(mode, night);
    this._updateClouds(camera, mode, time, gameCam);
    this._updateBirds(mode, night, time);
  }

  _updateClouds(camera, mode, time, gameCam) {
    const camPos = camera ? camera.position : null;
    const tx = gameCam && Number.isFinite(gameCam.targetX) ? gameCam.targetX : 24;
    const tz = gameCam && Number.isFinite(gameCam.targetY) ? gameCam.targetY : 24;
    let camToTargetDist = 99;
    if (camPos) {
      _vDir.set(tx - camPos.x, -camPos.y, tz - camPos.z);
      camToTargetDist = _vDir.length() || 1;
      _vDir.multiplyScalar(1 / camToTargetDist);
    }

    const wrapSpan = 96;
    const wrapMin = -24;
    const wispBase = mode === 'dusk' ? 0.26 : 0.23;

    for (let i = 0; i < this._clouds.length; i++) {
      const c = this._clouds[i];
      let x = c.baseX + time * c.vx;
      let z = c.baseZ + time * c.vz;
      if (!c.isHorizon) {
        x = ((((x - wrapMin) % wrapSpan) + wrapSpan) % wrapSpan) + wrapMin;
        z = ((((z - wrapMin) % wrapSpan) + wrapSpan) % wrapSpan) + wrapMin;
      } else {
        // Gentle slow oscillation along horizon so skyline stays richly framed forever
        x = c.baseX + Math.sin(time * 0.018 + c.phase) * 7.5;
        z = c.baseZ + Math.cos(time * 0.014 + c.phase) * 3.5;
      }
      const y = c.baseY + Math.sin(time * 0.35 + c.phase) * c.bobAmp;
      c.group.position.set(x, y, z);

      // Smooth camera-proximity fade measured to cloud surface (d < 7.5 -> 0 at d <= 3.8)
      // + foreground lens clearance so no cloud ever bloats in front of buildings
      let fade = 1;
      if (camPos) {
        const dx = x - camPos.x;
        const dy = y - camPos.y;
        const dz = z - camPos.z;
        const dist = Math.hypot(dx, dy, dz);
        const surfDist = Math.max(0, dist - c.radius);
        fade = smoothstep(3.8, 7.5, surfDist);

        if (!c.isHorizon && fade > 0.01) {
          _vToCloud.set(dx, dy, dz);
          const proj = _vToCloud.dot(_vDir);
          // Fade out city clouds drifting right in front of the telephoto lens between camera & city
          if (proj > 0 && proj < camToTargetDist * 0.92 && dist < 21.0) {
            fade *= smoothstep(10.5, 20.5, dist);
          }
          // Extra close-up sightline clearance when zoomed into streets
          if (fade > 0.01 && camToTargetDist < 24 && proj > 0 && proj < camToTargetDist * 0.92) {
            const perp = Math.sqrt(Math.max(0, dist * dist - proj * proj));
            fade *= smoothstep(c.radius + 1.4, c.radius + 5.0, perp);
          }
        }
      }

      if (fade <= 0.01) {
        c.group.visible = false;
        continue;
      }
      c.group.visible = true;
      const alpha = (c._litOpacity ?? c.baseOpacity) * fade;
      const needsBlend = alpha < 0.985;
      if (c.mat.transparent !== needsBlend) {
        c.mat.transparent = needsBlend;
        c.mat.depthWrite = !needsBlend;
        c.mat.needsUpdate = true;
      }
      // Enable depth-only prepass during translucent fade/night so internal lobe overlaps NEVER show seams!
      c.depthMesh.visible = needsBlend;
      c.mat.opacity = needsBlend ? alpha : 1;
      const wAlpha = wispBase * fade * alpha;
      for (let k = 0; k < c.wispMats.length; k++) {
        c.wispMats[k].opacity = wAlpha;
      }
    }
  }

  _updateBirds(mode, night, time) {
    // Remain visible at dusk/sunset with golden-hour rim lighting; gently roost only at deep night (night > 0.78)
    const isDusk = mode === 'dusk';
    if (!isDusk && night > 0.78) {
      this.birdBody.count = 0;
      this.birdBeak.count = 0;
      this.birdWingL.count = 0;
      this.birdWingR.count = 0;
      return;
    }

    // Golden-hour rim glow at dusk vs crisp sunlit plumage by day
    if (isDusk) {
      this._birdBodyMat.emissive.set('#FDBA74');
      this._birdBodyMat.emissiveIntensity = 0.44;
      this._birdWingMat.emissive.set('#FDBA74');
      this._birdWingMat.emissiveIntensity = 0.42;
      this._birdBeakMat.emissiveIntensity = 0.45;
    } else {
      const duskWarm = smoothstep(0.25, 0.72, night);
      _col.set('#FFF8EB').lerp(_DUSK_HIGH, duskWarm);
      this._birdBodyMat.emissive.copy(_col);
      this._birdBodyMat.emissiveIntensity = 0.14 + duskWarm * 0.24;
      this._birdWingMat.emissive.copy(_col);
      this._birdWingMat.emissiveIntensity = 0.14 + duskWarm * 0.22;
      this._birdBeakMat.emissiveIntensity = 0.18 + duskWarm * 0.2;
    }

    const eps = 0.06;
    const roostScale = !isDusk && night > 0.68 ? smoothstep(0.78, 0.68, night) : 1;
    let idx = 0;

    for (let i = 0; i < this._birds.length && idx < MAX_BIRDS; i++) {
      const b = this._birds[i];
      this._evalBirdPos(b, time - eps, _vA);
      this._evalBirdPos(b, time, _vB);
      this._evalBirdPos(b, time + eps, _vC);

      const vx = (_vC.x - _vA.x) / (2 * eps);
      const vy = (_vC.y - _vA.y) / (2 * eps);
      const vz = (_vC.z - _vA.z) / (2 * eps);
      const ax = (_vC.x - 2 * _vB.x + _vA.x) / (eps * eps);
      const az = (_vC.z - 2 * _vB.z + _vA.z) / (eps * eps);

      const hSpd = Math.hypot(vx, vz) || 0.001;
      const yaw = Math.atan2(vx, vz);
      const pitch = clamp(-Math.atan2(vy, hSpd), -0.34, 0.34);

      // Smooth aerodynamic turn-banking roll proportional to lateral centripetal curvature
      const latCurv = (vx * az - vz * ax) / (hSpd * hSpd + 0.35);
      const roll = clamp(latCurv * 0.58, -0.52, 0.52);

      // Alternating energetic wingbeat bursts (~46%) + outstretched V-dihedral gliding (~54%)
      const cyc = (((time + b.cycleOff) % b.cycleDur) + b.cycleDur) % b.cycleDur / b.cycleDur;
      let flapEnv = 0;
      if (cyc < 0.46) {
        flapEnv = Math.sin((cyc / 0.46) * Math.PI);
      }
      const beatWave = Math.sin(time * b.beatFreq + b.phase * 2.3);
      const glideFlex = Math.sin(time * 1.6 + b.phase) * 0.035;
      // Positive wingAngle raises BOTH wings upward into V-dihedral
      const wingAngle = 0.16 * (1 - flapEnv * 0.45) + beatWave * 0.62 * flapEnv + glideFlex * (1 - flapEnv);
      const bodyHeave = -beatWave * 0.022 * flapEnv;

      const sc = b.scale * roostScale;
      _pos.set(_vB.x, _vB.y + bodyHeave, _vB.z);
      _euler.set(pitch, yaw, roll, 'YXZ');
      _quat.setFromEuler(_euler);
      _scl.set(sc, sc, sc);
      _birdMat.compose(_pos, _quat, _scl);

      this.birdBody.setMatrixAt(idx, _birdMat);
      this.birdBody.setColorAt(idx, b.color);
      this.birdBeak.setMatrixAt(idx, _birdMat);

      // Left wing (-X): local Z rotation -wingAngle raises wingtip upward (+Y)
      _dummy.rotation.order = 'XYZ';
      _dummy.position.set(-0.024, 0.008, 0.022);
      _dummy.rotation.set(0, 0, -wingAngle);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      _wingLocal.copy(_dummy.matrix);
      _wingWorld.multiplyMatrices(_birdMat, _wingLocal);
      this.birdWingL.setMatrixAt(idx, _wingWorld);
      this.birdWingL.setColorAt(idx, b.color);

      // Right wing (+X): local Z rotation +wingAngle raises wingtip upward (+Y)
      _dummy.position.set(0.024, 0.008, 0.022);
      _dummy.rotation.set(0, 0, wingAngle);
      _dummy.updateMatrix();
      _wingLocal.copy(_dummy.matrix);
      _wingWorld.multiplyMatrices(_birdMat, _wingLocal);
      this.birdWingR.setMatrixAt(idx, _wingWorld);
      this.birdWingR.setColorAt(idx, b.color);

      idx += 1;
    }

    this.birdBody.count = idx;
    this.birdBeak.count = idx;
    this.birdWingL.count = idx;
    this.birdWingR.count = idx;

    this.birdBody.instanceMatrix.needsUpdate = true;
    this.birdBeak.instanceMatrix.needsUpdate = true;
    this.birdWingL.instanceMatrix.needsUpdate = true;
    this.birdWingR.instanceMatrix.needsUpdate = true;
    if (this.birdBody.instanceColor) this.birdBody.instanceColor.needsUpdate = true;
    if (this.birdWingL.instanceColor) this.birdWingL.instanceColor.needsUpdate = true;
    if (this.birdWingR.instanceColor) this.birdWingR.instanceColor.needsUpdate = true;
  }

  dispose() {
    this.birdBody?.dispose();
    this.birdBeak?.dispose();
    this.birdWingL?.dispose();
    this.birdWingR?.dispose();
    for (const d of this._ownedDisposables) {
      d?.dispose?.();
    }
    this._ownedDisposables = [];
    this._clouds = [];
  }
}
