// True-3D procedural architectural catalog for all 30 Pocket Mayor building types (38 variants), trees & props
// Silhouettes, palettes, roofs, and architectural relief are modeled 1-to-1 after assets/buildings-atlas.png
// Uses per-material BufferGeometry merging & template caching for silky 60 FPS WebGL rendering
import { Group } from 'three';
import { MaterialPalette, MeshBuilder, instantiateTemplate } from './primitives.js';
import { buildZoneOrUtility } from './buildings-zones.js';
import { buildCivicOrLandmark } from './buildings-civic.js';

export { MaterialPalette };

function getSharedMaterials(pal) {
  return {
    whiteMat: pal.std('#F8FAFC', 0.5, 0.06),
    creamMat: pal.std('#F5EFE2', 0.64, 0.04),
    stoneMat: pal.std('#E7E0D2', 0.74, 0.04),
    paverMat: pal.textured('paverPlaza', { roughness: 0.76, metalness: 0.04 }),
    concrete: pal.std('#CBD5E1', 0.76, 0.06),
    steelMat: pal.std('#64748B', 0.42, 0.48),
    lawn: pal.textured('siteLawn', { roughness: 0.86, metalness: 0.02 }),
    hedge: pal.std('#3F9336', 0.84, 0.02),
    goldMat: pal.std('#E5B856', 0.26, 0.64),
    poolCyan: pal.std('#2BC4E8', 0.14, 0.12, { emissive: '#0891B2', emissiveIntensity: 0.16, water: true }),
    warmWin: pal.glass('#78C3DE', '#FEF08A', 0.62),
    coolWin: pal.glass('#54BFE0', '#BAE6FD', 0.52),
  };
}

export function createBuildingMesh(b, pal, gx = 0, gy = 0) {
  const id = b.id;
  const lv = b.level || 1;
  const cleanTech = !!b.cleanTech;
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
  const tplKey = `${id}:${lv}:${cleanTech ? 1 : 0}:${variant}`;

  const tpl = pal.getTemplate(tplKey, (builder) => {
    const shared = getSharedMaterials(pal);
    const isLawnPlinth =
      id === 'park' ||
      id === 'central_park' ||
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
      id === 'hospital' ||
      id === 'stadium';
    const plinthMat = isLawnPlinth
      ? shared.lawn
      : isPlazaPlinth
        ? shared.paverMat
        : id === 'water_park' || id === 'aquarium' || id === 'opera_house'
          ? pal.std('#DCEAF2', 0.8, 0.03)
          : pal.textured('paverPlaza', { roughness: 0.82, metalness: 0.03, color: '#E8E3D8' });
    builder.box(plinthMat, 0, 0.022, 0, 0.92, 0.044, 0.92, 0, 0, 0, false, true);

    const handled =
      buildZoneOrUtility(builder, pal, id, lv, cleanTech, variant, shared) ||
      buildCivicOrLandmark(builder, pal, id, lv, shared, { isCorner });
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
