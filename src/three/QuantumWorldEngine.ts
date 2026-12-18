import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { HOTSPOTS, OVERVIEW_CAMERA, STAGES } from '../data/simulationData';
import type {
  EngineCallbacks,
  InteractiveSimParams,
  ProjectedPin,
  QualityLevel,
  SimulationSwitches,
  StageId,
  ViewMode,
  WheelBehavior,
} from '../types/simulation';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import { createMaterialLibrary, type MaterialLibrary } from './materials';
import {
  _v1,
  _v2,
  createPacketStream,
  disposeObject3D,
  RAYCAST_LAYER,
  type InteractiveRegistration,
  type SceneBuildContext,
  type StageSceneModule,
} from './helpers';
import { createDigitalWorldScene } from './DigitalWorldScene';
import { createQuantumComputerScene } from './QuantumComputerScene';
import { createShorAlgorithmScene } from './ShorAlgorithmScene';
import { createCryptographicDependencyGraph } from './CryptographicDependencyGraph';
import { createHNDLVisualization } from './HNDLVisualization';
import { createQuantumExposureGraphScene } from './QuantumExposureGraph';
import { createPQCMigrationScene } from './PQCMigrationScene';
import { createSecureInfrastructureScene } from './SecureInfrastructureScene';

export function detectWebGLSupport(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export class QuantumWorldEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private fog: THREE.FogExp2;
  private textures: ProceduralTextures;
  private mats: MaterialLibrary;
  private ownedGeos: THREE.BufferGeometry[] = [];
  private stages: StageSceneModule[] = [];
  private registrations = new Map<string, InteractiveRegistration>();
  private hitMeshes: THREE.Object3D[] = [];
  private campusStream: { update: (t: number, s?: number) => void } | null = null;

  private isSoftwareGl: boolean;
  private quality: QualityLevel = 'auto';
  private reducedMotion = false;
  private wheelBehavior: WheelBehavior = 'zoom';
  private pausedForOverlay = false;

  private activeStage: StageId = 0;
  private viewMode: ViewMode = 'walkthrough';
  private switches!: SimulationSwitches;
  private params!: InteractiveSimParams;
  private showPins = true;

  // Camera transition state (damped, canceled on arrival or OrbitControls start)
  private camTransitionActive = false;
  private camGoalPos = new THREE.Vector3();
  private camGoalTarget = new THREE.Vector3();
  private fogGoalDensity = 0.011;

  // Input state
  private keys = new Set<string>();
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private lastRaycastAt = 0;
  private lastWheelStepAt = 0;
  private hoveredId: string | null = null;

  // Loop & pacing state
  private disposed = false;
  private frameId = 0;
  private lastNow = performance.now();
  private elapsed = 0;
  private renderBusy = false;
  private renderDirty = false;
  private migrationProgressInternal = 0;
  private lastMigrationSyncAt = 0;
  private shorTimer = 0;
  private resizeObserver: ResizeObserver;
  private pinBuffer: ProjectedPin[] = [];

  constructor(
    container: HTMLElement,
    initialSwitches: SimulationSwitches,
    initialParams: InteractiveSimParams,
    reducedMotion: boolean,
    isSoftwareGl: boolean,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.switches = { ...initialSwitches };
    this.params = { ...initialParams };
    this.migrationProgressInternal = initialParams.migrationProgress;
    this.reducedMotion = reducedMotion;
    this.isSoftwareGl = isSoftwareGl;

    this.callbacks.onLoadProgress(12);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = !isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050a14);
    this.fog = new THREE.FogExp2(0x050a14, 0.011);
    this.scene.fog = this.fog;

    // Mandatory studio environment reflections (RoomEnvironment) on EVERY device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const s0 = STAGES[0];
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.25, 420);
    this.camera.position.set(s0.cameraPos.x, s0.cameraPos.y, s0.cameraPos.z);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(s0.cameraTarget.x, s0.cameraTarget.y, s0.cameraTarget.z);
    this.controls.enableDamping = !isSoftwareGl && !reducedMotion;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 175;
    this.controls.update();

    this.raycaster.layers.set(RAYCAST_LAYER);

    // 3-point warm/cool enterprise lighting rig (same intensities on GPU & software WebGL)
    const hemi = new THREE.HemisphereLight(0x5eb8e8, 0x0b1224, 0.95);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(36, 58, 34);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 220;
    const d = 95;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9d6bff, 1.3);
    rimLight.position.set(-48, 32, -44);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    fillLight.position.set(-30, 18, 52);
    this.scene.add(fillLight);

    this.callbacks.onLoadProgress(28);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.mats = createMaterialLibrary(this.textures, isSoftwareGl);

    const buildCtx: SceneBuildContext = {
      mats: this.mats,
      textures: this.textures,
      trackGeo: <T extends THREE.BufferGeometry>(g: T): T => {
        this.ownedGeos.push(g);
        return g;
      },
      registerHotspot: (reg: InteractiveRegistration) => {
        this.registrations.set(reg.hotspotId, reg);
        this.hitMeshes.push(reg.hitMesh);
      },
    };

    // Sky dome & expansive campus floor plane
    const sky = new THREE.Mesh(buildCtx.trackGeo(new THREE.SphereGeometry(290, 28, 18)), this.mats.createSkyDomeShader());
    this.scene.add(sky);

    const floorMat = this.mats.track(
      new THREE.MeshStandardMaterial({
        map: this.textures.floorGrid,
        roughness: 0.85,
        metalness: 0.2,
      }),
    );
    const floor = new THREE.Mesh(buildCtx.trackGeo(new THREE.PlaneGeometry(520, 520)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Subtle atmospheric quantum dust field (deterministic, sparse, purposeful depth)
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < starCount; i++) {
      const a = rand() * Math.PI * 2;
      const r = 18 + rand() * 145;
      starPos[i * 3] = Math.cos(a) * r;
      starPos[i * 3 + 1] = 2 + rand() * 44;
      starPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const starGeo = buildCtx.trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = this.mats.track(
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.42, transparent: true, opacity: 0.55, sizeAttenuation: true }),
    );
    this.scene.add(new THREE.Points(starGeo, starMat));

    this.callbacks.onLoadProgress(44);

    // Build all 8 interconnected 3D environments
    const factories = [
      createDigitalWorldScene,
      createQuantumComputerScene,
      createShorAlgorithmScene,
      createCryptographicDependencyGraph,
      createHNDLVisualization,
      createQuantumExposureGraphScene,
      createPQCMigrationScene,
      createSecureInfrastructureScene,
    ];

    factories.forEach((fn, idx) => {
      const c = STAGES[idx].center;
      const mod = fn(buildCtx, new THREE.Vector3(c.x, c.y, c.z));
      this.stages.push(mod);
      this.scene.add(mod.group);
      this.callbacks.onLoadProgress(48 + Math.round(((idx + 1) / factories.length) * 38));
    });

    // Inter-stage glowing campus fiber conduits forming a continuous guided journey loop
    const conduitPairs: Array<[THREE.Vector3, THREE.Vector3, number]> = [];
    for (let i = 0; i < STAGES.length; i++) {
      const a = STAGES[i].center;
      const b = STAGES[(i + 1) % STAGES.length].center;
      const va = new THREE.Vector3(a.x, 0.5, a.z);
      const vb = new THREE.Vector3(b.x, 0.5, b.z);
      const dir = vb.clone().sub(va).normalize();
      conduitPairs.push([va.addScaledVector(dir, 13.8), vb.addScaledVector(dir, -13.8), 2.8]);
    }
    const { group: campusGroup, stream } = createPacketStream(buildCtx, conduitPairs, 3, 0x38bdf8, 0.14, 0.34);
    this.scene.add(campusGroup);
    this.campusStream = stream;

    // GPU Post-Processing (calibrated subtle UnrealBloomPass + OutputPass; skipped on software WebGL)
    if (!isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
        0.36, // subtle enterprise glow
        0.35,
        0.88,
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // Bind events
    this.controls.addEventListener('start', this.handleControlStart);
    this.controls.addEventListener('change', this.handleControlChange);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.handleContextLost, false);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored, false);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Pre-warm shaders on GPU only
    if (!isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Initial tick so packets/matrices are populated before frame 1
    this.stepSimulation(0.016);
    this.callbacks.onLoadProgress(100);
    this.callbacks.onReady(isSoftwareGl);

    if (this.reducedMotion) {
      this.requestRender();
    } else {
      this.tick();
    }
  }

  public setStage(stageId: StageId, viewMode: ViewMode = 'walkthrough'): void {
    this.activeStage = stageId;
    this.viewMode = viewMode;
    this.pausedForOverlay = viewMode === 'architecture';

    if (viewMode === 'overview') {
      this.camGoalPos.set(OVERVIEW_CAMERA.pos.x, OVERVIEW_CAMERA.pos.y, OVERVIEW_CAMERA.pos.z);
      this.camGoalTarget.set(OVERVIEW_CAMERA.target.x, OVERVIEW_CAMERA.target.y, OVERVIEW_CAMERA.target.z);
      this.fogGoalDensity = 0.0026;
    } else {
      const st = STAGES[stageId];
      this.camGoalPos.set(st.cameraPos.x, st.cameraPos.y, st.cameraPos.z);
      this.camGoalTarget.set(st.cameraTarget.x, st.cameraTarget.y, st.cameraTarget.z);
      this.fogGoalDensity = 0.011;
    }

    if (this.reducedMotion) {
      this.camera.position.copy(this.camGoalPos);
      this.controls.target.copy(this.camGoalTarget);
      this.fog.density = this.fogGoalDensity;
      this.camTransitionActive = false;
      this.controls.update();
      this.requestRender();
    } else {
      this.camTransitionActive = true;
      if (this.pausedForOverlay) return;
      if (this.frameId === 0) this.tick();
    }
  }

  public focusHotspot(hotspotId: string): void {
    const reg = this.registrations.get(hotspotId);
    if (!reg) return;
    reg.hitMesh.getWorldPosition(_v1);
    this.camGoalTarget.copy(_v1);
    const dir = this.camera.position.clone().sub(this.controls.target);
    if (dir.lengthSq() < 0.001) dir.set(0.6, 0.5, 0.8);
    dir.normalize();
    dir.y = Math.max(dir.y, 0.34);
    dir.normalize();
    this.camGoalPos.copy(_v1).addScaledVector(dir, reg.focusDistance);
    this.fogGoalDensity = 0.01;
    if (this.reducedMotion) {
      this.camera.position.copy(this.camGoalPos);
      this.controls.target.copy(this.camGoalTarget);
      this.controls.update();
      this.requestRender();
    } else {
      this.camTransitionActive = true;
    }
  }

  public updateState(
    switches: SimulationSwitches,
    params: InteractiveSimParams,
    quality: QualityLevel,
    reducedMotion: boolean,
    wheelBehavior: WheelBehavior,
    showPins: boolean,
    pausedForOverlay: boolean,
  ): void {
    this.switches = { ...switches };
    // Sync external rollback / slider jump when not running or differs markedly
    if (!params.migrationRunning || Math.abs(params.migrationProgress - this.migrationProgressInternal) > 0.12) {
      this.migrationProgressInternal = params.migrationProgress;
    }
    this.params = { ...params };
    this.wheelBehavior = wheelBehavior;
    this.showPins = showPins;
    this.pausedForOverlay = pausedForOverlay;

    if (quality !== this.quality) {
      this.quality = quality;
      this.applyQuality();
    }

    if (reducedMotion !== this.reducedMotion) {
      this.reducedMotion = reducedMotion;
      this.controls.enableDamping = !this.isSoftwareGl && !reducedMotion;
      this.stopLoop();
      if (reducedMotion) {
        this.requestRender();
      } else {
        this.lastNow = performance.now();
        this.tick();
      }
    } else if (this.reducedMotion) {
      this.requestRender();
    }
  }

  public resetCamera(): void {
    this.setStage(this.activeStage, this.viewMode === 'architecture' ? 'walkthrough' : this.viewMode);
  }

  private applyQuality(): void {
    if (this.isSoftwareGl) return;
    const dpr = window.devicePixelRatio || 1;
    if (this.quality === 'balanced') {
      this.renderer.setPixelRatio(1);
      if (this.bloomPass) this.bloomPass.enabled = false;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      if (this.bloomPass) this.bloomPass.enabled = true;
    }
    this.handleResize();
  }

  private handleControlStart = () => {
    this.camTransitionActive = false;
  };

  private handleControlChange = () => {
    if (this.reducedMotion) {
      this.requestRender();
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // dragged, not clicked
    const id = this.pickHotspot(e.clientX, e.clientY);
    if (id) {
      this.callbacks.onHotspotSelect(id);
      this.focusHotspot(id);
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastRaycastAt < 55) return;
    this.lastRaycastAt = now;
    const id = this.pickHotspot(e.clientX, e.clientY);
    if (id !== this.hoveredId) {
      this.hoveredId = id;
      this.renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.wheelBehavior === 'stages' || e.shiftKey) {
      const now = performance.now();
      if (now - this.lastWheelStepAt < 480) return;
      if (Math.abs(e.deltaY) < 18) return;
      this.lastWheelStepAt = now;
      this.callbacks.onStageWheelStep(e.deltaY > 0 ? 1 : -1);
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.stopLoop();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost(false);
    if (this.reducedMotion) this.requestRender();
    else this.tick();
  };

  private pickHotspot(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length === 0) return null;
    const hitObj = hits[0].object;
    return typeof hitObj.userData.hotspotId === 'string' ? hitObj.userData.hotspotId : null;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
    }
    if (this.reducedMotion) this.requestRender();
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Advance migration progress imperatively (sync throttled to React UI)
    if (this.params.migrationRunning) {
      this.migrationProgressInternal = Math.min(1, this.migrationProgressInternal + dt * 0.14);
      const finished = this.migrationProgressInternal >= 1;
      const now = performance.now();
      if (finished || now - this.lastMigrationSyncAt > 120) {
        this.lastMigrationSyncAt = now;
        this.params.migrationProgress = this.migrationProgressInternal;
        if (finished) this.params.migrationRunning = false;
        this.callbacks.onMigrationProgressSync(this.migrationProgressInternal, !finished);
      }
    }

    // Auto-play Shor's algorithm step cadence
    if (this.activeStage === 2 && this.params.shorAutoPlay) {
      this.shorTimer += dt;
      if (this.shorTimer > 2.3) {
        this.shorTimer = 0;
        const next = (this.params.shorStep + 1) % 5;
        this.params.shorStep = next;
        this.callbacks.onShorStepSync(next);
      }
    } else {
      this.shorTimer = 0;
    }

    // Smooth camera preset damping
    if (this.camTransitionActive) {
      const lambda = 4.2;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camGoalPos.x, lambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camGoalPos.y, lambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camGoalPos.z, lambda, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camGoalTarget.x, lambda, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camGoalTarget.y, lambda, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camGoalTarget.z, lambda, dt);

      if (
        this.camera.position.distanceToSquared(this.camGoalPos) < 0.015 &&
        this.controls.target.distanceToSquared(this.camGoalTarget) < 0.015
      ) {
        this.camera.position.copy(this.camGoalPos);
        this.controls.target.copy(this.camGoalTarget);
        this.camTransitionActive = false;
      }
    }

    // WASD smooth camera-relative horizontal panning
    const fwd = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const right = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    if (fwd !== 0 || right !== 0) {
      this.camTransitionActive = false;
      const panSpeed = (this.viewMode === 'overview' ? 42 : 14) * dt;
      this.camera.getWorldDirection(_v1);
      _v1.y = 0;
      if (_v1.lengthSq() > 0.0001) _v1.normalize();
      _v2.crossVectors(_v1, THREE.Object3D.DEFAULT_UP).normalize();
      const dx = (_v1.x * fwd + _v2.x * right) * panSpeed;
      const dz = (_v1.z * fwd + _v2.z * right) * panSpeed;
      this.camera.position.x += dx;
      this.camera.position.z += dz;
      this.controls.target.x += dx;
      this.controls.target.z += dz;
    }

    this.fog.density = THREE.MathUtils.damp(this.fog.density, this.fogGoalDensity, 3.2, dt);

    // Keep enableZoom synced with wheelBehavior
    this.controls.enableZoom = this.wheelBehavior === 'zoom';
    this.controls.update();

    // Update all 8 stage modules
    for (let i = 0; i < this.stages.length; i++) {
      this.stages[i].update(this.elapsed, dt, this.switches, this.params, i === this.activeStage);
    }

    if (this.campusStream) {
      this.campusStream.update(this.elapsed, 0.09);
    }

    // Project featured hotspot pins for the active stage (imperative callback, no React setState)
    this.projectActivePins();

    // Sync camera coordinates to minimap ref
    this.camera.getWorldDirection(_v1);
    const yaw = Math.atan2(_v1.x, _v1.z);
    this.callbacks.onCameraMinimapSync(this.controls.target.x, this.controls.target.z, yaw);
  }

  private projectActivePins(): void {
    this.pinBuffer.length = 0;
    if (!this.showPins || this.viewMode !== 'walkthrough') {
      this.callbacks.onPinProject(this.pinBuffer);
      return;
    }
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w <= 0 || h <= 0) return;

    this.registrations.forEach((reg, id) => {
      const data = HOTSPOTS[id];
      if (!data || !data.isPinFeatured || data.stageId !== this.activeStage) return;
      reg.hitMesh.getWorldPosition(_v1);
      // Offset pin smoothly above object bounding box center
      const geom = (reg.hitMesh as THREE.Mesh).geometry;
      if (geom && geom.boundingBox === null) geom.computeBoundingBox();
      const halfH = geom?.boundingBox ? (geom.boundingBox.max.y - geom.boundingBox.min.y) * 0.42 : 1.5;
      _v1.y += halfH;
      _v1.project(this.camera);

      const inFront = _v1.z >= -1 && _v1.z <= 1;
      const sx = ((_v1.x + 1) * 0.5) * w;
      const sy = (-(_v1.y - 1) * 0.5) * h;
      const inBounds = inFront && sx > 40 && sx < w - 40 && sy > 76 && sy < h - 165;
      this.pinBuffer.push({
        id,
        label: data.name,
        x: sx,
        y: sy,
        visible: inBounds,
        risk: data.risk,
      });
    });

    this.callbacks.onPinProject(this.pinBuffer);
  }

  private renderFrame(): void {
    if (this.isSoftwareGl || !this.composer) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  private afterDraw(cb: () => void): void {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private tick = () => {
    if (this.disposed || this.reducedMotion) {
      this.frameId = 0;
      return;
    }
    const now = performance.now();
    const dt = Math.min((now - this.lastNow) / 1000, 0.08);
    this.lastNow = now;

    if (this.pausedForOverlay) {
      this.frameId = window.setTimeout(this.tick, 220);
      return;
    }

    this.stepSimulation(dt);
    this.renderFrame();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public requestRender(): void {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      this.renderDirty = false;
      if (!this.disposed && !this.pausedForOverlay) {
        this.stepSimulation(0.016);
        this.renderFrame();
      }
      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty && !this.disposed) this.requestRender();
      };
      if (this.isSoftwareGl) this.afterDraw(done);
      else done();
    });
  }

  private stopLoop(): void {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.frameId = 0;
    this.renderBusy = false;
    this.renderDirty = false;
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    this.resizeObserver.disconnect();

    this.controls.removeEventListener('start', this.handleControlStart);
    this.controls.removeEventListener('change', this.handleControlChange);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);

    this.controls.dispose();
    if (this.composer) {
      this.composer.dispose();
    }
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
    }
    disposeObject3D(this.scene);
    this.ownedGeos.forEach((g) => g.dispose());
    this.ownedGeos.length = 0;
    this.mats.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
