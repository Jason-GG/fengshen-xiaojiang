// True-3D procedural PBR architectural catalog for all 9 Roman Imperium Military & Defense structures
// Modeled 1-to-1 after the illustrated Roman Imperium 2.5D sprites with pitched roofs, classical pediments,
// vaulted arches, dynamic wallMask connectivity, Mediterranean cypresses, warm night braziers & legionary life
import {
  UNIT_ARCH,
  gableRoofGeo,
  pedimentGeo,
  mansardFrustumGeo,
  archVaultGeo,
} from './primitives.js';

function addBrazier(b, bronze, fireGlow, x, y, z, scale = 1) {
  b.cyl(bronze, x, y + 0.045 * scale, z, 0.024 * scale, 0.09 * scale, 8);
  b.cyl(bronze, x, y + 0.095 * scale, z, 0.046 * scale, 0.026 * scale, 8);
  b.sphere(fireGlow, x, y + 0.125 * scale, z, 0.052 * scale, 0.068 * scale, 0.052 * scale, false, false);
}

function addBannerPole(b, goldMat, crimsonBanner, x, y, z, h = 0.42, dirX = 1, w = 0.18, bh = 0.14) {
  b.cyl(goldMat, x, y + h * 0.5, z, 0.013, h, 6);
  b.sphere(goldMat, x, y + h + 0.02, z, 0.036, 0.036, 0.036, false, false);
  b.box(crimsonBanner, x + dirX * (w * 0.5 + 0.01), y + h - bh * 0.65, z, w, bh, 0.018);
  b.box(goldMat, x + dirX * (w * 0.5 + 0.01), y + h - bh * 1.15, z, w * 0.85, 0.016, 0.022);
}

function addHorse(b, coatMat, maneMat, saddleMat, x, y, z, ry = 0, sc = 1) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  const pt = (lx, ly, lz) => [x + (lx * c + lz * s) * sc, y + ly * sc, z + (-lx * s + lz * c) * sc];
  // Body
  let p = pt(0, 0.088, 0);
  b.box(coatMat, p[0], p[1], p[2], 0.054 * sc, 0.052 * sc, 0.125 * sc, ry);
  // Saddle cloth
  p = pt(0, 0.114, -0.005);
  b.box(saddleMat, p[0], p[1], p[2], 0.06 * sc, 0.014 * sc, 0.056 * sc, ry);
  // Neck & head
  p = pt(0, 0.124, 0.062);
  b.box(coatMat, p[0], p[1], p[2], 0.034 * sc, 0.062 * sc, 0.038 * sc, ry, 0.35, 0);
  p = pt(0, 0.15, 0.086);
  b.box(coatMat, p[0], p[1], p[2], 0.03 * sc, 0.03 * sc, 0.052 * sc, ry, 0.25, 0);
  p = pt(0, 0.132, 0.044);
  b.box(maneMat, p[0], p[1], p[2], 0.014 * sc, 0.055 * sc, 0.022 * sc, ry, 0.32, 0);
  // Tail
  p = pt(0, 0.085, -0.072);
  b.box(maneMat, p[0], p[1], p[2], 0.018 * sc, 0.058 * sc, 0.018 * sc, ry, -0.35, 0);
  // Four legs
  for (const lx of [-0.018, 0.018]) {
    for (const lz of [-0.044, 0.044]) {
      p = pt(lx, 0.036, lz);
      b.cyl(coatMat, p[0], p[1], p[2], 0.009 * sc, 0.072 * sc, 6, ry, 0, 0, false, false);
    }
  }
}

export function buildMilitaryStructure(b, pal, id, lv, shared, opts = {}) {
  const { as, bm, wc, st, tx, whiteMat, creamMat, stoneMat, steelMat, goldMat, poolCyan, lawn } = shared;
  const travertine = as('#EFE4CE', 0.74, 0.03, 0.78, 0.022);
  const warmStone = as('#DFD0B5', 0.78, 0.03, 0.74, 0.024);
  const darkStone = as('#A79C8A', 0.84, 0.04, 0.68, 0.026);
  const romanTile = st('#C2412D', 0.68, 0.05, 0.02, 0.82);
  const crimsonBanner = st('#C81E28', 0.64, 0.05);
  const timber = wc('#8B5A2B', 0.84, 0.03);
  const darkTimber = wc('#5A371A', 0.88, 0.03);
  const bronze = bm('#CD8F35', 0.28, 0.74, 1.45);
  const iron = bm('#3F4856', 0.4, 0.7, 1.25);
  const darkArch = pal.std('#25201B', 0.92, 0.05);
  const fireGlow = pal.std('#FB923C', 0.16, 0.06, {
    emissive: '#F97316',
    emissiveIntensity: 1.35,
    nightWindow: true,
    baseEmissive: 0.65,
    nightScale: 1.15,
  });

  // =========================================================================
  // 1. CITY WALL (1x1 Dynamic Connecting Roman Travertine Curtain Wall & Corner Bastion)
  // =========================================================================
  if (id === 'city_wall') {
    const mask = opts.wallMask || 0;
    const hasN = (mask & 1) !== 0; // -Z
    const hasE = (mask & 2) !== 0; // +X
    const hasS = (mask & 4) !== 0; // +Z
    const hasW = (mask & 8) !== 0; // -X
    const straightNS = (hasN || hasS) && !hasE && !hasW;
    const straightEW = (hasE || hasW) && !hasN && !hasS;
    const isBastion = !straightNS && !straightEW;
    const h = lv >= 3 ? 0.54 : lv === 2 ? 0.46 : 0.36;

    if (lv === 1) {
      // Lv.1 Reinforced timber-and-stone Roman frontier palisade
      const buildPalisadeSeg = (cx, cz, alongX, len) => {
        b.box(darkStone, cx, 0.09, cz, alongX ? len : 0.38, 0.1, alongX ? 0.38 : len);
        const count = Math.max(3, Math.round(len / 0.12));
        for (let i = 0; i < count; i++) {
          const u = -len * 0.42 + (count > 1 ? (i / (count - 1)) * len * 0.84 : 0);
          const px = alongX ? cx + u : cx;
          const pz = alongX ? cz : cz + u;
          b.cyl(timber, px, 0.24, pz, 0.045, 0.28, 6);
          b.cone(darkTimber, px, 0.41, pz, 0.047, 0.08, false);
        }
        b.box(darkTimber, cx, 0.24, cz, alongX ? len * 0.94 : 0.12, 0.048, alongX ? 0.12 : len * 0.94);
      };
      if (straightEW) buildPalisadeSeg(0, 0, true, 0.96);
      else if (straightNS) buildPalisadeSeg(0, 0, false, 0.96);
      else {
        b.box(darkStone, 0, 0.12, 0, 0.56, 0.16, 0.56);
        b.box(timber, 0, 0.3, 0, 0.46, 0.24, 0.46);
        b.box(darkTimber, 0, 0.44, 0, 0.54, 0.05, 0.54);
        if (hasN) buildPalisadeSeg(0, -0.34, false, 0.32);
        if (hasS) buildPalisadeSeg(0, 0.34, false, 0.32);
        if (hasE) buildPalisadeSeg(0.34, 0, true, 0.32);
        if (hasW) buildPalisadeSeg(-0.34, 0, true, 0.32);
      }
      return true;
    }

    const buildWallSpan = (cx, cz, alongX, len) => {
      const thick = 0.44;
      const sx = alongX ? len : thick;
      const sz = alongX ? thick : len;
      // Battered stone base & main travertine wall
      b.box(darkStone, cx, 0.085, cz, sx + (alongX ? 0 : 0.06), 0.09, sz + (alongX ? 0.06 : 0));
      b.box(travertine, cx, 0.12 + h * 0.46, cz, sx, h * 0.92, sz);
      // Corbelled stone parapet cornice & timber sentry walkway
      b.box(warmStone, cx, 0.12 + h * 0.93, cz, sx + (alongX ? 0 : 0.07), 0.048, sz + (alongX ? 0.07 : 0));
      b.box(timber, cx, 0.12 + h * 0.96, cz, sx * (alongX ? 0.98 : 0.56), 0.02, sz * (alongX ? 0.56 : 0.98));
      // Crisp crenellated merlons on both outer parapets
      const merlons = Math.max(2, Math.round(len / 0.22));
      for (let i = 0; i < merlons; i++) {
        const u = merlons === 1 ? 0 : -len * 0.38 + (i / (merlons - 1)) * len * 0.76;
        for (const side of [-1, 1]) {
          const mx = alongX ? cx + u : cx + side * (thick * 0.5 - 0.025);
          const mz = alongX ? cz + side * (thick * 0.5 - 0.025) : cz + u;
          b.box(travertine, mx, 0.12 + h + 0.055, mz, alongX ? 0.11 : 0.085, 0.11, alongX ? 0.085 : 0.11);
          b.box(warmStone, mx, 0.12 + h + 0.115, mz, alongX ? 0.125 : 0.098, 0.018, alongX ? 0.098 : 0.125);
        }
      }
      // Rhythmic lower stone buttress piers + bronze shield emblem
      if (len >= 0.6) {
        for (const u of [-0.28, 0.28]) {
          for (const side of [-1, 1]) {
            const bx = alongX ? cx + u : cx + side * (thick * 0.5 + 0.018);
            const bz = alongX ? cz + side * (thick * 0.5 + 0.018) : cz + u;
            b.box(warmStone, bx, 0.12 + h * 0.36, bz, alongX ? 0.09 : 0.045, h * 0.72, alongX ? 0.045 : 0.09);
          }
        }
        const ex = alongX ? cx : cx + (thick * 0.5 + 0.018);
        const ez = alongX ? cz + (thick * 0.5 + 0.018) : cz;
        b.box(bronze, ex, 0.12 + h * 0.56, ez, alongX ? 0.15 : 0.026, 0.15, alongX ? 0.026 : 0.15);
        if (lv >= 3) {
          b.box(crimsonBanner, alongX ? cx + 0.22 : ex, 0.12 + h * 0.52, alongX ? ez : cz + 0.22, alongX ? 0.09 : 0.022, 0.2, alongX ? 0.022 : 0.09);
        }
      }
    };

    if (straightEW) {
      buildWallSpan(0, 0, true, 0.98);
    } else if (straightNS) {
      buildWallSpan(0, 0, false, 0.98);
    } else {
      // Corner / junction / standalone fortified Roman square stone bastion turret
      const bh = h + 0.08;
      b.box(darkStone, 0, 0.095, 0, 0.66, 0.11, 0.66);
      b.box(travertine, 0, 0.14 + bh * 0.48, 0, 0.58, bh * 0.96, 0.58);
      b.box(warmStone, 0, 0.14 + bh, 0, 0.66, 0.055, 0.66);
      b.box(timber, 0, 0.14 + bh + 0.03, 0, 0.48, 0.018, 0.48);
      // 8 perimeter crenellations
      for (const sx of [-0.26, 0, 0.26]) {
        for (const sz of [-0.26, 0, 0.26]) {
          if (sx === 0 && sz === 0) continue;
          b.box(travertine, sx, 0.14 + bh + 0.08, sz, 0.12, 0.11, 0.12);
          b.box(warmStone, sx, 0.14 + bh + 0.14, sz, 0.134, 0.018, 0.134);
        }
      }
      // Bronze eagle shield + crimson banner on front-facing flanks
      b.box(bronze, 0, 0.14 + bh * 0.54, 0.3, 0.16, 0.17, 0.028);
      b.box(crimsonBanner, 0.3, 0.14 + bh * 0.5, 0, 0.026, 0.24, 0.13);
      // Seamless connecting curtain wings to any adjacent walls/gates
      if (hasN) buildWallSpan(0, -0.36, false, 0.32);
      if (hasS) buildWallSpan(0, 0.36, false, 0.32);
      if (hasE) buildWallSpan(0.36, 0, true, 0.32);
      if (hasW) buildWallSpan(-0.36, 0, true, 0.32);
    }
    return true;
  }

  // =========================================================================
  // 2. CITY GATE (1x1 Roman Triumphal Fortress Gatehouse with Vaulted Arch & Portcullis)
  // =========================================================================
  if (id === 'city_gate') {
    const h = lv >= 3 ? 0.74 : lv === 2 ? 0.66 : 0.58;
    // Twin battered stone gate towers
    for (const sx of [-0.34, 0.34]) {
      b.box(darkStone, sx, 0.09, 0, 0.3, 0.1, 0.62);
      b.box(travertine, sx, 0.12 + h * 0.48, 0, 0.26, h * 0.96, 0.56);
      b.box(warmStone, sx, 0.12 + h, 0, 0.31, 0.052, 0.62);
      for (const mz of [-0.24, 0, 0.24]) {
        b.box(travertine, sx, 0.12 + h + 0.075, mz, 0.24, 0.1, 0.11);
      }
      // Twin crimson imperial banners on front & rear facades
      b.box(crimsonBanner, sx, 0.12 + h * 0.52, 0.292, 0.12, 0.26, 0.02);
      b.box(goldMat, sx, 0.12 + h * 0.38, 0.296, 0.12, 0.022, 0.022);
      b.box(crimsonBanner, sx, 0.12 + h * 0.52, -0.292, 0.12, 0.26, 0.02);
    }
    // Central triumphal arch span + curved stone barrel vault
    b.box(travertine, 0, 0.12 + h - 0.12, 0, 0.46, 0.24, 0.5);
    b.box(warmStone, 0, 0.12 + h - 0.01, 0, 0.5, 0.05, 0.56);
    b.addGeo(archVaultGeo(0.22, 0.18, 0.5, 0.04, 14), warmStone, 0, 0.28, 0, 1, 1, 1, Math.PI / 2);
    // Wrought-iron half-raised lattice portcullis
    for (let i = -2; i <= 2; i++) {
      b.box(iron, i * 0.07, 0.33, 0.18, 0.02, 0.24, 0.02);
    }
    for (const py of [0.24, 0.32, 0.4]) {
      b.box(iron, 0, py, 0.18, 0.34, 0.02, 0.022);
    }
    // Golden Roman eagle frieze plaque above arch
    b.box(goldMat, 0, 0.12 + h - 0.1, 0.262, 0.32, 0.095, 0.028);
    b.box(goldMat, 0, 0.12 + h - 0.1, -0.262, 0.32, 0.095, 0.028);
    // Upper parapet merlons across center bridge
    for (const mx of [-0.14, 0, 0.14]) {
      b.box(travertine, mx, 0.12 + h + 0.065, 0.23, 0.09, 0.09, 0.08);
      b.box(travertine, mx, 0.12 + h + 0.065, -0.23, 0.09, 0.09, 0.08);
    }
    return true;
  }

  // =========================================================================
  // 3. WATCH TOWER (1x1 Tall Roman Stone Ballista Watchtower with Timber Gallery & Brazier)
  // =========================================================================
  if (id === 'watch_tower') {
    const h = 0.78 + (lv - 1) * 0.12;
    // Stepped stone foundation + arched oak entry door
    b.box(darkStone, 0, 0.11, 0, 0.66, 0.15, 0.66);
    b.box(warmStone, 0, 0.2, 0, 0.58, 0.05, 0.58);
    b.box(darkTimber, 0, 0.14, 0.335, 0.13, 0.16, 0.025);
    // Tall travertine shaft with corner pilasters & vertical arrow slits
    b.box(travertine, 0, 0.22 + h * 0.5, 0, 0.48, h, 0.48);
    for (const sx of [-0.235, 0.235]) {
      for (const sz of [-0.235, 0.235]) {
        b.box(warmStone, sx, 0.22 + h * 0.5, sz, 0.055, h, 0.055);
      }
    }
    for (const sy of [0.22 + h * 0.36, 0.22 + h * 0.68]) {
      b.box(darkArch, 0, sy, 0.244, 0.04, 0.13, 0.015);
      b.box(darkArch, 0.244, sy, 0, 0.015, 0.13, 0.04);
      b.box(darkArch, 0, sy, -0.244, 0.04, 0.13, 0.015);
      b.box(darkArch, -0.244, sy, 0, 0.015, 0.13, 0.04);
    }
    // Projecting timber corbels & wide crenellated upper fighting gallery
    const topY = 0.22 + h;
    for (const u of [-0.16, 0, 0.16]) {
      b.box(darkTimber, u, topY - 0.02, 0.26, 0.045, 0.06, 0.11);
      b.box(darkTimber, u, topY - 0.02, -0.26, 0.045, 0.06, 0.11);
      b.box(darkTimber, 0.26, topY - 0.02, u, 0.11, 0.06, 0.045);
      b.box(darkTimber, -0.26, topY - 0.02, u, 0.11, 0.06, 0.045);
    }
    b.box(timber, 0, topY + 0.045, 0, 0.68, 0.09, 0.68);
    b.box(travertine, 0, topY + 0.11, 0, 0.64, 0.055, 0.64);
    for (const sx of [-0.28, 0, 0.28]) {
      for (const sz of [-0.28, 0, 0.28]) {
        if (sx === 0 && sz === 0) continue;
        b.box(travertine, sx, topY + 0.175, sz, 0.115, 0.1, 0.115);
      }
    }
    // Detailed Roman torsion scorpion ballista + night signal brazier + crimson war flag
    b.cyl(darkTimber, 0, topY + 0.18, 0, 0.065, 0.08, 8);
    b.box(timber, 0, topY + 0.23, 0.02, 0.085, 0.06, 0.42);
    b.box(bronze, 0, topY + 0.24, 0.14, 0.44, 0.042, 0.065);
    b.box(iron, 0, topY + 0.26, 0.16, 0.025, 0.022, 0.38);
    addBrazier(b, bronze, fireGlow, -0.2, topY + 0.13, 0.2, 0.85);
    addBannerPole(b, goldMat, crimsonBanner, 0.22, topY + 0.13, -0.2, 0.44, 1, 0.2, 0.14);
    // Corner cypress shrubs on plinth
    b.addMiniTree(-0.36, 0.05, 0.34, 0.55, 'cypress');
    b.addMiniTree(0.36, 0.05, -0.34, 0.52, 'cypress');
    return true;
  }

  // =========================================================================
  // 4. TREASURY VAULT (1x1 Imperial Roman Marble & Ribbed Gold Dome Vault)
  // =========================================================================
  if (id === 'treasury_vault') {
    // Stepped classical marble podium
    b.box(darkStone, 0, 0.075, 0, 0.86, 0.07, 0.86);
    b.box(warmStone, 0, 0.13, 0, 0.78, 0.055, 0.78);
    b.box(whiteMat, 0, 0.37, -0.02, 0.66, 0.42, 0.62);
    // Front 4-column Corinthian portico + sculpted triangular pediment
    for (const cx of [-0.24, -0.08, 0.08, 0.24]) {
      b.cyl(creamMat, cx, 0.36, 0.34, 0.032, 0.4, 10);
      b.box(goldMat, cx, 0.565, 0.34, 0.078, 0.024, 0.078);
    }
    b.box(travertine, 0, 0.59, 0.34, 0.64, 0.045, 0.12);
    b.addGeo(pedimentGeo(0.64, 0.14, 0.12), creamMat, 0, 0.61, 0.34);
    // Ornate gilded double vault doors
    b.box(bronze, 0, 0.31, 0.295, 0.24, 0.3, 0.03);
    b.box(goldMat, 0, 0.31, 0.31, 0.2, 0.26, 0.018);
    // Entablature, drum & gleaming ribbed golden hemispherical dome
    b.box(travertine, 0, 0.6, -0.02, 0.74, 0.06, 0.7);
    b.cyl(creamMat, 0, 0.67, -0.02, 0.29, 0.09, 16);
    b.sphere(lv >= 2 ? goldMat : bronze, 0, 0.71, -0.02, 0.56, 0.42, 0.56);
    for (let i = 0; i < 6; i++) {
      b.addGeo(UNIT_ARCH, goldMat, 0, 0.71, -0.02, 0.57, 0.43, 0.04, (i * Math.PI) / 6);
    }
    b.cyl(goldMat, 0, 0.94, -0.02, 0.032, 0.08, 8);
    b.sphere(goldMat, 0, 0.99, -0.02, 0.085, 0.085, 0.085);
    b.addMiniTree(-0.37, 0.05, 0.35, 0.45, 'oak');
    b.addMiniTree(0.37, 0.05, 0.35, 0.45, 'oak');
    return true;
  }

  // =========================================================================
  // 5. SIEGE BASTION (2x2 Heavy Roman Fortress Citadel with 4 Corner Turrets & Torsion Catapult)
  // =========================================================================
  if (id === 'siege_bastion') {
    b.addContactAo(0, 0.048, 0, 1.84, 1.84, 0.36);
    // Massive battered stone base keep + upper fortress fighting deck
    b.addGeo(mansardFrustumGeo(1.58, 1.58, 1.78, 1.78, 0.26), darkStone, 0, 0.044, 0);
    b.box(travertine, 0, 0.48, 0, 1.48, 0.36, 1.48);
    b.box(warmStone, 0, 0.68, 0, 1.56, 0.055, 1.56);
    // Arched armored gatehouse door on front facade
    b.box(darkTimber, 0, 0.24, 0.75, 0.28, 0.3, 0.06);
    b.addGeo(archVaultGeo(0.16, 0.14, 0.08, 0.03, 12), warmStone, 0, 0.34, 0.75, 1, 1, 1, Math.PI / 2);
    // Four towering crenellated corner turrets with arrow slits & banners
    for (const sx of [-0.68, 0.68]) {
      for (const sz of [-0.68, 0.68]) {
        b.box(travertine, sx, 0.56, sz, 0.38, 0.66, 0.38);
        b.box(warmStone, sx, 0.91, sz, 0.44, 0.055, 0.44);
        for (const ox of [-0.15, 0.15]) {
          for (const oz of [-0.15, 0.15]) {
            b.box(travertine, sx + ox, 0.985, sz + oz, 0.11, 0.1, 0.11);
          }
        }
        b.box(darkArch, sx, 0.62, sz + (sz > 0 ? 0.195 : -0.195), 0.045, 0.16, 0.015);
        b.box(crimsonBanner, sx, 0.64, sz + (sz > 0 ? 0.2 : -0.2), 0.13, 0.26, 0.02);
      }
    }
    // Perimeter parapet merlons between turrets
    for (const u of [-0.24, 0, 0.24]) {
      b.box(travertine, u, 0.75, 0.72, 0.13, 0.1, 0.09);
      b.box(travertine, u, 0.75, -0.72, 0.13, 0.1, 0.09);
      b.box(travertine, 0.72, 0.75, u, 0.09, 0.1, 0.13);
      b.box(travertine, -0.72, 0.75, u, 0.09, 0.1, 0.13);
    }
    // Heavy central oak & bronze torsion onager catapult + boulder ammo stacks + braziers
    b.box(darkTimber, 0, 0.76, 0, 0.68, 0.1, 0.84);
    b.box(timber, -0.25, 0.98, 0.08, 0.09, 0.4, 0.12);
    b.box(timber, 0.25, 0.98, 0.08, 0.09, 0.4, 0.12);
    b.box(bronze, 0, 1.14, 0.08, 0.6, 0.08, 0.12);
    b.box(timber, 0, 1.04, -0.08, 0.09, 0.74, 0.09, 0, -0.58, 0);
    b.cyl(bronze, 0, 1.32, -0.34, 0.13, 0.06, 10, 0, -0.58, 0);
    b.sphere(darkStone, 0, 1.34, -0.36, 0.22, 0.22, 0.22);
    for (const [ax, az] of [[0.42, 0.38], [0.54, 0.38], [0.48, 0.28], [-0.46, 0.36]]) {
      b.sphere(darkStone, ax, 0.75, az, 0.13, 0.13, 0.13);
    }
    addBrazier(b, bronze, fireGlow, -0.44, 0.71, -0.42, 0.9);
    addBrazier(b, bronze, fireGlow, 0.44, 0.71, -0.42, 0.9);
    return true;
  }

  // =========================================================================
  // 6. BARRACKS (2x2 U-Shaped Roman Legionary Castrum with Terracotta Gables, Cloisters & Aquila)
  // =========================================================================
  if (id === 'barracks') {
    b.box(warmStone, 0, 0.06, 0, 1.84, 0.04, 1.84, 0, 0, 0, false, true);
    // Main rear hall + pitched terracotta gable roof + front colonnade
    b.box(travertine, 0, 0.27, -0.56, 1.66, 0.38, 0.54);
    b.addGeo(gableRoofGeo(1.74, 0.26, 0.62, 2.4), romanTile, 0, 0.46, -0.56);
    for (let i = -3; i <= 3; i++) {
      b.cyl(creamMat, i * 0.23, 0.26, -0.26, 0.028, 0.36, 8);
    }
    // Left & right castrum wings with pitched terracotta roofs
    for (const side of [-1, 1]) {
      const wx = side * 0.63;
      b.box(travertine, wx, 0.24, 0.22, 0.44, 0.32, 0.98);
      b.addGeo(gableRoofGeo(1.04, 0.22, 0.52, 2.4), romanTile, wx, 0.4, 0.22, 1, 1, 1, Math.PI / 2);
      for (const cz of [-0.14, 0.1, 0.34, 0.58]) {
        b.cyl(creamMat, side * 0.39, 0.24, cz, 0.025, 0.3, 8);
      }
    }
    // Central marble pedestal + golden Aquila eagle standard + legionary shields & guards
    b.cyl(darkStone, 0, 0.11, 0.16, 0.24, 0.07, 12);
    addBannerPole(b, goldMat, crimsonBanner, 0, 0.14, 0.16, 0.72, 1, 0.26, 0.18);
    b.box(goldMat, 0, 0.9, 0.16, 0.16, 0.07, 0.04);
    // Red-and-gold scutum shield rack & sparring dummy
    b.box(timber, -0.22, 0.15, 0.56, 0.26, 0.14, 0.05);
    for (const sx of [-0.3, -0.22, -0.14]) {
      b.box(crimsonBanner, sx, 0.15, 0.59, 0.06, 0.12, 0.018);
      b.box(goldMat, sx, 0.15, 0.6, 0.022, 0.04, 0.01);
    }
    b.addPerson(0.18, 0.08, 0.48, -0.6, '#B91C1C', '#78350F', '#F5CBA7', '#B45309', 0.85, 'stand');
    b.addPerson(-0.18, 0.08, 0.24, 0.8, '#B91C1C', '#78350F', '#FDE2C4', '#B45309', 0.85, 'walk');
    // Flanking Mediterranean cypresses & corner braziers
    for (const [tx, tz] of [[-0.84, -0.8], [0.84, -0.8], [-0.84, 0.8], [0.84, 0.8]]) {
      b.addMiniTree(tx, 0.08, tz, 0.82, 'cypress');
    }
    addBrazier(b, bronze, fireGlow, -0.34, 0.08, 0.78, 0.85);
    addBrazier(b, bronze, fireGlow, 0.34, 0.08, 0.78, 0.85);
    return true;
  }

  // =========================================================================
  // 7. CAVALRY STABLE (2x2 Roman Equestrian Barns, Golden Sand Paddock & Warhorses)
  // =========================================================================
  if (id === 'cavalry_stable') {
    const sandMat = tx('sandShore', '#E3C996', 0.9, 0.02);
    const hayMat = pal.std('#EAB308', 0.86, 0.02);
    const coatBay = pal.std('#7C3F1D', 0.74, 0.04);
    const coatWhite = pal.std('#F3EFE6', 0.72, 0.03);
    const maneDark = pal.std('#291B12', 0.88, 0.02);

    b.box(lawn, 0, 0.055, 0, 1.84, 0.03, 1.84, 0, 0, 0, false, true);
    // Main rear Roman horse barn + side hayloft wing with pitched terracotta roofs
    b.box(travertine, 0.06, 0.27, -0.52, 1.56, 0.38, 0.6);
    b.addGeo(gableRoofGeo(1.66, 0.28, 0.68, 2.4), romanTile, 0.06, 0.46, -0.52);
    b.box(travertine, -0.62, 0.24, 0.14, 0.44, 0.32, 0.84);
    b.addGeo(gableRoofGeo(0.92, 0.22, 0.52, 2.4), romanTile, -0.62, 0.4, 0.14, 1, 1, 1, Math.PI / 2);
    // Arched oak horse stall doors
    for (const sx of [-0.4, -0.1, 0.2, 0.5]) {
      b.box(darkTimber, sx, 0.22, -0.21, 0.2, 0.25, 0.035);
      b.addGeo(archVaultGeo(0.11, 0.08, 0.04, 0.022, 10), warmStone, sx, 0.31, -0.21, 1, 1, 1, Math.PI / 2);
    }
    // Golden sand riding & jousting paddock + carved timber paddock rails
    b.box(sandMat, 0.2, 0.074, 0.32, 1.18, 0.028, 0.94, 0, 0, 0, false, true);
    b.addPicketFence(timber, -0.38, 0.78, 0.78, 0.78, 0.085, 0.11, 0.14);
    b.addPicketFence(timber, 0.78, -0.14, 0.78, 0.78, 0.085, 0.11, 0.14);
    b.addPicketFence(timber, -0.38, -0.14, -0.38, 0.78, 0.085, 0.11, 0.14);
    // Sculpted Roman warhorses in the paddock + stone water trough + golden hay bales
    addHorse(b, coatBay, maneDark, crimsonBanner, 0.08, 0.088, 0.34, 0.65, 1.18);
    addHorse(b, coatWhite, maneDark, goldMat, 0.44, 0.088, 0.18, -1.1, 1.15);
    b.box(darkStone, -0.22, 0.12, 0.05, 0.22, 0.07, 0.1);
    b.box(poolCyan, -0.22, 0.155, 0.05, 0.18, 0.014, 0.07);
    b.box(hayMat, 0.62, 0.13, -0.02, 0.14, 0.09, 0.11);
    b.box(hayMat, 0.56, 0.13, 0.1, 0.13, 0.08, 0.1);
    addBannerPole(b, bronze, crimsonBanner, -0.38, 0.08, -0.16, 0.58, 1, 0.22, 0.14);
    addBannerPole(b, bronze, crimsonBanner, 0.78, 0.08, -0.16, 0.58, -1, 0.22, 0.14);
    b.addMiniTree(-0.82, 0.07, 0.72, 0.85, 'oak');
    b.addMiniTree(0.84, 0.07, -0.78, 0.86, 'cypress');
    return true;
  }

  // =========================================================================
  // 8. SIEGE WORKSHOP (2x2 Roman Siege Engineering Foundry, Forge Chimney, Crane & Battering Ram)
  // =========================================================================
  if (id === 'siege_workshop') {
    b.box(warmStone, 0, 0.06, 0, 1.84, 0.04, 1.84, 0, 0, 0, false, true);
    // Stone & oak smithy hall with pitched terracotta roof + glowing forge hearth + tall iron-banded chimney
    b.box(darkStone, -0.36, 0.31, -0.32, 0.96, 0.48, 0.96);
    b.addGeo(gableRoofGeo(1.04, 0.28, 1.04, 2.4), romanTile, -0.36, 0.55, -0.32);
    // Glowing orange forge bay
    b.box(darkArch, -0.36, 0.22, 0.17, 0.44, 0.28, 0.04);
    b.box(fireGlow, -0.36, 0.19, 0.18, 0.34, 0.18, 0.024, 0, 0, 0, false, false);
    b.addGeo(archVaultGeo(0.24, 0.16, 0.06, 0.035, 12), warmStone, -0.36, 0.32, 0.17, 1, 1, 1, Math.PI / 2);
    // Tall stone forge chimney with iron collar bands
    b.box(darkStone, -0.72, 0.62, -0.64, 0.22, 1.02, 0.22);
    for (const cy of [0.58, 0.82, 1.06]) {
      b.box(iron, -0.72, cy, -0.64, 0.25, 0.035, 0.25);
    }
    // Tall wooden gantry crane in back-right yard
    b.box(timber, 0.58, 0.48, -0.44, 0.1, 0.82, 0.1);
    b.box(timber, 0.34, 0.82, -0.44, 0.64, 0.085, 0.09);
    b.box(darkTimber, 0.46, 0.68, -0.44, 0.3, 0.055, 0.06, 0, 0, 0.72);
    b.cyl(iron, 0.12, 0.64, -0.44, 0.012, 0.34, 6);
    // Wheeled armored Roman battering ram under assembly in front-right yard
    b.box(timber, 0.44, 0.22, 0.28, 0.54, 0.24, 0.42);
    b.addGeo(gableRoofGeo(0.6, 0.16, 0.48, 2.2), romanTile, 0.44, 0.34, 0.28);
    b.cyl(bronze, 0.44, 0.17, 0.54, 0.065, 0.5, 8, 0, Math.PI / 2, 0);
    for (const wx of [0.22, 0.66]) {
      for (const wz of [0.1, 0.46]) {
        b.cyl(darkTimber, wx, 0.13, wz, 0.07, 0.035, 10, 0, 0, Math.PI / 2);
      }
    }
    // Stacked oak logs + anvil + workshop banner
    for (let i = 0; i < 3; i++) {
      b.cyl(timber, -0.46, 0.115, 0.48 + i * 0.1, 0.042, 0.44, 8, 0, 0, Math.PI / 2);
    }
    b.cyl(timber, -0.46, 0.185, 0.53, 0.042, 0.44, 8, 0, 0, Math.PI / 2);
    b.box(iron, -0.04, 0.13, 0.52, 0.14, 0.09, 0.08);
    addBannerPole(b, bronze, crimsonBanner, 0.78, 0.08, 0.68, 0.56, -1, 0.2, 0.14);
    b.addPerson(-0.08, 0.08, 0.34, 0.4, '#92400E', '#1E293B', '#F5CBA7', '#1E293B', 0.84, 'stand');
    return true;
  }

  // =========================================================================
  // 9. WAR SENATE (2x2 Monumental Roman Pantheon Imperial War Hall with Gilded Ribbed Dome)
  // =========================================================================
  if (id === 'war_senate') {
    b.addContactAo(0, 0.048, 0, 1.88, 1.88, 0.38);
    // Multi-tiered white marble podium & grand front stairs
    b.box(darkStone, 0, 0.08, 0, 1.86, 0.08, 1.86);
    b.box(warmStone, 0, 0.145, -0.04, 1.66, 0.06, 1.6);
    for (let s = 0; s < 3; s++) {
      b.box(whiteMat, 0, 0.09 + s * 0.032, 0.74 - s * 0.07, 1.12 - s * 0.06, 0.032, 0.12);
    }
    // Cylindrical Pantheon marble rotunda + classical pilasters
    b.cyl(whiteMat, 0, 0.44, -0.14, 0.66, 0.56, 20);
    b.cyl(travertine, 0, 0.74, -0.14, 0.7, 0.065, 20);
    b.cyl(creamMat, 0, 0.82, -0.14, 0.62, 0.11, 20);
    // Majestic 6-column Corinthian portico + sculpted triangular golden-eagle pediment
    b.box(whiteMat, 0, 0.44, 0.44, 1.18, 0.54, 0.34);
    for (let i = 0; i < 6; i++) {
      const cx = -0.52 + i * 0.208;
      b.cyl(creamMat, cx, 0.43, 0.66, 0.038, 0.54, 10);
      b.box(goldMat, cx, 0.71, 0.66, 0.092, 0.028, 0.092);
    }
    b.box(travertine, 0, 0.75, 0.54, 1.28, 0.065, 0.36);
    b.addGeo(pedimentGeo(1.3, 0.26, 0.38), creamMat, 0, 0.78, 0.54);
    b.box(goldMat, 0, 0.88, 0.74, 0.24, 0.1, 0.024);
    // Monumental ribbed antique-gold hemispherical dome + golden cupola & eagle finial
    b.sphere(goldMat, 0, 0.88, -0.14, 1.18, 0.82, 1.18);
    for (let i = 0; i < 8; i++) {
      b.addGeo(UNIT_ARCH, bronze, 0, 0.88, -0.14, 1.2, 0.84, 0.04, (i * Math.PI) / 8);
    }
    b.cyl(goldMat, 0, 1.32, -0.14, 0.11, 0.12, 12);
    b.sphere(goldMat, 0, 1.4, -0.14, 0.15, 0.12, 0.15);
    b.cyl(goldMat, 0, 1.49, -0.14, 0.022, 0.12, 8);
    b.box(goldMat, 0, 1.56, -0.14, 0.16, 0.07, 0.035);
    // Twin ceremonial imperial crimson banners + bronze fire braziers + forecourt turquoise fountain
    addBannerPole(b, goldMat, crimsonBanner, -0.74, 0.12, 0.68, 0.7, 1, 0.2, 0.3);
    addBannerPole(b, goldMat, crimsonBanner, 0.74, 0.12, 0.68, 0.7, -1, 0.2, 0.3);
    addBrazier(b, bronze, fireGlow, -0.52, 0.16, 0.78, 1.0);
    addBrazier(b, bronze, fireGlow, 0.52, 0.16, 0.78, 1.0);
    b.cyl(creamMat, 0, 0.1, 0.84, 0.17, 0.045, 14);
    b.cyl(poolCyan, 0, 0.125, 0.84, 0.135, 0.018, 14);
    // Flanking manicured Mediterranean cypresses
    for (const [tx, tz] of [[-0.84, -0.76], [0.84, -0.76], [-0.84, 0.12], [0.84, 0.12]]) {
      b.addMiniTree(tx, 0.08, tz, 0.92, 'cypress');
    }
    return true;
  }

  return false;
}
