// Stylized procedural 3D architectural catalog for all 35 Pocket Mayor facilities (Lv.1-3), trees & props
import {
  Group,
  Mesh,
  BoxGeometry,
  CylinderGeometry,
  ConeGeometry,
  SphereGeometry,
  TorusGeometry,
  MeshStandardMaterial,
  Color,
} from 'three';

const UNIT_BOX = new BoxGeometry(1, 1, 1);
const UNIT_CYL_12 = new CylinderGeometry(0.5, 0.5, 1, 12);
const UNIT_CYL_8 = new CylinderGeometry(0.5, 0.5, 1, 8);
const UNIT_CYL_6 = new CylinderGeometry(0.5, 0.5, 1, 6);
const UNIT_CONE_4 = new ConeGeometry(0.71, 1, 4);
const UNIT_CONE_8 = new ConeGeometry(0.5, 1, 8);
const UNIT_SPHERE_12 = new SphereGeometry(0.5, 12, 10);
const UNIT_TORUS = new TorusGeometry(0.5, 0.14, 8, 18);

export class MaterialPalette {
  constructor() {
    this.cache = new Map();
    this.nightWindowMats = [];
    this.beaconMats = [];
    this.waterMats = [];
  }

  std(hex, roughness = 0.72, metalness = 0.08, opts = {}) {
    const key = `s:${hex}:${roughness}:${metalness}:${opts.emissive || ''}:${opts.opacity ?? 1}:${!!opts.transparent}`;
    let m = this.cache.get(key);
    if (!m) {
      m = new MeshStandardMaterial({
        color: hex,
        roughness,
        metalness,
        emissive: opts.emissive ? new Color(opts.emissive) : new Color(0x000000),
        emissiveIntensity: opts.emissiveIntensity || 0,
        transparent: !!opts.transparent,
        opacity: opts.opacity ?? 1,
      });
      this.cache.set(key, m);
      if (opts.nightWindow) this.nightWindowMats.push(m);
      if (opts.beacon) this.beaconMats.push(m);
      if (opts.water) this.waterMats.push(m);
    }
    return m;
  }

  glass(hex = '#7DD3FC', nightGlow = '#FDE68A', nightScale = 0.72) {
    const key = `g:${hex}:${nightGlow}:${nightScale}`;
    let m = this.cache.get(key);
    if (!m) {
      m = new MeshStandardMaterial({
        color: hex,
        roughness: 0.18,
        metalness: 0.45,
        emissive: new Color(nightGlow),
        emissiveIntensity: 0.05,
      });
      m.userData.baseEmissive = new Color(nightGlow);
      m.userData.nightScale = nightScale;
      this.cache.set(key, m);
      this.nightWindowMats.push(m);
    }
    return m;
  }

  updateNight(night, time) {
    for (const m of this.nightWindowMats) {
      const sc = m.userData.nightScale ?? 0.72;
      m.emissiveIntensity = 0.04 + night * sc;
    }
    const pulse = 0.55 + 0.45 * Math.sin(time * 4.6);
    for (const m of this.beaconMats) {
      m.emissiveIntensity = 0.45 + pulse * (0.8 + night * 1.2);
    }
  }

  dispose() {
    for (const m of this.cache.values()) m.dispose();
    this.cache.clear();
    this.nightWindowMats = [];
    this.beaconMats = [];
    this.waterMats = [];
  }
}

function addMesh(parent, geo, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, cast = true, receive = true) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  if (ry) m.rotation.y = ry;
  if (rx) m.rotation.x = rx;
  if (rz) m.rotation.z = rz;
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function box(g, mat, x, y, z, sx, sy, sz, ry = 0, cast = true, receive = true) {
  return addMesh(g, UNIT_BOX, mat, x, y, z, sx, sy, sz, ry, 0, 0, cast, receive);
}

function cyl(g, mat, x, y, z, r, h, seg = 12, ry = 0, rx = 0, rz = 0) {
  const geo = seg <= 6 ? UNIT_CYL_6 : seg <= 8 ? UNIT_CYL_8 : UNIT_CYL_12;
  return addMesh(g, geo, mat, x, y, z, r * 2, h, r * 2, ry, rx, rz, true, true);
}

function cone(g, mat, x, y, z, r, h, quad = false, ry = 0) {
  const geo = quad ? UNIT_CONE_4 : UNIT_CONE_8;
  return addMesh(g, geo, mat, x, y, z, r * 2, h, r * 2, ry, 0, 0, true, true);
}

function sphere(g, mat, x, y, z, sx, sy = sx, sz = sx) {
  return addMesh(g, UNIT_SPHERE_12, mat, x, y, z, sx, sy, sz, 0, 0, 0, true, true);
}

function addMiniTree(g, pal, x, y, z, scale = 1, kind = 'pine') {
  const trunk = pal.std('#78472A', 0.9);
  cyl(g, trunk, x, y + 0.08 * scale, z, 0.025 * scale, 0.16 * scale, 6);
  if (kind === 'cherry') {
    sphere(g, pal.std('#F472B6', 0.8), x, y + 0.22 * scale, z, 0.2 * scale, 0.16 * scale, 0.2 * scale);
    sphere(g, pal.std('#FBCFE8', 0.8), x + 0.04 * scale, y + 0.25 * scale, z - 0.03 * scale, 0.13 * scale);
  } else if (kind === 'palm') {
    cyl(g, trunk, x, y + 0.16 * scale, z, 0.02 * scale, 0.3 * scale, 6, 0, 0.12, 0.08);
    const leaf = pal.std('#22C55E', 0.78);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      box(g, leaf, x + Math.cos(a) * 0.08 * scale, y + 0.3 * scale, z + Math.sin(a) * 0.08 * scale, 0.16 * scale, 0.025 * scale, 0.05 * scale, -a);
    }
  } else if (kind === 'gold') {
    sphere(g, pal.std('#F59E0B', 0.82), x, y + 0.22 * scale, z, 0.19 * scale, 0.17 * scale, 0.19 * scale);
  } else {
    cone(g, pal.std('#166534', 0.85), x, y + 0.2 * scale, z, 0.11 * scale, 0.22 * scale, false);
    cone(g, pal.std('#15803D', 0.85), x, y + 0.3 * scale, z, 0.08 * scale, 0.17 * scale, false);
  }
}

function addWindowBands(g, winMat, x, z, w, d, yStart, floors, step, bandH = 0.065) {
  for (let i = 0; i < floors; i++) {
    const fy = yStart + i * step;
    box(g, winMat, x, fy, z, w + 0.014, bandH, d + 0.014, 0, false, false);
  }
}

export function createBuildingMesh(b, pal, gx = 0, gy = 0) {
  const g = new Group();
  const id = b.id;
  const lv = b.level || 1;
  const cleanTech = !!b.cleanTech;
  const variant = ((gx * 17 + gy * 31) & 3);
  const animated = [];

  const concrete = pal.std('#CBD5E1', 0.86);
  const darkConcrete = pal.std('#64748B', 0.84);
  const stone = pal.std('#E2DDD2', 0.82);
  const lawn = pal.std('#4ADE80', 0.9);
  const warmWin = pal.glass('#93C5FD', '#FDE68A');
  const coolWin = pal.glass('#38BDF8', '#7DD3FC');
  const goldMat = pal.std('#EAB308', 0.28, 0.72);
  const whiteMat = pal.std('#F8FAFC', 0.65);

  // Subtle architectural plinth (grounds every building cleanly on flat & hill terrain)
  const plinthColor =
    id === 'park' || id === 'central_park'
      ? '#4ADE80'
      : id === 'plaza'
        ? '#E2E8F0'
        : id === 'water_park'
          ? '#BAE6FD'
          : '#D6D3D1';
  box(g, pal.std(plinthColor, 0.88), 0, 0.025, 0, 0.92, 0.05, 0.92, 0, false, true);

  switch (id) {
    case 'residential': {
      if (lv === 1) {
        const wallColors = ['#FFF7ED', '#FEF3C7', '#F1F5F9', '#FCE7F3'];
        const roofColors = ['#DC2626', '#EA580C', '#0284C7', '#059669'];
        const wall = pal.std(wallColors[variant], 0.75);
        const roof = pal.std(roofColors[variant], 0.7);
        box(g, lawn, 0, 0.055, 0, 0.88, 0.02, 0.88, 0, false, true);
        // Twin cozy suburban cottages
        box(g, wall, -0.17, 0.19, -0.14, 0.34, 0.25, 0.32);
        cone(g, roof, -0.17, 0.385, -0.14, 0.27, 0.16, true, Math.PI / 4);
        box(g, warmWin, -0.17, 0.19, 0.025, 0.12, 0.09, 0.02, 0, false, false);

        box(g, wall, 0.18, 0.175, 0.16, 0.32, 0.22, 0.3);
        cone(g, roof, 0.18, 0.35, 0.16, 0.25, 0.14, true, Math.PI / 4);
        box(g, warmWin, 0.18, 0.18, 0.315, 0.12, 0.08, 0.02, 0, false, false);
        addMiniTree(g, pal, 0.24, 0.06, -0.24, 0.75, 'pine');
        addMiniTree(g, pal, -0.26, 0.06, 0.24, 0.65, 'cherry');
      } else if (lv === 2) {
        const brick = pal.std(variant % 2 === 0 ? '#D97757' : '#C26D53', 0.78);
        const trim = pal.std('#F8FAFC', 0.65);
        box(g, lawn, 0, 0.055, 0, 0.88, 0.02, 0.88, 0, false, true);
        box(g, brick, 0, 0.42, 0, 0.66, 0.74, 0.62);
        box(g, trim, 0, 0.81, 0, 0.7, 0.05, 0.66);
        addWindowBands(g, warmWin, 0, 0, 0.66, 0.62, 0.19, 4, 0.16, 0.07);
        // Balconies & rooftop garden
        box(g, pal.std('#22C55E', 0.82), 0, 0.85, 0, 0.48, 0.04, 0.42);
        addMiniTree(g, pal, -0.14, 0.86, -0.1, 0.48, 'pine');
        addMiniTree(g, pal, 0.15, 0.86, 0.1, 0.45, 'cherry');
      } else {
        // Lv.3 Vertical Forest Eco-Highrise
        const facade = pal.std(variant % 2 === 0 ? '#E2E8F0' : '#F1F5F9', 0.52, 0.18);
        const foliage = pal.std('#16A34A', 0.82);
        box(g, concrete, 0, 0.15, 0, 0.76, 0.2, 0.76);
        box(g, facade, 0, 0.82, 0, 0.58, 1.38, 0.54);
        addWindowBands(g, warmWin, 0, 0, 0.58, 0.54, 0.28, 7, 0.17, 0.085);
        // Terraced sky-gardens wrapping the tower
        for (const ty of [0.55, 0.95, 1.32]) {
          box(g, foliage, 0, ty, 0, 0.65, 0.055, 0.61);
        }
        box(g, pal.std('#0F172A', 0.45, 0.35), 0, 1.56, 0, 0.34, 0.12, 0.3);
        addMiniTree(g, pal, -0.16, 1.52, 0.12, 0.52, 'pine');
      }
      break;
    }

    case 'villa': {
      const stucco = pal.std('#FFFBF2', 0.72);
      const terra = pal.std('#D97706', 0.72);
      const poolWater = pal.std('#06B6D4', 0.14, 0.1, { emissive: '#0891B2', emissiveIntensity: 0.22, water: true });
      box(g, lawn, 0, 0.055, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Sparkling turquoise pool
      box(g, whiteMat, 0.16, 0.075, 0.18, 0.34, 0.03, 0.26, 0, false, true);
      box(g, poolWater, 0.16, 0.085, 0.18, 0.28, 0.025, 0.2, 0, false, true);
      // Mediterranean mansion
      const h = lv === 1 ? 0.28 : lv === 2 ? 0.42 : 0.56;
      box(g, stucco, -0.1, 0.06 + h / 2, -0.12, 0.52, h, 0.44);
      cone(g, terra, -0.1, 0.06 + h + 0.09, -0.12, 0.4, 0.18, true, Math.PI / 4);
      addWindowBands(g, warmWin, -0.1, -0.12, 0.52, 0.44, 0.16, lv, 0.16, 0.07);
      if (lv >= 2) {
        box(g, stucco, 0.2, 0.18, -0.18, 0.24, 0.24, 0.24);
        cone(g, terra, 0.2, 0.35, -0.18, 0.19, 0.12, true, Math.PI / 4);
      }
      addMiniTree(g, pal, -0.32, 0.06, 0.26, 0.82, 'palm');
      addMiniTree(g, pal, 0.34, 0.06, -0.26, 0.72, 'palm');
      break;
    }

    case 'commercial': {
      if (lv === 1) {
        const body = pal.std(variant % 2 === 0 ? '#DBEAFE' : '#FEF9C3', 0.65);
        const awning = pal.std(variant % 2 === 0 ? '#2563EB' : '#EC4899', 0.6);
        box(g, body, 0, 0.24, 0, 0.72, 0.38, 0.68);
        box(g, awning, 0, 0.22, 0.36, 0.68, 0.06, 0.12);
        box(g, warmWin, 0, 0.17, 0.345, 0.56, 0.14, 0.02, 0, false, false);
        box(g, darkConcrete, 0, 0.45, 0, 0.74, 0.04, 0.7);
        box(g, pal.std('#38BDF8', 0.3, 0.2, { emissive: '#38BDF8', emissiveIntensity: 0.4 }), 0, 0.52, 0.26, 0.44, 0.09, 0.04);
      } else if (lv === 2) {
        const glassFacade = pal.glass('#38BDF8', '#7DD3FC', 0.42);
        const frame = pal.std('#1E3A8A', 0.4, 0.45);
        box(g, frame, 0, 0.18, 0, 0.8, 0.26, 0.78);
        box(g, glassFacade, 0, 0.58, 0, 0.66, 0.68, 0.64);
        for (const fy of [0.42, 0.62, 0.8]) {
          box(g, frame, 0, fy, 0, 0.68, 0.035, 0.66);
        }
        box(g, whiteMat, 0, 0.94, 0, 0.7, 0.05, 0.68);
        box(g, pal.std('#F59E0B', 0.35, 0.2, { emissive: '#F59E0B', emissiveIntensity: 0.5 }), 0, 0.33, 0.4, 0.54, 0.07, 0.03);
      } else {
        // Lv.3 Twin Glass CBD Skyscrapers with architectural floor mullions, skybridge & helipad
        const steel = pal.std('#0F172A', 0.35, 0.65);
        const curtain = pal.glass('#0284C7', '#7DD3FC', 0.38);
        box(g, steel, 0, 0.16, 0, 0.84, 0.22, 0.82);
        // Main tall tower + spandrel bands
        box(g, steel, -0.15, 0.98, -0.06, 0.4, 1.82, 0.44);
        box(g, curtain, -0.15, 0.98, -0.06, 0.415, 1.66, 0.455);
        for (let i = 0; i < 6; i++) {
          box(g, steel, -0.15, 0.38 + i * 0.26, -0.06, 0.43, 0.035, 0.47);
        }
        // Secondary spire tower + spandrel bands
        box(g, steel, 0.21, 0.76, 0.1, 0.32, 1.38, 0.36);
        box(g, curtain, 0.21, 0.76, 0.1, 0.335, 1.24, 0.375);
        for (let i = 0; i < 5; i++) {
          box(g, steel, 0.21, 0.36 + i * 0.24, 0.1, 0.35, 0.032, 0.39);
        }
        // Skybridge
        box(g, whiteMat, 0.03, 1.05, 0.02, 0.3, 0.1, 0.16);
        // Roof antenna + blinking aviation beacon
        cyl(g, whiteMat, -0.15, 2.02, -0.06, 0.015, 0.28, 6);
        const beacon = sphere(g, pal.std('#EF4444', 0.3, 0.1, { emissive: '#EF4444', emissiveIntensity: 1.0, beacon: true }), -0.15, 2.17, -0.06, 0.055);
        animated.push({ type: 'beacon', mesh: beacon });
      }
      break;
    }

    case 'industrial': {
      if (cleanTech || lv >= 3) {
        // Zero-carbon eco-tech innovation valley
        const cleanBody = pal.std('#F1F5F9', 0.42, 0.25);
        const teal = pal.std('#0D9488', 0.35, 0.35);
        box(g, cleanBody, 0, 0.28, 0, 0.78, 0.46, 0.72);
        box(g, coolWin, 0, 0.32, 0, 0.8, 0.16, 0.56);
        box(g, teal, -0.16, 0.58, -0.12, 0.38, 0.18, 0.38);
        cyl(g, pal.glass('#22D3EE', '#67E8F9'), 0.22, 0.6, 0.14, 0.18, 0.2, 12);
        addMiniTree(g, pal, -0.32, 0.06, 0.3, 0.65, 'pine');
      } else {
        const brick = pal.std(lv === 2 ? '#475569' : '#B45309', 0.82);
        const roof = pal.std('#334155', 0.75);
        const h = lv === 2 ? 0.48 : 0.34;
        box(g, brick, -0.06, 0.05 + h / 2, 0.04, 0.68, h, 0.62);
        // Sawtooth industrial roof ridges
        for (let i = -1; i <= 1; i++) {
          box(g, roof, -0.06 + i * 0.2, 0.06 + h + 0.06, 0.04, 0.18, 0.12, 0.6, 0);
        }
        // Smokestacks
        cyl(g, pal.std('#991B1B', 0.8), 0.28, 0.42, -0.24, 0.06, 0.72, 8);
        cyl(g, whiteMat, 0.28, 0.68, -0.24, 0.063, 0.08, 8);
        if (lv >= 2) {
          cyl(g, pal.std('#64748B', 0.6, 0.3), 0.12, 0.46, -0.26, 0.055, 0.8, 8);
        }
      }
      break;
    }

    case 'wind_turbine': {
      box(g, lawn, 0, 0.055, 0, 0.88, 0.02, 0.88, 0, false, true);
      cyl(g, concrete, 0, 0.09, 0, 0.16, 0.08, 12);
      cyl(g, whiteMat, 0, 0.68, 0, 0.042, 1.15, 8);
      // Nacelle
      box(g, whiteMat, 0, 1.25, 0.04, 0.1, 0.1, 0.22);
      // Spinning 3-blade rotor hub
      const rotor = new Group();
      rotor.position.set(0, 1.25, 0.16);
      cyl(g, pal.std('#38BDF8', 0.4, 0.3), 0, 0, 0, 0.045, 0.07, 8, 0, Math.PI / 2);
      for (let i = 0; i < 3; i++) {
        const bladeWrap = new Group();
        bladeWrap.rotation.z = (i * Math.PI * 2) / 3;
        box(bladeWrap, whiteMat, 0, 0.24, 0, 0.045, 0.46, 0.015);
        rotor.add(bladeWrap);
      }
      g.add(rotor);
      animated.push({ type: 'windRotor', mesh: rotor, phase: (gx * 0.7 + gy * 1.1) });
      break;
    }

    case 'substation': {
      const steel = pal.std('#64748B', 0.45, 0.65);
      const amber = pal.std('#F59E0B', 0.35, 0.3, { emissive: '#F59E0B', emissiveIntensity: 0.35 });
      box(g, pal.std('#94A3B8', 0.85), 0, 0.06, 0, 0.86, 0.04, 0.86);
      // Two transformers
      box(g, pal.std('#334155', 0.5, 0.5), -0.2, 0.24, 0.12, 0.28, 0.3, 0.34);
      box(g, pal.std('#334155', 0.5, 0.5), 0.2, 0.24, 0.12, 0.28, 0.3, 0.34);
      // High-voltage gantry & ceramic insulators
      for (const px of [-0.32, 0.32]) {
        box(g, steel, px, 0.38, -0.2, 0.05, 0.64, 0.05);
      }
      box(g, steel, 0, 0.66, -0.2, 0.72, 0.05, 0.06);
      for (const ix of [-0.2, 0, 0.2]) {
        cyl(g, amber, ix, 0.48, 0.12, 0.045, 0.16, 8);
      }
      break;
    }

    case 'power_plant': {
      const hall = pal.std('#475569', 0.75);
      const accent = pal.std('#EA580C', 0.65);
      box(g, hall, -0.1, 0.27, 0.08, 0.68, 0.44, 0.56);
      box(g, accent, -0.1, 0.51, 0.08, 0.72, 0.06, 0.6);
      // Twin red-white cooling stacks
      for (const sx of [-0.14, 0.22]) {
        cyl(g, whiteMat, sx, 0.62, -0.24, 0.095, 1.12, 12);
        cyl(g, pal.std('#DC2626', 0.7), sx, 0.92, -0.24, 0.098, 0.16, 12);
        cyl(g, pal.std('#DC2626', 0.7), sx, 1.12, -0.24, 0.098, 0.12, 12);
      }
      break;
    }

    case 'solar_plant': {
      const pv = pal.std('#1D4ED8', 0.22, 0.62, { emissive: '#1E3A8A', emissiveIntensity: 0.25 });
      const frame = pal.std('#CBD5E1', 0.45, 0.5);
      box(g, pal.std('#E2E8F0', 0.85), 0, 0.06, 0, 0.86, 0.03, 0.86);
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const panel = new Group();
          panel.position.set(c * 0.26, 0.16, r * 0.26);
          panel.rotation.x = 0.42;
          box(panel, frame, 0, 0, 0, 0.22, 0.02, 0.19);
          box(panel, pv, 0, 0.012, 0, 0.2, 0.01, 0.17);
          g.add(panel);
        }
      }
      box(g, whiteMat, 0.34, 0.16, -0.34, 0.14, 0.2, 0.14);
      break;
    }

    case 'fusion_dome': {
      const hull = pal.std('#F1F5F9', 0.3, 0.4);
      const plasma = pal.std('#06B6D4', 0.15, 0.3, { emissive: '#22D3EE', emissiveIntensity: 1.1, beacon: true });
      cyl(g, darkConcrete, 0, 0.1, 0, 0.42, 0.12, 12);
      sphere(g, hull, 0, 0.28, 0, 0.68, 0.52, 0.68);
      const ring = addMesh(g, UNIT_TORUS, plasma, 0, 0.36, 0, 0.72, 0.72, 0.45, 0, Math.PI / 2, 0, false, false);
      animated.push({ type: 'beacon', mesh: ring });
      // Twin spherical energy containment tanks
      sphere(g, pal.std('#38BDF8', 0.25, 0.5), -0.32, 0.24, 0.3, 0.22);
      sphere(g, pal.std('#38BDF8', 0.25, 0.5), 0.32, 0.24, 0.3, 0.22);
      break;
    }

    case 'water_tower': {
      const legMat = pal.std('#64748B', 0.5, 0.55);
      const tankBlue = pal.std('#0EA5E9', 0.42, 0.25);
      for (const [lx, lz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
        cyl(g, legMat, lx, 0.36, lz, 0.025, 0.64, 6);
      }
      cyl(g, whiteMat, 0, 0.78, 0, 0.24, 0.28, 12);
      cyl(g, tankBlue, 0, 0.78, 0, 0.246, 0.1, 12);
      cone(g, tankBlue, 0, 1.0, 0, 0.26, 0.18, false);
      break;
    }

    case 'water_pump': {
      const silver = pal.std('#E2E8F0', 0.35, 0.55);
      const blue = pal.std('#0284C7', 0.35, 0.3);
      box(g, silver, -0.16, 0.2, -0.06, 0.46, 0.3, 0.56);
      box(g, blue, -0.16, 0.37, -0.06, 0.48, 0.05, 0.58);
      cyl(g, silver, 0.24, 0.22, -0.16, 0.16, 0.34, 12);
      cyl(g, blue, 0.24, 0.4, -0.16, 0.165, 0.04, 12);
      cyl(g, silver, 0.24, 0.22, 0.18, 0.16, 0.34, 12);
      cyl(g, blue, 0.24, 0.4, 0.18, 0.165, 0.04, 12);
      break;
    }

    case 'water_plant': {
      const silver = pal.std('#CBD5E1', 0.38, 0.5);
      const pool = pal.std('#0284C7', 0.16, 0.15, { emissive: '#0284C7', emissiveIntensity: 0.2, water: true });
      box(g, whiteMat, 0, 0.18, -0.26, 0.78, 0.26, 0.26);
      for (let r = 0; r < 2; r++) {
        for (let c = -1; c <= 1; c++) {
          cyl(g, silver, c * 0.27, 0.15, 0.04 + r * 0.28, 0.125, 0.18, 12);
          cyl(g, pool, c * 0.27, 0.245, 0.04 + r * 0.28, 0.105, 0.02, 12);
        }
      }
      break;
    }

    case 'fire_station': {
      const redBrick = pal.std('#DC2626', 0.72);
      box(g, redBrick, 0, 0.26, 0.04, 0.74, 0.42, 0.62);
      box(g, whiteMat, 0, 0.49, 0.04, 0.78, 0.05, 0.66);
      // Hose-drying tower
      box(g, redBrick, -0.24, 0.54, -0.18, 0.24, 0.96, 0.24);
      cone(g, pal.std('#7F1D1D', 0.75), -0.24, 1.09, -0.18, 0.2, 0.16, true, Math.PI / 4);
      // Twin garage bays
      box(g, pal.std('#FDE047', 0.4), -0.12, 0.16, 0.36, 0.2, 0.2, 0.03);
      box(g, pal.std('#FDE047', 0.4), 0.18, 0.16, 0.36, 0.2, 0.2, 0.03);
      break;
    }

    case 'police_station': {
      const body = pal.std('#F8FAFC', 0.58);
      const blue = pal.std('#2563EB', 0.42, 0.25);
      box(g, body, 0, 0.3, 0, 0.76, 0.5, 0.66);
      box(g, blue, 0, 0.58, 0, 0.8, 0.07, 0.7);
      addWindowBands(g, coolWin, 0, 0, 0.76, 0.66, 0.22, 2, 0.18, 0.08);
      // Roof beacon & shield parapet
      box(g, blue, 0, 0.68, 0.26, 0.32, 0.16, 0.08);
      const beacon = sphere(g, pal.std('#38BDF8', 0.2, 0.2, { emissive: '#38BDF8', emissiveIntensity: 1.0, beacon: true }), 0, 0.8, 0.26, 0.08);
      animated.push({ type: 'beacon', mesh: beacon });
      break;
    }

    case 'school': {
      const brick = pal.std('#D97706', 0.74);
      const roof = pal.std('#92400E', 0.75);
      box(g, brick, 0, 0.24, 0.04, 0.82, 0.38, 0.56);
      box(g, roof, 0, 0.46, 0.04, 0.86, 0.06, 0.6);
      addWindowBands(g, warmWin, 0, 0.04, 0.82, 0.56, 0.2, 2, 0.14, 0.06);
      // Central clocktower
      box(g, pal.std('#FFFBEB', 0.7), 0, 0.66, 0.04, 0.24, 0.42, 0.24);
      cone(g, roof, 0, 0.98, 0.04, 0.2, 0.24, true, Math.PI / 4);
      break;
    }

    case 'hospital': {
      const body = pal.std('#F8FAFC', 0.48, 0.12);
      const red = pal.std('#F43F5E', 0.45, 0.15, { emissive: '#F43F5E', emissiveIntensity: 0.35 });
      box(g, body, 0, 0.2, 0, 0.84, 0.3, 0.78);
      box(g, body, 0, 0.62, -0.06, 0.56, 0.78, 0.52);
      addWindowBands(g, coolWin, 0, -0.06, 0.56, 0.52, 0.36, 4, 0.15, 0.07);
      // Red cross on facade + rooftop helipad
      box(g, red, 0, 0.72, 0.21, 0.2, 0.055, 0.03);
      box(g, red, 0, 0.72, 0.21, 0.055, 0.2, 0.03);
      cyl(g, darkConcrete, 0, 1.03, -0.06, 0.19, 0.03, 12);
      box(g, pal.std('#FDE047', 0.5), 0, 1.05, -0.06, 0.16, 0.015, 0.04);
      break;
    }

    case 'university': {
      const ivory = pal.std('#F5F0E6', 0.72);
      const purple = pal.std('#6D28D9', 0.45, 0.35);
      box(g, lawn, 0, 0.055, 0, 0.88, 0.02, 0.88, 0, false, true);
      // U-shaped classical campus wings + grand dome
      box(g, ivory, 0, 0.28, -0.18, 0.82, 0.44, 0.34);
      box(g, ivory, -0.28, 0.24, 0.14, 0.24, 0.36, 0.34);
      box(g, ivory, 0.28, 0.24, 0.14, 0.24, 0.36, 0.34);
      addWindowBands(g, warmWin, 0, -0.18, 0.82, 0.34, 0.22, 2, 0.14, 0.06);
      cyl(g, ivory, 0, 0.58, -0.18, 0.2, 0.2, 12);
      sphere(g, purple, 0, 0.72, -0.18, 0.4, 0.32, 0.4);
      cyl(g, goldMat, 0, 0.94, -0.18, 0.02, 0.16, 8);
      break;
    }

    case 'park': {
      const pond = pal.std('#38BDF8', 0.16, 0.1, { water: true });
      box(g, pal.std('#D6D3D1', 0.9), 0, 0.06, 0, 0.14, 0.015, 0.86, 0, false, true);
      box(g, pal.std('#D6D3D1', 0.9), 0, 0.06, 0, 0.86, 0.015, 0.14, 0, false, true);
      cyl(g, pond, 0.18, 0.062, 0.18, 0.19, 0.018, 12);
      addMiniTree(g, pal, -0.25, 0.05, -0.24, 0.95, 'cherry');
      addMiniTree(g, pal, 0.24, 0.05, -0.25, 0.88, 'pine');
      addMiniTree(g, pal, -0.26, 0.05, 0.24, 0.85, 'gold');
      break;
    }

    case 'plaza': {
      const tile = pal.std('#E2E8F0', 0.75);
      const teal = pal.std('#0D9488', 0.32, 0.35);
      const water = pal.std('#38BDF8', 0.14, 0.1, { emissive: '#0284C7', emissiveIntensity: 0.25, water: true });
      box(g, tile, 0, 0.06, 0, 0.88, 0.03, 0.88, 0, false, true);
      cyl(g, whiteMat, 0, 0.11, 0, 0.28, 0.08, 12);
      cyl(g, water, 0, 0.155, 0, 0.24, 0.02, 12);
      // Iconic tilted art cube sculpture
      const cube = addMesh(g, UNIT_BOX, teal, 0, 0.34, 0, 0.22, 0.22, 0.22, Math.PI / 4, Math.PI / 5, Math.PI / 6);
      animated.push({ type: 'fountain', mesh: cube });
      addMiniTree(g, pal, -0.34, 0.07, -0.34, 0.65, 'cherry');
      addMiniTree(g, pal, 0.34, 0.07, 0.34, 0.65, 'cherry');
      break;
    }

    case 'water_park': {
      const pool = pal.std('#06B6D4', 0.12, 0.15, { emissive: '#06B6D4', emissiveIntensity: 0.25, water: true });
      box(g, pool, 0, 0.075, 0.06, 0.78, 0.04, 0.66, 0, false, true);
      // Spiral water slide tower
      cyl(g, whiteMat, -0.22, 0.36, -0.18, 0.08, 0.62, 10);
      addMesh(g, UNIT_TORUS, pal.std('#F97316', 0.38), -0.14, 0.44, -0.12, 0.34, 0.34, 0.34, 0, Math.PI / 2.4, 0);
      addMesh(g, UNIT_TORUS, pal.std('#EC4899', 0.38), 0.16, 0.32, -0.06, 0.28, 0.28, 0.28, 0, Math.PI / 2.2, 0.2);
      addMiniTree(g, pal, 0.34, 0.06, 0.3, 0.72, 'palm');
      break;
    }

    case 'sports_arena': {
      const arenaBlue = pal.std('#2563EB', 0.35, 0.35);
      const court = pal.std('#0284C7', 0.55);
      cyl(g, whiteMat, 0, 0.18, 0, 0.43, 0.26, 12);
      cyl(g, court, 0, 0.315, 0, 0.32, 0.02, 12);
      // Sweeping twin blue curved roofs
      addMesh(g, UNIT_TORUS, arenaBlue, 0, 0.34, 0, 0.74, 0.74, 0.4, 0, Math.PI / 2, 0);
      box(g, arenaBlue, -0.24, 0.36, 0, 0.18, 0.14, 0.62);
      box(g, arenaBlue, 0.24, 0.36, 0, 0.18, 0.14, 0.62);
      break;
    }

    case 'stadium': {
      const silver = pal.std('#E2E8F0', 0.32, 0.52);
      const crimson = pal.std('#E11D48', 0.42, 0.25);
      const pitch = pal.std('#16A34A', 0.85);
      cyl(g, silver, 0, 0.24, 0, 0.45, 0.36, 12);
      cyl(g, pitch, 0, 0.24, 0, 0.3, 0.37, 12);
      addMesh(g, UNIT_TORUS, silver, 0, 0.42, 0, 0.82, 0.82, 0.5, 0, Math.PI / 2, 0);
      addMesh(g, UNIT_TORUS, crimson, 0, 0.46, 0, 0.74, 0.74, 0.22, 0, Math.PI / 2, 0);
      // 4 glowing stadium floodlight towers
      const flood = pal.std('#FEF08A', 0.2, 0.1, { emissive: '#FEF08A', emissiveIntensity: 1.0, nightWindow: true });
      for (const [fx, fz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) {
        cyl(g, darkConcrete, fx, 0.48, fz, 0.02, 0.52, 6);
        box(g, flood, fx, 0.74, fz, 0.08, 0.05, 0.05);
      }
      break;
    }

    case 'city_hall': {
      const marble = pal.std('#F8FAFC', 0.62);
      const baseH = lv === 1 ? 0.4 : lv === 2 ? 0.54 : 0.68;
      box(g, stone, 0, 0.1, 0, 0.86, 0.12, 0.82);
      box(g, marble, 0, 0.16 + baseH / 2, 0, 0.74, baseH, 0.64);
      addWindowBands(g, warmWin, 0, 0, 0.74, 0.64, 0.26, lv + 1, 0.16, 0.07);
      // Classical front colonnade
      for (let i = -2; i <= 2; i++) {
        cyl(g, marble, i * 0.13, 0.16 + baseH * 0.46, 0.34, 0.026, baseH * 0.88, 8);
      }
      // Golden dome crown (larger & grander at Lv.2/3)
      const domeR = lv === 1 ? 0.24 : lv === 2 ? 0.28 : 0.34;
      cyl(g, marble, 0, 0.16 + baseH + 0.1, 0, domeR * 0.9, 0.2, 12);
      sphere(g, goldMat, 0, 0.16 + baseH + 0.22, 0, domeR * 2, domeR * 1.65, domeR * 2);
      cyl(g, goldMat, 0, 0.16 + baseH + 0.22 + domeR * 1.1, 0, 0.018, 0.22, 8);
      break;
    }

    case 'aquarium': {
      const waveGlass = pal.glass('#0EA5E9', '#38BDF8');
      box(g, pal.std('#0369A1', 0.3, 0.25), 0, 0.12, 0, 0.84, 0.14, 0.78);
      sphere(g, waveGlass, -0.1, 0.28, 0, 0.64, 0.46, 0.62);
      sphere(g, pal.glass('#38BDF8', '#7DD3FC'), 0.22, 0.24, 0.06, 0.42, 0.34, 0.46);
      box(g, whiteMat, 0, 0.18, 0.36, 0.48, 0.12, 0.1);
      break;
    }

    case 'grand_hotel': {
      const goldGlass = pal.glass('#F59E0B', '#FDE68A', 0.4);
      box(g, stone, 0, 0.16, 0, 0.82, 0.22, 0.82);
      cyl(g, goldGlass, 0, 0.98, 0, 0.3, 1.56, 12);
      for (const ry of [0.55, 1.0, 1.45, 1.76]) {
        cyl(g, goldMat, 0, ry, 0, 0.32, 0.05, 12);
      }
      cyl(g, goldMat, 0, 1.88, 0, 0.18, 0.18, 12);
      const crown = sphere(g, pal.std('#FEF08A', 0.2, 0.4, { emissive: '#F59E0B', emissiveIntensity: 0.9, beacon: true }), 0, 2.05, 0, 0.1);
      animated.push({ type: 'beacon', mesh: crown });
      break;
    }

    case 'central_park': {
      const conservatory = pal.glass('#A7F3D0', '#6EE7B7');
      box(g, pal.std('#16A34A', 0.88), 0, 0.06, 0, 0.88, 0.03, 0.88, 0, false, true);
      cyl(g, whiteMat, 0, 0.14, 0, 0.28, 0.14, 12);
      sphere(g, conservatory, 0, 0.26, 0, 0.54, 0.44, 0.54);
      addMiniTree(g, pal, -0.32, 0.07, -0.3, 0.88, 'cherry');
      addMiniTree(g, pal, 0.32, 0.07, -0.3, 0.88, 'gold');
      addMiniTree(g, pal, -0.32, 0.07, 0.3, 0.85, 'pine');
      addMiniTree(g, pal, 0.32, 0.07, 0.3, 0.85, 'cherry');
      break;
    }

    case 'tower': {
      // Iconic Sky Observation TV Tower
      const shaft = pal.std('#E2E8F0', 0.35, 0.5);
      const purple = pal.std('#9333EA', 0.28, 0.4, { emissive: '#A855F7', emissiveIntensity: 0.65, nightWindow: true });
      cyl(g, darkConcrete, 0, 0.14, 0, 0.34, 0.18, 8);
      cyl(g, shaft, 0, 1.15, 0, 0.085, 2.05, 10);
      sphere(g, purple, 0, 1.32, 0, 0.4, 0.36, 0.4);
      sphere(g, purple, 0, 1.88, 0, 0.26, 0.24, 0.26);
      cyl(g, whiteMat, 0, 2.38, 0, 0.022, 0.52, 6);
      const tip = sphere(g, pal.std('#F43F5E', 0.2, 0.1, { emissive: '#F43F5E', emissiveIntensity: 1.2, beacon: true }), 0, 2.66, 0, 0.07);
      animated.push({ type: 'beacon', mesh: tip });
      break;
    }

    case 'bus_stop': {
      const canopy = pal.glass('#38BDF8', '#7DD3FC');
      const blue = pal.std('#0284C7', 0.4, 0.3);
      box(g, pal.std('#475569', 0.85), 0, 0.06, 0, 0.86, 0.03, 0.86);
      box(g, blue, -0.22, 0.18, -0.18, 0.42, 0.24, 0.32);
      box(g, canopy, 0.06, 0.32, 0.08, 0.72, 0.05, 0.5);
      for (const [px, pz] of [[-0.26, 0.26], [0.34, 0.26], [0.34, -0.12]]) {
        cyl(g, whiteMat, px, 0.18, pz, 0.022, 0.26, 6);
      }
      break;
    }

    case 'metro_station': {
      const arch = pal.glass('#38BDF8', '#BAE6FD');
      const cyan = pal.std('#06B6D4', 0.35, 0.35);
      box(g, darkConcrete, 0, 0.18, 0, 0.84, 0.26, 0.76);
      // Elevated platform deck + sleek modern glass canopy
      box(g, pal.std('#E2E8F0', 0.6), 0, 0.56, 0, 0.9, 0.1, 0.82);
      for (const [px, pz] of [[-0.32, -0.26], [0.32, -0.26], [-0.32, 0.26], [0.32, 0.26]]) {
        cyl(g, darkConcrete, px, 0.34, pz, 0.055, 0.42, 8);
      }
      box(g, arch, 0, 0.84, 0, 0.82, 0.18, 0.68);
      box(g, cyan, 0, 0.95, 0, 0.86, 0.05, 0.12);
      break;
    }

    case 'rail_hub': {
      // Grand Classical Central Train Station with arched glass train shed
      const hubStone = pal.std('#E5DED0', 0.74);
      const shedGlass = pal.glass('#93C5FD', '#E0F2FE');
      const steel = pal.std('#334155', 0.42, 0.55);
      box(g, pal.std('#CBD5E1', 0.8), 0, 0.08, 0, 0.92, 0.08, 0.92);
      // Grand classical concourse front
      box(g, hubStone, 0, 0.32, 0.24, 0.84, 0.44, 0.34);
      addWindowBands(g, warmWin, 0, 0.24, 0.84, 0.34, 0.24, 2, 0.14, 0.07);
      // Clock pediment
      box(g, hubStone, 0, 0.62, 0.26, 0.28, 0.24, 0.2);
      cyl(g, goldMat, 0, 0.64, 0.37, 0.075, 0.02, 12, 0, Math.PI / 2);
      // Arched glass train shed behind concourse
      cyl(g, shedGlass, 0, 0.34, -0.16, 0.36, 0.76, 12, 0, 0, Math.PI / 2);
      for (const sx of [-0.34, 0, 0.34]) {
        cyl(g, steel, sx, 0.34, -0.16, 0.375, 0.04, 12, 0, 0, Math.PI / 2);
      }
      break;
    }

    default: {
      box(g, pal.std('#64748B', 0.7), 0, 0.3, 0, 0.68, 0.5, 0.68);
      break;
    }
  }

  g.userData.animated = animated;
  return g;
}

export function createTreePrefab(pal, kind = 'pine') {
  const g = new Group();
  addMiniTree(g, pal, 0, 0, 0, 1.35, kind);
  return g;
}
