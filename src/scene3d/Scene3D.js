// Main Three.js WebGL 3D City Scene controller for 理想之城 · POCKET MAYOR
// Supports free 360-deg orbit yaw, pitch/tilt, pan, zoom, day/dusk/night shadows,
// exact screen<->grid raycasting, dirty-diff building sync, and WeChat offscreen HUD compositing
import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  OrthographicCamera,
  HemisphereLight,
  DirectionalLight,
  Color,
  Fog,
  Group,
  Mesh,
  PlaneGeometry,
  MeshBasicMaterial,
  CanvasTexture,
  Vector2,
  Vector3,
  Raycaster,
  Plane,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  PCFShadowMap,
} from 'three';
import { MAX_GRID_SIZE, FACILITY_MAP } from '../config.js';
import { MaterialPalette, createBuildingMesh } from './models.js';
import { WorldLayer3D, getTileSurfaceY } from './terrain-network.js';
import { TrafficLayer3D } from './traffic.js';

const GROUND_PLANE = new Plane(new Vector3(0, 1, 0), 0);
const _v3 = new Vector3();
const _ndc = new Vector2();
const _hit = new Vector3();
const _skyDay = new Color('#7DD3FC');
const _skyDusk = new Color('#F59E0B');
const _skyNight = new Color('#0B192E');
const _skyCur = new Color();
const _sunDay = new Color('#FFFBEB');
const _sunDusk = new Color('#FDBA74');
const _sunNight = new Color('#93C5FD');
const _sunCur = new Color();

export class Scene3D {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ready = false;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.pal = null;
    this.world = null;
    this.traffic = null;
    this.buildingsGroup = null;
    this.buildingEntries = new Map(); // tile.idx -> { key, group, animated }
    this.lastEngineRef = null;
    this._lastW = 1;
    this._lastH = 1;
    this._lastBw = 1;
    this._lastBh = 1;
    this.raycaster = new Raycaster();

    // Optional WeChat offscreen 2D HUD compositor pass
    this.hudCanvas = options.hudCanvas || null;
    this._hudScene = null;
    this._hudCam = null;
    this._hudTex = null;

    if (!canvas || typeof canvas.getContext !== 'function') return;

    try {
      const ctxOpts = {
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: !!options.preserveDrawingBuffer,
      };
      const gl = canvas.getContext('webgl2', ctxOpts) || canvas.getContext('webgl', ctxOpts);
      if (!gl) return;

      this.renderer = new WebGLRenderer({
        canvas,
        context: gl,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(1);
      this.renderer.outputColorSpace = SRGBColorSpace;
      this.renderer.toneMapping = ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = PCFShadowMap;
      this.renderer.autoClear = true;

      this.scene = new Scene();
      this.scene.background = new Color('#7DD3FC');
      this.scene.fog = new Fog('#8ED6F8', 48, 155);

      this.camera = new PerspectiveCamera(38, 16 / 9, 0.4, 240);

      // Lighting rig: Hemisphere sky/ground bounce + shadow-casting Sun/Moon
      this.hemi = new HemisphereLight('#E0F2FE', '#4D7C3F', 0.92);
      this.scene.add(this.hemi);

      this.sun = new DirectionalLight('#FFFBEB', 1.65);
      this.sun.position.set(42, 46, 36);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.width = 768;
      this.sun.shadow.mapSize.height = 768;
      this.sun.shadow.camera.near = 6;
      this.sun.shadow.camera.far = 120;
      const d = 24;
      this.sun.shadow.camera.left = -d;
      this.sun.shadow.camera.right = d;
      this.sun.shadow.camera.top = d;
      this.sun.shadow.camera.bottom = -d;
      this.sun.shadow.bias = -0.0008;
      this.scene.add(this.sun);
      this.scene.add(this.sun.target);

      this.pal = new MaterialPalette();
      this.world = new WorldLayer3D(this.pal);
      this.buildingsGroup = new Group();
      this.traffic = new TrafficLayer3D();

      this.scene.add(this.world.root, this.buildingsGroup, this.traffic.root);

      if (this.hudCanvas) {
        this._initHudCompositor(this.hudCanvas);
      }

      this.ready = true;
    } catch (err) {
      this.ready = false;
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[PocketMayor] 3D WebGL unavailable, falling back to 2.5D Canvas:', err?.message || err);
      }
    }
  }

  _initHudCompositor(hudCanvas) {
    this._hudScene = new Scene();
    this._hudCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._hudTex = new CanvasTexture(hudCanvas);
    this._hudTex.colorSpace = SRGBColorSpace;
    const quad = new Mesh(
      new PlaneGeometry(2, 2),
      new MeshBasicMaterial({ map: this._hudTex, transparent: true, depthTest: false, depthWrite: false })
    );
    this._hudScene.add(quad);
  }

  resize(bw, bh, logicalW, logicalH) {
    if (!this.ready) return;
    // Cap WebGL backing buffer to 1280px max dimension for silky 60FPS on high-DPR mobile/WeChat while 2D HUD stays full Retina
    const maxDim = 1280;
    const rawW = Math.max(1, Math.round(bw || 1));
    const rawH = Math.max(1, Math.round(bh || 1));
    const scale = Math.max(rawW, rawH) > maxDim ? maxDim / Math.max(rawW, rawH) : 1;
    const safeBw = Math.max(1, Math.round(rawW * scale));
    const safeBh = Math.max(1, Math.round(rawH * scale));
    this._lastW = Math.max(1, logicalW || safeBw);
    this._lastH = Math.max(1, logicalH || safeBh);
    if (
      safeBw !== this._lastBw ||
      safeBh !== this._lastBh ||
      this.canvas.width !== safeBw ||
      this.canvas.height !== safeBh
    ) {
      this._lastBw = safeBw;
      this._lastBh = safeBh;
      this.renderer.setSize(safeBw, safeBh, false);
    }
    const aspect = this._lastW / this._lastH;
    if (Math.abs(this.camera.aspect - aspect) > 0.0005) {
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
    }
  }

  syncCamera(cam, H = this._lastH, W = this._lastW) {
    if (!this.ready) return;
    const safeW = Math.max(1, W || this._lastW);
    const safeH = Math.max(1, H || this._lastH);
    const aspect = safeW / safeH;
    if (Math.abs(this.camera.aspect - aspect) > 0.0005) {
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
    }

    const tx = Number.isFinite(cam.targetX) ? cam.targetX : (MAX_GRID_SIZE - 1) * 0.5;
    const tz = Number.isFinite(cam.targetY) ? cam.targetY : (MAX_GRID_SIZE - 1) * 0.5;
    const yaw = Number.isFinite(cam.yaw) ? cam.yaw : Math.PI / 4;
    const pitch = Number.isFinite(cam.pitch) ? cam.pitch : 0.76;
    const zoom = Math.max(0.2, cam.zoom || 0.88);

    // Map zoom (0.24..2.2) smoothly to camera orbit radius, compensating for narrow portrait aspect ratios
    const aspectComp = aspect < 1.0 ? Math.min(2.05, 1.0 / Math.max(0.48, aspect)) : 1.0;
    const dist = Math.max(6.2, Math.min(110, (18.8 * aspectComp) / Math.pow(zoom, 0.92)));
    const horiz = dist * Math.cos(pitch);
    const camX = tx + Math.cos(yaw) * horiz;
    const camY = Math.max(2.2, dist * Math.sin(pitch));
    const camZ = tz + Math.sin(yaw) * horiz;

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(tx, 0, tz);
    this.camera.updateMatrixWorld();

    // Keep shadow frustum centered around active target for crisp building shadows everywhere on 48x48
    this.sun.target.position.set(tx, 0, tz);
    this.sun.target.updateMatrixWorld();
  }

  getGroundPanVectors(cam) {
    const yaw = Number.isFinite(cam.yaw) ? cam.yaw : Math.PI / 4;
    // Screen Right in world XZ = (sin(yaw), -cos(yaw)); Screen Down (toward camera) = (cos(yaw), sin(yaw))
    return {
      rightX: Math.sin(yaw),
      rightZ: -Math.cos(yaw),
      downX: Math.cos(yaw),
      downZ: Math.sin(yaw),
    };
  }

  gridToScreen(gx, gy, cam, H, W = this._lastW, elevY = 0) {
    if (!this.ready) return [W * 0.5, H * 0.5];
    const safeW = Math.max(1, W || this._lastW);
    const safeH = Math.max(1, H || this._lastH);
    this.syncCamera(cam, safeH, safeW);
    _v3.set(gx, elevY, gy).project(this.camera);
    const sx = (_v3.x * 0.5 + 0.5) * safeW;
    const sy = (-_v3.y * 0.5 + 0.5) * safeH;
    return [sx, sy];
  }

  screenToGridFloat(px, py, cam, H, W = this._lastW) {
    if (!this.ready) return { x: 24, y: 24 };
    const safeW = Math.max(1, W || this._lastW);
    const safeH = Math.max(1, H || this._lastH);
    this.syncCamera(cam, safeH, safeW);
    _ndc.set((px / safeW) * 2 - 1, -(py / safeH) * 2 + 1);
    this.raycaster.setFromCamera(_ndc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(GROUND_PLANE, _hit);
    if (!hit) {
      return { x: cam.targetX ?? 24, y: cam.targetY ?? 24 };
    }
    return { x: hit.x, y: hit.z };
  }

  screenToGrid(px, py, cam, H, W = this._lastW) {
    const f = this.screenToGridFloat(px, py, cam, H, W);
    const gx = Math.round(f.x);
    const gy = Math.round(f.y);
    if (gx < 0 || gy < 0 || gx >= MAX_GRID_SIZE || gy >= MAX_GRID_SIZE) return null;
    return { x: gx, y: gy };
  }

  _updateLighting(game, eng, bpMode, night, cam) {
    const tx = Number.isFinite(cam.targetX) ? cam.targetX : 24;
    const tz = Number.isFinite(cam.targetY) ? cam.targetY : 24;
    const mode = eng.lightingMode || 'day';
    const isExplicitInfoView = game && game.overlayMode && game.overlayMode !== 'normal';

    if (bpMode === 'underground') {
      _skyCur.set('#2B241E');
    } else if (bpMode === 'power' || bpMode === 'water' || bpMode === 'zone') {
      _skyCur.set('#B4CCF0');
    } else if (isExplicitInfoView) {
      _skyCur.set('#1B2D44');
    } else if (mode === 'dusk') {
      // Dramatic deep twilight sky so glowing city windows, beacons, and car headlights pop!
      _skyCur.set('#172546');
    } else {
      _skyCur.copy(_skyDay).lerp(_skyNight, night);
    }

    this.scene.background.copy(_skyCur);
    this.scene.fog.color.copy(_skyCur);

    if (mode === 'dusk') {
      _sunCur.copy(_sunDusk);
      this.sun.intensity = 0.72;
      this.sun.position.set(tx + 34, 14, tz + 10);
      this.hemi.intensity = 0.42;
    } else {
      _sunCur.copy(_sunDay).lerp(_sunNight, night);
      this.sun.intensity = 1.7 - night * 1.15;
      this.sun.position.set(tx + 24, 34 - night * 8, tz + 18);
      this.hemi.intensity = 0.95 - night * 0.58;
    }
    this.sun.color.copy(_sunCur);
  }

  _syncCityContent(eng, vfx, bpMode) {
    if (eng !== this.lastEngineRef) {
      this.lastEngineRef = eng;
      this._clearAllBuildings();
      this.world._terrainHash = '';
      this.world._networkHash = '';
      this.world._overlayHash = '';
    }

    this.world.syncTerrain(eng);

    // Dirty-diff buildings + compute lightweight network hash in a single grid pass
    let netHash = `${eng.mapId || 'm'}:`;
    const activeIndices = new Set();

    for (let i = 0; i < eng.grid.length; i++) {
      const tile = eng.grid[i];
      const b = tile.building;
      const ov = tile.trackOverlay;

      if (b) {
        const def = FACILITY_MAP[b.id];
        if (def?.isRoad || def?.isTrack) {
          netHash += `${tile.idx}:${b.id}:${b.roadMask || 0}:${b.trackMask || 0}:${b.elevation || 0}:${b.isBridge ? 1 : 0};`;
        } else {
          activeIndices.add(tile.idx);
          const bKey = `${b.id}:${b.level || 1}:${b.cleanTech ? 1 : 0}`;
          const existing = this.buildingEntries.get(tile.idx);
          if (!existing || existing.key !== bKey) {
            if (existing) this.buildingsGroup.remove(existing.group);
            const group = createBuildingMesh(b, this.pal, tile.x, tile.y);
            group.position.set(tile.x, getTileSurfaceY(tile), tile.y);
            this.buildingsGroup.add(group);
            this.buildingEntries.set(tile.idx, {
              key: bKey,
              group,
              animated: group.userData.animated || [],
              baseY: getTileSurfaceY(tile),
            });
          }
        }
      }

      if (ov) {
        netHash += `o${tile.idx}:${ov.id}:${ov.trackMask || 0}:${ov.elevation || 0};`;
      }
    }

    // Remove bulldozed buildings
    for (const [idx, entry] of this.buildingEntries.entries()) {
      if (!activeIndices.has(idx)) {
        this.buildingsGroup.remove(entry.group);
        this.buildingEntries.delete(idx);
      }
    }

    // Underground view dims above-ground buildings slightly so subway tunnels stand out cleanly
    this.buildingsGroup.visible = true;

    this.world.syncNetworks(eng, netHash);
    const ovKey = `${bpMode}:${eng.totalBuilt}:${eng.stats.poweredTiles || 0}:${eng.stats.wateredTiles || 0}:${eng.stats.unlockedTiles || 0}:${netHash.length}`;
    this.world.syncOverlay(eng, bpMode, ovKey);

    // Apply live construction bounce animation from VFXSystem
    for (const [idx, entry] of this.buildingEntries.entries()) {
      const sc = vfx ? vfx.getTileScale(idx) : 1;
      entry.group.scale.y = sc;
    }
  }

  _animateBuildings(time, dt) {
    for (const entry of this.buildingEntries.values()) {
      for (const a of entry.animated) {
        if (a.type === 'windRotor') {
          a.mesh.rotation.z = time * 2.8 + (a.phase || 0);
        } else if (a.type === 'fountain') {
          a.mesh.rotation.y += dt * 0.9;
        }
      }
    }
  }

  _clearAllBuildings() {
    while (this.buildingsGroup.children.length) {
      this.buildingsGroup.remove(this.buildingsGroup.children[0]);
    }
    this.buildingEntries.clear();
  }

  render(game, dt = 1 / 60) {
    if (!this.ready || !game) return;
    const eng = game.activeEngine;
    if (!eng) return;

    this.resize(game.bw, game.bh, game.W, game.H);

    const bpMode = game.getActiveBlueprintMode();
    const night = eng.getNightFactor();
    const time = game.vfx ? game.vfx.time : 0;

    this.syncCamera(game.camera, game.H, game.W);
    this._updateLighting(game, eng, bpMode, night, game.camera);
    this.pal.updateNight(night, time);

    this._syncCityContent(eng, game.visitingShowcase ? null : game.vfx, bpMode);
    this.world.syncPreviews(game, eng, time);
    this.world.animate(eng, night, bpMode, time, dt);
    this._animateBuildings(time, dt);
    this.traffic.update(eng, game.vfx, night, bpMode, time);

    this.renderer.render(this.scene, this.camera);
  }

  compositeHud() {
    if (!this.ready || !this._hudScene || !this._hudTex) return;
    this._hudTex.needsUpdate = true;
    const prevAuto = this.renderer.autoClear;
    this.renderer.autoClear = false;
    this.renderer.render(this._hudScene, this._hudCam);
    this.renderer.autoClear = prevAuto;
  }

  dispose() {
    if (!this.ready) return;
    this._clearAllBuildings();
    this.traffic?.dispose();
    this.pal?.dispose();
    this._hudTex?.dispose();
    this.renderer?.dispose();
    this.ready = false;
  }
}
