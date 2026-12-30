// 3D PBR architectural models for all 9 modern Pocket Mayor defense & military facilities
// Matches sunlit modern titanium-concrete, brushed steel & tactical glass aesthetic seamlessly
export function buildDefenseOrMilitary(id, lv, builder, pal, shared, b = null) {
  const { whiteMat, concrete, steelMat, goldMat, coolWin, tx, bm } = shared;
  const wallMat =
    lv === 3
      ? bm('#0284C7', 0.25, 0.72, 1.5, { emissiveColor: '#0EA5E9', emissiveIntensity: 0.28 })
      : lv === 2
        ? bm('#64748B', 0.34, 0.65, 1.35)
        : concrete;
  const accentCyan = bm('#38BDF8', 0.2, 0.55, 1.6, { emissiveColor: '#38BDF8', emissiveIntensity: 0.55 });
  const accentRed = bm('#EF4444', 0.28, 0.5, 1.4, { emissiveColor: '#DC2626', emissiveIntensity: 0.35 });
  const accentPurple = bm('#A855F7', 0.22, 0.55, 1.55, { emissiveColor: '#A855F7', emissiveIntensity: 0.5 });
  const accentGreen = bm('#10B981', 0.32, 0.45, 1.25);
  const accentAmber = bm('#F59E0B', 0.3, 0.58, 1.35);
  const darkSteel = bm('#273449', 0.42, 0.7, 1.2);
  const shieldGlass = pal.glass('#38BDF8', '#7DD3FC', 0.75, {
    roughness: 0.08,
    metalness: 0.25,
    envMapIntensity: 1.8,
    transparent: true,
    opacity: 0.55,
  });

  // 1) 合金防壁（defense_wall）：4-way auto-connected via wallMask (1=N(-z), 2=E(+x), 4=S(+z), 8=W(-x))
  if (id === 'defense_wall') {
    const wm = b?.wallMask || 0;
    const h = lv === 1 ? 0.34 : lv === 2 ? 0.46 : 0.54;
    const thick = 0.26;
    // Central post
    builder.box(whiteMat, 0, h * 0.5 + 0.04, 0, 0.32, h, 0.32);
    builder.box(lv === 3 ? accentCyan : steelMat, 0, h + 0.06, 0, 0.26, 0.05, 0.26);

    const addArm = (dx, dz, sx, sz) => {
      builder.box(wallMat, dx, h * 0.44 + 0.04, dz, sx, h * 0.88, sz);
      if (lv >= 3) {
        builder.box(shieldGlass, dx, h * 0.96 + 0.04, dz, sx * 0.96, 0.16, sz * 0.96);
      }
    };
    if (wm & 1) addArm(0, -0.27, thick, 0.48); // N (-z)
    if (wm & 2) addArm(0.27, 0, 0.48, thick); // E (+x)
    if (wm & 4) addArm(0, 0.27, thick, 0.48); // S (+z)
    if (wm & 8) addArm(-0.27, 0, 0.48, thick); // W (-x)
    if (wm === 0) {
      addArm(0, 0, 0.78, thick);
    }
    return true;
  }

  // 2) 装甲闸门（defense_gate）：双柱现代装甲门楼 + 脉冲蓝光闸幕
  if (id === 'defense_gate') {
    const wm = b?.wallMask || 0;
    const nsWall = ((wm & 1) !== 0 || (wm & 4) !== 0) && (wm & 2) === 0 && (wm & 8) === 0;
    const h = lv === 1 ? 0.58 : lv === 2 ? 0.7 : 0.82;
    const roadMat = tx('weatheredConcrete', '#475569', 0.88, 0.05);
    builder.box(roadMat, 0, 0.055, 0, 0.92, 0.03, 0.92);
    if (nsWall) {
      builder.box(whiteMat, 0, h * 0.5 + 0.04, -0.34, 0.28, h, 0.22);
      builder.box(whiteMat, 0, h * 0.5 + 0.04, 0.34, 0.28, h, 0.22);
      builder.box(lv === 3 ? accentCyan : steelMat, 0, h + 0.06, 0, 0.32, 0.14, 0.92);
      builder.box(shieldGlass, 0, h * 0.46 + 0.04, 0, 0.08, h * 0.8, 0.46);
    } else {
      builder.box(whiteMat, -0.34, h * 0.5 + 0.04, 0, 0.22, h, 0.28);
      builder.box(whiteMat, 0.34, h * 0.5 + 0.04, 0, 0.22, h, 0.28);
      builder.box(lv === 3 ? accentCyan : steelMat, 0, h + 0.06, 0, 0.92, 0.14, 0.32);
      builder.box(shieldGlass, 0, h * 0.46 + 0.04, 0, 0.46, h * 0.8, 0.08);
    }
    builder.cyl(lv === 3 ? goldMat : accentCyan, 0, h + 0.16, 0, 0.06, 0.06, 0.08, 10);
    return true;
  }

  // 3) 脉冲哨戒塔（sentry_turret）：八角混凝土塔身 + 双联脉冲炮头
  if (id === 'sentry_turret') {
    const h = 0.42 + lv * 0.1;
    builder.cyl(concrete, 0, 0.12, 0, 0.36, 0.4, 0.18, 8);
    builder.cyl(whiteMat, 0, h * 0.5 + 0.14, 0, 0.24, 0.3, h, 8);
    const headY = h + 0.22;
    builder.box(lv === 3 ? accentCyan : accentRed, 0, headY, 0, 0.34, 0.18, 0.38);
    // Twin gun barrels
    builder.cyl(darkSteel, -0.07, headY + 0.01, 0.32, 0.028, 0.032, 0.34, 8, Math.PI / 2, 0, 0);
    if (lv >= 2) {
      builder.cyl(darkSteel, 0.07, headY + 0.01, 0.32, 0.028, 0.032, 0.34, 8, Math.PI / 2, 0, 0);
    }
    builder.cyl(accentCyan, 0, headY + 0.12, -0.04, 0.05, 0.06, 0.08, 8);
    return true;
  }

  // 4) 电磁防空塔（emp_tower）：三环脉冲线圈 + 顶球
  if (id === 'emp_tower') {
    const h = 0.72 + lv * 0.12;
    builder.cyl(darkSteel, 0, 0.14, 0, 0.34, 0.38, 0.2, 8);
    builder.cyl(whiteMat, 0, h * 0.5 + 0.16, 0, 0.07, 0.1, h, 10);
    for (let i = 0; i < 3; i++) {
      const y = 0.36 + i * (0.16 + lv * 0.02);
      const r = 0.25 - i * 0.04;
      builder.cyl(i === 2 ? accentCyan : accentPurple, 0, y, 0, r, r, 0.045, 14);
    }
    builder.sphere(lv === 3 ? accentCyan : accentPurple, 0, h + 0.22, 0, 0.11, 12, 10);
    return true;
  }

  // 5) 重型导弹堡（missile_battery，2×2）：重型装甲掩体 + 倾斜巡航导弹发射箱
  if (id === 'missile_battery') {
    const h = 0.36 + lv * 0.07;
    builder.box(concrete, 0, 0.12, 0, 1.72, 0.16, 1.72);
    builder.box(darkSteel, 0, h * 0.5 + 0.16, 0, 1.4, h, 1.4);
    builder.box(whiteMat, -0.36, h + 0.28, -0.25, 0.58, 0.28, 0.74);
    builder.box(coolWin, -0.36, h + 0.3, 0.14, 0.44, 0.14, 0.06);
    // Angled missile launcher pods
    const cols = lv === 1 ? 2 : lv === 2 ? 3 : 4;
    for (let i = 0; i < cols; i++) {
      const mx = 0.12 + (i % 2) * 0.26;
      const mz = -0.24 + Math.floor(i / 2) * 0.36;
      builder.cyl(steelMat, mx, h + 0.36, mz, 0.075, 0.085, 0.52, 10, -0.45, 0, 0.25);
      builder.cone(lv === 3 ? goldMat : accentRed, mx - 0.07, h + 0.62, mz - 0.12, 0.075, 0.16, 10, -0.45, 0, 0.25);
    }
    builder.cyl(accentRed, -0.52, h + 0.48, -0.45, 0.05, 0.05, 0.12, 8);
    return true;
  }

  // 6) 地下金库（armored_vault）：梯形装甲防爆金库 + 鎏金库门与顶徽
  if (id === 'armored_vault') {
    const h = 0.36 + lv * 0.08;
    builder.box(darkSteel, 0, h * 0.5 + 0.04, 0, 0.78, h, 0.78);
    builder.box(lv >= 2 ? goldMat : accentAmber, 0, h + 0.1, 0, 0.56, 0.12, 0.56);
    builder.cyl(goldMat, 0, h * 0.5 + 0.05, 0.4, 0.14, 0.14, 0.05, 14, Math.PI / 2, 0, 0);
    builder.cyl(accentCyan, 0, h + 0.18, 0, 0.08, 0.08, 0.05, 10);
    return true;
  }

  // 7) 战术兵营（military_barracks）：现代双翼特遣营房 + 翠绿停机坪 + 军旗
  if (id === 'military_barracks') {
    const h = 0.38 + lv * 0.07;
    builder.box(whiteMat, -0.1, h * 0.5 + 0.04, -0.1, 0.66, h, 0.56);
    builder.box(accentGreen, -0.1, h + 0.08, -0.1, 0.68, 0.08, 0.58);
    builder.box(coolWin, -0.1, h * 0.55 + 0.04, 0.19, 0.48, 0.14, 0.03);
    // Helipad marker in front yard
    builder.cyl(accentGreen, 0.24, 0.06, 0.24, 0.16, 0.16, 0.02, 14);
    builder.cyl(steelMat, -0.32, h + 0.26, -0.26, 0.015, 0.015, 0.36, 6);
    builder.box(accentGreen, -0.23, h + 0.38, -0.26, 0.16, 0.09, 0.02);
    return true;
  }

  // 8) 装甲车库（armor_depot）：钢构机库 + 琥珀顶脊 + 装甲门洞
  if (id === 'armor_depot') {
    const h = 0.4 + lv * 0.08;
    builder.box(steelMat, 0, h * 0.5 + 0.04, -0.04, 0.8, h, 0.7);
    builder.box(accentAmber, 0, h + 0.09, -0.04, 0.74, 0.1, 0.34);
    builder.box(darkSteel, -0.18, 0.16, 0.32, 0.24, 0.24, 0.04);
    builder.box(darkSteel, 0.18, 0.16, 0.32, 0.24, 0.24, 0.04);
    if (lv >= 2) {
      builder.cyl(goldMat, 0, h + 0.2, -0.04, 0.06, 0.06, 0.1, 8);
    }
    return true;
  }

  // 9) 战略指挥部（command_hq，2×2）：现代玻璃司令大厦 + 相控阵天基雷达
  if (id === 'command_hq') {
    const h = 0.72 + lv * 0.14;
    builder.box(whiteMat, 0, 0.22, 0, 1.62, 0.34, 1.62);
    builder.box(coolWin, 0, 0.22, 0.82, 1.28, 0.18, 0.04);
    builder.box(coolWin, 0.82, 0.22, 0, 0.04, 0.18, 1.28);
    // Central glass command tower
    builder.box(coolWin, 0, h * 0.5 + 0.38, 0, 0.92, h, 0.92);
    builder.box(whiteMat, 0, h + 0.42, 0, 0.98, 0.1, 0.98);
    builder.box(accentCyan, 0, h + 0.5, 0, 0.7, 0.06, 0.7);
    // Radar mast & phased-array bar
    builder.cyl(steelMat, 0, h + 0.7, 0, 0.04, 0.06, 0.34, 10);
    builder.box(whiteMat, 0, h + 0.88, 0, 0.62, 0.12, 0.08);
    builder.cyl(accentCyan, 0, h + 0.96, 0, 0.06, 0.06, 0.06, 10);
    return true;
  }

  return false;
}
