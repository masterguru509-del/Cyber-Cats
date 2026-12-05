import * as THREE from 'three';
import type { FighterId } from '../types/game';

export interface ArmorMapBundle {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  furMap: THREE.CanvasTexture;
  tailMap: THREE.CanvasTexture;
}

export interface ProceduralTextureSet {
  lumen: ArmorMapBundle;
  umbra: ArmorMapBundle;
  arenaFloor: THREE.CanvasTexture;
  arenaRoughness: THREE.CanvasTexture;
  ringApron: THREE.CanvasTexture;
  stadiumWall: THREE.CanvasTexture;
  scoreboard: THREE.CanvasTexture;
  vipGlass: THREE.CanvasTexture;
  bannerPennant: THREE.CanvasTexture;
  fanScarfCyan: THREE.CanvasTexture;
  fanScarfRed: THREE.CanvasTexture;
  fanPlacards: THREE.CanvasTexture[];
  roundPlacard: THREE.CanvasTexture;
  popcornBucket: THREE.CanvasTexture;
  refereeTorso: THREE.CanvasTexture;
  citizenFur: THREE.CanvasTexture;
  citizenFurTuxedo: THREE.CanvasTexture;
  citizenFurSpotted: THREE.CanvasTexture;
  citizenFurSiamese: THREE.CanvasTexture;
  crowdHoodie: THREE.CanvasTexture;
  crowdBomber: THREE.CanvasTexture;
  crowdSuit: THREE.CanvasTexture;
  crowdJersey: THREE.CanvasTexture;
  plazaPavement: THREE.CanvasTexture;
  buildingFacade: THREE.CanvasTexture;
  arenaMarquee: THREE.CanvasTexture;
  eventPosterBillboard: THREE.CanvasTexture;
  cityAdBillboards: THREE.CanvasTexture[];
  ticketBoothSign: THREE.CanvasTexture;
  cageFence: THREE.CanvasTexture;
  billboardCyan: THREE.CanvasTexture;
  billboardCrimson: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  sparkGlow: THREE.CanvasTexture;
  dispose: () => void;
}

export interface ScoreboardDrawState {
  roundNumber: number;
  timerSec: number;
  lumenRounds: number;
  umbraRounds: number;
  lumenStreak: number;
  umbraStreak: number;
  phase: string;
  winnerId: FighterId | null;
  isKO: boolean;
  tickerOffset: number;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor: boolean,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function drawScratches(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string,
  count: number,
  seed: number,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const s = Math.sin(seed + i * 19.37) * 43758.5453;
    const r1 = s - Math.floor(s);
    const s2 = Math.sin(seed + i * 71.13) * 29183.17;
    const r2 = s2 - Math.floor(s2);
    const x = r1 * size;
    const y = r2 * size;
    const len = 14 + r1 * 28;
    const ang = -0.6 + r2 * 1.2;
    ctx.lineWidth = 1.1 + (i % 2) * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function createFelineFurTexture(id: FighterId, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const isLumen = id === 'lumen';

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  if (isLumen) {
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.5, '#e2e8f0');
    grad.addColorStop(1, '#cbd5e1');
  } else {
    grad.addColorStop(0, '#272d38');
    grad.addColorStop(0.5, '#171b24');
    grad.addColorStop(1, '#0e1118');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.lineWidth = 1.4;
  for (let i = 0; i < 1500; i++) {
    const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const ry = ((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1;
    const x = rx * size;
    const y = ry * size;
    ctx.strokeStyle = isLumen
      ? i % 3 === 0
        ? 'rgba(148, 163, 184, 0.28)'
        : 'rgba(255, 255, 255, 0.35)'
      : i % 3 === 0
        ? 'rgba(71, 85, 105, 0.25)'
        : 'rgba(5, 7, 12, 0.44)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rx - 0.5) * 8, y + 10 + ry * 8);
    ctx.stroke();
  }

  const stripeColor = isLumen ? '#1e293b' : '#05070b';
  ctx.fillStyle = stripeColor;
  for (let i = 0; i < 7; i++) {
    const y = 34 + i * 68;
    const wave = (i % 2 === 0 ? 1 : -1) * 20;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.28, y + wave, size * 0.65, y - wave, size, y + 6);
    ctx.lineTo(size, y + 20);
    ctx.bezierCurveTo(size * 0.65, y - wave + 15, size * 0.28, y + wave + 17, 0, y + 14);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createFelineTailTexture(id: FighterId, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const isLumen = id === 'lumen';

  ctx.fillStyle = isLumen ? '#eef4fb' : '#181d26';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 750; i++) {
    const rx = ((Math.sin(i * 31.7) * 19384.2) % 1 + 1) % 1;
    const ry = ((Math.sin(i * 91.3) * 41921.7) % 1 + 1) % 1;
    const x = rx * size;
    const y = ry * size;
    ctx.strokeStyle = isLumen
      ? 'rgba(148, 163, 184, 0.3)'
      : 'rgba(64, 75, 95, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 12);
    ctx.stroke();
  }

  ctx.fillStyle = isLumen ? '#1e293b' : '#07090d';
  for (let b = 0; b < 4; b++) {
    const by = 22 + b * 60;
    ctx.beginPath();
    ctx.moveTo(0, by);
    ctx.bezierCurveTo(size * 0.35, by - 8, size * 0.65, by + 8, size, by);
    ctx.lineTo(size, by + 24);
    ctx.bezierCurveTo(size * 0.65, by + 32, size * 0.35, by + 16, 0, by + 24);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createFelineArmorMaps(id: FighterId, maxAnisotropy: number): ArmorMapBundle {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const eCtx = emissiveCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  rCtx.fillStyle = '#383838';
  rCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  const isLumen = id === 'lumen';

  if (isLumen) {
    const grad = aCtx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#f8fbff');
    grad.addColorStop(0.5, '#e5edf7');
    grad.addColorStop(1, '#cfdbe8');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, size, size);

    aCtx.strokeStyle = '#334155';
    aCtx.lineWidth = 4.5;
    for (let p = 1; p <= 3; p++) {
      const y = (size / 4) * p;
      aCtx.beginPath();
      aCtx.moveTo(0, y);
      aCtx.lineTo(size * 0.35, y - 14);
      aCtx.lineTo(size * 0.65, y + 14);
      aCtx.lineTo(size, y);
      aCtx.stroke();

      rCtx.strokeStyle = '#909090';
      rCtx.lineWidth = 6;
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.lineTo(size * 0.35, y - 14);
      rCtx.lineTo(size * 0.65, y + 14);
      rCtx.lineTo(size, y);
      rCtx.stroke();
    }

    const drawCyanVent = (x: number, y: number, w: number, h: number) => {
      aCtx.fillStyle = '#0f172a';
      aCtx.fillRect(x - 3, y - 3, w + 6, h + 6);
      aCtx.fillStyle = '#38bdf8';
      aCtx.fillRect(x, y, w, h);

      eCtx.fillStyle = '#38bdf8';
      eCtx.fillRect(x, y, w, h);
    };

    drawCyanVent(96, 112, 86, 8);
    drawCyanVent(326, 236, 94, 8);
    drawCyanVent(138, 362, 108, 8);

    drawScratches(aCtx, size, 'rgba(30, 41, 59, 0.42)', 34, 11.4);
    drawScratches(rCtx, size, '#858585', 26, 11.4);
  } else {
    const grad = aCtx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#313949');
    grad.addColorStop(0.5, '#1e2430');
    grad.addColorStop(1, '#121620');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, size, size);

    aCtx.strokeStyle = 'rgba(203, 213, 225, 0.055)';
    aCtx.lineWidth = 1.4;
    for (let y = 0; y < size; y += 5) {
      aCtx.beginPath();
      aCtx.moveTo(0, y);
      aCtx.lineTo(size, y);
      aCtx.stroke();
    }

    aCtx.strokeStyle = '#07090e';
    aCtx.lineWidth = 5;
    for (let p = 1; p <= 3; p++) {
      const y = (size / 4) * p;
      aCtx.beginPath();
      aCtx.moveTo(0, y);
      aCtx.lineTo(size * 0.32, y + 16);
      aCtx.lineTo(size * 0.68, y - 16);
      aCtx.lineTo(size, y);
      aCtx.stroke();

      rCtx.strokeStyle = '#929292';
      rCtx.lineWidth = 7;
      rCtx.beginPath();
      rCtx.moveTo(0, y);
      rCtx.lineTo(size * 0.32, y + 16);
      rCtx.lineTo(size * 0.68, y - 16);
      rCtx.lineTo(size, y);
      rCtx.stroke();
    }

    const drawCrimsonVent = (x: number, y: number, w: number, h: number) => {
      aCtx.fillStyle = '#05070b';
      aCtx.fillRect(x - 3, y - 3, w + 6, h + 6);
      aCtx.fillStyle = '#ef4444';
      aCtx.fillRect(x, y, w, h);

      eCtx.fillStyle = '#ef4444';
      eCtx.fillRect(x, y, w, h);
    };

    drawCrimsonVent(88, 108, 92, 9);
    drawCrimsonVent(310, 232, 104, 9);
    drawCrimsonVent(130, 358, 114, 9);

    drawScratches(aCtx, size, 'rgba(203, 213, 225, 0.28)', 34, 42.9);
    drawScratches(rCtx, size, '#707070', 26, 42.9);
  }

  return {
    map: finalizeTexture(albedoCanvas, maxAnisotropy, true),
    emissiveMap: finalizeTexture(emissiveCanvas, maxAnisotropy, true),
    roughnessMap: finalizeTexture(roughCanvas, maxAnisotropy, false),
    furMap: createFelineFurTexture(id, maxAnisotropy),
    tailMap: createFelineTailTexture(id, maxAnisotropy),
  };
}

function createArenaFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Championship Royal Blue woven boxing canvas mat (vivid, saturated, high contrast against dark/white cats)
  const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.56);
  bgGrad.addColorStop(0, '#1e58c8');
  bgGrad.addColorStop(0.55, '#16429e');
  bgGrad.addColorStop(1, '#0e2b6e');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Fine woven canvas cross-hatch texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }
  ctx.fillStyle = 'rgba(6, 15, 42, 0.09)';
  for (let x = 0; x < size; x += 4) {
    ctx.fillRect(x, 0, 1, size);
  }

  // Padded vinyl/canvas mat panel seams & bright stitching ticks
  const step = 128;
  for (let i = 0; i <= size; i += step) {
    ctx.strokeStyle = 'rgba(7, 17, 48, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(191, 219, 254, 0.22)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(i + 4, 0);
    ctx.lineTo(i + 4, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i + 4);
    ctx.lineTo(size, i + 4);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Cyan (Left / Light Pride) and Crimson (Right / Dark Pride) corner floor zones
  const leftZone = ctx.createLinearGradient(0, cy, cx - 60, cy);
  leftZone.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
  leftZone.addColorStop(0.55, 'rgba(56, 189, 248, 0.12)');
  leftZone.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = leftZone;
  ctx.fillRect(0, 0, cx, size);

  const rightZone = ctx.createLinearGradient(size, cy, cx + 60, cy);
  rightZone.addColorStop(0, 'rgba(239, 68, 68, 0.42)');
  rightZone.addColorStop(0.55, 'rgba(239, 68, 68, 0.12)');
  rightZone.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = rightZone;
  ctx.fillRect(cx, 0, cx, size);

  // Crisp outer championship border rectangle + corner triangles
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 42, size - 84, size - 84);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(56, 56, size - 112, size - 112);

  // Outer warning track & center rings
  const outerGrad = ctx.createLinearGradient(60, cy, size - 60, cy);
  outerGrad.addColorStop(0, 'rgba(56, 189, 248, 0.95)');
  outerGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.85)');
  outerGrad.addColorStop(1, 'rgba(248, 113, 113, 0.95)');

  ctx.strokeStyle = outerGrad;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, 434, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 386, 0, Math.PI * 2);
  ctx.stroke();

  // Center ring gold & white crest circles
  ctx.fillStyle = 'rgba(10, 27, 74, 0.34)';
  ctx.beginPath();
  ctx.arc(cx, cy, 146, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.88)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 146, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = outerGrad;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Three diagonal golden-white claw marks in center mat logo
  ctx.fillStyle = 'rgba(248, 250, 252, 0.28)';
  for (let c = -1; c <= 1; c++) {
    ctx.beginPath();
    ctx.moveTo(cx + c * 30 - 8, cy - 56);
    ctx.lineTo(cx + c * 30 + 11, cy - 56);
    ctx.lineTo(cx + c * 30 - 11, cy + 56);
    ctx.lineTo(cx + c * 30 - 28, cy + 56);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle boot scuffs & chalk marks
  drawScratches(ctx, size, 'rgba(248, 250, 252, 0.11)', 65, 77.2);
  drawScratches(ctx, size, 'rgba(8, 20, 56, 0.22)', 38, 29.1);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createArenaRoughnessTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Woven canvas mat should be satin-matte (not mirror-shiny), with glossier painted markings
  ctx.fillStyle = '#bcbcbc';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#cecece';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 2);
  }

  // Darker (smoother) painted outer & center rings
  ctx.strokeStyle = '#646464';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 217, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 73, 0, Math.PI * 2);
  ctx.stroke();

  // Panel seams are rougher
  ctx.strokeStyle = '#dedede';
  ctx.lineWidth = 3;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  return finalizeTexture(canvas, maxAnisotropy, false);
}

function createRingApronTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#1e3a8a');
  grad.addColorStop(0.5, '#172554');
  grad.addColorStop(1, '#0b1433');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Top & bottom technical fabric hem
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 4, w * 0.5, 8);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(w * 0.5, 4, w * 0.5, 8);

  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, h - 10, w, 6);

  // Vertical pleated apron panels
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 14);
    ctx.lineTo(x, h - 12);
    ctx.stroke();
  }

  // Stylized geometric Cyber-Cat arena stripe emblem
  for (let x = 44; x < w; x += 128) {
    ctx.fillStyle = 'rgba(248, 250, 252, 0.28)';
    ctx.fillRect(x, 40, 52, 12);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.68)';
    ctx.fillRect(x + 8, 60, 36, 8);
  }

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.repeat.set(4, 1);
  return tex;
}

function createStadiumWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Realistic dark architectural concrete & ribbed acoustic arena wall (no bright vertical window stripes)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#141c2f');
  bg.addColorStop(0.55, '#0e1424');
  bg.addColorStop(1, '#080c17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine horizontal concrete formwork seams
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1.5;
  for (let y = 32; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Subtle vertical acoustic slat texture & dark steel joint seams
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = x % 64 === 0 ? 'rgba(5, 8, 16, 0.72)' : 'rgba(255, 255, 255, 0.022)';
    ctx.fillRect(x, 0, x % 64 === 0 ? 4 : 2, h);
  }

  // Subtle architectural concrete speckling
  for (let i = 0; i < 600; i++) {
    const rx = ((Math.sin(i * 41.7) * 43758.54) % 1 + 1) % 1;
    const ry = ((Math.sin(i * 89.3) * 19384.21) % 1 + 1) % 1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(148, 163, 184, 0.045)' : 'rgba(2, 6, 23, 0.14)';
    ctx.fillRect(rx * w, ry * h, 3, 2);
  }

  // Restrained brushed steel dado rail near lower edge
  ctx.fillStyle = '#25314d';
  ctx.fillRect(0, h - 18, w, 5);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.repeat.set(8, 1);
  return tex;
}

const MARQUEE_TEXT =
  '★ FELIS PRIME CHAMPIONSHIP  •  KIBBLE-TECH PRO NUTRITION  •  NEON CLAW MUAY THAI ACADEMY  •  TITANIUM PAWS GEAR  •  CYBER-CAT LIVE ARENA  •  ';

function paintScoreboardCanvas(canvas: HTMLCanvasElement, state: ScoreboardDrawState): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  // Matte LED cabinet background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#070b14');
  bg.addColorStop(0.55, '#0b1222');
  bg.addColorStop(1, '#050810');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle LED pixel matrix lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1);
  }

  // Outer brushed steel & amber trim frame
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Header strip
  ctx.fillStyle = '#111a30';
  ctx.fillRect(16, 16, w - 32, 62);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 76, w - 32, 2);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('FELIS PRIME ARENA', 36, 48);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(`ROUND ${Math.max(1, state.roundNumber)}`, w / 2, 48);

  ctx.textAlign = 'right';
  ctx.fillStyle = state.phase === 'FIGHTING' ? '#34d399' : '#94a3b8';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  const statusStr =
    state.phase === 'ROUND_OVER' || state.phase === 'MATCH_OVER'
      ? state.isKO
        ? 'KNOCKOUT'
        : 'DECISION'
      : state.phase === 'ROUND_INTRO'
        ? 'PRESENTATION'
        : state.phase === 'FIGHTING'
          ? 'BOUT LIVE'
          : 'MAIN EVENT';
  ctx.fillText(statusStr, w - 36, 48);

  // Left wing: LUMEN (Cyan corner)
  const leftGrad = ctx.createLinearGradient(24, 96, 360, 380);
  leftGrad.addColorStop(0, 'rgba(14, 116, 144, 0.42)');
  leftGrad.addColorStop(1, 'rgba(15, 23, 42, 0.25)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(28, 96, 336, 286);
  ctx.strokeStyle = state.winnerId === 'lumen' ? '#38bdf8' : 'rgba(56, 189, 248, 0.5)';
  ctx.lineWidth = state.winnerId === 'lumen' ? 4 : 2;
  ctx.strokeRect(28, 96, 336, 286);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '900 38px system-ui, -apple-system, sans-serif';
  ctx.fillText('LUMEN', 196, 142);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 132px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(String(state.lumenRounds), 196, 254);

  // Round pips (2 to win)
  for (let p = 0; p < 2; p++) {
    ctx.fillStyle = p < state.lumenRounds ? '#38bdf8' : '#1e293b';
    ctx.fillRect(142 + p * 58, 338, 46, 14);
  }
  if (state.lumenStreak >= 2) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(`STREAK x${state.lumenStreak}`, 196, 368);
  }

  // Center Timer & Clock Block
  ctx.fillStyle = '#090e1c';
  ctx.fillRect(382, 96, 260, 286);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(382, 96, 260, 286);

  const secsTotal = Math.max(0, Math.ceil(state.timerSec));
  const mins = Math.floor(secsTotal / 60);
  const secs = secsTotal % 60;
  const clockStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('TIME', w / 2, 138);

  ctx.fillStyle = secsTotal <= 10 && state.phase === 'FIGHTING' ? '#f87171' : '#fef08a';
  ctx.font = '900 84px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(clockStr, w / 2, 232);

  ctx.fillStyle = state.winnerId ? '#fbbf24' : '#cbd5e1';
  ctx.font = '800 24px system-ui, sans-serif';
  const centerSub =
    state.winnerId === 'lumen'
      ? 'LUMEN WIN'
      : state.winnerId === 'umbra'
        ? 'UMBRA WIN'
        : 'BEST OF 3';
  ctx.fillText(centerSub, w / 2, 332);

  // Right wing: UMBRA (Crimson corner)
  const rightGrad = ctx.createLinearGradient(w - 24, 96, w - 360, 380);
  rightGrad.addColorStop(0, 'rgba(153, 27, 27, 0.42)');
  rightGrad.addColorStop(1, 'rgba(15, 23, 42, 0.25)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(w - 364, 96, 336, 286);
  ctx.strokeStyle = state.winnerId === 'umbra' ? '#ef4444' : 'rgba(239, 68, 68, 0.5)';
  ctx.lineWidth = state.winnerId === 'umbra' ? 4 : 2;
  ctx.strokeRect(w - 364, 96, 336, 286);

  ctx.fillStyle = '#f87171';
  ctx.font = '900 38px system-ui, -apple-system, sans-serif';
  ctx.fillText('UMBRA', w - 196, 142);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 132px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(String(state.umbraRounds), w - 196, 254);

  for (let p = 0; p < 2; p++) {
    ctx.fillStyle = p < state.umbraRounds ? '#ef4444' : '#1e293b';
    ctx.fillRect(w - 250 + p * 58, 338, 46, 14);
  }
  if (state.umbraStreak >= 2) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(`STREAK x${state.umbraStreak}`, w - 196, 368);
  }

  // Bottom Scrolling LED Advertising Marquee Strip
  const barY = 402;
  const barH = 88;
  ctx.fillStyle = '#04070e';
  ctx.fillRect(18, barY, w - 36, barH);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(18, barY, w - 36, 3);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(18, barY + barH - 3, w - 36, 3);

  ctx.save();
  ctx.beginPath();
  ctx.rect(24, barY + 4, w - 48, barH - 8);
  ctx.clip();

  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const textWidth = ctx.measureText(MARQUEE_TEXT).width || 1600;
  const scroll = ((state.tickerOffset % textWidth) + textWidth) % textWidth;
  const textY = barY + barH * 0.52;

  ctx.fillStyle = '#fde047';
  ctx.fillText(MARQUEE_TEXT, 24 - scroll, textY);
  ctx.fillText(MARQUEE_TEXT, 24 - scroll + textWidth, textY);
  if (24 - scroll + textWidth * 2 < w + textWidth) {
    ctx.fillText(MARQUEE_TEXT, 24 - scroll + textWidth * 2, textY);
  }
  ctx.restore();
}

export function updateScoreboardTexture(
  tex: THREE.CanvasTexture,
  state: ScoreboardDrawState,
): void {
  const img = tex.image as HTMLCanvasElement | undefined;
  if (!img) return;
  paintScoreboardCanvas(img, state);
  tex.needsUpdate = true;
}

function createScoreboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  paintScoreboardCanvas(canvas, {
    roundNumber: 1,
    timerSec: 90,
    lumenRounds: 0,
    umbraRounds: 0,
    lumenStreak: 0,
    umbraStreak: 0,
    phase: 'MENU',
    winnerId: null,
    isKO: false,
    tickerOffset: 0,
  });
  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createVipGlassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm interior VIP skybox glow behind dark architectural glass
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.45, '#1e293b');
  grad.addColorStop(1, '#33241a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle recessed ceiling cove lights inside VIP booth
  const lampXs = [90, 256, 422];
  lampXs.forEach((lx) => {
    const glow = ctx.createRadialGradient(lx, 56, 8, lx, 80, 96);
    glow.addColorStop(0, 'rgba(253, 230, 138, 0.55)');
    glow.addColorStop(0.5, 'rgba(217, 119, 6, 0.16)');
    glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 100, 0, 200, h);
  });

  // Broadcast monitor screens inside commentator/VIP desk
  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, h - 54, w, 54);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.fillRect(156, h - 82, 56, 32);
  ctx.fillRect(298, h - 82, 56, 32);

  // Vertical glass mullions
  ctx.fillStyle = '#090d16';
  ctx.fillRect(w * 0.33 - 4, 0, 8, h);
  ctx.fillRect(w * 0.66 - 4, 0, 8, h);
  ctx.fillRect(0, 0, w, 8);
  ctx.fillRect(0, h - 8, w, 8);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createBannerPennantTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e293b');
  grad.addColorStop(1, '#0b1220');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#fbbf24';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('FELIS', w / 2, 74);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('PRIME', w / 2, 108);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('CHAMP', w / 2, 166);
  ctx.fillText('LEAGUE', w / 2, 192);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createFanScarfTexture(accent: 'cyan' | 'red', maxAnisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const c1 = accent === 'cyan' ? '#0284c7' : '#b91c1c';
  const c2 = accent === 'cyan' ? '#e0f2fe' : '#111827';
  const c3 = accent === 'cyan' ? '#0f172a' : '#fbbf24';

  for (let x = 0; x < w; x += 24) {
    ctx.fillStyle = c1;
    ctx.fillRect(x, 0, 12, h);
    ctx.fillStyle = c2;
    ctx.fillRect(x + 12, 0, 8, h);
    ctx.fillStyle = c3;
    ctx.fillRect(x + 20, 0, 4, h);
  }
  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createFanPlacardTexture(
  label: string,
  bgHex: string,
  borderHex: string,
  textHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 40px system-ui, -apple-system, sans-serif';
  ctx.fillText(label, w / 2, h / 2);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function paintRoundPlacardCanvas(canvas: HTMLCanvasElement, roundNumber: number): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  // Deep glossy obsidian-plum panel with glowing neon gold & cyan/magenta frame
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#130f2b');
  bg.addColorStop(0.5, '#1f1644');
  bg.addColorStop(1, '#0e172a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal tech sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.45, 0);
  ctx.lineTo(w * 0.22, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Outer glowing border
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Header label "ROUND"
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
  ctx.fillText('ROUND', w / 2, 72);

  // Huge glowing round digit
  ctx.shadowColor = 'rgba(251, 191, 36, 0.85)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 132px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(Math.max(1, roundNumber)), w / 2, 168);
  ctx.shadowBlur = 0;
}

export function updateRoundPlacardTexture(tex: THREE.CanvasTexture, roundNumber: number): void {
  const img = tex.image as HTMLCanvasElement | undefined;
  if (!img) return;
  paintRoundPlacardCanvas(img, roundNumber);
  tex.needsUpdate = true;
}

function createRoundPlacardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  paintRoundPlacardCanvas(canvas, 1);
  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createPopcornBucketTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#dc2626';
  for (let x = 0; x < size; x += 32) {
    ctx.fillRect(x, 0, 16, size);
  }

  // Gold top rim stripe
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, 0, size, 16);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createRefereeTorsoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#0f172a';
  for (let x = 0; x < size; x += 32) {
    ctx.fillRect(x, 0, 16, size);
  }

  // Collar, V-placket & gold official chest crest
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, size, 30);
  ctx.fillStyle = '#334155';
  ctx.fillRect(size * 0.45, 24, 24, 62);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(size * 0.62, 54, 34, 22);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createCitizenFurTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Neutral soft white fur base so instanceColor / material.color tints cleanly per citizen
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#eef2f6');
  grad.addColorStop(1, '#dce3ec');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine fur strands
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 650; i++) {
    const rx = ((Math.sin(i * 19.13) * 28411.7) % 1 + 1) % 1;
    const ry = ((Math.sin(i * 63.71) * 39187.3) % 1 + 1) % 1;
    const x = rx * size;
    const y = ry * size;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(148, 163, 184, 0.25)' : 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rx - 0.5) * 4, y + 8);
    ctx.stroke();
  }

  // Subtle tabby/feline forehead & cheek stripes (soft slate tint)
  ctx.fillStyle = 'rgba(30, 41, 59, 0.22)';
  for (let s = 0; s < 5; s++) {
    const y = 26 + s * 46;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.3, y + 10, size * 0.7, y - 10, size, y + 4);
    ctx.lineTo(size, y + 13);
    ctx.bezierCurveTo(size * 0.7, y - 1, size * 0.3, y + 19, 0, y + 13);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createCageFenceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.58)';
  ctx.lineWidth = 3.2;

  const step = 32;
  for (let x = -size; x < size * 2; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, size);
    ctx.lineTo(x + size, 0);
    ctx.stroke();
  }

  // Subtle horizontal structural wire reinforcement
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 2;
  [size * 0.25, size * 0.5, size * 0.75].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  });

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.repeat.set(4, 1);
  return tex;
}

function createCyberBillboardTexture(accent: 'cyan' | 'crimson', maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const primary = accent === 'cyan' ? '#38bdf8' : '#ef4444';
  const secondary = accent === 'cyan' ? '#0284c7' : '#991b1b';

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#070b14');
  bg.addColorStop(0.5, '#0f172a');
  bg.addColorStop(1, secondary);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Tech scanlines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  // Glowing frame border
  ctx.strokeStyle = primary;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Stylized geometric cyber-claw emblem + energy bars
  ctx.fillStyle = primary;
  for (let c = 0; c < 3; c++) {
    ctx.beginPath();
    ctx.moveTo(42 + c * 22, 24);
    ctx.lineTo(54 + c * 22, 24);
    ctx.lineTo(36 + c * 22, 102);
    ctx.lineTo(26 + c * 22, 102);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(118, 34, 104, 14);
  ctx.fillStyle = primary;
  ctx.fillRect(118, 58, 86, 10);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.fillRect(118, 78, 64, 8);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSparkTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 1, cx, cx, cx);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.2)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCrowdGarmentTexture(
  style: 'hoodie' | 'bomber' | 'suit' | 'jersey',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Neutral bright base so instanceColor tints jackets naturally without washing out details
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, size, size);

  if (style === 'hoodie') {
    // Soft fleece texture + kangaroo pocket + drawstrings + bold horizontal chest band
    for (let y = 0; y < size; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.06)';
      ctx.fillRect(0, y, size, 3);
    }
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.fillRect(0, 86, size, 26);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(72, 168, 112, 62); // front pocket
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(114, 18, 8, 56);
    ctx.fillRect(134, 18, 8, 56);
  } else if (style === 'bomber') {
    // Quilted flight bomber with central silver zip, ribbed collar & varsity shoulder chevrons
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    for (let y = 24; y < size; y += 36) {
      ctx.fillRect(0, y, size, 3);
    }
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(122, 0, 12, size); // placket
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(126, 8, 4, size - 16); // gold zipper
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(28, 38, 42, 14);
    ctx.fillRect(186, 38, 42, 14);
  } else if (style === 'suit') {
    // Tailored dark-tinted blazer, crisp white shirt V-neck, silk tie & pocket square
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.fillRect(0, 0, size, size);
    // White shirt V-placket
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(92, 0);
    ctx.lineTo(164, 0);
    ctx.lineTo(128, 126);
    ctx.closePath();
    ctx.fill();
    // Tie
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(121, 10);
    ctx.lineTo(135, 10);
    ctx.lineTo(138, 106);
    ctx.lineTo(128, 122);
    ctx.lineTo(118, 106);
    ctx.closePath();
    ctx.fill();
    // Pocket square
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(166, 94, 24, 10);
  } else {
    // Athletic Fight-Night Jersey with diagonal stripes & V-collar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, 24);
    ctx.fillRect(0, size - 24, size, 24);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, 142);
    ctx.lineTo(size, 74);
    ctx.lineTo(size, 108);
    ctx.lineTo(0, 176);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(102, 58, 52, 46);
  }

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createCitizenFurVariantTexture(
  variant: 'tuxedo' | 'spotted' | 'siamese',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'tuxedo') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(size / 2, size * 0.72, 74, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.34, size * 0.44);
    ctx.lineTo(size * 0.5, size * 0.2);
    ctx.lineTo(size * 0.66, size * 0.44);
    ctx.closePath();
    ctx.fill();
  } else if (variant === 'spotted') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
    for (let i = 0; i < 34; i++) {
      const rx = ((Math.sin(i * 47.3) * 18312.7) % 1 + 1) % 1;
      const ry = ((Math.sin(i * 89.1) * 32917.2) % 1 + 1) % 1;
      ctx.beginPath();
      ctx.arc(rx * size, ry * size, 6 + (i % 5) * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Siamese gradient points
    const grad = ctx.createRadialGradient(size / 2, size * 0.52, 24, size / 2, size * 0.52, 130);
    grad.addColorStop(0, '#574337');
    grad.addColorStop(0.55, '#e7dcc8');
    grad.addColorStop(1, '#f8f2e4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  return finalizeTexture(canvas, maxAnisotropy, true);
}

function createPlazaPavementTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1220';
  ctx.fillRect(0, 0, size, size);

  // Paving stone grid + subtle wet puddle reflections
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Subtle neon reflection pools
  const p1 = ctx.createRadialGradient(140, 180, 12, 140, 180, 110);
  p1.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
  p1.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = p1;
  ctx.fillRect(0, 0, size, size);

  const p2 = ctx.createRadialGradient(380, 360, 12, 380, 360, 120);
  p2.addColorStop(0, 'rgba(251, 191, 36, 0.12)');
  p2.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = p2;
  ctx.fillRect(0, 0, size, size);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.repeat.set(8, 8);
  return tex;
}

function createBuildingFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.55, '#1e293b');
  grad.addColorStop(1, '#0b1220');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Architectural glass & brushed steel cladding bays
  for (let x = 16; x < w; x += 64) {
    ctx.fillStyle = '#09101f';
    ctx.fillRect(x, 22, 46, h - 44);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 22, 46, h - 44);

    // Warm interior lobby lights on lower levels
    for (let y = 50; y < h - 50; y += 54) {
      const lit = (x + y) % 128 === 0 || y > h * 0.65;
      ctx.fillStyle = lit ? 'rgba(251, 191, 36, 0.22)' : 'rgba(56, 189, 248, 0.08)';
      ctx.fillRect(x + 4, y, 38, 32);
    }
  }

  // Horizontal bronze architectural trim bands
  ctx.fillStyle = 'rgba(217, 119, 6, 0.35)';
  ctx.fillRect(0, h * 0.34, w, 6);
  ctx.fillRect(0, h * 0.72, w, 8);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.repeat.set(3, 1);
  return tex;
}

function createArenaMarqueeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#070b18');
  bg.addColorStop(0.5, '#131d3b');
  bg.addColorStop(1, '#070b18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('CHAMPIONSHIP FIGHT NIGHT · GRAND ENTRANCE', w / 2, 62);

  ctx.shadowColor = 'rgba(251, 191, 36, 0.85)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 76px system-ui, -apple-system, sans-serif';
  ctx.fillText('FELIS PRIME ARENA', w / 2, 148);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('SOLD OUT · DOORS OPEN · MUAY THAI & CYBER BOXING', w / 2, 212);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createEventPosterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0, '#042f4e');
  bg.addColorStop(0.5, '#090d1a');
  bg.addColorStop(1, '#580814');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal split energy beams
  ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.54, 0);
  ctx.lineTo(w * 0.42, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
  ctx.beginPath();
  ctx.moveTo(w * 0.56, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h);
  ctx.lineTo(w * 0.44, h);
  ctx.closePath();
  ctx.fill();

  // Stylized Left (Lumen Tiger) & Right (Umbra Leopard) silhouettes
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.beginPath();
  ctx.arc(170, 260, 125, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(170, 225, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
  ctx.beginPath();
  ctx.arc(w - 170, 260, 125, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fee2e2';
  ctx.beginPath();
  ctx.arc(w - 170, 225, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('CITY MAIN EVENT · TONIGHT AT 21:00', w / 2, 68);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '900 84px system-ui, -apple-system, sans-serif';
  ctx.fillText('LUMEN', w * 0.25, 225);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 58px system-ui, -apple-system, sans-serif';
  ctx.fillText('VS', w * 0.5, 225);

  ctx.fillStyle = '#f87171';
  ctx.font = '900 84px system-ui, -apple-system, sans-serif';
  ctx.fillText('UMBRA', w * 0.75, 225);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('MUAY THAI · KICKBOXING · HEAVYWEIGHT TITLE', w / 2, 345);

  ctx.fillStyle = '#fde68a';
  ctx.fillRect(w / 2 - 220, 405, 440, 56);
  ctx.fillStyle = '#090d1a';
  ctx.font = '900 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('SOLD OUT · FELIS PRIME', w / 2, 434);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createCityAdBillboardTexture(
  title: string,
  subtitle: string,
  bgA: string,
  bgB: string,
  accent: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, bgA);
  grad.addColorStop(1, bgB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(28, 32, 92, 192);
  ctx.fillStyle = accent;
  ctx.fillRect(42, 62, 64, 132);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 146, 98);

  ctx.fillStyle = accent;
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 146, 156);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createTicketBoothSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090e1c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 38px system-ui, -apple-system, sans-serif';
  ctx.fillText('TICKETS · VIP PASS · ВХОД', w / 2, h / 2);

  const tex = finalizeTexture(canvas, maxAnisotropy, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const lumen = createFelineArmorMaps('lumen', maxAniso);
  const umbra = createFelineArmorMaps('umbra', maxAniso);
  const arenaFloor = createArenaFloorTexture(maxAniso);
  const arenaRoughness = createArenaRoughnessTexture(maxAniso);
  const ringApron = createRingApronTexture(maxAniso);
  const stadiumWall = createStadiumWallTexture(maxAniso);
  const scoreboard = createScoreboardTexture(maxAniso);
  const vipGlass = createVipGlassTexture(maxAniso);
  const bannerPennant = createBannerPennantTexture(maxAniso);
  const fanScarfCyan = createFanScarfTexture('cyan', maxAniso);
  const fanScarfRed = createFanScarfTexture('red', maxAniso);
  const fanPlacards = [
    createFanPlacardTexture('LUMEN!', '#0c2340', '#38bdf8', '#e0f2fe', maxAniso),
    createFanPlacardTexture('UMBRA!', '#3b0a14', '#ef4444', '#fee2e2', maxAniso),
    createFanPlacardTexture('MUAY THAI', '#111827', '#fbbf24', '#fef08a', maxAniso),
    createFanPlacardTexture('K.O. KING', '#0f172a', '#2dd4bf', '#f8fafc', maxAniso),
  ];
  const roundPlacard = createRoundPlacardTexture(maxAniso);
  const popcornBucket = createPopcornBucketTexture(maxAniso);
  const refereeTorso = createRefereeTorsoTexture(maxAniso);
  const citizenFur = createCitizenFurTexture(maxAniso);
  const citizenFurTuxedo = createCitizenFurVariantTexture('tuxedo', maxAniso);
  const citizenFurSpotted = createCitizenFurVariantTexture('spotted', maxAniso);
  const citizenFurSiamese = createCitizenFurVariantTexture('siamese', maxAniso);
  const crowdHoodie = createCrowdGarmentTexture('hoodie', maxAniso);
  const crowdBomber = createCrowdGarmentTexture('bomber', maxAniso);
  const crowdSuit = createCrowdGarmentTexture('suit', maxAniso);
  const crowdJersey = createCrowdGarmentTexture('jersey', maxAniso);
  const plazaPavement = createPlazaPavementTexture(maxAniso);
  const buildingFacade = createBuildingFacadeTexture(maxAniso);
  const arenaMarquee = createArenaMarqueeTexture(maxAniso);
  const eventPosterBillboard = createEventPosterTexture(maxAniso);
  const cityAdBillboards = [
    createCityAdBillboardTexture('NEO-PAW', 'ENERGY DRINK · ZERO SUGAR', '#062c30', '#0f172a', '#2dd4bf', maxAniso),
    createCityAdBillboardTexture('FELIS GT', 'CYBER MOTORS · 2026', '#1e1b4b', '#090d1a', '#f59e0b', maxAniso),
  ];
  const ticketBoothSign = createTicketBoothSignTexture(maxAniso);
  const cageFence = createCageFenceTexture(maxAniso);
  const billboardCyan = createCyberBillboardTexture('cyan', maxAniso);
  const billboardCrimson = createCyberBillboardTexture('crimson', maxAniso);
  const contactShadow = createContactShadowTexture();
  const sparkGlow = createSparkTexture();

  return {
    lumen,
    umbra,
    arenaFloor,
    arenaRoughness,
    ringApron,
    stadiumWall,
    scoreboard,
    vipGlass,
    bannerPennant,
    fanScarfCyan,
    fanScarfRed,
    fanPlacards,
    roundPlacard,
    popcornBucket,
    refereeTorso,
    citizenFur,
    citizenFurTuxedo,
    citizenFurSpotted,
    citizenFurSiamese,
    crowdHoodie,
    crowdBomber,
    crowdSuit,
    crowdJersey,
    plazaPavement,
    buildingFacade,
    arenaMarquee,
    eventPosterBillboard,
    cityAdBillboards,
    ticketBoothSign,
    cageFence,
    billboardCyan,
    billboardCrimson,
    contactShadow,
    sparkGlow,
    dispose: () => {
      lumen.map.dispose();
      lumen.emissiveMap.dispose();
      lumen.roughnessMap.dispose();
      lumen.furMap.dispose();
      lumen.tailMap.dispose();
      umbra.map.dispose();
      umbra.emissiveMap.dispose();
      umbra.roughnessMap.dispose();
      umbra.furMap.dispose();
      umbra.tailMap.dispose();
      arenaFloor.dispose();
      arenaRoughness.dispose();
      ringApron.dispose();
      stadiumWall.dispose();
      scoreboard.dispose();
      vipGlass.dispose();
      bannerPennant.dispose();
      fanScarfCyan.dispose();
      fanScarfRed.dispose();
      fanPlacards.forEach((p) => p.dispose());
      roundPlacard.dispose();
      popcornBucket.dispose();
      refereeTorso.dispose();
      citizenFur.dispose();
      citizenFurTuxedo.dispose();
      citizenFurSpotted.dispose();
      citizenFurSiamese.dispose();
      crowdHoodie.dispose();
      crowdBomber.dispose();
      crowdSuit.dispose();
      crowdJersey.dispose();
      plazaPavement.dispose();
      buildingFacade.dispose();
      arenaMarquee.dispose();
      eventPosterBillboard.dispose();
      cityAdBillboards.forEach((b) => b.dispose());
      ticketBoothSign.dispose();
      cageFence.dispose();
      billboardCyan.dispose();
      billboardCrimson.dispose();
      contactShadow.dispose();
      sparkGlow.dispose();
    },
  };
}
