// True-3D architectural builders for Services, Leisure, Landmarks & Transit (18 building types / 20 variants)
// Modeled 1-to-1 after assets/buildings-atlas.png with real 3D architectural relief
import { Group, Shape, ExtrudeGeometry } from 'three';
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

let _operaSailCache = new Map();
function getOperaSailGeo(w, h, d) {
  const key = `${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
  if (_operaSailCache.has(key)) return _operaSailCache.get(key);
  const s = new Shape();
  // Graceful curving pointed Opera House ceramic sail profile (base Y=0, crest Y=h)
  s.moveTo(-w * 0.5, 0);
  s.quadraticCurveTo(-w * 0.42, h * 0.68, w * 0.34, h);
  s.quadraticCurveTo(w * 0.52, h * 0.46, w * 0.42, 0);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 });
  g.translate(0, 0, -d / 2);
  g.computeVertexNormals();
  _operaSailCache.set(key, g);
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
    whiteMat,
    creamMat,
    stoneMat,
    concrete,
    steelMat,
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
      const brick = pal.textured('redBrick', { roughness: 0.74 });
      const limestone = pal.std('#F3E8D4', 0.66);
      const bayRed = pal.std('#991B1B', 0.58, 0.15);
      const darkBay = pal.std('#1E293B', 0.85);
      const roofGravel = pal.std('#94A3B8', 0.82);

      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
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
      const cobalt = pal.std('#2458C8', 0.42, 0.22);
      const deepBlue = pal.std('#1A3FA0', 0.46, 0.24);
      const facadeW = pal.std('#F5F7FA', 0.56, 0.05);
      const trimStone = pal.std('#E2E8F0', 0.62, 0.06);
      const winGlass = pal.glass('#24628F', '#BAE6FD', 0.62);

      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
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
      b.addGeo(mansardFrustumGeo(0.68, 0.42, 0.79, 0.53, 0.075), cobalt, 0, 0.515, -0.07);
      b.box(facadeW, 0, 0.606, -0.07, 0.39, 0.026, 0.58);
      b.addGeo(mansardFrustumGeo(0.28, 0.45, 0.38, 0.56, 0.085), deepBlue, 0, 0.618, -0.07);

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
    // 16. HOSPITAL (Atlas Row 3 Col 2: Crisp White & Mint L-Wing + Real Floor Slabs + Twin Red-Cross Helipads + Ambulance!)
    // =========================================================================
    case 'hospital': {
      const clinWhite = pal.std('#F7FBFC', 0.46, 0.08);
      const mint = pal.std('#2FA8A2', 0.42, 0.16);
      const crossRed = pal.std('#E11D48', 0.42, 0.1);
      const crossPad = pal.textured('redCrossPad', { roughness: 0.5 });
      const hospWin = pal.textured('curtainGlass', {
        roughness: 0.18,
        metalness: 0.24,
        emissiveTex: 'glassEmissive',
        emissiveColor: '#FFEFA8',
        nightScale: 0.58,
      });

      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);

      const buildWardBlock = (cx, cz, w, d, floors, floorH = 0.145) => {
        const y0 = 0.06;
        const totH = floors * floorH;
        // Recessed mullioned hospital ward glazing core (individual lit bays at night, never flat bars!)
        b.box(hospWin, cx, y0 + totH * 0.5, cz, w - 0.036, totH - 0.01, d - 0.036);
        // Protruding floor slab spandrels on every ward story
        for (let f = 0; f <= floors; f++) {
          const fy = y0 + f * floorH;
          b.box(clinWhite, cx, fy + 0.026, cz, w + 0.014, 0.05, d + 0.014);
        }
        // Crisp corner pilasters & intermediate vertical window mullions on ALL 4 facades!
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            b.box(clinWhite, cx + sx * (w * 0.5 - 0.018), y0 + totH * 0.5, cz + sz * (d * 0.5 - 0.018), 0.044, totH + 0.03, 0.044);
          }
        }
        const baysX = w > 0.5 ? 3 : 2;
        for (let i = 1; i < baysX; i++) {
          const mx = cx - w * 0.5 + (w * i) / baysX;
          b.box(clinWhite, mx, y0 + totH * 0.5, cz + d * 0.5 - 0.012, 0.022, totH + 0.02, 0.022);
          b.box(clinWhite, mx, y0 + totH * 0.5, cz - d * 0.5 + 0.012, 0.022, totH + 0.02, 0.022);
        }
        for (const mz of [cz - d * 0.16, cz + d * 0.16]) {
          b.box(clinWhite, cx + w * 0.5 - 0.012, y0 + totH * 0.5, mz, 0.022, totH + 0.02, 0.022);
          b.box(clinWhite, cx - w * 0.5 + 0.012, y0 + totH * 0.5, mz, 0.022, totH + 0.02, 0.022);
        }
        b.box(mint, cx, y0 + totH + 0.058, cz, w + 0.024, 0.03, d + 0.024);
        return y0 + totH + 0.072;
      };

      // Stepped L-wing main hospital wards
      const yMain = buildWardBlock(-0.11, -0.15, 0.62, 0.42, 5, 0.145);
      const yWing = buildWardBlock(0.18, 0.11, 0.36, 0.42, 4, 0.145);
      // Mint vertical stairwell core accent + Red Cross emblems on FRONT (+Z), REAR (-Z), AND LEFT (-X) so hospital reads instantly from 360°!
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

      // Rooftop mechanical penthouse + high-visibility Red-Cross helipad on main upper roof + east wing helipad!
      b.box(clinWhite, -0.25, yMain + 0.04, -0.18, 0.2, 0.08, 0.18);
      b.cyl(clinWhite, 0.04, yMain + 0.018, -0.15, 0.135, 0.026, 18);
      b.cyl(crossPad, 0.04, yMain + 0.036, -0.15, 0.118, 0.012, 18);
      b.cyl(clinWhite, 0.18, yWing + 0.018, 0.11, 0.165, 0.03, 18);
      b.cyl(crossPad, 0.18, yWing + 0.038, 0.11, 0.145, 0.012, 18);

      // Ground-floor covered ER ambulance portico + second Red-Cross roof pad!
      b.box(clinWhite, -0.15, 0.15, 0.22, 0.32, 0.18, 0.24);
      b.box(mint, -0.15, 0.245, 0.22, 0.34, 0.022, 0.26);
      b.cyl(crossPad, -0.15, 0.264, 0.22, 0.105, 0.012, 16);
      // ER portico overhang & columns
      b.box(clinWhite, -0.15, 0.19, 0.36, 0.24, 0.026, 0.11);
      b.cyl(clinWhite, -0.25, 0.125, 0.4, 0.013, 0.13, 8);
      b.cyl(clinWhite, -0.05, 0.125, 0.4, 0.013, 0.13, 8);

      // Detailed miniature 3D white ambulance + courtyard oak
      b.addVehicle(-0.08, 0.062, 0.38, 0.0, '#FFFFFF', 'ambulance');
      b.addMiniTree(-0.36, 0.058, 0.33, 0.56, 'oak');
      break;
    }

    // =========================================================================
    // 17. UNIVERSITY (Atlas Row 4 Col 1: Classical Domed Limestone Hall + Curved Modern Glass Library + Quad!)
    // =========================================================================
    case 'university': {
      const stone = pal.textured('ashlarStone', { roughness: 0.66 });
      const libGlass = pal.textured('curtainGlass', { roughness: 0.22, metalness: 0.24, emissiveTex: 'glassEmissive', nightScale: 0.52 });
      const tealDome = pal.std('#34A0A4', 0.42, 0.34);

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
      const boulder = pal.std('#94A3B8', 0.85);
      const lily = pal.std('#38A149', 0.78);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Multi-lobe recessed turquoise koi pond with natural stone edge & lily pads
      b.cyl(stoneMat, -0.11, 0.064, -0.1, 0.22, 0.016, 18, 0, 0, 0, false, true);
      b.cyl(stoneMat, 0.13, 0.064, 0.13, 0.23, 0.016, 18, 0, 0, 0, false, true);
      b.cyl(poolCyan, -0.11, 0.072, -0.1, 0.195, 0.012, 18, 0, 0, 0, false, true);
      b.cyl(poolCyan, 0.13, 0.072, 0.13, 0.205, 0.012, 18, 0, 0, 0, false, true);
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

      // Garden stone lantern + lush billowing pink sakura cherry blossom trees!
      b.cyl(stoneMat, -0.06, 0.11, 0.29, 0.018, 0.08, 6);
      b.box(warmWin, -0.06, 0.16, 0.29, 0.034, 0.034, 0.034);
      b.cone(stoneMat, -0.06, 0.195, 0.29, 0.042, 0.035, true, Math.PI / 4);

      b.addMiniTree(-0.29, 0.058, -0.28, 0.96, 'cherry');
      b.addMiniTree(0.29, 0.058, -0.24, 0.88, 'cherry');
      b.addMiniTree(-0.28, 0.058, 0.26, 0.82, 'cherry');
      b.addMiniTree(0.29, 0.058, 0.3, 0.62, 'oak');
      break;
    }

    // =========================================================================
    // 19. PLAZA (Atlas Row 5 Col 1: Tilted Rotating Rubik's Cube Art Sculpture over Symmetrical Reflecting Pool!)
    // =========================================================================
    case 'plaza': {
      b.box(stoneMat, 0, 0.055, 0, 0.88, 0.028, 0.88, 0, 0, 0, false, true);
      // Symmetrical stepped white stone reflecting basin + 4 walkway bridges
      b.box(whiteMat, 0, 0.075, 0, 0.64, 0.028, 0.64, 0, 0, 0, false, true);
      b.box(poolCyan, 0, 0.088, 0, 0.56, 0.016, 0.56, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.095, 0, 0.14, 0.024, 0.68, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.095, 0, 0.68, 0.024, 0.14, 0, 0, 0, false, true);
      // Sleek tapered pedestal
      b.addGeo(mansardFrustumGeo(0.14, 0.14, 0.22, 0.22, 0.06), whiteMat, 0, 0.095, 0);

      // Iconic tilted rotating Rubik's Cube art sculpture!
      b.addAnimated((group, p, animated) => {
        const rubik = p.textured('rubikFace', { roughness: 0.26, metalness: 0.14 });
        const cubeWrap = new Group();
        cubeWrap.position.set(0, 0.37, 0);
        const cube = makeMesh(UNIT_BOX, rubik, 0, 0, 0, 0.35, 0.35, 0.35, Math.PI / 4, Math.PI / 5, Math.PI / 6);
        cubeWrap.add(cube);
        group.add(cubeWrap);
        animated.push({ type: 'fountain', mesh: cubeWrap });
      });

      // Corner raised planter beds + lush trees
      for (const [tx, tz, kind] of [[-0.36, -0.36, 'oak'], [0.36, 0.36, 'oak'], [0.36, -0.36, 'gold'], [-0.36, 0.36, 'gold']]) {
        b.box(whiteMat, tx, 0.08, tz, 0.14, 0.036, 0.14);
        b.addMiniTree(tx, 0.085, tz, 0.56, kind);
      }
      break;
    }

    // =========================================================================
    // 20. WATER PARK (Atlas Row 5 Col 4: True 3D Helical Spiraling Blue & Orange Waterslides + Lagoon Pools + Palms!)
    // =========================================================================
    case 'water_park': {
      const slideBlue = pal.std('#0284C7', 0.24, 0.2);
      const slideOrange = pal.std('#F59E0B', 0.24, 0.18);
      const deck = pal.std('#EDE5D5', 0.8);
      const timber = pal.std('#9A6B42', 0.78);
      const umbrella = pal.std('#38BDF8', 0.52);

      b.box(deck, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Multi-lobe turquoise resort lagoon pools with raised white pool coping
      for (const [px, pz, pr] of [[-0.12, 0.08, 0.26], [0.16, 0.17, 0.22], [0.08, -0.1, 0.19]]) {
        b.cyl(whiteMat, px, 0.068, pz, pr + 0.022, 0.024, 18, 0, 0, 0, false, true);
        b.cyl(poolCyan, px, 0.078, pz, pr, 0.016, 18, 0, 0, 0, false, true);
      }
      // Central splash fountain + animated spray!
      b.cyl(whiteMat, 0.06, 0.095, 0.22, 0.045, 0.04, 10);
      addAnimatedFountainSpray(b, 0.06, 0.115, 0.22, 0.032, 0.095);

      // Central waterslide launch tower platform + access stairs + steel support columns
      const tx = -0.02, tz = -0.12;
      b.cyl(timber, tx, 0.34, tz, 0.04, 0.56, 10);
      b.cyl(whiteMat, tx, 0.61, tz, 0.105, 0.028, 12);
      b.torus(whiteMat, tx, 0.655, tz, 0.21, 0.21, 0.06, 0, Math.PI / 2, 0);
      // Vertical support posts bracing the spiral chutes
      for (const [sx, sz, sh] of [[-0.19, -0.18, 0.34], [0.15, -0.16, 0.36], [-0.14, 0.04, 0.24], [0.14, 0.02, 0.26]]) {
        b.cyl(steelMat, sx, 0.06 + sh * 0.5, sz, 0.011, sh, 6);
      }

      // TWO TRUE 3D HELICAL SPIRALING WATERSLIDES (TubeGeometry along CatmullRomCurve3)!
      b.addGeo(spiralSlideGeo(0.11, 0.22, 0.61, 0.11, 1.55, 0.036, 0.4, 1), slideBlue, tx, 0, tz);
      b.addGeo(spiralSlideGeo(0.12, 0.23, 0.58, 0.11, 1.45, 0.034, Math.PI + 0.6, -1), slideOrange, tx, 0, tz);

      // White poolside resort cabanas, beach umbrellas & tropical palms!
      for (const [cx, cz] of [[-0.35, -0.08], [0.35, -0.08]]) {
        b.box(whiteMat, cx, 0.11, cz, 0.12, 0.085, 0.12);
        b.addGeo(mansardFrustumGeo(0.01, 0.01, 0.15, 0.15, 0.055), whiteMat, cx, 0.152, cz);
      }
      for (const [ux, uz] of [[-0.31, 0.2], [0.32, 0.18]]) {
        b.cyl(timber, ux, 0.11, uz, 0.008, 0.1, 6);
        b.cone(umbrella, ux, 0.165, uz, 0.065, 0.03, false);
      }
      b.addMiniTree(-0.34, 0.058, 0.34, 0.74, 'palm');
      b.addMiniTree(0.35, 0.058, 0.32, 0.72, 'palm');
      b.addMiniTree(0.34, 0.058, -0.32, 0.66, 'palm');
      break;
    }

    // =========================================================================
    // 21. SPORTS ARENA (Atlas Row 7 Col 5: True HOLLOW Oval Ribbed Arena Bowl + Sunken Sky-Blue Tennis Court!)
    // =========================================================================
    case 'sports_arena': {
      const court = pal.textured('tennisCourt', { roughness: 0.52 });
      const bowlOuter = pal.std('#F3F7FB', 0.46, 0.14);
      const seatTier1 = pal.std('#CBD5E1', 0.72);
      const seatTier2 = pal.std('#94A3B8', 0.74);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Sunken sky-blue tennis court sitting right inside the hollow bowl!
      b.box(court, 0, 0.072, 0, 0.48, 0.016, 0.34, 0, 0, 0, false, true);
      // Tiny white center tennis net
      b.box(whiteMat, 0, 0.095, 0, 0.008, 0.032, 0.28, 0, 0, 0, false, false);

      // True HOLLOW ExtrudeGeometry oval bowl — stepped interior spectator tiers + outer shell!
      b.addGeo(hollowOvalBowlGeo(0.43, 0.36, 0.33, 0.26, 0.24, 30), bowlOuter, 0, 0.06, 0);
      b.addGeo(hollowOvalBowlGeo(0.34, 0.27, 0.28, 0.21, 0.15, 28), seatTier1, 0, 0.06, 0);
      b.addGeo(hollowOvalBowlGeo(0.29, 0.22, 0.24, 0.17, 0.08, 28), seatTier2, 0, 0.06, 0);
      // Crisp overhanging white arena canopy collar rim
      b.addGeo(hollowOvalBowlGeo(0.445, 0.375, 0.31, 0.24, 0.028, 30), whiteMat, 0, 0.295, 0);

      // 20 crisp vertical exterior structural fin ribs hugging the oval outer facade
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI * 2) / 20;
        const rx = Math.cos(a) * 0.432;
        const rz = Math.sin(a) * 0.362;
        b.box(whiteMat, rx, 0.18, rz, 0.018, 0.23, 0.028, -a);
      }
      b.addMiniTree(-0.37, 0.058, 0.36, 0.44, 'oak');
      b.addMiniTree(0.37, 0.058, -0.36, 0.44, 'oak');
      break;
    }

    // =========================================================================
    // 22. STADIUM (Atlas Row 3 Col 3: True HOLLOW Oval Bowl + Sunken Football Pitch + Twin Arched Glass Canopies!)
    // =========================================================================
    case 'stadium': {
      const pitch = pal.textured('stadiumPitch', { roughness: 0.78 });
      const archGlass = pal.std('#4FC3F7', 0.22, 0.24, { transparent: true, opacity: 0.78, doubleSide: true });
      const seatTier = pal.std('#CBD5E1', 0.72);
      const seatBlue = pal.std('#60A5FA', 0.68);
      const floodGlow = pal.std('#FEF08A', 0.2, 0.1, { emissive: '#FEF08A', emissiveIntensity: 0.85, nightWindow: true });

      b.box(stoneMat, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Sunken striped emerald football pitch inside the hollow bowl + tiny white goals!
      b.box(pitch, 0, 0.072, 0, 0.56, 0.016, 0.38, 0, 0, 0, false, true);
      for (const gx of [-0.23, 0.23]) {
        b.box(whiteMat, gx, 0.095, 0, 0.014, 0.032, 0.09, 0, 0, 0, false, false);
      }

      // True HOLLOW ExtrudeGeometry oval stadium bowl with two stepped seating tiers!
      b.addGeo(hollowOvalBowlGeo(0.45, 0.38, 0.35, 0.28, 0.23, 32), whiteMat, 0, 0.06, 0);
      b.addGeo(hollowOvalBowlGeo(0.36, 0.29, 0.3, 0.23, 0.145, 28), seatBlue, 0, 0.06, 0);
      b.addGeo(hollowOvalBowlGeo(0.31, 0.24, 0.26, 0.19, 0.075, 28), seatTier, 0, 0.06, 0);

      // Sweeping twin arched translucent sky-blue glass & white steel roof canopies over both grandstands!
      for (const side of [-1, 1]) {
        // Curved cantilevered blue glass canopy vault along grandstand flank (tilted inward over seating!)
        b.addGeo(archVaultGeo(0.38, 0.22, 0.19, 0.016, 16, 0.32, Math.PI - 0.32), archGlass, 0, 0.22, side * 0.24, 1, 1, 1, Math.PI / 2, -side * 0.36, 0);
        // Sculptural white arched structural spine beam crowning the roof canopy
        b.addGeo(archVaultGeo(0.395, 0.245, 0.032, 0.024, 16, 0.28, Math.PI - 0.28), whiteMat, 0, 0.22, side * 0.265, 1, 1, 1, Math.PI / 2, -side * 0.36, 0);
      }

      // 4 angled corner LED stadium floodlight pylons
      for (const [fx, fz] of [[-0.36, -0.34], [0.36, -0.34], [-0.36, 0.34], [0.36, 0.34]]) {
        b.cyl(steelMat, fx, 0.26, fz, 0.013, 0.38, 6);
        b.box(steelMat, fx, 0.46, fz, 0.075, 0.055, 0.028, Math.atan2(-fx, -fz));
        b.box(floodGlow, fx * 0.96, 0.46, fz * 0.96, 0.065, 0.042, 0.016, Math.atan2(-fx, -fz));
      }
      break;
    }

    // =========================================================================
    // 23. CITY HALL (Lv.1 Teal-Cupola Capitol | Lv.2 Wide Classical Hall | Lv.3 Golden-Domed Palace + Fountain!)
    // =========================================================================
    case 'city_hall': {
      const stone = pal.textured('ashlarStone', { roughness: 0.64 });
      const tealRoof = pal.std('#34A0A4', 0.4, 0.3);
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
        const litGold = pal.std('#EAB848', 0.26, 0.62, { emissive: '#D98E1A', emissiveIntensity: 0.04, nightWindow: true, nightScale: 0.36 });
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
      const roofCyan = pal.std('#5AC8FA', 0.22, 0.22, { transparent: true, opacity: 0.76 });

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
        emissiveTex: 'glassEmissive',
        emissiveColor: '#FFF0B3',
        nightScale: 0.64,
      });
      const crownGlass = pal.glass('#7ADAF7', '#FEF08A', 0.65);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.068, 0, 0.78, 0.036, 0.78, 0, 0, 0, false, true);
      // Grand curved white porte-cochère entrance canopy on columns
      b.addGeo(pillSlabGeo(0.38, 0.22, 0.032), whiteMat, 0, 0.195, 0.28);
      for (const cx of [-0.13, 0.13]) {
        b.cyl(whiteMat, cx, 0.13, 0.34, 0.016, 0.13, 8);
      }
      b.box(warmWin, 0, 0.14, 0.22, 0.24, 0.12, 0.02);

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
      // Recessed glowing sky-lounge glass crown + rooftop terrace parapet & rooftop lounge pool
      b.ellCyl(crownGlass, 0, 1.755, -0.02, (rx - 0.03) * 2, 0.11, (rz - 0.03) * 2, 20);
      b.ellCyl(whiteMat, 0, 1.815, -0.02, (rx - 0.01) * 2, 0.024, (rz - 0.01) * 2, 20);
      b.ellCyl(poolCyan, 0, 1.83, -0.02, 0.28, 0.01, 0.18, 16, 0, false, false);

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
      const towerBlue = pal.std('#3E88D4', 0.32, 0.3);
      const rampBlue = pal.std('#8FD3F4', 0.42, 0.2);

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
      const archGlass = pal.std('#68D3F0', 0.18, 0.22, { transparent: true, opacity: 0.7, doubleSide: true });
      const asphalt = pal.std('#475569', 0.84);
      const curb = pal.std('#FACC15', 0.65);

      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.box(asphalt, 0, 0.066, 0.02, 0.82, 0.012, 0.44, 0, 0, 0, false, true);
      b.box(curb, 0, 0.072, -0.21, 0.8, 0.014, 0.024, 0, 0, 0, false, true);
      // Passenger waiting bench & digital route totem
      b.box(steelMat, -0.1, 0.1, -0.28, 0.24, 0.028, 0.065);
      b.cyl(steelMat, 0.34, 0.19, -0.27, 0.012, 0.26, 6);
      b.box(pal.std('#0284C7', 0.35), 0.34, 0.28, -0.27, 0.075, 0.095, 0.024);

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
      const granite = pal.std('#E5E9F0', 0.72, 0.04);
      const yPierMat = pal.std('#D6CFC2', 0.74, 0.05);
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

      // 2) Ground glazed ticket atrium concourse with crisp white mullions
      b.box(curtainGlass, -0.06, 0.195, -0.02, 0.46, 0.24, 0.42);
      b.box(whiteMat, -0.06, 0.32, -0.02, 0.49, 0.022, 0.45);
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
      const granite = pal.std('#E5E9F0', 0.72, 0.04);
      const darkTrack = pal.std('#475569', 0.84, 0.12);
      const railSilver = pal.std('#CBD5E1', 0.35, 0.58);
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
      const ironMat = pal.std('#8F6A47', 0.44, 0.52, {
        emissive: '#D97706',
        emissiveIntensity: 0.02,
        nightWindow: true,
        nightScale: 0.28,
      });
      const darkIron = pal.std('#5C4330', 0.52, 0.48, {
        emissive: '#B45309',
        emissiveIntensity: 0.01,
        nightWindow: true,
        nightScale: 0.16,
      });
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
      const tokyoRed = pal.std('#EE3E2B', 0.36, 0.36);
      const tokyoWhite = pal.std('#F8FAFC', 0.38, 0.24);
      const redGlow = pal.std('#FB923C', 0.22, 0.18, {
        emissive: '#F97316',
        emissiveIntensity: 0.08,
        nightWindow: true,
        nightScale: 0.65,
      });

      // Light-granite Shiba Park plaza & FootTown 2-story visitor pavilion
      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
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
    // 33. BIG BEN (London: Neo-Gothic Elizabeth Tower + 4 Illuminated Clock Faces + Parliament Wing!)
    // =========================================================================
    case 'big_ben': {
      const limestone = pal.std('#E5C585', 0.68, 0.06);
      const sandDark = pal.std('#B99252', 0.72, 0.08);
      const slateMat = pal.std('#354152', 0.54, 0.24);
      const clockGlow = pal.std('#FEFCE8', 0.2, 0.1, {
        emissive: '#FDE047',
        emissiveIntensity: 0.16,
        nightWindow: true,
        nightScale: 0.78,
      });
      const handMat = pal.std('#1E293B', 0.4, 0.3);

      // Westminster riverside stone & lawn terrace
      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.box(stoneMat, 0, 0.068, 0, 0.82, 0.022, 0.78, 0, 0, 0, false, true);

      // Attached Palace of Westminster Neo-Gothic wing (-X side)
      b.box(limestone, -0.22, 0.29, 0.02, 0.38, 0.42, 0.46);
      b.box(warmWin, -0.22, 0.3, 0.02, 0.39, 0.24, 0.36);
      b.addGeo(gableRoofGeo(0.4, 0.16, 0.48), slateMat, -0.22, 0.5, 0.02);
      for (const [px, pz] of [[-0.4, -0.19], [-0.4, 0.23]]) {
        b.cyl(sandDark, px, 0.42, pz, 0.022, 0.68, 6);
        b.cone(goldMat, px, 0.8, pz, 0.026, 0.09, true);
      }

      // Main square Elizabeth Tower Gothic shaft (+X center-right)
      const tx = 0.12;
      b.box(limestone, tx, 0.72, 0, 0.32, 1.3, 0.32);
      for (const ox of [-0.155, -0.06, 0.06, 0.155]) {
        b.box(sandDark, tx + ox, 0.72, 0.162, 0.022, 1.28, 0.018);
        b.box(sandDark, tx + ox, 0.72, -0.162, 0.022, 1.28, 0.018);
      }
      for (const oz of [-0.155, -0.06, 0.06, 0.155]) {
        b.box(sandDark, tx + 0.162, 0.72, oz, 0.018, 1.28, 0.022);
        b.box(sandDark, tx - 0.162, 0.72, oz, 0.018, 1.28, 0.022);
      }

      // Cantilevered gilded Clock Stage housing 4 luminous circular clock dials
      b.box(sandDark, tx, 1.385, 0, 0.37, 0.04, 0.37);
      b.box(limestone, tx, 1.56, 0, 0.35, 0.31, 0.35);
      b.box(goldMat, tx, 1.725, 0, 0.38, 0.032, 0.38);

      for (const side of [-1, 1]) {
        b.cyl(goldMat, tx, 1.56, side * 0.18, 0.112, 0.016, 16, 0, Math.PI / 2);
        b.cyl(clockGlow, tx, 1.56, side * 0.185, 0.095, 0.012, 16, 0, Math.PI / 2);
        b.box(handMat, tx, 1.59, side * 0.193, 0.012, 0.068, 0.008);
        b.box(handMat, tx + side * 0.025, 1.56, side * 0.193, 0.052, 0.012, 0.008);

        b.cyl(goldMat, tx + side * 0.18, 1.56, 0, 0.112, 0.016, 16, 0, 0, Math.PI / 2);
        b.cyl(clockGlow, tx + side * 0.185, 1.56, 0, 0.095, 0.012, 16, 0, 0, Math.PI / 2);
        b.box(handMat, tx + side * 0.193, 1.59, 0, 0.008, 0.068, 0.012);
        b.box(handMat, tx + side * 0.193, 1.56, side * 0.025, 0.008, 0.012, 0.052);
      }

      // Open arched belfry lantern, steep charcoal-slate pyramidal roof spire & golden crown finial
      b.box(clockGlow, tx, 1.815, 0, 0.22, 0.15, 0.22);
      for (const [cx, cz] of [[-0.125, -0.125], [0.125, -0.125], [0.125, 0.125], [-0.125, 0.125]]) {
        b.box(sandDark, tx + cx, 1.82, cz, 0.04, 0.17, 0.04);
      }
      b.cone(slateMat, tx, 2.08, 0, 0.22, 0.36, true, Math.PI / 4);
      b.cyl(goldMat, tx, 2.31, 0, 0.014, 0.12, 8);
      b.sphere(goldMat, tx, 2.37, 0, 0.042, 0.042, 0.042);
      break;
    }

    // =========================================================================
    // 34. SYDNEY OPERA HOUSE (Sydney: Sculptural Curving White Ceramic Sail Shells + Harbor Sandstone Podium!)
    // =========================================================================
    case 'opera_house': {
      const podiumMat = pal.std('#DFC7A0', 0.72, 0.04);
      const podiumDark = pal.std('#C2A67C', 0.76, 0.04);
      const ceramicWhite = pal.std('#F8FAFC', 0.24, 0.14, {
        emissive: '#FEF3C7',
        emissiveIntensity: 0.02,
        nightWindow: true,
        nightScale: 0.24,
      });
      const ceramicIvory = pal.std('#DCE4EE', 0.32, 0.12, {
        emissive: '#FDE68A',
        emissiveIntensity: 0.015,
        nightWindow: true,
        nightScale: 0.18,
      });
      const bronzeGlass = pal.glass('#8B5E34', '#FBBF24', 0.92);

      // Harbor turquoise water perimeter & monumental terraced Bennelong sandstone podium
      b.box(poolCyan, 0, 0.052, 0, 0.9, 0.02, 0.9, 0, 0, 0, false, true);
      b.box(podiumDark, 0, 0.095, -0.02, 0.84, 0.075, 0.78, 0, 0, 0, true, true);
      b.box(podiumMat, 0, 0.155, -0.05, 0.76, 0.055, 0.68, 0, 0, 0, true, true);
      for (let st = 0; st < 4; st++) {
        b.box(podiumMat, 0, 0.075 + st * 0.024, 0.39 - st * 0.03, 0.56, 0.024, 0.036, 0, 0, 0, false, true);
      }

      // Cluster A: Grand Concert Hall (left wing, crisp separated overlapping white ceramic sail shells)
      const clusterA = [
        { x: -0.19, z: -0.22, w: 0.3, h: 0.58, d: 0.18, ry: 0.12, mat: ceramicWhite },
        { x: -0.15, z: -0.03, w: 0.28, h: 0.46, d: 0.17, ry: 0.12, mat: ceramicIvory },
        { x: -0.12, z: 0.15, w: 0.24, h: 0.34, d: 0.16, ry: 0.12, mat: ceramicWhite },
        { x: -0.21, z: -0.31, w: 0.2, h: 0.32, d: 0.14, ry: Math.PI + 0.12, mat: ceramicIvory },
      ];
      for (const sh of clusterA) {
        b.addGeo(getOperaSailGeo(sh.w, sh.h, sh.d), sh.mat, sh.x, 0.18, sh.z, 1, 1, 1, sh.ry);
      }
      // Illuminated warm bronze theatre curtain walls proud of open vaulted sail mouths
      b.box(bronzeGlass, -0.055, 0.34, -0.22, 0.055, 0.28, 0.15, 0.12);
      b.box(bronzeGlass, -0.025, 0.3, -0.03, 0.055, 0.22, 0.14, 0.12);
      b.box(bronzeGlass, -0.01, 0.26, 0.15, 0.055, 0.16, 0.13, 0.12);
      b.box(bronzeGlass, -0.12, 0.25, 0.24, 0.15, 0.13, 0.035, 0.12);

      // Cluster B: Joan Sutherland Theatre (right wing, separated curving sail shells)
      const clusterB = [
        { x: 0.18, z: -0.16, w: 0.27, h: 0.48, d: 0.17, ry: -0.14, mat: ceramicWhite },
        { x: 0.2, z: 0.03, w: 0.24, h: 0.37, d: 0.16, ry: -0.14, mat: ceramicIvory },
        { x: 0.15, z: -0.28, w: 0.19, h: 0.29, d: 0.14, ry: Math.PI - 0.14, mat: ceramicWhite },
      ];
      for (const sh of clusterB) {
        b.addGeo(getOperaSailGeo(sh.w, sh.h, sh.d), sh.mat, sh.x, 0.18, sh.z, 1, 1, 1, sh.ry);
      }
      b.box(bronzeGlass, 0.3, 0.31, -0.16, 0.05, 0.23, 0.14, -0.14);
      b.box(bronzeGlass, 0.31, 0.27, 0.03, 0.05, 0.17, 0.13, -0.14);
      b.box(bronzeGlass, 0.2, 0.24, 0.13, 0.14, 0.12, 0.035, -0.14);

      // Cluster C: Bennelong Pavilion front mini sail shell with warm amber foyer glass
      b.addGeo(getOperaSailGeo(0.18, 0.23, 0.13), ceramicWhite, 0.21, 0.18, 0.24, 1, 1, 1, -0.35);
      b.box(bronzeGlass, 0.29, 0.23, 0.27, 0.045, 0.095, 0.1, -0.35);
      break;
    }

    // =========================================================================
    // 35. STATUE OF LIBERTY (New York: Star Fort Wood Bastion + Classical Granite Pedestal + Copper Lady & Glowing Torch!)
    // =========================================================================
    case 'statue_liberty': {
      const patina = pal.std('#52B69A', 0.42, 0.34);
      const patinaLight = pal.std('#76C8B1', 0.38, 0.32);
      const granite = pal.std('#D6CEBF', 0.72, 0.06);
      const graniteDark = pal.std('#B3AA9B', 0.76, 0.06);

      // Emerald Liberty Island park plinth & trees
      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      for (const [tx, tz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) {
        b.addMiniTree(tx, 0.062, tz, 0.56, 'oak');
      }

      // Star-shaped Fort Wood stone bastion (3 rotated overlapping masonry stars)
      for (let k = 0; k < 3; k++) {
        b.box(graniteDark, 0, 0.125, 0, 0.58, 0.13, 0.58, (k * Math.PI) / 6);
      }
      b.box(granite, 0, 0.215, 0, 0.48, 0.06, 0.48, Math.PI / 4);

      // Tiered classical granite pedestal with recessed colonnade arches
      b.box(granite, 0, 0.42, 0, 0.34, 0.38, 0.34);
      b.box(graniteDark, 0, 0.52, 0, 0.356, 0.065, 0.356);
      b.box(granite, 0, 0.68, 0, 0.28, 0.16, 0.28);
      b.box(graniteDark, 0, 0.775, 0, 0.31, 0.036, 0.31);
      b.box(warmWin, 0, 0.68, 0, 0.292, 0.065, 0.22);
      b.box(warmWin, 0, 0.68, 0, 0.22, 0.065, 0.292);

      // Oxidized verdigris copper Lady Liberty sculpture (taperedCylGeo takes rTop first, rBot second, centered at Y=0)
      b.addGeo(taperedCylGeo(0.076, 0.118, 0.5, 12), patina, 0, 1.04, 0); // solid draped skirt y=0.79..1.29
      b.addGeo(taperedCylGeo(0.064, 0.082, 0.29, 10), patinaLight, 0.005, 1.41, 0.005); // upper bodice & sash y=1.265..1.555
      b.sphere(patina, 0, 1.545, 0, 0.16, 0.1, 0.12);
      b.cyl(patina, 0, 1.605, 0, 0.036, 0.07, 8); // neck seamlessly connecting shoulders to head
      b.box(patinaLight, -0.095, 1.46, 0.045, 0.07, 0.14, 0.035, 0.25, 0, 0.18);
      b.sphere(patinaLight, 0, 1.665, 0, 0.115, 0.125, 0.115);
      b.cyl(patina, 0, 1.71, 0, 0.062, 0.025, 10);
      for (let i = 0; i < 7; i++) {
        const a = -0.95 + (i / 6) * 1.9;
        b.strut(patinaLight, [Math.sin(a) * 0.045, 1.715, 0.02], [Math.sin(a) * 0.125, 1.815, 0.03], 0.008);
      }
      b.strut(patina, [0.068, 1.56, 0.01], [0.108, 1.96, 0.02], 0.024);
      b.cyl(goldMat, 0.112, 2.02, 0.02, 0.038, 0.08, 10);
      b.cyl(goldMat, 0.112, 2.065, 0.02, 0.052, 0.022, 10);

      // Animated flickering golden freedom torch flame
      b.addAnimated((group, p, animated) => {
        const flameMat = p.std('#FDE047', 0.14, 0.1, { emissive: '#F59E0B', emissiveIntensity: 1.05, beacon: true });
        const flame = makeMesh(UNIT_CONE_4, flameMat, 0.112, 2.135, 0.02, 0.072, 0.13, 0.072, 0, 0, 0, false, false);
        group.add(flame);
        animated.push({ type: 'beacon', mesh: flame });
      });
      break;
    }

    // =========================================================================
    // 36. BURJ KHALIFA (Dubai: Y-Shaped 3-Wing Spiraling Setback Supertall + Fountain Plaza + Telescoping Spire!)
    // =========================================================================
    case 'burj_khalifa': {
      const glassFacade = pal.textured('curtainGlass', {
        roughness: 0.14,
        metalness: 0.36,
        emissiveTex: 'glassEmissive',
        emissiveColor: '#BAE6FD',
        nightScale: 0.78,
      });
      const silverFin = pal.std('#E2E8F0', 0.24, 0.68);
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

    default:
      return false;
  }
  return true;
}
