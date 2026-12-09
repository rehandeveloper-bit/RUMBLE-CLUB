import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  key: string,
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getCheckerTexture(
  colorA = '#ffffff',
  colorB = '#0f172a',
  repeatX = 4,
  repeatY = 2
): THREE.CanvasTexture {
  const key = `checker_${colorA}_${colorB}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  const size = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getHazardTexture(colorA = '#facc15', colorB = '#1e293b'): THREE.CanvasTexture {
  const key = `hazard_${colorA}_${colorB}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = colorB;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = colorA;
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i + 288, 256);
    ctx.lineTo(i + 256, 256);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(key, canvas, 2, 1);
}

export function getTrackGridTexture(
  baseColor: string,
  lineColor: string,
  repeatX = 4,
  repeatY = 12
): THREE.CanvasTexture {
  const key = `grid_${baseColor}_${lineColor}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getNeonGridTexture(
  baseColor = '#1E1B4B',
  glowColor = '#22D3EE',
  repeatX = 4,
  repeatY = 8
): THREE.CanvasTexture {
  const key = `neon_${baseColor}_${glowColor}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);

  ctx.strokeStyle = '#EC4899';
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getSafeZoneTexture(repeatX = 3, repeatY = 3): THREE.CanvasTexture {
  const key = `safe_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#059669';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#A7F3D0';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = '#34D399';
  ctx.fillRect(48, 48, 160, 160);
  ctx.fillStyle = '#ECFDF5';
  ctx.fillRect(108, 72, 40, 112);
  ctx.fillRect(72, 108, 112, 40);

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getRainbowTexture(repeatX = 1, repeatY = 6): THREE.CanvasTexture {
  const key = `rainbow_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  const stripes = ['#FB7185', '#FBBF24', '#34D399', '#38BDF8', '#A78BFA'];
  const w = 256 / stripes.length;
  stripes.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i * w, 0, w + 1, 256);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 6);
  }
  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getIceTexture(repeatX = 2, repeatY = 4): THREE.CanvasTexture {
  const key = `ice_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#BAE6FD');
  grad.addColorStop(0.5, '#E0F2FE');
  grad.addColorStop(1, '#7DD3FC');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 45, 0);
    ctx.lineTo(i * 45 + 60, 256);
    ctx.stroke();
  }
  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact_shadow';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getBasaltTexture(repeatX = 3, repeatY = 3): THREE.CanvasTexture {
  const key = `basalt_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#292524';
  ctx.fillRect(0, 0, 256, 256);

  // Dark basalt stone blocks
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 248);

  // Warm volcanic fissure lines
  ctx.strokeStyle = '#F97316';
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(0, 84);
  ctx.lineTo(86, 108);
  ctx.lineTo(154, 72);
  ctx.lineTo(256, 98);
  ctx.moveTo(118, 0);
  ctx.lineTo(132, 168);
  ctx.lineTo(104, 256);
  ctx.stroke();

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getMossStoneTexture(repeatX = 3, repeatY = 3): THREE.CanvasTexture {
  const key = `moss_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#78716C';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#44403C';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);
  ctx.strokeRect(64, 64, 128, 128);

  // Moss patches
  ctx.fillStyle = '#22C55E';
  ctx.globalAlpha = 0.48;
  ctx.fillRect(10, 10, 74, 28);
  ctx.fillRect(172, 210, 74, 34);
  ctx.fillRect(18, 184, 52, 42);

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getCandyTexture(baseColor = '#F472B6', repeatX = 2, repeatY = 3): THREE.CanvasTexture {
  const key = `candy_${baseColor}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Frosting border frame
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 244, 244);

  // Colorful sugar sprinkles
  const sprinkleColors = ['#FFFFFF', '#FDE047', '#38BDF8', '#34D399', '#A855F7'];
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
    const x = ((i * 53) % 210) + 22;
    const y = ((i * 89) % 210) + 22;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((i * 0.7) % Math.PI);
    ctx.fillRect(-9, -3, 18, 6);
    ctx.restore();
  }

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getCloudTileTexture(baseColor = '#F8FAFC', repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const key = `cloud_${baseColor}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);

  ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.beginPath();
  ctx.arc(72, 92, 42, 0, Math.PI * 2);
  ctx.arc(178, 166, 46, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

export function getBiscuitTexture(repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const key = `biscuit_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);
  for (let i = 32; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

