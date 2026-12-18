import * as THREE from 'three';
import {
  _dummy,
  addContactShadow,
  createHolographicPlate,
  createPolygonShape,
  type SceneBuildContext,
} from './helpers';

export type CoreMode = 'discovery' | 'threat' | 'migrating' | 'resilient';

export interface QuantumCoreHandle {
  group: THREE.Group;
  update: (time: number, dt: number, mode: CoreMode, intensity?: number) => void;
  highlightMeshes: THREE.Mesh[];
}

/**
 * Reusable QGUARD HELIX Quantum Core:
 * Stepped beveled octagonal pedestal, twin helical strands with instanced rung bridges,
 * 3 counter-rotating gyroscopic titanium/emissive rings, Fresnel crystalline qubit nucleus,
 * 6 orbiting qubit nodes, and circulating particle constellation.
 */
export function createQuantumCore(ctx: SceneBuildContext, scale = 1.0): QuantumCoreHandle {
  const group = new THREE.Group();
  group.scale.setScalar(scale);
  const highlightMeshes: THREE.Mesh[] = [];

  addContactShadow(group, ctx.mats, 2.7, 0, 0, 0.02);

  // 1. Stepped beveled octagonal pedestal (ExtrudeGeometry)
  const octShape = createPolygonShape(8, 2.15, Math.PI / 8);
  const pedGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(octShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.12,
      bevelSegments: 2,
    }),
  );
  pedGeo.rotateX(-Math.PI / 2);
  const ped = new THREE.Mesh(pedGeo, ctx.mats.obsidianMatte);
  ped.position.y = 0.08;
  ped.castShadow = true;
  ped.receiveShadow = true;
  group.add(ped);

  // 2. Lathe-turned titanium emitter collar
  const collarPts = [
    new THREE.Vector2(1.55, 0),
    new THREE.Vector2(1.42, 0.32),
    new THREE.Vector2(1.12, 0.44),
    new THREE.Vector2(1.18, 0.58),
    new THREE.Vector2(0.85, 0.64),
    new THREE.Vector2(0.85, 0.42),
    new THREE.Vector2(0.01, 0.42),
  ];
  const collarGeo = ctx.trackGeo(new THREE.LatheGeometry(collarPts, 32));
  const collar = new THREE.Mesh(collarGeo, ctx.mats.titaniumBrushed);
  collar.position.y = 0.56;
  collar.castShadow = true;
  group.add(collar);
  highlightMeshes.push(collar);

  // Reactive emissive materials owned by this core instance
  const strandAMat = ctx.mats.createEmissive(0x22d3ee, 1.85);
  const strandBMat = ctx.mats.createEmissive(0xa855f7, 1.85);
  const ringAccentMat = ctx.mats.createEmissive(0x38bdf8, 1.65);

  const emitterRing = new THREE.Mesh(
    ctx.trackGeo(new THREE.TorusGeometry(1.36, 0.045, 10, 48)),
    strandAMat,
  );
  emitterRing.rotation.x = Math.PI / 2;
  emitterRing.position.y = 0.92;
  group.add(emitterRing);

  // 3. Rotating double-helix assembly
  const helixGroup = new THREE.Group();
  helixGroup.position.y = 1.35;
  group.add(helixGroup);

  const helixHeight = 4.6;
  const helixRadius = 0.78;
  const turns = 1.85;
  const samples = 56;
  const ptsA: THREE.Vector3[] = [];
  const ptsB: THREE.Vector3[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const angle = t * Math.PI * 2 * turns;
    const y = t * helixHeight;
    ptsA.push(new THREE.Vector3(Math.cos(angle) * helixRadius, y, Math.sin(angle) * helixRadius));
    ptsB.push(new THREE.Vector3(-Math.cos(angle) * helixRadius, y, -Math.sin(angle) * helixRadius));
  }
  const curveA = new THREE.CatmullRomCurve3(ptsA);
  const curveB = new THREE.CatmullRomCurve3(ptsB);

  const strandA = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(curveA, 72, 0.068, 10, false)), strandAMat);
  const strandB = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(curveB, 72, 0.068, 10, false)), strandBMat);
  helixGroup.add(strandA, strandB);
  highlightMeshes.push(strandA, strandB);

  // Cryptographic base-pair rung bridges (InstancedMesh)
  const rungCount = 14;
  const rungGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.022, 0.022, helixRadius * 1.92, 6));
  rungGeo.rotateZ(Math.PI / 2);
  const rungs = new THREE.InstancedMesh(rungGeo, ctx.mats.silverChrome, rungCount);
  for (let i = 0; i < rungCount; i++) {
    const t = (i + 0.5) / rungCount;
    const angle = t * Math.PI * 2 * turns;
    _dummy.position.set(0, t * helixHeight, 0);
    _dummy.rotation.set(0, -angle, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    rungs.setMatrixAt(i, _dummy.matrix);
  }
  rungs.instanceMatrix.needsUpdate = true;
  rungs.computeBoundingSphere();
  helixGroup.add(rungs);

  // 4. Central Fresnel crystalline nucleus
  const centerY = 3.65;
  const nucleusShader = ctx.mats.createFresnelShader(0x0c4a6e, 0x22d3ee, 0.9, 2.2);
  const nucleus = new THREE.Mesh(ctx.trackGeo(new THREE.IcosahedronGeometry(0.62, 2)), nucleusShader);
  nucleus.position.y = centerY;
  group.add(nucleus);

  const innerCrystal = new THREE.Mesh(
    ctx.trackGeo(new THREE.OctahedronGeometry(0.36, 0)),
    ctx.mats.emissiveWhite,
  );
  innerCrystal.position.y = centerY;
  group.add(innerCrystal);

  // 5. Three nested gyroscopic precision quantum rings
  const makeGyroRing = (r: number, tube: number, inlayMat: THREE.Material) => {
    const rg = new THREE.Group();
    rg.position.y = centerY;
    const outer = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(r, tube, 10, 64)), ctx.mats.titaniumBrushed);
    const inlay = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(r * 0.96, tube * 0.42, 8, 64)), inlayMat);
    rg.add(outer, inlay);
    group.add(rg);
    return rg;
  };

  const ring1 = makeGyroRing(1.62, 0.055, strandAMat);
  const ring2 = makeGyroRing(2.12, 0.048, strandBMat);
  const ring3 = makeGyroRing(2.62, 0.04, ringAccentMat);
  ring1.rotation.set(0.45, 0, 0.25);
  ring2.rotation.set(-0.65, 0.4, -0.3);
  ring3.rotation.set(1.1, -0.3, 0.5);

  // 6. Six orbiting qubit nodes with equatorial micro-rings
  const qubitOrbit = new THREE.Group();
  qubitOrbit.position.y = centerY;
  group.add(qubitOrbit);
  const qubitNodes: THREE.Group[] = [];
  const qSphereGeo = ctx.trackGeo(new THREE.SphereGeometry(0.14, 14, 14));
  const qRingGeo = ctx.trackGeo(new THREE.TorusGeometry(0.24, 0.016, 6, 24));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const qg = new THREE.Group();
    qg.position.set(Math.cos(a) * 2.05, Math.sin(a * 2) * 0.65, Math.sin(a) * 2.05);
    const sp = new THREE.Mesh(qSphereGeo, i % 2 === 0 ? strandAMat : strandBMat);
    const rr = new THREE.Mesh(qRingGeo, ctx.mats.silverChrome);
    rr.rotation.x = Math.PI / 3;
    qg.add(sp, rr);
    qubitOrbit.add(qg);
    qubitNodes.push(qg);
  }

  // 7. Crown stabilizer halo
  const crown = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.92, 0.042, 8, 40)), ctx.mats.titaniumBrushed);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 6.2;
  group.add(crown);

  // 8. Orbiting instanced quantum particles
  const pCount = 48;
  const pGeo = ctx.trackGeo(new THREE.OctahedronGeometry(0.055, 0));
  const particles = new THREE.InstancedMesh(pGeo, ringAccentMat, pCount);
  particles.frustumCulled = false;
  group.add(particles);

  // 9. Two crisp floating orbital cryptographic plates
  const plateA = createHolographicPlate(ctx, 'ML-KEM · ML-DSA', 'FIPS 203 / 204', '#22d3ee', 1.65, 0.68);
  const plateB = createHolographicPlate(ctx, 'SHA-384 · AES-256', 'CRYPTO AGILITY', '#a855f7', 1.65, 0.68);
  const plateOrbit = new THREE.Group();
  plateOrbit.position.y = centerY + 1.1;
  plateA.position.set(3.05, 0.25, 0);
  plateB.position.set(-3.05, -0.25, 0);
  plateB.rotation.y = Math.PI;
  plateOrbit.add(plateA, plateB);
  group.add(plateOrbit);

  const colorTargets: Record<CoreMode, { a: number; b: number; c: number }> = {
    discovery: { a: 0x22d3ee, b: 0xa855f7, c: 0x38bdf8 },
    threat: { a: 0xef4444, b: 0xf59e0b, c: 0xfb7185 },
    migrating: { a: 0xa855f7, b: 0x22d3ee, c: 0xc084fc },
    resilient: { a: 0x06b6d4, b: 0x38bdf8, c: 0x818cf8 },
  };
  const tmpA = new THREE.Color();
  const tmpB = new THREE.Color();
  const tmpC = new THREE.Color();

  const update = (time: number, dt: number, mode: CoreMode, intensity = 1.0) => {
    const tgt = colorTargets[mode];
    const blend = 1 - Math.exp(-3.5 * Math.min(dt, 0.1));
    tmpA.setHex(tgt.a);
    tmpB.setHex(tgt.b);
    tmpC.setHex(tgt.c);
    strandAMat.color.lerp(tmpA, blend);
    strandAMat.emissive.lerp(tmpA, blend);
    strandBMat.color.lerp(tmpB, blend);
    strandBMat.emissive.lerp(tmpB, blend);
    ringAccentMat.color.lerp(tmpC, blend);
    ringAccentMat.emissive.lerp(tmpC, blend);
    nucleusShader.uniforms.uRimColor.value.lerp(tmpA, blend);
    nucleusShader.uniforms.uTime.value = time;

    const speedMul = mode === 'migrating' ? 1.75 : mode === 'threat' ? 1.35 : 0.9;
    helixGroup.rotation.y += dt * 0.55 * speedMul;
    innerCrystal.rotation.y -= dt * 1.1 * speedMul;
    innerCrystal.rotation.x += dt * 0.7 * speedMul;

    ring1.rotation.z += dt * 0.42 * speedMul;
    ring1.rotation.x = 0.45 + Math.sin(time * 0.6) * 0.12;
    ring2.rotation.y -= dt * 0.34 * speedMul;
    ring3.rotation.z -= dt * 0.22 * speedMul;
    ring3.rotation.y += dt * 0.18 * speedMul;

    qubitOrbit.rotation.y += dt * 0.28 * speedMul;
    plateOrbit.rotation.y -= dt * 0.16;

    for (let i = 0; i < qubitNodes.length; i++) {
      qubitNodes[i].rotation.y = time * 1.4 + i;
    }

    for (let i = 0; i < pCount; i++) {
      const f = i / pCount;
      const a = f * Math.PI * 2 + time * (0.28 + (i % 5) * 0.06) * speedMul;
      const r = 1.4 + ((i * 37) % 10) * 0.19 + Math.sin(time * 1.3 + i) * 0.12;
      const y = 1.2 + ((f * 5.2 + time * 0.18) % 5.0);
      _dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      _dummy.rotation.set(time + i, time * 1.3, 0);
      _dummy.scale.setScalar((0.6 + 0.5 * Math.sin(time * 2.5 + i)) * intensity);
      _dummy.updateMatrix();
      particles.setMatrixAt(i, _dummy.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
  };

  return { group, update, highlightMeshes };
}
