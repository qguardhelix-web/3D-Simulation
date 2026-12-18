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

function latLonToVec3(latDeg: number, lonDeg: number, r: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg + 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

/**
 * NODE 4 — Harvest Now, Decrypt Later (HNDL)
 * Stylized holographic Earth globe with global TLS arcs, passive adversary intercept tap,
 * and modular ciphertext archive vault filling across Financial / Health / Gov / R&D records.
 */
export function createHNDLVisualization(ctx: SceneBuildContext, origin: THREE.Vector3): StageSceneModule {
  const group = new THREE.Group();
  group.position.copy(origin);

  const { group: plat, rimMat, deckY } = buildStagePlatform(ctx, 14.4, 0xf97316, 48);
  group.add(plat);

  // --- LEFT: HOLOGRAPHIC EARTH GLOBE ---
  const globeGroup = new THREE.Group();
  globeGroup.position.set(-4.6, deckY + 4.9, 0);
  group.add(globeGroup);

  addContactShadow(group, ctx.mats, 4.4, -4.6, 0, deckY + 0.02);
  const gPed = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(2.4, 3.0, 0.45, 32)), ctx.mats.obsidianMatte);
  gPed.position.set(-4.6, deckY + 0.225, 0);
  group.add(gPed);

  const R = 4.15;
  const earthMat = ctx.mats.track(
    new THREE.MeshStandardMaterial({
      map: ctx.textures.earthAlbedo,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: ctx.textures.earthEmissive,
      emissiveIntensity: 0.95,
      roughness: 0.55,
      metalness: 0.3,
    }),
  );
  const earth = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(R, 40, 32)), earthMat);
  globeGroup.add(earth);

  // Atmospheric Fresnel rim shell
  const atmoMat = ctx.mats.createFresnelShader(0x082f49, 0x38bdf8, 0.65, 2.8);
  const atmo = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(R * 1.075, 32, 24)), atmoMat);
  globeGroup.add(atmo);

  // Outer machined orbital inclination ring
  const orbitRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(R * 1.24, 0.038, 8, 64)), ctx.mats.titaniumBrushed);
  orbitRing.rotation.set(Math.PI / 2.6, 0.3, 0);
  globeGroup.add(orbitRing);

  // Global enterprise hub beacons & TLS great-circle arcs
  const hubs: Array<[number, number]> = [
    [40.7, -74.0], // New York
    [51.5, -0.1], // London
    [50.1, 8.7], // Frankfurt
    [1.3, 103.8], // Singapore
    [35.7, 139.7], // Tokyo
    [37.7, -122.4], // San Francisco
  ];
  const hubVecs = hubs.map(([lat, lon]) => latLonToVec3(lat, lon, R + 0.05));
  const beaconGeo = ctx.trackGeo(new THREE.SphereGeometry(0.14, 10, 10));
  hubVecs.forEach((v) => {
    const b = new THREE.Mesh(beaconGeo, ctx.mats.emissiveCyan);
    b.position.copy(v);
    earth.add(b);
  });

  const arcCurves: THREE.CatmullRomCurve3[] = [];
  const arcPairs: Array<[number, number]> = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 3]];
  const arcMat = ctx.mats.createEmissive(0x38bdf8, 1.35);
  arcPairs.forEach(([i, j]) => {
    const a = hubVecs[i];
    const b = hubVecs[j];
    const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(R + 1.35);
    const c = new THREE.CatmullRomCurve3([a, mid, b]);
    arcCurves.push(c);
    const tube = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(c, 28, 0.036, 6, false)), arcMat);
    earth.add(tube);
  });

  const globePackets = new THREE.InstancedMesh(
    ctx.trackGeo(new THREE.OctahedronGeometry(0.11, 0)),
    ctx.mats.emissiveCyan,
    arcCurves.length * 2,
  );
  globePackets.frustumCulled = false;
  earth.add(globePackets);

  attachHitProxy(ctx, globeGroup, 'n4-globe', [8.6, 8.6, 8.6], new THREE.Vector3(0, 0, 0), origin, 14.5, [earth], 4.6);

  // --- CENTER: PASSIVE ADVERSARY INTERCEPT TAP ---
  const tapGroup = new THREE.Group();
  tapGroup.position.set(1.8, deckY, 0.8);
  group.add(tapGroup);
  addContactShadow(tapGroup, ctx.mats, 1.7, 0, 0, 0.02);

  const tapBase = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(1.15, 1.38, 0.42, 6)), ctx.mats.obsidianMatte);
  tapBase.position.y = 0.21;
  const tapCol = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.32, 0.48, 3.8, 8)), ctx.mats.slateAnodized);
  tapCol.position.y = 2.3;
  const tapMat = ctx.mats.createEmissive(0xf97316, 1.9);
  const tapPrism = new THREE.Mesh(ctx.trackGeo(new THREE.OctahedronGeometry(0.65, 0)), tapMat);
  tapPrism.position.y = 4.75;
  const tapRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.95, 0.04, 8, 24)), tapMat);
  tapRing.position.y = 4.75;
  tapGroup.add(tapBase, tapCol, tapPrism, tapRing);

  const tapPlate = createHolographicPlate(ctx, 'HARVEST TAP', 'Passive Copy', '#f97316', 2.2, 0.78);
  tapPlate.position.set(0, 6.2, 0);
  tapGroup.add(tapPlate);

  attachHitProxy(ctx, tapGroup, 'n4-tap', [2.6, 6.4, 2.6], new THREE.Vector3(0, 3.2, 0), origin, 11, [tapPrism]);

  // Siphon curve from Globe -> Tap -> Archive Vault
  const siphonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.6, deckY + 5.6, 0.2),
    new THREE.Vector3(1.8, deckY + 4.75, 0.8),
    new THREE.Vector3(4.6, deckY + 5.8, 0.4),
    new THREE.Vector3(6.8, deckY + 4.2, 0),
  ]);
  const siphonMat = ctx.mats.track(
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.6, transparent: true, opacity: 0.8 }),
  );
  const siphonTube = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(siphonCurve, 36, 0.06, 8, false)), siphonMat);
  group.add(siphonTube);

  const siphonPacketMat = ctx.mats.createEmissive(0xf97316, 2.3);
  const siphonPackets = new THREE.InstancedMesh(ctx.trackGeo(new THREE.OctahedronGeometry(0.14, 0)), siphonPacketMat, 10);
  siphonPackets.frustumCulled = false;
  group.add(siphonPackets);

  // --- RIGHT: ARCHIVED CIPHERTEXT VAULT (4 Regulated Sector Cylinders) ---
  const vaultGroup = new THREE.Group();
  vaultGroup.position.set(7.4, deckY, 0);
  group.add(vaultGroup);
  addContactShadow(vaultGroup, ctx.mats, 3.8, 0, 0, 0.02);

  const vBase = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(5.8, 0.42, 4.6)), ctx.mats.obsidianMatte);
  vBase.position.y = 0.21;
  vaultGroup.add(vBase);

  const vCanopy = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(5.6, 0.34, 4.4)), ctx.mats.titaniumBrushed);
  vCanopy.position.y = 6.9;
  vaultGroup.add(vCanopy);

  const sectors = [
    { label: 'Financial', x: -1.4, z: -0.95, retention: 12 },
    { label: 'Healthcare', x: 1.4, z: -0.95, retention: 25 },
    { label: 'Gov / Ent.', x: -1.4, z: 0.95, retention: 20 },
    { label: 'R&D IP', x: 1.4, z: 0.95, retention: 15 },
  ];

  const fillMeshes: THREE.Mesh[] = [];
  const fillMats: THREE.MeshStandardMaterial[] = [];
  const cylGlassGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.86, 0.86, 6.0, 24, 1, true));
  const cylFillGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.72, 0.72, 5.7, 20));
  cylFillGeo.translate(0, 2.85, 0); // pivot at bottom

  sectors.forEach((sec) => {
    const glass = new THREE.Mesh(cylGlassGeo, ctx.mats.opticalGlass);
    glass.position.set(sec.x, 3.45, sec.z);
    glass.renderOrder = 3;
    vaultGroup.add(glass);

    const fm = ctx.mats.createEmissive(0xf97316, 1.35);
    const fill = new THREE.Mesh(cylFillGeo, fm);
    fill.position.set(sec.x, 0.45, sec.z);
    fill.scale.y = 0.25;
    vaultGroup.add(fill);
    fillMeshes.push(fill);
    fillMats.push(fm);

    const tag = createHolographicPlate(ctx, sec.label, `~${sec.retention} yr`, '#fb923c', 1.75, 0.62);
    tag.position.set(sec.x, 1.0, sec.z + 1.0);
    vaultGroup.add(tag);
  });

  const vPlate = createHolographicPlate(ctx, 'CIPHERTEXT ARCHIVE', 'Stored for future CRQC', '#ef4444', 4.4, 1.15);
  vPlate.position.set(0, 8.2, 0);
  vaultGroup.add(vPlate);

  attachHitProxy(ctx, vaultGroup, 'n4-archive', [6.0, 7.6, 5.0], new THREE.Vector3(0, 3.8, 0), origin, 13, [vCanopy], 4.1);

  const _p = new THREE.Vector3();
  const tmp = new THREE.Color();

  const update: StageSceneModule['update'] = (time, dt, switches, params) => {
    earth.rotation.y += dt * 0.14;
    atmoMat.uniforms.uTime.value = time;
    tapPrism.rotation.y -= dt * 1.4;
    tapPrism.rotation.x += dt * 0.8;
    tapRing.rotation.x = Math.PI / 2 + Math.sin(time * 2) * 0.45;

    // Globe TLS packets
    let idx = 0;
    for (let c = 0; c < arcCurves.length; c++) {
      for (let k = 0; k < 2; k++) {
        const u = (time * 0.26 + k * 0.5 + c * 0.17) % 1;
        arcCurves[c].getPointAt(u, _p);
        _dummy.position.copy(_p);
        _dummy.rotation.set(time * 2, time * 1.6, 0);
        _dummy.scale.setScalar(0.85);
        _dummy.updateMatrix();
        globePackets.setMatrixAt(idx++, _dummy.matrix);
      }
    }
    globePackets.instanceMatrix.needsUpdate = true;

    const hndlOn = switches.hndlThreat;
    siphonTube.visible = hndlOn;
    siphonPackets.visible = hndlOn;

    const phase = params.hndlPhase; // 0 = Today, 0.5 = Harvest, 1 = Future
    const retention = params.hndlRetentionYears; // 1..30
    const isProtectedByPqc = switches.hybridCrypto && params.migrationProgress > 0.7;

    if (hndlOn) {
      const sSpeed = 0.28 + phase * 0.45;
      for (let i = 0; i < 10; i++) {
        const u = (time * sSpeed + i * 0.1) % 1;
        siphonCurve.getPointAt(u, _p);
        _dummy.position.copy(_p);
        _dummy.scale.setScalar(0.8 + phase * 0.45);
        _dummy.updateMatrix();
        siphonPackets.setMatrixAt(i, _dummy.matrix);
      }
      siphonPackets.instanceMatrix.needsUpdate = true;
    }

    const blend = 1 - Math.exp(-4.5 * Math.min(dt, 0.1));
    // Future decryption threshold is qualitative (longer retention + later phase => crimson exposure)
    for (let i = 0; i < sectors.length; i++) {
      const effectiveRetention = Math.min(30, retention + (sectors[i].retention - 15) * 0.45);
      const fillRatio = hndlOn ? THREE.MathUtils.clamp(0.18 + phase * 0.65 + (effectiveRetention / 30) * 0.22, 0.12, 0.98) : 0.08;
      fillMeshes[i].scale.y = THREE.MathUtils.damp(fillMeshes[i].scale.y, fillRatio, 4.5, dt);

      const exposureScore = phase * 0.7 + (effectiveRetention / 30) * 0.45;
      const hex = isProtectedByPqc
        ? 0x06b6d4
        : exposureScore > 0.85
          ? 0xef4444
          : exposureScore > 0.55
            ? 0xf97316
            : 0xfbbf24;
      tmp.setHex(hex);
      fillMats[i].color.lerp(tmp, blend);
      fillMats[i].emissive.lerp(tmp, blend);
    }

    const tapHex = isProtectedByPqc ? 0x06b6d4 : phase > 0.72 ? 0xef4444 : 0xf97316;
    tmp.setHex(tapHex);
    tapMat.color.lerp(tmp, blend);
    tapMat.emissive.lerp(tmp, blend);
    siphonMat.color.lerp(tmp, blend);
    siphonMat.emissive.lerp(tmp, blend);
    siphonPacketMat.emissive.lerp(tmp, blend);
    rimMat.color.lerp(tmp, blend);
    rimMat.emissive.lerp(tmp, blend);
  };

  return { group, update };
}
