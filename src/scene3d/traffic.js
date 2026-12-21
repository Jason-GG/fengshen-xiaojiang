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

const MAX_CARS = 260;
const MAX_TRAIN_CARS = 180;
const MAX_WALKERS = 160;
const MAX_BIRDS = 24;

const _dummy = new Object3D();
const _col = new Color();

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
  constructor() {
    this.root = new Group();
    const box = new BoxGeometry(1, 1, 1);
    const sph = new SphereGeometry(0.5, 8, 6);

    // Vehicles (lower body + upper cabin + night headlights)
    this.carBody = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.45, metalness: 0.25 }), MAX_CARS);
    this.carBody.castShadow = true;
    this.carBody.count = 0;

    this.carCabin = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.3, metalness: 0.35 }), MAX_CARS);
    this.carCabin.castShadow = true;
    this.carCabin.count = 0;

    this.carLights = new InstancedMesh(box, new MeshBasicMaterial({ color: '#FEF08A' }), MAX_CARS);
    this.carLights.count = 0;

    // Articulated rail & metro trains (coach body + roof stripe)
    this.trainBody = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.38, metalness: 0.3 }), MAX_TRAIN_CARS);
    this.trainBody.castShadow = true;
    this.trainBody.count = 0;

    this.trainStripe = new InstancedMesh(
      box,
      new MeshStandardMaterial({ roughness: 0.25, metalness: 0.35, emissive: '#BAE6FD', emissiveIntensity: 0.25 }),
      MAX_TRAIN_CARS
    );
    this.trainStripe.count = 0;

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
      this.carBody,
      this.carCabin,
      this.carLights,
      this.trainBody,
      this.trainStripe,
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
    const showLights = night > 0.24;

    const pushVehicle = (x, y, z, dx, dy, spec) => {
      if (idx >= MAX_CARS) return;
      const yaw = Math.atan2(dx || 0, dy || 1);
      const isBus = spec.kind === 'bus' || spec.isBus;
      const isTruck = spec.kind === 'truck';
      const isSuv = spec.kind === 'suv';
      const len = isBus ? 0.38 : isTruck ? 0.34 : isSuv ? 0.24 : 0.21;
      const wid = isBus ? 0.13 : isTruck ? 0.13 : 0.11;
      const bh = isBus ? 0.12 : isTruck ? 0.1 : 0.065;

      // Chassis body
      _dummy.position.set(x, y + bh * 0.5 + 0.015, z);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(wid, bh, len);
      _dummy.updateMatrix();
      this.carBody.setMatrixAt(idx, _dummy.matrix);
      _col.set(spec.color || '#EF4444');
      this.carBody.setColorAt(idx, _col);

      // Cabin / cargo top
      const cabLen = isBus ? len * 0.92 : isTruck ? len * 0.64 : len * 0.56;
      const cabH = isBus ? 0.045 : isTruck ? 0.095 : 0.055;
      const cabOffZ = isTruck ? -len * 0.14 : -len * 0.04;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      _dummy.position.set(x + fx * cabOffZ, y + bh + cabH * 0.45 + 0.01, z + fz * cabOffZ);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(wid * 0.88, cabH, cabLen);
      _dummy.updateMatrix();
      this.carCabin.setMatrixAt(idx, _dummy.matrix);
      _col.set(isTruck ? spec.secondaryColor || '#F8FAFC' : spec.roofColor || '#E2E8F0');
      this.carCabin.setColorAt(idx, _col);

      if (showLights && lightIdx < MAX_CARS) {
        _dummy.position.set(x + fx * (len * 0.52), y + bh * 0.55 + 0.01, z + fz * (len * 0.52));
        _dummy.rotation.set(0, yaw, 0);
        _dummy.scale.set(wid * 0.78, 0.025, 0.02);
        _dummy.updateMatrix();
        this.carLights.setMatrixAt(lightIdx, _dummy.matrix);
        lightIdx += 1;
      }
      idx += 1;
    };

    for (const c of eng.cars || []) {
      const rx = Number.isFinite(c.renderX) ? c.renderX : c.x;
      const ry = Number.isFinite(c.renderY) ? c.renderY : c.y;
      const tile = eng.tileAt(Math.round(c.x), Math.round(c.y));
      const surfY = getRoadSurfaceY(tile);
      pushVehicle(rx, surfY, ry, c.visDx ?? c.dx, c.visDy ?? c.dy, c);
    }

    // Perimeter regional expressway traffic (gx = -1.55 / -2.15)
    for (const hw of eng.highwayCars || []) {
      const gx = hw.lane > 0 ? -1.55 : -2.15;
      pushVehicle(gx, 0.085, hw.pos, 0, hw.dir, hw);
    }

    this.carBody.count = idx;
    this.carCabin.count = idx;
    this.carLights.count = lightIdx;
    this.carBody.instanceMatrix.needsUpdate = true;
    this.carCabin.instanceMatrix.needsUpdate = true;
    this.carLights.instanceMatrix.needsUpdate = true;
    if (this.carBody.instanceColor) this.carBody.instanceColor.needsUpdate = true;
    if (this.carCabin.instanceColor) this.carCabin.instanceColor.needsUpdate = true;
  }

  _updateTrains(eng, night, bpMode) {
    let idx = 0;
    const showUnderground = bpMode === 'underground' || bpMode === 'transit';
    this.trainStripe.material.emissiveIntensity = 0.25 + night * 1.1;

    const pushTrainList = (list, isMetro) => {
      for (const tr of list || []) {
        const elev = eng._getTrackElevation(Math.round(tr.x), Math.round(tr.y), tr.trackType);
        if (elev < 0 && !showUnderground) continue;

        const baseCol = isMetro ? '#F8FAFC' : '#F1F5F9';
        const stripeCol = isMetro ? '#06B6D4' : '#2563EB';
        const carOffsets = [0.36, 0, -0.36];

        for (let ci = 0; ci < carOffsets.length; ci++) {
          if (idx >= MAX_TRAIN_CARS) break;
          const pose = sampleTrainPose(tr, carOffsets[ci]);
          const tile = eng.tileAt(Math.round(pose.x), Math.round(pose.y));
          let surfY = ELEV_Y.GROUND + 0.06;
          if (elev < 0) surfY = ELEV_Y.UNDERGROUND + 0.05;
          else if (elev > 0) {
            const matchingTrack =
              getTrackOverlays(tile).find((o) => FACILITY_MAP[o.id]?.trackType === tr.trackType) ||
              (tile?.building && FACILITY_MAP[tile.building.id]?.trackType === tr.trackType ? tile.building : null);
            surfY = matchingTrack ? getTrackSurfaceY(tile, matchingTrack) + 0.03 : ELEV_Y.TRACK_ELEV + 0.03;
          } else if (tile) {
            surfY = tile.terrain === 'water' ? ELEV_Y.BRIDGE + 0.05 : getTileSurfaceY(tile) + 0.075;
          }

          const yaw = Math.atan2(pose.dx || 0, pose.dy || 1);
          const len = ci === 0 ? 0.34 : 0.32;
          const wid = isMetro ? 0.19 : 0.21;
          const h = isMetro ? 0.16 : 0.18;

          _dummy.position.set(pose.x, surfY + h * 0.5, pose.y);
          _dummy.rotation.set(0, yaw, 0);
          _dummy.scale.set(wid, h, len);
          _dummy.updateMatrix();
          this.trainBody.setMatrixAt(idx, _dummy.matrix);
          _col.set(baseCol);
          this.trainBody.setColorAt(idx, _col);

          _dummy.position.set(pose.x, surfY + h * 0.62, pose.y);
          _dummy.rotation.set(0, yaw, 0);
          _dummy.scale.set(wid + 0.012, h * 0.34, len * 0.94);
          _dummy.updateMatrix();
          this.trainStripe.setMatrixAt(idx, _dummy.matrix);
          _col.set(stripeCol);
          this.trainStripe.setColorAt(idx, _col);
          idx += 1;
        }
      }
    };

    pushTrainList(eng.trains, false);
    pushTrainList(eng.metros, true);

    this.trainBody.count = idx;
    this.trainStripe.count = idx;
    this.trainBody.instanceMatrix.needsUpdate = true;
    this.trainStripe.instanceMatrix.needsUpdate = true;
    if (this.trainBody.instanceColor) this.trainBody.instanceColor.needsUpdate = true;
    if (this.trainStripe.instanceColor) this.trainStripe.instanceColor.needsUpdate = true;
  }

  _updateWalkers(eng) {
    let idx = 0;
    for (const w of eng.walkers || []) {
      if (idx >= MAX_WALKERS) break;
      const tile = eng.tileAt(Math.round(w.x), Math.round(w.y));
      const surfY = tile ? getTileSurfaceY(tile) + 0.035 : 0.035;
      const bob = Math.abs(Math.sin(w.stride || 0)) * 0.025;
      const sc = w.heightScale || 1;
      const yaw = Math.atan2(w.dx || 0, w.dy || 1);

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
    for (const m of [
      this.carBody,
      this.carCabin,
      this.carLights,
      this.trainBody,
      this.trainStripe,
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
