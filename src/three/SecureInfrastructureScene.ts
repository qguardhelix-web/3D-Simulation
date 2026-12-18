import * as THREE from 'three';
import {
  attachHitProxy,
  buildStagePlatform,
  createHolographicPlate,
  createPacketStream,
  type SceneBuildContext,
  type StageSceneModule,
} from './helpers';
import {
  buildApiMesh,
  buildCertSpire,
  buildCloudCluster,
  buildCryptoLibChip,
  buildDatabaseVault,
  buildGatewayArch,
  buildRepoVault,
  buildServerCluster,
  buildUserTerminals,
  buildVendorDock,
  buildWebAppPortal,
  type InfraBuildingResult,
} from './DigitalWorldScene';
import { createQuantumCore } from './QuantumCore';

/**
 * NODE 7 — Quantum-Resilient Digital Infrastructure
 * Upgraded isometric twin of Node 0 anchored by the QuantumCore and encircled by a
 * translucent geodesic Fresnel hexagonal cryptographic-agility shield dome.
 * Supports instant Before / After comparison toggle.
 */
export function createSecureInfrastructureScene(ctx: SceneBuildContext, origin: THREE.Vector3): StageSceneModule {
  const group = new THREE.Group();
  group.position.copy(origin);

  const { group: plat, rimMat, deckY } = buildStagePlatform(ctx, 14.2, 0x06b6d4, 48);
  group.add(plat);

  // Central Quantum Helix Core
  const core = createQuantumCore(ctx, 1.02);
  core.group.position.set(0, deckY, 0);
  group.add(core.group);
  attachHitProxy(ctx, core.group, 'n7-core', [4.2, 6.8, 4.2], new THREE.Vector3(0, 3.4, 0), origin, 13.5, core.highlightMeshes, 3.8);

  // Mirror Node 0's silhouette so before/after visual contrast is immediately recognizable
  const defs: Array<{
    x: number;
    z: number;
    rot: number;
    builder: (c: SceneBuildContext, hex: number) => InfraBuildingResult;
  }> = [
    { x: -5.4, z: -6.4, rot: 0.55, builder: buildServerCluster },
    { x: 5.0, z: -6.9, rot: -0.45, builder: buildCloudCluster },
    { x: 9.2, z: -1.8, rot: -1.2, builder: buildDatabaseVault },
    { x: 7.6, z: 5.4, rot: -2.2, builder: buildWebAppPortal },
    { x: 2.0, z: 9.0, rot: Math.PI, builder: buildApiMesh },
    { x: -4.8, z: 8.4, rot: 2.55, builder: buildGatewayArch },
    { x: -9.4, z: 3.4, rot: 1.9, builder: buildCertSpire },
    { x: -9.6, z: -2.4, rot: 1.25, builder: buildRepoVault },
    { x: -0.2, z: -10.0, rot: 0, builder: buildVendorDock },
    { x: -4.6, z: 2.6, rot: 0.4, builder: buildCryptoLibChip },
    { x: 4.6, z: 2.0, rot: -0.9, builder: buildUserTerminals },
  ];

  const buildings: InfraBuildingResult[] = [];
  const hubPt = new THREE.Vector3(0, deckY + 2.8, 0);
  const pairs: Array<[THREE.Vector3, THREE.Vector3, number]> = [];

  defs.forEach((d, i) => {
    const res = d.builder(ctx, i % 3 === 0 ? 0x22d3ee : i % 3 === 1 ? 0x38bdf8 : 0x818cf8);
    res.group.position.set(d.x, deckY, d.z);
    res.group.rotation.y = d.rot;
    group.add(res.group);
    buildings.push(res);
    pairs.push([hubPt, new THREE.Vector3(d.x, deckY + res.linkPoint.y, d.z), 2.0]);
  });

  // Twin perimeter resilience packet ring
  for (let i = 0; i < 8; i++) {
    const a = defs[i];
    const b = defs[(i + 1) % 8];
    pairs.push([
      new THREE.Vector3(a.x, deckY + 2.6, a.z),
      new THREE.Vector3(b.x, deckY + 2.6, b.z),
      1.6,
    ]);
  }

  const { group: streamGroup, stream } = createPacketStream(ctx, pairs, 2, 0x22d3ee, 0.036, 0.12);
  group.add(streamGroup);

  // Geodesic Hexagonal Cryptographic-Agility Shield Dome
  const domeMat = ctx.mats.createHexShieldShader();
  const domeGeo = ctx.trackGeo(new THREE.SphereGeometry(13.2, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.position.y = deckY - 0.1;
  dome.renderOrder = 5;
  group.add(dome);

  const shieldCrown = createHolographicPlate(
    ctx,
    'QUANTUM-READY ARCHITECTURE',
    'ML-KEM · ML-DSA · SLH-DSA · AES-256-GCM',
    '#22d3ee',
    6.4,
    1.3,
    ['Simulated validation · Continuous agility'],
  );
  shieldCrown.position.set(0, deckY + 9.2, 0);
  group.add(shieldCrown);

  attachHitProxy(ctx, group, 'n7-shield', [6.4, 2.2, 2.0], new THREE.Vector3(0, deckY + 9.2, 0), new THREE.Vector3(0, 0, 0), 18, [], 1.2);

  const accentLight = new THREE.PointLight(0x22d3ee, 10, 28, 1.5);
  accentLight.position.set(0, deckY + 4.5, 0);
  group.add(accentLight);

  const tmp = new THREE.Color();

  const update: StageSceneModule['update'] = (time, dt, switches, params) => {
    const showBefore = params.compareBeforeAfter === 'before' || !switches.secureInfrastructure;
    core.update(time, dt, showBefore ? 'threat' : 'resilient', showBefore ? 0.8 : 1.15);

    domeMat.uniforms.uTime.value = time;
    const targetDomeOpacity = showBefore ? 0.0 : 0.62;
    domeMat.uniforms.uOpacity.value = THREE.MathUtils.damp(domeMat.uniforms.uOpacity.value, targetDomeOpacity, 4.5, dt);
    dome.visible = domeMat.uniforms.uOpacity.value > 0.01;

    const blend = 1 - Math.exp(-4.5 * Math.min(dt, 0.1));
    buildings.forEach((b, i) => {
      const hex = showBefore ? (i % 3 === 0 ? 0xef4444 : 0xf59e0b) : i % 3 === 0 ? 0x22d3ee : i % 3 === 1 ? 0x38bdf8 : 0x818cf8;
      tmp.setHex(hex);
      b.accentMat.color.lerp(tmp, blend);
      b.accentMat.emissive.lerp(tmp, blend);
    });

    const streamHex = showBefore ? 0xf59e0b : 0x22d3ee;
    stream.setColorHex(streamHex);
    stream.update(time, showBefore ? 0.18 : 0.32);

    tmp.setHex(showBefore ? 0xef4444 : 0x06b6d4);
    rimMat.color.lerp(tmp, blend);
    rimMat.emissive.lerp(tmp, blend);
    accentLight.color.lerp(tmp, blend);
  };

  return { group, update, getAccentLight: () => accentLight };
}
