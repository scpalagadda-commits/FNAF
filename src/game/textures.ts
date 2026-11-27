let cachedNoiseCanvas: HTMLCanvasElement | null = null;
let cachedWoodPattern: CanvasPattern | null = null;
let cachedGrimePattern: CanvasPattern | null = null;
let cachedSteelPattern: CanvasPattern | null = null;

export function getNoiseTile(): HTMLCanvasElement {
  if (cachedNoiseCanvas) return cachedNoiseCanvas;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(256, 256);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 28 + Math.floor(Math.random() * 34);
    }
    ctx.putImageData(img, 0, 0);
  }
  cachedNoiseCanvas = c;
  return c;
}

export function getWoodGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedWoodPattern) return cachedWoodPattern;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(0, 0, 0, 0)';
    g.fillRect(0, 0, 128, 64);
    for (let y = 0; y < 64; y += 2) {
      const alpha = (Math.sin(y * 0.45) * 0.5 + 0.5) * 0.09;
      g.fillStyle = y % 4 === 0 ? `rgba(18, 10, 4, ${alpha})` : `rgba(255, 200, 145, ${alpha * 0.5})`;
      g.fillRect(0, y, 128, 1.5);
    }
    // Subtle wood knots/scratches
    g.strokeStyle = 'rgba(10, 6, 3, 0.16)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(12, 18);
    g.quadraticCurveTo(54, 14, 110, 22);
    g.moveTo(20, 46);
    g.quadraticCurveTo(75, 52, 122, 44);
    g.stroke();
    cachedWoodPattern = ctx.createPattern(c, 'repeat');
  }
  return cachedWoodPattern;
}

export function getWallGrimePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedGrimePattern) return cachedGrimePattern;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    for (let i = 0; i < 190; i++) {
      const x = (i * 37) % 128;
      const y = (i * 73) % 128;
      const r = 2 + (i % 7);
      g.fillStyle = i % 2 === 0 ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.02)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    // Vertical water drip streaks
    g.strokeStyle = 'rgba(0, 0, 0, 0.07)';
    g.lineWidth = 1.5;
    for (let x = 14; x < 128; x += 29) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + ((x % 3) - 1), 65 + (x % 45));
      g.stroke();
    }
    cachedGrimePattern = ctx.createPattern(c, 'repeat');
  }
  return cachedGrimePattern;
}

export function getBrushedSteelPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedSteelPattern) return cachedSteelPattern;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const g = c.getContext('2d');
  if (g) {
    for (let i = 0; i < 64; i++) {
      const y = (i * 11) % 96;
      const x = (i * 23) % 96;
      g.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.06)';
      g.fillRect(x, y, 28, 1);
    }
    cachedSteelPattern = ctx.createPattern(c, 'repeat');
  }
  return cachedSteelPattern;
}

let cachedHalfNoiseCanvas: HTMLCanvasElement | null = null;
let cachedVignetteCanvas: HTMLCanvasElement | null = null;

export function getHalfResNoiseCanvas(): HTMLCanvasElement {
  if (cachedHalfNoiseCanvas) return cachedHalfNoiseCanvas;
  // 784 x 469 gives 720x405 half-res viewport + 64x64 scroll jitter margin
  const c = document.createElement('canvas');
  c.width = 784;
  c.height = 469;
  const g = c.getContext('2d');
  if (g) {
    const img = g.createImageData(c.width, c.height);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 26 + ((i * 13) % 34);
    }
    g.putImageData(img, 0, 0);
  }
  cachedHalfNoiseCanvas = c;
  return c;
}

export function getVignetteCanvas(): HTMLCanvasElement {
  if (cachedVignetteCanvas) return cachedVignetteCanvas;
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 405;
  const g = c.getContext('2d');
  if (g) {
    const vig = g.createRadialGradient(360, 182, 125, 360, 202, 430);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.65, 'rgba(0,0,0,0.32)');
    vig.addColorStop(1, 'rgba(0,0,0,0.88)');
    g.fillStyle = vig;
    g.fillRect(0, 0, 720, 405);
  }
  cachedVignetteCanvas = c;
  return c;
}
