import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../game/constants';
import {
  getBrushedSteelPattern,
  getHalfResNoiseCanvas,
  getVignetteCanvas,
  getWallGrimePattern,
  getWoodGrainPattern,
} from '../../game/textures';
import { DisplaySettings } from '../../game/types';
import { drawPhantom, drawSpringtrap } from './fnaf3Animatronics';
import { Fnaf3Snapshot, PhantomId } from './fnaf3Types';

export const FNAF3_WORLD_WIDTH = 1920;
export const FNAF3_MAX_PAN_PX = (FNAF3_WORLD_WIDTH - VIRTUAL_WIDTH) / 2; // 240px

let cachedOfficeBg: HTMLCanvasElement | null = null;
let cachedFanCage: HTMLCanvasElement | null = null;

function getFnaf3FanCage(): HTMLCanvasElement {
  if (cachedFanCage) return cachedFanCage;
  const c = document.createElement('canvas');
  c.width = 140;
  c.height = 140;
  const g = c.getContext('2d');
  if (g) {
    g.strokeStyle = '#384624';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(70, 70, 56, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(70, 70, 38, 0, Math.PI * 2);
    g.arc(70, 70, 20, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#14190c';
    g.beginPath();
    g.arc(70, 70, 12, 0, Math.PI * 2);
    g.fill();
  }
  cachedFanCage = c;
  return c;
}

function getStaticFnaf3OfficeCanvas(): HTMLCanvasElement {
  if (cachedOfficeBg) return cachedOfficeBg;
  const c = document.createElement('canvas');
  c.width = FNAF3_WORLD_WIDTH;
  c.height = VIRTUAL_HEIGHT;
  const g = c.getContext('2d', { alpha: false });
  if (!g) return c;

  // 1. Grimy Sickly Yellow-Green Tiled Attraction Wall Backdrop
  const wallGrad = g.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  wallGrad.addColorStop(0, '#0a0d05');
  wallGrad.addColorStop(0.25, '#2b3315');
  wallGrad.addColorStop(0.65, '#1d2511');
  wallGrad.addColorStop(1, '#090c05');
  g.fillStyle = wallGrad;
  g.fillRect(0, 0, FNAF3_WORLD_WIDTH, VIRTUAL_HEIGHT);

  // Subtle square tile grid across wall
  g.strokeStyle = 'rgba(0, 0, 0, 0.32)';
  g.lineWidth = 1.5;
  for (let tx = 0; tx < FNAF3_WORLD_WIDTH; tx += 46) {
    g.beginPath();
    g.moveTo(tx, 0);
    g.lineTo(tx, 620);
    g.stroke();
  }
  for (let ty = 40; ty < 620; ty += 46) {
    g.beginPath();
    g.moveTo(0, ty);
    g.lineTo(FNAF3_WORLD_WIDTH, ty);
    g.stroke();
  }

  const grime = getWallGrimePattern(g);
  if (grime) {
    g.save();
    g.globalAlpha = 0.85;
    g.fillStyle = grime;
    g.fillRect(0, 0, FNAF3_WORLD_WIDTH, VIRTUAL_HEIGHT);
    g.restore();
  }

  // 2. Checkered Grimy Office Floor
  const floorTop = 605;
  for (let r = 0; r < 5; r++) {
    const y0 = floorTop + r * ((VIRTUAL_HEIGHT - floorTop) / 5);
    const h = (VIRTUAL_HEIGHT - floorTop) / 5;
    for (let col = 0; col < 38; col++) {
      const w = FNAF3_WORLD_WIDTH / 38;
      g.fillStyle = (r + col) % 2 === 0 ? '#181e0f' : '#080b05';
      g.fillRect(col * w, y0, w, h + 1);
    }
  }

  // Overhead warm-yellow dim bulb cone
  const bulbGlow = g.createRadialGradient(860, 42, 8, 860, 175, 420);
  bulbGlow.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
  bulbGlow.addColorStop(0.5, 'rgba(163, 180, 50, 0.12)');
  bulbGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = bulbGlow;
  g.fillRect(420, 0, 880, 460);
  g.fillStyle = '#fef08a';
  g.beginPath();
  g.arc(860, 46, 9, 0, Math.PI * 2);
  g.fill();

  // 3. FAR-LEFT OPEN DOORWAY (Game Accurate! x: 55 .. 350, y: 65 .. 645)
  g.fillStyle = '#040603';
  g.fillRect(55, 65, 295, 580);

  // Receding lime-green lit attraction corridor inside left doorway
  const hallGlow = g.createRadialGradient(245, 195, 18, 220, 310, 290);
  hallGlow.addColorStop(0, 'rgba(190, 242, 60, 0.55)');
  hallGlow.addColorStop(0.55, 'rgba(65, 95, 20, 0.35)');
  hallGlow.addColorStop(1, '#050703');
  g.fillStyle = hallGlow;
  g.fillRect(65, 75, 275, 560);

  // Corridor floor tiles inside doorway
  for (let r = 0; r < 6; r++) {
    for (let col = 0; col < 6; col++) {
      g.fillStyle = (r + col) % 2 === 0 ? 'rgba(132, 204, 22, 0.25)' : 'rgba(10, 14, 6, 0.75)';
      g.fillRect(65 + col * 46, 520 + r * 19, 46, 19);
    }
  }

  // Dual green ceiling lights in doorway corridor
  g.fillStyle = '#ecfccb';
  g.beginPath();
  g.ellipse(278, 128, 18, 9, 0, 0, Math.PI * 2);
  g.ellipse(308, 134, 15, 8, 0, 0, Math.PI * 2);
  g.fill();

  // Back wall vent grate & cartoon poster inside left doorway
  g.fillStyle = '#192110';
  g.fillRect(195, 420, 78, 42);
  g.fillStyle = '#33421d';
  g.fillRect(218, 175, 68, 86);

  // Iconic Empty Freddy Suit Stand inside Left Doorway!
  g.fillStyle = '#1c1914';
  g.fillRect(128, 405, 8, 185); // pole stand
  g.fillRect(104, 582, 56, 8);
  // Freddy shell torso
  g.fillStyle = '#4e3920';
  g.beginPath();
  g.roundRect(96, 290, 74, 118, 22);
  g.fill();
  g.fillStyle = '#09090b';
  g.fillRect(118, 292, 30, 12); // bowtie
  // Freddy hollow shell head
  g.fillStyle = '#574024';
  g.beginPath();
  g.arc(133, 240, 36, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(102, 210, 12, 0, Math.PI * 2);
  g.arc(164, 210, 12, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#18181b';
  g.fillRect(117, 190, 32, 18); // top hat
  g.fillStyle = '#070806';
  g.fillRect(114, 226, 14, 12); // hollow eye sockets
  g.fillRect(138, 226, 14, 12);
  g.fillRect(113, 255, 40, 12); // hollow jaw gap
  g.fillStyle = '#d6d3d1';
  for (let tx = 116; tx < 150; tx += 7) g.fillRect(tx, 255, 5, 5);

  // Door frame border
  g.strokeStyle = '#15190d';
  g.lineWidth = 12;
  g.strokeRect(55, 65, 295, 580);

  // 4. Wall Between Left Door & Window: Upper Vent + Cartoon Posters + Toy Parts Box
  const steel = getBrushedSteelPattern(g);
  // Wall Vent Grate
  g.fillStyle = '#1e2414';
  g.fillRect(465, 118, 125, 68);
  g.strokeStyle = '#364123';
  g.lineWidth = 3;
  g.strokeRect(465, 118, 125, 68);
  for (let vy = 130; vy < 180; vy += 10) {
    g.fillStyle = '#0d1008';
    g.fillRect(475, vy, 105, 4);
  }

  // Two Vintage Attraction Posters (Freddy + Chica/Bonnie)
  g.fillStyle = '#4c462c';
  g.fillRect(452, 238, 92, 126);
  g.fillStyle = '#78350f';
  g.beginPath();
  g.arc(498, 285, 22, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#534d2c';
  g.fillRect(524, 305, 92, 126);
  g.fillStyle = '#ca8a04';
  g.beginPath();
  g.arc(556, 355, 20, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#2563eb';
  g.beginPath();
  g.arc(592, 362, 16, 0, Math.PI * 2);
  g.fill();

  // Cardboard Box of FNAF 2 Toy Parts (x: 372 .. 625, y: 455 .. 655)
  g.fillStyle = '#43381c';
  g.fillRect(382, 468, 232, 185);
  g.strokeStyle = '#211b0c';
  g.lineWidth = 3;
  g.strokeRect(382, 468, 232, 185);
  // Foxy Hook + Red Guitar Neck + Toy Masks inside Box
  g.strokeStyle = '#dc2626';
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(575, 472);
  g.lineTo(632, 372);
  g.stroke();
  g.fillStyle = '#9ca3af'; // Foxy hook
  g.beginPath();
  g.arc(482, 522, 18, 0.2, Math.PI * 1.4);
  g.stroke();
  // Toy Chica mask + Toy Bonnie mask + Foxy head
  g.fillStyle = '#ca8a04';
  g.beginPath();
  g.arc(455, 446, 32, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#4ade80';
  g.beginPath();
  g.arc(518, 456, 30, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#db2777';
  g.beginPath();
  g.arc(495, 412, 22, 0, Math.PI * 2);
  g.fill();
  // Paperpal cutout taped to box front
  g.fillStyle = '#84a36c';
  g.beginPath();
  g.arc(415, 515, 22, 0, Math.PI * 2);
  g.arc(415, 565, 26, 0, Math.PI * 2);
  g.fill();

  // 5. WIDE VIEWING WINDOW INTO ATTRACTION CORRIDOR (x: 645 .. 1545, y: 118 .. 422)
  g.fillStyle = '#070a05';
  g.fillRect(645, 118, 900, 304);

  const winHallGrad = g.createLinearGradient(645, 118, 1545, 118);
  winHallGrad.addColorStop(0, '#0c1208');
  winHallGrad.addColorStop(0.55, '#19220e');
  winHallGrad.addColorStop(0.86, '#658a24');
  winHallGrad.addColorStop(1, '#12180a');
  g.fillStyle = winHallGrad;
  g.fillRect(658, 130, 874, 280);

  // Tile grid + vent on hallway back wall
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 1.5;
  for (let wx = 660; wx < 1530; wx += 42) {
    g.beginPath();
    g.moveTo(wx, 130);
    g.lineTo(wx, 410);
    g.stroke();
  }
  for (let wy = 160; wy < 410; wy += 42) {
    g.beginPath();
    g.moveTo(658, wy);
    g.lineTo(1532, wy);
    g.stroke();
  }
  g.fillStyle = '#18210f';
  g.fillRect(1140, 200, 145, 52);

  // Bright lime ceiling floodlights inside window far right
  g.fillStyle = '#ecfccb';
  g.beginPath();
  g.ellipse(1430, 165, 24, 12, 0, 0, Math.PI * 2);
  g.ellipse(1476, 172, 20, 10, 0, 0, Math.PI * 2);
  g.fill();

  // Hanging black hallway wires & two yellow kid drawings taped onto left side of glass
  g.strokeStyle = '#090b06';
  g.lineWidth = 2.5;
  [1240, 1280, 1320].forEach((wx, idx) => {
    g.beginPath();
    g.moveTo(wx, 130);
    g.quadraticCurveTo(wx + 24, 235, wx - 14, 345 + idx * 14);
    g.stroke();
  });
  g.fillStyle = '#eab308';
  g.fillRect(692, 210, 56, 78);
  g.fillRect(754, 224, 52, 74);

  // Heavy Window Frame Border
  g.strokeStyle = '#181e11';
  g.lineWidth = 14;
  g.strokeRect(645, 118, 900, 304);

  // 6. Wire-Mesh Trash Bin Under Window
  g.strokeStyle = '#333b25';
  g.lineWidth = 2;
  g.strokeRect(838, 495, 112, 132);
  for (let mx = 846; mx < 950; mx += 12) {
    g.beginPath();
    g.moveTo(mx, 495);
    g.lineTo(mx, 627);
    g.stroke();
  }
  for (let my = 505; my < 625; my += 14) {
    g.beginPath();
    g.moveTo(838, my);
    g.lineTo(950, my);
    g.stroke();
  }
  g.fillStyle = '#a3be68';
  [875, 905, 892].forEach((px, i) => {
    g.beginPath();
    g.arc(px, 608 - i * 8, 14, 0, Math.PI * 2);
    g.fill();
  });

  // 7. RIGHT GREEN-STAINED METAL DESK + BOBBLEHEADS + CUP
  const deskGrad = g.createLinearGradient(0, 448, 0, VIRTUAL_HEIGHT);
  deskGrad.addColorStop(0, '#445227');
  deskGrad.addColorStop(0.15, '#252d15');
  deskGrad.addColorStop(1, '#0b0e07');
  g.fillStyle = deskGrad;
  g.fillRect(985, 448, 675, VIRTUAL_HEIGHT - 448);

  if (steel) {
    g.save();
    g.globalAlpha = 0.55;
    g.fillStyle = steel;
    g.fillRect(985, 448, 675, VIRTUAL_HEIGHT - 448);
    g.restore();
  }
  const wood = getWoodGrainPattern(g);
  if (wood) {
    g.save();
    g.globalAlpha = 0.25;
    g.fillStyle = wood;
    g.fillRect(985, 448, 675, 40);
    g.restore();
  }

  // Desk drawer panels
  g.strokeStyle = '#151b0c';
  g.lineWidth = 4;
  g.strokeRect(1015, 492, 235, 92);
  g.strokeRect(1015, 594, 235, 92);

  // Freddy, Bonnie, Chica Bobbleheads on Desk
  [
    { x: 1275, col: '#2563eb' },
    { x: 1320, col: '#78350f' },
    { x: 1365, col: '#eab308' },
  ].forEach((fig) => {
    g.fillStyle = fig.col;
    g.fillRect(fig.x - 10, 422, 20, 26);
    g.beginPath();
    g.arc(fig.x, 412, 13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f8fafc';
    g.fillRect(fig.x - 5, 409, 3, 3);
    g.fillRect(fig.x + 2, 409, 3, 3);
  });

  // Green Striped Soda Cup & Desk Papers
  g.fillStyle = '#a3be68';
  g.fillRect(1500, 382, 40, 66);
  g.fillStyle = '#1e2b10';
  g.fillRect(1500, 396, 40, 12);
  g.fillRect(1500, 422, 40, 12);
  g.fillStyle = '#becfa0';
  g.fillRect(1180, 434, 195, 14);

  // Far-Right Sketches + Top-Right Corrugated Air Duct Pipe
  g.fillStyle = '#474f30';
  g.fillRect(1575, 185, 110, 135);
  g.fillRect(1575, 340, 110, 130);

  g.fillStyle = '#252c16';
  for (let d = 0; d < 12; d++) {
    g.beginPath();
    g.ellipse(1740 + d * 16, 42 + d * 10, 24, 52, -0.35, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#0f1309';
    g.lineWidth = 2;
    g.stroke();
  }

  // Desk fan base
  g.fillStyle = '#18200d';
  g.beginPath();
  g.ellipse(1150, 444, 38, 9, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(1142, 395, 16, 48);

  cachedOfficeBg = c;
  return c;
}

export function renderFnaf3Office(
  ctx: CanvasRenderingContext2D,
  snap: Fnaf3Snapshot,
  display: DisplaySettings,
  tSec: number
): void {
  const staticBg = getStaticFnaf3OfficeCanvas();
  const scrollX = FNAF3_MAX_PAN_PX + snap.panOffset * FNAF3_MAX_PAN_PX;

  ctx.save();
  ctx.fillStyle = '#060804';
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  ctx.save();
  if (snap.jumpscareAttacker) {
    ctx.translate((Math.random() - 0.5) * 26, (Math.random() - 0.5) * 20);
  }

  // 1. Static Attraction Office World Layer
  ctx.drawImage(
    staticBg,
    scrollX,
    0,
    VIRTUAL_WIDTH,
    VIRTUAL_HEIGHT,
    0,
    0,
    VIRTUAL_WIDTH,
    VIRTUAL_HEIGHT
  );

  ctx.save();
  ctx.translate(-scrollX, 0);

  // 2. Phantom Freddy limping past front wide window (x: 685 -> 1495)
  if (snap.hallwayFreddyTimer > 0) {
    const fx = 685 + snap.hallwayFreddyPos * 790;
    const fy = 285 + Math.abs(Math.sin(tSec * 6.5)) * 10;
    drawPhantom(ctx, PhantomId.PHANTOM_FREDDY, fx, fy, 1.38, tSec, 0.88);
  }

  // 3. Springtrap at Office Window (center hall) OR Left Office Doorway (accurate!)
  if (snap.springtrap.location === 'OFFICE_WINDOW') {
    drawSpringtrap(ctx, {
      x: 1085,
      y: 280,
      scale: 1.52,
      pose: 'window',
      walkPhase: snap.springtrap.walkPhase,
      isMoving: false,
      time: tSec,
    });
  } else if (snap.springtrap.location === 'OFFICE_DOOR') {
    drawSpringtrap(ctx, {
      x: 225,
      y: 382,
      scale: 2.02,
      pose: 'door',
      walkPhase: snap.springtrap.walkPhase,
      isMoving: false,
      time: tSec,
    });
  }

  // 4. Phantom Foxy waiting beside Toy Box on left
  if (snap.foxyReadyInOffice) {
    drawPhantom(ctx, PhantomId.PHANTOM_FOXY, 490, 420, 1.85, tSec, 0.92);
  }

  // 5. Spinning Desk Fan (x: 1150, y: 365)
  ctx.save();
  ctx.translate(1150, 365);
  ctx.rotate(snap.fanAngle);
  ctx.fillStyle = '#0e1309';
  for (let b = 0; b < 4; b++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -28, 12, 26, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.drawImage(getFnaf3FanCage(), 1150 - 70, 365 - 70);

  ctx.restore(); // end world transform

  // 6. Ventilation Error Emergency Red Strobe + Blackout Pulses
  if (snap.systems.ventilation === 'ERROR' && !display.reducedFlashing) {
    const strobe = (Math.sin(tSec * 7.5) * 0.5 + 0.5) * 0.24;
    ctx.fillStyle = `rgba(185, 22, 18, ${strobe})`;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }
  if (snap.ventBlackout > 0.05) {
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.82, snap.ventBlackout)})`;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }

  // 7. Office Phantom Scare Close-up
  if (snap.officePhantom) {
    const pulse = 0.8 + Math.sin(tSec * 36) * 0.2;
    drawPhantom(
      ctx,
      snap.officePhantom,
      VIRTUAL_WIDTH / 2 + (Math.random() - 0.5) * 30,
      VIRTUAL_HEIGHT / 2 + 40,
      3.8,
      tSec,
      pulse
    );
  }

  // 8. Springtrap Jumpscare
  if (snap.jumpscareAttacker === 'SPRINGTRAP') {
    const zoom = 4.4 + Math.min(2.2, snap.jumpscareTimer * 3.5);
    drawSpringtrap(ctx, {
      x: VIRTUAL_WIDTH / 2 + (Math.random() - 0.5) * 32,
      y: VIRTUAL_HEIGHT / 2 + 25,
      scale: zoom,
      pose: 'jumpscare',
      time: tSec,
    });
  }

  ctx.restore();

  // Single-draw vignette & grain
  ctx.drawImage(getVignetteCanvas(), 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  if (!display.performanceMode && !display.reducedFlashing) {
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.drawImage(
      getHalfResNoiseCanvas(),
      (Math.random() * 64) | 0,
      (Math.random() * 64) | 0,
      720,
      405,
      0,
      0,
      VIRTUAL_WIDTH,
      VIRTUAL_HEIGHT
    );
    ctx.restore();
  }

  if (display.brightness < 1) {
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.55, 1 - display.brightness)})`;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }
}
