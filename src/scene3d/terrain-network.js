// 48x48 3D terrain, animated water, surrounding mountains & perimeter expressway,
// elevated/ground/tunnel roads & rails, road-rail level crossings with animated gates, overlays & previews
import {
  Group,
  Mesh,
  InstancedMesh,
  Object3D,
  Color,
  BoxGeometry,
  CylinderGeometry,
  ConeGeometry,
  SphereGeometry,
  PlaneGeometry,
  RingGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  LineSegments,
  LineBasicMaterial,
  MeshStandardMaterial,
  MeshBasicMaterial,
  DoubleSide,
  Vector3,
  Quaternion,
  Matrix4,
} from 'three';
import {
  MAX_GRID_SIZE,
  SECTOR_SIZE,
  LAND_SECTORS,
  FACILITY_MAP,
  getFacilityFootprint,
  BUILDING_STYLES,
} from '../config.js';
import { createBuildingMesh, texMat } from './models.js';
import { getTrackOverlays, getTrafficLightPoles } from '../engine.js';
import { getBlueprintZoneMap, BLUEPRINT_DISTRICT_BY_ID } from '../blueprint.js';

export const ELEV_Y = {
  UNDERGROUND: -0.28,
  WATER: -0.06,
  GROUND: 0.0,
  HILL: 0.14,
  BRIDGE: 0.24,
  HIGHWAY_ELEV: 0.66,
  TRACK_ELEV: 0.72,
  TRACK_SUPER_ELEV: 0.96,
};

const UNIT_BOX = new BoxGeometry(1, 1, 1);
const UNIT_CYL = new CylinderGeometry(0.5, 0.5, 1, 8);
const UNIT_CONE = new ConeGeometry(0.5, 1, 7);
const UNIT_SPHERE = new SphereGeometry(0.5, 10, 8);
const UNIT_PLANE = new PlaneGeometry(1, 1);
UNIT_PLANE.rotateX(-Math.PI / 2);

const _dummy = new Object3D();
const _col = new Color();
const _waterDay = new Color('#36A6CE');
const _waterNight = new Color('#0B2C4A');
const _up = new Vector3(0, 1, 0);
const _pA = new Vector3();
const _pB = new Vector3();
const _dir = new Vector3();
const _mid = new Vector3();
const _scl = new Vector3();
const _quat = new Quaternion();

export function getTileSurfaceY(tile) {
  if (!tile) return 0;
  if (tile.terrain === 'water') return ELEV_Y.WATER;
  if (tile.terrain === 'hill') return ELEV_Y.HILL;
  return ELEV_Y.GROUND;
}

export function getRoadSurfaceY(tile) {
  if (!tile || !tile.building) return 0.03;
  const elev = tile.building.elevation || 0;
  if (elev > 0) return ELEV_Y.HIGHWAY_ELEV;
  if (tile.terrain === 'water' || tile.building.isBridge) return ELEV_Y.BRIDGE;
  return getTileSurfaceY(tile) + 0.03;
}

export function getTrackSurfaceY(tile, obj) {
  if (!tile || !obj) return 0.05;
  const elev = obj.elevation || 0;
  if (elev < 0) return ELEV_Y.UNDERGROUND;
  if (elev > 0) {
    // If crossing an elevated highway, lift track slightly higher to prevent clipping
    if (tile.building && FACILITY_MAP[tile.building.id]?.isRoad && (tile.building.elevation || 0) > 0) {
      return ELEV_Y.TRACK_SUPER_ELEV;
    }
    return ELEV_Y.TRACK_ELEV;
  }
  if (tile.terrain === 'water') return ELEV_Y.BRIDGE + 0.02;
  return getTileSurfaceY(tile) + 0.045;
}

function addPart(group, geo, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, cast = true, receive = true) {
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

export class WorldLayer3D {
  constructor(pal) {
    this.pal = pal;
    this.root = new Group();
    this.terrainGroup = new Group();
    this.surroundingGroup = new Group();
    this.borderGroup = new Group();
    this.networkGroup = new Group();
    this.overlayGroup = new Group();
    this.previewGroup = new Group();

    this.root.add(
      this.surroundingGroup,
      this.terrainGroup,
      this.borderGroup,
      this.networkGroup,
      this.overlayGroup,
      this.previewGroup
    );

    this.waterMesh = null;
    this.waterMat = null;
    this.waterTex = null;
    this.waterBump = null;
    this.boats = [];
    this.crossingGates = [];
    this.trafficLightSlots = [];
    this.trafficLensInst = null;
    this.trafficHaloInst = null;
    this._trafficHaloMeta = [];
    this.tunnelMeshes = [];
    this.overlayInst = null;
    this._previewMesh = null;
    this._previewKey = '';
    this._previewGroupState = '';
    this._terrainHash = '';
    this._networkHash = '';
    this._overlayHash = '';

    this._buildSurroundingWorld();
  }

  _buildSurroundingWorld() {
    const pal = this.pal;
    const mid = (MAX_GRID_SIZE - 1) * 0.5;

    // Deep seabed plane under entire 48x48 + surrounding bay
    const seabed = new Mesh(
      new PlaneGeometry(175, 175).rotateX(-Math.PI / 2),
      pal.std('#125070', 0.92, 0.02)
    );
    seabed.position.set(mid, -0.52, mid);
    seabed.receiveShadow = true;
    this.surroundingGroup.add(seabed);

    // Shimmering animated ocean & river surface with waterBump ripples & calibrated PMREM sky sheen
    this.waterTex = pal.tex ? pal.tex.get('waterSurface') : null;
    this.waterBump = pal.tex ? pal.tex.get('waterBump') : null;
    this.waterMat = new MeshStandardMaterial({
      color: _waterDay.clone(),
      map: this.waterTex || null,
      bumpMap: this.waterBump || null,
      bumpScale: 0.032,
      emissive: new Color('#0A3C58'),
      emissiveIntensity: 0.16,
      roughness: 0.09,
      metalness: 0.22,
      envMapIntensity: 1.55,
      transparent: true,
      opacity: 0.93,
    });
    this.waterMesh = new Mesh(
      new PlaneGeometry(170, 170).rotateX(-Math.PI / 2),
      this.waterMat
    );
    this.waterMesh.position.set(mid, ELEV_Y.WATER, mid);
    this.waterMesh.receiveShadow = true;
    this.surroundingGroup.add(this.waterMesh);

    // Surrounding natural sunlit landmass on North (-z) & West (-x) margins (with coastal bay on South/East)
    const meadowTex = pal.tex ? pal.tex.get('meadowGrass') : null;
    const meadowBump = pal.tex ? pal.tex.get('meadowBump') : null;
    const landMat = new MeshStandardMaterial({
      color: new Color('#B9CF8B'),
      map: meadowTex || null,
      bumpMap: meadowBump || null,
      bumpScale: 0.022,
      roughness: 0.92,
      metalness: 0.01,
      envMapIntensity: 0.62,
    });
    const northLand = new Mesh(new BoxGeometry(120, 0.55, 38), landMat);
    northLand.position.set(mid - 8, -0.275, -19.5);
    northLand.receiveShadow = true;
    this.surroundingGroup.add(northLand);

    const westLand = new Mesh(new BoxGeometry(38, 0.55, 115), landMat);
    westLand.position.set(-19.5, -0.275, mid - 2);
    westLand.receiveShadow = true;
    this.surroundingGroup.add(westLand);

    // Scenic coastal sailboats gliding across the Southern & Eastern sunny bay (faithful to 2.5D world!)
    const tx = (n, c, r, m, e, b, x) => texMat(pal, n, c, r, m, e, b, x);
    const hullMat = pal.std('#F6F4EE', 0.22, 0.16, { envMapIntensity: 1.25 });
    const sailMat = tx('stuccoWall', '#FCFBF7', 0.78, 0.01);
    const trimMat = pal.std('#0369A1', 0.26, 0.28, { envMapIntensity: 1.2 });
    const boatSpecs = [
      { bx: 24, bz: MAX_GRID_SIZE + 2.8, ax: 3.0, az: 0.45, spd: 0.22, ph: 0 },
      { bx: 39, bz: MAX_GRID_SIZE + 2.4, ax: 2.5, az: 0.4, spd: 0.18, ph: 1.8 },
      { bx: 12, bz: MAX_GRID_SIZE + 4.0, ax: 2.2, az: 0.35, spd: 0.16, ph: 3.1 },
      { bx: MAX_GRID_SIZE + 2.9, bz: 35, ax: 0.4, az: 2.8, spd: 0.19, ph: 0.9 },
    ];
    for (const sp of boatSpecs) {
      const bg = new Group();
      addPart(bg, UNIT_BOX, hullMat, 0, 0.05, 0, 0.56, 0.1, 0.22, 0, 0, 0, true, false);
      addPart(bg, UNIT_BOX, trimMat, 0, 0.105, 0, 0.52, 0.025, 0.2, 0, 0, 0, false, false);
      addPart(bg, UNIT_CONE, sailMat, 0.02, 0.36, 0, 0.14, 0.52, 0.36, 0, 0, 0, true, false);
      bg.position.set(sp.bx, ELEV_Y.WATER, sp.bz);
      this.surroundingGroup.add(bg);
      this.boats.push({ group: bg, ...sp });
    }

    // Scenic layered natural mountain range along distant North & West horizon (textured organic silhouettes)
    const mtnBase = tx('foliageCanopy', '#74A866', 0.92, 0.01, 0.58, 0.03);
    const mtnMid = tx('foliageCanopy', '#88BC74', 0.9, 0.01, 0.6, 0.028);
    const mtnPeak = tx('stuccoWall', '#DCE6EE', 0.84, 0.02, 0.78, 0.02);
    const mtnSpots = [
      [-10, -8, 9, 4.8], [2, -10, 11, 6.0], [16, -9, 10, 5.2], [30, -10, 12, 6.4], [44, -9, 9, 4.6],
      [-11, 6, 9, 4.8], [-12, 20, 10, 5.4], [-11, 34, 8.5, 4.4], [-10, 46, 8, 4.0],
    ];
    for (const [mx, mz, mr, mh] of mtnSpots) {
      addPart(this.surroundingGroup, UNIT_CONE, mtnBase, mx, mh * 0.42, mz, mr, mh, mr * 0.85, mx * 0.35, 0, 0, false, true);
      addPart(this.surroundingGroup, UNIT_CONE, mtnMid, mx + mr * 0.34, mh * 0.3, mz + 1.2, mr * 0.72, mh * 0.68, mr * 0.68, mx * 0.7 + 0.5, 0, 0, false, true);
      addPart(this.surroundingGroup, UNIT_CONE, mtnBase, mx - mr * 0.3, mh * 0.26, mz + 0.8, mr * 0.62, mh * 0.58, mr * 0.62, mx * 0.5 + 1.1, 0, 0, false, true);
      addPart(this.surroundingGroup, UNIT_CONE, mtnPeak, mx, mh * 0.79, mz, mr * 0.29, mh * 0.28, mr * 0.26, mx * 0.35, 0, 0, false, false);
    }

    // Western Regional Perimeter Expressway (matches engine.highwayCars at gx = -1.55 / -2.15, gy = -2..50)
    const hwDeck = tx('highwayAsphalt', null, 0.84, 0.05, 0.72, 0.024);
    const hwLine = pal.std('#EAB308', 0.62, 0.04);
    const hwGuard = tx('weatheredConcrete', '#D2D5D0', 0.84, 0.05);
    addPart(this.surroundingGroup, UNIT_BOX, hwDeck, -1.85, 0.04, mid, 1.35, 0.08, MAX_GRID_SIZE + 14, 0, 0, 0, false, true);
    addPart(this.surroundingGroup, UNIT_BOX, hwLine, -1.85, 0.086, mid, 0.06, 0.01, MAX_GRID_SIZE + 14, 0, 0, 0, false, false);
    addPart(this.surroundingGroup, UNIT_BOX, hwGuard, -2.52, 0.1, mid, 0.06, 0.12, MAX_GRID_SIZE + 14, 0, 0, 0, true, false);
    addPart(this.surroundingGroup, UNIT_BOX, hwGuard, -1.18, 0.1, mid, 0.06, 0.12, MAX_GRID_SIZE + 14, 0, 0, 0, true, false);
  }

  syncTerrain(eng) {
    // Build lightweight hash of unlock state + mapId + occupied hill tiles
    let unlockBits = `${eng.mapId || 'sunny_bay'}:`;
    for (const sec of LAND_SECTORS) {
      unlockBits += eng.isSectorUnlocked(sec.sx, sec.sy) ? '1' : '0';
    }
    let hillOcc = ':';
    for (let i = 0; i < eng.grid.length; i++) {
      const t = eng.grid[i];
      if (t && t.terrain === 'hill' && (t.building || t.occupiedBy)) hillOcc += `${i},`;
    }
    unlockBits += hillOcc;
    if (unlockBits === this._terrainHash) return false;
    this._terrainHash = unlockBits;

    while (this.terrainGroup.children.length) {
      const c = this.terrainGroup.children.pop();
      if (c.isInstancedMesh) c.dispose();
    }

    const landTiles = [];
    const hillTiles = [];
    const treePlacements = [];

    for (let gy = 0; gy < MAX_GRID_SIZE; gy++) {
      for (let gx = 0; gx < MAX_GRID_SIZE; gx++) {
        const tile = eng.tileAt(gx, gy);
        if (!tile) continue;
        if (tile.terrain === 'water') continue;

        landTiles.push(tile);
        if (tile.terrain === 'hill') {
          hillTiles.push(tile);
        }

        // Organic forest trees on locked parcels & vacant hills
        if (!tile.building && !tile.occupiedBy) {
          const hash = Math.abs(((gx * 73 + gy * 131) ^ (gx * 19 + gy * 37 + gx * gy)) % 7);
          if (!tile.unlocked && ((tile.terrain === 'hill' && hash <= 2) || (tile.terrain === 'grass' && hash === 0))) {
            treePlacements.push({
              x: gx + (((gx * 29 + gy * 53) % 7) - 3) * 0.07,
              y: getTileSurfaceY(tile),
              z: gy + (((gx * 41 + gy * 17) % 5) - 2) * 0.07,
              scale: 0.78 + ((gx + gy) % 3) * 0.14,
              gold: (gx * 7 + gy * 13) % 4 === 0,
            });
          } else if (tile.unlocked && tile.terrain === 'hill') {
            treePlacements.push({
              x: gx,
              y: ELEV_Y.HILL,
              z: gy,
              scale: 0.85,
              gold: false,
            });
          }
        }
      }
    }

    // 1) Organic sunlit meadow land plinths (seamless meadowGrass + meadowBump + natural sunlit olive/meadow drift!)
    if (landTiles.length > 0) {
      const landGeo = new BoxGeometry(1.005, 0.55, 1.005);
      const meadowTex = this.pal.tex ? this.pal.tex.get('meadowGrass') : null;
      const meadowBump = this.pal.tex ? this.pal.tex.get('meadowBump') : null;
      const landMat = new MeshStandardMaterial({
        map: meadowTex || null,
        bumpMap: meadowBump || null,
        bumpScale: 0.022,
        roughness: 0.92,
        metalness: 0.01,
        envMapIntensity: 0.62,
      });
      const inst = new InstancedMesh(landGeo, landMat, landTiles.length);
      inst.receiveShadow = true;

      const shorePlacements = [];
      const foamPlacements = [];

      for (let i = 0; i < landTiles.length; i++) {
        const tile = landTiles[i];
        const isHill = tile.terrain === 'hill';
        const isSand = tile.terrain === 'sand';
        const topY = isHill ? ELEV_Y.HILL : ELEV_Y.GROUND;
        _dummy.position.set(tile.x, topY - 0.275, tile.y);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, (((tile.x * 7 + tile.y * 13) & 3) * Math.PI) / 2, 0);
        _dummy.updateMatrix();
        inst.setMatrixAt(i, _dummy.matrix);

        // Soft macro organic sunlit meadow/olive tone drift (vivid & natural, zero neon/chessboard artifacts)
        const wave = Math.sin(tile.x * 0.22 + tile.y * 0.16) * 0.5 + Math.cos(tile.x * 0.13 - tile.y * 0.19) * 0.5;
        const nearWater = eng.isAdjacentToWater(tile.x, tile.y);
        if (isSand) {
          _col.set('#EFE0B6');
        } else if (!tile.unlocked) {
          _col.set(isHill ? '#8FA876' : wave > 0.2 ? '#A0B984' : '#96B07D');
        } else if (isHill) {
          _col.set(wave > 0.15 ? '#BED48E' : '#B2CA85');
        } else if (nearWater) {
          _col.set('#D8DC9D');
        } else {
          _col.set(wave > 0.25 ? '#D4E09C' : wave < -0.25 ? '#C2D28B' : '#CCD994');
        }
        inst.setColorAt(i, _col);

        // Natural sandy coastal beach shelves & soft feathered seafoam edges where land meets water
        if (nearWater) {
          const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
          for (const [dx, dz] of dirs) {
            const nb = eng.tileAt(tile.x + dx, tile.y + dz);
            const isWaterNb = nb ? nb.terrain === 'water' : (tile.y + dz >= MAX_GRID_SIZE || (tile.x + dx >= MAX_GRID_SIZE && tile.y >= 18));
            if (isWaterNb) {
              shorePlacements.push({
                x: tile.x + dx * 0.54,
                z: tile.y + dz * 0.54,
                sx: dx !== 0 ? 0.3 : 1.08,
                sz: dz !== 0 ? 0.3 : 1.08,
              });
              foamPlacements.push({
                x: tile.x + dx * 0.72,
                z: tile.y + dz * 0.72,
                sx: dx !== 0 ? 0.2 : 1.24,
                sz: dz !== 0 ? 0.2 : 1.24,
              });
            }
          }
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      this.terrainGroup.add(inst);

      // Sloped warm sandy beach & riverbank collar
      if (shorePlacements.length > 0) {
        const shoreMat = texMat(this.pal, 'sandShore', '#EBD9B2', 0.92, 0.01, 0.62, 0.018);
        const sInst = new InstancedMesh(UNIT_BOX, shoreMat, shorePlacements.length);
        sInst.receiveShadow = true;
        for (let i = 0; i < shorePlacements.length; i++) {
          const sp = shorePlacements[i];
          _dummy.position.set(sp.x, ELEV_Y.WATER + 0.015, sp.z);
          _dummy.scale.set(sp.sx, 0.085, sp.sz);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          sInst.setMatrixAt(i, _dummy.matrix);
        }
        sInst.instanceMatrix.needsUpdate = true;
        this.terrainGroup.add(sInst);
      }

      // Soft feathered coastal surf foam transition along water edges (zero hard rectangular stripes)
      if (foamPlacements.length > 0) {
        const foamTex = this.pal.tex ? this.pal.tex.get('cloudWisp') : null;
        const foamMat = new MeshBasicMaterial({
          color: new Color('#ECF9FD'),
          map: foamTex || null,
          transparent: true,
          opacity: foamTex ? 0.48 : 0.32,
          depthWrite: false,
        });
        const fInst = new InstancedMesh(UNIT_PLANE, foamMat, foamPlacements.length);
        for (let i = 0; i < foamPlacements.length; i++) {
          const fp = foamPlacements[i];
          _dummy.position.set(fp.x, ELEV_Y.WATER + 0.016, fp.z);
          _dummy.scale.set(fp.sx, 1, fp.sz);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          fInst.setMatrixAt(i, _dummy.matrix);
        }
        fInst.instanceMatrix.needsUpdate = true;
        this.terrainGroup.add(fInst);
      }
    }

    // 2) Soft organic hill contours (gentle rolling sunlit hill swells)
    const moundTiles = hillTiles.filter((t) => !t.building && !t.occupiedBy && ((t.x * 13 + t.y * 29) % 3 !== 0));
    if (moundTiles.length > 0) {
      const hillGeo = new SphereGeometry(0.65, 10, 6);
      const hillMat = texMat(this.pal, 'meadowGrass', '#BED28C', 0.92, 0.01, 0.62, 0.024, { bumpTex: 'meadowBump' });
      const hInst = new InstancedMesh(hillGeo, hillMat, moundTiles.length);
      hInst.receiveShadow = true;
      for (let i = 0; i < moundTiles.length; i++) {
        const t = moundTiles[i];
        const sc = 0.85 + ((t.x * 7 + t.y * 11) % 4) * 0.14;
        _dummy.position.set(t.x, ELEV_Y.HILL - 0.05, t.y);
        _dummy.scale.set(sc, sc * 0.24, sc);
        _dummy.rotation.set(0, t.x * 0.9 + t.y * 1.3, 0);
        _dummy.updateMatrix();
        hInst.setMatrixAt(i, _dummy.matrix);
      }
      hInst.instanceMatrix.needsUpdate = true;
      this.terrainGroup.add(hInst);
    }

    // 3) Instanced lush painterly leafy trees with organic foliageCanopy PBR skin!
    if (treePlacements.length > 0) {
      const trunkInst = new InstancedMesh(UNIT_CYL, this.pal.std('#6D4930', 0.92, 0.02), treePlacements.length);
      const canopyMat = texMat(this.pal, 'foliageCanopy', null, 0.88, 0.01, 0.6, 0.028);
      const crownInst = new InstancedMesh(UNIT_SPHERE, canopyMat, treePlacements.length);
      const crownTopInst = new InstancedMesh(UNIT_SPHERE, canopyMat, treePlacements.length);
      crownInst.castShadow = true;
      crownTopInst.castShadow = true;

      for (let i = 0; i < treePlacements.length; i++) {
        const tp = treePlacements[i];
        const sc = tp.scale;
        _dummy.rotation.set(0, i * 0.7, 0);

        _dummy.position.set(tp.x, tp.y + 0.12 * sc, tp.z);
        _dummy.scale.set(0.085 * sc, 0.24 * sc, 0.085 * sc);
        _dummy.updateMatrix();
        trunkInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(tp.x, tp.y + 0.34 * sc, tp.z);
        _dummy.scale.set(0.42 * sc, 0.34 * sc, 0.42 * sc);
        _dummy.updateMatrix();
        crownInst.setMatrixAt(i, _dummy.matrix);
        _col.set(tp.gold ? '#F2AD3E' : '#74C05A');
        crownInst.setColorAt(i, _col);

        _dummy.position.set(tp.x + 0.06 * sc, tp.y + 0.46 * sc, tp.z - 0.05 * sc);
        _dummy.scale.set(0.3 * sc, 0.26 * sc, 0.3 * sc);
        _dummy.updateMatrix();
        crownTopInst.setMatrixAt(i, _dummy.matrix);
        _col.set(tp.gold ? '#FFE066' : '#A4DE76');
        crownTopInst.setColorAt(i, _col);
      }
      trunkInst.instanceMatrix.needsUpdate = true;
      crownInst.instanceMatrix.needsUpdate = true;
      crownTopInst.instanceMatrix.needsUpdate = true;
      if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
      if (crownTopInst.instanceColor) crownTopInst.instanceColor.needsUpdate = true;
      this.terrainGroup.add(trunkInst, crownInst, crownTopInst);
    }

    // 4) Municipal border wireframe outline around unlocked city boundary
    this._rebuildMunicipalBorder(eng);
    return true;
  }

  _rebuildMunicipalBorder(eng) {
    while (this.borderGroup.children.length) {
      const c = this.borderGroup.children.pop();
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
    }
    const verts = [];
    const y = 0.06;
    for (let gy = 0; gy < MAX_GRID_SIZE; gy++) {
      for (let gx = 0; gx < MAX_GRID_SIZE; gx++) {
        const t = eng.tileAt(gx, gy);
        if (!t || !t.unlocked) continue;
        // Check 4 neighbors: draw border edge where neighbor is locked or OOB
        if (!eng.tileAt(gx, gy - 1)?.unlocked) verts.push(gx - 0.5, y, gy - 0.5, gx + 0.5, y, gy - 0.5);
        if (!eng.tileAt(gx + 1, gy)?.unlocked) verts.push(gx + 0.5, y, gy - 0.5, gx + 0.5, y, gy + 0.5);
        if (!eng.tileAt(gx, gy + 1)?.unlocked) verts.push(gx - 0.5, y, gy + 0.5, gx + 0.5, y, gy + 0.5);
        if (!eng.tileAt(gx - 1, gy)?.unlocked) verts.push(gx - 0.5, y, gy - 0.5, gx - 0.5, y, gy + 0.5);
      }
    }
    if (verts.length) {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(verts, 3));
      const mat = new LineBasicMaterial({ color: '#F8FAFC', transparent: true, opacity: 0.65 });
      this.borderGroup.add(new LineSegments(geo, mat));
    }
  }

  syncNetworks(eng, hash) {
    if (hash === this._networkHash) return;
    this._networkHash = hash;

    while (this.networkGroup.children.length) {
      this.networkGroup.remove(this.networkGroup.children[0]);
    }
    if (this.trafficLensInst) {
      this.trafficLensInst.material.dispose();
      this.trafficLensInst.dispose();
      this.trafficLensInst = null;
    }
    if (this.trafficHaloInst) {
      this.trafficHaloInst.material.dispose();
      this.trafficHaloInst.dispose();
      this.trafficHaloInst = null;
    }
    this.crossingGates = [];
    this.trafficLightSlots = [];
    this._trafficHaloMeta = [];
    this.tunnelMeshes = [];

    const pal = this.pal;
    const tx = (n, c, r, m, e, b) => texMat(pal, n, c, r, m, e, b);
    const asphalt = tx('roadAsphalt', null, 0.84, 0.04, 0.72, 0.024);
    const hwAsphalt = tx('highwayAsphalt', null, 0.82, 0.05, 0.76, 0.024);
    const sidewalk = tx('sidewalkConcrete', null, 0.88, 0.02, 0.68, 0.018);
    const concrete = tx('weatheredConcrete', '#C8CBC6', 0.84, 0.04, 0.7, 0.022);
    const dashYellow = pal.std('#EAB308', 0.64, 0.04);
    const dashWhite = pal.std('#EDEAE0', 0.68, 0.02);
    const medianCurb = tx('sidewalkConcrete', '#E6DFD1', 0.82, 0.03);
    const medianGreen = tx('siteLawn', '#C4DA92', 0.88, 0.01);
    const aveTrunk = pal.std('#6D4930', 0.92, 0.02);
    const aveCrownDark = tx('foliageCanopy', '#6AB452', 0.88, 0.01, 0.62, 0.026);
    const aveCrownLight = tx('foliageCanopy', '#98D66B', 0.84, 0.01, 0.64, 0.024);
    const lampPostMat = tx('brushedMetal', '#384658', 0.44, 0.62);
    const lampGlowMat = pal.std('#FEF08A', 0.2, 0.05, { emissive: '#FDE047', emissiveIntensity: 0.9, nightWindow: true, nightScale: 1.35 });
    const signalBoxMat = pal.std('#0F172A', 0.52, 0.35);
    const signalTrimMat = pal.std('#1E293B', 0.48, 0.42);
    const lensItems = [];
    const haloItems = [];
    const ballast = tx('roofGravel', '#A3998F', 0.94, 0.02, 0.55, 0.032);
    const sleeperMat = pal.std('#574A40', 0.9, 0.04);
    const railSteel = tx('brushedMetal', '#D8E0E8', 0.28, 0.82, 1.35);
    const metroGirder = tx('weatheredConcrete', '#BCC4CE', 0.72, 0.14);
    const metroAccent = pal.std('#0FA4BE', 0.3, 0.38, { envMapIntensity: 1.25 });
    const bridgeBlue = tx('brushedMetal', '#2864D4', 0.36, 0.52, 1.25);
    const bridgeGirder = tx('weatheredConcrete', '#A5B0BC', 0.78, 0.12);
    const bridgePierMat = tx('weatheredConcrete', '#CDD3DA', 0.82, 0.06);
    const bridgeArchWhite = tx('brushedMetal', '#F2F4F7', 0.34, 0.32, 1.15);
    const bridgeCableSteel = pal.std('#D8E0E8', 0.26, 0.78, { envMapIntensity: 1.35 });
    const bridgeOrange = pal.std('#EA6818', 0.34, 0.32, { envMapIntensity: 1.2 });
    const bridgeFoam = pal.std('#E8F8FC', 0.45, 0.0, { transparent: true, opacity: 0.56 });
    const redMat = pal.std('#EF4444', 0.42);
    const whiteMat = pal.std('#F8FAFC', 0.5);
    const tunnelRailMat = new MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.55,
      roughness: 0.3,
    });
    const tunnelMetroMat = new MeshStandardMaterial({
      color: '#22D3EE',
      emissive: '#0891B2',
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.6,
      roughness: 0.3,
    });

    // Collect static network boxes, cylinders, 3D angled struts & tree spheres by material into InstancedMeshes
    const boxBatches = new Map();
    const cylBatches = new Map();
    const sphBatches = new Map();
    const strutBatches = new Map();
    const pushBox = (mat, wx, wy, wz, sx, sy, sz, ry = 0, cast = false, receive = true, rx = 0, rz = 0) => {
      let arr = boxBatches.get(mat);
      if (!arr) {
        arr = { cast: false, receive: false, items: [] };
        boxBatches.set(mat, arr);
      }
      if (cast) arr.cast = true;
      if (receive) arr.receive = true;
      arr.items.push([wx, wy, wz, sx, sy, sz, ry, rx, rz]);
    };
    const pushCyl = (mat, wx, wy, wz, sx, sy, sz, ry = 0, cast = true, receive = true) => {
      let arr = cylBatches.get(mat);
      if (!arr) {
        arr = { cast: false, receive: false, items: [] };
        cylBatches.set(mat, arr);
      }
      if (cast) arr.cast = true;
      if (receive) arr.receive = true;
      arr.items.push([wx, wy, wz, sx, sy, sz, ry, 0, 0]);
    };
    const pushSph = (mat, wx, wy, wz, sx, sy, sz, ry = 0, cast = true, receive = true) => {
      let arr = sphBatches.get(mat);
      if (!arr) {
        arr = { cast: false, receive: false, items: [] };
        sphBatches.set(mat, arr);
      }
      if (cast) arr.cast = true;
      if (receive) arr.receive = true;
      arr.items.push([wx, wy, wz, sx, sy, sz, ry, 0, 0]);
    };
    const pushStrut = (mat, p1, p2, radius = 0.014, cast = true) => {
      _pA.set(p1[0], p1[1], p1[2]);
      _pB.set(p2[0], p2[1], p2[2]);
      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      if (len < 0.001) return;
      _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
      _dir.divideScalar(len);
      _quat.setFromUnitVectors(_up, _dir);
      _scl.set(radius * 2, len, radius * 2);
      const m4 = new Matrix4().compose(_mid, _quat, _scl);
      let arr = strutBatches.get(mat);
      if (!arr) {
        arr = { cast: false, receive: false, mats: [] };
        strutBatches.set(mat, arr);
      }
      if (cast) arr.cast = true;
      arr.mats.push(m4);
    };

    const addSegmentArms = (tx, tz, mask, y, width, height, mat, cast = false, receive = true) => {
      pushBox(mat, tx, y, tz, width, height, width, 0, cast, receive);
      const armLen = 0.5;
      if (mask & 1) pushBox(mat, tx, y, tz - 0.25, width, height, armLen, 0, cast, receive); // N
      if (mask & 4) pushBox(mat, tx, y, tz + 0.25, width, height, armLen, 0, cast, receive); // S
      if (mask & 2) pushBox(mat, tx + 0.25, y + 0.002, tz, armLen, height, width, 0, cast, receive); // E (micro Y offset eliminates + Z-fighting)
      if (mask & 8) pushBox(mat, tx - 0.25, y + 0.002, tz, armLen, height, width, 0, cast, receive); // W
    };

    const drawRoadTile = (tile, b) => {
      const tx = tile.x;
      const tz = tile.y;
      const mask = b.roadMask || 0;
      const isHw = b.id === 'highway';
      const isAve = b.id === 'avenue';
      const elev = b.elevation || 0;
      const isWater = tile.terrain === 'water' || !!b.isBridge;
      const topY = getRoadSurfaceY(tile);

      const deckW = isHw ? 0.78 : isAve ? 0.74 : 0.58;
      const walkW = isHw ? 0.88 : isAve ? 0.9 : 0.76;

      addSegmentArms(tx, tz, mask, topY - 0.025, walkW, 0.05, isHw || isWater || elev > 0 ? concrete : sidewalk, elev > 0 || isWater, true);
      addSegmentArms(tx, tz, mask, topY + 0.005, deckW, 0.022, isHw ? hwAsphalt : asphalt, false, true);

      const hasLevelCross = getTrackOverlays(tile).some((ov) => (ov.elevation || 0) === 0);
      const armCount = ((mask & 1) ? 1 : 0) + ((mask & 2) ? 1 : 0) + ((mask & 4) ? 1 : 0) + ((mask & 8) ? 1 : 0);
      // Detect adjacent water river bridges on land road tiles so boulevard trees never clip sloped approach ramps!
      let adjBridgeMask = 0;
      if (!isWater && elev === 0) {
        for (const [bit, dx, dz] of [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]]) {
          if (!(mask & bit)) continue;
          const nb = eng.tileAt(tx + dx, tz + dz);
          if (nb && nb.building && FACILITY_MAP[nb.building.id]?.isRoad && (nb.building.elevation || 0) === 0 && (nb.terrain === 'water' || nb.building.isBridge)) {
            adjBridgeMask |= bit;
          }
        }
      }

      // Crisp white pedestrian zebra crosswalks + right-hand stop lines & sculpted cantilever traffic lights (红绿灯)
      if (!isHw && !hasLevelCross && elev === 0 && armCount >= 3) {
        const stripeOffsets = [-0.18, -0.06, 0.06, 0.18];
        if (mask & 1) for (const ox of stripeOffsets) pushBox(dashWhite, tx + ox, topY + 0.02, tz - 0.34, 0.055, 0.008, 0.13, 0, false, false);
        if (mask & 4) for (const ox of stripeOffsets) pushBox(dashWhite, tx + ox, topY + 0.02, tz + 0.34, 0.055, 0.008, 0.13, 0, false, false);
        if (mask & 2) for (const oz of stripeOffsets) pushBox(dashWhite, tx + 0.34, topY + 0.02, tz + oz, 0.13, 0.008, 0.055, 0, false, false);
        if (mask & 8) for (const oz of stripeOffsets) pushBox(dashWhite, tx - 0.34, topY + 0.02, tz + oz, 0.13, 0.008, 0.055, 0, false, false);

        if (!isWater && eng._hasTrafficLight && eng._hasTrafficLight(tile)) {
          // Right-hand approaching white stop bars
          const stopW = deckW * 0.44;
          const stopOff = deckW * 0.23;
          if (mask & 1) pushBox(dashWhite, tx - stopOff, topY + 0.021, tz - 0.445, stopW, 0.008, 0.036, 0, false, false);
          if (mask & 4) pushBox(dashWhite, tx + stopOff, topY + 0.021, tz + 0.445, stopW, 0.008, 0.036, 0, false, false);
          if (mask & 2) pushBox(dashWhite, tx + 0.445, topY + 0.021, tz - stopOff, 0.036, 0.008, stopW, 0, false, false);
          if (mask & 8) pushBox(dashWhite, tx - 0.445, topY + 0.021, tz + stopOff, 0.036, 0.008, stopW, 0, false, false);

          // Sculpted steel L-cantilever traffic light poles + double-sided 3-lens R/Y/G signal heads
          const poles = getTrafficLightPoles(mask, isAve);
          const poleH = 0.45;
          const armYPos = topY + 0.43;
          const headY = topY + 0.365;
          for (const p of poles) {
            const bx = tx + p.ox;
            const bz = tz + p.oy;
            // Concrete plinth + tapered steel vertical mast
            pushCyl(concrete, bx, topY + 0.03, bz, 0.062, 0.06, 0.062, 0, true, true);
            pushCyl(lampPostMat, bx, topY + poleH * 0.5, bz, 0.028, poleH, 0.028, 0, true, false);
            // Horizontal cantilever boom + diagonal elbow brace
            pushBox(
              lampPostMat,
              bx + p.armX * 0.5,
              armYPos,
              bz + p.armY * 0.5,
              p.armX !== 0 ? Math.abs(p.armX) + 0.02 : 0.024,
              0.024,
              p.armY !== 0 ? Math.abs(p.armY) + 0.02 : 0.024,
              0,
              true,
              false
            );
            pushStrut(
              lampPostMat,
              [bx, armYPos - 0.09, bz],
              [bx + p.armX * 0.34, armYPos, bz + p.armY * 0.34],
              0.009,
              false
            );
            // Dark matte signal head housing + dark steel top hood cap (never mimics a yellow lens!)
            const hx = bx + p.armX * 0.64;
            const hz = bz + p.armY * 0.64;
            pushBox(signalBoxMat, hx, headY, hz, 0.074, 0.186, 0.074, 0, true, false);
            pushBox(signalTrimMat, hx, headY + 0.096, hz, 0.078, 0.012, 0.078, 0, false, false);

            // Double-sided Red / Yellow / Green lens slots (visible from every 360° orbit camera yaw!)
            const baseIdx = lensItems.length;
            const isEW = p.axis === 'ew';
            const lensW = isEW ? 0.014 : 0.044;
            const lensD = isEW ? 0.044 : 0.014;
            const yOffs = [0.054, 0, -0.054]; // 0: red, 1: yellow, 2: green
            for (const yo of yOffs) {
              for (const sgn of [-1, 1]) {
                const lx = hx + (isEW ? sgn * 0.039 : 0);
                const lz = hz + (isEW ? 0 : sgn * 0.039);
                const ly = headY + yo;
                lensItems.push([lx, ly, lz, lensW, 0.042, lensD]);
                haloItems.push([hx + (isEW ? sgn * 0.048 : 0), ly, hz + (isEW ? 0 : sgn * 0.048)]);
              }
            }
            this.trafficLightSlots.push({ gx: tx, gy: tz, axis: p.axis, baseIdx });
          }
        }
      }

      if (isAve) {
        // Raised stone-curbed lush green boulevard median with real rounded French plane trees & warm streetlamps!
        // At 3/4-way intersections (armCount >= 3), pull median cleanly back so center intersection stays 100% open asphalt!
        if (!hasLevelCross) {
          const curW = 0.145;
          const turfW = 0.1;
          const isXsec = armCount >= 3;
          const armOff = isXsec ? 0.44 : 0.28;
          const armLen = isXsec ? 0.12 : 0.44;
          if (!isXsec) {
            pushBox(medianCurb, tx, topY + 0.028, tz, curW, 0.028, curW, 0, false, true);
            pushBox(medianGreen, tx, topY + 0.044, tz, turfW, 0.012, turfW, 0, false, true);
          }
          if (mask & 1) {
            pushBox(medianCurb, tx, topY + 0.028, tz - armOff, curW, 0.028, armLen, 0, false, true);
            pushBox(medianGreen, tx, topY + 0.044, tz - armOff, turfW, 0.012, armLen, 0, false, true);
          }
          if (mask & 4) {
            pushBox(medianCurb, tx, topY + 0.028, tz + armOff, curW, 0.028, armLen, 0, false, true);
            pushBox(medianGreen, tx, topY + 0.044, tz + armOff, turfW, 0.012, armLen, 0, false, true);
          }
          if (mask & 2) {
            pushBox(medianCurb, tx + armOff, topY + 0.028, tz, armLen, 0.028, curW, 0, false, true);
            pushBox(medianGreen, tx + armOff, topY + 0.044, tz, armLen, 0.012, turfW, 0, false, true);
          }
          if (mask & 8) {
            pushBox(medianCurb, tx - armOff, topY + 0.028, tz, armLen, 0.028, curW, 0, false, true);
            pushBox(medianGreen, tx - armOff, topY + 0.044, tz, armLen, 0.012, turfW, 0, false, true);
          }

          // Plant lush two-tone leafy boulevard trees + warm vintage streetlamps along straight/corner medians
          const pushBoulevardTree = (bx, bz, sc = 1.0) => {
            pushCyl(aveTrunk, bx, topY + 0.05 + 0.075 * sc, bz, 0.036 * sc, 0.15 * sc, 0.036 * sc, 0, true, false);
            pushSph(aveCrownDark, bx, topY + 0.05 + 0.19 * sc, bz, 0.2 * sc, 0.16 * sc, 0.2 * sc, 0, true, true);
            pushSph(aveCrownLight, bx + 0.035 * sc, topY + 0.05 + 0.235 * sc, bz - 0.025 * sc, 0.145 * sc, 0.125 * sc, 0.145 * sc, 0, true, false);
          };
          const pushLamp = (lx, lz) => {
            pushCyl(lampPostMat, lx, topY + 0.05 + 0.12, lz, 0.02, 0.24, 0.02, 0, false, false);
            pushSph(lampGlowMat, lx, topY + 0.05 + 0.26, lz, 0.065, 0.065, 0.065, 0, false, false);
          };
          if (elev === 0 && !isXsec && !isWater) {
            if (mask === 5) {
              if (!(adjBridgeMask & 1)) pushBoulevardTree(tx, tz - 0.24, 0.94);
              if (!(adjBridgeMask & 4)) pushBoulevardTree(tx, tz + 0.24, 0.92);
              if (!adjBridgeMask && ((tx + tz) & 1) === 0) pushLamp(tx, tz);
            } else if (mask === 10) {
              if (!(adjBridgeMask & 8)) pushBoulevardTree(tx - 0.24, tz, 0.94);
              if (!(adjBridgeMask & 2)) pushBoulevardTree(tx + 0.24, tz, 0.92);
              if (!adjBridgeMask && ((tx + tz) & 1) === 0) pushLamp(tx, tz);
            } else if (!adjBridgeMask) {
              pushBoulevardTree(tx, tz, 0.96);
            }
          }
        }
      } else {
        const lineMat = isHw ? dashYellow : dashWhite;
        const lineW = 0.04;
        if (mask & 1) pushBox(lineMat, tx, topY + 0.02, tz - 0.32, lineW, 0.012, 0.34, 0, false, false);
        if (mask & 4) pushBox(lineMat, tx, topY + 0.02, tz + 0.32, lineW, 0.012, 0.34, 0, false, false);
        if (mask & 2) pushBox(lineMat, tx + 0.32, topY + 0.02, tz, 0.34, 0.012, lineW, 0, false, false);
        if (mask & 8) pushBox(lineMat, tx - 0.32, topY + 0.02, tz, 0.34, 0.012, lineW, 0, false, false);
      }

      if (isWater && elev === 0) {
        // 3D Architectural River Bridge: deep box-girder underside, twin concrete river piers + waterline foam collars,
        // open-edge safety railings, bridge lamps, and tier-distinct arches / bowstrings / cable-stayed pylons!
        const girderThick = isHw ? 0.11 : 0.095;
        addSegmentArms(tx, tz, mask, topY - 0.055 - girderThick * 0.5, walkW - 0.04, girderThick, bridgeGirder, true, true);

        const baseY = -0.48;
        const pierH = Math.max(0.2, topY - 0.09 - baseY);
        const ewSpan = (mask & (2 | 8)) !== 0 && (mask & (1 | 4)) === 0;
        const pierCoords = ewSpan
          ? [[tx, tz - walkW * 0.3], [tx, tz + walkW * 0.3]]
          : [[tx - walkW * 0.3, tz], [tx + walkW * 0.3, tz]];
        // Pier cap cross-beam + twin fluted concrete river piers + waterline foam collars
        pushBox(bridgePierMat, tx, topY - 0.125, tz, ewSpan ? 0.2 : walkW * 0.86, 0.075, ewSpan ? walkW * 0.86 : 0.2, 0, true, true);
        for (const [px, pz] of pierCoords) {
          pushCyl(bridgePierMat, px, baseY + pierH * 0.5, pz, 0.15, pierH, 0.15, 0, true, true);
          pushCyl(concrete, px, ELEV_Y.WATER - 0.015, pz, 0.24, 0.095, 0.24, 0, false, true);
          pushCyl(bridgeFoam, px, ELEV_Y.WATER + 0.036, pz, 0.36, 0.016, 0.36, 0, false, false);
        }

        // Open-side bridge parapets, arches, stay cables, and lampposts (automatically respects roadMask!)
        const edgeOff = walkW * 0.48;
        const openSides = [
          [1, tx, tz - edgeOff, 1, 0], // N edge (spans along X)
          [4, tx, tz + edgeOff, 1, 0], // S edge (spans along X)
          [2, tx + edgeOff, tz, 0, 1], // E edge (spans along Z)
          [8, tx - edgeOff, tz, 0, 1], // W edge (spans along Z)
        ];
        // For highway bridges: symmetric twin-tower cable-stayed pylons on every span tile adjacent to a bank (or alternating on 3+ wide spans)
        let hwPylonOnTile = ((tx + tz) & 1) === 0;
        if (isHw) {
          const spanDirs = ewSpan ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]];
          const touchesBank = spanDirs.some(([dx, dz]) => {
            const nb = eng.tileAt(tx + dx, tz + dz);
            return nb && nb.terrain !== 'water';
          });
          if (touchesBank) hwPylonOnTile = true;
        }
        for (const [bit, ex, ez, spanX, spanZ] of openSides) {
          if (mask & bit) continue;
          const p0 = [ex - spanX * 0.48, topY + 0.02, ez - spanZ * 0.48];
          const p1 = [ex + spanX * 0.48, topY + 0.02, ez + spanZ * 0.48];

          if (isHw) {
            // Highway Cable-Stayed River Bridge: concrete Jersey barriers + orange top rail + symmetric twin-leg pylons & stay-cable fan!
            pushBox(concrete, ex, topY + 0.055, ez, spanX ? 0.98 : 0.06, 0.11, spanZ ? 0.98 : 0.06, 0, true, true);
            pushBox(bridgeOrange, ex, topY + 0.118, ez, spanX ? 0.98 : 0.068, 0.026, spanZ ? 0.98 : 0.068, 0, false, false);
            if (hwPylonOnTile) {
              const pyH = 1.18;
              pushBox(bridgeArchWhite, ex, topY + pyH * 0.5, ez, 0.095, pyH, 0.095, 0, true, true);
              pushBox(bridgeOrange, ex, topY + pyH - 0.11, ez, 0.11, 0.11, 0.11, 0, false, false);
              // Diagonal steel stay cables fanning down to both ends of the span!
              for (const f of [-0.46, -0.26, 0.26, 0.46]) {
                const topOff = Math.abs(f) > 0.35 ? 0.16 : 0.06;
                pushStrut(
                  bridgeCableSteel,
                  [ex, topY + pyH - topOff, ez],
                  [ex + spanX * f, topY + 0.11, ez + spanZ * f],
                  0.0085,
                  false
                );
              }
            } else {
              pushCyl(lampPostMat, ex, topY + 0.22, ez, 0.022, 0.28, 0.022, 0, false, false);
              pushSph(lampGlowMat, ex, topY + 0.37, ez, 0.06, 0.05, 0.06, 0, false, false);
            }
          } else if (isAve) {
            // Avenue Tied-Arch (Bowstring) Boulevard Bridge: white steel arch rib + vertical hanger rods + balustrade + globe lamps!
            pushBox(bridgeArchWhite, ex, topY + 0.045, ez, spanX ? 0.98 : 0.045, 0.085, spanZ ? 0.98 : 0.045, 0, true, true);
            const archH = 0.44;
            const segs = 6;
            let prev = [p0[0], p0[1] + 0.04, p0[2]];
            for (let k = 1; k <= segs; k++) {
              const t = k / segs;
              const ay = topY + 0.06 + 4 * t * (1 - t) * archH;
              const cur = [p0[0] + (p1[0] - p0[0]) * t, ay, p0[2] + (p1[2] - p0[2]) * t];
              pushStrut(bridgeArchWhite, prev, cur, 0.024, true);
              if (k < segs) {
                pushStrut(bridgeCableSteel, [cur[0], topY + 0.06, cur[2]], cur, 0.0085, false);
              }
              prev = cur;
            }
            pushCyl(lampPostMat, ex, topY + 0.19, ez, 0.02, 0.24, 0.02, 0, false, false);
            pushSph(lampGlowMat, ex, topY + 0.32, ez, 0.065, 0.065, 0.065, 0, false, false);
          } else {
            // Classic 2-Lane Stone/Concrete Arch Bridge: stone parapet + post-and-rail balustrade + curved underside arch rib + bridge lamps!
            pushBox(bridgePierMat, ex, topY + 0.032, ez, spanX ? 0.98 : 0.052, 0.064, spanZ ? 0.98 : 0.052, 0, true, true);
            pushBox(bridgeArchWhite, ex, topY + 0.115, ez, spanX ? 0.98 : 0.034, 0.022, spanZ ? 0.98 : 0.034, 0, false, false);
            for (const f of [-0.44, -0.22, 0, 0.22, 0.44]) {
              const isEnd = Math.abs(f) > 0.4;
              pushBox(
                isEnd ? bridgeArchWhite : lampPostMat,
                ex + spanX * f,
                topY + 0.078,
                ez + spanZ * f,
                isEnd ? 0.055 : 0.024,
                0.095,
                isEnd ? 0.055 : 0.024,
                0,
                false,
                false
              );
            }
            // Curved concrete underside bridge arch spanning below the deck
            const aSegs = 5;
            let prevA = [ex - spanX * 0.46, topY - 0.28, ez - spanZ * 0.46];
            for (let k = 1; k <= aSegs; k++) {
              const t = k / aSegs;
              const ay = topY - 0.28 + 4 * t * (1 - t) * 0.19;
              const curA = [ex + spanX * (-0.46 + 0.92 * t), ay, ez + spanZ * (-0.46 + 0.92 * t)];
              pushStrut(bridgePierMat, prevA, curA, 0.028, true);
              prevA = curA;
            }
            pushCyl(lampPostMat, ex, topY + 0.21, ez, 0.018, 0.22, 0.018, 0, false, false);
            pushSph(lampGlowMat, ex, topY + 0.33, ez, 0.058, 0.058, 0.058, 0, false, false);
          }
        }
        // Overhead steel portal tie-beam connecting twin highway pylons across the bridge deck
        if (isHw && hwPylonOnTile) {
          if (!(mask & 1) && !(mask & 4)) {
            pushBox(bridgeArchWhite, tx, topY + 0.96, tz, 0.085, 0.08, walkW * 0.98, 0, true, false);
          } else if (!(mask & 2) && !(mask & 8)) {
            pushBox(bridgeArchWhite, tx, topY + 0.96, tz, walkW * 0.98, 0.08, 0.085, 0, true, false);
          }
        }
      } else if (elev > 0) {
        const baseY = isWater ? -0.48 : getTileSurfaceY(tile);
        const pierH = Math.max(0.15, topY - 0.04 - baseY);
        pushCyl(concrete, tx, baseY + pierH * 0.5, tz, 0.2, pierH, 0.2, 0, true, true);
        pushBox(concrete, tx, topY - 0.09, tz, 0.72, 0.08, 0.22, mask === 10 ? Math.PI / 2 : 0, true, false);
      } else if (adjBridgeMask) {
        // Sloped stone bridgehead approach ramp with matching lane markings & tapered side barriers!
        const adjBridge = [
          [1, 0, -1],
          [2, 1, 0],
          [4, 0, 1],
          [8, -1, 0],
        ];
        for (const [bit, dx, dz] of adjBridge) {
          if (!(adjBridgeMask & bit)) continue;
          const rampH = ELEV_Y.BRIDGE - topY;
          const rampLen = 0.54;
          const pitch = Math.atan2(rampH, rampLen);
          const rmx = tx + dx * 0.26;
          const rmz = tz + dz * 0.26;
          const rmy = topY + rampH * 0.5;
          const rx = dz !== 0 ? -dz * pitch : 0;
          const rz = dx !== 0 ? dx * pitch : 0;
          // Solid concrete abutment wedge + asphalt deck
          pushBox(concrete, rmx, rmy - 0.035, rmz, dx !== 0 ? rampLen : walkW, 0.075, dz !== 0 ? rampLen : walkW, 0, true, true, rx, rz);
          pushBox(isHw ? hwAsphalt : asphalt, rmx, rmy + 0.008, rmz, dx !== 0 ? rampLen : deckW, 0.022, dz !== 0 ? rampLen : deckW, 0, false, true, rx, rz);
          // Matching centerline markings / green avenue median on ramp!
          if (isAve) {
            pushBox(medianCurb, rmx, rmy + 0.026, rmz, dx !== 0 ? rampLen * 0.92 : 0.14, 0.024, dz !== 0 ? rampLen * 0.92 : 0.14, 0, false, true, rx, rz);
            pushBox(medianGreen, rmx, rmy + 0.04, rmz, dx !== 0 ? rampLen * 0.9 : 0.095, 0.012, dz !== 0 ? rampLen * 0.9 : 0.095, 0, false, true, rx, rz);
          } else {
            const lm = isHw ? dashYellow : dashWhite;
            pushBox(lm, rmx, rmy + 0.022, rmz, dx !== 0 ? rampLen * 0.72 : 0.04, 0.012, dz !== 0 ? rampLen * 0.72 : 0.04, 0, false, false, rx, rz);
          }
          // Tapered side abutment wing-walls / highway orange guardrail connecting smoothly to bridge parapet!
          const sideOff = walkW * 0.48;
          for (const sgn of [-1, 1]) {
            const wx = dx !== 0 ? rmx : rmx + sgn * sideOff;
            const wz = dz !== 0 ? rmz : rmz + sgn * sideOff;
            pushBox(concrete, wx, rmy + 0.045, wz, dx !== 0 ? rampLen : 0.055, 0.085, dz !== 0 ? rampLen : 0.055, 0, true, true, rx, rz);
            if (isHw) {
              pushBox(bridgeOrange, wx, rmy + 0.095, wz, dx !== 0 ? rampLen : 0.064, 0.024, dz !== 0 ? rampLen : 0.064, 0, false, false, rx, rz);
            } else {
              pushBox(bridgeArchWhite, wx, rmy + 0.092, wz, dx !== 0 ? rampLen : 0.036, 0.02, dz !== 0 ? rampLen : 0.036, 0, false, false, rx, rz);
            }
          }
        }
      }
    };

    const drawTrackTile = (tile, obj, isOverlay) => {
      const def = FACILITY_MAP[obj.id];
      if (!def) return;
      const tx = tile.x;
      const tz = tile.y;
      const mask = obj.trackMask || 0;
      const isMetro = def.trackType === 'metro';
      const elev = obj.elevation || 0;
      const isWater = tile.terrain === 'water';
      const topY = getTrackSurfaceY(tile, obj);

      if (elev < 0) {
        const g = new Group();
        g.position.set(tx, 0, tz);
        const tMat = isMetro ? tunnelMetroMat : tunnelRailMat;
        addPart(g, UNIT_BOX, tMat, 0, topY, 0, 0.42, 0.18, 0.42, 0, 0, 0, false, false);
        if (mask & 1) addPart(g, UNIT_BOX, tMat, 0, topY, -0.25, 0.42, 0.18, 0.5, 0, 0, 0, false, false);
        if (mask & 4) addPart(g, UNIT_BOX, tMat, 0, topY, 0.25, 0.42, 0.18, 0.5, 0, 0, 0, false, false);
        if (mask & 2) addPart(g, UNIT_BOX, tMat, 0.25, topY, 0, 0.5, 0.18, 0.42, 0, 0, 0, false, false);
        if (mask & 8) addPart(g, UNIT_BOX, tMat, -0.25, topY, 0, 0.5, 0.18, 0.42, 0, 0, 0, false, false);
        this.tunnelMeshes.push(g);
        this.networkGroup.add(g);
        return;
      }

      const isLevelCrossing = isOverlay && elev === 0 && eng._isGroundLevelCrossing(tile);
      if (isLevelCrossing) {
        const roadY = getRoadSurfaceY(tile);
        pushBox(concrete, tx, roadY + 0.015, tz, 0.78, 0.022, 0.78, 0, false, true);
        const ewTrack = (mask & (2 | 8)) !== 0 && (mask & (1 | 4)) === 0;
        if (ewTrack) {
          pushBox(railSteel, tx, roadY + 0.032, tz - 0.13, 1.0, 0.018, 0.038, 0, false, false);
          pushBox(railSteel, tx, roadY + 0.032, tz + 0.13, 1.0, 0.018, 0.038, 0, false, false);
        } else {
          pushBox(railSteel, tx - 0.13, roadY + 0.032, tz, 0.038, 0.018, 1.0, 0, false, false);
          pushBox(railSteel, tx + 0.13, roadY + 0.032, tz, 0.038, 0.018, 1.0, 0, false, false);
        }

        const g = new Group();
        g.position.set(tx, 0, tz);
        const corners = ewTrack
          ? [[-0.36, -0.36, 0], [0.36, 0.36, Math.PI]]
          : [[-0.36, 0.36, Math.PI / 2], [0.36, -0.36, -Math.PI / 2]];
        const arms = [];
        const lamps = [];
        for (const [cx, cz, yaw] of corners) {
          const postWrap = new Group();
          postWrap.position.set(cx, roadY + 0.02, cz);
          postWrap.rotation.y = yaw;
          addPart(postWrap, UNIT_CYL, concrete, 0, 0.16, 0, 0.055, 0.32, 0.055, 0, 0, 0, true, false);
          const lampMat = new MeshStandardMaterial({
            color: '#EF4444',
            emissive: '#EF4444',
            emissiveIntensity: 0.15,
            roughness: 0.3,
          });
          addPart(postWrap, UNIT_BOX, lampMat, 0, 0.34, 0, 0.09, 0.06, 0.06, 0, 0, 0, false, false);
          lamps.push(lampMat);

          const pivot = new Group();
          pivot.position.set(0, 0.18, 0);
          addPart(pivot, UNIT_BOX, redMat, 0.16, 0, 0, 0.32, 0.03, 0.03, 0, 0, 0, true, false);
          addPart(pivot, UNIT_BOX, whiteMat, 0.44, 0, 0, 0.24, 0.03, 0.03, 0, 0, 0, true, false);
          pivot.rotation.z = 1.15;
          postWrap.add(pivot);
          arms.push(pivot);
          g.add(postWrap);
        }
        this.crossingGates.push({ gx: tx, gy: tz, arms, lamps, closedAmt: 0 });
        this.networkGroup.add(g);
        return;
      }

      if (elev > 0) {
        // Slim, modern elevated monorail / viaduct guideway with metallic silver deck & cyan trim (matching 2.5D lightness!)
        const deckW = isMetro ? 0.38 : 0.48;
        const deckH = isMetro ? 0.055 : 0.075;
        addSegmentArms(tx, tz, mask, topY - deckH * 0.5, deckW, deckH, metroGirder, true, true);
        if (isMetro) addSegmentArms(tx, tz, mask, topY - deckH - 0.008, deckW + 0.04, 0.022, metroAccent, false, false);
        const baseY = isWater ? -0.42 : getTileSurfaceY(tile);
        const pierH = Math.max(0.18, topY - deckH - baseY);
        pushCyl(concrete, tx, baseY + pierH * 0.5, tz, isMetro ? 0.13 : 0.16, pierH, isMetro ? 0.13 : 0.16, 0, true, true);
      } else if (isWater) {
        addSegmentArms(tx, tz, mask, topY - 0.03, 0.56, 0.08, concrete, true, true);
        const pierH = topY + 0.44;
        pushCyl(concrete, tx, -0.48 + pierH * 0.5, tz, 0.18, pierH, 0.18, 0, true, true);
        const ew = (mask & (2 | 8)) !== 0 && (mask & (1 | 4)) === 0;
        if (ew) {
          pushBox(bridgeBlue, tx, topY + 0.18, tz - 0.28, 0.96, 0.05, 0.045, 0, true, false);
          pushBox(bridgeBlue, tx, topY + 0.18, tz + 0.28, 0.96, 0.05, 0.045, 0, true, false);
        } else {
          pushBox(bridgeBlue, tx - 0.28, topY + 0.18, tz, 0.045, 0.05, 0.96, 0, true, false);
          pushBox(bridgeBlue, tx + 0.28, topY + 0.18, tz, 0.045, 0.05, 0.96, 0, true, false);
        }
      } else {
        addSegmentArms(tx, tz, mask, topY - 0.02, 0.52, 0.04, ballast, false, true);
        const hasNS = (mask & (1 | 4)) !== 0 || mask === 0;
        const hasEW = (mask & (2 | 8)) !== 0;
        if (hasNS) {
          for (const sz of [-0.36, -0.18, 0, 0.18, 0.36]) {
            pushBox(sleeperMat, tx, topY + 0.005, tz + sz, 0.38, 0.015, 0.06, 0, false, false);
          }
        }
        if (hasEW) {
          for (const sx of [-0.36, -0.18, 0, 0.18, 0.36]) {
            pushBox(sleeperMat, tx + sx, topY + 0.005, tz, 0.06, 0.015, 0.38, 0, false, false);
          }
        }
      }

      const ry = topY + 0.022;
      const drawRailArm = (dir) => {
        if (dir === 1) {
          pushBox(railSteel, tx - 0.13, ry, tz - 0.25, 0.036, 0.024, 0.56, 0, false, false);
          pushBox(railSteel, tx + 0.13, ry, tz - 0.25, 0.036, 0.024, 0.56, 0, false, false);
        } else if (dir === 4) {
          pushBox(railSteel, tx - 0.13, ry, tz + 0.25, 0.036, 0.024, 0.56, 0, false, false);
          pushBox(railSteel, tx + 0.13, ry, tz + 0.25, 0.036, 0.024, 0.56, 0, false, false);
        } else if (dir === 2) {
          pushBox(railSteel, tx + 0.25, ry, tz - 0.13, 0.56, 0.024, 0.036, 0, false, false);
          pushBox(railSteel, tx + 0.25, ry, tz + 0.13, 0.56, 0.024, 0.036, 0, false, false);
        } else if (dir === 8) {
          pushBox(railSteel, tx - 0.25, ry, tz - 0.13, 0.56, 0.024, 0.036, 0, false, false);
          pushBox(railSteel, tx - 0.25, ry, tz + 0.13, 0.56, 0.024, 0.036, 0, false, false);
        }
      };
      if (mask === 0) {
        drawRailArm(2);
        drawRailArm(8);
      } else {
        if (mask & 1) drawRailArm(1);
        if (mask & 4) drawRailArm(4);
        if (mask & 2) drawRailArm(2);
        if (mask & 8) drawRailArm(8);
      }
    };

    for (const tile of eng.grid) {
      if (tile.building) {
        const def = FACILITY_MAP[tile.building.id];
        if (def?.isRoad) drawRoadTile(tile, tile.building);
        else if (def?.isTrack) drawTrackTile(tile, tile.building, false);
      }
      for (const ov of getTrackOverlays(tile)) {
        drawTrackTile(tile, ov, true);
      }
    }

    // Flush batched boxes, cylinders, spheres & 3D struts into ultra-lean InstancedMeshes
    const flushBatch = (geo, map) => {
      for (const [mat, batch] of map.entries()) {
        if (!batch.items.length) continue;
        const inst = new InstancedMesh(geo, mat, batch.items.length);
        inst.castShadow = batch.cast;
        inst.receiveShadow = batch.receive;
        for (let i = 0; i < batch.items.length; i++) {
          const [wx, wy, wz, sx, sy, sz, ry, rx = 0, rz = 0] = batch.items[i];
          _dummy.position.set(wx, wy, wz);
          _dummy.rotation.set(rx, ry, rz);
          _dummy.scale.set(sx, sy, sz);
          _dummy.updateMatrix();
          inst.setMatrixAt(i, _dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        this.networkGroup.add(inst);
      }
    };
    flushBatch(UNIT_BOX, boxBatches);
    flushBatch(UNIT_CYL, cylBatches);
    flushBatch(UNIT_SPHERE, sphBatches);
    for (const [mat, batch] of strutBatches.entries()) {
      if (!batch.mats.length) continue;
      const inst = new InstancedMesh(UNIT_CYL, mat, batch.mats.length);
      inst.castShadow = batch.cast;
      inst.receiveShadow = batch.receive;
      for (let i = 0; i < batch.mats.length; i++) {
        inst.setMatrixAt(i, batch.mats[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      this.networkGroup.add(inst);
    }

    // Build ultra-lean 2-draw-call dynamic InstancedMeshes for all glowing R/Y/G traffic light lenses + bloom halos
    // toneMapped: false preserves crisp neon LED Red/Yellow/Green saturation under ACESFilmicToneMapping!
    if (lensItems.length > 0) {
      const lensInst = new InstancedMesh(
        UNIT_BOX,
        new MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }),
        lensItems.length
      );
      for (let i = 0; i < lensItems.length; i++) {
        const [wx, wy, wz, sx, sy, sz] = lensItems[i];
        _dummy.position.set(wx, wy, wz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(sx, sy, sz);
        _dummy.updateMatrix();
        lensInst.setMatrixAt(i, _dummy.matrix);
        _col.set('#330D10');
        lensInst.setColorAt(i, _col);
      }
      lensInst.instanceMatrix.needsUpdate = true;
      if (lensInst.instanceColor) lensInst.instanceColor.needsUpdate = true;
      this.trafficLensInst = lensInst;
      this.networkGroup.add(lensInst);

      const haloInst = new InstancedMesh(
        UNIT_SPHERE,
        new MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }),
        haloItems.length
      );
      for (let i = 0; i < haloItems.length; i++) {
        const [wx, wy, wz] = haloItems[i];
        _dummy.position.set(wx, wy, wz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(0.0001, 0.0001, 0.0001);
        _dummy.updateMatrix();
        haloInst.setMatrixAt(i, _dummy.matrix);
        _col.set('#FF2B20');
        haloInst.setColorAt(i, _col);
      }
      haloInst.instanceMatrix.needsUpdate = true;
      if (haloInst.instanceColor) haloInst.instanceColor.needsUpdate = true;
      this.trafficHaloInst = haloInst;
      this._trafficHaloMeta = haloItems;
      this.networkGroup.add(haloInst);
      this._updateTrafficLights3D(eng, 0);
    }
  }

  _updateTrafficLights3D(eng, night) {
    if (!this.trafficLensInst || !this.trafficLightSlots.length || !eng.getTrafficLightState) return;
    const LIT = ['#FF2B20', '#FFD400', '#00F260'];
    const OFF = ['#330D10', '#332608', '#082614'];
    const haloScale = 0.088 + night * 0.068;

    for (const slot of this.trafficLightSlots) {
      const sig = eng.getTrafficLightState(slot.gx, slot.gy)[slot.axis];
      const activeK = sig === 'green' ? 2 : sig === 'yellow' ? 1 : 0;
      for (let k = 0; k < 3; k++) {
        const lit = k === activeK;
        _col.set(lit ? LIT[k] : OFF[k]);
        for (let face = 0; face < 2; face++) {
          const idx = slot.baseIdx + k * 2 + face;
          this.trafficLensInst.setColorAt(idx, _col);
          if (this.trafficHaloInst) {
            const [hx, hy, hz] = this._trafficHaloMeta[idx];
            _dummy.position.set(hx, hy, hz);
            _dummy.rotation.set(0, 0, 0);
            const sc = lit ? haloScale : 0.0001;
            _dummy.scale.set(sc, sc, sc);
            _dummy.updateMatrix();
            this.trafficHaloInst.setMatrixAt(idx, _dummy.matrix);
            if (lit) this.trafficHaloInst.setColorAt(idx, _col);
          }
        }
      }
    }
    if (this.trafficLensInst.instanceColor) this.trafficLensInst.instanceColor.needsUpdate = true;
    if (this.trafficHaloInst) {
      this.trafficHaloInst.instanceMatrix.needsUpdate = true;
      if (this.trafficHaloInst.instanceColor) this.trafficHaloInst.instanceColor.needsUpdate = true;
    }
  }

  syncOverlay(eng, bpMode, overlayKey) {
    if (overlayKey === this._overlayHash) return;
    this._overlayHash = overlayKey;

    if (this.overlayInst) {
      this.overlayGroup.remove(this.overlayInst);
      this.overlayInst.dispose();
      this.overlayInst = null;
    }

    if (bpMode === 'normal') return;

    const cells = [];
    const bpZoneMap = bpMode === 'blueprint' ? getBlueprintZoneMap(eng.mapId) : null;
    for (const tile of eng.grid) {
      if (bpMode === 'blueprint') {
        const zid = bpZoneMap ? bpZoneMap.zoneIds[tile.idx] : null;
        if (!zid) continue;
        // 规划蓝图视图：高亮全部已解锁区与外环关键海滨/河畔/松林自然资源热区
        const isKeyResource = tile.terrain === 'hill' || tile.terrain === 'sand' || (tile.terrain === 'water' && (zid === 'ocean_bay' || zid === 'sponge_lake' || zid === 'river_forest'));
        if (!tile.unlocked && !isKeyResource) continue;
        const dist = BLUEPRINT_DISTRICT_BY_ID[zid];
        if (dist) cells.push({ tile, colHex: dist.color });
        continue;
      }
      if (!tile.unlocked || tile.terrain === 'water') continue;
      let colHex = null;
      const b = tile.building;
      if (bpMode === 'power') {
        if (b && FACILITY_MAP[b.id]?.powerGen) colHex = '#FACC15';
        else if (b && b.powered) colHex = '#38BDF8';
        else if (b && !b.powered && FACILITY_MAP[b.id]?.powerUse > 0) colHex = '#EF4444';
        else if (b && FACILITY_MAP[b.id]?.isRoad) colHex = '#60A5FA';
      } else if (bpMode === 'water') {
        if (b && FACILITY_MAP[b.id]?.waterGen) colHex = '#0EA5E9';
        else if (b && b.watered) colHex = '#38BDF8';
        else if (b && !b.watered && FACILITY_MAP[b.id]?.waterUse > 0) colHex = '#F97316';
        else if (b && FACILITY_MAP[b.id]?.isRoad) colHex = '#0284C7';
      } else if (bpMode === 'transit') {
        if (getTrackOverlays(tile).length || (b && (FACILITY_MAP[b.id]?.isTrack || FACILITY_MAP[b.id]?.isTransitStation))) colHex = '#06B6D4';
        else if (b && FACILITY_MAP[b.id]?.isHighway) colHex = '#F97316';
        else if (b && FACILITY_MAP[b.id]?.isRoad) colHex = '#38BDF8';
      } else if (bpMode === 'services') {
        if (b && FACILITY_MAP[b.id]?.serviceType) colHex = '#34D399';
        else if ((tile.serviceScore || 0) >= 2) colHex = '#4ADE80';
        else if ((tile.serviceScore || 0) >= 1) colHex = '#FACC15';
      } else if (bpMode === 'landvalue') {
        const lv = tile.landValue || 40;
        colHex = lv >= 78 ? '#F59E0B' : lv >= 58 ? '#34D399' : '#64748B';
      } else if (bpMode === 'pollution') {
        const pol = tile.pollution || 0;
        colHex = pol >= 18 ? '#EF4444' : pol >= 7 ? '#F59E0B' : '#22C55E';
      } else if (bpMode === 'happiness') {
        const hap = b ? b.happiness ?? 70 : 65;
        colHex = hap >= 78 ? '#22C55E' : hap >= 55 ? '#FACC15' : '#EF4444';
      } else if (bpMode === 'zone') {
        if (b && FACILITY_MAP[b.id]?.zone === 'R') colHex = '#10B981';
        else if (b && FACILITY_MAP[b.id]?.zone === 'C') colHex = '#3B82F6';
        else if (b && FACILITY_MAP[b.id]?.zone === 'I') colHex = '#F59E0B';
        else if (!b && eng.isAdjacentToRoad(tile.x, tile.y)) colHex = '#86EFAC';
      }
      if (colHex) cells.push({ tile, colHex });
    }

    if (!cells.length) return;
    const mat = new MeshBasicMaterial({ transparent: true, opacity: 0.62, depthWrite: false, side: DoubleSide });
    const inst = new InstancedMesh(UNIT_PLANE, mat, cells.length);
    for (let i = 0; i < cells.length; i++) {
      const { tile, colHex } = cells[i];
      const hasElevTrack =
        getTrackOverlays(tile).some((ov) => (ov.elevation || 0) > 0) ||
        (tile.building && (tile.building.elevation || 0) > 0);
      const liftY = hasElevTrack
        ? ELEV_Y.TRACK_ELEV + 0.07
        : tile.terrain === 'water'
          ? 0.06
          : getTileSurfaceY(tile) + 0.1;
      _dummy.position.set(tile.x, liftY, tile.y);
      _dummy.scale.set(0.95, 1, 0.95);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
      _col.set(colHex);
      inst.setColorAt(i, _col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.overlayInst = inst;
    this.overlayGroup.add(inst);
  }

  syncPreviews(game, eng, time) {
    // Build a concise state signature for pendingRoad / pendingPlacement / selectedTile / selectedExpansion
    const pr = !game.visitingShowcase ? game.pendingRoad : null;
    const pp = !game.visitingShowcase ? game.pendingPlacement : null;
    const sel = !pp && !pr ? game.selectedTile : null;
    const exp = !game.visitingShowcase ? game.selectedExpansion : null;
    const expMode = !game.visitingShowcase && game.buildPanel === 'expand';

    const stateKey = [
      pr ? `pr:${pr.facilityId}:${pr.cells.length}:${pr.start.x},${pr.start.y}:${pr.end.x},${pr.end.y}:${game.networkElevation}` : '',
      pp ? `pp:${pp.facilityId}:${pp.x},${pp.y}` : '',
      sel ? `sel:${sel.x},${sel.y}` : '',
      exp ? `exp:${exp.sx},${exp.sy}` : '',
      expMode ? 'em:1' : '',
    ].join('|');

    if (stateKey !== this._previewGroupState) {
      this._previewGroupState = stateKey;
      while (this.previewGroup.children.length) {
        this.previewGroup.remove(this.previewGroup.children[0]);
      }

      // 1) Pending road / rail corridor preview
      if (pr && pr.cells && pr.cells.length) {
        const elev = game.networkElevation || 0;
        const pDef = FACILITY_MAP[pr.facilityId] || {};
        const py = elev > 0 ? ELEV_Y.TRACK_ELEV : elev < 0 ? ELEV_Y.UNDERGROUND : 0.14;
        for (let ci = 0; ci < pr.cells.length; ci++) {
          const c = pr.cells[ci];
          const check = eng.canBuild(c.x, c.y, pr.facilityId, { elevation: elev });
          const tileHere = eng.tileAt(c.x, c.y);
          const isConnectAnchor =
            !check.ok &&
            pr.cells.length > 1 &&
            (ci === 0 || ci === pr.cells.length - 1) &&
            tileHere &&
            ((pDef.isRoad && tileHere.building && FACILITY_MAP[tileHere.building.id]?.isRoad) ||
              (pDef.isTrack &&
                ((tileHere.building &&
                  (FACILITY_MAP[tileHere.building.id]?.trackType === pDef.trackType ||
                    FACILITY_MAP[tileHere.building.id]?.isTransitStation)) ||
                  getTrackOverlays(tileHere).some((ov) => FACILITY_MAP[ov.id]?.trackType === pDef.trackType))));
          const col = check.ok ? (check.isLevelCrossing ? '#FDE047' : '#38BDF8') : isConnectAnchor ? '#38BDF8' : '#EF4444';
          const mat = new MeshBasicMaterial({ color: col, transparent: true, opacity: isConnectAnchor ? 0.45 : 0.68 });
          addPart(this.previewGroup, UNIT_BOX, mat, c.x, py, c.y, 0.72, 0.12, 0.72, 0, 0, 0, false, false);
        }
        // Start & End red survey flags
        const poleMat = this.pal.std('#F8FAFC', 0.4);
        const flagMat = this.pal.std('#EF4444', 0.5, 0.1, { emissive: '#EF4444', emissiveIntensity: 0.35 });
        for (const pt of [pr.start, pr.end]) {
          addPart(this.previewGroup, UNIT_CYL, poleMat, pt.x, py + 0.45, pt.y, 0.04, 0.9, 0.04, 0, 0, 0, false, false);
          addPart(this.previewGroup, UNIT_BOX, flagMat, pt.x + 0.16, py + 0.76, pt.y, 0.3, 0.18, 0.03, 0, 0, 0, false, false);
        }
      }

      // 2) Pending building blueprint ghost + coverage radius ring (supports 1x1 & 2x2 lake buildings!)
      if (pp) {
        const def = FACILITY_MAP[pp.facilityId];
        if (def) {
          const [fw, fh] = getFacilityFootprint(def);
          const check = game.checkBlueprintPlacement(pp.x, pp.y, def.id);
          const col = check.ok ? '#4ADE80' : '#EF4444';
          const [cx, cy] = eng.getFootprintCenter(pp.x, pp.y, def);
          let by = 0;
          for (let dy = 0; dy < fh; dy++) {
            for (let dx = 0; dx < fw; dx++) {
              const ft = eng.tileAt(pp.x + dx, pp.y + dy);
              if (ft) by = Math.max(by, Math.max(0, getTileSurfaceY(ft)));
            }
          }

          if ((fw > 1 || fh > 1) && Array.isArray(check.cells)) {
            for (const c of check.cells) {
              const padCol = c.ok ? (c.isWater ? '#38BDF8' : '#4ADE80') : '#EF4444';
              const padMat = new MeshBasicMaterial({ color: padCol, transparent: true, opacity: 0.44, depthWrite: false, side: DoubleSide });
              const pad = new Mesh(UNIT_PLANE, padMat);
              pad.position.set(c.x, by + 0.06, c.y);
              pad.scale.set(0.94, 1, 0.94);
              this.previewGroup.add(pad);
            }
          }

          const boxMat = new MeshBasicMaterial({ color: col, transparent: true, opacity: 0.24, depthWrite: false });
          addPart(this.previewGroup, UNIT_BOX, boxMat, cx, by + 0.55, cy, fw - 0.04, 1.1, fh - 0.04, 0, 0, 0, false, false);

          const ghost = createBuildingMesh({ id: def.id, level: 1, cleanTech: false, isOverWater: !!check.isOverWater }, this.pal, pp.x, pp.y);
          ghost.position.set(cx, by + 0.01, cy);
          this.previewGroup.add(ghost);

          if (def.radius) {
            const rGeo = new RingGeometry(Math.max(0.2, def.radius - 0.08), def.radius + 0.08, 40);
            rGeo.rotateX(-Math.PI / 2);
            const rMat = new MeshBasicMaterial({ color: check.ok ? def.color : '#EF4444', transparent: true, opacity: 0.75, side: DoubleSide });
            const ring = new Mesh(rGeo, rMat);
            ring.position.set(cx, by + 0.08, cy);
            this.previewGroup.add(ring);
          }
        }
      }

      // 3) Selected tile highlight ring + coverage ring + bobbing pointer (resolves 2x2 root cleanly!)
      if (sel) {
        const st = eng.resolveBuildingTile(sel.x, sel.y);
        if (st && st.building) {
          const def = FACILITY_MAP[st.building.id];
          const [fw, fh] = getFacilityFootprint(def);
          const [scx, scy] = eng.getFootprintCenter(st.x, st.y, def);
          const by = Math.max(0, getTileSurfaceY(st));
          const styleCol = (BUILDING_STYLES[st.building.id] && BUILDING_STYLES[st.building.id].theme) || '#38BDF8';
          const span = Math.max(fw, fh);
          const selGeo = new RingGeometry(0.46 * span, 0.56 * span, 4);
          selGeo.rotateX(-Math.PI / 2);
          selGeo.rotateY(Math.PI / 4);
          const selMesh = new Mesh(selGeo, new MeshBasicMaterial({ color: '#FACC15', side: DoubleSide }));
          selMesh.position.set(scx, by + 0.09, scy);
          this.previewGroup.add(selMesh);

          if (def?.radius) {
            const rGeo = new RingGeometry(Math.max(0.2, def.radius - 0.06), def.radius + 0.06, 40);
            rGeo.rotateX(-Math.PI / 2);
            const ring = new Mesh(
              rGeo,
              new MeshBasicMaterial({ color: def.color || styleCol, transparent: true, opacity: 0.72, side: DoubleSide })
            );
            ring.position.set(scx, by + 0.08, scy);
            this.previewGroup.add(ring);
          }

          // Floating 3D diamond beacon above selected tile
          const ptrY = by + (span > 1 ? 2.15 : 1.8);
          const ptr = addPart(
            this.previewGroup,
            UNIT_CONE,
            new MeshBasicMaterial({ color: styleCol }),
            scx,
            ptrY,
            scy,
            0.24,
            0.34,
            0.24,
            0,
            Math.PI,
            0,
            false,
            false
          );
          ptr.userData.bobBaseY = ptrY;
          ptr.userData.isSelectPointer = true;
        }
      }

      // 4) Expansion sector highlight box when selecting or browsing land expansion
      if (exp || expMode) {
        for (const sec of LAND_SECTORS) {
          if (eng.isSectorUnlocked(sec.sx, sec.sy)) continue;
          const info = eng.canExpandSector(sec.sx, sec.sy);
          const isSel = !!(exp && exp.sx === sec.sx && exp.sy === sec.sy);
          if (!isSel && (!expMode || !info.adjacent)) continue;
          const cx = sec.x0 + (SECTOR_SIZE - 1) * 0.5;
          const cz = sec.y0 + (SECTOR_SIZE - 1) * 0.5;
          const col = isSel ? (info.ok ? '#4ADE80' : '#FBBF24') : info.ok ? '#34D399' : '#94A3B8';
          const pad = new Mesh(
            UNIT_PLANE,
            new MeshBasicMaterial({ color: col, transparent: true, opacity: isSel ? 0.3 : 0.16, depthWrite: false, side: DoubleSide })
          );
          pad.position.set(cx, 0.09, cz);
          pad.scale.set(SECTOR_SIZE - 0.15, 1, SECTOR_SIZE - 0.15);
          this.previewGroup.add(pad);
        }
      }
    }

    // Animate bobbing pointer if present
    for (const c of this.previewGroup.children) {
      if (c.userData.isSelectPointer) {
        c.position.y = c.userData.bobBaseY + Math.sin(time * 5.2) * 0.14;
        c.rotation.y = time * 2.2;
      }
    }
  }

  animate(eng, night, bpMode, time, dt) {
    // Shimmer ocean/river water smoothly with day/night cycle + gently glide bay sailboats
    if (this.waterMat) {
      this.waterMat.color.copy(_waterDay).lerp(_waterNight, night);
      this.waterMesh.position.y = ELEV_Y.WATER + Math.sin(time * 1.45) * 0.012;
      if (this.waterTex) {
        this.waterTex.offset.x = (time * 0.016) % 1;
        this.waterTex.offset.y = (time * 0.011) % 1;
      }
      if (this.waterBump) {
        this.waterBump.offset.x = ((-time * 0.013) % 1 + 1) % 1;
        this.waterBump.offset.y = (time * 0.018) % 1;
      }
    }
    for (const b of this.boats) {
      const nx = b.bx + Math.sin(time * b.spd + b.ph) * b.ax;
      const nz = b.bz + Math.cos(time * b.spd * 0.9 + b.ph) * b.az;
      const vx = Math.cos(time * b.spd + b.ph) * b.ax * b.spd;
      const vz = -Math.sin(time * b.spd * 0.9 + b.ph) * b.az * b.spd * 0.9;
      b.group.position.set(nx, ELEV_Y.WATER + Math.sin(time * 2.2 + b.ph) * 0.014, nz);
      b.group.rotation.y = Math.atan2(-vz, vx);
    }

    // Toggle underground tunnel prominence
    const showTunnels = bpMode === 'underground' || bpMode === 'transit';
    for (const tm of this.tunnelMeshes) {
      tm.visible = showTunnels;
    }

    // Animate 3D road-rail level crossing barrier gates & flashing red beacons
    const blinkOn = Math.sin(time * 10.5) > 0;
    for (const cg of this.crossingGates) {
      const trainNear = eng._hasGroundTrainNear(cg.gx, cg.gy, 2.1);
      const target = trainNear ? 1 : 0;
      cg.closedAmt += (target - cg.closedAmt) * Math.min(1, dt * 6.5);
      // 1.15 rad raised -> 0.02 rad lowered horizontal across road
      const angle = 1.15 * (1 - cg.closedAmt) + 0.02 * cg.closedAmt;
      for (const arm of cg.arms) arm.rotation.z = angle;
      for (let i = 0; i < cg.lamps.length; i++) {
        const active = trainNear && (i % 2 === 0 ? blinkOn : !blinkOn);
        cg.lamps[i].emissiveIntensity = active ? 1.8 : 0.12;
      }
    }

    // Animate 3D intersection traffic lights (红绿灯) in lockstep with engine signal phases
    this._updateTrafficLights3D(eng, night);
  }
}
