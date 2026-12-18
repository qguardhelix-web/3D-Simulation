import * as THREE from 'three';
import {
  addContactShadow,
  attachHitProxy,
  createHolographicPlate,
  type SceneBuildContext,
} from './helpers';

export interface ECCSimHandle {
  group: THREE.Group;
  update: (time: number, dt: number, step: number, visible: boolean) => void;
}

/**
 * NODE 2B — Conceptual Elliptic Curve Discrete Logarithm Simulation (Q = k · G)
 * Sculpted 3D curve y² = x³ - x + 1, generator G, animated scalar multiplication hops,
 * and conceptual Shor's algorithm discrete-log exposure for ECDH & ECDSA.
 */
export function createECCSimulation(
  ctx: SceneBuildContext,
  stageOrigin: THREE.Vector3,
  localPos: THREE.Vector3,
): ECCSimHandle {
  const group = new THREE.Group();
  group.position.copy(localPos);

  addContactShadow(group, ctx.mats, 4.8, 0, 0, 0.02);

  const deck = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(9.6, 0.28, 6.2)), ctx.mats.obsidianMatte);
  deck.position.y = 0.14;
  deck.receiveShadow = true;
  group.add(deck);

  const borderMat = ctx.mats.createEmissive(0x22d3ee, 1.3);
  const border = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(9.75, 0.06, 6.35)), borderMat);
  border.position.y = 0.29;
  group.add(border);

  const titlePlate = createHolographicPlate(
    ctx,
    'ECC · Q = k · G',
    'Discrete Logarithm (Conceptual)',
    '#22d3ee',
    4.6,
    1.25,
    ['y² = x³ − x + 1 · ECDH / ECDSA'],
  );
  titlePlate.position.set(0, 6.1, -2.5);
  group.add(titlePlate);

  // Calibrated vertical coordinate glass plane behind the elliptic curve
  const graphGroup = new THREE.Group();
  graphGroup.position.set(0, 3.05, -0.3);
  group.add(graphGroup);

  const gridHelper = new THREE.GridHelper(5.6, 10, 0x38bdf8, 0x1e293b);
  gridHelper.rotation.x = Math.PI / 2;
  gridHelper.scale.set(1.3, 1, 0.78);
  gridHelper.position.z = -0.25;
  graphGroup.add(gridHelper);

  // Compute smooth elliptic curve y² = x³ - 1.2x + 1.0 (real root near x ≈ -1.36)
  const scaleX = 1.6;
  const scaleY = 0.72;
  const xMin = -1.355;
  const xMax = 2.05;
  const curvePts: THREE.Vector3[] = [];
  const halfSamples = 40;

  // Lower branch right -> left
  for (let i = halfSamples; i >= 1; i--) {
    const t = i / halfSamples;
    const x = xMin + t * t * (xMax - xMin);
    const rhs = Math.max(0, x * x * x - 1.2 * x + 1.0);
    curvePts.push(new THREE.Vector3(x * scaleX, -Math.sqrt(rhs) * scaleY, 0));
  }
  // Upper branch left -> right
  for (let i = 0; i <= halfSamples; i++) {
    const t = i / halfSamples;
    const x = xMin + t * t * (xMax - xMin);
    const rhs = Math.max(0, x * x * x - 1.2 * x + 1.0);
    curvePts.push(new THREE.Vector3(x * scaleX, Math.sqrt(rhs) * scaleY, 0));
  }

  const ecCurve = new THREE.CatmullRomCurve3(curvePts);
  const ecMat = ctx.mats.createEmissive(0x22d3ee, 1.85);
  const ecMesh = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(ecCurve, 96, 0.085, 10, false)), ecMat);
  graphGroup.add(ecMesh);

  // Subtle ribbon mirror depth behind curve
  const ecRibbonMat = ctx.mats.track(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22 }),
  );
  const ecRibbon = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(ecCurve, 72, 0.16, 6, false)), ecRibbonMat);
  graphGroup.add(ecRibbon);

  // Selected illustrative curve points for scalar multiplication hops: G -> 2G -> 3G -> 4G -> Q
  const pointOnCurve = (x: number, sign: 1 | -1) => {
    const y = Math.sqrt(Math.max(0.01, x * x * x - 1.2 * x + 1.0)) * sign;
    return new THREE.Vector3(x * scaleX, y * scaleY, 0);
  };

  const hopPts = [
    pointOnCurve(-0.95, 1), // G
    pointOnCurve(0.25, -1), // 2G
    pointOnCurve(1.15, 1), // 3G
    pointOnCurve(-0.15, 1), // 4G
    pointOnCurve(1.78, -1), // Q = k·G
  ];

  const hopArcs: THREE.Mesh[] = [];
  const hopArcMat = ctx.mats.track(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.5, transparent: true, opacity: 0.8 }),
  );
  for (let i = 0; i < hopPts.length - 1; i++) {
    const a = hopPts[i];
    const b = hopPts[i + 1];
    const mid = a.clone().lerp(b, 0.5);
    mid.z += 0.65;
    const arc = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 20, 0.032, 6, false)), hopArcMat);
    graphGroup.add(arc);
    hopArcs.push(arc);
  }

  // Generator point G and Public point Q
  const gMat = ctx.mats.createEmissive(0x22d3ee, 2.1);
  const nodeG = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.24, 16, 16)), gMat);
  nodeG.position.copy(hopPts[0]);
  const gTag = createHolographicPlate(ctx, 'G', 'Generator', '#22d3ee', 1.25, 0.68);
  gTag.position.set(0, 0.72, 0.2);
  nodeG.add(gTag);
  graphGroup.add(nodeG);

  const qMat = ctx.mats.createEmissive(0xfbbf24, 2.1);
  const nodeQ = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.26, 16, 16)), qMat);
  nodeQ.position.copy(hopPts[hopPts.length - 1]);
  const qTag = createHolographicPlate(ctx, 'Q = k·G', 'Public point', '#f59e0b', 1.45, 0.68);
  qTag.position.set(0, -0.78, 0.2);
  nodeQ.add(qTag);
  graphGroup.add(nodeQ);

  // Moving scalar-hop tracer bead
  const tracer = new THREE.Mesh(ctx.trackGeo(new THREE.OctahedronGeometry(0.16, 0)), ctx.mats.emissiveWhite);
  graphGroup.add(tracer);

  // Reverse conceptual Shor inversion arc from Q -> G exposing scalar k
  const revMid = hopPts[0].clone().lerp(hopPts[hopPts.length - 1], 0.5);
  revMid.z += 1.65;
  revMid.y += 0.9;
  const revMat = ctx.mats.track(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.0, transparent: true, opacity: 0.0 }),
  );
  const revArc = new THREE.Mesh(
    ctx.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([hopPts[hopPts.length - 1], revMid, hopPts[0]]), 32, 0.06, 8, false)),
    revMat,
  );
  graphGroup.add(revArc);

  const kTag = createHolographicPlate(ctx, 'k recovered', 'Conceptual ECDLP break', '#ef4444', 2.4, 0.85);
  kTag.position.copy(revMid).add(new THREE.Vector3(0, 0.55, 0));
  kTag.visible = false;
  graphGroup.add(kTag);

  attachHitProxy(ctx, group, 'n2-ecc', [9.6, 6.2, 6.2], new THREE.Vector3(0, 3.1, 0), stageOrigin, 12.5, [ecMesh, nodeG, nodeQ], 3.4);

  const tmp = new THREE.Color();

  const update: ECCSimHandle['update'] = (time, dt, step, visible) => {
    group.visible = visible;
    if (!visible) return;

    const blend = 1 - Math.exp(-4.5 * Math.min(dt, 0.1));

    // Animate scalar multiplication hop arcs
    const hopCount = hopArcs.length;
    const progress = step === 0 ? 0 : step === 1 ? (time * 0.8) % hopCount : hopCount;
    for (let i = 0; i < hopCount; i++) {
      hopArcs[i].visible = step >= 1 && i <= Math.floor(progress);
    }

    const seg = Math.min(hopCount - 1, Math.floor((time * 1.1) % hopCount));
    const frac = (time * 1.1) % 1;
    tracer.visible = step >= 1;
    tracer.position.lerpVectors(hopPts[seg], hopPts[seg + 1], frac);
    tracer.position.z += Math.sin(frac * Math.PI) * 0.35;
    tracer.rotation.set(time * 2, time * 2.5, 0);

    // Reverse discrete-log quantum exposure beam
    const targetRev = step >= 4 ? 0.92 : step === 3 ? 0.38 : 0.0;
    revMat.opacity = THREE.MathUtils.damp(revMat.opacity, targetRev, 5, dt);
    kTag.visible = step >= 4;

    const curveHex = step >= 4 ? 0xef4444 : step === 3 ? 0xa855f7 : 0x22d3ee;
    tmp.setHex(curveHex);
    ecMat.color.lerp(tmp, blend);
    ecMat.emissive.lerp(tmp, blend);
    borderMat.color.lerp(tmp, blend);
    borderMat.emissive.lerp(tmp, blend);
    hopArcMat.emissive.setHex(step >= 4 ? 0xef4444 : step === 3 ? 0xc084fc : 0xf59e0b);
  };

  return { group, update };
}
