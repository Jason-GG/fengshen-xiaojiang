// True-3D architectural builders for Services, Leisure, Landmarks & Transit (18 building types / 20 variants)
// Modeled 1-to-1 after assets/buildings-atlas.png with real 3D architectural relief
import {
  Group,
  Shape,
  ExtrudeGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Vector2,
} from 'three';
import {
  UNIT_BOX,
  UNIT_CYL_12,
  UNIT_SPHERE_12,
  UNIT_ICO,
  UNIT_CONE_4,
  gableRoofGeo,
  pedimentGeo,
  mansardFrustumGeo,
  pillSlabGeo,
  hollowOvalBowlGeo,
  waveRoofShellGeo,
  waveBodyGeo,
  archVaultGeo,
  flaredTowerShaftGeo,
  spiralSlideGeo,
  spiralRampGeo,
  taperedCylGeo,
  makeMesh,
} from './primitives.js';

let _railHubWingGeo = null;
let _railHubArchFillGeo = null;
function getRailHubRoofGeos() {
  if (_railHubWingGeo && _railHubArchFillGeo) {
    return { wingGeo: _railHubWingGeo, archFillGeo: _railHubArchFillGeo };
  }
  const N = 24;
  const waveY = (u) => 0.358 + 0.058 * Math.pow(Math.cos(u * Math.PI * 0.5), 1.55);

  // Symmetric sweeping white wing canopy shell (width 0.88 along X, depth 0.19 along Z)
  const wWing = 0.88;
  const dWing = 0.19;
  const thick = 0.036;
  const sWing = new Shape();
  for (let i = 0; i <= N; i++) {
    const u = -1 + (2 * i) / N;
    const x = (u * wWing) / 2;
    const y = waveY(u) + thick;
    if (i === 0) sWing.moveTo(x, y);
    else sWing.lineTo(x, y);
  }
  for (let i = N; i >= 0; i--) {
    const u = -1 + (2 * i) / N;
    const x = (u * wWing) / 2;
    const y = waveY(u);
    sWing.lineTo(x, y);
  }
  sWing.closePath();
  _railHubWingGeo = new ExtrudeGeometry(sWing, { depth: dWing, bevelEnabled: false });
  _railHubWingGeo.translate(0, 0, -dWing / 2);
  _railHubWingGeo.computeVertexNormals();

  // Matching symmetric glazed upper curtain-wall arch fill (zero gap under wing crest!)
  const wFill = 0.78;
  const dFill = 0.14;
  const sFill = new Shape();
  sFill.moveTo(-wFill / 2, 0.335);
  sFill.lineTo(wFill / 2, 0.335);
  for (let i = N; i >= 0; i--) {
    const u = -1 + (2 * i) / N;
    const x = (u * wFill) / 2;
    const y = waveY(u) + 0.004;
    sFill.lineTo(x, y);
  }
  sFill.closePath();
  _railHubArchFillGeo = new ExtrudeGeometry(sFill, { depth: dFill, bevelEnabled: false });
  _railHubArchFillGeo.translate(0, 0, -dFill / 2);
  _railHubArchFillGeo.computeVertexNormals();

  return { wingGeo: _railHubWingGeo, archFillGeo: _railHubArchFillGeo };
}

let _operaShellCache = new Map();
// True 3D double-curved pointed-ogive spherical-vault sail shell for Sydney Opera House
// Opens toward +Z; sharp dorsal ridge at v=0; outer ceramic shell + inner vaulted soffit + crisp front rim
function operaVaultShellGeo(w, h, len, lean = 0.54, thick = 0.015) {
  const key = `os:${w.toFixed(3)}:${h.toFixed(3)}:${len.toFixed(3)}:${lean.toFixed(2)}:${thick.toFixed(3)}`;
  if (_operaShellCache.has(key)) return _operaShellCache.get(key);

  const NU = 14;
  const NV = 7; // per half (left & right split along dorsal ridge for crisp sculptural crease)
  const pos = [];
  const uv = [];
  const idx = [];

  const evalOuter = (u, s, sgn) => {
    const ySpine = h * (0.44 * u + 0.56 * Math.sin(u * Math.PI * 0.5));
    const zSpine = -len * 0.48 + len * (0.48 + lean) * Math.pow(u, 1.52);
    const xRim = w * 0.5 * Math.pow(Math.max(0, 1 - u), 0.72) * (1 + 0.14 * Math.sin(u * Math.PI));
    const yRim = h * Math.pow(u, 0.92);
    const zRim = len * (0.1 + (lean - 0.1) * Math.pow(u, 1.24));

    const x = sgn * xRim * (0.68 * s + 0.32 * Math.sin(s * Math.PI * 0.5));
    const y = ySpine * (1 - s) + yRim * s + h * 0.042 * Math.sin(s * Math.PI) * Math.sin(u * Math.PI);
    const z = zSpine + (zRim - zSpine) * Math.pow(s, 1.36);
    return [x, y, z];
  };

  const evalInner = (u, s, sgn) => {
    const [x, y, z] = evalOuter(u, s, sgn);
    const taper = Math.max(0.06, 1 - u * 0.88);
    const ix = x * (1 - 0.11 * taper);
    const iy = Math.max(0, y - thick * 0.72 * taper);
    const iz = z + thick * (1.25 - 0.35 * s) * taper;
    return [ix, iy, iz];
  };

  const pushVert = (p, uCoord, vCoord) => {
    const vi = pos.length / 3;
    pos.push(p[0], p[1], p[2]);
    uv.push(uCoord, vCoord);
    return vi;
  };

  // Build left half (sgn = -1) and right half (sgn = +1) separately so dorsal ridge has a sharp highlight crease
  for (const sgn of [-1, 1]) {
    const outerGrid = [];
    const innerGrid = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      const oRow = [];
      const iRow = [];
      for (let j = 0; j <= NV; j++) {
        const s = j / NV;
        oRow.push(pushVert(evalOuter(u, s, sgn), s * 1.4, u * 1.8));
        iRow.push(pushVert(evalInner(u, s, sgn), s * 1.4, u * 1.8));
      }
      outerGrid.push(oRow);
      innerGrid.push(iRow);
    }

    for (let i = 0; i < NU; i++) {
      for (let j = 0; j < NV; j++) {
        const a = outerGrid[i][j];
        const b = outerGrid[i + 1][j];
        const c = outerGrid[i + 1][j + 1];
        const d = outerGrid[i][j + 1];
        if (sgn > 0) {
          idx.push(a, b, c, a, c, d);
        } else {
          idx.push(a, c, b, a, d, c);
        }

        const ia = innerGrid[i][j];
        const ib = innerGrid[i + 1][j];
        const ic = innerGrid[i + 1][j + 1];
        const id = innerGrid[i][j + 1];
        if (sgn > 0) {
          idx.push(ia, ic, ib, ia, id, ic);
        } else {
          idx.push(ia, ib, ic, ia, ic, id);
        }
      }
    }

    // Crisp front arched lip rim connecting outer rim (s=1) to inner rim (s=1)
    const rimOut = [];
    const rimIn = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      rimOut.push(pushVert(evalOuter(u, 1, sgn), 0, u));
      rimIn.push(pushVert(evalInner(u, 1, sgn), 0.15, u));
    }
    for (let i = 0; i < NU; i++) {
      const a = rimOut[i];
      const b = rimOut[i + 1];
      const c = rimIn[i + 1];
      const d = rimIn[i];
      if (sgn > 0) {
        idx.push(a, b, c, a, c, d);
      } else {
        idx.push(a, c, b, a, d, c);
      }
    }
  }

  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  _operaShellCache.set(key, g);
  return g;
}

// Recessed splayed bronze-mullion glass curtain wall tucked strictly INSIDE the arched sail opening
function operaGlassWallGeo(w, h, len, lean = 0.54) {
  const key = `og:${w.toFixed(3)}:${h.toFixed(3)}:${len.toFixed(3)}:${lean.toFixed(2)}`;
  if (_operaShellCache.has(key)) return _operaShellCache.get(key);

  const NU = 10;
  const NX = 6;
  const pos = [];
  const uv = [];
  const idx = [];
  const grid = [];

  for (let i = 0; i <= NU; i++) {
    const u = (i / NU) * 0.9;
    const xRim = w * 0.5 * Math.pow(Math.max(0, 1 - u), 0.72) * (1 + 0.14 * Math.sin(u * Math.PI)) * 0.85;
    const y = h * Math.pow(u, 0.92) * 0.88;
    const zRim = len * (0.1 + (lean - 0.1) * Math.pow(u, 1.24));
    // Tucked inside overhanging ceramic brow, subtly faceted outward at center
    const zBase = zRim - len * (0.09 + 0.16 * u);
    const row = [];
    for (let j = 0; j <= NX; j++) {
      const t = -1 + (2 * j) / NX;
      const x = t * xRim;
      const z = zBase + (1 - t * t) * len * 0.055 * (1 - u * 0.5);
      const vi = pos.length / 3;
      pos.push(x, y, z);
      uv.push((t * 0.5 + 0.5) * 1.6, u * 1.6);
      row.push(vi);
    }
    grid.push(row);
  }

  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NX; j++) {
      const a = grid[i][j];
      const b = grid[i][j + 1];
      const c = grid[i + 1][j + 1];
      const d = grid[i + 1][j];
      idx.push(a, b, c, a, c, d);
    }
  }

  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  _operaShellCache.set(key, g);
  return g;
}

// True 11-pointed Fort Wood star bastion (base Y=0, top Y=h)
function fortWoodStarGeo(rOut, rIn, h, points = 11) {
  const key = `fws:${rOut.toFixed(3)}:${rIn.toFixed(3)}:${h.toFixed(3)}:${points}`;
  if (_operaShellCache.has(key)) return _operaShellCache.get(key);
  const s = new Shape();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? rOut : rIn;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  _operaShellCache.set(key, g);
  return g;
}

// Sculpted contrapposto pleated classical toga gown for Statue of Liberty (base Y=0, shoulder Y=0.72)
function libertyGownGeo() {
  if (_operaShellCache.has('libGown')) return _operaShellCache.get('libGown');
  const NU = 20;
  const NT = 32;
  const H = 0.72;
  const pos = [];
  const uv = [];
  const idx = [];

  const profile = [
    [0.0, 0.118, 0.104, 0.0, -0.005],
    [0.18, 0.108, 0.094, 0.002, -0.004],
    [0.36, 0.101, 0.086, 0.005, 0.0],
    [0.54, 0.098, 0.082, 0.008, 0.002],
    [0.7, 0.077, 0.064, 0.004, 0.005],
    [0.86, 0.089, 0.074, 0.0, 0.011],
    [1.0, 0.082, 0.056, 0.0, 0.005],
  ];

  const sampleProfile = (u) => {
    for (let k = 0; k < profile.length - 1; k++) {
      const p0 = profile[k];
      const p1 = profile[k + 1];
      if (u <= p1[0] || k === profile.length - 2) {
        const t = Math.max(0, Math.min(1, (u - p0[0]) / (p1[0] - p0[0])));
        const st = t * t * (3 - 2 * t);
        return [
          p0[1] + (p1[1] - p0[1]) * st,
          p0[2] + (p1[2] - p0[2]) * st,
          p0[3] + (p1[3] - p0[3]) * st,
          p0[4] + (p1[4] - p0[4]) * st,
        ];
      }
    }
    return [0.082, 0.056, 0, 0.005];
  };

  const grid = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const [rx, rz, cx, cz] = sampleProfile(u);
    const y = u * H;
    const pleatAmp = 0.082 * (1 - u * 0.42);
    const row = [];
    for (let j = 0; j <= NT; j++) {
      const th = (j / NT) * Math.PI * 2;
      const drape =
        1 +
        pleatAmp * Math.sin(14 * th + u * 2.1) +
        0.045 * Math.cos(6 * th - u * 1.5);
      const x = cx + Math.sin(th) * rx * drape;
      const z = cz + Math.cos(th) * rz * drape;
      const vi = pos.length / 3;
      pos.push(x, y, z);
      uv.push(j / NT, u);
      row.push(vi);
    }
    grid.push(row);
  }

  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NT; j++) {
      const a = grid[i][j];
      const b = grid[i][j + 1];
      const c = grid[i + 1][j + 1];
      const d = grid[i + 1][j];
      idx.push(a, b, c, a, c, d);
    }
  }

  // Cap top & bottom cleanly
  const topCenter = pos.length / 3;
  pos.push(0, H, 0.005);
  uv.push(0.5, 1);
  for (let j = 0; j < NT; j++) {
    idx.push(topCenter, grid[NU][j], grid[NU][j + 1]);
  }
  const botCenter = pos.length / 3;
  pos.push(0, 0, -0.005);
  uv.push(0.5, 0);
  for (let j = 0; j < NT; j++) {
    idx.push(botCenter, grid[0][j + 1], grid[0][j]);
  }

  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  _operaShellCache.set('libGown', g);
  return g;
}

// Tapered flat-blade radiant crown spike for Statue of Liberty (base Y=0, tip Y=len)
function libertyCrownRayGeo(len = 0.115, baseW = 0.022, thick = 0.008) {
  const key = `lcr:${len.toFixed(3)}:${baseW.toFixed(3)}:${thick.toFixed(3)}`;
  if (_operaShellCache.has(key)) return _operaShellCache.get(key);
  const s = new Shape();
  s.moveTo(-baseW * 0.5, 0);
  s.lineTo(baseW * 0.5, 0);
  s.lineTo(0, len);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  g.computeVertexNormals();
  _operaShellCache.set(key, g);
  return g;
}

// Sculpted 24k gilded torch flame teardrop (base Y=0, tip Y=0.145)
function libertyFlameGeo() {
  if (_operaShellCache.has('libFlame')) return _operaShellCache.get('libFlame');
  const pts = [
    new Vector2(0.001, 0.0),
    new Vector2(0.024, 0.012),
    new Vector2(0.036, 0.036),
    new Vector2(0.034, 0.068),
    new Vector2(0.023, 0.1),
    new Vector2(0.01, 0.128),
    new Vector2(0.001, 0.146),
  ];
  const g = new LatheGeometry(pts, 12);
  g.computeVertexNormals();
  _operaShellCache.set('libFlame', g);
  return g;
}

function addAnimatedFountainSpray(b, fx, fy, fz, radius = 0.04, height = 0.11) {
  b.addAnimated((group, p, animated, gx, gy) => {
    const sprayMat = p.std('#E0F7FF', 0.16, 0.1, {
      emissive: '#38BDF8',
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const jet = new Group();
    jet.position.set(fx, fy, fz);
    jet.add(makeMesh(taperedCylGeo(radius * 0.32, radius * 0.65, height, 8), sprayMat, 0, height * 0.5, 0, 1, 1, 1, 0, 0, 0, false, false));
    jet.add(makeMesh(UNIT_SPHERE_12, sprayMat, 0, height * 0.95, 0, radius * 2.1, radius * 1.15, radius * 2.1, 0, 0, 0, false, false));
    group.add(jet);
    animated.push({ type: 'spray', mesh: jet, phase: (gx * 0.9 + gy * 1.3) % 6.28 });
  });
}

export function buildCivicOrLandmark(b, pal, id, lv, shared, extra = {}) {
  const {
    tx, st, as, bm, wc, pp, ms, cp, ws,
    whiteMat,
    creamMat,
    stoneMat,
    concrete,
    steelMat,
    roofMat,
    lawn,
    hedge,
    goldMat,
    poolCyan,
    warmWin,
    coolWin,
  } = shared;

  switch (id) {
    // =========================================================================
    // 13. FIRE STATION (Atlas Row 3 Col 4: Crimson Brick + Tall Hose Tower + 3 Engine Bays + 3D Fire Engine)
    // =========================================================================
    case 'fire_station': {
      const brick = tx('redBrick', null, 0.74);
      const limestone = as('#EFE4D0', 0.72);
      const bayRed = pal.std('#991B1B', 0.5, 0.22);
      const darkBay = pal.std('#1E293B', 0.85);
      const roofGravel = roofMat;

      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.addContactAo(0.06, 0.061, -0.05, 0.74, 0.6, 0.3);
      b.addContactAo(-0.27, 0.061, -0.22, 0.28, 0.28, 0.28);
      // Main crimson brick firehouse hall + limestone belt & top cornice
      b.box(brick, 0.06, 0.25, -0.05, 0.66, 0.37, 0.52);
      b.box(limestone, 0.06, 0.245, -0.05, 0.685, 0.024, 0.545);
      b.box(limestone, 0.06, 0.445, -0.05, 0.7, 0.032, 0.56);
      b.box(brick, 0.06, 0.478, -0.05, 0.66, 0.036, 0.52);
      b.box(roofGravel, 0.06, 0.482, -0.05, 0.6, 0.02, 0.46);

      // Tall square corner hose-drying tower with louvered belfry openings & limestone cornice
      b.box(brick, -0.27, 0.48, -0.22, 0.21, 0.84, 0.21);
      b.box(limestone, -0.27, 0.68, -0.22, 0.23, 0.022, 0.23);
      b.box(limestone, -0.27, 0.91, -0.22, 0.24, 0.032, 0.24);
      b.box(brick, -0.27, 0.94, -0.22, 0.21, 0.03, 0.21);
      // Louvered tower belfry arches
      b.box(darkBay, -0.27, 0.8, -0.112, 0.09, 0.12, 0.012);
      b.box(darkBay, -0.162, 0.8, -0.22, 0.012, 0.12, 0.09);

      // 3 recessed fire-engine garage bays with limestone arches (right bay partially open!)
      for (let i = 0; i < 3; i++) {
        const bx = -0.13 + i * 0.19;
        b.box(limestone, bx, 0.15, 0.214, 0.16, 0.175, 0.018);
        if (i === 2) {
          b.box(darkBay, bx, 0.145, 0.218, 0.13, 0.155, 0.012);
          b.box(bayRed, bx, 0.2, 0.222, 0.13, 0.045, 0.01);
        } else {
          b.box(bayRed, bx, 0.145, 0.218, 0.132, 0.155, 0.012);
          b.box(warmWin, bx, 0.175, 0.226, 0.105, 0.032, 0.006);
        }
        // Recessed upstairs windows with cream sills & lintels (front +Z AND rear -Z for 360° fidelity!)
        b.box(limestone, bx, 0.34, 0.214, 0.11, 0.115, 0.016);
        b.box(warmWin, bx, 0.34, 0.22, 0.084, 0.09, 0.008);
        b.box(limestone, bx, 0.34, -0.314, 0.11, 0.115, 0.016);
        b.box(warmWin, bx, 0.34, -0.32, 0.084, 0.09, 0.008);
        b.box(limestone, bx, 0.16, -0.314, 0.11, 0.105, 0.016);
        b.box(warmWin, bx, 0.16, -0.32, 0.084, 0.082, 0.008);
      }
      // Side facade (+X) framed brick firehouse windows
      for (const wz of [-0.18, 0.06]) {
        for (const wy of [0.16, 0.34]) {
          b.box(limestone, 0.394, wy, wz, 0.016, 0.105, 0.105);
          b.box(warmWin, 0.4, wy, wz, 0.008, 0.082, 0.082);
        }
      }

      // Red rooftop pennant flag & detailed miniature 3D fire engine parked on apron!
      b.cyl(steelMat, 0.06, 0.56, -0.05, 0.007, 0.16, 6);
      b.box(pal.std('#EF4444', 0.55), 0.105, 0.615, -0.05, 0.085, 0.045, 0.01);
      b.addVehicle(0.18, 0.062, 0.34, Math.PI / 2, '#DC2626', 'fire_truck');
      break;
    }

    // =========================================================================
    // 14. POLICE STATION (Atlas Row 3 Col 5: Symmetrical White & Royal-Blue Precinct + Full 360° Multi-Pane Windows + Stepped Hipped Roof + Portico + Patrol Cruisers!)
    // =========================================================================
    case 'police_station': {
      const cobalt = pal.std('#2458C8', 0.38, 0.26);
      const deepBlue = pal.std('#1A3FA0', 0.42, 0.28);
      const cobaltRoof = ms('#4B7BD8', 0.54, 0.18);
      const deepBlueRoof = ms('#3960B8', 0.56, 0.2);
      const facadeW = st('#F3F5F8', 0.62);
      const trimStone = as('#E2E7EE', 0.7);
      const winGlass = pal.glass('#24628F', '#BAE6FD', 0.62);

      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.addContactAo(0, 0.061, -0.07, 0.84, 0.58, 0.32);
      // Symmetrical civic wings + raised central headquarters block + limestone base plinth
      b.box(trimStone, 0, 0.088, -0.07, 0.79, 0.056, 0.53);
      b.box(facadeW, 0, 0.285, -0.07, 0.76, 0.42, 0.5);
      b.box(facadeW, 0, 0.34, -0.07, 0.35, 0.52, 0.54);
      // Crisp white architectural corner pilasters & mid-floor cornice belt
      for (const [px, pz] of [[-0.37, 0.18], [0.37, 0.18], [-0.37, -0.32], [0.37, -0.32], [-0.175, 0.2], [0.175, 0.2], [-0.175, -0.34], [0.175, -0.34]]) {
        b.box(trimStone, px, 0.3, pz, 0.036, 0.44, 0.036);
      }
      b.box(cobalt, 0, 0.282, -0.07, 0.785, 0.026, 0.525);
      // Crisp white eave cornices + stepped royal-blue sloped mansard/hipped roof caps (matching Atlas Row 3 Col 5!)
      b.box(facadeW, 0, 0.502, -0.07, 0.8, 0.026, 0.54);
      b.addGeo(mansardFrustumGeo(0.68, 0.42, 0.79, 0.53, 0.075), cobaltRoof, 0, 0.515, -0.07);
      b.box(facadeW, 0, 0.606, -0.07, 0.39, 0.026, 0.58);
      b.addGeo(mansardFrustumGeo(0.28, 0.45, 0.38, 0.56, 0.085), deepBlueRoof, 0, 0.618, -0.07);

      // Deeply recessed cobalt-framed multi-pane windows on ALL 4 facades (front +Z, rear -Z, left -X, right +X!)
      const addPoliceWinZ = (wx, wy, wz, sign) => {
        b.box(cobalt, wx, wy, wz + sign * 0.005, 0.076, 0.105, 0.014);
        b.box(winGlass, wx, wy, wz + sign * 0.01, 0.056, 0.084, 0.008);
        b.box(facadeW, wx, wy, wz + sign * 0.014, 0.058, 0.008, 0.004, 0, 0, 0, false, false);
        b.box(facadeW, wx, wy, wz + sign * 0.014, 0.008, 0.086, 0.004, 0, 0, 0, false, false);
      };
      const addPoliceWinX = (wx, wy, wz, sign) => {
        b.box(cobalt, wx + sign * 0.005, wy, wz, 0.014, 0.105, 0.092);
        b.box(winGlass, wx + sign * 0.01, wy, wz, 0.008, 0.084, 0.072);
        b.box(facadeW, wx + sign * 0.014, wy, wz, 0.004, 0.008, 0.074, 0, 0, 0, false, false);
        b.box(facadeW, wx + sign * 0.014, wy, wz, 0.004, 0.086, 0.008, 0, 0, 0, false, false);
      };
      for (const wy of [0.185, 0.39]) {
        for (const wx of [-0.28, -0.18, 0.18, 0.28]) {
          addPoliceWinZ(wx, wy, 0.18, 1);
          addPoliceWinZ(wx, wy, -0.32, -1);
        }
        // Central rear windows too!
        for (const wx of [-0.07, 0.07]) {
          addPoliceWinZ(wx, wy, -0.34, -1);
        }
        for (const wz of [-0.21, -0.07, 0.07]) {
          addPoliceWinX(0.38, wy, wz, 1);
          addPoliceWinX(-0.38, wy, wz, -1);
        }
      }

      // Grand front colonnaded entrance portico with royal-blue awning & golden police shield crest
      b.box(stoneMat, 0, 0.08, 0.23, 0.32, 0.04, 0.17);
      b.box(facadeW, 0, 0.21, 0.19, 0.27, 0.23, 0.08);
      for (const cx of [-0.115, -0.04, 0.04, 0.115]) {
        b.cyl(facadeW, cx, 0.195, 0.285, 0.015, 0.2, 8);
      }
      b.box(cobalt, 0, 0.31, 0.245, 0.32, 0.044, 0.15);
      b.box(deepBlue, 0, 0.312, 0.322, 0.24, 0.024, 0.01);
      // Golden police badge shield & upper central pediment window
      b.box(goldMat, 0, 0.455, 0.208, 0.095, 0.11, 0.022);
      b.box(deepBlue, 0, 0.455, 0.22, 0.055, 0.065, 0.008);
      b.box(winGlass, 0, 0.17, 0.234, 0.13, 0.13, 0.01);

      // Rooftop comms mast + dish + animated pulsing sky-blue police beacon!
      b.cyl(steelMat, 0, 0.77, -0.07, 0.012, 0.18, 8);
      b.box(steelMat, 0.05, 0.76, -0.07, 0.08, 0.008, 0.008);
      b.addAnimated((group, p, animated) => {
        const bMat = p.std('#38BDF8', 0.18, 0.2, { emissive: '#38BDF8', emissiveIntensity: 0.95, beacon: true });
        const orb = makeMesh(UNIT_SPHERE_12, bMat, 0, 0.87, -0.07, 0.068, 0.068, 0.068, 0, 0, 0, false, false);
        group.add(orb);
        animated.push({ type: 'beacon', mesh: orb });
      });

      // Twin miniature 3D patrol cruisers + corner manicured shrubs
      b.addVehicle(-0.24, 0.062, 0.34, Math.PI / 2, '#1D4ED8', 'police');
      b.addVehicle(0.24, 0.062, 0.34, Math.PI / 2, '#1D4ED8', 'police');
      b.box(hedge, -0.37, 0.082, 0.28, 0.07, 0.044, 0.12);
      b.box(hedge, 0.37, 0.082, 0.28, 0.07, 0.044, 0.12);
      break;
    }

    // =========================================================================
    // 15. SCHOOL (Atlas Row 7 Col 1: Yellow-Brick U-Wing + Gabled Terracotta Roofs + Clocktower + Playground!)
    // =========================================================================
    case 'school': {
      const yBrick = pal.textured('yellowBrick', { roughness: 0.74 });
      const terra = pal.textured('terracottaRoof', { roughness: 0.72 });
      const clockMat = pal.textured('clockFace', { roughness: 0.35 });
      const courtMat = pal.textured('schoolCourt', { roughness: 0.76 });

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Central rear academic wing + true ExtrudeGeometry pitched terracotta gable roof + rear windows
      b.box(yBrick, 0, 0.21, -0.18, 0.78, 0.29, 0.28);
      b.addGeo(gableRoofGeo(0.82, 0.14, 0.33), terra, 0, 0.352, -0.18);
      for (const rwx of [-0.28, -0.1, 0.1, 0.28]) {
        for (const wy of [0.15, 0.26]) {
          b.box(creamMat, rwx, wy, -0.324, 0.105, 0.068, 0.012);
          b.box(warmWin, rwx, wy, -0.33, 0.082, 0.05, 0.006);
        }
      }

      // Two symmetrical forward-projecting classroom wings + pitched gable roofs (ridge along Z!)
      for (const sx of [-0.27, 0.27]) {
        b.box(yBrick, sx, 0.195, 0.06, 0.24, 0.26, 0.34);
        b.addGeo(gableRoofGeo(0.38, 0.12, 0.28), terra, sx, 0.322, 0.06, 1, 1, 1, Math.PI / 2);
        // Framed windows on wing front & outer sides
        for (const wy of [0.15, 0.26]) {
          b.box(creamMat, sx, wy, 0.234, 0.13, 0.068, 0.012);
          b.box(warmWin, sx, wy, 0.24, 0.105, 0.05, 0.006);
        }
        const ox = sx > 0 ? sx + 0.124 : sx - 0.124;
        for (const wz of [-0.02, 0.12]) {
          b.box(creamMat, ox, 0.22, wz, 0.012, 0.085, 0.088);
          b.box(warmWin, ox + (sx > 0 ? 0.005 : -0.005), 0.22, wz, 0.006, 0.065, 0.068);
        }
      }

      // Iconic central projecting entrance + clocktower pediment with crisp golden clock face & cupola!
      b.box(yBrick, 0, 0.28, -0.04, 0.22, 0.42, 0.18);
      b.addGeo(gableRoofGeo(0.22, 0.13, 0.26), terra, 0, 0.488, -0.04, 1, 1, 1, Math.PI / 2);
      b.box(creamMat, 0, 0.14, 0.055, 0.12, 0.14, 0.016);
      b.box(warmWin, 0, 0.14, 0.062, 0.08, 0.11, 0.008);
      // Clock face medallion on clocktower front
      b.cyl(clockMat, 0, 0.42, 0.054, 0.055, 0.014, 14, 0, Math.PI / 2);
      // Cupola bell lantern atop clocktower
      b.cyl(creamMat, 0, 0.62, -0.04, 0.045, 0.075, 8);
      b.cone(terra, 0, 0.7, -0.04, 0.058, 0.09, false);

      // Front multi-sport basketball/playground court + landscaped trees
      b.box(stoneMat, 0, 0.064, 0.25, 0.34, 0.01, 0.26, 0, 0, 0, false, true);
      b.box(courtMat, 0, 0.07, 0.27, 0.29, 0.008, 0.2, 0, 0, 0, false, true);
      b.addMiniTree(-0.37, 0.058, 0.34, 0.52, 'oak');
      b.addMiniTree(0.37, 0.058, 0.34, 0.52, 'oak');
      break;
    }

    // =========================================================================
    // 16. HOSPITAL (Atlas Row 3 Col 2: Crisp White & Mint L-Wing + Sun-Breakers + Panoramic Elevator + Twin Helipads + ER!)
    // =========================================================================
    case 'hospital': {
      const clinWhite = st('#F5F9FA', 0.54, 0.05, 0.012);
      const mint = pal.std('#2FA8A2', 0.4, 0.18);
      const darkWinFrame = pal.std('#1E3A52', 0.44, 0.28);
      const crossRed = pal.std('#E11D48', 0.36, 0.12, { emissive: '#E11D48', emissiveIntensity: 0.35, nightWindow: true });
      const padBeacon = pal.std('#FBBF24', 0.22, 0.1, { emissive: '#F59E0B', emissiveIntensity: 0.9, nightWindow: true });
      const crossPad = pal.textured('redCrossPad', { roughness: 0.5 });
      const hospWin = pal.textured('hospitalGlass', {
        roughness: 0.16,
        metalness: 0.26,
        emissiveTex: 'hospitalEmissive',
        emissiveColor: '#E0F9FF',
        nightScale: 0.66,
      });
      const elevGlass = pal.std('#67E8F9', 0.12, 0.32, { transparent: true, opacity: 0.36, depthWrite: false, emissive: '#A5F3FC', emissiveIntensity: 0.12, nightWindow: true });

      b.box(shared.paverMat || concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.addContactAo(-0.11, 0.061, -0.15, 0.7, 0.5, 0.32);
      b.addContactAo(0.18, 0.061, 0.11, 0.44, 0.5, 0.3);
      // Marked ambulance apron parking bays in front of ER portico
      const apronDark = tx('roadAsphalt', null, 0.86);
      b.box(apronDark, -0.09, 0.064, 0.365, 0.34, 0.008, 0.14, 0, 0, 0, false, true);
      for (const bx of [-0.24, -0.09, 0.06]) {
        b.box(clinWhite, bx, 0.069, 0.365, 0.01, 0.004, 0.12, 0, 0, 0, false, false);
      }

      const buildWardBlock = (cx, cz, w, d, floors, floorH = 0.145) => {
        const y0 = 0.06;
        const totH = floors * floorH;
        // Recessed mullioned hospital ward glazing core + dark recessed window frames
        b.box(hospWin, cx, y0 + totH * 0.5, cz, w - 0.036, totH - 0.01, d - 0.036);
        for (let f = 0; f <= floors; f++) {
          const fy = y0 + f * floorH;
          b.box(clinWhite, cx, fy + 0.026, cz, w + 0.014, 0.048, d + 0.014);
          if (f < floors) {
            // Horizontal architectural sun-breaker eyebrow & recessed dark sill per story
            b.box(clinWhite, cx, fy + floorH - 0.006, cz, w + 0.038, 0.012, d + 0.038, 0, 0, 0, false, false);
            b.box(darkWinFrame, cx, fy + 0.052, cz, w - 0.018, 0.01, d - 0.018, 0, 0, 0, false, false);
          }
        }
        // Corner pilasters & intermediate vertical mullions + teal accent sun-fins on ALL 4 facades
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            b.box(clinWhite, cx + sx * (w * 0.5 - 0.018), y0 + totH * 0.5, cz + sz * (d * 0.5 - 0.018), 0.044, totH + 0.03, 0.044);
          }
        }
        const baysX = w > 0.5 ? 3 : 2;
        for (let i = 1; i < baysX; i++) {
          const mx = cx - w * 0.5 + (w * i) / baysX;
          b.box(clinWhite, mx, y0 + totH * 0.5, cz + d * 0.5 - 0.01, 0.022, totH + 0.02, 0.024);
          b.box(clinWhite, mx, y0 + totH * 0.5, cz - d * 0.5 + 0.01, 0.022, totH + 0.02, 0.024);
          b.box(mint, mx, y0 + totH * 0.5, cz + d * 0.5 + 0.01, 0.01, totH - 0.04, 0.02);
        }
        for (const mz of [cz - d * 0.16, cz + d * 0.16]) {
          b.box(clinWhite, cx + w * 0.5 - 0.01, y0 + totH * 0.5, mz, 0.024, totH + 0.02, 0.022);
          b.box(clinWhite, cx - w * 0.5 + 0.01, y0 + totH * 0.5, mz, 0.024, totH + 0.02, 0.022);
          b.box(mint, cx + w * 0.5 + 0.01, y0 + totH * 0.5, mz, 0.02, totH - 0.04, 0.01);
        }
        b.box(mint, cx, y0 + totH + 0.058, cz, w + 0.026, 0.032, d + 0.026);
        return y0 + totH + 0.072;
      };

      // Stepped L-wing main hospital wards + textured commercial ballast-gravel rooftop membranes
      const yMain = buildWardBlock(-0.11, -0.15, 0.62, 0.42, 5, 0.145);
      const yWing = buildWardBlock(0.18, 0.11, 0.36, 0.42, 4, 0.145);
      b.box(roofMat, -0.11, yMain + 0.003, -0.15, 0.56, 0.004, 0.36, 0, 0, 0, false, true);
      b.box(roofMat, 0.18, yWing + 0.003, 0.11, 0.31, 0.004, 0.36, 0, 0, 0, false, true);

      // Protruding panoramic glazed exterior elevator shaft with LIVE animated lit glass elevator cab & passengers!
      b.box(clinWhite, 0.01, 0.44, 0.075, 0.095, 0.74, 0.075);
      b.box(elevGlass, 0.01, 0.44, 0.112, 0.066, 0.68, 0.028, 0, 0, 0, false, false);
      b.box(mint, 0.01, 0.82, 0.085, 0.105, 0.035, 0.088);
      b.addAnimated((group, p, animated, gx, gy) => {
        const cabGlow = p.std('#FFFBEB', 0.3, 0.1, { emissive: '#FEF08A', emissiveIntensity: 0.55, nightWindow: true, baseEmissive: 0.45, nightScale: 0.6 });
        const cabFrame = p.std('#334155', 0.4, 0.5);
        const figDark = p.std('#1E293B', 0.75);
        const figCoat = p.std('#E0F2FE', 0.65);
        const cab = new Group();
        cab.position.set(0.01, 0.32, 0.106);
        cab.add(makeMesh(UNIT_BOX, cabGlow, 0, 0, -0.006, 0.056, 0.078, 0.02, 0, 0, 0, false, false));
        cab.add(makeMesh(UNIT_BOX, cabFrame, 0, 0.04, 0, 0.06, 0.008, 0.026, 0, 0, 0, false, false));
        cab.add(makeMesh(UNIT_BOX, cabFrame, 0, -0.04, 0, 0.06, 0.008, 0.026, 0, 0, 0, false, false));
        // Two tiny silhouettes riding inside the glowing panoramic elevator!
        cab.add(makeMesh(UNIT_BOX, figCoat, -0.014, -0.008, 0.004, 0.016, 0.042, 0.012, 0, 0, 0, false, false));
        cab.add(makeMesh(UNIT_SPHERE_12, figDark, -0.014, 0.02, 0.004, 0.014, 0.014, 0.014, 0, 0, 0, false, false));
        cab.add(makeMesh(UNIT_BOX, figDark, 0.014, -0.01, 0.004, 0.016, 0.038, 0.012, 0, 0, 0, false, false));
        cab.add(makeMesh(UNIT_SPHERE_12, figDark, 0.014, 0.016, 0.004, 0.014, 0.014, 0.014, 0, 0, 0, false, false));
        group.add(cab);
        animated.push({ type: 'elevator', mesh: cab, yMin: 0.16, yMax: 0.72, speed: 0.55, phase: (gx + gy) * 0.7 });
      });
      // Illuminated hospital main facade & ER signage
      b.addWallBillboard(-0.11, yMain + 0.045, 0.072, 0.36, 0.082, 0, 'signHospital', 0.28);

      // Mint vertical stairwell core accent + Red Cross emblems on FRONT (+Z), REAR (-Z), AND LEFT (-X)
      b.box(mint, -0.22, 0.43, 0.07, 0.09, 0.72, 0.024);
      b.box(crossRed, -0.22, 0.72, 0.086, 0.064, 0.02, 0.01);
      b.box(crossRed, -0.22, 0.72, 0.086, 0.02, 0.064, 0.01);

      b.box(mint, -0.11, 0.44, -0.368, 0.12, 0.72, 0.022);
      b.box(clinWhite, -0.11, 0.69, -0.382, 0.105, 0.105, 0.012);
      b.box(crossRed, -0.11, 0.69, -0.391, 0.07, 0.022, 0.008);
      b.box(crossRed, -0.11, 0.69, -0.391, 0.022, 0.07, 0.008);

      b.box(clinWhite, -0.43, 0.69, -0.15, 0.012, 0.105, 0.105);
      b.box(crossRed, -0.438, 0.69, -0.15, 0.008, 0.022, 0.07);
      b.box(crossRed, -0.438, 0.69, -0.15, 0.008, 0.07, 0.022);

      // Rooftop mechanical penthouse + HVAC chillers/ducting + aviation windsock + hospital comms mast!
      b.box(clinWhite, -0.28, yMain + 0.04, -0.2, 0.18, 0.08, 0.16);
      b.addRooftopHvac(-0.16, yMain, -0.24, 0.85, 0);
      b.addRooftopHvac(-0.28, yMain, -0.05, 0.78, Math.PI / 2);
      // Aviation windsock & comms mast near main helipad
      b.cyl(steelMat, -0.36, yMain + 0.075, -0.02, 0.007, 0.15, 6);
      b.cyl(crossRed, -0.33, yMain + 0.135, -0.02, 0.012, 0.048, 6, 0, 0, Math.PI / 2.2);
      b.cyl(clinWhite, -0.31, yMain + 0.13, -0.02, 0.009, 0.02, 6, 0, 0, Math.PI / 2.2);
      b.cyl(steelMat, -0.31, yMain + 0.16, -0.24, 0.008, 0.18, 6);

      // Twin Red-Cross helipads with raised safety-net rims & 4 glowing approach beacons each!
      const addHelipadDetails = (hx, hy, hz, r) => {
        b.cyl(clinWhite, hx, hy + 0.018, hz, r, 0.026, 20);
        b.cyl(crossPad, hx, hy + 0.036, hz, r - 0.016, 0.012, 20);
        b.torus(steelMat, hx, hy + 0.034, hz, (r + 0.012) * 2, (r + 0.012) * 2, 0.1, 0, Math.PI / 2, 0);
        for (let i = 0; i < 4; i++) {
          const ba = (i * Math.PI) / 2 + Math.PI / 4;
          b.sphere(padBeacon, hx + Math.cos(ba) * (r + 0.012), hy + 0.042, hz + Math.sin(ba) * (r + 0.012), 0.018, 0.014, 0.018, false, false);
        }
      };
      addHelipadDetails(0.04, yMain, -0.15, 0.138);
      addHelipadDetails(0.18, yWing, 0.11, 0.165);

      // Ground-floor covered ER ambulance portico + SEE-THROUGH ER lobby with medical staff & visitors inside!
      const erRoom = pal.std('#ECFEFF', 0.65, 0.04, { emissive: '#E0F9FF', emissiveIntensity: 0.28, nightWindow: true, baseEmissive: 0.28, nightScale: 0.55 });
      b.box(clinWhite, -0.15, 0.15, 0.2, 0.32, 0.18, 0.2);
      b.box(erRoom, -0.15, 0.115, 0.315, 0.22, 0.095, 0.045);
      b.addPerson(-0.2, 0.072, 0.325, 0.2, '#F8FAFC', '#0F766E', '#F5CBA7', '#0F172A', 0.74, 'stand');
      b.addPerson(-0.1, 0.072, 0.325, -0.3, '#38BDF8', '#1E293B', '#FDE2C4', '#3B2314', 0.74, 'stand');
      b.box(elevGlass, -0.15, 0.115, 0.344, 0.22, 0.092, 0.01, 0, 0, 0, false, false);
      b.box(darkWinFrame, -0.15, 0.115, 0.348, 0.012, 0.092, 0.008);
      b.box(mint, -0.15, 0.245, 0.22, 0.34, 0.022, 0.26);
      b.cyl(crossPad, -0.15, 0.264, 0.22, 0.105, 0.012, 16);
      b.addWallBillboard(-0.15, 0.23, 0.356, 0.26, 0.06, 0, 'signHospital', 0.26);
      // ER portico overhang with illuminated crimson signage fascia + white cross
      b.box(clinWhite, -0.15, 0.19, 0.365, 0.26, 0.028, 0.115);
      b.box(crossRed, -0.15, 0.194, 0.425, 0.18, 0.026, 0.012);
      b.box(clinWhite, -0.15, 0.194, 0.432, 0.036, 0.01, 0.006);
      b.box(clinWhite, -0.15, 0.194, 0.432, 0.01, 0.024, 0.006);
      b.cyl(clinWhite, -0.26, 0.125, 0.405, 0.013, 0.13, 8);
      b.cyl(clinWhite, -0.04, 0.125, 0.405, 0.013, 0.13, 8);

      // Detailed miniature 3D white ambulance + healing-garden planters, bench, bollard lamps & courtyard oak
      b.addVehicle(-0.15, 0.066, 0.375, 0.0, '#FFFFFF', 'ambulance');
      b.addMiniTree(-0.37, 0.058, 0.33, 0.54, 'oak');
      b.addPlanterBox(-0.36, 0.062, 0.19, 0.11, 0.042, 0.032, '#34D399', Math.PI / 2);
      b.addBench(-0.37, 0.062, 0.05, Math.PI / 2, 0.9);
      b.addPlanterBox(0.32, 0.062, 0.38, 0.12, 0.042, 0.032, '#F472B6');
      b.addBollardLamp(0.14, 0.062, 0.41, 0.85);
      b.addBollardLamp(-0.29, 0.062, 0.41, 0.85);
      break;
    }

    // =========================================================================
    // 17. UNIVERSITY (Atlas Row 4 Col 1: Classical Domed Limestone Hall + Curved Modern Glass Library + Quad!)
    // =========================================================================
    case 'university': {
      const stone = as(null, 0.66);
      const libGlass = pal.textured('curtainGlass', { roughness: 0.22, metalness: 0.24, emissiveTex: 'glassEmissive', nightScale: 0.52 });
      const tealDome = cp('#9BE0CE', 0.42, 0.36, 1.2);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Quad stone walkways
      b.box(stoneMat, -0.04, 0.063, 0.24, 0.62, 0.01, 0.12, 0, 0, 0, false, true);
      b.box(stoneMat, -0.18, 0.063, 0.18, 0.12, 0.01, 0.32, 0, 0, 0, false, true);

      // Left: Neoclassical limestone domed hall with grand portico columns & true triangular pediment!
      b.box(stoneMat, -0.2, 0.09, -0.14, 0.46, 0.06, 0.46);
      b.box(stone, -0.2, 0.27, -0.15, 0.42, 0.32, 0.4);
      b.box(creamMat, -0.2, 0.44, -0.15, 0.45, 0.028, 0.43);
      // 4 fluted portico columns + classical triangular pediment facing +Z
      for (const cx of [-0.32, -0.24, -0.16, -0.08]) {
        b.cyl(whiteMat, cx, 0.25, 0.08, 0.015, 0.28, 8);
      }
      b.box(creamMat, -0.2, 0.395, 0.075, 0.31, 0.026, 0.08);
      b.addGeo(pedimentGeo(0.32, 0.1, 0.08), creamMat, -0.2, 0.408, 0.075);
      // Colonnaded drum & copper-verdigris ribbed dome + lantern
      b.cyl(creamMat, -0.2, 0.51, -0.15, 0.145, 0.12, 16);
      b.sphere(tealDome, -0.2, 0.585, -0.15, 0.28, 0.25, 0.28);
      b.cyl(whiteMat, -0.2, 0.72, -0.15, 0.036, 0.06, 10);
      b.cone(tealDome, -0.2, 0.77, -0.15, 0.04, 0.06, false);

      // Right: Sweeping curved modern sky-blue glass library wing with cantilevered white louvers!
      for (let f = 0; f < 3; f++) {
        const fy = 0.07 + f * 0.115;
        b.addGeo(pillSlabGeo(0.46, 0.26, 0.022), whiteMat, 0.22, fy, 0.02, 1, 1, 1, 1.32);
        b.addGeo(pillSlabGeo(0.42, 0.22, 0.095), libGlass, 0.22, fy + 0.022, 0.02, 1, 1, 1, 1.32);
      }
      b.addGeo(pillSlabGeo(0.49, 0.28, 0.028), whiteMat, 0.22, 0.415, 0.02, 1, 1, 1, 1.32);

      // Campus quad circular turquoise fountain + animated sparkling spray + oaks
      b.cyl(whiteMat, -0.02, 0.085, 0.27, 0.105, 0.04, 14);
      b.cyl(poolCyan, -0.02, 0.108, 0.27, 0.086, 0.012, 14, 0, 0, 0, false, true);
      addAnimatedFountainSpray(b, -0.02, 0.112, 0.27, 0.026, 0.075);
      b.addMiniTree(-0.36, 0.058, 0.31, 0.62, 'oak');
      b.addMiniTree(0.32, 0.058, 0.34, 0.56, 'oak');
      break;
    }

    // =========================================================================
    // 18. PARK (Atlas Row 4 Col 2: Pink Sakura Blossoms + Winding Koi Pond + Curved Red Wooden Bridge!)
    // =========================================================================
    case 'park': {
      const wood = pal.std('#A13C27', 0.72);
      const railWood = pal.std('#C24930', 0.7);
      const boulder = wc('#959DA6', 0.88);
      const lily = pal.std('#38A149', 0.78);
      const gravel = tx('roofGravel', '#DDD3BE', 0.92);
      const koiOrange = pal.std('#F97316', 0.4, 0.1);
      const koiWhite = pal.std('#FFFBEB', 0.4, 0.08);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Winding gravel garden path & stone stepping stones
      b.box(gravel, 0.18, 0.063, -0.24, 0.36, 0.008, 0.09, -0.45, 0, 0, false, true);
      b.box(gravel, -0.18, 0.063, 0.28, 0.38, 0.008, 0.09, -0.45, 0, 0, false, true);
      for (const [sx, sz] of [[-0.26, 0.16], [-0.21, 0.11], [-0.16, 0.07]]) {
        b.cyl(stoneMat, sx, 0.066, sz, 0.026, 0.008, 8, 0, 0, 0, false, true);
      }

      // Multi-lobe recessed turquoise koi pond with natural stone edge, lily pads & koi accents
      b.cyl(stoneMat, -0.11, 0.064, -0.1, 0.22, 0.016, 18, 0, 0, 0, false, true);
      b.cyl(stoneMat, 0.13, 0.064, 0.13, 0.23, 0.016, 18, 0, 0, 0, false, true);
      b.cyl(poolCyan, -0.11, 0.072, -0.1, 0.195, 0.012, 18, 0, 0, 0, false, true);
      b.cyl(poolCyan, 0.13, 0.072, 0.13, 0.205, 0.012, 18, 0, 0, 0, false, true);
      // Tiny koi gliding in the turquoise pond
      b.box(koiOrange, -0.14, 0.079, -0.05, 0.032, 0.006, 0.012, 0.5, 0, 0, false, false);
      b.box(koiWhite, 0.16, 0.079, 0.08, 0.028, 0.006, 0.011, -0.8, 0, 0, false, false);
      b.box(koiOrange, 0.08, 0.079, 0.19, 0.03, 0.006, 0.011, 0.2, 0, 0, false, false);
      // Shoreline boulders & floating lily pads
      for (const [rx, rz, rs] of [[-0.26, -0.02, 0.065], [0.08, -0.22, 0.055], [0.28, 0.04, 0.06], [-0.04, 0.28, 0.055]]) {
        b.sphere(boulder, rx, 0.08, rz, rs, rs * 0.65, rs * 0.85);
      }
      b.cyl(lily, -0.18, 0.081, -0.14, 0.032, 0.006, 8, 0, 0, 0, false, false);
      b.cyl(lily, 0.18, 0.081, 0.18, 0.036, 0.006, 8, 0, 0, 0, false, false);

      // Iconic curved red-mahogany arched wooden Japanese footbridge with handrail arches!
      b.addGeo(archVaultGeo(0.145, 0.1, 0.11, 0.016, 12, 0.22, Math.PI - 0.22), wood, 0.01, 0.052, 0.01, 1, 1, 1, -Math.PI / 4);
      b.addGeo(archVaultGeo(0.148, 0.135, 0.014, 0.012, 12, 0.22, Math.PI - 0.22), railWood, 0.01 + 0.036, 0.056, 0.01 + 0.036, 1, 1, 1, -Math.PI / 4);
      b.addGeo(archVaultGeo(0.148, 0.135, 0.014, 0.012, 12, 0.22, Math.PI - 0.22), railWood, 0.01 - 0.036, 0.056, 0.01 - 0.036, 1, 1, 1, -Math.PI / 4);

      // Garden stone lantern, pond-viewing bench & lush billowing pink sakura cherry blossom trees!
      b.cyl(stoneMat, -0.06, 0.11, 0.29, 0.018, 0.08, 6);
      b.box(warmWin, -0.06, 0.16, 0.29, 0.034, 0.034, 0.034);
      b.cone(stoneMat, -0.06, 0.195, 0.29, 0.042, 0.035, true, Math.PI / 4);
      b.addBench(0.24, 0.062, -0.22, -Math.PI / 4, 0.95);

      b.addMiniTree(-0.29, 0.058, -0.28, 0.96, 'cherry');
      b.addMiniTree(0.29, 0.058, -0.24, 0.88, 'cherry');
      b.addMiniTree(-0.28, 0.058, 0.26, 0.82, 'cherry');
      b.addMiniTree(0.29, 0.058, 0.3, 0.62, 'oak');
      break;
    }

    // =========================================================================
    // 19. PLAZA (Refined Sunlit Travertine Civic Fountain Plaza: Sculpted Polychrome Cube Monument, Tiered Reflecting Pool, Floral Planters & Warm Promenade)
    // =========================================================================
    case 'plaza': {
      const travertine = pp('#F2EADE', 0.74);
      const sandstoneTrim = as('#DDD0B8', 0.78);
      const flowerCoral = pal.std('#FB7185', 0.62);
      const flowerGold = pal.std('#FBBF24', 0.62);
      const flowerLavender = pal.std('#A78BFA', 0.62);
      const fountainGlow = pal.std('#67E8F9', 0.2, 0.14, {
        emissive: '#22D3EE',
        emissiveIntensity: 0.45,
        nightWindow: true,
      });

      // Thin flush warm travertine civic base with sandstone sidewalk curb (strictly inside 0.89x0.89 footprint)
      b.box(sandstoneTrim, 0, 0.052, 0, 0.89, 0.02, 0.89, 0, 0, 0, false, true);
      b.box(travertine, 0, 0.064, 0, 0.84, 0.012, 0.84, 0, 0, 0, false, true);
      // Inlaid circular mosaic promenade ring
      b.cyl(sandstoneTrim, 0, 0.071, 0, 0.37, 0.008, 24, 0, 0, 0, false, true);
      b.cyl(travertine, 0, 0.073, 0, 0.34, 0.008, 24, 0, 0, 0, false, true);

      // Sculpted two-tier octagonal white-marble reflecting fountain basin + 4 travertine bridges
      b.cyl(whiteMat, 0, 0.082, 0, 0.3, 0.024, 8, Math.PI / 8, 0, 0, false, true);
      b.cyl(poolCyan, 0, 0.092, 0, 0.265, 0.016, 8, Math.PI / 8, 0, 0, false, true);
      b.cyl(fountainGlow, 0, 0.097, 0, 0.175, 0.008, 8, Math.PI / 8, 0, 0, false, false);
      b.box(travertine, 0, 0.096, 0, 0.105, 0.02, 0.66, 0, 0, 0, false, true);
      b.box(travertine, 0, 0.096, 0, 0.66, 0.02, 0.105, 0, 0, 0, false, true);

      // Sleek stepped white-marble & brushed-steel monument pedestal
      b.cyl(whiteMat, 0, 0.108, 0, 0.135, 0.022, 8, Math.PI / 8);
      b.addGeo(mansardFrustumGeo(0.095, 0.095, 0.16, 0.16, 0.055), whiteMat, 0, 0.116, 0);
      b.cyl(steelMat, 0, 0.175, 0, 0.055, 0.016, 12);

      // 4 sparkling corner fountain jets in the turquoise reflecting pool
      for (const [fx, fz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
        b.cyl(whiteMat, fx, 0.102, fz, 0.022, 0.016, 10);
        addAnimatedFountainSpray(b, fx, 0.11, fz, 0.022, 0.072);
      }

      // Sleek, better-proportioned rotating architectural polychrome glass-and-steel cube monument
      b.addAnimated((group, p, animated) => {
        const rubik = p.textured('rubikFace', { roughness: 0.18, metalness: 0.24 });
        const cubeWrap = new Group();
        cubeWrap.position.set(0, 0.335, 0);
        const cube = makeMesh(UNIT_BOX, rubik, 0, 0, 0, 0.265, 0.265, 0.265, Math.PI / 4, Math.PI / 5, Math.PI / 6);
        cubeWrap.add(cube);
        group.add(cubeWrap);
        animated.push({ type: 'fountain', mesh: cubeWrap });
      });

      // Symmetrical timber-and-stone civic benches + warm bronze bollard lamps + lively visitors
      b.addBench(0.2, 0.072, 0.365, 0, 0.88);
      b.addBench(-0.2, 0.072, -0.365, Math.PI, 0.88);
      b.addBench(0.365, 0.072, -0.2, Math.PI / 2, 0.88);
      b.addBench(-0.365, 0.072, 0.2, -Math.PI / 2, 0.88);
      b.addPerson(0.2, 0.074, 0.36, 0, '#E11D48', '#1E293B', '#F5CBA7', '#0F172A', 0.78, 'sit');
      b.addPerson(-0.04, 0.104, 0.26, 0.3, '#2563EB', '#334155', '#FDE2C4', '#3B2314', 0.8, 'walk');
      b.addPerson(0.24, 0.104, -0.02, -1.2, '#0EA5E9', '#1E293B', '#E8B894', '#0F172A', 0.8, 'stand');
      b.addPerson(-0.25, 0.074, 0.23, 0.9, '#F59E0B', '#334155', '#F5CBA7', '#2B1B12', 0.76, 'walk');
      const bronzePost = pal.std('#4A3828', 0.45, 0.35);
      const lampGlobe = pal.std('#FEF9C3', 0.16, 0.08, {
        emissive: '#FDE047',
        emissiveIntensity: 0.96,
        nightWindow: true,
      });
      for (const [lx, lz] of [[-0.14, 0.38], [0.14, 0.38], [0.38, 0.14], [-0.38, 0.14], [0.38, -0.14], [-0.38, -0.14]]) {
        b.cyl(bronzePost, lx, 0.128, lz, 0.0085, 0.115, 6);
        b.cyl(bronzePost, lx, 0.078, lz, 0.017, 0.016, 6);
        b.sphere(lampGlobe, lx, 0.194, lz, 0.022, false);
      }

      // 4 sculpted corner raised marble planters with manicured hedges, colorful flowers & ornamental trees
      const cornerSpecs = [
        [-0.35, -0.35, 'oak', flowerCoral],
        [0.35, 0.35, 'oak', flowerLavender],
        [0.35, -0.35, 'gold', flowerGold],
        [-0.35, 0.35, 'gold', flowerCoral],
      ];
      for (const [tx, tz, kind, flMat] of cornerSpecs) {
        b.box(whiteMat, tx, 0.08, tz, 0.16, 0.032, 0.16);
        b.box(hedge, tx, 0.098, tz, 0.132, 0.022, 0.132);
        b.box(flMat, tx + (tx > 0 ? -0.042 : 0.042), 0.112, tz + (tz > 0 ? -0.042 : 0.042), 0.036, 0.016, 0.036);
        b.addMiniTree(tx, 0.096, tz, 0.56, kind);
      }
      break;
    }

    // =========================================================================
    // 20. WATER PARK (Luxury Multi-Level Tropical Resort: Lighthouse Wave-Canopy Tower, Infinity Waterfall, 3 Smooth Slides, Bobbing Rings & Guests!)
    // =========================================================================
    case 'water_park': {
      const slideCyan = pal.std('#0284C7', 0.14, 0.24, { envMapIntensity: 1.55 });
      const slideCoral = pal.std('#F97316', 0.14, 0.2, { envMapIntensity: 1.55 });
      const slideGold = pal.std('#FACC15', 0.16, 0.18, { envMapIntensity: 1.5 });
      const deck = pp('#F0E6D6', 0.78);
      const terraceStone = as('#E5DAC6', 0.76);
      const timber = pal.std('#9A6B42', 0.76);
      const tealTrim = pal.std('#06B6D4', 0.34, 0.22);
      const sailWhite = pal.std('#FFFFFF', 0.42, 0.08, { doubleSide: true });
      const umbrellaCoral = pal.std('#FB7185', 0.52);
      const umbrellaCyan = pal.std('#38BDF8', 0.52);
      const resortPool = pal.textured('waterParkPool', {
        roughness: 0.14,
        metalness: 0.12,
        emissive: '#0891B2',
        emissiveIntensity: 0.22,
        water: true,
      });
      const waterfallGlass = pal.std('#E0F7FF', 0.12, 0.14, {
        emissive: '#38BDF8',
        emissiveIntensity: 0.42,
        transparent: true,
        opacity: 0.72,
        doubleSide: true,
      });
      const glassRail = pal.std('#BAE6FD', 0.14, 0.22, { transparent: true, opacity: 0.58, doubleSide: true });
      const resortGlow = pal.std('#FEF08A', 0.2, 0.12, { emissive: '#FDE047', emissiveIntensity: 0.85, nightWindow: true });

      // Clean road-aligned coastal sandstone resort plinth (strictly inside 0.90 x 0.90 tile footprint)
      b.box(deck, 0, 0.052, 0, 0.89, 0.022, 0.89, 0, 0, 0, false, true);

      // Lower winding turquoise Wave Pool & Tropical Lagoon with crisp white stone coping
      for (const [px, pz, pr] of [
        [-0.08, 0.14, 0.25],
        [0.18, 0.16, 0.21],
        [0.15, -0.1, 0.19],
      ]) {
        b.cyl(whiteMat, px, 0.068, pz, pr + 0.02, 0.026, 20, 0, 0, 0, false, true);
        b.cyl(resortPool, px, 0.08, pz, pr, 0.016, 20, 0, 0, 0, false, true);
      }

      // Elevated Upper Infinity Plunge Terrace (back-left) + Translucent Cascading Waterfall Curtain!
      b.box(terraceStone, -0.21, 0.125, -0.16, 0.34, 0.13, 0.32);
      b.box(whiteMat, -0.21, 0.194, -0.16, 0.355, 0.016, 0.335);
      b.box(resortPool, -0.21, 0.198, -0.16, 0.28, 0.014, 0.25, 0, 0, 0, false, true);
      // Glowing glass infinity spillway & cascading waterfall pouring into lower lagoon
      b.box(waterfallGlass, -0.17, 0.136, 0.008, 0.19, 0.125, 0.014, 0, 0, 0, false, false);
      b.box(waterfallGlass, -0.036, 0.136, -0.12, 0.014, 0.125, 0.16, 0, 0, 0, false, false);
      addAnimatedFountainSpray(b, -0.17, 0.086, 0.03, 0.028, 0.055);
      // Central sparkling splash fountain in main lagoon
      b.cyl(whiteMat, 0.1, 0.095, 0.22, 0.042, 0.038, 12);
      addAnimatedFountainSpray(b, 0.1, 0.114, 0.22, 0.034, 0.105);

      // Soaring Coastal Slide Lighthouse & Wave-Canopy Launch Pavilion (y = 0.06..0.82 — unmistakable silhouette!)
      const tx = -0.07, tz = -0.16;
      b.addGeo(taperedCylGeo(0.058, 0.088, 0.68, 14), whiteMat, tx, 0.4, tz);
      b.cyl(tealTrim, tx, 0.28, tz, 0.082, 0.026, 14);
      b.cyl(tealTrim, tx, 0.52, tz, 0.072, 0.026, 14);
      b.cyl(resortGlow, tx, 0.66, tz, 0.065, 0.034, 14, 0, 0, 0, false, false);
      // 3 stepped panoramic launch decks with translucent sky-glass balustrades
      for (const [dy, dr] of [
        [0.44, 0.135],
        [0.59, 0.125],
        [0.72, 0.115],
      ]) {
        b.cyl(whiteMat, tx, dy, tz, dr, 0.022, 16);
        b.addGeo(hollowOvalBowlGeo(dr, dr, dr - 0.01, dr - 0.01, 0.036, 16), glassRail, tx, dy + 0.01, tz);
      }
      // Sculpted pearl-white coastal wave-sail shade canopy crowning the launch tower
      b.addGeo(archVaultGeo(0.145, 0.085, 0.22, 0.016, 16, 0.22, Math.PI - 0.22), sailWhite, tx, 0.75, tz, 1, 1, 1, Math.PI / 4);
      b.cyl(tealTrim, tx, 0.835, tz, 0.018, 0.05, 8);
      // Slim structural steel support piers bracing the waterslides
      for (const [sx, sz, sh] of [
        [-0.24, -0.22, 0.38],
        [0.12, -0.22, 0.4],
        [-0.18, 0.06, 0.26],
        [0.14, 0.04, 0.28],
      ]) {
        b.cyl(steelMat, sx, 0.06 + sh * 0.5, sz, 0.01, sh, 6);
      }

      // 3 SMOOTH GLOSSY MULTI-COLOR 3D HELICAL WATERSLIDES!
      // 1) Sapphire-Cyan Double-Helix Mega Tube Slide (top deck y=0.72 -> lagoon)
      b.addGeo(spiralSlideGeo(0.11, 0.23, 0.72, 0.105, 1.65, 0.034, 0.35, 1), slideCyan, tx, 0, tz);
      // 2) Warm Coral-Orange Racing Twister Slide (upper deck y=0.59 -> lagoon)
      b.addGeo(spiralSlideGeo(0.115, 0.22, 0.59, 0.105, 1.45, 0.032, Math.PI + 0.55, -1), slideCoral, tx, 0, tz);
      // 3) Sunny Golden-Yellow Family Plunge Slide (mid deck y=0.44 -> upper infinity pool)
      b.addGeo(spiralSlideGeo(0.11, 0.17, 0.44, 0.205, 0.75, 0.03, Math.PI * 0.7, 1), slideGold, tx, 0, tz);

      // Animated bobbing colorful inflatable swim rings on the turquoise wave pool!
      b.addAnimated((group, p, animated, gx, gy) => {
        const ringDefs = [
          [-0.08, 0.095, 0.22, '#F43F5E', 0.2],
          [0.2, 0.095, 0.14, '#FACC15', 1.9],
          [0.15, 0.095, -0.09, '#38BDF8', 3.4],
        ];
        for (const [rx, ry, rz, col, ph] of ringDefs) {
          const mat = p.std(col, 0.26, 0.12);
          const ring = new Group();
          ring.position.set(rx, ry, rz);
          const tMesh = makeMesh(hollowOvalBowlGeo(0.034, 0.034, 0.014, 0.014, 0.014, 14), mat, 0, 0, 0, 1, 1, 1, 0, 0, 0, false, false);
          ring.add(tMesh);
          group.add(ring);
          animated.push({ type: 'bob', mesh: ring, baseY: ry, amp: 0.007, speed: 2.3, phase: ph + (gx + gy) * 0.5 });
        }
      });

      // White Polynesian sail-cloth poolside cabanas, beach umbrellas & sun loungers
      for (const [cx, cz] of [
        [-0.35, 0.12],
        [0.35, -0.08],
      ]) {
        b.box(whiteMat, cx, 0.105, cz, 0.115, 0.08, 0.115);
        b.addGeo(mansardFrustumGeo(0.01, 0.01, 0.145, 0.145, 0.058), sailWhite, cx, 0.145, cz);
      }
      for (const [ux, uz, uMat] of [
        [-0.31, 0.3, umbrellaCoral],
        [0.33, 0.24, umbrellaCyan],
        [0.32, -0.26, umbrellaCoral],
      ]) {
        b.cyl(timber, ux, 0.105, uz, 0.007, 0.095, 6);
        b.cone(uMat, ux, 0.158, uz, 0.062, 0.03, false);
      }

      // 3D Resort Guests strolling the pool terrace & enjoying the view!
      b.addPerson(-0.22, 0.064, 0.36, 0.4, '#06B6D4', '#F8FAFC', '#F5CBA7', '#2B1B12', 0.76, 'walk');
      b.addPerson(0.04, 0.064, 0.38, -0.5, '#F97316', '#1E3A8A', '#FDE2C4', '#0F172A', 0.76, 'wave');
      b.addPerson(0.32, 0.064, 0.08, -1.2, '#EC4899', '#FEF08A', '#F5CBA7', '#4A2C1D', 0.76, 'walk');

      // Warm resort bollard lamps & lush tropical coconut palms
      b.addBollardLamp(-0.14, 0.062, 0.4, 0.85);
      b.addBollardLamp(0.2, 0.062, 0.4, 0.85);
      b.addMiniTree(-0.36, 0.058, 0.35, 0.74, 'palm');
      b.addMiniTree(0.36, 0.058, 0.34, 0.72, 'palm');
      b.addMiniTree(0.36, 0.058, -0.34, 0.68, 'palm');
      b.addMiniTree(-0.36, 0.058, -0.34, 0.62, 'palm');
      break;
    }

    // =========================================================================
    // 21. SPORTS ARENA (Jewel-Like Championship Tennis & Aquatic Arena: Sculpted Twin-Sail Canopies, Glazed Pavilion, Floodlights & Landscaped Concourse)
    // =========================================================================
    case 'sports_arena': {
      const court = pal.textured('tennisCourt', { roughness: 0.46 });
      const bowlOuter = pal.textured('stadiumFacade', { roughness: 0.34, metalness: 0.16 });
      const seatCrowd = pal.textured('stadiumSeats', { roughness: 0.72 });
      const concourseGlass = pal.glass('#2563EB', '#BAE6FD', 0.68);
      const sailGlass = pal.std('#38BDF8', 0.12, 0.3, { transparent: true, opacity: 0.74, doubleSide: true, envMapIntensity: 1.65 });
      const awningBlue = pal.std('#1D4ED8', 0.34, 0.22);
      const concourseStone = pp('#E6EBF0', 0.74);
      const scoreGlow = pal.textured('stadiumJumbotron', { roughness: 0.2, emissive: '#38BDF8', emissiveIntensity: 0.66, nightWindow: true });
      const marqueeGlow = pal.std('#38BDF8', 0.18, 0.14, { emissive: '#38BDF8', emissiveIntensity: 0.8, nightWindow: true });
      const floodGlow = pal.std('#FEF9C3', 0.15, 0.1, { emissive: '#FEF08A', emissiveIntensity: 0.95, nightWindow: true });

      // Crisp emerald lawn border + warm light-granite promenade plaza (strictly inside 0.89x0.89 tile)
      b.box(lawn, 0, 0.051, 0, 0.89, 0.018, 0.89, 0, 0, 0, false, true);
      b.box(concourseStone, 0, 0.061, 0, 0.8, 0.012, 0.8, 0, 0, 0, false, true);

      // Sunken championship deep-cobalt tennis court + crisp center net, posts, umpire chair & players
      b.box(court, 0, 0.074, 0, 0.46, 0.016, 0.33, 0, 0, 0, false, true);
      b.box(whiteMat, 0, 0.096, 0, 0.008, 0.032, 0.27, 0, 0, 0, false, false);
      b.cyl(steelMat, 0, 0.098, -0.14, 0.006, 0.038, 6);
      b.cyl(steelMat, 0, 0.098, 0.14, 0.006, 0.038, 6);
      b.box(steelMat, 0, 0.107, -0.152, 0.018, 0.048, 0.018);
      b.box(whiteMat, 0, 0.134, -0.152, 0.024, 0.016, 0.02);
      // 2 miniature 3D tennis players on opposite baselines
      b.addPerson(-0.14, 0.082, 0.03, Math.PI / 2, '#FFFFFF', '#2563EB', '#F5CBA7', '#1E293B', 0.62, 'walk');
      b.addPerson(0.14, 0.082, -0.03, -Math.PI / 2, '#FACC15', '#0F172A', '#FDE2C4', '#3B2314', 0.62, 'wave');
      // Courtside HD digital scoreboard
      b.box(steelMat, -0.225, 0.158, 0, 0.016, 0.064, 0.128);
      b.box(scoreGlow, -0.214, 0.158, 0, 0.006, 0.05, 0.11, 0, 0, 0, false, false);

      // Sculpted hollow oval arena bowl with diagrid facade, glazed concourse & concentric tiered crowd stands
      b.addGeo(hollowOvalBowlGeo(0.415, 0.35, 0.318, 0.255, 0.135, 32), bowlOuter, 0, 0.064, 0);
      b.addGeo(hollowOvalBowlGeo(0.408, 0.343, 0.322, 0.258, 0.078, 32), concourseGlass, 0, 0.199, 0);
      b.addGeo(hollowOvalBowlGeo(0.418, 0.353, 0.314, 0.252, 0.055, 32), whiteMat, 0, 0.277, 0);
      b.addGeo(hollowOvalBowlGeo(0.328, 0.264, 0.268, 0.205, 0.175, 28), seatCrowd, 0, 0.064, 0);
      b.addGeo(hollowOvalBowlGeo(0.28, 0.216, 0.234, 0.17, 0.095, 28), seatCrowd, 0, 0.064, 0);
      // Overhanging sculptural white arena rim
      b.addGeo(hollowOvalBowlGeo(0.432, 0.366, 0.29, 0.226, 0.026, 32), whiteMat, 0, 0.33, 0);

      // Twin soaring translucent sapphire-and-sky-blue tension-sail roof canopies framing the open court
      for (const side of [-1, 1]) {
        b.addGeo(archVaultGeo(0.355, 0.185, 0.165, 0.014, 18, 0.28, Math.PI - 0.28), sailGlass, 0, 0.294, side * 0.22, 1, 1, 1, Math.PI / 2, -side * 0.34, 0);
        b.addGeo(archVaultGeo(0.37, 0.205, 0.026, 0.02, 18, 0.24, Math.PI - 0.24), whiteMat, 0, 0.294, side * 0.243, 1, 1, 1, Math.PI / 2, -side * 0.34, 0);
      }

      // 20 sleek exterior structural steel fin ribs hugging the oval outer facade
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI * 2) / 20;
        const rx = Math.cos(a) * 0.418;
        const rz = Math.sin(a) * 0.353;
        b.box(whiteMat, rx, 0.199, rz, 0.016, 0.268, 0.028, -a);
      }

      // 4 sleek corner arena floodlight masts with 360°-visible glowing warm-white stadium lamp heads
      for (const [mx, mz] of [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]]) {
        const ang = Math.atan2(-mx, -mz);
        b.cyl(whiteMat, mx, 0.41, mz, 0.0085, 0.17, 6);
        b.box(steelMat, mx, 0.506, mz, 0.046, 0.01, 0.026, ang);
        b.box(floodGlow, mx, 0.493, mz, 0.048, 0.019, 0.028, ang, 0, 0, false, false);
      }

      // Upgraded architectural glazed entrance pavilion, cantilevered cobalt canopy, glowing marquee & arrival steps
      b.box(concourseGlass, 0, 0.116, 0.362, 0.18, 0.095, 0.068);
      b.box(whiteMat, 0, 0.168, 0.378, 0.215, 0.018, 0.088);
      b.box(awningBlue, 0, 0.18, 0.382, 0.195, 0.016, 0.072);
      b.box(marqueeGlow, 0, 0.176, 0.422, 0.145, 0.014, 0.008, 0, 0, 0, false, false);
      b.box(stoneMat, 0, 0.072, 0.402, 0.19, 0.016, 0.056);
      b.box(concourseStone, 0, 0.082, 0.39, 0.165, 0.012, 0.038);
      b.addBollardLamp(-0.145, 0.066, 0.41, 0.9);
      b.addBollardLamp(0.145, 0.066, 0.41, 0.9);
      b.addMiniTree(-0.365, 0.062, 0.355, 0.46, 'oak');
      b.addMiniTree(0.365, 0.062, 0.355, 0.44, 'oak');
      b.addMiniTree(0.365, 0.062, -0.355, 0.46, 'oak');
      b.addMiniTree(-0.365, 0.062, -0.355, 0.44, 'oak');
      break;
    }

    // =========================================================================
    // 22. STADIUM (Monumental Olympic / Allianz-Style International Stadium: Luminous Diagrid Shell, Soaring Twin-Wing Glass Canopies & Crowning Arch, Living Match Pitch & Crowd!)
    // =========================================================================
    case 'stadium': {
      const pitch = pal.textured('stadiumPitch', { roughness: 0.76 });
      const facadeMat = pal.textured('stadiumFacade', {
        roughness: 0.26,
        metalness: 0.22,
        envMapIntensity: 1.35,
        emissive: '#38BDF8',
        emissiveIntensity: 0.18,
        nightWindow: true,
      });
      const seatCrowd = pal.textured('stadiumSeats', { roughness: 0.74 });
      const archGlass = pal.std('#38BDF8', 0.12, 0.32, { transparent: true, opacity: 0.74, doubleSide: true, envMapIntensity: 1.75 });
      const concourseGlass = pal.glass('#38BDF8', '#FEF08A', 0.68);
      const adBoard = pal.std('#38BDF8', 0.18, 0.12, { emissive: '#0EA5E9', emissiveIntensity: 0.75, nightWindow: true });
      const jumboScreen = pal.textured('stadiumJumbotron', {
        roughness: 0.18,
        metalness: 0.1,
        emissive: '#38BDF8',
        emissiveIntensity: 0.68,
        nightWindow: true,
      });
      const bannerRed = pal.std('#EF4444', 0.52, 0.08);
      const bannerBlue = pal.std('#2563EB', 0.52, 0.08);
      const floodGlow = pal.std('#FEF08A', 0.16, 0.1, { emissive: '#FEF08A', emissiveIntensity: 0.95, nightWindow: true });
      const beamCone = pal.std('#FEF9C3', 0.2, 0.0, {
        emissive: '#FEF08A',
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        nightWindow: true,
      });

      // Crisp compact granite & marble concourse plaza (strictly within 0.90 x 0.90 footprint — zero neighbor clipping!)
      b.box(shared.paverMat || stoneMat, 0, 0.052, 0, 0.89, 0.022, 0.89, 0, 0, 0, false, true);

      // Sunken striped emerald football pitch + 3D white goals with nets, corner flags, dugouts & LIVE 3D MATCH!
      b.box(pitch, 0, 0.072, 0, 0.52, 0.016, 0.35, 0, 0, 0, false, true);
      for (const gx of [-0.222, 0.222]) {
        const dir = gx < 0 ? -1 : 1;
        b.cyl(whiteMat, gx, 0.095, -0.04, 0.004, 0.032, 6, 0, 0, 0, false, false);
        b.cyl(whiteMat, gx, 0.095, 0.04, 0.004, 0.032, 6, 0, 0, 0, false, false);
        b.box(whiteMat, gx, 0.111, 0, 0.006, 0.006, 0.084, 0, 0, 0, false, false);
        b.box(archGlass, gx + dir * 0.011, 0.095, 0, 0.016, 0.028, 0.08, 0, 0, 0, false, false);
      }
      // 4 corner flags & sideline dugouts
      for (const [cx, cz] of [
        [-0.225, -0.148],
        [0.225, -0.148],
        [-0.225, 0.148],
        [0.225, 0.148],
      ]) {
        b.cyl(whiteMat, cx, 0.09, cz, 0.0025, 0.024, 4, 0, 0, 0, false, false);
        b.box(bannerRed, cx + 0.006, 0.1, cz, 0.01, 0.007, 0.002, 0, 0, 0, false, false);
      }
      for (const dx of [-0.075, 0.075]) {
        b.box(steelMat, dx, 0.088, -0.165, 0.052, 0.02, 0.02);
      }
      // Live miniature 3D football players (Home Red vs Away Blue) + white soccer ball!
      for (const [px, pz, yaw] of [
        [-0.19, 0, Math.PI / 2],
        [-0.09, -0.06, Math.PI / 2],
        [-0.07, 0.07, Math.PI / 2],
        [-0.02, -0.02, Math.PI / 2],
        [0.05, 0.05, Math.PI / 2],
      ]) {
        b.addPerson(px, 0.08, pz, yaw, '#EF4444', '#FFFFFF', '#F5CBA7', '#1E293B', 0.44, 'walk');
      }
      for (const [px, pz, yaw] of [
        [0.19, 0, -Math.PI / 2],
        [0.1, 0.06, -Math.PI / 2],
        [0.08, -0.06, -Math.PI / 2],
        [0.02, 0.01, -Math.PI / 2],
        [-0.04, -0.07, -Math.PI / 2],
      ]) {
        b.addPerson(px, 0.08, pz, yaw, '#2563EB', '#0F172A', '#FDE2C4', '#3B2314', 0.44, 'walk');
      }
      b.sphere(whiteMat, 0.0, 0.086, 0.0, 0.009, 0.009, 0.009, false, false);

      // Sculpted Double-Tiered Luminous Diagrid Outer Bowl (y = 0.06..0.36, strictly within ±0.435!)
      b.addGeo(hollowOvalBowlGeo(0.432, 0.368, 0.34, 0.275, 0.125, 36), facadeMat, 0, 0.06, 0);
      b.addGeo(hollowOvalBowlGeo(0.424, 0.36, 0.344, 0.278, 0.076, 36), concourseGlass, 0, 0.185, 0);
      b.addGeo(hollowOvalBowlGeo(0.436, 0.372, 0.336, 0.27, 0.078, 36), facadeMat, 0, 0.261, 0);
      b.addGeo(hollowOvalBowlGeo(0.446, 0.382, 0.326, 0.26, 0.024, 36), whiteMat, 0, 0.338, 0);

      // 3 Stepped Spectator Grandstand Tiers with Procedural Crowd Texture + VIP Glass Skyboxes + LED Ad Ring!
      b.addGeo(hollowOvalBowlGeo(0.346, 0.28, 0.302, 0.236, 0.22, 32), seatCrowd, 0, 0.06, 0);
      b.addGeo(hollowOvalBowlGeo(0.308, 0.242, 0.27, 0.204, 0.15, 32), seatCrowd, 0, 0.06, 0);
      b.addGeo(hollowOvalBowlGeo(0.274, 0.208, 0.244, 0.178, 0.082, 32), seatCrowd, 0, 0.06, 0);
      b.addGeo(hollowOvalBowlGeo(0.348, 0.282, 0.33, 0.264, 0.036, 32), concourseGlass, 0, 0.28, 0);
      b.addGeo(hollowOvalBowlGeo(0.248, 0.182, 0.238, 0.172, 0.032, 32), adBoard, 0, 0.072, 0);

      // 24 Sculpted Pearl-White Exterior Structural Buttress Ribs wrapping the luminous bowl
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        const rx = Math.cos(a) * 0.438;
        const rz = Math.sin(a) * 0.374;
        b.box(whiteMat, rx, 0.205, rz, 0.015, 0.292, 0.03, -a);
      }

      // 4 Arched Entrance Portals (N, S, E, W) with vibrant team banners & illuminated glass doors
      for (const [px, pz, ry, bMat] of [
        [0, 0.382, 0, bannerBlue],
        [0, -0.382, Math.PI, bannerRed],
        [0.438, 0, Math.PI / 2, bannerRed],
        [-0.438, 0, -Math.PI / 2, bannerBlue],
      ]) {
        b.box(whiteMat, px, 0.125, pz, 0.115, 0.13, 0.034, ry);
        b.box(concourseGlass, px, 0.11, pz, 0.078, 0.092, 0.04, ry);
        b.box(bMat, px, 0.195, pz, 0.1, 0.022, 0.04, ry);
      }

      // Sweeping Twin-Wing Translucent Sky-Blue Glass & Pearl-White Mega-Truss Roof Canopies + Hanging HD Jumbotrons!
      for (const side of [-1, 1]) {
        b.addGeo(archVaultGeo(0.385, 0.235, 0.195, 0.016, 18, 0.26, Math.PI - 0.26), archGlass, 0, 0.275, side * 0.235, 1, 1, 1, Math.PI / 2, -side * 0.34, 0);
        b.addGeo(archVaultGeo(0.4, 0.258, 0.032, 0.024, 18, 0.22, Math.PI - 0.22), whiteMat, 0, 0.275, side * 0.258, 1, 1, 1, Math.PI / 2, -side * 0.34, 0);
        // Radial steel canopy ribs & suspension cables
        for (const rx of [-0.22, -0.11, 0, 0.11, 0.22]) {
          b.box(whiteMat, rx, 0.425 - Math.abs(rx) * 0.24, side * 0.25, 0.012, 0.014, 0.19, 0, -side * 0.34, 0);
          b.cyl(steelMat, rx, 0.365 - Math.abs(rx) * 0.16, side * 0.33, 0.004, 0.145, 4, 0, side * 0.4, 0);
        }
        // Twin Hanging HD Jumbotron Scoreboards suspended inside each canopy
        b.box(steelMat, 0, 0.395, side * 0.19, 0.135, 0.062, 0.022);
        b.box(jumboScreen, 0, 0.395, side * 0.177, 0.12, 0.05, 0.008, 0, 0, 0, false, false);
      }

      // 4 Sleek Angled Architectural Steel LED Floodlight Towers + Soft Night Volumetric Light Cones!
      for (const [fx, fz] of [
        [-0.355, -0.335],
        [0.355, -0.335],
        [-0.355, 0.335],
        [0.355, 0.335],
      ]) {
        const ang = Math.atan2(-fx, -fz);
        b.cyl(whiteMat, fx, 0.31, fz, 0.014, 0.48, 8);
        b.cyl(steelMat, fx * 1.05, 0.18, fz * 1.05, 0.009, 0.25, 6, 0, fz > 0 ? -0.16 : 0.16, fx > 0 ? 0.16 : -0.16);
        b.box(steelMat, fx, 0.56, fz, 0.105, 0.068, 0.03, ang);
        b.box(floodGlow, fx * 0.955, 0.572, fz * 0.955, 0.09, 0.022, 0.016, ang);
        b.box(floodGlow, fx * 0.955, 0.546, fz * 0.955, 0.09, 0.022, 0.016, ang);
        // Subtle night floodlight cone angling toward center pitch
        b.addGeo(taperedCylGeo(0.032, 0.11, 0.34, 10), beamCone, fx * 0.62, 0.38, fz * 0.62, 1, 1, 1, ang, 0.55, 0, false, false);
      }

      // Perimeter ticket kiosks, sponsor billboards, cheering 3D fans, flags, trees & bollard lamps
      b.box(whiteMat, -0.25, 0.09, 0.388, 0.072, 0.056, 0.042);
      b.box(bannerBlue, -0.25, 0.12, 0.388, 0.078, 0.014, 0.048);
      b.box(whiteMat, 0.25, 0.09, 0.388, 0.072, 0.056, 0.042);
      b.box(bannerRed, 0.25, 0.12, 0.388, 0.078, 0.014, 0.048);
      b.addWallBillboard(-0.21, 0.28, 0.365, 0.23, 0.09, -0.32, 'adAuto', 0.3);
      b.addWallBillboard(0.21, 0.28, 0.365, 0.23, 0.09, 0.32, 'adTech', 0.3);
      b.addPerson(-0.08, 0.064, 0.405, 0.2, '#2563EB', '#1E293B', '#F5CBA7', '#0F172A', 0.78, 'walk');
      b.addPerson(0.08, 0.064, 0.405, -0.3, '#EF4444', '#334155', '#FDE2C4', '#3B2314', 0.78, 'wave');
      for (const [fx, fz, fc] of [
        [-0.14, 0.408, bannerBlue],
        [0.14, 0.408, bannerRed],
      ]) {
        b.cyl(steelMat, fx, 0.12, fz, 0.005, 0.12, 6);
        b.box(fc, fx + 0.018, 0.165, fz, 0.032, 0.02, 0.005);
      }
      b.addBollardLamp(-0.18, 0.062, 0.415, 0.85);
      b.addBollardLamp(0.18, 0.062, 0.415, 0.85);
      b.addMiniTree(-0.39, 0.058, 0.18, 0.38, 'oak');
      b.addMiniTree(0.39, 0.058, -0.18, 0.38, 'oak');
      break;
    }

    // =========================================================================
    // 23. CITY HALL (Lv.1 Teal-Cupola Capitol | Lv.2 Wide Classical Hall | Lv.3 Golden-Domed Palace + Fountain!)
    // =========================================================================
    case 'city_hall': {
      const stone = as(null, 0.64);
      const tealRoof = cp('#9AE0CE', 0.42, 0.34, 1.2);
      const slateRoof = pal.textured('mansardSlate', { roughness: 0.62 });
      const clockMat = pal.textured('clockFace', { roughness: 0.35 });
      const baseH = lv === 1 ? 0.36 : lv === 2 ? 0.42 : 0.48;

      // Monumental stepped plaza & grand entrance staircase
      b.box(stoneMat, 0, 0.062, 0, 0.9, 0.044, 0.9, 0, 0, 0, false, true);
      b.box(whiteMat, 0, 0.105, -0.02, 0.82, 0.048, 0.74);
      // Grand front steps descending to plaza
      for (let s = 0; s < 3; s++) {
        b.box(creamMat, 0, 0.088 + s * 0.018, 0.33 - s * 0.036, 0.34, 0.018, 0.042);
      }

      // Main classical civic wing + flanking slightly-projecting end pavilions
      b.box(stone, 0, 0.13 + baseH * 0.5, -0.08, 0.76, baseH, 0.48);
      b.box(creamMat, 0, 0.13 + baseH + 0.018, -0.08, 0.8, 0.036, 0.52);
      // Recessed tall civic windows along ALL 4 facades so City Hall glows warmly from every 360-deg night angle!
      for (const wx of [-0.28, -0.18, 0.18, 0.28]) {
        b.box(creamMat, wx, 0.13 + baseH * 0.52, 0.165, 0.062, baseH * 0.62, 0.016);
        b.box(warmWin, wx, 0.13 + baseH * 0.52, 0.172, 0.044, baseH * 0.5, 0.008);
      }
      for (const wx of [-0.28, -0.14, 0, 0.14, 0.28]) {
        b.box(creamMat, wx, 0.13 + baseH * 0.52, -0.324, 0.064, baseH * 0.6, 0.016);
        b.box(warmWin, wx, 0.13 + baseH * 0.52, -0.33, 0.046, baseH * 0.48, 0.008);
      }
      for (const wz of [-0.22, -0.08, 0.06]) {
        b.box(creamMat, 0.384, 0.13 + baseH * 0.52, wz, 0.016, baseH * 0.6, 0.064);
        b.box(warmWin, 0.39, 0.13 + baseH * 0.52, wz, 0.008, baseH * 0.48, 0.046);
        b.box(creamMat, -0.384, 0.13 + baseH * 0.52, wz, 0.016, baseH * 0.6, 0.064);
        b.box(warmWin, -0.39, 0.13 + baseH * 0.52, wz, 0.008, baseH * 0.48, 0.046);
      }
      // Illuminated grand portico entry doors behind colonnade
      b.box(warmWin, 0, 0.13 + baseH * 0.45, 0.166, 0.16, baseH * 0.65, 0.012);

      // 6 fluted white portico columns + true ExtrudeGeometry classical triangular pediment!
      for (let i = -2; i <= 2; i++) {
        b.cyl(whiteMat, i * 0.072, 0.13 + baseH * 0.48, 0.22, 0.016, baseH * 0.94, 8);
      }
      b.box(creamMat, 0, 0.13 + baseH + 0.01, 0.21, 0.38, 0.032, 0.11);
      b.addGeo(pedimentGeo(0.4, 0.135, 0.11), creamMat, 0, 0.13 + baseH + 0.025, 0.21);

      const roofY = 0.13 + baseH + 0.034;
      if (lv === 1) {
        // Atlas Row 2 Col 5: Teal copper hipped roof + square clock drum + tall teal cupola dome + golden finial!
        b.addGeo(mansardFrustumGeo(0.56, 0.3, 0.76, 0.48, 0.11), tealRoof, 0, roofY, -0.08);
        b.box(whiteMat, 0, roofY + 0.17, -0.08, 0.22, 0.16, 0.22);
        b.cyl(clockMat, 0, roofY + 0.18, 0.034, 0.048, 0.012, 12, 0, Math.PI / 2);
        b.cyl(whiteMat, 0, roofY + 0.28, -0.08, 0.11, 0.08, 14);
        b.sphere(tealRoof, 0, roofY + 0.35, -0.08, 0.23, 0.22, 0.23);
        b.cyl(goldMat, 0, roofY + 0.5, -0.08, 0.011, 0.15, 8);
      } else if (lv === 2) {
        // Atlas Row 4 Col 4: Expanded parliamentary hall + sloped slate mansard roof + clock cupola + flags!
        b.box(stone, -0.32, 0.13 + baseH * 0.46, 0.08, 0.18, baseH * 0.92, 0.22);
        b.box(stone, 0.32, 0.13 + baseH * 0.46, 0.08, 0.18, baseH * 0.92, 0.22);
        b.addGeo(mansardFrustumGeo(0.58, 0.3, 0.78, 0.5, 0.135), slateRoof, 0, roofY, -0.08);
        b.box(creamMat, 0, roofY + 0.18, -0.08, 0.2, 0.15, 0.2);
        b.cyl(clockMat, 0, roofY + 0.19, 0.024, 0.048, 0.012, 12, 0, Math.PI / 2);
        b.sphere(pal.std('#475569', 0.5), 0, roofY + 0.28, -0.08, 0.19, 0.16, 0.19);
        // Ceremonial flags on plaza
        for (const fx of [-0.26, 0.26]) {
          b.cyl(whiteMat, fx, 0.21, 0.37, 0.006, 0.26, 6);
          b.box(pal.std('#2563EB', 0.5), fx + 0.032, 0.31, 0.37, 0.06, 0.034, 0.008);
        }
      } else {
        // Lv.3: Atlas Row 2 Col 3 — Magnificent Golden-Domed Capitol Palace + front circular turquoise fountain + cypresses!
        // Balustrade parapet + illuminated colonnaded circular drum + ribbed warmly-uplit golden dome + lantern spire!
        const litGold = bm('#F0C04E', 0.22, 0.8, 1.65, { emissiveColor: '#D98E1A', baseEmissive: 0.04, nightWindow: true, nightScale: 0.36 });
        b.box(whiteMat, 0, roofY + 0.022, -0.08, 0.74, 0.044, 0.46);
        b.cyl(warmWin, 0, roofY + 0.14, -0.08, 0.214, 0.18, 18);
        b.cyl(whiteMat, 0, roofY + 0.055, -0.08, 0.228, 0.04, 18);
        b.cyl(whiteMat, 0, roofY + 0.235, -0.08, 0.232, 0.04, 18);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI * 2) / 12;
          b.cyl(creamMat, Math.cos(a) * 0.228, roofY + 0.14, -0.08 + Math.sin(a) * 0.228, 0.013, 0.2, 6);
        }
        b.sphere(litGold, 0, roofY + 0.28, -0.08, 0.44, 0.4, 0.44);
        // Subtle raised golden dome ribs
        for (let i = 0; i < 6; i++) {
          b.torus(litGold, 0, roofY + 0.28, -0.08, 0.45, 0.41, 0.075, (i * Math.PI) / 6, 0, 0);
        }
        b.cyl(warmWin, 0, roofY + 0.5, -0.08, 0.045, 0.08, 10);
        b.sphere(litGold, 0, roofY + 0.555, -0.08, 0.09, 0.07, 0.09);
        b.cyl(litGold, 0, roofY + 0.65, -0.08, 0.012, 0.14, 8);

        // Front circular turquoise plaza fountain + animated shimmering water jets!
        b.cyl(whiteMat, 0, 0.1, 0.37, 0.135, 0.045, 16);
        b.cyl(poolCyan, 0, 0.126, 0.37, 0.115, 0.014, 16, 0, 0, 0, false, true);
        addAnimatedFountainSpray(b, 0, 0.13, 0.37, 0.032, 0.09);

        // Flanking rows of neat Italian cypresses & ceremonial flags
        for (const [tx, tz] of [[-0.38, 0.28], [-0.38, 0.12], [0.38, 0.28], [0.38, 0.12]]) {
          b.addMiniTree(tx, 0.078, tz, 0.72, 'cypress');
        }
      }
      break;
    }

    // =========================================================================
    // 24. AQUARIUM (Atlas Row 6 Col 1: Double-Wave Sculptural Glass Pavilion + Crescent Dolphin Lagoon!)
    // =========================================================================
    case 'aquarium': {
      const waveGlass = pal.textured('curtainGlass', { roughness: 0.18, metalness: 0.26, emissiveTex: 'glassEmissive', nightScale: 0.56 });
      const deckWood = pal.std('#C9A87C', 0.76);
      const roofCyan = pal.std('#5AC8FA', 0.12, 0.3, { transparent: true, opacity: 0.76, envMapIntensity: 1.65 });

      b.box(stoneMat, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Warm coastal boardwalk deck
      b.box(deckWood, -0.02, 0.066, 0.14, 0.74, 0.012, 0.42, 0, 0, 0, false, true);
      // Outdoor crescent turquoise dolphin lagoon with white coping rim
      b.ellCyl(whiteMat, -0.1, 0.078, 0.23, 0.54, 0.032, 0.34, 18, -0.12, false, true);
      b.ellCyl(poolCyan, -0.1, 0.095, 0.23, 0.48, 0.014, 0.28, 18, -0.12, false, true);
      addAnimatedFountainSpray(b, -0.12, 0.102, 0.23, 0.028, 0.065);

      // True ExtrudeGeometry double-wave sculptural glass aquarium hall & overhanging white wave roof!
      b.addGeo(waveBodyGeo(0.7, 0.44, 0.42), waveGlass, 0.06, 0.065, -0.12, 1, 1, 1, -0.18);
      b.addGeo(waveRoofShellGeo(0.74, 0.44, 0.46, 0.042), whiteMat, 0.06, 0.075, -0.12, 1, 1, 1, -0.18);
      b.addGeo(waveRoofShellGeo(0.68, 0.44, 0.36, 0.025), roofCyan, 0.06, 0.098, -0.12, 1, 1, 1, -0.18);
      // Curved white structural arch ribs along the wave facade
      for (let i = -2; i <= 2; i++) {
        b.box(whiteMat, 0.06 + i * 0.14, 0.24, 0.09, 0.022, 0.34, 0.032, -0.18);
      }
      b.addMiniTree(0.36, 0.058, 0.32, 0.58, 'palm');
      break;
    }

    // =========================================================================
    // 25. GRAND HOTEL (Atlas Row 1 Col 3: Sleek Oval Sky-Glass Tower + 3D Vertical Mullions + Gold Collar Bands + Portico!)
    // =========================================================================
    case 'grand_hotel': {
      const hGlass = pal.textured('hotelGlass', {
        roughness: 0.2,
        metalness: 0.28,
        emissiveTex: 'hotelEmissive',
        emissiveColor: '#FFF0B3',
        nightScale: 0.68,
      });
      const crownGlass = pal.std('#7ADAF7', 0.12, 0.32, { transparent: true, opacity: 0.36, depthWrite: false });
      const lobbyRoom = pal.std('#FEF3C7', 0.64, 0.06, { emissive: '#FDE68A', emissiveIntensity: 0.3, nightWindow: true, baseEmissive: 0.3, nightScale: 0.6 });

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.068, 0, 0.78, 0.036, 0.78, 0, 0, 0, false, true);
      // Grand curved white porte-cochère entrance canopy + SEE-THROUGH gilded hotel lobby with bellhop & arriving guests!
      b.addGeo(pillSlabGeo(0.38, 0.22, 0.032), whiteMat, 0, 0.195, 0.28);
      for (const cx of [-0.13, 0.13]) {
        b.cyl(whiteMat, cx, 0.13, 0.34, 0.016, 0.13, 8);
      }
      b.box(lobbyRoom, 0, 0.135, 0.2, 0.26, 0.11, 0.045);
      b.addPerson(-0.07, 0.086, 0.225, 0.2, '#9F1239', '#0F172A', '#F5CBA7', '#0F172A', 0.76, 'stand');
      b.addPerson(0.06, 0.086, 0.225, -0.3, '#1E3A8A', '#1E293B', '#FDE2C4', '#3B2314', 0.76, 'stand');
      b.addPerson(0.0, 0.086, 0.32, 0, '#F59E0B', '#334155', '#E8B894', '#0F172A', 0.78, 'walk');
      b.box(crownGlass, 0, 0.14, 0.245, 0.26, 0.112, 0.012, 0, 0, 0, false, false);
      // Classy illuminated GRAND HOTEL entrance & crown branding!
      b.addWallBillboard(0, 0.232, 0.39, 0.3, 0.068, 0, 'adHotel', 0.32);

      // Sleek oval sky-blue glass landmark tower + 16 protruding 3D vertical structural mullions!
      const rx = 0.31, rz = 0.22, h = 1.62;
      b.ellCyl(hGlass, 0, 0.08 + h * 0.5, -0.02, rx * 2, h, rz * 2, 24);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        const mx = Math.cos(a) * (rx + 0.004);
        const mz = -0.02 + Math.sin(a) * (rz + 0.004);
        b.box(whiteMat, mx, 0.08 + h * 0.5, mz, 0.012, h, 0.012, -a);
      }
      // 5 protruding beveled champagne-gold horizontal architectural collar bands
      for (const gy of [0.22, 0.58, 0.94, 1.3, 1.68]) {
        b.ellCyl(goldMat, 0, gy, -0.02, (rx + 0.018) * 2, 0.032, (rz + 0.018) * 2, 24);
      }
      // Recessed SEE-THROUGH glowing sky-lounge glass crown with visible 3D guests + rooftop lounge pool & crown sign!
      b.ellCyl(lobbyRoom, 0, 1.755, -0.02, (rx - 0.11) * 2, 0.098, (rz - 0.09) * 2, 16);
      b.addPerson(-0.14, 1.702, 0.06, 0.3, '#EC4899', '#1E293B', '#F5CBA7', '#0F172A', 0.72, 'stand');
      b.addPerson(0.14, 1.702, 0.06, -0.4, '#3B82F6', '#334155', '#FDE2C4', '#3B2314', 0.72, 'wave');
      b.addPerson(0.0, 1.702, 0.1, 0, '#FACC15', '#1E293B', '#E8B894', '#0F172A', 0.72, 'stand');
      b.ellCyl(crownGlass, 0, 1.755, -0.02, (rx - 0.03) * 2, 0.11, (rz - 0.03) * 2, 20);
      b.ellCyl(whiteMat, 0, 1.815, -0.02, (rx - 0.01) * 2, 0.024, (rz - 0.01) * 2, 20);
      b.ellCyl(poolCyan, 0, 1.83, -0.02, 0.28, 0.01, 0.18, 16, 0, false, false);
      b.addWallBillboard(0, 1.86, 0.19, 0.32, 0.075, 0, 'adHotel', 0.34);

      b.addMiniTree(-0.35, 0.058, 0.32, 0.56, 'oak');
      b.addMiniTree(0.35, 0.058, 0.32, 0.56, 'oak');
      break;
    }

    // =========================================================================
    // 26. CENTRAL PARK (Atlas Row 4 Col 3: Stone Cross Paths + Ornate Tiered Fountain w/ Spray + Gold/Emerald Trees!)
    // =========================================================================
    case 'central_park': {
      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Formal travertine cross-axis promenade paths & circular central plaza
      b.box(stoneMat, 0, 0.064, 0, 0.15, 0.016, 0.86, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.064, 0, 0.86, 0.016, 0.15, 0, 0, 0, false, true);
      b.cyl(stoneMat, 0, 0.068, 0, 0.255, 0.02, 20, 0, 0, 0, false, true);

      // Ornate multi-tiered white marble fountain in turquoise circular basin + animated spray!
      b.cyl(whiteMat, 0, 0.098, 0, 0.2, 0.052, 20);
      b.cyl(poolCyan, 0, 0.128, 0, 0.174, 0.014, 20, 0, 0, 0, false, true);
      b.cyl(whiteMat, 0, 0.185, 0, 0.048, 0.11, 12);
      b.cyl(whiteMat, 0, 0.225, 0, 0.105, 0.026, 16);
      b.cyl(whiteMat, 0, 0.275, 0, 0.032, 0.08, 10);
      b.cyl(whiteMat, 0, 0.305, 0, 0.06, 0.02, 12);
      addAnimatedFountainSpray(b, 0, 0.315, 0, 0.036, 0.11);

      // Low manicured hedges framing the 4 lawn quadrants + alternating gold & emerald trees!
      for (const [qx, qz, kind] of [[-0.28, -0.28, 'gold'], [0.28, -0.28, 'oak'], [-0.28, 0.28, 'oak'], [0.28, 0.28, 'gold']]) {
        b.box(hedge, qx, 0.08, qz > 0 ? 0.11 : -0.11, 0.22, 0.04, 0.036);
        b.box(hedge, qx > 0 ? 0.11 : -0.11, 0.08, qz, 0.036, 0.04, 0.22);
        b.addMiniTree(qx, 0.058, qz, 0.84, kind);
      }
      break;
    }

    // =========================================================================
    // 27. TOWER (Atlas Row 1 Col 2: Concave LatheGeometry Flared Shaft + Spiral Ramp + Rotating Crystal Geodesic Orb!)
    // =========================================================================
    case 'tower': {
      const towerBlue = bm('#4692DC', 0.24, 0.48, 1.45);
      const rampBlue = pal.std('#8FD3F4', 0.36, 0.24);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Landscaped circular base plaza & sweeping elevated spiral entrance ramp!
      b.cyl(whiteMat, 0, 0.075, 0, 0.4, 0.04, 20, 0, 0, 0, false, true);
      b.addGeo(spiralRampGeo(0.35, 0.09, 0.28, -0.4, Math.PI * 1.45, 0.036), whiteMat, 0, 0, 0);
      b.addGeo(spiralRampGeo(0.35, 0.105, 0.295, -0.4, Math.PI * 1.45, 0.022), rampBlue, 0, 0, 0);
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const a = -0.4 + t * (Math.PI * 1.45 + 0.4);
        const rad = 0.35 * (1 - t * 0.14);
        const h = 0.09 + t * 0.19;
        b.cyl(whiteMat, Math.cos(a) * rad, 0.06 + h * 0.5, Math.sin(a) * rad, 0.012, h, 6);
      }

      // True LatheGeometry concave-flared sculptural white observation shaft!
      b.addGeo(flaredTowerShaftGeo(), whiteMat, 0, 0.09, 0);
      // 4 vertical sky-blue glass elevator channels wrapping the hyperboloid shaft
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        b.strut(towerBlue, [Math.cos(a) * 0.18, 0.14, Math.sin(a) * 0.18], [Math.cos(a) * 0.088, 0.92, Math.sin(a) * 0.088], 0.02);
        b.strut(towerBlue, [Math.cos(a) * 0.088, 0.92, Math.sin(a) * 0.088], [Math.cos(a) * 0.175, 1.56, Math.sin(a) * 0.175], 0.02);
      }

      // Sculpted multi-tiered cantilevered observation collar pod (warm glowing panoramic window deck at night!)
      b.cyl(towerBlue, 0, 1.62, 0, 0.225, 0.075, 20);
      b.cyl(whiteMat, 0, 1.675, 0, 0.265, 0.055, 20);
      b.cyl(warmWin, 0, 1.725, 0, 0.238, 0.064, 20);
      b.cyl(whiteMat, 0, 1.768, 0, 0.255, 0.032, 20);

      // Tall needle antenna spire + animated rotating crystal geodesic orb (crisp blue crystal shading at night, never blown-out white!)
      b.cyl(whiteMat, 0, 2.46, 0, 0.015, 0.58, 8);
      b.addAnimated((group, p, animated) => {
        const crystal = p.std('#66C7EC', 0.16, 0.34, { emissive: '#0EA5E9', emissiveIntensity: 0.06, nightWindow: true, nightScale: 0.28 });
        const ribMat = p.std('#DCEEFF', 0.35, 0.28);
        const orbGroup = new Group();
        orbGroup.position.set(0, 2.02, 0);
        orbGroup.add(makeMesh(UNIT_ICO, crystal, 0, 0, 0, 0.44, 0.44, 0.44));
        orbGroup.add(makeMesh(UNIT_CYL_12, ribMat, 0, 0, 0, 0.455, 0.022, 0.455, 0, 0, 0, false, false));
        group.add(orbGroup);
        animated.push({ type: 'fountain', mesh: orbGroup });

        const tipMat = p.std('#F43F5E', 0.18, 0.1, { emissive: '#F43F5E', emissiveIntensity: 1.0, beacon: true });
        const tip = makeMesh(UNIT_SPHERE_12, tipMat, 0, 2.77, 0, 0.062, 0.062, 0.062, 0, 0, 0, false, false);
        group.add(tip);
        animated.push({ type: 'beacon', mesh: tip });
      });
      break;
    }

    // =========================================================================
    // 28. BUS STOP (Atlas Row 6 Col 4: True Curved Arched Sky-Glass Vault Canopy + 3D Blue City Bus!)
    // =========================================================================
    case 'bus_stop': {
      const archGlass = pal.std('#68D3F0', 0.14, 0.28, { transparent: true, opacity: 0.7, doubleSide: true, envMapIntensity: 1.55 });
      const asphalt = tx('roadAsphalt', null, 0.84);
      const curb = pal.std('#EAB308', 0.65);

      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.box(asphalt, 0, 0.066, 0.02, 0.82, 0.012, 0.44, 0, 0, 0, false, true);
      b.box(curb, 0, 0.072, -0.21, 0.8, 0.014, 0.024, 0, 0, 0, false, true);
      // Passenger waiting bench, backlit transit shelter ad poster & waiting commuters inside curved glass vault!
      b.box(steelMat, -0.1, 0.1, -0.28, 0.24, 0.028, 0.065);
      b.addPerson(-0.16, 0.072, -0.27, 0, '#EF4444', '#1E293B', '#F5CBA7', '#0F172A', 0.78, 'sit');
      b.addPerson(-0.04, 0.072, -0.27, 0.15, '#3B82F6', '#334155', '#FDE2C4', '#3B2314', 0.78, 'sit');
      b.addPerson(0.14, 0.072, -0.26, -0.2, '#10B981', '#1D4ED8', '#E8B894', '#0F172A', 0.8, 'stand');
      b.cyl(steelMat, 0.34, 0.19, -0.27, 0.012, 0.26, 6);
      b.addWallBillboard(0.34, 0.22, -0.245, 0.11, 0.18, 0, 'adDrink', 0.32);

      // True ExtrudeGeometry curved translucent sky-blue arched glass vault + 6 white steel rib arches!
      b.addGeo(archVaultGeo(0.32, 0.31, 0.72, 0.014, 16), archGlass, 0, 0.07, 0.0);
      for (let i = 0; i < 6; i++) {
        const rx = -0.35 + i * 0.14;
        b.addGeo(archVaultGeo(0.334, 0.324, 0.024, 0.022, 16), whiteMat, rx, 0.07, 0.0);
      }
      // Detailed miniature 3D electric-blue city transit bus parked inside bay!
      b.addVehicle(-0.02, 0.074, 0.04, 0, '#2563EB', 'bus');
      break;
    }

    // =========================================================================
    // 29. METRO STATION (Modern Elevated Skytrain Hub matching 2.5D Sprite 1-to-1: Granite Arrival Plaza + Glazed Escalator Hall + Y-Piers + PSD Platforms + Winged Ribbed Cyan Skylight Canopy + Illuminated 'M' Totem!)
    // =========================================================================
    case 'metro_station': {
      const granite = pp('#E4E8EE', 0.76);
      const yPierMat = wc('#D4CEC3', 0.8);
      const curtainGlass = pal.textured('curtainGlass', {
        roughness: 0.16,
        metalness: 0.28,
        emissiveTex: 'glassEmissive',
        emissiveColor: '#DDF6FF',
        nightScale: 0.58,
      });
      const archGlass = pal.std('#4CCBE8', 0.16, 0.26, {
        transparent: true,
        opacity: 0.68,
        emissive: '#0EA5E9',
        emissiveIntensity: 0.1,
        nightWindow: true,
        nightScale: 0.32,
        doubleSide: true,
      });
      const psdGlass = pal.std('#7DD3FC', 0.18, 0.22, {
        transparent: true,
        opacity: 0.58,
        doubleSide: true,
      });
      const cyan = pal.std('#06B6D4', 0.28, 0.32, {
        emissive: '#06B6D4',
        emissiveIntensity: 0.18,
        nightWindow: true,
        nightScale: 0.45,
      });
      const tactile = pal.std('#FACC15', 0.6);
      const darkSteel = pal.std('#334155', 0.42, 0.55);
      const isCorner = !!extra.isCorner;

      // 1) Stepped light-granite arrival forecourt plaza + stairs + manicured hedge planters & corner trees
      b.box(granite, 0, 0.056, 0, 0.92, 0.034, 0.9, 0, 0, 0, false, true);
      for (let st = 0; st < 2; st++) {
        b.box(whiteMat, -0.06, 0.074 + st * 0.01, 0.4 - st * 0.028, 0.36, 0.012, 0.032, 0, 0, 0, false, true);
      }
      b.box(hedge, -0.37, 0.088, 0.32, 0.07, 0.044, 0.2);
      b.box(hedge, 0.36, 0.088, -0.32, 0.12, 0.044, 0.16);
      b.addMiniTree(-0.35, 0.068, 0.36, 0.46, 'oak');
      b.addMiniTree(0.22, 0.068, 0.38, 0.42, 'oak');

      // 2) Ground glazed ticket atrium concourse with crisp white mullions, commuters inside & transit ad lightbox!
      b.box(curtainGlass, -0.06, 0.195, -0.02, 0.46, 0.24, 0.42);
      b.box(whiteMat, -0.06, 0.32, -0.02, 0.49, 0.022, 0.45);
      b.addWallBillboard(-0.06, 0.24, 0.21, 0.26, 0.11, 0, 'adTravel', 0.32);
      b.addPerson(-0.18, 0.074, 0.26, 0.3, '#F97316', '#1E293B', '#F5CBA7', '#0F172A', 0.78, 'walk');
      b.addPerson(0.06, 0.074, 0.28, -0.2, '#3B82F6', '#334155', '#FDE2C4', '#3B2314', 0.78, 'stand');
      if (!isCorner) {
        b.addPerson(-0.22, 0.62, 0.32, 0, '#EC4899', '#1E293B', '#F5CBA7', '#0F172A', 0.74, 'stand');
        b.addPerson(0.08, 0.62, -0.32, Math.PI, '#10B981', '#334155', '#FDE2C4', '#3B2314', 0.74, 'stand');
      }
      for (const mx of [-0.28, -0.13, 0.02, 0.16]) {
        b.box(whiteMat, mx, 0.195, 0.192, 0.018, 0.24, 0.016);
        b.box(whiteMat, mx, 0.195, -0.232, 0.018, 0.24, 0.016);
      }

      // 3) Sculpted pale-concrete Y-shaped viaduct support piers (matching 2.5D sprite!)
      for (const [px, pz] of [[-0.36, -0.34], [0.36, -0.34], [-0.36, 0.34], [0.36, 0.34]]) {
        b.cyl(yPierMat, px, 0.23, pz, 0.036, 0.32, 10);
        // Sculpted Y-branch capital cradling the elevated platform deck
        b.strut(yPierMat, [px, 0.35, pz], [px * 0.86, 0.56, pz * 0.82], 0.026);
        b.strut(yPierMat, [px, 0.35, pz], [px * 1.04, 0.56, pz * 1.04], 0.024);
      }

      if (isCorner) {
        // 4-way / 90°-turn open-sided elevated skytrain pavilion: all 4 cardinal track portals stay 100% open & unclipped!
        for (const [px, pz] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) {
          b.box(granite, px, 0.585, pz, 0.22, 0.068, 0.22);
          b.box(whiteMat, px, 0.625, pz, 0.23, 0.014, 0.23);
          b.cyl(whiteMat, px, 0.83, pz, 0.024, 0.44, 8);
        }
        // High overarching translucent cyan skylight pavilion + pure-white sculptural wing fascia clearing all 4 track axes
        b.box(whiteMat, 0, 1.045, 0, 0.88, 0.03, 0.88);
        b.box(archGlass, 0, 1.07, 0, 0.78, 0.024, 0.78);
        b.addGeo(archVaultGeo(0.38, 0.19, 0.8, 0.018, 16), archGlass, 0, 1.045, 0);
        b.addGeo(archVaultGeo(0.38, 0.19, 0.8, 0.018, 16), archGlass, 0, 1.045, 0, 1, 1, 1, Math.PI / 2);
        for (const off of [-0.38, 0, 0.38]) {
          b.addGeo(archVaultGeo(0.394, 0.204, 0.024, 0.024, 16), whiteMat, off, 1.045, 0);
          b.addGeo(archVaultGeo(0.394, 0.204, 0.024, 0.024, 16), whiteMat, 0, 1.045, off, 1, 1, 1, Math.PI / 2);
        }
        b.box(cyan, 0, 1.24, 0, 0.84, 0.028, 0.075);
        b.box(cyan, 0, 1.24, 0, 0.075, 0.028, 0.84);
      } else {
        // Inclined enclosed glass escalator hall rising cleanly from front-right plaza up to elevated south platform!
        b.strut(whiteMat, [0.16, 0.08, 0.35], [0.22, 0.56, 0.31], 0.068);
        b.strut(archGlass, [0.16, 0.13, 0.35], [0.22, 0.61, 0.31], 0.058);

        // Straight-track twin boarding platforms + yellow tactile lines + half-height glass Platform Screen Doors (PSDs)!
        for (const side of [-1, 1]) {
          b.box(granite, 0, 0.585, side * 0.315, 0.92, 0.068, 0.185);
          b.box(whiteMat, 0, 0.548, side * 0.315, 0.94, 0.018, 0.195);
          b.box(tactile, 0, 0.623, side * 0.236, 0.9, 0.008, 0.018, 0, 0, 0, false, false);
          // Half-height glass platform screen doors & slim steel mullions along track edge
          b.box(psdGlass, 0, 0.675, side * 0.225, 0.84, 0.095, 0.012, 0, 0, 0, false, false);
          b.box(whiteMat, 0, 0.725, side * 0.225, 0.86, 0.012, 0.016, 0, 0, 0, false, false);
          // Outer glazed platform balustrade
          b.box(psdGlass, 0, 0.675, side * 0.402, 0.88, 0.095, 0.012, 0, 0, 0, false, false);
          b.box(whiteMat, 0, 0.726, side * 0.402, 0.9, 0.014, 0.018, 0, 0, 0, false, false);
          for (const mx of [-0.4, -0.2, 0, 0.2, 0.4]) {
            b.box(darkSteel, mx, 0.675, side * 0.225, 0.012, 0.1, 0.016, 0, 0, 0, false, false);
          }
        }

        // Iconic aerodynamic pure-white sculpted wing ribs overarching curved cyan skylight vault!
        b.addGeo(archVaultGeo(0.415, 0.4, 0.86, 0.018, 20, 0.12, Math.PI - 0.12), archGlass, 0, 0.64, 0);
        // Sculpted white outer wing fairings sweeping along both eaves
        for (const side of [-1, 1]) {
          b.box(whiteMat, 0, 0.85, side * 0.375, 0.88, 0.032, 0.14, 0, side * 0.72, 0);
          b.box(cyan, 0, 0.76, side * 0.422, 0.88, 0.018, 0.022, 0, 0, 0, false, false);
        }
        // 5 curved white structural steel arch ribs + longitudinal skylight purlins
        for (const rx of [-0.42, -0.21, 0, 0.21, 0.42]) {
          b.addGeo(archVaultGeo(0.432, 0.418, 0.03, 0.03, 20, 0.08, Math.PI - 0.08), whiteMat, rx, 0.64, 0);
        }
        b.box(whiteMat, 0, 1.055, 0, 0.88, 0.022, 0.044);
        b.box(cyan, 0, 1.072, 0, 0.84, 0.014, 0.024, 0, 0, 0, false, false);
        for (const side of [-1, 1]) {
          b.box(whiteMat, 0, 0.99, side * 0.2, 0.86, 0.014, 0.018, 0, 0, 0, false, false);
        }
      }

      // Iconic illuminated 'M' metro totem pylon on front plaza
      b.cyl(darkSteel, 0.39, 0.22, 0.4, 0.016, 0.32, 8);
      b.cyl(whiteMat, 0.39, 0.41, 0.4, 0.064, 0.024, 16, 0, Math.PI / 2);
      b.addAnimated((group, p, animated) => {
        const bMat = p.std('#06B6D4', 0.2, 0.22, { emissive: '#22D3EE', emissiveIntensity: 0.85, beacon: true });
        const m = makeMesh(UNIT_CYL_12, bMat, 0.39, 0.41, 0.4, 0.11, 0.032, 0.11, 0, Math.PI / 2, 0, false, false);
        group.add(m);
        animated.push({ type: 'beacon', mesh: m });
      });
      break;
    }

    // =========================================================================
    // 30. RAIL HUB (Modern High-Speed Multimodal Terminal: Sculpted White Wave Canopy + Curved Diagrid Cyan Skylight + Clear Through-Rail Portals + Glowing Transit Totem!)
    // =========================================================================
    case 'rail_hub': {
      const granite = pp('#E4E8EE', 0.76);
      const darkTrack = tx('roofGravel', '#6E747E', 0.92);
      const railSilver = bm('#D4DCE6', 0.28, 0.76, 1.35);
      const tactile = pal.std('#FACC15', 0.62);
      const curtainGlass = pal.textured('curtainGlass', {
        roughness: 0.16,
        metalness: 0.28,
        emissiveTex: 'glassEmissive',
        emissiveColor: '#DDF6FF',
        nightScale: 0.56,
      });
      const diagridGlass = pal.std('#5AC8FA', 0.18, 0.26, {
        transparent: true,
        opacity: 0.72,
        emissive: '#0EA5E9',
        emissiveIntensity: 0.08,
        nightWindow: true,
        nightScale: 0.32,
        doubleSide: true,
      });
      const cyanAccent = pal.std('#22D3EE', 0.22, 0.25, {
        emissive: '#06B6D4',
        emissiveIntensity: 0.22,
        nightWindow: true,
        nightScale: 0.45,
      });

      // 1) Stepped light-granite arrival forecourt plinth & recessed through-track corridor (z = 0 clear for live trains!)
      b.box(granite, 0, 0.054, 0, 0.92, 0.032, 0.92, 0, 0, 0, false, true);
      b.box(darkTrack, 0, 0.071, 0, 0.9, 0.008, 0.23, 0, 0, 0, false, true);
      for (const rz of [-0.068, 0.068]) {
        b.box(railSilver, 0, 0.078, rz, 0.9, 0.01, 0.012, 0, 0, 0, false, false);
      }

      // Twin high-speed boarding platforms flanking the unobstructed central train channel (z in [-0.115, +0.115])
      for (const side of [-1, 1]) {
        b.box(granite, 0, 0.092, side * 0.185, 0.84, 0.044, 0.115);
        b.box(tactile, 0, 0.116, side * 0.134, 0.82, 0.006, 0.014, 0, 0, 0, false, false);
      }

      // 2) Front (+Z) & Rear (-Z) luminous sky-blue glass curtain-wall concourse pavilions + symmetric arch transom fill (watertight to canopy!)
      const { wingGeo, archFillGeo } = getRailHubRoofGeos();
      for (const side of [-1, 1]) {
        const wallZ = side * 0.27;
        b.box(curtainGlass, 0, 0.215, wallZ, 0.78, 0.26, 0.14);
        b.addGeo(archFillGeo, curtainGlass, 0, 0, wallZ);
        // Crisp horizontal white spandrel & vertical curtain-wall mullions
        b.box(whiteMat, 0, 0.225, wallZ + side * 0.072, 0.79, 0.018, 0.014);
        for (const mx of [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36]) {
          const u = mx / 0.39;
          const mTop = 0.358 + 0.056 * Math.pow(Math.cos(u * Math.PI * 0.5), 1.55);
          const mH = mTop - 0.085;
          b.box(whiteMat, mx, 0.085 + mH * 0.5, wallZ + side * 0.073, 0.014, mH, 0.016);
        }
        // Sculpted curved white structural buttress ribs framing facade ends (matches 2.5D atlas sprite!)
        for (const rx of [-0.33, 0.33]) {
          b.strut(whiteMat, [rx, 0.072, wallZ + side * 0.095], [rx * 0.9, 0.37, wallZ + side * 0.042], 0.018);
        }
      }

      // 3) East & West (+X / -X) sculptural white arched high-speed rail portals welcoming live ground trains cleanly!
      for (const px of [-0.385, 0.385]) {
        b.addGeo(archVaultGeo(0.175, 0.255, 0.052, 0.028, 16), whiteMat, px, 0.072, 0);
        b.addGeo(archVaultGeo(0.148, 0.228, 0.058, 0.01, 14), steelMat, px, 0.072, 0);
        // Glazed spandrel wall above rail portal tying portal smoothly into curved roof collar
        b.box(curtainGlass, px, 0.35, 0, 0.032, 0.06, 0.42);
        // Warm overhead concourse glow strip inside portal
        b.box(warmWin, px * 0.88, 0.315, 0, 0.04, 0.016, 0.18);
      }

      // 4) Iconic overarching curved cyan-blue steel-diagrid skylight dome + symmetric sculpted pure-white ring canopy!
      b.addGeo(archVaultGeo(0.255, 0.215, 0.72, 0.016, 20, 0.16, Math.PI - 0.16), diagridGlass, 0, 0.372, 0);
      // Transverse curved white-steel arch ribs over skylight dome
      for (const rx of [-0.34, -0.17, 0, 0.17, 0.34]) {
        b.addGeo(archVaultGeo(0.266, 0.226, 0.018, 0.018, 18, 0.14, Math.PI - 0.14), whiteMat, rx, 0.372, 0);
      }
      // Longitudinal skylight purlins + diagonal lattice cross-bracing (true 3D steel diagrid dome!)
      b.box(whiteMat, 0, 0.594, 0, 0.72, 0.015, 0.018);
      b.box(cyanAccent, 0, 0.606, 0, 0.68, 0.01, 0.014);
      for (const side of [-1, 1]) {
        b.box(whiteMat, 0, 0.542, side * 0.132, 0.72, 0.013, 0.015);
        for (const x0 of [-0.34, -0.17, 0, 0.17]) {
          const x1 = x0 + 0.17;
          b.strut(whiteMat, [x0, 0.592, 0], [x1, 0.542, side * 0.132], 0.007);
          b.strut(whiteMat, [x1, 0.592, 0], [x0, 0.542, side * 0.132], 0.007);
        }
      }

      // Twin symmetric sculpted pure-white sweeping wing canopies framing front & rear eaves seamlessly!
      b.addGeo(wingGeo, whiteMat, 0, 0, 0.325);
      b.addGeo(wingGeo, whiteMat, 0, 0, -0.325);
      // Curved white sculptural arch collars framing east & west ends of the skylight dome (zero boxy ledges!)
      for (const ex of [-0.385, 0.385]) {
        b.addGeo(archVaultGeo(0.272, 0.228, 0.072, 0.036, 18, 0.08, Math.PI - 0.08), whiteMat, ex, 0.365, 0);
      }

      // 5) Front (+Z) cantilevered glass arrival porte-cochère canopy + stepped granite plaza stairs
      b.addGeo(pillSlabGeo(0.32, 0.145, 0.022), whiteMat, -0.02, 0.185, 0.39);
      b.addGeo(pillSlabGeo(0.27, 0.1, 0.016), diagridGlass, -0.02, 0.193, 0.39);
      for (const cx of [-0.12, 0.08]) {
        b.cyl(steelMat, cx, 0.132, 0.425, 0.009, 0.11, 6);
      }
      for (let st = 0; st < 3; st++) {
        b.box(whiteMat, -0.02, 0.072 + st * 0.011, 0.42 - st * 0.028, 0.22, 0.011, 0.032, 0, 0, 0, false, true);
      }

      // 6) Landscaped plaza hedge planters, miniature trees & animated glowing cyan transit totem!
      for (const [tx, tz, sc] of [[-0.36, 0.36, 0.56], [0.35, 0.36, 0.52], [-0.36, -0.37, 0.48], [0.36, -0.37, 0.48]]) {
        b.box(hedge, tx, 0.078, tz, 0.12, 0.032, 0.1, 0, 0, 0, false, true);
        b.addMiniTree(tx, 0.065, tz, sc, 'oak');
      }
      // Sleek glowing cyan vertical transit totem pylon by the entrance steps
      b.box(steelMat, 0.19, 0.145, 0.405, 0.056, 0.16, 0.032);
      b.addAnimated((group, p, animated) => {
        const totemMat = p.std('#22D3EE', 0.16, 0.15, { emissive: '#06B6D4', emissiveIntensity: 0.85, beacon: true });
        const m = makeMesh(UNIT_BOX, totemMat, 0.19, 0.152, 0.412, 0.04, 0.132, 0.024, 0, 0, 0, false, false);
        group.add(m);
        animated.push({ type: 'beacon', mesh: m });
      });
      break;
    }

    // =========================================================================
    // 31. EIFFEL TOWER (Paris: Curved 4-Leg Wrought-Iron Lattice + Base Arches + 2 Decks + Golden Beacon!)
    // =========================================================================
    case 'eiffel_tower': {
      const ironMat = bm('#99714C', 0.36, 0.68, 1.3, { emissiveColor: '#D97706', baseEmissive: 0.02, nightWindow: true, nightScale: 0.28 });
      const darkIron = bm('#644933', 0.42, 0.66, 1.2, { emissiveColor: '#B45309', baseEmissive: 0.01, nightWindow: true, nightScale: 0.16 });
      const warmGlow = pal.std('#FDE68A', 0.22, 0.18, {
        emissive: '#F59E0B',
        emissiveIntensity: 0.1,
        nightWindow: true,
        nightScale: 0.96,
      });

      // Landscaped Champ-de-Mars park plinth with cross walkways & manicured trees
      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.box(creamMat, 0, 0.064, 0, 0.86, 0.008, 0.11, 0, 0, 0, false, true);
      b.box(creamMat, 0, 0.064, 0, 0.11, 0.008, 0.86, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.066, 0, 0.68, 0.012, 0.68, 0, 0, 0, false, true);
      for (const [tx, tz] of [[-0.37, -0.37], [0.37, -0.37], [-0.37, 0.37], [0.37, 0.37]]) {
        b.addMiniTree(tx, 0.062, tz, 0.62, 'oak');
      }

      // 4 masonry pier pedestals at leg bases
      const baseR = 0.29;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        b.box(stoneMat, sx * baseR, 0.095, sz * baseR, 0.11, 0.06, 0.11);
      }

      // Concave Eiffel silhouette profile with full 4-face steel cross-bracing
      const eiffelLevels = [
        { y: 0.12, hw: 0.285 },
        { y: 0.35, hw: 0.23 },
        { y: 0.6, hw: 0.18 },
        { y: 0.88, hw: 0.135 },
        { y: 1.16, hw: 0.105 },
        { y: 1.52, hw: 0.072 },
        { y: 1.9, hw: 0.048 },
        { y: 2.26, hw: 0.036 },
      ];
      for (let i = 0; i < eiffelLevels.length - 1; i++) {
        const a = eiffelLevels[i];
        const c = eiffelLevels[i + 1];
        const ptsA = [[-a.hw, a.y, -a.hw], [a.hw, a.y, -a.hw], [a.hw, a.y, a.hw], [-a.hw, a.y, a.hw]];
        const ptsC = [[-c.hw, c.y, -c.hw], [c.hw, c.y, -c.hw], [c.hw, c.y, c.hw], [-c.hw, c.y, c.hw]];
        const legRad = i < 2 ? 0.022 : i < 4 ? 0.016 : 0.011;
        const braceRad = i < 2 ? 0.01 : 0.007;
        for (let k = 0; k < 4; k++) {
          const nk = (k + 1) % 4;
          b.strut(ironMat, ptsA[k], ptsC[k], legRad);
          if (i >= 1) {
            b.strut(darkIron, ptsA[k], ptsC[nk], braceRad);
            b.strut(darkIron, ptsA[nk], ptsC[k], braceRad);
            b.strut(ironMat, ptsC[k], ptsC[nk], braceRad * 1.15);
          }
        }
      }

      // 4 decorative wrought-iron semicircular base arches spanning the 4 faces
      b.addGeo(archVaultGeo(0.22, 0.24, 0.032, 0.022, 16), ironMat, 0, 0.12, 0.24, 1, 1, 1, Math.PI / 2);
      b.addGeo(archVaultGeo(0.22, 0.24, 0.032, 0.022, 16), ironMat, 0, 0.12, -0.24, 1, 1, 1, Math.PI / 2);
      b.addGeo(archVaultGeo(0.22, 0.24, 0.032, 0.022, 16), ironMat, 0.24, 0.12, 0);
      b.addGeo(archVaultGeo(0.22, 0.24, 0.032, 0.022, 16), ironMat, -0.24, 0.12, 0);

      // 1st cantilevered viewing deck (y=0.60) & 2nd deck (y=1.16) with warm champagne glow
      b.box(ironMat, 0, 0.595, 0, 0.44, 0.045, 0.44);
      b.box(warmGlow, 0, 0.635, 0, 0.37, 0.04, 0.37);
      b.box(darkIron, 0, 0.662, 0, 0.42, 0.018, 0.42);

      b.box(ironMat, 0, 1.155, 0, 0.28, 0.042, 0.28);
      b.box(warmGlow, 0, 1.192, 0, 0.23, 0.036, 0.23);
      b.box(darkIron, 0, 1.218, 0, 0.265, 0.016, 0.265);

      // Summit viewing gallery, golden cupola & slender broadcast spire
      b.box(ironMat, 0, 2.255, 0, 0.115, 0.045, 0.115);
      b.cyl(warmGlow, 0, 2.31, 0, 0.048, 0.068, 12);
      b.sphere(goldMat, 0, 2.365, 0, 0.072, 0.055, 0.072);
      b.cyl(darkIron, 0, 2.52, 0, 0.01, 0.28, 8);

      // Animated golden summit beacon
      b.addAnimated((group, p, animated) => {
        const bMat = p.std('#FEF08A', 0.16, 0.1, { emissive: '#FBBF24', emissiveIntensity: 1.0, beacon: true });
        const tip = makeMesh(UNIT_SPHERE_12, bMat, 0, 2.66, 0, 0.068, 0.068, 0.068, 0, 0, 0, false, false);
        group.add(tip);
        animated.push({ type: 'beacon', mesh: tip });
      });
      break;
    }

    // =========================================================================
    // 32. TOKYO TOWER (Tokyo: Iconic International Orange-Red & White Banded Lattice + FootTown + Twin Decks!)
    // =========================================================================
    case 'tokyo_tower': {
      const tokyoRed = bm('#EB3B26', 0.26, 0.56, 1.45);
      const tokyoWhite = bm('#F5F7FA', 0.28, 0.48, 1.35);
      const redGlow = pal.std('#FB923C', 0.22, 0.18, {
        emissive: '#F97316',
        emissiveIntensity: 0.08,
        nightWindow: true,
        nightScale: 0.65,
      });

      // Light-granite Shiba Park plaza & FootTown 2-story visitor pavilion
      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.addContactAo(0, 0.061, 0, 0.54, 0.54, 0.32);
      b.box(tokyoWhite, 0, 0.135, 0, 0.44, 0.145, 0.44);
      b.box(warmWin, 0, 0.13, 0, 0.452, 0.075, 0.36);
      b.box(tokyoRed, 0, 0.218, 0, 0.46, 0.026, 0.46);
      for (const [tx, tz] of [[-0.37, -0.37], [0.37, -0.37], [-0.37, 0.37], [0.37, 0.37]]) {
        b.addMiniTree(tx, 0.062, tz, 0.56, 'oak');
      }

      // 7 classic alternating international-orange & crisp-white steel lattice bands
      const bands = [
        { y0: 0.07, y1: 0.42, hw0: 0.31, hw1: 0.23, mat: tokyoRed, legR: 0.022 },
        { y0: 0.42, y1: 0.74, hw0: 0.23, hw1: 0.165, mat: tokyoWhite, legR: 0.019 },
        { y0: 0.74, y1: 1.08, hw0: 0.165, hw1: 0.118, mat: tokyoRed, legR: 0.016 },
        { y0: 1.24, y1: 1.56, hw0: 0.104, hw1: 0.072, mat: tokyoWhite, legR: 0.013 },
        { y0: 1.56, y1: 1.88, hw0: 0.072, hw1: 0.048, mat: tokyoRed, legR: 0.011 },
        { y0: 2.02, y1: 2.26, hw0: 0.036, hw1: 0.022, mat: tokyoWhite, legR: 0.009 },
        { y0: 2.26, y1: 2.58, hw0: 0.022, hw1: 0.01, mat: tokyoRed, legR: 0.008 },
      ];
      for (let bi = 0; bi < bands.length; bi++) {
        const s = bands[bi];
        const p0 = [[-s.hw0, s.y0, -s.hw0], [s.hw0, s.y0, -s.hw0], [s.hw0, s.y0, s.hw0], [-s.hw0, s.y0, s.hw0]];
        const p1 = [[-s.hw1, s.y1, -s.hw1], [s.hw1, s.y1, -s.hw1], [s.hw1, s.y1, s.hw1], [-s.hw1, s.y1, s.hw1]];
        const br = s.legR * 0.56;
        for (let k = 0; k < 4; k++) {
          const nk = (k + 1) % 4;
          b.strut(s.mat, p0[k], p1[k], s.legR);
          if (bi > 0) {
            b.strut(s.mat, p0[k], p1[nk], br);
            b.strut(s.mat, p0[nk], p1[k], br);
          }
          b.strut(s.mat, p1[k], p1[nk], br * 1.15);
        }
      }

      // Main Observation Deck (2-tier glazed deck at y=1.08..1.24)
      b.box(tokyoWhite, 0, 1.1, 0, 0.275, 0.04, 0.275);
      b.box(coolWin, 0, 1.16, 0, 0.26, 0.088, 0.26);
      b.box(tokyoRed, 0, 1.16, 0, 0.272, 0.02, 0.272);
      b.box(tokyoWhite, 0, 1.22, 0, 0.285, 0.036, 0.285);

      // Top Observation Deck (y=1.88..2.02) & warm tower night accent
      b.box(tokyoWhite, 0, 1.9, 0, 0.145, 0.032, 0.145);
      b.box(redGlow, 0, 1.95, 0, 0.132, 0.07, 0.132);
      b.box(tokyoRed, 0, 2.0, 0, 0.148, 0.03, 0.148);

      // Broadcast needle tip + pulsing red aviation beacon
      b.cyl(tokyoWhite, 0, 2.63, 0, 0.008, 0.12, 8);
      b.addAnimated((group, p, animated) => {
        const bMat = p.std('#F43F5E', 0.16, 0.1, { emissive: '#EF4444', emissiveIntensity: 1.0, beacon: true });
        const tip = makeMesh(UNIT_SPHERE_12, bMat, 0, 2.7, 0, 0.064, 0.064, 0.064, 0, 0, 0, false, false);
        group.add(tip);
        animated.push({ type: 'beacon', mesh: tip });
      });
      break;
    }

    // =========================================================================
    // 33. BIG BEN (London: Neo-Gothic Elizabeth Tower + 4 Gilded Clock Dials + Stepped Belfry Spire + Palace of Westminster!)
    // =========================================================================
    case 'big_ben': {
      const limestone = as('#E8CC8E', 0.72, 0.04, 0.76, 0.024);
      const sandDark = as('#BC9654', 0.78, 0.05, 0.72, 0.026);
      const slateTex = ms('#7D90A8', 0.48, 0.34, 1.15, 0.028);
      const ironDark = bm('#2B3748', 0.38, 0.68, 1.25);
      const shaftMat = pal.textured('bigBenShaft', {
        roughness: 0.68,
        metalness: 0.06,
        emissiveTex: 'bigBenShaftEmissive',
        emissiveColor: '#FDE68A',
        nightScale: 0.55,
      });
      const clockMat = pal.textured('bigBenClock', {
        roughness: 0.28,
        metalness: 0.14,
        emissiveTex: 'bigBenClockEmissive',
        emissiveColor: '#FEF08A',
        nightScale: 0.88,
      });
      const westMat = pal.textured('westminsterFacade', {
        roughness: 0.68,
        metalness: 0.06,
        emissiveTex: 'westminsterEmissive',
        emissiveColor: '#FDE68A',
        nightScale: 0.64,
      });
      const belfryGlow = pal.std('#FEF3C7', 0.22, 0.1, {
        emissive: '#FBBF24',
        emissiveIntensity: 0.18,
        nightWindow: true,
        nightScale: 0.82,
      });
      const bellBronze = pal.std('#6E5228', 0.36, 0.62);

      // Thames riverside stone embankment & Parliament Square lawn
      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.068, 0, 0.82, 0.024, 0.78, 0, 0, 0, false, true);
      b.addContactAo(-0.21, 0.08, 0.02, 0.48, 0.55, 0.32);
      b.addContactAo(0.15, 0.08, 0, 0.42, 0.42, 0.34);
      b.box(sandDark, 0, 0.088, 0.38, 0.82, 0.022, 0.022);

      // Attached Palace of Westminster Neo-Gothic wing (-X side)
      const wx = -0.21;
      const wz = 0.02;
      b.box(sandDark, wx, 0.102, wz, 0.41, 0.05, 0.48);
      b.box(westMat, wx, 0.315, wz, 0.39, 0.38, 0.46);
      // 3D Gothic vertical buttress ribs & string courses on Palace wing
      for (const ox of [-0.19, -0.065, 0.065, 0.19]) {
        b.box(limestone, wx + ox, 0.315, wz + 0.233, 0.022, 0.39, 0.016);
        b.box(limestone, wx + ox, 0.315, wz - 0.233, 0.022, 0.39, 0.016);
      }
      for (const oz of [-0.14, 0, 0.14]) {
        b.box(limestone, wx - 0.198, 0.315, wz + oz, 0.016, 0.39, 0.022);
      }
      b.box(sandDark, wx, 0.31, wz, 0.408, 0.02, 0.478);
      b.box(sandDark, wx, 0.508, wz, 0.412, 0.024, 0.482);
      // Crenellated Gothic parapet merlons along Westminster eaves
      for (let m = 0; m < 5; m++) {
        const mx = wx - 0.16 + m * 0.08;
        b.box(limestone, mx, 0.532, wz + 0.232, 0.042, 0.028, 0.02);
        b.box(limestone, mx, 0.532, wz - 0.232, 0.042, 0.028, 0.02);
      }
      // Steep pitched slate roof + gilded ridge cresting + miniature roof dormers
      b.addGeo(gableRoofGeo(0.41, 0.175, 0.465), slateTex, wx, 0.52, wz);
      b.box(goldMat, wx, 0.702, wz, 0.41, 0.018, 0.016);
      for (const dx of [-0.09, 0.09]) {
        b.box(limestone, wx + dx, 0.58, wz + 0.145, 0.055, 0.06, 0.06);
        b.addGeo(gableRoofGeo(0.064, 0.042, 0.072), slateTex, wx + dx, 0.61, wz + 0.145, 1, 1, 1, Math.PI / 2);
        b.box(limestone, wx + dx, 0.58, wz - 0.145, 0.055, 0.06, 0.06);
        b.addGeo(gableRoofGeo(0.064, 0.042, 0.072), slateTex, wx + dx, 0.61, wz - 0.145, 1, 1, 1, Math.PI / 2);
      }
      // Octagonal Gothic corner turrets with golden spirelets
      for (const [px, pz] of [[-0.4, -0.2], [-0.4, 0.24]]) {
        b.cyl(limestone, px, 0.4, pz, 0.028, 0.64, 8);
        b.cyl(sandDark, px, 0.725, pz, 0.034, 0.024, 8);
        b.cone(goldMat, px, 0.79, pz, 0.028, 0.11, false);
      }

      // Main slender square Elizabeth Tower Gothic shaft (+X center-right)
      const tx = 0.15;
      b.box(sandDark, tx, 0.125, 0, 0.33, 0.095, 0.33);
      b.box(shaftMat, tx, 0.775, 0, 0.285, 1.21, 0.285);
      // 4 crisp 3D corner Gothic buttress piers & 3 carved stone string-course cornices
      for (const [cx, cz] of [[-0.142, -0.142], [0.142, -0.142], [0.142, 0.142], [-0.142, 0.142]]) {
        b.box(limestone, tx + cx, 0.78, cz, 0.032, 1.22, 0.032);
      }
      for (const sy of [0.54, 0.92, 1.28]) {
        b.box(sandDark, tx, sy, 0, 0.312, 0.026, 0.312);
      }

      // Corbelled Gothic flaring brackets & gilded Latin inscription frieze beneath Clock Stage
      b.addGeo(mansardFrustumGeo(0.355, 0.355, 0.292, 0.292, 0.085), sandDark, tx, 1.375, 0);
      b.box(goldMat, tx, 1.468, 0, 0.365, 0.018, 0.365);
      b.box(sandDark, tx, 1.486, 0, 0.358, 0.02, 0.358);

      // Cantilevered Clock Stage housing 4 ornate square gilded Roman-numeral clock faces
      b.box(limestone, tx, 1.645, 0, 0.34, 0.305, 0.34);
      for (const side of [-1, 1]) {
        // +Z / -Z faces
        b.box(goldMat, tx, 1.645, side * 0.172, 0.278, 0.278, 0.012);
        b.box(clockMat, tx, 1.645, side * 0.179, 0.258, 0.258, 0.01);
        // +X / -X faces
        b.box(goldMat, tx + side * 0.172, 1.645, 0, 0.012, 0.278, 0.278);
        b.box(clockMat, tx + side * 0.179, 1.645, 0, 0.01, 0.258, 0.258);
      }
      // 4 tall slender Gothic corner turret piers & gilded pinnacles rising past parapet
      for (const [cx, cz] of [[-0.168, -0.168], [0.168, -0.168], [0.168, 0.168], [-0.168, 0.168]]) {
        b.box(limestone, tx + cx, 1.66, cz, 0.036, 0.34, 0.036);
        b.cone(goldMat, tx + cx, 1.885, cz, 0.024, 0.115, true, Math.PI / 4);
      }
      // Upper gilded shield frieze & gallery parapet
      b.box(sandDark, tx, 1.812, 0, 0.37, 0.032, 0.37);
      b.box(goldMat, tx, 1.838, 0, 0.382, 0.022, 0.382);

      // Authentic 4-Stage Stepped Elizabeth Tower Cast-Iron & Slate Neo-Gothic Spire
      // Stage 1: Steep sloped lower slate roof with 4 gilded hip ribs & 4 Gothic dormer lucarnes
      b.addGeo(mansardFrustumGeo(0.205, 0.205, 0.346, 0.346, 0.175), slateTex, tx, 1.848, 0);
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        b.strut(goldMat, [tx + sx * 0.172, 1.852, sz * 0.172], [tx + sx * 0.104, 2.024, sz * 0.104], 0.008);
      }
      for (const side of [-1, 1]) {
        b.box(goldMat, tx, 1.925, side * 0.145, 0.052, 0.064, 0.036);
        b.addGeo(gableRoofGeo(0.06, 0.04, 0.048), slateTex, tx, 1.957, side * 0.145, 1, 1, 1, Math.PI / 2);
        b.box(goldMat, tx + side * 0.145, 1.925, 0, 0.036, 0.064, 0.052);
        b.addGeo(gableRoofGeo(0.06, 0.04, 0.048), slateTex, tx + side * 0.145, 1.957, 0);
      }

      // Stage 2: Open arched Gothic Belfry Lantern housing Great Bell "Big Ben"
      b.box(belfryGlow, tx, 2.1, 0, 0.148, 0.148, 0.148);
      b.addGeo(taperedCylGeo(0.028, 0.046, 0.064, 10), bellBronze, tx, 2.095, 0);
      for (const [cx, cz] of [[-0.092, -0.092], [0.092, -0.092], [0.092, 0.092], [-0.092, 0.092]]) {
        b.box(ironDark, tx + cx, 2.102, cz, 0.028, 0.162, 0.028);
      }
      for (const m of [-0.03, 0.03]) {
        b.box(ironDark, tx + m, 2.102, 0.092, 0.012, 0.15, 0.012);
        b.box(ironDark, tx + m, 2.102, -0.092, 0.012, 0.15, 0.012);
        b.box(ironDark, tx + 0.092, 2.102, m, 0.012, 0.15, 0.012);
        b.box(ironDark, tx - 0.092, 2.102, m, 0.012, 0.15, 0.012);
      }
      // Gilded belfry gallery cornice & 4 corner gilded pinnacle spirelets
      b.box(goldMat, tx, 2.186, 0, 0.224, 0.024, 0.224);
      for (const [cx, cz] of [[-0.105, -0.105], [0.105, -0.105], [0.105, 0.105], [-0.105, 0.105]]) {
        b.cone(goldMat, tx + cx, 2.238, cz, 0.018, 0.088, true, Math.PI / 4);
      }

      // Stage 3: Steep two-tier concave-flared Gothic upper spire + Ayrton Light lantern
      b.addGeo(mansardFrustumGeo(0.084, 0.084, 0.194, 0.194, 0.15), slateTex, tx, 2.196, 0);
      b.box(belfryGlow, tx, 2.352, 0, 0.09, 0.032, 0.09);
      b.box(goldMat, tx, 2.372, 0, 0.098, 0.012, 0.098);
      b.addGeo(mansardFrustumGeo(0.016, 0.016, 0.084, 0.084, 0.132), slateTex, tx, 2.378, 0);
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        b.strut(goldMat, [tx + sx * 0.096, 2.198, sz * 0.096], [tx + sx * 0.043, 2.35, sz * 0.043], 0.006);
        b.strut(goldMat, [tx + sx * 0.042, 2.378, sz * 0.042], [tx + sx * 0.008, 2.51, sz * 0.008], 0.005);
      }

      // Stage 4: Gilded orb, crown & tall lightning-rod spire finial
      b.sphere(goldMat, tx, 2.525, 0, 0.044, 0.044, 0.044);
      b.cyl(goldMat, tx, 2.595, 0, 0.009, 0.125, 8);
      break;
    }

    // =========================================================================
    // 34. SYDNEY OPERA HOUSE (Sydney: Double-Curved Ceramic Vault Sail Shells + Recessed Glass + Bennelong Podium!)
    // =========================================================================
    case 'opera_house': {
      const harborWater = ws('#2597CE', 0.08, 0.22, 1.6, '#0A557A', 0.16, 0.024);
      const podiumTop = pp('#E4CCA9', 0.72, 0.018);
      const podiumBase = wc('#C1A37F', 0.8, 0.04);
      const concourseDark = pal.std('#243547', 0.45, 0.25);
      const ceramicMain = tx('operaTiles', '#FFFFFF', 0.14, 0.18, 1.65, 0.018, { emissiveColor: '#FEF3C7', nightWindow: true, nightScale: 0.22 });
      const ceramicCream = tx('operaTiles', '#F5EFE4', 0.18, 0.14, 1.5, 0.018, { emissiveColor: '#FDE68A', nightWindow: true, nightScale: 0.18 });
      const operaGlassMat = tx('operaGlass', null, 0.1, 0.48, 1.8, undefined, { emissiveTex: 'operaGlassEmissive', emissiveColor: '#FDBA4D', nightScale: 0.86 });

      // Deep Sydney Harbour water perimeter + Bennelong Point monumental two-tier rose-granite podium
      b.box(harborWater, 0, 0.052, 0, 0.9, 0.02, 0.9, 0, 0, 0, false, true);
      b.box(podiumBase, 0, 0.092, -0.02, 0.84, 0.068, 0.78, 0, 0, 0, true, true);
      // Recessed dark harbour-side concourse arcade bays around podium base
      for (const side of [-1, 1]) {
        for (const bz of [-0.24, -0.08, 0.08, 0.22]) {
          b.box(concourseDark, side * 0.418, 0.088, bz, 0.014, 0.042, 0.095);
        }
      }
      b.box(podiumTop, 0, 0.148, -0.045, 0.79, 0.048, 0.71, 0, 0, 0, true, true);
      b.box(whiteMat, 0, 0.173, -0.045, 0.796, 0.008, 0.716, 0, 0, 0, false, true);

      // Broad Monumental Forecourt Ceremonial Steps cascading toward +Z harbour plaza
      for (let st = 0; st < 6; st++) {
        const yStep = 0.068 + st * 0.018;
        const zStep = 0.415 - st * 0.022;
        b.box(podiumTop, 0, yStep, zStep, 0.56, 0.018, 0.028, 0, 0, 0, false, true);
      }

      const addOperaShell = (x, z, w, h, len, lean, ry, mat, withGlass = true) => {
        b.addGeo(operaVaultShellGeo(w, h, len, lean, 0.015), mat, x, 0.174, z, 1, 1, 1, ry);
        if (withGlass) {
          b.addGeo(operaGlassWallGeo(w, h, len, lean), operaGlassMat, x, 0.174, z, 1, 1, 1, ry);
        }
      };

      // Cluster A: Grand Concert Hall (west/left sweeping parallel ridge: 3 nested forward sails + 2 opposing rear sails)
      const ryA = 0.2;
      addOperaShell(-0.17, -0.07, 0.31, 0.62, 0.27, 0.54, ryA, ceramicMain, true);
      addOperaShell(-0.14, 0.055, 0.27, 0.47, 0.23, 0.52, ryA, ceramicCream, true);
      addOperaShell(-0.11, 0.17, 0.22, 0.33, 0.19, 0.48, ryA, ceramicMain, true);
      addOperaShell(-0.2, -0.2, 0.26, 0.44, 0.22, 0.48, ryA + Math.PI, ceramicCream, true);
      addOperaShell(-0.22, -0.285, 0.19, 0.26, 0.16, 0.44, ryA + Math.PI, ceramicMain, true);

      // Cluster B: Joan Sutherland Theatre (east/right parallel ridge: slightly lower harmonious fan of sails)
      const ryB = 0.12;
      addOperaShell(0.16, -0.055, 0.27, 0.52, 0.24, 0.52, ryB, ceramicMain, true);
      addOperaShell(0.18, 0.065, 0.23, 0.39, 0.2, 0.5, ryB, ceramicCream, true);
      addOperaShell(0.2, 0.17, 0.19, 0.27, 0.16, 0.46, ryB, ceramicMain, true);
      addOperaShell(0.14, -0.185, 0.23, 0.37, 0.19, 0.46, ryB + Math.PI, ceramicCream, true);
      addOperaShell(0.12, -0.265, 0.17, 0.22, 0.14, 0.42, ryB + Math.PI, ceramicMain, true);

      // Cluster C: Bennelong Restaurant Pavilion (front-left sculptural pair of mini curved sails)
      const ryC = -0.42;
      addOperaShell(-0.255, 0.235, 0.17, 0.25, 0.155, 0.48, ryC, ceramicMain, true);
      addOperaShell(-0.285, 0.165, 0.13, 0.17, 0.12, 0.44, ryC + Math.PI, ceramicCream, true);
      break;
    }

    // =========================================================================
    // 35. STATUE OF LIBERTY (New York: 11-Point Fort Wood Star + Ionic Colonnade Pedestal + Sculpted Draped Copper Lady & Torch!)
    // =========================================================================
    case 'statue_liberty': {
      const patina = cp('#E8FFF7', 0.4, 0.34, 1.3);
      const patinaLight = cp('#F8FFFD', 0.36, 0.32, 1.35, 0.018);
      const patinaDark = cp('#BCE0D3', 0.46, 0.36, 1.2, 0.024);
      const bronzeDark = bm('#395C50', 0.38, 0.62, 1.25);
      const granite = as('#DDD5C7', 0.76, 0.04, undefined, 0.022);
      const graniteDark = as('#BCB3A3', 0.8, 0.04, undefined, 0.024);
      const loggiaCore = pal.std('#2A3947', 0.55, 0.18, {
        emissive: '#FDE68A',
        emissiveIntensity: 0.04,
        nightWindow: true,
        nightScale: 0.52,
      });
      const medalBronze = pal.std('#7E6846', 0.42, 0.54);
      const tabletMat = pal.textured('libertyTablet', { roughness: 0.42, metalness: 0.3 });
      const torchLantern = pal.std('#FDE68A', 0.16, 0.14, {
        emissive: '#F59E0B',
        emissiveIntensity: 0.42,
        nightWindow: true,
        nightScale: 0.9,
      });

      // Emerald Liberty Island park plinth, radiating granite walkways & clipped perimeter trees
      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.064, 0, 0.12, 0.008, 0.84, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.064, 0, 0.84, 0.008, 0.12, 0, 0, 0, false, true);
      for (const [tx, tz] of [[-0.365, -0.365], [0.365, -0.365], [-0.365, 0.365], [0.365, 0.365]]) {
        b.addMiniTree(tx, 0.062, tz, 0.5, 'oak');
      }

      // Authentic 11-pointed star Fort Wood granite bastion + parapet coping + inner rampart deck
      b.addContactAo(0, 0.063, 0, 0.76, 0.76, 0.34);
      b.addGeo(fortWoodStarGeo(0.355, 0.238, 0.142, 11), graniteDark, 0, 0.064, 0);
      b.addGeo(fortWoodStarGeo(0.362, 0.244, 0.018, 11), granite, 0, 0.204, 0);
      b.addGeo(fortWoodStarGeo(0.265, 0.202, 0.032, 11), granite, 0, 0.214, 0);

      // Richard Morris Hunt Classical Granite Pedestal (rusticated base, battered shaft, pilasters, medallions & Ionic loggia)
      b.box(graniteDark, 0, 0.295, 0, 0.335, 0.105, 0.335);
      // 4 arched entrance portals on lower pedestal base
      for (const side of [-1, 1]) {
        b.box(loggiaCore, 0, 0.285, side * 0.168, 0.068, 0.075, 0.012);
        b.box(loggiaCore, side * 0.168, 0.285, 0, 0.012, 0.075, 0.068);
      }
      // Subtle battered main pedestal shaft + 4 rusticated corner pilasters
      b.addGeo(mansardFrustumGeo(0.262, 0.262, 0.306, 0.306, 0.32), granite, 0, 0.345, 0);
      for (const [cx, cz] of [[-0.136, -0.136], [0.136, -0.136], [0.136, 0.136], [-0.136, 0.136]]) {
        b.box(graniteDark, cx, 0.505, cz, 0.034, 0.32, 0.034);
      }
      // Carved stone frieze & 3 bronze shield medallions per face
      b.box(graniteDark, 0, 0.618, 0, 0.282, 0.044, 0.282);
      for (const side of [-1, 1]) {
        for (const mo of [-0.068, 0, 0.068]) {
          b.cyl(medalBronze, mo, 0.618, side * 0.143, 0.016, 0.008, 10, 0, Math.PI / 2);
          b.cyl(medalBronze, side * 0.143, 0.618, mo, 0.016, 0.008, 10, 0, 0, Math.PI / 2);
        }
      }
      b.box(graniteDark, 0, 0.674, 0, 0.308, 0.026, 0.308);

      // True 3D Open Ionic Colonnade Loggia (dark recessed gallery + 5 slim stone columns per face + corner piers)
      b.box(loggiaCore, 0, 0.752, 0, 0.212, 0.13, 0.212);
      for (const [cx, cz] of [[-0.125, -0.125], [0.125, -0.125], [0.125, 0.125], [-0.125, 0.125]]) {
        b.box(granite, cx, 0.752, cz, 0.03, 0.132, 0.03);
      }
      for (const side of [-1, 1]) {
        for (const co of [-0.075, -0.025, 0.025, 0.075]) {
          b.cyl(granite, co, 0.752, side * 0.124, 0.011, 0.132, 8);
          b.cyl(granite, side * 0.124, 0.752, co, 0.011, 0.132, 8);
        }
      }
      // Cantilevered observation balcony cornice, parapet & dark patinated bronze statue plinth
      b.box(graniteDark, 0, 0.828, 0, 0.318, 0.024, 0.318);
      b.box(granite, 0, 0.86, 0, 0.286, 0.04, 0.286);
      b.box(bronzeDark, 0, 0.905, 0, 0.212, 0.054, 0.212);

      // Sculpted Verdigris Copper Lady Liberty (facing +Z: RIGHT arm -X holds torch, LEFT arm +X cradles tablet!)
      // 1) Pleated contrapposto classical toga gown (y = 0.93..1.65)
      b.addGeo(libertyGownGeo(), patina, 0, 0.93, 0);
      // 2) Layered sculpted diagonal palla cloak wrapping from left shoulder (+X) across torso to right hip (-X)
      b.strut(patinaDark, [0.072, 1.62, 0.028], [-0.084, 1.37, 0.052], 0.034);
      b.strut(patinaLight, [0.062, 1.6, 0.042], [-0.074, 1.4, 0.062], 0.024);
      b.strut(patinaDark, [0.088, 1.54, -0.005], [0.095, 1.18, -0.018], 0.036);
      b.strut(patinaLight, [-0.082, 1.37, 0.045], [-0.096, 1.06, 0.025], 0.032);

      // 3) Draped classical shoulders, neck, sculpted head, braided hair chignon & iconic 7-ray crown
      b.sphere(patina, 0, 1.635, 0.006, 0.172, 0.084, 0.114);
      b.cyl(patina, 0, 1.695, 0.008, 0.029, 0.066, 10);
      b.sphere(patinaLight, 0, 1.765, 0.012, 0.096, 0.112, 0.102);
      b.box(patinaLight, 0, 1.764, 0.062, 0.014, 0.026, 0.016); // subtle classical nose bridge facing +Z
      b.sphere(patinaDark, 0, 1.755, -0.044, 0.062, 0.056, 0.052); // classical rear hair chignon bun
      // Circular crown diadem band with dark window cutouts + 7 bold flat-blade radiant spikes
      b.cyl(patina, 0, 1.806, 0.012, 0.054, 0.026, 12);
      b.cyl(bronzeDark, 0, 1.805, 0.014, 0.056, 0.009, 12);
      const rayGeo = libertyCrownRayGeo(0.112, 0.022, 0.008);
      for (let i = 0; i < 7; i++) {
        const a = -1.2 + (i / 6) * 2.4;
        const bx = Math.sin(a) * 0.048;
        const by = 1.808 + Math.cos(a) * 0.024;
        b.addGeo(rayGeo, patinaLight, bx, by, 0.022, 1, 1, 1, 0, 0.16, -a);
      }

      // 4) LEFT arm (+X) cradling the angled inscribed Tabula Ansata tablet (JULY IV MDCCLXXVI)
      b.strut(patinaDark, [0.072, 1.62, 0.006], [0.098, 1.5, 0.024], 0.028);
      b.strut(patina, [0.098, 1.5, 0.024], [0.072, 1.465, 0.064], 0.022);
      b.box(tabletMat, 0.088, 1.535, 0.06, 0.084, 0.156, 0.022, -0.32, 0.1, -0.18);
      b.box(patinaLight, 0.078, 1.615, 0.052, 0.046, 0.018, 0.022, -0.32, 0.1, -0.18);

      // 5) RIGHT arm (-X) raised aloft with draped sleeve, natural elbow bend & iconic sculpted torch
      b.sphere(patinaDark, -0.078, 1.63, 0.008, 0.066, 0.074, 0.062);
      b.strut(patina, [-0.076, 1.635, 0.01], [-0.112, 1.815, 0.018], 0.025);
      b.strut(patinaLight, [-0.112, 1.815, 0.018], [-0.116, 2.025, 0.022], 0.021);
      b.sphere(patinaLight, -0.116, 2.038, 0.022, 0.036, 0.034, 0.036);

      // Sculpted bronze torch handle, flared acanthus cup, circular gallery balcony + railing, lantern & 24k gold flame
      const tx = -0.116;
      const tz = 0.022;
      b.addGeo(taperedCylGeo(0.02, 0.013, 0.1, 10), bronzeDark, tx, 2.07, tz);
      b.addGeo(taperedCylGeo(0.044, 0.02, 0.048, 12), patinaDark, tx, 2.138, tz);
      b.cyl(bronzeDark, tx, 2.164, tz, 0.056, 0.014, 14);
      b.torus(goldMat, tx, 2.184, tz, 0.106, 0.106, 0.032, 0, Math.PI / 2);
      b.cyl(torchLantern, tx, 2.2, tz, 0.034, 0.042, 12);
      for (const [mx, mz] of [[-0.034, 0], [0.034, 0], [0, -0.034], [0, 0.034]]) {
        b.box(bronzeDark, tx + mx, 2.2, tz + mz, 0.007, 0.044, 0.007);
      }
      b.addGeo(libertyFlameGeo(), goldMat, tx, 2.216, tz);

      // Animated flickering golden freedom torch flame aura
      b.addAnimated((group, p, animated) => {
        const flameMat = p.std('#FEF08A', 0.12, 0.08, {
          emissive: '#F59E0B',
          emissiveIntensity: 1.05,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          beacon: true,
        });
        const flame = makeMesh(libertyFlameGeo(), flameMat, tx, 2.212, tz, 1.18, 1.08, 1.18, 0, 0, 0, false, false);
        group.add(flame);
        animated.push({ type: 'beacon', mesh: flame });
      });
      break;
    }

    // =========================================================================
    // 36. BURJ KHALIFA (Dubai: Y-Shaped 3-Wing Spiraling Setback Supertall + Fountain Plaza + Telescoping Spire!)
    // =========================================================================
    case 'burj_khalifa': {
      const glassFacade = tx('curtainGlass', null, 0.1, 0.46, 1.85, undefined, { emissiveTex: 'glassEmissive', emissiveColor: '#BAE6FD', nightScale: 0.78 });
      const silverFin = bm('#E8EEF5', 0.2, 0.78, 1.55);
      const cyanRibbon = pal.std('#38BDF8', 0.18, 0.3, {
        emissive: '#0EA5E9',
        emissiveIntensity: 0.12,
        nightWindow: true,
        nightScale: 0.85,
      });

      // Sleek white-marble Downtown Dubai plaza with turquoise reflecting fountain pool & animated sprays (strictly inside 0.90 plinth)
      b.box(whiteMat, 0, 0.052, 0, 0.9, 0.024, 0.9, 0, 0, 0, false, true);
      b.cyl(poolCyan, 0, 0.068, 0.13, 0.29, 0.012, 20, 0, 0, 0, false, true);
      addAnimatedFountainSpray(b, -0.13, 0.076, 0.28, 0.024, 0.085);
      addAnimatedFountainSpray(b, 0.13, 0.076, 0.28, 0.024, 0.085);
      for (const [tx, tz] of [[-0.37, -0.37], [0.37, -0.37], [-0.37, 0.37], [0.37, 0.37]]) {
        b.addMiniTree(tx, 0.064, tz, 0.52, 'oak');
      }

      // Central hexagonal spire core rising smoothly to y = 2.86
      b.cyl(glassFacade, 0, 1.38, 0, 0.088, 2.64, 6);
      b.cyl(silverFin, 0, 2.55, 0, 0.056, 0.58, 6);

      // Iconic Y-shaped 3-wing spiraling setbacks (9 staggered heights across 3 wings at 120° intervals)
      const wingAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
      const tiersPerWing = [
        [
          { len: 0.3, w: 0.145, h: 0.55 },
          { len: 0.225, w: 0.125, h: 1.15 },
          { len: 0.155, w: 0.105, h: 1.82 },
          { len: 0.105, w: 0.082, h: 2.38 },
        ],
        [
          { len: 0.3, w: 0.145, h: 0.75 },
          { len: 0.225, w: 0.125, h: 1.38 },
          { len: 0.155, w: 0.105, h: 2.02 },
          { len: 0.105, w: 0.082, h: 2.54 },
        ],
        [
          { len: 0.3, w: 0.145, h: 0.95 },
          { len: 0.225, w: 0.125, h: 1.6 },
          { len: 0.155, w: 0.105, h: 2.2 },
        ],
      ];

      for (let wi = 0; wi < 3; wi++) {
        const ang = wingAngles[wi] + Math.PI / 6;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        for (const seg of tiersPerWing[wi]) {
          const dist = seg.len * 0.5;
          const cx = ca * dist;
          const cz = sa * dist;
          b.box(glassFacade, cx, 0.065 + seg.h * 0.5, cz, seg.len, seg.h, seg.w, -ang);
          const tipX = ca * seg.len;
          const tipZ = sa * seg.len;
          b.cyl(glassFacade, tipX, 0.065 + seg.h * 0.5, tipZ, seg.w * 0.5, seg.h, 10);
          b.cyl(silverFin, tipX, 0.065 + seg.h + 0.012, tipZ, seg.w * 0.51, 0.022, 10);
          b.box(silverFin, cx, 0.065 + seg.h + 0.012, cz, seg.len, 0.022, seg.w * 1.02, -ang);
          b.cyl(cyanRibbon, tipX * 1.04, 0.065 + seg.h * 0.5, tipZ * 1.04, 0.011, seg.h * 0.96, 6);
        }
      }

      // Telescoping stainless-steel pinnacle spire (reaches y = 3.36) + pulsing aviation beacon
      b.cyl(silverFin, 0, 2.95, 0, 0.032, 0.32, 8);
      b.cyl(silverFin, 0, 3.22, 0, 0.014, 0.3, 8);
      b.addAnimated((group, p, animated) => {
        const bMat = p.std('#F43F5E', 0.16, 0.1, { emissive: '#F43F5E', emissiveIntensity: 1.05, beacon: true });
        const tip = makeMesh(UNIT_SPHERE_12, bMat, 0, 3.38, 0, 0.062, 0.062, 0.062, 0, 0, 0, false, false);
        group.add(tip);
        animated.push({ type: 'beacon', mesh: tip });
      });
      break;
    }

    // =========================================================================
    // 37. LAKE PARK (2x2 Grand Central Lake Park: Natural Turquoise Lake, Island Pagoda Pavilion, Twin Cedar Bridges, Rowboats, Willows & Sakura!)
    // =========================================================================
    case 'lake_park': {
      const curbMat = as('#E8DEC8', 0.78);
      const pathMat = pp('#EFE6D4', 0.8);
      const bankSand = tx('sandShore', '#E6D4AC', 0.9);
      const lakeWater = ws('#36CFE0', 0.08, 0.18, 1.6, '#0A6E8C', 0.18, 0.024);
      const lakeDeep = ws('#189EBE', 0.1, 0.2, 1.5, '#095A74', 0.14, 0.024);
      const cedar = pal.std('#9C5D32', 0.74);
      const cedarDark = pal.std('#7A4422', 0.78);
      const tealRoof = cp('#78D4DE', 0.36, 0.32, 1.25);
      const lilyMat = pal.std('#4ADE80', 0.72);
      const lotusMat = pal.std('#FBCFE8', 0.56);
      const flowerCoral = pal.std('#FB7185', 0.62);
      const flowerGold = pal.std('#FBBF24', 0.62);
      const bronzePost = pal.std('#4A3828', 0.45, 0.35);
      const lampGlow = pal.std('#FEF9C3', 0.16, 0.08, {
        emissive: '#FDE047',
        emissiveIntensity: 0.96,
        nightWindow: true,
      });

      // Full 2x2 warm sandstone perimeter curb & walking promenade
      b.box(curbMat, 0, 0.052, 0, 1.9, 0.024, 1.9, 0, 0, 0, false, true);
      b.box(lawn, 0, 0.068, 0, 1.8, 0.018, 1.8, 0, 0, 0, false, true);
      // Walking ring path around the lake (non-overlapping corner joints to prevent coplanar shimmer)
      b.box(pathMat, 0, 0.079, -0.74, 1.59, 0.008, 0.11, 0, 0, 0, false, true);
      b.box(pathMat, 0, 0.079, 0.74, 1.59, 0.008, 0.11, 0, 0, 0, false, true);
      b.box(pathMat, -0.74, 0.079, 0, 0.11, 0.008, 1.37, 0, 0, 0, false, true);
      b.box(pathMat, 0.74, 0.079, 0, 0.11, 0.008, 1.37, 0, 0, 0, false, true);

      // Organic multi-lobed scenic turquoise-emerald lake with sunlit sandy banks & deep core
      const lobes = [
        [-0.24, -0.18, 0.46],
        [0.26, 0.2, 0.44],
        [0.22, -0.22, 0.36],
        [-0.22, 0.24, 0.36],
        [0, 0, 0.48],
      ];
      for (let li = 0; li < lobes.length; li++) {
        const [lx, lz, lr] = lobes[li];
        const yOff = li * 0.0005;
        b.cyl(bankSand, lx, 0.076 + yOff, lz, lr + 0.045, 0.016, 18, 0, 0, 0, false, true);
        b.cyl(lakeWater, lx, 0.084 + yOff, lz, lr, 0.014, 18, 0, 0, 0, false, true);
      }
      b.cyl(lakeDeep, -0.2, 0.086, -0.15, 0.26, 0.012, 16, 0, 0, 0, false, true);
      b.cyl(lakeDeep, 0.24, 0.086, 0.18, 0.25, 0.012, 16, 0, 0, 0, false, true);

      // Floating lily pads & lotus blossoms
      for (const [px, pz, pr] of [
        [-0.08, -0.44, 0.045],
        [0.02, -0.48, 0.036],
        [0.44, 0.14, 0.048],
        [0.5, 0.22, 0.038],
        [-0.14, 0.48, 0.042],
      ]) {
        b.cyl(lilyMat, px, 0.093, pz, pr, 0.006, 8, 0, 0, 0, false, false);
        b.sphere(lotusMat, px + 0.01, 0.102, pz, 0.016, 0.012, 0.016);
      }

      // Central verdant lake island + octagonal timber & teal-tile viewing pavilion
      b.cyl(bankSand, 0, 0.092, 0, 0.31, 0.022, 16, 0, 0, 0, false, true);
      b.cyl(lawn, 0, 0.108, 0, 0.27, 0.024, 16, 0, 0, 0, false, true);
      b.cyl(stoneMat, 0, 0.128, 0, 0.185, 0.032, 8, Math.PI / 8);
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4 + Math.PI / 8;
        b.cyl(cedar, Math.cos(ang) * 0.145, 0.22, Math.sin(ang) * 0.145, 0.014, 0.16, 6);
      }
      // Warm evening lantern glow inside pavilion
      b.cyl(lampGlow, 0, 0.225, 0, 0.068, 0.095, 8, 0, 0, 0, false, false);
      b.cyl(cedarDark, 0, 0.165, 0, 0.155, 0.038, 8, Math.PI / 8);
      b.addGeo(taperedCylGeo(0.03, 0.255, 0.14, 8), tealRoof, 0, 0.365, 0, 1, 1, 1, Math.PI / 8);
      b.cyl(goldMat, 0, 0.448, 0, 0.018, 0.04, 8);
      b.sphere(goldMat, 0, 0.472, 0, 0.024, false);

      // Two graceful arched cedar footbridges connecting island to NW/SW and NE/SE shores
      for (const [bx, bz, rot] of [
        [-0.36, 0.22, -Math.PI / 4],
        [0.36, -0.22, -Math.PI / 4],
      ]) {
        b.addGeo(archVaultGeo(0.24, 0.125, 0.14, 0.018, 12, 0.24, Math.PI - 0.24), cedar, bx, 0.066, bz, 1, 1, 1, rot);
        b.addGeo(archVaultGeo(0.244, 0.162, 0.015, 0.013, 12, 0.24, Math.PI - 0.24), cedarDark, bx + 0.046, 0.072, bz + 0.046, 1, 1, 1, rot);
        b.addGeo(archVaultGeo(0.244, 0.162, 0.015, 0.013, 12, 0.24, Math.PI - 0.24), cedarDark, bx - 0.046, 0.072, bz - 0.046, 1, 1, 1, rot);
      }

      // Timber boat pier + 2 gently bobbing wooden rowboats
      b.box(cedar, -0.52, 0.11, -0.18, 0.22, 0.018, 0.11, 0.35);
      for (const [px, pz] of [[-0.59, -0.22], [-0.46, -0.14], [-0.55, -0.12], [-0.42, -0.21]]) {
        b.cyl(cedarDark, px, 0.092, pz, 0.012, 0.055, 6);
      }
      b.addAnimated((group, p, animated) => {
        const boatMat = p.std('#B46A38', 0.72);
        const trimMat = p.std('#F3E8D2', 0.75);
        for (const [bx, bz, yaw, phase] of [
          [-0.54, -0.05, 0.35, 0],
          [-0.36, -0.25, -0.25, 1.8],
        ]) {
          const wrap = new Group();
          wrap.position.set(bx, 0.104, bz);
          wrap.rotation.y = yaw;
          wrap.add(makeMesh(UNIT_BOX, boatMat, 0, 0, 0, 0.13, 0.028, 0.055, 0, 0, 0, false, false));
          wrap.add(makeMesh(UNIT_BOX, trimMat, 0, 0.014, 0, 0.09, 0.008, 0.036, 0, 0, 0, false, false));
          group.add(wrap);
          animated.push({ type: 'bob', mesh: wrap, baseY: 0.104, amp: 0.007, speed: 1.9, phase });
        }
      });

      // Lush shoreline trees (broadleaf oaks, weeping willows & blush-pink sakura cherry trees)
      const trees = [
        [-0.78, -0.74, 0.92, 'oak'],
        [-0.6, -0.79, 0.78, 'oak'],
        [-0.4, -0.68, 0.88, 'oak'],
        [0.42, -0.72, 0.92, 'cherry'],
        [0.74, -0.42, 0.86, 'oak'],
        [0.78, 0.06, 0.84, 'oak'],
        [0.46, 0.62, 0.94, 'cherry'],
        [0.02, 0.76, 0.92, 'oak'],
        [-0.18, 0.74, 0.76, 'oak'],
        [-0.66, 0.24, 0.88, 'oak'],
        [-0.78, -0.14, 0.82, 'oak'],
        [0.0, -0.78, 0.98, 'oak'],
      ];
      for (const [tx, tz, sc, kind] of trees) {
        b.addMiniTree(tx, 0.078, tz, sc, kind);
      }

      // Flowerbeds, benches, warm lamp posts & strolling park visitors
      for (const [fx, fz, fm] of [
        [-0.56, -0.5, flowerCoral],
        [0.54, -0.5, flowerGold],
        [-0.44, 0.56, flowerGold],
        [0.34, 0.64, flowerCoral],
      ]) {
        b.box(hedge, fx, 0.09, fz, 0.18, 0.024, 0.08, fx * fz > 0 ? Math.PI / 4 : -Math.PI / 4);
        b.box(fm, fx, 0.106, fz, 0.13, 0.016, 0.05, fx * fz > 0 ? Math.PI / 4 : -Math.PI / 4);
      }
      b.addBench(0, 0.084, -0.74, 0, 0.92);
      b.addBench(0.62, 0.084, 0.56, -Math.PI / 4, 0.88);
      b.addBench(-0.66, 0.084, -0.12, Math.PI / 2, 0.88);
      b.addPerson(-0.1, 0.135, 0.06, 0.4, '#0EA5E9', '#1E293B', '#F5CBA7', '#0F172A', 0.82, 'stand');
      b.addPerson(0.32, 0.086, 0.72, -0.8, '#EC4899', '#334155', '#FDE2C4', '#3B2314', 0.8, 'walk');
      b.addPerson(-0.5, 0.086, 0.64, 0.9, '#F59E0B', '#1E293B', '#E8B894', '#0F172A', 0.78, 'walk');
      for (const [lx, lz] of [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68], [-0.28, 0.72], [0.28, 0.72]]) {
        b.cyl(bronzePost, lx, 0.145, lz, 0.01, 0.13, 6);
        b.sphere(lampGlow, lx, 0.218, lz, 0.025, false);
      }
      break;
    }

    // =========================================================================
    // 38. LAKE PALACE (2x2 Lakeside Grand Water Palace: Pearl-White Colonnade, Luminous Sky-Blue Glass Conservatory Dome, Tiered Marble Lake Fountain, Twin Arched Bridges & Boats!)
    // =========================================================================
    case 'lake_palace': {
      const travertine = as('#F3EAD8', 0.7, 0.04, undefined, 0.018);
      const sandstone = as('#DFD0B5', 0.76, 0.04, undefined, 0.02);
      const marbleWhite = st('#FBF9F4', 0.42, 0.08, 0.01, 1.0);
      const roofSand = tx('roofGravel', '#DFCFAF', 0.82);
      const domeGlass = pal.std('#66C7F4', 0.08, 0.38, {
        envMapIntensity: 1.85,
        emissive: '#38BDF8',
        emissiveIntensity: 0.24,
        nightWindow: true,
        nightScale: 0.85,
      });
      const domeRib = bm('#F8FAFC', 0.26, 0.54, 1.4);
      const palaceWater = ws('#3BD4E8', 0.07, 0.2, 1.65, '#0A6E8C', 0.18, 0.022);
      const lampGlow = pal.std('#FEF9C3', 0.14, 0.08, {
        emissive: '#FDE047',
        emissiveIntensity: 0.96,
        nightWindow: true,
      });
      const bronzePost = pal.std('#4A3828', 0.45, 0.38);
      const timber = pal.std('#A6784B', 0.76);

      // Regal 2x2 ivory-sandstone waterfront terrace plinth
      b.box(sandstone, 0, 0.056, 0, 1.9, 0.032, 1.9, 0, 0, 0, false, true);
      b.box(travertine, 0, 0.078, 0, 1.82, 0.016, 1.82, 0, 0, 0, false, true);

      // Grand front & center crystalline reflecting lake basin (+Z front half)
      b.box(marbleWhite, 0, 0.086, 0.3, 1.38, 0.028, 0.98, 0, 0, 0, false, true);
      b.box(palaceWater, 0, 0.095, 0.3, 1.3, 0.018, 0.9, 0, 0, 0, false, true);
      // Marble balustrade wall separating upper palace plaza from reflecting lake
      b.box(marbleWhite, 0, 0.135, -0.17, 1.36, 0.075, 0.045);

      // Central 3-tier white-marble fountain in the lake + animated cascading water jets!
      b.cyl(marbleWhite, 0, 0.125, 0.32, 0.22, 0.052, 20);
      b.cyl(palaceWater, 0, 0.15, 0.32, 0.19, 0.016, 20, 0, 0, 0, false, true);
      b.cyl(marbleWhite, 0, 0.2, 0.32, 0.048, 0.11, 12);
      b.cyl(marbleWhite, 0, 0.22, 0.32, 0.12, 0.024, 16);
      b.cyl(marbleWhite, 0, 0.29, 0.32, 0.068, 0.02, 14);
      addAnimatedFountainSpray(b, 0, 0.305, 0.32, 0.055, 0.24);
      addAnimatedFountainSpray(b, -0.11, 0.165, 0.32, 0.028, 0.11);
      addAnimatedFountainSpray(b, 0.11, 0.165, 0.32, 0.028, 0.11);

      // Twin arched white-stone pedestrian bridges spanning left & right edges of the lake
      for (const bx of [-0.66, 0.66]) {
        b.addGeo(archVaultGeo(0.24, 0.135, 0.15, 0.022, 12, 0.22, Math.PI - 0.22), marbleWhite, bx, 0.078, 0.06, 1, 1, 1, Math.PI / 2);
        b.box(marbleWhite, bx - 0.07, 0.205, 0.06, 0.022, 0.048, 0.44);
        b.box(marbleWhite, bx + 0.07, 0.205, 0.06, 0.022, 0.048, 0.44);
        b.sphere(goldMat, bx, 0.245, -0.14, 0.018, false);
        b.sphere(goldMat, bx, 0.245, 0.26, 0.018, false);
      }

      // Lakeside timber yacht jetty + 2 gently bobbing white leisure boats
      b.box(timber, -0.54, 0.118, 0.48, 0.18, 0.018, 0.09);
      b.addAnimated((group, p, animated) => {
        const hull = p.std('#F8FAFC', 0.36, 0.08);
        const cabin = p.std('#BAE6FD', 0.2, 0.25);
        const deck = p.std('#C28D59', 0.72);
        for (const [bx, bz, yaw, phase] of [
          [-0.44, 0.34, 0.45, 0.2],
          [-0.38, 0.56, -0.35, 2.1],
        ]) {
          const boat = new Group();
          boat.position.set(bx, 0.114, bz);
          boat.rotation.y = yaw;
          boat.add(makeMesh(UNIT_BOX, hull, 0, 0, 0, 0.145, 0.032, 0.065, 0, 0, 0, false, false));
          boat.add(makeMesh(UNIT_BOX, deck, 0, 0.018, 0, 0.11, 0.008, 0.05, 0, 0, 0, false, false));
          boat.add(makeMesh(UNIT_BOX, cabin, -0.015, 0.036, 0, 0.065, 0.028, 0.042, 0, 0, 0, false, false));
          group.add(boat);
          animated.push({ type: 'bob', mesh: boat, baseY: 0.114, amp: 0.008, speed: 1.85, phase });
        }
      });

      // Elevated Upper Palace Terrace & Sweeping Grand Marble Staircase
      b.addContactAo(0, 0.086, -0.46, 1.58, 0.76, 0.3);
      b.box(travertine, 0, 0.145, -0.46, 1.48, 0.12, 0.68);
      for (let st = 0; st < 5; st++) {
        b.box(marbleWhite, 0, 0.095 + st * 0.022, -0.02 - st * 0.04, 0.44, 0.022, 0.052);
      }
      b.box(marbleWhite, -0.24, 0.16, -0.1, 0.035, 0.09, 0.24);
      b.box(marbleWhite, 0.24, 0.16, -0.1, 0.035, 0.09, 0.24);

      // Monumental Curved Central Rotunda + Twin Symmetrical Limestone Wings
      b.cyl(travertine, 0, 0.37, -0.5, 0.38, 0.34, 16);
      b.cyl(warmWin, 0, 0.36, -0.5, 0.388, 0.19, 16, 0, 0, 0, false, false);
      // Perimeter white colonnade pillars around central rotunda
      for (let k = 0; k < 12; k++) {
        const ang = (k * Math.PI * 2) / 12;
        b.cyl(marbleWhite, Math.cos(ang) * 0.4, 0.37, -0.5 + Math.sin(ang) * 0.4, 0.022, 0.34, 8);
      }
      b.cyl(marbleWhite, 0, 0.548, -0.5, 0.43, 0.034, 16);

      // Soaring Luminous Sky-Blue Glass Conservatory Dome + White Structural Ribs + Golden Finial
      b.sphere(domeGlass, 0, 0.56, -0.5, 0.37, 0.36, 0.37);
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4;
        b.cyl(domeRib, Math.cos(ang) * 0.18, 0.72, -0.5 + Math.sin(ang) * 0.18, 0.011, 0.34, 6, 0, Math.sin(ang) * 0.5, -Math.cos(ang) * 0.5);
      }
      b.cyl(goldMat, 0, 0.92, -0.5, 0.095, 0.052, 12);
      b.sphere(goldMat, 0, 0.97, -0.5, 0.072, 0.064, 0.072);
      b.addGeo(taperedCylGeo(0.008, 0.032, 0.16, 10), goldMat, 0, 1.08, -0.5);

      // Twin Symmetrical Palace Wings (Lower Colonnade Hall + Stepped Upper Attic Pavilion)
      for (const side of [-1, 1]) {
        const wx = side * 0.48;
        b.box(travertine, wx, 0.35, -0.44, 0.48, 0.3, 0.44);
        b.box(warmWin, wx, 0.35, -0.215, 0.38, 0.18, 0.016, 0, 0, 0, false, false);
        b.box(warmWin, wx + side * 0.244, 0.35, -0.44, 0.016, 0.18, 0.34, 0, 0, 0, false, false);
        b.box(marbleWhite, wx, 0.508, -0.44, 0.52, 0.028, 0.48);
        // Pilasters along wing front facade
        for (const px of [-0.18, -0.06, 0.06, 0.18]) {
          b.box(marbleWhite, wx + px, 0.35, -0.212, 0.028, 0.29, 0.028);
        }
        // Upper stepped attic pavilion
        b.box(travertine, wx, 0.61, -0.46, 0.36, 0.18, 0.34);
        b.box(coolWin, wx, 0.61, -0.286, 0.28, 0.1, 0.014, 0, 0, 0, false, false);
        b.box(roofSand, wx, 0.708, -0.46, 0.39, 0.024, 0.37);
      }

      // Manicured side garden parterres, emerald trees, gold-topped lamps & visitors
      for (const side of [-1, 1]) {
        const gx = side * 0.77;
        b.box(lawn, gx, 0.092, -0.02, 0.26, 0.018, 0.88, 0, 0, 0, false, true);
        b.box(hedge, gx, 0.118, -0.02, 0.22, 0.038, 0.78);
        b.box(lawn, gx, 0.122, -0.02, 0.14, 0.038, 0.66, 0, 0, 0, false, true);
        b.addMiniTree(gx, 0.096, -0.44, 0.84, 'oak');
        b.addMiniTree(gx, 0.096, 0.32, 0.78, 'oak');
        b.cyl(bronzePost, gx - side * 0.14, 0.158, 0.56, 0.01, 0.135, 6);
        b.sphere(lampGlow, gx - side * 0.14, 0.232, 0.56, 0.026, false);
        b.cyl(bronzePost, side * 0.34, 0.26, -0.17, 0.01, 0.12, 6);
        b.sphere(lampGlow, side * 0.34, 0.33, -0.17, 0.024, false);
      }
      b.addPerson(0.12, 0.21, -0.14, 0.2, '#E11D48', '#1E293B', '#F5CBA7', '#0F172A', 0.82, 'stand');
      b.addPerson(-0.16, 0.21, -0.16, -0.4, '#2563EB', '#334155', '#FDE2C4', '#3B2314', 0.8, 'walk');
      b.addPerson(0.45, 0.092, 0.76, -1.0, '#F59E0B', '#1E293B', '#E8B894', '#0F172A', 0.8, 'walk');
      break;
    }

    // =========================================================================
    // 39. OCEAN RESORT (2x2 Beachfront Coral Lagoon Resort: Mediterranean Villa Pavilion, Golden Sand Cove, Turquoise Lagoon Pool, Over-Water Thatched Bungalows on Stilts, Sailboat & Palms!)
    // =========================================================================
    case 'ocean_resort': {
      const travertine = as('#F2E9D8', 0.72, 0.03, undefined, 0.018);
      const stucco = st('#FAF6EE', 0.64, 0.03, 0.014, 0.82);
      const terraRoof = tx('terracottaRoof', '#DF7346', 0.74, 0.04, 0.72, 0.024);
      const teak = pal.std('#B67B48', 0.76, 0.04);
      const teakDark = pal.std('#845229', 0.8, 0.04);
      const thatch = tx('sandShore', '#D7A55B', 0.9, 0.02, 0.62, 0.028);
      const beachSand = tx('sandShore', '#F3DFB4', 0.92, 0.01, 0.62, 0.02);
      const lagoonWater = ws('#2CD0E6', 0.07, 0.2, 1.65, '#087A9A', 0.2, 0.024);
      const lagoonDeep = ws('#14A8CC', 0.09, 0.22, 1.55, '#075E7B', 0.16, 0.024);
      const umbrellaBlue = pal.std('#0EA5E9', 0.72);
      const umbrellaCoral = pal.std('#F97316', 0.72);
      const umbrellaWhite = st('#FFFDF7', 0.72);
      const lampGlow = pal.std('#FEF3C7', 0.16, 0.06, {
        emissive: '#FBBF24',
        emissiveIntensity: 0.95,
        nightWindow: true,
      });

      // 2x2 Travertine beachfront seawall & warm timber deck plinth
      b.box(travertine, 0, 0.056, 0, 1.9, 0.032, 1.9, 0, 0, 0, false, true);
      b.box(teak, 0, 0.074, -0.34, 1.78, 0.014, 1.08, 0, 0, 0, false, true);

      // Front-half crystal-turquoise coral lagoon + curved golden sandy beach cove
      b.box(lagoonWater, 0.04, 0.072, 0.34, 1.68, 0.016, 1.06, 0, 0, 0, false, true);
      b.cyl(lagoonDeep, 0.1, 0.075, 0.44, 0.5, 0.012, 18, 0, 0, 0, false, true);
      for (const [sx, sz, sr] of [
        [-0.48, 0.16, 0.42],
        [-0.18, 0.02, 0.38],
        [-0.64, 0.42, 0.28],
        [0.34, -0.04, 0.34],
      ]) {
        b.cyl(beachSand, sx, 0.082, sz, sr, 0.018, 16, 0, 0, 0, false, true);
      }

      // L-shaped Sunlit Mediterranean Beachfront Villa Pavilion (back -Z wing + left -X wing + corner tower)
      b.addContactAo(0.0, 0.084, -0.56, 1.64, 0.54, 0.3);
      // Central & right rear wing
      b.box(stucco, 0.08, 0.26, -0.58, 1.24, 0.34, 0.42);
      b.box(warmWin, 0.08, 0.26, -0.365, 1.08, 0.22, 0.016, 0, 0, 0, false, false);
      b.box(travertine, 0.08, 0.24, -0.34, 1.18, 0.028, 0.09); // balcony slab
      b.box(stucco, 0.08, 0.44, -0.58, 1.3, 0.026, 0.48);
      // Twin terracotta hipped roof pavilions on main wing
      b.addGeo(mansardFrustumGeo(0.18, 0.16, 0.46, 0.44, 0.16), terraRoof, -0.32, 0.53, -0.58);
      b.addGeo(mansardFrustumGeo(0.18, 0.16, 0.46, 0.44, 0.16), terraRoof, 0.38, 0.53, -0.58);
      // Corner pavilion linking left & rear wings
      b.box(stucco, -0.58, 0.28, -0.54, 0.44, 0.38, 0.46);
      b.box(warmWin, -0.355, 0.28, -0.54, 0.016, 0.24, 0.32, 0, 0, 0, false, false);
      b.addGeo(mansardFrustumGeo(0.14, 0.14, 0.48, 0.48, 0.18), terraRoof, -0.58, 0.56, -0.54);
      // Left sea-view gallery wing with slatted cream wooden pergolas
      b.box(stucco, -0.62, 0.22, -0.1, 0.34, 0.26, 0.54);
      b.box(warmWin, -0.445, 0.22, -0.1, 0.016, 0.16, 0.4, 0, 0, 0, false, false);
      b.addPergola(-0.62, 0.35, -0.1, 0.36, 0.52, 0.09, '#E5D3B3', 0);
      b.addPergola(0.68, 0.35, -0.34, 0.34, 0.42, 0.09, '#E5D3B3', 0);
      // Grand center resort staircase descending from lobby to sandy lagoon terrace
      for (let step = 0; step < 4; step++) {
        b.box(travertine, 0.02, 0.088 + step * 0.024, -0.26 - step * 0.036, 0.28, 0.024, 0.044);
      }

      // Elevated Teak Pier Jetty + 2 Over-Water Thatched Teak Bungalows on Wooden Stilts!
      b.box(teak, 0.28, 0.125, 0.38, 0.58, 0.022, 0.12, -0.35);
      b.box(teak, 0.52, 0.125, 0.16, 0.12, 0.022, 0.42, 0.15);
      for (const [px, pz] of [
        [0.08, 0.45],
        [0.28, 0.38],
        [0.48, 0.3],
        [0.54, 0.04],
        [0.5, 0.24],
      ]) {
        b.cyl(teakDark, px, 0.085, pz, 0.014, 0.09, 6);
      }
      // Two charming over-water stilt bungalows with warm glowing doors & pyramidal thatched roofs
      for (const [bx, bz, sc] of [
        [0.44, 0.1, 1.0],
        [0.64, 0.38, 0.96],
      ]) {
        for (const sx of [-0.11, 0.11]) {
          for (const sz of [-0.11, 0.11]) {
            b.cyl(teakDark, bx + sx * sc, 0.09, bz + sz * sc, 0.014, 0.09, 6);
          }
        }
        b.box(teak, bx, 0.135, bz, 0.27 * sc, 0.022, 0.27 * sc);
        b.box(stucco, bx, 0.215, bz, 0.19 * sc, 0.14 * sc, 0.19 * sc);
        b.box(warmWin, bx, 0.21, bz + 0.098 * sc, 0.11 * sc, 0.09 * sc, 0.012, 0, 0, 0, false, false);
        b.addGeo(taperedCylGeo(0.022, 0.205 * sc, 0.145 * sc, 4), thatch, bx, 0.345, bz, 1, 1, 1, Math.PI / 4);
        b.sphere(lampGlow, bx - 0.11 * sc, 0.19, bz + 0.11 * sc, 0.02, false);
      }

      // Beach Umbrellas & Sunbeds on the Golden Sand Cove
      for (const [ux, uz, uMat] of [
        [-0.46, 0.2, umbrellaBlue],
        [-0.22, 0.06, umbrellaCoral],
        [0.02, -0.02, umbrellaBlue],
      ]) {
        b.cyl(teakDark, ux, 0.145, uz, 0.009, 0.12, 6);
        b.addGeo(taperedCylGeo(0.012, 0.095, 0.042, 8), uMat, ux, 0.212, uz);
        b.addGeo(taperedCylGeo(0.014, 0.06, 0.028, 8), umbrellaWhite, ux, 0.226, uz);
        // Twin sunbeds beside each umbrella
        b.box(teak, ux + 0.06, 0.098, uz + 0.05, 0.09, 0.016, 0.042, 0.45);
        b.box(umbrellaWhite, ux + 0.06, 0.109, uz + 0.05, 0.075, 0.008, 0.034, 0.45);
      }

      // Animated bobbing white resort sailboat moored beside the pier!
      b.addAnimated((group, p, animated) => {
        const hull = p.std('#F8FAFC', 0.34, 0.08);
        const stripe = p.std('#0284C7', 0.45, 0.08);
        const sail = p.std('#FFFDF7', 0.72, 0.02);
        const mast = p.std('#92400E', 0.65);
        const wrap = new Group();
        wrap.position.set(0.18, 0.102, 0.56);
        wrap.rotation.y = 0.52;
        wrap.add(makeMesh(UNIT_BOX, hull, 0, 0, 0, 0.19, 0.034, 0.075, 0, 0, 0, false, false));
        wrap.add(makeMesh(UNIT_BOX, stripe, 0, 0.006, 0, 0.192, 0.01, 0.077, 0, 0, 0, false, false));
        wrap.add(makeMesh(UNIT_CYL_12, mast, 0.01, 0.115, 0, 0.012, 0.21, 0.012, 0, 0, 0, false, false));
        wrap.add(makeMesh(UNIT_BOX, sail, -0.025, 0.115, 0, 0.085, 0.145, 0.008, 0, 0, 0.14, false, false));
        group.add(wrap);
        animated.push({ type: 'bob', mesh: wrap, baseY: 0.102, amp: 0.009, speed: 1.75, phase: 0.4 });
      });

      // Tropical Palm Grove flanking the beachfront & strolling resort vacationers
      for (const [tx, tz, sc] of [
        [-0.78, -0.68, 1.05],
        [-0.78, 0.18, 0.96],
        [-0.72, 0.46, 0.88],
        [0.74, -0.68, 1.02],
        [0.78, -0.22, 0.94],
        [0.76, 0.08, 0.86],
        [0.02, -0.78, 0.9],
      ]) {
        b.addMiniTree(tx, 0.082, tz, sc, 'palm');
      }
      b.addPerson(-0.34, 0.095, 0.22, 0.6, '#38BDF8', '#F59E0B', '#F5CBA7', '#1E293B', 0.8, 'stand');
      b.addPerson(0.18, 0.142, 0.42, -0.8, '#FB7185', '#F8FAFC', '#FDE2C4', '#3B2314', 0.8, 'walk');
      b.addBollardLamp(-0.18, 0.084, -0.2, 0.95);
      b.addBollardLamp(0.24, 0.084, -0.2, 0.95);
      break;
    }

    // =========================================================================
    // 40. RIVER RESORT (2x2 Scenic Riverfront Eco-Lodge: Cedar & Slate Riverside Pavilion, Stepped Waterfall Koi Pond, Arched Stone-Cedar Bridge, Kayak Dock & Willows!)
    // =========================================================================
    case 'river_resort': {
      const curbStone = as('#E6DEC8', 0.78, 0.03, undefined, 0.018);
      const pathStone = pp('#EDE4D1', 0.8, 0.018);
      const limestone = as('#EFE7D7', 0.74, 0.03, undefined, 0.016);
      const cedar = pal.std('#A86333', 0.76, 0.04);
      const cedarDark = pal.std('#78421F', 0.8, 0.04);
      const slateRoof = ms('#497399', 0.54, 0.16, 0.95, 0.024);
      const riverWater = ws('#28BFA8', 0.08, 0.18, 1.55, '#0A6E6C', 0.18, 0.024);
      const riverDeep = ws('#16948A', 0.1, 0.2, 1.48, '#085252', 0.14, 0.024);
      const lilyMat = pal.std('#4ADE80', 0.74);
      const lampGlow = pal.std('#FEF3C7', 0.15, 0.06, {
        emissive: '#FBBF24',
        emissiveIntensity: 0.96,
        nightWindow: true,
      });
      const bronzePost = pal.std('#3E3228', 0.48, 0.36);

      // 2x2 Limestone riverside embankment plinth & garden lawn terrace
      b.box(curbStone, 0, 0.056, 0, 1.9, 0.032, 1.9, 0, 0, 0, false, true);
      b.box(lawn, 0, 0.074, 0, 1.8, 0.016, 1.8, 0, 0, 0, false, true);

      // Diagonal jade-emerald river cove flowing across front half (+Z) + stepped right-side koi water garden
      b.box(riverWater, -0.06, 0.078, 0.32, 1.38, 0.016, 0.84, 0.14, 0, 0, false, true);
      b.cyl(riverDeep, -0.18, 0.08, 0.4, 0.34, 0.012, 16, 0, 0, 0, false, true);
      // Stepped upper koi pond & cascading waterfall rock ledge (+X, +Z)
      b.box(curbStone, 0.56, 0.115, 0.28, 0.46, 0.065, 0.44);
      b.box(riverWater, 0.56, 0.148, 0.28, 0.38, 0.014, 0.36, 0, 0, 0, false, true);
      addAnimatedFountainSpray(b, 0.34, 0.135, 0.32, 0.035, 0.09);
      for (const [px, pz] of [
        [0.48, 0.22],
        [0.62, 0.32],
        [0.54, 0.36],
      ]) {
        b.cyl(lilyMat, px, 0.157, pz, 0.036, 0.006, 8, 0, 0, 0, false, false);
      }

      // Curved stone promenade paths framing the cove
      b.box(pathStone, 0.0, 0.084, 0.74, 1.56, 0.01, 0.12, 0, 0, 0, false, true);
      b.box(pathStone, 0.68, 0.084, -0.14, 0.14, 0.01, 0.92, 0, 0, 0, false, true);

      // Arched Cedar-and-Stone Footbridge spanning the river cove
      b.addGeo(archVaultGeo(0.28, 0.14, 0.17, 0.02, 14, 0.2, Math.PI - 0.2), curbStone, -0.08, 0.072, 0.3, 1, 1, 1, 0.15);
      b.addGeo(archVaultGeo(0.284, 0.175, 0.018, 0.014, 14, 0.2, Math.PI - 0.2), cedar, -0.08, 0.08, 0.22, 1, 1, 1, 0.15);
      b.addGeo(archVaultGeo(0.284, 0.175, 0.018, 0.014, 14, 0.2, Math.PI - 0.2), cedar, -0.08, 0.08, 0.38, 1, 1, 1, 0.15);

      // Boutique Multi-Tiered Cedar & Limestone Riverside Eco-Lodge (back -Z)
      b.addContactAo(0.0, 0.086, -0.44, 1.24, 0.74, 0.32);
      // Stone plinth & cantilevered cedar riverside viewing deck overhanging water
      b.box(limestone, 0.0, 0.14, -0.46, 1.12, 0.12, 0.62);
      b.box(cedar, -0.08, 0.175, -0.08, 0.78, 0.024, 0.26);
      for (const px of [-0.42, -0.18, 0.06, 0.26]) {
        b.cyl(cedarDark, px, 0.115, 0.02, 0.014, 0.12, 6);
      }
      // Lower lodge hall with warm glowing tea-house windows
      b.box(cedar, 0.0, 0.31, -0.44, 1.0, 0.24, 0.52);
      b.box(warmWin, 0.0, 0.3, -0.176, 0.84, 0.16, 0.016, 0, 0, 0, false, false);
      b.box(warmWin, -0.504, 0.3, -0.44, 0.016, 0.16, 0.36, 0, 0, 0, false, false);
      b.box(warmWin, 0.504, 0.3, -0.44, 0.016, 0.16, 0.36, 0, 0, 0, false, false);
      // Lower eaves & upper tiered blue-slate pitched lodge roof
      b.addGeo(gableRoofGeo(1.16, 0.15, 0.64, 2.6), slateRoof, 0.0, 0.495, -0.44, 1, 1, 1, 0);
      b.box(cedar, 0.0, 0.54, -0.48, 0.62, 0.16, 0.38);
      b.box(warmWin, 0.0, 0.54, -0.286, 0.48, 0.1, 0.014, 0, 0, 0, false, false);
      b.addGeo(gableRoofGeo(0.76, 0.18, 0.48, 2.4), slateRoof, 0.0, 0.705, -0.48, 1, 1, 1, Math.PI / 2);

      // Wooden Kayak & Boat Pier on front-left (-X, +Z) + 2 gently bobbing amber & teal rowboats!
      b.box(cedar, -0.62, 0.115, 0.36, 0.24, 0.02, 0.14, 0.2);
      for (const [px, pz] of [[-0.7, 0.31], [-0.54, 0.34], [-0.68, 0.43], [-0.52, 0.44]]) {
        b.cyl(cedarDark, px, 0.09, pz, 0.012, 0.06, 6);
      }
      b.addAnimated((group, p, animated) => {
        const amber = p.std('#D97706', 0.58);
        const teal = p.std('#0D9488', 0.58);
        const seat = p.std('#F3E8D2', 0.72);
        for (const [bx, bz, yaw, mat, phase] of [
          [-0.46, 0.52, 0.35, amber, 0.1],
          [-0.36, 0.64, 0.22, teal, 1.9],
        ]) {
          const wrap = new Group();
          wrap.position.set(bx, 0.098, bz);
          wrap.rotation.y = yaw;
          wrap.add(makeMesh(UNIT_BOX, mat, 0, 0, 0, 0.16, 0.028, 0.056, 0, 0, 0, false, false));
          wrap.add(makeMesh(UNIT_BOX, seat, 0, 0.015, 0, 0.095, 0.008, 0.036, 0, 0, 0, false, false));
          group.add(wrap);
          animated.push({ type: 'bob', mesh: wrap, baseY: 0.098, amp: 0.007, speed: 1.9, phase });
        }
      });

      // Lush Riverside Willows, Oaks, Bamboo Clusters, Warm Garden Lanterns & Guests
      for (const [tx, tz, sc, kind] of [
        [-0.76, -0.58, 0.96, 'oak'],
        [-0.76, -0.04, 0.92, 'oak'],
        [-0.56, -0.74, 0.86, 'oak'],
        [0.68, -0.64, 0.94, 'oak'],
        [0.78, -0.22, 0.88, 'oak'],
        [0.74, 0.62, 0.84, 'oak'],
        [-0.68, 0.66, 0.78, 'oak'],
        [0.54, -0.78, 0.82, 'cherry'],
      ]) {
        b.addMiniTree(tx, 0.082, tz, sc, kind);
      }
      for (const [lx, lz] of [[-0.44, -0.04], [0.28, -0.04], [-0.52, 0.72], [0.42, 0.72], [0.72, 0.02]]) {
        b.cyl(bronzePost, lx, 0.145, lz, 0.011, 0.125, 6);
        b.sphere(lampGlow, lx, 0.215, lz, 0.025, false);
      }
      b.addBench(0.18, 0.09, 0.74, 0, 0.92);
      b.addPerson(-0.18, 0.19, -0.06, 0.3, '#0EA5E9', '#1E293B', '#F5CBA7', '#0F172A', 0.82, 'stand');
      b.addPerson(0.12, 0.092, 0.72, -0.6, '#F59E0B', '#334155', '#FDE2C4', '#3B2314', 0.8, 'walk');
      break;
    }

    // =========================================================================
    // 41. FOREST RESORT (2x2 Mountain Pine Woodland Onsen Resort: Alpine Cedar Lodge, Flanking A-Frame Chalets, Elevated Treehouse & Plank Bridge, Steaming Onsen Pool, Campfire Hearth & Pine-Autumn Grove!)
    // =========================================================================
    case 'forest_resort': {
      const mossStone = wc('#868978', 0.88, 0.03);
      const riverRock = as('#A39D8E', 0.84, 0.03, undefined, 0.024);
      const cedar = pal.std('#9B5C30', 0.8, 0.04);
      const cedarLight = pal.std('#BE7B44', 0.78, 0.04);
      const cedarDark = pal.std('#683B1D', 0.84, 0.04);
      const forestRoof = ms('#2D5E41', 0.7, 0.08, 0.78, 0.026);
      const onsenWater = ws('#3ED5DF', 0.08, 0.16, 1.55, '#0F8E9B', 0.24, 0.022);
      const emberGlow = pal.std('#FB923C', 0.2, 0.05, {
        emissive: '#F97316',
        emissiveIntensity: 1.3,
        nightWindow: true,
      });
      const lampGlow = pal.std('#FEF08A', 0.15, 0.06, {
        emissive: '#FBBF24',
        emissiveIntensity: 0.96,
        nightWindow: true,
      });

      // 2x2 Mossy river-stone & dark-timber forest sanctuary plinth + stepping-stone paths
      b.box(mossStone, 0, 0.06, 0, 1.9, 0.042, 1.9, 0, 0, 0, false, true);
      b.box(lawn, 0, 0.086, 0, 1.78, 0.018, 1.78, 0, 0, 0, false, true);
      for (const [sx, sz] of [
        [-0.08, 0.12],
        [0.06, 0.24],
        [0.18, 0.36],
        [-0.22, 0.24],
        [-0.36, 0.34],
        [0.0, 0.0],
      ]) {
        b.cyl(riverRock, sx, 0.097, sz, 0.062, 0.01, 8, 0, 0, 0, false, true);
      }

      // Main Alpine Cedar-Log Resort Lodge (back-right center)
      b.addContactAo(0.18, 0.096, -0.34, 0.94, 0.72, 0.34);
      b.box(riverRock, 0.18, 0.135, -0.34, 0.84, 0.08, 0.62);
      b.box(cedar, 0.18, 0.29, -0.36, 0.76, 0.24, 0.5);
      b.box(warmWin, 0.18, 0.28, -0.106, 0.58, 0.15, 0.016, 0, 0, 0, false, false);
      b.box(warmWin, -0.204, 0.28, -0.36, 0.016, 0.14, 0.32, 0, 0, 0, false, false);
      b.box(warmWin, 0.564, 0.28, -0.36, 0.016, 0.14, 0.32, 0, 0, 0, false, false);
      // Steep alpine pine-green shingled gable roof + stone chimney
      b.addGeo(gableRoofGeo(0.88, 0.28, 0.64, 2.5), forestRoof, 0.18, 0.545, -0.36, 1, 1, 1, 0);
      b.box(riverRock, 0.0, 0.54, -0.58, 0.12, 0.38, 0.12);
      b.box(cedarLight, 0.18, 0.14, -0.02, 0.34, 0.03, 0.14); // front porch steps

      // Flanking A-Frame Woodland Chalets (front-right & left)
      for (const [ax, az, rot] of [
        [0.64, 0.04, -Math.PI / 2],
        [-0.48, -0.02, Math.PI / 4],
      ]) {
        b.box(cedar, ax, 0.16, az, 0.28, 0.12, 0.32, rot);
        b.addGeo(gableRoofGeo(0.36, 0.24, 0.38, 2.4), forestRoof, ax, 0.31, az, 1, 1, 1, rot);
        b.box(warmWin, ax, 0.175, az + 0.14, 0.14, 0.09, 0.014, rot, 0, 0, false, false);
      }

      // Elevated Wooden Treehouse Cabin & Plank Walkway Bridge at back-left (-X, -Z)
      for (const [px, pz] of [[-0.58, -0.54], [-0.3, -0.54], [-0.58, -0.3], [-0.3, -0.3]]) {
        b.cyl(cedarDark, px, 0.22, pz, 0.018, 0.26, 6);
      }
      b.box(cedarLight, -0.44, 0.35, -0.42, 0.36, 0.026, 0.34);
      b.box(cedar, -0.44, 0.45, -0.44, 0.26, 0.18, 0.24);
      b.box(warmWin, -0.44, 0.45, -0.316, 0.16, 0.09, 0.012, 0, 0, 0, false, false);
      b.addGeo(gableRoofGeo(0.34, 0.14, 0.32, 2.2), forestRoof, -0.44, 0.61, -0.44);
      // Plank suspension walkway connecting treehouse to upper timber lookout deck
      b.box(cedarLight, -0.68, 0.31, -0.22, 0.12, 0.022, 0.34, 0.55);
      b.cyl(cedarDark, -0.76, 0.19, -0.1, 0.018, 0.2, 6);
      b.box(cedarLight, -0.76, 0.29, -0.1, 0.2, 0.024, 0.2);

      // Natural Boulder-Rimmed Steaming Turquoise Hot-Spring (Onsen) Pool (front-right +X, +Z)
      b.cyl(riverRock, 0.28, 0.11, 0.46, 0.34, 0.044, 14, 0, 0, 0, false, true);
      b.cyl(onsenWater, 0.28, 0.122, 0.46, 0.28, 0.022, 16, 0, 0, 0, false, true);
      for (let k = 0; k < 10; k++) {
        const ang = (k * Math.PI * 2) / 10;
        b.sphere(riverRock, 0.28 + Math.cos(ang) * 0.31, 0.132, 0.46 + Math.sin(ang) * 0.28, 0.058, 0.042, 0.052);
      }
      // Animated soft rising hot-spring steam wisps
      b.addAnimated((group, p, animated) => {
        const steamMat = p.textured('cloudWisp', {
          autoPbr: false,
          roughness: 1,
          metalness: 0,
          transparent: true,
          opacity: 0.46,
          depthWrite: false,
        });
        for (const [ox, oz, baseY, ph] of [
          [0.24, 0.44, 0.18, 0],
          [0.33, 0.5, 0.22, 2.1],
        ]) {
          const puff = makeMesh(UNIT_SPHERE_12, steamMat, ox, baseY, oz, 0.11, 0.08, 0.11, 0, 0, 0, false, false);
          group.add(puff);
          animated.push({ type: 'bob', mesh: puff, baseY, amp: 0.032, speed: 1.35, phase: ph });
        }
      });

      // Cozy Circular Stone Campfire Hearth + Cedar Log Benches (front-left -X, +Z)
      b.cyl(riverRock, -0.34, 0.106, 0.46, 0.11, 0.026, 10);
      b.sphere(emberGlow, -0.34, 0.132, 0.46, 0.058, 0.048, 0.058, false);
      for (const [bx, bz, rot] of [
        [-0.34, 0.27, 0],
        [-0.34, 0.65, 0],
        [-0.53, 0.46, Math.PI / 2],
        [-0.15, 0.46, Math.PI / 2],
      ]) {
        b.box(cedarLight, bx, 0.122, bz, 0.17, 0.042, 0.055, rot);
      }

      // Dense Woodland Grove of Layered Pines (Cypress), Golden Autumn Trees & Oaks!
      for (const [tx, tz, sc, kind] of [
        [-0.74, -0.72, 1.15, 'cypress'],
        [-0.48, -0.78, 1.18, 'cypress'],
        [-0.16, -0.78, 1.12, 'cypress'],
        [0.14, -0.78, 1.05, 'cypress'],
        [0.48, -0.76, 1.14, 'cypress'],
        [0.74, -0.68, 1.1, 'cypress'],
        [0.78, -0.34, 0.96, 'gold'],
        [0.78, 0.34, 1.08, 'cypress'],
        [-0.78, -0.44, 0.94, 'gold'],
        [-0.78, 0.24, 1.04, 'cypress'],
        [-0.72, 0.64, 0.92, 'cypress'],
      ]) {
        b.addMiniTree(tx, 0.095, tz, sc, kind);
      }
      b.addPerson(-0.22, 0.1, 0.34, -0.6, '#EA580C', '#1E293B', '#F5CBA7', '#0F172A', 0.8, 'stand');
      b.addPerson(0.06, 0.1, 0.18, 0.8, '#16A34A', '#334155', '#FDE2C4', '#3B2314', 0.8, 'walk');
      for (const [lx, lz] of [[-0.08, 0.06], [0.46, 0.18], [-0.14, 0.68], [0.62, 0.66]]) {
        b.cyl(cedarDark, lx, 0.15, lz, 0.011, 0.11, 6);
        b.sphere(lampGlow, lx, 0.215, lz, 0.024, false);
      }
      break;
    }

    default:
      return false;
  }
  return true;
}
