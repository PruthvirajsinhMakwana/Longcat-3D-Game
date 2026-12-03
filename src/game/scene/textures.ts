import * as THREE from 'three';
import { BoardTextureStyle } from '../themes';

/**
 * Generates a subtle matte plaster/felt micro-grain albedo CanvasTexture
 * so flat voxel surfaces feel tactile and warm under studio lighting.
 */
export function createMatteSurfaceTexture(
  baseHex: string,
  grainStrength = 6,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  let s = 1337;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };

  for (let i = 0; i < data.length; i += 4) {
    const n = nextRand() * grainStrength;
    data[i] = Math.max(0, Math.min(255, data[i] + n));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates theme-specific procedural ground/block surface textures:
 * - matte: tactile studio plaster grain
 * - wood: warm Scandinavian oak planks with organic grain streaks and plank seams
 * - ice: frosted glacier crystal facets with diagonal icy sheen & micro-cracks
 * - neon: dark cybernetic panel grid with subtle glowing circuit traces
 * - marble: polished Carrara marble with natural soft mineral veins
 * - obsidian: forged volcanic basalt tiles with subtle chiseled seams
 */
export function createThemedGroundTexture(
  style: BoardTextureStyle,
  baseHex: string,
  accentHex: string,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  if (style === 'matte') {
    return createMatteSurfaceTexture(baseHex, 5, maxAnisotropy);
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  let s = 4242;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  if (style === 'wood') {
    // 4 horizontal wooden planks with subtle color shift + flowing grain lines
    const plankCount = 4;
    const plankH = size / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const y0 = p * plankH;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(255,244,225,0.06)' : 'rgba(65,30,8,0.06)';
      ctx.fillRect(0, y0, size, plankH);

      // Organic wood grain striations
      for (let g = 0; g < 18; g++) {
        const gy = y0 + (g + 0.5) * (plankH / 18);
        ctx.strokeStyle = g % 3 === 0 ? 'rgba(92, 49, 20, 0.14)' : 'rgba(255, 240, 210, 0.08)';
        ctx.lineWidth = 1.2 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        const amp = 1.5 + rand() * 2.5;
        const phase = rand() * Math.PI * 2;
        for (let x = 0; x <= size; x += 16) {
          ctx.lineTo(x, gy + Math.sin((x / size) * Math.PI * 2 + phase) * amp);
        }
        ctx.stroke();
      }

      // Plank seam
      ctx.fillStyle = 'rgba(72, 36, 14, 0.25)';
      ctx.fillRect(0, y0, size, 2);
      // Staggered vertical plank joint
      const jointX = Math.floor(((p * 97 + 42) % size));
      ctx.fillRect(jointX, y0, 2, plankH);
    }
  } else if (style === 'ice') {
    // Diagonal glacial specular bands + crystalline fracture facets
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.02)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(120,200,245,0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle frosted crystal shards & hairline ice cracks
    for (let i = 0; i < 16; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 14 + rand() * 34;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(56,160,230,0.08)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.6);
      ctx.lineTo(cx + r * 0.7, cy);
      ctx.lineTo(cx, cy + r * 0.6);
      ctx.lineTo(cx - r * 0.7, cy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    for (let c = 0; c < 6; c++) {
      let x = rand() * size;
      let y = rand() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let seg = 0; seg < 4; seg++) {
        x += (rand() - 0.5) * 44;
        y += (rand() - 0.5) * 44;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (style === 'neon') {
    // Dark cybernetic circuit tiles with crisp cyan/violet grid hairlines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 2;
    const step = 64;
    for (let p = 0; p <= size; p += step) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    // Corner circuit nodes
    ctx.fillStyle = 'rgba(236, 72, 153, 0.32)';
    for (let x = 0; x < size; x += step) {
      for (let y = 0; y < size; y += step) {
        ctx.fillRect(x - 3, y - 3, 6, 6);
      }
    }
    // Diagonal trace accent
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(16, 16);
    ctx.lineTo(48, 48);
    ctx.lineTo(112, 48);
    ctx.moveTo(144, 144);
    ctx.lineTo(176, 176);
    ctx.lineTo(240, 176);
    ctx.stroke();
  } else if (style === 'marble') {
    // Soft Carrara mineral veins across polished ivory stone
    for (let v = 0; v < 9; v++) {
      ctx.strokeStyle =
        v % 3 === 0 ? 'rgba(180, 155, 100, 0.16)' : 'rgba(120, 126, 134, 0.16)';
      ctx.lineWidth = 1.5 + rand() * 3.5;
      ctx.beginPath();
      let x = 0;
      let y = rand() * size;
      ctx.moveTo(x, y);
      for (let step = 1; step <= 8; step++) {
        x = (step / 8) * size;
        y += (rand() - 0.45) * 32;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Subtle inlaid marble slab grid
    ctx.strokeStyle = 'rgba(188, 175, 152, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
  } else if (style === 'obsidian') {
    // Forged volcanic basalt slabs with chiseled dark bevels & warm charcoal texture
    const block = 128;
    for (let bx = 0; bx < size; bx += block) {
      for (let by = 0; by < size; by += block) {
        ctx.fillStyle = (bx + by) % 256 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(bx, by, block, block);
        ctx.strokeStyle = accentHex;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + 2, by + 2, block - 4, block - 4);
        ctx.globalAlpha = 1;
      }
    }
    // Subtle ash speckles
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 5 === 0 ? 'rgba(249, 115, 22, 0.16)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(rand() * size, rand() * size, 3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(style === 'wood' || style === 'marble' ? 6 : 8, style === 'wood' || style === 'marble' ? 6 : 8);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp tileable recessed pit floor texture tailored to the active Voxel Theme.
 * Returns both albedo map and an optional emissiveMap for glowing grid themes (Neon / Obsidian).
 */
export function createPitTileTextureSet(
  style: BoardTextureStyle,
  floorHex: string,
  lineHex: string,
  maxAnisotropy = 4,
): { map: THREE.CanvasTexture; emissiveMap?: THREE.CanvasTexture } {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = floorHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle inset center shading
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    8,
    size * 0.5,
    size * 0.5,
    size * 0.72,
  );
  grad.addColorStop(0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(0,0,0,0.07)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (style === 'wood') {
    // Parquet inset lines inside each pit tile
    ctx.strokeStyle = 'rgba(42, 20, 6, 0.2)';
    ctx.lineWidth = 2;
    for (let y = 20; y < size; y += 22) {
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(size - 8, y);
      ctx.stroke();
    }
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.52;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.globalAlpha = 1;
  } else if (style === 'ice') {
    // Crisp frosted diamond glint inside ice pit tiles
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, 16);
    ctx.lineTo(44, 44);
    ctx.moveTo(size - 16, size - 16);
    ctx.lineTo(size - 38, size - 38);
    ctx.stroke();
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = 0.55;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.globalAlpha = 1;
  } else if (style === 'marble') {
    // Gold-leaf recessed inlay square
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.5;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.globalAlpha = 0.22;
    ctx.strokeRect(14, 14, size - 28, size - 28);
    ctx.globalAlpha = 1;
  } else if (style === 'neon' || style === 'obsidian') {
    // High-contrast glowing seam border + inner crosshair dot
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.85;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = lineHex;
    ctx.fillRect(size / 2 - 4, size / 2 - 4, 8, 8);
    ctx.globalAlpha = 1;
  } else {
    // Classic Longcat warm terracotta hairline tile border
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.36;
    ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
    ctx.globalAlpha = 1;
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  // Build glowing emissive grid seam texture for Neon & Obsidian themes
  if (style === 'neon' || style === 'obsidian') {
    const emCanvas = document.createElement('canvas');
    emCanvas.width = size;
    emCanvas.height = size;
    const eCtx = emCanvas.getContext('2d')!;
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, size, size);

    eCtx.strokeStyle = lineHex;
    eCtx.lineWidth = 4;
    eCtx.strokeRect(2, 2, size - 4, size - 4);

    if (style === 'neon') {
      eCtx.fillStyle = lineHex;
      eCtx.globalAlpha = 0.35;
      eCtx.fillRect(size / 2 - 4, size / 2 - 4, 8, 8);
      eCtx.globalAlpha = 1;
    }

    const emissiveMap = new THREE.CanvasTexture(emCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.wrapS = THREE.RepeatWrapping;
    emissiveMap.wrapT = THREE.RepeatWrapping;
    emissiveMap.anisotropy = maxAnisotropy;
    emissiveMap.needsUpdate = true;
    return { map, emissiveMap };
  }

  return { map };
}

/**
 * Soft radial contact shadow texture for grounding floating or hero props.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.1,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(30, 12, 8, 0.42)');
  grad.addColorStop(0.65, 'rgba(30, 12, 8, 0.16)');
  grad.addColorStop(1, 'rgba(30, 12, 8, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
