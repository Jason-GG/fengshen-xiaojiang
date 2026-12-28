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

const _DAY_LOW = new Color('#62A9F2');
const _DAY_MID = new Color('#F0F8FF');
const _DAY_HIGH = new Color('#FFFFFF');
const _DAY_RIM = new Color('#FFFFFF');

const _DUSK_LOW = new Color('#473B8C');
const _DUSK_MID = new Color('#FB8F70');
const _DUSK_HIGH = new Color('#FFEBA6');
const _DUSK_RIM = new Color('#FFF9DF');

const _NIGHT_LOW = new Color('#293E64');
const _NIGHT_MID = new Color('#6488BA');
const _NIGHT_HIGH = new Color('#BDD7F4');
const _NIGHT_RIM = new Color('#E6F3FF');

const _SUN_DIR = new Vector3(0.58, 0.72, 0.38).normalize();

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
  // Archetype 0: Classic fair-weather billowing cauliflower cumulus (distinct plump shoulders + offset lofty crown)
  [
    [-2.05, -0.1, 0.08, 0.88, 0.54, 0.78],
    [-1.12, -0.08, 0.36, 1.02, 0.62, 0.9],
    [0.08, -0.06, 0.22, 1.14, 0.66, 0.98],
    [1.22, -0.08, 0.28, 0.98, 0.58, 0.86],
    [2.16, -0.14, -0.06, 0.74, 0.46, 0.68],
    [-0.78, -0.1, -0.44, 0.94, 0.58, 0.82],
    [0.64, -0.1, -0.44, 0.96, 0.58, 0.84],
    [-1.24, 0.56, 0.04, 0.78, 0.74, 0.74],
    [-0.22, 0.96, 0.12, 0.94, 0.94, 0.86],
    [0.82, 0.68, -0.06, 0.82, 0.78, 0.76],
    [-0.44, 1.48, 0.06, 0.62, 0.6, 0.58],
    [0.34, 1.24, -0.1, 0.58, 0.56, 0.54],
  ],
  // Archetype 1: Dramatic soaring cathedral / castle cumulus (asymmetric towering twin cauliflower spires)
  [
    [-2.38, -0.14, 0.06, 0.86, 0.5, 0.76],
    [-1.34, -0.08, 0.4, 1.06, 0.62, 0.92],
    [-0.08, -0.06, 0.28, 1.2, 0.68, 1.04],
    [1.18, -0.08, 0.34, 1.04, 0.62, 0.9],
    [2.24, -0.14, 0.02, 0.8, 0.48, 0.72],
    [-1.08, -0.1, -0.48, 0.98, 0.6, 0.86],
    [0.42, -0.1, -0.52, 1.08, 0.64, 0.92],
    [-1.58, 0.6, 0.04, 0.82, 0.76, 0.76],
    [-0.42, 1.08, 0.14, 0.98, 1.02, 0.9],
    [0.92, 0.78, -0.04, 0.86, 0.84, 0.8],
    [-0.62, 1.72, 0.06, 0.74, 0.74, 0.68],
    [0.24, 1.46, -0.08, 0.68, 0.68, 0.64],
    [1.36, 0.44, 0.1, 0.62, 0.54, 0.58],
    [-0.48, 2.22, 0.02, 0.52, 0.48, 0.5],
  ],
  // Archetype 2: Breezy twin-peak trade-wind cloud bank (two distinct puffy peaks separated by a sunlit saddle!)
  [
    [-2.85, -0.16, 0.04, 0.82, 0.46, 0.72],
    [-1.82, -0.1, 0.28, 1.04, 0.58, 0.88],
    [-0.62, -0.12, 0.14, 1.06, 0.56, 0.88],
    [0.64, -0.12, 0.26, 1.04, 0.56, 0.88],
    [1.82, -0.1, 0.14, 1.04, 0.58, 0.86],
    [2.82, -0.16, -0.06, 0.76, 0.44, 0.68],
    [-1.36, -0.12, -0.36, 0.96, 0.54, 0.8],
    [1.26, -0.12, -0.36, 0.96, 0.54, 0.8],
    [-1.62, 0.68, 0.04, 0.84, 0.82, 0.76],
    [-1.36, 1.24, 0.08, 0.58, 0.56, 0.54],
    [-0.08, 0.34, -0.02, 0.76, 0.52, 0.7],
    [1.38, 0.78, -0.04, 0.88, 0.88, 0.78],
    [1.64, 1.38, 0.04, 0.6, 0.58, 0.56],
  ],
  // Archetype 3: Grand 3-peak panoramic horizon cumulus ridge (sculpted multi-tower skyline formation)
  [
    [-3.25, -0.16, 0.1, 0.96, 0.54, 0.86],
    [-2.08, -0.1, 0.46, 1.18, 0.66, 1.02],
    [-0.72, -0.08, 0.36, 1.26, 0.7, 1.08],
    [0.68, -0.08, 0.44, 1.28, 0.72, 1.1],
    [2.05, -0.1, 0.28, 1.16, 0.66, 0.98],
    [3.18, -0.16, -0.04, 0.9, 0.52, 0.82],
    [-1.82, -0.12, -0.54, 1.12, 0.64, 0.96],
    [-0.24, -0.1, -0.58, 1.2, 0.68, 1.02],
    [1.26, -0.12, -0.54, 1.14, 0.64, 0.96],
    [-2.18, 0.76, 0.06, 0.94, 0.9, 0.86],
    [-2.04, 1.38, 0.1, 0.62, 0.6, 0.58],
    [-0.92, 0.56, 0.14, 0.84, 0.72, 0.78],
    [0.44, 1.14, -0.04, 1.08, 1.12, 0.98],
    [0.74, 1.88, 0.06, 0.78, 0.78, 0.72],
    [0.24, 2.26, -0.04, 0.56, 0.52, 0.52],
    [2.26, 0.72, 0.06, 0.9, 0.84, 0.82],
  ],
];

// Single-sheet smooth-min (smin) ellipsoid SDF isosurface extractor (Surface Nets + analytical Newton projection)
// Preserves every distinct plump cauliflower cumulus puff with silky concave fillets, ZERO dumpling swelling,
// ZERO polygon facets, ZERO internal intersecting lobes, and ZERO double-alpha seams!
function buildCloudArchetype(lobes, seed) {
  const baseFloor = -0.34;
  const kUnion = 0.14;
  const kBase = 0.22;

  let bMinX = Infinity, bMaxX = -Infinity;
  let bMinY = Infinity, bMaxY = -Infinity;
  let bMinZ = Infinity, bMaxZ = -Infinity;
  for (let i = 0; i < lobes.length; i++) {
    const [lx, ly, lz, rx, ry, rz] = lobes[i];
    if (lx - rx < bMinX) bMinX = lx - rx;
    if (lx + rx > bMaxX) bMaxX = lx + rx;
    if (ly - ry < bMinY) bMinY = ly - ry;
    if (ly + ry > bMaxY) bMaxY = ly + ry;
    if (lz - rz < bMinZ) bMinZ = lz - rz;
    if (lz + rz > bMaxZ) bMaxZ = lz + rz;
  }
  bMinY = Math.max(bMinY, baseFloor - 0.14);
  const pad = 0.34;
  bMinX -= pad; bMaxX += pad;
  bMinY -= pad * 0.65; bMaxY += pad;
  bMinZ -= pad; bMaxZ += pad;

  // Positive inside cloud, negative outside (negated smooth-union SDF)
  const evalField = (x, y, z) => {
    let d = 1e6;
    for (let i = 0; i < lobes.length; i++) {
      const l = lobes[i];
      const rx = l[3], ry = l[4], rz = l[5];
      const dx = (x - l[0]) / rx;
      const dy = (y - l[1]) / ry;
      const dz = (z - l[2]) / rz;
      const k0 = Math.hypot(dx, dy, dz);
      const k1 = Math.hypot(dx / rx, dy / ry, dz / rz) || 1e-4;
      const di = k0 < 1e-5 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1.0)) / k1;
      if (i === 0) {
        d = di;
      } else {
        const h = Math.max(kUnion - Math.abs(d - di), 0) / kUnion;
        d = Math.min(d, di) - h * h * kUnion * 0.25;
      }
    }
    // Crisp organic cauliflower sub-billows on sunlit upper flanks
    if (d < 0.32) {
      const upMask = smoothstep(baseFloor, baseFloor + 0.52, y);
      const wave =
        (0.055 * Math.sin(x * 3.05 + seed * 1.4) * Math.cos(z * 2.85 - seed * 0.8) * Math.cos(y * 2.55 + 0.3) +
          0.026 * Math.sin(x * 5.2 - z * 4.6 + seed * 2.1) * Math.sin(y * 4.2 + seed)) *
        (0.2 + 0.8 * upMask);
      d -= wave;
    }
    // Smooth cushioned flat condensation base (smax with y >= baseFloor plane)
    const dPlane = baseFloor - y;
    const hb = Math.max(kBase - Math.abs(d - dPlane), 0) / kBase;
    d = Math.max(d, dPlane) + hb * hb * kBase * 0.25;
    return -d;
  };

  const evalGrad = (x, y, z, out) => {
    const e = 0.018;
    const gx = (evalField(x + e, y, z) - evalField(x - e, y, z)) / (2 * e);
    const gy = (evalField(x, y + e, z) - evalField(x, y - e, z)) / (2 * e);
    const gz = (evalField(x, y, z + e) - evalField(x, y, z - e)) / (2 * e);
    out.set(gx, gy, gz);
    return out;
  };

  const nx = 32;
  const ny = 22;
  const nz = 22;
  const stepX = (bMaxX - bMinX) / (nx - 1);
  const stepY = (bMaxY - bMinY) / (ny - 1);
  const stepZ = (bMaxZ - bMinZ) / (nz - 1);

  const fIdx = (ix, iy, iz) => ix + nx * (iy + ny * iz);
  const field = new Float32Array(nx * ny * nz);
  for (let iz = 0; iz < nz; iz++) {
    const z = bMinZ + iz * stepZ;
    for (let iy = 0; iy < ny; iy++) {
      const y = bMinY + iy * stepY;
      const base = nx * (iy + ny * iz);
      for (let ix = 0; ix < nx; ix++) {
        field[base + ix] = evalField(bMinX + ix * stepX, y, z);
      }
    }
  }

  const cNx = nx - 1;
  const cNy = ny - 1;
  const cNz = nz - 1;
  const cIdx = (cx, cy, cz) => cx + cNx * (cy + cNy * cz);
  const cellVert = new Int32Array(cNx * cNy * cNz).fill(-1);

  const CUBE_EDGES = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const CORNER_OFF = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
    [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ];
  const cVals = new Float32Array(8);
  const vPos = [];
  const gTmp = new Vector3();

  for (let cz = 0; cz < cNz; cz++) {
    for (let cy = 0; cy < cNy; cy++) {
      for (let cx = 0; cx < cNx; cx++) {
        let mask = 0;
        for (let k = 0; k < 8; k++) {
          const co = CORNER_OFF[k];
          const v = field[fIdx(cx + co[0], cy + co[1], cz + co[2])];
          cVals[k] = v;
          if (v >= 0) mask |= 1 << k;
        }
        if (mask === 0 || mask === 255) continue;

        let sx = 0, sy = 0, sz = 0, cnt = 0;
        for (let e = 0; e < 12; e++) {
          const a = CUBE_EDGES[e][0];
          const b = CUBE_EDGES[e][1];
          const va = cVals[a];
          const vb = cVals[b];
          if ((va >= 0) === (vb >= 0)) continue;
          const t = clamp(va / (va - vb), 0.02, 0.98);
          const ca = CORNER_OFF[a];
          const cb = CORNER_OFF[b];
          sx += ca[0] + (cb[0] - ca[0]) * t;
          sy += ca[1] + (cb[1] - ca[1]) * t;
          sz += ca[2] + (cb[2] - ca[2]) * t;
          cnt++;
        }
        if (!cnt) continue;

        let px = bMinX + (cx + sx / cnt) * stepX;
        let py = bMinY + (cy + sy / cnt) * stepY;
        let pz = bMinZ + (cz + sz / cnt) * stepZ;

        // 1-step analytical Newton projection onto exact F(p) = 0 surface for ultra-silky curvature
        const fv = evalField(px, py, pz);
        evalGrad(px, py, pz, gTmp);
        const g2 = gTmp.lengthSq();
        if (g2 > 1e-6) {
          const step = clamp(fv / g2, -stepX * 0.45, stepX * 0.45);
          px -= gTmp.x * step;
          py -= gTmp.y * step;
          pz -= gTmp.z * step;
        }

        const vid = vPos.length / 3;
        cellVert[cIdx(cx, cy, cz)] = vid;
        vPos.push(px, py, pz);
      }
    }
  }

  const indices = [];
  const pushQuad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (!flip) {
      indices.push(a, b, c, a, c, d);
    } else {
      indices.push(a, c, b, a, d, c);
    }
  };

  // Emit outward-CCW quads across all sign-changing interior grid edges
  for (let iz = 1; iz < nz - 1; iz++) {
    for (let iy = 1; iy < ny - 1; iy++) {
      for (let ix = 0; ix < nx - 1; ix++) {
        const v0 = field[fIdx(ix, iy, iz)];
        const v1 = field[fIdx(ix + 1, iy, iz)];
        if ((v0 >= 0) === (v1 >= 0)) continue;
        pushQuad(
          cellVert[cIdx(ix, iy - 1, iz - 1)],
          cellVert[cIdx(ix, iy, iz - 1)],
          cellVert[cIdx(ix, iy, iz)],
          cellVert[cIdx(ix, iy - 1, iz)],
          v0 < 0
        );
      }
    }
  }
  for (let iz = 1; iz < nz - 1; iz++) {
    for (let iy = 0; iy < ny - 1; iy++) {
      for (let ix = 1; ix < nx - 1; ix++) {
        const v0 = field[fIdx(ix, iy, iz)];
        const v1 = field[fIdx(ix, iy + 1, iz)];
        if ((v0 >= 0) === (v1 >= 0)) continue;
        pushQuad(
          cellVert[cIdx(ix - 1, iy, iz - 1)],
          cellVert[cIdx(ix - 1, iy, iz)],
          cellVert[cIdx(ix, iy, iz)],
          cellVert[cIdx(ix, iy, iz - 1)],
          v0 < 0
        );
      }
    }
  }
  for (let iz = 0; iz < nz - 1; iz++) {
    for (let iy = 1; iy < ny - 1; iy++) {
      for (let ix = 1; ix < nx - 1; ix++) {
        const v0 = field[fIdx(ix, iy, iz)];
        const v1 = field[fIdx(ix, iy, iz + 1)];
        if ((v0 >= 0) === (v1 >= 0)) continue;
        pushQuad(
          cellVert[cIdx(ix - 1, iy - 1, iz)],
          cellVert[cIdx(ix, iy - 1, iz)],
          cellVert[cIdx(ix, iy, iz)],
          cellVert[cIdx(ix - 1, iy, iz)],
          v0 < 0
        );
      }
    }
  }

  const vertCount = vPos.length / 3;
  const positions = new Float32Array(vPos);

  // 1-pass gentle Laplacian smoothing + exact surface re-projection to eliminate every trace of grid faceting
  const adjSum = new Float32Array(vertCount * 3);
  const adjCnt = new Uint16Array(vertCount);
  for (let i = 0; i < indices.length; i += 3) {
    const tri = [indices[i], indices[i + 1], indices[i + 2]];
    for (let k = 0; k < 3; k++) {
      const u = tri[k];
      const v = tri[(k + 1) % 3];
      adjSum[u * 3] += positions[v * 3];
      adjSum[u * 3 + 1] += positions[v * 3 + 1];
      adjSum[u * 3 + 2] += positions[v * 3 + 2];
      adjCnt[u]++;
      adjSum[v * 3] += positions[u * 3];
      adjSum[v * 3 + 1] += positions[u * 3 + 1];
      adjSum[v * 3 + 2] += positions[u * 3 + 2];
      adjCnt[v]++;
    }
  }
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < vertCount; i++) {
    const o = i * 3;
    if (adjCnt[i] > 0) {
      const inv = 1 / adjCnt[i];
      let px = positions[o] * 0.62 + adjSum[o] * inv * 0.38;
      let py = positions[o + 1] * 0.62 + adjSum[o + 1] * inv * 0.38;
      let pz = positions[o + 2] * 0.62 + adjSum[o + 2] * inv * 0.38;
      const fv = evalField(px, py, pz);
      evalGrad(px, py, pz, gTmp);
      const g2 = gTmp.lengthSq();
      if (g2 > 1e-6) {
        const step = clamp(fv / g2, -stepX * 0.35, stepX * 0.35);
        px -= gTmp.x * step;
        py -= gTmp.y * step;
        pz -= gTmp.z * step;
      }
      positions[o] = px;
      positions[o + 1] = py;
      positions[o + 2] = pz;
    }
    if (positions[o] < minX) minX = positions[o];
    if (positions[o] > maxX) maxX = positions[o];
    if (positions[o + 1] < minY) minY = positions[o + 1];
    if (positions[o + 1] > maxY) maxY = positions[o + 1];
    if (positions[o + 2] < minZ) minZ = positions[o + 2];
    if (positions[o + 2] > maxZ) maxZ = positions[o + 2];
  }

  const normals = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const shadeMeta = new Float32Array(vertCount * 4); // [h01, sunDot, rim, ao]

  const envCx = (minX + maxX) * 0.5;
  const envCy = minY + (maxY - minY) * 0.34;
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

    // Analytical outward normal (-grad F) blended with smooth macro hull normal for luminous painterly volume
    evalGrad(vx, vy, vz, gTmp);
    const gl = gTmp.length() || 1;
    const lnx = -gTmp.x / gl;
    const lny = -gTmp.y / gl;
    const lnz = -gTmp.z / gl;

    const ex = (vx - envCx) / envRx;
    const ey = (vy - envCy) / envRy;
    const ez = (vz - envCz) / envRz;
    const elen = Math.hypot(ex, ey, ez) || 1;
    const hnx = ex / elen;
    const hny = ey / elen;
    const hnz = ez / elen;

    const bnx = lnx * 0.52 + hnx * 0.48;
    const bny = lny * 0.52 + hny * 0.48;
    const bnz = lnz * 0.52 + hnz * 0.48;
    const blen = Math.hypot(bnx, bny, bnz) || 1;
    const nxv = bnx / blen;
    const nyv = bny / blen;
    const nzv = bnz / blen;

    normals[o] = nxv;
    normals[o + 1] = nyv;
    normals[o + 2] = nzv;

    const h01 = clamp((vy - minY) * invSpanY, 0, 1);
    const sunDot = clamp((nxv * _SUN_DIR.x + nyv * _SUN_DIR.y + nzv * _SUN_DIR.z) * 0.5 + 0.5, 0, 1);
    // Crevice AO: convex billow peaks align with hull normal (bright), concave folds tilt away (cool sky-shadow tint)
    const ao = clamp((lnx * hnx + lny * hny + lnz * hnz) * 0.5 + 0.5, 0.25, 1);
    const rim = clamp(Math.pow(1 - Math.abs(nyv), 1.25) * (0.42 + 0.58 * sunDot) * (0.35 + 0.65 * h01), 0, 1);

    const m = i * 4;
    shadeMeta[m] = h01;
    shadeMeta[m + 1] = sunDot;
    shadeMeta[m + 2] = rim;
    shadeMeta[m + 3] = ao;
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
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
  const rimBoost = mode === 'dusk' ? 0.62 : 0.36;

  for (let i = 0; i < count; i++) {
    const o = i * 3;
    const m = i * 4;
    const h01 = meta[m];
    const sunDot = meta[m + 1];
    const rim = meta[m + 2];
    const ao = meta[m + 3];

    // Sculpted painterly 3-stop shading: luminous sky-blue/violet shadow underbelly -> bright cotton mid -> sunlit crown + crisp silver lining
    const lit = clamp((h01 * 0.56 + sunDot * 0.44) * (0.62 + 0.38 * ao), 0, 1);
    if (lit < 0.56) {
      _cTmp.copy(_colLow).lerp(_colMid, smoothstep(0.06, 0.56, lit));
    } else {
      _cTmp.copy(_colMid).lerp(_colHigh, smoothstep(0.56, 1.0, lit));
    }
    if (rim > 0.01) {
      _cTmp.lerp(_colRim, clamp(rim * rimBoost, 0, 0.75));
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
    const cirrusTex = pal?.tex ? pal.tex.get('cloudCirrus') : wispTex;
    this._clouds = [];
    this._initClouds(wispTex, cirrusTex);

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

  _initClouds(wispTex, cirrusTex = wispTex) {
    // Shared depth-only prepass material: ensures ZERO inner-bubble overdraw seams even during smooth alpha fades!
    this._cloudDepthMat = new MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
      depthTest: true,
      transparent: true,
    });
    this._ownedDisposables.push(this._cloudDepthMat);

    // Layer A: High-altitude drifting fair-weather cumulus (y = 15.5..21.5) — well ABOVE street/medium zoom cameras
    // so clouds frame wide panoramas & macro orbits gracefully without ever obscuring foreground city blocks!
    const citySpecs = [
      { x: 2, y: 16.2, z: 2, sx: 0.72, sy: 0.62, sz: 0.68, ry: 0.25, arch: 0, vx: 0.26, vz: 0.06, bob: 0.2 },
      { x: 42, y: 17.8, z: 0, sx: 0.78, sy: 0.68, sz: 0.72, ry: -0.4, arch: 1, vx: 0.24, vz: 0.06, bob: 0.24 },
      { x: 4, y: 18.4, z: 48, sx: 0.74, sy: 0.64, sz: 0.7, ry: 0.72, arch: 2, vx: 0.28, vz: 0.07, bob: 0.22 },
      { x: 50, y: 16.8, z: 48, sx: 0.76, sy: 0.66, sz: 0.72, ry: -0.85, arch: 0, vx: 0.26, vz: 0.07, bob: 0.18 },
      { x: 22, y: 19.8, z: -2, sx: 0.82, sy: 0.7, sz: 0.76, ry: 0.15, arch: 2, vx: 0.23, vz: 0.05, bob: 0.24 },
      { x: -8, y: 17.2, z: 24, sx: 0.74, sy: 0.64, sz: 0.7, ry: 1.05, arch: 0, vx: 0.27, vz: 0.07, bob: 0.2 },
      { x: 56, y: 18.2, z: 18, sx: 0.8, sy: 0.7, sz: 0.74, ry: -0.22, arch: 1, vx: 0.25, vz: 0.06, bob: 0.26 },
      { x: 28, y: 15.8, z: 58, sx: 0.84, sy: 0.72, sz: 0.78, ry: 0.48, arch: 2, vx: 0.29, vz: 0.08, bob: 0.22 },
      { x: 14, y: 21.2, z: 54, sx: 0.8, sy: 0.68, sz: 0.74, ry: -0.62, arch: 0, vx: 0.26, vz: 0.07, bob: 0.22 },
    ];

    // Layer B: Multi-altitude panoramic horizon cumulus banks ringing the mountains (N/W) & ocean (S/E)
    const horizonSpecs = [
      // Northern & NE skyline horizon rim (clearly framed above mountains & bay across x = -18..62)
      { x: -16, y: 5.0, z: -18, sx: 1.12, sy: 0.92, sz: 0.98, ry: 0.18, arch: 3, vx: 0.14, vz: 0.03 },
      { x: 0, y: 5.6, z: -20, sx: 1.24, sy: 1.04, sz: 1.06, ry: -0.14, arch: 1, vx: 0.13, vz: 0.02 },
      { x: 16, y: 5.1, z: -19, sx: 1.22, sy: 0.98, sz: 1.04, ry: 0.26, arch: 3, vx: 0.15, vz: 0.03 },
      { x: 32, y: 4.9, z: -18, sx: 1.18, sy: 0.96, sz: 1.02, ry: -0.22, arch: 2, vx: 0.14, vz: 0.02 },
      { x: 47, y: 4.6, z: -13, sx: 1.16, sy: 0.94, sz: 1.0, ry: -0.45, arch: 1, vx: 0.14, vz: 0.03 },
      { x: 58, y: 4.5, z: -2, sx: 1.14, sy: 0.92, sz: 0.98, ry: 0.65, arch: 3, vx: 0.15, vz: 0.04 },
      // Western & SW mountain/bay horizon rim
      { x: -20, y: 5.2, z: 2, sx: 1.18, sy: 0.96, sz: 1.04, ry: 1.35, arch: 3, vx: 0.12, vz: 0.05 },
      { x: -21, y: 5.6, z: 20, sx: 1.24, sy: 1.02, sz: 1.08, ry: 1.68, arch: 1, vx: 0.11, vz: 0.04 },
      { x: -19, y: 5.1, z: 38, sx: 1.14, sy: 0.94, sz: 1.0, ry: 1.42, arch: 2, vx: 0.14, vz: 0.05 },
      // Southern & Eastern ocean horizon rim
      { x: 8, y: 5.0, z: 60, sx: 1.18, sy: 0.96, sz: 1.04, ry: 0.12, arch: 3, vx: 0.17, vz: 0.03 },
      { x: 28, y: 5.4, z: 62, sx: 1.26, sy: 1.04, sz: 1.08, ry: -0.22, arch: 3, vx: 0.16, vz: 0.02 },
      { x: 59, y: 5.0, z: 36, sx: 1.18, sy: 0.96, sz: 1.02, ry: 1.22, arch: 3, vx: 0.14, vz: 0.04 },
      { x: 60, y: 4.8, z: 14, sx: 1.16, sy: 0.94, sz: 1.0, ry: 1.56, arch: 1, vx: 0.14, vz: 0.04 },
      // Soaring upper horizon cumulus deck for wide macro & high-altitude panoramas (y = 9.8..14.6)
      { x: 10, y: 11.2, z: -27, sx: 1.44, sy: 1.26, sz: 1.22, ry: 0.08, arch: 3, vx: 0.12, vz: 0.02 },
      { x: 46, y: 10.4, z: -25, sx: 1.38, sy: 1.18, sz: 1.18, ry: -0.24, arch: 1, vx: 0.13, vz: 0.02 },
      { x: -25, y: 12.0, z: 14, sx: 1.4, sy: 1.22, sz: 1.2, ry: 1.5, arch: 3, vx: 0.11, vz: 0.04 },
      { x: 48, y: 13.2, z: 65, sx: 1.42, sy: 1.22, sz: 1.2, ry: 0.34, arch: 1, vx: 0.15, vz: 0.03 },
    ];

    const addCloud = (sp, isHorizon, idx) => {
      const arch = this._archetypes[sp.arch % this._archetypes.length];
      const mat = new MeshLambertMaterial({
        color: '#FFFFFF',
        vertexColors: true,
        emissive: new Color('#B8DCFF'),
        emissiveIntensity: 0.18,
        transparent: false,
        opacity: 1,
        depthWrite: true,
        fog: !isHorizon,
      });
      this._ownedDisposables.push(mat);

      const grp = new Group();
      grp.position.set(sp.x, sp.y, sp.z);
      grp.rotation.y = sp.ry || 0;

      // Depth-only prepass mesh ensures zero self-occlusion alpha artifacts on any concave silhouette folds during fade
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

      // Feathery multi-puff cotton mist rim sprites tucked gently along flanks & crown edges for soft painterly bloom
      const wispMats = [];
      if (wispTex) {
        const wispOffsets = [
          [-arch.halfW * 0.72 * sp.sx, -0.04 * sp.sy, 0.12 * sp.sz, arch.halfW * 0.96 * sp.sx, arch.halfH * 1.12 * sp.sy],
          [arch.halfW * 0.7 * sp.sx, -0.02 * sp.sy, -0.1 * sp.sz, arch.halfW * 0.94 * sp.sx, arch.halfH * 1.08 * sp.sy],
          [0.04 * sp.sx, arch.halfH * 0.36 * sp.sy, 0.05 * sp.sz, arch.halfW * 0.88 * sp.sx, arch.halfH * 0.92 * sp.sy],
        ];
        for (let k = 0; k < wispOffsets.length; k++) {
          const [wx, wy, wz, wsx, wsy] = wispOffsets[k];
          const sm = new SpriteMaterial({
            map: wispTex,
            color: new Color('#FFFFFF'),
            transparent: true,
            opacity: isHorizon ? 0.24 : 0.22,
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

    // Layer C: Crisp windswept sunlit cirrus filament streaks framed visibly in the open sky gaps between horizon cumulus
    this._cirrus = [];
    if (cirrusTex) {
      const cirrusSpecs = [
        { x: -24, y: 5.7, z: -20, sx: 11.5, sy: 1.55, phase: 0.2 },
        { x: -8, y: 6.1, z: -21, sx: 12.0, sy: 1.65, phase: 1.1 },
        { x: 8, y: 5.8, z: -20, sx: 11.5, sy: 1.6, phase: 2.0 },
        { x: 24, y: 6.2, z: -20, sx: 12.0, sy: 1.65, phase: 2.9 },
        { x: 42, y: 5.5, z: -15, sx: 11.0, sy: 1.5, phase: 3.7 },
        { x: -21, y: 5.9, z: 11, sx: 12.0, sy: 1.6, phase: 4.4 },
        { x: 59, y: 5.8, z: 24, sx: 12.0, sy: 1.6, phase: 5.1 },
        { x: 18, y: 6.0, z: 62, sx: 12.5, sy: 1.65, phase: 5.8 },
      ];
      for (const cs of cirrusSpecs) {
        const cm = new SpriteMaterial({
          map: cirrusTex,
          color: new Color('#FFFFFF'),
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          fog: false,
        });
        this._ownedDisposables.push(cm);
        const sp = new Sprite(cm);
        sp.position.set(cs.x, cs.y, cs.z);
        sp.scale.set(cs.sx, cs.sy, 1);
        sp.renderOrder = 8;
        this.cloudGroup.add(sp);
        this._cirrus.push({ sprite: sp, mat: cm, baseX: cs.x, baseY: cs.y, baseZ: cs.z, phase: cs.phase });
      }
    }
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

    // Match sky-bounce ambient emissive to lighting mode: cool sky-blue in day & twilight lavender-indigo in dusk
    // so shadowed cumulus undersides retain rich cerulean / violet hue instead of washing out!
    const isDusk = mode === 'dusk';
    const n = isDusk ? 0 : clamp(night, 0, 1);
    const emHex = isDusk ? '#524990' : n > 0.45 ? '#355482' : '#AED6FA';
    const emInt = isDusk ? 0.24 : 0.18 - n * 0.04;
    const wispHex = isDusk ? '#FFD0A0' : n > 0.45 ? '#9AC0E8' : '#FFFFFF';
    const cirrusHex = isDusk ? '#FFDBA4' : n > 0.45 ? '#B8D4F4' : '#FFFDF9';
    const nightOpacityScale = isDusk ? 1.0 : 1 - n * 0.22;

    for (let i = 0; i < this._clouds.length; i++) {
      const c = this._clouds[i];
      c.mat.emissive.set(emHex);
      c.mat.emissiveIntensity = emInt;
      c._litOpacity = c.baseOpacity * nightOpacityScale;
      for (let k = 0; k < c.wispMats.length; k++) {
        c.wispMats[k].color.set(wispHex);
      }
    }
    if (this._cirrus) {
      const cOp = isDusk ? 0.84 : 0.78 * (1 - n * 0.55);
      for (let i = 0; i < this._cirrus.length; i++) {
        this._cirrus[i].mat.color.set(cirrusHex);
        this._cirrus[i].mat.opacity = cOp;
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

      // Unconditional camera-proximity + optical-axis sightline clearance:
      // NO cloud ever drifts between the camera and city buildings as a ghostly translucent smudge at any zoom level!
      let fade = 1;
      if (camPos) {
        const dx = x - camPos.x;
        const dy = y - camPos.y;
        const dz = z - camPos.z;
        const dist = Math.hypot(dx, dy, dz);
        const surfDist = Math.max(0, dist - c.radius);
        fade = smoothstep(5.5, 11.0, surfDist);

        if (!c.isHorizon && fade > 0.01) {
          _vToCloud.set(dx, dy, dz);
          const proj = _vToCloud.dot(_vDir);
          if (proj > 0 && proj < camToTargetDist * 0.98) {
            // Completely clear the foreground corridor between camera & city target regardless of zoom distance
            fade *= smoothstep(16.0, 28.0, dist);
            if (fade > 0.01) {
              const perp = Math.sqrt(Math.max(0, dist * dist - proj * proj));
              fade *= smoothstep(c.radius + 3.2, c.radius + 8.5, perp);
            }
          }
        }
      }

      if (fade <= 0.015) {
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
      c.depthMesh.visible = needsBlend;
      c.mat.opacity = needsBlend ? alpha : 1;
      const wAlpha = wispBase * fade * alpha;
      for (let k = 0; k < c.wispMats.length; k++) {
        c.wispMats[k].opacity = wAlpha;
      }
    }

    if (this._cirrus) {
      for (let i = 0; i < this._cirrus.length; i++) {
        const cr = this._cirrus[i];
        cr.sprite.position.set(
          cr.baseX + Math.sin(time * 0.012 + cr.phase) * 9.0,
          cr.baseY + Math.sin(time * 0.22 + cr.phase) * 0.25,
          cr.baseZ + Math.cos(time * 0.01 + cr.phase) * 3.0
        );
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
