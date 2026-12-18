import * as THREE from 'three';

export interface ProceduralTextures {
  floorGrid: THREE.CanvasTexture;
  deckRadial: THREE.CanvasTexture;
  brushedBump: THREE.CanvasTexture;
  serverBezel: THREE.CanvasTexture;
  serverBezelEmissive: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  earthAlbedo: THREE.CanvasTexture;
  earthEmissive: THREE.CanvasTexture;
  qpuDie: THREE.CanvasTexture;
  createPlate: (
    title: string,
    subtitle: string,
    accentHex: string,
    lines?: string[],
    width?: number,
    height?: number,
  ) => THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const owned: THREE.Texture[] = [];
  const aniso = Math.max(1, Math.min(maxAnisotropy, 8));

  const register = (tex: THREE.CanvasTexture, isColor: boolean, repeat?: [number, number]) => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = aniso;
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat[0], repeat[1]);
    }
    tex.needsUpdate = true;
    owned.push(tex);
    return tex;
  };

  // 1. Infinite Architectural Campus Floor Grid
  const floorGrid = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#060c18';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let i = 0; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Subtle precision crosshairs at major intersections
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.35)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 512; x += 256) {
      for (let y = 0; y <= 512; y += 256) {
        ctx.beginPath();
        ctx.moveTo(x - 6, y);
        ctx.lineTo(x + 6, y);
        ctx.moveTo(x, y - 6);
        ctx.lineTo(x, y + 6);
        ctx.stroke();
      }
    }
    return register(new THREE.CanvasTexture(c), true, [38, 38]);
  })();

  // 2. Precision Radial Platform Deck Surface
  const deckRadial = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const cx = 256;
    const cy = 256;
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 250);
    grad.addColorStop(0, '#122038');
    grad.addColorStop(0.55, '#0c1628');
    grad.addColorStop(1, '#08101e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Concentric precision rings
    const radii = [48, 96, 148, 196, 228, 244];
    radii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = idx === radii.length - 1 ? 2.5 : 1;
      ctx.stroke();
    });

    // Radial spokes & ticks
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const major = i % 3 === 0;
      const r0 = major ? 48 : 216;
      const r1 = 244;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.strokeStyle = major ? 'rgba(56, 189, 248, 0.2)' : 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = major ? 1.5 : 1;
      ctx.stroke();
    }

    return register(new THREE.CanvasTexture(c), true);
  })();

  // 3. Brushed Metal Micro-Streak Bump Map (linear)
  const brushedBump = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < 256; y++) {
      const v = Math.floor(110 + rand() * 36);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 256, 1);
    }
    return register(new THREE.CanvasTexture(c), false, [2, 2]);
  })();

  // 4. Server Rack Front Bezel (Albedo + Emissive)
  const [serverBezel, serverBezelEmissive] = (() => {
    const [c, ctx] = makeCanvas(256, 512);
    const [e, ectx] = makeCanvas(256, 512);
    ctx.fillStyle = '#111a2c';
    ctx.fillRect(0, 0, 256, 512);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 256, 512);

    const units = 14;
    const pad = 16;
    const uh = (512 - pad * 2) / units;
    for (let i = 0; i < units; i++) {
      const y = pad + i * uh + 3;
      const h = uh - 6;
      ctx.fillStyle = i % 5 === 0 ? '#1b2942' : '#0b1220';
      ctx.fillRect(16, y, 224, h);
      ctx.strokeStyle = '#263654';
      ctx.lineWidth = 1;
      ctx.strokeRect(16, y, 224, h);

      // Louver slots
      ctx.fillStyle = '#060a12';
      for (let x = 24; x < 176; x += 10) {
        ctx.fillRect(x, y + 5, 6, h - 10);
      }

      // Crisp static LED indicators
      const ledColor = i % 4 === 1 ? '#38bdf8' : i % 6 === 0 ? '#a855f7' : '#22d3ee';
      ctx.fillStyle = ledColor;
      ctx.fillRect(190, y + h / 2 - 2, 10, 4);
      ctx.fillRect(206, y + h / 2 - 2, 6, 4);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(218, y + h / 2 - 2, 12, 4);

      ectx.fillStyle = ledColor;
      ectx.fillRect(190, y + h / 2 - 2, 10, 4);
      if (i % 2 === 0) {
        ectx.fillRect(206, y + h / 2 - 2, 6, 4);
      }
    }
    return [
      register(new THREE.CanvasTexture(c), true),
      register(new THREE.CanvasTexture(e), true),
    ];
  })();

  // 5. Soft Radial Contact Shadow Decal
  const contactShadow = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 126);
    g.addColorStop(0, 'rgba(2, 5, 12, 0.85)');
    g.addColorStop(0.55, 'rgba(2, 5, 12, 0.42)');
    g.addColorStop(1, 'rgba(2, 5, 12, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return register(new THREE.CanvasTexture(c), true);
  })();

  // 6. Stylized Holographic Earth Map (Deterministic polygons + dot grid)
  const [earthAlbedo, earthEmissive] = (() => {
    const w = 1024;
    const h = 512;
    const [c, ctx] = makeCanvas(w, h);
    const [e, ectx] = makeCanvas(w, h);

    ctx.fillStyle = '#071226';
    ctx.fillRect(0, 0, w, h);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, w, h);

    // Subtle lat/lon graticule
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += w / 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += h / 9) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Simplified stylized world continent polygons [lonDeg, latDeg]
    const continents: Array<Array<[number, number]>> = [
      // North America
      [[-168, 66], [-140, 70], [-100, 72], [-78, 62], [-60, 48], [-76, 35], [-82, 24], [-96, 26], [-105, 20], [-88, 12], [-84, 8], [-110, 24], [-125, 48], [-145, 60]],
      // South America
      [[-80, 10], [-60, 8], [-35, -6], [-40, -22], [-56, -38], [-68, -54], [-74, -46], [-72, -18], [-81, -4]],
      // Europe
      [[-10, 36], [4, 44], [-4, 54], [6, 62], [28, 70], [50, 66], [48, 50], [30, 42], [18, 40], [8, 44], [-2, 36]],
      // Africa
      [[-16, 14], [-8, 34], [12, 36], [32, 31], [44, 12], [50, 10], [40, -10], [34, -26], [20, -35], [14, -20], [10, 2], [-8, 5]],
      // Asia
      [[48, 68], [90, 74], [145, 70], [174, 66], [156, 52], [136, 40], [122, 30], [108, 16], [102, 2], [96, 18], [80, 8], [68, 24], [54, 24], [38, 36], [48, 50]],
      // Australia
      [[114, -22], [132, -12], [144, -14], [153, -28], [148, -38], [134, -34], [116, -34]],
      // Greenland
      [[-52, 62], [-42, 60], [-20, 74], [-38, 82], [-66, 76]],
      // UK/Japan accents
      [[130, 32], [140, 36], [144, 44], [138, 42], [132, 36]],
    ];

    const toXY = (lon: number, lat: number): [number, number] => [
      ((lon + 180) / 360) * w,
      ((90 - lat) / 180) * h,
    ];

    continents.forEach((poly) => {
      ctx.beginPath();
      ectx.beginPath();
      poly.forEach(([lon, lat], idx) => {
        const [x, y] = toXY(lon, lat);
        if (idx === 0) {
          ctx.moveTo(x, y);
          ectx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
          ectx.lineTo(x, y);
        }
      });
      ctx.closePath();
      ectx.closePath();
      ctx.fillStyle = '#143054';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ectx.fillStyle = 'rgba(14, 116, 144, 0.32)';
      ectx.fill();
      ectx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ectx.lineWidth = 2;
      ectx.stroke();
    });

    return [
      register(new THREE.CanvasTexture(c), true),
      register(new THREE.CanvasTexture(e), true),
    ];
  })();

  // 7. Superconducting QPU Silicon Die Trace Texture
  const qpuDie = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#09101d';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#d8a948';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 476, 476);

    // Resonator grid traces
    ctx.strokeStyle = 'rgba(216, 169, 72, 0.65)';
    ctx.lineWidth = 2;
    const cells = 5;
    const pad = 72;
    const span = 512 - pad * 2;
    const step = span / (cells - 1);

    for (let i = 0; i < cells; i++) {
      const p = pad + i * step;
      ctx.beginPath();
      ctx.moveTo(28, p);
      ctx.lineTo(484, p);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p, 28);
      ctx.lineTo(p, 484);
      ctx.stroke();
    }

    // Qubit transmon nodes
    for (let ix = 0; ix < cells; ix++) {
      for (let iy = 0; iy < cells; iy++) {
        const x = pad + ix * step;
        const y = pad + iy * step;
        ctx.fillStyle = '#0e223d';
        ctx.fillRect(x - 18, y - 18, 36, 36);
        ctx.strokeStyle = (ix + iy) % 2 === 0 ? '#22d3ee' : '#a855f7';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x - 14, y - 14, 28, 28);
        ctx.fillStyle = (ix + iy) % 2 === 0 ? '#67e8f9' : '#d8b4fe';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Edge bond pads
    ctx.fillStyle = '#e5be67';
    for (let i = 0; i < 12; i++) {
      const p = 56 + i * 36;
      ctx.fillRect(p, 4, 16, 12);
      ctx.fillRect(p, 496, 16, 12);
      ctx.fillRect(4, p, 12, 16);
      ctx.fillRect(496, p, 12, 16);
    }

    return register(new THREE.CanvasTexture(c), true);
  })();

  // 8. Dynamic Holographic Plate Texture Factory (equations, engine panels, algorithm tags)
  const createPlate = (
    title: string,
    subtitle: string,
    accentHex: string,
    lines: string[] = [],
    width = 512,
    height = 256,
  ) => {
    const [c, ctx] = makeCanvas(width, height);
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(7, 14, 28, 0.88)';
    ctx.fillRect(6, 6, width - 12, height - 12);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, width - 12, height - 12);

    // Subtle top accent bar
    ctx.fillStyle = accentHex;
    ctx.fillRect(24, 24, 56, 4);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `600 ${Math.round(height * 0.17)}px "Outfit", system-ui, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(title, 24, 42, width - 48);

    ctx.fillStyle = accentHex;
    ctx.font = `500 ${Math.round(height * 0.09)}px "JetBrains Mono", monospace`;
    ctx.fillText(subtitle, 24, 42 + height * 0.21, width - 48);

    if (lines.length > 0) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = `400 ${Math.round(height * 0.078)}px "JetBrains Mono", monospace`;
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 24, height * 0.44 + idx * (height * 0.115), width - 48);
      });
    }

    return register(new THREE.CanvasTexture(c), true);
  };

  return {
    floorGrid,
    deckRadial,
    brushedBump,
    serverBezel,
    serverBezelEmissive,
    contactShadow,
    earthAlbedo,
    earthEmissive,
    qpuDie,
    createPlate,
    dispose: () => {
      owned.forEach((t) => t.dispose());
      owned.length = 0;
    },
  };
}
