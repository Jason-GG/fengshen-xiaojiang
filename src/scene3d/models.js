// 2.5D-faithful procedural 3D architectural catalog for all 35 Pocket Mayor facilities (Lv.1-3), trees & props
// Silhouettes, palettes, roofs, and CanvasTexture facades are modeled 1-to-1 after assets/buildings-atlas.png
import {
  Group,
  Mesh,
  BoxGeometry,
  CylinderGeometry,
  ConeGeometry,
  SphereGeometry,
  TorusGeometry,
  IcosahedronGeometry,
  MeshStandardMaterial,
  Color,
} from 'three';
import { TextureKit } from './textures.js';

// Shared unit geometries (reused across all buildings for low memory & high GPU throughput)
const UNIT_BOX = new BoxGeometry(1, 1, 1);
const UNIT_CYL_6 = new CylinderGeometry(0.5, 0.5, 1, 6);
const UNIT_CYL_8 = new CylinderGeometry(0.5, 0.5, 1, 8);
const UNIT_CYL_12 = new CylinderGeometry(0.5, 0.5, 1, 12);
const UNIT_CYL_16 = new CylinderGeometry(0.5, 0.5, 1, 16);
const UNIT_CONE_4 = new ConeGeometry(0.5, 1, 4);
const UNIT_CONE_8 = new ConeGeometry(0.5, 1, 8);
const UNIT_CONE_12 = new ConeGeometry(0.5, 1, 12);
const UNIT_SPHERE_12 = new SphereGeometry(0.5, 12, 10);
const UNIT_ICO = new IcosahedronGeometry(0.5, 1);
const UNIT_TORUS = new TorusGeometry(0.5, 0.14, 8, 20);
const UNIT_ARCH = new TorusGeometry(0.5, 0.11, 8, 18, Math.PI);

export class MaterialPalette {
  constructor() {
    this._cache = new Map();
    this.tex = new TextureKit();
    this.nightWindows = [];
    this.beacons = [];
    this.waters = [];
  }

  std(hex, roughness = 0.72, metalness = 0.08, opts = {}) {
    const key = `s:${hex}:${roughness}:${metalness}:${opts.emissive || ''}:${opts.opacity ?? 1}:${!!opts.transparent}`;
    if (this._cache.has(key)) return this._cache.get(key);
    const mat = new MeshStandardMaterial({
      color: new Color(hex),
      roughness,
      metalness,
      emissive: opts.emissive ? new Color(opts.emissive) : new Color(0x000000),
      emissiveIntensity: opts.emissiveIntensity || 0,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1,
    });
    this._cache.set(key, mat);
    if (opts.nightWindow) this.nightWindows.push({ mat, nightScale: opts.nightScale ?? 0.65 });
    if (opts.beacon) this.beacons.push(mat);
    if (opts.water) this.waters.push(mat);
    return mat;
  }

  textured(texName, opts = {}) {
    const key = `t:${texName}:${opts.color || '#FFFFFF'}:${opts.roughness ?? 0.65}:${opts.metalness ?? 0.1}:${opts.emissiveTex || ''}:${opts.opacity ?? 1}`;
    if (this._cache.has(key)) return this._cache.get(key);
    const map = this.tex.get(texName);
    const emissiveMap = opts.emissiveTex ? this.tex.get(opts.emissiveTex) : null;
    const mat = new MeshStandardMaterial({
      color: new Color(opts.color || '#FFFFFF'),
      map: map || null,
      roughness: opts.roughness ?? 0.65,
      metalness: opts.metalness ?? 0.1,
      emissive: emissiveMap ? new Color(opts.emissiveColor || '#FFEFA8') : new Color(0x000000),
      emissiveMap: emissiveMap || null,
      emissiveIntensity: emissiveMap ? 0.04 : 0,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1,
    });
    this._cache.set(key, mat);
    if (emissiveMap || opts.nightWindow) {
      this.nightWindows.push({ mat, nightScale: opts.nightScale ?? 0.72 });
    }
    return mat;
  }

  glass(hex = '#5BC6E8', nightGlow = '#FEF08A', nightScale = 0.58) {
    const key = `g:${hex}:${nightGlow}:${nightScale}`;
    if (this._cache.has(key)) return this._cache.get(key);
    const mat = new MeshStandardMaterial({
      color: new Color(hex),
      roughness: 0.18,
      metalness: 0.28,
      emissive: new Color(nightGlow),
      emissiveIntensity: 0.03,
    });
    this._cache.set(key, mat);
    this.nightWindows.push({ mat, nightScale });
    return mat;
  }

  updateNight(night, time) {
    for (const item of this.nightWindows) {
      const m = item.mat || item;
      const sc = item.nightScale ?? 0.65;
      m.emissiveIntensity = 0.03 + night * sc;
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
    for (const m of this._cache.values()) m.dispose();
    this._cache.clear();
    this.tex.dispose();
    this.nightWindows = [];
    this.beacons = [];
    this.waters = [];
  }
}

function addMesh(group, geo, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, cast = true, receive = true) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  if (ry) m.rotation.y = ry;
  if (rx) m.rotation.x = rx;
  if (rz) m.rotation.z = rz;
  m.castShadow = cast;
  m.receiveShadow = receive;
  group.add(m);
  return m;
}

function box(g, mat, x, y, z, sx, sy, sz, ry = 0, cast = true, receive = true) {
  return addMesh(g, UNIT_BOX, mat, x, y, z, sx, sy, sz, ry, 0, 0, cast, receive);
}

function cyl(g, mat, x, y, z, r, h, segs = 12, ry = 0, rx = 0, rz = 0) {
  const geo = segs <= 6 ? UNIT_CYL_6 : segs <= 8 ? UNIT_CYL_8 : segs <= 12 ? UNIT_CYL_12 : UNIT_CYL_16;
  return addMesh(g, geo, mat, x, y, z, r * 2, h, r * 2, ry, rx, rz, true, true);
}

function cone(g, mat, x, y, z, r, h, pyramid = false, ry = 0) {
  const geo = pyramid ? UNIT_CONE_4 : UNIT_CONE_8;
  return addMesh(g, geo, mat, x, y, z, r * 2, h, r * 2, ry, 0, 0, true, true);
}

function sphere(g, mat, x, y, z, sx, sy = sx, sz = sx) {
  return addMesh(g, UNIT_SPHERE_12, mat, x, y, z, sx, sy, sz, 0, 0, 0, true, true);
}

// Lush 2.5D-matched miniature trees (rounded multi-puff leafy canopies instead of rigid low-poly spikes)
function addMiniTree(g, pal, x, y, z, scale = 1, kind = 'oak') {
  const trunk = pal.std('#7D5233', 0.88);
  if (kind === 'palm') {
    cyl(g, trunk, x, y + 0.14 * scale, z, 0.02 * scale, 0.28 * scale, 6, 0, 0.1, 0.06);
    const frond = pal.std('#34A853', 0.78);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 + 0.3;
      box(g, frond, x + Math.cos(a) * 0.08 * scale, y + 0.27 * scale, z + Math.sin(a) * 0.08 * scale, 0.16 * scale, 0.022 * scale, 0.055 * scale, -a);
    }
    return;
  }
  if (kind === 'cypress') {
    cyl(g, trunk, x, y + 0.05 * scale, z, 0.02 * scale, 0.1 * scale, 6);
    addMesh(g, UNIT_CONE_8, pal.std('#2E7D32', 0.84), x, y + 0.2 * scale, z, 0.13 * scale, 0.28 * scale, 0.13 * scale);
    return;
  }
  cyl(g, trunk, x, y + 0.075 * scale, z, 0.024 * scale, 0.15 * scale, 6);
  if (kind === 'cherry') {
    const pink = pal.std('#F48FB1', 0.78);
    const soft = pal.std('#FCE4EC', 0.76);
    sphere(g, pink, x, y + 0.19 * scale, z, 0.21 * scale, 0.16 * scale, 0.21 * scale);
    sphere(g, soft, x + 0.05 * scale, y + 0.23 * scale, z - 0.03 * scale, 0.14 * scale, 0.12 * scale, 0.14 * scale);
    sphere(g, pink, x - 0.05 * scale, y + 0.18 * scale, z + 0.04 * scale, 0.13 * scale, 0.11 * scale, 0.13 * scale);
  } else if (kind === 'gold') {
    const amber = pal.std('#E59824', 0.8);
    const sun = pal.std('#F5C042', 0.78);
    sphere(g, amber, x, y + 0.19 * scale, z, 0.2 * scale, 0.16 * scale, 0.2 * scale);
    sphere(g, sun, x + 0.04 * scale, y + 0.23 * scale, z - 0.03 * scale, 0.13 * scale, 0.12 * scale, 0.13 * scale);
  } else {
    // Rich sunlit oak / plane tree puff (matches 2.5D lush trees)
    const leafDark = pal.std('#3E9138', 0.82);
    const leafLight = pal.std('#65B945', 0.8);
    sphere(g, leafDark, x, y + 0.18 * scale, z, 0.2 * scale, 0.15 * scale, 0.2 * scale);
    sphere(g, leafLight, x + 0.045 * scale, y + 0.22 * scale, z - 0.035 * scale, 0.14 * scale, 0.12 * scale, 0.14 * scale);
    sphere(g, leafLight, x - 0.05 * scale, y + 0.2 * scale, z + 0.03 * scale, 0.12 * scale, 0.1 * scale, 0.12 * scale);
  }
}

export function createBuildingMesh(b, pal, gx = 0, gy = 0) {
  const g = new Group();
  const id = b.id;
  const lv = b.level || 1;
  const cleanTech = !!b.cleanTech;
  const variant = ((gx * 17 + gy * 31) & 3);
  const animated = [];

  // Shared 2.5D-faithful base materials
  const whiteMat = pal.std('#F8FAFC', 0.52, 0.06);
  const creamMat = pal.std('#F5EFE2', 0.66, 0.04);
  const stoneMat = pal.std('#E7E0D2', 0.74, 0.04);
  const concrete = pal.std('#CBD5E1', 0.76, 0.06);
  const steelMat = pal.std('#64748B', 0.42, 0.48);
  const lawn = pal.std('#65B543', 0.86, 0.02);
  const hedge = pal.std('#3F9336', 0.84, 0.02);
  const goldMat = pal.std('#E5B856', 0.28, 0.62);
  const poolCyan = pal.std('#2BC4E8', 0.14, 0.12, { emissive: '#0891B2', emissiveIntensity: 0.16, water: true });
  const warmWin = pal.glass('#78C3DE', '#FEF08A', 0.62);
  const coolWin = pal.glass('#54BFE0', '#BAE6FD', 0.52);

  // Subtle grounded architectural plinth matching 2.5D tile bases
  const plinthColor =
    id === 'park' || id === 'central_park' || id === 'wind_turbine' || id === 'water_tower'
      ? '#69B646'
      : id === 'plaza' || id === 'city_hall' || id === 'commercial' || id === 'grand_hotel' || id === 'tower'
        ? '#E6E9EE'
        : id === 'water_park' || id === 'aquarium'
          ? '#DCEAF2'
          : '#DCD8CE';
  box(g, pal.std(plinthColor, 0.82, 0.03), 0, 0.022, 0, 0.92, 0.044, 0.92, 0, false, true);

  switch (id) {
    // 1. RESIDENTIAL (Lv.1 Twin Cottages | Lv.2 Haussmann Brick Mansion | Lv.3 Stepped Ivory Terrace Tower)
    case 'residential': {
      if (lv === 1) {
        const wall = pal.std(variant % 2 === 0 ? '#FFF7E8' : '#FDF3DC', 0.72);
        const roof = pal.textured('terracottaRoof', { roughness: 0.74 });
        const fence = pal.std('#F8FAFC', 0.65);
        box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
        // Subtle white picket fence rails along front & side
        box(g, fence, 0, 0.085, 0.42, 0.84, 0.045, 0.02, 0, false, false);
        box(g, fence, -0.42, 0.085, 0, 0.02, 0.045, 0.84, 0, false, false);
        // Twin cozy gabled cottages (matches atlas Row 6 Col 5)
        box(g, wall, -0.17, 0.16, -0.13, 0.32, 0.2, 0.3);
        cone(g, roof, -0.17, 0.33, -0.13, 0.25, 0.15, true, Math.PI / 4);
        box(g, warmWin, -0.17, 0.16, 0.025, 0.1, 0.08, 0.015, 0, false, false);

        box(g, wall, 0.18, 0.15, 0.14, 0.3, 0.18, 0.28);
        cone(g, roof, 0.18, 0.31, 0.14, 0.23, 0.14, true, Math.PI / 4);
        box(g, warmWin, 0.18, 0.15, 0.285, 0.1, 0.075, 0.015, 0, false, false);
        // Tiny red parked car on driveway + lush oak tree
        box(g, pal.std('#DC2626', 0.4, 0.25), -0.16, 0.085, 0.25, 0.13, 0.05, 0.08);
        addMiniTree(g, pal, 0.18, 0.055, -0.24, 0.88, 'oak');
        addMiniTree(g, pal, -0.3, 0.055, 0.14, 0.56, 'oak');
      } else if (lv === 2) {
        // Haussmann L-shaped European terracotta brick apartment + slate mansard roof (matches atlas Row 4 Col 5)
        const brick = pal.textured('res2Brick', { roughness: 0.74, emissiveTex: 'res3Emissive', nightScale: 0.45 });
        const mansard = pal.textured('mansardSlate', { roughness: 0.68 });
        box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
        // L-shaped main brick mass
        box(g, brick, -0.05, 0.36, -0.12, 0.72, 0.62, 0.44);
        box(g, brick, -0.19, 0.36, 0.14, 0.44, 0.62, 0.42);
        // Cream cornice trim
        box(g, creamMat, -0.05, 0.68, -0.12, 0.75, 0.04, 0.47);
        box(g, creamMat, -0.19, 0.68, 0.14, 0.47, 0.04, 0.45);
        // Slate-blue mansard roof + dormer accents
        box(g, mansard, -0.05, 0.76, -0.12, 0.66, 0.14, 0.38);
        box(g, mansard, -0.19, 0.76, 0.14, 0.38, 0.14, 0.36);
        box(g, creamMat, 0.04, 0.77, 0.08, 0.08, 0.07, 0.04);
        box(g, creamMat, -0.18, 0.77, 0.33, 0.08, 0.07, 0.04);
        // Lush corner courtyard trees
        addMiniTree(g, pal, 0.24, 0.055, 0.26, 0.72, 'oak');
        addMiniTree(g, pal, 0.14, 0.055, 0.34, 0.56, 'oak');
      } else {
        // Lv.3 Luxury Cream Stepped Terrace High-Rise with sky-blue balconies & rooftop gardens (matches atlas Row 1 Col 5!)
        const res3 = pal.textured('res3Facade', {
          roughness: 0.58,
          metalness: 0.06,
          emissiveTex: 'res3Emissive',
          emissiveColor: '#FFEBA0',
          nightScale: 0.68,
        });
        box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
        // Ground stone podium
        box(g, creamMat, 0, 0.11, 0, 0.76, 0.12, 0.74);
        // Main lower residential volume (warm cream + sky-blue glass balconies)
        box(g, res3, 0, 0.52, -0.02, 0.68, 0.72, 0.66);
        box(g, creamMat, 0, 0.89, -0.02, 0.71, 0.032, 0.69);
        // Stepped mid terrace setback + lush green balcony garden edge
        box(g, hedge, 0.06, 0.92, 0.22, 0.56, 0.05, 0.16);
        box(g, res3, -0.04, 1.09, -0.08, 0.52, 0.38, 0.5);
        box(g, creamMat, -0.04, 1.29, -0.08, 0.55, 0.03, 0.53);
        // Upper penthouse terrace + lush green roof park
        box(g, hedge, -0.04, 1.32, 0.08, 0.44, 0.05, 0.14);
        box(g, res3, -0.06, 1.44, -0.14, 0.36, 0.26, 0.34);
        box(g, creamMat, -0.06, 1.58, -0.14, 0.39, 0.028, 0.37);
        box(g, hedge, -0.06, 1.61, -0.14, 0.31, 0.055, 0.29);
        addMiniTree(g, pal, -0.08, 1.62, -0.16, 0.42, 'oak');
        addMiniTree(g, pal, 0.33, 0.055, 0.3, 0.58, 'oak');
        addMiniTree(g, pal, -0.33, 0.055, 0.31, 0.52, 'oak');
      }
      break;
    }

    // 2. VILLA (Mediterranean Stucco Mansion + Terracotta Hipped Roof + Turquoise Pool + Palms, atlas Row 5 Col 3)
    case 'villa': {
      const stucco = pal.std('#FDF5E6', 0.72);
      const terra = pal.textured('terracottaRoof', { roughness: 0.74 });
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Sparkling turquoise swimming pool + white stone pool deck + sun umbrella
      box(g, whiteMat, 0.14, 0.068, 0.21, 0.44, 0.03, 0.28, 0, false, true);
      box(g, poolCyan, 0.14, 0.078, 0.21, 0.36, 0.024, 0.21, 0, false, true);
      cyl(g, pal.std('#0EA5E9', 0.55), -0.14, 0.15, 0.24, 0.085, 0.03, 8);
      cyl(g, whiteMat, -0.14, 0.1, 0.24, 0.01, 0.09, 6);
      // Two-story Mediterranean cream villa + stepped wing
      const h = lv === 1 ? 0.26 : lv === 2 ? 0.36 : 0.46;
      box(g, stucco, -0.08, 0.05 + h / 2, -0.14, 0.52, h, 0.38);
      cone(g, terra, -0.08, 0.05 + h + 0.09, -0.14, 0.38, 0.18, true, Math.PI / 4);
      box(g, warmWin, -0.08, 0.18, 0.055, 0.32, 0.09, 0.015, 0, false, false);
      // Side patio wing
      box(g, stucco, 0.24, 0.16, -0.12, 0.24, 0.22, 0.28);
      cone(g, terra, 0.24, 0.33, -0.12, 0.2, 0.13, true, Math.PI / 4);
      addMiniTree(g, pal, -0.34, 0.055, 0.28, 0.78, 'palm');
      addMiniTree(g, pal, 0.35, 0.055, -0.3, 0.72, 'oak');
      break;
    }

    // 3. COMMERCIAL (Lv.1 Parisian Café | Lv.2 Terracotta Glass Office | Lv.3 Curved Sail Skyscraper + Golden Helipad Tower!)
    case 'commercial': {
      if (lv === 1) {
        // Parisian corner café & boutique with green/orange striped awnings (atlas Row 5 Col 5)
        const facade = pal.std('#F6E8CC', 0.7);
        const trim = pal.std('#FFFDF7', 0.62);
        const greenAwn = pal.std('#16A34A', 0.65);
        const orangeAwn = pal.std('#EA580C', 0.65);
        box(g, stoneMat, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
        box(g, facade, -0.04, 0.27, -0.04, 0.66, 0.44, 0.62);
        box(g, trim, -0.04, 0.5, -0.04, 0.7, 0.045, 0.66);
        // Warm glowing ground shop windows + striped awnings
        box(g, pal.std('#FDE68A', 0.35, 0.1, { emissive: '#F59E0B', emissiveIntensity: 0.25, nightWindow: true }), -0.04, 0.14, 0.275, 0.56, 0.14, 0.02);
        box(g, warmWin, -0.04, 0.36, 0.275, 0.52, 0.11, 0.02);
        box(g, greenAwn, -0.18, 0.22, 0.31, 0.28, 0.045, 0.11);
        box(g, orangeAwn, 0.12, 0.22, 0.31, 0.28, 0.045, 0.11);
        box(g, orangeAwn, 0.33, 0.22, -0.04, 0.11, 0.045, 0.44);
        // Outdoor café parasol
        cyl(g, pal.std('#EAB308', 0.55), 0.26, 0.13, 0.32, 0.075, 0.025, 8);
      } else if (lv === 2) {
        // Warm terracotta-pilaster & sky-blue glass office block (atlas Row 1 Col 4)
        const office = pal.textured('comm2Facade', {
          roughness: 0.56,
          metalness: 0.16,
          emissiveTex: 'glassEmissive',
          emissiveColor: '#BAE6FD',
          nightScale: 0.55,
        });
        const terra = pal.std('#C86D4A', 0.72);
        box(g, stoneMat, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
        box(g, office, 0, 0.52, 0, 0.68, 0.94, 0.64);
        // Corner pilasters & warm roof cornice
        box(g, terra, 0, 1.0, 0, 0.72, 0.045, 0.68);
        box(g, creamMat, 0, 1.025, 0, 0.64, 0.02, 0.6);
        // Rooftop HVAC & green terrace planter
        box(g, concrete, -0.14, 1.07, -0.12, 0.18, 0.08, 0.16);
        box(g, hedge, 0.16, 1.06, 0.14, 0.2, 0.06, 0.16);
      } else {
        // Lv.3 Iconic Curved Sail Turquoise-Glass Skyscraper + Golden-Ribbed Cylinder with Green 'H' Helipad (atlas Row 1 Col 1!)
        const sailGlass = pal.textured('comm3Glass', {
          roughness: 0.24,
          metalness: 0.26,
          emissiveTex: 'glassEmissive',
          emissiveColor: '#9CE3FC',
          nightScale: 0.58,
        });
        const helipad = pal.textured('helipadH', { roughness: 0.55 });
        // Grand white stepped plaza podium
        box(g, whiteMat, 0, 0.08, 0, 0.86, 0.08, 0.86);
        box(g, pal.std('#E2E8F0', 0.65), 0, 0.14, 0, 0.76, 0.06, 0.76);
        // Left: Sweeping stepped sail-profile turquoise glass skyscraper with white architectural ribs
        box(g, sailGlass, -0.14, 0.92, -0.06, 0.34, 1.56, 0.44);
        box(g, sailGlass, -0.16, 1.82, -0.06, 0.26, 0.28, 0.36);
        box(g, whiteMat, -0.18, 2.02, -0.06, 0.18, 0.14, 0.26);
        // Crisp white vertical structural spine fins
        box(g, whiteMat, -0.315, 0.96, -0.06, 0.032, 1.66, 0.46);
        box(g, whiteMat, 0.035, 0.86, -0.06, 0.032, 1.46, 0.46);
        // Right: Sleek cylindrical glass tower with champagne-gold ribs & bright green 'H' helipad roof!
        cyl(g, sailGlass, 0.18, 0.76, 0.1, 0.21, 1.24, 16);
        cyl(g, goldMat, 0.18, 0.76, 0.1, 0.218, 0.045, 16);
        cyl(g, goldMat, 0.18, 1.12, 0.1, 0.218, 0.045, 16);
        cyl(g, goldMat, 0.18, 1.38, 0.1, 0.222, 0.05, 16);
        cyl(g, helipad, 0.18, 1.41, 0.1, 0.19, 0.02, 16);
        // Subtle rooftop spire + aviation beacon
        cyl(g, whiteMat, -0.18, 2.18, -0.06, 0.012, 0.2, 6);
        const beacon = sphere(g, pal.std('#EF4444', 0.3, 0.1, { emissive: '#EF4444', emissiveIntensity: 0.95, beacon: true }), -0.18, 2.29, -0.06, 0.045);
        animated.push({ type: 'beacon', mesh: beacon });
      }
      break;
    }

    // 4. INDUSTRIAL (Lv.1 Brick Sawtooth | Lv.2 Clean Silver Sawtooth | Lv.3/CleanTech S-Curved Eco-Campus!)
    case 'industrial': {
      if (cleanTech || lv >= 3) {
        // Iconic S-curved white futuristic eco-campus with elongated rounded turquoise glass wings, green rooftop parks & pond (atlas Row 7 Col 4!)
        const ecoGlass = pal.textured('comm3Glass', { roughness: 0.24, metalness: 0.22, emissiveTex: 'glassEmissive', nightScale: 0.5 });
        box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
        // Courtyard reflection pond
        cyl(g, poolCyan, -0.18, 0.068, 0.26, 0.14, 0.02, 12);
        // Twin elongated curved modern glass-ribbon wings with crisp white roof overhangs & sky-meadows
        addMesh(g, UNIT_CYL_16, ecoGlass, -0.14, 0.21, -0.2, 0.52, 0.28, 0.26, -0.28);
        addMesh(g, UNIT_CYL_16, whiteMat, -0.14, 0.36, -0.2, 0.56, 0.04, 0.3, -0.28);
        addMesh(g, UNIT_CYL_16, hedge, -0.14, 0.39, -0.2, 0.46, 0.035, 0.22, -0.28);

        addMesh(g, UNIT_CYL_16, ecoGlass, 0.14, 0.19, 0.18, 0.52, 0.24, 0.26, -0.28);
        addMesh(g, UNIT_CYL_16, whiteMat, 0.14, 0.32, 0.18, 0.56, 0.04, 0.3, -0.28);
        addMesh(g, UNIT_CYL_16, hedge, 0.14, 0.35, 0.18, 0.46, 0.035, 0.22, -0.28);

        // Sweeping elevated connecting glass skybridge with green roof
        box(g, ecoGlass, 0, 0.25, -0.01, 0.48, 0.13, 0.18, -0.78);
        box(g, whiteMat, 0, 0.325, -0.01, 0.5, 0.035, 0.2, -0.78);
        box(g, hedge, 0, 0.35, -0.01, 0.42, 0.03, 0.13, -0.78);
        addMiniTree(g, pal, -0.18, 0.4, -0.22, 0.42, 'oak');
        addMiniTree(g, pal, 0.18, 0.36, 0.18, 0.4, 'oak');
      } else if (lv === 2) {
        // Modern silver-white & sky-blue sawtooth clean factory (atlas Row 6 Col 3)
        const wall = pal.std('#EBF2F7', 0.56, 0.14);
        const sky = pal.std('#6CC5E8', 0.3, 0.25);
        box(g, concrete, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
        box(g, wall, -0.02, 0.22, -0.02, 0.72, 0.34, 0.6);
        for (let i = -1; i <= 1; i++) {
          box(g, wall, -0.02 + i * 0.22, 0.44, -0.02, 0.18, 0.12, 0.58);
          box(g, sky, -0.02 + i * 0.22 + 0.05, 0.45, -0.02, 0.08, 0.1, 0.56);
        }
        box(g, pal.std('#0EA5E9', 0.45), 0.18, 0.1, 0.35, 0.14, 0.09, 0.08);
      } else {
        // Lv.1 Red-brick sawtooth workshop + shipping containers (atlas Row 7 Col 3)
        const brick = pal.std('#B8533B', 0.78);
        const slate = pal.std('#475569', 0.7);
        box(g, concrete, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
        box(g, brick, -0.06, 0.2, -0.04, 0.66, 0.3, 0.56);
        for (let i = -1; i <= 1; i++) {
          box(g, slate, -0.06 + i * 0.2, 0.4, -0.04, 0.17, 0.11, 0.54);
        }
        box(g, pal.std('#0284C7', 0.55), 0.06, 0.11, 0.33, 0.2, 0.11, 0.1);
        box(g, pal.std('#D97706', 0.58), 0.28, 0.11, 0.33, 0.16, 0.11, 0.1);
      }
      break;
    }

    // 5. WIND TURBINE (atlas Row 2 Col 2)
    case 'wind_turbine': {
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      cyl(g, concrete, 0, 0.08, 0, 0.14, 0.06, 12);
      box(g, pal.std('#94A3B8', 0.72), -0.26, 0.12, 0.22, 0.18, 0.12, 0.14);
      cyl(g, whiteMat, 0, 0.72, 0, 0.036, 1.24, 10);
      box(g, whiteMat, 0, 1.34, 0.04, 0.085, 0.085, 0.2);
      const rotor = new Group();
      rotor.position.set(0, 1.34, 0.15);
      cyl(g, whiteMat, 0, 0, 0, 0.04, 0.06, 8, 0, Math.PI / 2);
      for (let i = 0; i < 3; i++) {
        const bladeWrap = new Group();
        bladeWrap.rotation.z = (i * Math.PI * 2) / 3;
        box(bladeWrap, whiteMat, 0, 0.25, 0, 0.038, 0.48, 0.014);
        rotor.add(bladeWrap);
      }
      g.add(rotor);
      animated.push({ type: 'windRotor', mesh: rotor, phase: (gx * 0.7 + gy * 1.1) });
      break;
    }

    // 6. SUBSTATION (Twin Tall Steel Lattice Transmission Pylons + Transformers + Control House, atlas Row 2 Col 4)
    case 'substation': {
      const pylon = pal.std('#94A3B8', 0.45, 0.55);
      const amber = pal.std('#F59E0B', 0.4, 0.25, { emissive: '#F59E0B', emissiveIntensity: 0.28 });
      box(g, concrete, 0, 0.055, 0, 0.86, 0.03, 0.86, 0, false, true);
      // Twin tall transmission towers
      for (const [tx, tz] of [[-0.24, -0.2], [0.16, -0.24]]) {
        cyl(g, pylon, tx, 0.54, tz, 0.055, 0.96, 4, Math.PI / 4);
        box(g, pylon, tx, 0.74, tz, 0.34, 0.03, 0.04);
        box(g, pylon, tx, 0.92, tz, 0.24, 0.03, 0.04);
      }
      // White control building + transformer bays
      box(g, whiteMat, 0.22, 0.17, 0.22, 0.3, 0.22, 0.24);
      box(g, steelMat, -0.18, 0.18, 0.18, 0.26, 0.24, 0.24);
      for (const ix of [-0.26, -0.12, 0.02]) {
        cyl(g, amber, ix, 0.34, 0.18, 0.032, 0.11, 8);
      }
      break;
    }

    // 7. POWER PLANT (Red-Brick Turbine Hall + Dark Boiler Structure + Twin Red/White Striped Stacks, atlas Row 2 Col 1)
    case 'power_plant': {
      const brick = pal.std('#B85640', 0.78);
      const darkSteel = pal.std('#475569', 0.65, 0.25);
      box(g, concrete, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      box(g, brick, -0.14, 0.2, 0.12, 0.52, 0.3, 0.44);
      box(g, darkSteel, -0.04, 0.38, -0.12, 0.46, 0.42, 0.36);
      for (const [sx, sz] of [[0.06, -0.22], [0.28, -0.18]]) {
        cyl(g, whiteMat, sx, 0.66, sz, 0.062, 1.2, 12);
        cyl(g, pal.std('#DC2626', 0.68), sx, 0.86, sz, 0.065, 0.14, 12);
        cyl(g, pal.std('#DC2626', 0.68), sx, 1.12, sz, 0.065, 0.14, 12);
      }
      break;
    }

    // 8. SOLAR PLANT (Gleaming Tilted Deep-Blue PV Arrays + White Inverter Shack, atlas Row 8 Col 1)
    case 'solar_plant': {
      const pv = pal.textured('solarGrid', { roughness: 0.22, metalness: 0.48 });
      box(g, pal.std('#E2E8F0', 0.82), 0, 0.05, 0, 0.86, 0.025, 0.86, 0, false, true);
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          if (r === -1 && c === 1) continue;
          const panel = new Group();
          panel.position.set(c * 0.25, 0.14, r * 0.25);
          panel.rotation.x = 0.44;
          box(panel, whiteMat, 0, 0, 0, 0.22, 0.018, 0.19);
          box(panel, pv, 0, 0.011, 0, 0.2, 0.008, 0.17);
          g.add(panel);
        }
      }
      box(g, whiteMat, 0.28, 0.15, -0.26, 0.2, 0.18, 0.18);
      break;
    }

    // 9. FUSION DOME (Pearl-White Glowing Concentric-Ring Dome + Twin White/Cyan Pods, atlas Row 7 Col 2)
    case 'fusion_dome': {
      const plasma = pal.std('#22D3EE', 0.18, 0.25, { emissive: '#06B6D4', emissiveIntensity: 0.9, beacon: true });
      const teal = pal.std('#0EA5A4', 0.35, 0.3);
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      cyl(g, whiteMat, -0.06, 0.12, -0.06, 0.36, 0.12, 16);
      sphere(g, whiteMat, -0.06, 0.26, -0.06, 0.62, 0.46, 0.62);
      const ring1 = addMesh(g, UNIT_TORUS, plasma, -0.06, 0.32, -0.06, 0.56, 0.56, 0.36, 0, Math.PI / 2, 0, false, false);
      addMesh(g, UNIT_TORUS, teal, -0.06, 0.42, -0.06, 0.38, 0.38, 0.28, 0, Math.PI / 2, 0, false, false);
      animated.push({ type: 'beacon', mesh: ring1 });
      // Twin spherical containment pods
      sphere(g, whiteMat, 0.28, 0.19, 0.16, 0.26);
      addMesh(g, UNIT_TORUS, plasma, 0.28, 0.19, 0.16, 0.25, 0.25, 0.18, 0, Math.PI / 2, 0, false, false);
      sphere(g, whiteMat, 0.12, 0.17, 0.32, 0.22);
      break;
    }

    // 10. WATER TOWER (Steel Lattice Trestle + White & Sky-Blue Water Tank, atlas Row 3 Col 1)
    case 'water_tower': {
      const tankBlue = pal.std('#3B82F6', 0.38, 0.22);
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
        cyl(g, steelMat, lx, 0.38, lz, 0.018, 0.68, 6);
      }
      box(g, steelMat, 0, 0.35, 0, 0.28, 0.02, 0.28);
      cyl(g, whiteMat, 0, 0.82, 0, 0.21, 0.3, 16);
      cyl(g, tankBlue, 0, 0.9, 0, 0.216, 0.1, 16);
      cone(g, tankBlue, 0, 1.04, 0, 0.225, 0.15, false);
      box(g, whiteMat, -0.24, 0.11, 0.24, 0.18, 0.12, 0.14);
      break;
    }

    // 11. WATER PUMP (Metallic Silver Sphere + Silos + Twin Circular Blue Clarifiers, atlas Row 6 Col 2)
    case 'water_pump': {
      const silver = pal.std('#D5DEE8', 0.34, 0.52);
      box(g, concrete, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      sphere(g, silver, 0.04, 0.34, -0.18, 0.36);
      cyl(g, silver, -0.26, 0.24, -0.14, 0.11, 0.36, 12);
      box(g, whiteMat, 0.26, 0.18, 0.06, 0.26, 0.24, 0.28);
      for (const [bx, bz] of [[-0.14, 0.22], [0.12, 0.28]]) {
        cyl(g, concrete, bx, 0.09, bz, 0.15, 0.08, 16);
        cyl(g, poolCyan, bx, 0.135, bz, 0.13, 0.018, 16);
      }
      break;
    }

    // 12. WATER PLANT (5 Tall Silver Filtration Silos + 3 Circular Turquoise Aeration Basins + Blue-Roofed Pump House, atlas Row 5 Col 2!)
    case 'water_plant': {
      const silver = pal.std('#D8E2EC', 0.32, 0.56);
      const blueRoof = pal.std('#2563EB', 0.45, 0.2);
      box(g, concrete, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // 5 tall gleaming silver filtration silos in back
      const silos = [[-0.3, -0.24, 0.52], [-0.14, -0.3, 0.58], [0.02, -0.22, 0.56], [-0.16, -0.12, 0.46], [0.16, -0.26, 0.48]];
      for (const [sx, sz, sh] of silos) {
        cyl(g, silver, sx, 0.05 + sh / 2, sz, 0.095, sh, 12);
        sphere(g, silver, sx, 0.05 + sh, sz, 0.18, 0.08, 0.18);
      }
      // 3 circular turquoise aeration clarifier basins with catwalk bridges
      for (const [bx, bz] of [[-0.22, 0.18], [0.04, 0.12], [0.08, 0.34]]) {
        cyl(g, whiteMat, bx, 0.1, bz, 0.14, 0.09, 16);
        cyl(g, poolCyan, bx, 0.15, bz, 0.12, 0.018, 16);
        box(g, concrete, bx, 0.165, bz, 0.24, 0.015, 0.028);
      }
      // Blue-roofed pump house
      box(g, whiteMat, 0.3, 0.17, 0.06, 0.22, 0.22, 0.28);
      box(g, blueRoof, 0.3, 0.3, 0.06, 0.25, 0.06, 0.31);
      break;
    }

    // 13. FIRE STATION (Red Brick + Cream Cornice + Tall Hose Tower + Garage Bays + Red Engine, atlas Row 3 Col 4)
    case 'fire_station': {
      const fire = pal.textured('fireBrick', { roughness: 0.72 });
      box(g, concrete, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      box(g, fire, 0.04, 0.25, -0.02, 0.68, 0.38, 0.56);
      box(g, creamMat, 0.04, 0.455, -0.02, 0.72, 0.045, 0.6);
      // Tall corner hose tower
      box(g, fire, -0.26, 0.48, -0.2, 0.2, 0.86, 0.2);
      box(g, creamMat, -0.26, 0.92, -0.2, 0.23, 0.04, 0.23);
      // Red bay doors + parked tiny fire engine
      box(g, pal.std('#991B1B', 0.6), -0.08, 0.14, 0.265, 0.16, 0.16, 0.02);
      box(g, pal.std('#991B1B', 0.6), 0.16, 0.14, 0.265, 0.16, 0.16, 0.02);
      box(g, pal.std('#EF4444', 0.42, 0.22), 0.14, 0.1, 0.37, 0.18, 0.09, 0.09);
      break;
    }

    // 14. POLICE STATION (White & Cobalt Symmetrical HQ + Arched Portico + Patrol Cars, atlas Row 3 Col 5)
    case 'police_station': {
      const police = pal.textured('policeFacade', { roughness: 0.56 });
      const cobalt = pal.std('#2563EB', 0.42, 0.22);
      box(g, concrete, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      box(g, police, 0, 0.3, -0.04, 0.72, 0.48, 0.56);
      box(g, cobalt, 0, 0.56, -0.04, 0.76, 0.06, 0.6);
      box(g, whiteMat, 0, 0.2, 0.26, 0.28, 0.28, 0.14);
      box(g, cobalt, 0, 0.36, 0.26, 0.32, 0.05, 0.17);
      const beacon = sphere(g, pal.std('#38BDF8', 0.2, 0.2, { emissive: '#38BDF8', emissiveIntensity: 0.9, beacon: true }), 0, 0.64, 0.18, 0.07);
      animated.push({ type: 'beacon', mesh: beacon });
      // Parked patrol cars
      box(g, pal.std('#1D4ED8', 0.38, 0.25), -0.22, 0.09, 0.34, 0.13, 0.055, 0.08);
      box(g, pal.std('#1D4ED8', 0.38, 0.25), 0.24, 0.09, 0.34, 0.13, 0.055, 0.08);
      break;
    }

    // 15. SCHOOL (Warm Yellow-Brick U-Shaped Schoolhouse + Terracotta Roof + Clocktower + Playground, atlas Row 7 Col 1)
    case 'school': {
      const sBrick = pal.textured('schoolBrick', { roughness: 0.72 });
      const terra = pal.textured('terracottaRoof', { roughness: 0.74 });
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      box(g, sBrick, 0, 0.22, -0.14, 0.78, 0.34, 0.32);
      cone(g, terra, 0, 0.46, -0.14, 0.5, 0.16, true, Math.PI / 4);
      // Flanking wings
      box(g, sBrick, -0.26, 0.19, 0.1, 0.26, 0.28, 0.34);
      cone(g, terra, -0.26, 0.39, 0.1, 0.22, 0.13, true, Math.PI / 4);
      box(g, sBrick, 0.26, 0.19, 0.1, 0.26, 0.28, 0.34);
      cone(g, terra, 0.26, 0.39, 0.1, 0.22, 0.13, true, Math.PI / 4);
      // Central clocktower pediment + playground court
      box(g, creamMat, 0, 0.46, -0.02, 0.2, 0.3, 0.18);
      cone(g, terra, 0, 0.68, -0.02, 0.16, 0.16, true, Math.PI / 4);
      box(g, pal.std('#EA8C3A', 0.8), 0, 0.062, 0.29, 0.28, 0.015, 0.2, 0, false, true);
      break;
    }

    // 16. HOSPITAL (Crisp White/Mint Stepped L-Wing + Two Red-Cross Helipads + Ambulance, atlas Row 3 Col 2!)
    case 'hospital': {
      const clin = pal.textured('clinicalWhite', { roughness: 0.48, metalness: 0.08, emissiveTex: 'glassEmissive', nightScale: 0.45 });
      const crossPad = pal.textured('redCrossPad', { roughness: 0.55 });
      const mint = pal.std('#38B2AC', 0.45, 0.15);
      box(g, concrete, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Stepped white L-wing main hospital tower
      box(g, clin, -0.1, 0.44, -0.14, 0.64, 0.76, 0.46);
      box(g, clin, 0.16, 0.38, 0.08, 0.38, 0.64, 0.44);
      box(g, mint, -0.1, 0.83, -0.14, 0.67, 0.04, 0.49);
      // Upper roof red-cross helipad
      cyl(g, crossPad, 0.16, 0.715, 0.08, 0.15, 0.02, 16);
      // Lower ambulance entrance portico with second red-cross roof pad
      box(g, whiteMat, -0.14, 0.16, 0.24, 0.34, 0.22, 0.28);
      cyl(g, crossPad, -0.14, 0.28, 0.24, 0.11, 0.02, 16);
      // Tiny white ambulance
      box(g, whiteMat, -0.02, 0.095, 0.38, 0.14, 0.07, 0.08);
      addMiniTree(g, pal, -0.36, 0.055, 0.34, 0.52, 'oak');
      break;
    }

    // 17. UNIVERSITY (Classical Domed Stone Hall + Sweeping Curved Modern Glass Library Wing + Quad, atlas Row 4 Col 1!)
    case 'university': {
      const stone = pal.textured('classicalStone', { roughness: 0.68 });
      const glassWing = pal.textured('comm3Glass', { roughness: 0.28, metalness: 0.22, emissiveTex: 'glassEmissive', nightScale: 0.5 });
      const tealDome = pal.std('#38A3A5', 0.45, 0.32);
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Left: Classical ivory domed hall with colonnade
      box(g, stone, -0.18, 0.26, -0.12, 0.44, 0.4, 0.44);
      cyl(g, creamMat, -0.18, 0.52, -0.12, 0.16, 0.14, 12);
      sphere(g, tealDome, -0.18, 0.63, -0.12, 0.32, 0.26, 0.32);
      // Right: Curved modern sky-blue glass library wing
      box(g, glassWing, 0.22, 0.24, 0.06, 0.34, 0.36, 0.52, -0.24);
      box(g, whiteMat, 0.22, 0.43, 0.06, 0.37, 0.04, 0.55, -0.24);
      // Green campus quad fountain & trees
      cyl(g, poolCyan, -0.02, 0.075, 0.26, 0.1, 0.03, 12);
      addMiniTree(g, pal, -0.34, 0.055, 0.3, 0.6, 'oak');
      addMiniTree(g, pal, 0.3, 0.055, 0.34, 0.55, 'oak');
      break;
    }

    // 18. PARK (Pink Sakura Cherry Blossoms + Winding Turquoise Koi Pond + Arched Wooden Bridge, atlas Row 4 Col 2!)
    case 'park': {
      const wood = pal.std('#9A4A2E', 0.78);
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Winding turquoise koi pond (twin overlapping lagoons)
      cyl(g, poolCyan, -0.1, 0.068, -0.08, 0.2, 0.02, 16);
      cyl(g, poolCyan, 0.12, 0.068, 0.12, 0.21, 0.02, 16);
      // Iconic arched wooden footbridge over pond
      addMesh(g, UNIT_ARCH, wood, 0.01, 0.07, 0.02, 0.28, 0.22, 0.18, Math.PI / 4, 0, 0);
      // Lush pink cherry blossom sakura trees!
      addMiniTree(g, pal, -0.28, 0.055, -0.28, 0.92, 'cherry');
      addMiniTree(g, pal, 0.28, 0.055, -0.22, 0.86, 'cherry');
      addMiniTree(g, pal, -0.26, 0.055, 0.26, 0.8, 'cherry');
      addMiniTree(g, pal, 0.26, 0.055, 0.3, 0.65, 'oak');
      break;
    }

    // 19. PLAZA (Tilted Colorful Rubik's Cube Sculpture over Symmetrical Turquoise Reflecting Pool, atlas Row 5 Col 1!)
    case 'plaza': {
      const rubik = pal.textured('rubikFace', { roughness: 0.32, metalness: 0.12 });
      box(g, stoneMat, 0, 0.055, 0, 0.88, 0.03, 0.88, 0, false, true);
      // Symmetrical reflecting pool basin
      box(g, whiteMat, 0, 0.075, 0, 0.62, 0.03, 0.62, 0, false, true);
      box(g, poolCyan, 0, 0.088, 0, 0.54, 0.02, 0.54, 0, false, true);
      box(g, stoneMat, 0, 0.095, 0, 0.18, 0.03, 0.18);
      // Iconic tilted rotating Rubik's cube art sculpture
      const cube = addMesh(g, UNIT_BOX, rubik, 0, 0.34, 0, 0.34, 0.34, 0.34, Math.PI / 4, Math.PI / 5, Math.PI / 6);
      animated.push({ type: 'fountain', mesh: cube });
      addMiniTree(g, pal, -0.35, 0.065, -0.35, 0.62, 'oak');
      addMiniTree(g, pal, 0.35, 0.065, 0.35, 0.62, 'oak');
      addMiniTree(g, pal, 0.35, 0.065, -0.35, 0.58, 'gold');
      break;
    }

    // 20. WATER PARK (Lagoon Turquoise Pools + Twisting Blue & Orange Spiral Waterslides + Cabanas + Palms, atlas Row 5 Col 4!)
    case 'water_park': {
      const slideBlue = pal.std('#0284C7', 0.34, 0.18);
      const slideOrange = pal.std('#F59E0B', 0.34, 0.18);
      box(g, pal.std('#E8E1D1', 0.82), 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Multi-lobe turquoise lagoon pools
      cyl(g, poolCyan, -0.1, 0.07, 0.06, 0.26, 0.024, 16);
      cyl(g, poolCyan, 0.16, 0.07, 0.16, 0.22, 0.024, 16);
      cyl(g, poolCyan, 0.1, 0.07, -0.1, 0.19, 0.024, 16);
      // Spiral waterslide tower + blue & golden-orange spiral loops
      cyl(g, whiteMat, -0.06, 0.32, -0.18, 0.055, 0.52, 10);
      addMesh(g, UNIT_TORUS, slideBlue, -0.1, 0.42, -0.14, 0.3, 0.3, 0.28, 0.2, Math.PI / 2.3, 0.1);
      addMesh(g, UNIT_TORUS, slideOrange, 0.06, 0.3, -0.1, 0.28, 0.28, 0.26, -0.3, Math.PI / 2.1, -0.15);
      // White poolside cabanas & tropical palms
      box(g, whiteMat, -0.32, 0.11, -0.06, 0.14, 0.1, 0.12);
      box(g, whiteMat, 0.32, 0.11, -0.06, 0.14, 0.1, 0.12);
      addMiniTree(g, pal, -0.34, 0.055, 0.3, 0.72, 'palm');
      addMiniTree(g, pal, 0.34, 0.055, 0.28, 0.72, 'palm');
      break;
    }

    // 21. SPORTS ARENA (White Ribbed Oval Arena with Bright Sky-Blue Tennis Court, atlas Row 7 Col 5!)
    case 'sports_arena': {
      const court = pal.textured('tennisCourt', { roughness: 0.55 });
      const bowl = pal.std('#F1F5F9', 0.48, 0.14);
      const seat = pal.std('#CBD5E1', 0.72);
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Oval stadium seating bowl
      addMesh(g, UNIT_CYL_16, bowl, 0, 0.18, 0, 0.86, 0.24, 0.72);
      addMesh(g, UNIT_CYL_16, seat, 0, 0.21, 0, 0.76, 0.2, 0.62);
      // Sky-blue tennis court inside
      box(g, court, 0, 0.195, 0, 0.46, 0.15, 0.32);
      // Crisp white top rim ring
      addMesh(g, UNIT_TORUS, whiteMat, 0, 0.3, 0, 0.82, 0.68, 0.3, 0, Math.PI / 2, 0);
      break;
    }

    // 22. STADIUM (Sweeping Twin Silver-White & Sky-Blue Arches over Striped Green Football Pitch, atlas Row 3 Col 3!)
    case 'stadium': {
      const pitch = pal.textured('stadiumPitch', { roughness: 0.78 });
      const archBlue = pal.std('#38BDF8', 0.32, 0.25);
      box(g, stoneMat, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Outer bowl shell + vivid striped football pitch
      addMesh(g, UNIT_CYL_16, whiteMat, 0, 0.17, 0, 0.88, 0.22, 0.76);
      box(g, pitch, 0, 0.21, 0, 0.56, 0.15, 0.42);
      // Sweeping twin curved blue-glass & silver roof canopies along both flanks
      addMesh(g, UNIT_ARCH, whiteMat, 0, 0.26, -0.24, 0.82, 0.32, 0.22, 0, -0.35, 0);
      addMesh(g, UNIT_ARCH, archBlue, 0, 0.27, -0.21, 0.76, 0.28, 0.16, 0, -0.35, 0);
      addMesh(g, UNIT_ARCH, whiteMat, 0, 0.26, 0.24, 0.82, 0.32, 0.22, 0, 0.35, 0);
      addMesh(g, UNIT_ARCH, archBlue, 0, 0.27, 0.21, 0.76, 0.28, 0.16, 0, 0.35, 0);
      // 4 subtle corner floodlights
      const flood = pal.std('#FEF08A', 0.2, 0.1, { emissive: '#FEF08A', emissiveIntensity: 0.8, nightWindow: true });
      for (const [fx, fz] of [[-0.36, -0.34], [0.36, -0.34], [-0.36, 0.34], [0.36, 0.34]]) {
        cyl(g, steelMat, fx, 0.34, fz, 0.014, 0.34, 6);
        box(g, flood, fx, 0.52, fz, 0.06, 0.04, 0.04);
      }
      break;
    }

    // 23. CITY HALL (Lv.1 Teal-Cupola Capitol | Lv.2 Wide Classical Hall | Lv.3 Golden-Domed Palace + Fountain, atlas Row 2 Col 3/5 & Row 4 Col 4!)
    case 'city_hall': {
      const stone = pal.textured('classicalStone', { roughness: 0.64 });
      const tealRoof = pal.std('#3AA8A6', 0.42, 0.28);
      const baseH = lv === 1 ? 0.38 : lv === 2 ? 0.46 : 0.54;
      box(g, stoneMat, 0, 0.06, 0, 0.9, 0.05, 0.9);
      box(g, whiteMat, 0, 0.11, 0, 0.82, 0.06, 0.78);
      box(g, stone, 0, 0.14 + baseH / 2, -0.06, 0.76, baseH, 0.54);
      // Classical front colonnade portico
      for (let i = -2; i <= 2; i++) {
        cyl(g, whiteMat, i * 0.12, 0.14 + baseH * 0.46, 0.24, 0.022, baseH * 0.88, 8);
      }
      // Pediment
      cone(g, creamMat, 0, 0.14 + baseH + 0.06, 0.22, 0.28, 0.12, true, Math.PI / 4);
      if (lv === 1) {
        // Teal copper roof + lantern cupola
        box(g, tealRoof, 0, 0.14 + baseH + 0.03, -0.06, 0.74, 0.06, 0.52);
        cyl(g, whiteMat, 0, 0.14 + baseH + 0.16, -0.06, 0.15, 0.2, 12);
        sphere(g, tealRoof, 0, 0.14 + baseH + 0.28, -0.06, 0.28, 0.24, 0.28);
        cyl(g, goldMat, 0, 0.14 + baseH + 0.44, -0.06, 0.015, 0.16, 8);
      } else if (lv === 2) {
        // Wider sandstone civic hall with slate roof & clock cupola
        box(g, pal.textured('mansardSlate', { roughness: 0.65 }), 0, 0.14 + baseH + 0.05, -0.06, 0.76, 0.1, 0.52);
        cyl(g, creamMat, 0, 0.14 + baseH + 0.18, -0.06, 0.14, 0.18, 8);
        sphere(g, pal.std('#495C76', 0.55), 0, 0.14 + baseH + 0.29, -0.06, 0.24, 0.18, 0.24);
      } else {
        // Lv.3 Magnificent Golden-Domed Palace + front turquoise plaza fountain + cypresses
        cyl(g, whiteMat, 0, 0.14 + baseH + 0.12, -0.06, 0.24, 0.22, 16);
        sphere(g, goldMat, 0, 0.14 + baseH + 0.26, -0.06, 0.5, 0.42, 0.5);
        cyl(g, goldMat, 0, 0.14 + baseH + 0.52, -0.06, 0.02, 0.22, 8);
        cyl(g, whiteMat, 0, 0.1, 0.37, 0.14, 0.05, 12);
        cyl(g, poolCyan, 0, 0.13, 0.37, 0.115, 0.018, 12);
        addMiniTree(g, pal, -0.37, 0.08, 0.26, 0.72, 'cypress');
        addMiniTree(g, pal, 0.37, 0.08, 0.26, 0.72, 'cypress');
      }
      break;
    }

    // 24. AQUARIUM (Sweeping White-Ribbed Wave Glass Hall + Crescent Turquoise Dolphin Pool, atlas Row 6 Col 1!)
    case 'aquarium': {
      const waveGlass = pal.textured('comm3Glass', { roughness: 0.2, metalness: 0.26, emissiveTex: 'glassEmissive', nightScale: 0.55 });
      box(g, stoneMat, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Outdoor crescent turquoise dolphin lagoon
      cyl(g, whiteMat, -0.08, 0.075, 0.22, 0.24, 0.04, 16);
      cyl(g, poolCyan, -0.08, 0.098, 0.22, 0.21, 0.016, 16);
      // Sweeping wave-shaped sky-blue glass pavilion with crisp white arch ribs
      addMesh(g, UNIT_SPHERE_12, waveGlass, 0.06, 0.18, -0.08, 0.72, 0.44, 0.52, -0.22);
      for (let i = -2; i <= 2; i++) {
        addMesh(g, UNIT_ARCH, whiteMat, 0.06 + i * 0.12, 0.16, -0.08, 0.48, 0.36, 0.12, Math.PI / 2 - 0.22, 0, 0);
      }
      break;
    }

    // 25. GRAND HOTEL (Sleek Sky-Blue Oval Glass Tower with Champagne-Gold Trim Bands + White Portico, atlas Row 1 Col 3!)
    case 'grand_hotel': {
      const hGlass = pal.textured('hotelGlass', {
        roughness: 0.22,
        metalness: 0.28,
        emissiveTex: 'glassEmissive',
        emissiveColor: '#FFF0B3',
        nightScale: 0.62,
      });
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      box(g, stoneMat, 0, 0.07, 0, 0.76, 0.05, 0.76);
      // White curved entrance portico
      box(g, whiteMat, 0, 0.18, 0.28, 0.36, 0.18, 0.2);
      // Sleek oval sky-blue glass skyscraper (distinctly oval blue glass + delicate champagne gold bands & cyan sky crown!)
      addMesh(g, UNIT_CYL_16, hGlass, 0, 0.92, -0.02, 0.62, 1.56, 0.44);
      for (const ry of [0.22, 0.68, 1.16, 1.68]) {
        addMesh(g, UNIT_CYL_16, goldMat, 0, ry, -0.02, 0.64, 0.026, 0.46);
      }
      // Glowing cyan glass crown & sunlit rooftop terrace
      addMesh(g, UNIT_CYL_16, coolWin, 0, 1.74, -0.02, 0.56, 0.09, 0.39);
      addMesh(g, UNIT_CYL_16, creamMat, 0, 1.79, -0.02, 0.52, 0.022, 0.36);
      addMiniTree(g, pal, -0.34, 0.06, 0.3, 0.56, 'oak');
      addMiniTree(g, pal, 0.34, 0.06, 0.3, 0.56, 'oak');
      break;
    }

    // 26. CENTRAL PARK (Formal Stone Cross Paths + Ornate Tiered Central Fountain + Golden & Emerald Trees, atlas Row 4 Col 3!)
    case 'central_park': {
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Symmetrical stone-paved cross paths & central circular plaza
      box(g, stoneMat, 0, 0.064, 0, 0.16, 0.016, 0.86, 0, false, true);
      box(g, stoneMat, 0, 0.064, 0, 0.86, 0.016, 0.16, 0, false, true);
      cyl(g, stoneMat, 0, 0.068, 0, 0.25, 0.02, 16);
      // Ornate tiered white central fountain in circular turquoise basin
      cyl(g, whiteMat, 0, 0.1, 0, 0.2, 0.06, 16);
      cyl(g, poolCyan, 0, 0.135, 0, 0.17, 0.016, 16);
      cyl(g, whiteMat, 0, 0.2, 0, 0.06, 0.14, 10);
      cyl(g, whiteMat, 0, 0.26, 0, 0.09, 0.03, 12);
      // 4 quadrant manicured trees (warm autumn gold + lush emerald)
      addMiniTree(g, pal, -0.28, 0.055, -0.28, 0.82, 'gold');
      addMiniTree(g, pal, 0.28, 0.055, -0.28, 0.82, 'oak');
      addMiniTree(g, pal, -0.28, 0.055, 0.28, 0.82, 'oak');
      addMiniTree(g, pal, 0.28, 0.055, 0.28, 0.82, 'gold');
      break;
    }

    // 27. TOWER (Flared Sculptural White-and-Blue Spire + Faceted Crystal Geodesic Sphere + Spiral Ramp, atlas Row 1 Col 2!)
    case 'tower': {
      const towerBlue = pal.std('#4A90D9', 0.36, 0.28);
      const crystal = pal.glass('#9CE4FA', '#E0F7FF', 0.65);
      box(g, lawn, 0, 0.05, 0, 0.88, 0.02, 0.88, 0, false, true);
      // Sweeping spiral ramp plaza base
      cyl(g, whiteMat, 0, 0.08, 0, 0.38, 0.07, 16);
      addMesh(g, UNIT_TORUS, pal.std('#CFE9F5', 0.55), 0, 0.14, 0, 0.64, 0.64, 0.24, 0, Math.PI / 2, 0);
      // Flared sculptural white & blue observation shaft
      cone(g, whiteMat, 0, 0.68, 0, 0.22, 1.15, false);
      cyl(g, towerBlue, 0, 1.05, 0, 0.085, 1.18, 12);
      // Observation collar deck
      cyl(g, whiteMat, 0, 1.66, 0, 0.25, 0.1, 16);
      cyl(g, towerBlue, 0, 1.6, 0, 0.21, 0.07, 16);
      // Iconic faceted geodesic crystal sphere crown + slender observation antenna spire & beacon!
      const orb = addMesh(g, UNIT_ICO, crystal, 0, 1.98, 0, 0.44, 0.44, 0.44);
      animated.push({ type: 'fountain', mesh: orb });
      cyl(g, whiteMat, 0, 2.48, 0, 0.018, 0.56, 8);
      const tip = sphere(g, pal.std('#F43F5E', 0.2, 0.1, { emissive: '#F43F5E', emissiveIntensity: 1.0, beacon: true }), 0, 2.78, 0, 0.06);
      animated.push({ type: 'beacon', mesh: tip });
      break;
    }

    // 28. BUS STOP (Curved Translucent Arched Sky-Blue Glass Canopy + City Bus, atlas Row 6 Col 4!)
    case 'bus_stop': {
      const archGlass = pal.std('#68D3F0', 0.22, 0.18, { transparent: true, opacity: 0.78 });
      box(g, pal.std('#CBD5E1', 0.8), 0, 0.05, 0, 0.88, 0.025, 0.88, 0, false, true);
      box(g, pal.std('#475569', 0.84), 0, 0.068, 0, 0.76, 0.015, 0.36, 0, false, true);
      // Arched sky-blue glass transit canopy
      for (let i = -2; i <= 2; i++) {
        addMesh(g, UNIT_ARCH, whiteMat, i * 0.15, 0.08, 0, 0.56, 0.52, 0.14, Math.PI / 2, 0, 0);
      }
      addMesh(g, UNIT_ARCH, archGlass, 0, 0.08, 0, 0.54, 0.5, 0.92, Math.PI / 2, 0, 0);
      // Blue transit bus parked inside bay
      box(g, pal.std('#2563EB', 0.4, 0.22), -0.02, 0.14, 0, 0.36, 0.13, 0.15);
      box(g, pal.std('#BAE6FD', 0.25), -0.02, 0.16, 0, 0.37, 0.055, 0.155);
      break;
    }

    // 29. METRO STATION (Elevated Platform + High Sweeping Curved Cyan Glass Canopy framing viaduct cleanly with zero clipping!)
    case 'metro_station': {
      const archGlass = pal.std('#68D3F0', 0.22, 0.18, { transparent: true, opacity: 0.72, emissive: '#38BDF8', emissiveIntensity: 0.12, nightWindow: true });
      const cyan = pal.std('#06B6D4', 0.35, 0.3);
      box(g, concrete, 0, 0.06, 0, 0.9, 0.04, 0.88, 0, false, true);
      box(g, coolWin, -0.14, 0.17, 0, 0.42, 0.2, 0.42);
      for (const [px, pz] of [[-0.36, -0.32], [0.36, -0.32], [-0.36, 0.32], [0.36, 0.32]]) {
        cyl(g, concrete, px, 0.34, pz, 0.04, 0.56, 8);
      }
      // Side boarding platforms seated cleanly beneath elevated track deck (topY = 0.68)
      box(g, whiteMat, 0, 0.58, -0.3, 0.92, 0.07, 0.18);
      box(g, whiteMat, 0, 0.58, 0.3, 0.92, 0.07, 0.18);
      // High overarching translucent cyan glass arch canopy clearing the monorail deck & trains cleanly
      for (const rx of [-0.38, 0, 0.38]) {
        addMesh(g, UNIT_ARCH, whiteMat, rx, 0.66, 0, 0.84, 0.78, 0.12, Math.PI / 2, 0, 0);
      }
      addMesh(g, UNIT_ARCH, archGlass, 0, 0.66, 0, 0.8, 0.74, 0.88, Math.PI / 2, 0, 0);
      box(g, cyan, 0, 1.04, 0, 0.88, 0.035, 0.09);
      // Glowing 'M' station totem
      cyl(g, steelMat, 0.4, 0.24, 0.38, 0.018, 0.38, 6);
      sphere(g, pal.std('#06B6D4', 0.25, 0.2, { emissive: '#22D3EE', emissiveIntensity: 0.7, beacon: true }), 0.4, 0.46, 0.38, 0.1);
      break;
    }

    // 30. RAIL HUB (Classical Ivory Concourse + Clock Pediment + Ribbed Arched Glass Train Shed)
    case 'rail_hub': {
      const stone = pal.textured('classicalStone', { roughness: 0.68 });
      const shedGlass = pal.glass('#78C7EA', '#E0F2FE', 0.52);
      box(g, concrete, 0, 0.06, 0, 0.92, 0.06, 0.92, 0, false, true);
      box(g, stone, 0, 0.29, 0.24, 0.84, 0.42, 0.34);
      box(g, creamMat, 0, 0.58, 0.25, 0.26, 0.22, 0.18);
      cyl(g, goldMat, 0, 0.6, 0.35, 0.068, 0.02, 12, 0, Math.PI / 2);
      // Ribbed arched glass train shed
      cyl(g, shedGlass, 0, 0.32, -0.16, 0.35, 0.78, 16, 0, 0, Math.PI / 2);
      for (const sx of [-0.34, 0, 0.34]) {
        cyl(g, steelMat, sx, 0.32, -0.16, 0.365, 0.036, 16, 0, 0, Math.PI / 2);
      }
      break;
    }

    default: {
      box(g, creamMat, 0, 0.28, 0, 0.68, 0.46, 0.68);
      break;
    }
  }

  g.userData.animated = animated;
  return g;
}

export function createTreePrefab(pal, kind = 'oak') {
  const g = new Group();
  addMiniTree(g, pal, 0, 0, 0, 1.35, kind);
  return g;
}
