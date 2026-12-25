import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5c7c48';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 14;
    ctx.fillStyle =
      Math.random() > 0.48
        ? 'rgba(116, 146, 74, 0.25)'
        : 'rgba(72, 98, 52, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle dry sun-baked patches
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(168, 152, 92, 0.14)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 10, 6);
  }
  return finalizeColorTexture(canvas, anisotropy, 16, 16);
}

export function createAsphaltTexture(
  anisotropy: number,
  repeatX = 1,
  repeatY = 6,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#383635';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const v = 42 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v - 2})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return finalizeColorTexture(canvas, anisotropy, repeatX, repeatY);
}

export function createPlazaTileTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d4b898';
  ctx.fillRect(0, 0, 256, 256);

  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const shade = ((x / step + y / step) % 2 === 0 ? 6 : -6) + (Math.random() - 0.5) * 8;
      ctx.fillStyle = `rgb(${212 + shade}, ${184 + shade}, ${152 + shade})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.strokeStyle = 'rgba(110, 82, 56, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  return finalizeColorTexture(canvas, anisotropy, 7, 7);
}

export function createCobbleTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3b332e';
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 9; col++) {
      const bx = col * 32 + offset;
      const by = row * 32;
      const lum = 88 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${lum + 8}, ${lum}, ${lum - 8})`;
      ctx.fillRect(bx + 2, by + 2, 28, 28);
    }
  }
  return finalizeColorTexture(canvas, anisotropy, 9, 5);
}

export function createSignTexture(
  title: string,
  subtitle: string | undefined,
  bgColor: string,
  textColor: string,
  accentColor: string,
  anisotropy: number,
  width = 512,
  height = 140,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  const maxTextW = width - 48;

  if (subtitle) {
    let titleSize = Math.round(height * 0.34);
    ctx.font = `800 ${titleSize}px "Barlow Condensed", sans-serif`;
    const measuredTitle = ctx.measureText(title.toUpperCase()).width;
    if (measuredTitle > maxTextW && measuredTitle > 0) {
      titleSize = Math.max(16, Math.floor(titleSize * (maxTextW / measuredTitle)));
      ctx.font = `800 ${titleSize}px "Barlow Condensed", sans-serif`;
    }
    ctx.fillText(title.toUpperCase(), width / 2, height * 0.4, maxTextW);

    ctx.fillStyle = accentColor;
    let subSize = Math.round(height * 0.16);
    ctx.font = `700 ${subSize}px "Plus Jakarta Sans", sans-serif`;
    const measuredSub = ctx.measureText(subtitle.toUpperCase()).width;
    if (measuredSub > maxTextW && measuredSub > 0) {
      subSize = Math.max(11, Math.floor(subSize * (maxTextW / measuredSub)));
      ctx.font = `700 ${subSize}px "Plus Jakarta Sans", sans-serif`;
    }
    ctx.fillText(subtitle.toUpperCase(), width / 2, height * 0.72, maxTextW);
  } else {
    let titleSize = Math.round(height * 0.44);
    ctx.font = `800 ${titleSize}px "Barlow Condensed", sans-serif`;
    const measuredTitle = ctx.measureText(title.toUpperCase()).width;
    if (measuredTitle > maxTextW && measuredTitle > 0) {
      titleSize = Math.max(16, Math.floor(titleSize * (maxTextW / measuredTitle)));
      ctx.font = `800 ${titleSize}px "Barlow Condensed", sans-serif`;
    }
    ctx.fillText(title.toUpperCase(), width / 2, height * 0.52, maxTextW);
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createCardboardSignTexture(
  line1: string,
  line2: string,
  line3: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  // Corrugated cardboard base
  ctx.fillStyle = '#c49a6c';
  ctx.fillRect(0, 0, 512, 340);

  for (let y = 0; y < 340; y += 8) {
    ctx.fillStyle = 'rgba(85, 58, 32, 0.08)';
    ctx.fillRect(0, y, 512, 3);
  }
  ctx.strokeStyle = '#6e4e2e';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 320);

  ctx.fillStyle = '#201915';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '800 56px "Barlow Condensed", sans-serif';
  ctx.fillText(line1, 256, 86);

  ctx.fillStyle = '#9e1c1c';
  ctx.font = '800 58px "Barlow Condensed", sans-serif';
  ctx.fillText(line2, 256, 178);

  ctx.fillStyle = '#28201b';
  ctx.font = '700 38px "Barlow Condensed", sans-serif';
  ctx.fillText(line3, 256, 266);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createAwningTexture(
  colorHexA: number,
  colorHexB: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const colA = `#${colorHexA.toString(16).padStart(6, '0')}`;
  const colB = `#${colorHexB.toString(16).padStart(6, '0')}`;
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.fillRect(i * sw, 0, sw + 1, 128);
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 8, 6, 0.52)');
  grad.addColorStop(0.55, 'rgba(10, 8, 6, 0.24)');
  grad.addColorStop(1, 'rgba(10, 8, 6, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSkyGradientTexture(
  topColor: string,
  midColor: string,
  horizonColor: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.55, midColor);
  grad.addColorStop(1, horizonColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createNoticeBoardTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#805a39';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#6f4c2f';
  ctx.fillRect(14, 14, 484, 228);

  // Pinned notices
  const sheets = [
    { x: 28, y: 28, w: 135, h: 192, c: '#f6efdc', t1: '75% RULE', t2: 'MANDATORY' },
    { x: 184, y: 34, w: 145, h: 120, c: '#fff0bd', t1: 'VIVA EXAM', t2: 'MONDAY 9 AM' },
    { x: 188, y: 166, w: 140, h: 64, c: '#e5f0f2', t1: 'WIFI DOWN', t2: 'AGAIN' },
    { x: 350, y: 28, w: 132, h: 192, c: '#fae6df', t1: 'ASSIGNMENT', t2: 'NO COPIES!' },
  ];
  sheets.forEach((s) => {
    ctx.fillStyle = s.c;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = '#c93b3b';
    ctx.beginPath();
    ctx.arc(s.x + s.w / 2, s.y + 10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241e1a';
    ctx.textAlign = 'center';
    ctx.font = '800 22px "Barlow Condensed", sans-serif';
    ctx.fillText(s.t1, s.x + s.w / 2, s.y + s.h * 0.48);
    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#5c4b3f';
    ctx.fillText(s.t2, s.x + s.w / 2, s.y + s.h * 0.68);
  });

  return finalizeColorTexture(canvas, anisotropy);
}

/**
 * Clean architectural terrazzo/ceramic floor tile texture with grout lines so floors
 * stay visually distinct and depth-readable from every camera angle.
 */
export function createFloorTileTexture(
  anisotropy: number,
  baseHex = '#EEF3F8',
  groutHex = '#CBD5E1',
  accentHex = '#DCE6F2',
  repeatX = 4,
  repeatY = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, 256, 256);

  const tiles = 4;
  const size = 256 / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? baseHex : accentHex;
      ctx.fillRect(c * size + 2, r * size + 2, size - 4, size - 4);
      ctx.fillStyle = 'rgba(22, 78, 138, 0.04)';
      for (let s = 0; s < 10; s++) {
        ctx.fillRect(
          c * size + 4 + Math.random() * (size - 8),
          r * size + 4 + Math.random() * (size - 8),
          3,
          3,
        );
      }
    }
  }
  return finalizeColorTexture(canvas, anisotropy, repeatX, repeatY);
}

/**
 * Matte painted concrete/plaster wall texture with subtle architectural grain.
 */
export function createPlasterWallTexture(
  anisotropy: number,
  baseHex = '#F8FAFC',
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const shade = Math.random() > 0.5 ? 'rgba(15, 39, 68, 0.024)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillStyle = shade;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 14, 4 + Math.random() * 8);
  }
  ctx.fillStyle = 'rgba(22, 78, 138, 0.05)';
  ctx.fillRect(0, 127, 256, 2);
  return finalizeColorTexture(canvas, anisotropy, repeatX, repeatY);
}

/**
 * Slightly rough architectural cement texture for stairs, landings, and outdoor walkways.
 */
export function createConcreteTexture(
  anisotropy: number,
  baseHex = '#DCE2E9',
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(15, 39, 68, 0.04)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  return finalizeColorTexture(canvas, anisotropy, repeatX, repeatY);
}
