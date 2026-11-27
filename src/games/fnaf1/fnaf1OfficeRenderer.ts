import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../game/constants';
import {
  getBrushedSteelPattern,
  getHalfResNoiseCanvas,
  getVignetteCanvas,
  getWallGrimePattern,
  getWoodGrainPattern,
} from '../../game/textures';
import { DisplaySettings } from '../../game/types';
import { drawFnaf1Animatronic } from './fnaf1Animatronics';
import { Fnaf1EnemyId, Fnaf1Snapshot } from './fnaf1Types';

export const FNAF1_MAX_PAN_PX = 250;

let cachedFnaf1OfficeBg: HTMLCanvasElement | null = null;
let cachedFnaf1FanCage: HTMLCanvasElement | null = null;

function getFnaf1OfficeBgCanvas(): HTMLCanvasElement {
  if (cachedFnaf1OfficeBg) return cachedFnaf1OfficeBg;
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;
  const c = document.createElement('canvas');
  c.width = W + 560; // covers world x = -280 to W + 280 (2000px)
  c.height = H;
  const g = c.getContext('2d', { alpha: false });
  if (!g) return c;

  g.save();
  g.translate(280, 0);

  // Perspective layout geometry
  const backL = 265;
  const backR = 1175;
  const backTop = 85;
  const backBot = 585;

  // 1. Ceiling & Back Wall Base (dark mottled acoustic grime)
  g.fillStyle = '#07080a';
  g.fillRect(-280, 0, W + 560, H);

  const wallGrad = g.createLinearGradient(0, backTop, 0, backBot);
  wallGrad.addColorStop(0, '#121318');
  wallGrad.addColorStop(0.42, '#282930');
  wallGrad.addColorStop(1, '#111216');
  g.fillStyle = wallGrad;
  g.fillRect(backL, backTop, backR - backL, backBot - backTop);

  // Left angled perspective side wall
  const leftWallGrad = g.createLinearGradient(-280, 0, backL, 0);
  leftWallGrad.addColorStop(0, '#2a2b32');
  leftWallGrad.addColorStop(1, '#18191f');
  g.fillStyle = leftWallGrad;
  g.beginPath();
  g.moveTo(-280, 0);
  g.lineTo(backL, backTop);
  g.lineTo(backL, backBot);
  g.lineTo(-280, 725);
  g.closePath();
  g.fill();

  // Right angled perspective side wall
  const rightWallGrad = g.createLinearGradient(backR, 0, W + 280, 0);
  rightWallGrad.addColorStop(0, '#18191f');
  rightWallGrad.addColorStop(1, '#2a2b32');
  g.fillStyle = rightWallGrad;
  g.beginPath();
  g.moveTo(backR, backTop);
  g.lineTo(W + 280, 0);
  g.lineTo(W + 280, 725);
  g.lineTo(backR, backBot);
  g.closePath();
  g.fill();

  // Apply realistic mottled wall grime
  const grime = getWallGrimePattern(g);
  if (grime) {
    g.save();
    g.globalAlpha = 0.85;
    g.fillStyle = grime;
    g.fillRect(-280, 0, W + 560, 725);
    g.restore();
  }

  // 2. Red-bordered Black & White Checkered Wall Trim along Back & Side Walls
  const drawWallCheckerStrip = (x0: number, y0: number, x1: number, y1: number, cols: number) => {
    const h = 42;
    const band = 7;
    // Crimson borders
    g.fillStyle = '#5c1414';
    g.beginPath();
    g.moveTo(x0, y0 - band);
    g.lineTo(x1, y1 - band);
    g.lineTo(x1, y1 + h + band);
    g.lineTo(x0, y0 + h + band);
    g.closePath();
    g.fill();

    for (let i = 0; i < cols; i++) {
      const t0 = i / cols;
      const t1 = (i + 1) / cols;
      const ax = x0 + (x1 - x0) * t0;
      const bx = x0 + (x1 - x0) * t1;
      const ay = y0 + (y1 - y0) * t0;
      const by = y0 + (y1 - y0) * t1;
      for (let r = 0; r < 2; r++) {
        g.fillStyle = (i + r) % 2 === 0 ? '#e5d4be' : '#09090b';
        const ry0 = ay + (r * h) / 2;
        const ry1 = by + (r * h) / 2;
        g.beginPath();
        g.moveTo(ax, ry0);
        g.lineTo(bx, ry1);
        g.lineTo(bx, ry1 + h / 2);
        g.lineTo(ax, ry0 + h / 2);
        g.closePath();
        g.fill();
      }
    }
  };

  drawWallCheckerStrip(-280, 500, backL, 425, 16);
  drawWallCheckerStrip(backL, 425, backR, 425, 30);
  drawWallCheckerStrip(backR, 425, W + 280, 500, 16);

  // 3. Perspective Glossy Black & White Checkered Floor
  const floorRows = 7;
  const floorCols = 16;
  for (let r = 0; r < floorRows; r++) {
    const t0 = r / floorRows;
    const t1 = (r + 1) / floorRows;
    const p0 = t0 * t0 * 0.45 + t0 * 0.55;
    const p1 = t1 * t1 * 0.45 + t1 * 0.55;
    const y0 = backBot + (H - backBot) * p0;
    const y1 = backBot + (H - backBot) * p1;
    const l0 = backL - (backL + 280) * p0;
    const r0 = backR + (W + 280 - backR) * p0;
    const l1 = backL - (backL + 280) * p1;
    const r1 = backR + (W + 280 - backR) * p1;

    for (let col = 0; col < floorCols; col++) {
      const c0 = col / floorCols;
      const c1 = (col + 1) / floorCols;
      const isWhite = (r + col) % 2 === 0;
      g.fillStyle = isWhite ? '#dfd0ba' : '#07080a';
      g.beginPath();
      g.moveTo(l0 + (r0 - l0) * c0, y0);
      g.lineTo(l0 + (r0 - l0) * c1, y0);
      g.lineTo(l1 + (r1 - l1) * c1, y1);
      g.lineTo(l1 + (r1 - l1) * c0, y1);
      g.closePath();
      g.fill();
    }
  }
  // Subtle grime & dome light sheen on floor
  const floorSheen = g.createRadialGradient(720, 680, 20, 720, 700, 540);
  floorSheen.addColorStop(0, 'rgba(255, 240, 215, 0.14)');
  floorSheen.addColorStop(0.55, 'rgba(0, 0, 0, 0.18)');
  floorSheen.addColorStop(1, 'rgba(0, 0, 0, 0.78)');
  g.fillStyle = floorSheen;
  g.fillRect(-280, backBot, W + 560, H - backBot);

  // 4. Recessed Overhead Dome Lamp + Subtle Light Cone
  g.fillStyle = '#18181b';
  g.beginPath();
  g.ellipse(720, 56, 46, 13, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fef3c7';
  g.beginPath();
  g.ellipse(720, 58, 16, 7, 0, 0, Math.PI * 2);
  g.fill();
  const coneGrad = g.createRadialGradient(720, 75, 20, 720, 320, 480);
  coneGrad.addColorStop(0, 'rgba(255, 235, 195, 0.16)');
  coneGrad.addColorStop(0.6, 'rgba(255, 225, 175, 0.05)');
  coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = coneGrad;
  g.fillRect(200, 50, 1040, 620);

  // 5. "CELEBRATE!" Poster on Back Wall Left-Center (Freddy, Bonnie, Chica)
  const px = 385;
  const py = 135;
  const pw = 310;
  const ph = 290;
  const posterGrad = g.createLinearGradient(px, py, px, py + ph);
  posterGrad.addColorStop(0, '#1b110d');
  posterGrad.addColorStop(0.45, '#3b2416');
  posterGrad.addColorStop(1, '#120b08');
  g.fillStyle = posterGrad;
  g.fillRect(px, py, pw, ph);
  g.strokeStyle = '#09090b';
  g.lineWidth = 4;
  g.strokeRect(px, py, pw, ph);

  g.fillStyle = '#eab308';
  g.font = 'bold 31px sans-serif';
  g.textAlign = 'center';
  g.fillText('CELEBRATE!', px + pw / 2, py + 42);

  // Bonnie (left on poster, violet + red guitar)
  g.fillStyle = '#53457d';
  g.beginPath();
  g.roundRect(px + 28, py + 145, 58, 95, 12);
  g.fill();
  g.beginPath();
  g.arc(px + 57, py + 122, 26, 0, Math.PI * 2);
  g.fill();
  g.fillRect(px + 42, py + 76, 11, 30);
  g.fillRect(px + 61, py + 76, 11, 30);
  g.fillStyle = '#991b1b';
  g.fillRect(px + 24, py + 178, 52, 22);

  // Chica (right on poster, yellow + orange beak + bib)
  g.fillStyle = '#b48a1e';
  g.beginPath();
  g.roundRect(px + 220, py + 148, 56, 92, 14);
  g.fill();
  g.beginPath();
  g.arc(px + 248, py + 125, 25, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f8fafc';
  g.fillRect(px + 230, py + 158, 36, 32);
  g.fillStyle = '#ea580c';
  g.beginPath();
  g.ellipse(px + 248, py + 132, 11, 7, 0, 0, Math.PI * 2);
  g.fill();

  // Freddy (center hero on poster, brown + top hat + mic)
  g.fillStyle = '#6c3e20';
  g.beginPath();
  g.roundRect(px + 106, py + 122, 92, 130, 18);
  g.fill();
  g.beginPath();
  g.arc(px + 152, py + 102, 34, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#09090b';
  g.fillRect(px + 134, py + 50, 36, 22);
  g.fillRect(px + 126, py + 70, 52, 5);
  g.fillStyle = '#f8fafc';
  [52, 62, 142, 162, 241, 255].forEach((ex, i) => {
    const ey = i < 2 ? py + 118 : i < 4 ? py + 96 : py + 120;
    g.beginPath();
    g.arc(px + ex, ey, 3.2, 0, Math.PI * 2);
    g.fill();
  });

  // 6. Children's "MY DAY AT FREDDY'S!" Drawings Collage on Right-Center Back Wall
  const drawings = [
    { x: 755, y: 128, w: 96, h: 112, rot: -0.04, col: '#9333ea' },
    { x: 878, y: 112, w: 92, h: 108, rot: 0.03, col: '#eab308' },
    { x: 760, y: 256, w: 100, h: 116, rot: 0.03, col: '#4c1d95' },
    { x: 882, y: 236, w: 94, h: 112, rot: -0.05, col: '#dc2626' },
    { x: 992, y: 185, w: 88, h: 106, rot: 0.04, col: '#854d0e' },
  ];
  drawings.forEach((d, idx) => {
    g.save();
    g.translate(d.x + d.w / 2, d.y + d.h / 2);
    g.rotate(d.rot);
    g.fillStyle = '#c8bca6';
    g.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
    g.fillStyle = '#991b1b';
    g.font = 'bold 10px sans-serif';
    g.textAlign = 'center';
    g.fillText('MY DAY!', 0, -d.h / 2 + 16);
    g.fillStyle = d.col;
    g.beginPath();
    g.arc(0, 6, 18, 0, Math.PI * 2);
    g.fill();
    g.fillRect(-14, 24, 28, 22);
    if (idx === 2) {
      // Balloons
      g.fillStyle = '#ef4444';
      g.beginPath();
      g.arc(20, -4, 7, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  });

  // 7. Heavy Hanging Black Wire Bundles Over Back Wall
  g.strokeStyle = '#070709';
  [
    [325, 0, 355, 220, 330, 445],
    [348, 0, 370, 260, 395, 430],
    [400, 0, 415, 190, 372, 410],
    [1010, 0, 1045, 175, 1022, 418],
    [1065, 0, 1085, 210, 1052, 435],
    [1105, 0, 1125, 230, 1095, 430],
  ].forEach(([x0, y0, cx, cy, x1, y1], idx) => {
    g.lineWidth = idx % 2 === 0 ? 5 : 3.5;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(cx, cy, x1, y1);
    g.stroke();
  });

  // 8. Angled Left & Right Observation Windows (framed glass)
  // Left window: x 30..195, y 150..425 (angled perspective)
  const drawPerspectiveAperture = (
    pts: [number, number][],
    frameCol: string,
    clearHole: boolean
  ) => {
    if (clearHole) {
      g.save();
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath();
      g.clip();
      g.clearRect(-280, 0, W + 560, H);
      g.restore();
    }
    g.strokeStyle = frameCol;
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    g.stroke();
  };

  // Left Window Frame
  drawPerspectiveAperture(
    [
      [42, 165],
      [212, 185],
      [212, 405],
      [42, 445],
    ],
    '#18181b',
    true
  );

  // Right Window Frame
  drawPerspectiveAperture(
    [
      [1228, 185],
      [1398, 165],
      [1398, 445],
      [1228, 405],
    ],
    '#18181b',
    true
  );

  // Left Doorway Aperture (clear so dynamic hallway & sliding steel door show through)
  drawPerspectiveAperture(
    [
      [-185, 88],
      [-22, 128],
      [-22, 625],
      [-185, 682],
    ],
    '#27272a',
    true
  );

  // Right Doorway Aperture
  drawPerspectiveAperture(
    [
      [1462, 128],
      [1625, 88],
      [1625, 682],
      [1462, 625],
    ],
    '#27272a',
    true
  );

  // Cobwebs inside upper door frame corners
  const drawCobweb = (cx: number, cy: number, flipX: number, scale = 1) => {
    g.save();
    g.translate(cx, cy);
    g.scale(flipX * scale, scale);
    g.strokeStyle = 'rgba(228, 228, 231, 0.34)';
    g.lineWidth = 1.1;
    for (let a = 0; a <= 4; a++) {
      const ang = (a / 4) * (Math.PI / 2);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(ang) * 75, Math.sin(ang) * 75);
      g.stroke();
    }
    for (let r = 18; r <= 68; r += 16) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI / 2);
      g.stroke();
    }
    g.restore();
  };
  drawCobweb(-180, 96, 1, 0.9);
  drawCobweb(1618, 96, -1, 0.9);

  // 9. Office Desk & Under-desk Speaker/Wires/Cobweb
  const steel = getBrushedSteelPattern(g);
  // Speaker PC tower under desk right
  g.fillStyle = '#0c0d10';
  g.fillRect(855, 505, 125, 168);
  g.strokeStyle = '#27272a';
  g.lineWidth = 3;
  g.strokeRect(855, 505, 125, 168);
  g.fillStyle = '#18181b';
  g.beginPath();
  g.arc(918, 558, 28, 0, Math.PI * 2);
  g.arc(918, 624, 34, 0, Math.PI * 2);
  g.fill();
  drawCobweb(980, 515, -1, 1.35);

  // Desk drawers left & legs
  g.fillStyle = '#111215';
  g.fillRect(365, 495, 220, 175);
  g.strokeStyle = '#27272a';
  g.lineWidth = 2;
  g.strokeRect(382, 515, 185, 55);
  g.strokeRect(382, 582, 185, 55);

  // Coiled floor cables under desk
  g.strokeStyle = '#070709';
  g.lineWidth = 7;
  g.beginPath();
  g.ellipse(665, 666, 85, 14, 0, 0, Math.PI * 2);
  g.ellipse(795, 664, 72, 12, 0.1, 0, Math.PI * 2);
  g.stroke();

  // Heavy Metallic Charcoal Desk Surface
  const deskGrad = g.createLinearGradient(320, 465, 1120, 505);
  deskGrad.addColorStop(0, '#27282e');
  deskGrad.addColorStop(0.5, '#18191e');
  deskGrad.addColorStop(1, '#101115');
  g.fillStyle = deskGrad;
  g.fillRect(318, 468, 804, 34);
  const wood = getWoodGrainPattern(g);
  if (wood) {
    g.save();
    g.globalAlpha = 0.25;
    g.fillStyle = wood;
    g.fillRect(318, 468, 804, 34);
    g.restore();
  }
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(318, 468, 804, 4);

  // Stacked CRT Security Monitors (Left & Right stacks)
  const drawCrtBox = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = '#1b1c22';
    g.fillRect(x, y, w, h);
    if (steel) {
      g.fillStyle = steel;
      g.fillRect(x, y, w, h);
    }
    g.strokeStyle = '#3f3f46';
    g.lineWidth = 2;
    g.strokeRect(x, y, w, h);
    g.fillStyle = '#07080b';
    g.fillRect(x + 8, y + 8, w - 16, h - 18);
    // Subtle screen glint
    g.fillStyle = 'rgba(148, 163, 184, 0.08)';
    g.fillRect(x + 11, y + 11, w - 34, 8);
  };
  drawCrtBox(345, 378, 92, 90);
  drawCrtBox(442, 345, 96, 78);
  drawCrtBox(436, 424, 108, 44);
  drawCrtBox(548, 405, 62, 63);

  drawCrtBox(845, 372, 100, 96);
  drawCrtBox(952, 354, 110, 114);

  // Red & White Striped Soda Cup + Crumpled Paper Balls
  g.fillStyle = '#f1f5f9';
  g.beginPath();
  g.moveTo(506, 412);
  g.lineTo(540, 412);
  g.lineTo(534, 468);
  g.lineTo(512, 468);
  g.closePath();
  g.fill();
  g.fillStyle = '#dc2626';
  g.fillRect(512, 424, 22, 11);
  g.fillRect(513, 446, 20, 11);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(523, 412);
  g.lineTo(532, 386);
  g.stroke();

  // Crumpled paper balls
  [365, 472, 495, 1018].forEach((bx) => {
    g.fillStyle = '#cbd5e1';
    g.beginPath();
    g.arc(bx, 462, 12, 0, Math.PI * 2);
    g.fill();
  });

  // Desk Fan Pedestal
  g.fillStyle = '#18181b';
  g.beginPath();
  g.ellipse(760, 464, 46, 10, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(752, 408, 16, 56);

  // Carl the Cupcake sitting atop Right CRT Stack!
  const cx = 1010;
  const cy = 330;
  g.fillStyle = '#78350f'; // wrapper
  g.beginPath();
  g.moveTo(cx - 18, cy + 2);
  g.lineTo(cx + 18, cy + 2);
  g.lineTo(cx + 14, cy + 24);
  g.lineTo(cx - 14, cy + 24);
  g.closePath();
  g.fill();
  g.fillStyle = '#db2777'; // pink frosting
  g.beginPath();
  g.arc(cx, cy - 4, 22, Math.PI, 0);
  g.lineTo(cx + 22, cy + 4);
  g.lineTo(cx - 22, cy + 4);
  g.closePath();
  g.fill();
  // Buck teeth & eyes
  g.fillStyle = '#facc15';
  g.beginPath();
  g.arc(cx - 8, cy - 8, 6.5, 0, Math.PI * 2);
  g.arc(cx + 8, cy - 8, 6.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#09090b';
  g.beginPath();
  g.arc(cx - 8, cy - 8, 2.5, 0, Math.PI * 2);
  g.arc(cx + 8, cy - 8, 2.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.fillRect(cx - 5, cy - 1, 4, 5);
  g.fillRect(cx + 1, cy - 1, 4, 5);
  // Candle
  g.fillStyle = '#fef08a';
  g.fillRect(cx - 2, cy - 36, 4, 14);
  g.fillStyle = '#f97316';
  g.beginPath();
  g.arc(cx, cy - 40, 4, 0, Math.PI * 2);
  g.fill();

  g.restore();
  cachedFnaf1OfficeBg = c;
  return c;
}

function getFnaf1FanCage(): HTMLCanvasElement {
  if (cachedFnaf1FanCage) return cachedFnaf1FanCage;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const g = c.getContext('2d');
  if (g) {
    g.strokeStyle = '#3f3f46';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(80, 80, 70, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(80, 80, 50, 0, Math.PI * 2);
    g.arc(80, 80, 28, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#18181b';
    g.beginPath();
    g.arc(80, 80, 15, 0, Math.PI * 2);
    g.fill();
  }
  cachedFnaf1FanCage = c;
  return c;
}

export function renderFnaf1Office(
  ctx: CanvasRenderingContext2D,
  snap: Fnaf1Snapshot,
  display: DisplaySettings,
  timeSec: number
): void {
  const W = VIRTUAL_WIDTH;
  const H = VIRTUAL_HEIGHT;

  ctx.save();
  ctx.fillStyle = '#030305';
  ctx.fillRect(0, 0, W, H);

  const panPx = snap.panOffset * FNAF1_MAX_PAN_PX;
  ctx.save();
  ctx.translate(-panPx, 0);

  // 1. Left & Right Doorways + Hallway Illuminations (behind wall openings)
  drawDoorwayHall(ctx, true, snap, timeSec);
  drawDoorwayHall(ctx, false, snap, timeSec);

  // 2. Window Views (Bonnie peeking Left Window / Chica peeking Right Window!)
  drawWindowHall(ctx, true, snap, timeSec);
  drawWindowHall(ctx, false, snap, timeSec);

  // 3. Cached Static FNAF 1 Office Room
  ctx.drawImage(getFnaf1OfficeBgCanvas(), -280, 0);

  // 4. Sliding Heavy Armored Steel Doors with Yellow/Black Hazard Stripes
  drawArmoredDoor(ctx, -185, 88, 163, 594, snap.leftDoorAnim);
  drawArmoredDoor(ctx, 1462, 88, 163, 594, snap.rightDoorAnim);

  // 5. Spinning Desk Fan Blades & Wire Cage
  const fx = 760;
  const fy = 376;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(snap.fanAngle);
  ctx.fillStyle = 'rgba(20, 22, 26, 0.88)';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -34, 15, 32, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.drawImage(getFnaf1FanCage(), fx - 80, fy - 80);

  // 6. Golden Freddy Slumped in Center Office
  if (snap.goldenFreddyActive) {
    drawFnaf1Animatronic(ctx, Fnaf1EnemyId.GOLDEN_FREDDY, {
      x: 700,
      y: 470,
      scale: 1.8,
      pose: 'slump',
    });
  }

  // 7. Power Outage Darkness & Freddy Glowing Eyes in Left Doorway
  if (snap.powerOutage) {
    ctx.fillStyle = snap.outagePhase === 'BLACKOUT' ? 'rgba(0,0,0,0.98)' : 'rgba(2,2,4,0.92)';
    ctx.fillRect(-300, 0, W + 600, H);

    if (snap.outagePhase === 'MUSIC') {
      const flickerOn = display.reducedFlashing ? 0.65 : Math.sin(timeSec * 32) > -0.2 ? 0.95 : 0.22;
      ctx.fillStyle = `rgba(215, 240, 255, ${flickerOn})`;
      ctx.beginPath();
      ctx.arc(-118, 278, 6.5, 0, Math.PI * 2);
      ctx.arc(-82, 278, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore(); // end pan translate

  // Film grain + Brightness + Vignette
  if (!display.performanceMode && !snap.powerOutage) {
    const noise = getHalfResNoiseCanvas();
    const ox = Math.floor((timeSec * 90) % 64);
    const oy = Math.floor((timeSec * 70) % 64);
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.drawImage(noise, ox, oy, 720, 405, 0, 0, W, H);
    ctx.restore();
  }

  const darkAlpha = Math.max(0, Math.min(0.6, 1.0 - display.brightness * 0.7));
  if (darkAlpha > 0) {
    ctx.fillStyle = `rgba(0,0,0,${darkAlpha * 0.42})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.drawImage(getVignetteCanvas(), 0, 0, W, H);

  if (snap.jumpscareAttacker && snap.jumpscareTimer > 0) {
    if (!display.reducedFlashing && Math.sin(timeSec * 52) > 0) {
      ctx.fillStyle = 'rgba(120, 12, 12, 0.28)';
      ctx.fillRect(0, 0, W, H);
    }
    const shakeX = display.reducedFlashing ? 0 : Math.sin(timeSec * 72) * 24;
    const shakeY = display.reducedFlashing ? 0 : Math.cos(timeSec * 61) * 18;
    drawFnaf1Animatronic(ctx, snap.jumpscareAttacker, {
      x: W / 2 + shakeX,
      y: H * 0.72 + shakeY,
      scale: 2.9,
      pose: 'jumpscare',
      nightEyes: true,
      isMoving: true,
    });
  }

  ctx.restore();
}

function drawDoorwayHall(
  ctx: CanvasRenderingContext2D,
  isLeft: boolean,
  snap: Fnaf1Snapshot,
  timeSec: number
): void {
  const dx = isLeft ? -185 : 1462;
  const dy = 88;
  const dw = 163;
  const dh = 594;
  const lightOn = isLeft ? snap.leftLightOn : snap.rightLightOn;
  const flicker = lightOn ? (Math.sin(timeSec * 36) > 0.86 ? 0.6 : 1) : 0;

  ctx.save();
  ctx.fillStyle = lightOn ? `rgba(54, 52, 44, ${flicker})` : '#050608';
  ctx.fillRect(dx, dy, dw, dh);

  if (lightOn) {
    const glow = ctx.createRadialGradient(dx + dw / 2, dy + 160, 15, dx + dw / 2, dy + 280, 260);
    glow.addColorStop(0, `rgba(255, 244, 200, ${0.46 * flicker})`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(dx, dy, dw, dh);

    const bonnie = snap.enemies[Fnaf1EnemyId.BONNIE];
    const chica = snap.enemies[Fnaf1EnemyId.CHICA];
    const freddy = snap.enemies[Fnaf1EnemyId.FREDDY];

    if (isLeft && bonnie.location === 'LEFT_DOOR') {
      drawFnaf1Animatronic(ctx, Fnaf1EnemyId.BONNIE, {
        x: dx + dw / 2,
        y: 390,
        scale: 1.78,
        pose: 'door',
        nightEyes: false,
        walkPhase: bonnie.walkPhase,
      });
    } else if (!isLeft && chica.location === 'RIGHT_DOOR') {
      drawFnaf1Animatronic(ctx, Fnaf1EnemyId.CHICA, {
        x: dx + dw / 2,
        y: 390,
        scale: 1.78,
        pose: 'door',
        nightEyes: false,
        walkPhase: chica.walkPhase,
      });
    } else if (!isLeft && freddy.location === 'RIGHT_DOOR') {
      drawFnaf1Animatronic(ctx, Fnaf1EnemyId.FREDDY, {
        x: dx + dw / 2,
        y: 390,
        scale: 1.82,
        pose: 'door',
        nightEyes: true,
        walkPhase: freddy.walkPhase,
      });
    }
  }
  ctx.restore();
}

function drawWindowHall(
  ctx: CanvasRenderingContext2D,
  isLeft: boolean,
  snap: Fnaf1Snapshot,
  timeSec: number
): void {
  const x0 = isLeft ? 42 : 1228;
  const w = 170;
  const lightOn = isLeft ? snap.leftLightOn : snap.rightLightOn;
  const flicker = lightOn ? (Math.sin(timeSec * 36) > 0.86 ? 0.6 : 1) : 0;

  ctx.save();
  ctx.fillStyle = lightOn ? `rgba(42, 44, 38, ${flicker})` : '#06070a';
  ctx.fillRect(x0, 165, w, 285);

  const bonnie = snap.enemies[Fnaf1EnemyId.BONNIE];
  const chica = snap.enemies[Fnaf1EnemyId.CHICA];

  if (lightOn && isLeft && bonnie.location === 'LEFT_DOOR' && !snap.leftDoorClosed) {
    drawFnaf1Animatronic(ctx, Fnaf1EnemyId.BONNIE, {
      x: x0 + w / 2,
      y: 325,
      scale: 1.38,
      pose: 'door',
      nightEyes: false,
      walkPhase: bonnie.walkPhase,
    });
  } else if (lightOn && !isLeft && chica.location === 'RIGHT_DOOR' && !snap.rightDoorClosed) {
    drawFnaf1Animatronic(ctx, Fnaf1EnemyId.CHICA, {
      x: x0 + w / 2,
      y: 325,
      scale: 1.38,
      pose: 'door',
      nightEyes: false,
      walkPhase: chica.walkPhase,
    });
  }

  // Subtle window glass tint
  ctx.fillStyle = 'rgba(180, 200, 220, 0.05)';
  ctx.fillRect(x0, 165, w, 285);
  ctx.restore();
}

function drawArmoredDoor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  anim: number
): void {
  if (anim <= 0.01) return;
  const visibleH = h * anim;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const doorGrad = ctx.createLinearGradient(x, 0, x + w, 0);
  doorGrad.addColorStop(0, '#27272a');
  doorGrad.addColorStop(0.5, '#4b4b53');
  doorGrad.addColorStop(1, '#18181b');
  ctx.fillStyle = doorGrad;
  ctx.fillRect(x, y, w, visibleH);

  // Armored horizontal ribs
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  for (let ry = y + 40; ry < y + visibleH - 36; ry += 52) {
    ctx.fillRect(x, ry, w, 7);
  }

  // Top & Bottom Diagonal Yellow/Black Hazard Stripes (FNAF 1 accurate!)
  if (visibleH > 28) {
    const drawHazard = (hy: number) => {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x, hy, w, 26);
      ctx.fillStyle = '#09090b';
      for (let sx = x - 24; sx < x + w + 24; sx += 28) {
        ctx.beginPath();
        ctx.moveTo(sx, hy);
        ctx.lineTo(sx + 14, hy);
        ctx.lineTo(sx + 26, hy + 26);
        ctx.lineTo(sx + 12, hy + 26);
        ctx.closePath();
        ctx.fill();
      }
    };
    drawHazard(y + visibleH - 26);
    if (visibleH > 120) drawHazard(y + 12);
  }
  ctx.restore();
}
