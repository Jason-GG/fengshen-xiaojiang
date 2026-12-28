// Sculpted true-3D articulated train car templates (High-Speed Bullet Express EMU & Urban Elevated Skytrain Metro)
// Uses ExtrudeGeometry streamlined nose profiles, high-contrast procedural side-livery CanvasTextures,
// bogies/wheels, rooftop HVAC & diamond pantographs, glowing headlights/taillights, and inter-car gangways
import { ExtrudeGeometry, Shape, Group } from 'three';
import { MeshBuilder, instantiateTemplate, UNIT_BOX, UNIT_CYL_8 } from './primitives.js';
import { texMat } from './models.js';

const _trainGeoCache = new Map();
function cachedTrainGeo(key, fn) {
  if (_trainGeoCache.has(key)) return _trainGeoCache.get(key);
  const g = fn();
  _trainGeoCache.set(key, g);
  return g;
}

// Streamlined bullet-train lead/tail fuselage extruded along X (width), profile in (Z, Y)
// Rear bulkhead at z = -0.19, aerodynamic nose tip at z = +0.29, base floor y = 0.044, roof y = 0.232
function expressNoseGeo(width = 0.236) {
  return cachedTrainGeo(`expNose:${width.toFixed(3)}`, () => {
    const s = new Shape();
    // Shape X -> world Z (+forward), Shape Y -> world Y (+up)
    s.moveTo(-0.19, 0.044);
    s.lineTo(0.245, 0.044);
    // Lower cowling & nose tip curve
    s.quadraticCurveTo(0.292, 0.052, 0.288, 0.082);
    // Swept aerodynamic hood into windshield
    s.quadraticCurveTo(0.235, 0.132, 0.155, 0.184);
    // Windshield shoulder blending smoothly into roof crown
    s.quadraticCurveTo(0.095, 0.228, 0.025, 0.232);
    s.lineTo(-0.19, 0.232);
    s.closePath();
    const g = new ExtrudeGeometry(s, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 14,
    });
    // ExtrudeGeometry extrudes along +Z from shape (X, Y). Rotate so shape X -> +Z, shape Y -> +Y, depth -> X.
    g.translate(0, 0, -width / 2);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

// Beveled streamlined middle passenger coach body extruded along Z
function coachBodyGeo(width = 0.236, length = 0.37, yBot = 0.044, yTop = 0.232) {
  const key = `coach:${width.toFixed(3)}:${length.toFixed(3)}:${yBot.toFixed(3)}:${yTop.toFixed(3)}`;
  return cachedTrainGeo(key, () => {
    const hw = width * 0.5;
    const ch = 0.024;
    const s = new Shape();
    s.moveTo(-hw + 0.012, yBot);
    s.lineTo(hw - 0.012, yBot);
    s.lineTo(hw, yBot + 0.018);
    s.lineTo(hw, yTop - ch);
    s.quadraticCurveTo(hw, yTop, hw - ch, yTop);
    s.lineTo(-hw + ch, yTop);
    s.quadraticCurveTo(-hw, yTop, -hw, yTop - ch);
    s.lineTo(-hw, yBot + 0.018);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: length, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -length / 2);
    g.computeVertexNormals();
    return g;
  });
}

// Modern urban light-rail / skytrain sloped panoramic cab profile
function metroNoseGeo(width = 0.218) {
  return cachedTrainGeo(`metNose:${width.toFixed(3)}`, () => {
    const s = new Shape();
    s.moveTo(-0.185, 0.042);
    s.lineTo(0.225, 0.042);
    s.quadraticCurveTo(0.252, 0.052, 0.248, 0.088);
    // Crisp sloped panoramic skytrain front cab
    s.lineTo(0.185, 0.205);
    s.quadraticCurveTo(0.165, 0.222, 0.125, 0.222);
    s.lineTo(-0.185, 0.222);
    s.closePath();
    const g = new ExtrudeGeometry(s, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.translate(0, 0, -width / 2);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

// Flush curved dark glass cockpit windshield shell matching expressNoseGeo curve
function expressCanopyGeo(width = 0.214) {
  return cachedTrainGeo(`expCanopy:${width.toFixed(3)}`, () => {
    const s = new Shape();
    // Outer glass profile offset slightly proud of nose curve
    s.moveTo(0.055, 0.236);
    s.quadraticCurveTo(0.115, 0.228, 0.165, 0.188);
    s.quadraticCurveTo(0.205, 0.156, 0.228, 0.132);
    // Inner thickness
    s.lineTo(0.212, 0.118);
    s.quadraticCurveTo(0.185, 0.144, 0.145, 0.174);
    s.quadraticCurveTo(0.102, 0.208, 0.055, 0.216);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, -width / 2);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

// Flush sloped panoramic front cab glass matching metroNoseGeo slope
function metroCanopyGeo(width = 0.198) {
  return cachedTrainGeo(`metCanopy:${width.toFixed(3)}`, () => {
    const s = new Shape();
    s.moveTo(0.174, 0.206);
    s.lineTo(0.244, 0.106);
    s.lineTo(0.226, 0.098);
    s.lineTo(0.16, 0.194);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: width, bevelEnabled: false });
    g.translate(0, 0, -width / 2);
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

function addBogies(b, bogieMat, wheelMat, skirtMat, zPositions, halfTrack = 0.104, len = 0.34) {
  // Recessed dark underframe chassis beam & equipment pods
  b.box(skirtMat, 0, 0.032, 0, 0.17, 0.026, len * 0.9, 0, 0, 0, true, false);
  for (const bz of zPositions) {
    // Bogie truck frame
    b.box(bogieMat, 0, 0.026, bz, 0.205, 0.022, 0.115, 0, 0, 0, false, false);
    // Twin steel axles + 4 wheels seated directly on the steel rails (y = 0..0.036)
    for (const wz of [-0.036, 0.036]) {
      b.cyl(bogieMat, 0, 0.018, bz + wz, 0.007, halfTrack * 2.02, 6, 0, 0, Math.PI / 2, false, false);
      for (const side of [-1, 1]) {
        b.cyl(wheelMat, side * halfTrack, 0.018, bz + wz, 0.018, 0.014, 10, 0, 0, Math.PI / 2, false, false);
      }
    }
  }
}

function addDiamondPantograph(b, steelMat, insulatorMat, yBase, zCenter) {
  // Ceramic base insulators + base frame
  for (const [ix, iz] of [[-0.045, -0.04], [0.045, -0.04], [-0.045, 0.04], [0.045, 0.04]]) {
    b.cyl(insulatorMat, ix, yBase + 0.008, zCenter + iz, 0.008, 0.016, 6, 0, 0, 0, false, false);
  }
  b.box(steelMat, 0, yBase + 0.018, zCenter, 0.1, 0.008, 0.09, 0, 0, 0, false, false);
  // Lower diagonal arm rising aft + upper V-arms rising forward to carbon contact bow
  const pFootL = [-0.032, yBase + 0.022, zCenter - 0.028];
  const pFootR = [0.032, yBase + 0.022, zCenter - 0.028];
  const pKnee = [0, yBase + 0.056, zCenter + 0.055];
  const pHeadL = [-0.058, yBase + 0.088, zCenter - 0.01];
  const pHeadR = [0.058, yBase + 0.088, zCenter - 0.01];
  b.strut(steelMat, pFootL, pKnee, 0.0045, false);
  b.strut(steelMat, pFootR, pKnee, 0.0045, false);
  b.strut(steelMat, pKnee, pHeadL, 0.004, false);
  b.strut(steelMat, pKnee, pHeadR, 0.004, false);
  // Collector contact bow with upturned horns
  b.box(steelMat, 0, yBase + 0.09, zCenter - 0.01, 0.15, 0.007, 0.018, 0, 0, 0, false, false);
  b.box(steelMat, -0.08, yBase + 0.086, zCenter - 0.01, 0.018, 0.006, 0.014, 0, 0, -0.35, false, false);
  b.box(steelMat, 0.08, yBase + 0.086, zCenter - 0.01, 0.018, 0.006, 0.014, 0, 0, 0.35, false, false);
}

function buildTrainTemplates(pal) {
  const pearlWhite = pal.std('#F6F8FB', 0.16, 0.34, { envMapIntensity: 1.65 });
  const metroWhite = pal.std('#EDF2F7', 0.18, 0.36, { envMapIntensity: 1.6 });
  const silverRoof = texMat(pal, 'brushedMetal', '#CBD5E1', 0.26, 0.68, 1.45);
  const hvacGrey = texMat(pal, 'brushedMetal', '#9BA7B6', 0.34, 0.56, 1.25);
  const darkSkirt = pal.std('#1E293B', 0.76, 0.24);
  const bogieMat = pal.std('#111827', 0.82, 0.32);
  const wheelMat = pal.std('#64748B', 0.24, 0.84, { envMapIntensity: 1.45 });
  const cockpitGlass = pal.std('#091524', 0.05, 0.78, { envMapIntensity: 1.95, emissive: '#16304E', emissiveIntensity: 0.14 });
  const expressBlue = pal.std('#1D4ED8', 0.16, 0.38, { envMapIntensity: 1.6 });
  const expressRed = pal.std('#DC2626', 0.18, 0.36, { envMapIntensity: 1.6 });
  const metroCyan = pal.std('#06B6D4', 0.16, 0.38, { envMapIntensity: 1.6 });
  const metroDeep = pal.std('#0369A1', 0.18, 0.4, { envMapIntensity: 1.55 });
  const pantoSteel = pal.std('#475569', 0.24, 0.82, { envMapIntensity: 1.45 });
  const insulatorMat = pal.std('#B45309', 0.4, 0.18);
  const headLightMat = pal.std('#FEF9C3', 0.1, 0.05, { emissive: '#FEF08A', emissiveIntensity: 1.45, nightWindow: true, nightScale: 1.2 });
  const tailLightMat = pal.std('#EF4444', 0.15, 0.05, { emissive: '#FF2D2D', emissiveIntensity: 1.35 });
  const destBarMat = pal.std('#38BDF8', 0.15, 0.1, { emissive: '#22D3EE', emissiveIntensity: 1.15 });
  const gangwayMat = pal.std('#1E293B', 0.88, 0.08);
  const gangwayRib = pal.std('#334155', 0.84, 0.12);

  const expressSideMat = pal.textured('trainExpressSide', {
    roughness: 0.16,
    metalness: 0.38,
    envMapIntensity: 1.55,
    emissiveTex: 'trainExpressEmissive',
    emissiveColor: '#FFEFA8',
    nightScale: 0.95,
  });
  const metroSideMat = pal.textured('trainMetroSide', {
    roughness: 0.18,
    metalness: 0.4,
    envMapIntensity: 1.55,
    emissiveTex: 'trainMetroEmissive',
    emissiveColor: '#FFEFA8',
    nightScale: 0.95,
  });

  const makeExpressEnd = (isLead) =>
    pal.getTemplate(isLead ? 'train:express:lead' : 'train:express:tail', (b) => {
      // Sculpted aerodynamic bullet nose shell (depth 0.216 + 2*0.012 bevel = 0.240 total X width -> ±0.120)
      b.addGeo(expressNoseGeo(0.216), pearlWhite, 0, 0, 0);
      // Flush curved dark wrap-around cockpit windshield matching the aerodynamic hood curve
      b.addGeo(expressCanopyGeo(0.224), cockpitGlass, 0, 0, 0, 1, 1, 1, 0, 0, 0, false, false);
      // Textured panoramic window + sliding door + cobalt/crimson speed livery side panels (proud at ±0.121)
      for (const side of [-1, 1]) {
        b.box(expressSideMat, side * 0.121, 0.138, -0.045, 0.005, 0.156, 0.286, 0, 0, 0, false, false);
        // Swept crimson-red & cobalt-blue aerodynamic speed ribbons tapering along nose cheeks
        b.box(expressBlue, side * 0.121, 0.088, 0.155, 0.006, 0.022, 0.155, 0, 0.16, 0, false, false);
        b.box(expressRed, side * 0.121, 0.108, 0.145, 0.006, 0.015, 0.145, 0, 0.18, 0, false, false);
      }
      // Nose tip crimson/blue V-accent & dark recessed coupler hatch
      b.box(expressRed, 0, 0.094, 0.264, 0.206, 0.016, 0.056, 0, 0.36, 0, false, false);
      b.box(expressBlue, 0, 0.076, 0.278, 0.194, 0.016, 0.044, 0, 0.28, 0, false, false);
      b.box(darkSkirt, 0, 0.055, 0.289, 0.115, 0.022, 0.026, 0, 0, 0, false, false);
      // Twin bright headlights (lead) OR ruby-red taillights (tail)
      const lampMat = isLead ? headLightMat : tailLightMat;
      for (const side of [-1, 1]) {
        b.box(lampMat, side * 0.068, 0.114, 0.248, 0.044, 0.014, 0.032, side * 0.14, 0.34, 0, false, false);
      }
      // Roofline silver aerodynamic ridge & HVAC fairing pod
      b.box(silverRoof, 0, 0.244, -0.05, 0.14, 0.014, 0.255, 0, 0, 0, false, false);
      b.box(hvacGrey, 0, 0.256, -0.085, 0.115, 0.016, 0.135, 0, 0, 0, false, false);
      addBogies(b, bogieMat, wheelMat, darkSkirt, [-0.1, 0.11], 0.106, 0.36);
    });

  const expressMid = pal.getTemplate('train:express:mid', (b) => {
    b.addGeo(coachBodyGeo(0.236, 0.38, 0.044, 0.238), pearlWhite, 0, 0, 0);
    for (const side of [-1, 1]) {
      b.box(expressSideMat, side * 0.121, 0.138, 0, 0.005, 0.162, 0.368, 0, 0, 0, false, false);
    }
    // Roof equipment deck + twin streamlined HVAC pods + realistic 3D steel diamond pantograph!
    b.box(silverRoof, 0, 0.244, 0, 0.145, 0.014, 0.35, 0, 0, 0, false, false);
    b.box(hvacGrey, 0, 0.256, -0.11, 0.115, 0.018, 0.115, 0, 0, 0, false, false);
    b.box(hvacGrey, 0, 0.256, 0.115, 0.115, 0.018, 0.1, 0, 0, 0, false, false);
    addDiamondPantograph(b, pantoSteel, insulatorMat, 0.248, 0.0);
    addBogies(b, bogieMat, wheelMat, darkSkirt, [-0.115, 0.115], 0.106, 0.36);
  });

  const makeMetroEnd = (isLead) =>
    pal.getTemplate(isLead ? 'train:metro:lead' : 'train:metro:tail', (b) => {
      // Sculpted skytrain cab shell (depth 0.200 + 2*0.010 bevel = 0.220 total X width -> ±0.110)
      b.addGeo(metroNoseGeo(0.2), metroWhite, 0, 0, 0);
      // Flush panoramic dark urban skytrain front cab glass + glowing cyan LED route header
      b.addGeo(metroCanopyGeo(0.204), cockpitGlass, 0, 0, 0, 1, 1, 1, 0, 0, 0, false, false);
      b.box(destBarMat, 0, 0.202, 0.184, 0.135, 0.016, 0.022, 0, 0.5, 0, false, false);
      for (const side of [-1, 1]) {
        b.box(metroSideMat, side * 0.113, 0.134, -0.028, 0.005, 0.154, 0.308, 0, 0, 0, false, false);
        b.box(metroCyan, side * 0.113, 0.082, 0.152, 0.006, 0.024, 0.125, 0, 0.08, 0, false, false);
      }
      // Lower electric-cyan bumper valence & dark coupler
      b.box(metroCyan, 0, 0.074, 0.252, 0.204, 0.024, 0.022, 0, 0.2, 0, false, false);
      b.box(metroDeep, 0, 0.052, 0.252, 0.188, 0.016, 0.02, 0, 0, 0, false, false);
      // Twin crisp LED headlights (lead) or red taillights (tail)
      const lampMat = isLead ? headLightMat : tailLightMat;
      for (const side of [-1, 1]) {
        b.box(lampMat, side * 0.064, 0.098, 0.248, 0.038, 0.015, 0.022, 0, 0.25, 0, false, false);
      }
      // Twin rooftop AC units + cyan edge accent
      b.box(silverRoof, 0, 0.232, -0.02, 0.145, 0.012, 0.295, 0, 0, 0, false, false);
      b.box(hvacGrey, 0, 0.245, -0.08, 0.12, 0.02, 0.102, 0, 0, 0, false, false);
      b.box(hvacGrey, 0, 0.245, 0.055, 0.12, 0.02, 0.092, 0, 0, 0, false, false);
      b.box(metroCyan, 0, 0.226, -0.02, 0.214, 0.012, 0.305, 0, 0, 0, false, false);
      addBogies(b, bogieMat, wheelMat, darkSkirt, [-0.1, 0.1], 0.1, 0.34);
    });

  const metroMid = pal.getTemplate('train:metro:mid', (b) => {
    b.addGeo(coachBodyGeo(0.22, 0.37, 0.042, 0.226), metroWhite, 0, 0, 0);
    for (const side of [-1, 1]) {
      b.box(metroSideMat, side * 0.113, 0.134, 0, 0.005, 0.154, 0.36, 0, 0, 0, false, false);
    }
    b.box(silverRoof, 0, 0.232, 0, 0.145, 0.012, 0.34, 0, 0, 0, false, false);
    b.box(metroCyan, 0, 0.226, 0, 0.222, 0.012, 0.355, 0, 0, 0, false, false);
    b.box(hvacGrey, 0, 0.245, -0.105, 0.12, 0.022, 0.102, 0, 0, 0, false, false);
    b.box(hvacGrey, 0, 0.245, 0.105, 0.12, 0.022, 0.102, 0, 0, 0, false, false);
    // Low-profile urban light-rail roof power collector
    addDiamondPantograph(b, pantoSteel, insulatorMat, 0.236, 0.0);
    addBogies(b, bogieMat, wheelMat, darkSkirt, [-0.11, 0.11], 0.1, 0.34);
  });

  const gangway = pal.getTemplate('train:gangway', (b) => {
    b.box(gangwayMat, 0, 0.135, 0, 0.185, 0.162, 0.095, 0, 0, 0, false, false);
    for (const rz of [-0.028, 0, 0.028]) {
      b.box(gangwayRib, 0, 0.135, rz, 0.194, 0.17, 0.012, 0, 0, 0, false, false);
    }
  });

  return {
    express: { lead: makeExpressEnd(true), mid: expressMid, tail: makeExpressEnd(false), gangway },
    metro: { lead: makeMetroEnd(true), mid: metroMid, tail: makeMetroEnd(false), gangway },
  };
}

export class TrainConsistPool3D {
  constructor(pal) {
    this.pal = pal;
    this.root = new Group();
    this._templates = buildTrainTemplates(pal);
    this._pools = { express: [], metro: [] };
    this._used = { express: 0, metro: 0 };
  }

  beginFrame() {
    this._used.express = 0;
    this._used.metro = 0;
  }

  acquire(kind) {
    const key = kind === 'metro' ? 'metro' : 'express';
    const pool = this._pools[key];
    const idx = this._used[key]++;
    if (idx < pool.length) {
      const c = pool[idx];
      c.root.visible = true;
      return c;
    }
    const t = this._templates[key];
    const root = new Group();
    const lead = instantiateTemplate(t.lead, this.pal);
    const mid = instantiateTemplate(t.mid, this.pal);
    const tail = instantiateTemplate(t.tail, this.pal);
    const g1 = instantiateTemplate(t.gangway, this.pal);
    const g2 = instantiateTemplate(t.gangway, this.pal);
    root.add(lead, mid, tail, g1, g2);
    this.root.add(root);
    const entry = { root, lead, mid, tail, g1, g2 };
    pool.push(entry);
    return entry;
  }

  endFrame() {
    for (const key of ['express', 'metro']) {
      const pool = this._pools[key];
      const used = this._used[key];
      for (let i = used; i < pool.length; i++) {
        pool[i].root.visible = false;
      }
    }
  }

  dispose() {
    while (this.root.children.length) {
      this.root.remove(this.root.children[0]);
    }
    this._pools.express = [];
    this._pools.metro = [];
  }
}
