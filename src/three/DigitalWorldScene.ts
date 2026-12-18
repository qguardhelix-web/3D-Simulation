import * as THREE from 'three';
import {
  addContactShadow,
  attachHitProxy,
  buildStagePlatform,
  createHolographicPlate,
  createPacketStream,
  createPolygonShape,
  createRoundedRectShape,
  type SceneBuildContext,
  type StageSceneModule,
} from './helpers';

export interface InfraBuildingResult {
  group: THREE.Group;
  accentMat: THREE.MeshStandardMaterial;
  highlightMeshes: THREE.Mesh[];
  linkPoint: THREE.Vector3;
}

/** Shared composite enterprise infrastructure building generator (used by Node 0 & Node 7) */
export function buildServerCluster(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.55);
  addContactShadow(group, ctx.mats, 2.2, 0, 0, 0.02);

  // Plinth
  const plinth = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(3.4, 0.28, 2.0)), ctx.mats.obsidianMatte);
  plinth.position.y = 0.14;
  plinth.receiveShadow = true;
  group.add(plinth);

  const highlightMeshes: THREE.Mesh[] = [];
  const heights = [3.6, 4.3, 3.3];
  heights.forEach((h, i) => {
    const x = (i - 1) * 1.05;
    const body = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.88, h, 1.32)), ctx.mats.slateAnodized);
    body.position.set(x, 0.28 + h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);
    highlightMeshes.push(body);

    const face = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.76, h - 0.3)), ctx.mats.serverFront);
    face.position.set(x, 0.28 + h / 2, 0.67);
    group.add(face);

    const cap = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.94, 0.12, 1.38)), ctx.mats.titaniumBrushed);
    cap.position.set(x, 0.28 + h + 0.06, 0);
    group.add(cap);

    const strip = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.82, 0.06, 0.08)), accentMat);
    strip.position.set(x, 0.28 + h + 0.14, 0.58);
    group.add(strip);
  });

  // Overhead busbar connecting racks
  const bus = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.5, 8)), ctx.mats.copperCryo);
  bus.rotation.z = Math.PI / 2;
  bus.position.set(0, 4.78, -0.35);
  group.add(bus);

  return { group, accentMat, highlightMeshes, linkPoint: new THREE.Vector3(0, 2.8, 0) };
}

export function buildDatabaseVault(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.5);
  addContactShadow(group, ctx.mats, 1.85, 0, 0, 0.02);

  const pts = [
    new THREE.Vector2(1.45, 0),
    new THREE.Vector2(1.38, 0.35),
    new THREE.Vector2(1.25, 0.45),
    new THREE.Vector2(1.25, 2.55),
    new THREE.Vector2(1.38, 2.68),
    new THREE.Vector2(1.15, 3.05),
    new THREE.Vector2(0.01, 3.12),
  ];
  const vault = new THREE.Mesh(ctx.trackGeo(new THREE.LatheGeometry(pts, 28)), ctx.mats.slateAnodized);
  vault.castShadow = true;
  vault.receiveShadow = true;
  group.add(vault);

  // 4 glowing platter sealing rings
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(1.28, 0.055, 8, 32)), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.78 + i * 0.52;
    group.add(ring);
  }

  // Vertical titanium locking ribs
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const rib = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.18, 2.2, 0.24)), ctx.mats.titaniumBrushed);
    rib.position.set(Math.cos(a) * 1.24, 1.55, Math.sin(a) * 1.24);
    rib.rotation.y = -a;
    group.add(rib);
  }

  // Crown medallion
  const crown = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.55, 0.05, 8, 24)), ctx.mats.goldCryo);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 3.18;
  group.add(crown);

  return { group, accentMat, highlightMeshes: [vault], linkPoint: new THREE.Vector3(0, 2.2, 0) };
}

export function buildCloudCluster(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.6);
  addContactShadow(group, ctx.mats, 2.0, 0, 0, 0.02);

  const hex = createPolygonShape(6, 1.45, 0);
  const baseGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(hex, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1 }),
  );
  baseGeo.rotateX(-Math.PI / 2);
  const base = new THREE.Mesh(baseGeo, ctx.mats.obsidianMatte);
  base.position.y = 0.06;
  group.add(base);

  // 3 optical uplift pillars
  const pillarCoords: Array<[number, number]> = [
    [-0.75, 0.4],
    [0.75, 0.4],
    [0, -0.8],
  ];
  pillarCoords.forEach(([x, z]) => {
    const p = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.85, 8)), ctx.mats.titaniumBrushed);
    p.position.set(x, 1.15, z);
    group.add(p);
  });

  // Floating glass hexagonal cloud node pods
  const podShape = createPolygonShape(6, 0.72, Math.PI / 6);
  const podGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(podShape, { depth: 0.65, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }),
  );
  podGeo.rotateX(-Math.PI / 2);

  const highlightMeshes: THREE.Mesh[] = [];
  const offsets: Array<[number, number, number, number]> = [
    [0, 2.3, 0, 1.15],
    [-0.95, 1.9, 0.35, 0.8],
    [0.95, 1.9, 0.35, 0.8],
    [0, 1.95, -0.88, 0.82],
  ];
  offsets.forEach(([x, y, z, s]) => {
    const pod = new THREE.Mesh(podGeo, ctx.mats.opticalGlassCyan);
    pod.position.set(x, y, z);
    pod.scale.setScalar(s);
    pod.renderOrder = 3;
    group.add(pod);
    highlightMeshes.push(pod);

    const core = new THREE.Mesh(ctx.trackGeo(new THREE.OctahedronGeometry(0.22 * s, 0)), accentMat);
    core.position.set(x, y + 0.36 * s, z);
    group.add(core);
  });

  return { group, accentMat, highlightMeshes, linkPoint: new THREE.Vector3(0, 2.5, 0) };
}

export function buildGatewayArch(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.65);
  addContactShadow(group, ctx.mats, 1.9, 0, 0, 0.02);

  const pad = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(3.1, 0.24, 1.3)), ctx.mats.obsidianMatte);
  pad.position.y = 0.12;
  group.add(pad);

  const left = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.45, 3.3, 0.72)), ctx.mats.slateAnodized);
  left.position.set(-1.18, 1.85, 0);
  left.castShadow = true;
  const right = left.clone();
  right.position.x = 1.18;
  const lintel = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(3.05, 0.44, 0.82)), ctx.mats.titaniumBrushed);
  lintel.position.set(0, 3.6, 0);
  lintel.castShadow = true;
  group.add(left, right, lintel);

  const trim = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.6, 0.08, 0.12)), accentMat);
  trim.position.set(0, 3.34, 0.38);
  group.add(trim);

  // Translucent inspection barrier
  const barrier = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(1.88, 3.05)),
    ctx.mats.createScanBeamShader(accentHex),
  );
  barrier.position.set(0, 1.78, 0);
  group.add(barrier);

  return { group, accentMat, highlightMeshes: [left, right, lintel], linkPoint: new THREE.Vector3(0, 2.0, 0) };
}

export function buildWebAppPortal(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.5);
  addContactShadow(group, ctx.mats, 1.65, 0, 0, 0.02);

  const base = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(1.3, 1.45, 0.25, 6)), ctx.mats.obsidianMatte);
  base.position.y = 0.125;
  group.add(base);

  const towerA = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.05, 3.4, 0.42)), ctx.mats.slateAnodized);
  towerA.position.set(-0.38, 1.9, -0.18);
  towerA.rotation.y = 0.2;
  towerA.castShadow = true;

  const towerB = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.15, 2.7, 0.26)), ctx.mats.opticalGlass);
  towerB.position.set(0.36, 1.6, 0.24);
  towerB.rotation.y = -0.18;
  towerB.renderOrder = 3;

  const frameB = new THREE.LineSegments(
    ctx.trackGeo(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.15, 2.7, 0.26))),
    ctx.mats.wireframeCyan,
  );
  frameB.position.copy(towerB.position);
  frameB.rotation.copy(towerB.rotation);

  const glowBar = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.85, 0.08, 0.46)), accentMat);
  glowBar.position.set(-0.38, 3.65, -0.18);
  glowBar.rotation.y = 0.2;

  group.add(towerA, towerB, frameB, glowBar);
  return { group, accentMat, highlightMeshes: [towerA, towerB], linkPoint: new THREE.Vector3(0, 2.3, 0) };
}

export function buildApiMesh(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.55);
  addContactShadow(group, ctx.mats, 1.6, 0, 0, 0.02);

  const base = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(1.25, 1.38, 0.22, 8)), ctx.mats.obsidianMatte);
  base.position.y = 0.11;
  group.add(base);

  const highlightMeshes: THREE.Mesh[] = [];
  const hexGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.72, 6));
  const coords: Array<[number, number, number]> = [
    [0, 0.7, 0],
    [0.72, 0.7, 0.22],
    [-0.72, 0.7, 0.22],
    [0, 0.7, -0.75],
    [0, 1.52, -0.18],
  ];
  coords.forEach(([x, y, z], i) => {
    const m = new THREE.Mesh(hexGeo, i === 4 ? ctx.mats.titaniumBrushed : ctx.mats.slateAnodized);
    m.position.set(x, y, z);
    m.castShadow = true;
    group.add(m);
    highlightMeshes.push(m);

    const cap = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 6)), accentMat);
    cap.position.set(x, y + 0.39, z);
    group.add(cap);
  });

  return { group, accentMat, highlightMeshes, linkPoint: new THREE.Vector3(0, 1.6, 0) };
}

export function buildCertSpire(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.6);
  addContactShadow(group, ctx.mats, 1.4, 0, 0, 0.02);

  const ped = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.95, 1.15, 0.42, 6)), ctx.mats.obsidianMatte);
  ped.position.y = 0.21;
  group.add(ped);

  const crystal = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.32, 0.62, 2.7, 6)), ctx.mats.opticalGlass);
  crystal.position.y = 1.85;
  crystal.renderOrder = 3;
  group.add(crystal);

  const tip = new THREE.Mesh(ctx.trackGeo(new THREE.OctahedronGeometry(0.36, 0)), ctx.mats.goldCryo);
  tip.position.y = 3.55;
  group.add(tip);

  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.72 - i * 0.1, 0.04, 8, 24)), accentMat);
    r.rotation.x = Math.PI / 2;
    r.position.y = 1.1 + i * 0.78;
    group.add(r);
  }

  return { group, accentMat, highlightMeshes: [crystal, tip], linkPoint: new THREE.Vector3(0, 2.5, 0) };
}

export function buildRepoVault(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.45);
  addContactShadow(group, ctx.mats, 1.45, 0, 0, 0.02);

  const cradle = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.1, 0.28, 1.45)), ctx.mats.obsidianMatte);
  cradle.position.y = 0.14;
  group.add(cradle);

  const highlightMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.36, 2.0 + (i % 2) * 0.35, 1.1)), ctx.mats.slateAnodized);
    blade.position.set(-0.68 + i * 0.45, 0.28 + (2.0 + (i % 2) * 0.35) / 2, 0);
    blade.castShadow = true;
    group.add(blade);
    highlightMeshes.push(blade);

    const notch = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.22, 0.06, 0.14)), accentMat);
    notch.position.set(-0.68 + i * 0.45, 0.28 + (2.0 + (i % 2) * 0.35) + 0.04, 0.42);
    group.add(notch);
  }
  return { group, accentMat, highlightMeshes, linkPoint: new THREE.Vector3(0, 1.8, 0) };
}

export function buildCryptoLibChip(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.55);
  addContactShadow(group, ctx.mats, 1.55, 0, 0, 0.02);

  const rr = createRoundedRectShape(1.9, 1.9, 0.22);
  const pkgGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(rr, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 }),
  );
  pkgGeo.rotateX(-Math.PI / 2);
  const pkg = new THREE.Mesh(pkgGeo, ctx.mats.obsidianMatte);
  pkg.position.y = 0.38;
  pkg.castShadow = true;
  group.add(pkg);

  const die = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.15, 0.12, 1.15)),
    ctx.mats.track(new THREE.MeshStandardMaterial({ map: ctx.textures.qpuDie, roughness: 0.25, metalness: 0.65 })),
  );
  die.position.y = 0.82;
  group.add(die);

  // Gold perimeter pins
  const pinGeo = ctx.trackGeo(new THREE.BoxGeometry(0.08, 0.22, 0.22));
  for (let i = -2; i <= 2; i++) {
    const p1 = new THREE.Mesh(pinGeo, ctx.mats.goldCryo);
    p1.position.set(i * 0.3, 0.32, 1.02);
    const p2 = p1.clone();
    p2.position.z = -1.02;
    group.add(p1, p2);
  }

  const halo = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.75, 0.04, 8, 28)), accentMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.45;
  group.add(halo);

  return { group, accentMat, highlightMeshes: [pkg, die], linkPoint: new THREE.Vector3(0, 1.4, 0) };
}

export function buildVendorDock(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.5);
  addContactShadow(group, ctx.mats, 1.45, 0, 0, 0.02);

  const base = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(1.1, 1.25, 0.26, 8)), ctx.mats.obsidianMatte);
  base.position.y = 0.13;
  const mast = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.18, 0.26, 2.2, 12)), ctx.mats.titaniumBrushed);
  mast.position.y = 1.3;
  const dish = new THREE.Mesh(
    ctx.trackGeo(new THREE.LatheGeometry([new THREE.Vector2(0.05, 0), new THREE.Vector2(0.6, 0.14), new THREE.Vector2(1.0, 0.48)], 24)),
    ctx.mats.slateAnodized,
  );
  dish.position.set(0, 2.55, 0);
  dish.rotation.x = Math.PI / 4;
  const ring = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.95, 0.04, 8, 24)), accentMat);
  ring.rotation.x = Math.PI / 2 + Math.PI / 4;
  ring.position.set(0, 2.86, 0.3);
  group.add(base, mast, dish, ring);

  return { group, accentMat, highlightMeshes: [dish, mast], linkPoint: new THREE.Vector3(0, 2.6, 0) };
}

export function buildUserTerminals(ctx: SceneBuildContext, accentHex: number): InfraBuildingResult {
  const group = new THREE.Group();
  const accentMat = ctx.mats.createEmissive(accentHex, 1.45);
  addContactShadow(group, ctx.mats, 1.55, 0, 0, 0.02);

  const desk = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(1.25, 1.35, 0.22, 24)), ctx.mats.obsidianMatte);
  desk.position.y = 0.11;
  group.add(desk);

  const highlightMeshes: THREE.Mesh[] = [];
  [-0.65, 0, 0.65].forEach((x, i) => {
    const z = i === 1 ? -0.35 : 0.28;
    const stand = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.18, 0.72, 0.18)), ctx.mats.titaniumBrushed);
    stand.position.set(x, 0.58, z);
    const screen = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.76, 0.52, 0.06)), ctx.mats.slateAnodized);
    screen.position.set(x, 1.08, z);
    screen.rotation.y = (i - 1) * -0.35;
    const glow = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.64, 0.38)), accentMat);
    glow.position.set(0, 0, 0.036);
    screen.add(glow);
    group.add(stand, screen);
    highlightMeshes.push(screen);
  });

  return { group, accentMat, highlightMeshes, linkPoint: new THREE.Vector3(0, 1.2, 0) };
}

/** NODE 0 — The Connected Digital Infrastructure */
export function createDigitalWorldScene(ctx: SceneBuildContext, origin: THREE.Vector3): StageSceneModule {
  const group = new THREE.Group();
  group.position.copy(origin);

  const { group: plat, rimMat, deckY } = buildStagePlatform(ctx, 13.8, 0x38bdf8, 48);
  group.add(plat);

  // Centerpiece: Classical TLS / RSA / ECC / SHA cryptographic ring plaza
  const plazaGroup = new THREE.Group();
  plazaGroup.position.set(0, deckY, 0);
  group.add(plazaGroup);

  const hubPed = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(2.1, 2.5, 0.45, 32)), ctx.mats.obsidianMatte);
  hubPed.position.y = 0.225;
  plazaGroup.add(hubPed);

  const rsaRingMat = ctx.mats.createEmissive(0x38bdf8, 1.75);
  const eccRingMat = ctx.mats.createEmissive(0xfbbf24, 1.45);
  const rsaRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(1.45, 0.06, 10, 48)), rsaRingMat);
  rsaRing.position.y = 2.6;
  const eccRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(1.05, 0.05, 10, 40)), eccRingMat);
  eccRing.position.y = 2.6;
  eccRing.rotation.x = Math.PI / 3;
  const hashRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(1.9, 0.035, 8, 48)), ctx.mats.titaniumBrushed);
  hashRing.rotation.x = Math.PI / 2;
  hashRing.position.y = 0.85;

  const coreLock = new THREE.Mesh(ctx.trackGeo(new THREE.OctahedronGeometry(0.56, 0)), ctx.mats.opticalGlassCyan);
  coreLock.position.y = 2.6;
  coreLock.renderOrder = 3;
  plazaGroup.add(rsaRing, eccRing, hashRing, coreLock);

  // Expanding TLS handshake wave ring
  const tlsWaveMat = ctx.mats.track(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }),
  );
  const tlsWave = new THREE.Mesh(ctx.trackGeo(new THREE.RingGeometry(0.9, 1.04, 48)), tlsWaveMat);
  tlsWave.rotation.x = -Math.PI / 2;
  tlsWave.position.y = 0.52;
  plazaGroup.add(tlsWave);

  const plate = createHolographicPlate(ctx, 'TLS 1.3 · RSA / ECC', 'SHA-256 · AES-256-GCM', '#38bdf8', 2.8, 0.96);
  plate.position.set(0, 4.7, 0);
  plazaGroup.add(plate);

  attachHitProxy(ctx, plazaGroup, 'n0-tls', [3.6, 4.2, 3.6], new THREE.Vector3(0, 2.2, 0), origin, 13, [coreLock], 2.5);

  // 11 interconnected enterprise infrastructure components
  const defs: Array<{
    id: string;
    x: number;
    z: number;
    rot: number;
    builder: (c: SceneBuildContext, hex: number) => InfraBuildingResult;
    baseHex: number;
    vulnerable: boolean;
    size: [number, number, number];
    pinY?: number;
  }> = [
    { id: 'n0-servers', x: -5.2, z: -6.2, rot: 0.55, builder: buildServerCluster, baseHex: 0x38bdf8, vulnerable: true, size: [3.6, 4.8, 2.2], pinY: 2.8 },
    { id: 'n0-cloud', x: 4.8, z: -6.8, rot: -0.45, builder: buildCloudCluster, baseHex: 0x38bdf8, vulnerable: true, size: [3.4, 3.8, 3.4], pinY: 2.4 },
    { id: 'n0-database', x: 9.0, z: -1.8, rot: -1.2, builder: buildDatabaseVault, baseHex: 0x22d3ee, vulnerable: false, size: [3.0, 3.6, 3.0], pinY: 2.1 },
    { id: 'n0-webapp', x: 7.4, z: 5.2, rot: -2.2, builder: buildWebAppPortal, baseHex: 0x38bdf8, vulnerable: true, size: [2.8, 4.0, 2.2] },
    { id: 'n0-api', x: 2.0, z: 8.8, rot: Math.PI, builder: buildApiMesh, baseHex: 0x38bdf8, vulnerable: true, size: [2.8, 2.6, 2.8] },
    { id: 'n0-gateway', x: -4.6, z: 8.2, rot: 2.55, builder: buildGatewayArch, baseHex: 0x38bdf8, vulnerable: true, size: [3.3, 4.0, 1.8], pinY: 2.4 },
    { id: 'n0-certs', x: -9.2, z: 3.4, rot: 1.9, builder: buildCertSpire, baseHex: 0xfbbf24, vulnerable: true, size: [2.4, 4.0, 2.4] },
    { id: 'n0-repo', x: -9.4, z: -2.4, rot: 1.25, builder: buildRepoVault, baseHex: 0x38bdf8, vulnerable: true, size: [2.6, 2.8, 2.0] },
    { id: 'n0-vendor', x: -0.2, z: -9.8, rot: 0, builder: buildVendorDock, baseHex: 0x818cf8, vulnerable: true, size: [2.4, 3.4, 2.4] },
    { id: 'n0-lib', x: -4.4, z: 2.6, rot: 0.4, builder: buildCryptoLibChip, baseHex: 0x38bdf8, vulnerable: true, size: [2.4, 2.0, 2.4] },
    { id: 'n0-users', x: 4.5, z: 2.0, rot: -0.9, builder: buildUserTerminals, baseHex: 0x38bdf8, vulnerable: false, size: [2.6, 2.0, 2.4] },
  ];

  const entries: Array<{ res: InfraBuildingResult; baseHex: number; vulnerable: boolean }> = [];
  const hubPt = new THREE.Vector3(0, deckY + 2.1, 0);
  const pairs: Array<[THREE.Vector3, THREE.Vector3, number]> = [];

  defs.forEach((d) => {
    const res = d.builder(ctx, d.baseHex);
    res.group.position.set(d.x, deckY, d.z);
    res.group.rotation.y = d.rot;
    group.add(res.group);
    entries.push({ res, baseHex: d.baseHex, vulnerable: d.vulnerable });

    const localCenter = new THREE.Vector3(0, d.size[1] / 2, 0);
    attachHitProxy(ctx, res.group, d.id, d.size, localCenter, origin, 10.5, res.highlightMeshes, d.pinY);

    const endPt = new THREE.Vector3(d.x, deckY + res.linkPoint.y, d.z);
    pairs.push([hubPt, endPt, 1.5]);
  });

  // Ring perimeter links between key neighboring systems
  pairs.push([
    new THREE.Vector3(-5.2, deckY + 2.6, -6.2),
    new THREE.Vector3(4.8, deckY + 2.5, -6.8),
    1.8,
  ]);
  pairs.push([
    new THREE.Vector3(4.8, deckY + 2.5, -6.8),
    new THREE.Vector3(9.0, deckY + 2.2, -1.8),
    1.4,
  ]);
  pairs.push([
    new THREE.Vector3(7.4, deckY + 2.2, 5.2),
    new THREE.Vector3(-4.6, deckY + 2.0, 8.2),
    1.8,
  ]);

  const { group: streamGroup, stream } = createPacketStream(ctx, pairs, 2, 0x38bdf8, 0.032, 0.11);
  group.add(streamGroup);

  const tmpCol = new THREE.Color();

  const update: StageSceneModule['update'] = (time, dt, switches, params) => {
    rsaRing.rotation.y += dt * 0.52;
    rsaRing.rotation.x = 0.4 + Math.sin(time * 0.7) * 0.25;
    eccRing.rotation.z -= dt * 0.68;
    hashRing.rotation.z += dt * 0.22;
    coreLock.rotation.y -= dt * 0.8;
    plate.rotation.y = Math.sin(time * 0.3) * 0.15;

    // TLS handshake ring wave
    const w = (time * 0.55) % 1;
    tlsWave.scale.setScalar(1 + w * 4.2);
    tlsWaveMat.opacity = switches.classicalCrypto ? (1 - w) * 0.55 : 0;

    streamGroup.visible = switches.classicalCrypto || switches.cryptoExposure || switches.pqcMigration;
    const isExposedHighlight = switches.quantumThreat && switches.cryptoExposure && !switches.secureInfrastructure;
    const isMigratedLook = switches.pqcMigration && params.migrationProgress > 0.75;

    const streamHex = isMigratedLook
      ? 0x06b6d4
      : isExposedHighlight
        ? 0xf59e0b
        : switches.hybridCrypto && params.migrationProgress > 0.2
          ? 0xa855f7
          : 0x38bdf8;
    stream.setColorHex(streamHex);
    if (streamGroup.visible) {
      stream.update(time, 0.24);
    }

    const blend = 1 - Math.exp(-4 * Math.min(dt, 0.1));
    tmpCol.setHex(streamHex);
    rsaRingMat.color.lerp(tmpCol, blend);
    rsaRingMat.emissive.lerp(tmpCol, blend);
    rimMat.color.lerp(tmpCol, blend);
    rimMat.emissive.lerp(tmpCol, blend);

    entries.forEach(({ res, baseHex, vulnerable }) => {
      const targetHex = isMigratedLook
        ? 0x22d3ee
        : vulnerable && switches.cryptoExposure && switches.quantumThreat && !switches.classicalCrypto
          ? 0xef4444
          : vulnerable && switches.cryptoExposure && params.shorStep >= 3
            ? 0xf59e0b
            : baseHex;
      tmpCol.setHex(targetHex);
      res.accentMat.color.lerp(tmpCol, blend);
      res.accentMat.emissive.lerp(tmpCol, blend);
    });
  };

  return { group, update };
}
