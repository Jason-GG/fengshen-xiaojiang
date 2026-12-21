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
  PlaneGeometry,
  RingGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  LineSegments,
  LineBasicMaterial,
  MeshStandardMaterial,
  MeshBasicMaterial,
  DoubleSide,
} from 'three';
import {
  MAX_GRID_SIZE,
  SECTOR_SIZE,
  LAND_SECTORS,
  FACILITY_MAP,
  BUILDING_STYLES,
} from '../config.js';
import { createBuildingMesh } from './models.js';

export const ELEV_Y = {
  UNDERGROUND: -0.28,
  WATER: -0.14,
  GROUND: 0.0,
  HILL: 0.14,
  BRIDGE: 0.16,
  HIGHWAY_ELEV: 0.62,
  TRACK_ELEV: 0.68,
  TRACK_SUPER_ELEV: 0.92,
};

const UNIT_BOX = new BoxGeometry(1, 1, 1);
const UNIT_CYL = new CylinderGeometry(0.5, 0.5, 1, 8);
const UNIT_CONE = new ConeGeometry(0.5, 1, 7);
const UNIT_PLANE = new PlaneGeometry(1, 1);
UNIT_PLANE.rotateX(-Math.PI / 2);

const _dummy = new Object3D();
const _col = new Color();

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
    this.crossingGates = [];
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
      new PlaneGeometry(170, 170).rotateX(-Math.PI / 2),
      pal.std('#164E63', 0.92, 0.02)
    );
    seabed.position.set(mid, -0.52, mid);
    seabed.receiveShadow = true;
    this.surroundingGroup.add(seabed);

    // Animated glistening ocean & river surface plane
    this.waterMat = new MeshStandardMaterial({
      color: new Color('#0EA5E9'),
      roughness: 0.16,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    });
    this.waterMesh = new Mesh(
      new PlaneGeometry(165, 165).rotateX(-Math.PI / 2),
      this.waterMat
    );
    this.waterMesh.position.set(mid, ELEV_Y.WATER, mid);
    this.waterMesh.receiveShadow = true;
    this.surroundingGroup.add(this.waterMesh);

    // Surrounding natural landmass on North (-z) & West (-x) margins (with coastal drop-off on South/East bay!)
    const landMat = pal.std('#5F9B3B', 0.92);
    const northLand = new Mesh(new BoxGeometry(120, 0.55, 38), landMat);
    northLand.position.set(mid - 8, -0.275, -19.5);
    northLand.receiveShadow = true;
    this.surroundingGroup.add(northLand);

    const westLand = new Mesh(new BoxGeometry(38, 0.55, 115), landMat);
    westLand.position.set(-19.5, -0.275, mid - 2);
    westLand.receiveShadow = true;
    this.surroundingGroup.add(westLand);

    // Scenic low-poly mountain range along distant North & West horizon
    const mtnBase = pal.std('#3F7236', 0.9);
    const mtnPeak = pal.std('#64748B', 0.85);
    const mtnSpots = [
      [-10, -8, 9, 5.2], [2, -10, 11, 6.4], [16, -9, 10, 5.5], [30, -10, 12, 6.8], [44, -9, 9, 4.9],
      [-11, 6, 9, 5.0], [-12, 20, 10, 5.8], [-11, 34, 8.5, 4.6], [-10, 46, 8, 4.2],
    ];
    for (const [mx, mz, mr, mh] of mtnSpots) {
      addPart(this.surroundingGroup, UNIT_CONE, mtnBase, mx, mh * 0.45, mz, mr, mh, mr, mx * 0.3, 0, 0, false, true);
      addPart(this.surroundingGroup, UNIT_CONE, mtnPeak, mx, mh * 0.78, mz, mr * 0.42, mh * 0.36, mr * 0.42, mx * 0.3, 0, 0, false, false);
    }

    // Western Regional Perimeter Expressway (matches engine.highwayCars at gx = -1.55 / -2.15, gy = -2..50)
    const hwDeck = pal.std('#334155', 0.82);
    const hwLine = pal.std('#FACC15', 0.55);
    const hwGuard = pal.std('#CBD5E1', 0.7);
    addPart(this.surroundingGroup, UNIT_BOX, hwDeck, -1.85, 0.04, mid, 1.35, 0.08, MAX_GRID_SIZE + 14, 0, 0, 0, false, true);
    addPart(this.surroundingGroup, UNIT_BOX, hwLine, -1.85, 0.086, mid, 0.06, 0.01, MAX_GRID_SIZE + 14, 0, 0, 0, false, false);
    addPart(this.surroundingGroup, UNIT_BOX, hwGuard, -2.52, 0.1, mid, 0.06, 0.12, MAX_GRID_SIZE + 14, 0, 0, 0, true, false);
    addPart(this.surroundingGroup, UNIT_BOX, hwGuard, -1.18, 0.1, mid, 0.06, 0.12, MAX_GRID_SIZE + 14, 0, 0, 0, true, false);
  }

  syncTerrain(eng) {
    // Build lightweight hash of unlock state + mapId + terrain
    let unlockBits = `${eng.mapId || 'sunny_bay'}:`;
    for (const sec of LAND_SECTORS) {
      unlockBits += eng.isSectorUnlocked(sec.sx, sec.sy) ? '1' : '0';
    }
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
        if (!tile.building) {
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

    // 1) Land tile plinths (0.55 deep so shorelines reveal crisp earthen/sandy banks above water!)
    if (landTiles.length > 0) {
      const landGeo = new BoxGeometry(1.004, 0.55, 1.004);
      const landMat = new MeshStandardMaterial({ roughness: 0.9, metalness: 0.02 });
      const inst = new InstancedMesh(landGeo, landMat, landTiles.length);
      inst.receiveShadow = true;

      for (let i = 0; i < landTiles.length; i++) {
        const tile = landTiles[i];
        const isHill = tile.terrain === 'hill';
        const topY = isHill ? ELEV_Y.HILL : ELEV_Y.GROUND;
        _dummy.position.set(tile.x, topY - 0.275, tile.y);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        inst.setMatrixAt(i, _dummy.matrix);

        const checker = ((tile.x + tile.y) & 1) === 0;
        if (!tile.unlocked) {
          _col.set(isHill ? '#467B35' : checker ? '#528A38' : '#4D8335');
        } else if (isHill) {
          _col.set(checker ? '#65A343' : '#5E9C3E');
        } else {
          // Sandy coastline tint if adjacent to water
          const nearWater = eng.isAdjacentToWater(tile.x, tile.y);
          _col.set(nearWater ? (checker ? '#86B856' : '#7FB050') : checker ? '#76B546' : '#6EAD40');
        }
        inst.setColorAt(i, _col);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      this.terrainGroup.add(inst);
    }

    // 2) Soft organic hill contours (only subtle varied grass mounds on vacant/outer hills, avoiding flat polka-dot discs)
    const moundTiles = hillTiles.filter((t) => !t.building && ((t.x * 13 + t.y * 29) % 3 !== 0));
    if (moundTiles.length > 0) {
      const hillGeo = new ConeGeometry(0.68, 0.24, 6);
      const hillMat = this.pal.std('#528B37', 0.92);
      const hInst = new InstancedMesh(hillGeo, hillMat, moundTiles.length);
      hInst.receiveShadow = true;
      for (let i = 0; i < moundTiles.length; i++) {
        const t = moundTiles[i];
        const sc = 0.85 + ((t.x * 7 + t.y * 11) % 4) * 0.14;
        _dummy.position.set(t.x, ELEV_Y.HILL + 0.05 * sc, t.y);
        _dummy.scale.set(sc, sc * 0.65, sc);
        _dummy.rotation.set(0, (t.x * 0.9 + t.y * 1.3), 0);
        _dummy.updateMatrix();
        hInst.setMatrixAt(i, _dummy.matrix);
      }
      hInst.instanceMatrix.needsUpdate = true;
      this.terrainGroup.add(hInst);
    }

    // 3) Instanced forest trees (trunks + layered crowns — just 3 draw calls for hundreds of trees!)
    if (treePlacements.length > 0) {
      const trunkInst = new InstancedMesh(UNIT_CYL, this.pal.std('#78472A', 0.9), treePlacements.length);
      const crownInst = new InstancedMesh(UNIT_CONE, new MeshStandardMaterial({ roughness: 0.85, metalness: 0.02 }), treePlacements.length);
      const crownTopInst = new InstancedMesh(UNIT_CONE, new MeshStandardMaterial({ roughness: 0.85, metalness: 0.02 }), treePlacements.length);
      crownInst.castShadow = true;
      crownTopInst.castShadow = true;

      for (let i = 0; i < treePlacements.length; i++) {
        const tp = treePlacements[i];
        const sc = tp.scale;
        _dummy.rotation.set(0, i * 0.7, 0);

        _dummy.position.set(tp.x, tp.y + 0.11 * sc, tp.z);
        _dummy.scale.set(0.08 * sc, 0.22 * sc, 0.08 * sc);
        _dummy.updateMatrix();
        trunkInst.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(tp.x, tp.y + 0.34 * sc, tp.z);
        _dummy.scale.set(0.36 * sc, 0.4 * sc, 0.36 * sc);
        _dummy.updateMatrix();
        crownInst.setMatrixAt(i, _dummy.matrix);
        _col.set(tp.gold ? '#D97706' : '#166534');
        crownInst.setColorAt(i, _col);

        _dummy.position.set(tp.x, tp.y + 0.54 * sc, tp.z);
        _dummy.scale.set(0.25 * sc, 0.3 * sc, 0.25 * sc);
        _dummy.updateMatrix();
        crownTopInst.setMatrixAt(i, _dummy.matrix);
        _col.set(tp.gold ? '#F59E0B' : '#15803D');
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
    this.crossingGates = [];
    this.tunnelMeshes = [];

    const pal = this.pal;
    const asphalt = pal.std('#334155', 0.84);
    const hwAsphalt = pal.std('#1E293B', 0.8);
    const sidewalk = pal.std('#CBD5E1', 0.86);
    const concrete = pal.std('#94A3B8', 0.8);
    const dashYellow = pal.std('#FACC15', 0.55);
    const dashWhite = pal.std('#F8FAFC', 0.6);
    const medianGreen = pal.std('#22C55E', 0.85);
    const ballast = pal.std('#78716C', 0.92);
    const sleeperMat = pal.std('#57534E', 0.88);
    const railSteel = pal.std('#E2E8F0', 0.3, 0.82);
    const metroGirder = pal.std('#E2E8F0', 0.62, 0.15);
    const metroAccent = pal.std('#06B6D4', 0.38, 0.3);
    const bridgeBlue = pal.std('#2563EB', 0.45, 0.45);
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

    // Collect static network boxes & cylinders by material into InstancedMeshes (~16 draw calls instead of ~1,500!)
    const boxBatches = new Map();
    const cylBatches = new Map();
    const pushBox = (mat, wx, wy, wz, sx, sy, sz, ry = 0, cast = false, receive = true) => {
      let arr = boxBatches.get(mat);
      if (!arr) {
        arr = { cast: false, receive: false, items: [] };
        boxBatches.set(mat, arr);
      }
      if (cast) arr.cast = true;
      if (receive) arr.receive = true;
      arr.items.push([wx, wy, wz, sx, sy, sz, ry]);
    };
    const pushCyl = (mat, wx, wy, wz, sx, sy, sz, ry = 0, cast = true, receive = true) => {
      let arr = cylBatches.get(mat);
      if (!arr) {
        arr = { cast: false, receive: false, items: [] };
        cylBatches.set(mat, arr);
      }
      if (cast) arr.cast = true;
      if (receive) arr.receive = true;
      arr.items.push([wx, wy, wz, sx, sy, sz, ry]);
    };

    const addSegmentArms = (tx, tz, mask, y, width, height, mat, cast = false, receive = true) => {
      pushBox(mat, tx, y, tz, width, height, width, 0, cast, receive);
      const armLen = 0.5;
      if (mask & 1) pushBox(mat, tx, y, tz - 0.25, width, height, armLen, 0, cast, receive); // N
      if (mask & 4) pushBox(mat, tx, y, tz + 0.25, width, height, armLen, 0, cast, receive); // S
      if (mask & 2) pushBox(mat, tx + 0.25, y, tz, armLen, height, width, 0, cast, receive); // E
      if (mask & 8) pushBox(mat, tx - 0.25, y, tz, armLen, height, width, 0, cast, receive); // W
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

      const deckW = isHw ? 0.78 : isAve ? 0.7 : 0.58;
      const walkW = isHw ? 0.88 : isAve ? 0.86 : 0.76;

      addSegmentArms(tx, tz, mask, topY - 0.025, walkW, 0.05, isHw || isWater || elev > 0 ? concrete : sidewalk, elev > 0 || isWater, true);
      addSegmentArms(tx, tz, mask, topY + 0.005, deckW, 0.022, isHw ? hwAsphalt : asphalt, false, true);

      const lineMat = isAve ? medianGreen : isHw ? dashYellow : dashWhite;
      const lineW = isAve ? 0.1 : 0.04;
      if (mask & 1) pushBox(lineMat, tx, topY + 0.02, tz - 0.32, lineW, 0.012, 0.34, 0, false, false);
      if (mask & 4) pushBox(lineMat, tx, topY + 0.02, tz + 0.32, lineW, 0.012, 0.34, 0, false, false);
      if (mask & 2) pushBox(lineMat, tx + 0.32, topY + 0.02, tz, 0.34, 0.012, lineW, 0, false, false);
      if (mask & 8) pushBox(lineMat, tx - 0.32, topY + 0.02, tz, 0.34, 0.012, lineW, 0, false, false);

      if (isAve && elev === 0 && !isWater && (mask === 5 || mask === 10)) {
        pushCyl(medianGreen, tx, topY + 0.12, tz, 0.12, 0.18, 0.12, 0, true, false);
      }

      if (elev > 0 || isWater) {
        const baseY = isWater ? -0.48 : getTileSurfaceY(tile);
        const pierH = Math.max(0.15, topY - 0.04 - baseY);
        pushCyl(concrete, tx, baseY + pierH * 0.5, tz, 0.2, pierH, 0.2, 0, true, true);
        if (elev > 0) {
          pushBox(concrete, tx, topY - 0.09, tz, 0.72, 0.08, 0.22, mask === 10 ? Math.PI / 2 : 0, true, false);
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
        addSegmentArms(tx, tz, mask, topY - 0.04, 0.56, 0.09, metroGirder, true, true);
        if (isMetro) addSegmentArms(tx, tz, mask, topY - 0.085, 0.6, 0.025, metroAccent, false, false);
        const baseY = isWater ? -0.48 : getTileSurfaceY(tile);
        const pierH = Math.max(0.18, topY - 0.08 - baseY);
        pushCyl(concrete, tx, baseY + pierH * 0.5, tz, 0.18, pierH, 0.18, 0, true, true);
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
      if (tile.trackOverlay) {
        drawTrackTile(tile, tile.trackOverlay, true);
      }
    }

    // Flush batched boxes & cylinders into ultra-lean InstancedMeshes
    const flushBatch = (geo, map) => {
      for (const [mat, batch] of map.entries()) {
        if (!batch.items.length) continue;
        const inst = new InstancedMesh(geo, mat, batch.items.length);
        inst.castShadow = batch.cast;
        inst.receiveShadow = batch.receive;
        for (let i = 0; i < batch.items.length; i++) {
          const [wx, wy, wz, sx, sy, sz, ry] = batch.items[i];
          _dummy.position.set(wx, wy, wz);
          _dummy.rotation.set(0, ry, 0);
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
    for (const tile of eng.grid) {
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
        if (tile.trackOverlay || (b && (FACILITY_MAP[b.id]?.isTrack || FACILITY_MAP[b.id]?.isTransitStation))) colHex = '#06B6D4';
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
        (tile.trackOverlay && (tile.trackOverlay.elevation || 0) > 0) ||
        (tile.building && (tile.building.elevation || 0) > 0);
      const liftY = hasElevTrack ? ELEV_Y.TRACK_ELEV + 0.07 : getTileSurfaceY(tile) + 0.1;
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
    const sel = !game.visitingShowcase && !pp && !pr ? game.selectedTile : null;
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
                  (tileHere.trackOverlay && FACILITY_MAP[tileHere.trackOverlay.id]?.trackType === pDef.trackType))));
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

      // 2) Pending building blueprint ghost + coverage radius ring
      if (pp) {
        const def = FACILITY_MAP[pp.facilityId];
        if (def) {
          const check = game.checkBlueprintPlacement(pp.x, pp.y, def.id);
          const col = check.ok ? '#4ADE80' : '#EF4444';
          const tile = eng.tileAt(pp.x, pp.y);
          const by = tile ? Math.max(0, getTileSurfaceY(tile)) : 0;

          const boxMat = new MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28, depthWrite: false });
          addPart(this.previewGroup, UNIT_BOX, boxMat, pp.x, by + 0.5, pp.y, 0.96, 1.0, 0.96, 0, 0, 0, false, false);

          const ghost = createBuildingMesh({ id: def.id, level: 1, cleanTech: false }, this.pal, pp.x, pp.y);
          ghost.position.set(pp.x, by + 0.01, pp.y);
          this.previewGroup.add(ghost);

          if (def.radius) {
            const rGeo = new RingGeometry(Math.max(0.2, def.radius - 0.08), def.radius + 0.08, 40);
            rGeo.rotateX(-Math.PI / 2);
            const rMat = new MeshBasicMaterial({ color: check.ok ? def.color : '#EF4444', transparent: true, opacity: 0.75, side: DoubleSide });
            const ring = new Mesh(rGeo, rMat);
            ring.position.set(pp.x, by + 0.08, pp.y);
            this.previewGroup.add(ring);
          }
        }
      }

      // 3) Selected tile highlight ring + coverage ring + bobbing pointer
      if (sel) {
        const st = eng.tileAt(sel.x, sel.y);
        if (st && st.building) {
          const def = FACILITY_MAP[st.building.id];
          const by = Math.max(0, getTileSurfaceY(st));
          const styleCol = (BUILDING_STYLES[st.building.id] && BUILDING_STYLES[st.building.id].theme) || '#38BDF8';
          const selGeo = new RingGeometry(0.46, 0.56, 4);
          selGeo.rotateX(-Math.PI / 2);
          selGeo.rotateY(Math.PI / 4);
          const selMesh = new Mesh(selGeo, new MeshBasicMaterial({ color: '#FACC15', side: DoubleSide }));
          selMesh.position.set(sel.x, by + 0.09, sel.y);
          this.previewGroup.add(selMesh);

          if (def?.radius) {
            const rGeo = new RingGeometry(Math.max(0.2, def.radius - 0.06), def.radius + 0.06, 40);
            rGeo.rotateX(-Math.PI / 2);
            const ring = new Mesh(
              rGeo,
              new MeshBasicMaterial({ color: def.color || styleCol, transparent: true, opacity: 0.72, side: DoubleSide })
            );
            ring.position.set(sel.x, by + 0.08, sel.y);
            this.previewGroup.add(ring);
          }

          // Floating 3D diamond beacon above selected tile
          const ptr = addPart(
            this.previewGroup,
            UNIT_CONE,
            new MeshBasicMaterial({ color: styleCol }),
            sel.x,
            by + 1.8,
            sel.y,
            0.24,
            0.34,
            0.24,
            0,
            Math.PI,
            0,
            false,
            false
          );
          ptr.userData.bobBaseY = by + 1.8;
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
    // Shimmer ocean/river water smoothly with day/night cycle
    if (this.waterMat) {
      const dayCol = new Color('#0EA5E9');
      const nightCol = new Color('#0C2D48');
      this.waterMat.color.copy(dayCol).lerp(nightCol, night);
      this.waterMesh.position.y = ELEV_Y.WATER + Math.sin(time * 1.6) * 0.014;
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
  }
}
