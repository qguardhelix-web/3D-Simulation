import * as THREE from 'three';
import { DISCOVERY_ENGINES, EXPOSURE_GRAPH_EDGES, EXPOSURE_GRAPH_NODES } from '../data/simulationData';
import {
  attachHitProxy,
  buildStagePlatform,
  createHolographicPlate,
  createHolographicSprite,
  type SceneBuildContext,
  type StageSceneModule,
} from './helpers';
import { createQuantumCore } from './QuantumCore';

/**
 * NODE 5 — QGUARD HELIX Discovery & Quantum Risk Assessment
 * Center: full QuantumCore. Ring: 6 holographic engine pylons with sweeping scan lasers.
 * Upper canopy: orbiting 3D Quantum Exposure Graph linking assets, certs, algorithms & vendors.
 */
export function createQuantumExposureGraphScene(ctx: SceneBuildContext, origin: THREE.Vector3): StageSceneModule {
  const group = new THREE.Group();
  group.position.copy(origin);

  const { group: plat, deckY } = buildStagePlatform(ctx, 14.6, 0x22d3ee, 48);
  group.add(plat);

  // Central Quantum Helix Core
  const core = createQuantumCore(ctx, 1.08);
  core.group.position.set(0, deckY, 0);
  group.add(core.group);
  attachHitProxy(ctx, core.group, 'n5-core', [4.2, 6.8, 4.2], new THREE.Vector3(0, 3.4, 0), origin, 13, core.highlightMeshes, 3.8);

  // Rotating radial floor radar sweep beam
  const sweepGeo = ctx.trackGeo(new THREE.PlaneGeometry(12.2, 2.2));
  sweepGeo.translate(6.1, 0, 0);
  const sweepMat = ctx.mats.createScanBeamShader(0x22d3ee);
  const sweep = new THREE.Mesh(sweepGeo, sweepMat);
  sweep.rotation.x = -Math.PI / 2;
  sweep.position.y = deckY + 0.08;
  group.add(sweep);

  // 6 Radially Arranged Engine Pylons with Animated Scanning Lasers
  interface EnginePylonRef {
    id: string;
    laser: THREE.Mesh;
    frameMat: THREE.MeshStandardMaterial;
    linkMat: THREE.MeshStandardMaterial;
  }
  const pylons: EnginePylonRef[] = [];
  const radius = 9.8;

  DISCOVERY_ENGINES.forEach((eng, i) => {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;

    const pg = new THREE.Group();
    pg.position.set(x, deckY, z);
    pg.lookAt(0, deckY, 0);
    group.add(pg);

    const base = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(3.8, 0.36, 1.3)), ctx.mats.obsidianMatte);
    base.position.y = 0.18;
    pg.add(base);

    const frameMat = ctx.mats.createEmissive(0x22d3ee, 1.4);
    const pillarL = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.18, 4.1, 0.28)), ctx.mats.titaniumBrushed);
    pillarL.position.set(-1.72, 2.4, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 1.72;
    const topBar = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(3.75, 0.18, 0.32)), frameMat);
    topBar.position.set(0, 4.5, 0);
    pg.add(pillarL, pillarR, topBar);

    const screen = createHolographicPlate(
      ctx,
      eng.code,
      `${eng.simulatedFindings} simulated findings`,
      '#22d3ee',
      3.28,
      3.65,
      [eng.name.slice(0, 26), ...eng.sampleArtifacts.slice(0, 2).map((s) => `• ${s.slice(0, 24)}`), 'Dataset: Simulated'],
    );
    screen.position.set(0, 2.42, 0.08);
    pg.add(screen);

    // Moving horizontal scanning laser bar sweeping across pylon face
    const laser = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(3.18, 0.06, 0.14)), ctx.mats.emissiveViolet);
    laser.position.set(0, 2.4, 0.16);
    pg.add(laser);

    // Floor conduit linking pylon to central Quantum Core
    const linkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, deckY + 0.6, 0),
      new THREE.Vector3(x * 0.5, deckY + 1.15, z * 0.5),
      new THREE.Vector3(x * 0.88, deckY + 0.6, z * 0.88),
    ]);
    const linkMat = ctx.mats.createEmissive(0x22d3ee, 1.1);
    const linkTube = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(linkCurve, 18, 0.045, 6, false)), linkMat);
    group.add(linkTube);

    pylons.push({ id: eng.id, laser, frameMat, linkMat });
    attachHitProxy(ctx, pg, eng.hotspotId, [3.9, 4.8, 1.6], new THREE.Vector3(0, 2.4, 0), origin, 11, [pillarL, pillarR], i === 0 ? 2.7 : undefined);
  });

  // --- ORBITING 3D QUANTUM EXPOSURE GRAPH ---
  const graphGroup = new THREE.Group();
  graphGroup.position.set(0, deckY + 7.1, 0);
  group.add(graphGroup);

  const gNodePos = new Map<string, THREE.Vector3>();
  const gNodeMats = new Map<string, THREE.MeshStandardMaterial>();

  EXPOSURE_GRAPH_NODES.forEach((gn, idx) => {
    const angle = (idx / EXPOSURE_GRAPH_NODES.length) * Math.PI * 2;
    const gr = idx % 2 === 0 ? 6.2 : 4.3;
    const gy = ((idx % 3) - 1) * 1.1;
    const pos = new THREE.Vector3(Math.cos(angle) * gr, gy, Math.sin(angle) * gr);
    gNodePos.set(gn.id, pos);

    const hex =
      gn.risk === 'quantum-resilient'
        ? 0x06b6d4
        : gn.risk === 'partial-review'
          ? 0x38bdf8
          : 0xf59e0b;
    const mat = ctx.mats.createEmissive(hex, 1.55);
    const geo =
      gn.kind === 'algorithm'
        ? ctx.trackGeo(new THREE.OctahedronGeometry(0.42, 0))
        : gn.kind === 'certificate'
          ? ctx.trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 6))
          : ctx.trackGeo(new THREE.BoxGeometry(0.54, 0.54, 0.54));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    graphGroup.add(mesh);
    gNodeMats.set(gn.id, mat);

    const tag = createHolographicSprite(ctx, gn.label, gn.kind, `#${hex.toString(16).padStart(6, '0')}`, 2.15, 0.62);
    tag.position.set(pos.x, pos.y + 0.72, pos.z);
    graphGroup.add(tag);
  });

  const gEdgeRefs: Array<{ from: string; to: string; mat: THREE.MeshStandardMaterial }> = [];
  EXPOSURE_GRAPH_EDGES.forEach((edge) => {
    const a = gNodePos.get(edge.from);
    const b = gNodePos.get(edge.to);
    if (!a || !b) return;
    const mid = a.clone().lerp(b, 0.5);
    mid.y += 0.45;
    const mat = ctx.mats.track(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9, transparent: true, opacity: 0.55 }),
    );
    const tube = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 14, 0.025, 5, false)), mat);
    graphGroup.add(tube);
    gEdgeRefs.push({ from: edge.from, to: edge.to, mat });
  });

  const accentLight = new THREE.PointLight(0x22d3ee, 10, 26, 1.5);
  accentLight.position.set(0, deckY + 4.2, 0);
  group.add(accentLight);

  const update: StageSceneModule['update'] = (time, dt, _switches, params) => {
    core.update(time, dt, 'discovery', 1.0);
    sweep.rotation.z -= dt * 0.65;
    graphGroup.rotation.y += dt * 0.09;

    const activeEngine = DISCOVERY_ENGINES.find((e) => e.id === params.activeEngineId) ?? null;
    const relatedSet = activeEngine ? new Set(activeEngine.relatedGraphIds) : null;

    pylons.forEach((p, i) => {
      // Smooth reciprocating laser scan
      p.laser.position.y = 0.8 + (0.5 + 0.5 * Math.sin(time * 2.1 + i * 0.9)) * 3.2;
      const isSel = params.activeEngineId === p.id;
      const tInt = isSel ? 2.8 : params.activeEngineId ? 0.45 : 1.35;
      p.frameMat.emissiveIntensity = THREE.MathUtils.damp(p.frameMat.emissiveIntensity, tInt, 6, dt);
      p.linkMat.emissiveIntensity = THREE.MathUtils.damp(p.linkMat.emissiveIntensity, isSel ? 2.5 : 0.9, 6, dt);
      p.linkMat.emissive.setHex(isSel ? 0xa855f7 : 0x22d3ee);
    });

    gNodeMats.forEach((mat, id) => {
      const lit = !relatedSet || relatedSet.has(id);
      mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, lit ? 2.2 : 0.25, 6, dt);
    });

    gEdgeRefs.forEach((e) => {
      const lit = !relatedSet || relatedSet.has(e.from) || relatedSet.has(e.to);
      e.mat.opacity = THREE.MathUtils.damp(e.mat.opacity, lit ? 0.82 : 0.14, 6, dt);
      e.mat.emissive.setHex(relatedSet && lit ? 0xa855f7 : 0x38bdf8);
    });
  };

  return { group, update, getAccentLight: () => accentLight };
}
