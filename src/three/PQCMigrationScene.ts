import * as THREE from 'three';
import { MIGRATION_ITEMS } from '../data/simulationData';
import {
  addContactShadow,
  attachHitProxy,
  buildStagePlatform,
  createHolographicSprite,
  type SceneBuildContext,
  type StageSceneModule,
} from './helpers';
import { createQuantumCore, type CoreMode } from './QuantumCore';

/**
 * NODE 6 — QGUARD HELIX Post-Quantum Migration Command Center
 * Activated QuantumCore radiating violet migration pulses to 9 enterprise stations,
 * replacing legacy amber rings with cyan NIST-standardized PQC lattice shields.
 */
export function createPQCMigrationScene(ctx: SceneBuildContext, origin: THREE.Vector3): StageSceneModule {
  const group = new THREE.Group();
  group.position.copy(origin);

  const { group: plat, rimMat, deckY } = buildStagePlatform(ctx, 15.0, 0x8b5cf6, 48);
  group.add(plat);

  const core = createQuantumCore(ctx, 1.05);
  core.group.position.set(0, deckY, 0);
  group.add(core.group);
  attachHitProxy(ctx, core.group, 'n6-core', [4.2, 6.8, 4.2], new THREE.Vector3(0, 3.4, 0), origin, 13, core.highlightMeshes);

  // Expanding validation confirmation wave ring
  const valWaveMat = ctx.mats.track(
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }),
  );
  const valWave = new THREE.Mesh(ctx.trackGeo(new THREE.RingGeometry(0.9, 1.15, 56)), valWaveMat);
  valWave.rotation.x = -Math.PI / 2;
  valWave.position.y = deckY + 0.14;
  group.add(valWave);

  interface StationRef {
    threshold: number;
    legacyRing: THREE.Mesh;
    pqcShield: THREE.Mesh;
    hybridHalo: THREE.Mesh;
    statusMat: THREE.MeshStandardMaterial;
    conduitMat: THREE.MeshStandardMaterial;
    pulse: THREE.Mesh;
    curve: THREE.CatmullRomCurve3;
    hasHybrid: boolean;
  }

  const stations: StationRef[] = [];
  const stationR = 10.6;

  MIGRATION_ITEMS.forEach((item, i) => {
    const a = (i / MIGRATION_ITEMS.length) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * stationR;
    const z = Math.sin(a) * stationR;

    const sg = new THREE.Group();
    sg.position.set(x, deckY, z);
    sg.lookAt(0, deckY, 0);
    group.add(sg);

    addContactShadow(sg, ctx.mats, 1.6, 0, 0, 0.02);

    const ped = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(1.15, 1.38, 0.55, 6)), ctx.mats.obsidianMatte);
    ped.position.y = 0.275;
    const col = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.45, 0.62, 2.2, 8)), ctx.mats.slateAnodized);
    col.position.y = 1.6;
    col.castShadow = true;
    sg.add(ped, col);

    const statusMat = ctx.mats.createEmissive(0xef4444, 1.6);
    const collar = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.75, 0.06, 8, 24)), statusMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.75;
    sg.add(collar);

    // Legacy vulnerable amber ring (lifts & dissolves when migrated)
    const legacyRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.95, 0.09, 8, 24)), ctx.mats.emissiveAmber);
    legacyRing.position.y = 3.55;
    sg.add(legacyRing);

    // Post-quantum cyan lattice octahedron shield (scales in when migrated)
    const pqcShield = new THREE.Mesh(ctx.trackGeo(new THREE.OctahedronGeometry(0.78, 1)), ctx.mats.opticalGlassCyan);
    pqcShield.position.y = 3.55;
    pqcShield.scale.setScalar(0.01);
    pqcShield.renderOrder = 3;
    const pqcWire = new THREE.LineSegments(ctx.trackGeo(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.8, 0))), ctx.mats.wireframeCyan);
    pqcShield.add(pqcWire);
    sg.add(pqcShield);

    // Hybrid violet twin ring (shown when hybrid toggle active)
    const hybridHalo = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(1.12, 0.045, 8, 28)), ctx.mats.emissiveViolet);
    hybridHalo.position.y = 3.55;
    hybridHalo.rotation.x = Math.PI / 2.8;
    hybridHalo.visible = false;
    sg.add(hybridHalo);

    const plate = createHolographicSprite(
      ctx,
      item.name.slice(0, 20),
      `${item.standard}`,
      '#a855f7',
      2.8,
      0.92,
      [`${item.beforeAlgorithm.slice(0, 14)} → ${item.afterAlgorithm.slice(0, 14)}`],
    );
    plate.position.set(0, 4.95, 0);
    sg.add(plate);

    // Curved energy conduit from Quantum Core to station
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.6, deckY + 1.1, Math.sin(a) * 1.6),
      new THREE.Vector3(x * 0.52, deckY + 2.1, z * 0.52),
      new THREE.Vector3(x * 0.9, deckY + 1.4, z * 0.9),
    ]);
    const conduitMat = ctx.mats.createEmissive(0xf59e0b, 1.0);
    const tube = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(curve, 22, 0.055, 8, false)), conduitMat);
    group.add(tube);

    const pulse = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.18, 10, 10)), ctx.mats.emissiveViolet);
    pulse.visible = false;
    group.add(pulse);

    stations.push({
      threshold: (i + 0.5) / MIGRATION_ITEMS.length,
      legacyRing,
      pqcShield,
      hybridHalo,
      statusMat,
      conduitMat,
      pulse,
      curve,
      hasHybrid: Boolean(item.hybridOption),
    });

    attachHitProxy(ctx, sg, item.hotspotId, [2.7, 5.2, 2.7], new THREE.Vector3(0, 2.6, 0), origin, 10.5, [col]);
  });

  // 4 Inner Ring NIST FIPS Algorithm Showcase Pedestals (ML-KEM, ML-DSA, SLH-DSA, AES-256)
  const algoDefs = [
    { id: 'n6-ml-kem', title: 'ML-KEM', sub: 'FIPS 203 · KEM', hex: 0x22d3ee, a: Math.PI / 4, pin: true },
    { id: 'n6-ml-dsa', title: 'ML-DSA', sub: 'FIPS 204 · Sign', hex: 0xa855f7, a: (3 * Math.PI) / 4, pin: true },
    { id: 'n6-slh-dsa', title: 'SLH-DSA', sub: 'FIPS 205 · Hash', hex: 0x38bdf8, a: (5 * Math.PI) / 4, pin: true },
    { id: 'n6-aes', title: 'AES-256-GCM', sub: 'Symmetric · Retain', hex: 0x06b6d4, a: (7 * Math.PI) / 4, pin: false },
  ];

  const algoCrystals: THREE.Mesh[] = [];
  algoDefs.forEach((ad) => {
    const ag = new THREE.Group();
    ag.position.set(Math.cos(ad.a) * 5.3, deckY, Math.sin(ad.a) * 5.3);
    group.add(ag);

    const p = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.68, 0.85, 0.48, 6)), ctx.mats.titaniumBrushed);
    p.position.y = 0.24;
    const crys = new THREE.Mesh(ctx.trackGeo(new THREE.IcosahedronGeometry(0.42, 0)), ctx.mats.createEmissive(ad.hex, 1.8));
    crys.position.y = 1.35;
    const tag = createHolographicSprite(ctx, ad.title, ad.sub, `#${ad.hex.toString(16).padStart(6, '0')}`, 2.25, 0.78);
    tag.position.set(0, 2.3, 0);
    ag.add(p, crys, tag);
    algoCrystals.push(crys);

    attachHitProxy(ctx, ag, ad.id, [1.8, 2.8, 1.8], new THREE.Vector3(0, 1.4, 0), origin, 9.5, [crys], ad.pin ? 1.6 : undefined);
  });

  const tmp = new THREE.Color();
  const _p = new THREE.Vector3();

  const update: StageSceneModule['update'] = (time, dt, switches, params) => {
    const p = switches.pqcMigration ? params.migrationProgress : 0;
    const mode: CoreMode = p >= 0.98 ? 'resilient' : p > 0.02 || params.migrationRunning ? 'migrating' : 'threat';
    core.update(time, dt, mode, 1.1);

    const blend = 1 - Math.exp(-5 * Math.min(dt, 0.1));

    algoCrystals.forEach((c, i) => {
      c.rotation.y += dt * 0.9;
      c.position.y = 1.35 + Math.sin(time * 2 + i) * 0.1;
    });

    stations.forEach((st, i) => {
      const migrated = p >= st.threshold;
      const inTransit = !migrated && p >= st.threshold - 0.18 && p > 0.005;

      // Legacy ring scales away when migrated
      const legScale = migrated ? 0.01 : 1.0;
      st.legacyRing.scale.setScalar(THREE.MathUtils.damp(st.legacyRing.scale.x, legScale, 6, dt));
      st.legacyRing.rotation.y += dt * 1.1;
      st.legacyRing.position.y = THREE.MathUtils.damp(st.legacyRing.position.y, migrated ? 5.2 : 3.55, 5, dt);

      // PQC shield blooms in
      const pqcScale = migrated ? 1.0 : 0.01;
      st.pqcShield.scale.setScalar(THREE.MathUtils.damp(st.pqcShield.scale.x, pqcScale, 6, dt));
      st.pqcShield.rotation.y -= dt * 0.85;
      st.pqcShield.rotation.x += dt * 0.35;

      st.hybridHalo.visible = migrated && st.hasHybrid && switches.hybridCrypto;
      st.hybridHalo.rotation.z += dt * 1.1;

      const hex = migrated ? 0x22d3ee : inTransit ? 0xa855f7 : 0xef4444;
      tmp.setHex(hex);
      st.statusMat.color.lerp(tmp, blend);
      st.statusMat.emissive.lerp(tmp, blend);
      st.conduitMat.color.lerp(tmp, blend);
      st.conduitMat.emissive.lerp(tmp, blend);

      st.pulse.visible = inTransit || (params.migrationRunning && !migrated);
      if (st.pulse.visible) {
        const u = (time * 1.2 + i * 0.11) % 1;
        st.curve.getPointAt(u, _p);
        st.pulse.position.copy(_p);
      }
    });

    // Validation ring sweep when validated
    if (params.migrationValidated) {
      const w = (time * 0.48) % 1;
      valWave.scale.setScalar(1 + w * 13.5);
      valWaveMat.opacity = (1 - w) * 0.65;
    } else {
      valWaveMat.opacity = 0;
    }

    tmp.setHex(p >= 0.98 ? 0x06b6d4 : p > 0.05 ? 0x8b5cf6 : 0xf59e0b);
    rimMat.color.lerp(tmp, blend);
    rimMat.emissive.lerp(tmp, blend);
  };

  return { group, update };
}
