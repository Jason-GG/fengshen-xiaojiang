// Sculpted true-3D vehicle archetypes (sedan, taxi, suv, bus, truck) & articulated 3D human limb geometries
// Designed for InstancedMesh rendering at silky 60 FPS across H5 WebGL & WeChat Mini Game
import {
  ExtrudeGeometry,
  Shape,
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  ConeGeometry,
  CircleGeometry,
  Matrix4,
  Vector3,
  Quaternion,
  Euler,
} from 'three';
import { mergeBucketGeometries } from './primitives.js';

const _box = new BoxGeometry(1, 1, 1);
const _cyl10 = new CylinderGeometry(0.5, 0.5, 1, 10);
const _cyl8 = new CylinderGeometry(0.5, 0.5, 1, 8);
const _sph10 = new SphereGeometry(0.5, 10, 8);
const _cone10 = new ConeGeometry(0.5, 1, 10);

const _p = new Vector3();
const _s = new Vector3();
const _q = new Quaternion();
const _e = new Euler();

function composeMat(x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  _p.set(x, y, z);
  _e.set(rx, ry, rz, 'XYZ');
  _q.setFromEuler(_e);
  _s.set(sx, sy, sz);
  return new Matrix4().compose(_p, _q, _s);
}

class GeoParts {
  constructor() {
    this.entries = [];
  }
  add(geo, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    this.entries.push({ geo, mat4: composeMat(x, y, z, sx, sy, sz, rx, ry, rz) });
    return this;
  }
  box(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    return this.add(_box, x, y, z, sx, sy, sz, rx, ry, rz);
  }
  cyl(x, y, z, r, h, rx = 0, ry = 0, rz = 0, seg10 = true) {
    return this.add(seg10 ? _cyl10 : _cyl8, x, y, z, r * 2, h, r * 2, rx, ry, rz);
  }
  sph(x, y, z, sx, sy = sx, sz = sx) {
    return this.add(_sph10, x, y, z, sx, sy, sz);
  }
  build() {
    if (!this.entries.length) return null;
    return mergeBucketGeometries(this.entries);
  }
}

// Helper: extrude a 2D side silhouette (shape X -> +Z forward, shape Y -> +Y up) across vehicle width (X)
function extrudeProfile(pts, width, bevel = 0.006) {
  const sh = new Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    sh.lineTo(pts[i][0], pts[i][1]);
  }
  sh.closePath();
  const g = new ExtrudeGeometry(sh, {
    depth: Math.max(0.01, width - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 6,
  });
  g.translate(0, 0, -(width - bevel * 2) * 0.5);
  g.rotateY(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

function addWheelPair(trim, chrome, z, halfTrack, radius, treadW) {
  // Axle rod
  trim.cyl(0, radius, z, radius * 0.22, halfTrack * 2, 0, 0, Math.PI / 2, false);
  for (const side of [-1, 1]) {
    // Rubber tire seated at y = 0 .. 2*radius
    trim.cyl(side * halfTrack, radius, z, radius, treadW, 0, 0, Math.PI / 2, true);
    // Gleaming metallic alloy wheel rim + center hub boss
    chrome.cyl(side * halfTrack, radius, z, radius * 0.58, treadW + 0.004, 0, 0, Math.PI / 2, true);
    trim.cyl(side * halfTrack, radius, z, radius * 0.19, treadW + 0.007, 0, 0, Math.PI / 2, false);
  }
}

function buildSedanPack(isTaxi = false) {
  const paint = new GeoParts();
  const accent = new GeoParts();
  const glass = new GeoParts();
  const trim = new GeoParts();
  const chrome = new GeoParts();
  const head = new GeoParts();
  const tail = new GeoParts();

  // Sculpted 3-box sedan profile (len ~0.256, wid ~0.124, h ~0.098)
  const bodyGeo = extrudeProfile(
    [
      [-0.126, 0.022],
      [0.126, 0.022],
      [0.13, 0.044],
      [0.116, 0.056],
      [0.056, 0.06],
      [0.024, 0.098],
      [-0.048, 0.098],
      [-0.086, 0.062],
      [-0.124, 0.058],
      [-0.13, 0.042],
    ],
    0.12,
    0.006
  );
  paint.add(bodyGeo);
  // Sculpted side mirrors
  for (const s of [-1, 1]) {
    paint.box(s * 0.067, 0.063, 0.036, 0.014, 0.011, 0.016);
  }

  // Glossy raked windshield, rear glass & flush side windows
  const glassGeo = extrudeProfile(
    [
      [-0.079, 0.062],
      [0.054, 0.062],
      [0.023, 0.094],
      [-0.045, 0.094],
    ],
    0.125,
    0.002
  );
  glass.add(glassGeo);
  // Crisp painted roof crown & slim central B-pillar framing the windows cleanly
  paint.box(0, 0.098, -0.012, 0.104, 0.008, 0.072);
  trim.box(0, 0.078, -0.006, 0.127, 0.031, 0.012);

  // Underbody pan, front/rear matte bumpers & wheel arches
  trim.box(0, 0.019, 0, 0.104, 0.016, 0.21);
  trim.box(0, 0.025, 0.129, 0.116, 0.018, 0.014);
  trim.box(0, 0.026, -0.129, 0.116, 0.018, 0.014);
  addWheelPair(trim, chrome, 0.074, 0.058, 0.023, 0.016);
  addWheelPair(trim, chrome, -0.074, 0.058, 0.023, 0.016);

  // Front silver radiator grille & rear license trim
  chrome.box(0, 0.038, 0.131, 0.052, 0.015, 0.008);
  chrome.box(0, 0.044, -0.131, 0.038, 0.012, 0.006);

  // Accent: subtle roof trim (sedan) OR iconic black checkered side belt + roof TAXI sign!
  if (isTaxi) {
    accent.box(0, 0.047, 0, 0.127, 0.012, 0.165);
    trim.box(0, 0.102, -0.004, 0.05, 0.007, 0.024);
    head.box(0, 0.111, -0.004, 0.044, 0.015, 0.018);
  } else {
    accent.box(0, 0.099, -0.012, 0.088, 0.007, 0.064);
  }

  // Twin headlights & twin ruby taillights
  for (const s of [-1, 1]) {
    head.box(s * 0.042, 0.044, 0.13, 0.024, 0.013, 0.01);
    tail.box(s * 0.042, 0.047, -0.13, 0.026, 0.013, 0.01);
  }

  return {
    paint: paint.build(),
    accent: accent.build(),
    glass: glass.build(),
    trim: trim.build(),
    chrome: chrome.build(),
    head: head.build(),
    tail: tail.build(),
  };
}

function buildSuvPack() {
  const paint = new GeoParts();
  const accent = new GeoParts();
  const glass = new GeoParts();
  const trim = new GeoParts();
  const chrome = new GeoParts();
  const head = new GeoParts();
  const tail = new GeoParts();

  // Muscular 2-box SUV profile (len ~0.278, wid ~0.132, h ~0.122)
  const bodyGeo = extrudeProfile(
    [
      [-0.136, 0.028],
      [0.136, 0.028],
      [0.14, 0.058],
      [0.128, 0.07],
      [0.064, 0.072],
      [0.036, 0.118],
      [-0.108, 0.118],
      [-0.136, 0.074],
      [-0.139, 0.048],
    ],
    0.128,
    0.006
  );
  paint.add(bodyGeo);
  for (const s of [-1, 1]) {
    paint.box(s * 0.073, 0.076, 0.046, 0.015, 0.013, 0.017);
  }

  // Panoramic SUV greenhouse glass + B & C pillars
  const glassGeo = extrudeProfile(
    [
      [-0.126, 0.074],
      [0.061, 0.074],
      [0.035, 0.113],
      [-0.105, 0.113],
    ],
    0.133,
    0.002
  );
  glass.add(glassGeo);
  paint.box(0, 0.118, -0.036, 0.114, 0.009, 0.14);
  trim.box(0, 0.094, -0.01, 0.135, 0.038, 0.013);
  trim.box(0, 0.094, -0.078, 0.135, 0.038, 0.014);

  // Off-road underbody, bumpers, step boards, roof rack rails & chunkier tires
  trim.box(0, 0.024, 0, 0.118, 0.018, 0.23);
  trim.box(0, 0.032, 0.141, 0.128, 0.022, 0.016);
  trim.box(0, 0.032, -0.14, 0.128, 0.022, 0.016);
  addWheelPair(trim, chrome, 0.082, 0.063, 0.026, 0.018);
  addWheelPair(trim, chrome, -0.082, 0.063, 0.026, 0.018);

  // Silver roof rails, front grille & skid plate
  for (const s of [-1, 1]) {
    chrome.box(s * 0.048, 0.126, -0.038, 0.009, 0.009, 0.128);
  }
  chrome.box(0, 0.048, 0.142, 0.062, 0.02, 0.008);
  accent.box(0, 0.028, 0.143, 0.056, 0.012, 0.008);
  accent.box(0, 0.028, -0.142, 0.056, 0.012, 0.008);

  for (const s of [-1, 1]) {
    head.box(s * 0.046, 0.056, 0.141, 0.024, 0.015, 0.01);
    tail.box(s * 0.048, 0.062, -0.139, 0.022, 0.02, 0.01);
  }

  return {
    paint: paint.build(),
    accent: accent.build(),
    glass: glass.build(),
    trim: trim.build(),
    chrome: chrome.build(),
    head: head.build(),
    tail: tail.build(),
  };
}

function buildBusPack() {
  const paint = new GeoParts();
  const accent = new GeoParts();
  const glass = new GeoParts();
  const trim = new GeoParts();
  const chrome = new GeoParts();
  const head = new GeoParts();
  const tail = new GeoParts();

  // Sleek rounded-front modern city transit bus (len ~0.436, wid ~0.146, h ~0.176)
  const lowerGeo = extrudeProfile(
    [
      [-0.214, 0.028],
      [0.212, 0.028],
      [0.22, 0.058],
      [0.216, 0.094],
      [-0.214, 0.094],
    ],
    0.144,
    0.005
  );
  paint.add(lowerGeo);

  // Upper pearl-white/roof fascia shell + side livery accent band + twin rooftop AC pods
  const upperGeo = extrudeProfile(
    [
      [-0.214, 0.092],
      [0.216, 0.092],
      [0.205, 0.166],
      [0.184, 0.174],
      [-0.204, 0.174],
      [-0.214, 0.162],
    ],
    0.144,
    0.005
  );
  accent.add(upperGeo);
  // Crisp lower-to-mid painted stripe & rooftop AC fairings
  paint.box(0, 0.168, -0.006, 0.146, 0.014, 0.39);
  accent.box(0, 0.184, 0.075, 0.104, 0.018, 0.115);
  accent.box(0, 0.184, -0.085, 0.104, 0.018, 0.115);

  // Wide wrap-around panoramic side windows & tall front bus windshield
  const sideWin = new GeoParts();
  sideWin.box(0, 0.128, 0.008, 0.148, 0.054, 0.382);
  // Sloped front panoramic windshield
  sideWin.box(0, 0.128, 0.212, 0.132, 0.064, 0.018, -0.14, 0, 0);
  // Merge into glassGeo
  glass.entries.push(...sideWin.entries);

  // Crisp vertical black window mullions & bus entry door frames
  for (const wz of [-0.14, -0.065, 0.01, 0.085, 0.16]) {
    trim.box(0, 0.128, wz, 0.15, 0.056, 0.009);
  }
  // Extended front transit mirrors
  for (const s of [-1, 1]) {
    trim.box(s * 0.082, 0.126, 0.205, 0.012, 0.026, 0.016);
  }

  // Chassis skirt, bumpers & 4 chunky bus tires with gleaming silver hubs
  trim.box(0, 0.024, 0, 0.132, 0.018, 0.38);
  trim.box(0, 0.036, 0.221, 0.142, 0.02, 0.014);
  trim.box(0, 0.036, -0.217, 0.142, 0.02, 0.014);
  addWheelPair(trim, chrome, 0.132, 0.069, 0.028, 0.02);
  addWheelPair(trim, chrome, -0.128, 0.069, 0.028, 0.02);

  // Chrome front grille strip
  chrome.box(0, 0.056, 0.22, 0.078, 0.014, 0.008);

  // Twin headlights + glowing front LED route destination display bar + dual rear brake lights
  head.box(0, 0.162, 0.208, 0.095, 0.015, 0.012, -0.14, 0, 0);
  for (const s of [-1, 1]) {
    head.box(s * 0.052, 0.052, 0.221, 0.024, 0.014, 0.01);
    tail.box(s * 0.052, 0.062, -0.217, 0.022, 0.022, 0.01);
    tail.box(s * 0.054, 0.164, -0.214, 0.016, 0.01, 0.01);
  }

  return {
    paint: paint.build(),
    accent: accent.build(),
    glass: glass.build(),
    trim: trim.build(),
    chrome: chrome.build(),
    head: head.build(),
    tail: tail.build(),
  };
}

function buildTruckPack() {
  const paint = new GeoParts();
  const accent = new GeoParts();
  const glass = new GeoParts();
  const trim = new GeoParts();
  const chrome = new GeoParts();
  const head = new GeoParts();
  const tail = new GeoParts();

  // 1) Forward cab-over commercial truck cab (z = +0.094 .. +0.196)
  const cabGeo = extrudeProfile(
    [
      [0.094, 0.032],
      [0.192, 0.032],
      [0.198, 0.074],
      [0.184, 0.132],
      [0.168, 0.142],
      [0.094, 0.142],
    ],
    0.132,
    0.005
  );
  paint.add(cabGeo);
  // Aerodynamic roof wind-deflector fairing sloping smoothly up toward cargo box
  paint.add(
    extrudeProfile(
      [
        [0.094, 0.14],
        [0.162, 0.14],
        [0.094, 0.172],
      ],
      0.124,
      0.003
    )
  );
  // Wide cab mirrors
  for (const s of [-1, 1]) {
    trim.box(s * 0.078, 0.104, 0.176, 0.012, 0.026, 0.014);
  }

  // Cab front sloped windshield & side door windows
  glass.box(0, 0.108, 0.19, 0.118, 0.044, 0.016, -0.22, 0, 0);
  glass.box(0, 0.108, 0.145, 0.136, 0.04, 0.068);

  // 2) Separated corrugated box cargo container (z = -0.196 .. +0.078)
  accent.box(0, 0.114, -0.059, 0.144, 0.132, 0.274);
  // Metallic corner frame rails & side reinforcement ribs on cargo box
  chrome.box(0, 0.18, -0.059, 0.148, 0.009, 0.278);
  chrome.box(0, 0.049, -0.059, 0.148, 0.01, 0.278);
  for (const rz of [-0.15, -0.085, -0.02, 0.045]) {
    chrome.box(0, 0.114, rz, 0.147, 0.126, 0.007);
  }
  // Rear cargo door center seam & silver locking bars
  trim.box(0, 0.114, -0.197, 0.006, 0.124, 0.006);
  chrome.box(-0.024, 0.114, -0.198, 0.006, 0.116, 0.006);
  chrome.box(0.024, 0.114, -0.198, 0.006, 0.116, 0.006);

  // 3) Dark steel chassis rail, side fuel tanks, bumpers & 6 realistic truck tires with silver hubs!
  trim.box(0, 0.036, 0.0, 0.092, 0.022, 0.365);
  trim.cyl(0.054, 0.034, 0.04, 0.015, 0.068, Math.PI / 2, 0, 0, false);
  trim.cyl(-0.054, 0.034, 0.04, 0.015, 0.068, Math.PI / 2, 0, 0, false);
  trim.box(0, 0.036, 0.198, 0.136, 0.022, 0.016);
  trim.box(0, 0.032, -0.196, 0.138, 0.016, 0.014);
  addWheelPair(trim, chrome, 0.142, 0.066, 0.028, 0.02);
  addWheelPair(trim, chrome, -0.072, 0.066, 0.028, 0.022);
  addWheelPair(trim, chrome, -0.14, 0.066, 0.028, 0.022);

  // Front chrome radiator grille
  chrome.box(0, 0.062, 0.198, 0.084, 0.028, 0.008);

  // Dual bumper headlights + twin rear cargo brake lamps
  for (const s of [-1, 1]) {
    head.box(s * 0.05, 0.05, 0.199, 0.022, 0.014, 0.01);
    tail.box(s * 0.052, 0.052, -0.198, 0.024, 0.014, 0.01);
  }

  return {
    paint: paint.build(),
    accent: accent.build(),
    glass: glass.build(),
    trim: trim.build(),
    chrome: chrome.build(),
    head: head.build(),
    tail: tail.build(),
  };
}

let _cachedVehicles = null;
export function getVehicleGeometryPacks() {
  if (_cachedVehicles) return _cachedVehicles;
  _cachedVehicles = {
    sedan: buildSedanPack(false),
    taxi: buildSedanPack(true),
    suv: buildSuvPack(),
    bus: buildBusPack(),
    truck: buildTruckPack(),
  };
  return _cachedVehicles;
}

// ==================== Articulated 3D Human Limb & Accessory Geometries ====================
// Pivot convention: legs pivot at hip (0,0,0) downward to -1; arms pivot at shoulder (0,0,0) downward to -1
let _cachedHuman = null;
export function getHumanGeometryPack() {
  if (_cachedHuman) return _cachedHuman;

  // Sculpted anatomical torso (wider shoulders, tapered waist, subtle hip pelvis, centered at y=0, height ~1)
  const torso = new GeoParts()
    .box(0, 0.14, 0, 1.0, 0.54, 0.56)
    .box(0, -0.26, 0, 0.84, 0.34, 0.52)
    .sph(-0.46, 0.3, 0, 0.34, 0.32, 0.44)
    .sph(0.46, 0.3, 0, 0.34, 0.32, 0.44)
    .build();

  // Hip-pivoted trouser leg (y: 0 down to -0.84)
  const leg = new GeoParts()
    .add(new CylinderGeometry(0.46, 0.36, 0.84, 8), 0, -0.42, 0, 1, 1, 1)
    .build();

  // Hip-pivoted shoe seated right at bottom of the same swinging leg (y: -0.84 .. -1.0, toe protruding +Z)
  const shoe = new GeoParts()
    .box(0, -0.92, 0.24, 0.84, 0.17, 1.38)
    .build();

  // Shoulder-pivoted sleeved upper arm (y: 0 down to -0.54)
  const arm = new GeoParts()
    .add(new CylinderGeometry(0.46, 0.38, 0.54, 8), 0, -0.27, 0, 1, 1, 1)
    .build();

  // Shoulder-pivoted skin-tone forearm + hand extending cleanly from sleeve (y: -0.52 .. -1.0)
  const forearm = new GeoParts()
    .add(new CylinderGeometry(0.36, 0.3, 0.42, 8), 0, -0.73, 0, 1, 1, 1)
    .sph(0, -0.95, 0.04, 0.72, 0.72, 0.72)
    .build();

  // Smooth head + slim neck (center y = 0)
  const head = new GeoParts()
    .sph(0, 0.04, 0, 1.0, 1.04, 0.98)
    .cyl(0, -0.54, 0, 0.26, 0.36, 0, 0, 0, false)
    .build();

  // Sculpted hair cap sitting naturally over top & back of head (unmistakable human read from overhead!)
  const hair = new GeoParts()
    .sph(0, 0.2, -0.06, 1.06, 0.82, 1.06)
    .sph(0, -0.04, -0.28, 0.94, 0.72, 0.64)
    .build();

  // Rounded backpack / handbag
  const pack = new GeoParts()
    .box(0, 0, 0, 1.0, 1.0, 1.0)
    .box(0, -0.18, -0.25, 0.82, 0.46, 0.56)
    .build();

  // Domed umbrella canopy + pole
  const umbCap = new GeoParts()
    .add(_cone10, 0, 0.14, 0, 1.0, 0.34)
    .build();
  const umbPole = new GeoParts()
    .cyl(0, -0.35, 0, 0.045, 0.95, 0, 0, 0, false)
    .build();

  // Soft ground contact shadow disc
  const shadow = new CircleGeometry(0.5, 10);
  shadow.rotateX(-Math.PI / 2);

  _cachedHuman = { torso, leg, shoe, arm, forearm, head, hair, pack, umbCap, umbPole, shadow };
  return _cachedHuman;
}
