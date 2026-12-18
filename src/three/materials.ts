import * as THREE from 'three';
import type { ProceduralTextures } from './textures';

export interface MaterialLibrary {
  isSoftwareGl: boolean;
  obsidianMatte: THREE.MeshStandardMaterial;
  slateAnodized: THREE.MeshStandardMaterial;
  titaniumBrushed: THREE.MeshPhysicalMaterial;
  goldCryo: THREE.MeshPhysicalMaterial;
  copperCryo: THREE.MeshPhysicalMaterial;
  silverChrome: THREE.MeshStandardMaterial;
  siliconDark: THREE.MeshStandardMaterial;
  opticalGlass: THREE.MeshPhysicalMaterial;
  opticalGlassCyan: THREE.MeshPhysicalMaterial;
  opticalGlassViolet: THREE.MeshPhysicalMaterial;
  serverFront: THREE.MeshStandardMaterial;
  deckSurface: THREE.MeshStandardMaterial;
  emissiveCyan: THREE.MeshStandardMaterial;
  emissiveBlue: THREE.MeshStandardMaterial;
  emissiveViolet: THREE.MeshStandardMaterial;
  emissiveAmber: THREE.MeshStandardMaterial;
  emissiveCrimson: THREE.MeshStandardMaterial;
  emissiveGold: THREE.MeshStandardMaterial;
  emissiveWhite: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  hitProxyMat: THREE.MeshBasicMaterial;
  wireframeCyan: THREE.LineBasicMaterial;
  wireframeViolet: THREE.LineBasicMaterial;
  wireframeAmber: THREE.LineBasicMaterial;
  createEmissive: (hex: number, intensity?: number) => THREE.MeshStandardMaterial;
  createFresnelShader: (baseHex: number, rimHex: number, opacity?: number, power?: number) => THREE.ShaderMaterial;
  createWaveShader: () => THREE.ShaderMaterial;
  createHexShieldShader: () => THREE.ShaderMaterial;
  createScanBeamShader: (hex: number) => THREE.ShaderMaterial;
  createSkyDomeShader: () => THREE.ShaderMaterial;
  track: <T extends THREE.Material>(mat: T) => T;
  dispose: () => void;
}

export function createMaterialLibrary(
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): MaterialLibrary {
  const owned: THREE.Material[] = [];
  const track = <T extends THREE.Material>(mat: T): T => {
    owned.push(mat);
    return mat;
  };

  // Matte basalt/obsidian for plinths & structural bases (high roughness)
  const obsidianMatte = track(
    new THREE.MeshStandardMaterial({
      color: 0x0b1222,
      roughness: 0.78,
      metalness: 0.14,
    }),
  );

  // Anodized dark slate for server enclosures & frames
  const slateAnodized = track(
    new THREE.MeshStandardMaterial({
      color: 0x18253c,
      roughness: 0.42,
      metalness: 0.68,
      bumpMap: textures.brushedBump,
      bumpScale: 0.008,
    }),
  );

  // Machined brushed titanium for architectural rings & accents
  const titaniumBrushed = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x8ea4c2,
      roughness: 0.22,
      metalness: 0.9,
      anisotropy: isSoftwareGl ? 0 : 0.7,
      anisotropyRotation: Math.PI / 4,
      bumpMap: textures.brushedBump,
      bumpScale: 0.01,
    }),
  );

  // 24k gold-plated oxygen-free copper for dilution refrigerator plates
  const goldCryo = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdfb151,
      roughness: 0.17,
      metalness: 0.96,
      anisotropy: isSoftwareGl ? 0 : 0.85,
      clearcoat: 0.25,
      clearcoatRoughness: 0.15,
      bumpMap: textures.brushedBump,
      bumpScale: 0.008,
    }),
  );

  // Brushed cryogenic copper for coaxial lines & shielding
  const copperCryo = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xc27748,
      roughness: 0.22,
      metalness: 0.93,
      anisotropy: isSoftwareGl ? 0 : 0.65,
    }),
  );

  // Stainless steel struts & cryo bolts
  const silverChrome = track(
    new THREE.MeshStandardMaterial({
      color: 0xd0dce8,
      roughness: 0.14,
      metalness: 0.96,
    }),
  );

  const siliconDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x141d2e,
      roughness: 0.2,
      metalness: 0.75,
    }),
  );

  // Optical glass — software WebGL skips extra transmission pass
  const makeGlass = (color: number, attenuation: number, swOpacity: number) =>
    track(
      new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.05,
        roughness: 0.08,
        transmission: isSoftwareGl ? 0 : 0.78,
        transparent: true,
        opacity: isSoftwareGl ? swOpacity : 0.92,
        ior: 1.5,
        thickness: 0.6,
        attenuationColor: new THREE.Color(attenuation),
        attenuationDistance: 3.5,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        depthWrite: false,
      }),
    );

  const opticalGlass = makeGlass(0xdbeafe, 0x38bdf8, 0.22);
  const opticalGlassCyan = makeGlass(0xa5f3fc, 0x06b6d4, 0.28);
  const opticalGlassViolet = makeGlass(0xddd6fe, 0x8b5cf6, 0.28);

  const serverFront = track(
    new THREE.MeshStandardMaterial({
      map: textures.serverBezel,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: textures.serverBezelEmissive,
      emissiveIntensity: 0.9,
      roughness: 0.45,
      metalness: 0.5,
    }),
  );

  const deckSurface = track(
    new THREE.MeshStandardMaterial({
      map: textures.deckRadial,
      roughness: 0.68,
      metalness: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const createEmissive = (hex: number, intensity = 1.65) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: intensity,
        roughness: 0.25,
        metalness: 0.1,
      }),
    );

  const emissiveCyan = createEmissive(0x22d3ee, 1.8);
  const emissiveBlue = createEmissive(0x38bdf8, 1.6);
  const emissiveViolet = createEmissive(0xa855f7, 1.85);
  const emissiveAmber = createEmissive(0xf59e0b, 1.75);
  const emissiveCrimson = createEmissive(0xef4444, 1.9);
  const emissiveGold = createEmissive(0xfbbf24, 1.4);
  const emissiveWhite = createEmissive(0xe0f2fe, 1.9);

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );

  const hitProxyMat = track(
    new THREE.MeshBasicMaterial({
      visible: false,
    }),
  );

  const wireframeCyan = track(new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45 }));
  const wireframeViolet = track(new THREE.LineBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.5 }));
  const wireframeAmber = track(new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.55 }));

  // Fresnel energy core / atmosphere shader
  const createFresnelShader = (baseHex: number, rimHex: number, opacity = 0.82, power = 2.6) =>
    track(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBaseColor: { value: new THREE.Color(baseHex) },
          uRimColor: { value: new THREE.Color(rimHex) },
          uOpacity: { value: opacity },
          uPower: { value: power },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uBaseColor;
          uniform vec3 uRimColor;
          uniform float uOpacity;
          uniform float uPower;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float ndotv = clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);
            float fresnel = pow(max(1.0 - ndotv, 0.0001), uPower);
            float pulse = 0.92 + 0.08 * sin(uTime * 2.2);
            vec3 col = mix(uBaseColor, uRimColor * 1.45, fresnel) * pulse;
            float alpha = clamp(uOpacity * (0.28 + 0.88 * fresnel), 0.0, 1.0);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );

  // Quantum interference wave shader (two-source constructive/destructive interference)
  const createWaveShader = () =>
    track(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uActivity: { value: 0.45 },
        },
        vertexShader: `
          uniform float uTime;
          uniform float uActivity;
          varying vec2 vUv;
          varying float vAmp;
          void main() {
            vUv = uv;
            vec2 p = (uv - 0.5) * 6.0;
            float d1 = length(p - vec2(-1.15, 0.0));
            float d2 = length(p - vec2(1.15, 0.0));
            float speed = 2.0 + uActivity * 2.4;
            float w = sin(d1 * 4.2 - uTime * speed) + sin(d2 * 4.2 - uTime * speed);
            float env = exp(-dot(p, p) * 0.14);
            float disp = w * env * (0.14 + uActivity * 0.24);
            vAmp = w * env;
            vec3 pos = position;
            pos.z += disp;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uActivity;
          varying vec2 vUv;
          varying float vAmp;
          void main() {
            vec2 c = vUv - 0.5;
            float r = length(c) * 2.0;
            float mask = 1.0 - smoothstep(0.55, 1.0, r);
            float crest = smoothstep(-0.2, 1.2, vAmp);
            vec3 cyan = vec3(0.13, 0.83, 0.93);
            vec3 violet = vec3(0.66, 0.33, 0.97);
            vec3 col = mix(violet, cyan, crest);
            float rings = 1.0 - smoothstep(0.01, 0.06, abs(fract(vAmp * 3.0) - 0.5));
            col += vec3(0.4, 0.85, 1.0) * rings * 0.35;
            float alpha = mask * (0.22 + abs(vAmp) * 0.42 + uActivity * 0.15);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );

  // Hexagonal geodesic resilience dome shader (Node 7)
  const createHexShieldShader = () =>
    track(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.55 },
          uColor: { value: new THREE.Color(0x22d3ee) },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          varying vec3 vLocalPos;
          void main() {
            vLocalPos = position;
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uOpacity;
          uniform vec3 uColor;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          varying vec3 vLocalPos;

          float hexDist(vec2 p) {
            p = abs(p);
            float c = dot(p, normalize(vec2(1.0, 1.73205)));
            return max(c, p.x);
          }

          void main() {
            vec3 n = normalize(vLocalPos);
            float safeX = (n.x == 0.0 && n.z == 0.0) ? 0.0001 : n.x;
            vec2 uv = vec2(atan(n.z, safeX) / 3.14159 * 10.0, n.y * 8.0);
            vec2 r = vec2(1.0, 1.73205);
            vec2 h = r * 0.5;
            vec2 a = mod(uv, r) - h;
            vec2 b = mod(uv - h, r) - h;
            vec2 gv = dot(a, a) < dot(b, b) ? a : b;
            float edge = smoothstep(0.42, 0.49, hexDist(gv));

            vec3 viewDir = normalize(vViewPos);
            float ndv = clamp(abs(dot(normalize(vNormal), viewDir)), 0.0, 1.0);
            float fresnel = pow(max(1.0 - ndv, 0.0001), 2.2);
            float sweep = 1.0 - smoothstep(0.0, 0.18, abs(n.y - fract(uTime * 0.16)));
            float bottomFade = smoothstep(0.0, 0.12, n.y);

            vec3 violet = vec3(0.55, 0.36, 0.96);
            vec3 col = mix(uColor, violet, 0.3 * n.y) * (0.65 + edge * 0.9 + sweep * 0.9);
            float alpha = uOpacity * bottomFade * clamp(fresnel * 0.72 + edge * 0.24 + sweep * 0.35, 0.0, 0.85);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );

  // Subtle holographic scanning plane shader
  const createScanBeamShader = (hex: number) =>
    track(
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(hex) },
          uOpacity: { value: 0.35 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float edge = clamp(1.0 - abs(vUv.x - 0.5) * 2.0, 0.0, 1.0);
            float radial = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.1, 1.0, vUv.y));
            gl_FragColor = vec4(uColor, uOpacity * edge * radial);
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );

  // Deep Midnight Navy gradient sky dome with subtle zenith aurora tint
  const createSkyDomeShader = () =>
    track(
      new THREE.ShaderMaterial({
        uniforms: {
          uHorizon: { value: new THREE.Color(0x050a14) },
          uMid: { value: new THREE.Color(0x0a162b) },
          uZenith: { value: new THREE.Color(0x040710) },
          uAccent: { value: new THREE.Color(0x1b1640) },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uHorizon;
          uniform vec3 uMid;
          uniform vec3 uZenith;
          uniform vec3 uAccent;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
            col = mix(col, uZenith, smoothstep(0.28, 0.85, h));
            float bandDist = (h - 0.18) * 5.0;
            float band = exp(-(bandDist * bandDist)) * (0.5 + 0.5 * sin(d.x * 3.0 + d.z * 2.0));
            col += uAccent * band * 0.42;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    );

  return {
    isSoftwareGl,
    obsidianMatte,
    slateAnodized,
    titaniumBrushed,
    goldCryo,
    copperCryo,
    silverChrome,
    siliconDark,
    opticalGlass,
    opticalGlassCyan,
    opticalGlassViolet,
    serverFront,
    deckSurface,
    emissiveCyan,
    emissiveBlue,
    emissiveViolet,
    emissiveAmber,
    emissiveCrimson,
    emissiveGold,
    emissiveWhite,
    contactShadowMat,
    hitProxyMat,
    wireframeCyan,
    wireframeViolet,
    wireframeAmber,
    createEmissive,
    createFresnelShader,
    createWaveShader,
    createHexShieldShader,
    createScanBeamShader,
    createSkyDomeShader,
    track,
    dispose: () => {
      owned.forEach((m) => m.dispose());
      owned.length = 0;
    },
  };
}
