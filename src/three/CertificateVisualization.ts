import * as THREE from 'three';
import {
  addContactShadow,
  attachHitProxy,
  createHolographicPlate,
  type SceneBuildContext,
} from './helpers';

export interface CertVisHandle {
  group: THREE.Group;
  update: (time: number, dt: number, selectedId: string | null, showExposure: boolean) => void;
}

/**
 * NODE 3A — Vertical Holographic PKI Certificate Trust Chain Monument
 * Root CA -> Intermediate CA (RSA & ECDSA) -> Leaf Certs -> Application -> End User
 */
export function createCertificateVisualization(
  ctx: SceneBuildContext,
  stageOrigin: THREE.Vector3,
  localPos: THREE.Vector3,
): CertVisHandle {
  const group = new THREE.Group();
  group.position.copy(localPos);

  addContactShadow(group, ctx.mats, 3.9, 0, 0, 0.02);

  const ped = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(3.2, 3.6, 0.36, 6)), ctx.mats.obsidianMatte);
  ped.position.y = 0.18;
  group.add(ped);

  interface CertNodeRef {
    id: string;
    ringMat: THREE.MeshStandardMaterial;
    mesh: THREE.Group;
    baseHex: number;
  }

  const nodes: CertNodeRef[] = [];

  const makeCertWafer = (
    id: string,
    title: string,
    sub: string,
    x: number,
    y: number,
    z: number,
    radius: number,
    baseHex: number,
    isCrown = false,
    pinY?: number,
  ) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);

    const ringMat = ctx.mats.createEmissive(baseHex, 1.55);
    const body = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(radius, radius * 0.94, isCrown ? 0.56 : 0.36, 6)),
      isCrown ? ctx.mats.goldCryo : ctx.mats.slateAnodized,
    );
    body.castShadow = true;
    cg.add(body);

    const glassCap = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, 0.14, 6)),
      ctx.mats.opticalGlass,
    );
    glassCap.position.y = isCrown ? 0.32 : 0.22;
    glassCap.renderOrder = 3;
    cg.add(glassCap);

    const halo = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(radius + 0.12, 0.042, 8, 30)), ringMat);
    halo.rotation.x = Math.PI / 2;
    cg.add(halo);

    const label = createHolographicPlate(ctx, title, sub, isCrown ? '#fbbf24' : '#f59e0b', 2.4, 0.82);
    label.position.set(0, 0.1, radius + 0.38);
    cg.add(label);

    group.add(cg);
    nodes.push({ id, ringMat, mesh: cg, baseHex });

    attachHitProxy(
      ctx,
      cg,
      id,
      [radius * 2.2, 1.15, radius * 2.2],
      new THREE.Vector3(0, 0, 0),
      stageOrigin.clone().add(localPos),
      10,
      [body],
      pinY,
    );
    return new THREE.Vector3(x, y, z);
  };

  const pRoot = makeCertWafer('n3-root-ca', 'Root CA', 'RSA-4096 · Trust Anchor', 0, 9.2, 0, 1.45, 0xfbbf24, true, 0.9);
  const pIntRsa = makeCertWafer('n3-inter-rsa', 'Intermediate CA', 'RSA-4096 Issuing', -1.8, 7.0, 0.3, 1.12, 0xf59e0b);
  const pIntEcc = makeCertWafer('n3-inter-ecc', 'Intermediate CA', 'ECDSA P-384 Issuing', 1.8, 7.0, -0.3, 1.12, 0xf59e0b);
  const pLeaf = makeCertWafer('n3-leaf-cert', 'Server TLS Cert', 'RSA-2048 Leaf (X.509)', -1.8, 4.9, 0.3, 1.05, 0xef4444, false, 0.85);
  const pEcdsa = makeCertWafer('n3-ecdsa-cert', 'ECDSA Cert', 'P-256 mTLS Leaf', 1.8, 4.9, -0.3, 1.0, 0xef4444);
  const pApp = makeCertWafer('n3-app', 'Application', 'Payments Portal', -0.9, 2.9, 0.2, 1.05, 0x38bdf8);
  const pTls = makeCertWafer('n3-tls-handshake', 'TLS Handshake', 'X25519 + Cert Verify', 1.5, 2.9, -0.2, 0.95, 0x38bdf8);
  const pUser = makeCertWafer('n3-end-user', 'End User', 'Trust-Store Verifier', 0, 1.15, 0, 1.25, 0x22d3ee);

  // Connecting vertical trust-chain verification conduits
  const links: Array<[THREE.Vector3, THREE.Vector3, string, string]> = [
    [pRoot, pIntRsa, 'n3-root-ca', 'n3-inter-rsa'],
    [pRoot, pIntEcc, 'n3-root-ca', 'n3-inter-ecc'],
    [pIntRsa, pLeaf, 'n3-inter-rsa', 'n3-leaf-cert'],
    [pIntEcc, pEcdsa, 'n3-inter-ecc', 'n3-ecdsa-cert'],
    [pLeaf, pApp, 'n3-leaf-cert', 'n3-app'],
    [pEcdsa, pTls, 'n3-ecdsa-cert', 'n3-tls-handshake'],
    [pApp, pUser, 'n3-app', 'n3-end-user'],
    [pTls, pUser, 'n3-tls-handshake', 'n3-end-user'],
  ];

  const linkMats: Array<{ mat: THREE.MeshStandardMaterial; a: string; b: string }> = [];
  links.forEach(([a, b, idA, idB]) => {
    const mid = a.clone().lerp(b, 0.5);
    const curve = new THREE.CatmullRomCurve3([a, mid, b]);
    const mat = ctx.mats.createEmissive(0xf59e0b, 1.15);
    const tube = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(curve, 16, 0.048, 8, false)), mat);
    group.add(tube);
    linkMats.push({ mat, a: idA, b: idB });
  });

  // Animated validation scan ring rising/falling along the trust tower
  const valRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(2.65, 0.032, 6, 48)), ctx.mats.emissiveAmber);
  valRing.rotation.x = Math.PI / 2;
  group.add(valRing);

  const chainIds = new Set(['n3-root-ca', 'n3-inter-rsa', 'n3-inter-ecc', 'n3-leaf-cert', 'n3-ecdsa-cert', 'n3-app', 'n3-end-user', 'n3-tls-handshake']);

  const update: CertVisHandle['update'] = (time, dt, selectedId, showExposure) => {
    valRing.position.y = 1.0 + ((time * 1.45) % 8.4);
    const anyChainSelected = selectedId !== null && chainIds.has(selectedId);

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.mesh.rotation.y = Math.sin(time * 0.4 + i) * 0.08;
      const isSelected = selectedId === n.id;
      const targetIntensity = isSelected ? 2.8 : anyChainSelected ? 1.85 : showExposure ? 1.45 : 0.7;
      n.ringMat.emissiveIntensity = THREE.MathUtils.damp(n.ringMat.emissiveIntensity, targetIntensity, 6, dt);
      n.ringMat.emissive.setHex(showExposure ? n.baseHex : 0x38bdf8);
    }

    for (let i = 0; i < linkMats.length; i++) {
      const l = linkMats[i];
      const highlight = anyChainSelected && (l.a === selectedId || l.b === selectedId || selectedId === 'n3-root-ca' || selectedId === 'n3-leaf-cert');
      l.mat.emissiveIntensity = THREE.MathUtils.damp(l.mat.emissiveIntensity, highlight ? 2.5 : showExposure ? 1.1 : 0.45, 6, dt);
      l.mat.emissive.setHex(highlight ? 0xef4444 : showExposure ? 0xf59e0b : 0x38bdf8);
    }
  };

  return { group, update };
}
