import * as THREE from 'three';
import {
  addContactShadow,
  attachHitProxy,
  createHolographicPlate,
  type SceneBuildContext,
} from './helpers';

export interface RSASimHandle {
  group: THREE.Group;
  update: (time: number, dt: number, step: number, visible: boolean) => void;
}

/**
 * NODE 2A — Conceptual RSA Integer Factorization (N = p × q)
 * Steps: 0 = Idle/Message, 1 = Encrypt with (e, N), 2 = Transmit Ciphertext,
 *        3 = Shor's Circuit Period-Finding, 4 = Modulus N fractures into p & q (compromised)
 */
export function createRSASimulation(
  ctx: SceneBuildContext,
  stageOrigin: THREE.Vector3,
  localPos: THREE.Vector3,
): RSASimHandle {
  const group = new THREE.Group();
  group.position.copy(localPos);

  addContactShadow(group, ctx.mats, 4.8, 0, 0, 0.02);

  const deck = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(9.6, 0.28, 6.2)), ctx.mats.obsidianMatte);
  deck.position.y = 0.14;
  deck.receiveShadow = true;
  group.add(deck);

  const borderMat = ctx.mats.createEmissive(0x38bdf8, 1.3);
  const border = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(9.75, 0.06, 6.35)), borderMat);
  border.position.y = 0.29;
  group.add(border);

  // Title plate
  const titlePlate = createHolographicPlate(
    ctx,
    'RSA · N = p × q',
    'Integer Factorization (Conceptual)',
    '#38bdf8',
    4.6,
    1.25,
    ['Public key: (e, N)  Private: d'],
  );
  titlePlate.position.set(0, 6.1, -2.5);
  group.add(titlePlate);

  // Sender & Receiver pedestals
  const makeTerminal = (x: number, hex: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.28, 1.8);
    const ped = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.68, 0.84, 1.1, 8)), ctx.mats.slateAnodized);
    ped.position.y = 0.55;
    const ringMat = ctx.mats.createEmissive(hex, 1.6);
    const keyRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.46, 0.07, 8, 24)), ringMat);
    keyRing.position.y = 1.65;
    const keyBit = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.14, 0.55, 0.08)), ctx.mats.goldCryo);
    keyBit.position.set(0, 1.18, 0);
    g.add(ped, keyRing, keyBit);
    group.add(g);
    return { g, keyRing, ringMat };
  };

  const sender = makeTerminal(-3.4, 0x38bdf8);
  const receiver = makeTerminal(3.4, 0xfbbf24);

  // Network channel bar & traveling ciphertext packet
  const channelMat = ctx.mats.createEmissive(0x38bdf8, 1.1);
  const channel = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 6.2, 8)), channelMat);
  channel.rotation.z = Math.PI / 2;
  channel.position.set(0, 1.9, 1.8);
  group.add(channel);

  const packetMat = ctx.mats.createEmissive(0x22d3ee, 2.0);
  const packet = new THREE.Mesh(ctx.trackGeo(new THREE.OctahedronGeometry(0.32, 0)), packetMat);
  packet.position.set(-2.6, 1.9, 1.8);
  group.add(packet);

  // Central fracturing Modulus N polyhedron (left half = prime p, right half = prime q)
  const modGroup = new THREE.Group();
  modGroup.position.set(0, 3.85, 0);
  group.add(modGroup);

  const pMat = ctx.mats.track(
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.25, metalness: 0.75 }),
  );
  const qMat = ctx.mats.track(
    new THREE.MeshStandardMaterial({ color: 0x2e1f4d, emissive: 0x818cf8, emissiveIntensity: 0.75, roughness: 0.25, metalness: 0.75 }),
  );

  const primeP = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.15, 1.85, 1.35)), pMat);
  primeP.position.x = -0.58;
  primeP.castShadow = true;
  const primeQ = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.15, 1.85, 1.35)), qMat);
  primeQ.position.x = 0.58;
  primeQ.castShadow = true;

  const pWire = new THREE.LineSegments(ctx.trackGeo(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.18, 1.88, 1.38))), ctx.mats.wireframeCyan);
  primeP.add(pWire);
  const qWire = new THREE.LineSegments(ctx.trackGeo(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.18, 1.88, 1.38))), ctx.mats.wireframeViolet);
  primeQ.add(qWire);

  const pTag = createHolographicPlate(ctx, 'p', 'Prime factor', '#22d3ee', 1.15, 0.75);
  pTag.position.set(0, 1.35, 0);
  primeP.add(pTag);

  const qTag = createHolographicPlate(ctx, 'q', 'Prime factor', '#f59e0b', 1.15, 0.75);
  qTag.position.set(0, 1.35, 0);
  primeQ.add(qTag);

  modGroup.add(primeP, primeQ);

  // Containment lock ring around N
  const lockMat = ctx.mats.createEmissive(0x38bdf8, 1.4);
  const lockRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(1.75, 0.055, 8, 40)), lockMat);
  lockRing.position.set(0, 3.85, 0);
  group.add(lockRing);

  // Conceptual 4-wire Quantum Circuit (H, U_a, QFT†, M) behind modulus N
  const circuitGroup = new THREE.Group();
  circuitGroup.position.set(0, 2.0, -2.0);
  group.add(circuitGroup);

  const wireGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 7.6, 6));
  wireGeo.rotateZ(Math.PI / 2);
  for (let w = 0; w < 4; w++) {
    const wire = new THREE.Mesh(wireGeo, ctx.mats.titaniumBrushed);
    wire.position.y = w * 0.52;
    circuitGroup.add(wire);
  }

  const gateLabels = ['H', 'Uₐ', 'QFT†', 'M'];
  const gateMats: THREE.MeshStandardMaterial[] = [];
  gateLabels.forEach((_, i) => {
    const gm = ctx.mats.createEmissive(0xa855f7, 0.35);
    const gate = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.95, 1.95, 0.24)), gm);
    gate.position.set(-2.5 + i * 1.68, 0.78, 0);
    circuitGroup.add(gate);
    gateMats.push(gm);
  });

  // Period-finding interference histogram bars (12 discrete frequency bins)
  const bars: THREE.Mesh[] = [];
  const barMat = ctx.mats.createEmissive(0xc084fc, 1.4);
  const barGeo = ctx.trackGeo(new THREE.BoxGeometry(0.32, 1, 0.24));
  for (let i = 0; i < 12; i++) {
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.position.set(-3.3 + i * 0.6, 0.4, -0.6);
    bar.scale.y = 0.08;
    group.add(bar);
    bars.push(bar);
  }

  attachHitProxy(ctx, group, 'n2-rsa', [9.6, 6.2, 6.2], new THREE.Vector3(0, 3.1, 0), stageOrigin, 12.5, [primeP, primeQ], 3.4);

  const tmp = new THREE.Color();
  let splitAmt = 0;

  const update: RSASimHandle['update'] = (time, dt, step, visible) => {
    group.visible = visible;
    if (!visible) return;

    const blend = 1 - Math.exp(-4.5 * Math.min(dt, 0.1));
    sender.keyRing.rotation.y += dt * 0.7;
    receiver.keyRing.rotation.y -= dt * 0.7;

    // Packet motion along channel
    if (step === 0) {
      packet.position.x = THREE.MathUtils.damp(packet.position.x, -2.5, 4, dt);
    } else if (step === 1) {
      packet.position.x = THREE.MathUtils.damp(packet.position.x, -1.2, 4, dt);
    } else if (step >= 2) {
      const u = (time * 0.42) % 1;
      packet.position.x = -2.8 + u * 5.6;
    }
    packet.rotation.set(time * 2.1, time * 1.7, 0);

    // Modulus N split (fractures at step 4)
    const targetSplit = step >= 4 ? 1.55 : step === 3 ? 0.18 + Math.sin(time * 14) * 0.05 : 0;
    splitAmt = THREE.MathUtils.damp(splitAmt, targetSplit, 5.0, dt);
    primeP.position.x = -0.6 - splitAmt;
    primeQ.position.x = 0.6 + splitAmt;
    pTag.visible = step >= 3;
    qTag.visible = step >= 3;
    modGroup.rotation.y = step >= 4 ? Math.sin(time * 0.6) * 0.12 : time * 0.32;

    // Lock ring opens/turns crimson when broken
    lockRing.rotation.z += dt * (step === 3 ? 2.4 : 0.4);
    lockRing.scale.setScalar(THREE.MathUtils.damp(lockRing.scale.x, step >= 4 ? 1.55 : 1.0, 4, dt));

    const statusHex = step >= 4 ? 0xef4444 : step === 3 ? 0xa855f7 : step >= 1 ? 0x22d3ee : 0x38bdf8;
    tmp.setHex(statusHex);
    channelMat.color.lerp(tmp, blend);
    channelMat.emissive.lerp(tmp, blend);
    borderMat.color.lerp(tmp, blend);
    borderMat.emissive.lerp(tmp, blend);
    lockMat.color.lerp(tmp, blend);
    lockMat.emissive.lerp(tmp, blend);
    packetMat.emissive.lerp(tmp, blend);
    pMat.emissive.lerp(tmp, blend);
    qMat.emissive.setHex(step >= 4 ? 0xf59e0b : step === 3 ? 0xa855f7 : 0x818cf8);

    // Quantum circuit sequential gate illumination
    const waveGate = (time * 2.4) % 4;
    for (let i = 0; i < gateMats.length; i++) {
      const lit = step >= 3 ? Math.max(0.25, 1.0 - Math.abs(waveGate - i)) : 0.1;
      gateMats[i].emissiveIntensity = lit * 2.1;
    }

    // Period-finding interference spikes (every 3rd bin peaks when period found!)
    for (let i = 0; i < bars.length; i++) {
      const isPeak = i % 3 === 1;
      const targetH = step >= 3 ? (isPeak ? 1.45 + Math.sin(time * 4 + i) * 0.18 : 0.12) : 0.08;
      bars[i].scale.y = THREE.MathUtils.damp(bars[i].scale.y, targetH, 6, dt);
      bars[i].position.y = 0.28 + bars[i].scale.y * 0.5;
    }
    barMat.emissive.setHex(step >= 4 ? 0xf59e0b : 0xc084fc);
  };

  return { group, update };
}
