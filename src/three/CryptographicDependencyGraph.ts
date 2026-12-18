import * as THREE from 'three';
import {
  addContactShadow,
  attachHitProxy,
  buildStagePlatform,
  createHolographicPlate,
  type SceneBuildContext,
  type StageSceneModule,
} from './helpers';
import { createCertificateVisualization } from './CertificateVisualization';

/**
 * NODE 3 — Certificate, PKI, Software Library & Supply-Chain Exposure
 * Combines CertificateVisualization (left) and 3D CryptographicDependencyGraph (right)
 * covering all 15 interactive cryptographic ecosystem assets.
 */
export function createCryptographicDependencyGraph(ctx: SceneBuildContext, origin: THREE.Vector3): StageSceneModule {
  const group = new THREE.Group();
  group.position.copy(origin);

  const { group: plat, rimMat, deckY } = buildStagePlatform(ctx, 14.8, 0xf59e0b, 48);
  group.add(plat);

  // Left Zone: Vertical PKI Certificate Trust Chain
  const certVis = createCertificateVisualization(ctx, origin, new THREE.Vector3(-6.2, deckY, 0.2));
  group.add(certVis.group);

  // Right Zone: 3-Tier Software Library & Supply-Chain Dependency Building Blocks
  const depGroup = new THREE.Group();
  depGroup.position.set(4.8, deckY, 0.2);
  group.add(depGroup);
  addContactShadow(depGroup, ctx.mats, 6.2, 0, 0, 0.02);

  const tierBase = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(10.8, 0.28, 7.6)), ctx.mats.obsidianMatte);
  tierBase.position.y = 0.14;
  tierBase.receiveShadow = true;
  depGroup.add(tierBase);

  interface DepBlock {
    id: string;
    pos: THREE.Vector3;
    accentMat: THREE.MeshStandardMaterial;
    mesh: THREE.Group;
    baseHex: number;
    downstream: string[];
  }

  const blocks: DepBlock[] = [];
  const blockMap = new Map<string, DepBlock>();

  const makeBlock = (
    id: string,
    title: string,
    sub: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    baseHex: number,
    downstream: string[] = [],
    pinY?: number,
  ) => {
    const bg = new THREE.Group();
    bg.position.set(x, y, z);

    const body = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, h, d)), ctx.mats.slateAnodized);
    body.castShadow = true;
    bg.add(body);

    const accentMat = ctx.mats.createEmissive(baseHex, 1.5);
    const collar = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08)), accentMat);
    collar.position.y = h / 2 - 0.14;
    bg.add(collar);

    const cap = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w * 0.86, 0.12, d * 0.86)), ctx.mats.titaniumBrushed);
    cap.position.y = h / 2 + 0.06;
    bg.add(cap);

    const plate = createHolographicPlate(ctx, title, sub, `#${baseHex.toString(16).padStart(6, '0')}`, Math.max(2.1, w * 1.1), 0.78);
    plate.position.set(0, 0, d / 2 + 0.08);
    bg.add(plate);

    depGroup.add(bg);

    const ref: DepBlock = { id, pos: new THREE.Vector3(x, y, z), accentMat, mesh: bg, baseHex, downstream };
    blocks.push(ref);
    blockMap.set(id, ref);

    attachHitProxy(
      ctx,
      bg,
      id,
      [w + 0.4, h + 0.4, d + 0.4],
      new THREE.Vector3(0, 0, 0),
      origin.clone().add(depGroup.position),
      10,
      [body],
      pinY,
    );
  };

  // Tier 1 (Bottom): Cryptographic Libraries & Source Code
  makeBlock('n3-crypto-lib', 'libcrypto-legacy', 'Shared Crypto Lib (Sim)', -2.0, 1.25, 0.4, 2.9, 1.65, 2.0, 0xef4444, ['n3-dependency', 'n3-ssh', 'n3-vpn', 'n3-source-code'], 1.2);
  makeBlock('n3-source-code', 'Source Code', 'Hardcoded RSA-OAEP', 2.4, 1.25, 0.4, 2.7, 1.55, 1.9, 0xf59e0b, ['n3-dependency', 'n3-api-auth']);

  // Tier 2 (Middle): Dependencies, KMS, Vendor
  makeBlock('n3-dependency', 'Auth Token SDK', 'Transitive Dep (RS256)', -0.2, 3.85, 0.6, 2.6, 1.35, 1.8, 0xf59e0b, ['n3-api-auth', 'n3-codesign']);
  makeBlock('n3-kms', 'Cloud KMS / HSM', 'AES-256 + RSA Wrap', -3.4, 3.85, -1.6, 2.4, 1.45, 1.7, 0x38bdf8, ['n3-codesign'], 1.1);
  makeBlock('n3-vendor', 'Vendor Integration', 'External mTLS Partner', 3.4, 3.85, -1.6, 2.5, 1.35, 1.7, 0x818cf8, ['n3-api-auth']);

  // Tier 3 (Top): Protocols, Signing, API Authentication
  makeBlock('n3-ssh', 'SSH Auth', 'RSA / Ed25519 Keys', -3.5, 6.45, 1.0, 2.1, 1.2, 1.5, 0xf59e0b);
  makeBlock('n3-vpn', 'VPN Crypto', 'IKEv2 / IPsec Tunnel', -1.1, 6.55, -1.4, 2.1, 1.2, 1.5, 0xf59e0b);
  makeBlock('n3-codesign', 'Code Signing', 'RSA-4096 Release Cert', 1.3, 6.55, -0.6, 2.2, 1.2, 1.5, 0xef4444);
  makeBlock('n3-api-auth', 'API Auth Gateway', 'JWKS · ECDSA · mTLS', 3.6, 6.45, 1.0, 2.2, 1.2, 1.5, 0xef4444);

  // Connecting dependency edges
  interface EdgeRef {
    from: string;
    to: string;
    mat: THREE.MeshStandardMaterial;
  }
  const edges: EdgeRef[] = [];
  blocks.forEach((src) => {
    src.downstream.forEach((dstId) => {
      const dst = blockMap.get(dstId);
      if (!dst) return;
      const mid = src.pos.clone().lerp(dst.pos, 0.5);
      mid.z += 0.35;
      const curve = new THREE.CatmullRomCurve3([src.pos, mid, dst.pos]);
      const mat = ctx.mats.createEmissive(0xf59e0b, 1.05);
      const tube = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(curve, 16, 0.042, 6, false)), mat);
      depGroup.add(tube);
      edges.push({ from: src.id, to: dst.id, mat });
    });
  });

  // Bridge conduit linking PKI tower to Dependency Graph (Cert -> API Auth / Lib)
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.2, deckY + 4.9, 0.2),
    new THREE.Vector3(-0.6, deckY + 6.4, 0.4),
    new THREE.Vector3(2.8, deckY + 3.85, 0.6),
  ]);
  const bridge = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(bridgeCurve, 24, 0.05, 8, false)), ctx.mats.emissiveAmber);
  group.add(bridge);

  const headerPlate = createHolographicPlate(
    ctx,
    'SUPPLY-CHAIN BLAST RADIUS',
    'Click libcrypto-legacy to trace cascade',
    '#f59e0b',
    5.4,
    1.1,
  );
  headerPlate.position.set(4.8, deckY + 8.9, -1.8);
  group.add(headerPlate);

  // Compute transitive downstream set on selection (small static graph, zero hot alloc)
  const getBlastSet = (rootId: string | null): Set<string> => {
    const set = new Set<string>();
    if (!rootId) return set;
    const queue = [rootId];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (set.has(cur)) continue;
      set.add(cur);
      const b = blockMap.get(cur);
      if (b) b.downstream.forEach((d) => queue.push(d));
    }
    return set;
  };

  let lastSel: string | null = '__init__';
  let blastSet = new Set<string>();

  const update: StageSceneModule['update'] = (time, dt, switches, params) => {
    const showExp = switches.cryptoExposure;
    certVis.update(time, dt, params.selectedHotspotId, showExp);

    if (params.selectedHotspotId !== lastSel) {
      lastSel = params.selectedHotspotId;
      blastSet = getBlastSet(lastSel);
    }

    const hasDepBlast = lastSel !== null && blockMap.has(lastSel);
    blocks.forEach((b, i) => {
      b.mesh.position.y = b.pos.y + Math.sin(time * 1.1 + i * 0.7) * 0.04;
      const inBlast = hasDepBlast && blastSet.has(b.id);
      const targetI = inBlast ? 2.75 : hasDepBlast ? 0.35 : showExp ? 1.45 : 0.65;
      b.accentMat.emissiveIntensity = THREE.MathUtils.damp(b.accentMat.emissiveIntensity, targetI, 6, dt);
      b.accentMat.emissive.setHex(inBlast ? 0xef4444 : showExp ? b.baseHex : 0x38bdf8);
    });

    edges.forEach((e) => {
      const active = hasDepBlast && blastSet.has(e.from) && blastSet.has(e.to);
      e.mat.emissiveIntensity = THREE.MathUtils.damp(e.mat.emissiveIntensity, active ? 2.6 : hasDepBlast ? 0.18 : showExp ? 1.0 : 0.4, 6, dt);
      e.mat.emissive.setHex(active ? 0xef4444 : showExp ? 0xf59e0b : 0x38bdf8);
    });

    rimMat.emissive.setHex(showExp ? 0xf59e0b : 0x38bdf8);
  };

  return { group, update };
}
