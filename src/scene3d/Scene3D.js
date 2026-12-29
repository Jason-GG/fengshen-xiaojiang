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
  LinearFilter,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  PCFShadowMap,
  PCFSoftShadowMap,
  PMREMGenerator,
} from 'three';
import { MAX_GRID_SIZE, FACILITY_MAP, getFacilityFootprint } from '../config.js';
import { getTrackOverlays } from '../engine.js';
import { MaterialPalette, createBuildingMesh } from './models.js';
import { WorldLayer3D, getTileSurfaceY } from './terrain-network.js';
import { TrafficLayer3D } from './traffic.js';
import { SkyAtmosphere3D } from './sky-atmosphere.js';

const GROUND_PLANE = new Plane(new Vector3(0, 1, 0), 0);
const _v3 = new Vector3();
const _ndc = new Vector2();
const _hit = new Vector3();
const _skyDay = new Color('#84C8EA');
const _skyNight = new Color('#0A1628');
const _fogDay = new Color('#B9DFF2');
const _fogDusk = new Color('#2D3456');
const _skyCur = new Color();
const _fogCur = new Color();
const _sunDay = new Color('#FFF0D6');
const _sunDusk = new Color('#FFAD66');
const _sunNight = new Color('#8AB8F0');
const _sunCur = new Color();
const _hemiSkyDay = new Color('#BFE2FF');
const _hemiSkyNight = new Color('#2B4A78');
const _hemiGndDay = new Color('#8E846C');
const _hemiGndNight = new Color('#162238');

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
    this.sky = null;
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
      // Shim missing DOM EventTarget hooks on WeChat offscreen/mini-game canvases before Three.js r188 WebGLRenderer init
      if (typeof canvas.addEventListener !== 'function') canvas.addEventListener = () => {};
      if (typeof canvas.removeEventListener !== 'function') canvas.removeEventListener = () => {};

      const ctxOpts = {
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: !!options.preserveDrawingBuffer,
      };
      // Request WebGL2 exclusively (Three.js r188 throws on WebGL 1 contexts)
      const gl = canvas.getContext('webgl2', ctxOpts);
      if (!gl) return;

      const origGetAttrs = typeof gl.getContextAttributes === 'function' ? gl.getContextAttributes.bind(gl) : null;
      if (!origGetAttrs || !origGetAttrs()) {
        gl.getContextAttributes = () => ({
          alpha: false,
          antialias: true,
          depth: true,
          stencil: true,
          premultipliedAlpha: true,
          preserveDrawingBuffer: !!options.preserveDrawingBuffer,
        });
      }

      this.renderer = new WebGLRenderer({
        canvas,
        context: gl,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: !!options.preserveDrawingBuffer,
      });
      this.renderer.setPixelRatio(1);
      this.renderer.outputColorSpace = SRGBColorSpace;
      this.renderer.toneMapping = ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.0;
      this.renderer.shadowMap.enabled = true;
      this.renderer.autoClear = true;

      this.scene = new Scene();
      this.scene.background = new Color('#84C8EA');
      this.scene.fog = new Fog('#B9DFF2', 46, 162);

      // Architectural diorama telephoto FOV (30 deg) preserves crisp 2.5D-like building proportions while enabling 360° 3D orbit!
      this.camera = new PerspectiveCamera(30, 16 / 9, 0.5, 260);

      // Photographic warm-sun / cool-sky architectural lighting rig with realistic warm earth bounce
      this.hemi = new HemisphereLight('#BFE2FF', '#8E846C', 0.68);
      this.scene.add(this.hemi);

      this.fill = new DirectionalLight('#9EC8EC', 0.26);
      this.fill.position.set(-28, 22, -24);
      this.scene.add(this.fill);

      const isWechatEnv = typeof wx !== 'undefined' && typeof document === 'undefined';
      const dbgExt = gl.getExtension && gl.getExtension('WEBGL_debug_renderer_info');
      const glRendererStr = String(
        (dbgExt ? gl.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || ''
      );
      this._isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(glRendererStr);
      const useHighRes = !isWechatEnv && !this._isSoftwareGl;
      this.renderer.shadowMap.type = useHighRes ? PCFSoftShadowMap : PCFShadowMap;
      this.sun = new DirectionalLight('#FFF0D6', 2.02);
      this.sun.position.set(36, 46, 30);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.width = useHighRes ? 2048 : 1024;
      this.sun.shadow.mapSize.height = useHighRes ? 2048 : 1024;
      this.sun.shadow.camera.near = 6;
      this.sun.shadow.camera.far = 128;
      this._shadowD = 16;
      this.sun.shadow.camera.left = -this._shadowD;
      this.sun.shadow.camera.right = this._shadowD;
      this.sun.shadow.camera.top = this._shadowD;
      this.sun.shadow.camera.bottom = -this._shadowD;
      this.sun.shadow.bias = -0.0002;
      this.sun.shadow.normalBias = 0.025;
      this.scene.add(this.sun);
      this.scene.add(this.sun.target);

      this.pal = new MaterialPalette();
      if (this.pal.tex && typeof this.pal.tex.setMaxAnisotropy === 'function' && this.renderer.capabilities) {
        const hwAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 1);
        this.pal.tex.setMaxAnisotropy(useHighRes ? hwAniso : 1);
      }
      // Prefilter sunlit sky-dome equirectangular map via PMREMGenerator for roughness-aware PBR IBL reflections
      this._envRT = null;
      this._envTex = null;
      const rawEnv = this.pal.tex ? this.pal.tex.get('skyEnvMap') : null;
      if (rawEnv) {
        try {
          const pmrem = new PMREMGenerator(this.renderer);
          pmrem.compileEquirectangularShader();
          this._envRT = pmrem.fromEquirectangular(rawEnv);
          this._envTex = this._envRT.texture;
          pmrem.dispose();
        } catch (e) {
          this._envTex = rawEnv;
        }
        this.scene.environment = this._envTex;
        this.scene.environmentIntensity = 0.82;
      }
      this.world = new WorldLayer3D(this.pal);
      this.buildingsGroup = new Group();
      this.traffic = new TrafficLayer3D(this.pal);
      this.sky = new SkyAtmosphere3D(this.pal);

      this.scene.add(this.world.root, this.buildingsGroup, this.traffic.root, this.sky.root);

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
    this._hudCam = new OrthographicCamera(-1, 1, 1, -1, -1, 1);
    this._hudTex = new CanvasTexture(hudCanvas);
    this._hudTex.colorSpace = SRGBColorSpace;
    this._hudTex.generateMipmaps = false;
    this._hudTex.minFilter = LinearFilter;
    this._hudTex.magFilter = LinearFilter;
    const quad = new Mesh(
      new PlaneGeometry(2, 2),
      new MeshBasicMaterial({
        map: this._hudTex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      })
    );
    this._hudScene.add(quad);
  }

  resize(bw, bh, logicalW, logicalH) {
    if (!this.ready) return;
    // Allow full crisp 2048px Retina WebGL sharpness on hardware desktop GPUs while keeping 1280px cap on WeChat mobile & software WebGL
    const isWechatEnv = typeof wx !== 'undefined' && typeof document === 'undefined';
    const maxDim = isWechatEnv || this._isSoftwareGl ? 1280 : 2048;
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

    // Map zoom (0.24..2.2) smoothly to camera orbit radius matched to 30-deg telephoto diorama FOV
    const aspectComp = aspect < 1.0 ? Math.min(2.05, 1.0 / Math.max(0.48, aspect)) : 1.0;
    const dist = Math.max(7.6, Math.min(132, (23.6 * aspectComp) / Math.pow(zoom, 0.92)));
    const horiz = dist * Math.cos(pitch);
    const camX = tx + Math.cos(yaw) * horiz;
    const camY = Math.max(2.2, dist * Math.sin(pitch));
    const camZ = tz + Math.sin(yaw) * horiz;

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(tx, 0, tz);
    this.camera.updateMatrixWorld();

    // Keep tight shadow frustum centered around active target for razor-sharp building & tree shadows across zoom levels
    this.sun.target.position.set(tx, 0, tz);
    this.sun.target.updateMatrixWorld();
    const sd = Math.max(12, Math.min(25, dist * 0.56));
    if (Math.abs(sd - this._shadowD) > 0.8) {
      this._shadowD = sd;
      const sc = this.sun.shadow.camera;
      sc.left = -sd;
      sc.right = sd;
      sc.top = sd;
      sc.bottom = -sd;
      sc.updateProjectionMatrix();
    }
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
      _fogCur.copy(_skyCur);
    } else if (bpMode === 'power' || bpMode === 'water' || bpMode === 'zone') {
      _skyCur.set('#B4CCF0');
      _fogCur.copy(_skyCur);
    } else if (isExplicitInfoView) {
      _skyCur.set('#1B2D44');
      _fogCur.copy(_skyCur);
    } else if (mode === 'dusk') {
      // Dramatic deep twilight sky with warm atmospheric horizon mist so lit windows & vehicles pop
      _skyCur.set('#1A2748');
      _fogCur.copy(_fogDusk);
    } else {
      _skyCur.copy(_skyDay).lerp(_skyNight, night);
      _fogCur.copy(_fogDay).lerp(_skyNight, night);
    }

    this.scene.background.copy(_skyCur);
    this.scene.fog.color.copy(_fogCur);
    this.scene.fog.near = bpMode === 'underground' ? 54 : 46;
    this.scene.fog.far = bpMode === 'underground' ? 185 : 162;

    if (mode === 'dusk') {
      _sunCur.copy(_sunDusk);
      this.sun.intensity = 0.94;
      this.sun.position.set(tx + 34, 14, tz + 10);
      this.hemi.color.set('#4A6FA5');
      this.hemi.groundColor.set('#3A2F3D');
      this.hemi.intensity = 0.48;
      if (this.fill) {
        this.fill.position.set(tx - 24, 16, tz - 18);
        this.fill.intensity = 0.18;
      }
      if (this._envTex) this.scene.environmentIntensity = 0.40;
      this.renderer.toneMappingExposure = 1.05;
    } else {
      _sunCur.copy(_sunDay).lerp(_sunNight, night);
      this.sun.intensity = 2.02 - night * 1.44;
      this.sun.position.set(tx + 26, 35 - night * 7, tz + 18);
      this.hemi.color.copy(_hemiSkyDay).lerp(_hemiSkyNight, night);
      this.hemi.groundColor.copy(_hemiGndDay).lerp(_hemiGndNight, night);
      this.hemi.intensity = 0.68 - night * 0.34;
      if (this.fill) {
        this.fill.position.set(tx - 26, 20, tz - 22);
        this.fill.intensity = 0.26 - night * 0.16;
      }
      if (this._envTex) {
        this.scene.environmentIntensity = bpMode === 'underground' ? 0.18 : 0.82 - night * 0.56;
      }
      this.renderer.toneMappingExposure = 1.0 + night * 0.06;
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

      if (b) {
        const def = FACILITY_MAP[b.id];
        if (def?.isRoad || def?.isTrack) {
          netHash += `${tile.idx}:${b.id}:${b.roadMask || 0}:${b.trackMask || 0}:${b.elevation || 0}:${b.isBridge ? 1 : 0};`;
        } else {
          activeIndices.add(tile.idx);
          const isCornerMetro = b.id === 'metro_station' && ((b.trackMask || 0) & (1 | 4)) !== 0 && ((b.trackMask || 0) & (2 | 8)) !== 0;
          const wallMaskKey = b.id === 'city_wall' ? (b.wallMask || 0) : 0;
          const bKey = `${b.id}:${b.level || 1}:${b.cleanTech ? 1 : 0}:${isCornerMetro ? 1 : 0}:${b.isOverWater ? 1 : 0}:${wallMaskKey}`;
          const [fw, fh] = getFacilityFootprint(def);
          const [cx, cy] = eng.getFootprintCenter(tile.x, tile.y, def);
          let baseY = 0;
          for (let dy = 0; dy < fh; dy++) {
            for (let dx = 0; dx < fw; dx++) {
              const ft = eng.tileAt(tile.x + dx, tile.y + dy);
              if (ft) baseY = Math.max(baseY, Math.max(0, getTileSurfaceY(ft)));
            }
          }
          let entry = this.buildingEntries.get(tile.idx);
          if (!entry || entry.key !== bKey) {
            if (entry) {
              this.buildingsGroup.remove(entry.group);
              this._disposeBuildingEntry(entry);
            }
            const group = createBuildingMesh(b, this.pal, tile.x, tile.y);
            group.position.set(cx, baseY, cy);
            this.buildingsGroup.add(group);
            entry = {
              key: bKey,
              group,
              animated: group.userData.animated || [],
              baseY,
            };
            this.buildingEntries.set(tile.idx, entry);
          }
          entry.group.rotation.y = this._computeBuildingYaw(eng, tile, b);
        }
      }

      for (const ov of getTrackOverlays(tile)) {
        netHash += `o${tile.idx}:${ov.id}:${ov.trackMask || 0}:${ov.elevation || 0};`;
      }
    }

    // Remove bulldozed buildings
    for (const [idx, entry] of this.buildingEntries.entries()) {
      if (!activeIndices.has(idx)) {
        this.buildingsGroup.remove(entry.group);
        this._disposeBuildingEntry(entry);
        this.buildingEntries.delete(idx);
      }
    }

    // Underground view dims above-ground buildings slightly so subway tunnels stand out cleanly
    this.buildingsGroup.visible = true;

    this.world.syncNetworks(eng, netHash);
    const ovKey = `${eng.mapId}:${bpMode}:${eng.totalBuilt}:${eng.stats.poweredTiles || 0}:${eng.stats.wateredTiles || 0}:${eng.stats.unlockedTiles || 0}:${netHash.length}`;
    this.world.syncOverlay(eng, bpMode, ovKey);

    // Apply live construction bounce animation from VFXSystem
    for (const [idx, entry] of this.buildingEntries.entries()) {
      const sc = vfx ? vfx.getTileScale(idx) : 1;
      entry.group.scale.y = sc;
    }
  }

  _computeBuildingYaw(eng, tile, b) {
    const id = b.id;
    const x = tile.x;
    const y = tile.y;
    const isRoadAt = (gx, gy) => {
      const t = eng.tileAt(gx, gy);
      return !!(t && t.building && FACILITY_MAP[t.building.id]?.isRoad);
    };
    const roadS = isRoadAt(x, y + 1); // +Z -> ry = 0
    const roadE = isRoadAt(x + 1, y); // +X -> ry = PI/2
    const roadN = isRoadAt(x, y - 1); // -Z -> ry = PI
    const roadW = isRoadAt(x - 1, y); // -X -> ry = -PI/2

    // Transit stations align cleanly with their connected tracks so trains glide straight through vaults
    if (id === 'metro_station' || id === 'rail_hub') {
      const tm = b.trackMask || 0;
      const hasNS = (tm & (1 | 4)) !== 0;
      const hasEW = (tm & (2 | 8)) !== 0;
      if (hasNS && !hasEW) {
        if (id === 'rail_hub' && roadW && !roadE) return -Math.PI / 2;
        return Math.PI / 2;
      }
      if (id === 'rail_hub' && roadN && !roadS) return Math.PI;
      return 0;
    }

    if (id === 'bus_stop') {
      if ((roadE || roadW) && !(roadS || roadN)) return Math.PI / 2;
      return 0;
    }

    if (id === 'lake_park' || id === 'lake_palace' || id === 'ocean_resort' || id === 'river_resort' || id === 'forest_resort' || id === 'city_wall') {
      return 0;
    }

    if (id === 'city_gate') {
      const wm = b.wallMask || 0;
      const rm = b.roadMask || 0;
      const wallNS = (wm & (1 | 4)) !== 0;
      const wallEW = (wm & (2 | 8)) !== 0;
      if (wallNS && !wallEW) return Math.PI / 2;
      if (wallEW && !wallNS) return 0;
      if ((rm & (2 | 8)) !== 0 && !(rm & (1 | 4))) return Math.PI / 2;
      return 0;
    }

    // Face adjacent street cleanly; on corner lots, pick naturally between visible camera-facing streets
    const adj = [];
    if (roadS) adj.push(0);
    if (roadE) adj.push(Math.PI / 2);
    if (roadN) adj.push(Math.PI);
    if (roadW) adj.push(-Math.PI / 2);

    if (adj.length === 1) return adj[0];
    if (adj.length > 1) {
      const front = adj.filter((a) => a === 0 || a === Math.PI / 2);
      const pool = front.length ? front : adj;
      return pool[(x * 7 + y * 13) % pool.length];
    }

    // Unroaded landmarks stay upright toward default camera; unroaded zones/parks get gentle deterministic variation
    if (
      id === 'city_hall' ||
      id === 'tower' ||
      id === 'eiffel_tower' ||
      id === 'tokyo_tower' ||
      id === 'big_ben' ||
      id === 'opera_house' ||
      id === 'statue_liberty' ||
      id === 'burj_khalifa' ||
      id === 'police_station' ||
      id === 'fire_station' ||
      id === 'school' ||
      id === 'hospital' ||
      id === 'stadium' ||
      id === 'water_park' ||
      id === 'sports_arena'
    ) {
      return 0;
    }
    return (((x * 3 + y * 5) & 3) * Math.PI) / 2;
  }

  _disposeBuildingEntry(entry) {
    if (!entry || !entry.animated) return;
    for (const a of entry.animated) {
      if (a.ownMat) a.ownMat.dispose();
    }
  }

  _animateBuildings(time, dt, lightingMode = 'day') {
    const isDusk = lightingMode === 'dusk';
    for (const entry of this.buildingEntries.values()) {
      for (const a of entry.animated) {
        if (a.type === 'windRotor') {
          a.mesh.rotation.z = time * 2.8 + (a.phase || 0);
        } else if (a.type === 'fountain') {
          a.mesh.rotation.y += dt * 0.9;
        } else if (a.type === 'skimmer') {
          a.mesh.rotation.y = time * 0.55 + (a.phase || 0);
        } else if (a.type === 'smoke') {
          const p = (time * 0.34 + (a.phase || 0)) % 1;
          a.mesh.position.set(
            a.baseX + p * 0.16 + Math.sin(time * 1.45 + (a.phase || 0) * 6.28) * 0.028,
            a.baseY + p * 0.56,
            a.baseZ - p * 0.05
          );
          const env = Math.sin(p * Math.PI);
          if (a.isSprite) {
            const sc = 0.1 + p * 0.21;
            a.mesh.scale.set(sc * 1.15, sc * 0.92, 1);
            if (a.mat) {
              a.mat.opacity = 0.44 * env * (1 - p * 0.32);
              a.mat.color.set(isDusk ? '#EED0BE' : '#F4F8FC');
            }
          } else {
            const sc = Math.max(0.01, (0.5 + p * 1.1) * env);
            a.mesh.scale.set(sc * 0.1, sc * 0.08, sc * 0.1);
            if (a.mat) a.mat.opacity = 0.28 * env * (1 - p * 0.35);
          }
        } else if (a.type === 'spray') {
          const pulse = 0.86 + 0.18 * Math.sin(time * 5.2 + (a.phase || 0));
          a.mesh.scale.set(0.95 + 0.08 * Math.cos(time * 4.1 + (a.phase || 0)), pulse, 0.95 + 0.08 * Math.cos(time * 4.1 + (a.phase || 0)));
          a.mesh.rotation.y = time * 1.4;
        } else if (a.type === 'elevator') {
          const s = 0.5 + 0.5 * Math.sin(time * (a.speed || 0.55) + (a.phase || 0));
          a.mesh.position.y = a.yMin + (a.yMax - a.yMin) * s;
        } else if (a.type === 'bob') {
          const p = time * (a.speed || 2.1) + (a.phase || 0);
          a.mesh.position.y = a.baseY + Math.sin(p) * (a.amp || 0.008);
          a.mesh.rotation.y = p * 0.35;
        }
      }
    }
  }

  _clearAllBuildings() {
    for (const entry of this.buildingEntries.values()) {
      this._disposeBuildingEntry(entry);
    }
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
    const isExplicitInfoView = !!(game && game.overlayMode && game.overlayMode !== 'normal');

    this.syncCamera(game.camera, game.H, game.W);
    this._updateLighting(game, eng, bpMode, night, game.camera);
    this.pal.updateNight(night, time);

    this._syncCityContent(eng, game.visitingShowcase ? null : game.vfx, bpMode);
    this.world.syncPreviews(game, eng, time);
    this.world.animate(eng, night, bpMode, time, dt);
    this._animateBuildings(time, dt, eng.lightingMode || 'day');
    this.traffic.update(eng, game.vfx, night, bpMode, time);
    this.sky?.update(this.camera, eng.lightingMode || 'day', night, bpMode, isExplicitInfoView, time, dt, game.camera);

    this.renderer.render(this.scene, this.camera);
  }

  compositeHud(clearFirst = false) {
    if (!this.ready || !this._hudScene || !this._hudTex) return;
    this._hudTex.needsUpdate = true;
    const prevAuto = this.renderer.autoClear;
    this.renderer.autoClear = !!clearFirst;
    this.renderer.render(this._hudScene, this._hudCam);
    this.renderer.autoClear = prevAuto;
  }

  dispose() {
    if (!this.ready) return;
    this._clearAllBuildings();
    if (this.scene) this.scene.environment = null;
    this._envRT?.dispose();
    this._envRT = null;
    this._envTex = null;
    this.sky?.dispose();
    this.traffic?.dispose();
    this.pal?.dispose();
    this._hudTex?.dispose();
    this.renderer?.dispose();
    this.ready = false;
  }
}
