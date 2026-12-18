import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import type { ProceduralTextures } from './textures';
import type { InteractiveSimParams, SimulationSwitches } from '../types/simulation';

export const RAYCAST_LAYER = 1;

export interface InteractiveRegistration {
  hotspotId: string;
  hitMesh: THREE.Object3D;
  focusTarget: THREE.Vector3;
  focusDistance: number;
  highlightMeshes: THREE.Mesh[];
  pinAnchor?: THREE.Vector3;
}

export interface SceneBuildContext {
  mats: MaterialLibrary;
  textures: ProceduralTextures;
  registerHotspot: (reg: InteractiveRegistration) => void;
  trackGeo: <T extends THREE.BufferGeometry>(geo: T) => T;
}

export interface StageSceneModule {
  group: THREE.Group;
  update: (
    time: number,
    dt: number,
    switches: SimulationSwitches,
    params: InteractiveSimParams,
    isActive: boolean,
  ) => void;
  getAccentLight?: () => THREE.PointLight | null;
}

// Pre-allocated reusable scratch helpers (zero GC in render loop)
export const _v1 = new THREE.Vector3();
export const _v2 = new THREE.Vector3();
export const _v3 = new THREE.Vector3();
export const _quat = new THREE.Quaternion();
export const _mat4 = new THREE.Matrix4();
export const _color = new THREE.Color();
export const _dummy = new THREE.Object3D();

export function createPolygonShape(sides: number, radius: number, rotation = 0): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw, hh);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

export function addContactShadow(
  parent: THREE.Object3D,
  mats: MaterialLibrary,
  radius: number,
  x = 0,
  z = 0,
  y = 0.025,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mats.contactShadowMat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.renderOrder = 1;
  parent.add(mesh);
  return mesh;
}

/** Builds a precision tiered octagonal/circular architectural stage plinth grounded at y=0 (top surface at y=0.6) */
export function buildStagePlatform(
  ctx: SceneBuildContext,
  radius: number,
  accentHex: number,
  sides = 48,
): { group: THREE.Group; rimMat: THREE.MeshStandardMaterial; deckY: number } {
  const group = new THREE.Group();
  const deckY = 0.56;

  // Ground contact shadow beneath platform
  addContactShadow(group, ctx.mats, radius * 1.18, 0, 0, 0.02);

  // Lower matte obsidian bevel plinth
  const baseGeo = ctx.trackGeo(new THREE.CylinderGeometry(radius * 1.02, radius * 1.08, 0.34, sides));
  const base = new THREE.Mesh(baseGeo, ctx.mats.obsidianMatte);
  base.position.y = 0.17;
  base.receiveShadow = true;
  group.add(base);

  // Upper machined anodized slate tier
  const upperGeo = ctx.trackGeo(new THREE.CylinderGeometry(radius, radius * 1.02, 0.22, sides));
  const upper = new THREE.Mesh(upperGeo, ctx.mats.slateAnodized);
  upper.position.y = 0.45;
  upper.receiveShadow = true;
  group.add(upper);

  // Precision radial deck cap
  const deckGeo = ctx.trackGeo(new THREE.CircleGeometry(radius * 0.96, sides));
  const deck = new THREE.Mesh(deckGeo, ctx.mats.deckSurface);
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = deckY + 0.015;
  deck.receiveShadow = true;
  group.add(deck);

  // Luminous machined perimeter curb ring
  const rimMat = ctx.mats.createEmissive(accentHex, 1.35);
  const rimGeo = ctx.trackGeo(new THREE.TorusGeometry(radius * 0.985, 0.055, 10, sides));
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = deckY + 0.02;
  group.add(rim);

  // 4 brushed titanium structural anchor brackets around perimeter
  const bracketGeo = ctx.trackGeo(new THREE.BoxGeometry(1.4, 0.44, 0.55));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const b = new THREE.Mesh(bracketGeo, ctx.mats.titaniumBrushed);
    b.position.set(Math.cos(a) * (radius * 1.02), 0.36, Math.sin(a) * (radius * 1.02));
    b.rotation.y = -a + Math.PI / 2;
    b.castShadow = true;
    group.add(b);
  }

  return { group, rimMat, deckY };
}

export interface PacketStream {
  mesh: THREE.InstancedMesh;
  curves: THREE.CatmullRomCurve3[];
  tubeMeshes: THREE.Mesh[];
  tubeMaterials: THREE.MeshStandardMaterial[];
  update: (time: number, speed?: number) => void;
  setColorHex: (hex: number) => void;
}

/** Creates curved glowing conduits + InstancedMesh animated data packets (zero-GC update) */
export function createPacketStream(
  ctx: SceneBuildContext,
  pairs: Array<[THREE.Vector3, THREE.Vector3, number?]>,
  packetsPerCurve: number,
  colorHex: number,
  tubeRadius = 0.032,
  packetSize = 0.11,
): { group: THREE.Group; stream: PacketStream } {
  const group = new THREE.Group();
  const curves: THREE.CatmullRomCurve3[] = [];
  const tubeMeshes: THREE.Mesh[] = [];
  const tubeMaterials: THREE.MeshStandardMaterial[] = [];

  pairs.forEach(([start, end, arch = 1.6]) => {
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + arch;
    const curve = new THREE.CatmullRomCurve3([start.clone(), mid, end.clone()]);
    curves.push(curve);

    const tGeo = ctx.trackGeo(new THREE.TubeGeometry(curve, 24, tubeRadius, 6, false));
    const tMat = ctx.mats.track(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.58,
        roughness: 0.3,
        metalness: 0.1,
      }),
    );
    const tMesh = new THREE.Mesh(tGeo, tMat);
    group.add(tMesh);
    tubeMeshes.push(tMesh);
    tubeMaterials.push(tMat);
  });

  const total = curves.length * packetsPerCurve;
  const pGeo = ctx.trackGeo(new THREE.OctahedronGeometry(packetSize, 0));
  const pMat = ctx.mats.track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: colorHex,
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.0,
    }),
  );
  const inst = new THREE.InstancedMesh(pGeo, pMat, Math.max(1, total));
  inst.frustumCulled = false;
  group.add(inst);

  const update = (time: number, speed = 0.24) => {
    let idx = 0;
    for (let c = 0; c < curves.length; c++) {
      const curve = curves[c];
      for (let p = 0; p < packetsPerCurve; p++) {
        const u = (time * speed + p / packetsPerCurve + c * 0.19) % 1;
        curve.getPointAt(u, _v1);
        _dummy.position.copy(_v1);
        _dummy.rotation.set(time * 2.0 + idx, time * 2.6, 0);
        const s = 0.75 + 0.35 * Math.sin(u * Math.PI);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        inst.setMatrixAt(idx, _dummy.matrix);
        idx++;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
  };

  const setColorHex = (hex: number) => {
    pMat.emissive.setHex(hex);
    for (let i = 0; i < tubeMaterials.length; i++) {
      tubeMaterials[i].color.setHex(hex);
      tubeMaterials[i].emissive.setHex(hex);
    }
  };

  return { group, stream: { mesh: inst, curves, tubeMeshes, tubeMaterials, update, setColorHex } };
}

/** Registers an invisible hit-proxy sphere/box on RAYCAST_LAYER for crisp click/hover targeting */
export function attachHitProxy(
  ctx: SceneBuildContext,
  parent: THREE.Object3D,
  hotspotId: string,
  size: [number, number, number],
  localOffset: THREE.Vector3,
  worldBase: THREE.Vector3,
  focusDistance: number,
  highlightMeshes: THREE.Mesh[],
  pinYOffset?: number,
): THREE.Mesh {
  const geo = ctx.trackGeo(new THREE.BoxGeometry(size[0], size[1], size[2]));
  const hit = new THREE.Mesh(geo, ctx.mats.hitProxyMat);
  hit.position.copy(localOffset);
  hit.layers.set(RAYCAST_LAYER);
  hit.userData.hotspotId = hotspotId;
  parent.add(hit);

  const focusTarget = worldBase.clone().add(parent.position).add(localOffset);
  const pinAnchor =
    pinYOffset !== undefined
      ? worldBase.clone().add(parent.position).add(new THREE.Vector3(localOffset.x, localOffset.y + pinYOffset, localOffset.z))
      : undefined;

  ctx.registerHotspot({
    hotspotId,
    hitMesh: hit,
    focusTarget,
    focusDistance,
    highlightMeshes,
    pinAnchor,
  });

  return hit;
}

export function createHolographicPlate(
  ctx: SceneBuildContext,
  title: string,
  subtitle: string,
  accentHex: string,
  width: number,
  height: number,
  lines?: string[],
): THREE.Mesh {
  const tex = ctx.textures.createPlate(title, subtitle, accentHex, lines);
  const mat = ctx.mats.track(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const geo = ctx.trackGeo(new THREE.PlaneGeometry(width, height));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return mesh;
}

export function createHolographicSprite(
  ctx: SceneBuildContext,
  title: string,
  subtitle: string,
  accentHex: string,
  width: number,
  height: number,
  lines?: string[],
): THREE.Sprite {
  const tex = ctx.textures.createPlate(title, subtitle, accentHex, lines);
  const mat = ctx.mats.track(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    }),
  );
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width, height, 1);
  sprite.renderOrder = 4;
  return sprite;
}

/** Recursively disposes geometries and standalone materials not managed by MaterialLibrary */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.Points).isPoints) {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    }
  });
}
