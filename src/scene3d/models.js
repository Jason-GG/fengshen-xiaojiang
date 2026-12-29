// True-3D procedural architectural catalog for all 30 Pocket Mayor building types (38 variants), trees & props
// Silhouettes, palettes, roofs, and architectural relief are modeled 1-to-1 after assets/buildings-atlas.png
// Uses per-material BufferGeometry merging & template caching for silky 60 FPS WebGL rendering
import { Group } from 'three';
import { getFacilityFootprint } from '../config.js';
import { MaterialPalette, MeshBuilder, instantiateTemplate } from './primitives.js';
import { buildZoneOrUtility } from './buildings-zones.js';
import { buildCivicOrLandmark } from './buildings-civic.js';
import { buildMilitaryStructure } from './buildings-military.js';

export { MaterialPalette };

export function texMat(pal, name, color, roughness = 0.72, metalness = 0.04, envMapIntensity, bumpScale, extra) {
  const o = { roughness, metalness };
  if (color) o.color = color;
  if (envMapIntensity != null) o.envMapIntensity = envMapIntensity;
  if (bumpScale != null) o.bumpScale = bumpScale;
  return pal.textured(name, extra ? Object.assign(o, extra) : o);
}

export function waterTexMat(pal, color, roughness = 0.08, metalness = 0.18, env = 1.6, emCol = '#0A6E8C', emInt = 0.18, bumpScale = 0.022) {
  return texMat(pal, 'waterSurface', color, roughness, metalness, env, bumpScale, {
    bumpTex: 'waterBump',
    emissiveColor: emCol,
    emissiveIntensity: emInt,
  });
}

function getSharedMaterials(pal) {
  const tx = (n, c, r, m, e, b, x) => texMat(pal, n, c, r, m, e, b, x);
  const st = (c, r = 0.72, m = 0.04, b, e) => tx('stuccoWall', c, r, m, e, b);
  const as = (c, r = 0.76, m = 0.04, e, b) => tx('ashlarStone', c, r, m, e, b);
  const bm = (c, r = 0.3, m = 0.68, e = 1.35, x) => tx('brushedMetal', c, r, m, e, undefined, x);
  const wc = (c, r = 0.82, m = 0.05) => tx('weatheredConcrete', c, r, m);
  const pp = (c, r = 0.76, b) => tx('paverPlaza', c, r, 0.03, undefined, b);
  const ms = (c, r = 0.56, m = 0.18, e, b) => tx('mansardSlate', c, r, m, e, b);
  const cp = (c, r = 0.42, m = 0.34, e = 1.25, b = 0.022) => tx('copperPatina', c, r, m, e, b);
  const ws = (c, r, m, e, ec, ei, b) => waterTexMat(pal, c, r, m, e, ec, ei, b);
  return {
    tx, st, as, bm, wc, pp, ms, cp, ws,
    whiteMat: st('#F7F5F0', 0.62, 0.04, 0.012, 0.78),
    creamMat: st('#F1E8D8', 0.68, 0.03, 0.015, 0.75),
    stoneMat: as('#EAE2D4', 0.78, 0.03, 0.72, 0.02),
    paverMat: pp(null, 0.78, 0.018),
    concrete: wc('#D2D6D8', 0.82, 0.05),
    steelMat: bm('#7D8B9B', 0.36, 0.62, 1.3),
    roofMat: tx('roofGravel', '#B4B7BC', 0.88, 0.04, 0.65, 0.026),
    lawn: tx('siteLawn', null, 0.88, 0.01, 0.62, 0.018, { bumpTex: 'meadowBump' }),
    hedge: tx('foliageCanopy', '#6DB454', 0.88, 0.01, 0.62, 0.024),
    goldMat: bm('#E8BC54', 0.24, 0.78, 1.5),
    poolCyan: ws('#3AC8E6', 0.08, 0.18, 1.55, '#0A6D8C', 0.18, 0.022),
    warmWin: pal.glass('#6BB3D0', '#FDE68A', 0.65, { roughness: 0.08, metalness: 0.42, envMapIntensity: 1.75 }),
    coolWin: pal.glass('#46A7CE', '#BAE6FD', 0.56, { roughness: 0.08, metalness: 0.46, envMapIntensity: 1.8 }),
  };
}

export function createBuildingMesh(b, pal, gx = 0, gy = 0) {
  const id = b.id;
  const lv = b.level || 1;
  const cleanTech = !!b.cleanTech;
  const overWater = !!b.isOverWater;
  const [fw, fh] = getFacilityFootprint(id);
  const tm = b.trackMask || 0;
  const isCorner = id === 'metro_station' && (tm & (1 | 4)) !== 0 && (tm & (2 | 8)) !== 0;
  const tileSeed = (gx * 17 + gy * 31) % 3;
  const variant =
    id === 'residential' && lv === 1
      ? (gx * 17 + gy * 31) & 1
      : id === 'residential' && lv >= 3
        ? tileSeed
        : id === 'industrial' && (cleanTech || lv >= 3)
          ? (gx + gy * 2) & 3
          : id === 'industrial'
            ? (gx + gy) & 1
            : isCorner
              ? 1
              : 0;
  const wallMask = id === 'city_wall' ? (b.wallMask || 0) : 0;
  const tplKey = `${id}:${lv}:${cleanTech ? 1 : 0}:${variant}:${overWater ? 1 : 0}:${wallMask}`;

  const tpl = pal.getTemplate(tplKey, (builder) => {
    const shared = getSharedMaterials(pal);
    const isLawnPlinth =
      id === 'park' ||
      id === 'central_park' ||
      id === 'lake_park' ||
      id === 'forest_resort' ||
      id === 'wind_turbine' ||
      id === 'water_tower' ||
      id === 'eiffel_tower' ||
      id === 'statue_liberty' ||
      id === 'big_ben';
    const isPlazaPlinth =
      id === 'plaza' ||
      id === 'city_hall' ||
      id === 'commercial' ||
      id === 'grand_hotel' ||
      id === 'tower' ||
      id === 'tokyo_tower' ||
      id === 'burj_khalifa' ||
      id === 'lake_palace' ||
      id === 'river_resort' ||
      id === 'hospital' ||
      id === 'stadium' ||
      id === 'war_senate' ||
      id === 'treasury_vault' ||
      id === 'barracks' ||
      id === 'siege_bastion' ||
      id === 'siege_workshop' ||
      id === 'city_gate';
    const plinthMat = isLawnPlinth
      ? shared.lawn
      : isPlazaPlinth
        ? shared.paverMat
        : id === 'ocean_resort'
          ? shared.tx('sandShore', '#EDE0BE', 0.88, 0.02)
          : id === 'water_park' || id === 'aquarium' || id === 'opera_house'
            ? shared.pp('#DCE8F0', 0.8)
            : shared.tx('sidewalkConcrete', '#E4DFD4', 0.84, 0.03);
    const pw = fw - 0.08;
    const pd = fh - 0.08;
    // Soft feathered ground contact-AO skirt anchors 1x1 & 2x2 buildings cleanly to land or waterfront without floating
    builder.addContactAo(0, overWater ? -0.058 : 0.001, 0, pw + (overWater ? 0.2 : 0.15), pd + (overWater ? 0.2 : 0.15), overWater ? 0.34 : 0.4);
    builder.box(plinthMat, 0, 0.022, 0, pw, 0.044, pd, 0, 0, 0, false, true);

    // Over-water stone pier foundation extending cleanly below ELEV_Y.WATER (-0.06) so waterfront buildings never float
    if (overWater) {
      const pierStone = id === 'ocean_resort' ? shared.as('#E6DAC2', 0.82, 0.03) : shared.wc('#D0C3AA', 0.86, 0.04);
      const pierTrim = shared.as('#EDE4D2', 0.78, 0.04);
      builder.box(pierStone, 0, -0.09, 0, pw + 0.06, 0.18, pd + 0.06, 0, 0, 0, false, true);
      builder.box(pierTrim, 0, 0.008, 0, pw + 0.08, 0.024, pd + 0.08, 0, 0, 0, false, true);
    } else if (id === 'forest_resort') {
      // Mossy stone retaining foundation anchors forest resort smoothly when straddling hill-to-meadow slope edges
      const mossStone = shared.wc('#8D8C7A', 0.88, 0.03);
      builder.box(mossStone, 0, -0.055, 0, pw + 0.04, 0.13, pd + 0.04, 0, 0, 0, false, true);
    }

    const handled =
      buildZoneOrUtility(builder, pal, id, lv, cleanTech, variant, shared) ||
      buildCivicOrLandmark(builder, pal, id, lv, shared, { isCorner }) ||
      buildMilitaryStructure(builder, pal, id, lv, shared, { wallMask });
    if (!handled) {
      builder.box(shared.creamMat, 0, 0.28, 0, 0.68, 0.46, 0.68);
    }
  });

  return instantiateTemplate(tpl, pal, gx, gy);
}

export function createTreePrefab(pal, kind = 'oak') {
  const tpl = pal.getTemplate(`tree:${kind}`, (builder) => {
    builder.addMiniTree(0, 0, 0, 1.35, kind);
  });
  return instantiateTemplate(tpl, pal, 0, 0);
}
