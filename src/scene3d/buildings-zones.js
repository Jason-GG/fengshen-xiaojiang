// True-3D architectural builders for Zones & Utilities (12 building types / 20 variants)
// Modeled 1-to-1 after assets/buildings-atlas.png with real 3D architectural relief
import { Group, Sprite, SpriteMaterial, Color } from 'three';
import {
  UNIT_BOX,
  UNIT_CYL_6,
  UNIT_CYL_8,
  UNIT_CYL_12,
  UNIT_SPHERE_12,
  UNIT_TORUS,
  gableRoofGeo,
  mansardFrustumGeo,
  sawtoothBayGeo,
  sailTowerGeo,
  pillSlabGeo,
  ellipsoidTankGeo,
  taperedCylGeo,
  saggingCableGeo,
  makeMesh,
} from './primitives.js';

// Shared helper: builds a single luxury terraced floor of residential Lv.3 with real 3D slab,
// teak underside soffits, interior-textured glazing, vertical privacy louvers, glass-clamp posts & balcony planters
function addRes3Tier(b, mats, cx, y0, cz, w, d, floors, floorH = 0.135) {
  const { cream, slabEdge, warmWin, balcGlass, railWhite, darkFrame, soffitWood, louverMat, clampMat, flowerCol } = mats;
  const totalH = floors * floorH;
  const colW = 0.036;
  const inset = 0.048;

  // Inner recessed glazed apartment core with interior curtains/blinds & warm night windows
  b.box(warmWin, cx, y0 + totalH * 0.5, cz, w - inset * 2.1, totalH - 0.01, d - inset * 2.1);

  // Structural corner columns & mid-wall mullions
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box(cream, cx + sx * (w * 0.5 - colW * 0.5), y0 + totalH * 0.5, cz + sz * (d * 0.5 - colW * 0.5), colW, totalH, colW);
    }
  }
  // Intermediate vertical mullions + architectural privacy louver screens on front/back & left/right faces
  const baysX = w > 0.55 ? 2 : 1;
  for (let i = 1; i <= baysX; i++) {
    const ox = -w * 0.5 + (w * i) / (baysX + 1);
    b.box(cream, cx + ox, y0 + totalH * 0.5, cz + d * 0.5 - inset * 0.9, 0.022, totalH, 0.026);
    b.box(cream, cx + ox, y0 + totalH * 0.5, cz - d * 0.5 + inset * 0.9, 0.022, totalH, 0.026);
    // Vertical cedar/bronze balcony privacy screen divider projecting onto terrace
    b.box(louverMat, cx + ox, y0 + totalH * 0.5, cz + d * 0.5 - 0.014, 0.012, totalH - 0.02, 0.048);
    b.box(louverMat, cx + ox, y0 + totalH * 0.5, cz - d * 0.5 + 0.014, 0.012, totalH - 0.02, 0.048);
  }
  const baysZ = d > 0.55 ? 2 : 1;
  for (let i = 1; i <= baysZ; i++) {
    const oz = -d * 0.5 + (d * i) / (baysZ + 1);
    b.box(cream, cx + w * 0.5 - inset * 0.9, y0 + totalH * 0.5, cz + oz, 0.026, totalH, 0.022);
    b.box(cream, cx - w * 0.5 + inset * 0.9, y0 + totalH * 0.5, cz + oz, 0.026, totalH, 0.022);
    b.box(louverMat, cx + w * 0.5 - 0.014, y0 + totalH * 0.5, cz + oz, 0.048, totalH - 0.02, 0.012);
    b.box(louverMat, cx - w * 0.5 + 0.014, y0 + totalH * 0.5, cz + oz, 0.048, totalH - 0.02, 0.012);
  }

  // Individual wrap-around floor slabs + warm teak soffits + 3D sky-blue glass balustrades + clamp posts + planters
  const balcH = floorH * 0.44;
  for (let f = 0; f < floors; f++) {
    const fy = y0 + f * floorH;
    // Protruding cream wrap-around floor slab overhang + warm teak ceiling soffit underneath
    b.box(slabEdge, cx, fy + 0.015, cz, w + 0.032, 0.024, d + 0.032);
    b.box(soffitWood, cx, fy + 0.002, cz, w + 0.016, 0.008, d + 0.016, 0, 0, 0, false, false);
    // Thin dark anodized sliding-door head track
    b.box(darkFrame, cx, fy + floorH - 0.01, cz, w - inset * 1.8, 0.014, d - inset * 1.8, 0, 0, 0, false, false);

    // 3D translucent sky-blue balcony glass panels on all 4 sides
    const by = fy + 0.028 + balcH * 0.5;
    const ry = fy + 0.028 + balcH + 0.006;
    const bw = w - 0.02;
    const bd = d - 0.02;
    b.box(balcGlass, cx, by, cz + d * 0.5 + 0.005, bw, balcH, 0.01, 0, 0, 0, false, false);
    b.box(balcGlass, cx, by, cz - d * 0.5 - 0.005, bw, balcH, 0.01, 0, 0, 0, false, false);
    b.box(balcGlass, cx + w * 0.5 + 0.005, by, cz, 0.01, balcH, bd, 0, 0, 0, false, false);
    b.box(balcGlass, cx - w * 0.5 - 0.005, by, cz, 0.01, balcH, bd, 0, 0, 0, false, false);

    // Metallic glass-clamp stanchion posts along balcony corners & mid-spans
    for (const px of [-w * 0.44, 0, w * 0.44]) {
      b.box(clampMat, cx + px, by, cz + d * 0.5 + 0.008, 0.01, balcH + 0.008, 0.012, 0, 0, 0, false, false);
      b.box(clampMat, cx + px, by, cz - d * 0.5 - 0.008, 0.01, balcH + 0.008, 0.012, 0, 0, 0, false, false);
    }
    for (const pz of [-d * 0.44, 0, d * 0.44]) {
      b.box(clampMat, cx + w * 0.5 + 0.008, by, cz + pz, 0.012, balcH + 0.008, 0.01, 0, 0, 0, false, false);
      b.box(clampMat, cx - w * 0.5 - 0.008, by, cz + pz, 0.012, balcH + 0.008, 0.01, 0, 0, 0, false, false);
    }

    // Crisp top balcony handrail
    b.box(railWhite, cx, ry, cz + d * 0.5 + 0.006, w + 0.022, 0.012, 0.016, 0, 0, 0, false, false);
    b.box(railWhite, cx, ry, cz - d * 0.5 - 0.006, w + 0.022, 0.012, 0.016, 0, 0, 0, false, false);
    b.box(railWhite, cx + w * 0.5 + 0.006, ry, cz, 0.016, 0.012, d + 0.022, 0, 0, 0, false, false);
    b.box(railWhite, cx - w * 0.5 - 0.006, ry, cz, 0.016, 0.012, d + 0.022, 0, 0, 0, false, false);

    // Flowering balcony planter boxes on alternating sunlit front/east ledges
    if (f % 2 === 0 && w >= 0.48) {
      b.addPlanterBox(cx + (f === 0 ? -w * 0.24 : w * 0.22), fy + 0.026, cz + d * 0.5 - 0.02, 0.11, 0.032, 0.024, flowerCol);
    } else if (f % 2 === 1 && d >= 0.46) {
      b.addPlanterBox(cx + w * 0.5 - 0.02, fy + 0.026, cz + d * 0.18, 0.1, 0.032, 0.024, flowerCol, Math.PI / 2);
    }
  }

  // Top roof cornice slab + teak fascia reveal
  const topY = y0 + totalH;
  b.box(slabEdge, cx, topY + 0.016, cz, w + 0.036, 0.032, d + 0.036);
  return topY + 0.032;
}

export function buildZoneOrUtility(b, pal, id, lv, cleanTech, variant, shared) {
  const {
    tx, st, as, bm, wc, ms,
    whiteMat,
    creamMat,
    stoneMat,
    paverMat,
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
    // 1. RESIDENTIAL (Lv.1 Twin Cottages | Lv.2 Haussmann Mansion | Lv.3 Stepped Ivory Terrace Tower)
    // =========================================================================
    case 'residential': {
      if (lv === 1) {
        // Atlas Row 6 Col 5: Twin gabled terracotta cottages + picket fence + driveway + 3D red car + oaks
        const wall = st(variant % 2 === 0 ? '#F9F0DF' : '#F4E6CC', 0.74);
        const roof = tx('terracottaRoof', null, 0.72);
        const trim = pal.std('#F9F7F2', 0.56);
        const shutter = pal.std('#3E7B5A', 0.72);
        const door = pal.std('#8B4A2B', 0.76);
        const brick = tx('redBrick', null, 0.8);
        const drive = tx('sidewalkConcrete', '#CED4DC', 0.86);

        b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
        // Stone driveway & garden walkways
        b.box(drive, -0.18, 0.064, 0.25, 0.22, 0.008, 0.34, 0, 0, 0, false, true);
        b.box(stoneMat, 0.16, 0.064, 0.33, 0.08, 0.008, 0.18, 0, 0, 0, false, true);

        // Posted white picket fence along perimeter (gap for driveway)
        b.addPicketFence(trim, -0.43, 0.43, -0.3, 0.43, 0.06, 0.052, 0.055);
        b.addPicketFence(trim, -0.05, 0.43, 0.43, 0.43, 0.06, 0.052, 0.055);
        b.addPicketFence(trim, -0.43, -0.43, -0.43, 0.43, 0.06, 0.052, 0.06);
        b.addPicketFence(trim, 0.43, -0.43, 0.43, 0.43, 0.06, 0.052, 0.06);

        const buildCottage = (cx, cz, cw, ch, cd, ry = 0) => {
          const cos = Math.cos(ry), sin = Math.sin(ry);
          const wp = (lx, ly, lz) => [cx + lx * cos + lz * sin, 0.06 + ly, cz - lx * sin + lz * cos];
          // Base foundation & main walls
          b.addContactAo(cx, 0.061, cz, cw + 0.09, cd + 0.09, 0.3, ry);
          b.box(stoneMat, cx, 0.075, cz, cw + 0.015, 0.03, cd + 0.015, ry);
          b.box(wall, cx, 0.09 + ch * 0.5, cz, cw, ch, cd, ry);
          // True ExtrudeGeometry pitched gable roof with eaves overhang
          b.addGeo(gableRoofGeo(cw + 0.055, ch * 0.72, cd + 0.065), roof, cx, 0.09 + ch - 0.005, cz, 1, 1, 1, ry);
          // Ridge beam cap
          b.box(trim, cx, 0.09 + ch + ch * 0.71, cz, cw + 0.05, 0.016, 0.022, ry);
          // Brick chimney with cap
          const [chx, chy, chz] = wp(cw * 0.25, ch + 0.09, -cd * 0.16);
          b.box(brick, chx, chy, chz, 0.048, 0.13, 0.048, ry);
          b.box(stoneMat, chx, chy + 0.068, chz, 0.058, 0.014, 0.058, ry);
          // Front door + mini porch overhang
          const [dx, dy, dz] = wp(-cw * 0.16, 0.03 + 0.055, cd * 0.5 + 0.006);
          b.box(door, dx, dy, dz, 0.058, 0.105, 0.012, ry);
          const [px, py, pz] = wp(-cw * 0.16, 0.03 + 0.115, cd * 0.5 + 0.026);
          b.box(roof, px, py, pz, 0.09, 0.016, 0.052, ry, 0.25, 0);
          // Recessed front window + white frame + green shutters
          const [wx, wy, wz] = wp(cw * 0.18, 0.03 + ch * 0.52, cd * 0.5 + 0.004);
          b.box(trim, wx, wy, wz, 0.082, 0.072, 0.014, ry);
          b.box(warmWin, wx, wy, wz + 0.004 * cos, 0.064, 0.054, 0.01, ry);
          const [slx, sly, slz] = wp(cw * 0.18 - 0.048, 0.03 + ch * 0.52, cd * 0.5 + 0.007);
          const [srx, sry, srz] = wp(cw * 0.18 + 0.048, 0.03 + ch * 0.52, cd * 0.5 + 0.007);
          b.box(shutter, slx, sly, slz, 0.018, 0.066, 0.008, ry);
          b.box(shutter, srx, sry, srz, 0.018, 0.066, 0.008, ry);
          // Side & rear recessed warm windows (360-deg detail when rotated toward any road!)
          const [swx, swy, swz] = wp(cw * 0.5 + 0.004, 0.03 + ch * 0.52, 0);
          b.box(trim, swx, swy, swz, 0.014, 0.068, 0.074, ry);
          b.box(warmWin, swx + 0.003, swy, swz, 0.01, 0.052, 0.058, ry);
          const [lwx, lwy, lwz] = wp(-cw * 0.5 - 0.004, 0.03 + ch * 0.52, 0);
          b.box(trim, lwx, lwy, lwz, 0.014, 0.068, 0.074, ry);
          b.box(warmWin, lwx - 0.003, lwy, lwz, 0.01, 0.052, 0.058, ry);
          const [rwx, rwy, rwz] = wp(0, 0.03 + ch * 0.52, -cd * 0.5 - 0.004);
          b.box(trim, rwx, rwy, rwz, 0.095, 0.068, 0.014, ry);
          b.box(warmWin, rwx, rwy, rwz - 0.003, 0.076, 0.052, 0.01, ry);
        };

        buildCottage(-0.17, -0.15, 0.34, 0.18, 0.28, 0);
        buildCottage(0.18, 0.12, 0.31, 0.165, 0.26, 0);

        // Detailed miniature 3D red sedan parked on driveway + lush oak trees
        b.addVehicle(-0.18, 0.065, 0.26, Math.PI / 2, '#DC2626', 'car');
        b.addMiniTree(0.22, 0.058, -0.24, 0.9, 'oak');
        b.addMiniTree(-0.34, 0.058, 0.1, 0.58, 'oak');
        b.addMiniTree(0.35, 0.058, -0.08, 0.45, 'oak');
      } else if (lv === 2) {
        // Atlas Row 4 Col 5: L-shaped Haussmann terracotta brick mansion with stone quoins, cornices,
        // recessed Parisian windows + Juliette balconies, sloped slate mansard roof with 3D dormers & chimneys!
        const brick = tx('brickWall', null, 0.76);
        const slate = ms(null, 0.64, 0.1);
        const quoin = as('#EFE5D1', 0.74);
        const iron = bm('#2E3A4A', 0.42, 0.65);
        const roofTrim = pal.std('#E7DEC9', 0.65);

        b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
        b.addContactAo(-0.04, 0.061, -0.17, 0.82, 0.46, 0.3);
        b.addContactAo(-0.22, 0.061, 0.15, 0.46, 0.48, 0.3);
        // Paved corner garden courtyard
        b.box(stoneMat, 0.19, 0.064, 0.19, 0.38, 0.012, 0.38, 0, 0, 0, false, true);
        b.box(hedge, 0.36, 0.09, 0.19, 0.04, 0.055, 0.34);
        b.box(hedge, 0.19, 0.09, 0.36, 0.34, 0.055, 0.04);

        const wallH = 0.62;
        const y0 = 0.06;
        // L-shaped brick wings
        b.box(brick, -0.04, y0 + wallH * 0.5, -0.17, 0.74, wallH, 0.38);
        b.box(brick, -0.22, y0 + wallH * 0.5, 0.15, 0.38, wallH, 0.4);

        // Ground limestone plinth & floor cornices across all 4 stories
        b.box(quoin, -0.04, y0 + 0.055, -0.17, 0.76, 0.11, 0.4);
        b.box(quoin, -0.22, y0 + 0.055, 0.15, 0.4, 0.11, 0.42);
        for (const fy of [0.22, 0.37, 0.52, wallH]) {
          b.box(quoin, -0.04, y0 + fy, -0.17, 0.768, 0.022, 0.408);
          b.box(quoin, -0.22, y0 + fy, 0.15, 0.408, 0.022, 0.428);
        }

        // Cream stone corner quoins on outer vertical edges
        for (const [qx, qz] of [[-0.41, -0.36], [0.33, -0.36], [0.33, 0.02], [-0.41, 0.35], [-0.03, 0.35]]) {
          b.box(quoin, qx, y0 + wallH * 0.5, qz, 0.032, wallH, 0.032);
        }

        // Recessed Parisian windows with cream surrounds & iron Juliette balconies
        const addParisWindow = (wx, wy, wz, faceZ = true, sign = 1) => {
          if (faceZ) {
            b.box(quoin, wx, wy, wz + sign * 0.004, 0.095, 0.105, 0.016);
            b.box(warmWin, wx, wy, wz + sign * 0.009, 0.072, 0.086, 0.008);
            b.box(iron, wx, wy - 0.03, wz + sign * 0.018, 0.098, 0.026, 0.012, 0, 0, 0, false, false);
          } else {
            b.box(quoin, wx + sign * 0.004, wy, wz, 0.016, 0.105, 0.095);
            b.box(warmWin, wx + sign * 0.009, wy, wz, 0.008, 0.086, 0.072);
            b.box(iron, wx + sign * 0.018, wy - 0.03, wz, 0.012, 0.026, 0.098, 0, 0, 0, false, false);
          }
        };

        for (let r = 0; r < 3; r++) {
          const wy = y0 + 0.175 + r * 0.15;
          // Courtyard-facing front of main wing (+Z at z = 0.02)
          for (const wx of [0.06, 0.22]) addParisWindow(wx, wy, 0.02, true, 1);
          // Back of main wing (-Z at z = -0.36)
          for (const wx of [-0.28, -0.1, 0.08, 0.24]) addParisWindow(wx, wy, -0.36, true, -1);
          // Right side of main wing (+X at x = 0.33)
          for (const wz of [-0.26, -0.08]) addParisWindow(0.33, wy, wz, false, 1);
          // Front of L-wing (+Z at z = 0.35)
          for (const wx of [-0.31, -0.13]) addParisWindow(wx, wy, 0.35, true, 1);
          // Courtyard-facing right of L-wing (+X at x = -0.03)
          for (const wz of [0.12, 0.25]) addParisWindow(-0.03, wy, wz, false, 1);
          // Outer left of L-wing (-X at x = -0.41)
          for (const wz of [-0.24, -0.06, 0.12, 0.26]) addParisWindow(-0.41, wy, wz, false, -1);
        }

        // True sloped 4-sided slate mansard roofs (frustums) on both L-wings
        const mY = y0 + wallH + 0.01;
        b.addGeo(mansardFrustumGeo(0.58, 0.22, 0.74, 0.38, 0.165), slate, -0.04, mY, -0.17);
        b.addGeo(mansardFrustumGeo(0.22, 0.26, 0.38, 0.4, 0.165), slate, -0.22, mY, 0.15);
        // Crest roof ridge railings
        b.box(roofTrim, -0.04, mY + 0.17, -0.17, 0.59, 0.018, 0.23);
        b.box(roofTrim, -0.22, mY + 0.17, 0.15, 0.23, 0.018, 0.27);

        // Protruding 3D Parisian dormer windows with mini gable caps
        const addDormer = (dx, dz, ry = 0) => {
          b.box(quoin, dx, mY + 0.068, dz, 0.072, 0.088, 0.078, ry);
          b.box(warmWin, dx + Math.sin(ry) * 0.04, mY + 0.068, dz + Math.cos(ry) * 0.04, 0.048, 0.06, 0.01, ry);
          b.addGeo(gableRoofGeo(0.088, 0.042, 0.082), slate, dx, mY + 0.11, dz, 1, 1, 1, ry + Math.PI / 2);
        };
        addDormer(0.14, -0.01, 0);
        addDormer(-0.22, 0.32, 0);
        addDormer(-0.06, 0.18, Math.PI / 2);
        addDormer(0.3, -0.17, Math.PI / 2);
        addDormer(-0.14, -0.33, Math.PI);
        addDormer(0.14, -0.33, Math.PI);

        // Brick chimneys rising above mansard ridge
        for (const [cx, cz] of [[-0.24, -0.2], [0.16, -0.2], [-0.24, 0.18]]) {
          b.box(brick, cx, mY + 0.22, cz, 0.056, 0.11, 0.056);
          b.box(quoin, cx, mY + 0.278, cz, 0.068, 0.014, 0.068);
        }

        // Lush courtyard trees
        b.addMiniTree(0.24, 0.068, 0.24, 0.72, 'oak');
        b.addMiniTree(0.1, 0.068, 0.32, 0.52, 'oak');
      } else {
        // Lv.3: Atlas Row 1 Col 5 — Stepped asymmetrical warm-sandstone luxury terrace high-rise with
        // deep reflective sapphire glazing, crisp cream wrap-around balcony slabs, clear sky-blue balustrades,
        // and lush sunlit asymmetrical cascade of rooftop garden terraces!
        // 3 deterministic architectural variants for Residential Lv.3 to break clone fatigue across dense skylines!
        // V0: Warm Sandstone + Teak Pergola | V1: Pearl Limestone + Bronze Louvers & Rooftop Plunge Pool | V2: Champagne Trim + Glazed Conservatory & Solar Canopy
        const vIdx = variant % 3;
        const creamCol = vIdx === 1 ? '#EAEFF4' : vIdx === 2 ? '#ECE3CE' : '#EBD9BA';
        const slabCol = vIdx === 1 ? '#FAFCFF' : vIdx === 2 ? '#FAF5E8' : '#FCF5E6';
        const louverCol = vIdx === 1 ? '#6B5344' : vIdx === 2 ? '#B89552' : '#A86D3E';
        const railCol = vIdx === 2 ? '#E8CFA0' : '#FFFDF8';
        const umbrellaCol = vIdx === 1 ? '#38BDF8' : vIdx === 2 ? '#F59E0B' : '#EA580C';
        const flowerCol = vIdx === 1 ? '#60A5FA' : vIdx === 2 ? '#FACC15' : '#F472B6';

        const res3Mats = {
          cream: st(creamCol, 0.64),
          slabEdge: st(slabCol, 0.56, 0.05),
          warmWin: pal.textured('res3InteriorGlass', {
            roughness: 0.16,
            metalness: 0.28,
            emissiveTex: 'res3Emissive',
            emissiveColor: '#FFE8A3',
            nightScale: 0.78,
          }),
          balcGlass: pal.std('#5AC3E8', 0.12, 0.32, { transparent: true, opacity: 0.42, depthWrite: false }),
          railWhite: pal.std(railCol, 0.36, vIdx === 2 ? 0.38 : 0.12),
          darkFrame: pal.std('#1E3A52', 0.42, 0.28),
          soffitWood: pal.std('#B57A4B', 0.72, 0.04),
          louverMat: pal.std(louverCol, 0.56, vIdx === 0 ? 0.08 : 0.38),
          clampMat: pal.std('#475569', 0.34, 0.56),
          flowerCol,
        };
        const bronzeMat = bm('#785E42', 0.32, 0.66, 1.35);
        const sunLawn = tx('siteLawn', '#C6DC90', 0.88, 0.01);
        const sunShrub = tx('foliageCanopy', '#6EB656', 0.86, 0.01);
        const deckWood = pal.std('#BA8453', 0.74, 0.04);
        const umbrellaMat = pal.std(umbrellaCol, 0.52, 0.06);

        b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
        // Travertine ground plaza, wide entry steps & double-height SEE-THROUGH glazed lobby/retail colonnade with 3D residents inside!
        const lobbyRoom = pal.std('#F6E8CC', 0.72, 0.04, { emissive: '#FFE8B0', emissiveIntensity: 0.24, nightWindow: true, baseEmissive: 0.24, nightScale: 0.52 });
        const lobbyGlass = pal.std('#7DD3FC', 0.1, 0.34, { transparent: true, opacity: 0.32, depthWrite: false });
        const deskWood = pal.std('#8A5532', 0.68, 0.06);
        b.box(paverMat || stoneMat, 0, 0.072, 0, 0.84, 0.036, 0.82, 0, 0, 0, false, true);
        b.addContactAo(0, 0.09, -0.02, 0.78, 0.74, 0.32);
        b.box(res3Mats.slabEdge, 0, 0.078, 0.4, 0.34, 0.018, 0.06, 0, 0, 0, false, true);
        // Warm illuminated recessed lobby interior back core + reception counter + real 3D residents visible through front glass!
        b.box(lobbyRoom, 0, 0.145, -0.07, 0.54, 0.105, 0.44);
        b.box(lobbyRoom, 0, 0.095, -0.01, 0.66, 0.01, 0.62, 0, 0, 0, false, true);
        b.box(deskWood, 0.08, 0.112, 0.16, 0.16, 0.032, 0.042);
        b.addPerson(0.08, 0.096, 0.125, 0, '#1E3A8A', '#0F172A', '#F5CBA7', '#0F172A', 0.74, 'stand');
        b.addPerson(-0.15, 0.096, 0.23, 0.4, '#EF4444', '#1E293B', '#FDE2C4', '#3B2314', 0.78, 'stand');
        b.addPerson(-0.05, 0.096, 0.24, -0.55, '#10B981', '#334155', '#E8B894', '#0F172A', 0.76, 'wave');
        b.addPerson(0.26, 0.096, 0.06, Math.PI / 2, '#F59E0B', '#1D4ED8', '#F5CBA7', '#1E293B', 0.76, 'walk');
        // Translucent perimeter glass curtain panes so opaque interior & 3D people read clearly from outside
        b.box(lobbyGlass, 0, 0.145, 0.305, 0.68, 0.112, 0.012, 0, 0, 0, false, false);
        b.box(lobbyGlass, 0.34, 0.145, -0.02, 0.012, 0.112, 0.64, 0, 0, 0, false, false);
        b.box(lobbyGlass, -0.34, 0.145, -0.02, 0.012, 0.112, 0.64, 0, 0, 0, false, false);
        // Structural perimeter retail colonnade piers around ground lobby
        for (const cx of [-0.35, -0.17, 0.17, 0.35]) {
          b.box(res3Mats.cream, cx, 0.145, 0.325, 0.036, 0.12, 0.036);
          b.box(res3Mats.cream, cx, 0.145, -0.365, 0.036, 0.12, 0.036);
        }
        for (const cz of [-0.18, 0.14]) {
          b.box(res3Mats.cream, 0.35, 0.145, cz, 0.036, 0.12, 0.036);
          b.box(res3Mats.cream, -0.35, 0.145, cz, 0.036, 0.12, 0.036);
        }
        // Cantilevered bronze-and-glass entrance marquee canopy + illuminated ground retail storefront sign!
        b.box(bronzeMat, 0, 0.198, 0.375, 0.36, 0.02, 0.1);
        b.box(res3Mats.balcGlass, 0, 0.208, 0.375, 0.32, 0.008, 0.08, 0, 0, 0, false, false);
        b.addWallBillboard(0, 0.228, 0.422, 0.31, 0.072, 0, vIdx === 0 ? 'adCoffee' : vIdx === 1 ? 'adMall' : 'adAuto', 0.28);
        b.addPlanterBox(-0.26, 0.09, 0.38, 0.11, 0.04, 0.03, flowerCol);
        b.addPlanterBox(0.26, 0.09, 0.38, 0.11, 0.04, 0.03, flowerCol);
        b.addBollardLamp(-0.18, 0.09, 0.41, 0.9);
        b.addBollardLamp(0.18, 0.09, 0.41, 0.9);

        // Tier 1: Lower 4-floor terraced podium block
        const y1 = addRes3Tier(b, res3Mats, 0.0, 0.205, -0.02, 0.68, 0.64, 4, 0.142);
        // Setback terrace 1: stone deck border, glass safety balustrade, loungers, umbrella, lush garden & 3D residents!
        b.box(deckWood, 0.06, y1 + 0.01, 0.19, 0.56, 0.018, 0.22);
        b.box(sunLawn, 0.23, y1 + 0.012, -0.04, 0.17, 0.02, 0.46);
        b.box(sunShrub, 0.25, y1 + 0.034, -0.04, 0.12, 0.042, 0.4);
        b.box(res3Mats.balcGlass, 0.06, y1 + 0.042, 0.305, 0.56, 0.048, 0.01, 0, 0, 0, false, false);
        b.box(res3Mats.railWhite, 0.06, y1 + 0.068, 0.305, 0.57, 0.01, 0.014, 0, 0, 0, false, false);
        b.addPerson(-0.07, y1 + 0.019, 0.245, 0.15, '#EC4899', '#1E293B', '#F5CBA7', '#3B2314', 0.82, 'wave');
        b.addPerson(0.16, y1 + 0.019, 0.23, -0.35, '#3B82F6', '#334155', '#FDE2C4', '#0F172A', 0.8, 'stand');
        // Patio loungers + umbrella on sunlit terrace
        for (const lx of [0.02, 0.09]) {
          b.box(whiteMat, lx, y1 + 0.025, 0.22, 0.038, 0.012, 0.09);
          b.box(umbrellaMat, lx, y1 + 0.034, 0.19, 0.034, 0.012, 0.03, 0, -0.45, 0);
        }
        b.cyl(bronzeMat, 0.055, y1 + 0.065, 0.16, 0.006, 0.09, 6);
        b.cone(umbrellaMat, 0.055, y1 + 0.115, 0.16, 0.068, 0.03, false);
        b.addMiniTree(0.24, y1 + 0.02, 0.2, 0.42, 'oak');
        b.addMiniTree(-0.15, y1 + 0.02, 0.22, 0.34, 'oak');

        // Tier 2: Mid 3-floor asymmetrical setback block
        const y2 = addRes3Tier(b, res3Mats, -0.09, y1, -0.09, 0.5, 0.48, 3, 0.142);
        b.box(deckWood, 0.03, y2 + 0.01, 0.06, 0.28, 0.018, 0.18);
        b.box(res3Mats.balcGlass, 0.03, y2 + 0.04, 0.152, 0.28, 0.046, 0.01, 0, 0, 0, false, false);
        b.box(res3Mats.railWhite, 0.03, y2 + 0.064, 0.152, 0.29, 0.01, 0.014, 0, 0, 0, false, false);
        b.addPlanterBox(-0.02, y2 + 0.018, 0.12, 0.1, 0.035, 0.026, flowerCol);
        b.addMiniTree(0.09, y2 + 0.02, 0.07, 0.38, 'oak');

        // Tier 3: Penthouse 2-floor crown + Variant-specific signature rooftop amenities!
        const y3 = addRes3Tier(b, res3Mats, -0.15, y2, -0.15, 0.36, 0.34, 2, 0.14);
        // Perimeter rooftop glass safety balustrade
        b.box(res3Mats.balcGlass, -0.15, y3 + 0.036, 0.024, 0.35, 0.046, 0.01, 0, 0, 0, false, false);
        b.box(res3Mats.balcGlass, 0.034, y3 + 0.036, -0.15, 0.01, 0.046, 0.33, 0, 0, 0, false, false);
        b.box(res3Mats.railWhite, -0.15, y3 + 0.06, 0.024, 0.36, 0.01, 0.014, 0, 0, 0, false, false);
        b.box(res3Mats.railWhite, 0.034, y3 + 0.06, -0.15, 0.014, 0.01, 0.34, 0, 0, 0, false, false);

        if (vIdx === 0) {
          // Variant 0: Warm Sandstone Sky-Garden + Teak Pergola + Resident + Vertical Boutique Blade Sign
          b.box(sunLawn, -0.15, y3 + 0.012, -0.15, 0.32, 0.022, 0.3);
          b.addPergola(-0.08, y3 + 0.022, -0.09, 0.16, 0.12, 0.082, '#A46A3D');
          b.addBench(-0.08, y3 + 0.022, -0.09, 0, 0.9);
          b.addPerson(-0.14, y3 + 0.022, -0.04, 0.4, '#F97316', '#1E293B', '#F5CBA7', '#0F172A', 0.8, 'stand');
          b.addRooftopHvac(-0.25, y3 + 0.02, -0.24, 0.85, 0);
          b.addMiniTree(-0.24, y3 + 0.022, -0.06, 0.38, 'oak');
          b.addVerticalBanner(0.39, 0.5, 0.24, 0.095, 0.32, 0, 'adFashion');
        } else if (vIdx === 1) {
          // Variant 1: Pearl Limestone Rooftop Plunge Pool + Rooftop EV Billboard + Poolside Resident
          b.box(deckWood, -0.15, y3 + 0.012, -0.15, 0.32, 0.02, 0.3);
          b.box(whiteMat, -0.1, y3 + 0.024, -0.1, 0.18, 0.018, 0.14);
          b.box(poolCyan, -0.1, y3 + 0.03, -0.1, 0.15, 0.012, 0.11);
          b.addPerson(-0.21, y3 + 0.022, -0.09, Math.PI / 2, '#06B6D4', '#1E293B', '#FDE2C4', '#3B2314', 0.8, 'stand');
          b.addRooftopHvac(-0.25, y3 + 0.02, -0.24, 0.82, Math.PI / 2);
          b.addMiniTree(-0.24, y3 + 0.02, -0.05, 0.36, 'palm');
          b.addRooftopBillboard(-0.14, y3 + 0.02, -0.02, 0.3, 0.15, 0, 'adAuto');
        } else {
          // Variant 2: Champagne Crown + Glazed Conservatory + Rooftop Travel Billboard
          const solarMat = pal.textured('solarGrid', { roughness: 0.22, metalness: 0.42 });
          b.box(paverMat || stoneMat, -0.15, y3 + 0.012, -0.15, 0.32, 0.02, 0.3);
          b.box(res3Mats.balcGlass, -0.1, y3 + 0.062, -0.1, 0.16, 0.08, 0.14, 0, 0, 0, false, false);
          b.addPerson(-0.1, y3 + 0.022, -0.1, 0.2, '#8B5CF6', '#1E293B', '#F5CBA7', '#0F172A', 0.78, 'stand');
          b.box(goldMat, -0.1, y3 + 0.104, -0.1, 0.17, 0.012, 0.15);
          b.box(solarMat, -0.24, y3 + 0.056, -0.21, 0.12, 0.012, 0.15, 0, 0, 0.24);
          b.addRooftopHvac(-0.24, y3 + 0.02, -0.05, 0.78, 0);
          b.addRooftopBillboard(-0.14, y3 + 0.02, -0.02, 0.3, 0.15, 0, 'adTravel');
        }

        // Ground sidewalk trees, bench & warm shrub border
        b.addMiniTree(0.37, 0.06, 0.35, 0.58, 'oak');
        b.addMiniTree(-0.37, 0.06, 0.35, 0.54, 'oak');
        b.box(sunShrub, 0.38, 0.084, 0.04, 0.055, 0.048, 0.42);
        b.addBench(-0.37, 0.088, 0.08, Math.PI / 2, 0.95);
      }
      break;
    }

    // =========================================================================
    // 2. VILLA (Atlas Row 5 Col 3: Mediterranean Stucco Mansion + Hipped/Gabled Terracotta Roof + Pool + Palms)
    // =========================================================================
    case 'villa': {
      const stucco = st('#F8EEDB', 0.74);
      const terra = tx('terracottaRoof', null, 0.72);
      const travertine = as('#EFE7D8', 0.74);
      const wood = pal.std('#8A5032', 0.76);
      const sunBlue = pal.std('#0EA5E9', 0.52);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.addContactAo(-0.08, 0.061, -0.15, 0.58, 0.42, 0.3);
      b.addContactAo(0.25, 0.061, -0.14, 0.32, 0.36, 0.26);
      // Low landscaped stone perimeter hedge along rear/sides
      b.box(hedge, -0.41, 0.085, 0, 0.045, 0.06, 0.82);
      b.box(hedge, 0, 0.085, -0.41, 0.82, 0.06, 0.045);

      // Sparkling turquoise swimming pool + white travertine pool deck + loungers + sky-blue umbrella
      b.box(travertine, 0.12, 0.068, 0.22, 0.48, 0.026, 0.3, 0, 0, 0, false, true);
      b.box(poolCyan, 0.12, 0.078, 0.22, 0.38, 0.018, 0.22, 0, 0, 0, false, true);
      // Sun loungers & beach umbrella
      for (const lx of [-0.18, -0.26]) {
        b.box(whiteMat, lx, 0.082, 0.25, 0.052, 0.018, 0.12);
        b.box(sunBlue, lx, 0.095, 0.21, 0.048, 0.018, 0.045, 0, -0.45, 0);
      }
      b.cyl(wood, -0.22, 0.135, 0.17, 0.009, 0.14, 6);
      b.cone(sunBlue, -0.22, 0.21, 0.17, 0.095, 0.045, false);

      // Two-story Mediterranean stucco mansion (grows richly with Lv.1 -> Lv.3)
      const mainH = lv === 1 ? 0.26 : lv === 2 ? 0.34 : 0.42;
      b.box(stucco, -0.08, 0.06 + mainH * 0.5, -0.15, 0.5, mainH, 0.34);
      // True hipped terracotta roof (mansardFrustum with narrow ridge!) + overhanging eaves
      b.addGeo(mansardFrustumGeo(0.24, 0.02, 0.56, 0.4, 0.15), terra, -0.08, 0.06 + mainH - 0.005, -0.15);
      // Chimney
      b.box(stucco, -0.24, 0.06 + mainH + 0.1, -0.22, 0.055, 0.14, 0.055);
      b.box(terra, -0.24, 0.06 + mainH + 0.175, -0.22, 0.068, 0.016, 0.068);

      // Front ground arcade portico & upstairs stone balcony
      b.box(travertine, -0.08, 0.18, 0.055, 0.36, 0.024, 0.09);
      for (const cx of [-0.22, -0.08, 0.06]) {
        b.cyl(travertine, cx, 0.12, 0.085, 0.015, 0.12, 8);
      }
      b.box(travertine, -0.08, 0.21, 0.092, 0.36, 0.036, 0.014);
      // Recessed warm windows on ALL 4 sides (front +Z, rear -Z, left -X, right +X) so rotated villas glow from every 360-deg angle!
      for (const wx of [-0.2, -0.08, 0.04]) {
        b.box(warmWin, wx, 0.06 + mainH * 0.72, 0.025, 0.074, 0.076, 0.012);
        b.box(wood, wx, 0.06 + mainH * 0.72 + 0.044, 0.028, 0.088, 0.012, 0.016);
        // Rear -Z windows & wooden lintels
        b.box(travertine, wx, 0.06 + mainH * 0.7, -0.324, 0.084, 0.084, 0.012);
        b.box(warmWin, wx, 0.06 + mainH * 0.7, -0.328, 0.066, 0.068, 0.008);
        b.box(wood, wx, 0.06 + mainH * 0.7 + 0.046, -0.33, 0.09, 0.012, 0.016);
        b.box(travertine, wx, 0.135, -0.324, 0.084, 0.08, 0.012);
        b.box(warmWin, wx, 0.135, -0.328, 0.066, 0.064, 0.008);
      }
      // Left -X facade windows & terracotta trim band
      b.box(travertine, -0.333, 0.06 + mainH * 0.45, -0.15, 0.014, 0.02, 0.35);
      for (const wz of [-0.23, -0.07]) {
        b.box(travertine, -0.334, 0.06 + mainH * 0.7, wz, 0.012, 0.082, 0.084);
        b.box(warmWin, -0.338, 0.06 + mainH * 0.7, wz, 0.008, 0.066, 0.068);
        b.box(wood, -0.34, 0.06 + mainH * 0.7 + 0.045, wz, 0.016, 0.012, 0.092);
        b.box(travertine, -0.334, 0.135, wz, 0.012, 0.076, 0.084);
        b.box(warmWin, -0.338, 0.135, wz, 0.008, 0.06, 0.068);
      }
      b.box(warmWin, -0.08, 0.12, 0.024, 0.26, 0.082, 0.01);

      // Projecting side patio wing with pitched gable roof & side/rear windows
      const wingH = lv >= 2 ? 0.24 : 0.19;
      b.box(stucco, 0.25, 0.06 + wingH * 0.5, -0.14, 0.24, wingH, 0.28);
      b.addGeo(gableRoofGeo(0.32, 0.11, 0.28), terra, 0.25, 0.06 + wingH - 0.005, -0.14, 1, 1, 1, Math.PI / 2);
      b.box(warmWin, 0.25, 0.06 + wingH * 0.52, 0.005, 0.12, 0.075, 0.01);
      b.box(warmWin, 0.25, 0.06 + wingH * 0.52, -0.285, 0.12, 0.075, 0.01);
      b.box(warmWin, 0.375, 0.06 + wingH * 0.52, -0.14, 0.01, 0.075, 0.13);

      if (lv >= 3) {
        // Lv.3 luxury turret lookout pavilion
        b.box(stucco, -0.26, 0.06 + mainH + 0.08, -0.18, 0.18, 0.18, 0.18);
        b.addGeo(mansardFrustumGeo(0.02, 0.02, 0.23, 0.23, 0.1), terra, -0.26, 0.06 + mainH + 0.17, -0.18);
      }

      b.addMiniTree(-0.35, 0.058, 0.32, 0.78, 'palm');
      b.addMiniTree(0.36, 0.058, -0.32, 0.74, 'oak');
      b.addMiniTree(0.37, 0.058, 0.06, 0.62, 'cypress');
      break;
    }

    // =========================================================================
    // 3. COMMERCIAL (Lv.1 Parisian Café | Lv.2 Terracotta Office | Lv.3 Curved Sail + Helipad Tower!)
    // =========================================================================
    case 'commercial': {
      if (lv === 1) {
        // Atlas Row 5 Col 5: Parisian L-corner café & boutique with angled striped awnings, bistro tables & ornate cornice
        const facade = st('#F0DFC0', 0.74);
        const trim = pal.std('#FAF6EE', 0.6);
        const shopGlow = pal.std('#FDE68A', 0.32, 0.1, { emissive: '#F59E0B', emissiveIntensity: 0.28, nightWindow: true });
        const awnG = tx('awningGreen', null, 0.68);
        const awnO = tx('awningOrange', null, 0.68);
        const wood = pal.std('#7C472B', 0.76);
        const cafeRoof = tx('roofGravel', '#BBA68A', 0.88);

        b.box(stoneMat, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
        b.addContactAo(-0.06, 0.061, -0.06, 0.74, 0.7, 0.3);
        // Main corner café mass with recessed ground shopfront
        b.box(facade, -0.06, 0.29, -0.06, 0.64, 0.46, 0.6);
        // Corner pilasters & horizontal belt cornice
        for (const [px, pz] of [[-0.38, 0.24], [-0.06, 0.24], [0.26, 0.24], [0.26, -0.06], [0.26, -0.36], [-0.38, -0.36]]) {
          b.box(trim, px, 0.29, pz, 0.036, 0.47, 0.036);
        }
        b.box(trim, -0.06, 0.27, -0.06, 0.68, 0.028, 0.64);
        // Ornate projecting top cornice + parapet wall
        b.box(trim, -0.06, 0.53, -0.06, 0.71, 0.036, 0.67);
        b.box(facade, -0.06, 0.568, -0.06, 0.65, 0.045, 0.61);
        b.box(cafeRoof, -0.06, 0.578, -0.06, 0.58, 0.02, 0.54);

        // See-through warm café display shopfronts showing barista & customers inside + illuminated café signboards!
        const cafeRoom = pal.std('#FCEFD5', 0.7, 0.04, { emissive: '#FDE68A', emissiveIntensity: 0.28, nightWindow: true, baseEmissive: 0.28, nightScale: 0.56 });
        const cafeGlass = pal.std('#7DD3FC', 0.1, 0.32, { transparent: true, opacity: 0.3, depthWrite: false });
        b.box(cafeRoom, -0.06, 0.145, 0.205, 0.56, 0.145, 0.06);
        b.box(cafeRoom, 0.225, 0.145, -0.06, 0.06, 0.145, 0.46);
        b.addPerson(-0.18, 0.072, 0.215, 0.1, '#7C3AED', '#1E293B', '#F5CBA7', '#0F172A', 0.76, 'stand');
        b.addPerson(0.08, 0.072, 0.215, -0.2, '#EF4444', '#334155', '#FDE2C4', '#3B2314', 0.76, 'wave');
        b.addPerson(0.23, 0.072, -0.04, Math.PI / 2, '#0D9488', '#1E293B', '#F5CBA7', '#0F172A', 0.76, 'stand');
        b.box(wood, -0.06, 0.15, 0.245, 0.58, 0.17, 0.012);
        b.box(cafeGlass, -0.21, 0.15, 0.252, 0.22, 0.13, 0.008, 0, 0, 0, false, false);
        b.box(cafeGlass, 0.09, 0.15, 0.252, 0.22, 0.13, 0.008, 0, 0, 0, false, false);
        b.box(cafeGlass, 0.268, 0.15, -0.06, 0.008, 0.13, 0.44, 0, 0, 0, false, false);
        // Illuminated café fascia signs above front & side street awnings
        b.addWallBillboard(-0.06, 0.292, 0.254, 0.34, 0.072, 0, 'adCoffee', 0.28);
        b.addWallBillboard(0.274, 0.292, -0.06, 0.3, 0.068, Math.PI / 2, 'adCoffee', 0.28);

        // 3D angled striped green & orange Parisian fabric awnings!
        b.box(awnG, -0.21, 0.235, 0.305, 0.27, 0.018, 0.12, 0, 0.42, 0);
        b.box(awnO, 0.09, 0.235, 0.305, 0.27, 0.018, 0.12, 0, 0.42, 0);
        b.box(awnO, 0.325, 0.235, -0.18, 0.12, 0.018, 0.23, 0, 0, -0.42);
        b.box(awnG, 0.325, 0.235, 0.08, 0.12, 0.018, 0.23, 0, 0, -0.42);

        // Upper recessed French windows with crisp white frames on all 4 facades
        for (const wx of [-0.26, -0.06, 0.14]) {
          b.box(trim, wx, 0.4, 0.245, 0.11, 0.13, 0.016);
          b.box(warmWin, wx, 0.4, 0.252, 0.084, 0.105, 0.008);
          b.box(trim, wx, 0.4, -0.365, 0.11, 0.13, 0.016);
          b.box(warmWin, wx, 0.4, -0.372, 0.084, 0.105, 0.008);
        }
        for (const wz of [-0.22, -0.06, 0.1]) {
          b.box(trim, 0.265, 0.4, wz, 0.016, 0.13, 0.11);
          b.box(warmWin, 0.272, 0.4, wz, 0.008, 0.105, 0.084);
          b.box(trim, -0.385, 0.4, wz, 0.016, 0.13, 0.11);
          b.box(warmWin, -0.392, 0.4, wz, 0.008, 0.105, 0.084);
        }

        // Sidewalk outdoor café umbrella tables, seated guests & flower planters
        for (const [ux, uz, col] of [[0.32, 0.32, '#EAB308'], [-0.14, 0.36, '#16A34A']]) {
          b.cyl(wood, ux, 0.11, uz, 0.009, 0.1, 6);
          b.cyl(whiteMat, ux, 0.09, uz, 0.036, 0.01, 8);
          b.cone(pal.std(col, 0.55), ux, 0.165, uz, 0.075, 0.035, false);
        }
        b.addPerson(0.26, 0.062, 0.33, Math.PI / 2, '#3B82F6', '#1E293B', '#F5CBA7', '#0F172A', 0.78, 'sit');
        b.addPerson(-0.2, 0.062, 0.36, Math.PI / 2, '#EC4899', '#334155', '#FDE2C4', '#3B2314', 0.78, 'sit');
        b.box(hedge, -0.34, 0.09, 0.34, 0.1, 0.05, 0.06);
      } else if (lv === 2) {
        // Atlas Row 1 Col 4: Contemporary terracotta-pier & recessed sky-blue curtain-glass office tower!
        const terra = tx('brickWall', null, 0.72);
        const terraSmooth = st('#C86D47', 0.72);
        const glass = pal.textured('curtainGlass', {
          roughness: 0.22,
          metalness: 0.24,
          emissiveTex: 'glassEmissive',
          emissiveColor: '#BAE6FD',
          nightScale: 0.58,
        });
        const lobbyRoom = pal.std('#F3E8D4', 0.7, 0.04, { emissive: '#FFE8B0', emissiveIntensity: 0.22, nightWindow: true, baseEmissive: 0.22, nightScale: 0.54 });
        const lobbyGlass = pal.std('#7DD3FC', 0.1, 0.34, { transparent: true, opacity: 0.32, depthWrite: false });

        b.box(stoneMat, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
        b.addContactAo(0, 0.061, 0, 0.78, 0.74, 0.34);
        // Recessed sky-blue curtain-wall glass inner core (starts above see-through ground lobby!)
        b.box(glass, 0, 0.605, 0, 0.62, 0.81, 0.58);
        // Ground-floor double-height SEE-THROUGH glass atrium lobby with office workers inside!
        b.box(lobbyRoom, 0, 0.13, -0.04, 0.5, 0.125, 0.42);
        b.box(lobbyRoom, 0, 0.068, 0, 0.62, 0.012, 0.58, 0, 0, 0, false, true);
        b.addPerson(-0.14, 0.072, 0.22, 0.3, '#1E3A8A', '#0F172A', '#F5CBA7', '#0F172A', 0.78, 'stand');
        b.addPerson(0.02, 0.072, 0.23, -0.4, '#0D9488', '#334155', '#FDE2C4', '#3B2314', 0.78, 'walk');
        b.addPerson(0.18, 0.072, 0.2, 0.1, '#DC2626', '#1E293B', '#E8B894', '#0F172A', 0.76, 'stand');
        b.box(lobbyGlass, 0, 0.13, 0.295, 0.62, 0.13, 0.012, 0, 0, 0, false, false);
        b.box(lobbyGlass, 0.315, 0.13, 0, 0.012, 0.13, 0.58, 0, 0, 0, false, false);
        b.box(lobbyGlass, -0.315, 0.13, 0, 0.012, 0.13, 0.58, 0, 0, 0, false, false);
        // Illuminated ground retail fascia + vertical corner blade banner + rooftop steel billboard!
        b.addWallBillboard(0, 0.225, 0.345, 0.36, 0.075, 0, 'adMall', 0.28);
        b.addVerticalBanner(0.39, 0.64, 0.24, 0.105, 0.36, 0, 'adFashion');

        // Bold 3D protruding vertical terracotta corner piers & bay pilasters!
        const pierX = [-0.33, -0.11, 0.11, 0.33];
        const pierZ = [-0.31, -0.1, 0.1, 0.31];
        for (const px of pierX) {
          b.box(terra, px, 0.55, 0.31, 0.055, 0.98, 0.052);
          b.box(terra, px, 0.55, -0.31, 0.055, 0.98, 0.052);
        }
        for (const pz of pierZ) {
          b.box(terra, 0.33, 0.55, pz, 0.052, 0.98, 0.055);
          b.box(terra, -0.33, 0.55, pz, 0.052, 0.98, 0.055);
        }

        // Protruding horizontal floor spandrel bands (5 office stories)
        for (let f = 0; f < 5; f++) {
          const fy = 0.21 + f * 0.165;
          b.box(terraSmooth, 0, fy, 0, 0.7, 0.032, 0.66);
        }

        // Roof parapet wall + recessed rooftop deck + HVAC mechanical chillers + garden planter
        b.box(terraSmooth, 0, 1.045, 0.315, 0.71, 0.06, 0.04);
        b.box(terraSmooth, 0, 1.045, -0.315, 0.71, 0.06, 0.04);
        b.box(terraSmooth, 0.335, 1.045, 0, 0.04, 0.06, 0.66);
        b.box(terraSmooth, -0.335, 1.045, 0, 0.04, 0.06, 0.66);
        b.box(roofMat, 0, 1.022, 0, 0.64, 0.02, 0.6);
        // Mechanical HVAC units + green roof planter + rooftop steel-framed advertisement billboard!
        b.box(concrete, -0.14, 1.075, -0.12, 0.19, 0.085, 0.16);
        b.box(steelMat, -0.14, 1.12, -0.12, 0.14, 0.015, 0.12);
        b.box(concrete, 0.14, 1.065, -0.14, 0.13, 0.065, 0.12);
        b.box(hedge, 0.12, 1.055, 0.14, 0.22, 0.055, 0.14);
        b.addMiniTree(0.14, 1.06, 0.14, 0.32, 'oak');
        b.addRooftopBillboard(-0.04, 1.06, 0.26, 0.42, 0.2, 0, 'adTech');
      } else {
        // Lv.3: Atlas Row 1 Col 1 — Iconic Curved Sail Turquoise-Glass Skyscraper + Golden-Ribbed Helipad Cylinder!
        const sailGlass = pal.textured('comm3Glass', {
          roughness: 0.22,
          metalness: 0.28,
          emissiveTex: 'glassEmissive',
          emissiveColor: '#9CE3FC',
          nightScale: 0.6,
        });
        const helipad = tx('helipadH', null, 0.52);
        const trimWhite = bm('#F4F6F9', 0.32, 0.4, 1.25);
        const plazaStep = tx('sidewalkConcrete', '#E3E8EE', 0.74);

        // Monumental stepped travertine plaza podium stairs + double-height lobby colonnade & glass entrance canopy
        b.box(paverMat || plazaStep, 0, 0.068, 0, 0.88, 0.048, 0.88, 0, 0, 0, false, true);
        b.box(trimWhite, 0, 0.11, 0, 0.8, 0.042, 0.8);
        b.box(plazaStep, 0, 0.148, 0, 0.72, 0.036, 0.72);
        b.addContactAo(-0.14, 0.165, -0.06, 0.52, 0.44, 0.32);
        b.addContactAo(0.18, 0.165, 0.11, 0.48, 0.48, 0.3);
        // Recessed double-height SEE-THROUGH glazed lobby entrance with 3D office workers inside + cantilevered glass marquee!
        const lobbyRoom = pal.std('#F5EAD4', 0.7, 0.04, { emissive: '#FFE8B0', emissiveIntensity: 0.24, nightWindow: true, baseEmissive: 0.24, nightScale: 0.56 });
        const canopyGlass = pal.std('#7DD3FC', 0.12, 0.3, { transparent: true, opacity: 0.36, depthWrite: false });
        b.box(lobbyRoom, -0.06, 0.205, 0.31, 0.34, 0.09, 0.05);
        b.addPerson(-0.15, 0.166, 0.335, 0.25, '#1D4ED8', '#0F172A', '#F5CBA7', '#0F172A', 0.76, 'stand');
        b.addPerson(-0.04, 0.166, 0.34, -0.35, '#EC4899', '#334155', '#FDE2C4', '#3B2314', 0.76, 'walk');
        b.addPerson(0.08, 0.166, 0.335, 0.15, '#10B981', '#1E293B', '#E8B894', '#0F172A', 0.76, 'stand');
        b.box(canopyGlass, -0.06, 0.205, 0.362, 0.36, 0.088, 0.01, 0, 0, 0, false, false);
        for (const cx of [-0.21, -0.07, 0.07, 0.21]) {
          b.box(trimWhite, cx, 0.195, 0.365, 0.022, 0.09, 0.022);
        }
        b.box(steelMat, -0.06, 0.242, 0.39, 0.34, 0.012, 0.09);
        b.box(canopyGlass, -0.06, 0.248, 0.39, 0.31, 0.008, 0.076, 0, 0, 0, false, false);
        // Vibrant skyscraper advertisements: plaza marquee, giant podium LED screen, flank LED ad & tall glowing vertical banner!
        b.addWallBillboard(-0.06, 0.264, 0.435, 0.31, 0.064, 0, 'adMall', 0.3);
        b.addWallBillboard(-0.14, 0.56, 0.125, 0.38, 0.19, 0, 'adTech', 0.34);
        b.addWallBillboard(-0.368, 0.94, -0.06, 0.3, 0.155, -Math.PI / 2, 'adTravel', 0.32);
        b.addVerticalBanner(0.12, 1.04, 0.115, 0.105, 0.38, 0, 'adDrink');
        // Visitors on the stepped travertine plaza
        b.addPerson(-0.28, 0.092, 0.28, 0.5, '#F59E0B', '#1E293B', '#F5CBA7', '#0F172A', 0.78, 'walk');
        b.addPerson(0.28, 0.092, 0.33, -0.4, '#8B5CF6', '#334155', '#FDE2C4', '#3B2314', 0.78, 'stand');
        b.addPlanterBox(-0.34, 0.092, 0.36, 0.12, 0.048, 0.036, '#38BDF8');
        b.addPlanterBox(0.34, 0.092, 0.36, 0.12, 0.048, 0.036, '#38BDF8');
        b.addBollardLamp(-0.24, 0.092, 0.41, 0.9);
        b.addBollardLamp(0.24, 0.092, 0.41, 0.9);
        b.addBollardLamp(0.41, 0.092, -0.22, 0.9);

        // Left: True ExtrudeGeometry Curved Sail Skyscraper!
        const sailBaseY = 0.165;
        b.addGeo(sailTowerGeo(0.42, 1.92, 0.34), sailGlass, -0.14, sailBaseY, -0.06);
        // Crisp vertical white exoskeleton corner ribs & slender mullions (keeping the -X turquoise glass spine open & gleaming!)
        b.box(trimWhite, -0.352, sailBaseY + 0.94, 0.114, 0.03, 1.88, 0.03);
        b.box(trimWhite, -0.352, sailBaseY + 0.94, -0.234, 0.03, 1.88, 0.03);
        b.box(trimWhite, -0.354, sailBaseY + 0.94, -0.06, 0.018, 1.88, 0.022);
        b.box(trimWhite, -0.354, sailBaseY + 0.94, 0.028, 0.014, 1.88, 0.016);
        b.box(trimWhite, -0.354, sailBaseY + 0.94, -0.148, 0.014, 1.88, 0.016);
        b.box(trimWhite, -0.25, sailBaseY + 0.96, 0.115, 0.022, 1.92, 0.022);
        b.box(trimWhite, -0.25, sailBaseY + 0.96, -0.235, 0.022, 1.92, 0.022);
        b.box(trimWhite, -0.11, sailBaseY + 0.86, 0.115, 0.02, 1.72, 0.02);
        b.box(trimWhite, -0.11, sailBaseY + 0.86, -0.235, 0.02, 1.72, 0.02);
        b.box(trimWhite, 0.072, sailBaseY + 0.44, 0.114, 0.026, 0.88, 0.026);
        b.box(trimWhite, 0.072, sailBaseY + 0.44, -0.234, 0.026, 0.88, 0.026);
        // Subtle horizontal white floor bands along the sail facade
        for (let f = 1; f <= 8; f++) {
          const fy = sailBaseY + f * 0.2;
          const bw = f <= 4 ? 0.43 : Math.max(0.14, 0.43 - (f - 4) * 0.068);
          const bx = -0.35 + bw * 0.5;
          b.box(trimWhite, bx, fy, -0.06, bw, 0.018, 0.365, 0, 0, 0, false, false);
        }

        // Right: Sleek cylindrical glass tower wrapped in 12 vertical champagne-gold structural ribs + Green 'H' Helipad!
        const cylX = 0.18, cylZ = 0.11, cylR = 0.205, cylH = 1.28;
        b.cyl(sailGlass, cylX, sailBaseY + cylH * 0.5, cylZ, cylR, cylH, 16);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI * 2) / 12;
          b.box(goldMat, cylX + Math.cos(a) * (cylR + 0.004), sailBaseY + cylH * 0.5, cylZ + Math.sin(a) * (cylR + 0.004), 0.014, cylH + 0.02, 0.014, -a);
        }
        for (const gy of [0.165, 0.56, 0.96, 1.435]) {
          b.cyl(goldMat, cylX, gy, cylZ, cylR + 0.012, 0.032, 16);
        }
        // Green 'H' Helipad + raised safety rail rim + 4 glowing corner approach beacons
        const heliBeacon = pal.std('#34D399', 0.22, 0.12, { emissive: '#10B981', emissiveIntensity: 0.95, nightWindow: true });
        b.cyl(helipad, cylX, sailBaseY + cylH + 0.016, cylZ, cylR - 0.012, 0.018, 16);
        b.torus(trimWhite, cylX, sailBaseY + cylH + 0.034, cylZ, cylR * 2.02, cylR * 2.02, 0.15, 0, Math.PI / 2, 0);
        for (let i = 0; i < 4; i++) {
          const ba = (i * Math.PI) / 2 + Math.PI / 4;
          b.sphere(heliBeacon, cylX + Math.cos(ba) * (cylR + 0.008), sailBaseY + cylH + 0.038, cylZ + Math.sin(ba) * (cylR + 0.008), 0.02, 0.016, 0.02, false, false);
        }

        // Sculpted mechanical louver crown at top of sail tower + tall aviation needle spire + animated pulsing red beacon
        b.box(steelMat, -0.26, sailBaseY + 1.94, -0.06, 0.14, 0.06, 0.26);
        b.box(trimWhite, -0.26, sailBaseY + 1.976, -0.06, 0.155, 0.016, 0.28);
        b.cyl(trimWhite, -0.28, sailBaseY + 2.1, -0.06, 0.011, 0.26, 6);
        b.addAnimated((group, p, animated) => {
          const bMat = p.std('#EF4444', 0.25, 0.1, { emissive: '#EF4444', emissiveIntensity: 0.95, beacon: true });
          const m = makeMesh(UNIT_SPHERE_12, bMat, -0.28, sailBaseY + 2.24, -0.06, 0.048, 0.048, 0.048, 0, 0, 0, false, false);
          group.add(m);
          animated.push({ type: 'beacon', mesh: m });
        });
      }
      break;
    }

    // =========================================================================
    // 4. INDUSTRIAL (Lv.1 Heritage Brick Craft Workshop | Lv.2 Precision Smart-Assembly Plant | Lv.3/CleanTech 4-Archetype Vivid Innovation & Tech-Manufacturing Park!)
    // =========================================================================
    case 'industrial': {
      const labGlass = pal.textured('techLabGlass', {
        roughness: 0.16,
        metalness: 0.28,
        emissiveTex: 'techLabEmissive',
        emissiveColor: '#FFF3D6',
        nightScale: 1.08,
      });

      if (cleanTech || lv >= 3) {
        // 4 genuinely distinct, vivid, multi-story high-tech industrial / smart-innovation campus archetypes
        // Distributed via ((gx + gy * 2) & 3) so NO two adjacent tiles (orthogonal or diagonal) ever repeat!
        const vIdx = variant & 3;
        const clearGlass = pal.std('#5AC8F5', 0.1, 0.34, { transparent: true, opacity: 0.36, depthWrite: false });
        const roofGrass = tx('siteLawn', '#B4D182', 0.88, 0.01);
        const teakDeck = pal.std('#B57642', 0.74, 0.05);
        const lilyPad = pal.std('#2FA34A', 0.78);
        const cyanGlow = pal.std('#38BDF8', 0.18, 0.22, { emissive: '#22D3EE', emissiveIntensity: 0.65, nightWindow: true, baseEmissive: 0.38, nightScale: 0.95 });
        const amberAcc = pal.std('#F59E0B', 0.4, 0.22, { emissive: '#D97706', emissiveIntensity: 0.14 });
        const solarMat = tx('solarGrid', null, 0.22, 0.44);
        const atriumRoom = pal.std('#F7ECD5', 0.7, 0.04, { emissive: '#FFE7A8', emissiveIntensity: 0.26, nightWindow: true, baseEmissive: 0.26, nightScale: 0.56 });

        if (vIdx === 0) {
          // -----------------------------------------------------------------
          // VARIANT 0: Bio-Tech & Eco-R&D Flagship Campus (Warm Pearl-Ivory + Champagne-Gold + Geodesic Crystal Biodome + Reflection Pond!)
          // -----------------------------------------------------------------
          const ivory = st('#F3EDE0', 0.58, 0.05);
          const goldRib = bm('#DFB354', 0.26, 0.72, 1.45);
          const deepTeal = bm('#147280', 0.34, 0.44, 1.2);
          const coralUmb = pal.std('#F97316', 0.52);

          b.box(paverMat || stoneMat, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
          b.box(lawn, -0.24, 0.058, 0.2, 0.36, 0.014, 0.42, 0, 0, 0, false, true);
          b.box(lawn, 0.26, 0.058, -0.24, 0.32, 0.014, 0.34, 0, 0, 0, false, true);

          // Courtyard turquoise reflection pond + teak viewing deck + animated sparkling fountain spray!
          b.ellCyl(stoneMat, -0.22, 0.068, 0.22, 0.31, 0.018, 0.22, 16, -0.18, false, true);
          b.ellCyl(poolCyan, -0.22, 0.075, 0.22, 0.26, 0.012, 0.17, 16, -0.18, false, true);
          b.box(teakDeck, -0.08, 0.084, 0.26, 0.12, 0.014, 0.08, -0.18);
          b.cyl(lilyPad, -0.28, 0.083, 0.24, 0.028, 0.005, 8, 0, 0, 0, false, false);
          b.cyl(lilyPad, -0.17, 0.083, 0.17, 0.024, 0.005, 8, 0, 0, 0, false, false);
          b.cyl(stoneMat, -0.22, 0.086, 0.21, 0.022, 0.018, 10);
          b.addAnimated((group, p, animated) => {
            const sprayWrap = new Group();
            sprayWrap.position.set(-0.22, 0.128, 0.21);
            const sprayMat = p.std('#E0F2FE', 0.12, 0.1, { transparent: true, opacity: 0.78, emissive: '#7DD3FC', emissiveIntensity: 0.28 });
            const m = makeMesh(UNIT_CYL_8, sprayMat, 0, 0, 0, 0.022, 0.085, 0.022, 0, 0, 0, false, false);
            sprayWrap.add(m);
            group.add(sprayWrap);
            animated.push({ type: 'spray', mesh: sprayWrap, phase: 0.6 });
          });

          // Main 5-story Bio-R&D Tower ([-0.12, -0.14], height ~0.84) with double-height see-through atrium & champagne-gold brise-soleil!
          const tx = -0.12, tz = -0.14, tw = 0.5, td = 0.38;
          // Double-height see-through ground lobby & robotics display room with 3D engineers inside
          b.box(atriumRoom, tx, 0.128, tz - 0.03, tw - 0.08, 0.12, td - 0.08);
          b.box(atriumRoom, tx, 0.068, tz, tw - 0.04, 0.012, td - 0.04, 0, 0, 0, false, true);
          b.addPerson(tx - 0.1, 0.074, tz + 0.13, 0.3, '#0EA5E9', '#1E293B', '#F5CBA7', '#0F172A', 0.74, 'stand');
          b.addPerson(tx + 0.08, 0.074, tz + 0.14, -0.45, '#10B981', '#334155', '#FDE2C4', '#3B2314', 0.74, 'walk');
          b.box(clearGlass, tx, 0.128, tz + td * 0.5, tw - 0.04, 0.124, 0.01, 0, 0, 0, false, false);
          b.box(clearGlass, tx + tw * 0.5, 0.128, tz, 0.01, 0.124, td - 0.04, 0, 0, 0, false, false);
          b.box(clearGlass, tx - tw * 0.5, 0.128, tz, 0.01, 0.124, td - 0.04, 0, 0, 0, false, false);
          // 4 upper laboratory floors of deep gleaming techLabGlass + crisp cantilevered warm-ivory slabs
          const coreY0 = 0.195, coreH = 0.58;
          b.box(labGlass, tx, coreY0 + coreH * 0.5, tz, tw - 0.02, coreH, td - 0.02);
          for (let f = 0; f <= 4; f++) {
            const sy = coreY0 + f * (coreH / 4);
            b.box(ivory, tx, sy, tz, tw + 0.042, 0.024, td + 0.042);
          }
          // Vertical champagne-gold architectural mullions & deep-teal accent corner columns
          for (const cx of [-tw * 0.5, tw * 0.5]) {
            for (const cz of [-td * 0.5, td * 0.5]) {
              b.box(deepTeal, tx + cx, 0.068 + (coreY0 + coreH - 0.068) * 0.5, tz + cz, 0.038, coreY0 + coreH - 0.068, 0.038);
            }
          }
          for (const ox of [-0.14, 0, 0.14]) {
            b.box(goldRib, tx + ox, coreY0 + coreH * 0.5, tz + td * 0.5 + 0.008, 0.014, coreH, 0.022);
            b.box(goldRib, tx + ox, coreY0 + coreH * 0.5, tz - td * 0.5 - 0.008, 0.014, coreH, 0.022);
          }
          // Glowing cyan roofline crown band & lush green sky-garden deck
          const roofY1 = coreY0 + coreH + 0.014;
          b.box(cyanGlow, tx, roofY1 - 0.006, tz, tw + 0.048, 0.012, td + 0.048, 0, 0, 0, false, false);
          b.box(roofGrass, tx, roofY1 + 0.01, tz, tw - 0.04, 0.02, td - 0.04);
          // Iconic Geodesic Crystal Botanical Biodome crowning the Bio-R&D Tower with crisp metallic arches!
          b.cyl(goldRib, tx - 0.02, roofY1 + 0.024, tz, 0.15, 0.022, 16);
          b.sphere(clearGlass, tx - 0.02, roofY1 + 0.045, tz, 0.26, 0.21, 0.24, false, false);
          for (const ang of [0, Math.PI / 4, Math.PI / 2, (Math.PI * 3) / 4]) {
            b.torus(goldRib, tx - 0.02, roofY1 + 0.045, tz, 0.265, 0.215, 0.065, ang, 0, 0, false, false);
          }
          b.addMiniTree(tx - 0.04, roofY1 + 0.02, tz, 0.36, 'oak');
          b.addRooftopHvac(tx + 0.18, roofY1 + 0.018, tz - 0.08, 0.72, 0);

          // Connected 3-story Curved Eco-Studio Wing ([0.18, 0.22], height ~0.46) + Suspended Glazed Skybridge!
          const wx = 0.18, wz = 0.22;
          b.addGeo(pillSlabGeo(0.42, 0.24, 0.36), labGlass, wx, 0.068, wz, 1, 1, 1, -0.2);
          for (let f = 0; f <= 3; f++) {
            b.addGeo(pillSlabGeo(0.46, 0.27, 0.022), f === 3 ? goldRib : ivory, wx, 0.064 + f * 0.12, wz, 1, 1, 1, -0.2);
          }
          const roofY2 = 0.448;
          b.addGeo(pillSlabGeo(0.4, 0.22, 0.02), roofGrass, wx, roofY2 - 0.002, wz, 1, 1, 1, -0.2);
          // Teak sky-lounge + bright coral café umbrella + engineers on Wing 2 roof
          b.box(teakDeck, wx - 0.04, roofY2 + 0.016, wz, 0.16, 0.012, 0.11, -0.2);
          b.cyl(steelMat, wx - 0.04, roofY2 + 0.056, wz, 0.006, 0.072, 6);
          b.cone(coralUmb, wx - 0.04, roofY2 + 0.1, wz, 0.06, 0.028, false);
          b.addPerson(wx + 0.04, roofY2 + 0.02, wz + 0.01, -0.5, '#EC4899', '#1E293B', '#F5CBA7', '#0F172A', 0.72, 'stand');
          b.addWallBillboard(wx, 0.22, wz + 0.145, 0.26, 0.095, -0.2, 'adIndustTech', 0.34);

          // Elevated see-through steel-truss skybridge linking Tower & Wing
          b.box(deepTeal, 0.06, 0.295, 0.04, 0.16, 0.02, 0.18, -0.2);
          b.box(clearGlass, 0.06, 0.35, 0.04, 0.14, 0.09, 0.16, -0.2, 0, 0, false, false);
          b.box(ivory, 0.06, 0.4, 0.04, 0.17, 0.018, 0.19, -0.2);
          b.addPerson(0.06, 0.305, 0.04, 0.2, '#F59E0B', '#1E293B', '#FDE2C4', '#3B2314', 0.68, 'walk');

          // Lush flowering cherry + emerald oak courtyard trees, bench & bollard lamps
          b.addMiniTree(0.34, 0.062, -0.26, 0.56, 'cherry');
          b.addMiniTree(-0.36, 0.062, -0.02, 0.5, 'oak');
          b.addMiniTree(0.34, 0.062, 0.04, 0.42, 'oak');
          b.addBench(0.02, 0.064, 0.38, 0, 0.9);
          b.addBollardLamp(-0.08, 0.064, 0.4, 0.88);
          b.addBollardLamp(0.14, 0.064, 0.4, 0.88);
        } else if (vIdx === 1) {
          // -----------------------------------------------------------------
          // VARIANT 1: Semiconductor & AI Robotics Smart Factory (Slate-Navy Exoskeleton + Sawtooth Cleanroom + Twin Cryo Silos + Spinning Radar Dish!)
          // -----------------------------------------------------------------
          const navyFrame = bm('#273950', 0.38, 0.6);
          const silverPanel = bm('#DCE5EE', 0.36, 0.48, 1.25);
          const skyRoof = pal.std('#3BA6DC', 0.22, 0.38, { envMapIntensity: 1.35 });
          const siloMetal = bm('#D4DEE8', 0.24, 0.74, 1.45);
          const tealBand = pal.std('#0D9488', 0.38, 0.26);

          b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
          // Clean smart-logistics yard with yellow-amber loading bay stripes
          b.box(tx('roadAsphalt', null, 0.86), 0.14, 0.064, 0.28, 0.46, 0.008, 0.22, 0, 0, 0, false, true);
          b.box(amberAcc, 0.14, 0.069, 0.38, 0.44, 0.006, 0.016, 0, 0, 0, false, false);
          b.box(amberAcc, 0.14, 0.069, 0.18, 0.44, 0.006, 0.016, 0, 0, 0, false, false);

          // Asymmetric 3-Bay Glazed Sawtooth Cleanroom Hall (left-front: [-0.14, 0.08], height ~0.55)
          const hx = -0.14, hz = 0.08, hw = 0.52, hd = 0.46, hh = 0.34;
          b.box(silverPanel, hx, 0.062 + hh * 0.5, hz, hw, hh, hd);
          // Deep navy structural I-beam exoskeleton pilasters & vibrant amber brand frieze
          for (const ox of [-hw * 0.5, -hw * 0.16, hw * 0.16, hw * 0.5]) {
            b.box(navyFrame, hx + ox, 0.062 + hh * 0.5, hz + hd * 0.5 + 0.006, 0.028, hh + 0.02, 0.022);
            b.box(navyFrame, hx + ox, 0.062 + hh * 0.5, hz - hd * 0.5 - 0.006, 0.028, hh + 0.02, 0.022);
          }
          b.box(navyFrame, hx, 0.062 + hh + 0.012, hz, hw + 0.036, 0.026, hd + 0.036);
          b.box(amberAcc, hx, 0.062 + hh - 0.026, hz, hw + 0.02, 0.022, hd + 0.02);
          // Gleaming cleanroom glass ribbon windows revealing labs & technicians inside
          b.box(labGlass, hx, 0.24, hz + hd * 0.5 + 0.006, hw - 0.08, 0.13, 0.012);
          b.box(labGlass, hx - hw * 0.5 - 0.006, 0.24, hz, 0.012, 0.13, hd - 0.08);
          // 3 true ExtrudeGeometry sawtooth bays with sapphire solar-coated slopes & bright glazed clerestories!
          const bayW = hw / 3;
          for (let i = 0; i < 3; i++) {
            const bx = hx - hw * 0.5 + (i + 0.5) * bayW;
            b.addGeo(sawtoothBayGeo(bayW - 0.008, 0.14, hd - 0.02, 0.25), silverPanel, bx, 0.062 + hh + 0.022, hz);
            b.box(i === 1 ? solarMat : skyRoof, bx + 0.024, 0.062 + hh + 0.1, hz, 0.12, 0.012, hd - 0.05, 0, 0, -0.78);
            b.box(cyanGlow, bx - 0.056, 0.062 + hh + 0.09, hz, 0.012, 0.105, hd - 0.06, 0, 0, -0.32, false, false);
          }

          // 5-Story Cleanroom Control & AI Tower (back-right: [0.21, -0.15], height ~0.88)
          const cx = 0.21, cz = -0.15, cw = 0.36, cd = 0.42, ch = 0.78;
          b.box(labGlass, cx, 0.062 + ch * 0.5, cz, cw - 0.02, ch, cd - 0.02);
          for (const sx of [-cw * 0.5, cw * 0.5]) {
            for (const sz of [-cd * 0.5, cd * 0.5]) {
              b.box(navyFrame, cx + sx, 0.062 + ch * 0.5, cz + sz, 0.038, ch + 0.02, 0.038);
            }
          }
          for (let f = 1; f <= 4; f++) {
            b.box(silverPanel, cx, 0.062 + f * 0.155, cz, cw + 0.028, 0.022, cd + 0.028);
          }
          b.box(navyFrame, cx, 0.062 + ch + 0.015, cz, cw + 0.044, 0.032, cd + 0.044);
          b.box(tealBand, cx, 0.062 + ch + 0.035, cz, cw + 0.02, 0.014, cd + 0.02);
          // Rooftop solar bank + double-sided illuminated FUTURE AI billboard + animated spinning telemetry radar dish!
          b.box(solarMat, cx - 0.07, 0.062 + ch + 0.062, cz - 0.08, 0.13, 0.012, 0.14, 0, 0.32, 0);
          b.addRooftopBillboard(cx, 0.062 + ch + 0.038, cz + 0.12, 0.3, 0.14, 0, 'adTech');
          b.addAnimated((group, p, animated, gx, gy) => {
            const dishWrap = new Group();
            dishWrap.position.set(cx + 0.09, 0.062 + ch + 0.095, cz - 0.08);
            const post = makeMesh(UNIT_CYL_8, p.std('#334155', 0.4, 0.6), 0, -0.025, 0, 0.022, 0.06, 0.022);
            const dish = makeMesh(UNIT_CYL_12, p.std('#F1F5F9', 0.28, 0.45), 0, 0.022, 0.012, 0.11, 0.016, 0.11, 0, 0.95, 0);
            const feed = makeMesh(UNIT_SPHERE_12, p.std('#22D3EE', 0.2, 0.2, { emissive: '#06B6D4', emissiveIntensity: 0.9 }), 0, 0.036, 0.035, 0.024, 0.024, 0.024, 0, 0, 0, false, false);
            dishWrap.add(post, dish, feed);
            group.add(dishWrap);
            animated.push({ type: 'skimmer', mesh: dishWrap, phase: gx * 0.6 + gy * 0.9 });
          });

          // Twin Gleaming Cryogenic / Ultrapure Process Silos + Overhead Stainless Pipe Bridge (back-left)
          for (const [sx, sz, sh] of [[-0.31, -0.28, 0.42], [-0.15, -0.3, 0.36]]) {
            b.cyl(siloMetal, sx, 0.062 + sh * 0.5, sz, 0.064, sh, 12);
            b.sphere(siloMetal, sx, 0.062 + sh, sz, 0.128, 0.075, 0.128);
            b.cyl(amberAcc, sx, 0.062 + sh * 0.72, sz, 0.067, 0.026, 12);
            b.cyl(tealBand, sx, 0.062 + sh * 0.26, sz, 0.067, 0.022, 12);
          }
          // Overhead steel pipe links connecting silos to cleanroom & tower
          b.cyl(siloMetal, -0.23, 0.34, -0.29, 0.018, 0.18, 8, 0, 0, Math.PI / 2);
          b.cyl(siloMetal, -0.15, 0.31, -0.19, 0.018, 0.2, 8, 0, Math.PI / 2, 0);
          b.cyl(siloMetal, 0.02, 0.35, -0.24, 0.02, 0.28, 8, 0, 0, Math.PI / 2);

          // Autonomous electric cargo shuttle, clean logistics crates, hi-vis engineers & perimeter cypress trees
          b.addVehicle(0.14, 0.068, 0.28, 0.0, '#0D9488', 'van');
          b.box(pal.std('#0284C7', 0.45, 0.25), 0.34, 0.098, 0.16, 0.085, 0.065, 0.075);
          b.box(amberAcc, 0.34, 0.148, 0.16, 0.07, 0.042, 0.065, 0.18);
          b.addPerson(0.28, 0.068, 0.33, -0.7, '#F59E0B', '#1E293B', '#F5CBA7', '#0F172A', 0.76, 'stand');
          b.addPerson(-0.02, 0.068, 0.36, 0.4, '#0EA5E9', '#334155', '#FDE2C4', '#3B2314', 0.76, 'walk');
          b.addMiniTree(-0.37, 0.062, 0.36, 0.5, 'cypress');
          b.addMiniTree(0.38, 0.062, -0.37, 0.5, 'oak');
          b.addBollardLamp(-0.24, 0.064, 0.4, 0.85);
          b.addBollardLamp(0.38, 0.064, 0.39, 0.85);
        } else if (vIdx === 2) {
          // -----------------------------------------------------------------
          // VARIANT 2: Green Energy & Aerospace Engineering Campus (Warm Terracotta-Copper + Bronze Louvers + Aerodynamic Wing Crown + Spinning Micro-Turbine!)
          // -----------------------------------------------------------------
          const terra = st('#C96A43', 0.64, 0.1);
          const warmWhite = st('#F8F3EA', 0.56, 0.05);
          const bronze = bm('#805A3B', 0.3, 0.68, 1.4);
          const cobalt = pal.std('#1D4ED8', 0.32, 0.36);

          b.box(paverMat || stoneMat, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
          b.box(lawn, 0.24, 0.058, 0.22, 0.34, 0.014, 0.34, 0, 0, 0, false, true);

          // Ground Double-Height See-Through Aerospace Exhibition Atrium (front-center) with glowing cyan turbine model & engineers!
          b.box(atriumRoom, -0.06, 0.132, -0.08, 0.46, 0.13, 0.38);
          b.box(atriumRoom, -0.06, 0.068, 0.02, 0.54, 0.012, 0.5, 0, 0, 0, false, true);
          b.cyl(bronze, -0.06, 0.1, 0.16, 0.048, 0.048, 12);
          b.sphere(cyanGlow, -0.06, 0.145, 0.16, 0.056, 0.056, 0.056, false, false);
          b.addPerson(-0.17, 0.074, 0.17, 0.6, '#EA580C', '#1E293B', '#F5CBA7', '#0F172A', 0.76, 'stand');
          b.addPerson(0.06, 0.074, 0.18, -0.65, '#2563EB', '#334155', '#FDE2C4', '#3B2314', 0.76, 'wave');
          b.box(clearGlass, -0.06, 0.132, 0.275, 0.54, 0.13, 0.01, 0, 0, 0, false, false);
          b.box(clearGlass, 0.215, 0.132, 0.02, 0.01, 0.13, 0.5, 0, 0, 0, false, false);
          b.box(clearGlass, -0.335, 0.132, 0.02, 0.01, 0.13, 0.5, 0, 0, 0, false, false);
          b.box(terra, -0.06, 0.204, 0.02, 0.59, 0.026, 0.55);

          // Lower 2-Story Engineering Podium (y = 0.215..0.52)
          b.box(labGlass, -0.08, 0.365, -0.04, 0.52, 0.3, 0.44);
          for (const fy of [0.36, 0.515]) {
            b.box(warmWhite, -0.08, fy, -0.04, 0.57, 0.024, 0.49);
          }
          for (const ox of [-0.34, -0.17, 0.0, 0.18]) {
            b.box(terra, ox, 0.365, 0.185, 0.036, 0.31, 0.036);
            b.box(terra, ox, 0.365, -0.265, 0.036, 0.31, 0.036);
          }
          // Mid-Height Cantilevered Sky-Garden Terrace on front ledge (y = 0.525)
          b.box(teakDeck, -0.04, 0.532, 0.13, 0.44, 0.014, 0.13);
          b.box(clearGlass, -0.04, 0.562, 0.198, 0.44, 0.044, 0.008, 0, 0, 0, false, false);
          b.box(bronze, -0.04, 0.586, 0.198, 0.45, 0.008, 0.012, 0, 0, 0, false, false);
          b.addMiniTree(0.12, 0.538, 0.13, 0.34, 'oak');
          b.addPerson(-0.14, 0.538, 0.14, 0.2, '#10B981', '#1E293B', '#F5CBA7', '#0F172A', 0.72, 'stand');

          // Upper 3-Story Stepped Terracotta-and-Glass Tower ([-0.14, -0.13], y = 0.52..0.95)
          const utx = -0.14, utz = -0.13, utw = 0.42, utd = 0.32, uth = 0.42;
          b.box(labGlass, utx, 0.525 + uth * 0.5, utz, utw - 0.02, uth, utd - 0.02);
          for (let f = 1; f <= 3; f++) {
            b.box(f === 3 ? terra : warmWhite, utx, 0.525 + f * 0.14, utz, utw + 0.04, 0.024, utd + 0.04);
          }
          for (const bx of [-0.14, 0, 0.14]) {
            b.box(bronze, utx + bx, 0.525 + uth * 0.5, utz + utd * 0.5 + 0.008, 0.016, uth, 0.024);
            b.box(bronze, utx + bx, 0.525 + uth * 0.5, utz - utd * 0.5 - 0.008, 0.016, uth, 0.024);
          }
          // Sculpted Aerodynamic Cantilevered Solar-Wing Canopy + Spinning Vertical-Axis Helix Micro-Wind Turbine!
          const crownY = 0.96;
          b.box(warmWhite, utx + 0.03, crownY + 0.034, utz, utw + 0.12, 0.022, utd + 0.08, 0, 0, 0.08);
          b.box(bronze, utx + 0.03, crownY + 0.046, utz, utw + 0.1, 0.008, utd + 0.06, 0, 0, 0.08);
          b.box(solarMat, utx + 0.03, crownY + 0.054, utz, utw + 0.06, 0.01, utd + 0.02, 0, 0, 0.08);
          b.addRooftopHvac(utx + 0.12, crownY + 0.054, utz + 0.04, 0.65, 0);
          b.addAnimated((group, p, animated, gx, gy) => {
            const rotor = new Group();
            rotor.position.set(utx - 0.08, crownY + 0.145, utz - 0.02);
            const shaft = makeMesh(UNIT_CYL_8, p.std('#334155', 0.4, 0.6), 0, -0.02, 0, 0.016, 0.16, 0.016);
            const ringT = makeMesh(UNIT_TORUS, p.std('#38BDF8', 0.25, 0.4, { emissive: '#0EA5E9', emissiveIntensity: 0.35 }), 0, 0.04, 0, 0.11, 0.11, 0.08, 0, Math.PI / 2, 0);
            const ringB = makeMesh(UNIT_TORUS, p.std('#38BDF8', 0.25, 0.4), 0, -0.04, 0, 0.11, 0.11, 0.08, 0, Math.PI / 2, 0);
            rotor.add(shaft, ringT, ringB);
            const bladeMat = p.std('#F8FAFC', 0.35, 0.15);
            for (let i = 0; i < 3; i++) {
              const a = (i * Math.PI * 2) / 3;
              const bl = makeMesh(UNIT_BOX, bladeMat, Math.cos(a) * 0.052, 0, Math.sin(a) * 0.052, 0.012, 0.11, 0.032, -a + 0.35, 0, 0.18);
              rotor.add(bl);
            }
            group.add(rotor);
            animated.push({ type: 'fountain', mesh: rotor, phase: gx + gy });
          });

          // Double-sided rooftop EV/Clean-Energy billboard + cozy warm courtyard café & golden autumn + emerald trees!
          b.addRooftopBillboard(0.24, 0.22, -0.18, 0.28, 0.135, Math.PI / 2, 'adAuto');
          b.box(teakDeck, 0.27, 0.068, 0.24, 0.2, 0.012, 0.18);
          b.cyl(bronze, 0.27, 0.11, 0.24, 0.007, 0.08, 6);
          b.cone(amberAcc, 0.27, 0.158, 0.24, 0.068, 0.032, false);
          b.addPerson(0.22, 0.074, 0.26, 0.5, '#F43F5E', '#1E293B', '#F5CBA7', '#0F172A', 0.74, 'sit');
          b.addPlanterBox(-0.26, 0.064, 0.36, 0.14, 0.044, 0.036, '#F59E0B');
          b.addPlanterBox(0.06, 0.064, 0.36, 0.14, 0.044, 0.036, '#FB7185');
          b.addMiniTree(0.35, 0.062, 0.05, 0.56, 'gold');
          b.addMiniTree(-0.37, 0.062, -0.32, 0.52, 'oak');
          b.addBollardLamp(-0.1, 0.064, 0.4, 0.88);
          b.addBollardLamp(0.36, 0.064, 0.36, 0.88);
        } else {
          // -----------------------------------------------------------------
          // VARIANT 3: Quantum Cloud & Vertical Agri-Tech Center (Terraced Cylindrical Glass Tower + Emerald-Gold Sky-Garden Rings + Glowing Lantern Crown!)
          // -----------------------------------------------------------------
          const pearl = st('#EFF3F7', 0.54, 0.08);
          const emerald = bm('#119588', 0.32, 0.48, 1.25);
          const champGold = bm('#E6BD5A', 0.24, 0.74, 1.45);
          const bloomPink = pal.std('#F472B6', 0.65, 0.04);

          b.box(paverMat || stoneMat, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
          b.box(lawn, -0.22, 0.058, 0.22, 0.38, 0.014, 0.38, 0, 0, 0, false, true);

          // Iconic 3-Tier Stepped Cylindrical Quantum & Vertical-Farm Tower ([-0.12, -0.12], height ~0.98)
          const qx = -0.12, qz = -0.12;
          const tiers = [
            { y0: 0.064, h: 0.3, r: 0.255 },
            { y0: 0.364, h: 0.28, r: 0.205 },
            { y0: 0.644, h: 0.24, r: 0.155 },
          ];
          for (let t = 0; t < tiers.length; t++) {
            const tr = tiers[t];
            b.cyl(labGlass, qx, tr.y0 + tr.h * 0.5, qz, tr.r, tr.h, 16);
            // Protruding pearl-white & champagne-gold circular sky-garden collar rings
            b.cyl(pearl, qx, tr.y0 + tr.h, qz, tr.r + 0.036, 0.024, 16);
            b.cyl(champGold, qx, tr.y0 + tr.h + 0.014, qz, tr.r + 0.04, 0.008, 16);
            // Lush green vertical-farm garden ring + floral accents on terrace setbacks
            if (t < 2) {
              b.cyl(roofGrass, qx, tr.y0 + tr.h + 0.02, qz, tr.r + 0.02, 0.018, 16);
              for (let k = 0; k < 6; k++) {
                const a = (k * Math.PI * 2) / 6 + t * 0.5;
                b.sphere(k % 2 === 0 ? bloomPink : amberAcc, qx + Math.cos(a) * (tr.r + 0.005), tr.y0 + tr.h + 0.034, qz + Math.sin(a) * (tr.r + 0.005), 0.024, 0.018, 0.024, false, false);
              }
            }
            // 8 vertical emerald-teal structural exoskeleton fins hugging each cylindrical tier
            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI * 2) / 8 + t * 0.2;
              b.box(emerald, qx + Math.cos(a) * (tr.r + 0.006), tr.y0 + tr.h * 0.5, qz + Math.sin(a) * (tr.r + 0.006), 0.015, tr.h + 0.01, 0.022, -a);
            }
          }
          // Luminous Glazed Cyan-Emerald Skylight Lantern Cupola + Spire
          b.cyl(cyanGlow, qx, 0.925, qz, 0.11, 0.075, 16, 0, 0, 0, false, false);
          b.cyl(champGold, qx, 0.968, qz, 0.125, 0.016, 16);
          b.cyl(pearl, qx, 1.03, qz, 0.01, 0.12, 6);

          // Connected 2-Story Automated Prototyping & Cooling Annex ([0.22, 0.14], height ~0.36)
          const ax = 0.22, az = 0.14;
          b.box(pearl, ax, 0.2, az, 0.34, 0.27, 0.42);
          b.box(labGlass, ax, 0.21, az + 0.214, 0.28, 0.15, 0.01);
          b.box(labGlass, ax + 0.174, 0.21, az, 0.01, 0.15, 0.34);
          b.box(emerald, ax, 0.34, az, 0.365, 0.024, 0.445);
          b.addWallBillboard(ax, 0.31, az + 0.222, 0.27, 0.088, 0, 'adIndustTech', 0.34);
          // Rooftop chilled-water eco-cooler with subtle rising feathered vapor wisp
          b.cyl(steelMat, ax, 0.388, az - 0.05, 0.075, 0.072, 12);
          b.cyl(emerald, ax, 0.426, az - 0.05, 0.082, 0.012, 12);
          b.addRooftopHvac(ax, 0.352, az + 0.11, 0.78, 0);
          b.addAnimated((group, p, animated, gx, gy) => {
            const wispTex = p.tex ? p.tex.get('cloudWisp') : null;
            if (!wispTex) return;
            for (let k = 0; k < 2; k++) {
              const wm = new SpriteMaterial({ map: wispTex, color: new Color('#F2FAFF'), transparent: true, opacity: 0.22, depthWrite: false, fog: true });
              const sp = new Sprite(wm);
              sp.position.set(ax, 0.45, az - 0.05);
              sp.scale.set(0.08, 0.06, 1);
              group.add(sp);
              animated.push({ type: 'smoke', isSprite: true, mesh: sp, mat: wm, ownMat: wm, baseX: ax, baseY: 0.44, baseZ: az - 0.05, phase: (k * 0.5 + (gx + gy) * 0.17) % 1 });
            }
          });

          // Shimmering Front Lotus Pond + Stone Stepping Pads + Animated Water Fountain + Cherry & Oak Trees!
          b.ellCyl(stoneMat, -0.2, 0.068, 0.26, 0.32, 0.018, 0.22, 16, 0.2, false, true);
          b.ellCyl(poolCyan, -0.2, 0.075, 0.26, 0.27, 0.012, 0.17, 16, 0.2, false, true);
          b.cyl(lilyPad, -0.27, 0.083, 0.28, 0.026, 0.005, 8, 0, 0, 0, false, false);
          b.cyl(lilyPad, -0.14, 0.083, 0.22, 0.024, 0.005, 8, 0, 0, 0, false, false);
          b.addAnimated((group, p, animated) => {
            const sprayWrap = new Group();
            sprayWrap.position.set(-0.2, 0.124, 0.26);
            const sprayMat = p.std('#E0F2FE', 0.12, 0.1, { transparent: true, opacity: 0.76, emissive: '#7DD3FC', emissiveIntensity: 0.26 });
            const m = makeMesh(UNIT_CYL_8, sprayMat, 0, 0, 0, 0.02, 0.08, 0.02, 0, 0, 0, false, false);
            sprayWrap.add(m);
            group.add(sprayWrap);
            animated.push({ type: 'spray', mesh: sprayWrap, phase: 1.9 });
          });
          b.addPerson(-0.02, 0.066, 0.31, -0.5, '#0EA5E9', '#1E293B', '#F5CBA7', '#0F172A', 0.74, 'stand');
          b.addMiniTree(0.32, 0.062, -0.28, 0.54, 'cherry');
          b.addMiniTree(-0.37, 0.062, 0.04, 0.48, 'oak');
          b.addMiniTree(-0.02, 0.062, 0.38, 0.38, 'oak');
          b.addBollardLamp(0.06, 0.064, 0.4, 0.85);
          b.addBollardLamp(0.34, 0.064, 0.39, 0.85);
        }
      } else if (lv === 2) {
        // Lv.2: Precision Smart-Assembly Plant (2 variants: Amber-Cobalt vs Teal-Cobalt livery + Silos + See-Through Engineering Office + Double-Sided Sign!)
        const vIdx = variant & 1;
        const wall = st('#E8EFF5', 0.58, 0.1);
        const frameCol = bm('#273C54', 0.38, 0.58);
        const livery = pal.std(vIdx === 0 ? '#F59E0B' : '#0D9488', 0.38, 0.22);
        const amberTrim = pal.std('#F59E0B', 0.38, 0.24);
        const roofSky = pal.std('#2487C8', 0.22, 0.38, { envMapIntensity: 1.35 });
        const siloMat = bm('#D4DEE8', 0.24, 0.72, 1.45);
        const officeRoom = pal.std('#F7ECD5', 0.7, 0.04, { emissive: '#FFE7A8', emissiveIntensity: 0.26, nightWindow: true, baseEmissive: 0.26, nightScale: 0.65 });
        const officeGlass = pal.std('#7DD3FC', 0.1, 0.34, { transparent: true, opacity: 0.34, depthWrite: false });
        const dockDark = pal.std('#1F2D3D', 0.72);

        b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
        // Painted loading apron & bold yellow safety stripe
        b.box(tx('roadAsphalt', null, 0.86), 0.16, 0.064, 0.32, 0.46, 0.008, 0.18, 0, 0, 0, false, true);
        b.box(amberTrim, 0.16, 0.069, 0.4, 0.44, 0.006, 0.018, 0, 0, 0, false, false);

        // Main precision factory hall with bold steel bay pilasters & vivid amber/teal industrial livery frieze
        b.box(wall, -0.06, 0.225, -0.06, 0.68, 0.32, 0.52);
        b.box(frameCol, -0.06, 0.395, -0.06, 0.71, 0.028, 0.55);
        b.box(livery, -0.06, 0.358, -0.06, 0.7, 0.034, 0.54);
        b.box(amberTrim, -0.06, 0.088, -0.06, 0.695, 0.018, 0.535);
        for (const px of [-0.4, -0.17, 0.06, 0.28]) {
          b.box(frameCol, px, 0.225, 0.205, 0.028, 0.33, 0.022);
          b.box(frameCol, px, 0.225, -0.325, 0.028, 0.33, 0.022);
        }

        // 4 true asymmetric ExtrudeGeometry sawtooth bays with deep sapphire roofs & crisp clerestory glazing!
        const bayW = 0.165;
        for (let i = 0; i < 4; i++) {
          const bx = -0.31 + i * bayW;
          b.addGeo(sawtoothBayGeo(bayW - 0.008, 0.155, 0.51, 0.24), wall, bx, 0.405, -0.06);
          b.box(roofSky, bx + 0.026, 0.49, -0.06, 0.125, 0.015, 0.49, 0, 0, -0.78);
          b.box(labGlass, bx - 0.06, 0.48, -0.06, 0.014, 0.125, 0.46, 0, 0, -0.3);
        }
        // Horizontal lit factory ribbon windows & recessed roller loading dock door + amber-trimmed steel canopy
        b.box(labGlass, -0.06, 0.275, 0.206, 0.6, 0.09, 0.012);
        b.box(labGlass, -0.406, 0.275, -0.06, 0.012, 0.09, 0.42);
        b.box(dockDark, 0.14, 0.135, 0.206, 0.18, 0.135, 0.012);
        b.box(frameCol, 0.14, 0.215, 0.255, 0.24, 0.018, 0.1);
        b.box(amberTrim, 0.14, 0.226, 0.302, 0.24, 0.012, 0.014);

        // Double-height see-through glass engineering office vestibule with 3D engineers inside
        b.box(officeRoom, -0.22, 0.145, 0.24, 0.22, 0.14, 0.1);
        b.addPerson(-0.26, 0.075, 0.28, 0.3, '#0284C7', '#1E293B', '#F5CBA7', '#0F172A', 0.72, 'stand');
        b.addPerson(-0.18, 0.075, 0.28, -0.4, '#10B981', '#334155', '#FDE2C4', '#3B2314', 0.72, 'walk');
        b.box(officeGlass, -0.22, 0.145, 0.312, 0.24, 0.145, 0.01, 0, 0, 0, false, false);
        b.box(frameCol, -0.22, 0.224, 0.26, 0.27, 0.022, 0.12);
        b.box(livery, -0.22, 0.24, 0.26, 0.25, 0.014, 0.11);

        // Twin brushed-steel industrial silos + bold flanged overhead stainless pipe bridge on right flank
        for (const [sx, sz, sh] of [[0.35, -0.22, 0.46], [0.35, -0.02, 0.4]]) {
          b.cyl(siloMat, sx, 0.062 + sh * 0.5, sz, 0.064, sh, 12);
          b.sphere(siloMat, sx, 0.062 + sh, sz, 0.128, 0.072, 0.128);
          b.cyl(amberTrim, sx, 0.062 + sh * 0.74, sz, 0.068, 0.028, 12);
          b.cyl(frameCol, sx, 0.062 + sh * 0.28, sz, 0.067, 0.018, 12);
        }
        b.cyl(siloMat, 0.35, 0.36, -0.12, 0.026, 0.22, 8, 0, Math.PI / 2, 0);
        b.cyl(frameCol, 0.35, 0.36, -0.12, 0.032, 0.024, 8, 0, Math.PI / 2, 0);
        b.cyl(siloMat, 0.28, 0.36, -0.18, 0.026, 0.16, 8, 0, 0, Math.PI / 2);

        // Double-sided corporate billboard mounted cleanly on the front parapet wall (ZERO sawtooth intersection!)
        b.box(frameCol, -0.14, 0.48, 0.2, 0.28, 0.13, 0.024);
        b.addRooftopBillboard(-0.14, 0.545, 0.2, 0.32, 0.145, 0, vIdx === 0 ? 'adAuto' : 'adTech');
        b.addVehicle(0.16, 0.068, 0.33, 0.0, vIdx === 0 ? '#0284C7' : '#0D9488', 'van');
        b.box(pal.std('#EA580C', 0.54, 0.2), 0.35, 0.1, 0.18, 0.09, 0.07, 0.08);
        b.addMiniTree(-0.37, 0.062, 0.34, 0.46, 'oak');
        b.box(hedge, -0.34, 0.088, 0.39, 0.14, 0.048, 0.045);
        b.addBollardLamp(-0.04, 0.064, 0.39, 0.85);
      } else {
        // Lv.1: Heritage Red-Brick Craft & Manufacturing Workshop (2 lively yard variants + Corrugated Containers + Gantry Crane + Feathered Chimney Vapor + Workers!)
        const vIdx = variant & 1;
        const brick = tx('redBrick', null, 0.76);
        const limestone = as('#E8DEC8', 0.74);
        const slate = ms('#6E8096', 0.66, 0.16);
        const dockDark = pal.std('#1E293B', 0.75);
        const iron = bm('#384658', 0.42, 0.62);
        const craneYel = pal.std('#EAB308', 0.44, 0.28);

        b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
        // Yellow-striped loading apron
        b.box(tx('roadAsphalt', null, 0.86), -0.1, 0.063, 0.28, 0.48, 0.008, 0.2, 0, 0, 0, false, true);
        b.box(craneYel, -0.1, 0.068, 0.375, 0.46, 0.005, 0.014, 0, 0, 0, false, false);

        // Main red-brick factory hall + limestone pilasters on front, back & side walls + gabled annex (mirrored per variant!)
        const mSign = vIdx === 0 ? 1 : -1;
        const hallX = -0.08 * mSign;
        b.box(brick, hallX, 0.205, -0.08, 0.64, 0.29, 0.48);
        for (const px of [-0.32, -0.1, 0.12, 0.32]) {
          b.box(limestone, hallX + px, 0.205, 0.162, 0.028, 0.3, 0.022);
          b.box(limestone, hallX + px, 0.205, -0.322, 0.028, 0.3, 0.022);
        }
        for (const wx of [-0.21, 0.01, 0.21]) {
          b.box(limestone, hallX + wx, 0.255, -0.324, 0.12, 0.068, 0.012);
          b.box(warmWin, hallX + wx, 0.255, -0.33, 0.096, 0.052, 0.008);
        }
        // Visible side-wall workshop windows, door & crates so camera-facing angles always show rich industrial life!
        b.box(limestone, hallX - 0.322 * mSign, 0.25, -0.08, 0.012, 0.072, 0.3);
        b.box(warmWin, hallX - 0.329 * mSign, 0.25, -0.08, 0.008, 0.054, 0.26);
        b.box(dockDark, hallX - 0.324 * mSign, 0.125, -0.18, 0.012, 0.12, 0.11);
        b.box(limestone, hallX, 0.354, -0.08, 0.67, 0.02, 0.51);
        b.box(brick, 0.3 * mSign, 0.155, -0.06, 0.16, 0.19, 0.4);
        b.addGeo(gableRoofGeo(0.42, 0.085, 0.18), slate, 0.3 * mSign, 0.25, -0.06, 1, 1, 1, Math.PI / 2);

        // 3 true asymmetric ExtrudeGeometry sawtooth bays + glowing clerestory skylights & ridge vents!
        const bayW = 0.205;
        for (let i = 0; i < 3; i++) {
          const bx = hallX - 0.205 + i * bayW;
          b.addGeo(sawtoothBayGeo(bayW - 0.008, 0.145, 0.47, 0.22), slate, bx, 0.362, -0.08);
          b.box(warmWin, bx - 0.072, 0.43, -0.08, 0.014, 0.11, 0.42, 0, 0, -0.32);
          b.cyl(iron, bx - 0.04, 0.515, -0.08, 0.014, 0.028, 8);
        }

        // Recessed ribbed roller dock doors + steel rain canopy + framed warm industrial windows
        b.box(dockDark, hallX - 0.16, 0.135, 0.165, 0.14, 0.135, 0.014);
        b.box(dockDark, hallX + 0.04, 0.135, 0.165, 0.14, 0.135, 0.014);
        b.box(iron, hallX - 0.06, 0.212, 0.205, 0.38, 0.016, 0.085, 0, 0.18, 0);
        for (const wx of [-0.18, 0.02, 0.21]) {
          b.box(limestone, hallX + wx, 0.268, 0.164, 0.125, 0.064, 0.012);
          b.box(warmWin, hallX + wx, 0.268, 0.171, 0.1, 0.048, 0.008);
        }

        // Tall corbeled brick chimney stack with iron tension rings + 3 clearly visible feathered steam wisps!
        const chX = 0.29 * mSign, chZ = -0.25;
        b.box(limestone, chX, 0.1, chZ, 0.11, 0.08, 0.11);
        b.addGeo(taperedCylGeo(0.028, 0.044, 0.54, 12), brick, chX, 0.41, chZ);
        b.cyl(iron, chX, 0.54, chZ, 0.036, 0.018, 10);
        b.cyl(iron, chX, 0.65, chZ, 0.033, 0.018, 10);
        b.cyl(limestone, chX, 0.682, chZ, 0.035, 0.016, 10);
        b.addAnimated((group, p, animated, gx, gy) => {
          const wispTex = p.tex ? p.tex.get('cloudWisp') : null;
          if (!wispTex) return;
          for (let k = 0; k < 3; k++) {
            const wm = new SpriteMaterial({ map: wispTex, color: new Color('#F7FBFF'), transparent: true, opacity: 0.38, depthWrite: false, fog: true });
            const puff = new Sprite(wm);
            puff.position.set(chX, 0.74 + k * 0.12, chZ);
            puff.scale.set(0.15, 0.12, 1);
            group.add(puff);
            animated.push({ type: 'smoke', isSprite: true, mesh: puff, mat: wm, ownMat: wm, baseX: chX, baseY: 0.72, baseZ: chZ, phase: (k / 3 + (gx + gy) * 0.13) % 1 });
          }
        });
        // Rear-corner crates & worker so both street & back sides look lively
        b.box(pal.std('#C68B59', 0.78), hallX - 0.14, 0.09, -0.37, 0.09, 0.056, 0.065);
        b.addPerson(hallX + 0.04, 0.066, -0.37, Math.PI, '#F59E0B', '#1E293B', '#F5CBA7', '#0F172A', 0.76, 'stand');

        // Stacked 3D-framed colorful corrugated shipping containers
        const addContainer = (cx2, cy2, cz2, colHex, ry2 = 0) => {
          const cMat = pal.std(colHex, 0.52, 0.24);
          b.box(cMat, cx2, cy2, cz2, 0.2, 0.1, 0.095, ry2);
          // Crisp corner steel rails & corrugation ribs
          for (let r = -2; r <= 2; r++) {
            b.box(iron, cx2 + r * 0.038, cy2, cz2 + 0.049, 0.008, 0.092, 0.006, ry2, 0, 0, false, false);
          }
        };
        addContainer(0.05, 0.114, 0.33, '#0284C7');
        addContainer(0.28, 0.114, 0.33, '#EA580C');
        addContainer(0.16, 0.214, 0.33, '#0D9488', 0.05);

        if (vIdx === 0) {
          // Variant 0: Overhead yellow steel yard gantry crane spanning container bay + hi-vis workers!
          for (const gx of [-0.07, 0.39]) {
            b.box(craneYel, gx, 0.205, 0.25, 0.018, 0.29, 0.018);
            b.box(craneYel, gx, 0.205, 0.4, 0.018, 0.29, 0.018);
            b.box(craneYel, gx, 0.345, 0.325, 0.02, 0.02, 0.17);
          }
          b.box(craneYel, 0.16, 0.352, 0.325, 0.48, 0.024, 0.044);
          b.box(iron, 0.16, 0.325, 0.325, 0.07, 0.032, 0.052);
          b.addPerson(-0.24, 0.068, 0.3, 0.4, '#F59E0B', '#1E293B', '#F5CBA7', '#0F172A', 0.76, 'stand');
          b.addPerson(-0.14, 0.068, 0.34, -0.5, '#2563EB', '#334155', '#FDE2C4', '#3B2314', 0.76, 'walk');
        } else {
          // Variant 1: Delivery truck parked at loading bay + wooden crate/pallet stack + hi-vis worker!
          b.addVehicle(-0.22, 0.068, 0.31, 0.0, '#D97706', 'van');
          b.box(pal.std('#B57A4A', 0.78), -0.36, 0.09, 0.22, 0.08, 0.055, 0.08);
          b.box(pal.std('#C68B59', 0.78), -0.36, 0.135, 0.22, 0.065, 0.04, 0.065, 0.25);
          b.addPerson(-0.06, 0.068, 0.32, 0.3, '#F59E0B', '#1E293B', '#F5CBA7', '#0F172A', 0.76, 'stand');
        }
        b.addBollardLamp(-0.38, 0.064, 0.38, 0.85);
      }
      break;
    }

    // =========================================================================
    // 5. WIND TURBINE (Atlas Row 2 Col 2: Tapered Tubular Mast + Aerodynamic Nacelle + Spinning 3-Blade Rotor)
    // =========================================================================
    case 'wind_turbine': {
      const fenceMat = pal.std('#94A3B8', 0.6, 0.35);
      const padMat = tx('sidewalkConcrete', '#DCE2E8', 0.84);
      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Light perimeter wire fence posts along front/sides
      b.addPicketFence(fenceMat, -0.42, 0.42, 0.42, 0.42, 0.06, 0.05, 0.14);
      b.addPicketFence(fenceMat, 0.42, -0.42, 0.42, 0.42, 0.06, 0.05, 0.14);
      // Circular concrete anchor pedestal + access path
      b.cyl(padMat, 0, 0.075, 0, 0.155, 0.04, 14);
      b.box(padMat, -0.14, 0.064, 0.14, 0.28, 0.012, 0.12, -0.65, 0, 0, false, true);
      // White-and-slate transformer switchgear cabin
      b.box(whiteMat, -0.26, 0.125, 0.24, 0.18, 0.12, 0.14);
      b.addGeo(gableRoofGeo(0.2, 0.045, 0.16), ms('#75859B', 0.66), -0.26, 0.185, 0.24);
      b.box(steelMat, -0.26, 0.115, 0.313, 0.055, 0.08, 0.01);

      // True tapered white tubular tower mast + streamlined nacelle + rear cooler + animated 3-blade rotor
      b.addGeo(taperedCylGeo(0.026, 0.056, 1.32, 14), whiteMat, 0, 0.74, 0);
      b.box(whiteMat, 0, 1.4, 0.03, 0.082, 0.084, 0.22);
      b.cyl(whiteMat, 0, 1.4, -0.07, 0.042, 0.06, 10, 0, Math.PI / 2);
      b.box(steelMat, 0, 1.448, -0.04, 0.045, 0.018, 0.08);

      b.addAnimated((group, p, animated, gx, gy) => {
        const wMat = p.std('#F8FAFC', 0.45, 0.08);
        const redTip = p.std('#EF4444', 0.3, 0.1, { emissive: '#EF4444', emissiveIntensity: 0.9, beacon: true });
        const beacon = makeMesh(UNIT_SPHERE_12, redTip, 0, 1.465, -0.05, 0.028, 0.028, 0.028, 0, 0, 0, false, false);
        group.add(beacon);
        animated.push({ type: 'beacon', mesh: beacon });

        const rotor = new Group();
        rotor.position.set(0, 1.4, 0.155);
        // Aerodynamic nose cone
        const nose = makeMesh(taperedCylGeo(0.006, 0.038, 0.09, 10), wMat, 0, 0, 0.035, 1, 1, 1, 0, Math.PI / 2);
        rotor.add(nose);
        for (let i = 0; i < 3; i++) {
          const wrap = new Group();
          wrap.rotation.z = (i * Math.PI * 2) / 3;
          // Tapered airfoil blade (wider near root, slim tip)
          const blade = makeMesh(taperedCylGeo(0.007, 0.025, 0.52, 6), wMat, 0, 0.27, 0, 1.15, 1, 0.34, 0.16, 0, 0);
          wrap.add(blade);
          rotor.add(wrap);
        }
        group.add(rotor);
        animated.push({ type: 'windRotor', mesh: rotor, phase: gx * 0.7 + gy * 1.1 });
      });
      break;
    }

    // =========================================================================
    // 6. SUBSTATION (Atlas Row 2 Col 4: Twin Open X-Braced 3D Steel Lattice Pylons + Sagging Cables + Transformers!)
    // =========================================================================
    case 'substation': {
      const pylonMat = bm('#8697AA', 0.38, 0.66, 1.3);
      const wireMat = pal.std('#334155', 0.5, 0.6);
      const ceramic = pal.std('#D97706', 0.38, 0.25, { emissive: '#F59E0B', emissiveIntensity: 0.22 });
      const transGrey = bm('#6E7D90', 0.48, 0.52);
      const gravel = tx('roofGravel', '#C8CED4', 0.92);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      b.box(gravel, 0, 0.064, 0, 0.78, 0.016, 0.78, 0, 0, 0, false, true);

      // Twin tall open X-braced 3D steel lattice transmission pylons!
      const buildPylon = (tx, tz) => {
        b.box(concrete, tx, 0.08, tz, 0.2, 0.03, 0.2);
        b.addLatticeTower(pylonMat, tx, 0.09, tz, 0.085, 0.026, 0.9, 5, 0.009, 0.0055);
        // Spire peak
        b.strut(pylonMat, [tx - 0.026, 0.99, tz - 0.026], [tx, 1.09, tz], 0.007);
        b.strut(pylonMat, [tx + 0.026, 0.99, tz - 0.026], [tx, 1.09, tz], 0.007);
        b.strut(pylonMat, [tx + 0.026, 0.99, tz + 0.026], [tx, 1.09, tz], 0.007);
        b.strut(pylonMat, [tx - 0.026, 0.99, tz + 0.026], [tx, 1.09, tz], 0.007);
        // Lower & upper tapered lattice cross-arms + hanging ceramic insulator strings
        for (const [ay, span] of [[0.72, 0.19], [0.92, 0.14]]) {
          b.strut(pylonMat, [tx - span, ay, tz], [tx + span, ay, tz], 0.008);
          b.strut(pylonMat, [tx - span, ay, tz], [tx - 0.03, ay + 0.055, tz], 0.006);
          b.strut(pylonMat, [tx + span, ay, tz], [tx + 0.03, ay + 0.055, tz], 0.006);
          b.cyl(ceramic, tx - span, ay - 0.032, tz, 0.011, 0.05, 6);
          b.cyl(ceramic, tx + span, ay - 0.032, tz, 0.011, 0.05, 6);
        }
      };

      buildPylon(-0.24, -0.2);
      buildPylon(0.18, -0.22);

      // True 3D sagging catenary overhead power cables between pylons & down to transformers!
      b.addGeo(saggingCableGeo(-0.1, 0.89, -0.2, 0.04, 0.89, -0.22, 0.05, 0.0055), wireMat);
      b.addGeo(saggingCableGeo(-0.05, 0.69, -0.2, -0.01, 0.69, -0.22, 0.04, 0.0055), wireMat);
      b.addGeo(saggingCableGeo(-0.43, 0.69, -0.2, -0.24, 0.36, 0.14, 0.09, 0.0055), wireMat);
      b.addGeo(saggingCableGeo(0.32, 0.69, -0.22, 0.18, 0.31, 0.16, 0.09, 0.0055), wireMat);

      // High-voltage ribbed transformer units + glowing amber ceramic bushings
      for (const [bx, bz] of [[-0.22, 0.16], [-0.02, 0.18]]) {
        b.box(transGrey, bx, 0.165, bz, 0.16, 0.18, 0.18);
        for (let r = -2; r <= 2; r++) {
          b.box(steelMat, bx + r * 0.034, 0.165, bz + 0.095, 0.012, 0.15, 0.022);
        }
        for (const ox of [-0.04, 0.04]) {
          b.cyl(ceramic, bx + ox, 0.3, bz, 0.018, 0.095, 8);
        }
      }

      // Crisp white switchgear control building
      b.box(whiteMat, 0.24, 0.165, 0.19, 0.26, 0.2, 0.24);
      b.box(concrete, 0.24, 0.272, 0.19, 0.28, 0.022, 0.26);
      b.box(steelMat, 0.24, 0.15, 0.314, 0.12, 0.08, 0.01);
      break;
    }

    // =========================================================================
    // 7. POWER PLANT (Atlas Row 2 Col 1: Brick Turbine Hall + Steel-Truss Boiler + Twin Striped Stacks + Rising Smoke!)
    // =========================================================================
    case 'power_plant': {
      const brick = tx('redBrick', null, 0.78);
      const darkSteel = bm('#4B596A', 0.46, 0.58);
      const redStripe = pal.std('#DC2626', 0.58, 0.12);
      const pipeMat = bm('#9BA8B8', 0.34, 0.68);

      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Red-brick turbine generator hall with pitched roof & arched windows
      b.box(brick, -0.15, 0.19, 0.14, 0.52, 0.26, 0.42);
      b.addGeo(gableRoofGeo(0.54, 0.09, 0.44), darkSteel, -0.15, 0.32, 0.14);
      for (const wx of [-0.31, -0.15, 0.01]) {
        b.box(warmWin, wx, 0.21, 0.354, 0.085, 0.1, 0.01);
      }

      // Tall industrial steel boiler structure + open steel lattice crane/gantry frame
      b.box(darkSteel, -0.1, 0.35, -0.18, 0.44, 0.44, 0.34);
      b.addLatticeTower(pipeMat, -0.34, 0.06, -0.18, 0.06, 0.05, 0.52, 3, 0.009, 0.006);
      // External steam ducts & pressurized pipes linking boiler to turbine hall & stacks
      b.cyl(pipeMat, -0.05, 0.32, 0.02, 0.032, 0.18, 10, 0, Math.PI / 2);
      b.cyl(pipeMat, 0.06, 0.28, -0.14, 0.028, 0.22, 10, 0, 0, Math.PI / 2);
      b.cyl(pipeMat, 0.2, 0.24, -0.02, 0.03, 0.26, 10, 0.4, Math.PI / 2);

      // Twin tall tapered white smokestacks with red-and-white aviation warning stripes!
      const stacks = [[0.14, -0.22], [0.31, -0.06]];
      for (const [sx, sz] of stacks) {
        b.cyl(concrete, sx, 0.11, sz, 0.085, 0.1, 12);
        b.addGeo(taperedCylGeo(0.044, 0.072, 1.18, 14), whiteMat, sx, 0.72, sz);
        b.addGeo(taperedCylGeo(0.053, 0.058, 0.14, 14), redStripe, sx, 0.9, sz);
        b.addGeo(taperedCylGeo(0.046, 0.05, 0.14, 14), redStripe, sx, 1.16, sz);
        b.cyl(darkSteel, sx, 1.31, sz, 0.045, 0.02, 12);
      }

      // Gently rising animated feathered steam wisps from both stacks (no harsh opaque spheres)
      b.addAnimated((group, p, animated, gx, gy) => {
        const wispTex = p.tex ? p.tex.get('cloudWisp') : null;
        for (let s = 0; s < stacks.length; s++) {
          const [sx, sz] = stacks[s];
          for (let k = 0; k < 3; k++) {
            const phase = (k / 3 + s * 0.43 + (gx + gy) * 0.11) % 1;
            if (wispTex) {
              const wispMat = new SpriteMaterial({
                map: wispTex,
                color: new Color('#F4F8FC'),
                transparent: true,
                opacity: 0.24,
                depthWrite: false,
                fog: true,
              });
              const puff = new Sprite(wispMat);
              puff.position.set(sx, 1.36, sz);
              puff.scale.set(0.11, 0.09, 1);
              group.add(puff);
              animated.push({
                type: 'smoke',
                isSprite: true,
                mesh: puff,
                mat: wispMat,
                ownMat: wispMat,
                baseX: sx,
                baseY: 1.35,
                baseZ: sz,
                phase,
              });
            } else {
              const smokeMat = p.std('#F1F5F9', 0.96, 0.0, { transparent: true, opacity: 0.26, depthWrite: false });
              const puff = makeMesh(UNIT_SPHERE_12, smokeMat, sx, 1.36, sz, 0.07, 0.06, 0.07, 0, 0, 0, false, false);
              group.add(puff);
              animated.push({
                type: 'smoke',
                isSprite: false,
                mesh: puff,
                mat: smokeMat,
                baseX: sx,
                baseY: 1.35,
                baseZ: sz,
                phase,
              });
            }
          }
        }
      });
      break;
    }

    // =========================================================================
    // 8. SOLAR PLANT (Atlas Row 8 Col 1: 3 Long Continuous Deep-Sapphire PV Array Banks + Steel Trusses + Inverter Station!)
    // =========================================================================
    case 'solar_plant': {
      const pv = tx('solarGrid', null, 0.16, 0.44);
      const rackMat = bm('#6E7D90', 0.4, 0.64);
      const frameAlum = bm('#E2E8F0', 0.3, 0.58);
      const pad = tx('sidewalkConcrete', '#DCE2E8', 0.86);
      const invBlue = pal.std('#2563EB', 0.36, 0.28);

      b.box(lawn, 0, 0.05, 0, 0.9, 0.018, 0.9, 0, 0, 0, false, true);
      b.box(pad, 0, 0.06, 0, 0.82, 0.018, 0.82, 0, 0, 0, false, true);

      // 3 continuous full-row tilted deep-sapphire solar array banks (matches Atlas Row 8 Col 1!)
      const rows = [
        { pz: 0.24, cols: [-0.26, 0.0, 0.26] },
        { pz: -0.02, cols: [-0.26, 0.0, 0.26] },
        { pz: -0.27, cols: [-0.26, -0.02] },
      ];
      for (const row of rows) {
        const minX = row.cols[0] - 0.1;
        const maxX = row.cols[row.cols.length - 1] + 0.1;
        const rowW = maxX - minX;
        const midX = (minX + maxX) * 0.5;
        // Concrete foundation curb strip & longitudinal steel torque tube
        b.box(concrete, midX, 0.072, row.pz, rowW + 0.04, 0.018, 0.06, 0, 0, 0, false, true);
        b.box(rackMat, midX, 0.135, row.pz, rowW, 0.018, 0.022);
        for (const px of row.cols) {
          // Angled A-frame steel support legs
          b.strut(rackMat, [px - 0.07, 0.075, row.pz - 0.055], [px - 0.07, 0.165, row.pz - 0.02], 0.008);
          b.strut(rackMat, [px + 0.07, 0.075, row.pz - 0.055], [px + 0.07, 0.165, row.pz - 0.02], 0.008);
          b.strut(rackMat, [px - 0.07, 0.075, row.pz + 0.045], [px - 0.07, 0.125, row.pz + 0.02], 0.008);
          b.strut(rackMat, [px + 0.07, 0.075, row.pz + 0.045], [px + 0.07, 0.125, row.pz + 0.02], 0.008);
          // Wide framed tilted photovoltaic panel module
          b.box(frameAlum, px, 0.155, row.pz, 0.244, 0.016, 0.21, 0, 0.48, 0);
          b.box(pv, px, 0.163, row.pz + 0.004, 0.228, 0.008, 0.194, 0, 0.48, 0);
        }
      }

      // Crisp white-and-blue inverter control substation building with cooling vents & blue accent band
      b.box(whiteMat, 0.27, 0.16, -0.25, 0.25, 0.19, 0.22);
      b.box(invBlue, 0.27, 0.242, -0.25, 0.264, 0.024, 0.234);
      b.box(roofMat, 0.27, 0.262, -0.25, 0.26, 0.018, 0.23);
      // Louvered equipment doors & windows on front & sides
      b.box(coolWin, 0.27, 0.17, -0.136, 0.14, 0.065, 0.01);
      b.box(rackMat, 0.398, 0.155, -0.25, 0.01, 0.095, 0.12);
      b.box(rackMat, 0.22, 0.292, -0.25, 0.075, 0.042, 0.075);
      b.box(rackMat, 0.32, 0.292, -0.25, 0.065, 0.038, 0.065);
      break;
    }

    // =========================================================================
    // 9. FUSION DOME (Atlas Row 7 Col 2: Pearl-White Ribbed Magnetic-Confinement Dome + Cyan Rings + Twin Pods)
    // =========================================================================
    case 'fusion_dome': {
      const plasma = pal.std('#22D3EE', 0.14, 0.28, { emissive: '#06B6D4', emissiveIntensity: 0.95, beacon: true });
      const teal = bm('#149898', 0.3, 0.5, 1.3);
      const pearl = bm('#F2F6FA', 0.28, 0.34, 1.35);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Stepped circular white concrete plaza
      b.cyl(stoneMat, -0.06, 0.07, -0.06, 0.39, 0.03, 18, 0, 0, 0, false, true);
      b.cyl(pearl, -0.06, 0.125, -0.06, 0.35, 0.09, 18);
      // Main pearl-white magnetic confinement dome
      b.sphere(pearl, -0.06, 0.22, -0.06, 0.62, 0.52, 0.62);
      // Vertical structural rib arches hugging the dome
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 6;
        b.torus(teal, -0.06, 0.22, -0.06, 0.635, 0.535, 0.12, a, 0, 0);
      }
      // Concentric glowing cyan plasma containment coils + apex emitter ring
      b.torus(plasma, -0.06, 0.26, -0.06, 0.61, 0.61, 0.22, 0, Math.PI / 2, 0, false, false);
      b.torus(teal, -0.06, 0.36, -0.06, 0.48, 0.48, 0.18, 0, Math.PI / 2, 0, false, false);
      b.torus(plasma, -0.06, 0.445, -0.06, 0.26, 0.26, 0.16, 0, Math.PI / 2, 0, false, false);
      b.cyl(plasma, -0.06, 0.47, -0.06, 0.085, 0.025, 12, 0, 0, 0, false, false);

      // Twin flanking spherical containment pods linked by coolant conduits
      const pods = [[0.27, 0.17, 0.26], [0.1, 0.32, 0.23]];
      for (const [px, pz, dia] of pods) {
        b.cyl(pearl, px, 0.09, pz, dia * 0.52, 0.06, 12);
        b.sphere(pearl, px, 0.18, pz, dia);
        b.torus(plasma, px, 0.18, pz, dia * 1.02, dia * 1.02, 0.14, 0, Math.PI / 2, 0, false, false);
        b.strut(pearl, [-0.06, 0.16, -0.06], [px, 0.16, pz], 0.028);
      }
      break;
    }

    // =========================================================================
    // 10. WATER TOWER (Atlas Row 3 Col 1: Open X-Braced 4-Leg Steel Lattice Trestle + LatheGeometry Tank!)
    // =========================================================================
    case 'water_tower': {
      const tankBlue = pal.std('#2158C6', 0.26, 0.4, { envMapIntensity: 1.25 });
      const trussMat = bm('#8697AA', 0.38, 0.64, 1.3);
      const catwalk = pal.std('#CBD5E1', 0.42, 0.48);

      b.box(lawn, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // Concrete corner footings + small pump house
      for (const [fx, fz] of [[-0.17, -0.17], [0.17, -0.17], [0.17, 0.17], [-0.17, 0.17]]) {
        b.box(concrete, fx, 0.075, fz, 0.07, 0.04, 0.07);
      }
      b.box(whiteMat, -0.25, 0.115, 0.24, 0.18, 0.11, 0.14);
      b.box(concrete, -0.25, 0.176, 0.24, 0.195, 0.016, 0.155);

      // True open 4-leg tapered X-braced 3D steel lattice trestle + central riser pipe!
      b.addLatticeTower(trussMat, 0, 0.08, 0, 0.17, 0.125, 0.68, 3, 0.013, 0.0075);
      b.cyl(trussMat, 0, 0.42, 0, 0.032, 0.68, 10);

      // LatheGeometry rounded ellipsoidal municipal tank + blue collar + wrap-around catwalk rail
      b.addGeo(ellipsoidTankGeo(), whiteMat, 0, 0.64, 0);
      b.cyl(tankBlue, 0, 0.935, 0, 0.224, 0.11, 18);
      b.cone(tankBlue, 0, 1.06, 0, 0.238, 0.14, false);
      b.cyl(trussMat, 0, 1.155, 0, 0.008, 0.07, 6);
      // Maintenance catwalk ring & safety handrail
      b.torus(catwalk, 0, 0.785, 0, 0.51, 0.51, 0.1, 0, Math.PI / 2, 0);
      b.torus(trussMat, 0, 0.835, 0, 0.52, 0.52, 0.055, 0, Math.PI / 2, 0);
      break;
    }

    // =========================================================================
    // 11. WATER PUMP (Atlas Row 6 Col 2: Gleaming Silver Sphere Vessel + Ribbed Silos + Vivid Turquoise Clarifiers + Control House!)
    // =========================================================================
    case 'water_pump': {
      const silver = bm('#E2EAF2', 0.22, 0.76, 1.45);
      const darkSteel = bm('#4B596A', 0.38, 0.68);
      const pipe = bm('#9BA8B8', 0.3, 0.7);
      const basinWall = wc('#EBEEF2', 0.76);
      const vividWater = poolCyan;
      const blueTrim = pal.std('#0284C7', 0.34, 0.3);

      b.box(lawn, 0, 0.05, 0, 0.9, 0.018, 0.9, 0, 0, 0, false, true);
      b.box(concrete, 0, 0.06, 0, 0.84, 0.02, 0.84, 0, 0, 0, false, true);
      // Gleaming metallic silver spherical pressure vessel with equatorial steel flange ring & braced legs
      b.sphere(silver, 0.05, 0.37, -0.17, 0.37);
      b.torus(darkSteel, 0.05, 0.37, -0.17, 0.378, 0.378, 0.075, 0, Math.PI / 2, 0);
      b.cyl(blueTrim, 0.05, 0.56, -0.17, 0.036, 0.04, 10);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + Math.PI / 6;
        b.strut(darkSteel, [0.05 + Math.cos(a) * 0.14, 0.07, -0.17 + Math.sin(a) * 0.14], [0.05 + Math.cos(a) * 0.11, 0.3, -0.17 + Math.sin(a) * 0.11], 0.013);
      }
      // Twin ribbed silver filter silos + overhead pipe manifold + valves
      b.cyl(silver, -0.27, 0.25, -0.15, 0.11, 0.38, 16);
      b.sphere(silver, -0.27, 0.44, -0.15, 0.215, 0.085, 0.215);
      b.torus(darkSteel, -0.27, 0.24, -0.15, 0.228, 0.228, 0.065, 0, Math.PI / 2, 0);
      b.torus(darkSteel, -0.27, 0.36, -0.15, 0.228, 0.228, 0.065, 0, Math.PI / 2, 0);
      b.cyl(silver, -0.15, 0.21, -0.31, 0.088, 0.28, 14);
      b.sphere(silver, -0.15, 0.35, -0.31, 0.172, 0.07, 0.172);
      b.strut(pipe, [-0.27, 0.36, -0.15], [0.05, 0.36, -0.17], 0.02);
      b.strut(pipe, [0.05, 0.23, -0.17], [0.24, 0.23, 0.06], 0.02);
      b.strut(blueTrim, [-0.16, 0.14, 0.02], [-0.16, 0.14, 0.22], 0.018);

      // Detailed white-and-blue pump control house with 4-side framed windows & roof HVAC
      b.box(whiteMat, 0.27, 0.175, 0.07, 0.27, 0.23, 0.28);
      b.box(blueTrim, 0.27, 0.288, 0.07, 0.288, 0.028, 0.298);
      b.box(darkSteel, 0.27, 0.31, 0.07, 0.23, 0.02, 0.24);
      b.box(coolWin, 0.27, 0.195, 0.215, 0.17, 0.072, 0.01);
      b.box(coolWin, 0.27, 0.195, -0.075, 0.15, 0.068, 0.01);
      b.box(coolWin, 0.41, 0.195, 0.07, 0.01, 0.072, 0.16);

      // Twin prominent circular vivid-turquoise sedimentation clarifiers + animated rotating steel skimmer bridges!
      const basins = [[-0.17, 0.22], [0.12, 0.27]];
      for (const [bx, bz] of basins) {
        b.cyl(basinWall, bx, 0.105, bz, 0.168, 0.095, 20);
        b.cyl(vividWater, bx, 0.156, bz, 0.148, 0.016, 20, 0, 0, 0, false, true);
        b.torus(basinWall, bx, 0.156, bz, 0.326, 0.326, 0.06, 0, Math.PI / 2, 0);
        b.cyl(whiteMat, bx, 0.172, bz, 0.028, 0.044, 10);
      }
      b.addAnimated((group, p, animated, gx, gy) => {
        const armMat = p.std('#E2E8F0', 0.42, 0.48);
        for (let i = 0; i < basins.length; i++) {
          const [bx, bz] = basins[i];
          const arm = makeMesh(UNIT_BOX, armMat, bx, 0.186, bz, 0.285, 0.016, 0.028);
          group.add(arm);
          animated.push({ type: 'skimmer', mesh: arm, phase: i * 1.6 + gx * 0.4 + gy * 0.7 });
        }
      });
      break;
    }

    // =========================================================================
    // 12. WATER PLANT (Atlas Row 5 Col 2: 5 Gleaming Silver Silos + 3 Clarifiers w/ Skimmers + Blue-Roof Pump House!)
    // =========================================================================
    case 'water_plant': {
      const silver = bm('#E0E8F0', 0.24, 0.74, 1.45);
      const pipe = bm('#9BA8B8', 0.32, 0.66);
      const blueRoof = ms('#4278DE', 0.52, 0.2);

      b.box(concrete, 0, 0.052, 0, 0.88, 0.02, 0.88, 0, 0, 0, false, true);
      // 5 tall gleaming silver filtration silos with domed tops & interconnecting pipes
      const silos = [
        [-0.31, -0.22, 0.5],
        [-0.14, -0.3, 0.58],
        [0.03, -0.22, 0.56],
        [-0.16, -0.1, 0.45],
        [0.18, -0.27, 0.48],
      ];
      for (const [sx, sz, sh] of silos) {
        b.cyl(silver, sx, 0.06 + sh * 0.5, sz, 0.092, sh, 14);
        b.sphere(silver, sx, 0.06 + sh, sz, 0.182, 0.085, 0.182);
        b.torus(pipe, sx, 0.06 + sh * 0.65, sz, 0.194, 0.194, 0.06, 0, Math.PI / 2, 0);
      }
      b.strut(pipe, [-0.31, 0.42, -0.22], [-0.14, 0.46, -0.3], 0.015);
      b.strut(pipe, [-0.14, 0.46, -0.3], [0.03, 0.46, -0.22], 0.015);
      b.strut(pipe, [0.03, 0.44, -0.22], [0.18, 0.4, -0.27], 0.015);

      // 3 circular turquoise aeration clarifiers with animated rotating skimmer bridges!
      const basins = [[-0.22, 0.18], [0.04, 0.11], [0.06, 0.33]];
      for (const [bx, bz] of basins) {
        b.cyl(whiteMat, bx, 0.098, bz, 0.142, 0.084, 18);
        b.cyl(poolCyan, bx, 0.146, bz, 0.124, 0.014, 18, 0, 0, 0, false, true);
        b.cyl(whiteMat, bx, 0.16, bz, 0.022, 0.038, 10);
      }
      b.addAnimated((group, p, animated, gx, gy) => {
        const armMat = p.std('#E2E8F0', 0.45, 0.42);
        for (let i = 0; i < basins.length; i++) {
          const [bx, bz] = basins[i];
          const arm = makeMesh(UNIT_BOX, armMat, bx, 0.172, bz, 0.24, 0.014, 0.024);
          group.add(arm);
          animated.push({ type: 'skimmer', mesh: arm, phase: i * 1.1 + gx * 0.5 + gy * 0.3 });
        }
      });

      // Crisp white filtration pump house with pitched royal-blue gable roof
      b.box(whiteMat, 0.31, 0.165, 0.06, 0.22, 0.21, 0.3);
      b.addGeo(gableRoofGeo(0.33, 0.095, 0.25), blueRoof, 0.31, 0.27, 0.06, 1, 1, 1, Math.PI / 2);
      b.box(coolWin, 0.31, 0.18, 0.214, 0.14, 0.065, 0.01);
      break;
    }

    default:
      return false;
  }
  return true;
}
