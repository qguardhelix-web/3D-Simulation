import * as THREE from 'three';
import {
  _dummy,
  addContactShadow,
  attachHitProxy,
  buildStagePlatform,
  createHolographicPlate,
  type SceneBuildContext,
  type StageSceneModule,
} from './helpers';

/**
 * NODE 1 — The Quantum Computing Laboratory
 * Hero: 18+ part photorealistic gold-plated cryogenic dilution refrigerator chandelier,
 * coaxial microwave bundles, QPU silicon die package, overhead cleanroom gantry,
 * left classical binary register rack, right 4 Bloch-sphere qubit array + interference wave.
 */
export function createQuantumComputerScene(ctx: SceneBuildContext, origin: THREE.Vector3): StageSceneModule {
  const group = new THREE.Group();
  group.position.copy(origin);

  const { group: plat, rimMat, deckY } = buildStagePlatform(ctx, 13.8, 0xa855f7, 48);
  group.add(plat);

  // Cleanroom curved structural rib gantry framing the chandelier
  const gantry = new THREE.Group();
  gantry.position.y = deckY;
  group.add(gantry);

  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const colCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 5.6, 0, Math.sin(a) * 5.6),
      new THREE.Vector3(Math.cos(a) * 5.2, 6.2, Math.sin(a) * 5.2),
      new THREE.Vector3(Math.cos(a) * 3.1, 10.6, Math.sin(a) * 3.1),
    ]);
    const col = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(colCurve, 24, 0.22, 10, false)), ctx.mats.slateAnodized);
    col.castShadow = true;
    gantry.add(col);

    const foot = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.55, 0.72, 0.4, 8)), ctx.mats.obsidianMatte);
    foot.position.set(Math.cos(a) * 5.6, 0.2, Math.sin(a) * 5.6);
    gantry.add(foot);
  }

  // Overhead vibration-isolation circular canopy
  const canopy = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(3.45, 3.65, 0.75, 40)), ctx.mats.titaniumBrushed);
  canopy.position.y = 10.7;
  canopy.castShadow = true;
  gantry.add(canopy);

  const canopyCap = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(2.6, 3.1, 0.55, 32)), ctx.mats.slateAnodized);
  canopyCap.position.y = 11.35;
  gantry.add(canopyCap);

  const canopyRingMat = ctx.mats.createEmissive(0xa855f7, 1.5);
  const canopyRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(3.52, 0.06, 8, 48)), canopyRingMat);
  canopyRing.rotation.x = Math.PI / 2;
  canopyRing.position.y = 10.35;
  gantry.add(canopyRing);

  // Subtle floor containment ring beneath cryostat
  addContactShadow(gantry, ctx.mats, 3.8, 0, 0, 0.02);
  const dais = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(2.8, 3.2, 0.36, 36)), ctx.mats.obsidianMatte);
  dais.position.y = 0.18;
  dais.receiveShadow = true;
  gantry.add(dais);

  // --- HERO: GOLD CRYOGENIC DILUTION REFRIGERATOR CHANDELIER ---
  const cryo = new THREE.Group();
  cryo.position.y = deckY;
  group.add(cryo);
  const cryoHighlights: THREE.Mesh[] = [];

  // 5 thermal stage gold-plated copper plates (50K, 4K, 800mK, 100mK, 15mK)
  const stages = [
    { y: 9.7, r: 2.35, h: 0.22 },
    { y: 8.15, r: 2.02, h: 0.2 },
    { y: 6.65, r: 1.68, h: 0.18 },
    { y: 5.25, r: 1.38, h: 0.16 },
    { y: 3.95, r: 1.08, h: 0.18 },
  ];

  // Instanced peripheral bolt heads across all 5 plates
  const boltsPerPlate = 16;
  const boltGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 6));
  const bolts = new THREE.InstancedMesh(boltGeo, ctx.mats.silverChrome, stages.length * boltsPerPlate);
  let boltIdx = 0;

  stages.forEach((st, idx) => {
    const profile = [
      new THREE.Vector2(0.02, 0),
      new THREE.Vector2(st.r, 0),
      new THREE.Vector2(st.r + 0.06, st.h * 0.25),
      new THREE.Vector2(st.r + 0.06, st.h * 0.75),
      new THREE.Vector2(st.r, st.h),
      new THREE.Vector2(0.02, st.h),
    ];
    const plate = new THREE.Mesh(ctx.trackGeo(new THREE.LatheGeometry(profile, 40)), ctx.mats.goldCryo);
    plate.position.y = st.y;
    plate.castShadow = true;
    cryo.add(plate);
    cryoHighlights.push(plate);

    // Subtle brass rim ring
    const trim = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(st.r + 0.06, 0.025, 6, 40)), ctx.mats.copperCryo);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = st.y + st.h * 0.5;
    cryo.add(trim);

    for (let b = 0; b < boltsPerPlate; b++) {
      const a = (b / boltsPerPlate) * Math.PI * 2;
      _dummy.position.set(Math.cos(a) * (st.r - 0.12), st.y + st.h + 0.03, Math.sin(a) * (st.r - 0.12));
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      bolts.setMatrixAt(boltIdx++, _dummy.matrix);
    }

    // Vertical stainless support struts to previous tier
    if (idx < stages.length - 1) {
      const next = stages[idx + 1];
      const strutCount = 6;
      const len = st.y - (next.y + next.h);
      const strutGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.048, 0.048, len + 0.08, 8));
      for (let s = 0; s < strutCount; s++) {
        const a = (s / strutCount) * Math.PI * 2 + idx * 0.25;
        const sr = next.r * 0.82;
        const strut = new THREE.Mesh(strutGeo, ctx.mats.silverChrome);
        strut.position.set(Math.cos(a) * sr, next.y + next.h + len / 2, Math.sin(a) * sr);
        cryo.add(strut);
      }
    }
  });
  bolts.instanceMatrix.needsUpdate = true;
  bolts.computeBoundingSphere();
  cryo.add(bolts);

  // 16 sweeping semi-rigid coaxial microwave readout & control cables
  const coaxCurves: THREE.CatmullRomCurve3[] = [];
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2;
    const twist = (i % 2 === 0 ? 1 : -1) * 0.35;
    const pts = [
      new THREE.Vector3(Math.cos(a0) * 1.9, 10.2, Math.sin(a0) * 1.9),
      new THREE.Vector3(Math.cos(a0 + twist * 0.3) * 1.65, 8.2, Math.sin(a0 + twist * 0.3) * 1.65),
      new THREE.Vector3(Math.cos(a0 + twist * 0.6) * 1.25, 6.2, Math.sin(a0 + twist * 0.6) * 1.25),
      new THREE.Vector3(Math.cos(a0 + twist * 0.9) * 0.86, 4.4, Math.sin(a0 + twist * 0.9) * 0.86),
      new THREE.Vector3(Math.cos(a0 + twist) * 0.42, 3.1, Math.sin(a0 + twist) * 0.42),
    ];
    const c = new THREE.CatmullRomCurve3(pts);
    coaxCurves.push(c);
    const cable = new THREE.Mesh(
      ctx.trackGeo(new THREE.TubeGeometry(c, 28, 0.028, 6, false)),
      i % 2 === 0 ? ctx.mats.copperCryo : ctx.mats.silverChrome,
    );
    cryo.add(cable);
  }

  // Animated microwave control pulses traveling down coaxial lines when activated
  const pulseMat = ctx.mats.createEmissive(0x22d3ee, 2.2);
  const pulseCount = coaxCurves.length * 2;
  const pulses = new THREE.InstancedMesh(ctx.trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), pulseMat, pulseCount);
  pulses.frustumCulled = false;
  cryo.add(pulses);

  // Mixing chamber gold shield cylinder + exposed bottom sapphire QPU chip package
  const mixChamber = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.72, 0.64, 1.05, 28)), ctx.mats.goldCryo);
  mixChamber.position.y = 3.35;
  mixChamber.castShadow = true;
  cryo.add(mixChamber);
  cryoHighlights.push(mixChamber);

  const qpuMount = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.05, 0.16, 1.05)), ctx.mats.goldCryo);
  qpuMount.position.y = 2.68;
  cryo.add(qpuMount);

  const qpuDieMat = ctx.mats.track(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.qpuDie,
      emissive: new THREE.Color(0x22d3ee),
      emissiveMap: ctx.textures.qpuDie,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.7,
    }),
  );
  const qpuDie = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.78, 0.08, 0.78)), qpuDieMat);
  qpuDie.position.y = 2.56;
  cryo.add(qpuDie);

  // Luminous QPU field ring beneath chip
  const qpuHaloMat = ctx.mats.createFresnelShader(0x083344, 0x22d3ee, 0.5, 2.4);
  const qpuHalo = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(1.15, 20, 20)), qpuHaloMat);
  qpuHalo.position.y = 2.3;
  cryo.add(qpuHalo);

  // Subtle translucent cryogenic vacuum glass bell cylinder
  const bellGlass = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(2.75, 2.75, 8.6, 36, 1, true)),
    ctx.mats.opticalGlass,
  );
  bellGlass.position.y = 5.95;
  bellGlass.renderOrder = 3;
  cryo.add(bellGlass);

  attachHitProxy(ctx, cryo, 'n1-qpu', [5.6, 9.2, 5.6], new THREE.Vector3(0, 5.8, 0), origin, 14.5, cryoHighlights, 4.9);

  // --- LEFT WING: CLASSICAL COMPUTING BINARY REGISTER ---
  const classicalGroup = new THREE.Group();
  classicalGroup.position.set(-8.2, deckY, 1.8);
  classicalGroup.rotation.y = 0.42;
  group.add(classicalGroup);
  addContactShadow(classicalGroup, ctx.mats, 2.8, 0, 0, 0.02);

  const cPlinth = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(4.4, 0.36, 2.4)), ctx.mats.obsidianMatte);
  cPlinth.position.y = 0.18;
  const cRack = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(3.8, 3.6, 1.6)), ctx.mats.slateAnodized);
  cRack.position.y = 2.16;
  cRack.castShadow = true;
  classicalGroup.add(cPlinth, cRack);

  const bitMats: THREE.MeshStandardMaterial[] = [];
  const bitGeo = ctx.trackGeo(new THREE.BoxGeometry(0.32, 0.56, 0.12));
  for (let i = 0; i < 8; i++) {
    const bm = ctx.mats.createEmissive(0x38bdf8, 0.15);
    const cell = new THREE.Mesh(bitGeo, bm);
    const col = i % 4;
    const row = Math.floor(i / 4);
    cell.position.set(-0.9 + col * 0.6, 2.75 - row * 0.95, 0.84);
    classicalGroup.add(cell);
    bitMats.push(bm);
  }

  const cPlate = createHolographicPlate(
    ctx,
    'CLASSICAL',
    'Deterministic Bits',
    '#38bdf8',
    3.6,
    1.35,
    ['State: 0 or 1', 'Sequential logic gates', 'Runs PQC defense'],
  );
  cPlate.position.set(0, 5.05, 0);
  classicalGroup.add(cPlate);
  attachHitProxy(ctx, classicalGroup, 'n1-classical', [4.4, 5.4, 2.6], new THREE.Vector3(0, 2.6, 0), origin, 11, [cRack], 2.9);

  // --- RIGHT WING: QUANTUM QUBITS, BLOCH SPHERES & INTERFERENCE ---
  const quantumWing = new THREE.Group();
  quantumWing.position.set(8.2, deckY, 1.8);
  quantumWing.rotation.y = -0.42;
  group.add(quantumWing);
  addContactShadow(quantumWing, ctx.mats, 3.4, 0, 0, 0.02);

  const qBase = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(3.2, 3.5, 0.34, 32)), ctx.mats.obsidianMatte);
  qBase.position.y = 0.17;
  quantumWing.add(qBase);

  // Interference waveform shader plane
  const waveMat = ctx.mats.createWaveShader();
  const waveMesh = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(5.6, 5.6, 40, 40)), waveMat);
  waveMesh.rotation.x = -Math.PI / 2;
  waveMesh.position.y = 0.62;
  waveMesh.renderOrder = 2;
  quantumWing.add(waveMesh);

  // 4 Bloch Sphere qubit pedestals
  const blochCoords: Array<[number, number]> = [
    [-1.45, -1.05],
    [1.45, -1.05],
    [-1.45, 1.15],
    [1.45, 1.15],
  ];
  const stateArrows: THREE.Group[] = [];
  const qHighlights: THREE.Mesh[] = [];
  blochCoords.forEach(([x, z], i) => {
    const bg = new THREE.Group();
    bg.position.set(x, 2.65, z);
    const stem = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.06, 0.12, 1.75, 8)), ctx.mats.titaniumBrushed);
    stem.position.y = -1.45;
    bg.add(stem);

    const sphere = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.66, 20, 20)), ctx.mats.opticalGlassViolet);
    sphere.renderOrder = 3;
    bg.add(sphere);
    qHighlights.push(sphere);

    const eq = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.66, 0.018, 6, 32)), ctx.mats.emissiveCyan);
    eq.rotation.x = Math.PI / 2;
    const mer = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.66, 0.015, 6, 32)), ctx.mats.emissiveViolet);
    bg.add(eq, mer);

    // State vector |ψ⟩ arrow pivoting at Bloch origin
    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6)), ctx.mats.emissiveWhite);
    shaft.position.y = 0.28;
    const tip = new THREE.Mesh(ctx.trackGeo(new THREE.ConeGeometry(0.075, 0.18, 8)), ctx.mats.emissiveCyan);
    tip.position.y = 0.58;
    arrow.add(shaft, tip);
    arrow.rotation.set(0.6 + i * 0.3, i * 1.1, 0.3);
    bg.add(arrow);
    stateArrows.push(arrow);

    quantumWing.add(bg);
  });

  // Entanglement arcs connecting paired qubits
  const entMat = ctx.mats.track(
    new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.5, transparent: true, opacity: 0.72 }),
  );
  const entPairs: Array<[number, number]> = [[0, 1], [2, 3], [0, 3]];
  entPairs.forEach(([a, b]) => {
    const pA = new THREE.Vector3(blochCoords[a][0], 2.65, blochCoords[a][1]);
    const pB = new THREE.Vector3(blochCoords[b][0], 2.65, blochCoords[b][1]);
    const mid = pA.clone().lerp(pB, 0.5);
    mid.y += 1.05;
    const arc = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pA, mid, pB]), 24, 0.032, 6, false)), entMat);
    quantumWing.add(arc);
  });

  const qPlate = createHolographicPlate(
    ctx,
    '|ψ⟩ = α|0⟩ + β|1⟩',
    '|α|² + |β|² = 1',
    '#a855f7',
    3.6,
    1.35,
    ['Superposition & phase', 'Entangled registers', 'Interference amplitude'],
  );
  qPlate.position.set(0, 5.15, 0);
  quantumWing.add(qPlate);
  attachHitProxy(ctx, quantumWing, 'n1-qubits', [5.6, 5.4, 5.2], new THREE.Vector3(0, 2.7, 0), origin, 11.5, qHighlights, 2.9);

  // Subtle floating mathematical equation behind cryostat
  const eqPlate = createHolographicPlate(ctx, 'H|0⟩ = (|0⟩ + |1⟩) / √2', 'Cryogenic Dilution · 15 mK', '#22d3ee', 4.4, 1.35);
  eqPlate.position.set(0, deckY + 1.55, -7.2);
  group.add(eqPlate);

  // Local warm-gold / violet accent point light inside cryostat
  const cryoLight = new THREE.PointLight(0xa855f7, 8, 22, 1.6);
  cryoLight.position.set(0, deckY + 3.2, 0);
  group.add(cryoLight);

  let activity = 0.25;
  const _p = new THREE.Vector3();

  const update: StageSceneModule['update'] = (time, dt, switches, params) => {
    const targetAct = params.quantumActive && switches.quantumThreat ? 1.0 : 0.2;
    activity = THREE.MathUtils.damp(activity, targetAct, 3.2, dt);

    // Coaxial microwave pulses descending to mixing chamber
    const speed = 0.2 + activity * 0.65;
    let idx = 0;
    for (let c = 0; c < coaxCurves.length; c++) {
      for (let k = 0; k < 2; k++) {
        const u = (time * speed + k * 0.5 + c * 0.13) % 1;
        coaxCurves[c].getPointAt(u, _p);
        _dummy.position.copy(_p);
        _dummy.scale.setScalar(0.5 + activity * 0.85);
        _dummy.updateMatrix();
        pulses.setMatrixAt(idx++, _dummy.matrix);
      }
    }
    pulses.instanceMatrix.needsUpdate = true;
    pulseMat.emissiveIntensity = 0.7 + activity * 2.1;
    qpuDieMat.emissiveIntensity = 0.45 + activity * 1.9;
    canopyRingMat.emissiveIntensity = 0.9 + activity * 1.4;
    qpuHaloMat.uniforms.uTime.value = time;
    qpuHaloMat.uniforms.uOpacity.value = 0.25 + activity * 0.62;
    qpuHalo.scale.setScalar(0.9 + activity * 0.32 + Math.sin(time * 2.4) * 0.04 * activity);
    cryoLight.intensity = 4 + activity * 14;
    rimMat.emissiveIntensity = 0.9 + activity * 1.1;

    // Classical sequential bit stepping (1 deterministic bit state per tick)
    const activeBit = Math.floor(time * 2.2) % 8;
    for (let i = 0; i < 8; i++) {
      bitMats[i].emissiveIntensity = i === activeBit ? 2.1 : 0.12;
      bitMats[i].color.setHex(i === activeBit ? 0x38bdf8 : 0x1e3a5f);
    }

    // Quantum Bloch sphere superposition precession
    for (let i = 0; i < stateArrows.length; i++) {
      const sp = 0.6 + activity * 1.4;
      stateArrows[i].rotation.y = time * sp * (i % 2 === 0 ? 1 : -1) + i * 1.2;
      stateArrows[i].rotation.x = Math.PI / 2 - Math.sin(time * 0.9 * sp + i) * 0.65;
    }
    entMat.opacity = 0.22 + activity * 0.68;
    entMat.emissiveIntensity = 0.6 + activity * 1.8;

    waveMat.uniforms.uTime.value = time;
    waveMat.uniforms.uActivity.value = activity;
  };

  return { group, update, getAccentLight: () => cryoLight };
}
