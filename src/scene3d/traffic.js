// Live 3D sculpted instanced vehicles (5 distinct archetypes), articulated 3-car trains/metros,
// anatomically proportioned animated pedestrians, & coastal seagulls
import {
  Group,
  InstancedMesh,
  Object3D,
  Color,
  BoxGeometry,
  MeshStandardMaterial,
  MeshBasicMaterial,
} from 'three';
import { FACILITY_MAP } from '../config.js';
import { getTrackOverlays } from '../engine.js';
import { getRoadSurfaceY, getTrackSurfaceY, getTileSurfaceY, ELEV_Y } from './terrain-network.js';
import { MaterialPalette } from './primitives.js';
import { TrainConsistPool3D } from './train-models.js';
import { getVehicleGeometryPacks, getHumanGeometryPack } from './vehicle-models.js';

const MAX_CARS_PER_KIND = {
  sedan: 140,
  suv: 90,
  taxi: 60,
  bus: 60,
  truck: 70,
};
const MAX_WALKERS = 160;
const MAX_BIRDS = 24;

const _dummy = new Object3D();
const _col = new Color();

function dirYaw(dx, dy) {
  const x = Number.isFinite(dx) ? dx : 0;
  const y = Number.isFinite(dy) ? dy : 0;
  return Math.abs(x) > 1e-4 || Math.abs(y) > 1e-4 ? Math.atan2(x, y) : 0;
}

function sampleTrainPose(tr, sOff) {
  const s = tr.t + sOff;
  const px = Number.isFinite(tr.prevX) ? tr.prevX : tr.fromX;
  const py = Number.isFinite(tr.prevY) ? tr.prevY : tr.fromY;
  const nx = Number.isFinite(tr.nextX) ? tr.nextX : tr.toX;
  const ny = Number.isFinite(tr.nextY) ? tr.nextY : tr.toY;

  if (s < 0) {
    const u = Math.max(0, 1 + s);
    return {
      x: px + (tr.fromX - px) * u,
      y: py + (tr.fromY - py) * u,
      dx: tr.fromX - px || tr.toX - tr.fromX,
      dy: tr.fromY - py || tr.toY - tr.fromY,
    };
  }
  if (s > 1) {
    const u = Math.min(1, s - 1);
    return {
      x: tr.toX + (nx - tr.toX) * u,
      y: tr.toY + (ny - tr.toY) * u,
      dx: nx - tr.toX || tr.toX - tr.fromX,
      dy: ny - tr.toY || tr.toY - tr.fromY,
    };
  }
  return {
    x: tr.fromX + (tr.toX - tr.fromX) * s,
    y: tr.fromY + (tr.toY - tr.fromY) * s,
    dx: tr.toX - tr.fromX,
    dy: tr.toY - tr.fromY,
  };
}

export class TrafficLayer3D {
  constructor(pal = null) {
    this.root = new Group();
    this._ownsPal = !pal;
    this.pal = pal || new MaterialPalette();
    this._ownedDisposables = [];

    // Shared realistic automotive materials (clear-coated paint, tinted sky-reflecting glass, rubber tires, alloy rims, lamps)
    this._vehPaintMat = new MeshStandardMaterial({ roughness: 0.24, metalness: 0.34 });
    this._vehAccentMat = new MeshStandardMaterial({ roughness: 0.38, metalness: 0.16 });
    this._vehGlassMat = new MeshStandardMaterial({ color: '#132A42', roughness: 0.08, metalness: 0.62 });
    const busGlassTex = this.pal.tex.get('busGlass');
    this._busGlassMat = new MeshStandardMaterial({
      color: '#FFFFFF',
      map: busGlassTex || null,
      emissive: '#FFEFA8',
      emissiveMap: busGlassTex || null,
      emissiveIntensity: 0.08,
      roughness: 0.1,
      metalness: 0.45,
    });
    this._vehTrimMat = new MeshStandardMaterial({ color: '#1A222E', roughness: 0.84, metalness: 0.14 });
    this._vehChromeMat = new MeshStandardMaterial({ color: '#DCE6F2', roughness: 0.18, metalness: 0.82 });
    this._vehHeadMat = new MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: '#FEF08A',
      emissiveIntensity: 0.18,
      roughness: 0.12,
      metalness: 0.15,
    });
    this._vehTailMat = new MeshStandardMaterial({
      color: '#B91C1C',
      emissive: '#FF2A1F',
      emissiveIntensity: 0.18,
      roughness: 0.2,
      metalness: 0.12,
    });
    this._vehBrakeMat = new MeshBasicMaterial({ color: '#FF3B2F' });

    this._ownedDisposables.push(
      this._vehPaintMat,
      this._vehAccentMat,
      this._vehGlassMat,
      this._busGlassMat,
      this._vehTrimMat,
      this._vehChromeMat,
      this._vehHeadMat,
      this._vehTailMat,
      this._vehBrakeMat
    );

    // Build 5 sculpted vehicle archetype InstancedMesh fleets
    const packs = getVehicleGeometryPacks();
    this.fleets = {};
    for (const kind of ['sedan', 'suv', 'taxi', 'bus', 'truck']) {
      const cap = MAX_CARS_PER_KIND[kind];
      const p = packs[kind];
      const mk = (geo, mat, cast = false) => {
        const m = new InstancedMesh(geo, mat, cap);
        m.castShadow = cast;
        m.receiveShadow = false;
        m.count = 0;
        this.root.add(m);
        return m;
      };
      this.fleets[kind] = {
        cap,
        count: 0,
        brakeCount: 0,
        paint: mk(p.paint, this._vehPaintMat, true),
        accent: mk(p.accent, this._vehAccentMat, kind === 'truck' || kind === 'bus'),
        glass: mk(p.glass, kind === 'bus' ? this._busGlassMat : this._vehGlassMat, false),
        trim: mk(p.trim, this._vehTrimMat, false),
        chrome: mk(p.chrome, this._vehChromeMat, false),
        head: mk(p.head, this._vehHeadMat, false),
        tail: mk(p.tail, this._vehTailMat, false),
        brake: mk(p.tail, this._vehBrakeMat, false),
      };
    }

    // Sculpted 3-car articulated High-Speed Express & Elevated Skytrain Metro trains
    this.trainPool = new TrainConsistPool3D(this.pal);
    this.root.add(this.trainPool.root);

    // Articulated 3D Humans (shadow, swinging trouser legs + shoes, sculpted torso, swinging sleeved arms + skin hands, head + sculpted hair, accessories)
    const hp = getHumanGeometryPack();
    const mkHuman = (geo, mat, cap, cast = false) => {
      const m = new InstancedMesh(geo, mat, cap);
      m.castShadow = cast;
      m.count = 0;
      this.root.add(m);
      return m;
    };
    this._hShadowMat = new MeshBasicMaterial({ color: '#0F172A', transparent: true, opacity: 0.28, depthWrite: false });
    this._hShirtMat = new MeshStandardMaterial({ roughness: 0.72, metalness: 0.04 });
    this._hPantsMat = new MeshStandardMaterial({ roughness: 0.84, metalness: 0.02 });
    this._hShoeMat = new MeshStandardMaterial({ color: '#18202C', roughness: 0.82, metalness: 0.08 });
    this._hSkinMat = new MeshStandardMaterial({ roughness: 0.7, metalness: 0.02 });
    this._hHairMat = new MeshStandardMaterial({ roughness: 0.86, metalness: 0.04 });
    this._hPackMat = new MeshStandardMaterial({ roughness: 0.7, metalness: 0.08 });
    this._hUmbCapMat = new MeshStandardMaterial({ roughness: 0.45, metalness: 0.06 });
    this._hUmbPoleMat = new MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.55 });
    this._ownedDisposables.push(
      this._hShadowMat,
      this._hShirtMat,
      this._hPantsMat,
      this._hShoeMat,
      this._hSkinMat,
      this._hHairMat,
      this._hPackMat,
      this._hUmbCapMat,
      this._hUmbPoleMat
    );

    this.walkerShadow = mkHuman(hp.shadow, this._hShadowMat, MAX_WALKERS, false);
    this.walkerTorso = mkHuman(hp.torso, this._hShirtMat, MAX_WALKERS, true);
    this.walkerLeg = mkHuman(hp.leg, this._hPantsMat, MAX_WALKERS * 2, true);
    this.walkerShoe = mkHuman(hp.shoe, this._hShoeMat, MAX_WALKERS * 2, false);
    this.walkerArm = mkHuman(hp.arm, this._hShirtMat, MAX_WALKERS * 2, false);
    this.walkerForearm = mkHuman(hp.forearm, this._hSkinMat, MAX_WALKERS * 2, false);
    this.walkerHead = mkHuman(hp.head, this._hSkinMat, MAX_WALKERS, true);
    this.walkerHair = mkHuman(hp.hair, this._hHairMat, MAX_WALKERS, false);
    this.walkerPack = mkHuman(hp.pack, this._hPackMat, MAX_WALKERS, false);
    this.walkerUmbCap = mkHuman(hp.umbCap, this._hUmbCapMat, MAX_WALKERS, true);
    this.walkerUmbPole = mkHuman(hp.umbPole, this._hUmbPoleMat, MAX_WALKERS, false);

    // Coastal seagulls
    this._birdGeo = new BoxGeometry(1, 1, 1);
    this._birdMat = new MeshBasicMaterial({ color: '#F8FAFC' });
    this._ownedDisposables.push(this._birdGeo, this._birdMat);
    this.birds = new InstancedMesh(this._birdGeo, this._birdMat, MAX_BIRDS);
    this.birds.count = 0;
    this.root.add(this.birds);
  }

  update(eng, vfx, night, bpMode, time) {
    this._updateCars(eng, night);
    this._updateTrains(eng, night, bpMode);
    this._updateWalkers(eng, time);
    this._updateBirds(vfx, night, time);
  }

  _updateCars(eng, night) {
    // Dynamic headlight, taillight & bus cabin window glow from day -> dusk -> night
    this._vehHeadMat.emissiveIntensity = 0.16 + night * 1.45;
    this._vehTailMat.emissiveIntensity = 0.18 + night * 1.1;
    this._busGlassMat.emissiveIntensity = 0.08 + night * 0.68;

    for (const f of Object.values(this.fleets)) {
      f.count = 0;
      f.brakeCount = 0;
    }

    const pushVehicle = (x, y, z, dx, dy, spec) => {
      let kind = spec.kind;
      if (spec.isBus) kind = 'bus';
      if (!this.fleets[kind]) kind = 'sedan';
      const fleet = this.fleets[kind];
      if (fleet.count >= fleet.cap) return;

      const idx = fleet.count;
      const yaw = dirYaw(dx, dy);
      _dummy.rotation.order = 'YXZ';
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();

      fleet.paint.setMatrixAt(idx, _dummy.matrix);
      _col.set(kind === 'taxi' ? '#FACC15' : spec.color || '#EF4444');
      fleet.paint.setColorAt(idx, _col);

      fleet.accent.setMatrixAt(idx, _dummy.matrix);
      const accHex =
        kind === 'truck'
          ? spec.secondaryColor || '#F8FAFC'
          : kind === 'bus'
            ? spec.roofColor || '#F8FAFC'
            : kind === 'taxi'
              ? '#1E293B'
              : spec.roofColor || '#E2E8F0';
      _col.set(accHex);
      fleet.accent.setColorAt(idx, _col);

      fleet.glass.setMatrixAt(idx, _dummy.matrix);
      fleet.trim.setMatrixAt(idx, _dummy.matrix);
      fleet.chrome.setMatrixAt(idx, _dummy.matrix);
      fleet.head.setMatrixAt(idx, _dummy.matrix);
      fleet.tail.setMatrixAt(idx, _dummy.matrix);

      if (spec.braking && fleet.brakeCount < fleet.cap) {
        // Offset brake overlay 0.002 behind rear face so vivid scarlet brake glow pops cleanly without z-fighting
        const fx = Math.sin(yaw);
        const fz = Math.cos(yaw);
        _dummy.position.set(x - fx * 0.002, y, z - fz * 0.002);
        _dummy.updateMatrix();
        fleet.brake.setMatrixAt(fleet.brakeCount, _dummy.matrix);
        fleet.brakeCount += 1;
      }

      fleet.count = idx + 1;
    };

    for (const c of eng.cars || []) {
      const rx = Number.isFinite(c.renderX) ? c.renderX : c.x;
      const ry = Number.isFinite(c.renderY) ? c.renderY : c.y;
      const fromTile = Number.isFinite(c.fromX) ? eng.tileAt(c.fromX, c.fromY) : eng.tileAt(Math.round(c.x), Math.round(c.y));
      const toTile = Number.isFinite(c.toX) ? eng.tileAt(c.toX, c.toY) : fromTile;
      const y0 = getRoadSurfaceY(fromTile);
      const y1 = getRoadSurfaceY(toTile);
      const tClamped = Math.max(0, Math.min(1, c.t || 0));
      let surfY;
      if (y1 > y0 + 0.05) {
        const u = Math.min(1, tClamped / 0.5);
        surfY = y0 + (y1 - y0) * u;
      } else if (y0 > y1 + 0.05) {
        const u = Math.max(0, (tClamped - 0.5) / 0.5);
        surfY = y0 + (y1 - y0) * u;
      } else {
        surfY = y0 + (y1 - y0) * tClamped;
      }
      pushVehicle(rx, surfY, ry, c.visDx ?? c.dx, c.visDy ?? c.dy, c);
    }

    // Perimeter regional expressway traffic (gx = -1.55 / -2.15)
    for (const hw of eng.highwayCars || []) {
      const gx = hw.lane > 0 ? -1.55 : -2.15;
      pushVehicle(gx, 0.085, hw.pos, 0, hw.dir, hw);
    }

    for (const f of Object.values(this.fleets)) {
      f.paint.count = f.count;
      f.accent.count = f.count;
      f.glass.count = f.count;
      f.trim.count = f.count;
      f.chrome.count = f.count;
      f.head.count = f.count;
      f.tail.count = f.count;
      f.brake.count = f.brakeCount;

      f.paint.instanceMatrix.needsUpdate = true;
      f.accent.instanceMatrix.needsUpdate = true;
      f.glass.instanceMatrix.needsUpdate = true;
      f.trim.instanceMatrix.needsUpdate = true;
      f.chrome.instanceMatrix.needsUpdate = true;
      f.head.instanceMatrix.needsUpdate = true;
      f.tail.instanceMatrix.needsUpdate = true;
      f.brake.instanceMatrix.needsUpdate = true;
      if (f.paint.instanceColor) f.paint.instanceColor.needsUpdate = true;
      if (f.accent.instanceColor) f.accent.instanceColor.needsUpdate = true;
    }
  }

  _updateTrains(eng, night, bpMode) {
    const showUnderground = bpMode === 'underground' || bpMode === 'transit';
    this.trainPool.beginFrame();

    const getRailTopY = (tr, pose, fallbackElev) => {
      const gx = Math.round(pose.x);
      const gy = Math.round(pose.y);
      const tile = eng.tileAt(gx, gy);
      const elev = eng._getTrackElevation ? eng._getTrackElevation(gx, gy, tr.trackType) : fallbackElev;
      if (elev < 0) return ELEV_Y.UNDERGROUND + 0.09;
      if (elev > 0) {
        const matchingTrack =
          getTrackOverlays(tile).find((o) => FACILITY_MAP[o.id]?.trackType === tr.trackType) ||
          (tile?.building && FACILITY_MAP[tile.building.id]?.trackType === tr.trackType ? tile.building : null);
        return (matchingTrack ? getTrackSurfaceY(tile, matchingTrack) : ELEV_Y.TRACK_ELEV) + 0.032;
      }
      if (tile) {
        return (tile.terrain === 'water' ? ELEV_Y.BRIDGE + 0.02 : getTileSurfaceY(tile) + 0.045) + 0.032;
      }
      return ELEV_Y.GROUND + 0.077;
    };

    const pushTrainList = (list, isMetroList) => {
      for (const tr of list || []) {
        const elev = eng._getTrackElevation(Math.round(tr.x), Math.round(tr.y), tr.trackType);
        if (elev < 0 && !showUnderground) continue;

        const kind = isMetroList || tr.livery === 'subway' ? 'metro' : 'express';
        const consist = this.trainPool.acquire(kind);

        const pLead = sampleTrainPose(tr, 0.41);
        const pMid = sampleTrainPose(tr, 0.0);
        const pTail = sampleTrainPose(tr, -0.41);
        const pG1 = sampleTrainPose(tr, 0.205);
        const pG2 = sampleTrainPose(tr, -0.205);

        const yLead = getRailTopY(tr, pLead, elev);
        const yMid = getRailTopY(tr, pMid, elev);
        const yTail = getRailTopY(tr, pTail, elev);

        const yawLead = dirYaw(pLead.dx, pLead.dy);
        const yawMid = dirYaw(pMid.dx, pMid.dy);
        const yawTail = dirYaw(pTail.dx, pTail.dy);
        const yawG1 = dirYaw(pG1.dx, pG1.dy);
        const yawG2 = dirYaw(pG2.dx, pG2.dy);

        consist.lead.position.set(pLead.x, yLead, pLead.y);
        consist.lead.rotation.set(0, yawLead, 0);

        consist.mid.position.set(pMid.x, yMid, pMid.y);
        consist.mid.rotation.set(0, yawMid, 0);

        consist.tail.position.set(pTail.x, yTail, pTail.y);
        consist.tail.rotation.set(0, yawTail + Math.PI, 0);

        consist.g1.position.set(pG1.x, (yLead + yMid) * 0.5, pG1.y);
        consist.g1.rotation.set(0, yawG1, 0);

        consist.g2.position.set(pG2.x, (yMid + yTail) * 0.5, pG2.y);
        consist.g2.rotation.set(0, yawG2, 0);
      }
    };

    pushTrainList(eng.trains, false);
    pushTrainList(eng.metros, true);
    this.trainPool.endFrame();
  }

  _updateWalkers(eng, time = 0) {
    let idx = 0;
    let limbIdx = 0;
    let packIdx = 0;
    let umbIdx = 0;

    _dummy.rotation.order = 'YXZ';

    for (const w of eng.walkers || []) {
      if (idx >= MAX_WALKERS) break;
      const tile = eng.tileAt(Math.round(w.x), Math.round(w.y));
      let surfY = tile ? getTileSurfaceY(tile) + 0.032 : 0.032;
      if (w.mode === 'road' && Number.isFinite(w.fromX) && Number.isFinite(w.toX)) {
        const fromT = eng.tileAt(w.fromX, w.fromY);
        const toT = eng.tileAt(w.toX, w.toY);
        const y0 = getRoadSurfaceY(fromT);
        const y1 = getRoadSurfaceY(toT);
        const tc = Math.max(0, Math.min(1, w.t || 0));
        if (y1 > y0 + 0.05) surfY = y0 + (y1 - y0) * Math.min(1, tc / 0.5) + 0.004;
        else if (y0 > y1 + 0.05) surfY = y0 + (y1 - y0) * Math.max(0, (tc - 0.5) / 0.5) + 0.004;
        else surfY = y0 + (y1 - y0) * tc + 0.004;
      }

      const sc = (w.heightScale || 1) * 1.06;
      const yaw = dirYaw(w.dx, w.dy);
      const waiting = !!w.waiting;
      const stride = w.stride || 0;
      const swing = waiting ? 0 : Math.sin(stride) * 0.56;
      const bob = waiting ? Math.sin(time * 2.6 + idx) * 0.002 : Math.abs(Math.sin(stride)) * 0.012 * sc;
      const twist = waiting ? 0 : Math.sin(stride) * 0.08;

      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      // Right-hand side vector (local +X in world space when yaw rotates local +Z to (fx, fz))
      const rx = fz;
      const rz = -fx;

      // 1) Soft ground contact shadow disc anchoring pedestrian to sidewalk
      _dummy.position.set(w.x, surfY + 0.003, w.y);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(0.082 * sc, 1, 0.082 * sc);
      _dummy.updateMatrix();
      this.walkerShadow.setMatrixAt(idx, _dummy.matrix);

      // 2) Left & Right swinging legs + shoes (hip pivot at y = 0.088*sc)
      const hipY = surfY + 0.086 * sc + bob;
      const legLen = 0.086 * sc;
      const legRad = 0.02 * sc;
      const hipOff = 0.014 * sc;
      for (let side = 0; side < 2; side++) {
        const sgn = side === 0 ? -1 : 1;
        const lSwing = sgn === -1 ? swing : -swing;
        _dummy.position.set(w.x + rx * sgn * hipOff, hipY, w.y + rz * sgn * hipOff);
        _dummy.rotation.set(lSwing, yaw, 0);
        _dummy.scale.set(legRad, legLen, legRad);
        _dummy.updateMatrix();
        this.walkerLeg.setMatrixAt(limbIdx, _dummy.matrix);
        _col.set(w.pantsColor || '#1E293B');
        this.walkerLeg.setColorAt(limbIdx, _col);
        this.walkerShoe.setMatrixAt(limbIdx, _dummy.matrix);

        // 3) Left & Right swinging sleeved arms + skin-tone forearms/hands (shoulder pivot at y = 0.148*sc)
        const shOff = 0.032 * sc;
        const shY = surfY + 0.148 * sc + bob;
        const hasUmb = w.accessory === 'umbrella' && sgn === 1;
        const aSwing = hasUmb ? 0.92 : sgn === -1 ? -swing * 0.85 : swing * 0.85;
        _dummy.position.set(w.x + rx * sgn * shOff, shY, w.y + rz * sgn * shOff);
        _dummy.rotation.set(aSwing, yaw + twist, sgn * 0.08);
        _dummy.scale.set(0.0155 * sc, 0.072 * sc, 0.0155 * sc);
        _dummy.updateMatrix();
        this.walkerArm.setMatrixAt(limbIdx, _dummy.matrix);
        _col.set(w.color || '#38BDF8');
        this.walkerArm.setColorAt(limbIdx, _col);

        this.walkerForearm.setMatrixAt(limbIdx, _dummy.matrix);
        _col.set(w.skinTone || '#F5D0B5');
        this.walkerForearm.setColorAt(limbIdx, _col);

        limbIdx += 1;
      }

      // 4) Sculpted upper torso (shirt / jacket)
      _dummy.position.set(w.x, surfY + 0.122 * sc + bob, w.y);
      _dummy.rotation.set(waiting ? 0 : 0.05, yaw + twist, 0);
      _dummy.scale.set(0.054 * sc, 0.074 * sc, 0.044 * sc);
      _dummy.updateMatrix();
      this.walkerTorso.setMatrixAt(idx, _dummy.matrix);
      _col.set(w.color || '#38BDF8');
      this.walkerTorso.setColorAt(idx, _col);

      // 5) Head + neck & sculpted hair cap
      const headY = surfY + 0.184 * sc + bob;
      _dummy.position.set(w.x, headY, w.y);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(0.046 * sc, 0.046 * sc, 0.046 * sc);
      _dummy.updateMatrix();
      this.walkerHead.setMatrixAt(idx, _dummy.matrix);
      _col.set(w.skinTone || '#F5D0B5');
      this.walkerHead.setColorAt(idx, _col);

      this.walkerHair.setMatrixAt(idx, _dummy.matrix);
      _col.set(w.hairColor || '#1E293B');
      this.walkerHair.setColorAt(idx, _col);

      // 6) Carried 3D accessories (backpack, handbag/tote, or colorful umbrella!)
      if (w.accessory === 'backpack' && packIdx < MAX_WALKERS) {
        _dummy.position.set(w.x - fx * 0.025 * sc, surfY + 0.126 * sc + bob, w.y - fz * 0.025 * sc);
        _dummy.rotation.set(0.08, yaw + twist, 0);
        _dummy.scale.set(0.038 * sc, 0.05 * sc, 0.022 * sc);
        _dummy.updateMatrix();
        this.walkerPack.setMatrixAt(packIdx, _dummy.matrix);
        _col.set(idx % 2 === 0 ? '#334155' : '#92400E');
        this.walkerPack.setColorAt(packIdx, _col);
        packIdx += 1;
      } else if (w.accessory === 'bag' && packIdx < MAX_WALKERS) {
        _dummy.position.set(
          w.x + rx * 0.038 * sc + fx * Math.sin(stride) * 0.014 * sc,
          surfY + 0.072 * sc + bob,
          w.y + rz * 0.038 * sc + fz * Math.sin(stride) * 0.014 * sc
        );
        _dummy.rotation.set(0, yaw, 0);
        _dummy.scale.set(0.018 * sc, 0.034 * sc, 0.034 * sc);
        _dummy.updateMatrix();
        this.walkerPack.setMatrixAt(packIdx, _dummy.matrix);
        _col.set(idx % 3 === 0 ? '#B45309' : '#475569');
        this.walkerPack.setColorAt(packIdx, _col);
        packIdx += 1;
      } else if (w.accessory === 'umbrella' && umbIdx < MAX_WALKERS) {
        const ux = w.x + rx * 0.028 * sc + fx * 0.024 * sc;
        const uz = w.y + rz * 0.028 * sc + fz * 0.024 * sc;
        const uy = surfY + 0.242 * sc + bob;
        _dummy.position.set(ux, uy, uz);
        _dummy.rotation.set(-0.08, yaw, 0.06);
        _dummy.scale.set(0.145 * sc, 0.145 * sc, 0.145 * sc);
        _dummy.updateMatrix();
        this.walkerUmbCap.setMatrixAt(umbIdx, _dummy.matrix);
        _col.set(w.umbrellaColor || '#EC4899');
        this.walkerUmbCap.setColorAt(umbIdx, _col);
        this.walkerUmbPole.setMatrixAt(umbIdx, _dummy.matrix);
        umbIdx += 1;
      }

      idx += 1;
    }

    this.walkerShadow.count = idx;
    this.walkerTorso.count = idx;
    this.walkerLeg.count = limbIdx;
    this.walkerShoe.count = limbIdx;
    this.walkerArm.count = limbIdx;
    this.walkerForearm.count = limbIdx;
    this.walkerHead.count = idx;
    this.walkerHair.count = idx;
    this.walkerPack.count = packIdx;
    this.walkerUmbCap.count = umbIdx;
    this.walkerUmbPole.count = umbIdx;

    for (const m of [
      this.walkerShadow,
      this.walkerTorso,
      this.walkerLeg,
      this.walkerShoe,
      this.walkerArm,
      this.walkerForearm,
      this.walkerHead,
      this.walkerHair,
      this.walkerPack,
      this.walkerUmbCap,
      this.walkerUmbPole,
    ]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  _updateBirds(vfx, night, time) {
    if (night >= 0.5 || !vfx || !vfx.birds) {
      this.birds.count = 0;
      return;
    }
    let idx = 0;
    for (const b of vfx.birds) {
      if (idx >= MAX_BIRDS) break;
      const ang = (b.phase || 0) + time * (b.speed || 0.35);
      const bx = 34 + Math.cos(ang) * (8 + (idx % 5) * 2.6);
      const bz = 34 + Math.sin(ang * 0.85) * (8 + (idx % 4) * 2.4);
      const by = 4.2 + Math.sin(time * 2 + idx) * 0.35;
      _dummy.rotation.order = 'XYZ';
      _dummy.position.set(bx, by, bz);
      _dummy.rotation.set(0, -ang, Math.sin(time * 8 + idx) * 0.25);
      _dummy.scale.set(0.32, 0.03, 0.12);
      _dummy.updateMatrix();
      this.birds.setMatrixAt(idx, _dummy.matrix);
      idx += 1;
    }
    this.birds.count = idx;
    this.birds.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.trainPool?.dispose();
    if (this._ownsPal) this.pal?.dispose();
    for (const f of Object.values(this.fleets)) {
      for (const m of [f.paint, f.accent, f.glass, f.trim, f.chrome, f.head, f.tail, f.brake]) {
        m.dispose();
      }
    }
    for (const m of [
      this.walkerShadow,
      this.walkerTorso,
      this.walkerLeg,
      this.walkerShoe,
      this.walkerArm,
      this.walkerForearm,
      this.walkerHead,
      this.walkerHair,
      this.walkerPack,
      this.walkerUmbCap,
      this.walkerUmbPole,
      this.birds,
    ]) {
      m.dispose();
    }
    for (const d of this._ownedDisposables) {
      d?.dispose?.();
    }
    this._ownedDisposables = [];
  }
}
