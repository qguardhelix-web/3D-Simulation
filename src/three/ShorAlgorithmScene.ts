import * as THREE from 'three';
import {
  attachHitProxy,
  buildStagePlatform,
  createHolographicPlate,
  type SceneBuildContext,
  type StageSceneModule,
} from './helpers';
import { createRSASimulation } from './RSASimulation';
import { createECCSimulation } from './ECCSimulation';

/**
 * NODE 2 — Shor's Algorithm: RSA & ECC Threat Simulation
 * Split dual-bay holographic stage anchored by a central conceptual CRQC emitter pylon.
 */
export function createShorAlgorithmScene(ctx: SceneBuildContext, origin: THREE.Vector3): StageSceneModule {
  const group = new THREE.Group();
  group.position.copy(origin);

  const { group: plat, rimMat, deckY } = buildStagePlatform(ctx, 14.8, 0xef4444, 48);
  group.add(plat);

  // Central conceptual CRQC Quantum Period-Finding Emitter Column
  const emitter = new THREE.Group();
  emitter.position.set(0, deckY, -4.6);
  group.add(emitter);

  const base = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(1.4, 1.85, 0.55, 8)), ctx.mats.obsidianMatte);
  base.position.y = 0.275;
  const mast = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.48, 0.72, 6.4, 16)), ctx.mats.slateAnodized);
  mast.position.y = 3.7;
  mast.castShadow = true;
  const goldCollar = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.88, 0.12, 10, 32)), ctx.mats.goldCryo);
  goldCollar.rotation.x = Math.PI / 2;
  goldCollar.position.y = 6.95;

  const orbMat = ctx.mats.createFresnelShader(0x3b0764, 0xa855f7, 0.9, 2.0);
  const orb = new THREE.Mesh(ctx.trackGeo(new THREE.IcosahedronGeometry(1.05, 2)), orbMat);
  orb.position.y = 8.15;

  const ringA = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(1.55, 0.045, 8, 40)), ctx.mats.emissiveViolet);
  ringA.position.y = 8.15;
  const ringB = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(1.9, 0.035, 8, 40)), ctx.mats.titaniumBrushed);
  ringB.position.y = 8.15;
  ringB.rotation.x = Math.PI / 3;
  emitter.add(base, mast, goldCollar, orb, ringA, ringB);

  const warnPlate = createHolographicPlate(
    ctx,
    'SHOR\'S ALGORITHM',
    'Conceptual CRQC Simulation',
    '#f59e0b',
    4.6,
    1.2,
    ['Educational model · No real keys broken'],
  );
  warnPlate.position.set(0, 10.2, 0);
  emitter.add(warnPlate);

  attachHitProxy(ctx, emitter, 'n2-circuit', [3.8, 9.6, 3.8], new THREE.Vector3(0, 4.8, 0), origin, 14, [mast, goldCollar], 4.8);

  // Twin directed quantum beams toward RSA (left) and ECC (right)
  const beamMat = ctx.mats.track(
    new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  const makeBeam = (target: THREE.Vector3) => {
    const start = new THREE.Vector3(0, deckY + 8.1, -4.6);
    const curve = new THREE.CatmullRomCurve3([start, start.clone().lerp(target, 0.5).add(new THREE.Vector3(0, 1.2, 0)), target]);
    const mesh = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(curve, 24, 0.085, 8, false)), beamMat);
    group.add(mesh);
    return mesh;
  };
  const beamL = makeBeam(new THREE.Vector3(-6.2, deckY + 4.1, 1.2));
  const beamR = makeBeam(new THREE.Vector3(6.2, deckY + 3.4, 1.2));

  // Left Bay: RSA | Right Bay: ECC
  const rsa = createRSASimulation(ctx, origin, new THREE.Vector3(-6.1, deckY, 1.5));
  const ecc = createECCSimulation(ctx, origin, new THREE.Vector3(6.1, deckY, 1.5));
  group.add(rsa.group, ecc.group);

  const tmp = new THREE.Color();

  const update: StageSceneModule['update'] = (time, dt, switches, params) => {
    const step = switches.quantumThreat ? params.shorStep : Math.min(params.shorStep, 2);

    const showRsa = params.shorMode === 'both' || params.shorMode === 'rsa';
    const showEcc = params.shorMode === 'both' || params.shorMode === 'ecc';

    // Smoothly center bay when viewing solo RSA or ECC
    const targetRsaX = params.shorMode === 'rsa' ? 0 : -6.1;
    const targetEccX = params.shorMode === 'ecc' ? 0 : 6.1;
    rsa.group.position.x = THREE.MathUtils.damp(rsa.group.position.x, targetRsaX, 5.5, dt);
    ecc.group.position.x = THREE.MathUtils.damp(ecc.group.position.x, targetEccX, 5.5, dt);

    rsa.update(time, dt, step, showRsa);
    ecc.update(time, dt, step, showEcc);

    ringA.rotation.y += dt * (step >= 3 ? 2.1 : 0.45);
    ringA.rotation.z += dt * 0.35;
    ringB.rotation.x -= dt * 0.4;
    ringB.rotation.y -= dt * (step >= 3 ? 1.4 : 0.25);
    orbMat.uniforms.uTime.value = time;

    const targetBeam = step >= 3 ? 0.85 : 0.0;
    beamMat.opacity = THREE.MathUtils.damp(beamMat.opacity, targetBeam, 5, dt);
    beamMat.color.setHex(step >= 4 ? 0xef4444 : 0xa855f7);
    beamL.visible = showRsa && params.shorMode === 'both';
    beamR.visible = showEcc && params.shorMode === 'both';

    tmp.setHex(step >= 4 ? 0xef4444 : step === 3 ? 0xa855f7 : 0x38bdf8);
    const blend = 1 - Math.exp(-4 * Math.min(dt, 0.1));
    rimMat.color.lerp(tmp, blend);
    rimMat.emissive.lerp(tmp, blend);
    orbMat.uniforms.uRimColor.value.lerp(tmp, blend);
  };

  return { group, update };
}
