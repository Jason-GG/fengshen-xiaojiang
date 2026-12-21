// Live 3D instanced vehicles, articulated 3-car trains/metros, pedestrians & coastal seagulls
import {
  Group,
  InstancedMesh,
  Object3D,
  Color,
  BoxGeometry,
  SphereGeometry,
  MeshStandardMaterial,
  MeshBasicMaterial,
} from 'three';
import { FACILITY_MAP } from '../config.js';
import { getTrackOverlays } from '../engine.js';
import { getRoadSurfaceY, getTrackSurfaceY, getTileSurfaceY, ELEV_Y } from './terrain-network.js';
import { MaterialPalette } from './primitives.js';
import { TrainConsistPool3D } from './train-models.js';

const MAX_CARS = 260;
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
    const box = new BoxGeometry(1, 1, 1);
    const sph = new SphereGeometry(0.5, 8, 6);

    // Vehicles (dark chassis skirt + painted body + upper cabin + glossy tinted glass + night headlights)
    this.carSkirt = new InstancedMesh(box, new MeshStandardMaterial({ color: '#1E293B', roughness: 0.82, metalness: 0.15 }), MAX_CARS);
    this.carSkirt.count = 0;

    this.carBody = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.36, metalness: 0.28 }), MAX_CARS);
    this.carBody.castShadow = true;
    this.carBody.count = 0;

    this.carCabin = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.28, metalness: 0.32 }), MAX_CARS);
    this.carCabin.castShadow = true;
    this.carCabin.count = 0;

    this.carGlass = new InstancedMesh(
      box,
      new MeshStandardMaterial({ color: '#17304A', roughness: 0.12, metalness: 0.52 }),
      MAX_CARS
    );
    this.carGlass.count = 0;

    this.carLights = new InstancedMesh(box, new MeshBasicMaterial({ color: '#FEF08A' }), MAX_CARS);
    this.carLights.count = 0;

    this.carBrakeLights = new InstancedMesh(box, new MeshBasicMaterial({ color: '#FF2D20' }), MAX_CARS);
    this.carBrakeLights.count = 0;

    // Sculpted 3-car articulated High-Speed Express & Elevated Skytrain Metro trains
    this.trainPool = new TrainConsistPool3D(this.pal);

    // Pedestrians (body + head)
    this.walkerBody = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.8 }), MAX_WALKERS);
    this.walkerBody.castShadow = true;
    this.walkerBody.count = 0;

    this.walkerHead = new InstancedMesh(sph, new MeshStandardMaterial({ roughness: 0.78 }), MAX_WALKERS);
    this.walkerHead.count = 0;

    // Coastal seagulls
    this.birds = new InstancedMesh(box, new MeshBasicMaterial({ color: '#F8FAFC' }), MAX_BIRDS);
    this.birds.count = 0;

    this.root.add(
      this.carSkirt,
      this.carBody,
      this.carCabin,
      this.carGlass,
      this.carLights,
      this.carBrakeLights,
      this.trainPool.root,
      this.walkerBody,
      this.walkerHead,
      this.birds
    );
  }

  update(eng, vfx, night, bpMode, time) {
    this._updateCars(eng, night);
    this._updateTrains(eng, night, bpMode);
    this._updateWalkers(eng);
    this._updateBirds(vfx, night, time);
  }

  _updateCars(eng, night) {
    let idx = 0;
    let lightIdx = 0;
    let brakeIdx = 0;
    const showLights = night > 0.24;

    const pushVehicle = (x, y, z, dx, dy, spec) => {
      if (idx >= MAX_CARS) return;
      const yaw = dirYaw(dx, dy);
      const isBus = spec.kind === 'bus' || spec.isBus;
      const isTruck = spec.kind === 'truck';
      const isSuv = spec.kind === 'suv';
      const len = isBus ? 0.38 : isTruck ? 0.34 : isSuv ? 0.24 : 0.21;
      const wid = isBus ? 0.13 : isTruck ? 0.13 : 0.11;
      const bh = isBus ? 0.12 : isTruck ? 0.1 : 0.065;

      // Dark tire/wheel-well underbody skirt
      _dummy.position.set(x, y + 0.014, z);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(wid * 0.94, 0.024, len * 0.88);
      _dummy.updateMatrix();
      this.carSkirt.setMatrixAt(idx, _dummy.matrix);

      // Chassis body
      _dummy.position.set(x, y + bh * 0.5 + 0.022, z);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(wid, bh, len);
      _dummy.updateMatrix();
      this.carBody.setMatrixAt(idx, _dummy.matrix);
      _col.set(spec.color || '#EF4444');
      this.carBody.setColorAt(idx, _col);

      // Cabin / cargo top
      const cabLen = isBus ? len * 0.92 : isTruck ? len * 0.64 : len * 0.56;
      const cabH = isBus ? 0.048 : isTruck ? 0.095 : 0.052;
      const cabOffZ = isTruck ? -len * 0.14 : -len * 0.04;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      _dummy.position.set(x + fx * cabOffZ, y + bh + cabH * 0.45 + 0.018, z + fz * cabOffZ);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(wid * 0.88, cabH, cabLen);
      _dummy.updateMatrix();
      this.carCabin.setMatrixAt(idx, _dummy.matrix);
      _col.set(isTruck ? spec.secondaryColor || '#F8FAFC' : spec.roofColor || '#E2E8F0');
      this.carCabin.setColorAt(idx, _col);

      // Glossy tinted wrap-around windshield & side windows
      const glassLen = isBus ? len * 0.86 : isTruck ? len * 0.24 : cabLen * 0.84;
      const glassOffZ = isTruck ? len * 0.3 : cabOffZ + (isBus ? 0 : 0.008);
      const glassY = isTruck ? y + bh * 0.72 + 0.024 : y + bh + cabH * 0.4 + 0.018;
      const glassH = isBus ? cabH * 0.78 : isTruck ? bh * 0.46 : cabH * 0.68;
      _dummy.position.set(x + fx * glassOffZ, glassY, z + fz * glassOffZ);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(wid * 0.92, glassH, glassLen);
      _dummy.updateMatrix();
      this.carGlass.setMatrixAt(idx, _dummy.matrix);

      if (showLights && lightIdx < MAX_CARS) {
        _dummy.position.set(x + fx * (len * 0.52), y + bh * 0.55 + 0.018, z + fz * (len * 0.52));
        _dummy.rotation.set(0, yaw, 0);
        _dummy.scale.set(wid * 0.78, 0.024, 0.02);
        _dummy.updateMatrix();
        this.carLights.setMatrixAt(lightIdx, _dummy.matrix);
        lightIdx += 1;
      }
      if ((spec.braking || showLights) && brakeIdx < MAX_CARS) {
        const br = !!spec.braking;
        _dummy.position.set(x - fx * (len * 0.52), y + bh * 0.52 + 0.018, z - fz * (len * 0.52));
        _dummy.rotation.set(0, yaw, 0);
        _dummy.scale.set(wid * (br ? 0.86 : 0.68), br ? 0.028 : 0.02, 0.022);
        _dummy.updateMatrix();
        this.carBrakeLights.setMatrixAt(brakeIdx, _dummy.matrix);
        brakeIdx += 1;
      }
      idx += 1;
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
        // Ascending a bank approach ramp: climbs from land center (t=0) to bridge deck at tile edge (t=0.5), then flat on bridge!
        const u = Math.min(1, tClamped / 0.5);
        surfY = y0 + (y1 - y0) * u;
      } else if (y0 > y1 + 0.05) {
        // Descending from bridge onto land: stays flat on bridge until tile edge (t=0.5), then descends sloped ramp!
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

    this.carSkirt.count = idx;
    this.carBody.count = idx;
    this.carCabin.count = idx;
    this.carGlass.count = idx;
    this.carLights.count = lightIdx;
    this.carBrakeLights.count = brakeIdx;
    this.carSkirt.instanceMatrix.needsUpdate = true;
    this.carBody.instanceMatrix.needsUpdate = true;
    this.carCabin.instanceMatrix.needsUpdate = true;
    this.carGlass.instanceMatrix.needsUpdate = true;
    this.carLights.instanceMatrix.needsUpdate = true;
    this.carBrakeLights.instanceMatrix.needsUpdate = true;
    if (this.carBody.instanceColor) this.carBody.instanceColor.needsUpdate = true;
    if (this.carCabin.instanceColor) this.carCabin.instanceColor.needsUpdate = true;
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
        // Track rail crown is at topY + 0.034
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

        // Pose each car cleanly along the spline: lead (+0.41), mid (0.0), tail (-0.41)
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

        // Tail car uses mirrored aerodynamic nose facing backward (+PI yaw)
        consist.tail.position.set(pTail.x, yTail, pTail.y);
        consist.tail.rotation.set(0, yawTail + Math.PI, 0);

        // Dark accordion rubber gangway bellows connecting cars seamlessly around bends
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

  _updateWalkers(eng) {
    let idx = 0;
    for (const w of eng.walkers || []) {
      if (idx >= MAX_WALKERS) break;
      const tile = eng.tileAt(Math.round(w.x), Math.round(w.y));
      const surfY = tile ? getTileSurfaceY(tile) + 0.035 : 0.035;
      const bob = Math.abs(Math.sin(w.stride || 0)) * 0.025;
      const sc = w.heightScale || 1;
      const yaw = dirYaw(w.dx, w.dy);

      _dummy.position.set(w.x, surfY + 0.065 * sc + bob, w.y);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(0.055 * sc, 0.11 * sc, 0.045 * sc);
      _dummy.updateMatrix();
      this.walkerBody.setMatrixAt(idx, _dummy.matrix);
      _col.set(w.color || '#38BDF8');
      this.walkerBody.setColorAt(idx, _col);

      _dummy.position.set(w.x, surfY + 0.145 * sc + bob, w.y);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(0.052 * sc, 0.052 * sc, 0.052 * sc);
      _dummy.updateMatrix();
      this.walkerHead.setMatrixAt(idx, _dummy.matrix);
      _col.set(w.skinTone || '#FDE68A');
      this.walkerHead.setColorAt(idx, _col);
      idx += 1;
    }

    this.walkerBody.count = idx;
    this.walkerHead.count = idx;
    this.walkerBody.instanceMatrix.needsUpdate = true;
    this.walkerHead.instanceMatrix.needsUpdate = true;
    if (this.walkerBody.instanceColor) this.walkerBody.instanceColor.needsUpdate = true;
    if (this.walkerHead.instanceColor) this.walkerHead.instanceColor.needsUpdate = true;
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
    for (const m of [
      this.carSkirt,
      this.carBody,
      this.carCabin,
      this.carGlass,
      this.carLights,
      this.carBrakeLights,
      this.walkerBody,
      this.walkerHead,
      this.birds,
    ]) {
      m.geometry.dispose();
      m.material.dispose();
      m.dispose();
    }
  }
}
