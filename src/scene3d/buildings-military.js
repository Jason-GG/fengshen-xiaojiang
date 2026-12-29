// True-3D procedural PBR architectural catalog for all 9 Roman Imperium Military & Defense structures
// Built exclusively with MeshBuilder primitives (box/cyl/ellCyl/cone/sphere/torus/strut) & shared PBR textures

function addRomanRoof(builder, mat, x, y, z, w, h, d, ry = 0) {
  // Crisp stepped classical Roman terracotta hipped roof (3 tiers, zero external geometry overhead)
  builder.box(mat, x, y, z, w, h * 0.38, d, ry);
  builder.box(mat, x, y + h * 0.34, z, w * 0.78, h * 0.36, d * 0.78, ry);
  builder.box(mat, x, y + h * 0.64, z, w * 0.52, h * 0.32, d * 0.52, ry);
}

export function buildMilitaryStructure(builder, pal, id, lv, shared) {
  const { as, bm, wc, st, whiteMat, creamMat, stoneMat, steelMat, goldMat, warmWin } = shared;
  const travertine = as('#E7DCC8', 0.78, 0.03, 0.76, 0.022);
  const darkStone = as('#B8AD9B', 0.84, 0.04, 0.68, 0.025);
  const romanTile = st('#B83A2D', 0.72, 0.04, 0.018, 0.78);
  const crimsonBanner = st('#DC2626', 0.66, 0.05);
  const timber = wc('#7C4E2B', 0.86, 0.03);
  const darkTimber = wc('#57341B', 0.88, 0.03);
  const bronze = bm('#C88A32', 0.28, 0.74, 1.4);
  const iron = bm('#4B5563', 0.42, 0.68, 1.2);

  if (id === 'city_wall') {
    const h = lv >= 3 ? 0.56 : lv === 2 ? 0.44 : 0.34;
    if (lv === 1) {
      // Lv.1 木石巡防栅栏
      builder.box(darkStone, 0, 0.1, 0, 0.92, 0.14, 0.42);
      for (let i = -3; i <= 3; i++) {
        builder.cyl(timber, i * 0.125, 0.24, 0, 0.05, 0.28, 6);
        builder.cone(darkTimber, i * 0.125, 0.41, 0, 0.052, 0.08, false);
      }
      builder.box(darkTimber, 0, 0.22, 0.06, 0.9, 0.05, 0.05);
    } else {
      // Lv.2 罗马砌石城墙 / Lv.3 帝国双垛要塞墙
      builder.box(travertine, 0, 0.04 + h / 2, 0, 0.94, h, 0.46);
      builder.box(darkStone, 0, 0.04 + h + 0.02, 0, 0.96, 0.04, 0.52);
      for (let i = -2; i <= 2; i++) {
        builder.box(travertine, i * 0.2, 0.04 + h + 0.09, 0.2, 0.12, 0.11, 0.1);
        builder.box(travertine, i * 0.2, 0.04 + h + 0.09, -0.2, 0.12, 0.11, 0.1);
      }
      if (lv >= 3) {
        builder.box(bronze, 0, 0.04 + h * 0.56, 0.24, 0.22, 0.18, 0.04);
        builder.box(crimsonBanner, 0, 0.04 + h * 0.52, -0.24, 0.16, 0.24, 0.03);
      }
    }
    return true;
  }

  if (id === 'city_gate') {
    const h = lv >= 3 ? 0.72 : lv === 2 ? 0.62 : 0.54;
    builder.box(travertine, -0.34, 0.04 + h / 2, 0, 0.28, h, 0.58);
    builder.box(travertine, 0.34, 0.04 + h / 2, 0, 0.28, h, 0.58);
    builder.box(travertine, 0, 0.04 + h - 0.12, 0, 0.44, 0.24, 0.52);
    builder.box(darkStone, 0, 0.04 + h + 0.03, 0, 0.98, 0.06, 0.64);
    for (let i = -2; i <= 2; i++) {
      builder.box(travertine, i * 0.21, 0.04 + h + 0.1, 0.25, 0.11, 0.1, 0.09);
      builder.box(travertine, i * 0.21, 0.04 + h + 0.1, -0.25, 0.11, 0.1, 0.09);
    }
    for (let i = -1; i <= 1; i++) {
      builder.box(iron, i * 0.1, 0.26, 0.18, 0.03, 0.24, 0.03);
    }
    builder.box(goldMat, 0, 0.04 + h - 0.09, 0.28, 0.34, 0.1, 0.03);
    builder.box(crimsonBanner, -0.34, 0.04 + h * 0.55, 0.3, 0.12, 0.24, 0.02);
    builder.box(crimsonBanner, 0.34, 0.04 + h * 0.55, 0.3, 0.12, 0.24, 0.02);
    return true;
  }

  if (id === 'watch_tower') {
    const h = 0.78 + (lv - 1) * 0.14;
    builder.box(darkStone, 0, 0.12, 0, 0.64, 0.18, 0.64);
    builder.box(travertine, 0, 0.18 + h / 2, 0, 0.52, h, 0.52);
    builder.box(timber, 0, 0.18 + h + 0.05, 0, 0.68, 0.12, 0.68);
    for (const sx of [-0.28, 0.28]) {
      for (const sz of [-0.28, 0.28]) {
        builder.box(travertine, sx, 0.18 + h + 0.15, sz, 0.12, 0.12, 0.12);
      }
    }
    builder.box(darkTimber, 0, 0.18 + h + 0.18, 0, 0.1, 0.08, 0.44);
    builder.box(bronze, 0, 0.18 + h + 0.2, 0.14, 0.42, 0.05, 0.06);
    builder.cyl(steelMat, 0.24, 0.18 + h + 0.36, -0.22, 0.016, 0.36, 6);
    builder.box(crimsonBanner, 0.34, 0.18 + h + 0.44, -0.22, 0.2, 0.14, 0.02);
    return true;
  }

  if (id === 'treasury_vault') {
    builder.box(darkStone, 0, 0.1, 0, 0.84, 0.12, 0.84);
    builder.box(whiteMat, 0, 0.36, 0, 0.7, 0.4, 0.68);
    for (let i = -2; i <= 2; i++) {
      builder.cyl(creamMat, i * 0.15, 0.36, 0.36, 0.038, 0.38, 8);
    }
    builder.box(goldMat, 0, 0.31, 0.35, 0.22, 0.28, 0.04);
    builder.box(travertine, 0, 0.59, 0, 0.78, 0.07, 0.78);
    builder.cyl(travertine, 0, 0.64, 0, 0.29, 0.08, 12);
    builder.sphere(lv >= 2 ? goldMat : bronze, 0, 0.67, 0, 0.54, 0.36, 0.54);
    builder.sphere(goldMat, 0, 0.86, 0, 0.1, 0.1, 0.1);
    return true;
  }

  if (id === 'siege_bastion') {
    builder.box(darkStone, 0, 0.18, 0, 1.76, 0.28, 1.76);
    builder.box(travertine, 0, 0.48, 0, 1.48, 0.36, 1.48);
    for (const sx of [-0.66, 0.66]) {
      for (const sz of [-0.66, 0.66]) {
        builder.box(travertine, sx, 0.58, sz, 0.34, 0.56, 0.34);
        builder.box(darkStone, sx, 0.88, sz, 0.38, 0.06, 0.38);
      }
    }
    builder.box(darkTimber, 0, 0.74, 0, 0.62, 0.12, 0.78);
    builder.box(timber, -0.24, 0.94, 0.06, 0.08, 0.36, 0.1);
    builder.box(timber, 0.24, 0.94, 0.06, 0.08, 0.36, 0.1);
    builder.box(bronze, 0, 1.08, 0.06, 0.56, 0.08, 0.1);
    builder.box(timber, 0, 0.98, -0.1, 0.09, 0.66, 0.09, 0, -0.58, 0);
    builder.sphere(darkStone, 0, 1.24, -0.34, 0.2, 0.2, 0.2);
    builder.sphere(darkStone, 0.45, 0.72, 0.42, 0.15, 0.15, 0.15);
    builder.sphere(darkStone, 0.56, 0.72, 0.32, 0.15, 0.15, 0.15);
    return true;
  }

  if (id === 'barracks') {
    builder.box(stoneMat, 0, 0.07, 0, 1.82, 0.06, 1.82);
    builder.box(travertine, 0, 0.28, -0.56, 1.66, 0.38, 0.54);
    addRomanRoof(builder, romanTile, 0, 0.52, -0.56, 1.72, 0.24, 0.6);
    builder.box(travertine, -0.62, 0.25, 0.22, 0.46, 0.32, 1.04);
    addRomanRoof(builder, romanTile, -0.62, 0.46, 0.22, 0.5, 0.2, 1.08);
    builder.box(travertine, 0.62, 0.25, 0.22, 0.46, 0.32, 1.04);
    addRomanRoof(builder, romanTile, 0.62, 0.46, 0.22, 0.5, 0.2, 1.08);
    builder.cyl(darkStone, 0, 0.13, 0.16, 0.26, 0.08, 12);
    builder.cyl(goldMat, 0, 0.48, 0.16, 0.022, 0.68, 6);
    builder.box(crimsonBanner, 0.14, 0.64, 0.16, 0.24, 0.18, 0.03);
    builder.box(goldMat, 0, 0.84, 0.16, 0.14, 0.08, 0.04);
    return true;
  }

  if (id === 'cavalry_stable') {
    builder.box(travertine, 0, 0.28, -0.48, 1.66, 0.4, 0.68);
    addRomanRoof(builder, romanTile, 0, 0.52, -0.48, 1.74, 0.26, 0.74);
    for (let i = -2; i <= 2; i++) {
      builder.box(darkTimber, i * 0.32, 0.22, -0.12, 0.22, 0.26, 0.05);
    }
    builder.box(shared.tx('sandShore', '#DEC89B', 0.9, 0.02), 0, 0.065, 0.38, 1.56, 0.04, 0.88);
    builder.box(timber, 0, 0.18, 0.82, 1.6, 0.06, 0.05);
    builder.box(timber, -0.78, 0.18, 0.38, 0.05, 0.06, 0.9);
    builder.box(timber, 0.78, 0.18, 0.38, 0.05, 0.06, 0.9);
    builder.cyl(bronze, -0.68, 0.52, -0.05, 0.02, 0.58, 6);
    builder.box(crimsonBanner, -0.56, 0.68, -0.05, 0.22, 0.15, 0.02);
    return true;
  }

  if (id === 'siege_workshop') {
    builder.box(darkStone, -0.32, 0.34, -0.34, 1.06, 0.56, 1.02);
    addRomanRoof(builder, darkTimber, -0.32, 0.66, -0.34, 1.12, 0.26, 1.08);
    builder.box(warmWin, -0.32, 0.28, 0.18, 0.42, 0.26, 0.04);
    builder.cyl(iron, -0.7, 0.76, -0.64, 0.11, 0.86, 8);
    builder.box(timber, 0.48, 0.22, 0.22, 0.56, 0.24, 0.44);
    addRomanRoof(builder, romanTile, 0.48, 0.38, 0.22, 0.62, 0.16, 0.5);
    builder.cyl(bronze, 0.48, 0.18, 0.52, 0.08, 0.48, 8, 0, Math.PI / 2, 0);
    builder.box(iron, 0.56, 0.52, -0.44, 0.12, 0.84, 0.12);
    builder.box(timber, 0.36, 0.84, -0.44, 0.54, 0.09, 0.1);
    return true;
  }

  if (id === 'war_senate') {
    builder.box(darkStone, 0, 0.11, 0, 1.84, 0.16, 1.84);
    builder.box(whiteMat, 0, 0.46, -0.1, 1.46, 0.56, 1.32);
    for (let i = -3; i <= 3; i++) {
      builder.cyl(creamMat, i * 0.21, 0.46, 0.68, 0.048, 0.54, 10);
    }
    builder.box(travertine, 0, 0.78, 0.66, 1.54, 0.1, 0.22);
    addRomanRoof(builder, romanTile, 0, 0.88, 0.64, 1.56, 0.22, 0.36);
    builder.cyl(travertine, 0, 0.8, -0.14, 0.58, 0.16, 16);
    builder.sphere(goldMat, 0, 0.88, -0.14, 1.08, 0.72, 1.08);
    builder.cyl(goldMat, 0, 1.32, -0.14, 0.025, 0.24, 8);
    builder.box(crimsonBanner, -0.78, 0.62, 0.76, 0.14, 0.34, 0.03);
    builder.box(crimsonBanner, 0.78, 0.62, 0.76, 0.14, 0.34, 0.03);
    return true;
  }

  return false;
}
